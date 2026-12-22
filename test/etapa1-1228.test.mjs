/** Etapa 1 přímého napojení Sofie 1.20.30 (Jiří schválil
 * 21. 12. 2026 22:55): registrace chybějících projektů jako
 * prepared/hidden, capability manifest per projekt a OpenAPI
 * kontrakt /v1 za klíčem. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";
import { CHANGELOG, HELP_TOPICS } from "../src/help.mjs";
import { ADMIN_HTML, LOGIN_HTML } from "../src/admin.mjs";
import { OPENAPI_ROUTES, openApiDocument } from "../src/openapi.mjs";
import {
  CAPABILITY_OPERATIONS, validateCapabilityInput,
} from "../src/capabilities.mjs";

const SUPER = "super-etapa1@tatovacesta.cz";
const LIMITED = "tym-etapa1@tatovacesta.cz";
const PW = "testovaci-heslo-etapa1";
const SAM = "BEZPECNE_SE_SAMEM";
const NEW = "CTENI_SE_SAMEM_TEST";
const NEW2 = "PIKTOS_TEST";
const UUID = "123e4567-e89b-12d3-a456-426614174000";

async function start() {
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db, SUPER, PW,
    { scryptParams: { N: 4096 } });
  const limitedUser = await createOrResetAdminUser(
    app.db, LIMITED, PW, { scryptParams: { N: 4096 } });
  setAdminProjectAccess(app.db, limitedUser.id, "restricted",
    [SAM], "test");
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, cookie,
  csrf, bearer, headers = {} } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined
        ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML */ }
  return { status: res.status, json, text };
}
async function login(base, email) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PW }),
  });
  const json = await res.json();
  return { cookie: res.headers.get("set-cookie")?.split(";")[0],
    csrf: json.csrfToken };
}
const close = (app) => new Promise((r) => app.server.close(r));

async function agentToken(base, sup, body) {
  const tok = await req(base, "/v1/admin/agent-tokens", {
    method: "POST", cookie: sup.cookie, csrf: sup.csrf, body,
  });
  assert.equal(tok.status, 201, JSON.stringify(tok.json));
  return tok.json.agentTokenValue;
}

test("prepared založení přes admin: skrytý, veřejně neexistuje, aktivace funguje", async () => {
  assert.equal(VERSION, "1.20.37");
  assert.equal(CHANGELOG[0].version, "1.20.37");
  const { app, base } = await start();
  try {
    const sup = await login(base, SUPER);
    const created = await req(base, "/v1/admin/products", {
      method: "POST", cookie: sup.cookie, csrf: sup.csrf,
      body: { productId: NEW, name: "Čtení se Samem (test)",
        description: "Registrace etapy 1.", status: "prepared",
        features: [{ key: "sync", name: "Synchronizace",
          sensitive: true, defaultEnabled: false }] },
    });
    assert.equal(created.status, 201, created.text);
    assert.equal(created.json.product.status, "prepared");
    assert.equal(created.json.product.activatedAt, null);
    assert.equal(created.json.directoryEntry.visibility, "hidden");

    // Audit product_prepared se statusem.
    const audit = app.db.prepare(
      "SELECT detail_json FROM audit WHERE action = 'product_prepared' AND product_id = ?",
    ).all(NEW);
    assert.equal(audit.length, 1);
    assert.equal(JSON.parse(audit[0].detail_json).status, "prepared");

    // Veřejné API prepared odmítá jako neexistující.
    assert.equal(
      (await req(base, `/v1/products/${NEW}/features`)).status, 404);
    const activate = await req(base, "/v1/installations/activate", {
      method: "POST",
      body: { productId: NEW, installationId: UUID,
        appVersion: "0.1.0", platform: "web" },
    });
    assert.equal(activate.status, 404);
    assert.equal(activate.json.error, "unknown_product");
    // Veřejný rozcestník skrytou kartu neukáže.
    const pub = await req(base, "/v1/public/projects?view=launcher");
    assert.ok(!JSON.stringify(pub.json).includes(NEW));

    // Neplatný status = 400 invalid_status, nic nevznikne.
    const bad = await req(base, "/v1/admin/products", {
      method: "POST", cookie: sup.cookie, csrf: sup.csrf,
      body: { productId: "SPATNY_STAV", name: "Špatný",
        status: "archived" },
    });
    assert.equal(bad.status, 400);
    assert.equal(bad.json.error, "invalid_status");
    assert.equal(app.db.prepare(
      "SELECT product_id FROM products WHERE product_id = 'SPATNY_STAV'",
    ).get(), undefined);

    // Bez statusu dosavadní chování (active) kvůli kompatibilitě.
    const compat = await req(base, "/v1/admin/products", {
      method: "POST", cookie: sup.cookie, csrf: sup.csrf,
      body: { productId: "KOMPAT_PROJEKT", name: "Kompatibilita" },
    });
    assert.equal(compat.status, 201, compat.text);
    assert.equal(compat.json.product.status, "active");
    assert.ok(compat.json.product.activatedAt);

    // Aktivace prepared dál funguje a veřejné API pak jede.
    const noConfirm = await req(base,
      `/v1/admin/projects/${NEW}/activate`,
      { method: "POST", cookie: sup.cookie, csrf: sup.csrf,
        body: {} });
    assert.equal(noConfirm.status, 409);
    const activated = await req(base,
      `/v1/admin/projects/${NEW}/activate`,
      { method: "POST", cookie: sup.cookie, csrf: sup.csrf,
        body: { confirm: true } });
    assert.equal(activated.status, 200, activated.text);
    assert.equal(activated.json.product.status, "active");
    assert.ok(activated.json.product.activatedAt);
    assert.equal(
      (await req(base, `/v1/products/${NEW}/features`)).status, 200);
  } finally { await close(app); }
});

