// Brány rozhodnutí (Control 1.20.58, vzor Jiřího 23. 12. 2026):
// detail brány s důkazem a tlačítky Vrátit / Zamítnout /
// Schválit. Zásadní hranice: rozhodnutí se tady jen ZAZNAMENÁ.
// Schválení samo nic nenasadí, nepublikuje, nezaplatí ani
// nesmaže — provedení dál dělá oprávněná cesta (nasazení po
// vlnách, publikování, trezor…) a bez jejího oprávnění se
// nestane nic. Fail-closed: bez důkazu brána nevznikne,
// rozhodnutí smí zapsat jen přihlášený člověk s plným
// oprávněním (agent si vlastní bránu neschválí, nouzový
// token ani omezený účet nerozhodují), neplatný přechod
// stavu se odmítne. Tajemství do brány nepatří.

import { validateGateClosure } from "./vynuceni-bran.mjs";

export const GATE_KINDS = {
  nasazeni: "Nasazení verze",
  publikovani: "Publikování",
  penize: "Peníze / placená služba",
  mazani: "Mazání dat",
  tajemstvi: "Tajemství / přístup",
  "citlivy-prepinac": "Citlivý přepínač",
  jine: "Jiná brána majitele",
};

export const GATE_STATUSES = {
  pending: "Čeká na rozhodnutí",
  approved: "Schváleno (jen záznam, nic se samo neprovedlo)",
  rejected: "Zamítnuto",
  returned: "Vráceno k přepracování",
};

// Rozhodnutí z UI (česky) -> uložený stav.
export const GATE_DECISIONS = {
  vratit: "returned",
  zamitnout: "rejected",
  schvalit: "approved",
};

const SECRET_LIKE =
  /(bearer\s+[A-Za-z0-9._-]{12,}|-----BEGIN [A-Z ]*PRIVATE KEY|syn_(agent|prod|test)_[A-Za-z0-9_-]{8,}|(heslo|password|secret|token|api[_-]?key)\s*[:=]\s*\S{6,})/i;

function cleanText(value, max) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text || text.length > max) return null;
  if (SECRET_LIKE.test(text)) return null;
  return text;
}

export function ensureGateTables(db) {
  const _cols = (() => { try {
    return db.prepare("PRAGMA table_info(gate_requests)")
      .all().map((r) => r.name);
  } catch { return []; } })();
  db.exec(`
    CREATE TABLE IF NOT EXISTS gate_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      project_id TEXT,
      version_label TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL,
      evidence TEXT NOT NULL,
      risk TEXT NOT NULL DEFAULT '',
      rollback TEXT NOT NULL DEFAULT '',
      requested_by TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      decision_by TEXT,
      decision_note TEXT NOT NULL DEFAULT '',
      decided_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      reason_code TEXT NOT NULL DEFAULT '',
      expires_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_gate_requests_status
      ON gate_requests(status, id);
    CREATE TABLE IF NOT EXISTS gate_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gate_id INTEGER NOT NULL,
      event TEXT NOT NULL,
      actor TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_gate_events_gate
      ON gate_events(gate_id, id);
  `);
  if (_cols.length && !_cols.includes("reason_code")) {
    db.exec("ALTER TABLE gate_requests ADD COLUMN " +
      "reason_code TEXT NOT NULL DEFAULT ''");
  }
  if (_cols.length && !_cols.includes("expires_at")) {
    db.exec("ALTER TABLE gate_requests ADD COLUMN expires_at TEXT");
  }
}

