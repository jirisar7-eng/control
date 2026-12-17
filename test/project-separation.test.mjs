/** Oddělení projektů + menu editor a přesměrování (15. 12. 2026):
 * per-projekt oprávnění admin účtů (přepínače/licence/audit
 * filtrované serverově, obsah/dobrovolníci jen projekt Sama),
 * CRUD menu a přesměrování s validací, auditem a CSRF/session.
 * Testovací hesla nejsou skutečná. */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { createAdmin } from "../src/create-admin.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";

const ADMIN_TOKEN = "test-admin-token-projekty";
const SUPER = "super-test@tatovacesta.cz";
const LIMITED = "omezeny-test@tatovacesta.cz";
const PW = "testovaci-heslo-projekty-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";
const OTHER = "DALSI_PROJEKT";

async function start() {
  const app = createApp({ dbPath: ":memory:", adminToken: ADMIN_TOKEN });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, cookie, csrf, token } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...(token ? { "x-control-admin-token": token } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* CSV */ }
  return { status: res.status, json, text };
}
async function login(base, email) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PW }),
  });
  const setCookie = res.headers.get("set-cookie");
  return {
    status: res.status,
    json: await res.json().catch(() => null),
    cookie: setCookie ? setCookie.split(";")[0] : null,
  };
}
async function activate(base, productId, n) {
  const r = await req(base, "/v1/installations/activate", {
    method: "POST",
    body: {
      productId,
      installationId: `123e4567-e89b-42d3-a456-42661417400${n}`,
      appVersion: "1.20.6",
      platform: "web",
    },
  });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return r.json.license.licenseId;
}
// Superadmin + omezený admin jen na DALSI_PROJEKT + licence obou.
async function fixture() {
  const { app, base } = await start();
  const created = await req(base, "/v1/admin/products", {
    method: "POST", token: ADMIN_TOKEN,
    body: {
      productId: OTHER, name: "Další projekt Synthesis",
      entitlements: ["dalsi.core"],
      features: [{ key: "beta", name: "Beta", defaultEnabled: false, sensitive: false }],
    },
  });
  assert.equal(created.status, 201);
  const superUser = await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: FAST });
  const limitedUser = await createOrResetAdminUser(app.db, LIMITED, PW, { scryptParams: FAST });
  setAdminProjectAccess(app.db, limitedUser.id, "restricted", [OTHER], "test");
  const samLicense = await activate(base, SAM, 1);
  const otherLicense = await activate(base, OTHER, 2);
  const superLogin = await login(base, SUPER);
  const limitedLogin = await login(base, LIMITED);
  assert.equal(superLogin.status, 200);
  assert.equal(limitedLogin.status, 200);
  return {
    app, base, superUser, limitedUser, samLicense, otherLicense,
    super: { cookie: superLogin.cookie, csrf: superLogin.json.csrfToken },
    limited: { cookie: limitedLogin.cookie, csrf: limitedLogin.json.csrfToken },
    limitedLogin,
  };
}

