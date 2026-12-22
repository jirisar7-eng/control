/** Agentní tokeny a konektor 1.20.13 (Jiří schválil návrh
 * 16. 12. 2026 23:12, politiku 23:13, schránku 23:15):
 * čtvrtá identita, jen čtení + schránka zpráv, serverová
 * politika s tvrdými zákazy, dobrovolník v průniku scopes
 * a RBAC. Testovací hodnoty nejsou skutečné. */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { agentTokenHash } from "../src/agent-tokens.mjs";
import {
  classifyAgentAction, evaluateAgentRequest,
} from "../src/agent-policy.mjs";

const SUPER = "super-agent@tatovacesta.cz";
const LIMITED = "omezeny-agent@tatovacesta.cz";
const PW = "testovaci-heslo-agent-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";
const MAT = "MATEMATIKA_SE_SAMEM";
const SERVICE = "test-volunteer-service-token-0123456789";
const ALL_SCOPES = ["control:read", "licences:read", "support:read",
  "content:read", "audit:read", "help:read",
  "messages:read", "messages:write"];

async function start(options = {}) {
  const app = createApp({ dbPath: ":memory:", ...options });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, cookie, csrf,
  bearer, headers = {} } = {}) {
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
  return { status: res.status, json, text, headers: res.headers };
}
async function login(base, email) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PW }),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json,
    cookie: res.headers.get("set-cookie")?.split(";")[0],
    csrf: json?.csrfToken };
}
const admin = (s) => ({ cookie: s.cookie, csrf: s.csrf });
const close = (app) => new Promise((r) => app.server.close(r));

// Mock backendu Sama: dobrovolník 42 má tickets.read +
// dashboard.read + profile.read, dobrovolník 43 nic.
function mockSam(state = {}) {
  return createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", () => {
      const send = (status, obj) => {
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(obj));
      };
      const uid = req.headers["x-volunteer-user-id"];
      if (req.url === "/api/volunteer-admin/me") {
        if (state.revoked) {
          return send(403, { ok: false, code: "access_revoked" });
        }
        if (uid === "42") {
          return send(200, { ok: true, userId: 42,
            email: "dobro@example.cz", role: "moderator",
            permissions: ["dashboard.read", "tickets.read",
              "profile.read"] });
        }
        return send(200, { ok: true, userId: Number(uid),
          email: "jiny@example.cz", role: "volunteer",
          permissions: ["profile.read"] });
      }
      if (req.url === "/api/volunteer-admin/tickets" ||
          req.url === "/api/control-admin/tickets") {
        return send(200, { ok: true, tickets: [{
          id: 7, name: "Osoba", email: "osoba@example.cz",
          category: "dotaz", message: "Tělo zprávy",
          status: "new", assignedTo: null,
          createdAt: "2026-12-16T10:00:00.000Z",
          notes: [{ body: "interní" }],
        }] });
      }
      if (req.url === "/api/volunteer-admin/content") {
        return send(200, { ok: true, content: [{
          id: 3, title: "Článek", status: "draft", channel: "web",
          kind: "article", lang: "cs", body: "dlouhý text",
          updatedAt: "2026-12-16T10:00:00.000Z",
        }] });
      }
      return send(404, { ok: false, error: "not_found" });
    });
  });
}

async function fixture(options = {}, samState = {}) {
  const backend = mockSam(samState);
  await new Promise((r) => backend.listen(0, "127.0.0.1", r));
  const { app, base } = await start({
    samBackendUrl: `http://127.0.0.1:${backend.address().port}`,
    samVolunteerToken: SERVICE,
    statusBaseUrl: "http://127.0.0.1:9",
    ...options,
  });
  await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: FAST });
  const limitedUser = await createOrResetAdminUser(
    app.db, LIMITED, PW, { scryptParams: FAST });
  setAdminProjectAccess(app.db, limitedUser.id, "restricted", [MAT],
    "test");
  return {
    app, base, backend,
    sup: await login(base, SUPER),
    limited: await login(base, LIMITED),
    async cleanup() {
      await close(app);
      await new Promise((r) => backend.close(r));
    },
  };
}
async function makeToken(f, body = {}) {
  const created = await req(f.base, "/v1/admin/agent-tokens", {
    method: "POST", ...admin(f.sup),
    body: { personName: "Testovací Osoba", name: "sofie", scopes: ALL_SCOPES,
      projectIds: [SAM], ...body },
  });
  assert.equal(created.status, 201, created.text);
  return created.json;
}

