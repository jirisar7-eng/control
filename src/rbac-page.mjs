// Mobilní editor RBAC /rbac/ (Jiří 26. 12. 2026 13:38):
// Jiří a Sofie detailně editují práva role i člověka,
// výjimka allow/deny per funkce a projekt, deny vítězí,
// každá změna s důvodem do auditu. Stránka sama práva
// nedává — API vynucuje editor jen pro neomezeného
// člověka, plný token Sofie nebo allow výjimku
// rbac.manage; brány dál drží Sofie.
export const RBAC_HTML = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Práva a role (RBAC) · Synthesis Control</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#f6f7fb;color:#172033}
main{max-width:760px;margin:0 auto;padding:16px}
h1{font-size:27px;margin:8px 0 4px}h2{font-size:20px;margin:18px 0 6px}h3{font-size:16px;margin:14px 0 4px;color:#334155}
.muted{color:#5b6577}.card{background:#fff;border:1px solid #e2e6f0;border-radius:18px;padding:14px;margin:10px 0}
label{font-weight:700;display:block;margin:10px 0 4px}
select,input{width:100%;min-height:48px;border:1px solid #cbd3e1;border-radius:12px;padding:10px;font-size:16px;background:#fff}
.perm{border-top:1px solid #eef1f6;padding:10px 0}
.perm .name{font-weight:700}.pill{display:inline-block;border-radius:999px;padding:2px 9px;font-size:13px;margin-left:6px;background:#eef2ff}
.pill.allow{background:#dcfce7}.pill.deny{background:#fee2e2}.pill.gate{background:#fef3c7}
.row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
button{min-height:44px;border:1px solid #cbd3e1;background:#fff;border-radius:12px;padding:8px 14px;font-size:15px;cursor:pointer}
button.allow{border-color:#16a34a;color:#15803d}button.deny{border-color:#dc2626;color:#b91c1c}
button[disabled]{opacity:.5}.ok{color:#15803d}.err{color:#b91c1c}
li{margin:4px 0;overflow-wrap:anywhere}a{color:#1d4ed8}
</style></head><body><main>
<a href="/admin">← Administrace</a>
<h1>Práva a role</h1>
<p class="muted">Detailní práva per funkce a projekt. Výjimka na člověka umí cokoliv přidat i konkrétně ubrat; <strong>zakázání (deny) vždy vítězí</strong> nad povolením z role i výjimky. Každá změna potřebuje důvod a zapíše se do auditu. Brány dál drží Sofie — povolení brány tu nic samo nenasadí ani nezaplatí.</p>
<div id="status" class="muted" role="status">Načítám…</div>

<section class="card"><h2>Člověk / AI kolega</h2>
<label for="subject">Koho upravuji</label><select id="subject"></select>
<label for="project">Projekt (prázdné = globálně, všechny projekty)</label><select id="project"></select>
<label for="reason">Důvod změny (povinný, jde do auditu)</label>
<input id="reason" placeholder="Např. Klára potřebuje wiki zápis pro checklist">
<div id="subjectPerms"></div></section>

<section class="card"><h2>Role</h2>
<label for="role">Role</label><select id="role"></select>
<p class="muted">Práva role platí pro všechny s touto rolí; výjimka na člověka výše je přebije, zakázání vždy vítězí. Roli majitele ubrat nejde.</p>
<div id="rolePerms"></div></section>

<section class="card"><h2>Audit změn práv</h2><ul id="changes"></ul></section>
<p class="muted" style="text-align:center">control/rbac</p>
</main><script>
var catalog=null,subjects=[],projects=[];
function esc(s){return String(s==null?"":s).replace(/[&<>\\"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function csrf(){return fetch("/v1/admin/session").then(function(r){return r.json()}).then(function(j){return j.csrfToken})}
function api(path,opts){opts=opts||{};return csrf().then(function(t){
  opts.headers=Object.assign({"content-type":"application/json","x-csrf-token":t||""},opts.headers||{});
  return fetch(path,opts).then(function(r){return r.json().then(function(j){
    if(!r.ok)throw new Error(j.message||j.error||("HTTP "+r.status));return j})});
})}
function setStatus(text,cls){var el=document.getElementById("status");el.textContent=text;el.className=cls||"muted"}
function reason(){var v=document.getElementById("reason").value.trim();
  if(v.length<3){setStatus("Nejdřív napiš důvod změny (aspoň 3 znaky).","err");return null}return v}
function permRows(container,state,onSet){
  var areas={};catalog.permissions.forEach(function(p){(areas[p.area]=areas[p.area]||[]).push(p)});
  container.innerHTML=Object.keys(areas).map(function(area){
    return "<h3>"+esc(area)+"</h3>"+areas[area].map(function(p){
      var st=state[p.key]||{};
      var badge=st.effect==="deny"?'<span class="pill deny">zakázáno</span>'
        :st.effect==="allow"?'<span class="pill allow">povoleno</span>'
        :st.allowed?'<span class="pill allow">účinné: ano</span>':'<span class="pill">účinné: ne</span>';
      return '<div class="perm"><span class="name">'+esc(p.labelCs)+"</span>"+badge+
        (p.gate?'<span class="pill gate">brána</span>':"")+
        '<div class="muted">'+esc(p.key)+(p.projectScoped?" · per projekt":" · globální")+"</div>"+
        '<div class="row"><button type="button" class="allow" data-k="'+esc(p.key)+'" data-e="allow">Povolit</button>'+
        '<button type="button" class="deny" data-k="'+esc(p.key)+'" data-e="deny">Zakázat</button>'+
        '<button type="button" data-k="'+esc(p.key)+'" data-e="reset">Zrušit výjimku</button></div></div>';
    }).join("");
  }).join("");
  container.querySelectorAll("button[data-k]").forEach(function(b){
    b.onclick=function(){onSet(b.dataset.k,b.dataset.e,b)};
  });
}
function loadSubject(){
  var sel=document.getElementById("subject");if(!sel.value)return;
  var parts=sel.value.split(":");var kind=parts[0],id=parts.slice(1).join(":");
  var project=document.getElementById("project").value;
  api("/v1/admin/rbac/subject?subjectKind="+encodeURIComponent(kind)+
      "&subjectId="+encodeURIComponent(id)+
      "&projectId="+encodeURIComponent(project))
  .then(function(j){
    var state={};
    (j.exceptions||[]).forEach(function(x){
      if(x.projectId===project||x.projectId==="")state[x.permission]={effect:x.effect}});
    Object.keys(j.effective||{}).forEach(function(k){
      state[k]=Object.assign({},state[k],{allowed:j.effective[k].allowed})});
    permRows(document.getElementById("subjectPerms"),state,function(key,effect,btn){
      var r=reason();if(!r)return;btn.disabled=true;
      api("/v1/admin/rbac/exceptions",{method:"POST",body:JSON.stringify({
        subjectKind:kind,subjectId:id,permission:key,
        projectId:project,effect:effect,reason:r})})
      .then(function(){setStatus("Výjimka uložena: "+key+" → "+effect,"ok");loadSubject();loadChanges()})
      .catch(function(e){btn.disabled=false;setStatus("Chyba: "+e.message,"err")});
    });
  }).catch(function(e){setStatus("Chyba: "+e.message,"err")});
}
function loadRole(){
  var roleId=document.getElementById("role").value;
  var role=(catalog.roles||[]).filter(function(r){return r.id===roleId})[0];
  var project=document.getElementById("project").value;var state={};
  ((role&&role.permissions)||[]).forEach(function(x){
    if(x.projectId===project||x.projectId==="")state[x.permission]={effect:x.effect,allowed:x.effect==="allow"}});
  permRows(document.getElementById("rolePerms"),state,function(key,effect,btn){
    var r=reason();if(!r)return;btn.disabled=true;
    api("/v1/admin/rbac/role-permissions",{method:"POST",body:JSON.stringify({
      roleId:roleId,permission:key,projectId:project,effect:effect,reason:r})})
    .then(function(){setStatus("Právo role uloženo: "+key+" → "+effect,"ok");loadAll()})
    .catch(function(e){btn.disabled=false;setStatus("Chyba: "+e.message,"err")});
  });
}
function loadChanges(){
  api("/v1/admin/rbac/changes?limit=30&offset=0").then(function(j){
    document.getElementById("changes").innerHTML=(j.changes||[]).map(function(c){
      return "<li>"+esc(new Date(c.createdAt).toLocaleString("cs-CZ"))+" · "+esc(c.actor)+
        " · "+esc(c.action)+" · "+esc(c.subjectKind||c.roleId||"")+" "+esc(c.subjectId||"")+
        " · "+esc(c.permission||"")+(c.projectId?" · "+esc(c.projectId):"")+
        " → "+esc(c.effect||"")+"<br><span class=muted>"+esc(c.reason)+"</span></li>";
    }).join("")||"<li class=muted>Zatím žádná změna.</li>";
  }).catch(function(){});
}
function loadAll(){
  return Promise.all([api("/v1/admin/rbac/catalog"),api("/v1/admin/rbac/subjects")])
  .then(function(res){
    catalog=res[0];subjects=res[1].subjects||[];projects=res[1].projects||[];
    var s=document.getElementById("subject"),cur=s.value;
    s.innerHTML=subjects.map(function(x){
      return '<option value="'+esc(x.subjectKind+":"+x.subjectId)+'">'+
        esc(x.label)+" ("+esc(x.subjectKind)+")</option>"}).join("");
    if(cur)s.value=cur;
    var p=document.getElementById("project"),pcur=p.value;
    p.innerHTML='<option value="">Globálně / všechny projekty</option>'+
      projects.map(function(x){return '<option value="'+esc(x.productId)+'">'+esc(x.name)+"</option>"}).join("");
    p.value=pcur;
    var r=document.getElementById("role"),rcur=r.value;
    r.innerHTML=(catalog.roles||[]).map(function(x){
      return '<option value="'+esc(x.id)+'">'+esc(x.label)+"</option>"}).join("");
    if(rcur)r.value=rcur;
    setStatus("Načteno. Editor smí Jiří a Sofie; změny se auditují.","ok");
    loadSubject();loadRole();loadChanges();
  }).catch(function(e){setStatus("Práva se nepodařilo načíst: "+e.message,"err")});
}
["subject","project"].forEach(function(id){
  document.getElementById(id).addEventListener("change",function(){loadSubject();loadRole()})});
document.getElementById("role").addEventListener("change",loadRole);
loadAll();
</script></body></html>`;
