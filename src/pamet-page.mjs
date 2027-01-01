// Stránka /pamet/ (1.21.1): registr rozhodnutí
// sdílené paměti projektů. Mobil, hledání bez
// diakritiky, účinné rozhodnutí označené, rozpor
// viditelný. Soukromá rozhodnutí vidí jen oprávnění.
import { CONTROL_VERSION } from "./verze.mjs";
export const PAMET_HTML = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Sdílená paměť · Synthesis Control</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#f6f7fb;color:#172033}
main{max-width:760px;margin:0 auto;padding:16px}
h1{font-size:28px;margin:8px 0 4px}h2{font-size:20px;margin:4px 0}
.muted{color:#5b6577}.card{background:#fff;border:1px solid #e2e6f0;border-radius:18px;padding:14px;margin:10px 0;overflow-wrap:anywhere}
.pill{display:inline-block;background:#eef2ff;border-radius:999px;padding:3px 10px;font-size:13px;margin:2px 4px 2px 0}
.pill.ok{background:#dcfce7}.pill.warn{background:#fee2e2}.pill.off{background:#e5e7eb}
input,select{width:100%;min-height:48px;border:1px solid #cbd3e1;border-radius:12px;padding:10px;font-size:16px;margin:6px 0 10px;background:#fff}
a{color:#1d4ed8}dl{display:grid;grid-template-columns:130px 1fr;gap:4px 10px}dt{font-weight:700}dd{margin:0}
@media(max-width:560px){dl{grid-template-columns:1fr}dt{margin-top:6px}}
.back{display:inline-flex;align-items:center;min-height:44px}
</style></head><body><main>
<a class="back" href="/admin">← Administrace</a>
<h1>Sdílená paměť projektů</h1>
<p class="muted">Registr rozhodnutí z Motoru Synthesis, zrcadlený do Wiki. Rozhodnutí platí jen v uvedeném rozsahu; při rozporu vyhrává novější rozhodnutí Jiřího a Sofie. Soukromé se nesdílí.</p>
<label for="q"><strong>Hledat</strong></label>
<input id="q" type="search" placeholder="Téma, název, text rozhodnutí" autocomplete="off">
<label for="project"><strong>Projekt</strong></label>
<input id="project" type="text" placeholder="Např. BEZPECNE_SE_SAMEM (prázdné = vše)" autocomplete="off">
<div id="status" class="muted">Načítám…</div>
<section id="list" aria-label="Rozhodnutí"></section>
<p class="muted" style="text-align:center">control/pamet · ${CONTROL_VERSION}</p>
</main>
<script>
var rows=[];
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function norm(s){return String(s||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase()}
function dt(s){return s?new Date(s).toLocaleString("cs-CZ"):"—"}
function render(){
  var q=norm(document.getElementById("q").value);
  var out=rows.filter(function(r){
    return !q||norm([r.id,r.topic,r.title,r.decision,r.projectId].join(" ")).indexOf(q)>=0;
  });
  document.getElementById("status").textContent=out.length+" rozhodnutí";
  document.getElementById("list").innerHTML=out.map(function(r){
    return '<article class="card"><h2>'+esc(r.title)+"</h2>"+
    '<span class="pill '+(r.effective?"ok":r.conflictsWith?"warn":"off")+'">'+
      (r.effective?"účinné":r.conflictsWith?"rozpor — neúčinné":esc(r.status))+"</span>"+
    '<span class="pill">'+esc(r.scope)+"</span>"+
    '<span class="pill">'+esc(r.visibility)+"</span>"+
    "<p>"+esc(r.decision)+"</p>"+
    (r.rationale?"<p class=muted>"+esc(r.rationale)+"</p>":"")+
    "<dl>"+
    "<dt>Téma</dt><dd>"+esc(r.topic)+"</dd>"+
    "<dt>Projekt</dt><dd>"+esc(r.projectId||"celé Synthesis")+
      (r.scopeProjects.length?" ("+esc(r.scopeProjects.join(", "))+")":"")+"</dd>"+
    "<dt>Rozhodl</dt><dd>"+esc(r.decidedByName)+" · "+esc(dt(r.decidedAt))+"</dd>"+
    "<dt>Platnost</dt><dd>"+esc(dt(r.validFrom))+" – "+esc(r.validUntil?dt(r.validUntil):"bez konce")+"</dd>"+
    "<dt>Čtenáři</dt><dd>"+esc(r.readers.join(", ")||"tým")+"</dd>"+
    "<dt>Zapisovatelé</dt><dd>"+esc(r.writers.join(", ")||"autor, Sofie, Jiří")+"</dd>"+
    "<dt>Zdroj</dt><dd>"+esc(r.sourceType)+(r.sourceRef?" — "+esc(r.sourceRef):"")+"</dd>"+
    "<dt>Důkaz</dt><dd>"+esc(r.evidence)+"</dd>"+
    (r.supersedesId?"<dt>Nahrazuje</dt><dd>"+esc(r.supersedesId)+"</dd>":"")+
    (r.supersededById?"<dt>Nahrazeno</dt><dd>"+esc(r.supersededById)+"</dd>":"")+
    "<dt>ID</dt><dd>"+esc(r.id)+"</dd></dl></article>";
  }).join("")||'<div class="card">Žádné rozhodnutí tu není.</div>';
}
function load(){
  var p=document.getElementById("project").value.trim();
  fetch("/v1/decisions"+(p?"?project="+encodeURIComponent(p):""))
    .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.message||j.error||r.status);return j})})
    .then(function(j){rows=j.decisions||[];render()})
    .catch(function(e){document.getElementById("status").textContent="Načtení selhalo: "+e.message});
}
document.getElementById("q").addEventListener("input",render);
document.getElementById("project").addEventListener("change",load);
load();
</script></body></html>`;
