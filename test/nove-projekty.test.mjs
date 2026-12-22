/** Připravené projekty Matematika se Samem + Samovy minihry
 * (16. 12. 2026): seed ve stavu prepared, veřejné API je odmítá,
 * přepínače a RBAC jdou nastavit předem, aktivace jen výslovně
 * neomezeným administrátorem. Testovací hesla nejsou skutečná. */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";
import {
  PREPARED_PROJECTS, preparedProject, resolveFeatures,
} from "../src/projects-registry.mjs";

const ADMIN_TOKEN = "test-admin-token-nove-projekty-0123456789";
const SUPER = "super-test@tatovacesta.cz";
const LIMITED = "matematika-test@tatovacesta.cz";
const PW = "testovaci-heslo-nove-projekty-1";
const FAST = { N: 4096 };
const MAT = "MATEMATIKA_SE_SAMEM";
const MINI = "SAMOVY_MINIHY";
const SAM = "BEZPECNE_SE_SAMEM";

async function start(dbPath = ":memory:") {
  const app = createApp({ dbPath, adminToken: ADMIN_TOKEN });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, cookie, csrf, token, bearer } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...(token ? { "x-control-admin-token": token } : {}),
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML */ }
  return { status: res.status, json, text };
}
async function login(base, email) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PW }),
  });
  const setCookie = res.headers.get("set-cookie");
  const json = await res.json().catch(() => null);
  return {
    status: res.status, json,
    cookie: setCookie ? setCookie.split(";")[0] : null,
    csrf: json?.csrfToken,
  };
}
async function fixture(dbPath) {
  const { app, base } = await start(dbPath);
  await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: FAST });
  const limitedUser = await createOrResetAdminUser(app.db, LIMITED, PW, { scryptParams: FAST });
  setAdminProjectAccess(app.db, limitedUser.id, "restricted", [MAT], "test");
  const superLogin = await login(base, SUPER);
  const limitedLogin = await login(base, LIMITED);
  assert.equal(superLogin.status, 200);
  assert.equal(limitedLogin.status, 200);
  return { app, base, super: superLogin, limited: limitedLogin };
}
const close = (app) => new Promise((r) => app.server.close(r));

test("registr: CZ+SK texty, citlivé výchozí vypnuté, žádné licence navíc", () => {
  assert.deepEqual(PREPARED_PROJECTS.map((p) => p.productId), [MAT, MINI, "PIKTOS"]);
  for (const p of PREPARED_PROJECTS) {
    assert.ok(p.name.cs && p.name.sk && p.description.cs && p.description.sk);
    assert.deepEqual(p.entitlements, []);
    const keys = new Set();
    for (const f of p.features) {
      assert.ok(f.name.cs && f.name.sk, `${p.productId}/${f.key} název CZ+SK`);
      assert.ok(f.description.cs && f.description.sk, `${p.productId}/${f.key} popis CZ+SK`);
      assert.equal(keys.has(f.key), false);
      keys.add(f.key);
      if (f.sensitive) assert.equal(f.defaultEnabled, false, `${f.key} citlivé vypnuté`);
    }
  }
  const mat = preparedProject(MAT);
  assert.equal(mat.features.length, 12); // +3 klíče Synthesis ID (1.20.19)
  const byKey = Object.fromEntries(mat.features.map((f) => [f.key, f]));
  assert.equal(byKey.worldGrade1.defaultEnabled, true);
  assert.equal(byKey.worldGrade2.defaultEnabled, true);
  for (const k of ["worldGrade3", "worldGrade4", "worldGrade5", "sync",
    "statistics", "feedback", "registration"]) {
    assert.equal(byKey[k].defaultEnabled, false, k);
    assert.equal(byKey[k].sensitive, true, k);
  }
  const mini = preparedProject(MINI);
  assert.equal(mini.features.filter((f) => f.key.startsWith("game_")).length, 36);
  assert.equal(mini.features.length, 47); // +3 klíče Synthesis ID (1.20.19)
  for (const k of ["pairing", "sync", "statistics", "feedback", "registration"]) {
    const f = mini.features.find((x) => x.key === k);
    assert.equal(f.defaultEnabled, false, k);
    assert.equal(f.sensitive, true, k);
  }
});

