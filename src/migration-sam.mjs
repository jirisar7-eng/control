// Migrace pilotního účtu Synthesis ID ze backendu Sama do
// Synthesis Controlu (Etapa 1, krok 4, 22. 12. 2026).
//
// Hranice podle kontraktu Etapy 0 a manifestu §8.3 krok 4:
// - Dry-run je výchozí a nic nezapisuje. Ostrý zápis jen
//   s výslovným přepínačem a jen do lokální testovací DB;
//   skutečná migrace až po schválení konkrétního balíčku
//   Jiřím, záloze a zkoušce na kopii produkční DB.
// - Migruje se účet, zařízení, vazby licencí a záznamy
//   připojení projektů (pairwise pseudonymy). Dětská data,
//   profily, pokrok, sync dokumenty ani adresa se do
//   Controlu nemigrují; /api/v1/id/* Sama se neruší.
// - Souhlas s ekosystémem se z projektových souhlasů Sama
//   NEVYMÝŠLÍ: Sam má souhlasy per projekt/druh, ne jeden
//   ConsentGrant s verzí textu. Migrovaný účet proto začíná
//   bez souhlasu (stav none) a udělí ho nově ve vlastním
//   prostředí; do té doby ověření pro každý projekt odmítne.
//   Odvolaný souhlas v Controlu opakovaný běh nikdy nevrátí.
// - Heslo: Sam ukládá scryptSync(password, saltHex, 64)
//   s výchozími parametry Node (N=16384, r=8, p=1) ve
//   tvaru "saltHex:hashHex" (server/auth.mjs Sama). Control
//   ověřuje "scrypt$N$r$p$salt$hash" (base64url) podle
//   parametrů v řetězci, takže převod je bezztrátový:
//   sůl je v Samovi hex řetězec použitý jako UTF-8 sůl.
//   Nečitelný/cizí formát hashe se nepřenáší — účet dostane
//   nepoužitelný hash a příznak password_reset_required.
//   PIN, session tokeny ani klíče se nemigrují nikdy.
// - Slučování účtů nikdy automaticky podle e-mailu:
//   existující účet v Controlu bez migrační vazby i známý
//   externí účet (Táta má právo) = kolize, zastavit a
//   nahlásit, nic nepřepsat.
// - Účet, souhlas, zařízení i licence v Controlu jsou
//   provázané napříč projekty z registru (pairwise
//   pseudonym per projekt, claimy podle kontraktu §4,
//   odvolání platí všude) — migrace nevytváří izolovaný
//   účet jen pro jeden projekt. Licence Sama si drží svůj
//   původní rozsah (BEZPECNE_SE_SAMEM); rozšíření rozsahu
//   napříč projekty je vědomý krok v Controlu, ne vedlejší
//   účinek migrace.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { ensureIdentityTables } from "./identity.mjs";
import { ensureLicenceTables } from "./licences.mjs";

export const MIGRATION_SOURCE = "bezpecne-se-samem-backend";

// Client app / projekt Sama -> product_id v registru Controlu.
export const SAM_PROJECT_MAP = Object.freeze({
  "bezpecne-se-samem": "BEZPECNE_SE_SAMEM",
  "samovy-minihry": "SAMOVY_MINIHY",
  "matematika-se-samem": "MATEMATIKA_SE_SAMEM",
  "rodinny-kalendar-a-ritualy": "RODINNY_KALENDAR",
});

// Výchozí parametry scrypt v Node (crypto.scryptSync bez
// options) — tak hashuje backend Sama (server/auth.mjs).
export const SAM_SCRYPT_PARAMS = Object.freeze({ N: 16384, r: 8, p: 1 });

function sha256hex(value) {
  return createHash("sha256").update(String(value)).digest("hex");
}

function tableExists(db, name) {
  if (!db) return false;
  return !!db.prepare(
    "SELECT 1 AS x FROM sqlite_master WHERE type='table' AND name=?",
  ).get(name);
}

