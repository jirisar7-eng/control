// Strukturované čekání a evidence úkolu (1.22.0, nálezy
// Kláry 13984/13988/13997 a Tomáše 13784–13851): čekání
// na bránu/Sofii nesmí nést jen volný text note/nextStep.
// waitingOn je enum, gateOwner pojmenovaný vlastník
// brány, blockedReason důvod, dueAt termín. Evidence:
// hotovo nerovná se ověřený výsledek — evidenceLevel,
// resultMessageIds a verifiedBy/verifiedAt říkají, čím
// je dokončení doložené. Učení i statistiky berou jen
// doložené výsledky, ne samotné uzavření vlákna.

export const WAITING_ON = ["sofie", "jiri", "brana",
  "externi", "termin", "prevzeti", "odpoved", "aktivni"];
export const EVIDENCE_LEVELS = ["none", "timeline-hotovo",
  "result-message", "verified-by-assigner", "closed"];

const norm = (s) => String(s ?? "").normalize("NFD")
  .replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Volný text starších záznamů ("nové převzetí (claim)",
// "čeká na Sofii", "brána nasazení") se mapuje na enum;
// neznámý text se nezahazuje, vrací se jako blockedReason.
export function normalizeWaitingOn(raw) {
  if (raw == null || String(raw).trim() === "") return null;
  const v = norm(raw);
  if (WAITING_ON.includes(v)) return v;
  if (/prevzeti|claim/.test(v)) return "prevzeti";
  if (/bran|nasazen|publik|peniz|tajemstv|mazan|token|rol|licenc/.test(v)) {
    return "brana";
  }
  if (/sofii|sofie/.test(v)) return "sofie";
  if (/jiri/.test(v)) return "jiri";
  if (/extern|dodavatel|urad|ospod|soud/.test(v)) return "externi";
  if (/termin|datum|lhut/.test(v)) return "termin";
  if (/odpoved/.test(v)) return "odpoved";
  if (/aktivn|bezi|pracuje/.test(v)) return "aktivni";
  return null;
}

export function validateWaitingFields(body = {}) {
  const out = {};
  if (body.waitingOn !== undefined) {
    if (body.waitingOn == null || body.waitingOn === "") {
      out.waitingOn = null;
    } else if (!WAITING_ON.includes(String(body.waitingOn))) {
      return { error: "invalid_waiting_on",
        message: `waitingOn musí být jeden z ${WAITING_ON.join(", ")}.` };
    } else out.waitingOn = String(body.waitingOn);
  }
  if (body.gateOwner !== undefined) {
    out.gateOwner = body.gateOwner == null ? null
      : String(body.gateOwner).trim().slice(0, 120) || null;
  }
  if (body.blockedReason !== undefined) {
    out.blockedReason = body.blockedReason == null ? null
      : String(body.blockedReason).trim().slice(0, 1000) || null;
  }
  if (body.dueAt !== undefined) {
    if (body.dueAt == null || body.dueAt === "") {
      out.dueAt = null;
    } else if (Number.isNaN(Date.parse(String(body.dueAt)))) {
      return { error: "invalid_due_at",
        message: "dueAt musí být platné datum/čas." };
    } else out.dueAt = String(body.dueAt);
  }
  // Brána bez vlastníka je neplánovatelná: výchozí
  // vlastník brány je Sofie (brány drží ona).
  if (out.waitingOn === "brana" && !out.gateOwner &&
      body.gateOwner === undefined) {
    out.gateOwner = "sofie";
  }
  return { fields: out };
}

// Odvození strukturovaného čekání z řádku zprávy/úkolu a
// stavu vlákna. Explicitní pole mají přednost před
// odvozením ze stavu; volný waiting_on se mapuje.
export function structuredWaiting({
  waitingOn = null, gateOwner = null, blockedReason = null,
  dueAt = null, gate = null, state = null,
  waitingFor = null, nextStep = null,
} = {}) {
  let w = normalizeWaitingOn(waitingOn);
  let owner = gateOwner || null;
  let reason = blockedReason || null;
  if (!w && gate) { w = "brana"; reason = reason || String(gate); }
  if (!w && (state === "bloker" || state === "ceka_na_sofii" ||
      waitingFor === "sofie")) w = "sofie";
  if (!w && waitingFor === "prevzeti") w = "prevzeti";
  if (!w && waitingFor === "odpoved") w = "odpoved";
  if (!w && ["pracuje", "prijato", "bezi", "PREVZATY"]
      .includes(state)) w = "aktivni";
  if (!w && (state === "CEKA_BRANA" || state === "blokovano")) {
    w = "brana";
  }
  if (w === "brana" && !owner) owner = "sofie";
  if (!reason && waitingOn && !WAITING_ON.includes(norm(waitingOn)) &&
      normalizeWaitingOn(waitingOn) !== norm(waitingOn)) {
    reason = String(waitingOn).slice(0, 1000);
  }
  if (!reason && w && w !== "aktivni" && nextStep &&
      state === "bloker") {
    reason = String(nextStep).slice(0, 1000);
  }
  return { waitingOn: w, gateOwner: owner,
    blockedReason: reason, dueAt: dueAt || null };
}

export function evidenceOf({
  state = null, resultMessageIds = [], verifiedBy = null,
  verifiedAt = null, closed = false,
} = {}) {
  const ids = [...new Set((resultMessageIds || [])
    .map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  let level = "none";
  if (closed || state === "uzavreno") level = "closed";
  else if (verifiedBy || state === "overeno") {
    level = "verified-by-assigner";
  } else if (ids.length) level = "result-message";
  else if (["hotovo", "HOTOVO"].includes(state)) {
    level = "timeline-hotovo";
  }
  return { evidenceLevel: level, resultMessageIds: ids,
    verifiedBy: verifiedBy || null,
    verifiedAt: verifiedAt || null,
    hasEvidence: level === "result-message" ||
      level === "verified-by-assigner" || level === "closed" };
}

// Bránová položka Sofie: next-task ji nesmí přiřadit
// kolegovi. Pozná se podle gate, waitingOn, vlastníka
// brány, vykonavatele Sofie u execute-now a přiřazení.
export function isSofieGateItem(item = {}) {
  const w = normalizeWaitingOn(item.waitingOn) ||
    normalizeWaitingOn(item.waitingFor);
  if (w === "brana" || w === "sofie") return true;
  if (item.gate) return true;
  if (item.gateOwner && norm(item.gateOwner) === "sofie") {
    return true;
  }
  const exec = norm(item.executor || item.assignee ||
    item.assigneeActor || "");
  const takenBy = norm(item.executeNow?.takenBy || "");
  if ((exec === "sofie" || exec === "agent:sofie") &&
      (item.executeNow || item.gate || w)) return true;
  if (takenBy.includes("sofie") && item.executeNow) return true;
  if (["bloker", "ceka_na_sofii", "CEKA_BRANA", "blokovano"]
      .includes(item.state)) return true;
  return false;
}

// Motor vlna A-C (1.22.5, 27. 12. 2026, balíčky
// Kláry 15082 a Nely 15081, retest Tomáše 15075):
// bránová/cizí položka se pozná vůči konkrétnímu
// aktérovi, ne jen Sofii. Executor, gateOwner nebo
// executeNow převzaté někým jiným = pro volajícího
// není volný úkol a next-task ho nesmí přiřadit.
// Dřív filtr platil jen pro ne-main tokeny a
// admin:write dělalo z kolegů hlavní AI, takže
// Kláře next-task dal položku executor=Sofie.
const actorAliases = (aliases) => new Set(
  (Array.isArray(aliases) ? aliases : [aliases])
    .filter(Boolean).map((a) => norm(a)));
const sameActor = (value, aliases) => {
  if (!value) return false;
  const v = norm(value);
  if (aliases.has(v)) return true;
  // agent:sofie == sofie, agent:<connector> nese jméno
  // kolegy v holderName aliasu volajícího.
  const bare = v.replace(/^agent:/, "");
  return aliases.has(bare) ||
    [...aliases].some((a) => a.replace(/^agent:/, "") === bare);
};
export function isGateForActor(item = {}, aliases = []) {
  const mine = actorAliases(aliases);
  // Sofie brány drží a jako koordinátorka smí převzít
  // i položku jiného executora; ostatní ne.
  if (mine.has("sofie") || mine.has("agent:sofie")) {
    return false;
  }
  const w = normalizeWaitingOn(item.waitingOn) ||
    normalizeWaitingOn(item.waitingFor);
  if (item.gate && !sameActor(item.gateOwner, mine) &&
      !sameActor(item.executor, mine)) return true;
  if (item.gateOwner && !sameActor(item.gateOwner, mine)) {
    return true;
  }
  if ((w === "brana" || w === "sofie") &&
      !mine.has("sofie") && !mine.has("agent:sofie")) {
    return true;
  }
  const exec = item.executor || item.assignee ||
    item.assigneeActor || null;
  if (exec && !sameActor(exec, mine)) return true;
  const takenBy = item.executeNow?.takenBy || null;
  if (takenBy && !sameActor(takenBy, mine)) return true;
  if (["bloker", "ceka_na_sofii", "CEKA_BRANA", "blokovano"]
      .includes(item.state) && !mine.has("sofie")) {
    return true;
  }
  return false;
}

// Povinná evidence při uzavření (Klára 15082):
// strukturovaná {source, at, change, readback}, nebo
// textový důkaz v evidence/reason/note. Bez důkazu
// HOTOVO/UZAVRENO neprojde (NO EVIDENCE = NO CLAIM).
export const EVIDENCE_FIELDS = ["source", "at", "change",
  "readback"];
export function validateEvidenceInput(body = {}) {
  const ev = body.evidence;
  if (ev && typeof ev === "object" && !Array.isArray(ev)) {
    const missing = EVIDENCE_FIELDS.filter((f) =>
      !String(ev[f] ?? "").trim());
    if (!missing.length &&
        !Number.isNaN(Date.parse(String(ev.at)))) {
      return { ok: true, structured: true,
        text: EVIDENCE_FIELDS.map((f) =>
          `${f}: ${String(ev[f]).trim()}`).join("; ") };
    }
    return { ok: false, missing };
  }
  const text = [ev, body.reason, body.note]
    .find((v) => typeof v === "string" && v.trim());
  // Platná evidence (Karel/Bára 27. 12.): holé
  // „hotovo/checklist“ ani krátký text důkaz není.
  const fabricated = ["hotovo", "checklist", "uzavřeno",
    "doložený výsledek", "done", "ok"];
  if (text && text.trim().length >= 12 &&
      !fabricated.includes(text.trim().toLowerCase())) {
    return { ok: true, structured: false,
      text: text.trim().slice(0, 1000) };
  }
  return { ok: false, missing: [...EVIDENCE_FIELDS] };
}
