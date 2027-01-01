// Pracovní plocha dobrovolníka v Synthesis Controlu
// (Jiří 14. 12. 2026): dobrovolníci dělají vše přes Control —
// přehled, podněty, tickety a interní komunikaci, vždy jen
// podle svých oprávnění (role + individuální nastavení).
// Rozšíření 15. 12. 2026, aby každá role mohla vykonávat
// svůj úkol: Moje úkoly (tasks.*), Moje školení (profile.read),
// revizní poznámky k podnětům (feedback.review), přiřazení /
// interní poznámka / odpověď e-mailem u ticketů (tickets.*)
// a Správa jen pro agreements.decide / roles.manage /
// audit.read (čekající e-smlouvy, role, audit). Obsah
// (Jiří 15. 12. 2026 17:41): články/novinky/ankety zvlášť
// pro web a aplikaci — content.read seznam, content.review
// revize, web/app.content.write koncepty (moderator+),
// web/app.content.publish publikace (editor+, autor si sám
// neschválí; vynucuje backend). Přepínače,
// licence, účty, statistiky ani nastavení tu nejsou a
// dobrovolník se k nim nedostane (jiná session, jiné API,
// backend práva ověřuje při každé akci). Striktní nejmenší
// přístup: záložky, data i akce jen podle role a
// individuálních oprávnění, nic navíc. Žádná role nemá
// dětské profily, hovory ani trezor a žádný kontakt s dítětem.
//
// Hromadné operace (16. 12. 2026): výběr více ticketů/
// podnětů, hromadný stav/přiřazení/rozhodnutí jen podle
// oprávnění jednotlivé akce, atomická dávka s potvrzením,
// žádné hromadné mazání ani hromadná odpověď.
//
// Šablony odpovědí podpory (16. 12. 2026): u ticketu si
// řešitel s tickets.reply vloží aktivní šablonu CZ/SK do
// odpovědi a text před odesláním upraví; zakládat,
// upravovat a archivovat smí jen vyšší role
// tickets.templates.manage. Šablona nic sama neposílá,
// odpověď dál jde jen dospělému odesílateli přes systém.
//
// Hranice komunikace: oznámení/vlákna/chat jsou jen interní
// komunikace dobrovolníků mezi sebou. Komunikace s uživateli
// (rodiči) běží výhradně přes ticket systém. Žádné soukromé
// zprávy a žádné přílohy (moderovatelnost, safeguarding).
import { ADMIN_CSS, THEME_HEAD_SCRIPT, THEME_TOGGLE_SCRIPT } from "./admin.mjs";
import { cmsScript } from "./cms.mjs";

