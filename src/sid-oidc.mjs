// SiD jako OpenID Provider (Jiří 1. 1. 2027): „Přihlásit se přes SiD“
// podobně jako přes Google, napříč Synthesis. Základ zdarma
// pro CMS uživatele a webmastery; větší množství a firemní
// použití už zdarma nejsou (Jiří 1. 1. 2027 13:22).
//
// Výzkum před implementací (oficiální specifikace):
// - OpenID Connect Core 1.0 §3.1: Authorization Code Flow,
//   scope openid, nonce, ID token validace iss/aud/exp/nonce.
// - OpenID Connect Discovery 1.0: /.well-known/openid-configuration.
// - RFC 7636 PKCE: code_challenge S256, verifier 43–128 znaků.
// - RFC 9700 (OAuth Security BCP): přesná shoda redirect_uri,
//   PKCE pro veřejné klienty (tady povinné pro všechny),
//   žádný implicit/password grant, krátké jednorázové kódy.
//
// Bezpečnostní hranice:
// - redirect_uri jen přesná shoda s registrovanou, žádné wildcardy.
// - Autorizační kód i access token jsou v DB jen jako SHA-256 hash,
//   kód platí 5 minut a použije se právě jednou (atomický UPDATE).
// - Podpis ID tokenu RS256 vlastním klíčem SiD (env
//   SID_OIDC_PRIVATE_KEY_PEM, jinak vygenerovaný do meta tabulky
//   stejně jako licenční klíč; nikdy se neloguje ani nevrací API).
// - sub je pairwise: jiný pseudonym pro každého klienta, interní
//   id účtu se ven nevydává. E-mail jen se scope email a souhlasem.
// - Klientský secret se ukazuje právě jednou, v DB jen hash.
import {
  createHash, createPrivateKey, createPublicKey, generateKeyPairSync,
  randomBytes, randomUUID, sign as cryptoSign, timingSafeEqual,
} from "node:crypto";

export const SID_ISSUER_DEFAULT = "https://sid.tatovacesta.cz";
export const SID_SCOPES = ["openid", "profile", "email"];
export const SID_CODE_TTL_MS = 5 * 60 * 1000;
export const SID_ACCESS_TTL_MS = 60 * 60 * 1000;
export const SID_ID_TOKEN_TTL_SEC = 600;

// Ceník SiD (Jiří 1. 1. 2027): základ zdarma, větší množství
// a firemní účely placené. Limity jsou na vlastníka účtu a
// kalendářní měsíc; MAU = unikátní přihlášení uživatelé.
// Ceny Kč bez DPH, ročně = 10 měsíčních plateb.
export const SID_PLANS = Object.freeze({
  free: { id: "free", name: "Základ zdarma",
    priceMonthlyCzk: 0, priceYearlyCzk: 0, maxClients: 3,
    monthlyActiveUsers: 1000, monthlyLogins: 5000,
    companyUse: false, customBranding: false,
    support: "komunitní" },
  plus: { id: "plus", name: "Plus",
    priceMonthlyCzk: 249, priceYearlyCzk: 2490, maxClients: 10,
    monthlyActiveUsers: 10000, monthlyLogins: 50000,
    companyUse: false, customBranding: true,
    support: "e-mail" },
  business: { id: "business", name: "Firma",
    priceMonthlyCzk: 999, priceYearlyCzk: 9990, maxClients: 50,
    monthlyActiveUsers: 100000, monthlyLogins: 500000,
    companyUse: true, customBranding: true,
    support: "přednostní e-mail" },
  enterprise: { id: "enterprise", name: "Enterprise",
    priceMonthlyCzk: null, priceYearlyCzk: null, maxClients: 500,
    monthlyActiveUsers: 1000000, monthlyLogins: 5000000,
    companyUse: true, customBranding: true,
    support: "dohodnutá" },
});
export function sidPlanCatalog() {
  return Object.values(SID_PLANS).map((x) => ({ ...x,
    currency: "CZK", vatIncluded: false,
    note: x.id === "free"
      ? "Osobní a malé projekty. Firemní použití a vyšší limity vyžadují placený plán."
      : x.id === "enterprise" ? "Cena dohodou podle objemu."
      : "Roční platba = 10 měsíčních." }));
}

// První strany Synthesis: tlačítko „Přihlásit se přes SiD“ na
// projektech. Redirect URI přesné, callback si každý projekt
// dostaví podle veřejné dokumentace (/sid-prihlaseni).
export const SID_FIRST_PARTY_CLIENTS = [
  { clientId: "synthesis-control", name: "SYNTHESIS | Control",
    redirectUris: ["https://control.tatovacesta.cz/auth/sid/callback"],
    logoutUris: ["https://control.tatovacesta.cz/admin"] },
  { clientId: "synthesis-chat", name: "SYNTHESIS | Chat",
    redirectUris: ["https://chat.tatovacesta.cz/auth/sid/callback",
      "https://control.tatovacesta.cz/chat/auth/sid/callback"],
    logoutUris: ["https://chat.tatovacesta.cz/"] },
  { clientId: "synthesis-cms", name: "SYNTHESIS | CMS",
    redirectUris: ["https://cms.tatovacesta.cz/auth/sid/callback",
      "https://cms.tatovacesta.cz/administrace/auth/sid/callback"],
    logoutUris: ["https://cms.tatovacesta.cz/"] },
  { clientId: "tata-ma-pravo", name: "SYNTHESIS | Táta má právo",
    redirectUris: ["https://tatovacesta.cz/auth/sid/callback"],
    logoutUris: ["https://tatovacesta.cz/"] },
  { clientId: "synthesis-mail", name: "SYNTHESIS | Mail",
    redirectUris: ["https://mail.tatovacesta.cz/auth/sid/callback",
      "https://mail.tatovacesta.cz/administrace/auth/sid/callback"],
    logoutUris: ["https://mail.tatovacesta.cz/"] },
  { clientId: "synthesis-status", name: "SYNTHESIS | Status",
    redirectUris: ["https://status.tatovacesta.cz/auth/sid/callback"],
    logoutUris: ["https://status.tatovacesta.cz/"] },
  { clientId: "synthesis-soubory", name: "SYNTHESIS | Soubory",
    redirectUris: ["https://soubory.tatovacesta.cz/auth/sid/callback"],
    logoutUris: ["https://soubory.tatovacesta.cz/"] },
  // Cockpit (Jiří 1. 1. 2027, deadline 17:00): Cockpit [OAuth]
  // umí jen implicit, SiD implicit zakazuje (RFC 9700), proto
  // bridge na sid hostu po code+PKCE vydá 5min access token
  // a přesměruje na Cockpit s #access_token= (fragment).
  { clientId: "synthesis-cockpit", name: "SYNTHESIS | Cockpit",
    redirectUris: ["https://sid.tatovacesta.cz/oauth/cockpit-bridge"],
    logoutUris: ["https://cockpit.tatovacesta.cz/"] },
];

