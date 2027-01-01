// Synthesis ID v Synthesis Controlu (Etapa 1, krok 1,
// 22. 12. 2026): účet uživatele, souhlas jednou pro
// ekosystém, pairwise pseudonymy per projekt, zařízení,
// relace a jednorázové presentation tokeny.
//
// Hranice podle kontraktu Etapy 0 (§2, §4, §6, §7):
// - Control je autorita účtu; vlastní uživatelské prostředí
//   je klient tohoto API, ne druhá databáze.
// - Projekt nikdy nedostane e-mail, jméno ani interní id
//   účtu — jen pseudonym stabilní pro dvojici účet+projekt
//   (jiný pro každý projekt), stav účtu, úroveň ověření a
//   entitlement. Údaje dětí, heslo ani PIN se nepřenášejí.
// - Session i presentation tokeny jsou v DB jen jako
//   SHA-256 hash; hodnota se ukazuje právě jednou.
// - Souhlas se nepřepisuje: každá změna je nový řádek
//   historie (synthesis_consent_grants).
// - Prepared/archivovaný projekt identitu nedostane
//   (fail-closed), odvolaný souhlas platí okamžitě i pro
//   už vydaný presentation token.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { licenceCoversProject, licenceView } from "./licences.mjs";

export const CONSENT_VERSION = "2026-12-22-sid-consent-v1-návrh";

// Text souhlasu je NÁVRH: právní revize neproběhla a text
// to říká nahlas. Verze se mění s každou změnou textu;
// udělení souhlasu váže konkrétní verzi.
export const CONSENT_TEXT = Object.freeze({
  cs: "Souhlasím s propojením mého účtu Synthesis ID " +
    "s projekty Synthesis. Když se v některém projektu " +
    "Synthesis přihlásím, Control mu předá jen: můj " +
    "pseudonym pro tento projekt (jiný pro každý projekt), " +
    "stav mého účtu, úroveň ověření totožnosti a " +
    "oprávnění (entitlement), které pro projekt mám. " +
    "Projekty jsou jen ty aktivní z registru Synthesis " +
    "v Controlu. Nikdy se nepřenášejí údaje dětí, moje " +
    "heslo ani PIN. Souhlas můžu kdykoli odvolat; " +
    "odvoláním se další předávání okamžitě zastaví. " +
    "Toto je návrh textu souhlasu, právní revize zatím " +
    "neproběhla.",
  sk: "Súhlasím s prepojením môjho účtu Synthesis ID " +
    "s projektmi Synthesis. Keď sa v niektorom projekte " +
    "Synthesis prihlásim, Control mu odovzdá len: môj " +
    "pseudonym pre tento projekt (iný pre každý projekt), " +
    "stav môjho účtu, úroveň overenia totožnosti a " +
    "oprávnenie (entitlement), ktoré pre projekt mám. " +
    "Projekty sú len tie aktívne z registra Synthesis " +
    "v Controle. Nikdy sa neprenášajú údaje detí, moje " +
    "heslo ani PIN. Súhlas môžem kedykoľvek odvolať; " +
    "odvolaním sa ďalšie odovzdávanie okamžite zastaví. " +
    "Toto je návrh textu súhlasu, právna revízia zatiaľ " +
    "neprebehla.",
});

export const IDENTITY_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const PRESENTATION_TTL_MS = 5 * 60 * 1000;
export const MIN_ID_PASSWORD_LENGTH = 10;
export const IDENTITY_LANGUAGES = ["cs", "sk"];

