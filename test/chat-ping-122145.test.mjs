// Ping přes síť Muse 1.22.145 (Jiří 30. 12. 2026):
// Jiřího zpráva do spolecne/technicke-zalezitosti
// automaticky pingne Kláru, Tomáše a Nelu přes síť
// Muse/notifikace, RBAC, bez spamu (coalesce 120 s).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createApp, VERSION } from "../src/server.mjs";
import { agentTokenHash } from "../src/agent-tokens.mjs";
import { openApiDocument } from "../src/openapi.mjs";
import { CTRL_UI_ITEMS } from "../src/ctrl-ui-registry.mjs";
import { CHANGELOG } from "../src/help.mjs";
import { postChatMessage } from "../src/chat.mjs";

const NOW = new Date().toISOString();
const FUTURE = "2027-12-25T00:00:00.000Z";
const TOKENS = {
  sofie: ["Sofie", "hlavni-ai",
    "syn_agent_sofie122145aaaaaaaaaaaaaaaa"],
  klara: ["Klára", "zastupkyne-sofie",
    "syn_agent_klara122145aaaaaaaaaaaaaaaa"],
  tomas: ["Tomáš", "tester-zarizeni",
    "syn_agent_tomas122145aaaaaaaaaaaaaaaa"],
  nela: ["Nela", "clen-provoz",
    "syn_agent_nela122145aaaaaaaaaaaaaaaaa"],
};