// Týmový allowlist Cockpitu: SiD e-mail -> unix účet. Stejný
// seznam drží /usr/local/libexec/cockpit-auth-sid na VPS;
// práva drží unix skupiny (sofie sudo, ostatní bez sudo).
export const COCKPIT_SID_ALLOWLIST = Object.freeze({
  "sofie@tatovacesta.cz": "sofie",
  "klara@tatovacesta.cz": "klara",
  "tomas@tatovacesta.cz": "tomas",
  "nela@tatovacesta.cz": "nela",
  "lenka@tatovacesta.cz": "lenka",
  "pavel@tatovacesta.cz": "pavel",
});
export const COCKPIT_BRIDGE_TOKEN_TTL_MS = 5 * 60 * 1000;
export function cockpitBridgeUnixUser(email) {
  return COCKPIT_SID_ALLOWLIST[
    String(email ?? "").trim().toLowerCase()] ?? null;
}
// Krátký access token pro Cockpit bearer: v DB jen SHA-256
// hash, TTL 5 minut, scope email pro userinfo mapování.
// Mimo allowlist nevydá nic (fail-closed).
export function issueCockpitBridgeToken(db, account) {
  if (!account || account.status !== "active" ||
      account.merged_into) return null;
  if (!cockpitBridgeUnixUser(account.email)) return null;
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  db.prepare(
    `INSERT INTO sid_oidc_access_tokens
       (token_hash, client_id, account_id, scope, expires_at, created_at)
     VALUES (?, 'synthesis-cockpit', ?, 'openid profile email', ?, ?)`,
  ).run(hash(token), account.id,
    new Date(now + COCKPIT_BRIDGE_TOKEN_TTL_MS).toISOString(),
    new Date(now).toISOString());
  return token;
}

const hash = (v) => createHash("sha256").update(String(v)).digest("hex");
export const sidTokenHash = hash;
const b64urlJson = (o) =>
  Buffer.from(JSON.stringify(o)).toString("base64url");

