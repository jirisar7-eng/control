/** Schránka kolegů viditelně 1.20.46 (Jiří 23. 12. 2026
 * 08:54): vlastní záložka s přímým odkazem #lide/schranka,
 * tlačítko v navigaci i spodním menu, celé tělo zprávy po
 * ťuknutí; bez přihlášení odmítnutí. Testovací hodnoty. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { MAIN_MENU, resolveHash, bottomNavItems }
  from "../src/rozvrzeni.mjs";

const PW = "testovaci-heslo-schranka-1246";

test("schránka: záložka, přímý odkaz a tlačítka v navigaci", () => {
  assert.equal(VERSION, "1.20.46");
  const lide = MAIN_MENU.find((s) => s.id === "lide");
  const tab = lide.tabs.find((t) => t.id === "schranka");
  assert.ok(tab, "záložka schranka existuje");
  assert.equal(tab.label, "Schránka kolegů");
  assert.equal(tab.perm, "unrestricted");
  assert.deepEqual(resolveHash("#lide/schranka"),
    { section: "lide", tab: "schranka" });
  assert.deepEqual(resolveHash("#schranka"),
    { section: "lide", tab: "schranka" });
  assert.ok(bottomNavItems({}).some((i) => i.id === "schranka"));
  assert.ok(ADMIN_HTML.includes('id="mailboxNavBtn"'));
  assert.ok(ADMIN_HTML.includes("✉ Schránka kolegů"));
  assert.ok(ADMIN_HTML.includes('data-bottom="schranka"'));
  assert.ok(ADMIN_HTML.includes('"lide/schranka": ["agentTokensBox"]'));
  assert.ok(ADMIN_HTML.includes('showAgentStep("schranka")'));
  assert.ok(ADMIN_HTML.includes("Celé tělo zprávy"));
  assert.ok(ADMIN_HTML.includes("mailbox-body"));
  assert.ok(ADMIN_HTML.includes("zodpovězená"));
});

test("schránka: majitel vidí celé tělo, anonym odmítnutý",
  async () => {
    const app = createApp({ dbPath: ":memory:" });
    await createOrResetAdminUser(app.db, "majitel@tatovacesta.cz",
      PW, { scryptParams: { N: 4096 } });
    const now = new Date().toISOString();
    const exp = new Date(Date.now() + 86400000).toISOString();
    app.db.prepare(
      `INSERT INTO agent_messages
       (sender_actor, recipient_role, subject, body, status,
        expires_at, created_at, kind)
       VALUES (?, ?, ?, ?, 'new', ?, ?, 'message')`,
    ).run("sofie", "druha-kolegyne", "ZADÁNÍ: test schránky",
      "Celé tělo testovací zprávy pro majitele.", exp, now);
    await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
    const base = `http://127.0.0.1:${app.server.address().port}`;
    try {
      const anon = await fetch(`${base}/v1/admin/agent-messages`);
      assert.ok([401, 403].includes(anon.status),
        "anonym schránku nedostane");
      const login = await fetch(`${base}/v1/admin/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "majitel@tatovacesta.cz", password: PW }) });
      assert.equal(login.status, 200);
      const cookie = login.headers.get("set-cookie")?.split(";")[0];
      const list = await fetch(`${base}/v1/admin/agent-messages`,
        { headers: { cookie } });
      assert.equal(list.status, 200);
      const data = await list.json();
      assert.equal(data.messages.length, 1);
      assert.equal(data.messages[0].subject, "ZADÁNÍ: test schránky");
      assert.equal(data.messages[0].body,
        "Celé tělo testovací zprávy pro majitele.");
      assert.equal(data.messages[0].status, "new");
    } finally {
      app.server.close();
    }
  });
