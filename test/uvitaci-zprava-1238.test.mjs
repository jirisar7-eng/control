/** Uvítací zpráva + první zpráva od uživatele 1.20.38
 * (Jiří 22. 12. 2026 19:31): automatické uvítání při
 * vygenerování tokenu podle role, první vlákno jen Sofii,
 * oprava whoami roleLabel. Testovací hodnoty nejsou
 * skutečné. */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { CHANGELOG } from "../src/help.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import {
  identityRoleLabel, isMainAiToken,
} from "../src/agent-tokens.mjs";
import {
  ensureWelcomeMessage, welcomeMessageContent,
} from "../src/agent-messages.mjs";
import { MUSE_RULES_VERSION } from "../src/muse-info.mjs";

const PW = "testovaci-heslo-uvitani-1238";
const SAM = "BEZPECNE_SE_SAMEM";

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
  return { status: res.status, json, text, headers: res.headers };
}

function mockSam() {
  const user = { userId: 42, displayName: "Testovací Dobrovolník",
    email: "dobro@example.cz", role: "moderator",
    permissions: ["dashboard.read", "tickets.read",
      "content.read", "profile.read"] };
  return createServer((rq, rs) => {
    let raw = "";
    rq.on("data", (c) => { raw += c; });
    rq.on("end", () => {
      const send = (status, obj) => {
        rs.writeHead(status, { "content-type": "application/json" });
        rs.end(JSON.stringify(obj));
      };
      if (rq.url === "/api/volunteer-admin/control-login") {
        const body = raw ? JSON.parse(raw) : {};
        if (body.email !== user.email ||
            body.password !== "heslo-dobrovolnika-1") {
          return send(401, { ok: false });
        }
        return send(200, { ok: true, ...user, badge: user.role });
      }
      if (rq.url === "/api/volunteer-admin/me") {
        return send(200, { ok: true, ...user });
      }
      return send(404, { ok: false });
    });
  });
}

async function fixture() {
  const backend = mockSam();
  await new Promise((r) => backend.listen(0, "127.0.0.1", r));
  const app = createApp({ dbPath: ":memory:",
    samBackendUrl: `http://127.0.0.1:${backend.address().port}`,
    samVolunteerToken: "test-volunteer-service-token-0123456789",
    statusBaseUrl: "http://127.0.0.1:9", cookieSecure: false });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  await createOrResetAdminUser(app.db,
    "spravce-uvitani@tatovacesta.cz", PW,
    { scryptParams: { N: 4096 } });
  const login = await req(base, "/v1/admin/login", {
    method: "POST",
    body: { email: "spravce-uvitani@tatovacesta.cz", password: PW },
  });
  assert.equal(login.status, 200, login.text);
  return { app, base, backend,
    auth: { cookie: login.headers.get("set-cookie")?.split(";")[0],
      csrf: login.json.csrfToken },
    async cleanup() {
      await new Promise((r) => app.server.close(r));
      await new Promise((r) => backend.close(r));
    } };
}

const createToken = (f, body) => req(f.base, "/v1/admin/agent-tokens",
  { method: "POST", ...f.auth, body });

test("verze, changelog, pravidla a text uvítání podle role", () => {
  assert.equal(VERSION, "1.20.41");
  assert.equal(CHANGELOG[0].version, "1.20.41");
  assert.equal(MUSE_RULES_VERSION, "2026-12-22.8");
  assert.match(ADMIN_HTML, /uvítací zprávu podle role/);
  for (const [roleId, label] of [
    ["dobrovolnik-cteni", "Dobrovolník – čtení"],
    ["dobrovolnik-podpora", "Dobrovolník – podpora"],
    ["clen-obsah", "Člen týmu – obsah"],
    ["clen-provoz", "Člen týmu – provoz"],
    ["spravce-projektu", "Správce projektu"],
    ["hlavni-ai", "Hlavní AI (plný přístup)"],
  ]) {
    const { subject, body } = welcomeMessageContent({
      connectorName: "test-konektor", roleId, roleLabel: label,
      subjectType: "agent", scopes: ["messages:read",
        "messages:write"],
      projectNames: ["Bezpečně se Samem"] });
    assert.match(subject, new RegExp(label.replace(/[()]/g, "\\$&")));
    assert.match(body, /Vítejte v Synthesis|vítejte v Synthesis/);
    assert.match(body, /Jiří je majitel/);
    assert.match(body, /Sofie je hlavní AI/);
    assert.match(body, /\/connect/);
    assert.match(body, /\/muse\/navod/);
    assert.match(body, /odpovězte na tuto zprávu potvrzením/);
    assert.ok(body.length <= 2000, `${roleId}: ${body.length}`);
    assert.ok(!body.includes("syn_agent_"));
  }
  // roleLabel: kamil není Sofie, sofie je agent Sofie.
  assert.equal(identityRoleLabel({ subject_type: "agent",
    name: "kamil", role: "dobrovolnik-cteni" }),
    "dobrovolník: Dobrovolník – čtení");
  assert.equal(identityRoleLabel({ subject_type: "agent",
    name: "sofie", role: "hlavni-ai" }), "agent Sofie");
  assert.equal(identityRoleLabel({ subject_type: "agent",
    name: "clen", role: "clen-obsah" }),
    "člen týmu: Člen týmu – obsah");
  assert.equal(identityRoleLabel({ subject_type: "volunteer",
    name: "x", role: null }, "moderator"),
    "dobrovolník: moderator");
  assert.ok(isMainAiToken({ subject_type: "agent", name: "sofie" }));
  assert.ok(!isMainAiToken({ subject_type: "agent", name: "kamil",
    role: "dobrovolnik-cteni" }));
});

