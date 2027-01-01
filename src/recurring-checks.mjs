// Pravidelné (recurring) kontroly — proud C, položky
// 6, 10, 13, 20, 21 z znovuotevřených 52 (29. 12. 2026).
//
// Recurring povinnost nejde uzavřít jednorázovým „hotovo":
// tady je registr kontrol, záznam každého běhu (kdo, kdy,
// výsledek, důkaz) a eskalace při tichu. Modul sám nic
// nekontroluje navenek, nenasazuje, nemaže a nepřepíná
// žádné přepínače — jen eviduje běhy, které vykoná tým
// (agent přes API / člověk v Controlu), a pravdivě ukazuje
// poslední běh a ticho. Eskalace patří Sofii a Kláře,
// nikdy Jiřímu. Od 1.22.79 se eskalace i doručuje do
// schránky (INFO Sofii a Kláře, dedup podle eskalace,
// starší nedoručená téhož checku se označí superseded,
// ať schránku nezaplaví historie) a tick běží každou
// minutu z hlídače pravidel, ne až při GET přehledu
// (nalezeno živě 29. 12. 2026: eskalace id 34 vznikla
// 05:40Z, ale v schránce nebyla).

export const RECURRING_CHECKS = [
  {
    id: "support-tickety",
    label: "Automatická kontrola support ticketů",
    item: 13,
    intervalMinutes: 15,
    silenceMinutes: 31,
    window: null,
    owner: "sofie",
    description:
      "Projít nové a čekající support tickety; urgentní " +
      "vyřídit nebo eskalovat Sofii.",
  },
  {
    id: "fronta-chatu-a-podpory",
    label: "Fronta chatu a support ticketů á ~15 minut 7:00–23:00",
    item: 20,
    intervalMinutes: 15,
    silenceMinutes: 31,
    // Okno v Europe/Prague; mimo okno se ticho nepočítá.
    window: { fromHour: 7, toHour: 23, timeZone: "Europe/Prague" },
    owner: "sofie",
    description:
      "V okně 7:00–23:00 každých ~15 minut projít frontu " +
      "chatu a support ticketů.",
  },
  {
    id: "denni-audit-vps",
    label: "Denní auditní systém VPS",
    item: 6,
    intervalMinutes: 24 * 60,
    silenceMinutes: 26 * 60,
    window: null,
    owner: "sofie",
    description:
      "Denní audit VPS: zdraví služeb, disk, zálohy, " +
      "chyby; nález opravit nebo zapsat do fronty.",
  },
  {
    id: "nocni-aktualnost-ekosystemu",
    label: "Noční kontrola aktuálnosti informací ekosystému",
    item: 10,
    intervalMinutes: 24 * 60,
    silenceMinutes: 26 * 60,
    window: null,
    owner: "sofie",
    description:
      "Každou noc zkontrolovat aktuálnost informací " +
      "celého ekosystému (verze, stránky, zápisy).",
  },
  {
    id: "zpravy-a-notifikace",
    label: "Kontrola modulu zpráv a notifikací",
    item: 21,
    intervalMinutes: 15,
    silenceMinutes: 31,
    window: { fromHour: 7, toHour: 23, timeZone: "Europe/Prague" },
    owner: "sofie",
    description:
      "Ověřit doručování zpráv a notifikací (fronta, " +
      "nedoručené, chyby); samotnou opravu modulu " +
      "tenhle záznam nenahrazuje.",
  },
];

export const RECURRING_CHECK_IDS = RECURRING_CHECKS.map((c) => c.id);
export const ESCALATION_RECIPIENTS = ["sofie", "klara"];

