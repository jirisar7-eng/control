import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ROZLOZENI_CSS, ROZLOZENI_JS } from "../src/rozlozeni.mjs";
test("prepinac jen prihlasene stranky, tlacitka ne obri", () => {
  assert.ok(ROZLOZENI_JS.includes('querySelector(".shell,.main")'));
  assert.ok(ROZLOZENI_CSS.includes("width:auto!important"));
});
test("dobrovolnik email potvrzeni a rozhodnuti", () => {
  const s = readFileSync(new URL("../src/server.mjs", import.meta.url), "utf8");
  assert.ok(s.includes("děkujeme za registraci"));
  assert.ok(s.includes("volunteer_registration_mail"));
  assert.ok(s.includes("volunteer_decision_mail"));
});
