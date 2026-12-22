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
    'class="panel adminbar"', 'id="adminContext">Globální<',
    "Globální", "Projekty", "Projekt: <span",
    "Nástěnka projektu", "Obsah", "Stránky webu",
    "Licence a klíče", "Přepínače funkcí", "Licence",
    "Uživatelé a účty", "Podpora",
    "Administrace · 1.20.25",
  ]) assert.ok(ADMIN_HTML.includes(label), label);
  // Pevné menu: sekce, kterou projekt nemá, je šedě s vysvětlením.
  assert.ok(ADMIN_HTML.includes(
    'data-tab-link="aplikace" data-section-link="obsah" data-sam-only="1">Obsah aplikace</button>'));
  assert.ok(ADMIN_HTML.includes(
    'data-tab-link="menu" data-section-link="obsah">Menu webu</button>'));
});
