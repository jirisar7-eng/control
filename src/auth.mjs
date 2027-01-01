// Klasické přihlášení administrátora Synthesis Control (1.20.0).
//
// - Heslo: scrypt z node:crypto (projekt nemá žádné závislosti,
//   argon2/bcrypt nejsou k dispozici). Parametry: N=65536, r=8, p=1,
//   klíč 64 B, sůl 16 B náhodná pro každé heslo. Ověření trvá řádově
//   stovky ms a ~64 MiB paměti; OWASP pro scrypt doporučuje vyšší N,
//   ale v malém kontejneru by souběžné pokusy mohly vyčerpat paměť —
//   kompenzuje rate limit + zámek přihlášení v server.mjs. Parametry
//   jsou uložené přímo v hash řetězci
//   (scrypt$N$r$p$salt$hash, base64url), takže je lze později zvýšit
//   bez migrace: staré hashe se dál ověří podle svých parametrů.
// - Porovnání hashů je konstantní (timingSafeEqual). Neznámý e-mail
//   ověřuje proti dummy hashi se stejnými parametry, aby čas odpovědi
//   neprozradil existenci účtu; chybová hláška je generická.
// - Session: náhodný token 32 B v cookie, v DB jen jeho SHA-256 hash.
//   CSRF token se odvozuje HMACem ze session tokenu, v DB se neukládá.
// - Heslo ani session token se nikdy nelogují ani nezapisují do auditu.

import {
  createHash,
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

export const SCRYPT_PARAMS = Object.freeze({
  N: 65536,
  r: 8,
  p: 1,
  keylen: 64,
  saltBytes: 16,
  maxmem: 128 * 1024 * 1024,
});

export const SESSION_COOKIE = "control_session";
export const VOLUNTEER_SESSION_COOKIE = "control_volunteer_session";
export const SID_SESSION_COOKIE = "synthesis_sid_session";
export const DEFAULT_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 h absolutně
export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 256;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email) {
  return String(email ?? "").trim().toLowerCase();
}

export function isValidEmail(email) {
  const e = normalizeEmail(email);
  return e.length >= 3 && e.length <= 254 && EMAIL_RE.test(e);
}

// Vrací chybový kód, nebo null když je heslo v pořádku.
export function passwordPolicyError(password) {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return "password_too_short";
  }
  if (password.length > MAX_PASSWORD_LENGTH) return "password_too_long";
  return null;
}

function b64url(buf) {
  return Buffer.from(buf).toString("base64url");
}

// params smí přepsat jen testy (rychlejší hash); CLI i server
// používají vždy produkční SCRYPT_PARAMS.
export async function hashPassword(password, params = SCRYPT_PARAMS) {
  const { N, r, p, keylen, saltBytes, maxmem } = { ...SCRYPT_PARAMS, ...params };
  const salt = randomBytes(saltBytes);
  const hash = await scryptAsync(String(password), salt, keylen, {
    N, r, p, maxmem,
  });
  return ["scrypt", N, r, p, b64url(salt), b64url(hash)].join("$");
}

// Dummy hash se stejnými parametry pro neznámé účty (časová
// vyrovnanost). Není to ničí heslo; ověření proti němu vždy selže.
export const DUMMY_PASSWORD_HASH = [
  "scrypt",
  SCRYPT_PARAMS.N,
  SCRYPT_PARAMS.r,
  SCRYPT_PARAMS.p,
  b64url(Buffer.alloc(SCRYPT_PARAMS.saltBytes)),
  b64url(Buffer.alloc(SCRYPT_PARAMS.keylen)),
].join("$");

