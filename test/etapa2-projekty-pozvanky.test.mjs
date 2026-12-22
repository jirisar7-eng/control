// Etapa 2 návrhu Controlu (Jiří 15. 12. 2026): správa projektů
// a pozvánky. Editace názvu/popisu, archivace (archivovaný
// nejde otevřít ani přes API, data zůstávají), založení
// projektu u výběru projektu, pozvání uživatele z Controlu
// místo CLI (jednorázový token, expirace, heslo si nastavuje
// pozvaný; bez oprávnění projekt nevidí ani přes API),
// přehled rolí a členství u detailu projektu.
// Testovací hesla nejsou skutečná.
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
import { ADMIN_HTML, LOGIN_HTML } from "../src/admin.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { setAdminProjectAccess } from "../src/project-admin.mjs";

const ADMIN_TOKEN = "test-admin-token-etapa2";
const SUPER = "super-etapa2@tatovacesta.cz";
const LIMITED = "omezeny-etapa2@tatovacesta.cz";
const PW = "testovaci-heslo-etapa2-1";
const FAST = { N: 4096 };
const SAM = "BEZPECNE_SE_SAMEM";
const OTHER = "DALSI_PROJEKT";

async function start() {
  const app = createApp({ dbPath: ":memory:", adminToken: ADMIN_TOKEN });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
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
  try { json = JSON.parse(text); } catch { /* ne-JSON */ }
  return { status: res.status, json, text, headers: res.headers };
}
async function login(base, email, password = PW) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json().catch(() => null);
  return {
    status: res.status, json,
    cookie: (res.headers.get("set-cookie") || "").split(";")[0],
    csrf: json?.csrfToken,
  };
}
async function activate(base, productId, n) {
  const r = await req(base, "/v1/installations/activate", {
    method: "POST",
    body: {
      productId,
      installationId: `123e4567-e89b-42d3-a456-42661417410${n}`,
      appVersion: "1.20.8", platform: "web",
    },
  });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return r.json;
}
async function fixture() {
  const { app, base } = await start();
  const created = await req(base, "/v1/admin/products", {
    method: "POST", token: ADMIN_TOKEN,
    body: {
      productId: OTHER, name: "Další projekt",
      description: "Popis dalšího projektu.",
      entitlements: ["dalsi.core"],
      features: [{ key: "beta", name: "Beta", defaultEnabled: false, sensitive: false }],
    },
  });
  assert.equal(created.status, 201, JSON.stringify(created.json));
  assert.equal(created.json.product.description, "Popis dalšího projektu.");
  assert.equal(created.json.product.status, "active");
  const superUser = await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: FAST });
  const limitedUser = await createOrResetAdminUser(app.db, LIMITED, PW, { scryptParams: FAST });
  setAdminProjectAccess(app.db, limitedUser.id, "restricted", [OTHER], "test");
  const otherLicense = (await activate(base, OTHER, 1)).license.licenseId;
  const samLicense = (await activate(base, SAM, 2)).license.licenseId;
  const sup = await login(base, SUPER);
  const lim = await login(base, LIMITED);
  assert.equal(sup.status, 200);
  assert.equal(lim.status, 200);
  return { app, base, superUser, limitedUser, otherLicense, samLicense, sup, lim };
}

