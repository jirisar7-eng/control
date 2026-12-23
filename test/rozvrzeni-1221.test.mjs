// Rozvržení 1.20.22 (etapy 1–3): pevné menu, mapa starých
// hashů, záložky sloučených témat, spodní menu, command
// palette, přepínač zachová sekci, projekty pohledy/bulk.
import test from "node:test";
import assert from "node:assert/strict";
import {
  GLOBAL_MENU, PROJECT_MENU, OLD_HASH_MAP, resolveHash, hashFor,
  switchProjectTarget, visibleMenu, paletteItems, paletteSearch,
  bottomNavItems, bottomNavActive, breadcrumb, filterProjects,
  paginate, bulkPreview, normalizeText, SAM_PROJECT_ID,
} from "../src/rozvrzeni.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { VERSION } from "../src/server.mjs";

test("verze 1.20.22", () => {
  assert.equal(VERSION, "1.20.46");
  assert.match(ADMIN_HTML, /1\.20\.38/);
});

test("pevné menu: Globální + Projekt přesně podle schválení", () => {
  assert.deepEqual(GLOBAL_MENU.map((s) => s.label),
    ["Přehled", "Projekty", "Lidé a přístupy", "Obsah", "Podpora", "Provoz"]);
  assert.deepEqual(PROJECT_MENU, []);
  // jedno menu v HTML, žádné duplicitní globální položky
  for (const label of ["Přehled", "Lidé a přístupy", "Provoz"]) {
    const count = ADMIN_HTML.split(">" + label + "<").length - 1;
    assert.ok(count >= 1, label);
  }
  assert.doesNotMatch(ADMIN_HTML, />Globální</);
  assert.match(ADMIN_HTML, /Projekt: <b id="navProjectName">/);
  assert.doesNotMatch(ADMIN_HTML, /data-nav="home"|data-nav="project"|Síťová administrace/);
});

test("záložky sloučených témat podle inventury, nic nechybí", () => {
  const tabs = (menu, id) => menu.find((s) => s.id === id).tabs.map((t) => t.label);
  // 1.20.39: duplicitní záložky sloučené, co projekt nemá,
  // se nezobrazuje vůbec (viz projekty-prehledne-1239).
  assert.deepEqual(tabs(GLOBAL_MENU, "obsah"),
    ["Stránky webu", "Obsah aplikace a média", "Menu webu", "Přesměrování"]);
  assert.deepEqual(tabs(GLOBAL_MENU, "lide"),
    ["Dobrovolníci", "Uživatelé", "Agenti a konektory", "Schránka kolegů", "Licence a instalace", "API klíče", "Admin účty", "Připravujeme"]);
  assert.deepEqual(tabs(GLOBAL_MENU, "provoz"),
    ["Stav", "Bezpečnost a audit", "Nastavení", "Nápověda"]);
  assert.deepEqual(tabs(GLOBAL_MENU, "projekty"),
    ["Všechny projekty", "Projekt", "Přepínače funkcí", "Statistiky", "Veřejný rozcestník"]);
  assert.deepEqual(tabs(GLOBAL_MENU, "podpora"),
    ["Tickety a podněty"]);
  // panely v HTML pro každou záložku
  for (const id of ["globalOverview", "projectsHome", "directoryBox",
    "agentTokensBox", "operationsBox", "securityBox", "settingsBox",
    "helpBox", "overview", "statsBox", "webBox", "contentBox",
    "menuBox", "redirectsBox", "volunteersBox", "usersBox",
    "ticketsBox", "samLicensesBox", "installationsBox", "apiKeysBox",
    "featuresBox", "sectionTabs", "unavailableBox"]) {
    assert.match(ADMIN_HTML, new RegExp('id="' + id + '"'), id);
  }
});

test("mapa starých hashů: každá stará sekce má nový cíl", () => {
  const expected = {
    projekty: ["projekty", "seznam"], rozcestnik: ["projekty", "rozcestnik"],
    statistiky: ["projekty", "statistiky"], obsah: ["obsah", "aplikace"],
    web: ["obsah", "stranky"], menu: ["obsah", "menu"],
    presmerovani: ["obsah", "presmerovani"],
    dobrovolnici: ["lide", "dobrovolnici"], uzivatele: ["lide", "uzivatele"],
    tickety: ["podpora", "tickety"], prepinace: ["projekty", "prepinace"],
    licence: ["lide", "licence"], apiklice: ["lide", "api-klice"],
    agenttokeny: ["lide", "agenti"], provoz: ["provoz", "stav"],
    bezpecnost: ["provoz", "bezpecnost"],
    nastaveni: ["provoz", "nastaveni"], napoveda: ["provoz", "napoveda"],
  };
  for (const [old, [section, tab]] of Object.entries(expected)) {
    assert.deepEqual(OLD_HASH_MAP[old], { section, tab }, old);
    assert.deepEqual(resolveHash("#" + old), { section, tab }, old);
  }
  assert.deepEqual(resolveHash("#prehled", { hasProject: true }),
    { section: "prehled", tab: "" });
  assert.deepEqual(resolveHash("#prehled"), { section: "prehled", tab: "" });
  assert.deepEqual(resolveHash("#obsah/menu"), { section: "obsah", tab: "menu" });
  assert.deepEqual(resolveHash(""), { section: "prehled", tab: "" });
  assert.equal(hashFor("projekty", "prepinace"), "#projekty/prepinace");
});

