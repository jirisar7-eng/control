/** Export statistik do CSV (16. 12. 2026): jen anonymní souhrny
 * s prahem k=5 z téhož zdroje jako zobrazení statistik, RBAC
 * jako zobrazení (admin + oprávnění k projektu Sama), audit
 * exportu bez obsahu. Žádné osobní údaje, profily ani hovory —
 * ani když je upstream omylem pošle (whitelist polí). */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp } from "../src/server.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { VOLUNTEER_HTML } from "../src/volunteer.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";

const ADMIN = "test-control-admin-token";
const SERVICE = "test-volunteer-service-token-0123456789";
const PW = "testovaci-heslo-export-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";
const OTHER = "DALSI_PROJEKT";

// Upstream schválně posílá i malé skupiny (<5) a cizí pole
// s osobními údaji: export je musí sloučit/potlačit/vynechat.
function summaryPayload() {
  return {
    visits: 120,
    trainingsStarted: 40,
    trainingsCompleted: 3,
    apkDownloads: 0,
    uniqueToday: 2,
    uniqueLast7Days: null,
    updatedAt: "2026-12-16 19:00:00",
    byScenario: [
      { scenarioId: "pozar", started: 30, completed: 25 },
      { scenarioId: "maly-scenar", started: 2, completed: 1 },
      { scenarioId: "ostatní", started: 8, completed: 6 },
    ],
    bySource: [
      { source: "facebook.com", visits: 90 },
      { source: "maly-zdroj.example", visits: 3 },
      { source: "=2+5", visits: 7 },
    ],
    // Cizí pole, která do CSV nikdy nepatří:
    email: "rodic@example.cz",
    childProfiles: [{ name: "Dite Testovaci" }],
    callLogs: [{ transcript: "tajny hovor" }],
  };
}

async function startBackend(payload = summaryPayload(), status = 200) {
  const seen = [];
  const backend = createServer((rq, res) => {
    seen.push({
      method: rq.method, url: rq.url,
      token: rq.headers["x-volunteer-service-token"] ?? null,
    });
    res.writeHead(status, { "content-type": "application/json" });
    res.end(typeof payload === "string" ? payload : JSON.stringify(payload));
  });
  await new Promise((r) => backend.listen(0, "127.0.0.1", r));
  return { backend, seen, url: `http://127.0.0.1:${backend.address().port}` };
}

async function start(options = {}) {
  const app = createApp({ dbPath: ":memory:", adminToken: ADMIN, ...options });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}

async function req(base, path, { token = ADMIN, cookie } = {}) {
  const res = await fetch(`${base}${path}`, {
    headers: {
      ...(token ? { "x-control-admin-token": token } : {}),
      ...(cookie ? { cookie } : {}),
    },
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* CSV */ }
  return { status: res.status, json, text, headers: res.headers };
}

async function login(base, email) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PW }),
  });
  assert.equal(res.status, 200);
  await res.json();
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

function auditRows(app) {
  return app.db.prepare(
    "SELECT action, product_id, detail_json FROM audit WHERE action = 'sam_stats_exported'",
  ).all();
}

test("UI: tlačítko exportu ve Statistikách, dobrovolník ho nemá", () => {
  assert.ok(ADMIN_HTML.includes('id="statsExport"'));
  assert.ok(ADMIN_HTML.includes("Exportovat statistiky do CSV"));
  assert.ok(ADMIN_HTML.includes("v1/admin/sam/stats.csv"));
  assert.ok(ADMIN_HTML.includes("sam_stats_exported"));
  assert.ok(!VOLUNTEER_HTML.includes("stats.csv"));
  assert.ok(!VOLUNTEER_HTML.includes("Exportovat statistiky"));
});