test("prepared založení přes agentní zrcadlo Sofie", async () => {
  const { app, base } = await start();
  try {
    const sup = await login(base, SUPER);
    const bearer = await agentToken(base, sup, {
      personName: "Testovací Osoba", name: "sofie", subjectType: "agent",
      scopes: ["control:read", "admin:write"], allProjects: true,
    });
    const created = await req(base, "/v1/agent/admin/products", {
      method: "POST", bearer,
      headers: { "idempotency-key": "etapa1-prepared-piktos" },
      body: { productId: NEW2, name: "Piktos (test)",
        status: "prepared" },
    });
    assert.equal(created.status, 201, created.text);
    assert.equal(created.json.product.status, "prepared");
    assert.equal(created.json.product.activatedAt, null);
    assert.equal(created.json.directoryEntry.visibility, "hidden");
    assert.ok(created.json.requestId);
    assert.equal(
      (await req(base, `/v1/products/${NEW2}/features`)).status, 404);

    // Neplatný status i přes zrcadlo.
    const bad = await req(base, "/v1/agent/admin/products", {
      method: "POST", bearer,
      headers: { "idempotency-key": "etapa1-spatny-status" },
      body: { productId: "SPATNY2", name: "Špatný",
        status: "public" },
    });
    assert.equal(bad.status, 400);
    assert.equal(bad.json.error, "invalid_status");
  } finally { await close(app); }
});