test("admin vydání: uvítání jen jednou, whoami, první zpráva Sofii", async () => {
  const f = await fixture();
  try {
    const sofie = await createToken(f, { subjectType: "agent",
      personName: "Testovací Hlavní", role: "hlavni-ai" });
    assert.equal(sofie.status, 201, sofie.text);
    assert.equal(sofie.json.agentToken.name, "sofie");
    assert.ok(sofie.json.welcomeMessageId > 0);
    const sofieWho = await req(f.base, "/v1/agent/me",
      { bearer: sofie.json.agentTokenValue });
    assert.equal(sofieWho.json.roleLabel, "agent Sofie");
    assert.equal(sofieWho.json.agentRole, "hlavni-ai");

    // Kamil: agentní subjekt s dobrovolnickou rolí.
    const kamil = await createToken(f, { subjectType: "agent",
      personName: "Testovací Kamil", role: "dobrovolnik-cteni",
      projectIds: [SAM] });
    assert.equal(kamil.status, 201, kamil.text);
    assert.ok(kamil.json.welcomeMessageId > 0);
    const who = await req(f.base, "/v1/agent/me",
      { bearer: kamil.json.agentTokenValue });
    assert.equal(who.status, 200, who.text);
    assert.equal(who.json.roleLabel,
      "dobrovolník: Dobrovolník – čtení");
    assert.equal(who.json.agentRole, "dobrovolnik-cteni");
    assert.equal(who.json.agentRoleLabel, "Dobrovolník – čtení");
    assert.ok(who.json.scopes.includes("messages:write"));

    // Schránka: právě jedna uvítací zpráva, bez hodnoty tokenu.
    const inbox = await req(f.base, "/v1/agent/messages",
      { bearer: kamil.json.agentTokenValue });
    assert.equal(inbox.status, 200, inbox.text);
    const welcomes = inbox.json.messages
      .filter((m) => m.kind === "welcome");
    assert.equal(welcomes.length, 1);
    assert.match(welcomes[0].subject, /Dobrovolník – čtení/);
    assert.match(welcomes[0].body, /Bezpečně se Samem/);
    assert.ok(!JSON.stringify(inbox.json)
      .includes(kamil.json.agentTokenValue));

    // Idempotence: druhé ensure nic nového nezaloží.
    const row = f.app.db.prepare(
      "SELECT * FROM agent_tokens WHERE id = ?",
    ).get(kamil.json.agentToken.id);
    const again = ensureWelcomeMessage(f.app.db, { token: row,
      roleId: "dobrovolnik-cteni",
      roleLabel: "Dobrovolník – čtení", scopes: [],
      projectNames: [], projectId: SAM });
    assert.equal(again.created, false);
    assert.equal(Number(again.message.id),
      kamil.json.welcomeMessageId);

    // Odpověď na uvítání potvrzením projde.
    const reply = await req(f.base,
      `/v1/agent/messages/${welcomes[0].id}/reply`,
      { method: "POST", bearer: kamil.json.agentTokenValue,
        body: { body: "Potvrzuji přečtení, role i projekt sedí." } });
    assert.equal(reply.status, 200, reply.text);
    assert.equal(reply.json.message.status, "answered");

    // První zpráva Sofii projde, jasný odesílatel.
    const first = await req(f.base, "/v1/agent/messages", {
      method: "POST", bearer: kamil.json.agentTokenValue,
      body: { to: "sofie", subject: "První zpráva",
        body: "Dobrý den Sofie, hlásím se poprvé." } });
    assert.equal(first.status, 201, first.text);
    assert.equal(first.json.message.kind, "first");
    assert.equal(first.json.message.senderTokenId,
      kamil.json.agentToken.id);
    assert.equal(first.json.sender.roleLabel,
      "dobrovolník: Dobrovolník – čtení");
    assert.equal(first.json.recipient.name, "sofie");

    // Sofie ji vidí a může odpovědět; kamil odpověď vidí.
    const sofieInbox = await req(f.base, "/v1/agent/messages",
      { bearer: sofie.json.agentTokenValue });
    assert.ok(sofieInbox.json.messages
      .some((m) => m.id === first.json.message.id));
    const sofieReply = await req(f.base,
      `/v1/agent/messages/${first.json.message.id}/reply`,
      { method: "POST", bearer: sofie.json.agentTokenValue,
        body: { body: "Vítej, díky za zprávu." } });
    assert.equal(sofieReply.status, 200, sofieReply.text);

    // Cizí příjemce první zprávy odmítnutý.
    for (const body of [
      { to: "nekdo-jiny", subject: "X", body: "Y" },
      { recipientSubjectId: "42", subject: "X", body: "Y" },
      { recipientRole: "moderator", subject: "X", body: "Y" },
    ]) {
      const denied = await req(f.base, "/v1/agent/messages",
        { method: "POST", bearer: kamil.json.agentTokenValue, body });
      assert.equal(denied.status, 403, denied.text);
      assert.equal(denied.json.rule,
        "first_message_recipient_forbidden");
    }

    // Bez messages:write odmítnuto (scope odebraný v DB).
    const noScope = await createToken(f, { subjectType: "agent",
      personName: "Testovací Bez Scope", role: "clen-obsah",
      projectIds: [SAM] });
    assert.equal(noScope.status, 201, noScope.text);
    f.app.db.prepare(
      "UPDATE agent_tokens SET scopes_json = ? WHERE id = ?",
    ).run(JSON.stringify(["control:read", "messages:read"]),
      noScope.json.agentToken.id);
    const denied2 = await req(f.base, "/v1/agent/messages", {
      method: "POST", bearer: noScope.json.agentTokenValue,
      body: { to: "sofie", subject: "X", body: "Y" } });
    assert.equal(denied2.status, 403, denied2.text);

    // Audit bez tajemství a bez těla zpráv.
    const audit = f.app.db.prepare(
      "SELECT action, detail_json FROM audit").all();
    const auditText = JSON.stringify(audit);
    assert.ok(audit.some((a) =>
      a.action === "agent_welcome_message_created"));
    assert.ok(audit.some((a) =>
      a.action === "agent_first_message_sent"));
    assert.ok(!auditText.includes(kamil.json.agentTokenValue));
    assert.ok(!auditText.includes("hlásím se poprvé"));
    assert.ok(!auditText.includes("Potvrzuji přečtení"));
  } finally { await f.cleanup(); }
});

