/** Etapa 2 přímého napojení Sofie, první balíček
 * (Control 1.20.37; Jiří schválil etapu 2 22. 12. 2026
 * 13:56): čtecí/zjišťovací brána projektů + provozní
 * centrum. Jen čtení se scopem control:read, projektová
 * izolace tokenu, prepared/hidden pravdivě, audit
 * s korelačním ID v odpovědi. */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";
import { CHANGELOG } from "../src/help.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { MAIN_MENU, FUTURE_FEATURES, tabById }
  from "../src/rozvrzeni.mjs";
import { MUSE_RULES_VERSION, museInfoData }
  from "../src/muse-info.mjs";
import { OPENAPI_ROUTES, openApiDocument }
  from "../src/openapi.mjs";
import {
  GATEWAY_ENDPOINTS, gatewayDiscovery,
} from "../src/gateway.mjs";

const SUPER = "super-brana@tatovacesta.cz";
const LIMITED = "omezeny-brana@tatovacesta.cz";
const PW = "testovaci-heslo-brana-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";
const MAT = "MATEMATIKA_SE_SAMEM";
const SERVICE = "test-volunteer-service-token-brana";

function mockSam() {
  return createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", () => {
      res.writeHead(200, { "content-type": "application/json" });
      if (req.url === "/api/volunteer-admin/me") {
        return res.end(JSON.stringify({ ok: true, userId: 42,
          email: "dobro@example.cz", role: "moderator",
          permissions: ["dashboard.read", "tickets.read",
            "profile.read"] }));
      }
      return res.end(JSON.stringify({ ok: false }));
    });
  });
}

async function fixture() {
  const backend = mockSam();
  await new Promise((r) => backend.listen(0, "127.0.0.1", r));
  const app = createApp({ dbPath: ":memory:",
    samBackendUrl: `http://127.0.0.1:${backend.address().port}`,
    samVolunteerToken: SERVICE,
    statusBaseUrl: "http://127.0.0.1:9", statusCacheMs: 0 });
  await createOrResetAdminUser(app.db, SUPER, PW,
    { scryptParams: FAST });
  const limitedUser = await createOrResetAdminUser(
    app.db, LIMITED, PW, { scryptParams: FAST });
  setAdminProjectAccess(app.db, limitedUser.id, "restricted",
    [MAT], "test");
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  return { app, base, backend,
    sup: await login(base, SUPER),
    limited: await login(base, LIMITED),
    async cleanup() {
      await new Promise((r) => app.server.close(r));
      await new Promise((r) => backend.close(r));
    } };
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
async function login(base, email) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PW }),
  });
  const json = await res.json().catch(() => null);
  return { cookie: res.headers.get("set-cookie")?.split(";")[0],
    csrf: json?.csrfToken };
}
const admin = (s) => ({ cookie: s.cookie, csrf: s.csrf });
async function makeToken(f, body = {}) {
  const created = await req(f.base, "/v1/admin/agent-tokens", {
    method: "POST", ...admin(f.sup),
    body: { personName: "Testovací Osoba", name: "sofie",
      scopes: ["control:read", "licences:read"],
      projectIds: [SAM], ...body },
  });
  assert.equal(created.status, 201, created.text);
  return created.json.agentTokenValue;
}

test("verze, záložka bez placeholderu, OpenAPI a pravidla", () => {
  assert.equal(VERSION, "1.20.43");
  assert.equal(CHANGELOG[0].version, "1.20.43");
  assert.equal(MUSE_RULES_VERSION, "2026-12-22.8");
  // 1.20.39: brána je karta/krok uvnitř Provoz › Stav,
  // stará záložka se přesměruje.
  assert.equal(tabById("provoz", "brana-projektu"), null);
  assert.ok(tabById("provoz", "stav"));
  assert.equal(FUTURE_FEATURES
    .find((x) => x.id === "etapa2-brana").status, "existing");
  assert.ok(MAIN_MENU.some((s) => s.id === "provoz"));
  assert.ok(ADMIN_HTML.includes('id="gatewayBox"'));
  assert.ok(ADMIN_HTML.includes("Brána projektů"));
  assert.ok(ADMIN_HTML.includes('id="gatewayToggle"'));
  assert.ok(!ADMIN_HTML.includes(
    'label: "Brána projektů", panel: "pripravujeme"'));
  const doc = openApiDocument(VERSION);
  for (const path of ["/v1/agent/gateway",
    "/v1/agent/gateway/discovery",
    "/v1/agent/gateway/projects",
    "/v1/agent/gateway/projects/{productId}",
    "/v1/agent/gateway/health", "/v1/admin/gateway"]) {
    assert.ok(doc.paths[path]?.get, path);
    assert.ok(OPENAPI_ROUTES.some(
      (r) => r.path === path && r.method === "get"), path);
  }
  const info = museInfoData({ version: VERSION });
  assert.equal(info.endpoints.gatewayProjects,
    "GET /v1/agent/gateway/projects");
  assert.ok(JSON.stringify(info.sections)
    .includes("/v1/agent/gateway/health"));
  const discovery = gatewayDiscovery(
    { version: VERSION, rulesVersion: MUSE_RULES_VERSION });
  assert.equal(discovery.gateway.readOnly, true);
  assert.deepEqual(
    discovery.gateway.endpoints.map((e) => e.path),
    GATEWAY_ENDPOINTS.map((e) => e.path));
});

