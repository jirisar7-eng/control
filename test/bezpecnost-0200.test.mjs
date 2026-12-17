/** Noční fáze 02:00 (17. 12. 2026): bezpečnost, přístupnost,
 * výkon lokální 1.20.12. Zneplatněný klíč nejde rotovat,
 * metody projektového API se vynucují, rate limit je per klíč,
 * audit nerediguje jen CSV ale i JSON a zápis, poškozené
 * scopes v DB fail-closed, HTML gzip, tmavý kontrast.
 * Testovací hesla/klíče nejsou skutečné. */
import test from "node:test";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { get as httpGet } from "node:http";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { ADMIN_HTML, ADMIN_CSS } from "../src/admin.mjs";
import {
  apiKeyView, hasScope, parseApiKeyScopes,
} from "../src/api-keys.mjs";

const SUPER = "super-bezpecnost@tatovacesta.cz";
const PW = "testovaci-heslo-bezpecnost-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";

async function start(options = {}) {
  const app = createApp({ dbPath: ":memory:", ...options });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, cookie, csrf, bearer, headers } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
      ...(headers ?? {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML */ }
  return { status: res.status, json, text, headers: res.headers };
}
async function fixture(options) {
  const { app, base } = await start(options);
  await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: FAST });
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: SUPER, password: PW }),
  });
  const json = await res.json();
  const sup = {
    cookie: (res.headers.get("set-cookie") || "").split(";")[0],
    csrf: json.csrfToken,
  };
  return { app, base, sup };
}
const close = (app) => new Promise((r) => app.server.close(r));
const admin = (s) => ({ cookie: s.cookie, csrf: s.csrf });
async function createKey(base, sup, scopes = ["heartbeat", "features:read"]) {
  const created = await req(base, `/v1/admin/projects/${SAM}/api-keys`, {
    method: "POST", ...admin(sup), body: { scopes },
  });
  assert.equal(created.status, 201);
  return created.json;
}

test("zneplatněný klíč nelze rotovat (rotace neobchází zneplatnění)", async () => {
  const { app, base, sup } = await fixture();
  try {
    const { apiKey, apiKeyValue } = await createKey(base, sup);
    assert.equal((await req(base,
      `/v1/admin/projects/${SAM}/api-keys/${apiKey.id}/revoke`,
      { method: "POST", ...admin(sup), body: { confirm: true } })).status, 200);
    const rotated = await req(base,
      `/v1/admin/projects/${SAM}/api-keys/${apiKey.id}/rotate`,
      { method: "POST", ...admin(sup), body: { confirm: true } });
    assert.equal(rotated.status, 409);
    assert.equal(rotated.json.error, "api_key_already_revoked");
    assert.equal(rotated.json.apiKeyValue, undefined);
    // Žádný nový aktivní klíč nevznikl a starý dál nefunguje.
    const active = app.db.prepare(
      "SELECT COUNT(*) AS c FROM project_api_keys WHERE revoked_at IS NULL",
    ).get().c;
    assert.equal(Number(active), 0);
    assert.equal((await req(base, "/v1/project/features",
      { bearer: apiKeyValue })).status, 401);
  } finally { await close(app); }
});

test("projektové API vynucuje metody: features GET, heartbeat POST", async () => {
  const { app, base, sup } = await fixture();
  try {
    const { apiKeyValue } = await createKey(base, sup);
    const postFeatures = await req(base, "/v1/project/features",
      { method: "POST", bearer: apiKeyValue, body: {} });
    assert.equal(postFeatures.status, 405);
    assert.equal(postFeatures.headers.get("allow"), "GET");
    const getBeat = await req(base, "/v1/project/heartbeat",
      { bearer: apiKeyValue });
    assert.equal(getBeat.status, 405);
    assert.equal(getBeat.headers.get("allow"), "POST");
    assert.equal((await req(base, "/v1/project/features",
      { bearer: apiKeyValue })).status, 200);
  } finally { await close(app); }
});

test("rate limit je per klíč: vyčerpaný klíč neblokuje jiný projekt/klíč", async () => {
  const { app, base, sup } = await fixture({
    rateLimits: { heartbeat: 3, windowMs: 60_000 },
  });
  try {
    const a = await createKey(base, sup);
    const b = await createKey(base, sup);
    for (let i = 0; i < 3; i++) {
      assert.equal((await req(base, "/v1/project/features",
        { bearer: a.apiKeyValue })).status, 200);
    }
    const limited = await req(base, "/v1/project/features",
      { bearer: a.apiKeyValue });
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get("retry-after")) > 0);
    // Druhý klíč ze stejné IP (za proxy sdílená) jede dál.
    assert.equal((await req(base, "/v1/project/features",
      { bearer: b.apiKeyValue })).status, 200);
  } finally { await close(app); }
});

