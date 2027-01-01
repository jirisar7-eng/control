// Lojza — autonomní dispečer Synthesis Control
// (Jiří 25. 12. 2026 12:04: „Ty dodáš jen úkoly,
// případně je zapíší ostatní a strojové učení má pak
// pracovat samo… Budem mu říkat Lojza"; 12:05 Wiki:
// nový nebo změněný článek sám zjistí, vyhodnotí,
// uzavře s důkazem, nebo pošle k doplnění).
//
// Sofie i ostatní jen zapíšou úkol do checklistu nebo
// schránky. Lojza sám seřadí podle učícího se skóre
// z historie, přiřadí podle specializace a vytížení,
// pošle ZADÁNÍ do schránky, hlídá převzetí zámkem,
// po 15 minutách připomene, po 60 minutách přeřadí
// nebo eskaluje Sofii, po výsledku s důkazem uzavře
// a nabídne další úkol. Brány nikdy sám: nasazení,
// publikování, peníze, tajemství, mazání, citlivé
// přepínače, tokeny a role označuje ČEKÁ a posílá
// Sofii. Zamčená priorita Jiřího a Sofie i ruční
// vrstva nad algoritmem se nepřepisují. Vnitřní cesta
// Synthesis, žádné tajemství, žádná dětská data.
import { createHash } from "node:crypto";
import { cpus, loadavg } from "node:os";
import { learnWeights } from "./mailbox-automat.mjs";
import { rankTasks, applyManualLayer, manualOrder }
  from "./engineering.mjs";
import { deriveMailboxThreads } from "./agent-messages.mjs";
import { ensureTaskClaimTables, getClaim, claimView }
  from "./task-claims.mjs";
import { ensureWikiTables, isPersonalWikiArticle }
  from "./wiki.mjs";
import { trainMotorFromRegistry, storedMotorModel,
  motorRecommend, motorOrderBoost, motorSummary,
  recordMotorFeedback }
  from "./motor-uceni.mjs";
import { enqueueMotorJob, processMotorJobs }
  from "./motor-rizeni.mjs";
import { syncUnifiedRegistry, registrySyncNeeded,
  unifiedCounts,
  canonicalTaskCounts, isGateTaskText,
  ensureUnifiedTables,
  stripTaskPrefixes, normTaskTitle, isLojzaCopy,
  lightMessages } from "./task-registry.mjs";

export const LOJZA_MAX_NEW_PER_TICK = 5;
export const LOJZA_MAX_OPEN_PER_PERSON = 10;
export const LOJZA_MAX_WIKI_PER_TICK = 20;
// Tvrdá idempotence (1.20.76): strop odeslaných zpráv
// vynucený v DB na minutový bucket (platí i pro víc
// procesů a ruční tick přes API) a pojistka: při růstu
// Lojzových zpráv nad strop se Lojza sám vypne.
export const LOJZA_MAX_SENDS_PER_MINUTE = 10;
export const LOJZA_FLOOD_LIMIT_5MIN = 50;
let lojzaRunning = false;

export const LOJZA_NAME = "Lojza";
export const LOJZA_REMIND_MINUTES = 15;
export const LOJZA_ESCALATE_MINUTES = 60;
export const LOJZA_PEOPLE = [
  { name: "Sofie", spec: "fronta, kód, nasazení, brány",
    actors: ["agent:sofie", "sofie"] },
  { name: "Klára", spec: "obsah, Notion, checklisty, kód ve vlastní větvi",
    actors: ["agent:druha-kolegyne-vsechny-projekty-muse",
      "agent:klara", "klara"] },
  { name: "Tomáš", spec: "testy zařízení",
    actors: ["agent:tomas", "tomas",
      "agent:dobrovolnik-podpora-vsechny-projekty-muse"] },
  { name: "Nela", spec: "nasazení a QA, ověření zvenku",
    actors: ["agent:nela", "nela",
      "agent:clen-provoz-vsechny-projekty-muse"] },
];

// ---- Detailní nastavení Lojzy (1.22.53, Jiří 28. 12.
// 2026 21:44): rozdělené sekce, každá vlastní formulář
// a uložení zvlášť, hodnoty v DB (lojza_settings,
// klíč/hodnota JSON). Výchozí = dosavadní konstanty
// chování. Nastavení skutečně řídí běh: zapnutí,
// interval ticku, limity, připomínku/eskalaci, flood
// pojistku, zdroje učení, přiřazování i joby. Texty
// rolí osob jsou popis pro přehled; specializaci dál
// určuje učení Motoru a pravidla níže.
const boolField = (label, dflt = true) =>
  ({ type: "bool", label, default: dflt });
const intField = (label, dflt, min, max, unit = "") =>
  ({ type: "int", label, default: dflt, min, max, unit });
const textField = (label, dflt) =>
  ({ type: "text", label, default: dflt, maxLength: 120 });
export const LOJZA_SETTINGS_SECTIONS = {
  prehled: { label: "Přehled a heartbeat", fields: {
    enabled: boolField("Lojza zapnutý"),
    tickIntervalSeconds: intField(
      "Interval běhu Lojzy", 60, 15, 3600, "s"),
  } },
  uceni: { label: "Učení a zdroje", fields: {
    trainEveryTick: boolField("Přetrénovat model při každém běhu"),
    sourceMailbox: boolField("Zdroj učení: schránka (výsledky a odpovědi)"),
    sourceChecklist: boolField("Zdroj učení: checklist"),
    sourceWiki: boolField("Zdroj učení a hlídání: Wiki"),
  } },
  prirazovani: { label: "Přiřazování a role", fields: {
    assignmentEnabled: boolField("Nová přiřazování zapnutá"),
    pullPilotEnabled: boolField(
      "Pilot tahání úkolů: AI si úkoly berou z fronty, " +
      "Lojza nově nepřiřazuje"),
    releaseCapacityEnabled: boolField(
      "Uvolňování čekajících na kapacitu (bezpečně: " +
      "až po prokázané stabilitě, max. 1 za běh, " +
      "pojistka výkonu, 1.22.78)"),
    personSofieEnabled: boolField("Přiřazovat Sofii (brány vždy)"),
    personKlaraEnabled: boolField("Přiřazovat Kláře"),
    personTomasEnabled: boolField("Přiřazovat Tomášovi"),
    personNelaEnabled: boolField("Přiřazovat Nele"),
    roleSofie: textField("Role Sofie",
      "fronta, kód, nasazení, brány"),
    roleKlara: textField("Role Kláry",
      "obsah, Notion, checklisty, kód ve vlastní větvi"),
    roleTomas: textField("Role Tomáše", "testy zařízení"),
    roleNela: textField("Role Nely",
      "nasazení a QA, ověření zvenku"),
  } },
  limity: { label: "Limity a pojistky", fields: {
    maxNewPerTick: intField(
      "Nejvíc nových přiřazení na běh", 5, 0, 50),
    maxOpenPerPerson: intField(
      "Nejvíc otevřených přiřazení na osobu", 10, 1, 100),
    remindMinutes: intField(
      "Připomínka bez převzetí po", 15, 1, 1440, "min"),
    escalateMinutes: intField(
      "Přeřazení / eskalace bez převzetí po", 60, 2, 10080, "min"),
    maxSendsPerMinute: intField(
      "Strop zpráv Lojzy za minutu", 10, 1, 100),
    floodLimit5Min: intField(
      "Pojistka: vypnout při zprávách za 5 minut nad",
      50, 5, 1000),
    maxWikiPerTick: intField(
      "Nejvíc článků Wiki na běh", 20, 0, 200),
  } },
  joby: { label: "Joby a fronta", fields: {
    jobsEnabled: boolField("Joby Motoru zapnuté"),
    reminderJobsEnabled: boolField(
      "Připomínkový job ke každému přiřazení"),
    statsRecountEnabled: boolField(
      "Hodinový přepočet statistik (stats-recount)"),
  } },
  audit: { label: "Audit a historie", fields: {
    auditLimit: intField(
      "Počet řádků historie v přehledu", 50, 5, 200),
  } },
};
export const LOJZA_SECTION_IDS =
  Object.keys(LOJZA_SETTINGS_SECTIONS);
