// Etapy 4 a 5 návrhu Controlu (Jiří 15. 12. 2026):
// etapa 4 podpora — přehled podpory jen z počtů,
// administrátorské přiřazení ticketu jinému oprávněnému
// řešiteli, detail podnětu; odpověď jen dospělému
// odesílateli přes systém, nikdy dítěti, žádná dětská data,
// šablony podpory tehdy odložené na vyžádání (přibyly
// 16. 12. 2026, viz sablony-podpory.test.mjs), žádné
// nastavení podpory. Etapa 5 funkce —
// potvrzovací dialog citlivé funkce s dopady místo
// window.confirm, historie funkce, pravdivý rozsah jen
// projekt; bez potvrzení server změnu odmítne, změna je
// v auditu a ověřená zpětným čtením. freeCall/safetyExit
// se nezapínají.
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp } from "../src/server.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";

const SUPER = "super-etapa45@tatovacesta.cz";
const LIMITED = "omezeny-etapa45@tatovacesta.cz";
const PW = "testovaci-heslo-etapa45-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";

test("etapa 4 UI: přehled podpory, přiřazení, detail podnětu, safeguarding texty", () => {
  for (const text of [
    "Přehled podpory",
    'id="supportCards"',
    "function renderSupportOverview()",
    "Nepřiřazené otevřené tickety",
    "Čekající podněty rodičů",
    'id="ticketsAssigned"',
    "Přiřazení řešitele",
    "Uložit přiřazení",
    "v1/admin/sam/ticket-assignees",
    '"/assign"',
    "účinným oprávněním tickets.read",
    "odpověď jde jen dospělému odesílateli přes systém",
    "nikdy dítěti",
    "function openFeedbackDetail(f)",
    "Detail podnětu",
    "Souhlas se zveřejněním",
    "smazán po rozhodnutí",
    '"feedback/" + f.id',
    '"feedback:" + f.id',
  ]) {
    assert.ok(ADMIN_HTML.includes(text), text);
  }
  // Šablony podpory přibyly 16. 12. 2026 na vyžádání;
  // nastavení podpory se dál nevymýšlí.
  assert.ok(ADMIN_HTML.includes("Šablony odpovědí podpory"));
  assert.ok(!ADMIN_HTML.includes("Nastavení podpory"));
});

test("etapa 5 UI: dialog s dopady místo window.confirm, rozsah jen projekt", () => {
  for (const text of [
    'id="featureConfirmDialog"',
    'id="featureConfirmImpacts"',
    'id="featureConfirmAck"',
    "Rozumím dopadům a chci změnu uložit.",
    "Zrušit, nic neměnit",
    "function openFeatureConfirmDialog(p, f, next)",
    "function featureImpacts(p, f, next)",
    "Rozsah: jen projekt",
    "Neplatí globálně, pro jiný projekt ani pro jednotlivou licenci či instalaci.",
    "Rozsah přepínačů je <b>jen tento projekt</b>",
    "Co by změna znamenala",
    "Historie funkce níže je z auditu Controlu",
    "ověří zpětným čtením",
  ]) {
    assert.ok(ADMIN_HTML.includes(text), text);
  }
  // V cestě přepnutí citlivé funkce už window.confirm není.
  const start = ADMIN_HTML.indexOf("function toggleFeature(p, f)");
  const end = ADMIN_HTML.indexOf("function renderFeatures()");
  assert.ok(start > 0 && end > start);
  assert.ok(!ADMIN_HTML.slice(start, end).includes("window.confirm"));
  // Potvrzení v dialogu je podmíněné zaškrtnutím dopadů.
  assert.ok(ADMIN_HTML.includes("ok.disabled = !ack.checked"));
  assert.ok(ADMIN_HTML.includes("if (!featureConfirmState || !ack.checked) return;"));
  // Mobil: dialog i tlačítka přes celou šířku.
  assert.ok(ADMIN_HTML.includes("width:min(560px,calc(100vw - 24px))"));
  assert.ok(ADMIN_HTML.includes(".feature-dialog .dialogactions>button{flex:1 1 100%}"));
});

