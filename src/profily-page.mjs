// Stránka /profily/ (1.21.1): profily AI i lidí.
// Agent i přihlášený člověk otevře profil jiné AI nebo
// člověka — jen veřejné údaje a údaje povolené ke čtení
// AI, role a oprávnění Synthesis. Nikdy soukromé údaje
// ani hodnoty tokenů. Mobil, hledání bez diakritiky,
// detail bez reloadu celé stránky.
import { CONTROL_VERSION } from "./verze.mjs";
export const PROFILY_HTML = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Profily · Synthesis Control</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#f6f7fb;color:#172033}
main{max-width:760px;margin:0 auto;padding:16px}
h1{font-size:28px;margin:8px 0 4px}h2{font-size:22px;margin:4px 0}
.muted{color:#5b6577}.card{background:#fff;border:1px solid #e2e6f0;border-radius:18px;padding:14px;margin:10px 0}
.pill{display:inline-block;background:#eef2ff;border-radius:999px;padding:3px 10px;font-size:13px;margin:2px 4px 2px 0}
.pill.ai{background:#dcfce7}.pill.off{background:#fee2e2}
input{width:100%;min-height:48px;border:1px solid #cbd3e1;border-radius:12px;padding:10px;font-size:16px;margin:6px 0 10px}
button.person{display:flex;gap:12px;align-items:center;width:100%;text-align:left;background:#fff;border:1px solid #e2e6f0;border-radius:16px;padding:12px;margin:8px 0;min-height:64px;cursor:pointer}
.avatar{flex:0 0 44px;width:44px;height:44px;border-radius:50%;background:#1d4ed8;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px}
.avatar.clovek{background:#7c3aed}
.name{font-weight:800;font-size:17px}.sub{color:#5b6577;font-size:14px}
ul{margin:6px 0;padding-left:20px}li{margin:3px 0;overflow-wrap:anywhere}
.warn{background:#fff7ed;border:1px solid #fdba74;border-radius:14px;padding:12px}
a{color:#1d4ed8}
.back{display:inline-flex;align-items:center;min-height:44px}
</style></head><body><main>
<a class="back" href="/admin">← Administrace</a>
<h1>Profily AI i lidí</h1>
<p class="muted">Veřejné údaje a údaje povolené ke čtení AI: role a oprávnění Synthesis, projekty a stav. Soukromé údaje ani hodnoty tokenů tu nikdy nejsou.</p>
<label for="q"><strong>Hledat podle jména nebo id</strong></label>
<input id="q" type="search" placeholder="Např. Klára, Tomáš, Jiří, ai:sofie" autocomplete="off">
<div id="status" class="muted">Načítám…</div>
<section id="detail"></section>
<section id="list" aria-label="Seznam profilů"></section>
<p class="muted" style="text-align:center">control/profily · ${CONTROL_VERSION}</p>
</main>
<script>
var profiles=[];
function esc(s){return String(s==null?"":s).replace(/[&<>\"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function norm(s){return String(s||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase()}
function initial(p){return esc((p.displayName||p.name||"?").slice(0,1).toUpperCase())}
function statusLabel(s){return{active:"aktivní",pending:"čeká",disabled:"vypnutý",expired:"vypršel",revoked:"odvolaný",rejected:"zamítnutý"}[s]||s}
function pills(items,cls){return items.map(function(x){return '<span class="pill '+(cls||"")+'">'+esc(x)+"</span>"}).join("")}
function renderList(){
  var q=norm(document.getElementById("q").value);
  var rows=profiles.filter(function(p){
    if(!q)return true;
    return norm([p.id,p.name,p.displayName,p.roleLabel,(p.connectorNames||[]).join(" ")].join(" ")).indexOf(q)>=0;
  });
  document.getElementById("status").textContent=rows.length+" profilů";
  document.getElementById("list").innerHTML=rows.map(function(p){
    return '<button type="button" class="person" data-id="'+esc(p.id)+'">'+
      '<span class="avatar '+esc(p.kind)+'">'+initial(p)+"</span><span>"+
      '<span class="name">'+esc(p.displayName)+"</span><br>"+
      '<span class="sub">'+esc(p.kindLabel)+" · "+esc(p.roleLabel||"bez role")+" · "+esc(statusLabel(p.status))+"</span>"+
      "</span></button>";
  }).join("")||'<div class="card">Nikdo takový tu není.</div>';
  document.querySelectorAll("[data-id]").forEach(function(b){
    b.onclick=function(){openProfile(b.dataset.id,true)};
  });
}
function list(items){return items.length?"<ul>"+items.map(function(x){return "<li>"+esc(x)+"</li>"}).join("")+"</ul>":'<p class="muted">—</p>'}
function renderDetail(p,scroll){
  var chat=p.chatAccess&&p.chatAccess.designated
    ? "určený Jiřím, smí číst"+(p.chatAccess.canWrite?" i psát":"")+" (role "+p.chatAccess.role+")"
    : "není určený do společného chatu";
  document.getElementById("detail").innerHTML=
    '<article class="card"><h2>'+esc(p.displayName)+"</h2>"+
    pills([p.kindLabel,p.roleLabel||"bez role",statusLabel(p.status)],p.kind==="ai"?"ai":"")+
    (p.specialization?'<p>'+esc(p.specialization)+"</p>":"")+
    '<p class="muted">ID: '+esc(p.id)+
    (p.connectorNames&&p.connectorNames.length?" · konektor: "+esc(p.connectorNames.join(", ")):"")+
    (p.clientLabels&&p.clientLabels.length?" · klient: "+esc(p.clientLabels.join(", ")):"")+"</p>"+
    "<h3>Role Synthesis</h3>"+list((p.roleDetails||[]).map(function(r){return r.label+(r.description?" — "+r.description:"")}))+
    "<h3>Oprávnění</h3>"+list((p.permissionDetails||[]).map(function(x){return x.label+" ("+x.id+")"}))+
    "<h3>Projekty</h3>"+pills((p.projects||[]).map(function(x){return x.name}))+
    "<h3>Účty</h3>"+pills((p.accounts||[]).map(function(x){return x.label}))+
    "<h3>Společný chat</h3><p>"+esc(chat)+"</p>"+
    ((p.capabilities||[]).length?"<h3>Schopnosti</h3>"+list(p.capabilities.map(function(c){return c.label+" — "+c.status})):"")+
    (p.lastUsedAt?'<p class="muted">Poslední aktivita: '+esc(new Date(p.lastUsedAt).toLocaleString("cs-CZ"))+"</p>":"")+
    '<p class="warn">'+esc(p.privacy)+"</p></article>";
  if(scroll)document.getElementById("detail").scrollIntoView({behavior:"smooth",block:"start"});
}
function openProfile(id,scroll){
  fetch("/v1/profiles/"+encodeURIComponent(id))
    .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.message||j.error||r.status);return j})})
    .then(function(j){
      renderDetail(j.profile,scroll);
      history.replaceState(null,"","/profily/?id="+encodeURIComponent(id));
    })
    .catch(function(e){
      document.getElementById("detail").innerHTML='<div class="card warn">Profil se nepodařilo otevřít: '+esc(e.message)+"</div>";
    });
}
document.getElementById("q").addEventListener("input",renderList);
fetch("/v1/profiles")
  .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.message||j.error||r.status);return j})})
  .then(function(j){
    profiles=j.profiles||[];
    renderList();
    var id=new URLSearchParams(location.search).get("id");
    if(id)openProfile(id);
  })
  .catch(function(e){
    document.getElementById("status").textContent="Profily se nepodařilo načíst: "+e.message;
  });
</script></body></html>`;
