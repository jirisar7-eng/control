/** Schvalovací rozhraní Controlu pro podpisovou službu
 * 21. 12. 2026: claim/consume jen s vlastním servisním
 * tokenem, jen schválené vydání člověkem-neomezeným adminem,
 * vazba balíček+versionCode+SHA-256+otisk manifestu,
 * jednorázový lístek, replay odmítnutý, audit bez tajemství.
 * Tokeny/SHA v testu jsou vymyšlené. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";

const SUPER = "super-podpis@tatovacesta.cz";
const PW = "testovaci-heslo-podpis-1";
const FAST = { N: 4096 };
const MAT = "MATEMATIKA_SE_SAMEM";
const PKG = "cz.tatovacesta.matematikasesamem";
const SHA = "a".repeat(64);
const SIGNED_SHA = "f".repeat(64);
const CERT = "b".repeat(64);
const SERVICE_TOKEN = "test-signing-service-token-0123456789abcdef";
const APPROVAL_HMAC = "test-approval-hmac-0123456789abcdef0123";

async function start(options = {}) {
  const app = createApp({
    dbPath: ":memory:", cookieSecure: false,
    statusBaseUrl: "http://127.0.0.1:9",
    signingServiceToken: SERVICE_TOKEN,
    signingApprovalHmacSecret: APPROVAL_HMAC,
    ...options,
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, {
  method = "GET", body, cookie, csrf, bearer, serviceToken,
  headers = {},
} = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
      ...(serviceToken !== undefined
        ? { "x-signing-service-token": serviceToken } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML */ }
  return { status: res.status, json, text,
    headers: res.headers };
}
async function login(base) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: SUPER, password: PW }),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json,
    cookie: res.headers.get("set-cookie")?.split(";")[0],
    csrf: json?.csrfToken };
}
const close = (app) => new Promise((r) => app.server.close(r));

function profilBody(over = {}) {
  return {
    manifestProductId: "matematika-se-samem",
    packageId: PKG,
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
    ...over,
  };
}
function vydaniBody(over = {}) {
  return {
    productId: MAT,
    versionName: "0.9.6",
    zakladniVersionCode: 96,
    waveId: "SYN-VLNA-2026-12-05",
    sha256: SHA,
    sizeBytes: 82438578,
    certSha256: CERT,
    podpisTyp: "release",
    sourceCommit: "c".repeat(40),
    apkUrl: "https://soubory.tatovacesta.cz/matematika-se-samem/" +
      "matematika-se-samem-0.9.6-store.apk",
    releaseNotes: {
      "cs-CZ": "Nové mise a opravy zobrazení.",
      "sk-SK": "Nové misie a opravy zobrazenia.",
      "en-US": "New missions and display fixes.",
    },
    ...over,
  };
}
async function fixture(options = {}) {
  const { app, base } = await start(options);
  await createOrResetAdminUser(app.db, SUPER, PW,
    { scryptParams: FAST });
  const superLogin = await login(base);
  assert.equal(superLogin.status, 200);
  const p = await req(base, `/v1/admin/store/profil/${MAT}`, {
    method: "PUT", ...superLogin, body: profilBody(),
  });
  assert.equal(p.status, 200, JSON.stringify(p.json));
  const v = await req(base, "/v1/admin/store/vydani", {
    method: "POST", ...superLogin, body: vydaniBody(),
  });
  assert.equal(v.status, 201, JSON.stringify(v.json));
  const vydani = v.json.vydani;
  assert.equal(vydani.versionCode, 961);
  const m = await req(base,
    `/v1/admin/store/vydani/${vydani.id}/manifest`,
    { ...superLogin });
  assert.equal(m.status, 200);
  return { app, base, super: superLogin, vydani,
    manifestSha256: m.json.manifestCoreSha256 };
}
async function approve(f) {
  const r = await req(f.base,
    `/v1/admin/store/vydani/${f.vydani.id}/schvalit`, {
      method: "POST", ...f.super,
      body: { confirm: true, versionCode: 961, sha256: SHA },
    });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  // Otisk jádra manifestu se schválením nemění (stavové pole).
  const m = await req(f.base,
    `/v1/admin/store/vydani/${f.vydani.id}/manifest`,
    { ...f.super });
  f.manifestSha256 = m.json.manifestCoreSha256;
  return r;
}
function claimBody(f, over = {}) {
  return { packageId: PKG, versionCode: 961,
    unsignedSha256: SHA,
    manifestSha256: f.manifestSha256, ...over };
}
function claim(f, over = {}, auth = { serviceToken: SERVICE_TOKEN }) {
  return req(f.base, "/v1/internal/signing/approvals/claim", {
    method: "POST", ...auth, body: claimBody(f, over),
  });
}
function auditRows(app) {
  return app.db.prepare(
    "SELECT action, detail_json FROM audit ORDER BY id").all();
}