export function ensureRecurringCheckTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS recurring_check_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      check_id TEXT NOT NULL,
      actor TEXT NOT NULL,
      actor_kind TEXT,
      status TEXT NOT NULL CHECK (status IN ('ok','partial','fail')),
      summary TEXT NOT NULL DEFAULT '',
      evidence TEXT NOT NULL DEFAULT '',
      counts_json TEXT NOT NULL DEFAULT '{}',
      finished_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_recurring_runs_check
      ON recurring_check_runs(check_id, finished_at DESC);
    CREATE TABLE IF NOT EXISTS recurring_check_escalations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      check_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      dedup_key TEXT NOT NULL UNIQUE,
      recipients_json TEXT NOT NULL DEFAULT '["sofie","klara"]',
      last_run_at TEXT,
      created_at TEXT NOT NULL,
      delivered_at TEXT,
      mailbox_ids_json TEXT NOT NULL DEFAULT '{}'
    );
  `);
  const cols = db.prepare(
    "PRAGMA table_info(recurring_check_escalations)")
    .all().map((r) => r.name);
  if (!cols.includes("delivered_at")) {
    db.exec("ALTER TABLE recurring_check_escalations " +
      "ADD COLUMN delivered_at TEXT");
  }
  if (!cols.includes("mailbox_ids_json")) {
    db.exec("ALTER TABLE recurring_check_escalations ADD " +
      "COLUMN mailbox_ids_json TEXT NOT NULL DEFAULT '{}'");
  }
}

const pragueFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Prague", year: "numeric",
  month: "2-digit", day: "2-digit", hour: "2-digit",
  minute: "2-digit", second: "2-digit", hour12: false,
});
function pragueParts(date) {
  const o = {};
  for (const x of pragueFmt.formatToParts(date)) o[x.type] = Number(x.value);
  o.hour %= 24;
  return o;
}
function pragueHour(date) { return pragueParts(date).hour; }
function wallToUtc(y, mo, d, h, mi) {
  let t = Date.UTC(y, mo - 1, d, h, mi);
  for (let i = 0; i < 3; i++) {
    const p = pragueParts(new Date(t));
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    const diff = Date.UTC(y, mo - 1, d, h, mi) - asUtc;
    if (!diff) break;
    t += diff;
  }
  return t;
}
export function inWindowAt(check, date) {
  if (!check.window) return true;
  const h = pragueHour(date);
  return h >= check.window.fromHour && h < check.window.toHour;
}
// Začátek příštího okna aritmeticky (dřív krok po
// minutách s novým Intl formátovačem v každém kroku:
// stovky ms na přehled a při opakovaném volání CPU
// špička, vlna 1.22.74 rollback).
export function nextWindowStart(check, date) {
  const p = pragueParts(date);
  let t = wallToUtc(p.year, p.month, p.day, check.window.fromHour, 0);
  if (t <= date.getTime()) {
    const n = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
    t = wallToUtc(n.getUTCFullYear(), n.getUTCMonth() + 1,
      n.getUTCDate(), check.window.fromHour, 0);
  }
  return new Date(t);
}
export function addInWindowMinutes(check, start, minutes) {
  let t = start.getTime(); let remaining = minutes;
  while (remaining > 0) {
    const p = pragueParts(new Date(t));
    const dayStart = wallToUtc(p.year, p.month, p.day, check.window.fromHour, 0);
    const dayEnd = wallToUtc(p.year, p.month, p.day, check.window.toHour, 0);
    if (t < dayStart) { t = dayStart; continue; }
    if (t >= dayEnd) { t = nextWindowStart(check, new Date(t)).getTime(); continue; }
    const step = Math.min(remaining, Math.floor((dayEnd - t) / 60000));
    if (step <= 0) { t = dayEnd; continue; }
    t += step * 60000; remaining -= step;
  }
  return new Date(t);
}
export function dueAtForCheck(check, lastRunAt) {
  if (!lastRunAt) return null;
  const nominal = new Date(new Date(lastRunAt).getTime() +
    check.intervalMinutes * 60000);
  if (!check.window || inWindowAt(check, nominal)) {
    return nominal.toISOString();
  }
  return nextWindowStart(check, nominal).toISOString();
}
export function escalateAtForCheck(check, lastRunAt) {
  if (!lastRunAt) return null;
  const due = new Date(dueAtForCheck(check, lastRunAt));
  const grace = Math.max(0,
    check.silenceMinutes - check.intervalMinutes);
  if (!check.window) {
    return new Date(due.getTime() + grace * 60000).toISOString();
  }
  return addInWindowMinutes(check, due, grace).toISOString();
}

// Minuty ticha očištěné o čas mimo okno kontroly. Pro okno
// 7–23: v noci se hodiny 23–7 nepočítají, takže večerní
// poslední běh ráno hned neeskaluje.
export function effectiveSilenceMinutes(check, lastRunAt, now) {
  if (!lastRunAt) return null;
  const start = new Date(lastRunAt).getTime();
  const end = now.getTime();
  if (!(end > start)) return 0;
  if (!check.window) return Math.floor((end - start) / 60000);
  const maxMs = 31 * 24 * 3600_000;
  let minutes = 0; let from = start;
  if (end - start > maxMs) {
    minutes += Math.floor((end - maxMs - start) / 60000);
    from = end - maxMs;
  }
  // Překryv s denními okny aritmeticky po dnech,
  // ne krok po minutách (až 44 640 Intl volání).
  let p = pragueParts(new Date(from));
  let day = Date.UTC(p.year, p.month - 1, p.day);
  const endP = pragueParts(new Date(end));
  const lastDay = Date.UTC(endP.year, endP.month - 1, endP.day);
  while (day <= lastDay) {
    const d = new Date(day);
    const ws = wallToUtc(d.getUTCFullYear(), d.getUTCMonth() + 1,
      d.getUTCDate(), check.window.fromHour, 0);
    const we = wallToUtc(d.getUTCFullYear(), d.getUTCMonth() + 1,
      d.getUTCDate(), check.window.toHour, 0);
    const overlap = Math.min(end, we) - Math.max(from, ws);
    if (overlap > 0) minutes += Math.floor(overlap / 60000);
    day += 86400_000;
  }
  return minutes;
}

export function validateRecurringRunInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const status = body.status ?? "ok";
  if (!["ok", "partial", "fail"].includes(status)) {
    return { error: "invalid_status" };
  }
  const summary = typeof body.summary === "string"
    ? body.summary.trim().slice(0, 500) : "";
  const evidence = typeof body.evidence === "string"
    ? body.evidence.trim().slice(0, 1000) : "";
  // NO EVIDENCE = NO CLAIM: uspesny i castecny beh bez
  // dukazu se nezapise (partial bez dukazu je jen tvrzeni);
  // selhani dukaz nepotrebuje, ale shrnuti ano.
  if (status !== "fail" && !evidence) {
    return { error: "evidence_required" };
  }
  if (!summary) return { error: "summary_required" };
  let counts = {};
  if (body.counts !== undefined) {
    if (!body.counts || typeof body.counts !== "object" ||
        Array.isArray(body.counts)) return { error: "invalid_counts" };
    for (const [k, v] of Object.entries(body.counts).slice(0, 20)) {
      if (!/^[a-zA-Z0-9_-]{1,40}$/.test(k) ||
          typeof v !== "number" || !Number.isFinite(v)) {
        return { error: "invalid_counts" };
      }
      counts[k] = v;
    }
  }
  return { status, summary, evidence, counts };
}

function runView(row) {
  if (!row) return null;
  let counts = {};
  try { counts = JSON.parse(row.counts_json || "{}"); } catch { /* {} */ }
  return {
    id: Number(row.id), checkId: row.check_id,
    actor: row.actor, actorKind: row.actor_kind ?? null,
    status: row.status, summary: row.summary,
    evidence: row.evidence, counts,
    finishedAt: row.finished_at,
  };
}

export function recordRecurringRun(db, checkId, input, actor, actorKind, nowIso) {
  ensureRecurringCheckTables(db);
  const info = db.prepare(
    `INSERT INTO recurring_check_runs
       (check_id, actor, actor_kind, status, summary,
        evidence, counts_json, finished_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(checkId, actor, actorKind ?? null, input.status,
    input.summary, input.evidence,
    JSON.stringify(input.counts ?? {}), nowIso);
  return runView(db.prepare(
    "SELECT * FROM recurring_check_runs WHERE id = ?",
  ).get(Number(info.lastInsertRowid)));
}


