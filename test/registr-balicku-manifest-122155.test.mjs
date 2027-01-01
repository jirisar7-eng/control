// Audit NEOK 31. 12. 2026: registr balicku nesmi
// vyrabet HOTOVO bez manifestu a artefaktu.
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  createWorkPackage, transitionWorkPackage,
  autoRegisterWorkPackage, scanAutoPackages,
  mergeWorkPackages, evaluateDeployGate,
  listWorkPackages, packageManifestMissing,
} from "../src/pravidla-prace.mjs";
import { buildPackageAiCopy }
  from "../src/balik-nahled.mjs";

const NOW = "2026-12-31T12:00:00.000Z";
const SHA_A = "a".repeat(64);
const SHA_B = "b".repeat(64);
const SHA_C = "c".repeat(64);
const manifest = (over = {}) => ({
  author: "sofie", project: "Synthesis Control",
  task: "registr balicku", targetVersion: "1.22.156",
  artifact: "control-1.22.156.tar.gz", sha256: SHA_B,
  files: [{ path: "src/pravidla-prace.mjs",
    sha256: SHA_A, sizeBytes: 123 }],
  tests: "node --test registr 10/10 PASS",
  evidence: "dukaz testu", gate: "otevrena",
  ...over });

function db() {
  const d = new DatabaseSync(":memory:");
  d.exec(`CREATE TABLE agent_messages (
    id INTEGER PRIMARY KEY, sender_actor TEXT,
    subject TEXT, body TEXT, created_at TEXT)`);
  return d;
}
const msg = (d, id, subject, body) => d.prepare(
  `INSERT INTO agent_messages VALUES (?, 'klara', ?, ?, ?)`)
  .run(id, subject, body, NOW);

test("bez manifestu nikdy HOTOVO, jen PREVZATO s duvodem", () => {
  const d = db();
  const r = createWorkPackage(d,
    { title: "Bez manifestu", project: "Control" },
    "sofie", NOW);
  assert.equal(r.package.state, "PREVZATO");
  assert.ok(r.manifestMissing.includes("manifest"));
  assert.match(r.package.note, /PREVZATO \(ne HOTOVO\)/);
  const shaOnly = createWorkPackage(d, {
    title: "Jen SHA", project: "Control",
    sha256: SHA_C }, "sofie", NOW);
  assert.equal(shaOnly.package.state, "PREVZATO");
  assert.ok(shaOnly.package.manifestMissing.length);
});

test("uplny manifest: PREVZATO -> OVERENO -> OTESTOVANO -> BALIK", () => {
  const d = db();
  const r = createWorkPackage(d, {
    title: "Uplny", project: "Synthesis Control",
    manifest: manifest() }, "sofie", NOW);
  assert.equal(r.package.state, "PREVZATO");
  assert.deepEqual(r.manifestMissing, []);
  assert.equal(r.package.artifact,
    "control-1.22.156.tar.gz");
  const id = r.package.id;
  assert.equal(transitionWorkPackage(d, { id,
    to: "OVERENO", actor: "sofie",
    evidence: "manifest ok", nowIso: NOW })
    .package.state, "OVERENO");
  assert.equal(transitionWorkPackage(d, { id,
    to: "OTESTOVANO", actor: "sofie",
    evidence: "10/10 PASS", nowIso: NOW })
    .package.state, "OTESTOVANO");
  assert.equal(transitionWorkPackage(d, { id,
    to: "BALIK", actor: "sofie", evidence: "balik",
    backup: "zaloha", rollback: "predchozi image",
    nowIso: NOW }).package.state, "BALIK");
});

test("neuplny neprojde OVERENO ani legacy HOTOVO/OTESTOVANO dal", () => {
  const d = db();
  const r = createWorkPackage(d,
    { title: "Neuplny", project: "Control",
      artifact: "x.tar.gz", sha256: SHA_C },
    "sofie", NOW);
  const over = transitionWorkPackage(d, {
    id: r.package.id, to: "OVERENO", actor: "sofie",
    evidence: "zkousim", nowIso: NOW });
  assert.equal(over.error, "manifest_neuplny");
  assert.ok(over.manifestMissing.includes("manifest"));
  // Legacy radky primo v DB (stary registr).
  for (const [state, to] of [["HOTOVO", "OTESTOVANO"],
      ["OTESTOVANO", "BALIK"], ["OTESTOVANO", "BRANA"]]) {
    d.prepare(`UPDATE work_packages SET state = ?
      WHERE id = ?`).run(state, r.package.id);
    const t = transitionWorkPackage(d, {
      id: r.package.id, to, actor: "sofie",
      evidence: "PASS", backup: "z", rollback: "r",
      nowIso: NOW });
    assert.equal(t.error, "manifest_neuplny",
      `${state} -> ${to}`);
  }
  // Oprava: dodat manifest pri prechodu.
  d.prepare(`UPDATE work_packages SET state = 'PREVZATO'
    WHERE id = ?`).run(r.package.id);
  const fixed = transitionWorkPackage(d, {
    id: r.package.id, to: "OVERENO", actor: "sofie",
    evidence: "doplnen manifest",
    manifest: manifest(), nowIso: NOW });
  assert.equal(fixed.package.state, "OVERENO");
  assert.deepEqual(fixed.package.manifestMissing, []);
  assert.equal(fixed.package.artifact,
    "control-1.22.156.tar.gz");
});

