// Strojové vynucení bran (vlna 1, Jiří 1. 1. 2027 14:25):
// bránu nelze zavřít textovým pravidlem ani „čeká na
// Sofii“. Zavření brány musí nést reason-code z uzavřeného
// seznamu, konkrétní důvod a expiraci; po expiraci se
// brána sama otevře / eskaluje, nic nevisí tiše.
// Vzor: policy-as-code (OPA) + required status checks,
// rozhodnutí oddělené od vynucení, deny s chybějícími
// předpoklady. Tajemství/mazání/peníze/role se tímto
// automaticky neotevírají — expirace u nich jen eskaluje
// držiteli brány, neprovádí akci.
export const GATE_REASON_CODES = {
  "testy-neprosly": "Testy neprošly",
  "health-neprosel": "Health kontrola neprošla",
  "chybi-zaloha": "Chybí záloha",
  "chybi-cesta-zpet": "Chybí cesta zpět / rollback",
  "diskova-brana": "Disková brána",
  "soubezna-vlna": "Běží souběžná vlna",
  "bezpecnostni-nalez": "Bezpečnostní nález",
  tajemstvi: "Tajemství (drží Sofie)",
  mazani: "Mazání dat (drží Sofie)",
  penize: "Peníze (drží Sofie)",
  role: "Role / oprávnění (drží Sofie)",
  "citlivy-prepinac": "Citlivý přepínač (drží Sofie)",
};
// Kódy, u kterých expirace nikdy akci neprovede, jen
// eskaluje držiteli brány.
export const GATE_ESCALATE_ONLY = new Set([
  "tajemstvi", "mazani", "penize", "role",
  "citlivy-prepinac", "bezpecnostni-nalez",
]);
const WAITING_RE =
  /(čeká|ceka)\s+(na\s+)?(sofii|sofie|pokyn|jiřího|jiriho)|až\s+na\s+pokyn|az\s+na\s+pokyn/i;
export const GATE_MAX_DAYS = 7;

export function validateGateClosure(input = {}, nowMs = Date.now()) {
  const missing = [];
  const reasonCode = String(input.reasonCode ?? "").trim();
  const reason = String(input.reason ?? "").trim();
  const expiresRaw = input.expiresAt ?? input.gateExpiresAt ?? null;
  if (!Object.hasOwn(GATE_REASON_CODES, reasonCode)) {
    missing.push("reason-code");
  }
  if (!reason || WAITING_RE.test(reason)) {
    missing.push("konkretni-duvod");
  }
  const expiresMs = expiresRaw ? Date.parse(expiresRaw) : NaN;
  if (!Number.isFinite(expiresMs) || expiresMs <= nowMs ||
      expiresMs > nowMs + GATE_MAX_DAYS * 86400000) {
    missing.push("expirace");
  }
  if (missing.length) {
    return { ok: false, error: "gate_closure_incomplete",
      status: 422, missing,
      message: "Bránu nelze zavřít: chybí " + missing.join(", ") +
        ". Povinný je reason-code z uzavřeného seznamu (" +
        Object.keys(GATE_REASON_CODES).join(", ") +
        "), konkrétní důvod (ne „čeká na Sofii“) a expirace do " +
        GATE_MAX_DAYS + " dnů." };
  }
  return { ok: true, reasonCode, reason,
    expiresAt: new Date(expiresMs).toISOString(),
    escalateOnly: GATE_ESCALATE_ONLY.has(reasonCode) };
}

export function gateExpired(expiresAt, nowMs = Date.now()) {
  const ms = expiresAt ? Date.parse(expiresAt) : NaN;
  return Number.isFinite(ms) && ms <= nowMs;
}

// Preflight nasazení jako data: stejné předpoklady jako
// scripts/nasazeni-preflight.mjs, použitelné v API cestě
// přechodu balíčku do NASAZENO.
export function evaluateDeployPreflight(p = {}) {
  const missing = [];
  if (!/^[0-9a-f]{64}$/.test(String(p.sha256 ?? ""))) {
    missing.push("balicek-sha256");
  }
  if (!String(p.artifact ?? "").endsWith(".tar.gz")) {
    missing.push("artefakt-tar-gz");
  }
  if (p.testEvidence !== "PASS" &&
      !/\bPASS\b/.test(String(p.testEvidence ?? ""))) {
    missing.push("testy-pass");
  }
  if (!String(p.backup ?? "").trim()) missing.push("zaloha");
  if (!String(p.rollback ?? "").trim()) {
    missing.push("cesta-zpet");
  }
  if (p.stagingHealthOk !== true) {
    missing.push("staging-health");
  }
  if (p.targetVersion && p.stagingVersion &&
      p.stagingVersion !== p.targetVersion) {
    missing.push("staging-verze");
  }
  if (p.anotherWaveRunning === true) {
    missing.push("soubezna-vlna");
  }
  if (Number(p.diskDfPercent ?? 0) >= 85) {
    missing.push("diskova-brana");
  }
  return { ready: missing.length === 0, missing,
    restartAllowed: missing.length === 0 };
}