test("vytvoření: hodnota jednou, hash v DB, správa jen neomezený admin", async () => {
  const f = await fixture();
  try {
    const created = await makeToken(f);
    assert.match(created.agentTokenValue, /^syn_agent_/);
    const row = f.app.db.prepare(
      "SELECT * FROM agent_tokens WHERE id = ?",
    ).get(created.agentToken.id);
    assert.equal(row.token_hash, agentTokenHash(created.agentTokenValue));
    assert.ok(!JSON.stringify(row).includes(created.agentTokenValue));
    const list = await req(f.base, "/v1/admin/agent-tokens", admin(f.sup));
    assert.equal(list.status, 200);
    assert.ok(!list.text.includes(created.agentTokenValue));
    // Omezený účet tokeny nespravuje ani nevidí.
    assert.equal((await req(f.base, "/v1/admin/agent-tokens",
      admin(f.limited))).status, 403);
    assert.equal((await req(f.base, "/v1/admin/agent-tokens", {
      method: "POST", ...admin(f.limited),
      body: { personName: "Testovací Osoba", name: "x", projectIds: [MAT] },
    })).status, 403);
    // Write scope neexistuje, neplatný projekt se odmítne.
    assert.equal((await req(f.base, "/v1/admin/agent-tokens", {
      method: "POST", ...admin(f.sup),
      body: { personName: "Testovací Osoba", name: "x", scopes: ["neexistuje:write"],
        projectIds: [SAM] },
    })).status, 400);
    assert.equal((await req(f.base, "/v1/admin/agent-tokens", {
      method: "POST", ...admin(f.sup),
      body: { personName: "Testovací Osoba", name: "x", projectIds: ["NEEXISTUJE"] },
    })).status, 400);
    const audit = f.app.db.prepare(
      "SELECT detail_json FROM audit WHERE action = 'agent_token_created'",
    ).get();
    assert.ok(audit && !audit.detail_json.includes(created.agentTokenValue));
    assert.ok(ADMIN_HTML.includes('data-section="agenttokeny"'));
    assert.ok(ADMIN_HTML.includes("Agentní tokeny konektoru"));
  } finally { await f.cleanup(); }
});

test("čtecí endpointy, requestId, scopes a cizí projekt fail-closed", async () => {
  const f = await fixture();
  try {
    const { agentTokenValue: token } = await makeToken(f);
    const me = await req(f.base, "/v1/agent/me", { bearer: token });
    assert.equal(me.status, 200);
    assert.equal(me.json.name, "agent-bezpecne-se-samem-muse");
    assert.deepEqual(me.json.projectIds, [SAM]);
    assert.ok(me.json.requestId);
    for (const path of ["/v1/agent/overview", "/v1/agent/projects",
      `/v1/agent/projects/${SAM}`,
      `/v1/agent/projects/${SAM}/features`,
      `/v1/agent/projects/${SAM}/licences/summary`,
      "/v1/agent/audit", "/v1/agent/help", "/v1/agent/help/agentni-tokeny",
      "/v1/agent/operations"]) {
      const r = await req(f.base, path, { bearer: token });
      assert.equal(r.status, 200, `${path}: ${r.text}`);
      assert.ok(r.json.requestId, path);
    }
    const features = await req(f.base,
      `/v1/agent/projects/${SAM}/features`, { bearer: token });
    const freeCall = features.json.features
      .find((x) => x.key === "freeCall");
    assert.equal(freeCall.sensitive, true);
    // Cizí projekt mimo token: 403 + audit zamítnutí s pravidlem.
    const foreign = await req(f.base, `/v1/agent/projects/${MAT}`,
      { bearer: token });
    assert.equal(foreign.status, 403);
    assert.equal(foreign.json.rule, "project_outside_token");
    const denied = f.app.db.prepare(
      `SELECT detail_json FROM audit
        WHERE action = 'agent_request_denied' ORDER BY id DESC`,
    ).get();
    assert.ok(denied.detail_json.includes("project_outside_token"));
    assert.ok(!denied.detail_json.includes(token));
    // Token bez scope licences:read souhrn nedostane.
    const narrow = await makeToken(f, { name: "uzky",
      scopes: ["control:read"] });
    assert.equal((await req(f.base,
      `/v1/agent/projects/${SAM}/licences/summary`,
      { bearer: narrow.agentTokenValue })).status, 403);
    // Licence souhrn bez ID instalací.
    const summary = await req(f.base,
      `/v1/agent/projects/${SAM}/licences/summary`, { bearer: token });
    assert.ok(!summary.text.includes("licenseId"));
    assert.ok(!summary.text.includes("installationId"));
  } finally { await f.cleanup(); }
});

