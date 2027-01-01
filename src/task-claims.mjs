// Zámky/převzetí úkolů (1.20.50, Jiří 23. 12. 2026 09:58):
// před začátkem každého úkolu obě (Sofie i Klára)
// zkontrolují checklist i schránku a úkol si výslovně
// převezmou; druhý na převzatém úkolu nepracuje.
// Jeden záznam převzetí pro vlákno schránky (msg:<id>)
// i položku checklistu/fronty (queue:<id>). Převzetí je
// atomické: podmíněný zápis v transakci, při souběhu
// projde jen jedno a druhé dostane odmítnutí s držitelem.
// Zastaralé převzetí bez heartbeat po lhůtě (výchozí
// 60 minut) se uvolní zpět do fronty se záznamem.

export const CLAIM_STALE_MINUTES_DEFAULT = 60;
export const CLAIM_STATES = ["active", "paused",
  "released", "done"];

export function ensureTaskClaimTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS task_claims (
      task_key TEXT PRIMARY KEY,
      holder_token_id INTEGER,
      holder_actor TEXT NOT NULL,
      holder_name TEXT NOT NULL,
      state TEXT NOT NULL DEFAULT 'active',
      claimed_at TEXT NOT NULL,
      heartbeat_at TEXT NOT NULL,
      note TEXT,
      next_step TEXT,
      released_at TEXT,
      release_reason TEXT,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS task_claim_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_key TEXT NOT NULL,
      event TEXT NOT NULL,
      actor TEXT NOT NULL,
      note TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_task_claim_events_key
      ON task_claim_events(task_key, id);
  `);
  // Fencing (1.21.1): každé nové převzetí zvýší verzi
  // zámku; starý držitel se starou verzí už heartbeat
  // ani uvolnění neprovede, i kdyby se probudil pozdě.
  const cols = db.prepare(
    "PRAGMA table_info(task_claims)").all().map((r) => r.name);
  if (!cols.includes("fencing_version")) db.exec(
    "ALTER TABLE task_claims ADD COLUMN " +
    "fencing_version INTEGER NOT NULL DEFAULT 1");
  // Strukturované čekání (1.22.0): heartbeat nese enum
  // waitingOn, vlastníka brány, důvod a termín, ne jen
  // volný text note/nextStep.
  for (const col of ["waiting_on", "gate_owner",
      "blocked_reason", "due_at"]) {
    if (!cols.includes(col)) db.exec(
      `ALTER TABLE task_claims ADD COLUMN ${col} TEXT`);
  }
}

export function claimView(row, nowMs = Date.now(),
  staleMinutes = CLAIM_STALE_MINUTES_DEFAULT) {
  if (!row) return null;
  const heartbeatMs = Date.parse(row.heartbeat_at);
  const stale = row.state === "active" &&
    Number.isFinite(heartbeatMs) &&
    nowMs - heartbeatMs > staleMinutes * 60_000;
  return {
    taskKey: row.task_key,
    holderTokenId: row.holder_token_id == null
      ? null : Number(row.holder_token_id),
    holderActor: row.holder_actor,
    holderName: row.holder_name,
    state: stale ? "stale" : row.state,
    // Aktivní vs historický claim (1.22.0): active je
    // vždy boolean, stale nikdy null — starý claim po
    // uvolnění nesmí nadhodnocovat držené úkoly.
    active: row.state === "active" && !stale,
    stale: Boolean(stale),
    waitingOn: row.waiting_on ?? null,
    gateOwner: row.gate_owner ?? null,
    blockedReason: row.blocked_reason ?? null,
    dueAt: row.due_at ?? null,
    claimedAt: row.claimed_at,
    heartbeatAt: row.heartbeat_at,
    heartbeatAgeMinutes: Number.isFinite(heartbeatMs)
      ? Math.max(0, Math.round((nowMs - heartbeatMs) / 60000))
      : null,
    claimedAgeMinutes: Number.isFinite(Date.parse(row.claimed_at))
      ? Math.max(0, Math.round(
          (nowMs - Date.parse(row.claimed_at)) / 60000))
      : null,
    staleInMinutes: row.state === "active" &&
        Number.isFinite(heartbeatMs)
      ? Math.max(0, staleMinutes - Math.round(
          (nowMs - heartbeatMs) / 60000)) : null,
    fencingVersion: Number(row.fencing_version ?? 1),
    note: row.note ?? null,
    nextStep: row.next_step ?? null,
    releasedAt: row.released_at ?? null,
    releaseReason: row.release_reason ?? null,
    free: row.state !== "active" || stale,
  };
}

function logClaimEvent(db, taskKey, event, actor, note, ts) {
  db.prepare(
    `INSERT INTO task_claim_events
       (task_key, event, actor, note, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(taskKey, event, actor,
    note ? String(note).slice(0, 1000) : null, ts);
}

export function getClaim(db, taskKey) {
  return db.prepare(
    "SELECT * FROM task_claims WHERE task_key = ?",
  ).get(taskKey) ?? null;
}

// Uvolní zastaralá aktivní převzetí. Vrací seznam
// uvolněných řádků (původní držitel), aby volající mohl
// poslat zprávu a zapsat časovou osu vlákna.
export function sweepStaleClaims(db, nowIso,
  staleMinutes = CLAIM_STALE_MINUTES_DEFAULT) {
  const cutoff = new Date(Date.parse(nowIso) -
    staleMinutes * 60_000).toISOString();
  const stale = db.prepare(
    `SELECT * FROM task_claims
      WHERE state = 'active' AND heartbeat_at < ?`,
  ).all(cutoff);
  for (const row of stale) {
    const info = db.prepare(
      `UPDATE task_claims SET state = 'released',
         released_at = ?, updated_at = ?,
         release_reason = ?
        WHERE task_key = ? AND state = 'active'
          AND heartbeat_at < ?`,
    ).run(nowIso, nowIso,
      `zastaralé převzetí bez aktivity přes ${staleMinutes} minut, vráceno do fronty`,
      row.task_key, cutoff);
    if (Number(info.changes) > 0) {
      logClaimEvent(db, row.task_key, "stale_released",
        "system:synthesis-control",
        `držitel ${row.holder_name} od ${row.claimed_at}, poslední aktivita ${row.heartbeat_at}`,
        nowIso);
    }
  }
  return stale;
}

// Atomické převzetí. Vrací { ok:true, claim } nebo
// { ok:false, claim } s aktuálním držitelem.
export function claimTask(db, { taskKey, holderTokenId,
  holderActor, holderName, note = null, nextStep = null,
  waitingOn = null, gateOwner = null, blockedReason = null,
  dueAt = null,
  nowIso, staleMinutes = CLAIM_STALE_MINUTES_DEFAULT }) {
  sweepStaleClaims(db, nowIso, staleMinutes);
  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = getClaim(db, taskKey);
    if (existing && existing.state === "active" &&
        Number(existing.holder_token_id) !==
          Number(holderTokenId)) {
      db.exec("COMMIT");
      return { ok: false, claim: existing };
    }
    if (existing && existing.state === "active") {
      // Tentýž držitel: jen heartbeat + poznámka.
      db.prepare(
        `UPDATE task_claims SET heartbeat_at = ?,
           note = COALESCE(?, note),
           next_step = COALESCE(?, next_step),
           waiting_on = COALESCE(?, waiting_on),
           gate_owner = COALESCE(?, gate_owner),
           blocked_reason = COALESCE(?, blocked_reason),
           due_at = COALESCE(?, due_at),
           updated_at = ? WHERE task_key = ?`,
      ).run(nowIso, note, nextStep, waitingOn, gateOwner,
        blockedReason, dueAt, nowIso, taskKey);
    } else {
      db.prepare(
        `INSERT INTO task_claims
           (task_key, holder_token_id, holder_actor,
            holder_name, state, claimed_at, heartbeat_at,
            note, next_step, waiting_on, gate_owner,
            blocked_reason, due_at, released_at,
            release_reason, updated_at)
         VALUES (?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?,
           ?, NULL, NULL, ?)
         ON CONFLICT(task_key) DO UPDATE SET
           holder_token_id = excluded.holder_token_id,
           holder_actor = excluded.holder_actor,
           holder_name = excluded.holder_name,
           state = 'active',
           claimed_at = excluded.claimed_at,
           heartbeat_at = excluded.heartbeat_at,
           note = excluded.note,
           next_step = excluded.next_step,
           waiting_on = excluded.waiting_on,
           gate_owner = excluded.gate_owner,
           blocked_reason = excluded.blocked_reason,
           due_at = excluded.due_at,
           released_at = NULL, release_reason = NULL,
           fencing_version = task_claims.fencing_version + 1,
           updated_at = excluded.updated_at
         WHERE task_claims.state != 'active'`,
      ).run(taskKey, holderTokenId, holderActor, holderName,
        nowIso, nowIso, note, nextStep, waitingOn, gateOwner,
        blockedReason, dueAt, nowIso);
      const after = getClaim(db, taskKey);
      // Claim churn (1.22.0): tentýž držitel, který zámek
      // právě pozastavil a hned si ho bere zpět,
      // pokračuje — fencing se nezvyšuje podruhé a audit
      // nenese další claimed událost za tentýž běh práce.
      const resumed = existing &&
        Number(existing.holder_token_id) ===
          Number(holderTokenId) &&
        existing.state === "paused" &&
        existing.released_at &&
        Date.parse(nowIso) - Date.parse(existing.released_at) <
          5 * 60_000;
      if (!after || after.state !== "active" ||
          Number(after.holder_token_id) !==
            Number(holderTokenId)) {
        db.exec("COMMIT");
        return { ok: false, claim: after };
      }
      if (!resumed) {
        logClaimEvent(db, taskKey, "claimed", holderActor,
          note, nowIso);
      } else {
        db.prepare(`UPDATE task_claims
            SET fencing_version = MAX(1, fencing_version - 1),
                claimed_at = ?
            WHERE task_key = ?`)
          .run(existing.claimed_at, taskKey);
        logClaimEvent(db, taskKey, "resumed", holderActor,
          note, nowIso);
      }
    }
    db.exec("COMMIT");
    return { ok: true, claim: getClaim(db, taskKey) };
  } catch (err) {
    try { db.exec("ROLLBACK"); } catch { /* už zavřeno */ }
    throw err;
  }
}