function escalationView(e) {
  let mailbox = {};
  try { mailbox = JSON.parse(e.mailbox_ids_json || "{}"); }
  catch { /* {} */ }
  return {
    id: Number(e.id), checkId: e.check_id, reason: e.reason,
    recipients: JSON.parse(e.recipients_json),
    lastRunAt: e.last_run_at, createdAt: e.created_at,
    deliveredAt: e.delivered_at ?? null,
    mailboxMessageIds: mailbox,
  };
}

const RECIPIENT_PERSON = { sofie: "Sofie", klara: "Klára" };

// Rozliseni prijemce eskalace na konkretni token.
// Nalezeno zive 29.12.2026 na 1.22.79: lookup jen podle
// person_name='Sofie' dorucil eskalace 17947-17955 na
// token 9998 sofie-hostitel (person_name Sofie), zatimco
// schranka Sofie je token 3 name='sofie' bez person_name
// Sofie; zpravy zustaly new/nedorucene a Sofie je ve sve
// schrance nevidela. Hlavni AI se proto hleda presne
// name='sofie' / role='hlavni-ai' (stejne jako first
// message cesta v serveru), Klára pres roli
// zastupkyne-sofie, person_name je az zaloha. Kdyz
// presny token chybi, doruceni se pravdive nedokonci
// (complete=false), nez aby slo do cizi schranky.
function tokenColumns(db) {
  try {
    return new Set(db.prepare("PRAGMA table_info(agent_tokens)")
      .all().map((r) => r.name));
  } catch { return new Set(); }
}
export function resolveRecipientToken(db, recipient) {
  const person = RECIPIENT_PERSON[recipient];
  if (!person) return null;
  const cols = tokenColumns(db);
  const sel = "SELECT id" +
    (cols.has("subject_email") ? ", subject_email" : "") +
    " FROM agent_tokens WHERE " +
    (cols.has("revoked_at") ? "revoked_at IS NULL AND " : "");
  const get = (where, ...args) => {
    try { return db.prepare(sel + where).get(...args) ?? null; }
    catch { return null; }
  };
  if (recipient === "sofie") {
    if (cols.has("name") || cols.has("role")) {
      const cond = [];
      if (cols.has("name")) cond.push("name = 'sofie'");
      if (cols.has("role")) cond.push("role = 'hlavni-ai'");
      const order = cols.has("name")
        ? " ORDER BY CASE WHEN name = 'sofie' THEN 0 ELSE 1 END, id"
        : " ORDER BY id";
      const hit = get(`(${cond.join(" OR ")})${order} LIMIT 1`);
      if (hit) return hit;
      // Presny token hlavni AI chybi: nedorucovat na
      // jiny token se stejnym person_name (sofie-hostitel).
      return null;
    }
  }
  if (recipient === "klara" && cols.has("role")) {
    const hit = get("role = 'zastupkyne-sofie' ORDER BY id LIMIT 1");
    if (hit) return hit;
  }
  if (cols.has("person_name")) {
    return get("person_name = ? ORDER BY id LIMIT 1", person);
  }
  return null;
}
// Obecna osoba (rozhodnuti v chatu): Sofie/Klára stejne
// presne jako eskalace, ostatni podle person_name.
export function resolvePersonToken(db, personName) {
  if (personName === "Sofie") {
    return resolveRecipientToken(db, "sofie");
  }
  if (personName === "Klára") {
    return resolveRecipientToken(db, "klara");
  }
  const cols = tokenColumns(db);
  if (!cols.has("person_name")) return null;
  try {
    return db.prepare(
      "SELECT id" +
      (cols.has("subject_email") ? ", subject_email" : "") +
      " FROM agent_tokens WHERE " +
      (cols.has("revoked_at") ? "revoked_at IS NULL AND " : "") +
      "person_name = ? ORDER BY id LIMIT 1").get(personName) ?? null;
  } catch { return null; }
}
function escalationBody(e, check) {
  return `${e.reason}\n\nKontrola: ${e.check_id}` +
    (check ? ` (${check.label}, polozka ${check.item})` : "") +
    `\nEskalace id: ${e.id}, vytvorena ${e.created_at}.` +
    `\nProsim vykonat kontrolu a zapsat beh s dukazem ` +
    `pres POST recurring-checks/${e.check_id}/runs; ` +
    `bez dukazu se beh nezapise.`;
}
function insertEscalationMessage(db, e, check, token, now, nowIso) {
  const info = db.prepare(`INSERT INTO agent_messages
    (sender_token_id, sender_actor, recipient_token_id,
     recipient_subject_id, recipient_email, recipient_role,
     product_id, subject, body, priority, status,
     expires_at, created_at, msg_type)
    VALUES (NULL, 'recurring-checks', ?, NULL, ?, NULL,
     NULL, ?, ?, 'high', 'new', ?, ?, 'info')`).run(
    token.id, token.subject_email || null,
    `Eskalace pravidelne kontroly: ${check?.label ?? e.check_id}`,
    escalationBody(e, check),
    new Date(now.getTime() + 30 * 86_400_000).toISOString(),
    nowIso);
  const msgId = Number(info.lastInsertRowid);
  try {
    db.prepare("UPDATE agent_messages SET thread_id = ? " +
      "WHERE id = ?").run(msgId, msgId);
  } catch { /* thread_id sloupec nemusi existovat */ }
  return msgId;
}

