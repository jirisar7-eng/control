/** Piktos napojený na Synthesis (Control 1.20.37;
 * Jiří 22. 12. 2026 19:11): prepared/hidden, přepínače
 * výchozí false, veřejné API odmítá, CORS origin. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { preparedProject } from "../src/projects-registry.mjs";
import { CHANGELOG } from "../src/help.mjs";

test("registr Piktosu: 5 přepínačů, citlivé označené, vše false", () => {
  assert.equal(VERSION, "1.20.40");
  assert.equal(CHANGELOG[0].version, "1.20.40");
  const p = preparedProject("PIKTOS");
  assert.ok(p);
  assert.deepEqual(p.features.map((f) => [f.key, f.defaultEnabled, f.sensitive]), [
    ["synthesisId", false, true],
    ["syncCustomCards", false, true],
    ["sharedProfiles", false, true],
    ["statistics", false, true],
    ["feedback", false, false],
  ]);
  assert.deepEqual(p.entitlements, []);
});

test("seed: prepared, přepínače false, veřejné 404, CORS piktos", async () => {
  const app = createApp({ dbPath: ":memory:" });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  try {
    const row = app.db.prepare(
      "SELECT status FROM products WHERE product_id='PIKTOS'").get();
    assert.equal(row.status, "prepared");
    const feats = app.db.prepare(
      "SELECT key, enabled, sensitive FROM features WHERE product_id='PIKTOS' ORDER BY key").all();
    assert.equal(feats.length, 5);
    assert.ok(feats.every((f) => f.enabled === 0));
    const res = await fetch(`${base}/v1/products/PIKTOS/features`, {
      headers: { origin: "https://piktos.tatovacesta.cz" } });
    assert.equal(res.status, 404);
    assert.equal(res.headers.get("access-control-allow-origin"),
      "https://piktos.tatovacesta.cz");
    const evil = await fetch(`${base}/v1/products/PIKTOS/features`, {
      headers: { origin: "https://evil.example" } });
    assert.equal(evil.headers.get("access-control-allow-origin"), null);
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});
