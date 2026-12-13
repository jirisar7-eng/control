// Jednostránková administrace. Žádný externí zdroj; token se drží jen
// v sessionStorage prohlížeče administrátora a posílá se v hlavičce.
export const ADMIN_HTML = `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Synthesis Control — administrace</title>
<style>
  :root { color-scheme: light dark; font-family: system-ui, sans-serif; }
  body { margin: 0 auto; max-width: 1100px; padding: 16px; line-height: 1.45; }
  h1 { font-size: 1.4rem; } h2 { font-size: 1.1rem; margin-top: 28px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .cards { display: flex; flex-wrap: wrap; gap: 12px; }
  .card { border: 1px solid #8886; border-radius: 10px; padding: 12px 16px; min-width: 150px; }
  .card b { display: block; font-size: 1.5rem; }
  table { border-collapse: collapse; width: 100%; font-size: .9rem; }
  th, td { border-bottom: 1px solid #8885; padding: 6px 8px; text-align: left; word-break: break-all; }
  input, select, button { font: inherit; padding: 8px 10px; border-radius: 8px; }
  button { cursor: pointer; }
  .muted { opacity: .75; } .err { color: #c0392b; } .ok { color: #1e8449; }
  .scroll { overflow-x: auto; }
</style>
</head>
<body>
<h1>Synthesis Control — administrace</h1>
<p class="muted">Aktivní licenční klíče jsou pseudonymní instalace. Neobsahují jméno, adresu, polohu ani údaje dítěte.</p>

<form id="tokenForm" class="row">
  <label for="token">Admin token</label>
  <input id="token" type="password" autocomplete="off" size="36" required>
  <button type="submit">Připojit</button>
  <button type="button" id="forget">Zapomenout token</button>
  <button type="button" id="refresh">Obnovit</button>
</form>
<p id="msg" role="status"></p>

<section id="overview" hidden>
  <h2>Přehled</h2>
  <div class="cards" id="cards"></div>
</section>

<section id="featuresBox" hidden>
  <h2>Funkce produktu</h2>
  <div class="row">
    <label for="productFilter">Produkt</label>
    <select id="productFilter"><option value="">Všechny produkty</option></select>
  </div>
  <div id="features"></div>
</section>

<section id="installationsBox" hidden>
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

<script>
"use strict";
var base = location.pathname.replace(/\\/admin\\/?$/, "/");
var tokenInput = document.getElementById("token");
var msg = document.getElementById("msg");
tokenInput.value = sessionStorage.getItem("controlAdminToken") || "";

function setMsg(text, cls) { msg.textContent = text; msg.className = cls || ""; }
function api(path, options) {
  options = options || {};
  options.headers = Object.assign(
    { "x-control-admin-token": sessionStorage.getItem("controlAdminToken") || "" },
    options.headers || {}
  );
  if (options.body) options.headers["content-type"] = "application/json";
  return fetch(base + path, options).then(function (r) {
    return r.json().catch(function () { return { ok: false, error: "bad_response" }; })
      .then(function (data) {
        if (!r.ok || !data.ok) throw new Error(data.error || ("HTTP " + r.status));
        return data;
      });
  });
}
function el(tag, text) { var n = document.createElement(tag); n.textContent = text; return n; }
function fmtDate(iso) { return iso ? new Date(iso).toLocaleString("cs-CZ") : "—"; }

var products = [];

function renderOverview(o) {
  var cards = document.getElementById("cards");
  cards.textContent = "";
  [["Produktů", o.products], ["Instalací celkem", o.installationsTotal],
   ["Aktivních za 30 dní", o.installationsActive30d]].forEach(function (pair) {
    var card = document.createElement("div"); card.className = "card";
    card.appendChild(el("b", String(pair[1]))); card.appendChild(el("span", pair[0]));
    cards.appendChild(card);
  });
  document.getElementById("overview").hidden = false;
}

function renderFeatures() {
  var filter = document.getElementById("productFilter").value;
  var box = document.getElementById("features");
  box.textContent = "";
  products.filter(function (p) { return !filter || p.productId === filter; })
    .forEach(function (p) {
      box.appendChild(el("h3", p.name + " (" + p.productId + ")"));
      if (!p.features.length) { box.appendChild(el("p", "Žádné funkce.")); return; }
      p.features.forEach(function (f) {
        var row = document.createElement("div"); row.className = "row";
        var label = el("span", f.name + " [" + f.key + "]" + (f.sensitive ? " — citlivá" : ""));
        var btn = el("button", f.enabled ? "Zapnuto — vypnout" : "Vypnuto — zapnout");
        btn.type = "button";
        btn.addEventListener("click", function () {
          var next = !f.enabled;
          var confirmFlag = false;
          if (f.sensitive) {
            if (!window.confirm("Citlivá funkce „" + f.name + "“: opravdu " +
                (next ? "zapnout" : "vypnout") + "?")) return;
            confirmFlag = true;
          }
          api("v1/admin/products/" + encodeURIComponent(p.productId) +
              "/features/" + encodeURIComponent(f.key), {
            method: "POST",
            body: JSON.stringify({ enabled: next, confirm: confirmFlag })
          }).then(load).catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
        });
        row.appendChild(label); row.appendChild(btn);
        if (f.description) row.appendChild(el("span", f.description));
        box.appendChild(row);
      });
    });
  document.getElementById("featuresBox").hidden = false;
}

function renderInstallations(list) {
  var rows = document.getElementById("rows");
  rows.textContent = "";
  list.forEach(function (i) {
    var tr = document.createElement("tr");
    [i.licenseId, i.productId, i.edition, i.status, i.appVersion || "—",
     i.platform || "—", i.country || "—", fmtDate(i.firstSeenAt), fmtDate(i.lastSeenAt)
    ].forEach(function (v) { tr.appendChild(el("td", String(v))); });
    var td = document.createElement("td");
    var btn = el("button", i.status === "revoked" ? "Obnovit" : "Zneplatnit");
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
  document.getElementById("count").textContent = "Zobrazeno: " + list.length;
  document.getElementById("installationsBox").hidden = false;
}

function load() {
  var filter = document.getElementById("productFilter").value;
  var q = filter ? ("?productId=" + encodeURIComponent(filter)) : "";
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
    setMsg("Načteno " + new Date().toLocaleTimeString("cs-CZ") + ".", "ok");
  }).catch(function (e) {
    setMsg("Chyba: " + e.message + " (zkontroluj admin token)", "err");
  });
}

document.getElementById("tokenForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  sessionStorage.setItem("controlAdminToken", tokenInput.value);
  load();
});
document.getElementById("forget").addEventListener("click", function () {
  sessionStorage.removeItem("controlAdminToken");
  tokenInput.value = "";
  setMsg("Token zapomenut.");
});
document.getElementById("refresh").addEventListener("click", load);
document.getElementById("productFilter").addEventListener("change", load);
if (tokenInput.value) load();
</script>
</body>
</html>
`;