export function ensureIdentityTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS synthesis_accounts (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'cs'
        CHECK (language IN ('cs','sk')),
      status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','disabled')),
      verification_level INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS synthesis_sessions (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL
        REFERENCES synthesis_accounts(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      device_id TEXT,
      created_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_synthesis_sessions_account
      ON synthesis_sessions(account_id, revoked_at);
    CREATE TABLE IF NOT EXISTS synthesis_consent_grants (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL
        REFERENCES synthesis_accounts(id) ON DELETE CASCADE,
      version TEXT NOT NULL,
      status TEXT NOT NULL
        CHECK (status IN ('granted','revoked')),
      granted_at TEXT,
      revoked_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_synthesis_consent_account
      ON synthesis_consent_grants(account_id, created_at);
    CREATE TABLE IF NOT EXISTS synthesis_project_connections (
      account_id TEXT NOT NULL
        REFERENCES synthesis_accounts(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      pseudonym TEXT NOT NULL UNIQUE,
      first_connected_at TEXT NOT NULL,
      last_verified_at TEXT,
      PRIMARY KEY (account_id, product_id)
    );
    CREATE TABLE IF NOT EXISTS synthesis_devices (
      id TEXT PRIMARY KEY,
      account_id TEXT
        REFERENCES synthesis_accounts(id) ON DELETE CASCADE,
      name TEXT NOT NULL DEFAULT '',
      public_key TEXT,
      status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','revoked')),
      created_at TEXT NOT NULL,
      last_seen_at TEXT,
      revoked_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_synthesis_devices_account
      ON synthesis_devices(account_id, status);
    CREATE TABLE IF NOT EXISTS synthesis_presentations (
      token_hash TEXT PRIMARY KEY,
      account_id TEXT NOT NULL
        REFERENCES synthesis_accounts(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_synthesis_presentations_account
      ON synthesis_presentations(account_id, expires_at);
  `);
  ensureIdentityPolishTables(db);
}

export function identityTokenHash(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

function newToken() {
  return randomBytes(32).toString("base64url");
}

// Pohled na účet pro vlastní prostředí: e-mail vidí jen
// majitel účtu ve své relaci, projektům se nikdy neposílá.
// Interní id účtu se ven nevydává ani tady.
export function accountView(row) {
  return {
    email: row.email,
    language: row.language,
    verificationLevel: Number(row.verification_level ?? 0),
    status: row.status,
    isTestAccount: Boolean(row.is_test),
    testExpiresAt: row.test_expires_at ?? null,
  };
}

export function getAccountByEmail(db, email) {
  return db.prepare(
    "SELECT * FROM synthesis_accounts WHERE email = ?",
  ).get(email) ?? null;
}

export function getAccountById(db, id) {
  return db.prepare(
    "SELECT * FROM synthesis_accounts WHERE id = ?",
  ).get(id) ?? null;
}

// Aktuální stav souhlasu = poslední řádek historie.
// Bez řádku: none. Verze v odpovědi je vždy aktuální
// verze textu, aby prostředí vědělo, co se uděluje.
export function consentState(db, accountId) {
  const row = db.prepare(
    `SELECT * FROM synthesis_consent_grants
      WHERE account_id = ? ORDER BY rowid DESC LIMIT 1`,
  ).get(accountId);
  if (!row) {
    return { status: "none", version: CONSENT_VERSION,
      grantedAt: null, revokedAt: null };
  }
  return {
    status: row.status,
    version: CONSENT_VERSION,
    grantedVersion: row.version,
    grantedAt: row.granted_at ?? null,
    revokedAt: row.revoked_at ?? null,
  };
}

// Souhlas platí jen udělený pro aktuální verzi textu;
// starší verze po změně textu fail-closed neplatí.
export function consentGranted(db, accountId) {
  const state = consentState(db, accountId);
  return state.status === "granted" &&
    state.grantedVersion === CONSENT_VERSION;
}

// Zapíše změnu souhlasu jako nový řádek historie.
// Vrací { state, changed }; opakované udělení téhož
// stavu historii nerozmnožuje.
export function recordConsent(db, accountId, granted, nowIso) {
  const current = consentState(db, accountId);
  const wanted = granted ? "granted" : "revoked";
  if (current.status === wanted &&
      current.grantedVersion === CONSENT_VERSION) {
    return { state: current, changed: false };
  }
  const ts = nowIso();
  db.prepare(
    `INSERT INTO synthesis_consent_grants
       (id, account_id, version, status, granted_at,
        revoked_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(randomUUID(), accountId, CONSENT_VERSION, wanted,
    granted ? ts : null, granted ? null : ts, ts);
  return { state: consentState(db, accountId), changed: true };
}

export function createIdentitySession(db, accountId, nowIso,
  { deviceId = null, ttlMs = IDENTITY_SESSION_TTL_MS } = {}) {
  const token = newToken();
  const id = randomUUID();
  const ts = nowIso();
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();
  db.prepare(
    `INSERT INTO synthesis_sessions
       (id, account_id, token_hash, device_id, created_at,
        last_seen_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, accountId, identityTokenHash(token), deviceId,
    ts, ts, expiresAt);
  return { token, sessionId: id, expiresAt };
}

// Bearer session token -> { account, session } nebo null.
// Zneplatněná/expirovaná relace i zakázaný účet = null.
export function resolveIdentitySession(db, token) {
  if (typeof token !== "string" ||
      token.length < 20 || token.length > 200) return null;
  const row = db.prepare(
    `SELECT s.id AS session_id, s.account_id, s.device_id,
            s.created_at AS session_created_at,
            s.last_seen_at, s.expires_at, s.revoked_at,
            a.email, a.language, a.status, a.is_test, a.test_expires_at,
            a.merged_into, a.verification_level, a.created_at AS account_created_at
       FROM synthesis_sessions s
       JOIN synthesis_accounts a ON a.id = s.account_id
      WHERE s.token_hash = ?`,
  ).get(identityTokenHash(token));
  if (!row || row.revoked_at) return null;
  if (Date.parse(row.expires_at) <= Date.now()) return null;
  if (row.status !== "active" || row.merged_into) return null;
  if (testAccountExpired(row)) return null;
  // Relace vázaná na zařízení: odebrané zařízení relaci ruší.
  if (row.device_id && deviceRevoked(db, row.device_id)) return null;
  if (Date.now() - Date.parse(row.last_seen_at) > 60_000) {
    db.prepare(
      "UPDATE synthesis_sessions SET last_seen_at = ? WHERE id = ?",
    ).run(new Date().toISOString(), row.session_id);
  }
  return {
    account: {
      id: row.account_id,
      email: row.email,
      language: row.language,
      status: row.status,
      verification_level: row.verification_level,
      is_test: row.is_test, test_expires_at: row.test_expires_at,
      created_at: row.account_created_at,
    },
    session: {
      id: row.session_id,
      deviceId: row.device_id ?? null,
      createdAt: row.session_created_at,
      lastSeenAt: row.last_seen_at,
      expiresAt: row.expires_at,
    },
  };
}

export function deviceView(row) {
  return {
    id: row.id,
    name: row.name,
    hasPublicKey: Boolean(row.public_key),
    status: row.revoked_at ? "revoked" : row.status,
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at ?? null,
    revokedAt: row.revoked_at ?? null,
  };
}

// Jednorázový presentation token pro konkrétní projekt
// (audience). V DB jen hash, platnost 5 minut.
export function issuePresentation(db, accountId, productId, nowIso) {
  const token = newToken();
  const ts = nowIso();
  const expiresAt =
    new Date(Date.now() + PRESENTATION_TTL_MS).toISOString();
  db.prepare(
    `INSERT INTO synthesis_presentations
       (token_hash, account_id, product_id, expires_at,
        used_at, created_at)
     VALUES (?, ?, ?, ?, NULL, ?)`,
  ).run(identityTokenHash(token), accountId, productId,
    expiresAt, ts);
  return { presentationToken: token, expiresAt };
}

const ENTITLEMENT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

// Entitlement účtu pro projekt z aktivních licencí
// navázaných na účet (account_id). Licence na odebraném
// zařízení se nepočítá. Bez názvu entitlementu stačí
// existence aktivní licence pokrývající projekt.
export function accountEntitlement(db, accountId, productId,
  entitlementName = null) {
  const acct = getAccountById(db, accountId);
  if (acct?.is_test) {
    return { name: entitlementName ?? null, granted: false, limit: null };
  }
  const rows = db.prepare(
    "SELECT * FROM synthesis_licences WHERE account_id = ?",
  ).all(accountId);
  const covering = rows.map((r) => licenceView(r)).filter((v) =>
    licenceCoversProject(v, productId) &&
    !(v.deviceId && deviceRevoked(db, v.deviceId)));
  const granted = entitlementName
    ? covering.some((v) => v.entitlements.includes(entitlementName))
    : covering.length > 0;
  return { name: entitlementName ?? null, granted, limit: null };
}

export function deviceRevoked(db, deviceId) {
  if (!deviceId) return false;
  const row = db.prepare(
    "SELECT status, revoked_at FROM synthesis_devices WHERE id = ?",
  ).get(deviceId);
  // Neznámé zařízení u licence fail-closed jako odebrané:
  // vazba na neexistující zařízení nárok nedává.
  return !row || Boolean(row.revoked_at) || row.status !== "active";
}

// Ověření presentation tokenu projektem. Token se
// spotřebuje atomicky při prvním pokusu (i neúspěšném),
// takže replay ani oživení po odvolání souhlasu nejde.
// Vrací { ok:true, accountId, pseudonym, accountStatus,
// verificationLevel, entitlement, firstConnection } nebo
// { ok:false, status, reason, accountId? } — accountId je
// jen pro audit v Controlu, do odpovědi projektu nepatří.
export function verifyPresentation(db, {
  presentationToken, productId, productStatus,
  entitlement = null, nowIso,
}) {
  if (typeof presentationToken !== "string" ||
      presentationToken.length < 20 ||
      presentationToken.length > 200) {
    return { ok: false, status: 401, reason: "presentation_invalid" };
  }
  if (entitlement !== null && entitlement !== undefined &&
      (typeof entitlement !== "string" ||
       !ENTITLEMENT_RE.test(entitlement))) {
    return { ok: false, status: 400, reason: "invalid_entitlement" };
  }
  const tokenHash = identityTokenHash(presentationToken);
  const ts = nowIso();
  const consumed = db.prepare(
    `UPDATE synthesis_presentations SET used_at = ?
      WHERE token_hash = ? AND used_at IS NULL`,
  ).run(ts, tokenHash);
  const row = db.prepare(
    "SELECT * FROM synthesis_presentations WHERE token_hash = ?",
  ).get(tokenHash);
  if (!row) {
    return { ok: false, status: 401, reason: "presentation_invalid" };
  }
  if (Number(consumed.changes ?? 0) === 0) {
    return { ok: false, status: 401, reason: "presentation_reused",
      accountId: row.account_id };
  }
  if (Date.parse(row.expires_at) <= Date.now()) {
    return { ok: false, status: 401, reason: "presentation_expired",
      accountId: row.account_id };
  }
  if (row.product_id !== productId) {
    return { ok: false, status: 403, reason: "audience_mismatch",
      accountId: row.account_id };
  }
  if (productStatus !== "active") {
    return { ok: false, status: 403, reason: "project_not_active",
      accountId: row.account_id };
  }
  const account = getAccountById(db, row.account_id);
  if (!account || account.status !== "active" || account.merged_into ||
      testAccountExpired(account)) {
    return { ok: false, status: 403, reason: "account_not_active",
      accountId: row.account_id };
  }
  if (!consentGranted(db, account.id)) {
    return { ok: false, status: 403, reason: "consent_required",
      accountId: row.account_id };
  }
  // Pairwise pseudonym: náhodný, stabilní per účet+projekt,
  // jiný per projekt; první připojení se zapíše.
  let connection = db.prepare(
    `SELECT * FROM synthesis_project_connections
      WHERE account_id = ? AND product_id = ?`,
  ).get(account.id, productId);
  let firstConnection = false;
  if (!connection) {
    db.prepare(
      `INSERT INTO synthesis_project_connections
         (account_id, product_id, pseudonym,
          first_connected_at, last_verified_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(account.id, productId, `syn-ps-${randomUUID()}`, ts, ts);
    connection = db.prepare(
      `SELECT * FROM synthesis_project_connections
        WHERE account_id = ? AND product_id = ?`,
    ).get(account.id, productId);
    firstConnection = true;
  } else {
    db.prepare(
      `UPDATE synthesis_project_connections
          SET last_verified_at = ?
        WHERE account_id = ? AND product_id = ?`,
    ).run(ts, account.id, productId);
  }
  return {
    ok: true,
    accountId: account.id,
    pseudonym: connection.pseudonym,
    accountStatus: account.status,
    verificationLevel: Number(account.verification_level ?? 0),
    entitlement: accountEntitlement(
      db, account.id, productId, entitlement ?? null),
    firstConnection,
    isTestAccount: Boolean(account.is_test),
  };
}

// ---- Vypilování 22. 12. 2026 (po diskusi C-20261222-02):
// aliasy e-mailů, řízené sloučení, testovací účty,
// webhooky odvolání, recovery a slabá hesla. Vše aditivní.

export const MERGE_REVERT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
export const ALIAS_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
export const WEBHOOK_MAX_ATTEMPTS = 5;

const WEAK_PASSWORDS = new Set([
  "password123", "heslo12345", "1234567890", "qwerty12345",
  "letmein1234", "admin12345", "synthesis123", "tatamapravo",
  "bezpecnesesamem", "iloveyou123", "football123", "monkey12345",
]);
// Lokální kontrola slabých hesel bez externí služby:
// známý seznam + vzory (opakování, posloupnost, jen čísla,
// e-mailová část). Není to kontrola uniklých hesel.
export function isWeakPassword(password, email = "") {
  const p = String(password ?? "");
  const lower = p.toLowerCase();
  if (WEAK_PASSWORDS.has(lower)) return true;
  if (/^\d+$/.test(p)) return true;
  if (/^(.)\1+$/.test(p)) return true;
  if ("0123456789".includes(p) || "9876543210".includes(p)) return true;
  const local = String(email).split("@")[0]?.toLowerCase();
  if (local && local.length >= 4 && lower.includes(local)) return true;
  return false;
}

export function ensureIdentityPolishTables(db) {
  const cols = db.prepare("PRAGMA table_info(synthesis_accounts)")
    .all().map((r) => r.name);
  const add = (name, ddl) => {
    if (!cols.includes(name)) {
      db.exec(`ALTER TABLE synthesis_accounts ADD COLUMN ${ddl}`);
    }
  };
  add("is_test", "is_test INTEGER NOT NULL DEFAULT 0");
  add("test_expires_at", "test_expires_at TEXT");
  add("test_granted_by", "test_granted_by TEXT");
  add("mfa_level", "mfa_level INTEGER NOT NULL DEFAULT 0");
  add("merged_into", "merged_into TEXT");
  add("merged_at", "merged_at TEXT");
  // Kompatibilita účtů napříč Synthesis (Jiří 23. 12. 2026):
  // jeden účet SiD pro Control, Tátů, Sama i další projekty.
  add("control_admin_user_id", "control_admin_user_id INTEGER");
  db.exec(`
    CREATE TABLE IF NOT EXISTS synthesis_account_links (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES synthesis_accounts(id) ON DELETE CASCADE,
      source_system TEXT NOT NULL,
      external_id TEXT NOT NULL,
      email TEXT,
      linked_at TEXT NOT NULL,
      UNIQUE(source_system, external_id)
    );
    CREATE INDEX IF NOT EXISTS idx_synthesis_links_account
      ON synthesis_account_links(account_id, source_system);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_synthesis_accounts_control_admin
      ON synthesis_accounts(control_admin_user_id)
      WHERE control_admin_user_id IS NOT NULL;
    CREATE TABLE IF NOT EXISTS synthesis_account_aliases (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES synthesis_accounts(id) ON DELETE CASCADE,
      email TEXT NOT NULL UNIQUE,
      verified_at TEXT,
      token_hash TEXT,
      token_expires_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_synthesis_aliases_account
      ON synthesis_account_aliases(account_id, verified_at);
    CREATE TABLE IF NOT EXISTS synthesis_account_merges (
      id TEXT PRIMARY KEY,
      primary_id TEXT NOT NULL,
      secondary_id TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('completed','reverted')),
      snapshot_json TEXT NOT NULL,
      reversible_until TEXT NOT NULL,
      created_at TEXT NOT NULL,
      reverted_at TEXT
    );
    CREATE TABLE IF NOT EXISTS synthesis_password_resets (
      token_hash TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES synthesis_accounts(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS synthesis_test_grants (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES synthesis_accounts(id) ON DELETE CASCADE,
      granted_by TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS synthesis_webhook_subscriptions (
      product_id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS synthesis_webhook_deliveries (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      event TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','delivered','failed')),
      attempts INTEGER NOT NULL DEFAULT 0,
      next_attempt_at TEXT NOT NULL,
      last_error TEXT,
      created_at TEXT NOT NULL,
      delivered_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_synthesis_webhook_queue
      ON synthesis_webhook_deliveries(status, next_attempt_at);
  `);
}

export function isTestAccount(row, now = Date.now()) {
  return Boolean(row?.is_test) &&
    (!row.test_expires_at || Date.parse(row.test_expires_at) > now);
}
export function testAccountExpired(row, now = Date.now()) {
  return Boolean(row?.is_test) && row.test_expires_at &&
    Date.parse(row.test_expires_at) <= now;
}

// Účet podle primárního e-mailu nebo ověřeného aliasu.
// Neověřený alias přihlášení nikdy nedává.
export function getAccountByEmailOrAlias(db, email) {
  // Ověřený alias má přednost: po sloučení je e-mail
  // sekundárního účtu aliasem primárního a sekundární
  // řádek je zakázaný s merged_into.
  const row = db.prepare(
    `SELECT a.* FROM synthesis_account_aliases al
       JOIN synthesis_accounts a ON a.id = al.account_id
      WHERE al.email = ? AND al.verified_at IS NOT NULL`,
  ).get(email);
  if (row) return row;
  const direct = getAccountByEmail(db, email);
  return direct && !direct.merged_into ? direct : null;
}
export function emailTaken(db, email) {
  if (getAccountByEmail(db, email)) return true;
  return Boolean(db.prepare(
    "SELECT id FROM synthesis_account_aliases WHERE email = ?",
  ).get(email));
}
export function listAliases(db, accountId) {
  return db.prepare(
    `SELECT email, verified_at, created_at
       FROM synthesis_account_aliases WHERE account_id = ?
      ORDER BY created_at, email`,
  ).all(accountId).map((r) => ({
    email: r.email, verified: Boolean(r.verified_at),
    verifiedAt: r.verified_at ?? null, createdAt: r.created_at,
  }));
}
// Žádost o alias: kolize s jiným účtem = nabídka sloučení,
// nikdy automatika. Vrací token pro doručení e-mailem
// (server ho do odpovědi API nikdy nedává).
export function requestAlias(db, accountId, email, nowIso) {
  const owner = getAccountByEmailOrAlias(db, email);
  if (owner && owner.id !== accountId) {
    return { ok: false, reason: "alias_taken_merge_offer" };
  }
  const existing = db.prepare(
    "SELECT * FROM synthesis_account_aliases WHERE email = ?",
  ).get(email);
  if (existing && existing.account_id !== accountId) {
    return { ok: false, reason: "alias_taken_merge_offer" };
  }
  if (existing?.verified_at) return { ok: true, alreadyVerified: true };
  const token = newToken();
  const ts = nowIso();
  const expiresAt = new Date(Date.now() + ALIAS_TOKEN_TTL_MS).toISOString();
  if (existing) {
    db.prepare(
      `UPDATE synthesis_account_aliases
          SET token_hash = ?, token_expires_at = ? WHERE id = ?`,
    ).run(identityTokenHash(token), expiresAt, existing.id);
  } else {
    db.prepare(
      `INSERT INTO synthesis_account_aliases
         (id, account_id, email, verified_at, token_hash,
          token_expires_at, created_at)
       VALUES (?, ?, ?, NULL, ?, ?, ?)`,
    ).run(randomUUID(), accountId, email,
      identityTokenHash(token), expiresAt, ts);
  }
  return { ok: true, token, expiresAt };
}
export function confirmAlias(db, accountId, token, nowIso) {
  if (typeof token !== "string" || token.length < 20) {
    return { ok: false, reason: "alias_token_invalid" };
  }
  const row = db.prepare(
    `SELECT * FROM synthesis_account_aliases
      WHERE token_hash = ? AND account_id = ?`,
  ).get(identityTokenHash(token), accountId);
  if (!row || row.verified_at) return { ok: false, reason: "alias_token_invalid" };
  if (Date.parse(row.token_expires_at) <= Date.now()) {
    return { ok: false, reason: "alias_token_expired" };
  }
  db.prepare(
    `UPDATE synthesis_account_aliases
        SET verified_at = ?, token_hash = NULL,
            token_expires_at = NULL WHERE id = ?`,
  ).run(nowIso(), row.id);
  return { ok: true, email: row.email };
}

// Statistiky bez testovacích účtů.
export function identityStats(db) {
  const row = db.prepare(
    `SELECT
       SUM(CASE WHEN is_test = 0 THEN 1 ELSE 0 END) AS accounts,
       SUM(CASE WHEN is_test = 1 THEN 1 ELSE 0 END) AS test_accounts
     FROM synthesis_accounts WHERE merged_into IS NULL`,
  ).get();
  return {
    accounts: Number(row.accounts ?? 0),
    testAccounts: Number(row.test_accounts ?? 0),
  };
}
export function hasTestGrant(db, accountId) {
  const row = db.prepare(
    `SELECT id FROM synthesis_test_grants
      WHERE account_id = ? AND expires_at > ?
      ORDER BY expires_at DESC LIMIT 1`,
  ).get(accountId, new Date().toISOString());
  return Boolean(row);
}

// Webhooky: fronta doručení. Payload nese jen pseudonym
// projektu a typ události, nikdy e-mail/id účtu.
export function enqueueIdentityWebhooks(db, accountId, event, nowIso,
  { deviceId = null } = {}) {
  const subs = db.prepare(
    "SELECT * FROM synthesis_webhook_subscriptions",
  ).all();
  let queued = 0;
  const ts = nowIso();
  for (const sub of subs) {
    const conn = db.prepare(
      `SELECT pseudonym FROM synthesis_project_connections
        WHERE account_id = ? AND product_id = ?`,
    ).get(accountId, sub.product_id);
    if (!conn) continue;
    const payload = {
      event, productId: sub.product_id,
      pseudonym: conn.pseudonym,
      ...(deviceId ? { deviceId } : {}),
      occurredAt: ts,
    };
    db.prepare(
      `INSERT INTO synthesis_webhook_deliveries
         (id, product_id, event, payload_json, status,
          attempts, next_attempt_at, created_at)
       VALUES (?, ?, ?, ?, 'pending', 0, ?, ?)`,
    ).run(randomUUID(), sub.product_id, event,
      JSON.stringify(payload), ts, ts);
    queued += 1;
  }
  return queued;
}

// Doručení fronty: podpis Ed25519 nad tělem (sign callback
// ze serveru drží privátní klíč), opakování s backoffem,
// po WEBHOOK_MAX_ATTEMPTS failed. Projekt si podpis ověří
// veřejným klíčem Controlu a zneplatní relaci pseudonymu.
export async function processWebhookQueue(db, {
  fetchImpl = fetch, sign, now = () => Date.now(),
} = {}) {
  const due = db.prepare(
    `SELECT d.*, s.url FROM synthesis_webhook_deliveries d
       JOIN synthesis_webhook_subscriptions s
         ON s.product_id = d.product_id
      WHERE d.status = 'pending' AND d.next_attempt_at <= ?
      ORDER BY d.created_at LIMIT 50`,
  ).all(new Date(now()).toISOString());
  let delivered = 0;
  for (const row of due) {
    const body = row.payload_json;
    const signature = sign ? sign(body) : "";
    let ok = false;
    let error = null;
    try {
      const res = await fetchImpl(row.url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-synthesis-event": row.event,
          "x-synthesis-signature": signature,
        },
        body,
        signal: AbortSignal.timeout(5000),
      });
      ok = res.status >= 200 && res.status < 300;
      if (!ok) error = `http_${res.status}`;
    } catch (err) {
      error = String(err?.name ?? "fetch_failed");
    }
    const attempts = Number(row.attempts) + 1;
    if (ok) {
      db.prepare(
        `UPDATE synthesis_webhook_deliveries
            SET status = 'delivered', attempts = ?,
                delivered_at = ?, last_error = NULL
          WHERE id = ?`,
      ).run(attempts, new Date(now()).toISOString(), row.id);
      delivered += 1;
    } else if (attempts >= WEBHOOK_MAX_ATTEMPTS) {
      db.prepare(
        `UPDATE synthesis_webhook_deliveries
            SET status = 'failed', attempts = ?, last_error = ?
          WHERE id = ?`,
      ).run(attempts, error, row.id);
    } else {
      const backoffMs = Math.min(60_000, 1000 * 2 ** attempts);
      db.prepare(
        `UPDATE synthesis_webhook_deliveries
            SET attempts = ?, last_error = ?, next_attempt_at = ?
          WHERE id = ?`,
      ).run(attempts, error,
        new Date(now() + backoffMs).toISOString(), row.id);
    }
  }
  return { processed: due.length, delivered };
}

// Recovery: token jen hash v DB, expirace, jednorázový.
export function createPasswordReset(db, accountId, nowIso) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString();
  db.prepare(
    `INSERT INTO synthesis_password_resets
       (token_hash, account_id, expires_at, used_at, created_at)
     VALUES (?, ?, ?, NULL, ?)`,
  ).run(identityTokenHash(token), accountId, expiresAt, nowIso());
  return { token, expiresAt };
}
export function consumePasswordReset(db, token, nowIso) {
  if (typeof token !== "string" || token.length < 20) return null;
  const hash = identityTokenHash(token);
  const row = db.prepare(
    "SELECT * FROM synthesis_password_resets WHERE token_hash = ?",
  ).get(hash);
  if (!row || row.used_at) return null;
  if (Date.parse(row.expires_at) <= Date.now()) return null;
  const used = db.prepare(
    `UPDATE synthesis_password_resets SET used_at = ?
      WHERE token_hash = ? AND used_at IS NULL`,
  ).run(nowIso(), hash);
  if (Number(used.changes ?? 0) === 0) return null;
  return row.account_id;
}

// Řízené sloučení: volající (server) už prokázal kontrolu
// obou účtů (relace primárního + heslo sekundárního) a
// výslovné potvrzení. Konflikty sloučení zastaví.
// Pseudonymy: kde primární projekt nemá, přesune se
// sekundární pseudonym beze změny; kde mají oba, zůstane
// primární a sekundární se zapíše do snapshotu (retired),
// projekty si účty mezi sebou nepropojí.
export function mergeAccounts(db, primaryId, secondaryId, nowIso) {
  const primary = getAccountById(db, primaryId);
  const secondary = getAccountById(db, secondaryId);
  if (!primary || !secondary) return { ok: false, reason: "account_not_found" };
  if (primaryId === secondaryId) return { ok: false, reason: "merge_same_account" };
  if (primary.merged_into || secondary.merged_into) {
    return { ok: false, reason: "already_merged" };
  }
  if (Boolean(primary.is_test) !== Boolean(secondary.is_test)) {
    return { ok: false, reason: "merge_conflict_test_account" };
  }
  const dupDevice = db.prepare(
    `SELECT COUNT(*) AS n FROM synthesis_devices d1
       JOIN synthesis_devices d2
         ON d1.public_key = d2.public_key
        AND d1.public_key IS NOT NULL
      WHERE d1.account_id = ? AND d2.account_id = ?
        AND d1.status = 'active' AND d2.status = 'active'`,
  ).get(primaryId, secondaryId);
  if (Number(dupDevice.n) > 0) {
    return { ok: false, reason: "merge_conflict_device" };
  }
  const ts = nowIso();
  const snapshot = {
    secondary: {
      email: secondary.email, status: secondary.status,
      mfaLevel: Number(secondary.mfa_level ?? 0),
      verificationLevel: Number(secondary.verification_level ?? 0),
    },
    primaryMfaLevel: Number(primary.mfa_level ?? 0),
    primaryVerificationLevel: Number(primary.verification_level ?? 0),
    aliasIds: db.prepare(
      "SELECT id FROM synthesis_account_aliases WHERE account_id = ?",
    ).all(secondaryId).map((r) => r.id),
    deviceIds: db.prepare(
      "SELECT id FROM synthesis_devices WHERE account_id = ?",
    ).all(secondaryId).map((r) => r.id),
    licenceIds: db.prepare(
      "SELECT id FROM synthesis_licences WHERE account_id = ?",
    ).all(secondaryId).map((r) => r.id),
    connections: db.prepare(
      `SELECT product_id, pseudonym, first_connected_at,
              last_verified_at
         FROM synthesis_project_connections WHERE account_id = ?`,
    ).all(secondaryId),
    movedConnectionProducts: [],
    retiredConnectionProducts: [],
  };
  const mergeId = randomUUID();
  const reversibleUntil =
    new Date(Date.now() + MERGE_REVERT_WINDOW_MS).toISOString();
  db.exec("BEGIN");
  try {
    for (const conn of snapshot.connections) {
      const existing = db.prepare(
        `SELECT product_id FROM synthesis_project_connections
          WHERE account_id = ? AND product_id = ?`,
      ).get(primaryId, conn.product_id);
      if (existing) {
        snapshot.retiredConnectionProducts.push(conn.product_id);
        db.prepare(
          `DELETE FROM synthesis_project_connections
            WHERE account_id = ? AND product_id = ?`,
        ).run(secondaryId, conn.product_id);
      } else {
        snapshot.movedConnectionProducts.push(conn.product_id);
        db.prepare(
          `UPDATE synthesis_project_connections
              SET account_id = ?
            WHERE account_id = ? AND product_id = ?`,
        ).run(primaryId, secondaryId, conn.product_id);
      }
    }
    db.prepare(
      "UPDATE synthesis_account_aliases SET account_id = ? WHERE account_id = ?",
    ).run(primaryId, secondaryId);
    // Primární e-mail sekundárního účtu se stane ověřeným
    // aliasem primárního (kontrola prokázána heslem).
    db.prepare(
      `INSERT INTO synthesis_account_aliases
         (id, account_id, email, verified_at, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(randomUUID(), primaryId, secondary.email, ts, ts);
    db.prepare(
      "UPDATE synthesis_devices SET account_id = ? WHERE account_id = ?",
    ).run(primaryId, secondaryId);
    db.prepare(
      "UPDATE synthesis_licences SET account_id = ? WHERE account_id = ?",
    ).run(primaryId, secondaryId);
    db.prepare(
      `UPDATE synthesis_sessions SET revoked_at = ?
        WHERE account_id = ? AND revoked_at IS NULL`,
    ).run(ts, secondaryId);
    db.prepare(
      `UPDATE synthesis_presentations SET used_at = ?
        WHERE account_id = ? AND used_at IS NULL`,
    ).run(ts, secondaryId);
    // Jeden primární credential: heslo primárního zůstává,
    // sekundární účet se zakáže a odkáže na primární.
    // MFA i úroveň ověření: nejsilnější z obou.
    db.prepare(
      `UPDATE synthesis_accounts
          SET mfa_level = ?, verification_level = ?
        WHERE id = ?`,
    ).run(
      Math.max(snapshot.primaryMfaLevel, snapshot.secondary.mfaLevel),
      Math.max(snapshot.primaryVerificationLevel,
        snapshot.secondary.verificationLevel),
      primaryId);
    db.prepare(
      `UPDATE synthesis_accounts
          SET status = 'disabled', merged_into = ?, merged_at = ?
        WHERE id = ?`,
    ).run(primaryId, ts, secondaryId);
    db.prepare(
      `INSERT INTO synthesis_account_merges
         (id, primary_id, secondary_id, status, snapshot_json,
          reversible_until, created_at)
       VALUES (?, ?, ?, 'completed', ?, ?, ?)`,
    ).run(mergeId, primaryId, secondaryId,
      JSON.stringify(snapshot), reversibleUntil, ts);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return { ok: true, mergeId, reversibleUntil,
    movedConnections: snapshot.movedConnectionProducts.length,
    retiredConnections: snapshot.retiredConnectionProducts.length };
}

export function revertMerge(db, mergeId, primaryId, nowIso) {
  const merge = db.prepare(
    "SELECT * FROM synthesis_account_merges WHERE id = ?",
  ).get(mergeId);
  if (!merge || merge.primary_id !== primaryId ||
      merge.status !== "completed") {
    return { ok: false, reason: "merge_not_found" };
  }
  if (Date.parse(merge.reversible_until) <= Date.now()) {
    return { ok: false, reason: "merge_revert_expired" };
  }
  const snap = JSON.parse(merge.snapshot_json);
  const ts = nowIso();
  db.exec("BEGIN");
  try {
    for (const id of snap.aliasIds) {
      db.prepare(
        "UPDATE synthesis_account_aliases SET account_id = ? WHERE id = ?",
      ).run(merge.secondary_id, id);
    }
    db.prepare(
      `DELETE FROM synthesis_account_aliases
        WHERE account_id = ? AND email = ?`,
    ).run(primaryId, snap.secondary.email);
    for (const id of snap.deviceIds) {
      db.prepare(
        "UPDATE synthesis_devices SET account_id = ? WHERE id = ?",
      ).run(merge.secondary_id, id);
    }
    for (const id of snap.licenceIds) {
      db.prepare(
        "UPDATE synthesis_licences SET account_id = ? WHERE id = ?",
      ).run(merge.secondary_id, id);
    }
    for (const conn of snap.connections) {
      if (snap.movedConnectionProducts.includes(conn.product_id)) {
        db.prepare(
          `UPDATE synthesis_project_connections
              SET account_id = ?
            WHERE account_id = ? AND product_id = ?`,
        ).run(merge.secondary_id, primaryId, conn.product_id);
      } else {
        db.prepare(
          `INSERT INTO synthesis_project_connections
             (account_id, product_id, pseudonym,
              first_connected_at, last_verified_at)
           VALUES (?, ?, ?, ?, ?)`,
        ).run(merge.secondary_id, conn.product_id, conn.pseudonym,
          conn.first_connected_at, conn.last_verified_at);
      }
    }
    db.prepare(
      `UPDATE synthesis_accounts
          SET mfa_level = ?, verification_level = ? WHERE id = ?`,
    ).run(snap.primaryMfaLevel, snap.primaryVerificationLevel, primaryId);
    db.prepare(
      `UPDATE synthesis_accounts
          SET status = ?, merged_into = NULL, merged_at = NULL
        WHERE id = ?`,
    ).run(snap.secondary.status, merge.secondary_id);
    db.prepare(
      `UPDATE synthesis_account_merges
          SET status = 'reverted', reverted_at = ? WHERE id = ?`,
    ).run(ts, mergeId);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return { ok: true };
}

// ---- kompatibilita účtů napříč Synthesis (23. 12. 2026) ----
// Jeden účet SiD: účet Controlu (admin_users), Táty, Sama
// i dalších projektů se propojí na tentýž synthesis_accounts
// řádek. Sam je jen podružný projekt, ne zdroj účtu.
export function recordAccountLink(db, accountId, sourceSystem,
  externalId, email, nowIso) {
  db.prepare(
    `INSERT INTO synthesis_account_links
       (id, account_id, source_system, external_id, email, linked_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(source_system, external_id) DO UPDATE
       SET email = excluded.email`,
  ).run(randomUUID(), accountId, sourceSystem, String(externalId),
    email ?? null, nowIso());
}
export function listAccountLinks(db, accountId) {
  return db.prepare(
    `SELECT source_system, external_id, email, linked_at
       FROM synthesis_account_links WHERE account_id = ?
      ORDER BY source_system, external_id`,
  ).all(accountId).map((r) => ({
    sourceSystem: r.source_system, externalId: r.external_id,
    email: r.email, linkedAt: r.linked_at,
  }));
}
// Účet Controlu -> účet SiD: při prvním přihlášení přes SiD
// se existující admin účet automaticky propojí (stejný e-mail,
// hash hesla z Controlu), žádná migrace ze Sama. Control je
// autorita hesla: hash se při propojení synchronizuje.
export function linkControlAdminAccount(db, adminUser, nowIso) {
  let account = db.prepare(
    "SELECT * FROM synthesis_accounts WHERE control_admin_user_id = ?",
  ).get(adminUser.id) ?? null;
  if (!account) {
    account = getAccountByEmailOrAlias(db, adminUser.email);
  }
  if (account) {
    if (account.merged_into || account.status !== "active") return null;
    db.prepare(
      `UPDATE synthesis_accounts
          SET control_admin_user_id = ?, password_hash = ?
        WHERE id = ?`,
    ).run(adminUser.id, adminUser.password_hash, account.id);
    account = getAccountById(db, account.id);
  } else {
    const id = randomUUID();
    db.prepare(
      `INSERT INTO synthesis_accounts
         (id, email, password_hash, language, status,
          verification_level, created_at, control_admin_user_id)
       VALUES (?, ?, ?, 'cs', 'active', 1, ?, ?)`,
    ).run(id, adminUser.email, adminUser.password_hash,
      nowIso(), adminUser.id);
    account = getAccountById(db, id);
  }
  recordAccountLink(db, account.id, "control",
    String(adminUser.id), adminUser.email, nowIso);
  return account;
}
// Účet jiného projektu (Táta, Sam, další) -> tentýž účet SiD.
// Projekt serverově ověřil svého uživatele a má jeho souhlas;
// Control najde účet podle e-mailu/aliasu, nebo založí nový
// (passwordHash dodá projekt, jinak nepoužitelný hash a heslo
// si uživatel nastaví obnovou). Konflikt = 409, nikdy tiché
// sloučení dvou různých účtů.
export function linkExternalAccount(db, { sourceSystem, externalId,
  email, passwordHash, nowIso }) {
  const existingLink = db.prepare(
    `SELECT * FROM synthesis_account_links
      WHERE source_system = ? AND external_id = ?`,
  ).get(sourceSystem, String(externalId));
  let account = getAccountByEmailOrAlias(db, email);
  if (existingLink) {
    const linked = getAccountById(db, existingLink.account_id);
    if (linked && (!account || account.id !== linked.id)) {
      // Externí účet už patří jinému účtu SiD: jiný e-mail
      // se nikdy tiše nepřepíše na něj.
      return { ok: false, reason: "account_link_conflict" };
    }
    account = linked;
  }
  if (account && (account.merged_into || account.status !== "active")) {
    return { ok: false, reason: "account_not_active" };
  }
  let created = false;
  if (!account) {
    const id = randomUUID();
    db.prepare(
      `INSERT INTO synthesis_accounts
         (id, email, password_hash, language, status,
          verification_level, created_at)
       VALUES (?, ?, ?, 'cs', 'active', 1, ?)`,
    ).run(id, email, passwordHash, nowIso());
    account = getAccountById(db, id);
    created = true;
  }
  recordAccountLink(db, account.id, sourceSystem,
    String(externalId), email, nowIso);
  return { ok: true, account, created };
}