test("discovery a projekty: scope, izolace, prepared/hidden, audit", async () => {
  const f = await fixture();
  try {
    const token = await makeToken(f);
    // Bez tokenu a bez scopu control:read brána neotevře.
    assert.equal((await req(f.base, "/v1/agent/gateway")).status, 401);
    const noScope = await makeToken(f, { name: "bez-scope",
      scopes: ["help:read"] });
    const denied = await req(f.base, "/v1/agent/gateway/projects",
      { bearer: noScope });
    assert.equal(denied.status, 403);
    assert.equal(denied.json.error, "agent_scope_denied");

    const discovery = await req(f.base, "/v1/agent/gateway",
      { bearer: token });
    assert.equal(discovery.status, 200, discovery.text);
    assert.equal(discovery.json.gateway.readOnly, true);
    assert.equal(discovery.json.gateway.scope, "control:read");
    assert.ok(discovery.json.gateway.cannot
      .some((x) => x.includes("nic nezapisuje")));
    assert.equal(discovery.json.gateway.guardrails.childrenData,
      "forbidden");
    assert.ok(discovery.json.requestId);
    assert.ok(discovery.json.correlationId);
    const auditRow = f.app.db.prepare(
      `SELECT correlation_id, detail_json FROM audit
        WHERE action = 'gateway_discovery_read'
        ORDER BY id DESC`).get();
    assert.equal(auditRow.correlation_id,
      discovery.json.correlationId);
    assert.ok(!auditRow.detail_json.includes(token));

    // Izolace: token jen na Sama vidí jen Sama, i když
    // v registru je i připravená Matematika.
    const projects = await req(f.base,
      "/v1/agent/gateway/projects", { bearer: token });
    assert.equal(projects.status, 200, projects.text);
    assert.deepEqual(projects.json.projects.map((p) => p.productId),
      [SAM]);
    assert.equal(projects.json.projects[0].publicActive, true);
    assert.equal(projects.json.registry.projectsInScope, 1);
    assert.ok(projects.json.correlationId);

    // Token na všechny projekty: prepared pravdivě.
    const all = await makeToken(f, { name: "vsechny",
      allProjects: true, projectIds: undefined });
    const allProjects = await req(f.base,
      "/v1/agent/gateway/projects", { bearer: all });
    assert.equal(allProjects.status, 200, allProjects.text);
    const mat = allProjects.json.projects
      .find((p) => p.productId === MAT);
    assert.ok(mat, "připravená Matematika v registru");
    assert.equal(mat.status, "prepared");
    assert.equal(mat.publicActive, false);
    assert.equal(mat.statusLabel, "Připravujeme");
    assert.equal(mat.directory.visibility, "hidden");
    assert.equal(mat.capabilities.accepts.licences, false);
    assert.ok(!mat.capabilities.operations.available,
      "prepared nemá žádnou available operaci");
    assert.equal(allProjects.json.registry.byStatus.prepared >= 1,
      true);
    assert.ok(!allProjects.text.includes("syn_agent_"));
    assert.ok(!allProjects.text.includes("token_hash"));
  } finally { await f.cleanup(); }
});

