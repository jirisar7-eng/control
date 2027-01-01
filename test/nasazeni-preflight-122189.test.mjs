import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluatePreflight } from "../scripts/nasazeni-preflight.mjs";

const sha = "a".repeat(64);
const manifest = { version: "1.22.189", sha256: sha,
  testEvidence: "PASS", backup: "/zaloha/db.gz",
  rollbackImage: "synthesis-control:1.22.188",
  newImage: "synthesis-control:1.22.189" };
const ok = { artifactSha256: sha, backupExists: true,
  rollbackImageExists: true, newImageExists: true,
  stagingHealthOk: true, stagingVersion: "1.22.189",
  anotherWaveRunning: false, diskDfPercent: 71.6 };

test("celá vlna připravená -> restart smí začít", () => {
  const r = evaluatePreflight(manifest, ok);
  assert.equal(r.ready, true);
  assert.equal(r.restartAllowed, true);
  assert.deepEqual(r.fail, []);
});

test("chybí staging health -> restart zakázán, stará verze běží dál", () => {
  const r = evaluatePreflight(manifest,
    { ...ok, stagingHealthOk: false, stagingVersion: null });
  assert.equal(r.restartAllowed, false);
  assert.ok(r.fail.includes("staging-health-neprosel"));
});

test("špatný SHA, testy, záloha, rollback, souběžná vlna, disk", () => {
  const r = evaluatePreflight(
    { ...manifest, testEvidence: "NOT_VERIFIED" },
    { ...ok, artifactSha256: "b".repeat(64), backupExists: false,
      rollbackImageExists: false, anotherWaveRunning: true,
      diskDfPercent: 90 });
  assert.equal(r.restartAllowed, false);
  for (const f of ["balicek-sha256-nesedi", "testy-nejsou-pass",
    "zaloha-neexistuje", "rollback-obraz-neexistuje",
    "jina-vlna-bezi", "diskova-brana-zavrena"])
    assert.ok(r.fail.includes(f), f);
});
