// Audit struktury 16. 12. 2026: výběr projektu (CTRL-PROJECT-PICKER
// / CTRL-PROJECTS-LIST) má hledání a filtr stavu. Jen klientské
// zúžení už načtených projektů, žádné nové API ani data.
import test from "node:test";
import assert from "node:assert/strict";
import { ADMIN_HTML } from "../src/admin.mjs";

test("výběr projektu: hledání, filtr stavu, prázdný výsledek", () => {
  assert.ok(ADMIN_HTML.includes('id="projectSearch"'));
  assert.ok(ADMIN_HTML.includes('id="projectStatusFilter"'));
  assert.ok(ADMIN_HTML.includes('value="prepared">Připravené — neaktivní<'));
  assert.ok(ADMIN_HTML.includes("function projectMatchesFilter("));
  assert.ok(ADMIN_HTML.includes("Žádný projekt neodpovídá hledání a filtru stavu."));
  assert.ok(ADMIN_HTML.includes("Zobrazeno "));
  // Hledání bez diakritiky a napojení na překreslení karet.
  assert.ok(ADMIN_HTML.includes('normalize("NFD")'));
  assert.ok(ADMIN_HTML.includes(
    '["projectSearch", "projectStatusFilter"].forEach'));
  assert.ok(ADMIN_HTML.includes('addEventListener("input", renderProjectCards)'));
});

test("CMS shell: admin lišta, multisite menu, nástěnka a obsah", () => {
  // Jiří 16. 12. 2026 22:46: jako WordPress/Joomla administrace.
  for (const label of [
    'class="panel adminbar"', 'id="adminContext">Všechny projekty<',
    "Všechny projekty", "Projekty", "Projekt: <b",
    "Projekt", "Obsah", "Stránky webu",
    "Lidé a přístupy", "Přepínače funkcí", "Licence",
    "Uživatelé", "Podpora",
    "Administrace · 1.20.42",
  ]) assert.ok(ADMIN_HTML.includes(label), label);
  // Pevné menu: sekce, kterou projekt nemá, se nezobrazuje vůbec (1.20.39).
  assert.ok(ADMIN_HTML.includes(
    '\"id\":\"aplikace\",\"label\":\"Obsah aplikace a média\"'));
  assert.ok(ADMIN_HTML.includes(
    '\"id\":\"menu\",\"label\":\"Menu webu\"'));
});
