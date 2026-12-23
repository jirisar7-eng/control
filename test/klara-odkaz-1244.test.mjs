/** /muse/Klara 1.20.46: generování jednorázového odkazu
 * v prohlížeči majitele. Regrese Jiřího 22. 12. 2026 22:40:
 * CSP default-src 'none' bez connect-src blokovala fetch a
 * tlačítko tiše selhávalo. Testovací hodnoty. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";

const PW = "testovaci-heslo-klara-odkaz";

test("/muse/Klara: majitel vygeneruje odkaz, CSP pouští fetch",
  async () => {
    assert.equal(VERSION, "1.20.46");
    const app = createApp({ dbPath: ":memory:" });
    await createOrResetAdminUser(app.db, "majitel@tatovacesta.cz",
      PW, { scryptParams: { N: 4096 } });
    await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
    const base = `http://127.0.0.1:${app.server.address().port}`;
    try {
      const login = await fetch(`${base}/v1/admin/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "majitel@tatovacesta.cz", password: PW }) });
      assert.equal(login.status, 200);
      const cookie = login.headers.get("set-cookie")?.split(";")[0];

      const page = await fetch(`${base}/muse/Klara`, {
        headers: { cookie, accept: "text/html" } });
      assert.equal(page.status, 200);
      const csp = page.headers.get("content-security-policy") || "";
      assert.ok(csp.includes("connect-src 'self'"),
        "CSP musí pustit fetch na vlastní origin");
      const html = await page.text();
      assert.ok(html.includes("Vygenerovat jednorázový odkaz"));
      assert.ok(html.includes("Kopírovat odkaz"));
      assert.ok(html.includes("Odkaz se nepovedlo vygenerovat"));
      const csrf = html.match(/"x-csrf-token": "([^"]+)"/)?.[1];
      assert.ok(csrf, "stránka nese CSRF token");

      // Generování majitelem session přesně jako tlačítko.
      const gen = await fetch(`${base}/muse/Klara/aktivace`, {
        method: "POST",
        headers: { cookie, "content-type": "application/json",
          "x-csrf-token": csrf },
        body: JSON.stringify({ name: "Klára" }) });
      assert.equal(gen.status, 201);
      const data = await gen.json();
      assert.ok(data.url.startsWith(
        "https://control.tatovacesta.cz/muse/Klara?aktivace="));
      const key = new URL(data.url).searchParams.get("aktivace");

      // Odkaz jednorázový: první otevření ano, druhé ne.
      const open = await fetch(
        `${base}/muse/Klara?aktivace=${encodeURIComponent(key)}`);
      assert.equal(open.status, 200);
      const again = await fetch(
        `${base}/muse/Klara?aktivace=${encodeURIComponent(key)}`);
      assert.equal(again.status, 403);

      // Bez přihlášení generování odmítnuté.
      const denied = await fetch(`${base}/muse/Klara/aktivace`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Eva" }) });
      assert.equal(denied.status, 403);
    } finally {
      await new Promise((r) => app.server.close(r));
    }
  });