// Doruceni eskalaci do schranky: INFO zprava kazdemu
// prijemci (Sofie/Klara) pres jeho token, dedup podle
// radku eskalace (mailbox_ids_json per prijemce, opakovany
// tick nic neduplikuje). Jen nejnovejsi nedorucena
// eskalace kazde kontroly se dorucuje; starsi se oznaci
// superseded, at historie nezaplavi schranku. Bez tabulek
// schranky (standalone test) se nic neshodi a doruceni
// pravdive hlasi skipped.
export function deliverRecurringEscalations(db, now = new Date()) {
  ensureRecurringCheckTables(db);
  const tables = new Set(db.prepare(
    "SELECT name FROM sqlite_master WHERE type='table'")
    .all().map((r) => r.name));
  if (!tables.has("agent_messages") ||
      !tables.has("agent_tokens")) {
    return { delivered: 0, superseded: 0, repaired: 0,
      skipped: "mailbox_tables_missing",
      missingRecipients: [] };
  }
  const nowIso = now.toISOString();
  // Oprava uz dorucenych eskalaci do spatne schranky
  // (1.22.79: Sofie -> sofie-hostitel): kdyz evidovana
  // zprava patri jinemu tokenu, nez je spravny prijemce,
  // posle se jedna kopie spravnemu a evidence se prepise
  // (stara id zustava jako <r>SupersededMessageId).
  // Opakovany tick po oprave nic neduplikuje, protoze
  // evidovana zprava uz patri spravnemu tokenu.
  // Retest 1.22.81 (29. 12. 2026): evidence opravy
  // nenesla cas opravy (deliveredAt zustaval cas puvodniho
  // spatneho doruceni) a nedohledany token / chybejici
  // evidovana zprava se pri oprave tise preskocily.
  // Oprava proto zapisuje <r>RepairedAt, chybejici
  // prijemce hlasi v missingRecipients i pri oprave a
  // starsi oprave bez RepairedAt ho doplni z created_at
  // opravene zpravy, bez odeslani dalsi kopie.
  let repaired = 0;
  const missingRecipients = [];
  const deliveredRows = db.prepare(
    `SELECT * FROM recurring_check_escalations
      WHERE delivered_at IS NOT NULL
      ORDER BY id DESC LIMIT 20`).all();
  for (const e of deliveredRows) {
    let mailbox = {};
    try { mailbox = JSON.parse(e.mailbox_ids_json || "{}"); }
    catch { continue; }
    if (mailbox.supersededBy) continue;
    const check = RECURRING_CHECKS.find((c) => c.id === e.check_id);
    let changed = false;
    for (const r of JSON.parse(e.recipients_json || "[]")) {
      if (!mailbox[r]) continue;
      const token = resolveRecipientToken(db, r);
      if (!token) {
        missingRecipients.push({ escalationId: Number(e.id),
          checkId: e.check_id, recipient: r,
          person: RECIPIENT_PERSON[r] ?? null,
          reason: "token_missing", phase: "repair" });
        continue;
      }
      let msg = null;
      try {
        msg = db.prepare(
          "SELECT recipient_token_id, created_at " +
          "FROM agent_messages WHERE id = ?").get(mailbox[r]);
      } catch { msg = null; }
      if (msg && Number(msg.recipient_token_id) === Number(token.id)) {
        if (mailbox[`${r}TokenId`] !== Number(token.id)) {
          mailbox[`${r}TokenId`] = Number(token.id);
          changed = true;
        }
        if (mailbox[`${r}SupersededMessageId`] &&
            !mailbox[`${r}RepairedAt`] && msg.created_at) {
          mailbox[`${r}RepairedAt`] = msg.created_at;
          changed = true;
        }
        continue;
      }
      if (!msg) {
        missingRecipients.push({ escalationId: Number(e.id),
          checkId: e.check_id, recipient: r,
          person: RECIPIENT_PERSON[r] ?? null,
          reason: "message_missing", phase: "repair" });
        continue;
      }
      const msgId = insertEscalationMessage(
        db, e, check, token, now, nowIso);
      mailbox[`${r}SupersededMessageId`] = mailbox[r];
      mailbox[r] = msgId;
      mailbox[`${r}TokenId`] = Number(token.id);
      mailbox[`${r}RepairedAt`] = nowIso;
      changed = true; repaired += 1;
    }
    if (changed) {
      db.prepare(
        `UPDATE recurring_check_escalations
            SET mailbox_ids_json = ? WHERE id = ?`).run(
        JSON.stringify(mailbox), e.id);
    }
  }
  const pending = db.prepare(
    `SELECT * FROM recurring_check_escalations
      WHERE delivered_at IS NULL ORDER BY id ASC`).all();
  const newestByCheck = new Map();
  for (const e of pending) newestByCheck.set(e.check_id, e.id);
  let delivered = 0; let superseded = 0;
  for (const e of pending) {
    if (newestByCheck.get(e.check_id) !== e.id) {
      db.prepare(
        `UPDATE recurring_check_escalations
            SET delivered_at = ?, mailbox_ids_json = ?
          WHERE id = ? AND delivered_at IS NULL`).run(
        nowIso, JSON.stringify(
          { supersededBy: Number(newestByCheck.get(e.check_id)) }),
        e.id);
      superseded += 1;
      continue;
    }
    let mailbox = {};
    try { mailbox = JSON.parse(e.mailbox_ids_json || "{}"); }
    catch { mailbox = {}; }
    const check = RECURRING_CHECKS.find((c) => c.id === e.check_id);
    const recipients = JSON.parse(e.recipients_json || "[]");
    let complete = true;
    for (const r of recipients) {
      if (mailbox[r]) continue;
      const person = RECIPIENT_PERSON[r];
      const token = resolveRecipientToken(db, r);
      if (!token) {
        // Nedohledany prijemce se hlasi v delivery, ne
        // tise delivered 0 kazdou minutu (nalez Klary
        // 17925); eskalace zustava nedorucena a tick ji
        // zkusi znovu, az token vznikne/opravi se jmeno.
        // Sofie/Klara se hledaji presne (proud B), ne
        // podle person_name (sofie-hostitel).
        complete = false;
        missingRecipients.push({ escalationId: Number(e.id),
          checkId: e.check_id, recipient: r,
          person: person ?? null });
        continue;
      }
      // INSERT zpravy a zapis mailbox id v jedne
      // transakci (savepoint): pad mezi nimi nesmi pri
      // dalsim ticku poslat duplikat temuz prijemci.
      db.exec("SAVEPOINT recurring_delivery");
      let msgId;
      try {
      msgId = insertEscalationMessage(
        db, e, check, token, now, nowIso);
      mailbox[r] = msgId;
      mailbox[`${r}TokenId`] = Number(token.id);
      db.prepare(
        `UPDATE recurring_check_escalations
            SET mailbox_ids_json = ? WHERE id = ?`).run(
        JSON.stringify(mailbox), e.id);
      db.exec("RELEASE recurring_delivery");
      } catch (err) {
        try { db.exec("ROLLBACK TO recurring_delivery");
          db.exec("RELEASE recurring_delivery"); } catch {}
        throw err;
      }
    }
    if (complete) {
      db.prepare(
        `UPDATE recurring_check_escalations
            SET delivered_at = ?, mailbox_ids_json = ?
          WHERE id = ?`).run(nowIso, JSON.stringify(mailbox), e.id);
      delivered += 1;
    }
  }
  return { delivered, superseded, repaired, skipped: null,
    missingRecipients };
}

