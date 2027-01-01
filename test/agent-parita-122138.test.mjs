// Agentní parita 1.22.142 / helper 1.9.24.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createApp, VERSION } from "../src/server.mjs";
import { agentTokenHash } from "../src/agent-tokens.mjs";
import { openApiDocument } from "../src/openapi.mjs";
import { CTRL_UI_ITEMS } from "../src/ctrl-ui-registry.mjs";
import { grantChatAccess } from "../src/chat.mjs";

const NOW = new Date().toISOString();
const FUTURE = "2027-12-25T00:00:00.000Z";
const SOFIE = "syn_agent_sofie122138aaaaaaaaaaaaaaaa";
const KLARA = "syn_agent_klara122138aaaaaaaaaaaaaaaa";
const CIZI = "syn_agent_cizi122138aaaaaaaaaaaaaaaaa";

test("agentní parita 1.22.142", async () => {
  assert.equal(VERSION, "1.22.165");
  const api = openApiDocument(VERSION).paths;
  for (const p of ["/v1/agent/chat/code-test",
    "/v1/chat/code-test", "/v1/agent/gate-decisions",
    "/v1/agent/gate-decisions/{id}",
    "/v1/agent/helper/manifest",
    "/v1/agent/helper/control.py", "/v1/agent/account",
    "/v1/agent/account/verify"])
    assert.ok(api[p], p);
  for (let i = 7030; i <= 7037; i++)
    assert.ok(CTRL_UI_ITEMS.some(
      (x) => x.id === `CTRL-UI-${i}`), i);
  const helper = readFileSync(new URL(
    "../helper/control.py", import.meta.url), "utf8");
  assert.match(helper, /helper-version: 1\.9\.27/);
  for (const c of ["chat-code", "chat-code-test",
    "--reply-to", "gate-decisions", "gate-decide",
    "account-verify", "helper-manifest"])
    assert.ok(helper.includes(c), c);

  const app = createApp({ dbPath: ":memory:",
    cookieSecure: false });
  const tok = app.db.prepare(`INSERT INTO agent_tokens
    (name, subject_type, subject_id, subject_email,
     person_name, token_prefix, token_hash, scopes_json,
     project_scope, project_ids_json, role, expires_at,
     created_at, revoked_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)`);
  const add = (name, person, value, role) => tok.run(
    name, "agent", null, `${name}@tatovacesta.cz`, person, value.slice(0, 16),
    agentTokenHash(value),
    JSON.stringify(["messages:read", "messages:write",
      "control:read", "admin:write"]),
    "all", "[]", role, FUTURE, NOW);
  add("sofie", "Sofie", SOFIE, "hlavni-ai");
  add("klara", "Klára", KLARA, "zastupkyne-sofie");
  add("cizi", "Cizí", CIZI, "dobrovolnik-cteni");
  add("tomas", "Tomáš",
    "syn_agent_tomas122138aaaaaaaaaaaaaaaa",
    "tester-zarizeni");
  grantChatAccess(app.db, { email: "sofie@tatovacesta.cz",
    personName: "Sofie", role: "hlavni-ai", grantedBy: "test" });
  grantChatAccess(app.db, { email: "klara@tatovacesta.cz",
    personName: "Klára", role: "zastupkyne-sofie",
    grantedBy: "test" });
  app.db.prepare(`INSERT INTO unified_tasks
    (id,title,title_norm,project,state,assignee,evidence,
     source,created_at,updated_at,blocked_reason,gate_owner)
    VALUES ('ukol:gate1','Nasazení testu','nasazeni','',
     'CEKA_BRANA','Tomáš','test ok','test',?,?, 'čeká','Sofie')`)
    .run(NOW, NOW);
  app.db.prepare(`INSERT INTO unified_tasks
    (id,title,title_norm,project,state,assignee,evidence,
     source,created_at,updated_at,blocked_reason,gate_owner)
    VALUES ('ukol:gate2','Tajemství a peníze','tajemstvi','',
     'CEKA_BRANA','Tomáš','','test',?,?, 'čeká','Sofie')`)
    .run(NOW, NOW);
  await new Promise((r) =>
    app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (method, path, token, body) => {
    const res = await fetch(base + path, { method,
      headers: { authorization: `Bearer ${token}`,
        "content-type": "application/json",
        "idempotency-key": `test-${Date.now()}-${Math.random()}` },
      body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text,
      headers: res.headers };
  };
  try {
    // chat-code: strukturovaná karta + příloha
    let r = await call("POST",
      "/v1/chat/rooms/technicke-zalezitosti/messages", SOFIE,
      { body: "Ukázka", code: { language: "javascript",
        filename: "a.js", code: "console.log(42)" } });
    assert.equal(r.status, 201, r.text);
    assert.equal(r.json.message.code.language, "javascript");
    assert.equal(r.json.message.codeBlocks[0].code,
      "console.log(42)");
    assert.ok(r.json.message.files.some(
      (f) => f.filename === "a.js"));
    const parentId = r.json.message.id;
    // replyTo ano + neplatné 400
    r = await call("POST",
      "/v1/chat/rooms/technicke-zalezitosti/messages", SOFIE,
      { body: "Odpověď citací", replyTo: parentId });
    assert.equal(r.status, 201, r.text);
    assert.equal(r.json.message.replyTo.id, parentId);
    r = await call("POST",
      "/v1/chat/rooms/technicke-zalezitosti/messages", SOFIE,
      { body: "Špatná citace", replyTo: 999999 });
    assert.equal(r.status, 400);
    assert.equal(r.json.error, "reply_to_not_found");
    // code-test agentně
    r = await call("POST", "/v1/agent/chat/code-test", SOFIE,
      { roomId: "technicke-zalezitosti",
        language: "javascript", code: "console.log(6*7)" });
    assert.equal(r.status, 200, r.text);
    assert.match(r.json.output, /42/);
    r = await call("POST", "/v1/agent/chat/code-test", CIZI,
      { roomId: "technicke-zalezitosti",
        language: "javascript", code: "console.log(1)" });
    assert.equal(r.status, 403);
    // communication both/q/offset
    r = await call("GET",
      "/v1/agent/communication?view=both&q=Ukázka&offset=0&limit=10",
      SOFIE);
    assert.equal(r.status, 200, r.text);
    assert.ok(JSON.stringify(r.json).includes("Ukázka"));
    r = await call("GET",
      "/v1/agent/communication?view=both&offset=1&limit=1",
      SOFIE);
    assert.equal(r.status, 200);
    // profil avatar/persona/fotky
    r = await call("GET", "/v1/agent/users/ai%3Asofie", SOFIE);
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.profile.avatarUrl,
      "/persony/sofie/1.webp");
    assert.equal(r.json.profile.photos.length, 3);
    assert.ok(r.json.profile.persona.povaha);
    // helper manifest + soubor SHA
    r = await call("GET", "/v1/agent/helper/manifest", SOFIE);
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.version, "1.9.27");
    const dl = await call("GET",
      "/v1/agent/helper/control.py", SOFIE);
    assert.equal(dl.status, 200);
    assert.equal(createHash("sha256").update(dl.text)
      .digest("hex"), r.json.sha256);
    // vlastní účet ano, cizí ne
    r = await call("GET", "/v1/agent/account", SOFIE);
    assert.equal(r.json.account.person, "Sofie");
    assert.equal(r.json.canSwitchToOther, false);
    r = await call("POST", "/v1/agent/account/verify", SOFIE,
      { accountId: "klara" });
    assert.equal(r.status, 403);
    r = await call("POST", "/v1/agent/account/verify", SOFIE,
      { accountId: "sofie" });
    assert.equal(r.json.verified, true);
    // gate: Klára citlivé ne, běžné ano; cizí nevidí
    r = await call("GET", "/v1/agent/gate-decisions", KLARA);
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.count, 2);
    r = await call("POST",
      "/v1/agent/gate-decisions/ukol%3Agate2", KLARA,
      { choice: "schvalit" });
    assert.equal(r.status, 403);
    r = await call("POST",
      "/v1/agent/gate-decisions/ukol%3Agate1", KLARA,
      { choice: "schvalit" });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.decision.state, "NOVY");
    assert.ok(r.json.technicalMessageId);
    assert.ok(r.json.mailboxMessageId);
    r = await call("GET",
      "/v1/agent/gate-decisions/ukol%3Agate2", CIZI);
    assert.equal(r.status, 403);
    r = await call("POST",
      "/v1/agent/gate-decisions/ukol%3Agate2", SOFIE,
      { choice: "odlozit", note: "později" });
    assert.equal(r.status, 200, r.text);
  } finally { app.server.close(); }
});
