// Strojové učení Motoru/Lojzy (Jiří 26. 12. 2026 10:07:
// „strojové učení Motoru dodělat, nejvyšší priorita").
// Učí se jen z vlastního registru úkolů (unified_tasks):
// komu který typ úkolu sedí, jak dlouho typ trvá, kde
// vznikají blokéry a které opravy se podařily. Podle
// zkušeností navrhuje přiřazení a pořadí. Žádná placená
// služba, žádná data ven, jen metadata registru (název,
// projekt, stav, řešitel, časy, existence důkazu).
//
// Poctivost jako u statistik (1.20.95): úspěch je jen
// HOTOVO se skutečným důkazem, známým řešitelem a platným
// datem dokončení. HOTOVO bez důkazu/dne/řešitele se
// neučí jako úspěch, jen se započte do auditu vyřazených.
// Duplicity (ARCHIV) se neučí vůbec. Skóre je vždy
// rozložené na pojmenované složky s důvody česky, aby
// šlo každé rozhodnutí zkontrolovat. Brány nikdy sám:
// bránový úkol dostane jen Sofie jako ČEKÁ. Zamčená
// priorita Jiřího/Sofie a ruční vrstva se nepřepisují,
// učení řadí až zbytek.
import { personForActor } from "./ai-stats.mjs";

