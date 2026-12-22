/**
 * Pracovní plocha dobrovolníka v Controlu (Jiří 14. 12. 2026):
 * vlastní přihlášení účtem Bezpečně se Samem (heslo ověřuje
 * backend, Control ho neukládá), session cookie + CSRF, audit,
 * whitelist pracovních nástrojů (podněty/tickety/interní
 * komunikace) a žádné přepínače ani licence pro dobrovolníka.
 * Rozšíření 15. 12. 2026: úkoly, vlastní stav/školení, revize
 * podnětů, odpověď/poznámka/přiřazení ticketu a — jen přes
 * workspace, oprávnění ověřuje backend — správa e-smluv, rolí
 * a audit. Mimo whitelist dál 404 (účty, profily, hovory,
 * trezor, individuální oprávnění, školení/ověření totožnosti).
 * Admin proxy umí individuální oprávnění, oznámení a moderaci.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp } from "../src/server.mjs";
import { ADMIN_HTML, LOGIN_HTML } from "../src/admin.mjs";
import { VOLUNTEER_HTML } from "../src/volunteer.mjs";
import { WEB_ADMIN_HTML } from "../src/web-admin.mjs";
import { webBlocksScript } from "../src/cms.mjs";

// Skutečné klíče bloků webu: page:lang:selector:occurrence
// (id = key, řetězec; stránka může obsahovat / u tisk/*).
const WB_KEY_TITLE = "index:cs:body > main > h1:1";
const WB_KEY_NAV = "index:cs:body > header > nav > a:nth-of-type(1):1";
const WB_KEY_IMG = "index:cs:body > footer > img:1";
const WB_KEY_LEGAL = "podminky:cs:body > main > p:nth-of-type(1):1";
const WB_KEY_TISK = "tisk/sam-tahak:cs:title:1";

const ADMIN = "test-control-admin-token";
const SERVICE = "test-volunteer-service-token-0123456789";

async function startBackend() {
  const seen = [];
  const backend = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", () => {
      const body = raw ? JSON.parse(raw) : null;
      seen.push({
        method: req.method,
        url: req.url,
        token: req.headers["x-volunteer-service-token"] ?? null,
        volunteerUserId: req.headers["x-volunteer-user-id"] ?? null,
        adminEmail: req.headers["x-control-admin-email"] ?? null,
        body,
      });
      if (req.url.endsWith("/control-login") && body?.password !== "spravne-heslo") {
        res.writeHead(401, { "content-type": "application/json" });
        return res.end(JSON.stringify({ ok: false, code: "invalid_credentials", error: "Přihlášení se nezdařilo." }));
      }
      res.writeHead(200, { "content-type": "application/json" });
      if (req.url.endsWith("/control-login")) {
        if (false) {
          return res.end(JSON.stringify({ ok: false, code: "invalid_credentials", error: "Přihlášení se nezdařilo." }));
        }
        return res.end(JSON.stringify({
          ok: true, userId: 42, email: body.email, role: "reviewer",
          badge: { role: "reviewer", labelCs: "Revizor obsahu", labelSk: "Revizor obsahu" },
          permissions: ["dashboard.read", "comms.read", "comms.write", "feedback.read"],
          basePermissions: ["dashboard.read", "comms.read", "comms.write", "feedback.read"],
          permissionOverrides: {}, blockedPermissions: [],
        }));
      }
      if (req.url.endsWith("/me")) {
        return res.end(JSON.stringify({
          ok: true, userId: 42, email: "rev@example.cz", role: "reviewer",
          badge: { role: "reviewer", labelCs: "Revizor obsahu", labelSk: "Revizor obsahu" },
          permissions: ["dashboard.read", "comms.read", "comms.write", "feedback.read"],
          permissionCatalog: [{ key: "feedback.read", labelCs: "Podněty — čtení" }],
          blockedPermissions: [],
        }));
      }
      if (req.method === "GET" && req.url.endsWith("/content")) {
        return res.end(JSON.stringify({
          ok: true,
          content: [
            { id: 9, kind: "page", channel: "web", title: "Stránka webu", body: "Text", excerpt: "Perex stránky", category: "Stránky", tags: ["web"], scheduledAt: null, featuredMediaId: 5, pollOptions: [], status: "in_review", authorId: 7, authorRole: "moderator", createdAt: "2026-12-15 17:00:00" },
            { id: 10, kind: "news", channel: "app", title: "Novinka aplikace", body: "Text", excerpt: "", category: "Novinky", tags: [], scheduledAt: "2026-12-20T10:00:00.000Z", featuredMediaId: null, pollOptions: [], status: "draft", authorId: 42, authorRole: "reviewer", createdAt: "2026-12-15 17:00:00" },
          ],
        }));
      }
      if (req.method === "GET" && req.url.endsWith("/dashboard")) {
        return res.end(JSON.stringify({ ok: true, counts: {
          feedbackPending: 1, contentDraft: 2, contentInReview: 3,
          contentPublished: 4, contentScheduled: 5,
        } }));
      }
      if (req.method === "GET" && req.url.endsWith("/media")) {
        return res.end(JSON.stringify({ ok: true, media: [
          { id: 5, channel: "web", fileName: "web.png", mime: "image/png", alt: "Web obrázek", sizeBytes: 1234, url: "/api/content/media/5", createdAt: "2026-12-15 17:00:00" },
          { id: 6, channel: "app", fileName: "app.png", mime: "image/png", alt: "App obrázek", sizeBytes: 2345, url: "/api/content/media/6", createdAt: "2026-12-15 17:00:00" },
        ] }));
      }
      if (req.method === "POST" && req.url.endsWith("/media")) {
        return res.end(JSON.stringify({ ok: true, media: {
          id: 7, channel: body.channel, fileName: body.fileName, mime: body.mime,
          alt: body.alt, sizeBytes: 99, url: "/api/content/media/7",
        } }));
      }
      if (req.method === "GET" && /\/content\/\d+\/revisions$/.test(req.url)) {
        return res.end(JSON.stringify({ ok: true, revisions: [
          { id: 1, editorRole: "moderator", title: "Stránka webu", status: "draft", createdAt: "2026-12-15 17:00:00" },
        ] }));
      }
      if (req.method === "GET" && /\/content\/\d+\/preview$/.test(req.url)) {
        return res.end(JSON.stringify({ ok: true, preview: {
          id: 9, kind: "page", channel: "web", title: "Stránka webu", body: "Text",
          excerpt: "Perex stránky", category: "Stránky", tags: ["web"],
          scheduledAt: null, featuredMediaId: 5, pollOptions: [], status: "in_review",
        } }));
      }
      if (req.method === "PATCH" && /\/content\/\d+$/.test(req.url)) {
        return res.end(JSON.stringify({ ok: true, content: { id: 9, ...body } }));
      }
      // Editovatelnost webu: bloky stránek se skutečnými
      // klíči page:lang:selector:occurrence; kind (nav/
      // footer/legal) se liší od shape (text/link/image).
      const pathname = req.url.split("?")[0];
      const wbBlocks = [
        { id: WB_KEY_TITLE, key: WB_KEY_TITLE, lang: "cs", page: "index", section: "obsah", kind: "text", shape: "text", label: "h1: Bezpečně se Samem", selector: "body > main > h1", occurrence: 1, defaultValue: "Bezpečně se Samem", draftValue: "Bezpečně se Samem — nově", publishedValue: "Bezpečně se Samem", status: "draft", legal: false, termsVersion: null },
        { id: WB_KEY_NAV, key: WB_KEY_NAV, lang: "cs", page: "index", section: "navigace", kind: "nav", shape: "link", label: "a: Stažení", selector: "body > header > nav > a:nth-of-type(1)", occurrence: 1, defaultValue: { text: "Stažení", href: "/stahnout.html" }, draftValue: null, publishedValue: { text: "Stažení", href: "/stahnout.html" }, status: "published", legal: false, termsVersion: null },
        { id: WB_KEY_IMG, key: WB_KEY_IMG, lang: "cs", page: "index", section: "paticka", kind: "footer", shape: "image", label: "img: Sam", selector: "body > footer > img", occurrence: 1, defaultValue: { src: "/images/sam-mascot.svg", alt: "Sam, maskot programu" }, draftValue: null, publishedValue: { src: "/images/sam-mascot.svg", alt: "Sam, maskot programu" }, status: "published", legal: false, termsVersion: null },
        { id: WB_KEY_LEGAL, key: WB_KEY_LEGAL, lang: "cs", page: "podminky", section: "obsah", kind: "legal", shape: "text", label: "p: Podmínky užití", selector: "body > main > p:nth-of-type(1)", occurrence: 1, defaultValue: "Podmínky…", draftValue: null, publishedValue: "Podmínky…", status: "published", legal: true, termsVersion: "2026-12-01" },
        { id: WB_KEY_TISK, key: WB_KEY_TISK, lang: "cs", page: "tisk/sam-tahak", section: "meta", kind: "text", shape: "text", label: "title: Tahák", selector: "title", occurrence: 1, defaultValue: "Tahák", draftValue: null, publishedValue: null, status: "default", legal: false, termsVersion: null },
      ];
      if (req.method === "GET" && pathname.endsWith("/web-blocks")) {
        const query = new URL(req.url, "http://backend").searchParams;
        return res.end(JSON.stringify({
          ok: true, blocks: wbBlocks, total: 4144,
          limit: Number(query.get("limit") || 200),
          offset: Number(query.get("offset") || 0),
          pages: [
            { lang: "cs", page: "index", blocks: 115, drafts: 1, legalBlocks: 0 },
            { lang: "cs", page: "podminky", blocks: 240, drafts: 0, legalBlocks: 200 },
            { lang: "sk", page: "index", blocks: 116, drafts: 0, legalBlocks: 0 },
          ],
          sections: ["meta", "hlavicka", "navigace", "obsah", "paticka"],
          termsVersion: "2026-12-15",
        }));
      }
      if (req.method === "GET" && pathname.endsWith("/web-blocks/preview")) {
        const query = new URL(req.url, "http://backend").searchParams;
        return res.end(JSON.stringify({
          ok: true, lang: query.get("lang"), page: query.get("page"),
          blocks: wbBlocks.slice(0, 3).map((b) => ({
            ...b,
            effectiveValue: b.draftValue ?? b.publishedValue ?? b.defaultValue,
            effectiveSource: b.draftValue != null ? "draft" : "published",
          })),
        }));
      }
      if (req.method === "GET" && /\/web-blocks\/.+\/revisions$/.test(pathname)) {
        return res.end(JSON.stringify({ ok: true, revisions: [
          { id: 31, editorRole: "admin", status: "published", value: "Starší nadpis", termsVersion: null, createdAt: "2026-12-15 17:00:00" },
        ] }));
      }
      if (req.method === "GET" && /\/web-blocks\/.+\/preview$/.test(pathname)) {
        return res.end(JSON.stringify({ ok: true, preview: {
          ...wbBlocks[0], effectiveValue: wbBlocks[0].draftValue, effectiveSource: "draft",
        } }));
      }
      if (req.method === "PATCH" && /\/web-blocks\/.+$/.test(pathname)) {
        return res.end(JSON.stringify({ ok: true, block: { id: WB_KEY_TITLE, key: WB_KEY_TITLE, draftValue: body.value, status: "draft" } }));
      }
      if (req.method === "POST" && /\/web-blocks\/.+\/(publish|revert)$/.test(pathname)) {
        return res.end(JSON.stringify({ ok: true, block: { id: WB_KEY_TITLE, key: WB_KEY_TITLE, status: "published" } }));
      }
      // Puck-style editor: layout stránky (pořadí bloků +
      // vlastní komponenty), koncept/publikace/revert/revize.
      if (req.method === "GET" && pathname.endsWith("/web-layout/revisions")) {
        return res.end(JSON.stringify({ ok: true, revisions: [
          { id: 41, editorRole: "admin", status: "published",
            layout: { version: 1, items: [{ type: "block", key: WB_KEY_TITLE }] },
            termsVersion: null, createdAt: "2026-12-15 18:00:00" },
        ] }));
      }
      if (req.method === "GET" && pathname.endsWith("/web-layout")) {
        const query = new URL(req.url, "http://backend").searchParams;
        return res.end(JSON.stringify({
          ok: true,
          layout: {
            lang: query.get("lang"), page: query.get("page"),
            legal: query.get("page") === "podminky", status: "draft",
            draft: { version: 1, items: [
              { type: "block", key: WB_KEY_TITLE },
              { type: "custom", id: "c-test1", component: "heading",
                props: { text: "Nový nadpis", level: 2 } },
            ] },
            published: null, draftBy: "editor",
          },
          termsVersion: "2026-12-15",
        }));
      }
      if (req.method === "PUT" && pathname.endsWith("/web-layout")) {
        return res.end(JSON.stringify({
          ok: true,
          layout: { lang: "cs", page: "index", legal: false, status: "draft",
            draft: body.layout, published: null, draftBy: "editor" },
          termsVersion: "2026-12-15",
        }));
      }
      if (req.method === "POST" && /\/web-layout\/(publish|revert)$/.test(pathname)) {
        return res.end(JSON.stringify({
          ok: true,
          layout: { lang: "cs", page: "index", legal: false, status: "published",
            draft: null, published: { version: 1, items: [] }, draftBy: null },
          termsVersion: "2026-12-15",
        }));
      }
      return res.end(JSON.stringify({ ok: true, echo: req.url }));
    });
  });
  await new Promise((r) => backend.listen(0, "127.0.0.1", r));
  return { backend, seen, url: `http://127.0.0.1:${backend.address().port}` };
}

async function start(options = {}) {
  const app = createApp({
    dbPath: ":memory:", adminToken: ADMIN, cookieSecure: false, ...options,
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}

test("UI dobrovolníka: štítek, interní komunikace vs. tickety, bez přepínačů a licencí", () => {
  assert.ok(VOLUNTEER_HTML.includes("Interní komunikace dobrovolníků"));
  assert.ok(VOLUNTEER_HTML.includes("Komunikace s uživateli (rodiči) běží výhradně přes tickety"));
  assert.ok(VOLUNTEER_HTML.includes("roleBadge"));
  assert.ok(VOLUNTEER_HTML.includes("v1/volunteer/workspace/"));
  // Nové záložky podle oprávnění (15. 12. 2026).
  for (const text of [
    "Moje úkoly", "Moje školení", "Správa dobrovolníků",
    "Čekající e-smlouvy", "Role dobrovolníků",
    "Audit administrace dobrovolníků",
    'has("tasks.read")', 'has("tasks.assign")', 'has("tasks.update")',
    'has("profile.read")', 'has("feedback.review")',
    'has("tickets.reply")', 'has("tickets.note")',
    'has("agreements.decide")', 'has("roles.manage")', 'has("audit.read")',
    "Převzít", "Dokončit", "Založit úkol",
    "Uložit revizi", "Doporučuji schválit", "needs_info",
    "Přiřadit sobě", "Přidat interní poznámku",
    "Odeslat odpověď e-mailem",
    "jen dospělému odesílateli tohoto ticketu",
    "Nikdy nepište dítěti",
    "Kontakt s dítětem je pro všechny role zakázaný",
    'ws("tasks")', 'ws("my-status")', 'ws("agreements/pending")',
    'ws("roles")', 'ws("audit")',
    "/status", "/review", "/assign", "/note", "/reply",
  ]) assert.ok(VOLUNTEER_HTML.includes(text), text);
  // Obsah web vs. aplikace (17:41): kanálová oprávnění,
  // koncept → schválení → publikace, autor neschvaluje sám.
  for (const text of [
    "Obsah pro web a aplikaci", "Nový koncept", "Odeslat ke schválení",
    "Publikovat", "Vlastní obsah si schválit nemůžete",
    'has("content.read")', 'has("content.review")',
    'has("web.content.write")', 'has("app.content.write")',
    'has("web.content.publish")', 'has("app.content.publish")',
    'cmsApi("content")', "/submit", '"publish"', '"reject"', "pollOptions",
    "Článek", "Novinka", "Anketa",
  ]) assert.ok(VOLUNTEER_HTML.includes(text), text);
  // Administrace webu (17:42): oddělená plocha, společné
  // přihlášení/session/audit, jen web oprávnění a kanál web.
  for (const text of [
    "Administrace webu", "Obsah webu", "Stránka webu",
    "společná session", "Bez oprávnění pro web",
    'has("web.content.write")', 'has("web.content.publish")',
    "v1/volunteer/login", "v1/volunteer/session",
    "v1/web-admin/workspace/", 'visible: ["web"]',
    "Odeslat ke schválení", "Publikovat",
    "Vlastní obsah si schválit nemůžete",
  ]) assert.ok(WEB_ADMIN_HTML.includes(text), text);
  assert.ok(!WEB_ADMIN_HTML.includes("app.content.write"));
  assert.ok(!WEB_ADMIN_HTML.includes("app.content.publish"));
  assert.ok(!WEB_ADMIN_HTML.includes("x-volunteer-service-token"));
  // Nic navíc: individuální oprávnění, zápis školení ani
  // ověření totožnosti v pracovní ploše nejsou.
  assert.ok(!VOLUNTEER_HTML.includes("/permissions"));
  assert.ok(!VOLUNTEER_HTML.includes('ws("training/'));
  assert.ok(!VOLUNTEER_HTML.includes('ws("identity/'));
  assert.ok(!VOLUNTEER_HTML.includes("x-volunteer-service-token"));
  assert.ok(!VOLUNTEER_HTML.includes(SERVICE));
  // Admin sekce: štítky, individuální oprávnění, oznámení, moderace.
  assert.ok(ADMIN_HTML.includes("role-badge"));
  assert.ok(ADMIN_HTML.includes("/permissions"));
  assert.ok(ADMIN_HTML.includes("Oznámení dobrovolníkům"));
  assert.ok(ADMIN_HTML.includes("Hlášení z interní komunikace"));
  // Sjednocená administrace (17:45): navigace ploch podle
  // oprávnění, editor (kategorie/štítky/perex/plánování/
  // úprava/náhled/revize), média a dashboard počty obsahu.
  for (const html of [VOLUNTEER_HTML, WEB_ADMIN_HTML]) {
    for (const text of [
      "surfaceNav", "Synthesis Control", "Aplikace", "Web",
      "Kategorie", "Štítky", "Perex", "Plánování publikace",
      "Upravit", "Uložit úpravu", "Náhled", "Historie revizí",
      "Knihovna médií", "Nahrát obrázek", "Vložit do obsahu",
      "Alternativní text", "dataBase64", "featuredMediaId",
      "scheduledAt", "excerpt", "category", "tags",
      '"PATCH"', "/revisions", "/preview", '"media"',
      "naplánováno", "Filtr podle kategorie",
    ]) assert.ok(html.includes(text), text);
  }
  for (const text of [
    "Koncepty obsahu", "Obsah čeká na schválení",
    "Publikovaný obsah", "Naplánovaný obsah",
    "contentDraft", "contentInReview", "contentPublished", "contentScheduled",
    'has("web.content.write")', 'me.role === "admin"',
  ]) assert.ok(VOLUNTEER_HTML.includes(text), text);
  assert.ok(WEB_ADMIN_HTML.includes('fixedChannel: "web"'));
  // Editovatelnost webu: vizuální editor jen v administraci
  // webu — výběr jazyka/stránky, klikací náhled z bloků,
  // editor podle shape (ne kind), seznam a hledání ve všech
  // stránkách se stránkováním, živá stránka jen sandbox
  // náhled, právní bloky jen admin s verzí podmínek.
  for (const text of [
    "Stránky a prvky webu", "webBlocksBox", "wbInitWebBlocks",
    "Vizuální editor", "Vizuální editor (klikací náhled)",
    "Klikněte na prvek v náhledu stránky", "Seznam prvků",
    "Čeština (cs)", "Slovenčina (sk)", "Všechny sekce",
    "Hledat prvek, klíč, selektor nebo text",
    "Hledat ve všech stránkách", "Filtry a hledání", "limit=1000&offset=",
    'wbApi("web-blocks?limit=1")', "web-blocks/preview?lang=",
    "encodeURIComponent(wbKeyOf(block))", "wbShapeOf", "wbBuildValue",
    "effectiveValue", "wb-selected", "wb-page", "wb-el",
    "Živá stránka (jen náhled)", "Otevřít živou stránku",
    "https://zachranar.tatovacesta.cz",
    'frame.setAttribute("sandbox", "")',
    "Uložit koncept", "Uložit a publikovat", "Publikovat",
    "Živý náhled z editoru", "Náhled uloženého konceptu",
    "Historie revizí bloku", "Vrátit na tuto revizi",
    "Historie revizí / návrat", "Použít výchozí hodnotu",
    "Text odkazu", "Adresa odkazu (href)",
    "Obrázek — adresa (src)", "Alternativní text (alt)",
    "Právní blok", "jen administrátor", "Verze podmínek",
    "termsVersion", "legalAck", "Potvrzuji jako administrátor",
    "nepublikovaný koncept", "draftValue", "publishedValue",
    "defaultValue", "selector",
    '"PATCH"', '"publish"', '"revert"', '"revisions"', '"preview"',
  ]) assert.ok(WEB_ADMIN_HTML.includes(text), text);
  // Staré chyby editoru: načtení jen prvních 200 bez stránky,
  // skupina podle kind a reopen přes Number(id) tu nejsou.
  assert.ok(!WEB_ADMIN_HTML.includes('wbApi("web-blocks")'));
  assert.ok(!WEB_ADMIN_HTML.includes("Number(b.id)"));
  assert.ok(!WEB_ADMIN_HTML.includes("wbKindGroup"));
  // Puck editor (přetahování): paleta komponent, plátno
  // v pořadí layoutu, panel vlastností, DnD + šipky pro
  // mobil/klávesnici, náhled mobil/desktop, koncept →
  // publikace layoutu, revize/revert, neuložené změny;
  // jen v administraci webu, vlastní kód bez knihovny.
  for (const text of [
    "Puck editor (přetahování)", "Paleta komponent",
    "Nadpis", "Text", "Tlačítko", "Obrázek", "Karta",
    "Oddělovač", "Mezera", "pk-palette", "pk-canvas",
    "pk-props", "pk-item", "pk-selected", "pk-drop-before",
    "pk-drop-after", "draggable", "dragstart", "dragover",
    '"drop"', "dataTransfer", "Posunout položku",
    "Alt + šipky", "Náhled: desktop", "Náhled: mobil",
    "pk-canvas-mobile", "Uložit koncept layoutu",
    "Publikovat layout", "Historie revizí layoutu",
    "Vrátit layout na tuto revizi", "Neuložené změny layoutu",
    "beforeunload", "Duplikovat", "Smazat komponentu",
    "Upravit obsah prvku (editor prvku)", "Zpět do Puck editoru",
    "Prvky stránky mimo layout", "Přidat do layoutu",
    "Právní stránka", "web-layout", '"PUT"',
    "pkNormalizeItems", "pkSerialize", "pkValidate",
  ]) assert.ok(WEB_ADMIN_HTML.includes(text), text);
  assert.ok(!WEB_ADMIN_HTML.includes("innerHTML"));
  assert.ok(!VOLUNTEER_HTML.includes("Stránky a prvky webu"));
  assert.ok(!VOLUNTEER_HTML.includes("web-blocks"));
  assert.ok(!VOLUNTEER_HTML.includes("web-layout"));
  assert.ok(!VOLUNTEER_HTML.includes("Puck editor"));
  assert.ok(ADMIN_HTML.includes('href="volunteer"'));
  assert.ok(ADMIN_HTML.includes('href="web-admin"'));
  assert.ok(ADMIN_HTML.includes("contentScheduled"));
  assert.ok(LOGIN_HTML.includes('href="/web-admin"'));
});

test("přihlášení dobrovolníka: session cookie, CSRF, whitelist, audit bez hesla", async () => {
  const { backend, seen, url } = await startBackend();
  const { app, base } = await start({ samBackendUrl: url, samVolunteerToken: SERVICE });
  try {
    // Špatné heslo.
    let res = await fetch(`${base}/v1/volunteer/login`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "rev@example.cz", password: "spatne" }),
    });
    assert.equal(res.status, 401);

    res = await fetch(`${base}/v1/volunteer/login`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "rev@example.cz", password: "spravne-heslo" }),
    });
    assert.equal(res.status, 200);
    const login = await res.json();
    assert.equal(login.badge.labelCs, "Revizor obsahu");
    const cookie = res.headers.get("set-cookie");
    assert.ok(cookie.includes("control_volunteer_session="));
    assert.ok(cookie.includes("HttpOnly"));
    assert.ok(cookie.includes("SameSite=Strict"));
    const sessionCookie = cookie.split(";")[0];

    // Session ověří čerstvý stav na backendu s identitou z cookie.
    res = await fetch(`${base}/v1/volunteer/session`, { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 200);
    const session = await res.json();
    assert.equal(session.role, "reviewer");
    assert.ok(session.csrfToken);
    assert.equal(seen.at(-1).volunteerUserId, "42");
    assert.equal(seen.at(-1).token, SERVICE);

    // Pracovní nástroj přes proxy nese identitu dobrovolníka.
    res = await fetch(`${base}/v1/volunteer/workspace/feedback`, { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).volunteerUserId, "42");

    // Mutace bez CSRF neprojde, s CSRF ano.
    res = await fetch(`${base}/v1/volunteer/workspace/comms/rooms/spolecna/messages`, {
      method: "POST", headers: { cookie: sessionCookie, "content-type": "application/json" },
      body: JSON.stringify({ body: "Ahoj" }),
    });
    assert.equal(res.status, 403);
    res = await fetch(`${base}/v1/volunteer/workspace/comms/rooms/spolecna/messages`, {
      method: "POST",
      headers: { cookie: sessionCookie, "content-type": "application/json", "x-csrf-token": session.csrfToken },
      body: JSON.stringify({ body: "Ahoj" }),
    });
    assert.equal(res.status, 200);

    // Nové pracovní nástroje přes whitelist (15. 12. 2026):
    // úkoly, vlastní stav a správa jen přes workspace —
    // oprávnění dál ověřuje backend, identita jde z cookie.
    for (const path of ["tasks", "my-status", "agreements/pending", "roles", "audit", "content"]) {
      res = await fetch(`${base}/v1/volunteer/workspace/${path}`, { headers: { cookie: sessionCookie } });
      assert.equal(res.status, 200, path);
      assert.equal(seen.at(-1).url, `/api/volunteer-admin/${path}`);
      assert.equal(seen.at(-1).volunteerUserId, "42");
      assert.equal(seen.at(-1).token, SERVICE);
    }
    const csrf = { cookie: sessionCookie, "content-type": "application/json", "x-csrf-token": session.csrfToken };
    for (const [method, path, body] of [
      ["POST", "tasks", { title: "Zkontrolovat scénář", area: "revize", minRole: "reviewer" }],
      ["POST", "tasks/7/status", { status: "in_progress" }],
      ["POST", "tasks/7/status", { status: "done" }],
      ["POST", "feedback/3/review", { recommendation: "needs_info", note: "Chybí kontext." }],
      ["POST", "tickets/4/assign", {}],
      ["POST", "tickets/4/note", { body: "Interní poznámka bez osobních údajů." }],
      ["POST", "tickets/4/reply", { body: "TAJNY-TEXT-ODPOVEDI" }],
      ["POST", "agreements/5/approve", {}],
      ["POST", "agreements/5/reject", { reason: "Neúplné školení." }],
      ["POST", "roles/42", { role: "reviewer" }],
      ["DELETE", "roles/42", {}],
      ["POST", "content", { kind: "poll", channel: "app", title: "Anketa", body: "Text", pollOptions: ["Ano", "Ne"] }],
      ["POST", "content/9/submit", {}],
      ["POST", "content/9/publish", {}],
      ["POST", "content/10/reject", { reason: "Nehodí se." }],
    ]) {
      res = await fetch(`${base}/v1/volunteer/workspace/${path}`, {
        method, headers: csrf, body: JSON.stringify(body),
      });
      assert.equal(res.status, 200, `${method} ${path}`);
      assert.equal(seen.at(-1).url, `/api/volunteer-admin/${path}`);
      assert.equal(seen.at(-1).volunteerUserId, "42");
    }
    // Nová mutace bez CSRF neprojde.
    res = await fetch(`${base}/v1/volunteer/workspace/tasks`, {
      method: "POST", headers: { cookie: sessionCookie, "content-type": "application/json" },
      body: JSON.stringify({ title: "Bez CSRF" }),
    });
    assert.equal(res.status, 403);

    // Mimo whitelist dál 404: účty, dětské profily, hovory,
    // trezor, individuální oprávnění, zápis školení/ověření,
    // přepínače, licence i špatné metody/tvary cest.
    for (const path of [
      "users", "profiles", "calls", "vault", "features", "licenses",
      "roles/42/permissions", "training/42", "identity/42",
      "agreements", "agreements/pending/extra", "tasks/abc/status",
      "feedback/3/review/extra", "tickets/4/reply/extra", "my-status/extra",
    ]) {
      res = await fetch(`${base}/v1/volunteer/workspace/${path}`, { headers: { cookie: sessionCookie } });
      assert.equal(res.status, 404, path);
    }
    for (const [method, path] of [
      ["GET", "tasks/7/status"], ["POST", "my-status"], ["POST", "roles"],
      ["POST", "audit"], ["DELETE", "tasks"], ["DELETE", "tasks/7"],
      ["DELETE", "agreements/5"], ["PUT", "tasks"],
      ["POST", "roles/42/permissions"], ["POST", "training/42"],
      ["POST", "tickets/4/delete"], ["POST", "feedback/3/publish"],
      ["GET", "content/9"], ["DELETE", "content/9"], ["DELETE", "content"],
      ["POST", "content/9/archive"], ["POST", "content/9/edit"],
      ["POST", "content/9/approve"], ["PUT", "content/9"],
    ]) {
      res = await fetch(`${base}/v1/volunteer/workspace/${path}`, {
        method, headers: csrf, body: method === "GET" ? undefined : "{}",
      });
      assert.equal(res.status, 404, `${method} ${path}`);
    }
    res = await fetch(`${base}/v1/admin/overview`, { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 401);
    res = await fetch(`${base}/v1/admin/products`, { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 401);

    // Administrace webu: oddělená plocha, společná session
    // dobrovolníka, proxy jen content + kanál web.
    res = await fetch(`${base}/web-admin`);
    assert.equal(res.status, 200);
    const webAdminCsp = res.headers.get("content-security-policy") || "";
    assert.ok(webAdminCsp.includes("frame-src https://zachranar.tatovacesta.cz;"), webAdminCsp);
    assert.ok(!webAdminCsp.includes("frame-src *"), webAdminCsp);
    assert.ok((await res.text()).includes("Administrace webu"));
    // Bez session proxy nepustí.
    res = await fetch(`${base}/v1/web-admin/workspace/content`);
    assert.equal(res.status, 401);
    // Seznam filtruje jen web (app položka 10 se neukáže).
    res = await fetch(`${base}/v1/web-admin/workspace/content`, { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 200);
    const webList = await res.json();
    assert.deepEqual(webList.content.map((i) => i.id), [9]);
    assert.equal(seen.at(-1).volunteerUserId, "42");
    // Založení: kanál app odmítnut bez přeposlání, bez kanálu
    // se dosadí web, stránka webu projde.
    const seenBefore = seen.length;
    res = await fetch(`${base}/v1/web-admin/workspace/content`, {
      method: "POST", headers: csrf,
      body: JSON.stringify({ kind: "news", channel: "app", title: "App novinka", body: "Text" }),
    });
    assert.equal(res.status, 403);
    assert.equal(seen.length, seenBefore);
    res = await fetch(`${base}/v1/web-admin/workspace/content`, {
      method: "POST", headers: csrf,
      body: JSON.stringify({ kind: "page", title: "Stránka webu", body: "TAJNY-TEXT-STRANKY" }),
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).body.channel, "web");
    assert.equal(seen.at(-1).body.kind, "page");
    // Přechod web položky projde, app položky 404 bez přeposlání akce.
    res = await fetch(`${base}/v1/web-admin/workspace/content/9/publish`, {
      method: "POST", headers: csrf, body: "{}",
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).url, "/api/volunteer-admin/content/9/publish");
    res = await fetch(`${base}/v1/web-admin/workspace/content/10/publish`, {
      method: "POST", headers: csrf, body: "{}",
    });
    assert.equal(res.status, 404);
    assert.equal(seen.at(-1).method, "GET"); // jen ověření kanálu, akce nešla backendu
    res = await fetch(`${base}/v1/web-admin/workspace/content/9/reject`, {
      method: "POST", headers: csrf, body: JSON.stringify({ reason: "Nehodí se na web." }),
    });
    assert.equal(res.status, 200);
    // Mutace bez CSRF a mimo whitelist web-admin proxy.
    res = await fetch(`${base}/v1/web-admin/workspace/content`, {
      method: "POST", headers: { cookie: sessionCookie, "content-type": "application/json" },
      body: JSON.stringify({ kind: "news", title: "Bez CSRF", body: "Text" }),
    });
    assert.equal(res.status, 403);
    for (const [method, path] of [
      ["GET", "tasks"], ["GET", "roles"], ["GET", "audit"], ["GET", "feedback"],
      ["GET", "tickets"], ["GET", "my-status"], ["GET", "content/9"],
      ["POST", "content/9/archive"], ["DELETE", "content/9"],
      ["POST", "agreements/5/approve"], ["POST", "roles/42"],
    ]) {
      res = await fetch(`${base}/v1/web-admin/workspace/${path}`, {
        method, headers: csrf, body: method === "GET" ? undefined : "{}",
      });
      assert.equal(res.status, 404, `web-admin ${method} ${path}`);
    }

    // Sjednocená administrace přes workspace: PATCH konceptu,
    // revize, náhled a média jdou backendu s identitou; velké
    // tělo média (base64) a dlouhý text obsahu projdou, ostatní
    // mutace dál drží malý limit.
    res = await fetch(`${base}/v1/volunteer/workspace/content/10`, {
      method: "PATCH", headers: csrf,
      body: JSON.stringify({ title: "Upravená novinka", body: "TAJNY-TEXT-UPRAVY",
        category: "Novinky", tags: ["sam"], excerpt: "Perex",
        scheduledAt: "2026-12-20T10:00:00.000Z" }),
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).method, "PATCH");
    assert.equal(seen.at(-1).url, "/api/volunteer-admin/content/10");
    assert.equal(seen.at(-1).body.category, "Novinky");
    assert.deepEqual(seen.at(-1).body.tags, ["sam"]);
    res = await fetch(`${base}/v1/volunteer/workspace/content/10`, {
      method: "PATCH", headers: { cookie: sessionCookie, "content-type": "application/json" },
      body: "{}",
    });
    assert.equal(res.status, 403); // PATCH bez CSRF
    for (const path of ["content/9/revisions", "content/9/preview", "media", "dashboard"]) {
      res = await fetch(`${base}/v1/volunteer/workspace/${path}`, { headers: { cookie: sessionCookie } });
      assert.equal(res.status, 200, path);
      assert.equal(seen.at(-1).url, `/api/volunteer-admin/${path}`);
      assert.equal(seen.at(-1).volunteerUserId, "42");
    }
    const dash = await (await fetch(`${base}/v1/volunteer/workspace/dashboard`,
      { headers: { cookie: sessionCookie } })).json();
    assert.equal(dash.counts.contentScheduled, 5);
    res = await fetch(`${base}/v1/volunteer/workspace/media`, {
      method: "POST", headers: csrf,
      body: JSON.stringify({ channel: "app", mime: "image/png",
        dataBase64: Buffer.alloc(100 * 1024, 1).toString("base64"),
        fileName: "obrazek.png", alt: "TAJNY-ALT-OBRAZKU" }),
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).url, "/api/volunteer-admin/media");
    assert.equal(seen.at(-1).body.channel, "app");
    res = await fetch(`${base}/v1/volunteer/workspace/content`, {
      method: "POST", headers: csrf,
      body: JSON.stringify({ kind: "article", channel: "app", title: "Dlouhý článek",
        body: "x".repeat(20000), category: "Novinky", tags: [], excerpt: "" }),
    });
    assert.equal(res.status, 200);
    // Mimo rozšířený whitelist dál 404.
    for (const [method, path] of [
      ["PATCH", "content/abc"], ["PATCH", "content"], ["PATCH", "tasks/7"],
      ["GET", "media/5"], ["DELETE", "media"], ["DELETE", "media/5"],
      ["POST", "content/9/revisions"], ["POST", "content/9/preview"],
      ["GET", "content/9/extra"], ["PUT", "media"],
    ]) {
      res = await fetch(`${base}/v1/volunteer/workspace/${path}`, {
        method, headers: csrf, body: method === "GET" ? undefined : "{}",
      });
      assert.equal(res.status, 404, `${method} ${path}`);
    }

    // Web-admin: PATCH/revize/náhled/média jen kanál web.
    res = await fetch(`${base}/v1/web-admin/workspace/content/9`, {
      method: "PATCH", headers: csrf,
      body: JSON.stringify({ title: "Stránka webu", body: "Text", category: "Stránky" }),
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).url, "/api/volunteer-admin/content/9");
    res = await fetch(`${base}/v1/web-admin/workspace/content/10`, {
      method: "PATCH", headers: csrf, body: JSON.stringify({ title: "App novinka" }),
    });
    assert.equal(res.status, 404);
    assert.equal(seen.at(-1).method, "GET"); // jen ověření kanálu
    for (const path of ["content/9/revisions", "content/9/preview"]) {
      res = await fetch(`${base}/v1/web-admin/workspace/${path}`, { headers: { cookie: sessionCookie } });
      assert.equal(res.status, 200, path);
      assert.equal(seen.at(-1).url, `/api/volunteer-admin/${path}`);
    }
    for (const path of ["content/10/revisions", "content/10/preview"]) {
      res = await fetch(`${base}/v1/web-admin/workspace/${path}`, { headers: { cookie: sessionCookie } });
      assert.equal(res.status, 404, path);
      assert.equal(seen.at(-1).url, "/api/volunteer-admin/content"); // akce nešla backendu
    }
    res = await fetch(`${base}/v1/web-admin/workspace/media`, { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 200);
    assert.deepEqual((await res.json()).media.map((m) => m.id), [5]); // jen web média
    const seenMediaBefore = seen.length;
    res = await fetch(`${base}/v1/web-admin/workspace/media`, {
      method: "POST", headers: csrf,
      body: JSON.stringify({ channel: "app", mime: "image/png", dataBase64: "AA==", alt: "App" }),
    });
    assert.equal(res.status, 403);
    assert.equal(seen.length, seenMediaBefore);
    res = await fetch(`${base}/v1/web-admin/workspace/media`, {
      method: "POST", headers: csrf,
      body: JSON.stringify({ mime: "image/png",
        dataBase64: Buffer.alloc(100 * 1024, 2).toString("base64"),
        fileName: "web.png", alt: "Web obrázek" }),
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).body.channel, "web");
    for (const [method, path] of [
      ["GET", "dashboard"], ["DELETE", "media"], ["GET", "media/5"],
      ["PATCH", "content/abc"], ["PATCH", "media"], ["POST", "content/9/revisions"],
    ]) {
      res = await fetch(`${base}/v1/web-admin/workspace/${path}`, {
        method, headers: csrf, body: method === "GET" ? undefined : "{}",
      });
      assert.equal(res.status, 404, `web-admin ${method} ${path}`);
    }

    // Editovatelnost webu přes web-admin proxy: seznam bloků
    // s fasetami/stránkováním, náhled celé stránky, koncept,
    // publikace, revert, revize a náhled bloku se skutečnými
    // klíči page:lang:selector:occurrence jako jeden
    // URL-encoded segment; dotaz se sanitizuje, klíč z dotazu
    // ani cizí parametry backendu neprojdou.
    const enc = encodeURIComponent;
    res = await fetch(
      `${base}/v1/web-admin/workspace/web-blocks?lang=cs&limit=1000&offset=2000&admin=1&key=evil`,
      { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 200);
    const wbList = await res.json();
    assert.deepEqual(wbList.blocks.map((b) => b.key),
      [WB_KEY_TITLE, WB_KEY_NAV, WB_KEY_IMG, WB_KEY_LEGAL, WB_KEY_TISK]);
    assert.equal(wbList.total, 4144);
    assert.equal(wbList.termsVersion, "2026-12-15");
    assert.equal(seen.at(-1).url,
      "/api/volunteer-admin/web-blocks?lang=cs&limit=1000&offset=2000");
    assert.equal(seen.at(-1).volunteerUserId, "42");
    assert.equal(seen.at(-1).token, SERVICE);
    // Náhled celé stránky podle jazyka a stránky.
    res = await fetch(
      `${base}/v1/web-admin/workspace/web-blocks/preview?lang=cs&page=index&extra=1`,
      { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 200);
    const wbPagePreview = await res.json();
    assert.equal(wbPagePreview.blocks.length, 3);
    assert.equal(wbPagePreview.blocks[0].effectiveValue, "Bezpečně se Samem — nově");
    assert.equal(seen.at(-1).url,
      "/api/volunteer-admin/web-blocks/preview?lang=cs&page=index");
    // Neplatný dotaz bloků: 400 bez přeposlání backendu.
    const seenQueryBefore = seen.length;
    for (const path of [
      "web-blocks?lang=de", "web-blocks?limit=1001", "web-blocks?limit=0",
      "web-blocks?offset=-1", "web-blocks?lang=cs&lang=sk",
      "web-blocks?kind=script", "web-blocks?page=../content",
      "web-blocks/preview?lang=cs", "web-blocks/preview?page=index",
      "web-blocks/preview?lang=cs&page=..%2Fcontent",
    ]) {
      res = await fetch(`${base}/v1/web-admin/workspace/${path}`,
        { headers: { cookie: sessionCookie } });
      assert.equal(res.status, 400, path);
    }
    assert.equal(seen.length, seenQueryBefore);
    // Koncept skutečného klíče (mezery, >, :nth-of-type)
    // projde zakódovaný právě jednou; dotaz u akce se zahodí.
    res = await fetch(`${base}/v1/web-admin/workspace/web-blocks/${enc(WB_KEY_TITLE)}?key=evil&admin=1`, {
      method: "PATCH", headers: csrf,
      body: JSON.stringify({ value: "TAJNY-TEXT-BLOKU" }),
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).method, "PATCH");
    assert.equal(seen.at(-1).url, `/api/volunteer-admin/web-blocks/${enc(WB_KEY_TITLE)}`);
    assert.equal(seen.at(-1).body.value, "TAJNY-TEXT-BLOKU");
    // Klíč stránky tisk/* obsahuje lomítko, po zakódování je
    // to pořád jeden segment.
    res = await fetch(`${base}/v1/web-admin/workspace/web-blocks/${enc(WB_KEY_TISK)}`, {
      method: "PATCH", headers: csrf,
      body: JSON.stringify({ value: "Tahák — nově" }),
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).url, `/api/volunteer-admin/web-blocks/${enc(WB_KEY_TISK)}`);
    // Dlouhý právní text konceptu projde větším limitem těla.
    res = await fetch(`${base}/v1/web-admin/workspace/web-blocks/${enc(WB_KEY_LEGAL)}`, {
      method: "PATCH", headers: csrf,
      body: JSON.stringify({ value: "x".repeat(20000),
        termsVersion: "2026-12-15", legalAck: true }),
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).body.termsVersion, "2026-12-15");
    assert.equal(seen.at(-1).body.legalAck, true);
    for (const [method, path, body] of [
      ["POST", `web-blocks/${enc(WB_KEY_TITLE)}/publish`, {}],
      ["POST", `web-blocks/${enc(WB_KEY_TITLE)}/revert`, { revisionId: 31 }],
      ["POST", `web-blocks/${enc(WB_KEY_LEGAL)}/publish`, { termsVersion: "2026-12-15", legalAck: true }],
      ["POST", `web-blocks/${enc(WB_KEY_LEGAL)}/revert`, { revisionId: 31, termsVersion: "2026-12-15", legalAck: true }],
    ]) {
      res = await fetch(`${base}/v1/web-admin/workspace/${path}`, {
        method, headers: csrf, body: JSON.stringify(body),
      });
      assert.equal(res.status, 200, `${method} ${path}`);
      assert.equal(seen.at(-1).url, `/api/volunteer-admin/${path}`);
      assert.equal(seen.at(-1).volunteerUserId, "42");
    }
    for (const path of [
      `web-blocks/${enc(WB_KEY_TITLE)}/revisions`,
      `web-blocks/${enc(WB_KEY_TITLE)}/preview`,
    ]) {
      res = await fetch(`${base}/v1/web-admin/workspace/${path}`, { headers: { cookie: sessionCookie } });
      assert.equal(res.status, 200, path);
      assert.equal(seen.at(-1).url, `/api/volunteer-admin/${path}`);
    }
    // Mutace bloku bez CSRF a bez session neprojde.
    res = await fetch(`${base}/v1/web-admin/workspace/web-blocks/${enc(WB_KEY_TITLE)}`, {
      method: "PATCH", headers: { cookie: sessionCookie, "content-type": "application/json" },
      body: JSON.stringify({ value: "Bez CSRF" }),
    });
    assert.equal(res.status, 403);
    res = await fetch(`${base}/v1/web-admin/workspace/web-blocks`);
    assert.equal(res.status, 401);
    res = await fetch(`${base}/v1/web-admin/workspace/web-blocks/preview?lang=cs&page=index`);
    assert.equal(res.status, 401);
    // Mimo whitelist web-blocks dál 404: číselné id, holé
    // akce bez klíče, další cesty i path traversal pokusy.
    for (const [method, path] of [
      ["GET", `web-blocks/${enc(WB_KEY_TITLE)}`],
      ["POST", "web-blocks"], ["DELETE", `web-blocks/${enc(WB_KEY_TITLE)}`],
      ["DELETE", "web-blocks"], ["PATCH", "web-blocks"],
      ["PATCH", "web-blocks/abc"], ["PATCH", "web-blocks/21"],
      ["PATCH", "web-blocks/draft"], ["POST", "web-blocks/publish"],
      ["POST", "web-blocks/revert"], ["GET", "web-blocks/revisions"],
      ["POST", `web-blocks/${enc(WB_KEY_TITLE)}/delete`],
      ["POST", `web-blocks/${enc(WB_KEY_TITLE)}/submit`],
      ["GET", `web-blocks/${enc(WB_KEY_TITLE)}/extra`],
      ["GET", "web-blocks/preview/extra"],
      ["POST", "web-blocks/preview/publish"],
      ["PUT", `web-blocks/${enc(WB_KEY_TITLE)}`],
      ["PATCH", "web-blocks/..%2F..%2Fcontent"],
      ["PATCH", "web-blocks/%2e%2e%2fcontent%3Acs%3Ah1%3A1"],
      ["PATCH", "web-blocks/%E0%A4%A"],
      ["GET", "web-blocks/..%2Fcontent/revisions"],
    ]) {
      res = await fetch(`${base}/v1/web-admin/workspace/${path}`, {
        method, headers: csrf, body: method === "GET" ? undefined : "{}",
      });
      assert.equal(res.status, 404, `web-admin ${method} ${path}`);
    }
    // V ploše aplikace web-blocks nejsou vůbec, ani náhled stránky.
    for (const [method, path] of [
      ["GET", "web-blocks"], ["GET", "web-blocks/preview?lang=cs&page=index"],
      ["PATCH", `web-blocks/${enc(WB_KEY_TITLE)}`],
      ["POST", `web-blocks/${enc(WB_KEY_TITLE)}/publish`],
      ["GET", `web-blocks/${enc(WB_KEY_TITLE)}/preview`],
    ]) {
      res = await fetch(`${base}/v1/volunteer/workspace/${path}`, {
        method, headers: csrf, body: method === "GET" ? undefined : "{}",
      });
      assert.equal(res.status, 404, `volunteer ${method} ${path}`);
    }

    // Puck editor přes web-admin proxy: přesně GET/PUT
    // web-layout a POST publish/revert + GET revisions,
    // vždy jen ověřený dotaz lang+page (cizí parametry se
    // zahodí), tělo konceptu jde backendu beze změny.
    res = await fetch(
      `${base}/v1/web-admin/workspace/web-layout?lang=cs&page=index&admin=1&key=evil`,
      { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 200);
    const layoutData = await res.json();
    assert.equal(layoutData.layout.legal, false);
    assert.equal(layoutData.layout.draft.items.length, 2);
    assert.equal(layoutData.layout.draft.items[1].component, "heading");
    assert.equal(layoutData.termsVersion, "2026-12-15");
    assert.equal(seen.at(-1).url, "/api/volunteer-admin/web-layout?lang=cs&page=index");
    assert.equal(seen.at(-1).volunteerUserId, "42");
    assert.equal(seen.at(-1).token, SERVICE);
    const layoutBody = {
      layout: { version: 1, items: [
        { type: "custom", id: "c-test2", component: "text",
          props: { text: "TAJNY-TEXT-LAYOUTU" } },
        { type: "block", key: WB_KEY_TITLE },
        { type: "custom", id: "c-test3", component: "spacer",
          props: { size: "m" } },
      ] },
    };
    res = await fetch(`${base}/v1/web-admin/workspace/web-layout?lang=cs&page=index`, {
      method: "PUT", headers: csrf, body: JSON.stringify(layoutBody),
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).method, "PUT");
    assert.equal(seen.at(-1).url, "/api/volunteer-admin/web-layout?lang=cs&page=index");
    assert.deepEqual(seen.at(-1).body, layoutBody);
    // Právní stránka: potvrzení a verze podmínek projdou.
    res = await fetch(`${base}/v1/web-admin/workspace/web-layout?lang=cs&page=podminky`, {
      method: "PUT", headers: csrf,
      body: JSON.stringify({ ...layoutBody, legalAck: true, termsVersion: "2026-12-15" }),
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).body.legalAck, true);
    assert.equal(seen.at(-1).body.termsVersion, "2026-12-15");
    for (const [method, path, body] of [
      ["POST", "web-layout/publish?lang=cs&page=index", {}],
      ["POST", "web-layout/publish?lang=cs&page=podminky",
        { legalAck: true, termsVersion: "2026-12-15" }],
      ["POST", "web-layout/revert?lang=sk&page=index", { revisionId: 41 }],
    ]) {
      res = await fetch(`${base}/v1/web-admin/workspace/${path}`, {
        method, headers: csrf, body: JSON.stringify(body),
      });
      assert.equal(res.status, 200, `${method} ${path}`);
      assert.equal(seen.at(-1).url, `/api/volunteer-admin/${path}`);
      assert.deepEqual(seen.at(-1).body, body);
    }
    res = await fetch(
      `${base}/v1/web-admin/workspace/web-layout/revisions?lang=cs&page=index&extra=1`,
      { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).revisions[0].id, 41);
    assert.equal(seen.at(-1).url,
      "/api/volunteer-admin/web-layout/revisions?lang=cs&page=index");
    // Neplatný dotaz layoutu: 400 bez přeposlání backendu
    // (chybějící/duplicitní lang či page, traversal stránka).
    const seenLayoutQueryBefore = seen.length;
    for (const [method, path] of [
      ["GET", "web-layout"], ["GET", "web-layout?lang=cs"],
      ["GET", "web-layout?page=index"], ["GET", "web-layout?lang=de&page=index"],
      ["GET", "web-layout?lang=cs&lang=sk&page=index"],
      ["GET", "web-layout?lang=cs&page=../content"],
      ["GET", "web-layout?lang=cs&page=..%2Fcontent"],
      ["GET", "web-layout/revisions?lang=cs"],
      ["PUT", "web-layout?page=index"],
      ["POST", "web-layout/publish?lang=cs"],
      ["POST", "web-layout/revert?page=index"],
    ]) {
      res = await fetch(`${base}/v1/web-admin/workspace/${path}`, {
        method, headers: csrf, body: method === "GET" ? undefined : "{}",
      });
      assert.equal(res.status, 400, `${method} ${path}`);
    }
    assert.equal(seen.length, seenLayoutQueryBefore);
    // Mimo whitelist layoutu dál 404: jiné metody, další
    // cesty, neznámé akce i path traversal pokusy.
    for (const [method, path] of [
      ["DELETE", "web-layout?lang=cs&page=index"],
      ["PATCH", "web-layout?lang=cs&page=index"],
      ["POST", "web-layout?lang=cs&page=index"],
      ["PUT", "web-layout/publish?lang=cs&page=index"],
      ["PUT", "web-layout/revisions?lang=cs&page=index"],
      ["GET", "web-layout/publish?lang=cs&page=index"],
      ["GET", "web-layout/revert?lang=cs&page=index"],
      ["POST", "web-layout/revisions?lang=cs&page=index"],
      ["GET", "web-layout/extra?lang=cs&page=index"],
      ["POST", "web-layout/delete?lang=cs&page=index"],
      ["GET", "web-layout/publish/extra?lang=cs&page=index"],
      ["GET", "web-layouts?lang=cs&page=index"],
      ["GET", "web-layout/..%2Fcontent?lang=cs&page=index"],
      ["PUT", "web-layout/%2e%2e%2fcontent?lang=cs&page=index"],
      ["GET", "web-layout%2Fpublish?lang=cs&page=index"],
      ["GET", "web-layout/%E0%A4%A?lang=cs&page=index"],
    ]) {
      res = await fetch(`${base}/v1/web-admin/workspace/${path}`, {
        method, headers: csrf, body: method === "GET" ? undefined : "{}",
      });
      assert.equal(res.status, 404, `web-admin ${method} ${path}`);
    }
    // Mutace layoutu bez CSRF a bez session neprojde.
    res = await fetch(`${base}/v1/web-admin/workspace/web-layout?lang=cs&page=index`, {
      method: "PUT", headers: { cookie: sessionCookie, "content-type": "application/json" },
      body: JSON.stringify(layoutBody),
    });
    assert.equal(res.status, 403);
    res = await fetch(`${base}/v1/web-admin/workspace/web-layout?lang=cs&page=index`);
    assert.equal(res.status, 401);
    // V ploše aplikace layout není vůbec.
    for (const [method, path] of [
      ["GET", "web-layout?lang=cs&page=index"],
      ["PUT", "web-layout?lang=cs&page=index"],
      ["POST", "web-layout/publish?lang=cs&page=index"],
      ["GET", "web-layout/revisions?lang=cs&page=index"],
    ]) {
      res = await fetch(`${base}/v1/volunteer/workspace/${path}`, {
        method, headers: csrf, body: method === "GET" ? undefined : "{}",
      });
      assert.equal(res.status, 404, `volunteer ${method} ${path}`);
    }

    // Audit bez hesla a bez obsahu zprávy.
    const auditRows = app.db.prepare("SELECT action, detail_json FROM audit").all();
    assert.ok(auditRows.some((r) => r.action === "volunteer_login_success"));
    assert.ok(auditRows.some((r) => r.action === "volunteer_workspace_action"));
    // Společný audit i pro administraci webu, bez textu stránky.
    assert.ok(auditRows.some((r) => r.action === "web_admin_action"));
    assert.ok(!JSON.stringify(auditRows).includes("TAJNY-TEXT-STRANKY"));
    assert.ok(!JSON.stringify(auditRows).includes("spravne-heslo"));
    assert.ok(!JSON.stringify(auditRows).includes("Ahoj"));
    // Ani text odpovědi ticketu / poznámky / revize v auditu není.
    assert.ok(!JSON.stringify(auditRows).includes("TAJNY-TEXT-ODPOVEDI"));
    assert.ok(!JSON.stringify(auditRows).includes("Interní poznámka bez osobních údajů"));
    assert.ok(!JSON.stringify(auditRows).includes("Neúplné školení"));
    // Ani text úpravy konceptu ani alt/base64 média v auditu není.
    assert.ok(!JSON.stringify(auditRows).includes("TAJNY-TEXT-UPRAVY"));
    assert.ok(!JSON.stringify(auditRows).includes("TAJNY-ALT-OBRAZKU"));
    // Ani hodnota bloku webu v auditu není, jen akce a cíl.
    assert.ok(!JSON.stringify(auditRows).includes("TAJNY-TEXT-BLOKU"));
    assert.ok(auditRows.some((r) => r.action === "web_admin_action" &&
      r.detail_json.includes(
        `web-blocks/${encodeURIComponent(WB_KEY_TITLE)}/publish`)));
    // Ani text vlastní komponenty layoutu v auditu není,
    // jen akce a cíl web-layout.
    assert.ok(!JSON.stringify(auditRows).includes("TAJNY-TEXT-LAYOUTU"));
    assert.ok(auditRows.some((r) => r.action === "web_admin_action" &&
      r.detail_json.includes("web-layout/publish")));

    // Odhlášení session zruší.
    res = await fetch(`${base}/v1/volunteer/logout`, {
      method: "POST",
      headers: { cookie: sessionCookie, "content-type": "application/json", "x-csrf-token": session.csrfToken },
      body: "{}",
    });
    assert.equal(res.status, 200);
    res = await fetch(`${base}/v1/volunteer/session`, { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 401);
  } finally {
    await app.close();
    backend.close();
  }
});

test("admin proxy: individuální oprávnění, oznámení a moderace jdou backendu", async () => {
  const { backend, seen, url } = await startBackend();
  const { app, base } = await start({ samBackendUrl: url, samVolunteerToken: SERVICE });
  try {
    const headers = { "x-control-admin-token": ADMIN, "content-type": "application/json" };
    let res = await fetch(`${base}/v1/admin/volunteers/roles/42/permissions`, {
      method: "POST", headers,
      body: JSON.stringify({ permission: "tickets.read", effect: "grant" }),
    });
    assert.equal(res.status, 200);
    assert.equal(seen.at(-1).url, "/api/volunteer-admin/roles/42/permissions");
    assert.equal(seen.at(-1).volunteerUserId, null);

    res = await fetch(`${base}/v1/admin/volunteers/comms/rooms/oznameni/messages`, {
      method: "POST", headers, body: JSON.stringify({ body: "Oznámení" }),
    });
    assert.equal(res.status, 200);
    res = await fetch(`${base}/v1/admin/volunteers/comms/reports`, { headers });
    assert.equal(res.status, 200);
    res = await fetch(`${base}/v1/admin/volunteers/comms/messages/7/hide`, {
      method: "POST", headers, body: "{}",
    });
    assert.equal(res.status, 200);
    // Stále žádný průchod na účty/hovory backendu.
    res = await fetch(`${base}/v1/admin/volunteers/users`, { headers });
    assert.equal(res.status, 404);
  } finally {
    await app.close();
    backend.close();
  }
});

test("bez propojení backendu přihlášení dobrovolníka řekne 503", async () => {
  const { app, base } = await start();
  try {
    const res = await fetch(`${base}/v1/volunteer/login`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "rev@example.cz", password: "x" }),
    });
    assert.equal(res.status, 503);
    const page = await fetch(`${base}/volunteer`);
    assert.equal(page.status, 200);
    assert.ok((await page.text()).includes("Přihlášení dobrovolníka"));
  } finally {
    await app.close();
  }
});

test("editor bloků: tvar podle shape, hodnota odkazu/obrázku/atributu se zachová", () => {
  const script = webBlocksScript("wa");
  const factory = new Function(
    "wa", "me", "has", "el", "cmsField", "cmsTextInput", "setMsg",
    "fmtDate", "ROLE_LABEL",
    script + ";return { wbShapeOf, wbValueParts, wbBuildValue," +
      " wbDisplayValue, wbLiveUrl, wbSafeUrl };",
  );
  const wb = factory(
    async () => ({ ok: true }), { role: "admin", permissions: [] },
    () => true, () => ({}), () => ({}), () => ({}), () => {}, () => "", {},
  );
  // Navigace: kind=nav, ale shape=link — text je hlavní
  // hodnota, href doplňková (ne naopak).
  const nav = { key: WB_KEY_NAV, kind: "nav", shape: "link",
    defaultValue: { text: "Stažení", href: "/stahnout.html" },
    publishedValue: { text: "Stažení", href: "/stahnout.html" }, draftValue: null };
  assert.equal(wb.wbShapeOf(nav, null), "link");
  let parts = wb.wbValueParts(nav, nav.publishedValue);
  assert.equal(parts.base, "link");
  assert.equal(parts.main, "Stažení");
  assert.equal(parts.extra, "/stahnout.html");
  assert.deepEqual(wb.wbBuildValue(nav, "Stáhnout aplikaci", "/stahnout.html", ""),
    { text: "Stáhnout aplikaci", href: "/stahnout.html" });
  // Tlačítko bez href: href se při prázdné adrese odstraní.
  assert.deepEqual(wb.wbBuildValue(nav, "Otevřít", "", ""), { text: "Otevřít" });
  // Právní blok: kind=legal, shape=text, hodnota řetězec.
  const legal = { key: WB_KEY_LEGAL, kind: "legal", shape: "text",
    defaultValue: "Podmínky…", publishedValue: "Podmínky…", draftValue: null };
  assert.equal(wb.wbBuildValue(legal, "Nové podmínky…", "", ""), "Nové podmínky…");
  // Obrázek s atributem: shape=attr, {src, alt, attr} —
  // src/alt i atribut se editují a nic se neztratí.
  const img = { key: WB_KEY_IMG, kind: "footer", shape: "attr",
    defaultValue: { src: "/sam.png", alt: "Sam", attr: { name: "title", value: "Starý titulek" } },
    publishedValue: { src: "/sam.png", alt: "Sam", attr: { name: "title", value: "Starý titulek" } },
    draftValue: null };
  parts = wb.wbValueParts(img, img.publishedValue);
  assert.equal(parts.base, "image");
  assert.equal(parts.attrName, "title");
  assert.equal(parts.attrValue, "Starý titulek");
  assert.deepEqual(
    wb.wbBuildValue(img, "/sam-novy.png", "Sam nově", "Nový titulek"),
    { src: "/sam-novy.png", alt: "Sam nově",
      attr: { name: "title", value: "Nový titulek" } });
  // Text s atributem jako řetězec i jako mapa.
  const textAttr = { key: "index:cs:input:1", kind: "text", shape: "attr",
    defaultValue: { text: "Hledat", attr: "Popisek" },
    publishedValue: { text: "Hledat", attr: "Popisek" }, draftValue: null };
  assert.deepEqual(wb.wbBuildValue(textAttr, "Najít", "", "Nový popisek"),
    { text: "Najít", attr: "Nový popisek" });
  const attrOnly = { key: "index:cs:input:2", kind: "text", shape: "attr",
    defaultValue: { attr: { placeholder: "Hledat…" } },
    publishedValue: { attr: { placeholder: "Hledat…" } }, draftValue: null };
  parts = wb.wbValueParts(attrOnly, attrOnly.publishedValue);
  assert.equal(parts.base, "attr");
  assert.equal(parts.main, "Hledat…");
  assert.deepEqual(wb.wbBuildValue(attrOnly, "Najít…", "", ""),
    { attr: { placeholder: "Najít…" } });
  // Skutečný backend tvar attr {attr, value} a ownText.
  const backendAttr = { key: "kontakt:cs:input[placeholder]:1", kind: "text", shape: "attr",
    defaultValue: { attr: "placeholder", value: "Váš e-mail" },
    publishedValue: { attr: "placeholder", value: "Váš e-mail" }, draftValue: null };
  parts = wb.wbValueParts(backendAttr, backendAttr.publishedValue);
  assert.equal(parts.base, "attr");
  assert.equal(parts.attrName, "placeholder");
  assert.equal(parts.main, "Váš e-mail");
  assert.deepEqual(wb.wbBuildValue(backendAttr, "E-mail rodiče", "", ""),
    { attr: "placeholder", value: "E-mail rodiče" });
  const own = { key: "index:sk:body > footer:1", kind: "footer", shape: "ownText",
    defaultValue: { text: "© 2026", scope: "own" },
    publishedValue: { text: "© 2026", scope: "own" }, draftValue: null };
  assert.equal(wb.wbShapeOf(own, null), "ownText");
  assert.deepEqual(wb.wbBuildValue(own, "© 2027", "", ""),
    { text: "© 2027", scope: "own" });
  // Bez shape se tvar odvodí z hodnoty, ne z kind.
  assert.equal(wb.wbShapeOf({ kind: "footer", defaultValue: { text: "A", href: "/a" } }, null), "link");
  assert.equal(wb.wbShapeOf({ kind: "nav", defaultValue: { src: "/a.png", alt: "" } }, null), "image");
  // Živá stránka jen z pevného originu a ověřené stránky.
  assert.equal(wb.wbLiveUrl("cs", "index"), "https://zachranar.tatovacesta.cz/");
  assert.equal(wb.wbLiveUrl("sk", "podminky"),
    "https://zachranar.tatovacesta.cz/sk/podminky.html");
  assert.equal(wb.wbLiveUrl("cs", "tisk/sam-tahak"),
    "https://zachranar.tatovacesta.cz/tisk/sam-tahak.html");
  assert.equal(wb.wbLiveUrl("cs", "../../etc"), "https://zachranar.tatovacesta.cz/");
  assert.equal(wb.wbSafeUrl("javascript:alert(1)", "link"), false);
  assert.equal(wb.wbSafeUrl("//evil.example/x", "link"), false);
  assert.equal(wb.wbSafeUrl("/stahnout.html", "link"), true);
  assert.equal(wb.wbSafeUrl("mailto:sam@tatovacesta.cz", "link"), true);
  assert.equal(wb.wbSafeUrl("mailto:sam@tatovacesta.cz", "image"), false);
});

test("Puck editor: normalizace layoutu, serializace a validace komponent", () => {
  const script = webBlocksScript("wa");
  // Paleta, HTML5 drag-and-drop i mobilní/klávesnicové
  // přesuny jsou ve skriptu; obsah se vkládá textContent.
  for (const text of [
    "Paleta komponent", "pk-palette-item", "dragstart", "dragover",
    "dropEffect", "pk-drop-before", "pk-drop-after", "pk-move",
    "ArrowUp", "beforeunload", "Neuložené změny layoutu",
    "web-layout", "textContent",
  ]) assert.ok(script.includes(text), text);
  assert.ok(!script.includes("innerHTML"));
  const factory = new Function(
    "wa", "me", "has", "el", "cmsField", "cmsTextInput", "setMsg",
    "fmtDate", "ROLE_LABEL",
    script + ";return { pkNormalizeItems, pkNormalizeProps, pkDefaultProps," +
      " pkSerialize, pkValidate, pkIsDirty, pkLegalPayload, pkLegalLocked," +
      " pkSetState: function (s) { pkState = s; } };",
  );
  const pk = factory(
    async () => ({ ok: true }), { role: "admin", permissions: [] },
    () => true, () => ({}), () => ({}), () => ({}), () => {}, () => "", {},
  );
  pk.pkSetState({ items: [], loaded: true, savedJson: "" });
  // Normalizace: duplicitní blok jednou, neznámá komponenta
  // pryč, vadné id se přegeneruje na c-…, props jen podle
  // kontraktu (level 2|3, size s|m|l, cizí klíče pryč).
  const items = pk.pkNormalizeItems([
    { type: "block", key: WB_KEY_TITLE },
    { type: "block", key: WB_KEY_TITLE },
    { type: "custom", id: "c-abc", component: "heading",
      props: { text: "Nadpis", level: 5, onclick: "evil" } },
    { type: "custom", id: "spatne id!", component: "spacer",
      props: { size: "xl" } },
    { type: "custom", id: "c-def", component: "script", props: {} },
    { type: "custom", id: "c-ghi", component: "button",
      props: { text: "Otevřít", href: "/stahnout.html" } },
    null, "junk", { type: "block" },
  ]);
  assert.equal(items.length, 4);
  assert.deepEqual(items[0], { type: "block", key: WB_KEY_TITLE });
  assert.deepEqual(items[1], { type: "custom", id: "c-abc",
    component: "heading", props: { text: "Nadpis", level: 2 } });
  assert.match(items[2].id, /^c-[A-Za-z0-9_-]+$/);
  assert.deepEqual(items[2].props, { size: "m" });
  assert.deepEqual(items[3].props, { text: "Otevřít", href: "/stahnout.html" });
  // Výchozí props každé komponenty z palety.
  assert.deepEqual(pk.pkDefaultProps("heading"), { text: "Nový nadpis", level: 2 });
  assert.deepEqual(pk.pkDefaultProps("divider"), {});
  assert.deepEqual(pk.pkDefaultProps("spacer"), { size: "m" });
  assert.deepEqual(pk.pkNormalizeProps("image", { src: "/a.png", alt: "A", x: 1 }),
    { src: "/a.png", alt: "A" });
  // Serializace přesně podle kontraktu backendu a dirty stav.
  pk.pkSetState({ items, loaded: true, savedJson: "" });
  const serialized = pk.pkSerialize();
  assert.equal(serialized.version, 1);
  assert.deepEqual(serialized.items[0], { type: "block", key: WB_KEY_TITLE });
  assert.equal(pk.pkIsDirty(), true);
  pk.pkSetState({ items, loaded: true,
    savedJson: JSON.stringify(serialized) });
  assert.equal(pk.pkIsDirty(), false);
  // Validace: prázdný text a nebezpečná adresa neprojdou.
  pk.pkSetState({ items: [
    { type: "custom", id: "c-1", component: "button",
      props: { text: "Klik", href: "javascript:alert(1)" } },
  ], loaded: true, savedJson: "" });
  assert.throws(() => pk.pkValidate(), /Adresa tlačítka/);
  pk.pkSetState({ items: [
    { type: "custom", id: "c-2", component: "image",
      props: { src: "", alt: "" } },
  ], loaded: true, savedJson: "" });
  assert.throws(() => pk.pkValidate(), /Obrázek musí mít adresu/);
  pk.pkSetState({ items: [
    { type: "custom", id: "c-3", component: "card",
      props: { title: "Karta", text: "Text" } },
    { type: "block", key: WB_KEY_TITLE },
  ], loaded: true, savedJson: "" });
  pk.pkValidate();
  // Právní stránka: bez potvrzení a verze podmínek se
  // layout neuloží/nepublikuje; ne-admin ji vůbec nevidí.
  pk.pkSetState({ items: [], loaded: true, savedJson: "",
    meta: { legal: true }, termsVersion: "2026-12-15",
    legalTerms: "", legalAck: false });
  assert.throws(() => pk.pkLegalPayload(), /potvrďte/);
  assert.equal(pk.pkLegalLocked(), false); // admin
  pk.pkSetState({ items: [], loaded: true, savedJson: "",
    meta: { legal: true }, termsVersion: "2026-12-15",
    legalTerms: "", legalAck: true });
  assert.deepEqual(pk.pkLegalPayload(),
    { termsVersion: "2026-12-15", legalAck: true });
  pk.pkSetState({ items: [], loaded: true, savedJson: "",
    meta: { legal: false }, termsVersion: "", legalTerms: "", legalAck: false });
  assert.deepEqual(pk.pkLegalPayload(), {});
  const editorPk = factory(
    async () => ({ ok: true }), { role: "editor", permissions: [] },
    () => true, () => ({}), () => ({}), () => ({}), () => {}, () => "", {},
  );
  editorPk.pkSetState({ items: [], loaded: true, savedJson: "",
    meta: { legal: true }, termsVersion: "", legalTerms: "", legalAck: false });
  assert.equal(editorPk.pkLegalLocked(), true);
});