test("editace projektu: název a popis jen neomezený, audit, detail a členství", async () => {
  const f = await fixture();
  try {
    const edited = await req(f.base, `/v1/admin/projects/${OTHER}`, {
      method: "PATCH", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { name: "Další projekt Synthesis", description: "Nový popis." },
    });
    assert.equal(edited.status, 200, JSON.stringify(edited.json));
    assert.equal(edited.json.product.name, "Další projekt Synthesis");
    assert.equal(edited.json.product.description, "Nový popis.");

    // Omezený člen projektu projekt přejmenovat nemůže.
    const denied = await req(f.base, `/v1/admin/projects/${OTHER}`, {
      method: "PATCH", cookie: f.lim.cookie, csrf: f.lim.csrf,
      body: { name: "Cizí název" },
    });
    assert.equal(denied.status, 403);

    // Validace.
    assert.equal((await req(f.base, `/v1/admin/projects/${OTHER}`, {
      method: "PATCH", cookie: f.sup.cookie, csrf: f.sup.csrf, body: {},
    })).status, 400);
    assert.equal((await req(f.base, `/v1/admin/projects/${OTHER}`, {
      method: "PATCH", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { description: "x".repeat(501) },
    })).status, 400);
    assert.equal((await req(f.base, "/v1/admin/projects/NEEXISTUJE", {
      method: "PATCH", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { name: "X" },
    })).status, 404);

    // Detail a členství: neomezený vidí e-maily členů,
    // omezený jen počty a vlastní účet.
    const detail = await req(f.base, `/v1/admin/projects/${OTHER}`, {
      cookie: f.lim.cookie,
    });
    assert.equal(detail.status, 200);
    assert.equal(detail.json.product.name, "Další projekt Synthesis");
    const members = await req(f.base, `/v1/admin/projects/${OTHER}/members`, {
      cookie: f.sup.cookie,
    });
    assert.equal(members.json.restrictedView, false);
    assert.deepEqual(
      members.json.members.map((m) => m.email).sort(),
      [LIMITED, SUPER].sort());
    const membersLimited = await req(
      f.base, `/v1/admin/projects/${OTHER}/members`, { cookie: f.lim.cookie });
    assert.equal(membersLimited.json.restrictedView, true);
    assert.equal(membersLimited.json.memberCount, 2);
    assert.equal(membersLimited.json.own.email, LIMITED);
    assert.ok(!JSON.stringify(membersLimited.json).includes(SUPER),
      "omezený člen nesmí vidět e-maily ostatních");
    // Cizí projekt ani členství.
    assert.equal((await req(f.base, `/v1/admin/projects/${SAM}/members`, {
      cookie: f.lim.cookie,
    })).status, 403);

    // Přehled rolí a oprávnění.
    const accounts = await req(f.base, "/v1/admin/admin-accounts", {
      cookie: f.sup.cookie,
    });
    assert.deepEqual(accounts.json.roles.map((r) => r.key),
      ["admin_all", "admin_restricted", "volunteer", "sam_user"]);

    // Audit úpravy bez tajemství.
    const audit = await req(
      f.base, `/v1/admin/audit?productId=${OTHER}&action=product_updated`,
      { cookie: f.sup.cookie });
    assert.equal(audit.json.audit.length, 1);
    assert.equal(audit.json.audit[0].detail.actor, SUPER);
  } finally {
    await f.app.close();
  }
});

test("archivace: archivovaný nejde otevřít ani přes API, data zůstávají, obnovení", async () => {
  const f = await fixture();
  try {
    // Bez potvrzení a omezeným účtem nejde.
    assert.equal((await req(f.base, `/v1/admin/projects/${OTHER}/archive`, {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf, body: {},
    })).status, 409);
    assert.equal((await req(f.base, `/v1/admin/projects/${OTHER}/archive`, {
      method: "POST", cookie: f.lim.cookie, csrf: f.lim.csrf,
      body: { confirm: true },
    })).status, 403);

    const archived = await req(f.base, `/v1/admin/projects/${OTHER}/archive`, {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { confirm: true },
    });
    assert.equal(archived.status, 200);
    assert.equal(archived.json.product.status, "archived");
    assert.ok(archived.json.product.archivedAt);
    assert.equal((await req(f.base, `/v1/admin/projects/${OTHER}/archive`, {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { confirm: true },
    })).status, 409);

    // Otevření do ovládání odmítá server, ne jen UI.
    for (const [path, opts] of [
      [`/v1/admin/installations?productId=${OTHER}`, {}],
      [`/v1/admin/projects/${OTHER}/menus`, {}],
      [`/v1/admin/projects/${OTHER}/redirects`, {}],
      [`/v1/admin/products/${OTHER}/features/beta`,
        { method: "POST", body: { enabled: true } }],
      [`/v1/admin/installations/${f.otherLicense}/revoke`,
        { method: "POST", body: {} }],
    ]) {
      const r = await req(f.base, path, {
        ...opts, cookie: f.sup.cookie, csrf: f.sup.csrf,
      });
      assert.equal(r.status, 409, path);
      assert.equal(r.json.error, "project_archived", path);
    }
    // Smíšený seznam instalací archivovaný projekt neukáže.
    const mixed = await req(f.base, "/v1/admin/installations", {
      cookie: f.sup.cookie,
    });
    assert.deepEqual(mixed.json.installations.map((i) => i.productId), [SAM]);

    // Data zůstávají: seznam projektů, detail, členství,
    // historie z auditu i klientské API aplikace.
    const products = await req(f.base, "/v1/admin/products", {
      cookie: f.sup.cookie,
    });
    const other = products.json.products.find((p) => p.productId === OTHER);
    assert.equal(other.status, "archived");
    assert.equal(other.installationsTotal, 1);
    assert.equal(other.features.length, 1);
    assert.equal((await req(f.base, `/v1/admin/projects/${OTHER}`, {
      cookie: f.sup.cookie,
    })).status, 200);
    assert.equal((await req(f.base, `/v1/admin/projects/${OTHER}/members`, {
      cookie: f.sup.cookie,
    })).status, 200);
    const history = await req(
      f.base, `/v1/admin/audit?productId=${OTHER}`, { cookie: f.sup.cookie });
    assert.ok(history.json.audit.some((a) => a.action === "product_archived"));
    const publicFeatures = await req(f.base, `/v1/products/${OTHER}/features`);
    assert.equal(publicFeatures.status, 200);
    assert.equal(publicFeatures.json.features.beta, false);

    // Obnovení vrátí ovládání.
    const restored = await req(f.base, `/v1/admin/projects/${OTHER}/restore`, {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf, body: {},
    });
    assert.equal(restored.status, 200);
    assert.equal(restored.json.product.status, "active");
    assert.equal(restored.json.product.archivedAt, null);
    assert.equal((await req(f.base, `/v1/admin/installations?productId=${OTHER}`, {
      cookie: f.sup.cookie,
    })).status, 200);
    assert.equal((await req(f.base, `/v1/admin/projects/${OTHER}/restore`, {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf, body: {},
    })).status, 409);
  } finally {
    await f.app.close();
  }
});