const LOJZA_FIELD_SECTION = {};
for (const [section, def] of
    Object.entries(LOJZA_SETTINGS_SECTIONS)) {
  for (const key of Object.keys(def.fields)) {
    LOJZA_FIELD_SECTION[key] = section;
  }
}
export function ensureLojzaSettingsTable(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS lojza_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_by TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL)`);
}
function lojzaSettingsRows(db) {
  ensureLojzaSettingsTable(db);
  const rows = {};
  for (const r of db.prepare(
    "SELECT key, value_json, updated_by, updated_at " +
    "FROM lojza_settings").all()) {
    try { rows[r.key] = { value: JSON.parse(r.value_json),
      updatedBy: r.updated_by, updatedAt: r.updated_at }; }
    catch { /* poškozený řádek se ignoruje, platí výchozí */ }
  }
  return rows;
}
function validSettingValue(field, value) {
  if (field.type === "bool") return typeof value === "boolean";
  if (field.type === "int") {
    return Number.isInteger(value) &&
      value >= field.min && value <= field.max;
  }
  if (field.type === "text") {
    return typeof value === "string" &&
      value.trim().length >= 1 &&
      value.trim().length <= field.maxLength;
  }
  return false;
}
// Ploché hodnoty nastavení: výchozí konstanty přepsané
// uloženými; zapnutí drží lojza_state (toggle i flood
// pojistka ho mění mimo formulář, nastavení ho zrcadlí).
export function getLojzaSettings(db) {
  const rows = lojzaSettingsRows(db);
  const values = {};
  for (const def of Object.values(LOJZA_SETTINGS_SECTIONS)) {
    for (const [key, field] of Object.entries(def.fields)) {
      const stored = rows[key]?.value;
      values[key] = validSettingValue(field, stored)
        ? (field.type === "text" ? stored.trim() : stored)
        : field.default;
    }
  }
  try {
    const state = db.prepare(
      "SELECT enabled FROM lojza_state WHERE id = 1").get();
    if (state) values.enabled = Boolean(state.enabled);
  } catch { /* tabulka vznikne v ensureLojzaTables */ }
  return values;
}
export function lojzaSettingsView(db) {
  const values = getLojzaSettings(db);
  const rows = lojzaSettingsRows(db);
  return {
    values,
    sections: LOJZA_SECTION_IDS.map((id) => ({
      id, label: LOJZA_SETTINGS_SECTIONS[id].label,
      fields: Object.entries(
        LOJZA_SETTINGS_SECTIONS[id].fields)
        .map(([key, field]) => ({ key, ...field,
          value: values[key],
          updatedBy: rows[key]?.updatedBy ?? null,
          updatedAt: rows[key]?.updatedAt ?? null })),
    })),
  };
}
// Uložení jedné sekce: neznámý klíč i hodnota mimo
// rozsah = 400, nic se neuloží částečně. Vrací změněné
// klíče (bez hodnot) pro audit.
export function updateLojzaSettingsSection(db, section,
    input, actor, nowIso) {
  const def = LOJZA_SETTINGS_SECTIONS[section];
  if (!def) {
    return { error: "lojza_unknown_section", status: 400,
      message: `Neznámá sekce nastavení: ${section}.` };
  }
  if (!input || typeof input !== "object" ||
      Array.isArray(input) || !Object.keys(input).length) {
    return { error: "lojza_settings_empty", status: 400,
      message: "Prázdné nastavení se neukládá." };
  }
  for (const [key, value] of Object.entries(input)) {
    const field = def.fields[key];
    if (!field) {
      return { error: "lojza_unknown_key", status: 400,
        message: `Neznámý klíč ${key} v sekci ${section}.` };
    }
    if (!validSettingValue(field, value)) {
      return { error: "lojza_invalid_value", status: 400,
        message: field.type === "int"
          ? `${field.label}: celé číslo ${field.min}–${field.max}.`
          : `${field.label}: neplatná hodnota.` };
    }
  }
  const before = getLojzaSettings(db);
  const merged = { ...before, ...input };
  if (merged.escalateMinutes <= merged.remindMinutes) {
    return { error: "lojza_invalid_value", status: 400,
      message: "Eskalace musí být až po připomínce." };
  }
  if (merged.floodLimit5Min < merged.maxSendsPerMinute) {
    return { error: "lojza_invalid_value", status: 400,
      message: "Flood pojistka nesmí být pod stropem zpráv za minutu." };
  }
  if (merged.assignmentEnabled &&
      !merged.personKlaraEnabled &&
      !merged.personTomasEnabled &&
      !merged.personNelaEnabled) {
    return { error: "lojza_invalid_value", status: 400,
      message: "Aspoň jeden kolega (Klára, Tomáš, Nela) " +
        "musí přijímat přiřazení." };
  }
  ensureLojzaSettingsTable(db);
  const changedKeys = [];
  const upsert = db.prepare(`INSERT INTO lojza_settings
    (key, value_json, updated_by, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value_json=excluded.value_json,
      updated_by=excluded.updated_by,
      updated_at=excluded.updated_at`);
  for (const [key, value] of Object.entries(input)) {
    const clean = def.fields[key].type === "text"
      ? value.trim() : value;
    if (before[key] !== clean) changedKeys.push(key);
    upsert.run(key, JSON.stringify(clean), actor, nowIso);
  }
  // Zapnutí/vypnutí z formuláře = stejná cesta jako
  // toggle (lojza_state + událost), žádné dvě pravdy.
  if (section === "prehled" &&
      typeof input.enabled === "boolean" &&
      input.enabled !== before.enabled) {
    setLojzaEnabled(db, input.enabled, actor, nowIso);
  }
  return { section, changedKeys,
    values: getLojzaSettings(db) };
}
export function lojzaDisabledPeople(settings) {
  const out = [];
  if (!settings.personSofieEnabled) out.push("Sofie");
  if (!settings.personKlaraEnabled) out.push("Klára");
  if (!settings.personTomasEnabled) out.push("Tomáš");
  if (!settings.personNelaEnabled) out.push("Nela");
  return out;
}
export function lojzaLearningSources(settings) {
  return { mailbox: settings.sourceMailbox,
    checklist: settings.sourceChecklist,
    wiki: settings.sourceWiki };
}
// Přehled pro API/stránku: sekce + heartbeat učení +
// počty jobů a fronty + historie jen metadata. Žádné
// duplicitní funkce, joby dál obsluhuje Motor.
export function lojzaSettingsOverview(db) {
  ensureLojzaTables(db);
  const settings = getLojzaSettings(db);
  const view = lojzaSettingsView(db);
  const model = storedMotorModel(db);
  const counts = (sql) => {
    try {
      return Object.fromEntries(db.prepare(sql).all()
        .map((r) => [r.k ?? "—", r.n]));
    } catch { return {}; }
  };
  const jobsByStatus = counts(
    "SELECT status AS k, COUNT(*) n FROM motor_jobs GROUP BY status");
  const jobsByKind = counts(
    "SELECT kind AS k, COUNT(*) n FROM motor_jobs GROUP BY kind");
  const queueByStatus = counts(
    "SELECT status AS k, COUNT(*) n FROM task_queue GROUP BY status");
  const registryByState = counts(
    "SELECT state AS k, COUNT(*) n FROM unified_tasks GROUP BY state");
  const limit = settings.auditLimit;
  let settingsHistory = [];
  try {
    settingsHistory = db.prepare(
      `SELECT id, action, actor, detail_json, created_at
         FROM audit WHERE action LIKE 'lojza%'
         ORDER BY id DESC LIMIT ?`).all(limit)
      .map((r) => {
        let detail = {};
        try { detail = JSON.parse(r.detail_json || "{}"); }
        catch { detail = {}; }
        return { id: Number(r.id), action: r.action,
          actor: r.actor || detail.actor || null,
          section: detail.section ?? null,
          changedKeys: Array.isArray(detail.changedKeys)
            ? detail.changedKeys : [],
          createdAt: r.created_at };
      });
  } catch { settingsHistory = []; }
  const events = (() => { try { return db.prepare(
    `SELECT task_key, event, created_at FROM lojza_events
      ORDER BY id DESC LIMIT ?`).all(limit); }
    catch { return []; } })()
    .map((r) => ({ taskKey: r.task_key, event: r.event,
      createdAt: r.created_at }));
  const stateRow = db.prepare(
    "SELECT enabled, updated_by, updated_at FROM lojza_state " +
    "WHERE id = 1").get();
  const lastTick = lojzaSettingsRows(db).__last_tick_at?.value;
  return {
    ...view,
    enabled: settings.enabled,
    capacityRelease: (() => { try {
      return lojzaCapacityReleaseView(db);
    } catch { return null; } })(),
    heartbeat: {
      ...lojzaHeartbeatView(model, lastTick, settings),
      stateUpdatedBy: stateRow?.updated_by ?? null,
      stateUpdatedAt: stateRow?.updated_at ?? null,
    },
    jobs: {
      byStatus: jobsByStatus, byKind: jobsByKind,
      total: Object.values(jobsByStatus)
        .reduce((a, b) => a + b, 0),
      queueByStatus, registryByState,
      // registryByState = záznamy včetně ARCHIV;
      // kanonický počet úkolů bez duplicit:
      canonicalTaskCounts: (() => { try {
        return canonicalTaskCounts(db);
      } catch { return null; } })(),
      endpoints: [
        "GET /v1/agent/admin/motor/jobs",
        "POST /v1/agent/admin/motor/jobs",
        "POST /v1/agent/admin/motor/tick",
        "GET /v1/agent/admin/motor",
        "GET /v1/agent/admin/lojza",
      ],
    },
    history: { settings: settingsHistory, events },
  };
}

const norm = (s) => String(s ?? "").normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Brany otevrene (Jiri 29. 12. 2026): nasazeni,
// publikovani a bezna prace branou nejsou. Zavira se
// jen konkretni operace pri problemu nize.
export function isLojzaGate(text) {
  return isGateTaskText(text);
}
// Specializace: pořadí kandidátů s důvodem. Brána vždy
// Sofie jako ČEKÁ, Lojza ji nikdy neprovede sám.
export function lojzaCandidates(title, project = "") {
  const t = norm(`${title} ${project}`);
  if (isLojzaGate(t)) return [{ name: "Sofie",
    reason: "brána — ČEKÁ na Sofii, Lojza ji sám neprovede",
    gate: true }];
  if (/test.*(zarizeni|mobil|tablet|android)|zarizeni|mobil|tablet|android|apk|screenshot|pwa/.test(t)) {
    return [{ name: "Tomáš", reason: "testy zařízení" },
      { name: "Nela", reason: "QA jako záloha" }];
  }
  if (/qa|overeni zvenku|health|smoke|rollback|balicek|manifest|vydani|verze/.test(t)) {
    return [{ name: "Nela", reason: "nasazení a QA, ověření zvenku" },
      { name: "Klára", reason: "kontrola jako záloha" }];
  }
  if (/obsah|notion|checklist|wiki|clanek|text|dokument|kod|kontrola|navrh/.test(t)) {
    return [{ name: "Klára",
      reason: "obsah, Notion, checklisty a kód ve vlastní větvi" },
      { name: "Sofie", reason: "fronta jako záloha" }];
  }
  if (/fronta|koordinac|rozhodnut|priorita/.test(t)) {
    return [{ name: "Sofie", reason: "fronta a koordinace" },
      { name: "Klára", reason: "druhá kolegyně jako záloha" }];
  }
  return [{ name: "Klára", reason: "běžná projektová práce" },
    { name: "Sofie", reason: "fronta jako záloha" }];
}
// Výběr podle specializace, vytížení a naučené váhy.
export function lojzaPick(title, project, load = {},
  weights = {}, model = null, { disabledPeople = [] } = {}) {
  // Učení Motoru (1.21.1): s modelem z registru
  // rozhoduje zkušenost podle typu úkolu, délky,
  // blokérů a vytížení; bez modelu původní
  // specializace. Brána vždy jen Sofie jako ČEKÁ.
  if (model) {
    const rec = motorRecommend(model,
      { title, project, gate: isLojzaGate(title), load });
    // Vypnutá osoba z nastavení nedostane nové
    // přiřazení; brána dál vždy Sofie jako ČEKÁ.
    const allowed = rec.gate ? rec.candidates
      : rec.candidates.filter((c) =>
          !disabledPeople.includes(c.name));
    const best = (allowed.length ? allowed
      : rec.candidates)[0];
    return { name: best.name, gate: rec.gate,
      reason: rec.gate ? best.why
        : `učení Motoru (${rec.typeLabel}): ${best.why}`,
      pickScore: best.score, load: load[best.name] || 0,
      motor: { type: rec.type, expectedHours: rec.expectedHours,
        candidates: rec.candidates.map((c) =>
          ({ name: c.name, score: c.score, why: c.why })) } };
  }
  const allCands = lojzaCandidates(title, project);
  const cands = allCands[0]?.gate ? allCands
    : (allCands.filter((c) =>
        !disabledPeople.includes(c.name)).length
        ? allCands.filter((c) =>
            !disabledPeople.includes(c.name))
        : allCands);
  let best = null;
  cands.forEach((c, i) => {
    const w = Object.values(weights)
      .find((x) => x.name === c.name)?.weight ?? 0;
    const score = (cands.length - i) * 40 -
      (load[c.name] || 0) * 15 + w;
    if (!best || score > best.pickScore) {
      best = { ...c, pickScore: Math.round(score * 10) / 10,
        load: load[c.name] || 0 };
    }
  });
  return best;
}

export function ensureLojzaTables(db) {
  ensureLojzaSettingsTable(db);
  ensureUnifiedTables(db);
  ensureTaskClaimTables(db);
  ensureWikiTables(db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS lojza_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      enabled INTEGER NOT NULL DEFAULT 1,
      updated_by TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS lojza_assignments (
      task_key TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      project TEXT NOT NULL DEFAULT '',
      assignee TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      score REAL NOT NULL DEFAULT 0,
      state TEXT NOT NULL DEFAULT 'prirazeno',
      gate INTEGER NOT NULL DEFAULT 0,
      locked INTEGER NOT NULL DEFAULT 0,
      message_id INTEGER,
      assigned_at TEXT NOT NULL,
      reminded_at TEXT, escalated_at TEXT,
      closed_at TEXT, evidence TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS lojza_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_key TEXT NOT NULL DEFAULT '',
      event TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS lojza_done (
      task_key TEXT PRIMARY KEY,
      who TEXT NOT NULL, what TEXT NOT NULL,
      why TEXT NOT NULL DEFAULT '',
      evidence TEXT NOT NULL,
      project TEXT NOT NULL DEFAULT '',
      version TEXT NOT NULL DEFAULT '',
      message_id INTEGER,
      article_slug TEXT NOT NULL DEFAULT '',
      done_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS lojza_runs (
      bucket TEXT PRIMARY KEY,
      sends INTEGER NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS lojza_wiki (
      slug TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      hash TEXT NOT NULL DEFAULT '',
      version INTEGER NOT NULL DEFAULT 0,
      state TEXT NOT NULL DEFAULT 'zjisteno',
      findings TEXT NOT NULL DEFAULT '',
      assignee TEXT NOT NULL DEFAULT '',
      message_id INTEGER,
      seen_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      closed_at TEXT, evidence TEXT NOT NULL DEFAULT '');
  `);
  // Migrace 1.20.76: title_norm + unikátní klíč původního
  // úkolu v DB. Existující duplicitní přiřazení se
  // archivují (stav archiv_duplicita), nic se nemaže.
  const acols = db.prepare(
    "PRAGMA table_info(lojza_assignments)").all()
    .map((r) => r.name);
  if (!acols.includes("title_norm")) {
    db.exec("ALTER TABLE lojza_assignments ADD COLUMN " +
      "title_norm TEXT NOT NULL DEFAULT ''");
  }
  const rows = db.prepare(
    `SELECT task_key, title, title_norm, state, assigned_at
       FROM lojza_assignments ORDER BY assigned_at ASC,
       task_key ASC`).all();
  const seenNorm = new Set();
  for (const r of rows) {
    const n = r.title_norm || normTaskTitle(r.title);
    if (!r.title_norm) {
      db.prepare(`UPDATE lojza_assignments SET title_norm=?
        WHERE task_key=?`).run(n, r.task_key);
    }
    if (!n || r.state === "archiv_duplicita") continue;
    if (seenNorm.has(n)) {
      db.prepare(`UPDATE lojza_assignments
        SET state='archiv_duplicita' WHERE task_key=?`)
        .run(r.task_key);
    } else seenNorm.add(n);
  }
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS
    idx_lojza_assign_norm ON lojza_assignments(title_norm)
    WHERE title_norm <> '' AND state <> 'archiv_duplicita'`);
}
export function lojzaEnabled(db) {
  ensureLojzaTables(db);
  const row = db.prepare(
    "SELECT enabled FROM lojza_state WHERE id = 1").get();
  return row ? Boolean(row.enabled) : true;
}
export function setLojzaEnabled(db, enabled, actor, nowIso) {
  ensureLojzaTables(db);
  db.prepare(`INSERT INTO lojza_state
    (id, enabled, updated_by, updated_at) VALUES (1, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled,
      updated_by=excluded.updated_by,
      updated_at=excluded.updated_at`)
    .run(enabled ? 1 : 0, actor, nowIso);
  // Nastavení zapnutí zrcadlí, ať formulář a toggle
  // nikdy neukazují dvě pravdy.
  db.prepare(`INSERT INTO lojza_settings
    (key, value_json, updated_by, updated_at)
    VALUES ('enabled', ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value_json=excluded.value_json,
      updated_by=excluded.updated_by,
      updated_at=excluded.updated_at`)
    .run(JSON.stringify(Boolean(enabled)), actor, nowIso);
  lojzaEvent(db, "", enabled ? "zapnut" : "vypnut",
    `Lojzu ${enabled ? "zapnul" : "vypnul"} ${actor}`, nowIso);
  return lojzaEnabled(db);
}
function lojzaEvent(db, taskKey, event, detail, nowIso) {
  db.prepare(`INSERT INTO lojza_events
    (task_key, event, detail, created_at) VALUES (?, ?, ?, ?)`)
    .run(taskKey, event, String(detail).slice(0, 1000), nowIso);
}
// Token kolegy podle jména; bez tokenu zpráva nejde,
// přiřazení zůstává viditelné na stránce Lojza.
let tokenCache = null;
function tokenForName(db, name) {
  const person = LOJZA_PEOPLE.find((p) => p.name === name);
  if (!person) return null;
  if (!tokenCache) {
    tokenCache = db.prepare(
      `SELECT id, name, person_name FROM agent_tokens
        WHERE revoked_at IS NULL ORDER BY id ASC`).all();
  }
  const rows = tokenCache;
  for (const actor of person.actors) {
    const bare = actor.replace(/^agent:/, "");
    const hit = rows.find((r) =>
      norm(r.name) === norm(bare) ||
      norm(r.person_name) === norm(name));
    if (hit) return hit;
  }
  return rows.find((r) =>
    norm(r.person_name) === norm(name)) ?? null;
}
// DB strop odeslání na minutu: atomicky v transakci
// volajícího; víc procesů ani ruční tick strop neobejde.
function claimSendSlot(db, nowIso, maxSends = LOJZA_MAX_SENDS_PER_MINUTE) {
  const bucket = nowIso.slice(0, 16);
  db.prepare(`INSERT OR IGNORE INTO lojza_runs
    (bucket, sends, started_at) VALUES (?, 0, ?)`)
    .run(bucket, nowIso);
  const r = db.prepare(`UPDATE lojza_runs
    SET sends = sends + 1 WHERE bucket = ? AND sends < ?`)
    .run(bucket, maxSends);
  return r.changes > 0;
}
// Odeslání s tvrdým dedup klíčem původního úkolu:
// INSERT OR IGNORE nad unikátním indexem, opakování
// vrátí existující zprávu a žádnou novou nevytvoří.
// Vrací { id, created } nebo null (bez tokenu / strop).
function sendLojzaMessage(db, { to, subject, body,
  productId = "BEZPECNE_SE_SAMEM", nowIso, dedupKey,
  maxSends = LOJZA_MAX_SENDS_PER_MINUTE,
  msgType = "zadani", threadRootId = null }) {
  const token = tokenForName(db, to);
  if (!token) return null;
  if (dedupKey) {
    const existing = db.prepare(
      `SELECT id FROM agent_messages
        WHERE lojza_dedup_key = ?`).get(dedupKey);
    if (existing) return { id: Number(existing.id),
      created: false };
  }
  if (!claimSendSlot(db, nowIso, maxSends)) return null;
  if (msgType === "zadani") subject = subject.replace(
    /^(?:(?:ZADÁNÍ od Lojzy(?:\s*\(přeřazeno\))?|Lojza eskaluje)\s*:\s*)+/i,
    "ZADÁNÍ od Lojzy: ")
    .replace(/^(Lojza:\s*ČEKÁ brána\s*[—-]\s*)+/i,
      "Lojza: ČEKÁ brána — ");
  const cols = sendLojzaMessage._cols ??=
    db.prepare("PRAGMA table_info(agent_messages)")
      .all().map((r) => r.name);
  const expires = new Date(Date.parse(nowIso) +
    30 * 86_400_000).toISOString();
  let info;
  if (cols.includes("recipient_token_id")) {
    info = db.prepare(`INSERT OR IGNORE INTO agent_messages
      (sender_token_id, sender_actor, recipient_token_id,
       recipient_subject_id, recipient_email, recipient_role,
       product_id, subject, body, priority, status,
       expires_at, created_at, msg_type, lojza_dedup_key)
      VALUES (NULL, 'agent:lojza', ?, NULL, NULL, NULL,
        ?, ?, ?, 'normal', 'new', ?, ?, ?, ?)`)
      .run(token.id, productId, subject, body, expires,
        nowIso, msgType, dedupKey ?? null);
  } else {
    info = db.prepare(`INSERT OR IGNORE INTO agent_messages
      (sender_token_id, sender_actor, recipient_subject_id,
       recipient_email, recipient_role, product_id, subject,
       body, priority, status, expires_at, created_at,
       lojza_dedup_key)
      VALUES (NULL, 'agent:lojza', ?, NULL, NULL, ?, ?, ?,
        'normal', 'new', ?, ?, ?)`)
      .run(String(token.id), productId, subject, body,
        expires, nowIso, dedupKey ?? null);
  }
  if (!info.changes) {
    const existing = dedupKey ? db.prepare(
      `SELECT id FROM agent_messages
        WHERE lojza_dedup_key = ?`).get(dedupKey) : null;
    return existing ? { id: Number(existing.id),
      created: false } : null;
  }
  const id = Number(info.lastInsertRowid);
  // Audit schránky 48 (1.22.78): připomínka a eskalace
  // nejsou nové ZADÁNÍ, ale INFO v původním vlákně.
  // Dřív každá zakládala vlastní úkol DORUČENO (živě
  // 211 z 500 vláken od Lojzy, 171 jen doručených).
  const rootId = threadRootId &&
      Number(threadRootId) !== id &&
      db.prepare("SELECT id FROM agent_messages WHERE id = ?")
        .get(Number(threadRootId))
    ? Number(threadRootId) : id;
  if (cols.includes("thread_id")) {
    db.prepare(
      "UPDATE agent_messages SET thread_id = ? WHERE id = ?")
      .run(rootId, id);
  }
  if (rootId !== id && cols.includes("parent_id")) {
    db.prepare(
      "UPDATE agent_messages SET parent_id = ? WHERE id = ?")
      .run(rootId, id);
  }
  return { id, created: true };
}
const DONE_STATES = ["hotovo", "overeno", "uzavreno",
  "zruseno", "done"];
// Vytížení pro kapacitu (retest 1.22.73, 29. 12.):
// počítá jen čerstvá prirazeno bez eskalace, mladší než
// eskalační okno. Dřív se počítala všechna prirazeno +
// eskalovano (živě 315 + 246 proti stropu 10/osobu),
// takže kapacita se nikdy neuvolnila a uvolnění
// ceka_kapacita z 1.22.73 nikdy nenastalo. Stará
// přiřazení zůstávají v counts a remind/eskalace je
// dál hlídá, jen neblokují novou práci navždy.
function loadByPerson(db, now, settings) {
  const windowMin = Math.max(1,
    Number(settings?.escalateMinutes) || 60);
  const since = new Date(now.getTime() -
    windowMin * 60_000).toISOString();
  const load = {};
  for (const r of db.prepare(
    `SELECT assignee, COUNT(*) n FROM lojza_assignments
      WHERE state = 'prirazeno'
        AND escalated_at IS NULL
        AND assigned_at >= ?
      GROUP BY assignee`).all(since)) load[r.assignee] = r.n;
  return load;
}

// Bezpečné zapnutí uvolňování ceka_kapacita
// (1.22.78, proud C SMRC-002): po rollbacích
// 1.22.74/75 bylo uvolňování pozastavené do
// prokázaného výkonu. Výkon 1.22.76/77 (inkrementální
// sync, worker, busy_timeout) je nasazený, ale prosté
// přepnutí na 5 ZADÁNÍ/min by saturaci mohlo vrátit.
// Proto: výchozí zapnuto, ale skutečné uvolnění až
// po 15 po sobě jdoucích rychlých tickách (tick pod
// 4 s, stejný práh jako adaptivní tick serveru),
// max. 1 uvolnění za běh a ne dřív než 60 s po
// předchozím, a pojistka: pomalý tick nebo load
// >= 1/jádro uvolňování na 15 minut pozastaví a
// čítač stability vynuluje. Stav pojistky žije
// v lojza_settings (__capacity_guard), je vidět
// v přehledu Lojzy i nastavení a přežije restart;
// po restartu se stabilita prokazuje znovu ticky,
// ne časem od startu procesu.
export const LOJZA_CAPACITY_STABLE_TICKS = 15;
export const LOJZA_CAPACITY_MAX_PER_TICK = 1;
export const LOJZA_CAPACITY_MIN_INTERVAL_MS = 60_000;
export const LOJZA_CAPACITY_PAUSE_MS = 15 * 60_000;
export const LOJZA_CAPACITY_SLOW_TICK_MS = 4_000;
function capacityGuardState(db) {
  const raw = lojzaSettingsRows(db).__capacity_guard?.value;
  const num = (v) => Number.isFinite(Number(v))
    ? Number(v) : 0;
  return {
    stableTicks: Math.max(0, Math.trunc(num(raw?.stableTicks))),
    lastTickMs: raw?.lastTickMs == null
      ? null : num(raw.lastTickMs),
    pausedUntil: typeof raw?.pausedUntil === "string"
      ? raw.pausedUntil : null,
    lastReleaseAt: typeof raw?.lastReleaseAt === "string"
      ? raw.lastReleaseAt : null,
    releases: Math.max(0, Math.trunc(num(raw?.releases))),
    lastReason: typeof raw?.lastReason === "string"
      ? raw.lastReason : null,
  };
}
function saveCapacityGuardState(db, state, nowIso) {
  ensureLojzaSettingsTable(db);
  db.prepare(`INSERT INTO lojza_settings
    (key, value_json, updated_by, updated_at)
    VALUES ('__capacity_guard', ?, 'lojza', ?)
    ON CONFLICT(key) DO UPDATE SET
      value_json=excluded.value_json,
      updated_at=excluded.updated_at`)
    .run(JSON.stringify(state), nowIso);
}
// Čisté vyhodnocení pojistky (testovatelné bez DB):
// vstup je uložený stav + naměřené hodnoty běhu.
export function evaluateCapacityRelease({
  enabled = true, assignmentEnabled = true,
  state = {}, now = new Date(),
  loadPerCore = null,
} = {}) {
  const stableTicks = Math.max(0,
    Math.trunc(Number(state.stableTicks) || 0));
  const base = { enabled: Boolean(enabled),
    stableTicks,
    requiredStableTicks: LOJZA_CAPACITY_STABLE_TICKS,
    maxPerTick: LOJZA_CAPACITY_MAX_PER_TICK,
    pausedUntil: state.pausedUntil ?? null,
    lastReleaseAt: state.lastReleaseAt ?? null,
    lastTickMs: state.lastTickMs ?? null,
    releases: Math.max(0,
      Math.trunc(Number(state.releases) || 0)),
    loadPerCore: loadPerCore == null
      ? null : Math.round(loadPerCore * 100) / 100 };
  if (!enabled) return { ...base, allowed: false,
    reason: "vypnuto_nastavenim" };
  if (!assignmentEnabled) return { ...base, allowed: false,
    reason: "prirazovani_vypnuto" };
  const pausedMs = state.pausedUntil
    ? Date.parse(state.pausedUntil) : NaN;
  if (Number.isFinite(pausedMs) &&
      now.getTime() < pausedMs) {
    return { ...base, allowed: false,
      reason: "pojistka_vykonu" };
  }
  if (loadPerCore != null && loadPerCore >= 1) {
    return { ...base, allowed: false,
      reason: "vysoke_zatizeni" };
  }
  if (stableTicks < LOJZA_CAPACITY_STABLE_TICKS) {
    return { ...base, allowed: false,
      reason: "ceka_na_stabilitu" };
  }
  const lastMs = state.lastReleaseAt
    ? Date.parse(state.lastReleaseAt) : NaN;
  if (Number.isFinite(lastMs) &&
      now.getTime() - lastMs <
        LOJZA_CAPACITY_MIN_INTERVAL_MS) {
    return { ...base, allowed: false,
      reason: "interval_uvolneni" };
  }
  return { ...base, allowed: true, reason: "stabilni" };
}
function currentLoadPerCore(injected) {
  // Retest 1.22.78: Number(null) je 0, takže bez
  // injekce vracelo vždy 0 a pojistka zatížení
  // v produkci nikdy nezabrala (view loadPerCore 0
  // při load1 0,5/4 jádra). Null = měřit skutečně.
  if (injected != null &&
      Number.isFinite(Number(injected))) {
    return Number(injected);
  }
  try {
    const cores = Math.max(1, cpus().length);
    return loadavg()[0] / cores;
  } catch { return null; }
}
// Heartbeat (1.22.83, retest 1.22.81): alive byl uložený
// boolean z tréninku Motoru a nikdy nevypršel; při
// zastavení ticku by svítil dál. Alive se odvozuje
// z čerstvosti posledního ticku (2 intervaly + 30 s),
// lastRunAt/runs jsou trénink učení a nesou to i názvem.
export function lojzaHeartbeatView(model, lastTick,
    settings = {}, now = new Date()) {
  const interval = Math.max(15,
    Number(settings.tickIntervalSeconds) || 60);
  const tickMs = typeof lastTick === "string"
    ? Date.parse(lastTick) : NaN;
  const tickAgeSeconds = Number.isFinite(tickMs)
    ? Math.max(0, Math.round((now.getTime() - tickMs) / 1000))
    : null;
  return {
    alive: tickAgeSeconds != null &&
      tickAgeSeconds <= interval * 2 + 30,
    lastRunAt: model?.heartbeat?.lastRunAt ?? null,
    lastTrainingAt: model?.heartbeat?.lastRunAt ?? null,
    runs: model?.heartbeat?.runs ?? 0,
    trainingRuns: model?.heartbeat?.runs ?? 0,
    learnedDone: model?.heartbeat?.learnedDone ?? null,
    lastTickAt: typeof lastTick === "string" ? lastTick : null,
    tickAgeSeconds,
    tickIntervalSeconds: interval,
  };
}
export function lojzaCapacityReleaseView(db,
    { now = new Date(), loadPerCore = null } = {}) {
  const settings = getLojzaSettings(db);
  const view = evaluateCapacityRelease({
    enabled: settings.releaseCapacityEnabled,
    assignmentEnabled: settings.assignmentEnabled,
    state: capacityGuardState(db), now,
    loadPerCore: currentLoadPerCore(loadPerCore) });
  // Retest 1.22.78: allowed=true/stabilni, ale
  // releases 0, protože čerstvé vytížení všech
  // bylo na stropu maxOpenPerPerson. Bez čísel
  // to vypadalo jako zaseknutá pojistka; view
  // proto nese vytížení a kdo může uvolnit.
  try {
    const load = loadByPerson(db, now, settings);
    const waiting = db.prepare(
      `SELECT assignee, COUNT(*) n FROM lojza_assignments
        WHERE state = 'ceka_kapacita'
        GROUP BY assignee`).all();
    view.loadByPerson = load;
    view.maxOpenPerPerson = settings.maxOpenPerPerson;
    view.waitingByPerson = Object.fromEntries(
      waiting.map((r) => [r.assignee, r.n]));
    view.releasableNow = waiting
      .filter((r) => (load[r.assignee] || 0) <
        settings.maxOpenPerPerson)
      .reduce((sum, r) => sum + r.n, 0);
  } catch { /* čísla navíc nesmí shodit pohled */ }
  return view;
}

export function pragueStamp(iso) {
  return new Intl.DateTimeFormat("cs-CZ", {
    timeZone: "Europe/Prague", day: "numeric",
    month: "numeric", year: "numeric", hour: "2-digit",
    minute: "2-digit" }).format(new Date(iso));
}
export function pragueDay(iso) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague", year: "numeric",
    month: "2-digit", day: "2-digit" }).format(new Date(iso));
}
// Sekce Hotovo ve Wiki (Jiří 12:07): Lojza ji udržuje
// sám, bez důkazu úkol do Hotovo nepatří.
export function lojzaRecordDone(db, rec, nowIso) {
  if (!rec.evidence) return false;
  ensureLojzaTables(db);
  db.prepare(`INSERT INTO lojza_done
    (task_key, who, what, why, evidence, project,
     version, message_id, article_slug, done_at)
    VALUES (?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(task_key) DO UPDATE SET
      who=excluded.who, what=excluded.what,
      why=excluded.why, evidence=excluded.evidence,
      project=excluded.project, version=excluded.version,
      message_id=excluded.message_id,
      article_slug=excluded.article_slug,
      done_at=excluded.done_at`)
    .run(rec.key, rec.who, rec.what, rec.why || "",
      rec.evidence, rec.project || "", rec.version || "",
      rec.messageId ?? null, rec.articleSlug || "",
      rec.doneAt || nowIso);
  // Hotovo se synchronizuje dávkově na konci běhu,
  // ne po každém uzavření (výkon 1.20.76).
  lojzaRecordDone._dirty = true;
  return true;
}
export function lojzaDoneList(db, { who = "", project = "",
  day = "" } = {}) {
  ensureLojzaTables(db);
  return db.prepare(
    "SELECT * FROM lojza_done ORDER BY done_at DESC").all()
    .map((r) => ({ key: r.task_key, who: r.who,
      what: r.what, why: r.why, evidence: r.evidence,
      project: r.project, version: r.version,
      messageId: r.message_id,
      messageHref: r.message_id
        ? `/admin#lide/schranka` : "",
      articleSlug: r.article_slug,
      articleHref: r.article_slug
        ? `/wiki/${r.article_slug}` : "/wiki/hotovo",
      doneAt: r.done_at,
      donePrague: pragueStamp(r.done_at),
      day: pragueDay(r.done_at) }))
    .filter((r) => (!who || r.who === who) &&
      (!project || r.project === project) &&
      (!day || r.day === day));
}
export function lojzaSyncHotovoWiki(db, nowIso) {
  ensureLojzaTables(db);
  const done = lojzaDoneList(db);
  const lines = done.map((r) =>
    `- **${r.what}** — kdo: ${r.who}; proč: ${r.why || "—"}; ` +
    `důkaz: ${r.evidence}; kdy: ${r.donePrague} ` +
    `(Europe/Prague); projekt: ${r.project || "—"}` +
    `${r.version ? `; verze: ${r.version}` : ""}` +
    `${r.messageId ? `; zpráva ve schránce č. ${r.messageId}` : ""}` +
    `; článek: ${r.articleHref}`);
  const body = "# Hotovo\n\nSeznam hotových úkolů, " +
    "který udržuje Lojza sám. Bez důkazu úkol do " +
    "Hotovo nepatří. U každého: kdo, co, proč, důkaz, " +
    "datum a čas Europe/Prague, projekt a verze, " +
    "odkaz na zprávu ve schránce a na článek.\n\n" +
    (lines.length ? lines.join("\n")
      : "Zatím žádný hotový úkol s důkazem.");
  const existing = db.prepare(
    "SELECT slug, version, body FROM wiki_articles WHERE slug='hotovo'")
    .get();
  // Beze změny těla žádný nový verze: jinak Wiki hlídání
  // vidí Hotovo pořád jako změněné a smyčka se živí sama.
  if (existing && existing.body === body) return done.length;
  if (existing) {
    db.prepare(`UPDATE wiki_articles SET title='Hotovo',
      body=?, project='Synthesis Control',
      category='Hotovo', version=version+1,
      updated_by='Lojza', source='lojza',
      source_date=?, updated_at=? WHERE slug='hotovo'`)
      .run(body, pragueDay(nowIso), nowIso);
  } else {
    db.prepare(`INSERT INTO wiki_articles
      (slug, title, body, project, category, source,
       source_date, version, created_by, updated_by,
       created_at, updated_at)
      VALUES ('hotovo', 'Hotovo', ?, 'Synthesis Control',
        'Hotovo', 'lojza', ?, 1, 'Lojza', 'Lojza', ?, ?)`)
      .run(body, pragueDay(nowIso), nowIso, nowIso);
  }
  return done.length;
}

