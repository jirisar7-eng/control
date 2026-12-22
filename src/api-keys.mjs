// Synthesis API klíče projektů (Jiří 16. 12. 2026 22:46):
// server-to-server identita projektu/prostředí pro centrální
// CMS hub desítek projektů. Není to licenční klíč instalace
// ani přihlášení člověka — admin účet a RBAC platí zvlášť.
// Hodnota klíče se ukáže jen jednou při vytvoření, v DB je
// jen SHA-256 hash + prefix pro rozpoznání v seznamu.
import { createHash, randomBytes } from "node:crypto";

export const API_KEY_SCOPES = [
  "heartbeat", "features:read", "content:read", "content:write",
  "media:read", "media:write", "menu:read", "menu:write",
  "licences:read", "licences:write", "identity:verify",
  "support:read",
  "support:write", "stats:read",
];
export const SENSITIVE_API_SCOPES = new Set([
  "content:write", "media:write", "menu:write",
  "licences:write", "support:write",
]);
export const API_KEY_ENVIRONMENTS = ["production", "test"];
export const PROJECT_CAPABILITIES = [
  "features", "content", "media", "menu", "licences",
  "identity", "support", "stats",
];

export function ensureApiKeyTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS project_api_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT NOT NULL,
      environment TEXT NOT NULL DEFAULT 'production',
      name TEXT NOT NULL DEFAULT '',
      key_prefix TEXT NOT NULL,
      key_hash TEXT NOT NULL UNIQUE,
      scopes_json TEXT NOT NULL DEFAULT '[]',
      capabilities_json TEXT NOT NULL DEFAULT '[]',
      created_by TEXT,
      created_at TEXT NOT NULL,
      last_used_at TEXT,
      revoked_at TEXT,
      expires_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_project_api_keys_product
      ON project_api_keys(product_id, revoked_at);
  `);
  // Etapa 1 (20. 12. 2026): expirace API klíčů. Staré klíče
  // bez expires_at dál platí (NULL = bez expirace), nové jdou
  // vydat s platností; UI varuje 30 dní předem.
  const cols = db.prepare("PRAGMA table_info(project_api_keys)")
    .all().map((r) => r.name);
  if (!cols.includes("expires_at")) {
    db.exec("ALTER TABLE project_api_keys ADD COLUMN expires_at TEXT");
  }
}
export const API_KEY_EXPIRY_WARN_DAYS = 30;
export function apiKeyExpired(row, now = Date.now()) {
  return Boolean(row?.expires_at &&
    Date.parse(row.expires_at) <= now);
}

export function apiKeyHash(value) {
  return createHash("sha256").update(String(value)).digest("hex");
}

// Formát: syn_<prostředí>_<náhodných 32 bajtů base64url>.
// Prefix v seznamu je prvních 12 znaků, hodnota se nevrací.
export function createApiKeyValue(environment) {
  const env = environment === "test" ? "test" : "prod";
  const value = `syn_${env}_${randomBytes(32).toString("base64url")}`;
  return { value, prefix: value.slice(0, 12), hash: apiKeyHash(value) };
}

export function validateApiKeyInput(body) {
  const environment = body?.environment ?? "production";
  if (!API_KEY_ENVIRONMENTS.includes(environment)) {
    return { error: "invalid_environment" };
  }
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (name.length > 120 || /[\u0000-\u001f\u007f]/.test(name)) {
    return { error: "invalid_name" };
  }
  const scopes = body?.scopes ?? ["heartbeat", "features:read"];
  if (!Array.isArray(scopes) || !scopes.length ||
      scopes.some((s) => !API_KEY_SCOPES.includes(s))) {
    return { error: "invalid_scopes" };
  }
  // expiresDays: null/undefined = bez expirace (zpětná
  // kompatibilita), jinak 1–730 dní.
  let expiresDays = null;
  if (body?.expiresDays !== undefined && body?.expiresDays !== null) {
    if (!Number.isInteger(body.expiresDays) ||
        body.expiresDays < 1 || body.expiresDays > 730) {
      return { error: "invalid_expiry" };
    }
    expiresDays = body.expiresDays;
  }
  return { environment, name, scopes: [...new Set(scopes)], expiresDays };
}

// Bezpečné čtení uložených seznamů: poškozený/upravený řádek
// v DB nesmí shodit seznam klíčů ani heartbeat (500) a nesmí
// propustit neznámé scope — fail-closed prázdný seznam, jen
// známé hodnoty z whitelistu.
export function parseApiKeyScopes(row) {
  try {
    const parsed = JSON.parse(row?.scopes_json || "[]");
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((s) => API_KEY_SCOPES.includes(s)))];
  } catch { return []; }
}

export function parseApiKeyCapabilities(row) {
  try {
    const parsed = JSON.parse(row?.capabilities_json || "[]");
    if (!Array.isArray(parsed)) return [];
    return [...new Set(
      parsed.filter((c) => PROJECT_CAPABILITIES.includes(c)))];
  } catch { return []; }
}

export function apiKeyView(row, now = Date.now()) {
  const expired = !row.revoked_at && apiKeyExpired(row, now);
  const expiringSoon = !row.revoked_at && !expired && row.expires_at &&
    Date.parse(row.expires_at) - now <=
      API_KEY_EXPIRY_WARN_DAYS * 86400000;
  return {
    id: Number(row.id),
    productId: row.product_id,
    environment: row.environment,
    name: row.name,
    prefix: row.key_prefix,
    scopes: parseApiKeyScopes(row),
    capabilities: parseApiKeyCapabilities(row),
    createdBy: row.created_by,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
    revokedAt: row.revoked_at,
    expiresAt: row.expires_at ?? null,
    expiringSoon: Boolean(expiringSoon),
    status: row.revoked_at ? "revoked" : expired ? "expired" : "active",
  };
}

// Resolver: hodnota klíče -> řádek, nebo null (fail-closed).
// Zneplatněný klíč se vrací s revoked_at, aby volající mohl
// odmítnout stejně jako neplatný a zapsat audit bez hodnoty.
export function resolveApiKey(db, value) {
  if (typeof value !== "string" || value.length < 20 || value.length > 200) {
    return null;
  }
  return db.prepare(
    "SELECT * FROM project_api_keys WHERE key_hash = ?",
  ).get(apiKeyHash(value)) ?? null;
}

export function hasScope(row, scope) {
  return parseApiKeyScopes(row).includes(scope);
}

export function validateCapabilities(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) ||
      value.some((c) => !PROJECT_CAPABILITIES.includes(c))) return null;
  return [...new Set(value)];
}