export async function verifyPassword(password, stored) {
  try {
    // Legacy hash Sama (saltHex:hashHex, scrypt N=16384, sůl
    // jako UTF-8 hex řetězec): migrované účty rodičů a
    // dobrovolníků se musí přihlásit původním heslem, po
    // úspěchu volající hash přepíše do formátu Controlu.
    const legacy = /^([0-9a-f]{32}):([0-9a-f]{128})$/
      .exec(String(stored ?? ""));
    if (legacy) {
      const expected = Buffer.from(legacy[2], "hex");
      const actual = await scryptAsync(String(password),
        Buffer.from(legacy[1], "utf8"), expected.length,
        { N: 16384, r: 8, p: 1, maxmem: 128 * 1024 * 1024 });
      return timingSafeEqual(actual, expected);
    }
    const parts = String(stored ?? "").split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt") return false;
    const N = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    // Strop parametrů z DB: poškozený/upravený řádek nesmí
    // způsobit vyčerpání paměti při ověřování.
    if (
      !Number.isInteger(N) || N < 1024 || N > 2 ** 20 || (N & (N - 1)) !== 0 ||
      !Number.isInteger(r) || r < 1 || r > 32 ||
      !Number.isInteger(p) || p < 1 || p > 16
    ) {
      return false;
    }
    const salt = Buffer.from(parts[4], "base64url");
    const expected = Buffer.from(parts[5], "base64url");
    if (salt.length < 8 || salt.length > 64) return false;
    if (expected.length < 16 || expected.length > 128) return false;
    const actual = await scryptAsync(String(password), salt, expected.length, {
      N, r, p, maxmem: 512 * 1024 * 1024,
    });
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

// ------------------------------------------------------------ tabulky

// Idempotentní migrace: bezpečné volat při každém startu i z CLI
// pro založení účtu (i na DB, kde server ještě neběžel).
export function ensureAdminAuthTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      last_login_at TEXT,
      person_name TEXT
    );
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      bound_agent_token_id INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_admin_sessions_user
      ON admin_sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires
      ON admin_sessions(expires_at);
    CREATE TABLE IF NOT EXISTS audit (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      product_id TEXT,
      license_id TEXT,
      feature_key TEXT,
      detail_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
  `);
  const cols = db.prepare("PRAGMA table_info(admin_users)")
    .all().map((r) => r.name);
  // P2-2 (1.22.119): browser session vydana jednorazovym
  // odkazem/pairingem je vazana na agentni token kolegy.
  // Revokace (nebo expirace) vazebneho tokenu session
  // zneplatni fail-closed v getSession; session z hesla
  // majitele vazbu nema (NULL) a chova se jako driv.
  const sessCols = db.prepare("PRAGMA table_info(admin_sessions)")
    .all().map((r) => r.name);
  if (!sessCols.includes("bound_agent_token_id")) {
    db.exec("ALTER TABLE admin_sessions " +
      "ADD COLUMN bound_agent_token_id INTEGER");
  }
  if (!cols.includes("person_name")) {
    // Skutečné jméno z registrace (Jiří 22. 12. 2026 13:04):
    // neveřejné, vidí ho jen neomezený správce.
    db.exec("ALTER TABLE admin_users ADD COLUMN person_name TEXT");
  }
}

// ------------------------------------------------------------ pozvánky
// Pozvání admin účtu z Controlu místo CLI (etapa 2, 15. 12. 2026):
// jednorázový náhodný token (32 B), v DB jen jeho SHA-256 hash,
// expirace nastavená při vytvoření (výchozí 72 h, max 168 h).
// Token se ukazuje právě jednou při vytvoření pozvánky a do
// auditu ani logu se nikdy nezapisuje; odkaz ho nese ve fragmentu
// URL (#pozvanka=…), takže se neposílá serveru ani do logů proxy.
// Heslo si pozvaný nastavuje sám; nikdo jiný ho nezná.

export function ensureAdminInviteTables(db) {
  ensureAdminAuthTables(db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_invites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      token_hash TEXT NOT NULL UNIQUE,
      project_scope TEXT NOT NULL DEFAULT 'restricted'
        CHECK (project_scope IN ('all','restricted')),
      project_ids_json TEXT NOT NULL DEFAULT '[]',
      invited_by TEXT,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      accepted_at TEXT,
      revoked_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_admin_invites_expires
      ON admin_invites(expires_at);
  `);
}