// Vstup nové brány. Důkaz je povinný (NO EVIDENCE = NO CLAIM):
// co bylo ověřeno, kde a s jakým výsledkem; NOT_VERIFIED části
// patří do důkazu/rizika pravdivě, ne schované.
export function validateGateInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const kind = typeof body.kind === "string" ? body.kind.trim() : "";
  if (!Object.hasOwn(GATE_KINDS, kind)) return { error: "invalid_kind" };
  const title = cleanText(body.title, 160);
  if (!title || title.length < 3) return { error: "invalid_title" };
  const summary = cleanText(body.summary, 2000);
  if (!summary) return { error: "invalid_summary" };
  const evidence = cleanText(body.evidence, 4000);
  if (!evidence) return { error: "evidence_required" };
  const versionLabel = body.versionLabel == null || body.versionLabel === ""
    ? "" : cleanText(body.versionLabel, 80);
  if (versionLabel === null) return { error: "invalid_version" };
  const risk = body.risk == null || body.risk === ""
    ? "" : cleanText(body.risk, 2000);
  if (risk === null) return { error: "invalid_risk" };
  const rollback = body.rollback == null || body.rollback === ""
    ? "" : cleanText(body.rollback, 2000);
  if (rollback === null) return { error: "invalid_rollback" };
  // Nasazení bez verze a cesty zpět se ke schválení nepředkládá.
  if (kind === "nasazeni" && (!versionLabel || !rollback)) {
    return { error: "deploy_gate_needs_version_and_rollback" };
  }
  const gate = validateGateClosure(
    { reasonCode: body.reasonCode,
      reason: body.reason || summary,
      expiresAt: body.expiresAt });
  if (!gate.ok) return { error: gate.error,
    missing: gate.missing, message: gate.message };
  const projectId = body.projectId == null || body.projectId === ""
    ? null : body.projectId;
  if (projectId !== null &&
      (typeof projectId !== "string" ||
       !/^[A-Z][A-Z0-9_-]{1,63}$/.test(projectId))) {
    return { error: "invalid_project" };
  }
  return { kind, title, summary, evidence, versionLabel, risk,
    rollback, projectId, reasonCode: gate.reasonCode,
    expiresAt: gate.expiresAt };
}

export function validateGateDecision(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  if (body.confirm !== true) return { error: "confirm_required" };
  const decision = typeof body.decision === "string"
    ? body.decision.trim() : "";
  if (!Object.hasOwn(GATE_DECISIONS, decision)) {
    return { error: "invalid_decision" };
  }
  const note = body.note == null || body.note === ""
    ? "" : cleanText(body.note, 2000);
  if (note === null) return { error: "invalid_note" };
  // Vrácení a zamítnutí bez důvodu by žadatel nemohl opravit.
  if (decision !== "schvalit" && !note) {
    return { error: "note_required" };
  }
  return { decision, status: GATE_DECISIONS[decision], note };
}

// Kdo smí bránu založit: neomezený člověk, nebo Hlavní AI
// (plný agentní token) — Sofie bránu připraví s důkazem.
export function gateCanCreate(auth) {
  return Boolean(auth) &&
    ((auth.kind === "session" && auth.projectScope === "all") ||
     (auth.kind === "agent" && auth.fullAdmin === true));
}

// Kdo smí rozhodnout: jen přihlášený člověk s plným
// oprávněním. Agent (ani plný), nouzový token a omezený
// účet nikdy — bránu si nikdo neschválí sám přes API.
// MFA je věc lidského přihlášení, agentní RBAC ji nenahrazuje
// ani tady: agent prostě nerozhoduje.
export function gateCanDecide(auth) {
  return Boolean(auth) && auth.kind === "session" &&
    auth.projectScope === "all";
}

export function gateCanRead(auth, row) {
  if (!auth || !row) return false;
  if (gateCanCreate(auth)) return true;
  if (auth.kind === "session" && row.project_id &&
      Array.isArray(auth.projectIds) &&
      auth.projectIds.includes(row.project_id)) return true;
  return false;
}

export function gateView(row, events = []) {
  return {
    id: Number(row.id),
    kind: row.kind,
    kindLabel: GATE_KINDS[row.kind] || row.kind,
    title: row.title,
    projectId: row.project_id,
    versionLabel: row.version_label || "",
    summary: row.summary,
    evidence: row.evidence,
    risk: row.risk || "",
    rollback: row.rollback || "",
    requestedBy: row.requested_by,
    status: row.status,
    statusLabel: GATE_STATUSES[row.status] || row.status,
    reasonCode: row.reason_code || null,
    expiresAt: row.expires_at || null,
    decisionBy: row.decision_by,
    decisionNote: row.decision_note || "",
    decidedAt: row.decided_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    // Pravdivě v každé odpovědi: záznam rozhodnutí nic
    // sám neprovádí.
    decisionOnly: true,
    executesNothing: true,
    events: events.map((e) => ({
      id: Number(e.id), event: e.event, actor: e.actor,
      note: e.note || "", createdAt: e.created_at,
    })),
  };
}

export function gateCounts(db) {
  const rows = db.prepare(
    "SELECT status, COUNT(*) AS n FROM gate_requests GROUP BY status",
  ).all();
  const counts = { pending: 0, approved: 0, rejected: 0, returned: 0 };
  for (const r of rows) {
    if (Object.hasOwn(counts, r.status)) counts[r.status] = Number(r.n);
  }
  return counts;
}