test("claim+consume schváleného vydání, replay odmítnutý", async () => {
  const f = await fixture();
  try {
    await approve(f);
    const c = await claim(f);
    assert.equal(c.status, 201, JSON.stringify(c.json));
    const a = c.json.approval;
    assert.ok(a.approvalId);
    assert.ok(a.nonce.length >= 32);
    assert.ok(Date.parse(a.expiresAt) > Date.now());
    assert.equal(a.certSha256, CERT);
    assert.equal(a.schvalil, SUPER);
    assert.equal(a.unsignedSha256, SHA);
    assert.equal(a.ttlSeconds, 600);
    // HMAC schválení pro portál: vazba + podpis ověřitelný
    // kanonickým řetězcem portálu, platnost max. 600 s.
    const { createHmac } = await import("node:crypto");
    const va = a.vaultApproval;
    assert.equal(va.approvalId, a.approvalId);
    assert.equal(va.packageName, PKG);
    assert.equal(va.apkSha256, SHA);
    assert.equal(va.manifestHash, f.manifestSha256);
    assert.ok(va.expiresAt - va.issuedAt <= 600);
    const expected = createHmac("sha256", APPROVAL_HMAC).update([
      "synthesis-release-approval:v1", va.approvalId,
      va.packageName, String(va.versionCode), va.apkSha256,
      va.manifestHash, va.approvedBy, String(va.issuedAt),
      String(va.expiresAt),
    ].join("\n")).digest("hex");
    assert.equal(va.signature, expected);
    assert.equal(c.headers.get("cache-control"), "no-store");
    // Druhý claim během platného lístku = odmítnuto.
    const again = await claim(f);
    assert.equal(again.status, 409);
    assert.equal(again.json.error, "signing_approval_already_claimed");
    // Špatný nonce consume neprojde.
    const badNonce = await req(f.base,
      `/v1/internal/signing/approvals/${a.approvalId}/consume`, {
        method: "POST", serviceToken: SERVICE_TOKEN,
        body: { nonce: "spatny-nonce", signedSha256: SIGNED_SHA, signedSizeBytes: 12345,
          certSha256: CERT },
      });
    assert.equal(badNonce.status, 403);
    // Cizí certifikát consume neprojde.
    const badCert = await req(f.base,
      `/v1/internal/signing/approvals/${a.approvalId}/consume`, {
        method: "POST", serviceToken: SERVICE_TOKEN,
        body: { nonce: a.nonce, signedSha256: SIGNED_SHA, signedSizeBytes: 12345,
          certSha256: "d".repeat(64) },
      });
    assert.equal(badCert.status, 409);
    assert.equal(badCert.json.error, "signing_cert_mismatch");
    const consumed = await req(f.base,
      `/v1/internal/signing/approvals/${a.approvalId}/consume`, {
        method: "POST", serviceToken: SERVICE_TOKEN,
        body: { nonce: a.nonce, signedSha256: SIGNED_SHA, signedSizeBytes: 12345,
          certSha256: CERT },
      });
    assert.equal(consumed.status, 200, JSON.stringify(consumed.json));
    assert.equal(consumed.json.approval.stav, "consumed");
    assert.equal(consumed.json.approval.signedSha256, SIGNED_SHA);
    assert.equal(consumed.json.approval.unsignedSha256, SHA);
    // Signed SHA zapsané do vydání, manifest schema v2 ho nese
    // a otisk jádra se zápisem nezměnil.
    const m2 = await req(f.base,
      `/v1/admin/store/vydani/${f.vydani.id}/manifest`,
      { ...f.super });
    assert.equal(m2.json.manifest.schemaVersion, 2);
    assert.equal(m2.json.manifest.unsignedSha256, SHA);
    assert.equal(m2.json.manifest.signedSha256, SIGNED_SHA);
    assert.equal(m2.json.manifestCoreSha256, f.manifestSha256);
    // Replay consume i claim po spotřebování = odmítnuto.
    const replayConsume = await req(f.base,
      `/v1/internal/signing/approvals/${a.approvalId}/consume`, {
        method: "POST", serviceToken: SERVICE_TOKEN,
        body: { nonce: a.nonce, signedSha256: SIGNED_SHA, signedSizeBytes: 12345,
          certSha256: CERT },
      });
    assert.equal(replayConsume.status, 409);
    assert.equal(replayConsume.json.error, "signing_approval_consumed");
    const replayClaim = await claim(f);
    assert.equal(replayClaim.status, 409);
    assert.equal(replayClaim.json.error, "signing_approval_consumed");
    // Audit bez tokenu a nonce.
    const auditText = JSON.stringify(auditRows(f.app));
    assert.ok(auditText.includes("signing_approval_claimed"));
    assert.ok(auditText.includes("signing_approval_consumed"));
    assert.ok(!auditText.includes(SERVICE_TOKEN));
    assert.ok(!auditText.includes(a.nonce));
    assert.ok(!auditText.includes(APPROVAL_HMAC));
    assert.ok(!auditText.includes(a.vaultApproval.signature));
  } finally { await close(f.app); }
});