test("export: CSV jen souhrny k=5, potlačení 1–4, bez cizích polí, audit bez obsahu", async () => {
  const upstream = await startBackend();
  const { app, base } = await start({
    samBackendUrl: upstream.url, samVolunteerToken: SERVICE,
  });
  try {
    const res = await req(base, "/v1/admin/sam/stats.csv?productId=" + SAM + "&q=nepredavat");
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /^text\/csv; charset=utf-8/);
    assert.match(
      res.headers.get("content-disposition"),
      /^attachment; filename="bezpecne-se-samem-statistiky-\d{4}-\d{2}-\d{2}\.csv"$/,
    );
    assert.equal(res.headers.get("cache-control"), "no-store");
    // Upstream: veřejný souhrn bez servisního tokenu a bez query.
    assert.deepEqual(upstream.seen, [
      { method: "GET", url: "/api/stats/summary", token: null },
    ]);

    const csv = res.text;
    assert.ok(csv.startsWith("\"sekce\",\"polozka\",\"metrika\",\"hodnota\",\"poznamka\""));
    // Souhrny: přesné nad prahem, 1–4 potlačené, nula zůstává.
    assert.ok(csv.includes('"souhrn","","navstevy_celkem","120",""'));
    assert.ok(csv.includes('"souhrn","","treninky_dokoncene","<5","mala_skupina_pod_prahem_k5"'));
    assert.ok(csv.includes('"souhrn","","stazeni_apk","0",""'));
    assert.ok(csv.includes('"souhrn","","unikatni_pripojeni_dnes","<5","mala_skupina_pod_prahem_k5"'));
    assert.ok(csv.includes('"souhrn","","unikatni_pripojeni_7_dni","","mereni_vypnute"'));
    // Rozpad: velká skupina přesně, malá sloučená do ostatní
    // (2 + 8 = 10 zahájeno, 1 + 6 = 7 dokončeno), popisky malých pryč.
    assert.ok(csv.includes('"scenar","pozar","zahajeno","30",""'));
    assert.ok(csv.includes('"scenar","ostatní","zahajeno","10",""'));
    assert.ok(csv.includes('"scenar","ostatní","dokonceno","7",""'));
    assert.ok(!csv.includes("maly-scenar"));
    assert.ok(csv.includes('"zdroj","facebook.com","navstevy","90",""'));
    assert.ok(csv.includes('"zdroj","ostatní","navstevy","<5","mala_skupina_pod_prahem_k5"'));
    assert.ok(!csv.includes("maly-zdroj"));
    // Formula injection ze zdroje je neutralizovaná apostrofem.
    assert.ok(csv.includes('"zdroj","\'=2+5","navstevy","7",""'));
    assert.ok(csv.includes('"meta","","prah_malych_skupin_k","5",""'));
    // Žádná osobní data, profily, hovory ani čas poslední události.
    for (const forbidden of [
      "rodic@example.cz", "Dite Testovaci", "tajny hovor",
      "childProfiles", "callLogs", "2026-12-16 19:00:00", SERVICE,
    ]) {
      assert.ok(!csv.includes(forbidden), forbidden);
    }

    // Audit: jen aktér, počet řádků, formát a práh — žádné hodnoty.
    const rows = auditRows(app);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].product_id, SAM);
    const detail = JSON.parse(rows[0].detail_json);
    assert.equal(detail.actor, "admin-token");
    assert.equal(detail.format, "csv");
    assert.equal(detail.thresholdK, 5);
    assert.ok(Number.isInteger(detail.rows) && detail.rows > 0);
    for (const forbidden of ["120", "facebook", "pozar", "rodic@example.cz"]) {
      assert.ok(!rows[0].detail_json.includes(forbidden), forbidden);
    }
    // BOM pro Excel je v bajtech (fetch text() ho skrývá).
    const raw = Buffer.from(await (await fetch(`${base}/v1/admin/sam/stats.csv`, {
      headers: { "x-control-admin-token": ADMIN },
    })).arrayBuffer());
    assert.deepEqual([...raw.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  } finally {
    await app.close();
    upstream.backend.close();
  }
});

test("RBAC jako zobrazení statistik: bez přihlášení 401, cizí projekt 403, omezený účet dle oprávnění", async () => {
  const upstream = await startBackend();
  const { app, base } = await start({
    samBackendUrl: upstream.url, samVolunteerToken: SERVICE,
  });
  try {
    assert.equal((await req(base, "/v1/admin/sam/stats.csv", { token: null })).status, 401);
    const other = await req(base, `/v1/admin/sam/stats.csv?productId=${OTHER}`);
    assert.equal(other.status, 403);
    assert.equal(other.json.error, "project_not_supported");

    const noSam = await createOrResetAdminUser(
      app.db, "bez-sama@example.cz", PW, { scryptParams: FAST });
    setAdminProjectAccess(app.db, noSam.id, "restricted", [OTHER], "test");
    const noSamCookie = await login(base, "bez-sama@example.cz");
    const denied = await req(base, "/v1/admin/sam/stats.csv",
      { token: null, cookie: noSamCookie });
    assert.equal(denied.status, 403);
    assert.equal(denied.json.error, "project_access_denied");

    const withSam = await createOrResetAdminUser(
      app.db, "se-samem@example.cz", PW, { scryptParams: FAST });
    setAdminProjectAccess(app.db, withSam.id, "restricted", [SAM], "test");
    const withSamCookie = await login(base, "se-samem@example.cz");
    const allowed = await req(base, "/v1/admin/sam/stats.csv",
      { token: null, cookie: withSamCookie });
    assert.equal(allowed.status, 200);
    // Audit nese aktéra omezeného účtu, ne obsah exportu.
    const rows = auditRows(app);
    assert.equal(rows.length, 1);
    assert.equal(JSON.parse(rows[0].detail_json).actor, "se-samem@example.cz");
  } finally {
    await app.close();
    upstream.backend.close();
  }
});

test("bez propojení backendu 503; chyba/špatný tvar upstreamu 502 bez auditu", async () => {
  const bare = await start();
  try {
    const res = await req(bare.base, "/v1/admin/sam/stats.csv");
    assert.equal(res.status, 503);
    assert.equal(res.json.error, "sam_backend_not_configured");
    assert.equal(auditRows(bare.app).length, 0);
  } finally {
    await bare.app.close();
  }

  for (const [payload, status] of [
    [{ ok: false }, 500],
    ["tohle neni json", 200],
    [{ ...summaryPayload(), visits: -1 }, 200],
    [{ ...summaryPayload(), visits: "120" }, 200],
    [{ ...summaryPayload(), byScenario: [{ scenarioId: "x", started: 1.5, completed: 0 }] }, 200],
    [{ ...summaryPayload(), bySource: "facebook" }, 200],
  ]) {
    const upstream = await startBackend(payload, status);
    const { app, base } = await start({
      samBackendUrl: upstream.url, samVolunteerToken: SERVICE,
    });
    try {
      const res = await req(base, "/v1/admin/sam/stats.csv");
      assert.equal(res.status, 502, JSON.stringify(payload).slice(0, 60));
      assert.equal(res.json.error, "sam_backend_bad_response");
      assert.equal(auditRows(app).length, 0, "neúspěšný export se neaudituje jako hotový");
    } finally {
      await app.close();
      upstream.backend.close();
    }
  }
});
