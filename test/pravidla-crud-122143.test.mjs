// CRUD pravidel 1.22.143 (Jiří 30. 12. 2026):
// přidávat, editovat a mazat z Controlu, Sofie
// endpoint, jeden společný registr muse/oai.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { createApp, VERSION } from "../src/server.mjs";
import { agentTokenHash } from "../src/agent-tokens.mjs";
import { openApiDocument } from "../src/openapi.mjs";
import { CTRL_UI_ITEMS } from "../src/ctrl-ui-registry.mjs";
import { CHANGELOG, HELP_TOPICS } from "../src/help.mjs";
import { RULES_VERSION, PRAVIDLA_HTML,
  createWorkRule, patchWorkRule, deleteWorkRule,
  listWorkRules, listWorkRuleVersions,
  currentRulesVersion, ensureWorkRuleTables,
  museRulesView }
  from "../src/pravidla-prace.mjs";

const NOW = new Date().toISOString();
const FUTURE = "2027-12-25T00:00:00.000Z";
const SOFIE = "syn_agent_sofie122143aaaaaaaaaaaaaaaa";
const KLARA = "syn_agent_klara122143aaaaaaaaaaaaaaaa";
const TOMAS = "syn_agent_tomas122143aaaaaaaaaaaaaaaa";
const RULE = { id: "crud-test-pravidlo",
  title: "CRUD test", text: "Původní text pravidla.",
  source: "Jiří 30. 12. 2026 CRUD test",
  scope: "tým AI", enforcement: "registr",
  severity: "vysoká", roles: ["vsechny"],
  projects: ["vsechny"],
  situations: ["pred-ukolem"] };

test("pravidla CRUD jádro 1.22.143", () => {
  assert.equal(VERSION, "1.22.165");
  assert.equal(RULES_VERSION, "2026-12-30.6");
  const db = new DatabaseSync(":memory:");
  ensureWorkRuleTables(db);
  assert.equal(currentRulesVersion(db), "2026-12-30.6");
  assert.equal(museRulesView(db, {}).total, 72);
  assert.equal(museRulesView(db,
    { audience: "oai" }).total, 21);

  // Přidat přes oai pohled: vidět v oai, ne v muse.
  let r = createWorkRule(db, RULE, "klara",
    "2026-12-30T18:20:00.000Z", { audience: "oai" });
  assert.equal(r.created, true);
  assert.deepEqual(r.rule.audience, ["oai"]);
  assert.equal(r.rulesVersion, "2026-12-30.7");
  assert.equal(museRulesView(db,
    { audience: "oai" }).total, 22);
  assert.equal(museRulesView(db, {}).total, 72);
  // Duplicita a tajemství odmítnuté.
  assert.equal(createWorkRule(db, RULE, "sofie",
    NOW).status, 409);
  assert.equal(createWorkRule(db,
    { ...RULE, id: "tajne-pravidlo",
      text: "token: abcdefgh123456" },
    "sofie", NOW).error, "tajemstvi_zakazano");
  assert.equal(createWorkRule(db,
    { ...RULE, id: "balicky" }, "sofie", NOW).status,
    400);

  // Editovat: verze, archiv, bump, konflikt verze.
  r = patchWorkRule(db, RULE.id,
    { text: "Nový text pravidla.",
      audience: ["muse", "oai"], expectedVersion: 1 },
    "klara", "2026-12-30T18:21:00.000Z",
    { audience: "oai" });
  assert.equal(r.rule.version, 2);
  assert.equal(r.rulesVersion, "2026-12-30.8");
  assert.equal(museRulesView(db, {}).total, 73);
  assert.equal(patchWorkRule(db, RULE.id,
    { text: "Přepis", expectedVersion: 1 }, "sofie",
    NOW).error, "pravidla_version_conflict");
  const same = patchWorkRule(db, RULE.id,
    { text: "Nový text pravidla." }, "sofie", NOW);
  assert.equal(same.unchanged, true);
  assert.equal(currentRulesVersion(db), "2026-12-30.8");

  // Mazání bez potvrzení ne, s potvrzením ano.
  assert.equal(deleteWorkRule(db, RULE.id, "sofie",
    NOW, {}).error, "confirm_required");
  r = deleteWorkRule(db, RULE.id, "sofie",
    "2026-12-30T18:22:00.000Z",
    { confirm: true, reason: "test hotový",
      expectedVersion: 2 });
  assert.equal(r.deleted, true);
  assert.equal(r.rulesVersion, "2026-12-30.9");
  assert.ok(!listWorkRules(db).some(
    (x) => x.id === RULE.id));
  const versions = listWorkRuleVersions(db, RULE.id);
  assert.deepEqual(versions.map((v) => v.action),
    ["delete", "update", "create"]);
  assert.equal(versions[0].reason, "test hotový");
  assert.equal(versions[1].snapshot.text,
    "Původní text pravidla.");

  // Tombstone seedovaného pravidla: restart seedu
  // (nový proces = nový WeakSet záznam nejde
  // simulovat, ověří se čerstvá DB se smazaným
  // seed pravidlem a ruční ensure přes nový objekt
  // není možný; místo toho smazané seed pravidlo
  // zůstává smazané a znovu přidat jde vědomě).
  const seedRule = listWorkRules(db)[0];
  deleteWorkRule(db, seedRule.id, "sofie", NOW,
    { confirm: true, reason: "tombstone test" });
  assert.ok(!listWorkRules(db).some(
    (x) => x.id === seedRule.id));
  const back = createWorkRule(db,
    { id: seedRule.id, title: seedRule.title,
      text: seedRule.text, source: seedRule.source,
      scope: seedRule.scope,
      audience: seedRule.audience }, "sofie", NOW);
  assert.equal(back.created, true);
  assert.ok(back.rule.version > seedRule.version);
});

