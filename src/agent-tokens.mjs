// Agentní tokeny konektoru (Jiří schválil návrh 16. 12. 2026
// 23:12, verze po 1.20.12): čtvrtá identita vedle projektového
// Synthesis API klíče, licenčního klíče instalace a admin účtu
// člověka. Token patří AI agentovi (Sofii) nebo konkrétnímu
// dobrovolníkovi vázanému na jeho účet a RBAC; nikdy se
// nesdílí mezi lidmi. Hodnota se ukáže jen jednou při
// vytvoření/rotaci, v DB je jen SHA-256 hash + prefix.
// MVP je výhradně čtecí: žádné write scopes neexistují.
import { createHash, randomBytes } from "node:crypto";

export const AGENT_SCOPES = [
  "control:read", "licences:read", "support:read",
  "content:read", "audit:read", "help:read",
  "messages:read", "messages:write",
  // Plná administrativní práva (Jiří 17. 12. 2026 08:06):
  // jen agentní subjekt Sofie, vydává jen neomezený admin;
  // dobrovolník tento scope nikdy nedostane.
  "admin:write",
];
export const AGENT_SUBJECT_TYPES = ["agent", "volunteer"];
export const AGENT_TOKEN_DEFAULT_EXPIRY_DAYS = 90;
export const AGENT_TOKEN_MAX_EXPIRY_DAYS = 365;

// Mapování agentního scope na oprávnění dobrovolníka v backendu
// Sama. Efektivní oprávnění = průnik scopes tokenu a role;
// null znamená, že dobrovolník scope nikdy nedostane.
export const VOLUNTEER_SCOPE_PERMISSIONS = {
  "control:read": "dashboard.read",
  "licences:read": null,
  "support:read": "tickets.read",
  "content:read": "content.read",
  "audit:read": "audit.read",
  "help:read": "profile.read",
  "messages:read": "profile.read",
  "messages:write": "profile.read",
  "admin:write": null,
};

