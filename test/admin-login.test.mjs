/** Klasické přihlášení administrátora (1.20.0): e-mail + heslo,
 * serverová session cookie, CSRF, rate limit/zámek, audit s aktérem,
 * dva admin účty, migrace/seed a CLI založení účtu.
 * Testovací hesla níže nejsou skutečná; produkční hesla zadává Jiří
 * interaktivně na serveru a nikdy nepatří do kódu ani chatu. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { DatabaseSync } from "node:sqlite";
import { createApp } from "../src/server.mjs";
import {
  SCRYPT_PARAMS,
  createOrResetAdminUser,
  sessionTokenHash,
} from "../src/auth.mjs";
import { createAdmin } from "../src/create-admin.mjs";

const execFileAsync = promisify(execFile);
const ADMIN_TOKEN = "test-admin-token-login";
const JIRI = "jiri-test@tatovacesta.cz";
const SOFIE = "sofie-test@tatovacesta.cz";
const JIRI_PW = "testovaci-heslo-jiri-1";
const SOFIE_PW = "testovaci-heslo-sofie-1";
// Rychlejší scrypt jen pro testy; produkční parametry ověřuje
// samostatný test níže.
const FAST = { N: 4096 };

async function start(options = {}) {
  const app = createApp({ dbPath: ":memory:", adminToken: ADMIN_TOKEN, ...options });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}

async function addUser(app, email, password, opts = {}) {
  return createOrResetAdminUser(app.db, email, password, {
    scryptParams: FAST,
    ...opts,
  });
}

async function login(base, email, password, headers = {}) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({ email, password }),
  });
  const setCookie = res.headers.get("set-cookie");
  return {
    status: res.status,
    json: await res.json().catch(() => null),
    setCookie,
    cookie: setCookie ? setCookie.split(";")[0] : null,
    headers: res.headers,
  };
}

async function req(base, path, { method = "GET", body, cookie, csrf, token, headers = {} } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...(token ? { "x-control-admin-token": token } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML */ }
  return { status: res.status, json, text, headers: res.headers };
}

const toggle = (base, key, opts) =>
  req(base, `/v1/admin/products/BEZPECNE_SE_SAMEM/features/${key}`, {
    method: "POST",
    body: { enabled: false },
    ...opts,
  });

test("přihlášení: cookie atributy, session v DB jen jako hash, UI po přihlášení", async () => {
  const { app, base } = await start();
  try {
    await addUser(app, JIRI, JIRI_PW);

    // Bez session: přihlašovací formulář, admin API 401.
    const loginPage = await req(base, "/admin");
    assert.ok(loginPage.text.includes('id="loginForm"'));
    assert.equal((await req(base, "/v1/admin/overview")).status, 401);
    assert.equal((await req(base, "/v1/admin/session")).status, 401);

    const res = await login(base, JIRI, JIRI_PW);
    assert.equal(res.status, 200);
    assert.equal(res.json.email, JIRI);
    assert.ok(res.json.csrfToken);
    assert.match(res.setCookie, /^control_session=[^;]+/);
    assert.match(res.setCookie, /HttpOnly/);
    assert.match(res.setCookie, /Secure/);
    assert.match(res.setCookie, /SameSite=Strict/);
    assert.match(res.setCookie, /Path=\//);
    assert.match(res.setCookie, /Max-Age=43200/);

    // V DB je jen SHA-256 hash tokenu, ne token samotný.
    const token = decodeURIComponent(res.cookie.split("=")[1]);
    const rows = app.db.prepare("SELECT token_hash FROM admin_sessions").all();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].token_hash, sessionTokenHash(token));
    assert.notEqual(rows[0].token_hash, token);

    // Session endpoint + admin API + UI s účtem, bez token pole.
    const session = await req(base, "/v1/admin/session", { cookie: res.cookie });
    assert.equal(session.json.authenticated, true);
    assert.equal(session.json.email, JIRI);
    assert.equal(session.json.csrfToken, res.json.csrfToken);
    assert.equal((await req(base, "/v1/admin/overview", { cookie: res.cookie })).status, 200);
    const adminPage = await req(base, "/admin", { cookie: res.cookie });
    assert.ok(adminPage.text.includes("accountEmail"));
    assert.ok(adminPage.text.includes("Odhlásit se"));
    assert.equal(adminPage.text.includes("Admin token"), false);
    assert.equal(adminPage.text.includes("sessionStorage"), false);

    // Audit úspěchu s e-mailem, heslo nikde v auditu.
    const audit = app.db.prepare("SELECT action, detail_json FROM audit").all();
    assert.ok(audit.some((a) => a.action === "admin_login_success" &&
      JSON.parse(a.detail_json).email === JIRI));
    assert.equal(JSON.stringify(audit).includes(JIRI_PW), false);
  } finally {
    await app.close();
  }
});

