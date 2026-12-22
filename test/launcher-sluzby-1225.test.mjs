/** Společná nabídka Služby Synthesis 1.20.25 (Jiří 21. 12. 2026):
 * GET /v1/public/projects?view=launcher navíc vrací veřejné karty
 * bez adresy jako připravované (url: null) a pole skupina
 * (sam|synthesis|ostatni). Skryté ven nejdou ani v launcheru,
 * archivované nikdy, publikování jen neomezený admin, viditelnost
 * není aktivace, veřejné adresy jen allowlist tatovacesta.cz.
 * Testovací hesla nejsou skutečná. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { CHANGELOG } from "../src/help.mjs";
import {
  isAllowedPublicUrl, validateDirectoryInput,
} from "../src/project-directory.mjs";

const SUPER = "super-launcher@tatovacesta.cz";
const LIMITED = "matematika-launcher@tatovacesta.cz";
const PW = "testovaci-heslo-launcher-1";
const FAST = { N: 4096 };
const MAT = "MATEMATIKA_SE_SAMEM";

async function start() {
  const app = createApp({
    dbPath: ":memory:", cookieSecure: false,
    statusBaseUrl: "http://127.0.0.1:9",
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, {
  method = "GET", body, cookie, csrf, headers = {},
} = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML */ }
  return { status: res.status, json, text, headers: res.headers };
}
async function login(base, email) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PW }),
  });
  const json = await res.json().catch(() => null);
  return {
    status: res.status, json,
    cookie: (res.headers.get("set-cookie") ?? "").split(";")[0],
    csrf: json?.csrfToken,
  };
}
async function fixture() {
  const { app, base } = await start();
  await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: FAST });
  const limitedUser = await createOrResetAdminUser(
    app.db, LIMITED, PW, { scryptParams: FAST });
  setAdminProjectAccess(app.db, limitedUser.id, "restricted", [MAT], "test");
  const superLogin = await login(base, SUPER);
  const limitedLogin = await login(base, LIMITED);
  assert.equal(superLogin.status, 200);
  assert.equal(limitedLogin.status, 200);
  return { app, base, super: superLogin, limited: limitedLogin };
}
const slugs = (entries) => entries.map((e) => e.slug);
const bySlug = (entries) =>
  Object.fromEntries(entries.map((e) => [e.slug, e]));

test("verze 1.20.25, administrace má skupinu a launcher odkaz", async () => {
  assert.equal(VERSION, "1.20.30");
  assert.equal(CHANGELOG[0].version, "1.20.30");
  assert.ok(ADMIN_HTML.includes('id="directorySkupina"'));
  assert.ok(ADMIN_HTML.includes("view=launcher"));
  assert.ok(ADMIN_HTML.includes("Administrace · 1.20.25"));
  for (const m of ADMIN_HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    assert.doesNotThrow(() => new Function(m[1]));
  }
});

