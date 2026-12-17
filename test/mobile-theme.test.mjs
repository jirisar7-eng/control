// Mobilní UX + vzhled (Jiří 15. 12. 2026 19:08–19:09):
// navigace bez ořezávání (hamburger + spodní navigace, mřížky
// místo vodorovného scrollu), velké dotykové cíle, tabulky jako
// karty, výchozí světlý vzhled a tmavý jen volitelně přepínačem.
import test from "node:test";
import assert from "node:assert/strict";
import { ADMIN_CSS, ADMIN_HTML, LOGIN_HTML } from "../src/admin.mjs";
import { VOLUNTEER_HTML } from "../src/volunteer.mjs";
import { WEB_ADMIN_HTML } from "../src/web-admin.mjs";

test("výchozí vzhled je světlý, tmavý jen přes data-theme", () => {
  assert.ok(!ADMIN_CSS.includes("prefers-color-scheme:dark"), "tmavý nesmí řídit systém");
  assert.ok(ADMIN_CSS.includes(':root[data-theme="dark"]'));
  assert.ok(ADMIN_CSS.includes("color-scheme:light;"));
  for (const html of [ADMIN_HTML, LOGIN_HTML, VOLUNTEER_HTML, WEB_ADMIN_HTML]) {
    assert.ok(html.includes("synthesis-control-theme"), "volba vzhledu se pamatuje");
    assert.ok(html.includes('class="themebtn"'), "přepínač vzhledu");
    assert.ok(html.includes("Tmavý vzhled"));
    assert.ok(html.includes("viewport-fit=cover"));
  }
});

test("mobil: hamburger, spodní navigace a mřížky bez ořezávání", () => {
  assert.ok(ADMIN_HTML.includes('id="menuBtn"'));
  assert.ok(ADMIN_HTML.includes('class="bottomnav"'));
  assert.ok(ADMIN_HTML.includes('id="bottomMenuBtn"'));
  assert.ok(ADMIN_CSS.includes(".sidebar .catnav{display:grid;grid-template-columns:1fr 1fr"));
  assert.ok(ADMIN_CSS.includes(".subnav{display:grid;grid-template-columns:1fr 1fr"));
  assert.ok(ADMIN_CSS.includes(".subnav.surfacenav{grid-template-columns:repeat(3,1fr)}"));
  assert.ok(!/\.catnav\{[^}]*overflow-x:auto/.test(ADMIN_CSS), "žádný vodorovný scroll navigace");
  assert.ok(ADMIN_CSS.includes("env(safe-area-inset-bottom)"));
  assert.ok(ADMIN_CSS.includes("min-height:60px"), "spodní navigace velký cíl");
  assert.ok(ADMIN_CSS.includes("min-height:56px"), "položky menu velký cíl");
  assert.ok(ADMIN_CSS.includes("font-size:16px"), "vstupy bez zoomu na mobilu");
});

test("mobil: tabulky jako karty s popisky", () => {
  assert.ok(ADMIN_CSS.includes("td::before{content:attr(data-label)"));
  assert.ok(ADMIN_CSS.includes("table,tbody,tr,td{display:block;width:100%}"));
});

test("profesionální design systém: tmavý sidebar, neutrální pozadí, karty", () => {
  assert.ok(ADMIN_CSS.includes("--sidebar:#0b1f19"), "tmavý sidebar");
  assert.ok(ADMIN_CSS.includes("--bg:#f5f6f8"), "neutrální světlé pozadí");
  assert.ok(ADMIN_CSS.includes("--accent:#047857"), "emerald akcent");
  assert.ok(ADMIN_CSS.includes("letter-spacing:-.02em"), "typografie nadpisů");
  assert.ok(ADMIN_CSS.includes(".panel>h2{padding-bottom:12px;border-bottom:1px solid var(--border)"));
  assert.ok(ADMIN_CSS.includes("scroll-margin-top:84px"), "sekce pod lepivou mobilní lištou");
});
