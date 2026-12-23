// Redesign 1.20.34: jedno menu 6 sekcí, spodní lišta bez
// ořezaných názvů, všechny panely dohledatelné, staré hashe.
import test from "node:test";
import assert from "node:assert/strict";
import { MAIN_MENU, resolveHash, bottomNavItems } from "../src/rozvrzeni.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { VERSION } from "../src/server.mjs";
import { CHANGELOG } from "../src/help.mjs";

test("redesign 1.20.34 jedno menu", () => {
  assert.equal(VERSION, "1.20.46");
  assert.equal(CHANGELOG[0].version, "1.20.46");
  assert.deepEqual(MAIN_MENU.map((s) => s.label),
    ["Přehled", "Projekty", "Lidé a přístupy", "Obsah", "Podpora", "Provoz"]);
  assert.deepEqual(bottomNavItems({}).map((i) => i.label),
    ["Přehled", "Projekty", "Lidé", "Schránka", "Obsah", "Více"]);
  assert.doesNotMatch(ADMIN_HTML, />Globální</);
  assert.doesNotMatch(ADMIN_HTML, /data-bottom="hledat"|data-bottom="projekt"/);
  assert.match(ADMIN_HTML, /Čeká na tebe/);
  for (const old of ["agenttokeny", "licence", "prepinace", "nastaveni", "nastenka", "moduly", "integrace"]) {
    const t = resolveHash("#" + old);
    assert.ok(MAIN_MENU.some((s) => s.id === t.section), old);
  }
  // každá záložka má panel v HTML
  for (const s of MAIN_MENU) for (const t of s.tabs) {
    assert.ok(t.panel, s.id + "/" + t.id);
  }
});

test("veřejné stránky: kořen, přesměrování, fronta, registrace, heslo", async () => {
  const { createApp } = await import("../src/server.mjs");
  const app = createApp({ dbPath: ":memory:" });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + app.server.address().port;
  try {
    const root = await fetch(base + "/");
    const rootHtml = await root.text();
    assert.equal(root.status, 200);
    assert.match(rootHtml, /Synthesis Control/);
    assert.match(rootHtml, /1\.20\.46/);
    assert.doesNotMatch(rootHtml, /not_found/);
    for (const [from, to] of [["/admin/queue", "/fronta/"], ["/admin/volunteer", "/volunteer"]]) {
      const r = await fetch(base + from, { redirect: "manual" });
      assert.equal(r.status, 302, from);
      assert.equal(r.headers.get("location"), to, from);
    }
    const fronta = await (await fetch(base + "/fronta/")).text();
    assert.match(fronta, /Fronta úkolů/);
    assert.match(fronta, /Zapomenuté heslo/);
    assert.match(fronta, /verze 1\.20\.46/);
    const reg = await (await fetch(base + "/dobrovolnik-registrace")).text();
    assert.match(reg, /Synthesis Control/);
    assert.match(reg, /href="\/"/);
    assert.match(reg, /href="\/admin"/);
  } finally { await app.close(); }
});
test("inventura: skořápky, titulky, 404 HTML", async () => {
  const { ADMIN_HTML } = await import("../src/admin.mjs");
  assert.ok(!ADMIN_HTML.includes('data-tabpart="lide:tokeny"'));
  assert.ok(ADMIN_HTML.includes('data-agent-step="create"'));
  assert.ok(ADMIN_HTML.includes("document.title ="));
  assert.ok(!ADMIN_HTML.includes("[object Object]"));
});
test("sloučená navigace 15:02: jedna navigace, záložky jediné podmenu", () => {
  assert.ok(!ADMIN_HTML.includes('class="submenu"'));
  assert.ok(!ADMIN_HTML.includes('data-submenu='));
  assert.match(ADMIN_HTML, /id="sectionTabs"/);
  assert.ok(!ADMIN_HTML.includes("bar.hidden = true; bar.textContent"));
  // horní lišta bez ikonového menu; akce jednou v bloku Více
  for (const id of ["searchToggle", "helpBtn", "notificationsBtn", "refresh"]) {
    assert.equal(ADMIN_HTML.split('id="' + id + '"').length - 1, 1, id);
  }
  assert.match(ADMIN_HTML, /aria-label="Více"/);
  assert.match(ADMIN_HTML, /<span class="blabel">Více<\/span>/);
});
test("budoucí funkce z jiných chatů mají místo v šesti sekcích", async () => {
  const { FUTURE_FEATURES, futureFeaturePlacement, MAIN_MENU: menu } = await import("../src/rozvrzeni.mjs");
  assert.equal(menu.length, 6);
  const ids = FUTURE_FEATURES.map((f) => f.id);
  for (const id of ["synthesis-id-licence","licence-osob","zpravy-podani-alias","razitka-id-karty","adresar-kolegu","registrace-dobrovolniku","etapa2-brana"]) {
    assert.ok(ids.includes(id), id);
    const p = futureFeaturePlacement(id);
    assert.ok(p.tabDef, id);
    assert.ok(menu.some((s) => s.id === p.section), id);
  }
  for (const s of menu) for (const t of s.tabs) {
    if (t.planned) { assert.equal(t.panel, "pripravujeme"); assert.ok(t.description.length > 20); }
  }
  assert.match(ADMIN_HTML, /id="plannedBox"/);
  assert.match(ADMIN_HTML, /žádné další menu/);
});
