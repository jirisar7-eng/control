import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const admin = readFileSync(new URL("../src/admin.mjs", import.meta.url), "utf8");
const novy = readFileSync(new URL("../src/novy-control.mjs", import.meta.url), "utf8");
test("audit 19865 opravy", () => {
  assert.ok(admin.includes("Přihlášení vypršelo. Stránka zůstává otevřená"));
  assert.ok(admin.includes('var dark=false;if(t==="dark")'));
  assert.ok(admin.includes(':root[data-theme="dark"] .mailbox-automat'));
  assert.ok(admin.includes('n.id === "samSettingsWrap") n.hidden = false'));
  assert.ok(admin.includes("Práce — Schránka") && admin.includes("Můj profil"));
  assert.ok(novy.includes("Fronta úkolů") && novy.includes("x.activatedAt"));
  assert.ok(novy.includes("norm(x.title)===nq"));
});
