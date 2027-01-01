/** Automatický systém práce se schránkou (Jiří
 * 24. 12. 2026 23:15): správný stavový automat, přiřazení
 * volných úkolů podle priorit a specializace, připomínky
 * a eskalace. Automat nikdy sám nenasazuje, nepublikuje,
 * nemaže ani nepracuje s tajemstvími — brány drží Sofie.
 * Čistá logika nad odvozenými vlákny, testovatelná. */
import { personForActor } from "./ai-stats.mjs";

// Priority projektů (Jiří 23. 12. 2026, vyšší = dřív).
export const PROJECT_PRIORITY = {
  KACA: 12, VYZIVNE: 12, CONTROL: 11, SID: 11, VPS: 11,
  ZABEZPECENI: 11, AGENTI: 10, TATA_MA_PRAVO: 10,
  BEZPECNE_SE_SAMEM: 4, MATEMATIKA_SE_SAMEM: 5,
  PIKTOS: 6, RODINNY_KALENDAR: 8, SAMOVY_MINIHY: 4,
  CTENI_SE_SAMEM: 5, PRVNI_POMOC_SE_SAMEM: 2,
  SYNTHESIS_KOLEBKA: 1, SAMUV_SVET_KOLEM_NAS: 4,
};
// Brany otevrene (Jiri 29. 12. 2026): nasazeni a
// publikovani branou nejsou; zavira se jen konkretni
// operace pri problemu.
const GATE_RE = /tajemstv|maz[aá]n[ií] dat|smazat data|pen[ií]ze|platb|zmena rol[ií]|zmena opravnen[ií]|citliv[yý] prep[ií]nac|bezpecnostn[ií] nalez/i;
const TEST_RE = /test|zařízen|zarizeni|mobil|tablet|android|pwa|apk|screenshot/i;
const KLARA_RE = /obsah|notion|kód|kod|kontrol|dokument|checklist|wiki|článek|clanek|text/i;

