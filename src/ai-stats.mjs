// Živá tabulka Statistiky úspěšnosti AI (ZADÁNÍ id 758 + 763, INFO 756/759/761/764)
// Klára, 24. 12. 2026. Zdroj dat: schránka Controlu (zprávy typu VÝSLEDEK =
// důkaz dokončeného úkolu z checklistu). Žádná vymyšlená čísla: počítá se
// jen to, co přijde ze schránky. Nasazení drží Sofie.

// Kolegyně a kolegové (Jiří 25. 12. 2026 11:23): Karel
// a Bára ve statistikách nejsou — nejsou kolegové, sami
// nic nedělají. Nela (nasazení a QA) je plnohodnotná
// kolegyně s doloženými výsledky ze schránky.
export const PEOPLE = [
  { key: "sofie", name: "Sofie", role: "hlavní vývojářka a koordinátorka", actors: ["agent:sofie", "sofie"] },
  { key: "klara", name: "Klára", role: "druhá kolegyně", actors: ["agent:druha-kolegyne-vsechny-projekty-muse", "agent:klara", "klara", "klára"] },
  { key: "tomas", name: "Tomáš", role: "tester zařízení", actors: ["agent:tomas", "tomas", "tomáš", "agent:dobrovolnik-podpora-vsechny-projekty-muse"] },
  { key: "nela", name: "Nela", role: "nasazení a QA", actors: ["agent:nela", "nela", "agent:clen-provoz-vsechny-projekty-muse"] },
];

export const WIKI_SLUG = "tabulka-uspechu-tymu";
export const PAGE_ID = "uvod-statistiky-ai";
// Soutěž o bonbon: úspěšné úkoly z checklistu do 25. 12. 2026 00:59 CET
// (= 24. 12. 2026 23:59 UTC). Začátek okna je nastavitelný; výchozí je
// vyhlášení 24. 12. 2026 23:00 CET (= 22:00 UTC) dle INFO 759/761.
export const CONTEST = { from: "2026-12-24T22:00:00Z", to: "2026-12-24T23:59:00Z", label: "Soutěž o bonbon do 25. 12. 2026 00:59" };

export function personForActor(actor) {
  if (!actor) return null;
  const a = String(actor).toLowerCase();
  return PEOPLE.find((p) => p.actors.includes(a)) || null;
}

function aiIsResult(m) { return m && (m.type === "vysledek" || /^VÝSLEDEK/i.test(m.subject || "")); }
function aiIsTaken(m) { return m && (m.type === "prevzeti" || /^PŘEVZATO/i.test(m.subject || "")); }
function aiIsAssignment(m) { return m && (m.type === "zadani" || /^ZADÁNÍ/i.test(m.subject || "")); }
function aiThreadKey(m) { return String(m.threadRootId || m.threadId || m.parentId || m.id); }
// Jeden úkol jednou (1.22.20, Jiří 27. 12. 2026):
// jednotka statistik je úkol, ne zpráva ani řez.
// Řezy a opakované výsledky pod týmž rodičem/vláknem
// jsou tentýž úkol a počítají se jednou.
export function aiTaskKey(m) {
  const raw = m?.parentTaskId || m?.threadRootId ||
    m?.threadId || m?.parentId || m?.id;
  return "task:" + String(raw).replace(/^(?:msg|ukol):/, "");
}
function aiAvgMinutes(list) {
  if (!list.length) return null;
  return Math.round(list.reduce((a, b) => a + b, 0) / list.length);
}
export function aiFmtDuration(minutes) {
  if (minutes == null) return "zatím bez dat";
  if (minutes < 60) return minutes + " min";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h < 24) return h + " h" + (m ? " " + m + " min" : "");
  const d = Math.floor(h / 24);
  return d + (d === 1 ? " den " : " dny ") + (h % 24) + " h";
}

