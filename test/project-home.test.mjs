// Pevné menu Controlu (1.20.22, Jiří 18. 12. 2026): jedno
// menu Globální + Projekt všude stejně, Přehled a Projekty.
// Žádný select „Všechny projekty“ ani míchání dat projektů.
import test from "node:test";
import assert from "node:assert/strict";
import { ADMIN_HTML } from "../src/admin.mjs";

test("Přehled a Projekty: nástěnka, tabulka, globální sekce", () => {
  assert.ok(ADMIN_HTML.includes('id="globalOverview" data-section="prehled-global"'));
  assert.ok(ADMIN_HTML.includes("<h2>Přehled</h2>"));
  assert.ok(ADMIN_HTML.includes('id="projectsHome" data-section="projekty"'));
  assert.ok(ADMIN_HTML.includes("<h2>Projekty</h2>"));
  assert.ok(ADMIN_HTML.includes('id="projectTable"'));
  assert.ok(ADMIN_HTML.includes('data-project-view="pozornost"'));
  assert.ok(ADMIN_HTML.includes('id="projectCards"'));
  assert.ok(ADMIN_HTML.includes('data-goto-global="bezpecnost"'));
  assert.ok(ADMIN_HTML.includes('data-goto-global="rozcestnik"'));
  assert.ok(ADMIN_HTML.includes("Otevřít"));
  assert.ok(ADMIN_HTML.includes("function renderProjectCards()"));
  assert.ok(ADMIN_HTML.includes("function openProject(productId, category)"));
  assert.ok(ADMIN_HTML.includes("function goHome(category)"));
});

test("žádné míchání projektů: bez selectu všech projektů a bez výchozího Sama", () => {
  assert.ok(!ADMIN_HTML.includes('id="projectSelect"'));
  assert.ok(!ADMIN_HTML.includes('id="productFilter"'));
  assert.ok(!ADMIN_HTML.includes("Všechny produkty"));
  assert.ok(!ADMIN_HTML.includes("currentProject || SAM_PROJECT"));
  assert.ok(ADMIN_HTML.includes(
    "function samProjectActive() { return currentProject === SAM_PROJECT; }"));
  assert.ok(ADMIN_HTML.includes(
    "products.filter(function (p) { return p.productId === currentProject; })"));
  assert.ok(ADMIN_HTML.includes(
    "list = (list || []).filter(function (i) { return i.productId === currentProject; });"));
  assert.ok(ADMIN_HTML.includes("a.productId === currentProject"));
});

test("pevné menu: Globální + Projekt, šedé sekce, přepínač", () => {
  assert.ok(ADMIN_HTML.includes('id="projectSwitcherBtn"'));
  assert.ok(ADMIN_HTML.includes('id="breadcrumbRoot"'));
  assert.ok(ADMIN_HTML.includes('id="navProjectName"'));
  // Jedno menu všude: globální i projektové sekce právě jednou.
  for (const sec of ["prehled", "projekty", "agenti", "provoz-audit",
    "nastaveni", "nastenka", "obsah", "lide", "podpora", "moduly", "integrace"]) {
    const count = ADMIN_HTML.split(`class="navitem" data-section-link="${sec}"`).length - 1;
    assert.equal(count, 1, sec);
  }
  // Záložky jen pro Sama jsou označené sam-only (šedě jinde).
  for (const tab of ["dobrovolnici", "uzivatele", "tickety", "statistiky", "aplikace"]) {
    assert.ok(ADMIN_HTML.includes(`data-tab-link="${tab}"`), tab);
  }
  assert.ok(ADMIN_HTML.includes('data-sam-only="1"'));
  assert.ok(!ADMIN_HTML.includes('data-nav="home"'));
  assert.ok(!ADMIN_HTML.includes('data-nav="project"'));
});

test("směrování: bez hashe Přehled, staré hashe přesměrují", () => {
  assert.ok(ADMIN_HTML.includes("function routeFromHash()"));
  assert.ok(ADMIN_HTML.includes('if (!hash) { showCategory("prehled", true); return; }'));
  assert.ok(ADMIN_HTML.includes("OLD_HASH[name]"));
  assert.ok(ADMIN_HTML.includes("Nejdřív vyberte projekt."));
  assert.ok(ADMIN_HTML.includes("tento projekt tuhle část nemá"));
});