test("capabilities: admin RBAC, agent rozsah, projektový klíč, PUT guardrails", async () => {
  const { app, base } = await start();
  try {
    const sup = await login(base, SUPER);
    await req(base, "/v1/admin/products", {
      method: "POST", cookie: sup.cookie, csrf: sup.csrf,
      body: { productId: NEW, name: "Čtení (test)",
        status: "prepared" },
    });

    // Admin: prepared = vše planned/unavailable, guardrails.
    const adminCap = await req(base,
      `/v1/admin/products/${NEW}/capabilities`,
      { cookie: sup.cookie });
    assert.equal(adminCap.status, 200, adminCap.text);
    const cap = adminCap.json.capabilities;
    assert.equal(cap.projectStatus, "prepared");
    assert.equal(cap.source, "derived");
    for (const op of CAPABILITY_OPERATIONS) {
      assert.ok(["planned", "unavailable"]
        .includes(cap.operations[op].state), op);
      assert.ok(cap.operations[op].label);
      assert.ok(cap.operations[op].note);
    }
    assert.equal(cap.dataClasses.children.state, "forbidden");
    assert.equal(cap.dataClasses.security.state, "forbidden");
    assert.equal(cap.guardrails.childrenData, "forbidden");
    assert.equal(cap.guardrails.secrets, "forbidden");
    assert.equal(cap.guardrails.sensitiveSettings,
      "approval_record_required");
    assert.equal(cap.acceptsLicences, false);
    assert.equal(cap.acceptsFeatureFlags, false);

    // Aktivní Sam: čtení/nastavení/provoz dostupné, nasazení ne.
    const samCap = await req(base,
      `/v1/admin/products/${SAM}/capabilities`,
      { cookie: sup.cookie });
    const sam = samCap.json.capabilities;
    assert.equal(sam.operations.read.state, "available");
    assert.equal(sam.operations.settings.state, "available");
    assert.equal(sam.operations.deployments.state, "unavailable");
    assert.equal(sam.dataClasses.children.state, "forbidden");

    // Omezený admin: cizí projekt ne, vlastní ano, PUT nikdy.
    const limited = await login(base, LIMITED);
    assert.equal((await req(base,
      `/v1/admin/products/${NEW}/capabilities`,
      { cookie: limited.cookie })).status, 403);
    assert.equal((await req(base,
      `/v1/admin/products/${SAM}/capabilities`,
      { cookie: limited.cookie })).status, 200);
    const limitedPut = await req(base,
      `/v1/admin/products/${SAM}/capabilities`,
      { method: "PUT", cookie: limited.cookie,
        csrf: limited.csrf,
        body: { operations: { read: { state: "planned" } } } });
    assert.equal(limitedPut.status, 403);
    assert.equal(limitedPut.json.error,
      "capabilities_unlimited_only");
    // Bez přihlášení nic.
    assert.equal((await req(base,
      `/v1/admin/products/${SAM}/capabilities`)).status, 401);
    assert.equal((await req(base,
      "/v1/admin/products/NEEXISTUJE/capabilities",
      { cookie: sup.cookie })).status, 404);

    // PUT neomezeným adminem: popisná úprava, prepared se
    // uloženým available neaktivuje (efektivní planned).
    const put = await req(base,
      `/v1/admin/products/${NEW}/capabilities`,
      { method: "PUT", cookie: sup.cookie, csrf: sup.csrf,
        body: { operations: {
          content: { state: "available",
            note: "Obsah po aktivaci a napojení etapy 2." } },
          accepts: { support: { state: "planned",
            note: "Podpora po aktivaci." } } } });
    assert.equal(put.status, 200, put.text);
    assert.equal(put.json.capabilities.source, "stored");
    assert.equal(put.json.capabilities.operations.content.state,
      "planned");
    assert.match(put.json.capabilities.operations.content.note,
      /etapy 2/);
    assert.equal(put.json.status, "prepared");

    // Zakázané datové třídy a guardrails nejdou přepsat.
    for (const body of [
      { dataClasses: { children: { state: "available" } } },
      { dataClasses: { security: { state: "planned" } } },
      { guardrails: { childrenData: "available" } },
      { operations: { read: { state: "forbidden" } } },
      { operations: { neexistuje: { state: "available" } } },
    ]) {
      const res = await req(base,
        `/v1/admin/products/${NEW}/capabilities`,
        { method: "PUT", cookie: sup.cookie, csrf: sup.csrf,
          body });
      assert.equal(res.status, 400, JSON.stringify(body));
    }
    assert.equal(validateCapabilityInput(
      { dataClasses: { children: { state: "available" } } })
      .error, "capability_forbidden");

    // Agent: jen projekty v rozsahu tokenu.
    const sofie = await agentToken(base, sup, {
      personName: "Testovací Osoba", name: "sofie", subjectType: "agent",
      scopes: ["control:read", "admin:write"], allProjects: true,
    });
    const agentCap = await req(base,
      `/v1/agent/projects/${NEW}/capabilities`,
      { bearer: sofie });
    assert.equal(agentCap.status, 200, agentCap.text);
    assert.equal(agentCap.json.capabilities.projectStatus,
      "prepared");
    const narrow = await agentToken(base, sup, {
      personName: "Testovací Osoba",
      name: "uzky-agent", subjectType: "agent",
      scopes: ["control:read"], projectIds: [SAM],
    });
    assert.equal((await req(base,
      `/v1/agent/projects/${SAM}/capabilities`,
      { bearer: narrow })).status, 200);
    assert.equal((await req(base,
      `/v1/agent/projects/${NEW}/capabilities`,
      { bearer: narrow })).status, 403);
    assert.equal((await req(base,
      `/v1/agent/projects/${SAM}/capabilities`)).status, 401);

    // Projektový API klíč: jen vlastní (i prepared) projekt,
    // features prepared dál 404.
    const key = await req(base,
      `/v1/admin/projects/${NEW}/api-keys`,
      { method: "POST", cookie: sup.cookie, csrf: sup.csrf,
        body: { name: "backend test", environment: "test",
          scopes: ["heartbeat", "features:read"] } });
    assert.equal(key.status, 201, key.text);
    const apiKey = key.json.apiKeyValue;
    const projCap = await req(base, "/v1/project/capabilities",
      { bearer: apiKey });
    assert.equal(projCap.status, 200, projCap.text);
    assert.equal(projCap.json.productId, NEW);
    assert.equal(projCap.json.capabilities.projectStatus,
      "prepared");
    assert.equal((await req(base, "/v1/project/features",
      { bearer: apiKey })).status, 404);
    assert.equal((await req(base, "/v1/project/capabilities"))
      .status, 401);
    // Klíč jiného projektu vlastní manifest Sama nedostane:
    // odpověď je vždy jen projekt klíče.
    assert.notEqual(projCap.json.productId, SAM);
  } finally { await close(app); }
});