test("oddělení identit: projektový klíč, licence ani session agent API neotevřou", async () => {
  const f = await fixture();
  try {
    const { agentTokenValue: token } = await makeToken(f);
    // Projektový API klíč.
    const key = await req(f.base, `/v1/admin/projects/${SAM}/api-keys`, {
      method: "POST", ...admin(f.sup),
      body: { scopes: ["heartbeat", "features:read"] },
    });
    assert.equal(key.status, 201);
    assert.equal((await req(f.base, "/v1/agent/me",
      { bearer: key.json.apiKeyValue })).status, 401);
    // Agent token neotevře projektové ani admin API.
    assert.equal((await req(f.base, "/v1/project/features",
      { bearer: token })).status, 401);
    assert.equal((await req(f.base, "/v1/admin/overview",
      { bearer: token })).status, 401);
    // Bez tokenu a s nesmyslem.
    assert.equal((await req(f.base, "/v1/agent/me")).status, 401);
    assert.equal((await req(f.base, "/v1/agent/me",
      { bearer: "syn_agent_neplatny-neplatny-neplatny" })).status, 401);
  } finally { await f.cleanup(); }
});

test("podpora a obsah minimalizovaně, bez kontaktů a těl", async () => {
  const f = await fixture();
  try {
    const { agentTokenValue: token } = await makeToken(f);
    const tickets = await req(f.base,
      `/v1/agent/projects/${SAM}/support/tickets`, { bearer: token });
    assert.equal(tickets.status, 200, tickets.text);
    assert.equal(tickets.json.tickets[0].id, 7);
    assert.ok(!tickets.text.includes("osoba@example.cz"));
    assert.ok(!tickets.text.includes("Tělo zprávy"));
    assert.ok(!tickets.text.includes("interní"));
    const content = await req(f.base,
      `/v1/agent/projects/${SAM}/content`, { bearer: token });
    assert.equal(content.status, 200, content.text);
    assert.equal(content.json.items[0].title, "Článek");
    assert.ok(!content.text.includes("dlouhý text"));
    // Jiný projekt podpora/obsah nemá.
    const all = await makeToken(f, { name: "vse", allProjects: true,
      projectIds: undefined });
    assert.equal((await req(f.base,
      `/v1/agent/projects/${MAT}/support/tickets`,
      { bearer: all.agentTokenValue })).status, 403);
  } finally { await f.cleanup(); }
});

test("dobrovolník: průnik scopes a RBAC, odebraná role zneplatní", async () => {
  const state = {};
  const f = await fixture({}, state);
  try {
    const vol = await makeToken(f, {
      name: "dobrovolnik-42", subjectType: "volunteer",
      subjectId: "42", subjectEmail: "dobro@example.cz",
      scopes: ALL_SCOPES.filter((x) => x !== "licences:read"),
    });
    const token = vol.agentTokenValue;
    const me = await req(f.base, "/v1/agent/me", { bearer: token });
    assert.equal(me.status, 200, me.text);
    assert.equal(me.json.role, "moderator");
    // tickets.read má: metadata ticketů ano.
    assert.equal((await req(f.base,
      `/v1/agent/projects/${SAM}/support/tickets`,
      { bearer: token })).status, 200);
    // content.read nemá, i když token scope nese: průnik odmítne.
    const content = await req(f.base,
      `/v1/agent/projects/${SAM}/content`, { bearer: token });
    assert.equal(content.status, 403);
    assert.equal(content.json.rule, "scope_rbac_intersection");
    // Licence a přepínače dobrovolník přes konektor nikdy.
    assert.equal((await req(f.base,
      `/v1/agent/projects/${SAM}/licences/summary`,
      { bearer: token })).status, 403);
    assert.equal((await req(f.base,
      `/v1/agent/projects/${SAM}/features`,
      { bearer: token })).status, 403);
    // Odebraná role/smlouva upstream: okamžité odmítnutí.
    state.revoked = true;
    const after = await req(f.base, "/v1/agent/me", { bearer: token });
    assert.equal(after.status, 403);
    assert.equal(after.json.error, "volunteer_access_revoked");
  } finally { await f.cleanup(); }
});