test("detail: přepínače, licence jen se scopem, služby, cizí projekt", async () => {
  const f = await fixture();
  try {
    const token = await makeToken(f);
    const detail = await req(f.base,
      `/v1/agent/gateway/projects/${SAM}`, { bearer: token });
    assert.equal(detail.status, 200, detail.text);
    assert.equal(detail.json.project.productId, SAM);
    assert.equal(detail.json.capabilities.dataClasses.children.state,
      "forbidden");
    assert.equal(detail.json.capabilities.dataClasses.security.state,
      "forbidden");
    assert.equal(detail.json.features.visible, true);
    assert.ok(detail.json.features.items
      .some((x) => x.key === "freeCall" && x.sensitive));
    assert.equal(detail.json.licences.visible, true);
    assert.equal(typeof detail.json.licences.installationsTotal,
      "number");
    assert.ok(detail.json.services
      .some((s) => s.id === "control-gateway"));
    assert.ok(detail.json.services
      .some((s) => s.id === "directory-card"));
    assert.ok(!detail.text.includes("syn_agent_"));
    assert.ok(!detail.text.includes("licenseId"));
    const auditRow = f.app.db.prepare(
      `SELECT correlation_id FROM audit
        WHERE action = 'gateway_project_read'
          AND product_id = ? ORDER BY id DESC`).get(SAM);
    assert.equal(auditRow.correlation_id, detail.json.correlationId);

    // Jen control:read: licence souhrn se neodhalí.
    const narrow = await makeToken(f, { name: "uzky",
      scopes: ["control:read"] });
    const narrowDetail = await req(f.base,
      `/v1/agent/gateway/projects/${SAM}`, { bearer: narrow });
    assert.equal(narrowDetail.status, 200, narrowDetail.text);
    assert.equal(narrowDetail.json.licences.visible, false);
    assert.equal(narrowDetail.json.licences.installationsTotal,
      undefined);

    // Cizí projekt mimo token: 403, i když existuje.
    const foreign = await req(f.base,
      `/v1/agent/gateway/projects/${MAT}`, { bearer: token });
    assert.equal(foreign.status, 403);
    assert.equal(foreign.json.rule, "project_outside_token");
    // Neexistující projekt v rozsahu všech: 404.
    const all = await makeToken(f, { name: "vsechny2",
      allProjects: true, projectIds: undefined });
    assert.equal((await req(f.base,
      "/v1/agent/gateway/projects/NEEXISTUJE_X",
      { bearer: all })).status, 404);
    // Neznámá cesta brány: 404 s korelačním ID.
    const unknown = await req(f.base, "/v1/agent/gateway/cokoliv",
      { bearer: token });
    assert.equal(unknown.status, 404);
    assert.ok(unknown.json.correlationId);
    // Zápis přes bránu politika odmítne.
    const write = await req(f.base, "/v1/agent/gateway/projects",
      { method: "POST", bearer: token, body: { confirm: true } });
    assert.ok([403, 501].includes(write.status), write.text);
  } finally { await f.cleanup(); }
});

test("dobrovolník: jen svůj projekt, bez přepínačů a licencí", async () => {
  const f = await fixture();
  try {
    const token = await makeToken(f, {
      name: "dobrovolnik-brana", subjectType: "volunteer",
      subjectId: "42", subjectEmail: "dobro@example.cz",
      scopes: ["control:read"],
    });
    const projects = await req(f.base,
      "/v1/agent/gateway/projects", { bearer: token });
    assert.equal(projects.status, 200, projects.text);
    assert.deepEqual(projects.json.projects.map((p) => p.productId),
      [SAM]);
    const detail = await req(f.base,
      `/v1/agent/gateway/projects/${SAM}`, { bearer: token });
    assert.equal(detail.status, 200, detail.text);
    assert.equal(detail.json.features.visible, false);
    assert.deepEqual(detail.json.features.items, []);
    assert.equal(detail.json.features.total, null);
    assert.equal(detail.json.licences.visible, false);
    const keys = detail.json.services
      .find((s) => s.id === "project-api-keys");
    assert.equal(keys.activeKeys, null);
    assert.equal((await req(f.base,
      `/v1/agent/gateway/projects/${MAT}`,
      { bearer: token })).status, 403);
    const health = await req(f.base, "/v1/agent/gateway/health",
      { bearer: token });
    assert.equal(health.status, 200, health.text);
    assert.equal(health.json.diagnostics.sensitiveTotal, null);
    assert.deepEqual(health.json.sensitiveFeatures, []);
  } finally { await f.cleanup(); }
});

test("health a admin provozní centrum podle RBAC", async () => {
  const f = await fixture();
  try {
    const token = await makeToken(f, { name: "zdravi",
      allProjects: true, projectIds: undefined });
    const health = await req(f.base, "/v1/agent/gateway/health",
      { bearer: token });
    assert.equal(health.status, 200, health.text);
    assert.ok(Array.isArray(health.json.services));
    assert.ok(health.json.services
      .some((s) => s.id === "control" && s.version === VERSION));
    assert.ok(health.json.registry.serviceRegistry.length >= 6);
    assert.ok(health.json.registry.recordedCombination
      .includes("verze-sluzeb.json"));
    assert.ok(health.json.correlationId);
    const auditRow = f.app.db.prepare(
      `SELECT correlation_id FROM audit
        WHERE action = 'gateway_health_read'
        ORDER BY id DESC`).get();
    assert.equal(auditRow.correlation_id, health.json.correlationId);

    // Admin: neomezený vidí registr, omezený jen svůj projekt.
    const adminGateway = await req(f.base, "/v1/admin/gateway",
      admin(f.sup));
    assert.equal(adminGateway.status, 200, adminGateway.text);
    assert.ok(adminGateway.json.projects
      .some((p) => p.productId === SAM));
    assert.ok(adminGateway.json.health.services.length >= 6);
    assert.ok(adminGateway.json.gateway.cannot.length >= 4);
    const limitedGateway = await req(f.base, "/v1/admin/gateway",
      admin(f.limited));
    assert.equal(limitedGateway.status, 200, limitedGateway.text);
    assert.deepEqual(
      limitedGateway.json.projects.map((p) => p.productId), [MAT]);
    assert.equal(limitedGateway.json.projects[0].status, "prepared");
    // Bez přihlášení admin brána neotevře.
    assert.equal((await req(f.base, "/v1/admin/gateway")).status, 401);
  } finally { await f.cleanup(); }
});