export const VOLUNTEER_HTML = `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${THEME_HEAD_SCRIPT}
<title>Synthesis Control — dobrovolník Bezpečně se Samem</title>
<style>${ADMIN_CSS}</style>
</head>
<body>
<div class="wrap">
<header>
  <div class="logo" aria-hidden="true">S</div>
  <div>
    <h1>Dobrovolník — Bezpečně se Samem</h1>
    <div class="muted">Pracovní plocha dobrovolníka v Controlu podle vašich oprávnění</div>
  </div>
  <button type="button" class="themebtn" aria-pressed="false">Tmavý vzhled</button>
</header>

<section class="panel" id="loginBox" aria-label="Přihlášení dobrovolníka" hidden>
  <h2>Přihlášení dobrovolníka</h2>
  <p class="muted">Přihlaste se e-mailem a heslem svého účtu Bezpečně se Samem. Přístup má jen schválený dobrovolník s přidělenou rolí a platným školením podle role. Heslo ověřuje server Bezpečně se Samem, Control ho neukládá.</p>
  <form id="loginForm">
    <div class="field">
      <label for="email">E-mail účtu Bezpečně se Samem</label>
      <input id="email" type="email" autocomplete="username" required style="width:100%">
    </div>
    <div class="field">
      <label for="password">Heslo</label>
      <input id="password" type="password" autocomplete="current-password" required style="width:100%">
    </div>
    <button type="submit" class="primary" id="loginBtn">Přihlásit se jako dobrovolník</button>
  </form>
  <p id="loginMsg" role="status"></p>
  <p class="muted">Administrace: <a href="web-admin">Web</a> · <a href="admin">Synthesis Control (administrátor)</a></p>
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

  <nav class="subnav" aria-label="Pracovní plocha dobrovolníka" id="tabs"></nav>

  <section class="panel" data-tab="prehled" hidden>
    <h2>Přehled</h2>
    <div class="cards" id="dashCards"></div>
    <div id="roleFunctions"></div>
    <p class="muted">Jen počty, žádná osobní ani dětská data. Žádná role neopravňuje ke kontaktu s dítětem; soukromý kontakt s dítětem je zakázaný.</p>
  </section>

  <section class="panel" data-tab="ukoly" hidden>
    <h2>Moje úkoly</h2>
    <p class="muted">Vaše přiřazené úkoly a volné úkoly pro vaši roli. Volný úkol si převezmete tlačítkem Převzít; hotový označte Dokončit. Do úkolů nepište osobní údaje dětí ani rodičů.</p>
    <div id="taskCreate"></div>
    <div id="taskList"></div>
  </section>

  <section class="panel" data-tab="podnety" hidden>
    <h2>Podněty rodičů</h2>
    <p class="muted">Text podnětu bez kontaktu. Kontakt se dobrovolníkům nikdy nezobrazuje.</p>
    <div id="feedbackList"></div>
  </section>

  <section class="panel" data-tab="tickety" hidden>
    <h2>Tickety uživatelů</h2>
    <p class="muted"><b>Komunikace s uživateli (rodiči) běží výhradně přes tickety.</b> Žádný soukromý kontakt mimo ticket systém; čtení ticketů se audituje a osobní údaje se používají jen k vyřízení ticketu.</p>
    <div id="templateManager" hidden></div>
    <div id="ticketList"></div>
  </section>

  <section class="panel" data-tab="komunikace" hidden>
    <h2>Interní komunikace dobrovolníků</h2>
    <p class="muted"><b>Jen mezi dobrovolníky.</b> Uživatelé sem nemají přístup a komunikace s nimi běží přes tickety. Nevkládejte osobní údaje dětí ani rodičů (e-maily a telefony systém odmítne), žádné přílohy ani soukromé zprávy nejsou. Zprávy se mažou po 12 měsících; nevhodnou zprávu nahlaste moderátorovi.</p>
    <nav class="subnav" aria-label="Interní komunikace" id="commsTabs">
      <button type="button" data-comms="oznameni">Oznámení</button>
      <button type="button" data-comms="vlakna">Vlákna podle oblastí</button>
      <button type="button" data-comms="chat">Chat místnosti</button>
      <button type="button" data-comms="moderace" id="commsModerationTab" hidden>Hlášení k moderaci</button>
    </nav>
    <div id="commsBody"></div>
  </section>

  <section class="panel" data-tab="obsah" hidden>
    <h2>Obsah pro web a aplikaci</h2>
    <p class="muted">Jeden editor pro web i aplikaci podle vašich oprávnění: kategorie, štítky, perex, plánování publikace, úprava konceptu, náhled a historie revizí. Koncept odešlete ke schválení; publikuje editor, autor si vlastní obsah sám neschválí. Do obsahu nepište osobní údaje dětí ani rodičů.</p>
    <div id="contentCreate"></div>
    <div id="contentList"></div>
  </section>

  <section class="panel" data-tab="media" hidden>
    <h2>Knihovna médií</h2>
    <div id="mediaBox"></div>
  </section>

  <section class="panel" data-tab="skoleni" hidden>
    <h2>Moje školení a e-smlouva</h2>
    <p class="muted">Jen váš vlastní stav: role, e-smlouva, školení a jejich expirace. Po vypršení školení se související oprávnění pozastaví, dokud školení neobnovíte. Žádná role neopravňuje ke kontaktu s dítětem.</p>
    <div id="myStatus"></div>
  </section>

  <section class="panel" data-tab="konektor" hidden>
    <h2>Můj Muse konektor</h2>
    <p class="muted">Vlastní token pro vašeho Muse, jen pro projekt Bezpečně se Samem a jen v průniku schválených scopes a vaší role. Hodnotu tokenu vidíte právě jednou a jen vy; administrátor ji nikdy nevidí. Hlavní vstup pro vás i vašeho Muse je veřejná stránka <a href="https://control.tatovacesta.cz/muse">control.tatovacesta.cz/muse</a> s kopírovatelným příkazem, manifestem a onboarding archivem.</p>
    <p id="connectorState" role="status" style="font-weight:600">Načítám stav konektoru…</p>
    <div id="connectorStatus"></div>
    <h3>Jak připojit</h3>
    <ol>
      <li>Neomezený administrátor musí váš onboarding schválit (maximální scopes, expirace, platnost schválení). Bez schválení token nevznikne.</li>
      <li>Stáhněte onboarding archiv ze stránky /muse a ověřte jeho SHA-256 dřív, než helper spustíte.</li>
      <li>Tady si token vygenerujte (případně scopes zužte) a hodnotu vložte jen na zabezpečené připojovací stránce svého Muse. Nikdy do chatu, e-mailu ani souboru.</li>
      <li>Po připojení nechte Muse ověřit whoami a řekněte si roli a scopes; musí sedět se schválením.</li>
    </ol>
    <div class="field">
      <label for="connectorExpiry">Expirace tokenu (dní)</label>
      <input id="connectorExpiry" type="number" min="1" max="365" value="90" style="width:100%">
    </div>
    <fieldset style="border:none;margin:12px 0;padding:0">
      <legend style="font-weight:600">Scopes tokenu (lze zúžit)</legend>
      <div id="connectorScopes"></div>
      <p class="muted">Scopes schránky (messages:*) jdou vydat jen se zapnutým opt-inem níže. licences:read a admin:write dobrovolník nikdy nedostane.</p>
    </fieldset>
    <div class="row">
      <button type="button" class="primary" id="connectorIssue">Vygenerovat můj token</button>
      <button type="button" id="connectorRotate">Rotovat token (starý okamžitě zneplatní)</button>
      <button type="button" class="danger" id="connectorRevoke">Zneplatnit můj token</button>
    </div>
    <div id="connectorOnce" hidden></div>
    <h3>Schránka zpráv (opt-in)</h3>
    <p class="muted" id="connectorOptInState">Stav opt-inu se načítá…</p>
    <div class="row">
      <button type="button" id="connectorOptInOn">Zapnout opt-in schránky</button>
      <button type="button" id="connectorOptInOff">Vypnout opt-in schránky</button>
    </div>
  </section>

  <section class="panel" data-tab="napoveda" hidden>
    <h2>Nápověda pro kolektiv</h2>
    <p class="muted">Nápověda ke Controlu, konektoru a kapitolám pro každou roli je veřejná v rámci kolektivu: vidí ji všichni přihlášení členové bez ohledu na roli. Provozní data, tokeny, audit konkrétních lidí a zprávy dál podléhají RBAC.</p>
    <div class="field">
      <label for="helpSearch">Hledat v nápovědě</label>
      <input id="helpSearch" type="search" autocomplete="off" placeholder="konektor, role, schránka, politika…" style="width:100%">
    </div>
    <div id="helpTopics"></div>
  </section>

  <section class="panel" data-tab="sprava" hidden>
    <h2>Správa dobrovolníků</h2>
    <p class="muted">Jen podle vašich oprávnění: schvalování e-smluv, správa rolí a audit. Každá akce se audituje. Přepínače, licence, dětské profily, hovory ani trezor tu nejsou.</p>
    <div id="adminPending" hidden>
      <h3>Čekající e-smlouvy</h3>
      <div id="pendingList"></div>
    </div>
    <div id="adminRoles" hidden>
      <h3>Role dobrovolníků</h3>
      <div id="rolesList"></div>
    </div>
    <div id="adminAudit" hidden>
      <h3>Audit administrace dobrovolníků</h3>
      <ul class="audit" id="auditList"></ul>
    </div>
  </section>
</div>
</div>

<script>
"use strict";
var base = location.pathname.replace(/\\/volunteer\\/?$/, "/");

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
var rooms = [];
var currentTab = "prehled";
var commsView = "oznameni";
var openThread = null;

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
          var e = new Error(data.error || ("HTTP " + r.status));
          e.status = r.status; e.data = data;
          throw e;
        }
        return data;
      });
  });
}
function has(perm) { return me && me.permissions.indexOf(perm) >= 0; }
function ws(path, options) { return api("v1/volunteer/workspace/" + path, options); }
function myId() { return me ? (me.userId != null ? me.userId : me.id) : null; }
// Textové pole + tlačítko pro poznámky/odpovědi/revize.
function textAction(label, placeholder, maxLength, onSend) {
  var wrap = el("div");
  var area = document.createElement("textarea");
  area.rows = 3; area.maxLength = maxLength; area.placeholder = placeholder;
  area.setAttribute("aria-label", placeholder);
  var row = el("div", null, "row");
  var send = el("button", label, "primary"); send.type = "button";
  send.addEventListener("click", function () {
    if (!area.value.trim()) { setMsg("Nejdřív napište text.", "err"); return; }
    send.disabled = true;
    onSend(area.value.trim()).then(function () { area.value = ""; })
      .catch(function (e) { setMsg("Chyba: " + e.message, "err"); })
      .then(function () { send.disabled = false; });
  });
  row.appendChild(send);
  wrap.appendChild(area); wrap.appendChild(row);
  return wrap;
}

function showTab(name) {
  currentTab = name;
  document.querySelectorAll("[data-tab]").forEach(function (sec) { sec.hidden = sec.dataset.tab !== name; });
  document.querySelectorAll("#tabs button").forEach(function (b) {
    if (b.dataset.tabBtn === name) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  if (name === "prehled") loadDashboard();
  if (name === "ukoly") loadTasks();
  if (name === "podnety") loadFeedback();
  if (name === "tickety") loadTickets();
  if (name === "komunikace") loadComms();
  if (name === "obsah") loadContent();
  if (name === "media") loadContent();
  if (name === "skoleni") loadMyStatus();
  if (name === "sprava") loadAdmin();
  if (name === "konektor") loadConnector();
  if (name === "napoveda") loadHelp();
}

function renderTabs() {
  var tabs = document.getElementById("tabs");
  tabs.textContent = "";
  var defs = [];
  if (has("dashboard.read")) defs.push(["prehled", "Přehled"]);
  if (has("tasks.read")) defs.push(["ukoly", "Moje úkoly"]);
  if (has("feedback.read")) defs.push(["podnety", "Podněty"]);
  if (has("tickets.read")) defs.push(["tickety", "Tickety uživatelů"]);
  if (has("comms.read")) defs.push(["komunikace", "Interní komunikace"]);
  if (has("content.read") || has("content.review") ||
      has("web.content.write") || has("app.content.write") ||
      has("web.content.publish") || has("app.content.publish")) {
    defs.push(["obsah", "Obsah"]);
    if (has("web.content.write") || has("app.content.write") ||
        has("web.content.publish") || has("app.content.publish")) {
      defs.push(["media", "Média"]);
    }
  }
  if (has("profile.read")) defs.push(["skoleni", "Moje školení"]);
  if (has("agreements.decide") || has("roles.manage") || has("audit.read")) {
    defs.push(["sprava", "Správa"]);
  }
  defs.push(["konektor", "Můj Muse konektor"]);
  defs.push(["napoveda", "Nápověda"]);
  if (!defs.length) defs.push(["prehled", "Přehled"]);
  defs.forEach(function (d) {
    var b = el("button", d[1]); b.type = "button"; b.dataset.tabBtn = d[0];
    b.addEventListener("click", function () { showTab(d[0]); });
    tabs.appendChild(b);
  });
  document.getElementById("commsModerationTab").hidden = !has("comms.moderate");
  showTab(defs[0][0]);
}


var helpTopicsCache = null;
function renderHelpTopics() {
  var box = document.getElementById("helpTopics");
  if (!box || !helpTopicsCache) return;
  var q = (document.getElementById("helpSearch").value || "")
    .toLowerCase().trim();
  box.textContent = "";
  helpTopicsCache.filter(function (t) {
    return !q || (t.title + " " + t.summary + " " +
      (t.keywords || "")).toLowerCase().indexOf(q) >= 0;
  }).forEach(function (t) {
    var card = el("div", null, "item-card");
    card.appendChild(el("b", t.title));
    card.appendChild(el("div", t.summary, "muted"));
    (t.sections || []).forEach(function (sec) {
      card.appendChild(el("h3", sec.h));
      var ul = document.createElement("ul");
      (sec.items || []).forEach(function (item) {
        ul.appendChild(el("li", item));
      });
      card.appendChild(ul);
    });
    box.appendChild(card);
  });
  if (!box.children.length) {
    box.appendChild(el("p", "Nic se nenašlo. Zkuste jiné slovo.", "muted"));
  }
}
function loadHelp() {
  if (helpTopicsCache) { renderHelpTopics(); return; }
  api("v1/volunteer/help").then(function (data) {
    helpTopicsCache = data.topics || [];
    renderHelpTopics();
  }).catch(function (e) { setMsg("Nápovědu se nepodařilo načíst: " + e.message, "err"); });
}
document.getElementById("helpSearch").addEventListener("input", renderHelpTopics);

var connectorData = null;
function connectorError(e) {
  return (e.data && e.data.message) || e.message;
}
function renderConnector() {
  var state = document.getElementById("connectorState");
  var box = document.getElementById("connectorStatus");
  if (!connectorData) return;
  var d = connectorData;
  box.textContent = "";
  var a = d.approval;
  var t = d.agentToken;
  state.className = "";
  state.textContent = !a
    ? "Onboarding zatím není schválený. Požádejte neomezeného administrátora o schválení; bez něj token vydat nejde."
    : a.status !== "active"
      ? "Schválení onboardingu je " +
        (a.status === "revoked" ? "zneplatněné" : "prošlé") +
        ". Požádejte administrátora o nové schválení."
      : "Schválení je aktivní do " + fmtDate(a.expiresAt) + ".";
  var card = el("div", null, "item-card");
  card.appendChild(el("b", "Role: " + (d.role || "—") +
    " · projekt: Bezpečně se Samem"));
  if (a) {
    card.appendChild(el("div",
      "Schválené maximum scopes: " + a.maxScopes.join(", ") +
      " · max. expirace tokenu " + a.maxTokenDays + " dní" +
      " · schválení do " + fmtDate(a.expiresAt) +
      " (" + a.status + ")", "muted"));
    card.appendChild(el("div",
      "Efektivní maximum podle vaší aktuální role: " +
      (d.effectiveMaxScopes.length
        ? d.effectiveMaxScopes.join(", ") : "žádné"), "muted"));
  }
  card.appendChild(el("div", t
    ? "Můj token: " + t.prefix + "… · " + t.status +
      " · scopes " + t.scopes.join(", ") +
      " · expirace " + fmtDate(t.expiresAt) +
      " · poslední použití " + fmtDate(t.lastUsedAt)
    : "Můj token: zatím žádný.", "muted"));
  box.appendChild(card);
  var scopesBox = document.getElementById("connectorScopes");
  scopesBox.textContent = "";
  (d.effectiveMaxScopes || []).forEach(function (scope) {
    var label = el("label", null, "scopechip");
    var input = document.createElement("input");
    input.type = "checkbox"; input.value = scope;
    input.checked = !(scope.indexOf("messages:") === 0 &&
      !d.messageOptIn);
    label.appendChild(input);
    label.appendChild(document.createTextNode(" " + scope));
    scopesBox.appendChild(label);
  });
  if (a) {
    document.getElementById("connectorExpiry").max = a.maxTokenDays;
    document.getElementById("connectorExpiry").value =
      Math.min(90, a.maxTokenDays);
  }
  var active = t && t.status === "active";
  document.getElementById("connectorIssue").hidden = Boolean(active);
  document.getElementById("connectorRotate").hidden = !active;
  document.getElementById("connectorRevoke").hidden = !active;
  document.getElementById("connectorOptInState").textContent =
    d.messageOptIn
      ? "Opt-in schránky je zapnutý: zprávy pro vašeho Muse smí chodit přes Control."
      : "Opt-in schránky je vypnutý: schránka zpráv pro vás nefunguje a scopes schránky token nedostane.";
  document.getElementById("connectorOptInOn").hidden = d.messageOptIn;
  document.getElementById("connectorOptInOff").hidden = !d.messageOptIn;
}
function loadConnector() {
  api("v1/volunteer/connector").then(function (data) {
    connectorData = data;
    if (data.csrfToken) csrfToken = data.csrfToken;
    renderConnector();
  }).catch(function (e) {
    var state = document.getElementById("connectorState");
    state.textContent = "Stav konektoru se nepodařilo načíst: " +
      connectorError(e);
    state.className = "err";
  });
}
function showConnectorTokenOnce(value, warning) {
  var box = document.getElementById("connectorOnce");
  box.hidden = false; box.textContent = "";
  box.appendChild(el("p", warning ||
    "Token se ukazuje právě jednou a jen vám.", "warn"));
  var input = document.createElement("input");
  input.type = "text"; input.readOnly = true; input.value = value;
  input.setAttribute("aria-label",
    "Váš nový token, ukazuje se právě jednou");
  input.style.width = "100%";
  input.autocomplete = "off"; input.spellcheck = false;
  box.appendChild(input);
  var hide = el("button", "Skrýt a vymazat hodnotu", "danger");
  hide.type = "button";
  hide.addEventListener("click", function () {
    input.value = ""; box.textContent = ""; box.hidden = true;
  });
  box.appendChild(hide);
  input.focus(); input.select();
}
function connectorScopesSelected() {
  return Array.prototype.map.call(
    document.querySelectorAll("#connectorScopes input:checked"),
    function (x) { return x.value; });
}
function connectorIssueOrRotate(rotate) {
  var state = document.getElementById("connectorState");
  var scopes = connectorScopesSelected();
  if (!scopes.length) {
    state.textContent = "Vyberte aspoň jeden scope.";
    state.className = "err"; return;
  }
  var question = rotate
    ? "Rotovat token? Starý se okamžitě zneplatní a novou hodnotu budete muset vložit na zabezpečené stránce Muse."
    : "Vygenerovat váš token? Hodnota se ukáže právě jednou a jen vám.";
  if (!window.confirm(question)) return;
  api("v1/volunteer/connector/token" + (rotate ? "/rotate" : ""), {
    method: "POST",
    body: JSON.stringify({
      scopes: scopes,
      expiresDays: Number(
        document.getElementById("connectorExpiry").value) || 90
    })
  }).then(function (res) {
    showConnectorTokenOnce(res.agentTokenValue, res.warning);
    loadConnector();
  }).catch(function (e) {
    state.textContent = "Token se nepodařilo " +
      (rotate ? "rotovat" : "vygenerovat") + ": " + connectorError(e);
    state.className = "err";
  });
}
document.getElementById("connectorIssue").addEventListener("click",
  function () { connectorIssueOrRotate(false); });
document.getElementById("connectorRotate").addEventListener("click",
  function () { connectorIssueOrRotate(true); });
document.getElementById("connectorRevoke").addEventListener("click",
  function () {
    if (!window.confirm("Zneplatnit váš token? Konektor s ním okamžitě přestane fungovat.")) return;
    api("v1/volunteer/connector/token/revoke", {
      method: "POST", body: JSON.stringify({ confirm: true })
    }).then(function () { loadConnector(); })
      .catch(function (e) {
        var state = document.getElementById("connectorState");
        state.textContent = "Token se nepodařilo zneplatnit: " +
          connectorError(e);
        state.className = "err";
      });
  });
function connectorOptIn(value) {
  if (!window.confirm(value
    ? "Zapnout opt-in schránky? Zprávy pro vašeho Muse pak smí chodit přes Control."
    : "Vypnout opt-in schránky? Schránka pro vás přestane fungovat.")) return;
  api("v1/volunteer/connector/opt-in", {
    method: "POST",
    body: JSON.stringify({ optedIn: value, confirm: true })
  }).then(function () { loadConnector(); })
    .catch(function (e) {
      var state = document.getElementById("connectorState");
      state.textContent = "Opt-in se nepodařilo uložit: " +
        connectorError(e);
      state.className = "err";
    });
}
document.getElementById("connectorOptInOn").addEventListener("click",
  function () { connectorOptIn(true); });
document.getElementById("connectorOptInOff").addEventListener("click",
  function () { connectorOptIn(false); });

function loadDashboard() {
  var rf = document.getElementById("roleFunctions");
  if (rf && me) {
    rf.textContent = "";
    rf.appendChild(el("h3", "Funkce vaší role"));
    rf.appendChild(el("p", "Pracovní plochy výše odpovídají vašim oprávněním podle RBAC (nejmenší přístup). Funkce, na které oprávnění nemáte, se nezobrazují a server je odmítá i přes přímé API.", "muted"));
    var ul = document.createElement("ul");
    (me.permissions || []).forEach(function (perm) { ul.appendChild(el("li", perm)); });
    rf.appendChild(ul);
  }
  if (!has("dashboard.read")) return;
  ws("dashboard").then(function (data) {
    var cards = document.getElementById("dashCards");
    cards.textContent = "";
    // Nejmenší přístup: server posílá jen počty oblastí, na
    // které má dobrovolník oprávnění; ostatní se ani nezobrazí.
    var shown = [["Čekající podněty", data.counts.feedbackPending],
     ["Nové tickety", data.counts.ticketsNew],
     ["Tickety v řešení", data.counts.ticketsInProgress],
     ["Aktivních e-smluv", data.counts.volunteerAgreementsActive],
     ["Koncepty obsahu", data.counts.contentDraft],
     ["Obsah čeká na schválení", data.counts.contentInReview],
     ["Publikovaný obsah", data.counts.contentPublished],
     ["Naplánovaný obsah", data.counts.contentScheduled]]
      .filter(function (pair) { return pair[1] != null; });
    if (!shown.length) {
      cards.appendChild(el("p", "Pro vaši roli tu nejsou žádné počty k zobrazení. Vaše práce je v záložkách podle oprávnění výše.", "muted"));
    }
    shown.forEach(function (pair) {
      var card = el("div", null, "card");
      card.appendChild(el("b", String(pair[1])));
      card.appendChild(el("span", pair[0]));
      cards.appendChild(card);
    });
  }).catch(function (e) { setMsg("Přehled se nepodařilo načíst: " + e.message, "err"); });
}

// ---- Moje úkoly (tasks.read / tasks.update / tasks.assign) ----
var TASK_STATUS = { open: "otevřený", in_progress: "řeší se", done: "dokončený", cancelled: "zrušený" };
var TASK_AREA = { "odborna-revize": "Odborná revize", pedagogika: "Speciální pedagogika a psychologie", vyvoj: "Vývoj a technologie", komunita: "Obsah a komunita", testovani: "Testování", preklady: "Překlady", revize: "Revize obsahu", podpora: "Podpora", jine: "Jiné" };
var taskAreaFilter = "";
var ROLE_LABEL = { volunteer: "Dobrovolník", reviewer: "Revizor obsahu", editor: "Editor", moderator: "Moderátor", admin: "Administrátor" };

function taskStatusBtn(task, status, label, cls) {
  var b = el("button", label, cls); b.type = "button";
  b.addEventListener("click", function () {
    ws("tasks/" + task.id + "/status", { method: "POST", body: JSON.stringify({ status: status }) })
      .then(function () { setMsg("Úkol uložen: " + (TASK_STATUS[status] || status) + ".", "ok"); loadTasks(); })
      .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
  });
  return b;
}

function renderTaskCreate() {
  var box = document.getElementById("taskCreate");
  box.textContent = "";
  if (!has("tasks.assign")) return;
  box.appendChild(el("h3", "Založit úkol"));
  var title = document.createElement("input");
  title.placeholder = "Název úkolu (3–160 znaků)"; title.maxLength = 160; title.style.width = "100%";
  title.setAttribute("aria-label", "Název úkolu");
  var desc = document.createElement("textarea");
  desc.rows = 3; desc.maxLength = 2000;
  desc.placeholder = "Popis úkolu (bez osobních údajů dětí ani rodičů)…";
  desc.setAttribute("aria-label", "Popis úkolu");
  var row = el("div", null, "row");
  var area = document.createElement("select"); area.setAttribute("aria-label", "Oblast úkolu");
  Object.keys(TASK_AREA).forEach(function (k) { var o = el("option", TASK_AREA[k]); o.value = k; area.appendChild(o); });
  var minRole = document.createElement("select"); minRole.setAttribute("aria-label", "Minimální role řešitele");
  Object.keys(ROLE_LABEL).forEach(function (k) { var o = el("option", "od role: " + ROLE_LABEL[k]); o.value = k; minRole.appendChild(o); });
  var assignee = document.createElement("input");
  assignee.type = "number"; assignee.min = "1"; assignee.placeholder = "ID řešitele (prázdné = volný úkol)";
  assignee.setAttribute("aria-label", "ID řešitele, prázdné znamená volný úkol");
  var due = document.createElement("input");
  due.type = "date"; due.setAttribute("aria-label", "Termín úkolu");
  var create = el("button", "Založit úkol", "primary"); create.type = "button";
  create.addEventListener("click", function () {
    var body = { title: title.value.trim(), description: desc.value.trim(), area: area.value, minRole: minRole.value };
    if (assignee.value) body.assigneeId = Number(assignee.value);
    if (due.value) body.dueAt = due.value;
    create.disabled = true;
    ws("tasks", { method: "POST", body: JSON.stringify(body) })
      .then(function () { setMsg("Úkol založen.", "ok"); loadTasks(); })
      .catch(function (e) { setMsg("Chyba: " + e.message, "err"); create.disabled = false; });
  });
  row.appendChild(area); row.appendChild(minRole); row.appendChild(assignee); row.appendChild(due); row.appendChild(create);
  box.appendChild(title); box.appendChild(desc); box.appendChild(row);
}

function loadTasks() {
  renderTaskCreate();
  ws("tasks").then(function (data) {
    var box = document.getElementById("taskList");
    box.textContent = "";
    var tasks = data.tasks || [];
    var filterRow = el("div", null, "row");
    [["", "Všechny oblasti"]].concat(Object.keys(TASK_AREA).map(function (k) { return [k, TASK_AREA[k]]; })).forEach(function (pair) {
      var fb = el("button", pair[1], taskAreaFilter === pair[0] ? "primary" : ""); fb.type = "button";
      fb.addEventListener("click", function () { taskAreaFilter = pair[0]; loadTasks(); });
      filterRow.appendChild(fb);
    });
    box.appendChild(filterRow);
    if (taskAreaFilter) tasks = tasks.filter(function (t) { return t.area === taskAreaFilter; });
    if (!tasks.length) box.appendChild(el("p", taskAreaFilter ? "V této oblasti nejsou žádné úkoly pro vaši roli." : "Žádné úkoly. Volné úkoly pro vaši roli se tu objeví, jakmile je zadavatel založí.", "muted"));
    tasks.forEach(function (t) {
      var card = el("div", null, "vol-card");
      card.appendChild(el("div", t.title));
      var mine = t.assigneeId != null && t.assigneeId === myId();
      card.appendChild(el("div",
        (TASK_AREA[t.area] || t.area || "Jiné") + " · " + (TASK_STATUS[t.status] || t.status) +
        " · od role " + (ROLE_LABEL[t.minRole] || t.minRole) +
        " · " + (t.assigneeId == null ? "volný úkol" : mine ? "řeším já" : "řešitel " + (t.assigneeEmail || ("#" + t.assigneeId))) +
        (t.dueAt ? " · termín " + fmtDate(t.dueAt) : "") +
        " · založeno " + fmtDate(t.createdAt), "muted"));
      if (t.description) card.appendChild(el("div", t.description));
      var row = el("div", null, "row");
      if (has("tasks.update") || has("tasks.assign")) {
        if (t.status === "open" && t.assigneeId == null) row.appendChild(taskStatusBtn(t, "in_progress", "Převzít", "primary"));
        if ((mine || has("tasks.assign")) && (t.status === "open" || t.status === "in_progress")) {
          row.appendChild(taskStatusBtn(t, "done", "Dokončit", "primary"));
        }
        if (mine && t.status === "in_progress") row.appendChild(taskStatusBtn(t, "open", "Vrátit mezi otevřené"));
        if ((mine || has("tasks.assign")) && t.status === "done") row.appendChild(taskStatusBtn(t, "open", "Znovu otevřít"));
        if (has("tasks.assign") && t.status !== "done" && t.status !== "cancelled") {
          row.appendChild(taskStatusBtn(t, "cancelled", "Zrušit úkol", "danger"));
        }
      }
      if (row.children.length) card.appendChild(row);
      box.appendChild(card);
    });
  }).catch(function (e) { setMsg("Úkoly se nepodařilo načíst: " + e.message, "err"); });
}

// ---- Moje školení a e-smlouva (profile.read) ----
var TRAINING_LABEL = {
  safeguarding_basics: "Safeguarding — základy",
  gdpr_privacy: "GDPR a soukromí",
  content_review: "Revize obsahu",
  incident_response: "Řešení incidentů"
};
function loadMyStatus() {
  ws("my-status").then(function (data) {
    var box = document.getElementById("myStatus");
    box.textContent = "";
    var card = el("div", null, "vol-card");
    card.appendChild(el("div", "Role: " + ((data.badge && data.badge.labelCs) || ROLE_LABEL[data.role] || data.role || "—")));
    var a = data.agreement;
    card.appendChild(el("div", a
      ? "E-smlouva: " + (a.active ? "aktivní (schválená)" : a.status === "pending" ? "čeká na schválení" : a.status === "rejected" ? "zamítnutá" : "neaktivní") +
        " · verze " + a.version + " · podáno " + fmtDate(a.acceptedAt)
      : "E-smlouva: zatím žádná."));
    box.appendChild(card);
    var sg = data.safeguarding;
    if (!sg) {
      box.appendChild(el("p", "Stav školení se nepodařilo zjistit.", "muted"));
    } else {
      var tCard = el("div", null, "vol-card");
      tCard.appendChild(el("div", sg.ok ? "Školení pro vaši roli je splněné." : "Školení pro vaši roli zatím není kompletní — související oprávnění jsou pozastavená."));
      var training = sg.training || {};
      (sg.requiredTraining || Object.keys(training)).forEach(function (mod) {
        var rec = training[mod];
        tCard.appendChild(el("div",
          (TRAINING_LABEL[mod] || mod) + ": " + (!rec ? "chybí"
            : rec.valid ? "platné do " + fmtDate(rec.expiresAt)
            : "vypršelo " + fmtDate(rec.expiresAt) + " — obnovte školení"),
          rec && rec.valid ? "" : "warn"));
      });
      if (sg.identityRequired || sg.identity) {
        tCard.appendChild(el("div",
          "Ověření totožnosti: " + (sg.identityVerified
            ? "ověřeno, platné do " + fmtDate(sg.identity && sg.identity.expiresAt)
            : sg.identityRequired ? "vyžadováno pro vaši roli, zatím chybí nebo vypršelo" : "neověřeno"),
          sg.identityVerified ? "" : "warn"));
      }
      box.appendChild(tCard);
    }
    box.appendChild(el("p", "Kontakt s dítětem je pro všechny role zakázaný. Komunikace s dospělými uživateli běží jen přes tickety.", "muted"));
  }).catch(function (e) { setMsg("Stav školení se nepodařilo načíst: " + e.message, "err"); });
}

// ---- Správa (agreements.decide / roles.manage / audit.read) ----
function loadAdmin() {
  document.getElementById("adminPending").hidden = !has("agreements.decide");
  document.getElementById("adminRoles").hidden = !has("roles.manage");
  document.getElementById("adminAudit").hidden = !has("audit.read");
  if (has("agreements.decide")) {
    ws("agreements/pending").then(function (data) {
      var box = document.getElementById("pendingList");
      box.textContent = "";
      var pending = data.pending || [];
      if (!pending.length) box.appendChild(el("p", "Nikdo nečeká na schválení.", "muted"));
      pending.forEach(function (a) {
        var card = el("div", null, "vol-card");
        card.appendChild(el("div", a.email + " · e-mail " +
          (a.emailVerified ? "ověřený" : "neověřený") + " · verze " + a.version +
          " · podáno " + fmtDate(a.acceptedAt)));
        var row = el("div", null, "row");
        [["approve", "Schválit", "primary"], ["reject", "Zamítnout", "danger"]].forEach(function (pair) {
          var b = el("button", pair[1], pair[2]); b.type = "button";
          b.addEventListener("click", function () {
            var body = {};
            if (pair[0] === "reject") {
              var reason = window.prompt("Důvod zamítnutí (dobrovolník ho uvidí na stránce i v e-mailu):", "");
              if (!reason) return;
              body = { reason: reason };
            }
            ws("agreements/" + a.id + "/" + pair[0], { method: "POST", body: JSON.stringify(body) })
              .then(function (res) {
                setMsg((pair[0] === "approve" ? "E-smlouva schválena" : "E-smlouva zamítnuta") +
                  (res.emailSent ? ", e-mail odeslán." : ". E-mail se nepodařilo odeslat, stav je na stránce e-smlouvy."), "ok");
                loadAdmin();
              })
              .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
          });
          row.appendChild(b);
        });
        card.appendChild(row);
        box.appendChild(card);
      });
    }).catch(function (e) { setMsg("Čekající e-smlouvy se nepodařilo načíst: " + e.message, "err"); });
  }
  if (has("roles.manage")) {
    ws("roles").then(function (data) {
      var box = document.getElementById("rolesList");
      box.textContent = "";
      var users = data.users || [];
      if (!users.length) box.appendChild(el("p", "Zatím žádní dobrovolníci.", "muted"));
      users.forEach(function (u) {
        var card = el("div", null, "vol-card");
        var head = el("div", u.email + " · e-mail " +
          (u.emailVerified ? "ověřený" : "neověřený") +
          " · e-smlouva " + (!u.agreement ? "bez e-smlouvy"
            : u.agreement.active ? "aktivní (schválená)"
            : u.agreement.status === "pending" ? "čeká na schválení"
            : u.agreement.status === "rejected" ? "zamítnutá" : "neaktivní") +
          (u.volunteerRole ? " · role " + (ROLE_LABEL[u.volunteerRole] || u.volunteerRole) : " · bez role") + " ");
        if (u.badge) head.appendChild(el("span", u.badge.labelCs, "role-badge"));
        card.appendChild(head);
        var row = el("div", null, "row");
        var select = document.createElement("select");
        select.setAttribute("aria-label", "Role pro " + u.email);
        var none = el("option", "— bez role (odebrat) —"); none.value = ""; select.appendChild(none);
        (data.roles || []).forEach(function (r) {
          var o = el("option", ROLE_LABEL[r] || r); o.value = r;
          if (u.volunteerRole === r) o.selected = true;
          select.appendChild(o);
        });
        var save = el("button", "Uložit roli"); save.type = "button";
        save.addEventListener("click", function () {
          var action = select.value
            ? ws("roles/" + u.id, { method: "POST", body: JSON.stringify({ role: select.value }) })
            : ws("roles/" + u.id, { method: "DELETE", body: "{}" });
          action.then(function () { setMsg("Role uložena.", "ok"); loadAdmin(); })
            .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
        });
        row.appendChild(select); row.appendChild(save); card.appendChild(row);
        box.appendChild(card);
      });
    }).catch(function (e) { setMsg("Role se nepodařilo načíst: " + e.message, "err"); });
  }
  if (has("audit.read")) {
    ws("audit").then(function (data) {
      var list = document.getElementById("auditList");
      list.textContent = "";
      var entries = data.audit || [];
      if (!entries.length) list.appendChild(el("li", "Zatím žádný záznam.", "muted"));
      entries.slice(0, 50).forEach(function (a) {
        list.appendChild(el("li", fmtDate(a.createdAt) + " · " + a.actor +
          " · " + a.action + (a.target ? " · " + a.target : "")));
      });
    }).catch(function (e) { setMsg("Audit se nepodařilo načíst: " + e.message, "err"); });
  }
}

// ---- Obsah: sjednocený editor (src/cms.mjs) ----
// Kanálová oprávnění: web.content.* a app.content.* zvlášť;
// kdo má jen app oprávnění, web obsah v UI nevidí (a naopak),
// content.review vidí oba kanály k revizi. Backend práva i
// zákaz vlastního schválení vynucuje při každé akci.
function contentChannels() {
  return ["web", "app"].filter(function (c) {
    return has(c + ".content.write") || has(c + ".content.publish") || has("content.review");
  });
}
var contentInited = false;
function loadContent() {
  // Editor se neinicializuje znovu při přepnutí záložek, aby
  // rozepsaný koncept a vložený obrázek z médií nezmizely.
  if (contentInited) { cmsReloadList(); cmsLoadMedia(); return; }
  contentInited = true;
  cmsInitContent({
    createId: "contentCreate", listId: "contentList", mediaId: "mediaBox",
    visible: contentChannels(),
    writable: ["web", "app"].filter(function (c) { return has(c + ".content.write"); }),
    kinds: ["article", "news", "poll", "page"],
    fixedChannel: null
  });
}

// ---- Hromadné operace (16. 12. 2026, odložené z etap) ----
// Výběr více ticketů/podnětů a hromadný stav/přiřazení/
// rozhodnutí jen podle stejných oprávnění jako jednotlivé
// akce (tickets.status, tickets.note, feedback.decide);
// oprávnění ověřuje backend při každém požadavku, UI jen
// skrývá, co účet nesmí. Dávka je atomická a server vyžaduje
// potvrzení; nejvýš 50 položek. Žádné hromadné mazání ani
// hromadná odpověď e-mailem.
var BULK_MAX = 50;
function bulkErrorText(e) {
  var text = (e.data && e.data.error) || e.message;
  var invalid = e.data && e.data.invalidIds;
  if (invalid && invalid.length) {
    var REASON = { not_found: "už neexistuje", already_resolved: "už vyřízený",
      not_pending: "už vyřízený" };
    text += " Neplatné položky: " + invalid.map(function (x) {
      return "#" + x.id + " (" + (REASON[x.reason] || x.reason) + ")";
    }).join(", ") + ". Nic se nezměnilo.";
  }
  return text;
}
function bulkCheckbox(kind, id, label, onChange) {
  var wrap = el("label", null, "bulkcheck");
  var box = document.createElement("input");
  box.type = "checkbox";
  box.dataset.bulkKind = kind;
  box.dataset.bulkId = String(id);
  box.setAttribute("aria-label", label + " #" + id);
  box.addEventListener("change", onChange);
  wrap.appendChild(box);
  wrap.appendChild(el("span", label + " #" + id));
  return wrap;
}
function bulkSelected(kind) {
  var ids = [];
  document.querySelectorAll("input[data-bulk-kind='" + kind + "']:checked")
    .forEach(function (box) { ids.push(Number(box.dataset.bulkId)); });
  return ids;
}
// Panel hromadné operace nad seznamem. actions: pole
// {label, cls, confirm(ids)->text, run(ids)->promise}.
function bulkBar(kind, noun, actions, reload) {
  var bar = el("div", null, "bulkbar");
  bar.appendChild(el("div", "Hromadná operace", "bulkcount"));
  bar.appendChild(el("p",
    "Zaškrtněte " + noun + " a zvolte akci. Provede se jen po potvrzení, " +
    "nejvýš " + BULK_MAX + " položek najednou a buď celá dávka, nebo nic. " +
    "Oprávnění ověřuje server stejně jako u jednotlivé akce.",
    "muted"));
  var count = el("p", "Vybráno: 0", "bulkcount");
  count.setAttribute("role", "status");
  var buttons = [];
  function refresh() {
    var ids = bulkSelected(kind);
    count.textContent = "Vybráno: " + ids.length +
      (ids.length > BULK_MAX ? " (nejvýš " + BULK_MAX + ", výběr zmenšete)" : "");
    buttons.forEach(function (b) {
      b.disabled = !ids.length || ids.length > BULK_MAX;
    });
  }
  var selectRow = el("div", null, "row");
  var selectAll = el("button", "Vybrat vše zobrazené (nejvýš " + BULK_MAX + ")");
  selectAll.type = "button";
  selectAll.addEventListener("click", function () {
    var boxes = document.querySelectorAll(
      "input[data-bulk-kind='" + kind + "']:not(:disabled)");
    boxes.forEach(function (box, i) { box.checked = i < BULK_MAX; });
    refresh();
  });
  var clear = el("button", "Zrušit výběr"); clear.type = "button";
  clear.addEventListener("click", function () {
    document.querySelectorAll("input[data-bulk-kind='" + kind + "']")
      .forEach(function (box) { box.checked = false; });
    refresh();
  });
  selectRow.appendChild(selectAll); selectRow.appendChild(clear);
  bar.appendChild(selectRow);
  bar.appendChild(count);
  var row = el("div", null, "row");
  actions.forEach(function (action) {
    var b = el("button", action.label, action.cls); b.type = "button";
    b.disabled = true;
    b.addEventListener("click", function () {
      var ids = bulkSelected(kind);
      if (!ids.length || ids.length > BULK_MAX) return;
      if (!window.confirm(action.confirm(ids))) return;
      b.disabled = true;
      action.run(ids).then(function (data) {
        setMsg(action.done(data.count), "ok");
        reload();
      }).catch(function (e) {
        setMsg("Chyba: " + bulkErrorText(e), "err");
        refresh();
      });
    });
    buttons.push(b);
    row.appendChild(b);
  });
  bar.appendChild(row);
  bar.refreshBulk = refresh;
  return bar;
}

function loadFeedback() {
  ws("feedback").then(function (data) {
    var box = document.getElementById("feedbackList");
    box.textContent = "";
    if (!data.feedback.length) box.appendChild(el("p", "Žádné čekající podněty.", "muted"));
    var feedbackBulk = null;
    if (has("feedback.decide") && data.feedback.length) {
      feedbackBulk = bulkBar("feedback", "podněty", [
        { label: "Schválit vybrané", cls: "primary",
          confirm: function (ids) {
            return "Schválit " + ids.length + " vybraných podnětů? " +
              "Kontakt se u všech smaže a schválený podnět se souhlasem se může ukázat veřejně (bez kontaktu). " +
              "Před potvrzením zkontrolujte text každého vybraného podnětu.";
          },
          run: function (ids) {
            return ws("feedback/bulk-decide", { method: "POST",
              body: JSON.stringify({ confirm: true, ids: ids, action: "approve" }) });
          },
          done: function (n) { return "Schváleno podnětů: " + n + "."; } },
        { label: "Zamítnout vybrané", cls: "danger",
          confirm: function (ids) {
            return "Zamítnout " + ids.length + " vybraných podnětů? Kontakt se u všech smaže.";
          },
          run: function (ids) {
            return ws("feedback/bulk-decide", { method: "POST",
              body: JSON.stringify({ confirm: true, ids: ids, action: "reject" }) });
          },
          done: function (n) { return "Zamítnuto podnětů: " + n + "."; } },
      ], loadFeedback);
      box.appendChild(feedbackBulk);
    }
    data.feedback.forEach(function (f) {
      var card = el("div", null, "vol-card");
      if (feedbackBulk) {
        card.appendChild(bulkCheckbox("feedback", f.id, "Vybrat podnět",
          function () { feedbackBulk.refreshBulk(); }));
      }
      card.appendChild(el("div", f.text));
      card.appendChild(el("div", fmtDate(f.createdAt) + (f.publishConsent ? " · souhlas se zveřejněním" : " · bez souhlasu se zveřejněním"), "muted"));
      var REC_LABEL = { approve: "doporučuje schválit", reject: "doporučuje zamítnout", needs_info: "potřebuje doplnění" };
      (f.reviews || []).forEach(function (r) {
        var rev = el("div", null, "msg");
        rev.appendChild(el("div", "Revize · " + (ROLE_LABEL[r.reviewerRole] || r.reviewerRole) +
          " · " + (REC_LABEL[r.recommendation] || r.recommendation) + " · " + fmtDate(r.createdAt), "meta"));
        if (r.note) rev.appendChild(el("div", r.note));
        card.appendChild(rev);
      });
      if (has("feedback.review")) {
        var recRow = el("div", null, "row");
        var rec = document.createElement("select");
        rec.setAttribute("aria-label", "Doporučení revize");
        [["approve", "Doporučuji schválit"], ["reject", "Doporučuji zamítnout"], ["needs_info", "Potřebuje doplnění"]]
          .forEach(function (pair) { var o = el("option", pair[1]); o.value = pair[0]; rec.appendChild(o); });
        recRow.appendChild(rec);
        card.appendChild(recRow);
        card.appendChild(textAction("Uložit revizi",
          "Revizní poznámka pro editora (bez osobních údajů)…", 1000,
          function (note) {
            return ws("feedback/" + f.id + "/review", {
              method: "POST",
              body: JSON.stringify({ recommendation: rec.value, note: note })
            }).then(function () { setMsg("Revize uložena.", "ok"); loadFeedback(); });
          }));
      }
      var row = el("div", null, "row");
      if (has("feedback.decide")) {
        [["approve", "Schválit"], ["reject", "Zamítnout"]].forEach(function (pair) {
          var b = el("button", pair[1], pair[0] === "approve" ? "primary" : "danger"); b.type = "button";
          b.addEventListener("click", function () {
            ws("feedback/" + f.id + "/" + pair[0], { method: "POST", body: "{}" })
              .then(function () { setMsg("Podnět vyřízen.", "ok"); loadFeedback(); })
              .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
          });
          row.appendChild(b);
        });
      }
      if (has("feedback.delete")) {
        var del = el("button", "Smazat", "danger"); del.type = "button";
        del.addEventListener("click", function () {
          if (!window.confirm("Smazat tento podnět?")) return;
          ws("feedback/" + f.id, { method: "DELETE", body: "{}" })
            .then(function () { setMsg("Podnět smazán.", "ok"); loadFeedback(); })
            .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
        });
        row.appendChild(del);
      }
      if (row.children.length) card.appendChild(row);
      box.appendChild(card);
    });
  }).catch(function (e) { setMsg("Podněty se nepodařilo načíst: " + e.message, "err"); });
}


// ---- Šablony odpovědí podpory (16. 12. 2026) ----
// Použití jen s tickets.reply, správa jen s
// tickets.templates.manage (vyšší role); obojí ověřuje
// backend při každém požadavku, UI jen skrývá, co účet
// nesmí. Placeholdery jsou jen obecné (číslo ticketu,
// název aplikace) — žádné osobní údaje se nedosazují.
var ticketTemplates = [];
var templatesCanManage = false;
function loadTicketTemplates() {
  if (!has("tickets.reply")) { ticketTemplates = []; return Promise.resolve(); }
  return ws("ticket-templates").then(function (data) {
    ticketTemplates = data.templates || [];
    templatesCanManage = Boolean(data.canManage);
    renderTemplateManager();
  }).catch(function (e) {
    ticketTemplates = [];
    setMsg("Šablony odpovědí se nepodařilo načíst: " + e.message, "err");
  });
}
function renderTemplateText(tpl, ticketId) {
  return String(tpl.body)
    .split("{{cislo_ticketu}}").join(String(ticketId))
    .split("{{nazev_aplikace}}").join(tpl.lang === "sk" ? "Bezpečne so Samom" : "Bezpečně se Samem");
}
// Odpověď na ticket s volitelným vložením šablony. Text
// řešitel vždy vidí a může upravit; odeslání potvrzuje a
// odpověď jde jen dospělému odesílateli přes systém.
function ticketReplyAction(t) {
  var wrap = el("div");
  var usedTemplateId = null;
  var active = ticketTemplates.filter(function (x) { return x.active; });
  var area = document.createElement("textarea");
  area.rows = 5; area.maxLength = 4000;
  area.placeholder = "Odpověď dospělému odesílateli ticketu…";
  area.setAttribute("aria-label", "Odpověď dospělému odesílateli ticketu " + t.id);
  if (active.length) {
    var pickRow = el("div", null, "row");
    var select = document.createElement("select");
    select.setAttribute("aria-label", "Šablona odpovědi pro ticket " + t.id);
    var none = el("option", "Šablona odpovědi: žádná (psát vlastní text)");
    none.value = ""; select.appendChild(none);
    active.forEach(function (tpl) {
      var o = el("option", tpl.title + " (" + (tpl.lang === "sk" ? "SK" : "CZ") + ")");
      o.value = String(tpl.id); select.appendChild(o);
    });
    var insert = el("button", "Vložit šablonu do odpovědi"); insert.type = "button";
    insert.addEventListener("click", function () {
      var tpl = active.filter(function (x) { return String(x.id) === select.value; })[0];
      if (!tpl) { setMsg("Nejdřív vyberte šablonu odpovědi.", "err"); return; }
      if (area.value.trim() && !window.confirm("Nahradit rozepsanou odpověď šablonou?")) return;
      area.value = renderTemplateText(tpl, t.id);
      usedTemplateId = tpl.id;
      area.focus();
      setMsg("Šablona „" + tpl.title + "“ vložena. Text zkontrolujte a upravte před odesláním.", "ok");
    });
    pickRow.appendChild(select); pickRow.appendChild(insert);
    wrap.appendChild(pickRow);
  }
  var row = el("div", null, "row");
  var send = el("button", "Odeslat odpověď e-mailem", "primary"); send.type = "button";
  send.addEventListener("click", function () {
    if (!area.value.trim()) { setMsg("Nejdřív napište text.", "err"); return; }
    if (!window.confirm("Odeslat odpověď e-mailem dospělému odesílateli ticketu přes systém?")) return;
    send.disabled = true;
    var payload = { body: area.value.trim() };
    if (usedTemplateId != null) payload.templateId = usedTemplateId;
    ws("tickets/" + t.id + "/reply", { method: "POST", body: JSON.stringify(payload) })
      .then(function (res) {
        setMsg(res.emailSent ? "Odpověď odeslána e-mailem." : "Odpověď uložena, ale e-mail se nepodařilo odeslat.", res.emailSent ? "ok" : "err");
        loadTickets();
      })
      .catch(function (e) { setMsg("Chyba: " + e.message, "err"); })
      .then(function () { send.disabled = false; });
  });
  row.appendChild(send);
  wrap.appendChild(area); wrap.appendChild(row);
  return wrap;
}
// Správa šablon jen pro vyšší roli (tickets.templates.manage).
function renderTemplateManager() {
  var box = document.getElementById("templateManager");
  if (!box) return;
  box.textContent = "";
  box.hidden = !templatesCanManage;
  if (!templatesCanManage) return;
  box.appendChild(el("h3", "Šablony odpovědí podpory — správa"));
  box.appendChild(el("p",
    "Šablony vidí a používá jen účet s oprávněním odpovídat na tickety; zakládat, upravovat a archivovat je smí jen vyšší role. Do šablony nepatří žádné osobní údaje, povolené placeholdery jsou jen {{cislo_ticketu}} a {{nazev_aplikace}}. Šablona nic sama neposílá — odpověď odejde až po vašem potvrzení jen dospělému odesílateli ticketu přes systém, nikdy dítěti.",
    "muted"));
  var editingId = null;
  var form = el("div", null, "vol-card");
  function field(labelText, node) {
    var f = el("div", null, "field");
    var lab = el("label", labelText); lab.htmlFor = node.id;
    f.appendChild(lab); f.appendChild(node); form.appendChild(f);
    return node;
  }
  var slug = document.createElement("input");
  slug.id = "tplSlug"; slug.maxLength = 64;
  slug.placeholder = "např. prijeti-podnetu";
  field("Kód šablony (malá písmena bez diakritiky a pomlčky)", slug);
  var lang = document.createElement("select"); lang.id = "tplLang";
  [["cs", "Čeština (CZ)"], ["sk", "Slovenčina (SK)"]].forEach(function (pair) {
    var o = el("option", pair[1]); o.value = pair[0]; lang.appendChild(o);
  });
  field("Jazyk šablony", lang);
  var title = document.createElement("input");
  title.id = "tplTitle"; title.maxLength = 120;
  field("Název šablony", title);
  var body = document.createElement("textarea");
  body.id = "tplBody"; body.rows = 6; body.maxLength = 2000;
  field("Text šablony (bez osobních údajů)", body);
  var formRow = el("div", null, "row");
  var save = el("button", "Uložit novou šablonu", "primary"); save.type = "button";
  var reset = el("button", "Nová šablona (vyčistit formulář)"); reset.type = "button";
  function clearForm() {
    editingId = null; slug.value = ""; lang.value = "cs";
    title.value = ""; body.value = "";
    save.textContent = "Uložit novou šablonu";
  }
  reset.addEventListener("click", clearForm);
  save.addEventListener("click", function () {
    var payload = { slug: slug.value.trim(), lang: lang.value,
      title: title.value.trim(), body: body.value.trim() };
    var request = editingId == null
      ? ws("ticket-templates", { method: "POST", body: JSON.stringify(payload) })
      : ws("ticket-templates/" + editingId, { method: "PATCH", body: JSON.stringify(payload) });
    request.then(function () {
      setMsg(editingId == null ? "Šablona uložena." : "Šablona upravena.", "ok");
      clearForm();
      return loadTicketTemplates().then(loadTickets);
    }).catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
  });
  formRow.appendChild(save); formRow.appendChild(reset);
  form.appendChild(formRow);
  box.appendChild(form);
  ticketTemplates.forEach(function (tpl) {
    var card = el("div", null, "vol-card");
    card.appendChild(el("div",
      tpl.title + " · " + (tpl.lang === "sk" ? "SK" : "CZ") + " · " + tpl.slug +
      (tpl.active ? "" : " · archivovaná")));
    card.appendChild(el("div", tpl.body, "muted tpl-body"));
    var row = el("div", null, "row");
    var edit = el("button", "Upravit šablonu"); edit.type = "button";
    edit.addEventListener("click", function () {
      editingId = tpl.id; slug.value = tpl.slug; lang.value = tpl.lang;
      title.value = tpl.title; body.value = tpl.body;
      save.textContent = "Uložit úpravu šablony";
      slug.focus();
    });
    row.appendChild(edit);
    var toggle = el("button", tpl.active ? "Archivovat šablonu" : "Obnovit šablonu",
      tpl.active ? "danger" : null);
    toggle.type = "button";
    toggle.addEventListener("click", function () {
      if (tpl.active && !window.confirm("Archivovat šablonu „" + tpl.title + "“? Řešitelé ji přestanou vidět, obnovit ji lze tady.")) return;
      ws("ticket-templates/" + tpl.id + "/" + (tpl.active ? "archive" : "restore"),
        { method: "POST", body: "{}" })
        .then(function () {
          setMsg(tpl.active ? "Šablona archivována." : "Šablona obnovena.", "ok");
          return loadTicketTemplates().then(loadTickets);
        })
        .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
    });
    row.appendChild(toggle);
    card.appendChild(row);
    box.appendChild(card);
  });
}

function loadTickets() {
  loadTicketTemplates().then(function () { return ws("tickets"); }).then(function (data) {
    var box = document.getElementById("ticketList");
    box.textContent = "";
    if (!data.tickets.length) box.appendChild(el("p", "Žádné otevřené tickety.", "muted"));
    var ticketBulk = null;
    var bulkActions = [];
    if (has("tickets.status")) {
      bulkActions.push(
        { label: "Vybrané: řeším", cls: null,
          confirm: function (ids) {
            return "Označit " + ids.length + " vybraných ticketů jako v řešení?";
          },
          run: function (ids) {
            return ws("tickets/bulk-status", { method: "POST",
              body: JSON.stringify({ confirm: true, ids: ids, status: "in_progress" }) });
          },
          done: function (n) { return "Ticketů v řešení: " + n + "."; } },
        { label: "Vybrané: vyřízeno", cls: "primary",
          confirm: function (ids) {
            return "Vyřídit " + ids.length + " vybraných ticketů? " +
              "E-mail odesílatele se u všech smaže a nepůjde jim už odpovědět.";
          },
          run: function (ids) {
            return ws("tickets/bulk-status", { method: "POST",
              body: JSON.stringify({ confirm: true, ids: ids, status: "resolved" }) });
          },
          done: function (n) { return "Vyřízeno ticketů: " + n + "."; } });
    }
    if (has("tickets.note")) {
      bulkActions.push(
        { label: "Přiřadit vybrané sobě", cls: null,
          confirm: function (ids) {
            return "Přiřadit " + ids.length + " vybraných ticketů sobě? " +
              "Přiřazení nic neposílá odesílateli ani dítěti.";
          },
          run: function (ids) {
            return ws("tickets/bulk-assign", { method: "POST",
              body: JSON.stringify({ confirm: true, ids: ids }) });
          },
          done: function (n) { return "Přiřazeno mně ticketů: " + n + "."; } },
        { label: "Zrušit přiřazení vybraných", cls: null,
          confirm: function (ids) {
            return "Zrušit přiřazení u " + ids.length + " vybraných ticketů?";
          },
          run: function (ids) {
            return ws("tickets/bulk-assign", { method: "POST",
              body: JSON.stringify({ confirm: true, ids: ids, assigneeId: null }) });
          },
          done: function (n) { return "Bez řešitele ticketů: " + n + "."; } });
    }
    if (bulkActions.length && data.tickets.length) {
      ticketBulk = bulkBar("tickets", "tickety", bulkActions, loadTickets);
      box.appendChild(ticketBulk);
    }
    data.tickets.forEach(function (t) {
      var card = el("div", null, "vol-card");
      if (ticketBulk) {
        card.appendChild(bulkCheckbox("tickets", t.id, "Vybrat ticket",
          function () { ticketBulk.refreshBulk(); }));
      }
      card.appendChild(el("div", (t.name || "Uživatel") + " · " + (t.email || "bez e-mailu") + " · " + t.category + " · " + t.status + " · " + fmtDate(t.createdAt)));
      card.appendChild(el("div", t.assignedTo == null ? "Nepřiřazeno"
        : t.assignedTo === myId() ? "Přiřazeno mně" : "Přiřazeno řešiteli #" + t.assignedTo, "muted"));
      card.appendChild(el("div", t.message));
      (t.notes || []).forEach(function (n) {
        var note = el("div", null, "msg");
        note.appendChild(el("div",
          (n.kind === "reply" ? "Odpověď e-mailem" + (n.emailSent ? " (odeslána)" : " (e-mail se nepodařilo odeslat)") : "Interní poznámka") +
          " · " + (ROLE_LABEL[n.authorRole] || n.authorRole) + " · " + fmtDate(n.createdAt), "meta"));
        note.appendChild(el("div", n.body));
        card.appendChild(note);
      });
      if (has("tickets.note")) {
        var assignRow = el("div", null, "row");
        var assign = el("button", t.assignedTo === myId() ? "Zrušit moje přiřazení" : "Přiřadit sobě");
        assign.type = "button";
        assign.addEventListener("click", function () {
          ws("tickets/" + t.id + "/assign", {
            method: "POST",
            body: JSON.stringify(t.assignedTo === myId() ? { assigneeId: null } : {})
          }).then(function () { setMsg("Přiřazení ticketu uloženo.", "ok"); loadTickets(); })
            .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
        });
        assignRow.appendChild(assign);
        card.appendChild(assignRow);
        card.appendChild(el("p", "Interní poznámku uživatel neuvidí. Nepište do ní osobní údaje.", "muted"));
        card.appendChild(textAction("Přidat interní poznámku",
          "Interní poznámka k ticketu (bez osobních údajů)…", 4000,
          function (body) {
            return ws("tickets/" + t.id + "/note", { method: "POST", body: JSON.stringify({ body: body }) })
              .then(function () { setMsg("Interní poznámka uložena.", "ok"); loadTickets(); });
          }));
      }
      if (has("tickets.reply")) {
        card.appendChild(el("p", "Odpověď odejde e-mailem přes systém jen dospělému odesílateli tohoto ticketu. Nikdy nepište dítěti, nikdy mimo ticket a nikdy si nevyžádejte kontakt mimo ticket systém.", "warn"));
        card.appendChild(ticketReplyAction(t));
      }
      if (has("tickets.status")) {
        var row = el("div", null, "row");
        [["in_progress", "Řeším"], ["resolved", "Vyřízeno"]].forEach(function (pair) {
          var b = el("button", pair[1]); b.type = "button";
          b.addEventListener("click", function () {
            ws("tickets/" + t.id + "/status", { method: "POST", body: JSON.stringify({ status: pair[0] }) })
              .then(function () { setMsg("Stav ticketu uložen.", "ok"); loadTickets(); })
              .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
          });
          row.appendChild(b);
        });
        card.appendChild(row);
      }
      box.appendChild(card);
    });
  }).catch(function (e) { setMsg("Tickety se nepodařilo načíst: " + e.message, "err"); });
}

// ---- Interní komunikace ----
function messageNode(m) {
  var node = el("div", null, "msg");
  var badge = m.authorRole ? " · " + m.authorRole : "";
  node.appendChild(el("div", m.authorLabel + badge + " · " + fmtDate(m.createdAt) + (m.mine ? " · moje zpráva" : ""), "meta"));
  if (m.deleted) node.appendChild(el("div", "Zpráva byla smazána.", "muted"));
  else if (m.hidden && m.body == null) node.appendChild(el("div", "Zpráva byla skryta moderátorem.", "muted"));
  else node.appendChild(el("div", m.body));
  var row = el("div", null, "row");
  if (!m.deleted) {
    var report = el("button", "Nahlásit"); report.type = "button";
    report.addEventListener("click", function () {
      var reason = window.prompt("Důvod nahlášení moderátorovi (bez osobních údajů):", "");
      if (reason == null) return;
      ws("comms/messages/" + m.id + "/report", { method: "POST", body: JSON.stringify({ reason: reason }) })
        .then(function () { setMsg("Zpráva nahlášena moderátorovi.", "ok"); })
        .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
    });
    row.appendChild(report);
    if (m.mine || has("comms.moderate")) {
      var del = el("button", "Smazat", "danger"); del.type = "button";
      del.addEventListener("click", function () {
        if (!window.confirm("Smazat tuto zprávu?")) return;
        ws("comms/messages/" + m.id, { method: "DELETE", body: "{}" })
          .then(function () { setMsg("Zpráva smazána.", "ok"); loadComms(); })
          .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
      });
      row.appendChild(del);
    }
    if (has("comms.moderate")) {
      var hide = el("button", m.hidden ? "Odkryt" : "Skrýt"); hide.type = "button";
      hide.addEventListener("click", function () {
        ws("comms/messages/" + m.id + "/" + (m.hidden ? "unhide" : "hide"), { method: "POST", body: "{}" })
          .then(function () { setMsg(m.hidden ? "Zpráva odkryta." : "Zpráva skryta.", "ok"); loadComms(); })
          .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
      });
      row.appendChild(hide);
    }
  }
  if (row.children.length) node.appendChild(row);
  return node;
}

function composer(placeholder, onSend) {
  var wrap = el("div");
  var area = document.createElement("textarea");
  area.rows = 3; area.maxLength = 2000; area.placeholder = placeholder;
  area.setAttribute("aria-label", placeholder);
  var row = el("div", null, "row");
  var send = el("button", "Odeslat", "primary"); send.type = "button";
  send.addEventListener("click", function () {
    if (!area.value.trim()) return;
    send.disabled = true;
    onSend(area.value).then(function () { area.value = ""; })
      .catch(function (e) { setMsg(e.message, "err"); })
      .then(function () { send.disabled = false; });
  });
  row.appendChild(send);
  wrap.appendChild(area); wrap.appendChild(row);
  return wrap;
}

function roomSelect(kinds) {
  var select = document.createElement("select");
  select.setAttribute("aria-label", "Místnost");
  rooms.filter(function (r) { return kinds.indexOf(r.kind) >= 0; }).forEach(function (r) {
    var o = el("option", r.labelCs); o.value = r.key; select.appendChild(o);
  });
  return select;
}

function loadComms() {
  ws("comms/rooms").then(function (data) {
    rooms = data.rooms;
    renderComms();
  }).catch(function (e) { setMsg("Komunikaci se nepodařilo načíst: " + e.message, "err"); });
}

function renderComms() {
  document.querySelectorAll("#commsTabs button").forEach(function (b) {
    if (b.dataset.comms === commsView) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  var body = document.getElementById("commsBody");
  body.textContent = "";
  if (commsView === "oznameni") {
    var list = el("div"); body.appendChild(list);
    ws("comms/rooms/oznameni/messages").then(function (data) {
      if (!data.messages.length) list.appendChild(el("p", "Zatím žádná oznámení.", "muted"));
      data.messages.forEach(function (m) { list.appendChild(messageNode(m)); });
    }).catch(function (e) { setMsg(e.message, "err"); });
    if (has("comms.announce")) {
      body.appendChild(el("h3", "Nové oznámení"));
      body.appendChild(composer("Text oznámení pro dobrovolníky…", function (text) {
        return ws("comms/rooms/oznameni/messages", { method: "POST", body: JSON.stringify({ body: text }) })
          .then(function () { setMsg("Oznámení zveřejněno.", "ok"); loadComms(); });
      }));
    }
    return;
  }
  if (commsView === "chat") {
    var select = roomSelect(["chat", "area"]);
    body.appendChild(select);
    var chatList = el("div"); body.appendChild(chatList);
    function loadChat() {
      chatList.textContent = "";
      ws("comms/rooms/" + select.value + "/messages").then(function (data) {
        if (!data.messages.length) chatList.appendChild(el("p", "Zatím žádné zprávy. Napište první.", "muted"));
        data.messages.forEach(function (m) { chatList.appendChild(messageNode(m)); });
      }).catch(function (e) { setMsg(e.message, "err"); });
    }
    select.addEventListener("change", loadChat);
    loadChat();
    if (has("comms.write")) {
      body.appendChild(composer("Zpráva do místnosti (bez osobních údajů)…", function (text) {
        return ws("comms/rooms/" + select.value + "/messages", { method: "POST", body: JSON.stringify({ body: text }) })
          .then(function () { loadChat(); });
      }));
    }
    return;
  }
  if (commsView === "vlakna") {
    if (openThread) {
      var back = el("button", "← Zpět na vlákna"); back.type = "button";
      back.addEventListener("click", function () { openThread = null; renderComms(); });
      body.appendChild(back);
      body.appendChild(el("h3", openThread.title));
      var tList = el("div"); body.appendChild(tList);
      function loadThread() {
        tList.textContent = "";
        ws("comms/threads/" + openThread.id + "/messages").then(function (data) {
          data.messages.forEach(function (m) { tList.appendChild(messageNode(m)); });
        }).catch(function (e) { setMsg(e.message, "err"); });
      }
      loadThread();
      if (has("comms.write")) {
        body.appendChild(composer("Odpověď ve vláknu…", function (text) {
          return ws("comms/threads/" + openThread.id + "/messages", { method: "POST", body: JSON.stringify({ body: text }) })
            .then(function () { loadThread(); });
        }));
      }
      return;
    }
    var areaSelect = roomSelect(["area"]);
    body.appendChild(areaSelect);
    var threadList = el("div"); body.appendChild(threadList);
    function loadThreads() {
      threadList.textContent = "";
      ws("comms/rooms/" + areaSelect.value + "/threads").then(function (data) {
        if (!data.threads.length) threadList.appendChild(el("p", "V této oblasti zatím nejsou vlákna.", "muted"));
        data.threads.forEach(function (t) {
          var card = el("div", null, "vol-card");
          var open = el("button", t.title); open.type = "button";
          open.addEventListener("click", function () { openThread = t; renderComms(); });
          card.appendChild(open);
          card.appendChild(el("div", t.authorLabel + " · " + t.messageCount + " zpráv · " + fmtDate(t.lastMessageAt || t.createdAt), "muted"));
          threadList.appendChild(card);
        });
      }).catch(function (e) { setMsg(e.message, "err"); });
    }
    areaSelect.addEventListener("change", loadThreads);
    loadThreads();
    if (has("comms.write")) {
      body.appendChild(el("h3", "Nové vlákno"));
      var title = document.createElement("input");
      title.placeholder = "Název vlákna"; title.maxLength = 120; title.style.width = "100%";
      title.setAttribute("aria-label", "Název vlákna");
      body.appendChild(title);
      body.appendChild(composer("První zpráva vlákna…", function (text) {
        return ws("comms/rooms/" + areaSelect.value + "/threads", {
          method: "POST", body: JSON.stringify({ title: title.value, body: text })
        }).then(function () { title.value = ""; setMsg("Vlákno založeno.", "ok"); loadThreads(); });
      }));
    }
    return;
  }
  if (commsView === "moderace") {
    ws("comms/reports").then(function (data) {
      if (!data.reports.length) body.appendChild(el("p", "Žádná otevřená hlášení.", "muted"));
      data.reports.forEach(function (r) {
        body.appendChild(el("p", "Hlášení: " + (r.reason || "bez důvodu") + " · " + fmtDate(r.reportedAt), "muted"));
        body.appendChild(messageNode(r.message));
        var resolve = el("button", "Označit hlášení jako vyřízené"); resolve.type = "button";
        resolve.addEventListener("click", function () {
          ws("comms/reports/" + r.reportId + "/resolve", { method: "POST", body: "{}" })
            .then(function () { setMsg("Hlášení vyřízeno.", "ok"); loadComms(); })
            .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
        });
        body.appendChild(resolve);
      });
    }).catch(function (e) { setMsg(e.message, "err"); });
  }
}
document.querySelectorAll("#commsTabs button").forEach(function (b) {
  b.addEventListener("click", function () { commsView = b.dataset.comms; openThread = null; renderComms(); });
});

${cmsScript("ws")}
// Sjednocená navigace ploch Control/Aplikace/Web: odkaz se
// ukáže jen s oprávněním pro danou plochu (Web = web.content.*,
// Control = role admin; plocha sama dál ověřuje přihlášení).
function renderSurfaceNav() {
  var nav = document.getElementById("surfaceNav");
  nav.textContent = "";
  var links = [];
  if (me && me.role === "admin") links.push(["admin", "Synthesis Control"]);
  links.push(["volunteer", "Aplikace"]);
  if (has("web.content.write") || has("web.content.publish")) {
    links.push(["web-admin", "Web"]);
  }
  links.forEach(function (pair) {
    var a = el("a", pair[1], "surfacelink");
    a.href = base + pair[0];
    if (pair[0] === "volunteer") a.setAttribute("aria-current", "page");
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
  var labels = (data.permissionCatalog || []).filter(function (p) {
    return data.permissions.indexOf(p.key) >= 0;
  }).map(function (p) { return p.labelCs; });
  document.getElementById("permSummary").textContent =
    "Vaše oprávnění: " + (labels.length ? labels.join(" · ") : "žádná účinná oprávnění") +
    ((data.blockedPermissions || []).length
      ? ". Pozastavená kvůli školení/ověření: " + data.blockedPermissions.join(", ") + "."
      : "");
  contentInited = false;
  renderSurfaceNav();
  renderTabs();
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
    .then(function () { location.assign(base + "volunteer"); });
});
document.getElementById("refresh").addEventListener("click", loadSession);
loadSession();
</script>
${THEME_TOGGLE_SCRIPT}
<p style="text-align:center;opacity:.45;font-size:12px;margin:26px 0 0">projekt/pracovni-plocha-dobrovolnika</p></body>
</html>
`;
