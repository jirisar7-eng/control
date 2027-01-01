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
// Propracované API klíče jako GitHub fine-grained / Google
// (Jiří 24. 12. 2026 22:54): generátor s popisem, výběrem
// projektů, rozsahy s lidským vysvětlením, platností,
// prostředím, IP allowlistem, limitem použití, rotací
// s přechodnou platností a přehledem použití. Hodnota
// právě jednou, v DB jen otisk + prefix.
export const API_KEY_SCOPE_INFO = {
  "heartbeat": "Ohlášení projektu — projekt hlásí, že běží a jakou má verzi.",
  "features:read": "Čtení přepínačů funkcí projektu.",
  "content:read": "Čtení obsahu projektu (stránky, texty).",
  "content:write": "Zápis obsahu projektu. Citlivé — jen když projekt obsah opravdu zapisuje.",
  "media:read": "Čtení obrázků a médií projektu.",
  "media:write": "Nahrávání obrázků a médií. Citlivé.",
  "menu:read": "Čtení menu webu projektu.",
  "menu:write": "Zápis menu webu projektu. Citlivé.",
  "licences:read": "Čtení licencí a instalací projektu.",
  "licences:write": "Zápis licencí. Citlivé — může vydávat licence.",
  "identity:verify": "Ověření Synthesis ID pro projekt.",
  "support:read": "Čtení podpory a ticketů projektu.",
  "support:write": "Zápis do podpory (odpovědi, tickety). Citlivé.",
  "stats:read": "Čtení anonymních statistik projektu.",
};
export const API_KEY_UNUSED_DAYS = 90;
export const PROJECT_CAPABILITIES = [
  "features", "content", "media", "menu", "licences",
  "identity", "support", "stats",
];

// Audience projektového klíče (1.21.1): klíč platí jen
// pro svůj projekt (synthesis-project:<product_id>), nikdy
// pro Wiki ani agentní API Controlu.
export const apiKeyAudience = (productId) =>
  `synthesis-project:${productId}`;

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
  for (const [col, def] of [
    ["description", "TEXT NOT NULL DEFAULT ''"],
    ["project_ids_json", "TEXT NOT NULL DEFAULT '[]'"],
    ["ip_allowlist_json", "TEXT NOT NULL DEFAULT '[]'"],
    ["rate_limit_per_minute", "INTEGER"],
    ["usage_count", "INTEGER NOT NULL DEFAULT 0"],
    ["rotated_from_id", "INTEGER"],
  ]) {
    if (!cols.includes(col)) {
      db.exec(`ALTER TABLE project_api_keys ADD COLUMN ${col} ${def}`);
    }
  }
  if (!cols.includes("audience")) {
    db.exec("ALTER TABLE project_api_keys ADD COLUMN audience TEXT");
  }
  db.exec("UPDATE project_api_keys SET " +
    "audience='synthesis-project:' || product_id " +
    "WHERE audience IS NULL OR audience=''");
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
  const description = typeof body?.description === "string"
    ? body.description.trim() : "";
  if (description.length > 500 ||
      /[\u0000-\u001f\u007f]/.test(description)) {
    return { error: "invalid_description" };
  }
  let projectIds = [];
  if (body?.projectIds !== undefined) {
    if (!Array.isArray(body.projectIds) ||
        body.projectIds.length > 50 ||
        body.projectIds.some((x) => typeof x !== "string" ||
          !/^[A-Z0-9_]{2,60}$/.test(x))) {
      return { error: "invalid_projects" };
    }
    projectIds = [...new Set(body.projectIds)];
  }
  let ipAllowlist = [];
  if (body?.ipAllowlist !== undefined) {
    if (!Array.isArray(body.ipAllowlist) ||
        body.ipAllowlist.length > 50 ||
        body.ipAllowlist.some((x) => !validIpOrCidr(x))) {
      return { error: "invalid_ip_allowlist" };
    }
    ipAllowlist = [...new Set(body.ipAllowlist.map((x) => x.trim()))];
  }
  let rateLimitPerMinute = null;
  if (body?.rateLimitPerMinute !== undefined &&
      body?.rateLimitPerMinute !== null) {
    if (!Number.isInteger(body.rateLimitPerMinute) ||
        body.rateLimitPerMinute < 1 ||
        body.rateLimitPerMinute > 100000) {
      return { error: "invalid_rate_limit" };
    }
    rateLimitPerMinute = body.rateLimitPerMinute;
  }
  // Platnost: nikdy (null), 30/90/365 dní, vlastní počet
  // dní 1–730, nebo vlastní datum expiresAt v budoucnosti.
  let expiresDays = null;
  let expiresAt = null;
  if (body?.expiresAt !== undefined && body?.expiresAt !== null) {
    const ts = Date.parse(body.expiresAt);
    if (!Number.isFinite(ts) || ts <= Date.now() ||
        ts > Date.now() + 5 * 365 * 86400000) {
      return { error: "invalid_expiry" };
    }
    expiresAt = new Date(ts).toISOString();
  } else if (body?.expiresDays !== undefined &&
      body?.expiresDays !== null) {
    if (!Number.isInteger(body.expiresDays) ||
        body.expiresDays < 1 || body.expiresDays > 730) {
      return { error: "invalid_expiry" };
    }
    expiresDays = body.expiresDays;
  }
  return { environment, name, description, projectIds,
    ipAllowlist, rateLimitPerMinute,
    scopes: [...new Set(scopes)], expiresDays, expiresAt };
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

