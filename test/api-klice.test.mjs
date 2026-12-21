/** Synthesis API klíče projektů (16. 12. 2026): server-to-server
 * identita projektu/prostředí, oddělená od licenčních klíčů
 * instalací i admin účtů lidí. Hodnota jen jednou, v DB hash,
 * scopes fail-closed, prepared projekt ani s klíčem neaktivní.
 * Testovací hesla/klíče nejsou skutečné. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { apiKeyHash } from "../src/api-keys.mjs";

const SUPER = "super-apiklice@tatovacesta.cz";
const LIMITED = "omezeny-apiklice@tatovacesta.cz";
const PW = "testovaci-heslo-api-klice-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";
const MAT = "MATEMATIKA_SE_SAMEM";

async function start() {
  const app = createApp({ dbPath: ":memory:" });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, cookie, csrf, bearer } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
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
async function login(base, email) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PW }),
  });
  const json = await res.json().catch(() => null);
  return {
    status: res.status, json,
    cookie: (res.headers.get("set-cookie") || "").split(";")[0],
    csrf: json?.csrfToken,
  };
}
async function fixture() {
  const { app, base } = await start();
  await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: FAST });
  const limitedUser = await createOrResetAdminUser(
    app.db, LIMITED, PW, { scryptParams: FAST });
  setAdminProjectAccess(app.db, limitedUser.id, "restricted", [MAT], "test");
  return {
    app, base,
    super: await login(base, SUPER),
    limited: await login(base, LIMITED),
  };
}
const close = (app) => new Promise((r) => app.server.close(r));
const admin = (s) => ({ cookie: s.cookie, csrf: s.csrf });

test("vytvoření: hodnota jednou, v DB jen hash, seznam bez hodnoty", async () => {
  const { app, base, super: sup, limited } = await fixture();
  try {
    const created = await req(base, `/v1/admin/projects/${SAM}/api-keys`, {
      method: "POST", ...admin(sup),
      body: { name: "backend test", environment: "test",
        scopes: ["heartbeat", "features:read"] },
    });
    assert.equal(created.status, 201);
    assert.match(created.json.apiKeyValue, /^syn_test_/);
    assert.equal(created.json.apiKey.prefix,
      created.json.apiKeyValue.slice(0, 12));
    const row = app.db.prepare(
      "SELECT * FROM project_api_keys WHERE id = ?",
    ).get(created.json.apiKey.id);
    assert.equal(row.key_hash, apiKeyHash(created.json.apiKeyValue));
    assert.ok(!JSON.stringify(row).includes(created.json.apiKeyValue));
    const list = await req(base, `/v1/admin/projects/${SAM}/api-keys`,
      admin(sup));
    assert.equal(list.status, 200);
    assert.ok(!list.text.includes(created.json.apiKeyValue));
    assert.equal(list.json.apiKeys[0].status, "active");
    // Omezený člen jiného projektu klíče Sama nevidí ani nevytvoří.
    assert.equal((await req(base, `/v1/admin/projects/${SAM}/api-keys`,
      admin(limited))).status, 403);
    assert.equal((await req(base, `/v1/admin/projects/${MAT}/api-keys`, {
      method: "POST", ...admin(limited), body: {},
    })).status, 403);
    // Neplatné scopes/prostředí se odmítnou.
    assert.equal((await req(base, `/v1/admin/projects/${SAM}/api-keys`, {
      method: "POST", ...admin(sup), body: { scopes: ["admin:all"] },
    })).status, 400);
    // Audit bez hodnoty klíče.
    const audit = app.db.prepare(
      "SELECT detail_json FROM audit WHERE action = 'api_key_created'",
    ).get();
    assert.ok(audit && !audit.detail_json.includes(created.json.apiKeyValue));
  } finally { await close(app); }
});

test("heartbeat a features: scope vynucený, cizí/neplatný klíč odmítnut", async () => {
  const { app, base, super: sup } = await fixture();
  try {
    const created = await req(base, `/v1/admin/projects/${SAM}/api-keys`, {
      method: "POST", ...admin(sup),
      body: { scopes: ["heartbeat"] },
    });
    const value = created.json.apiKeyValue;
    const beat = await req(base, "/v1/project/heartbeat", {
      method: "POST", bearer: value,
      body: { capabilities: ["features", "content"], version: "1.20.11" },
    });
    assert.equal(beat.status, 200);
    assert.equal(beat.json.productId, SAM);
    assert.match(beat.json.requestId, /^[0-9a-f-]{36}$/);
    assert.equal(beat.json.publicActive, true);
    assert.deepEqual(beat.json.capabilities, ["features", "content"]);
    // Chybějící scope features:read = 403 + audit odmítnutí.
    assert.equal((await req(base, "/v1/project/features",
      { bearer: value })).status, 403);
    assert.ok(app.db.prepare(
      "SELECT 1 FROM audit WHERE action = 'api_key_scope_denied'",
    ).get());
    // Neplatný klíč a klíč jako admin přihlášení nefungují.
    assert.equal((await req(base, "/v1/project/heartbeat", {
      method: "POST", bearer: "syn_prod_neplatny-klic-1234567890", body: {},
    })).status, 401);
    assert.equal((await req(base, "/v1/admin/overview",
      { bearer: value })).status, 401);
    // Neplatná schopnost se odmítne.
    assert.equal((await req(base, "/v1/project/heartbeat", {
      method: "POST", bearer: value, body: { capabilities: ["vsechno"] },
    })).status, 400);
  } finally { await close(app); }
});

test("prepared projekt ani s klíčem není veřejně aktivní", async () => {
  const { app, base, super: sup } = await fixture();
  try {
    const created = await req(base, `/v1/admin/projects/${MAT}/api-keys`, {
      method: "POST", ...admin(sup),
      body: { environment: "test", scopes: ["heartbeat", "features:read"] },
    });
    assert.equal(created.status, 201);
    const value = created.json.apiKeyValue;
    const beat = await req(base, "/v1/project/heartbeat", {
      method: "POST", bearer: value, body: { capabilities: ["features"] },
    });
    assert.equal(beat.status, 200);
    assert.equal(beat.json.status, "prepared");
    assert.equal(beat.json.publicActive, false);
    assert.equal((await req(base, "/v1/project/features",
      { bearer: value })).status, 404);
  } finally { await close(app); }
});

test("rotace bez výpadku a zneplatnění okamžitě, admin zobrazení", async () => {
  const { app, base, super: sup } = await fixture();
  try {
    const created = await req(base, `/v1/admin/projects/${SAM}/api-keys`, {
      method: "POST", ...admin(sup),
      body: { scopes: ["heartbeat", "features:read"] },
    });
    const id = created.json.apiKey.id;
    const oldValue = created.json.apiKeyValue;
    // Bez potvrzení ani rotace, ani zneplatnění.
    assert.equal((await req(base,
      `/v1/admin/projects/${SAM}/api-keys/${id}/rotate`,
      { method: "POST", ...admin(sup), body: {} })).status, 409);
    const rotated = await req(base,
      `/v1/admin/projects/${SAM}/api-keys/${id}/rotate`,
      { method: "POST", ...admin(sup), body: { confirm: true } });
    assert.equal(rotated.status, 201);
    assert.notEqual(rotated.json.apiKeyValue, oldValue);
    // Starý i nový klíč jedou, dokud starý nezneplatním.
    for (const v of [oldValue, rotated.json.apiKeyValue]) {
      assert.equal((await req(base, "/v1/project/features",
        { bearer: v })).status, 200);
    }
    const features = await req(base, "/v1/project/features",
      { bearer: rotated.json.apiKeyValue });
    assert.equal(features.json.features.freeCall, false);
    assert.equal(features.json.features.safetyExit, false);
    assert.equal((await req(base,
      `/v1/admin/projects/${SAM}/api-keys/${id}/revoke`,
      { method: "POST", ...admin(sup), body: { confirm: true } })).status, 200);
    assert.equal((await req(base, "/v1/project/features",
      { bearer: oldValue })).status, 401);
    // Admin zobrazení: sekce, vysvětlení tří identit, jednorázová hodnota.
    for (const label of [
      "Synthesis API klíče projektu",
      "Není to licenční klíč instalace ani přihlášení člověka",
      "ukazuje právě jednou", "Rotovat klíč", "Zneplatnit klíč",
      'data-section-link="integrace"', 'data-tab-link="api-klice"',
    ]) assert.ok(ADMIN_HTML.includes(label), label);
  } finally { await close(app); }
});
