// Veřejná dokumentace SiD přihlášení + konzole pro webmastery
// (Jiří 1. 1. 2027): pro CMS uživatele jednoduše (aktivace
// jedním krokem z modulu v CMS), pro webmastery detailní
// nastavení jako Google Console. Základ zdarma; větší
// množství a firemní použití placené (Jiří 1. 1. 2027).
const style = `body{font-family:system-ui,sans-serif;margin:0;background:#0b1020;color:#eef2ff;padding:20px;line-height:1.55}
main{max-width:860px;margin:auto}h1{font-size:1.7rem}h2{margin-top:2em}
code,pre{background:#151b31;border:1px solid #2a3357;border-radius:10px}
code{padding:2px 6px}pre{padding:14px;overflow:auto}
.card{background:#151b31;border:1px solid #2a3357;border-radius:16px;padding:18px;margin:14px 0}
button,.btn{background:linear-gradient(90deg,#7c3aed,#db2777,#f97316);color:#fff;border:0;border-radius:12px;padding:12px 18px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-block}
input,textarea,select{width:100%;padding:11px;border-radius:10px;border:1px solid #3a4470;background:#0b1020;color:#fff;box-sizing:border-box;margin:6px 0 12px}
label{display:block}.muted{color:#aab3d6}a{color:#93c5fd}.err{color:#fda4af}
table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #2a3357;padding:8px;text-align:left;vertical-align:top}`;

