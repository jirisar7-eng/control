/** Pravidla pro Muse /muse/info 1.20.27 (Jiří 21. 12. 2026
 * 22:58, 23:00 a 23:01): není veřejná. Přístup jen admin,
 * přihlášený tým podle RBAC, držitel API klíče a Muse po
 * vložení platného klíče/tokenu. Bez klíče jen veřejné
 * informace, aktivační příkaz bez klíče nic neaktivuje. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";
import { MUSE_RULES_VERSION } from "../src/muse-info.mjs";

const SUPER = "super-museinfo@tatovacesta.cz";
const LIMITED = "tym-museinfo@tatovacesta.cz";
const PW = "testovaci-heslo-muse-info";
const SAM = "BEZPECNE_SE_SAMEM";
const MAT = "MATEMATIKA_SE_SAMEM";
const SECRET_RULE = "NO EVIDENCE = NO CLAIM";

async function start() {
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db, SUPER, PW,
    { scryptParams: { N: 4096 } });
  const limitedUser = await createOrResetAdminUser(
    app.db, LIMITED, PW, { scryptParams: { N: 4096 } });
  setAdminProjectAccess(app.db, limitedUser.id, "restricted", [MAT],
    "test");
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, cookie, csrf,
  bearer, form } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(form !== undefined
        ? { "content-type": "application/x-www-form-urlencoded" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body)
      : form !== undefined ? new URLSearchParams(form).toString()
      : undefined,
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

test("bez klíče jen veřejné informace, nic se neaktivuje", async () => {
  assert.equal(VERSION, "1.20.40");
  const { app, base } = await start();
  try {
    const gate = await req(base, "/muse/info");
    assert.equal(gate.status, 401);
    assert.match(gate.text, /Synthesis/);
    assert.match(gate.text, /\/projekty/);
    assert.match(gate.text, /za klíčem/);
    assert.match(gate.text, /od správce nebo týmu/);
    // Žádná interní pravidla, stav projektů ani operace.
    assert.doesNotMatch(gate.text, new RegExp(SECRET_RULE));
    assert.doesNotMatch(gate.text, /NO EVIDENCE/);
    assert.doesNotMatch(gate.text, /BEZPECNE_SE_SAMEM/);
    assert.doesNotMatch(gate.text, /admin:write/);

    const gateJson = await req(base, "/muse/info.json");
    assert.equal(gateJson.status, 401);
    assert.equal(gateJson.json.error, "muse_info_key_required");
    assert.equal(gateJson.json.sections, undefined);
    assert.equal(gateJson.json.projects, undefined);

    // Aktivační příkaz / cizí klíč bez platného klíče: odmítnuto.
    const fake = await req(base, "/muse/info",
      { bearer: "syn_agent_neplatny-aktivacni-prikaz" });
    assert.equal(fake.status, 401);
    assert.doesNotMatch(fake.text, new RegExp(SECRET_RULE));
    const fakeForm = await req(base, "/muse/info",
      { method: "POST", form: { key: "neplatny-klic" } });
    assert.equal(fakeForm.status, 401);
    assert.match(fakeForm.text, /není platný/);
    assert.doesNotMatch(fakeForm.text, new RegExp(SECRET_RULE));

    // Strojové cesty bez klíče také odmítnuté.
    assert.equal((await req(base, "/v1/agent/info")).status, 401);
    assert.equal((await req(base, "/v1/project/info")).status, 401);

    // Odmítnutí v auditu bez hodnoty klíče.
    const denied = app.db.prepare(
      "SELECT detail_json FROM audit WHERE action = 'muse_info_denied'",
    ).all();
    assert.ok(denied.length >= 3);
    assert.ok(!JSON.stringify(denied).includes("neplatny"));
  } finally { await close(app); }
});

test("admin, tým podle RBAC, agentní token i API klíč", async () => {
  const { app, base } = await start();
  try {
    const sup = await login(base, SUPER);
    const page = await req(base, "/muse/info", { cookie: sup.cookie });
    assert.equal(page.status, 200);
    assert.match(page.text, /Pravidla pro Muse/);
    assert.match(page.text, new RegExp(SECRET_RULE));
    assert.match(page.text, /checklist/i);
    // Obecná formulace pro tým a dobrovolníky: role, ne osoby.
    assert.match(page.text, /majitel projektu/);
    assert.match(page.text, /dobrovolník/);
    assert.doesNotMatch(page.text, /Jiří/);
    assert.doesNotMatch(page.text, /Sofie/);
    assert.doesNotMatch(page.text, /Kontrolor Karel|Blesk Bára/);
    assert.match(page.text, new RegExp(MUSE_RULES_VERSION));
    assert.match(page.text, /BEZPECNE_SE_SAMEM/);

    // Tým: omezený admin vidí jen svůj projekt.
    const limited = await login(base, LIMITED);
    const teamJson = await req(base, "/muse/info.json",
      { cookie: limited.cookie });
    assert.equal(teamJson.status, 200);
    assert.equal(teamJson.json.access.kind, "team-admin");
    assert.deepEqual(
      teamJson.json.projects.map((p) => p.productId), [MAT]);
    assert.ok(teamJson.json.sections.length >= 10);

    // Agentní token Sofie: stránka formulářem i API.
    const tok = await req(base, "/v1/admin/agent-tokens", {
      method: "POST", cookie: sup.cookie, csrf: sup.csrf,
      body: { personName: "Testovací Osoba", name: "sofie", subjectType: "agent",
        scopes: ["control:read", "help:read", "admin:write"],
        allProjects: true },
    });
    assert.equal(tok.status, 201, JSON.stringify(tok.json));
    const bearer = tok.json.agentTokenValue;
    const viaForm = await req(base, "/muse/info",
      { method: "POST", form: { key: bearer } });
    assert.equal(viaForm.status, 200);
    assert.match(viaForm.text, new RegExp(SECRET_RULE));
    const viaAgent = await req(base, "/v1/agent/info", { bearer });
    assert.equal(viaAgent.status, 200);
    assert.equal(viaAgent.json.rulesVersion, MUSE_RULES_VERSION);
    assert.ok(viaAgent.json.projects.length >= 2);
    assert.ok(!viaAgent.text.includes(bearer));

    // Projektový API klíč: jen vlastní projekt.
    const key = await req(base, `/v1/admin/projects/${SAM}/api-keys`, {
      method: "POST", cookie: sup.cookie, csrf: sup.csrf,
      body: { name: "backend test", environment: "test",
        scopes: ["heartbeat"] },
    });
    assert.equal(key.status, 201, JSON.stringify(key.json));
    const apiKey = key.json.apiKeyValue;
    const viaProject = await req(base, "/v1/project/info",
      { bearer: apiKey });
    assert.equal(viaProject.status, 200, viaProject.text);
    assert.deepEqual(
      viaProject.json.projects.map((p) => p.productId), [SAM]);
    const viaPage = await req(base, "/muse/info.json",
      { bearer: apiKey });
    assert.equal(viaPage.status, 200);
    assert.equal(viaPage.json.access.kind, "project-api-key");

    // Zneplatněný klíč už neprojde.
    const revoke = await req(base,
      `/v1/admin/projects/${SAM}/api-keys/${key.json.apiKey.id}/revoke`,
      { method: "POST", cookie: sup.cookie, csrf: sup.csrf, body: { confirm: true } });
    assert.equal(revoke.status, 200, JSON.stringify(revoke.json));
    assert.equal((await req(base, "/v1/project/info",
      { bearer: apiKey })).status, 401);
    assert.equal((await req(base, "/muse/info",
      { bearer: apiKey })).status, 401);

    // Přístupy v auditu bez hodnot klíčů/tokenů.
    const access = app.db.prepare(
      "SELECT detail_json FROM audit WHERE action = 'muse_info_access'",
    ).all();
    assert.ok(access.length >= 4);
    const auditText = JSON.stringify(access);
    assert.ok(!auditText.includes(bearer));
    assert.ok(!auditText.includes(apiKey));
  } finally { await close(app); }
});