export function validIpOrCidr(value) {
  if (typeof value !== "string") return false;
  const v = value.trim();
  const [addr, prefix, ...rest] = v.split("/");
  if (rest.length) return false;
  const v4 = addr.split(".");
  if (v4.length === 4 && v4.every((o) =>
      /^\d{1,3}$/.test(o) && Number(o) <= 255)) {
    return prefix === undefined ||
      (/^\d{1,2}$/.test(prefix) && Number(prefix) <= 32);
  }
  if (/^[0-9a-fA-F:]+$/.test(addr) && addr.includes(":")) {
    return prefix === undefined ||
      (/^\d{1,3}$/.test(prefix) && Number(prefix) <= 128);
  }
  return false;
}
function ipToInt(ip) {
  return ip.split(".").reduce((a, o) => a * 256 + Number(o), 0);
}
export function ipAllowed(row, ip) {
  const list = parseJsonList(row?.ip_allowlist_json);
  if (!list.length) return true;
  const clean = String(ip || "").replace(/^::ffff:/, "");
  return list.some((entry) => {
    const [addr, prefix] = entry.split("/");
    if (prefix === undefined) return addr === clean;
    if (!addr.includes(".") || !clean.includes(".")) return false;
    const bits = Number(prefix);
    if (bits === 0) return true;
    const mask = 2 ** 32 - 2 ** (32 - bits);
    return (ipToInt(addr) & mask) === (ipToInt(clean) & mask);
  });
}
export function parseJsonList(value) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((x) => typeof x === "string") : [];
  } catch { return []; }
}
export function apiKeyProjects(row) {
  const ids = parseJsonList(row?.project_ids_json);
  return ids.length ? ids : [row.product_id];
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
    statusLabel: row.revoked_at ? "odvolaný"
      : expired ? "vypršelý" : "aktivní",
    description: row.description || "",
    projectIds: apiKeyProjects(row),
    ipAllowlist: parseJsonList(row.ip_allowlist_json),
    rateLimitPerMinute: row.rate_limit_per_minute ?? null,
    usageCount: Number(row.usage_count || 0),
    rotatedFromId: row.rotated_from_id ?? null,
    audience: row.audience || apiKeyAudience(row.product_id),
    unused: !row.revoked_at && !expired &&
      (!row.last_used_at ||
        now - Date.parse(row.last_used_at) >
          API_KEY_UNUSED_DAYS * 86400000),
  };
}

// Resolver: hodnota klíče -> řádek, nebo null (fail-closed).
// Zneplatněný klíč se vrací s revoked_at, aby volající mohl
// odmítnout stejně jako neplatný a zapsat audit bez hodnoty.
export function resolveApiKey(db, value) {
  if (typeof value !== "string" || value.length < 20 || value.length > 200) {
    return null;
  }
  const row = db.prepare(
    "SELECT * FROM project_api_keys WHERE key_hash = ?",
  ).get(apiKeyHash(value)) ?? null;
  if (row && row.audience !== apiKeyAudience(row.product_id)) {
    return null;
  }
  return row;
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
