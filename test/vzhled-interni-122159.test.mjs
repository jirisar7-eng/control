import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CONTROL_VERSION } from "../src/verze.mjs";
import { CHAT_HTML, CHAT_LOGIN_HTML, CHAT_REGISTER_HTML, CHAT_MANIFEST } from "../src/chat-page.mjs";
import { COCKPIT_HTML } from "../src/cockpit-page.mjs";
import { BALICKY_HTML } from "../src/pravidla-prace.mjs";
import { ROZLOZENI_JS } from "../src/rozlozeni.mjs";

test("interni sluzby: svetly vychozi, prepinac pamatuje, zabloudili, verze jeden zdroj", () => {
  assert.equal(CONTROL_VERSION, "1.22.165");
  // Chat okno + prihlaseni: svetly vychozi (tmavy jen ulozena volba/system)
  for (const html of [CHAT_HTML, CHAT_LOGIN_HTML]) {
    assert.ok(html.includes("t==='dark'||(t==='system'"));
    assert.ok(!html.includes("t!=='dark'&&t!=='light')t=matchMedia"));
  }
  assert.ok(CHAT_HTML.includes("dataset.theme='light'"));
  assert.ok(!CHAT_HTML.includes("dataset.theme='dark';}"));
  assert.ok(JSON.parse(CHAT_MANIFEST).background_color === "#ffffff");
  // Chat prihlaseni: prepinac pred prihlasenim + pamatuje volbu
  assert.ok(CHAT_LOGIN_HTML.includes('id="themebtn"'));
  assert.ok(CHAT_LOGIN_HTML.includes("localStorage.setItem('synthesis-chat-theme',next)"));
  // Zabloudili + referrer + verejne projekty + verze
  assert.ok(CHAT_LOGIN_HTML.includes("Zabloudili jste?"));
  assert.ok(CHAT_LOGIN_HTML.includes("document.referrer"));
  assert.ok(CHAT_LOGIN_HTML.includes("https://tatovacesta.cz"));
  assert.ok(CHAT_LOGIN_HTML.includes("verze " + CONTROL_VERSION));
  assert.ok(CHAT_REGISTER_HTML.includes("Zabloudili jste?"));
  // Zadna spodni lista / prepinac rozlozeni pred prihlasenim
  assert.ok(ROZLOZENI_JS.includes("loginForm"));
  assert.ok(!CHAT_LOGIN_HTML.includes("rozlozeni-prepinac"));
  assert.ok(!CHAT_LOGIN_HTML.includes("rozlozeni-dolni"));
  // Cockpit stranka: svetla vychozi, tmavy prepinacem, verze
  assert.ok(COCKPIT_HTML.includes(":root{color-scheme:light"));
  assert.ok(COCKPIT_HTML.includes(':root[data-theme="dark"]'));
  assert.ok(COCKPIT_HTML.includes('class="themebtn"'));
  assert.ok(COCKPIT_HTML.includes('localStorage.setItem("synthesis-control-theme"'));
  assert.ok(COCKPIT_HTML.includes(CONTROL_VERSION));
  // Registr balicku (Soubory): svetly vychozi, ne podle systemu
  assert.ok(BALICKY_HTML.includes(":root{color-scheme:light;"));
  assert.ok(!BALICKY_HTML.includes("@media(prefers-color-scheme:dark)"));
  assert.ok(BALICKY_HTML.includes('class="themebtn"'));
  assert.ok(BALICKY_HTML.includes("verze " + CONTROL_VERSION));
  // Cockpit branding zdroj existuje a nese Zabloudili+referrer+prepinac
  const omylem = readFileSync(new URL("../cockpit-branding/omylem.html", import.meta.url), "utf8");
  const branding = readFileSync(new URL("../cockpit-branding/branding.css", import.meta.url), "utf8");
  assert.ok(omylem.includes("Zabloudili jste?") && omylem.includes("document.referrer"));
  assert.ok(omylem.includes("synthesis-cockpit-theme"));
  assert.ok(branding.includes("SYNTHESIS") && branding.includes("color-scheme: light"));
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  assert.equal(pkg.version, CONTROL_VERSION);
});
