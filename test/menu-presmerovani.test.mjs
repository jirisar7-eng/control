// Menu webu + Přesměrování napojené na backend API
// /v1/admin/projects/:productId/menus|redirects a rozcestník
// Obsah a aplikace (15. 12. 2026): plný CRUD v UI Controlu,
// poctivý stav oblastí Sama (scénáře/moduly/obrázky aktivit
// zatím nejdou), admin účty a nový projekt v Nastavení.
// Žádný zastaralý text o neexistenci API.
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { ADMIN_CSS, ADMIN_HTML } from "../src/admin.mjs";
import { WEB_ADMIN_HTML } from "../src/web-admin.mjs";
import { webBlocksScript } from "../src/cms.mjs";

const EMAIL = "admin-test@tatovacesta.cz";
const PW = "testovaci-heslo-menu-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";

test("sekce Menu, Přesměrování a Obsah a aplikace jsou v navigaci, kategoriích i hledání", () => {
  assert.ok(ADMIN_HTML.includes('data-tab-link="aplikace" data-section-link="obsah" data-sam-only="1">Obsah aplikace</button>'));
  assert.ok(ADMIN_HTML.includes('data-tab-link="menu" data-section-link="obsah">Menu webu</button>'));
  assert.ok(ADMIN_HTML.includes('data-tab-link="presmerovani" data-section-link="obsah">Přesměrování</button>'));
  assert.ok(ADMIN_HTML.includes('"statistiky", "obsah", "web", "menu", "presmerovani"'));
  // Menu a přesměrování jsou per projekt data Controlu — nejsou
  // omezené jen na Sama; rozcestník obsahu Sama ano.
  assert.ok(ADMIN_HTML.includes('id="menuBox" data-section="menu" hidden'));
  assert.ok(ADMIN_HTML.includes('id="redirectsBox" data-section="presmerovani" hidden'));
  assert.ok(ADMIN_HTML.includes('id="contentBox" data-section="obsah" data-project="sam"'));
  assert.ok(ADMIN_HTML.includes('["Menu webu"'));
  assert.ok(ADMIN_HTML.includes('["Přesměrování"'));
  assert.ok(ADMIN_HTML.includes('["Obsah a aplikace"'));
  assert.ok(ADMIN_HTML.includes('["Scénáře a moduly"'));
  assert.ok(ADMIN_HTML.includes('markReady("menuBox")'));
  assert.ok(ADMIN_HTML.includes('markReady("redirectsBox")'));
  assert.ok(ADMIN_HTML.includes('markReady("contentBox")'));
});

test("výběr projektu na hlavní stránce řídí menu i přesměrování, bez výběru žádný projekt", () => {
  assert.ok(ADMIN_HTML.includes('id="projectCards"'));
  assert.ok(!ADMIN_HTML.includes('id="projectSelect"'));
  assert.ok(ADMIN_HTML.includes("synthesis-control-project"));
  assert.ok(ADMIN_HTML.includes("menu webu a přesměrování"));
  assert.ok(ADMIN_HTML.includes("function effectiveProjectId()"));
  assert.ok(ADMIN_HTML.includes("function effectiveProjectId() { return currentProject; }"));
  assert.ok(ADMIN_HTML.includes('id="menuProjectLabel"'));
  assert.ok(ADMIN_HTML.includes('id="redirectProjectLabel"'));
  assert.ok(ADMIN_HTML.includes("loadMenuRedirects()"));
});

