// Stránka /cockpit (1.22.61, Jiří 28. 12. 2026
// 22:21 „Musíš mít všechno“): všechny funkce
// Cockpitu v administraci Controlu, sekce zvlášť
// jako Lojza, mobilní mřížka, žádná dlouhá strana.
// Data přes /v1/admin/cockpit, akce jen brána
// Sofie/majitel na serveru, kolegové jen čtení.
import { CONTROL_VERSION } from "./verze.mjs";
export const COCKPIT_HTML = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="color-scheme" content="light dark">
<script>(function(){try{var t=localStorage.getItem("synthesis-control-theme");if(t==="dark"||(t==="system"&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.setAttribute("data-theme","dark");}catch(e){}})();</script>
<title>SYNTHESIS | Control – Cockpit</title>
<style>
:root{color-scheme:light;--bg:#eef6ff;--surface:#fff;--text:#172033;--muted:#5b6577;--border:#dbe4f0;--btnborder:#b9cbe4;--inputborder:#cbd3e1;--accent:#1d4ed8}
:root[data-theme="dark"]{color-scheme:dark;--bg:#0b0f16;--surface:#10151e;--text:#e6edf3;--muted:#9fb0c3;--border:#1e2836;--btnborder:#2a3648;--inputborder:#2a3648;--accent:#58a6ff}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:var(--bg);color:var(--text)}
.themebtn{background:var(--surface);color:var(--text);border:1px solid var(--btnborder)}
main{max-width:760px;margin:0 auto;padding:16px}
h1{font-size:28px;margin:8px 0 4px}h2{font-size:21px;margin:4px 0 10px}
.muted{color:var(--muted)}.card{background:var(--surface);border:1px solid var(--border);border-radius:18px;padding:14px;margin:10px 0;overflow-wrap:anywhere}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:12px 0}
.grid button{min-height:52px;border:1px solid var(--btnborder);border-radius:14px;background:var(--surface);color:var(--text);font-size:15px;font-weight:600;padding:8px;cursor:pointer}
.grid button[aria-pressed="true"]{background:#1d4ed8;color:#fff;border-color:#1d4ed8}
label{display:block;font-weight:600;margin:12px 0 4px}
input,select,textarea{width:100%;min-height:48px;border:1px solid var(--inputborder);border-radius:12px;padding:10px;font-size:16px;background:var(--surface);color:var(--text)}
.save{min-height:52px;width:100%;border:0;border-radius:14px;background:#1d4ed8;color:#fff;font-size:16px;font-weight:700;margin-top:16px;cursor:pointer}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#0f172a;color:#e2e8f0;border-radius:12px;padding:12px;font-size:13px}
.pill{display:inline-block;background:#eef2ff;border-radius:999px;padding:3px 10px;font-size:13px;margin:2px 4px 2px 0}
.pill.ok{background:#dcfce7}.pill.warn{background:#fee2e2}
a{color:var(--accent)}.status{min-height:24px;margin:10px 0;font-weight:600}
.back{display:inline-flex;align-items:center;min-height:44px}
</style></head><body><main>
<a class="back" href="/admin">← Administrace</a>
<p><button type="button" class="themebtn" aria-pressed="false" style="min-height:48px;padding:10px 16px;border-radius:12px;cursor:pointer;font:inherit;font-weight:700">Tmavý vzhled</button></p>
<script>(function(){var b=document.querySelector(".themebtn");function label(){var d=document.documentElement.getAttribute("data-theme")==="dark";b.textContent=d?"Světlý vzhled":"Tmavý vzhled";b.setAttribute("aria-pressed",d?"true":"false");}b.onclick=function(){var d=document.documentElement.getAttribute("data-theme")==="dark";if(d){document.documentElement.removeAttribute("data-theme");try{localStorage.setItem("synthesis-control-theme","light");}catch(e){}}else{document.documentElement.setAttribute("data-theme","dark");try{localStorage.setItem("synthesis-control-theme","dark");}catch(e){}}label();};label();})();</script>
<h1>Cockpit — všechny funkce</h1>
<p class="muted">Server tatovacesta přes naše API: přehled, metriky, logy, úložiště, sítě, účty, služby, kontejnery, terminál, aktualizace, diagnostika, soubory a SSH. Řídicí akce jen přes bránu Sofie s důvodem a auditem. Cockpit je práce projektu Cockpit, naše je napojení a vzhled.</p>
<nav class="grid" id="sections" aria-label="Sekce Cockpitu"></nav>
<div class="status" id="status" role="status">Načítám…</div>
<section id="panel" aria-live="polite"></section>
<p class="muted" style="text-align:center">control/cockpit · ${CONTROL_VERSION}</p>
</main>
<script>
var overview=null, active="prehled", cache={};
var SECTIONS=[["prehled","Přehled"],["metriky","Metriky"],["logy","Logy"],["uloziste","Úložiště"],["site","Sítě"],["ucty","Účty"],["sluzby","Služby"],["kontejnery","Kontejnery / Podman"],["terminal","Terminál"],["aktualizace","Aktualizace"],["diagnostika","Diagnostika"],["soubory","Soubory"],["ssh","SSH"],["akce","Akce a audit"]];
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function status(t){document.getElementById("status").textContent=t}
function csrf(){return fetch("/v1/admin/session").then(function(r){return r.json()}).then(function(j){return j.csrfToken})}
function renderNav(){
  document.getElementById("sections").innerHTML=SECTIONS.map(function(s){
    return '<button type="button" data-section="'+s[0]+'" aria-pressed="'+(s[0]===active)+'">'+esc(s[1])+"</button>";
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-section]"),function(b){
    b.addEventListener("click",function(){active=b.dataset.section;render();});
  });
}
function actionForm(kinds){
  return '<div class="card"><h2>Akce přes bránu Sofie</h2>'+
  '<label>Akce<select id="kind">'+kinds.map(function(k){return '<option>'+esc(k)+"</option>"}).join("")+"</select></label>"+
  '<label>Cíl (název / uživatel / port / cesta v /home /var /opt /srv /etc / záloha / IP / PID)<input id="target" type="text"></label>'+
  '<label>Parametr (příkaz / skupina / veřejný klíč / otisk klíče / klíč=hodnota / text souboru)<textarea id="param" rows="3"></textarea></label>'+
  '<label>Důvod<input id="reason" type="text"></label>'+
  '<label>Destruktivní akce: opiš cíl přesně (cestu, zálohu, IP, otisk klíče, sshd, fail2ban nebo název akce)<input id="confirmTarget" type="text" autocomplete="off"></label>'+
  '<button class="save" id="run" type="button">Odeslat do brány</button></div>';
}
function sha256Hex(buf){
  return crypto.subtle.digest("SHA-256",buf).then(function(h){
    return Array.prototype.map.call(new Uint8Array(h),
      function(b){return b.toString(16).padStart(2,"0")}).join("");
  });
}
function bindAction(){
  var b=document.getElementById("run"); if(!b)return;
  b.addEventListener("click",function(){
    var kind=document.getElementById("kind").value;
    var param=document.getElementById("param").value.trim();
    var target=document.getElementById("target").value.trim();
    if(!target&&kind==="ssh-config-set")target="sshd";
    if(!target&&kind==="fail2ban-set")target="fail2ban";
    if(!target)target="-";
    var params={};
    var prepare=Promise.resolve();
    if(kind==="command")params.command=param;
    else if(kind.indexOf("account-group")===0)params.group=param;
    else if(kind==="ssh-key-add")params.publicKey=param;
    else if(kind==="ssh-key-remove")params.fingerprint=param;
    else if(kind==="ssh-config-set"||kind==="fail2ban-set"){
      var at=param.indexOf("=");
      if(at>0){params.key=param.slice(0,at).trim();
        params.value=param.slice(at+1).trim();}
      if(kind==="fail2ban-set")params.jail="sshd";
    }
    else if(kind.indexOf("fail2ban-")===0&&param)params.jail=param;
    else if(kind==="file-write"){
      var bytes=new TextEncoder().encode(param);
      if(bytes.length>2048){
        status("Text je delší než jeden chunk 2048 B, větší soubor pošli helperem cockpit-file-write.");
        return;
      }
      prepare=sha256Hex(bytes).then(function(sha){
        var bin="";bytes.forEach(function(x){bin+=String.fromCharCode(x)});
        params={offset:0,mode:"truncate",final:true,
          dataBase64:btoa(bin),sha256:sha,
          expectedFileSha256:sha};
      });
    }
    var destructive=(overview.destructiveActions||[])
      .indexOf(kind)>=0;
    var confirmTarget=document.getElementById("confirmTarget").value;
    var expected=kind==="ssh-key-remove"?params.fingerprint
      :(target!=="-"?target:kind);
    if(destructive&&confirmTarget!==expected){
      status("Destruktivní akce: opiš cíl přesně: "+expected);
      return;
    }
    prepare.then(function(){return csrf()}).then(function(t){
      return fetch("/v1/admin/cockpit/akce",{method:"POST",
        headers:{"content-type":"application/json","x-csrf-token":t},
        body:JSON.stringify({kind:kind,target:target,
          params:params,
          reason:document.getElementById("reason").value,
          confirm:destructive,confirmTarget:confirmTarget})});
    }).then(function(r){return r.json()}).then(function(j){
      status(j.ok?"Akce "+j.action.id+" čeká na most (do minuty), výsledek v Akcích a auditu.":("Chyba: "+(j.message||j.error)));
    });
  });
}
function kindsFor(){
  if(active==="sluzby")return["service-status","restart-service","service-start","service-stop","service-enable","service-disable"];
  if(active==="kontejnery")return["container-logs","container-inspect","container-stats","restart-container","container-start","container-stop","container-remove"];
  if(active==="ucty")return["account-create","account-lock","account-unlock","account-group-add","account-group-remove","account-delete"];
  if(active==="site")return["firewall-status","firewall-allow","firewall-deny"];
  if(active==="uloziste")return["storage-du"];
  if(active==="logy")return["logs-query"];
  if(active==="aktualizace")return["updates-check","rollback-list","deploy-rollback","updates-apply"];
  if(active==="soubory")return["file-list","file-stat","file-read","file-write","file-delete"];
  if(active==="ssh")return["ssh-status","ssh-config-get","ssh-config-set","ssh-sessions","ssh-session-kill","ssh-keys-list","ssh-key-add","ssh-key-remove","fail2ban-status","fail2ban-set","fail2ban-ban","fail2ban-unban"];
  if(active==="diagnostika")return["diagnostics-run","host-reboot","host-shutdown"];
  if(active==="terminal")return["command"];
  return[];
}
function render(){
  renderNav();
  var panel=document.getElementById("panel");
  if(active==="akce"){
    var rows=(overview.recentActions||[]).map(function(a){
      return '<div class="card"><span class="pill">'+esc(a.state)+"</span> <b>"+esc(a.kind)+"</b> "+esc(a.target)+"<br><span class=muted>"+esc(a.created_at)+" · "+esc(a.created_by)+" · "+esc(a.reason)+"</span>"+(a.result?"<pre>"+esc(a.result)+"</pre>":"")+"</div>";
    }).join("");
    panel.innerHTML="<h2>Akce a audit</h2>"+(rows||'<p class="muted">Zatím žádné akce.</p>');
    status("Most "+(overview.bridge.alive?"živý":"nehlásí se")+", poslední snapshot "+(overview.bridge.lastSnapshotAt||"—"));
    return;
  }
  if(active==="terminal"){
    panel.innerHTML="<h2>Terminál</h2><p class=muted>Neinteraktivní příkaz na serveru přes bránu Sofie, výstup se vrátí do Akcí a auditu. Příkaz napiš do pole Příkaz.</p>"+actionForm(["command"]);
    bindAction(); status(""); return;
  }
  var data=cache[active];
  var kinds=kindsFor();
  var hint=active==="soubory"?'<p class="muted">Cesty jen v /home, /var, /opt, /srv (čtení i /etc), chunk 2048 B se SHA-256, citlivé soubory (.env, klíče, .ssh) se nečtou. Mazání je destruktivní: opiš cestu.</p>'
    :active==="ssh"?'<p class="muted">Parametr sshd jako klíč=hodnota (port, permitrootlogin, passwordauthentication, pubkeyauthentication, maxauthtries, clientaliveinterval…), fail2ban stejně (maxretry, findtime, bantime). Veřejné klíče se vypisují jen otiskem, odebrání potvrdíš opsáním otisku.</p>':"";
  panel.innerHTML="<h2>"+esc(SECTIONS.filter(function(s){return s[0]===active})[0][1])+"</h2>"+hint+
    (data?'<div class="card"><pre>'+esc(JSON.stringify(data.data,null,1))+"</pre><p class=muted>Snapshot "+esc(data.receivedAt||"—")+"</p></div>"
        :'<p class="muted">Načítám sekci…</p>')+
    (kinds.length?actionForm(kinds):"");
  bindAction();
  if(!data){
    fetch("/v1/admin/cockpit/sekce/"+active).then(function(r){return r.json()})
    .then(function(j){cache[active]=j.section;render();});
  }
  status("Most "+(overview.bridge.alive?"živý":"nehlásí se"));
}
fetch("/v1/admin/cockpit").then(function(r){return r.json()}).then(function(j){
  overview=j.cockpit; render();
}).catch(function(){status("Nepodařilo se načíst Cockpit.");});
</script></body></html>`;
