// Stránka /registr/ (vlna 1.22.88, sjednocení s administrací):
// katalog celého registru, ale kostra jako administrace —
// pět vstupů Přehled / Projekty / Práce / Lidé a AI / Více
// (generované z PRIMARY_ENTRIES, aktivní jen Více, katalog
// žije pod Více), stejná horní lišta (zpět, drobečky,
// hledání Ctrl+K, Pro lidi/Pro AI, kontext), titulek
// "Více › Registr funkcí a endpointů — SYNTHESIS | Control"
// a téma ze sdílených skriptů administrace, takže uložená
// volba vzhledu ani režimu se přechodem sama nepřepne.
// Data z /v1/admin/master-registry/katalog (katalog
// inventury 1 358 + 899 řádků, NOT_VERIFIED, překryv a
// krok 0 viditelně), komunikace z /v1/admin/communication
// jako dřív. Hledání bez diakritiky, filtry, stránkování
// po 50, detail řádku se všemi poli, duplicity jako odkazy
// na hlavní domov.
import { PRIMARY_ENTRIES } from "./rozvrzeni.mjs";
import { THEME_HEAD_SCRIPT, THEME_TOGGLE_SCRIPT } from "./admin.mjs";

// Ikony vstupů stejné jako v administraci (admin.mjs).
const PRIMARY_ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  grid: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  check: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v2"/><path d="M3 13h18"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 5.9M18.6 15.4c1.6.8 2.6 2.3 3 4.6"/>',
  dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
};
// Výchozí cíl každého vstupu v administraci (hash, který
// administrace sama zapisuje); katalog je pod Více.
const ENTRY_HREF = {
  prehled: "/admin#prehled/prehled",
  projekty: "/admin#projekty/seznam",
  prace: "/admin#lide/schranka",
  "lide-ai": "/admin#lide/agenti",
  vice: "/admin#globalni",
};
const ACTIVE_ENTRY = "vice";
const NAV_HTML = PRIMARY_ENTRIES.map((entry) =>
  `<a class="primarynav" data-primary="${entry.id}"` +
  ` href="${ENTRY_HREF[entry.id]}"` +
  (entry.id === ACTIVE_ENTRY ? ' aria-current="page"' : "") +
  `><span class="navico" aria-hidden="true">` +
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" ` +
  `stroke="currentColor" stroke-width="2" stroke-linecap="round" ` +
  `stroke-linejoin="round" aria-hidden="true">` +
  (PRIMARY_ICONS[entry.icon] || PRIMARY_ICONS.dots) + "</svg></span>" +
  `<span class="navlabel">${entry.label}</span></a>`).join("\n  ");

export const REGISTRY_HTML = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
${THEME_HEAD_SCRIPT}
<title>Více › Registr funkcí a endpointů — SYNTHESIS | Control</title>
<style>
*{box-sizing:border-box}
[hidden]{display:none!important}
/* Stejné proměnné tématu jako administrace (admin.mjs):
   světlé výchozí, tmavé přes data-theme z uložené volby
   synthesis-control-theme. Sidebar je v administraci
   tmavý v obou tématech (--nc-*), obsah téma následuje,
   takže přechod administrace <-> registr téma nepřepne. */
:root{color-scheme:light;
 --bg:#f5f6f8;--surface:#ffffff;--surface2:#f8fafc;--surface3:#eef2f1;
 --text:#101828;--text2:#344054;--muted:#667085;
 --border:#e4e7ec;--border-strong:#d0d5dd;
 --accent:#047857;--accent2:#065f46;--accent-soft:#ecfdf5;
 --danger:#b42318;--warn:#b54708;--warn-soft:#fffaeb;
 --ep:#5f3dc4;--ep-soft:#f3f0ff;
 --shadow:0 1px 2px rgba(16,24,40,.05),0 1px 3px rgba(16,24,40,.06);
 --nc-sidebar:#111927;--nc-sidebar2:#151f2d;
 --nc-sidebar-text:#eef3fa;--nc-sidebar-muted:#bccddd;
 --nc-line:#27374e;--nc-active:#173453;--nc-focus:#7dbcec}
:root[data-theme="dark"]{color-scheme:dark;
 --bg:#0c1210;--surface:#131c19;--surface2:#182420;--surface3:#1e2e28;
 --text:#e9f1ed;--text2:#c3d2cb;--muted:#93a89e;
 --border:#24352e;--border-strong:#31473d;
 --accent:#10b981;--accent2:#34d399;--accent-soft:#0d2b21;
 --danger:#f97066;--warn:#fdb022;--warn-soft:#2b2110;
 --ep:#d0bfff;--ep-soft:#2c2145;
 --shadow:0 1px 2px rgba(0,0,0,.35)}
body{margin:0;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,
 "Helvetica Neue",Arial,sans-serif;background:var(--bg);color:var(--text);
 font-size:15px}
a{color:var(--accent2)}
.mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;overflow-wrap:anywhere}
.muted{color:var(--muted)}
.layout{display:grid;grid-template-columns:220px minmax(0,1fr);min-height:100vh}
/* Sidebar jako administrace: brand, kontext, pět vstupů. */
aside.sidebar{background:var(--nc-sidebar);color:var(--nc-sidebar-text);
 border-right:1px solid var(--nc-line);padding:16px 12px;
 position:sticky;top:0;height:100vh;overflow:auto}
.sidebar .brand{display:flex;align-items:center;gap:10px;padding:2px 8px 14px;
 border-bottom:1px solid var(--nc-line);margin-bottom:10px}