test("pozvánka bez projektu: pozvaný projekt nevidí ani přes API, pak přidání", async () => {
  const f = await fixture();
  try {
    const invitedEmail = "pozvany-etapa2@tatovacesta.cz";
    const created = await req(f.base, "/v1/admin/invites", {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { email: invitedEmail },
    });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    assert.equal(created.json.invite.projectScope, "restricted");
    assert.deepEqual(created.json.invite.projectIds, []);
    assert.equal(created.json.invite.status, "pending");
    const token = created.json.inviteToken;
    assert.ok(token.length >= 40);
    assert.equal(created.json.invitePath, `admin#pozvanka=${token}`);

    // Token není v seznamu, auditu ani v DB v čitelné podobě.
    const list = await req(f.base, "/v1/admin/invites", { cookie: f.sup.cookie });
    assert.ok(!JSON.stringify(list.json).includes(token));
    const audit = await req(f.base, "/v1/admin/audit?action=admin_invite", {
      cookie: f.sup.cookie,
    });
    assert.ok(!JSON.stringify(audit.json).includes(token));
    const row = f.app.db.prepare(
      "SELECT token_hash FROM admin_invites WHERE email = ?",
    ).get(invitedEmail);
    assert.notEqual(row.token_hash, token);
    assert.equal(row.token_hash.length, 64);

    // Ověření a přijetí: slabé heslo a neshoda odmítnuté.
    const validated = await req(f.base, "/v1/admin/invites/validate", {
      method: "POST", body: { token },
    });
    assert.equal(validated.status, 200);
    assert.equal(validated.json.email, invitedEmail);
    assert.deepEqual(validated.json.projectIds, []);
    assert.equal((await req(f.base, "/v1/admin/invites/accept", {
      method: "POST",
      body: { token, personName: "Pozvaná Osoba", password: "kratke", confirmPassword: "kratke" },
    })).status, 400);
    assert.equal((await req(f.base, "/v1/admin/invites/accept", {
      method: "POST",
      body: {
        token, personName: "Pozvaná Osoba",
        password: "pozvane-heslo-123",
        confirmPassword: "jine-heslo-12345",
      },
    })).status, 400);
    const accepted = await req(f.base, "/v1/admin/invites/accept", {
      method: "POST",
      body: {
        token, personName: "Pozvaná Osoba",
        password: "pozvane-heslo-123",
        confirmPassword: "pozvane-heslo-123",
      },
    });
    assert.equal(accepted.status, 201, JSON.stringify(accepted.json));
    assert.equal(f.app.db.prepare(
      "SELECT person_name FROM admin_users WHERE email = ?",
    ).get(invitedEmail).person_name, "Pozvaná Osoba");
    assert.ok(!JSON.stringify(f.app.db.prepare(
      "SELECT detail_json FROM audit").all()).includes("Pozvaná Osoba"));
    // Jednorázovost: druhý pokus se stejným tokenem neprojde.
    assert.equal((await req(f.base, "/v1/admin/invites/validate", {
      method: "POST", body: { token },
    })).status, 400);
    assert.equal((await req(f.base, "/v1/admin/invites/accept", {
      method: "POST",
      body: {
        token, personName: "Pozvaná Osoba",
        password: "pozvane-heslo-123",
        confirmPassword: "pozvane-heslo-123",
      },
    })).status, 400);

    // Přihlášení vlastním heslem; bez projektu nevidí nic.
    const invited = await login(f.base, invitedEmail, "pozvane-heslo-123");
    assert.equal(invited.status, 200);
    assert.equal(invited.json.projectScope, "restricted");
    assert.deepEqual(invited.json.projectIds, []);
    const products = await req(f.base, "/v1/admin/products", {
      cookie: invited.cookie,
    });
    assert.deepEqual(products.json.products, []);
    const overview = await req(f.base, "/v1/admin/overview", {
      cookie: invited.cookie,
    });
    assert.equal(overview.json.productsCount, 0);
    assert.equal(overview.json.installationsTotal, 0);
    for (const [path, opts] of [
      [`/v1/admin/installations?productId=${SAM}`, {}],
      [`/v1/admin/projects/${SAM}`, {}],
      [`/v1/admin/projects/${SAM}/members`, {}],
      ["/v1/admin/admin-accounts", {}],
      ["/v1/admin/invites", {}],
      [`/v1/admin/products/${SAM}/features/feedback`,
        { method: "POST", body: { enabled: false } }],
      ["/v1/admin/products",
        { method: "POST", body: { productId: "MUJ_PROJEKT", name: "Můj" } }],
      ["/v1/admin/invites",
        { method: "POST", body: { email: "dalsi@tatovacesta.cz" } }],
    ]) {
      const r = await req(f.base, path, {
        ...opts, cookie: invited.cookie, csrf: invited.csrf,
      });
      assert.equal(r.status, 403, path);
    }

    // Správce projekt přidá; platí hned a jen ten projekt.
    const accounts = await req(f.base, "/v1/admin/admin-accounts", {
      cookie: f.sup.cookie,
    });
    const invitedAccount = accounts.json.accounts
      .find((a) => a.email === invitedEmail);
    const granted = await req(
      f.base, `/v1/admin/admin-accounts/${invitedAccount.id}/project-access`,
      {
        method: "PUT", cookie: f.sup.cookie, csrf: f.sup.csrf,
        body: { scope: "restricted", productIds: [OTHER] },
      });
    assert.equal(granted.status, 200);
    const after = await req(f.base, "/v1/admin/products", {
      cookie: invited.cookie,
    });
    assert.deepEqual(after.json.products.map((p) => p.productId), [OTHER]);
  } finally {
    await f.app.close();
  }
});