test("pravidla CRUD HTTP a RBAC 1.22.143", async () => {
  const api = openApiDocument(VERSION).paths;
  for (const [p, m] of [
      ["/v1/agent/pravidla-muse", "post"],
      ["/v1/agent/pravidla-muse/{id}", "patch"],
      ["/v1/agent/pravidla-muse/{id}", "delete"],
      ["/v1/agent/pravidla-oai", "post"],
      ["/v1/agent/pravidla-oai/{id}", "patch"],
      ["/v1/agent/pravidla-oai/{id}", "delete"],
      ["/v1/agent/pravidla-muse/{id}/verze", "get"],
      ["/v1/admin/pravidla", "post"],
      ["/v1/admin/pravidla/{id}", "patch"],
      ["/v1/admin/pravidla/{id}", "delete"],
      ["/v1/admin/pravidla/{id}/verze", "get"]]) {
    assert.ok(api[p]?.[m], `${m} ${p}`);
  }
  for (let i = 7042; i <= 7045; i++) {
    assert.ok(CTRL_UI_ITEMS.some(
      (x) => x.id === `CTRL-UI-${i}`), i);
  }
  assert.equal(CHANGELOG[0].version, "1.22.165");
  const topic = HELP_TOPICS.find(
    (t) => t.id === "pravidla-ai");
  assert.match(JSON.stringify(topic),
    /pravidla-delete/);
  assert.match(PRAVIDLA_HTML, /Přidat pravidlo/);
  assert.match(PRAVIDLA_HTML, /data-delete/);
  assert.match(PRAVIDLA_HTML, /confirm\(/);
  assert.match(PRAVIDLA_HTML, /Archiv verzí/);
  const helper = readFileSync(new URL(
    "../helper/control.py", import.meta.url), "utf8");
  assert.match(helper, /helper-version: 1\.9\.27/);
  for (const c of ["pravidla-list", "pravidla-add",
      "pravidla-edit", "pravidla-delete",
      "--audience"]) {
    assert.ok(helper.includes(c), c);
  }

  const app = createApp({ dbPath: ":memory:",
    cookieSecure: false });
  const tok = app.db.prepare(`INSERT INTO agent_tokens
    (name, subject_type, subject_id, subject_email,
     person_name, token_prefix, token_hash, scopes_json,
     project_scope, project_ids_json, role, expires_at,
     created_at, revoked_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)`);
  const add = (name, person, value, role) => tok.run(
    name, "agent", null, `${name}@tatovacesta.cz`,
    person, value.slice(0, 16), agentTokenHash(value),
    JSON.stringify(["messages:read", "messages:write",
      "control:read", "admin:write"]),
    "all", "[]", role, FUTURE, NOW);
  add("sofie", "Sofie", SOFIE, "hlavni-ai");
  add("klara", "Klára", KLARA, "zastupkyne-sofie");
  add("tomas", "Tomáš", TOMAS, "tester-zarizeni");
  await new Promise((r) =>
    app.server.listen(0, "127.0.0.1", r));
  const base =
    `http://127.0.0.1:${app.server.address().port}`;
  let seq = 0;
  const call = async (method, path, token, body) => {
    const res = await fetch(base + path, { method,
      headers: { authorization: `Bearer ${token}`,
        "content-type": "application/json",
        "idempotency-key":
          `crud143-${++seq}-${Date.now()}` },
      body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text };
  };
  try {
    // Tomáš jen čte, přidat nesmí.
    let r = await call("GET", "/v1/agent/pravidla-muse",
      TOMAS);
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.permissions.canEdit, false);
    r = await call("POST", "/v1/agent/pravidla-muse",
      TOMAS, RULE);
    assert.equal(r.status, 403, r.text);
    // Klára změnu jen navrhne, tým probere, Jiří
    // schvaluje (21:19); přímo editovat nesmí.
    r = await call("POST", "/v1/agent/pravidla-muse",
      KLARA, RULE);
    assert.equal(r.status, 403, r.text);
    r = await call("POST", "/v1/agent/pravidla-navrhy",
      KLARA, { title: "Návrh Kláry", text: RULE.text,
        reason: "test" });
    assert.equal(r.status, 201, r.text);
    const proposalId = r.json.proposal.id;
    r = await call("POST",
      `/v1/agent/pravidla-navrhy/${proposalId}/predlozit-jirimu`,
      KLARA, {});
    assert.equal(r.status, 409, r.text);
    r = await call("POST",
      `/v1/agent/pravidla-navrhy/${proposalId}/diskuse`,
      TOMAS, { text: "Souhlasím po probrání." });
    assert.equal(r.status, 200, r.text);
    r = await call("POST",
      `/v1/agent/pravidla-navrhy/${proposalId}/predlozit-jirimu`,
      KLARA, {});
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.proposal.status, "ceka_jiri");
    // Sofie bez svolení Jiřího ne, s ním ano.
    r = await call("POST", "/v1/agent/pravidla-muse",
      SOFIE, RULE);
    assert.equal(r.status, 403, r.text);
    assert.equal(r.json.error, "jiri_approval_required");
    const AP = { jiriApproval: "Jiří test 21:19" };
    r = await call("POST", "/v1/agent/pravidla-muse",
      SOFIE, { ...RULE, ...AP });
    assert.equal(r.status, 201, r.text);
    assert.equal(r.json.ctrlUi, "CTRL-UI-7042");
    const v1 = r.json.rulesVersion;
    r = await call("PATCH",
      `/v1/agent/pravidla-muse/${RULE.id}`, SOFIE,
      { text: "Text po editaci Sofie.",
        expectedVersion: 1, ...AP });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.rule.version, 2);
    assert.notEqual(r.json.rulesVersion, v1);
    r = await call("DELETE",
      `/v1/agent/pravidla-muse/${RULE.id}`, KLARA,
      { confirm: true });
    assert.equal(r.status, 403, r.text);
    r = await call("DELETE",
      `/v1/agent/pravidla-muse/${RULE.id}`, SOFIE,
      { ...AP });
    assert.equal(r.status, 400, r.text);
    assert.equal(r.json.error, "confirm_required");
    r = await call("GET",
      `/v1/agent/pravidla-muse/${RULE.id}/verze`,
      KLARA);
    assert.equal(r.status, 200, r.text);
    assert.ok(r.json.versions.length >= 2);
    r = await call("DELETE",
      `/v1/agent/pravidla-muse/${RULE.id}`, SOFIE,
      { confirm: true, reason: "HTTP test",
        expectedVersion: 2, ...AP });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.deleted, true);
    r = await call("GET",
      `/v1/agent/pravidla-muse/${RULE.id}`, SOFIE);
    assert.equal(r.status, 404, r.text);
    // Admin zrcadlo: Klára ne, Sofie se svolením ano.
    r = await call("POST", "/v1/agent/admin/pravidla",
      KLARA, { ...RULE, id: "crud-admin-pravidlo" });
    assert.equal(r.status, 403, r.text);
    r = await call("POST", "/v1/agent/admin/pravidla",
      SOFIE, { ...RULE, id: "crud-admin-pravidlo",
        ...AP });
    assert.equal(r.status, 201, r.text);
    r = await call("PATCH",
      "/v1/agent/admin/pravidla/crud-admin-pravidlo",
      SOFIE, { text: "Admin editace.",
        expectedVersion: 1, ...AP });
    assert.equal(r.status, 200, r.text);
    r = await call("DELETE",
      "/v1/agent/admin/pravidla/crud-admin-pravidlo",
      KLARA, { confirm: true });
    assert.equal(r.status, 403, r.text);
    r = await call("DELETE",
      "/v1/agent/admin/pravidla/crud-admin-pravidlo",
      SOFIE, { confirm: true, reason: "admin test",
        expectedVersion: 2, ...AP });
    assert.equal(r.status, 200, r.text);
    // Audit mutací existuje.
    const audits = app.db.prepare(
      `SELECT action FROM audit WHERE action LIKE
       'pravidla_%'`).all().map((x) => x.action);
    for (const a of ["pravidla_pridano",
        "pravidla_editovano", "pravidla_smazano",
        "pravidla_crud_denied"]) {
      assert.ok(audits.includes(a), a);
    }
  } finally { app.server.close(); }
});