export function heartbeatClaim(db, { taskKey, holderTokenId,
  note = null, nextStep = null, waitingOn = undefined,
  gateOwner = undefined, blockedReason = undefined,
  dueAt = undefined, nowIso,
  fencingVersion = null }) {
  const info = db.prepare(
    `UPDATE task_claims SET heartbeat_at = ?,
       note = COALESCE(?, note),
       next_step = COALESCE(?, next_step),
       waiting_on = CASE WHEN ? = 1 THEN ? ELSE waiting_on END,
       gate_owner = CASE WHEN ? = 1 THEN ? ELSE gate_owner END,
       blocked_reason = CASE WHEN ? = 1 THEN ?
         ELSE blocked_reason END,
       due_at = CASE WHEN ? = 1 THEN ? ELSE due_at END,
       updated_at = ?
      WHERE task_key = ? AND state = 'active'
        AND holder_token_id = ?
        AND (? IS NULL OR fencing_version = ?)`,
  ).run(nowIso, note, nextStep,
    waitingOn !== undefined ? 1 : 0, waitingOn ?? null,
    gateOwner !== undefined ? 1 : 0, gateOwner ?? null,
    blockedReason !== undefined ? 1 : 0, blockedReason ?? null,
    dueAt !== undefined ? 1 : 0, dueAt ?? null,
    nowIso, taskKey,
    holderTokenId, fencingVersion, fencingVersion);
  if (Number(info.changes) === 0) {
    return { ok: false, claim: getClaim(db, taskKey) };
  }
  return { ok: true, claim: getClaim(db, taskKey) };
}

