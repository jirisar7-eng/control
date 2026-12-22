/** Obchod (free store) v Controlu — lokální příprava
 * 21. 12. 2026: store_profil/store_vydani, vydávací manifest
 * jako jediný zdroj pravdy, schválení člověkem-neomezeným
 * adminem vázané na versionCode+SHA-256+otisk manifestu,
 * agentní token sám nevydává, veřejný řádek bez SHA/chyb.
 * Ukázková SHA/commit jsou vymyšlené, hesla nejsou skutečná. */
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import {
  ensureStoreTables, storeCanApprove, storeCanPrepare,
} from "../src/store-obchod.mjs";

const SUPER = "super-obchod@tatovacesta.cz";
const LIMITED = "matematika-obchod@tatovacesta.cz";
const PW = "testovaci-heslo-obchod-1";
const FAST = { N: 4096 };
const MAT = "MATEMATIKA_SE_SAMEM";
const SHA = "a".repeat(64);
const CERT = "b".repeat(64);

async function start() {
  const app = createApp({
    dbPath: ":memory:", cookieSecure: false,
    statusBaseUrl: "http://127.0.0.1:9",
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, {
  method = "GET", body, cookie, csrf, bearer, headers = {},
} = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
      ...headers,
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
  const json = await res.json().catch(() => null);
  return {
    status: res.status, json,
    cookie: res.headers.get("set-cookie")?.split(";")[0],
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
const close = (app) => new Promise((r) => app.server.close(r));

function profilBody(over = {}) {
  return {
    manifestProductId: "matematika-se-samem",
    packageId: "cz.tatovacesta.matematikasesamem",
    licence: "MIT",
    kategorie: ["Education", "Kids"],
    antiFeatures: [],
    vek: { minVek: 6, sDospelym: true,
      cilovaSkupina: "děti 1.–5. třídy ZŠ s rodičem" },
    popisy: {
      "cs-CZ": { title: "Matematika se Samem",
        shortDescription: "Matematika hrou pro 1.–5. třídu, bez známek.",
        fullDescription: "Veřejná alfa. Mise a klidné procvičování." },
      "sk-SK": { title: "Matematika so Samom",
        shortDescription: "Matematika hrou pre 1.–5. ročník, bez známok.",
        fullDescription: "Verejná alfa. Misie a pokojné precvičovanie." },
      "en-US": { title: "Maths with Sam",
        shortDescription: "Playful maths for grades 1-5, no grades.",
        fullDescription: "Public alpha. Missions and calm practice." },
    },
    grafika: { ikona: "images/icon.png",
      screenshoty: ["images/phoneScreenshots/1.png",
        "images/phoneScreenshots/2.png"] },
    sourceRepo: "https://github.com/jirisar7-eng/matematika-se-samem",
    privacyUrlCs: "https://matematika.tatovacesta.cz/soukromi/",
    privacyUrlSk: "https://matematika.tatovacesta.cz/sk/sukromie/",
    storeUrlFdroid: "https://status.tatovacesta.cz/fdroid/repo/",
    ...over,
  };
}
function vydaniBody(over = {}) {
  return {
    productId: MAT,
    versionName: "0.9.7",
    zakladniVersionCode: 19,
    waveId: "SYN-VLNA-2026-12-05",
    sha256: SHA,
    sizeBytes: 82438578,
    certSha256: CERT,
    podpisTyp: "release",
    sourceCommit: "c".repeat(40),
    apkUrl: "https://soubory.tatovacesta.cz/matematika-se-samem/" +
      "matematika-se-samem-0.9.7-store.apk",
    releaseNotes: {
      "cs-CZ": "Nové mise a opravy zobrazení.",
      "sk-SK": "Nové misie a opravy zobrazenia.",
      "en-US": "New missions and display fixes.",
    },
    ...over,
  };
}
async function seedDraft(f) {
  const p = await req(f.base, `/v1/admin/store/profil/${MAT}`, {
    method: "PUT", ...f.super, body: profilBody(),
  });
  assert.equal(p.status, 200, JSON.stringify(p.json));
  const v = await req(f.base, "/v1/admin/store/vydani", {
    method: "POST", ...f.super, body: vydaniBody(),
  });
  assert.equal(v.status, 201, JSON.stringify(v.json));
  return v.json.vydani;
}

test("administrace má sekci Obchod a skripty se parsují", () => {
  assert.ok(ADMIN_HTML.includes('id="storeBox"'));
  assert.ok(ADMIN_HTML.includes("Obchod (free store)"));
  assert.ok(ADMIN_HTML.includes("nic se samo nepublikuje ven"));
  for (const m of ADMIN_HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    assert.doesNotThrow(() => new Function(m[1]));
  }
});

test("migrace tabulek je aditivní a idempotentní", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE products (product_id TEXT PRIMARY KEY)");
  ensureStoreTables(db);
  ensureStoreTables(db);
  const names = db.prepare(
    "SELECT name FROM sqlite_master WHERE type='table'").all()
    .map((r) => r.name);
  assert.ok(names.includes("store_profil"));
  assert.ok(names.includes("store_vydani"));
  db.close();
});

test("profil, návrh vydání a manifest jako zdroj pravdy", async () => {
  const f = await fixture();
  try {
    const vydani = await seedDraft(f);
    assert.equal(vydani.stav, "navrh");
    assert.equal(vydani.versionCode, 191);
    assert.equal(vydani.tag, "v0.9.7-store.191");
    const m = await req(f.base,
      `/v1/admin/store/vydani/${vydani.id}/manifest`, { ...f.super });
    assert.equal(m.status, 200);
    assert.deepEqual(m.json.chyby, []);
    assert.equal(m.json.manifest.schemaVersion, 2);
    assert.equal(m.json.manifest.unsignedSha256, SHA);
    assert.equal(m.json.manifest.signedSha256, null);
    assert.equal(m.json.manifest.productId, "matematika-se-samem");
    assert.equal(m.json.manifest.packageId,
      "cz.tatovacesta.matematikasesamem");
    assert.equal(m.json.manifest.flavor, "store");
    assert.equal(m.json.manifest.vlastniUpdater, false);
    assert.equal(m.json.manifest.podpis.typ, "release");
    assert.match(m.json.manifestCoreSha256, /^[a-f0-9]{64}$/);
    // Návrh se veřejně neukazuje.
    const pub = await req(f.base, "/v1/public/store");
    assert.deepEqual(pub.json.store, []);
  } finally { await close(f.app); }
});

test("neplatný profil i vydání se odmítnou se seznamem chyb", async () => {
  const f = await fixture();
  try {
    const badProfil = await req(f.base,
      `/v1/admin/store/profil/${MAT}`, {
        method: "PUT", ...f.super,
        body: profilBody({ licence: "Proprietary",
          vek: { minVek: 6, sDospelym: false } }),
      });
    assert.equal(badProfil.status, 400);
    assert.ok(badProfil.json.chyby.length >= 2);
    await seedDraft(f);
    const badVc = await req(f.base, "/v1/admin/store/vydani", {
      method: "POST", ...f.super,
      body: vydaniBody({ versionCode: 190 }),
    });
    assert.equal(badVc.status, 400);
    const dupe = await req(f.base, "/v1/admin/store/vydani", {
      method: "POST", ...f.super, body: vydaniBody(),
    });
    assert.equal(dupe.status, 409);
    assert.equal(dupe.json.error, "store_version_code_exists");
    const debug = await req(f.base, "/v1/admin/store/vydani", {
      method: "POST", ...f.super,
      body: vydaniBody({ zakladniVersionCode: 20,
        podpisTyp: "debug",
        apkUrl: "https://soubory.tatovacesta.cz/matematika-se-samem/" +
          "matematika-se-samem-0.9.7-store.apk" }),
    });
    assert.equal(debug.status, 400);
  } finally { await close(f.app); }
});

test("schválení váže artefakt, publikace až po vlně, veřejný řádek bez SHA", async () => {
  const f = await fixture();
  try {
    const vydani = await seedDraft(f);
    const mismatch = await req(f.base,
      `/v1/admin/store/vydani/${vydani.id}/schvalit`, {
        method: "POST", ...f.super,
        body: { confirm: true, versionCode: 191, sha256: "d".repeat(64) },
      });
    assert.equal(mismatch.status, 409);
    assert.equal(mismatch.json.error, "store_approval_binding_mismatch");
    const approved = await req(f.base,
      `/v1/admin/store/vydani/${vydani.id}/schvalit`, {
        method: "POST", ...f.super,
        body: { confirm: true, versionCode: 191, sha256: SHA },
      });
    assert.equal(approved.status, 200, JSON.stringify(approved.json));
    assert.equal(approved.json.vydani.stav, "schvaleno");
    assert.equal(approved.json.vydani.schvaleni.role, "neomezeny-admin");
    assert.equal(approved.json.vydani.schvaleni.schvalil, SUPER);
    const noWave = await req(f.base,
      `/v1/admin/store/vydani/${vydani.id}/publikovat`, {
        method: "POST", ...f.super, body: { confirm: true },
      });
    assert.equal(noWave.status, 409);
    assert.equal(noWave.json.error, "store_wave_not_confirmed");
    // Publikace bez podepsané APK (signed SHA z consume) neprojde.
    const unsignedPublish = await req(f.base,
      `/v1/admin/store/vydani/${vydani.id}/publikovat`, {
        method: "POST", ...f.super,
        body: { confirm: true, waveDokoncena: true,
          signedSha256: SHA },
      });
    assert.equal(unsignedPublish.status, 409);
    assert.equal(unsignedPublish.json.error,
      "store_signed_artifact_required");
    // Simulace consume podpisové služby (reálný tok kryje
    // signing-approval test): spotřebovaný lístek téže
    // generace + signed pole vydání.
    const SIGNED = "f".repeat(64);
    const gen = f.app.db.prepare(
      "SELECT schvaleni_generace AS g FROM store_vydani WHERE id = ?",
    ).get(vydani.id).g;
    f.app.db.prepare(
      `INSERT INTO store_signing_approval
         (id, vydani_id, product_id, package_id, version_code,
          sha256, manifest_sha256, nonce_hash, stav, generation,
          claimed_at, expires_at, consumed_at, signed_sha256,
          signed_size_bytes, cert_sha256)
       VALUES ('test-ticket-1', ?, ?, ?, 191, ?, ?, 'x',
         'consumed', ?, '2026-12-21T12:00:00.000Z',
         '2026-12-21T12:10:00.000Z', '2026-12-21T12:05:00.000Z',
         ?, 12345, ?)`,
    ).run(vydani.id, vydani.productId,
      "cz.tatovacesta.matematikasesamem", SHA, "e".repeat(64),
      gen, SIGNED, CERT);
    f.app.db.prepare(
      `UPDATE store_vydani SET signed_sha256 = ?,
         signed_size_bytes = 12345,
         signed_at = '2026-12-21T12:05:00.000Z' WHERE id = ?`,
    ).run(SIGNED, vydani.id);
    // Špatné potvrzení signed SHA také neprojde.
    const wrongSigned = await req(f.base,
      `/v1/admin/store/vydani/${vydani.id}/publikovat`, {
        method: "POST", ...f.super,
        body: { confirm: true, waveDokoncena: true,
          signedSha256: SHA },
      });
    assert.equal(wrongSigned.status, 409);
    const published = await req(f.base,
      `/v1/admin/store/vydani/${vydani.id}/publikovat`, {
        method: "POST", ...f.super,
        body: { confirm: true, waveDokoncena: true,
          signedSha256: SIGNED },
      });
    assert.equal(published.status, 200, JSON.stringify(published.json));
    assert.equal(published.json.vydani.signedSha256, SIGNED);
    assert.equal(published.json.vydani.unsignedSha256, SHA);
    assert.equal(published.json.vydani.stav, "publikovano");
    assert.ok(published.json.vydani.publishedAt);
    const pub = await req(f.base, "/v1/public/store");
    assert.equal(pub.json.store.length, 1);
    assert.equal(pub.json.store[0].obchod.verze, "0.9.7");
    assert.equal(pub.json.store[0].obchod.odkazFdroid,
      "https://status.tatovacesta.cz/fdroid/repo/");
    assert.ok(!JSON.stringify(pub.json).includes(SHA),
      "SHA ven nejde");
    assert.ok(!JSON.stringify(pub.json).includes("schvalil"));
    // Launcher karta nese obchodní řádek, default pohled také.
    const launcher = await req(f.base,
      "/v1/public/projects?view=launcher");
    const card = launcher.json.projects
      .find((c) => c.slug === "matematika-se-samem");
    // Karta Matematiky je v seedu skrytá: ven nejde ani obchod.
    assert.equal(card, undefined);
    // Stažení vydání veřejný řádek zase schová.
    const withdrawn = await req(f.base,
      `/v1/admin/store/vydani/${vydani.id}/stahnout`, {
        method: "POST", ...f.super, body: { confirm: true },
      });
    assert.equal(withdrawn.json.vydani.stav, "stazeno");
    const pub2 = await req(f.base, "/v1/public/store");
    assert.deepEqual(pub2.json.store, []);
  } finally { await close(f.app); }
});

test("změna profilu po schválení publikaci zablokuje", async () => {
  const f = await fixture();
  try {
    const vydani = await seedDraft(f);
    await req(f.base, `/v1/admin/store/vydani/${vydani.id}/schvalit`, {
      method: "POST", ...f.super,
      body: { confirm: true, versionCode: 191, sha256: SHA },
    });
    const changed = profilBody();
    changed.popisy["cs-CZ"].fullDescription = "Změněný popis po schválení.";
    const put = await req(f.base, `/v1/admin/store/profil/${MAT}`, {
      method: "PUT", ...f.super, body: changed,
    });
    assert.equal(put.status, 200);
    const published = await req(f.base,
      `/v1/admin/store/vydani/${vydani.id}/publikovat`, {
        method: "POST", ...f.super,
        body: { confirm: true, waveDokoncena: true },
      });
    assert.equal(published.status, 409);
    assert.equal(published.json.error,
      "store_manifest_changed_after_approval");
  } finally { await close(f.app); }
});

test("omezený účet čte své, nepřipravuje ani neschvaluje", async () => {
  const f = await fixture();
  try {
    const vydani = await seedDraft(f);
    const list = await req(f.base, "/v1/admin/store", { ...f.limited });
    assert.equal(list.status, 200);
    assert.equal(list.json.profily.length, 1);
    assert.equal(list.json.canPrepare, false);
    assert.equal(list.json.canApprove, false);
    const put = await req(f.base, `/v1/admin/store/profil/${MAT}`, {
      method: "PUT", ...f.limited, body: profilBody(),
    });
    assert.equal(put.status, 403);
    const approve = await req(f.base,
      `/v1/admin/store/vydani/${vydani.id}/schvalit`, {
        method: "POST", ...f.limited,
        body: { confirm: true, versionCode: 191, sha256: SHA },
      });
    assert.equal(approve.status, 403);
  } finally { await close(f.app); }
});

test("plný agentní token připraví, ale sám nevydává", async () => {
  const f = await fixture();
  try {
    const vydani = await seedDraft(f);
    const tok = await req(f.base, "/v1/admin/agent-tokens", {
      method: "POST", ...f.super,
      body: { personName: "Testovací Osoba", name: "sofie", subjectType: "agent",
        scopes: ["control:read", "admin:write"], allProjects: true },
    });
    assert.equal(tok.status, 201, JSON.stringify(tok.json));
    const bearer = tok.json.agentTokenValue;
    // Příprava přes zrcadlo: nový návrh vydání projde.
    const draft = await req(f.base, "/v1/agent/admin/store/vydani", {
      method: "POST", bearer,
      headers: { "idempotency-key": "test-obchod-draft-1" },
      body: vydaniBody({ versionName: "0.9.8",
        zakladniVersionCode: 20, sha256: "e".repeat(64),
        apkUrl: "https://soubory.tatovacesta.cz/matematika-se-samem/" +
          "matematika-se-samem-0.9.8-store.apk" }),
    });
    assert.equal(draft.status, 201, JSON.stringify(draft.json));
    // Schválení přes zrcadlo: hard deny i pro plný token.
    const approve = await req(f.base,
      `/v1/agent/admin/store/vydani/${vydani.id}/schvalit`, {
        method: "POST", bearer,
        headers: { "idempotency-key": "test-obchod-approve-1" },
        body: { confirm: true, versionCode: 191, sha256: SHA },
      });
    assert.equal(approve.status, 403);
    assert.equal(approve.json.error, "agent_policy_denied");
    // Jednotkově: canApprove jen člověk-session neomezený.
    assert.equal(storeCanApprove(
      { kind: "agent", fullAdmin: true, projectScope: "all" }), false);
    assert.equal(storeCanApprove(
      { kind: "token", projectScope: "all" }), false);
    assert.equal(storeCanApprove(
      { kind: "session", projectScope: "all" }), true);
    assert.equal(storeCanPrepare(
      { kind: "agent", fullAdmin: true, projectScope: "all" }), true);
    assert.equal(storeCanPrepare(
      { kind: "agent", fullAdmin: false, projectScope: "all" }), false);
  } finally { await close(f.app); }
});