test("launcher: veřejná karta bez adresy je připravovaná, default ji nemá", async () => {
  const f = await fixture();
  try {
    const created = await req(f.base, "/v1/admin/project-directory", {
      method: "POST", ...f.super,
      body: {
        slug: "cteni-se-samem", nameCs: "Čtení se Samem",
        nameSk: "Čítanie so Samom",
        descriptionCs: "Čtení hrou.", descriptionSk: "Čítanie hrou.",
        url: "", visibility: "public", badge: "beta",
        skupina: "sam", icon: "📖", accent: "#176b4d", sortOrder: 130,
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    assert.equal(created.json.entry.skupina, "sam");

    const def = await req(f.base, "/v1/public/projects");
    assert.equal(def.json.view, "default");
    assert.ok(!slugs(def.json.projects).includes("cteni-se-samem"),
      "bez adresy v default pohledu není");
    // Skupina je aditivní pole i v default pohledu.
    assert.equal(bySlug(def.json.projects)["tatova-cesta"].skupina,
      "synthesis");
    assert.equal(bySlug(def.json.projects)["bezpecne-se-samem"].skupina,
      "sam");

    const page = await req(f.base, "/projekty");
    assert.ok(!page.text.includes("Čtení se Samem"),
      "stránka /projekty připravované bez adresy neukazuje");

    const launcher = await req(
      f.base, "/v1/public/projects?view=launcher");
    assert.equal(launcher.status, 200);
    assert.equal(launcher.json.view, "launcher");
    const card = bySlug(launcher.json.projects)["cteni-se-samem"];
    assert.ok(card, "launcher připravovanou kartu vrací");
    assert.equal(card.url, null);
    assert.equal(card.status, "coming_soon");
    // Badge se bez adresy pravdivě srovná na Připravujeme,
    // i když admin nastavil beta.
    assert.equal(card.badge, "coming_soon");
    assert.equal(card.skupina, "sam");
    assert.equal(card.icon, "📖");
    assert.equal(card.sortOrder, 130);
    assert.equal(card.name, "Čtení se Samem");
    assert.ok(!JSON.stringify(launcher.json).includes("productId"));

    const sk = await req(
      f.base, "/v1/public/projects?view=launcher&lang=sk");
    const skCard = bySlug(sk.json.projects)["cteni-se-samem"];
    assert.equal(skCard.name, "Čítanie so Samom");
    assert.equal(skCard.description, "Čítanie hrou.");
    assert.equal(skCard.status, "coming_soon");
    // SK fallback na češtinu u karty bez slovenského textu.
    assert.equal(bySlug(sk.json.projects)["tatova-cesta"].name,
      "Tátova cesta");
  } finally { f.app.close(); }
});

test("skrytá a archivovaná ven nejdou ani v launcheru; viditelnost není aktivace", async () => {
  const f = await fixture();
  try {
    // Seed Matematika/Minihry jsou skryté připravované.
    let launcher = await req(f.base, "/v1/public/projects?view=launcher");
    assert.ok(!slugs(launcher.json.projects)
      .includes("matematika-se-samem"));
    assert.ok(!slugs(launcher.json.projects).includes("samovy-minihry"));

    // Připravený projekt zveřejněný bez adresy: připravujeme,
    // API projektu dál 404 (viditelnost není aktivace).
    const patch = await req(
      f.base, "/v1/admin/project-directory/matematika-se-samem", {
        method: "PATCH", ...f.super,
        body: { visibility: "public", url: "" },
      });
    assert.equal(patch.status, 200, JSON.stringify(patch.json));
    launcher = await req(f.base, "/v1/public/projects?view=launcher");
    const mat = bySlug(launcher.json.projects)["matematika-se-samem"];
    assert.ok(mat);
    assert.equal(mat.url, null);
    assert.equal(mat.status, "coming_soon");
    assert.equal(mat.badge, "coming_soon");
    assert.equal(mat.skupina, "sam");
    const features = await req(f.base, `/v1/products/${MAT}/features`);
    assert.equal(features.status, 404);
    const product = f.app.db.prepare(
      "SELECT status FROM products WHERE product_id = ?").get(MAT);
    assert.equal(product.status, "prepared");

    // Archivovaný propojený projekt nikdy, ani public bez adresy.
    const created = await req(f.base, "/v1/admin/products", {
      method: "POST", ...f.super,
      body: {
        productId: "ARCHIV_TEST", name: "Archiv test",
        description: "x", features: [],
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    await req(f.base, "/v1/admin/project-directory/archiv-test", {
      method: "PATCH", ...f.super, body: { visibility: "public" },
    });
    const archive = await req(
      f.base, "/v1/admin/projects/ARCHIV_TEST/archive", {
        method: "POST", ...f.super, body: { confirm: true },
      });
    assert.equal(archive.status, 200, JSON.stringify(archive.json));
    launcher = await req(f.base, "/v1/public/projects?view=launcher");
    assert.ok(!slugs(launcher.json.projects).includes("archiv-test"));
  } finally { f.app.close(); }
});

test("skupina: výchozí synthesis, validace a úprava v administraci", async () => {
  const f = await fixture();
  try {
    const internal = await req(f.base, "/v1/admin/project-directory",
      { cookie: f.super.cookie });
    const seed = bySlug(internal.json.entries);
    assert.equal(seed["tatova-cesta"].skupina, "synthesis");
    assert.equal(seed["bezpecne-se-samem"].skupina, "sam");
    assert.equal(seed["matematika-se-samem"].skupina, "sam");
    assert.equal(seed["samovy-minihry"].skupina, "sam");
    assert.equal(internal.json.launcherApiUrl,
      "/v1/public/projects?view=launcher");

    // Nová ruční karta bez skupiny = synthesis, ne rodina Sama.
    const created = await req(f.base, "/v1/admin/project-directory", {
      method: "POST", ...f.super,
      body: { slug: "novy-bez-skupiny", nameCs: "Nový bez skupiny" },
    });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    assert.equal(created.json.entry.skupina, "synthesis");
    assert.equal(created.json.entry.visibility, "hidden",
      "nová karta se sama nepublikuje");

    // Automatický návrh nového projektu = synthesis.
    const product = await req(f.base, "/v1/admin/products", {
      method: "POST", ...f.super,
      body: {
        productId: "NOVY_AUTO_TEST", name: "Nový auto test",
        description: "x", features: [],
      },
    });
    assert.equal(product.status, 201, JSON.stringify(product.json));
    assert.equal(product.json.directoryEntry.skupina, "synthesis");
    assert.equal(product.json.directoryEntry.visibility, "hidden");

    for (const bad of ["rodina", "", "SAM", 42, null]) {
      const r = await req(
        f.base, "/v1/admin/project-directory/novy-bez-skupiny", {
          method: "PATCH", ...f.super, body: { skupina: bad },
        });
      assert.equal(r.status, 400, JSON.stringify(bad));
      assert.equal(r.json.error, "invalid_directory_skupina");
    }
    const ok = await req(
      f.base, "/v1/admin/project-directory/novy-bez-skupiny", {
        method: "PATCH", ...f.super,
        body: { skupina: "ostatni", visibility: "public" },
      });
    assert.equal(ok.status, 200, JSON.stringify(ok.json));
    assert.equal(ok.json.entry.skupina, "ostatni");
    const launcher = await req(f.base, "/v1/public/projects?view=launcher");
    assert.equal(bySlug(launcher.json.projects)["novy-bez-skupiny"]
      .skupina, "ostatni");

    // Jednotková validace: public bez adresy ano, bez názvu ne.
    assert.ok(validateDirectoryInput({
      slug: "ok-slug", nameCs: "X", visibility: "public",
    }).values);
    assert.equal(validateDirectoryInput({
      slug: "ok-slug", nameCs: "  ", visibility: "public",
    }).error, "invalid_directory_nameCs");
  } finally { f.app.close(); }
});

test("allowlist: cizí https ven nejde ani z DB, admin ji neuloží", async () => {
  assert.equal(isAllowedPublicUrl("https://tatovacesta.cz/"), true);
  assert.equal(isAllowedPublicUrl("https://pomoc.tatovacesta.cz/"), true);
  assert.equal(isAllowedPublicUrl("https://example.cz/"), false);
  assert.equal(isAllowedPublicUrl("https://tatovacesta.cz.evil.cz/"), false);
  assert.equal(isAllowedPublicUrl("https://eviltatovacesta.cz/"), false);
  assert.equal(isAllowedPublicUrl("http://tatovacesta.cz/"), false);
  assert.equal(isAllowedPublicUrl("https://user:pass@tatovacesta.cz/"),
    false);
  assert.equal(isAllowedPublicUrl("javascript:alert(1)"), false);
  assert.equal(isAllowedPublicUrl(""), false);

  const f = await fixture();
  try {
    for (const body of [
      { slug: "cizi-web", nameCs: "Cizí", url: "https://example.cz/",
        visibility: "public" },
      { slug: "cizi-web", nameCs: "Cizí",
        healthUrl: "https://example.cz/healthz" },
      { slug: "cizi-web", nameCs: "Cizí",
        versionUrl: "https://example.cz/api/version" },
    ]) {
      const r = await req(f.base, "/v1/admin/project-directory", {
        method: "POST", ...f.super, body,
      });
      assert.equal(r.status, 400, JSON.stringify(body));
    }

    // Legacy/ruční zásah do DB: veřejná karta s cizí adresou
    // ven nejde celá (ani jako připravovaná), cizí endpointy
    // u platné karty padají na null.
    const ts = new Date().toISOString();
    f.app.db.prepare(
      `INSERT INTO project_directory_entries
         (slug, product_id, name_cs, url, visibility, badge, skupina,
          health_url, version_url, created_at, updated_at)
       VALUES ('cizi-z-db', NULL, 'Cizí z DB', 'https://example.cz/',
         'public', '', 'sam', 'https://example.cz/h',
         'https://example.cz/v', ?, ?)`).run(ts, ts);
    f.app.db.prepare(
      "UPDATE project_directory_entries SET health_url = ?, " +
      "version_url = ? WHERE slug = 'bezpecne-se-samem'")
      .run("https://example.cz/h", "https://example.cz/v");
    for (const path of ["/v1/public/projects",
        "/v1/public/projects?view=launcher", "/projekty"]) {
      const r = await req(f.base, path);
      assert.ok(!r.text.includes("cizi-z-db"), path);
      assert.ok(!r.text.includes("example.cz"), path);
    }
    const launcher = await req(f.base, "/v1/public/projects?view=launcher");
    const sam = bySlug(launcher.json.projects)["bezpecne-se-samem"];
    assert.equal(sam.healthUrl, null);
    assert.equal(sam.versionUrl, null);
    assert.equal(sam.url, "https://zachranar.tatovacesta.cz/");
  } finally { f.app.close(); }
});

test("ETag/cache/CORS launcheru a neplatný view", async () => {
  const f = await fixture();
  try {
    const def = await req(f.base, "/v1/public/projects");
    const launcher = await req(f.base, "/v1/public/projects?view=launcher", {
      headers: { origin: "https://example.invalid" },
    });
    assert.equal(launcher.status, 200);
    assert.equal(launcher.headers.get("access-control-allow-origin"), "*");
    assert.equal(launcher.headers.get("access-control-allow-methods"),
      "GET, OPTIONS");
    assert.match(launcher.headers.get("cache-control"), /public, max-age=60/);
    assert.ok(launcher.headers.get("etag"));
    assert.notEqual(launcher.headers.get("etag"), def.headers.get("etag"),
      "ETag rozlišuje pohled");
    assert.equal(launcher.headers.get("set-cookie"), null);

    const cached = await req(f.base, "/v1/public/projects?view=launcher", {
      headers: { "if-none-match": launcher.headers.get("etag") },
    });
    assert.equal(cached.status, 304);
    assert.match(cached.headers.get("cache-control"), /max-age=60/);
    assert.equal(cached.headers.get("access-control-allow-origin"), "*");

    const preflight = await fetch(
      `${f.base}/v1/public/projects?view=launcher`, {
        method: "OPTIONS",
        headers: {
          origin: "https://example.invalid",
          "access-control-request-method": "GET",
        },
      });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), "*");

    for (const path of ["/v1/public/projects?view=vse",
        "/v1/public/projects?view=", "/projekty?view=vse"]) {
      const r = await req(f.base, path);
      assert.equal(r.status, 400, path);
      assert.equal(r.json.error, "invalid_view");
    }
    const post = await req(f.base, "/v1/public/projects?view=launcher", {
      method: "POST", body: {},
    });
    assert.equal(post.status, 405);
  } finally { f.app.close(); }
});

test("publikování bez adresy dál jen neomezený admin", async () => {
  const f = await fixture();
  try {
    for (const [method, path, body] of [
      ["PATCH", "/v1/admin/project-directory/matematika-se-samem",
        { visibility: "public", url: "" }],
      ["PATCH", "/v1/admin/project-directory/matematika-se-samem",
        { skupina: "ostatni" }],
      ["POST", "/v1/admin/project-directory",
        { slug: "omezeny-launcher", nameCs: "Pokus",
          visibility: "public", skupina: "sam" }],
    ]) {
      const r = await req(f.base, path, { method, ...f.limited, body });
      assert.equal(r.status, 403, `${method} ${path}`);
      assert.equal(r.json.error, "directory_unlimited_only");
    }
    const launcher = await req(f.base, "/v1/public/projects?view=launcher");
    assert.ok(!slugs(launcher.json.projects)
      .includes("matematika-se-samem"));
    assert.ok(!slugs(launcher.json.projects)
      .includes("omezeny-launcher"));
  } finally { f.app.close(); }
});