test("menu UI volá backend API: CRUD menu, položek i pořadí", () => {
  assert.ok(ADMIN_HTML.includes('"v1/admin/projects/"'));
  assert.ok(ADMIN_HTML.includes('projectApiPath("menus")'));
  assert.ok(ADMIN_HTML.includes('projectApiPath("redirects")'));
  for (const id of ["menuList", "menuState", "menuCreateForm", "menuKey",
    "menuName", "menuNewLang"]) {
    assert.ok(ADMIN_HTML.includes(`id="${id}"`), id);
  }
  assert.ok(ADMIN_HTML.includes('"/items"'));
  assert.ok(ADMIN_HTML.includes('"/items/order"'));
  assert.ok(ADMIN_HTML.includes('method: "PUT"'));
  assert.ok(ADMIN_HTML.includes('method: "PATCH"'));
  assert.ok(ADMIN_HTML.includes('method: "DELETE"'));
  assert.ok(ADMIN_HTML.includes("menu_item_too_deep"));
  assert.ok(ADMIN_HTML.includes("menu_item_has_children"));
  // Prvky stránek dál patří editoru webu (hluboký odkaz podle jazyka).
  assert.ok(ADMIN_HTML.includes('href="web-admin#menu-cs"'));
  assert.ok(ADMIN_HTML.includes('"web-admin#menu-" + lang'));
  assert.ok(ADMIN_HTML.includes("web.content.write / web.content.publish"));
  const script = webBlocksScript("wa");
  assert.ok(script.includes("#menu(?:-(cs|sk))?"));
  assert.ok(script.includes('wbFilter.kind = "nav"'));
  assert.ok(WEB_ADMIN_HTML.includes("#menu(?:-(cs|sk))?"));
});

test("přesměrování UI ukládá přes API, žádný zastaralý text", () => {
  assert.ok(!ADMIN_HTML.includes("API přesměrování zatím neexistuje"));
  assert.ok(!ADMIN_HTML.includes("nic se neuloží"));
  assert.ok(!ADMIN_HTML.includes("jen lokálně"));
  assert.ok(ADMIN_HTML.includes('id="redirectSaveBtn">Uložit přesměrování</button>'));
  assert.ok(!ADMIN_HTML.includes(
    '<button type="button" disabled title="API přesměrování'));
  for (const id of ["redirectSource", "redirectTarget", "redirectStatus",
    "redirectLang", "redirectNote", "redirectEnabled", "redirectList",
    "redirectState", "redirectCancelBtn"]) {
    assert.ok(ADMIN_HTML.includes(`id="${id}"`), id);
  }
  for (const status of ["301", "302", "307", "308"]) {
    assert.ok(ADMIN_HTML.includes(`value="${status}"`), status);
  }
  assert.ok(ADMIN_HTML.includes("redirect_loop"));
  assert.ok(ADMIN_HTML.includes("redirect_exists"));
  // UI nevolá špatné cesty bez projektu.
  assert.ok(!ADMIN_HTML.includes('"v1/admin/redirects"'));
  assert.ok(!ADMIN_HTML.includes('"v1/admin/menus"'));
});

test("přesměrování: lokální validace před uložením na server", () => {
  const start = ADMIN_HTML.indexOf("function validateRedirectDraft");
  const end = ADMIN_HTML.indexOf("function resetRedirectForm");
  assert.ok(start >= 0 && end > start);
  const validate = new Function(
    `${ADMIN_HTML.slice(start, end)}; return validateRedirectDraft;`)();
  assert.deepEqual(validate("/stara", "/nova", "301", "cs"), []);
  assert.deepEqual(validate("/stara", "https://example.cz/nova", "302", "sk"), []);
  assert.deepEqual(validate("/s", "/nova-stranka", "308", "all"), [],
    "písmeno s v cestě není mezera (escapování regexu)");
  assert.deepEqual(validate("/", "/nova", "301", "all"), [],
    "kořen backend povoluje, UI se před uložením zeptá na potvrzení");
  assert.ok(validate("stara", "/nova", "301", "cs").length > 0);
  assert.ok(validate("/a b", "/nova", "301", "cs").length > 0, "mezera v cestě");
  assert.ok(validate("/a?x=1", "/nova", "301", "cs").length > 0, "dotaz v cestě");
  assert.ok(validate("/../etc", "/nova", "301", "cs").length > 0, "traversal");
  assert.ok(validate("/a", "http://example.cz", "301", "cs").length > 0, "jen https");
  assert.ok(validate("/a", "//example.cz", "301", "cs").length > 0);
  assert.ok(validate("/a", "/a", "301", "cs").length > 0, "stejná adresa");
  assert.ok(validate("/a", "/b", "999", "cs").length > 0, "neznámý typ");
  assert.ok(validate("/a", "/b", "301", "de").length > 0, "neznámý jazyk");
  assert.ok(validate("", "", "301", "cs").length >= 2, "prázdný formulář");
});

