// Povinné potvrzení pravidel AI 1.22.147: připravené
// k aktivaci po revizi Jiřího, vynucení výchozí vypnuté.
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { agentTokenHash } from "../src/agent-tokens.mjs";
import { openApiDocument } from "../src/openapi.mjs";
import { CTRL_UI_ITEMS } from "../src/ctrl-ui-registry.mjs";
import { CHANGELOG } from "../src/help.mjs";
import {
  allowedBeforeRuleAck, listRuleAcks,
  setRuleAckEnforcement, submitRuleProposalToOwner,
} from "../src/pravidla-potvrzeni.mjs";

const NOW = new Date().toISOString();
const FUTURE = "2027-12-25T00:00:00.000Z";
const SOFIE = "syn_agent_sofie122147aaaaaaaaaaaaaaaa";
const TOMAS = "syn_agent_tomas122147aaaaaaaaaaaaaaaa";
const KAREL = "syn_agent_karel122147aaaaaaaaaaaaaaaa";

test("potvrzení pravidel: připravené, obejití, lhůta, revokace", async () => {
  assert.equal(VERSION, "1.22.165");
  assert.equal(CHANGELOG[0].version, "1.22.165");
  const api = openApiDocument(VERSION).paths;
  assert.ok(api["/v1/agent/pravidla-potvrzeni"]?.get);
  assert.ok(api["/v1/agent/pravidla-potvrzeni"]?.post);
  assert.ok(api["/v1/agent/pravidla-potvrzeni/seznam"]?.get);
  assert.ok(api["/v1/admin/pravidla/potvrzeni"]?.get);
  assert.ok(api["/v1/admin/pravidla/potvrzeni/vynuceni"]?.post);
  for (let i = 7051; i <= 7053; i++) {
    assert.ok(CTRL_UI_ITEMS.some(
      (x) => x.id === `CTRL-UI-${i}`), i);
  }
  assert.equal(allowedBeforeRuleAck(
    "GET", "/v1/agent/me"), true);
  assert.equal(allowedBeforeRuleAck(
    "GET", "/v1/agent/pravidla-muse"), true);
  assert.equal(allowedBeforeRuleAck(
    "POST", "/v1/agent/pravidla-potvrzeni"), true);
  assert.equal(allowedBeforeRuleAck(
    "GET", "/v1/agent/projects"), false);
  assert.equal(allowedBeforeRuleAck(
    "POST", "/v1/agent/messages"), false);

  const app = createApp({ dbPath: ":memory:",
    cookieSecure: false });
  const tok = app.db.prepare(`INSERT INTO agent_tokens
    (name, subject_type, subject_id, subject_email,
     person_name, token_prefix, token_hash, scopes_json,
     project_scope, project_ids_json, role, expires_at,
     created_at, revoked_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)`);
  const add = (name, person, value, role) => tok.run(
    name, "agent", null, `${name}@tatovacesta.cz`,
    person, value.slice(0, 16), agentTokenHash(value),
    JSON.stringify(["messages:read", "messages:write",
      "control:read", "admin:write"]),
    "all", "[]", role, FUTURE, NOW);
  add("sofie", "Sofie", SOFIE, "hlavni-ai");
  add("tomas", "Tomáš", TOMAS, "tester-zarizeni");
  add("karel", "Karel", KAREL, "externi-ai");
  await new Promise((r) =>
    app.server.listen(0, "127.0.0.1", r));
  const base =
    `http://127.0.0.1:${app.server.address().port}`;
  let seq = 0;
  const call = async (method, path, token, body,
      headers = {}) => {
    const res = await fetch(base + path, { method,
      headers: { authorization: `Bearer ${token}`,
        "content-type": "application/json",
        "idempotency-key":
          `ack147-${++seq}-${Date.now()}`, ...headers },
      body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text };
  };
  try {
    // Výchozí: připravené, vynucení vypnuté, tým není
    // zamknutý ani bez potvrzení.
    let r = await call("GET",
      "/v1/agent/pravidla-potvrzeni", SOFIE);
    assert.equal(r.status, 200, r.text);
    assert.equal(
      r.json.acknowledgement.enforcementEnabled, false);
    assert.equal(r.json.acknowledgement.state,
      "prepared_waiting_owner_review");
    assert.equal(r.json.acknowledgement.valid, false);
    r = await call("GET", "/v1/agent/projects", TOMAS);
    assert.equal(r.status, 200, r.text);

    // Zapnout vynucení v testu: bez potvrzení tvrdý
    // stop i pro Sofii, jen identita + pravidla.
    setRuleAckEnforcement(app.db, true, "test", NOW);
    r = await call("GET", "/v1/agent/projects", SOFIE);
    assert.equal(r.status, 403, r.text);
    assert.equal(r.json.error,
      "rules_acknowledgement_required");
    r = await call("GET", "/v1/agent/me", SOFIE);
    assert.equal(r.status, 200, r.text);
    r = await call("GET", "/v1/agent/pravidla-muse",
      SOFIE);
    assert.equal(r.status, 200, r.text);

    // Obejití špatnou verzí/otiskem neprojde.
    r = await call("GET",
      "/v1/agent/pravidla-potvrzeni", SOFIE);
    const ack = r.json.acknowledgement;
    r = await call("POST",
      "/v1/agent/pravidla-potvrzeni", SOFIE, {
        confirm: true, rulesVersion: ack.rulesVersion,
        rulesHash: "0".repeat(64) });
    assert.equal(r.status, 409, r.text);
    r = await call("POST",
      "/v1/agent/pravidla-potvrzeni", SOFIE, {
        confirm: true, rulesVersion: ack.rulesVersion,
        rulesHash: ack.rulesHash });
    assert.equal(r.status, 201, r.text);
    assert.equal(r.json.acknowledgement.valid, true);
    r = await call("GET", "/v1/agent/projects", SOFIE);
    assert.equal(r.status, 200, r.text);

    // Nové připojení = nové potvrzení.
    r = await call("GET", "/v1/agent/projects", SOFIE,
      null, { "x-synthesis-connection-id": "nove-1" });
    assert.equal(r.status, 403, r.text);
    r = await call("GET",
      "/v1/agent/pravidla-potvrzeni", SOFIE, null,
      { "x-synthesis-connection-id": "nove-1" });
    const ack2 = r.json.acknowledgement;
    assert.equal(ack2.reason, "new_connection");
    r = await call("POST",
      "/v1/agent/pravidla-potvrzeni", SOFIE, {
        confirm: true, rulesVersion: ack2.rulesVersion,
        rulesHash: ack2.rulesHash,
        connectionId: "nove-1" });
    assert.equal(r.status, 201, r.text);

    // Ostatní AI: publikum oai, seznam jen Sofie/Klára.
    r = await call("GET",
      "/v1/agent/pravidla-potvrzeni", KAREL);
    assert.equal(r.json.acknowledgement.audience, "oai");
    r = await call("GET",
      "/v1/agent/pravidla-potvrzeni/seznam", TOMAS);
    assert.equal(r.status, 403, r.text);
    r = await call("GET",
      "/v1/agent/pravidla-potvrzeni/seznam", SOFIE);
    assert.equal(r.status, 200, r.text);
    assert.ok(r.json.acknowledgements.length >= 2);
    assert.equal(
      r.json.acknowledgements[0].agentName, "sofie");

    // Změna verze: stará potvrzení platí v lhůtě
    // 1 hodiny, po lhůtě ne.
    app.db.prepare(`UPDATE work_rules_meta
      SET rules_version = '2099-01-01.1' WHERE id = 1`)
      .run();
    r = await call("GET",
      "/v1/agent/pravidla-potvrzeni", SOFIE);
    assert.equal(r.json.acknowledgement.valid, true);
    assert.equal(r.json.acknowledgement.reason,
      "grace_period");
    app.db.prepare(`UPDATE agent_rule_ack_meta
      SET grace_until = '2000-01-01T00:00:00.000Z'
      WHERE id = 1`).run();
    r = await call("GET", "/v1/agent/projects", SOFIE);
    assert.equal(r.status, 403, r.text);

    // Revokace tokenu: potvrzení přístup nevrátí.
    app.db.prepare(`UPDATE agent_tokens
      SET revoked_at = ? WHERE name = 'sofie'`).run(NOW);
    r = await call("GET",
      "/v1/agent/pravidla-potvrzeni", SOFIE);
    assert.equal(r.status, 401, r.text);
    assert.equal(listRuleAcks(app.db).enforcementEnabled,
      true);
  } finally { app.server.close(); }
});