// Jeden běh Lojzy. Vrací akce s důkazy pro stránku.
export function lojzaTick(db,
    { now = new Date(), force = false,
      capacityLoadPerCore = null } = {}) {
  // Dávkově a neblokuje auth (1.20.76): souběžný běh se
  // přeskočí, nová přiřazení mají strop na běh i kolegu.
  if (lojzaRunning) {
    return { enabled: true, actions: [], skipped: true,
      note: "Lojza už běží, další běh se přeskočil." };
  }
  lojzaRunning = true;
  const tickStartedAt = Date.now();
  try {
    const result = lojzaTickInner(db,
      { now, force, capacityLoadPerCore });
    // Pojistka kapacity (1.22.78): rychlost skutečně
    // proběhlého ticku rozhoduje o stabilitě; přeskočený
    // ani vypnutý běh stabilitu neprokazuje.
    if (result && result.enabled && !result.skipped) {
      try {
        recordCapacityTick(db, {
          now, durationMs: Date.now() - tickStartedAt,
          loadPerCore: currentLoadPerCore(
            capacityLoadPerCore) });
      } catch { /* pojistka příští běh */ }
    }
    return result;
  } finally {
    lojzaRunning = false;
    tokenCache = null;
  }
}
function recordCapacityTick(db,
    { now, durationMs, loadPerCore }) {
  const state = capacityGuardState(db);
  const nowIso = now.toISOString();
  const slow = durationMs > LOJZA_CAPACITY_SLOW_TICK_MS;
  const loaded = loadPerCore != null && loadPerCore >= 1;
  if (slow || loaded) {
    const pausedUntil = new Date(now.getTime() +
      LOJZA_CAPACITY_PAUSE_MS).toISOString();
    const wasPaused = state.pausedUntil &&
      Date.parse(state.pausedUntil) > now.getTime();
    saveCapacityGuardState(db, { ...state,
      stableTicks: 0, lastTickMs: durationMs,
      pausedUntil,
      lastReason: slow ? "pomaly_tick" : "vysoke_zatizeni",
    }, nowIso);
    if (!wasPaused) {
      lojzaEvent(db, "", "kapacita_pojistka",
        `Uvolňování ceka_kapacita pozastaveno na ` +
        `15 minut: ${slow
          ? `tick trval ${durationMs} ms`
          : `zatížení ${Math.round(loadPerCore * 100) / 100}/jádro`}.`,
        nowIso);
    }
    return;
  }
  saveCapacityGuardState(db, { ...state,
    stableTicks: Math.min(999, state.stableTicks + 1),
    lastTickMs: durationMs,
    pausedUntil: state.pausedUntil &&
        Date.parse(state.pausedUntil) > now.getTime()
      ? state.pausedUntil : null,
    lastReason: "stabilni_tick",
  }, nowIso);
}
function lojzaTickInner(db,
    { now = new Date(), force = false,
      capacityLoadPerCore = null } = {}) {
  ensureLojzaTables(db);
  const nowIso = now.toISOString();
  const actions = [];
  const settings = getLojzaSettings(db);
  const sources = lojzaLearningSources(settings);
  const disabledPeople = lojzaDisabledPeople(settings);
  if (!settings.enabled) {
    return { enabled: false, actions,
      note: "Lojza je vypnutý, nic nepřiřazuje." };
  }
  // Interval běhu z nastavení: minutový časovač serveru
  // tiká dál, Lojza ale pracuje jen po nastaveném
  // intervalu; ruční tick přes API (force) interval
  // nečeká. Tolerance 2 s proti jitteru časovače.
  if (!force) {
    const last = lojzaSettingsRows(db).__last_tick_at?.value;
    const lastMs = typeof last === "string"
      ? Date.parse(last) : NaN;
    if (Number.isFinite(lastMs) &&
        now.getTime() - lastMs <
          settings.tickIntervalSeconds * 1000 - 2000) {
      return { enabled: true, actions, skipped: true,
        note: "Interval běhu Lojzy ještě neuplynul." };
    }
  }
  db.prepare(`INSERT INTO lojza_settings
    (key, value_json, updated_by, updated_at)
    VALUES ('__last_tick_at', ?, 'lojza', ?)
    ON CONFLICT(key) DO UPDATE SET
      value_json=excluded.value_json,
      updated_at=excluded.updated_at`)
    .run(JSON.stringify(nowIso), nowIso);
  // Pojistka (1.20.76): růst Lojzových zpráv nad strop
  // za 5 minut = záplava (starý proces, smyčka) a Lojza
  // se sám vypne; zapne ho jen majitel a Sofie.
  const floodSince = new Date(now.getTime() - 5 * 60_000)
    .toISOString();
  const flood = db.prepare(
    `SELECT COUNT(*) n FROM agent_messages
      WHERE sender_actor = 'agent:lojza'
        AND created_at >= ?`).get(floodSince).n;
  if (flood > settings.floodLimit5Min) {
    setLojzaEnabled(db, false, "pojistka Lojzy", nowIso);
    lojzaEvent(db, "", "pojistka_vypnuti",
      `Lojza se sám vypnul: ${flood} jeho zpráv za ` +
      `5 minut, strop ${settings.floodLimit5Min}.`, nowIso);
    return { enabled: false, actions, flood,
      note: "Pojistka Lojzu vypnula: záplava duplicit." };
  }
  // Jednotný registr je zdroj pravdy; duplicity se
  // archivují, Lojza přiřazuje jen NOVÝ bez výsledku.
  const registry = syncUnifiedRegistry(db, nowIso,
    { isGate: isLojzaGate });
  const msgRows = lightMessages(db);
  const derived = deriveMailboxThreads(msgRows);
  const queue = (() => { try {
    return db.prepare(
      "SELECT * FROM task_queue ORDER BY position ASC").all();
  } catch { return []; } })();
  const weights = learnWeights(derived.threads);
  // Přetrénování Motoru z registru každý běh: model
  // se uloží, registr ani úkoly se nemění.
  // Přetrénování max á 10 minut: každý minutový tick
  // nad celým registrem blokoval event loop (health
  // flap 1.22.74). Ruční force tick trénuje vždy.
  const storedMotor = storedMotorModel(db);
  const motorFresh = storedMotor &&
    now.getTime() - Date.parse(storedMotor.trainedAt) < 600_000;
  const motor = settings.trainEveryTick && (force || !motorFresh)
    ? trainMotorFromRegistry(db, { now, sources })
    : (storedMotor ||
       trainMotorFromRegistry(db, { now, sources }));
  const rankedBase = applyManualLayer(
    rankTasks({ threads: derived.threads, queue,
      weights, now }), manualOrder(db));
  // Řazení podle zkušeností: boost jen pro nezamčené
  // bez ručního pořadí, ruční vrstva a zamčená priorita
  // Jiřího/Sofie zůstávají na vrcholu beze změny.
  const ranked = (() => {
    const head = rankedBase.filter((r) =>
      r.locked || r.manualRank != null);
    const rest = rankedBase.filter((r) =>
      !r.locked && r.manualRank == null).map((r) => {
        const b = motorOrderBoost(motor,
          { title: r.title, project: r.project,
            gate: r.gate, now });
        return { ...r, motorBoost: b.boost,
          motorWhy: b.why, motorType: b.type,
          score: Math.round((r.score + b.boost) * 10) / 10,
          why: b.why ? `${r.why} · učení Motoru: ${b.why}`
            : r.why };
      }).sort((a, b) => Number(a.stale) - Number(b.stale) ||
        b.score - a.score);
    return [...head, ...rest].map((r, i) =>
      ({ ...r, rank: i + 1 }));
  })();
  const load = loadByPerson(db, now, settings);
  // Pilot tahání (Jiří 29. 12. 2026 20:28): Lojza je
  // fronta, nová přiřazování se neposílají; AI si úkol
  // vytáhne přes /v1/agent/lojza/next.
  const assignmentEnabled = settings.assignmentEnabled &&
    !settings.pullPilotEnabled;
  const capacityRelease = evaluateCapacityRelease({
    enabled: settings.releaseCapacityEnabled,
    assignmentEnabled: settings.assignmentEnabled,
    state: capacityGuardState(db), now,
    loadPerCore: currentLoadPerCore(capacityLoadPerCore) });
  const existing = new Map(db.prepare(
    `SELECT * FROM lojza_assignments
      WHERE state <> 'archiv_duplicita'`).all()
    .map((r) => [r.task_key, r]));
  const threadByKey = new Map(derived.threads.map((t) =>
    [`schránka:${t.rootId}`, t]));
  const registryByRoot = new Map(db.prepare(
    `SELECT * FROM unified_tasks
      WHERE root_message_id IS NOT NULL`).all()
    .map((r) => [Number(r.root_message_id), r]));
  const existingNorms = new Set([...existing.values()]
    .map((r) => normTaskTitle(r.title)));
  let newThisTick = 0;
  let remindThisTick = 0;
  let escalateThisTick = 0;
  let releaseThisTick = 0;

  for (const item of ranked) {
    const key = item.key || `${item.source}:${item.id}`;
    const prev = existing.get(key);
    const thread = threadByKey.get(key);
    const hasEvidence = Boolean(item.evidence) ||
      (thread?.messages || []).some((m) =>
        m.msg_type === "vysledek");
    // Uzavření jen s důkazem; bez důkazu zůstává otevřené.
    if (prev && prev.state !== "uzavreno" && hasEvidence &&
        (DONE_STATES.includes(item.state) ||
         item.state === "ceka_na_sofii")) {
      db.prepare(`UPDATE lojza_assignments SET
        state='uzavreno', closed_at=?, evidence=?,
        updated_at=? WHERE task_key=?`)
        .run(nowIso, item.evidence || "doložený výsledek",
          nowIso, key);
      lojzaRecordDone(db, { key, who: prev.assignee,
        what: item.title, why: prev.reason,
        evidence: item.evidence || "doložený výsledek",
        project: item.project, messageId: prev.message_id,
        doneAt: nowIso }, nowIso);
      // Zpětná vazba hned: feedback + okamžitý trénink,
      // Lojza se učí z výsledku v téže minutě.
      try { recordMotorFeedback(db, { taskKey: key,
        person: prev.assignee, title: item.title,
        project: item.project,
        evidence: item.evidence || "doložený výsledek",
        now, sources }); } catch { /* příští běh přetrénuje */ }
      lojzaEvent(db, key, "uzavreno",
        `Lojza uzavřel „${item.title}“ s důkazem a ` +
        "nabízí další úkol podle pořadí.", nowIso);
      actions.push({ kind: "uzavreno", key,
        title: item.title, assignee: prev.assignee });
      load[prev.assignee] = Math.max(0,
        (load[prev.assignee] || 1) - 1);
      continue;
    }
    if (prev && (prev.state === "ceka_kapacita" ||
        (prev.state === "ceka_brana" &&
         !isLojzaGate(item.title))) &&
        assignmentEnabled &&
        // Bezpečné zapnutí (1.22.78): ceka_kapacita se
        // uvolňuje jen když pojistka prokázala stabilitu
        // (15 rychlých ticků, load pod 1/jádro, bez
        // pauzy po pomalém ticku), max. 1 za běh.
        // ceka_brana po otevření bran se uvolňuje dál.
        (prev.state !== "ceka_kapacita" ||
         capacityRelease.allowed) &&
        releaseThisTick < LOJZA_CAPACITY_MAX_PER_TICK &&
        newThisTick < settings.maxNewPerTick) {
      // Uvolnění zaseknutých stavů (audit 29. 12.: 97
      // ceka_kapacita z 28. 12. se nikdy neposunulo, tick
      // je jen přeskočil; stejně ceka_brana po otevření
      // bran). Při volné kapacitě se přiřadí a pošle
      // čerstvé ZADÁNÍ; brána, která bránou dál je, se
      // sem nedostane.
      const pick = prev.state === "ceka_kapacita" &&
          !disabledPeople.includes(prev.assignee)
        ? { name: prev.assignee, reason: prev.reason }
        : lojzaPick(item.title, item.project, load,
            weights, motor, { disabledPeople });
      const assignee = pick.name;
      if ((load[assignee] || 0) <
          settings.maxOpenPerPerson) {
        let mid = null;
        let claimed = false;
        db.exec("BEGIN IMMEDIATE");
        try {
          const claim = db.prepare(`UPDATE lojza_assignments
            SET state='prirazeno', gate=0, assignee=?,
              reason=?, assigned_at=?, reminded_at=NULL,
              escalated_at=NULL, updated_at=?
            WHERE task_key=? AND state IN
              ('ceka_kapacita','ceka_brana')`)
            .run(assignee,
              `uvolněno z ${prev.state}: ${pick.reason}`,
              nowIso, nowIso, key);
          claimed = claim.changes > 0;
          if (claimed) {
            mid = sendLojzaMessage(db, { to: assignee,
              subject: `ZADÁNÍ od Lojzy: ${stripTaskPrefixes(item.title)}`,
              body: `Úkol „${item.title}“ ti Lojza přiřadil ` +
                `po uvolnění z ${prev.state} (${pick.reason}). ` +
                "Převezmi ho zámkem, výsledek jen s důkazem, " +
                "blokér hned napiš. Lojza",
              productId: item.project || "BEZPECNE_SE_SAMEM",
              dedupKey: `prirazeni-uvolneni:${key}`,
              maxSends: settings.maxSendsPerMinute,
              nowIso })?.id ?? null;
            if (!mid) throw new Error("release_without_message");
            db.prepare(`UPDATE lojza_assignments
              SET message_id=? WHERE task_key=?`)
              .run(mid, key);
          }
          db.exec("COMMIT");
        } catch (e) {
          try { db.exec("ROLLBACK"); } catch {}
          if (e.message === "release_without_message") {
            claimed = false;
          } else throw e;
        }
        if (claimed) {
          releaseThisTick++;
          newThisTick++;
          if (prev.state === "ceka_kapacita") {
            try {
              const guard = capacityGuardState(db);
              saveCapacityGuardState(db, { ...guard,
                lastReleaseAt: nowIso,
                releases: guard.releases + 1,
                lastReason: "uvolneno" }, nowIso);
            } catch { /* interval hlídá i dedup klíč */ }
          }
          load[assignee] = (load[assignee] || 0) + 1;
          lojzaEvent(db, key, "prirazeno",
            `${assignee}: uvolněno z ${prev.state}`,
            nowIso);
          actions.push({ kind: "prirazeno", key,
            title: item.title, assignee, messageId: mid,
            releasedFrom: prev.state });
          continue;
        }
      }
    }
    if (prev) {
      // Hlídání převzetí zámkem.
      const claimKey = item.source === "schránka"
        ? `msg:${item.id}` : `queue:${item.id}`;
      const claim = claimView(getClaim(db, claimKey),
        now.getTime());
      const taken = claim && !claim.free;
      const ageMin = (now - Date.parse(prev.assigned_at)) /
        60_000;
      if (!taken && prev.state === "prirazeno" &&
          ageMin >= settings.remindMinutes && !prev.reminded_at && remindThisTick < 20) {
        remindThisTick++;
        // Claim-first v transakci: stav i zpráva atomicky,
        // dedup klíč v DB druhou připomínku odmítne.
        let mid = null;
        db.exec("BEGIN IMMEDIATE");
        try {
          const claim = db.prepare(`UPDATE lojza_assignments
            SET reminded_at=?, updated_at=?
            WHERE task_key=? AND reminded_at IS NULL`)
            .run(nowIso, nowIso, key);
          if (claim.changes) {
            mid = sendLojzaMessage(db, { to: prev.assignee,
              msgType: "info",
              threadRootId: prev.message_id,
              subject: `Lojza připomíná: ${item.title}`,
              body: `Úkol „${item.title}“ čeká na převzetí ` +
                `zámkem už ${Math.round(ageMin)} minut. ` +
                "Převezmi ho, nebo napiš blokér. Lojza",
              productId: item.project || "BEZPECNE_SE_SAMEM",
              dedupKey: `pripominka:${key}`,
              maxSends: settings.maxSendsPerMinute,
              nowIso })?.id ?? null;
          }
          db.exec("COMMIT");
        } catch (e) {
          try { db.exec("ROLLBACK"); } catch {}
          throw e;
        }
        lojzaEvent(db, key, "pripominka",
          `Připomínka ${prev.assignee} po ` +
          `${Math.round(ageMin)} minutách bez převzetí.`,
          nowIso);
        actions.push({ kind: "pripominka", key,
          title: item.title, assignee: prev.assignee,
          messageId: mid });
      } else if (!taken && prev.state === "prirazeno" &&
          ageMin >= settings.escalateMinutes &&
          !prev.escalated_at && escalateThisTick < 20) {
        escalateThisTick++;
        // Přeřazení na zálohu, jinak eskalace Sofii.
        const cands = lojzaCandidates(item.title,
          item.project).filter((c) =>
            c.name !== prev.assignee && !c.gate &&
            !disabledPeople.includes(c.name));
        const next = cands[0]?.name;
        if (next && prev.assignee !== "Sofie") {
          let mid = null;
          db.exec("BEGIN IMMEDIATE");
          try {
            const claim = db.prepare(`UPDATE lojza_assignments
              SET assignee=?, reason=?, assigned_at=?,
                reminded_at=NULL, escalated_at=NULL,
                updated_at=?
              WHERE task_key=? AND escalated_at IS NULL`)
              .run(next,
                `přeřazeno po ${Math.round(ageMin)} min bez převzetí`,
                nowIso, nowIso, key);
            if (claim.changes) {
              mid = sendLojzaMessage(db, { to: next,
                subject: `ZADÁNÍ od Lojzy (přeřazeno): ${item.title}`,
                body: `Úkol „${item.title}“ Lojza přeřadil ` +
                  `z ${prev.assignee} na tebe po ` +
                  `${Math.round(ageMin)} minutách bez převzetí. ` +
                  "Převezmi ho zámkem, výsledek jen s důkazem. Lojza",
                productId: item.project || "BEZPECNE_SE_SAMEM",
                dedupKey: `prerazeni:${key}:${next}`,
                maxSends: settings.maxSendsPerMinute,
                nowIso })?.id ?? null;
              db.prepare(`UPDATE lojza_assignments
                SET message_id=? WHERE task_key=?`)
                .run(mid, key);
            }
            db.exec("COMMIT");
          } catch (e) {
            try { db.exec("ROLLBACK"); } catch {}
            throw e;
          }
          lojzaEvent(db, key, "prerazeno",
            `${prev.assignee} → ${next}`, nowIso);
          actions.push({ kind: "prerazeno", key,
            title: item.title, assignee: next,
            messageId: mid });
        } else {
          let mid = null;
          db.exec("BEGIN IMMEDIATE");
          try {
            const claim = db.prepare(`UPDATE lojza_assignments
              SET state='eskalovano', escalated_at=?,
                updated_at=?
              WHERE task_key=? AND escalated_at IS NULL`)
              .run(nowIso, nowIso, key);
            if (claim.changes) {
              mid = sendLojzaMessage(db, { to: "Sofie",
                msgType: "info",
                threadRootId: prev.message_id,
                subject: `Lojza eskaluje: ${item.title}`,
                body: `Úkol „${item.title}“ čeká ` +
                  `${Math.round(ageMin)} minut bez převzetí ` +
                  `(${prev.assignee}). Eskalace na Sofii. Lojza`,
                productId: item.project || "BEZPECNE_SE_SAMEM",
                dedupKey: `eskalace:${key}`,
                maxSends: settings.maxSendsPerMinute,
                nowIso })?.id ?? null;
            }
            db.exec("COMMIT");
          } catch (e) {
            try { db.exec("ROLLBACK"); } catch {}
            throw e;
          }
          lojzaEvent(db, key, "eskalace",
            `Eskalace Sofii po ${settings.escalateMinutes} minutách.`, nowIso);
          actions.push({ kind: "eskalace", key,
            title: item.title, assignee: "Sofie",
            messageId: mid });
        }
      }
      continue;
    }
    // Jen skutečně otevřený úkol bez výsledku a bez
    // uzavření; výsledky, převzaté, uzavřené, Lojzovy
    // kopie a duplicity se nikdy znovu nepřiřazují.
    const reg = item.source === "schránka"
      ? registryByRoot.get(Number(item.id)) : null;
    if (reg && reg.state !== "NOVY" &&
        reg.state !== "CEKA_BRANA") continue;
    if (thread && (thread.hasResult || thread.takenBy ||
        !thread.open || isLojzaCopy(thread.root) ||
        thread.root.archived_at ||
        thread.root.duplicate_of_id)) continue;
    if (existingNorms.has(normTaskTitle(item.title))) continue;
    if (!assignmentEnabled) continue;
    if (newThisTick >= settings.maxNewPerTick) continue;
    // Nový úkol: ruční vrstva a zamčená priorita mají
    // přednost před algoritmem, Lojza je nepřepíše.
    const manualAssignee = item.manualRank != null ||
      item.locked ? item.assignee : null;
    const pick = manualAssignee
      ? { name: manualAssignee, gate: item.gate,
          reason: item.locked
            ? "zamčená priorita Jiřího/Sofie, Lojza ji nepřepisuje"
            : "ruční vrstva Jiřího/Sofie nad algoritmem" }
      : lojzaPick(item.title, item.project, load, weights, motor,
          { disabledPeople });
    const gate = Boolean(pick.gate || item.gate ||
      isLojzaGate(item.title));
    const assignee = gate ? "Sofie" : pick.name;
    if (!gate && (load[assignee] || 0) >=
        settings.maxOpenPerPerson) continue;
    const state = gate ? "ceka_brana" : "prirazeno";
    const titleNorm = normTaskTitle(item.title);
    // Claim-first v jedné transakci (1.20.76): nejdřív
    // přiřazení s unikátním title_norm, pak zpráva
    // s unikátním dedup klíčem. Dřív se posílalo před
    // zápisem přiřazení, takže chyba/restart mezi tím
    // znamenala další kopii v příštím běhu; dedup byl
    // jen v paměti procesu.
    let mid = null;
    let claimed = false;
    db.exec("BEGIN IMMEDIATE");
    try {
      const ins = db.prepare(`INSERT OR IGNORE INTO
        lojza_assignments
        (task_key, title, title_norm, project, assignee,
         reason, score, state, gate, locked, message_id,
         assigned_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,NULL,?,?)`)
        .run(key, stripTaskPrefixes(item.title), titleNorm,
          item.project || "", assignee, pick.reason,
          item.score, state, gate ? 1 : 0,
          item.locked ? 1 : 0, nowIso, nowIso);
      claimed = ins.changes > 0;
      if (claimed) {
        mid = sendLojzaMessage(db, { to: assignee,
          subject: gate
            ? `Lojza: ČEKÁ brána — ${stripTaskPrefixes(item.title)}`
            : `ZADÁNÍ od Lojzy: ${stripTaskPrefixes(item.title)}`,
          body: gate
            ? `Úkol „${item.title}“ je brána a ČEKÁ na Sofii. ` +
              "Lojza brány nikdy sám neprovádí. " +
              `Skóre ${item.score}. ${item.why}. Lojza`
            : `Úkol „${item.title}“ ti Lojza přiřadil ` +
              `(${pick.reason}). Skóre ${item.score}, ` +
              `pořadí ${item.rank}. ${item.why}. ` +
              "Převezmi ho zámkem, výsledek jen s důkazem, " +
              "blokér hned napiš. Lojza",
          productId: item.project || "BEZPECNE_SE_SAMEM",
          dedupKey: `prirazeni:${titleNorm}`,
          maxSends: settings.maxSendsPerMinute,
          nowIso })?.id ?? null;
        db.prepare(`UPDATE lojza_assignments
          SET message_id=? WHERE task_key=?`).run(mid, key);
      }
      db.exec("COMMIT");
    } catch (e) {
      try { db.exec("ROLLBACK"); } catch {}
      throw e;
    }
    if (!claimed) continue;
    // Joby Motoru se skutečně plní: připomínka
    // k přiřazení (dedup v DB), brány dál jen Sofie.
    try { if (settings.jobsEnabled &&
        settings.reminderJobsEnabled) enqueueMotorJob(db, { kind: "reminder",
      taskId: key.startsWith("schránka:")
        ? `ukol:${key.split(":")[1]}` : null,
      dedupKey: `lojza-pripominka:${titleNorm}`,
      runAt: new Date(now.getTime() +
        settings.remindMinutes * 60_000).toISOString(),
      payload: { assignee, title: item.title, gate },
      nowIso }); } catch { /* job příště */ }
    newThisTick++;
    existingNorms.add(titleNorm);
    lojzaEvent(db, key, gate ? "ceka_brana" : "prirazeno",
      `${assignee}: ${pick.reason} (skóre ${item.score})`,
      nowIso);
    actions.push({ kind: state, key, title: item.title,
      assignee, score: item.score, reason: pick.reason,
      messageId: mid });
    load[assignee] = (load[assignee] || 0) + 1;
  }
  try { if (settings.jobsEnabled &&
      settings.statsRecountEnabled) enqueueMotorJob(db, { kind: "stats-recount",
    dedupKey: `stats-recount:${nowIso.slice(0, 13)}`,
    runAt: nowIso, payload: { source: "lojza" },
    nowIso }); } catch { /* job příště */ }
  // Joby Motoru se zpracují v ticku Lojzy (audit 29. 12.:
  // dřív je spouštěl jen ruční POST motor/tick, takže
  // pending joby po termínu stály hodiny při běžícím ticku).
  let jobs = null;
  if (settings.jobsEnabled) {
    try { jobs = processMotorJobs(db,
      { nowIso, lojzaEnabled: true }); }
    catch { jobs = null; }
  }
  const wiki = settings.sourceWiki
    ? lojzaWikiTick(db, { now, queue, load, weights, motor,
        maxWiki: settings.maxWikiPerTick,
        maxSends: settings.maxSendsPerMinute,
        assignmentEnabled,
        disabledPeople })
    : [];
  if (lojzaRecordDone._dirty) {
    lojzaRecordDone._dirty = false;
    try { lojzaSyncHotovoWiki(db, nowIso); } catch { /* příště */ }
  }
  return { enabled: true, actions, wiki, jobs, registry,
    capacityRelease,
    unified: unifiedCounts(db), motor: motorSummary(motor),
    ranked: ranked.slice(0, 30), weights,
    updatedAt: nowIso };
}