test("tombstone přežije restart seedu", async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { spawnSync } = await import("node:child_process");
  const dir = mkdtempSync(join(tmpdir(), "pravidla-"));
  const dbPath = join(dir, "test.db");
  const mod = new URL("../src/pravidla-prace.mjs",
    import.meta.url).href;
  const run = (code) => spawnSync(process.execPath,
    ["--input-type=module", "-e", code],
    { encoding: "utf8" });
  let r = run(`
    import { DatabaseSync } from "node:sqlite";
    import { ensureWorkRuleTables, deleteWorkRule,
      listWorkRules } from ${JSON.stringify(mod)};
    const db = new DatabaseSync(${JSON.stringify(dbPath)});
    ensureWorkRuleTables(db);
    const first = listWorkRules(db)[0];
    const d = deleteWorkRule(db, first.id, "sofie",
      new Date().toISOString(),
      { confirm: true, reason: "restart test" });
    console.log(JSON.stringify({ id: first.id,
      deleted: d.deleted }));
  `);
  assert.equal(r.status, 0, r.stderr);
  const { id } = JSON.parse(r.stdout.trim());
  r = run(`
    import { DatabaseSync } from "node:sqlite";
    import { ensureWorkRuleTables, listWorkRules,
      currentRulesVersion }
      from ${JSON.stringify(mod)};
    const db = new DatabaseSync(${JSON.stringify(dbPath)});
    ensureWorkRuleTables(db);
    console.log(JSON.stringify({
      present: listWorkRules(db).some(
        (x) => x.id === ${JSON.stringify(id)}),
      rulesVersion: currentRulesVersion(db) }));
  `);
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout.trim());
  assert.equal(out.present, false);
  assert.match(out.rulesVersion, /^2026-12-(30\.[6-9]|31\.\d+)/);
});
