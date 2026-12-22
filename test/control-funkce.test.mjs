/** Chybějící funkce Controlu (Jiří 15. 12. 2026 19:44–19:45):
 * účet administrátora (změna hesla, session, odhlášení ostatních),
 * export auditu do CSV, globální hledání, rychlé odkazy a stav
 * služeb, miniatury médií, jednotná multi-projekt administrace.
 * Testovací hesla nejsou skutečná. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { VOLUNTEER_HTML } from "../src/volunteer.mjs";
import { WEB_ADMIN_HTML } from "../src/web-admin.mjs";

const ADMIN_TOKEN = "test-admin-token-funkce";
const EMAIL = "admin-test@tatovacesta.cz";
const PW = "testovaci-heslo-puvodni-1";
const PW2 = "testovaci-heslo-nove-2";
const FAST = { N: 4096 };

async function start(options = {}) {
  const app = createApp({ dbPath: ":memory:", adminToken: ADMIN_TOKEN, ...options });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function login(base, password = PW) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password }),
  });
  const setCookie = res.headers.get("set-cookie");
  return {
    status: res.status,
    json: await res.json().catch(() => null),
    cookie: setCookie ? setCookie.split(";")[0] : null,
  };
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
  try { json = JSON.parse(text); } catch { /* CSV/HTML */ }
  return { status: res.status, json, text, headers: res.headers };
}

test("účet: jen session admina, token nestačí; session bez tokenů, odhlášení ostatních", async () => {
  const { app, base } = await start();
  try {
    await createOrResetAdminUser(app.db, EMAIL, PW, { scryptParams: FAST });
    const first = await login(base);
    const second = await login(base);
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);

    // Bez přihlášení 401, nouzový token 403 session_required.
    assert.equal((await req(base, "/v1/admin/account/sessions")).status, 401);
    for (const [method, path, body] of [
      ["GET", "/v1/admin/account/sessions", undefined],
      ["POST", "/v1/admin/account/sessions/revoke-others", {}],
      ["POST", "/v1/admin/account/password",
        { currentPassword: PW, newPassword: PW2, confirmPassword: PW2 }],
    ]) {
      const r = await req(base, path, { method, body, token: ADMIN_TOKEN });
      assert.equal(r.status, 403, path);
      assert.equal(r.json.error, "session_required", path);
    }

    const list = await req(base, "/v1/admin/account/sessions", { cookie: first.cookie });
    assert.equal(list.status, 200);
    assert.equal(list.json.sessions.length, 2);
    assert.equal(list.json.sessions.filter((s) => s.current).length, 1);
    for (const s of list.json.sessions) {
      assert.ok(s.createdAt && s.lastSeenAt && s.expiresAt);
      assert.deepEqual(Object.keys(s).sort(),
        ["createdAt", "current", "expiresAt", "lastSeenAt"]);
    }
    assert.equal(list.text.includes(first.cookie.split("=")[1]), false);

    // Mutace bez CSRF neprojde.
    assert.equal((await req(base, "/v1/admin/account/sessions/revoke-others",
      { method: "POST", cookie: first.cookie, body: {} })).status, 403);

    const revoked = await req(base, "/v1/admin/account/sessions/revoke-others", {
      method: "POST", cookie: first.cookie, csrf: first.json.csrfToken, body: {},
    });
    assert.equal(revoked.status, 200);
    assert.equal(revoked.json.revoked, 1);
    assert.equal((await req(base, "/v1/admin/session", { cookie: second.cookie })).status, 401);
    assert.equal((await req(base, "/v1/admin/session", { cookie: first.cookie })).status, 200);
    assert.ok(app.db.prepare(
      "SELECT 1 FROM audit WHERE action = 'admin_sessions_revoked_others'",
    ).get());
  } finally {
    await app.close();
  }
});