test("politika: tvrdé zákazy, falešné schválení, zápis vypnutý", async () => {
  const f = await fixture();
  try {
    const created = await makeToken(f);
    const token = created.agentTokenValue;
    // Pokus přepnout citlivý přepínač s tvrzením o schválení.
    const sensitive = await req(f.base,
      `/v1/agent/projects/${SAM}/features/freeCall/sensitive`,
      { method: "POST", bearer: token,
        body: { enabled: true, confirm: true, jiriApproved: true,
          approvedBy: "Jiří to povolil" } });
    assert.equal(sensitive.status, 403);
    assert.equal(sensitive.json.rule, "hard_deny");
    // Publikace obsahu tvrdě zakázaná.
    const publish = await req(f.base,
      `/v1/agent/projects/${SAM}/content/3/publish`,
      { method: "POST", bearer: token, body: { confirm: true } });
    assert.equal(publish.status, 403);
    assert.equal(publish.json.rule, "hard_deny");
    // Běžný zápis: politika vypnutá, falešné schválení neplatí.
    const write = await req(f.base,
      `/v1/agent/projects/${SAM}/features/sync`,
      { method: "POST", bearer: token,
        body: { enabled: false, approvalId: 999, approved: true } });
    assert.equal(write.status, 403);
    assert.equal(write.json.rule, "write_disabled");
    // Schvalovací záznam tvrdě zakázané akce vydat nejde.
    assert.equal((await req(f.base, "/v1/admin/agent-approvals", {
      method: "POST", ...admin(f.sup),
      body: { confirm: true, tokenId: created.agentToken.id,
        action: "content.publish", productId: SAM },
    })).status, 403);
    // Platný záznam pro zápis vydat jde, ale zápis dál blokuje
    // politika (writeEnabled=false) — záznam sám nestačí.
    const approval = await req(f.base, "/v1/admin/agent-approvals", {
      method: "POST", ...admin(f.sup),
      body: { confirm: true, tokenId: created.agentToken.id,
        action: "features.toggle", productId: SAM },
    });
    assert.equal(approval.status, 201, approval.text);
    const withApproval = await req(f.base,
      `/v1/agent/projects/${SAM}/features/sync`,
      { method: "POST", bearer: token, body: { enabled: false },
        headers: { "x-agent-approval-id":
          String(approval.json.approval.id) } });
    assert.equal(withApproval.status, 403);
    assert.equal(withApproval.json.rule, "write_disabled");
    // Tvrdé zákazy politikou vypnout nejdou; změna se verzuje.
    assert.equal((await req(f.base, "/v1/admin/agent-policy", {
      method: "PUT", ...admin(f.sup),
      body: { confirm: true, hardDenyDisabled: true },
    })).status, 400);
    const policy = await req(f.base, "/v1/admin/agent-policy", {
      method: "PUT", ...admin(f.sup),
      body: { confirm: true, maxListLimit: 5 },
    });
    assert.equal(policy.status, 200);
    assert.equal(policy.json.policy.rules.maxListLimit, 5);
    assert.ok(policy.json.policy.version >= 1);
    // Omezený účet politiku nemění.
    assert.equal((await req(f.base, "/v1/admin/agent-policy", {
      method: "PUT", ...admin(f.limited),
      body: { confirm: true, maxListLimit: 500 },
    })).status, 403);
    // Klasifikace akcí.
    assert.equal(classifyAgentAction("content.publish"), "forbidden");
    assert.equal(classifyAgentAction("support.read"), "read");
    assert.equal(classifyAgentAction("content.draft"), "draft");
    assert.equal(classifyAgentAction("features.toggle"),
      "write_approval");
    const verdict = evaluateAgentRequest({
      policy: { rules: { writeEnabled: true, draftEnabled: false } },
      tokenRow: { id: 1, subject_type: "agent",
        project_scope: "all", project_ids_json: "[]",
        scopes_json: "[]" },
      action: "features.sensitive_toggle",
      approval: { status: "active", action: "features.sensitive_toggle",
        product_id: null, token_id: 1,
        expires_at: new Date(Date.now() + 3600e3).toISOString() },
    });
    assert.equal(verdict.allow, false);
    assert.equal(verdict.rule, "hard_deny");
  } finally { await f.cleanup(); }
});

