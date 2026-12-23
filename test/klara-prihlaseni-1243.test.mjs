/** /muse/Klara 1.20.46: odmítnutí v prohlížeči jako HTML
 * s přihlášením a návratem; API dál JSON. Testovací hodnoty. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";

const PW = "testovaci-heslo-klara-prihlaseni";

test("/muse/Klara: majitel session ano, odmítnutí HTML/JSON",
  async () => {
    assert.equal(VERSION, "1.20.46");
    const app = createApp({ dbPath: ":memory:" });
    await createOrResetAdminUser(app.db, "majitel@tatovacesta.cz",
      PW, { scryptParams: { N: 4096 } });
    await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
    const base = `http://127.0.0.1:${app.server.address().port}`;
    try {
      // Prohlížeč bez session: hezké HTML, odkaz na přihlášení
      // s návratem, žádný obsah příkazu.
      const denied = await fetch(`${base}/muse/Klara`, {
        headers: { accept: "text/html" } });
      const deniedText = await denied.text();
      assert.equal(denied.status, 403);
      assert.ok(denied.headers.get("content-type")
        .includes("text/html"));
      assert.ok(deniedText.includes("jen pro majitele a Sofii"));
      assert.ok(deniedText.includes(
        'href="/admin?next=/muse/Klara"'));
      assert.ok(!deniedText.includes("Kopírovat aktivační"));

      // API klient bez Accept html: dál JSON.
      const deniedJson = await fetch(`${base}/muse/Klara`);
      assert.equal(deniedJson.status, 403);
      const json = await deniedJson.json();
      assert.equal(json.error, "forbidden");

      // Majitel běžnou session stránku otevře.
      const login = await fetch(`${base}/v1/admin/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "majitel@tatovacesta.cz", password: PW }) });
      assert.equal(login.status, 200);
      const cookie = login.headers.get("set-cookie")?.split(";")[0];
      const ok = await fetch(`${base}/muse/Klara`, {
        headers: { cookie, accept: "text/html" } });
      assert.equal(ok.status, 200);
      assert.ok((await ok.text())
        .includes("Kopírovat aktivační příkaz"));

      // Admin UI umí návrat přes ?next=.
      const admin = await fetch(`${base}/admin?next=/muse/Klara`);
      const adminText = await admin.text();
      assert.equal(admin.status, 200);
      assert.ok(adminText.includes("nextParam"));
    } finally {
      await new Promise((r) => app.server.close(r));
    }
  });