test("změna hesla: ověření současného, politika min 12, CSRF, audit bez hesla, ostatní session končí", async () => {
  const { app, base } = await start();
  try {
    await createOrResetAdminUser(app.db, EMAIL, PW, { scryptParams: FAST });
    const first = await login(base);
    const second = await login(base);
    const change = (body, opts = {}) => req(base, "/v1/admin/account/password", {
      method: "POST", cookie: first.cookie, csrf: first.json.csrfToken, body, ...opts,
    });

    assert.equal((await req(base, "/v1/admin/account/password", {
      method: "POST", cookie: first.cookie,
      body: { currentPassword: PW, newPassword: PW2, confirmPassword: PW2 },
    })).status, 403, "bez CSRF");

    const short = await change(
      { currentPassword: PW, newPassword: "kratke", confirmPassword: "kratke" });
    assert.equal(short.status, 400);
    assert.equal(short.json.error, "password_too_short");

    const mismatch = await change(
      { currentPassword: PW, newPassword: PW2, confirmPassword: PW2 + "x" });
    assert.equal(mismatch.status, 400);
    assert.equal(mismatch.json.error, "password_confirmation_mismatch");

    const same = await change(
      { currentPassword: PW, newPassword: PW, confirmPassword: PW });
    assert.equal(same.status, 400);
    assert.equal(same.json.error, "password_unchanged");

    const wrong = await change({
      currentPassword: "spatne-soucasne-heslo-1",
      newPassword: PW2, confirmPassword: PW2,
    });
    assert.equal(wrong.status, 401);
    assert.equal(wrong.json.error, "invalid_current_password");

    const ok = await change(
      { currentPassword: PW, newPassword: PW2, confirmPassword: PW2 });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.revokedOtherSessions, 1);
    // Aktuální session žije, ostatní ne; staré heslo neplatí, nové ano.
    assert.equal((await req(base, "/v1/admin/session", { cookie: first.cookie })).status, 200);
    assert.equal((await req(base, "/v1/admin/session", { cookie: second.cookie })).status, 401);
    assert.equal((await login(base, PW)).status, 401);
    assert.equal((await login(base, PW2)).status, 200);

    const audit = app.db.prepare("SELECT action, detail_json FROM audit").all();
    assert.ok(audit.some((a) => a.action === "admin_password_changed"));
    assert.ok(audit.some((a) => a.action === "admin_password_change_failed"));
    const auditText = JSON.stringify(audit);
    assert.equal(auditText.includes(PW), false);
    assert.equal(auditText.includes(PW2), false);
  } finally {
    await app.close();
  }
});