test("omezený admin: přehled, přepínače, licence i audit jen jeho projekt", async () => {
  const f = await fixture();
  try {
    assert.equal(f.limitedLogin.json.projectScope, "restricted");
    assert.deepEqual(f.limitedLogin.json.projectIds, [OTHER]);

    const overview = await req(f.base, "/v1/admin/overview", { cookie: f.limited.cookie });
    assert.deepEqual(overview.json.projects.map((p) => p.productId), [OTHER]);
    assert.equal(overview.json.productsCount, 1);
    assert.equal(overview.json.installationsTotal, 1);
    assert.equal(overview.json.services.some((s) => s.key === "sam-backend"), false);
    assert.equal(overview.json.volunteersConfigured, false);

    const products = await req(f.base, "/v1/admin/products", { cookie: f.limited.cookie });
    assert.deepEqual(products.json.products.map((p) => p.productId), [OTHER]);

    const installations = await req(f.base, "/v1/admin/installations", { cookie: f.limited.cookie });
    assert.deepEqual(installations.json.installations.map((i) => i.productId), [OTHER]);
    const samInstallations = await req(
      f.base, `/v1/admin/installations?productId=${SAM}`, { cookie: f.limited.cookie });
    assert.equal(samInstallations.status, 403);
    assert.equal(samInstallations.json.error, "project_access_denied");

    // Přepínač cizího projektu 403, vlastního jde (s CSRF).
    const samToggle = await req(f.base, `/v1/admin/products/${SAM}/features/feedback`, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { enabled: false },
    });
    assert.equal(samToggle.status, 403);
    const otherToggle = await req(f.base, `/v1/admin/products/${OTHER}/features/beta`, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { enabled: true },
    });
    assert.equal(otherToggle.status, 200);
    assert.equal(otherToggle.json.features.beta, true);

    // Licence cizího projektu vypadá jako neexistující.
    const samRevoke = await req(
      f.base, `/v1/admin/installations/${f.samLicense}/revoke`,
      { method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf, body: {} });
    assert.equal(samRevoke.status, 404);
    const otherRevoke = await req(
      f.base, `/v1/admin/installations/${f.otherLicense}/revoke`,
      { method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf, body: {} });
    assert.equal(otherRevoke.status, 200);

    // Audit: jen vlastní projekt + vlastní akce bez projektu.
    const ins = f.app.db.prepare(
      `INSERT INTO audit (action, product_id, detail_json, created_at)
       VALUES (?, ?, ?, ?)`,
    );
    ins.run("sam_tajna_akce", SAM, JSON.stringify({ actor: SUPER }), "2026-12-15T19:00:00.000Z");
    ins.run("dalsi_akce", OTHER, JSON.stringify({ actor: LIMITED }), "2026-12-15T19:01:00.000Z");
    ins.run("cizi_prihlaseni", null, JSON.stringify({ email: SUPER }), "2026-12-15T19:02:00.000Z");
    const audit = await req(f.base, "/v1/admin/audit?limit=100", { cookie: f.limited.cookie });
    const actions = audit.json.audit.map((a) => a.action);
    assert.ok(actions.includes("dalsi_akce"));
    assert.equal(actions.includes("sam_tajna_akce"), false);
    assert.equal(actions.includes("cizi_prihlaseni"), false);
    assert.ok(audit.json.audit.every(
      (a) => a.productId === OTHER || a.productId === null));
    const samAudit = await req(
      f.base, `/v1/admin/audit?productId=${SAM}`, { cookie: f.limited.cookie });
    assert.equal(samAudit.status, 403);
    const csv = await req(f.base, "/v1/admin/audit.csv", { cookie: f.limited.cookie });
    assert.equal(csv.text.includes("sam_tajna_akce"), false);
    assert.ok(csv.text.includes("dalsi_akce"));

    // Nový projekt ani správa účtů omezenému účtu nepatří.
    assert.equal((await req(f.base, "/v1/admin/products", {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { productId: "TRETI_PROJEKT", name: "Třetí" },
    })).status, 403);
    assert.equal((await req(f.base, "/v1/admin/admin-accounts",
      { cookie: f.limited.cookie })).status, 403);
  } finally {
    await f.app.close();
  }
});

test("obsah a dobrovolníci jen projekt Sama, poctivě i přímým API", async () => {
  const f = await fixture();
  try {
    // Omezený účet bez Sama: sekce Sama 403 ještě před 503
    // o nepropojení backendu (data Sama se nepodstrčí).
    for (const path of [
      "/v1/admin/sam/overview", "/v1/admin/sam/users",
      "/v1/admin/volunteers/dashboard", "/v1/admin/sam-licenses/license-requests",
      "/v1/admin/profile-limits",
    ]) {
      const r = await req(f.base, path, { cookie: f.limited.cookie });
      assert.equal(r.status, 403, path);
      assert.equal(r.json.error, "project_access_denied", path);
    }
    // I superadmin s cizím productId dostane poctivé odmítnutí.
    for (const path of [
      `/v1/admin/sam/overview?productId=${OTHER}`,
      `/v1/admin/volunteers/dashboard?productId=${OTHER}`,
      `/v1/admin/profile-limits?projectId=${OTHER}`,
    ]) {
      const r = await req(f.base, path, { cookie: f.super.cookie });
      assert.equal(r.status, 403, path);
      assert.equal(r.json.error, "project_not_supported", path);
      assert.match(r.json.message, /jen projektu Bezpečně se Samem/);
    }
  } finally {
    await f.app.close();
  }
});

