// Administrace Controlu: přihlašovací stránka + jednostránkové UI
// (1.19.1 karty/přepínače; QA-002 v 1.19.2: potvrzený stav ze
// serveru, odlišená neuložená změna, loading/success/error,
// rollback po chybě, čas synchronizace, upozornění na rozpor
// a audit změn). Od 1.20.0 klasické přihlášení e-mail + heslo:
// server na /admin vrátí LOGIN_HTML, dokud není platná session
// cookie (HttpOnly), pak ADMIN_HTML. Žádný externí zdroj, žádný
// admin token v UI (ten zůstává jen nouzový fallback přes hlavičku
// pro curl ze serveru). Mutace posílají CSRF token z /v1/admin/session.
const ADMIN_CSS = `
  :root{
    color-scheme:light dark;
    --bg:#eef4f1; --surface:#ffffff; --surface2:#f4f8f6; --text:#17352a; --muted:#5c7268;
    --border:#d7e4dd; --accent:#1d7a55; --accent2:#145c3f; --danger:#b3261e; --warn:#8a5a00;
    --shadow:0 2px 10px rgba(20,60,45,.08); --radius:16px;
  }
  @media (prefers-color-scheme:dark){
    :root{--bg:#0c1512;--surface:#15211c;--surface2:#1a2922;--text:#e6f2ec;--muted:#9db8ac;
      --border:#2a3d34;--accent:#35b57f;--accent2:#2a9a6b;--shadow:0 2px 10px rgba(0,0,0,.35)}
  }
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.45}
  .wrap{max-width:1120px;margin:0 auto;padding:20px 16px 48px}
  header{display:flex;align-items:center;gap:14px;margin:8px 0 4px}
  .logo{width:48px;height:48px;border-radius:14px;background:var(--accent);color:#fff;display:grid;place-items:center;font-size:24px;font-weight:800;flex:none}
  h1{font-size:1.45rem;margin:0}
  h2{font-size:1.12rem;margin:0 0 12px}
  h3{font-size:1rem;margin:18px 0 10px}
  .muted{color:var(--muted)} .err{color:var(--danger)} .ok{color:var(--accent)}
  .panel{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow);padding:18px;margin-top:18px}
  .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
  label{font-weight:600}
  input,select{font:inherit;padding:11px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface2);color:var(--text);min-height:48px}
  input[type=password]{flex:1 1 260px;min-width:0}
  button{font:inherit;font-weight:600;padding:11px 16px;min-height:48px;border-radius:10px;border:1px solid var(--border);background:var(--surface2);color:var(--text);cursor:pointer}
  button.primary{background:var(--accent);border-color:var(--accent);color:#fff}
  button.primary:hover{background:var(--accent2)}
  button.danger{color:var(--danger)}
  #msg{min-height:1.4em;margin:10px 2px 0;font-weight:600}
  .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
  .card{background:var(--surface2);border:1px solid var(--border);border-radius:14px;padding:16px}
  .card b{display:block;font-size:1.9rem;line-height:1.1;color:var(--accent)}
  .card span{color:var(--muted);font-weight:600}
  .feature{display:flex;align-items:center;gap:14px;background:var(--surface2);border:1px solid var(--border);border-radius:14px;padding:14px 16px;margin-bottom:10px}
  .feature .grow{flex:1;min-width:0}
  .feature .name{font-weight:700}
  .feature .desc{color:var(--muted);font-size:.92rem}
  .badge{display:inline-block;padding:2px 9px;border-radius:999px;font-size:.78rem;font-weight:700;background:var(--border);color:var(--text);vertical-align:middle}
  .badge.sensitive{background:#f6e3b8;color:#6b4a00}
  .badge.pending{background:#f6e3b8;color:#6b4a00}
  .feature.pending{outline:2px dashed var(--warn);outline-offset:-2px}
  .switch:disabled{opacity:.55;cursor:wait}
  button:disabled{opacity:.55;cursor:wait}
  .warn{color:var(--warn);font-weight:700}
  .audit{margin:0;padding-left:18px}
  .audit li{margin:4px 0}
  @media (prefers-color-scheme:dark){.badge.sensitive{background:#4a3a14;color:#f0d48a}}
  .switch{position:relative;width:64px;height:36px;flex:none;border-radius:999px;border:1px solid var(--border);background:#9fb3a9;padding:0;min-height:36px;transition:background .15s}
  .switch::after{content:"";position:absolute;top:3px;left:3px;width:28px;height:28px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.3);transition:left .15s}
  .switch[aria-checked="true"]{background:var(--accent)}
  .switch[aria-checked="true"]::after{left:31px}
  .state{font-weight:700;min-width:64px;text-align:right}
  .state.on{color:var(--accent)} .state.off{color:var(--muted)}
  .scroll{overflow-x:auto;border:1px solid var(--border);border-radius:14px}
  table{border-collapse:collapse;width:100%;min-width:860px;font-size:.92rem;background:var(--surface)}
  th,td{padding:10px 12px;text-align:left;white-space:nowrap;border-bottom:1px solid var(--border)}
  th{background:var(--surface2);color:var(--muted);font-size:.82rem;text-transform:uppercase;letter-spacing:.03em}
  tbody tr:hover{background:var(--surface2)}
  td.id{font-family:ui-monospace,monospace;font-size:.82rem}
  .pill{display:inline-block;padding:2px 10px;border-radius:999px;font-weight:700;font-size:.82rem;background:#d9efe3;color:#145c3f}
  .pill.revoked{background:#f6d7d4;color:#8c1d18}
  @media (prefers-color-scheme:dark){.pill{background:#173d2c;color:#7fd6ae}.pill.revoked{background:#45201d;color:#f2a49e}}
  @media (max-width:720px){
    .wrap{padding:14px 12px 40px}
    h1{font-size:1.25rem}
    .panel{padding:14px}
    .feature{align-items:flex-start}
    .state{display:none}
    .scroll{overflow:visible;border:none}
    table{min-width:0}
    thead{display:none}
    table,tbody,tr,td{display:block;width:100%}
    tr{background:var(--surface2);border:1px solid var(--border);border-radius:14px;padding:8px 14px;margin-bottom:12px}
    td{border:none;padding:5px 0;white-space:normal;display:flex;justify-content:space-between;gap:16px}
    td::before{content:attr(data-label);color:var(--muted);font-weight:700;flex:none}
    td.action::before{content:""}
    td.action button{width:100%}
  }
  .loginWrap{max-width:440px;margin:8vh auto 0;padding:20px 16px 48px}
  .loginWrap .panel{margin-top:22px}
  .field{margin-bottom:14px}
  .field label{display:block;margin-bottom:6px}
  .field input{width:100%}
  .loginWrap button.primary{width:100%}
`;