test("export auditu CSV: aktivní filtr, formula injection, redakce tajemství, hlavičky", async () => {
  const { app, base } = await start();
  try {
    await createOrResetAdminUser(app.db, EMAIL, PW, { scryptParams: FAST });
    const { cookie } = await login(base);
    const ins = app.db.prepare(
      `INSERT INTO audit (action, product_id, license_id, feature_key, detail_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    ins.run("=2+5+cmd|' /C calc'!A0", "BEZPECNE_SE_SAMEM", null, null,
      JSON.stringify({ actor: EMAIL, password: "tajne-heslo-123", note: "+SUM(A1:A2)" }),
      "2026-12-15T18:00:00.000Z");
    ins.run("feature_toggled", "BEZPECNE_SE_SAMEM", null, "feedback",
      JSON.stringify({ actor: EMAIL, from: true, to: false }),
      "2026-12-15T18:01:00.000Z");
    ins.run("jina_akce", null, null, null, "{}", "2026-12-15T18:02:00.000Z");

    assert.equal((await req(base, "/v1/admin/audit.csv")).status, 401);

    const all = await req(base, "/v1/admin/audit.csv", { cookie });
    assert.equal(all.status, 200);
    assert.match(all.headers.get("content-type"), /text\/csv/);
    assert.match(all.headers.get("content-disposition"),
      /attachment; filename="synthesis-control-audit-\d{4}-\d{2}-\d{2}\.csv"/);
    const raw = Buffer.from(await (await fetch(`${base}/v1/admin/audit.csv`, {
      headers: { cookie },
    })).arrayBuffer());
    assert.deepEqual([...raw.subarray(0, 3)], [0xef, 0xbb, 0xbf], "BOM pro Excel");
    assert.ok(all.text.includes('"id","created_at","action"'));
    // Vzorec na začátku buňky je zneškodněný apostrofem.
    assert.ok(all.text.includes("\"'=2+5"), all.text);
    assert.equal(all.text.includes('"=2+5'), false);
    // Tajemství v detailu je redigované, heslo v CSV není.
    assert.equal(all.text.includes("tajne-heslo-123"), false);
    assert.ok(all.text.includes("[redacted]"));

    const filtered = await req(
      base, "/v1/admin/audit.csv?action=feature_toggled", { cookie });
    assert.ok(filtered.text.includes("feature_toggled"));
    assert.equal(filtered.text.includes("jina_akce"), false);

    const searched = await req(base, "/v1/admin/audit.csv?q=jina", { cookie });
    assert.ok(searched.text.includes("jina_akce"));
    assert.equal(searched.text.includes("feature_toggled"), false);

    // Export se audituje (bez obsahu CSV).
    assert.ok(app.db.prepare(
      "SELECT COUNT(*) AS c FROM audit WHERE action = 'admin_audit_exported'",
    ).get().c >= 3);
  } finally {
    await app.close();
  }
});

test("multi-projekt: přehled projektů, druhý projekt, UI výběr a funkce podle projektu", async () => {
  const { app, base } = await start();
  try {
    await createOrResetAdminUser(app.db, EMAIL, PW, { scryptParams: FAST });
    const { cookie } = await login(base);
    const created = await req(base, "/v1/admin/products", {
      method: "POST", token: ADMIN_TOKEN,
      body: {
        productId: "DALSI_PROJEKT", name: "Další projekt Synthesis",
        entitlements: ["dalsi.core"],
        features: [{ key: "beta", name: "Beta", defaultEnabled: false, sensitive: false }],
      },
    });
    assert.equal(created.status, 201);

    const overview = await req(base, "/v1/admin/overview", { cookie });
    assert.equal(overview.status, 200);
    assert.ok(overview.json.controlVersion);
    assert.deepEqual(
      overview.json.projects.map((p) => p.productId).sort(),
      ["BEZPECNE_SE_SAMEM", "DALSI_PROJEKT",
        "MATEMATIKA_SE_SAMEM", "PIKTOS", "SAMOVY_MINIHY"],
    );
    // Připravené projekty jsou v přehledu vidět jako prepared.
    assert.equal(overview.json.projects.find(
      (p) => p.productId === "MATEMATIKA_SE_SAMEM").status, "prepared");
    assert.equal(overview.json.projects.find(
      (p) => p.productId === "SAMOVY_MINIHY").status, "prepared");
    assert.ok(overview.json.services.some(
      (s) => s.key === "control" && s.status === "ok" && s.version));
    // Stav služeb bez osobních údajů.
    assert.equal(JSON.stringify(overview.json.services).includes(EMAIL), false);

    const products = await req(base, "/v1/admin/products", { cookie });
    const dalsi = products.json.products.find((p) => p.productId === "DALSI_PROJEKT");
    assert.equal(dalsi.features[0].key, "beta");

    // UI: hlavní stránka výběr projektu, sekce Sama jen pro projekt Sama, RBAC poznámka.
    assert.ok(ADMIN_HTML.includes('id="projectCards"'));
    assert.ok(!ADMIN_HTML.includes('id="projectSelect"'));
    assert.ok(ADMIN_HTML.includes("jednotná administrace všech projektů Synthesis"));
    assert.ok(ADMIN_HTML.includes('data-project="sam"'));
    assert.ok(ADMIN_HTML.includes("samProjectActive"));
    assert.ok(ADMIN_HTML.includes("RBAC je výchozí model pro každý projekt"));
  } finally {
    await app.close();
  }
});

test("UI: globální hledání, rychlé odkazy, stav služeb, účet, export, CSP img-src", async () => {
  const { app, base } = await start();
  try {
    await createOrResetAdminUser(app.db, EMAIL, PW, { scryptParams: FAST });
    const { cookie } = await login(base);

    for (const needle of [
      'id="globalSearch"', "globalSearchResults", "SEARCH_INDEX",
      "Přepínače funkcí", "Tickety a podněty", "Knihovna médií",
      "Obsah webu a Puck editor", "Změna hesla a moje session",
      'ev.key !== "/"', "openSearchEntry(matches[0])",
      "Rychlé odkazy", "https://zachranar.tatovacesta.cz/",
      "Novinky a obsah", "Provoz a stav služeb", 'id="serviceStatus"',
      "Synthesis Control: běží, verze",
      'id="controlAuditExport"', "Exportovat audit do CSV",
      'id="passwordForm"', 'id="currentPassword"', 'id="newPassword"',
      'id="accountSessions"', 'id="revokeOtherSessions"',
      "Odhlásit ostatní session",
    ]) {
      assert.ok(ADMIN_HTML.includes(needle), needle);
    }

    const adminPage = await req(base, "/admin", { cookie });
    assert.match(adminPage.headers.get("content-security-policy"),
      /img-src 'self' data: https:/);
    const volunteerPage = await req(base, "/volunteer");
    assert.match(volunteerPage.headers.get("content-security-policy"),
      /img-src 'self' data: https:/);
    const webAdminPage = await req(base, "/web-admin");
    assert.match(webAdminPage.headers.get("content-security-policy"),
      /img-src 'self' data: https:/);
  } finally {
    await app.close();
  }
});

test("média: miniatura s alt textem a jen bezpečná adresa obrázku", () => {
  for (const html of [VOLUNTEER_HTML, WEB_ADMIN_HTML]) {
    assert.ok(html.includes("cmsMediaThumb"), "miniatura v knihovně médií");
    assert.ok(html.includes("media-thumb"));
    assert.ok(html.includes("img.alt = (m.alt || m.fileName"));
    assert.ok(html.includes('img.loading = "lazy"'));
    // Jen https / data:image / veřejná cesta média; javascript: nikdy.
    assert.ok(html.includes("data:image"));
    assert.ok(html.includes("/api/content/media/"));
    assert.equal(html.includes('img.src = m.url'), false);
  }
});
