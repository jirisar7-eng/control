/** Role pro Muse 1.20.34 (Jiří 22. 12. 2026 11:32):
 * místo ručního výběru scopes výběr osoby a role podle
 * práv a projektu, nejmenší přístup. Testovací hodnoty
 * nejsou skutečné. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { CHANGELOG, HELP_TOPICS } from "../src/help.mjs";
import {
  AGENT_ROLES, agentRoleById, validateAgentTokenInput,
} from "../src/agent-tokens.mjs";
import {
  MUSE_RULES_SECTIONS, MUSE_RULES_VERSION,
} from "../src/muse-info.mjs";

const PW = "testovaci-heslo-role-muse";
const SAM = "BEZPECNE_SE_SAMEM";

test("role: předvolby, nejmenší přístup, dobrovolník bez admin", () => {
  assert.equal(VERSION, "1.20.44");
  assert.equal(MUSE_RULES_VERSION, "2026-12-22.8");
  assert.equal(CHANGELOG[0].version, "1.20.44");
  assert.deepEqual(AGENT_ROLES.map((r) => r.id), [
    "dobrovolnik-cteni", "dobrovolnik-podpora", "clen-obsah",
    "clen-provoz", "spravce-projektu", "druha-kolegyne", "hlavni-ai",
  ]);
  for (const role of AGENT_ROLES.filter(
    (r) => r.subjectTypes.includes("volunteer"))) {
    assert.ok(!role.scopes.some((s) =>
      s === "admin:write" || s === "licences:read" ||
      s.endsWith(":write") && s !== "messages:write"),
    role.id);
  }
  const obsah = validateAgentTokenInput({
    subjectType: "agent", role: "clen-obsah",
    projectIds: [SAM],
  }, { samProductId: SAM });
  assert.equal(obsah.role, "clen-obsah");
  assert.deepEqual(obsah.scopes,
    agentRoleById("clen-obsah").scopes);
  assert.equal(obsah.projectScope, "restricted");
  const hlavni = validateAgentTokenInput({
    subjectType: "agent", role: "hlavni-ai",
  }, { samProductId: SAM });
  assert.equal(hlavni.projectScope, "all");
  assert.ok(hlavni.scopes.includes("admin:write"));
  const zakazana = validateAgentTokenInput({
    subjectType: "volunteer", subjectId: "42",
    subjectEmail: "jan@example.cz", role: "hlavni-ai",
    projectIds: [SAM],
  }, { samProductId: SAM });
  assert.equal(zakazana.error, "volunteer_role_forbidden");
  const neznama = validateAgentTokenInput({
    subjectType: "agent", role: "super-admin",
    projectIds: [SAM],
  }, { samProductId: SAM });
  assert.equal(neznama.error, "invalid_agent_role");
  const rules = MUSE_RULES_SECTIONS.flatMap((s) => s.items)
    .join("\n");
  assert.match(rules, /Dobrovolník – čtení/);
  assert.match(rules, /Hlavní AI \(plný přístup\)/);
  assert.match(rules, /agentRole/);
  const topic = HELP_TOPICS.find((t) => t.id === "agentni-tokeny");
  assert.match(JSON.stringify(topic), /Role pro Muse/);
  assert.match(ADMIN_HTML, /agentTokenRole/);
  assert.match(ADMIN_HTML, /Role Muse \(práva se odvodí z role\)/);
  assert.match(ADMIN_HTML, /pokročilé ruční doladění/);
});

test("role přes API: vydání, seznam, whoami, 403 dobrovolník", async () => {
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db, "spravce-role@tatovacesta.cz",
    PW, { scryptParams: { N: 4096 } });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (path, { method = "GET", body, cookie,
    csrf, bearer } = {}) => {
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
    return { status: res.status,
      json: await res.json().catch(() => null),
      headers: res.headers };
  };
  try {
    const login = await call("/v1/admin/login", {
      method: "POST",
      body: { email: "spravce-role@tatovacesta.cz", password: PW },
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    const auth = { cookie, csrf: login.json.csrfToken };

    const forbidden = await call("/v1/admin/agent-tokens", {
      method: "POST", ...auth,
      body: { subjectType: "volunteer", subjectId: "42",
        subjectEmail: "jan@example.cz", role: "spravce-projektu",
        projectIds: [SAM] },
    });
    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.json.error, "volunteer_role_forbidden");

    const created = await call("/v1/admin/agent-tokens", {
      method: "POST", ...auth,
      body: { subjectType: "agent", personName: "Testovací Osoba", name: "clen-obsah-muse",
        role: "clen-obsah", projectIds: [SAM] },
    });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    assert.equal(created.json.agentToken.role, "clen-obsah");
    assert.equal(created.json.agentToken.roleLabel,
      "Člen týmu – obsah");
    assert.deepEqual(created.json.agentToken.scopes,
      agentRoleById("clen-obsah").scopes);

    const list = await call("/v1/admin/agent-tokens", auth);
    assert.equal(list.status, 200);
    assert.equal(list.json.roles.length, 7);
    assert.equal(list.json.agentTokens[0].role, "clen-obsah");

    const me = await call("/v1/agent/me",
      { bearer: created.json.agentTokenValue });
    assert.equal(me.status, 200);
    assert.equal(me.json.agentRole, "clen-obsah");
    assert.equal(me.json.agentRoleLabel, "Člen týmu – obsah");
    assert.deepEqual(me.json.adminScopes, ["content:write"]);
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});

test("úprava existujícího tokenu bez změny hodnoty", async () => {
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db, "spravce-uprava@tatovacesta.cz",
    PW, { scryptParams: { N: 4096 } });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (path, { method = "GET", body, cookie,
    csrf, bearer } = {}) => {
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
    return { status: res.status,
      json: await res.json().catch(() => null),
      headers: res.headers };
  };
  try {
    const login = await call("/v1/admin/login", {
      method: "POST",
      body: { email: "spravce-uprava@tatovacesta.cz", password: PW },
    });
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    const auth = { cookie, csrf: login.json.csrfToken };
    // Token jako kamil: admin scopes, všechny projekty.
    const created = await call("/v1/admin/agent-tokens", {
      method: "POST", ...auth,
      body: { subjectType: "agent", personName: "Testovací Osoba", name: "kamil",
        role: "hlavni-ai" },
    });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    const id = created.json.agentToken.id;
    const value = created.json.agentTokenValue;
    assert.equal(created.json.agentToken.projectScope, "all");

    const noConfirm = await call(`/v1/admin/agent-tokens/${id}`, {
      method: "PUT", ...auth,
      body: { role: "dobrovolnik-podpora", projectIds: [SAM] },
    });
    assert.equal(noConfirm.status, 409);

    const edited = await call(`/v1/admin/agent-tokens/${id}`, {
      method: "PUT", ...auth,
      body: { confirm: true, role: "dobrovolnik-podpora",
        projectIds: [SAM] },
    });
    assert.equal(edited.status, 200, JSON.stringify(edited.json));
    assert.equal(edited.json.agentToken.role, "dobrovolnik-podpora");
    assert.equal(edited.json.agentToken.projectScope, "restricted");
    assert.deepEqual(edited.json.agentToken.projectIds, [SAM]);
    assert.deepEqual(edited.json.agentToken.scopes,
      agentRoleById("dobrovolnik-podpora").scopes);
    assert.equal(edited.json.agentTokenValue, undefined);

    // Stejná hodnota dál funguje, práva jsou snížená.
    const me = await call("/v1/agent/me", { bearer: value });
    assert.equal(me.status, 200);
    assert.equal(me.json.agentRole, "dobrovolnik-podpora");
    assert.equal(me.json.adminWrite, false);
    assert.deepEqual(me.json.adminScopes, []);

    const audit = app.db.prepare(
      "SELECT detail_json FROM audit WHERE action = ?",
    ).all("agent_token_updated");
    assert.equal(audit.length, 1);
    assert.match(audit[0].detail_json, /dobrovolnik-podpora/);
    assert.ok(!audit[0].detail_json.includes(value));
    assert.match(ADMIN_HTML, /Upravit roli a projekty/);
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});