test("OpenAPI za klíčem, validní, inventura rout ze server.mjs", async () => {
  const { app, base } = await start();
  try {
    const sup = await login(base, SUPER);
    // Bez klíče kontrakt ven nejde.
    const anon = await req(base, "/v1/openapi.json");
    assert.equal(anon.status, 401);
    assert.equal(anon.json.error, "openapi_key_required");
    assert.doesNotMatch(anon.text, /agent\/admin/);
    assert.equal((await req(base, "/v1/openapi.json",
      { bearer: "syn_agent_neplatny" })).status, 401);

    const doc = await req(base, "/v1/openapi.json",
      { cookie: sup.cookie });
    assert.equal(doc.status, 200);
    assert.equal(doc.json.openapi, "3.1.0");
    assert.equal(doc.json.info.version, "1.20.37");
    const paths = Object.keys(doc.json.paths);
    assert.ok(paths.length >= 60, `paths: ${paths.length}`);
    assert.ok(paths.every((p) => p.startsWith("/v1/")));
    // Klíčové routy etapy 1 i existující oblasti.
    for (const p of [
      "/v1/openapi.json", "/v1/agent/info", "/v1/project/info",
      "/v1/public/projects", "/v1/public/store",
      "/v1/installations/activate", "/v1/project/heartbeat",
      "/v1/project/capabilities",
      "/v1/agent/projects/{productId}/capabilities",
      "/v1/agent/admin/{rest}", "/v1/admin/products",
      "/v1/admin/products/{productId}/capabilities",
      "/v1/admin/licences", "/v1/admin/queue",
      "/v1/admin/projects/{productId}/activate",
    ]) assert.ok(doc.json.paths[p], p);
    assert.ok(doc.json.paths["/v1/admin/products"].post);
    assert.ok(doc.json.paths[
      "/v1/admin/products/{productId}/capabilities"].put);
    // Security schémata a chybové schéma.
    for (const name of ["agentToken", "projectApiKey",
      "adminSession", "adminToken"]) {
      assert.ok(doc.json.components.securitySchemes[name], name);
    }
    const err = doc.json.components.schemas.Error;
    assert.deepEqual(err.required, ["ok", "error"]);
    assert.ok(err.properties.requestId);
    // Žádná tajemství ani interní podpisová cesta.
    assert.doesNotMatch(doc.text, /syn_(agent|prod|test)_/);
    assert.ok(!paths.some((p) => p.includes("/internal/")));

    // Agentní token i projektový klíč kontrakt dostanou.
    const sofie = await agentToken(base, sup, {
      personName: "Testovací Osoba", name: "sofie", subjectType: "agent",
      scopes: ["control:read"], allProjects: true,
    });
    assert.equal((await req(base, "/v1/openapi.json",
      { bearer: sofie })).status, 200);
    const key = await req(base,
      `/v1/admin/projects/${SAM}/api-keys`,
      { method: "POST", cookie: sup.cookie, csrf: sup.csrf,
        body: { name: "backend test", environment: "test",
          scopes: ["heartbeat"] } });
    assert.equal((await req(base, "/v1/openapi.json",
      { bearer: key.json.apiKeyValue })).status, 200);

    // Inventura: každá doslovná /v1 cesta v server.mjs je
    // v dokumentu (kromě query varianty launcheru).
    const serverSrc = readFileSync(
      new URL("../src/server.mjs", import.meta.url), "utf8");
    const literals = [...serverSrc.matchAll(/"(\/v1\/[^"?]+)"/g)]
      .map((m) => m[1]);
    for (const literal of new Set(literals)) {
      assert.ok(doc.json.paths[literal],
        `chybí v OpenAPI: ${literal}`);
    }
    // Generátor a tabulka rout souhlasí.
    const generated = openApiDocument(VERSION);
    assert.equal(Object.keys(generated.paths).length, paths.length);
    assert.ok(OPENAPI_ROUTES.length >= 100);
  } finally { await close(app); }
});

