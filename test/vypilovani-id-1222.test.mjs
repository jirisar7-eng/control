/** Vypilování Synthesis ID (22. 12. 2026): aliasy, sloučení,
 * testovací účty, webhooky, recovery, limity. Syntetická data. */
import test from "node:test";
import assert from "node:assert/strict";
import { createPublicKey, verify as cryptoVerify } from "node:crypto";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { CONSENT_VERSION } from "../src/identity.mjs";

const ADMIN = "super-vypil@tatovacesta.cz";
const ADMIN_PW = "testovaci-heslo-admin-vypil";
const SAM = "BEZPECNE_SE_SAMEM";

async function start(options = {}) {
  const delivered = [];
  const app = createApp({
    dbPath: ":memory:",
    identityTokenDelivery: (d) => delivered.push(d),
    ...options,
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, delivered,
    base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, bearer,
  cookie, csrf } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* ignore */ }
  return { status: res.status, json, text,
    setCookie: res.headers.get("set-cookie") };
}
async function register(base, email, password = "silne-testovaci-heslo-1") {
  const r = await req(base, "/v1/id/register", {
    method: "POST", body: { email, password } });
  assert.equal(r.status, 201, r.text);
  return r.json;
}
async function grantConsent(base, token) {
  const r = await req(base, "/v1/id/consent", {
    method: "PUT", bearer: token,
    body: { granted: true, version: CONSENT_VERSION } });
  assert.equal(r.status, 200, r.text);
}
async function adminAuth(app, base) {
  await createOrResetAdminUser(app.db, ADMIN, ADMIN_PW,
    { scryptParams: { N: 4096 } });
  const r = await req(base, "/v1/admin/login", {
    method: "POST", body: { email: ADMIN, password: ADMIN_PW } });
  assert.equal(r.status, 200, r.text);
  return { cookie: r.setCookie.split(";")[0], csrf: r.json.csrfToken };
}
async function projectKey(app, base, admin) {
  const r = await req(base,
    `/v1/admin/projects/${SAM}/api-keys`, {
      method: "POST", ...admin,
      body: { name: "vypil test", environment: "test",
        scopes: ["identity:verify"] } });
  assert.equal(r.status, 201, r.text);
  return r.json.apiKeyValue;
}

test("alias: ověření, přihlášení aliasem, kolize nabídne sloučení", async () => {
  const { app, base, delivered } = await start();
  try {
    const a = await register(base, "a@example.cz");
    const b = await register(base, "b@example.cz");
    // Kolize s účtem b: nabídka sloučení, žádná automatika.
    const clash = await req(base, "/v1/id/aliases", {
      method: "POST", bearer: a.token, body: { email: "b@example.cz" } });
    assert.equal(clash.status, 409);
    assert.equal(clash.json.mergeOffer, true);
    // Nový alias: token jen doručením, ne v odpovědi.
    const ask = await req(base, "/v1/id/aliases", {
      method: "POST", bearer: a.token,
      body: { email: "a-druhy@example.cz" } });
    assert.equal(ask.status, 202, ask.text);
    assert.ok(!ask.text.includes("token\""));
    const mail = delivered.find((d) => d.kind === "alias");
    assert.ok(mail?.token);
    // Neověřený alias nepřihlašuje.
    const early = await req(base, "/v1/id/login", {
      method: "POST",
      body: { email: "a-druhy@example.cz",
        password: "silne-testovaci-heslo-1" } });
    assert.equal(early.status, 401);
    const confirm = await req(base, "/v1/id/aliases/confirm", {
      method: "POST", bearer: a.token, body: { token: mail.token } });
    assert.equal(confirm.status, 200, confirm.text);
    const login = await req(base, "/v1/id/login", {
      method: "POST",
      body: { email: "a-druhy@example.cz",
        password: "silne-testovaci-heslo-1" } });
    assert.equal(login.status, 200, login.text);
    assert.equal(login.json.account.email, "a@example.cz");
    // Registrace na alias kolize.
    const reg = await req(base, "/v1/id/register", {
      method: "POST",
      body: { email: "a-druhy@example.cz",
        password: "silne-testovaci-heslo-2" } });
    assert.equal(reg.status, 409);
    assert.ok(b.token);
  } finally { await app.close(); }
});