test("správa oprávnění účtů: jen neomezený, ne vlastní, ne poslední, platí hned", async () => {
  const f = await fixture();
  try {
    const list = await req(f.base, "/v1/admin/admin-accounts", { cookie: f.super.cookie });
    assert.equal(list.status, 200);
    const limited = list.json.accounts.find((a) => a.email === LIMITED);
    assert.equal(limited.projectScope, "restricted");
    assert.deepEqual(limited.projectIds, [OTHER]);
    assert.equal(JSON.stringify(list.json).includes("password"), false);

    // Vlastní oprávnění si superadmin nezmění.
    const self = await req(
      f.base, `/v1/admin/admin-accounts/${f.superUser.id}/project-access`,
      { method: "PUT", cookie: f.super.cookie, csrf: f.super.csrf,
        body: { scope: "restricted", productIds: [SAM] } });
    assert.equal(self.status, 403);
    assert.equal(self.json.error, "cannot_change_own_project_access");

    // Posledního neomezeného nejde omezit ani tokenem.
    const last = await req(
      f.base, `/v1/admin/admin-accounts/${f.superUser.id}/project-access`,
      { method: "PUT", token: ADMIN_TOKEN,
        body: { scope: "restricted", productIds: [SAM] } });
    assert.equal(last.status, 409);
    assert.equal(last.json.error, "last_unrestricted_admin");

    // Neznámý projekt a bez CSRF neprojde.
    assert.equal((await req(
      f.base, `/v1/admin/admin-accounts/${f.limitedUser.id}/project-access`,
      { method: "PUT", cookie: f.super.cookie, csrf: f.super.csrf,
        body: { scope: "restricted", productIds: ["NEEXISTUJE"] } })).status, 400);
    assert.equal((await req(
      f.base, `/v1/admin/admin-accounts/${f.limitedUser.id}/project-access`,
      { method: "PUT", cookie: f.super.cookie,
        body: { scope: "restricted", productIds: [SAM, OTHER] } })).status, 403);

    // Přidání Sama platí okamžitě pro běžící session omezeného.
    const grant = await req(
      f.base, `/v1/admin/admin-accounts/${f.limitedUser.id}/project-access`,
      { method: "PUT", cookie: f.super.cookie, csrf: f.super.csrf,
        body: { scope: "restricted", productIds: [OTHER, SAM] } });
    assert.equal(grant.status, 200);
    assert.deepEqual(grant.json.account.projectIds, [SAM, OTHER]);
    const products = await req(f.base, "/v1/admin/products", { cookie: f.limited.cookie });
    assert.deepEqual(
      products.json.products.map((p) => p.productId).sort(), [SAM, OTHER]);

    // Odebrání taky hned.
    const revoke = await req(
      f.base, `/v1/admin/admin-accounts/${f.limitedUser.id}/project-access`,
      { method: "PUT", cookie: f.super.cookie, csrf: f.super.csrf,
        body: { scope: "restricted", productIds: [] } });
    assert.equal(revoke.status, 200);
    const empty = await req(f.base, "/v1/admin/products", { cookie: f.limited.cookie });
    assert.deepEqual(empty.json.products, []);
    assert.ok(f.app.db.prepare(
      "SELECT COUNT(*) AS c FROM audit WHERE action = 'admin_project_access_updated'",
    ).get().c >= 2);
  } finally {
    await f.app.close();
  }
});