test("heslo: produkční scrypt parametry v hash řetězci, žádný plaintext", async () => {
  const { app, base } = await start();
  try {
    await createOrResetAdminUser(app.db, JIRI, JIRI_PW); // produkční parametry
    const row = app.db.prepare("SELECT password_hash FROM admin_users").get();
    assert.match(
      row.password_hash,
      new RegExp(`^scrypt\\$${SCRYPT_PARAMS.N}\\$${SCRYPT_PARAMS.r}\\$${SCRYPT_PARAMS.p}\\$`),
    );
    assert.equal(row.password_hash.includes(JIRI_PW), false);
    assert.equal((await login(base, JIRI, JIRI_PW)).status, 200);
  } finally {
    await app.close();
  }
});

test("špatné heslo i neznámý e-mail: stejná generická chyba, audit bez hesla", async () => {
  const { app, base } = await start();
  try {
    await addUser(app, JIRI, JIRI_PW);
    const wrong = await login(base, JIRI, "uplne-spatne-heslo-1");
    const unknown = await login(base, "nikdo@tatovacesta.cz", "uplne-spatne-heslo-1");
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.deepEqual(wrong.json, unknown.json);
    assert.equal(wrong.json.error, "invalid_credentials");
    assert.equal(wrong.setCookie, null);
    const audit = app.db.prepare("SELECT action, detail_json FROM audit").all();
    assert.equal(audit.filter((a) => a.action === "admin_login_failed").length, 2);
    assert.equal(JSON.stringify(audit).includes("uplne-spatne-heslo-1"), false);
  } finally {
    await app.close();
  }
});

test("CSRF: mutace bez/špatného tokenu 403, se správným 200, cross-site 403, token fallback bez CSRF", async () => {
  const { app, base } = await start();
  try {
    await addUser(app, JIRI, JIRI_PW);
    const { cookie, json } = await login(base, JIRI, JIRI_PW);

    assert.equal((await toggle(base, "feedback", { cookie })).status, 403);
    const badCsrf = await toggle(base, "feedback", { cookie, csrf: "spatny" });
    assert.equal(badCsrf.status, 403);
    assert.equal(badCsrf.json.error, "csrf_failed");

    const crossSite = await toggle(base, "feedback", {
      cookie, csrf: json.csrfToken, headers: { origin: "https://evil.example" },
    });
    assert.equal(crossSite.status, 403);
    assert.equal(crossSite.json.error, "cross_site_forbidden");
    const fetchSite = await toggle(base, "feedback", {
      cookie, csrf: json.csrfToken, headers: { "sec-fetch-site": "cross-site" },
    });
    assert.equal(fetchSite.status, 403);

    const ok = await toggle(base, "feedback", { cookie, csrf: json.csrfToken });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.features.feedback, false);

    // Nouzový admin token přes hlavičku CSRF nepotřebuje.
    const viaToken = await req(
      base, "/v1/admin/products/BEZPECNE_SE_SAMEM/features/feedback",
      { method: "POST", token: ADMIN_TOKEN, body: { enabled: true } },
    );
    assert.equal(viaToken.status, 200);

    // Audit změny nese aktéra podle cesty přihlášení.
    const toggles = app.db
      .prepare("SELECT detail_json FROM audit WHERE action = 'feature_toggled' ORDER BY id")
      .all()
      .map((r) => JSON.parse(r.detail_json).actor);
    assert.deepEqual(toggles, [JIRI, "admin-token"]);
  } finally {
    await app.close();
  }
});