test("resolver: selhání Controlu = citlivé vypnuté, obsah drží výchozí", () => {
  for (const p of PREPARED_PROJECTS) {
    const failed = resolveFeatures(p.features, null);
    const incomplete = resolveFeatures(p.features, {});
    for (const f of p.features) {
      const expected = f.sensitive ? false : f.defaultEnabled;
      assert.equal(failed[f.key], expected, `${p.productId}/${f.key}`);
      assert.equal(incomplete[f.key], expected, `${p.productId}/${f.key}`);
    }
    const remote = resolveFeatures(p.features, { sync: true, statistics: "ano" });
    if (p.features.some((f) => f.key === "sync")) assert.equal(remote.sync, true);
    assert.equal(remote.statistics, false, "ne-boolean hodnota se nebere jako zapnuto");
  }
});

test("seed prepared: v administraci vidět, veřejně neexistují, Sam beze změny", async () => {
  const f = await fixture();
  try {
    const products = await req(f.base, "/v1/admin/products", { cookie: f.super.cookie });
    const byId = Object.fromEntries(products.json.products.map((p) => [p.productId, p]));
    assert.equal(byId[SAM].status, "active");
    assert.equal(byId[MAT].status, "prepared");
    assert.equal(byId[MINI].status, "prepared");
    assert.equal(byId[MAT].activatedAt, null);
    assert.equal(byId[MINI].features.length, 47);
    assert.equal(byId[MAT].installationsTotal, 0);

    for (const id of [MAT, MINI]) {
      for (const path of [`/v1/products/${id}/features`,
        `/v1/products/${id}/profile-limits`,
        `/v1/products/${id}/menus?lang=cs`,
        `/v1/products/${id}/redirect?path=/`]) {
        const r = await req(f.base, path);
        assert.equal(r.status, 404, path);
        assert.equal(r.json.error, "unknown_product", path);
      }
      const act = await req(f.base, "/v1/installations/activate", {
        method: "POST",
        body: {
          productId: id,
          installationId: "123e4567-e89b-42d3-a456-426614174099",
          appVersion: "0.0.1", platform: "web",
        },
      });
      assert.equal(act.status, 404, id);
    }
    // Sam jede dál a citlivé přepínače zůstávají vypnuté.
    const sam = await req(f.base, `/v1/products/${SAM}/features`);
    assert.equal(sam.status, 200);
    assert.equal(sam.json.features.freeCall, false);
    assert.equal(sam.json.features.safetyExit, false);
  } finally { await close(f.app); }
});

test("přepínače prepared projektu jdou nastavit předem, citlivé jen s potvrzením", async () => {
  const f = await fixture();
  try {
    const off = await req(f.base, `/v1/admin/products/${MINI}/features/game_pexeso`, {
      method: "POST", cookie: f.super.cookie, csrf: f.super.csrf,
      body: { enabled: false },
    });
    assert.equal(off.status, 200);
    assert.equal(off.json.features.game_pexeso, false);

    const noConfirm = await req(f.base, `/v1/admin/products/${MAT}/features/sync`, {
      method: "POST", cookie: f.super.cookie, csrf: f.super.csrf,
      body: { enabled: true },
    });
    assert.equal(noConfirm.status, 409);
    assert.equal(noConfirm.json.error, "confirmation_required");

    const detail = await req(f.base, `/v1/admin/projects/${MAT}`, { cookie: f.super.cookie });
    assert.equal(detail.json.product.features.find((x) => x.key === "sync").enabled, false);

    const audit = await req(f.base,
      `/v1/admin/audit?productId=${MINI}&limit=50`, { cookie: f.super.cookie });
    assert.ok(audit.json.audit.some((a) => a.action === "feature_toggled"
      && a.featureKey === "game_pexeso"));
  } finally { await close(f.app); }
});