test("poškozené scopes/capabilities v DB: fail-closed, žádná 500", async () => {
  assert.deepEqual(parseApiKeyScopes({ scopes_json: "neni-json" }), []);
  assert.deepEqual(
    parseApiKeyScopes({ scopes_json: '["heartbeat","admin:all",42]' }),
    ["heartbeat"]);
  assert.equal(hasScope({ scopes_json: "[]" }, "heartbeat"), false);
  const view = apiKeyView({
    id: 1, product_id: SAM, environment: "test", name: "",
    key_prefix: "syn_test_abc", scopes_json: "{rozbite",
    capabilities_json: "42", created_by: null,
    created_at: "2026-12-17T00:00:00.000Z",
    last_used_at: null, revoked_at: null,
  });
  assert.deepEqual(view.scopes, []);
  assert.deepEqual(view.capabilities, []);

  const { app, base, sup } = await fixture();
  try {
    const { apiKey, apiKeyValue } = await createKey(base, sup);
    app.db.prepare(
      "UPDATE project_api_keys SET scopes_json = ? WHERE id = ?",
    ).run("{rozbite", apiKey.id);
    // Scope se nedá prokázat = odmítnout, seznam klíčů nespadne.
    assert.equal((await req(base, "/v1/project/features",
      { bearer: apiKeyValue })).status, 403);
    const list = await req(base, `/v1/admin/projects/${SAM}/api-keys`,
      admin(sup));
    assert.equal(list.status, 200);
    assert.deepEqual(list.json.apiKeys[0].scopes, []);
  } finally { await close(app); }
});

test("audit: redakce při zápisu i v JSON seznamu, ne jen v CSV", async () => {
  const { app, base, sup } = await fixture();
  try {
    const { apiKeyValue } = await createKey(base, sup);
    // Simulace staršího/omylem zapsaného řádku s tajemstvím.
    app.db.prepare(
      `INSERT INTO audit (action, product_id, detail_json, created_at)
       VALUES ('test_redakce', ?, ?, ?)`,
    ).run(SAM, JSON.stringify({
      note: apiKeyValue, password: "x", actor: SUPER,
    }), new Date().toISOString());
    const audit = await req(base,
      `/v1/admin/audit?productId=${SAM}&action=test_redakce`, admin(sup));
    assert.equal(audit.status, 200);
    assert.ok(!audit.text.includes(apiKeyValue));
    assert.equal(audit.json.audit[0].detail.note, "[redacted]");
    assert.equal(audit.json.audit[0].detail.password, "[redacted]");
    assert.equal(audit.json.audit[0].detail.actor, SUPER);
  } finally { await close(app); }
});

test("HTML administrace: gzip jen na vyžádání, no-store a CSP drží", async () => {
  const { app, base } = await fixture();
  try {
    const rawGet = (headers) => new Promise((resolve, reject) => {
      httpGet(`${base}/admin`, { headers }, (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve({
          headers: res.headers, body: Buffer.concat(chunks),
        }));
      }).on("error", reject);
    });
    const plain = await rawGet({ "accept-encoding": "identity" });
    assert.equal(plain.headers["content-encoding"], undefined);
    assert.equal(plain.headers["cache-control"], "no-store");
    assert.match(plain.headers["content-security-policy"],
      /frame-ancestors 'none'/);
    const gz = await rawGet({ "accept-encoding": "gzip" });
    assert.equal(gz.headers["content-encoding"], "gzip");
    assert.equal(gz.headers.vary, "Accept-Encoding");
    const raw = gz.body;
    assert.ok(raw.length < Buffer.byteLength(ADMIN_HTML) / 2);
    assert.match(gunzipSync(raw).toString("utf8"), /Přihlášení|Administrace/);
  } finally { await close(app); }
});

test("přístupnost: tmavý on-accent, cíle 48px, reduced motion", () => {
  assert.ok(ADMIN_CSS.includes("--on-accent:#052e22"));
  assert.ok(ADMIN_CSS.includes("button.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}"));
  assert.ok(!ADMIN_CSS.includes("button.primary{background:var(--accent);border-color:var(--accent);color:#fff}"));
  assert.ok(ADMIN_CSS.includes(".adminbar .breadcrumb button{min-height:48px"));
  assert.ok(ADMIN_CSS.includes(".switch{width:64px;height:44px;min-height:44px}"));
  assert.ok(ADMIN_CSS.includes("prefers-reduced-motion:reduce"));
  assert.ok(ADMIN_CSS.includes(":focus-visible{outline:2px solid var(--accent)"));
});