// messages: metadata ze schránky {id, senderActor, subject, type, createdAt}
// Vrací řádky pro všech 5 osob (i s nulou – nula je poctivý údaj, ne odhad).
// Pravidla dle INFO 765/769/771/773: denní soutěž, týdenní Agent týdne
// s trvalým odznakem, roční vítěz dle odznaků; počítá se jen ověřený
// dokončený úkol z checklistu, jeden úkol jednou (dedupe podle vlákna),
// sdílený úkol doložený ve schránce se počítá oběma spolupracovníkům.
// Den podle Europe/Prague (server může běžet v UTC).
export function pragueDayKey(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague", year: "numeric",
    month: "2-digit", day: "2-digit" }).format(d);
}
function dayKeyAdd(key, days) {
  const d = new Date(key + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function mondayKey(key) {
  const d = new Date(key + "T12:00:00Z");
  return dayKeyAdd(key, -((d.getUTCDay() + 6) % 7));
}
// Vedoucí (Jiří 24. 12. 2026 23:48): vede ten s nejvíc
// doloženými úspěchy celkem, při rovnosti rozhoduje
// dnešek a pak poslední úspěch. Ne soutěžní okno.
export function aiLeader(rows) {
  const sorted = [...rows].sort((a, b) =>
    b.count - a.count || b.todayCount - a.todayCount ||
    Date.parse(b.last?.createdAt || 0) -
      Date.parse(a.last?.createdAt || 0));
  return sorted[0] && sorted[0].count > 0 ? sorted[0] : null;
}
export const AI_LEADER_RULE =
  "Vede ten, kdo má nejvíc doložených úspěchů celkem. " +
  "Při rovnosti rozhoduje počet úspěchů dnes a pak " +
  "poslední doložený úspěch. Odznak získá vítěz " +
  "uzavřeného dne a uzavřeného týdne (nejvíc úspěchů " +
  "v daném období); dnešní den a tento týden se ještě " +
  "nepočítají, dokud neskončí.";
export function aggregate(messages, contest = CONTEST, now = new Date()) {
  // Deterministický přepočet: stejné vstupy = stejný
  // výsledek, dedup drží nejdřívější doložený výsledek.
  const msgs = [...(messages || [])].sort((a, b) =>
    (Date.parse(a.createdAt) || 0) -
      (Date.parse(b.createdAt) || 0) ||
    String(a.id).localeCompare(String(b.id)));
  const rows = PEOPLE.map((p) => ({ ...p, count: 0, contestCount: 0, todayCount: 0, weekCount: 0, badges: 0, last: null,
    taken: 0, completedShare: null, avgTakeMinutes: null,
    avgDoneMinutes: null, streakDays: 0, last7: [] }));
  const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
  let unknown = 0;
  const seen = new Set();
  const todayKey = pragueDayKey(now);
  const weekKey = mondayKey(todayKey);
  const perDay = new Map(); // den -> Map(key -> počet)
  const perWeek = new Map();
  const bump = (map, period, key) => {
    if (!map.has(period)) map.set(period, new Map());
    const m = map.get(period);
    m.set(key, (m.get(key) || 0) + 1);
  };
  // Časy úkolů: zadání -> převzetí -> výsledek podle vlákna.
  const threadStart = new Map();
  const threadTaken = new Map();
  const takenSeen = new Set();
  const takeDurations = new Map();
  const doneDurations = new Map();
  const resultDays = new Map();
  const pushDur = (map, key, minutes) => {
    if (!map.has(key)) map.set(key, []);
    if (Number.isFinite(minutes) && minutes >= 0) {
      map.get(key).push(minutes);
    }
  };
  for (const m of msgs) {
    const tk = aiTaskKey(m);
    const t = Date.parse(m.createdAt);
    if (aiIsAssignment(m) && Number.isFinite(t) &&
        (!threadStart.has(tk) || t < threadStart.get(tk))) {
      threadStart.set(tk, t);
    }
    if (aiIsTaken(m)) {
      const p = personForActor(m.senderActor);
      if (!p) continue;
      const dk = p.key + ":" + tk;
      if (takenSeen.has(dk)) continue;
      takenSeen.add(dk);
      byKey[p.key].taken++;
      if (Number.isFinite(t)) {
        threadTaken.set(dk, t);
        const start = threadStart.get(tk);
        if (start != null) {
          pushDur(takeDurations, p.key, (t - start) / 60000);
        }
      }
    }
  }
  for (const m of msgs) {
    if (!aiIsResult(m) || m.verified === false) continue;
    const authors = [m.senderActor, ...(m.coAuthors || [])];
    for (const actor of authors) {
      const p = personForActor(actor);
      if (!p) { unknown++; continue; }
      // Jeden úkol jednou: řezy i opakované výsledky
      // pod týmž rodičem/vláknem se počítají jednou.
      const dedupeKey = `${p.key}:${aiTaskKey(m)}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      const r = byKey[p.key];
      r.count++;
      const t = Date.parse(m.createdAt);
      if (Number.isFinite(t) && t >= Date.parse(contest.from) && t <= Date.parse(contest.to)) r.contestCount++;
      const dk = pragueDayKey(m.createdAt);
      if (dk) {
        if (dk === todayKey) r.todayCount++;
        if (mondayKey(dk) === weekKey) r.weekCount++;
        bump(perDay, dk, p.key);
        bump(perWeek, mondayKey(dk), p.key);
      }
      if (!r.last || t > Date.parse(r.last.createdAt)) {
        r.last = { id: m.id, subject: String(m.subject || "").replace(/^VÝSLEDEK:?\s*/i, ""), createdAt: m.createdAt,
          parentTaskId: m.parentTaskId ||
            (m.threadRootId ? `msg:${m.threadRootId}` : null) };
      }
      if (dk) {
        if (!resultDays.has(p.key)) resultDays.set(p.key, new Set());
        resultDays.get(p.key).add(dk);
      }
      // Dokončení bez doloženého převzetí: převzetí se
      // dopočte do jmenovatele, ať podíl dokončených
      // nikdy nevychází z jiné jednotky než čitatel
      // (dřív Klára 510/163 a Sofie 23/953).
      if (!takenSeen.has(dedupeKey)) {
        takenSeen.add(dedupeKey);
        byKey[p.key].taken++;
      }
      const takenAt = threadTaken.get(dedupeKey);
      const startAt = threadStart.get(aiTaskKey(m));
      const from = takenAt ?? startAt;
      if (from != null && Number.isFinite(t)) {
        pushDur(doneDurations, p.key, (t - from) / 60000);
      }
    }
    for (const b of m.badges || []) { const p = personForActor(b); if (p) byKey[p.key].badges++; }
  }
  // Odznaky (Jiří 23:48: odznaky 0 u všech neseděly):
  // odznak má zdroj ve schránce — vítěz uzavřeného dne
  // a uzavřeného týdne. Při rovnosti v období odznak
  // nedostane nikdo, dokud není vítěz jasný.
  // Odznak jen za uzavřený den a uzavřený týden
  // (Europe/Prague), nikdy za probíhající období
  // (Jiří 25. 12. 2026 11:25). Remíza v období se
  // rozhodne podle pravidel pořadí: nejvíc úspěchů,
  // při rovnosti poslední doložený úspěch v období.
  const lastInPeriod = new Map();
  for (const m of msgs) {
    if (!aiIsResult(m) || m.verified === false) continue;
    const dk = pragueDayKey(m.createdAt);
    if (!dk) continue;
    for (const actor of [m.senderActor, ...(m.coAuthors || [])]) {
      const person = personForActor(actor);
      if (!person) continue;
      for (const period of [dk, mondayKey(dk)]) {
        const key = period + ":" + person.key;
        const t = Date.parse(m.createdAt);
        if (Number.isFinite(t) &&
            t > (lastInPeriod.get(key) || 0)) {
          lastInPeriod.set(key, t);
        }
      }
    }
  }
  const award = (map, currentPeriod) => {
    for (const [period, counts] of map) {
      if (period >= currentPeriod) continue;
      const sorted = [...counts.entries()].sort((a, b) =>
        b[1] - a[1] ||
        (lastInPeriod.get(period + ":" + b[0]) || 0) -
          (lastInPeriod.get(period + ":" + a[0]) || 0));
      if (sorted[0] && sorted[0][1] > 0) {
        byKey[sorted[0][0]].badges++;
      }
    }
  };
  award(perDay, todayKey);
  award(perWeek, weekKey);
  for (const r of rows) {
    r.completedShare = r.taken > 0
      ? Math.min(100, Math.round((r.count / r.taken) * 100)) : null;
    r.avgTakeMinutes = aiAvgMinutes(takeDurations.get(r.key) || []);
    r.avgDoneMinutes = aiAvgMinutes(doneDurations.get(r.key) || []);
    const days = resultDays.get(r.key) || new Set();
    let streak = 0;
    let cursor = days.has(todayKey) ? todayKey
      : dayKeyAdd(todayKey, -1);
    while (days.has(cursor)) {
      streak++;
      cursor = dayKeyAdd(cursor, -1);
    }
    r.streakDays = streak;
    r.last7 = Array.from({ length: 7 }, (_, i) => {
      const day = dayKeyAdd(todayKey, i - 6);
      return { day, count: perDay.get(day)?.get(r.key) || 0 };
    });
  }
  const leader = aiLeader(rows);
  const sortedRows = [...rows].sort((a, b) =>
    b.count - a.count || b.todayCount - a.todayCount ||
    Date.parse(b.last?.createdAt || 0) -
      Date.parse(a.last?.createdAt || 0));
  const contestSorted = [...rows].sort((a, b) =>
    b.contestCount - a.contestCount ||
    Date.parse(b.last?.createdAt || 0) -
      Date.parse(a.last?.createdAt || 0));
  // Bonbon po termínu (27. 12. 2026): soutěž skončila
  // 25. 12. 00:59, aktivní odznak ani „vede“ se dál
  // neukazuje; vítěz zůstává jen jako historický údaj.
  const contestEnded = now.getTime() > Date.parse(contest.to);
  const contestWinner = contestSorted[0]?.contestCount > 0
    ? contestSorted[0] : null;
  return { rows: sortedRows, unknown,
    contestLeaderKey: !contestEnded && contestWinner
      ? contestWinner.key : null,
    contestWinnerKey: contestEnded && contestWinner
      ? contestWinner.key : null,
    contestWinnerName: contestEnded && contestWinner
      ? contestWinner.name : null,
    contestWinnerCount: contestEnded && contestWinner
      ? contestWinner.contestCount : 0,
    contestEnded,
    contestLabel: contest.label,
    leaderKey: leader ? leader.key : null,
    leaderRule: AI_LEADER_RULE,
    source: "registr úkolů Controlu (HOTOVO s důkazem)" };
}

// Statistiky z registru (1.21.1, audit 26. 12. 2026:
// Sofie 629 při frontě 266/200 HOTOVO neseděla):
// počítá se jen HOTOVO se skutečným důkazem, datem
// dokončení a známým řešitelem, jeden úkol jednou
// i napříč schránkou a checklistem. Vymyšlený důkaz
// („uzavřeno ve vlákně“, „checklist“), chybějící datum
// (dřív se dosadil čas synchronizace, proto „dnes 616“)
// a řešitel dosazený z přiřazení se nepočítají.
// Převzaté jen s doloženým převzetím (taken_at).
const FABRICATED_EVIDENCE = new Set(["checklist",
  "doložený výsledek", "hotovo", "uzavřeno"]);
export function realEvidence(t) {
  const ev = String(t?.evidence || "").trim();
  if (!ev || FABRICATED_EVIDENCE.has(ev.toLowerCase())) {
    return null;
  }
  if (/^uzavřeno ve vlákně/i.test(ev)) return null;
  return ev;
}
function registryTitleKey(t) {
  const raw = String(t.title_norm || t.title || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/\s+/g, " ").trim()
    .replace(/^(?:zadani|vysledek|prevzeti|bloker|info)\s*[:—–-]?\s*/, "")
    .replace(/^(?:id\s*)?\d{1,9}\s*[:—–-]?\s*/, "")
    .replace(/[.!?]+$/, "").trim();
  return raw;
}
export function aggregateRegistry(tasks, contest = CONTEST,
    now = new Date(), resultMessages = [], claimEvents = []) {
  // 1.22.20 (Jiří 27. 12. 2026 19:18): započteno 1005
  // při HOTOVO 844 nesedělo — výsledky ze schránky se
  // přičítaly jako další jednotky nad registr a řezy
  // téhož úkolu se počítaly zvlášť. Jednotka je jeden
  // registrní úkol HOTOVO s důkazem, jednou; výsledek
  // ze schránky je důkaz úkolu, ne další úkol. Proto
  // vždy započteno <= HOTOVO a součet řádků = započteno.
  const audit = { registryTotal: 0, hotovo: 0, counted: 0,
    excludedArchiv: 0, excludedNoEvidence: 0,
    excludedNoDate: 0, excludedNoSolver: 0,
    excludedDuplicate: 0, resultMessages: 0,
    resultMessagesCounted: 0, resultMessagesAttached: 0,
    resultMessagesIgnored: 0, slicesWithParent: 0,
    claimEvents: 0, claimEventsIgnored: 0 };
  const live = [];
  for (const t of tasks || []) {
    if (!t) continue;
    audit.registryTotal++;
    if (t.state === "ARCHIV" || t.duplicate_of) {
      audit.excludedArchiv++;
      continue;
    }
    live.push(t);
  }
  const resultIdsOf = (t) => {
    const ids = new Set();
    const m = String(t.evidence || "").match(
      /výsledek zpráva č\.\s*(\d+)/i);
    if (m) ids.add(Number(m[1]));
    try {
      for (const id of JSON.parse(t.result_message_ids || "[]")) {
        if (Number.isInteger(Number(id))) ids.add(Number(id));
      }
    } catch { /* neplatná evidence se nedosazuje */ }
    return ids;
  };
  // Kanonická identita úkolu napříč schránkou,
  // checklistem, zámky a výsledky.
  const identityKeys = (t) => {
    const titleKey = registryTitleKey(t);
    return [titleKey ? "title:" + titleKey : null,
      t.root_message_id ? "root:" + t.root_message_id : null,
      t.checklist_id ? "checklist:" + t.checklist_id : null,
      ...[...resultIdsOf(t)].map((id) => "ev:" + id),
      "id:" + String(t.id)].filter(Boolean);
  };
  const byIdentity = new Map();
  for (const t of live) {
    for (const k of identityKeys(t)) {
      if (!byIdentity.has(k)) byIdentity.set(k, t);
    }
  }
  const canonicalOf = (t) =>
    identityKeys(t).map((k) => byIdentity.get(k))
      .find(Boolean) || t;
  // Započtené: jen HOTOVO + skutečný důkaz + datum +
  // známý řešitel, dedup podle identity, drží se
  // nejdřívější doložené dokončení.
  const countedByKey = new Map();
  const hotovoSorted = live.filter((t) => t.state === "HOTOVO")
    .sort((a, b) =>
      (Date.parse(a.completed_at) || Infinity) -
        (Date.parse(b.completed_at) || Infinity) ||
      String(a.id).localeCompare(String(b.id)));
  for (const t of hotovoSorted) {
    audit.hotovo++;
    if (!realEvidence(t)) {
      audit.excludedNoEvidence++;
      continue;
    }
    if (!t.completed_at ||
        !Number.isFinite(Date.parse(t.completed_at))) {
      audit.excludedNoDate++;
      continue;
    }
    if (!personForActor(t.completed_by)) {
      audit.excludedNoSolver++;
      continue;
    }
    const keys = identityKeys(t);
    if (keys.some((k) => countedByKey.has(k))) {
      audit.excludedDuplicate++;
      continue;
    }
    for (const k of keys) countedByKey.set(k, t);
  }
  const counted = [...new Set(countedByKey.values())];
  audit.counted = counted.length;
  // Převzaté ve stejné jednotce jako dokončené:
  // distinct registrní úkol na osobu. Zámek (claim)
  // se počítá jen, když míří na živý registrní úkol;
  // volné zámky mimo registr (Sofie 953) jmenovatele
  // nenafukují. Dokončený úkol převzetí implikuje.
  const taken = new Map(); // personKey:taskId -> event
  const addTaken = (actor, task, at) => {
    const person = personForActor(actor);
    if (!person || !task) return;
    // HOTOVO vyřazené pro chybějící důkaz/datum/řešitele
    // není prokázané nedokončení: do jmenovatele
    // podílu dokončených nepatří, je v auditu backfillu.
    if (task.state === "HOTOVO" && !counted.includes(task)) {
      return;
    }
    const canon = canonicalOf(task);
    const key = person.key + ":" + String(canon.id);
    const prev = taken.get(key);
    if (prev && (!at ||
        Date.parse(prev.createdAt) <= Date.parse(at))) return;
    taken.set(key, { id: canon.root_message_id || canon.id,
      senderActor: actor,
      subject: "PŘEVZATO " + (canon.title || ""),
      type: "prevzeti", threadId: canon.id,
      createdAt: at || canon.taken_at ||
        canon.completed_at || canon.created_at });
  };
  for (const t of live) {
    if (t.taken_at &&
        Number.isFinite(Date.parse(t.taken_at))) {
      addTaken(t.assignee || t.completed_by, t, t.taken_at);
    }
  }
  for (const c of claimEvents || []) {
    const raw = String(c.taskKey || "");
    const rootId = raw.replace(/^(?:msg|ukol):/, "");
    const task = byIdentity.get("id:" + raw) ||
      byIdentity.get("root:" + rootId) ||
      byIdentity.get("checklist:" + raw) ||
      byIdentity.get("checklist:" + rootId) || null;
    if (!task || !personForActor(c.actor)) {
      audit.claimEventsIgnored++;
      continue;
    }
    audit.claimEvents++;
    addTaken(c.actor, task, c.createdAt);
  }
  for (const t of counted) {
    addTaken(t.completed_by, t,
      t.taken_at || t.completed_at);
  }
  const events = [];
  for (const e of taken.values()) {
    const task = byIdentity.get("id:" + String(e.threadId));
    if (task?.created_at &&
        Number.isFinite(Date.parse(task.created_at)) &&
        Date.parse(task.created_at) <=
          Date.parse(e.createdAt)) {
      events.push({ id: e.id, senderActor: e.senderActor,
        subject: "ZADÁNÍ " + (task.title || ""),
        type: "zadani", threadId: task.id,
        createdAt: task.created_at });
    }
    events.push(e);
  }
  const countedResultIds = new Set();
  for (const t of counted) {
    for (const id of resultIdsOf(t)) countedResultIds.add(id);
    const evId = [...resultIdsOf(t)][0];
    events.push({ id: evId || t.root_message_id || t.id,
      senderActor: t.completed_by,
      subject: "VÝSLEDEK " + (t.title || ""),
      type: "vysledek", threadId: canonicalOf(t).id,
      createdAt: t.completed_at });
  }
  // Výsledky ze schránky: jen audit důkazu. Samostatně
  // se nezapočítá žádný — ani řez pod běžícím rodičem,
  // ani výsledek úkolu, který v registru není HOTOVO.
  const seenResult = new Set();
  for (const m of resultMessages || []) {
    if (!m || m.type !== "vysledek") continue;
    audit.resultMessages++;
    const id = Number(m.id);
    if (Number.isInteger(id) && !seenResult.has(id) &&
        countedResultIds.has(id)) {
      audit.resultMessagesAttached++;
    } else {
      audit.resultMessagesIgnored++;
      if (m.parentTaskId || m.threadRootId) {
        audit.slicesWithParent++;
      }
    }
    if (Number.isInteger(id)) seenResult.add(id);
  }
  audit.backfillCandidatesNoEvidence =
    audit.excludedNoEvidence;
  audit.backfillPolicy = "audit-only; bez platné " +
    "evidence se historické HOTOVO nezapočítává";
  audit.definition = "motor-stats-v3: jednotka=jeden " +
    "registrní úkol HOTOVO s evidencí+datem+řešitelem, " +
    "jednou napříč schránkou/checklistem/zámky/výsledky; " +
    "výsledková zpráva je důkaz, ne další jednotka; " +
    "převzaté=distinct registrní úkol na osobu, zámek " +
    "jen namapovaný na registr, HOTOVO bez důkazu mimo "
    "jmenovatel; započteno<=HOTOVO";
  audit.sourceOfTruth = "registr úkolů Controlu; " +
    "checklist je jen projekce registru";
  // registryTotal = všechny záznamy včetně ARCHIV
  // duplicit; kanonický počet úkolů je bez nich,
  // stejně jako canonicalTaskCounts.total jinde.
  audit.recordsTotal = audit.registryTotal;
  audit.archivDuplicit = audit.excludedArchiv;
  audit.canonicalTotal =
    audit.registryTotal - audit.excludedArchiv;
  const stats = aggregate(events, contest, now);
  audit.rowsSum = stats.rows.reduce((a, r) => a + r.count, 0);
  audit.takenTotal = stats.rows.reduce((a, r) => a + r.taken, 0);
  audit.countedLeHotovo = audit.counted <= audit.hotovo &&
    audit.rowsSum === audit.counted;
  stats.source = "registr úkolů (jednotka = jeden úkol " +
    "HOTOVO s důkazem, jednou; výsledky ze schránky " +
    "jsou důkaz, ne další úkoly; HOTOVO bez důkazu " +
    "se nepočítá)";
  stats.audit = audit;
  return stats;
}

function aiEsc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
export function aiFmtTime(iso) { return new Intl.DateTimeFormat("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)); }

export function renderCard(stats, wikiHref = `/wiki/${WIKI_SLUG}`) {
  const lead = stats.rows.find((r) => r.key === stats.leaderKey);
  return `<a class="ai-stats-card" href="#statistiky-ai" aria-label="Statistiky úspěšnosti AI – otevřít živou tabulku">
  <span class="ai-stats-card__title">Statistiky úspěšnosti AI</span>
  <span class="ai-stats-card__sub">${lead ? `Vede ${aiEsc(lead.name)} (${lead.count}) · ` : ""}živě z registru úkolů</span>
  <span class="ai-stats-card__names">${stats.rows.map((r) => `${aiEsc(r.name)} ${r.count}`).join(" · ")}</span></a>`;
}

export function renderTable(stats, { wikiHref = `/wiki/${WIKI_SLUG}`, updatedAt = new Date() } = {}) {
  const body = stats.rows.map((r) => {
    const max7 = Math.max(1, ...(r.last7 || []).map((d) => d.count));
    const graph = (r.last7 || []).map((d) =>
      `<span class="ai-bar" title="${aiEsc(d.day)}: ${d.count}"><i style="height:${Math.max(8, Math.round((d.count / max7) * 100))}%"></i><small>${d.count}</small></span>`).join("");
    return `<tr${r.key === stats.leaderKey ? ' class="is-leader"' : ""}>
    <td><strong>${aiEsc(r.name)}</strong>${r.key === stats.leaderKey ? ' <span class="badge">vede</span>' : ""}<br><small>${aiEsc(r.role)}</small></td>
    <td class="num" data-label="Doložených úspěchů celkem">${r.count}</td>
    <td class="num" data-label="Dnes">${r.todayCount}</td>
    <td class="num" data-label="Tento týden">${r.weekCount}</td>
    <td class="num" data-label="Odznaky">${r.badges}</td>
    <td class="num" data-label="${stats.contestEnded ? "Bonbon (skončeno)" : "Bonbon"}">${r.contestCount || 0}${stats.contestLeaderKey === r.key && r.contestCount ? ' <span class="badge">🍬 bonbon</span>' : ""}</td>
    <td data-label="Převzaté a dokončené">${r.taken} převzatých${r.completedShare == null ? "" : `, dokončeno ${r.completedShare} %`}<br><small>převzetí průměrně ${aiEsc(aiFmtDuration(r.avgTakeMinutes))}, dokončení ${aiEsc(aiFmtDuration(r.avgDoneMinutes))}</small></td>
    <td data-label="Dní v řadě">${r.streakDays ? r.streakDays + (r.streakDays === 1 ? " den" : " dny") + " v řadě" : "—"}<div class="ai-graph" aria-label="Posledních 7 dní">${graph}</div></td>
    <td data-label="Poslední úspěch">${r.last ? `${aiEsc(r.last.subject)}<br><small>${aiFmtTime(r.last.createdAt)} · <a href="#lide/schranka">důkaz: zpráva č. ${aiEsc(r.last.id)} ve schránce</a></small>` : "<small>zatím bez doloženého výsledku</small>"}</td></tr>`;
  }).join("");
  return `<section id="statistiky-ai" class="ai-stats" aria-label="Statistiky úspěšnosti AI">
  <h2>Statistiky úspěšnosti AI</h2>
  <p class="ai-stats__src">Zdroj dat: ${aiEsc(stats.source)}. Počítají se jen úkoly HOTOVO s doloženým výsledkem, datem dokončení a řešitelem (Sofie, Klára, Tomáš, Nela); archiv, duplicity napříč schránkou a checklistem, HOTOVO bez důkazu, bez data nebo bez řešitele se nepočítají.${stats.audit ? ` Audit registru: ${stats.audit.registryTotal} záznamů, HOTOVO ${stats.audit.hotovo}, započteno ${stats.audit.counted}, vyřazeno bez důkazu ${stats.audit.excludedNoEvidence}, bez data ${stats.audit.excludedNoDate}, bez řešitele ${stats.audit.excludedNoSolver}, duplicit ${stats.audit.excludedDuplicate}, archiv ${stats.audit.excludedArchiv}, výsledkových zpráv ${stats.audit.resultMessages || 0} (samostatně započteno 0, jsou důkaz úkolů).` : ""} ${stats.contestEnded ? `Bonbon: soutěž skončila (${aiEsc(stats.contestLabel || "soutěž o bonbon")})${stats.contestWinnerName ? `, historický vítěz ${aiEsc(stats.contestWinnerName)} (${stats.contestWinnerCount})` : ""}; aktivní odznak se dál neuděluje.` : `Bonbon: ${aiEsc(stats.contestLabel || "soutěž o bonbon")}.`}
  ${aiEsc(stats.leaderRule || "")} Aktualizováno ${aiFmtTime(updatedAt.toISOString())}.</p>
  <div class="ai-stats__scroll"><table><thead><tr><th>Kdo</th><th>Celkem</th><th>Dnes</th><th>Tento týden</th><th>Odznaky</th><th>${stats.contestEnded ? "Bonbon (skončeno)" : "Bonbon"}</th><th>Převzaté a dokončené</th><th>Dní v řadě a 7 dní</th><th>Poslední úspěch</th></tr></thead>
  <tbody>${body}</tbody></table></div>
  <p><a href="${aiEsc(wikiHref)}">Detail: Tabulka úspěchů týmu Synthesis (Wiki)</a></p>
  <footer class="page-id">${PAGE_ID}</footer></section>`;
}

// Živé načítání: hned při načtení + pravidelně bez obnovení stránky.
// fetchMessages: async () => metadata zpráv ze schránky (serverová strana
// Controlu vidí celou schránku; klient volá její endpoint).
export function startLive({ fetchMessages, mount, intervalMs = 30000, contest = CONTEST }) {
  let stopped = false;
  const tick = async () => {
    try {
      const stats = aggregate(await fetchMessages(), contest);
      if (!stopped) mount.innerHTML = renderTable(stats);
    } catch {
      if (!stopped && !mount.innerHTML) mount.innerHTML = `<section class="ai-stats"><h2>Statistiky úspěšnosti AI</h2><p>Data se právě nepodařilo načíst ze schránky, zkusím to znovu.</p><footer class="page-id">${PAGE_ID}</footer></section>`;
    }
  };
  tick();
  const timer = setInterval(tick, intervalMs);
  return () => { stopped = true; clearInterval(timer); };
}
export const fmtTime = aiFmtTime;

export const AI_STATS_CSS = '/* Pastelové bento jako SiD, mobil 390 px bez přetečení. */\n.ai-stats-card{display:block;min-height:44px;padding:16px;border-radius:20px;background:#eef4ff;color:#1c2b3a;text-decoration:none;box-shadow:0 2px 10px rgba(60,90,140,.12)}\n.ai-stats-card__title{display:block;font-size:1.1rem;font-weight:700}\n.ai-stats-card__sub{display:block;color:#4a6076;margin:4px 0}\n.ai-stats-card__names{display:block;font-size:.95rem}\n.ai-stats{background:#fdf7ee;border-radius:20px;padding:16px;color:#26313d;max-width:100%;box-sizing:border-box}\n.ai-stats h2{margin:0 0 8px}\n.ai-stats__src{color:#5a6a78;font-size:.92rem}\n.ai-stats__scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%}\n.ai-stats table{border-collapse:collapse;width:100%;min-width:600px;background:#fff;border-radius:14px;overflow:hidden}\n.ai-stats th,.ai-stats td{padding:10px;text-align:left;vertical-align:top;border-bottom:1px solid #eef1f4;overflow-wrap:anywhere}\n.ai-stats .num{text-align:center;font-size:1.15rem;font-weight:700}\n.ai-stats tr.is-leader{background:#e9f7ee}\n.ai-stats .badge{background:#bfe8cc;border-radius:999px;padding:2px 8px;font-size:.8rem}\n.ai-stats a{min-height:44px;display:inline-flex;align-items:center}.ai-graph{display:flex;min-width:120px;max-width:100%;gap:4px;align-items:flex-end;height:52px;margin-top:6px}.ai-bar{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}.ai-bar i{display:block;width:100%;min-height:4px;background:linear-gradient(180deg,#00a6c8,#064bb5);border-radius:4px 4px 0 0}.ai-bar small{font-size:.72rem;color:#5a6a78}\n.page-id{margin-top:14px;font-size:.72rem;color:#9aa7b1;letter-spacing:.04em}\n@media (max-width:560px){.ai-stats{padding:12px}.ai-stats table{min-width:0}.ai-stats thead{display:none}.ai-stats tr{display:block;border-bottom:2px solid #eef1f4;padding:8px 0}.ai-stats td{display:flex;justify-content:space-between;gap:12px;min-width:0;overflow-wrap:anywhere;border-bottom:0;padding:6px 10px;text-align:right}.ai-stats td:first-child{display:block;text-align:left}.ai-stats td[data-label]::before{content:attr(data-label);font-weight:600;color:#5a6a78;text-align:left;flex:0 0 40%}.ai-stats td>*{min-width:0}.ai-stats .num{font-size:1.05rem}}\n';
export const AI_STATS_CLIENT_JS =
  "var AI_PEOPLE = " + JSON.stringify(PEOPLE) + ";\n" +
  "var AI_CONTEST = " + JSON.stringify(CONTEST) + ";\n" +
  "var AI_WIKI_SLUG = " + JSON.stringify(WIKI_SLUG) + ";\n" +
  "var AI_PAGE_ID = " + JSON.stringify(PAGE_ID) + ";\n" +
  [aiEsc, aiFmtTime, aiFmtDuration].map((f) => f.toString()).join("\n") + "\n" +
  // renderTable klienta bere hotová data ze serveru
  // (server počítá z celé schránky), jen je vykreslí.
  renderTable.toString()
    .replaceAll("CONTEST", "AI_CONTEST")
    .replaceAll("PAGE_ID", "AI_PAGE_ID")
    .replaceAll("WIKI_SLUG", "AI_WIKI_SLUG");
