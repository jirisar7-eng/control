/** Registrace dobrovolníka v Controlu, převzetí
 * z registrace projektu a licence osoby 1.20.32
 * (Jiří 22. 12. 2026 13:05 a 13:06). Testovací hodnoty
 * nejsou skutečné. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";

const PW = "testovaci-heslo-registrace";
const SAM = "BEZPECNE_SE_SAMEM";

test("registrace, schválení s licencí, token, odvolání", async () => {
  assert.match(ADMIN_HTML, /volunteerRegSection/);
  assert.match(ADMIN_HTML, /dobrovolnik-registrace/);
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db,
    "spravce-reg@tatovacesta.cz", PW,
    { scryptParams: { N: 4096 }, personName: "Správce Test" });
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
      headers: res.headers, text: res.headers.get("content-type") };
  };
  try {
    const page = await fetch(`${base}/dobrovolnik-registrace`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Registrace dobrovolníka/);

    const noConsent = await call("/v1/volunteers/register", {
      method: "POST",
      body: { personName: "Nová Dobrovolnice",
        email: "nova@example.cz", consent: false },
    });
    assert.equal(noConsent.status, 400);
    const reg = await call("/v1/volunteers/register", {
      method: "POST",
      body: { personName: "Nová Dobrovolnice",
        email: "nova@example.cz", consent: true },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.json.status, "pending");

    const login = await call("/v1/admin/login", {
      method: "POST",
      body: { email: "spravce-reg@tatovacesta.cz", password: PW },
    });
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    const auth = { cookie, csrf: login.json.csrfToken };

    // Převzetí z registrace projektu (Táta má právo).
    const fromProject = await call(
      "/v1/admin/volunteer-registrations/from-project", {
        method: "POST", ...auth,
        body: { personName: "Týmová Osoba",
          email: "tym@example.cz", kind: "team",
          sourceProject: "TATA_MA_PRAVO", sourceRef: "ucet-42" },
      });
    assert.equal(fromProject.status, 201,
      JSON.stringify(fromProject.json));
    assert.equal(fromProject.json.volunteer.source, "project");
    assert.equal(fromProject.json.volunteer.personName,
      "Týmová Osoba");

    const list = await call("/v1/admin/volunteer-registrations", auth);
    assert.equal(list.json.volunteers.length, 2);
    const nova = list.json.volunteers
      .find((v) => v.email === "nova@example.cz");
    assert.equal(nova.status, "pending");
    assert.equal(nova.licence, null);

    // Token před schválením nejde vydat.
    const early = await call("/v1/admin/agent-tokens", {
      method: "POST", ...auth,
      body: { subjectType: "volunteer", subjectId: String(nova.id),
        subjectEmail: nova.email, role: "dobrovolnik-cteni",
        projectIds: [SAM] },
    });
    assert.equal(early.status, 403);

    const approved = await call(
      `/v1/admin/volunteer-registrations/${nova.id}/approve`, {
        method: "POST", ...auth,
        body: { projectIds: [SAM] },
      });
    assert.equal(approved.status, 200,
      JSON.stringify(approved.json));
    assert.equal(approved.json.volunteer.licence.type, "volunteer");
    assert.equal(approved.json.volunteer.licence.status, "active");

    const teamApproved = await call(
      `/v1/admin/volunteer-registrations/${fromProject.json.volunteer.id}/approve`,
      { method: "POST", ...auth, body: {} });
    assert.equal(teamApproved.json.volunteer.licence.type, "team");

    // Token po schválení: neveřejné jméno z registrace.
    const token = await call("/v1/admin/agent-tokens", {
      method: "POST", ...auth,
      body: { subjectType: "volunteer", subjectId: String(nova.id),
        subjectEmail: nova.email, role: "dobrovolnik-cteni",
        projectIds: [SAM] },
    });
    assert.equal(token.status, 201, JSON.stringify(token.json));
    assert.equal(token.json.agentToken.personName,
      "Nová Dobrovolnice");
    assert.ok(!token.json.agentToken.scopes
      .includes("licences:read"));

    const me = await call("/v1/agent/me",
      { bearer: token.json.agentTokenValue });
    assert.equal(me.status, 200);
    assert.ok(!JSON.stringify(me.json)
      .includes("Nová Dobrovolnice"));

    // Odvolání licence zneplatní token všude.
    const revoked = await call(
      `/v1/admin/volunteer-registrations/${nova.id}/revoke-licence`, {
        method: "POST", ...auth, body: {},
      });
    assert.equal(revoked.json.volunteer.licence.status, "revoked");
    const meAfter = await call("/v1/agent/me",
      { bearer: token.json.agentTokenValue });
    assert.equal(meAfter.status, 401);

    const auditText = JSON.stringify(app.db.prepare(
      "SELECT detail_json FROM audit").all());
    assert.ok(!auditText.includes("Nová Dobrovolnice"));
    assert.ok(!auditText.includes("Týmová Osoba"));
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});
