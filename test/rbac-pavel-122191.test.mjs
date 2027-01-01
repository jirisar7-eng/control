import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { CHAT_TEAM, CHAT_TEAM_AI, CHAT_DESIGNATED,
  CHAT_MUSE_PING_RECIPIENTS, ensureChatTables,
  ensureChatAccessTables, chatAccessFor, canAccessChatRoom,
  parseMentions, chatPersonView } from "../src/chat.mjs";
import { CONTROL_VERSION } from "../src/verze.mjs";

// Jiří 1. 1. 2027 13:03: Pavel reaguje ve společném
// i technickém chatu; blokér 403 chat_not_designated
// (schránka 20514), protože v pevných seznamech chyběl.
test("Pavel je členem obou místností natrvalo", () => {
  assert.equal(CONTROL_VERSION, "1.22.191");
  assert.ok(CHAT_TEAM.includes("Pavel"));
  assert.ok(CHAT_TEAM_AI.includes("Pavel"));
  assert.ok(CHAT_MUSE_PING_RECIPIENTS.includes("Pavel"));
  assert.ok(CHAT_DESIGNATED.some(([email, name, role]) =>
    email === "pavel@tatovacesta.cz" && name === "Pavel" &&
    role === "clen-provoz"));
  const db = new DatabaseSync(":memory:");
  ensureChatTables(db);
  ensureChatAccessTables(db, { force: true });
  const access = chatAccessFor(db, "pavel@tatovacesta.cz");
  assert.equal(access?.person_name, "Pavel");
  assert.equal(access?.role, "clen-provoz");
  assert.equal(Boolean(access?.can_write), true);
  for (const id of ["spolecne", "technicke-zalezitosti"]) {
    const room = db.prepare(
      "SELECT * FROM chat_rooms WHERE id=?").get(id);
    assert.ok(JSON.parse(room.access_people_json)
      .includes("Pavel"), id);
    assert.equal(canAccessChatRoom(db, room, "Pavel"), true, id);
    assert.equal(canAccessChatRoom(db, room, "Cizí"), false, id);
  }
  assert.deepEqual(parseMentions("@Pavle prosím"), ["Pavel"]);
  assert.equal(chatPersonView(db, "Pavel", "ai").roleLabel,
    "druhý programátor");
});
