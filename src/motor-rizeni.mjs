// Řízení Motoru (1.21.1, Jiří 26. 12. 2026 11:10
// schválený návrh): ověřený stack Controlu je Node
// >=22.5 bez závislostí + node:sqlite (jeden soubor DB),
// PostgreSQL v Controlu není. pg-boss i Graphile Worker
// vyžadují PostgreSQL a DBOS durable execution taky
// stojí na Postgresu — zavádět kvůli interním jobům
// druhou databázi nedává smysl. Interní joby, časovače
// a eskalace proto běží jako durable outbox přímo nad
// SQLite: unikátní dedup klíč v DB, lease při převzetí,
// pokusy a audit. Žádné cizí free API ani kredity.
//
// Vlna v pořadí schváleného návrhu: registr a stavový
// automat, atomické převzetí a zámky s viditelným
// stářím (task-claims + fencing), idempotence a
// duplicity, API filtry/stránkování buď fungují, nebo
// vrací chybu (nic se tiše neignoruje — nález Tomáše),
// audit a důkaz, inbox vs chat (přesměrování technických
// zpráv do schránky z 1.20.97 zůstává), brány a tokeny
// (bránu uvolní jen Sofie/majitel), přepočet statistik
// z registru, Lojza tvrdý filtr a vysvětlitelné skóre
// (motor-uceni). Lojza zůstává vypnutý, dokud ho Sofie
// nezapne postupně; připomínky/eskalace se bez zapnutého
// Lojzy neodesílají, jen čekají jako durable joby.
import { ensureUnifiedTables, UNIFIED_STATES,
  canonicalTaskCounts }
  from "./task-registry.mjs";
import { claimView, getClaim } from "./task-claims.mjs";
import { WAITING_ON, EVIDENCE_LEVELS, structuredWaiting }
  from "./motor-fields.mjs";
import { validateGateClosure, gateExpired,
  GATE_ESCALATE_ONLY } from "./vynuceni-bran.mjs";

export const MOTOR_STACK = {
  runtime: "Node >=22.5, bez závislostí (node:http)",
  database: "SQLite přes node:sqlite, jeden soubor",
  postgres: false,
  jobEngine: "interní durable outbox nad SQLite",
  rejected: [
    "pg-boss: vyžaduje PostgreSQL, Control ho nemá",
    "Graphile Worker: vyžaduje PostgreSQL",
    "DBOS: durable execution nad PostgreSQL",
  ],
  externalApi: "žádné, data jen naše",
};

// Stavový automat registru: povolené přechody. ARCHIV je
// terminální (duplicita se nemaže ani nevrací), HOTOVO
// jde znovuotevřít jen bránou Sofie s důvodem, z
// CEKA_BRANA ven jen bránou Sofie/majitele.
export const MOTOR_TRANSITIONS = {
  NOVY: ["PREVZATY", "CEKA_BRANA", "HOTOVO", "ARCHIV"],
  PREVZATY: ["NOVY", "CEKA_BRANA", "HOTOVO", "ARCHIV"],
  CEKA_BRANA: ["NOVY", "PREVZATY", "HOTOVO", "ARCHIV"],
  HOTOVO: ["NOVY"],
  ARCHIV: [],
};
export const MOTOR_JOB_KINDS = ["reminder", "escalation",
  "stats-recount", "wiki-check"];
// Tvrdý filtr Lojzy: co nikdy nepřiřadí ani nepošle,
// bez ohledu na skóre učení.
export const LOJZA_HARD_FILTERS = [
  "brána (nasazení, publikování, peníze, tajemství, mazání, tokeny, role, licence) vždy jen Sofie jako ČEKÁ",
  "ARCHIV duplicity a HOTOVO se nepřiřazují",
  "úkol s aktivním zámkem jiného kolegy se nepřiřazuje",
  "zamčená priorita Jiřího/Sofie a ruční vrstva se nepřepisují, učení řadí až zbytek",
  "technické výsledky patří do schránky, ne do společného chatu",
  "bez zapnutého Lojzy se připomínky ani eskalace neodesílají",
];