export function isGateTask(text) {
  return GATE_RE.test(String(text ?? ""));
}
// Komu automat úkol navrhne. Brány vždy Sofie; testování
// zařízení Tomáš (Klára mu smí posílat příkazy); obsah,
// Notion a kód Klára; zbytek Klára jako druhá kolegyně.
export function suggestAssignee(thread) {
  const text = `${thread.root?.subject ?? ""} ${
    thread.root?.product_id ?? ""}`;
  if (isGateTask(text)) {
    return { name: "Sofie", reason:
      "zavřeno jen pro tuto operaci při konkrétním problému — rozhoduje Sofie, ostatní běží dál" };
  }
  if (TEST_RE.test(text)) {
    return { name: "Tomáš", reason:
      "testování zařízení; Klára mu smí poslat příkaz" };
  }
  if (KLARA_RE.test(text)) {
    return { name: "Klára", reason:
      "obsah, Notion a kód jsou Klářina specializace" };
  }
  return { name: "Klára", reason:
    "druhá kolegyně, běžná projektová práce" };
}
// Jeden učící se systém napříč Controlu (Jiří 24. 12.
// 2026 23:50–23:51): řazení checklistu, pořadí úkolů ve
// schránce i rozdělování Sofie/Klára/Tomáš. Učí se
// z dokončených úkolů, důkazů, časů a úspěšnosti
// z historie schránky. Vysvětlitelné lidsky česky;
// Jiřího priority a brány Sofie nikdy nepřepíše,
// Klářiny požadavky mají přednost, sdílený úkol pro
// dva je možný, zámky proti duplicitě zůstávají.
// Žádná dětská ani osobní data, jen metadata schránky.
const DONE_STATES = ["hotovo", "overeno", "uzavreno", "zruseno"];
export function learnWeights(threads) {
  const per = {};
  for (const t of threads || []) {
    if (!t.isTask) continue;
    const result = (t.messages || []).find((m) =>
      m.msg_type === "vysledek" ||
      /^VÝSLEDEK/i.test(m.subject || ""));
    const person = personForActor(
      result?.sender_actor || t.takenBy);
    if (!person) continue;
    per[person.key] ??= { name: person.name, done: 0,
      open: 0, hours: [] };
    if (result || DONE_STATES.includes(t.state)) {
      per[person.key].done++;
      if (result && t.root?.created_at) {
        const h = (Date.parse(result.created_at) -
          Date.parse(t.root.created_at)) / 3_600_000;
        if (Number.isFinite(h) && h >= 0 && h < 24 * 30) {
          per[person.key].hours.push(h);
        }
      }
    } else per[person.key].open++;
  }
  const weights = {};
  for (const [key, v] of Object.entries(per)) {
    const total = v.done + v.open;
    const success = total ? v.done / total : 0;
    const avgHours = v.hours.length
      ? v.hours.reduce((a, b) => a + b, 0) / v.hours.length
      : null;
    const speed = avgHours == null ? 0
      : Math.max(0, 2 - Math.log10(avgHours + 1));
    weights[key] = { name: v.name, done: v.done,
      open: v.open, successRate: Math.round(success * 100),
      avgHours: avgHours == null ? null
        : Math.round(avgHours * 10) / 10,
      weight: Math.round((success * 8 + speed) * 10) / 10 };
  }
  return weights;
}
// Skóre úkolu s vysvětlením. Klářin požadavek má
// přednost (Jiří 19:34), brána patří Sofii.
export function taskScore(thread, weights, nowIso) {
  const reasons = [];
  let score = 0;
  const prio = PROJECT_PRIORITY[thread.root?.product_id] ?? 5;
  score += prio * 4;
  reasons.push(`priorita projektu ${prio}`);
  const sender = String(thread.root?.sender_actor ?? "");
  if (sender.includes("druha-kolegyne") ||
      sender.includes("klara")) {
    score += 50;
    reasons.push("požadavek Kláry má přednost");
  }
  const waitMin = Math.max(0,
    minutesBetween(thread.root?.created_at, nowIso));
  score += Math.min(20, Math.log10(waitMin / 60 + 1) * 10);
  if (waitMin >= 60) reasons.push(
    `čeká ${Math.round(waitMin / 60)} h`);
  const who = suggestAssignee(thread);
  const key = Object.keys(weights).find((k) =>
    weights[k].name === who.name);
  if (key) {
    score += weights[key].weight;
    reasons.push(`${who.name}: úspěšnost ` +
      `${weights[key].successRate} % z historie schránky`);
  }
  reasons.push(who.reason);
  return { score: Math.round(score * 10) / 10,
    why: reasons.join(" · "), assignee: who };
}
function minutesBetween(a, b) {
  const d = (new Date(b) - new Date(a)) / 60000;
  return Number.isFinite(d) ? d : 0;
}
// Plán automatu: přiřazení volných, připomínky, eskalace.
// claims: Map taskKey -> {free, holderName, heartbeatAt}.
export function planAutomat(threads, claims, nowIso) {
  const weights = learnWeights(threads);
  const assignments = [];
  const reminders = [];
  const escalations = [];
  const free = threads.filter((t) => {
    if (!t.isTask || !t.freeCandidate) return false;
    const c = claims.get(`msg:${t.rootId}`);
    return !c || c.free;
  }).sort((a, b) =>
    taskScore(b, weights, nowIso).score -
      taskScore(a, weights, nowIso).score ||
    String(a.root?.created_at).localeCompare(
      String(b.root?.created_at)));
  for (const t of free) {
    const who = suggestAssignee(t);
    const scored = taskScore(t, weights, nowIso);
    const waitH = minutesBetween(t.root?.created_at, nowIso) / 60;
    assignments.push({
      rootId: t.rootId, title: t.root?.subject ?? "",
      assignee: who.name, reason: who.reason,
      score: scored.score, why: scored.why,
      shared: waitH >= 24 && who.name !== "Sofie"
        ? "může se podělit dva lidé, zámek drží oba"
        : null,
      gate: who.name === "Sofie",
      waitingMinutes: Math.round(minutesBetween(
        t.root?.created_at, nowIso)),
      message: `Volný úkol „${t.root?.subject ?? ""}“ ` +
        `patří: ${who.name} (${who.reason}). ` +
        `Převzetí zámkem proti duplicitě.`,
    });
    const wait = minutesBetween(t.root?.created_at, nowIso);
    if (wait >= 30) {
      reminders.push({ rootId: t.rootId, kind: "neprevzaty",
        message: `Úkol „${t.root?.subject ?? ""}“ čeká ` +
          `na převzetí už ${Math.round(wait)} minut, ` +
          `patří: ${who.name}.` });
    }
  }
  for (const t of threads) {
    if (!t.isTask || !t.open) continue;
    const idle = minutesBetween(t.lastActivityAt, nowIso);
    if (t.state === "bloker") {
      escalations.push({ rootId: t.rootId, kind: "bloker",
        to: "Sofie",
        message: `Blokér u úkolu „${t.root?.subject ?? ""}“ ` +
          `— řeší Sofie, Klára mezitím dělá jinou práci.` });
    } else if (t.state === "ceka_na_sofii" && idle >= 30) {
      escalations.push({ rootId: t.rootId,
        kind: "vysledek-ceka", to: "Sofie",
        message: `Výsledek úkolu „${t.root?.subject ?? ""}“ ` +
          `čeká na Sofii už ${Math.round(idle)} minut ` +
          `(ověření, sloučení, brána).` });
    } else if (["pracuje", "prijato"].includes(t.state) &&
        idle >= 60) {
      reminders.push({ rootId: t.rootId, kind: "bez-aktivity",
        message: `Úkol „${t.root?.subject ?? ""}“ běží, ` +
          `ale ${Math.round(idle)} minut bez aktivity — ` +
          `heartbeat, nebo uvolnění zámku po neaktivitě.` });
    }
  }
  return { assignments, reminders, escalations, weights,
    rules: [
      "Stavy: nový → převzatý → běží → čeká na Sofii → " +
        "hotový; blokér kdykoli. Stav sedí s časovou osou.",
      "Převzetí jen zámkem proti duplicitě, heartbeat " +
        "drží zámek, po neaktivitě se úkol vrací do fronty.",
      "Výsledek jen s důkazem; tabulka úspěšnosti se " +
        "počítá ze schránky, bez podvádění.",
      "Brány jsou výchozí otevřené: hotové a ověřené " +
        "jde samo přes Publisher a automatický nasazovač " +
        "na VPS; zavře se jen konkrétní operace při " +
        "problému (testy/health, záloha/cesta zpět, " +
        "bezpečnost, tajemství, mazání, peníze, " +
        "role/oprávnění, citlivý přepínač).",
      "Klára smí Tomášovi posílat příkazy k testování.",
      "Pořadí navrhuje učící se skóre z historie " +
        "schránky; Jiřího priority a brány Sofie nikdy " +
        "nepřepíše, Klářiny požadavky mají přednost, " +
        "o úkol se můžou podělit dva.",
    ] };
}