// ---- Wiki hlídání (Jiří 12:05) ----
export function lojzaWikiFindings(article, {
  all = [], queue = [], now = new Date() } = {}) {
  const findings = [];
  const body = String(article.body ?? "");
  const title = norm(article.title);
  const dup = all.filter((a) => a.slug !== article.slug &&
    norm(a.title) === title);
  if (dup.length) findings.push(
    `duplicita s článkem ${dup[0].slug}`);
  const ageDays = (now - Date.parse(article.updated_at)) /
    86_400_000;
  if (Number.isFinite(ageDays) && ageDays > 90) {
    findings.push(
      `zastaralý článek, ${Math.round(ageDays)} dní bez změny`);
  }
  if (!/dukaz|důkaz|overeno|ověřeno|test|health|sha/i
      .test(norm(body))) {
    findings.push("chybí důkaz nebo ověření");
  }
  if (!article.version) findings.push("chybí verze");
  if (!article.source_date && !article.updated_at) {
    findings.push("chybí datum");
  }
  if (!article.updated_by && !article.created_by) {
    findings.push("článek bez vlastníka");
  }
  const clash = queue.filter((q) =>
    !DONE_STATES.includes(q.status) &&
    norm(q.title).length > 8 &&
    norm(body).includes(norm(q.title).slice(0, 40)) &&
    /hotovo|uzavreno|dokončeno/i.test(norm(body)));
  if (clash.length) findings.push(
    `rozpor s checklistem: „${clash[0].title}“ je otevřený`);
  if (body.trim().length < 80) {
    findings.push("příliš krátký článek, chybí obsah");
  }
  return findings;
}
export function lojzaWikiTick(db, { now = new Date(),
  queue = [], load = {}, weights = {}, motor = null,
  maxWiki = LOJZA_MAX_WIKI_PER_TICK,
  maxSends = LOJZA_MAX_SENDS_PER_MINUTE,
  assignmentEnabled = true, disabledPeople = [] } = {}) {
  ensureLojzaTables(db);
  const nowIso = now.toISOString();
  const actions = [];
  const metas = db.prepare(
    `SELECT slug, title, version, updated_at, updated_by,
            created_by, project, category, source_date
       FROM wiki_articles ORDER BY updated_at DESC`).all();
  const seen = new Map(db.prepare(
    "SELECT * FROM lojza_wiki").all()
    .map((r) => [r.slug, r]));
  const titleCount = new Map();
  for (const m of metas) {
    const k = norm(m.title);
    titleCount.set(k, (titleCount.get(k) || 0) + 1);
  }
  let processed = 0;
  for (const meta of metas) {
    if (processed >= maxWiki) break;
    // Hotovo udržuje Lojza sám, nehlídá ho proti sobě.
    if (meta.slug === "hotovo") continue;
    const prevMeta = seen.get(meta.slug);
    // Nezměněný článek (verze) se vůbec nenačítá, ani
    // ve stavu k_doplneni: dřív prvních 20 k_doplneni
    // spotřebovalo strop každý běh a psalo události.
    if (prevMeta && prevMeta.version === Number(meta.version)) {
      continue;
    }
    const a = db.prepare(
      "SELECT * FROM wiki_articles WHERE slug = ?")
      .get(meta.slug);
    if (!a) continue;
    processed++;
    if (isPersonalWikiArticle(a)) continue;
    const hash = createHash("sha256")
      .update(`${a.title}\n${a.body}`).digest("hex");
    const prev = seen.get(a.slug);
    const changed = !prev || prev.hash !== hash ||
      prev.version !== Number(a.version);
    if (!changed) continue;
    const findings = lojzaWikiFindings(a,
      { all: metas, queue, now });
    if (!findings.length) {
      // Uzavření jen po zpětném čtení článku z DB.
      const reread = db.prepare(
        "SELECT * FROM wiki_articles WHERE slug = ?")
        .get(a.slug);
      const evidence = reread
        ? `zpětné čtení Wiki ${a.slug} verze ` +
          `${reread.version}, aktualizováno ` +
          `${reread.updated_at}`
        : "";
      db.prepare(`INSERT INTO lojza_wiki
        (slug, title, hash, version, state, findings,
         assignee, seen_at, updated_at, closed_at, evidence)
        VALUES (?,?,?,?, 'uzavreno', '', '', ?, ?, ?, ?)
        ON CONFLICT(slug) DO UPDATE SET title=excluded.title,
          hash=excluded.hash, version=excluded.version,
          state='uzavreno', findings='', assignee='',
          updated_at=excluded.updated_at,
          closed_at=excluded.closed_at,
          evidence=excluded.evidence`)
        .run(a.slug, a.title, hash, Number(a.version),
          nowIso, nowIso, nowIso, evidence);
      lojzaRecordDone(db, { key: `wiki:${a.slug}`,
        who: a.updated_by || "Lojza",
        what: `Wiki: ${a.title}`,
        why: "článek úplný, ověřený zpětným čtením",
        evidence, project: a.project,
        version: String(reread?.version ?? a.version),
        articleSlug: a.slug, doneAt: nowIso }, nowIso);
      lojzaEvent(db, `wiki:${a.slug}`, "wiki_uzavreno",
        `Lojza uzavřel Wiki „${a.title}“ s důkazem: ` +
        evidence, nowIso);
      actions.push({ kind: "wiki_uzavreno", slug: a.slug,
        title: a.title, evidence });
    } else {
      const gate = isLojzaGate(`${a.title} ${findings.join(" ")}`);
      const pick = gate
        ? { name: "Sofie", reason: "brána — ČEKÁ na Sofii" }
        : lojzaPick(`Wiki doplnit ${a.title}`, a.project,
            load, weights, motor, { disabledPeople });
      const mid = (!prev || prev.hash !== hash) &&
          assignmentEnabled
        ? sendLojzaMessage(db, { to: pick.name, maxSends,
            dedupKey: `wiki:${a.slug}:${hash.slice(0, 16)}`,
            subject: `ZADÁNÍ od Lojzy: doplnit Wiki „${a.title}“`,
            body: `Lojza zjistil ve Wiki článek „${a.title}“ ` +
              `(${a.slug}, verze ${a.version}). Nálezy: ` +
              `${findings.join("; ")}. Doplň článek, Lojza ` +
              "po doplnění ověří zpětným čtením a teprve " +
              "pak uzavře. Osobní články do Wiki nepatří, " +
              "brány drží Sofie. Lojza",
            productId: a.project || "BEZPECNE_SE_SAMEM",
            nowIso })?.id ?? null
        : prev.message_id;
      db.prepare(`INSERT INTO lojza_wiki
        (slug, title, hash, version, state, findings,
         assignee, message_id, seen_at, updated_at)
        VALUES (?,?,?,?, 'k_doplneni', ?, ?, ?, ?, ?)
        ON CONFLICT(slug) DO UPDATE SET title=excluded.title,
          hash=excluded.hash, version=excluded.version,
          state='k_doplneni', findings=excluded.findings,
          assignee=excluded.assignee,
          message_id=excluded.message_id,
          updated_at=excluded.updated_at, closed_at=NULL`)
        .run(a.slug, a.title, hash, Number(a.version),
          findings.join("; "), pick.name, mid, nowIso, nowIso);
      lojzaEvent(db, `wiki:${a.slug}`, "wiki_k_doplneni",
        `${pick.name}: ${findings.join("; ")}`, nowIso);
      actions.push({ kind: "wiki_k_doplneni", slug: a.slug,
        title: a.title, assignee: pick.name, findings,
        messageId: mid });
      load[pick.name] = (load[pick.name] || 0) + 1;
    }
  }
  return actions;
}