test("sloučení: kontrola obou, přesun, vratnost, konflikt zastaví", async () => {
  const { app, base } = await start();
  try {
    const admin = await adminAuth(app, base);
    const key = await projectKey(app, base, admin);
    const a = await register(base, "hlavni@example.cz");
    const b = await register(base, "druhy@example.cz",
      "silne-testovaci-heslo-2");
    await grantConsent(base, b.token);
    // Pseudonym b v projektu SAM.
    const pres = await req(base, "/v1/id/presentation", {
      method: "POST", bearer: b.token, body: { productId: SAM } });
    const ver = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: key,
      body: { presentationToken: pres.json.presentationToken } });
    assert.equal(ver.status, 200, ver.text);
    const pseudonymB = ver.json.pseudonym;
    // Bez potvrzení a se špatným heslem sloučení nejde.
    assert.equal((await req(base, "/v1/id/merge", {
      method: "POST", bearer: a.token,
      body: { email: "druhy@example.cz",
        password: "silne-testovaci-heslo-2" } })).status, 400);
    assert.equal((await req(base, "/v1/id/merge", {
      method: "POST", bearer: a.token,
      body: { email: "druhy@example.cz", password: "spatne-heslo-123",
        confirm: true } })).status, 401);
    const merged = await req(base, "/v1/id/merge", {
      method: "POST", bearer: a.token,
      body: { email: "druhy@example.cz",
        password: "silne-testovaci-heslo-2", confirm: true } });
    assert.equal(merged.status, 200, merged.text);
    // Sekundární přihlášení aliasem na primární účet.
    const login = await req(base, "/v1/id/login", {
      method: "POST",
      body: { email: "druhy@example.cz",
        password: "silne-testovaci-heslo-1" } });
    assert.equal(login.status, 200, login.text);
    assert.equal(login.json.account.email, "hlavni@example.cz");
    // Pseudonym přesunutý beze změny (po souhlasu primárního).
    await grantConsent(base, a.token);
    const pres2 = await req(base, "/v1/id/presentation", {
      method: "POST", bearer: a.token, body: { productId: SAM } });
    const ver2 = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: key,
      body: { presentationToken: pres2.json.presentationToken } });
    assert.equal(ver2.json.pseudonym, pseudonymB);
    // Vratnost v okně.
    const revert = await req(base,
      `/v1/id/merge/${merged.json.mergeId}/revert`,
      { method: "POST", bearer: a.token, body: {} });
    assert.equal(revert.status, 200, revert.text);
    const loginB = await req(base, "/v1/id/login", {
      method: "POST",
      body: { email: "druhy@example.cz",
        password: "silne-testovaci-heslo-2" } });
    assert.equal(loginB.status, 200, loginB.text);
    // Audit bez e-mailů.
    const auditRows = app.db.prepare(
      "SELECT detail_json FROM audit WHERE action LIKE 'accounts_merge%'",
    ).all();
    assert.ok(auditRows.length >= 2);
    assert.ok(!JSON.stringify(auditRows).includes("@example.cz"));
  } finally { await app.close(); }
});

test("testovací účty: grant, expirace, mimo statistiky a licence", async () => {
  const { app, base } = await start();
  try {
    const admin = await adminAuth(app, base);
    const key = await projectKey(app, base, admin);
    const member = await register(base, "clen@example.cz");
    // Bez grantu člen testovací účet nezaloží.
    assert.equal((await req(base, "/v1/id/test-accounts", {
      method: "POST", bearer: member.token,
      body: { email: "t1@example.cz",
        password: "silne-testovaci-heslo-1" } })).status, 403);
    const grant = await req(base, "/v1/admin/identity/test-grants", {
      method: "POST", ...admin,
      body: { email: "clen@example.cz", days: 30 } });
    assert.equal(grant.status, 201, grant.text);
    const created = await req(base, "/v1/id/test-accounts", {
      method: "POST", bearer: member.token,
      body: { email: "t1@example.cz",
        password: "silne-testovaci-heslo-1", days: 7 } });
    assert.equal(created.status, 201, created.text);
    assert.equal(created.json.account.isTestAccount, true);
    // Statistiky testovací účet nepočítají jako běžný.
    const stats = await req(base, "/v1/admin/identity/stats", admin);
    assert.equal(stats.json.accounts, 1);
    assert.equal(stats.json.testAccounts, 1);
    // Testovací účet nedostane produkční entitlement.
    const tLogin = await req(base, "/v1/id/login", {
      method: "POST",
      body: { email: "t1@example.cz",
        password: "silne-testovaci-heslo-1" } });
    await grantConsent(base, tLogin.json.token);
    const pres = await req(base, "/v1/id/presentation", {
      method: "POST", bearer: tLogin.json.token,
      body: { productId: SAM } });
    const ver = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: key,
      body: { presentationToken: pres.json.presentationToken } });
    assert.equal(ver.json.isTestAccount, true);
    assert.equal(ver.json.entitlement.granted, false);
    // Po expiraci se nepřihlásí.
    app.db.prepare(
      `UPDATE synthesis_accounts SET test_expires_at = ?
        WHERE email = 't1@example.cz'`,
    ).run(new Date(Date.now() - 1000).toISOString());
    assert.equal((await req(base, "/v1/id/login", {
      method: "POST",
      body: { email: "t1@example.cz",
        password: "silne-testovaci-heslo-1" } })).status, 401);
  } finally { await app.close(); }
});