export function inviteTokenHash(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

export function createAdminInviteToken() {
  const token = b64url(randomBytes(32));
  return { token, tokenHash: inviteTokenHash(token) };
}

export function countAdminUsers(db) {
  return Number(db.prepare("SELECT COUNT(*) AS c FROM admin_users").get().c);
}

export function getAdminUserByEmail(db, email) {
  return db
    .prepare("SELECT * FROM admin_users WHERE email = ?")
    .get(normalizeEmail(email));
}

// Založí účet, nebo existujícímu nastaví nové heslo a zneplatní
// všechny jeho session. Volá jen serverové CLI (create-admin.mjs),
// žádný HTTP endpoint účet nezakládá.
export async function createOrResetAdminUser(db, email, password, { scryptParams, personName } = {}) {
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized)) throw new Error("invalid_email");
  const policy = passwordPolicyError(password);
  if (policy) throw new Error(policy);
  ensureAdminAuthTables(db);
  const passwordHash = await hashPassword(password, scryptParams);
  const ts = new Date().toISOString();
  const existing = getAdminUserByEmail(db, normalized);
  if (existing) {
    db.prepare(
      "UPDATE admin_users SET password_hash = ?, updated_at = ?, person_name = COALESCE(?, person_name) WHERE id = ?",
    ).run(passwordHash, ts, personName ?? null, existing.id);
    db.prepare("DELETE FROM admin_sessions WHERE user_id = ?").run(existing.id);
    return { id: existing.id, email: normalized, created: false };
  }
  const res = db
    .prepare(
      `INSERT INTO admin_users (email, password_hash, created_at, updated_at, person_name)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(normalized, passwordHash, ts, ts, personName ?? null);
  return { id: Number(res.lastInsertRowid), email: normalized, created: true };
}

// ------------------------------------------------------------ session

export function sessionTokenHash(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

// CSRF token odvozený ze session tokenu: bez cookie ho nelze
// spočítat, server ho umí kdykoli znovu odvodit a porovnat.
export function csrfTokenForSession(sessionToken, context = "admin") {
  return createHmac("sha256", String(sessionToken))
    .update(`synthesis-control-csrf-v1:${context}`)
    .digest("base64url");
}

export function csrfTokenValid(sessionToken, presented, context = "admin") {
  if (typeof presented !== "string" || !presented) return false;
  const expected = createHash("sha256")
    .update(csrfTokenForSession(sessionToken, context))
    .digest();
  const actual = createHash("sha256").update(presented).digest();
  return timingSafeEqual(actual, expected);
}

// Davka B 1.22.121 navrh: vazebny token musi byt aktivni
// agentni token tehoz uctu (subject_email, jinak schranka
// tokenu). Revokace, expirace, poskozena expirace,
// prepsani vazby na jiny ucet i jiny subject_type session
// zneplatni fail-closed. Vraci radek tokenu, nebo null.
export function boundAgentTokenActive(db, tokenId, email) {
  if (!Number.isInteger(Number(tokenId)) || Number(tokenId) <= 0) {
    return null;
  }
  let bound = null;
  try {
    bound = db.prepare(
      "SELECT * FROM agent_tokens WHERE id = ?",
    ).get(Number(tokenId));
  } catch { return null; }
  if (!bound || bound.revoked_at) return null;
  const exp = Date.parse(bound.expires_at);
  if (!Number.isFinite(exp) || exp <= Date.now()) return null;
  if (bound.subject_type != null &&
      bound.subject_type !== "agent") return null;
  const want = normalizeEmail(email ?? "");
  if (want) {
    let boundEmail = normalizeEmail(bound.subject_email ?? "");
    if (!boundEmail) {
      try {
        const box = db.prepare(
          "SELECT email FROM agent_mailboxes WHERE token_id = ?",
        ).get(Number(tokenId));
        boundEmail = normalizeEmail(box?.email ?? "");
      } catch { boundEmail = ""; }
    }
    if (boundEmail !== want) return null;
  }
  return bound;
}

export function deleteSessionsBoundToToken(db, tokenId) {
  ensureAdminAuthTables(db);
  const res = db.prepare(
    "DELETE FROM admin_sessions WHERE bound_agent_token_id = ?",
  ).run(Number(tokenId));
  return Number(res.changes ?? 0);
}

export function createSession(db, userId, ttlMs = DEFAULT_SESSION_TTL_MS,
  { boundAgentTokenId = null } = {}) {
  ensureAdminAuthTables(db);
  const token = b64url(randomBytes(32));
  const now = Date.now();
  const createdAt = new Date(now).toISOString();
  // Vazana session nikdy neprezije vazebny token ani
  // v inzerovanem expiresAt/cookie Max-Age.
  let expiresMs = now + ttlMs;
  if (Number.isInteger(boundAgentTokenId) &&
      boundAgentTokenId > 0) {
    const bound = boundAgentTokenActive(db, boundAgentTokenId, null);
    expiresMs = bound
      ? Math.min(expiresMs, Date.parse(bound.expires_at))
      : now;
  }
  const expiresAt = new Date(expiresMs).toISOString();
  db.prepare(
    `INSERT INTO admin_sessions (token_hash, user_id, created_at, expires_at, last_seen_at, bound_agent_token_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(sessionTokenHash(token), userId, createdAt, expiresAt,
    createdAt,
    Number.isInteger(boundAgentTokenId) && boundAgentTokenId > 0
      ? boundAgentTokenId : null);
  return { token, csrfToken: csrfTokenForSession(token), expiresAt };
}

// Vrací { user, session } nebo null. Expirovanou session rovnou maže.
export function getSession(db, token) {
  if (typeof token !== "string" || token.length < 20 || token.length > 128) {
    return null;
  }
  const tokenHash = sessionTokenHash(token);
  const row = db
    .prepare(
      `SELECT s.token_hash, s.user_id, s.created_at, s.expires_at, s.last_seen_at,
              s.bound_agent_token_id, u.email
       FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(tokenHash);
  if (!row) return null;
  const sessExp = Date.parse(row.expires_at);
  if (!Number.isFinite(sessExp) || sessExp <= Date.now()) {
    db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").run(tokenHash);
    return null;
  }
  // P2-2 fail-closed: vazebny agentni token revokovany,
  // expirovany nebo neexistujici = session neplati a
  // maze se. Kompromitace tokenu tak nezije dal v
  // odvozene browser session az do jejiho TTL.
  if (row.bound_agent_token_id != null) {
    const bound = boundAgentTokenActive(
      db, row.bound_agent_token_id, row.email);
    if (!bound) {
      db.prepare(
        "DELETE FROM admin_sessions WHERE token_hash = ?",
      ).run(tokenHash);
      return null;
    }
  }
  // last_seen jen občas, ať čtení zbytečně nezapisuje do DB.
  if (Date.now() - Date.parse(row.last_seen_at) > 60_000) {
    db.prepare(
      "UPDATE admin_sessions SET last_seen_at = ? WHERE token_hash = ?",
    ).run(new Date().toISOString(), tokenHash);
  }
  return {
    user: { id: row.user_id, email: row.email },
    session: {
      tokenHash: row.token_hash,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      boundAgentTokenId: row.bound_agent_token_id ?? null,
    },
  };
}

export function deleteSession(db, token) {
  if (typeof token !== "string" || !token) return false;
  const res = db
    .prepare("DELETE FROM admin_sessions WHERE token_hash = ?")
    .run(sessionTokenHash(token));
  return Number(res.changes ?? 0) > 0;
}

export function deleteExpiredSessions(db) {
  const res = db
    .prepare("DELETE FROM admin_sessions WHERE expires_at <= ?")
    .run(new Date().toISOString());
  return Number(res.changes ?? 0);
}

// ------------------------------------------- session dobrovolníka
// Dobrovolník se do Controlu přihlašuje účtem Bezpečně se Samem;
// heslo ověřuje backend Sama (Control ho neukládá ani neloguje),
// Control drží jen vlastní session: hash tokenu v DB, id účtu
// Sama a e-mail pro zobrazení. Oprávnění se při každé akci
// znovu ověřují na backendu, session sama žádná práva nedává.

export function ensureVolunteerSessionTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS volunteer_sessions (
      token_hash TEXT PRIMARY KEY,
      sam_user_id INTEGER,
      email TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_volunteer_sessions_expires
      ON volunteer_sessions(expires_at);
  `);
  // SiD přihlášení dobrovolníka (1.20.82) nemá Sam ID:
  // starou tabulku s NOT NULL přestav, session zachovej.
  const sql = db.prepare(
    "SELECT sql FROM sqlite_master WHERE type='table' AND name='volunteer_sessions'",
  ).get()?.sql ?? "";
  if (sql.includes("sam_user_id INTEGER NOT NULL")) {
    db.exec(`
      CREATE TABLE volunteer_sessions_new (
        token_hash TEXT PRIMARY KEY, sam_user_id INTEGER,
        email TEXT NOT NULL, created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL, last_seen_at TEXT NOT NULL);
      INSERT INTO volunteer_sessions_new SELECT * FROM volunteer_sessions;
      DROP TABLE volunteer_sessions;
      ALTER TABLE volunteer_sessions_new RENAME TO volunteer_sessions;
      CREATE INDEX IF NOT EXISTS idx_volunteer_sessions_expires
        ON volunteer_sessions(expires_at);`);
  }
}

export function createVolunteerSession(db, samUserId, email, ttlMs = DEFAULT_SESSION_TTL_MS) {
  ensureVolunteerSessionTables(db);
  const token = b64url(randomBytes(32));
  const now = Date.now();
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + ttlMs).toISOString();
  db.prepare(
    `INSERT INTO volunteer_sessions (token_hash, sam_user_id, email, created_at, expires_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(sessionTokenHash(token), samUserId, email, createdAt, expiresAt, createdAt);
  return { token, csrfToken: csrfTokenForSession(token, "volunteer"), expiresAt };
}

export function getVolunteerSession(db, token) {
  if (typeof token !== "string" || token.length < 20 || token.length > 128) return null;
  ensureVolunteerSessionTables(db);
  const tokenHash = sessionTokenHash(token);
  const row = db
    .prepare("SELECT * FROM volunteer_sessions WHERE token_hash = ?")
    .get(tokenHash);
  if (!row) return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    db.prepare("DELETE FROM volunteer_sessions WHERE token_hash = ?").run(tokenHash);
    return null;
  }
  if (Date.now() - Date.parse(row.last_seen_at) > 60_000) {
    db.prepare("UPDATE volunteer_sessions SET last_seen_at = ? WHERE token_hash = ?")
      .run(new Date().toISOString(), tokenHash);
  }
  return {
    samUserId: row.sam_user_id,
    email: row.email,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

export function deleteVolunteerSession(db, token) {
  if (typeof token !== "string" || !token) return false;
  ensureVolunteerSessionTables(db);
  const res = db
    .prepare("DELETE FROM volunteer_sessions WHERE token_hash = ?")
    .run(sessionTokenHash(token));
  return Number(res.changes ?? 0) > 0;
}

export function deleteExpiredVolunteerSessions(db) {
  ensureVolunteerSessionTables(db);
  const res = db
    .prepare("DELETE FROM volunteer_sessions WHERE expires_at <= ?")
    .run(new Date().toISOString());
  return Number(res.changes ?? 0);
}

export function volunteerSessionCookie(token, { secure = true, maxAgeSec } = {}) {
  const parts = [
    `${VOLUNTEER_SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
  ];
  if (secure) parts.push("Secure");
  if (Number.isFinite(maxAgeSec)) {
    parts.push(`Max-Age=${Math.max(0, Math.trunc(maxAgeSec))}`);
  }
  return parts.join("; ");
}

export function clearVolunteerSessionCookie({ secure = true } = {}) {
  return volunteerSessionCookie("", { secure, maxAgeSec: 0 });
}

// ------------------------------------------------------------ cookie

export function parseCookies(header) {
  const out = {};
  if (typeof header !== "string") return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (name && !(name in out)) {
      try {
        out[name] = decodeURIComponent(value);
      } catch {
        out[name] = value;
      }
    }
  }
  return out;
}

