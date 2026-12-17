// Noční QA 17. 12. 2026 00:30: opravy rozložení ze screenshotů
// všech sekcí (mobil 390px + desktop). Jen CSS/markup, žádná
// změna funkcí, RBAC, prepared ani citlivých přepínačů.
import test from "node:test";
import assert from "node:assert/strict";
import { ADMIN_CSS, ADMIN_HTML } from "../src/admin.mjs";

test("QA: mobilní lišta s popisky, bez oříznutého kontextu", () => {
  assert.ok(ADMIN_CSS.includes(".adminbar .admincontext{display:none}"));
  assert.ok(ADMIN_CSS.includes(".adminbar .btnlabel{display:block;font-size:.68rem"));
  assert.ok(ADMIN_CSS.includes(".adminbar #breadcrumbProject,.adminbar #breadcrumbSep{display:none!important}"));
  assert.ok(ADMIN_HTML.includes('class="accountcaret"'));
  assert.ok(ADMIN_HTML.includes('<span class="btnlabel">Účet</span>'));
  // Aria popisky tlačítek lišty zůstávají.
  for (const label of ["Nabídka účtu", "Hledat v administraci (příkazová paleta)",
    "Otevřít nápovědu", "Otevřít centrum oznámení na hlavní stránce"]) {
    assert.ok(ADMIN_HTML.includes(`aria-label="${label}"`), label);
  }
});

test("QA: žádné horizontální přetečení ze sr-only selectu", () => {
  assert.ok(ADMIN_CSS.includes("select.sr-only,input.sr-only{width:1px!important"));
  assert.ok(ADMIN_CSS.includes("body{overflow-x:clip}"));
});

test("QA: rovné akce karet, pozornost, limity, cíle", () => {
  assert.ok(ADMIN_CSS.includes(".projectcard .row>button{flex:1 1 0;min-height:52px"));
  assert.ok(ADMIN_CSS.includes(".item-card .row>button{flex:1 1 140px"));
  assert.ok(ADMIN_CSS.includes(".tasks li{flex-direction:column;align-items:stretch}"));
  assert.ok(ADMIN_CSS.includes(".limitrow{display:grid"));
  assert.ok(ADMIN_HTML.includes('"row limitrow"'));
  assert.ok(ADMIN_HTML.includes('"limitfield"'));
  assert.ok(ADMIN_CSS.includes(".switch{width:64px;height:44px;min-height:44px}"));
  assert.ok(ADMIN_CSS.includes("input[type=checkbox],input[type=radio]{width:24px;height:24px;min-height:0"));
});

test("QA: sticky CTA na mobilu nepřekrývá formulář", () => {
  assert.ok(ADMIN_CSS.includes(".formactions{position:static}"));
  // Desktop sticky zůstává.
  assert.ok(ADMIN_CSS.includes(".formactions{position:sticky"));
});