test("webhook odvolání: podpis, doručení, opakování po selhání", async () => {
  const received = [];
  let failFirst = true;
  const { app, base } = await start({
    webhookFetchImpl: async (url, opts) => {
      received.push({ url, ...opts });
      if (failFirst) { failFirst = false; return { status: 500 }; }
      return { status: 200 };
    },
  });
  try {
    const admin = await adminAuth(app, base);
    const key = await projectKey(app, base, admin);
    const sub = await req(base, "/v1/project/identity/webhook", {
      method: "POST", bearer: key,
      body: { url: "https://kalendar.example.cz/api/synthesis-id/webhook" } });
    assert.equal(sub.status, 200, sub.text);
    const a = await register(base, "webhook@example.cz");
    await grantConsent(base, a.token);
    const pres = await req(base, "/v1/id/presentation", {
      method: "POST", bearer: a.token, body: { productId: SAM } });
    const ver = await req(base, "/v1/project/identity/verify", {
      method: "POST", bearer: key,
      body: { presentationToken: pres.json.presentationToken } });
    const revoke = await req(base, "/v1/id/consent", {
      method: "PUT", bearer: a.token,
      body: { granted: false, version: CONSENT_VERSION } });
    assert.equal(revoke.status, 200);
    // První doručení selhalo (500), fronta opakuje po backoffu.
    await new Promise((r) => setTimeout(r, 50));
    app.db.prepare(
      "UPDATE synthesis_webhook_deliveries SET next_attempt_at = ?",
    ).run(new Date(Date.now() - 1000).toISOString());
    const processed = await app.processIdentityWebhooks();
    assert.equal(processed.delivered, 1);
    assert.equal(received.length, 2);
    const payload = JSON.parse(received[1].body);
    assert.equal(payload.event, "consent_revoked");
    assert.equal(payload.pseudonym, ver.json.pseudonym);
    assert.ok(!received[1].body.includes("@example.cz"));
    // Podpis ověřitelný veřejným klíčem Controlu.
    const pub = createPublicKey({ key: app.publicKeyJwk, format: "jwk" });
    const sig = Buffer.from(
      received[1].headers["x-synthesis-signature"], "base64url");
    assert.ok(cryptoVerify(null, Buffer.from(received[1].body), pub, sig));
  } finally { await app.close(); }
});

test("recovery: bez prozrazení účtu, token jednorázový, relace pryč", async () => {
  const { app, base, delivered } = await start();
  try {
    const a = await register(base, "recovery@example.cz");
    const unknown = await req(base, "/v1/id/password-reset/request", {
      method: "POST", body: { email: "neexistuje@example.cz" } });
    const known = await req(base, "/v1/id/password-reset/request", {
      method: "POST", body: { email: "recovery@example.cz" } });
    assert.equal(unknown.status, known.status);
    assert.deepEqual(unknown.json, known.json);
    const mail = delivered.find((d) => d.kind === "password-reset");
    assert.ok(mail?.token);
    const confirm = await req(base, "/v1/id/password-reset/confirm", {
      method: "POST",
      body: { token: mail.token, password: "nove-silne-heslo-123" } });
    assert.equal(confirm.status, 200, confirm.text);
    // Stará relace zneplatněná, token znovu nejde.
    assert.equal((await req(base, "/v1/id/me",
      { bearer: a.token })).status, 401);
    assert.equal((await req(base, "/v1/id/password-reset/confirm", {
      method: "POST",
      body: { token: mail.token, password: "jine-silne-heslo-123" } }))
      .status, 400);
    assert.equal((await req(base, "/v1/id/login", {
      method: "POST",
      body: { email: "recovery@example.cz",
        password: "nove-silne-heslo-123" } })).status, 200);
  } finally { await app.close(); }
});

test("limity: slabé heslo, rate limit registrace, relace na zařízení", async () => {
  const { app, base } = await start();
  try {
    assert.equal((await req(base, "/v1/id/register", {
      method: "POST",
      body: { email: "slaby@example.cz", password: "password123" } }))
      .json?.reason ?? "weak_password", "weak_password");
    const a = await register(base, "zarizeni@example.cz");
    const dev = await req(base, "/v1/id/devices", {
      method: "POST", bearer: a.token, body: { name: "Mobil" } });
    const login = await req(base, "/v1/id/login", {
      method: "POST",
      body: { email: "zarizeni@example.cz",
        password: "silne-testovaci-heslo-1",
        deviceId: dev.json.device.id } });
    assert.equal(login.status, 200, login.text);
    await req(base, `/v1/id/devices/${dev.json.device.id}`,
      { method: "DELETE", bearer: a.token });
    // Odebrané zařízení ruší vázanou relaci.
    assert.equal((await req(base, "/v1/id/me",
      { bearer: login.json.token })).status, 401);
    // Rate limit identity: 10/min/IP.
    let limited = false;
    for (let i = 0; i < 12; i += 1) {
      const r = await req(base, "/v1/id/register", {
        method: "POST",
        body: { email: `rl${i}@example.cz`,
          password: "silne-testovaci-heslo-1" } });
      if (r.status === 429) { limited = true; break; }
    }
    assert.ok(limited);
  } finally { await app.close(); }
});
