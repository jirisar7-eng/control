import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { CHAT_TEAM, CHAT_TEAM_AI, ensureChatTables, canAccessChatRoom, parseMentions, chatPersonView } from "../src/chat.mjs";
import { CONTROL_VERSION } from "../src/verze.mjs";

test("Lenka je členkou obou místností natrvalo", () => {
  assert.equal(CONTROL_VERSION, "1.22.165");
  assert.ok(CHAT_TEAM.includes("Lenka"));
  assert.ok(CHAT_TEAM_AI.includes("Lenka"));
  const db = new DatabaseSync(":memory:");
  ensureChatTables(db);
  for (const id of ["spolecne", "technicke-zalezitosti"]) {
    const room = db.prepare("SELECT * FROM chat_rooms WHERE id=?").get(id);
    assert.ok(JSON.parse(room.access_people_json).includes("Lenka"), id);
    assert.equal(canAccessChatRoom(db, room, "Lenka"), true, id);
    assert.equal(canAccessChatRoom(db, room, "Cizí"), false, id);
  }
  assert.deepEqual(parseMentions("@Lenko prosím"), ["Lenka"]);
  assert.equal(chatPersonView(db, "Lenka", "ai").roleLabel, "hlavní programátorka");
});