test("odhlášení zneplatní session; bez CSRF se neodhlásí", async () => {
  const { app, base } = await start();
  try {
    await addUser(app, JIRI, JIRI_PW);
    const { cookie, json } = await login(base, JIRI, JIRI_PW);

    const noCsrf = await req(base, "/v1/admin/logout", {
      method: "POST", cookie, body: {},
    });
    assert.equal(noCsrf.status, 403);
    assert.equal((await req(base, "/v1/admin/session", { cookie })).status, 200);

    const out = await req(base, "/v1/admin/logout", {
      method: "POST", cookie, csrf: json.csrfToken, body: {},
    });
    assert.equal(out.status, 200);
    assert.match(out.headers.get("set-cookie"), /Max-Age=0/);
    assert.equal((await req(base, "/v1/admin/session", { cookie })).status, 401);
    assert.equal((await req(base, "/v1/admin/overview", { cookie })).status, 401);
    const page = await req(base, "/admin", { cookie });
    assert.ok(page.text.includes('id="loginForm"'));
    assert.ok(app.db.prepare(
      "SELECT 1 FROM audit WHERE action = 'admin_logout'",
    ).get());
  } finally {
    await app.close();
  }
});

test("expirovaná session: 401, řádek smazaný, /admin ukáže formulář", async () => {
  const { app, base } = await start();
  try {
    await addUser(app, JIRI, JIRI_PW);
    const { cookie } = await login(base, JIRI, JIRI_PW);
    app.db.prepare("UPDATE admin_sessions SET expires_at = ?")
      .run(new Date(Date.now() - 1000).toISOString());
    assert.equal((await req(base, "/v1/admin/session", { cookie })).status, 401);
    assert.equal(
      app.db.prepare("SELECT COUNT(*) AS c FROM admin_sessions").get().c, 0,
    );
    assert.ok((await req(base, "/admin", { cookie })).text.includes('id="loginForm"'));
  } finally {
    await app.close();
  }
});

test("rate limit účet+IP: zámek po opakovaných pokusech, pak zase pustí", async () => {
  const { app, base } = await start({
    loginRateLimit: { accountIpMax: 3, ipMax: 100, accountMax: 100, windowMs: 60_000, lockMs: 400 },
  });
  try {
    await addUser(app, JIRI, JIRI_PW);
    for (let i = 0; i < 3; i += 1) {
      assert.equal((await login(base, JIRI, "spatne-heslo-12345")).status, 401);
    }
    // I správné heslo je během zámku odmítnuté s Retry-After.
    const locked = await login(base, JIRI, JIRI_PW);
    assert.equal(locked.status, 429);
    assert.equal(locked.json.error, "too_many_attempts");
    assert.ok(Number(locked.headers.get("retry-after")) >= 1);
    assert.ok(app.db.prepare(
      "SELECT 1 FROM audit WHERE action = 'admin_login_locked'",
    ).get());
    await new Promise((r) => setTimeout(r, 500));
    assert.equal((await login(base, JIRI, JIRI_PW)).status, 200);
  } finally {
    await app.close();
  }
});

