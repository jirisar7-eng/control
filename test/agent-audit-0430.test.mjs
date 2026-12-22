/** Nezávislý audit konektoru 1.20.13 (17. 12. 2026 04:30):
 * regresní testy nálezů — rotace zneplatněného/vypršelého
 * tokenu, citlivé přepínače dobrovolníkovi přes operations,
 * opt-in u zpráv roli, fail-closed parse a politika.
 * Testovací hodnoty nejsou skutečné. */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { currentAgentPolicy } from "../src/agent-policy.mjs";

const SUPER = "super-audit@tatovacesta.cz";
const PW = "testovaci-heslo-audit-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";
const MAT = "MATEMATIKA_SE_SAMEM";
const ALL_SCOPES = ["control:read", "licences:read", "support:read",
  "content:read", "audit:read", "help:read",
  "messages:read", "messages:write"];

function mockSam() {
  return createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", () => {
      const send = (obj) => {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(obj));
      };
      const uid = req.headers["x-volunteer-user-id"];
      if (req.url === "/api/volunteer-admin/me") {
        if (uid === "42") {
          return send({ ok: true, userId: 42,
            email: "dobro@example.cz", role: "moderator",
            permissions: ["dashboard.read", "tickets.read",
              "profile.read"] });
        }
        return send({ ok: true, userId: Number(uid),
          email: "jiny@example.cz", role: "moderator",
          permissions: ["dashboard.read", "profile.read"] });
      }
      return send({ ok: true, tickets: [], content: [] });
    });
  });
}

