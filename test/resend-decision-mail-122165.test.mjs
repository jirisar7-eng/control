import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
import { agentTokenHash } from "../src/agent-tokens.mjs";

// Regrese 31. 12. 2026: resend-decision-mail padal do
// větve revoke-licence a odvolával licenci místo jen
// znovu poslat e-mail o rozhodnutí.
const NOW = new Date().toISOString();
const FUT = "2027-12-25T00:00:00.000Z";
const TOK = "syn_agent_sofie122165aaaaaaaaaaaaaaaa";

test("resend-decision-mail nemění stav ani licenci", async () => {
  const app = createApp({ dbPath: ":memory:", cookieSecure: false });
  const insTok = app.db.prepare(`INSERT INTO agent_tokens
    (name,subject_type,subject_id,subject_email,person_name,
     token_prefix,token_hash,scopes_json,project_scope,
     project_ids_json,role,expires_at,created_at,revoked_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)`);
  insTok.run("sofie", "agent", null, "sofie@tatovacesta.cz",
    "Sofie", TOK.slice(0, 16), agentTokenHash(TOK),
    JSON.stringify(["admin:write"]), "all", "[]",
    "hlavni-ai", FUT, NOW);
  // Token dobrovolníka: resend ho nesmí zneplatnit.
  insTok.run("dobrovolnik", "agent", null, "antonin@example.cz",
    "Antonín", "syn_agent_dobro1",
    agentTokenHash("syn_agent_dobrovolnik122165aaaaaaaa"),
    JSON.stringify(["messages:read"]), "all", "[]",
    "dobrovolnik-cteni", FUT, NOW);
  const info = app.db.prepare(`INSERT INTO control_volunteers
    (kind,person_name,email,source,consent_at,status,
     licence_type,licence_id,licence_status,
     licence_projects_json,approved_by,approved_at,
     created_at,updated_at)
    VALUES('volunteer','Antonín','antonin@example.cz','control',
     ?,'approved','volunteer','lic_test_resend','active',
     '[]','agent:sofie',?,?,?)`).run(NOW, NOW, NOW, NOW);
  const id = Number(info.lastInsertRowid);
  const pending = app.db.prepare(`INSERT INTO control_volunteers
    (kind,person_name,email,source,status,created_at,updated_at)
    VALUES('volunteer','Čekající','cekajici@example.cz',
     'control','pending',?,?)`).run(NOW, NOW);
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (path, key) => {
    const res = await fetch(base + path, { method: "POST",
      headers: { authorization: `Bearer ${TOK}`,
        "content-type": "application/json",
        "idempotency-key": key },
      body: "{}" });
    return { status: res.status, json: await res.json() };
  };
  try {
    const r = await call(
      `/v1/agent/admin/volunteer-registrations/${id}` +
      "/resend-decision-mail", "resend-test-122165-1");
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.volunteer.status, "approved");
    assert.equal(r.json.volunteer.licence.status, "active");
    const row = app.db.prepare(
      "SELECT status, licence_status, licence_id " +
      "FROM control_volunteers WHERE id = ?").get(id);
    assert.equal(row.status, "approved");
    assert.equal(row.licence_status, "active");
    assert.equal(row.licence_id, "lic_test_resend");
    const tok = app.db.prepare(
      "SELECT revoked_at FROM agent_tokens " +
      "WHERE subject_email = 'antonin@example.cz'").get();
    assert.equal(tok.revoked_at, null);
    // Bez rozhodnutí: 409 a stav dál pending.
    const p = await call(
      "/v1/agent/admin/volunteer-registrations/" +
      `${Number(pending.lastInsertRowid)}/resend-decision-mail`,
      "resend-test-122165-2");
    assert.equal(p.status, 409, JSON.stringify(p.json));
    const prow = app.db.prepare(
      "SELECT status FROM control_volunteers WHERE id = ?")
      .get(Number(pending.lastInsertRowid));
    assert.equal(prow.status, "pending");
    // Revoke dál funguje jako revoke.
    const v = await call(
      `/v1/agent/admin/volunteer-registrations/${id}` +
      "/revoke-licence", "revoke-test-122165-1");
    assert.equal(v.status, 200, JSON.stringify(v.json));
    assert.equal(v.json.volunteer.status, "revoked");
  } finally { app.server.close(); }
});
