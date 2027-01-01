// Checklist Engineering systému (Jiří 24. 12. 2026
// 23:49–23:50): viditelná stránka napříč projekty,
// napojená na živé endpointy Controlu a Wiki, přesné
// řazení podle priorit, stavu, specializace a důkazu.
// Řazení se učí z historie schránky (pravidlové skóre
// s učením vah), vysvětlitelné lidsky česky. Nikdy
// nepřepíše Jiřího priority ani brány Sofie, jen
// navrhuje pořadí. Žádná dětská ani osobní data.
import { PROJECT_PRIORITY, suggestAssignee, isGateTask,
  learnWeights } from "./mailbox-automat.mjs";
export { learnWeights };
import { personForActor } from "./ai-stats.mjs";

export const ENGINEERING_PAGE_ID = "globalni/engineering-system";
export const ENGINEERING_AREAS = [
  { key: "standard", title: "Jednotný standard napříč projekty",
    keywords: ["standard", "rozhraní", "jedna stránka", "design", "vzhled"] },
  { key: "hlavicky", title: "Bezpečnostní hlavičky",
    keywords: ["hlavičk", "security header", "csp", "hsts"] },
  { key: "pwa", title: "PWA",
    keywords: ["pwa", "service worker", "manifest", "offline"] },
  { key: "tisk", title: "Tisk",
    keywords: ["tisk", "print", "pdf"] },
  { key: "dotyk", title: "Dotykové cíle",
    keywords: ["dotyk", "44 px", "tlačítk", "mobil"] },
  { key: "retesty", title: "Automatické retesty po nasazení",
    keywords: ["retest", "nasazen", "health", "smoke", "test"] },
  { key: "smycka", title: "Uzavření smyčky oprav",
    keywords: ["oprav", "blokér", "smyčk", "audit"] },
  { key: "api-schranka", title: "API a schránka",
    keywords: ["api", "schránk", "endpoint", "konektor"] },
  { key: "bezpecnost", title: "Bezpečnostní test",
    keywords: ["bezpečnost", "útočník", "token", "oprávnění"] },
  { key: "prehled", title: "Přehled pro Jiřího",
    keywords: ["přehled", "checklist", "statistik", "fronta"] },
];
const DONE = ["hotovo", "overeno", "uzavreno", "zruseno", "done"];
const norm = (s) => String(s ?? "").normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Opakovaný prefix Lojzy v předmětech (i varianty
// přeřazeno/eskaluje) se v textech ukazuje jen jednou.
export const cleanTaskTitle = (t) => String(t ?? "")
  .replace(/^(?:(?:ZADÁNÍ od Lojzy(?:\s*\(přeřazeno\))?|Lojza eskaluje|Lojza:\s*ČEKÁ brána\s*[—-])\s*:\s*)+/i,
    (m) => /ČEKÁ/.test(m) ? "Lojza: ČEKÁ brána — " : "ZADÁNÍ od Lojzy: ")
  .replace(/^(?:ZADÁNÍ od Lojzy:\s*){2,}/i, "ZADÁNÍ od Lojzy: ");
const hasKw = (text, kws) =>
  kws.some((k) => norm(text).includes(norm(k)));

const STATE_SCORE = { bloker: 60, ceka_na_sofii: 55,
  pracuje: 40, ceka: 35, zadano: 30, doruceno: 30,
  precteno: 30, prijato: 35 };
const STATE_LABEL = { bloker: "blokér — řeší Sofie",
  ceka_na_sofii: "výsledek čeká na Sofii", pracuje: "běží",
  ceka: "čeká", zadano: "volný k převzetí",
  doruceno: "volný k převzetí", precteno: "volný k převzetí",
  prijato: "převzatý" };

// Navržené pořadí otevřených úkolů. Zamčená Jiřího
// priorita (fronta) se nikdy nepřepisuje: zamčené jdou
// první v Jiřího pořadí, učení řadí až zbytek.
export function rankTasks({ threads = [], queue = [],
  weights = {}, now = new Date() } = {}) {
  const items = [];
  for (const q of queue) {
    if (DONE.includes(q.status)) continue;
    items.push({ source: "checklist", id: q.id,
      title: q.title, project: q.project || "",
      state: q.status, stateLabel: q.status,
      locked: Boolean(q.priority_locked),
      position: q.position ?? 0,
      priority: q.priority ?? 100,
      assignee: ["bloker", "ceka_na_sofii"].includes(q.status)
        ? "Sofie" : q.executor || "Sofie",
      assigneeReason: ["bloker", "ceka_na_sofii"].includes(q.status)
        ? "stav čeká na Sofii" : "vykonavatel z checklistu",
      gate: Boolean(q.gate) || isGateTask(q.title),
      createdAt: q.started_at || q.created_at || null,
      lastActivityAt: q.updated_at || q.started_at || null,
      evidence: q.detail || "" });
  }
  for (const t of threads) {
    if (!t.isTask || DONE.includes(t.state)) continue;
    const who = suggestAssignee(t);
    // Přiřazení musí sedět se stavem (nález Kláry 1350):
    // blokér a výsledek čekají na Sofii, běžící drží
    // převzatý, volný úkol patří navrženému vykonavateli
    // (staré převzetí volný úkol nedrží).
    const holder = personForActor(t.takenBy)?.name;
    const byState = ["bloker", "ceka_na_sofii"].includes(t.state)
      ? { name: "Sofie", reason: "stav čeká na Sofii" }
      : ["pracuje", "prijato"].includes(t.state) && holder
        ? { name: holder, reason: "úkol drží převzatý" }
        : who;
    items.push({ source: "schránka", id: t.rootId,
      title: cleanTaskTitle(t.root?.subject),
      project: t.root?.product_id ?? "",
      state: t.state,
      stateLabel: STATE_LABEL[t.state] ?? t.stateLabel ?? t.state,
      locked: false, position: 0, priority: null,
      assignee: byState.name,
      assigneeReason: byState.reason,
      gate: isGateTask(t.root?.subject),
      createdAt: t.root?.created_at ?? null,
      lastActivityAt: t.lastActivityAt ??
        t.root?.created_at ?? null,
      sender: t.root?.sender_actor ?? "",
      evidence: (t.messages || []).some((m) =>
        m.msg_type === "vysledek") ? "doložený výsledek" : "" });
  }
  for (const it of items) {
    const reasons = [];
    let score = 0;
    const projPrio = PROJECT_PRIORITY[it.project] ?? 5;
    score += projPrio * 4;
    reasons.push(`priorita projektu ${projPrio}`);
    if (String(it.sender || "").includes("druha-kolegyne") ||
        String(it.sender || "").includes("klara")) {
      score += 50;
      reasons.push("požadavek Kláry má přednost");
    }
    const st = STATE_SCORE[it.state] ?? 20;
    score += st;
    reasons.push(`stav: ${it.stateLabel}`);
    if (it.createdAt) {
      const ageH = Math.max(0,
        (now - Date.parse(it.createdAt)) / 3_600_000);
      const ageScore = Math.min(20, Math.log10(ageH + 1) * 10);
      score += ageScore;
      if (ageH >= 1) reasons.push(
        `čeká ${Math.round(ageH)} h`);
    }
    // Zastaralé položky nesmí vést frontu (nález 1350:
    // starý blokér 47 h na vrcholu). Bez aktivity přes
    // 24 h položka klesá za čerstvé, dokud se nepohne;
    // nemizí ani se nemaže, jen nevede řazení.
    const idleH = it.lastActivityAt
      ? Math.max(0, (now - Date.parse(it.lastActivityAt)) / 3_600_000)
      : null;
    it.stale = idleH != null && idleH > 24 && !it.locked;
    if (it.stale) {
      score -= 120;
      reasons.push(
        `zastaralé: ${Math.round(idleH)} h bez aktivity, ` +
        "nevede frontu, dokud se nepohne");
    }
    const personKey = Object.keys(weights).find((k) =>
      weights[k].name === it.assignee);
    if (personKey) {
      score += weights[personKey].weight;
      reasons.push(
        `${it.assignee}: úspěšnost ${weights[personKey].successRate} % ` +
        `z historie schránky`);
    }
    if (it.evidence) {
      score += 5;
      reasons.push("má doložený důkaz");
    }
    if (it.gate) reasons.push("brána — drží Sofie");
    if (it.locked) reasons.push(
      "Jiřího zamčená priorita, učení ji nepřepisuje");
    it.score = Math.round(score * 10) / 10;
    it.why = reasons.join(" · ");
  }
  return items.sort((a, b) =>
    Number(b.locked) - Number(a.locked) ||
    (a.locked && b.locked
      ? a.position - b.position || a.priority - b.priority
      : Number(a.stale) - Number(b.stale) ||
        b.score - a.score));
}

// Checklist oblastí ze živých dat: stav, kdo pracuje,
// důkaz, co zbývá, blokér, odkazy na Wiki.
export function engineeringChecklist({ threads = [],
  queue = [], wikiArticles = [], endpoints = {},
  manual = [] } = {}) {
  const ranked = rankTasks({ threads, queue,
    weights: learnWeights(threads) });
  const areas = ENGINEERING_AREAS.map((area) => {
    const matchingThreads = threads.filter((t) => t.isTask &&
      hasKw(t.root?.subject, area.keywords));
    const matchingQueue = queue.filter((q) =>
      hasKw(q.title, area.keywords));
    const open = matchingThreads.filter((t) =>
      !DONE.includes(t.state));
    const done = matchingThreads.filter((t) =>
      DONE.includes(t.state) ||
      (t.messages || []).some((m) =>
        m.msg_type === "vysledek"));
    const blockers = open.filter((t) => t.state === "bloker");
    const workers = [...new Set(open.map((t) =>
      ["bloker", "ceka_na_sofii"].includes(t.state)
        ? "Sofie"
        : ["pracuje", "prijato"].includes(t.state)
          ? personForActor(t.takenBy)?.name ||
            suggestAssignee(t).name
          : suggestAssignee(t).name))];
    const lastDone = done.sort((a, b) =>
      String(b.root?.created_at).localeCompare(
        String(a.root?.created_at)))[0];
    const wiki = wikiArticles.filter((a) =>
      hasKw(`${a.title} ${a.category}`, area.keywords))
      .slice(0, 3).map((a) => ({ title: a.title,
        slug: a.slug, href: "/wiki" }));
    return { key: area.key, title: area.title,
      status: blockers.length ? "blokér"
        : open.length ? "běží / čeká"
        : done.length ? "doloženo" : "bez záznamu ve schránce",
      open: open.length +
        matchingQueue.filter((q) =>
          !DONE.includes(q.status)).length,
      done: done.length,
      workers,
      evidence: lastDone
        ? `zpráva č. ${lastDone.rootId}: ${cleanTaskTitle(lastDone.root?.subject)}`
        : "",
      remains: open.slice(0, 3).map((t) =>
        cleanTaskTitle(t.root?.subject)),
      blocker: blockers.length
        ? `${blockers.length}× blokér ve schránce, řeší Sofie`
        : "",
      wiki };
  });
  return { pageId: ENGINEERING_PAGE_ID, areas,
    ranked: applyManualLayer(ranked, manual).slice(0, 30),
    manualSignals: manual.length,
    weights: learnWeights(threads),
    endpoints,
    rule: "Pořadí navrhuje učící se skóre z historie " +
      "schránky (dokončené úkoly, důkazy, časy, " +
      "úspěšnost Sofie, Kláry a Tomáše, priority " +
      "projektů) a nikdy nepřepíše Jiřího priority ani " +
      "brány Sofie. Ruční pořadí Jiřího a Sofie je " +
      "samostatná vrstva nad učením: algoritmus dál " +
      "počítá navržené pořadí, ruční přesun ho " +
      "nerozbije, po uvolnění se pořadí vrátí " +
      "k navrženému a zásah je pro učení signál, " +
      "ne chyba." };
}

// Ruční vrstva Jiřího a Sofie (Jiří 23:51–23:52):
// samostatná vrstva nad strojovým učením. Algoritmus
// dál počítá navržené pořadí a učí se z výsledků;
// ruční přesun ho nerozbije ani nepřepíše váhy, po
// uvolnění zámku se pořadí vrátí k navrženému. Učení
// bere ruční zásah jako signál, ne jako chybu.
export function ensureEngineeringTables(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS engineering_manual (
    item_key TEXT PRIMARY KEY, position INTEGER,
    locked INTEGER NOT NULL DEFAULT 0,
    assignee TEXT, priority INTEGER, state_override TEXT,
    due_at TEXT, specialization TEXT,
    updated_by TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL)`);
}
export function manualOrder(db) {
  ensureEngineeringTables(db);
  return db.prepare(
    "SELECT * FROM engineering_manual").all().map((r) => ({
      key: r.item_key, position: r.position,
      locked: Boolean(r.locked), assignee: r.assignee,
      priority: r.priority, state: r.state_override,
      dueAt: r.due_at, specialization: r.specialization,
      updatedBy: r.updated_by, updatedAt: r.updated_at }));
}
export function setManualOrder(db, items, actor) {
  ensureEngineeringTables(db);
  const ts = new Date().toISOString();
  let changed = 0;
  for (const it of items || []) {
    if (!it?.key || typeof it.key !== "string") continue;
    db.prepare(`INSERT INTO engineering_manual
      (item_key, position, locked, assignee, priority,
       state_override, due_at, specialization,
       updated_by, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(item_key) DO UPDATE SET
        position=excluded.position, locked=excluded.locked,
        assignee=excluded.assignee,
        priority=excluded.priority,
        state_override=excluded.state_override,
        due_at=excluded.due_at,
        specialization=excluded.specialization,
        updated_by=excluded.updated_by,
        updated_at=excluded.updated_at`).run(
      it.key.slice(0, 120),
      Number.isInteger(it.position) ? it.position : null,
      it.locked ? 1 : 0,
      it.assignee ? String(it.assignee).slice(0, 60) : null,
      Number.isInteger(it.priority) ? it.priority : null,
      it.state ? String(it.state).slice(0, 60) : null,
      it.dueAt ? String(it.dueAt).slice(0, 40) : null,
      it.specialization
        ? String(it.specialization).slice(0, 120) : null,
      actor, ts);
    changed++;
  }
  return changed;
}
export function resetManualOrder(db, keys = null) {
  ensureEngineeringTables(db);
  if (Array.isArray(keys) && keys.length) {
    let n = 0;
    for (const k of keys) {
      n += Number(db.prepare(
        "DELETE FROM engineering_manual WHERE item_key=?",
      ).run(String(k)).changes || 0);
    }
    return n;
  }
  return Number(db.prepare(
    "DELETE FROM engineering_manual").run().changes || 0);
}
// Navržené pořadí zůstává spočítané; ruční vrstva se
// klade nad něj. Každá položka nese obě pořadí.
export function applyManualLayer(ranked, manual) {
  const byKey = new Map((manual || []).map((m) => [m.key, m]));
  const items = ranked.map((r, i) => {
    const key = `${r.source}:${r.id}`;
    const m = byKey.get(key);
    return { ...r, key, suggestedRank: i + 1,
      manualRank: m?.position ?? null,
      manualLocked: Boolean(m?.locked),
      manualBy: m?.updatedBy ?? null,
      manualAt: m?.updatedAt ?? null,
      assignee: m?.assignee || r.assignee,
      priority: m?.priority ?? r.priority,
      stateLabel: m?.state || r.stateLabel,
      dueAt: m?.dueAt ?? null,
      specialization: m?.specialization ?? null,
      why: m
        ? `${r.why} · ručně posunul ${m.updatedBy}, ` +
          `navržené pořadí bylo ${i + 1}`
        : r.why };
  });
  const manualItems = items.filter((r) =>
    r.manualRank != null).sort((a, b) =>
    a.manualRank - b.manualRank);
  const rest = items.filter((r) => r.manualRank == null);
  return [...manualItems, ...rest].map((r, i) =>
    ({ ...r, rank: i + 1 }));
}

// Učení nakrmené hned celou historií (Jiří 23:57):
// schránka, checklist/fronta, Wiki, statistiky AI,
// časy, důkazy, úspěšnost, priority projektů i ruční
// zásahy. Váhy se ukládají zpět do databáze, po
// restartu se nic neztratí. Jen metadata, žádná
// dětská ani osobní data, tajemství nikdy.
export function trainAndStore(db, { threads = [],
  queue = [], wikiTotal = 0, aiRows = [], auditCount = 0,
  manual = [] } = {}) {
  ensureEngineeringTables(db);
  db.exec(`CREATE TABLE IF NOT EXISTS learning_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    weights_json TEXT NOT NULL,
    training_json TEXT NOT NULL,
    updated_at TEXT NOT NULL)`);
  const weights = learnWeights(threads);
  const messages = threads.reduce((n, t) =>
    n + (t.messages?.length || 0), 0);
  const results = threads.filter((t) => t.hasResult ||
    (t.messages || []).some((m) =>
      m.msg_type === "vysledek")).length;
  const learned = Object.values(weights).map((w) =>
    `${w.name}: doloženo ${w.done}, úspěšnost ` +
    `${w.successRate} %` +
    (w.avgHours == null ? ""
      : `, průměrně ${w.avgHours} h do výsledku`) +
    `, váha ${w.weight}`);
  const training = {
    records: { zpravySchranky: messages,
      vlaknaUkolu: threads.filter((t) => t.isTask).length,
      dolozeneVysledky: results,
      polozkyChecklistu: queue.length,
      clankyWiki: wikiTotal,
      statistikyAi: aiRows.reduce((n, r) =>
        n + (r.count || 0), 0),
      zaznamyAuditu: auditCount,
      rucniZasahy: manual.length },
    learned,
    note: "Učení čte přímo z databází Controlu přes " +
      "endpointy a váhy ukládá zpět do databáze " +
      "(learning_state), po restartu se nic neztratí.",
  };
  training.totalRecords = Object.values(training.records)
    .reduce((a, b) => a + (Number(b) || 0), 0);
  db.prepare(`INSERT INTO learning_state
    (id, weights_json, training_json, updated_at)
    VALUES (1, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      weights_json=excluded.weights_json,
      training_json=excluded.training_json,
      updated_at=excluded.updated_at`).run(
    JSON.stringify(weights), JSON.stringify(training),
    new Date().toISOString());
  return { weights, training };
}
export function storedLearning(db) {
  ensureEngineeringTables(db);
  db.exec(`CREATE TABLE IF NOT EXISTS learning_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    weights_json TEXT NOT NULL,
    training_json TEXT NOT NULL,
    updated_at TEXT NOT NULL)`);
  const row = db.prepare(
    "SELECT * FROM learning_state WHERE id = 1").get();
  return row ? { weights: JSON.parse(row.weights_json),
    training: JSON.parse(row.training_json),
    updatedAt: row.updated_at } : null;
}
