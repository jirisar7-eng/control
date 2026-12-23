// 1.20.39 přepracování ovládání projektů (Jiří 22. 12. 2026
// 19:37–19:44, patnáct důkazů ze stránek): stránka Projekt
// jako seskupené karty, seznam projektů jako čisté karty,
// co projekt nemá, se nezobrazuje vůbec, duplicitní záložky
// sloučené, Agenti jako kroky, Provoz čtyři záložky.
import test from "node:test";
import assert from "node:assert/strict";
import {
  MAIN_MENU, PROJECT_GROUPS, LEGACY_TAB_MAP, SAM_PROJECT_ID,
  visibleMenu, resolveHash, tabById,
} from "../src/rozvrzeni.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { VERSION } from "../src/server.mjs";
import { CHANGELOG } from "../src/help.mjs";

test("verze 1.20.42 a changelog", () => {
  assert.equal(VERSION, "1.20.46");
  assert.equal(CHANGELOG[0].version, "1.20.46");
  assert.ok(ADMIN_HTML.includes("Administrace · 1.20.46"));
});

test("záložka Projekt prostě, skupiny karet podle smyslu", () => {
  const projekty = MAIN_MENU.find((s) => s.id === "projekty");
  assert.equal(projekty.tabs.find((t) => t.id === "projekt").label, "Projekt");
  assert.deepEqual(PROJECT_GROUPS.map((g) => g.label), [
    "Základ projektu", "Přepínače funkcí", "Lidé a přístupy",
    "Licence a instalace", "Obsah", "Podpora", "Provoz",
  ]);
  for (const g of PROJECT_GROUPS) {
    assert.ok(g.description.length > 10, g.id);
    for (const item of g.items) {
      assert.ok(item.label && item.description.length > 10,
        g.id + "/" + item.label);
    }
  }
});

test("každá záložka MAIN_MENU je dosažitelná z karty Projektu", () => {
  const cards = new Set(PROJECT_GROUPS.flatMap((g) =>
    g.items.filter((i) => i.section).map((i) => i.section + "/" + i.tab)));
  for (const sec of MAIN_MENU) {
    for (const tab of sec.tabs) {
      assert.ok(cards.has(sec.id + "/" + tab.id),
        "chybí karta pro " + sec.id + "/" + tab.id);
    }
  }
  // Karty míří jen na existující záložky.
  for (const g of PROJECT_GROUPS) {
    for (const item of g.items) {
      if (item.section) {
        assert.ok(tabById(item.section, item.tab),
          item.label + " -> " + item.section + "/" + item.tab);
      }
    }
  }
});

test("co projekt nemá, se nezobrazuje vůbec (jiný projekt než Sam)", () => {
  const menu = visibleMenu(MAIN_MENU, ["unrestricted"], "MATEMATIKA_SE_SAMEM");
  const ids = menu.map((s) => s.id);
  assert.ok(!ids.includes("podpora"), "Podpora pro Matematiku celá schovaná");
  for (const sec of menu) {
    for (const tab of sec.tabs) {
      assert.ok(!tab.samOnly, sec.id + "/" + tab.id + " nesmí být vidět");
    }
  }
  const obsah = menu.find((s) => s.id === "obsah");
  assert.deepEqual(obsah.tabs.map((t) => t.id), ["menu", "presmerovani"]);
  const lide = menu.find((s) => s.id === "lide");
  assert.deepEqual(lide.tabs.map((t) => t.id),
    ["agenti", "schranka", "licence", "api-klice", "admin-ucty", "pripravujeme"]);
  const projekty = menu.find((s) => s.id === "projekty");
  assert.ok(!projekty.tabs.some((t) => t.id === "statistiky"),
    "Statistiky jen projektu, který je má");
  const provoz = menu.find((s) => s.id === "provoz");
  assert.deepEqual(provoz.tabs.map((t) => t.id),
    ["stav", "bezpecnost", "nastaveni", "napoveda"]);
});

test("Sam vidí všechno svoje, omezený účet bez perm záložek", () => {
  const sam = visibleMenu(MAIN_MENU, ["unrestricted"], SAM_PROJECT_ID);
  assert.ok(sam.some((s) => s.id === "podpora"));
  assert.ok(sam.find((s) => s.id === "obsah").tabs
    .some((t) => t.id === "stranky"));
  const restricted = visibleMenu(MAIN_MENU, [], SAM_PROJECT_ID);
  const lide = restricted.find((s) => s.id === "lide");
  assert.ok(!lide.tabs.some((t) => t.id === "agenti"));
  assert.ok(!lide.tabs.some((t) => t.id === "admin-ucty"));
});

