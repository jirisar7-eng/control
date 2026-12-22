/** Návod Muse 1.20.30: nové sekce pravidel na /muse/info
 * (za klíčem) a téma nápovědy, obecně pro tým a dobrovolníky. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import {
  MUSE_RULES_SECTIONS, MUSE_RULES_VERSION,
} from "../src/muse-info.mjs";
import { HELP_TOPICS, CHANGELOG } from "../src/help.mjs";

const PW = "testovaci-heslo-navod-muse";

test("návod Muse: sekce pravidel a téma nápovědy", async () => {
  assert.equal(VERSION, "1.20.42");
  assert.equal(MUSE_RULES_VERSION, "2026-12-22.8");
  assert.equal(CHANGELOG[0].version, "1.20.42");
  const guide = MUSE_RULES_SECTIONS.filter(
    (s) => s.id.startsWith("navod-"));
  assert.deepEqual(guide.map((s) => s.id), [
    "navod-stazeni", "navod-jak-funguje", "navod-nastaveni",
    "navod-konektor", "navod-schopnosti", "navod-hranice",
  ]);
  const text = guide.flatMap((s) => [s.title, ...s.items]).join("\n").toLowerCase();
  for (const needle of [
    "https://muse.ai", "google play", "app store",
    "evropské unii", "vlastního agenta", "pojmenuj",
    "paměť", "vlastní počítač", "prohlížeč", "pozadí",
    "schvalovací", "trezor", "whoami", "rbac",
    "vykonat hned", "admin:write", "schvalovacím záznamem",
    "e-mail a kalendář", "dokumenty", "obrázky", "rešerše",
    "připomínky", "nákupy a rezervace", "programování",
    "no evidence = no claim", "zastav",
  ]) assert.match(text, new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), needle);
  assert.doesNotMatch(text, /Jiří|Sofie|Karel|Bára/);

  const topic = HELP_TOPICS.find((t) => t.id === "navod-muse");
  assert.ok(topic, "téma nápovědy navod-muse");
  const helpText = JSON.stringify(topic);
  assert.match(helpText, /muse\.ai/);
  assert.match(helpText, /Google Play/);
  assert.match(helpText, /Vykonat hned/);
  assert.doesNotMatch(helpText, /Jiří|Sofie/);
});

test("návod je na /muse/info jen za klíčem", async () => {
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db, "spravce-navod@tatovacesta.cz",
    PW, { scryptParams: { N: 4096 } });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  try {
    const gate = await fetch(`${base}/muse/info`);
    assert.equal(gate.status, 401);
    assert.doesNotMatch(await gate.text(), /Google Play/);

    const login = await fetch(`${base}/v1/admin/login`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "spravce-navod@tatovacesta.cz", password: PW }),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    const page = await fetch(`${base}/muse/info`, { headers: { cookie } });
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /Návod Muse: kde stáhnout/);
    assert.match(html, /Google Play/);
    assert.match(html, /co zvládne jiného/);
    assert.doesNotMatch(html, /Jiří|Sofie/);
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});