test("scan: samotne SHA ani samotny artefakt neregistruje", () => {
  const d = db();
  msg(d, 1, "balicek jen sha", `SHA-256 ${SHA_C} 5/5 PASS`);
  msg(d, 2, "balicek jen artefakt",
    "artefakt control-1.22.156.tar.gz 5/5 PASS");
  const r = scanAutoPackages(d, NOW);
  assert.deepEqual(r.registered, []);
  assert.equal(listWorkPackages(d).length, 0);
});

test("scan: artefakt+SHA bez manifestu jen PREVZATO, s manifestem OTESTOVANO", () => {
  const d = db();
  msg(d, 1, "balicek bez manifestu",
    `control-1.22.156.tar.gz SHA-256 ${SHA_B} 5/5 PASS`);
  let r = scanAutoPackages(d, NOW);
  assert.equal(r.registered.length, 1);
  let pkg = listWorkPackages(d)[0];
  assert.equal(pkg.state, "PREVZATO");
  assert.ok(pkg.manifestMissing.includes("manifest"));

  const d2 = db();
  msg(d2, 1, "balicek s manifestem",
    "control-1.22.156.tar.gz SHA-256 " + SHA_B +
    " 5/5 PASS\n```json\n" +
    JSON.stringify(manifest()) + "\n```");
  r = scanAutoPackages(d2, NOW);
  assert.equal(r.registered.length, 1);
  pkg = listWorkPackages(d2)[0];
  assert.equal(pkg.state, "OTESTOVANO");
  assert.deepEqual(pkg.manifestMissing, []);
});

test("autoRegister: tested povysi jen uplny balicek", () => {
  const d = db();
  const bad = autoRegisterWorkPackage(d, {
    title: "Auto neuplny", project: "Control",
    artifact: "x.tar.gz", sha256: SHA_C,
    tested: true, testEvidence: "5/5 PASS" },
    "hlidac-pravidel", NOW);
  assert.equal(bad.package.state, "PREVZATO");
  const good = autoRegisterWorkPackage(d, {
    title: "Auto uplny", project: "Synthesis Control",
    manifest: manifest(), tested: true,
    testEvidence: "5/5 PASS" }, "hlidac-pravidel", NOW);
  assert.equal(good.package.state, "OTESTOVANO");
});

test("slouceni a deploy brana bez manifestu neprojdou jako hotove", () => {
  const d = db();
  const a = createWorkPackage(d,
    { title: "A", project: "Control" }, "sofie", NOW);
  const b = createWorkPackage(d,
    { title: "B", project: "Control" }, "sofie", NOW);
  const merged = mergeWorkPackages(d,
    { ids: [a.package.id, b.package.id] }, "sofie", NOW);
  assert.equal(merged.package.state, "PREVZATO");

  const legacy = { state: "BALIK",
    artifact: "control-1.22.156.tar.gz", sha256: SHA_B,
    targetVersion: "1.22.156", backup: "z",
    rollback: "r", testEvidence: "5/5 PASS",
    title: "legacy", note: "", items: [] };
  const gate = evaluateDeployGate(legacy,
    { currentVersion: "1.22.154" });
  assert.equal(gate.ok, false);
  assert.ok(gate.closedReasons.includes("manifest_neuplny"));
  const okGate = evaluateDeployGate(
    { ...legacy, manifest: manifest() },
    { currentVersion: "1.22.154" });
  assert.equal(okGate.ok, true, JSON.stringify(okGate));
  assert.deepEqual(packageManifestMissing(
    manifest({ artifact: "x.zip" })), ["artefakt .tar.gz"]);
});

test("kopie pro AI: manifest a seznam souboru nikdy prazdne", () => {
  const empty = buildPackageAiCopy({
    id: "balik-x", title: "Bez manifestu",
    project: "Control", state: "PREVZATO",
    manifest: null, manifestMissing: ["manifest",
      "soubory", "artefakt .tar.gz"],
    artifact: "", sha256: "" }, { entries: null });
  assert.match(empty.text, /manifest=\{/);
  assert.match(empty.text, /"files":\[\]/);
  assert.match(empty.text, /==SEZNAM-SOUBORU 0/);
  assert.match(empty.text, /zadne soubory/);
  assert.match(empty.text, /manifest-neuplny/);
  assert.equal(empty.filesListed, 0);

  const full = buildPackageAiCopy({
    id: "balik-y", title: "Uplny", state: "OTESTOVANO",
    project: "Synthesis Control", author: "sofie",
    artifact: "control-1.22.156.tar.gz", sha256: SHA_B,
    targetVersion: "1.22.156", manifest: manifest(),
    manifestMissing: [] },
    { entries: [{ path: "src/pravidla-prace.mjs",
        sizeBytes: 123, secretLike: false,
        data: Buffer.from("export const x = 1;\n") }],
      available: true, shaVerified: true });
  assert.match(full.text, /==SEZNAM-SOUBORU 1/);
  assert.ok(full.text.includes(
    `src/pravidla-prace.mjs|123|${SHA_A}`));
  const mLine = full.text.split("\n")
    .find((l) => l.startsWith("manifest="));
  const parsed = JSON.parse(mLine.slice("manifest=".length));
  assert.equal(parsed.files[0].path,
    "src/pravidla-prace.mjs");
  assert.equal(full.filesListed, 1);
  assert.deepEqual(full.manifestMissing, []);
});