// SameSite=Strict: administrace nemá žádný cross-site flow (přihlášení
// i API běží na stejném originu control.tatovacesta.cz), takže Strict
// nic nerozbíjí. Jediný důsledek: odkaz na /admin z cizího webu/e-mailu
// při prvním načtení cookie nepošle a ukáže se přihlašovací formulář;
// po obnovení stránky (už same-site) se session načte. Pro admin
// rozhraní je to přijatelná cena za nejsilnější CSRF ochranu cookie.
export function sessionCookie(token, { secure = true, maxAgeSec } = {}) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
  ];
  if (secure) parts.push("Secure");
  if (Number.isFinite(maxAgeSec)) {
    parts.push(`Max-Age=${Math.max(0, Math.trunc(maxAgeSec))}`);
  }
  return parts.join("; ");
}

export function clearSessionCookie({ secure = true } = {}) {
  return sessionCookie("", { secure, maxAgeSec: 0 });
}
export function clearSidSessionCookie({ secure = true } = {}) {
  return sidSessionCookie("", { secure, maxAgeSec: 0 });
}

// SiD cookie pro webový chat (Jiří 28. 12. 2026 11:20):
// rodič/uživatel nemá admin účet, do chatu vstupuje
// SiD session cookie, práva dál jen podle RBAC role.
export function sidSessionCookie(token, { secure = true, maxAgeSec } = {}) {
  // SiD SSO napříč Synthesis (1.22.190): cookie pro všechny
  // subdomény tatovacesta.cz a SameSite=Lax, aby ji prohlížeč
  // poslal i při návratu z přesměrování „Přihlásit se přes SiD“.
  // V lokálním testu (secure=false) bez Domain.
  const parts = [
    `${SID_SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/", "HttpOnly", "SameSite=Lax",
    ...(secure ? ["Domain=.tatovacesta.cz"] : []),
  ];
  if (secure) parts.push("Secure");
  if (Number.isFinite(maxAgeSec)) {
    parts.push(`Max-Age=${Math.max(0, Math.trunc(maxAgeSec))}`);
  }
  return parts.join("; ");
}