export const MOTOR_PEOPLE = ["Sofie", "Klára", "Tomáš", "Nela"];
// Výchozí specializace = slabý prior (3–6 bodů), zkušenost
// z registru ho při dostatku dat přebije. Není to pravidlo,
// jen start pro typ bez historie.
export const MOTOR_SPECIALIZATION = {
  "test-zarizeni": ["Tomáš", "Nela"],
  "qa-overeni": ["Nela", "Tomáš"],
  "obsah-notion": ["Klára"],
  "wiki": ["Klára"],
  "kod-oprava": ["Klára", "Sofie"],
  "koordinace": ["Sofie", "Klára"],
  "bezpecnost": ["Sofie", "Nela"],
  "ostatni": ["Klára", "Sofie"],
};
const TYPE_RULES = [
  ["test-zarizeni",
    /test.*(zarizeni|mobil|tablet|android)|zarizeni|mobil|tablet|android|apk|screenshot|pwa/],
  ["qa-overeni",
    /\bqa\b|overeni|health|smoke|rollback|balicek|manifest|retest|nasazeni|deploy|vlna|test/],
  ["bezpecnost",
    /bezpecnost|utocnik|zranitelnost|cve|audit.*(bezpec|token|opravneni)/],
  ["wiki", /\bwiki\b|clanek|kniha projektu/],
  ["obsah-notion",
    /obsah|notion|checklist|dokument|text|preklad|korektura|clanek|stranka|popis|navod/],
  ["koordinace",
    /fronta|koordinac|rozhodnut|priorita|schranka|prirazeni/],
  ["kod-oprava",
    /kod|oprav|chyba|bug|endpoint|api|server|databaze|frontend|vzhled|chat|prihlaseni|funkce|tlacitko|formular|schranka|trezor|registr|motor|lojza/],
];
export const normMotor = (s) => String(s ?? "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase();
export function motorTaskType(title, project = "") {
  const t = normMotor(`${title} ${project}`);
  for (const [type, re] of TYPE_RULES) {
    if (re.test(t)) return type;
  }
  return "ostatni";
}
export const MOTOR_TYPE_LABELS = {
  "test-zarizeni": "testy zařízení",
  "qa-overeni": "QA a ověření",
  "bezpecnost": "bezpečnost",
  "wiki": "Wiki",
  "obsah-notion": "obsah a Notion",
  "koordinace": "koordinace",
  "kod-oprava": "kód a opravy",
  "ostatni": "ostatní",
};
// Řešitel z registru: completed_by/assignee může být
// actor (agent:sofie) i jméno (Sofie). Neznámý = null,
// nikdy se nedosazuje výchozí osoba.
export function motorPerson(value) {
  if (!value) return null;
  const byActor = personForActor(String(value).toLowerCase());
  if (byActor && MOTOR_PEOPLE.includes(byActor.name)) {
    return byActor.name;
  }
  const bare = normMotor(value).replace(/^agent:/, "");
  return MOTOR_PEOPLE.find((n) => normMotor(n) === bare) ?? null;
}
const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const round1 = (x) => Math.round(x * 10) / 10;

// Trénink z řádků registru. Řádek: {title, project, state,
// assignee, completed_by, completed_at, taken_at,
// created_at, evidence}. Vrací model + audit, co se
// započetlo a co a proč ne.
export function learnMotorModel(rows, { now = new Date() } = {}) {
  const audit = { rows: 0, learnedDone: 0, open: 0,
    blocked: 0, excludedDuplicate: 0,
    excludedNoEvidence: 0, excludedNoDate: 0,
    excludedNoPerson: 0, durations: 0 };
  const byType = {};   // type -> {done, open, blocked, hours[]}
  const byPersonType = {}; // "Jméno|type" -> {...}
  const byPerson = {};
  const slot = (map, key) => map[key] ??=
    { done: 0, open: 0, blocked: 0, hours: [] };
  for (const r of rows || []) {
    audit.rows++;
    const type = MOTOR_TYPE_LABELS[r.motor_type] ? r.motor_type : motorTaskType(r.title, r.project);
    const t = slot(byType, type);
    if (r.state === "ARCHIV") {
      audit.excludedDuplicate++;
      continue;
    }
    if (r.state === "HOTOVO") {
      if (!String(r.evidence ?? "").trim()) {
        audit.excludedNoEvidence++;
        continue;
      }
      const doneAt = Date.parse(r.completed_at ?? "");
      if (!Number.isFinite(doneAt)) {
        audit.excludedNoDate++;
        continue;
      }
      const person = motorPerson(r.completed_by);
      if (!person) {
        audit.excludedNoPerson++;
        continue;
      }
      audit.learnedDone++;
      t.done++;
      const pt = slot(byPersonType, `${person}|${type}`);
      const p = slot(byPerson, person);
      pt.done++; p.done++;
      const start = Date.parse(r.taken_at ?? "") ||
        Date.parse(r.created_at ?? "");
      if (Number.isFinite(start) && doneAt >= start) {
        const h = (doneAt - start) / 3_600_000;
        // Nesmyslná délka (záporná, přes 30 dní) se neučí.
        if (h >= 0 && h <= 24 * 30) {
          t.hours.push(h); pt.hours.push(h); p.hours.push(h);
          audit.durations++;
        }
      }
      continue;
    }
    // Otevřené: NOVY/PREVZATY = práce v běhu, CEKA_BRANA
    // = blokér/brána. Učí se zátěž a blokérovost typu,
    // ne úspěch.
    const person = motorPerson(r.assignee);
    if (r.state === "CEKA_BRANA") {
      audit.blocked++; t.blocked++;
      if (person) {
        slot(byPersonType, `${person}|${type}`).blocked++;
        slot(byPerson, person).blocked++;
      }
    } else {
      audit.open++; t.open++;
      if (person) {
        slot(byPersonType, `${person}|${type}`).open++;
        slot(byPerson, person).open++;
      }
    }
  }
  const finish = (s) => ({
    done: s.done, open: s.open, blocked: s.blocked,
    medianHours: s.hours.length
      ? round1(median(s.hours)) : null,
    durations: s.hours.length,
    // Laplaceovo vyhlazení: 1 úspěch z 1 není 100 %
    // jistota. Otevřený úkol není selhání, do jmenovatele
    // patří jen doložené úspěchy a blokéry.
    successRate: round1(
      (s.done + 1) / (s.done + s.blocked + 2) * 100),
    blockerRate: round1(
      s.blocked / Math.max(1, s.done + s.open + s.blocked) * 100),
  });
  const types = {};
  for (const [k, v] of Object.entries(byType)) {
    types[k] = { label: MOTOR_TYPE_LABELS[k], ...finish(v) };
  }
  const personTypes = {};
  for (const [k, v] of Object.entries(byPersonType)) {
    personTypes[k] = finish(v);
  }
  const people = {};
  for (const name of MOTOR_PEOPLE) {
    people[name] = finish(byPerson[name] ??
      { done: 0, open: 0, blocked: 0, hours: [] });
  }
  return { trainedAt: now.toISOString(), audit, types,
    personTypes, people,
    rule: "Úspěch jen HOTOVO s důkazem, řešitelem a datem; " +
      "duplicity a HOTOVO bez důkazu se neučí. Brány drží " +
      "Sofie, zamčenou prioritu učení nepřepisuje." };
}

// Doporučení řešitele s rozkladem skóre. gate=true vrací
// jen Sofii (ČEKÁ), učení bránu nikdy neobejde.
export function motorRecommend(model, { title, project = "",
  gate = false, load = {} } = {}) {
  const type = motorTaskType(title, project);
  if (gate) {
    return { type, gate: true, candidates: [{
      name: "Sofie", score: 0,
      parts: [{ label: "brána", points: 0,
        why: "ČEKÁ na Sofii, učení bránu neprovádí" }],
      why: "brána — ČEKÁ na Sofii" }] };
  }
  const spec = MOTOR_SPECIALIZATION[type] || [];
  const typeStats = model?.types?.[type];
  const candidates = MOTOR_PEOPLE.map((name) => {
    const pt = model?.personTypes?.[`${name}|${type}`];
    const person = model?.people?.[name];
    const parts = [];
    // Zkušenost s typem: doložené úspěchy, strop, ať
    // historie jednoho typu nezadusí ostatní složky.
    const exp = pt ? Math.min(30, pt.done * 3) : 0;
    parts.push({ label: "zkušenost s typem", points: exp,
      why: pt?.done
        ? `${pt.done}× doloženě hotovo (${MOTOR_TYPE_LABELS[type]})`
        : "bez doložené historie tohoto typu" });
    const rate = pt && (pt.done + pt.open + pt.blocked) >= 3
      ? round1((pt.successRate - 50) / 5) : 0;
    parts.push({ label: "úspěšnost typu", points: rate,
      why: rate
        ? `úspěšnost ${pt.successRate} % u tohoto typu`
        : "málo dat na úspěšnost typu" });
    // Rychlost jen proti mediánu typu, jen s daty obou.
    let speed = 0;
    if (pt?.medianHours != null &&
        typeStats?.medianHours != null &&
        pt.durations >= 2) {
      speed = Math.max(-5, Math.min(5, round1(
        (typeStats.medianHours - pt.medianHours) /
        Math.max(1, typeStats.medianHours) * 5)));
    }
    parts.push({ label: "rychlost", points: speed,
      why: speed
        ? `medián ${pt.medianHours} h proti ${typeStats.medianHours} h typu`
        : "bez srovnatelné délky" });
    const block = pt ? -Math.min(10, pt.blocked * 2) : 0;
    parts.push({ label: "blokéry", points: block,
      why: pt?.blocked
        ? `${pt.blocked}× čeká na bráně/blokéru u tohoto typu`
        : "bez blokérů u tohoto typu" });
    const prior = spec.includes(name)
      ? (spec.length - spec.indexOf(name)) * 3 : 0;
    parts.push({ label: "specializace", points: prior,
      why: prior ? "výchozí specializace, zkušenost ji přebije"
        : "mimo výchozí specializaci" });
    // Sofie drží frontu a brány; běžnou práci dělají
    // kolegové, i kdyby měla nejvíc historie.
    const role = name === "Sofie" &&
      !["koordinace", "bezpecnost"].includes(type) ? -12 : 0;
    parts.push({ label: "role", points: role,
      why: role ? "Sofie drží frontu a brány, běžnou práci kolegové"
        : "v rámci role" });
    const loadPts = -(load[name] || 0) * 2;
    parts.push({ label: "vytížení", points: loadPts,
      why: `${load[name] || 0} otevřených přiřazení` });
    const score = round1(parts.reduce(
      (a, p) => a + p.points, 0));
    return { name, score, parts,
      doneOfType: pt?.done ?? 0,
      medianHours: pt?.medianHours ?? null,
      why: parts.filter((p) => p.points !== 0)
        .map((p) => `${p.label} ${p.points > 0 ? "+" : ""}${p.points} (${p.why})`)
        .join(" · ") || "bez historie, rozhoduje specializace a vytížení",
      personDone: person?.done ?? 0 };
  }).sort((a, b) => b.score - a.score ||
    b.doneOfType - a.doneOfType);
  return { type, typeLabel: MOTOR_TYPE_LABELS[type],
    gate: false, candidates,
    expectedHours: typeStats?.medianHours ?? null,
    typeBlockerRate: typeStats?.blockerRate ?? null };
}

// Pořadí: přidané body k existujícímu skóre řazení,
// opět s rozkladem. Zamčené/ruční pořadí volající
// nesmí tímto přepisovat (Lojza řadí jen zbytek).
export function motorOrderBoost(model, { title,
  project = "", createdAt = null, gate = false,
  now = new Date() } = {}) {
  const type = motorTaskType(title, project);
  const t = model?.types?.[type];
  const parts = [];
  // Rychlá výhra: typ s krátkým mediánem a doloženými
  // úspěchy se vyplatí udělat dřív.
  let quick = 0;
  if (t?.medianHours != null && t.done >= 3) {
    quick = t.medianHours <= 2 ? 8
      : t.medianHours <= 8 ? 4 : t.medianHours <= 24 ? 2 : 0;
  }
  parts.push({ label: "rychlá výhra", points: quick,
    why: quick
      ? `typ ${MOTOR_TYPE_LABELS[type]} má medián ${t.medianHours} h a ${t.done} doložených úspěchů`
      : "bez doložené krátké délky typu" });
  // Blokérový typ dřív odhalit: čím častěji typ končí
  // na bráně/blokéru, tím dřív ho poslat dál, ať nečeká.
  let blocker = 0;
  if (t && t.blocked >= 2 && t.blockerRate >= 20) {
    blocker = Math.min(10, round1(t.blockerRate / 5));
  }
  parts.push({ label: "riziko blokéru", points: blocker,
    why: blocker
      ? `${t.blockerRate} % úkolů typu čeká na bráně/blokéru, odhalit dřív`
      : "typ blokéry nehromadí" });
  if (gate) {
    parts.push({ label: "brána", points: 0,
      why: "ČEKÁ na Sofii, pořadí bránu neobchází" });
  }
  const boost = round1(parts.reduce((a, p) => a + p.points, 0));
  return { type, boost, parts,
    why: parts.filter((p) => p.points !== 0)
      .map((p) => `${p.label} +${p.points} (${p.why})`)
      .join(" · ") };
}

// Perzistence modelu: vlastní tabulka, po restartu se
// nic neztratí; přetrénování přepíše jen model, registr
// ani úkoly se nemění a nic se nemaže.
export function ensureMotorTables(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS motor_learning_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    model_json TEXT NOT NULL,
    trained_at TEXT NOT NULL)`);
  const cols = db.prepare(
    "PRAGMA table_info(motor_learning_state)").all()
    .map((r) => r.name);
  for (const [col, ddl] of [["runs", "INTEGER NOT NULL DEFAULT 0"],
      ["learned_done", "INTEGER NOT NULL DEFAULT 0"],
      ["backfilled", "INTEGER NOT NULL DEFAULT 0"]]) {
    if (!cols.includes(col)) db.exec(
      `ALTER TABLE motor_learning_state ADD COLUMN ${col} ${ddl}`);
  }
  db.exec(`CREATE TABLE IF NOT EXISTS motor_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_key TEXT NOT NULL UNIQUE,
    person TEXT NOT NULL DEFAULT '',
    motor_type TEXT NOT NULL DEFAULT 'ostatni',
    outcome TEXT NOT NULL DEFAULT 'hotovo',
    evidence TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL)`);
  try {
    const ucols = db.prepare(
      "PRAGMA table_info(unified_tasks)").all()
      .map((r) => r.name);
    if (ucols.length && !ucols.includes("motor_type")) {
      db.exec("ALTER TABLE unified_tasks ADD COLUMN " +
        "motor_type TEXT NOT NULL DEFAULT ''");
    }
  } catch { /* registr vznikne později */ }
}
const tryAll = (db, sql, ...args) => {
  try { return db.prepare(sql).all(...args); }
  catch { return []; }
};
const normTitleKey = (s) => normMotor(s)
  .replace(/^(zadani|vysledek|bloker|info|hotovo|test)\s*[:\-–]?\s*/g, "")
  .replace(/[^a-z0-9]+/g, " ").trim();

// Rychlé učení (Jiří 28. 12. 2026 21:18–21:19 „jak ho
// naučíme rychleji, dodej mu informace hned"): jednorázový
// i průběžný zpětný import doložených výsledků ze
// schránky, checklistu, registru událostí, lojza_done a
// Wiki k HOTOVO bez důkazu/řešitele/data. Doplní jen
// prázdná pole, nic nevymýšlí a nic nepřepisuje;
// nedoložené zůstane vyřazené s důvodem v auditu.
export function backfillMotorEvidence(db,
  { now = new Date(), sources = null } = {}) {
  // Zdroje učení z nastavení Lojzy (1.22.53): vypnutý
  // zdroj se do zpětného importu nepoužije. Interní
  // registr událostí a lojza_done jsou vlastní evidence
  // Controlu, ty běží vždy.
  const src = { mailbox: true, checklist: true,
    wiki: true, ...(sources || {}) };
  ensureMotorTables(db);
  const audit = { checked: 0, filled: 0, tagged: 0,
    bySource: {}, stillNoEvidence: 0 };
  const ucols = tryAll(db,
    "PRAGMA table_info(unified_tasks)").map((r) => r.name);
  const col = (name, dflt) => ucols.includes(name)
    ? name : `${dflt} AS ${name}`;
  const rows = tryAll(db, `SELECT id, title,
    ${col("title_norm", "''")}, project, state, assignee,
    evidence, ${col("root_message_id", "NULL")},
    completed_by, completed_at, taken_at, created_at,
    ${col("motor_type", "''")} FROM unified_tasks`);
  if (!rows.length) return audit;
  // Štítky typů všem řádkům registru.
  const tag = db.prepare(
    "UPDATE unified_tasks SET motor_type=? WHERE id=?");
  for (const r of rows) {
    const type = motorTaskType(r.title, r.project);
    if (r.motor_type !== type) { tag.run(type, r.id); audit.tagged++; }
    r.motor_type = type;
  }
  const msgs = tryAll(db, `SELECT id, thread_id, parent_id,
    sender_actor, subject, substr(body,1,200) AS body,
    msg_type, task_status, reply_body, ack_at, answered_at,
    closed_at, created_at FROM agent_messages`);
  const msgById = new Map(msgs.map((m) => [Number(m.id), m]));
  const isResult = (m) => m.msg_type === "vysledek" ||
    /^(vysledek|hotovo|dokonceno)\b/.test(
      normMotor(m.subject)) ||
    /^(vysledek|hotovo)\b/.test(normMotor(m.body));
  const resultByThread = new Map();
  for (const m of msgs) {
    if (!isResult(m)) continue;
    const root = Number(m.thread_id || m.parent_id || m.id);
    if (!resultByThread.has(root)) resultByThread.set(root, m);
  }
  const doneByTitle = new Map(), doneByMsg = new Map();
  for (const d of tryAll(db, "SELECT * FROM lojza_done")) {
    if (d.evidence) {
      doneByTitle.set(normTitleKey(d.what), d);
      if (d.message_id) doneByMsg.set(Number(d.message_id), d);
    }
  }
  const queueByTitle = new Map();
  for (const q of tryAll(db, "SELECT * FROM task_queue")) {
    if (String(q.evidence || "").trim()) {
      queueByTitle.set(normTitleKey(q.title), q);
    }
  }
  const wikiByTitle = new Map();
  for (const w of tryAll(db, `SELECT slug, title, updated_by,
      created_by, updated_at, created_at FROM wiki_articles`)) {
    wikiByTitle.set(normTitleKey(w.title), w);
  }
  const eventByTask = new Map();
  for (const e of tryAll(db, `SELECT * FROM unified_task_events
      WHERE evidence <> '' ORDER BY id ASC`)) {
    eventByTask.set(e.task_id, e);
  }
  const upd = db.prepare(`UPDATE unified_tasks SET
    evidence=CASE WHEN evidence='' THEN ? ELSE evidence END,
    completed_by=CASE WHEN completed_by='' THEN ?
      ELSE completed_by END,
    completed_at=COALESCE(completed_at, ?),
    taken_at=COALESCE(taken_at, ?)
    WHERE id=?`);
  for (const r of rows) {
    if (r.state !== "HOTOVO") continue;
    audit.checked++;
    if (String(r.evidence || "").trim() && r.completed_by &&
        r.completed_at) continue;
    const root = r.root_message_id
      ? msgById.get(Number(r.root_message_id)) : null;
    const threadRoot = root
      ? Number(root.thread_id || root.id) : null;
    const result = threadRoot
      ? resultByThread.get(threadRoot) : null;
    const done = doneByMsg.get(Number(r.root_message_id)) ||
      doneByTitle.get(normTitleKey(r.title));
    const q = queueByTitle.get(normTitleKey(r.title));
    const w = wikiByTitle.get(normTitleKey(r.title));
    const ev = eventByTask.get(r.id);
    let source = null, evidence = "", by = "", at = null;
    if (result && src.mailbox) {
      source = "schranka-vysledek";
      evidence = `výsledek zpráva č. ${result.id}`;
      by = result.sender_actor || ""; at = result.created_at;
    } else if (done) {
      source = "lojza-done"; evidence = done.evidence;
      by = done.who || ""; at = done.done_at;
    } else if (q && src.checklist) {
      source = "checklist"; evidence = String(q.evidence).trim();
      by = q.executor || ""; at = q.done_at || null;
    } else if (ev) {
      source = "registr-udalost"; evidence = ev.evidence;
      by = ev.actor || ""; at = ev.created_at;
    } else if (src.mailbox && root &&
        String(root.reply_body || "").trim()) {
      source = "schranka-odpoved";
      evidence = `odpověď ve schránce zpráva č. ${root.id}`;
      by = r.assignee || "";
      at = root.answered_at || root.closed_at || null;
    } else if (src.wiki && w &&
        (w.updated_by || w.created_by)) {
      source = "wiki";
      evidence = `Wiki článek ${w.slug}`;
      by = w.updated_by || w.created_by || "";
      at = w.updated_at || w.created_at || null;
    }
    if (!source || !evidence) { audit.stillNoEvidence++; continue; }
    const taken = root?.ack_at || null;
    const info = upd.run(evidence, by || "", at, taken, r.id);
    if (Number(info.changes)) {
      audit.filled++;
      audit.bySource[source] =
        (audit.bySource[source] || 0) + 1;
    }
  }
  return audit;
}
// Zpětná vazba hned po výsledku, ne dávkově: uzavření
// přiřazení zapíše feedback a přetrénuje okamžitě.
export function recordMotorFeedback(db, { taskKey, person,
  title = "", project = "", outcome = "hotovo",
  evidence = "", now = new Date(), sources = null } = {}) {
  ensureMotorTables(db);
  if (!taskKey || !evidence) return { ok: false };
  db.prepare(`INSERT INTO motor_feedback
    (task_key, person, motor_type, outcome, evidence, created_at)
    VALUES (?,?,?,?,?,?)
    ON CONFLICT(task_key) DO UPDATE SET
      person=excluded.person, outcome=excluded.outcome,
      evidence=excluded.evidence,
      created_at=excluded.created_at`)
    .run(String(taskKey), person || "",
      motorTaskType(title, project), outcome,
      String(evidence).slice(0, 500), now.toISOString());
  return { ok: true,
    model: trainMotorFromRegistry(db, { now, sources }) };
}
export function trainMotorFromRegistry(db,
  { now = new Date(), sources = null } = {}) {
  ensureMotorTables(db);
  const before = storedMotorModel(db);
  const backfill = backfillMotorEvidence(db, { now, sources });
  let rows = [];
  try {
    const ucols = db.prepare(
      "PRAGMA table_info(unified_tasks)").all()
      .map((r) => r.name);
    const col = (name, dflt) => ucols.includes(name)
      ? name : `${dflt} AS ${name}`;
    rows = db.prepare(`SELECT id, title, project, state,
      assignee, completed_by, completed_at, taken_at,
      created_at, evidence, ${col("motor_type", "''")},
      ${col("root_message_id", "NULL")}
      FROM unified_tasks`).all();
  } catch { rows = []; }
  // Feedback, který registr ještě nemá jako doložené
  // HOTOVO, se učí hned jako syntetický řádek; jakmile
  // registr dorazí, duplicita se neučí dvakrát.
  const learnedIds = new Set(rows.filter((r) =>
    r.state === "HOTOVO" && String(r.evidence || "").trim() &&
    r.completed_by && r.completed_at).map((r) => r.id));
  const learnedRoots = new Set(rows.filter((r) =>
    learnedIds.has(r.id) && r.root_message_id)
    .map((r) => `schránka:${r.root_message_id}`));
  let feedbackUsed = 0;
  for (const f of tryAll(db, "SELECT * FROM motor_feedback")) {
    if (learnedIds.has(f.task_key) ||
        learnedRoots.has(f.task_key)) continue;
    rows.push({ title: f.task_key, project: "",
      state: "HOTOVO", assignee: "",
      completed_by: f.person, completed_at: f.created_at,
      taken_at: null, created_at: f.created_at,
      evidence: f.evidence, motor_type: f.motor_type });
    feedbackUsed++;
  }
  const model = learnMotorModel(rows, { now });
  model.backfill = backfill;
  model.feedbackUsed = feedbackUsed;
  model.learnedBefore = before?.audit?.learnedDone ?? null;
  model.heartbeat = { alive: true,
    lastRunAt: model.trainedAt,
    learnedDone: model.audit.learnedDone,
    learnedBefore: model.learnedBefore,
    backfilled: backfill.filled, tagged: backfill.tagged };
  const prevRuns = Number(tryAll(db,
    "SELECT runs FROM motor_learning_state WHERE id=1")[0]
    ?.runs || 0);
  model.heartbeat.runs = prevRuns + 1;
  db.prepare(`INSERT INTO motor_learning_state
    (id, model_json, trained_at, runs, learned_done, backfilled)
    VALUES (1, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      model_json=excluded.model_json,
      trained_at=excluded.trained_at,
      runs=excluded.runs,
      learned_done=excluded.learned_done,
      backfilled=excluded.backfilled`)
    .run(JSON.stringify(model), model.trainedAt,
      model.heartbeat.runs, model.audit.learnedDone,
      backfill.filled);
  return model;
}
export function storedMotorModel(db) {
  ensureMotorTables(db);
  const row = db.prepare(
    "SELECT model_json, trained_at FROM motor_learning_state WHERE id = 1")
    .get();
  if (!row) return null;
  try {
    const model = JSON.parse(row.model_json);
    if (!model || typeof model !== "object" ||
        !model.types || !model.personTypes ||
        !model.audit) return null;
    return { ...model, trainedAt: row.trained_at };
  } catch { return null; }
}
// Lidský souhrn pro stránku/API: co se Motor naučil.
export function motorSummary(model) {
  if (!model) return null;
  const topTypes = Object.entries(model.types ?? {})
    .sort((a, b) => b[1].done - a[1].done)
    .map(([type, s]) => ({ type, label: s.label,
      done: s.done, open: s.open, blocked: s.blocked,
      medianHours: s.medianHours,
      blockerRate: s.blockerRate }));
  const bestByType = Object.keys(MOTOR_TYPE_LABELS)
    .map((type) => {
      const cands = MOTOR_PEOPLE.map((name) => ({
        name,
        done: model.personTypes?.[`${name}|${type}`]?.done ?? 0,
        medianHours:
          model.personTypes?.[`${name}|${type}`]?.medianHours ?? null,
      })).sort((a, b) => b.done - a.done);
      return { type, label: MOTOR_TYPE_LABELS[type],
        best: cands[0]?.done ? cands[0] : null,
        candidates: cands };
    });
  return { trainedAt: model.trainedAt, audit: model.audit,
    heartbeat: model.heartbeat ?? null,
    backfill: model.backfill ?? null,
    feedbackUsed: model.feedbackUsed ?? 0,
    learnedBefore: model.learnedBefore ?? null,
    people: model.people, types: topTypes, bestByType,
    rule: model.rule };
}