test("burn spálí schválení, nové schválení člověkem zvýší generaci", async () => {
  const f = await fixture();
  try {
    await approve(f);
    const c1 = await claim(f);
    assert.equal(c1.status, 201);
    const a1 = c1.json.approval;
    const burn = await req(f.base,
      `/v1/internal/signing/approvals/${a1.approvalId}/burn`, {
        method: "POST", serviceToken: SERVICE_TOKEN,
        body: { nonce: a1.nonce, reason: "signer_unavailable" },
      });
    assert.equal(burn.status, 200, JSON.stringify(burn.json));
    assert.equal(burn.json.approval.stav, "burned");
    // Lidské schválení padlo: claim bez nového schválení neprojde.
    const claimAfterBurn = await claim(f);
    assert.equal(claimAfterBurn.status, 409);
    assert.equal(claimAfterBurn.json.error,
      "signing_release_not_approved");
    // Replay burnu i consume spáleného lístku odmítnuty.
    const burnReplay = await req(f.base,
      `/v1/internal/signing/approvals/${a1.approvalId}/burn`, {
        method: "POST", serviceToken: SERVICE_TOKEN,
        body: { nonce: a1.nonce, reason: "signer_unavailable" },
      });
    assert.equal(burnReplay.status, 409);
    const consumeBurned = await req(f.base,
      `/v1/internal/signing/approvals/${a1.approvalId}/consume`, {
        method: "POST", serviceToken: SERVICE_TOKEN,
        body: { nonce: a1.nonce, signedSha256: SIGNED_SHA,
          signedSizeBytes: 12345, certSha256: CERT },
      });
    assert.equal(consumeBurned.status, 409);
    assert.equal(consumeBurned.json.error,
      "signing_approval_burned");
    // Nové schválení člověkem: vyšší generace, nový claim projde.
    await approve(f);
    const c2 = await claim(f);
    assert.equal(c2.status, 201, JSON.stringify(c2.json));
    assert.ok(c2.json.approval.generation > a1.generation);
    assert.notEqual(c2.json.approval.approvalId, a1.approvalId);
    const auditText = JSON.stringify(auditRows(f.app));
    assert.ok(auditText.includes("signing_approval_burned"));
    assert.ok(!auditText.includes(a1.nonce));
  } finally { await close(f.app); }
});

test("neschválené, změněný SHA/manifest a cizí balíček neprojdou", async () => {
  const f = await fixture();
  try {
    // Návrh (navrh) se nepodepisuje.
    const draft = await claim(f);
    assert.equal(draft.status, 409);
    assert.equal(draft.json.error, "signing_release_not_approved");
    await approve(f);
    const badSha = await claim(f,
      { unsignedSha256: "d".repeat(64) });
    assert.equal(badSha.status, 409);
    assert.equal(badSha.json.error,
      "signing_approval_binding_mismatch");
    const badManifest = await claim(f,
      { manifestSha256: "e".repeat(64) });
    assert.equal(badManifest.status, 409);
    assert.equal(badManifest.json.error,
      "signing_approval_binding_mismatch");
    const foreign = await claim(f,
      { packageId: "cz.example.cizi" });
    assert.equal(foreign.status, 404);
    assert.equal(foreign.json.error, "signing_release_not_found");
    const badVc = await claim(f, { versionCode: 971 });
    assert.equal(badVc.status, 404);
    const invalid = await claim(f,
      { unsignedSha256: "neplatne" });
    assert.equal(invalid.status, 400);
    // Změna profilu po schválení: otisk manifestu nesedí.
    const changed = profilBody();
    changed.popisy["cs-CZ"].fullDescription =
      "Změněný popis po schválení.";
    const put = await req(f.base, `/v1/admin/store/profil/${MAT}`, {
      method: "PUT", ...f.super, body: changed,
    });
    assert.equal(put.status, 200);
    const afterChange = await claim(f);
    assert.equal(afterChange.status, 409);
    assert.equal(afterChange.json.error,
      "signing_approval_binding_mismatch");
  } finally { await close(f.app); }
});

