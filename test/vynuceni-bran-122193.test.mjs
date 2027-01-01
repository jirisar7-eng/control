import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { validateGateClosure, evaluateDeployPreflight }
  from "../src/vynuceni-bran.mjs";
import { validateToolRuleInput }
  from "../src/tool-approvals.mjs";
import { validateGateInput } from "../src/brany.mjs";
import { transitionMotorTask, expireMotorGates,
  ensureMotorTables } from "../src/motor-rizeni.mjs";
import { evaluatePreflight }
  from "../scripts/nasazeni-preflight.mjs";

const now = Date.parse("2027-01-01T14:00:00Z");
const future = new Date(now + 86400000).toISOString();

test("bránu bez reason-code/expirace zavřít nejde", () => {
  const r = validateGateClosure({ reason: "něco" }, now);
  assert.equal(r.ok, false);
  assert.deepEqual(r.missing, ["reason-code", "expirace"]);
});
test("„čeká na Sofii“ není platný důvod", () => {
  const r = validateGateClosure({ reasonCode: "testy-neprosly",
    reason: "čeká na Sofii", expiresAt: future }, now);
  assert.equal(r.ok, false);
  assert.ok(r.missing.includes("konkretni-duvod"));
});
test("platné zavření brány projde, tajemství jen eskaluje", () => {
  assert.equal(validateGateClosure({ reasonCode: "chybi-zaloha",
    reason: "záloha DB zatím nevznikla", expiresAt: future },
    now).ok, true);
  assert.equal(validateGateClosure({ reasonCode: "tajemstvi",
    reason: "rotace klíče drží Sofie", expiresAt: future },
    now).escalateOnly, true);
});
test("tool-rule ask bez reason-code/expirace selže", () => {
  const r = validateToolRuleInput({ decision: "ask",
    action: "deploy.production", reason: "protože" });
  assert.equal(r.error, "gate_closure_incomplete");
  const ok = validateToolRuleInput({ decision: "ask",
    action: "deploy.production", reason: "nasazení jen s preflightem",
    reasonCode: "health-neprosel", expiresAt: future });
  assert.equal(ok.error, undefined);
});
test("gate request bez reason-code/expirace selže", () => {
  const r = validateGateInput({ kind: "nasazeni", title: "Vlna",
    summary: "shrnutí", evidence: "důkaz", versionLabel: "1",
    rollback: "zpět" });
  assert.equal(r.error, "gate_closure_incomplete");
});
test("preflight: bez přípravy restart zakázán, s přípravou povolen", () => {
  const bad = evaluateDeployPreflight({ sha256: "x" });
  assert.equal(bad.ready, false);
  assert.ok(bad.missing.includes("staging-health"));
  const good = evaluateDeployPreflight({
    sha256: "a".repeat(64), artifact: "balik.tar.gz",
    testEvidence: "PASS", backup: "zaloha", rollback: "img:1",
    stagingHealthOk: true, stagingVersion: "1.22.193",
    targetVersion: "1.22.193", diskDfPercent: 63 });
  assert.equal(good.ready, true);
  const script = evaluatePreflight(
    { sha256: "a".repeat(64), testEvidence: "PASS",
      backup: "b", rollbackImage: "r", newImage: "n",
      version: "1.22.193" },
    { artifactSha256: "b".repeat(64), backupExists: true,
      rollbackImageExists: true, newImageExists: true,
      stagingHealthOk: true, stagingVersion: "1.22.193",
      anotherWaveRunning: false, diskDfPercent: 63 });
  assert.equal(script.ready, false);
  assert.ok(script.fail.includes("balicek-sha256-nesedi"));
});
test("motor: CEKA_BRANA bez kódu selže, po expiraci se otevře", () => {
  const db = new DatabaseSync(":memory:");
  ensureMotorTables(db);
  db.prepare(`INSERT INTO unified_tasks
    (id, title, state, created_at, updated_at)
    VALUES ('t1','Úkol','NOVY',?,?)`)
    .run(new Date(now).toISOString(), new Date(now).toISOString());
  const bad = transitionMotorTask(db, { id: "t1",
    to: "CEKA_BRANA", actor: "sofie", reason: "čeká na Sofii",
    nowIso: new Date(now).toISOString() });
  assert.equal(bad.error, "gate_closure_incomplete");
  const ok = transitionMotorTask(db, { id: "t1",
    to: "CEKA_BRANA", actor: "sofie",
    reason: "záloha DB zatím nevznikla",
    gateReasonCode: "chybi-zaloha", gateExpiresAt: future,
    nowIso: new Date(now).toISOString() });
  assert.equal(ok.ok, true);
  assert.equal(ok.task.gateReasonCode, "chybi-zaloha");
  const exp = expireMotorGates(db,
    new Date(now + 2 * 86400000).toISOString());
  assert.equal(exp.reopened, 1);
  const row = db.prepare(
    "SELECT state FROM unified_tasks WHERE id='t1'").get();
  assert.equal(row.state, "NOVY");
});
