/** Synthesis ID v Controlu (Etapa 1, krok 1, 22. 12. 2026):
 * účet, souhlas jednou pro ekosystém, pairwise pseudonymy,
 * zařízení, relace, jednorázový presentation token a
 * ověření projektem přes scope identity:verify.
 * Jen syntetická data, testovací hesla nejsou skutečná. */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import {
  CONSENT_VERSION, ensureIdentityTables, issuePresentation,
} from "../src/identity.mjs";
import { ensureLicenceTables, verifyLicence } from "../src/licences.mjs";
import { openApiDocument } from "../src/openapi.mjs";

const SUPER = "super-sid@tatovacesta.cz";
const ADMIN_PW = "testovaci-heslo-sid-admin";
const USER = "rodic-sid@example.cz";
const USER_PW = "testovaci-heslo-rodice-1";
const SAM = "BEZPECNE_SE_SAMEM";
const MAT = "MATEMATIKA_SE_SAMEM"; // prepared
const DRUHY = "DRUHY_PROJEKT_TEST"; // active, zakládá fixture

async function start(dbPath = ":memory:") {
  const app = createApp({ dbPath });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, cookie,
  csrf, bearer } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined
        ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML */ }
  return { status: res.status, json, text };
}

// Fixture: super admin, druhý aktivní projekt, projektové
// klíče se scopem identity:verify pro SAM/DRUHY/MAT.
async function fixture() {
  const { app, base } = await start();
  await createOrResetAdminUser(app.db, SUPER, ADMIN_PW,
    { scryptParams: { N: 4096 } });
  const loginRes = await fetch(`${base}/v1/admin/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: SUPER, password: ADMIN_PW }),
  });
  const loginJson = await loginRes.json();
  const admin = {
    cookie: loginRes.headers.get("set-cookie")?.split(";")[0],
    csrf: loginJson.csrfToken,
  };
  const created = await req(base, "/v1/admin/products", {
    method: "POST", ...admin,
    body: { productId: DRUHY, name: "Druhý projekt (test)",
      status: "active" },
  });
  assert.equal(created.status, 201, created.text);
  const keys = {};
  for (const productId of [SAM, DRUHY, MAT]) {
    const key = await req(base,
      `/v1/admin/projects/${productId}/api-keys`, {
        method: "POST", ...admin,
        body: { name: "sid test", environment: "test",
          scopes: ["identity:verify"] },
      });
    assert.equal(key.status, 201, key.text);
    keys[productId] = key.json.apiKeyValue;
  }
  return { app, base, admin, keys };
}

async function registerUser(base, email = USER) {
  const res = await req(base, "/v1/id/register", {
    method: "POST",
    body: { email, password: USER_PW, language: "cs" },
  });
  assert.equal(res.status, 201, res.text);
  return res.json;
}
async function grantConsent(base, token) {
  const res = await req(base, "/v1/id/consent", {
    method: "PUT", bearer: token,
    body: { granted: true, version: CONSENT_VERSION },
  });
  assert.equal(res.status, 200, res.text);
  return res.json;
}
async function presentation(base, token, productId) {
  const res = await req(base, "/v1/id/presentation", {
    method: "POST", bearer: token, body: { productId },
  });
  assert.equal(res.status, 200, res.text);
  return res.json.presentationToken;
}
const accountIdOf = (app, email = USER) => app.db.prepare(
  "SELECT id FROM synthesis_accounts WHERE email = ?").get(email).id;

test("registrace, login, me; duplicitní e-mail a špatné heslo", async () => {
  const { app, base } = await fixture();
  try {
    const reg = await registerUser(base);
    assert.ok(reg.token);
    assert.deepEqual(reg.account, {
      email: USER, language: "cs", verificationLevel: 0,
      status: "active", isTestAccount: false, testExpiresAt: null,
    });
    assert.equal(reg.consent.status, "none");
    assert.equal(reg.consent.version, CONSENT_VERSION);
    // V DB jen hash hesla i tokenu.
    const row = app.db.prepare(
      "SELECT * FROM synthesis_accounts WHERE email = ?").get(USER);
    assert.ok(row.password_hash.startsWith("scrypt$"));
    assert.ok(!JSON.stringify(row).includes(USER_PW));
    const sess = app.db.prepare(
      "SELECT * FROM synthesis_sessions").get();
    assert.ok(!JSON.stringify(sess).includes(reg.token));

    const me = await req(base, "/v1/id/me", { bearer: reg.token });
    assert.equal(me.status, 200);
    assert.equal(me.json.account.email, USER);
    assert.equal(me.json.consent.status, "none");
    assert.equal((await req(base, "/v1/id/me")).status, 401);
    assert.equal((await req(base, "/v1/id/me",
      { bearer: "neplatny-token-1234567890" })).status, 401);

    const dup = await req(base, "/v1/id/register", {
      method: "POST",
      body: { email: USER.toUpperCase(), password: USER_PW },
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.json.error, "email_taken");
    assert.equal((await req(base, "/v1/id/register", {
      method: "POST",
      body: { email: "neni-email", password: USER_PW },
    })).status, 400);
    assert.equal((await req(base, "/v1/id/register", {
      method: "POST",
      body: { email: "kratke@example.cz", password: "kratke" },
    })).status, 400);
    assert.equal((await req(base, "/v1/id/register", {
      method: "POST",
      body: { email: "jazyk@example.cz", password: USER_PW,
        language: "de" },
    })).status, 400);

    const bad = await req(base, "/v1/id/login", {
      method: "POST",
      body: { email: USER, password: "spatne-heslo-123" },
    });
    assert.equal(bad.status, 401);
    assert.equal(bad.json.error, "invalid_credentials");
    const unknown = await req(base, "/v1/id/login", {
      method: "POST",
      body: { email: "neexistuje@example.cz", password: USER_PW },
    });
    assert.equal(unknown.status, 401);
    assert.equal(unknown.json.error, "invalid_credentials");

    const login = await req(base, "/v1/id/login", {
      method: "POST", body: { email: USER, password: USER_PW },
    });
    assert.equal(login.status, 200, login.text);
    assert.ok(login.json.token);
    assert.notEqual(login.json.token, reg.token);
  } finally { await app.close(); }
});

test("souhlas: udělit, odvolat, historie, verze, text CZ/SK", async () => {
  const { app, base } = await fixture();
  try {
    const reg = await registerUser(base);
    const before = await req(base, "/v1/id/consent",
      { bearer: reg.token });
    assert.equal(before.json.status, "none");
    assert.equal(before.json.version, CONSENT_VERSION);
    assert.match(before.json.text.cs, /pseudonym/);
    assert.match(before.json.text.cs, /údaje dětí/);
    assert.match(before.json.text.cs, /návrh/);
    assert.match(before.json.text.sk, /pseudonym/);
    assert.match(before.json.text.sk, /návrh/);

    // Presentation bez souhlasu je odmítnutá.
    const denied = await req(base, "/v1/id/presentation", {
      method: "POST", bearer: reg.token, body: { productId: SAM },
    });
    assert.equal(denied.status, 403);
    assert.equal(denied.json.error, "consent_required");

    // Jiná verze textu = 409, nic se nezapíše.
    const mismatch = await req(base, "/v1/id/consent", {
      method: "PUT", bearer: reg.token,
      body: { granted: true, version: "stara-verze" },
    });
    assert.equal(mismatch.status, 409);
    assert.equal(mismatch.json.error, "consent_version_mismatch");

    const granted = await grantConsent(base, reg.token);
    assert.equal(granted.status, "granted");
    assert.ok(granted.grantedAt);
    // Opakované udělení historii nerozmnoží.
    await grantConsent(base, reg.token);
    const revoked = await req(base, "/v1/id/consent", {
      method: "PUT", bearer: reg.token,
      body: { granted: false, version: CONSENT_VERSION },
    });
    assert.equal(revoked.json.status, "revoked");
    assert.ok(revoked.json.revokedAt);
    await grantConsent(base, reg.token);

    const history = app.db.prepare(
      `SELECT status, version FROM synthesis_consent_grants
        WHERE account_id = ? ORDER BY rowid`,
    ).all(accountIdOf(app));
    assert.deepEqual(history.map((h) => h.status),
      ["granted", "revoked", "granted"]);
    assert.ok(history.every((h) => h.version === CONSENT_VERSION));
  } finally { await app.close(); }
});

test("verify happy path: pseudonym stabilní, jiný per projekt, bez osobních údajů, entitlement", async () => {
  const { app, base, admin, keys } = await fixture();
  try {
    const reg = await registerUser(base);
    await grantConsent(base, reg.token);
    const accountId = accountIdOf(app);

    // Licence navázaná na účet jen pro SAM s entitlementem.
    const lic = await req(base, "/v1/admin/licences", {
      method: "POST", ...admin,
      body: { accountId, projects: [SAM],
        entitlements: ["premium"] },
    });
    assert.equal(lic.status, 201, lic.text);
    assert.equal(lic.json.licence.accountId, accountId);
    assert.equal(lic.json.licence.deviceId, null);
    const myLicences = await req(base, "/v1/id/licences",
      { bearer: reg.token });
    assert.equal(myLicences.json.licences.length, 1);
    assert.equal(myLicences.json.licences[0].id,
      lic.json.licence.id);

    const token1 = await presentation(base, reg.token, SAM);
    const verify1 = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[SAM],
      body: { presentationToken: token1, entitlement: "premium" },
    });
    assert.equal(verify1.status, 200, verify1.text);
    assert.ok(verify1.json.pseudonym);
    assert.equal(verify1.json.accountStatus, "active");
    assert.equal(verify1.json.consent, true);
    assert.equal(verify1.json.verificationLevel, 0);
    assert.deepEqual(verify1.json.entitlement,
      { name: "premium", granted: true, limit: null });
    // Žádný e-mail ani interní id účtu v odpovědi projektu.
    assert.ok(!verify1.text.includes(USER));
    assert.ok(!verify1.text.includes(accountId));

    // Druhý presentation token: stejný pseudonym.
    const token2 = await presentation(base, reg.token, SAM);
    const verify2 = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[SAM],
      body: { presentationToken: token2 },
    });
    assert.equal(verify2.status, 200, verify2.text);
    assert.equal(verify2.json.pseudonym, verify1.json.pseudonym);
    // Bez entitlement parametru: licence projekt pokrývá.
    assert.deepEqual(verify2.json.entitlement,
      { name: null, granted: true, limit: null });

    // Jiný projekt: jiný pseudonym, entitlement nemá.
    const token3 = await presentation(base, reg.token, DRUHY);
    const verify3 = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[DRUHY],
      body: { presentationToken: token3, entitlement: "premium" },
    });
    assert.equal(verify3.status, 200, verify3.text);
    assert.notEqual(verify3.json.pseudonym, verify1.json.pseudonym);
    assert.equal(verify3.json.entitlement.granted, false);

    // Přehled projektů: jen aktivní, první připojení zapsané.
    const projects = await req(base, "/v1/id/projects",
      { bearer: reg.token });
    const ids = projects.json.projects.map((p) => p.productId);
    assert.ok(ids.includes(SAM) && ids.includes(DRUHY));
    assert.ok(!ids.includes(MAT));
    const sam = projects.json.projects
      .find((p) => p.productId === SAM);
    assert.ok(sam.connectedAt);
    assert.equal(projects.json.consentStatus, "granted");

    // Klíč bez scope identity:verify odmítnut.
    const noScope = await req(base,
      `/v1/admin/projects/${SAM}/api-keys`, {
        method: "POST", ...admin,
        body: { scopes: ["heartbeat"] },
      });
    const token4 = await presentation(base, reg.token, SAM);
    const denied = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: noScope.json.apiKeyValue,
      body: { presentationToken: token4 },
    });
    assert.equal(denied.status, 403);
  } finally { await app.close(); }
});

test("prepared projekt identitu nedostane (presentation i verify)", async () => {
  const { app, base, keys } = await fixture();
  try {
    const reg = await registerUser(base);
    await grantConsent(base, reg.token);
    const denied = await req(base, "/v1/id/presentation", {
      method: "POST", bearer: reg.token, body: { productId: MAT },
    });
    assert.equal(denied.status, 403);
    assert.equal(denied.json.error, "project_not_active");
    // Obrana do hloubky: i ručně vydaný token pro prepared
    // projekt verify odmítne.
    const issued = issuePresentation(app.db, accountIdOf(app), MAT,
      () => new Date().toISOString());
    const verify = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[MAT],
      body: { presentationToken: issued.presentationToken },
    });
    assert.equal(verify.status, 403, verify.text);
    assert.equal(verify.json.reason, "project_not_active");
    assert.ok(!verify.text.includes("pseudonym"));
  } finally { await app.close(); }
});

test("odvolaný souhlas po vydání, replay a audience mismatch", async () => {
  const { app, base, keys } = await fixture();
  try {
    const reg = await registerUser(base);
    await grantConsent(base, reg.token);

    // Audience: token pro SAM ověřovaný klíčem DRUHY.
    const audToken = await presentation(base, reg.token, SAM);
    const aud = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[DRUHY],
      body: { presentationToken: audToken },
    });
    assert.equal(aud.status, 403);
    assert.equal(aud.json.reason, "audience_mismatch");

    // Odvolání souhlasu po vydání tokenu: verify odmítnuto.
    const token = await presentation(base, reg.token, SAM);
    await req(base, "/v1/id/consent", {
      method: "PUT", bearer: reg.token,
      body: { granted: false, version: CONSENT_VERSION },
    });
    const revoked = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[SAM],
      body: { presentationToken: token },
    });
    assert.equal(revoked.status, 403);
    assert.equal(revoked.json.reason, "consent_required");
    // Po opětovném udělení se spotřebovaný token neoživí.
    await grantConsent(base, reg.token);
    const replay = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[SAM],
      body: { presentationToken: token },
    });
    assert.equal(replay.status, 401);
    assert.equal(replay.json.reason, "presentation_reused");

    // Jednorázovost i po úspěšném ověření.
    const okToken = await presentation(base, reg.token, SAM);
    const ok = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[SAM],
      body: { presentationToken: okToken },
    });
    assert.equal(ok.status, 200, ok.text);
    const again = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[SAM],
      body: { presentationToken: okToken },
    });
    assert.equal(again.status, 401);
    assert.equal(again.json.reason, "presentation_reused");
    // Neznámý token.
    const unknown = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[SAM],
      body: { presentationToken: "neznamy-token-1234567890abcd" },
    });
    assert.equal(unknown.status, 401);
  } finally { await app.close(); }
});

test("odebrané zařízení = licence neplatná; stará accountRef licence dál funguje", async () => {
  const { app, base, admin, keys } = await fixture();
  try {
    const reg = await registerUser(base);
    await grantConsent(base, reg.token);
    const accountId = accountIdOf(app);

    const device = await req(base, "/v1/id/devices", {
      method: "POST", bearer: reg.token,
      body: { name: "Telefon rodiče", publicKey: "test-verejny-klic" },
    });
    assert.equal(device.status, 201, device.text);
    assert.equal(device.json.device.status, "active");
    assert.equal(device.json.device.hasPublicKey, true);
    const deviceId = device.json.device.id;
    const devices = await req(base, "/v1/id/devices",
      { bearer: reg.token });
    assert.equal(devices.json.devices.length, 1);

    const lic = await req(base, "/v1/admin/licences", {
      method: "POST", ...admin,
      body: { accountId, deviceId, projects: [DRUHY],
        entitlements: ["premium"] },
    });
    assert.equal(lic.status, 201, lic.text);
    assert.equal(lic.json.licence.deviceId, deviceId);
    assert.equal(verifyLicence(app.db,
      { accountId, productId: DRUHY }).valid, true);

    // Cizí zařízení nejde odebrat (jiný účet).
    const other = await registerUser(base, "jiny@example.cz");
    assert.equal((await req(base, `/v1/id/devices/${deviceId}`, {
      method: "DELETE", bearer: other.token,
    })).status, 404);

    const removed = await req(base, `/v1/id/devices/${deviceId}`, {
      method: "DELETE", bearer: reg.token,
    });
    assert.equal(removed.status, 200);
    assert.equal(removed.json.device.status, "revoked");

    const after = verifyLicence(app.db,
      { accountId, productId: DRUHY });
    assert.equal(after.valid, false);
    assert.equal(after.reason, "device_revoked");
    // Entitlement přes verify taky padá.
    const token = await presentation(base, reg.token, DRUHY);
    const verify = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[DRUHY],
      body: { presentationToken: token, entitlement: "premium" },
    });
    assert.equal(verify.status, 200, verify.text);
    assert.equal(verify.json.entitlement.granted, false);

    // Zpětná kompatibilita: licence jen s accountRef.
    const legacy = await req(base, "/v1/admin/licences", {
      method: "POST", ...admin,
      body: { accountRef: "stary-ucet-ref", projects: [SAM],
        entitlements: [] },
    });
    assert.equal(legacy.status, 201, legacy.text);
    assert.equal(legacy.json.licence.accountId, null);
    assert.equal(verifyLicence(app.db,
      { accountRef: "stary-ucet-ref", productId: SAM }).valid, true);
  } finally { await app.close(); }
});

test("relace: seznam, revoke-others, logout", async () => {
  const { app, base } = await fixture();
  try {
    const reg = await registerUser(base);
    const login = await req(base, "/v1/id/login", {
      method: "POST", body: { email: USER, password: USER_PW },
    });
    const sessions = await req(base, "/v1/id/sessions",
      { bearer: login.json.token });
    assert.equal(sessions.json.sessions.length, 2);
    assert.equal(sessions.json.sessions
      .filter((s) => s.current).length, 1);

    const revoked = await req(base, "/v1/id/sessions/revoke-others", {
      method: "POST", bearer: login.json.token, body: {},
    });
    assert.equal(revoked.status, 200);
    assert.equal(revoked.json.revoked, 1);
    assert.equal((await req(base, "/v1/id/me",
      { bearer: reg.token })).status, 401);
    assert.equal((await req(base, "/v1/id/me",
      { bearer: login.json.token })).status, 200);

    assert.equal((await req(base, "/v1/id/logout", {
      method: "POST", bearer: login.json.token, body: {},
    })).status, 200);
    assert.equal((await req(base, "/v1/id/me",
      { bearer: login.json.token })).status, 401);
  } finally { await app.close(); }
});

test("audit identity akcí existuje a nenese e-mail ani token", async () => {
  const { app, base, keys } = await fixture();
  try {
    const reg = await registerUser(base);
    await req(base, "/v1/id/login", {
      method: "POST", body: { email: USER, password: USER_PW },
    });
    await grantConsent(base, reg.token);
    const device = await req(base, "/v1/id/devices", {
      method: "POST", bearer: reg.token, body: { name: "Tablet" },
    });
    await req(base, `/v1/id/devices/${device.json.device.id}`, {
      method: "DELETE", bearer: reg.token,
    });
    const token = await presentation(base, reg.token, SAM);
    await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[SAM],
      body: { presentationToken: token },
    });
    await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: keys[SAM],
      body: { presentationToken: token },
    });
    await req(base, "/v1/id/sessions/revoke-others", {
      method: "POST", bearer: reg.token, body: {},
    });
    await req(base, "/v1/id/consent", {
      method: "PUT", bearer: reg.token,
      body: { granted: false, version: CONSENT_VERSION },
    });

    const rows = app.db.prepare(
      `SELECT action, detail_json, actor FROM audit
        WHERE action LIKE 'identity_%' OR action LIKE 'consent_%'
           OR action LIKE 'device_%'
           OR action IN ('presentation_issued', 'sessions_revoked')`,
    ).all();
    const actions = new Set(rows.map((r) => r.action));
    for (const expected of [
      "identity_register", "identity_login", "consent_granted", "consent_revoked",
      "device_added", "device_revoked", "presentation_issued",
      "identity_verified", "identity_verify_denied",
      "sessions_revoked",
    ]) assert.ok(actions.has(expected), expected);
    for (const row of rows) {
      assert.ok(!row.detail_json.includes(USER), row.action);
      assert.ok(!row.detail_json.includes(reg.token), row.action);
      assert.ok(!row.detail_json.includes(token), row.action);
      assert.ok(!(row.actor ?? "").includes(USER), row.action);
    }
  } finally { await app.close(); }
});

test("migrace idempotentní a restart nad stejnou DB", async () => {
  const dir = mkdtempSync(join(tmpdir(), "sid-etapa1-"));
  const dbPath = join(dir, "control.sqlite");
  try {
    const first = await start(dbPath);
    const reg = await registerUser(first.base);
    await grantConsent(first.base, reg.token);
    // ensure* dvakrát nad živou DB nic nerozbije.
    ensureIdentityTables(first.app.db);
    ensureIdentityTables(first.app.db);
    ensureLicenceTables(first.app.db);
    ensureLicenceTables(first.app.db);
    await first.app.close();

    const second = await start(dbPath);
    try {
      ensureIdentityTables(second.app.db);
      const login = await req(second.base, "/v1/id/login", {
        method: "POST", body: { email: USER, password: USER_PW },
      });
      assert.equal(login.status, 200, login.text);
      assert.equal(login.json.consent.status, "granted");
      const projects = await req(second.base, "/v1/id/projects",
        { bearer: login.json.token });
      assert.ok(projects.json.projects
        .some((p) => p.productId === SAM));
    } finally { await second.app.close(); }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("OpenAPI a capability manifest nesou identity", async () => {
  const doc = openApiDocument("1.20.30");
  for (const path of [
    "/v1/id/register", "/v1/id/login", "/v1/id/logout",
    "/v1/id/me", "/v1/id/consent", "/v1/id/projects",
    "/v1/id/devices", "/v1/id/devices/{deviceId}",
    "/v1/id/licences", "/v1/id/sessions",
    "/v1/id/sessions/revoke-others", "/v1/id/presentation",
    "/v1/project/identity/verify",
  ]) assert.ok(doc.paths[path], path);
  assert.ok(doc.components.securitySchemes.identitySession);

  const { app, base, admin } = await fixture();
  try {
    const samCap = await req(base,
      `/v1/admin/products/${SAM}/capabilities`, admin);
    assert.equal(samCap.json.capabilities.accepts.identity.state,
      "available");
    assert.equal(samCap.json.capabilities.acceptsIdentity, true);
    const matCap = await req(base,
      `/v1/admin/products/${MAT}/capabilities`, admin);
    assert.equal(matCap.json.capabilities.accepts.identity.state,
      "planned");
    assert.equal(matCap.json.capabilities.acceptsIdentity, false);
  } finally { await app.close(); }
});