const ensured = new WeakSet();
export function ensureMotorTables(db) {
  ensureUnifiedTables(db);
  if (ensured.has(db)) return;
  ensured.add(db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS unified_task_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id TEXT NOT NULL,
      event TEXT NOT NULL,
      from_state TEXT, to_state TEXT,
      actor TEXT NOT NULL DEFAULT '',
      reason TEXT NOT NULL DEFAULT '',
      evidence TEXT NOT NULL DEFAULT '',
      dedup_key TEXT UNIQUE,
      created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_ute_task
      ON unified_task_events(task_id, id);
    CREATE TABLE IF NOT EXISTS motor_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      task_id TEXT,
      dedup_key TEXT NOT NULL UNIQUE,
      payload TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'pending',
      run_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      lease_until TEXT,
      result TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_motor_jobs_due
      ON motor_jobs(status, run_at);
  `);
  const cols = db.prepare(
    "PRAGMA table_info(unified_tasks)").all()
    .map((r) => r.name);
  if (!cols.includes("gate_reason")) db.exec(
    "ALTER TABLE unified_tasks ADD COLUMN " +
    "gate_reason TEXT NOT NULL DEFAULT ''");
  if (!cols.includes("gate_reason_code")) db.exec(
    "ALTER TABLE unified_tasks ADD COLUMN " +
    "gate_reason_code TEXT NOT NULL DEFAULT ''");
  if (!cols.includes("gate_expires_at")) db.exec(
    "ALTER TABLE unified_tasks ADD COLUMN " +
    "gate_expires_at TEXT");
  if (!cols.includes("version")) db.exec(
    "ALTER TABLE unified_tasks ADD COLUMN " +
    "version INTEGER NOT NULL DEFAULT 1");
}

// Striktní filtry/stránkování: neznámý parametr, neplatný
// stav, limit ani offset = chyba 400, nikdy tiché
// ignorování (třída nálezů Tomáše 25.–26. 12. 2026).
export function parseMotorQuery(params, allowed) {
  const out = {};
  for (const key of params.keys()) {
    if (!allowed.includes(key)) {
      return { error: "unknown_filter",
        message: `Neznámý filtr ${key}; povolené: ${allowed.join(", ")}.` };
    }
  }
  for (const key of allowed) {
    const v = params.get(key);
    if (v != null && v !== "") out[key] = v;
  }
  if (out.waitingOn && !WAITING_ON.includes(out.waitingOn)) {
    return { error: "invalid_waiting_on",
      message: `waitingOn musí být jeden z ${WAITING_ON.join(", ")}.` };
  }
  if (out.evidenceLevel &&
      !EVIDENCE_LEVELS.includes(out.evidenceLevel)) {
    return { error: "invalid_evidence_level",
      message: `evidenceLevel musí být jeden z ${EVIDENCE_LEVELS.join(", ")}.` };
  }
  if (out.state && !UNIFIED_STATES.includes(out.state)) {
    return { error: "invalid_state",
      message: `Stav musí být jeden z ${UNIFIED_STATES.join(", ")}.` };
  }
  if (out.kind && !MOTOR_JOB_KINDS.includes(out.kind)) {
    return { error: "invalid_kind",
      message: `Druh jobu musí být jeden z ${MOTOR_JOB_KINDS.join(", ")}.` };
  }
  if (out.status && !["pending", "running", "done",
      "failed"].includes(out.status)) {
    return { error: "invalid_status",
      message: "Stav jobu: pending, running, done, failed." };
  }
  out.limit = out.limit == null ? 50 : Number(out.limit);
  out.offset = out.offset == null ? 0 : Number(out.offset);
  if (!Number.isInteger(out.limit) || out.limit < 1 ||
      out.limit > 500) {
    return { error: "invalid_limit",
      message: "limit musí být celé číslo 1–500." };
  }
  if (!Number.isInteger(out.offset) || out.offset < 0) {
    return { error: "invalid_offset",
      message: "offset musí být celé číslo >= 0." };
  }
  return { filters: out };
}

const claimKeyOf = (t) => t.root_message_id
  ? `msg:${t.root_message_id}`
  : t.checklist_id ? `queue:${t.checklist_id}` : null;

export function motorTaskView(db, t, nowMs = Date.now()) {
  const key = claimKeyOf(t);
  let claim = null;
  if (key) {
    try { claim = claimView(getClaim(db, key), nowMs); }
    catch { claim = null; }
  }
  const waiting = structuredWaiting({
    waitingOn: claim?.waitingOn || t.waiting_on,
    gateOwner: claim?.gateOwner || t.gate_owner,
    blockedReason: claim?.blockedReason || t.blocked_reason,
    dueAt: claim?.dueAt || t.due_at,
    gate: t.gate_reason, state: t.state });
  let resultIds = [];
  try { resultIds = JSON.parse(t.result_message_ids || "[]"); }
  catch { resultIds = []; }
  return {
    id: t.id, title: t.title, project: t.project,
    state: t.state, assignee: t.assignee,
    evidence: t.evidence || null,
    evidenceLevel: t.evidence_level || "none",
    resultMessageIds: resultIds,
    verifiedBy: t.verified_by || null,
    verifiedAt: t.verified_at || null,
    parentTaskId: t.parent_task_id || null,
    waitingOn: waiting.waitingOn,
    gateOwner: waiting.gateOwner,
    blockedReason: waiting.blockedReason,
    dueAt: waiting.dueAt,
    // Aktivní claim odděleně od historického (1.22.0).
    activeClaim: claim?.active ? claim : null,
    gateReason: t.gate_reason || null,
    gateReasonCode: t.gate_reason_code || null,
    gateExpiresAt: t.gate_expires_at || null,
    duplicateOf: t.duplicate_of || null,
    completedBy: t.completed_by || null,
    completedAt: t.completed_at || null,
    takenAt: t.taken_at || null,
    version: Number(t.version ?? 1),
    allowedNextStates: MOTOR_TRANSITIONS[t.state] ?? [],
    claim,
    createdAt: t.created_at, updatedAt: t.updated_at,
  };
}

// Expirace bran: po termínu se brána sama otevře zpět
// do NOVY s auditem; kódy tajemství/mazání/peníze/role/
// citlivý přepínač/bezpečnost se neotevírají automaticky,
// jen se označí eskalací v důvodu a prodlouží o den.
export function expireMotorGates(db, nowIso) {
  ensureMotorTables(db);
  const rows = db.prepare(
    "SELECT * FROM unified_tasks WHERE state = 'CEKA_BRANA' " +
    "AND gate_expires_at IS NOT NULL AND gate_expires_at <= ?")
    .all(nowIso);
  let reopened = 0, escalated = 0;
  for (const t of rows) {
    if (GATE_ESCALATE_ONLY.has(t.gate_reason_code)) {
      const next = new Date(Date.parse(nowIso) + 86400000)
        .toISOString();
      db.prepare("UPDATE unified_tasks SET gate_expires_at = ?, " +
        "gate_reason = ?, version = version + 1, updated_at = ? " +
        "WHERE id = ?").run(next,
        ("ESKALACE po expiraci brány držiteli: " +
         (t.gate_reason || t.gate_reason_code)).slice(0, 500),
        nowIso, t.id);
      escalated++;
    } else {
      db.prepare("UPDATE unified_tasks SET state = 'NOVY', " +
        "gate_reason = '', gate_reason_code = '', " +
        "gate_expires_at = NULL, version = version + 1, " +
        "updated_at = ? WHERE id = ?").run(nowIso, t.id);
      reopened++;
    }
    db.prepare("INSERT INTO unified_task_events (task_id, " +
      "event, from_state, to_state, actor, reason, evidence, " +
      "created_at) VALUES (?, 'gate_expired', 'CEKA_BRANA', ?, " +
      "'vynuceni-bran', ?, '', ?)").run(t.id,
      GATE_ESCALATE_ONLY.has(t.gate_reason_code)
        ? "CEKA_BRANA" : "NOVY",
      t.gate_reason_code || "", nowIso);
  }
  return { reopened, escalated };
}

export function listMotorTasks(db, f) {
  ensureMotorTables(db);
  expireMotorGates(db, new Date().toISOString());
  const where = [], args = [];
  if (f.state) { where.push("state = ?"); args.push(f.state); }
  if (f.assignee) {
    where.push("assignee = ?"); args.push(f.assignee);
  }
  if (f.project) {
    where.push("project = ?"); args.push(f.project);
  }
  if (f.waitingOn) {
    where.push("waiting_on = ?"); args.push(f.waitingOn);
  }
  if (f.evidenceLevel) {
    where.push("evidence_level = ?");
    args.push(f.evidenceLevel);
  }
  if (f.parentTaskId) {
    where.push("parent_task_id = ?");
    args.push(f.parentTaskId);
  }
  const sql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = db.prepare(
    `SELECT COUNT(*) n FROM unified_tasks ${sql}`)
    .get(...args).n;
  const rows = db.prepare(
    `SELECT * FROM unified_tasks ${sql}
      ORDER BY updated_at DESC, id ASC LIMIT ? OFFSET ?`)
    .all(...args, f.limit, f.offset);
  return { total, limit: f.limit, offset: f.offset,
    hasMore: f.offset + rows.length < total,
    totalScope: "filtrované záznamy registru " +
      "(unified_tasks) včetně ARCHIV, není-li filtr " +
      "state; kanonický počet úkolů je " +
      "canonicalTaskCounts",
    canonicalTaskCounts: canonicalTaskCounts(db),
    tasks: rows.map((t) => motorTaskView(db, t)) };
}

function eventView(r) {
  return { id: Number(r.id), taskId: r.task_id,
    event: r.event, fromState: r.from_state,
    toState: r.to_state, actor: r.actor,
    reason: r.reason || null,
    evidence: r.evidence || null,
    createdAt: r.created_at };
}

// Přechod stavu atomicky s auditem a idempotencí:
// stejný dedupKey vrátí původní událost bez druhé změny.
export function transitionMotorTask(db, {
  id, to, actor = "", evidence = "", completedBy = "",
  reason = "", duplicateOf = "", expectedVersion = null,
  dedupKey = null, canGate = false, nowIso,
  gateReasonCode = "", gateExpiresAt = null,
}) {
  ensureMotorTables(db);
  if (!UNIFIED_STATES.includes(to)) {
    return { error: "invalid_state", status: 400,
      message: `Stav musí být jeden z ${UNIFIED_STATES.join(", ")}.` };
  }
  db.exec("BEGIN IMMEDIATE");
  try {
    if (dedupKey) {
      const prev = db.prepare(
        "SELECT * FROM unified_task_events WHERE dedup_key = ?")
        .get(dedupKey);
      if (prev) {
        db.exec("COMMIT");
        const t = db.prepare(
          "SELECT * FROM unified_tasks WHERE id = ?")
          .get(prev.task_id);
        return { ok: true, replayed: true,
          event: eventView(prev),
          task: t ? motorTaskView(db, t) : null };
      }
    }
    const t = db.prepare(
      "SELECT * FROM unified_tasks WHERE id = ?").get(id);
    if (!t) {
      db.exec("ROLLBACK");
      return { error: "unknown_task", status: 404,
        message: "Úkol v registru není." };
    }
    const fail = (error, status, message) => {
      db.exec("ROLLBACK");
      return { error, status, message };
    };
    if (expectedVersion != null &&
        Number(t.version ?? 1) !== Number(expectedVersion)) {
      return fail("version_conflict", 409,
        "Úkol se mezitím změnil; načti ho znovu.");
    }
    if (t.state === to) {
      db.exec("COMMIT");
      return { ok: true, unchanged: true,
        task: motorTaskView(db, t) };
    }
    if (!(MOTOR_TRANSITIONS[t.state] ?? []).includes(to)) {
      return fail("invalid_transition", 409,
        `Přechod ${t.state} → ${to} stavový automat nedovoluje.`);
    }
    if ((t.state === "CEKA_BRANA" || t.state === "HOTOVO") &&
        !canGate) {
      return fail("gate_forbidden", 403,
        "Z brány ven i znovuotevření HOTOVO drží Sofie/majitel.");
    }
    if (to === "HOTOVO" && !String(evidence).trim()) {
      return fail("evidence_required", 400,
        "HOTOVO jen s důkazem.");
    }
    let gateClosure = null;
    if (to === "CEKA_BRANA") {
      gateClosure = validateGateClosure(
        { reasonCode: gateReasonCode, reason,
          expiresAt: gateExpiresAt },
        Date.parse(nowIso) || Date.now());
      if (!gateClosure.ok) {
        return fail(gateClosure.error, gateClosure.status,
          gateClosure.message);
      }
    }
    if (to === "ARCHIV") {
      if (!duplicateOf || duplicateOf === id) {
        return fail("duplicate_of_required", 400,
          "ARCHIV musí odkazovat na originál.");
      }
      const orig = db.prepare(
        "SELECT id FROM unified_tasks WHERE id = ?")
        .get(duplicateOf);
      if (!orig) {
        return fail("unknown_original", 400,
          "Originál duplicity v registru není.");
      }
    }
    if (t.state === "HOTOVO" && to === "NOVY" &&
        !String(reason).trim()) {
      return fail("reason_required", 400,
        "Znovuotevření musí nést důvod.");
    }
    db.prepare(`UPDATE unified_tasks SET state = ?,
        evidence = CASE WHEN ? = 'HOTOVO' THEN ?
          WHEN ? = 'NOVY' THEN '' ELSE evidence END,
        completed_by = CASE WHEN ? = 'HOTOVO' THEN ?
          WHEN ? = 'NOVY' THEN '' ELSE completed_by END,
        completed_at = CASE WHEN ? = 'HOTOVO' THEN ?
          WHEN ? = 'NOVY' THEN NULL ELSE completed_at END,
        gate_reason = CASE WHEN ? = 'CEKA_BRANA' THEN ?
          ELSE '' END,
        gate_reason_code = CASE WHEN ? = 'CEKA_BRANA' THEN ?
          ELSE '' END,
        gate_expires_at = CASE WHEN ? = 'CEKA_BRANA' THEN ?
          ELSE NULL END,
        duplicate_of = CASE WHEN ? = 'ARCHIV' THEN ?
          ELSE duplicate_of END,
        taken_at = CASE WHEN ? = 'PREVZATY'
          THEN COALESCE(taken_at, ?) ELSE taken_at END,
        version = version + 1, updated_at = ?
      WHERE id = ? AND version = ?`)
      .run(to, to, String(evidence).trim(), to,
        to, completedBy || actor, to,
        to, nowIso, to,
        to, String(reason).trim(),
        to, gateClosure?.reasonCode || "",
        to, gateClosure?.expiresAt || null,
        to, duplicateOf || null,
        to, nowIso, nowIso, id, Number(t.version ?? 1));
    const info = db.prepare(`INSERT INTO unified_task_events
        (task_id, event, from_state, to_state, actor,
         reason, evidence, dedup_key, created_at)
       VALUES (?, 'transition', ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, t.state, to, actor, String(reason).trim(),
        String(evidence).trim(), dedupKey, nowIso);
    const ev = db.prepare(
      "SELECT * FROM unified_task_events WHERE id = ?")
      .get(Number(info.lastInsertRowid));
    const after = db.prepare(
      "SELECT * FROM unified_tasks WHERE id = ?").get(id);
    db.exec("COMMIT");
    return { ok: true, event: eventView(ev),
      task: motorTaskView(db, after) };
  } catch (e) {
    try { db.exec("ROLLBACK"); } catch { /* zavřeno */ }
    throw e;
  }
}