async function login(base, email) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PW }),
  });
  const json = await res.json().catch(() => null);
  return {
    status: res.status, json,
    cookie: (res.headers.get("set-cookie") || "").split(";")[0],
    csrf: json?.csrfToken,
  };
}
async function req(base, path, { method = "GET", body, cookie, csrf } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

test("etapa 4 proxy: přiřazení a řešitelé jen s oprávněním k projektu Sama, bez cesty na odpověď", async () => {
  const seen = [];
  const stub = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", () => {
      const path = new URL(req.url, "http://localhost").pathname;
      seen.push({ method: req.method, path, body: raw ? JSON.parse(raw) : null });
      res.writeHead(200, { "content-type": "application/json" });
      if (path === "/api/control-admin/ticket-assignees") {
        res.end(JSON.stringify({
          ok: true,
          assignees: [{ id: 1, email: "admin@ukazka.cz", accountRole: "admin", volunteerRole: "admin" }],
        }));
      } else if (path === "/api/control-admin/tickets/7/assign") {
        res.end(JSON.stringify({
          ok: true,
          ticket: { id: 7, status: "in_progress", assignedTo: 1, assignedEmail: "admin@ukazka.cz" },
        }));
      } else {
        res.end(JSON.stringify({ ok: true }));
      }
    });
  });
  await new Promise((r) => stub.listen(0, "127.0.0.1", r));
  const app = createApp({
    dbPath: ":memory:",
    adminToken: "test-token-etapa45",
    samBackendUrl: `http://127.0.0.1:${stub.address().port}`,
    samVolunteerToken: "test-servisni-token-etapa45-0123456789",
    cookieSecure: false,
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  try {
    await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: FAST });
    const limited = await createOrResetAdminUser(app.db, LIMITED, PW, { scryptParams: FAST });
    setAdminProjectAccess(app.db, limited.id, "restricted", [], "test");
    const sup = await login(base, SUPER);
    const lim = await login(base, LIMITED);

    const assignees = await req(base, "/v1/admin/sam/ticket-assignees", sup);
    assert.equal(assignees.status, 200);
    assert.equal(assignees.json.assignees[0].email, "admin@ukazka.cz");

    const assign = await req(base, "/v1/admin/sam/tickets/7/assign", {
      ...sup, method: "POST", body: { assigneeId: 1 },
    });
    assert.equal(assign.status, 200);
    assert.equal(assign.json.ticket.assignedTo, 1);
    assert.deepEqual(
      seen.find((x) => x.path.endsWith("/assign"))?.body, { assigneeId: 1 });

    // Audit Controlu nese cíl přiřazení, ne obsah ani kontakt.
    const audit = await req(base, `/v1/admin/audit?productId=${SAM}&target=tickets/7/assign`, sup);
    assert.equal(audit.json.audit.length, 1);
    assert.equal(audit.json.audit[0].action, "sam_admin_action");

    // Omezený účet bez projektu Sama se k podpoře nedostane
    // ani přímým API a backend se vůbec nevolá.
    const seenBefore = seen.length;
    for (const [path, opts] of [
      ["/v1/admin/sam/ticket-assignees", lim],
      ["/v1/admin/sam/tickets/7/assign", { ...lim, method: "POST", body: { assigneeId: 1 } }],
      ["/v1/admin/sam/tickets", lim],
      ["/v1/admin/sam/feedback", lim],
    ]) {
      const denied = await req(base, path, opts);
      assert.ok([403, 404].includes(denied.status), `${path} -> ${denied.status}`);
    }
    assert.equal(seen.length, seenBefore);

    // Control admin proxy nemá cestu na odpověď ticketu:
    // odpovídá se jen z plochy dobrovolníka (tickets.reply)
    // dospělému odesílateli přes systém.
    const reply = await req(base, "/v1/admin/sam/tickets/7/reply", {
      ...sup, method: "POST", body: { body: "Odpověď" },
    });
    assert.equal(reply.status, 404);
    assert.ok(!seen.some((x) => x.path.includes("/reply")));
  } finally {
    await app.close();
    stub.close();
  }
});

test("etapa 5 server: citlivá funkce bez potvrzení nejde, s potvrzením audit + zpětné čtení, rozsah jen projekt", async () => {
  const app = createApp({ dbPath: ":memory:", adminToken: "test-token-etapa45b" });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  try {
    await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: FAST });
    const sup = await login(base, SUPER);
    // Dva projekty se stejným klíčem citlivé funkce.
    for (const productId of ["PROJEKT_A", "PROJEKT_B"]) {
      const created = await fetch(`${base}/v1/admin/products`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: sup.cookie, "x-csrf-token": sup.csrf },
        body: JSON.stringify({
          productId, name: productId, entitlements: ["x.core"],
          features: [{ key: "beta", name: "Beta", defaultEnabled: false, sensitive: true }],
        }),
      });
      assert.equal(created.status, 201, productId);
    }

    // Bez potvrzení (dialog zrušen / confirm chybí): 409 a
    // stav se nemění.
    const noConfirm = await req(base, "/v1/admin/products/PROJEKT_A/features/beta", {
      ...sup, method: "POST", body: { enabled: true },
    });
    assert.equal(noConfirm.status, 409);
    assert.equal(noConfirm.json.error, "confirmation_required");
    let products = (await req(base, "/v1/admin/products", sup)).json.products;
    assert.equal(products.find((p) => p.productId === "PROJEKT_A")
      .features.find((f) => f.key === "beta").enabled, false);

    // S potvrzením z dialogu: uloží se, zpětné čtení souhlasí,
    // druhý projekt se stejným klíčem se nemění (rozsah projekt).
    const ok = await req(base, "/v1/admin/products/PROJEKT_A/features/beta", {
      ...sup, method: "POST",
      body: { enabled: true, confirm: true, expectedEnabled: false, expectedVersion: 1 },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.feature.enabled, true);
    products = (await req(base, "/v1/admin/products", sup)).json.products;
    const a = products.find((p) => p.productId === "PROJEKT_A")
      .features.find((f) => f.key === "beta");
    const b = products.find((p) => p.productId === "PROJEKT_B")
      .features.find((f) => f.key === "beta");
    assert.equal(a.enabled, true);
    assert.equal(a.version, ok.json.feature.version);
    assert.equal(b.enabled, false);

    // Historie funkce z auditu přes přesný filtr.
    const history = await req(
      base, "/v1/admin/audit?productId=PROJEKT_A&featureKey=beta", sup);
    assert.equal(history.json.audit.length, 1);
    assert.equal(history.json.audit[0].action, "feature_toggled");
    assert.equal(history.json.audit[0].detail.from, false);
    assert.equal(history.json.audit[0].detail.to, true);
    assert.equal(history.json.audit[0].detail.sensitive, true);

    // Citlivé brány Sama zůstávají vypnuté a citlivé.
    const sam = products.find((p) => p.productId === SAM);
    for (const key of ["freeCall", "safetyExit"]) {
      const feature = sam.features.find((f) => f.key === key);
      assert.equal(feature.enabled, false, key);
      assert.equal(feature.sensitive, true, key);
      assert.equal(feature.defaultEnabled, false, key);
    }
  } finally {
    await app.close();
  }
});