.sidebar .logo{width:40px;height:40px;border-radius:8px;flex:none;
 display:grid;place-items:center;background:var(--nc-active);color:#fff;
 border:1px solid var(--nc-focus);font-size:19px;font-weight:800}
.sidebar .brand-title{font-size:.98rem;font-weight:750;letter-spacing:.04em;
 color:var(--nc-sidebar-text)}
.sidebar .brand .sub{color:var(--nc-sidebar-muted);font-size:.78rem;margin-top:1px}
.navproject{color:var(--nc-sidebar-muted);margin:2px 8px 10px;font-size:.86rem;
 overflow-wrap:anywhere}
.navproject b{color:var(--nc-sidebar-text)}
nav.catnav{display:flex;flex-direction:column;gap:3px}
nav.catnav a.primarynav{display:flex;align-items:center;gap:10px;width:100%;
 min-height:44px;padding:9px 10px;border-radius:8px;
 border:1px solid transparent;background:transparent;
 color:var(--nc-sidebar-muted);font-weight:600;text-decoration:none}
nav.catnav a.primarynav:hover{background:var(--nc-sidebar2);
 color:var(--nc-sidebar-text)}
/* Jediné aktivní zvýraznění navigace: vstup Více. */
nav.catnav a.primarynav[aria-current="page"]{background:var(--nc-active);
 color:#fff;border-color:var(--nc-focus)}
nav.catnav .navico{display:inline-flex;flex:none}
nav.catnav .navlabel{flex:1;min-width:0}
nav.morenav{margin-top:14px;border-top:1px solid var(--nc-line);
 padding-top:10px;display:flex;flex-direction:column;gap:3px}
nav.morenav .navitem{display:flex;align-items:center;gap:8px;width:100%;
 min-height:44px;padding:8px 10px;border-radius:8px;
 border:1px solid transparent;background:transparent;
 color:var(--nc-sidebar-muted);font:inherit;font-weight:560;
 text-align:left;cursor:pointer}
nav.morenav .navitem:hover{background:var(--nc-sidebar2);
 color:var(--nc-sidebar-text)}
.side-note{margin-top:16px;padding:10px;border:1px dashed var(--warn);
 border-radius:8px;color:#ffd43b;font-size:12px}
.sidebar :focus-visible{outline-color:var(--nc-focus)}
main{padding:14px 20px 40px;max-width:1180px;width:100%;margin:0 auto;
 min-width:0}
/* Horní lišta jako administrace: zpět, drobečky, hledání
   Ctrl+K, Pro lidi/Pro AI, kontext prostředí. */
.topbar{position:sticky;top:0;z-index:40;display:flex;align-items:center;
 gap:10px;flex-wrap:wrap;background:var(--surface);
 border:1px solid var(--border);border-radius:8px;padding:8px 10px;
 margin:0 0 10px;box-shadow:var(--shadow)}
.topbar .brand{display:none;font-weight:750;letter-spacing:.04em}
.topbar .menubtn{display:none}
.topbar .backbtn{display:inline-flex;align-items:center;justify-content:center;
 min-height:44px;min-width:44px;padding:8px 12px;border-radius:8px;
 background:var(--surface2);border:1px solid var(--border-strong);
 color:var(--text);font-weight:700;text-decoration:none}
.crumbs{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;
 overflow-x:auto;scrollbar-width:none;min-width:0;flex:0 1 auto;
 font-size:13px}
.crumbs::-webkit-scrollbar{display:none}
.crumbs a{min-height:44px;display:inline-flex;align-items:center;
 padding:8px;color:var(--accent2);font-weight:650;white-space:nowrap;
 border-radius:8px;text-decoration:none}
.crumbs .here{font-weight:750;color:var(--text);white-space:nowrap}
.crumbs .sep{color:var(--muted);flex:none}
.newtitle{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.topsearch{order:10;flex:1 1 100%;min-width:0;width:100%;display:flex;
 align-items:center;gap:8px;min-height:44px;padding:8px 12px;
 border-radius:8px;border:1px solid var(--border-strong);
 background:var(--surface2);color:var(--muted);font:inherit;
 text-align:left;cursor:pointer}
.topsearch .grow{flex:1;min-width:0;overflow:hidden;
 text-overflow:ellipsis;white-space:nowrap}
.topsearch kbd{flex:none;border:1px solid var(--border-strong);
 border-bottom-width:2px;border-radius:5px;padding:0 6px;
 font-family:ui-monospace,Consolas,monospace;font-size:.74rem;
 color:var(--muted);background:var(--surface)}
.rezimbar{display:flex;gap:3px;margin:0;padding:3px;
 background:var(--surface2);border:1px solid var(--border);
 border-radius:8px;flex:none}
.rezimbar button{flex:none;min-height:44px;padding:7px 12px;
 border-radius:6px;border:1px solid transparent;background:transparent;
 color:var(--muted);font:inherit;font-weight:700;cursor:pointer}
.rezimbar button small{display:none}
.rezimbar button[aria-pressed="true"]{background:var(--accent-soft);
 border-color:var(--accent);color:var(--accent2)}
body[data-portal-mode="ai"] .rezimbar button[aria-pressed="true"]{
 background:var(--ep-soft);border-color:var(--ep);color:var(--ep)}
.gatechip{flex:none;display:inline-flex;align-items:center;gap:6px;
 min-height:44px;padding:7px 12px;border-radius:999px;
 border:1px solid var(--border-strong);background:var(--surface2);
 color:var(--text2);font-weight:700;font-size:.88rem}
.contextchip{border-color:var(--accent);color:var(--accent2);max-width:100%;
 overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
h1{font-size:20px;margin:12px 0 4px}
h2{font-size:16px;margin:0 0 8px}
.badge{display:inline-block;padding:2px 8px;border-radius:999px;
 border:1px solid var(--warn);color:var(--warn);font-size:11px;font-weight:700}
.card{background:var(--surface);border:1px solid var(--border);
 border-radius:8px;padding:12px;margin:8px 0}
.banner{border:1px dashed var(--warn);background:var(--warn-soft)}
.banner p{margin:6px 0;color:var(--text2)}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin:8px 0}
.stat{background:var(--surface);border:1px solid var(--border);
 border-radius:8px;padding:10px 12px}
.stat b{font-size:22px;display:block}
.stat span{color:var(--muted);font-size:12px}
.domovy{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px}
.domov{text-align:left;background:var(--surface2);
 border:1px solid var(--border);border-radius:8px;padding:10px;
 color:var(--text);font:inherit;cursor:pointer}
.domov:hover{border-color:var(--accent)}
.domov b{display:block;margin-bottom:2px}
.domov .home{color:var(--accent2);font-weight:700}
.domov p{margin:6px 0;color:var(--muted);font-size:12px}
.toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:end}
.toolbar label{display:flex;flex-direction:column;gap:4px;font-size:12px;
 color:var(--muted);flex:1 1 150px}
.toolbar label.search{flex:2 1 240px}
input,select,button.btn{min-height:44px;font:inherit;background:var(--surface);
 color:var(--text);border:1px solid var(--border-strong);
 border-radius:8px;padding:8px 10px}
button.btn{cursor:pointer}
button.btn:hover{border-color:var(--accent)}
button.btn:disabled{opacity:.45;cursor:default}
.tabs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 2px}
.tabs button{background:var(--surface);color:var(--text2);
 border:1px solid var(--border);border-radius:8px;
 padding:10px 14px;font:inherit;cursor:pointer;min-height:44px}
.tabs button[aria-selected="true"]{background:var(--accent-soft);
 color:var(--accent2);font-weight:700;border-color:var(--accent)}
.tabs button.ep[aria-selected="true"]{background:#7048c9;
 border-color:#7048c9;color:#fff}
.row{background:var(--surface);border:1px solid var(--border);
 border-radius:8px;padding:10px 12px;margin:8px 0}
.row.odkaz{border-style:dashed;border-color:var(--warn)}
.row-main{display:block;width:100%;text-align:left;background:none;border:0;
 color:var(--text);font:inherit;cursor:pointer;padding:0;min-height:44px}
.row-title{font-weight:700;font-size:14px;overflow-wrap:anywhere}
.pill{display:inline-block;padding:2px 8px;border:1px solid var(--border-strong);
 border-radius:999px;font-size:11px;margin:4px 4px 0 0;color:var(--text2)}
.pill.domov-pill{border-color:var(--accent);color:var(--accent2)}
.pill.ep{border-color:var(--ep);color:var(--ep)}
.pill.mezera{border:1px dashed var(--warn);color:var(--warn)}
.pill.hlavni{border-color:var(--accent);background:var(--accent-soft);
 color:var(--accent2);font-weight:700}
a.pill.odkaz-pill{display:inline-flex;align-items:center;min-height:44px}
.pill.odkaz-pill{border:1px dashed var(--warn);color:var(--warn);
 text-decoration:none}
.pill.rozbite{border-color:var(--danger);color:var(--danger)}
.meta{color:var(--muted);font-size:12px;margin-top:4px;overflow-wrap:anywhere}
.ai-only{display:none}
body.ai .ai-only{display:inline}
body.ai .ai-block{display:block}
.ai-block{display:none}
.pager{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}
dl{display:grid;grid-template-columns:200px 1fr;gap:5px 12px;margin:8px 0}
dt{font-weight:700;color:var(--muted);overflow-wrap:anywhere}
dd{margin:0;overflow-wrap:anywhere;white-space:pre-wrap}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@media(max-width:1100px){.contextchip{display:none}}
@media(max-width:899px){
 .layout{grid-template-columns:200px minmax(0,1fr)}
 main{padding:12px 14px 32px}
 dl{grid-template-columns:1fr}
 dt{margin-top:6px}
}
@media(max-width:599px){
 .layout{display:block}
 /* Mobil jako administrace: pět vstupů dole, zbytek
    sidebaru v zásuvce přes tlačítko menu v horní liště. */
 aside.sidebar{position:fixed;left:0;right:0;bottom:0;top:auto;z-index:70;
  height:auto;overflow:visible;border-right:0;
  border-top:1px solid var(--nc-line);
  padding:4px 4px calc(4px + env(safe-area-inset-bottom))}
 aside.sidebar .brand,aside.sidebar .navproject,
 aside.sidebar nav.morenav,aside.sidebar .side-note{display:none}
 aside.sidebar.open{max-height:86dvh;overflow:auto;
  border-radius:12px 12px 0 0;padding:14px 12px
  calc(16px + env(safe-area-inset-bottom))}
 aside.sidebar.open .brand{display:flex}
 aside.sidebar.open .navproject{display:block}
 aside.sidebar.open nav.morenav{display:flex}
 aside.sidebar.open .side-note{display:block}
 nav.catnav{display:grid;grid-template-columns:repeat(5,1fr);gap:2px}
 aside.sidebar.open nav.catnav{display:flex;flex-direction:column;gap:3px}
 nav.catnav a.primarynav{flex-direction:column;justify-content:center;
  gap:2px;min-height:56px;min-width:44px;padding:6px 2px;
  font-size:.72rem;text-align:center}
 aside.sidebar.open nav.catnav a.primarynav{flex-direction:row;
  justify-content:flex-start;min-height:44px;padding:9px 10px;
  font-size:15px;text-align:left}
 nav.catnav .navlabel{flex:none}
 aside.sidebar.open nav.catnav .navlabel{flex:1}
 main{padding:10px 10px calc(92px + env(safe-area-inset-bottom))}
 .topbar{padding:8px;gap:8px}
 .topbar .brand{display:block;flex:1;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap;font-size:.82rem;
  letter-spacing:.01em}
 .contextchip{padding:7px 8px;font-size:.82rem}
 .topbar .menubtn{display:inline-flex;align-items:center;
  justify-content:center;min-width:44px;min-height:44px;padding:8px;
  border-radius:8px;background:var(--surface2);color:var(--text);
  border:1px solid var(--border-strong);font:inherit;cursor:pointer}
 .topbar .backbtn{display:none}
 .crumbs{order:5;flex:1 1 100%}
 .contextchip{display:inline-flex;order:4;flex:0 1 auto;
  justify-content:center}
 .topsearch{order:6}
 .topsearch kbd{display:none}
 .rezimbar{order:7}
}
</style></head><body>
<div class="layout">
<aside class="sidebar" id="drawer">
 <div class="brand">
  <div class="logo" aria-hidden="true">S</div>
  <div>
   <div class="brand-title">SYNTHESIS | Control</div>
   <div class="sub">jeden domov každé funkce · Administrace</div>
  </div>
 </div>
 <div class="navproject">Kontext: <b>Globální prostředí</b></div>
 <nav class="catnav" aria-label="Hlavní menu">
  ${NAV_HTML}
 </nav>
 <nav class="morenav" aria-label="Účet a nástroje">
  <button type="button" class="navitem themebtn" aria-pressed="false">Tmavý vzhled</button>
 </nav>
 <div class="side-note">Inventura 27. 12. 2026<br>NOT_VERIFIED<br>Krok 0: unikátní registr z kódu</div>
</aside>
<main>
 <header class="topbar" id="newTopbar" aria-label="Horní lišta Controlu">
  <button type="button" class="menubtn" id="topMenuBtn" aria-expanded="false" aria-controls="drawer" aria-label="Otevřít menu">☰</button>
  <span class="brand">SYNTHESIS | Control</span>
  <a class="backbtn" href="/admin#globalni" aria-label="Zpět na vstup Více">←</a>
  <nav class="crumbs" id="topCrumbs" aria-label="Drobečková navigace">
   <a href="/admin#globalni">Více</a><span class="sep" aria-hidden="true">/</span><span class="here">Registr funkcí a endpointů</span>
  </nav>
  <span class="newtitle" id="newTitle">Více</span>
  <button type="button" class="topsearch" id="searchToggle" aria-label="Hledat v registru" title="Hledat v registru (Ctrl+K)">
   <span aria-hidden="true">⌕</span>
   <span class="grow">Hledat...</span>
   <kbd>Ctrl+K</kbd>
  </button>
  <div class="rezimbar" role="group" aria-label="Režim portálu: pro lidi, nebo pro AI">
   <button type="button" id="mode-lidi" data-portal-mode="lide" aria-pressed="true" data-ui-id="control.registr.pro-lidi">PRO LIDI<small>projekty, obsah, podpora, lidé</small></button>
   <button type="button" id="mode-ai" data-portal-mode="ai" aria-pressed="false" data-ui-id="control.registr.pro-ai">PRO AI<small>agenti, schránka, klíče, brány, provoz</small></button>
  </div>
  <span class="gatechip contextchip" id="contextChip" role="status">Globální prostředí</span>
 </header>
 <h1>Registr funkcí a endpointů <span class="badge">NOT_VERIFIED</span></h1>
 <p class="muted">Celý registr napříč Synthesis z inventury 27. 12. 2026. Neověřené není PASS;
 každá funkce má jeden domov, duplicity jsou jen odkazy na hlavní domov.</p>

 <section class="card banner" aria-label="Krok 0 a překryv">
  <h2>Krok 0 před nasazením a překryv řádků</h2>
  <p id="krok0">Krok 0: unikátní registr vygenerovaný z kódu každé služby. Tento katalog je inventura, ne unikátní registr.</p>
  <p id="prekryv">1 358 řádků funkcí/oblastí je součet šesti dávek s překryvem, ne počet unikátních funkcí.
  799 řádků endpointů Táty je podmnožina 899 řádků katalogu endpointů.</p>
 </section>

 <section class="stats" id="stats" aria-label="Počty"><div class="stat"><b>1 358</b><span>řádků funkcí/oblastí (211+799+168+27+120+33, s překryvem)</span></div><div class="stat"><b>899 / 863</b><span>řádků endpointů / unikátních</span></div><div class="stat"><b>799 : 899</b><span>endpointy Táty vůči celku</span></div></section>

 <section class="card" aria-label="Domovy sporných oblastí">
  <h2>Jeden domov pro sporné oblasti — duplicity jen odkazy</h2>
  <p class="muted">Rozhodnutí dle verdiktu Báry 29. 12. 2026 a inventury; schválení a vynucení
  v registru z kódu je krok 0. Kliknutím se katalog vyfiltruje na oblast.</p>
  <div class="domovy" id="domovy"></div>
 </section>

 <div class="tabs" role="tablist" aria-label="Registr">
  <button type="button" role="tab" id="tab-funkce" aria-selected="true" data-ui-id="control.registr.zalozka-funkce">Funkce a oblasti</button>
  <button type="button" role="tab" id="tab-endpointy" class="ep" aria-selected="false" data-ui-id="control.registr.zalozka-endpointy">Endpointy</button>
  <button type="button" role="tab" id="tab-komunikace" aria-selected="false" data-ui-id="control.registr.zalozka-komunikace">Komunikace</button>
 </div>

 <section id="katalog-panel">
  <div class="card toolbar">
   <label class="search">Hledat (Ctrl+K)
    <input id="q" data-ui-id="control.registr.hledat" type="search"
     placeholder="Např. trezor, support, CMS, /admin/…" autocomplete="off"></label>
   <span id="filtry-funkce" style="display:contents">
    <label>Zdroj <select id="f-zdroj" data-ui-id="control.registr.filtr-zdroj"></select></label>
    <label>Projekt / služba <select id="f-projekt" data-ui-id="control.registr.filtr-projekt"></select></label>
    <label>Domov <select id="f-domov" data-ui-id="control.registr.filtr-domov"></select></label>
    <label>Stav <select id="f-stav" data-ui-id="control.registr.filtr-stav"></select></label>
    <label>Mezera <select id="f-mezera" data-ui-id="control.registr.filtr-mezera">
     <option value="">vše</option><option value="s">s mezerou</option>
     <option value="bez">bez mezery</option></select></label>
   </span>
   <span id="filtry-endpointy" style="display:none">
    <label>Služba <select id="e-sluzba" data-ui-id="control.registr.filtr-sluzba"></select></label>
    <label>Metoda <select id="e-metoda" data-ui-id="control.registr.filtr-metoda"></select></label>
    <label>Stav <select id="e-stav" data-ui-id="control.registr.filtr-stav-endpointu"></select></label>
   </span>
   <button type="button" class="btn" id="reload" data-ui-id="control.registr.obnovit">Obnovit</button>
  </div>
  <p id="summary" aria-live="polite">Načítám katalog…</p>
  <section id="detail" aria-label="Detail řádku"></section>
  <div id="list"></div>
  <div class="pager">
   <button type="button" class="btn" id="prev" data-ui-id="control.registr.predchozi">← Předchozí</button>
   <span id="pageinfo" aria-live="polite"></span>
   <button type="button" class="btn" id="next" data-ui-id="control.registr.dalsi">Další →</button>
  </div>
 </section>

 <section id="komunikace-panel" class="card" hidden>
  <h2>Komunikace — jedno jádro</h2>
  <div class="toolbar">
   <label>Pohled <select id="view" data-ui-id="control.registr.komunikace-pohled">
    <option value="chat">Chat</option>
    <option value="mailbox">Schránka / Úkoly</option>
   </select></label>
  </div>
  <div id="comm"><p class="muted">Načítám…</p></div>
 </section>
</main>
</div>
<script>
var PAGE_SIZE = 50;
var state = { tab: "funkce", page: 1, katalog: null, counts: null, hlavicky: {} };
function el(id) { return document.getElementById(id); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
  return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function norm(s) { return String(s || "").normalize("NFD")
  .replace(/[\\u0300-\\u036f]/g, "").toLowerCase(); }
function sedi(row, q) {
  if (!q) return true;
  var text = row._hledani || "";
  return norm(q).split(/\\s+/).filter(Boolean).every(function (w) {
    return text.indexOf(w) >= 0; });
}
function pripravHledani(rows, pole) {
  rows.forEach(function (r) {
    r._hledani = norm(pole.map(function (k) { return r[k] || ""; })
      .concat(r.pole || []).join(" "));
  });
}
function filtrFunkce() {
  var q = el("q").value, zdroj = el("f-zdroj").value,
    projekt = el("f-projekt").value, domov = el("f-domov").value,
    stav = el("f-stav").value, mezera = el("f-mezera").value;
  return state.katalog.funkce.filter(function (r) {
    return sedi(r, q) && (!zdroj || r.zdroj === zdroj) &&
      (!projekt || r.projekt === projekt) &&
      (!domov || r.domov === domov) &&
      (!stav || r.stavKategorie === stav) &&
      (!mezera || (mezera === "s") === r.maMezeru);
  });
}
function filtrEndpointy() {
  var q = el("q").value, sluzba = el("e-sluzba").value,
    metoda = el("e-metoda").value, stav = el("e-stav").value;
  return state.katalog.endpointy.filter(function (r) {
    return sedi(r, q) && (!sluzba || r.sluzba === sluzba) &&
      (!metoda || r.metoda === metoda) && (!stav || r.stav === stav);
  });
}
function rozhodnutiBadge(r) {
  var d = r.rozhodnutiDomova;
  if (!d) return "";
  if (d.role === "hlavni") {
    return '<span class="pill hlavni">★ hlavní domov: ' +
      esc(d.hlavniDomov) + "</span>";
  }
  if (d.role === "domov") {
    return '<span class="pill domov-pill">domov dle rozhodnutí: ' +
      esc(d.hlavniDomov) + "</span>";
  }
  var text = "↪ odkaz na hlavní domov: " + d.hlavniDomov +
    " (duplicita se tady neovládá)";
  if (d.oblast === "trezor") {
    return '<a class="pill odkaz-pill" href="/trezor/">' +
      esc(text) + "</a>";
  }
  return '<span class="pill odkaz-pill">' + esc(text) + "</span>";
}
function radekFunkce(r) {
  var odkaz = r.rozhodnutiDomova && r.rozhodnutiDomova.role === "odkaz";
  return '<article class="row' + (odkaz ? " odkaz" : "") + '">' +
    '<button type="button" class="row-main" data-detail="' + esc(r.id) + '">' +
    '<span class="row-title">' + esc(r.nazev) + "</span>" +
    '<span class="ai-only mono"> · ' + esc(r.id) + "</span><br>" +
    '<span class="pill domov-pill">domov: ' + esc(r.domov) + "</span>" +
    '<span class="pill' + (r.stavKategorie.indexOf("rozbité") === 0 ? " rozbite" : "") +
      '">' + esc(r.stavKategorie) + "</span>" +
    (r.maMezeru ? '<span class="pill mezera">mezera</span>' : "") +
    "</button>" + rozhodnutiBadge(r) +
    '<div class="meta">' + esc(r.zdrojLabel) + " · " + esc(r.projekt) +
    " · stav: " + esc(String(r.stav).slice(0, 120)) + "</div></article>";
}
function radekEndpointu(r) {
  var odkaz = r.rozhodnutiDomova && r.rozhodnutiDomova.role === "odkaz";
  return '<article class="row' + (odkaz ? " odkaz" : "") + '">' +
    '<button type="button" class="row-main" data-detail="' + esc(r.id) + '">' +
    '<span class="row-title mono">' + esc(r.metoda) + " " + esc(r.cesta) + "</span><br>" +
    '<span class="pill ep">' + esc(r.sluzba) + "</span>" +
    '<span class="pill">' + esc(r.stav) + "</span>" +
    (r.maMezeru ? '<span class="pill mezera">mezera</span>' : "") +
    "</button>" + rozhodnutiBadge(r) +
    '<div class="meta">zdroj: ' + esc(r.zdroj) +
    '<span class="ai-only mono"> · ' + esc(r.id) + "</span></div></article>";
}
function renderList() {
  if (!state.katalog) return;
  var rows = state.tab === "endpointy" ? filtrEndpointy() : filtrFunkce();
  var stran = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  if (state.page > stran) state.page = stran;
  if (state.page < 1) state.page = 1;
  var od = (state.page - 1) * PAGE_SIZE;
  var pageRows = rows.slice(od, od + PAGE_SIZE);
  el("summary").textContent = (state.tab === "endpointy"
    ? "Endpointů po filtrech: " : "Řádků funkcí/oblastí po filtrech: ") +
    rows.length + " (stránkování po " + PAGE_SIZE + ")";
  el("list").innerHTML = pageRows.map(state.tab === "endpointy"
    ? radekEndpointu : radekFunkce).join("") ||
    '<div class="card"><h2>Nic nenalezeno</h2>' +
    '<p class="muted">Zkus kratší hledání nebo zruš filtry. ' +
    "Prázdný výsledek neznamená, že funkce neexistuje – " +
    "inventura je NOT_VERIFIED.</p>" +
    '<button type="button" class="btn" id="reset-filtry">Zrušit filtry</button></div>';
  el("pageinfo").textContent = "Strana " + state.page + " z " + stran +
    (rows.length ? " · řádky " + (od + 1) + "–" +
      Math.min(od + PAGE_SIZE, rows.length) + " z " + rows.length : "");
  el("prev").disabled = state.page <= 1;
  el("next").disabled = state.page >= stran;
  var reset = el("reset-filtry");
  if (reset) reset.addEventListener("click", zrusFiltry);
  el("list").querySelectorAll("[data-detail]").forEach(function (b) {
    b.addEventListener("click", function () { otevriDetail(b.dataset.detail); });
  });
}
async function otevriDetail(id) {
  var jeEndpoint = state.tab === "endpointy";
  var rows = jeEndpoint ? state.katalog.endpointy : state.katalog.funkce;
  var r = rows.filter(function (x) { return x.id === id; })[0];
  if (!r) return;
  if (!r.pole) {
    try {
      var dr = await fetch("/v1/admin/master-registry/katalog/detail?id=" +
        encodeURIComponent(id), { credentials: "same-origin" });
      if (dr.ok) { var dj = await dr.json(); if (dj.detail) r.pole = dj.detail.pole; }
    } catch (e) { /* detail bez polí, zbytek řádku platí */ }
  }
  var hlavicky = state.hlavicky[jeEndpoint ? "endpointy" : r.zdroj] || [];
  var titul = jeEndpoint ? r.metoda + " " + r.cesta : r.nazev;
  var poleHtml = hlavicky.map(function (h, i) {
    var v = r.pole && r.pole[i] ? r.pole[i] : "— (prázdné v inventuře)";
    return "<dt>" + esc(h) + "</dt><dd>" + esc(v) + "</dd>";
  }).join("");
  el("detail").innerHTML = '<article class="card"><h2>' + esc(titul) + "</h2>" +
    '<span class="pill domov-pill">domov: ' +
      esc(jeEndpoint ? r.sluzba : r.domov) + "</span>" +
    '<span class="pill">' + esc(jeEndpoint ? r.stav : r.stavKategorie) + "</span>" +
    (r.maMezeru ? '<span class="pill mezera">mezera: ' + esc(r.mezera) + "</span>" : "") +
    rozhodnutiBadge(r) +
    '<p class="meta">' + (jeEndpoint
      ? "služba: " + esc(r.sluzba) + " · zdroj: " + esc(r.zdroj)
      : esc(r.zdrojLabel) + " · " + esc(r.projekt) +
        " · stav: " + esc(r.stav)) +
    '<span class="ai-only mono"> · ' + esc(r.id) + "</span></p>" +
    "<h3>Všechna pole inventury</h3><dl>" + poleHtml + "</dl>" +
    '<p class="muted">Stav řádku je NOT_VERIFIED; důkaz a mezera jsou ' +
    "uvedené v polích výše. Unikátní registr z kódu je krok 0.</p>" +
    '<button type="button" class="btn" id="detail-zavrit">Zavřít detail</button></article>';
  el("detail-zavrit").addEventListener("click", function () {
    el("detail").innerHTML = "";
  });
  el("detail").scrollIntoView({ behavior: "smooth", block: "start" });
}
function naplnSelect(id, hodnoty, vseLabel) {
  var select = el(id), puvodni = select.value;
  select.innerHTML = '<option value="">' + esc(vseLabel) + "</option>" +
    hodnoty.map(function (h) {
      var v = typeof h === "string" ? h : h.value;
      var l = typeof h === "string" ? h : h.label;
      return '<option value="' + esc(v) + '">' + esc(l) + "</option>";
    }).join("");
  select.value = puvodni;
}
function renderStats() {
  var c = state.katalog.counts, live = state.counts || {};
  var karty = [
    [c.funkceOblasti, "řádků funkcí/oblastí (211+799+168+27+120+33, s překryvem)"],
    [c.endpointy + " / " + c.endpointyUnikatni,
      "řádků endpointů / unikátních (služba+metoda+cesta)"],
    [c.tataEndpointyRadku + " : " + c.endpointy,
      "endpointy Táty vůči celku; mimo Tátu jen " +
        c.endpointyMimoTatu + " řádků – API ostatních služeb nezmapované"],
    [(live.endpoints != null ? live.endpoints : "—") + " / " +
      (live.projects != null ? live.projects : "—"),
      "živý Control: endpointů z kódu / projektů v registru (UNVERIFIED)"],
  ];
  el("stats").innerHTML = karty.map(function (k) {
    return '<div class="stat"><b>' + esc(k[0]) + "</b><span>" +
      esc(k[1]) + "</span></div>";
  }).join("");
  el("tab-funkce").textContent = "Funkce a oblasti (" + c.funkceOblasti + ")";
  el("tab-endpointy").textContent = "Endpointy (" + c.endpointy + ")";
}
function renderDomovy() {
  el("domovy").innerHTML = state.katalog.domovy.map(function (d) {
    return '<button type="button" class="domov" data-oblast="' +
      esc(d.oblast) + '" data-hledat="' + esc(d.hledat) + '">' +
      "<b>" + esc(d.nazev) + '</b><span class="home">hlavní domov: ' +
      esc(d.hlavniDomov) + "</span><p>" + esc(d.pravidlo) + "</p>" +
      '<span class="meta">řádků v katalogu: ' + d.pocty.radku +
      " · v domově: " + (d.pocty.domov + d.pocty.hlavni) +
      " · odkazy: " + d.pocty.odkaz + "</span></button>";
  }).join("");
  el("domovy").querySelectorAll("[data-oblast]").forEach(function (b) {
    b.addEventListener("click", function () {
      zrusFiltry();
      el("q").value = b.dataset.hledat;
      prepniTab("funkce");
    });
  });
}
function zrusFiltry() {
  ["q", "f-zdroj", "f-projekt", "f-domov", "f-stav", "f-mezera",
   "e-sluzba", "e-metoda", "e-stav"].forEach(function (id) {
    el(id).value = "";
  });
  state.page = 1;
  el("detail").innerHTML = "";
  renderList();
}
var commLoaded = false;
function prepniTab(tab) {
  if (tab === "komunikace" && !commLoaded) {
    commLoaded = true; comm();
  }
  state.tab = tab;
  state.page = 1;
  ["funkce", "endpointy", "komunikace"].forEach(function (t) {
    el("tab-" + t).setAttribute("aria-selected",
      t === tab ? "true" : "false");
  });
  el("katalog-panel").hidden = tab === "komunikace";
  el("komunikace-panel").hidden = tab !== "komunikace";
  el("filtry-funkce").style.display =
    tab === "funkce" ? "contents" : "none";
  el("filtry-endpointy").style.display =
    tab === "endpointy" ? "contents" : "none";
  el("detail").innerHTML = "";
  if (tab !== "komunikace") renderList();
}
async function comm() {
  var v = el("view").value;
  try {
    var r = await fetch("/v1/admin/communication?view=" +
      encodeURIComponent(v));
    var j = await r.json();
    var items = (j.communication && j.communication.items) || [];
    el("comm").innerHTML = items.slice(0, 50).map(function (x) {
      return '<div class="row"><b>' + esc(x.subject || x.kind) +
        "</b><br>" + esc(x.body || "") +
        '<div class="meta">' + esc(x.id) + " · " +
        esc(x.threadKey) + "</div></div>";
    }).join("") || '<p class="muted">Žádné položky.</p>';
  } catch (e) {
    el("comm").innerHTML = '<p>Komunikaci se nepodařilo načíst: ' +
      esc(e.message) + "</p>";
  }
}
async function load() {
  el("summary").textContent = "Načítám registr 1 358 řádků a 899 endpointů…";
  var ctrl = new AbortController();
  var timer = setTimeout(function () { ctrl.abort(); }, 15000);
  var r;
  try {
    // Občasná 502 z proxy (Tomáš 18578, 2/4 běhů): katalog
    // zkusit až 3x s prodlevou, ne hned chybová stránka.
    for (var pokus = 0; pokus < 3; pokus++) {
      r = await fetch("/v1/admin/master-registry/katalog",
        { signal: ctrl.signal, credentials: "same-origin" });
      if (r.status !== 502 && r.status !== 503) break;
      await new Promise(function (res) {
        setTimeout(res, 600 * (pokus + 1)); });
    }
  } catch (e) {
    throw new Error(e.name === "AbortError"
      ? "načtení trvalo přes 15 sekund, zkus Obnovit" : e.message);
  } finally { clearTimeout(timer); }
  if (!r.ok) throw new Error("katalog HTTP " + r.status);
  var j = await r.json();
  state.katalog = j.katalog;
  state.counts = j.counts;
  state.hlavicky = {};
  state.katalog.zdroje.forEach(function (z) {
    state.hlavicky[z.id] = z.hlavicky;
  });
  pripravHledani(state.katalog.funkce,
    ["nazev", "projekt", "domov", "zdrojLabel", "stav"]);
  pripravHledani(state.katalog.endpointy,
    ["sluzba", "metoda", "cesta", "zdroj", "stav"]);
  el("krok0").textContent = state.katalog.krok0;
  el("prekryv").textContent = state.katalog.poznamkaPrekryv;
  naplnSelect("f-zdroj", state.katalog.zdroje
    .filter(function (z) { return z.druh === "funkce"; })
    .map(function (z) {
      return { value: z.id, label: z.label + " (" + z.pocet + ")" };
    }), "všechny zdroje");
  naplnSelect("f-projekt", state.katalog.filtry.projekty, "všechny projekty");
  naplnSelect("f-domov", state.katalog.filtry.domovy, "všechny domovy");
  naplnSelect("f-stav", state.katalog.filtry.stavy, "všechny stavy");
  naplnSelect("e-sluzba", state.katalog.filtry.sluzby, "všechny služby");
  naplnSelect("e-metoda", state.katalog.filtry.metody, "všechny metody");
  naplnSelect("e-stav", state.katalog.filtry.stavyEndpointu, "všechny stavy");
  renderStats();
  renderDomovy();
  renderList();
}
["q", "f-zdroj", "f-projekt", "f-domov", "f-stav", "f-mezera",
 "e-sluzba", "e-metoda", "e-stav"].forEach(function (id) {
  el(id).addEventListener("input", function () {
    state.page = 1; renderList();
  });
  el(id).addEventListener("change", function () {
    state.page = 1; renderList();
  });
});
el("prev").addEventListener("click", function () {
  state.page -= 1; renderList();
});
el("next").addEventListener("click", function () {
  state.page += 1; renderList();
});
el("reload").addEventListener("click", function () {
  load().catch(zobrazChybu);
});
["funkce", "endpointy", "komunikace"].forEach(function (t) {
  el("tab-" + t).addEventListener("click", function () { prepniTab(t); });
});
el("searchToggle").addEventListener("click", function () {
  if (state.tab === "komunikace") prepniTab("funkce");
  el("q").focus();
});
el("topMenuBtn").addEventListener("click", function () {
  var drawer = el("drawer");
  var open = drawer.classList.toggle("open");
  el("topMenuBtn").setAttribute("aria-expanded",
    open ? "true" : "false");
  el("topMenuBtn").setAttribute("aria-label",
    open ? "Zavřít menu" : "Otevřít menu");
});
el("view").addEventListener("change", comm);
function prepniRezim(ai, ulozit) {
  document.body.classList.toggle("ai", ai);
  document.body.dataset.portalMode = ai ? "ai" : "lide";
  el("mode-lidi").setAttribute("aria-pressed", ai ? "false" : "true");
  el("mode-ai").setAttribute("aria-pressed", ai ? "true" : "false");
  if (ulozit) {
    try {
      localStorage.setItem("synthesis-control-rezim",
        ai ? "ai" : "lide");
    } catch (e) {}
  }
}
el("mode-lidi").addEventListener("click", function () {
  prepniRezim(false, true);
});
el("mode-ai").addEventListener("click", function () {
  prepniRezim(true, true);
});
// Režim se přebírá z administrace (stejný klíč), přechodem
// na registr se sám nepřepne.
try {
  prepniRezim(
    localStorage.getItem("synthesis-control-rezim") === "ai", false);
} catch (e) { prepniRezim(false, false); }
document.addEventListener("keydown", function (e) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (state.tab === "komunikace") prepniTab("funkce");
    el("q").focus();
  }
});
function zobrazChybu(e) {
  el("summary").textContent = "Registr se nepodařilo načíst: " +
    e.message + " – zkus Obnovit.";
  el("list").innerHTML = '<div class="card"><h2>Chyba načtení</h2>' +
    '<p class="muted">' + esc(e.message) + "</p></div>";
}
load().catch(zobrazChybu);
</script>${THEME_TOGGLE_SCRIPT}</main></div></body></html>`;