test("rate limit IP: pokusy přes různé účty zamknou IP", async () => {
  const { app, base } = await start({
    loginRateLimit: { accountIpMax: 100, ipMax: 3, accountMax: 100, windowMs: 60_000, lockMs: 60_000 },
  });
  try {
    await addUser(app, JIRI, JIRI_PW);
    for (const email of ["a@tatovacesta.cz", "b@tatovacesta.cz", "c@tatovacesta.cz"]) {
      assert.equal((await login(base, email, "spatne-heslo-12345")).status, 401);
    }
    assert.equal((await login(base, JIRI, JIRI_PW)).status, 429);
  } finally {
    await app.close();
  }
});

test("dva admin účty (Jiří + Sofie): nezávislé session, audit aktéra, reset jednoho neovlivní druhého", async () => {
  const { app, base } = await start();
  try {
    await addUser(app, JIRI, JIRI_PW);
    await addUser(app, SOFIE, SOFIE_PW);
    const jiri = await login(base, JIRI, JIRI_PW);
    const sofie = await login(base, SOFIE, SOFIE_PW);
    assert.equal(jiri.status, 200);
    assert.equal(sofie.status, 200);
    assert.notEqual(jiri.cookie, sofie.cookie);

    assert.equal((await toggle(base, "feedback", {
      cookie: jiri.cookie, csrf: jiri.json.csrfToken,
    })).status, 200);
    assert.equal((await toggle(base, "sync", {
      cookie: sofie.cookie, csrf: sofie.json.csrfToken,
    })).status, 200);
    const actors = app.db
      .prepare("SELECT detail_json FROM audit WHERE action = 'feature_toggled' ORDER BY id")
      .all()
      .map((r) => JSON.parse(r.detail_json).actor);
    assert.deepEqual(actors, [JIRI, SOFIE]);
    const logins = app.db
      .prepare("SELECT detail_json FROM audit WHERE action = 'admin_login_success' ORDER BY id")
      .all()
      .map((r) => JSON.parse(r.detail_json).email);
    assert.deepEqual(logins, [JIRI, SOFIE]);

    // Odhlášení Sofie Jiřího session neruší.
    await req(base, "/v1/admin/logout", {
      method: "POST", cookie: sofie.cookie, csrf: sofie.json.csrfToken, body: {},
    });
    assert.equal((await req(base, "/v1/admin/session", { cookie: sofie.cookie })).status, 401);
    assert.equal((await req(base, "/v1/admin/session", { cookie: jiri.cookie })).status, 200);

    // Reset hesla Sofie (serverové CLI) zneplatní její session,
    // Jiřího ne; staré heslo přestane platit.
    const sofie2 = await login(base, SOFIE, SOFIE_PW);
    await addUser(app, SOFIE, "testovaci-heslo-sofie-2");
    assert.equal((await req(base, "/v1/admin/session", { cookie: sofie2.cookie })).status, 401);
    assert.equal((await req(base, "/v1/admin/session", { cookie: jiri.cookie })).status, 200);
    assert.equal((await login(base, SOFIE, SOFIE_PW)).status, 401);
    assert.equal((await login(base, SOFIE, "testovaci-heslo-sofie-2")).status, 200);
  } finally {
    await app.close();
  }
});

test("žádná veřejná registrace", async () => {
  const { app, base } = await start();
  try {
    await addUser(app, JIRI, JIRI_PW);
    const body = { email: "novy@tatovacesta.cz", password: "testovaci-heslo-novy-1" };
    assert.equal((await req(base, "/register", { method: "POST", body })).status, 404);
    assert.equal((await req(base, "/v1/admin/register", { method: "POST", body })).status, 401);
    assert.equal((await req(base, "/v1/admin/register", {
      method: "POST", body, token: ADMIN_TOKEN,
    })).status, 404);
    assert.equal(
      app.db.prepare("SELECT COUNT(*) AS c FROM admin_users").get().c, 1,
    );
  } finally {
    await app.close();
  }
});

