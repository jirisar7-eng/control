// Stránka /trezor/ (1.21.1): oba trezory v Controlu —
// Naše Synthesis i Třetí strany, AI zvlášť, osobní Jiřího
// zvlášť. Režimy Pro lidi / Pro AI: AI trezor a karty AI
// v Pro AI, osobní část jen majiteli v Pro lidi. Mobil,
// prostá čeština. Hodnota jen majiteli po step-up
// ověření a varování, krátce, s auditem.
import { CONTROL_VERSION } from "./verze.mjs";
export const TREZOR_HTML = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Trezor · Synthesis Control</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#f6f7fb;color:#172033}
main{max-width:860px;margin:0 auto;padding:16px}
h1{font-size:28px;margin:8px 0 4px}.muted{color:#5b6577}
.rezim{display:flex;gap:8px;margin:14px 0}
.rezim button{flex:1;min-height:56px;border-radius:16px;border:1px solid #d5dae6;background:#fff;font-size:17px;font-weight:700}
.rezim button[aria-pressed="true"]{background:#1d4ed8;color:#fff}
.rezim small{display:block;font-weight:600;font-size:12px;opacity:.85}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
.tabs button{min-height:44px;border-radius:999px;border:1px solid #d5dae6;background:#fff;padding:8px 14px;font-weight:700}
.tabs button[aria-pressed="true"]{background:#172033;color:#fff}
.card{background:#fff;border:1px solid #e2e6f0;border-radius:18px;padding:14px;margin:10px 0}
.card h3{margin:0 0 6px;font-size:18px}
.pill{display:inline-block;background:#eef2ff;border-radius:999px;padding:2px 10px;font-size:13px;margin:2px 4px 2px 0}
input,select,textarea{width:100%;min-height:44px;border:1px solid #cbd3e1;border-radius:12px;padding:10px;font-size:16px;margin:4px 0 10px}
button.act{min-height:44px;border-radius:12px;border:0;background:#1d4ed8;color:#fff;padding:10px 16px;font-weight:700;margin:4px 6px 4px 0}
button.ghost{background:#fff;color:#172033;border:1px solid #cbd3e1}
.warn{background:#fff7ed;border:1px solid #fdba74;border-radius:14px;padding:12px}
.value{word-break:break-all;background:#172033;color:#fff;border-radius:12px;padding:12px;font-family:monospace}
label{font-weight:700;font-size:14px}
.back{display:inline-flex;align-items:center;min-height:44px}
</style></head><body><main>
<a class="back" href="/admin">← Administrace</a>
<h1>Trezor</h1>
<p class="muted">Naše Synthesis i třetí strany na jednom místě, AI zvlášť. Hodnoty se v seznamu nikdy nezobrazují.</p>
<div class="rezim" role="group" aria-label="Režim: pro lidi, nebo pro AI">
<button type="button" data-mode="lide" aria-pressed="true">Pro lidi<small>naše, třetí strany, osobní</small></button>
<button type="button" data-mode="ai" aria-pressed="false">Pro AI<small>AI trezor a karty AI</small></button>
</div>
<div id="status" class="muted">Načítám seznam…</div>
<section id="parts"></section>
<label for="q">Hledat podle názvu, vlastníka, projektu nebo vydavatele</label>
<input id="q" type="search" placeholder="Hledat bez hodnot…">
<section id="entries"></section>
<section id="cards"></section>
<section class="card"><h3>Nový záznam</h3>
<label for="f-part">Část</label><select id="f-part" required><option value="treti" selected>Třetí strany</option><option value="nase">Naše Synthesis</option><option value="osobni">Osobní Jiřího</option></select>
<label for="f-cat">Kategorie</label><select id="f-cat" required><option value="cizi-api" selected>API klíč</option><option value="externi">Externí služby</option><option value="dodavatele">Dodavatelé</option></select>
<label>Název</label><input id="f-name" value="GEMINI_API_KEY">
<label>Vlastník / kolega</label><input id="f-owner" value="Jiří">
<label>Projekt</label><input id="f-project" value="Chat">
<label>Vydavatel (u třetích stran)</label><input id="f-issuer" value="Gemini">
<label>Účel</label><input id="f-purpose" value="Živý model AI v komunitě chatu">
<label>Hodnota</label><input id="f-value" type="password" autocomplete="off">
<button class="act" id="add" type="button">Uložit do trezoru</button><p id="add-msg" role="alert" aria-live="polite"></p>
<p class="muted">Sofie jen zapisuje, hodnotu zpět nečte. Majitel hodnotu uvidí jen po ověření.</p>
</section>
<p class="muted" style="text-align:center">control/trezor · ${CONTROL_VERSION} · otisk, heslo záloha</p>
</main>
<script>
if(window.caches)caches.keys().then(function(k){k.forEach(function(x){caches.delete(x)})}).catch(function(){});if(navigator.serviceWorker)navigator.serviceWorker.getRegistrations().then(function(r){r.forEach(function(x){x.unregister()})}).catch(function(){});
window.onerror=function(m){var e=document.getElementById('status');if(e)e.textContent='Chyba stránky: '+m+' — obnov stránku.'};
var data=null, mode="lide", part="nase", stepUp=null;
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fetchT(url,opts,ms){opts=opts||{};var c=("AbortController" in window)?new AbortController():null;if(c)opts.signal=c.signal;var t=c?setTimeout(function(){c.abort()},ms||10000):null;return fetch(url,opts).then(function(r){if(t)clearTimeout(t);return r},function(e){if(t)clearTimeout(t);throw new Error(e&&e.name==="AbortError"?"server neodpovídá (timeout)":(e&&e.message)||"síťová chyba")})}
function csrf(){return fetchT("/v1/admin/session",{credentials:"same-origin",cache:"no-store"},8000).then(function(r){return r.json()}).then(function(j){return j.csrfToken})}
function api(path,opts){opts=opts||{};return csrf().then(function(t){
  opts.headers=Object.assign({"content-type":"application/json","x-csrf-token":t||""},opts.headers||{});
  opts.credentials="same-origin";opts.cache="no-store";return fetchT(path,opts,15000).then(function(r){return r.json().catch(function(){throw new Error("server vrátil neplatnou odpověď ("+r.status+")")}).then(function(j){if(!r.ok)throw new Error(j.message||j.error||("chyba "+r.status));return j})});
})}
function visibleParts(){
  if(mode==="ai")return data.parts.filter(function(p){return p.id==="nase"});
  return data.parts;
}
function render(){
  if(!data)return;
  document.querySelectorAll("[data-mode]").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.mode===mode?"true":"false")});
  var parts=visibleParts();
  if(!parts.some(function(p){return p.id===part}))part=parts[0].id;
  document.getElementById("parts").innerHTML='<div class="tabs">'+parts.map(function(p){
    return '<button type="button" data-part="'+p.id+'" aria-pressed="'+(p.id===part)+'">'+esc(p.label)+' ('+(data.counts.byPart[p.id]||0)+')</button>'}).join("")+"</div>";
  document.querySelectorAll("[data-part]").forEach(function(b){b.onclick=function(){part=b.dataset.part;render()}});
  var q=document.getElementById("q").value.toLowerCase();
  var rows=data.entries.filter(function(e){
    if(e.part!==part)return false;
    if(mode==="ai"&&e.category!=="ai")return false;
    if(!q)return true;
    return [e.name,e.ownerName,e.colleagueName,e.projectId,e.issuer,e.purpose].join(" ").toLowerCase().indexOf(q)>=0;
  });
  document.getElementById("entries").innerHTML=rows.length?rows.map(function(e){
    return '<article class="card"><h3>'+esc(e.name)+'</h3>'+
    '<span class="pill">'+esc(e.partLabel)+'</span><span class="pill">'+esc(e.categoryLabel)+'</span>'+
    '<span class="pill">'+esc(e.status==="active"?"aktivní":"odvolané")+'</span>'+
    (e.colleagueName?'<p>Kolega: '+esc(e.colleagueName)+'</p>':"")+
    (e.projectId?'<p>Projekt: '+esc(e.projectId)+'</p>':"")+
    (e.issuer?'<p>Vydavatel: '+esc(e.issuer)+'</p>':"")+
    (e.purpose?'<p>Účel: '+esc(e.purpose)+'</p>':"")+
    '<p class="muted">Vznik '+esc(e.createdAt||"")+(e.rotatedAt?' · rotace '+esc(e.rotatedAt):"")+(e.lastUsedAt?' · poslední použití '+esc(e.lastUsedAt):"")+'</p>'+
    (data.isOwner&&e.status==="active"?'<button class="act" data-reveal="'+e.id+'" type="button">Zobrazit hodnotu</button>':"")+
    (data.canWrite&&e.status==="active"?'<button class="act ghost" data-rotate="'+e.id+'" type="button">Rotovat</button><button class="act ghost" data-revoke="'+e.id+'" type="button">Odvolat</button>':"")+
    '<div id="v-'+e.id+'"></div></article>'}).join("")
    :'<div class="card">V této části zatím nic není.</div>';
  document.querySelectorAll("[data-reveal]").forEach(function(b){b.onclick=function(){reveal(b.dataset.reveal)}});
  document.querySelectorAll("[data-rotate]").forEach(function(b){b.onclick=function(){rotate(b.dataset.rotate)}});
  document.querySelectorAll("[data-revoke]").forEach(function(b){b.onclick=function(){revoke(b.dataset.revoke)}});
  var cards=document.getElementById("cards");
  if(mode!=="ai"){cards.innerHTML="";return}
  cards.innerHTML="<h2>Karty AI</h2>"+(data.aiCards||[]).map(function(c){
    return '<article class="card"><h3>'+esc(c.name)+'</h3>'+
    '<span class="pill">'+esc(c.roleLabel||c.role||"kolega")+'</span>'+
    '<span class="pill">'+esc(c.status)+'</span>'+
    (c.email?'<p>E-mail: '+esc(c.email)+'</p>':"")+
    (c.accounts&&c.accounts.length?'<p>Účty: '+c.accounts.map(function(a){return esc(a.service+" "+a.login)}).join(", ")+'</p>':"")+
    '<p>Tokeny a klíče: '+c.keys.length+'</p>'+
    c.keys.map(function(k){return '<span class="pill">'+esc(k.name)+' · '+esc(k.categoryLabel)+'</span>'}).join("")+
    '<p class="muted">Poslední aktivita: '+esc(c.lastActivity||"neznámá")+' · úspěchů: '+(c.stats?c.stats.total:0)+' · odznaků: '+(c.stats?c.stats.badges:0)+'</p></article>'}).join("");
}
function load(attempt){
  attempt=attempt||0;
  document.getElementById("status").textContent="Načítám seznam…";
  return fetchT("/v1/admin/trezor?ts="+Date.now(),{credentials:"same-origin",cache:"no-store"},10000).then(function(r){
    return r.json().catch(function(){throw new Error("server vrátil neplatnou odpověď ("+r.status+")")}).then(function(j){
      if(!r.ok||!j.ok)throw new Error(j.message||j.error||("chyba "+r.status));
      return j;});
  }).then(function(j){
    data=j;
    document.getElementById("status").textContent="Záznamů celkem: "+data.counts.total+(data.available?"":" · trezor není nastavený na serveru");
    var fp=document.getElementById("f-part"),prev=fp.value;
    fp.innerHTML=data.parts.map(function(p){return '<option value="'+p.id+'">'+esc(p.label)+'</option>'}).join("");
    if(data.parts.some(function(p){return p.id===prev}))fp.value=prev;
    fillCats();render();return data;
  }).catch(function(e){
    if(attempt<1)return new Promise(function(res){setTimeout(res,800)}).then(function(){return load(attempt+1)});
    document.getElementById("status").innerHTML="Seznam se nepodařilo načíst: "+esc(e.message)+' <button type="button" id="retry-load">Zkusit znovu</button> Nový záznam můžeš uložit i tak.';
    var b=document.getElementById("retry-load");if(b)b.onclick=function(){load()};
    fillCats();throw e;
  });
}
var fallbackCats={treti:[{id:"cizi-api",label:"API klíč"},{id:"externi",label:"Externí služby"},{id:"dodavatele",label:"Dodavatelé"}],nase:[{id:"projekty",label:"Projekty a API klíče"},{id:"ai",label:"AI kolegové (AI trezor)"},{id:"servery",label:"Servery a hosting"},{id:"posta",label:"Pošta"},{id:"databaze",label:"Databáze"}],osobni:[{id:"osobni",label:"Osobní"}]};
function fillCats(){
  var p=document.getElementById("f-part").value||"treti";
  var cats=(data&&data.categories&&data.categories[p])||fallbackCats[p]||fallbackCats.treti;
  var prev=document.getElementById("f-cat").value;
  document.getElementById("f-cat").innerHTML=cats.map(function(c){return '<option value="'+c.id+'">'+esc(c.label)+'</option>'}).join("");
  document.getElementById("f-cat").value=cats.some(function(c){return c.id===prev})?prev:(p==="treti"?"cizi-api":cats[0].id);
}
document.getElementById("f-part").onchange=fillCats;
document.getElementById("q").oninput=render;
document.querySelectorAll("[data-mode]").forEach(function(b){b.onclick=function(){mode=b.dataset.mode;localStorage.setItem("synthesis-control-rezim",mode);render()}});
if(localStorage.getItem("synthesis-control-rezim")==="ai")mode="ai";
function b64uToBuf(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";var bin=atob(s),b=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b.buffer}
function bufToB64u(buf){var b=new Uint8Array(buf),bin="";b.forEach(function(x){bin+=String.fromCharCode(x)});return btoa(bin).replace(/\\+/g,"-").replace(/\\\//g,"_").replace(/=+$/,"")}
function passwordStepUp(){
  var pw=prompt("Záložní ověření majitele heslem do Controlu. Hodnota se ukáže krátce a zobrazení se zapíše do auditu.");
  if(!pw)return Promise.reject(new Error("zrušeno"));
  return api("/v1/admin/trezor/step-up",{method:"POST",body:JSON.stringify({password:pw})});
}
function fingerprintStepUp(){
  if(!window.PublicKeyCredential||!navigator.credentials)return Promise.reject(new Error("otisk není dostupný"));
  return api("/v1/admin/trezor/webauthn/auth-options",{method:"POST",body:"{}"}).then(function(o){
    if(!o.hasCredentials){
      if(!confirm("Nejdřív si na tomto zařízení zaregistruj otisk pro trezor. Jednou zadáš heslo, potom už bude stačit otisk."))throw new Error("registrace zrušena");
      var pw=prompt("Heslo majitele pro registraci otisku:");
      if(!pw)throw new Error("zrušeno");
      return api("/v1/admin/trezor/webauthn/register-options",{method:"POST",body:JSON.stringify({password:pw})}).then(function(r){
        return navigator.credentials.create({publicKey:{challenge:b64uToBuf(r.challenge),rp:r.rp,user:{id:b64uToBuf(r.user.id),name:r.user.name,displayName:r.user.displayName},pubKeyCredParams:r.pubKeyCredParams,authenticatorSelection:r.authenticatorSelection,timeout:r.timeout,attestation:r.attestation}});
      }).then(function(cred){
        return api("/v1/admin/trezor/webauthn/register-verify",{method:"POST",body:JSON.stringify({credential:{id:cred.id,response:{clientDataJSON:bufToB64u(cred.response.clientDataJSON),attestationObject:bufToB64u(cred.response.attestationObject)}}})});
      }).then(function(){return fingerprintStepUp()});
    }
    return navigator.credentials.get({publicKey:{challenge:b64uToBuf(o.challenge),rpId:o.rpId,allowCredentials:o.allowCredentials.map(function(c){return{id:b64uToBuf(c.id),type:c.type}}),userVerification:"required",timeout:o.timeout}}).then(function(cred){
      return api("/v1/admin/trezor/webauthn/auth-verify",{method:"POST",body:JSON.stringify({credential:{id:cred.id,response:{clientDataJSON:bufToB64u(cred.response.clientDataJSON),authenticatorData:bufToB64u(cred.response.authenticatorData),signature:bufToB64u(cred.response.signature)}}})});
    });
  });
}
function ensureStepUp(){
  if(stepUp)return Promise.resolve(stepUp);
  return fingerprintStepUp().catch(function(e){
    if(e&&e.message==="zrušeno")throw e;
    return passwordStepUp();
  }).then(function(j){stepUp=j.stepUpToken;setTimeout(function(){stepUp=null},5*60*1000);return stepUp});
}
function reveal(id){
  if(!confirm("Varování: hodnota tajemství se zobrazí na obrazovce. Pokračovat?"))return;
  ensureStepUp().then(function(t){
    return api("/v1/admin/trezor/"+id+"/reveal",{method:"POST",body:JSON.stringify({stepUpToken:t})});
  }).then(function(j){
    var box=document.getElementById("v-"+id);
    box.innerHTML='<div class="warn">Hodnota se za 30 sekund skryje.</div><div class="value">'+esc(j.value)+'</div>';
    setTimeout(function(){box.innerHTML=""},30000);
  }).catch(function(e){alert(e.message)});
}
function rotate(id){
  var v=prompt("Nová hodnota po rotaci. Stará přestane platit okamžitě.");
  if(!v)return;
  api("/v1/admin/trezor/"+id+"/rotate",{method:"POST",body:JSON.stringify({value:v})}).then(load).catch(function(e){alert(e.message)});
}
function revoke(id){
  if(!confirm("Odvolat záznam? Hodnota se smaže, historie zůstane v auditu."))return;
  api("/v1/admin/trezor/"+id+"/revoke",{method:"POST",body:"{}"}).then(load).catch(function(e){alert(e.message)});
}
document.getElementById("add").onclick=function(){
  var msg=document.getElementById("add-msg");msg.textContent="";
  var required=[["f-part","Vyber část."],["f-cat","Vyber kategorii."],["f-name","Vyplň název."],["f-value","Vyplň hodnotu."]];
  for(var i=0;i<required.length;i++){var el=document.getElementById(required[i][0]);if(!el.value.trim()){msg.textContent=required[i][1];msg.style.color="#b91c1c";msg.style.fontWeight="700";el.focus();return;}}
  var btn=document.getElementById("add");btn.disabled=true;msg.style.color="";msg.textContent="Ukládám…";
  var body={part:document.getElementById("f-part").value,category:document.getElementById("f-cat").value,
    name:document.getElementById("f-name").value,ownerName:document.getElementById("f-owner").value,
    colleagueName:document.getElementById("f-owner").value,projectId:document.getElementById("f-project").value,
    issuer:document.getElementById("f-issuer").value,purpose:document.getElementById("f-purpose").value,
    value:document.getElementById("f-value").value};
  api("/v1/admin/trezor",{method:"POST",body:JSON.stringify(body)}).then(function(j){
    var savedName=(j&&j.entry&&j.entry.name)||body.name;
    document.getElementById("f-value").value="";btn.disabled=false;msg.style.color="#15803d";msg.style.fontWeight="700";
    msg.textContent="Uloženo do trezoru: "+savedName+". Ověřuju v seznamu…";
    return load().then(function(d){
      var found=d&&d.entries&&d.entries.some(function(e){return e.name===savedName});
      msg.textContent=found?("Uloženo a ověřeno v seznamu: "+savedName+"."):("Uloženo: "+savedName+". V seznamu se zatím neukázal, obnov stránku.");
    }).catch(function(){msg.textContent="Uloženo do trezoru: "+savedName+". Seznam se teď nenačetl, záznam je uložený.";});
  }).catch(function(e){btn.disabled=false;msg.style.color="#b91c1c";msg.style.fontWeight="700";msg.textContent="Uložení se nepodařilo: "+e.message;});
};
load();
</script></body></html>`;

// Jednorázový odkaz do trezoru (1.22.37): stránka pro
// majitele, mobilní, prostá čeština. Kód odkazu se do
// stránky, chyb ani hlášek nikdy nevypisuje; formulář
// posílá na stejnou adresu a hodnotu po odeslání maže.
const escVaultLink = (s) => String(s ?? "")
  .replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;",
    ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function vaultLinkPage(row) {
  const head = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="color-scheme" content="light dark">
<title>Zadat tajemství do trezoru · SYNTHESIS | Control</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#f6f7fb;color:#172033}
main{max-width:560px;margin:0 auto;padding:20px 16px}
h1{font-size:26px;margin:8px 0}.muted{color:#5b6577}
.card{background:#fff;border:1px solid #e2e6f0;border-radius:18px;padding:18px;margin:14px 0}
label{font-weight:700;font-size:15px;display:block;margin-top:12px}
input{width:100%;min-height:52px;border:1px solid #cbd3e1;border-radius:12px;padding:12px;font-size:17px;margin:6px 0 4px;background:#fff;color:#172033}
button{width:100%;min-height:56px;border-radius:14px;border:0;background:#1d4ed8;color:#fff;font-size:18px;font-weight:700;margin-top:16px}
button:disabled{opacity:.55}.err{color:#b91c1c;font-weight:700}.ok{color:#15803d;font-weight:700}
@media (prefers-color-scheme:dark){body{background:#0f1420;color:#e8ecf6}.card{background:#171e2e;border-color:#2a3448}.muted{color:#a7b0c2}input{background:#0f1420;color:#e8ecf6;border-color:#2a3448}}
</style></head><body><main>
<p class="muted">SYNTHESIS | Control · Trezor</p>`;
  if (!row || row.status !== "pending") {
    return head + `<h1>Odkaz už neplatí</h1>
<div class="card"><p>Tenhle jednorázový odkaz už byl použitý,
vypršel, nebo neexistuje. Nic se neuložilo.</p>
<p class="muted">Požádej Sofii o nový odkaz. Hodnotu tajemství
nikdy neposílej do chatu.</p></div>
</main></body></html>`;
  }
  return head + `<h1>Zadat tajemství do trezoru</h1>
<div class="card">
<p><strong>${escVaultLink(row.name)}</strong></p>
<p class="muted">Účel: ${escVaultLink(row.purpose)}</p>
<p class="muted">Hodnota půjde šifrovaně rovnou do trezoru.
Sofie ji neuvidí. Odkaz platí jen jednou, po uložení
přestane fungovat.</p>
<form id="f" autocomplete="off">
<label for="username">Uživatelské jméno (nepovinné)</label>
<input id="username" type="text" autocomplete="username"
  maxlength="120">
<label for="value">Hodnota tajemství</label>
<input id="value" type="password" autocomplete="new-password"
  maxlength="8192" required>
<button id="send" type="submit">Uložit do trezoru</button>
<p id="msg" role="status"></p>
</form></div>
<script>
var form=document.getElementById("f"),msg=document.getElementById("msg"),
btn=document.getElementById("send");
form.addEventListener("submit",function(ev){
  ev.preventDefault();
  var value=document.getElementById("value").value;
  var username=document.getElementById("username").value;
  if(!value){msg.className="err";msg.textContent="Zadej hodnotu tajemství.";return;}
  btn.disabled=true;msg.className="muted";msg.textContent="Ukládám…";
  fetch(location.pathname,{method:"POST",
    headers:{"content-type":"application/json"},
    body:JSON.stringify({value:value,username:username})})
  .then(function(r){return r.json().catch(function(){return{}}).then(function(d){return{status:r.status,d:d}})})
  .then(function(x){
    document.getElementById("value").value="";
    if(x.status>=200&&x.status<300&&x.d.ok){
      form.innerHTML='<p class="ok">Hotovo. Hodnota je uložená v trezoru a odkaz přestal platit.</p>';
    }else{
      btn.disabled=false;msg.className="err";
      msg.textContent=x.status===410?"Odkaz už neplatí. Požádej Sofii o nový."
        :"Uložení se nepodařilo. Zkus to prosím znovu, hodnotu nikam jinam neposílej.";
    }
  }).catch(function(){
    document.getElementById("value").value="";
    btn.disabled=false;msg.className="err";
    msg.textContent="Uložení se nepodařilo. Zkus to prosím znovu, hodnotu nikam jinam neposílej.";
  });
});
</script>
</main></body></html>`;
}
