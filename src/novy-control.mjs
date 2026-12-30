// Vlna 1.22.148 (Jiří 30. 12. 2026 21:35): UI přesně
// podle šablony novy-control-nahled jako u CMS –
// sidebar 220px/5 položek s ikonami a počítadly, spodní
// navigace pod 900px, topbar drobečky+hledání Ctrl+K+
// PRO LIDI/PRO AI+brána+zvonek, ploché karty radius 8,
// modrá lidé / fialová AI. Světlá varianta navržená ve
// stejném rozložení (šablona light nemá), přepínač
// vzhledu uložený, respektuje prefers-color-scheme.
// Žádný projekt v globálním prostředí: Přehled má jen
// souhrny bez jmen, projekty až na stránce Projekty.
// Registr CTRL-UI-7055 až 7062, disk patičky
// z GET /v1/admin/vps doplněný v 1.22.149
// (CTRL-UI-7061), živě ověřeno po 1.22.148.
// Mobil zjednodušený, ale kompletní 1.22.153
// (Jiří 30. 12. 21:57, CTRL-UI-7062): karty pod
// sebou, záložky svisle, název projektu nahoře.
//
// Nový Control od základu (Jiří 29. 12. 2026 16:30):
// samostatná nová aplikace vedle stávajícího Controlu na
// /novy/, vlastní kód UI podle Jiřího obrázků, napojená na
// stávající API a endpointy (session cookie + CSRF z
// administrace). Starý Control na /admin zůstává jako
// rollback cesta; přepnutí provozu je samostatná vlna po
// ověření (retest Tomáše/Jiřího), manifest popisuje návrat.
//
// Opravná vlna 1.22.96 (kompletní test 1.22.95): hluboké
// odkazy z hashe při načtení i hashchange, počty z jednoho
// živého zdroje (operations summary, overview kanonické
// počty, registr živě z API a pravdivě neúplný), detail
// zprávy vlastní stránka místo alertu, záložky Práce
// funkční, Ctrl+K s Wiki, živými lidmi a klávesnicí,
// funkce projektu z products.features (český název,
// citlivost ze stavu, doložený endpoint, citlivé se
// nemění — brána), žádné falešně hotové tlačítko.
export const NOVY_CONTROL_HTML = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="color-scheme" content="dark light">
<script>(function(){try{var t=localStorage.getItem("synthesis-control-theme");var dark;if(t==="dark")dark=true;else if(t==="light")dark=false;else dark=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.setAttribute("data-theme",dark?"dark":"light");}catch(e){}})();</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>SYNTHESIS | Control</title>
<style>
:root{color-scheme:dark;--bg:#0d1219;--surface:#111927;--card:#151f2d;
--card2:#1a2637;--border:#27374e;--text:#eef3fa;--muted:#bccddd;
--faint:#a7bcd2;--people:#7dbcec;--ai:#c9abf2;--accent:#7dbcec;
--accent-dim:#1d3a5f;--accent-text:#cfe7ff;--green:#3ecf9b;
--green-dim:#123528;--yellow:#e8b34b;--yellow-dim:#3a2d10;
--red:#e66a6a;--red-dim:#3d1d1d;--orange:#e8913a;--purple-dim:#2e2145;
--chip-bg:#0f1724;--input-bg:#111927;--topbar:rgba(17,25,39,.92);
--switch-bg:#27374e;--shadow:none}
html[data-theme="light"]{color-scheme:light;--bg:#f4f7fb;--surface:#ffffff;
--card:#ffffff;--card2:#eef4fb;--border:#d3deeb;--text:#16233a;
--muted:#3d5478;--faint:#546d8f;--people:#1668b4;--ai:#6d3fc0;
--accent:#1668b4;--accent-dim:#dcebfb;--accent-text:#0d4d8a;
--green:#0b7a55;--green-dim:#dcf2e7;--yellow:#8a5a00;
--yellow-dim:#fdf0d3;--red:#b3261e;--red-dim:#fbe3e1;--orange:#a34d00;
--purple-dim:#ece2fb;--chip-bg:#f0f4fa;--input-bg:#ffffff;
--topbar:rgba(255,255,255,.94);--switch-bg:#c4d3e6}
body[data-mode="ai"]{--accent:var(--ai);--accent-dim:var(--purple-dim);
--accent-text:var(--ai)}
html[data-theme="light"] body[data-mode="ai"]{--accent-text:#5b2ea6}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);
font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
font-size:13px;line-height:1.45}
a{color:var(--accent);text-decoration:none}
button{font:inherit;cursor:pointer;color:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.shell{display:grid;grid-template-columns:220px minmax(0,1fr);min-height:100dvh}
.sidebar{background:var(--surface);border-right:1px solid var(--border);
padding:14px 10px;display:flex;flex-direction:column;gap:2px;
position:sticky;top:0;height:100dvh}
.brand{padding:2px 8px 2px;font-weight:800;font-size:15px;white-space:nowrap}
.brand .pipe{color:var(--accent)}
.brand-sub{padding:0 8px 14px;color:var(--faint);font-size:12px}
.nav{display:grid;gap:2px}
.nav button{display:flex;gap:10px;align-items:center;width:100%;
min-height:44px;padding:8px 10px;border:1px solid transparent;
border-radius:10px;background:transparent;color:var(--text);text-align:left}
.nav button:hover{background:var(--card2)}
.nav button[aria-current="page"]{background:var(--accent-dim);
color:var(--accent-text);font-weight:700}
.nav .ico,.bottomnav .ico{display:inline-grid;place-items:center;flex:none}
.nav .ico svg{width:20px;height:20px}
.nav .grow{flex:1}
.navbadge{border:1px solid var(--border);border-radius:999px;
padding:0 7px;font-size:11px;color:var(--muted);background:var(--chip-bg)}
.sidefoot{margin-top:auto;padding:12px 8px 4px;color:var(--muted);
font-size:12px;display:grid;gap:7px;border-top:1px solid var(--border)}
.sidefoot b{color:var(--text)}
.side-person{display:flex;gap:8px;align-items:center}
.avatar-sm{width:28px;height:28px;border-radius:50%;display:grid;
place-items:center;font-weight:800;font-size:11px;flex:none;
background:var(--purple-dim);color:var(--ai)}
.avatar-sm.owner{background:var(--yellow-dim);color:var(--yellow)}
.main{min-width:0}
.topbar{display:flex;gap:10px;align-items:center;flex-wrap:nowrap;
padding:10px 16px;border-bottom:1px solid var(--border);
background:var(--topbar);backdrop-filter:blur(8px);
position:sticky;top:0;z-index:5;min-height:66px}
.topbrand{display:none;font-weight:800;font-size:15px;white-space:nowrap}
.topbrand .pipe{color:var(--accent)}
.crumbs{color:var(--muted);white-space:nowrap}
.crumbs b{color:var(--text)}
.search{flex:1 1 auto;max-width:515px;margin:0 auto;display:flex;
align-items:center;gap:8px;min-height:44px;background:var(--input-bg);
border:1px solid var(--border);border-radius:8px;color:var(--muted);
padding:6px 12px;min-width:0;text-align:left}
.search svg{width:18px;height:18px;flex:none}
.search .grow{flex:1;text-align:left;overflow:hidden;
text-overflow:ellipsis;white-space:nowrap}
kbd{border:1px solid var(--border);border-radius:5px;padding:1px 6px;
font-size:11px;color:var(--muted);flex:none;white-space:nowrap}
.mode{display:flex;border:1px solid var(--border);border-radius:8px;
overflow:hidden;flex:none}
.mode button{min-height:44px;padding:6px 12px;background:transparent;
color:var(--muted);border:0;font-weight:700;font-size:12px;white-space:nowrap}
.mode button[aria-pressed="true"]{background:var(--accent-dim);
color:var(--accent-text)}
.gate{border:1px solid var(--green);color:var(--green);
background:var(--green-dim);border-radius:999px;padding:5px 11px;
font-size:12px;white-space:nowrap}
.gate::before{content:"";display:inline-block;width:7px;height:7px;
border-radius:50%;background:var(--green);margin-right:6px}
.avatar{width:36px;height:36px;border-radius:50%;
background:var(--yellow-dim);color:var(--yellow);display:grid;
place-items:center;font-weight:800;flex:none;font-size:12px}
.iconbtn{width:44px;height:44px;min-height:44px;border-radius:8px;
border:1px solid var(--border);background:var(--input-bg);
display:grid;place-items:center;position:relative;flex:none;color:var(--text)}
.iconbtn svg{width:20px;height:20px}
.bellbadge{position:absolute;top:-6px;right:-6px;background:var(--yellow);
color:#1a1405;border-radius:999px;min-width:20px;height:20px;
display:grid;place-items:center;font-size:11px;font-weight:800;padding:0 5px}
html[data-theme="light"] .bellbadge{color:#fff;background:#b3261e}
.content{padding:18px 20px;max-width:1180px;margin:0 auto}
h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;margin:16px 0 8px}
h3{font-size:14px;margin:0 0 4px}
.muted{color:var(--muted)}.faint{color:var(--faint)}
.updated{color:var(--muted);margin:0 0 12px}
.grid{display:grid;gap:8px}
.g4{grid-template-columns:repeat(4,minmax(0,1fr))}
.g3{grid-template-columns:repeat(3,minmax(0,1fr))}
.g2{grid-template-columns:repeat(2,minmax(0,1fr))}
.g5{grid-template-columns:repeat(5,minmax(0,1fr))}
.card{background:var(--card);border:1px solid var(--border);
border-radius:8px;padding:10px 12px;min-width:0;text-align:left;
color:var(--text);overflow-wrap:anywhere;box-shadow:none}
button.card,a.card{display:block;width:100%}
button.card:hover,a.card:hover{background:var(--card2);
border-color:var(--accent)}
.card .stat-title{font-weight:700;font-size:14px;margin-bottom:3px}
.big{font-size:22px;font-weight:800;margin:4px 0}
.chip{display:inline-flex;align-items:center;gap:6px;
border:1px solid var(--border);background:var(--chip-bg);
border-radius:999px;padding:2px 9px;font-size:11px;white-space:nowrap;
color:var(--muted);margin-top:6px}
.chip::before{content:"";width:7px;height:7px;border-radius:50%;
background:var(--faint);flex:none}
.chip.green{color:var(--green);border-color:var(--green);
background:var(--green-dim)}.chip.green::before{background:var(--green)}
.chip.purple{color:var(--ai);border-color:var(--ai);
background:var(--purple-dim)}.chip.purple::before{background:var(--ai)}
.chip.yellow{color:var(--yellow);border-color:var(--yellow);
background:var(--yellow-dim)}.chip.yellow::before{background:var(--yellow)}
.chip.red{color:var(--red);border-color:var(--red);
background:var(--red-dim)}.chip.red::before{background:var(--red)}
.chip.blue{color:var(--people);border-color:var(--people)}
.chip.blue::before{background:var(--people)}
.chip.plain::before{display:none}
.chip.gapchip{border-style:dashed;color:var(--yellow);
border-color:var(--yellow);background:transparent}
.mono{font-family:ui-monospace,"Cascadia Mono",Consolas,monospace;
font-size:11px;color:var(--ai);overflow-wrap:anywhere}
body[data-mode="lide"] .ai-only{display:none!important}
.progress{height:6px;background:var(--switch-bg);border-radius:99px;margin-top:8px}
.progress i{display:block;height:100%;background:var(--green);border-radius:99px}
.gap{border:1px dashed var(--yellow)}
.section-head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;
margin:16px 0 8px}
.section-head h2{margin:0}
.section-head .sub{color:var(--faint);font-size:12px}
.section-head .spacer{flex:1}
.section-head a{display:inline-flex;align-items:center;
min-height:44px;padding:0 4px}
.card.attn{display:flex;gap:10px;align-items:flex-start;width:100%;
text-align:left}
.attn .warn{flex:none;margin-top:1px}
.attn .warn svg{width:18px;height:18px}
.attn .warn.red{color:var(--red)}.attn .warn.yellow{color:var(--yellow)}
.attn .warn.green{color:var(--green)}
.attn .body{flex:1;min-width:0}
.attn .meta{display:flex;gap:6px;align-items:center;flex-wrap:wrap;
margin-left:auto;flex:none}
.attn .when{color:var(--faint);font-size:12px;white-space:nowrap}
.week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}
.day{background:var(--card);border:1px solid var(--border);
border-radius:8px;padding:8px 10px;text-align:left;color:var(--text)}
.day .dow{color:var(--faint);font-size:11px;letter-spacing:.06em}
.day .dnum{font-size:16px;font-weight:800}
.day .dcount{color:var(--muted);font-size:12px}
.day.today{border-color:var(--orange)}
.day.today .dnum,.day.today .dcount{color:var(--orange)}
.tabs{display:flex;gap:4px;border-bottom:1px solid var(--border);
flex-wrap:wrap;margin:14px 0}
.tabs button{min-height:44px;padding:8px 14px;background:transparent;
border:0;border-bottom:2px solid transparent;color:var(--muted)}
.tabs button[aria-current="page"]{color:var(--accent-text);
border-bottom-color:var(--accent);font-weight:700}
.btn{display:inline-flex;align-items:center;gap:6px;min-height:44px;
padding:8px 14px;border-radius:8px;border:1px solid var(--border);
background:var(--card);color:var(--text);max-width:100%;
white-space:normal;overflow-wrap:anywhere;text-align:left;font-weight:600}
.btn:hover{background:var(--card2)}
.btn.primary{background:var(--accent-dim);border-color:var(--accent);
color:var(--accent-text);font-weight:700}
.btn[disabled]{opacity:.55;cursor:not-allowed;border-style:dashed}
input,select{min-height:44px;font:inherit;background:var(--input-bg);
border:1px solid var(--border);border-radius:8px;color:var(--text);
padding:8px 12px;min-width:0}
.rbac-wrap{overflow-x:auto;max-width:100%}
table{width:100%;border-collapse:collapse;background:var(--card);
border:1px solid var(--border);border-radius:8px}
th,td{padding:8px 10px;border-bottom:1px solid var(--border);
text-align:left;vertical-align:top;overflow-wrap:anywhere}
th{color:var(--muted);font-size:11px;text-transform:uppercase}
.switch{width:56px;height:44px;min-height:44px;border-radius:99px;
border:1px solid var(--border);background:var(--switch-bg);
position:relative;flex:none}
.switch::after{content:"";position:absolute;top:6px;left:6px;
width:30px;height:30px;border-radius:50%;background:var(--faint)}
.switch[aria-checked="true"]{background:var(--accent-dim);
border-color:var(--accent)}
.switch[aria-checked="true"]::after{left:18px;background:var(--accent)}
.switch[disabled]{opacity:.55;cursor:not-allowed;border-style:dashed}
label:has(>input[type=checkbox]),label:has(>input[type=radio]){
display:flex;align-items:center;gap:8px;min-height:44px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.spread{display:flex;justify-content:space-between;gap:10px;
align-items:flex-start;flex-wrap:wrap}
.msgbody{white-space:pre-wrap;overflow-wrap:anywhere}
dialog{background:var(--card);color:var(--text);
border:1px solid var(--border);border-radius:12px;
width:min(760px,94vw);padding:0;box-shadow:none}
dialog::backdrop{background:rgba(0,0,0,.55)}
.palhead{display:flex;gap:10px;align-items:center;padding:12px}
.palhead input{flex:1;min-width:0}
.pallist{list-style:none;margin:0;padding:0 8px 8px;
max-height:60vh;overflow:auto}
.pallist .group{color:var(--faint);font-size:11px;
letter-spacing:.08em;padding:12px 10px 4px;text-transform:uppercase}
.pallist button{display:flex;gap:10px;align-items:center;width:100%;
min-height:44px;padding:8px 10px;background:transparent;border:0;
border-radius:8px;color:var(--text);text-align:left}
.pallist button:hover,.pallist button.active{background:var(--card2)}
.pallist .grow{flex:1;min-width:0;overflow-wrap:anywhere}
.palfoot{display:flex;justify-content:space-between;gap:10px;
padding:10px 14px;border-top:1px solid var(--border);
color:var(--muted);font-size:12px;flex-wrap:wrap}
.pager{display:flex;gap:10px;flex-wrap:wrap;align-items:center;
margin:12px 0;color:var(--muted)}
.bottomnav{display:none}
.rollback-link{display:inline-flex;align-items:center;
min-height:44px;padding:8px 12px;border:1px solid var(--border);
border-radius:8px;color:var(--text);white-space:nowrap;background:var(--card)}
.skel{min-height:92px}
.skel .bar{height:12px;border-radius:6px;background:var(--switch-bg);
margin:10px 0}
.skel .bar.short{width:55%}
.loadbar{height:8px;background:var(--switch-bg);border-radius:99px;
overflow:hidden;margin:10px 0}
.loadbar i{display:block;height:100%;width:0;background:var(--accent);
transition:width .25s ease}
.workfilters{display:flex;gap:8px;flex-wrap:wrap}
.workfilters input{flex:1 1 100%;min-width:0}
.workfilters select{flex:1 1 130px;min-width:0}
.mod-ico{display:inline-grid;place-items:center;width:34px;height:34px;
border-radius:8px;background:var(--accent-dim);color:var(--accent);
margin-bottom:6px}
.mod-ico svg{width:20px;height:20px}
.prio{display:inline-grid;place-items:center;min-width:34px;height:24px;
border-radius:6px;font-size:11px;font-weight:800;border:1px solid var(--border);
color:var(--muted);padding:0 6px}
.prio.hot{color:var(--red);border-color:var(--red);background:var(--red-dim)}
.prio.warm{color:var(--yellow);border-color:var(--yellow);
background:var(--yellow-dim)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
@media (max-width:1100px){.gate{display:none}table.rbac{display:none}}
@media (min-width:1101px){.rbac-cards{display:none}}
@media (max-width:1079px){
.g3,.g5{grid-template-columns:repeat(2,minmax(0,1fr))}
.g4:not(.stats){grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:899px){
.shell{grid-template-columns:1fr}.sidebar{display:none}
.content{padding:14px 14px 84px}
.bottomnav{display:grid;grid-template-columns:repeat(5,1fr);
position:fixed;left:0;right:0;bottom:0;z-index:9;height:57px;
background:var(--topbar);backdrop-filter:blur(8px);
border-top:1px solid var(--border);
padding-bottom:env(safe-area-inset-bottom)}
.bottomnav button{min-height:57px;background:transparent;border:0;
color:var(--muted);font-size:11.5px;display:grid;place-items:center;
gap:1px;padding:4px 2px;position:relative}
.bottomnav .ico svg{width:22px;height:22px}
.bottomnav button[aria-current="page"]{color:var(--accent)}
.bottomnav .navbadge{position:absolute;top:3px;right:calc(50% - 24px);
background:var(--yellow);color:#1a1405;border:0;font-weight:800;
font-size:10px;padding:0 5px}
html[data-theme="light"] .bottomnav .navbadge{color:#fff;background:#b3261e}
.avatar{display:none}
.crumbs{font-size:13px}}
@media (max-width:759px){
.g4.stats{grid-template-columns:1fr}
.g3,.g2,.g5,.g4:not(.stats){grid-template-columns:1fr}
.g3.modules{grid-template-columns:1fr}
.week{grid-template-columns:1fr;gap:6px}
.day{display:flex;align-items:center;gap:10px;
min-height:48px;padding:8px 12px;text-align:left}
.day .dow{min-width:28px}.day .dnum{font-size:15px}
.day .dcount{margin-left:auto;font-size:12px}
.tabs{display:grid;grid-template-columns:1fr;gap:2px;
border-bottom:0}
.tabs button{text-align:left;padding:10px 12px;
min-height:48px;border:1px solid var(--border);
border-radius:8px;background:var(--card)}
.tabs button[aria-current="page"]{background:var(--accent-dim)}
.tabs .btn{justify-content:flex-start;text-align:left;
min-height:48px}
.workcols{grid-template-columns:minmax(0,1fr)}
.workcols>div{display:none;min-width:0}
.workcols>div.active{display:block}}
@media (max-width:700px){
/* Mobil zjednodušený, ale kompletní (Jiří 30. 12.
   21:57): jedna věc na obrazovku, karty pod sebou,
   záložky svislý seznam, nic nechybí, jen o úroveň níž
   přes hledání a Více. Tablet a desktop beze změny. */
body{font-size:14px}
.content{padding:12px 12px 84px}
.card{padding:12px}
.chip{font-size:12px}
.topbar{flex-wrap:wrap;padding:8px 12px;gap:8px;min-height:0;
position:static}
.topbrand{display:block;flex:1 1 auto}
.crumbs{display:none}
body[data-project="1"] .crumbs{display:block;order:3;
flex:1 1 100%;font-size:14px;padding:2px 0}
body[data-project="1"] .crumbs b{font-size:16px}
.search{order:4;flex:1 1 100%;margin:0;min-height:48px}
.search kbd{display:none}
.search .grow{font-size:14px}
.mode{order:5;flex:1 1 auto}
.mode button{flex:1;min-height:48px}
.themebtn{order:1}
.bellbtn{order:2}
.iconbtn{width:48px;height:48px;min-height:48px}
.attn{flex-wrap:wrap}
.attn .meta{margin-left:28px;flex:1 1 100%}
.row .btn,.spread .btn{flex:1 1 100%;justify-content:center;
min-height:48px}
input,select{min-height:48px;width:100%}
.pager .btn{flex:1 1 auto;justify-content:center}
table{display:block;overflow-x:visible}
th,td{display:block;width:100%}
.palhead{padding:10px;gap:6px}
.palhead kbd{display:none}
dialog{width:calc(100vw - 16px)}}
</style></head><body data-mode="lide">
<div class="shell">
<aside class="sidebar">
<div class="brand">SYNTHESIS <span class="pipe">|</span> Control</div>
<div class="brand-sub">jeden domov každé funkce</div>
<nav class="nav" id="nav" aria-label="Vstupy"></nav>
<div class="sidefoot">
<span><b>Stav VPS</b> <span class="chip yellow" id="diskChip">disk ověřuju…</span></span>
<span id="vpsState">health ověřuju…</span>
<span class="side-person"><span class="avatar-sm" aria-hidden="true">SO</span><span><b>Sofie</b><br>agent</span></span>
<span class="side-person"><span class="avatar-sm owner" aria-hidden="true">JŠ</span><span><b>Jiří</b><br>majitel</span></span>
<span id="sideUser" class="faint">Jiří (majitel)</span>
<a class="rollback-link" href="/admin">Starý Control (rollback)</a>
</div></aside>
<div class="main">
<header class="topbar">
<span class="topbrand">SYNTHESIS <span class="pipe">|</span> Control</span>
<span class="crumbs"><span id="crumbPrefix">Control</span> / <b id="crumb">Přehled</b></span>
<button type="button" class="search" id="searchBtn" aria-label="Hledat v celém Controlu">
<span id="searchIco" aria-hidden="true"></span><span class="grow" id="searchText">Hledat funkci, projekt, úkol, člověka…</span>
<kbd>Ctrl K</kbd></button>
<span class="mode" role="group" aria-label="Režim">
<button type="button" id="modeLidi" aria-pressed="true">PRO LIDI</button>
<button type="button" id="modeAi" aria-pressed="false">PRO AI</button></span>
<span class="gate" id="gateChip">Brána: otevřená</span>
<button type="button" class="iconbtn themebtn" id="themeBtn" aria-label="Přepnout světlý a tmavý vzhled" title="Světlý / tmavý vzhled"></button>
<span class="avatar" id="avatar" title="Přihlášený uživatel">JŠ</span>
<button type="button" class="iconbtn bellbtn" id="bellBtn" aria-label="Vyžaduje pozornost" title="Vyžaduje pozornost"></button>
</header>
<main class="content" id="content" aria-live="polite">
<div id="skeleton" role="status" aria-label="Načítání">
<p class="muted" id="loadText">Načítám živá data… 0/7 zdrojů</p>
<div class="loadbar" role="progressbar" aria-label="Průběh načítání"
aria-valuemin="0" aria-valuemax="7" aria-valuenow="0" id="loadBar">
<i id="loadFill"></i></div>
<div class="grid g4 stats" aria-hidden="true">
<div class="card skel"><div class="bar short"></div><div class="bar"></div><div class="bar"></div></div>
<div class="card skel"><div class="bar short"></div><div class="bar"></div><div class="bar"></div></div>
<div class="card skel"><div class="bar short"></div><div class="bar"></div><div class="bar"></div></div>
<div class="card skel"><div class="bar short"></div><div class="bar"></div><div class="bar"></div></div>
</div>
<h2 aria-hidden="true">Vyžaduje pozornost</h2>
<div class="grid" aria-hidden="true">
<div class="card skel"><div class="bar short"></div><div class="bar"></div></div>
<div class="card skel"><div class="bar short"></div><div class="bar"></div></div>
<div class="card skel"><div class="bar short"></div><div class="bar"></div></div>
<div class="card skel"><div class="bar short"></div><div class="bar"></div></div>
<div class="card skel"><div class="bar short"></div><div class="bar"></div></div>
</div></div></main>
</div></div>
<nav class="bottomnav" id="bottomNav" aria-label="Vstupy"></nav>
<dialog id="palette" aria-label="Hledání">
<div class="palhead">
<input id="palInput" type="search" placeholder="Hledat funkci, projekt, úkol, člověka…"
autocomplete="off"><kbd>Ctrl+K</kbd><kbd>ESC</kbd></div>
<ul class="pallist" id="palList"></ul>
<div class="palfoot"><span id="palCount"></span>
<span>↑↓ navigace · Enter vybrat · Esc zavřít</span></div>
</dialog>
<script>
"use strict";
var ICONS={
prehled:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
projekty:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
prace:'<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="m8 12.5 2.8 2.8L16.5 9"/>',
lide:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.8-3.2 3-4.8 6-4.8s5.2 1.6 6 4.8"/><circle cx="17" cy="9" r="2.8"/><path d="M16.5 15.4c2.4.2 4 1.7 4.6 4.6"/>',
vice:'<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
hledat:'<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.8-4.8"/>',
zvonek:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15Z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
slunce:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19"/>',
mesic:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>',
varovani:'<path d="M12 3.5 22 20H2Z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r="1" fill="currentColor" stroke="none"/>',
obsah:'<path d="M5 3.5h11L20 7.5v13H5Z"/><path d="M15.5 3.5v4.5H20"/><path d="M8.5 12h7M8.5 15.5h7"/>',
licence:'<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3"/><path d="M16 7l3 3M13.5 9.5l2.5 2.5"/>',
chat:'<path d="M4 5h16v11H9l-5 4Z"/>',
posta:'<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
soubory:'<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/>',
server:'<rect x="3.5" y="4" width="17" height="7" rx="2"/><rect x="3.5" y="13" width="17" height="7" rx="2"/><circle cx="7.5" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="7.5" cy="16.5" r="1" fill="currentColor" stroke="none"/>',
trezor:'<rect x="3.5" y="4" width="17" height="16" rx="2"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5V10M12 14v1.5M8.5 12H10M14 12h1.5"/>',
stit:'<path d="M12 3 5 5.5v5.7c0 4.4 3 7.6 7 9.3 4-1.7 7-4.9 7-9.3V5.5Z"/><path d="m9 11.5 2.2 2.2L15.5 9.5"/>',
wiki:'<path d="M5 3.5h14v17H5Z"/><path d="M9 3.5v17"/>',
seznam:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none"/>',
napoveda:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5A2.6 2.6 0 1 1 12 12.8V14"/><circle cx="12" cy="17.2" r="1" fill="currentColor" stroke="none"/>',
nastaveni:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
pravidla:'<path d="M6 3.5h12v17H6Z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
balicky:'<path d="M12 3 4 7v10l8 4 8-4V7Z"/><path d="M4 7l8 4 8-4M12 11v10"/>',
publisher:'<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/><path d="M4 21h16"/>',
rbac:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.8-3.2 3-4.8 6-4.8 1.4 0 2.7.4 3.7 1.2"/><path d="m14.5 19.5 2 2 4-4.5"/>',
profily:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-3.8 4-5.7 7.5-5.7s6.5 1.9 7.5 5.7"/>',
kod:'<path d="m8 8-4.5 4L8 16M16 8l4.5 4L16 16"/>',
graf:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
fronta:'<path d="M4 6h13M4 12h13M4 18h8"/><path d="m17 15.5 3 2.5-3 2.5"/>',
zalohy:'<path d="M4 12a8 8 0 1 1 2.3 5.6"/><path d="M4 20v-5h5"/><path d="M12 8v4.5l3 2"/>'};
function icon(name){var sp=el("span",null,"ico");
sp.setAttribute("aria-hidden","true");
sp.innerHTML='<svg viewBox="0 0 24 24" fill="none" '+
'stroke="currentColor" stroke-width="1.9" stroke-linecap="round" '+
'stroke-linejoin="round">'+(ICONS[name]||ICONS.vice)+"</svg>";
return sp;}
var ENTRIES=[
["prehled","prehled","Přehled"],["projekty","projekty","Projekty"],
["prace","prace","Práce"],["lide","lide","Lidé a AI"],
["vice","vice","Více"]];
var state={entry:"prehled",projectId:null,tab:"stav",
messageId:null,workTab:"schranka",workFilter:"vsechny",
products:[],overview:null,messages:[],threads:[],ops:null,
session:null,registry:null,vps:null,people:[],peopleStatus:"loading",mode:"lide",
projPage:1,featPage:1,workPage:1,loaded:false,
mailbox:{status:"loading",window:null}};
function el(tag,text,cls){var n=document.createElement(tag);
if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function chip(text,kind){return el("span",text,"chip "+(kind||"plain"));}
var PAGE_CARDS=6;
function pager(box,total,page,onPage){
box.textContent="";box.className="pager";
var pages=Math.max(1,Math.ceil(total/PAGE_CARDS));
var cur=Math.min(pages,Math.max(1,page));
var prev=el("button","← Předchozí","btn");prev.type="button";
prev.disabled=cur<=1;
prev.addEventListener("click",function(){onPage(cur-1);});
var next=el("button","Další →","btn");next.type="button";
next.disabled=cur>=pages;
next.addEventListener("click",function(){onPage(cur+1);});
box.appendChild(prev);
box.appendChild(el("span","Strana "+cur+" z "+pages+
(total?" · položky "+((cur-1)*PAGE_CARDS+1)+"–"+
Math.min(cur*PAGE_CARDS,total)+" z "+total:"")));
box.appendChild(next);return cur;}
function api(path,opts){
opts=opts||{};opts.credentials="same-origin";
opts.headers=Object.assign({"accept":"application/json"},opts.headers||{});
if(opts.method&&opts.method!=="GET"&&state.session&&
state.session.csrfToken&&!opts.headers["x-csrf-token"])
opts.headers["x-csrf-token"]=state.session.csrfToken;
var ctrl=new AbortController();
var t=setTimeout(function(){ctrl.abort();},20000);
opts.signal=ctrl.signal;
return fetch("/"+path,opts).then(function(r){
clearTimeout(t);
if(r.status===401){location.assign("/novy/"+location.hash);
throw new Error("401");}
return r.json().catch(function(){return {};}).then(function(d){
if(!r.ok)throw new Error(d.message||d.error||("HTTP "+r.status));
return d;});
}).catch(function(e){clearTimeout(t);
throw new Error(e.name==="AbortError"
?"Spojení vypršelo (20 s), zkuste znovu.":e.message);});
}
function ago(iso){if(!iso)return"neověřeno";
var s=(Date.now()-Date.parse(iso))/1000;
if(!isFinite(s))return String(iso);
if(s<90)return"právě teď";if(s<3600)return"před "+Math.round(s/60)+" min";
if(s<86400)return"před "+Math.round(s/3600)+" h";
return"před "+Math.round(s/86400)+" dny";}
function project(){return state.products.filter(function(p){
return p.productId===state.projectId;})[0]||null;}
function diskPercent(){
var v=state.vps&&state.vps.summary;
if(v&&v.diskDfPercent!=null)return v.diskDfPercent;
if(v&&v.diskUsedPercent!=null)return v.diskUsedPercent;
var host=state.ops&&state.ops.host;
if(host&&host.diskDfPercent!=null)return host.diskDfPercent;
if(host&&host.diskUsedPercent!=null)return host.diskUsedPercent;
return null;}
function attentionItems(){
var items=[];var sum=svcSummary();var can=canonical();
var disk=diskPercent();
if(sum&&sum.down)items.push({level:"red",
title:sum.down+" "+(sum.down===1?"služba neběží":"služby neběží"),
desc:"Zkontroluj stav služeb ve Více, ať nic tiše nestojí.",
chip:"chyba",kind:"red",when:"dnes",go:"vice"});
if(disk!=null&&disk>=85)items.push({level:"red",
title:"Disk VPS je na "+Math.round(disk)+" %",
desc:"Disková brána je zavřená, dokud se neuvolní místo. "+
"Nic se nemaže bez brány Sofie.",
chip:"brána zavřená",kind:"red",when:"dnes",go:"vice"});
else if(disk!=null&&disk>=70)items.push({level:"yellow",
title:"Disk VPS je na "+Math.round(disk)+" %",
desc:"Blíží se diskovej bráně 85 %. Úklid jen přes bránu Sofie.",
chip:"pozor",kind:"yellow",when:"dnes",go:"vice"});
if(can&&can.cekaBrana)items.push({level:"yellow",
title:can.cekaBrana+" "+(can.cekaBrana===1?"úkol čeká":
can.cekaBrana<5?"úkoly čekají":"úkolů čeká")+" na bránu",
desc:"Hotové věci čekají na vyhodnocení brány, ne na Jiřího.",
chip:"čeká na bránu",kind:"yellow",when:"dnes",go:"prace"});
if(can&&can.hotovoBezEvidence)items.push({level:"yellow",
title:can.hotovoBezEvidence+" hotových bez důkazu",
desc:"Hotovo bez důkazu se nepočítá jako ověřené.",
chip:"chybí důkaz",kind:"yellow",when:"dnes",go:"prace"});
if(can&&can.stale)items.push({level:"yellow",
title:"Počty úkolů mohou být zastaralé",
desc:"Registr hlásí data po lhůtě, ověř před rozhodnutím.",
chip:"nesoulad dat",kind:"yellow",when:"dnes",go:"prace"});
if(state.peopleStatus==="error")items.push({level:"yellow",
title:"Tým a AI se nepodařilo načíst",
desc:"Počty týmu nejsou ověřené, zkus obnovit stránku.",
chip:"mezera",kind:"gapchip",when:"dnes",go:"lide"});
return items;}
function navBadges(){
var can=canonical();
return{prehled:attentionItems().length,
prace:can?can.open:null};}
function nav(){
var badges=navBadges();
["nav","bottomNav"].forEach(function(id){
var box=document.getElementById(id);box.textContent="";
ENTRIES.forEach(function(e){
var b=el("button");b.type="button";
b.appendChild(icon(e[1]));
if(id==="nav"){var lab=el("span",e[2],"grow");b.appendChild(lab);}
else b.appendChild(el("span",e[2]));
var n=badges[e[0]];
if(n){var bd=el("span",n>999?"999+":String(n),"navbadge");
bd.setAttribute("aria-label",n+" vyžaduje pozornost");
b.appendChild(bd);}
if(state.entry===e[0])b.setAttribute("aria-current","page");
b.addEventListener("click",function(){go(e[0]);});
box.appendChild(b);});});
var p=project();
document.body.dataset.project=p?"1":"0";
document.getElementById("crumbPrefix").textContent=
p?"Projekty":"Control";
document.getElementById("crumb").textContent=p?p.name:
(ENTRIES.filter(function(e){return e[0]===state.entry;})[0]||
["","","Stažení kódu"])[2];
var bell=document.getElementById("bellBtn");
if(bell){var old=bell.querySelector(".bellbadge");
if(old)old.remove();
var att=attentionItems().length;
if(att){var bb=el("span",att>99?"99+":String(att),"bellbadge");
bell.appendChild(bb);}
bell.setAttribute("aria-label",
"Vyžaduje pozornost: "+att);}
var disk=diskPercent();
var dc=document.getElementById("diskChip");
if(dc){dc.textContent=disk!=null?
"disk "+Math.round(disk)+" %":"disk neověřen";
dc.className="chip "+(disk!=null&&disk>=85?"red":
disk!=null&&disk>=70?"yellow":"green");}
}
// Hluboké odkazy (1.22.96): hash se čte při načtení a při
// každé změně (zpět/vpřed, obnova stránky).
function parseHash(){
var h=location.hash.replace(/^#/,"");
var parts=h.split("/").filter(Boolean).map(decodeURIComponent);
state.projectId=null;state.messageId=null;state.tab="stav";
if(!parts.length){state.entry="prehled";return;}
var head=parts[0];
if(head==="projekty"&&parts[1]){
state.entry="projekty";state.projectId=parts[1];
if(parts[2])state.tab=parts[2];return;}
if(head==="prace"&&parts[1]){
state.entry="prace";
if(parts[1]==="schranka"||parts[1]==="chat"||parts[1]==="lojza")
state.workTab=parts[1];
else state.messageId=parts[1];
return;}
if(head==="stazeni-kodu"){state.entry="stazeni-kodu";return;}
if(["prehled","projekty","prace","lide","vice"].includes(head)){
state.entry=head;return;}
state.entry="prehled";}
function go(entry,projectId,tab){
var hash=entry;
if(entry==="projekty"&&projectId)
hash+="/"+encodeURIComponent(projectId)+
(tab&&tab!=="stav"?"/"+tab:"");
if(location.hash==="#"+hash){parseHash();render();}
else location.hash=hash;}
function card(title){var c=el("div",null,"card");
if(title)c.appendChild(el("div",title,"muted"));return c;}
function statCard(title,big,sub){
var c=card();if(title)c.appendChild(el("div",title,"stat-title"));
if(big)c.appendChild(el("div",big,"big"));
if(sub)c.appendChild(el("div",sub,"muted"));return c;}
function summaryCard(title,lines,chipText,chipKind,goEntry){
var c=el("button",null,"card");c.type="button";
c.appendChild(el("div",title,"stat-title"));
lines.forEach(function(l){c.appendChild(el("div",l,"muted"));});
if(chipText)c.appendChild(chip(chipText,chipKind));
c.addEventListener("click",function(){go(goEntry);});
return c;}
function sectionHead(title,sub,linkText,goEntry){
var h=el("div",null,"section-head");
h.appendChild(el("h2",title));
if(sub)h.appendChild(el("span",sub,"sub"));
h.appendChild(el("span",null,"spacer"));
if(linkText){var a=el("a",linkText);a.href="#"+goEntry;
h.appendChild(a);}
return h;}
function loadProgress(){
var t=document.getElementById("loadText");
var b=document.getElementById("loadBar");
var f=document.getElementById("loadFill");
if(t)t.textContent="Načítám živá data… "+state.loadDone+
"/7 zdrojů";
if(b)b.setAttribute("aria-valuenow",String(state.loadDone));
if(f)f.style.width=Math.round(state.loadDone/7*100)+"%";}
function applyMailbox(v){
state.messages=v.messages||[];state.threads=v.threads||[];
state.mailbox={status:"ready",window:v.window||null};}
function refreshMailbox(){
if(state.mailbox.status==="loading"&&state.mailbox.started)return;
state.mailbox.started=true;
state.mailbox={status:"loading",started:true,window:state.mailbox.window};
if(state.entry==="prace")render();
api("v1/admin/agent-messages").then(function(v){
applyMailbox(v);if(state.entry==="prace")render();
}).catch(function(){
state.mailbox={status:"error",window:null};
if(state.entry==="prace")render();});}
function loadAll(){
state.loadStarted=Date.now();
state.loadDone=0;var core={};var rendered=false;
function maybeRender(){
var coreReady=core.overview&&core.products&&core.session;
var workReady=state.entry==="prace"&&
state.mailbox.status!=="loading";
if((coreReady||workReady)&&!rendered){
rendered=true;render();}}
function track(name,promise,apply){
return promise.then(function(v){apply(v);core[name]=true;
if(name==="people")state.peopleStatus="ready";},
function(){core[name]=true;
if(name==="mailbox")state.mailbox={status:"error",window:null};
if(name==="people")state.peopleStatus="error";})
.then(function(){state.loadDone++;loadProgress();
maybeRender();
// A-06: tezke zdroje po dokonceni prekresli
// Prehled, at nezustane Nacitam tym / zadny ukol
// z doby pred nactenim.
if(state.loaded||name==="people"||name==="mailbox")
render();});}
// Jádro první (1.22.101, C-05): těžké zdroje (schránka,
// registr, lidé) až po prvním vykreslení, ať Přehled
// nevisí na skeletonu kvůli oknu schránky.
var coreDone=Promise.allSettled([
track("ops",api("v1/admin/operations"),
function(v){state.ops=v;}),
track("products",api("v1/admin/products"),
function(v){state.products=v.products||v.items||[];}),
track("overview",api("v1/admin/overview"),
function(v){state.overview=v;}),
track("session",api("v1/admin/session"),function(v){
state.session=v;var em=v.email||"";
if(em){document.getElementById("avatar").textContent=
em.charAt(0).toUpperCase();
document.getElementById("avatar").title=em;
document.getElementById("sideUser").textContent=em;}})]);
var heavyDone=coreDone.then(function(){
var jobs=[
// A-07: okno schranky (az 791 kB) se na Prehledu
// netaha; nacte se az pri vstupu do Prace.
track("registry",api("v1/admin/ctrl-ui-registry?limit=1"),
function(v){state.registry=v;}),
track("vps",api("v1/admin/vps"),
function(v){state.vps=v;}),
track("people",api("v1/admin/stats/ai"),
function(v){state.people=(v.stats&&v.stats.rows)||[];})];
if(state.entry==="prace"&&state.workTab!=="lojza")
jobs.push(track("mailbox",
api("v1/admin/agent-messages"),applyMailbox));
else{state.loadDone++;loadProgress();}
return Promise.allSettled(jobs);});
return heavyDone
.then(function(){
state.loaded=true;
var sum=svcSummary();
document.getElementById("vpsState").textContent=sum?
"health ok · služby "+sum.ok+"/"+sum.total+
(sum.down?" · "+sum.down+" dole":""):"health ověřuju…";
render();});}
function services(){
var o=state.ops||{};var list=o.services||o.checks||[];
return list.map(function(s){return{
name:s.name||s.label||s.url||"služba",
url:s.url||s.link||"",version:s.version||"",
state:s.state||s.status||(s.ok?"ok":"unknown"),
latencyMs:s.latencyMs};});}
function svcSummary(){
var o=state.ops||{};
if(o.summary)return o.summary;
var svc=services();if(!svc.length)return null;
return{total:svc.length,
ok:svc.filter(function(s){return s.state==="ok";}).length,
prepared:svc.filter(function(s){
return s.state==="prepared";}).length,
down:svc.filter(function(s){return s.state==="down";}).length,
unknown:svc.filter(function(s){
return s.state==="unknown";}).length};}
function canonical(){
return state.overview&&state.overview.canonicalTaskCounts;}
function threadRoot(t){
return state.messages.filter(function(m){
return String(m.id)===String(t.rootId);})[0]||null;}
function openThreads(){
return state.threads.filter(function(t){
return t.isTask&&t.open;});}
function openTasks(){
var th=openThreads().map(threadRoot).filter(Boolean);
if(th.length)return th;
return state.messages.filter(function(m){
return !/hotovo|done|answered|closed/i.test(
String(m.derivedTaskStatus||m.progressState||m.status||""));});}
function prio(m){var p=String(m.priority||"").toLowerCase();
if(p==="high"||p==="p1"||p==="1")return"P1";
if(p==="p2"||p==="2")return"P2";
if(p==="low"||p==="p4"||p==="4")return"P4";return"P3";}
function taskState(m){
var t=state.threads.filter(function(x){
return String(x.rootId)===String(m.threadRootId||m.id);})[0];
return (t&&(t.canonicalStateLabel||t.stateLabel))||
m.derivedTaskStatusLabel||m.taskStatusLabel||
m.progressState||m.status||"Zadání";}
function taskCard(m){var b=el("button",null,"card attn");
b.type="button";
var pr=prio(m);
var badge=el("span",pr,"prio "+(pr==="P1"?"hot":
pr==="P2"?"warm":""));b.appendChild(badge);
var body=el("div",null,"body");
body.appendChild(el("b",m.subject||"(bez předmětu)"));
body.appendChild(el("div",(m.senderActor||m.senderName||
m.sender||"—")+" · "+ago(m.createdAt),"muted"));
var idLine=el("div","TSK-"+m.id,"mono ai-only");
body.appendChild(idLine);b.appendChild(body);
var meta=el("div",null,"meta");
meta.appendChild(chip(String(taskState(m)),"blue"));
b.appendChild(meta);
b.appendChild(el("span","›","faint"));
b.title="Vlastní stránka zprávy /novy/#prace/"+m.id;
b.addEventListener("click",function(){
location.hash="prace/"+m.id;});
return b;}
var renderSeq=0;
function render(){
var seq=++renderSeq;
var box=document.getElementById("content");
nav();
// C05-2: render do oddeleneho fragmentu a atomicka
// vymena obsahu; souběžne render() (hashchange +
// dokonceni zdroju) uz nevykresli dve sady zalozek
// a bloku pod sebe na tabletu.
var frag=document.createElement("div");
if(state.entry==="prace"&&state.messageId)
renderMessage(frag);
else if(state.entry==="projekty"&&state.projectId)
renderProject(frag);
else({prehled:renderOverview,projekty:renderProjects,
prace:renderWork,lide:renderPeople,vice:renderMore,
"stazeni-kodu":renderCodeDownload}
[state.entry]||renderOverview)(frag);
if(seq!==renderSeq)return;
box.textContent="";
while(frag.firstChild)box.appendChild(frag.firstChild);}
function registryText(){
var r=state.registry;
if(!r)return"registr se načítá…";
var nove=Math.max(0,(r.coveredInThisWave||0)-
(r.totalInRegistry||0)-(r.catalogItems||0));
return "hlavní číslo "+r.totalInRegistry+" původních ID ("+
r.originalIdsPresent+" plných + "+(r.aliasItems||0)+
" aliasů, alias není funkce); celkem "+r.coveredInThisWave+
" položek = původní + "+(r.catalogItems||0)+
" katalogu inventury + "+nove+" nových položek";}
function renderOverview(box){
var sum=svcSummary();var can=canonical();
var att=attentionItems();
box.appendChild(el("h1","Přehled"));
var now=new Date();
box.appendChild(el("p","Aktualizováno "+
now.toLocaleDateString("cs-CZ")+", "+
now.toLocaleTimeString("cs-CZ",{hour:"2-digit",
minute:"2-digit"})+".","updated"));
var disk=diskPercent();
var ver=(state.overview&&state.overview.version)||
(state.ops&&state.ops.diagnostics&&
state.ops.diagnostics.controlVersion);
var g=el("div",null,"grid g4 stats");
g.appendChild(summaryCard("Služby a VPS",
[sum?sum.ok+" běží · health ok":"ověřuju služby…",
disk!=null?"disk VPS "+Math.round(disk)+" %":
"disk zatím neověřen"],
sum&&sum.down?"pozor: něco neběží":"brána otevřená",
sum&&sum.down?"yellow":"green","vice"));
g.appendChild(summaryCard("Rozhodnutí a úkoly",
[att.length+" vyžaduje pozornost",
can?(can.cekaBrana||0)+" na bráně · "+can.open+
" otevřených":"počty se načítají…"],
can&&can.hotovoBezEvidence?
"chybí důkaz: "+can.hotovoBezEvidence:"důkazy v pořádku",
can&&can.hotovoBezEvidence?"yellow":"green","prace"));
g.appendChild(summaryCard("Poslední nasazení",
[ver?"Control "+ver:"verze se načítá…",
sum?"health ok · služby "+sum.ok+"/"+sum.total:
"health ověřuju…"],
"ověřeno","green","vice"));
var teamNames=state.people.length?
state.people.map(function(x){return x.name;}).join(", "):
"Sofie, Klára, Tomáš, Nela";
g.appendChild(summaryCard("Tým a AI",
["Jiří majitel",teamNames],
state.peopleStatus==="error"?"neověřeno":"aktivní",
state.peopleStatus==="error"?"yellow":"green","lide"));
box.appendChild(g);
box.appendChild(sectionHead("Vyžaduje pozornost",
att.length?"nejdůležitější tři z "+att.length:
"nic tu teď nečeká","Všechny","prace"));
var attBox=el("div",null,"grid");
if(!att.length){var okRow=el("div",null,"card attn");
var w0=icon("prace");w0.className="ico warn green";
okRow.appendChild(w0);
var b0=el("div",null,"body");
b0.appendChild(el("b","Všechno v pořádku"));
b0.appendChild(el("div",
"Žádná služba dole, žádná zavřená brána, důkazy sedí.","muted"));
okRow.appendChild(b0);
okRow.appendChild(chip("ověřeno","green"));
attBox.appendChild(okRow);}
att.slice(0,3).forEach(function(a){
var row=el("button",null,"card attn");row.type="button";
var w=icon("varovani");w.className="ico warn "+a.level;
row.appendChild(w);
var body=el("div",null,"body");
body.appendChild(el("b",a.title));
body.appendChild(el("div",a.desc,"muted"));
row.appendChild(body);
var meta=el("div",null,"meta");
meta.appendChild(chip(a.chip,a.kind));
meta.appendChild(el("span",a.when,"when"));
row.appendChild(meta);
row.addEventListener("click",function(){go(a.go);});
attBox.appendChild(row);});
box.appendChild(attBox);
var dowNames=["PO","ÚT","ST","ČT","PÁ","SO","NE"];
var monday=new Date(now);var shift=(now.getDay()+6)%7;
monday.setDate(now.getDate()-shift);monday.setHours(0,0,0,0);
box.appendChild(sectionHead("Můj týden",
"dnes "+dowNames[shift]+" "+now.getDate()+".",
"Celý týden","prace"));
var week=el("div",null,"week");
for(var i=0;i<7;i++){var d=new Date(monday);
d.setDate(monday.getDate()+i);
var day=el("button",null,"day"+(i===shift?" today":""));
day.type="button";
day.appendChild(el("div",dowNames[i],"dow"));
day.appendChild(el("div",d.getDate()+".","dnum"));
var cnt=null;
if(state.mailbox.status==="ready"){
cnt=state.messages.filter(function(m){
var t=Date.parse(m.createdAt||"");
return t>=d.getTime()&&t<d.getTime()+86400000;}).length;}
day.appendChild(el("div",cnt==null?"—":
cnt===0?"—":cnt+"× zpráva","dcount"));
day.setAttribute("aria-label",dowNames[i]+" "+d.getDate()+
"."+(i===shift?", dnes":""));
day.addEventListener("click",function(){go("prace");});
week.appendChild(day);}
box.appendChild(week);
var active=state.products.filter(function(x){
return x.status==="active"||x.status==="aktivni"||x.activatedAt;}).length;
var beta=Math.max(0,state.products.length-active);
box.appendChild(sectionHead("Projekty a služby",
state.products.length+" v registru, jména až uvnitř projektu",
"Všechny","projekty"));
var g2=el("div",null,"grid g4");
g2.appendChild(summaryCard("Aktivní projekty",
[state.products.length?active+" "+(active===1?"projekt":
active<5?"projekty":"projektů"):"načítám…"],
"běží","green","projekty"));
g2.appendChild(summaryCard("Připravované projekty",
[state.products.length?beta+" "+(beta===1?"projekt":
beta<5?"projekty":"projektů"):"načítám…"],
"beta","purple","projekty"));
g2.appendChild(summaryCard("Služby",
[sum?sum.ok+" z "+sum.total+" běží":"ověřuju…"],
sum&&sum.down?"problém":"běží",
sum&&sum.down?"yellow":"green","vice"));
g2.appendChild(summaryCard("Mezera k dostavění",
["Chybí důkaz nebo endpoint"],
"mezera","gapchip","vice"));
box.appendChild(g2);
var scope=state.overview&&state.overview.projectScope;
if(scope&&scope!=="all")box.appendChild(el("p",
"Vidíš jen projekty svého oprávnění ("+state.products.length+
"); celek Synthesis může být větší.","muted"));
var aiBox=el("div",null,"ai-only");
aiBox.appendChild(sectionHead("Parita funkcí a registr",
"jen pohled Pro AI",null,null));
var aiCard=card();
aiCard.appendChild(el("div",registryText(),"mono"));
if(can)aiCard.appendChild(el("div",
"kanonické počty: otevřených "+can.open+" z "+can.total+
", čeká na bránu "+can.cekaBrana+
(can.stale?", data mohou být zastaralá":""),"mono"));
aiBox.appendChild(aiCard);box.appendChild(aiBox);}
function svcForProduct(id){
var map={BEZPECNE_SE_SAMEM:"api",TATA_MA_PRAVO:"web",
CONTROL:"control",SYNTHESIS_CONTROL:"control",
RODINNY_KALENDAR:"kalendar",KALENDAR:"kalendar"};
var sid=map[id];if(!sid)return null;
return services().filter(function(s){
return s.id===sid;})[0]||null;}
function projectLiveText(p){
var s=svcForProduct(p.productId);
if(!s)return null;
var parts=[];
if(s.version)parts.push("verze "+s.version);
parts.push("stav: "+(s.state==="ok"?"běží":
s.state==="prepared"?"připravená":
s.state==="down"?"dole":"ověřuje se"));
return parts.join(" · ");}
function byProduct(id){
var rows=(state.overview&&state.overview.byProduct)||[];
return rows.filter(function(r){
return r.productId===id;})[0]||null;}
function renderProjects(box){
var head=el("div",null,"spread");
head.appendChild(el("h1","Projekty"));
var reg=el("a","+ Registrovat projekt","btn primary");
reg.href="/admin#projekty/seznam";head.appendChild(reg);
box.appendChild(head);
var scope=state.overview&&state.overview.projectScope;
box.appendChild(el("p","Všechny projekty a služby z registru ("+
state.products.length+"). Co v registru chybí, je žlutá "+
"čárkovaná mezera k dostavění."+(scope&&scope!=="all"?
" Vidíš jen své oprávnění.":""),"muted"));
var tools=el("div",null,"row");
var search=document.createElement("input");
search.type="search";search.placeholder="Hledat projekt...";
search.setAttribute("aria-label","Hledat projekt");
search.style.flex="1 1 220px";
var status=document.createElement("select");
status.setAttribute("aria-label","Filtr stavu projektu");
status.style.flex="1 1 160px";
status.innerHTML="<option value=''>Stav: všechny</option>"+
"<option value='active'>Aktivní</option>"+
"<option value='prepared'>Připravované / Beta</option>"+
"<option value='archived'>Archivované</option>";
tools.appendChild(search);tools.appendChild(status);
box.appendChild(tools);
var grid=el("div",null,"grid g3");box.appendChild(grid);
var foot=el("p","","muted");box.appendChild(foot);
var pagerBox=el("div");box.appendChild(pagerBox);
function draw(){grid.textContent="";
var q=search.value.toLowerCase();
var found=state.products.filter(function(p){
return(!q||(p.name+" "+p.productId).toLowerCase().includes(q))&&
(!status.value||p.status===status.value);});
state.projPage=pager(pagerBox,found.length,state.projPage,
function(n){state.projPage=n;draw();});
var shown=found.slice((state.projPage-1)*PAGE_CARDS,
state.projPage*PAGE_CARDS);
foot.textContent="Celkem "+state.products.length+
" projektů · Zobrazeno "+shown.length+" z "+found.length+
" odpovídajících filtru";
shown.forEach(function(p){var b=el("button",null,"card");
b.type="button";
var top=el("div",null,"spread");
top.appendChild(el("b",p.name));
top.appendChild(chip(p.status==="active"?"běží":
p.status==="archived"?"archiv":"beta",
p.status==="active"?"green":"purple"));b.appendChild(top);
var bp=byProduct(p.productId);
var live=projectLiveText(p);
var meta=[live,bp?"instalací "+bp.installationsTotal+
" (aktivních 30 dní "+bp.installationsActive30d+")":null]
.filter(Boolean).join(" · ");
if(meta)b.appendChild(el("div",meta,"muted"));
if(p.description)b.appendChild(el("div",p.description,"muted"));
b.appendChild(el("div","Aktualizováno: "+
(p.updatedAt?new Date(p.updatedAt).toLocaleString("cs-CZ"):
"neověřeno"),"muted"));
var feats=p.features||[];
var sens=feats.filter(function(f){return f.sensitive;}).length;
b.appendChild(el("div",feats.length?
feats.filter(function(f){return f.enabled;}).length+" z "+
feats.length+" funkcí zapnutých":"funkce zatím neověřeny","muted"));
b.appendChild(chip("brána otevřená","green"));
var foot=el("div",null,"spread");
foot.appendChild(el("span",p.productId,"mono ai-only"));
foot.appendChild(el("span","Otevřít ›"));b.appendChild(foot);
b.addEventListener("click",function(){
go("projekty",p.productId);});
grid.appendChild(b);});
if(!grid.children.length)
grid.appendChild(statCard("","Žádný projekt neodpovídá",""));}
[search,status].forEach(function(n){
n.addEventListener("input",function(){state.projPage=1;draw();});
n.addEventListener("change",function(){state.projPage=1;draw();});});
draw();}
function adminProjectLink(p,label,hash,kind){
var a=el("a",label,"btn "+(kind||""));
a.href="/admin#"+(hash||"projekty/projekt");
a.title="Otevře administraci projektu "+p.name+" ("+p.productId+")";
a.addEventListener("click",function(){
try{localStorage.setItem("synthesis-control-project",
p.productId);}catch(e){}});
return a;}
function renderProject(box){
var p=project();
var back=el("button","← Projekty","btn");back.type="button";
back.addEventListener("click",function(){go("projekty");});
box.appendChild(back);
if(!p){var gap=card();gap.className="card gap";
gap.appendChild(el("b","Projekt "+state.projectId+
" není v tvém oprávnění nebo neexistuje (zatím neověřeno)."));
box.appendChild(gap);return;}
var head=card();var top=el("div",null,"spread");
var title=el("div");title.appendChild(el("h1",p.name));
var liveHead=projectLiveText(p);
title.appendChild(el("div",(liveHead?liveHead+" · ":"")+
"aktualizováno "+
(p.updatedAt?new Date(p.updatedAt).toLocaleString("cs-CZ"):
"neověřeno"),"muted"));
title.appendChild(el("div",p.productId,"mono ai-only"));
top.appendChild(title);
top.appendChild(chip(p.status==="active"?"běží":
p.status==="archived"?"archiv":"beta",
p.status==="active"?"green":"purple"));head.appendChild(top);
var actions=el("div",null,"row");
actions.appendChild(adminProjectLink(p,
"Veřejná aktivace v administraci (brána)"));
actions.appendChild(adminProjectLink(p,
"Pozastavit v administraci (brána)"));
actions.appendChild(adminProjectLink(p,
"Skrýt v administraci (brána)"));
head.appendChild(actions);
head.appendChild(el("p","Aktivace, pozastavení i skrytí jsou "+
"citlivé přepínače: tady se nemění, otevírají se v "+
"administraci tohohle projektu. Přepínače funkcí níž se "+
"ukládají hned po přepnutí, žádné falešné Uložit.","muted"));
box.appendChild(head);
var tabs=el("div",null,"tabs");
[["stav","Stav"],["funkce","Funkce"],["obsah","Obsah"],
["lide","Lidé"],["nastaveni","Nastavení"],["dukazy","Důkazy"]
].forEach(function(t){var b=el("button",t[1]);b.type="button";
if(state.tab===t[0])b.setAttribute("aria-current","page");
b.addEventListener("click",function(){
go("projekty",p.productId,t[0]);});
tabs.appendChild(b);});
box.appendChild(tabs);
if(state.tab==="funkce")return renderFeatures(box,p);
var c=card();
var bp=byProduct(p.productId);
if(state.tab==="stav"){
c.appendChild(el("p","Stav: "+p.status+
(p.activatedAt?" · aktivováno "+ago(p.activatedAt):"")+
(bp?" · instalací "+bp.installationsTotal+
", aktivních 30 dní "+bp.installationsActive30d+
", API klíčů "+bp.apiKeysActive:"")+
(projectLiveText(p)?" · "+projectLiveText(p)+".":".")));
}else{
c.appendChild(el("p","Záložka "+state.tab+" projektu "+p.name+
" žije v administraci projektu; nový Control ji otevírá "+
"s ID projektu, nic se neduplikuje. Vlastní adresa záložky: "+
"/novy/#projekty/"+p.productId+"/"+state.tab));
}
c.appendChild(adminProjectLink(p,
"Otevřít v administraci projektu "+p.name,null,"primary"));
box.appendChild(c);}
function renderFeatures(box,p){
box.appendChild(el("h2","Funkce"));
var feats=p.features||[];
box.appendChild(el("p","Přepínače funkcí projektu · "+
feats.length+" registrovaných capabilities","muted"));
var tools=el("div",null,"row");
var fq=document.createElement("input");fq.type="search";
fq.placeholder="Hledat funkci...";
fq.setAttribute("aria-label","Hledat funkci");
tools.appendChild(fq);box.appendChild(tools);
var status=el("p","","muted");box.appendChild(status);
var grid=el("div",null,"grid g2");box.appendChild(grid);
var pagerBox=el("div");box.appendChild(pagerBox);
function drawFeats(){grid.textContent="";
var q=fq.value.toLowerCase();
var found=feats.filter(function(f){
return !q||((f.name||"")+" "+f.key).toLowerCase().includes(q);});
state.featPage=pager(pagerBox,found.length,state.featPage,
function(n){state.featPage=n;drawFeats();});
found.slice((state.featPage-1)*PAGE_CARDS,
state.featPage*PAGE_CARDS).forEach(function(f){
var on=f.enabled===true;var sensitive=f.sensitive===true;
var c=card();if(sensitive)c.style.borderColor="#3a2a55";
var top=el("div",null,"spread");
top.appendChild(el("b",f.name||f.key));
var sw=el("button",null,"switch");sw.type="button";
sw.setAttribute("role","switch");
sw.setAttribute("aria-checked",on?"true":"false");
sw.setAttribute("aria-label",f.name||f.key);
var right=el("span",null,"row");
right.appendChild(el("span",on?"Zapnuto":"Vypnuto","muted"));right.appendChild(sw);
top.appendChild(right);c.appendChild(top);
c.appendChild(el("div",p.productId+" · "+f.key,"mono ai-only"));
if(f.description)c.appendChild(el("p",f.description,"muted"));
c.appendChild(chip(sensitive?
"citlivá funkce · přepnutí přes bránu":
on?"běží":"vypnuto",
sensitive?"purple":on?"green":""));
c.appendChild(el("div","Endpoint: POST /v1/admin/products/"+
p.productId+"/features/"+f.key,"mono ai-only"));
if(sensitive){
sw.disabled=true;
sw.title="Citlivá funkce: přepnutí jen bránou v administraci";
c.appendChild(el("div","Vyžaduje bránu Jiřího; tady se "+
"citlivé přepínače nemění.","muted"));
c.appendChild(adminProjectLink(p,
"Přepnout v administraci projektu","projekty/prepinace"));
}else{
sw.title="Přepnout hned přes API";
sw.addEventListener("click",function(){
sw.disabled=true;status.textContent="Ukládám "+(f.name||f.key)+"…";
api("v1/admin/products/"+encodeURIComponent(p.productId)+
"/features/"+encodeURIComponent(f.key),
{method:"POST",headers:{"content-type":"application/json"},
body:JSON.stringify({enabled:!on,
expectedVersion:f.version,expectedEnabled:on})})
.then(function(d){
var nf=d.feature||d;
f.enabled=nf.enabled===true?!on:nf.enabled;
if(nf.version!=null)f.version=nf.version;
status.textContent="Uloženo: "+(f.name||f.key)+" "+
(f.enabled?"ON":"OFF")+".";drawFeats();})
.catch(function(e){sw.disabled=false;
status.textContent="Nepodařilo se uložit: "+e.message;});
});}
grid.appendChild(c);});
var gap=card();gap.className="card gap";
gap.appendChild(el("b","CHYBÍ DŮKAZ"));
gap.appendChild(el("p","Funkce bez živého retestu jsou "+
"Zatím neověřeno; registr CTRL-UI je dohledatelný přes Ctrl+K."));
grid.appendChild(gap);
if(!found.length)grid.appendChild(
statCard("","Žádná funkce neodpovídá hledání",""));}
fq.addEventListener("input",function(){
state.featPage=1;drawFeats();});
if(!feats.length){
grid.appendChild(statCard("","Přepínače zatím neověřeny",
"API projektu nevrátilo funkce"));}
else drawFeats();
var foot=el("div",null,"row");
foot.appendChild(adminProjectLink(p,"Historie změn",
"projekty/prepinace"));
foot.appendChild(el("span",
"Kontrakt generovaný z kódu · přepnutí se ukládá hned","muted"));
box.appendChild(foot);}
function myMessages(){
var em=(state.session&&state.session.email||"").toLowerCase();
return openTasks().filter(function(m){
if(!em)return false;
return [m.recipientEmail,m.assigneeActor,m.recipientActor]
.some(function(v){return v&&
String(v).toLowerCase().includes(em);});});}
function proofMessages(){
return openThreads().filter(function(t){
return t.canonicalState==="CEKA_BRANA"||t.waitingFor||
/ceka|waiting|dukaz/i.test(String(t.state||""));})
.map(threadRoot).filter(Boolean);}
function renderLojzaQueue(box){
var c=card();c.className="card active";
c.appendChild(el("h2","Fronta Lojzy — tahání úkolů"));
c.appendChild(el("p","Pilot: Lojza nově nepřiřazuje. "+
"Volná AI si další úkol vytáhne sama podle role, práv "+
"a projektu; bránové úkoly se nenabízejí. Priorita "+
"1–10 stárne, zámek 45 minut s heartbeatem, limit "+
"1 hlavní a nejvýš 2 malé úkoly.","muted"));
var status=el("p","Načítám živý stav fronty…","muted");
c.appendChild(status);
var list=el("div",null,"grid");c.appendChild(list);
var back=el("a","Zpět na schránku práce","btn");
back.href="#prace/schranka";c.appendChild(back);
box.appendChild(c);
// C05-2: lehky endpoint + 30s cache a dedupe
// rozbehnuteho dotazu; opakovane rendery uz
// netahaji 1 MB prehled Lojzy znovu a znovu.
var nowMs=Date.now();
if(state.lojzaCache&&nowMs-state.lojzaCache.at<30000){
drawLojza(state.lojzaCache.data);return;}
if(state.lojzaPending){state.lojzaPending.then(drawLojza)
.catch(function(){status.textContent=
"Živý stav fronty se nepodařilo načíst (mezera).";});
return;}
state.lojzaPending=api("v1/admin/lojza?lehky=1");
state.lojzaPending.then(function(v){
state.lojzaCache={at:Date.now(),data:v};
state.lojzaPending=null;drawLojza(v);})
.catch(function(){state.lojzaPending=null;
status.textContent="Živý stav fronty se nepodařilo "+
"načíst (mezera); pilot se z tohohle pohledu "+
"netvrdí jako ověřený.";});
function drawLojza(v){
var l=v.lojza||{};var on=!!(l.settings&&
l.settings.pullPilotEnabled);
status.textContent=on?
"Pilot tahání je zapnutý. Endpointy: "+
"GET /v1/agent/lojza/queue · "+
"POST /v1/agent/lojza/next · CTRL-UI-7010 až 7012.":
"Pilot tahání je vypnutý v nastavení Lojzy; "+
"platí staré přiřazování.";
var open=(l.assignments||[]).filter(function(a){
return a.state!=="uzavreno"&&
a.state!=="archiv_duplicita";}).slice(0,10);
list.textContent="";
if(!open.length){list.appendChild(el("p",
"Ve frontě teď nic nečeká.","muted"));return;}
open.forEach(function(a){var t=card();
t.appendChild(el("b",a.title||a.key));
t.appendChild(el("div",(a.project?a.project+" · ":"")+
(a.stateLabel||a.state)+(a.gate?" · brána":""),"muted"));
list.appendChild(t);});
}}
function renderWork(box){
box.appendChild(el("h1","Práce"));
box.appendChild(el("p","Jeden registr úkolů nad checklistem, "+
"schránkou i frontou. Co čeká na důkaz, je žlutě.","muted"));
if(state.workTab!=="lojza"&&
state.mailbox.status==="loading"&&state.loaded)
refreshMailbox();
var tabs=el("div",null,"tabs");
[["vsechny","Všechny"],["moje","Moje"],
["dukaz","Na důkaz"]]
.forEach(function(t){var b=el("button",t[1]);b.type="button";
if(state.workFilter===t[0])b.setAttribute("aria-current","page");
b.addEventListener("click",function(){
state.workFilter=t[0];state.workPage=1;render();});
tabs.appendChild(b);});
var nt=el("a","+ Nový úkol","btn primary");
nt.href="/admin#lide/schranka";tabs.appendChild(nt);
box.appendChild(tabs);
var workTabs=el("div",null,"tabs");
[["schranka","Schránka"],["chat","Chat"],["lojza","Lojza"]]
.forEach(function(t){var b=el("button",t[1]);b.type="button";
if(state.workTab===t[0])b.setAttribute("aria-current","page");
b.addEventListener("click",function(){
location.hash="prace/"+t[0];});
workTabs.appendChild(b);});
box.appendChild(workTabs);
var subLinks=el("div",null,"tabs");
[["Schránka","#prace/schranka"],["Chat","#prace/chat"],
["Lojza","#prace/lojza"],["Fronta úkolů","/fronta/"],
["Brány","/admin#provoz/brany"],["Wiki","/pamet/"]]
.forEach(function(x){var l=el("a",x[0],"btn");l.href=x[1];
subLinks.appendChild(l);});
box.appendChild(subLinks);
if(state.workTab==="lojza"){renderLojzaQueue(box);return;}
var cols=el("div",null,"grid g2 workcols");
var left=card();if(state.workTab==="schranka")
left.className="card active";
left.appendChild(el("h2","Schránka práce"));
var can=canonical();
var mb=state.mailbox||{status:"loading"};
var win=mb.window;
var winText=mb.status==="loading"?
"Načítám okno schránky… (posledních 200 zpráv), "+
"počty zatím nejsou konečné.":
mb.status==="error"?
"Okno schránky se nepodařilo načíst (mezera); "+
"počty nejsou ověřené, zkuste obnovit okno.":
"Strukturovaný přehled úkolů · "+openTasks().length+
" otevřených vláken v načteném okně"+
(win?" (posledních "+win.returned+" z "+
win.totalMessages+" zpráv"+
(win.truncated?", starší zprávy jsou mimo okno "+
"a najde je schránka administrace":"")+")":"")+
(can?" · registr celkem "+can.open+" otevřených z "+
can.total+(can.stale?" (data mohou být zastaralá)":""):"")+
" · přílohy týmu bez limitu, společné úložiště schránky "+
"a chatu (SHA-256)";
left.appendChild(el("p",mb.status==="ready"?
openTasks().length+" otevřených úkolů v načteném okně.":
mb.status==="error"?"Schránku se nepodařilo načíst.":
"Načítám schránku…","muted"));
left.appendChild(el("p",winText,"muted ai-only"));
var refreshWin=el("button","Obnovit okno schránky","btn");
refreshWin.type="button";
refreshWin.addEventListener("click",refreshMailbox);
left.appendChild(refreshWin);
var filt=el("div",null,"workfilters");
var fq=document.createElement("input");
fq.placeholder="Hledat ve schránce…";fq.setAttribute(
"aria-label","Hledat ve schránce");
var fs=document.createElement("select");
fs.setAttribute("aria-label","Filtr stavu");
[["","Všechny stavy"],["zadano","zadano"],["prijato","prijato"],
["pracuje","pracuje"],["bloker","bloker"],["hotovo","hotovo"]]
.forEach(function(v){var o=document.createElement("option");
o.value=v[0];o.textContent=v[1];fs.appendChild(o);});
filt.appendChild(fq);filt.appendChild(fs);left.appendChild(filt);
var list=el("div",null,"grid");
var pagerBox=el("div");
function baseList(){
if(state.workFilter==="moje")return myMessages();
if(state.workFilter==="dukaz")return proofMessages();
return openTasks();}
function drawWork(){list.textContent="";
var q=fq.value.toLowerCase();
var found=baseList().filter(function(m){
var hay=((m.subject||"")+" "+(m.body||"")+" "+
(m.senderActor||"")+" "+(m.recipientEmail||"")+" "+
(m.productId||"")+" "+m.id+" "+taskState(m)).toLowerCase();
var st=String(m.taskStatus||m.progressState||m.status||"");
return(!q||hay.includes(q))&&(!fs.value||st===fs.value);});
state.workPage=pager(pagerBox,found.length,state.workPage,
function(n){state.workPage=n;drawWork();});
found.slice((state.workPage-1)*PAGE_CARDS,
state.workPage*PAGE_CARDS).forEach(function(m){
list.appendChild(taskCard(m));});
if(!found.length&&state.mailbox.status==="loading")
list.appendChild(el("p",
"Načítám okno schránky… úkoly se doplní, "+
"zatím to není prázdný seznam.","muted"));
else if(!found.length&&state.mailbox.status==="error")
list.appendChild(el("p",
"Okno schránky není načtené, seznam úkolů "+
"není ověřený.","muted"));
else if(!found.length)
list.appendChild(el("p","V tomhle pohledu žádný úkol není."+
(state.workFilter==="moje"?" Přiřazení se pozná podle "+
"přihlášeného e-mailu.":""),"muted"));}
fq.addEventListener("input",function(){
state.workPage=1;drawWork();});
fs.addEventListener("change",function(){
state.workPage=1;drawWork();});
drawWork();
left.appendChild(list);left.appendChild(pagerBox);
cols.appendChild(left);
var right=card();if(state.workTab==="chat")
right.className="card active";
right.appendChild(el("h2","Společný chat"));
right.appendChild(el("p",
"Propojený s úkoly · @Jiří, @Sofie, @Klára, @Tomáš, @Nela","muted"));
var msgs=el("div",null,"grid");right.appendChild(msgs);
function chatGap(){
msgs.textContent="";var gap=card();gap.className="card gap";
gap.appendChild(el("b",
"Společný chat tady není dostupný pro tvůj účet (mezera, zatím neověřeno)."));
var a=el("a","Otevřít SYNTHESIS | Chat","btn");
a.href="/chat";gap.appendChild(el("div"));gap.appendChild(a);
msgs.appendChild(gap);}
function loadChat(){
msgs.textContent="";
msgs.appendChild(el("p","Načítám zprávy…","muted"));
api("v1/chat/rooms/spolecne/access")
.then(function(acc){
if(!acc.allowed){chatGap();return null;}
return api("v1/chat/rooms/spolecne/messages?limit=10");})
.then(function(d){if(!d)return;msgs.textContent="";
(d.messages||d.items||[]).slice(-10).forEach(function(m){
var c=card();c.appendChild(el("b",
m.senderName||m.author||m.sender||"—"));
c.appendChild(el("span"," · "+ago(m.createdAt),"muted"));
c.appendChild(el("div",m.body||m.text||"","msgbody"));
msgs.appendChild(c);});
if(!msgs.children.length)
msgs.appendChild(el("p","Zatím žádné zprávy.","muted"));
}).catch(function(){chatGap();});}
// B2 (1.22.97): chat se nenačítá dychtivě na záložce
// Schránka; fetch až na záložce Chat, 403 = mezera bez
// chyby v konzoli navíc (přístup se ověří předem).
if(state.workTab==="chat"){loadChat();}
else{msgs.textContent="";
msgs.appendChild(el("p",
"Chat se načte po přepnutí na záložku Společný chat.","muted"));}
var form=el("div",null,"row");
var input=document.createElement("input");
input.placeholder="Napište zprávu... (@jméno, #úkol)";
input.style.flex="1";input.setAttribute("aria-label","Zpráva");
var send=el("button","Odeslat","btn primary");send.type="button";
var chatStatus=el("p","","muted");
send.addEventListener("click",function(){
if(!input.value.trim())return;
send.disabled=true;chatStatus.textContent="Odesílám…";
api("v1/chat/rooms/spolecne/messages",{method:"POST",
headers:{"content-type":"application/json"},
body:JSON.stringify({body:input.value})})
.then(function(){input.value="";send.disabled=false;
chatStatus.textContent="Odesláno.";loadChat();})
.catch(function(e){send.disabled=false;
chatStatus.textContent="Zprávu se nepodařilo odeslat: "+
e.message;});});
form.appendChild(input);form.appendChild(send);
right.appendChild(form);right.appendChild(chatStatus);
cols.appendChild(right);
box.appendChild(cols);}
function renderMessage(box){
var back=el("button","← Práce","btn");back.type="button";
back.addEventListener("click",function(){
location.hash="prace/schranka";});
box.appendChild(back);
var m=state.messages.filter(function(x){
return String(x.id)===String(state.messageId);})[0];
if(!m){var gap=card();gap.className="card gap";
gap.appendChild(el("b","Zpráva "+state.messageId+
" není v načteném okně schránky (zatím neověřeno)."));
gap.appendChild(el("p","Starší zprávy žijí ve schránce "+
"administrace; nic se nemaže ani nepředstírá.","muted"));
var a=el("a","Otevřít schránku v administraci","btn primary");
a.href="/admin#lide/schranka";gap.appendChild(a);
box.appendChild(gap);return;}
var c=card();
var top=el("div",null,"spread");
top.appendChild(el("span","TSK-"+m.id+" · /novy/#prace/"+m.id,"mono"));
top.appendChild(chip(prio(m),prio(m)==="P1"?"yellow":"blue"));
top.appendChild(chip(String(taskState(m)),"blue"));
c.appendChild(top);
c.appendChild(el("h1",m.subject||"(bez předmětu)"));
c.appendChild(el("p","Od: "+(m.senderActor||"—")+
" · komu: "+(m.recipientEmail||m.recipientActor||"—")+
(m.productId?" · projekt: "+m.productId:"")+
" · "+ago(m.createdAt),"muted"));
c.appendChild(el("div",m.body||"","msgbody"));
var atts=m.attachments||[];
if(atts.length){
c.appendChild(el("h2","Přílohy ("+atts.length+")"));
atts.forEach(function(a){
var row=el("div",null,"row");
row.appendChild(el("span",a.name||a.filename||"příloha"));
if(a.sha256)row.appendChild(el("span",
"SHA-256 "+a.sha256,"mono ai-only"));
c.appendChild(row);});
c.appendChild(el("p","Přílohy žijí ve společném úložišti "+
"schránky a chatu; stažení podle SHA-256 přes schránku "+
"administrace nebo helper shared-download.","muted"));}
var t=state.threads.filter(function(x){
return String(x.rootId)===String(m.threadRootId||m.id);})[0];
if(t&&t.timeline&&t.timeline.length){
c.appendChild(el("h2","Časová osa vlákna"));
t.timeline.slice(-12).forEach(function(e){
c.appendChild(el("div",
(e.createdAt?ago(e.createdAt)+" · ":"")+
(e.event||e.state||"")+" "+(e.actor||"")+" "+
(e.note||""),"muted"));});}
var actions=el("div",null,"row");
var adm=el("a","Otevřít ve schránce administrace","btn primary");
adm.href="/admin#lide/schranka";actions.appendChild(adm);
c.appendChild(actions);
box.appendChild(c);}
function renderPeople(box){
box.appendChild(el("h1","Lidé a AI"));
box.appendChild(el("p","Kdo co smí podle role a oprávnění. "+
"Dobrovolníci vidí jen svůj projekt.","muted"));
box.appendChild(el("h2","Kolegové AI"));
var g=el("div",null,"grid g3");
if(state.people.length){
state.people.forEach(function(p){var c=card();
var ph=el("div",null,"side-person");
var pav=el("span",(p.name||p.key||"?").slice(0,2).toUpperCase(),
"avatar-sm");pav.setAttribute("aria-hidden","true");
ph.appendChild(pav);ph.appendChild(el("b",p.name||p.key));
c.appendChild(ph);
c.appendChild(el("div",p.role||"AI kolega","muted"));
c.appendChild(chip("živě ze statistiky AI","green"));
if(p.count!=null)c.appendChild(el("div","úkolů "+p.count+
(p.todayCount!=null?" · dnes "+p.todayCount:""),"muted"));
c.appendChild(el("div",p.key||"","mono ai-only"));
g.appendChild(c);});
}else{
[["Sofie","Hlavní AI","AI-01"],["Klára","Zástupkyně Sofie","AI-02"],
["Tomáš","Tester zařízení","AI-03"],["Nela","Nasazení a QA","AI-04"],
["Motor a Lojza","Automatizace","AI-05"]]
.forEach(function(r){var c=card();
var ph2=el("div",null,"side-person");
var pav2=el("span",r[0].slice(0,2).toUpperCase(),"avatar-sm");
pav2.setAttribute("aria-hidden","true");
ph2.appendChild(pav2);ph2.appendChild(el("b",r[0]));
c.appendChild(ph2);
c.appendChild(el("div",r[1],"muted"));
c.appendChild(chip("statistika zatím neověřena","yellow"));
c.appendChild(el("div",r[2],"mono ai-only"));g.appendChild(c);});}
box.appendChild(g);
box.appendChild(el("h2","Matice práv"));
var rows=[
["Jiří · Majitel","Majitel (Owner)","PLNÝ [100%]","PLNÝ","ČTENÍ/ZÁPIS","PLNÝ (Publisher)","Bez limitu"],
["Sofie · AI Agent","Hlavní AI (Root)","PLNÝ [100%]","ČTENÍ/ZÁPIS","ČTENÍ/ZÁPIS","PLNÝ","Sofie-root scope"],
["Klára · AI","Zástupkyně Sofie","PLNÝ podle role","ZÁKAZ","ČTENÍ/ZÁPIS","PLNÝ otevřenou bránou","Brány tajemství drží Sofie"],
["Tomáš · AI","Tester zařízení","Projektové","ZÁKAZ","ČTENÍ","ZÁKAZ","Testy zařízení"],
["Nela · AI","Nasazení a QA","Projektové","ZÁKAZ","ČTENÍ/ZÁPIS","Otevřenou bránou","QA"],
["Motor a Lojza","Automatizace","Úkoly & Práce","ZÁKAZ","ZÁPIS","Deploy-bot","Heartbeat 1 min"],
["Dobrovolníci & Testeři","Tester","Jen test","ZÁKAZ","ČTENÍ","ZÁKAZ","RBAC podle projektu"]];
var wrap=el("div",null,"rbac-wrap");
var table=document.createElement("table");table.className="rbac";
var thead=document.createElement("tr");
["Člověk / AI","Role / Tým","Projekty","Trezor","Soubory & NAS",
"Nasazení (Deploy)","Brána / Výjimky"].forEach(function(h){
thead.appendChild(el("th",h));});
table.appendChild(thead);
rows.forEach(function(r){var tr=document.createElement("tr");
r.forEach(function(v){var td=el("td");
if(/ZÁKAZ/.test(v))td.appendChild(chip(v,"yellow"));
else if(/Projektové|Jen test/.test(v))
td.appendChild(chip(v,"purple"));
else td.textContent=v;tr.appendChild(td);});
table.appendChild(tr);});
wrap.appendChild(table);box.appendChild(wrap);
var cards=el("div",null,"grid rbac-cards");
rows.forEach(function(r){var c=card();
c.appendChild(el("h2",r[0]));
c.appendChild(el("div",r.slice(1).join(" · "),"muted"));
cards.appendChild(c);});
box.appendChild(cards);
box.appendChild(el("h2","AI účty SiD"));
var aiCard=card();
aiCard.appendChild(el("p","Založit AI uživatele jedním krokem: SiD účet, API klíč podle RBAC, e-mail a hesla jen do trezoru. Reset hesla platí okamžitě pro Control i SiD, nové heslo jen v trezoru. CTRL-UI-7063 až 7065.","muted"));
var aiName=document.createElement("input");aiName.placeholder="Jméno AI";aiName.setAttribute("aria-label","Jméno AI");
var aiEmail=document.createElement("input");aiEmail.placeholder="jmeno@tatovacesta.cz";aiEmail.setAttribute("aria-label","E-mail AI");
var aiRole=document.createElement("select");aiRole.setAttribute("aria-label","Role AI");
[["clen-provoz","Nasazení a QA"],["tester-zarizeni","Tester zařízení"],["druha-kolegyne","Zástupkyně Sofie"]].forEach(function(r){var o=document.createElement("option");o.value=r[0];o.textContent=r[1];aiRole.appendChild(o);});
var aiOut=el("p","","muted");aiOut.setAttribute("role","status");
function aiPost(path,body){aiOut.textContent="Pracuji…";fetch(path,{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(d){aiOut.textContent=r.ok?("Hotovo: "+d.email+" · trezor: "+d.vault.map(function(v){return v.name;}).join(", ")+" · mail: "+d.mailSync):("Chyba: "+(d.error||r.status));});}).catch(function(){aiOut.textContent="Chyba sítě.";});}
var aiCreate=el("button","Založit AI uživatele","btn primary");aiCreate.type="button";
aiCreate.addEventListener("click",function(){aiPost("/v1/admin/ai-ucty",{personName:aiName.value,email:aiEmail.value||undefined,role:aiRole.value});});
var aiReset=el("button","Resetovat heslo SiD","btn");aiReset.type="button";
aiReset.addEventListener("click",function(){aiPost("/v1/admin/ai-ucty/reset-hesla",{personName:aiName.value||undefined,email:aiEmail.value});});
[aiName,aiEmail,aiRole,aiCreate,aiReset,aiOut].forEach(function(x){aiCard.appendChild(x);});
box.appendChild(aiCard);
var actions=el("div",null,"row");
var invite=el("a","+ Pozvat odborníka (SiD)","btn primary");
invite.href="/admin#lide/agenti";
var act=el("a","Aktivace Muse přes jednorázový odkaz","btn");
act.href="/muse";actions.appendChild(invite);
actions.appendChild(act);box.appendChild(actions);}
function renderCodeDownload(box){
box.appendChild(el("h1","Stažení kódu"));
box.appendChild(el("p","Celý kód projektu nebo služby "+
"přesně živé verze, ke stažení a nasazení jedním "+
"příkazem. Balík má návod, manifest a SHA-256, "+
"žádná tajemství. ID: CTRL-UI-7014 · endpoint "+
"GET /v1/admin/code-download","muted"));
var status=el("p","Načítám balík živé verze…","muted");
box.appendChild(status);
var grid=el("div",null,"grid g3");box.appendChild(grid);
api("v1/admin/code-download").then(function(d){
status.textContent="Živá verze "+d.version+" · "+
d.manifest.files+" souborů · tvoje role: "+d.role;
var shown=0;
function drawItems(){
grid.textContent="";
d.catalog.slice(0,shown).forEach(function(item){
var c=card();
c.appendChild(el("h2",item.name));
c.appendChild(el("div",item.kind+" · "+item.id,"mono"));
if(item.status==="hotovo"){
c.appendChild(chip("hotovo · verze "+d.version,"green"));
d.archives.forEach(function(a){
var b=el("a","Stáhnout "+a.format+" ("+
Math.round(a.size/1024)+" kB)","btn primary");
b.href=a.url;b.setAttribute("download","");
b.style.display="block";b.style.marginTop="8px";
c.appendChild(b);
c.appendChild(el("div","SHA-256 "+a.sha256,"mono"));});
c.appendChild(el("p","Uvnitř: kód, NASAZENI/NAVOD.md, "+
"nasadit.sh se zálohou, health a rollbackem, "+
"konfigurace bez tajemství.","muted"));
}else{
c.appendChild(chip(item.status,"yellow"));
c.appendChild(el("p","Kód tohoto projektu zatím není "+
"napojený na stažení z administrace.","muted"));}
grid.appendChild(c);});
if(shown<d.catalog.length){
var more=el("button","Zobrazit další projekty a služby","btn");
more.type="button";
more.addEventListener("click",function(){
shown+=8;drawItems();});
grid.appendChild(more);}}
shown=8;drawItems();
}).catch(function(e){
status.textContent="Balík se nepodařilo načíst: "+e.message+
" Stažení kódu smí majitel, Sofie a kolegové podle role.";});
var back=el("a","← Zpět na Více","btn");back.href="#vice";
box.appendChild(back);}


function renderMore(box){
box.appendChild(el("h1","Více"));
box.appendChild(el("p","Rozcestník domovů funkcí. Šipka ↗ "+
"znamená jiný domov než Control, funkce se nikde neduplikuje.",
"muted"));
var modules=[
["obsah","Obsah & Živý editor","OBSAH","Control","Šablony, styly a obsah projektů s verzemi a rollbackem.","/admin#obsah/stranky"],
["licence","Licence","LICENCE","Control","Licence napříč projekty, většina zdarma.","/admin#lide/licence"],
["chat","Support & Chat","SUPPORT","Control","Fronta supportu a společný chat.","/chat"],
["posta","Pošta (Mail)","MAIL","Mail","Domov pošty je Mail; odkaz z Controlu.","/admin#lide/schranka"],
["soubory","Soubory & APK","SOUBORY","Soubory","Katalog APK a stahování.","/registr/"],
["server","Server & Nasazení (Cockpit)","COCKPIT","Cockpit","Kontejnery, terminál a nasazení; akce jen bránou.","/cockpit"],
["trezor","Trezor","TREZOR","Control","Tajemství jen do trezoru; hodnoty čte jen majitel.","/trezor/"],
["zalohy","Integrita zálohy","CTRL-UI-7015","Control","Dlouhá kontrola zálohy jako úloha na pozadí, stav a výsledek.","/zaloha-integrita/"],
["stit","Audit a bezpečnost","AUDIT","Control","Bezpečnost, audit změn a limity.","/admin#provoz/bezpecnost"],
["wiki","Wiki & Rozhodnutí","WIKI","Control","Společná paměť lidí i AI a registr rozhodnutí.","/pamet/"],
["seznam","Registr funkcí (CTRL-UI)","CTRL-UI","Control",registryText()+"; endpoint podle ID, ovládání, vlastní stránka, katalog inventury uvnitř.","/registr-ui/"],
["napoveda","Nápověda","NAPOVEDA","Control","Nápověda a changelog verzí.","/admin#provoz/napoveda"],
["fronta","Lojza","LOJZA","Control","Dispečer úkolů a jeho nastavení po sekcích.","/lojza/"],
["fronta","Fronta úkolů","FRONTA","Control","Fronta práce a přiřazování.","/fronta/"],
["graf","Statistiky AI","STATISTIKY","Control","Živá tabulka úspěšnosti AI.","/admin#prehled/statistiky-ai"],
["nastaveni","Nastavení","NASTAVENI","Control","Nastavení Controlu.","/admin#provoz/nastaveni"],
["pravidla","Pravidla práce","PRAVIDLA","Control","Registr pravidel a balíků.","/pravidla/"],
["pravidla","Pravidla pro Muse","CTRL-UI-7026","Control","Pravidla pro Sofii, Kláru, Nelu a Tomáše; před každým úkolem i zprávou.","/AIpravidla/muse"],
["pravidla","Pravidla pro ostatní AI","CTRL-UI-7027","Control","Pravidla pro GPT, Gemini a další AI; verdikt, důkaz, žádná tajemství.","/AIpravidla/oai"],
["balicky","Registr balíčků","BALICKY","Control","Veškerá práce AI v balíčku, celý proces až po důkaz.","/balicky/"],
["publisher","Publisher","PUBLISHER","Control","Fronta pushů a nasazení po jednom.","/publisher/"],
["rbac","Oprávnění (RBAC)","RBAC","Control","Role, práva a výjimky jednotlivců.","/rbac/"],
["profily","Profily","PROFILY","Control","Profily lidí a AI.","/profily/"],
["kod","Stažení kódu","CTRL-UI-7014","Control","Celý kód přesně živé verze ke stažení a nasazení, tar.gz i zip se SHA-256.","/novy/#stazeni-kodu"]];
var grid=el("div",null,"grid g3 modules");
var shownModules=state.moreShown||9;
modules.slice(0,shownModules).forEach(function(m){
var a=el("a",null,"card");a.href=m[5];
var mi=icon(m[0]);mi.className="ico mod-ico";a.appendChild(mi);
var mh=el("div",null,"spread");
mh.appendChild(el("b",m[1]+(m[3]!=="Control"?" ↗":"")));
mh.appendChild(el("span","›","faint"));a.appendChild(mh);
a.appendChild(el("p",m[4],"muted"));
a.appendChild(el("div",m[2],"mono ai-only"));
a.appendChild(chip("domov: "+m[3],
m[3]==="Control"?"green":"blue"));
grid.appendChild(a);});
box.appendChild(grid);
if(shownModules<modules.length){
var moreBtn=el("button","Zobrazit další moduly ("+
(modules.length-shownModules)+")","btn");
moreBtn.type="button";
moreBtn.addEventListener("click",function(){
state.moreShown=modules.length;render();});
box.appendChild(moreBtn);}
box.appendChild(el("p","Hledáte konkrétní funkci? "+
"Stiskněte Ctrl+K a hledejte napříč registrem.","muted"));}
// Ctrl+K: vstupy, projekty, úkoly, živí lidé, nastavení,
// dokumenty z Wiki a registr CTRL-UI živě z API. Bez
// duplicit (klíč skupina+ID), domov česky, počet = zobrazené
// položky, šipky/Enter/Esc funkční.
var palToken=0;var palItems=[];var palActive=0;
function openPalette(){var d=document.getElementById("palette");
if(!d.open)d.showModal();
var i=document.getElementById("palInput");
i.focus();i.select();palSearch(i.value);}
function palDraw(items,loading){
var list=document.getElementById("palList");
var count=document.getElementById("palCount");
palItems=items;palActive=0;
list.textContent="";var last=null;
items.forEach(function(x,idx){
if(x.group!==last){last=x.group;
list.appendChild(el("li",x.group,"group"));}
var li=el("li");var b=el("button");b.type="button";
if(idx===palActive)b.className="active";
b.appendChild(el("span",x.title,"grow"));
b.appendChild(el("span",x.id,"mono"));
b.appendChild(chip(x.home));
b.addEventListener("click",function(){
document.getElementById("palette").close();x.go();});
b.addEventListener("mouseenter",function(){
palSetActive(idx);});
li.appendChild(b);list.appendChild(li);});
count.textContent=loading?
"Hledám… zatím "+items.length+
" výsledků, zdroje (registr a Wiki) ještě běží":
items.length+" výsledků zobrazeno";}
function palSetActive(idx){
if(!palItems.length)return;
palActive=(idx+palItems.length)%palItems.length;
var btns=document.querySelectorAll("#palList button");
btns.forEach(function(b,i){
b.className=i===palActive?"active":"";});
if(btns[palActive])
btns[palActive].scrollIntoView({block:"nearest"});}
function palSearch(q){
var token=++palToken;
var local=[];
ENTRIES.forEach(function(e){local.push(
{group:"FUNKCE",title:e[2],id:"ID: "+e[0].toUpperCase(),
home:"Control",go:function(){go(e[0]);}});});
state.products.forEach(function(p){local.push(
{group:"PROJEKTY",title:p.name,id:"ID: "+p.productId,
home:"Control · Projekty",
go:function(){go("projekty",p.productId);}});});
openTasks().slice(0,8).forEach(function(m){local.push(
{group:"ÚKOLY",title:m.subject||"Úkol",id:"ID: TSK-"+m.id,
home:"Schránka",go:function(){
location.hash="prace/"+m.id;}});});
if(state.people.length){
state.people.forEach(function(p){local.push(
{group:"LIDÉ",title:p.name||p.key,id:"ID: "+(p.key||"AI"),
home:"Control · Lidé a AI",go:function(){go("lide");}});});
}else{
["Sofie","Klára","Tomáš","Nela","Jiří"].forEach(function(n){
local.push({group:"LIDÉ",title:n,id:"ID: AI",
home:"Control · Lidé a AI",go:function(){go("lide");}});});}
[["Práce — Schránka","#prace/schranka"],["Práce — Chat","#prace/chat"],
["Práce — Lojza","#prace/lojza"],["Fronta úkolů","/fronta/"],
["Wiki a rozhodnutí","/pamet/"],["Můj profil","/admin#provoz/muj-ucet"],
["Automat schránky","/admin#lide/schranka"]].forEach(function(x){
local.push({group:"PRÁCE",title:x[0],id:"ID: PRACE",
home:"Control · Práce",go:function(){location.assign(x[1]);}});});
local.push({group:"NASTAVENÍ",title:"Trezor",
id:"ID: TREZOR",home:"Control",
go:function(){location.assign("/trezor/");}});
local.push({group:"NASTAVENÍ",title:"Nastavení Controlu",
id:"ID: NASTAVENI",home:"Control",
go:function(){location.assign("/admin#provoz/nastaveni");}});
local.push({group:"DOKUMENTY",title:"Registr CTRL-UI",
id:"ID: CTRL-UI",home:"Control",
go:function(){location.assign("/registr-ui/");}});
var needle=q.trim().toLowerCase();
var norm=function(s){return String(s||"").toLowerCase()
.normalize("NFD").replace(/[\u0300-\u036f]/g,"");};
var nq=norm(needle);
var shown=local.filter(function(x){return !nq||
norm(x.title+" "+x.id).includes(nq);})
.sort(function(x,y){return (norm(x.title)===nq?0:1)-
(norm(y.title)===nq?0:1);}).slice(0,18);
function dedupe(items){
var seen={};return items.filter(function(x){
var k=x.group+"|"+x.id+"|"+x.title.toLowerCase();
if(seen[k])return false;seen[k]=1;return true;});}
palDraw(dedupe(shown),needle.length>=2);
if(needle.length>=2){
Promise.allSettled([
api("v1/admin/ctrl-ui-registry?q="+
encodeURIComponent(q)+"&limit=8"),
api("v1/wiki/articles?query="+
encodeURIComponent(q)+"&limit=6")]).then(function(r){
if(token!==palToken)return;
var extra=[];
if(r[0].status==="fulfilled"){
var d=r[0].value;
extra=extra.concat((d.items||[]).map(function(item){
return{group:"FUNKCE · REGISTR CTRL-UI",
title:item.title,id:"ID: "+item.id,
home:item.project?"Projekt "+item.project:
"Control · "+(item.section||"Registr"),
go:function(){location.assign(item.page);}};}));}
if(r[1].status==="fulfilled"){
var w=r[1].value;
extra=extra.concat((w.articles||[]).map(function(a){
return{group:"DOKUMENTY · WIKI",
title:a.title||a.slug,id:"ID: "+a.slug,
home:"Wiki",go:function(){
location.assign("/pamet/");}};}));}
palDraw(dedupe(shown.concat(extra)).slice(0,26));
});}}
document.getElementById("searchIco").appendChild(icon("hledat"));
var bellBtn=document.getElementById("bellBtn");
bellBtn.appendChild(icon("zvonek"));
bellBtn.addEventListener("click",function(){go("prace");});
function paintThemeBtn(){
var dark=document.documentElement.getAttribute("data-theme")!=="light";
var tb=document.getElementById("themeBtn");
tb.textContent="";tb.appendChild(icon(dark?"slunce":"mesic"));
tb.setAttribute("aria-label",dark?
"Přepnout na světlý vzhled":"Přepnout na tmavý vzhled");
tb.title=dark?"Světlý vzhled":"Tmavý vzhled";}
paintThemeBtn();
document.getElementById("themeBtn")
.addEventListener("click",function(){
var dark=document.documentElement.getAttribute("data-theme")!=="light";
var next=dark?"light":"dark";
document.documentElement.setAttribute("data-theme",next);
try{localStorage.setItem("synthesis-control-theme",next);}
catch(e){}
paintThemeBtn();});
if(window.matchMedia){var mq=window.matchMedia(
"(prefers-color-scheme: dark)");
var onMq=function(){
var stored=null;try{stored=localStorage.getItem(
"synthesis-control-theme");}catch(e){}
if(stored!=="dark"&&stored!=="light"){
document.documentElement.setAttribute("data-theme",
mq.matches?"dark":"light");paintThemeBtn();}};
if(mq.addEventListener)mq.addEventListener("change",onMq);}
function paintSearchText(){
var st=document.getElementById("searchText");
if(st)st.textContent=window.innerWidth<=700?"Hledat…":
"Hledat funkci, projekt, úkol, člověka…";}
paintSearchText();
window.addEventListener("resize",paintSearchText);
document.getElementById("searchBtn")
.addEventListener("click",openPalette);
document.getElementById("palInput")
.addEventListener("input",function(e){palSearch(e.target.value);});
document.getElementById("palInput")
.addEventListener("keydown",function(e){
if(e.key==="ArrowDown"){e.preventDefault();
palSetActive(palActive+1);}
else if(e.key==="ArrowUp"){e.preventDefault();
palSetActive(palActive-1);}
else if(e.key==="Enter"){e.preventDefault();
var x=palItems[palActive];
if(x){document.getElementById("palette").close();x.go();}}
else if(e.key==="Escape"){
document.getElementById("palette").close();}});
document.addEventListener("keydown",function(e){
if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
e.preventDefault();openPalette();}});
["modeLidi","modeAi"].forEach(function(id){
document.getElementById(id).addEventListener("click",function(){
state.mode=id==="modeAi"?"ai":"lide";
document.body.dataset.mode=state.mode;
document.getElementById("modeLidi")
.setAttribute("aria-pressed",state.mode==="lide");
document.getElementById("modeAi")
.setAttribute("aria-pressed",state.mode==="ai");
if(state.loaded)render();});});
window.addEventListener("hashchange",function(){
parseHash();if(state.loaded)render();});
parseHash();nav();
loadAll().catch(function(e){
document.getElementById("content").textContent=
"Data se nepodařilo načíst: "+e.message+
" Zkuste obnovit stránku.";});
</script></body></html>`;
