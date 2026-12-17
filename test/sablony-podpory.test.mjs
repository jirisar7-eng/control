// Šablony odpovědí podpory v Controlu (Jiří 16. 12. 2026,
// po etapách 1–7 na vyžádání): řešitel s tickets.reply si
// šablonu CZ/SK vloží do odpovědi na ploše Aplikace a text
// před odesláním upraví; správa jen vyšší role (admin
// Controlu v sekci Tickety, administrátor dobrovolníků
// tickets.templates.manage na ploše). Odpověď jde jen
// dospělému odesílateli ticketu přes systém, nikdy dítěti.
// Proxy whitelist pouští jen ticket-templates cesty,
// oprávnění ověřuje backend, audit Controlu bez obsahu.
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp } from "../src/server.mjs";
import { ADMIN_HTML } from "../src/admin.mjs";
import { VOLUNTEER_HTML } from "../src/volunteer.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";

const SUPER = "super-sablony@tatovacesta.cz";
const LIMITED = "omezeny-sablony@tatovacesta.cz";
const PW = "testovaci-heslo-sablony-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";
const TEMPLATE = {
  id: 3, slug: "prijeti-podnetu", lang: "cs", title: "Přijetí podnětu",
  body: "Dobrý den,\nděkujeme za vaši zprávu (ticket č. {{cislo_ticketu}}).",
  active: true,
};

test("UI plochy: výběr šablony u ticketu, správa jen vyšší role, safeguarding texty", () => {
  for (const text of [
    'id="templateManager"',
    "function loadTicketTemplates()",
    "function ticketReplyAction(t)",
    "function renderTemplateManager()",
    'has("tickets.reply")',
    "templatesCanManage = Boolean(data.canManage)",
    "Šablona odpovědi: žádná (psát vlastní text)",
    "Vložit šablonu do odpovědi",
    "Text zkontrolujte a upravte před odesláním.",
    "Šablony odpovědí podpory — správa",
    "zakládat, upravovat a archivovat je smí jen vyšší role",
    "{{cislo_ticketu}}",
    "{{nazev_aplikace}}",
    "Bezpečne so Samom",
    "payload.templateId = usedTemplateId",
    "Odpověď odejde e-mailem přes systém jen dospělému odesílateli tohoto ticketu. Nikdy nepište dítěti",
    'ws("ticket-templates"',
    '(tpl.active ? "archive" : "restore")',
    "Archivovat šablonu",
    "Obnovit šablonu",
  ]) {
    assert.ok(VOLUNTEER_HTML.includes(text), text);
  }
});

test("UI adminu: správa šablon v sekci Tickety, dvoustupňové ovládání projektu zachováno", () => {
  for (const text of [
    "<h3>Šablony odpovědí podpory</h3>",
    'id="ticketTemplatesBox"',
    "function loadTicketTemplates()",
    'api("v1/admin/sam/ticket-templates"',
    "Vidí a používá je jen účet s oprávněním odpovídat na tickety (tickets.reply)",
    "zakládat, upravovat a archivovat je smí jen vyšší role",
    "Do šablony nepatří žádné osobní údaje",
    "Šablona nic sama neposílá",
    "jen dospělému odesílateli ticketu přes systém, nikdy dítěti",
    "Mutace se auditují bez obsahu šablony.",
    'data-section="tickety" data-project="sam"',
    ".field input,.field select{width:100%}",
  ]) {
    assert.ok(ADMIN_HTML.includes(text), text);
  }
  assert.ok(!ADMIN_HTML.includes("Nastavení podpory"));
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
          permissions: ["tickets.read", "tickets.reply"],
          basePermissions: ["tickets.read", "tickets.reply"],
          permissionOverrides: {}, blockedPermissions: [],
        }));
      }
      if (req.method === "GET" && path.endsWith("/ticket-templates")) {
        return res.end(JSON.stringify({ ok: true, canManage: false, templates: [TEMPLATE] }));
      }
      if (path.includes("/ticket-templates")) {
        return res.end(JSON.stringify({ ok: true, template: TEMPLATE }));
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
    cookie: (res.headers.get("set-cookie") || "").split(";")[0],
  };
}

