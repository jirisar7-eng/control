// Hromadné operace v Synthesis Controlu (Jiří 16. 12. 2026,
// odložené z etap 1–7): výběr více ticketů/podnětů,
// hromadný stav/přiřazení/rozhodnutí jen podle RBAC
// oprávnění jednotlivé akce (ověřuje backend), potvrzení
// před provedením, atomická dávka, audit bez obsahu.
// Žádné hromadné mazání ani hromadná odpověď e-mailem.
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp } from "../src/server.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { VOLUNTEER_HTML } from "../src/volunteer.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";

const SUPER = "super-bulk@tatovacesta.cz";
const LIMITED = "omezeny-bulk@tatovacesta.cz";
const PW = "testovaci-heslo-bulk-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";

test("UI plochy dobrovolníka: výběr, potvrzení a akce jen podle oprávnění", () => {
  for (const text of [
    "function bulkBar(kind, noun, actions, reload)",
    "function bulkCheckbox(kind, id, label, onChange)",
    "Hromadná operace",
    "Vybrat vše zobrazené (nejvýš ",
    "Zrušit výběr",
    "Vybráno: ",
    'has("feedback.decide")',
    'has("tickets.status")',
    'has("tickets.note")',
    '"Schválit vybrané"',
    '"Zamítnout vybrané"',
    '"Vybrané: řeším"',
    '"Vybrané: vyřízeno"',
    '"Přiřadit vybrané sobě"',
    '"Zrušit přiřazení vybraných"',
    'ws("feedback/bulk-decide"',
    'ws("tickets/bulk-status"',
    'ws("tickets/bulk-assign"',
    "confirm: true, ids: ids",
    "Před potvrzením zkontrolujte text každého vybraného podnětu.",
    "E-mail odesílatele se u všech smaže a nepůjde jim už odpovědět.",
    "Přiřazení nic neposílá odesílateli ani dítěti.",
    "buď celá dávka, nebo nic",
    "Nic se nezměnilo.",
    ".bulkbar{",
    ".bulkcheck input{width:24px;height:24px",
  ]) {
    assert.ok(VOLUNTEER_HTML.includes(text), text);
  }
  // Žádné hromadné mazání ani hromadná odpověď v UI.
  assert.ok(!VOLUNTEER_HTML.includes("bulk-delete"));
  assert.ok(!VOLUNTEER_HTML.includes("bulk-reply"));
});

test("UI adminu: hromadný stav, přiřazení řešiteli a rozhodnutí podnětů", () => {
  for (const text of [
    "function bulkBarShell(kind, noun)",
    '"Uložit stav vybraných"',
    '"Přiřadit vybrané"',
    '"Schválit vybrané"',
    '"Zamítnout vybrané"',
    'api("v1/admin/sam/tickets/bulk-status"',
    'api("v1/admin/sam/tickets/bulk-assign"',
    'api("v1/admin/sam/feedback/bulk-decide"',
    "confirm: true, ids: ids",
    "Hromadný stav vybraných ticketů",
    "Hromadné přiřazení vybraných ticketů",
    "Řešitelem může být jen ověřený dospělý účet s účinným oprávněním tickets.read",
    "Vyřízený ticket v dávce celou dávku odmítne.",
    "Před potvrzením zkontrolujte text každého vybraného podnětu.",
    "Každá položka se audituje bez obsahu zpráv.",
    'data-section="tickety" data-project="sam"',
  ]) {
    assert.ok(ADMIN_HTML.includes(text), text);
  }
  assert.ok(!ADMIN_HTML.includes("bulk-delete"));
  assert.ok(!ADMIN_HTML.includes("bulk-reply"));
});

async function startStub() {
  const seen = [];
  const stub = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", () => {
      const path = new URL(req.url, "http://localhost").pathname;
      seen.push({
        method: req.method, path,
        body: raw ? JSON.parse(raw) : null,
        volunteerUserId: req.headers["x-volunteer-user-id"] ?? null,
      });
      res.writeHead(200, { "content-type": "application/json" });
      if (path.endsWith("/control-login")) {
        return res.end(JSON.stringify({
          ok: true, userId: 42, email: "moderator@ukazka.cz", role: "moderator",
          badge: { role: "moderator", labelCs: "Moderátor", labelSk: "Moderátor" },
          permissions: ["tickets.read", "tickets.status", "tickets.note", "feedback.read", "feedback.decide"],
          basePermissions: ["tickets.read", "tickets.status", "tickets.note", "feedback.read", "feedback.decide"],
          permissionOverrides: {}, blockedPermissions: [],
        }));
      }
      if (path.includes("bulk-")) {
        return res.end(JSON.stringify({
          ok: true, updatedIds: [1, 2], count: 2,
        }));
      }
      return res.end(JSON.stringify({ ok: true }));
    });
  });
  await new Promise((r) => stub.listen(0, "127.0.0.1", r));
  return { stub, seen, url: `http://127.0.0.1:${stub.address().port}` };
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
  return {
    status: res.status,
    json: await res.json().catch(() => null),
    cookie: res.headers.get("set-cookie")?.split(";")[0] ?? cookie,
  };
}