test("samoobslužné vydání po schválení: uvítání + první zpráva", async () => {
  const f = await fixture();
  try {
    const sofie = await createToken(f, { subjectType: "agent",
      personName: "Testovací Hlavní", role: "hlavni-ai" });
    assert.equal(sofie.status, 201, sofie.text);
    const approve = await req(f.base, "/v1/admin/agent-onboarding", {
      method: "POST", ...f.auth,
      body: { confirm: true, subjectId: "42",
        subjectEmail: "dobro@example.cz" } });
    assert.equal(approve.status, 201, approve.text);
    const volLogin = await req(f.base, "/v1/volunteer/login", {
      method: "POST",
      body: { email: "dobro@example.cz",
        password: "heslo-dobrovolnika-1" } });
    assert.equal(volLogin.status, 200, volLogin.text);
    const vol = { cookie: volLogin.headers.get("set-cookie")
      ?.split(";")[0], csrf: volLogin.json.csrfToken };
    const optin = await req(f.base,
      "/v1/volunteer/connector/opt-in",
      { method: "POST", ...vol, body: { optedIn: true, confirm: true } });
    assert.equal(optin.status, 200, optin.text);
    const issued = await req(f.base, "/v1/volunteer/connector/token",
      { method: "POST", ...vol, body: {} });
    assert.equal(issued.status, 201, issued.text);
    assert.ok(issued.json.welcomeMessageId > 0, issued.text);

    const who = await req(f.base, "/v1/agent/me",
      { bearer: issued.json.agentTokenValue });
    assert.equal(who.status, 200, who.text);
    assert.match(who.json.roleLabel, /^dobrovolník: Dobrovolník/);
    assert.equal(who.json.role, "moderator");

    const inbox = await req(f.base, "/v1/agent/messages",
      { bearer: issued.json.agentTokenValue });
    assert.equal(inbox.status, 200, inbox.text);
    assert.equal(inbox.json.messages
      .filter((m) => m.kind === "welcome").length, 1);

    const first = await req(f.base, "/v1/agent/messages", {
      method: "POST", bearer: issued.json.agentTokenValue,
      body: { to: "sofie", subject: "První zpráva dobrovolníka",
        body: "Dobrý den, jsem nový dobrovolník." } });
    assert.equal(first.status, 201, first.text);
    assert.equal(first.json.message.kind, "first");
    assert.equal(first.json.recipient.name, "sofie");
  } finally { await f.cleanup(); }
});