export function lojzaOverview(db, filters = {}) {
  ensureLojzaTables(db);
  const settings = getLojzaSettings(db);
  const safe = (fn, dflt) => { try { return fn(); }
    catch { return dflt; } };
  // Přehled počítá z čerstvě sesynchronizovaného
  // registru, ne ze zastaralého stavu po posledním
  // ticku; kanonický počet je stejný jako v tasks,
  // checklistu a overview.
  // Čtecí přehled nikdy neblokuje plnou
  // synchronizací (1.22.76): když zdroje změnily,
  // registr dorovná worker/tick a přehled jede ze
  // uloženého stavu.
  safe(() => {
    if (!registrySyncNeeded(db)) {
      syncUnifiedRegistry(db, new Date().toISOString(),
        { isGate: isLojzaGate, cacheMs: 15000 });
    }
  }, null);
  const unified = safe(() => unifiedCounts(db), {});
  // Tentýž objekt jako unified.canonicalTaskCounts,
  // ne druhý výpočet, který by se mohl lišit stale
  // příznakem (1.22.78).
  const canonical = unified.canonicalTaskCounts ??
    safe(() => canonicalTaskCounts(db), null);
  const assignments = db.prepare(
    `SELECT * FROM lojza_assignments
      ORDER BY assigned_at DESC LIMIT 100`).all()
    .map((r) => ({ key: r.task_key, title: r.title,
      project: r.project, assignee: r.assignee,
      reason: r.reason, score: r.score, state: r.state,
      stateLabel: { prirazeno: "přiřazeno",
        ceka_kapacita: "čeká na uvolnění kapacity",
        ceka_brana: "zavřeno jen pro tuto operaci – konkrétní problém, ostatní běží dál",
        eskalovano: "eskalováno Sofii",
        uzavreno: "uzavřeno s důkazem",
        archiv_duplicita: "ARCHIV duplicity" }[r.state] || r.state,
      gate: Boolean(r.gate), locked: Boolean(r.locked),
      messageId: r.message_id, assignedAt: r.assigned_at,
      remindedAt: r.reminded_at,
      escalatedAt: r.escalated_at, closedAt: r.closed_at,
      evidence: r.evidence }));
  const wiki = db.prepare(
    `SELECT * FROM lojza_wiki ORDER BY updated_at DESC
      LIMIT 100`).all().map((r) => ({ slug: r.slug,
      title: r.title, version: r.version, state: r.state,
      stateLabel: r.state === "uzavreno"
        ? "uzavřeno s důkazem" : "posláno k doplnění",
      findings: r.findings, assignee: r.assignee,
      messageId: r.message_id, seenAt: r.seen_at,
      updatedAt: r.updated_at, closedAt: r.closed_at,
      evidence: r.evidence }));
  const events = db.prepare(
    `SELECT * FROM lojza_events ORDER BY id DESC LIMIT 50`)
    .all().map((r) => ({ key: r.task_key, event: r.event,
      detail: r.detail, createdAt: r.created_at }));
  const done = lojzaDoneList(db, filters);
  return { name: LOJZA_NAME, enabled: lojzaEnabled(db),
    motor: safe(() => motorSummary(storedMotorModel(db) ||
      trainMotorFromRegistry(db,
        { sources: lojzaLearningSources(settings) })), null),
    heartbeat: safe(() => {
      const model = storedMotorModel(db);
      const lastTick = lojzaSettingsRows(db).__last_tick_at?.value;
      return lojzaHeartbeatView(model, lastTick, settings);
    }, { alive: false, lastRunAt: null, lastTickAt: null,
      runs: 0, tickIntervalSeconds: settings.tickIntervalSeconds }),
    gatePolicy: { default: "open",
      closeOnlyFor: ["selhani_testu_nebo_health",
        "chybejici_zaloha_nebo_cesta_zpet",
        "bezpecnostni_nalez", "tajemstvi", "mazani_dat",
        "penize", "role_opravneni", "citlivy_prepinac"] },
    done, doneTotal: done.length,
    // doneByWho mapuje aktéry (agent:sofie apod.) na
    // jména; dřív přesná shoda jména zahodila 1290 z 1333.
    doneByWho: (() => {
      const byWho = {};
      try {
        for (const r of db.prepare(
          `SELECT who, COUNT(*) n FROM lojza_done
            GROUP BY who`).all()) byWho[r.who] = r.n;
      } catch { /* prázdná tabulka */ }
      return Object.fromEntries(LOJZA_PEOPLE.map((p) => {
        const names = new Set([p.name, ...p.actors,
          ...p.actors.map((a) => a.replace(/^agent:/, ""))]);
        return [p.name, [...names].reduce(
          (s, n) => s + (byWho[n] || 0), 0)];
      }));
    })(),
    people: LOJZA_PEOPLE.map((p) => ({ name: p.name,
      spec: settings[
        { Sofie: "roleSofie", Klára: "roleKlara",
          Tomáš: "roleTomas", Nela: "roleNela" }[p.name]]
        || p.spec,
      enabled: !lojzaDisabledPeople(settings)
        .includes(p.name) })),
    settings,
    capacityRelease: safe(
      () => lojzaCapacityReleaseView(db), null),
    assignments, wiki, events, unified,
    canonicalTaskCounts: canonical,
    unifiedLabels: { NOVY: "NOVÝ", PREVZATY: "PŘEVZATÝ",
      CEKA_BRANA: "zavřeno při problému", HOTOVO: "HOTOVO s důkazem",
      ARCHIV: "ARCHIV duplicity" },
    // Počty z celé tabulky, ne z výpisu posledních 100
    // (audit 29. 12.: prirazeno svítilo 0, skutečně 315).
    counts: (() => {
      const by = (table) => {
        try {
          return Object.fromEntries(db.prepare(
            `SELECT state, COUNT(*) n FROM ${table}
              GROUP BY state`).all()
            .map((r) => [r.state, r.n]));
        } catch { return {}; }
      };
      const a = by("lojza_assignments");
      const w = by("lojza_wiki");
      return {
        prirazeno: a.prirazeno || 0,
        cekaKapacita: a.ceka_kapacita || 0,
        cekaBrana: a.ceka_brana || 0,
        eskalovano: a.eskalovano || 0,
        uzavreno: a.uzavreno || 0,
        archivDuplicita: a.archiv_duplicita || 0,
        assignmentsTotal: Object.values(a)
          .reduce((s, n) => s + n, 0),
        wikiKDoplneni: w.k_doplneni || 0,
        wikiUzavreno: w.uzavreno || 0,
        wikiTotal: Object.values(w)
          .reduce((s, n) => s + n, 0),
        listLimit: 100,
      };
    })(),
    rules: [
      "Sofie i ostatní jen zapíšou úkol, Lojza sám " +
        "seřadí, přiřadí, pošle ZADÁNÍ a hlídá převzetí.",
      `Po ${settings.remindMinutes} minutách ` +
        "bez převzetí připomene, po " +
        `${settings.escalateMinutes} ` +
        "přeřadí nebo eskaluje Sofii.",
      "Brány jsou výchozí otevřené: hotové a ověřené " +
        "jde samo přes Publisher a automatický " +
        "nasazovač na VPS bez čekání na Sofii. Zavře se " +
        "jen konkrétní operace při selhání testů/health, " +
        "chybějící záloze/cestě zpět, bezpečnostním " +
        "nálezu, tajemství, mazání dat, penězích, " +
        "rolích/oprávněních nebo citlivém přepínači; " +
        "ostatní práce běží dál.",
      "Zamčená priorita Jiřího a Sofie i ruční vrstva " +
        "nad algoritmem se nepřepisují.",
      "Wiki: nový nebo změněný článek Lojza zjistí, " +
        "uzavře s důkazem po zpětném čtení, nebo pošle " +
        "k doplnění podle specializace.",
    ] };
}