test("UI: capability v detailu, OpenAPI odkaz, stav nového projektu, nápověda", () => {
  assert.match(ADMIN_HTML, /Capability manifest — co projekt umí/);
  assert.match(ADMIN_HTML, /v1\/admin\/products\/" \+ encodeURIComponent\(productId\)/);
  assert.match(ADMIN_HTML, /href="v1\/openapi\.json"/);
  assert.match(ADMIN_HTML, /id="newProjectStatus"/);
  assert.match(ADMIN_HTML, /Připravený — veřejně neaktivní/);
  assert.ok(HELP_TOPICS.some((t) => t.id === "capability-openapi"));
});

test("přihlášení z /fronta/ míří na /v1/admin/login a vrací na /fronta/", async () => {
  // Regrese 22. 12. 2026: login stránka na /fronta/ počítala base
  // jen odebráním /admin, takže POST šel na /fronta/v1/admin/login
  // (404) a UI ukázalo „špatné heslo“, i když heslo bylo správné.
  assert.match(LOGIN_HTML, /\(admin\|fronta\)/);
  assert.match(LOGIN_HTML, /action="\/v1\/admin\/login"/);
  assert.match(LOGIN_HTML, /location\.assign\(navrat\)/);
  const { app, base } = await start();
  try {
    for (const path of ["/fronta/", "/fronta", "/admin"]) {
      const page = await req(base, path);
      assert.equal(page.status, 200, path);
      assert.match(page.text, /id="loginForm"/, path);
      assert.match(page.text, /\(admin\|fronta\)/, path);
    }
    // Samotné přihlášení na absolutní cestě funguje a session
    // pak /fronta/ otevře.
    const s = await login(base, SUPER);
    const fronta = await req(base, "/fronta/", { cookie: s.cookie });
    assert.equal(fronta.status, 200);
    assert.doesNotMatch(fronta.text, /id="loginForm"/);
  } finally { app.server.close(); }
});