async function fixture(options = {}) {
  const backend = mockSam();
  await new Promise((r) => backend.listen(0, "127.0.0.1", r));
  const app = createApp({ dbPath: ":memory:",
    samBackendUrl: `http://127.0.0.1:${backend.address().port}`,
    samVolunteerToken: "test-volunteer-service-token-0123456789",
    statusBaseUrl: "http://127.0.0.1:9", ...options });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: FAST });
  const loginRes = await fetch(`${base}/v1/admin/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: SUPER, password: PW }),
  });
  const loginJson = await loginRes.json();
  const sup = {
    cookie: loginRes.headers.get("set-cookie")?.split(";")[0],
    csrf: loginJson.csrfToken,
  };
  return { app, base, backend, sup,
    async cleanup() {
      await new Promise((r) => app.server.close(r));
      await new Promise((r) => backend.close(r));
    } };
}

async function req(base, path, { method = "GET", body, cookie, csrf,
  bearer } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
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
const admin = (f) => ({ cookie: f.sup.cookie, csrf: f.sup.csrf });
async function makeToken(f, body = {}) {
  const created = await req(f.base, "/v1/admin/agent-tokens", {
    method: "POST", ...admin(f),
    body: { personName: "Testovací Osoba", name: "sofie", scopes: ALL_SCOPES, projectIds: [SAM],
      ...body },
  });
  assert.equal(created.status, 201, created.text);
  return created.json;
}
const tokenCount = (f) => f.app.db.prepare(
  "SELECT COUNT(*) AS c FROM agent_tokens").get().c;

test("audit: rotace zneplatněného ani vypršelého tokenu neoživí přístup", async () => {
  const f = await fixture();
  try {
    const created = await makeToken(f);
    const id = created.agentToken.id;
    assert.equal((await req(f.base,
      `/v1/admin/agent-tokens/${id}/revoke`,
      { method: "POST", ...admin(f), body: { confirm: true } })).status,
      200);
    const before = tokenCount(f);
    const rotated = await req(f.base,
      `/v1/admin/agent-tokens/${id}/rotate`,
      { method: "POST", ...admin(f), body: { confirm: true } });
    assert.equal(rotated.status, 409);
    assert.equal(rotated.json.error, "agent_token_already_revoked");
    assert.equal(tokenCount(f), before);
    // Vypršelý token také ne.
    const second = await makeToken(f, { name: "druhy" });
    f.app.db.prepare("UPDATE agent_tokens SET expires_at = ? WHERE id = ?")
      .run(new Date(Date.now() - 1000).toISOString(),
        second.agentToken.id);
    const rotated2 = await req(f.base,
      `/v1/admin/agent-tokens/${second.agentToken.id}/rotate`,
      { method: "POST", ...admin(f), body: { confirm: true } });
    assert.equal(rotated2.status, 409);
    assert.equal(rotated2.json.error, "agent_token_expired");
    // Poškozené scopes v DB seznam tokenů neshodí a filtruje se.
    f.app.db.prepare(
      "UPDATE agent_tokens SET scopes_json = ?, project_ids_json = ? WHERE id = ?")
      .run('["control:read","features:write"', "rozbite", id);
    const list = await req(f.base, "/v1/admin/agent-tokens", admin(f));
    assert.equal(list.status, 200, list.text);
    const broken = list.json.agentTokens.find((t) => t.id === id);
    assert.deepEqual(broken.scopes, []);
    assert.deepEqual(broken.projectIds, []);
    // Název s řídicím znakem se odmítne (falšování auditu).
    assert.equal((await req(f.base, "/v1/admin/agent-tokens", {
      method: "POST", ...admin(f),
      body: { personName: "Testovací Osoba", name: "sofie\nagent:podvrh", projectIds: [SAM] },
    })).status, 400);
  } finally { await f.cleanup(); }
});

test("audit: dobrovolník nevidí citlivé přepínače ani metadata klíčů", async () => {
  const f = await fixture();
  try {
    const vol = await makeToken(f, {
      name: "dobrovolnik-42", subjectType: "volunteer",
      subjectId: "42", subjectEmail: "dobro@example.cz",
      scopes: ALL_SCOPES.filter((x) => x !== "licences:read"),
    });
    const ops = await req(f.base, "/v1/agent/operations",
      { bearer: vol.agentTokenValue });
    assert.equal(ops.status, 200, ops.text);
    assert.deepEqual(ops.json.sensitiveFeatures, []);
    assert.equal(ops.json.diagnostics.sensitiveTotal, null);
    assert.ok(!ops.text.includes("freeCall"));
    const overview = await req(f.base, "/v1/agent/overview",
      { bearer: vol.agentTokenValue });
    assert.equal(overview.status, 200, overview.text);
    assert.equal(overview.json.projects[0].apiKeysActive, null);
    assert.equal(overview.json.projects[0].apiKeyLastUsedAt, null);
    // Scope se kontroluje před podporou projektu: token jen
    // pro Sam nesmí z odpovědi poznat typ jiného projektu.
    const narrow = await makeToken(f, { name: "uzky",
      scopes: ["control:read"] });
    const support = await req(f.base,
      `/v1/agent/projects/${MAT}/support/tickets`,
      { bearer: narrow.agentTokenValue });
    assert.equal(support.status, 403);
    assert.equal(support.json.rule, "scope_rbac_intersection");
    // Vydání dobrovolnického tokenu ověřuje účet upstream:
    // ID 42 s cizím e-mailem se nevydá.
    const mismatch = await req(f.base, "/v1/admin/agent-tokens", {
      method: "POST", ...admin(f),
      body: { personName: "Testovací Osoba", name: "podvrh", subjectType: "volunteer",
        subjectId: "42", subjectEmail: "jiny@example.cz",
        scopes: ["control:read"], projectIds: [SAM] },
    });
    assert.equal(mismatch.status, 400);
    assert.equal(mismatch.json.error, "volunteer_not_verified");
  } finally { await f.cleanup(); }
});

test("audit: schránka — role jen s opt-inem, příjemce jednoznačný", async () => {
  const f = await fixture();
  try {
    const sofie = await makeToken(f, { role: "hlavni-ai" });
    const vol42 = await makeToken(f, {
      name: "dobrovolnik-42", subjectType: "volunteer",
      subjectId: "42", subjectEmail: "dobro@example.cz",
      scopes: ALL_SCOPES.filter((x) => x !== "licences:read"),
    });
    const vol43 = await makeToken(f, {
      name: "dobrovolnik-43", subjectType: "volunteer",
      subjectId: "43", subjectEmail: "jiny@example.cz",
      scopes: ALL_SCOPES.filter((x) => x !== "licences:read"),
    });
    // Obojí příjemce najednou se odmítne.
    assert.equal((await req(f.base, "/v1/agent/messages", {
      method: "POST", bearer: sofie.agentTokenValue,
      body: { recipientSubjectId: "42", recipientRole: "moderator",
        subject: "X", body: "Y", productId: SAM },
    })).status, 400);
    // Zpráva jinému projektu než Sam se odmítne.
    const all = await makeToken(f, { name: "vse", allProjects: true,
      projectIds: undefined });
    const cross = await req(f.base, "/v1/agent/messages", {
      method: "POST", bearer: all.agentTokenValue,
      body: { recipientSubjectId: "42", subject: "X", body: "Y",
        productId: MAT },
    });
    assert.equal(cross.status, 403);
    // 1.20.38: ne-hlavní AI první zprávu cizímu příjemci
    // nezaloží vůbec, odmítne se ještě před projektem.
    assert.equal(cross.json.rule, "first_message_recipient_forbidden");
    // Zpráva roli moderator: bez opt-inu ji nevidí nikdo.
    const sent = await req(f.base, "/v1/agent/messages", {
      method: "POST", bearer: sofie.agentTokenValue,
      body: { recipientRole: "moderator", subject: "Pro moderátory",
        body: "Interní vzkaz roli.", productId: SAM },
    });
    assert.equal(sent.status, 201, sent.text);
    const id = sent.json.message.id;
    for (const vol of [vol42, vol43]) {
      const inbox = await req(f.base, "/v1/agent/messages",
        { bearer: vol.agentTokenValue });
      // Jen automatické uvítání (1.20.38), zpráva roli ne.
      assert.equal(inbox.json.messages
        .filter((m) => m.kind !== "welcome").length, 0, inbox.text);
    }
    assert.equal((await req(f.base, `/v1/agent/messages/${id}/read`,
      { method: "POST", bearer: vol42.agentTokenValue,
        body: {} })).status, 403);
    // Po opt-inu ji vidí jen opt-in dobrovolník té role.
    assert.equal((await req(f.base, "/v1/admin/agent-message-optins", {
      method: "POST", ...admin(f),
      body: { subjectId: "42", subjectEmail: "dobro@example.cz",
        optedIn: true },
    })).status, 200);
    const inbox42 = await req(f.base, "/v1/agent/messages",
      { bearer: vol42.agentTokenValue });
    assert.equal(inbox42.json.messages.filter((m) => m.kind !== "welcome").length, 1);
    const inbox43 = await req(f.base, "/v1/agent/messages",
      { bearer: vol43.agentTokenValue });
    assert.equal(inbox43.json.messages.filter((m) => m.kind !== "welcome").length, 0);
    // Odpověď se nepřepisuje, uzavření ani přečtení po
    // uzavření se neopakuje.
    assert.equal((await req(f.base, `/v1/agent/messages/${id}/reply`,
      { method: "POST", bearer: vol42.agentTokenValue,
        body: { body: "První odpověď." } })).status, 200);
    assert.equal((await req(f.base, `/v1/agent/messages/${id}/reply`,
      { method: "POST", bearer: vol42.agentTokenValue,
        body: { body: "Přepsaná odpověď." } })).status, 409);
    assert.equal((await req(f.base, `/v1/agent/messages/${id}/close`,
      { method: "POST", bearer: sofie.agentTokenValue,
        body: {} })).status, 200);
    assert.equal((await req(f.base, `/v1/agent/messages/${id}/close`,
      { method: "POST", bearer: sofie.agentTokenValue,
        body: {} })).status, 409);
    assert.equal((await req(f.base, `/v1/agent/messages/${id}/read`,
      { method: "POST", bearer: vol42.agentTokenValue,
        body: {} })).status, 409);
    // Opt-in: neplatný e-mail odmítnout, prázdný e-mail
    // uložený nepřepíše.
    assert.equal((await req(f.base, "/v1/admin/agent-message-optins", {
      method: "POST", ...admin(f),
      body: { subjectId: "42", subjectEmail: "neni-email",
        optedIn: true },
    })).status, 400);
    assert.equal((await req(f.base, "/v1/admin/agent-message-optins", {
      method: "POST", ...admin(f),
      body: { subjectId: "42", optedIn: true },
    })).status, 200);
    const optins = await req(f.base, "/v1/admin/agent-message-optins",
      admin(f));
    assert.equal(optins.json.optins
      .find((o) => o.subjectId === "42").subjectEmail,
      "dobro@example.cz");
  } finally { await f.cleanup(); }
});

test("audit: politika fail-closed, schválení a rate limit neplatných", async () => {
  const f = await fixture({ rateLimits: { agent: 3 } });
  try {
    const created = await makeToken(f);
    // Poškozená/ručně upravená verze politiky zápis nezapne.
    f.app.db.prepare(
      `INSERT INTO agent_policy_versions
         (rules_json, effective_at, created_by, created_at)
       VALUES (?, ?, ?, ?)`)
      .run(JSON.stringify({ writeEnabled: "ano", draftEnabled: 1,
        supportBodies: "true", maxListLimit: 99999,
        messageMaxLength: "x", sensitiveFeaturesReadOnly: false,
        hardDenyDisabled: true }),
        new Date(Date.now() - 1000).toISOString(), "test",
        new Date().toISOString());
    const policy = currentAgentPolicy(f.app.db);
    assert.equal(policy.rules.writeEnabled, false);
    assert.equal(policy.rules.draftEnabled, false);
    assert.equal(policy.rules.supportBodies, false);
    assert.equal(policy.rules.maxListLimit, 100);
    assert.equal(policy.rules.messageMaxLength, 2000);
    assert.equal(policy.rules.sensitiveFeaturesReadOnly, true);
    // Naplánovaná verze po svém datu přebije okamžitou.
    const tomorrow = new Date(Date.now() + 86_400_000);
    f.app.db.prepare(
      `INSERT INTO agent_policy_versions
         (rules_json, effective_at, created_by, created_at)
       VALUES (?, ?, ?, ?)`)
      .run(JSON.stringify({ maxListLimit: 7 }),
        tomorrow.toISOString(), "test", new Date().toISOString());
    f.app.db.prepare(
      `INSERT INTO agent_policy_versions
         (rules_json, effective_at, created_by, created_at)
       VALUES (?, ?, ?, ?)`)
      .run(JSON.stringify({ maxListLimit: 5 }),
        new Date().toISOString(), "test", new Date().toISOString());
    assert.equal(currentAgentPolicy(f.app.db).rules.maxListLimit, 5);
    assert.equal(currentAgentPolicy(f.app.db,
      new Date(Date.now() + 2 * 86_400_000)).rules.maxListLimit, 7);
    // Účinnost v minulosti se odmítne nahlas.
    assert.equal((await req(f.base, "/v1/admin/agent-policy", {
      method: "PUT", ...admin(f),
      body: { confirm: true, maxListLimit: 9,
        effectiveAt: new Date(Date.now() - 86_400_000).toISOString() },
    })).status, 400);
    // Schválení: projekt mimo token a rozsah s tajemstvím ne.
    assert.equal((await req(f.base, "/v1/admin/agent-approvals", {
      method: "POST", ...admin(f),
      body: { confirm: true, tokenId: created.agentToken.id,
        action: "features.toggle", productId: MAT },
    })).status, 403);
    assert.equal((await req(f.base, "/v1/admin/agent-approvals", {
      method: "POST", ...admin(f),
      body: { confirm: true, tokenId: created.agentToken.id,
        action: "features.toggle", productId: SAM,
        range: { apiKey: "test" } },
    })).status, 400);
    // Audit čtení rediguje i hodnotu tvaru tajemství pod
    // nevinným klíčem (testovací falešná hodnota).
    f.app.db.prepare(
      `INSERT INTO audit (action, product_id, detail_json, created_at)
       VALUES (?, ?, ?, ?)`)
      .run("test_akce", SAM,
        JSON.stringify({ note: "syn_agent_testovaci-falesna-hodnota" }),
        new Date().toISOString());
    const audit = await req(f.base, "/v1/agent/audit",
      { bearer: created.agentTokenValue });
    assert.equal(audit.status, 200, audit.text);
    assert.ok(!audit.text.includes("syn_agent_testovaci"));
    // Neplatné tokeny brzdí IP bucket (limit 3/min v testu).
    const statuses = [];
    for (let i = 0; i < 5; i += 1) {
      statuses.push((await req(f.base, "/v1/agent/me",
        { bearer: "syn_agent_neplatny-neplatny-neplatny" })).status);
    }
    assert.deepEqual(statuses.slice(0, 3), [401, 401, 401]);
    assert.equal(statuses[4], 429);
    // UI: nejmenší výchozí scopes a skrytí hodnoty tokenu.
    assert.ok(ADMIN_HTML.includes("Skrýt a vymazat hodnotu"));
    assert.ok(ADMIN_HTML.includes(
      'scope === "control:read" || scope === "help:read"'));
  } finally { await f.cleanup(); }
});