test("staré hash odkazy dál resolvují na sloučené záložky", () => {
  for (const [old, target] of Object.entries(LEGACY_TAB_MAP)) {
    assert.deepEqual(resolveHash("#" + old), target, old);
    assert.ok(tabById(target.section, target.tab), old);
  }
  assert.deepEqual(resolveHash("#lide/instalace"),
    { section: "lide", tab: "licence" });
  assert.deepEqual(resolveHash("#provoz/audit"),
    { section: "provoz", tab: "bezpecnost" });
  assert.deepEqual(resolveHash("#provoz/muj-ucet"),
    { section: "provoz", tab: "nastaveni" });
  assert.deepEqual(resolveHash("#obsah/media"),
    { section: "obsah", tab: "aplikace" });
  assert.deepEqual(resolveHash("#podpora/sablony"),
    { section: "podpora", tab: "tickety" });
});

test("stránka Projekt: karty místo rychlých akcí a odkazů", () => {
  assert.ok(ADMIN_HTML.includes('id="projectGroups"'));
  assert.ok(ADMIN_HTML.includes("function renderProjectGroups"));
  assert.ok(ADMIN_HTML.includes("Nastavení projektu"));
  assert.ok(!ADMIN_HTML.includes('id="quickActions"'));
  assert.ok(!ADMIN_HTML.includes('id="samQuicklinks"'));
  assert.ok(!ADMIN_HTML.includes("<h3>Rychlé akce</h3>"));
  assert.ok(!ADMIN_HTML.includes("<h3>Rychlé odkazy</h3>"));
  // samOnly karty se pro jiný projekt nezobrazí vůbec
  assert.ok(ADMIN_HTML.includes("if (it.samOnly && !samProjectActive()) return;"));
  // nulové počty: jeden řádek místo karet
  assert.ok(ADMIN_HTML.includes("Zatím žádné instalace."));
  // velký dotykový cíl karet
  assert.ok(ADMIN_HTML.includes(".pcard{min-height:56px"));
});

test("seznam projektů: čisté karty, jedno otevření, formulář za tlačítkem", () => {
  assert.ok(ADMIN_HTML.includes('id="newProjectToggle"'));
  assert.ok(ADMIN_HTML.includes("+ Nový projekt"));
  assert.ok(ADMIN_HTML.includes('id="newProjectWrap" hidden'));
  assert.ok(ADMIN_HTML.includes('id="projectTableWrap" hidden'));
  assert.ok(ADMIN_HTML.includes("Tabulka a hromadné akce"));
  assert.ok(ADMIN_HTML.includes("products.length > 12"));
  assert.ok(ADMIN_HTML.includes('"Zapnutých funkcí "'));
  assert.ok(!ADMIN_HTML.includes("Otevřít projekt\", \"primary\""));
  // detail a členství uvnitř stránky Projekt, ne na kartě seznamu
  const groups = JSON.stringify(PROJECT_GROUPS);
  assert.ok(groups.includes("Detail a členství"));
});

test("Agenti jako kroky, seznam nahoře, bez scopes na kartě", () => {
  for (const label of ["+ Nový token", "Registrovat osobu", "Schválení",
    "Schránka", "Politika a onboarding", "Zpět na seznam tokenů"]) {
    assert.ok(ADMIN_HTML.includes(label), label);
  }
  assert.ok(ADMIN_HTML.includes("function showAgentStep"));
  assert.ok(!ADMIN_HTML.includes('"Práva: " + t.scopes.join'));
});

test("Provoz: stav bez duplicit, diagnostika a brána za tlačítkem", () => {
  assert.ok(ADMIN_HTML.includes('id="diagnosticsToggle"'));
  assert.ok(ADMIN_HTML.includes('id="gatewayToggle"'));
  assert.ok(ADMIN_HTML.includes("Bezpečně se Samem (web, aplikace, backend)"));
});

test("rozcestník: formulář, úryvek a obchod za tlačítky, duplicity sloučené", () => {
  assert.ok(ADMIN_HTML.includes('id="directoryFormToggle"'));
  assert.ok(ADMIN_HTML.includes('id="directoryEmbedToggle"'));
  assert.ok(ADMIN_HTML.includes('id="storeToggle"'));
  assert.ok(ADMIN_HTML.includes("záznamy sloučené do jedné karty"));
  assert.ok(ADMIN_HTML.includes("Detail karty"));
});

test("audit česky a duplicity sloučené, nápověda changelog za tlačítkem", () => {
  assert.ok(ADMIN_HTML.includes("Zápis agenta přes admin API"));
  assert.ok(ADMIN_HTML.includes("sloučeno"));
  assert.ok(ADMIN_HTML.includes('id="changelogToggle"'));
  // žádné ? chipy na stránkách
  assert.ok(!ADMIN_HTML.includes('class="chip" data-help-topic'));
});

test("přepínače jako řádky, citlivý štítek jen skutečně citlivým", () => {
  assert.ok(ADMIN_HTML.includes("trulySensitive"));
  assert.ok(!ADMIN_HTML.includes('"Rozsah: jen tento projekt"'));
});