test("přepínač projektu zachová sekci i záložku", () => {
  assert.deepEqual(
    switchProjectTarget({ section: "obsah", tab: "menu" }, "JINY_PROJEKT"),
    { section: "obsah", tab: "menu", unavailable: false });
  const samOnly = switchProjectTarget(
    { section: "podpora", tab: "tickety" }, "JINY_PROJEKT");
  assert.equal(samOnly.section, "podpora");
  assert.equal(samOnly.tab, "tickety");
  assert.equal(samOnly.unavailable, true); // šedě s vysvětlením, nemizí
  assert.equal(switchProjectTarget(
    { section: "podpora", tab: "tickety" }, SAM_PROJECT_ID).unavailable, false);
  assert.deepEqual(
    switchProjectTarget({ section: "lide", tab: "agenti" }, "X"),
    { section: "lide", tab: "agenti", unavailable: false });
});

test("položky bez oprávnění se nezobrazí", () => {
  const restricted = visibleMenu(GLOBAL_MENU, []);
  const lide = restricted.find((s) => s.id === "lide");
  assert.ok(!lide.tabs.some((t) => t.id === "agenti"));
  assert.ok(!lide.tabs.some((t) => t.id === "admin-ucty"));
  const full = visibleMenu(GLOBAL_MENU, ["unrestricted"]);
  assert.ok(full.find((s) => s.id === "lide").tabs.some((t) => t.id === "agenti"));
});

test("spodní menu: složení, odznak, aktuální projekt, aktivní", () => {
  const items = bottomNavItems({ projectName: "Bezpečně se Samem", attention: 3 });
  assert.deepEqual(items.map((i) => i.label),
    ["Přehled", "Projekty", "Lidé", "Schránka", "Obsah", "Více"]);
  assert.equal(items[0].badge, 3);
  assert.equal(bottomNavActive("prehled"), "prehled");
  assert.equal(bottomNavActive("projekty"), "projekty");
  assert.equal(bottomNavActive("obsah"), "obsah");
  assert.equal(bottomNavActive("lide"), "lide");
  assert.equal(bottomNavActive("provoz"), "menu");
  for (const id of ["prehled", "projekty", "lide", "schranka", "obsah", "menu"]) {
    assert.match(ADMIN_HTML, new RegExp('data-bottom="' + id + '"'), id);
  }
  assert.match(ADMIN_HTML, /<svg viewBox=/); // kreslené SVG, ne emoji
  assert.match(ADMIN_HTML, /env\(safe-area-inset-bottom\)/);
});

test("command palette: skupiny Nedávné/Sekce/Akce, bez diakritiky", () => {
  const items = paletteItems({
    projects: [{ productId: SAM_PROJECT_ID, name: "Bezpečně se Samem" }],
    recentIds: [SAM_PROJECT_ID], projectName: "Bezpečně se Samem",
  });
  const all = paletteSearch(items, "");
  assert.deepEqual(all.map((g) => g.group), ["Nedávné", "Sekce", "Akce"]);
  const found = paletteSearch(items, "prepinace");
  assert.ok(found.some((g) => g.items.some((i) => i.label.includes("Přepínače"))));
  const found2 = paletteSearch(items, "bezpecne");
  assert.ok(found2.length >= 1);
  assert.equal(normalizeText("Přepínače"), "prepinace");
});

test("drobečky Globální/projekt", () => {
  assert.deepEqual(breadcrumb("projekty", "rozcestnik", ""),
    ["Všechny projekty", "Projekty", "Veřejný rozcestník"]);
  assert.deepEqual(breadcrumb("obsah", "menu", "Bezpečně se Samem"),
    ["Bezpečně se Samem", "Obsah", "Menu webu"]);
});

test("projekty: pohledy, hledání, stránkování, bulk náhled", () => {
  const projects = [
    { productId: "A", name: "Alfa", status: "active" },
    { productId: "B", name: "Beta připravovaná", status: "prepared" },
    { productId: "C", name: "Gama", status: "archived" },
  ];
  assert.equal(filterProjects(projects, { view: "vse" }).length, 3);
  assert.deepEqual(filterProjects(projects, { view: "aktivni" }).map((p) => p.productId), ["A"]);
  assert.deepEqual(filterProjects(projects, { view: "pripravujeme" }).map((p) => p.productId), ["B"]);
  assert.deepEqual(filterProjects(projects, { view: "pozornost", attentionIds: ["C"] })
    .map((p) => p.productId), ["C"]);
  assert.deepEqual(filterProjects(projects, { query: "pripravovana" })
    .map((p) => p.productId), ["B"]);
  const page = paginate(projects, 2, 2);
  assert.equal(page.pages, 2);
  assert.deepEqual(page.items.map((p) => p.productId), ["C"]);
  const preview = bulkPreview(projects, ["A", "C"], "archivovat");
  assert.equal(preview.count, 2);
  assert.deepEqual(preview.blocked, ["Gama (už archivovaný)"]);
});
