/**
 * Plnohodnotný Synthesis Control (Jiří 15. 12. 2026): levá
 * navigace 9 sekcí, proxy whitelist v1/admin/sam/* na úzký
 * backend /api/control-admin/* + veřejné statistiky/zdraví,
 * audit mutací bez obsahu, poctivá nedostupnost bez propojení.
 * Nejmenší přístup dobrovolníka (14:52): plocha dobrovolníka
 * má záložky/akce jen podle oprávnění a žádné sekce admina.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp } from "../src/server.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { VOLUNTEER_HTML } from "../src/volunteer.mjs";

const ADMIN = "test-control-admin-token";
const SERVICE = "test-volunteer-service-token-0123456789";

async function start(options = {}) {
  const app = createApp({ dbPath: ":memory:", adminToken: ADMIN, ...options });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, token = ADMIN } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(token ? { "x-control-admin-token": token } : {}),
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

test("UI: pevné menu Globální+Projekt, hledání/filtry, potvrzení, přístupnost", () => {
  const sections = [
    ["prehled", "Přehled"], ["projekty", "Projekty"], ["agenti", "Agenti a konektory"],
    ["provoz-audit", "Provoz a audit"], ["nastaveni", "Nastavení"],
    ["nastenka", "Nástěnka projektu"], ["obsah", "Obsah"], ["lide", "Lidé a role"],
    ["podpora", "Podpora"], ["moduly", "Moduly"], ["integrace", "Integrace a bezpečnost"],
  ];
  for (const [key, label] of sections) {
    assert.ok(ADMIN_HTML.includes(`data-section-link="${key}"`), key);
    assert.ok(ADMIN_HTML.includes(label), label);
  }
  for (const panel of ["prehled", "prepinace", "licence", "dobrovolnici",
    "uzivatele", "tickety", "statistiky", "bezpecnost", "nastaveni"]) {
    assert.ok(ADMIN_HTML.includes(`data-section="${panel}"`), `panel ${panel}`);
  }
  assert.ok(ADMIN_HTML.includes('class="sidebar"'));
  assert.ok(ADMIN_HTML.includes('class="skip"'));
  assert.ok(ADMIN_HTML.includes(":focus-visible"));
  assert.ok(ADMIN_HTML.includes("min-height:44px"), "cíle min. 44 px");
  for (const id of ["usersSearch", "ticketsSearch", "feedbackSearch",
                    "installationSearch", "volunteerSearch", "licenseSearch",
                    "controlAuditAction", "backendAuditAction"]) {
    assert.ok(ADMIN_HTML.includes(`id="${id}"`), id);
  }
  // Destruktivní akce se ptají a posílají confirm.
  assert.ok(ADMIN_HTML.includes("Opravdu smazat celý ticket"));
  assert.ok(ADMIN_HTML.includes("confirm: true"));
  assert.ok(ADMIN_HTML.includes("k=5"));
  assert.ok(ADMIN_HTML.includes("Čekající úkoly"));
  assert.ok(ADMIN_HTML.includes("Zdraví služeb a verze"));
  // Žádný servisní token ani jeho hlavička v UI.
  assert.ok(!ADMIN_HTML.includes("x-volunteer-service-token"));
  assert.ok(!ADMIN_HTML.includes(SERVICE));
});

test("UI dobrovolníka: jen záložky/akce podle oprávnění, žádné sekce admina", () => {
  for (const perm of ["dashboard.read", "feedback.read", "feedback.decide",
                      "feedback.delete", "tickets.read", "tickets.status",
                      "comms.read", "comms.write", "comms.moderate", "comms.announce"]) {
    assert.ok(VOLUNTEER_HTML.includes(`has("${perm}")`), perm);
  }
  for (const forbidden of ["data-category", "Uživatelé a účty", "Nastavení systému",
                           "Statistiky", "Licence podle typu", "Funkce produktu",
                           "v1/admin/sam", "v1/admin/products", "v1/admin/installations"]) {
    assert.ok(!VOLUNTEER_HTML.includes(forbidden), forbidden);
  }
  assert.ok(VOLUNTEER_HTML.includes("Vaše oprávnění:"));
});

test("bez propojení sekce Sama řeknou 503, zbytek jede", async () => {
  const { app, base } = await start();
  try {
    assert.equal((await req(base, "/v1/admin/overview")).status, 200);
    for (const path of ["/v1/admin/sam/overview", "/v1/admin/sam/users",
                        "/v1/admin/sam/tickets", "/v1/admin/sam/stats",
                        "/v1/admin/sam/settings"]) {
      const res = await req(base, path);
      assert.equal(res.status, 503, path);
      assert.equal(res.json.error, "sam_backend_not_configured", path);
    }
  } finally {
    await app.close();
  }
});

test("proxy Sama: whitelist, token jen na control-admin, audit mutací bez obsahu", async () => {
  const seen = [];
  const backend = createServer((rq, res) => {
    let raw = "";
    rq.on("data", (c) => { raw += c; });
    rq.on("end", () => {
      seen.push({
        method: rq.method, url: rq.url,
        token: rq.headers["x-volunteer-service-token"] ?? null,
        adminEmail: rq.headers["x-control-admin-email"] ?? null,
        body: raw ? JSON.parse(raw) : null,
      });
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, users: [], tickets: [], visits: 12 }));
    });
  });
  await new Promise((r) => backend.listen(0, "127.0.0.1", r));
  const { app, base } = await start({
    samBackendUrl: `http://127.0.0.1:${backend.address().port}`,
    samVolunteerToken: SERVICE,
  });
  try {
    // Bez admin autentizace nic.
    assert.equal((await req(base, "/v1/admin/sam/users", { token: null })).status, 401);
    // Whitelist: profily/hovory/sync/vault mimo.
    for (const path of ["/v1/admin/sam/profiles", "/v1/admin/sam/call-log-reports",
                        "/v1/admin/sam/sync", "/v1/admin/sam/vault",
                        "/v1/admin/sam/users/1/delete"]) {
      assert.equal((await req(base, path)).status, 404, path);
    }
    const users = await req(base, "/v1/admin/sam/users?q=rodic&role=user");
    assert.equal(users.status, 200);
    const stats = await req(base, "/v1/admin/sam/stats");
    assert.equal(stats.status, 200);
    assert.equal(stats.json.visits, 12);
    const role = await req(base, "/v1/admin/sam/users/2/role", {
      method: "POST", body: { role: "admin", confirm: true },
    });
    assert.equal(role.status, 200);
    const del = await req(base, "/v1/admin/sam/tickets/3", {
      method: "DELETE", body: { confirm: true },
    });
    assert.equal(del.status, 200);

    const usersCall = seen.find((x) => x.url.startsWith("/api/control-admin/users?"));
    assert.equal(usersCall.token, SERVICE);
    const statsCall = seen.find((x) => x.url === "/api/stats/summary");
    assert.equal(statsCall.token, null, "veřejné statistiky bez servisního tokenu");

    const audit = await req(base, "/v1/admin/audit?action=sam_admin_action");
    assert.equal(audit.status, 200);
    assert.equal(audit.json.audit.length, 2);
    const raw = JSON.stringify(audit.json);
    assert.ok(!raw.includes(SERVICE));
    assert.ok(audit.json.audit.every((a) => a.detail.target));
  } finally {
    await app.close();
    backend.close();
  }
});
