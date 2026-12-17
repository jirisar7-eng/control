/**
 * Licence podle typu užívání v Controlu (Jiří 14. 12. 2026):
 * limity profilů nastavitelné (doma 5, škola 30), veřejný
 * endpoint pro backend, typy užívání u instalace licence,
 * proxy žádostí o licenci/navýšení na backend Sama jen pro
 * administrátora a UI sekce Licence.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/server.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";

const ADMIN = "test-control-admin-token";
const SERVICE = "test-volunteer-service-token-0123456789";

async function start(options = {}) {
  const app = createApp({
    dbPath: ":memory:", adminToken: ADMIN, cookieSecure: false, ...options,
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, options = {}) {
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers: { "content-type": "application/json", ...(options.headers ?? {}) },
  });
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}
const admin = { "x-control-admin-token": ADMIN };

test("UI Licence: limity, žádosti, organizace, školní e-mail", () => {
  assert.match(ADMIN_HTML, /Licence podle typu užívání/);
  assert.match(ADMIN_HTML, /Domácí licence je okamžitě dostupná/);
  assert.match(ADMIN_HTML, /školním e-mailem na doméně školy/);
  assert.match(ADMIN_HTML, /10 učitelů × 30 žáků/);
  assert.match(ADMIN_HTML, /Žádosti o navýšení limitu profilů/);
});

test("limity profilů: výchozí doma 5 škola 30, nastavení v Controlu", async () => {
  const { app, base } = await start();
  try {
    const pub = await req(base, "/v1/products/BEZPECNE_SE_SAMEM/profile-limits");
    assert.equal(pub.status, 200);
    assert.deepEqual(pub.body.profileLimits, {
      home: 5, school: 30, club: 30, organization: 30, other: 5,
    });
    const denied = await req(base, "/v1/admin/profile-limits", {
      method: "POST", body: JSON.stringify({ profileLimits: { club: 25 } }),
    });
    assert.equal(denied.status, 401);
    const set = await req(base, "/v1/admin/profile-limits", {
      method: "POST", headers: admin,
      body: JSON.stringify({ profileLimits: { club: 25 } }),
    });
    assert.equal(set.status, 200);
    assert.equal(set.body.profileLimits.club, 25);
    const bad = await req(base, "/v1/admin/profile-limits", {
      method: "POST", headers: admin,
      body: JSON.stringify({ profileLimits: { home: 0 } }),
    });
    assert.equal(bad.status, 400);
  } finally { await app.close(); }
});

test("typ užívání u instalace licence, anonymní souhrn k=5", async () => {
  const { app, base } = await start();
  try {
    const act = await req(base, "/v1/installations/activate", {
      method: "POST",
      body: JSON.stringify({
        productId: "BEZPECNE_SE_SAMEM", installationId: randomUUID(),
        appVersion: "1.20.4", platform: "web", usageTypes: ["home", "school"],
      }),
    });
    assert.equal(act.status, 200, JSON.stringify(act.body));
    assert.deepEqual(act.body.license.usageTypes, ["home", "school"]);
    const bad = await req(base, "/v1/installations/activate", {
      method: "POST",
      body: JSON.stringify({
        productId: "BEZPECNE_SE_SAMEM", installationId: randomUUID(),
        appVersion: "1.20.4", platform: "web", usageTypes: ["vesmir"],
      }),
    });
    assert.equal(bad.status, 400);
    const list = await req(base, "/v1/admin/installations", { headers: admin });
    assert.deepEqual(list.body.installations[0].usageTypes, ["home", "school"]);
    assert.equal(list.body.usageSummary.home.suppressed, true);
    assert.equal(list.body.usageSummary.home.count, null);
  } finally { await app.close(); }
});

test("proxy žádostí o licenci jen pro admina, whitelist cest", async () => {
  const seen = [];
  const backend = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", () => {
      seen.push({ method: req.method, url: req.url, token: req.headers["x-volunteer-service-token"] });
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, requests: [], organizations: [] }));
    });
  });
  await new Promise((r) => backend.listen(0, "127.0.0.1", r));
  const { app, base } = await start({
    samBackendUrl: `http://127.0.0.1:${backend.address().port}`,
    samVolunteerToken: SERVICE,
  });
  try {
    const denied = await req(base, "/v1/admin/sam-licenses/license-requests");
    assert.equal(denied.status, 401);
    const list = await req(base, "/v1/admin/sam-licenses/license-requests", { headers: admin });
    assert.equal(list.status, 200);
    const decide = await req(base, "/v1/admin/sam-licenses/license-requests/7/decide", {
      method: "POST", headers: admin,
      body: JSON.stringify({ decision: "approved", maxTeachers: 10, profilesPerTeacher: 30 }),
    });
    assert.equal(decide.status, 200);
    const forbidden = await req(base, "/v1/admin/sam-licenses/users", { headers: admin });
    assert.equal(forbidden.status, 404);
    assert.deepEqual(seen.map((x) => x.url), [
      "/api/admin/license-requests",
      "/api/admin/license-requests/7/decide",
    ]);
    assert.ok(seen.every((x) => x.token === SERVICE));
  } finally {
    await app.close();
    backend.close();
  }
});