test("chat ping: Jiří spolecne vytvoří 3, coalesce, " +
    "ne-Jiří a jiná místnost nic, RBAC a sent", async () => {
  assert.equal(VERSION, "1.22.165");
  assert.equal(CHANGELOG[0].version, "1.22.165");
  assert.equal(CHANGELOG[1].version, "1.22.158");
  const pkg = JSON.parse(readFileSync(new URL(
    "../package.json", import.meta.url), "utf8"));
  assert.equal(pkg.version, "1.22.165");
  assert.ok(pkg.scripts.test.includes(
    "test/chat-ping-122145.test.mjs"));
  const api = openApiDocument(VERSION).paths;
  assert.ok(api["/v1/agent/chat-pings"]?.get);
  assert.ok(api["/v1/agent/chat-pings/{id}/sent"]?.post);
  assert.ok(CTRL_UI_ITEMS.some(
    (x) => x.id === "CTRL-UI-7050"));
  const helper = readFileSync(new URL(
    "../helper/control.py", import.meta.url), "utf8");
  assert.match(helper, /helper-version: 1\.9\.27/);
  for (const c of ["chat-pings", "chat-ping-sent",
    "/v1/agent/chat-pings/{ping_id}/sent"])
    assert.ok(helper.includes(c), c);

  const app = createApp({ dbPath: ":memory:",
    cookieSecure: false });
  const tok = app.db.prepare(`INSERT INTO agent_tokens
    (name, subject_type, subject_id, subject_email,
     person_name, token_prefix, token_hash, scopes_json,
     project_scope, project_ids_json, role, expires_at,
     created_at, revoked_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)`);
  for (const [name, [person, role, value]] of
      Object.entries(TOKENS)) {
    tok.run(name, "agent", null,
      `${name}@tatovacesta.cz`, person, value.slice(0, 16),
      agentTokenHash(value),
      JSON.stringify(["messages:read", "messages:write"]),
      "all", "[]", role, FUTURE, NOW);
  }
  const pings = () => app.db.prepare(
    "SELECT * FROM chat_muse_pings ORDER BY id").all();
  const museNotifs = () => app.db.prepare(
    `SELECT * FROM chat_notifications
      WHERE kind = 'muse-ping' ORDER BY id`).all();
  const t0 = "2026-12-30T19:50:00.000Z";
  const t1 = "2026-12-30T19:50:30.000Z";

  // Jiří do spolecne: přesně 3 pingy Klára/Tomáš/Nela.
  const first = postChatMessage(app.db, {
    roomId: "spolecne", author: "Jiří",
    authorKind: "clovek",
    body: "Ahoj všichni, první zpráva ping testu.",
    now: t0 });
  assert.ok(first.message?.id, JSON.stringify(first));
  let rows = pings();
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map((r) => r.recipient),
    ["Klára", "Tomáš", "Nela"]);
  for (const r of rows) {
    assert.equal(r.room_id, "spolecne");
    assert.equal(r.first_message_id, first.message.id);
    assert.equal(r.last_message_id, first.message.id);
    assert.equal(r.count, 1);
    assert.equal(r.state, "pending");
    assert.equal(r.created_at, t0);
    assert.equal(r.updated_at, t0);
    assert.equal(r.sent_at, null);
  }
  assert.equal(museNotifs().length, 3);
  assert.deepEqual(museNotifs().map((n) => n.recipient),
    ["Klára", "Tomáš", "Nela"]);

  // Druhá Jiřího zpráva do 120 s: coalesce count=2,
  // žádný nový řádek ani nové muse-ping oznámení.
  const second = postChatMessage(app.db, {
    roomId: "spolecne", author: "Jiří",
    authorKind: "clovek",
    body: "Druhá zpráva hned po první, bez spamu.",
    now: t1 });
  assert.ok(second.message?.id);
  rows = pings();
  assert.equal(rows.length, 3);
  for (const r of rows) {
    assert.equal(r.count, 2);
    assert.equal(r.first_message_id, first.message.id);
    assert.equal(r.last_message_id, second.message.id);
    assert.equal(r.updated_at, t1);
    assert.equal(r.state, "pending");
  }
  assert.equal(museNotifs().length, 3);

  // Ne-Jiří (Sofie) do spolecne: žádný ping navíc.
  const sofieMsg = postChatMessage(app.db, {
    roomId: "spolecne", author: "Sofie", authorKind: "ai",
    body: "Odpověď Sofie ping nezakládá.",
    now: "2026-12-30T19:51:00.000Z" });
  assert.ok(sofieMsg.message?.id);
  assert.equal(pings().length, 3);
  assert.equal(museNotifs().length, 3);

  // Jiří do jiné místnosti: žádný ping navíc.
  const other = postChatMessage(app.db, {
    roomId: "pracovni-tym", author: "Jiří",
    authorKind: "clovek",
    body: "Jiří v jiné místnosti ping nezakládá.",
    now: "2026-12-30T19:52:00.000Z" });
  assert.ok(other.message?.id, JSON.stringify(other));
  assert.equal(pings().length, 3);
  assert.equal(museNotifs().length, 3);

  // Jiří do technicke-zalezitosti: další 3 pingy
  // (jiná místnost se neslévá se spolecne).
  const tech = postChatMessage(app.db, {
    roomId: "technicke-zalezitosti", author: "Jiří",
    authorKind: "clovek",
    body: "Technická zpráva Jiřího pro tým.",
    now: "2026-12-30T19:53:00.000Z" });
  assert.ok(tech.message?.id);
  rows = pings();
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.slice(3).map((r) => r.recipient),
    ["Klára", "Tomáš", "Nela"]);
  assert.ok(rows.slice(3).every(
    (r) => r.room_id === "technicke-zalezitosti" &&
      r.count === 1 && r.state === "pending"));
  assert.equal(museNotifs().length, 6);

  await new Promise((r) =>
    app.server.listen(0, "127.0.0.1", r));
  const base =
    `http://127.0.0.1:${app.server.address().port}`;
  const call = async (who, path, method = "GET") => {
    const res = await fetch(base + path, { method,
      headers: { authorization:
        `Bearer ${TOKENS[who][2]}`,
        "content-type": "application/json" },
      body: method === "POST" ? "{}" : undefined });
    return { status: res.status, json: await res.json() };
  };
  try {
    // RBAC čtení: Sofie vše, Klára jen vlastní,
    // cizí recipient pro Kláru/Tomáše 403.
    let r = await call("sofie",
      "/v1/agent/chat-pings?state=pending");
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.count, 6);
    assert.equal(r.json.me, "Sofie");
    r = await call("sofie",
      "/v1/agent/chat-pings?recipient=" +
      encodeURIComponent("Klára") + "&state=pending");
    assert.equal(r.status, 200);
    assert.equal(r.json.count, 2);
    assert.ok(r.json.pings.every(
      (p) => p.recipient === "Klára"));
    r = await call("klara", "/v1/agent/chat-pings");
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.count, 2);
    assert.ok(r.json.pings.every(
      (p) => p.recipient === "Klára" &&
        p.state === "pending"));
    assert.equal(r.json.pings[0].count, 2);
    r = await call("klara",
      "/v1/agent/chat-pings?recipient=" +
      encodeURIComponent("Tomáš"));
    assert.equal(r.status, 403);
    assert.equal(r.json.error, "chat_ping_forbidden");
    r = await call("tomas",
      "/v1/agent/chat-pings?recipient=" +
      encodeURIComponent("Nela") + "&state=pending");
    assert.equal(r.status, 403);

    // Sent přechod: Klára cizí ping neoznačí (403),
    // vlastní ano; Sofie označí Tomášův; opakování
    // idempotentní bez změny sent_at.
    const klaraPing = pings().find(
      (p) => p.recipient === "Klára" &&
        p.room_id === "spolecne");
    const tomasPing = pings().find(
      (p) => p.recipient === "Tomáš" &&
        p.room_id === "spolecne");
    r = await call("klara",
      `/v1/agent/chat-pings/${tomasPing.id}/sent`, "POST");
    assert.equal(r.status, 403);
    assert.equal(pings().find(
      (p) => p.id === tomasPing.id).state, "pending");
    r = await call("klara",
      `/v1/agent/chat-pings/${klaraPing.id}/sent`, "POST");
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.ping.state, "sent");
    assert.ok(r.json.ping.sentAt);
    assert.equal(r.json.alreadySent, false);
    const sentAt = r.json.ping.sentAt;
    r = await call("klara",
      `/v1/agent/chat-pings/${klaraPing.id}/sent`, "POST");
    assert.equal(r.status, 200);
    assert.equal(r.json.alreadySent, true);
    assert.equal(r.json.ping.sentAt, sentAt);
    r = await call("sofie",
      `/v1/agent/chat-pings/${tomasPing.id}/sent`, "POST");
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.ping.state, "sent");
    assert.ok(r.json.ping.sentAt);

    // Po sent už pending seznam Sofie ty dva nemá,
    // state=sent je ukáže.
    r = await call("sofie",
      "/v1/agent/chat-pings?state=pending");
    assert.equal(r.json.count, 4);
    r = await call("sofie",
      "/v1/agent/chat-pings?state=sent");
    assert.equal(r.json.count, 2);
    r = await call("sofie",
      "/v1/agent/chat-pings/999999/sent", "POST");
    assert.equal(r.status, 404);
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});
