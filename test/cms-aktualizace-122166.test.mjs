import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { listDeployments, propagateRelease, releaseStatus }
  from "../src/cms-aktualizace.mjs";

test("registr nasazení CMS seed", () => {
  const db = new DatabaseSync(":memory:");
  const d = listDeployments(db);
  assert.deepEqual(d.map((x) => x.id), ["cms", "control", "mail"]);
});

test("vlna všem: záloha, deploy, health, důkaz", async () => {
  const db = new DatabaseSync(":memory:");
  const calls = [];
  const ex = {
    backup: async (dep) => { calls.push(`backup:${dep.id}`); return `zaloha-${dep.id}`; },
    deploy: async (dep) => calls.push(`deploy:${dep.id}`),
    health: async () => ({ ok: true, version: "1.5.0" }),
    rollback: async () => calls.push("rollback"),
  };
  const r = await propagateRelease(db, { version: "1.5.0" }, ex);
  assert.equal(r.release.status, "done");
  assert.equal(r.jobs.length, 3);
  assert.ok(r.jobs.every((j) => j.status === "done" && j.proof.sha256));
  assert.ok(listDeployments(db).every((d) => d.version === "1.5.0"));
  assert.equal(releaseStatus(db, r.release.id).jobs.length, 3);
});

test("selhání health = rollback, ostatní pokračují", async () => {
  const db = new DatabaseSync(":memory:");
  const ex = {
    backup: async () => "z",
    deploy: async () => {},
    health: async (dep) => dep.id === "control"
      ? { ok: false } : { ok: true, version: "1.5.1" },
    rollback: async () => {},
  };
  const r = await propagateRelease(db, { version: "1.5.1" }, ex);
  assert.equal(r.jobs.find((j) => j.deployment === "control").status,
    "rolled_back");
  assert.equal(r.release.status, "partial");
});

test("bez executoru čeká na hostitele", async () => {
  const db = new DatabaseSync(":memory:");
  const r = await propagateRelease(db, { version: "1.5.2" }, null);
  assert.equal(r.release.status, "pending_host");
  assert.equal(r.jobs.length, 3);
});
