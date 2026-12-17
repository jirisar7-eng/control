// Etapa 3 návrhu Controlu (Jiří 15. 12. 2026): detailní
// obrazovky jako jeden vzor (drobečky, akce, historie z auditu)
// pro licenci, instalaci, uživatele, tiket s vláknem a funkci.
// Inline akce v seznamech zůstávají; na mobilu detail bez
// horizontálního posunu.
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";

const SUPER = "super-etapa3@tatovacesta.cz";
const PW = "testovaci-heslo-etapa3-1";
const SAM = "BEZPECNE_SE_SAMEM";

test("společný detailní vzor: drobečky, akce, pole, historie", () => {
  for (const text of [
    'id="detailBox"',
    'id="detailCrumbs"',
    'aria-label="Drobečková navigace detailu"',
    'id="detailTitle"',
    'id="detailActions"',
    'id="detailFields"',
    'id="detailExtra"',
    'id="detailHistory"',
    "Historie z auditu",
    "function openDetail(opts)",
    "function closeDetail()",
    "function controlHistory(params)",
    "function backendHistory(query, match)",
    "function mergedHistory(loaders)",
  ]) {
    assert.ok(ADMIN_HTML.includes(text), text);
  }
});

test("detail pro licenci, instalaci, uživatele, tiket s vláknem a funkci", () => {
  for (const text of [
    "function openLicenseDetail(kind, r)",
    "Detail licence",
    "function openInstallationDetail(i)",
    "Detail instalace",
    "function openUserDetail(u)",
    "Detail uživatele",
    "function openTicketDetail(t)",
    "Detail a vlákno",
    "Vlákno ticketu",
    "Původní zpráva",
    "Interní poznámka",
    "Odpověď odesílateli",
    "function openFeatureDetail(p, f)",
    "Detail funkce",
    "function openProjectDetail(prod)",
  ]) {
    assert.ok(ADMIN_HTML.includes(text), text);
  }
  // Historie každé entity z auditu (přesné filtry serveru).
  for (const text of [
    "licenseId: i.licenseId",
    "featureKey: f.key",
    'target: kind + "/" + r.id',
    'target: "users/" + u.id + "/role"',
    // Etapa 4: filtr ticketu kryje stav i přiřazení řešitele.
    'target: "tickets/" + t.id',
    '"ticket:" + t.id',
  ]) {
    assert.ok(ADMIN_HTML.includes(text), text);
  }
});

test("inline akce v seznamech zůstávají jako zkratky", () => {
  for (const text of [
    "toggleFeature(p, f)",
    '"Zneplatnit"',
    '"Schválit zdarma"',
    '"Uložit roli"',
    '"Uložit stav"',
    '"Smazat ticket"',
  ]) {
    assert.ok(ADMIN_HTML.includes(text), text);
  }
});

test("mobil: detail bez horizontálního posunu, světlý výchozí vzhled", () => {
  assert.ok(ADMIN_HTML.includes(".detailactions>button{flex:1 1 100%}"));
  assert.ok(ADMIN_HTML.includes(".detailfields dd{overflow-wrap:anywhere}"));
  assert.ok(ADMIN_HTML.includes(".history li{"));
  assert.ok(ADMIN_HTML.includes("overflow-wrap:anywhere"));
  // Výchozí světlý: tmavý jen po výslovné volbě v prohlížeči.
  assert.ok(ADMIN_HTML.includes('if(t==="dark")'));
  assert.ok(!ADMIN_HTML.includes('<html lang="cs" data-theme'));
});

test("historie entity z auditu: filtry licence/funkce/cíl v mezích oprávnění", async () => {
  const app = createApp({ dbPath: ":memory:", adminToken: "test-token-etapa3" });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  try {
    await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: { N: 4096 } });
    const loginRes = await fetch(`${base}/v1/admin/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: SUPER, password: PW }),
    });
    const loginJson = await loginRes.json();
    const cookie = (loginRes.headers.get("set-cookie") || "").split(";")[0];
    const csrf = loginJson.csrfToken;
    const headers = { cookie, "x-csrf-token": csrf, "content-type": "application/json" };

    const activation = await (await fetch(`${base}/v1/installations/activate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        productId: SAM,
        installationId: "123e4567-e89b-42d3-a456-426614174301",
        appVersion: "1.20.8", platform: "web",
      }),
    })).json();
    const licenseId = activation.license.licenseId;
    await fetch(`${base}/v1/admin/installations/${licenseId}/revoke`, {
      method: "POST", headers, body: "{}",
    });
    await fetch(`${base}/v1/admin/products/${SAM}/features/feedback`, {
      method: "POST", headers, body: JSON.stringify({ enabled: false }),
    });

    const byLicense = await (await fetch(
      `${base}/v1/admin/audit?productId=${SAM}&licenseId=${encodeURIComponent(licenseId)}`,
      { headers: { cookie } })).json();
    assert.deepEqual(byLicense.audit.map((a) => a.action),
      ["installation_revoked"]);
    assert.equal(byLicense.audit[0].licenseId, licenseId);

    const byFeature = await (await fetch(
      `${base}/v1/admin/audit?productId=${SAM}&featureKey=feedback`,
      { headers: { cookie } })).json();
    assert.deepEqual(byFeature.audit.map((a) => a.action), ["feature_toggled"]);
    assert.equal(byFeature.audit[0].featureKey, "feedback");

    // Citlivé brány se etapou 3 nezapínají.
    const products = await (await fetch(`${base}/v1/admin/products`, {
      headers: { cookie },
    })).json();
    const sam = products.products.find((p) => p.productId === SAM);
    for (const key of ["freeCall", "safetyExit"]) {
      const feature = sam.features.find((f) => f.key === key);
      assert.equal(feature.enabled, false, key);
      assert.equal(feature.sensitive, true, key);
    }
  } finally {
    await app.close();
  }
});