function columns(db, table) {
  if (!tableExists(db, table)) return [];
  return db.prepare(`PRAGMA table_info(${table})`).all().map((r) => r.name);
}

function count(db, table, where = "", params = []) {
  if (!tableExists(db, table)) return 0;
  return Number(db.prepare(
    `SELECT COUNT(*) AS n FROM ${table} ${where}`,
  ).get(...params).n);
}

// Převod hashe hesla Sama do formátu Controlu. Vrací
// { hash, converted } — converted=false znamená formát,
// který doložitelně převést nejde (účet půjde do obnovy).
export function convertSamPasswordHash(stored) {
  const match = /^([0-9a-f]{32}):([0-9a-f]{128})$/.exec(
    String(stored ?? ""));
  if (!match) return { hash: null, converted: false };
  const [, saltHex, hashHex] = match;
  // Sam předává sůl jako hex ŘETĚZEC; scrypt ji bere jako
  // UTF-8 bajty toho řetězce, ne jako dekódovaných 16 B.
  const salt = Buffer.from(saltHex, "utf8");
  const hash = Buffer.from(hashHex, "hex");
  const { N, r, p } = SAM_SCRYPT_PARAMS;
  return {
    hash: ["scrypt", N, r, p,
      salt.toString("base64url"), hash.toString("base64url")].join("$"),
    converted: true,
  };
}

function unusablePasswordHash() {
  // Náhodný hash ve formátu Controlu; heslo k němu nikdo
  // nezná, přihlášení heslem je do obnovy nemožné.
  const salt = randomBytes(16).toString("base64url");
  const hash = randomBytes(64).toString("base64url");
  return `scrypt$65536$8$1$${salt}$${hash}`;
}

