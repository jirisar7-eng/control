import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { planRetention, isDeletableBackupPath, cleanupRetention, RETENCE_KEEP_NEWEST } from "../scripts/autonomni-nasazeni.mjs";

test("retence ponechá jen nejnovější zálohu", () => {
  assert.equal(RETENCE_KEEP_NEWEST, 1);
  const now = Date.now();
  const items = [1,2,3].map(i => ({ name: "zaloha-autonomni-"+i, path: "/x/zaloha-autonomni-"+i, mtimeMs: now - i*1000, bytes: 10 }));
  const plan = planRetention(items, now);
  assert.equal(plan.keep.length, 1);
  assert.equal(plan.candidates.length, 2);
});

test("pojistka: heslo a cizí cesta se nemažou", () => {
  assert.equal(isDeletableBackupPath("/srv/synthesis-control/zaloha-autonomni-x", "/srv/synthesis-control"), true);
  assert.equal(isDeletableBackupPath("/srv/zaloha-rucni-x", "/srv/synthesis-control"), true);
  assert.equal(isDeletableBackupPath("/srv/synthesis-control/zaloha-tata-admin-heslo-x", "/srv/synthesis-control"), false);
  assert.equal(isDeletableBackupPath("/etc/zaloha-autonomni-x", "/srv/synthesis-control"), false);
});

test("cleanup maže staré zálohy a image mimo aktuální/předchozí", () => {
  const dir = mkdtempSync(join(tmpdir(), "retence-"));
  const compose = join(dir, "synthesis-control");
  mkdirSync(compose);
  for (const [name, age] of [["zaloha-autonomni-nova", 0], ["zaloha-autonomni-stara", 100000], ["zaloha-tata-admin-heslo-x", 200000]]) {
    const p = join(compose, name); mkdirSync(p);
    writeFileSync(join(p, "meta.json"), "{}");
    const t = new Date(Date.now() - age); utimesSync(p, t, t);
  }
  const removed = [];
  const exec = (cmd, args) => {
    if (args[0] === "images") return "1.22.146\n1.22.145\n1.22.100\nrollback-1.22.145\n";
    if (args[0] === "rmi") { removed.push(args[1]); return ""; }
    return "";
  };
  const r = cleanupRetention(compose, { exec, service: "synthesis-control", currentTag: "1.22.146", previousTag: "1.22.145" });
  assert.deepEqual(r.deleted, ["zaloha-autonomni-stara"]);
  assert.equal(existsSync(join(compose, "zaloha-autonomni-nova")), true);
  assert.equal(existsSync(join(compose, "zaloha-tata-admin-heslo-x")), true);
  assert.deepEqual(removed, ["synthesis-control:1.22.100"]);
});
