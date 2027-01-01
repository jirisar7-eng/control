// Administrace webu v Synthesis Controlu (Jiří 15. 12. 2026
// 17:42): oddělená plocha /web-admin jen pro webový obsah
// (články, novinky, ankety, stránky webu), propojená se
// Synthesis Control — společné účty, role, session
// dobrovolníka i audit s pracovní plochou; oddělená je jen
// plocha a oprávnění web vs. aplikace. Přístup má jen
// dobrovolník s web.content.write nebo web.content.publish
// (k tomu content.read/review); kdo má jen app oprávnění,
// web obsah tu nevidí ani neovlivní — proxy v1/web-admin/*
// pouští jen content cesty a vynucuje kanál web, backend
// oprávnění i zákaz vlastního schválení ověřuje při každé
// akci a akce audituje. Přepínače, licence, dětské profily,
// hovory, trezor ani správa aplikace tu nejsou. Sjednocená
// administrace (17:45): navigace ploch Control/Aplikace/Web
// podle oprávnění a sdílený editor src/cms.mjs (kategorie,
// štítky, perex, plánování, úprava konceptu, náhled, revize,
// knihovna médií) omezený výhradně na kanál web.
// Editovatelnost webu: sekce „Stránky a prvky webu" —
// vizuální editor bloků statických stránek CZ/SK: výběr
// jazyka a stránky, klikací náhled stránky složený z bloků
// (GET web-blocks/preview?lang&page), klik na prvek otevře
// editor (koncept → náhled → publikace, revize a návrat),
// seznam prvků a hledání ve všech stránkách jako záloha.
// Živá stránka z pevného originu zachranar.tatovacesta.cz
// je jen sandboxovaný iframe/odkaz pro vizuální kontrolu
// (CSP frame-src jen pro tento origin v src/server.mjs;
// klikání v cross-origin iframe se nečte). Proxy
// v1/web-admin/workspace/web-blocks* na backend
// /api/volunteer-admin/web-blocks*; právní bloky jen admin
// s varováním, verzí podmínek a potvrzením (src/cms.mjs
// webBlocksScript, jen tady, ne v ploše aplikace).
// Třetí režim „Puck editor (přetahování)" je vlastní
// drag-and-drop editor layoutu stránky (žádná cizí
// knihovna Puck): paleta komponent (nadpis, text,
// tlačítko, obrázek, karta, oddělovač, mezera), plátno
// s existujícími bloky i vlastními komponentami v pořadí
// layoutu, panel vlastností, náhled mobil/desktop,
// koncept → publikace layoutu a historie revizí přes
// proxy web-layout cesty; obsah existujících prvků se dál
// upravuje editorem prvku, právní stránku jen admin.
import { ADMIN_CSS, THEME_HEAD_SCRIPT, THEME_TOGGLE_SCRIPT } from "./admin.mjs";
import { cmsScript, webBlocksScript } from "./cms.mjs";