test("pozvánky: rozsah, potvrzení neomezeného, zrušení, expirace, nahrazení", async () => {
  const f = await fixture();
  try {
    // Omezený účet ani nouzový token pozvánku nevytvoří.
    assert.equal((await req(f.base, "/v1/admin/invites", {
      method: "POST", cookie: f.lim.cookie, csrf: f.lim.csrf,
      body: { email: "x@tatovacesta.cz" },
    })).status, 403);
    assert.equal((await req(f.base, "/v1/admin/invites", {
      method: "POST", token: ADMIN_TOKEN,
      body: { email: "x@tatovacesta.cz" },
    })).status, 403);
    // Existující účet, neplatný e-mail/projekt/expirace.
    assert.equal((await req(f.base, "/v1/admin/invites", {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { email: SUPER },
    })).status, 409);
    assert.equal((await req(f.base, "/v1/admin/invites", {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { email: "neplatny" },
    })).status, 400);
    assert.equal((await req(f.base, "/v1/admin/invites", {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { email: "x@tatovacesta.cz", productIds: ["NEEXISTUJE"] },
    })).status, 400);
    assert.equal((await req(f.base, "/v1/admin/invites", {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { email: "x@tatovacesta.cz", expiresInHours: 999 },
    })).status, 400);
    // Neomezený jen s výslovným potvrzením.
    assert.equal((await req(f.base, "/v1/admin/invites", {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { email: "sef@tatovacesta.cz", scope: "all" },
    })).status, 409);

    // Pozvánka s projektem; nová na stejný e-mail starou zneplatní.
    const first = await req(f.base, "/v1/admin/invites", {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { email: "kolega@tatovacesta.cz", productIds: [OTHER], expiresInHours: 24 },
    });
    assert.equal(first.status, 201);
    const second = await req(f.base, "/v1/admin/invites", {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { email: "kolega@tatovacesta.cz", productIds: [OTHER] },
    });
    assert.equal(second.status, 201);
    assert.notEqual(first.json.inviteToken, second.json.inviteToken);
    assert.equal((await req(f.base, "/v1/admin/invites/validate", {
      method: "POST", body: { token: first.json.inviteToken },
    })).status, 400);
    const validated = await req(f.base, "/v1/admin/invites/validate", {
      method: "POST", body: { token: second.json.inviteToken },
    });
    assert.equal(validated.status, 200);
    assert.deepEqual(validated.json.projects,
      [{ productId: OTHER, name: "Další projekt" }]);

    // Zrušení: odkaz přestane platit, druhé zrušení 409.
    const inviteId = second.json.invite.id;
    assert.equal((await req(f.base, `/v1/admin/invites/${inviteId}/revoke`, {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf, body: {},
    })).status, 200);
    assert.equal((await req(f.base, "/v1/admin/invites/validate", {
      method: "POST", body: { token: second.json.inviteToken },
    })).status, 400);
    assert.equal((await req(f.base, `/v1/admin/invites/${inviteId}/revoke`, {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf, body: {},
    })).status, 409);

    // Expirace: po čase token neplatí a seznam ji přizná.
    const expiring = await req(f.base, "/v1/admin/invites", {
      method: "POST", cookie: f.sup.cookie, csrf: f.sup.csrf,
      body: { email: "pozde@tatovacesta.cz", expiresInHours: 1 },
    });
    f.app.db.prepare(
      "UPDATE admin_invites SET expires_at = ? WHERE email = ?",
    ).run(new Date(Date.now() - 1000).toISOString(), "pozde@tatovacesta.cz");
    assert.equal((await req(f.base, "/v1/admin/invites/validate", {
      method: "POST", body: { token: expiring.json.inviteToken },
    })).status, 400);
    const list = await req(f.base, "/v1/admin/invites", { cookie: f.sup.cookie });
    assert.equal(
      list.json.invites.find((i) => i.email === "pozde@tatovacesta.cz").status,
      "expired");
  } finally {
    await f.app.close();
  }
});

