// Vlna 1.22.148: nový Control podle šablony
// novy-control-nahled (Jiří 30. 12. 2026 21:35).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NOVY_CONTROL_HTML } from "../src/novy-control.mjs";
import { CTRL_UI_ITEMS } from "../src/ctrl-ui-registry.mjs";
import { OPENAPI_ROUTES, openApiDocument } from "../src/openapi.mjs";
import { CHANGELOG } from "../src/help.mjs";

const html = NOVY_CONTROL_HTML;
const pkg = JSON.parse(readFileSync(
  new URL("../package.json", import.meta.url), "utf8"));

test("verze 1.22.170 všude", () => {
  assert.equal(pkg.version, "1.22.170");
  assert.equal(CHANGELOG[0].version, "1.22.170");
  const server = readFileSync(new URL("../src/server.mjs",
    import.meta.url), "utf8");
  assert.match(server, /export const VERSION = CONTROL_VERSION/);
});

test("light režim skutečně existuje a přepíná se", () => {
  assert.match(html, /html\[data-theme="light"\]/);
  assert.match(html, /--bg:#f4f7fb/);
  assert.match(html, /--bg:#0d1219/);
  assert.match(html, /synthesis-control-theme/);
  assert.match(html, /prefers-color-scheme: dark/);
  assert.match(html, /id="themeBtn"/);
  assert.match(html, /color-scheme" content="dark light"/);
  // žádný bílý text natvrdo v novém CSS
  const css = html.split("<style>")[1].split("</style>")[0];
  assert.doesNotMatch(css, /color:#fff(?!;background)/);
  assert.doesNotMatch(css, /color:\s*white/);
});

test("šablona: sidebar, spodní navigace, topbar, karty", () => {
  assert.match(html, /grid-template-columns:220px/);
  assert.match(html, /@media \(max-width:899px\)/);
  assert.match(html, /height:57px/);
  assert.match(html, /jeden domov každé funkce/);
  assert.match(html, /Stav VPS/);
  assert.match(html, /id="bellBtn"/);
  assert.match(html, /Brána: otevřená/);
  assert.match(html, /border-radius:8px;padding:10px 12px/);
  assert.match(html, /font-size:13px/);
  assert.match(html, /h1\{font-size:18px/);
  assert.match(html, /--people:#7dbcec/);
  assert.match(html, /--ai:#c9abf2/);
  assert.match(html, /--green:#3ecf9b/);
  assert.match(html, /--yellow:#e8b34b/);
  assert.match(html, /--red:#e66a6a/);
  assert.match(html, /\.gap\{border:1px dashed/);
});

test("ikony místo písmenných dlaždic, badge počtů", () => {
  assert.doesNotMatch(html, /\["prehled","P"/);
  assert.doesNotMatch(html, /\["prace","U"/);
  assert.match(html, /var ICONS=\{/);
  assert.match(html, /navbadge/);
  assert.match(html, /bellbadge/);
  assert.match(html, /mod-ico/);
  // brand se nedubluje v drobečkách
  assert.doesNotMatch(html, /brand-full/);
  assert.match(html, /id="crumbPrefix">Control</);
});

test("Přehled podle šablony, žádný projekt globálně", () => {
  assert.match(html, /el\("h1","Přehled"\)/);
  assert.match(html, /Vyžaduje pozornost/);
  assert.match(html, /Můj týden/);
  assert.match(html, /Aktualizováno /);
  assert.doesNotMatch(html, /Stav služeb & Brány/);
  assert.doesNotMatch(html, /Alias vrstva/);
  assert.doesNotMatch(html, /v tabulce AI/);
  assert.doesNotMatch(html, /3215/);
  // technický registr jen Pro AI
  assert.match(html, /ai-only/);
  assert.match(html, /Parita funkcí a registr/);
  // souhrn bez jmen projektů
  assert.match(html, /jména až uvnitř projektu/);
});

test("tablet topbar bez zalomení, mobil podle šablony", () => {
  assert.match(html, /\.topbar\{display:flex;[^}]*flex-wrap:nowrap/);
  assert.match(html, /@media \(max-width:700px\)/);
  assert.match(html, /\.topbrand\{display:block;flex/);
  assert.match(html, /Hledat funkci, projekt, úkol, člověka…/);
});

test("registr CTRL-UI-7055 až 7060 a OpenAPI", () => {
  for (const id of ["CTRL-UI-7055", "CTRL-UI-7056",
    "CTRL-UI-7057", "CTRL-UI-7058", "CTRL-UI-7059",
    "CTRL-UI-7060"]) {
    const item = CTRL_UI_ITEMS.find((x) => x.id === id);
    assert.ok(item, id);
    assert.match(item.status, /1\.22\.148/);
    assert.ok(item.page && item.endpoint, id);
  }
  const overview = OPENAPI_ROUTES.find((r) =>
    r.path === "/v1/admin/overview");
  assert.match(overview.summary, /CTRL-UI-7055/);
  const doc = openApiDocument();
  assert.ok(doc.paths["/v1/admin/overview"]);
  assert.ok(doc.paths["/v1/admin/operations"]);
});

test("disk patičky z živého VPS endpointu 1.22.149", () => {
  assert.match(html, /v1\/admin\/vps/);
  assert.match(html, /diskDfPercent/);
  const item = CTRL_UI_ITEMS.find((x) => x.id === "CTRL-UI-7061");
  assert.ok(item); assert.match(item.status, /1\.22\.149/);
});

test("mobil zjednodušený, ale kompletní 1.22.153", () => {
  assert.match(html, /Mobil zjednodušený, ale kompletní/);
  assert.match(html, /\.g4\.stats\{grid-template-columns:1fr\}/);
  assert.match(html, /\.week\{grid-template-columns:1fr/);
  assert.match(html, /body\[data-project="1"\] \.crumbs/);
  assert.match(html, /999\+/);
  const item = CTRL_UI_ITEMS.find((x) => x.id === "CTRL-UI-7062");
  assert.ok(item); assert.match(item.status, /1.22.153/);
});

test("klientský JS je syntakticky platný", () => {
  const js = html.split("<script>")[2].split("</script>")[0];
  assert.doesNotThrow(() => new Function(js));
});