test("proxy plochy dobrovolníka: jen bulk cesty stavu/přiřazení/rozhodnutí, s id dobrovolníka", async () => {
  const { stub, seen, url } = await startStub();
  const app = createApp({
    dbPath: ":memory:",
    adminToken: "test-token-bulk",
    samBackendUrl: url,
    samVolunteerToken: "test-servisni-token-bulk-0123456789",
    cookieSecure: false,
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  try {
    const login = await req(base, "/v1/volunteer/login", {
      method: "POST",
      body: { email: "moderator@ukazka.cz", password: "spravne-heslo" },
    });
    assert.equal(login.status, 200);
    const vol = { cookie: login.cookie, csrf: login.json.csrfToken };

    for (const [path, body] of [
      ["/v1/volunteer/workspace/tickets/bulk-status", { confirm: true, ids: [1, 2], status: "resolved" }],
      ["/v1/volunteer/workspace/tickets/bulk-assign", { confirm: true, ids: [1, 2] }],
      ["/v1/volunteer/workspace/feedback/bulk-decide", { confirm: true, ids: [1, 2], action: "approve" }],
    ]) {
      const res = await req(base, path, { ...vol, method: "POST", body });
      assert.equal(res.status, 200, path);
      assert.equal(res.json.count, 2, path);
    }
    const bulkCalls = seen.filter((x) => x.path.includes("bulk-"));
    assert.equal(bulkCalls.length, 3);
    for (const call of bulkCalls) {
      assert.equal(call.volunteerUserId, "42", call.path);
      assert.equal(call.body.confirm, true, call.path);
    }
    assert.ok(seen.some((x) => x.path === "/api/volunteer-admin/tickets/bulk-status"));
    assert.ok(seen.some((x) => x.path === "/api/volunteer-admin/feedback/bulk-decide"));

    // Hromadné mazání/odpověď a jiné metody whitelist
    // odmítá bez volání backendu.
    const seenBefore = seen.length;
    for (const [method, path] of [
      ["POST", "/v1/volunteer/workspace/tickets/bulk-delete"],
      ["POST", "/v1/volunteer/workspace/tickets/bulk-reply"],
      ["POST", "/v1/volunteer/workspace/feedback/bulk-delete"],
      ["DELETE", "/v1/volunteer/workspace/tickets/bulk-status"],
      ["GET", "/v1/volunteer/workspace/tickets/bulk-status"],
    ]) {
      const res = await req(base, path, { ...vol, method, ...(method === "GET" ? {} : { body: {} }) });
      assert.equal(res.status, 404, `${method} ${path}`);
    }
    assert.equal(seen.length, seenBefore);

    // Bez přihlášení a bez CSRF nic.
    assert.equal((await req(base, "/v1/volunteer/workspace/tickets/bulk-status",
      { method: "POST", body: { confirm: true, ids: [1], status: "resolved" } })).status, 401);
    assert.equal((await req(base, "/v1/volunteer/workspace/tickets/bulk-status",
      { cookie: vol.cookie, method: "POST", body: { confirm: true, ids: [1], status: "resolved" } })).status, 403);
  } finally {
    await app.close();
    stub.close();
  }
});

test("proxy adminu: bulk jen s projektem Sama, audit bez obsahu, omezený účet odmítnut", async () => {
  const { stub, seen, url } = await startStub();
  const app = createApp({
    dbPath: ":memory:",
    adminToken: "test-token-bulk-admin",
    samBackendUrl: url,
    samVolunteerToken: "test-servisni-token-bulk-0123456789",
    cookieSecure: false,
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  try {
    await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: FAST });
    const limited = await createOrResetAdminUser(app.db, LIMITED, PW, { scryptParams: FAST });
    setAdminProjectAccess(app.db, limited.id, "restricted", [], "test");
    const loginAs = async (email) => {
      const res = await req(base, "/v1/admin/login", {
        method: "POST", body: { email, password: PW },
      });
      return { cookie: res.cookie, csrf: res.json.csrfToken };
    };
    const sup = await loginAs(SUPER);
    const lim = await loginAs(LIMITED);

    for (const [path, body] of [
      ["/v1/admin/sam/tickets/bulk-status", { confirm: true, ids: [1, 2], status: "in_progress" }],
      ["/v1/admin/sam/tickets/bulk-assign", { confirm: true, ids: [1, 2], assigneeId: 42 }],
      ["/v1/admin/sam/feedback/bulk-decide", { confirm: true, ids: [1, 2], action: "reject" }],
    ]) {
      const res = await req(base, path, { ...sup, method: "POST", body });
      assert.equal(res.status, 200, path);
    }
    assert.ok(seen.some((x) => x.path === "/api/control-admin/tickets/bulk-status"));
    assert.ok(seen.some((x) => x.path === "/api/control-admin/tickets/bulk-assign"));
    assert.ok(seen.some((x) => x.path === "/api/control-admin/feedback/bulk-decide"));

    // Audit Controlu: akce a cíl, žádné id položek ani obsah.
    const audit = await req(base, `/v1/admin/audit?productId=${SAM}`, sup);
    const bulkAudit = audit.json.audit.filter((a) =>
      a.action === "sam_admin_action" &&
      String(a.detail?.target ?? "").includes("bulk-"));
    assert.equal(bulkAudit.length, 3);
    assert.ok(!JSON.stringify(bulkAudit).includes("updatedIds"));

    // Omezený účet bez projektu Sama a hromadné mazání:
    // odmítnuto, backend se nevolá.
    const seenBefore = seen.length;
    for (const [method, path, who] of [
      ["POST", "/v1/admin/sam/tickets/bulk-status", lim],
      ["POST", "/v1/admin/sam/feedback/bulk-decide", lim],
      ["POST", "/v1/admin/sam/tickets/bulk-delete", sup],
      ["POST", "/v1/admin/sam/feedback/bulk-delete", sup],
      ["DELETE", "/v1/admin/sam/tickets/bulk-status", sup],
    ]) {
      const res = await req(base, path, { ...who, method, body: { confirm: true, ids: [1] } });
      assert.ok([403, 404].includes(res.status), `${method} ${path} -> ${res.status}`);
    }
    assert.equal(seen.length, seenBefore);
  } finally {
    await app.close();
    stub.close();
  }
});