test("RBAC: omezený admin jen Matematika, Minihry ani aktivaci nevidí/neudělá", async () => {
  const f = await fixture();
  try {
    const products = await req(f.base, "/v1/admin/products", { cookie: f.limited.cookie });
    assert.deepEqual(products.json.products.map((p) => p.productId), [MAT]);
    assert.equal(products.json.products[0].status, "prepared");

    const ownToggle = await req(f.base,
      `/v1/admin/products/${MAT}/features/worldGrade1`, {
        method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
        body: { enabled: false },
      });
    assert.equal(ownToggle.status, 200);

    const foreignToggle = await req(f.base,
      `/v1/admin/products/${MINI}/features/game_tukni`, {
        method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
        body: { enabled: false },
      });
    assert.equal(foreignToggle.status, 403);

    const foreignDetail = await req(f.base, `/v1/admin/projects/${MINI}`,
      { cookie: f.limited.cookie });
    assert.equal(foreignDetail.status, 403);

    const activate = await req(f.base, `/v1/admin/projects/${MAT}/activate`, {
      method: "POST", cookie: f.limited.cookie, csrf: f.limited.csrf,
      body: { confirm: true },
    });
    assert.equal(activate.status, 403);
  } finally { await close(f.app); }
});

test("aktivace: jen neomezený admin s potvrzením, pak veřejné API a licence jedou", async () => {
  const f = await fixture();
  try {
    const noConfirm = await req(f.base, `/v1/admin/projects/${MINI}/activate`, {
      method: "POST", cookie: f.super.cookie, csrf: f.super.csrf, body: {},
    });
    assert.equal(noConfirm.status, 409);
    assert.equal(noConfirm.json.error, "confirmation_required");
    assert.equal((await req(f.base, `/v1/products/${MINI}/features`)).status, 404);

    // Vypnout jednu hru před aktivací; po aktivaci musí zůstat vypnutá.
    await req(f.base, `/v1/admin/products/${MINI}/features/game_sifry`, {
      method: "POST", cookie: f.super.cookie, csrf: f.super.csrf,
      body: { enabled: false },
    });

    const activated = await req(f.base, `/v1/admin/projects/${MINI}/activate`, {
      method: "POST", cookie: f.super.cookie, csrf: f.super.csrf,
      body: { confirm: true },
    });
    assert.equal(activated.status, 200);
    assert.equal(activated.json.product.status, "active");
    assert.ok(activated.json.product.activatedAt);

    const again = await req(f.base, `/v1/admin/projects/${MINI}/activate`, {
      method: "POST", cookie: f.super.cookie, csrf: f.super.csrf,
      body: { confirm: true },
    });
    assert.equal(again.status, 409);

    const feats = await req(f.base, `/v1/products/${MINI}/features`);
    assert.equal(feats.status, 200);
    assert.equal(feats.json.features.game_sifry, false);
    assert.equal(feats.json.features.game_tukni, true);
    assert.equal(feats.json.features.sync, false);
    assert.equal(feats.json.features.registration, false);

    const act = await req(f.base, "/v1/installations/activate", {
      method: "POST",
      body: {
        productId: MINI,
        installationId: "123e4567-e89b-42d3-a456-426614174098",
        appVersion: "0.18.0", platform: "android",
      },
    });
    assert.equal(act.status, 200);
    assert.equal(act.json.license.edition, "COMMUNITY");
    assert.deepEqual(act.json.license.entitlements, []);
    assert.equal(act.json.features.game_sifry, false);

    const hb = await req(f.base, "/v1/installations/heartbeat", {
      method: "POST", bearer: act.json.licenseKey, body: {},
    });
    assert.equal(hb.status, 200);
    assert.equal(hb.json.features.sync, false);

    const audit = await req(f.base,
      `/v1/admin/audit?productId=${MINI}&limit=50`, { cookie: f.super.cookie });
    assert.ok(audit.json.audit.some((a) => a.action === "product_activated"));
    assert.ok(audit.json.audit.some((a) => a.action === "product_prepared"));
  } finally { await close(f.app); }
});

test("archivace nikdy neaktivovaného projektu se obnoví zpět do prepared", async () => {
  const f = await fixture();
  try {
    const archived = await req(f.base, `/v1/admin/projects/${MAT}/archive`, {
      method: "POST", cookie: f.super.cookie, csrf: f.super.csrf,
      body: { confirm: true },
    });
    assert.equal(archived.json.product.status, "archived");
    const restored = await req(f.base, `/v1/admin/projects/${MAT}/restore`, {
      method: "POST", cookie: f.super.cookie, csrf: f.super.csrf, body: {},
    });
    assert.equal(restored.json.product.status, "prepared");
    assert.equal((await req(f.base, `/v1/products/${MAT}/features`)).status, 404);
  } finally { await close(f.app); }
});

