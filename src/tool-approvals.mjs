// Brány u konkrétní akce (Control 1.21.1, vzor Hermes
// Agent approvals.tools, Jiří 25. 12. 2026 23:07):
// každá akce nástroje zvlášť má rozhodnutí allow / ask /
// deny, zúžitelné na kolegu (token/role), projekt,
// příjemce a konkrétní akci. Při překryvu vyhrává
// přísnější pravidlo (deny > ask > allow); pravidlo
// allow nikdy neuvolní výchozí bránu ani jiné pravidlo —
// uvolnění je jen odvolání pravidla Sofií, nebo jednorázový
// schvalovací záznam pro ask. Brány tajemství, mazání,
// peněz, publikování, tokenů, rolí a licencí drží Sofie:
// ask znamená schvalovací záznam vydaný Sofií (plný token)
// nebo majitelem, kolega si vlastní ask neschválí.
// Běžná práce (čtení, zprávy, Wiki zápis, úkoly) je
// výchozí allow, bez zbytečného ptaní. Server je autorita,
// helper si rozhodnutí jen předem ověří; tvrzení v těle
// požadavku se nečte.

import { validateGateClosure } from "./vynuceni-bran.mjs";

export const TOOL_DECISIONS = {
  allow: "Povolit",
  ask: "Zeptat se Sofie (schvalovací záznam)",
  deny: "Zakázat",
};
const RANK = { allow: 1, ask: 2, deny: 3 };

// Nikdy, ani se schvalovacím záznamem.
export const TOOL_NEVER_ACTIONS = new Set([
  "children.data", "secrets.read", "export.bulk",
]);

// Výchozí ask: brány Sofie. Platí pro kolegy; Sofie sama
// (plný token, držitelka brány) se sama sebe neptá, ale
// explicitní deny pravidlo i never ji zastaví.
export const TOOL_GATE_ACTIONS = new Set([
  "features.sensitive_toggle",
  "directory.publish",
  "content.publish",
  "data.delete",
  "storage.delete",
  "wiki.delete",
  "wiki.move",
  "tokens.manage",
  "roles.manage",
  "accounts.manage",
  "keys.manage",
  "licences.manage",
  "money.spend",
  "deploy.production",
  "secrets.write",
  "projects.lifecycle",
  "installations.revoke",
]);

// Akce, pro které smí Sofie/majitel vydat jednorázový
// schvalovací záznam a vynucení ho skutečně spotřebuje.
// Publikování obsahu, správa tokenů, rolí a účtů zůstávají
// pro kolegu tvrdý zákaz bez schválení (dělá je Sofie sama).
export const TOOL_APPROVABLE_ACTIONS = new Set([
  "features.sensitive_toggle", "directory.publish",
  "data.delete", "storage.delete", "wiki.delete",
  "wiki.move", "keys.manage", "licences.manage",
  "money.spend", "deploy.production", "secrets.write",
  "projects.lifecycle", "installations.revoke",
]);

const ACTION_RE = /^[a-z][a-z0-9_-]{1,40}(\.[a-z][a-z0-9_-]{1,40}){0,3}$/;
const PATTERN_RE =
  /^(\*|[a-z][a-z0-9_-]{1,40}(\.[a-z][a-z0-9_-]{1,40}){0,3}(\.\*)?)$/;
const SECRET_LIKE =
  /(bearer\s+[A-Za-z0-9._-]{12,}|syn_(agent|prod|test)_[A-Za-z0-9_-]{8,}|(heslo|password|secret|token|api[_-]?key)\s*[:=]\s*\S{6,})/i;

