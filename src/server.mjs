// Synthesis Control 1.20.0 (QA-001/002: potvrzený stav, verze řádku,
// audit; klasické přihlášení administrátora e-mail + heslo) —
// samostatná univerzální licenční a řídicí služba.
//
// Zásady:
// - Pseudonymní ID instalace (UUID z klienta), žádná osobní data dítěte,
//   žádná poloha. Země jen tehdy, když ji uživatel výslovně zvolí (CZ/SK).
// - Není to anonymní: pseudonymní záznam instalace existuje, dokud ho
//   uživatel nesmaže (DELETE /v1/installations/me) nebo neuplyne retence.
// - COMMUNITY edice zdarma automaticky, univerzální product_id.
// - Bez závislostí: node:http + node:sqlite + node:crypto (Ed25519).
// - IP adresa se používá jen pro rate limit v paměti (hashovaná), nikdy
//   se neukládá do DB ani neloguje.

import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import {
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomUUID,
  sign as cryptoSign,
  timingSafeEqual,
  verify as cryptoVerify,
} from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { ADMIN_HTML, LOGIN_HTML } from "./admin.mjs";
import {
  DEFAULT_SESSION_TTL_MS,
  DUMMY_PASSWORD_HASH,
  MAX_PASSWORD_LENGTH,
  SESSION_COOKIE,
  clearSessionCookie,
  countAdminUsers,
  createSession,
  csrfTokenForSession,
  csrfTokenValid,
  deleteExpiredSessions,
  deleteSession,
  ensureAdminAuthTables,
  getAdminUserByEmail,
  getSession,
  isValidEmail,
  normalizeEmail,
  parseCookies,
  sessionCookie,
  verifyPassword,
} from "./auth.mjs";

export const VERSION = "1.20.2";
export const SERVICE = "synthesis-control";

const PLATFORMS = new Set(["web", "android", "ios", "desktop", "unknown"]);
const COUNTRIES = new Set(["CZ", "SK"]);
const PRODUCT_ID_RE = /^[A-Z][A-Z0-9_-]{1,63}$/;
const FEATURE_KEY_RE = /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/;
const ENTITLEMENT_RE = /^[a-z0-9][a-z0-9._-]{0,127}$/;
const UUID_RE =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const APP_VERSION_RE = /^[0-9A-Za-z][0-9A-Za-z.+\-_]{0,31}$/;
const MAX_BODY_BYTES = 16 * 1024;

const SEED_PRODUCT = {
  productId: "BEZPECNE_SE_SAMEM",
  name: "Bezpečně se Samem",
  entitlements: ["sam.training.core"],
  features: [
    {
      key: "safetyExit",
      name: "Bezpečnostní východ z tréninku",
      description: "Potvrzení bezpečí před zahájením cvičného hovoru.",
      defaultEnabled: false,
      sensitive: true,
    },
    {
      key: "freeCall",
      name: "Volný hovor",
      description: "Volný cvičný hovor s dispečerem mimo scénáře. Citlivé: generativní AI, výchozí vypnuto do odborné revize a retestu.",
      defaultEnabled: false,
      sensitive: true,
    },
    {
      key: "serverAi",
      name: "Serverová AI",
      description: "AI dispečer přes server. Citlivé: data odcházejí ze zařízení.",
      defaultEnabled: true,
      sensitive: true,
    },
    {
      key: "sync",
      name: "Synchronizace",
      description: "Synchronizace profilů a pokroku mezi zařízeními (se souhlasem).",
      defaultEnabled: true,
      sensitive: false,
    },
    {
      key: "feedback",
      name: "Zpětná vazba",
      description: "Odesílání podnětů a připomínek rodičů.",
      defaultEnabled: true,
      sensitive: false,
    },
    {
      key: "vault",
      name: "Šifrovaný trezor",
      description: "E2E šifrovaný trezor API klíčů a záznamů hovorů. Citlivé: výchozí vypnuto, zapnout až po revizi.",
      defaultEnabled: false,
      sensitive: true,
    },
    {
      key: "extendedSync",
      name: "Rozšířená synchronizace",
      description: "Synchronizace omalovánek a stavu průvodců. Citlivé: výchozí vypnuto.",
      defaultEnabled: false,
      sensitive: true,
    },
    {
      key: "registration",
      name: "Registrace účtu rodiče",
      description: "Zakládání nových účtů rodičů. Citlivé: řídí přístup do služby.",
      defaultEnabled: true,
      sensitive: true,
    },
  ],
};

function nowIso() {
  return new Date().toISOString();
}

function b64url(buf) {
  return Buffer.from(buf).toString("base64url");
}