test("seed je idempotentní: restart nepřepíše stav ani přepínače", async () => {
  const dir = mkdtempSync(join(tmpdir(), "control-nove-"));
  const dbPath = join(dir, "control.sqlite");
  try {
    const first = await fixture(dbPath);
    await req(first.base, `/v1/admin/products/${MINI}/features/game_hodiny`, {
      method: "POST", cookie: first.super.cookie, csrf: first.super.csrf,
      body: { enabled: false },
    });
    await close(first.app);

    const second = await start(dbPath);
    try {
      const products = await req(second.base, "/v1/admin/products", { token: ADMIN_TOKEN });
      const mini = products.json.products.find((p) => p.productId === MINI);
      assert.equal(mini.status, "prepared");
      assert.equal(mini.features.find((x) => x.key === "game_hodiny").enabled, false);
      assert.equal(mini.features.length, 47); // +3 klíče Synthesis ID (1.20.19)
      const sam = products.json.products.find((p) => p.productId === SAM);
      assert.equal(sam.status, "active");
      assert.ok(sam.activatedAt, "existující projekt má activated_at z migrace");
    } finally { await close(second.app); }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("administrace ukazuje připravený projekt a aktivaci jen neomezenému", async () => {
  const f = await fixture();
  try {
    const admin = await req(f.base, "/admin", { cookie: f.super.cookie });
    assert.equal(admin.status, 200);
    assert.ok(admin.text.includes("připravený — neaktivní"));
    assert.ok(admin.text.includes("Aktivovat projekt (veřejné spuštění)"));
    assert.ok(admin.text.includes("veřejně je neaktivní"));
  } finally { await close(f.app); }
});

test("migrace produkční DB 1.20.10: Sam beze změny, nové projekty prepared", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const dir = mkdtempSync(join(tmpdir(), "control-migrace-"));
  const dbPath = join(dir, "control.sqlite");
  const old = new DatabaseSync(dbPath);
  old.exec(`
    CREATE TABLE products (
      product_id TEXT PRIMARY KEY, name TEXT NOT NULL,
      entitlements_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active', archived_at TEXT, updated_at TEXT);
    CREATE TABLE features (
      product_id TEXT NOT NULL, key TEXT NOT NULL, name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      default_enabled INTEGER NOT NULL DEFAULT 1,
      enabled INTEGER NOT NULL DEFAULT 1,
      sensitive INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT, version INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (product_id, key));
    INSERT INTO products VALUES
      ('BEZPECNE_SE_SAMEM','Bezpečně se Samem','["sam.training.core"]',
       '2026-12-10T00:00:00.000Z','popis','active',NULL,'2026-12-16T00:00:00.000Z');
    INSERT INTO features VALUES
      ('BEZPECNE_SE_SAMEM','freeCall','Volný hovor','',0,0,1,NULL,3),
      ('BEZPECNE_SE_SAMEM','safetyExit','Bezpečnostní východ','',0,0,1,NULL,2),
      ('BEZPECNE_SE_SAMEM','sync','Synchronizace','',1,1,0,NULL,1);
  `);
  old.close();
  try {
    const { app, base } = await start(dbPath);
    try {
      const products = await req(base, "/v1/admin/products", { token: ADMIN_TOKEN });
      const byId = Object.fromEntries(products.json.products.map((p) => [p.productId, p]));
      assert.equal(byId[SAM].status, "active");
      assert.equal(byId[SAM].activatedAt, "2026-12-10T00:00:00.000Z");
      assert.equal(byId[MAT].status, "prepared");
      assert.equal(byId[MINI].status, "prepared");
      const sam = await req(base, `/v1/products/${SAM}/features`);
      assert.equal(sam.json.features.freeCall, false);
      assert.equal(sam.json.features.safetyExit, false);
      assert.equal(sam.json.features.sync, true);
    } finally { await close(app); }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