export function SID_DOCS_HTML(issuer) {
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SYNTHESIS | SiD — přihlášení pro váš web</title>
<style>${style}</style></head><body><main>
<p class="muted">SYNTHESIS | SiD</p>
<h1>Přihlásit se přes SiD — základ zdarma</h1>
<p>SiD funguje jako přihlášení přes Google: uživatel klikne na
tlačítko na vašem webu, přihlásí se na ${issuer} a vrátí se
zpět přihlášený. Heslo nikdy nevidí váš web. Standard
OpenID Connect, Authorization Code Flow + PKCE.</p>

<div class="card"><h2>Pro uživatele Synthesis CMS: jednoduše</h2>
<p>V administraci CMS otevřete modul <b>SiD přihlášení</b> a klikněte
<b>Aktivovat SiD</b>. Modul si sám založí klíče v základu zdarma a tlačítko
„Přihlásit se přes SiD“ se objeví na přihlašovací stránce.
Bez aktivace tlačítko nefunguje — aktivace je povinná brána,
aby cizí web nemohl SiD zneužít.</p>
<p><a class="btn" href="/sid-konzole">Otevřít SiD konzoli</a></p></div>

<div class="card"><h2>Pro webmastery: detailní nastavení</h2>
<p>V <a href="/sid-konzole">SiD konzoli</a> (jako Google Console)
spravujete klienty: název, přesné redirect URI, logout URI,
scopes (<code>openid profile email</code>), branding souhlasné
stránky (domovská stránka, soukromí, podmínky, podpora, logo),
režim testing/published s testovacími uživateli, rotaci secretu
s expirací, odvolání klienta, využití limitů a statistiky.</p>
<ul>
<li>Discovery: <code>${issuer}/.well-known/openid-configuration</code></li>
<li>Authorize: <code>${issuer}/oauth/authorize</code></li>
<li>Token: <code>${issuer}/oauth/token</code></li>
<li>UserInfo: <code>${issuer}/oauth/userinfo</code></li>
<li>JWKS: <code>${issuer}/oauth/jwks</code> (RS256)</li>
<li>Registrace klienta API: <code>POST ${issuer}/v1/sid/developers/clients</code>
(s SiD session), aktivace pro CMS:
<code>POST ${issuer}/v1/sid/developers/activate</code>
<code>{"siteUrl":"https://vas-web.cz"}</code></li>
</ul></div>

<div class="card" id="cenik"><h2>Ceník a limity</h2>
<p>Základ je zdarma pro osobní a malé projekty. Větší množství
a firemní použití už zdarma nejsou. Ceny bez DPH, ročně =
10 měsíčních plateb. Limit je na vlastníka a kalendářní měsíc;
MAU = unikátní aktivní uživatelé.</p>
<table><tr><th>Plán</th><th>Cena</th><th>Aplikace</th><th>MAU / měsíc</th><th>Přihlášení / měsíc</th><th>Firemní použití</th></tr>
<tr><td><b>Základ zdarma</b></td><td>0 Kč</td><td>3</td><td>1 000</td><td>5 000</td><td>ne</td></tr>
<tr><td><b>Plus</b></td><td>249 Kč/měsíc<br>2 490 Kč/rok</td><td>10</td><td>10 000</td><td>50 000</td><td>ne, vlastní logo ano</td></tr>
<tr><td><b>Firma</b></td><td>999 Kč/měsíc<br>9 990 Kč/rok</td><td>50</td><td>100 000</td><td>500 000</td><td>ano</td></tr>
<tr><td><b>Enterprise</b></td><td>dohodou</td><td>500</td><td>1 000 000</td><td>5 000 000</td><td>ano</td></tr></table>
<p>Po vyčerpání limitu SiD další přihlášení zastaví a správce
aplikace dostane výzvu ke zvýšení plánu v konzoli. Strojově:
<code>GET ${issuer}/v1/sid/developers/pricing</code>,
využití <code>GET /v1/sid/developers/billing</code>,
objednávka <code>POST /v1/sid/developers/billing/checkout</code>.</p>
<p><a class="btn" href="/sid-konzole#cenik">Zvýšit plán v konzoli</a></p></div>

<h2>Tlačítko na váš web</h2>
<pre>&lt;a href="#" id="sid-login"&gt;Přihlásit se přes SiD&lt;/a&gt;
&lt;script&gt;
// PKCE + state + nonce, přesměrování na SiD
const rnd=()=&gt;btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
document.getElementById('sid-login').onclick=async(e)=&gt;{e.preventDefault();
 const verifier=rnd(),state=rnd(),nonce=rnd();
 sessionStorage.setItem('sid_verifier',verifier);
 sessionStorage.setItem('sid_state',state);
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
 const challenge=btoa(String.fromCharCode(...new Uint8Array(digest))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
 const q=new URLSearchParams({response_type:'code',client_id:'VASE_CLIENT_ID',
  redirect_uri:'https://vas-web.cz/auth/sid/callback',
  scope:'openid profile email',state,nonce,
  code_challenge:challenge,code_challenge_method:'S256'});
 location.href='${issuer}/oauth/authorize?'+q;};&lt;/script&gt;</pre>
<p>Callback na vašem serveru vymění kód za tokeny
(<code>POST /oauth/token</code> s <code>code_verifier</code> a
u důvěrného klienta i secretem), ověří ID token podle JWKS
(iss, aud, exp, nonce) a založí vlastní session. Uživatelské
<code>sub</code> je pro každý web jiné (pairwise), e-mail
dostanete jen se scope <code>email</code> a souhlasem uživatele.</p>
<p class="muted">Základ zdarma pro CMS uživatele i webmastery;
větší množství a firmy podle ceníku výše. Secret patří jen na
server, nikdy do prohlížeče ani Gitu.</p>
</main></body></html>`;
}

export function SID_CONSOLE_HTML(issuer) {
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SYNTHESIS | SiD konzole</title><style>${style}</style></head>
<body><main>
<p class="muted">SYNTHESIS | SiD</p><h1>SiD konzole</h1>
<p class="muted">Detailní nastavení pro webmastery, jednoduchá
aktivace pro CMS. Základ zdarma, větší množství a firmy
placené. Nejdřív se přihlas SiD účtem —
konzole používá tvoji SiD session.</p>
<div class="card"><h2>Jednoduše: aktivovat SiD pro můj CMS web</h2>
<label>Adresa webu<input id="site" placeholder="https://vas-web.cz"></label>
<label>Použití<select id="useType"><option value="personal">Osobní / malý projekt (základ zdarma)</option><option value="company">Firemní použití (plán Firma)</option></select></label>
<button id="activate">Aktivovat SiD</button>
<pre id="activateOut" hidden></pre></div>
<div class="card" id="cenik"><h2>Plán, limity a ceník</h2>
<div id="billing">Načítám…</div>
<p class="muted">Základ zdarma: 3 aplikace, 1 000 MAU a 5 000
přihlášení měsíčně, bez firemního použití. Plus 249 Kč/měsíc:
10 aplikací, 10 000 MAU, 50 000 přihlášení, vlastní logo.
Firma 999 Kč/měsíc: 50 aplikací, 100 000 MAU, 500 000
přihlášení a firemní použití. Enterprise dohodou. Ceny bez DPH,
ročně 10 měsíčních plateb.</p>
<button data-plan="plus">Objednat Plus</button>
<button data-plan="business">Objednat Firma</button>
<pre id="billingOut" hidden></pre></div>
<div class="card"><h2>Moji klienti (detailní nastavení)</h2>
<div id="clients">Načítám…</div></div>
<div class="card"><h2>Nový klient ručně</h2>
<label>Název<input id="name"></label>
<label>Redirect URI (každé na řádek, přesná shoda)
<textarea id="redirects" rows="3" placeholder="https://vas-web.cz/auth/sid/callback"></textarea></label>
<label>Logout URI<textarea id="logouts" rows="2"></textarea></label>
<label>Použití<select id="createUseType"><option value="personal">Osobní / malý projekt</option><option value="company">Firemní použití (plán Firma)</option></select></label>
<button id="create">Vytvořit klíče</button>
<pre id="createOut" hidden></pre></div>
<p><a href="/sid-prihlaseni">Dokumentace a tlačítko na web</a></p>
<script>
const api=async(m,u,b)=>{const r=await fetch(u,{method:m,headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined});return{status:r.status,data:await r.json().catch(()=>({}))}};
const lines=id=>document.getElementById(id).value.split('\\n').map(x=>x.trim()).filter(Boolean);
async function loadBilling(){const{data}=await api('GET','/v1/sid/developers/billing');const b=document.getElementById('billing');if(!data.billing){b.textContent='Plán se ukáže po přihlášení.';return}const x=data.billing;b.innerHTML='<b>'+x.limits.name+'</b> · aplikace '+x.usage.clients+'/'+x.limits.maxClients+' · MAU '+x.usage.monthlyActiveUsers+'/'+x.limits.monthlyActiveUsers+' · přihlášení '+x.usage.logins+'/'+x.limits.monthlyLogins+(x.warning?'<p class="err">Blížíš se limitu plánu.</p>':'')}
document.querySelectorAll('[data-plan]').forEach(btn=>btn.onclick=async()=>{const{data}=await api('POST','/v1/sid/developers/billing/checkout',{plan:btn.dataset.plan,billingPeriod:'monthly'});const o=document.getElementById('billingOut');o.hidden=false;o.textContent=JSON.stringify(data,null,2);if(data.checkoutUrl)location.href=data.checkoutUrl});
async function load(){loadBilling();const{data}=await api('GET','/v1/sid/developers/clients');
 const box=document.getElementById('clients');
 if(!data.clients){box.innerHTML='<p class="err">Nejsi přihlášen SiD účtem. <a href="${issuer}/">Přihlásit se</a></p>';return}
 if(!data.clients.length){box.textContent='Zatím žádný klient. Aktivuj SiD výše.';return}
 box.innerHTML='<table><tr><th>Klient</th><th>Redirect URI</th><th>Akce</th></tr>'+
 data.clients.map(c=>'<tr><td><b>'+c.name+'</b><br><code>'+c.clientId+'</code><br>'+c.scopes+(c.revokedAt?' · odvolaný':'')+'</td><td>'+c.redirectUris.join('<br>')+'</td><td>'+
 (c.revokedAt?'':'<button data-rotate="'+c.clientId+'">Rotovat secret</button> <button data-revoke="'+c.clientId+'">Odvolat</button>')+'</td></tr>').join('')+'</table><pre id="actOut" hidden></pre>';
 box.querySelectorAll('[data-rotate]').forEach(b=>b.onclick=async()=>{const{data}=await api('POST','/v1/sid/developers/clients/'+b.dataset.rotate+'/rotate-secret',{});const o=document.getElementById('actOut');o.hidden=false;o.textContent=JSON.stringify(data,null,2)});
 box.querySelectorAll('[data-revoke]').forEach(b=>b.onclick=async()=>{await api('DELETE','/v1/sid/developers/clients/'+b.dataset.revoke);load()});}
document.getElementById('activate').onclick=async()=>{
 const{data}=await api('POST','/v1/sid/developers/activate',{siteUrl:document.getElementById('site').value,useType:document.getElementById('useType').value});
 const o=document.getElementById('activateOut');o.hidden=false;o.textContent=JSON.stringify(data,null,2);load();};
document.getElementById('create').onclick=async()=>{
 const{data}=await api('POST','/v1/sid/developers/clients',{name:document.getElementById('name').value,redirectUris:lines('redirects'),logoutUris:lines('logouts'),useType:document.getElementById('createUseType').value});
 const o=document.getElementById('createOut');o.hidden=false;o.textContent=JSON.stringify(data,null,2);load();};
load();
</script></main></body></html>`;
}