function timingSafeStringEqual(a, b) {
  const ha = createHash("sha256").update(String(a)).digest();
  const hb = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

function isPlainObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

// ---------------------------------------------------------------- DB

function openDb(dbPath) {
  if (dbPath !== ":memory:") {
    mkdirSync(dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS products (
      product_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      entitlements_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS features (
      product_id TEXT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
      key TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      default_enabled INTEGER NOT NULL DEFAULT 1,
      enabled INTEGER NOT NULL DEFAULT 1,
      sensitive INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT,
      version INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (product_id, key)
    );
    CREATE TABLE IF NOT EXISTS installations (
      license_id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(product_id),
      installation_id TEXT NOT NULL,
      edition TEXT NOT NULL DEFAULT 'COMMUNITY',
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')),
      app_version TEXT,
      platform TEXT,
      country TEXT,
      issued_at TEXT NOT NULL,
      first_seen_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      UNIQUE (product_id, installation_id)
    );
    CREATE INDEX IF NOT EXISTS idx_installations_product
      ON installations(product_id, last_seen_at);
    CREATE TABLE IF NOT EXISTS audit (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      product_id TEXT,
      license_id TEXT,
      feature_key TEXT,
      detail_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  // Migrace 1.19.2 (QA-002): potvrzený stav nese čas změny a
  // verzi řádku pro detekci souběžného administrátora.
  const cols = db.prepare("PRAGMA table_info(features)").all().map((r) => r.name);
  if (!cols.includes("updated_at")) db.exec("ALTER TABLE features ADD COLUMN updated_at TEXT");
  if (!cols.includes("version")) {
    db.exec("ALTER TABLE features ADD COLUMN version INTEGER NOT NULL DEFAULT 1");
  }
  // Migrace 1.20.0: admin účty a serverové session (idempotentní).
  ensureAdminAuthTables(db);
  return db;
}

function seedProduct(db) {
  const existing = db
    .prepare("SELECT product_id FROM products WHERE product_id = ?")
    .get(SEED_PRODUCT.productId);
  if (existing) {
    // Doplnit chybějící seed funkce (starší DB), stav existujících
    // řádků se nikdy nepřepisuje. Backend resolver vyžaduje úplnou
    // odpověď; chybějící klíč by citlivé funkce zavřel.
    const ins = db.prepare(
      `INSERT OR IGNORE INTO features
         (product_id, key, name, description, default_enabled, enabled, sensitive)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const f of SEED_PRODUCT.features) {
      ins.run(
        SEED_PRODUCT.productId, f.key, f.name, f.description,
        f.defaultEnabled ? 1 : 0, f.defaultEnabled ? 1 : 0, f.sensitive ? 1 : 0,
      );
    }
    return;
  }
  db.prepare(
    "INSERT INTO products (product_id, name, entitlements_json, created_at) VALUES (?, ?, ?, ?)",
  ).run(
    SEED_PRODUCT.productId,
    SEED_PRODUCT.name,
    JSON.stringify(SEED_PRODUCT.entitlements),
    nowIso(),
  );
  const ins = db.prepare(
    `INSERT INTO features
       (product_id, key, name, description, default_enabled, enabled, sensitive)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const f of SEED_PRODUCT.features) {
    ins.run(
      SEED_PRODUCT.productId,
      f.key,
      f.name,
      f.description,
      f.defaultEnabled ? 1 : 0,
      f.defaultEnabled ? 1 : 0,
      f.sensitive ? 1 : 0,
    );
  }
}

// ------------------------------------------------------- podpisový klíč

function loadOrCreateKeys(db, privateKeyPemFromEnv) {
  let privateKey;
  let generated = false;
  if (privateKeyPemFromEnv) {
    // Env proměnná smí obsahovat doslovné "\n" místo skutečných řádků.
    const pem = String(privateKeyPemFromEnv).replace(/\\n/g, "\n");
    privateKey = createPrivateKey(pem);
  } else {
    const row = db
      .prepare("SELECT value FROM meta WHERE key = 'license_private_key_pem'")
      .get();
    if (row) {
      privateKey = createPrivateKey(row.value);
    } else {
      const pair = generateKeyPairSync("ed25519");
      privateKey = pair.privateKey;
      const pem = privateKey.export({ type: "pkcs8", format: "pem" });
      db.prepare("INSERT INTO meta (key, value) VALUES (?, ?)").run(
        "license_private_key_pem",
        pem,
      );
      generated = true;
    }
  }
  if (privateKey.asymmetricKeyType !== "ed25519") {
    throw new Error("CONTROL_LICENSE_PRIVATE_KEY musí být Ed25519 klíč (PEM).");
  }
  const publicKey = createPublicKey(privateKey);
  const publicKeyJwk = publicKey.export({ format: "jwk" });
  return { privateKey, publicKey, publicKeyJwk, generated };
}

// ---------------------------------------------------------------- app

export function createApp(options = {}) {
  const dbPath =
    options.dbPath ?? process.env.CONTROL_DB_PATH ?? "./data/synthesis-control.sqlite";
  const adminToken = options.adminToken ?? process.env.CONTROL_ADMIN_TOKEN ?? null;
  // CORS jen pro povolené originy produktů (Sam běží na jiném originu
  // než control.tatovacesta.cz), nikdy *. Bez credentials/cookies.
  const corsOrigins = new Set(
    (options.corsOrigins ??
      (process.env.CONTROL_CORS_ORIGINS ?? "https://zachranar.tatovacesta.cz").split(","))
      .map((o) => String(o).trim())
      .filter(Boolean),
  );
  const retentionDays = Number(
    options.retentionDays ?? process.env.CONTROL_RETENTION_DAYS ?? 180,
  );
  const rateLimits = {
    activate: options.rateLimits?.activate ?? 60,
    heartbeat: options.rateLimits?.heartbeat ?? 240,
    windowMs: options.rateLimits?.windowMs ?? 60_000,
  };
  // Přihlášení administrátora: session cookie + CSRF. Secure cookie
  // je výchozí; vypnout ji smí jen lokální vývoj bez HTTPS
  // (CONTROL_COOKIE_SECURE=false), v produkci za Caddy nikdy.
  const cookieSecure =
    options.cookieSecure ??
    (process.env.CONTROL_COOKIE_SECURE === undefined
      ? true
      : process.env.CONTROL_COOKIE_SECURE !== "false");
  const sessionTtlHours = Number(
    options.sessionTtlHours ?? process.env.CONTROL_SESSION_TTL_HOURS ?? 12,
  );
  const sessionTtlMs =
    options.sessionTtlMs ??
    (Number.isFinite(sessionTtlHours) && sessionTtlHours >= 1 && sessionTtlHours <= 168
      ? sessionTtlHours * 3_600_000
      : DEFAULT_SESSION_TTL_MS);
  // Rate limit přihlášení: kombinace účet+IP zamyká nejdřív (útočník
  // z jedné IP nezamkne účet majiteli z jiné IP), k tomu strop na IP
  // a vysoký globální strop na účet proti distribuovanému hádání.
  const loginLimits = {
    accountIpMax: options.loginRateLimit?.accountIpMax ?? 5,
    ipMax: options.loginRateLimit?.ipMax ?? 20,
    accountMax: options.loginRateLimit?.accountMax ?? 50,
    windowMs: options.loginRateLimit?.windowMs ?? 15 * 60_000,
    lockMs: options.loginRateLimit?.lockMs ?? 15 * 60_000,
  };

  const db = openDb(dbPath);
  seedProduct(db);
  const keys = loadOrCreateKeys(
    db,
    options.privateKeyPem ?? process.env.CONTROL_LICENSE_PRIVATE_KEY ?? null,
  );
  if (keys.generated) {
    console.warn(
      "[synthesis-control] VAROVÁNÍ: CONTROL_LICENSE_PRIVATE_KEY není nastaven, " +
        "podpisový klíč byl vygenerován a uložen do DB. Zálohuj DB, nebo klíč " +
        "předej přes env (viz README). Privátní klíč se nikam nevypisuje.",
    );
  }

  // Rate limit v paměti; klíčem je hash IP, surová IP se nedrží ani neloguje.
  const buckets = new Map();
  function rateLimited(kind, req) {
    const limit = rateLimits[kind];
    if (!limit || limit <= 0) return false;
    const ipHash = createHash("sha256")
      .update(String(req.socket?.remoteAddress ?? "unknown"))
      .digest("hex");
    const key = `${kind}:${ipHash}`;
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + rateLimits.windowMs };
      buckets.set(key, bucket);
      if (buckets.size > 10_000) {
        for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
      }
    }
    bucket.count += 1;
    return bucket.count > limit;
  }

  function audit(action, { productId = null, licenseId = null, featureKey = null, detail = {} } = {}) {
    db.prepare(
      `INSERT INTO audit (action, product_id, license_id, feature_key, detail_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(action, productId, licenseId, featureKey, JSON.stringify(detail), nowIso());
  }

  function cleanupRetention() {
    const cutoff = new Date(Date.now() - retentionDays * 86_400_000).toISOString();
    const res = db
      .prepare("DELETE FROM installations WHERE last_seen_at < ?")
      .run(cutoff);
    deleteExpiredSessions(db);
    return Number(res.changes ?? 0);
  }

  // Neúspěšná přihlášení v paměti (klíče jsou hash IP a normalizovaný
  // e-mail; surová IP se nedrží ani neloguje, heslo nikdy).
  const loginFailures = new Map(); // klíč -> { times: number[], lockedUntil }
  function ipHashOf(req) {
    return createHash("sha256")
      .update(String(req.socket?.remoteAddress ?? "unknown"))
      .digest("hex");
  }
  function loginKeys(req, email) {
    const ip = ipHashOf(req);
    return [
      { key: `pair:${email}:${ip}`, max: loginLimits.accountIpMax },
      { key: `ip:${ip}`, max: loginLimits.ipMax },
      { key: `account:${email}`, max: loginLimits.accountMax },
    ];
  }
  // Vrací počet sekund do odemčení, nebo 0 když pokus smí proběhnout.
  function loginLockedFor(req, email) {
    const now = Date.now();
    let retryAfter = 0;
    for (const { key } of loginKeys(req, email)) {
      const entry = loginFailures.get(key);
      if (entry && entry.lockedUntil > now) {
        retryAfter = Math.max(retryAfter, Math.ceil((entry.lockedUntil - now) / 1000));
      }
    }
    return retryAfter;
  }
  // Zaznamená neúspěch; vrací true, když tím právě vznikl zámek.
  function recordLoginFailure(req, email) {
    const now = Date.now();
    let lockedNow = false;
    for (const { key, max } of loginKeys(req, email)) {
      let entry = loginFailures.get(key);
      if (!entry) {
        entry = { times: [], lockedUntil: 0 };
        loginFailures.set(key, entry);
      }
      entry.times = entry.times.filter((t) => now - t < loginLimits.windowMs);
      entry.times.push(now);
      if (entry.times.length >= max && entry.lockedUntil <= now) {
        entry.lockedUntil = now + loginLimits.lockMs;
        entry.times = [];
        lockedNow = true;
      }
    }
    if (loginFailures.size > 10_000) {
      for (const [k, v] of loginFailures) {
        if (v.lockedUntil <= now && v.times.every((t) => now - t >= loginLimits.windowMs)) {
          loginFailures.delete(k);
        }
      }
    }
    return lockedNow;
  }
  function clearLoginFailures(req, email) {
    const ip = ipHashOf(req);
    loginFailures.delete(`pair:${email}:${ip}`);
    loginFailures.delete(`account:${email}`);
    // IP záznam zůstává: úspěch jednoho účtu nemaže pokusy na jiné.
  }
  cleanupRetention();
  const retentionTimer = setInterval(() => {
    try {
      cleanupRetention();
    } catch {
      // Retence nesmí shodit službu; příští běh to zkusí znovu.
    }
  }, 86_400_000);
  retentionTimer.unref?.();

  // ---------------------------------------------------------- doména

  function getProduct(productId) {
    const row = db
      .prepare("SELECT * FROM products WHERE product_id = ?")
      .get(productId);
    if (!row) return null;
    return {
      productId: row.product_id,
      name: row.name,
      entitlements: JSON.parse(row.entitlements_json || "[]"),
      createdAt: row.created_at,
    };
  }

  function listFeatures(productId) {
    return db
      .prepare("SELECT * FROM features WHERE product_id = ? ORDER BY key")
      .all(productId)
      .map((r) => ({
        key: r.key,
        name: r.name,
        description: r.description,
        defaultEnabled: Boolean(r.default_enabled),
        enabled: Boolean(r.enabled),
        sensitive: Boolean(r.sensitive),
        updatedAt: r.updated_at ?? null,
        version: Number(r.version ?? 1),
      }));
  }

  function featuresMap(productId) {
    const map = {};
    for (const f of listFeatures(productId)) map[f.key] = f.enabled;
    return map;
  }

  function licenseView(row, product) {
    return {
      licenseId: row.license_id,
      productId: row.product_id,
      edition: row.edition,
      entitlements: product.entitlements,
      issuedAt: row.issued_at,
      expiresAt: null,
      status: row.status,
    };
  }

  function issueLicenseKey(row, product) {
    const payload = {
      license_id: row.license_id,
      instance_id: row.installation_id,
      product_id: row.product_id,
      edition: row.edition,
      entitlements: product.entitlements,
      issued_at: row.issued_at,
      expires_at: null,
    };
    const payloadB64 = b64url(JSON.stringify(payload));
    const sig = cryptoSign(null, Buffer.from(payloadB64), keys.privateKey);
    return `${payloadB64}.${b64url(sig)}`;
  }

  // Ověří podpis tokenu a vazbu na záznam v DB.
  // Vrací { row, product } nebo { error, status }.
  function verifyBearer(req) {
    const header = req.headers.authorization ?? "";
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match) return { error: "missing_token", status: 401 };
    const token = match[1].trim();
    const parts = token.split(".");
    if (parts.length !== 2) return { error: "invalid_token", status: 401 };
    const [payloadB64, sigB64] = parts;
    let valid = false;
    try {
      valid = cryptoVerify(
        null,
        Buffer.from(payloadB64),
        keys.publicKey,
        Buffer.from(sigB64, "base64url"),
      );
    } catch {
      valid = false;
    }
    if (!valid) return { error: "invalid_token", status: 401 };
    let payload;
    try {
      payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    } catch {
      return { error: "invalid_token", status: 401 };
    }
    if (
      !isPlainObject(payload) ||
      typeof payload.license_id !== "string" ||
      typeof payload.instance_id !== "string" ||
      typeof payload.product_id !== "string"
    ) {
      return { error: "invalid_token", status: 401 };
    }
    const row = db
      .prepare("SELECT * FROM installations WHERE license_id = ?")
      .get(payload.license_id);
    if (
      !row ||
      row.installation_id !== payload.instance_id ||
      row.product_id !== payload.product_id
    ) {
      return { error: "unknown_license", status: 401 };
    }
    const product = getProduct(row.product_id);
    if (!product) return { error: "unknown_license", status: 401 };
    return { row, product, payload };
  }

  function touchInstallation(row, body) {
    const sets = ["last_seen_at = ?"];
    const params = [nowIso()];
    if (body.appVersion !== undefined) {
      sets.push("app_version = ?");
      params.push(body.appVersion);
    }
    if (body.platform !== undefined) {
      sets.push("platform = ?");
      params.push(body.platform);
    }
    // Země se mění jen tehdy, když je v požadavku výslovně uvedená
    // (včetně null = uživatel volbu zrušil). Bez volby se nic neukládá.
    if (Object.hasOwn(body, "country")) {
      sets.push("country = ?");
      params.push(body.country);
    }
    params.push(row.license_id);
    db.prepare(`UPDATE installations SET ${sets.join(", ")} WHERE license_id = ?`).run(
      ...params,
    );
    return db
      .prepare("SELECT * FROM installations WHERE license_id = ?")
      .get(row.license_id);
  }

  // ---------------------------------------------------------- validace

  function validateClientFields(body, { requireAll }) {
    if (!isPlainObject(body)) return "invalid_body";
    if (requireAll || body.appVersion !== undefined) {
      if (typeof body.appVersion !== "string" || !APP_VERSION_RE.test(body.appVersion)) {
        return "invalid_app_version";
      }
    }
    if (requireAll || body.platform !== undefined) {
      if (!PLATFORMS.has(body.platform)) return "invalid_platform";
    }
    if (Object.hasOwn(body, "country") && body.country !== null) {
      if (!COUNTRIES.has(body.country)) return "invalid_country";
    }
    return null;
  }

  // ---------------------------------------------------------- HTTP

  function corsHeaders(req) {
    const origin = req?.headers?.origin;
    if (typeof origin !== "string" || !corsOrigins.has(origin)) return {};
    return {
      "access-control-allow-origin": origin,
      vary: "Origin",
    };
  }

  function sendJson(res, status, obj, req = null, extraHeaders = {}) {
    const data = JSON.stringify(obj);
    res.writeHead(status, {
      "content-type": "application/json; charset=utf-8",
      "content-length": Buffer.byteLength(data),
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "x-frame-options": "DENY",
      ...corsHeaders(req ?? res._req),
      ...extraHeaders,
    });
    res.end(data);
  }

  function fail(res, status, error, extra = {}, extraHeaders = {}) {
    sendJson(res, status, { ok: false, error, ...extra }, null, extraHeaders);
  }

  async function readBody(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        const err = new Error("body_too_large");
        err.status = 413;
        throw err;
      }
      chunks.push(chunk);
    }
    const raw = Buffer.concat(chunks).toString("utf8").trim();
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch {
      const err = new Error("invalid_json");
      err.status = 400;
      throw err;
    }
  }

  // Autentizace administrátora, dvě cesty:
  // 1) session cookie po přihlášení e-mail + heslo (běžná cesta, UI),
  // 2) hlavička x-control-admin-token (nouzový serverový fallback pro
  //    curl ze serveru; v UI se nenabízí). Vlastní hlavička sama o sobě
  //    chrání před CSRF, proto token cesta CSRF token nevyžaduje.
  function authenticateAdmin(req) {
    const presented = req.headers["x-control-admin-token"];
    if (
      adminToken &&
      typeof presented === "string" &&
      timingSafeStringEqual(presented, adminToken)
    ) {
      return { kind: "token", email: null, actor: "admin-token" };
    }
    const cookies = parseCookies(req.headers.cookie);
    const sessionToken = cookies[SESSION_COOKIE];
    if (sessionToken) {
      const found = getSession(db, sessionToken);
      if (found) {
        return {
          kind: "session",
          email: found.user.email,
          actor: found.user.email,
          userId: found.user.id,
          sessionToken,
          expiresAt: found.session.expiresAt,
        };
      }
    }
    return null;
  }

  // Obrana do hloubky pro cookie mutace: prohlížeč posílá Origin
  // u POST; cizí origin (nebo Sec-Fetch-Site cross-site) odmítneme
  // ještě před CSRF kontrolou. Klienti bez Origin (curl) procházejí,
  // ty chrání CSRF token / admin token.
  function crossSiteRequest(req) {
    const fetchSite = req.headers["sec-fetch-site"];
    if (typeof fetchSite === "string" && fetchSite !== "same-origin" && fetchSite !== "none") {
      return true;
    }
    const origin = req.headers.origin;
    if (typeof origin === "string" && origin) {
      try {
        return new URL(origin).host !== String(req.headers.host ?? "");
      } catch {
        return true;
      }
    }
    return false;
  }

  // Vrací auth kontext, nebo null (odpověď už odeslaná).
  function requireAdmin(req, res, { mutation = false } = {}) {
    const auth = authenticateAdmin(req);
    if (!auth) {
      if (!adminToken && countAdminUsers(db) === 0) {
        fail(res, 503, "admin_not_configured");
      } else {
        fail(res, 401, "unauthorized");
      }
      return null;
    }
    if (mutation && auth.kind === "session") {
      if (crossSiteRequest(req)) {
        fail(res, 403, "cross_site_forbidden");
        return null;
      }
      if (!csrfTokenValid(auth.sessionToken, req.headers["x-csrf-token"])) {
        fail(res, 403, "csrf_failed");
        return null;
      }
    }
    req._adminAuth = auth;
    return auth;
  }

  async function handle(req, res) {
    const url = new URL(req.url ?? "/", "http://localhost");
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = req.method ?? "GET";
    const seg = path.split("/").filter(Boolean).map(decodeURIComponent);
    res._req = req;

    // CORS preflight pro klientské API z originu produktu.
    if (method === "OPTIONS" && seg[0] === "v1") {
      const origin = req.headers.origin;
      if (typeof origin !== "string" || !corsOrigins.has(origin)) {
        return fail(res, 403, "origin_not_allowed");
      }
      res.writeHead(204, {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
        "access-control-allow-headers": "content-type, authorization",
        "access-control-max-age": "86400",
        vary: "Origin",
        "cache-control": "no-store",
      });
      return res.end();
    }

    // ---- veřejné
    if (method === "GET" && path === "/healthz") {
      return sendJson(res, 200, { ok: true, service: SERVICE, version: VERSION });
    }

    if (method === "GET" && path === "/v1/public-key") {
      return sendJson(res, 200, { ok: true, publicKeyJwk: keys.publicKeyJwk });
    }

    if (method === "GET" && seg.length === 4 && seg[0] === "v1" && seg[1] === "products" && seg[3] === "features") {
      const product = getProduct(seg[2]);
      if (!product) return fail(res, 404, "unknown_product");
      const feats = listFeatures(product.productId);
      return sendJson(res, 200, {
        ok: true,
        productId: product.productId,
        features: featuresMap(product.productId),
        featuresUpdatedAt: feats.reduce(
          (max, f) => (f.updatedAt && (!max || f.updatedAt > max) ? f.updatedAt : max),
          null,
        ),
        serverTime: nowIso(),
      });
    }

    if (method === "POST" && path === "/v1/installations/activate") {
      if (rateLimited("activate", req)) return fail(res, 429, "rate_limited");
      const body = await readBody(req);
      if (!isPlainObject(body)) return fail(res, 400, "invalid_body");
      if (typeof body.productId !== "string" || !PRODUCT_ID_RE.test(body.productId)) {
        return fail(res, 400, "invalid_product_id");
      }
      if (typeof body.installationId !== "string" || !UUID_RE.test(body.installationId)) {
        return fail(res, 400, "invalid_installation_id");
      }
      const fieldError = validateClientFields(body, { requireAll: true });
      if (fieldError) return fail(res, 400, fieldError);
      const product = getProduct(body.productId);
      if (!product) return fail(res, 404, "unknown_product");

      let row = db
        .prepare(
          "SELECT * FROM installations WHERE product_id = ? AND installation_id = ?",
        )
        .get(body.productId, body.installationId);
      if (row && row.status === "revoked") {
        return fail(res, 403, "installation_revoked", { status: "revoked" });
      }
      if (!row) {
        const ts = nowIso();
        // ID v duchu Synthesis: čitelný prefix typu + UUID instance.
        const licenseId =
          body.productId === "BEZPECNE_SE_SAMEM"
            ? `SYN-SAM-LICENSE-${randomUUID()}`
            : `SYN-${body.productId}-LICENSE-${randomUUID()}`;
        db.prepare(
          `INSERT INTO installations
             (license_id, product_id, installation_id, edition, status,
              app_version, platform, country, issued_at, first_seen_at, last_seen_at)
           VALUES (?, ?, ?, 'COMMUNITY', 'active', ?, ?, ?, ?, ?, ?)`,
        ).run(
          licenseId,
          body.productId,
          body.installationId,
          body.appVersion,
          body.platform,
          Object.hasOwn(body, "country") ? body.country : null,
          ts,
          ts,
          ts,
        );
        row = db
          .prepare("SELECT * FROM installations WHERE license_id = ?")
          .get(licenseId);
      } else {
        // Idempotentní: stejná licence, jen aktualizace last_seen/version/…
        row = touchInstallation(row, body);
      }
      return sendJson(res, 200, {
        ok: true,
        license: licenseView(row, product),
        licenseKey: issueLicenseKey(row, product),
        publicKeyJwk: keys.publicKeyJwk,
        features: featuresMap(product.productId),
        serverTime: nowIso(),
      });
    }

    if (method === "POST" && path === "/v1/installations/heartbeat") {
      if (rateLimited("heartbeat", req)) return fail(res, 429, "rate_limited");
      const auth = verifyBearer(req);
      if (auth.error) return fail(res, auth.status, auth.error);
      if (auth.row.status === "revoked") {
        return fail(res, 403, "installation_revoked", { status: "revoked" });
      }
      const body = await readBody(req);
      const fieldError = validateClientFields(body, { requireAll: false });
      if (fieldError) return fail(res, 400, fieldError);
      const row = touchInstallation(auth.row, body);
      return sendJson(res, 200, {
        ok: true,
        license: licenseView(row, auth.product),
        features: featuresMap(auth.product.productId),
        serverTime: nowIso(),
      });
    }

    if (method === "DELETE" && path === "/v1/installations/me") {
      const auth = verifyBearer(req);
      if (auth.error) return fail(res, auth.status, auth.error);
      // Právo na výmaz platí i pro zneplatněnou instalaci.
      db.prepare("DELETE FROM installations WHERE license_id = ?").run(
        auth.row.license_id,
      );
      return sendJson(res, 200, { ok: true });
    }

    // ---- admin UI: bez platné session přihlašovací formulář,
    // s platnou session administrace přepínačů/licencí.
    if (method === "GET" && path === "/admin") {
      const auth = authenticateAdmin(req);
      res.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "content-security-policy":
          "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; " +
          "connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
        "x-frame-options": "DENY",
        "permissions-policy": "camera=(), microphone=(), geolocation=()",
      });
      return res.end(auth?.kind === "session" ? ADMIN_HTML : LOGIN_HTML);
    }

    // ---- přihlášení administrátora (žádná veřejná registrace;
    // účet zakládá jen serverové CLI src/create-admin.mjs)
    if (method === "POST" && path === "/v1/admin/login") {
      if (crossSiteRequest(req)) return fail(res, 403, "cross_site_forbidden");
      const body = await readBody(req).catch(() => null);
      const email = normalizeEmail(isPlainObject(body) ? body.email : "");
      const password =
        isPlainObject(body) && typeof body.password === "string" ? body.password : "";
      const retryAfter = loginLockedFor(req, email);
      if (retryAfter > 0) {
        return fail(res, 429, "too_many_attempts", { retryAfter }, {
          "retry-after": String(retryAfter),
        });
      }
      // Generická chyba pro neznámý e-mail i špatné heslo; neznámý
      // účet ověřuje proti dummy hashi (stejný čas, žádný oracle).
      const user =
        isValidEmail(email) && password.length <= MAX_PASSWORD_LENGTH
          ? getAdminUserByEmail(db, email)
          : null;
      const passwordOk =
        password.length > 0 &&
        password.length <= MAX_PASSWORD_LENGTH &&
        (await verifyPassword(password, user?.password_hash ?? DUMMY_PASSWORD_HASH));
      if (!user || !passwordOk) {
        const lockedNow = recordLoginFailure(req, email);
        audit("admin_login_failed", {
          detail: { email: isValidEmail(email) ? email : null },
        });
        if (lockedNow) {
          audit("admin_login_locked", {
            detail: { email: isValidEmail(email) ? email : null },
          });
        }
        return fail(res, 401, "invalid_credentials");
      }
      clearLoginFailures(req, email);
      deleteExpiredSessions(db);
      const session = createSession(db, user.id, sessionTtlMs);
      db.prepare("UPDATE admin_users SET last_login_at = ? WHERE id = ?").run(
        nowIso(),
        user.id,
      );
      audit("admin_login_success", { detail: { email: user.email } });
      return sendJson(
        res,
        200,
        {
          ok: true,
          email: user.email,
          csrfToken: session.csrfToken,
          expiresAt: session.expiresAt,
        },
        null,
        {
          "set-cookie": sessionCookie(session.token, {
            secure: cookieSecure,
            maxAgeSec: sessionTtlMs / 1000,
          }),
        },
      );
    }

    if (method === "POST" && path === "/v1/admin/logout") {
      await readBody(req).catch(() => ({}));
      const auth = authenticateAdmin(req);
      if (auth?.kind === "session") {
        // Odhlášení je mutace: CSRF + same-site jako ostatní.
        if (crossSiteRequest(req)) return fail(res, 403, "cross_site_forbidden");
        if (!csrfTokenValid(auth.sessionToken, req.headers["x-csrf-token"])) {
          return fail(res, 403, "csrf_failed");
        }
        deleteSession(db, auth.sessionToken);
        audit("admin_logout", { detail: { email: auth.email } });
      }
      // Idempotentní: i bez session cookie smažeme.
      return sendJson(res, 200, { ok: true }, null, {
        "set-cookie": clearSessionCookie({ secure: cookieSecure }),
      });
    }

    if (method === "GET" && path === "/v1/admin/session") {
      const auth = authenticateAdmin(req);
      if (!auth) return fail(res, 401, "unauthorized", { authenticated: false });
      return sendJson(res, 200, {
        ok: true,
        authenticated: true,
        via: auth.kind,
        email: auth.email,
        csrfToken:
          auth.kind === "session" ? csrfTokenForSession(auth.sessionToken) : null,
        expiresAt: auth.expiresAt ?? null,
      });
    }

    // ---- admin API
    if (seg[0] === "v1" && seg[1] === "admin") {
      const auth = requireAdmin(req, res, { mutation: method !== "GET" });
      if (!auth) return;

      if (method === "GET" && path === "/v1/admin/overview") {
        const cutoff30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
        const productsCount = db.prepare("SELECT COUNT(*) AS c FROM products").get().c;
        const total = db.prepare("SELECT COUNT(*) AS c FROM installations").get().c;
        const active30 = db
          .prepare(
            "SELECT COUNT(*) AS c FROM installations WHERE last_seen_at >= ? AND status = 'active'",
          )
          .get(cutoff30).c;
        const byProduct = db
          .prepare(
            `SELECT p.product_id AS productId,
                    COUNT(i.license_id) AS installationsTotal,
                    SUM(CASE WHEN i.last_seen_at >= ? AND i.status = 'active'
                             THEN 1 ELSE 0 END) AS installationsActive30d,
                    SUM(CASE WHEN i.status = 'revoked' THEN 1 ELSE 0 END) AS revoked
             FROM products p
             LEFT JOIN installations i ON i.product_id = p.product_id
             GROUP BY p.product_id ORDER BY p.product_id`,
          )
          .all(cutoff30)
          .map((r) => ({
            productId: r.productId,
            installationsTotal: Number(r.installationsTotal ?? 0),
            installationsActive30d: Number(r.installationsActive30d ?? 0),
            revoked: Number(r.revoked ?? 0),
          }));
        const overview = {
          products: Number(productsCount),
          installationsTotal: Number(total),
          installationsActive30d: Number(active30),
          byProduct,
        };
        return sendJson(res, 200, {
          ok: true,
          overview,
          productsCount: overview.products,
          installationsTotal: overview.installationsTotal,
          installationsActive30d: overview.installationsActive30d,
          byProduct,
          serverTime: nowIso(),
        });
      }

      if (method === "GET" && path === "/v1/admin/products") {
        const products = db
          .prepare("SELECT product_id FROM products ORDER BY product_id")
          .all()
          .map((r) => {
            const p = getProduct(r.product_id);
            const counts = db
              .prepare(
                `SELECT COUNT(*) AS total,
                        SUM(CASE WHEN status = 'revoked' THEN 1 ELSE 0 END) AS revoked
                 FROM installations WHERE product_id = ?`,
              )
              .get(p.productId);
            return {
              ...p,
              features: listFeatures(p.productId),
              installationsTotal: Number(counts.total ?? 0),
              revoked: Number(counts.revoked ?? 0),
            };
          });
        return sendJson(res, 200, { ok: true, products, serverTime: nowIso() });
      }

      if (method === "POST" && path === "/v1/admin/products") {
        const body = await readBody(req);
        if (!isPlainObject(body)) return fail(res, 400, "invalid_body");
        if (typeof body.productId !== "string" || !PRODUCT_ID_RE.test(body.productId)) {
          return fail(res, 400, "invalid_product_id");
        }
        if (typeof body.name !== "string" || !body.name.trim() || body.name.length > 120) {
          return fail(res, 400, "invalid_name");
        }
        const entitlements = body.entitlements ?? [];
        if (
          !Array.isArray(entitlements) ||
          entitlements.some((e) => typeof e !== "string" || !ENTITLEMENT_RE.test(e))
        ) {
          return fail(res, 400, "invalid_entitlements");
        }
        const features = body.features ?? [];
        if (!Array.isArray(features) || features.length > 100) {
          return fail(res, 400, "invalid_features");
        }
        const seenKeys = new Set();
        for (const f of features) {
          if (
            !isPlainObject(f) ||
            typeof f.key !== "string" ||
            !FEATURE_KEY_RE.test(f.key) ||
            seenKeys.has(f.key) ||
            typeof f.name !== "string" ||
            !f.name.trim() ||
            f.name.length > 120 ||
            (f.description !== undefined &&
              (typeof f.description !== "string" || f.description.length > 500)) ||
            (f.defaultEnabled !== undefined && typeof f.defaultEnabled !== "boolean") ||
            (f.sensitive !== undefined && typeof f.sensitive !== "boolean")
          ) {
            return fail(res, 400, "invalid_features");
          }
          seenKeys.add(f.key);
        }
        if (getProduct(body.productId)) return fail(res, 409, "product_exists");

        db.exec("BEGIN");
        try {
          db.prepare(
            "INSERT INTO products (product_id, name, entitlements_json, created_at) VALUES (?, ?, ?, ?)",
          ).run(body.productId, body.name.trim(), JSON.stringify(entitlements), nowIso());
          const ins = db.prepare(
            `INSERT INTO features
               (product_id, key, name, description, default_enabled, enabled, sensitive)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
          );
          for (const f of features) {
            const def = f.defaultEnabled ?? true;
            ins.run(
              body.productId,
              f.key,
              f.name.trim(),
              f.description ?? "",
              def ? 1 : 0,
              def ? 1 : 0,
              f.sensitive ? 1 : 0,
            );
          }
          db.exec("COMMIT");
        } catch (err) {
          db.exec("ROLLBACK");
          throw err;
        }
        audit("product_created", {
          productId: body.productId,
          detail: { features: features.map((f) => f.key), actor: auth.actor },
        });
        const product = getProduct(body.productId);
        return sendJson(res, 201, {
          ok: true,
          product: { ...product, features: listFeatures(product.productId) },
        });
      }

      if (method === "GET" && path === "/v1/admin/installations") {
        const productId = url.searchParams.get("productId");
        const activeDaysRaw = url.searchParams.get("activeDays");
        const q = url.searchParams.get("q");
        const limitRaw = Number(url.searchParams.get("limit") ?? 500);
        const limit = Number.isFinite(limitRaw)
          ? Math.min(Math.max(Math.trunc(limitRaw), 1), 1000)
          : 500;
        const where = [];
        const params = [];
        if (productId) {
          where.push("product_id = ?");
          params.push(productId);
        }
        if (activeDaysRaw !== null && activeDaysRaw !== "") {
          const days = Number(activeDaysRaw);
          if (!Number.isFinite(days) || days < 1 || days > 3650) {
            return fail(res, 400, "invalid_active_days");
          }
          where.push("last_seen_at >= ?");
          params.push(new Date(Date.now() - days * 86_400_000).toISOString());
        }
        if (q) {
          where.push(
            "(license_id LIKE ? OR product_id LIKE ? OR app_version LIKE ? OR platform LIKE ? OR country LIKE ?)",
          );
          const like = `%${q}%`;
          params.push(like, like, like, like, like);
        }
        const rows = db
          .prepare(
            `SELECT license_id, product_id, edition, status, app_version, platform,
                    country, first_seen_at, last_seen_at
             FROM installations
             ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
             ORDER BY last_seen_at DESC LIMIT ?`,
          )
          .all(...params, limit);
        // Nikdy token, installation_id ani IP — jen pseudonymní přehled.
        const installations = rows.map((r) => ({
          licenseId: r.license_id,
          productId: r.product_id,
          edition: r.edition,
          status: r.status,
          appVersion: r.app_version,
          platform: r.platform,
          country: r.country,
          firstSeenAt: r.first_seen_at,
          lastSeenAt: r.last_seen_at,
        }));
        return sendJson(res, 200, { ok: true, installations, count: installations.length });
      }

      if (
        method === "POST" &&
        seg.length === 5 &&
        seg[2] === "installations" &&
        (seg[4] === "revoke" || seg[4] === "restore")
      ) {
        await readBody(req).catch(() => ({}));
        const row = db
          .prepare("SELECT * FROM installations WHERE license_id = ?")
          .get(seg[3]);
        if (!row) return fail(res, 404, "unknown_license");
        const status = seg[4] === "revoke" ? "revoked" : "active";
        db.prepare("UPDATE installations SET status = ? WHERE license_id = ?").run(
          status,
          row.license_id,
        );
        audit(seg[4] === "revoke" ? "installation_revoked" : "installation_restored", {
          productId: row.product_id,
          licenseId: row.license_id,
          detail: { actor: auth.actor },
        });
        const updated = db
          .prepare("SELECT * FROM installations WHERE license_id = ?")
          .get(row.license_id);
        return sendJson(res, 200, {
          ok: true,
          license: licenseView(updated, getProduct(row.product_id)),
        });
      }

      if (
        method === "POST" &&
        seg.length === 6 &&
        seg[2] === "products" &&
        seg[4] === "features"
      ) {
        const body = await readBody(req);
        if (!isPlainObject(body) || typeof body.enabled !== "boolean") {
          return fail(res, 400, "invalid_enabled");
        }
        const product = getProduct(seg[3]);
        if (!product) return fail(res, 404, "unknown_product");
        const feature = db
          .prepare("SELECT * FROM features WHERE product_id = ? AND key = ?")
          .get(seg[3], seg[5]);
        if (!feature) return fail(res, 404, "unknown_feature");
        if (
          body.expectedVersion !== undefined &&
          (!Number.isInteger(body.expectedVersion) || body.expectedVersion < 1)
        ) {
          return fail(res, 400, "invalid_expected_version");
        }
        if (
          body.expectedEnabled !== undefined &&
          typeof body.expectedEnabled !== "boolean"
        ) {
          return fail(res, 400, "invalid_expected_enabled");
        }
        // Souběžný admin (QA-002): zastaralý očekávaný stav/verze
        // = konflikt s potvrzeným stavem, žádný tichý přepis.
        const currentVersion = Number(feature.version ?? 1);
        if (
          (body.expectedVersion !== undefined && body.expectedVersion !== currentVersion) ||
          (body.expectedEnabled !== undefined &&
            body.expectedEnabled !== Boolean(feature.enabled))
        ) {
          return fail(res, 409, "feature_conflict", {
            productId: seg[3],
            features: featuresMap(seg[3]),
            feature: listFeatures(seg[3]).find((f) => f.key === seg[5]),
            serverTime: nowIso(),
          });
        }
        if (feature.sensitive && body.confirm !== true) {
          return fail(res, 409, "confirmation_required", { sensitive: true });
        }
        const from = Boolean(feature.enabled);
        const ts = nowIso();
        db.prepare(
          "UPDATE features SET enabled = ?, updated_at = ?, version = version + 1 WHERE product_id = ? AND key = ?",
        ).run(body.enabled ? 1 : 0, ts, seg[3], seg[5]);
        audit("feature_toggled", {
          productId: seg[3],
          featureKey: seg[5],
          detail: {
            from, to: body.enabled, enabled: body.enabled,
            sensitive: Boolean(feature.sensitive), version: currentVersion + 1,
            actor: auth.actor,
          },
        });
        return sendJson(res, 200, {
          ok: true,
          productId: seg[3],
          features: featuresMap(seg[3]),
          feature: listFeatures(seg[3]).find((f) => f.key === seg[5]),
          serverTime: ts,
        });
      }

      if (method === "GET" && path === "/v1/admin/audit") {
        const limitRaw = Number(url.searchParams.get("limit") ?? 200);
        const limit = Number.isFinite(limitRaw)
          ? Math.min(Math.max(Math.trunc(limitRaw), 1), 1000)
          : 200;
        const rows = db
          .prepare("SELECT * FROM audit ORDER BY id DESC LIMIT ?")
          .all(limit);
        return sendJson(res, 200, {
          ok: true,
          audit: rows.map((r) => ({
            id: Number(r.id),
            action: r.action,
            productId: r.product_id,
            licenseId: r.license_id,
            featureKey: r.feature_key,
            detail: JSON.parse(r.detail_json || "{}"),
            createdAt: r.created_at,
          })),
        });
      }

      return fail(res, 404, "not_found");
    }

    return fail(res, 404, "not_found");
  }

  const server = createServer((req, res) => {
    handle(req, res).catch((err) => {
      if (err && typeof err.status === "number") {
        return fail(res, err.status, err.message);
      }
      console.error("[synthesis-control] interní chyba:", err?.message ?? err);
      if (!res.headersSent) fail(res, 500, "internal_error");
      else res.end();
    });
  });

  return {
    server,
    db,
    publicKeyJwk: keys.publicKeyJwk,
    cleanupRetention,
    close() {
      clearInterval(retentionTimer);
      return new Promise((resolve) => {
        server.close(() => {
          try {
            db.close();
          } catch {
            // už zavřeno
          }
          resolve();
        });
        // Testy a shutdown nesmí viset na keep-alive spojeních.
        server.closeAllConnections?.();
      });
    },
  };
}

export function startFromEnv() {
  const port = Number(process.env.PORT ?? 8787);
  const host = process.env.HOST ?? "0.0.0.0";
  const app = createApp();
  app.server.listen(port, host, () => {
    console.log(
      `[synthesis-control] verze ${VERSION} poslouchá na ${host}:${port} ` +
        "(za reverzní proxy, např. control.tatovacesta.cz; služba sama běží na kořeni)",
    );
  });
  for (const signal of ["SIGTERM", "SIGINT"]) {
    process.on(signal, () => {
      app.close().then(() => process.exit(0));
    });
  }
  return app;
}