// Uvolnění držitelem: done (dokončeno výsledkem),
// released (vzdání se s důvodem), paused (pozastavení).
export function releaseClaim(db, { taskKey, holderTokenId,
  holderActor, mode = "released", reason = null, nowIso,
  force = false, fencingVersion = null }) {
  const state = ["done", "paused"].includes(mode)
    ? mode : "released";
  const info = force
    ? db.prepare(
        `UPDATE task_claims SET state = ?, released_at = ?,
           release_reason = ?, updated_at = ?
          WHERE task_key = ? AND state = 'active'`,
      ).run(state, nowIso, reason, nowIso, taskKey)
    : db.prepare(
        `UPDATE task_claims SET state = ?, released_at = ?,
           release_reason = ?, updated_at = ?
          WHERE task_key = ? AND state = 'active'
            AND holder_token_id = ?
            AND (? IS NULL OR fencing_version = ?)`,
      ).run(state, nowIso, reason, nowIso, taskKey,
        holderTokenId, fencingVersion, fencingVersion);
  if (Number(info.changes) === 0) {
    return { ok: false, claim: getClaim(db, taskKey) };
  }
  logClaimEvent(db, taskKey, state, holderActor, reason,
    nowIso);
  return { ok: true, claim: getClaim(db, taskKey) };
}

export function claimEvents(db, taskKey) {
  return db.prepare(
    `SELECT event, actor, note, created_at
       FROM task_claim_events WHERE task_key = ?
      ORDER BY id ASC`,
  ).all(taskKey).map((e) => ({ event: e.event,
    actor: e.actor, note: e.note, createdAt: e.created_at }));
}