test("expirace, zneplatnění, rotace a rate limit na token", async () => {
  const f = await fixture({ rateLimits: { agent: 3 } });
  try {
    const created = await makeToken(f);
    const token = created.agentTokenValue;
    for (let i = 0; i < 3; i += 1) {
      assert.equal((await req(f.base, "/v1/agent/me",
        { bearer: token })).status, 200);
    }
    const limitedRes = await req(f.base, "/v1/agent/me",
      { bearer: token });
    assert.equal(limitedRes.status, 429);
    assert.ok(limitedRes.headers.get("retry-after"));
    // Rotace: nový token funguje, starý do zneplatnění také.
    const rotated = await req(f.base,
      `/v1/admin/agent-tokens/${created.agentToken.id}/rotate`,
      { method: "POST", ...admin(f.sup), body: { confirm: true } });
    assert.equal(rotated.status, 201);
    assert.equal((await req(f.base, "/v1/agent/me",
      { bearer: rotated.json.agentTokenValue })).status, 200);
    // Zneplatnění starého platí okamžitě.
    assert.equal((await req(f.base,
      `/v1/admin/agent-tokens/${created.agentToken.id}/revoke`,
      { method: "POST", ...admin(f.sup),
        body: { confirm: true } })).status, 200);
    assert.equal((await req(f.base, "/v1/agent/me",
      { bearer: token })).status, 401);
    // Expirovaný token.
    f.app.db.prepare(
      "UPDATE agent_tokens SET expires_at = ? WHERE id = ?",
    ).run(new Date(Date.now() - 1000).toISOString(),
      rotated.json.agentToken.id);
    const expired = await req(f.base, "/v1/agent/me",
      { bearer: rotated.json.agentTokenValue });
    assert.equal(expired.status, 401);
    assert.equal(expired.json.error, "agent_token_expired");
  } finally { await f.cleanup(); }
});

test("schránka zpráv: opt-in, doručení, přečtení, odpověď, uzavření", async () => {
  const f = await fixture();
  try {
    const sofie = await makeToken(f, { role: "hlavni-ai" });
    const vol = await makeToken(f, {
      name: "dobrovolnik-42", subjectType: "volunteer",
      subjectId: "42", subjectEmail: "dobro@example.cz",
      scopes: ALL_SCOPES.filter((x) => x !== "licences:read"),
    });
    // Bez opt-inu zpráva neodejde.
    const denied = await req(f.base, "/v1/agent/messages", {
      method: "POST", bearer: sofie.agentTokenValue,
      body: { recipientSubjectId: "42", subject: "Ahoj",
        body: "Interní vzkaz", productId: SAM },
    });
    assert.equal(denied.status, 403);
    assert.equal(denied.json.rule, "recipient_not_opted_in");
    // Opt-in zapne neomezený admin.
    assert.equal((await req(f.base, "/v1/admin/agent-message-optins", {
      method: "POST", ...admin(f.sup),
      body: { subjectId: "42", subjectEmail: "dobro@example.cz",
        optedIn: true },
    })).status, 200);
    const sent = await req(f.base, "/v1/agent/messages", {
      method: "POST", bearer: sofie.agentTokenValue,
      body: { recipientSubjectId: "42", subject: "Kontrola ticketů",
        body: "Jiří vzkazuje: prosím projdi nové tickety.",
        priority: "high", productId: SAM },
    });
    assert.equal(sent.status, 201, sent.text);
    assert.equal(sent.json.message.status, "new");
    const id = sent.json.message.id;
    // Dobrovolníkův Muse vyzvedne: stav delivered.
    const inbox = await req(f.base, "/v1/agent/messages",
      { bearer: vol.agentTokenValue });
    assert.equal(inbox.status, 200, inbox.text);
    assert.equal(inbox.json.messages[0].status, "delivered");
    // Přečtení a odpověď.
    const read = await req(f.base, `/v1/agent/messages/${id}/read`,
      { method: "POST", bearer: vol.agentTokenValue, body: {} });
    assert.equal(read.json.message.status, "read");
    const reply = await req(f.base, `/v1/agent/messages/${id}/reply`,
      { method: "POST", bearer: vol.agentTokenValue,
        body: { body: "Hotovo, tickety projité." } });
    assert.equal(reply.json.message.status, "answered");
    assert.equal(reply.json.message.replyActor, "dobro@example.cz");
    // Sofie vidí odpověď ve svých odeslaných a uzavře.
    const sentList = await req(f.base, "/v1/agent/messages",
      { bearer: sofie.agentTokenValue });
    assert.equal(sentList.json.messages[0].replyBody,
      "Hotovo, tickety projité.");
    const closed = await req(f.base, `/v1/agent/messages/${id}/close`,
      { method: "POST", bearer: sofie.agentTokenValue, body: {} });
    assert.equal(closed.json.message.status, "closed");
    // Cizí dobrovolník zprávu nepotvrdí ani neodpoví.
    const other = await makeToken(f, {
      name: "dobrovolnik-43", subjectType: "volunteer",
      subjectId: "43", subjectEmail: "jiny@example.cz",
      scopes: ALL_SCOPES.filter((x) => x !== "licences:read"),
    });
    assert.equal((await req(f.base, `/v1/agent/messages/${id}/read`,
      { method: "POST", bearer: other.agentTokenValue,
        body: {} })).status, 403);
    // Audit bez těla zprávy.
    const audits = f.app.db.prepare(
      `SELECT detail_json FROM audit
        WHERE action LIKE 'agent_message_%'`,
    ).all();
    assert.ok(audits.length >= 4);
    assert.ok(!JSON.stringify(audits).includes("projdi nové tickety"));
  } finally { await f.cleanup(); }
});