test("UI etapy 2: založení u výběru projektu, pozvánky, role, archivace", () => {
  const homeAt = ADMIN_HTML.indexOf('id="projectsHome"');
  const formAt = ADMIN_HTML.indexOf('id="newProjectForm"');
  const settingsAt = ADMIN_HTML.indexOf('id="settingsBox"');
  assert.ok(homeAt >= 0 && formAt > homeAt && formAt < settingsAt,
    "formulář nového projektu patří k výběru projektu, ne do Nastavení");
  assert.equal(ADMIN_HTML.split('id="newProjectForm"').length - 1, 1);
  for (const text of [
    'id="newProjectDescription"',
    'id="rolesOverview"',
    "Přehled rolí a oprávnění",
    'id="inviteForm"',
    'id="inviteProjects"',
    'id="inviteLinkBox"',
    "Pozvat administrátora",
    "ukazuje se právě jednou",
    "Detail a členství",
    "Archivovaný projekt nejde otevřít",
    "function openProjectDetail(prod)",
    "function renderProjectMembers(box, productId)",
    'api("v1/admin/invites"',
    "data.invitePath",
  ]) {
    assert.ok(ADMIN_HTML.includes(text), text);
  }
  // Přijetí pozvánky na přihlašovací stránce, token ve fragmentu.
  for (const text of [
    'id="invitePanel"',
    "#pozvanka=",
    "v1/admin/invites/validate",
    "v1/admin/invites/accept",
    "Heslo si nastavujete sami",
  ]) {
    assert.ok(LOGIN_HTML.includes(text), text);
  }
  // Žádné heslo pozvaného se v UI negeneruje ani nezobrazuje.
  assert.ok(!ADMIN_HTML.includes("invitePassword"));
});