// Aditivní tabulky migrace v cílové DB: vazba zdrojový účet
// -> účet Controlu (idempotence, rollback) a příznak obnovy
// hesla. Volá se jen při ostrém zápisu, nikdy v dry-runu.
export function ensureMigrationTables(db) {
  ensureIdentityTables(db);
  ensureLicenceTables(db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS synthesis_migration_map (
      source TEXT NOT NULL,
      source_user_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      run_id TEXT NOT NULL,
      migrated_at TEXT NOT NULL,
      PRIMARY KEY (source, source_user_id)
    );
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
  const auditCols = columns(db, "audit");
  if (!auditCols.includes("actor")) {
    db.exec("ALTER TABLE audit ADD COLUMN actor TEXT");
  }
  if (!auditCols.includes("correlation_id")) {
    db.exec("ALTER TABLE audit ADD COLUMN correlation_id TEXT");
  }
  const accountCols = columns(db, "synthesis_accounts");
  if (!accountCols.includes("password_reset_required")) {
    db.exec(`ALTER TABLE synthesis_accounts
      ADD COLUMN password_reset_required INTEGER NOT NULL DEFAULT 0`);
  }
  if (!accountCols.includes("email_verified_at")) {
    db.exec("ALTER TABLE synthesis_accounts ADD COLUMN email_verified_at TEXT");
  }
}

// Načte pilotní účet ze zdrojové DB Sama. Čte jen účetní
// tabulky; dětských dat/sync dokumentů se nedotkne ani
// obsahem (jen počty řádků pro zprávu o tom, co zůstává).
export function readSamAccount(sourceDb, { email = null, userId = null } = {}) {
  if (!tableExists(sourceDb, "users")) {
    throw new Error("Zdrojová DB nemá tabulku users — není to DB backendu Sama.");
  }
  const userCols = columns(sourceDb, "users");
  const wanted = ["id", "email", "password_hash", "role", "created_at",
    "email_verified_at", "family_id"].filter((c) => userCols.includes(c));
  let user = null;
  if (userId != null) {
    user = sourceDb.prepare(
      `SELECT ${wanted.join(", ")} FROM users WHERE id = ?`).get(userId);
  } else if (email) {
    user = sourceDb.prepare(
      `SELECT ${wanted.join(", ")} FROM users WHERE lower(email) = lower(?)`,
    ).get(email);
  }
  if (!user) return null;

  const devices = tableExists(sourceDb, "sessions")
    ? sourceDb.prepare(
      `SELECT device_id, MAX(device_label) AS device_label,
              MAX(last_seen_at) AS last_seen_at,
              COUNT(*) AS sessions
         FROM sessions
        WHERE user_id = ? AND device_id IS NOT NULL AND device_id != ''
        GROUP BY device_id`).all(user.id)
    : [];
  const clientApps = tableExists(sourceDb, "sessions")
    ? sourceDb.prepare(
      `SELECT client_app, MIN(created_at) AS first_seen_at
         FROM sessions WHERE user_id = ?
        GROUP BY client_app`).all(user.id)
    : [];
  const projectConsents = tableExists(sourceDb, "project_consents")
    ? sourceDb.prepare(
      `SELECT project_id, kind, granted, updated_at
         FROM project_consents WHERE user_id = ?
        ORDER BY project_id, kind`).all(user.id)
    : [];
  const licences = tableExists(sourceDb, "licenses")
    ? sourceDb.prepare(
      `SELECT license_id, product_id, edition, kind, entitlements,
              issued_at, expires_at, revoked_at
         FROM licenses WHERE lower(holder_email) = lower(?)`,
    ).all(user.email)
    : [];
  // Jen počty — obsah dětských dat se nečte ani nepřenáší.
  const leftBehind = {};
  for (const table of ["sync_documents", "profile_unlocks",
    "sessions", "consent_records"]) {
    leftBehind[table] = tableExists(sourceDb, table) &&
        columns(sourceDb, table).includes("user_id")
      ? count(sourceDb, table, "WHERE user_id = ?", [user.id]) : 0;
  }
  leftBehind.profile_tombstones = tableExists(sourceDb, "profile_tombstones") &&
      user.family_id
    ? count(sourceDb, "profile_tombstones", "WHERE family_id = ?",
      [user.family_id]) : 0;
  return { user, devices, clientApps, projectConsents, licences, leftBehind };
}

function targetCounts(db) {
  return {
    accounts: count(db, "synthesis_accounts"),
    devices: count(db, "synthesis_devices"),
    connections: count(db, "synthesis_project_connections"),
    licences: count(db, "synthesis_licences"),
    consentGrants: count(db, "synthesis_consent_grants"),
    migrationMap: count(db, "synthesis_migration_map"),
  };
}

function deviceIdFor(sourceUserId, samDeviceId) {
  return `syn-dev-mig-${sha256hex(
    `${MIGRATION_SOURCE}:${sourceUserId}:${samDeviceId}`).slice(0, 32)}`;
}

function licenceIdFor(samLicenceId) {
  return `syn-lic-mig-${sha256hex(
    `${MIGRATION_SOURCE}:${samLicenceId}`).slice(0, 32)}`;
}

// Sestaví plán migrace bez jediného zápisu. targetDb smí být
// null (cíl zatím neexistuje) nebo otevřená read-only DB.
export function planMigration(sourceDb, targetDb, {
  email = null, userId = null, knownExternalEmails = [],
  forcePasswordReset = false,
} = {}) {
  const source = readSamAccount(sourceDb, { email, userId });
  if (!source) {
    return { ok: false, reason: "source_account_not_found", plan: null };
  }
  const { user } = source;
  const normalizedEmail = String(user.email).trim().toLowerCase();
  const collisions = [];
  const warnings = [];

  const mapping = targetDb && tableExists(targetDb, "synthesis_migration_map")
    ? targetDb.prepare(
      `SELECT * FROM synthesis_migration_map
        WHERE source = ? AND source_user_id = ?`,
    ).get(MIGRATION_SOURCE, String(user.id))
    : null;
  const existingByEmail = targetDb &&
      tableExists(targetDb, "synthesis_accounts")
    ? targetDb.prepare(
      "SELECT id, email, status FROM synthesis_accounts WHERE lower(email) = ?",
    ).get(normalizedEmail)
    : null;

  if (existingByEmail && !mapping) {
    collisions.push({
      kind: "existing_control_account",
      detail: "V Controlu už existuje účet se stejným e-mailem bez " +
        "migrační vazby. Automatické sloučení podle e-mailu je " +
        "zakázané — rozhodne člověk po ověření totožnosti.",
    });
  }
  if (mapping && existingByEmail && mapping.account_id !== existingByEmail.id) {
    collisions.push({
      kind: "mapping_email_mismatch",
      detail: "Migrační vazba míří na jiný účet, než jaký má e-mail. " +
        "Zastavit a zkontrolovat ručně.",
    });
  }
  const external = knownExternalEmails
    .map((e) => String(e).trim().toLowerCase());
  if (!mapping && external.includes(normalizedEmail)) {
    collisions.push({
      kind: "known_external_account",
      detail: "E-mail patří i známému externímu účtu (např. Táta má " +
        "právo). Sloučení jen se souhlasem a ověřením, ne migrací.",
    });
  }

  const password = forcePasswordReset
    ? { hash: null, converted: false }
    : convertSamPasswordHash(user.password_hash);
  if (!password.converted) {
    warnings.push(forcePasswordReset
      ? "Heslo se nepřenáší (vynucená obnova): účet bude označený " +
        "k obnově hesla ve vlastním prostředí."
      : "Hash hesla nemá doložený formát Sama; nepřenáší se a účet " +
        "bude označený k obnově hesla.");
  } else {
    warnings.push(
      "Hash hesla se převádí bezztrátově do formátu Controlu " +
      "(scrypt N=16384 z výchozích parametrů Node u Sama); " +
      "po prvním přihlášení je vhodné ho přepočítat na " +
      "silnější parametry Controlu (zatím neimplementováno).");
  }

  const projects = new Map();
  for (const row of source.clientApps) {
    const productId = SAM_PROJECT_MAP[row.client_app];
    if (productId) {
      projects.set(productId, {
        productId, sourceClientApp: row.client_app,
        firstSeenAt: row.first_seen_at ?? null,
      });
    } else {
      warnings.push(`Neznámá client_app „${row.client_app}“ se nemigruje.`);
    }
  }
  for (const row of source.projectConsents) {
    const productId = SAM_PROJECT_MAP[row.project_id];
    if (productId && !projects.has(productId)) {
      projects.set(productId, {
        productId, sourceClientApp: row.project_id, firstSeenAt: null,
      });
    }
  }

  const grantedConsents = source.projectConsents.filter((c) => c.granted === 1);
  const revokedConsents = source.projectConsents.filter((c) => c.granted !== 1);

  const plan = {
    source: MIGRATION_SOURCE,
    sourceUserId: String(user.id),
    // E-mail je v plánu jen pro obsluhu nástroje; do auditu
    // ani reportů bez osobních údajů nepatří.
    email: normalizedEmail,
    alreadyMigrated: Boolean(mapping),
    accountId: mapping?.account_id ?? null,
    emailVerified: Boolean(user.email_verified_at),
    passwordConverted: password.converted,
    passwordResetRequired: !password.converted,
    devices: source.devices.map((d) => ({
      targetDeviceId: deviceIdFor(user.id, d.device_id),
      name: d.device_label ?? "",
      lastSeenAt: d.last_seen_at ?? null,
      sessions: Number(d.sessions),
    })),
    projects: [...projects.values()],
    licences: source.licences.map((l) => ({
      targetLicenceId: licenceIdFor(l.license_id),
      sourceLicenceId: l.license_id,
      edition: l.edition === "GRANTED_PARTNER"
        ? (l.kind === "school" ? "SCHOOL" : "ORGANIZATION")
        : "COMMUNITY",
      // Rozsah zůstává původní; rozšíření napříč projekty je
      // vědomý krok správce v Controlu, ne migrace.
      projects: [l.product_id || "BEZPECNE_SE_SAMEM"],
      entitlements: safeJsonArray(l.entitlements),
      issuedAt: l.issued_at, expiresAt: l.expires_at ?? null,
      revoked: Boolean(l.revoked_at),
    })),
    sourceConsents: {
      granted: grantedConsents.length,
      revoked: revokedConsents.length,
      note: "Projektové souhlasy Sama se nepřevádějí na souhlas " +
        "s ekosystémem; účet ho udělí nově ve vlastním prostředí.",
    },
    leftBehind: source.leftBehind,
    collisions,
    warnings,
    countsBefore: targetDb ? targetCounts(targetDb) : null,
  };
  return { ok: collisions.length === 0, reason: collisions[0]?.kind ?? null, plan };
}

function safeJsonArray(value) {
  try {
    const parsed = JSON.parse(value ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}

// Ostrý zápis plánu do cílové DB v jedné transakci.
// Idempotentní: opakovaný běh najde vazbu a jen doplní
// chybějící zařízení/licence/připojení, nic nezdvojí a
// odvolaný souhlas ani odebrané zařízení neoživí.
export function applyMigration(sourceDb, targetDb, {
  email = null, userId = null, knownExternalEmails = [],
  forcePasswordReset = false, nowIso = () => new Date().toISOString(),
  runId = randomUUID(),
} = {}) {
  ensureMigrationTables(targetDb);
  const { ok, reason, plan } = planMigration(sourceDb, targetDb, {
    email, userId, knownExternalEmails, forcePasswordReset,
  });
  if (!ok) return { ok: false, reason, plan, applied: null };
  const source = readSamAccount(sourceDb, { email, userId });
  const ts = nowIso();
  const countsBefore = targetCounts(targetDb);
  const applied = {
    runId, accountCreated: false, devicesCreated: 0,
    connectionsCreated: 0, licencesCreated: 0, licencesBound: 0,
  };

  targetDb.exec("BEGIN IMMEDIATE");
  try {
    let accountId = plan.accountId;
    if (!accountId) {
      accountId = randomUUID();
      const password = forcePasswordReset
        ? { hash: null, converted: false }
        : convertSamPasswordHash(source.user.password_hash);
      targetDb.prepare(
        `INSERT INTO synthesis_accounts
           (id, email, password_hash, language, status,
            verification_level, created_at,
            password_reset_required, email_verified_at)
         VALUES (?, ?, ?, 'cs', 'active', ?, ?, ?, ?)`,
      ).run(
        accountId, plan.email,
        password.converted ? password.hash : unusablePasswordHash(),
        // Ověřený e-mail u Sama = úroveň 1 (ověřený kontakt),
        // jinak 0. Vyšší úrovně migrace nikdy nevymýšlí.
        plan.emailVerified ? 1 : 0,
        source.user.created_at ?? ts,
        password.converted ? 0 : 1,
        source.user.email_verified_at ?? null,
      );
      targetDb.prepare(
        `INSERT INTO synthesis_migration_map
           (source, source_user_id, account_id, run_id, migrated_at)
         VALUES (?, ?, ?, ?, ?)`,
      ).run(MIGRATION_SOURCE, plan.sourceUserId, accountId, runId, ts);
      applied.accountCreated = true;
    }
    applied.accountId = accountId;

    for (const device of plan.devices) {
      const existing = targetDb.prepare(
        "SELECT id, account_id, status FROM synthesis_devices WHERE id = ?",
      ).get(device.targetDeviceId);
      if (existing && existing.account_id !== accountId) {
        throw new Error(
          "Kolize zařízení: cílové zařízení patří jinému účtu.");
      }
      if (!existing) {
        targetDb.prepare(
          `INSERT INTO synthesis_devices
             (id, account_id, name, public_key, status,
              created_at, last_seen_at)
           VALUES (?, ?, ?, NULL, 'active', ?, ?)`,
        ).run(device.targetDeviceId, accountId, device.name, ts,
          device.lastSeenAt);
        applied.devicesCreated += 1;
      }
    }

    for (const project of plan.projects) {
      const existing = targetDb.prepare(
        `SELECT pseudonym FROM synthesis_project_connections
          WHERE account_id = ? AND product_id = ?`,
      ).get(accountId, project.productId);
      if (!existing) {
        targetDb.prepare(
          `INSERT INTO synthesis_project_connections
             (account_id, product_id, pseudonym,
              first_connected_at, last_verified_at)
           VALUES (?, ?, ?, ?, NULL)`,
        ).run(accountId, project.productId,
          `syn-ps-${randomUUID()}`, project.firstSeenAt ?? ts);
        applied.connectionsCreated += 1;
      }
    }

    // Licence navázaná na účet a první aktivní zařízení
    // účtu (pokud existuje). Rozsah projektů zůstává
    // původní; použitelnost napříč projekty řídí rozsah
    // a entitlement v Controlu, ne vlastní licence projektu.
    const firstDevice = plan.devices[0]?.targetDeviceId ?? null;
    for (const licence of plan.licences) {
      const existing = targetDb.prepare(
        "SELECT id, account_id FROM synthesis_licences WHERE id = ?",
      ).get(licence.targetLicenceId);
      if (existing && existing.account_id &&
          existing.account_id !== accountId) {
        throw new Error("Kolize licence: cílová licence patří jinému účtu.");
      }
      if (!existing) {
        targetDb.prepare(
          `INSERT INTO synthesis_licences
             (id, account_ref, installation_ref, account_id, device_id,
              edition, status, projects_json, entitlements_json,
              issued_at, expires_at, revoked_at, created_by, created_at)
           VALUES (?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          licence.targetLicenceId, accountId, firstDevice,
          licence.edition, licence.revoked ? "revoked" : "active",
          JSON.stringify(licence.projects),
          JSON.stringify(licence.entitlements),
          licence.issuedAt ?? ts, licence.expiresAt,
          licence.revoked ? ts : null,
          "migrace-sama-etapa1-krok4", ts,
        );
        applied.licencesCreated += 1;
      } else if (!existing.account_id) {
        targetDb.prepare(
          `UPDATE synthesis_licences
              SET account_id = ?, device_id = COALESCE(device_id, ?)
            WHERE id = ?`,
        ).run(accountId, firstDevice, licence.targetLicenceId);
        applied.licencesBound += 1;
      }
    }

    // Audit bez osobních údajů: jen počty, zdroj a run id.
    targetDb.prepare(
      `INSERT INTO audit
         (action, product_id, license_id, feature_key, detail_json,
          created_at, actor, correlation_id)
       VALUES ('synthesis_id_migration_applied', NULL, NULL, NULL, ?, ?, ?, ?)`,
    ).run(JSON.stringify({
      source: MIGRATION_SOURCE,
      sourceUserId: plan.sourceUserId,
      accountCreated: applied.accountCreated,
      devicesCreated: applied.devicesCreated,
      connectionsCreated: applied.connectionsCreated,
      licencesCreated: applied.licencesCreated,
      passwordConverted: plan.passwordConverted,
      consentMigrated: false,
    }), ts, "migration-tool", runId);

    targetDb.exec("COMMIT");
  } catch (err) {
    targetDb.exec("ROLLBACK");
    throw err;
  }

  const countsAfter = targetCounts(targetDb);
  const orphans = orphanCheck(targetDb, applied.accountId);
  return {
    ok: orphans.length === 0,
    reason: orphans.length ? "orphan_rows" : null,
    plan, applied, countsBefore, countsAfter, orphans,
  };
}

// Žádný účet bez vazby: zařízení/připojení/licence
// migrovaného účtu musí mířit na existující účet a
// licence na existující zařízení (nebo žádné).
export function orphanCheck(db, accountId) {
  const problems = [];
  const checks = [
    ["synthesis_devices", "account_id"],
    ["synthesis_project_connections", "account_id"],
    ["synthesis_licences", "account_id"],
    ["synthesis_consent_grants", "account_id"],
  ];
  for (const [table, col] of checks) {
    if (!tableExists(db, table)) continue;
    const n = count(db, table,
      `WHERE ${col} = ? AND ${col} NOT IN (SELECT id FROM synthesis_accounts)`,
      [accountId]);
    if (n > 0) problems.push(`${table}: ${n} řádků bez účtu`);
  }
  if (tableExists(db, "synthesis_licences") &&
      tableExists(db, "synthesis_devices")) {
    const n = Number(db.prepare(
      `SELECT COUNT(*) AS n FROM synthesis_licences
        WHERE account_id = ? AND device_id IS NOT NULL
          AND device_id NOT IN (SELECT id FROM synthesis_devices)`,
    ).get(accountId).n);
    if (n > 0) problems.push(`synthesis_licences: ${n} licencí bez zařízení`);
  }
  return problems;
}

// Návrat migrace v lokální DB: smaže jen to, co migrace
// vytvořila (podle vazby), ostatních účtů se nedotkne.
// Když účet mezitím získal souhlas/relace (tedy se začal
// používat), návrat bez force odmítne — hrozila by ztráta.
export function rollbackMigration(targetDb, {
  sourceUserId, force = false, nowIso = () => new Date().toISOString(),
} = {}) {
  ensureMigrationTables(targetDb);
  const mapping = targetDb.prepare(
    `SELECT * FROM synthesis_migration_map
      WHERE source = ? AND source_user_id = ?`,
  ).get(MIGRATION_SOURCE, String(sourceUserId));
  if (!mapping) return { ok: false, reason: "mapping_not_found" };
  const accountId = mapping.account_id;
  const consentCount = count(targetDb, "synthesis_consent_grants",
    "WHERE account_id = ?", [accountId]);
  const sessionCount = count(targetDb, "synthesis_sessions",
    "WHERE account_id = ?", [accountId]);
  if (!force && (consentCount > 0 || sessionCount > 0)) {
    return {
      ok: false, reason: "account_in_use",
      detail: "Účet už má souhlas nebo relace; návrat by ztratil " +
        "data. V lokální testovací DB lze vynutit přepínačem force.",
      consentCount, sessionCount,
    };
  }
  const countsBefore = targetCounts(targetDb);
  targetDb.exec("BEGIN IMMEDIATE");
  try {
    const deleted = {};
    for (const [key, sql] of [
      ["licences", "DELETE FROM synthesis_licences WHERE account_id = ?"],
      ["connections",
        "DELETE FROM synthesis_project_connections WHERE account_id = ?"],
      ["devices", "DELETE FROM synthesis_devices WHERE account_id = ?"],
      ["consents",
        "DELETE FROM synthesis_consent_grants WHERE account_id = ?"],
      ["sessions", "DELETE FROM synthesis_sessions WHERE account_id = ?"],
      ["presentations",
        "DELETE FROM synthesis_presentations WHERE account_id = ?"],
    ]) {
      deleted[key] = Number(targetDb.prepare(sql).run(accountId).changes);
    }
    deleted.account = Number(targetDb.prepare(
      "DELETE FROM synthesis_accounts WHERE id = ?").run(accountId).changes);
    deleted.mapping = Number(targetDb.prepare(
      `DELETE FROM synthesis_migration_map
        WHERE source = ? AND source_user_id = ?`,
    ).run(MIGRATION_SOURCE, String(sourceUserId)).changes);
    targetDb.prepare(
      `INSERT INTO audit
         (action, detail_json, created_at, actor, correlation_id)
       VALUES ('synthesis_id_migration_rolled_back', ?, ?, ?, ?)`,
    ).run(JSON.stringify({
      source: MIGRATION_SOURCE, sourceUserId: String(sourceUserId), deleted,
    }), nowIso(), "migration-tool", mapping.run_id);
    targetDb.exec("COMMIT");
    return {
      ok: true, deleted, countsBefore, countsAfter: targetCounts(targetDb),
    };
  } catch (err) {
    targetDb.exec("ROLLBACK");
    throw err;
  }
}