export function enqueueMotorJob(db, {
  kind, taskId = null, dedupKey, runAt, payload = {},
  nowIso,
}) {
  ensureMotorTables(db);
  if (!MOTOR_JOB_KINDS.includes(kind)) {
    return { error: "invalid_kind", status: 400 };
  }
  if (!dedupKey || String(dedupKey).length > 200) {
    return { error: "dedup_key_required", status: 400,
      message: "Job musí nést dedupKey (idempotence)." };
  }
  if (!runAt || !Number.isFinite(Date.parse(runAt))) {
    return { error: "invalid_run_at", status: 400 };
  }
  const info = db.prepare(`INSERT OR IGNORE INTO motor_jobs
      (kind, task_id, dedup_key, payload, run_at,
       created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(kind, taskId, String(dedupKey),
      JSON.stringify(payload ?? {}).slice(0, 4000),
      new Date(runAt).toISOString(), nowIso, nowIso);
  const row = db.prepare(
    "SELECT * FROM motor_jobs WHERE dedup_key = ?")
    .get(String(dedupKey));
  return { ok: true, created: Number(info.changes) > 0,
    job: jobView(row) };
}

export function jobView(r) {
  if (!r) return null;
  let payload = {}, result = null;
  try { payload = JSON.parse(r.payload || "{}"); } catch {}
  try { result = r.result ? JSON.parse(r.result) : null; }
  catch { result = r.result; }
  return { id: Number(r.id), kind: r.kind,
    taskId: r.task_id, dedupKey: r.dedup_key,
    status: r.status, runAt: r.run_at,
    attempts: Number(r.attempts), payload, result,
    createdAt: r.created_at, updatedAt: r.updated_at };
}

export function listMotorJobs(db, f) {
  ensureMotorTables(db);
  const where = [], args = [];
  if (f.kind) { where.push("kind = ?"); args.push(f.kind); }
  if (f.status) {
    where.push("status = ?"); args.push(f.status);
  }
  if (f.taskId) {
    where.push("task_id = ?"); args.push(f.taskId);
  }
  const sql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = db.prepare(
    `SELECT COUNT(*) n FROM motor_jobs ${sql}`).get(...args).n;
  const rows = db.prepare(
    `SELECT * FROM motor_jobs ${sql}
      ORDER BY run_at ASC, id ASC LIMIT ? OFFSET ?`)
    .all(...args, f.limit, f.offset);
  return { total, limit: f.limit, offset: f.offset,
    hasMore: f.offset + rows.length < total,
    jobs: rows.map(jobView) };
}

// Běh durable jobů: převzetí lease atomicky, handler jen
// interní. Připomínka/eskalace bez zapnutého Lojzy se
// neodesílá ani neztrácí — job čeká (deferred).
export function processMotorJobs(db, {
  nowIso, limit = 20, lojzaEnabled = false,
} = {}) {
  ensureMotorTables(db);
  const due = db.prepare(`SELECT * FROM motor_jobs
      WHERE status = 'pending' AND run_at <= ?
      ORDER BY run_at ASC, id ASC LIMIT ?`)
    .all(nowIso, limit);
  const out = { processed: [], deferred: 0 };
  for (const job of due) {
    if (["reminder", "escalation"].includes(job.kind) &&
        !lojzaEnabled) { out.deferred++; continue; }
    const lease = new Date(Date.parse(nowIso) + 120_000)
      .toISOString();
    const claimed = db.prepare(`UPDATE motor_jobs
        SET status = 'running', attempts = attempts + 1,
            lease_until = ?, updated_at = ?
        WHERE id = ? AND status = 'pending'`)
      .run(lease, nowIso, job.id);
    if (!Number(claimed.changes)) continue;
    let result;
    if (job.kind === "stats-recount") {
      const counts = {};
      for (const r of db.prepare(
        `SELECT state, COUNT(*) n FROM unified_tasks
          GROUP BY state`).all()) counts[r.state] = r.n;
      result = { action: "recount", counts };
    } else if (job.task_id) {
      const t = db.prepare(
        "SELECT * FROM unified_tasks WHERE id = ?")
        .get(job.task_id);
      if (!t || ["HOTOVO", "ARCHIV"].includes(t.state)) {
        result = { action: "skip",
          reason: t ? `úkol je ${t.state}` : "úkol není" };
      } else {
        const ageMinutes = Math.max(0, Math.round(
          (Date.parse(nowIso) -
            Date.parse(t.updated_at)) / 60000));
        result = { action: job.kind, taskId: t.id,
          state: t.state, assignee: t.assignee || null,
          ageMinutes };
        db.prepare(`INSERT OR IGNORE INTO
            unified_task_events
            (task_id, event, from_state, to_state, actor,
             reason, dedup_key, created_at)
           VALUES (?, ?, ?, ?, 'motor', ?, ?, ?)`)
          .run(t.id, job.kind, t.state, t.state,
            `${job.kind} po ${ageMinutes} min bez změny`,
            `job:${job.dedup_key}`, nowIso);
      }
    } else {
      result = { action: job.kind, note: "bez úkolu" };
    }
    db.prepare(`UPDATE motor_jobs SET status = 'done',
        result = ?, lease_until = NULL, updated_at = ?
        WHERE id = ?`)
      .run(JSON.stringify(result), nowIso, job.id);
    out.processed.push({ id: Number(job.id),
      kind: job.kind, result });
  }
  // Zaseknuté lease po pádu procesu se vrátí do fronty.
  const reaped = db.prepare(`UPDATE motor_jobs
      SET status = 'pending', lease_until = NULL,
          updated_at = ?
      WHERE status = 'running' AND lease_until < ?`)
    .run(nowIso, nowIso);
  out.reaped = Number(reaped.changes);
  return out;
}

export function motorOverview(db) {
  ensureMotorTables(db);
  const counts = Object.fromEntries(
    UNIFIED_STATES.map((s) => [s, 0]));
  for (const r of db.prepare(
    "SELECT state, COUNT(*) n FROM unified_tasks GROUP BY state")
    .all()) counts[r.state] = r.n;
  const jobs = {};
  for (const r of db.prepare(
    "SELECT status, COUNT(*) n FROM motor_jobs GROUP BY status")
    .all()) jobs[r.status] = r.n;
  const audit = db.prepare(
    `SELECT * FROM unified_task_events
      ORDER BY id DESC LIMIT 20`).all().map(eventView);
  const canonical = canonicalTaskCounts(db);
  return { stack: MOTOR_STACK, transitions: MOTOR_TRANSITIONS,
    hardFilters: LOJZA_HARD_FILTERS, counts,
    // counts = záznamy registru po stavech včetně
    // ARCHIV; kanonický počet úkolů (bez duplicit)
    // je canonicalTaskCounts, stejně všude.
    canonicalTaskCounts: canonical,
    countsScope: canonical.scope,
    jobs, audit };
}

export function listMotorAudit(db, f) {
  ensureMotorTables(db);
  const where = [], args = [];
  if (f.taskId) {
    where.push("task_id = ?"); args.push(f.taskId);
  }
  const sql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = db.prepare(
    `SELECT COUNT(*) n FROM unified_task_events ${sql}`)
    .get(...args).n;
  const rows = db.prepare(
    `SELECT * FROM unified_task_events ${sql}
      ORDER BY id DESC LIMIT ? OFFSET ?`)
    .all(...args, f.limit, f.offset);
  return { total, limit: f.limit, offset: f.offset,
    hasMore: f.offset + rows.length < total,
    events: rows.map(eventView) };
}
