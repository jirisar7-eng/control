// Etapa 1 návrhu Controlu (Jiří 15. 12. 2026 21:30):
// pozornost a oznámení na hlavní stránce, nedávná aktivita,
// nabídka účtu v hlavičce, drobečková navigace vč. sekce.
// Jen existující data, žádná nová osobní data v oznámeních.
import test from "node:test";
import assert from "node:assert/strict";
import { ADMIN_HTML } from "../src/admin.mjs";

test("hlavní stránka: vyžaduje pozornost, centrum oznámení, nedávná aktivita", () => {
  assert.ok(ADMIN_HTML.includes('id="homeAttentionTitle">Vyžaduje pozornost<'));
  assert.ok(ADMIN_HTML.includes('id="notificationList"'));
  assert.ok(ADMIN_HTML.includes('id="notificationsTitle">Centrum oznámení<'));
  assert.ok(ADMIN_HTML.includes('id="recentActivity"'));
  assert.ok(ADMIN_HTML.includes("Nedávná aktivita"));
  assert.ok(ADMIN_HTML.includes("žádná nová osobní data"));
  assert.ok(ADMIN_HTML.includes("function attentionItems()"));
  assert.ok(ADMIN_HTML.includes("function renderHomeAttention()"));
  assert.ok(ADMIN_HTML.includes("function loadHomeAttention()"));
  // Existující API, žádné nové endpointy pro oznámení.
  assert.ok(ADMIN_HTML.includes('api("v1/admin/sam/overview")'));
  assert.ok(ADMIN_HTML.includes('api("v1/admin/audit?limit=20")'));
  assert.ok(!ADMIN_HTML.includes("v1/admin/notifications"));
});

test("pozornost: čekající položky Sama a zapnuté citlivé funkce, otevření do projektu", () => {
  for (const key of ["licenseRequestsPending", "profileLimitRequestsPending",
    "volunteerAgreementsPending", "ticketsNew", "ticketsInProgress",
    "feedbackPending", "commsReportsOpen", "contentInReview"]) {
    assert.ok(ADMIN_HTML.includes("n." + key), key);
  }
  assert.ok(ADMIN_HTML.includes("Citlivá funkce zapnutá nad výchozí stav: "));
  assert.ok(ADMIN_HTML.includes("f.sensitive && f.enabled && !f.defaultEnabled"));
  assert.ok(ADMIN_HTML.includes("openProject(item.projectId, item.category)"));
  // Samův přehled jen pro účet s oprávněním k projektu Sama.
  assert.ok(ADMIN_HTML.includes("function samAccessible()"));
  assert.ok(ADMIN_HTML.includes("if (samAccessible()) {"));
});

test("nedávná aktivita bez osobních údajů: žádné aktéry, cíle ani detaily", () => {
  const start = ADMIN_HTML.indexOf("function renderHomeAttention()");
  const end = ADMIN_HTML.indexOf("function loadHomeAttention()", start);
  const body = ADMIN_HTML.slice(start, end);
  assert.ok(body.includes("AUDIT_ACTION_LABELS[a.action]"));
  assert.ok(!body.includes("a.actor"), "aktér se nesmí zobrazit");
  assert.ok(!body.includes("a.detail"), "detail se nesmí zobrazit");
  assert.ok(!body.includes("d.target"), "cíl se nesmí zobrazit");
  assert.ok(!body.includes("email"), "e-mail se nesmí zobrazit");
});

test("nabídka účtu v hlavičce a počet oznámení", () => {
  assert.ok(ADMIN_HTML.includes('id="accountBtn"'));
  assert.ok(ADMIN_HTML.includes('id="accountMenu"'));
  assert.ok(ADMIN_HTML.includes('data-account-action="heslo"'));
  assert.ok(ADMIN_HTML.includes('data-account-action="nastaveni"'));
  assert.ok(ADMIN_HTML.includes('data-account-action="bezpecnost"'));
  assert.ok(ADMIN_HTML.includes('id="logout"'));
  assert.ok(ADMIN_HTML.includes('id="notificationsBtn"'));
  assert.ok(ADMIN_HTML.includes('id="notificationsCount"'));
  assert.ok(ADMIN_HTML.includes("function setAccountMenu(open)"));
});

test("drobečková navigace vč. sekce a globálního nastavení", () => {
  assert.ok(ADMIN_HTML.includes('id="breadcrumbSection"'));
  assert.ok(ADMIN_HTML.includes('id="breadcrumbSep2"'));
  assert.ok(ADMIN_HTML.includes("var CATEGORY_LABELS = {"));
  assert.ok(ADMIN_HTML.includes("CATEGORY_LABELS[currentCategory]"));
  assert.ok(ADMIN_HTML.includes('"Globální nastavení"'));
  assert.ok(ADMIN_HTML.includes('aria-label="Drobečková navigace"'));
});