export function ensureToolApprovalTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tool_approval_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_id INTEGER,
      role TEXT,
      project_id TEXT,
      recipient TEXT,
      action_pattern TEXT NOT NULL,
      decision TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      expires_at TEXT,
      revoked_at TEXT,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_tool_rules_active
      ON tool_approval_rules(revoked_at, decision, id);
  `);
}

function clean(value, max) {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (!text || text.length > max || SECRET_LIKE.test(text)) {
    return undefined;
  }
  return text;
}

export function validateToolRuleInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const decision = typeof body.decision === "string"
    ? body.decision.trim() : "";
  if (!Object.hasOwn(TOOL_DECISIONS, decision)) {
    return { error: "invalid_decision" };
  }
  const actionPattern = typeof body.action === "string"
    ? body.action.trim() : "";
  if (!PATTERN_RE.test(actionPattern)) {
    return { error: "invalid_action" };
  }
  const tokenId = body.tokenId == null ? null : Number(body.tokenId);
  if (tokenId !== null &&
      (!Number.isInteger(tokenId) || tokenId <= 0)) {
    return { error: "invalid_token_id" };
  }
  const role = clean(body.role, 80);
  const projectId = clean(body.projectId, 64);
  const recipientRaw = clean(body.recipient, 160);
  const reason = clean(body.reason, 500) ?? "";
  if (role === undefined || projectId === undefined ||
      recipientRaw === undefined || reason === undefined) {
    return { error: "invalid_rule_field" };
  }
  if (projectId !== null &&
      !/^[A-Z][A-Z0-9_-]{1,63}$/.test(projectId)) {
    return { error: "invalid_project" };
  }
  // ask/deny bez důvodu by kolega nemohl pochopit ani
  // Sofie později auditovat.
  if (decision !== "allow" && !reason) {
    return { error: "reason_required" };
  }
  // ask/deny = zavřená brána: reason-code + expirace
  // povinně, „čeká na Sofii“ není důvod (vlna 1).
  if (decision !== "allow") {
    const g = validateGateClosure(
      { reasonCode: body.reasonCode, reason,
        expiresAt: body.expiresAt });
    if (!g.ok) return { error: g.error, missing: g.missing,
      message: g.message };
  }
  let expiresAt = null;
  if (body.expiresAt != null && body.expiresAt !== "") {
    const parsed = Date.parse(body.expiresAt);
    if (!Number.isFinite(parsed) || parsed <= Date.now()) {
      return { error: "invalid_expiry" };
    }
    expiresAt = new Date(parsed).toISOString();
  }
  return {
    tokenId, role, projectId,
    recipient: recipientRaw ? recipientRaw.toLowerCase() : null,
    actionPattern, decision, reason, expiresAt,
  };
}

export function toolRuleView(row) {
  return {
    id: Number(row.id),
    tokenId: row.token_id == null ? null : Number(row.token_id),
    role: row.role,
    projectId: row.project_id,
    recipient: row.recipient,
    action: row.action_pattern,
    decision: row.decision,
    decisionLabel: TOOL_DECISIONS[row.decision] || row.decision,
    reason: row.reason || "",
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function actionMatches(pattern, action) {
  if (pattern === "*") return true;
  if (pattern.endsWith(".*")) {
    return action.startsWith(pattern.slice(0, -1));
  }
  return pattern === action;
}

export function defaultToolDecision(action, { isGateHolder = false } = {}) {
  if (TOOL_NEVER_ACTIONS.has(action)) return "deny";
  if (TOOL_GATE_ACTIONS.has(action)) {
    return isGateHolder ? "allow" : "ask";
  }
  return "allow";
}

// Vyhodnocení: výchozí rozhodnutí + všechna odpovídající
// aktivní pravidla, vyhrává nejpřísnější. Vrací i shody,
// aby helper kolegovi ukázal proč.
export function evaluateToolApproval(db, {
  tokenId = null, role = null, action, projectId = null,
  recipient = null, isGateHolder = false, now = Date.now(),
} = {}) {
  if (typeof action !== "string" || !ACTION_RE.test(action)) {
    return { ok: false, error: "invalid_action" };
  }
  const recipientNorm = recipient
    ? String(recipient).trim().toLowerCase() : null;
  const rows = db.prepare(
    `SELECT * FROM tool_approval_rules
      WHERE revoked_at IS NULL
        AND (expires_at IS NULL OR expires_at > ?)
      ORDER BY id`,
  ).all(new Date(now).toISOString());
  const matched = rows.filter((r) =>
    (r.token_id == null || Number(r.token_id) === Number(tokenId)) &&
    (r.role == null || r.role === role) &&
    (r.project_id == null || r.project_id === projectId) &&
    (r.recipient == null || r.recipient === recipientNorm) &&
    actionMatches(r.action_pattern, action));
  let decision = defaultToolDecision(action, { isGateHolder });
  const base = decision;
  for (const r of matched) {
    if (RANK[r.decision] > RANK[decision]) decision = r.decision;
  }
  // Never akce neuvolní žádné pravidlo ani držitelka brány.
  if (TOOL_NEVER_ACTIONS.has(action)) decision = "deny";
  return {
    ok: true,
    action,
    projectId: projectId ?? null,
    recipient: recipientNorm,
    decision,
    decisionLabel: TOOL_DECISIONS[decision],
    defaultDecision: base,
    gateHolder: "sofie",
    approvalRequired: decision === "ask",
    matchedRules: matched.map(toolRuleView),
    reason: decision === "deny"
      ? "Akce je zakázaná pravidlem nebo tvrdou bránou."
      : decision === "ask"
        ? "Akci musí předem schválit Sofie schvalovacím záznamem pro tuto akci, projekt a příjemce."
        : "Povoleno v rámci scopes a RBAC.",
  };
}

// Schvalovací záznam pro ask: konkrétní token, akce,
// projekt a příjemce (range.recipient). Záznam bez
// příjemce platí jen pro akce bez příjemce; záznam
// s příjemcem nikdy pro jiného příjemce.
export function toolApprovalRecordMatches(approval, {
  tokenId, action, projectId = null, recipient = null,
  now = Date.now(),
} = {}) {
  if (!approval || approval.status !== "active" ||
      approval.action !== action ||
      Number(approval.token_id) !== Number(tokenId) ||
      (approval.product_id ?? null) !== (projectId ?? null) ||
      Date.parse(approval.expires_at) <= now ||
      approval.used_at || approval.revoked_at) {
    return false;
  }
  let range = {};
  try {
    const parsed = JSON.parse(approval.range_json || "{}");
    if (parsed && typeof parsed === "object" &&
        !Array.isArray(parsed)) range = parsed;
  } catch { range = {}; }
  const approvedRecipient = range.recipient
    ? String(range.recipient).trim().toLowerCase() : null;
  const wanted = recipient
    ? String(recipient).trim().toLowerCase() : null;
  return approvedRecipient === wanted;
}