test("menu editor: CRUD, validace, strom, pořadí, cyklus, CSRF, audit, veřejné čtení", async () => {
  const f = await fixture();
  try {
    const base = `/v1/admin/projects/${OTHER}/menus`;
    // Bez přihlášení 401, omezený účet cizího projektu 403.
    assert.equal((await req(f.base, base)).status, 401);
    assert.equal((await req(f.base, `/v1/admin/projects/${SAM}/menus`,
      { cookie: f.limited.cookie })).status, 403);
    // Mutace bez CSRF neprojde.
    assert.equal((await req(f.base, base, {
      method: "POST", cookie: f.limited.cookie,
      body: { key: "hlavni", name: "Hlavní menu", lang: "cs" },
    })).status, 403);
    // Validace klíče/jazyka.
    for (const body of [
      { key: "Hlavní!", name: "X" },
      { key: "hlavni", name: "" },
      { key: "hlavni", name: "X", lang: "cesky" },
    ]) {
      assert.equal((await req(f.base, base, {
        method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf, body,
      })).status, 400, JSON.stringify(body));
    }
    const menu = await req(f.base, base, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { key: "hlavni", name: "Hlavní menu", lang: "cs" },
    });
    assert.equal(menu.status, 201);
    const menuId = menu.json.menu.id;
    assert.equal((await req(f.base, base, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { key: "hlavni", name: "Duplicita", lang: "cs" },
    })).status, 409);
    // Stejný klíč v jiném jazyce je jiné menu.
    assert.equal((await req(f.base, base, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { key: "hlavni", name: "Hlavné menu", lang: "sk" },
    })).status, 201);

    const items = `${base}/${menuId}/items`;
    // Nebezpečné URL neprojde.
    for (const url of ["javascript:alert(1)", "http://example.com", "//example.com", "/../etc"]) {
      assert.equal((await req(f.base, items, {
        method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
        body: { label: "X", url },
      })).status, 400, url);
    }
    const home = await req(f.base, items, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { label: "Domů", url: "/" },
    });
    assert.equal(home.status, 201);
    const about = await req(f.base, items, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { label: "O nás", url: "/o-nas", parentId: home.json.item.id },
    });
    assert.equal(about.status, 201);
    const hidden = await req(f.base, items, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { label: "Skrytá", url: "https://example.com", target: "_blank", enabled: false },
    });
    assert.equal(hidden.status, 201);

    // Veřejný strom: jen zapnuté, vnořené.
    const pub = await req(f.base, `/v1/products/${OTHER}/menus?lang=cs`);
    assert.equal(pub.status, 200);
    assert.equal(pub.json.menus.length, 1);
    assert.deepEqual(pub.json.menus[0].items.map((i) => i.label), ["Domů"]);
    assert.deepEqual(
      pub.json.menus[0].items[0].children.map((i) => i.label), ["O nás"]);
    assert.equal((await req(f.base, "/v1/products/NEEXISTUJE/menus")).status, 404);

    // Cyklus a mazání rodiče s dětmi se odmítne.
    const cycle = await req(f.base, `${items}/${home.json.item.id}`, {
      method: "PATCH", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { parentId: about.json.item.id },
    });
    assert.equal(cycle.status, 400);
    assert.equal(cycle.json.error, "menu_item_cycle");
    assert.equal((await req(f.base, `${items}/${home.json.item.id}`, {
      method: "DELETE", cookie: f.limited.cookie, csrf: f.limited.csrf,
    })).status, 409);

    // Hloubka max 4: Domů(1) -> O nás(2) -> 3 -> 4 jde, 5 ne.
    let parentId = about.json.item.id;
    for (const label of ["Úroveň 3", "Úroveň 4"]) {
      const r = await req(f.base, items, {
        method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
        body: { label, url: "/x", parentId },
      });
      assert.equal(r.status, 201, label);
      parentId = r.json.item.id;
    }
    const tooDeep = await req(f.base, items, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { label: "Úroveň 5", url: "/x", parentId },
    });
    assert.equal(tooDeep.status, 400);
    assert.equal(tooDeep.json.error, "menu_item_too_deep");

    // Pořadí: přesně všechny položky, jinak 400.
    const list = await req(f.base, `${base}/${menuId}`, { cookie: f.limited.cookie });
    const ids = list.json.menu.items.map((i) => i.id);
    assert.equal((await req(f.base, `${items}/order`, {
      method: "PUT", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { itemIds: ids.slice(1) },
    })).status, 400);
    const reordered = await req(f.base, `${items}/order`, {
      method: "PUT", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { itemIds: [...ids].reverse() },
    });
    assert.equal(reordered.status, 200);

    // Úprava menu, klíč je neměnný; menu cizího projektu 404.
    const patch = await req(f.base, `${base}/${menuId}`, {
      method: "PATCH", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { name: "Hlavní navigace" },
    });
    assert.equal(patch.json.menu.name, "Hlavní navigace");
    assert.equal((await req(f.base, `${base}/${menuId}`, {
      method: "PATCH", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { key: "jiny" },
    })).status, 400);
    assert.equal((await req(f.base, `/v1/admin/projects/${SAM}/menus/${menuId}`,
      { cookie: f.super.cookie })).status, 404);

    // Smazání položky a menu + audit všech mutací s projektem.
    assert.equal((await req(f.base, `${items}/${hidden.json.item.id}`, {
      method: "DELETE", cookie: f.limited.cookie, csrf: f.limited.csrf,
    })).status, 200);
    assert.equal((await req(f.base, `${base}/${menuId}`, {
      method: "DELETE", cookie: f.limited.cookie, csrf: f.limited.csrf,
    })).status, 200);
    const auditActions = f.app.db.prepare(
      "SELECT action FROM audit WHERE product_id = ? AND action LIKE 'menu%'",
    ).all(OTHER).map((r) => r.action);
    for (const action of [
      "menu_created", "menu_updated", "menu_deleted", "menu_item_created",
      "menu_items_reordered", "menu_item_deleted",
    ]) {
      assert.ok(auditActions.includes(action), action);
    }
  } finally {
    await f.app.close();
  }
});