export const WEB_ADMIN_HTML = `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${THEME_HEAD_SCRIPT}
<title>Synthesis Control — administrace webu Bezpečně se Samem</title>
<style>${ADMIN_CSS}
  /* Vizuální editor prvků webu: klikací náhled stránky složený
     z bloků, editor vedle (desktop) / pod náhledem (mobil),
     velké dotykové cíle, světlý výchozí vzhled z ADMIN_CSS. */
  .wb-overview{border:1px solid var(--border);border-radius:12px;background:var(--surface2);padding:14px 16px;margin-bottom:14px}
  .wb-overview h3{margin-top:0}
  .wb-pages-box summary{min-height:52px;display:flex;align-items:center;padding:10px 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface);font-weight:700;cursor:pointer}
  .wb-pages-list{display:grid;gap:8px;margin-top:10px;max-height:420px;overflow:auto}
  .wb-page-row{display:flex;gap:8px;align-items:stretch}
  .wb-page-main{flex:1;min-width:0;text-align:left;min-height:52px;overflow-wrap:anywhere}
  .wb-page-main[aria-current="page"]{border-color:var(--accent);background:var(--accent-soft)}
  .wb-page-row>button,.wb-page-row>.surfacelink{min-height:52px}
  @media (max-width:560px){.wb-page-row{flex-wrap:wrap}.wb-page-main{flex:1 1 100%}.wb-page-row>button,.wb-page-row>.surfacelink{flex:1 1 42%;justify-content:center}}
  .wb-toolbar .field{margin-bottom:10px}
  .wb-pagepick{display:grid;grid-template-columns:minmax(170px,1fr) minmax(240px,2fr);gap:10px}
  .wb-filters-box{margin:4px 0 10px}
  .wb-filters-box summary{min-height:52px;display:flex;align-items:center;padding:10px 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface2);font-weight:700;cursor:pointer}
  .wb-filters-box .wb-filters{margin-top:10px}
  .wb-filters-box .row{margin-top:10px}
  .wb-toolbar select,.wb-filters select,.wb-filters input{width:100%}
  .wb-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
  .wb-mode-row{margin:4px 0 12px}
  .wb-mode-row .surfacelink{min-height:52px}
  .wb-layout{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(320px,1fr);gap:16px;align-items:start}
  .wb-editor{border:1px solid var(--border);border-radius:12px;background:var(--surface);padding:14px;position:sticky;top:12px;overflow-wrap:anywhere}
  .wb-editor h3{margin-top:0}
  .wb-page{border:1px solid var(--border);border-radius:14px;background:var(--surface);overflow:hidden}
  .wb-page-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;background:var(--surface2);border-bottom:1px solid var(--border);padding:10px 14px}
  .wb-page-url{font-family:ui-monospace,monospace;font-size:.82rem;color:var(--muted);overflow-wrap:anywhere}
  .wb-section{padding:10px 12px 4px}
  .wb-section-name{font-size:.78rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:6px 2px 8px}
  .wb-el{display:flex;flex-direction:column;gap:4px;width:100%;text-align:left;min-height:52px;padding:10px 12px;margin-bottom:8px;border:1px dashed var(--border);border-radius:12px;background:var(--surface);font-weight:500}
  .wb-el:hover{border-color:var(--accent)}
  .wb-el.wb-selected{border:2px solid var(--accent);background:var(--surface2);box-shadow:var(--shadow)}
  .wb-el-content{display:block;overflow-wrap:anywhere}
  .wb-el-text{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-wrap}
  .wb-el-link{color:var(--accent2);font-weight:700;text-decoration:underline}
  .wb-el-sub{display:block;color:var(--muted);font-size:.85rem;margin-top:2px;overflow-wrap:anywhere}
  .wb-el-img{max-width:100%;max-height:220px;border-radius:10px;display:block}
  .wb-el-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;color:var(--muted);font-size:.78rem;font-weight:600}
  .wb-h1 .wb-el-text,.wb-h1 .wb-el-link{font-size:1.55rem;line-height:1.2;font-weight:800}
  .wb-h2 .wb-el-text,.wb-h2 .wb-el-link{font-size:1.25rem;line-height:1.25;font-weight:800}
  .wb-h3 .wb-el-text,.wb-h3 .wb-el-link{font-size:1.08rem;font-weight:700}
  .wb-nav-el{background:var(--surface2)}
  .wb-meta-el{border-style:dotted;color:var(--muted);font-size:.9rem}
  .wb-legal{border-left:5px solid var(--warn)}
  .wb-live{margin:10px 0}
  .wb-live-frame{width:100%;height:520px;border:1px solid var(--border);border-radius:12px;background:#fff}
  /* Puck-style editor (vlastní drag-and-drop): akce nahoře,
     paleta komponent vlevo, plátno stránky uprostřed, panel
     vlastností vpravo; světlý výchozí vzhled z ADMIN_CSS,
     velké dotykové cíle, na mobilu jeden sloupec a panel
     vlastností přilepený dole. */
  .pk-actions{border:1px solid var(--border);border-radius:12px;background:var(--surface2);padding:12px 14px;margin-bottom:14px}
  .pk-actions .row{margin:0}
  .pk-actions button{min-height:52px}
  .pk-meta{margin:8px 0}
  .pk-action-row{margin-top:10px}
  .pk-dirty{font-size:.85rem;padding:6px 12px}
  .pk-grid{display:grid;grid-template-columns:220px minmax(0,1fr) 320px;gap:14px;align-items:start}
  .pk-palette{border:1px solid var(--border);border-radius:12px;background:var(--surface);padding:12px;position:sticky;top:12px}
  .pk-palette h3{margin:0 0 4px}
  .pk-palette-hint{font-size:.85rem;margin:0 0 10px}
  .pk-palette-item{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;min-height:56px;padding:10px 12px;margin-bottom:8px;text-align:left;background:var(--surface2)}
  .pk-palette-item:hover{border-color:var(--accent)}
  .pk-palette-item[draggable="true"]{cursor:grab}
  .pk-palette-name{font-weight:800}
  .pk-palette-desc{color:var(--muted);font-size:.82rem;font-weight:500}
  .pk-canvas-wrap{min-width:0}
  .pk-canvas-mobile{max-width:400px;margin:0 auto;width:100%}
  .pk-canvas-mobile .pk-page{border-radius:24px;box-shadow:var(--shadow)}
  .pk-canvas{padding:10px 12px 12px;display:flex;flex-direction:column;gap:8px;min-height:160px}
  .pk-item{border:1px dashed var(--border);border-radius:12px;background:var(--surface);padding:8px 10px 10px;min-height:56px;overflow-wrap:anywhere}
  .pk-item:hover{border-color:var(--accent)}
  .pk-item.pk-selected{border:2px solid var(--accent);background:var(--surface2);box-shadow:var(--shadow)}
  .pk-item.pk-dragging{opacity:.45}
  .pk-item.pk-drop-before{box-shadow:0 -4px 0 var(--accent)}
  .pk-item.pk-drop-after{box-shadow:0 4px 0 var(--accent)}
  .pk-item-head{display:flex;align-items:center;gap:8px;margin-bottom:6px}
  .pk-handle{font-size:1.25rem;color:var(--muted);cursor:grab;padding:10px 6px;touch-action:none;user-select:none}
  .pk-item-title{font-weight:700;flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
  .pk-move{flex:none;width:52px;min-height:52px;padding:8px;font-size:1.15rem}
  .pk-props{position:sticky;top:12px;max-height:calc(100vh - 24px);overflow:auto}
  .pk-props button{min-height:52px}
  .pk-props textarea{width:100%}
  .pk-custom .pk-c-heading{margin:4px 0}
  .pk-c-heading.pk-h2{font-size:1.35rem;line-height:1.25}
  .pk-c-heading.pk-h3{font-size:1.12rem;line-height:1.3}
  .pk-c-text{margin:4px 0;white-space:pre-wrap}
  .pk-c-button{display:inline-block;background:var(--accent);color:#fff;font-weight:700;border-radius:10px;padding:12px 22px;margin:4px 0}
  .pk-c-card{border:1px solid var(--border);border-radius:12px;background:var(--surface2);padding:12px 14px}
  .pk-c-divider{border:none;border-top:2px solid var(--border);margin:12px 0}
  .pk-c-spacer{display:grid;place-items:center;border:1px dotted var(--border);border-radius:10px;color:var(--muted);font-size:.82rem;font-weight:600;background:var(--surface2)}
  .pk-spacer-s{min-height:28px}
  .pk-spacer-m{min-height:56px}
  .pk-spacer-l{min-height:104px}
  .pk-missing{border:1px solid var(--border);border-radius:12px;background:var(--surface);padding:12px 14px;margin-top:14px}
  .pk-missing-row{justify-content:space-between;border-top:1px solid var(--border);padding:8px 0}
  .pk-missing-row button{min-height:52px}
  .pk-revision{overflow-wrap:anywhere}
  .pk-revision button{min-height:52px}
  @media (max-width:1100px){
    .pk-grid{grid-template-columns:200px minmax(0,1fr)}
    .pk-props{grid-column:1/-1;position:static;max-height:none}
  }
  @media (max-width:700px){
    .pk-grid{grid-template-columns:minmax(0,1fr)}
    .pk-palette{position:static;display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .pk-palette h3,.pk-palette-hint{grid-column:1/-1}
    .pk-palette-item{margin-bottom:0;min-height:60px}
    .pk-actions button{flex:1 1 44%;justify-content:center}
    .pk-action-row button{flex:1 1 100%}
    .pk-item{min-height:60px;padding:10px}
    .pk-props{position:sticky;bottom:0;top:auto;z-index:5;max-height:52vh;box-shadow:0 -6px 24px rgba(20,60,45,.18)}
  }
  @media (max-width:900px){
    .wb-layout{grid-template-columns:minmax(0,1fr)}
    .wb-editor{position:static}
    .wb-filters{grid-template-columns:1fr 1fr}
    .wb-el{min-height:56px;padding:12px}
    .wb-live-frame{height:420px}
  }
  @media (max-width:560px){
    .wb-pagepick{grid-template-columns:1fr}
    .wb-filters{grid-template-columns:1fr}
    .wb-mode-row>button,.wb-mode-row>.surfacelink{flex:1 1 100%;justify-content:center}
  }
</style>
</head>
<body>
<div class="wrap">
<header>
  <div class="logo" aria-hidden="true">S</div>
  <div>
    <h1>Administrace webu — Bezpečně se Samem</h1>
    <div class="muted">Oddělená plocha Controlu jen pro webový obsah; společný účet, role i audit s pracovní plochou dobrovolníka</div>
  </div>
  <button type="button" class="themebtn" aria-pressed="false">Tmavý vzhled</button>
</header>

<section class="panel" id="loginBox" aria-label="Přihlášení do administrace webu" hidden>
  <h2>Přihlášení dobrovolníka</h2>
  <p class="muted">Stejné přihlášení jako pracovní plocha dobrovolníka (účet Bezpečně se Samem, společná session). Přístup má jen dobrovolník s oprávněním pro webový obsah (web.content.write / web.content.publish); oprávnění jen pro aplikaci sem nestačí. Heslo ověřuje server Bezpečně se Samem, Control ho neukládá.</p>
  <form id="loginForm">
    <div class="field">
      <label for="email">E-mail účtu Bezpečně se Samem</label>
      <input id="email" type="email" autocomplete="username" required style="width:100%">
    </div>
    <div class="field">
      <label for="password">Heslo</label>
      <input id="password" type="password" autocomplete="current-password" required style="width:100%">
    </div>
    <button type="submit" class="primary" id="loginBtn">Přihlásit se do administrace webu</button>
  </form>
  <p id="loginMsg" role="status"></p>
  <p class="muted"><a href="volunteer">Pracovní plocha dobrovolníka</a> · <a href="admin">Přihlášení administrátora Controlu</a></p>
</section>

<div id="workspace" hidden>
  <section class="panel" aria-label="Účet dobrovolníka">
    <div class="row">
      <span>Přihlášen: <b id="accountEmail">…</b></span>
      <span class="role-badge" id="roleBadge" hidden></span>
      <button type="button" id="refresh">Obnovit</button>
      <button type="button" id="logout">Odhlásit se</button>
    </div>
    <nav class="subnav surfacenav" aria-label="Administrace: Control, aplikace a web" id="surfaceNav"></nav>
    <p class="muted" id="permSummary" style="margin:8px 0 0"></p>
    <p id="msg" role="status"></p>
  </section>

  <section class="panel" id="deniedBox" hidden>
    <h2>Bez oprávnění pro web</h2>
    <p class="warn">Váš účet nemá oprávnění pro webový obsah (web.content.write / web.content.publish), proto tu webový obsah nevidíte. Oprávnění jen pro aplikaci patří do pracovní plochy dobrovolníka.</p>
    <p class="muted"><a href="volunteer">Přejít na pracovní plochu dobrovolníka</a></p>
  </section>

  <section class="panel" id="contentBox" hidden>
    <h2>Obsah webu</h2>
    <p class="muted">Jeden editor jako v aplikaci, tady výhradně pro web: kategorie, štítky, perex, plánování publikace, úprava konceptu, náhled a historie revizí. Koncept odešlete ke schválení; publikuje editor s web.content.publish, autor si vlastní obsah sám neschválí. Každá akce se audituje ve společném auditu. Do obsahu nepište osobní údaje dětí ani rodičů; obsah aplikace tu není.</p>
    <div id="contentCreate"></div>
    <div id="contentList"></div>
    <h3>Knihovna médií webu</h3>
    <div id="mediaBox"></div>
  </section>

  <section class="panel" id="webBlocksBox" hidden>
    <h2>Stránky a prvky webu</h2>
    <p class="muted">Přehled webu a seznam stránek je nad editorem; tlačítko „SEO prvky stránky“ ukáže title, meta description, canonical a Open Graph vybrané stránky. Vizuální editor: vyberte jazyk a stránku, v klikacím náhledu stránky klikněte na prvek (nadpis, text, odkaz, obrázek, navigaci i patičku) a upravte ho v editoru. Změnu nejdřív uložíte jako koncept, zkontrolujete v náhledu a teprve publikací se projeví na webu; historii revizí lze vrátit. Živá stránka je k dispozici jen pro vizuální kontrolu, editace běží v náhledu z bloků. Třetí režim „Puck editor (přetahování)" mění pořadí prvků stránky a přidává vlastní komponenty (nadpis, text, tlačítko, obrázek, karta, oddělovač, mezera) z palety na plátno; layout se ukládá jako koncept a publikuje zvlášť, obsah existujících prvků se dál upravuje editorem prvku. Právní bloky i právní stránku (např. podmínky) smí zobrazit, upravovat a publikovat jen administrátor, vždy s verzí podmínek a výslovným potvrzením. Každá akce se audituje ve společném auditu; obsah aplikace tu není.</p>
    <div id="webBlocks"></div>
  </section>
</div>
</div>

<script>
"use strict";
var base = location.pathname.replace(/\\/web-admin\\/?$/, "/");

// Přihlášení nesmí viset donekonečna (1.21.1): po 10 s
// se požadavek zruší a formulář se znovu povolí.
function fetchSTimeoutem(url, opts) {
  var ctrl = ("AbortController" in window) ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
  var o = {}; for (var k in opts) o[k] = opts[k];
  if (ctrl) o.signal = ctrl.signal;
  return fetch(url, o).then(function (r) {
    if (timer) clearTimeout(timer); return r;
  }, function (e) {
    if (timer) clearTimeout(timer); throw e;
  });
}
function jeTimeout(e) { return e && (e.name === "AbortError" || e.name === "TimeoutError"); }
// Opakování přihlášení při přerušeném spojení (1.22.96,
// nález Jiřího 29. 12. 2026: ERR_CONNECTION_ABORTED a
// visící „Přihlašuji…“ při nasazení/restartu). Síťová
// chyba, timeout i 502/503/504 se automaticky zopakují
// až 2x s krátkou pauzou a českou průběžnou hláškou;
// 401/429 se neopakují. Po vyčerpání pokusů chyba
// propadne volajícímu, který znovu povolí tlačítko.
function prihlaseniSOpakovanim(url, opts, msgEl) {
  var pokus = 0;
  function jeden() {
    pokus++;
    return fetchSTimeoutem(url, opts).then(function (r) {
      if (r.status === 502 || r.status === 503 ||
          r.status === 504) {
        var e = new Error("spojeni_preruseno");
        e.sitovaChyba = true; throw e;
      }
      return r;
    }).catch(function (e) {
      if (pokus >= 3) throw e;
      if (msgEl) {
        msgEl.className = "";
        msgEl.textContent = "Spojení se přerušilo, " +
          "zkouším znovu… (pokus " + (pokus + 1) + " ze 3)";
      }
      return new Promise(function (res) {
        setTimeout(res, pokus * 800);
      }).then(jeden);
    });
  }
  return jeden();
}

var csrfToken = null;
var me = null;

function el(tag, text, cls) { var n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
function fmtDate(iso) { return iso ? new Date(String(iso).replace(" ", "T") + (String(iso).endsWith("Z") ? "" : "Z")).toLocaleString("cs-CZ") : "—"; }
function setMsg(text, cls) { var m = document.getElementById("msg"); m.textContent = text; m.className = cls || ""; }
function api(path, options) {
  options = options || {};
  options.headers = Object.assign({}, options.headers || {});
  if (options.method && options.method !== "GET" && csrfToken) options.headers["x-csrf-token"] = csrfToken;
  if (options.body) options.headers["content-type"] = "application/json";
  options.credentials = "same-origin";
  options.cache = "no-store";
  return fetch(base + path, options).then(function (r) {
    return r.json().catch(function () { return { ok: false, error: "bad_response" }; })
      .then(function (data) {
        if (!r.ok || !data.ok) {
          var e = new Error(data.message || data.error || ("HTTP " + r.status));
          e.status = r.status; e.data = data;
          throw e;
        }
        return data;
      });
  });
}
function has(perm) { return me && me.permissions.indexOf(perm) >= 0; }
function myId() { return me ? (me.userId != null ? me.userId : me.id) : null; }
function wa(path, options) { return api("v1/web-admin/workspace/" + path, options); }

var ROLE_LABEL = { volunteer: "Dobrovolník", reviewer: "Revizor obsahu", editor: "Editor", moderator: "Moderátor", admin: "Administrátor" };

${cmsScript("wa")}
${webBlocksScript("wa")}
// Sdílený editor omezený na kanál web; proxy i backend kanál
// a oprávnění web.* vynucují při každé akci.
var contentInited = false;
function loadContent() {
  if (contentInited) { cmsReloadList(); cmsLoadMedia(); wbReload(); return; }
  contentInited = true;
  cmsInitContent({
    createId: "contentCreate", listId: "contentList", mediaId: "mediaBox",
    visible: ["web"],
    writable: has("web.content.write") ? ["web"] : [],
    kinds: ["article", "news", "poll", "page"],
    fixedChannel: "web"
  });
  wbInitWebBlocks("webBlocks");
}

// Sjednocená navigace ploch Control/Aplikace/Web: odkaz jen
// s oprávněním pro danou plochu (Aplikace = app.content.*
// nebo content.review, Control = role admin).
function renderSurfaceNav() {
  var nav = document.getElementById("surfaceNav");
  nav.textContent = "";
  var links = [];
  if (me && me.role === "admin") links.push(["admin", "Synthesis Control"]);
  if (has("app" + ".content.write") || has("app" + ".content.publish") || has("content.review")) {
    links.push(["volunteer", "Aplikace"]);
  }
  links.push(["web-admin", "Web"]);
  links.forEach(function (pair) {
    var a = el("a", pair[1], "surfacelink");
    a.href = base + pair[0];
    if (pair[0] === "web-admin") a.setAttribute("aria-current", "page");
    nav.appendChild(a);
  });
}

function showWorkspace(data) {
  me = data;
  document.getElementById("loginBox").hidden = true;
  document.getElementById("workspace").hidden = false;
  document.getElementById("accountEmail").textContent = data.email || "";
  var badge = document.getElementById("roleBadge");
  if (data.badge) { badge.textContent = data.badge.labelCs; badge.hidden = false; }
  var webPerms = (data.permissions || []).filter(function (p) {
    return p.indexOf("web.") === 0 || p === "content.read" || p === "content.review";
  });
  document.getElementById("permSummary").textContent =
    "Vaše oprávnění pro web: " + (webPerms.length ? webPerms.join(" · ") : "žádná");
  contentInited = false;
  renderSurfaceNav();
  var allowed = has("web.content.write") || has("web.content.publish");
  document.getElementById("deniedBox").hidden = allowed;
  document.getElementById("contentBox").hidden = !allowed;
  document.getElementById("webBlocksBox").hidden = !allowed;
  if (allowed) loadContent();
}

function loadSession() {
  return api("v1/volunteer/session").then(function (data) {
    csrfToken = data.csrfToken || null;
    showWorkspace(data);
  }).catch(function () {
    document.getElementById("loginBox").hidden = false;
    document.getElementById("workspace").hidden = true;
  });
}

document.getElementById("loginForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var btn = document.getElementById("loginBtn");
  var msg = document.getElementById("loginMsg");
  btn.disabled = true; msg.textContent = "Přihlašuji…"; msg.className = "";
  prihlaseniSOpakovanim(base + "v1/volunteer/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify({
      email: document.getElementById("email").value,
      password: document.getElementById("password").value
    })
  }, msg).then(function (r) {
    return r.json().catch(function () { return { ok: false }; }).then(function (data) {
      btn.disabled = false;
      if (r.ok && data.ok) {
        document.getElementById("password").value = "";
        csrfToken = data.csrfToken || null;
        return loadSession();
      }
      msg.className = "err";
      msg.textContent = r.status === 429
        ? "Příliš mnoho pokusů o přihlášení. Zkuste to prosím později."
        : (data.message || data.error || "Přihlášení se nezdařilo.");
    });
  }).catch(function (e) {
    btn.disabled = false;
    msg.className = "err";
    msg.textContent = jeTimeout(e)
      ? "Přihlášení trvá příliš dlouho a bylo zrušeno. Zkuste to prosím znovu."
      : "Přihlášení se nezdařilo. Zkontrolujte připojení a zkuste to znovu.";
  });
});
document.getElementById("logout").addEventListener("click", function () {
  api("v1/volunteer/logout", { method: "POST", body: "{}" })
    .catch(function () {})
    .then(function () { location.assign(base + "web-admin"); });
});
document.getElementById("refresh").addEventListener("click", loadSession);
loadSession();
</script>
${THEME_TOGGLE_SCRIPT}
<p style="text-align:center;opacity:.45;font-size:12px;margin:26px 0 0">projekt/editor-webu</p></body>
</html>
`;