export const LOGIN_HTML = `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Synthesis Control — přihlášení</title>
<style>${ADMIN_CSS}</style>
</head>
<body>
<div class="loginWrap">
<header>
  <div class="logo" aria-hidden="true">S</div>
  <div>
    <h1>Synthesis Control</h1>
    <div class="muted">Administrace licencí a přepínačů funkcí</div>
  </div>
</header>
<section class="panel" aria-label="Přihlášení">
  <h2>Přihlášení</h2>
  <form id="loginForm" method="post" action="v1/admin/login">
    <div class="field">
      <label for="email">E-mail</label>
      <input id="email" name="email" type="email" autocomplete="username" required>
    </div>
    <div class="field">
      <label for="password">Heslo</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required>
    </div>
    <button type="submit" class="primary" id="loginBtn">Přihlásit se</button>
  </form>
  <p id="msg" role="status"></p>
  <p class="muted" style="margin:12px 0 0">Účet zakládá správce přímo na serveru. Veřejná registrace není.</p>
</section>
</div>
<script>
"use strict";
var base = location.pathname.replace(/\\/admin\\/?$/, "/");
var msg = document.getElementById("msg");
document.getElementById("loginForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var btn = document.getElementById("loginBtn");
  btn.disabled = true;
  msg.textContent = "Přihlašuji…"; msg.className = "";
  fetch(base + "v1/admin/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify({
      email: document.getElementById("email").value,
      password: document.getElementById("password").value
    })
  }).then(function (r) {
    return r.json().catch(function () { return { ok: false }; }).then(function (data) {
      if (r.ok && data.ok) {
        document.getElementById("password").value = "";
        location.assign(base + "admin");
        return;
      }
      btn.disabled = false;
      msg.className = "err";
      msg.textContent = r.status === 429
        ? "Příliš mnoho pokusů o přihlášení. Zkuste to prosím později."
        : "Přihlášení se nezdařilo. Zkontrolujte e-mail a heslo.";
    });
  }).catch(function () {
    btn.disabled = false;
    msg.className = "err";
    msg.textContent = "Přihlášení se nezdařilo. Zkontrolujte připojení a zkuste to znovu.";
  });
});
</script>
</body>
</html>
`;