test("migrace staré DB: admin tabulky, seed vault/extendedSync false, freeCall:false se nepřepíše, idempotentní", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "control-login-"));
  const dbPath = join(tmp, "control.sqlite");
  const old = new DatabaseSync(dbPath);
  old.exec(`
    CREATE TABLE products (
      product_id TEXT PRIMARY KEY, name TEXT NOT NULL,
      entitlements_json TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL);
    CREATE TABLE features (
      product_id TEXT NOT NULL, key TEXT NOT NULL, name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      default_enabled INTEGER NOT NULL DEFAULT 1,
      enabled INTEGER NOT NULL DEFAULT 1,
      sensitive INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (product_id, key));
    INSERT INTO products VALUES ('BEZPECNE_SE_SAMEM','Bezpečně se Samem','[]','2026-12-14T00:00:00Z');
    INSERT INTO features VALUES ('BEZPECNE_SE_SAMEM','freeCall','Volný hovor','',0,0,1);
    INSERT INTO features VALUES ('BEZPECNE_SE_SAMEM','feedback','Zpětná vazba','',1,1,0);
  `);
  old.close();

  for (let run = 0; run < 2; run += 1) {
    const { app, base } = await start({ dbPath });
    try {
      const features = (await req(base, "/v1/products/BEZPECNE_SE_SAMEM/features")).json.features;
      assert.equal(features.freeCall, false, "freeCall:false zachováno");
      assert.equal(features.vault, false, "vault přidán vypnutý");
      assert.equal(features.extendedSync, false, "extendedSync přidán vypnutý");
      const tables = app.db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all().map((r) => r.name);
      assert.ok(tables.includes("admin_users"));
      assert.ok(tables.includes("admin_sessions"));
      if (run === 0) {
        await addUser(app, SOFIE, SOFIE_PW);
        assert.equal((await login(base, SOFIE, SOFIE_PW)).status, 200);
      } else {
        // Druhý start účet ani session neztratil.
        assert.equal((await login(base, SOFIE, SOFIE_PW)).status, 200);
      }
    } finally {
      await app.close();
    }
  }
  rmSync(tmp, { recursive: true, force: true });
});

test("CLI create-admin: založení do souboru DB, pak přihlášení; bez terminálu odmítne", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "control-cli-"));
  const dbPath = join(tmp, "control.sqlite");
  try {
    const created = await createAdmin({ dbPath, email: SOFIE, password: SOFIE_PW });
    assert.equal(created.created, true);
    const { app, base } = await start({ dbPath });
    try {
      assert.equal((await login(base, SOFIE, SOFIE_PW)).status, 200);
      const audit = app.db
        .prepare("SELECT detail_json FROM audit WHERE action = 'admin_user_created'")
        .get();
      assert.equal(JSON.parse(audit.detail_json).email, SOFIE);
    } finally {
      await app.close();
    }
    // Heslo přes pipe/argument se nepřijímá (žádné TTY = odmítnutí).
    await assert.rejects(
      execFileAsync(process.execPath, ["src/create-admin.mjs", JIRI, "--db", dbPath], {
        cwd: new URL("..", import.meta.url).pathname,
        input: `${JIRI_PW}\n`,
      }),
      (err) => err.code === 2 && /interaktivně/.test(err.stderr),
    );
    // Slabé heslo politika odmítne.
    await assert.rejects(
      createAdmin({ dbPath, email: JIRI, password: "kratke" }),
      /password_too_short/,
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("cookie Secure lze vypnout jen explicitně pro lokální vývoj", async () => {
  const { app, base } = await start({ cookieSecure: false });
  try {
    await addUser(app, JIRI, JIRI_PW);
    const res = await login(base, JIRI, JIRI_PW);
    assert.equal(res.status, 200);
    assert.equal(/; Secure/.test(res.setCookie), false);
    assert.match(res.setCookie, /HttpOnly/);
    assert.match(res.setCookie, /SameSite=Strict/);
  } finally {
    await app.close();
  }
});
