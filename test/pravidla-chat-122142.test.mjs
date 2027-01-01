// Pravidla komunikace v chatu 1.22.142 (Jiří 30. 12.
// 2026 18:03/18:07): Technické záležitosti každých
// 5 minut, společný chat každou 1–2 minuty, @ hned.
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { VERSION } from "../src/server.mjs";
import { RULES_VERSION, WORK_RULES,
  ensureWorkRuleTables, museRulesView, listWorkRules }
  from "../src/pravidla-prace.mjs";
import { CHANGELOG } from "../src/help.mjs";

test("pravidla chat 1.22.142", () => {
  assert.equal(VERSION, "1.22.165");
  assert.equal(RULES_VERSION, "2026-12-30.6");
  assert.equal(WORK_RULES.filter((r) =>
    r.audience.includes("muse")).length, 72);
  assert.equal(WORK_RULES.filter((r) =>
    r.audience.includes("oai")).length, 21);

  const kom = WORK_RULES.find((r) =>
    r.id === "komunikace-kazdou-minutu");
  assert.equal(kom.version, 4);
  assert.match(kom.text, /Technických záležitostech odpovídat každých 5 minut/);
  assert.match(kom.text, /společném chatu každou 1–2 minuty/);
  assert.match(kom.text, /hlídat a reagovat/);
  assert.match(kom.text, /@jméno hned/);
  assert.match(kom.source, /^Jiří 30\. 12\. 2026 18:03/);
  assert.doesNotMatch(kom.text, /8 minut/);

  const ozn = WORK_RULES.find((r) =>
    r.id === "oznaceni-a-reakce-chat");
  assert.equal(ozn.version, 3);
  assert.match(ozn.text, /reagovat hned/);
  assert.match(ozn.text, /společném chatu každou 1–2 minuty/);
  assert.match(ozn.text, /Technických záležitostech odpovídat každých 5 minut/);
  assert.match(ozn.text, /@jméno vždy hned/);
  assert.match(ozn.source, /^Jiří 30\. 12\. 2026 18:07/);
  assert.doesNotMatch(ozn.text, /8 minut/);

  assert.equal(CHANGELOG[0].version, "1.22.165");
  assert.equal(CHANGELOG[1].version, "1.22.158");
  const entry142 = CHANGELOG.find(
    (c) => c.version === "1.22.142");
  assert.match(entry142.items[0], /2026-12-30\.4/);

  // Seed vyšší verzí přepíše starý záznam v DB.
  // Simulace restartu nad DB se starými verzemi pravidel:
  // tabulka předem existuje, seed běží poprvé v procesu.
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE work_rules (
    id TEXT PRIMARY KEY, title TEXT NOT NULL,
    text TEXT NOT NULL, version INTEGER NOT NULL,
    source TEXT NOT NULL, scope TEXT NOT NULL,
    enforcement TEXT NOT NULL, severity TEXT NOT NULL,
    updated_by TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL)`);
  const old = db.prepare(`INSERT INTO work_rules
    (id, title, text, version, source, scope,
     enforcement, severity, updated_by, updated_at)
    VALUES (?, 'stary', 'stary text 8 minut', ?,
     'Jiří', 'tým AI', 'hook', 'vysoká', 'seed',
     '2026-12-30T10:24:00.000Z')`);
  old.run("komunikace-kazdou-minutu", 3);
  old.run("oznaceni-a-reakce-chat", 2);
  ensureWorkRuleTables(db);
  const rules = listWorkRules(db);
  const komDb = rules.find((r) =>
    r.id === "komunikace-kazdou-minutu");
  const oznDb = rules.find((r) =>
    r.id === "oznaceni-a-reakce-chat");
  assert.equal(komDb.version, 4);
  assert.match(komDb.text, /každých 5 minut/);
  assert.equal(oznDb.version, 3);
  assert.match(oznDb.text, /1–2 minuty/);

  const view = museRulesView(db, {});
  assert.equal(view.rulesVersion, "2026-12-30.6");
  assert.equal(view.total, 72);
});