export const ADMIN_HTML = `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Synthesis Control — administrace</title>
<style>${ADMIN_CSS}</style>
</head>
<body>
<div class="wrap">
<header>
  <div class="logo" aria-hidden="true">S</div>
  <div>
    <h1>Synthesis Control</h1>
    <div class="muted">Administrace licencí a přepínačů funkcí</div>
  </div>
</header>
<p class="muted">Aktivní licenční klíče jsou pseudonymní instalace. Neobsahují jméno, adresu, polohu ani údaje dítěte.</p>

<section class="panel" aria-label="Účet">
  <div class="row">
    <span>Přihlášen: <b id="accountEmail">…</b></span>
    <button type="button" id="refresh">Obnovit</button>
    <button type="button" id="logout">Odhlásit se</button>
  </div>
  <p id="msg" role="status"></p>
</section>

<section class="panel" id="overview" hidden>
  <h2>Přehled</h2>
  <div class="cards" id="cards"></div>
</section>

<section class="panel" id="featuresBox" hidden>
  <h2>Funkce produktu</h2>
  <div class="row" style="margin-bottom:6px">
    <label for="productFilter">Produkt</label>
    <select id="productFilter"><option value="">Všechny produkty</option></select>
  </div>
  <p class="muted" style="margin:4px 0 0">Přepnutí platí pro všechny instalace. Aplikace si přepínače obnoví při startu, návratu do popředí a každých 15 minut. Zobrazený stav je potvrzený stav ze serveru; neuložená změna je označená.</p>
  <p id="featuresSync" role="status" style="margin:6px 0 10px;font-weight:600"></p>
  <div id="features"></div>
  <h3>Audit změn přepínačů</h3>
  <ul class="audit" id="featureAudit"></ul>
</section>

<section class="panel" id="installationsBox" hidden>
  <h2>Licenční klíče (instalace)</h2>
  <div class="scroll"><table>
    <thead><tr>
      <th>License ID</th><th>Produkt</th><th>Edice</th><th>Stav</th><th>Verze</th>
      <th>Platforma</th><th>Země</th><th>První vidění</th><th>Naposledy</th><th>Akce</th>
    </tr></thead>
    <tbody id="rows"></tbody>
  </table></div>
  <p class="muted" id="count"></p>
</section>
</div>

<script>
"use strict";
var base = location.pathname.replace(/\\/admin\\/?$/, "/");
var msg = document.getElementById("msg");
var csrfToken = null; // z /v1/admin/session, jen v paměti stránky

function setMsg(text, cls) { msg.textContent = text; msg.className = cls || ""; }
function api(path, options) {
  options = options || {};
  options.headers = Object.assign({}, options.headers || {});
  // Session cookie je HttpOnly (JS ji nečte); mutace navíc nesou
  // CSRF token v hlavičce, kterou cizí web nastavit nemůže.
  if (options.method && options.method !== "GET" && csrfToken) {
    options.headers["x-csrf-token"] = csrfToken;
  }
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
function el(tag, text, cls) { var n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
function fmtDate(iso) { return iso ? new Date(iso).toLocaleString("cs-CZ") : "—"; }

var products = []; // potvrzený stav ze serveru, nikdy optimistický přepis
var pending = {}; // "productId/key" -> { next: boolean } neuložená změna
var lastSyncAt = null;
var syncStale = false;
var loading = false;
function pendingKey(productId, key) { return productId + "/" + key; }
function renderSync() {
  var n = document.getElementById("featuresSync");
  if (!n) return;
  if (loading) { n.textContent = "Načítám potvrzený stav ze serveru…"; n.className = "muted"; return; }
  if (!lastSyncAt) { n.textContent = "Potvrzený stav zatím nenačten."; n.className = "warn"; return; }
  n.textContent = (syncStale
    ? "Pozor: poslední synchronizace " + lastSyncAt.toLocaleTimeString("cs-CZ") +
      " — zobrazený stav nemusí být aktuální, obnovení se nezdařilo."
    : "Potvrzený stav synchronizován " + lastSyncAt.toLocaleTimeString("cs-CZ") + ".");
  n.className = syncStale ? "warn" : "ok";
}

function renderOverview(o) {
  var cards = document.getElementById("cards");
  cards.textContent = "";
  [["Produktů", o.products], ["Instalací celkem", o.installationsTotal],
   ["Aktivních za 30 dní", o.installationsActive30d]].forEach(function (pair) {
    var card = el("div", null, "card");
    card.appendChild(el("b", String(pair[1]))); card.appendChild(el("span", pair[0]));
    cards.appendChild(card);
  });
  document.getElementById("overview").hidden = false;
}

function applyConfirmedFeature(productId, feature) {
  products.forEach(function (p) {
    if (p.productId !== productId) return;
    p.features = p.features.map(function (f) { return f.key === feature.key ? feature : f; });
  });
}
function toggleFeature(p, f) {
  var pk = pendingKey(p.productId, f.key);
  if (pending[pk]) return;
  var next = !f.enabled;
  var confirmFlag = false;
  if (f.sensitive) {
    if (!window.confirm("Citlivá funkce \u201e" + f.name + "\u201c: opravdu " +
        (next ? "zapnout" : "vypnout") + "?")) return;
    confirmFlag = true;
  }
  pending[pk] = { next: next };
  setMsg("Ukládám změnu funkce " + f.name + "…", "");
  renderFeatures();
  api("v1/admin/products/" + encodeURIComponent(p.productId) +
      "/features/" + encodeURIComponent(f.key), {
    method: "POST",
    body: JSON.stringify({
      enabled: next, confirm: confirmFlag,
      expectedEnabled: f.enabled, expectedVersion: f.version
    })
  }).then(function (data) {
    delete pending[pk];
    // Potvrzený stav bereme z odpovědi serveru, ne z kliknutí.
    if (data.feature) applyConfirmedFeature(p.productId, data.feature);
    lastSyncAt = new Date(); syncStale = false;
    renderFeatures(); renderSync();
    setMsg("Uloženo a potvrzeno serverem: " + f.name + " je " +
      (data.feature && data.feature.enabled ? "zapnuto" : "vypnuto") +
      " (" + lastSyncAt.toLocaleTimeString("cs-CZ") + ").", "ok");
    // Ověření zpětným čtením: rozpor = varování + server vyhrává.
    return api("v1/admin/products").then(function (fresh) {
      var fp = fresh.products.filter(function (x) { return x.productId === p.productId; })[0];
      var ff = fp && fp.features.filter(function (x) { return x.key === f.key; })[0];
      products = fresh.products;
      lastSyncAt = new Date(); syncStale = false;
      renderFeatures(); renderSync(); loadAudit();
      if (ff && data.feature &&
          (ff.enabled !== data.feature.enabled || ff.version !== data.feature.version)) {
        setMsg("Pozor, rozpor: stav funkce " + f.name +
          " se mezitím změnil (souběžná změna). Zobrazen je potvrzený stav ze serveru: " +
          (ff.enabled ? "zapnuto" : "vypnuto") + ".", "err");
      }
    }).catch(function () {
      syncStale = true; renderSync();
      setMsg("Změna funkce " + f.name + " byla uložena, ale ověření zpětným čtením se nezdařilo. Obnovte stránku.", "err");
    });
  }).catch(function (e) {
    // Rollback: neuložená změna mizí, platí potvrzený stav.
    delete pending[pk];
    if (e.data && e.data.feature) applyConfirmedFeature(p.productId, e.data.feature);
    renderFeatures();
    if (e.data && e.data.error === "feature_conflict") {
      lastSyncAt = new Date(); syncStale = false; renderSync();
      setMsg("Pozor, rozpor: funkci " + f.name +
        " mezitím změnil jiný administrátor. Vaše změna se neuložila; zobrazen je potvrzený stav ze serveru.", "err");
      load();
    } else {
      setMsg("Chyba při ukládání funkce " + f.name + ": " + e.message +
        ". Změna se neuložila, platí předchozí potvrzený stav.", "err");
    }
  });
}
function renderFeatures() {
  var filter = document.getElementById("productFilter").value;
  var box = document.getElementById("features");
  box.textContent = "";
  products.filter(function (p) { return !filter || p.productId === filter; })
    .forEach(function (p) {
      box.appendChild(el("h3", p.name + " (" + p.productId + ")"));
      if (!p.features.length) { box.appendChild(el("p", "Žádné funkce.", "muted")); return; }
      p.features.forEach(function (f) {
        var pk = pendingKey(p.productId, f.key);
        var pend = pending[pk];
        var shown = pend ? pend.next : f.enabled;
        var row = el("div", null, "feature" + (pend ? " pending" : ""));
        var grow = el("div", null, "grow");
        var name = el("div", null, "name");
        name.appendChild(document.createTextNode(f.name + " "));
        if (f.sensitive) name.appendChild(el("span", "citlivá", "badge sensitive"));
        if (pend) name.appendChild(el("span", " neuložená změna", "badge pending"));
        grow.appendChild(name);
        if (f.description) grow.appendChild(el("div", f.description, "desc"));
        grow.appendChild(el("div",
          "Potvrzený stav: " + (f.enabled ? "zapnuto" : "vypnuto") +
          " · verze " + (f.version == null ? "—" : f.version) +
          (f.updatedAt ? " · poslední změna " + fmtDate(f.updatedAt) : ""),
          "desc"));
        var state = el("span",
          pend ? "Ukládám…" : (shown ? "Zapnuto" : "Vypnuto"),
          "state " + (shown ? "on" : "off"));
        var btn = el("button", null, "switch");
        btn.type = "button";
        btn.disabled = Boolean(pend) || loading;
        btn.setAttribute("role", "switch");
        btn.setAttribute("aria-checked", shown ? "true" : "false");
        btn.setAttribute("aria-label", f.name + ": potvrzený stav " +
          (f.enabled ? "zapnuto" : "vypnuto") +
          (pend ? ", změna se ukládá" : (f.enabled ? ", vypnout" : ", zapnout")));
        btn.addEventListener("click", function () { toggleFeature(p, f); });
        row.appendChild(grow); row.appendChild(state); row.appendChild(btn);
        box.appendChild(row);
      });
    });
  document.getElementById("featuresBox").hidden = false;
  renderSync();
}
function renderAudit(entries) {
  var list = document.getElementById("featureAudit");
  list.textContent = "";
  var rows = (entries || []).filter(function (a) { return a.action === "feature_toggled"; }).slice(0, 20);
  if (!rows.length) { list.appendChild(el("li", "Zatím žádná změna přepínače.", "muted")); return; }
  rows.forEach(function (a) {
    var d = a.detail || {};
    list.appendChild(el("li",
      fmtDate(a.createdAt) + " · " + (a.productId || "") + " · " + (a.featureKey || "") +
      ": " + (d.from ? "zapnuto" : "vypnuto") + " \u2192 " + (d.to ? "zapnuto" : "vypnuto") +
      (d.version ? " (verze " + d.version + ")" : "")));
  });
}
function loadAudit() {
  return api("v1/admin/audit?limit=100")
    .then(function (data) { renderAudit(data.audit); })
    .catch(function () { /* audit je doplněk, chyba nesmí skrýt přepínače */ });
}

function renderInstallations(list) {
  var labels = ["License ID", "Produkt", "Edice", "Stav", "Verze", "Platforma", "Země", "První vidění", "Naposledy"];
  var rows = document.getElementById("rows");
  rows.textContent = "";
  list.forEach(function (i) {
    var tr = document.createElement("tr");
    var values = [i.licenseId, i.productId, i.edition, null, i.appVersion || "—",
     i.platform || "—", i.country || "—", fmtDate(i.firstSeenAt), fmtDate(i.lastSeenAt)];
    values.forEach(function (v, idx) {
      var td = el("td", v == null ? null : String(v), idx === 0 ? "id" : null);
      td.setAttribute("data-label", labels[idx]);
      if (v == null) td.appendChild(el("span", i.status, "pill" + (i.status === "revoked" ? " revoked" : "")));
      tr.appendChild(td);
    });
    var td = el("td", null, "action");
    var btn = el("button", i.status === "revoked" ? "Obnovit" : "Zneplatnit", i.status === "revoked" ? null : "danger");
    btn.type = "button";
    btn.addEventListener("click", function () {
      var action = i.status === "revoked" ? "restore" : "revoke";
      if (action === "revoke" && !window.confirm("Zneplatnit tento licenční klíč?")) return;
      api("v1/admin/installations/" + encodeURIComponent(i.licenseId) + "/" + action,
        { method: "POST", body: "{}" })
        .then(load).catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
    });
    td.appendChild(btn); tr.appendChild(td);
    rows.appendChild(tr);
  });
  document.getElementById("count").textContent = list.length ? "Zobrazeno: " + list.length : "Zatím žádné instalace.";
  document.getElementById("installationsBox").hidden = false;
}

function load() {
  var filter = document.getElementById("productFilter").value;
  var q = filter ? ("?productId=" + encodeURIComponent(filter)) : "";
  loading = true; renderSync();
  document.getElementById("refresh").disabled = true;
  setMsg("Načítám potvrzený stav…", "");
  return Promise.all([
    api("v1/admin/overview"),
    api("v1/admin/products"),
    api("v1/admin/installations" + q)
  ]).then(function (res) {
    renderOverview(res[0].overview);
    products = res[1].products;
    var select = document.getElementById("productFilter");
    var current = select.value;
    select.textContent = "";
    var all = el("option", "Všechny produkty"); all.value = ""; select.appendChild(all);
    products.forEach(function (p) {
      var o = el("option", p.name + " (" + p.productId + ")"); o.value = p.productId;
      select.appendChild(o);
    });
    select.value = current;
    renderFeatures();
    renderInstallations(res[2].installations);
    lastSyncAt = new Date(); syncStale = false;
    setMsg("Potvrzený stav načten " + lastSyncAt.toLocaleTimeString("cs-CZ") + ".", "ok");
    loadAudit();
  }).catch(function (e) {
    // Chyba sítě: starý potvrzený stav zůstává, ale označený
    // jako možná neaktuální — nikdy se netváří jako čerstvý.
    if (lastSyncAt) syncStale = true;
    if (e.status === 401) { location.assign(base + "admin"); return; }
    setMsg("Chyba: " + e.message +
      (lastSyncAt ? " Zobrazený stav je z " + lastSyncAt.toLocaleTimeString("cs-CZ") +
        " a nemusí být aktuální." : ""), "err");
  }).then(function () {
    loading = false;
    document.getElementById("refresh").disabled = false;
    renderFeatures(); renderSync();
  });
}

document.getElementById("logout").addEventListener("click", function () {
  api("v1/admin/logout", { method: "POST", body: "{}" })
    .catch(function () { /* i při chybě se vrátíme na přihlášení */ })
    .then(function () { location.assign(base + "admin"); });
});
document.getElementById("refresh").addEventListener("click", load);
document.getElementById("productFilter").addEventListener("change", load);
// Nejdřív ověřit session a získat CSRF token + e-mail účtu;
// bez platné session server na /admin vrátí přihlašovací formulář.
api("v1/admin/session").then(function (data) {
  csrfToken = data.csrfToken || null;
  document.getElementById("accountEmail").textContent = data.email || "";
  load();
}).catch(function (e) {
  if (e.status === 401) location.assign(base + "admin");
  else setMsg("Chyba: " + e.message, "err");
});
</script>
</body>
</html>
`;