export function ensureAgentTokenTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL DEFAULT '',
      subject_type TEXT NOT NULL DEFAULT 'agent',
      subject_id TEXT,
      subject_email TEXT,
      token_prefix TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      scopes_json TEXT NOT NULL DEFAULT '[]',
      project_scope TEXT NOT NULL DEFAULT 'restricted',
      project_ids_json TEXT NOT NULL DEFAULT '[]',
      expires_at TEXT NOT NULL,
      created_by TEXT,
      created_at TEXT NOT NULL,
      last_used_at TEXT,
      revoked_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_agent_tokens_subject
      ON agent_tokens(subject_type, subject_id, revoked_at);
  `);
}

export function agentTokenHash(value) {
  return createHash("sha256").update(String(value)).digest("hex");
}

// Formát: syn_agent_<náhodných 32 bajtů base64url>.
export function createAgentTokenValue() {
  const value = `syn_agent_${randomBytes(32).toString("base64url")}`;
  return { value, prefix: value.slice(0, 16), hash: agentTokenHash(value) };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRODUCT_ID_RE = /^[A-Z][A-Z0-9_-]{1,63}$/;

// Validace vstupu správy tokenů. Projekty ověřuje volající
// proti DB; dobrovolník smí jen projekt Sama (jeho RBAC žije
// v backendu Sama), což vynutí volající přes samProductId.
export function validateAgentTokenInput(body, { samProductId } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  // Název jde do auditu jako actor; řídicí znaky (vč. zalomení
  // řádku) by umožnily falšovat auditní záznamy.
  if (!name || name.length > 120 ||
      /[\u0000-\u001f\u007f]/.test(name)) {
    return { error: "invalid_name" };
  }
  const subjectType = body.subjectType ?? "agent";
  if (!AGENT_SUBJECT_TYPES.includes(subjectType)) {
    return { error: "invalid_subject_type" };
  }
  let subjectId = null;
  let subjectEmail = null;
  if (subjectType === "volunteer") {
    subjectId = body.subjectId == null ? "" : String(body.subjectId).trim();
    if (!/^\d{1,18}$/.test(subjectId)) return { error: "invalid_subject_id" };
    subjectEmail = typeof body.subjectEmail === "string"
      ? body.subjectEmail.trim().toLowerCase() : "";
    if (!EMAIL_RE.test(subjectEmail)) return { error: "invalid_subject_email" };
  }
  const scopes = body.scopes ??
    ["control:read", "licences:read", "support:read",
     "content:read", "audit:read", "help:read"];
  if (!Array.isArray(scopes) || !scopes.length ||
      scopes.some((s) => !AGENT_SCOPES.includes(s))) {
    return { error: "invalid_scopes" };
  }
  if (subjectType === "volunteer" && scopes.includes("admin:write")) {
    return { error: "volunteer_admin_write_forbidden" };
  }
  const allProjects = body.allProjects === true;
  if (allProjects && subjectType === "volunteer") {
    return { error: "volunteer_all_projects_forbidden" };
  }
  let projectIds = [];
  if (!allProjects) {
    projectIds = body.projectIds;
    if (!Array.isArray(projectIds) || !projectIds.length ||
        projectIds.some((p) => typeof p !== "string" ||
          !PRODUCT_ID_RE.test(p))) {
      return { error: "invalid_projects" };
    }
    projectIds = [...new Set(projectIds)];
  }
  if (subjectType === "volunteer" && samProductId &&
      projectIds.some((p) => p !== samProductId)) {
    return { error: "volunteer_project_not_supported" };
  }
  const expiresDays = body.expiresDays ??
    AGENT_TOKEN_DEFAULT_EXPIRY_DAYS;
  if (!Number.isInteger(expiresDays) || expiresDays < 1 ||
      expiresDays > AGENT_TOKEN_MAX_EXPIRY_DAYS) {
    return { error: "invalid_expiry" };
  }
  return {
    name, subjectType, subjectId, subjectEmail,
    scopes: [...new Set(scopes)],
    projectScope: allProjects ? "all" : "restricted",
    projectIds, expiresDays,
  };
}

export function agentTokenView(row, now = Date.now()) {
  const expired = !row.revoked_at &&
    Date.parse(row.expires_at) <= now;
  return {
    id: Number(row.id),
    name: row.name,
    subjectType: row.subject_type,
    subjectId: row.subject_id,
    subjectEmail: row.subject_email,
    prefix: row.token_prefix,
    // Fail-closed parse přes whitelist: poškozený JSON v DB
    // nesmí shodit seznam tokenů ani propustit neznámý scope.
    scopes: agentTokenScopes(row),
    projectScope: row.project_scope,
    projectIds: agentTokenProjects(row),
    expiresAt: row.expires_at,
    createdBy: row.created_by,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
    revokedAt: row.revoked_at,
    status: row.revoked_at ? "revoked" : expired ? "expired" : "active",
  };
}

// Resolver: hodnota tokenu -> řádek, nebo null (fail-closed).
// Projektový klíč, licenční klíč ani session sem nikdy
// nepatří: jiný formát se odmítne ještě před dotazem do DB.
export function resolveAgentToken(db, value) {
  if (typeof value !== "string" ||
      !value.startsWith("syn_agent_") ||
      value.length < 30 || value.length > 200) {
    return null;
  }
  return db.prepare(
    "SELECT * FROM agent_tokens WHERE token_hash = ?",
  ).get(agentTokenHash(value)) ?? null;
}

export function agentTokenScopes(row) {
  try {
    const scopes = JSON.parse(row?.scopes_json || "[]");
    return Array.isArray(scopes)
      ? scopes.filter((s) => AGENT_SCOPES.includes(s)) : [];
  } catch { return []; }
}

export function agentTokenProjects(row) {
  try {
    const ids = JSON.parse(row?.project_ids_json || "[]");
    return Array.isArray(ids) ? ids.filter((p) => typeof p === "string") : [];
  } catch { return []; }
}

export function agentCanAccessProject(row, productId) {
  if (row.subject_type === "volunteer") {
    return agentTokenProjects(row).includes(productId);
  }
  return row.project_scope === "all" ||
    agentTokenProjects(row).includes(productId);
}

// Průnik scopes tokenu a oprávnění dobrovolníka. Pro agentní
// subjekt (Sofii) rozhodují jen scopes tokenu.
export function agentScopeAllowed(row, scope, volunteerPermissions) {
  if (!agentTokenScopes(row).includes(scope)) return false;
  if (row.subject_type !== "volunteer") return true;
  const permission = VOLUNTEER_SCOPE_PERMISSIONS[scope];
  if (!permission) return false;
  return Array.isArray(volunteerPermissions) &&
    volunteerPermissions.includes(permission);
}

export function agentActor(row, volunteerEmail = null) {
  if (row.subject_type === "volunteer") {
    return volunteerEmail || row.subject_email ||
      `volunteer:${row.subject_id}`;
  }
  return `agent:${row.name || "sofie"}`;
}