test("rozcestník Obsah a aplikace: všechny oblasti, poctivé mezery", () => {
  for (const text of [
    "Obsah aplikace (novinky, články, ankety)",
    "Obrázky a média obsahu",
    "Scénáře tísňových hovorů",
    "Výukové moduly, světy a aktivity",
    "Obrázky aktivit a ilustrace se Samem",
    "Přepínače funkcí",
    "Licence a instalace",
    "Dobrovolníci",
    "Tickety a podněty",
    "Statistiky",
    "Web (stránky, prvky, layout)",
    "zatím nejde z Controlu",
    "app.content.write / app.content.publish",
    "žádné falešné ukládání se tu nenabízí",
  ]) {
    assert.ok(ADMIN_HTML.includes(text), text);
  }
  for (const target of ["prepinace", "licence", "dobrovolnici",
    "tickety", "statistiky", "menu", "presmerovani"]) {
    assert.ok(ADMIN_HTML.includes(`data-goto="${target}"`), target);
  }
});

test("admin účty, oprávnění k projektům a nový projekt mají UI", () => {
  for (const id of ["adminAccountsList", "adminAccountsState",
    "newProjectForm", "newProjectId", "newProjectName",
    "newProjectEntitlements", "newProjectFeatures", "newProjectBtn"]) {
    assert.ok(ADMIN_HTML.includes(`id="${id}"`), id);
  }
  assert.ok(ADMIN_HTML.includes('api("v1/admin/admin-accounts")'));
  assert.ok(ADMIN_HTML.includes('"/project-access"'));
  assert.ok(ADMIN_HTML.includes('api("v1/admin/products", {'));
  assert.ok(ADMIN_HTML.includes("Vlastní oprávnění si změnit nemůžete"));
  assert.ok(ADMIN_HTML.includes("jen neomezený administrátor"));
});

test("mobil a světlý výchozí vzhled nových sekcí", () => {
  assert.ok(ADMIN_CSS.includes("color-scheme:light;"));
  assert.ok(!ADMIN_CSS.includes("prefers-color-scheme:dark"));
  assert.ok(ADMIN_CSS.includes(".formgrid{grid-template-columns:1fr}"));
  assert.ok(ADMIN_CSS.includes(".btnlink{width:100%;min-height:56px"));
  assert.ok(ADMIN_CSS.includes(".menu-item{"));
  assert.ok(ADMIN_CSS.includes(".subform{"));
  assert.ok(ADMIN_CSS.includes(".checkrow{"));
});

