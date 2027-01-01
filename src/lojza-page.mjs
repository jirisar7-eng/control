// Stránka /lojza (1.22.53, Jiří 28. 12. 2026 21:44):
// detailní nastavení Lojzy v Controlu, rozdělené do
// sekcí, ne všechno na jedné straně. Mřížka tlačítek
// sekcí, vždy jedna sekce viditelná, každá vlastní
// formulář a uložení zvlášť. Mobilní, žádné dlouhé
// stránky ani nekonečné vodorovné menu. Data i uložení
// jen přes /v1/admin/lojza/nastaveni, práva drží server.
import { CONTROL_VERSION } from "./verze.mjs";
export const LOJZA_HTML = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>SYNTHESIS | Control – Lojza, detailní nastavení</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#eef6ff;color:#172033}
main{max-width:760px;margin:0 auto;padding:16px}
h1{font-size:28px;margin:8px 0 4px}h2{font-size:21px;margin:4px 0 10px}
.muted{color:#5b6577}.card{background:#fff;border:1px solid #dbe4f0;border-radius:18px;padding:14px;margin:10px 0;overflow-wrap:anywhere}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:12px 0}
.grid button{min-height:52px;border:1px solid #b9cbe4;border-radius:14px;background:#fff;color:#172033;font-size:15px;font-weight:600;padding:8px;cursor:pointer}
.grid button[aria-pressed="true"]{background:#1d4ed8;color:#fff;border-color:#1d4ed8}
label{display:block;font-weight:600;margin:12px 0 4px}
input[type="number"],input[type="text"]{width:100%;min-height:48px;border:1px solid #cbd3e1;border-radius:12px;padding:10px;font-size:16px;background:#fff}
.check{display:flex;gap:10px;align-items:center;min-height:44px;font-weight:600;margin:12px 0}
.check input{width:44px;height:44px;flex:0 0 auto;margin:0;accent-color:#1d4ed8}
.save{min-height:52px;width:100%;border:0;border-radius:14px;background:#1d4ed8;color:#fff;font-size:16px;font-weight:700;margin-top:16px;cursor:pointer}
.save:disabled{background:#94a3b8}
.pill{display:inline-block;background:#eef2ff;border-radius:999px;padding:3px 10px;font-size:13px;margin:2px 4px 2px 0}
.pill.ok{background:#dcfce7}.pill.warn{background:#fee2e2}
a{color:#1d4ed8}ul{padding-left:20px}li{margin:6px 0}
.status{min-height:24px;margin:10px 0;font-weight:600}
.back{display:inline-flex;align-items:center;min-height:44px}
</style></head><body><main>
<a class="back" href="/admin">← Administrace</a>
<h1>Lojza — detailní nastavení</h1>
<p class="muted">Autonomní dispečer Synthesis. Nastavení je rozdělené do sekcí, každá se ukládá zvlášť. Brány (nasazení, publikování, peníze, tajemství, mazání, role) Lojza nikdy sám neprovádí, označuje ČEKÁ a posílá Sofii.</p>
<nav class="grid" id="sections" aria-label="Sekce nastavení Lojzy"></nav>
<div class="status" id="status" role="status">Načítám nastavení…</div>
<section id="panel" aria-live="polite"></section>
<p class="muted" style="text-align:center">control/lojza · ${CONTROL_VERSION}</p>
</main>
<script>
var data=null, active="prehled";
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function dt(s){return s?new Date(s).toLocaleString("cs-CZ"):"—"}
function csrf(){return fetch("/v1/admin/session").then(function(r){return r.json()}).then(function(j){return j.csrfToken})}
function canWrite(id){return data&&data.permissions&&data.permissions.canWriteSections.indexOf(id)>=0}
function renderNav(){
  document.getElementById("sections").innerHTML=data.sections.map(function(s){
    return '<button type="button" data-section="'+esc(s.id)+'" aria-pressed="'+(s.id===active)+'">'+esc(s.label)+"</button>";
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-section]"),function(b){
    b.addEventListener("click",function(){active=b.dataset.section;render();});
  });
}
function fieldHtml(f){
  var dis=canWrite(active)?"":" disabled";
  if(f.type==="bool"){
    return '<label class="check"><input type="checkbox" name="'+esc(f.key)+'"'+(f.value?" checked":"")+dis+"><span>"+esc(f.label)+"</span></label>";
  }
  if(f.type==="int"){
    return "<label>"+esc(f.label)+(f.unit?" ("+esc(f.unit)+")":"")+'<input type="number" name="'+esc(f.key)+'" value="'+esc(f.value)+'" min="'+f.min+'" max="'+f.max+'" step="1" inputmode="numeric"'+dis+"></label>" +
      '<div class="muted">Rozsah '+f.min+"–"+f.max+", výchozí "+f.default+"</div>";
  }
  return "<label>"+esc(f.label)+'<input type="text" name="'+esc(f.key)+'" value="'+esc(f.value)+'" maxlength="'+f.maxLength+'"'+dis+"></label>";
}
function extraHtml(id){
  var h=data.heartbeat||{};
  if(id==="prehled"){
    return '<div class="card"><h2>Heartbeat</h2>' +
      '<span class="pill '+(data.enabled?"ok":"warn")+'">Lojza '+(data.enabled?"zapnutý":"vypnutý")+"</span>" +
      '<span class="pill">učení '+(h.alive?"žije":"zatím bez běhu")+"</span>" +
      "<p>Poslední běh Lojzy: <b>"+esc(dt(h.lastTickAt))+"</b><br>" +
      "Poslední trénink učení: <b>"+esc(dt(h.lastRunAt))+"</b>, běhů "+esc(h.runs)+
      ", naučených hotových s důkazem: <b>"+esc(h.learnedDone==null?"—":h.learnedDone)+"</b><br>" +
      "Interval běhu: "+esc(h.tickIntervalSeconds)+" s. Zapnutí naposledy změnil: "+
      esc(h.stateUpdatedBy||"—")+" ("+esc(dt(h.stateUpdatedAt))+")</p></div>";
  }
  if(id==="joby"){
    var j=data.jobs||{};
    function counts(o){var k=Object.keys(o||{});return k.length?k.map(function(x){return '<span class="pill">'+esc(x)+": "+esc(o[x])+"</span>"}).join(" "):'<span class="pill">žádné</span>'}
    return '<div class="card"><h2>Joby a fronta právě teď</h2>' +
      "<p>Joby Motoru celkem: <b>"+esc(j.total||0)+"</b></p>" +
      "<p>Podle stavu: "+counts(j.byStatus)+"</p>" +
      "<p>Podle druhu: "+counts(j.byKind)+"</p>" +
      "<p>Fronta úkolů: "+counts(j.queueByStatus)+"</p>" +
      "<p>Registr úkolů: "+counts(j.registryByState)+"</p>" +
      "<p class=muted>Joby dál obsluhuje Motor, tady se jen nastavují a počítají. Endpointy: "+
      esc((j.endpoints||[]).join(" · "))+"</p></div>";
  }
  if(id==="audit"){
    var hist=data.history||{};
    var rows=(hist.settings||[]).map(function(r){
      return "<li>"+esc(dt(r.createdAt))+" · "+esc(r.action)+" · "+esc(r.actor||"—")+
        (r.section?" · sekce "+esc(r.section):"")+
        (r.changedKeys&&r.changedKeys.length?" · klíče "+esc(r.changedKeys.join(", ")):"")+"</li>";
    }).join("");
    var ev=(hist.events||[]).map(function(r){
      return "<li>"+esc(dt(r.createdAt))+" · "+esc(r.event)+
        (r.taskKey?" · "+esc(r.taskKey):"")+"</li>";
    }).join("");
    return '<div class="card"><h2>Poslední změny nastavení</h2><ul>'+
      (rows||"<li>Zatím žádná změna nastavení.</li>")+"</ul>" +
      "<h2>Poslední akce Lojzy</h2><ul>"+
      (ev||"<li>Zatím žádná akce.</li>")+"</ul>" +
      '<p class="muted">Jen metadata, žádné hodnoty tajemství ani těla zpráv.</p></div>';
  }
  return "";
}
function render(){
  renderNav();
  var s=data.sections.filter(function(x){return x.id===active})[0];
  if(!s)return;
  var writable=canWrite(active);
  document.getElementById("panel").innerHTML=
    '<form class="card" id="sectionForm"><h2>'+esc(s.label)+"</h2>"+
    extraHtml(active)+
    s.fields.map(fieldHtml).join("")+
    (writable
      ? '<button class="save" type="submit">Uložit sekci '+esc(s.label)+"</button>"
      : '<p class="muted">Tuto sekci smí měnit jen majitel a Sofie'+
        (["uceni","prirazovani","joby"].indexOf(active)>=0?" a Klára":"")+
        ". Pro tebe je jen ke čtení.</p>")+
    "</form>";
  var form=document.getElementById("sectionForm");
  form.addEventListener("submit",function(e){
    e.preventDefault();
    var body={};
    s.fields.forEach(function(f){
      var el=form.elements[f.key];
      if(!el)return;
      body[f.key]=f.type==="bool"?el.checked
        :f.type==="int"?Number(el.value):el.value;
    });
    var status=document.getElementById("status");
    status.textContent="Ukládám sekci "+s.label+"…";
    csrf().then(function(token){
      return fetch("/v1/admin/lojza/nastaveni/"+encodeURIComponent(active),{
        method:"PUT",
        headers:{"content-type":"application/json","x-csrf-token":token},
        body:JSON.stringify(body)});
    }).then(function(r){return r.json().then(function(j){
      if(!r.ok)throw new Error(j.message||j.error||r.status);return j;});
    }).then(function(j){
      data=j.nastaveni;
      status.textContent="Uloženo: "+s.label+
        (j.changedKeys&&j.changedKeys.length
          ?" (změněné klíče: "+j.changedKeys.join(", ")+")"
          :" (beze změny)")+".";
      render();
    }).catch(function(err){
      status.textContent="Uložení selhalo: "+err.message;
    });
  });
}
function load(){
  fetch("/v1/admin/lojza/nastaveni").then(function(r){
    return r.json().then(function(j){
      if(!r.ok)throw new Error(j.message||j.error||r.status);return j;});
  }).then(function(j){
    data=j.nastaveni;
    document.getElementById("status").textContent=
      "Nastavení načtené. Vyber sekci, každá se ukládá zvlášť.";
    render();
  }).catch(function(e){
    document.getElementById("status").textContent=
      "Nastavení se nenačetlo: "+e.message+
      " Číst ho smí majitel, Sofie a Klára.";
  });
}
load();
</script></body></html>`;
