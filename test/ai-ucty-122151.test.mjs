import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createAiAccount, resetSidPassword,
  aiAccountStatus } from "../src/ai-ucty.mjs";
import { verifyPassword } from "../src/auth.mjs";
process.env.CONTROL_SECRET_HANDOFF_KEY =
  "test-secret-handoff-key-0123456789abcdef";
test("AI ucet jednim krokem + reset, hodnoty jen trezor", async () => {
  const db = new DatabaseSync(":memory:");
  const now = new Date().toISOString();
  const created = await createAiAccount(db, {
    personName: "Test AI", role: "tester-zarizeni",
    actor: "sofie", now, mailSecret: "x".repeat(40),
    mailcowSync: async () => true,
    samProductId: "BEZPECNE_SE_SAMEM" });
  assert.equal(created.ok, true);
  assert.equal(created.email, "test-ai@tatovacesta.cz");
  assert.equal(created.vault.length, 3);
  assert.equal(JSON.stringify(created).includes("syn_agent_"), false);
  const admin = db.prepare(
    "SELECT * FROM admin_users WHERE email=?").get(created.email);
  const sid = db.prepare(
    "SELECT * FROM synthesis_accounts WHERE email=?").get(created.email);
  assert.equal(admin.password_hash, sid.password_hash);
  assert.ok(db.prepare("SELECT * FROM agent_tokens WHERE id=?")
    .get(created.agentTokenId));
  assert.ok(db.prepare("SELECT * FROM agent_mailboxes WHERE token_id=?")
    .get(created.agentTokenId));
  const reset = await resetSidPassword(db, {
    email: created.email, personName: "Test AI",
    actor: "sofie", now: new Date().toISOString(),
    mailSecret: "x".repeat(40),
    mailcowSync: async () => true });
  assert.equal(reset.ok, true);
  assert.equal(reset.vault.length, 2);
  const admin2 = db.prepare(
    "SELECT * FROM admin_users WHERE email=?").get(created.email);
  assert.notEqual(admin2.password_hash, admin.password_hash);
  assert.equal(aiAccountStatus(db).length, 1);
  const missing = await resetSidPassword(db, {
    email: "nikdo@tatovacesta.cz", actor: "sofie", now });
  assert.equal(missing.error, "account_not_found");
});
