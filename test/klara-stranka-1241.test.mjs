/** Stránka /muse/Klara 1.20.41 (Jiří 22. 12. 2026 21:32–21:33):
 * aktivační příkaz jen pro majitele a Sofii, příjemkyně přes
 * jednorázový odkaz. Testovací hodnoty. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";
import {
  KLARA_ACTIVATION_COMMAND,
} from "../src/muse-klara.mjs";

const PW = "testovaci-heslo-klara-stranka";
const SAM = "BEZPECNE_SE_SAMEM";

test("/muse/Klara: majitel a Sofie ano, ostatní ne, odkaz jednorázový",
  async () => {
    assert.equal(VERSION, "1.20.42");
    const app = createApp({ dbPath: ":memory:" });
    const owner = await createOrResetAdminUser(app.db,
      "majitel@tatovacesta.cz", PW, { scryptParams: { N: 4096 } });
    const limited = await createOrResetAdminUser(app.db,
      "omezeny@tatovacesta.cz", PW, { scryptParams: { N: 4096 } });
    setAdminProjectAccess(app.db, limited.id, "restricted", [SAM],
      "test");
    await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
    const base = `http://127.0.0.1:${app.server.address().port}`;
    const call = async (path, { method = "GET", body, cookie,
      csrf, bearer } = {}) => {
      const res = await fetch(`${base}${path}`, {
        method,
        headers: {
          ...(body !== undefined
            ? { "content-type": "application/json" } : {}),
          ...(cookie ? { cookie } : {}),
          ...(csrf ? { "x-csrf-token": csrf } : {}),
          ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const text = await res.text();
      let json = null;
      try { json = JSON.parse(text); } catch { /* HTML */ }
      return { status: res.status, text, json, headers: res.headers };
    };
    const login = async (email) => {
      const res = await call("/v1/admin/login", { method: "POST",
        body: { email, password: PW } });
      assert.equal(res.status, 200, res.text);
      return { cookie: res.headers.get("set-cookie")?.split(";")[0],
        csrf: res.json.csrfToken };
    };
    try {
      const ownerAuth = await login("majitel@tatovacesta.cz");
      const limitedAuth = await login("omezeny@tatovacesta.cz");

      // Tokeny Sofie (Hlavní AI) a jiného agenta.
      const sofie = await call("/v1/admin/agent-tokens", {
        method: "POST", ...ownerAuth,
        body: { subjectType: "agent", personName: "Sofie",
          role: "hlavni-ai" } });
      assert.equal(sofie.status, 201, sofie.text);
      const sofieToken = sofie.json.agentTokenValue;
      const jiny = await call("/v1/admin/agent-tokens", {
        method: "POST", ...ownerAuth,
        body: { subjectType: "agent", personName: "Jiný Agent",
          role: "druha-kolegyne" } });
      assert.equal(jiny.status, 201, jiny.text);
      const jinyToken = jiny.json.agentTokenValue;

      // Bez přihlášení, omezený admin i jiný agent: odmítnuto,
      // obsah příkazu se neprozradí.
      for (const opts of [{}, { cookie: limitedAuth.cookie },
        { bearer: jinyToken }, { bearer: "neplatny-token" }]) {
        const denied = await call("/muse/Klara", opts);
        assert.equal(denied.status, 403, denied.text);
        assert.ok(!denied.text.includes("Druhá kolegyně: máš"));
        assert.ok(!denied.text.includes("Kopírovat aktivační"));
      }

      // Majitel i Sofie stránku otevřou, obě velikosti cesty.
      for (const [path, opts] of [
        ["/muse/Klara", { cookie: ownerAuth.cookie }],
        ["/muse/klara", { cookie: ownerAuth.cookie }],
        ["/muse/KLARA", { bearer: sofieToken }],
      ]) {
        const ok = await call(path, opts);
        assert.equal(ok.status, 200, ok.text);
        assert.ok(ok.text.includes("Kopírovat aktivační příkaz"));
        assert.ok(ok.text.includes("jsi Klára, druhá kolegyně"));
        assert.ok(ok.text.includes("NO EVIDENCE = NO CLAIM"));
        assert.ok(!ok.text.includes(sofieToken));
        assert.ok(!ok.text.includes(jinyToken));
      }
      assert.ok(!KLARA_ACTIVATION_COMMAND.includes(sofieToken));

      // Generování odkazu: jiný agent ne, majitel bez CSRF ne,
      // Sofie ano, majitel s CSRF ano.
      const genDenied = await call("/muse/Klara/aktivace", {
        method: "POST", bearer: jinyToken, body: { name: "Klára" } });
      assert.equal(genDenied.status, 403);
      const genNoCsrf = await call("/muse/Klara/aktivace", {
        method: "POST", cookie: ownerAuth.cookie,
        body: { name: "Klára" } });
      assert.equal(genNoCsrf.status, 403);
      const gen = await call("/muse/Klara/aktivace", {
        method: "POST", ...ownerAuth, body: { name: "Klára" } });
      assert.equal(gen.status, 201, gen.text);
      const link = new URL(gen.json.url);
      const key = link.searchParams.get("aktivace");
      assert.ok(key && key.length >= 40);
      // V DB jen hash, ne hodnota klíče.
      const row = app.db.prepare(
        "SELECT * FROM muse_klara_activations WHERE id = ?",
      ).get(gen.json.id);
      assert.ok(row && row.token_hash !== key &&
        !JSON.stringify(row).includes(key));

      // Příjemkyně bez přihlášení otevře jen svůj příkaz.
      const opened = await call(
        `/muse/Klara?aktivace=${encodeURIComponent(key)}`);
      assert.equal(opened.status, 200, opened.text);
      assert.ok(opened.text.includes("jsi Klára, druhá kolegyně"));
      assert.ok(!opened.text.includes("Vygenerovat jednorázový"));
      assert.ok(!opened.text.includes(sofieToken));
      // Podruhé už odkaz nefunguje.
      const reused = await call(
        `/muse/Klara?aktivace=${encodeURIComponent(key)}`);
      assert.equal(reused.status, 403);
      // Neplatný klíč odmítnutý.
      const invalid = await call("/muse/Klara?aktivace=neplatny-klic-1234567890");
      assert.equal(invalid.status, 403);

      // Prošlý odkaz odmítnutý.
      const genOld = await call("/muse/Klara/aktivace", {
        method: "POST", bearer: sofieToken, body: { name: "Eva" } });
      assert.equal(genOld.status, 201, genOld.text);
      app.db.prepare(`UPDATE muse_klara_activations
        SET expires_at = ? WHERE id = ?`).run(
        new Date(Date.now() - 1000).toISOString(), genOld.json.id);
      const expiredKey = new URL(genOld.json.url)
        .searchParams.get("aktivace");
      const expired = await call(
        `/muse/Klara?aktivace=${encodeURIComponent(expiredKey)}`);
      assert.equal(expired.status, 403);

      // Odvolaný odkaz odmítnutý; jméno kolegyně v příkazu.
      const genEva = await call("/muse/Klara/aktivace", {
        method: "POST", bearer: sofieToken, body: { name: "Eva" } });
      assert.equal(genEva.status, 201, genEva.text);
      const revoke = await call(
        `/muse/Klara/aktivace/${genEva.json.id}/zrusit`,
        { method: "POST", bearer: sofieToken, body: {} });
      assert.equal(revoke.status, 200, revoke.text);
      const evaKey = new URL(genEva.json.url)
        .searchParams.get("aktivace");
      const revoked = await call(
        `/muse/Klara?aktivace=${encodeURIComponent(evaKey)}`);
      assert.equal(revoked.status, 403);

      // Audit nese vytvoření, použití i odmítnutí, bez klíče.
      const audit = app.db.prepare(
        "SELECT action, detail_json FROM audit WHERE action LIKE 'muse_klara%'",
      ).all();
      const actions = audit.map((a) => a.action);
      for (const expected of ["muse_klara_access",
        "muse_klara_denied", "muse_klara_activation_created",
        "muse_klara_activation_used",
        "muse_klara_activation_revoked"]) {
        assert.ok(actions.includes(expected), expected);
      }
      assert.ok(!JSON.stringify(audit).includes(key));
    } finally {
      await new Promise((r) => app.server.close(r));
    }
  });
