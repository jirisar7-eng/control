/** Etapa 1 krok 4: dry-run a nástroj migrace pilotního
 * účtu ze Sama do Controlu. Jen syntetická data; hesla
 * v testu nejsou skutečná. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import {
  applyMigration, convertSamPasswordHash, planMigration,
  rollbackMigration,
} from "../src/migration-sam.mjs";
import {
  consentGranted, ensureIdentityTables, issuePresentation,
  recordConsent, verifyPresentation,
} from "../src/identity.mjs";
import { accountEntitlement } from "../src/identity.mjs";
import { ensureLicenceTables } from "../src/licences.mjs";
import { verifyPassword } from "../src/auth.mjs";

const PILOT_EMAIL = "pilot.migrace@example.invalid";
const PILOT_PW = "synteticke-heslo-pilota-1";
const NOW = () => "2026-12-22T11:50:00.000Z";

// Hash přesně jako backend Sama: scryptSync(password,
// saltHex, 64) s výchozími parametry Node, tvar salt:hash.
function samHash(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

function samDb({ withDevice = true, revokedConsents = false,
  passwordHash = samHash(PILOT_PW), email = PILOT_EMAIL } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT, email_verified_at TEXT, family_id TEXT,
      failed_login_count INTEGER NOT NULL DEFAULT 0, locked_until TEXT);
    CREATE TABLE families (id TEXT PRIMARY KEY, created_at TEXT);
    CREATE TABLE sessions (
      token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL,
      expires_at TEXT, created_at TEXT, client_app TEXT,
      device_id TEXT, device_label TEXT, last_seen_at TEXT);
    CREATE TABLE project_consents (
      user_id INTEGER NOT NULL, project_id TEXT NOT NULL,
      kind TEXT NOT NULL, granted INTEGER NOT NULL, updated_at TEXT,
      PRIMARY KEY (user_id, project_id, kind));
    CREATE TABLE consent_records (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, kind TEXT,
      granted INTEGER, consent_version TEXT, created_at TEXT,
      project_id TEXT);
    CREATE TABLE licenses (
      license_id TEXT PRIMARY KEY, product_id TEXT, edition TEXT,
      kind TEXT, holder_name TEXT, holder_email TEXT,
      entitlements TEXT, issued_at TEXT, expires_at TEXT,
      revoked_at TEXT, created_by TEXT, usage_types TEXT);
    CREATE TABLE sync_documents (
      user_id INTEGER, scope TEXT, doc_key TEXT, doc_id TEXT,
      payload TEXT, version INTEGER, updated_at TEXT, updated_by TEXT);
    CREATE TABLE profile_unlocks (
      id TEXT PRIMARY KEY, user_id INTEGER, family_id TEXT,
      profile_id TEXT);
    CREATE TABLE profile_tombstones (
      profile_id TEXT PRIMARY KEY, family_id TEXT,
      deleted_at TEXT, purge_after TEXT);
  `);
  db.prepare(
    `INSERT INTO users (id, email, password_hash, created_at,
       email_verified_at, family_id)
     VALUES (1, ?, ?, '2026-12-01T10:00:00.000Z',
       '2026-12-01T10:05:00.000Z', 'SYN-ID-FAMILY-synteticka')`,
  ).run(email, passwordHash);
  const deviceId = withDevice
    ? "SYN-SAM-DEVICE-11111111-2222-4333-8444-555555555555" : null;
  const session = db.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at,
       created_at, client_app, device_id, device_label, last_seen_at)
     VALUES (?, 1, '2027-01-01T00:00:00.000Z', ?, ?, ?, ?, ?)`);
  session.run("hash1", "2026-12-20T10:00:00.000Z",
    "bezpecne-se-samem", deviceId, "Syntetický telefon",
    "2026-12-22T09:00:00.000Z");
  session.run("hash2", "2026-12-21T10:00:00.000Z",
    "matematika-se-samem", deviceId, "Syntetický telefon",
    "2026-12-22T09:30:00.000Z");
  session.run("hash3", "2026-12-21T11:00:00.000Z",
    "rodinny-kalendar-a-ritualy", deviceId, "Syntetický telefon",
    "2026-12-22T09:45:00.000Z");
  const consent = db.prepare(
    `INSERT INTO project_consents
       (user_id, project_id, kind, granted, updated_at)
     VALUES (1, ?, ?, ?, '2026-12-20T10:00:00.000Z')`);
  consent.run("bezpecne-se-samem", "sync", revokedConsents ? 0 : 1);
  consent.run("shared", "shared_profiles", revokedConsents ? 0 : 1);
  db.prepare(
    `INSERT INTO licenses (license_id, product_id, edition, kind,
       holder_name, holder_email, entitlements, issued_at)
     VALUES ('lic-synteticka-1', 'BEZPECNE_SE_SAMEM', 'COMMUNITY',
       NULL, 'Syntetický rodič', ?, '["sam.training.core"]',
       '2026-12-01T10:00:00.000Z')`).run(email);
  // Dětská data: obsah se nesmí číst ani migrovat.
  db.prepare(
    `INSERT INTO sync_documents VALUES
       (1, 'bezpecne-se-samem', 'profiles', 'doc1',
        '{"tajne":"detska-data"}', 1, '2026-12-20', 'test')`).run();
  return db;
}

function controlDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE products (
      product_id TEXT PRIMARY KEY, name TEXT NOT NULL,
      entitlements_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active');
  `);
  for (const [id, name] of [
    ["BEZPECNE_SE_SAMEM", "Bezpečně se Samem"],
    ["MATEMATIKA_SE_SAMEM", "Matematika se Samem"],
    ["RODINNY_KALENDAR", "Rodinný kalendář"],
    ["SAMOVY_MINIHY", "Samovy minihry"],
  ]) {
    db.prepare(
      "INSERT INTO products (product_id, name, created_at) VALUES (?, ?, ?)",
    ).run(id, name, "2026-12-22T00:00:00.000Z");
  }
  ensureIdentityTables(db);
  ensureLicenceTables(db);
  return db;
}

function count(db, table) {
  return Number(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n);
}

test("převod hashe hesla Sama je bezztrátový a ověřitelný v Controlu", async () => {
  const converted = convertSamPasswordHash(samHash(PILOT_PW));
  assert.equal(converted.converted, true);
  assert.match(converted.hash, /^scrypt\$16384\$8\$1\$/);
  assert.equal(await verifyPassword(PILOT_PW, converted.hash), true);
  assert.equal(await verifyPassword("spatne-heslo-123", converted.hash), false);
  assert.equal(convertSamPasswordHash("bcrypt$neco").converted, false);
  assert.equal(convertSamPasswordHash("").converted, false);
});

test("dry-run nic nezapisuje a plán je provázaný napříč projekty", () => {
  const source = samDb();
  const target = controlDb();
  const { ok, plan } = planMigration(source, target, { email: PILOT_EMAIL });
  assert.equal(ok, true);
  assert.equal(plan.alreadyMigrated, false);
  assert.equal(plan.passwordConverted, true);
  assert.deepEqual(plan.projects.map((p) => p.productId).sort(),
    ["BEZPECNE_SE_SAMEM", "MATEMATIKA_SE_SAMEM", "RODINNY_KALENDAR"]);
  assert.equal(plan.devices.length, 1);
  assert.equal(plan.licences.length, 1);
  assert.deepEqual(plan.licences[0].projects, ["BEZPECNE_SE_SAMEM"]);
  assert.equal(plan.leftBehind.sync_documents, 1);
  assert.equal(count(target, "synthesis_accounts"), 0);
  assert.equal(count(target, "synthesis_licences"), 0);
});

test("apply + idempotence + souhlas se nevymýšlí + pseudonymy per projekt", async () => {
  const source = samDb();
  const target = controlDb();
  const first = applyMigration(source, target,
    { email: PILOT_EMAIL, nowIso: NOW, runId: "run-test-1" });
  assert.equal(first.ok, true, JSON.stringify(first.orphans));
  assert.equal(first.applied.accountCreated, true);
  assert.equal(first.countsAfter.accounts, 1);
  const accountId = first.applied.accountId;

  // Heslo po migraci ověří Control; úroveň 1 z ověřeného e-mailu.
  const account = target.prepare(
    "SELECT * FROM synthesis_accounts WHERE id = ?").get(accountId);
  assert.equal(await verifyPassword(PILOT_PW, account.password_hash), true);
  assert.equal(account.verification_level, 1);
  assert.equal(account.password_reset_required, 0);

  // Souhlas s ekosystémem migrace nevytvořila.
  assert.equal(consentGranted(target, accountId), false);
  assert.equal(count(target, "synthesis_consent_grants"), 0);
  // Dětská data v cíli nejsou: žádná sync tabulka ani payload.
  assert.equal(target.prepare(
    "SELECT name FROM sqlite_master WHERE name='sync_documents'").get(),
    undefined);

  // Druhý běh nic nezdvojí.
  const second = applyMigration(source, target,
    { email: PILOT_EMAIL, nowIso: NOW, runId: "run-test-2" });
  assert.equal(second.ok, true);
  assert.equal(second.applied.accountCreated, false);
  assert.equal(second.applied.devicesCreated, 0);
  assert.equal(second.applied.licencesCreated, 0);
  assert.equal(count(target, "synthesis_accounts"), 1);
  assert.equal(count(target, "synthesis_devices"), 1);
  assert.equal(count(target, "synthesis_licences"), 1);
  assert.equal(count(target, "synthesis_project_connections"), 3);

  // Pseudonym jiný pro každý projekt, stabilní per projekt.
  const pseudonyms = target.prepare(
    `SELECT product_id, pseudonym FROM synthesis_project_connections
      WHERE account_id = ?`).all(accountId);
  assert.equal(new Set(pseudonyms.map((p) => p.pseudonym)).size, 3);

  // Audit bez e-mailu.
  const audit = target.prepare(
    "SELECT detail_json FROM audit WHERE action LIKE 'synthesis_id_migration%'",
  ).all();
  assert.ok(audit.length >= 2);
  assert.ok(!JSON.stringify(audit).includes(PILOT_EMAIL));
});

test("provázání napříč projekty: souhlas, licence a odvolání platí všude", () => {
  const source = samDb();
  const target = controlDb();
  const { applied } = applyMigration(source, target,
    { email: PILOT_EMAIL, nowIso: NOW });
  const accountId = applied.accountId;

  // Bez souhlasu ověření odmítne každý projekt.
  let pres = issuePresentation(target, accountId, "RODINNY_KALENDAR", NOW);
  let verified = verifyPresentation(target, {
    presentationToken: pres.presentationToken,
    productId: "RODINNY_KALENDAR", productStatus: "active", nowIso: NOW,
  });
  assert.equal(verified.ok, false);
  assert.equal(verified.reason, "consent_required");

  // Po udělení souhlasu v prostředí projde Kalendář i Matematika,
  // každý s jiným pseudonymem.
  recordConsent(target, accountId, true, NOW);
  const seen = {};
  for (const productId of ["RODINNY_KALENDAR", "MATEMATIKA_SE_SAMEM",
    "BEZPECNE_SE_SAMEM"]) {
    pres = issuePresentation(target, accountId, productId, NOW);
    verified = verifyPresentation(target, {
      presentationToken: pres.presentationToken,
      productId, productStatus: "active", nowIso: NOW,
    });
    assert.equal(verified.ok, true, productId);
    seen[productId] = verified.pseudonym;
  }
  assert.equal(new Set(Object.values(seen)).size, 3);

  // Licence Sama drží rozsah BEZPECNE_SE_SAMEM: entitlement
  // pro Sama ano, pro Kalendář zatím ne.
  assert.equal(accountEntitlement(
    target, accountId, "BEZPECNE_SE_SAMEM", "sam.training.core").granted,
    true);
  assert.equal(accountEntitlement(
    target, accountId, "RODINNY_KALENDAR", "sam.training.core").granted,
    false);
  // Vědomé rozšíření rozsahu v Controlu (jedna licence napříč
  // projekty) zpřístupní entitlement i dalším projektům bez
  // nové licence.
  target.prepare(
    `UPDATE synthesis_licences SET projects_json = ?
      WHERE account_id = ?`,
  ).run(JSON.stringify(
    ["BEZPECNE_SE_SAMEM", "RODINNY_KALENDAR", "MATEMATIKA_SE_SAMEM"]),
    accountId);
  assert.equal(accountEntitlement(
    target, accountId, "RODINNY_KALENDAR", "sam.training.core").granted,
    true);
  assert.equal(accountEntitlement(
    target, accountId, "MATEMATIKA_SE_SAMEM", "sam.training.core").granted,
    true);
  assert.equal(count(target, "synthesis_licences"), 1);

  // Odebrání zařízení zneplatní licenci všude.
  target.prepare(
    `UPDATE synthesis_devices SET status='revoked', revoked_at=?
      WHERE account_id = ?`).run(NOW(), accountId);
  for (const productId of ["BEZPECNE_SE_SAMEM", "RODINNY_KALENDAR"]) {
    assert.equal(accountEntitlement(
      target, accountId, productId, "sam.training.core").granted, false);
  }

  // Odvolání souhlasu platí všude a opakovaná migrace ho nevrátí.
  recordConsent(target, accountId, false, NOW);
  pres = issuePresentation(target, accountId, "BEZPECNE_SE_SAMEM", NOW);
  verified = verifyPresentation(target, {
    presentationToken: pres.presentationToken,
    productId: "BEZPECNE_SE_SAMEM", productStatus: "active", nowIso: NOW,
  });
  assert.equal(verified.ok, false);
  applyMigration(source, target, { email: PILOT_EMAIL, nowIso: NOW });
  assert.equal(consentGranted(target, accountId), false);
});

test("kolize: existující účet v Controlu i známý externí účet zastaví migraci", () => {
  const source = samDb();
  const target = controlDb();
  target.prepare(
    `INSERT INTO synthesis_accounts
       (id, email, password_hash, language, status,
        verification_level, created_at)
     VALUES ('existujici', ?, 'scrypt$16384$8$1$aa$bb', 'cs',
       'active', 0, ?)`,
  ).run(PILOT_EMAIL, NOW());
  const plan = planMigration(source, target, { email: PILOT_EMAIL });
  assert.equal(plan.ok, false);
  assert.equal(plan.reason, "existing_control_account");
  const applied = applyMigration(source, target, { email: PILOT_EMAIL });
  assert.equal(applied.ok, false);
  assert.equal(count(target, "synthesis_accounts"), 1);

  const target2 = controlDb();
  const external = planMigration(source, target2, {
    email: PILOT_EMAIL, knownExternalEmails: [PILOT_EMAIL],
  });
  assert.equal(external.ok, false);
  assert.equal(external.reason, "known_external_account");
});

test("odvolané projektové souhlasy a účet bez zařízení", () => {
  const source = samDb({ withDevice: false, revokedConsents: true });
  const target = controlDb();
  const { ok, plan, applied } = applyMigration(source, target,
    { email: PILOT_EMAIL, nowIso: NOW });
  assert.equal(ok, true);
  assert.equal(plan.devices.length, 0);
  assert.equal(plan.sourceConsents.revoked, 2);
  assert.equal(consentGranted(target, applied.accountId), false);
  // Licence bez zařízení je navázaná jen na účet a platí
  // podle rozsahu.
  const licence = target.prepare(
    "SELECT * FROM synthesis_licences WHERE account_id = ?",
  ).get(applied.accountId);
  assert.equal(licence.device_id, null);
  assert.equal(accountEntitlement(
    target, applied.accountId, "BEZPECNE_SE_SAMEM",
    "sam.training.core").granted, true);
});

test("nečitelný hash hesla = obnova hesla, ne přenos", async () => {
  const source = samDb({ passwordHash: "cizi-format-hashe" });
  const target = controlDb();
  const { applied, plan } = applyMigration(source, target,
    { email: PILOT_EMAIL, nowIso: NOW });
  assert.equal(plan.passwordResetRequired, true);
  const account = target.prepare(
    "SELECT * FROM synthesis_accounts WHERE id = ?").get(applied.accountId);
  assert.equal(account.password_reset_required, 1);
  assert.equal(await verifyPassword(PILOT_PW, account.password_hash), false);
});

test("rollback smaže jen migrované a používaný účet chrání", () => {
  const source = samDb();
  const target = controlDb();
  // Cizí účet, kterého se rollback nesmí dotknout.
  target.prepare(
    `INSERT INTO synthesis_accounts
       (id, email, password_hash, language, status,
        verification_level, created_at)
     VALUES ('cizi', 'cizi@example.invalid', 'scrypt$16384$8$1$aa$bb',
       'cs', 'active', 0, ?)`,
  ).run(NOW());
  const { applied } = applyMigration(source, target,
    { email: PILOT_EMAIL, nowIso: NOW });
  recordConsent(target, applied.accountId, true, NOW);
  const refused = rollbackMigration(target, { sourceUserId: 1 });
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, "account_in_use");
  const done = rollbackMigration(target,
    { sourceUserId: 1, force: true, nowIso: NOW });
  assert.equal(done.ok, true);
  assert.equal(count(target, "synthesis_accounts"), 1);
  assert.equal(count(target, "synthesis_devices"), 0);
  assert.equal(count(target, "synthesis_licences"), 0);
  assert.equal(count(target, "synthesis_migration_map"), 0);
  const again = rollbackMigration(target, { sourceUserId: 1 });
  assert.equal(again.ok, false);
});

test("CLI: dry-run nezakládá cíl, apply jen do lokální testovací DB", () => {
  const dir = mkdtempSync(join(tmpdir(), "migrace-sama-test-"));
  try {
    const sourcePath = join(dir, "sam-synteticka.db");
    const targetPath = join(dir, "control-test.db");
    const fixture = samDb();
    // Přenes fixture do souboru přes zálohu in-memory DB.
    fixture.prepare("VACUUM INTO ?").run(sourcePath);
    const cli = new URL("../scripts/migrace-uctu-sama.mjs", import.meta.url)
      .pathname;
    const dry = JSON.parse(execFileSync(process.execPath,
      [cli, "--source", sourcePath, "--target", targetPath,
        "--email", PILOT_EMAIL], { encoding: "utf8" }));
    assert.equal(dry.mode, "dry-run");
    assert.equal(dry.ok, true);
    assert.equal(existsSync(targetPath), false);

    // Apply bez pojistek selže.
    assert.throws(() => execFileSync(process.execPath,
      [cli, "--source", sourcePath, "--target", targetPath,
        "--email", PILOT_EMAIL, "--apply"],
      { encoding: "utf8", stdio: "pipe" }));
    assert.equal(existsSync(targetPath), false);

    const applied = JSON.parse(execFileSync(process.execPath,
      [cli, "--source", sourcePath, "--target", targetPath,
        "--email", PILOT_EMAIL, "--apply", "--local-test-db"],
      { encoding: "utf8" }));
    assert.equal(applied.ok, true);
    assert.equal(applied.countsAfter.accounts, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