export function ensureSidOidcTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sid_oidc_clients (
      client_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      owner_account_id TEXT,
      secret_hash TEXT,
      public_client INTEGER NOT NULL DEFAULT 0,
      first_party INTEGER NOT NULL DEFAULT 0,
      redirect_uris_json TEXT NOT NULL DEFAULT '[]',
      logout_uris_json TEXT NOT NULL DEFAULT '[]',
      scopes TEXT NOT NULL DEFAULT 'openid profile email',
      plan TEXT NOT NULL DEFAULT 'free',
      created_at TEXT NOT NULL,
      revoked_at TEXT
    );
    CREATE TABLE IF NOT EXISTS sid_oidc_codes (
      code_hash TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      redirect_uri TEXT NOT NULL,
      scope TEXT NOT NULL,
      nonce TEXT,
      code_challenge TEXT NOT NULL,
      auth_time INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sid_oidc_access_tokens (
      token_hash TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      scope TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sid_oidc_consents (
      account_id TEXT NOT NULL,
      client_id TEXT NOT NULL,
      scope TEXT NOT NULL,
      granted_at TEXT NOT NULL,
      PRIMARY KEY (account_id, client_id)
    );
    CREATE TABLE IF NOT EXISTS sid_developer_subscriptions (
      owner_account_id TEXT PRIMARY KEY,
      plan TEXT NOT NULL DEFAULT 'free',
      status TEXT NOT NULL DEFAULT 'active',
      billing_period TEXT,
      current_period_start TEXT,
      current_period_end TEXT,
      provider TEXT,
      provider_ref TEXT,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sid_billing_checkouts (
      id TEXT PRIMARY KEY,
      owner_account_id TEXT NOT NULL,
      plan TEXT NOT NULL,
      billing_period TEXT NOT NULL,
      amount_czk INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'awaiting_payment',
      provider_ref TEXT,
      created_at TEXT NOT NULL,
      paid_at TEXT,
      expires_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sid_oidc_subjects (
      account_id TEXT NOT NULL,
      client_id TEXT NOT NULL,
      subject TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (account_id, client_id)
    );
  `);
  // Nejlepší z Google Console + Azure Entra (Jiří 1. 1. 2027):
  // branding souhlasné stránky, audience testing/published,
  // test users, expirace secretu. Bez složitostí navíc.
  const cols = db.prepare("PRAGMA table_info(sid_oidc_clients)")
    .all().map((r) => r.name);
  for (const [col, def] of [
    ["homepage", "TEXT"], ["privacy_url", "TEXT"],
    ["terms_url", "TEXT"], ["support_email", "TEXT"],
    ["logo_url", "TEXT"],
    ["status", "TEXT NOT NULL DEFAULT 'testing'"],
    ["test_users_json", "TEXT NOT NULL DEFAULT '[]'"],
    ["secret_expires_at", "TEXT"],
    ["use_type", "TEXT NOT NULL DEFAULT 'personal'"],
  ]) {
    if (!cols.includes(col)) {
      db.exec(`ALTER TABLE sid_oidc_clients ADD COLUMN ${col} ${def}`);
    }
  }
  const ts = new Date().toISOString();
  for (const c of SID_FIRST_PARTY_CLIENTS) {
    db.prepare(
      `INSERT INTO sid_oidc_clients
         (client_id, name, public_client, first_party,
          redirect_uris_json, logout_uris_json, created_at)
       VALUES (?, ?, 1, 1, ?, ?, ?)
       ON CONFLICT(client_id) DO UPDATE SET
         name = excluded.name,
         redirect_uris_json = excluded.redirect_uris_json,
         logout_uris_json = excluded.logout_uris_json,
         first_party = 1, status = 'published', revoked_at = NULL, plan = 'internal', use_type = 'internal'`,
    ).run(c.clientId, c.name, JSON.stringify(c.redirectUris),
      JSON.stringify(c.logoutUris), ts);
  }
}

export function sidIssuer(env = process.env) {
  const raw = String(env.SID_OIDC_ISSUER ?? SID_ISSUER_DEFAULT)
    .replace(/\/+$/, "");
  return /^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[a-z0-9/_-]*)?$/i.test(raw)
    ? raw : SID_ISSUER_DEFAULT;
}

export function sidDiscovery(issuer) {
  return {
    issuer,
    authorization_endpoint: `${issuer}/oauth/authorize`,
    token_endpoint: `${issuer}/oauth/token`,
    userinfo_endpoint: `${issuer}/oauth/userinfo`,
    jwks_uri: `${issuer}/oauth/jwks`,
    revocation_endpoint: `${issuer}/oauth/revoke`,
    end_session_endpoint: `${issuer}/oauth/end-session`,
    registration_endpoint: `${issuer}/v1/sid/developers/clients`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code"],
    subject_types_supported: ["pairwise"],
    id_token_signing_alg_values_supported: ["RS256"],
    scopes_supported: SID_SCOPES,
    token_endpoint_auth_methods_supported:
      ["client_secret_basic", "client_secret_post", "none"],
    code_challenge_methods_supported: ["S256"],
    claims_supported: ["sub", "iss", "aud", "exp", "iat", "auth_time",
      "nonce", "email", "email_verified", "name", "locale",
      "sid_verification_level"],
    ui_locales_supported: ["cs", "sk"],
    service_documentation: `${issuer}/sid-prihlaseni`,
  };
}

let cachedKey = null;
export function sidSigningKey(db, env = process.env) {
  if (cachedKey) return cachedKey;
  let privateKey;
  const fromEnv = env.SID_OIDC_PRIVATE_KEY_PEM;
  if (fromEnv) {
    privateKey = createPrivateKey(
      String(fromEnv).replace(/\\n/g, "\n"));
  } else {
    const row = db.prepare(
      "SELECT value FROM meta WHERE key = 'sid_oidc_private_key_pem'",
    ).get();
    if (row) {
      privateKey = createPrivateKey(row.value);
    } else {
      const pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
      privateKey = pair.privateKey;
      db.prepare("INSERT INTO meta (key, value) VALUES (?, ?)").run(
        "sid_oidc_private_key_pem",
        privateKey.export({ type: "pkcs8", format: "pem" }));
    }
  }
  if (privateKey.asymmetricKeyType !== "rsa") {
    throw new Error("SID_OIDC_PRIVATE_KEY_PEM musí být RSA klíč.");
  }
  const publicKey = createPublicKey(privateKey);
  const jwk = publicKey.export({ format: "jwk" });
  const kid = createHash("sha256")
    .update(`${jwk.n}.${jwk.e}`).digest("base64url").slice(0, 22);
  cachedKey = { privateKey, kid,
    jwks: { keys: [{ ...jwk, kid, use: "sig", alg: "RS256" }] } };
  return cachedKey;
}
// Jen testy: jiná DB = jiný klíč.
export function resetSidSigningKeyCache() { cachedKey = null; }

export function getSidClient(db, clientId) {
  if (typeof clientId !== "string" || !/^[a-z0-9-]{3,64}$/.test(clientId)) {
    return null;
  }
  const row = db.prepare(
    "SELECT * FROM sid_oidc_clients WHERE client_id = ?",
  ).get(clientId);
  if (!row || row.revoked_at) return null;
  return { ...row,
    redirectUris: JSON.parse(row.redirect_uris_json || "[]"),
    logoutUris: JSON.parse(row.logout_uris_json || "[]") };
}

export function validateAuthorizeParams(db, q) {
  const client = getSidClient(db, q.get("client_id") ?? "");
  if (!client) return { error: "invalid_client" };
  const redirectUri = q.get("redirect_uri") ?? "";
  // RFC 9700: přesná shoda, žádný prefix ani wildcard.
  if (!client.redirectUris.includes(redirectUri)) {
    return { error: "invalid_redirect_uri" };
  }
  const fail = (error) => ({ error, client, redirectUri,
    state: q.get("state") ?? "" });
  if (q.get("response_type") !== "code") {
    return fail("unsupported_response_type");
  }
  const scope = (q.get("scope") ?? "").split(/\s+/).filter(Boolean);
  if (!scope.includes("openid") ||
      scope.some((s) => !SID_SCOPES.includes(s))) {
    return fail("invalid_scope");
  }
  const challenge = q.get("code_challenge") ?? "";
  if (q.get("code_challenge_method") !== "S256" ||
      !/^[A-Za-z0-9_-]{43}$/.test(challenge)) {
    return fail("invalid_request_pkce");
  }
  const state = q.get("state") ?? "";
  const nonce = q.get("nonce") ?? "";
  if (state.length < 8 || state.length > 512) return fail("invalid_state");
  if (nonce.length < 8 || nonce.length > 512) return fail("invalid_nonce");
  return { client, redirectUri, scope: scope.join(" "),
    codeChallenge: challenge, state, nonce };
}

export function sidSubject(db, accountId, clientId) {
  const row = db.prepare(
    `SELECT subject FROM sid_oidc_subjects
      WHERE account_id = ? AND client_id = ?`,
  ).get(accountId, clientId);
  if (row) return row.subject;
  const subject = randomUUID();
  db.prepare(
    `INSERT INTO sid_oidc_subjects
       (account_id, client_id, subject, created_at) VALUES (?, ?, ?, ?)`,
  ).run(accountId, clientId, subject, new Date().toISOString());
  return subject;
}

export function issueSidCode(db, { clientId, accountId, redirectUri,
  scope, nonce, codeChallenge, authTime }) {
  const code = randomBytes(32).toString("base64url");
  const now = Date.now();
  db.prepare(
    `INSERT INTO sid_oidc_codes
       (code_hash, client_id, account_id, redirect_uri, scope, nonce,
        code_challenge, auth_time, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(hash(code), clientId, accountId, redirectUri, scope, nonce,
    codeChallenge, authTime,
    new Date(now + SID_CODE_TTL_MS).toISOString(),
    new Date(now).toISOString());
  return code;
}

function timingEq(a, b) {
  const x = createHash("sha256").update(String(a)).digest();
  const y = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(x, y);
}

export function exchangeSidCode(db, { code, clientId, clientSecret,
  redirectUri, codeVerifier, issuer }) {
  const client = getSidClient(db, clientId ?? "");
  if (!client) return { error: "invalid_client", status: 401 };
  if (!client.public_client) {
    if (!clientSecret || !client.secret_hash ||
        !timingEq(hash(clientSecret), client.secret_hash)) {
      return { error: "invalid_client", status: 401 };
    }
  }
  if (!client.first_party &&
      (client.use_type ?? "personal") === "company" &&
      !getSidSubscription(db, client.owner_account_id)
        .planDetail.companyUse) {
    return { error: "upgrade_required", status: 402 };
  }
  if (typeof code !== "string" || code.length < 20) {
    return { error: "invalid_grant", status: 400 };
  }
  if (typeof codeVerifier !== "string" ||
      !/^[A-Za-z0-9\-._~]{43,128}$/.test(codeVerifier)) {
    return { error: "invalid_grant_pkce", status: 400 };
  }
  const row = db.prepare(
    "SELECT * FROM sid_oidc_codes WHERE code_hash = ?",
  ).get(hash(code));
  if (!row || row.client_id !== clientId ||
      row.redirect_uri !== redirectUri ||
      Date.parse(row.expires_at) <= Date.now()) {
    return { error: "invalid_grant", status: 400 };
  }
  const challenge = createHash("sha256").update(codeVerifier)
    .digest("base64url");
  if (!timingEq(challenge, row.code_challenge)) {
    return { error: "invalid_grant_pkce", status: 400 };
  }
  // Jednorázovost atomicky: souběžná výměna projde jen jedna.
  const used = db.prepare(
    `UPDATE sid_oidc_codes SET used_at = ?
      WHERE code_hash = ? AND used_at IS NULL`,
  ).run(new Date().toISOString(), hash(code));
  if (!used.changes) return { error: "invalid_grant", status: 400 };
  const account = db.prepare(
    "SELECT * FROM synthesis_accounts WHERE id = ?",
  ).get(row.account_id);
  if (!account || account.status !== "active" || account.merged_into) {
    return { error: "invalid_grant", status: 400 };
  }
  const accessToken = randomBytes(32).toString("base64url");
  const now = Date.now();
  db.prepare(
    `INSERT INTO sid_oidc_access_tokens
       (token_hash, client_id, account_id, scope, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(hash(accessToken), clientId, account.id, row.scope,
    new Date(now + SID_ACCESS_TTL_MS).toISOString(),
    new Date(now).toISOString());
  const claims = sidClaims(db, account, clientId, row.scope);
  const { privateKey, kid } = sidSigningKey(db);
  const header = b64urlJson({ alg: "RS256", typ: "JWT", kid });
  const payload = b64urlJson({
    iss: issuer, sub: claims.sub, aud: clientId,
    exp: Math.floor(now / 1000) + SID_ID_TOKEN_TTL_SEC,
    iat: Math.floor(now / 1000), auth_time: row.auth_time,
    nonce: row.nonce,
    ...(claims.email ? { email: claims.email,
      email_verified: claims.email_verified } : {}),
    ...(claims.name ? { name: claims.name } : {}),
    locale: account.language ?? "cs",
    sid_verification_level: Number(account.verification_level ?? 0),
  });
  const signature = cryptoSign("sha256",
    Buffer.from(`${header}.${payload}`), privateKey)
    .toString("base64url");
  return {
    access_token: accessToken, token_type: "Bearer",
    expires_in: SID_ACCESS_TTL_MS / 1000, scope: row.scope,
    id_token: `${header}.${payload}.${signature}`,
  };
}

export function sidClaims(db, account, clientId, scope) {
  const scopes = String(scope).split(/\s+/);
  const out = { sub: sidSubject(db, account.id, clientId) };
  if (scopes.includes("email")) {
    out.email = account.email;
    out.email_verified = Number(account.verification_level ?? 0) > 0;
  }
  if (scopes.includes("profile")) {
    try {
      const access = db.prepare(
        "SELECT person_name FROM chat_access WHERE email = ?",
      ).get(account.email);
      if (access?.person_name) out.name = access.person_name;
    } catch { /* chat_access nemusí existovat */ }
    out.locale = account.language ?? "cs";
  }
  out.sid_verification_level = Number(account.verification_level ?? 0);
  return out;
}

export function resolveSidAccessToken(db, token) {
  if (typeof token !== "string" || token.length < 20) return null;
  const row = db.prepare(
    `SELECT t.*, a.email, a.language, a.status, a.merged_into,
            a.verification_level, a.id AS account_row_id
       FROM sid_oidc_access_tokens t
       JOIN synthesis_accounts a ON a.id = t.account_id
      WHERE t.token_hash = ?`,
  ).get(hash(token));
  if (!row || row.revoked_at ||
      Date.parse(row.expires_at) <= Date.now() ||
      row.status !== "active" || row.merged_into) return null;
  return row;
}

export function revokeSidAccessToken(db, token) {
  if (typeof token !== "string" || !token) return false;
  const r = db.prepare(
    `UPDATE sid_oidc_access_tokens SET revoked_at = ?
      WHERE token_hash = ? AND revoked_at IS NULL`,
  ).run(new Date().toISOString(), hash(token));
  return Boolean(r.changes);
}

export function sidConsentGranted(db, accountId, client, scope) {
  if (client.first_party) return true;
  const row = db.prepare(
    `SELECT scope FROM sid_oidc_consents
      WHERE account_id = ? AND client_id = ?`,
  ).get(accountId, client.client_id);
  if (!row) return false;
  const granted = new Set(row.scope.split(/\s+/));
  return scope.split(/\s+/).every((s) => granted.has(s));
}

export function recordSidConsent(db, accountId, clientId, scope) {
  db.prepare(
    `INSERT INTO sid_oidc_consents
       (account_id, client_id, scope, granted_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(account_id, client_id) DO UPDATE SET
       scope = excluded.scope, granted_at = excluded.granted_at`,
  ).run(accountId, clientId, scope, new Date().toISOString());
}


export function getSidSubscription(db, ownerAccountId) {
  const row = db.prepare(
    "SELECT * FROM sid_developer_subscriptions WHERE owner_account_id = ?",
  ).get(ownerAccountId);
  const now = Date.now();
  const paidActive = row && ["active", "trialing"].includes(row.status) &&
    SID_PLANS[row.plan] && row.plan !== "free" &&
    (!row.current_period_end ||
      Date.parse(row.current_period_end) > now);
  const planId = paidActive ? row.plan : "free";
  return {
    ownerAccountId, plan: planId, planDetail: { ...SID_PLANS[planId] },
    status: row ? (paidActive || row.plan === "free"
      ? row.status : "expired") : "active",
    billingPeriod: row?.billing_period ?? null,
    currentPeriodStart: row?.current_period_start ?? null,
    currentPeriodEnd: row?.current_period_end ?? null,
    provider: row?.provider ?? null,
  };
}
export function setSidSubscription(db, { ownerAccountId, plan,
  status = "active", billingPeriod = "monthly", periodEnd = null,
  provider = "manual", providerRef = null }) {
  if (!SID_PLANS[plan]) return { error: "invalid_plan" };
  if (!["active", "trialing", "past_due", "canceled"].includes(status)) {
    return { error: "invalid_subscription_status" };
  }
  if (!["monthly", "yearly"].includes(billingPeriod)) {
    return { error: "invalid_billing_period" };
  }
  const now = new Date();
  const end = periodEnd ?? (plan === "free" ? null
    : new Date(now.getTime() +
      (billingPeriod === "yearly" ? 365 : 30) * 86400000).toISOString());
  db.prepare(
    `INSERT INTO sid_developer_subscriptions
       (owner_account_id, plan, status, billing_period,
        current_period_start, current_period_end, provider,
        provider_ref, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(owner_account_id) DO UPDATE SET
       plan = excluded.plan, status = excluded.status,
       billing_period = excluded.billing_period,
       current_period_start = excluded.current_period_start,
       current_period_end = excluded.current_period_end,
       provider = excluded.provider,
       provider_ref = excluded.provider_ref,
       updated_at = excluded.updated_at`,
  ).run(ownerAccountId, plan, status, billingPeriod,
    now.toISOString(), end, provider, providerRef, now.toISOString());
  db.prepare(
    `UPDATE sid_oidc_clients SET plan = ?
      WHERE owner_account_id = ? AND first_party = 0`,
  ).run(plan, ownerAccountId);
  return getSidSubscription(db, ownerAccountId);
}
export function createSidCheckout(db, { ownerAccountId, plan,
  billingPeriod = "monthly" }, env = process.env) {
  const detail = SID_PLANS[plan];
  if (!detail || plan === "free") return { error: "invalid_plan" };
  if (plan === "enterprise") {
    return { error: "enterprise_contact_required",
      message: "Enterprise cenu domluvíme podle objemu; napiš na podporu SiD." };
  }
  if (!["monthly", "yearly"].includes(billingPeriod)) {
    return { error: "invalid_billing_period" };
  }
  const amountCzk = billingPeriod === "yearly"
    ? detail.priceYearlyCzk : detail.priceMonthlyCzk;
  const id = "sidpay-" + randomBytes(12).toString("base64url")
    .toLowerCase().replace(/[^a-z0-9-]/g, "x");
  const now = Date.now();
  const expiresAt = new Date(now + 7 * 86400000).toISOString();
  db.prepare(
    `INSERT INTO sid_billing_checkouts
       (id, owner_account_id, plan, billing_period, amount_czk,
        created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, ownerAccountId, plan, billingPeriod, amountCzk,
    new Date(now).toISOString(), expiresAt);
  const template = String(env.SID_BILLING_CHECKOUT_URL ?? "");
  const checkoutUrl = /^https:\/\//.test(template)
    ? template.replaceAll("{checkoutId}", encodeURIComponent(id))
        .replaceAll("{plan}", encodeURIComponent(plan))
        .replaceAll("{amountCzk}", String(amountCzk))
    : null;
  return { checkoutId: id, plan, billingPeriod, amountCzk,
    currency: "CZK", vatIncluded: false,
    status: "awaiting_payment", checkoutUrl, expiresAt,
    message: checkoutUrl
      ? "Pokračuj na platební bránu; plán se aktivuje po potvrzení platby."
      : "Objednávka je založená. Platební brána zatím není napojená, plán aktivuje správce po úhradě; do té doby platí limity Základu zdarma." };
}
export function confirmSidCheckout(db, { checkoutId, providerRef = null }) {
  const row = db.prepare(
    "SELECT * FROM sid_billing_checkouts WHERE id = ?",
  ).get(checkoutId);
  if (!row) return { error: "checkout_not_found" };
  if (row.status === "paid") {
    return { alreadyPaid: true, checkoutId,
      subscription: getSidSubscription(db, row.owner_account_id) };
  }
  if (Date.parse(row.expires_at) <= Date.now()) {
    return { error: "checkout_expired" };
  }
  const now = new Date().toISOString();
  const paid = db.prepare(
    `UPDATE sid_billing_checkouts SET status = 'paid', paid_at = ?,
       provider_ref = COALESCE(?, provider_ref)
      WHERE id = ? AND status = 'awaiting_payment'`,
  ).run(now, providerRef, checkoutId);
  if (!paid.changes) return { error: "checkout_not_payable" };
  const subscription = setSidSubscription(db, {
    ownerAccountId: row.owner_account_id, plan: row.plan,
    billingPeriod: row.billing_period, provider: "checkout",
    providerRef: providerRef ?? checkoutId });
  return { alreadyPaid: false, checkoutId, subscription };
}
function monthRange(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(),
    now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(),
    now.getUTCMonth() + 1, 1));
  return { start: start.toISOString(), end: end.toISOString(),
    month: start.toISOString().slice(0, 7) };
}
export function sidUsage(db, ownerAccountId, now = new Date()) {
  const sub = getSidSubscription(db, ownerAccountId);
  const { start, end, month } = monthRange(now);
  const clients = db.prepare(
    `SELECT COUNT(*) AS c FROM sid_oidc_clients
      WHERE owner_account_id = ? AND revoked_at IS NULL
        AND first_party = 0`).get(ownerAccountId).c;
  // Úspěšná přihlášení + platné nevyužité kódy jako rezervace,
  // aby souběžné authorize požadavky limit nepřekročily.
  const row = db.prepare(
    `SELECT COUNT(*) AS logins,
            COUNT(DISTINCT k.account_id) AS mau
       FROM sid_oidc_codes k
       JOIN sid_oidc_clients c ON c.client_id = k.client_id
      WHERE c.owner_account_id = ? AND c.first_party = 0
        AND k.created_at >= ? AND k.created_at < ?
        AND (k.used_at IS NOT NULL OR k.expires_at > ?)`,
  ).get(ownerAccountId, start, end, now.toISOString());
  const limits = sub.planDetail;
  const usage = { month, clients: Number(clients),
    monthlyActiveUsers: Number(row.mau), logins: Number(row.logins) };
  const remaining = {
    clients: Math.max(0, limits.maxClients - usage.clients),
    monthlyActiveUsers: Math.max(0,
      limits.monthlyActiveUsers - usage.monthlyActiveUsers),
    logins: Math.max(0, limits.monthlyLogins - usage.logins) };
  const percent = {
    clients: Math.round(1000 * usage.clients / limits.maxClients) / 10,
    monthlyActiveUsers: Math.round(1000 *
      usage.monthlyActiveUsers / limits.monthlyActiveUsers) / 10,
    logins: Math.round(1000 * usage.logins / limits.monthlyLogins) / 10 };
  return { plan: sub.plan, subscription: sub, limits, usage,
    remaining, percent,
    warning: Math.max(...Object.values(percent)) >= 80,
    upgradeRequired: remaining.clients === 0 ||
      remaining.monthlyActiveUsers === 0 || remaining.logins === 0,
    pricingUrl: `${SID_ISSUER_DEFAULT}/sid-prihlaseni#cenik`,
    consoleUrl: `${SID_ISSUER_DEFAULT}/sid-konzole#cenik` };
}
export function sidLoginGate(db, client, accountId) {
  if (!client || client.first_party || !client.owner_account_id) {
    return { allowed: true, plan: "internal" };
  }
  const billing = sidUsage(db, client.owner_account_id);
  const upgrade = (reason, message) => ({ allowed: false,
    error: "upgrade_required", status: 402, reason, message,
    plan: billing.plan, limits: billing.limits,
    usage: billing.usage, pricingUrl: billing.pricingUrl });
  if ((client.use_type ?? "personal") === "company" &&
      !billing.limits.companyUse) {
    return upgrade("company_plan_required",
      "Firemní použití SiD vyžaduje plán Firma nebo Enterprise.");
  }
  if (billing.usage.logins >= billing.limits.monthlyLogins) {
    return upgrade("monthly_logins_limit",
      "Měsíční limit přihlášení plánu je vyčerpaný; pro větší množství je potřeba vyšší plán.");
  }
  const { start, end } = monthRange();
  const already = db.prepare(
    `SELECT 1 FROM sid_oidc_codes k
       JOIN sid_oidc_clients c ON c.client_id = k.client_id
      WHERE c.owner_account_id = ? AND k.account_id = ?
        AND k.created_at >= ? AND k.created_at < ?
        AND (k.used_at IS NOT NULL OR k.expires_at > ?)
      LIMIT 1`).get(client.owner_account_id, accountId,
      start, end, new Date().toISOString());
  if (!already &&
      billing.usage.monthlyActiveUsers >=
        billing.limits.monthlyActiveUsers) {
    return upgrade("monthly_active_users_limit",
      "Měsíční limit aktivních uživatelů plánu je vyčerpaný; pro větší množství je potřeba vyšší plán.");
  }
  return { allowed: true, plan: billing.plan, billing };
}

// Registrace klienta v základu zdarma (CMS uživatelé a webmasteři).
// Vlastník musí mít SiD účet; secret se vrací právě jednou.
export function registerSidClient(db, { ownerAccountId, name,
  redirectUris, logoutUris = [], publicClient = false,
  useType = "personal" }) {
  const cleanName = String(name ?? "").trim().slice(0, 80);
  if (cleanName.length < 2) return { error: "invalid_name" };
  const validUri = (u) => {
    try {
      const url = new URL(u);
      return url.protocol === "https:" && !url.hash &&
        !url.username && !url.password;
    } catch { return false; }
  };
  if (!Array.isArray(redirectUris) || !redirectUris.length ||
      redirectUris.length > 10 || !redirectUris.every(validUri)) {
    return { error: "invalid_redirect_uris" };
  }
  if (!Array.isArray(logoutUris) || logoutUris.length > 10 ||
      !logoutUris.every(validUri)) {
    return { error: "invalid_logout_uris" };
  }
  if (!["personal", "company"].includes(useType)) {
    return { error: "invalid_use_type" };
  }
  const billing = sidUsage(db, ownerAccountId);
  if (useType === "company" && !billing.limits.companyUse) {
    return { error: "upgrade_required", status: 402,
      reason: "company_plan_required",
      message: "Firemní použití SiD vyžaduje plán Firma nebo Enterprise.",
      plan: billing.plan, pricingUrl: billing.pricingUrl };
  }
  if (billing.usage.clients >= billing.limits.maxClients) {
    return { error: "upgrade_required", status: 402,
      reason: "client_limit",
      message: `Plán ${billing.limits.name} dovoluje ${billing.limits.maxClients} aplikací; pro větší množství je potřeba vyšší plán.`,
      plan: billing.plan, limits: billing.limits,
      usage: billing.usage, pricingUrl: billing.pricingUrl };
  }
  const clientId = "sid-" + randomBytes(9).toString("base64url")
    .toLowerCase().replace(/[^a-z0-9]/g, "x");
  const secret = publicClient ? null
    : randomBytes(32).toString("base64url");
  const secretExpiresAt = secret
    ? new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString()
    : null;
  db.prepare(
    `INSERT INTO sid_oidc_clients
       (client_id, name, owner_account_id, secret_hash, public_client,
        redirect_uris_json, logout_uris_json, plan, status,
        secret_expires_at, use_type, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'testing', ?, ?, ?)`,
  ).run(clientId, cleanName, ownerAccountId,
    secret ? hash(secret) : null, publicClient ? 1 : 0,
    JSON.stringify(redirectUris), JSON.stringify(logoutUris),
    billing.plan, secretExpiresAt, useType, new Date().toISOString());
  return { clientId, clientSecret: secret, secretExpiresAt,
    status: 'testing', name: cleanName,
    redirectUris, logoutUris, plan: billing.plan, useType,
    limits: billing.limits,
    publicClient: Boolean(publicClient) };
}

export function listSidClients(db, ownerAccountId) {
  return db.prepare(
    `SELECT client_id, name, public_client, redirect_uris_json,
            logout_uris_json, scopes, plan, status, homepage, privacy_url,
            terms_url, support_email, logo_url, test_users_json,
            secret_expires_at, use_type, created_at, revoked_at
       FROM sid_oidc_clients WHERE owner_account_id = ?
      ORDER BY created_at`,
  ).all(ownerAccountId).map((r) => ({
    clientId: r.client_id, name: r.name,
    publicClient: Boolean(r.public_client),
    redirectUris: JSON.parse(r.redirect_uris_json || "[]"),
    logoutUris: JSON.parse(r.logout_uris_json || "[]"),
    scopes: r.scopes, plan: r.plan, status: r.status ?? 'testing',
    homepage: r.homepage ?? null, privacyUrl: r.privacy_url ?? null,
    termsUrl: r.terms_url ?? null, supportEmail: r.support_email ?? null,
    logoUrl: r.logo_url ?? null,
    testUsers: JSON.parse(r.test_users_json || '[]'),
    secretExpiresAt: r.secret_expires_at ?? null,
    useType: r.use_type ?? "personal",
    createdAt: r.created_at,
    revokedAt: r.revoked_at,
  }));
}

export function revokeSidClient(db, ownerAccountId, clientId) {
  const r = db.prepare(
    `UPDATE sid_oidc_clients SET revoked_at = ?
      WHERE client_id = ? AND owner_account_id = ?
        AND revoked_at IS NULL AND first_party = 0`,
  ).run(new Date().toISOString(), clientId, ownerAccountId);
  return Boolean(r.changes);
}

export function rotateSidClientSecret(db, ownerAccountId, clientId) {
  const secret = randomBytes(32).toString("base64url");
  const secretExpiresAt =
    new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString();
  const r = db.prepare(
    `UPDATE sid_oidc_clients SET secret_hash = ?, public_client = 0,
       secret_expires_at = ?
      WHERE client_id = ? AND owner_account_id = ?
        AND revoked_at IS NULL AND first_party = 0`,
  ).run(hash(secret), secretExpiresAt, clientId, ownerAccountId);
  return r.changes ? { clientId, clientSecret: secret, secretExpiresAt } : null;
}

// Detailní nastavení klienta (konzole pro webmastery, jako
// Google Console): jméno, redirect/logout URI, scopes.
// Redirect URI dál jen https a přesná shoda při authorize.
export function updateSidClient(db, ownerAccountId, clientId, patch) {
  const row = db.prepare(
    `SELECT * FROM sid_oidc_clients WHERE client_id = ?
      AND owner_account_id = ? AND revoked_at IS NULL
      AND first_party = 0`).get(clientId, ownerAccountId);
  if (!row) return null;
  const validUri = (u) => {
    try { const url = new URL(u);
      return url.protocol === "https:" && !url.hash &&
        !url.username && !url.password;
    } catch { return false; }
  };
  const name = patch.name != null
    ? String(patch.name).trim().slice(0, 80) : row.name;
  if (name.length < 2) return { error: "invalid_name" };
  const redirectUris = patch.redirectUris ?? JSON.parse(row.redirect_uris_json);
  const logoutUris = patch.logoutUris ?? JSON.parse(row.logout_uris_json);
  if (!Array.isArray(redirectUris) || !redirectUris.length ||
      redirectUris.length > 10 || !redirectUris.every(validUri)) {
    return { error: "invalid_redirect_uris" };
  }
  if (!Array.isArray(logoutUris) || logoutUris.length > 10 ||
      !logoutUris.every(validUri)) {
    return { error: "invalid_logout_uris" };
  }
  const scopes = patch.scopes != null
    ? String(patch.scopes).split(/\s+/).filter(Boolean) : row.scopes.split(/\s+/);
  if (!scopes.includes("openid") ||
      scopes.some((s) => !SID_SCOPES.includes(s))) {
    return { error: "invalid_scope" };
  }
  const httpsOrNull = (v, cur) => {
    if (v == null) return cur ?? null;
    if (v === "") return null;
    return validUri(v) ? v : undefined;
  };
  const homepage = httpsOrNull(patch.homepage, row.homepage);
  const privacyUrl = httpsOrNull(patch.privacyUrl, row.privacy_url);
  const termsUrl = httpsOrNull(patch.termsUrl, row.terms_url);
  const logoUrl = httpsOrNull(patch.logoUrl, row.logo_url);
  if ([homepage, privacyUrl, termsUrl, logoUrl].includes(undefined)) {
    return { error: "invalid_branding_url" };
  }
  const supportEmail = patch.supportEmail != null
    ? String(patch.supportEmail).trim().slice(0, 254) || null
    : row.support_email ?? null;
  if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
    return { error: "invalid_support_email" };
  }
  const useType = patch.useType ?? row.use_type ?? "personal";
  if (!["personal", "company"].includes(useType)) {
    return { error: "invalid_use_type" };
  }
  const billing = sidUsage(db, ownerAccountId);
  if (useType === "company" && !billing.limits.companyUse) {
    return { error: "upgrade_required", status: 402,
      reason: "company_plan_required",
      message: "Firemní použití SiD vyžaduje plán Firma nebo Enterprise.",
      plan: billing.plan, pricingUrl: billing.pricingUrl };
  }
  if (logoUrl && logoUrl !== row.logo_url &&
      !billing.limits.customBranding) {
    return { error: "upgrade_required", status: 402,
      reason: "custom_branding_plan_required",
      message: "Vlastní logo na souhlasné stránce vyžaduje plán Plus nebo vyšší.",
      plan: billing.plan, pricingUrl: billing.pricingUrl };
  }
  const status = patch.status ?? row.status ?? "testing";
  if (!["testing", "published"].includes(status)) {
    return { error: "invalid_status" };
  }
  // Jako Google: publikování vyžaduje branding a právní odkazy.
  if (status === "published" &&
      !(homepage && privacyUrl && termsUrl && supportEmail)) {
    return { error: "publish_requires_branding",
      message: "Před publikováním vyplň domovskou stránku, ochranu soukromí, podmínky a e-mail podpory." };
  }
  const testUsers = patch.testUsers != null
    ? (Array.isArray(patch.testUsers)
      ? patch.testUsers.map((x) => String(x).trim().toLowerCase())
          .filter((x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x))
          .slice(0, 100)
      : null)
    : JSON.parse(row.test_users_json || "[]");
  if (!testUsers) return { error: "invalid_test_users" };
  db.prepare(
    `UPDATE sid_oidc_clients SET name = ?, redirect_uris_json = ?,
       logout_uris_json = ?, scopes = ?, homepage = ?,
       privacy_url = ?, terms_url = ?, support_email = ?,
       logo_url = ?, status = ?, test_users_json = ?, use_type = ?,
       plan = ?
     WHERE client_id = ?`,
  ).run(name, JSON.stringify(redirectUris),
    JSON.stringify(logoutUris), scopes.join(" "), homepage,
    privacyUrl, termsUrl, supportEmail, logoUrl, status,
    JSON.stringify(testUsers), useType, billing.plan, clientId);
  return listSidClients(db, ownerAccountId)
    .find((c) => c.clientId === clientId);
}

// Jednoduchá aktivace SiD pro CMS uživatele přímo z modulu
// v CMS: stačí adresa webu, zbytek přednastavíme. Aktivace je
// povinná brána: bez ní tlačítko na webu nefunguje (klient
// neexistuje). Vrací konfiguraci pro modul CMS, secret jednou.
export function activateSidForCms(db, { ownerAccountId, siteUrl, name, useType = "personal" }) {
  let origin;
  try {
    const url = new URL(String(siteUrl ?? ""));
    if (url.protocol !== "https:") return { error: "invalid_site_url" };
    origin = url.origin;
  } catch { return { error: "invalid_site_url" }; }
  const existing = listSidClients(db, ownerAccountId).find((c) =>
    !c.revokedAt && c.redirectUris.some((u) => u.startsWith(origin + "/")));
  if (existing) {
    if (useType === "company" && existing.useType !== "company") {
      const updated = updateSidClient(db, ownerAccountId,
        existing.clientId, { useType });
      if (updated?.error) return updated;
      return { alreadyActive: true, client: updated,
        config: cmsConfig(origin, existing.clientId) };
    }
    return { alreadyActive: true, client: existing,
      config: cmsConfig(origin, existing.clientId) };
  }
  const out = registerSidClient(db, { ownerAccountId,
    name: name || `CMS ${new URL(origin).hostname}`,
    redirectUris: [`${origin}/administrace/auth/sid/callback`,
      `${origin}/auth/sid/callback`],
    logoutUris: [`${origin}/`], useType });
  if (out.error) return out;
  return { alreadyActive: false, client: out,
    config: cmsConfig(origin, out.clientId) };
}
function cmsConfig(origin, clientId) {
  return {
    provider: "sid", issuer: SID_ISSUER_DEFAULT, clientId,
    redirectUri: `${origin}/administrace/auth/sid/callback`,
    scopes: "openid profile email",
    buttonLabel: "Přihlásit se přes SiD",
    discoveryUrl: `${SID_ISSUER_DEFAULT}/.well-known/openid-configuration`,
    note: "clientSecret ulož jen na serveru CMS (trezor/env), nikdy do prohlížeče.",
  };
}
export function sidClientStats(db, ownerAccountId) {
  return db.prepare(
    `SELECT c.client_id,
       (SELECT COUNT(*) FROM sid_oidc_codes k
         WHERE k.client_id = c.client_id AND k.used_at IS NOT NULL) AS logins,
       (SELECT COUNT(*) FROM sid_oidc_consents s
         WHERE s.client_id = c.client_id) AS consents
     FROM sid_oidc_clients c WHERE c.owner_account_id = ?`,
  ).all(ownerAccountId).map((r) => ({ clientId: r.client_id,
    logins: Number(r.logins), consents: Number(r.consents) }));
}

// Audience jako Google: testing klient pustí jen vlastníka a
// test users, published všechny. První strany vždy published.
export function sidAudienceAllowed(db, client, account) {
  if (client.first_party || (client.status ?? "testing") === "published") {
    return true;
  }
  if (client.owner_account_id === account.id) return true;
  const testUsers = JSON.parse(client.test_users_json || "[]");
  return testUsers.includes(String(account.email).toLowerCase());
}