test("server: UI cesty menu/přesměrování fungují se session a CSRF, audit", async () => {
  const app = createApp({ dbPath: ":memory:", cookieSecure: false });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const req = async (path, { method = "GET", body, cookie, csrf } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        ...(cookie ? { cookie } : {}),
        ...(csrf ? { "x-csrf-token": csrf } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, json: await res.json().catch(() => null),
      headers: res.headers };
  };
  try {
    await createOrResetAdminUser(app.db, EMAIL, PW, { scryptParams: FAST });
    const login = await req("/v1/admin/login", {
      method: "POST", body: { email: EMAIL, password: PW },
    });
    assert.equal(login.status, 200);
    const cookie = (login.headers.get("set-cookie") || "").split(";")[0];
    const csrf = login.json.csrfToken;
    assert.ok(cookie.includes("control_session="));
    assert.ok(csrf);

    const admin = await fetch(`${base}/admin`, { headers: { cookie } });
    assert.equal(admin.status, 200);
    const html = await admin.text();
    assert.ok(html.includes('data-section-link="obsah"'));
    assert.ok(html.includes('data-tab-link="menu"'));
    assert.ok(html.includes('data-tab-link="presmerovani"'));
    assert.ok(!html.includes("API přesměrování zatím neexistuje"));

    // Stejné cesty, jaké volá UI (projectApiPath).
    const menusPath = `/v1/admin/projects/${SAM}/menus`;
    const redirectsPath = `/v1/admin/projects/${SAM}/redirects`;
    const menu = await req(menusPath, {
      method: "POST", cookie, csrf,
      body: { key: "hlavni", name: "Hlavní menu", lang: "cs" },
    });
    assert.equal(menu.status, 201, JSON.stringify(menu.json));
    const menuId = menu.json.menu.id;
    const item1 = await req(`${menusPath}/${menuId}/items`, {
      method: "POST", cookie, csrf, body: { label: "Domů", url: "/" },
    });
    const item2 = await req(`${menusPath}/${menuId}/items`, {
      method: "POST", cookie, csrf,
      body: { label: "Pro rodiče", url: "/rodice", target: "_blank" },
    });
    assert.equal(item1.status, 201);
    assert.equal(item2.status, 201);
    const order = await req(`${menusPath}/${menuId}/items/order`, {
      method: "PUT", cookie, csrf,
      body: { itemIds: [item2.json.item.id, item1.json.item.id] },
    });
    assert.equal(order.status, 200);
    const list = await req(menusPath, { cookie });
    assert.equal(list.json.menus.length, 1);
    assert.equal(list.json.menus[0].items.length, 2);

    const redirect = await req(redirectsPath, {
      method: "POST", cookie, csrf,
      body: {
        sourcePath: "/stara-stranka", targetUrl: "/nova-stranka",
        statusCode: 301, lang: "all", note: "test", enabled: true,
      },
    });
    assert.equal(redirect.status, 201, JSON.stringify(redirect.json));
    const redirectId = redirect.json.redirect.id;
    const disabled = await req(`${redirectsPath}/${redirectId}`, {
      method: "PATCH", cookie, csrf, body: { enabled: false },
    });
    assert.equal(disabled.json.redirect.enabled, false);
    const redirects = await req(redirectsPath, { cookie });
    assert.equal(redirects.json.redirects.length, 1);
    assert.equal((await req(`${redirectsPath}/${redirectId}`, {
      method: "DELETE", cookie, csrf,
    })).status, 200);

    // Admin účty + nový projekt (UI v Nastavení).
    const accounts = await req("/v1/admin/admin-accounts", { cookie });
    assert.equal(accounts.status, 200);
    assert.equal(accounts.json.accounts[0].email, EMAIL);
    assert.equal(accounts.json.accounts[0].projectScope, "all");
    const project = await req("/v1/admin/products", {
      method: "POST", cookie, csrf,
      body: {
        productId: "NOVY_PROJEKT_UI", name: "Nový projekt UI",
        entitlements: ["novy.core"],
        features: [{ key: "beta", name: "Beta", sensitive: true }],
      },
    });
    assert.equal(project.status, 201, JSON.stringify(project.json));
    // Menu nového projektu je prázdné, ne data Sama.
    const newMenus = await req(
      "/v1/admin/projects/NOVY_PROJEKT_UI/menus", { cookie });
    assert.deepEqual(newMenus.json.menus, []);

    // Audit každé mutace.
    const actions = app.db.prepare(
      "SELECT action FROM audit ORDER BY id").all().map((r) => r.action);
    for (const action of ["menu_created", "menu_item_created",
      "menu_items_reordered", "redirect_created", "redirect_updated",
      "redirect_deleted", "product_created"]) {
      assert.ok(actions.includes(action), action);
    }
    // Špatná cesta bez projektu dál 404.
    assert.equal((await req("/v1/admin/redirects", { cookie })).status, 404);
  } finally {
    await app.close();
  }
});
