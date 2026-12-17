// Dvoustupňové ovládání Controlu (Jiří 15. 12. 2026 20:50):
// hlavní stránka = výběr projektu + globální nastavení pro
// všechny projekty; po výběru samostatné ovládání projektu.
// Žádný select „Všechny projekty“ ani míchání dat projektů.
import test from "node:test";
import assert from "node:assert/strict";
import { ADMIN_HTML } from "../src/admin.mjs";

test("hlavní stránka: výběr projektu a globální nastavení", () => {
  assert.ok(ADMIN_HTML.includes('id="projectsHome" data-section="projekty"'));
  assert.ok(ADMIN_HTML.includes("<h2>Vyberte projekt</h2>"));
  assert.ok(ADMIN_HTML.includes('id="projectCards"'));
  assert.ok(ADMIN_HTML.includes("Globální nastavení pro všechny projekty"));
  assert.ok(ADMIN_HTML.includes('data-goto-global="bezpecnost"'));
  assert.ok(ADMIN_HTML.includes('data-goto-global="nastaveni"'));
  assert.ok(ADMIN_HTML.includes("Otevřít projekt"));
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

test("samostatné ovládání projektu: návrat, drobečková navigace, rozsahy navigace", () => {
  assert.ok(ADMIN_HTML.includes('id="backToProjects"'));
  assert.ok(ADMIN_HTML.includes("← Síťová administrace"));
  assert.ok(ADMIN_HTML.includes('id="breadcrumbHome"'));
  assert.ok(ADMIN_HTML.includes('id="breadcrumbProject"'));
  assert.ok(ADMIN_HTML.includes('id="navProjectName"'));
  // Sekce Sama jen v projektu Sama, ostatní projektové sekce
  // v každém projektu, globální na hlavní stránce i v projektu.
  for (const cat of ["dobrovolnici", "uzivatele", "tickety", "statistiky", "obsah"]) {
    assert.ok(ADMIN_HTML.includes(`data-category="${cat}" data-nav="sam"`), cat);
  }
  for (const cat of ["prehled", "prepinace", "licence", "menu", "presmerovani"]) {
    assert.ok(ADMIN_HTML.includes(`data-category="${cat}" data-nav="project"`), cat);
  }
  for (const cat of ["bezpecnost", "nastaveni"]) {
    assert.ok(ADMIN_HTML.includes(`data-category="${cat}" data-nav="home"`), cat);
    assert.ok(ADMIN_HTML.includes(`data-category="${cat}" data-nav="project"`), cat);
  }
  assert.ok(ADMIN_HTML.includes('data-category="projekty" data-nav="home"'));
  assert.ok(ADMIN_HTML.includes('data-category="menu" data-nav="nonsam"'));
});

test("směrování: bez hashe výběr projektu, projektová sekce bez projektu neexistuje", () => {
  assert.ok(ADMIN_HTML.includes("function routeFromHash()"));
  assert.ok(ADMIN_HTML.includes('if (!hash || hash === "projekty") { clearProject(); viewMode = "home"; }'));
  assert.ok(ADMIN_HTML.includes('if (!currentProject) name = "projekty";'));
  assert.ok(ADMIN_HTML.includes(
    'var GLOBAL_CATEGORIES = ["provoz", "bezpecnost", "agenttokeny", "nastaveni", "napoveda"];'));
  assert.ok(ADMIN_HTML.includes("Nejdřív vyberte projekt na hlavní stránce."));
});