test("špatný token služby i agentní token odmítnuty, bez env 503", async () => {
  const f = await fixture();
  try {
    await approve(f);
    const noToken = await claim(f, {}, {});
    assert.equal(noToken.status, 401);
    const wrong = await claim(f, {},
      { serviceToken: "spatny-token-sluzby-0123456789abcdef" });
    assert.equal(wrong.status, 401);
    // Plný agentní token Sofie sem nepatří.
    const tok = await req(f.base, "/v1/admin/agent-tokens", {
      method: "POST", ...f.super,
      body: { personName: "Testovací Osoba", name: "sofie", subjectType: "agent",
        scopes: ["control:read", "admin:write"], allProjects: true },
    });
    assert.equal(tok.status, 201, JSON.stringify(tok.json));
    const bearer = tok.json.agentTokenValue;
    const asBearer = await claim(f, {}, { bearer });
    assert.equal(asBearer.status, 401);
    const asServiceHeader = await claim(f, {},
      { serviceToken: bearer });
    assert.equal(asServiceHeader.status, 401);
    // Session člověka také ne (rozhraní je jen pro službu).
    const asSession = await req(f.base,
      "/v1/internal/signing/approvals/claim", {
        method: "POST", ...f.super, body: claimBody(f),
      });
    assert.equal(asSession.status, 401);
    const get = await req(f.base,
      "/v1/internal/signing/approvals/claim",
      { serviceToken: SERVICE_TOKEN });
    assert.equal(get.status, 405);
    const auditText = JSON.stringify(auditRows(f.app));
    assert.ok(auditText.includes("bearer_token_rejected"));
    assert.ok(!auditText.includes(bearer));
    assert.ok(!auditText.includes(SERVICE_TOKEN));
  } finally { await close(f.app); }

  // Bez tokenu v env/options je rozhraní vypnuté (fail-closed),
  // i kdyby služba poslala nějaký token.
  const off = await fixture({ signingServiceToken: null });
  try {
    await approve(off);
    const r = await claim(off);
    assert.equal(r.status, 503);
    assert.equal(r.json.error, "signing_service_not_configured");
  } finally { await close(off.app); }
  // Bez HMAC tajemství je rozhraní také vypnuté.
  const noHmac = await fixture(
    { signingApprovalHmacSecret: null });
  try {
    await approve(noHmac);
    const r = await claim(noHmac);
    assert.equal(r.status, 503);
    assert.equal(r.json.error, "signing_service_not_configured");
  } finally { await close(noHmac.app); }
  // Krátký token se nebere jako konfigurace.
  const short = await fixture({ signingServiceToken: "kratky" });
  try {
    const r = await req(short.base,
      "/v1/internal/signing/approvals/claim", {
        method: "POST", serviceToken: "kratky",
        body: claimBody(short),
      });
    assert.equal(r.status, 503);
  } finally { await close(short.app); }
});

test("vypršený lístek lze nahradit, stažené vydání se nepodepíše", async () => {
  const f = await fixture();
  try {
    await approve(f);
    const c1 = await claim(f);
    assert.equal(c1.status, 201);
    // Simulace expirace (pád služby před podpisem).
    f.app.db.prepare(
      `UPDATE store_signing_approval
          SET expires_at = '2000-01-01T00:00:00.000Z'
        WHERE id = ?`).run(c1.json.approval.approvalId);
    const expiredConsume = await req(f.base,
      `/v1/internal/signing/approvals/${c1.json.approval.approvalId}/consume`,
      { method: "POST", serviceToken: SERVICE_TOKEN,
        body: { nonce: c1.json.approval.nonce,
          signedSha256: SIGNED_SHA, signedSizeBytes: 12345,
          certSha256: CERT } });
    assert.equal(expiredConsume.status, 409);
    assert.equal(expiredConsume.json.error,
      "signing_approval_expired");
    const c2 = await claim(f);
    assert.equal(c2.status, 201, JSON.stringify(c2.json));
    assert.notEqual(c2.json.approval.approvalId,
      c1.json.approval.approvalId);
    // Stažení vydání během platného lístku consume zastaví.
    const withdrawn = await req(f.base,
      `/v1/admin/store/vydani/${f.vydani.id}/stahnout`, {
        method: "POST", ...f.super, body: { confirm: true },
      });
    assert.equal(withdrawn.status, 200);
    const consume = await req(f.base,
      `/v1/internal/signing/approvals/${c2.json.approval.approvalId}/consume`,
      { method: "POST", serviceToken: SERVICE_TOKEN,
        body: { nonce: c2.json.approval.nonce,
          signedSha256: SIGNED_SHA, signedSizeBytes: 12345,
          certSha256: CERT } });
    assert.equal(consume.status, 409);
    assert.equal(consume.json.error,
      "signing_release_not_approved");
    const claimWithdrawn = await claim(f);
    assert.equal(claimWithdrawn.status, 409);
  } finally { await close(f.app); }
});
