/**
 * Kategorie administrace + sekce Dobrovolníci (14. 12. 2026):
 * navigace Přehled/Přepínače/Licence/Dobrovolníci, proxy na
 * backend Bezpečně se Samem jen whitelist cest dobrovolníků,
 * servisní token se posílá jen backendu, audit akcí v Controlu
 * bez důvodu zamítnutí a bez kontaktů.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp } from "../src/server.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";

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

test("administrace je rozdělená do kategorií, každá sekce jedno téma", () => {
  for (const label of ["Nástěnka projektu", "Přepínače funkcí", "Licence", "Dobrovolníci"]) {
    assert.ok(ADMIN_HTML.includes(label), `chybí kategorie ${label}`);
  }
  for (const section of ["prehled", "prepinace", "licence", "dobrovolnici"]) {
    assert.ok(ADMIN_HTML.includes(`data-section="${section}"`), `chybí panel ${section}`);
  }
  for (const link of ["nastenka", "moduly", "lide"]) {
    assert.ok(ADMIN_HTML.includes(`data-section-link="${link}"`), `chybí navigace ${link}`);
  }
  assert.ok(ADMIN_HTML.includes("Čekající na schválení"));
  assert.ok(ADMIN_HTML.includes("v1/admin/volunteers/agreements/"));
  // Servisní token ani backend URL v UI nejsou.
  assert.ok(!ADMIN_HTML.includes("x-volunteer-service-token"));
  assert.ok(!ADMIN_HTML.includes(SERVICE));
});

test("bez propojení sekce Dobrovolníci řekne 503, zbytek jede", async () => {
  const { app, base } = await start();
  try {
    const overview = await req(base, "/v1/admin/overview");
    assert.equal(overview.status, 200);
    assert.equal(overview.json.volunteersConfigured, false);
    const pending = await req(base, "/v1/admin/volunteers/agreements/pending");
    assert.equal(pending.status, 503);
    assert.equal(pending.json.error, "volunteers_not_configured");
  } finally {
    await app.close();
  }
});

test("proxy dobrovolníků: whitelist, token jen backendu, audit bez důvodu", async () => {
  const seen = [];
  const backend = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", () => {
      seen.push({
        method: req.method,
        url: req.url,
        token: req.headers["x-volunteer-service-token"],
        adminEmail: req.headers["x-control-admin-email"] ?? null,
        body: raw ? JSON.parse(raw) : null,
      });
      res.writeHead(200, { "content-type": "application/json" });
      if (req.url.endsWith("/agreements/pending")) {
        res.end(JSON.stringify({ ok: true, pending: [{ id: 7, email: "d@example.cz" }] }));
      } else if (req.url.endsWith("/dashboard")) {
        res.end(JSON.stringify({ ok: true, counts: { volunteerAgreementsPending: 1 } }));
      } else {
        res.end(JSON.stringify({ ok: true, agreement: { id: 7, status: "rejected" }, emailSent: true }));
      }
    });
  });
  await new Promise((r) => backend.listen(0, "127.0.0.1", r));
  const backendUrl = `http://127.0.0.1:${backend.address().port}`;
  const { app, base } = await start({
    samBackendUrl: backendUrl,
    samVolunteerToken: SERVICE,
  });
  try {
    const overview = await req(base, "/v1/admin/overview");
    assert.equal(overview.json.volunteersConfigured, true);

    const pending = await req(base, "/v1/admin/volunteers/agreements/pending");
    assert.equal(pending.status, 200);
    assert.equal(pending.json.pending[0].id, 7);
    assert.equal(seen.at(-1).url, "/api/volunteer-admin/agreements/pending");
    assert.equal(seen.at(-1).token, SERVICE);

    const reject = await req(base, "/v1/admin/volunteers/agreements/7/reject", {
      method: "POST",
      body: { reason: "Důvod jen pro dobrovolníka" },
    });
    assert.equal(reject.status, 200);
    assert.equal(seen.at(-1).body.reason, "Důvod jen pro dobrovolníka");

    // Mimo whitelist Control backend nevolá: účty/hovory/tickety.
    for (const path of [
      "/v1/admin/volunteers/tickets",
      "/v1/admin/volunteers/feedback",
      "/v1/admin/volunteers/users",
      "/v1/admin/volunteers/agreements/7/delete",
    ]) {
      const r = await req(base, path, { method: "POST", body: {} });
      assert.equal(r.status, 404, path);
    }
    assert.ok(!seen.some((x) => /tickets|feedback|users/.test(x.url)));

    // Bez admin autentizace Controlu žádná proxy.
    const anon = await req(base, "/v1/admin/volunteers/agreements/pending", { token: null });
    assert.equal(anon.status, 401);

    // Audit Controlu: akce ano, důvod ani kontakt ne.
    const audit = await req(base, "/v1/admin/audit?limit=20");
    const entry = audit.json.audit.find((a) => a.action === "volunteer_admin_action");
    assert.ok(entry, "chybí audit akce dobrovolníků");
    assert.equal(entry.detail.target, "agreements/7/reject");
    assert.ok(!JSON.stringify(audit.json).includes("Důvod jen pro dobrovolníka"));
    assert.ok(!JSON.stringify(audit.json).includes("d@example.cz"));
  } finally {
    await app.close();
    backend.close();
  }
});
