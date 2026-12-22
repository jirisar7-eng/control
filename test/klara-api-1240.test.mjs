/** Druhá kolegyně + zakládání kolegů přes API 1.20.41
 * (Jiří 22. 12. 2026 21:22): Hlavní AI zakládá osoby,
 * licence a tokeny kolegů; hodnota tokenu právě jednou
 * jen jí, audit/idempotence redigované. Testovací hodnoty. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { agentRoleById } from "../src/agent-tokens.mjs";

const PW = "testovaci-heslo-klara-api";
const SAM = "BEZPECNE_SE_SAMEM";

test("role Druhá kolegyně: má vše, nemůže vše", () => {
  assert.equal(VERSION, "1.20.44");
  const role = agentRoleById("druha-kolegyne");
  assert.equal(role.label, "Druhá kolegyně");
  assert.equal(role.allProjects, true);
  assert.deepEqual(role.scopes, [
    "control:read", "licences:read", "support:read",
    "content:read", "audit:read", "help:read",
    "messages:read", "messages:write", "content:write",
    "support:write", "mail:read", "mail:send"]);
  for (const forbidden of ["admin:write", "projects:write",
    "features:write", "licences:write", "operations:write"]) {
    assert.ok(!role.scopes.includes(forbidden), forbidden);
  }
});

test("Hlavní AI založí Kláru přes API, jiný agent ne", async () => {
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db, "spravce-klara@tatovacesta.cz",
    PW, { scryptParams: { N: 4096 } });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (path, { method = "GET", body, cookie,
    csrf, bearer, idem } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body !== undefined
          ? { "content-type": "application/json" } : {}),
        ...(cookie ? { cookie } : {}),
        ...(csrf ? { "x-csrf-token": csrf } : {}),
        ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
        ...(idem ? { "idempotency-key": idem } : {}),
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
      body: { email: "spravce-klara@tatovacesta.cz", password: PW },
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    const auth = { cookie, csrf: login.json.csrfToken };

    const sofie = await call("/v1/admin/agent-tokens", {
      method: "POST", ...auth,
      body: { subjectType: "agent", personName: "Sofie",
        role: "hlavni-ai" },
    });
    assert.equal(sofie.status, 201, JSON.stringify(sofie.json));
    const sofieToken = sofie.json.agentTokenValue;

    const jiny = await call("/v1/admin/agent-tokens", {
      method: "POST", ...auth,
      body: { subjectType: "agent", personName: "Jiný Agent",
        role: "clen-obsah", projectIds: [SAM] },
    });
    assert.equal(jiny.status, 201, JSON.stringify(jiny.json));
    const jinyToken = jiny.json.agentTokenValue;

    // Jiný agent osobu ani token kolegy nezaloží.
    const deniedPerson = await call(
      "/v1/agent/admin/volunteer-registrations/from-project",
      { method: "POST", bearer: jinyToken, idem: "klara-deny-1",
        body: { personName: "Klára",
          email: "klara@tatovacesta.cz", kind: "team" } });
    assert.equal(deniedPerson.status, 403,
      JSON.stringify(deniedPerson.json));

    // Hlavní AI založí osobu a schválí licenci člena týmu.
    const person = await call(
      "/v1/agent/admin/volunteer-registrations/from-project",
      { method: "POST", bearer: sofieToken, idem: "klara-osoba-1",
        body: { personName: "Klára",
          email: "klara@tatovacesta.cz", kind: "team" } });
    assert.equal(person.status, 201, JSON.stringify(person.json));
    const personId = person.json.volunteer.id;
    const approved = await call(
      `/v1/agent/admin/volunteer-registrations/${personId}/approve`,
      { method: "POST", bearer: sofieToken, idem: "klara-licence-1",
        body: { licenceType: "team", projectIds: [SAM] } });
    assert.equal(approved.status, 200,
      JSON.stringify(approved.json));
    assert.equal(approved.json.volunteer.licence.type, "team");
    assert.equal(approved.json.volunteer.licence.status, "active");

    // Token Druhé kolegyně: hodnota právě jednou Hlavní AI.
    const tokenBody = { subjectType: "agent",
      subjectEmail: "klara@tatovacesta.cz",
      personName: "Klára", personNameCorrection: true,
      role: "druha-kolegyne" };
    const created = await call("/v1/agent/admin/agent-tokens",
      { method: "POST", bearer: sofieToken, idem: "klara-token-1",
        body: tokenBody });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    assert.equal(created.json.agentToken.role, "druha-kolegyne");
    assert.equal(created.json.agentToken.projectScope, "all");
    assert.deepEqual(created.json.agentToken.scopes,
      agentRoleById("druha-kolegyne").scopes);
    const value = created.json.agentTokenValue;
    assert.ok(typeof value === "string" && value.length > 20 &&
      value !== "[redacted]");

    // Opakování se stejným Idempotency-Key hodnotu nevrátí.
    const replay = await call("/v1/agent/admin/agent-tokens",
      { method: "POST", bearer: sofieToken, idem: "klara-token-1",
        body: tokenBody });
    assert.equal(replay.status, 201);
    assert.equal(replay.json.agentTokenValue, "[redacted]");

    // Audit ani idempotence hodnotu neobsahují.
    const auditRows = app.db.prepare(
      "SELECT detail_json FROM audit").all();
    assert.ok(auditRows.every((r) =>
      !String(r.detail_json).includes(value)));
    const idemRows = app.db.prepare(
      "SELECT response_json FROM agent_idempotency").all();
    assert.ok(idemRows.every((r) =>
      !String(r.response_json).includes(value)));

    // Klářin token funguje a nese roli Druhá kolegyně.
    const me = await call("/v1/agent/me", { bearer: value });
    assert.equal(me.status, 200, JSON.stringify(me.json));
    assert.equal(me.json.agentRole, "druha-kolegyne");
    assert.deepEqual(me.json.adminScopes,
      ["content:write", "support:write"]);
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});
