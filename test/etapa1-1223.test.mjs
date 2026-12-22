/** Etapa 1 Controlu 1.20.23 (Jiří 20. 12. 2026): tři
 * responzivní režimy, menu Moduly/Integrace, užší admin
 * scopes se zpětnou kompatibilitou, plný API přístup Sofie,
 * expirace API klíčů, nouzová revokace, audit aktér+korelace. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { layoutMode, resolveHash, PROJECT_MENU } from "../src/rozvrzeni.mjs";
import { ADMIN_CSS } from "../src/admin.mjs";
import { CHANGELOG } from "../src/help.mjs";

const SUPER = "super-etapa1@tatovacesta.cz";
const PW = "testovaci-heslo-etapa1";
const SAM = "BEZPECNE_SE_SAMEM";
let seq = 0;
const idem = () => ({ "idempotency-key": `etapa1-idem-${++seq}` });

async function start() {
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: { N: 4096 } });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, cookie, csrf, bearer, headers = {} } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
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
async function login(base) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: SUPER, password: PW }),
  });
  const json = await res.json();
  return { cookie: res.headers.get("set-cookie")?.split(";")[0], csrf: json.csrfToken };
}
const close = (app) => new Promise((r) => app.server.close(r));
async function makeToken(base, s, scopes, name = "sofie") {
  const r = await req(base, "/v1/admin/agent-tokens", {
    method: "POST", ...s,
    body: { personName: "Testovací Osoba", name,
      subjectType: "agent", scopes, allProjects: true },
  });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  return r.json;
}

test("verze, režimy a menu", () => {
  assert.equal(VERSION, "1.20.44");
  assert.equal(CHANGELOG[0].version, "1.20.44");
  assert.equal(layoutMode(320), "mobile");
  assert.equal(layoutMode(599), "mobile");
  assert.equal(layoutMode(600), "tablet");
  assert.equal(layoutMode(899), "tablet");
  assert.equal(layoutMode(900), "small-desktop");
  assert.equal(layoutMode(1199), "small-desktop");
  assert.equal(layoutMode(1200), "desktop");
  assert.ok(!PROJECT_MENU.some((s) => s.id === "licence-klice"));
  assert.deepEqual(resolveHash("#licence-klice/api-klice"),
    { section: "lide", tab: "api-klice" });
  assert.deepEqual(resolveHash("#licence-klice/prepinace"),
    { section: "projekty", tab: "prepinace" });
  assert.match(ADMIN_CSS, /min-width:600px\) and \(max-width:899px/);
  assert.match(ADMIN_CSS, /max-width:599px/);
});

test("plný API přístup Sofie: legacy admin:write = všechny scopes", async () => {
  const { app, base } = await start();
  try {
    const s = await login(base);
    const tok = await makeToken(base, s, ["control:read", "audit:read", "admin:write"]);
    const me = await req(base, "/v1/agent/me", { bearer: tok.agentTokenValue });
    assert.equal(me.json.adminWrite, true);
    assert.equal(me.json.adminScopes.length, 6);
    assert.equal(me.json.projectScope, "all");
    // Správa tokenů přes API (dřív hard-deny) teď pro plný přístup jde,
    // hodnota se právě jednou vrátí jen Hlavní AI (1.20.41).
    const created = await req(base, "/v1/agent/admin/agent-tokens", {
      method: "POST", bearer: tok.agentTokenValue, headers: idem(),
      body: { personName: "Testovací Osoba", name: "pomocnik-test", subjectType: "agent",
        scopes: ["control:read"], allProjects: true },
    });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    assert.match(created.json.agentTokenValue, /^syn_agent_/);
    // Rozcestník a účty čtení přes API.
    const dir = await req(base, "/v1/agent/admin/project-directory",
      { bearer: tok.agentTokenValue });
    assert.equal(dir.status, 200, JSON.stringify(dir.json));
    // Audit nese aktéra a korelační ID.
    const audit = await req(base, "/v1/admin/audit?limit=20", s);
    assert.ok(audit.json.audit.length > 0);
    assert.ok(audit.json.audit.every((a) => a.correlationId));
    assert.ok(audit.json.audit.some((a) => a.actor));
  } finally { await close(app); }
});

test("užší scope omezí jen svou oblast, dobrovolník ho nedostane", async () => {
  const { app, base } = await start();
  try {
    const s = await login(base);
    const bad = await req(base, "/v1/admin/agent-tokens", {
      method: "POST", ...s,
      body: { personName: "Testovací Osoba", name: "dobro", subjectType: "volunteer", subjectId: "42",
        subjectEmail: "d@example.cz", scopes: ["features:write"],
        projectIds: [SAM] },
    });
    assert.equal(bad.status, 403);
    const tok = await makeToken(base, s, ["control:read", "features:write"]);
    const me = await req(base, "/v1/agent/me", { bearer: tok.agentTokenValue });
    assert.deepEqual(me.json.adminScopes, ["features:write"]);
    const okWrite = await req(base,
      `/v1/agent/admin/products/${SAM}/features/sync`,
      { method: "POST", bearer: tok.agentTokenValue, headers: idem(),
        body: { enabled: false } });
    assert.equal(okWrite.status, 200, JSON.stringify(okWrite.json));
    const denied = await req(base, "/v1/agent/admin/agent-tokens/revoke-all",
      { method: "POST", bearer: tok.agentTokenValue, headers: idem(),
        body: { confirm: true } });
    assert.equal(denied.status, 403);
  } finally { await close(app); }
});

test("expirace API klíče a nouzová revokace", async () => {
  const { app, base } = await start();
  try {
    const s = await login(base);
    const key = await req(base, `/v1/admin/projects/${SAM}/api-keys`, {
      method: "POST", ...s,
      body: { name: "test", environment: "test",
        scopes: ["heartbeat", "features:read"], expiresDays: 90 },
    });
    assert.equal(key.status, 201, JSON.stringify(key.json));
    assert.ok(key.json.apiKey.expiresAt);
    assert.equal(key.json.apiKey.status, "active");
    const feat = await req(base, "/v1/project/features",
      { bearer: key.json.apiKeyValue });
    assert.equal(feat.status, 200, JSON.stringify(feat.json));
    // Expirovaný klíč server odmítne.
    app.db.prepare("UPDATE project_api_keys SET expires_at = ? WHERE id = ?")
      .run(new Date(Date.now() - 1000).toISOString(), key.json.apiKey.id);
    const expired = await req(base, "/v1/project/features",
      { bearer: key.json.apiKeyValue });
    assert.equal(expired.status, 401);
    const list = await req(base, `/v1/admin/projects/${SAM}/api-keys`, s);
    assert.equal(list.json.apiKeys[0].status, "expired");
    // Nouzová revokace přes API plným tokenem Sofie.
    const tok = await makeToken(base, s, ["control:read", "admin:write"]);
    const revoke = await req(base, "/v1/agent/admin/agent-tokens/revoke-all",
      { method: "POST", bearer: tok.agentTokenValue, headers: idem(),
        body: { confirm: true } });
    assert.equal(revoke.status, 200, JSON.stringify(revoke.json));
    assert.ok(revoke.json.revokedTokens >= 1);
    const meAfter = await req(base, "/v1/agent/me",
      { bearer: tok.agentTokenValue });
    assert.equal(meAfter.status, 401);
    const auditRow = app.db.prepare(
      "SELECT actor, correlation_id FROM audit WHERE action='agent_tokens_emergency_revoke_all'",
    ).get();
    assert.ok(auditRow.actor.includes("sofie"));
    assert.ok(auditRow.correlation_id);
  } finally { await close(app); }
});

test("licence napříč Synthesis: ALL, ověření per projekt, Sofie přes API", async () => {
  const { app, base } = await start();
  try {
    const s = await login(base);
    const lic = await req(base, "/v1/admin/licences", {
      method: "POST", ...s,
      body: { accountRef: "synthesis-id-ucet-1", edition: "FAMILY",
        projects: ["ALL"], entitlements: ["sync"], expiresDays: 365 },
    });
    assert.equal(lic.status, 201, JSON.stringify(lic.json));
    assert.deepEqual(lic.json.licence.projects, ["ALL"]);
    for (const pid of [SAM, "MATEMATIKA_SE_SAMEM", "SAMOVY_MINIHY"]) {
      const v = await req(base,
        `/v1/admin/licences/verify?productId=${pid}&accountRef=synthesis-id-ucet-1`, s);
      assert.equal(v.json.valid, true, pid);
    }
    // Projekt si licenci ověří vlastním API klíčem (licences:read).
    const key = await req(base, `/v1/admin/projects/${SAM}/api-keys`, {
      method: "POST", ...s,
      body: { name: "lic", environment: "test", scopes: ["licences:read"] },
    });
    const viaKey = await req(base,
      "/v1/project/licence?accountRef=synthesis-id-ucet-1",
      { bearer: key.json.apiKeyValue });
    assert.equal(viaKey.json.valid, true, JSON.stringify(viaKey.json));
    // Sofie plný přístup i k licencím přes API.
    const tok = await makeToken(base, s, ["control:read", "licences:read", "admin:write"]);
    const created = await req(base, "/v1/agent/admin/licences", {
      method: "POST", bearer: tok.agentTokenValue, headers: idem(),
      body: { accountRef: "synthesis-id-ucet-2", projects: [SAM] },
    });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    const notCovered = await req(base,
      "/v1/admin/licences/verify?productId=MATEMATIKA_SE_SAMEM&accountRef=synthesis-id-ucet-2", s);
    assert.equal(notCovered.json.valid, false);
    assert.equal(notCovered.json.reason, "project_not_covered");
    const revoked = await req(base,
      `/v1/agent/admin/licences/${lic.json.licence.id}/revoke`,
      { method: "POST", bearer: tok.agentTokenValue, headers: idem(),
        body: { confirm: true } });
    assert.equal(revoked.status, 200, JSON.stringify(revoked.json));
    const after = await req(base,
      `/v1/admin/licences/verify?productId=${SAM}&accountRef=synthesis-id-ucet-1`, s);
    assert.equal(after.json.valid, false);
  } finally { await close(app); }
});
