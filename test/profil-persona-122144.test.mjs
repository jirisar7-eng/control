// Celý profil AI z persony + Messenger design
// 1.22.144 (Jiří screenshot 30. 12. 2026: šedé okno
// profilu Tomáše vypadá hrozně, musí tam být celý
// profil z persony, hezky podle Messengeru).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { PERSONY, personaView } from "../src/persony.mjs";
import { CHAT_HTML } from "../src/chat-page.mjs";
import { createApp, VERSION } from "../src/server.mjs";
import { agentTokenHash } from "../src/agent-tokens.mjs";
import { CHANGELOG } from "../src/help.mjs";

const EXPECTED = {
  "Sofie": "SYN-AI-SOFIE", "Klára": "SYN-AI-KLARA",
  "Tomáš": "SYN-AI-TOMAS", "Nela": "SYN-AI-NELA" };
const FIELDS = ["name", "kind", "aiLabel", "id", "slug",
  "role", "bio", "povaha", "zajmy", "dovednosti",
  "stylKomunikace", "zodpovednost", "ritualy", "photos",
  "avatarUrl", "coverUrl", "personaNote", "tasks",
  "tasksVisible"];

test("profil persona: pole všech 4 AI 1.22.144", () => {
  assert.equal(VERSION, "1.22.165");
  assert.equal(CHANGELOG[0].version, "1.22.165");
  assert.equal(CHANGELOG[1].version, "1.22.158");
  const pkg = JSON.parse(readFileSync(new URL(
    "../package.json", import.meta.url), "utf8"));
  assert.equal(pkg.version, "1.22.165");
  assert.ok(pkg.scripts.test.includes(
    "test/profil-persona-122144.test.mjs"));

  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE unified_tasks (id TEXT,
    title TEXT, state TEXT, assignee TEXT,
    updated_at TEXT)`);
  db.prepare(`INSERT INTO unified_tasks VALUES
    ('t1','Otestovat profil','PRACUJE','Tomáš',
     '2026-12-30T19:00:00Z')`).run();

  for (const [name, id] of Object.entries(EXPECTED)) {
    const p = PERSONY[name];
    assert.ok(p, name);
    assert.equal(p.id, id);
    assert.equal(p.kind, "ai");
    assert.ok(p.role.length > 3, name);
    assert.ok(p.bio.length > 120, `${name} bio`);
    assert.ok(p.povaha.length > 30, name);
    for (const k of ["zajmy", "dovednosti",
        "zodpovednost", "ritualy"]) {
      assert.ok(Array.isArray(p[k]) && p[k].length >= 3,
        `${name} ${k}`);
      assert.ok(p[k].every((x) =>
        typeof x === "string" && x.length > 2));
    }
    assert.ok(p.stylKomunikace.length > 30, name);
    assert.match(p.personaNote, /Fiktivní pracovní persona/);
    assert.match(p.personaNote, /ne člověk/);

    const v = personaView(db, name, "Jiří");
    assert.deepEqual(Object.keys(v).sort(),
      [...FIELDS].sort(), name);
    assert.equal(v.name, name);
    assert.equal(v.kind, "ai");
    assert.equal(v.aiLabel, "AI");
    assert.equal(v.id, id);
    assert.equal(v.bio, p.bio);
    assert.deepEqual(v.zajmy, p.zajmy);
    assert.deepEqual(v.dovednosti, p.dovednosti);
    assert.equal(v.stylKomunikace, p.stylKomunikace);
    assert.deepEqual(v.zodpovednost, p.zodpovednost);
    assert.deepEqual(v.ritualy, p.ritualy);
    assert.equal(v.photos.length, 3);
    assert.equal(v.avatarUrl, v.photos[0]);
    assert.equal(v.coverUrl, v.photos[1]);
    assert.match(v.avatarUrl,
      new RegExp(`^/persony/${v.slug}/1\\.webp$`));
    assert.equal(v.tasksVisible, true);
  }
  // Úkoly jen týmu, cizímu nikdy.
  const tomas = personaView(db, "Tomáš", "Sofie");
  assert.deepEqual(tomas.tasks,
    [{ id: "t1", title: "Otestovat profil",
       state: "PRACUJE" }]);
  const cizi = personaView(db, "Tomáš", "Někdo cizí");
  assert.equal(cizi.tasksVisible, false);
  assert.deepEqual(cizi.tasks, []);
  assert.ok(cizi.bio.length > 120);

  // Člověk: stejný tvar, prázdný, bez falešných tvrzení.
  const h = personaView(db, "Jiří", "Sofie");
  assert.deepEqual(Object.keys(h).sort(),
    [...FIELDS].sort());
  assert.equal(h.kind, "clovek");
  assert.equal(h.aiLabel, null);
  assert.equal(h.id, null);
  assert.equal(h.bio, null);
  assert.equal(h.role, null);
  assert.deepEqual(h.zajmy, []);
  assert.deepEqual(h.photos, []);
  assert.equal(h.avatarUrl, null);
  assert.equal(h.personaNote, null);
  assert.equal(h.tasksVisible, false);
  assert.deepEqual(h.tasks, []);
});

test("profil persona: endpoint tvar 1.22.144", async () => {
  const app = createApp({ dbPath: ":memory:",
    cookieSecure: false });
  const token = "syn_agent_sofie122144aaaaaaaaaaaaaaaa";
  app.db.prepare(`INSERT INTO agent_tokens
    (name, subject_type, subject_id, subject_email,
     person_name, token_prefix, token_hash, scopes_json,
     project_scope, project_ids_json, role, expires_at,
     created_at, revoked_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)`).run(
    "sofie", "agent", null, "sofie@tatovacesta.cz",
    "Sofie", token.slice(0, 16), agentTokenHash(token),
    JSON.stringify(["messages:read", "messages:write"]),
    "all", "[]", "hlavni-ai", "2027-12-25T00:00:00.000Z",
    new Date().toISOString());
  await new Promise((r) =>
    app.server.listen(0, "127.0.0.1", r));
  const base =
    `http://127.0.0.1:${app.server.address().port}`;
  try {
    const res = await fetch(base +
      "/v1/chat/people/" +
      encodeURIComponent("Tomáš") + "/profile",
      { headers: { authorization: `Bearer ${token}` } });
    const json = await res.json();
    assert.equal(res.status, 200, JSON.stringify(json));
    assert.equal(json.ok, true);
    const p = json.profile;
    assert.deepEqual(Object.keys(p).sort(),
      [...FIELDS].sort());
    assert.equal(p.id, "SYN-AI-TOMAS");
    assert.equal(p.kind, "ai");
    assert.equal(p.aiLabel, "AI");
    assert.ok(p.bio.length > 120);
    assert.ok(p.zajmy.length >= 3);
    assert.ok(p.dovednosti.length >= 3);
    assert.ok(p.zodpovednost.length >= 3);
    assert.equal(p.photos.length, 3);
    assert.equal(p.tasksVisible, true);
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});

test("profil persona: web Messenger, žádný šedý panel", () => {
  const start = CHAT_HTML.indexOf("async function openProfile");
  const end = CHAT_HTML.indexOf("function attKind", start);
  assert.ok(start > 0 && end > start);
  const fn = CHAT_HTML.slice(start, end);
  // Messenger prvky a sekce.
  for (const s of ["profile-sheet", "profcover",
      "profavatar", "profname", "profpresence",
      "aibadge", "Napsat zprávu", "Zavřít", "openDm(pname)",
      "O mně", "Povaha", "Zájmy", "Dovednosti",
      "Styl komunikace", "Zodpovědnost", "Rituály",
      "Fotky", "Úkoly", "profchip", "profphotos",
      "data-profphoto", "personaNote", "tasksVisible",
      "statusLabel(pname)"]) {
    assert.ok(fn.includes(s), s);
  }
  // Starý šedý panel pro profil je pryč: žádné řádky
  // .row ani inline šířky fotek v openProfile.
  assert.ok(!fn.includes('class="row"'), "row panel");
  assert.ok(!fn.includes("width:31%"), "inline photo width");
  assert.ok(!fn.includes("panel(esc(p.name"), "panel title");
  // Vše z profilu escapované.
  for (const s of ["para(p.bio)", "para(p.povaha)",
      "para(p.stylKomunikace)", "esc(t)",
      "esc(p.personaNote)",
      "esc(pname)", "esc(p.role)", "esc(t.title)"]) {
    assert.ok(fn.includes(s), s);
  }
  // CSS: sheet scrolluje uvnitř, karty, oba režimy
  // přes proměnné, mobil bez přetékání.
  for (const s of ["#panel.profile-sheet",
      ".profscroll{overflow-y:auto",
      "max-height:92dvh", ".profcover{",
      "width:112px;height:112px;border-radius:50%",
      ".profsection{", "background:var(--panel)",
      ".profphotos{display:grid",
      "grid-template-columns:repeat(3,1fr)",
      "overflow-wrap:anywhere"]) {
    assert.ok(CHAT_HTML.includes(s), s);
  }
});
