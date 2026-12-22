/** Jméno konektoru, neveřejné jméno osoby a adresář
 * kolegů 1.20.34 (Jiří 22. 12. 2026 12:37 a 12:38).
 * Testovací hodnoty nejsou skutečné. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { CHANGELOG, HELP_TOPICS } from "../src/help.mjs";
import {
  AGENT_ROLES, generateConnectorName, validateAgentTokenInput,
  validatePersonName,
} from "../src/agent-tokens.mjs";
import {
  MUSE_RULES_SECTIONS, MUSE_RULES_VERSION,
} from "../src/muse-info.mjs";

const PW = "testovaci-heslo-jmena-kolegove";
const SAM = "BEZPECNE_SE_SAMEM";
const PERSON = "Tajná Osoba";

test("jméno konektoru automaticky, neveřejné jméno validace", () => {
  assert.equal(VERSION, "1.20.42");
  assert.equal(MUSE_RULES_VERSION, "2026-12-22.8");
  assert.equal(CHANGELOG[0].version, "1.20.42");
  assert.equal(generateConnectorName({
    role: "clen-obsah", projectIds: [SAM],
    clientLabel: "Muse", taken: new Set(),
  }), "clen-obsah-bezpecne-se-samem-muse");
  assert.equal(generateConnectorName({
    role: "clen-obsah", projectIds: [SAM],
    clientLabel: "Muse",
    taken: new Set(["clen-obsah-bezpecne-se-samem-muse"]),
  }), "clen-obsah-bezpecne-se-samem-muse-2");
  assert.equal(validatePersonName("", { required: true }).error,
    "person_name_required");
  assert.equal(validatePersonName(PERSON).personName, PERSON);
  for (const role of AGENT_ROLES) {
    assert.ok(role.scopes.includes("messages:read"), role.id);
    assert.ok(role.scopes.includes("messages:write"), role.id);
  }
  const forced = validateAgentTokenInput({
    subjectType: "agent", scopes: ["control:read"],
    projectIds: [SAM], personName: PERSON,
  }, { samProductId: SAM });
  assert.ok(forced.scopes.includes("messages:read"));
  assert.ok(forced.scopes.includes("messages:write"));
  const rules = MUSE_RULES_SECTIONS.flatMap((s) => s.items)
    .join("\n");
  assert.match(rules, /PATCH \/v1\/agent\/me\/name/);
  assert.match(rules, /GET \/v1\/agent\/colleagues/);
  assert.match(rules, /to = all/);
  const topic = HELP_TOPICS.find((t) => t.id === "agentni-tokeny");
  assert.match(JSON.stringify(topic), /Neveřejné jméno/);
  assert.match(JSON.stringify(topic), /Adresář kolegů/);
  assert.match(ADMIN_HTML, /agentTokenPersonName/);
  assert.match(ADMIN_HTML, /Neveřejné jméno dobrovolníka/);
});

test("vydání, přejmenování, kolegové a zprávy všem", async () => {
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db,
    "spravce-jmena@tatovacesta.cz", PW,
    { scryptParams: { N: 4096 }, personName: "Registrovaný Správce" });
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
      body: { email: "spravce-jmena@tatovacesta.cz", password: PW },
    });
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    const auth = { cookie, csrf: login.json.csrfToken };

    const noPerson = await call("/v1/admin/agent-tokens", {
      method: "POST", ...auth,
      body: { subjectType: "agent", role: "clen-obsah",
        projectIds: [SAM] },
    });
    assert.equal(noPerson.status, 400);
    assert.equal(noPerson.json.error, "person_name_required");

    // Neveřejné jméno z registrace účtu dle skutečného
    // jména; ruční zadání bez příznaku opravy ho nepřepíše.
    const fromReg = await call("/v1/admin/agent-tokens", {
      method: "POST", ...auth,
      body: { subjectType: "agent", role: "clen-obsah",
        projectIds: [SAM],
        subjectEmail: "spravce-jmena@tatovacesta.cz",
        personName: "Ruční Přepis" },
    });
    assert.equal(fromReg.status, 201, JSON.stringify(fromReg.json));
    assert.equal(fromReg.json.agentToken.personName,
      "Registrovaný Správce");
    const corrected = await call("/v1/admin/agent-tokens", {
      method: "POST", ...auth,
      body: { subjectType: "agent", role: "clen-obsah",
        projectIds: [SAM],
        subjectEmail: "spravce-jmena@tatovacesta.cz",
        personName: "Opravené Jméno", personNameCorrection: true },
    });
    assert.equal(corrected.status, 201,
      JSON.stringify(corrected.json));
    assert.equal(corrected.json.agentToken.personName,
      "Opravené Jméno");
    const accounts = await call("/v1/admin/admin-accounts", auth);
    assert.equal(accounts.json.accounts[0].personName,
      "Registrovaný Správce");

    const mk = async (personName) => {
      const r = await call("/v1/admin/agent-tokens", {
        method: "POST", ...auth,
        body: { subjectType: "agent", name: "rucni-jmeno",
          personName, role: "clen-obsah", projectIds: [SAM] },
      });
      assert.equal(r.status, 201, JSON.stringify(r.json));
      return r.json;
    };
    const a = await mk(PERSON);
    const b = await mk("Druhá Osoba");
    // Ruční jméno při vydání se ignoruje, generuje se samo.
    assert.equal(a.agentToken.name,
      "clen-obsah-bezpecne-se-samem-muse-3");
    assert.equal(b.agentToken.name,
      "clen-obsah-bezpecne-se-samem-muse-4");
    assert.equal(a.agentToken.personName, PERSON);

    const list = await call("/v1/admin/agent-tokens", auth);
    assert.equal(list.json.agentTokens
      .find((t) => t.id === a.agentToken.id).personName, PERSON);

    const me = await call("/v1/agent/me",
      { bearer: a.agentTokenValue });
    assert.equal(me.json.connectorName, a.agentToken.name);
    assert.ok(!JSON.stringify(me.json).includes(PERSON));
    assert.equal(me.json.personName, undefined);

    const renamed = await call("/v1/agent/me/name", {
      method: "PATCH", bearer: a.agentTokenValue,
      body: { name: "muj-konektor" },
    });
    assert.equal(renamed.status, 200, JSON.stringify(renamed.json));
    assert.equal(renamed.json.connectorName, "muj-konektor");
    const personTry = await call("/v1/agent/me/name", {
      method: "PATCH", bearer: a.agentTokenValue,
      body: { name: "jiny", personName: "Někdo Jiný" },
    });
    assert.equal(personTry.status, 403);
    const takenTry = await call("/v1/agent/me/name", {
      method: "PATCH", bearer: a.agentTokenValue,
      body: { name: b.agentToken.name },
    });
    assert.equal(takenTry.status, 409);

    const colleagues = await call("/v1/agent/colleagues",
      { bearer: a.agentTokenValue });
    assert.equal(colleagues.status, 200,
      JSON.stringify(colleagues.json));
    assert.equal(colleagues.json.colleagues.length, 3);
    assert.ok(colleagues.json.colleagues.some(
      (c) => c.connectorName === b.agentToken.name));
    assert.ok(!JSON.stringify(colleagues.json)
      .includes("Druhá Osoba"));

    const one = await call("/v1/agent/colleagues/message", {
      method: "POST", bearer: a.agentTokenValue,
      body: { to: b.agentToken.name, subject: "Ahoj",
        body: "Zpráva kolegovi." },
    });
    assert.equal(one.status, 201, JSON.stringify(one.json));
    assert.equal(one.json.sent.length, 1);

    const inbox = await call("/v1/agent/messages",
      { bearer: b.agentTokenValue });
    // Uvítací zpráva (1.20.38) + zpráva od kolegy.
    assert.equal(inbox.json.messages.length, 2);
    assert.ok(inbox.json.messages
      .some((m) => m.kind === "welcome"));
    inbox.json.messages = inbox.json.messages
      .filter((m) => m.subject === "Ahoj");
    assert.equal(inbox.json.messages.length, 1);
    const reply = await call(
      `/v1/agent/messages/${inbox.json.messages[0].id}/reply`, {
        method: "POST", bearer: b.agentTokenValue,
        body: { body: "Odpověď." },
      });
    assert.equal(reply.status, 200, JSON.stringify(reply.json));

    const all = await call("/v1/agent/colleagues/message", {
      method: "POST", bearer: b.agentTokenValue,
      body: { to: "all", subject: "Všem", body: "Zpráva všem." },
    });
    assert.equal(all.status, 201, JSON.stringify(all.json));
    assert.equal(all.json.sent.length, 3);
    assert.ok(all.json.sent.some(
      (s) => s.connectorName === "muj-konektor"));

    // Zpráva hlavní AI přes schránku (adresát sofie).
    const sofieRes = await call("/v1/admin/agent-tokens", {
      method: "POST", ...auth,
      body: { subjectType: "agent", personName: "Hlavní AI",
        role: "hlavni-ai" },
    });
    assert.equal(sofieRes.status, 201,
      JSON.stringify(sofieRes.json));
    assert.equal(sofieRes.json.agentToken.name, "sofie");
    const toSofie = await call("/v1/agent/colleagues/message", {
      method: "POST", bearer: a.agentTokenValue,
      body: { to: "sofie", subject: "Pro Jiřího",
        body: "Vyřiď prosím majiteli." },
    });
    assert.equal(toSofie.status, 201,
      JSON.stringify(toSofie.json));
    assert.equal(toSofie.json.sent[0].connectorName, "sofie");
    const sofieInbox = await call("/v1/agent/messages",
      { bearer: sofieRes.json.agentTokenValue });
    assert.ok(sofieInbox.json.messages
      .some((m) => m.subject === "Pro Jiřího"));
    const dir = await call("/v1/agent/colleagues",
      { bearer: a.agentTokenValue });
    assert.ok(dir.json.colleagues
      .some((c) => c.mainAi && c.connectorName === "sofie"));

    const audit = app.db.prepare(
      "SELECT action, detail_json FROM audit").all();
    const auditText = JSON.stringify(audit);
    assert.ok(!auditText.includes(PERSON));
    assert.ok(!auditText.includes("Registrovaný Správce"));
    assert.ok(!auditText.includes("Zpráva kolegovi"));
    assert.ok(audit.some((r) =>
      r.action === "agent_token_renamed"));
    assert.ok(audit.some((r) =>
      r.action === "agent_colleague_message_sent"));
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});
