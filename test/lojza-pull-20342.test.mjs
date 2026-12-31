import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import {
  filterPullQueue, isPullReminder, pullEligibility,
} from "../src/lojza-pull.mjs";

const opts = {
  callerAliases: ["Klára", "klara",
    "agent:druha-kolegyne-vsechny-projekty-muse"],
  callerRole: "zastupkyne-sofie",
  nowMs: Date.parse("2026-12-31T20:00:00Z"),
};
const base = { source: "schranka", state: "precteno",
  priority: "normal", createdAt: "2026-12-31T10:00:00Z",
  waitingOn: "prevzeti", claim: { free: true } };

test("připomínky a staré duplicity se nenabízejí", () => {
  const q = filterPullQueue([
    { ...base, taskKey: "msg:19368",
      title: "PŘIPOMÍNKA 19361: retest 1.22.117" },
    { ...base, taskKey: "msg:19390",
      title: "PŘIPOMÍNKA 19386: retest 1.22.118" },
    { ...base, taskKey: "msg:20342",
      title: "Oprava Lojzy" },
  ], opts);
  assert.deepEqual(q.map((t) => t.taskKey), ["msg:20342"]);
  assert.equal(isPullReminder(
    { title: "Připomínka: něco" }), true);
});

test("bránové, hotové, běžící a cizí se nenabízejí", () => {
  const q = filterPullQueue([
    { ...base, taskKey: "msg:1", title: "A",
      gate: "tajemstvi", gateOwner: "sofie" },
    { ...base, taskKey: "msg:2", title: "B",
      state: "hotovo" },
    { ...base, taskKey: "msg:3", title: "C",
      hasResult: true },
    { ...base, taskKey: "queue:x", title: "D",
      source: "checklist", state: "bezi",
      executor: "Nela" },
    { ...base, taskKey: "queue:y", title: "E",
      source: "checklist", state: "bezi",
      executor: null },
    { ...base, taskKey: "msg:4", title: "F",
      claim: { free: false } },
    { ...base, taskKey: "msg:5", title: "G",
      waitingOn: "brana" },
    { ...base, taskKey: "msg:6", title: "H",
      recipientRole: "hlavni-ai" },
    { ...base, taskKey: "msg:7", title: "Volný" },
  ], opts);
  assert.deepEqual(q.map((t) => t.taskKey), ["msg:7"]);
});

test("deduplikace názvu nechá nejnovější, role řadí výš",
  () => {
    const q = filterPullQueue([
      { ...base, taskKey: "msg:10", title: "Retest",
        createdAt: "2026-12-30T10:00:00Z" },
      { ...base, taskKey: "msg:11", title: "Retest",
        createdAt: "2026-12-31T10:00:00Z" },
      { ...base, taskKey: "msg:12", title: "Pro roli",
        recipientRole: "zastupkyne-sofie" },
    ], opts);
    assert.deepEqual(q.map((t) => t.taskKey),
      ["msg:12", "msg:11"]);
    assert.equal(q[0].pull.roleBoost, 1);
  });

test("běžící vlastní úkol lze obnovit, cizí ne", () => {
  assert.equal(pullEligibility(
    { ...base, state: "bezi", executor: "Klára" },
    opts).eligible, true);
  assert.equal(pullEligibility(
    { ...base, state: "bezi", executor: "Tomáš" },
    opts).eligible, false);
});

test("server používá filtr ve frontě i next", () => {
  const server = fs.readFileSync("src/server.mjs", "utf8");
  assert.match(server, /filterPullQueue\(freeTasks\(\)/);
  assert.ok((server.match(/filterPullQueue\(/g) ?? [])
    .length >= 3);
  assert.match(server, /recipientRole: root\.recipient_role/);
});