test("proxy plochy dobrovolníka: jen ticket-templates cesty, s id dobrovolníka, mazání neexistuje", async () => {
  const { stub, seen, url } = await startStub();
  const app = createApp({
    dbPath: ":memory:",
    adminToken: "test-token-sablony",
    samBackendUrl: url,
    samVolunteerToken: "test-servisni-token-sablony-0123456789",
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

    const list = await req(base, "/v1/volunteer/workspace/ticket-templates", vol);
    assert.equal(list.status, 200);
    assert.equal(list.json.templates[0].slug, "prijeti-podnetu");
    assert.equal(
      seen.find((x) => x.path.endsWith("/ticket-templates"))?.volunteerUserId, "42");

    // Správní cesty proxy pustí, oprávnění (vyšší role)
    // ověřuje backend — moderator dostane 403 z backendu,
    // ne z whitelistu.
    for (const [method, path, body] of [
      ["POST", "/v1/volunteer/workspace/ticket-templates", { slug: "x", lang: "cs", title: "X", body: "Dobrý den, děkujeme." }],
      ["PATCH", "/v1/volunteer/workspace/ticket-templates/3", { title: "Nový název" }],
      ["POST", "/v1/volunteer/workspace/ticket-templates/3/archive", {}],
      ["POST", "/v1/volunteer/workspace/ticket-templates/3/restore", {}],
    ]) {
      const res = await req(base, path, { ...vol, method, body });
      assert.equal(res.status, 200, `${method} ${path}`);
    }
    // Mazání šablony neexistuje (jen archivace) a cizí
    // cesty whitelist dál odmítá bez volání backendu.
    const seenBefore = seen.length;
    for (const [method, path] of [
      ["DELETE", "/v1/volunteer/workspace/ticket-templates/3"],
      ["GET", "/v1/volunteer/workspace/ticket-templates/3"],
      ["POST", "/v1/volunteer/workspace/ticket-templates/3/delete"],
    ]) {
      const res = await req(base, path, { ...vol, method, ...(method === "GET" ? {} : { body: {} }) });
      assert.equal(res.status, 404, `${method} ${path}`);
    }
    assert.equal(seen.length, seenBefore);

    // Bez přihlášení nic.
    assert.equal((await req(base, "/v1/volunteer/workspace/ticket-templates")).status, 401);
  } finally {
    await app.close();
    stub.close();
  }
});

test("proxy adminu: správa šablon jen s projektem Sama, audit bez obsahu šablony", async () => {
  const { stub, seen, url } = await startStub();
  const app = createApp({
    dbPath: ":memory:",
    adminToken: "test-token-sablony-admin",
    samBackendUrl: url,
    samVolunteerToken: "test-servisni-token-sablony-0123456789",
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

    const list = await req(base, "/v1/admin/sam/ticket-templates", sup);
    assert.equal(list.status, 200);
    assert.equal(list.json.templates[0].id, 3);

    const secretBody = "Dobrý den, tajný text šablony pro audit.";
    for (const [method, path, body] of [
      ["POST", "/v1/admin/sam/ticket-templates", { slug: "x", lang: "cs", title: "X", body: secretBody }],
      ["PATCH", "/v1/admin/sam/ticket-templates/3", { body: secretBody }],
      ["POST", "/v1/admin/sam/ticket-templates/3/archive", {}],
      ["POST", "/v1/admin/sam/ticket-templates/3/restore", {}],
    ]) {
      const res = await req(base, path, { ...sup, method, body });
      assert.equal(res.status, 200, `${method} ${path}`);
    }
    assert.ok(seen.some((x) => x.path === "/api/control-admin/ticket-templates" && x.method === "POST"));
    assert.ok(seen.some((x) => x.path === "/api/control-admin/ticket-templates/3" && x.method === "PATCH"));

    // Audit Controlu: akce a cíl, nikdy obsah šablony.
    const audit = await req(base, `/v1/admin/audit?productId=${SAM}`, sup);
    const templateAudit = audit.json.audit.filter((a) =>
      a.action === "sam_admin_action" &&
      String(a.detail?.target ?? "").startsWith("ticket-templates"));
    assert.equal(templateAudit.length, 4);
    assert.ok(!JSON.stringify(audit.json).includes("tajný text šablony"));

    // Omezený účet bez projektu Sama: odmítnuto, backend
    // se nevolá. Mazání šablony proxy nemá.
    const seenBefore = seen.length;
    for (const [method, path, who] of [
      ["GET", "/v1/admin/sam/ticket-templates", lim],
      ["POST", "/v1/admin/sam/ticket-templates", lim],
      ["PATCH", "/v1/admin/sam/ticket-templates/3", lim],
      ["DELETE", "/v1/admin/sam/ticket-templates/3", sup],
    ]) {
      const res = await req(base, path, { ...who, method, ...(method === "GET" ? {} : { body: {} }) });
      assert.ok([403, 404].includes(res.status), `${method} ${path} -> ${res.status}`);
    }
    assert.equal(seen.length, seenBefore);
  } finally {
    await app.close();
    stub.close();
  }
});