// Minutovy tick: vyhodnoti ticho, zapise eskalace a
// doruceni do schranky; vraci cerstvy prehled po doruceni.
export function recurringTick(db, now = new Date()) {
  recurringChecksOverview(db, now, { escalate: true });
  const delivery = deliverRecurringEscalations(db, now);
  const overview = recurringChecksOverview(db, now,
    { escalate: false });
  overview.delivery = delivery;
  return overview;
}

// Stav všech kontrol k času `now`. S `escalate: true`
// zapíše eskalaci při tichu/selhání, dedupovanou podle
// posledního běhu (stejné ticho neeskaluje opakovaně;
// nový běh a nové ticho eskaluje znovu).
export function recurringChecksOverview(db, now = new Date(),
  { escalate = false } = {}) {
  ensureRecurringCheckTables(db);
  const nowIso = now.toISOString();
  const checks = RECURRING_CHECKS.map((check) => {
    const last = db.prepare(
      `SELECT * FROM recurring_check_runs WHERE check_id = ?
        ORDER BY finished_at DESC, id DESC LIMIT 1`,
    ).get(check.id);
    const runs = Number(db.prepare(
      "SELECT COUNT(*) AS c FROM recurring_check_runs WHERE check_id = ?",
    ).get(check.id).c);
    const silence = effectiveSilenceMinutes(
      check, last?.finished_at ?? null, now);
    const inWindow = inWindowAt(check, now);
    const dueAt = dueAtForCheck(check, last?.finished_at ?? null);
    const escalateAt = escalateAtForCheck(
      check, last?.finished_at ?? null);
    // Naléhavost první (selhání/ticho/po termínu), pak
    // pravdivý výsledek posledního běhu: partial nikdy
    // nesvítí jako ok ani se neschová za mimo-okno
    // (okno říká samostatné pole inWindow).
    let state;
    if (!last) state = "nikdy-nebezel";
    else if (last.status === "fail") state = "selhalo";
    else if ((escalateAt && now.getTime() > Date.parse(escalateAt)) ||
        (silence !== null && silence > check.silenceMinutes)) {
      state = "ticho";
    } else if (inWindow && dueAt &&
        now.getTime() > Date.parse(dueAt)) {
      state = "po-terminu";
    } else if (last.status === "partial") state = "partial";
    else if (!inWindow) state = "mimo-okno";
    else state = "ok";
    const escalationNeeded =
      state === "nikdy-nebezel" || state === "ticho" ||
      state === "selhalo";
    let escalation = null;
    const dedupKey = `${check.id}:${state}:` +
      (last ? `run-${last.id}` : "never");
    if (escalationNeeded) {
      // Existujici eskalace se ukazuje i bez zapisu
      // (po ticku vcetne doruceni do schranky).
      escalation = db.prepare(
        `SELECT * FROM recurring_check_escalations
          WHERE dedup_key = ?`).get(dedupKey) ?? null;
    }
    if (escalate && escalationNeeded) {
      const reason = state === "nikdy-nebezel"
        ? `Kontrola „${check.label}“ zatím nemá žádný ` +
          `zaznamenaný běh; eskalace Sofii/Kláře.`
        : state === "selhalo"
          ? `Poslední běh kontroly „${check.label}“ selhal ` +
            `(${last.finished_at}, ${last.actor}); ` +
            `eskalace Sofii/Kláře.`
          : `Kontrola „${check.label}“ mlčí ${silence} min ` +
            `v okně (práh ${check.silenceMinutes} min, ` +
            `termín ${dueAt}, eskalace od ${escalateAt}, ` +
            `poslední běh ${last.finished_at}); ` +
            `eskalace Sofii/Kláře.`;
      db.prepare(
        `INSERT OR IGNORE INTO recurring_check_escalations
           (check_id, reason, dedup_key, recipients_json,
            last_run_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(check.id, reason, dedupKey,
        JSON.stringify(ESCALATION_RECIPIENTS),
        last?.finished_at ?? null, nowIso);
      escalation = db.prepare(
        `SELECT * FROM recurring_check_escalations
          WHERE dedup_key = ?`,
      ).get(dedupKey);
    }
    return {
      ...check,
      state,
      inWindow,
      runs,
      lastRun: runView(last),
      lastRunAt: last?.finished_at ?? null,
      // silenceMinutes z definice kontroly je PRÁH
      // eskalace a nesmí ho přepsat naměřené ticho;
      // to nese samostatné silenceElapsedMinutes.
      silenceMinutes: check.silenceMinutes,
      silenceThresholdMinutes: check.silenceMinutes,
      silenceElapsedMinutes: silence,
      dueAt,
      escalateAt,
      escalationNeeded,
      escalationRecipients: escalationNeeded
        ? [...ESCALATION_RECIPIENTS] : [],
      escalation: escalation ? escalationView(escalation) : null,
    };
  });
  const history = db.prepare(
    `SELECT * FROM recurring_check_runs
      ORDER BY finished_at DESC, id DESC LIMIT 20`,
  ).all().map(runView);
  const escalations = db.prepare(
    `SELECT * FROM recurring_check_escalations
      ORDER BY id DESC LIMIT 20`,
  ).all().map(escalationView);
  return {
    generatedAt: nowIso,
    checks,
    counts: {
      total: checks.length,
      // ok jen skutečné ok; partial a mimo-okno mají
      // vlastní počty, přehled falešně nezelená.
      // Součet ok+partial+mimoOkno+overdue+silent+failed
      // = total (stavy jsou disjunktní).
      ok: checks.filter((c) => c.state === "ok").length,
      partial: checks.filter((c) => c.state === "partial").length,
      mimoOkno: checks.filter(
        (c) => c.state === "mimo-okno").length,
      overdue: checks.filter((c) => c.state === "po-terminu").length,
      silent: checks.filter((c) => c.state === "ticho" ||
        c.state === "nikdy-nebezel").length,
      failed: checks.filter((c) => c.state === "selhalo").length,
      escalationNeeded: checks.filter(
        (c) => c.escalationNeeded).length,
    },
    history,
    escalations,
  };
}

// Historie behu jedne kontroly (audit nad limit 20
// v prehledu): strankovani limit/offset, novejsi prvni.
export function recurringCheckRuns(db, checkId,
  { limit = 50, offset = 0 } = {}) {
  ensureRecurringCheckTables(db);
  const safeLimit = Math.min(200, Math.max(1,
    Number.isFinite(limit) ? Math.floor(limit) : 50));
  const safeOffset = Math.max(0,
    Number.isFinite(offset) ? Math.floor(offset) : 0);
  const total = Number(db.prepare(
    "SELECT COUNT(*) AS c FROM recurring_check_runs " +
    "WHERE check_id = ?").get(checkId).c);
  const runs = db.prepare(
    `SELECT * FROM recurring_check_runs WHERE check_id = ?
      ORDER BY finished_at DESC, id DESC LIMIT ? OFFSET ?`,
  ).all(checkId, safeLimit, safeOffset).map(runView);
  return { checkId, total, count: runs.length,
    limit: safeLimit, offset: safeOffset, runs };
}