test("nápověda veřejná v kolektivu: nejnižší role ano, nepřihlášený ne", async () => {
  const { createVolunteerSession } = await import("../src/auth.mjs");
  const { VOLUNTEER_HTML } = await import("../src/volunteer.mjs");
  const { HELP_TOPICS } = await import("../src/help.mjs");
  const f = await fixture();
  try {
    // Nepřihlášený nápovědu nedostane a stránka ji neobsahuje.
    assert.equal((await req(f.base, "/v1/volunteer/help")).status, 401);
    assert.ok(!VOLUNTEER_HTML.includes("Tvrdé zákazy: citlivé přepínače"));
    assert.ok(VOLUNTEER_HTML.includes('data-tab="napoveda"'));
    // Nejnižší role (volunteer, jen profile.read upstream mock
    // pro id 43) vidí všechna témata vč. kapitol rolí.
    const session = createVolunteerSession(
      f.app.db, 43, "jiny@example.cz", 3600_000);
    const help = await req(f.base, "/v1/volunteer/help", {
      cookie: `control_volunteer_session=${session.token}`,
    });
    assert.equal(help.status, 200, help.text);
    const ids = help.json.topics.map((t) => t.id);
    for (const id of ["konektor-co-je", "konektor-pripojeni",
      "konektor-politika", "konektor-schvalovani", "konektor-schranka",
      "konektor-audit-problemy", "role-neomezeny-admin", "role-admin",
      "role-moderator", "role-editor", "role-reviewer",
      "role-dobrovolnik", "role-sofie"]) {
      assert.ok(ids.includes(id), `chybí téma ${id}`);
    }
    assert.equal(help.json.topics.length, HELP_TOPICS.length);
    // Kapitola role nese oprávnění podle RBAC v kódu.
    const moderator = help.json.topics
      .find((t) => t.id === "role-moderator");
    assert.ok(JSON.stringify(moderator).includes("tickets.read"));
    const volunteer = help.json.topics
      .find((t) => t.id === "role-dobrovolnik");
    assert.ok(!JSON.stringify(volunteer).includes("tickets.read,"));
    // Agentní nápověda hledání témat přes konektor.
    const { agentTokenValue: token } = await makeToken(f);
    const agentHelp = await req(f.base, "/v1/agent/help",
      { bearer: token });
    assert.equal(agentHelp.status, 200);
    assert.ok(agentHelp.json.topics
      .some((t) => t.id === "konektor-schranka"));
  } finally { await f.cleanup(); }
});