test("přesměrování: CRUD, validace, smyčky, veřejné rozlišení, CSRF, audit", async () => {
  const f = await fixture();
  try {
    const base = `/v1/admin/projects/${OTHER}/redirects`;
    assert.equal((await req(f.base, base)).status, 401);
    assert.equal((await req(f.base, `/v1/admin/projects/${SAM}/redirects`,
      { cookie: f.limited.cookie })).status, 403);
    assert.equal((await req(f.base, base, {
      method: "POST", cookie: f.limited.cookie,
      body: { sourcePath: "/stara", targetUrl: "/nova" },
    })).status, 403, "bez CSRF");
    for (const body of [
      { sourcePath: "stara", targetUrl: "/nova" },
      { sourcePath: "/stara?x=1", targetUrl: "/nova" },
      { sourcePath: "/stara", targetUrl: "http://example.com" },
      { sourcePath: "/stara", targetUrl: "javascript:alert(1)" },
      { sourcePath: "/stara", targetUrl: "/nova", statusCode: 303 },
      { sourcePath: "/stara", targetUrl: "/stara" },
    ]) {
      assert.equal((await req(f.base, base, {
        method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf, body,
      })).status, 400, JSON.stringify(body));
    }
    const created = await req(f.base, base, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { sourcePath: "/stara-stranka", targetUrl: "/nova-stranka", statusCode: 301 },
    });
    assert.equal(created.status, 201);
    const id = created.json.redirect.id;
    assert.equal((await req(f.base, base, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { sourcePath: "/stara-stranka", targetUrl: "/jinam" },
    })).status, 409);

    // Řetěz /a -> /b -> /c jde, uzavření smyčky /c -> /a ne.
    for (const [sourcePath, targetUrl] of [["/a", "/b"], ["/b", "/c"]]) {
      assert.equal((await req(f.base, base, {
        method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
        body: { sourcePath, targetUrl, statusCode: 302 },
      })).status, 201);
    }
    const loop = await req(f.base, base, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { sourcePath: "/c", targetUrl: "/a" },
    });
    assert.equal(loop.status, 400);
    assert.equal(loop.json.error, "redirect_loop");

    // Veřejné rozlišení: přesně i s lomítkem, neznámá 404.
    const resolved = await req(
      f.base, `/v1/products/${OTHER}/redirect?path=${encodeURIComponent("/stara-stranka/")}`);
    assert.equal(resolved.status, 200);
    assert.equal(resolved.json.targetUrl, "/nova-stranka");
    assert.equal(resolved.json.statusCode, 301);
    assert.equal((await req(
      f.base, `/v1/products/${OTHER}/redirect?path=/neexistuje`)).status, 404);
    assert.equal((await req(
      f.base, `/v1/products/${OTHER}/redirect?path=bez-lomitka`)).status, 400);

    // Jazyková pravidla: stejný zdroj cs/sk jiný cíl, jazyk má
    // přednost před "all", neplatný jazyk 400.
    for (const [lang, targetUrl] of [["cs", "/ceska"], ["sk", "/slovenska"]]) {
      assert.equal((await req(f.base, base, {
        method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
        body: { sourcePath: "/jazyk", targetUrl, lang },
      })).status, 201, lang);
    }
    assert.equal((await req(f.base, base, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { sourcePath: "/jazyk", targetUrl: "/dalsi", lang: "cs" },
    })).status, 409);
    assert.equal((await req(f.base, base, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { sourcePath: "/x", targetUrl: "/y", lang: "cesky" },
    })).status, 400);
    const skResolved = await req(
      f.base, `/v1/products/${OTHER}/redirect?path=/jazyk&lang=sk`);
    assert.equal(skResolved.json.targetUrl, "/slovenska");

    // Vypnutí pravidlo skryje veřejnosti, seznam editoru ho vidí.
    const disabled = await req(f.base, `${base}/${id}`, {
      method: "PATCH", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { enabled: false },
    });
    assert.equal(disabled.status, 200);
    assert.equal((await req(
      f.base, `/v1/products/${OTHER}/redirect?path=/stara-stranka`)).status, 404);
    const list = await req(f.base, base, { cookie: f.limited.cookie });
    assert.equal(list.json.redirects.length, 5);
    assert.equal(list.json.redirects.find((r) => r.id === id).enabled, false);

    assert.equal((await req(f.base, `${base}/${id}`, {
      method: "DELETE", cookie: f.limited.cookie, csrf: f.limited.csrf,
    })).status, 200);
    assert.equal((await req(f.base, `${base}/${id}`, {
      method: "DELETE", cookie: f.limited.cookie, csrf: f.limited.csrf,
    })).status, 404);
    const auditActions = f.app.db.prepare(
      "SELECT action FROM audit WHERE product_id = ? AND action LIKE 'redirect%'",
    ).all(OTHER).map((r) => r.action);
    for (const action of ["redirect_created", "redirect_updated", "redirect_deleted"]) {
      assert.ok(auditActions.includes(action), action);
    }
  } finally {
    await f.app.close();
  }
});

test("CLI create-admin: --projects omezí účet, reset bez přepínače omezení drží", async () => {
  const dir = mkdtempSync(join(tmpdir(), "control-cli-"));
  try {
    const dbPath = join(dir, "control.sqlite");
    const created = await createAdmin({
      dbPath, email: LIMITED, password: PW, projects: [OTHER],
    });
    assert.equal(created.access.scope, "restricted");
    assert.deepEqual(created.access.projectIds, [OTHER]);
    const reset = await createAdmin({ dbPath, email: LIMITED, password: PW });
    assert.equal(reset.access, null);
    const app = createApp({ dbPath, adminToken: ADMIN_TOKEN });
    try {
      const row = app.db.prepare(
        "SELECT project_scope FROM admin_users WHERE email = ?",
      ).get(LIMITED);
      assert.equal(row.project_scope, "restricted");
    } finally {
      await app.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
