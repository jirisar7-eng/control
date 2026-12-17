import { HELP_TOPICS, CHANGELOG } from "./help.mjs";
// Administrace Controlu: přihlašovací stránka + plnohodnotné
// UI (Jiří 15. 12. 2026) s levou responzivní navigací sekcí
// Přehled / Přepínače / Licence / Dobrovolníci / Uživatelé /
// Tickety a podněty / Statistiky / Obsah a aplikace /
// Menu webu / Přesměrování /
// Bezpečnost a audit /
// Nastavení systému, každá sekce jedno téma, hash v URL; na
// mobilu vodorovně posuvná navigace nahoře. Dobrovolník sem
// nemá přístup vůbec (jiná session, /volunteer) a vidí jen
// práci podle svých oprávnění.
// (1.19.1 karty/přepínače; QA-002 v 1.19.2: potvrzený stav ze
// serveru, odlišená neuložená změna, loading/success/error,
// rollback po chybě, čas synchronizace, upozornění na rozpor
// a audit změn). Od 1.20.0 klasické přihlášení e-mail + heslo:
// server na /admin vrátí LOGIN_HTML, dokud není platná session
// cookie (HttpOnly), pak ADMIN_HTML. Žádný externí zdroj, žádný
// admin token v UI (ten zůstává jen nouzový fallback přes hlavičku
// pro curl ze serveru). Mutace posílají CSRF token z /v1/admin/session.
export const ADMIN_CSS = `
  /* Profesionální design systém Synthesis Control (Jiří 15. 12. 2026 19:53).
     Neutrální pozadí, bílé karty, tmavý sidebar, jeden akcent (emerald),
     přesná typografie a jemné stíny. Výchozí světlý vzhled, tmavý volitelný.
     Sdílí plochy Control / Aplikace / Web i přihlášení. */
  :root{
    color-scheme:light;
    --bg:#f5f6f8; --surface:#ffffff; --surface2:#f8fafc; --surface3:#eef2f1;
    --text:#101828; --text2:#344054; --muted:#667085;
    --border:#e4e7ec; --border-strong:#d0d5dd;
    --accent:#047857; --accent2:#065f46; --on-accent:#ffffff; --accent-soft:#ecfdf5; --accent-ring:rgba(4,120,87,.18);
    --danger:#b42318; --danger-soft:#fef3f2; --warn:#b54708; --warn-soft:#fffaeb;
    --sidebar:#0b1f19; --sidebar2:#102a22; --sidebar-text:#d3e4dc; --sidebar-muted:#8fb0a2;
    --shadow:0 1px 2px rgba(16,24,40,.05),0 1px 3px rgba(16,24,40,.06);
    --shadow-lg:0 12px 32px -12px rgba(16,24,40,.18),0 2px 8px rgba(16,24,40,.06);
    --radius:14px; --radius-s:10px;
  }
  :root[data-theme="dark"]{
    color-scheme:dark;
    --bg:#0c1210; --surface:#131c19; --surface2:#182420; --surface3:#1e2e28;
    --text:#e9f1ed; --text2:#c3d2cb; --muted:#93a89e;
    --border:#24352e; --border-strong:#31473d;
    --accent:#10b981; --accent2:#34d399; --on-accent:#052e22; --accent-soft:#0d2b21; --accent-ring:rgba(16,185,129,.28);
    --danger:#f97066; --danger-soft:#2b1714; --warn:#fdb022; --warn-soft:#2b2110;
    --sidebar:#081511; --sidebar2:#0d2019; --sidebar-text:#d3e4dc; --sidebar-muted:#7d9c8e;
    --shadow:0 1px 2px rgba(0,0,0,.35); --shadow-lg:0 16px 40px -16px rgba(0,0,0,.6);
  }
  *{box-sizing:border-box}
  [hidden]{display:none!important}
  html{-webkit-text-size-adjust:100%}
  body{margin:0;background:var(--bg);color:var(--text);
    font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
    font-size:15px;line-height:1.55;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
  ::selection{background:var(--accent);color:var(--on-accent)}
  a{color:var(--accent2);text-underline-offset:2px}
  a:hover{color:var(--accent)}
  .skip{position:absolute;left:-9999px;top:0;background:var(--accent);color:var(--on-accent);padding:12px 18px;border-radius:0 0 12px 0;z-index:60;font-weight:700}
  .skip:focus{left:0}
  :focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:6px}
  @media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important;scroll-behavior:auto!important}}
  h1{font-size:1.3rem;line-height:1.25;margin:0;font-weight:750;letter-spacing:-.02em}
  h2{font-size:1.08rem;line-height:1.35;margin:0 0 10px;font-weight:720;letter-spacing:-.01em}
  h3{font-size:.95rem;line-height:1.4;margin:24px 0 10px;font-weight:700;letter-spacing:-.005em}
  .panel>h2{padding-bottom:12px;border-bottom:1px solid var(--border);margin-bottom:16px}
  .panel>h3:first-of-type{margin-top:6px}
  .muted{color:var(--muted)} .err{color:var(--danger);font-weight:600} .ok{color:var(--accent2);font-weight:600}
  .warn{color:var(--warn);font-weight:700}
  code,.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.86em}
  .wrap{max-width:1120px;margin:0 auto;padding:24px 20px 56px}
  .shell{display:grid;grid-template-columns:268px minmax(0,1fr);gap:24px;max-width:1440px;margin:0 auto;padding:24px 24px 64px;align-items:start}
  .main{min-width:0}
  .panel{scroll-margin-top:24px}
  .main .panel:first-of-type{margin-top:0}
  header{display:flex;align-items:center;gap:14px;margin:4px 0 18px}
  header>div{flex:1;min-width:0}
  .logo{width:44px;height:44px;border-radius:12px;flex:none;display:grid;place-items:center;
    background:linear-gradient(145deg,#0e9f6e,#065f46);color:#fff;font-size:21px;font-weight:800;letter-spacing:-.02em;
    box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 4px 10px -4px rgba(6,95,70,.55)}
  /* Sidebar: tmavý profesionální panel (desktop) */
  .sidebar{position:sticky;top:24px;background:linear-gradient(180deg,var(--sidebar2),var(--sidebar));
    color:var(--sidebar-text);border:1px solid rgba(255,255,255,.06);border-radius:18px;
    box-shadow:var(--shadow-lg);padding:20px 14px 16px;max-height:calc(100vh - 48px);overflow:auto}
  .sidebar .brand{display:flex;align-items:center;gap:12px;padding:2px 8px 18px;border-bottom:1px solid rgba(255,255,255,.09);margin-bottom:14px}
  .sidebar .brand>div:nth-child(2){flex:1;min-width:0}
  .sidebar h1{font-size:.98rem;color:#fff;white-space:nowrap}
  .sidebar .brand .sub{color:var(--sidebar-muted);font-size:.78rem;margin-top:1px;white-space:nowrap}
  .sidebar .logo{width:40px;height:40px;border-radius:11px;font-size:19px}
  .sidebar .muted,.sidebar .sidenote{color:var(--sidebar-muted)}
  .catnav{display:flex;flex-direction:column;gap:2px}
  .catnav button{flex:none;border:1px solid transparent;border-radius:10px;padding:10px 12px;min-height:44px;
    text-align:left;background:transparent;color:var(--sidebar-text);font-weight:560;box-shadow:none}
  .catnav button:hover{background:rgba(255,255,255,.07);color:#fff;border-color:transparent}
  .catnav button[aria-current="page"]{background:var(--accent-soft);color:var(--accent2);font-weight:700}
  :root[data-theme="dark"] .catnav button[aria-current="page"]{background:rgba(52,211,153,.18);color:#a7f3d0}
  .surfacenav{margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,.09)}
  .surfacelink{flex:none;border-radius:10px;padding:10px 12px;min-height:44px;display:flex;align-items:center;
    border:1px solid transparent;background:transparent;color:var(--sidebar-text);text-decoration:none;font-weight:560}
  .surfacelink:hover{background:rgba(255,255,255,.07);color:#fff}
  .surfacelink[aria-current="page"]{background:rgba(255,255,255,.12);color:#fff;font-weight:700}
  .sidebar .themebtn{width:100%;background:transparent;border-color:rgba(255,255,255,.22);color:var(--sidebar-text);box-shadow:none}
  .sidebar .themebtn:hover{background:rgba(255,255,255,.08);color:#fff;border-color:rgba(255,255,255,.35)}
  .menubtn{display:none}
  .bottomnav{display:none}
  .themebtn{flex:none}
  /* Panely a karty */
  .panel{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);
    box-shadow:var(--shadow);padding:22px;margin-top:18px}
  .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
  .card{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:16px 18px;box-shadow:var(--shadow)}
  .card b{display:block;font-size:1.7rem;line-height:1.15;color:var(--text);font-weight:780;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
  .card span{color:var(--muted);font-weight:560;font-size:.88rem}
  .health{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}
  .health .card b{font-size:1.35rem;color:var(--accent2)}
  .item-card,.vol-card{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:16px 18px;margin-bottom:10px;overflow-wrap:anywhere;box-shadow:var(--shadow)}
  .item-card .row,.vol-card .row{margin-top:10px}
  .tpl-body{white-space:pre-wrap}
  /* Hromadné operace (16. 12. 2026): panel výběru nad
     seznamem ticketů/podnětů, mobil především, velké cíle. */
  .bulkbar{background:var(--surface2);border:1px solid var(--border);border-radius:12px;
    padding:14px 16px;margin-bottom:10px;box-shadow:var(--shadow)}
  .bulkbar .row{margin-top:10px}
  .bulkbar select{flex:1 1 180px;min-width:0}
  .bulkcount{font-weight:700;color:var(--text)}
  .bulkcheck{display:flex;gap:10px;align-items:center;min-height:48px;
    font-weight:600;color:var(--text2);cursor:pointer}
  .bulkcheck input{width:24px;height:24px;flex:none}
  .bulkcheck input:disabled{cursor:not-allowed}
  .feature{display:flex;align-items:center;gap:16px;background:var(--surface);border:1px solid var(--border);
    border-radius:12px;padding:15px 18px;margin-bottom:10px;box-shadow:var(--shadow)}
  .feature .grow{flex:1;min-width:0}
  .feature .name{font-weight:680}
  .feature .desc{color:var(--muted);font-size:.9rem;margin-top:2px}
  .feature.pending{outline:2px dashed var(--warn);outline-offset:-2px}
  .tasks{list-style:none;margin:0;padding:0;display:grid;gap:10px}
  .tasks li{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;
    background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:13px 16px}
  .tasks .count{font-weight:800;color:var(--accent2);font-size:1.2rem;font-variant-numeric:tabular-nums}
  .kv{display:grid;grid-template-columns:minmax(170px,1fr) 2fr;gap:9px 18px}
  .kv dt{font-weight:650;color:var(--text2)} .kv dd{margin:0}
  .unavailable{background:var(--warn-soft);border:1px solid var(--warn);border-radius:12px;padding:14px 16px;font-weight:600}
  .notice{background:var(--warn-soft);border:1px solid var(--warn);border-radius:12px;padding:14px 16px;margin:12px 0}
  .notice b{color:var(--warn)}
  .formgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px 14px;margin-top:12px}
  .formgrid .field{margin:0}
  .formgrid input,.formgrid select{width:100%}
  .codebox{background:var(--surface2);border:1px solid var(--border);border-radius:12px;
    padding:14px 16px;overflow-x:auto;white-space:pre-wrap;overflow-wrap:anywhere;
    font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.86rem}
  .btnlink{display:inline-flex;align-items:center;justify-content:center;min-height:48px;
    padding:12px 20px;border-radius:var(--radius-s);background:var(--accent);color:var(--on-accent);
    font-weight:700;text-decoration:none;box-shadow:var(--shadow)}
  .btnlink:hover{background:var(--accent2);color:var(--on-accent)}
  .checklist{margin:10px 0;padding-left:20px;color:var(--text2)}
  .checklist li{margin:6px 0}
  .msg{background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:12px 15px;margin-bottom:8px;white-space:pre-wrap;overflow-wrap:anywhere}
  .msg .meta{color:var(--muted);font-size:.84rem;font-weight:600;margin-bottom:4px}
  .servicestatus,.sessionlist{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:8px}
  .servicestatus li,.sessionlist li{background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:12px 16px}
  .cms-preview{border:1px solid var(--border);border-radius:12px;padding:16px;margin-top:10px;background:var(--surface)}
  .cms-preview .meta{color:var(--muted);font-size:.85rem;font-weight:600}
  .media-thumb{display:block;max-width:260px;max-height:180px;width:auto;height:auto;border-radius:10px;border:1px solid var(--border);margin:8px 0;object-fit:cover}
  img{max-width:100%}
  /* Formuláře a tlačítka */
  .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
  label{font-weight:600;color:var(--text2);font-size:.92rem}
  .field{margin-bottom:14px}
  .field label{display:block;margin-bottom:6px}
  .field input,.field select{width:100%}
  input,select,textarea{font:inherit;color:var(--text);background:var(--surface);
    border:1px solid var(--border-strong);border-radius:var(--radius-s);padding:10px 12px;min-height:44px;
    box-shadow:0 1px 2px rgba(16,24,40,.04);transition:border-color .12s,box-shadow .12s}
  textarea{width:100%;line-height:1.5}
  input::placeholder,textarea::placeholder{color:var(--muted)}
  input:focus,select:focus,textarea:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-ring)}
  input[type=password]{flex:1 1 260px;min-width:0}
  input[type=file]{width:100%}
  input[type=checkbox],input[type=radio]{accent-color:var(--accent);box-shadow:none}
  button{font:inherit;font-weight:600;color:var(--text2);background:var(--surface);
    border:1px solid var(--border-strong);border-radius:var(--radius-s);padding:10px 16px;min-height:44px;
    cursor:pointer;box-shadow:0 1px 2px rgba(16,24,40,.05);transition:background .12s,border-color .12s,color .12s}
  button:hover{background:var(--surface2);border-color:var(--muted);color:var(--text)}
  button.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
  button.primary:hover{background:var(--accent2);border-color:var(--accent2);color:var(--on-accent)}
  button.danger{color:var(--danger);border-color:var(--border-strong)}
  button.danger:hover{background:var(--danger-soft);border-color:var(--danger);color:var(--danger)}
  button:disabled{opacity:.55;cursor:wait}
  details summary{cursor:pointer;font-weight:650;color:var(--text2)}
  #msg{min-height:1.4em;margin:12px 2px 0;font-weight:600}
  .toolbar{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin:12px 0 16px}
  .toolbar .field{margin:0}
  .toolbar input[type=search]{min-width:min(280px,100%)}
  .projectbar{display:flex;flex-wrap:wrap;gap:14px;align-items:start;margin-top:16px}
  .projectbar .field{margin:0;flex:1 1 240px}
  .projectbar select{width:100%}
  /* Dvoustupňové ovládání (Jiří 15. 12. 2026 20:50): hlavní
     stránka = výběr projektu + globální nastavení, po výběru
     samostatné ovládání jen toho projektu. */
  .navhead{color:var(--sidebar-muted);font-size:.74rem;font-weight:700;
    text-transform:uppercase;letter-spacing:.07em;margin:16px 12px 6px}
  .navhead:first-child{margin-top:2px}
  .navproject{color:#fff;font-weight:750;font-size:1rem;margin:2px 12px 2px;overflow-wrap:anywhere}
  .navprojectid{color:var(--sidebar-muted);font-size:.78rem;margin:0 12px 10px;overflow-wrap:anywhere}
  .projectgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:14px}
  .projectcard{background:var(--surface);border:1px solid var(--border);border-radius:14px;
    padding:20px;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:8px}
  .projectcard h3{margin:0;font-size:1.12rem}
  .projectcard .pid{color:var(--muted);font-size:.84rem;overflow-wrap:anywhere}
  .projectcard .pstats{color:var(--text2);font-size:.92rem}
  .projectcard .row{margin-top:auto;padding-top:8px}
  .projectcard button.primary{width:100%;min-height:52px}
  .globalgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:14px}
  .globalcard{background:var(--surface2);border:1px solid var(--border);border-radius:14px;padding:18px}
  .globalcard h3{margin:0 0 6px}
  .globalcard p{margin:0 0 12px;color:var(--muted)}
  .globalcard button,.globalcard .btnlink{width:100%}
  .breadcrumb{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}
  .breadcrumb .here{font-weight:750;font-size:1.05rem}
  /* Etapa 1: pozornost, oznámení, nabídka účtu (15. 12. 2026) */
  .accountbar{align-items:center}
  .accountwrap{position:relative}
  .accountmenu{position:absolute;left:0;top:calc(100% + 8px);z-index:55;min-width:min(320px,86vw);
    background:var(--surface);border:1px solid var(--border);border-radius:14px;
    box-shadow:var(--shadow-lg);padding:8px;display:grid;gap:4px}
  .accountmenu button{width:100%;text-align:left;border-color:transparent;box-shadow:none}
  .accountmenu button:hover{background:var(--surface2)}
  .notifbadge{display:inline-grid;place-items:center;min-width:26px;height:26px;padding:0 7px;
    border-radius:999px;background:var(--warn);color:#fff;font-weight:800;font-size:.82rem;
    vertical-align:middle;margin-left:6px}
  .activity{list-style:none;margin:0;padding:0;display:grid;gap:8px}
  .activity li{background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:12px 16px}
  .activity .when{color:var(--muted);font-size:.86rem;font-weight:600}
  .globalsearch{position:relative;flex:2 1 300px}
  .globalsearch input{width:100%}
  .searchresults{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}
  .searchresults button{width:100%;text-align:left;display:flex;justify-content:space-between;gap:12px;align-items:center}
  .searchresults .where{color:var(--muted);font-size:.85rem;font-weight:600;flex:none}
  .quicklinks{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
  .quicklinks a{flex:none;border-radius:var(--radius-s);padding:10px 16px;min-height:44px;display:inline-flex;align-items:center;
    border:1px solid var(--border-strong);background:var(--surface);color:var(--text2);text-decoration:none;font-weight:600;
    box-shadow:0 1px 2px rgba(16,24,40,.05)}
  .quicklinks a:hover{border-color:var(--accent);color:var(--accent2);background:var(--accent-soft)}
  /* Záložky ploch aplikace/web */
  .subnav{display:flex;flex-wrap:wrap;gap:6px;padding:6px 0 12px}
  .subnav button{flex:none;border-radius:var(--radius-s);padding:10px 16px;min-height:44px;background:var(--surface)}
  .subnav button[aria-current="page"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
  .subnav .surfacelink{background:var(--surface);color:var(--text2);border-color:var(--border-strong)}
  .subnav .surfacelink:hover{background:var(--surface2);color:var(--text)}
  .subnav .surfacelink[aria-current="page"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
  /* Štítky, přepínače, audit */
  .badge{display:inline-block;padding:2px 9px;border-radius:999px;font-size:.76rem;font-weight:700;
    background:var(--surface3);color:var(--text2);vertical-align:middle;letter-spacing:.01em}
  .badge.sensitive,.badge.pending{background:var(--warn-soft);color:var(--warn);border:1px solid var(--warn)}
  .role-badge{display:inline-block;padding:3px 12px;border-radius:999px;font-weight:700;font-size:.84rem;
    background:var(--accent-soft);color:var(--accent2);border:1px solid var(--border);vertical-align:middle}
  .pill{display:inline-block;padding:2px 10px;border-radius:999px;font-weight:700;font-size:.8rem;background:var(--accent-soft);color:var(--accent2)}
  .pill.revoked{background:var(--danger-soft);color:var(--danger)}
  .switch{position:relative;width:56px;height:32px;flex:none;border-radius:999px;border:1px solid var(--border-strong);
    background:var(--surface3);padding:0;min-height:32px;box-shadow:none;transition:background .15s}
  .switch::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;
    background:#fff;box-shadow:0 1px 3px rgba(16,24,40,.3);transition:left .15s}
  .switch[aria-checked="true"]{background:var(--accent);border-color:var(--accent)}
  .switch[aria-checked="true"]::after{left:27px}
  .switch:disabled{opacity:.55;cursor:wait}
  .state{font-weight:700;min-width:64px;text-align:right}
  .state.on{color:var(--accent2)} .state.off{color:var(--muted)}
  .audit{margin:0;padding-left:18px;color:var(--text2)}
  .audit li{margin:5px 0}
  .perm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:6px 14px;margin-top:8px}
  .perm-grid label{font-weight:500;display:flex;gap:8px;align-items:flex-start;color:var(--text)}
  .perm-grid input{margin-top:3px;min-height:0}
  /* Tabulky */
  .scroll{overflow-x:auto;border:1px solid var(--border);border-radius:12px;background:var(--surface);box-shadow:var(--shadow)}
  table{border-collapse:collapse;width:100%;min-width:860px;font-size:.92rem;background:var(--surface)}
  th,td{padding:11px 14px;text-align:left;white-space:nowrap;border-bottom:1px solid var(--border);vertical-align:middle}
  th{background:var(--surface2);color:var(--muted);font-size:.74rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em}
  tbody tr:last-child td{border-bottom:none}
  tbody tr:hover{background:var(--surface2)}
  td.id{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.82rem;color:var(--text2)}
  .subform{background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:16px;margin:12px 0}
  .subform h3{margin-top:0}
  .menu-card{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:16px 18px;margin-bottom:12px;box-shadow:var(--shadow)}
  .menu-item{border:1px solid var(--border);border-radius:12px;padding:12px 14px;margin:8px 0;background:var(--surface2);overflow-wrap:anywhere}
  .menu-item .row{margin-top:10px}
  .menu-item.off{opacity:.65}
  .checkrow{display:flex;gap:10px;align-items:center;min-height:48px;font-weight:600;color:var(--text2)}
  .checkrow input{width:24px;height:24px;flex:none}
  details.subform summary{min-height:48px;display:flex;align-items:center;font-size:1rem}
  /* Přihlášení */
  .loginWrap{max-width:440px;margin:7vh auto 0;padding:20px 16px 48px}
  .loginWrap header{justify-content:flex-start;margin-bottom:20px}
  .loginWrap .panel{margin-top:0;padding:26px;box-shadow:var(--shadow-lg);border-radius:16px}
  .loginWrap button.primary{width:100%}
  /* Mobil především (Jiří 15. 12. 2026 19:08 + 19:53): žádná ořezaná
     navigace, hamburger + spodní navigace, velké dotykové cíle,
     karty místo tabulek, tmavá horní lišta jako sidebar na desktopu. */
  @media (max-width:900px){
    body{font-size:16px}
    .shell{display:block;padding:0 0 calc(88px + env(safe-area-inset-bottom))}
    .sidebar{position:sticky;top:0;z-index:40;max-height:none;overflow:visible;
      border:none;border-radius:0;box-shadow:0 6px 20px -10px rgba(0,0,0,.45);padding:12px 14px}
    .sidebar .brand{padding:0;border-bottom:none;margin-bottom:0;gap:11px}
    .sidebar h1{font-size:1.02rem;overflow:hidden;text-overflow:ellipsis}
    .sidebar .brand .sub{font-size:.78rem}
    .sidebar .logo{width:40px;height:40px}
    .menubtn{display:inline-flex;align-items:center;justify-content:center;min-width:52px;min-height:52px;
      padding:10px 14px;font-size:1.05rem;background:transparent;border-color:rgba(255,255,255,.25);color:#fff;box-shadow:none}
    .menubtn:hover{background:rgba(255,255,255,.1);color:#fff}
    .sidebar .drawer{display:none;padding-top:14px}
    .sidebar.open .drawer{display:block}
    .sidebar .catnav{display:grid;grid-template-columns:1fr 1fr;gap:8px;overflow:visible;padding:0}
    .sidebar .catnav button{white-space:normal;border-radius:12px;border:1px solid rgba(255,255,255,.16);
      background:rgba(255,255,255,.05);min-height:56px;padding:12px;text-align:center;font-size:.97rem;color:var(--sidebar-text)}
    .sidebar .catnav button[aria-current="page"]{background:var(--accent-soft);border-color:transparent;color:var(--accent2)}
    .sidebar .surfacenav{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px;padding-top:10px}
    .sidebar .surfacelink{justify-content:center;text-align:center;min-height:56px;padding:10px 6px;border-radius:12px;
      border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05)}
    .sidebar .sidenote{display:none}
    .sidebar .themebtn{min-height:52px}
    .main{padding:14px 12px 8px}
    .main .panel{margin-top:12px}
    .panel{padding:18px 16px;border-radius:16px}
    .wrap{padding:0 12px calc(28px + env(safe-area-inset-bottom))}
    .wrap>header{position:sticky;top:0;z-index:40;background:var(--surface);
      margin:0 -12px 14px;padding:12px 14px;gap:11px;border-bottom:1px solid var(--border);
      box-shadow:0 6px 20px -14px rgba(16,24,40,.35)}
    .wrap>header .logo{width:40px;height:40px;border-radius:11px;font-size:19px}
    .wrap>header h1{font-size:1.02rem;line-height:1.3}
    .wrap>header .muted{display:none}
    .wrap>header .themebtn{white-space:nowrap;padding:10px 12px}
    .bottomnav{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;left:0;right:0;bottom:0;z-index:50;
      background:var(--surface);border-top:1px solid var(--border);
      box-shadow:0 -8px 24px -16px rgba(16,24,40,.4);padding:6px 6px calc(6px + env(safe-area-inset-bottom))}
    .bottomnav button{border:none;background:transparent;border-radius:12px;min-height:60px;padding:8px 2px;
      font-size:.76rem;font-weight:600;line-height:1.2;color:var(--muted);box-shadow:none;
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px}
    .bottomnav button .ico{font-size:1.22rem;line-height:1}
    .bottomnav button[aria-current="page"]{background:var(--accent-soft);color:var(--accent2)}
    button,input,select,textarea{font-size:16px}
    button{min-height:52px;padding:12px 16px}
    input,select{min-height:52px}
    .row{gap:8px}
    .row>button{flex:1 1 auto}
    .row>select{flex:1 1 auto;min-width:0;max-width:100%}
    select{max-width:100%}
    .panel{scroll-margin-top:84px}
    .toolbar{flex-direction:column;align-items:stretch}
    .toolbar .field,.toolbar input,.toolbar select{width:100%;min-width:0}
    .projectbar{flex-direction:column;align-items:stretch;gap:12px}
    .projectbar .field{flex:none}
    .projectgrid,.globalgrid{grid-template-columns:1fr}
    .sidebar .navhead{grid-column:1/-1;margin:10px 2px 0}
    .sidebar .navproject,.sidebar .navprojectid{grid-column:1/-1;margin-left:2px;margin-right:2px}
    .globalsearch{flex:none;width:100%}
    .quicklinks a{flex:1 1 42%;justify-content:center;text-align:center;min-height:56px}
    .cards{grid-template-columns:1fr 1fr;gap:10px}
    .card{padding:14px 16px}
    .card b{font-size:1.5rem}
    .health{grid-template-columns:1fr}
    .kv{grid-template-columns:1fr;gap:2px}
    .kv dd{margin-bottom:8px;overflow-wrap:anywhere}
    .subnav{display:grid;grid-template-columns:1fr 1fr;gap:8px;overflow:visible;padding:10px 0}
    .subnav button{white-space:normal;min-height:56px;border-radius:12px;padding:10px 8px;text-align:center}
    .subnav.surfacenav{grid-template-columns:repeat(3,1fr)}
    .subnav .surfacelink{justify-content:center;text-align:center;min-height:56px;padding:10px 6px;border-radius:12px}
    .perm-grid{grid-template-columns:1fr}
    .perm-grid label{min-height:48px;align-items:center}
    .perm-grid input{width:24px;height:24px;flex:none}
    .feature{gap:12px;padding:15px 16px;align-items:flex-start}
    .state{display:none}
    .switch{width:72px;height:48px;min-height:48px}
    .switch::after{width:38px;height:38px;top:4px;left:4px}
    .switch[aria-checked="true"]::after{left:28px}
    .tasks li{flex-direction:column;align-items:stretch}
    .tasks li button{width:100%}
    .loginWrap{margin-top:4vh;padding:16px 12px 40px}
    .loginWrap .panel{padding:22px 18px}
    .loginWrap button.primary{min-height:56px}
    .item-card,.vol-card{padding:15px 16px}
    .formgrid{grid-template-columns:1fr}
    .btnlink{width:100%;min-height:56px;text-align:center}
    .item-card .row>button,.vol-card .row>button{flex:1 1 42%}
    .media-thumb{max-width:100%}
  }
  @media (max-width:720px){
    .scroll{overflow:visible;border:none;box-shadow:none;background:transparent}
    table{min-width:0;background:transparent}
    thead{display:none}
    table,tbody,tr,td{display:block;width:100%}
    tr{background:var(--surface);border:1px solid var(--border);border-radius:14px;
      padding:12px 16px;margin-bottom:12px;box-shadow:var(--shadow)}
    td{border:none;padding:6px 0;white-space:normal;overflow-wrap:anywhere}
    td::before{content:attr(data-label);display:block;color:var(--muted);font-weight:700;
      font-size:.74rem;text-transform:uppercase;letter-spacing:.05em;margin-bottom:1px}
    td:not([data-label])::before,td[data-label=""]::before{content:none}
    td.action::before{content:none}
    td.action button{width:100%;min-height:52px}
  }
  /* Etapy 2-3 (15. 12. 2026): archivovaný projekt, pozvánky,
     přehled rolí a společný detailní vzor. Detail se na mobilu
     ovládá bez horizontálního posunu: vše se láme a tlačítka
     akcí jdou přes celou šířku. */
  .projectcard.archived{opacity:.78;border-style:dashed}
  .badge.archived,.badge.prepared{background:var(--warn-soft);color:var(--warn);border:1px solid var(--warn)}
  .projectcard .pdesc{color:var(--text2);overflow-wrap:anywhere}
  .detailcrumbs{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;color:var(--muted);font-weight:600}
  .detailcrumbs .here{color:var(--text);font-weight:750}
  .detailactions{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}
  .detailfields{margin:12px 0}
  .detailfields dd{overflow-wrap:anywhere}
  .history{list-style:none;margin:0;padding:0;display:grid;gap:8px}
  .history li{background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:12px 16px;overflow-wrap:anywhere}
  .history .when{color:var(--muted);font-size:.86rem;font-weight:600}
  .thread{display:grid;gap:10px;margin:12px 0}
  .thread .msg{margin:0}
  .thread .msg.reply{border-left:4px solid var(--accent)}
  .thread .msg.note{border-left:4px solid var(--warn)}
  .memberlist{list-style:none;margin:0;padding:0;display:grid;gap:8px}
  .memberlist li{background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:12px 16px;overflow-wrap:anywhere}
  .rolesgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin:12px 0}
  .rolecard{background:var(--surface2);border:1px solid var(--border);border-radius:14px;padding:16px 18px}
  .rolecard h4{margin:0 0 6px;font-size:.98rem}
  .rolecard p{margin:0;color:var(--muted)}
  .invitelink{display:grid;gap:10px;margin:12px 0}
  .invitelink input{width:100%;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.86rem}
  .perm-grid input[type=checkbox]{width:24px;height:24px;flex:none}
  @media (max-width:900px){
    .detailactions>button{flex:1 1 100%}
    .rolesgrid{grid-template-columns:1fr}
    .detailcrumbs button{flex:0 1 auto;min-height:48px;padding:10px 14px}
  }
  @media (max-width:380px){
    .cards{grid-template-columns:1fr}
    .sidebar .catnav{grid-template-columns:1fr}
    .subnav{grid-template-columns:1fr}
    .subnav.surfacenav{grid-template-columns:repeat(3,1fr)}
  }
  /* Etapy 4-5 (15. 12. 2026): přehled podpory a potvrzovací
     dialog citlivé funkce s dopady. Mobil především: karty
     podpory jsou velké dotykové cíle, dialog se vejde na
     šířku i výšku telefonu a tlačítka jdou přes celou šířku. */
  .supportcards{margin:12px 0 4px}
  .supportcard{text-align:left;display:block;width:100%;height:100%;padding:16px 18px}
  .supportcard b{display:block;font-size:1.7rem;line-height:1.15;color:var(--text);font-weight:780;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
  .supportcard span{color:var(--muted);font-weight:560;font-size:.88rem}
  .supportcard.attention{border-color:var(--warn);background:var(--warn-soft)}
  .feature-dialog{border:1px solid var(--border);border-radius:16px;background:var(--surface);color:var(--text);
    width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 32px);overflow:auto;padding:22px;box-shadow:var(--shadow-lg)}
  .feature-dialog::backdrop{background:rgba(16,24,40,.55)}
  .feature-dialog h2{margin:0 0 8px;font-size:1.15rem}
  .feature-dialog .impacts{margin:10px 0;padding-left:20px;color:var(--text2)}
  .feature-dialog .impacts li{margin:7px 0;overflow-wrap:anywhere}
  .feature-dialog .dialogactions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
  .feature-dialog .dialogactions>button{flex:1 1 180px;min-height:52px}
  /* Etapy 6-7 (15. 12. 2026): provoz/stav služeb a přehled
     webu. Mobil především, světlý výchozí vzhled, velké
     dotykové cíle, žádné horizontální přetečení. */
  .svcgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin:12px 0}
  .svc{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:16px 18px;box-shadow:var(--shadow);overflow-wrap:anywhere}
  .svc.down{border-color:var(--danger);background:var(--danger-soft)}
  .svc.unknown{border-color:var(--warn);background:var(--warn-soft)}
  .svc-head{display:flex;align-items:center;gap:10px}
  .svc-head b{flex:1;min-width:0}
  .dot{width:14px;height:14px;border-radius:50%;background:var(--muted);flex:none}
  .dot.ok{background:var(--accent)}
  .dot.down{background:var(--danger)}
  .dot.unknown{background:var(--warn)}
  .svcstate{font-weight:800;white-space:nowrap}
  .svcstate.ok{color:var(--accent2)}
  .svcstate.down{color:var(--danger)}
  .svcstate.unknown{color:var(--warn)}
  .svc .meta{color:var(--muted);margin-top:8px}
  .svc .row{margin-top:12px}
  .opsummary{display:flex;align-items:center;gap:12px;background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:14px 16px;font-weight:700;margin:12px 0}
  .webpage .row,.seorow .row{margin-top:10px}
  .webpage .url{color:var(--muted);overflow-wrap:anywhere;font-size:.9rem}
  .seovalue{overflow-wrap:anywhere;background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:10px 12px;margin-top:8px;white-space:pre-wrap}
  .badge.legal{background:var(--warn-soft);color:var(--warn);border:1px solid var(--warn)}
  .badge.above{background:var(--danger-soft);color:var(--danger);border:1px solid var(--danger)}
  @media (max-width:900px){
    .svcgrid{grid-template-columns:1fr}
    .svc .row>button,.svc .row>.btnlink,.webpage .row>button,.webpage .row>.btnlink,.seorow .row>button,.seorow .row>.btnlink{flex:1 1 42%}
  }
  @media (max-width:900px){
    .feature-dialog{padding:18px 16px}
    .feature{flex-wrap:wrap}
    .feature .grow{flex:1 1 100%}
    .feature-dialog .dialogactions>button{flex:1 1 100%}
    .supportcard{min-height:76px}
  }
  /* CMS vzhled (Jiří 16. 12. 2026 22:46): klasická administrace
     typu WordPress/Joomla — horní admin lišta, levé hlavní menu,
     nástěnka a list tables; dvoustupňovost jako multisite
     (síťová administrace -> administrace jednoho projektu).
     Mobil: hamburger + spodní navigace, velké dotykové cíle. */
  .sidebar{background:linear-gradient(180deg,#23282d,#1d2327);border-radius:6px}
  .catnav button,.surfacelink{border-radius:4px}
  .catnav button[aria-current="page"]{box-shadow:inset 4px 0 0 var(--accent)}
  .panel{border-radius:6px}
  .adminbar{position:sticky;top:0;z-index:45;background:#1d2327;color:#f0f0f1;
    border-color:#1d2327;padding:12px 16px;margin-top:0}
  .adminbar .breadcrumb{margin-top:10px;color:#c3c4c7}
  .adminbar .breadcrumb .here{color:#fff}
  .adminbar .breadcrumb button{background:transparent;border-color:rgba(255,255,255,.35);color:#f0f0f1;box-shadow:none}
  .adminbar label{color:#f0f0f1}
  .adminbar .muted{color:#c3c4c7}
  .adminbar .accountbar>button,.adminbar .accountwrap>button{background:#2c3338;border-color:rgba(255,255,255,.25);color:#f0f0f1;box-shadow:none}
  .adminbar .accountmenu{color:var(--text)}
  .adminbar .projectbar{margin-top:10px}
  .admincontext{font-weight:750;color:#fff;margin-right:auto}
  .adminbar #msg.ok{color:#7ee2b8}
  .adminbar #msg.err{color:#ffb4a8}
  @media (max-width:900px){
    .adminbar{position:static;padding:12px}
    .adminbar #globalSearchHint{display:none}
  }

  /* Mobilní UI/UX vylepšení (Jiří 16. 12. 2026 22:51): štíhlá
     lišta, obsah hned nahoře, kompaktní karty, chipy, paleta,
     nápověda. Principy z mobilních administrací: spodní navigace
     max. 5 v zóně palce, cíle min. 48px, tabulky jako karty,
     progresivní odhalování, filtry jako chipy. */
  .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  .iconbtn{display:inline-flex;align-items:center;justify-content:center;min-width:48px;min-height:48px;padding:8px 10px;gap:6px}
  .chiprow{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
  .chip{min-height:48px;padding:10px 16px;border-radius:999px;font-weight:650}
  .chip[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
  .badge.active{background:var(--accent-soft);color:var(--accent2);border:1px solid var(--accent)}
  .badge.connected{background:var(--accent-soft);color:var(--accent2);border:1px solid var(--accent)}
  .badge.disconnected{background:var(--surface3);color:var(--muted);border:1px solid var(--border-strong)}
  .projectcard{padding:16px;gap:6px;border-radius:14px}
  .phead{display:flex;align-items:flex-start;gap:8px}
  .phead h3{flex:1;min-width:0}
  .favbtn{flex:none;min-width:48px;min-height:48px;padding:8px;font-size:1.25rem;line-height:1;border-radius:12px}
  .favbtn[aria-pressed="true"]{color:var(--warn);border-color:var(--warn);background:var(--warn-soft)}
  .projectcard .pdesc{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--muted);font-size:.92rem}
  .projectcard .pstats{font-size:.9rem;color:var(--text2);font-variant-numeric:tabular-nums}
  .projectcard .row{flex-wrap:nowrap}
  .projectcard .row .primary{flex:1}
  .projectcard .row button:not(.primary){flex:none}
  .attentionbox{border:1px solid var(--warn);background:var(--warn-soft);border-radius:14px;padding:14px 16px;margin:14px 0}
  .attentionbox h3{margin:0 0 8px;color:var(--warn)}
  .quickactions{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}
  .quickactions button,.quickactions a{min-height:56px;display:flex;align-items:center;justify-content:center;text-align:center;
    padding:12px;border:1px solid var(--border-strong);border-radius:12px;background:var(--surface);
    color:var(--text2);font-weight:650;text-decoration:none;box-shadow:var(--shadow)}
  .quickactions button:hover,.quickactions a:hover{border-color:var(--accent);color:var(--accent2);background:var(--accent-soft)}
  details.help{border:1px solid var(--border);border-radius:12px;background:var(--surface2);padding:6px 14px;margin:12px 0}
  details.help summary{min-height:48px;display:flex;align-items:center;font-weight:700;color:var(--text2)}
  details.help .helpbody{padding:0 0 12px;color:var(--text2)}
  .scopechips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
  .scopechip{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:10px 14px;
    border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);cursor:pointer;font-weight:600}
  .scopechip input{width:22px;height:22px;flex:none;margin:0}
  .scopechip:has(input:checked){background:var(--accent-soft);border-color:var(--accent);color:var(--accent2)}
  .scopechip.sensitive:has(input:checked){background:var(--warn-soft);border-color:var(--warn);color:var(--warn)}
  .formactions{position:sticky;bottom:12px;z-index:20;background:var(--surface);
    border:1px solid var(--border);border-radius:14px;padding:10px;box-shadow:var(--shadow-lg);margin-top:14px}
  .formactions .primary{flex:1;min-height:56px}
  .helpgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin:14px 0}
  .helpcard{text-align:left;display:block;width:100%;height:100%;padding:16px;border-radius:14px}
  .helpcard b{display:block;font-size:1rem;color:var(--text);margin-bottom:4px}
  .helpcard span{color:var(--muted);font-weight:500;font-size:.9rem}
  .helptopic{max-width:760px}
  .helptopic h3{margin-top:20px}
  .helptopic li{margin:8px 0;overflow-wrap:anywhere;line-height:1.55;font-size:1rem}
  .helpcard{min-height:72px;line-height:1.4}
  .helpgroup{margin:20px 0 4px;font-size:1rem}
  .helprelated{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 4px;align-items:center}
  .helprecent{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;align-items:center}
  #helpSearch{min-height:52px;font-size:16px;width:100%}
  #helpBox .toolbar .field{flex:1 1 320px;max-width:640px}
  /* Na mobilu je toolbar sloupec; flex-basis by pole natáhla do výšky. */
  @media (max-width:900px){#helpBox .toolbar .field{flex:none;max-width:none}}
  .helpcount{margin:8px 0 0}
  .palette .searchresults button.active{border-color:var(--accent);background:var(--accent-soft)}
  .offlinebar{margin:10px 2px 0;padding:10px 12px;border-radius:10px;
    background:var(--warn-soft);color:var(--warn);font-weight:650;line-height:1.45}
  .helptopic code{background:var(--surface3);padding:1px 6px;border-radius:6px;overflow-wrap:anywhere}
  .palette{border:1px solid var(--border);border-radius:16px;background:var(--surface);color:var(--text);
    width:min(640px,calc(100vw - 24px));max-height:calc(100dvh - 32px);overflow:auto;padding:16px;box-shadow:var(--shadow-lg)}
  .palette::backdrop{background:rgba(16,24,40,.55)}
  .palette input{width:100%;min-height:56px;font-size:16px}
  .palette .searchresults button{min-height:56px}
  .prefrow{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0}
  .prefrow .field{margin:0;flex:1 1 200px}
  body[data-density="compact"] .panel{padding:14px}
  body[data-density="compact"] .projectcard{padding:12px}
  body[data-density="compact"] .item-card,body[data-density="compact"] .vol-card{padding:12px 14px}
  @media (max-width:900px){
    .shell{padding-bottom:calc(76px + env(safe-area-inset-bottom))}
    .sidebar{padding:calc(8px + env(safe-area-inset-top)) 12px 8px}
    .sidebar .brand{gap:10px}
    .sidebar .logo{width:36px;height:36px;border-radius:10px;font-size:17px}
    .sidebar h1{font-size:.98rem}
    .sidebar .brand .sub{display:none}
    .menubtn{min-width:48px;min-height:48px}
    .main{padding:10px 16px 8px}
    .adminbar{padding:10px 12px;border-radius:14px;margin-bottom:12px}
    .adminbar .accountbar{flex-wrap:nowrap;gap:8px}
    .admincontext{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:1rem}
    .adminbar .btnlabel{display:none}
    .adminbar #accountEmail{display:none}
    .adminbar #refresh{display:none}
    .adminbar .admincontext{flex:1 1 auto;min-width:0}
    .palette .row>button{flex:0 0 48px}
    .adminbar .accountbar>button,.adminbar .accountwrap>button{min-width:48px;min-height:48px;padding:8px 10px}
    .adminbar #accountBtn{max-width:132px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .adminbar .breadcrumb{flex-wrap:nowrap;overflow:hidden;white-space:nowrap;margin-top:8px;gap:6px;font-size:.9rem}
    .adminbar .breadcrumb button{min-height:48px;padding:8px 12px;flex:none}
    .adminbar .breadcrumb span{overflow:hidden;text-overflow:ellipsis}
    .adminbar .projectbar{display:none;margin-top:8px}
    .adminbar.search-open .projectbar{display:block}
    .adminbar .searchlabel{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
    .adminbar #msg{margin:6px 2px 0}
    .adminbar #msg:empty{display:none}
    .panel{padding:16px;border-radius:14px;margin-top:12px;scroll-margin-top:76px}
    .panel>h2{font-size:1.12rem;padding-bottom:10px;margin-bottom:12px}
    h3{margin:20px 0 8px}
    .bottomnav{padding:4px 4px calc(4px + env(safe-area-inset-bottom))}
    .bottomnav button{min-height:56px;font-size:.72rem;padding:6px 1px}
    .bottomnav button .ico{font-size:1.15rem}
    .quickactions{grid-template-columns:1fr 1fr}
    .quicklinks a{flex:1 1 42%;min-height:52px}
    .cards{grid-template-columns:1fr 1fr}
    .formactions{bottom:calc(72px + env(safe-area-inset-bottom))}
    .toolbar{gap:10px}
    .helpgrid{grid-template-columns:1fr}
    .palette{width:calc(100vw - 20px);padding:14px}
  }
  @media (max-width:380px){
    .cards{grid-template-columns:1fr 1fr;gap:8px}
    .card{padding:12px}
    .card b{font-size:1.3rem}
    .main{padding:10px 12px 8px}
  }

  /* Noční QA 17. 12. 2026 00:30: vady ze screenshotů všech
     sekcí (mobil 390px + desktop). Jen rozložení, žádná změna
     funkcí, RBAC ani přepínačů. */
  body{overflow-x:clip}
  select.sr-only,input.sr-only{width:1px!important;min-width:0;max-width:1px;
    min-height:0;padding:0;border:0}
  input[type=checkbox],input[type=radio]{width:24px;height:24px;min-height:0;flex:none}
  .scopechip input{width:22px;height:22px;min-height:0}
  .switch{width:64px;height:44px;min-height:44px}
  .switch::after{width:32px;height:32px;top:5px;left:5px}
  .switch[aria-checked="true"]::after{left:28px}
  .projectcard .row{align-items:stretch}
  .projectcard .row>button{flex:1 1 0;min-height:52px;display:inline-flex;
    align-items:center;justify-content:center;text-align:center}
  .item-card .row{align-items:stretch}
  .item-card .row>button{flex:1 1 140px;min-height:48px;display:inline-flex;
    align-items:center;justify-content:center;text-align:center}
  .tasks li{flex-direction:column;align-items:stretch}
  .tasks li>.row{justify-content:space-between;align-items:center;flex-wrap:nowrap}
  .tasks li>.row>button{flex:1 1 auto;min-height:48px}
  .adminbar #searchToggle>span:first-child{font-size:1.55rem;line-height:.8}
  .tasks .count{background:var(--warn-soft);border:1px solid var(--warn);
    border-radius:999px;min-width:40px;text-align:center;padding:4px 10px}
  .limitrow{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));
    gap:12px;align-items:end}
  .limitfield{display:flex;flex-direction:column;gap:6px}
  .limitfield input{width:100%}
  .limitrow>button{min-height:52px}
  .servicestatus .btnlink{overflow-wrap:anywhere}
  .adminbar .accountwrap>button{display:inline-flex;align-items:center;gap:6px}
  @media (max-width:900px){
    .sidebar{padding:calc(6px + env(safe-area-inset-top)) 12px 6px}
    .sidebar .brand{padding:0 4px 6px;margin-bottom:0;border-bottom:0}
    .sidebar .logo{width:32px;height:32px;border-radius:9px;font-size:15px}
    /* Kontext je v drobečkách; v liště zabíral místo a ořezával se. */
    .adminbar .admincontext{display:none}
    .adminbar .accountbar{gap:8px}
    .adminbar .accountwrap{flex:1 1 0;display:flex}
    .adminbar .accountbar>button,.adminbar .accountwrap>button{
      flex:1 1 0;min-width:0;min-height:56px;padding:6px 4px;position:relative;
      display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
    .adminbar .accountbar>button>span:first-child,
    .adminbar .accountwrap>button>span:first-child{font-size:1.2rem;line-height:1}
    .adminbar .btnlabel{display:block;font-size:.68rem;font-weight:650;line-height:1.1}
    .adminbar .accountcaret{display:none}
    .adminbar .notifbadge{position:absolute;top:4px;right:6px;min-width:22px;height:22px}
    .adminbar .breadcrumb{margin-top:8px}
    .adminbar #breadcrumbProject,.adminbar #breadcrumbSep{display:none!important}
    .adminbar .breadcrumb button{min-height:48px;padding:6px 14px}
    .adminbar .breadcrumb .here{flex:1;min-width:0}
    .adminbar #msg{font-size:.88rem;margin-top:6px}
    .adminbar #msg.ok{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    /* Sticky CTA překrývalo pole formuláře (API klíče). */
    .formactions{position:static}
    .switch{width:72px;height:48px;min-height:48px}
    .switch::after{width:38px;height:38px;top:4px;left:4px}
    .switch[aria-checked="true"]::after{left:28px}
  }
`;

// Vzhled: výchozí světlý, tmavý volitelný (Jiří 15. 12. 2026 19:09).
// Volba se pamatuje v prohlížeči; bez volby vždy světlý.
export const THEME_HEAD_SCRIPT = `<script>(function(){try{var t=localStorage.getItem("synthesis-control-theme");var dark=false;if(t==="dark")dark=true;else if(t==="system"&&window.matchMedia)dark=window.matchMedia("(prefers-color-scheme: dark)").matches;if(dark)document.documentElement.setAttribute("data-theme","dark");var d=localStorage.getItem("synthesis-control-density");if(d==="compact")document.addEventListener("DOMContentLoaded",function(){document.body.setAttribute("data-density","compact");});}catch(e){}})();</script>`;
export const THEME_TOGGLE_SCRIPT = `<script>(function(){
function label(){var d=document.documentElement.getAttribute("data-theme")==="dark";document.querySelectorAll(".themebtn").forEach(function(b){b.textContent=d?"Světlý vzhled":"Tmavý vzhled";b.setAttribute("aria-pressed",d?"true":"false");});}
document.querySelectorAll(".themebtn").forEach(function(b){b.addEventListener("click",function(){var d=document.documentElement.getAttribute("data-theme")==="dark";if(d){document.documentElement.removeAttribute("data-theme");try{localStorage.setItem("synthesis-control-theme","light");}catch(e){}}else{document.documentElement.setAttribute("data-theme","dark");try{localStorage.setItem("synthesis-control-theme","dark");}catch(e){}}label();});});
label();
})();</script>`;

export const LOGIN_HTML = `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${THEME_HEAD_SCRIPT}
<title>Synthesis Control — přihlášení</title>
<style>${ADMIN_CSS}</style>
</head>
<body>
<div class="loginWrap">
<header>
  <div class="logo" aria-hidden="true">S</div>
  <div>
    <h1>Synthesis Control</h1>
    <div class="muted">Administrace licencí a přepínačů funkcí</div>
  </div>
</header>
<section class="panel" aria-label="Přihlášení">
  <h2>Přihlášení</h2>
  <form id="loginForm" method="post" action="v1/admin/login">
    <div class="field">
      <label for="email">E-mail</label>
      <input id="email" name="email" type="email" autocomplete="username" required>
    </div>
    <div class="field">
      <label for="password">Heslo</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required>
    </div>
    <button type="submit" class="primary" id="loginBtn">Přihlásit se</button>
  </form>
  <p id="msg" role="status"></p>
  <p class="muted" style="margin:12px 0 0">Účet vzniká jen pozvánkou správce Controlu (nebo nouzově na serveru). Veřejná registrace není.</p>
<p style="margin:14px 0 0"><button type="button" class="themebtn" aria-pressed="false">Tmavý vzhled</button></p>
<p style="margin:14px 0 0">Administrace dobrovolníka: <a href="volunteer">Aplikace</a> · <a href="web-admin">Web</a></p>
</section>
<section class="panel" id="invitePanel" aria-label="Přijetí pozvánky" hidden>
  <h2>Pozvánka do Synthesis Controlu</h2>
  <p id="inviteInfo" role="status" style="font-weight:600">Ověřuji pozvánku…</p>
  <p class="muted">Heslo si nastavujete sami, nikdo jiný ho nezná. Po přijetí se přihlásíte e-mailem a tímto heslem. Pozvánka je jednorázová.</p>
  <form id="inviteForm" method="post" action="v1/admin/invites/accept">
    <div class="field">
      <label for="invitePassword">Nové heslo (aspoň 12 znaků)</label>
      <input id="invitePassword" type="password" autocomplete="new-password" minlength="12" required>
    </div>
    <div class="field">
      <label for="invitePassword2">Nové heslo znovu</label>
      <input id="invitePassword2" type="password" autocomplete="new-password" minlength="12" required>
    </div>
    <button type="submit" class="primary" id="inviteBtn">Přijmout pozvánku a vytvořit účet</button>
  </form>
  <p id="inviteMsg" role="status"></p>
</section>
</div>
<script>
"use strict";
var base = location.pathname.replace(/\\/admin\\/?$/, "/");
var msg = document.getElementById("msg");
document.getElementById("loginForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var btn = document.getElementById("loginBtn");
  btn.disabled = true;
  msg.textContent = "Přihlašuji…"; msg.className = "";
  fetch(base + "v1/admin/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify({
      email: document.getElementById("email").value,
      password: document.getElementById("password").value
    })
  }).then(function (r) {
    return r.json().catch(function () { return { ok: false }; }).then(function (data) {
      if (r.ok && data.ok) {
        document.getElementById("password").value = "";
        location.assign(base + "admin");
        return;
      }
      btn.disabled = false;
      msg.className = "err";
      msg.textContent = r.status === 429
        ? "Příliš mnoho pokusů o přihlášení. Zkuste to prosím později."
        : "Přihlášení se nezdařilo. Zkontrolujte e-mail a heslo.";
    });
  }).catch(function () {
    btn.disabled = false;
    msg.className = "err";
    msg.textContent = "Přihlášení se nezdařilo. Zkontrolujte připojení a zkuste to znovu.";
  });
});
// Přijetí pozvánky (etapa 2): token je ve fragmentu odkazu
// (#pozvanka=…), takže se neposílá serveru ani do logů proxy;
// posílá se až v těle POST na ověření/přijetí a po přijetí se
// fragment z adresy smaže.
(function () {
  var match = /#pozvanka=([A-Za-z0-9_-]+)/.exec(location.hash || "");
  if (!match) return;
  var token = match[1];
  var panel = document.getElementById("invitePanel");
  var info = document.getElementById("inviteInfo");
  var imsg = document.getElementById("inviteMsg");
  panel.hidden = false;
  panel.scrollIntoView();
  function post(path, body) {
    return fetch(base + path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "same-origin", cache: "no-store",
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false }; })
        .then(function (data) { return { status: r.status, data: data }; });
    });
  }
  post("v1/admin/invites/validate", { token: token }).then(function (res) {
    if (!res.data.ok) {
      info.textContent = (res.data && res.data.message) ||
        "Pozvánka není platná. Požádejte správce o novou.";
      info.className = "err";
      document.getElementById("inviteBtn").disabled = true;
      return;
    }
    var scopeText = res.data.projectScope === "all"
      ? "neomezený administrátor (všechny projekty)"
      : (res.data.projects && res.data.projects.length
          ? "omezený administrátor, projekty: " +
            res.data.projects.map(function (p) { return p.name; }).join(", ")
          : "omezený administrátor, zatím bez přiděleného projektu");
    info.textContent = "Pozvánka pro " + res.data.email + ": " + scopeText +
      ". Platí do " + new Date(res.data.expiresAt).toLocaleString("cs-CZ") + ".";
    info.className = "ok";
    document.getElementById("email").value = res.data.email;
  }).catch(function () {
    info.textContent = "Pozvánku se nepodařilo ověřit. Zkontrolujte připojení.";
    info.className = "err";
  });
  document.getElementById("inviteForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var pw = document.getElementById("invitePassword");
    var pw2 = document.getElementById("invitePassword2");
    if (pw.value.length < 12) {
      imsg.textContent = "Heslo musí mít aspoň 12 znaků."; imsg.className = "err"; return;
    }
    if (pw.value !== pw2.value) {
      imsg.textContent = "Heslo a jeho potvrzení se neshodují."; imsg.className = "err"; return;
    }
    var btn = document.getElementById("inviteBtn");
    btn.disabled = true;
    imsg.textContent = "Vytvářím účet…"; imsg.className = "";
    post("v1/admin/invites/accept", {
      token: token, password: pw.value, confirmPassword: pw2.value
    }).then(function (res) {
      pw.value = ""; pw2.value = "";
      if (res.data.ok) {
        try { history.replaceState(null, "", location.pathname); } catch (e) {}
        panel.hidden = true;
        document.getElementById("email").value = res.data.email || "";
        msg.textContent = "Účet " + res.data.email +
          " je vytvořený. Přihlaste se svým novým heslem.";
        msg.className = "ok";
        document.getElementById("password").focus();
        window.scrollTo(0, 0);
        return;
      }
      btn.disabled = false;
      imsg.textContent = (res.data && res.data.message) ||
        "Pozvánku se nepodařilo přijmout.";
      imsg.className = "err";
    }).catch(function () {
      btn.disabled = false;
      imsg.textContent = "Pozvánku se nepodařilo přijmout. Zkontrolujte připojení.";
      imsg.className = "err";
    });
  });
})();
</script>
${THEME_TOGGLE_SCRIPT}
</body>
</html>
`;

export const ADMIN_HTML = `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${THEME_HEAD_SCRIPT}
<title>Synthesis Control — administrace</title>
<style>${ADMIN_CSS}</style>
</head>
<body>
<a class="skip" href="#obsah">Přeskočit na obsah</a>
<div class="shell">
<aside class="sidebar">
  <div class="brand">
    <div class="logo" aria-hidden="true">S</div>
    <div>
      <h1>Synthesis Control</h1>
      <div class="sub">CMS administrace projektů</div>
    </div>
    <button type="button" class="menubtn" id="menuBtn" aria-expanded="false" aria-controls="drawer" aria-label="Otevřít menu sekcí">☰</button>
  </div>
  <div class="drawer" id="drawer">
  <!-- Dvoustupňová navigace: hlavní stránka (výběr projektu +
       globální nastavení) a samostatné ovládání projektu. -->
  <nav class="catnav" aria-label="Hlavní menu administrace">
    <div class="navhead" data-nav="home">Síťová administrace</div>
    <button type="button" data-category="projekty" data-nav="home">Projekty (weby)</button>
    <div class="navhead" data-nav="home">Globální nastavení</div>
    <button type="button" data-category="bezpecnost" data-nav="home">Bezpečnost a audit</button>
    <button type="button" data-category="agenttokeny" data-nav="home">Agentní tokeny konektoru</button>
    <button type="button" data-category="provoz" data-nav="home">Provoz a stav služeb</button>
    <button type="button" data-category="nastaveni" data-nav="home">Nastavení systému</button>
    <button type="button" data-category="napoveda" data-nav="home">Nápověda</button>
    <button type="button" id="backToProjects" data-nav="project" hidden>← Síťová administrace</button>
    <div class="navhead" data-nav="project" hidden>Administrace projektu</div>
    <div class="navproject" id="navProjectName" data-nav="project" hidden></div>
    <div class="navprojectid" id="navProjectId" data-nav="project" hidden></div>
    <button type="button" data-category="prehled" data-nav="project" hidden>Nástěnka</button>
    <div class="navhead" data-nav="project" hidden>Obsah</div>
    <button type="button" data-category="obsah" data-nav="sam" hidden>Obsah a aplikace</button>
    <button type="button" data-category="web" data-nav="sam" hidden>Stránky a média webu</button>
    <button type="button" data-category="menu" data-nav="project" hidden>Menu webu</button>
    <button type="button" data-category="presmerovani" data-nav="project" hidden>Přesměrování</button>
    <div class="navhead" data-nav="project" hidden>Správa</div>
    <button type="button" data-category="prepinace" data-nav="project" hidden>Funkce a přepínače</button>
    <button type="button" data-category="licence" data-nav="project" hidden>Licence a instalace</button>
    <button type="button" data-category="apiklice" data-nav="project" hidden>Synthesis API klíče</button>
    <button type="button" data-category="uzivatele" data-nav="sam" hidden>Uživatelé a role</button>
    <button type="button" data-category="dobrovolnici" data-nav="sam" hidden>Dobrovolníci</button>
    <button type="button" data-category="tickety" data-nav="sam" hidden>Podpora: tickety a podněty</button>
    <button type="button" data-category="statistiky" data-nav="sam" hidden>Statistiky</button>
    <div class="navhead" data-nav="project" hidden>Globální nastavení</div>
    <button type="button" data-category="bezpecnost" data-nav="project" hidden>Bezpečnost a audit</button>
    <button type="button" data-category="agenttokeny" data-nav="project" hidden>Agentní tokeny konektoru</button>
    <button type="button" data-category="provoz" data-nav="project" hidden>Provoz a stav služeb</button>
    <button type="button" data-category="nastaveni" data-nav="project" hidden>Nastavení systému</button>
    <button type="button" data-category="napoveda" data-nav="project" hidden>Nápověda</button>
  </nav>
  <nav class="catnav surfacenav" aria-label="Administrace projektu Bezpečně se Samem: aplikace a web" data-nav="sam" hidden>
    <a class="surfacelink" href="admin" aria-current="page">Synthesis Control</a>
    <a class="surfacelink" href="volunteer">Aplikace</a>
    <a class="surfacelink" href="web-admin">Web</a>
  </nav>
  <p class="muted sidenote" style="margin:14px 6px 0;font-size:.88rem">Jeden systém administrace: Control, aplikace i web se společnými účty, rolemi a auditem. Dobrovolník vidí jen svou práci podle oprávnění; plocha aplikace/webu má vlastní přihlášení dobrovolníka a administrace Controlu je jen pro administrátora.</p>
  <p style="margin:14px 6px 0"><button type="button" class="themebtn" aria-pressed="false">Tmavý vzhled</button></p>
  </div>
</aside>
<main class="main" id="obsah" tabindex="-1">
<section class="panel adminbar" aria-label="Horní admin lišta: účet, projekt a hledání">
  <div class="row accountbar">
    <span class="admincontext" id="adminContext">Síťová administrace</span>
    <div class="accountwrap">
      <button type="button" id="accountBtn" aria-haspopup="menu" aria-expanded="false" aria-controls="accountMenu" aria-label="Nabídka účtu"><span aria-hidden="true">◎</span><span class="btnlabel">Účet</span><b id="accountEmail">…</b><span class="accountcaret" aria-hidden="true">▾</span></button>
      <div class="accountmenu" id="accountMenu" role="menu" aria-label="Nabídka účtu" hidden>
        <button type="button" role="menuitem" data-account-action="obnovit">Obnovit potvrzený stav</button>
        <button type="button" role="menuitem" data-account-action="nastaveni">Nastavení systému (globální)</button>
        <button type="button" role="menuitem" data-account-action="heslo">Změna hesla a moje session</button>
        <button type="button" role="menuitem" data-account-action="provoz">Provoz a stav služeb (globální)</button>
        <button type="button" role="menuitem" data-account-action="bezpecnost">Bezpečnost a audit (globální)</button>
        <button type="button" role="menuitem" id="logout">Odhlásit se</button>
      </div>
    </div>
    <button type="button" id="searchToggle" class="iconbtn" aria-expanded="false" aria-controls="globalSearchForm" aria-label="Hledat v administraci (příkazová paleta)"><span aria-hidden="true">⌕</span><span class="btnlabel">Hledat</span></button>
    <button type="button" id="helpBtn" class="iconbtn" aria-label="Otevřít nápovědu"><span aria-hidden="true">?</span><span class="btnlabel">Nápověda</span></button>
    <button type="button" id="notificationsBtn" class="iconbtn" aria-label="Otevřít centrum oznámení na hlavní stránce"><span aria-hidden="true">◉</span><span class="btnlabel">Oznámení</span><span class="notifbadge" id="notificationsCount" hidden>0</span></button>
    <button type="button" id="refresh" class="iconbtn" aria-label="Obnovit potvrzený stav"><span aria-hidden="true">↻</span><span class="btnlabel">Obnovit</span></button>
  </div>
  <nav class="breadcrumb" id="breadcrumb" aria-label="Drobečková navigace">
    <button type="button" id="breadcrumbHome">Projekty</button>
    <span aria-hidden="true" id="breadcrumbSep" hidden>›</span>
    <span id="breadcrumbProject" hidden></span>
    <span aria-hidden="true" id="breadcrumbSep2" hidden>›</span>
    <span class="here" id="breadcrumbSection" hidden></span>
  </nav>
  <div class="projectbar">
    <form class="globalsearch" id="globalSearchForm" role="search">
      <div class="field">
        <label class="searchlabel" for="globalSearch">Hledat v administraci (klávesa / nebo Ctrl/Cmd+K)</label>
        <input id="globalSearch" type="search" autocomplete="off"
          placeholder="Hledat projekt, sekci, akci, nápovědu…"
          aria-describedby="globalSearchHint">
      </div>
      <p class="muted" id="globalSearchHint" style="margin:4px 0 0;font-size:.88rem">Enter otevře první výsledek. Hledají se sekce a akce administrace, ne osobní údaje.</p>
      <ul class="searchresults" id="globalSearchResults" aria-live="polite"></ul>
    </form>
  </div>
  <p class="offlinebar" id="connectionState" role="status" hidden>Bez připojení k internetu — zobrazený stav nemusí být aktuální a změny se nemusí uložit. Po návratu připojení použijte Obnovit.</p>
  <p id="msg" role="status"></p>
</section>

<section class="panel" id="projectsHome" data-section="projekty" data-ready="1" hidden>
  <h2>Vyberte projekt</h2>
  <p class="muted">Synthesis Control je jednotná administrace všech projektů Synthesis. Každý projekt se ovládá samostatně. Společné věci jsou v globálním nastavení. <button type="button" class="chip" data-help-topic="zaciname">? Jak to funguje</button> <button type="button" class="chip" data-help-topic="projekty-stavy">? Stavy projektů</button></p>
  <p id="projectsState" role="status" style="font-weight:600">Načítám projekty…</p>
  <div class="toolbar" aria-label="Hledání a filtr projektů">
    <div class="field"><label for="projectSearch">Hledat projekt</label>
    <input id="projectSearch" type="search" placeholder="Název, ID nebo popis…"></div>
    <div class="field"><label for="projectStatusFilter">Stav projektu</label>
    <select id="projectStatusFilter" class="sr-only" aria-hidden="true" tabindex="-1"><option value="">Všechny stavy</option><option value="active">Aktivní</option><option value="prepared">Připravené — neaktivní</option><option value="archived">Archivované</option><option value="favorite">Oblíbené</option><option value="recent">Nedávno otevřené</option></select>
    <div class="chiprow" id="projectStatusChips" role="group" aria-label="Filtr stavu projektů">
      <button type="button" class="chip" data-status-chip="" aria-pressed="true">Všechny</button>
      <button type="button" class="chip" data-status-chip="favorite" aria-pressed="false">★ Oblíbené</button>
      <button type="button" class="chip" data-status-chip="recent" aria-pressed="false">Nedávné</button>
      <button type="button" class="chip" data-status-chip="active" aria-pressed="false">Aktivní</button>
      <button type="button" class="chip" data-status-chip="prepared" aria-pressed="false">Připravené</button>
      <button type="button" class="chip" data-status-chip="archived" aria-pressed="false">Archivované</button>
    </div></div>
  </div>
  <div class="projectgrid" id="projectCards"></div>
  <h3>Nový projekt</h3>
  <p class="muted">Založí projekt (produkt) v Controlu: hned má licence instalací, přepínače, menu, přesměrování a audit. Zakládá jen neomezený administrátor. Přepínače funkcí jdou zadat jen při založení, proto je vyplňte rovnou (jeden na řádek: klíč | název, případně | citlivá).</p>
  <form id="newProjectForm" class="subform">
    <div class="formgrid">
      <div class="field">
        <label for="newProjectId">ID projektu (VELKÁ_PÍSMENA)</label>
        <input id="newProjectId" type="text" autocomplete="off" maxlength="64" placeholder="NAPR_NOVY_PROJEKT">
      </div>
      <div class="field">
        <label for="newProjectName">Název projektu</label>
        <input id="newProjectName" type="text" autocomplete="off" maxlength="120" placeholder="Nový projekt">
      </div>
      <div class="field">
        <label for="newProjectEntitlements">Entitlements (oddělené čárkou, nepovinné)</label>
        <input id="newProjectEntitlements" type="text" autocomplete="off" placeholder="projekt.core">
      </div>
    </div>
    <div class="field" style="margin-top:12px">
      <label for="newProjectDescription">Popis projektu (nepovinný, nejvýš 500 znaků)</label>
      <textarea id="newProjectDescription" rows="2" maxlength="500" placeholder="K čemu projekt slouží, pro koho je…"></textarea>
    </div>
    <div class="field" style="margin-top:12px">
      <label for="newProjectFeatures">Přepínače funkcí (jeden na řádek: klíč | název | citlivá)</label>
      <textarea id="newProjectFeatures" rows="3" placeholder="sync | Synchronizace&#10;freeCall | Volný hovor | citlivá"></textarea>
    </div>
    <div class="row formactions"><button type="submit" class="primary" id="newProjectBtn">Založit projekt</button></div>
  </form>
  <p id="newProjectState" role="status" style="font-weight:600"></p>
  <h3 id="homeAttentionTitle">Vyžaduje pozornost</h3>
  <p class="muted">Čekající žádosti, tickety, podněty a citlivé funkce zapnuté nad výchozí stav napříč projekty, na které máte oprávnění. Ukazují se jen počty a názvy, žádná nová osobní data.</p>
  <p id="homeAttentionState" role="status" style="font-weight:600">Načítám čekající položky…</p>
  <ul class="tasks" id="homeAttention"></ul>
  <h3 id="notificationsTitle">Centrum oznámení</h3>
  <p class="muted">Oznámení jsou seznam položek vyžadujících pozornost; počet v hlavičce je jejich součet. Nic se neposílá e-mailem ani se neukládá zvlášť.</p>
  <ul class="tasks" id="notificationList"></ul>
  <h3>Nedávná aktivita</h3>
  <p class="muted">Poslední záznamy auditu Controlu bez aktérů, cílů a obsahu zpráv. Celý audit je v globální sekci Bezpečnost a audit.</p>
  <ul class="activity" id="recentActivity"></ul>
  <h3>Globální nastavení pro všechny projekty</h3>
  <div class="globalgrid">
    <div class="globalcard">
      <h3>Bezpečnost a audit</h3>
      <p>Audit všech projektů, citlivé přepínače a export do CSV.</p>
      <button type="button" data-goto-global="bezpecnost">Otevřít bezpečnost a audit</button>
    </div>
    <div class="globalcard">
      <h3>Nastavení systému</h3>
      <p>Konfigurace, retence, admin účty, pozvánky, oprávnění k projektům a váš účet. Nový projekt se zakládá u výběru projektu výše.</p>
      <button type="button" data-goto-global="nastaveni">Otevřít nastavení systému</button>
    </div>
    <div class="globalcard">
      <h3>Provoz a stav služeb</h3>
      <p>Stav a verze všech služeb s časem kontroly, jednotný provozní přehled a lehká diagnostika. Stejné kontroly jako status.tatovacesta.cz.</p>
      <button type="button" data-goto-global="provoz">Otevřít provoz a stav služeb</button>
    </div>
  </div>
</section>

<section class="panel" id="overview" data-section="prehled" hidden>
  <h2 id="overviewTitle">Nástěnka projektu <button type="button" class="chip" data-help-topic="pozornost-oznameni">? Pozornost a rychlé akce</button></h2>
  <div class="attentionbox" id="overviewAttention" hidden>
    <h3>Vyžaduje pozornost</h3>
    <ul class="tasks" id="overviewAttentionList"></ul>
  </div>
  <h3>Rychlé akce</h3>
  <div class="quickactions" id="quickActions" aria-label="Rychlé akce projektu"></div>
  <h3>Rychlé odkazy</h3>
  <nav class="quicklinks" id="samQuicklinks" aria-label="Rychlé odkazy projektu Bezpečně se Samem">
    <a href="https://zachranar.tatovacesta.cz/" target="_blank" rel="noopener">Web Bezpečně se Samem</a>
    <a href="volunteer">Aplikace — pracovní plocha</a>
    <a href="#obsah">Obsah a aplikace</a>
    <a href="#menu">Menu webu</a>
    <a href="#presmerovani">Přesměrování</a>
    <a href="volunteer">Novinky a obsah</a>
    <a href="web-admin">Web — editor a Puck</a>
    <a href="admin" aria-current="page">Synthesis Control</a>
    <a href="#web">Přehled webu</a>
    <a href="#provoz">Provoz a stav služeb</a>
  </nav>
  <div id="projectSummary"></div>
  <div class="row" style="margin:10px 0">
    <button type="button" id="projectDetailBtn">Detail projektu a členství</button>
  </div>
  <h3>Počty projektu</h3>
  <div class="cards" id="cards"></div>
  <div id="samOverviewExtra">
  <h3>Zdraví služeb a verze</h3>
  <div class="health" id="healthCards"></div>
  <ul class="servicestatus" id="serviceStatus"></ul>
  <p id="overviewSamState" role="status" style="font-weight:600"></p>
  <div class="cards" id="samCards" style="margin-top:12px"></div>
  <h3>Čekající úkoly</h3>
  <ul class="tasks" id="pendingTasks"></ul>
  </div>
</section>

<section class="panel" id="detailBox" aria-label="Detail" hidden>
  <nav class="detailcrumbs" id="detailCrumbs" aria-label="Drobečková navigace detailu"></nav>
  <h2 id="detailTitle">Detail</h2>
  <p class="muted" id="detailSubtitle"></p>
  <div class="detailactions" id="detailActions"></div>
  <dl class="kv detailfields" id="detailFields"></dl>
  <div id="detailExtra"></div>
  <h3>Historie z auditu</h3>
  <p class="muted" id="detailHistoryState" role="status">Načítám historii…</p>
  <ul class="history" id="detailHistory"></ul>
</section>

<section class="panel" id="featuresBox" data-section="prepinace" hidden>
  <h2>Funkce projektu <button type="button" class="chip" data-help-topic="prepinace">? Přepínače</button></h2>
  <p class="muted" style="margin:4px 0 0">Rozsah přepínačů je <b>jen tento projekt</b> a všechny jeho instalace — ne globálně, ne jiný projekt a ne jednotlivá licence ani instalace. Aplikace si přepínače obnoví při startu, návratu do popředí a každých 15 minut. Zobrazený stav je potvrzený stav ze serveru; neuložená změna je označená. Citlivá funkce jde změnit jen po potvrzení v dialogu s dopady.</p>
  <p id="featuresSync" role="status" style="margin:6px 0 10px;font-weight:600"></p>
  <div id="features"></div>
  <h3>Audit změn přepínačů</h3>
  <ul class="audit" id="featureAudit"></ul>
</section>

<dialog class="feature-dialog" id="featureConfirmDialog" aria-labelledby="featureConfirmTitle" aria-describedby="featureConfirmText">
  <h2 id="featureConfirmTitle">Potvrdit změnu citlivé funkce</h2>
  <p id="featureConfirmText"></p>
  <h3>Dopady změny</h3>
  <ul class="impacts" id="featureConfirmImpacts"></ul>
  <label class="checkrow" for="featureConfirmAck">
    <input type="checkbox" id="featureConfirmAck">
    <span>Rozumím dopadům a chci změnu uložit.</span>
  </label>
  <div class="dialogactions">
    <button type="button" id="featureConfirmCancel">Zrušit, nic neměnit</button>
    <button type="button" id="featureConfirmOk" class="danger" disabled>Potvrdit změnu</button>
  </div>
</dialog>

<section class="panel" id="samLicensesBox" data-section="licence" data-project="sam" hidden>
  <h2>Licence podle typu užívání — Bezpečně se Samem <button type="button" class="chip" data-help-topic="licence">? Licence</button></h2>
  <p class="muted">Domácí licence je okamžitě dostupná při registraci (5 profilů zdarma). Škola, kroužek a jiná organizace až po schválení administrátorem; škola se registruje školním e-mailem na doméně školy a ověření e-mailu je povinné. Vše zdarma, žádný poplatek. Školní licence: více učitelů pod jednou školou (např. 10 učitelů × 30 žáků), limit na učitele/třídu.</p>
  <p id="samLicensesState" role="status" style="font-weight:600"></p>
  <h3>Limity profilů podle typu užívání</h3>
  <div id="profileLimitsBox"></div>
  <h3>Žádosti o licenci (škola / kroužek / organizace)</h3>
  <div class="toolbar">
    <div class="field"><label for="licenseSearch">Hledat v žádostech a organizacích</label>
    <input id="licenseSearch" type="search" data-filter-targets="licenseRequestsBox,profileLimitRequestsBox,organizationsBox" placeholder="Organizace, e-mail, doména…"></div>
  </div>
  <div id="licenseRequestsBox"></div>
  <h3>Žádosti o navýšení limitu profilů</h3>
  <div id="profileLimitRequestsBox"></div>
  <h3>Školy a organizace</h3>
  <div id="organizationsBox"></div>
</section>

<section class="panel" id="installationsBox" data-section="licence" hidden>
  <h2>Licenční klíče (instalace) <button type="button" class="chip" data-help-topic="licence">? Licence</button></h2>
  <p class="muted">Aktivní licenční klíče jsou pseudonymní instalace. Neobsahují jméno, adresu, polohu ani údaje dítěte.</p>
  <div class="toolbar">
    <div class="field"><label for="installationSearch">Hledat instalaci</label>
    <input id="installationSearch" type="search" placeholder="License ID, verze, platforma, země…"></div>
    <div class="field"><label for="installationStatus">Stav</label>
    <select id="installationStatus"><option value="">Všechny stavy</option><option value="active">Aktivní</option><option value="revoked">Zneplatněné</option></select></div>
  </div>
  <div class="scroll"><table>
    <thead><tr>
      <th>License ID</th><th>Produkt</th><th>Edice</th><th>Stav</th><th>Verze</th>
      <th>Platforma</th><th>Země</th><th>Typ užívání</th><th>První vidění</th><th>Naposledy</th><th>Akce</th>
    </tr></thead>
    <tbody id="rows"></tbody>
  </table></div>
  <p class="muted" id="count"></p>
</section>

<section class="panel" id="apiKeysBox" data-section="apiklice" hidden>
  <h2>Synthesis API klíče projektu <button type="button" class="chip" data-help-topic="api-klice">? Scopes a rotace</button></h2>
  <p class="muted">Server-to-server identita projektu. Hodnota klíče se ukazuje právě jednou při vytvoření. <button type="button" class="chip" data-help-topic="pripojeni-api-klic">? Připojení krok za krokem</button></p>
  <details class="help"><summary>Co je API klíč a kam patří</summary><div class="helpbody">
    <p>Není to licenční klíč instalace ani přihlášení člověka — admin účet a RBAC oprávnění platí zvlášť a klíč projektu člověku práva nedává. V seznamu je jen prefix, scopes a stav; v databázi je jen hash hodnoty.</p>
    <p>Klíč patří jen do serverového prostředí projektu, nikdy do APK, webového bundlu, chatu, Notionu ani Gitu. Připravený projekt ani s klíčem není veřejně aktivní.</p>
  </div></details>
  <p id="apiKeysState" role="status" style="font-weight:600">Načítám API klíče…</p>
  <div id="apiKeysList"></div>
  <h3>Nový Synthesis API klíč</h3>
  <form id="apiKeyForm" class="subform">
    <div class="formgrid">
      <div class="field"><label for="apiKeyName">Název (např. backend produkce)</label>
      <input id="apiKeyName" type="text" autocomplete="off" maxlength="120"></div>
      <div class="field"><label for="apiKeyEnv">Prostředí</label>
      <select id="apiKeyEnv"><option value="production">Produkce</option><option value="test">Test</option></select></div>
    </div>
    <fieldset style="border:none;margin:0;padding:0">
      <legend style="font-weight:600;color:var(--text2)">Scopes — oprávnění klíče (nejmenší přístup)</legend>
      <div class="scopechips" id="apiKeyScopeChips"></div>
      <p class="muted">Zápisové scopes (write) jsou citlivé. Vytváří, rotuje a zneplatňuje jen neomezený administrátor.</p>
    </fieldset>
    <div class="row formactions"><button type="submit" class="primary" id="apiKeyCreateBtn">Vytvořit API klíč</button></div>
  </form>
  <div id="apiKeyOnce" hidden></div>
</section>

<section class="panel" id="agentTokensBox" data-section="agenttokeny" hidden>
  <h2>Agentní tokeny konektoru</h2>
  <p class="muted"><button type="button" class="chip" data-help-topic="konektor-co-je">? Co konektor je</button> <button type="button" class="chip" data-help-topic="konektor-pripojeni">? Připojení krok za krokem</button> <button type="button" class="chip" data-help-topic="konektor-politika">? Politika a tvrdé zákazy</button> <button type="button" class="chip" data-help-topic="konektor-schranka">? Schránka zpráv</button> <button type="button" class="chip" data-help-topic="role-sofie">? Role Sofie</button></p>
  <p class="muted">Čtvrtá identita pro AI agenta (Sofii) a dobrovolníky s vlastním Muse. Token není projektový API klíč, licence ani přihlášení člověka. Hodnota se ukazuje právě jednou, v databázi je jen hash. Bez scope admin:write konektor jen čte a píše zprávy. Scope admin:write (jen Sofie, vydává neomezený admin) dává plná administrativní práva; citlivé přepínače pak jen se schvalovacím záznamem v Controlu, dětská data a hromadné exporty nikdy. Tvrzené schválení v chatu server nečte.</p>
  <p id="agentTokensState" role="status" style="font-weight:600">Načítám agentní tokeny…</p>
  <div id="agentTokensList"></div>
  <h3>Nový agentní token</h3>
  <form id="agentTokenForm" class="subform">
    <div class="formgrid">
      <div class="field"><label for="agentTokenName">Název (např. sofie)</label>
      <input id="agentTokenName" type="text" autocomplete="off" maxlength="120" value="sofie"></div>
      <div class="field"><label for="agentTokenSubject">Subjekt</label>
      <select id="agentTokenSubject"><option value="agent">AI agent (Sofie)</option><option value="volunteer">Dobrovolník (vlastní token)</option></select></div>
      <div class="field"><label for="agentTokenSubjectId">ID účtu dobrovolníka (jen dobrovolník)</label>
      <input id="agentTokenSubjectId" type="text" inputmode="numeric" autocomplete="off"></div>
      <div class="field"><label for="agentTokenSubjectEmail">E-mail dobrovolníka (jen dobrovolník)</label>
      <input id="agentTokenSubjectEmail" type="email" autocomplete="off"></div>
      <div class="field"><label for="agentTokenProjects">Projekty (ID oddělená čárkou, nebo ALL)</label>
      <input id="agentTokenProjects" type="text" autocomplete="off" value="BEZPECNE_SE_SAMEM"></div>
      <div class="field"><label for="agentTokenExpiry">Expirace (dní, max. 365)</label>
      <input id="agentTokenExpiry" type="number" min="1" max="365" value="90"></div>
    </div>
    <fieldset style="border:none;margin:0;padding:0">
      <legend style="font-weight:600;color:var(--text2)">Scopes — jen čtení, nejmenší přístup</legend>
      <div class="scopechips" id="agentTokenScopeChips"></div>
      <p class="muted">U dobrovolníka platí průnik scopes a jeho RBAC role; token práva nikdy nerozšiřuje. Vytváří, rotuje a zneplatňuje jen neomezený administrátor.</p>
    </fieldset>
    <div class="row formactions"><button type="submit" class="primary" id="agentTokenCreateBtn">Vytvořit agentní token</button></div>
  </form>
  <div id="agentTokenOnce" hidden></div>
  <h3>Politika konektoru</h3>
  <p class="muted" id="agentPolicyState" role="status">Načítám politiku…</p>
  <form id="agentPolicyForm" class="subform">
    <div class="formgrid">
      <div class="field"><label for="agentPolicyMaxList">Max. položek seznamu</label>
      <input id="agentPolicyMaxList" type="number" min="1" max="1000"></div>
      <div class="field"><label for="agentPolicyMaxAudit">Max. řádků auditu</label>
      <input id="agentPolicyMaxAudit" type="number" min="1" max="1000"></div>
      <div class="field"><label for="agentPolicySupportBodies">Těla ticketů pro agenta</label>
      <select id="agentPolicySupportBodies"><option value="false">Ne, jen metadata</option><option value="true">Ano (bez kontaktů)</option></select></div>
    </div>
    <p class="muted">Zápis i koncepty přes konektor jsou v této verzi vypnuté a tvrdé zákazy politikou vypnout nejdou. Změna se verzuje a audituje.</p>
    <div class="row formactions"><button type="submit" class="primary">Uložit politiku</button></div>
  </form>
  <h3>Schválení zápisu</h3>
  <p class="muted">Schválení musí existovat jako záznam tady v Controlu pro konkrétní token, akci, projekt a čas. Tvrzení v chatu nebo v požadavku nestačí. Zápisové operace zatím nejsou implementované, záznamy se připravují dopředu.</p>
  <div id="agentApprovalsList"></div>
  <h3>Schránka zpráv pro Muse dobrovolníků</h3>
  <p class="muted">Control je relé, ne chat mezi Muse: Sofie založí zprávu konkrétnímu dobrovolníkovi s opt-inem, jeho Muse si ji vyzvedne přes vlastní token a může odpovědět. Jen interní projektová komunikace, žádné osobní údaje ani tajemství; zpráva není příkaz k akci mimo politiku.</p>
  <form id="agentOptinForm" class="subform">
    <div class="formgrid">
      <div class="field"><label for="agentOptinSubjectId">ID účtu dobrovolníka</label>
      <input id="agentOptinSubjectId" type="text" inputmode="numeric" autocomplete="off"></div>
      <div class="field"><label for="agentOptinEmail">E-mail dobrovolníka</label>
      <input id="agentOptinEmail" type="email" autocomplete="off"></div>
      <div class="field"><label for="agentOptinValue">Opt-in schránky</label>
      <select id="agentOptinValue"><option value="true">Zapnutý</option><option value="false">Vypnutý</option></select></div>
    </div>
    <div class="row formactions"><button type="submit" class="primary">Uložit opt-in</button></div>
  </form>
  <div id="agentMessagesList"></div>
</section>

<section class="panel" id="volunteersBox" data-section="dobrovolnici" data-project="sam" hidden>
  <h2>Dobrovolníci — Bezpečně se Samem <button type="button" class="chip" data-help-topic="uzivatele-rbac">? Role a RBAC</button></h2>
  <p class="muted">Schvalování e-smluv, role, školení a ověření totožnosti z jednoho místa. Podaná e-smlouva čeká na schválení; aktivní je až schválená a teprve pak lze udělit roli. Žádná role neopravňuje ke kontaktu s dítětem.</p>
  <p id="volunteersState" role="status" style="font-weight:600"></p>
  <div id="volunteersCounts" class="cards"></div>
  <div class="toolbar">
    <div class="field"><label for="volunteerSearch">Hledat dobrovolníka</label>
    <input id="volunteerSearch" type="search" data-filter-targets="volunteersPending,volunteersRoles" placeholder="E-mail, role, stav e-smlouvy…"></div>
  </div>
  <h3>Čekající na schválení</h3>
  <div id="volunteersPending"></div>
  <h3>Dobrovolníci, role a individuální oprávnění</h3>
  <p class="muted">Štítek a výchozí oprávnění dává role; jednotlivá oprávnění lze konkrétnímu dobrovolníkovi přidat nebo odebrat nad rámec role. Safeguarding (školení/ověření) se tím neobejde a správní oprávnění nejdou přidat ne-adminovi.</p>
  <div id="volunteersRoles"></div>
  <h3>Oznámení dobrovolníkům a moderace interní komunikace</h3>
  <p class="muted">Oznámení, vlákna a chat jsou jen interní komunikace dobrovolníků; komunikace s uživateli běží přes tickety v pracovní ploše dobrovolníka.</p>
  <div class="row">
    <select id="announceAudience" aria-label="Publikum oznámení">
      <option value="">Všem dobrovolníkům</option>
      <option value="reviewer">Revizorům a výše</option>
      <option value="editor">Editorům a výše</option>
      <option value="moderator">Moderátorům a výše</option>
      <option value="admin">Jen administrátorům dobrovolníků</option>
    </select>
  </div>
  <textarea id="announceText" rows="3" maxlength="2000" placeholder="Text oznámení pro dobrovolníky…" aria-label="Text oznámení" style="margin-top:8px"></textarea>
  <div class="row" style="margin-top:8px"><button type="button" class="primary" id="announceSend">Zveřejnit oznámení</button></div>
  <h3>Hlášení z interní komunikace</h3>
  <div id="volunteersReports"></div>
  <h3>Audit administrace dobrovolníků</h3>
  <ul class="audit" id="volunteersAudit"></ul>
</section>

<section class="panel" id="usersBox" data-section="uzivatele" data-project="sam" hidden>
  <h2>Uživatelé a účty <button type="button" class="chip" data-help-topic="uzivatele-rbac">? Role a RBAC</button></h2>
  <p class="muted">Jen účty v mezích RBAC: e-mail, role, ověření e-mailu, typ užívání a dobrovolnická role. Dětské profily, synchronizovaná data ani hovory tu nejsou a administrátor je přes Control nevidí. Změna role vyžaduje potvrzení; administrátorem může být jen ověřený účet a posledního administrátora nejde snížit.</p>
  <p id="usersState" role="status" style="font-weight:600"></p>
  <form class="toolbar" id="usersFilter">
    <div class="field"><label for="usersSearch">Hledat e-mail</label>
    <input id="usersSearch" type="search" placeholder="cast@emailu.cz"></div>
    <div class="field"><label for="usersRole">Role</label>
    <select id="usersRole"><option value="">Všechny role</option><option value="user">Uživatel</option><option value="admin">Administrátor</option></select></div>
    <div class="field"><label for="usersVerified">Ověření e-mailu</label>
    <select id="usersVerified"><option value="">Všechny</option><option value="yes">Ověřené</option><option value="no">Neověřené</option></select></div>
    <button type="submit" class="primary">Hledat</button>
  </form>
  <div id="usersList"></div>
</section>

<section class="panel" id="ticketsBox" data-section="tickety" data-project="sam" hidden>
  <h2>Tickety a podněty <button type="button" class="chip" data-help-topic="podpora">? Podpora</button></h2>
  <p id="ticketsState" role="status" style="font-weight:600"></p>
  <h3>Přehled podpory</h3>
  <p class="muted">Jen počty, žádná nová osobní data. Ticket řeší jen ověřený dospělý účet s účinným oprávněním k ticketům; odpověď jde jen dospělému odesílateli přes systém, nikdy dítěti. Žádné dětské profily, hovory ani trezor tu nejsou.</p>
  <div class="cards supportcards" id="supportCards"></div>
  <h3>Tickety uživatelů</h3>
  <p class="muted">Soukromá pošta od rodičů, nikdy se nezveřejňuje. Při vyřízení se e-mail odesílatele smaže. Čtení i změny se auditují bez obsahu zpráv. Přiřazení řešitele je v detailu ticketu.</p>
  <form class="toolbar" id="ticketsFilter">
    <div class="field"><label for="ticketsSearch">Hledat v ticketech</label>
    <input id="ticketsSearch" type="search" placeholder="Text, e-mail, jméno…"></div>
    <div class="field"><label for="ticketsStatus">Stav</label>
    <select id="ticketsStatus"><option value="">Všechny stavy</option><option value="new">Nové</option><option value="in_progress">V řešení</option><option value="resolved">Vyřízené</option></select></div>
    <div class="field"><label for="ticketsCategory">Kategorie</label>
    <select id="ticketsCategory"><option value="">Všechny kategorie</option><option value="bug">Chyba</option><option value="question">Dotaz</option><option value="idea">Nápad</option><option value="other">Jiné</option></select></div>
    <div class="field"><label for="ticketsAssigned">Řešitel</label>
    <select id="ticketsAssigned"><option value="">Všichni</option><option value="unassigned">Nepřiřazené</option><option value="assigned">Přiřazené</option></select></div>
    <button type="submit" class="primary">Hledat</button>
  </form>
  <div id="ticketsList"></div>
  <h3>Šablony odpovědí podpory</h3>
  <p class="muted">Předvyplněné texty odpovědí CZ+SK. Vidí a používá je jen účet s oprávněním odpovídat na tickety (tickets.reply) na ploše Aplikace; zakládat, upravovat a archivovat je smí jen vyšší role — tady administrátor Controlu, na ploše Aplikace administrátor dobrovolníků (tickets.templates.manage). Do šablony nepatří žádné osobní údaje, povolené placeholdery jsou jen {{cislo_ticketu}} a {{nazev_aplikace}}. Šablona nic sama neposílá: odpověď odejde až po potvrzení řešitele jen dospělému odesílateli ticketu přes systém, nikdy dítěti. Mutace se auditují bez obsahu šablony.</p>
  <div id="ticketTemplatesBox"></div>
  <h3>Podněty rodičů</h3>
  <p class="muted">Veřejně se ukáže jen schválený podnět se souhlasem se zveřejněním, vždy bez kontaktu. Kontakt je vidět jen u čekajících a po rozhodnutí se smaže.</p>
  <form class="toolbar" id="feedbackFilter">
    <div class="field"><label for="feedbackSearch">Hledat v podnětech</label>
    <input id="feedbackSearch" type="search" placeholder="Text podnětu…"></div>
    <div class="field"><label for="feedbackStatus">Stav</label>
    <select id="feedbackStatus"><option value="">Všechny stavy</option><option value="pending">Čekající</option><option value="approved">Schválené</option><option value="rejected">Zamítnuté</option></select></div>
    <button type="submit" class="primary">Hledat</button>
  </form>
  <div id="feedbackList"></div>
</section>

<section class="panel" id="statsBox" data-section="statistiky" data-project="sam" hidden>
  <h2>Statistiky <button type="button" class="chip" data-help-topic="statistiky">? Statistiky</button></h2>
  <p class="muted">Jen anonymní souhrny. Rozpad podle scénáře a zdroje je prahovaný k=5: malé skupiny se slučují do „ostatní“, aby nešlo nepřímo identifikovat návštěvníka. Žádná jména, adresy ani údaje dětí.</p>
  <div class="row"><button type="button" id="statsExport">Exportovat statistiky do CSV</button></div>
  <p class="muted" style="margin:4px 0 0">CSV obsahuje tytéž anonymní souhrny s prahem k=5 (buňky 1–4 jsou v souboru potlačené na „&lt;5“), žádné osobní údaje, dětské profily ani hovory. Export se zapíše do auditu bez obsahu.</p>
  <p id="statsExportState" role="status" style="font-weight:600"></p>
  <p id="statsState" role="status" style="font-weight:600"></p>
  <div class="cards" id="statsCards"></div>
  <h3>Tréninky podle scénáře</h3>
  <div id="statsScenarios"></div>
  <h3>Návštěvy podle zdroje</h3>
  <div id="statsSources"></div>
</section>


<section class="panel" id="contentBox" data-section="obsah" data-project="sam" hidden>
  <h2>Obsah a aplikace — Bezpečně se Samem <button type="button" class="chip" data-help-topic="obsah">? Obsah a publikace</button></h2>
  <p class="muted">Vše pro Sama z jednoho místa: co se obsluhuje přímo v Controlu, co na plochách Aplikace/Web téhož systému (společné účty, role a audit; vyžadují účet Sama s oprávněním) a co zatím z Controlu upravit nejde.</p>
  <p class="muted">Plný přehled a přístup má neomezený administrátor (všechny projekty); omezený účet jen přidělené projekty, server to vynucuje. Každá mutace se audituje. Brány pro děti se nemění: freeCall i safetyExit zůstávají výchozí vypnuté a citlivé, žádný soukromý kontakt s dítětem, profily/hovory/trezor v Controlu nejsou.</p>

  <div class="item-card">
    <div><b>Obsah aplikace (novinky, články, ankety)</b> <span class="pill">obsluhovatelné</span></div>
    <p class="muted">Editor na ploše Aplikace: koncept → schválení jiným editorem → publikace, kategorie, štítky, plánování, náhled a revize. Vyžaduje oprávnění app.content.write / app.content.publish.</p>
    <div class="row"><a class="btnlink" href="volunteer">Otevřít plochu Aplikace</a></div>
  </div>
  <div class="item-card">
    <div><b>Obrázky a média obsahu</b> <span class="pill">obsluhovatelné</span></div>
    <p class="muted">Knihovna médií na plochách Aplikace i Web: nahrání PNG/JPEG/WebP/GIF do 2 MB, povinný alternativní text, vložení do obsahu a náhledový obrázek.</p>
    <div class="row"><a class="btnlink" href="volunteer">Knihovna médií (Aplikace)</a><a class="btnlink" href="web-admin">Knihovna médií (Web)</a></div>
  </div>
  <div class="item-card">
    <div><b>Scénáře tísňových hovorů</b> <span class="badge pending">zatím nejde z Controlu</span></div>
    <p class="muted">Texty, kroky a schválené odpovědi scénářů jsou součástí balíčku aplikace a backendu; editor ani API pro ně zatím neexistuje. Změna scénáře znamená novou verzi aplikace a odbornou revizi — z Controlu se scénáře zatím upravit nedají a žádné falešné ukládání se tu nenabízí.</p>
  </div>
  <div class="item-card">
    <div><b>Výukové moduly, světy a aktivity</b> <span class="badge pending">zatím nejde z Controlu</span></div>
    <p class="muted">Katalog modulů, témat a aktivit je součástí balíčku aplikace, bez editačního API. Související funkce (např. volný hovor, synchronizace) se zapínají a vypínají v Přepínačích.</p>
    <div class="row"><button type="button" data-goto="prepinace">Přepínače funkcí</button></div>
  </div>
  <div class="item-card">
    <div><b>Obrázky aktivit a ilustrace se Samem</b> <span class="badge pending">zatím nejde z Controlu</span></div>
    <p class="muted">Obrázky aktivit jsou součástí balíčku aplikace. Knihovna médií výše slouží jen obsahu (novinky, web), obrázky aktivit přes ni vyměnit nejde.</p>
  </div>
  <div class="item-card">
    <div><b>Přepínače funkcí</b> <span class="pill">obsluhovatelné tady</span></div>
    <p class="muted">Potvrzený stav ze serveru, citlivé funkce s potvrzením, audit změn.</p>
    <div class="row"><button type="button" data-goto="prepinace">Otevřít přepínače</button></div>
  </div>
  <div class="item-card">
    <div><b>Licence a instalace</b> <span class="pill">obsluhovatelné tady</span></div>
    <p class="muted">Licence podle typu užívání, žádosti škol/organizací, limity profilů i pseudonymní licenční klíče instalací.</p>
    <div class="row"><button type="button" data-goto="licence">Otevřít licence</button></div>
  </div>
  <div class="item-card">
    <div><b>Dobrovolníci</b> <span class="pill">obsluhovatelné tady</span></div>
    <p class="muted">Schvalování e-smluv, role a individuální oprávnění, školení, ověření totožnosti, oznámení a moderace interní komunikace.</p>
    <div class="row"><button type="button" data-goto="dobrovolnici">Otevřít dobrovolníky</button></div>
  </div>
  <div class="item-card">
    <div><b>Tickety a podněty</b> <span class="pill">obsluhovatelné</span></div>
    <p class="muted">Přehled podpory, stav a mazání ticketů, administrátorské přiřazení oprávněnému řešiteli i schvalování podnětů přímo tady v Controlu; odpověď na ticket vč. vložení šablony podpory a interní poznámka jsou na ploše Aplikace s oprávněním pro tickety a odpověď jde jen dospělému odesílateli přes systém; šablony se spravují tady v sekci Tickety a podněty.</p>
    <div class="row"><button type="button" data-goto="tickety">Tickety v Controlu</button><a class="btnlink" href="volunteer">Plocha Aplikace</a></div>
  </div>
  <div class="item-card">
    <div><b>Statistiky</b> <span class="pill">obsluhovatelné tady</span></div>
    <p class="muted">Jen anonymní souhrny s prahem k=5, bez identifikace návštěvníků, včetně exportu do CSV.</p>
    <div class="row"><button type="button" data-goto="statistiky">Otevřít statistiky</button></div>
  </div>
  <div class="item-card">
    <div><b>Web (stránky, prvky, layout)</b> <span class="pill">obsluhovatelné</span></div>
    <p class="muted">Přehled webu tady v Controlu: seznam stránek CZ/SK, SEO prvky, koncepty a právní stránky. Editor prvků a Puck editor layoutu na ploše Web (koncept → schválení jiným → publikace, revize); menu a přesměrování projektu přímo tady v Controlu.</p>
    <div class="row"><button type="button" data-goto="web">Přehled webu a seznam stránek</button><a class="btnlink" href="web-admin">Otevřít plochu Web</a><button type="button" data-goto="menu">Menu webu</button><button type="button" data-goto="presmerovani">Přesměrování</button></div>
  </div>
</section>

<section class="panel" id="menuBox" data-section="menu" hidden>
  <h2>Menu webu <button type="button" class="chip" data-help-topic="obsah">? Menu a publikace</button></h2>
  <p class="muted">Menu vybraného projektu v Controlu (klíč + jazyk, strom do hloubky 4). Každá změna se audituje; web si menu načte přes veřejné API projektu, vykreslení zajišťuje web. Prvky stránek upravuje editor webu (odkaz dole).</p>
  <p class="muted">Projekt: <b id="menuProjectLabel">Bezpečně se Samem</b> (vybraný projekt).</p>
  <p id="menuState" role="status" style="font-weight:600"></p>
  <div id="menuList"></div>
  <form class="subform" id="menuCreateForm">
    <h3>Nové menu</h3>
    <div class="formgrid">
      <div class="field">
        <label for="menuKey">Klíč menu (malá písmena, číslice, - a _)</label>
        <input id="menuKey" type="text" autocomplete="off" maxlength="64" placeholder="hlavni">
      </div>
      <div class="field">
        <label for="menuName">Název menu</label>
        <input id="menuName" type="text" autocomplete="off" maxlength="120" placeholder="Hlavní menu">
      </div>
      <div class="field">
        <label for="menuNewLang">Jazyk menu</label>
        <select id="menuNewLang">
          <option value="cs">Čeština (cs)</option>
          <option value="sk">Slovenčina (sk)</option>
        </select>
      </div>
    </div>
    <div class="row" style="margin-top:14px">
      <button type="submit" class="primary" id="menuCreateBtn">Založit menu</button>
    </div>
    <p class="muted" style="margin:10px 0 0">Stejný klíč může existovat zvlášť pro češtinu a slovenčinu. Klíč založeného menu už nejde změnit.</p>
  </form>
  <h3>Prvky navigace a patičky stránek (editor webu)</h3>
  <p class="muted">Texty a adresy existujících prvků navigace/patičky na stránkách webu Bezpečně se Samem se upravují v editoru webu: koncept → náhled → publikace, historie revizí a návrat. Editor webu vyžaduje společnou session ploch a oprávnění web.content.write / web.content.publish; přihlášení administrátora Controlu samo o sobě prvky stránek neupravuje. Přidat nebo odebrat prvek stránky editor bloků zatím neumí.</p>
  <div class="formgrid">
    <div class="field">
      <label for="menuLang">Jazyk prvků webu</label>
      <select id="menuLang">
        <option value="cs">Čeština (cs)</option>
        <option value="sk">Slovenčina (sk)</option>
      </select>
    </div>
  </div>
  <div class="row" style="margin-top:14px">
    <a class="btnlink" id="menuEditorLink" href="web-admin#menu-cs">Otevřít položky menu v editoru webu</a>
  </div>
</section>

<section class="panel" id="redirectsBox" data-section="presmerovani" hidden>
  <h2>Přesměrování <button type="button" class="chip" data-help-topic="obsah">? Přesměrování</button></h2>
  <p class="muted">Přesměrování vybraného projektu v Controlu. Každá změna se audituje, server odmítne duplicity a smyčky; web si pravidlo ověří přes veřejné API projektu, vynucení na adrese zajišťuje web/server projektu.</p>
  <p class="muted">Projekt: <b id="redirectProjectLabel">Bezpečně se Samem</b> (vybraný projekt).</p>
  <p id="redirectState" role="status" style="font-weight:600"></p>
  <form class="subform" id="redirectForm" novalidate>
    <h3 id="redirectFormTitle">Nové přesměrování</h3>
    <div class="formgrid">
      <div class="field">
        <label for="redirectSource">Původní cesta</label>
        <input id="redirectSource" type="text" inputmode="url" autocomplete="off" maxlength="500" placeholder="/stara-stranka">
      </div>
      <div class="field">
        <label for="redirectTarget">Nová adresa</label>
        <input id="redirectTarget" type="text" inputmode="url" autocomplete="off" maxlength="1000" placeholder="/nova-stranka nebo https://…">
      </div>
      <div class="field">
        <label for="redirectStatus">Typ přesměrování</label>
        <select id="redirectStatus">
          <option value="301">301 — trvalé</option>
          <option value="302">302 — dočasné</option>
          <option value="307">307 — dočasné, zachovat metodu</option>
          <option value="308">308 — trvalé, zachovat metodu</option>
        </select>
      </div>
      <div class="field">
        <label for="redirectLang">Jazyk webu</label>
        <select id="redirectLang">
          <option value="all">Oba jazyky</option>
          <option value="cs">Čeština (cs)</option>
          <option value="sk">Slovenčina (sk)</option>
        </select>
      </div>
      <div class="field">
        <label for="redirectNote">Poznámka (nepovinná)</label>
        <input id="redirectNote" type="text" autocomplete="off" maxlength="300" placeholder="Proč se přesměrovává">
      </div>
    </div>
    <label class="checkrow"><input type="checkbox" id="redirectEnabled" checked> Zapnuté (platí pro web)</label>
    <div class="row" style="margin-top:10px">
      <button type="submit" class="primary" id="redirectSaveBtn">Uložit přesměrování</button>
      <button type="button" id="redirectCancelBtn" hidden>Zrušit úpravu</button>
    </div>
  </form>
  <p id="redirectResult" role="status" style="font-weight:600"></p>
  <h3>Seznam přesměrování</h3>
  <div id="redirectList"></div>
  <h3>Pravidla, která API vynucuje</h3>
  <ul class="checklist">
    <li>Původní cesta začíná lomítkem, bez mezer a bez dotazu (?…); pro každý jazyk může být jen jednou.</li>
    <li>Nová adresa je cesta na stejném webu, nebo https adresa; původní a nová adresa nesmí být stejné.</li>
    <li>301/308 jsou trvalé — prohlížeče i vyhledávače si je pamatují, používejte je jen pro skutečně přesunuté stránky.</li>
    <li>Server odmítne smyčky (A → B → A) včetně řetězů přes zapnutá pravidla.</li>
  </ul>
</section>

<section class="panel" id="operationsBox" data-section="provoz" hidden>
  <h2>Provoz a stav služeb <button type="button" class="chip" data-help-topic="provoz">? Provoz</button></h2>
  <p class="muted">Jednotný provozní přehled Synthesis: stav a verze služeb z týchž kontrol jako veřejná stránka <a href="https://status.tatovacesta.cz" target="_blank" rel="noopener">status.tatovacesta.cz</a>, s časem kontroly. Ukazuje se jen stav, verze a čas — žádná tajemství, žádné údaje o serveru a žádná osobní ani dětská data.</p>
  <p id="operationsState" role="status" style="font-weight:600">Načítám stav služeb…</p>
  <div class="opsummary" id="operationsSummary" hidden></div>
  <div class="svcgrid" id="serviceCards"></div>
  <div class="row">
    <button type="button" class="primary" id="operationsRefresh">Zkontrolovat znovu</button>
    <a class="btnlink" href="https://status.tatovacesta.cz" target="_blank" rel="noopener">Veřejná stránka stavu služeb</a>
  </div>
  <h3>Lehká diagnostika</h3>
  <p class="muted">Verze, zdraví a poslední chyby jen jako druh události a čas, bez aktérů, kontaktů a obsahu. Hluboká diagnostika se tu nedělá.</p>
  <div id="diagnosticsBox"></div>
  <h3>Bezpečnostní souhrn</h3>
  <div id="operationsSecurity"></div>
  <div class="row" style="margin-top:12px">
    <button type="button" data-goto-global="bezpecnost">Bezpečnostní přehled citlivých přepínačů a audit</button>
  </div>
</section>

<section class="panel" id="webBox" data-section="web" data-project="sam" hidden>
  <h2>Přehled webu — Bezpečně se Samem <button type="button" class="chip" data-help-topic="obsah">? Web a publikace</button></h2>
  <p class="muted">Přehled webu místo pouhého rozcestníku: seznam stránek CZ/SK, jejich prvky, koncepty, právní stránky a SEO. Každá stránka a každý prvek se upravuje v editoru webu (koncept → schválení jiným editorem → publikace, historie revizí); tady se nic přímo nepublikuje. Právní texty smí měnit a publikovat jen administrátor s výslovným potvrzením a aktuální verzí podmínek — čtyřoči se neobcházejí.</p>
  <p id="webState" role="status" style="font-weight:600">Načítám přehled webu…</p>
  <div class="cards" id="webCards"></div>
  <h3>Nastavení webu</h3>
  <div class="row">
    <button type="button" data-goto="menu">Menu webu</button>
    <button type="button" data-goto="presmerovani">Přesměrování</button>
    <a class="btnlink" href="web-admin">Editor prvků a Puck editor (plocha Web)</a>
    <a class="btnlink" href="https://zachranar.tatovacesta.cz/" target="_blank" rel="noopener">Živý web CZ</a>
    <a class="btnlink" href="https://zachranar.tatovacesta.cz/sk/" target="_blank" rel="noopener">Živý web SK</a>
  </div>
  <p class="muted">SEO (title, meta description, canonical, Open Graph a další meta prvky) se nastavuje níže u vybrané stránky a upravuje se jako každý prvek webu přes koncept a schválení. Přesměrování a menu mají vlastní sekce výše.</p>
  <h3>Seznam stránek webu</h3>
  <div class="toolbar">
    <div class="field"><label for="webPageSearch">Hledat stránku</label>
    <input id="webPageSearch" type="search" placeholder="index, kontakt, podminky, tisk…"></div>
    <div class="field"><label for="webPageLang">Jazyk</label>
    <select id="webPageLang"><option value="">Oba jazyky</option><option value="cs">Čeština (cs)</option><option value="sk">Slovenčina (sk)</option></select></div>
    <div class="field"><label for="webPageFilter">Filtr</label>
    <select id="webPageFilter"><option value="">Všechny stránky</option><option value="drafts">S koncepty</option><option value="legal">Právní stránky</option><option value="seo-drafts">S SEO koncepty</option><option value="seo-missing">Bez title nebo description</option></select></div>
  </div>
  <p class="muted" id="webPagesCount"></p>
  <div id="webPagesList"></div>
  <h3 id="webSeoTitle">SEO vybrané stránky</h3>
  <p class="muted" id="webSeoHint">Vyberte stránku tlačítkem SEO v seznamu výše. Hodnoty jsou účinné (koncept, jinak publikovaná, jinak výchozí); úprava jde přes editor prvku a čtyřoči.</p>
  <div id="webSeoList"></div>
</section>

<section class="panel" id="securityBox" data-section="bezpecnost" hidden>
  <h2>Bezpečnost a audit <button type="button" class="chip" data-help-topic="bezpecnost-identity">? Čtyři identity</button> <button type="button" class="chip" data-help-topic="audit">? Audit</button></h2>
  <p class="muted">Každá mutace v Controlu i na backendu se audituje (kdo, co, nad čím) bez obsahu zpráv, kontaktů a tajemství. Dobrovolník vidí jen svou práci podle oprávnění a žádná role neopravňuje ke kontaktu s dítětem; dětské profily, hovory, sync ani trezor v Controlu nejsou.</p>
  <h3>Bezpečnostní přehled citlivých přepínačů</h3>
  <p class="muted">Potvrzený stav ze serveru pro projekty, na které máte oprávnění: zapnuto/vypnuto, výchozí stav a upozornění, když je citlivá funkce nad výchozím nastavením. Změna jde jen v Přepínačích vybraného projektu po potvrzení s dopady; freeCall, safetyExit ani převod profilů se tímto přehledem nezapínají a verdikt BLOCKED pro veřejnou betu trvá.</p>
  <div id="sensitiveSummary"></div>
  <div id="sensitiveFeatures"></div>
  <h3>Audit Controlu</h3>
  <form class="toolbar" id="controlAuditFilter">
    <div class="field"><label for="controlAuditAction">Akce obsahuje</label>
    <input id="controlAuditAction" type="search" placeholder="feature, volunteer, sam…"></div>
    <div class="field"><label for="controlAuditSearch">Hledat</label>
    <input id="controlAuditSearch" type="search" placeholder="Aktér, produkt, detail…"></div>
    <button type="submit" class="primary">Filtrovat</button>
    <button type="button" id="controlAuditExport">Exportovat audit do CSV</button>
  </form>
  <p class="muted" style="margin:4px 0 0">CSV respektuje aktivní filtr akce a hledání (nejvýš 1000 záznamů), je bez tajemství a chráněné proti spuštění vzorců v tabulkovém procesoru. Export se zapíše do auditu.</p>
  <ul class="audit" id="controlAuditList"></ul>
  <div id="backendAuditWrap" hidden>
  <h3>Audit backendu Bezpečně se Samem</h3>
  <p id="backendAuditState" role="status" style="font-weight:600"></p>
  <form class="toolbar" id="backendAuditFilter">
    <div class="field"><label for="backendAuditAction">Akce obsahuje</label>
    <input id="backendAuditAction" type="search" placeholder="control., volunteer., ticket.…"></div>
    <div class="field"><label for="backendAuditSearch">Hledat</label>
    <input id="backendAuditSearch" type="search" placeholder="Aktér, cíl, detail…"></div>
    <button type="submit" class="primary">Filtrovat</button>
  </form>
  <ul class="audit" id="backendAuditList"></ul>
  </div>
</section>

<section class="panel" id="settingsBox" data-section="nastaveni" hidden>
  <h2>Nastavení systému <button type="button" class="chip" data-help-topic="nastaveni-systemu">? Pozvánky a retence</button> <button type="button" class="chip" data-help-topic="ucet-session">? Můj účet</button></h2>
  <p class="muted">Globální nastavení pro všechny projekty: admin účty, pozvánky, oprávnění k projektům a váš účet. Nový projekt se zakládá na hlavní stránce u výběru projektu. Nastavení backendu Bezpečně se Samem se ukazuje jen v projektu Bezpečně se Samem.</p>
  <div id="samSettingsWrap" hidden>
  <h3>Nastavení backendu Bezpečně se Samem</h3>
  <p class="muted">Stav konfigurace jen jako „nastaveno / nenastaveno“ — hodnoty tajemství se nikdy nezobrazují. Přepínače funkcí se mění v sekci Přepínače, limity profilů v sekci Licence.</p>
  <p id="settingsState" role="status" style="font-weight:600"></p>
  <div id="settingsList"></div>
  <h3>Retence</h3>
  <div id="retentionList"></div>
  <div class="row" style="margin-top:12px">
    <button type="button" class="danger" id="purgeBtn">Spustit úklid podle retence</button>
  </div>
  <p class="muted">Úklid smaže jen záznamy po době retence (podněty, tickety, události, audit a další podle pravidel) a zapíše se do auditu. Před spuštěním se zeptá na potvrzení.</p>
  </div>
  <h3>Přehled rolí a oprávnění</h3>
  <p class="muted">RBAC a nejmenší přístup jsou výchozí pro všechny projekty. Server oprávnění vynucuje při každém požadavku, ne jen v tomto rozhraní; každá mutace je v auditu.</p>
  <div class="rolesgrid" id="rolesOverview">
    <div class="rolecard"><h4>Neomezený administrátor Controlu</h4><p>Všechny projekty, zakládání, úprava a archivace projektů, pozvánky a oprávnění admin účtů. Posledního neomezeného administrátora nejde omezit.</p></div>
    <div class="rolecard"><h4>Omezený administrátor Controlu</h4><p>Jen přidělené projekty. Bez přiděleného projektu nevidí žádný projekt ani přes API. Nemůže zakládat projekty, zvát účty ani měnit oprávnění.</p></div>
    <div class="rolecard"><h4>Dobrovolník (Bezpečně se Samem)</h4><p>Není administrátor Controlu. Pracovní plocha jen podle role a individuálních oprávnění z backendu Sama; přepínače, licence ani admin účty nevidí. Žádná role neopravňuje ke kontaktu s dítětem.</p></div>
    <div class="rolecard"><h4>Uživatel Bezpečně se Samem</h4><p>Účet dospělého v aplikaci; do Controlu nemá přístup. Dětské profily, hovory ani trezor se v Controlu nezobrazují.</p></div>
  </div>
  <h3>Admin účty a oprávnění k projektům</h3>
  <p class="muted">Účet má buď přístup ke všem projektům, nebo jen k vybraným; server to vynucuje při každém požadavku a změna platí okamžitě i pro běžící session. Spravuje jen neomezený administrátor, vlastní oprávnění si změnit nemůžete a posledního neomezeného administrátora nejde omezit. Nový účet vzniká pozvánkou níže; veřejná registrace není a CLI na serveru zůstává jen nouzová cesta.</p>
  <p id="adminAccountsState" role="status" style="font-weight:600"></p>
  <div id="adminAccountsList"></div>
  <h3>Pozvat administrátora</h3>
  <p class="muted">Pozvánka je jednorázový odkaz s platností podle volby (výchozí 72 hodin). Heslo si pozvaný nastaví sám; žádné heslo se neposílá ani nezobrazuje. Výchozí oprávnění je omezené bez projektu — pozvaný pak žádný projekt nevidí ani přes API, dokud mu ho nepřidáte. Odkaz předejte důvěryhodnou cestou, ukazuje se právě jednou.</p>
  <form id="inviteForm" class="subform">
    <div class="formgrid">
      <div class="field">
        <label for="inviteEmail">E-mail pozvaného</label>
        <input id="inviteEmail" type="email" autocomplete="off" maxlength="254" placeholder="jmeno@example.cz">
      </div>
      <div class="field">
        <label for="inviteScope">Oprávnění</label>
        <select id="inviteScope">
          <option value="restricted" selected>Omezený — jen vybrané projekty</option>
          <option value="all">Neomezený — všechny projekty</option>
        </select>
      </div>
      <div class="field">
        <label for="inviteExpiry">Platnost odkazu</label>
        <select id="inviteExpiry">
          <option value="24">24 hodin</option>
          <option value="72" selected>72 hodin (3 dny)</option>
          <option value="168">168 hodin (7 dní)</option>
        </select>
      </div>
    </div>
    <div class="field" style="margin-top:12px">
      <label>Projekty pro omezený účet (žádný = zatím žádný přístup)</label>
      <div class="perm-grid" id="inviteProjects"></div>
    </div>
    <label class="checkrow" id="inviteConfirmRow" hidden><input type="checkbox" id="inviteConfirmAll"> Rozumím, že pozvaný bude neomezený administrátor všech projektů</label>
    <div class="row"><button type="submit" class="primary" id="inviteCreateBtn">Vytvořit pozvánku</button></div>
  </form>
  <p id="inviteState" role="status" style="font-weight:600"></p>
  <div class="invitelink" id="inviteLinkBox" hidden>
    <label for="inviteLink">Odkaz pozvánky (ukazuje se právě jednou, předejte ho důvěryhodnou cestou)</label>
    <input id="inviteLink" type="text" readonly autocomplete="off">
    <div class="row"><button type="button" id="inviteCopyBtn">Kopírovat odkaz</button></div>
  </div>
  <h4>Čekající a minulé pozvánky</h4>
  <div id="invitesList"></div>
  <h3>Účet administrátora</h3>
  <p class="muted">Změna hesla a session vašeho účtu Controlu. Heslo se nikam neukládá v čitelné podobě a do auditu se zapisuje jen to, že ke změně došlo. Po změně hesla se ostatní session odhlásí.</p>
  <p id="accountState" role="status" style="font-weight:600"></p>
  <form id="passwordForm">
    <div class="field">
      <label for="currentPassword">Současné heslo</label>
      <input id="currentPassword" type="password" autocomplete="current-password" required style="width:100%">
    </div>
    <div class="field">
      <label for="newPassword">Nové heslo (aspoň 12 znaků)</label>
      <input id="newPassword" type="password" autocomplete="new-password" minlength="12" required style="width:100%">
    </div>
    <div class="field">
      <label for="confirmPassword">Nové heslo znovu</label>
      <input id="confirmPassword" type="password" autocomplete="new-password" minlength="12" required style="width:100%">
    </div>
    <div class="row"><button type="submit" class="primary" id="passwordBtn">Změnit heslo</button></div>
  </form>
  <h3>Moje session</h3>
  <p class="muted">Přihlášení vašeho účtu. Tokeny se nezobrazují; aktuální session je označená.</p>
  <ul class="sessionlist" id="accountSessions"></ul>
  <div class="row" style="margin-top:12px">
    <button type="button" class="danger" id="revokeOtherSessions">Odhlásit ostatní session</button>
  </div>
</section>
<section class="panel" id="helpBox" data-section="napoveda" data-ready="1" hidden>
  <h2>Nápověda</h2>
  <p class="muted">Detailní nápověda k Synthesis Controlu. Jedno téma = jedna přehledná stránka.</p>
  <div class="toolbar" aria-label="Hledání v nápovědě">
    <div class="field"><label for="helpSearch">Hledat v nápovědě</label>
    <input id="helpSearch" type="search" placeholder="API klíč, přepínače, licence, audit…"></div>
  </div>
  <p class="muted helpcount" id="helpCount" role="status"></p>
  <div id="helpHome">
    <div class="helprecent" id="helpRecent" hidden></div>
    <div id="helpTopics"></div>
    <h3>Předvolby zobrazení</h3>
    <p class="muted">Ukládají se jen v tomto prohlížeči. Výchozí vzhled je světlý.</p>
    <div class="prefrow">
      <div class="field"><label for="themePref">Vzhled</label>
      <select id="themePref"><option value="light">Světlý</option><option value="dark">Tmavý</option><option value="system">Podle systému</option></select></div>
      <div class="field"><label for="densityPref">Hustota</label>
      <select id="densityPref"><option value="comfortable">Pohodlná</option><option value="compact">Kompaktní</option></select></div>
    </div>
    <h3>Co je nového</h3>
    <div id="changelogBox"></div>
  </div>
  <article class="helptopic" id="helpTopic" hidden>
    <div class="row"><button type="button" id="helpBack">← Všechna témata</button></div>
    <h3 id="helpTopicTitle" style="font-size:1.15rem"></h3>
    <p class="muted" id="helpTopicSummary"></p>
    <div id="helpTopicBody"></div>
    <div class="helprelated" id="helpRelated"></div>
  </article>
</section>
</main>
<dialog class="palette" id="commandPalette" aria-label="Příkazová paleta: hledání projektů, sekcí, akcí a nápovědy">
  <form method="dialog" style="margin:0 0 10px"><div class="row" style="justify-content:space-between">
    <b>Hledat v Controlu</b><button type="submit" class="iconbtn" aria-label="Zavřít hledání">✕</button>
  </div></form>
  <input id="paletteSearch" type="search" autocomplete="off" placeholder="Projekt, sekce, akce, téma nápovědy…">
  <p class="muted" style="margin:8px 0 0;font-size:.88rem">Šipky nahoru/dolů vybírají, Enter otevře zvýrazněný výsledek. Esc zavře. Hledají se projekty, sekce, akce a nápověda, ne osobní údaje.</p>
  <ul class="searchresults" id="paletteResults" aria-live="polite"></ul>
</dialog>
<nav class="bottomnav" aria-label="Hlavní sekce">
  <button type="button" data-category="projekty" data-nav="home"><span class="ico" aria-hidden="true">▦</span>Projekty</button>
  <button type="button" data-category="provoz" data-nav="home"><span class="ico" aria-hidden="true">●</span>Provoz</button>
  <button type="button" data-category="bezpecnost" data-nav="home"><span class="ico" aria-hidden="true">⛨</span>Bezpečnost</button>
  <button type="button" data-category="nastaveni" data-nav="home"><span class="ico" aria-hidden="true">⚙</span>Nastavení</button>
  <button type="button" data-category="prehled" data-nav="project" hidden><span class="ico" aria-hidden="true">⌂</span>Nástěnka</button>
  <button type="button" data-category="prepinace" data-nav="project" hidden><span class="ico" aria-hidden="true">⚙</span>Funkce</button>
  <button type="button" data-category="licence" data-nav="project" hidden><span class="ico" aria-hidden="true">▤</span>Licence</button>
  <button type="button" data-category="dobrovolnici" data-nav="sam" hidden aria-label="Dobrovolníci"><span class="ico" aria-hidden="true">☺</span>Tým</button>
  <button type="button" data-category="menu" data-nav="nonsam" hidden><span class="ico" aria-hidden="true">☰</span>Menu webu</button>
  <button type="button" id="bottomMenuBtn" aria-expanded="false" aria-controls="drawer"><span class="ico" aria-hidden="true">☰</span>Menu</button>
</nav>
</div>

<script>
"use strict";
var base = location.pathname.replace(/\\/admin\\/?$/, "/");
var msg = document.getElementById("msg");
var csrfToken = null; // z /v1/admin/session, jen v paměti stránky
var HELP_TOPICS = ${JSON.stringify(HELP_TOPICS)};
var CHANGELOG = ${JSON.stringify(CHANGELOG)};

function setMsg(text, cls) { msg.textContent = text; msg.className = cls || ""; }
function setSectionMsg(id, text, cls) { setMsg(text, cls); var s = document.getElementById(id); if (s) { s.textContent = text; s.className = cls || ""; } }
function api(path, options) {
  options = options || {};
  options.headers = Object.assign({}, options.headers || {});
  // Session cookie je HttpOnly (JS ji nečte); mutace navíc nesou
  // CSRF token v hlavičce, kterou cizí web nastavit nemůže.
  if (options.method && options.method !== "GET" && csrfToken) {
    options.headers["x-csrf-token"] = csrfToken;
  }
  if (options.body) options.headers["content-type"] = "application/json";
  options.credentials = "same-origin";
  options.cache = "no-store";
  return fetch(base + path, options).then(function (r) {
    return r.json().catch(function () { return { ok: false, error: "bad_response" }; })
      .then(function (data) {
        if (!r.ok || !data.ok) {
          var e = new Error(data.error || ("HTTP " + r.status));
          e.status = r.status; e.data = data;
          throw e;
        }
        return data;
      });
  });
}
function el(tag, text, cls) { var n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
function fmtDate(iso) { return iso ? new Date(iso).toLocaleString("cs-CZ") : "—"; }
// Oblíbené a nedávno otevřené projekty: jen v tomto prohlížeči
// (localStorage), ne na serveru a ne per účet — bezpečnější,
// žádná nová osobní data na serveru.
function lsList(key) {
  try { var v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v.filter(function (x) { return typeof x === "string"; }) : [];
  } catch (e) { return []; }
}
function lsSave(key, list) { try { localStorage.setItem(key, JSON.stringify(list.slice(0, 50))); } catch (e) {} }
function favoriteProjects() { return lsList("synthesis-control-favorites"); }
function recentProjects() { return lsList("synthesis-control-recent"); }
function toggleFavorite(productId) {
  var favs = favoriteProjects();
  var i = favs.indexOf(productId);
  if (i >= 0) favs.splice(i, 1); else favs.unshift(productId);
  lsSave("synthesis-control-favorites", favs);
  renderProjectCards();
}
function recordRecentProject(productId) {
  if (!productId) return;
  var recent = recentProjects().filter(function (x) { return x !== productId; });
  recent.unshift(productId);
  lsSave("synthesis-control-recent", recent);
}
function connectionState(stats) {
  if (!stats || !stats.apiKeysActive) return { label: "bez připojení", cls: "badge disconnected" };
  if (!stats.apiKeyLastUsedAt) return { label: "klíč vytvořen, zatím bez použití", cls: "badge prepared" };
  return { label: "připojen · naposledy " + fmtDate(stats.apiKeyLastUsedAt), cls: "badge connected" };
}

var products = []; // potvrzený stav ze serveru, nikdy optimistický přepis
var pending = {}; // "productId/key" -> { next: boolean } neuložená změna
var lastSyncAt = null;
var syncStale = false;
var loading = false;
function pendingKey(productId, key) { return productId + "/" + key; }
function renderSync() {
  var n = document.getElementById("featuresSync");
  if (!n) return;
  if (loading) { n.textContent = "Načítám potvrzený stav ze serveru…"; n.className = "muted"; return; }
  if (!lastSyncAt) { n.textContent = "Potvrzený stav zatím nenačten."; n.className = "warn"; return; }
  n.textContent = (syncStale
    ? "Pozor: poslední synchronizace " + lastSyncAt.toLocaleTimeString("cs-CZ") +
      " — zobrazený stav nemusí být aktuální, obnovení se nezdařilo."
    : "Potvrzený stav synchronizován " + lastSyncAt.toLocaleTimeString("cs-CZ") + ".");
  n.className = syncStale ? "warn" : "ok";
}

function renderProjectSummary() {
  var box = document.getElementById("projectSummary");
  if (!box) return;
  box.textContent = "";
  var prod = products.filter(function (x) {
    return x.productId === currentProject;
  })[0];
  if (!prod) return;
  if (prod.description) box.appendChild(el("p", prod.description, "muted"));
  box.appendChild(el("p",
    "Stav projektu: " + (prod.status === "archived" ? "archivovaný" : prod.status === "prepared" ? "připravený — veřejně neaktivní" : "aktivní") +
    " · ID " + prod.productId +
    (prod.updatedAt ? " · naposledy upraven " + fmtDate(prod.updatedAt) : ""),
    "muted"));
}
function renderOverview(o) {
  // Přehled je přehled vybraného projektu, ne všech dohromady.
  var mine = ((o && o.byProduct) || []).filter(function (r) {
    return r.productId === currentProject;
  })[0] || {};
  var cards = document.getElementById("cards");
  cards.textContent = "";
  [["Instalací celkem", mine.installationsTotal],
   ["Aktivních za 30 dní", mine.installationsActive30d],
   ["Zneplatněných", mine.revoked]].forEach(function (pair) {
    var card = el("div", null, "card");
    card.appendChild(el("b", String(pair[1] == null ? "—" : pair[1])));
    card.appendChild(el("span", pair[0]));
    cards.appendChild(card);
  });
  renderProjectSummary();
  renderQuickActions();
  renderOverviewAttention();
  document.getElementById("overview").dataset.ready = "1"; showCategory(currentCategory, true);
}
// Výběr projektu: hledání a filtr stavu (audit struktury
// 16. 12. 2026). Jen klientské zúžení už načtených projektů,
// na které má účet oprávnění; žádné nové API ani data.
function projectSearchText(prod) {
  return [prod.name, prod.productId, prod.description || ""]
    .join(" ").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function projectMatchesFilter(prod, query, status) {
  var prodStatus = prod.status === "archived" ? "archived"
    : prod.status === "prepared" ? "prepared" : "active";
  if (status === "favorite" && favoriteProjects().indexOf(prod.productId) < 0) return false;
  if (status === "recent" && recentProjects().indexOf(prod.productId) < 0) return false;
  if (status && status !== "favorite" && status !== "recent" && prodStatus !== status) return false;
  var q = String(query || "").trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return !q || projectSearchText(prod).includes(q);
}
function renderProjectCards() {
  var box = document.getElementById("projectCards");
  var state = document.getElementById("projectsState");
  if (!box) return;
  box.textContent = "";
  var byProduct = (controlOverview && controlOverview.overview &&
    controlOverview.overview.byProduct) || [];
  if (!products.length) {
    state.textContent = "Zatím žádný projekt, na který byste měli oprávnění. Nový projekt založí neomezený administrátor formulářem níže; pozvaný účet bez projektu žádný projekt nevidí, dokud mu ho správce nepřidá.";
    state.className = "warn";
    return;
  }
  var searchEl = document.getElementById("projectSearch");
  var statusEl = document.getElementById("projectStatusFilter");
  var visible = products.filter(function (prod) {
    return projectMatchesFilter(prod,
      searchEl ? searchEl.value : "", statusEl ? statusEl.value : "");
  });
  var favs = favoriteProjects(); var recent = recentProjects();
  // Desítky projektů: statistiky a oblíbené přes Map/Set místo
  // opakovaného filter/indexOf pro každou kartu (O(n^2)) a
  // karty se vkládají najednou přes fragment.
  var statsById = {};
  byProduct.forEach(function (r) { statsById[r.productId] = r; });
  var favSet = {};
  favs.forEach(function (id) { favSet[id] = true; });
  visible.sort(function (a, b) {
    var fa = favs.indexOf(a.productId), fb = favs.indexOf(b.productId);
    if ((fa >= 0) !== (fb >= 0)) return fa >= 0 ? -1 : 1;
    var ra = recent.indexOf(a.productId), rb = recent.indexOf(b.productId);
    if ((ra >= 0) !== (rb >= 0)) return ra >= 0 ? -1 : 1;
    if (ra >= 0 && rb >= 0 && ra !== rb) return ra - rb;
    return String(a.name).localeCompare(String(b.name), "cs");
  });
  state.textContent = visible.length === products.length
    ? (products.length === 1
      ? "Jeden projekt. Otevřete ho tlačítkem na kartě."
      : "Projektů: " + products.length + ". Každý se ovládá samostatně.")
    : "Zobrazeno " + visible.length + " z " + products.length +
      " projektů podle hledání a filtru stavu.";
  state.className = "muted";
  if (!visible.length) {
    box.appendChild(el("p",
      "Žádný projekt neodpovídá hledání a filtru stavu. Zkuste jiný text nebo všechny stavy.",
      "muted"));
    return;
  }
  var fragment = document.createDocumentFragment();
  visible.forEach(function (prod) {
    var stats = statsById[prod.productId] || {};
    var on = (prod.features || []).filter(function (f) { return f.enabled; }).length;
    var archived = prod.status === "archived";
    var prepared = prod.status === "prepared";
    var card = el("div", null, "projectcard" + (archived ? " archived" : ""));
    var head = el("div", null, "phead");
    var title = el("h3", prod.name + " ");
    title.appendChild(el("span",
      archived ? "archivovaný" : prepared ? "připravený — neaktivní" : "aktivní",
      "badge " + (archived ? "archived" : prepared ? "prepared" : "active")));
    head.appendChild(title);
    var isFav = Boolean(favSet[prod.productId]);
    var fav = el("button", isFav ? "★" : "☆", "favbtn"); fav.type = "button";
    fav.setAttribute("aria-pressed", isFav ? "true" : "false");
    fav.setAttribute("aria-label", (isFav ? "Odebrat z oblíbených: " : "Přidat do oblíbených: ") + prod.name);
    fav.addEventListener("click", function () { toggleFavorite(prod.productId); });
    head.appendChild(fav);
    card.appendChild(head);
    card.appendChild(el("div", prod.productId, "pid"));
    if (prod.description) card.appendChild(el("div", prod.description, "pdesc"));
    card.appendChild(el("div",
      "Instalací " + (stats.installationsTotal == null ? "—" : stats.installationsTotal) +
      " · aktivních 30 dní " + (stats.installationsActive30d == null ? "—" : stats.installationsActive30d) +
      " · funkcí " + on + "/" + (prod.features || []).length,
      "pstats"));
    var conn = connectionState(stats);
    var connRow = el("div");
    connRow.appendChild(el("span", conn.label, conn.cls));
    if (stats.apiKeysUnused) connRow.appendChild(el("span",
      " " + stats.apiKeysUnused + "× klíč bez použití přes 30 dní", "badge prepared"));
    card.appendChild(connRow);
    if (archived) card.appendChild(el("div",
      "Nelze otevřít ani měnit. Obnovení je v detailu.", "muted"));
    if (prepared) card.appendChild(el("div",
      "Projekt veřejně je neaktivní do výslovné aktivace v detailu.", "muted"));
    var row = el("div", null, "row");
    var btn = el("button",
      archived ? "Archivovaný — nelze otevřít" : "Otevřít projekt", "primary");
    btn.type = "button";
    btn.disabled = archived;
    btn.setAttribute("aria-label", archived
      ? "Projekt " + prod.name + " je archivovaný a nelze ho otevřít"
      : "Otevřít projekt " + prod.name);
    btn.addEventListener("click", function () { openProject(prod.productId); });
    row.appendChild(btn);
    row.appendChild(detailButton("Detail a členství", function () {
      openProjectDetail(prod);
    }));
    card.appendChild(row);
    fragment.appendChild(card);
  });
  box.appendChild(fragment);
}

function applyConfirmedFeature(productId, feature) {
  products.forEach(function (p) {
    if (p.productId !== productId) return;
    p.features = p.features.map(function (f) { return f.key === feature.key ? feature : f; });
  });
}
// ---- Etapa 5: dialog citlivé funkce s dopady ----
// Citlivý přepínač nejde změnit bez výslovného potvrzení
// v dialogu, který říká rozsah (jen tento projekt), dopady,
// výchozí stav a audit. Zrušení, Esc i klik mimo dialog nic
// nemění. Server navíc dál vyžaduje confirm:true (409 bez něj)
// a změna se po uložení ověřuje zpětným čtením níže.
var featureConfirmState = null;
function featureImpacts(p, f, next) {
  var impacts = [];
  if (f.description) impacts.push(f.description);
  impacts.push("Rozsah: jen projekt " + p.name + " (" + p.productId +
    ") a všechny jeho instalace. Neplatí globálně, pro jiný projekt ani pro jednotlivou licenci či instalaci.");
  impacts.push("Stav se změní z \u201e" + (f.enabled ? "zapnuto" : "vypnuto") +
    "\u201c na \u201e" + (next ? "zapnuto" : "vypnuto") + "\u201c; výchozí stav funkce je \u201e" +
    (f.defaultEnabled ? "zapnuto" : "vypnuto") + "\u201c" +
    (next === Boolean(f.defaultEnabled)
      ? " (návrat k výchozímu stavu)."
      : " (stav nad výchozím nastavením)."));
  impacts.push("Aplikace si přepínače obnoví při startu, návratu do popředí a každých 15 minut; už otevřená aplikace změnu nemusí vidět okamžitě.");
  impacts.push("Změna se zapíše do auditu (kdo, kdy, z čeho na co, verze) a po uložení se ověří zpětným čtením ze serveru. Při souběžné změně platí potvrzený stav serveru.");
  if (f.key === "freeCall" && next) {
    impacts.push("Volný hovor je generativní AI mimo scénáře a výchozí vypnutý do odborné revize a retestu. Zapnutí samo neruší verdikt BLOCKED pro veřejnou betu ani odbornou a právní revizi.");
  }
  if (f.key === "safetyExit" && next) {
    impacts.push("Bezpečnostní východ je citlivá brána tréninku a výchozí vypnutý do odborné revize. Zapnutí samo neruší verdikt BLOCKED pro veřejnou betu.");
  }
  if (f.key === "serverAi") {
    impacts.push(next
      ? "Serverová AI znamená, že data hovoru odcházejí ze zařízení na server."
      : "Vypnutím serverové AI přestane AI dispečer přes server odpovídat; scénáře bez AI tím nejsou dotčené.");
  }
  if (f.key === "sofieChat" && next) {
    impacts.push("Chat se Sofií se na webu ukáže jen tehdy, když je zároveň zapnutý i přepínač v backendu (AND); AI odpovědi navíc vyžadují zapnutou serverovou AI.");
  }
  if (f.key === "registration" && !next) {
    impacts.push("Vypnutím registrace nepůjde zakládat nové účty rodičů; stávající účty zůstávají.");
  }
  return impacts;
}
function closeFeatureConfirmDialog() {
  var dialog = document.getElementById("featureConfirmDialog");
  featureConfirmState = null;
  if (dialog && dialog.open) dialog.close();
}
function openFeatureConfirmDialog(p, f, next) {
  var dialog = document.getElementById("featureConfirmDialog");
  featureConfirmState = { p: p, f: f, next: next };
  document.getElementById("featureConfirmTitle").textContent =
    (next ? "Zapnout" : "Vypnout") + " citlivou funkci \u201e" + f.name + "\u201c?";
  document.getElementById("featureConfirmText").textContent =
    "Funkce " + f.key + " projektu " + p.name + " je citlivá. " +
    "Bez potvrzení v tomto dialogu se nic nezmění; zrušení nechá potvrzený stav ze serveru.";
  var list = document.getElementById("featureConfirmImpacts");
  list.textContent = "";
  featureImpacts(p, f, next).forEach(function (text) {
    list.appendChild(el("li", text));
  });
  var ack = document.getElementById("featureConfirmAck");
  ack.checked = false;
  var ok = document.getElementById("featureConfirmOk");
  ok.disabled = true;
  ok.textContent = next ? "Potvrdit zapnutí" : "Potvrdit vypnutí";
  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
  dialog.scrollTop = 0;
  ack.focus({ preventScroll: true });
}
function initFeatureConfirmDialog() {
  var dialog = document.getElementById("featureConfirmDialog");
  if (!dialog || dialog.dataset.ready) return;
  dialog.dataset.ready = "1";
  var ack = document.getElementById("featureConfirmAck");
  var ok = document.getElementById("featureConfirmOk");
  ack.addEventListener("change", function () { ok.disabled = !ack.checked; });
  document.getElementById("featureConfirmCancel")
    .addEventListener("click", closeFeatureConfirmDialog);
  dialog.addEventListener("cancel", function () { featureConfirmState = null; });
  dialog.addEventListener("click", function (ev) {
    if (ev.target === dialog) closeFeatureConfirmDialog();
  });
  ok.addEventListener("click", function () {
    if (!featureConfirmState || !ack.checked) return;
    var state = featureConfirmState;
    closeFeatureConfirmDialog();
    if (detailState && detailState.kind === "feature") closeDetail();
    performToggleFeature(state.p, state.f, true);
  });
}
function toggleFeature(p, f) {
  var pk = pendingKey(p.productId, f.key);
  if (pending[pk]) return;
  var next = !f.enabled;
  if (f.sensitive) {
    initFeatureConfirmDialog();
    openFeatureConfirmDialog(p, f, next);
    return;
  }
  performToggleFeature(p, f, false);
}
function performToggleFeature(p, f, confirmFlag) {
  var pk = pendingKey(p.productId, f.key);
  if (pending[pk]) return;
  var next = !f.enabled;
  pending[pk] = { next: next };
  setMsg("Ukládám změnu funkce " + f.name + "…", "");
  renderFeatures();
  api("v1/admin/products/" + encodeURIComponent(p.productId) +
      "/features/" + encodeURIComponent(f.key), {
    method: "POST",
    body: JSON.stringify({
      enabled: next, confirm: confirmFlag,
      expectedEnabled: f.enabled, expectedVersion: f.version
    })
  }).then(function (data) {
    delete pending[pk];
    // Potvrzený stav bereme z odpovědi serveru, ne z kliknutí.
    if (data.feature) applyConfirmedFeature(p.productId, data.feature);
    lastSyncAt = new Date(); syncStale = false;
    renderFeatures(); renderSync();
    setMsg("Uloženo a potvrzeno serverem: " + f.name + " je " +
      (data.feature && data.feature.enabled ? "zapnuto" : "vypnuto") +
      " (" + lastSyncAt.toLocaleTimeString("cs-CZ") + ").", "ok");
    // Ověření zpětným čtením: rozpor = varování + server vyhrává.
    return api("v1/admin/products").then(function (fresh) {
      var fp = fresh.products.filter(function (x) { return x.productId === p.productId; })[0];
      var ff = fp && fp.features.filter(function (x) { return x.key === f.key; })[0];
      products = fresh.products;
      lastSyncAt = new Date(); syncStale = false;
      renderFeatures(); renderSync(); loadAudit();
      if (ff && data.feature &&
          (ff.enabled !== data.feature.enabled || ff.version !== data.feature.version)) {
        setMsg("Pozor, rozpor: stav funkce " + f.name +
          " se mezitím změnil (souběžná změna). Zobrazen je potvrzený stav ze serveru: " +
          (ff.enabled ? "zapnuto" : "vypnuto") + ".", "err");
      }
    }).catch(function () {
      syncStale = true; renderSync();
      setMsg("Změna funkce " + f.name + " byla uložena, ale ověření zpětným čtením se nezdařilo. Obnovte stránku.", "err");
    });
  }).catch(function (e) {
    // Rollback: neuložená změna mizí, platí potvrzený stav.
    delete pending[pk];
    if (e.data && e.data.feature) applyConfirmedFeature(p.productId, e.data.feature);
    renderFeatures();
    if (e.data && e.data.error === "feature_conflict") {
      lastSyncAt = new Date(); syncStale = false; renderSync();
      setMsg("Pozor, rozpor: funkci " + f.name +
        " mezitím změnil jiný administrátor. Vaše změna se neuložila; zobrazen je potvrzený stav ze serveru.", "err");
      load();
    } else {
      setMsg("Chyba při ukládání funkce " + f.name + ": " + e.message +
        ". Změna se neuložila, platí předchozí potvrzený stav.", "err");
    }
  });
}
function renderFeatures() {
  var box = document.getElementById("features");
  box.textContent = "";
  if (!currentProject) {
    box.appendChild(el("p", "Nejdřív vyberte projekt na hlavní stránce.", "muted"));
  }
  products.filter(function (p) { return p.productId === currentProject; })
    .forEach(function (p) {
      box.appendChild(el("h3", "Funkce projektu " + p.name));
      if (!p.features.length) { box.appendChild(el("p", "Žádné funkce.", "muted")); return; }
      p.features.forEach(function (f) {
        var pk = pendingKey(p.productId, f.key);
        var pend = pending[pk];
        var shown = pend ? pend.next : f.enabled;
        var row = el("div", null, "feature" + (pend ? " pending" : ""));
        var grow = el("div", null, "grow");
        var name = el("div", null, "name");
        name.appendChild(document.createTextNode(f.name + " "));
        if (f.sensitive) name.appendChild(el("span", "citlivá", "badge sensitive"));
        if (pend) name.appendChild(el("span", " neuložená změna", "badge pending"));
        grow.appendChild(name);
        if (f.description) grow.appendChild(el("div", f.description, "desc"));
        grow.appendChild(el("div",
          "Rozsah: jen tento projekt" +
          (f.sensitive ? " · změna jen po potvrzení s dopady" : ""), "desc"));
        grow.appendChild(el("div",
          "Potvrzený stav: " + (f.enabled ? "zapnuto" : "vypnuto") +
          " · verze " + (f.version == null ? "—" : f.version) +
          (f.updatedAt ? " · poslední změna " + fmtDate(f.updatedAt) : ""),
          "desc"));
        var state = el("span",
          pend ? "Ukládám…" : (shown ? "Zapnuto" : "Vypnuto"),
          "state " + (shown ? "on" : "off"));
        var btn = el("button", null, "switch");
        btn.type = "button";
        btn.disabled = Boolean(pend) || loading;
        btn.setAttribute("role", "switch");
        btn.setAttribute("aria-checked", shown ? "true" : "false");
        btn.setAttribute("aria-label", f.name + ": potvrzený stav " +
          (f.enabled ? "zapnuto" : "vypnuto") +
          (pend ? ", změna se ukládá" : (f.enabled ? ", vypnout" : ", zapnout")));
        btn.addEventListener("click", function () { toggleFeature(p, f); });
        row.appendChild(grow); row.appendChild(state);
        row.appendChild(detailButton("Detail", function () {
          openFeatureDetail(p, f);
        }));
        row.appendChild(btn);
        box.appendChild(row);
      });
    });
  document.getElementById("featuresBox").dataset.ready = "1"; showCategory(currentCategory, true);
  renderSync();
  if (typeof renderSensitiveFeatures === "function") renderSensitiveFeatures();
}
function renderAudit(entries) {
  var list = document.getElementById("featureAudit");
  list.textContent = "";
  var rows = (entries || []).filter(function (a) { return a.action === "feature_toggled" && a.productId === currentProject; }).slice(0, 20);
  if (!rows.length) { list.appendChild(el("li", "Zatím žádná změna přepínače.", "muted")); return; }
  rows.forEach(function (a) {
    var d = a.detail || {};
    list.appendChild(el("li",
      fmtDate(a.createdAt) + " · " + (a.productId || "") + " · " + (a.featureKey || "") +
      ": " + (d.from ? "zapnuto" : "vypnuto") + " \u2192 " + (d.to ? "zapnuto" : "vypnuto") +
      (d.version ? " (verze " + d.version + ")" : "")));
  });
}
function loadAudit() {
  return api("v1/admin/audit?limit=100")
    .then(function (data) { renderAudit(data.audit); })
    .catch(function () { /* audit je doplněk, chyba nesmí skrýt přepínače */ });
}

var installationsCache = [];
function renderInstallations(list) {
  list = (list || []).filter(function (i) { return i.productId === currentProject; });
  installationsCache = list;
  var needle = (document.getElementById("installationSearch").value || "").trim().toLowerCase();
  var statusFilter = document.getElementById("installationStatus").value;
  if (needle || statusFilter) {
    list = list.filter(function (i) {
      if (statusFilter && i.status !== statusFilter) return false;
      if (!needle) return true;
      return [i.licenseId, i.productId, i.edition, i.status, i.appVersion, i.platform, i.country,
        (i.usageTypes || []).join(" ")].join(" ").toLowerCase().indexOf(needle) >= 0;
    });
  }
  var labels = ["License ID", "Produkt", "Edice", "Stav", "Verze", "Platforma", "Země", "Typ užívání", "První vidění", "Naposledy"];
  var rows = document.getElementById("rows");
  rows.textContent = "";
  list.forEach(function (i) {
    var tr = document.createElement("tr");
    var values = [i.licenseId, i.productId, i.edition, null, i.appVersion || "—",
     i.platform || "—", i.country || "—", (i.usageTypes || []).join(", ") || "—",
     fmtDate(i.firstSeenAt), fmtDate(i.lastSeenAt)];
    values.forEach(function (v, idx) {
      var td = el("td", v == null ? null : String(v), idx === 0 ? "id" : null);
      td.setAttribute("data-label", labels[idx]);
      if (v == null) td.appendChild(el("span", i.status, "pill" + (i.status === "revoked" ? " revoked" : "")));
      tr.appendChild(td);
    });
    var td = el("td", null, "action");
    var btn = el("button", i.status === "revoked" ? "Obnovit" : "Zneplatnit", i.status === "revoked" ? null : "danger");
    btn.type = "button";
    btn.addEventListener("click", function () {
      var action = i.status === "revoked" ? "restore" : "revoke";
      if (action === "revoke" && !window.confirm("Zneplatnit tento licenční klíč?")) return;
      api("v1/admin/installations/" + encodeURIComponent(i.licenseId) + "/" + action,
        { method: "POST", body: "{}" })
        .then(load).catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
    });
    td.appendChild(detailButton("Detail", function () {
      openInstallationDetail(i);
    }));
    td.appendChild(btn); tr.appendChild(td);
    rows.appendChild(tr);
  });
  document.getElementById("count").textContent = list.length
    ? "Zobrazeno: " + list.length + " z " + installationsCache.length
    : (installationsCache.length ? "Žádná instalace neodpovídá filtru." : "Zatím žádné instalace.");
  document.getElementById("installationsBox").dataset.ready = "1"; showCategory(currentCategory, true);
}



// ---- Společný detailní vzor (etapa 3, 15. 12. 2026) ----
// Jeden vzor pro licenci, instalaci, uživatele, tiket, funkci
// i projekt: drobečky (Projekty › projekt › sekce › detail),
// akce, pole, případné vlákno/členství a historie z auditu.
// Inline akce v seznamech zůstávají jako zkratky; detail je
// místo pro celý kontext. Na mobilu bez horizontálního posunu.
var detailState = null;
var ownScope = null;
var ownEmail = "";
function auditEntryText(a) {
  var d = a.detail || {};
  var parts = [a.action];
  if (a.productId) parts.push(a.productId);
  if (a.featureKey) parts.push(a.featureKey);
  if (a.licenseId) parts.push(a.licenseId);
  if (d.actor) parts.push(d.actor);
  if (d.email) parts.push(d.email);
  if (d.target) parts.push(d.target);
  if (a.action === "feature_toggled") {
    parts.push((d.from ? "zapnuto" : "vypnuto") + " \u2192 " +
      (d.to ? "zapnuto" : "vypnuto"));
  }
  return parts.join(" · ");
}
function controlHistory(params) {
  var q = new URLSearchParams(params || {});
  q.set("limit", "100");
  return api("v1/admin/audit?" + q.toString()).then(function (data) {
    return (data.audit || []).map(function (a) {
      return { createdAt: a.createdAt, text: auditEntryText(a) };
    });
  });
}
function backendHistory(query, match) {
  var q = new URLSearchParams({ limit: "100" });
  if (query) q.set("q", query);
  return api("v1/admin/sam/audit?" + q.toString()).then(function (data) {
    return (data.audit || []).filter(function (a) {
      return !match || match(a);
    }).map(function (a) {
      var detail = typeof a.detail === "string" ? a.detail : "";
      return {
        createdAt: a.createdAt,
        text: [a.actor, a.action, a.target, detail].filter(Boolean).join(" · ")
      };
    });
  });
}
function mergedHistory(loaders) {
  return Promise.all(loaders.map(function (fn) {
    return fn().catch(function () { return []; });
  })).then(function (lists) {
    var all = [];
    lists.forEach(function (list) { all = all.concat(list); });
    all.sort(function (a, b) {
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
    return all.slice(0, 50);
  });
}
function detailActionButton(action) {
  var b = el("button", action.label, action.cls || null);
  b.type = "button";
  if (action.disabled) b.disabled = true;
  if (action.fn) b.addEventListener("click", action.fn);
  return b;
}
function closeDetail() {
  var box = document.getElementById("detailBox");
  if (box) box.hidden = true;
  var category = detailState && detailState.category;
  detailState = null;
  showCategory(category || currentCategory);
  window.scrollTo(0, 0);
}
function openDetail(opts) {
  detailState = opts;
  document.querySelectorAll("[data-section]").forEach(function (sec) {
    sec.hidden = true;
  });
  var box = document.getElementById("detailBox");
  box.hidden = false;
  var crumbs = document.getElementById("detailCrumbs");
  crumbs.textContent = "";
  var home = el("button", "Projekty"); home.type = "button";
  home.addEventListener("click", function () { detailState = null; goHome(); });
  crumbs.appendChild(home);
  var projectId = opts.projectId || currentProject;
  if (projectId) {
    crumbs.appendChild(el("span", "›"));
    crumbs.appendChild(el("span", projectName(projectId)));
  }
  if (opts.category && opts.category !== "projekty") {
    crumbs.appendChild(el("span", "›"));
    var back = el("button", CATEGORY_LABELS[opts.category] || opts.category);
    back.type = "button";
    back.addEventListener("click", closeDetail);
    crumbs.appendChild(back);
  }
  crumbs.appendChild(el("span", "›"));
  crumbs.appendChild(el("span", opts.kindLabel || "Detail", "here"));
  document.getElementById("detailTitle").textContent = opts.title;
  document.getElementById("detailSubtitle").textContent = opts.subtitle || "";
  var actions = document.getElementById("detailActions");
  actions.textContent = "";
  var backBtn = el("button", opts.backLabel || "← Zpět na seznam");
  backBtn.type = "button";
  backBtn.addEventListener("click", closeDetail);
  actions.appendChild(backBtn);
  (opts.actions || []).forEach(function (action) {
    actions.appendChild(detailActionButton(action));
  });
  var fields = document.getElementById("detailFields");
  fields.textContent = "";
  (opts.fields || []).forEach(function (pair) {
    fields.appendChild(el("dt", pair[0]));
    fields.appendChild(el("dd", pair[1] == null || pair[1] === "" ? "—" : String(pair[1])));
  });
  var extra = document.getElementById("detailExtra");
  extra.textContent = "";
  if (typeof opts.extra === "function") opts.extra(extra);
  else if (opts.extra) extra.appendChild(opts.extra);
  var historyState = document.getElementById("detailHistoryState");
  var historyList = document.getElementById("detailHistory");
  historyList.textContent = "";
  historyState.textContent = "Načítám historii z auditu…";
  historyState.className = "muted";
  var loaders = opts.history || [];
  mergedHistory(loaders).then(function (entries) {
    if (detailState !== opts) return;
    historyList.textContent = "";
    if (!entries.length) {
      historyState.textContent = "V auditu zatím není záznam k této entitě.";
      return;
    }
    historyState.textContent = "Záznamů v historii: " + entries.length +
      " (nejnovější první, bez obsahu zpráv a tajemství).";
    entries.forEach(function (entry) {
      var li = el("li");
      li.appendChild(el("div", entry.text));
      li.appendChild(el("div", fmtDate(entry.createdAt), "when"));
      historyList.appendChild(li);
    });
  }).catch(function () {
    if (detailState !== opts) return;
    historyState.textContent = "Historii z auditu se nepodařilo načíst.";
    historyState.className = "warn";
  });
  // Detail je pod panelem účtu/hledání; na mobilu musí být
  // vidět hned, ne až po odscrollování hlavičky.
  box.scrollIntoView();
}
function detailButton(label, fn) {
  var b = el("button", label || "Detail");
  b.type = "button";
  b.addEventListener("click", fn);
  return b;
}

// Detail projektu + členství (etapa 2) ve vzoru etapy 3.
function renderProjectMembers(box, productId) {
  box.appendChild(el("h3", "Členství a oprávnění k projektu"));
  var state = el("p", "Načítám členství…", "muted");
  box.appendChild(state);
  api("v1/admin/projects/" + encodeURIComponent(productId) + "/members")
    .then(function (data) {
      state.remove();
      if (data.restrictedView) {
        box.appendChild(el("p",
          "Členů s přístupem k projektu: " + data.memberCount +
          ", čekajících pozvánek: " + data.pendingInviteCount +
          ". Váš účet: " + data.own.email +
          " (omezený administrátor). E-maily ostatních členů vidí jen neomezený administrátor.",
          "muted"));
        return;
      }
      var list = el("ul", null, "memberlist");
      (data.members || []).forEach(function (m) {
        list.appendChild(el("li",
          m.email + " · " +
          (m.projectScope === "all"
            ? "neomezený administrátor (všechny projekty)"
            : "omezený administrátor (jen vybrané projekty)") +
          " · poslední přihlášení: " +
          (m.lastLoginAt ? fmtDate(m.lastLoginAt) : "zatím žádné")));
      });
      if (!(data.members || []).length) {
        list.appendChild(el("li", "Žádný člen.", "muted"));
      }
      box.appendChild(list);
      if ((data.pendingInvites || []).length) {
        box.appendChild(el("h4", "Čekající pozvánky k projektu"));
        var invites = el("ul", null, "memberlist");
        data.pendingInvites.forEach(function (i) {
          invites.appendChild(el("li",
            i.email + " · pozval " + (i.invitedBy || "—") +
            " · platí do " + fmtDate(i.expiresAt)));
        });
        box.appendChild(invites);
      }
    })
    .catch(function (e) {
      state.textContent = "Členství se nepodařilo načíst: " +
        ((e.data && e.data.message) || e.message);
      state.className = "warn";
    });
}
function openProjectDetail(prod) {
  var archived = prod.status === "archived";
  var prepared = prod.status === "prepared";
  var actions = [];
  actions.push({
    label: archived ? "Archivovaný projekt nelze otevřít" : "Otevřít projekt",
    cls: "primary", disabled: archived,
    fn: function () { detailState = null; openProject(prod.productId); }
  });
  if (ownScope === "all" && prepared) {
    actions.push({
      label: "Aktivovat projekt (veřejné spuštění)", cls: "primary",
      fn: function () {
        if (!window.confirm("Aktivovat projekt " + prod.name +
            "? Tím se veřejně spustí: aplikace dostane přepínače a bude si moct aktivovat instalace/licence. Aktivace patří až ke schválené verzi projektu.")) return;
        api("v1/admin/projects/" + encodeURIComponent(prod.productId) + "/activate",
          { method: "POST", body: JSON.stringify({ confirm: true }) })
          .then(function () {
            setMsg("Projekt " + prod.name + " aktivován.", "ok");
            return load();
          })
          .then(function () {
            var fresh = products.filter(function (x) {
              return x.productId === prod.productId;
            })[0];
            if (fresh) openProjectDetail(fresh);
          })
          .catch(function (e) {
            setMsg("Aktivace se nezdařila: " +
              ((e.data && e.data.message) || e.message), "err");
          });
      }
    });
  }
  if (ownScope === "all") {
    actions.push(archived ? {
      label: "Obnovit projekt",
      fn: function () {
        if (!window.confirm("Obnovit projekt " + prod.name +
            "? Půjde zase otevřít a měnit v Controlu.")) return;
        api("v1/admin/projects/" + encodeURIComponent(prod.productId) + "/restore",
          { method: "POST", body: "{}" })
          .then(function () {
            setMsg("Projekt " + prod.name + " obnoven.", "ok");
            return load();
          })
          .then(function () {
            var fresh = products.filter(function (x) {
              return x.productId === prod.productId;
            })[0];
            if (fresh) openProjectDetail(fresh);
          })
          .catch(function (e) {
            setMsg("Obnovení se nezdařilo: " +
              ((e.data && e.data.message) || e.message), "err");
          });
      }
    } : {
      label: "Archivovat projekt", cls: "danger",
      fn: function () {
        if (!window.confirm("Archivovat projekt " + prod.name +
            "? V Controlu ho nepůjde otevřít ani měnit. Data zůstanou a klientské API aplikace se nemění; obnovení je možné tady v detailu.")) return;
        api("v1/admin/projects/" + encodeURIComponent(prod.productId) + "/archive",
          { method: "POST", body: JSON.stringify({ confirm: true }) })
          .then(function () {
            setMsg("Projekt " + prod.name +
              " archivován. Data zůstávají, otevřít ho nejde.", "ok");
            if (currentProject === prod.productId) clearProject();
            viewMode = "home";
            return load();
          })
          .then(function () {
            var fresh = products.filter(function (x) {
              return x.productId === prod.productId;
            })[0];
            if (fresh) openProjectDetail(fresh);
          })
          .catch(function (e) {
            setMsg("Archivace se nezdařila: " +
              ((e.data && e.data.message) || e.message), "err");
          });
      }
    });
  }
  openDetail({
    kind: "project", kindLabel: "Detail projektu",
    category: currentProject === prod.productId ? "prehled" : "projekty",
    projectId: prod.productId,
    title: prod.name,
    subtitle: archived
      ? "Archivovaný projekt: do ovládání ho nejde otevřít a jeho data nejde měnit, data zůstávají. Název a popis jdou upravit tady v detailu."
      : prepared
        ? "Připravený projekt: veřejně neaktivní. Přepínače a oprávnění jdou nastavit předem; aplikace nedostane přepínače ani licenci, dokud projekt neomezený administrátor výslovně neaktivuje."
        : "Aktivní projekt Synthesis Controlu.",
    backLabel: currentProject === prod.productId
      ? "← Zpět na přehled projektu" : "← Zpět na výběr projektu",
    fields: [
      ["Název", prod.name],
      ["ID projektu", prod.productId],
      ["Popis", prod.description || "—"],
      ["Stav", archived ? "archivovaný od " + fmtDate(prod.archivedAt)
        : prepared ? "připravený — veřejně neaktivní" : "aktivní"],
      ["Vytvořen", fmtDate(prod.createdAt)],
      ["Naposledy upraven", prod.updatedAt ? fmtDate(prod.updatedAt) : "—"],
      ["Entitlements", (prod.entitlements || []).join(", ") || "—"],
      ["Funkce zapnuté", (prod.features || []).filter(function (f) {
        return f.enabled;
      }).length + " z " + (prod.features || []).length],
      ["Instalací celkem", prod.installationsTotal == null ? "—" : prod.installationsTotal]
    ],
    actions: actions,
    extra: function (box) {
      if (ownScope === "all") {
        box.appendChild(el("h3", "Upravit projekt"));
        var form = el("form", null, "subform");
        var nameField = el("div", null, "field");
        nameField.appendChild(el("label", "Název projektu"));
        var nameInput = document.createElement("input");
        nameInput.type = "text"; nameInput.maxLength = 120;
        nameInput.value = prod.name;
        nameInput.setAttribute("aria-label", "Název projektu");
        nameField.appendChild(nameInput);
        form.appendChild(nameField);
        var descField = el("div", null, "field");
        descField.appendChild(el("label", "Popis projektu (nejvýš 500 znaků)"));
        var descInput = document.createElement("textarea");
        descInput.rows = 3; descInput.maxLength = 500;
        descInput.value = prod.description || "";
        descInput.setAttribute("aria-label", "Popis projektu");
        descField.appendChild(descInput);
        form.appendChild(descField);
        var row = el("div", null, "row");
        var save = el("button", "Uložit úpravu projektu", "primary");
        save.type = "submit";
        row.appendChild(save);
        form.appendChild(row);
        var formState = el("p", "", "");
        formState.setAttribute("role", "status");
        form.appendChild(formState);
        form.addEventListener("submit", function (ev) {
          ev.preventDefault();
          if (!nameInput.value.trim()) {
            formState.textContent = "Vyplňte název projektu.";
            formState.className = "err";
            return;
          }
          save.disabled = true;
          api("v1/admin/projects/" + encodeURIComponent(prod.productId), {
            method: "PATCH",
            body: JSON.stringify({
              name: nameInput.value.trim(),
              description: descInput.value.trim()
            })
          }).then(function () {
            setMsg("Projekt uložen a potvrzen serverem.", "ok");
            return load();
          }).then(function () {
            var fresh = products.filter(function (x) {
              return x.productId === prod.productId;
            })[0];
            if (fresh) openProjectDetail(fresh);
          }).catch(function (e) {
            save.disabled = false;
            formState.textContent = "Úpravu se nepodařilo uložit: " +
              ((e.data && e.data.message) || e.message);
            formState.className = "err";
          });
        });
        box.appendChild(form);
      } else {
        box.appendChild(el("p",
          "Název, popis a archivaci projektu mění jen neomezený administrátor.",
          "muted"));
      }
      renderProjectMembers(box, prod.productId);
    },
    history: [function () {
      return controlHistory({ productId: prod.productId });
    }]
  });
}
function openFeatureDetail(p, f) {
  openDetail({
    kind: "feature", kindLabel: "Detail funkce", category: "prepinace",
    projectId: p.productId,
    title: f.name,
    subtitle: "Funkce projektu " + p.name + (f.sensitive ? " · citlivá" : ""),
    fields: [
      ["Klíč", f.key],
      ["Popis", f.description || "—"],
      ["Potvrzený stav", f.enabled ? "zapnuto" : "vypnuto"],
      ["Výchozí stav", f.defaultEnabled ? "zapnuto" : "vypnuto"],
      ["Citlivá", f.sensitive ? "ano — změna vyžaduje potvrzení" : "ne"],
      ["Verze řádku", f.version],
      ["Poslední změna", f.updatedAt ? fmtDate(f.updatedAt) : "—"],
      ["Rozsah", "jen tento projekt (všechny jeho instalace)"]
    ],
    actions: [{
      label: f.enabled ? "Vypnout funkci" : "Zapnout funkci",
      cls: f.enabled ? "danger" : "primary",
      fn: function () {
        if (!f.sensitive) closeDetail();
        toggleFeature(p, f);
      }
    }],
    extra: function (box) {
      box.appendChild(el("h3", "Co by změna znamenala"));
      var list = el("ul", null, "checklist");
      featureImpacts(p, f, !f.enabled).forEach(function (text) {
        list.appendChild(el("li", text));
      });
      box.appendChild(list);
      box.appendChild(el("p",
        "Historie funkce níže je z auditu Controlu; každá změna citlivé funkce vyžaduje potvrzení s dopady a ověřuje se zpětným čtením.",
        "muted"));
    },
    history: [function () {
      return controlHistory({ productId: p.productId, featureKey: f.key });
    }]
  });
}
function openInstallationDetail(i) {
  openDetail({
    kind: "installation", kindLabel: "Detail instalace", category: "licence",
    projectId: i.productId,
    title: "Instalace " + i.licenseId,
    subtitle: "Pseudonymní licenční klíč bez osobních údajů dítěte.",
    fields: [
      ["License ID", i.licenseId],
      ["Projekt", projectName(i.productId) + " (" + i.productId + ")"],
      ["Edice", i.edition],
      ["Stav", i.status === "revoked" ? "zneplatněná" : "aktivní"],
      ["Verze aplikace", i.appVersion || "—"],
      ["Platforma", i.platform || "—"],
      ["Země (jen zvolená uživatelem)", i.country || "—"],
      ["Typ užívání", (i.usageTypes || []).join(", ") || "—"],
      ["První vidění", fmtDate(i.firstSeenAt)],
      ["Naposledy viděna", fmtDate(i.lastSeenAt)]
    ],
    actions: [{
      label: i.status === "revoked" ? "Obnovit licenční klíč" : "Zneplatnit licenční klíč",
      cls: i.status === "revoked" ? "primary" : "danger",
      fn: function () {
        var action = i.status === "revoked" ? "restore" : "revoke";
        if (action === "revoke" &&
            !window.confirm("Zneplatnit tento licenční klíč?")) return;
        api("v1/admin/installations/" + encodeURIComponent(i.licenseId) + "/" + action,
          { method: "POST", body: "{}" })
          .then(function () { closeDetail(); return load(); })
          .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
      }
    }],
    history: [function () {
      return controlHistory({ productId: i.productId, licenseId: i.licenseId });
    }]
  });
}
function openLicenseDetail(kind, r) {
  var isOrg = kind === "organization";
  var isLimit = kind === "profile-limit-requests";
  var title = isOrg ? r.name
    : isLimit ? "Navýšení limitu: " + r.email
    : r.organizationName;
  var fields = isOrg ? [
    ["Organizace", r.name],
    ["Typ užívání", USAGE_LABELS[r.usageType] || r.usageType],
    ["Doména", r.domain || "—"],
    ["Učitelé", r.activeTeachers + "/" + r.maxTeachers +
      " (pozvaní " + r.invitedTeachers + ")"],
    ["Profilů na učitele", r.profilesPerTeacher],
    ["Celkem až profilů", r.totalProfileLimit],
    ["AI", r.aiEnabled ? "zapnutá" : "vypnutá podle pravidel školy"],
    ["Dohled učitele u AI", r.aiSupervisionRequired ? "vyžadován" : "nevyžadován"],
    ["Aktivní souhlasy s převodem profilů", r.activeTransferConsents || 0]
  ] : isLimit ? [
    ["E-mail", r.email],
    ["Požadovaný počet profilů", r.requestedCount],
    ["Typ užívání", (r.usageTypes || []).join(", ") || "neuvedeno"],
    ["Stav", r.status],
    ["Důvod", r.reason || "—"],
    ["Podáno", fmtDate(r.createdAt)]
  ] : [
    ["Organizace", r.organizationName],
    ["Typ užívání", USAGE_LABELS[r.usageType] || r.usageType],
    ["Kontaktní e-mail", r.contactEmail],
    ["Doména", (r.emailDomain || "—") +
      (r.emailDomainType === "personal" ? " (osobní — ruční posouzení)" : " (školní/organizační)")],
    ["Ověření e-mailu", r.emailVerifiedAt ? "ověřený" : "NEOVĚŘENÝ"],
    ["Stav", r.status],
    ["Poznámka", r.note || "—"],
    ["Podáno", fmtDate(r.createdAt)]
  ];
  var actions = [];
  if (!isOrg && r.status === "pending" && isLimit) {
    actions.push({
      label: "Schválit zdarma", cls: "primary",
      fn: function () {
        closeDetail();
        decideSamLicense("profile-limit-requests", r.id, "approved");
      }
    });
  }
  if (!isOrg && r.status === "pending") {
    actions.push({
      label: "Zamítnout", cls: "danger",
      fn: function () {
        closeDetail();
        decideSamLicense(kind, r.id, "rejected");
      }
    });
  }
  openDetail({
    kind: "license", kindLabel: isOrg ? "Detail licence organizace" : "Detail licence",
    category: "licence", projectId: SAM_PROJECT,
    title: title,
    subtitle: "Licence Bezpečně se Samem, vše zdarma. Rozhodnutí se audituje bez obsahu zpráv.",
    fields: fields,
    actions: actions,
    extra: function (box) {
      if (isOrg || isLimit || r.status !== "pending") return;
      box.appendChild(el("h3", "Schválení licence"));
      var form = el("form", null, "subform");
      var grid = el("div", null, "formgrid");
      var teachers = document.createElement("input");
      teachers.type = "number"; teachers.min = "1"; teachers.max = "500";
      teachers.value = "10";
      teachers.setAttribute("aria-label", "Počet učitelů");
      var perTeacher = document.createElement("input");
      perTeacher.type = "number"; perTeacher.min = "1"; perTeacher.max = "500";
      perTeacher.value = "30";
      perTeacher.setAttribute("aria-label", "Profilů na učitele");
      var f1 = el("div", null, "field");
      f1.appendChild(el("label", "Počet učitelů"));
      f1.appendChild(teachers);
      var f2 = el("div", null, "field");
      f2.appendChild(el("label", "Profilů na učitele"));
      f2.appendChild(perTeacher);
      grid.appendChild(f1); grid.appendChild(f2);
      form.appendChild(grid);
      var row = el("div", null, "row");
      var approve = el("button", "Schválit zdarma", "primary");
      approve.type = "submit";
      row.appendChild(approve);
      form.appendChild(row);
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var extra = {
          maxTeachers: Number(teachers.value),
          profilesPerTeacher: Number(perTeacher.value)
        };
        if (r.emailDomainType === "personal") {
          if (!window.confirm("Žádost je z osobního e-mailu, ne ze školní domény. Opravdu schválit po ručním posouzení?")) return;
          extra.confirmPersonalEmail = true;
        }
        closeDetail();
        decideSamLicense("license-requests", r.id, "approved", extra);
      });
      box.appendChild(form);
    },
    history: [
      function () {
        return isOrg ? Promise.resolve([])
          : controlHistory({ productId: SAM_PROJECT, target: kind + "/" + r.id });
      },
      function () {
        var q = isOrg ? r.name : (r.contactEmail || r.email || "");
        return backendHistory(q, function (a) {
          var text = [a.target, a.detail].join(" ");
          return text.indexOf(String(r.id)) >= 0 || (q && text.indexOf(q) >= 0);
        });
      }
    ]
  });
}
function openUserDetail(u) {
  var nextRole = u.role === "admin" ? "user" : "admin";
  openDetail({
    kind: "user", kindLabel: "Detail uživatele", category: "uzivatele",
    projectId: SAM_PROJECT,
    title: u.email,
    subtitle: "Účet dospělého v mezích RBAC. Dětské profily, hovory ani trezor tu nejsou.",
    fields: [
      ["E-mail", u.email],
      ["Role", u.role === "admin" ? "administrátor" : "uživatel"],
      ["Ověření e-mailu", u.emailVerified ? "ověřený" : "neověřený"],
      ["Typ užívání", (u.usageTypes || []).join(", ") || "neuvedeno"],
      ["Dobrovolnická role", u.volunteerRole || "—"],
      ["Účet od", fmtDate(u.createdAt)]
    ],
    actions: [{
      label: nextRole === "admin"
        ? "Povýšit na administrátora" : "Snížit na uživatele",
      cls: nextRole === "admin" ? "primary" : "danger",
      fn: function () {
        if (!window.confirm("Opravdu změnit roli účtu " + u.email + " na " +
            (nextRole === "admin" ? "administrátor" : "uživatel") + "?")) return;
        api("v1/admin/sam/users/" + u.id + "/role", {
          method: "POST",
          body: JSON.stringify({ role: nextRole, confirm: true })
        }).then(function () {
          setSectionMsg("usersState", "Role účtu " + u.email + " uložena a auditována.", "ok");
          closeDetail(); loadUsers(); loadSamOverview();
        }).catch(function (e) {
          setMsg("Chyba: " + ((e.data && e.data.error) || e.message), "err");
        });
      }
    }],
    history: [
      function () {
        return controlHistory({ productId: SAM_PROJECT, target: "users/" + u.id + "/role" });
      },
      function () {
        return backendHistory(u.email, function (a) {
          var text = [a.target, a.detail, a.actor].join(" ");
          return text.indexOf("user:" + u.id) >= 0 || text.indexOf(u.email) >= 0;
        });
      }
    ]
  });
}
function openTicketDetail(t) {
  openDetail({
    kind: "ticket", kindLabel: "Detail ticketu", category: "tickety",
    projectId: SAM_PROJECT,
    title: "Ticket #" + t.id,
    subtitle: "Soukromá pošta od dospělého odesílatele, nikdy se nezveřejňuje. Odpověď jde jen odesílateli přes systém.",
    fields: [
      ["Odesílatel", t.name || "Uživatel"],
      ["E-mail", t.email || "smazán po vyřízení"],
      ["Kategorie", t.category],
      ["Stav", TICKET_STATUS_LABELS[t.status] || t.status],
      ["Řešitel", t.assignedEmail ||
        (t.assignedTo == null ? "nepřiřazeno" : "účet " + t.assignedTo)],
      ["Vytvořen", fmtDate(t.createdAt)],
      ["Vyřízen", t.resolvedAt ? fmtDate(t.resolvedAt) : "—"]
    ],
    actions: [{
      label: "Smazat ticket", cls: "danger",
      fn: function () {
        if (!window.confirm("Opravdu smazat celý ticket #" + t.id + " včetně vlákna?")) return;
        api("v1/admin/sam/tickets/" + t.id, {
          method: "DELETE", body: JSON.stringify({ confirm: true })
        }).then(function () {
          setSectionMsg("ticketsState", "Ticket #" + t.id + " smazán.", "ok");
          closeDetail(); loadTickets(); loadSamOverview();
        }).catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
      }
    }],
    extra: function (box) {
      // Administrátorské přiřazení jinému řešiteli (etapa 4).
      // Seznam i uložení ověřuje backend: jen ověřený dospělý
      // účet s účinným tickets.read vč. školení a ověření
      // totožnosti. Přiřazení nic neposílá; odpověď jde jen
      // dospělému odesílateli přes systém z plochy dobrovolníka.
      box.appendChild(el("h3", "Přiřazení řešitele"));
      box.appendChild(el("p",
        "Řešitelem může být jen ověřený dospělý účet s účinným oprávněním tickets.read (moderátor/administrátor dobrovolníků nebo systémový administrátor, vč. platného školení a ověření totožnosti). Přiřazení samo nic neposílá odesílateli ani dítěti; odpověď jde jen dospělému odesílateli přes systém podle oprávnění tickets.reply.",
        "muted"));
      var assignForm = el("form", null, "subform");
      var assignRow = el("div", null, "row");
      var assignSelect = document.createElement("select");
      assignSelect.setAttribute("aria-label", "Řešitel ticketu " + t.id);
      var noneOption = el("option", "Nepřiřazeno");
      noneOption.value = "";
      if (t.assignedTo == null) noneOption.selected = true;
      assignSelect.appendChild(noneOption);
      var assignSave = el("button", "Uložit přiřazení", "primary");
      assignSave.type = "submit";
      assignSave.disabled = t.status === "resolved";
      assignRow.appendChild(assignSelect);
      assignRow.appendChild(assignSave);
      assignForm.appendChild(assignRow);
      var assignState = el("p", t.status === "resolved"
        ? "Vyřízený ticket už nejde přiřadit."
        : "Načítám oprávněné řešitele…", "muted");
      assignState.setAttribute("role", "status");
      assignForm.appendChild(assignState);
      assignForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        assignSave.disabled = true;
        api("v1/admin/sam/tickets/" + t.id + "/assign", {
          method: "POST",
          body: JSON.stringify({
            assigneeId: assignSelect.value === "" ? null : Number(assignSelect.value)
          })
        }).then(function (data) {
          var updated = data.ticket || {};
          setSectionMsg("ticketsState",
            "Ticket #" + t.id + (updated.assignedEmail
              ? " přiřazen řešiteli " + updated.assignedEmail + "."
              : " je bez řešitele."), "ok");
          closeDetail(); loadTickets(); loadSamOverview();
        }).catch(function (e) {
          assignSave.disabled = false;
          assignState.textContent = "Přiřazení se nepodařilo uložit: " +
            ((e.data && e.data.error) || e.message);
          assignState.className = "err";
        });
      });
      box.appendChild(assignForm);
      api("v1/admin/sam/ticket-assignees").then(function (data) {
        var found = false;
        (data.assignees || []).forEach(function (a) {
          var o = el("option", a.email + " · " +
            (a.accountRole === "admin" ? "systémový administrátor" : "dobrovolník: " + a.volunteerRole));
          o.value = String(a.id);
          if (t.assignedTo === a.id) { o.selected = true; found = true; }
          assignSelect.appendChild(o);
        });
        if (t.assignedTo != null && !found) {
          var current = el("option",
            "Současný řešitel " + (t.assignedEmail || ("účet " + t.assignedTo)) +
            " (už nemá účinné oprávnění)");
          current.value = String(t.assignedTo);
          current.selected = true;
          assignSelect.appendChild(current);
        }
        if (t.status !== "resolved") {
          assignState.textContent = (data.assignees || []).length
            ? "Oprávněných řešitelů: " + data.assignees.length + "."
            : "Žádný účet nemá účinné oprávnění k ticketům.";
          assignState.className = "muted";
        }
      }).catch(function (e) {
        assignState.textContent = "Řešitele se nepodařilo načíst: " +
          ((e.data && (e.data.message || e.data.error)) || e.message);
        assignState.className = "warn";
      });
      box.appendChild(el("h3", "Vlákno ticketu"));
      var thread = el("div", null, "thread");
      var first = el("div", null, "msg");
      first.appendChild(el("div",
        "Původní zpráva · " + (t.name || "Uživatel") + " · " + fmtDate(t.createdAt),
        "meta"));
      first.appendChild(el("div", t.message));
      thread.appendChild(first);
      var notes = t.notes || t.replies || [];
      if (!notes.length) {
        thread.appendChild(el("p",
          "Zatím žádná interní poznámka ani odeslaná odpověď ve vlákně. Odpovídá se z pracovní plochy dobrovolníka podle oprávnění tickets.reply.",
          "muted"));
      }
      notes.forEach(function (n) {
        var item = el("div", null, "msg " + (n.kind === "reply" ? "reply" : "note"));
        item.appendChild(el("div",
          (n.kind === "reply"
            ? "Odpověď odesílateli" + (n.emailSent ? " (e-mail odeslán)" : " (e-mail se nepodařilo odeslat)")
            : "Interní poznámka") +
          (n.authorRole ? " · role " + n.authorRole : "") +
          " · " + fmtDate(n.createdAt), "meta"));
        item.appendChild(el("div", n.body || ""));
        thread.appendChild(item);
      });
      box.appendChild(thread);
      box.appendChild(el("h3", "Stav ticketu"));
      var form = el("form", null, "subform");
      var row = el("div", null, "row");
      var select = document.createElement("select");
      select.setAttribute("aria-label", "Stav ticketu " + t.id);
      Object.keys(TICKET_STATUS_LABELS).forEach(function (key) {
        var o = el("option", TICKET_STATUS_LABELS[key]);
        o.value = key;
        if (t.status === key) o.selected = true;
        select.appendChild(o);
      });
      var save = el("button", "Uložit stav", "primary");
      save.type = "submit";
      row.appendChild(select); row.appendChild(save);
      form.appendChild(row);
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (select.value === "resolved" &&
            !window.confirm("Vyřídit ticket #" + t.id + "? E-mail odesílatele se smaže.")) return;
        api("v1/admin/sam/tickets/" + t.id + "/status", {
          method: "POST", body: JSON.stringify({ status: select.value })
        }).then(function () {
          setSectionMsg("ticketsState", "Stav ticketu #" + t.id + " uložen.", "ok");
          closeDetail(); loadTickets(); loadSamOverview();
        }).catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
      });
      box.appendChild(form);
    },
    history: [
      function () {
        return controlHistory({ productId: SAM_PROJECT, target: "tickets/" + t.id });
      },
      function () {
        return backendHistory("ticket:" + t.id, function (a) {
          return a.target === "ticket:" + t.id;
        });
      }
    ]
  });
}

var FEEDBACK_STATUS_LABELS = {
  pending: "čekající", approved: "schválený", rejected: "zamítnutý"
};
function decideFeedbackFromDetail(f, action) {
  api("v1/admin/sam/feedback/" + f.id + "/" + action, {
    method: "POST", body: "{}"
  }).then(function () {
    setSectionMsg("ticketsState",
      "Podnět #" + f.id + " vyřízen, kontakt smazán.", "ok");
    closeDetail(); loadFeedbackAdmin(); loadSamOverview();
  }).catch(function (e) {
    setSectionMsg("ticketsState", "Chyba: " + ((e.data && e.data.error) || e.message), "err");
  });
}
// Detail podnětu (etapa 4) ve společném vzoru etapy 3.
// Kontakt je vidět jen u čekajícího podnětu; po rozhodnutí ho
// backend maže a veřejně se ukáže jen schválený podnět se
// souhlasem, vždy bez kontaktu. Žádná dětská data tu nejsou.
function openFeedbackDetail(f) {
  var actions = [];
  if (f.status === "pending") {
    actions.push({
      label: "Schválit podnět", cls: "primary",
      fn: function () { decideFeedbackFromDetail(f, "approve"); }
    });
    actions.push({
      label: "Zamítnout podnět", cls: "danger",
      fn: function () { decideFeedbackFromDetail(f, "reject"); }
    });
  }
  actions.push({
    label: "Smazat podnět", cls: "danger",
    fn: function () {
      if (!window.confirm("Opravdu smazat celý podnět #" + f.id + "?")) return;
      api("v1/admin/sam/feedback/" + f.id, {
        method: "DELETE", body: JSON.stringify({ confirm: true })
      }).then(function () {
        setSectionMsg("ticketsState", "Podnět #" + f.id + " smazán.", "ok");
        closeDetail(); loadFeedbackAdmin(); loadSamOverview();
      }).catch(function (e) {
        setSectionMsg("ticketsState", "Chyba: " + e.message, "err");
      });
    }
  });
  openDetail({
    kind: "feedback", kindLabel: "Detail podnětu", category: "tickety",
    projectId: SAM_PROJECT,
    title: "Podnět #" + f.id,
    subtitle: "Podnět dospělého odesílatele. Veřejně se ukáže jen schválený podnět se souhlasem se zveřejněním, vždy bez kontaktu.",
    fields: [
      ["Stav", FEEDBACK_STATUS_LABELS[f.status] || f.status],
      ["Souhlas se zveřejněním", f.publishConsent ? "ano" : "ne — nezveřejňovat"],
      ["Kontakt", f.status === "pending"
        ? (f.contact || "neuveden")
        : "smazán po rozhodnutí"],
      ["Vytvořen", fmtDate(f.createdAt)],
      ["Rozhodnut", f.decidedAt ? fmtDate(f.decidedAt) : "—"]
    ],
    actions: actions,
    extra: function (box) {
      box.appendChild(el("h3", "Text podnětu"));
      var msg = el("div", null, "msg");
      msg.appendChild(el("div", f.text || ""));
      box.appendChild(msg);
      box.appendChild(el("p",
        f.status === "approved" && f.publishConsent
          ? "Schválený podnět se souhlasem se může ukázat veřejně, vždy bez kontaktu."
          : "Tento podnět se veřejně neukáže" +
            (f.status === "pending" ? ", dokud není schválený se souhlasem se zveřejněním." : "."),
        "muted"));
    },
    history: [
      function () {
        return controlHistory({ productId: SAM_PROJECT, target: "feedback/" + f.id });
      },
      function () {
        return backendHistory("feedback:" + f.id, function (a) {
          return a.target === "feedback:" + f.id;
        });
      }
    ]
  });
}

// ---- Dvoustupňové ovládání (Jiří 15. 12. 2026 20:50) ----
// Hlavní stránka Controlu je výběr projektu + tlačítka na
// globální nastavení pro všechny projekty. Po výběru projektu
// se ukazuje samostatné ovládání jen toho projektu; sekce
// navázané na backend Sama jen pro projekt Bezpečně se Samem.
// Globální sekce (bezpečnost/audit, nastavení systému) jdou
// otevřít z hlavní stránky i z projektu, projektový kontext
// se tím nemaže.
var SAM_PROJECT = "BEZPECNE_SE_SAMEM";
var currentProject = "";
try { currentProject = localStorage.getItem("synthesis-control-project") || ""; } catch (e) {}
var CATEGORIES = ["projekty", "prehled", "prepinace", "licence", "dobrovolnici", "uzivatele", "tickety", "statistiky", "obsah", "web", "menu", "presmerovani", "apiklice", "provoz", "bezpecnost", "agenttokeny", "nastaveni", "napoveda"];
var GLOBAL_CATEGORIES = ["provoz", "bezpecnost", "agenttokeny", "nastaveni", "napoveda"];
var SAM_CATEGORIES = ["dobrovolnici", "uzivatele", "tickety", "statistiky", "obsah", "web"];
var CATEGORY_LABELS = {
  projekty: "Projekty (weby)", prehled: "Nástěnka",
  prepinace: "Funkce a přepínače",
  licence: "Licence a instalace", dobrovolnici: "Dobrovolníci",
  uzivatele: "Uživatelé a role",
  tickety: "Podpora: tickety a podněty", statistiky: "Statistiky",
  obsah: "Obsah a aplikace", web: "Stránky a média webu", menu: "Menu webu",
  presmerovani: "Přesměrování", apiklice: "Synthesis API klíče", provoz: "Provoz a stav služeb",
  bezpecnost: "Bezpečnost a audit", agenttokeny: "Agentní tokeny konektoru",
  nastaveni: "Nastavení systému", napoveda: "Nápověda"
};
var viewMode = "home"; // "home" = výběr projektu, "project" = ovládání projektu
var currentCategory = "projekty";
function samProjectActive() { return currentProject === SAM_PROJECT; }
function projectName(productId) {
  var p = products.filter(function (x) { return x.productId === productId; })[0];
  return p ? p.name : productId;
}
function renderNav() {
  document.querySelectorAll("[data-nav]").forEach(function (n) {
    var scope = n.dataset.nav;
    n.hidden = scope === "home" ? viewMode !== "home"
      : scope === "project" ? viewMode !== "project"
      : scope === "sam" ? !(viewMode === "project" && samProjectActive())
      : scope === "nonsam" ? !(viewMode === "project" && !samProjectActive())
      : false;
  });
  var bottom = document.querySelector(".bottomnav");
  if (bottom) {
    var visible = Array.prototype.filter.call(bottom.children, function (b) {
      return !b.hidden;
    }).length;
    bottom.style.gridTemplateColumns = "repeat(" + Math.max(visible, 1) + ",1fr)";
  }
  var inProject = viewMode === "project" && Boolean(currentProject);
  var isGlobal = GLOBAL_CATEGORIES.indexOf(currentCategory) >= 0;
  var sep = document.getElementById("breadcrumbSep");
  var here = document.getElementById("breadcrumbProject");
  if (sep) sep.hidden = !(inProject || isGlobal);
  if (here) {
    here.hidden = !(inProject || isGlobal);
    here.textContent = inProject ? projectName(currentProject)
      : isGlobal ? "Globální nastavení" : "";
  }
  var sep2 = document.getElementById("breadcrumbSep2");
  var section = document.getElementById("breadcrumbSection");
  var showSection = currentCategory !== "projekty" && (inProject || isGlobal);
  if (sep2) sep2.hidden = !showSection;
  if (section) {
    section.hidden = !showSection;
    section.textContent = showSection
      ? (CATEGORY_LABELS[currentCategory] || currentCategory) : "";
  }
  var navName = document.getElementById("navProjectName");
  var navId = document.getElementById("navProjectId");
  if (navName) navName.textContent = inProject ? projectName(currentProject) : "";
  if (navId) navId.textContent = inProject ? currentProject : "";
  var title = document.getElementById("overviewTitle");
  if (title) title.textContent = inProject
    ? "Nástěnka projektu " + projectName(currentProject) : "Nástěnka projektu";
  var adminContext = document.getElementById("adminContext");
  if (adminContext) adminContext.textContent = inProject
    ? projectName(currentProject) : "Síťová administrace";
  var samExtra = document.getElementById("samOverviewExtra");
  if (samExtra) samExtra.hidden = !samProjectActive();
  var samLinks = document.getElementById("samQuicklinks");
  if (samLinks) samLinks.hidden = !samProjectActive();
  var backendAudit = document.getElementById("backendAuditWrap");
  if (backendAudit) backendAudit.hidden = !samProjectActive();
  var samSettings = document.getElementById("samSettingsWrap");
  if (samSettings) samSettings.hidden = !samProjectActive();
  ["menuProjectLabel", "redirectProjectLabel"].forEach(function (id) {
    var n = document.getElementById(id);
    if (n) n.textContent = currentProject ? projectName(currentProject) : "—";
  });
}
function showCategory(name, keepHash) {
  if (CATEGORIES.indexOf(name) < 0) name = "projekty";
  if (name !== "projekty" && GLOBAL_CATEGORIES.indexOf(name) < 0) {
    // Projektová sekce bez vybraného projektu neexistuje:
    // hlavní stránka je výběr projektu.
    if (!currentProject) name = "projekty";
    else if (SAM_CATEGORIES.indexOf(name) >= 0 && !samProjectActive()) name = "prehled";
    else viewMode = "project";
  }
  if (name === "projekty") viewMode = "home";
  currentCategory = name;
  var detailBox = document.getElementById("detailBox");
  if (detailBox && !detailState) detailBox.hidden = true;
  if (detailBox && detailState && name !== detailState.category) {
    detailBox.hidden = true;
    detailState = null;
  }
  document.querySelectorAll("[data-section]").forEach(function (sec) {
    sec.hidden = Boolean(detailState) ||
      sec.dataset.section !== name || !sec.dataset.ready ||
      (sec.dataset.project === "sam" && !samProjectActive());
  });
  renderNav();
  document.querySelectorAll(".catnav button[data-category], .bottomnav button[data-category]").forEach(function (b) {
    if (!b.hidden && b.dataset.category === name) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  if (!keepHash && location.hash !== "#" + name) {
    history.replaceState(null, "", "#" + name);
  }
}
function clearProject() {
  currentProject = "";
  try { localStorage.removeItem("synthesis-control-project"); } catch (e) {}
}
function goHome(category) {
  clearProject();
  viewMode = "home";
  showCategory(category || "projekty");
  setDrawer(false);
  window.scrollTo(0, 0);
  load();
}
function openProject(productId, category) {
  var prod = products.filter(function (x) { return x.productId === productId; })[0];
  if (prod && prod.status === "archived") {
    setMsg("Projekt " + prod.name +
      " je archivovaný a v Controlu ho nejde otevřít. Data zůstávají; obnovení je v detailu projektu.", "warn");
    openProjectDetail(prod);
    return;
  }
  detailState = null;
  currentProject = productId || "";
  try {
    if (currentProject) localStorage.setItem("synthesis-control-project", currentProject);
  } catch (e) {}
  viewMode = "project";
  recordRecentProject(currentProject);
  showCategory(category || "prehled");
  setDrawer(false);
  window.scrollTo(0, 0);
  load();
}
function setDrawer(open) {
  var sb = document.querySelector(".sidebar");
  if (sb) sb.classList.toggle("open", open);
  ["menuBtn", "bottomMenuBtn"].forEach(function (id) {
    var b = document.getElementById(id);
    if (b) { b.setAttribute("aria-expanded", open ? "true" : "false"); b.setAttribute("aria-label", open ? "Zavřít menu sekcí" : "Otevřít menu sekcí"); }
  });
}
document.querySelectorAll(".catnav button[data-category], .bottomnav button[data-category]").forEach(function (b) {
  b.addEventListener("click", function () {
    if (b.dataset.category === "projekty") { goHome(); return; }
    showCategory(b.dataset.category); setDrawer(false); window.scrollTo(0, 0);
  });
});
["backToProjects", "breadcrumbHome"].forEach(function (id) {
  var b = document.getElementById(id);
  if (b) b.addEventListener("click", function () { goHome(); });
});
document.querySelectorAll("[data-goto-global]").forEach(function (b) {
  b.addEventListener("click", function () {
    showCategory(b.dataset.gotoGlobal); window.scrollTo(0, 0);
  });
});
["menuBtn", "bottomMenuBtn"].forEach(function (id) {
  var b = document.getElementById(id);
  if (b) b.addEventListener("click", function () {
    var sb = document.querySelector(".sidebar");
    var open = !(sb && sb.classList.contains("open"));
    setDrawer(open);
    if (open) window.scrollTo(0, 0);
  });
});
document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") setDrawer(false); });
function routeFromHash() {
  var hash = location.hash.replace("#", "");
  // Bez hashe je hlavní stránka výběr projektu, i když byl
  // projekt dřív vybraný; hluboký odkaz na sekci projektu
  // vybraný projekt obnoví.
  if (!hash || hash === "projekty") { clearProject(); viewMode = "home"; }
  showCategory(hash || "projekty", true);
}
window.addEventListener("hashchange", routeFromHash);
routeFromHash();

// ---- Dobrovolníci: data přes proxy Controlu na backend Sama ----
var volunteersConfigured = null;
function volStatusText(u) {
  if (!u.agreement) return "bez e-smlouvy";
  if (u.agreement.active) return "aktivní (schválená)";
  if (u.agreement.status === "pending") return "čeká na schválení";
  if (u.agreement.status === "rejected") return "zamítnutá";
  return "neaktivní";
}
function renderVolunteers(dash, pending, rolesData, auditData, reportsData) {
  var counts = document.getElementById("volunteersCounts");
  counts.textContent = "";
  [["Čeká na schválení", dash.counts.volunteerAgreementsPending],
   ["Aktivních e-smluv", dash.counts.volunteerAgreementsActive],
   ["Aktivních rolí", dash.counts.volunteerRolesActive]].forEach(function (pair) {
    var card = el("div", null, "card");
    card.appendChild(el("b", String(pair[1] == null ? "—" : pair[1])));
    card.appendChild(el("span", pair[0]));
    counts.appendChild(card);
  });
  var pend = document.getElementById("volunteersPending");
  pend.textContent = "";
  if (!pending.length) pend.appendChild(el("p", "Nikdo nečeká na schválení.", "muted"));
  pending.forEach(function (a) {
    var card = el("div", null, "vol-card");
    card.appendChild(el("div", a.email + " · e-mail " +
      (a.emailVerified ? "ověřený" : "neověřený") + " · verze " + a.version +
      " · podáno " + fmtDate(a.acceptedAt)));
    var row = el("div", null, "row");
    var ok = el("button", "Schválit", "primary"); ok.type = "button";
    ok.addEventListener("click", function () { decideVolunteer(a.id, "approve"); });
    var no = el("button", "Zamítnout", "danger"); no.type = "button";
    no.addEventListener("click", function () { decideVolunteer(a.id, "reject"); });
    row.appendChild(ok); row.appendChild(no); card.appendChild(row);
    pend.appendChild(card);
  });
  var rolesBox = document.getElementById("volunteersRoles");
  rolesBox.textContent = "";
  if (!rolesData.users.length) rolesBox.appendChild(el("p", "Zatím žádní dobrovolníci.", "muted"));
  rolesData.users.forEach(function (u) {
    var card = el("div", null, "vol-card");
    var head = el("div", u.email + " · e-mail " +
      (u.emailVerified ? "ověřený" : "neověřený") +
      " · e-smlouva " + volStatusText(u) +
      (u.volunteerRole ? " · role " + u.volunteerRole : " · bez role") + " ");
    if (u.badge) head.appendChild(el("span", u.badge.labelCs, "role-badge"));
    card.appendChild(head);
    var row = el("div", null, "row");
    var select = document.createElement("select");
    select.setAttribute("aria-label", "Role pro " + u.email);
    var none = el("option", "— bez role —"); none.value = ""; select.appendChild(none);
    rolesData.roles.forEach(function (r) {
      var o = el("option", r); o.value = r;
      if (u.volunteerRole === r) o.selected = true;
      select.appendChild(o);
    });
    var save = el("button", "Uložit roli"); save.type = "button";
    save.addEventListener("click", function () {
      var action = select.value
        ? api("v1/admin/volunteers/roles/" + u.id,
            { method: "POST", body: JSON.stringify({ role: select.value }) })
        : api("v1/admin/volunteers/roles/" + u.id, { method: "DELETE", body: "{}" });
      action.then(function () { setSectionMsg("volunteersState", "Role uložena.", "ok"); loadVolunteers(); })
        .catch(function (e) { setSectionMsg("volunteersState", "Chyba: " + (e.data && e.data.error || e.message), "err"); });
    });
    row.appendChild(select); row.appendChild(save); card.appendChild(row);
    var row2 = el("div", null, "row");
    var training = document.createElement("select");
    training.setAttribute("aria-label", "Školení pro " + u.email);
    (rolesData.trainingModules || []).forEach(function (m) {
      var o = el("option", m); o.value = m; training.appendChild(o);
    });
    var tBtn = el("button", "Zapsat školení"); tBtn.type = "button";
    tBtn.addEventListener("click", function () {
      api("v1/admin/volunteers/training/" + u.id,
        { method: "POST", body: JSON.stringify({ module: training.value }) })
        .then(function () { setSectionMsg("volunteersState", "Školení zapsáno.", "ok"); loadVolunteers(); })
        .catch(function (e) { setSectionMsg("volunteersState", "Chyba: " + (e.data && e.data.error || e.message), "err"); });
    });
    var idBtn = el("button", "Ověřit totožnost (videohovor)"); idBtn.type = "button";
    idBtn.addEventListener("click", function () {
      api("v1/admin/volunteers/identity/" + u.id,
        { method: "POST", body: JSON.stringify({ method: "coordinator_video_call" }) })
        .then(function () { setSectionMsg("volunteersState", "Totožnost ověřena.", "ok"); loadVolunteers(); })
        .catch(function (e) { setSectionMsg("volunteersState", "Chyba: " + (e.data && e.data.error || e.message), "err"); });
    });
    row2.appendChild(training); row2.appendChild(tBtn); row2.appendChild(idBtn);
    card.appendChild(row2);
    if (u.volunteerRole && rolesData.permissionCatalog) {
      var permBox = el("div");
      permBox.appendChild(el("div", "Oprávnění (zaškrtnuté = účinné; změna = individuální výjimka nad rámec role):", "muted"));
      var grid = el("div", null, "perm-grid");
      rolesData.permissionCatalog.forEach(function (perm) {
        var label = el("label");
        var box = document.createElement("input");
        box.type = "checkbox";
        box.checked = (u.permissions || []).indexOf(perm.key) >= 0;
        box.disabled = perm.adminOnlyGrant && u.volunteerRole !== "admin" && !box.checked;
        box.setAttribute("aria-label", perm.labelCs + " pro " + u.email);
        var inBase = (u.basePermissions || []).indexOf(perm.key) >= 0;
        var override = (u.permissionOverrides || {})[perm.key];
        var blocked = (u.blockedPermissions || []).indexOf(perm.key) >= 0;
        label.appendChild(box);
        label.appendChild(el("span", perm.labelCs +
          (override === "grant" ? " (individuálně přidáno)" : override === "revoke" ? " (individuálně odebráno)" : inBase ? " (z role)" : "") +
          (blocked ? " — pozastaveno: chybí školení/ověření" : "") +
          (box.disabled ? " — jen role admin" : "")));
        box.addEventListener("change", function () {
          var effect = box.checked === inBase ? "reset" : (box.checked ? "grant" : "revoke");
          box.disabled = true;
          api("v1/admin/volunteers/roles/" + u.id + "/permissions",
            { method: "POST", body: JSON.stringify({ permission: perm.key, effect: effect }) })
            .then(function () { setSectionMsg("volunteersState", "Oprávnění uloženo: " + perm.labelCs + ".", "ok"); loadVolunteers(); })
            .catch(function (e) {
              box.checked = !box.checked; box.disabled = false;
              setSectionMsg("volunteersState", "Chyba: " + (e.data && e.data.error || e.message), "err");
            });
        });
        grid.appendChild(label);
      });
      permBox.appendChild(grid);
      card.appendChild(permBox);
    }
    rolesBox.appendChild(card);
  });
  var auditList = document.getElementById("volunteersAudit");
  auditList.textContent = "";
  var entries = (auditData && auditData.audit) || [];
  if (!entries.length) auditList.appendChild(el("li", "Zatím žádný záznam.", "muted"));
  entries.slice(0, 30).forEach(function (a) {
    auditList.appendChild(el("li", fmtDate(a.createdAt) + " · " + a.actor +
      " · " + a.action + (a.target ? " · " + a.target : "")));
  });
  var reportsBox = document.getElementById("volunteersReports");
  reportsBox.textContent = "";
  var reports = (reportsData && reportsData.reports) || [];
  if (!reports.length) reportsBox.appendChild(el("p", "Žádná otevřená hlášení.", "muted"));
  reports.forEach(function (r) {
    var card = el("div", null, "vol-card");
    card.appendChild(el("div", "Hlášení: " + (r.reason || "bez důvodu") + " · " + fmtDate(r.reportedAt), "muted"));
    card.appendChild(el("div", r.message.authorLabel + " · " + r.message.roomKey + ": " + (r.message.body || "(skrytá/smazaná zpráva)")));
    var row = el("div", null, "row");
    [["hide", "Skrýt zprávu"], ["resolve", "Vyřídit hlášení"]].forEach(function (pair) {
      var b = el("button", pair[1]); b.type = "button";
      b.addEventListener("click", function () {
        var path = pair[0] === "hide"
          ? "v1/admin/volunteers/comms/messages/" + r.message.id + "/hide"
          : "v1/admin/volunteers/comms/reports/" + r.reportId + "/resolve";
        api(path, { method: "POST", body: "{}" })
          .then(function () { setSectionMsg("volunteersState", "Moderace uložena.", "ok"); loadVolunteers(); })
          .catch(function (e) { setSectionMsg("volunteersState", "Chyba: " + (e.data && e.data.error || e.message), "err"); });
      });
      row.appendChild(b);
    });
    card.appendChild(row);
    reportsBox.appendChild(card);
  });
  document.getElementById("volunteersBox").dataset.ready = "1";
  showCategory(currentCategory, true);
}
function decideVolunteer(id, action) {
  var body = {};
  if (action === "reject") {
    var reason = window.prompt("Důvod zamítnutí (dobrovolník ho uvidí na stránce i v e-mailu):", "");
    if (!reason) return;
    body = { reason: reason };
  }
  api("v1/admin/volunteers/agreements/" + id + "/" + action,
    { method: "POST", body: JSON.stringify(body) })
    .then(function (data) {
      setSectionMsg("volunteersState", action === "approve"
        ? "E-smlouva schválena" + (data.emailSent ? ", e-mail odeslán." : ". E-mail se nepodařilo odeslat, stav je na stránce e-smlouvy.")
        : "E-smlouva zamítnuta" + (data.emailSent ? ", e-mail odeslán." : ". E-mail se nepodařilo odeslat, stav je na stránce e-smlouvy."),
        "ok");
      loadVolunteers();
    })
    .catch(function (e) { setSectionMsg("volunteersState", "Chyba: " + (e.data && e.data.error || e.message), "err"); });
}
function loadVolunteers() {
  var state = document.getElementById("volunteersState");
  if (volunteersConfigured === false) {
    state.textContent = "Sekce není propojená s backendem Bezpečně se Samem (na serveru chybí SAM_BACKEND_URL nebo SAM_VOLUNTEER_SERVICE_TOKEN).";
    state.className = "warn";
    document.getElementById("volunteersBox").dataset.ready = "1";
    showCategory(currentCategory, true);
    return Promise.resolve();
  }
  state.textContent = "Načítám dobrovolníky…"; state.className = "muted";
  return Promise.all([
    api("v1/admin/volunteers/dashboard"),
    api("v1/admin/volunteers/agreements/pending"),
    api("v1/admin/volunteers/roles"),
    api("v1/admin/volunteers/audit"),
    api("v1/admin/volunteers/comms/reports").catch(function () { return { reports: [] }; })
  ]).then(function (res) {
    volunteersConfigured = true;
    state.textContent = "Propojeno s backendem Bezpečně se Samem.";
    state.className = "ok";
    renderVolunteers(res[0], res[1].pending || [], res[2], res[3], res[4]);
  }).catch(function (e) {
    if (e.data && e.data.error === "volunteers_not_configured") {
      volunteersConfigured = false;
      return loadVolunteers();
    }
    state.textContent = "Dobrovolníky se nepodařilo načíst: " +
      (e.data && (e.data.message || e.data.error) || e.message);
    state.className = "err";
    document.getElementById("volunteersBox").dataset.ready = "1";
    showCategory(currentCategory, true);
  });
}

document.getElementById("announceSend").addEventListener("click", function () {
  var text = document.getElementById("announceText").value.trim();
  if (!text) { setSectionMsg("volunteersState", "Oznámení nesmí být prázdné.", "err"); return; }
  var audience = document.getElementById("announceAudience").value;
  var body = { body: text };
  if (audience) body.audienceMinRole = audience;
  api("v1/admin/volunteers/comms/rooms/oznameni/messages",
    { method: "POST", body: JSON.stringify(body) })
    .then(function () {
      document.getElementById("announceText").value = "";
      setSectionMsg("volunteersState", "Oznámení zveřejněno dobrovolníkům.", "ok");
      loadVolunteers();
    })
    .catch(function (e) { setSectionMsg("volunteersState", "Chyba: " + (e.data && e.data.error || e.message), "err"); });
});


// ---- Licence Sama: limity, žádosti, organizace ----
var USAGE_LABELS = { home: "Doma", school: "Škola / školka", club: "Kroužek", organization: "Jiná organizace", other: "Jiné" };
function renderProfileLimits(limits, summary) {
  var box = document.getElementById("profileLimitsBox");
  box.textContent = "";
  var row = el("div", null, "row limitrow");
  Object.keys(USAGE_LABELS).forEach(function (key) {
    var wrap = el("label", USAGE_LABELS[key] + " ", "limitfield");
    var input = document.createElement("input");
    input.type = "number"; input.min = "1"; input.max = "500";
    input.value = limits[key]; input.id = "limit-" + key;
    input.setAttribute("aria-label", "Limit profilů: " + USAGE_LABELS[key]);
    wrap.appendChild(input);
    var sum = summary && summary[key];
    if (sum) wrap.appendChild(el("small", sum.suppressed || sum.count === null ? " (instalací <5)" : " (instalací " + sum.count + ")", "muted"));
    row.appendChild(wrap);
  });
  var save = el("button", "Uložit limity", "primary"); save.type = "button";
  save.addEventListener("click", function () {
    var body = { profileLimits: {} };
    Object.keys(USAGE_LABELS).forEach(function (key) {
      body.profileLimits[key] = Number(document.getElementById("limit-" + key).value);
    });
    api("v1/admin/profile-limits", { method: "POST", body: JSON.stringify(body) })
      .then(function () { setSectionMsg("samLicensesState", "Limity profilů uložené.", "ok"); loadSamLicenses(); })
      .catch(function (e) { setSectionMsg("samLicensesState", "Chyba: " + e.message, "err"); });
  });
  row.appendChild(save);
  box.appendChild(row);
  box.appendChild(el("p", "Doma 5 a škola 30 (celá třída) podle rozhodnutí Jiřího; kroužek/organizace 30 je návrh. O víc lze zdarma požádat.", "muted"));
}
function decideSamLicense(kind, id, decision, extra) {
  var reason = "";
  if (decision === "rejected") {
    reason = window.prompt("Důvod zamítnutí pro žadatele:") || "";
    if (reason.trim().length < 3) { setSectionMsg("samLicensesState", "U zamítnutí je potřeba důvod.", "err"); return; }
  }
  var body = Object.assign({ decision: decision, reason: reason }, extra || {});
  api("v1/admin/sam-licenses/" + kind + "/" + id + "/decide",
    { method: "POST", body: JSON.stringify(body) })
    .then(function () { setSectionMsg("samLicensesState", "Rozhodnutí uložené, žadateli odešel e-mail.", "ok"); loadSamLicenses(); })
    .catch(function (e) { setSectionMsg("samLicensesState", "Chyba: " + ((e.data && e.data.error) || e.message), "err"); });
}
function renderLicenseRequests(requests) {
  var box = document.getElementById("licenseRequestsBox");
  box.textContent = "";
  if (!requests.length) { box.appendChild(el("p", "Žádné žádosti o licenci.", "muted")); return; }
  requests.forEach(function (r) {
    var card = el("div", null, "card");
    card.appendChild(el("b", r.organizationName + " — " + (USAGE_LABELS[r.usageType] || r.usageType)));
    card.appendChild(el("div",
      r.contactEmail + " · doména " + (r.emailDomain || "—") +
      (r.emailDomainType === "personal" ? " (osobní e-mail — ruční posouzení)" : " (školní/organizační doména)") +
      " · e-mail " + (r.emailVerifiedAt ? "ověřený" : "NEOVĚŘENÝ") +
      " · stav " + r.status + " · " + fmtDate(r.createdAt)));
    if (r.note) card.appendChild(el("div", r.note, "muted"));
    if (r.status === "pending") {
      var row = el("div", null, "row");
      var teachers = document.createElement("input");
      teachers.type = "number"; teachers.min = "1"; teachers.max = "500"; teachers.value = "10";
      teachers.setAttribute("aria-label", "Počet učitelů");
      var perTeacher = document.createElement("input");
      perTeacher.type = "number"; perTeacher.min = "1"; perTeacher.max = "500"; perTeacher.value = "30";
      perTeacher.setAttribute("aria-label", "Profilů na učitele");
      row.appendChild(el("label", "Učitelů ")); row.appendChild(teachers);
      row.appendChild(el("label", "Profilů/učitel ")); row.appendChild(perTeacher);
      var approve = el("button", "Schválit zdarma", "primary"); approve.type = "button";
      approve.addEventListener("click", function () {
        var extra = { maxTeachers: Number(teachers.value), profilesPerTeacher: Number(perTeacher.value) };
        if (r.emailDomainType === "personal") {
          if (!window.confirm("Žádost je z osobního e-mailu, ne ze školní domény. Opravdu schválit po ručním posouzení?")) return;
          extra.confirmPersonalEmail = true;
        }
        decideSamLicense("license-requests", r.id, "approved", extra);
      });
      var reject = el("button", "Zamítnout"); reject.type = "button";
      reject.addEventListener("click", function () { decideSamLicense("license-requests", r.id, "rejected"); });
      row.appendChild(approve); row.appendChild(reject);
      card.appendChild(row);
    }
    var detailRow = el("div", null, "row");
    detailRow.appendChild(detailButton("Detail licence", function () {
      openLicenseDetail("license-requests", r);
    }));
    card.appendChild(detailRow);
    box.appendChild(card);
  });
}
function renderProfileLimitRequests(requests) {
  var box = document.getElementById("profileLimitRequestsBox");
  box.textContent = "";
  if (!requests.length) { box.appendChild(el("p", "Žádné žádosti o navýšení.", "muted")); return; }
  requests.forEach(function (r) {
    var card = el("div", null, "card");
    card.appendChild(el("b", r.email + " — navýšit na " + r.requestedCount + " profilů"));
    card.appendChild(el("div", "Typ užívání: " + ((r.usageTypes || []).join(", ") || "neuvedeno") + " · stav " + r.status + " · " + fmtDate(r.createdAt)));
    card.appendChild(el("div", r.reason, "muted"));
    if (r.status === "pending") {
      var row = el("div", null, "row");
      var approve = el("button", "Schválit zdarma", "primary"); approve.type = "button";
      approve.addEventListener("click", function () { decideSamLicense("profile-limit-requests", r.id, "approved"); });
      var reject = el("button", "Zamítnout"); reject.type = "button";
      reject.addEventListener("click", function () { decideSamLicense("profile-limit-requests", r.id, "rejected"); });
      row.appendChild(approve); row.appendChild(reject);
      card.appendChild(row);
    }
    var detailRow = el("div", null, "row");
    detailRow.appendChild(detailButton("Detail licence", function () {
      openLicenseDetail("profile-limit-requests", r);
    }));
    card.appendChild(detailRow);
    box.appendChild(card);
  });
}
function renderOrganizations(orgs, profileTransferEnabled) {
  var box = document.getElementById("organizationsBox");
  box.textContent = "";
  // P1-3: převod profilů dětí mezi učitelem a správcem školy
  // je výchozí vypnutý do právní revize; i zapnutý vyžaduje
  // evidovaný souhlas učitele a doložený právní základ vůči
  // rodičům. Control převod nespouští, jen ukazuje stav.
  box.appendChild(el("p",
    profileTransferEnabled
      ? "Převod profilů třídy je zapnutý na backendu; proběhne jen se souhlasem učitele a doloženým právním základem vůči rodičům."
      : "Převod profilů třídy je vypnutý do právní revize (P1-3). Data třídy zůstávají na účtu učitele, nic se nekopíruje.",
    "muted"));
  if (!orgs.length) { box.appendChild(el("p", "Zatím žádná schválená škola ani organizace.", "muted")); return; }
  orgs.forEach(function (o) {
    var card = el("div", null, "card");
    card.appendChild(el("b", o.name + " — " + (USAGE_LABELS[o.usageType] || o.usageType)));
    card.appendChild(el("div",
      "Doména " + (o.domain || "—") + " · učitelé " + o.activeTeachers + "/" + o.maxTeachers +
      " (pozvaní " + o.invitedTeachers + ") · " + o.profilesPerTeacher + " profilů/učitel" +
      " · celkem až " + o.totalProfileLimit + " profilů" +
      " · AI " + (o.aiEnabled ? "zapnutá" : "vypnutá podle pravidel školy") +
      (o.aiSupervisionRequired ? " · jen pod dohledem učitele" : "") +
      " · aktivních souhlasů s převodem profilů: " + (o.activeTransferConsents || 0)));
    var detailRow = el("div", null, "row");
    detailRow.appendChild(detailButton("Detail licence", function () {
      openLicenseDetail("organization", o);
    }));
    card.appendChild(detailRow);
    box.appendChild(card);
  });
}
function loadSamLicenses() {
  var state = document.getElementById("samLicensesState");
  return Promise.all([
    api("v1/admin/profile-limits"),
    api("v1/admin/sam-licenses/license-requests").catch(function (e) { return { requests: [], error: e.message }; }),
    api("v1/admin/sam-licenses/profile-limit-requests").catch(function () { return { requests: [] }; }),
    api("v1/admin/sam-licenses/organizations").catch(function () { return { organizations: [] }; })
  ]).then(function (res) {
    renderProfileLimits(res[0].profileLimits, res[0].usageSummary);
    renderLicenseRequests(res[1].requests || []);
    renderProfileLimitRequests(res[2].requests || []);
    renderOrganizations(res[3].organizations || [], res[3].profileTransferEnabled === true);
    state.textContent = res[1].error ? "Backend Sama není propojený: žádosti se nenačetly." : "";
    document.getElementById("samLicensesBox").dataset.ready = "1";
    showCategory(currentCategory, true);
  }).catch(function (e) {
    state.textContent = "Licence se nenačetly: " + e.message;
    document.getElementById("samLicensesBox").dataset.ready = "1";
    showCategory(currentCategory, true);
  });
}

// ---- Plnohodnotný Control: sekce Sama (15. 12. 2026) ----
// Data jen z backendu přes whitelist proxy v1/admin/sam/*;
// nedostupnost se řekne poctivě, žádná falešná data.
var samOverview = null;
var controlOverview = null;
function markReady(id) {
  var n = document.getElementById(id);
  if (n) n.dataset.ready = "1";
  showCategory(currentCategory, true);
}
function unavailable(boxId, stateId, e) {
  var box = document.getElementById(boxId);
  if (box) {
    box.textContent = "";
    box.appendChild(el("div",
      "Sekce je nedostupná: " + ((e.data && (e.data.message || e.data.error)) || e.message) +
      ". Data se nezobrazují, dokud propojení nefunguje.", "unavailable"));
  }
  // Jen stav vlastní sekce, ne globální hláška nahoře:
  // nedostupnost jedné sekce nesmí strašit na hlavní stránce.
  if (stateId) {
    var st = document.getElementById(stateId);
    if (st) { st.textContent = "Nedostupné — viz vysvětlení v sekci."; st.className = "warn"; }
  }
  markReady(boxId);
}
function cardInto(box, value, label) {
  var card = el("div", null, "card");
  card.appendChild(el("b", value == null ? "—" : String(value)));
  card.appendChild(el("span", label));
  box.appendChild(card);
}
function renderHealth() {
  var box = document.getElementById("healthCards");
  box.textContent = "";
  var c = el("div", null, "card");
  c.appendChild(el("b", controlOverview && controlOverview.version ? controlOverview.version : "—"));
  c.appendChild(el("span", "Synthesis Control běží"));
  box.appendChild(c);
  var s = el("div", null, "card");
  if (samOverview) {
    s.appendChild(el("b", samOverview.version || "—"));
    s.appendChild(el("span", "Backend Bezpečně se Samem běží · schéma " +
      (samOverview.schemaVersion == null ? "—" : samOverview.schemaVersion) +
      " · přepínače: " + ((samOverview.resolver && samOverview.resolver.mode) || "neznámý režim")));
  } else {
    s.appendChild(el("b", "—"));
    s.appendChild(el("span", "Backend Bezpečně se Samem: stav se nenačetl"));
  }
  box.appendChild(s);
  var status = document.getElementById("serviceStatus");
  if (status) {
    status.textContent = "";
    var rows = [
      "Synthesis Control: běží, verze " +
        ((controlOverview && controlOverview.version) || "—") +
        " (tahle administrace, všechny projekty).",
      samOverview
        ? "Backend Bezpečně se Samem: běží, verze " + (samOverview.version || "—") + "."
        : "Backend Bezpečně se Samem: stav se nenačetl (sekce Sama ukážou důvod).",
      "Všechny služby Synthesis: stav, verze a čas kontroly jsou v globální sekci Provoz a stav služeb (stejné kontroly jako status.tatovacesta.cz)."
    ];
    rows.forEach(function (text) { status.appendChild(el("li", text)); });
  }
}
function renderSamOverview() {
  renderHealth();
  var cards = document.getElementById("samCards");
  var tasks = document.getElementById("pendingTasks");
  cards.textContent = ""; tasks.textContent = "";
  if (!samOverview) {
    tasks.appendChild(el("li", "Čekající úkoly z backendu Sama se nenačetly (viz stav výše).", "muted"));
    renderSupportOverview();
    return;
  }
  var n = samOverview.counts || {};
  cardInto(cards, n.usersTotal, "Účtů celkem");
  cardInto(cards, n.organizations, "Škol a organizací");
  cardInto(cards, n.volunteerRolesActive, "Aktivních rolí dobrovolníků");
  if (n.contentDraft != null) cardInto(cards, n.contentDraft, "Koncepty obsahu");
  if (n.contentInReview != null) cardInto(cards, n.contentInReview, "Obsah čeká na schválení");
  if (n.contentPublished != null) cardInto(cards, n.contentPublished, "Publikovaný obsah");
  if (n.contentScheduled != null) cardInto(cards, n.contentScheduled, "Naplánovaný obsah");
  var defs = [
    ["Žádosti o licenci čekající na schválení", n.licenseRequestsPending, "licence"],
    ["Žádosti o navýšení limitu profilů", n.profileLimitRequestsPending, "licence"],
    ["E-smlouvy dobrovolníků čekající na schválení", n.volunteerAgreementsPending, "dobrovolnici"],
    ["Nové tickety", n.ticketsNew, "tickety"],
    ["Tickety v řešení", n.ticketsInProgress, "tickety"],
    ["Čekající podněty rodičů", n.feedbackPending, "tickety"],
    ["Otevřená hlášení z interní komunikace", n.commsReportsOpen, "dobrovolnici"]
  ];
  var any = false;
  defs.forEach(function (d) {
    if (!d[1]) return;
    any = true;
    var li = el("li");
    li.appendChild(el("span", d[0]));
    var right = el("span", null, "row");
    right.appendChild(el("span", String(d[1]), "count"));
    var go = el("button", "Otevřít"); go.type = "button";
    go.setAttribute("aria-label", "Otevřít: " + d[0]);
    go.addEventListener("click", function () { showCategory(d[2]); });
    right.appendChild(go);
    li.appendChild(right);
    tasks.appendChild(li);
  });
  if (!any) tasks.appendChild(el("li", "Nic nečeká na vyřízení.", "muted"));
  renderSupportOverview();
}
// ---- Etapa 4: přehled podpory ----
// Jen počty z přehledu backendu Sama; karty nastaví filtr
// seznamu níže. Žádná nová osobní data. Šablony odpovědí
// podpory přibyly 16. 12. 2026 na Jiřího vyžádání (loadTicketTemplates
// níže); nastavení podpory dál žádné není.
function supportCard(box, value, label, attention, fn) {
  var b = el("button", null, "card supportcard" + (attention && value ? " attention" : ""));
  b.type = "button";
  b.appendChild(el("b", value == null ? "—" : String(value)));
  b.appendChild(el("span", label));
  b.setAttribute("aria-label", label + ": " + (value == null ? "neznámý počet" : value) + ". Otevřít seznam.");
  b.addEventListener("click", fn);
  box.appendChild(b);
}
function renderSupportOverview() {
  var box = document.getElementById("supportCards");
  if (!box) return;
  box.textContent = "";
  if (!samOverview) {
    box.appendChild(el("p", "Počty podpory se nenačetly (backend Sama je nedostupný).", "muted"));
    return;
  }
  var n = samOverview.counts || {};
  function ticketFilter(status, assigned) {
    return function () {
      document.getElementById("ticketsStatus").value = status;
      document.getElementById("ticketsAssigned").value = assigned;
      loadTickets();
      document.getElementById("ticketsList").scrollIntoView();
    };
  }
  function feedbackFilter(status) {
    return function () {
      document.getElementById("feedbackStatus").value = status;
      loadFeedbackAdmin();
      document.getElementById("feedbackList").scrollIntoView();
    };
  }
  supportCard(box, n.ticketsNew, "Nové tickety", true, ticketFilter("new", ""));
  supportCard(box, n.ticketsInProgress, "Tickety v řešení", false, ticketFilter("in_progress", ""));
  supportCard(box, n.ticketsUnassigned, "Nepřiřazené otevřené tickety", true, ticketFilter("", "unassigned"));
  supportCard(box, n.ticketsResolved, "Vyřízené tickety", false, ticketFilter("resolved", ""));
  supportCard(box, n.feedbackPending, "Čekající podněty rodičů", true, feedbackFilter("pending"));
  var feedbackTotal = [n.feedbackPending, n.feedbackApproved, n.feedbackRejected]
    .every(function (v) { return v != null; })
    ? n.feedbackPending + n.feedbackApproved + n.feedbackRejected : null;
  supportCard(box, feedbackTotal, "Podněty celkem", false, feedbackFilter(""));
}
function loadSamOverview() {
  return api("v1/admin/sam/overview").then(function (data) {
    samOverview = data;
    document.getElementById("overviewSamState").textContent = "";
    renderSamOverview();
  }).catch(function (e) {
    samOverview = null;
    var state = document.getElementById("overviewSamState");
    state.textContent = "Backend Bezpečně se Samem je nedostupný: " +
      ((e.data && (e.data.message || e.data.error)) || e.message);
    state.className = "warn";
    renderSamOverview();
  });
}

// ---- Etapa 1: pozornost, oznámení a nedávná aktivita ----
// Jen z existujících dat (přehled backendu Sama a audit
// Controlu), žádná nová API a žádná nová osobní data:
// ukazují se počty, názvy projektů/funkcí a druhy akcí,
// nikdy aktéři, cíle, e-maily ani obsah zpráv.
var homeSamOverview = null;
var homeSamError = "";
var recentAuditEntries = [];
var homeAttentionLoaded = false;
var AUDIT_ACTION_LABELS = {
  feature_toggled: "Změna přepínače funkce",
  product_created: "Založení projektu",
  product_updated: "Úprava projektu",
  product_archived: "Archivace projektu",
  product_restored: "Obnovení projektu",
  admin_invite_created: "Vytvoření pozvánky administrátora",
  admin_invite_revoked: "Zrušení pozvánky administrátora",
  admin_invite_accepted: "Přijetí pozvánky administrátora",
  installation_revoked: "Zneplatnění instalace",
  installation_restored: "Obnovení instalace",
  admin_login_success: "Přihlášení administrátora",
  admin_login_failed: "Neúspěšné přihlášení administrátora",
  admin_login_locked: "Zamknutí přihlášení administrátora",
  admin_logout: "Odhlášení administrátora",
  admin_password_changed: "Změna hesla administrátora",
  admin_sessions_revoked_others: "Odhlášení ostatních session",
  admin_project_access_updated: "Změna oprávnění k projektům",
  admin_audit_exported: "Export auditu do CSV",
  sam_stats_exported: "Export statistik do CSV",
  profile_limits_updated: "Změna limitů profilů",
  sam_license_admin_action: "Akce u licencí Sama",
  sam_admin_action: "Akce v administraci Sama",
  volunteer_admin_action: "Akce u dobrovolníků",
  volunteer_workspace_action: "Akce v pracovní ploše dobrovolníka",
  web_admin_action: "Akce v administraci webu",
  menu_created: "Vytvoření menu webu",
  menu_updated: "Úprava menu webu",
  menu_deleted: "Smazání menu webu",
  menu_item_created: "Přidání položky menu",
  menu_item_updated: "Úprava položky menu",
  menu_item_deleted: "Smazání položky menu",
  menu_items_reordered: "Změna pořadí menu",
  redirect_created: "Vytvoření přesměrování",
  redirect_updated: "Úprava přesměrování",
  redirect_deleted: "Smazání přesměrování"
};
function samAccessible() {
  return products.some(function (p) {
    return p.productId === SAM_PROJECT && p.status !== "archived";
  });
}
function attentionItems() {
  var items = [];
  if (homeSamOverview) {
    var n = homeSamOverview.counts || {};
    [["Žádosti o licenci čekající na schválení", n.licenseRequestsPending, "licence"],
     ["Žádosti o navýšení limitu profilů", n.profileLimitRequestsPending, "licence"],
     ["E-smlouvy dobrovolníků čekající na schválení", n.volunteerAgreementsPending, "dobrovolnici"],
     ["Nové tickety", n.ticketsNew, "tickety"],
     ["Tickety v řešení", n.ticketsInProgress, "tickety"],
     ["Čekající podněty rodičů", n.feedbackPending, "tickety"],
     ["Otevřená hlášení z interní komunikace", n.commsReportsOpen, "dobrovolnici"],
     ["Obsah čeká na schválení", n.contentInReview, "obsah"]
    ].forEach(function (d) {
      if (d[1]) items.push({ label: d[0], count: d[1],
        category: d[2], projectId: SAM_PROJECT });
    });
  } else if (homeSamError && samAccessible()) {
    items.push({ label: "Backend Bezpečně se Samem je nedostupný (" +
      homeSamError + ")", count: 1, category: "prehled",
      projectId: SAM_PROJECT });
  }
  var byProduct = (controlOverview && controlOverview.overview &&
    controlOverview.overview.byProduct) || [];
  byProduct.forEach(function (r) {
    if (r.apiKeysUnused) {
      items.push({ label: "API klíč bez použití přes 30 dní: " + projectName(r.productId) +
        " — zvažte rotaci nebo zneplatnění", count: r.apiKeysUnused,
        category: "apiklice", projectId: r.productId });
    }
  });
  products.forEach(function (p) {
    if (p.status === "archived") return;
    (p.features || []).forEach(function (f) {
      if (f.sensitive && f.enabled && !f.defaultEnabled) {
        items.push({ label: "Citlivá funkce zapnutá nad výchozí stav: " + f.name +
          " (" + p.name + ")", count: 1, category: "prepinace",
          projectId: p.productId });
      }
    });
  });
  return items;
}
function renderHomeAttention() {
  var box = document.getElementById("homeAttention");
  var list = document.getElementById("notificationList");
  var state = document.getElementById("homeAttentionState");
  var badge = document.getElementById("notificationsCount");
  if (!box || !list) return;
  var items = attentionItems();
  var total = items.reduce(function (sum, i) { return sum + i.count; }, 0);
  if (badge) {
    badge.hidden = !total;
    badge.textContent = String(total);
  }
  var btn = document.getElementById("notificationsBtn");
  if (btn) btn.setAttribute("aria-label", total
    ? "Centrum oznámení: " + total + " položek vyžaduje pozornost"
    : "Centrum oznámení: nic nevyžaduje pozornost");
  box.textContent = ""; list.textContent = "";
  if (!homeAttentionLoaded) {
    state.textContent = "Načítám čekající položky…"; state.className = "muted";
    box.appendChild(el("li", "Načítám…", "muted"));
    list.appendChild(el("li", "Načítám oznámení…", "muted"));
  } else if (!items.length) {
    state.textContent = samAccessible()
      ? "Nic nečeká na vyřízení."
      : "Žádné čekající položky pro projekty, na které máte oprávnění.";
    state.className = "ok";
    box.appendChild(el("li", "Nic nevyžaduje pozornost.", "muted"));
    list.appendChild(el("li", "Žádná oznámení.", "muted"));
  } else {
    state.textContent = "Položek vyžadujících pozornost: " + total + ".";
    state.className = "warn";
    items.forEach(function (item) {
      [box, list].forEach(function (target) {
        var li = el("li");
        li.appendChild(el("span", item.label));
        var right = el("span", null, "row");
        right.appendChild(el("span", String(item.count), "count"));
        var go = el("button", "Otevřít"); go.type = "button";
        go.setAttribute("aria-label", "Otevřít: " + item.label);
        go.addEventListener("click", function () {
          openProject(item.projectId, item.category);
        });
        right.appendChild(go);
        li.appendChild(right);
        target.appendChild(li);
      });
    });
  }
  renderOverviewAttention();
  var activity = document.getElementById("recentActivity");
  if (activity) {
    activity.textContent = "";
    if (!recentAuditEntries.length) {
      activity.appendChild(el("li",
        homeAttentionLoaded ? "Zatím žádná aktivita v auditu Controlu."
          : "Načítám nedávnou aktivitu…", "muted"));
    }
    recentAuditEntries.slice(0, 10).forEach(function (a) {
      var li = el("li");
      li.appendChild(el("div",
        (AUDIT_ACTION_LABELS[a.action] || "Záznam auditu") +
        (a.productId ? " · " + projectName(a.productId) : "") +
        (a.featureKey ? " · " + a.featureKey : "")));
      li.appendChild(el("div", fmtDate(a.createdAt), "when"));
      activity.appendChild(li);
    });
  }
}
function loadHomeAttention() {
  var jobs = [api("v1/admin/audit?limit=20").then(function (data) {
    recentAuditEntries = data.audit || [];
  }).catch(function () { recentAuditEntries = []; })];
  if (samAccessible()) {
    jobs.push(api("v1/admin/sam/overview").then(function (data) {
      homeSamOverview = data; homeSamError = "";
    }).catch(function (e) {
      homeSamOverview = null;
      homeSamError = (e.data && (e.data.message || e.data.error)) || e.message;
    }));
  } else {
    homeSamOverview = null; homeSamError = "";
  }
  return Promise.all(jobs).then(function () {
    homeAttentionLoaded = true;
    renderHomeAttention();
  });
}

// Uživatelé (RBAC)
function loadUsers() {
  var q = new URLSearchParams();
  var search = document.getElementById("usersSearch").value.trim();
  var role = document.getElementById("usersRole").value;
  var verified = document.getElementById("usersVerified").value;
  if (search) q.set("q", search);
  if (role) q.set("role", role);
  if (verified) q.set("verified", verified);
  var state = document.getElementById("usersState");
  state.textContent = "Načítám účty…"; state.className = "muted";
  return api("v1/admin/sam/users" + (q.toString() ? "?" + q.toString() : ""))
    .then(function (data) {
      var box = document.getElementById("usersList");
      box.textContent = "";
      if (!data.users.length) box.appendChild(el("p", "Žádné účty neodpovídají filtru.", "muted"));
      data.users.forEach(function (u) {
        var card = el("div", null, "item-card");
        card.appendChild(el("div", u.email + " · role " +
          (u.role === "admin" ? "administrátor" : "uživatel") +
          " · e-mail " + (u.emailVerified ? "ověřený" : "neověřený") +
          " · typ užívání: " + ((u.usageTypes || []).join(", ") || "neuvedeno") +
          (u.volunteerRole ? " · dobrovolnická role: " + u.volunteerRole : "") +
          " · účet od " + fmtDate(u.createdAt)));
        var row = el("div", null, "row");
        var select = document.createElement("select");
        select.setAttribute("aria-label", "Role účtu " + u.email);
        [["user", "Uživatel"], ["admin", "Administrátor"]].forEach(function (pair) {
          var o = el("option", pair[1]); o.value = pair[0];
          if (u.role === pair[0]) o.selected = true;
          select.appendChild(o);
        });
        var save = el("button", "Uložit roli"); save.type = "button";
        save.addEventListener("click", function () {
          if (select.value === u.role) { setSectionMsg("usersState", "Role je už nastavená.", "muted"); return; }
          if (!window.confirm("Opravdu změnit roli účtu " + u.email + " na " +
              (select.value === "admin" ? "administrátor" : "uživatel") + "?")) return;
          api("v1/admin/sam/users/" + u.id + "/role", {
            method: "POST", body: JSON.stringify({ role: select.value, confirm: true })
          }).then(function () {
            setSectionMsg("usersState", "Role účtu " + u.email + " uložena a auditována.", "ok");
            loadUsers(); loadSamOverview();
          }).catch(function (e) {
            setSectionMsg("usersState", "Chyba: " + ((e.data && e.data.error) || e.message), "err");
          });
        });
        row.appendChild(select); row.appendChild(save);
        row.appendChild(detailButton("Detail", function () {
          openUserDetail(u);
        }));
        card.appendChild(row);
        box.appendChild(card);
      });
      state.textContent = "Zobrazeno účtů: " + data.users.length + ".";
      state.className = "ok";
      markReady("usersBox");
    })
    .catch(function (e) { unavailable("usersList", "usersState", e); markReady("usersBox"); });
}

// Tickety a podněty
var TICKET_STATUS_LABELS = { new: "nový", in_progress: "v řešení", resolved: "vyřízený" };

// ---- Hromadné operace (16. 12. 2026, odložené z etap) ----
// Výběr více ticketů/podnětů a hromadný stav/přiřazení/
// rozhodnutí administrátora Controlu. Dávka je atomická
// (jeden neplatný prvek = nic se nezmění), server vyžaduje
// potvrzení, nejvýš 50 položek, audit po položkách bez
// obsahu. Žádné hromadné mazání ani hromadná odpověď.
var BULK_MAX = 50;
function bulkErrorText(e) {
  var text = (e.data && (e.data.error || e.data.message)) || e.message;
  var invalid = e.data && e.data.invalidIds;
  if (invalid && invalid.length) {
    var REASON = { not_found: "už neexistuje", already_resolved: "už vyřízený",
      not_pending: "už vyřízený" };
    text += " Neplatné položky: " + invalid.map(function (x) {
      return "#" + x.id + " (" + (REASON[x.reason] || x.reason) + ")";
    }).join(", ") + ". Nic se nezměnilo.";
  }
  return text;
}
function bulkCheckbox(kind, id, label, onChange) {
  var wrap = el("label", null, "bulkcheck");
  var box = document.createElement("input");
  box.type = "checkbox";
  box.dataset.bulkKind = kind;
  box.dataset.bulkId = String(id);
  box.setAttribute("aria-label", label + " #" + id);
  box.addEventListener("change", onChange);
  wrap.appendChild(box);
  wrap.appendChild(el("span", label + " #" + id));
  return wrap;
}
function bulkSelected(kind) {
  var ids = [];
  document.querySelectorAll("input[data-bulk-kind='" + kind + "']:checked")
    .forEach(function (box) { ids.push(Number(box.dataset.bulkId)); });
  return ids;
}
function bulkBarShell(kind, noun) {
  var bar = el("div", null, "bulkbar");
  bar.appendChild(el("div", "Hromadná operace", "bulkcount"));
  bar.appendChild(el("p",
    "Zaškrtněte " + noun + " a zvolte akci. Provede se jen po potvrzení, " +
    "nejvýš " + BULK_MAX + " položek najednou a buď celá dávka, nebo nic. " +
    "Každá položka se audituje bez obsahu zpráv.",
    "muted"));
  var count = el("p", "Vybráno: 0", "bulkcount");
  count.setAttribute("role", "status");
  var buttons = [];
  function refresh() {
    var ids = bulkSelected(kind);
    count.textContent = "Vybráno: " + ids.length +
      (ids.length > BULK_MAX ? " (nejvýš " + BULK_MAX + ", výběr zmenšete)" : "");
    buttons.forEach(function (b) {
      b.disabled = !ids.length || ids.length > BULK_MAX;
    });
  }
  var selectRow = el("div", null, "row");
  var selectAll = el("button", "Vybrat vše zobrazené (nejvýš " + BULK_MAX + ")");
  selectAll.type = "button";
  selectAll.addEventListener("click", function () {
    document.querySelectorAll("input[data-bulk-kind='" + kind + "']:not(:disabled)")
      .forEach(function (box, i) { box.checked = i < BULK_MAX; });
    refresh();
  });
  var clear = el("button", "Zrušit výběr"); clear.type = "button";
  clear.addEventListener("click", function () {
    document.querySelectorAll("input[data-bulk-kind='" + kind + "']")
      .forEach(function (box) { box.checked = false; });
    refresh();
  });
  selectRow.appendChild(selectAll); selectRow.appendChild(clear);
  bar.appendChild(selectRow);
  bar.appendChild(count);
  bar.bulkButtons = buttons;
  bar.refreshBulk = refresh;
  bar.bulkAction = function (label, cls, confirmText, run, done, reload) {
    var b = el("button", label, cls); b.type = "button"; b.disabled = true;
    b.addEventListener("click", function () {
      var ids = bulkSelected(kind);
      if (!ids.length || ids.length > BULK_MAX) return;
      if (!window.confirm(confirmText(ids))) return;
      b.disabled = true;
      run(ids).then(function (data) {
        setSectionMsg("ticketsState", done(data.count), "ok");
        reload(); loadSamOverview();
      }).catch(function (e) {
        setSectionMsg("ticketsState", "Chyba: " + bulkErrorText(e), "err");
        refresh();
      });
    });
    buttons.push(b);
    return b;
  };
  return bar;
}
function loadTickets() {
  var q = new URLSearchParams();
  var search = document.getElementById("ticketsSearch").value.trim();
  var status = document.getElementById("ticketsStatus").value;
  var category = document.getElementById("ticketsCategory").value;
  var assigned = document.getElementById("ticketsAssigned").value;
  if (search) q.set("q", search);
  if (status) q.set("status", status);
  if (category) q.set("category", category);
  if (assigned) q.set("assigned", assigned);
  return api("v1/admin/sam/tickets" + (q.toString() ? "?" + q.toString() : ""))
    .then(function (data) {
      var box = document.getElementById("ticketsList");
      box.textContent = "";
      if (!data.tickets.length) box.appendChild(el("p", "Žádné tickety neodpovídají filtru.", "muted"));
      var ticketBulk = null;
      if (data.tickets.length) {
        ticketBulk = bulkBarShell("admin-tickets", "tickety");
        var statusRow = el("div", null, "row");
        var bulkStatus = document.createElement("select");
        bulkStatus.setAttribute("aria-label", "Hromadný stav vybraných ticketů");
        Object.keys(TICKET_STATUS_LABELS).forEach(function (key) {
          var o = el("option", TICKET_STATUS_LABELS[key]); o.value = key;
          if (key === "in_progress") o.selected = true;
          bulkStatus.appendChild(o);
        });
        statusRow.appendChild(bulkStatus);
        statusRow.appendChild(ticketBulk.bulkAction(
          "Uložit stav vybraných", "primary",
          function (ids) {
            return "Uložit stav „" + TICKET_STATUS_LABELS[bulkStatus.value] +
              "“ u " + ids.length + " vybraných ticketů?" +
              (bulkStatus.value === "resolved"
                ? " E-mail odesílatele se u všech smaže a nepůjde jim už odpovědět."
                : "");
          },
          function (ids) {
            return api("v1/admin/sam/tickets/bulk-status", { method: "POST",
              body: JSON.stringify({ confirm: true, ids: ids, status: bulkStatus.value }) });
          },
          function (n) { return "Stav uložen u ticketů: " + n + "."; },
          loadTickets));
        ticketBulk.appendChild(statusRow);
        var assignRow = el("div", null, "row");
        var bulkAssignee = document.createElement("select");
        bulkAssignee.setAttribute("aria-label", "Hromadné přiřazení vybraných ticketů");
        var noneOption = el("option", "Nepřiřazeno (zrušit přiřazení)");
        noneOption.value = "";
        bulkAssignee.appendChild(noneOption);
        assignRow.appendChild(bulkAssignee);
        assignRow.appendChild(ticketBulk.bulkAction(
          "Přiřadit vybrané", null,
          function (ids) {
            return (bulkAssignee.value === ""
              ? "Zrušit přiřazení u " + ids.length + " vybraných ticketů?"
              : "Přiřadit " + ids.length + " vybraných ticketů zvolenému řešiteli? " +
                "Přiřazení nic neposílá odesílateli ani dítěti.") +
              " Vyřízený ticket v dávce celou dávku odmítne.";
          },
          function (ids) {
            return api("v1/admin/sam/tickets/bulk-assign", { method: "POST",
              body: JSON.stringify({ confirm: true, ids: ids,
                assigneeId: bulkAssignee.value === "" ? null : Number(bulkAssignee.value) }) });
          },
          function (n) { return "Přiřazení uloženo u ticketů: " + n + "."; },
          loadTickets));
        ticketBulk.appendChild(assignRow);
        ticketBulk.appendChild(el("p",
          "Řešitelem může být jen ověřený dospělý účet s účinným oprávněním tickets.read; server to ověří stejně jako u jednotlivého přiřazení.",
          "muted"));
        api("v1/admin/sam/ticket-assignees").then(function (data2) {
          (data2.assignees || []).forEach(function (a) {
            var o = el("option", a.email + " · " +
              (a.accountRole === "admin" ? "systémový administrátor" : "dobrovolník: " + a.volunteerRole));
            o.value = String(a.id);
            bulkAssignee.appendChild(o);
          });
        }).catch(function () { /* seznam řešitelů je jen pomůcka, server ověřuje */ });
        box.appendChild(ticketBulk);
      }
      data.tickets.forEach(function (t) {
        var card = el("div", null, "item-card");
        if (ticketBulk) {
          card.appendChild(bulkCheckbox("admin-tickets", t.id, "Vybrat ticket",
            function () { ticketBulk.refreshBulk(); }));
        }
        card.appendChild(el("div", "#" + t.id + " · " + (t.name || "Uživatel") +
          " · " + (t.email || "e-mail smazán po vyřízení") + " · " + t.category +
          " · stav " + (TICKET_STATUS_LABELS[t.status] || t.status) +
          " · řešitel: " + (t.assignedEmail || (t.assignedTo == null ? "nepřiřazeno" : "účet " + t.assignedTo)) +
          " · " + fmtDate(t.createdAt), "muted"));
        card.appendChild(el("div", t.message));
        var row = el("div", null, "row");
        var select = document.createElement("select");
        select.setAttribute("aria-label", "Stav ticketu " + t.id);
        Object.keys(TICKET_STATUS_LABELS).forEach(function (key) {
          var o = el("option", TICKET_STATUS_LABELS[key]); o.value = key;
          if (t.status === key) o.selected = true;
          select.appendChild(o);
        });
        var save = el("button", "Uložit stav"); save.type = "button";
        save.addEventListener("click", function () {
          if (select.value === "resolved" &&
              !window.confirm("Vyřídit ticket #" + t.id + "? E-mail odesílatele se smaže.")) return;
          api("v1/admin/sam/tickets/" + t.id + "/status", {
            method: "POST", body: JSON.stringify({ status: select.value })
          }).then(function () {
            setSectionMsg("ticketsState", "Stav ticketu #" + t.id + " uložen.", "ok");
            loadTickets(); loadSamOverview();
          }).catch(function (e) { setSectionMsg("ticketsState", "Chyba: " + e.message, "err"); });
        });
        var del = el("button", "Smazat ticket", "danger"); del.type = "button";
        del.addEventListener("click", function () {
          if (!window.confirm("Opravdu smazat celý ticket #" + t.id + " včetně textu?")) return;
          api("v1/admin/sam/tickets/" + t.id, {
            method: "DELETE", body: JSON.stringify({ confirm: true })
          }).then(function () {
            setSectionMsg("ticketsState", "Ticket #" + t.id + " smazán.", "ok");
            loadTickets(); loadSamOverview();
          }).catch(function (e) { setSectionMsg("ticketsState", "Chyba: " + e.message, "err"); });
        });
        row.appendChild(select); row.appendChild(save);
        row.appendChild(detailButton("Detail a vlákno", function () {
          openTicketDetail(t);
        }));
        row.appendChild(del);
        card.appendChild(row);
        box.appendChild(card);
      });
      markReady("ticketsBox");
    })
    .catch(function (e) { unavailable("ticketsList", "ticketsState", e); markReady("ticketsBox"); });
}

// ---- Šablony odpovědí podpory (16. 12. 2026) ----
// Správa jen pro administrátora Controlu (vyšší role);
// řešitel s tickets.reply šablonu jen vloží do odpovědi na
// ploše Aplikace a text před odesláním upraví. Backend
// odmítne osobní údaje i jiné než obecné placeholdery a
// mutace audituje bez obsahu šablony.
function loadTicketTemplates() {
  return api("v1/admin/sam/ticket-templates").then(function (data) {
    var box = document.getElementById("ticketTemplatesBox");
    box.textContent = "";
    var editingId = null;
    var form = el("div", null, "item-card");
    function field(labelText, node) {
      var f = el("div", null, "field");
      var lab = el("label", labelText); lab.htmlFor = node.id;
      f.appendChild(lab); f.appendChild(node); form.appendChild(f);
      return node;
    }
    var slug = document.createElement("input");
    slug.id = "adminTplSlug"; slug.maxLength = 64;
    slug.placeholder = "např. prijeti-podnetu";
    field("Kód šablony (malá písmena bez diakritiky a pomlčky)", slug);
    var lang = document.createElement("select"); lang.id = "adminTplLang";
    [["cs", "Čeština (CZ)"], ["sk", "Slovenčina (SK)"]].forEach(function (pair) {
      var o = el("option", pair[1]); o.value = pair[0]; lang.appendChild(o);
    });
    field("Jazyk šablony", lang);
    var title = document.createElement("input");
    title.id = "adminTplTitle"; title.maxLength = 120;
    field("Název šablony", title);
    var body = document.createElement("textarea");
    body.id = "adminTplBody"; body.rows = 6; body.maxLength = 2000;
    field("Text šablony (bez osobních údajů)", body);
    var formRow = el("div", null, "row");
    var save = el("button", "Uložit novou šablonu", "primary"); save.type = "button";
    var reset = el("button", "Nová šablona (vyčistit formulář)"); reset.type = "button";
    function clearForm() {
      editingId = null; slug.value = ""; lang.value = "cs";
      title.value = ""; body.value = "";
      save.textContent = "Uložit novou šablonu";
    }
    reset.addEventListener("click", clearForm);
    save.addEventListener("click", function () {
      var payload = { slug: slug.value.trim(), lang: lang.value,
        title: title.value.trim(), body: body.value.trim() };
      var request = editingId == null
        ? api("v1/admin/sam/ticket-templates", { method: "POST", body: JSON.stringify(payload) })
        : api("v1/admin/sam/ticket-templates/" + editingId, { method: "PATCH", body: JSON.stringify(payload) });
      request.then(function () {
        setSectionMsg("ticketsState",
          editingId == null ? "Šablona uložena." : "Šablona upravena.", "ok");
        clearForm();
        loadTicketTemplates();
      }).catch(function (e) {
        setSectionMsg("ticketsState", "Chyba: " + e.message, "err");
      });
    });
    formRow.appendChild(save); formRow.appendChild(reset);
    form.appendChild(formRow);
    box.appendChild(form);
    (data.templates || []).forEach(function (tpl) {
      var card = el("div", null, "item-card");
      card.appendChild(el("div",
        tpl.title + " · " + (tpl.lang === "sk" ? "SK" : "CZ") + " · " + tpl.slug +
        (tpl.active ? "" : " · archivovaná")));
      card.appendChild(el("div", tpl.body, "muted tpl-body"));
      var row = el("div", null, "row");
      var edit = el("button", "Upravit šablonu"); edit.type = "button";
      edit.addEventListener("click", function () {
        editingId = tpl.id; slug.value = tpl.slug; lang.value = tpl.lang;
        title.value = tpl.title; body.value = tpl.body;
        save.textContent = "Uložit úpravu šablony";
        slug.focus();
        form.scrollIntoView();
      });
      row.appendChild(edit);
      var toggle = el("button", tpl.active ? "Archivovat šablonu" : "Obnovit šablonu",
        tpl.active ? "danger" : null);
      toggle.type = "button";
      toggle.addEventListener("click", function () {
        if (tpl.active && !window.confirm("Archivovat šablonu „" + tpl.title + "“? Řešitelé ji přestanou vidět, obnovit ji lze tady.")) return;
        api("v1/admin/sam/ticket-templates/" + tpl.id + "/" + (tpl.active ? "archive" : "restore"),
          { method: "POST", body: "{}" })
          .then(function () {
            setSectionMsg("ticketsState",
              tpl.active ? "Šablona archivována." : "Šablona obnovena.", "ok");
            loadTicketTemplates();
          })
          .catch(function (e) {
            setSectionMsg("ticketsState", "Chyba: " + e.message, "err");
          });
      });
      row.appendChild(toggle);
      card.appendChild(row);
      box.appendChild(card);
    });
    if (!(data.templates || []).length) {
      box.appendChild(el("p", "Žádné šablony zatím nejsou.", "muted"));
    }
  }).catch(function (e) {
    var box = document.getElementById("ticketTemplatesBox");
    box.textContent = "";
    box.appendChild(el("p", "Šablony se nepodařilo načíst: " + e.message, "warn"));
  });
}
function loadFeedbackAdmin() {
  var q = new URLSearchParams();
  var search = document.getElementById("feedbackSearch").value.trim();
  var status = document.getElementById("feedbackStatus").value;
  if (search) q.set("q", search);
  if (status) q.set("status", status);
  return api("v1/admin/sam/feedback" + (q.toString() ? "?" + q.toString() : ""))
    .then(function (data) {
      var box = document.getElementById("feedbackList");
      box.textContent = "";
      if (!data.feedback.length) box.appendChild(el("p", "Žádné podněty neodpovídají filtru.", "muted"));
      var feedbackBulk = null;
      if (data.feedback.some(function (f) { return f.status === "pending"; })) {
        feedbackBulk = bulkBarShell("admin-feedback", "čekající podněty");
        var bulkRow = el("div", null, "row");
        bulkRow.appendChild(feedbackBulk.bulkAction(
          "Schválit vybrané", "primary",
          function (ids) {
            return "Schválit " + ids.length + " vybraných podnětů? " +
              "Kontakt se u všech smaže a schválený podnět se souhlasem se může ukázat veřejně (bez kontaktu). " +
              "Před potvrzením zkontrolujte text každého vybraného podnětu.";
          },
          function (ids) {
            return api("v1/admin/sam/feedback/bulk-decide", { method: "POST",
              body: JSON.stringify({ confirm: true, ids: ids, action: "approve" }) });
          },
          function (n) { return "Schváleno podnětů: " + n + "."; },
          loadFeedbackAdmin));
        bulkRow.appendChild(feedbackBulk.bulkAction(
          "Zamítnout vybrané", "danger",
          function (ids) {
            return "Zamítnout " + ids.length + " vybraných podnětů? Kontakt se u všech smaže.";
          },
          function (ids) {
            return api("v1/admin/sam/feedback/bulk-decide", { method: "POST",
              body: JSON.stringify({ confirm: true, ids: ids, action: "reject" }) });
          },
          function (n) { return "Zamítnuto podnětů: " + n + "."; },
          loadFeedbackAdmin));
        feedbackBulk.appendChild(bulkRow);
        box.appendChild(feedbackBulk);
      }
      data.feedback.forEach(function (f) {
        var card = el("div", null, "item-card");
        if (feedbackBulk && f.status === "pending") {
          card.appendChild(bulkCheckbox("admin-feedback", f.id, "Vybrat podnět",
            function () { feedbackBulk.refreshBulk(); }));
        }
        card.appendChild(el("div", f.text));
        card.appendChild(el("div", "#" + f.id + " · stav " +
          (FEEDBACK_STATUS_LABELS[f.status] || f.status) + " · " + fmtDate(f.createdAt) +
          (f.publishConsent ? " · souhlas se zveřejněním" : " · bez souhlasu se zveřejněním") +
          (f.contact ? " · kontakt: " + f.contact : ""), "muted"));
        var row = el("div", null, "row");
        if (f.status === "pending") {
          [["approve", "Schválit"], ["reject", "Zamítnout"]].forEach(function (pair) {
            var b = el("button", pair[1], pair[0] === "approve" ? "primary" : null); b.type = "button";
            b.addEventListener("click", function () {
              api("v1/admin/sam/feedback/" + f.id + "/" + pair[0], { method: "POST", body: "{}" })
                .then(function () {
                  setSectionMsg("ticketsState", "Podnět #" + f.id + " vyřízen, kontakt smazán.", "ok");
                  loadFeedbackAdmin(); loadSamOverview();
                })
                .catch(function (e) { setSectionMsg("ticketsState", "Chyba: " + e.message, "err"); });
            });
            row.appendChild(b);
          });
        }
        var del = el("button", "Smazat podnět", "danger"); del.type = "button";
        del.addEventListener("click", function () {
          if (!window.confirm("Opravdu smazat celý podnět #" + f.id + "?")) return;
          api("v1/admin/sam/feedback/" + f.id, {
            method: "DELETE", body: JSON.stringify({ confirm: true })
          }).then(function () {
            setSectionMsg("ticketsState", "Podnět #" + f.id + " smazán.", "ok");
            loadFeedbackAdmin(); loadSamOverview();
          }).catch(function (e) { setSectionMsg("ticketsState", "Chyba: " + e.message, "err"); });
        });
        row.appendChild(detailButton("Detail podnětu", function () {
          openFeedbackDetail(f);
        }));
        row.appendChild(del);
        card.appendChild(row);
        box.appendChild(card);
      });
      markReady("ticketsBox");
    })
    .catch(function (e) { unavailable("feedbackList", "ticketsState", e); markReady("ticketsBox"); });
}

// ---- Etapa 6: provoz, stav služeb a lehká diagnostika ----
// Data z GET v1/admin/operations: server volá tytéž kontroly
// jako status.tatovacesta.cz a vrací jen stav/verzi/čas
// kontroly, citlivé přepínače projektů účtu a poslední chyby
// bez osobních údajů. Žádná tajemství ani údaje o serveru.
var operationsData = null;
var operationsLoadedAt = 0;
var OPERATIONS_STATE = { ok: "Běží", down: "Nedostupná", unknown: "Neověřeno" };
function renderOperations() {
  var state = document.getElementById("operationsState");
  var summary = document.getElementById("operationsSummary");
  var cards = document.getElementById("serviceCards");
  var diag = document.getElementById("diagnosticsBox");
  var sec = document.getElementById("operationsSecurity");
  if (!cards) return;
  cards.textContent = ""; diag.textContent = ""; sec.textContent = "";
  if (!operationsData) {
    summary.hidden = true;
    cards.appendChild(el("p", "Stav služeb se zatím nenačetl.", "muted"));
    return;
  }
  var d = operationsData;
  state.textContent = "Poslední kontrola: " + fmtDate(d.checkedAt) +
    ". Zdroj: stejné kontroly jako status.tatovacesta.cz.";
  state.className = "ok";
  summary.hidden = false;
  summary.textContent = "";
  var dot = el("span", null, "dot " +
    (d.summary.down ? "down" : d.summary.unknown ? "unknown" : "ok"));
  dot.setAttribute("aria-hidden", "true");
  summary.appendChild(dot);
  summary.appendChild(el("span", d.summary.text));
  (d.services || []).forEach(function (svc) {
    var card = el("div", null, "svc " + svc.state);
    var head = el("div", null, "svc-head");
    var sdot = el("span", null, "dot " + svc.state);
    sdot.setAttribute("aria-hidden", "true");
    head.appendChild(sdot);
    head.appendChild(el("b", svc.name));
    head.appendChild(el("span",
      OPERATIONS_STATE[svc.state] || svc.state, "svcstate " + svc.state));
    card.appendChild(head);
    card.appendChild(el("div",
      (svc.version ? "verze " + svc.version : "verze neuvedena") +
      " · kontrola " + fmtDate(svc.checkedAt || d.checkedAt), "meta"));
    if (svc.detail) card.appendChild(el("div", svc.detail, "meta"));
    var row = el("div", null, "row");
    var a = el("a", svc.linkLabel || "Otevřít", "btnlink");
    a.href = svc.link; a.target = "_blank"; a.rel = "noopener";
    a.setAttribute("aria-label", "Otevřít " + svc.name);
    row.appendChild(a);
    card.appendChild(row);
    cards.appendChild(card);
  });
  var g = d.diagnostics || {};
  var dl = el("dl", null, "kv");
  function kv(k, v) { dl.appendChild(el("dt", k)); dl.appendChild(el("dd", v)); }
  kv("Synthesis Control", g.controlVersion || "—");
  if (samOverview) {
    kv("Backend Bezpečně se Samem", (samOverview.version || "—") +
      " (schéma " + (samOverview.schemaVersion == null
        ? "—" : samOverview.schemaVersion) + ", přepínače: " +
      ((samOverview.resolver && samOverview.resolver.mode) || "neznámý režim") + ")");
    kv("Převod profilů třídy", samOverview.profileTransferEnabled
      ? "zapnutý (jen se souhlasem učitele a právním základem)"
      : "vypnutý do právní revize");
  }
  kv("Databáze Controlu", g.dbOk ? "odpovídá" : "neodpovídá");
  kv("Projektů podle vašeho oprávnění", String(g.projectsAccessible == null
    ? "—" : g.projectsAccessible));
  kv("Citlivých přepínačů nad výchozím nastavením",
    (g.sensitiveAboveDefault == null ? "—" : g.sensitiveAboveDefault) +
    " z " + (g.sensitiveTotal == null ? "—" : g.sensitiveTotal));
  diag.appendChild(dl);
  diag.appendChild(el("h4", "Poslední chyby"));
  if (!g.lastErrorsVisible) {
    diag.appendChild(el("p",
      "Poslední chyby vidí jen neomezený administrátor.", "muted"));
  } else if (!(g.lastErrors || []).length) {
    diag.appendChild(el("p", "Žádné zaznamenané chyby v auditu Controlu.", "muted"));
  } else {
    var list = el("ul", null, "history");
    g.lastErrors.forEach(function (e) {
      var li = el("li");
      li.appendChild(el("span", fmtDate(e.createdAt) + " · ", "when"));
      li.appendChild(document.createTextNode(
        (AUDIT_ACTION_LABELS[e.action] || e.action) +
        (e.productId ? " · " + e.productId : "")));
      list.appendChild(li);
    });
    diag.appendChild(list);
  }
  var sensitive = d.sensitiveFeatures || [];
  var above = sensitive.filter(function (f) { return f.aboveDefault; });
  sec.appendChild(el("p",
    sensitive.length
      ? "Citlivých přepínačů: " + sensitive.length + ", nad výchozím " +
        "nastavením: " + above.length + ". " +
        (above.length
          ? "Nad výchozím: " + above.map(function (f) {
              return f.name + " (" + f.key + ", " + f.productName + ")";
            }).join("; ") + "."
          : "Žádná citlivá funkce není nad výchozím nastavením.")
      : "Žádné citlivé přepínače pro vaše projekty.",
    above.length ? "warn" : "ok"));
  sec.appendChild(el("p",
    "freeCall, safetyExit ani převod profilů se provozním přehledem " +
    "nezapínají; verdikt BLOCKED pro veřejnou betu trvá do odborné " +
    "a právní revize.", "muted"));
}
function loadOperations(force) {
  if (!force && operationsData && Date.now() - operationsLoadedAt < 60000) {
    renderOperations();
    return Promise.resolve();
  }
  var state = document.getElementById("operationsState");
  if (state && !operationsData) state.textContent = "Kontroluji služby…";
  var btn = document.getElementById("operationsRefresh");
  if (btn) btn.disabled = true;
  return api("v1/admin/operations").then(function (data) {
    operationsData = data;
    operationsLoadedAt = Date.now();
    renderOperations();
  }).catch(function (e) {
    if (state) {
      state.textContent = "Stav služeb se nepodařilo načíst: " + e.message +
        ". Veřejná stránka status.tatovacesta.cz je odkazem níže.";
      state.className = "err";
    }
    if (!operationsData) renderOperations();
  }).then(function () {
    if (btn) btn.disabled = false;
    markReady("operationsBox");
  });
}
document.getElementById("operationsRefresh")
  .addEventListener("click", function () { loadOperations(true); });
markReady("operationsBox");

// ---- Etapa 7: přehled webu, seznam stránek a SEO ----
// Read-only data z backendu přes whitelist proxy
// v1/admin/sam/web-overview (jen projekt Sama). Editace
// stránky/prvku/SEO běží v editoru webu přes koncept →
// schválení jiným → publikace; právní texty jen admin
// s potvrzením a verzí podmínek. Hluboký odkaz do editoru:
// web-admin#stranka?lang=cs&page=index&mode=visual|puck|list
// a volitelně key=<klíč prvku>.
var webOverview = null;
var webSeoSelection = null;
function webPageUrl(lang, page) {
  var p = String(page || "");
  if (!/^[a-z0-9][a-z0-9/_-]{0,119}$/.test(p) || p.indexOf("//") >= 0) {
    return "https://zachranar.tatovacesta.cz/";
  }
  var prefix = lang === "sk" ? "/sk" : "";
  if (p === "index") return "https://zachranar.tatovacesta.cz" + prefix + "/";
  return "https://zachranar.tatovacesta.cz" + prefix + "/" + p + ".html";
}
function webEditorLink(lang, page, mode, key) {
  var q = new URLSearchParams({ lang: lang, page: page, mode: mode || "visual" });
  if (key) q.set("key", key);
  return "web-admin#stranka?" + q.toString();
}
function webStatusLabel(status) {
  return { draft: "koncept", published: "publikováno",
    default: "výchozí", archived: "archivováno" }[status] || status || "—";
}
function renderWebOverview() {
  var cards = document.getElementById("webCards");
  if (!cards) return;
  cards.textContent = "";
  if (!webOverview) return;
  var t = webOverview.totals || {};
  cardInto(cards, t.pages, "Stránek celkem (CZ " + (t.pagesCs == null ? "—" : t.pagesCs) +
    " + SK " + (t.pagesSk == null ? "—" : t.pagesSk) + ")");
  cardInto(cards, t.blocks, "Editovatelných prvků");
  cardInto(cards, t.drafts, "Prvků s konceptem");
  cardInto(cards, t.legalPages, "Právních stránek");
  cardInto(cards, t.seoBlocks, "SEO prvků (meta)");
  cardInto(cards, t.seoDrafts, "SEO konceptů");
  cardInto(cards, t.contentWebInReview, "Webový obsah čeká na schválení");
  cardInto(cards, t.contentWebPublished, "Publikovaný webový obsah");
  renderWebPages();
}
function renderWebPages() {
  var list = document.getElementById("webPagesList");
  var count = document.getElementById("webPagesCount");
  if (!list) return;
  list.textContent = "";
  if (!webOverview) {
    list.appendChild(el("p", "Seznam stránek se zatím nenačetl.", "muted"));
    return;
  }
  var needle = (document.getElementById("webPageSearch").value || "")
    .trim().toLowerCase();
  var lang = document.getElementById("webPageLang").value;
  var filter = document.getElementById("webPageFilter").value;
  var pages = (webOverview.pages || []).filter(function (p) {
    if (lang && p.lang !== lang) return false;
    if (needle && p.page.toLowerCase().indexOf(needle) < 0) return false;
    if (filter === "drafts" && !p.drafts) return false;
    if (filter === "legal" && !p.legal) return false;
    if (filter === "seo-drafts" && !p.seoDrafts) return false;
    if (filter === "seo-missing" &&
        p.seoTitleStatus && p.seoDescriptionStatus) return false;
    return true;
  });
  count.textContent = "Zobrazeno " + pages.length + " z " +
    (webOverview.pages || []).length + " stránek. Každá stránka i prvek " +
    "se upravuje v editoru webu přes koncept a schválení.";
  if (!pages.length) {
    list.appendChild(el("p", "Filtru neodpovídá žádná stránka webu.", "muted"));
    return;
  }
  pages.forEach(function (p) {
    var card = el("div", null, "item-card webpage");
    var head = el("div");
    head.appendChild(el("b", p.page + " "));
    head.appendChild(el("span", p.lang.toUpperCase(), "badge"));
    if (p.legal) head.appendChild(el("span", " právní stránka", "badge legal"));
    if (p.drafts) head.appendChild(el("span", " " + p.drafts + " konceptů", "badge pending"));
    card.appendChild(head);
    card.appendChild(el("div", webPageUrl(p.lang, p.page), "url"));
    card.appendChild(el("div",
      "Prvků: " + p.blocks + " · publikovaných úprav: " + p.published +
      " · SEO prvků: " + p.seoBlocks +
      (p.seoDrafts ? " (" + p.seoDrafts + " konceptů)" : "") +
      " · title: " + webStatusLabel(p.seoTitleStatus) +
      " · description: " + (p.seoDescriptionStatus
        ? webStatusLabel(p.seoDescriptionStatus) : "chybí") +
      (p.legal ? " · právních prvků: " + p.legalBlocks : "") +
      (p.updatedAt ? " · naposledy upraveno " + fmtDate(p.updatedAt) : ""),
      "muted"));
    if (p.legal) {
      card.appendChild(el("div",
        "Právní texty: jen administrátor, výslovné potvrzení a verze " +
        "podmínek " + (webOverview.termsVersion || "—") + ".", "muted"));
    }
    var row = el("div", null, "row");
    [["Upravit prvky", webEditorLink(p.lang, p.page, "visual")],
     ["Puck editor", webEditorLink(p.lang, p.page, "puck")],
     ["Živá stránka", webPageUrl(p.lang, p.page)]].forEach(function (pair) {
      var a = el("a", pair[0], "btnlink");
      a.href = pair[1];
      if (pair[0] === "Živá stránka") { a.target = "_blank"; a.rel = "noopener"; }
      a.setAttribute("aria-label", pair[0] + ": " + p.page + " (" + p.lang + ")");
      row.appendChild(a);
    });
    var seoBtn = el("button", "SEO stránky"); seoBtn.type = "button";
    seoBtn.setAttribute("aria-label",
      "SEO prvky stránky " + p.page + " (" + p.lang + ")");
    seoBtn.addEventListener("click", function () {
      loadWebSeo(p.lang, p.page, true);
    });
    row.appendChild(seoBtn);
    card.appendChild(row);
    list.appendChild(card);
  });
}
function seoValueText(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value.value === "string") return value.value;
  if (typeof value.text === "string") return value.text;
  if (typeof value.href === "string") return value.href;
  return JSON.stringify(value);
}
function seoFieldLabel(block) {
  var sel = String(block.selector || "");
  if (sel === "title") return "Title stránky";
  if (sel.indexOf("description") >= 0 && sel.indexOf("og:") < 0 &&
      sel.indexOf("twitter:") < 0) return "Meta description";
  if (sel.indexOf("canonical") >= 0) return "Canonical URL";
  if (sel.indexOf("robots") >= 0) return "Robots";
  if (sel.indexOf("og:title") >= 0) return "Open Graph title";
  if (sel.indexOf("og:description") >= 0) return "Open Graph description";
  if (sel.indexOf("og:image") >= 0) return "Open Graph obrázek";
  if (sel.indexOf("og:") >= 0) return "Open Graph";
  if (sel.indexOf("twitter:") >= 0) return "Twitter karta";
  if (sel.indexOf("alternate") >= 0) return "Alternativní jazyková verze";
  return block.label || sel;
}
function renderWebSeo(seo) {
  var list = document.getElementById("webSeoList");
  var hint = document.getElementById("webSeoHint");
  list.textContent = "";
  if (!webSeoSelection) return;
  hint.textContent = "Stránka " + webSeoSelection.page + " (" +
    webSeoSelection.lang + "), " + webPageUrl(webSeoSelection.lang,
      webSeoSelection.page) + ". Úprava každého SEO prvku jde přes " +
    "editor prvku: koncept → schválení jiným editorem → publikace." +
    (seo && seo.some(function (b) { return b.legal; })
      ? " Právní stránka: jen administrátor s potvrzením a verzí podmínek."
      : "");
  if (!seo || !seo.length) {
    list.appendChild(el("p",
      "Tahle stránka nemá žádné SEO (meta) prvky v registru webu.", "muted"));
    return;
  }
  seo.forEach(function (b) {
    var card = el("div", null, "item-card seorow");
    var head = el("div");
    head.appendChild(el("b", seoFieldLabel(b) + " "));
    head.appendChild(el("span", webStatusLabel(b.status),
      "badge" + (b.status === "draft" ? " pending" : "")));
    if (b.legal) head.appendChild(el("span", " právní", "badge legal"));
    card.appendChild(head);
    card.appendChild(el("div", b.selector, "muted mono"));
    var text = seoValueText(b.value);
    card.appendChild(el("div", text || "(prázdné)", "seovalue"));
    var label = seoFieldLabel(b);
    if (label === "Title stránky" || label === "Meta description") {
      var range = label === "Title stránky" ? [30, 60] : [70, 160];
      card.appendChild(el("div",
        "Délka " + text.length + " znaků (orientačně " + range[0] + "–" +
        range[1] + ")." +
        (text.length < range[0] ? " Je to krátké." :
          text.length > range[1] ? " Je to dlouhé, vyhledávač může text zkrátit." : ""),
        "muted"));
    }
    var row = el("div", null, "row");
    var a = el("a", "Upravit v editoru prvku", "btnlink");
    a.href = webEditorLink(b.lang, b.page, "list", b.key);
    a.setAttribute("aria-label",
      "Upravit SEO prvek " + label + " stránky " + b.page);
    row.appendChild(a);
    card.appendChild(row);
    list.appendChild(card);
  });
}
function loadWebSeo(lang, page, scroll) {
  webSeoSelection = { lang: lang, page: page };
  var list = document.getElementById("webSeoList");
  list.textContent = "";
  list.appendChild(el("p", "Načítám SEO prvky stránky " + page + "…", "muted"));
  if (scroll) document.getElementById("webSeoTitle").scrollIntoView();
  return api("v1/admin/sam/web-overview?lang=" + encodeURIComponent(lang) +
      "&page=" + encodeURIComponent(page))
    .then(function (data) { renderWebSeo(data.seo || []); })
    .catch(function (e) {
      list.textContent = "";
      list.appendChild(el("p",
        "SEO prvky se nepodařilo načíst: " +
        ((e.data && (e.data.message || e.data.error)) || e.message), "err"));
    });
}
function loadWebOverview() {
  if (!samProjectActive()) { markReady("webBox"); return Promise.resolve(); }
  var state = document.getElementById("webState");
  return api("v1/admin/sam/web-overview").then(function (data) {
    webOverview = data;
    state.textContent = "Přehled načten " + fmtDate(data.serverTime) +
      ". Editace běží v editoru webu, tady se nic přímo nepublikuje.";
    state.className = "ok";
    renderWebOverview();
    if (!webSeoSelection) {
      var index = (data.pages || []).filter(function (p) {
        return p.lang === "cs" && p.page === "index";
      })[0] || (data.pages || [])[0];
      if (index) loadWebSeo(index.lang, index.page, false);
    }
    markReady("webBox");
  }).catch(function (e) {
    state.textContent = "Přehled webu je nedostupný: " +
      ((e.data && (e.data.message || e.data.error)) || e.message) +
      ". Editor webu na ploše Web tím není dotčený.";
    state.className = "warn";
    markReady("webBox");
  });
}
["webPageSearch", "webPageLang", "webPageFilter"].forEach(function (id) {
  var node = document.getElementById(id);
  if (node) node.addEventListener("input", renderWebPages);
  if (node) node.addEventListener("change", renderWebPages);
});
markReady("webBox");

// Statistiky (anonymní souhrny k=5 z backendu)
function loadStats() {
  return api("v1/admin/sam/stats").then(function (data) {
    var cards = document.getElementById("statsCards");
    cards.textContent = "";
    cardInto(cards, data.visits, "Návštěv celkem");
    cardInto(cards, data.trainingsStarted, "Zahájených tréninků");
    cardInto(cards, data.trainingsCompleted, "Dokončených tréninků");
    cardInto(cards, data.apkDownloads, "Stažení APK");
    cardInto(cards, data.uniqueToday, "Unikátních připojení dnes" + (data.uniqueToday == null ? " (měření vypnuté)" : ""));
    cardInto(cards, data.uniqueLast7Days, "Unikátních připojení za 7 dní" + (data.uniqueLast7Days == null ? " (měření vypnuté)" : ""));
    var sc = document.getElementById("statsScenarios");
    sc.textContent = "";
    if (!(data.byScenario || []).length) sc.appendChild(el("p", "Zatím žádná data scénářů.", "muted"));
    (data.byScenario || []).forEach(function (r) {
      sc.appendChild(el("div", r.scenarioId + ": zahájeno " + r.started + ", dokončeno " + r.completed, "item-card"));
    });
    var so = document.getElementById("statsSources");
    so.textContent = "";
    if (!(data.bySource || []).length) so.appendChild(el("p", "Zatím žádná data zdrojů.", "muted"));
    (data.bySource || []).forEach(function (r) {
      so.appendChild(el("div", r.source + ": " + r.visits + " návštěv", "item-card"));
    });
    var state = document.getElementById("statsState");
    state.textContent = data.updatedAt
      ? "Poslední událost: " + fmtDate(data.updatedAt) + ". Malé skupiny (<5) jsou sloučené do „ostatní“."
      : "Zatím žádné události.";
    state.className = "ok";
    markReady("statsBox");
  }).catch(function (e) { unavailable("statsCards", "statsState", e); markReady("statsBox"); });
}

// Bezpečnost a audit
function sensitiveFeatureRows() {
  var rows = [];
  products.forEach(function (p) {
    p.features.filter(function (f) { return f.sensitive; }).forEach(function (f) {
      rows.push({ p: p, f: f, above: Boolean(f.enabled) !== Boolean(f.defaultEnabled) });
    });
  });
  return rows;
}
function renderSensitiveFeatures() {
  var box = document.getElementById("sensitiveFeatures");
  var summary = document.getElementById("sensitiveSummary");
  if (!box) return;
  box.textContent = "";
  if (summary) summary.textContent = "";
  var rows = sensitiveFeatureRows();
  if (!rows.length) {
    box.appendChild(el("p", "Žádné citlivé přepínače se nenačetly.", "muted"));
    markReady("securityBox");
    return;
  }
  var above = rows.filter(function (r) { return r.above; });
  if (summary) {
    var cards = el("div", null, "cards");
    cardInto(cards, rows.length, "Citlivých přepínačů celkem");
    cardInto(cards, above.length, "Nad výchozím nastavením");
    cardInto(cards, rows.filter(function (r) { return r.f.enabled; }).length,
      "Právě zapnutých");
    summary.appendChild(cards);
    if (above.length) {
      summary.appendChild(el("p",
        "Pozor: " + above.length + " citlivá funkce je nad výchozím " +
        "nastavením. Zkontrolujte, že je to vědomé rozhodnutí; změna " +
        "jde jen v Přepínačích projektu po potvrzení s dopady.", "warn"));
    } else {
      summary.appendChild(el("p",
        "Žádná citlivá funkce není nad výchozím nastavením.", "ok"));
    }
  }
  rows.forEach(function (r) {
    var p = r.p, f = r.f;
    var card = el("div", null, "item-card");
    var head = el("div");
    head.appendChild(el("b", f.name + " (" + f.key + ") "));
    head.appendChild(el("span", f.enabled ? "ZAPNUTO" : "vypnuto",
      "pill" + (f.enabled && r.above ? " revoked" : "")));
    if (r.above) head.appendChild(el("span", " nad výchozím nastavením", "badge above"));
    card.appendChild(head);
    card.appendChild(el("div",
      "Projekt " + p.name + " (" + p.productId + ")" +
      (p.status === "archived" ? " — archivovaný projekt" : "") +
      " · výchozí stav " + (f.defaultEnabled ? "zapnuto" : "vypnuto") +
      " · verze " + f.version +
      (f.updatedAt ? " · poslední změna " + fmtDate(f.updatedAt) : "") +
      " · rozsah jen tento projekt", "muted"));
    if ((f.key === "freeCall" || f.key === "safetyExit") && !f.enabled) {
      card.appendChild(el("div",
        "Výchozí vypnuté do odborné a právní revize; zapnutí samo " +
        "neruší verdikt BLOCKED pro veřejnou betu.", "muted"));
    }
    var row = el("div", null, "row");
    row.appendChild(detailButton("Detail funkce", function () {
      openFeatureDetail(p, f);
    }));
    var go = el("button", "Přepínače projektu"); go.type = "button";
    go.addEventListener("click", function () {
      if (p.status === "archived") {
        setMsg("Projekt " + p.name + " je archivovaný, přepínače " +
          "nejde měnit. Data zůstávají.", "warn");
        return;
      }
      openProject(p.productId, "prepinace");
    });
    row.appendChild(go);
    card.appendChild(row);
    box.appendChild(card);
  });
  markReady("securityBox");
}
function loadControlAudit() {
  var q = new URLSearchParams({ limit: "100" });
  var action = document.getElementById("controlAuditAction").value.trim();
  var search = document.getElementById("controlAuditSearch").value.trim();
  if (action) q.set("action", action);
  if (search) q.set("q", search);
  return api("v1/admin/audit?" + q.toString()).then(function (data) {
    var list = document.getElementById("controlAuditList");
    list.textContent = "";
    if (!data.audit.length) list.appendChild(el("li", "Žádné záznamy neodpovídají filtru.", "muted"));
    data.audit.forEach(function (a) {
      var d = a.detail || {};
      list.appendChild(el("li", fmtDate(a.createdAt) + " · " + a.action +
        (a.productId ? " · " + a.productId : "") +
        (a.featureKey ? " · " + a.featureKey : "") +
        (d.actor ? " · " + d.actor : "") +
        (d.target ? " · " + d.target : "")));
    });
    markReady("securityBox");
  }).catch(function (e) {
    var list = document.getElementById("controlAuditList");
    list.textContent = "";
    list.appendChild(el("li", "Audit Controlu se nenačetl: " + e.message, "err"));
    markReady("securityBox");
  });
}
function loadBackendAudit() {
  var q = new URLSearchParams({ limit: "100" });
  var action = document.getElementById("backendAuditAction").value.trim();
  var search = document.getElementById("backendAuditSearch").value.trim();
  if (action) q.set("action", action);
  if (search) q.set("q", search);
  return api("v1/admin/sam/audit?" + q.toString()).then(function (data) {
    var list = document.getElementById("backendAuditList");
    list.textContent = "";
    if (!data.audit.length) list.appendChild(el("li", "Žádné záznamy neodpovídají filtru.", "muted"));
    data.audit.forEach(function (a) {
      list.appendChild(el("li", fmtDate(a.createdAt) + " · " + a.actor + " · " + a.action +
        (a.target ? " · " + a.target : "") + (a.detail ? " · " + a.detail : "")));
    });
    document.getElementById("backendAuditState").textContent = "";
    markReady("securityBox");
  }).catch(function (e) {
    var list = document.getElementById("backendAuditList");
    list.textContent = "";
    list.appendChild(el("li", "Audit backendu je nedostupný: " +
      ((e.data && (e.data.message || e.data.error)) || e.message), "warn"));
    markReady("securityBox");
  });
}

// Nastavení systému (jen bool konfigurace)
var CONFIG_LABELS = {
  adminToken: "Nouzový admin token backendu",
  adminEmails: "Administrátorské e-maily backendu",
  volunteerServiceToken: "Servisní token Control ↔ backend",
  mail: "Odesílání e-mailů (SMTP)",
  visitorMeasurement: "Měření unikátních připojení",
  chatgpt: "Připojení ChatGPT účtu",
  addressSuggest: "Našeptávač adresy",
  emailMxCheck: "Kontrola MX domény e-mailu"
};
function loadSettings() {
  return api("v1/admin/sam/settings").then(function (data) {
    var box = document.getElementById("settingsList");
    box.textContent = "";
    var dl = el("dl", null, "kv");
    function kv(k, v) { dl.appendChild(el("dt", k)); dl.appendChild(el("dd", v)); }
    kv("Synthesis Control", (controlOverview && controlOverview.version) || "—");
    kv("Backend Bezpečně se Samem", data.version + " (versionCode " + data.versionCode + ", schéma " + data.schemaVersion + ")");
    kv("Režim přepínačů (resolver)", (data.resolver && data.resolver.mode) || "neznámý");
    kv("Převod profilů třídy", data.profileTransferEnabled
      ? "zapnutý (jen se souhlasem učitele a právním základem)"
      : "vypnutý do právní revize");
    kv("Práh malých skupin statistik", "k=" + data.statsSmallCellK);
    Object.keys(CONFIG_LABELS).forEach(function (key) {
      kv(CONFIG_LABELS[key], data.configured && data.configured[key] ? "nastaveno" : "nenastaveno");
    });
    box.appendChild(dl);
    var ret = document.getElementById("retentionList");
    ret.textContent = "";
    var rdl = el("dl", null, "kv");
    var labels = {
      feedbackApproved: "Schválené podněty (dny)",
      feedbackRejected: "Zamítnuté podněty (dny)",
      feedbackPending: "Čekající podněty (dny)",
      events: "Události statistik (dny)",
      callLogReports: "Hlášení záznamů hovorů (dny)",
      adminAuditLog: "Audit log (dny)",
      gdprAudit: "GDPR audit (dny)",
      volunteerComms: "Interní komunikace dobrovolníků (dny)"
    };
    Object.keys(labels).forEach(function (key) {
      if (data.retentionDays && data.retentionDays[key] != null) {
        rdl.appendChild(el("dt", labels[key]));
        rdl.appendChild(el("dd", String(data.retentionDays[key])));
      }
    });
    rdl.appendChild(el("dt", "Vyřízené tickety (měsíce)"));
    rdl.appendChild(el("dd", String(data.ticketResolvedRetentionMonths)));
    ret.appendChild(rdl);
    document.getElementById("settingsState").textContent = "";
    markReady("settingsBox");
  }).catch(function (e) { unavailable("settingsList", "settingsState", e); markReady("settingsBox"); });
}
document.getElementById("purgeBtn").addEventListener("click", function () {
  if (!window.confirm("Spustit úklid podle retence? Smažou se jen záznamy po době retence a akce se zapíše do auditu.")) return;
  api("v1/admin/sam/purge", { method: "POST", body: JSON.stringify({ confirm: true }) })
    .then(function (data) {
      setSectionMsg("settingsState", "Úklid hotový: " + JSON.stringify(data.purged), "ok");
      loadBackendAudit();
    })
    .catch(function (e) { setSectionMsg("settingsState", "Chyba: " + e.message, "err"); });
});

// Filtry seznamů: formuláře + klientské hledání v kartách.
[["usersFilter", loadUsers], ["ticketsFilter", loadTickets],
 ["feedbackFilter", loadFeedbackAdmin], ["controlAuditFilter", loadControlAudit],
 ["backendAuditFilter", loadBackendAudit]].forEach(function (pair) {
  document.getElementById(pair[0]).addEventListener("submit", function (ev) {
    ev.preventDefault(); pair[1]();
  });
});
document.querySelectorAll("[data-filter-targets]").forEach(function (input) {
  input.addEventListener("input", function () {
    var needle = input.value.trim().toLowerCase();
    input.dataset.filterTargets.split(",").forEach(function (id) {
      var box = document.getElementById(id);
      if (!box) return;
      Array.prototype.forEach.call(box.children, function (child) {
        child.hidden = Boolean(needle) &&
          child.textContent.toLowerCase().indexOf(needle) < 0;
      });
    });
  });
});

// ---- Synthesis API klíče projektu (16. 12. 2026) ----
// Seznam bez hodnot; hodnota jen jednou po vytvoření/rotaci
// v poli ke zkopírování do serverového prostředí projektu.
function showApiKeyOnce(value, warning) {
  var box = document.getElementById("apiKeyOnce");
  if (!box) return;
  box.hidden = false; box.textContent = "";
  box.appendChild(el("p", warning || "Klíč se ukazuje právě jednou.", "warn"));
  var input = document.createElement("input");
  input.type = "text"; input.readOnly = true; input.value = value;
  input.setAttribute("aria-label", "Nový Synthesis API klíč, ukazuje se právě jednou");
  input.style.width = "100%";
  box.appendChild(input);
  input.focus(); input.select();
}
function loadApiKeys() {
  var box = document.getElementById("apiKeysBox");
  var state = document.getElementById("apiKeysState");
  var list = document.getElementById("apiKeysList");
  if (!box || !currentProject) return;
  api("v1/admin/projects/" + encodeURIComponent(currentProject) + "/api-keys")
    .then(function (data) {
      box.dataset.ready = "1"; showCategory(currentCategory, true);
      list.textContent = "";
      if (!data.apiKeys.length) {
        state.textContent = "Projekt zatím nemá žádný Synthesis API klíč — bez klíče není k hubu připojený.";
        return;
      }
      state.textContent = "API klíčů: " + data.apiKeys.length +
        ". Hodnoty se nezobrazují, jen prefix a stav.";
      data.apiKeys.forEach(function (k) {
        var card = el("div", null, "item-card");
        card.appendChild(el("b",
          (k.name || "Bez názvu") + " · " + k.prefix + "… · " +
          (k.environment === "test" ? "test" : "produkce") + " · " +
          (k.status === "revoked" ? "zneplatněný" : "aktivní")));
        card.appendChild(el("div",
          "Scopes: " + k.scopes.join(", ") +
          " · schopnosti: " + (k.capabilities.join(", ") || "zatím nehlášené") +
          " · vytvořen " + fmtDate(k.createdAt) +
          " · poslední použití " + fmtDate(k.lastUsedAt), "muted"));
        if (k.status !== "revoked") {
          var row = el("div", null, "row");
          var rotate = el("button", "Rotovat klíč"); rotate.type = "button";
          rotate.addEventListener("click", function () {
            if (!window.confirm("Rotovat API klíč " + k.prefix +
              "…? Vznikne nový klíč, starý zůstane platný do zneplatnění.")) return;
            api("v1/admin/projects/" + encodeURIComponent(currentProject) +
              "/api-keys/" + k.id + "/rotate",
              { method: "POST", body: JSON.stringify({ confirm: true }) })
              .then(function (res) {
                showApiKeyOnce(res.apiKeyValue, res.warning); loadApiKeys();
              })
              .catch(function (e) { state.textContent = "Chyba: " +
                ((e.data && e.data.message) || e.message); state.className = "err"; });
          });
          var revoke = el("button", "Zneplatnit klíč", "danger"); revoke.type = "button";
          revoke.addEventListener("click", function () {
            if (!window.confirm("Zneplatnit API klíč " + k.prefix +
              "…? Projekt s ním okamžitě přestane být ověřený.")) return;
            api("v1/admin/projects/" + encodeURIComponent(currentProject) +
              "/api-keys/" + k.id + "/revoke",
              { method: "POST", body: JSON.stringify({ confirm: true }) })
              .then(function () { loadApiKeys(); })
              .catch(function (e) { state.textContent = "Chyba: " +
                ((e.data && e.data.message) || e.message); state.className = "err"; });
          });
          row.appendChild(rotate); row.appendChild(revoke);
          card.appendChild(row);
        }
        list.appendChild(card);
      });
    })
    .catch(function (e) {
      box.dataset.ready = "1";
      state.textContent = "API klíče se nepodařilo načíst: " +
        ((e.data && e.data.message) || e.message);
      state.className = "err";
    });
}
document.getElementById("apiKeyForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var state = document.getElementById("apiKeysState");
  if (!currentProject) return;
  if (!window.confirm("Vytvořit Synthesis API klíč pro projekt " +
    projectName(currentProject) + "? Hodnota se ukáže právě jednou.")) return;
  var scopes = Array.prototype.map.call(
    document.querySelectorAll("#apiKeyScopeChips input:checked"),
    function (x) { return x.value; });
  if (!scopes.length) {
    state.textContent = "Vyberte aspoň jeden scope klíče."; state.className = "err"; return;
  }
  api("v1/admin/projects/" + encodeURIComponent(currentProject) + "/api-keys", {
    method: "POST",
    body: JSON.stringify({
      name: document.getElementById("apiKeyName").value.trim(),
      environment: document.getElementById("apiKeyEnv").value,
      scopes: scopes
    })
  }).then(function (res) {
    showApiKeyOnce(res.apiKeyValue, res.warning);
    loadApiKeys();
  }).catch(function (e) {
    state.textContent = "Klíč se nepodařilo vytvořit: " +
      ((e.data && e.data.message) || e.message);
    state.className = "err";
  });
});

// ---- Agentní tokeny konektoru (1.20.13) ----
var AGENT_SCOPES_UI = ["control:read", "licences:read", "support:read",
  "content:read", "audit:read", "help:read",
  "messages:read", "messages:write", "admin:write"];
function renderAgentScopeChips() {
  var box = document.getElementById("agentTokenScopeChips");
  if (!box || box.children.length) return;
  AGENT_SCOPES_UI.forEach(function (scope) {
    var label = el("label", null, "scopechip");
    var input = document.createElement("input");
    input.type = "checkbox"; input.value = scope;
    // Nejmenší přístup ve výchozím stavu: zbytek scopes
    // administrátor vědomě zaškrtne podle účelu tokenu.
    input.checked = scope === "control:read" || scope === "help:read";
    label.appendChild(input);
    label.appendChild(document.createTextNode(" " + scope));
    box.appendChild(label);
  });
}
function showAgentTokenOnce(value, warning) {
  var box = document.getElementById("agentTokenOnce");
  if (!box) return;
  box.hidden = false; box.textContent = "";
  box.appendChild(el("p", warning || "Token se ukazuje právě jednou.", "warn"));
  var input = document.createElement("input");
  input.type = "text"; input.readOnly = true; input.value = value;
  input.setAttribute("aria-label",
    "Nový agentní token, ukazuje se právě jednou");
  input.style.width = "100%";
  input.autocomplete = "off"; input.spellcheck = false;
  box.appendChild(input);
  var hide = el("button", "Skrýt a vymazat hodnotu", "danger");
  hide.type = "button";
  hide.addEventListener("click", function () {
    input.value = ""; box.textContent = ""; box.hidden = true;
  });
  box.appendChild(hide);
  input.focus(); input.select();
}
function loadAgentTokens() {
  var box = document.getElementById("agentTokensBox");
  var state = document.getElementById("agentTokensState");
  var list = document.getElementById("agentTokensList");
  if (!box) return;
  renderAgentScopeChips();
  api("v1/admin/agent-tokens").then(function (data) {
    box.dataset.ready = "1"; showCategory(currentCategory, true);
    list.textContent = "";
    state.className = "";
    state.textContent = data.agentTokens.length
      ? "Agentních tokenů: " + data.agentTokens.length +
        ". Hodnoty se nezobrazují, jen prefix a stav."
      : "Zatím žádný agentní token — konektor není připojený.";
    data.agentTokens.forEach(function (t) {
      var card = el("div", null, "item-card");
      card.appendChild(el("b",
        t.name + " · " + t.prefix + "… · " +
        (t.subjectType === "volunteer"
          ? "dobrovolník " + (t.subjectEmail || t.subjectId)
          : "AI agent") + " · " +
        (t.status === "revoked" ? "zneplatněný"
          : t.status === "expired" ? "vypršelý" : "aktivní")));
      card.appendChild(el("div",
        "Scopes: " + t.scopes.join(", ") +
        " · projekty: " + (t.projectScope === "all"
          ? "všechny" : t.projectIds.join(", ")) +
        " · expirace " + fmtDate(t.expiresAt) +
        " · poslední použití " + fmtDate(t.lastUsedAt), "muted"));
      if (t.status !== "revoked") {
        var row = el("div", null, "row");
        // Rotovat jde jen aktivní token; vypršelý se vydává
        // vědomě znovu jako nový (server rotaci odmítne).
        var rotate = el("button", "Rotovat token"); rotate.type = "button";
        rotate.hidden = t.status !== "active";
        rotate.addEventListener("click", function () {
          if (!window.confirm("Rotovat agentní token " + t.prefix +
            "…? Vznikne nový, starý zůstane platný do zneplatnění.")) return;
          api("v1/admin/agent-tokens/" + t.id + "/rotate",
            { method: "POST", body: JSON.stringify({ confirm: true }) })
            .then(function (res) {
              showAgentTokenOnce(res.agentTokenValue, res.warning);
              loadAgentTokens();
            })
            .catch(function (e) { state.textContent = "Chyba: " +
              ((e.data && e.data.message) || e.message);
              state.className = "err"; });
        });
        var revoke = el("button", "Zneplatnit token", "danger");
        revoke.type = "button";
        revoke.addEventListener("click", function () {
          if (!window.confirm("Zneplatnit agentní token " + t.prefix +
            "…? Konektor s ním okamžitě přestane být ověřený.")) return;
          api("v1/admin/agent-tokens/" + t.id + "/revoke",
            { method: "POST", body: JSON.stringify({ confirm: true }) })
            .then(function () { loadAgentTokens(); })
            .catch(function (e) { state.textContent = "Chyba: " +
              ((e.data && e.data.message) || e.message);
              state.className = "err"; });
        });
        row.appendChild(rotate); row.appendChild(revoke);
        card.appendChild(row);
      }
      list.appendChild(card);
    });
  }).catch(function (e) {
    box.dataset.ready = "1";
    state.textContent = "Agentní tokeny se nepodařilo načíst: " +
      ((e.data && e.data.message) || e.message);
    state.className = "err";
  });
  api("v1/admin/agent-policy").then(function (data) {
    var p = data.policy;
    document.getElementById("agentPolicyState").textContent =
      "Verze politiky " + p.version + ", účinná od " +
      fmtDate(p.effectiveAt) + ". Zápis: " +
      (p.rules.writeEnabled ? "povolený" : "vypnutý") +
      ", koncepty: " + (p.rules.draftEnabled ? "povolené" : "vypnuté") + ".";
    document.getElementById("agentPolicyMaxList").value =
      p.rules.maxListLimit;
    document.getElementById("agentPolicyMaxAudit").value =
      p.rules.maxAuditLimit;
    document.getElementById("agentPolicySupportBodies").value =
      String(Boolean(p.rules.supportBodies));
  }).catch(function () { /* stav tokenů výše chybu ukáže */ });
  api("v1/admin/agent-approvals").then(function (data) {
    var box2 = document.getElementById("agentApprovalsList");
    box2.textContent = "";
    if (!data.approvals.length) {
      box2.appendChild(el("p", "Žádné schvalovací záznamy.", "muted"));
      return;
    }
    data.approvals.forEach(function (a) {
      box2.appendChild(el("div",
        "#" + a.id + " · " + a.action + " · projekt " +
        (a.productId || "—") + " · token " + a.tokenId + " · " +
        a.status + " · do " + fmtDate(a.expiresAt), "item-card"));
    });
  }).catch(function () { /* viz výše */ });
  api("v1/admin/agent-messages").then(function (data) {
    var box3 = document.getElementById("agentMessagesList");
    box3.textContent = "";
    if (!data.messages.length) {
      box3.appendChild(el("p", "Žádné zprávy ve schránce.", "muted"));
      return;
    }
    data.messages.forEach(function (m) {
      box3.appendChild(el("div",
        "#" + m.id + " · " + m.subject + " · " + m.status +
        " · pro " + (m.recipientEmail || m.recipientSubjectId ||
          m.recipientRole || "—") + " · priorita " + m.priority +
        " · do " + fmtDate(m.expiresAt), "item-card"));
    });
  }).catch(function () { /* viz výše */ });
}
document.getElementById("agentOptinForm").addEventListener("submit",
  function (ev) {
    ev.preventDefault();
    if (!window.confirm("Uložit opt-in schránky? Zapnutý opt-in znamená, že dobrovolník se schránkou souhlasil.")) return;
    api("v1/admin/agent-message-optins", {
      method: "POST",
      body: JSON.stringify({
        subjectId: document.getElementById("agentOptinSubjectId")
          .value.trim(),
        subjectEmail: document.getElementById("agentOptinEmail")
          .value.trim() || null,
        optedIn: document.getElementById("agentOptinValue")
          .value === "true"
      })
    }).then(function () { loadAgentTokens(); })
      .catch(function (e) {
        document.getElementById("agentTokensState").textContent =
          "Opt-in se nepodařilo uložit: " +
          ((e.data && e.data.message) || e.message);
      });
  });
document.getElementById("agentTokenForm").addEventListener("submit",
  function (ev) {
    ev.preventDefault();
    var state = document.getElementById("agentTokensState");
    var subject = document.getElementById("agentTokenSubject").value;
    var projectsRaw = document.getElementById("agentTokenProjects")
      .value.trim();
    var allProjects = projectsRaw.toUpperCase() === "ALL";
    var scopes = Array.prototype.map.call(
      document.querySelectorAll("#agentTokenScopeChips input:checked"),
      function (x) { return x.value; });
    if (!scopes.length) {
      state.textContent = "Vyberte aspoň jeden scope tokenu.";
      state.className = "err"; return;
    }
    if (!window.confirm("Vytvořit agentní token? Hodnota se ukáže právě jednou.")) return;
    api("v1/admin/agent-tokens", {
      method: "POST",
      body: JSON.stringify({
        name: document.getElementById("agentTokenName").value.trim(),
        subjectType: subject,
        subjectId: document.getElementById("agentTokenSubjectId")
          .value.trim() || null,
        subjectEmail: document.getElementById("agentTokenSubjectEmail")
          .value.trim() || null,
        scopes: scopes,
        allProjects: allProjects,
        projectIds: allProjects ? [] : projectsRaw.split(",")
          .map(function (x) { return x.trim(); }).filter(Boolean),
        expiresDays: Number(
          document.getElementById("agentTokenExpiry").value) || 90
      })
    }).then(function (res) {
      showAgentTokenOnce(res.agentTokenValue, res.warning);
      loadAgentTokens();
    }).catch(function (e) {
      state.textContent = "Token se nepodařilo vytvořit: " +
        ((e.data && e.data.message) || e.message);
      state.className = "err";
    });
  });
document.getElementById("agentPolicyForm").addEventListener("submit",
  function (ev) {
    ev.preventDefault();
    var state = document.getElementById("agentPolicyState");
    if (!window.confirm("Uložit novou verzi politiky konektoru? Platí okamžitě a zapíše se do auditu.")) return;
    api("v1/admin/agent-policy", {
      method: "PUT",
      body: JSON.stringify({
        confirm: true,
        maxListLimit: Number(
          document.getElementById("agentPolicyMaxList").value),
        maxAuditLimit: Number(
          document.getElementById("agentPolicyMaxAudit").value),
        supportBodies: document.getElementById(
          "agentPolicySupportBodies").value === "true"
      })
    }).then(function () { loadAgentTokens(); })
      .catch(function (e) {
        state.textContent = "Politiku se nepodařilo uložit: " +
          ((e.data && e.data.message) || e.message);
        state.className = "err";
      });
  });

function loadSamSections() {
  // Globální sekce vždy, sekce Sama jen v projektu Sama:
  // na hlavní stránce a v jiném projektu se backend Sama
  // vůbec nevolá a jeho nedostupnost tam nehlásí chybu.
  loadAccountSessions();
  loadAgentTokens();
  loadControlAudit();
  loadOperations(false);
  if (!samProjectActive()) { markReady("settingsBox"); return; }
  loadSettings();
  loadSamOverview();
  loadWebOverview();
  loadUsers();
  loadTickets();
  loadTicketTemplates();
  loadFeedbackAdmin();
  loadStats();
  loadBackendAudit();
}

function load() {
  var q = currentProject ? ("?productId=" + encodeURIComponent(currentProject)) : "";
  loading = true; renderSync();
  document.getElementById("refresh").disabled = true;
  setMsg("Načítám potvrzený stav…", "");
  return Promise.all([
    api("v1/admin/overview"),
    api("v1/admin/products"),
    api("v1/admin/installations" + q)
  ]).then(function (res) {
    volunteersConfigured = res[0].volunteersConfigured !== false;
    controlOverview = res[0];
    renderOverview(res[0].overview);
    renderHealth();
    if (samProjectActive()) { loadVolunteers(); loadSamLicenses(); }
    loadSamSections();
    products = res[1].products;
    if (currentProject && products.some(function (p) {
          return p.productId === currentProject && p.status === "archived";
        })) {
      // Archivovaný projekt nejde otevřít ani obnovením stránky.
      clearProject();
      viewMode = "home";
      showCategory("projekty");
      setMsg("Vybraný projekt je archivovaný a v Controlu ho nejde otevřít. Data zůstávají; detail a obnovení jsou na kartě projektu.", "warn");
    }
    if (currentProject &&
        !products.some(function (p) { return p.productId === currentProject; })) {
      // Vybraný projekt účet (už) nemá: zpět na výběr projektu.
      clearProject();
      viewMode = "home";
      showCategory("projekty");
    }
    renderProjectCards();
    loadHomeAttention();
    renderOverview(res[0].overview);
    renderNav();
    if (currentProject) { loadMenuRedirects(); loadApiKeys(); }
    loadAdminAccounts();
    renderFeatures();
    renderInstallations(res[2].installations);
    lastSyncAt = new Date(); syncStale = false;
    setMsg("Potvrzený stav načten " + lastSyncAt.toLocaleTimeString("cs-CZ") + ".", "ok");
    loadAudit();
  }).catch(function (e) {
    // Chyba sítě: starý potvrzený stav zůstává, ale označený
    // jako možná neaktuální — nikdy se netváří jako čerstvý.
    if (lastSyncAt) syncStale = true;
    if (e.status === 401) { location.assign(base + "admin"); return; }
    setMsg("Chyba: " + e.message +
      (lastSyncAt ? " Zobrazený stav je z " + lastSyncAt.toLocaleTimeString("cs-CZ") +
        " a nemusí být aktuální." : ""), "err");
  }).then(function () {
    loading = false;
    document.getElementById("refresh").disabled = false;
    renderFeatures(); renderSync();
  });
}

function setAccountMenu(open) {
  var menu = document.getElementById("accountMenu");
  var btn = document.getElementById("accountBtn");
  if (menu) menu.hidden = !open;
  if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
}
document.getElementById("accountBtn").addEventListener("click", function () {
  var menu = document.getElementById("accountMenu");
  setAccountMenu(Boolean(menu && menu.hidden));
});
document.addEventListener("click", function (ev) {
  var wrap = document.querySelector(".accountwrap");
  if (wrap && !wrap.contains(ev.target)) setAccountMenu(false);
});
document.addEventListener("keydown", function (ev) {
  if (ev.key === "Escape") setAccountMenu(false);
});
document.querySelectorAll("[data-account-action]").forEach(function (b) {
  b.addEventListener("click", function () {
    setAccountMenu(false);
    if (b.dataset.accountAction === "obnovit") {
      document.getElementById("refresh").click(); return;
    }
    if (b.dataset.accountAction === "heslo") {
      showCategory("nastaveni");
      var field = document.getElementById("currentPassword");
      if (field) { field.scrollIntoView(); field.focus(); }
      return;
    }
    showCategory(b.dataset.accountAction);
    window.scrollTo(0, 0);
  });
});
document.getElementById("notificationsBtn").addEventListener("click", function () {
  var scroll = function () {
    var title = document.getElementById("notificationsTitle");
    if (title) { title.scrollIntoView(); }
  };
  if (currentCategory === "projekty") { scroll(); return; }
  goHome();
  setTimeout(scroll, 350);
});
document.getElementById("logout").addEventListener("click", function () {
  api("v1/admin/logout", { method: "POST", body: "{}" })
    .catch(function () { /* i při chybě se vrátíme na přihlášení */ })
    .then(function () { location.assign(base + "admin"); });
});
document.getElementById("refresh").addEventListener("click", load);
document.getElementById("installationSearch").addEventListener("input", function () { renderInstallations(installationsCache); });
document.getElementById("installationStatus").addEventListener("change", function () { renderInstallations(installationsCache); });

// Jednotná administrace všech projektů Synthesis (Jiří
// 15. 12. 2026 19:45) s dvoustupňovým ovládáním (20:50):
// hlavní stránka výběr projektu + globální nastavení, po
// výběru samostatné ovládání projektu.
// RBAC je výchozí model pro každý projekt: administrátor Controlu, dobrovolník jen
// podle role a individuálních oprávnění svého
// projektu/kanálu, nejmenší přístup a audit každé mutace.
// Admin účet může být omezený jen na některé projekty (scope
// restricted, server vynucuje při každém požadavku).

// ---- Menu webu + Přesměrování (15. 12. 2026) ----
// Napojeno na backend API Controlu
// v1/admin/projects/:productId/menus|redirects (per projekt,
// session + CSRF přes api(), každá mutace auditovaná na
// serveru). Menu i přesměrování patří vždy jen vybranému
// projektu z hlavní stránky. Prvky navigace/patičky
// stránek Sama dál patří editoru webu (hluboký odkaz níže).
function effectiveProjectId() { return currentProject; }
function projectApiPath(kind) {
  return "v1/admin/projects/" + encodeURIComponent(effectiveProjectId()) + "/" + kind;
}
function projectApiError(e) {
  if (e.data && e.data.message) return e.data.message;
  var map = {
    menu_exists: "Menu s tímto klíčem a jazykem už v projektu existuje.",
    invalid_menu_key: "Klíč menu musí začínat malým písmenem a smí obsahovat jen malá písmena, číslice, pomlčku a podtržítko.",
    invalid_menu_name: "Vyplňte název menu (nejvýš 120 znaků).",
    invalid_menu_lang: "Jazyk menu musí být dvoupísmenný kód (cs/sk).",
    menu_key_immutable: "Klíč menu nejde změnit; založte nové menu a položky přesuňte.",
    menu_not_found: "Menu se nenašlo (možná ho mezitím někdo smazal). Obnovte seznam.",
    menu_item_not_found: "Položka menu se nenašla (možná ji mezitím někdo smazal). Obnovte seznam.",
    invalid_menu_item_label: "Vyplňte text položky (nejvýš 120 znaků).",
    invalid_menu_item_url: "Adresa položky musí být cesta na webu (/…), https adresa, mailto: nebo tel:.",
    invalid_menu_item_parent: "Zvolená nadřazená položka v tomto menu není.",
    invalid_menu_item_order: "Pořadí musí obsahovat právě všechny položky menu, každou jednou.",
    invalid_menu_item_target: "Cíl odkazu musí být stejné, nebo nové okno.",
    invalid_menu_item_enabled: "Stav položky musí být zapnuto/vypnuto.",
    menu_item_cycle: "Položku nejde přesunout pod její vlastní podpoložku.",
    menu_item_too_deep: "Menu smí mít nejvýš 4 úrovně; sem už položku vnořit nejde.",
    menu_item_has_children: "Položka má podpoložky; nejdřív je přesuňte nebo smažte.",
    menu_items_limit: "Menu už má nejvyšší povolený počet položek (500).",
    redirect_exists: "Přesměrování z této cesty pro zvolený jazyk už existuje.",
    redirect_loop: "Přesměrování by vytvořilo smyčku (cesta by se vracela sama na sebe).",
    redirect_not_found: "Přesměrování se nenašlo (možná ho mezitím někdo smazal). Obnovte seznam.",
    invalid_redirect_source: "Původní cesta musí začínat lomítkem, bez mezer, ? , # a zpětného lomítka.",
    invalid_redirect_target: "Nová adresa musí být cesta na stejném webu (/…), nebo https adresa.",
    invalid_redirect_status_code: "Typ přesměrování musí být 301, 302, 307 nebo 308.",
    invalid_redirect_enabled: "Stav přesměrování musí být zapnuto/vypnuto.",
    invalid_redirect_lang: "Jazyk musí být cs, sk, nebo oba.",
    invalid_redirect_note: "Poznámka smí mít nejvýš 300 znaků.",
    unknown_product: "Projekt se nenašel. Vyberte projekt na hlavní stránce znovu.",
    project_access_denied: "K tomuto projektu nemáte oprávnění.",
    invalid_body: "Server požadavek odmítl jako neplatný. Zkontrolujte vyplněná pole."
  };
  return map[e.message] || ("Chyba: " + e.message);
}
function setMenuState(text, cls) {
  var n = document.getElementById("menuState");
  if (n) { n.textContent = text; n.className = cls || ""; }
}
function setRedirectState(text, cls) {
  var n = document.getElementById("redirectState");
  if (n) { n.textContent = text; n.className = cls || ""; }
}

var menusCache = [];
var redirectsCache = [];
var editingMenuId = null;
var editingMenuItem = null; // "menuId:itemId"
var editingRedirectId = null;

function menuChildren(items, parentId) {
  return items.filter(function (i) { return (i.parentId || null) === parentId; })
    .sort(function (a, b) { return a.sortOrder - b.sortOrder || a.id - b.id; });
}
function menuFlat(items) {
  var out = [];
  function walk(parentId, depth) {
    menuChildren(items, parentId).forEach(function (item) {
      out.push({ item: item, depth: depth });
      walk(item.id, depth + 1);
    });
  }
  walk(null, 1);
  return out;
}
function menuDescendantIds(items, itemId) {
  var ids = {};
  function walk(parentId) {
    menuChildren(items, parentId).forEach(function (item) {
      ids[item.id] = true;
      walk(item.id);
    });
  }
  walk(itemId);
  return ids;
}
function menuField(labelText, input) {
  var f = el("div", null, "field");
  var label = el("label", labelText);
  if (input.id) label.setAttribute("for", input.id);
  f.appendChild(label);
  f.appendChild(input);
  return f;
}
function menuTextInput(id, value, placeholder, maxLength) {
  var input = document.createElement("input");
  input.type = "text";
  if (id) input.id = id;
  input.autocomplete = "off";
  if (maxLength) input.maxLength = maxLength;
  if (placeholder) input.placeholder = placeholder;
  input.value = value || "";
  return input;
}
function menuParentSelect(menu, item) {
  var select = document.createElement("select");
  var root = el("option", "— hlavní úroveň —");
  root.value = "";
  select.appendChild(root);
  var excluded = item ? menuDescendantIds(menu.items, item.id) : {};
  menuFlat(menu.items).forEach(function (entry) {
    if (item && entry.item.id === item.id) return;
    if (excluded[entry.item.id]) return;
    var o = el("option",
      new Array(entry.depth).join("— ") + entry.item.label);
    o.value = String(entry.item.id);
    select.appendChild(o);
  });
  select.value = item && item.parentId ? String(item.parentId) : "";
  return select;
}
// Formulář položky menu: přidání (item=null) i úprava.
function menuItemForm(menu, item) {
  var form = el("form", null, item ? "subform" : "");
  var grid = el("div", null, "formgrid");
  var labelInput = menuTextInput(null, item ? item.label : "", "Např. Domů", 120);
  var urlInput = menuTextInput(null, item ? item.url : "", "/domu nebo https://…", 1000);
  urlInput.setAttribute("inputmode", "url");
  var parentSelect = menuParentSelect(menu, item);
  var targetSelect = document.createElement("select");
  [["_self", "Stejné okno"], ["_blank", "Nové okno"]].forEach(function (pair) {
    var o = el("option", pair[1]);
    o.value = pair[0];
    targetSelect.appendChild(o);
  });
  targetSelect.value = item ? item.target : "_self";
  grid.appendChild(menuField("Text položky", labelInput));
  grid.appendChild(menuField("Adresa odkazu", urlInput));
  grid.appendChild(menuField("Nadřazená položka", parentSelect));
  grid.appendChild(menuField("Otevřít v", targetSelect));
  form.appendChild(grid);
  var check = el("label", null, "checkrow");
  var enabledInput = document.createElement("input");
  enabledInput.type = "checkbox";
  enabledInput.checked = item ? item.enabled : true;
  check.appendChild(enabledInput);
  check.appendChild(document.createTextNode("Zapnutá (zobrazí se na webu)"));
  form.appendChild(check);
  var row = el("div", null, "row");
  var save = el("button", item ? "Uložit položku" : "Přidat položku", "primary");
  save.type = "submit";
  row.appendChild(save);
  if (item) {
    var cancel = el("button", "Zrušit úpravu");
    cancel.type = "button";
    cancel.addEventListener("click", function () {
      editingMenuItem = null;
      renderMenus();
    });
    row.appendChild(cancel);
  }
  form.appendChild(row);
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var label = labelInput.value.trim();
    var url = urlInput.value.trim();
    if (!label) { setMenuState("Vyplňte text položky.", "err"); return; }
    if (!url || /\\s/.test(url)) {
      setMenuState("Adresa položky musí být cesta na webu (/…), https adresa, mailto: nebo tel:, bez mezer.", "err");
      return;
    }
    var body = {
      label: label,
      url: url,
      parentId: parentSelect.value ? Number(parentSelect.value) : null,
      target: targetSelect.value,
      enabled: enabledInput.checked
    };
    save.disabled = true;
    setMenuState(item ? "Ukládám položku…" : "Přidávám položku…", "");
    var path = projectApiPath("menus") + "/" + menu.id + "/items" +
      (item ? "/" + item.id : "");
    api(path, {
      method: item ? "PATCH" : "POST",
      body: JSON.stringify(body)
    }).then(function () {
      editingMenuItem = null;
      return loadMenus("Položka „" + label + "“ uložena a potvrzena serverem.");
    }).catch(function (e) {
      save.disabled = false;
      setMenuState("Položku se nepodařilo uložit: " + projectApiError(e), "err");
    });
  });
  return form;
}
function menuEditForm(menu) {
  var form = el("form", null, "subform");
  var grid = el("div", null, "formgrid");
  var nameInput = menuTextInput(null, menu.name, "Název menu", 120);
  var langSelect = document.createElement("select");
  [["cs", "Čeština (cs)"], ["sk", "Slovenčina (sk)"]].forEach(function (pair) {
    var o = el("option", pair[1]);
    o.value = pair[0];
    langSelect.appendChild(o);
  });
  if (menu.lang !== "cs" && menu.lang !== "sk") {
    var extra = el("option", menu.lang);
    extra.value = menu.lang;
    langSelect.appendChild(extra);
  }
  langSelect.value = menu.lang;
  grid.appendChild(menuField("Název menu", nameInput));
  grid.appendChild(menuField("Jazyk menu", langSelect));
  form.appendChild(grid);
  form.appendChild(el("p",
    "Klíč menu „" + menu.key + "“ nejde změnit.", "muted"));
  var row = el("div", null, "row");
  var save = el("button", "Uložit menu", "primary");
  save.type = "submit";
  var cancel = el("button", "Zrušit úpravu");
  cancel.type = "button";
  cancel.addEventListener("click", function () {
    editingMenuId = null;
    renderMenus();
  });
  row.appendChild(save);
  row.appendChild(cancel);
  form.appendChild(row);
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (!nameInput.value.trim()) {
      setMenuState("Vyplňte název menu.", "err");
      return;
    }
    save.disabled = true;
    api(projectApiPath("menus") + "/" + menu.id, {
      method: "PATCH",
      body: JSON.stringify({ name: nameInput.value.trim(), lang: langSelect.value })
    }).then(function () {
      editingMenuId = null;
      return loadMenus("Menu uloženo a potvrzeno serverem.");
    }).catch(function (e) {
      save.disabled = false;
      setMenuState("Menu se nepodařilo uložit: " + projectApiError(e), "err");
    });
  });
  return form;
}
function moveMenuItem(menu, item, dir, btn) {
  var siblings = menuChildren(menu.items, item.parentId || null);
  var idx = siblings.map(function (i) { return i.id; }).indexOf(item.id);
  var other = siblings[idx + dir];
  if (!other) return;
  siblings[idx] = other;
  siblings[idx + dir] = item;
  var overrideIds = siblings.map(function (i) { return i.id; });
  var order = [];
  function walk(parentId) {
    var kids = parentId === (item.parentId || null)
      ? overrideIds.map(function (id) {
          return menu.items.filter(function (i) { return i.id === id; })[0];
        })
      : menuChildren(menu.items, parentId);
    kids.forEach(function (kid) {
      order.push(kid.id);
      walk(kid.id);
    });
  }
  walk(null);
  btn.disabled = true;
  api(projectApiPath("menus") + "/" + menu.id + "/items/order", {
    method: "PUT",
    body: JSON.stringify({ itemIds: order })
  }).then(function () {
    return loadMenus("Pořadí položek uloženo a potvrzeno serverem.");
  }).catch(function (e) {
    btn.disabled = false;
    setMenuState("Pořadí se nepodařilo uložit: " + projectApiError(e), "err");
  });
}
function renderMenus() {
  var box = document.getElementById("menuList");
  if (!box) return;
  box.textContent = "";
  if (!menusCache.length) {
    box.appendChild(el("p",
      "Projekt zatím nemá žádné menu. Založte první menu formulářem níže (např. klíč „hlavni“).",
      "muted"));
    return;
  }
  menusCache.forEach(function (menu) {
    var card = el("div", null, "menu-card");
    var head = el("div");
    head.appendChild(el("b", menu.name + " "));
    head.appendChild(el("span", menu.key + " · " + menu.lang, "badge"));
    head.appendChild(el("span",
      " " + menu.items.length + " položek", "muted"));
    card.appendChild(head);
    var menuRow = el("div", null, "row");
    menuRow.style.marginTop = "10px";
    var editMenu = el("button", "Upravit menu");
    editMenu.type = "button";
    editMenu.addEventListener("click", function () {
      editingMenuId = editingMenuId === menu.id ? null : menu.id;
      renderMenus();
    });
    var deleteMenu = el("button", "Smazat menu", "danger");
    deleteMenu.type = "button";
    deleteMenu.addEventListener("click", function () {
      if (!window.confirm("Smazat menu „" + menu.name + "“ (" + menu.key +
          ", " + menu.lang + ") včetně všech položek?")) return;
      deleteMenu.disabled = true;
      api(projectApiPath("menus") + "/" + menu.id, { method: "DELETE" })
        .then(function () {
          return loadMenus("Menu „" + menu.name + "“ smazáno.");
        })
        .catch(function (e) {
          deleteMenu.disabled = false;
          setMenuState("Menu se nepodařilo smazat: " + projectApiError(e), "err");
        });
    });
    menuRow.appendChild(editMenu);
    menuRow.appendChild(deleteMenu);
    card.appendChild(menuRow);
    if (editingMenuId === menu.id) card.appendChild(menuEditForm(menu));
    if (!menu.items.length) {
      card.appendChild(el("p", "Menu zatím nemá položky.", "muted"));
    }
    menuFlat(menu.items).forEach(function (entry) {
      var item = entry.item;
      var row = el("div", null, "menu-item" + (item.enabled ? "" : " off"));
      row.style.marginLeft = ((entry.depth - 1) * 18) + "px";
      var title = el("div");
      title.appendChild(el("b", item.label + " "));
      if (!item.enabled) title.appendChild(el("span", "vypnutá", "badge pending"));
      if (item.target === "_blank") {
        title.appendChild(el("span", " nové okno", "badge"));
      }
      row.appendChild(title);
      row.appendChild(el("div", item.url, "muted mono"));
      var actions = el("div", null, "row");
      var siblings = menuChildren(menu.items, item.parentId || null);
      var idx = siblings.map(function (i) { return i.id; }).indexOf(item.id);
      var up = el("button", "↑ Nahoru");
      up.type = "button";
      up.disabled = idx <= 0;
      up.setAttribute("aria-label", "Posunout položku " + item.label + " nahoru");
      up.addEventListener("click", function () { moveMenuItem(menu, item, -1, up); });
      var down = el("button", "↓ Dolů");
      down.type = "button";
      down.disabled = idx >= siblings.length - 1;
      down.setAttribute("aria-label", "Posunout položku " + item.label + " dolů");
      down.addEventListener("click", function () { moveMenuItem(menu, item, 1, down); });
      var edit = el("button", "Upravit");
      edit.type = "button";
      edit.addEventListener("click", function () {
        var key = menu.id + ":" + item.id;
        editingMenuItem = editingMenuItem === key ? null : key;
        renderMenus();
      });
      var toggle = el("button", item.enabled ? "Vypnout" : "Zapnout");
      toggle.type = "button";
      toggle.addEventListener("click", function () {
        toggle.disabled = true;
        api(projectApiPath("menus") + "/" + menu.id + "/items/" + item.id, {
          method: "PATCH",
          body: JSON.stringify({ enabled: !item.enabled })
        }).then(function () {
          return loadMenus("Položka „" + item.label + "“ " +
            (item.enabled ? "vypnuta." : "zapnuta."));
        }).catch(function (e) {
          toggle.disabled = false;
          setMenuState("Změnu se nepodařilo uložit: " + projectApiError(e), "err");
        });
      });
      var del = el("button", "Smazat", "danger");
      del.type = "button";
      del.addEventListener("click", function () {
        if (!window.confirm("Smazat položku menu „" + item.label + "“?")) return;
        del.disabled = true;
        api(projectApiPath("menus") + "/" + menu.id + "/items/" + item.id,
          { method: "DELETE" })
          .then(function () {
            return loadMenus("Položka „" + item.label + "“ smazána.");
          })
          .catch(function (e) {
            del.disabled = false;
            setMenuState("Položku se nepodařilo smazat: " + projectApiError(e), "err");
          });
      });
      actions.appendChild(up);
      actions.appendChild(down);
      actions.appendChild(edit);
      actions.appendChild(toggle);
      actions.appendChild(del);
      row.appendChild(actions);
      if (editingMenuItem === menu.id + ":" + item.id) {
        row.appendChild(menuItemForm(menu, item));
      }
      card.appendChild(row);
    });
    var add = el("details", null, "subform");
    add.appendChild(el("summary", "+ Přidat položku do menu „" + menu.name + "“"));
    add.appendChild(menuItemForm(menu, null));
    card.appendChild(add);
    box.appendChild(card);
  });
}
function loadMenus(successText) {
  var pid = effectiveProjectId();
  if (!successText) setMenuState("Načítám menu projektu…", "muted");
  return api(projectApiPath("menus")).then(function (data) {
    if (pid !== effectiveProjectId()) return;
    menusCache = data.menus || [];
    renderMenus();
    setMenuState(successText ||
      ("Menu projektu načtena (" + menusCache.length + ")."), "ok");
    markReady("menuBox");
  }).catch(function (e) {
    if (pid !== effectiveProjectId()) return;
    menusCache = [];
    var box = document.getElementById("menuList");
    if (box) {
      box.textContent = "";
      box.appendChild(el("div",
        "Menu se nepodařilo načíst: " + projectApiError(e), "unavailable"));
    }
    setMenuState("Menu se nepodařilo načíst.", "err");
    markReady("menuBox");
  });
}
document.getElementById("menuCreateForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var key = document.getElementById("menuKey").value.trim();
  var name = document.getElementById("menuName").value.trim();
  var lang = document.getElementById("menuNewLang").value;
  if (!key || !name) {
    setMenuState("Vyplňte klíč i název menu.", "err");
    return;
  }
  var btn = document.getElementById("menuCreateBtn");
  btn.disabled = true;
  api(projectApiPath("menus"), {
    method: "POST",
    body: JSON.stringify({ key: key, name: name, lang: lang })
  }).then(function () {
    document.getElementById("menuKey").value = "";
    document.getElementById("menuName").value = "";
    return loadMenus("Menu „" + name + "“ (" + key + ", " + lang + ") založeno.");
  }).catch(function (e) {
    setMenuState("Menu se nepodařilo založit: " + projectApiError(e), "err");
  }).then(function () { btn.disabled = false; });
});
function updateMenuEditorLink() {
  var lang = document.getElementById("menuLang").value;
  document.getElementById("menuEditorLink").href = base + "web-admin#menu-" + lang;
}
document.getElementById("menuLang").addEventListener("change", updateMenuEditorLink);
updateMenuEditorLink();

function validateRedirectDraft(source, target, status, lang) {
  var errors = [];
  source = String(source || "").trim();
  target = String(target || "").trim();
  if (!source) errors.push("Vyplňte původní cestu.");
  else if (source.charAt(0) !== "/" || source.indexOf("//") === 0) {
    errors.push("Původní cesta musí začínat jedním lomítkem (např. /stara-stranka).");
  } else if (/[\\s?#\\\\]/.test(source)) {
    errors.push("Původní cesta nesmí obsahovat mezery, ? , # ani zpětné lomítko.");
  } else if (source.split("/").indexOf("..") >= 0) {
    errors.push("Původní cesta nesmí obsahovat ..");
  }
  if (!target) errors.push("Vyplňte novou adresu.");
  else if (/\\s/.test(target)) errors.push("Nová adresa nesmí obsahovat mezery.");
  else if (!((target.charAt(0) === "/" && target.indexOf("//") !== 0) ||
             target.indexOf("https://") === 0)) {
    errors.push("Nová adresa musí být cesta na stejném webu (/nova-stranka), nebo https adresa.");
  }
  if (source && target && source === target) {
    errors.push("Původní a nová adresa nesmí být stejné.");
  }
  if (["301", "302", "307", "308"].indexOf(String(status)) < 0) {
    errors.push("Typ přesměrování musí být 301, 302, 307 nebo 308.");
  }
  if (["cs", "sk", "all"].indexOf(String(lang)) < 0) {
    errors.push("Jazyk musí být cs, sk, nebo oba.");
  }
  return errors;
}
function resetRedirectForm() {
  editingRedirectId = null;
  document.getElementById("redirectFormTitle").textContent = "Nové přesměrování";
  document.getElementById("redirectSource").value = "";
  document.getElementById("redirectTarget").value = "";
  document.getElementById("redirectStatus").value = "301";
  document.getElementById("redirectLang").value = "all";
  document.getElementById("redirectNote").value = "";
  document.getElementById("redirectEnabled").checked = true;
  document.getElementById("redirectSaveBtn").textContent = "Uložit přesměrování";
  document.getElementById("redirectCancelBtn").hidden = true;
}
function renderRedirects() {
  var box = document.getElementById("redirectList");
  if (!box) return;
  box.textContent = "";
  if (!redirectsCache.length) {
    box.appendChild(el("p",
      "Projekt zatím nemá žádné přesměrování. První přidáte formulářem výše.",
      "muted"));
    return;
  }
  redirectsCache.forEach(function (r) {
    var card = el("div", null, "item-card");
    var title = el("div");
    title.appendChild(el("b", r.sourcePath + " → " + r.targetUrl + " "));
    title.appendChild(el("span", String(r.statusCode), "badge"));
    title.appendChild(el("span",
      " " + (r.lang === "all" ? "oba jazyky" : r.lang), "badge"));
    if (!r.enabled) title.appendChild(el("span", " vypnuté", "badge pending"));
    card.appendChild(title);
    if (r.note) card.appendChild(el("div", r.note, "muted"));
    card.appendChild(el("div",
      "Poslední změna " + fmtDate(r.updatedAt), "muted"));
    var actions = el("div", null, "row");
    var edit = el("button", "Upravit");
    edit.type = "button";
    edit.addEventListener("click", function () {
      editingRedirectId = r.id;
      document.getElementById("redirectFormTitle").textContent =
        "Upravit přesměrování " + r.sourcePath;
      document.getElementById("redirectSource").value = r.sourcePath;
      document.getElementById("redirectTarget").value = r.targetUrl;
      document.getElementById("redirectStatus").value = String(r.statusCode);
      document.getElementById("redirectLang").value = r.lang || "all";
      document.getElementById("redirectNote").value = r.note || "";
      document.getElementById("redirectEnabled").checked = Boolean(r.enabled);
      document.getElementById("redirectSaveBtn").textContent = "Uložit změny";
      document.getElementById("redirectCancelBtn").hidden = false;
      document.getElementById("redirectForm").scrollIntoView();
      document.getElementById("redirectSource").focus();
    });
    var toggle = el("button", r.enabled ? "Vypnout" : "Zapnout");
    toggle.type = "button";
    toggle.addEventListener("click", function () {
      toggle.disabled = true;
      api(projectApiPath("redirects") + "/" + r.id, {
        method: "PATCH",
        body: JSON.stringify({ enabled: !r.enabled })
      }).then(function () {
        return loadRedirects("Přesměrování " + r.sourcePath + " " +
          (r.enabled ? "vypnuto." : "zapnuto."));
      }).catch(function (e) {
        toggle.disabled = false;
        setRedirectState("Změnu se nepodařilo uložit: " + projectApiError(e), "err");
      });
    });
    var del = el("button", "Smazat", "danger");
    del.type = "button";
    del.addEventListener("click", function () {
      if (!window.confirm("Smazat přesměrování " + r.sourcePath +
          " → " + r.targetUrl + "?")) return;
      del.disabled = true;
      api(projectApiPath("redirects") + "/" + r.id, { method: "DELETE" })
        .then(function () {
          if (editingRedirectId === r.id) resetRedirectForm();
          return loadRedirects("Přesměrování " + r.sourcePath + " smazáno.");
        })
        .catch(function (e) {
          del.disabled = false;
          setRedirectState("Přesměrování se nepodařilo smazat: " +
            projectApiError(e), "err");
        });
    });
    actions.appendChild(edit);
    actions.appendChild(toggle);
    actions.appendChild(del);
    card.appendChild(actions);
    box.appendChild(card);
  });
}
function loadRedirects(successText) {
  var pid = effectiveProjectId();
  if (!successText) setRedirectState("Načítám přesměrování projektu…", "muted");
  return api(projectApiPath("redirects")).then(function (data) {
    if (pid !== effectiveProjectId()) return;
    redirectsCache = data.redirects || [];
    renderRedirects();
    setRedirectState(successText ||
      ("Přesměrování projektu načtena (" + redirectsCache.length + ")."), "ok");
    markReady("redirectsBox");
  }).catch(function (e) {
    if (pid !== effectiveProjectId()) return;
    redirectsCache = [];
    var box = document.getElementById("redirectList");
    if (box) {
      box.textContent = "";
      box.appendChild(el("div",
        "Přesměrování se nepodařilo načíst: " + projectApiError(e),
        "unavailable"));
    }
    setRedirectState("Přesměrování se nepodařilo načíst.", "err");
    markReady("redirectsBox");
  });
}
function loadMenuRedirects() {
  if (!currentProject) return;
  loadMenus();
  loadRedirects();
}
document.getElementById("redirectCancelBtn").addEventListener("click", function () {
  resetRedirectForm();
  document.getElementById("redirectResult").textContent = "";
});
document.getElementById("redirectForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var source = document.getElementById("redirectSource").value.trim();
  var target = document.getElementById("redirectTarget").value.trim();
  var status = document.getElementById("redirectStatus").value;
  var lang = document.getElementById("redirectLang").value;
  var note = document.getElementById("redirectNote").value.trim();
  var enabled = document.getElementById("redirectEnabled").checked;
  var result = document.getElementById("redirectResult");
  var errors = validateRedirectDraft(source, target, status, lang);
  if (errors.length) {
    result.textContent = errors.join(" ");
    result.className = "err";
    return;
  }
  if (source === "/" && !window.confirm(
      "Opravdu přesměrovat kořen webu (/) na " + target + "?")) return;
  if ((status === "301" || status === "308") && !editingRedirectId &&
      !window.confirm("Typ " + status + " je trvalé přesměrování — " +
        "prohlížeče i vyhledávače si ho pamatují. Uložit?")) return;
  var btn = document.getElementById("redirectSaveBtn");
  btn.disabled = true;
  result.textContent = "Ukládám přesměrování…";
  result.className = "";
  var body = {
    sourcePath: source,
    targetUrl: target,
    statusCode: Number(status),
    lang: lang,
    note: note,
    enabled: enabled
  };
  var path = projectApiPath("redirects") +
    (editingRedirectId ? "/" + editingRedirectId : "");
  api(path, {
    method: editingRedirectId ? "PATCH" : "POST",
    body: JSON.stringify(body)
  }).then(function () {
    resetRedirectForm();
    result.textContent = "Přesměrování " + source + " → " + target +
      " uloženo a potvrzeno serverem" +
      (enabled ? "." : " (vypnuté, pro web zatím neplatí).");
    result.className = "ok";
    return loadRedirects("Přesměrování uloženo.");
  }).catch(function (e) {
    result.textContent = "Přesměrování se nepodařilo uložit: " +
      projectApiError(e);
    result.className = "err";
  }).then(function () { btn.disabled = false; });
});
markReady("menuBox");
markReady("redirectsBox");


// ---- Nápověda, paleta, předvolby, rychlé akce (16. 12. 2026) ----
var API_KEY_SCOPE_LIST = [
  ["heartbeat", "heartbeat — ohlášení projektu", false, true],
  ["features:read", "features:read — čtení přepínačů", false, true],
  ["content:read", "content:read — čtení obsahu", false, false],
  ["content:write", "content:write — zápis obsahu", true, false],
  ["media:read", "media:read — čtení médií", false, false],
  ["media:write", "media:write — zápis médií", true, false],
  ["menu:read", "menu:read — čtení menu", false, false],
  ["menu:write", "menu:write — zápis menu", true, false],
  ["licences:read", "licences:read — čtení licencí", false, false],
  ["licences:write", "licences:write — zápis licencí", true, false],
  ["support:read", "support:read — čtení podpory", false, false],
  ["support:write", "support:write — zápis podpory", true, false],
  ["stats:read", "stats:read — čtení statistik", false, false]
];
function renderScopeChips() {
  var box = document.getElementById("apiKeyScopeChips");
  if (!box || box.children.length) return;
  API_KEY_SCOPE_LIST.forEach(function (d) {
    var label = el("label", null, "scopechip" + (d[2] ? " sensitive" : ""));
    var input = document.createElement("input");
    input.type = "checkbox"; input.value = d[0]; input.checked = d[3];
    label.appendChild(input);
    label.appendChild(el("span", d[1]));
    box.appendChild(label);
  });
}
function recentHelpTopics() { return lsList("synthesis-control-help-recent"); }
function renderHelpRecent() {
  var box = document.getElementById("helpRecent");
  if (!box) return;
  var topics = recentHelpTopics().map(function (id) {
    return HELP_TOPICS.filter(function (t) { return t.id === id; })[0];
  }).filter(Boolean);
  box.hidden = !topics.length;
  box.textContent = "";
  if (!topics.length) return;
  box.appendChild(el("b", "Nedávno čtená témata:"));
  topics.forEach(function (t) {
    var b = el("button", t.title, "chip"); b.type = "button";
    b.addEventListener("click", function () { openHelpTopic(t.id); });
    box.appendChild(b);
  });
}
function openHelpTopic(id) {
  var topic = HELP_TOPICS.filter(function (t) { return t.id === id; })[0];
  showCategory("napoveda"); setDrawer(false); window.scrollTo(0, 0);
  var home = document.getElementById("helpHome");
  var box = document.getElementById("helpTopic");
  if (!topic) {
    if (home) home.hidden = false; if (box) box.hidden = true;
    renderHelpRecent();
    return;
  }
  var recent = recentHelpTopics().filter(function (x) { return x !== topic.id; });
  recent.unshift(topic.id);
  lsSave("synthesis-control-help-recent", recent.slice(0, 5));
  if (home) home.hidden = true;
  if (box) box.hidden = false;
  document.getElementById("helpTopicTitle").textContent = topic.title;
  document.getElementById("helpTopicSummary").textContent = topic.summary;
  var body = document.getElementById("helpTopicBody");
  body.textContent = "";
  topic.sections.forEach(function (sec) {
    body.appendChild(el("h3", sec.h));
    var ul = el("ul");
    sec.items.forEach(function (item) { ul.appendChild(el("li", item)); });
    body.appendChild(ul);
  });
  var rel = document.getElementById("helpRelated");
  if (rel) {
    rel.textContent = "";
    var related = (topic.related || []).map(function (rid) {
      return HELP_TOPICS.filter(function (t) { return t.id === rid; })[0];
    }).filter(Boolean);
    if (related.length) {
      rel.appendChild(el("b", "Související témata:"));
      related.forEach(function (t) {
        var b = el("button", t.title, "chip"); b.type = "button";
        b.addEventListener("click", function () { openHelpTopic(t.id); });
        rel.appendChild(b);
      });
    }
  }
}
function helpCard(t) {
  var card = el("button", null, "helpcard"); card.type = "button";
  card.appendChild(el("b", t.title));
  card.appendChild(el("span", t.summary));
  card.setAttribute("aria-label", "Nápověda: " + t.title);
  card.addEventListener("click", function () { openHelpTopic(t.id); });
  return card;
}
function renderHelpTopics(query) {
  var box = document.getElementById("helpTopics");
  if (!box) return;
  var q = searchNormalize(query || "").trim();
  box.textContent = "";
  var topics = HELP_TOPICS.filter(function (t) {
    return !q || searchNormalize(t.title + " " + t.summary + " " + t.keywords +
      " " + (t.group || "") +
      " " + t.sections.map(function (x) { return x.h + " " + x.items.join(" "); }).join(" ")
    ).indexOf(q) >= 0;
  });
  topics.sort(function (a, b) {
    function score(t) {
      var title = searchNormalize(t.title + " " + t.summary);
      return q && title.indexOf(q) >= 0 ? 0 : 1;
    }
    return score(a) - score(b);
  });
  var count = document.getElementById("helpCount");
  if (count) {
    count.textContent = q
      ? "Nalezeno témat: " + topics.length + " (Enter otevře první)."
      : "Rozcestník: " + HELP_TOPICS.length + " témat podle oblastí. Hledání prochází i text témat, bez ohledu na diakritiku.";
  }
  if (!topics.length) {
    box.appendChild(el("p", "V nápovědě se nic nenašlo. Zkuste třeba: API klíč, přepínače, licence.", "muted"));
    return;
  }
  if (q) {
    var grid = el("div", null, "helpgrid");
    topics.forEach(function (t) { grid.appendChild(helpCard(t)); });
    box.appendChild(grid);
    return;
  }
  var groups = [];
  topics.forEach(function (t) {
    if (groups.indexOf(t.group || "Ostatní") < 0) groups.push(t.group || "Ostatní");
  });
  groups.forEach(function (group) {
    box.appendChild(el("h3", group, "helpgroup"));
    var grid = el("div", null, "helpgrid");
    topics.filter(function (t) { return (t.group || "Ostatní") === group; })
      .forEach(function (t) { grid.appendChild(helpCard(t)); });
    box.appendChild(grid);
  });
}
function renderChangelog() {
  var box = document.getElementById("changelogBox");
  if (!box || box.children.length) return;
  CHANGELOG.forEach(function (rel) {
    var card = el("div", null, "item-card");
    card.appendChild(el("b", "Verze " + rel.version + " · " + rel.date));
    var ul = el("ul");
    rel.items.forEach(function (item) { ul.appendChild(el("li", item)); });
    card.appendChild(ul);
    box.appendChild(card);
  });
}
function applyPrefs() {
  var theme = "light", density = "comfortable";
  try {
    theme = localStorage.getItem("synthesis-control-theme") || "light";
    density = localStorage.getItem("synthesis-control-density") || "comfortable";
  } catch (e) {}
  var dark = theme === "dark" || (theme === "system" && window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches);
  if (dark) document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
  document.body.setAttribute("data-density", density === "compact" ? "compact" : "comfortable");
  var t = document.getElementById("themePref"); if (t) t.value = theme;
  var d = document.getElementById("densityPref"); if (d) d.value = density;
}
function renderQuickActions() {
  var box = document.getElementById("quickActions");
  if (!box) return;
  box.textContent = "";
  var actions = samProjectActive()
    ? [["Funkce a přepínače", "prepinace"], ["Tickety a podněty", "tickety"],
       ["Obsah a aplikace", "obsah"], ["Nový API klíč", "apiklice"],
       ["Bezpečnost a audit", "bezpecnost"]]
    : [["Funkce a přepínače", "prepinace"], ["Licence a instalace", "licence"],
       ["Nový API klíč", "apiklice"], ["Menu webu", "menu"],
       ["Bezpečnost a audit", "bezpecnost"]];
  actions.forEach(function (a) {
    var b = el("button", a[0]); b.type = "button";
    b.addEventListener("click", function () {
      showCategory(a[1]); window.scrollTo(0, 0);
      if (a[1] === "apiklice") {
        var f = document.getElementById("apiKeyName");
        if (f) setTimeout(function () { f.focus(); }, 80);
      }
    });
    box.appendChild(b);
  });
  var home = el("button", "Nový projekt"); home.type = "button";
  home.addEventListener("click", function () {
    goHome();
    setTimeout(function () {
      var f = document.getElementById("newProjectId");
      if (f) { f.scrollIntoView(); f.focus(); }
    }, 120);
  });
  box.appendChild(home);
}
function renderOverviewAttention() {
  var box = document.getElementById("overviewAttention");
  var list = document.getElementById("overviewAttentionList");
  if (!box || !list) return;
  var items = attentionItems().filter(function (i) {
    return i.projectId === currentProject;
  });
  box.hidden = !items.length;
  list.textContent = "";
  items.forEach(function (item) {
    var li = el("li");
    li.appendChild(el("span", item.label));
    var right = el("span", null, "row");
    right.appendChild(el("span", String(item.count), "count"));
    var go = el("button", "Otevřít"); go.type = "button";
    go.setAttribute("aria-label", "Otevřít: " + item.label);
    go.addEventListener("click", function () { showCategory(item.category); });
    right.appendChild(go);
    li.appendChild(right);
    list.appendChild(li);
  });
}
function renderConnectionState() {
  var bar = document.getElementById("connectionState");
  if (bar) bar.hidden = navigator.onLine !== false;
}
window.addEventListener("online", renderConnectionState);
window.addEventListener("offline", renderConnectionState);
function initHelpAndPrefs() {
  renderScopeChips(); renderHelpTopics(""); renderHelpRecent(); renderChangelog(); applyPrefs();
  renderConnectionState();
  var search = document.getElementById("helpSearch");
  if (search) search.addEventListener("input", function () {
    document.getElementById("helpHome").hidden = false;
    document.getElementById("helpTopic").hidden = true;
    renderHelpTopics(search.value);
  });
  if (search) search.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter") return;
    ev.preventDefault();
    var first = document.querySelector("#helpTopics .helpcard");
    if (first) first.click();
  });
  var back = document.getElementById("helpBack");
  if (back) back.addEventListener("click", function () { openHelpTopic(""); });
  var helpBtn = document.getElementById("helpBtn");
  if (helpBtn) helpBtn.addEventListener("click", function () { openHelpTopic(""); });
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest("[data-help-topic]") : null;
    if (t) openHelpTopic(t.dataset.helpTopic);
  });
  ["themePref", "densityPref"].forEach(function (id) {
    var sel = document.getElementById(id);
    if (!sel) return;
    sel.addEventListener("change", function () {
      try {
        localStorage.setItem(id === "themePref"
          ? "synthesis-control-theme" : "synthesis-control-density", sel.value);
      } catch (e) {}
      applyPrefs();
    });
  });
  document.querySelectorAll("[data-status-chip]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      var sel = document.getElementById("projectStatusFilter");
      if (sel) sel.value = chip.dataset.statusChip;
      document.querySelectorAll("[data-status-chip]").forEach(function (c) {
        c.setAttribute("aria-pressed", c === chip ? "true" : "false");
      });
      renderProjectCards();
    });
  });
}

// ---- Globální hledání sekcí a akcí administrace ----
var SEARCH_INDEX = [
  ["Projekty — výběr projektu", "projekty vyber projektu hlavni stranka vsechny projekty", "projekty"],
  ["Vyžaduje pozornost a centrum oznámení", "pozornost oznameni centrum cekajici nedavna aktivita hlavni stranka", "oznameni"],
  ["Přehled projektu", "prehled dashboard zdraví verze služby", "prehled"],
  ["Přepínače funkcí", "prepinace funkce feature flags zapnout vypnout", "prepinace"],
  ["Licence a instalace", "licence instalace klice limity organizace skola", "licence"],
  ["Dobrovolníci", "dobrovolnici e-smlouvy role skoleni schvaleni", "dobrovolnici"],
  ["Uživatelé a účty", "uzivatele ucty rbac role email", "uzivatele"],
  ["Tickety a podněty", "tickety podnety zpravy rodice", "tickety"],
  ["Obsah a novinky (aplikace)", "obsah novinky clanky ankety editor aplikace", "volunteer"],
  ["Knihovna médií", "media obrazky knihovna alt nahled", "volunteer"],
  ["Obsah webu a Puck editor", "web obsah puck editor stranky prvky layout pretahovani", "web-admin"],
  ["Statistiky", "statistiky navstevy treninky anonymni export csv", "statistiky"],
  ["Obsah a aplikace", "obsah aplikace novinky clanky ankety scenare moduly aktivity obrazky media", "obsah"],
  ["Scénáře a moduly", "scenare moduly aktivity svety trenink zatim nejde", "obsah"],
  ["Obrázky a média", "obrazky media knihovna alt nahled ilustrace", "obsah"],
  ["Menu webu", "menu navigace paticka odkazy web prvky", "menu"],
  ["Přesměrování", "presmerovani redirect 301 302 stara nova adresa", "presmerovani"],
  ["Provoz a stav služeb (globální)", "provoz stav sluzeb status health verze diagnostika chyby globalni", "provoz"],
  ["Přehled webu a seznam stránek", "web prehled stranky seznam seo title description canonical og pravni", "web"],
  ["Bezpečnost a audit (globální)", "bezpecnost audit export csv zaznamy globalni citlive prepinace", "bezpecnost"],
  ["Nastavení systému (globální)", "nastaveni konfigurace retence purge uklid globalni", "nastaveni"],
  ["Admin účty a oprávnění k projektům", "admin ucty opravneni projekty restricted scope", "nastaveni"],
  ["Pozvat administrátora (pozvánka)", "pozvanka pozvat administrator ucet odkaz expirace", "nastaveni"],
  ["Přehled rolí a oprávnění", "role opravneni rbac prehled dobrovolnik omezeny neomezeny", "nastaveni"],
  ["Synthesis API klíče projektu", "api klice synthesis projekt prostredi scopes rotace zneplatneni heartbeat pripojeni", "apiklice"],
  ["Agentní tokeny konektoru", "agent token konektor sofie dobrovolnik politika schvaleni scopes", "agenttokeny"],
  ["Nový projekt a archivace projektu", "novy projekt zalozit archivace archivovat obnovit popis detail clenstvi", "projekty"],
  ["Změna hesla a moje session", "heslo zmena hesla ucet session odhlasit ostatni", "heslo"]
];
function searchNormalize(text) {
  return String(text || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function paletteEntries() {
  var entries = SEARCH_INDEX.slice();
  products.forEach(function (prod) {
    entries.push(["Projekt: " + prod.name,
      "projekt " + prod.name + " " + prod.productId + " " + (prod.description || ""),
      "project:" + prod.productId, "projekt"]);
  });
  HELP_TOPICS.forEach(function (t) {
    entries.push(["Nápověda: " + t.title,
      "napoveda " + t.title + " " + t.summary + " " + t.keywords,
      "help:" + t.id, "nápověda"]);
  });
  entries.push(["Akce: Nový projekt", "akce novy projekt zalozit", "projekty", "akce"]);
  entries.push(["Akce: Nový Synthesis API klíč", "akce novy api klic vytvorit", "apiklice", "akce"]);
  entries.push(["Co je nového (changelog)", "changelog co je noveho verze", "changelog", "nápověda"]);
  entries.push(["Akce: Obnovit potvrzený stav", "akce obnovit refresh potvrzeny stav", "obnovit", "akce"]);
  return entries;
}
function searchMatches(query) {
  var q = searchNormalize(query).trim();
  if (!q) return [];
  return paletteEntries().filter(function (entry) {
    return searchNormalize(entry[0] + " " + entry[1]).indexOf(q) >= 0;
  }).slice(0, 10);
}
function openSearchEntry(entry) {
  var target = entry[2];
  closePalette();
  if (target.indexOf("project:") === 0) {
    openProject(target.slice(8)); return;
  }
  if (target.indexOf("help:") === 0) {
    openHelpTopic(target.slice(5)); return;
  }
  if (target === "changelog") {
    openHelpTopic("");
    setTimeout(function () {
      var box = document.getElementById("changelogBox");
      if (box) box.scrollIntoView();
    }, 80);
    return;
  }
  if (target === "obnovit") {
    document.getElementById("refresh").click();
    return;
  }
  document.getElementById("globalSearch").value = "";
  renderSearchResults("");
  setDrawer(false);
  if (target === "volunteer" || target === "web-admin") {
    location.assign(base + target);
    return;
  }
  if (target === "heslo") {
    showCategory("nastaveni");
    var field = document.getElementById("currentPassword");
    if (field) { field.scrollIntoView(); field.focus(); }
    return;
  }
  if (target === "projekty") { goHome(); return; }
  if (target === "oznameni") {
    goHome();
    setTimeout(function () {
      var title = document.getElementById("notificationsTitle");
      if (title) title.scrollIntoView();
    }, 350);
    return;
  }
  if (GLOBAL_CATEGORIES.indexOf(target) >= 0) {
    showCategory(target); window.scrollTo(0, 0); return;
  }
  if (!currentProject) {
    goHome();
    setMsg("Nejdřív vyberte projekt na hlavní stránce.", "warn");
    return;
  }
  if (SAM_CATEGORIES.indexOf(target) >= 0 && !samProjectActive()) {
    setMsg("Tahle sekce patří jen projektu Bezpečně se Samem.", "warn");
    return;
  }
  viewMode = "project";
  showCategory(target);
  window.scrollTo(0, 0);
}
function renderSearchResults(query) {
  var list = document.getElementById("globalSearchResults");
  list.textContent = "";
  var matches = searchMatches(query);
  if (query.trim() && !matches.length) {
    list.appendChild(el("li", "Nic se nenašlo. Zkuste třeba: přepínače, tickety, média, Puck, heslo.", "muted"));
    return;
  }
  matches.forEach(function (entry) {
    var li = el("li");
    var b = el("button"); b.type = "button";
    b.appendChild(el("span", entry[0]));
    b.appendChild(el("span",
      entry[3] ? entry[3]
        : entry[2] === "volunteer" ? "plocha aplikace"
        : entry[2] === "web-admin" ? "plocha webu"
        : entry[2] === "projekty" ? "hlavní stránka"
        : GLOBAL_CATEGORIES.indexOf(entry[2]) >= 0 || entry[2] === "heslo"
          ? "globální nastavení" : "projekt",
      "where"));
    b.addEventListener("click", function () { openSearchEntry(entry); });
    li.appendChild(b);
    list.appendChild(li);
  });
}
document.getElementById("globalSearch").addEventListener("input", function (ev) {
  renderSearchResults(ev.target.value);
});
document.getElementById("globalSearchForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var matches = searchMatches(document.getElementById("globalSearch").value);
  if (matches.length) openSearchEntry(matches[0]);
});
var paletteActive = 0;
function renderPaletteResults(query) {
  var list = document.getElementById("paletteResults");
  if (!list) return;
  list.textContent = "";
  var matches = searchMatches(query);
  if (query.trim() && !matches.length) {
    list.appendChild(el("li", "Nic se nenašlo. Zkuste třeba: projekt, přepínače, API klíč, nápověda.", "muted"));
    return;
  }
  if (!query.trim()) {
    list.appendChild(el("li", "Začněte psát název projektu, sekce, akce nebo tématu nápovědy.", "muted"));
    return;
  }
  if (paletteActive >= matches.length) paletteActive = Math.max(0, matches.length - 1);
  matches.forEach(function (entry, idx) {
    var li = el("li");
    var b = el("button", null, idx === paletteActive ? "active" : null); b.type = "button";
    b.appendChild(el("span", entry[0]));
    b.appendChild(el("span", entry[3] || "sekce", "where"));
    b.addEventListener("click", function () { openSearchEntry(entry); });
    li.appendChild(b);
    list.appendChild(li);
  });
}
function openPalette() {
  var dialog = document.getElementById("commandPalette");
  if (!dialog) return;
  if (typeof dialog.showModal === "function") { if (!dialog.open) dialog.showModal(); }
  else dialog.setAttribute("open", "");
  var input = document.getElementById("paletteSearch");
  renderPaletteResults(input ? input.value : "");
  if (input) setTimeout(function () { input.focus(); input.select(); }, 30);
}
function closePalette() {
  var dialog = document.getElementById("commandPalette");
  if (dialog && dialog.open) dialog.close();
}
document.getElementById("paletteSearch").addEventListener("input", function (ev) {
  paletteActive = 0;
  renderPaletteResults(ev.target.value);
});
document.getElementById("paletteSearch").addEventListener("keydown", function (ev) {
  var matches = searchMatches(ev.target.value);
  if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
    ev.preventDefault();
    if (!matches.length) return;
    paletteActive = ev.key === "ArrowDown"
      ? Math.min(matches.length - 1, paletteActive + 1)
      : Math.max(0, paletteActive - 1);
    renderPaletteResults(ev.target.value);
    return;
  }
  if (ev.key !== "Enter") return;
  ev.preventDefault();
  if (matches.length) {
    openSearchEntry(matches[Math.min(paletteActive, matches.length - 1)]);
  }
});
document.getElementById("commandPalette").addEventListener("click", function (ev) {
  if (ev.target === ev.currentTarget) closePalette();
});
document.getElementById("searchToggle").addEventListener("click", openPalette);
document.addEventListener("keydown", function (ev) {
  var paletteKey = (ev.ctrlKey || ev.metaKey) && String(ev.key).toLowerCase() === "k";
  if (paletteKey) { ev.preventDefault(); openPalette(); return; }
  if ((ev.key !== "/" && ev.key !== "?") || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  var t = ev.target;
  var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
  if (tag === "input" || tag === "textarea" || tag === "select" ||
      (t && t.isContentEditable)) return;
  ev.preventDefault();
  if (ev.key === "?") openHelpTopic("");
  else openPalette();
});
initHelpAndPrefs();

// ---- Export auditu Controlu do CSV podle aktivního filtru ----
document.getElementById("controlAuditExport").addEventListener("click", function () {
  var q = new URLSearchParams();
  var action = document.getElementById("controlAuditAction").value.trim();
  var search = document.getElementById("controlAuditSearch").value.trim();
  if (action) q.set("action", action);
  if (search) q.set("q", search);
  fetch(base + "v1/admin/audit.csv" + (q.toString() ? "?" + q.toString() : ""), {
    credentials: "same-origin", cache: "no-store"
  }).then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.blob();
  }).then(function (blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "synthesis-control-audit.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    setMsg("Audit exportován do CSV podle aktivního filtru.", "ok");
    loadControlAudit();
  }).catch(function (e) {
    setMsg("Export auditu se nezdařil: " + e.message, "err");
  });
});

// ---- Export statistik do CSV (anonymní souhrny k=5) ----
document.getElementById("statsExport").addEventListener("click", function () {
  var button = document.getElementById("statsExport");
  button.disabled = true;
  fetch(base + "v1/admin/sam/stats.csv", {
    credentials: "same-origin", cache: "no-store"
  }).then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    var disposition = r.headers.get("content-disposition") || "";
    var match = disposition.match(/filename="([^"]+)"/);
    return r.blob().then(function (blob) {
      return { blob: blob, filename: match ? match[1] : "bezpecne-se-samem-statistiky.csv" };
    });
  }).then(function (result) {
    var url = URL.createObjectURL(result.blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = result.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    setSectionMsg("statsExportState",
      "Statistiky exportovány do CSV (anonymní souhrny k=5).", "ok");
  }).catch(function (e) {
    setSectionMsg("statsExportState",
      "Export statistik se nezdařil: " + e.message, "err");
  }).then(function () { button.disabled = false; });
});

// ---- Účet administrátora: heslo a session ----
function setAccountState(text, cls) {
  var s = document.getElementById("accountState");
  if (s) { s.textContent = text; s.className = cls || ""; }
  setMsg(text, cls);
}
function loadAccountSessions() {
  return api("v1/admin/account/sessions").then(function (data) {
    var list = document.getElementById("accountSessions");
    list.textContent = "";
    if (!data.sessions.length) {
      list.appendChild(el("li", "Žádná aktivní session.", "muted"));
      return;
    }
    data.sessions.forEach(function (s) {
      list.appendChild(el("li",
        (s.current ? "Aktuální session · " : "Session · ") +
        "vytvořena " + fmtDate(s.createdAt) +
        " · naposledy použita " + fmtDate(s.lastSeenAt) +
        " · expirace " + fmtDate(s.expiresAt)));
    });
  }).catch(function (e) {
    var list = document.getElementById("accountSessions");
    list.textContent = "";
    list.appendChild(el("li",
      e.status === 403
        ? "Účet je dostupný jen po přihlášení e-mailem a heslem."
        : "Session se nepodařilo načíst: " + e.message, "warn"));
  });
}
document.getElementById("passwordForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var current = document.getElementById("currentPassword");
  var next = document.getElementById("newPassword");
  var confirm = document.getElementById("confirmPassword");
  if (next.value.length < 12) {
    setAccountState("Nové heslo musí mít aspoň 12 znaků.", "err"); return;
  }
  if (next.value !== confirm.value) {
    setAccountState("Nové heslo a jeho potvrzení se neshodují.", "err"); return;
  }
  var btn = document.getElementById("passwordBtn");
  btn.disabled = true;
  api("v1/admin/account/password", {
    method: "POST",
    body: JSON.stringify({
      currentPassword: current.value,
      newPassword: next.value,
      confirmPassword: confirm.value
    })
  }).then(function (data) {
    current.value = ""; next.value = ""; confirm.value = "";
    setAccountState("Heslo změněno. Ostatních session odhlášeno: " +
      data.revokedOtherSessions + ". Aktuální session zůstává.", "ok");
    loadAccountSessions();
    loadControlAudit();
  }).catch(function (e) {
    setAccountState("Změna hesla se nezdařila: " +
      ((e.data && e.data.message) || e.message), "err");
  }).then(function () { btn.disabled = false; });
});
document.getElementById("revokeOtherSessions").addEventListener("click", function () {
  if (!window.confirm("Odhlásit všechny ostatní session vašeho účtu? Aktuální zůstane.")) return;
  api("v1/admin/account/sessions/revoke-others", { method: "POST", body: "{}" })
    .then(function (data) {
      setAccountState("Ostatní session odhlášeny: " + data.revoked + ".", "ok");
      loadAccountSessions();
      loadControlAudit();
    })
    .catch(function (e) {
      setAccountState("Odhlášení ostatních session se nezdařilo: " + e.message, "err");
    });
});

// ---- Obsah a aplikace: rozcestník oblastí Sama ----
document.querySelectorAll("[data-goto]").forEach(function (b) {
  b.addEventListener("click", function () {
    if (!currentProject) { goHome(); return; }
    viewMode = "project";
    showCategory(b.dataset.goto);
    window.scrollTo(0, 0);
  });
});
markReady("contentBox");

// ---- Admin účty, oprávnění k projektům, nový projekt ----
function setAdminAccountsState(text, cls) {
  var n = document.getElementById("adminAccountsState");
  if (n) { n.textContent = text; n.className = cls || ""; }
}
function loadAdminAccounts() {
  return api("v1/admin/admin-accounts").then(function (data) {
    var box = document.getElementById("adminAccountsList");
    box.textContent = "";
    var ownEmail = document.getElementById("accountEmail").textContent;
    (data.accounts || []).forEach(function (account) {
      var card = el("div", null, "item-card");
      var head = el("div");
      head.appendChild(el("b", account.email + " "));
      head.appendChild(el("span",
        account.projectScope === "all"
          ? "všechny projekty"
          : "jen vybrané projekty (" +
            ((account.projectIds || []).join(", ") || "žádný") + ")",
        "badge"));
      card.appendChild(head);
      card.appendChild(el("div",
        "Poslední přihlášení: " +
          (account.lastLoginAt ? fmtDate(account.lastLoginAt) : "zatím žádné"),
        "muted"));
      var scopeSelect = document.createElement("select");
      scopeSelect.setAttribute("aria-label",
        "Rozsah oprávnění účtu " + account.email);
      [["all", "Všechny projekty"],
       ["restricted", "Jen vybrané projekty"]].forEach(function (pair) {
        var o = el("option", pair[1]);
        o.value = pair[0];
        scopeSelect.appendChild(o);
      });
      scopeSelect.value = account.projectScope;
      var checks = el("div", null, "perm-grid");
      var boxes = [];
      products.forEach(function (p) {
        var label = el("label");
        var boxInput = document.createElement("input");
        boxInput.type = "checkbox";
        boxInput.value = p.productId;
        boxInput.checked = account.projectScope === "restricted" &&
          (account.projectIds || []).indexOf(p.productId) >= 0;
        boxes.push(boxInput);
        label.appendChild(boxInput);
        label.appendChild(document.createTextNode(
          p.name + " (" + p.productId + ")"));
        checks.appendChild(label);
      });
      function syncChecks() {
        var restricted = scopeSelect.value === "restricted";
        checks.hidden = !restricted;
      }
      scopeSelect.addEventListener("change", syncChecks);
      syncChecks();
      var row = el("div", null, "row");
      row.style.marginTop = "10px";
      row.appendChild(scopeSelect);
      var save = el("button", "Uložit oprávnění", "primary");
      save.type = "button";
      if (account.email === ownEmail) {
        save.disabled = true;
        save.title = "Vlastní oprávnění si změnit nemůžete";
        card.appendChild(el("p",
          "Tohle je váš účet — vlastní oprávnění si změnit nemůžete.",
          "muted"));
      }
      save.addEventListener("click", function () {
        var scope = scopeSelect.value;
        var ids = boxes.filter(function (b) { return b.checked; })
          .map(function (b) { return b.value; });
        if (scope === "restricted" && !window.confirm(
            "Omezit účet " + account.email + " jen na projekty: " +
            (ids.join(", ") || "žádný") + "? Platí okamžitě.")) return;
        save.disabled = true;
        api("v1/admin/admin-accounts/" + account.id + "/project-access", {
          method: "PUT",
          body: JSON.stringify({ scope: scope, productIds: ids })
        }).then(function () {
          setAdminAccountsState(
            "Oprávnění účtu " + account.email + " uložena a platí okamžitě.",
            "ok");
          loadAdminAccounts();
          loadControlAudit();
        }).catch(function (e) {
          save.disabled = false;
          setAdminAccountsState("Oprávnění se nepodařilo uložit: " +
            ((e.data && e.data.message) || projectApiError(e)), "err");
        });
      });
      row.appendChild(save);
      card.appendChild(row);
      card.appendChild(checks);
      box.appendChild(card);
    });
    setAdminAccountsState(
      "Admin účtů: " + (data.accounts || []).length + ".", "ok");
    renderInviteProjects();
    loadInvites();
  }).catch(function (e) {
    var box = document.getElementById("adminAccountsList");
    if (box) box.textContent = "";
    if (e.status === 403) {
      setAdminAccountsState(
        "Oprávnění admin účtů a zakládání projektů spravuje jen " +
        "neomezený administrátor; váš účet je omezený na vybrané projekty.",
        "warn");
      var btn = document.getElementById("newProjectBtn");
      if (btn) btn.disabled = true;
      var inviteBtn = document.getElementById("inviteCreateBtn");
      if (inviteBtn) inviteBtn.disabled = true;
      setInviteState(
        "Pozvánky vytváří jen neomezený administrátor; váš účet je omezený na vybrané projekty.",
        "warn");
    } else {
      setAdminAccountsState(
        "Admin účty se nepodařilo načíst: " + projectApiError(e), "err");
    }
  });
}

// ---- Pozvánky admin účtů (etapa 2) ----
// Odkaz se ukazuje právě jednou po vytvoření; token je ve
// fragmentu URL, v DB jen hash a v auditu bez tokenu. Heslo si
// pozvaný nastavuje sám, žádné heslo tu nikdy není.
function setInviteState(text, cls) {
  var n = document.getElementById("inviteState");
  if (n) { n.textContent = text; n.className = cls || ""; }
}
function renderInviteProjects() {
  var box = document.getElementById("inviteProjects");
  if (!box) return;
  var checked = {};
  box.querySelectorAll("input[type=checkbox]").forEach(function (b) {
    if (b.checked) checked[b.value] = true;
  });
  box.textContent = "";
  if (!products.length) {
    box.appendChild(el("span", "Zatím žádný projekt.", "muted"));
    return;
  }
  products.forEach(function (prod) {
    var label = el("label");
    var input = document.createElement("input");
    input.type = "checkbox";
    input.value = prod.productId;
    input.checked = Boolean(checked[prod.productId]);
    label.appendChild(input);
    label.appendChild(document.createTextNode(
      prod.name + " (" + prod.productId + ")" +
      (prod.status === "archived" ? " — archivovaný" : "")));
    box.appendChild(label);
  });
}
function loadInvites() {
  return api("v1/admin/invites").then(function (data) {
    var box = document.getElementById("invitesList");
    box.textContent = "";
    if (!(data.invites || []).length) {
      box.appendChild(el("p", "Zatím žádná pozvánka.", "muted"));
      return;
    }
    data.invites.forEach(function (invite) {
      var card = el("div", null, "item-card");
      var statusText = {
        pending: "čeká na přijetí", accepted: "přijatá",
        revoked: "zrušená", expired: "expirovaná"
      }[invite.status] || invite.status;
      card.appendChild(el("div",
        invite.email + " · " + statusText + " · " +
        (invite.projectScope === "all"
          ? "neomezený administrátor"
          : "omezený, projekty: " +
            ((invite.projectIds || []).join(", ") || "žádný")) +
        " · pozval " + (invite.invitedBy || "—") +
        " · platí do " + fmtDate(invite.expiresAt)));
      if (invite.status === "pending") {
        var row = el("div", null, "row");
        var revoke = el("button", "Zrušit pozvánku", "danger");
        revoke.type = "button";
        revoke.addEventListener("click", function () {
          if (!window.confirm("Zrušit pozvánku pro " + invite.email +
              "? Odkaz přestane platit okamžitě.")) return;
          api("v1/admin/invites/" + invite.id + "/revoke",
            { method: "POST", body: "{}" })
            .then(function () {
              setInviteState("Pozvánka pro " + invite.email + " zrušena.", "ok");
              loadInvites(); loadControlAudit();
            })
            .catch(function (e) {
              setInviteState("Pozvánku se nepodařilo zrušit: " +
                ((e.data && e.data.message) || e.message), "err");
            });
        });
        row.appendChild(revoke);
        card.appendChild(row);
      }
      box.appendChild(card);
    });
  }).catch(function (e) {
    var box = document.getElementById("invitesList");
    if (box) box.textContent = "";
    if (e.status !== 403) {
      setInviteState("Pozvánky se nepodařilo načíst: " + projectApiError(e), "err");
    }
  });
}
document.getElementById("inviteScope").addEventListener("change", function (ev) {
  document.getElementById("inviteConfirmRow").hidden = ev.target.value !== "all";
  document.getElementById("inviteProjects").hidden = ev.target.value === "all";
});
document.getElementById("inviteForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var email = document.getElementById("inviteEmail").value.trim();
  var scope = document.getElementById("inviteScope").value;
  var hours = Number(document.getElementById("inviteExpiry").value);
  if (!email || email.indexOf("@") < 0) {
    setInviteState("Vyplňte platný e-mail pozvaného.", "err");
    return;
  }
  if (scope === "all" && !document.getElementById("inviteConfirmAll").checked) {
    setInviteState("U neomezeného administrátora potvrďte, že rozumíte rozsahu oprávnění.", "err");
    return;
  }
  var ids = [];
  document.getElementById("inviteProjects")
    .querySelectorAll("input[type=checkbox]").forEach(function (b) {
      if (b.checked) ids.push(b.value);
    });
  var btn = document.getElementById("inviteCreateBtn");
  btn.disabled = true;
  setInviteState("Vytvářím pozvánku…", "");
  api("v1/admin/invites", {
    method: "POST",
    body: JSON.stringify({
      email: email, scope: scope, productIds: ids,
      expiresInHours: hours, confirm: scope === "all"
    })
  }).then(function (data) {
    var link = location.origin + base + data.invitePath;
    document.getElementById("inviteLink").value = link;
    document.getElementById("inviteLinkBox").hidden = false;
    setInviteState("Pozvánka pro " + email + " vytvořena, platí do " +
      fmtDate(data.invite.expiresAt) +
      ". Odkaz níže předejte důvěryhodnou cestou; ukazuje se právě jednou a nová pozvánka na stejný e-mail starý odkaz zneplatní.", "ok");
    document.getElementById("inviteEmail").value = "";
    loadInvites(); loadControlAudit();
  }).catch(function (e) {
    setInviteState("Pozvánku se nepodařilo vytvořit: " +
      ((e.data && e.data.message) || projectApiError(e)), "err");
  }).then(function () { btn.disabled = false; });
});
document.getElementById("inviteCopyBtn").addEventListener("click", function () {
  var input = document.getElementById("inviteLink");
  input.select();
  var done = function () {
    setInviteState("Odkaz pozvánky zkopírován. Předejte ho důvěryhodnou cestou.", "ok");
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(input.value).then(done).catch(function () {
      setInviteState("Odkaz je označený, zkopírujte ho ručně.", "warn");
    });
  } else {
    setInviteState("Odkaz je označený, zkopírujte ho ručně.", "warn");
  }
});
document.getElementById("projectDetailBtn").addEventListener("click", function () {
  var prod = products.filter(function (x) {
    return x.productId === currentProject;
  })[0];
  if (prod) openProjectDetail(prod);
});

["projectSearch", "projectStatusFilter"].forEach(function (id) {
  var filterEl = document.getElementById(id);
  if (filterEl) filterEl.addEventListener("input", renderProjectCards);
  if (filterEl) filterEl.addEventListener("change", renderProjectCards);
});
document.getElementById("newProjectForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var state = document.getElementById("newProjectState");
  var productId = document.getElementById("newProjectId").value.trim();
  var name = document.getElementById("newProjectName").value.trim();
  if (!/^[A-Z][A-Z0-9_-]{1,63}$/.test(productId)) {
    state.textContent = "ID projektu musí začínat velkým písmenem a smí " +
      "obsahovat jen velká písmena, číslice, pomlčku a podtržítko.";
    state.className = "err";
    return;
  }
  if (!name) {
    state.textContent = "Vyplňte název projektu.";
    state.className = "err";
    return;
  }
  var entitlements = document.getElementById("newProjectEntitlements").value
    .split(",").map(function (x) { return x.trim(); })
    .filter(function (x) { return x; });
  var features = [];
  var featureError = "";
  document.getElementById("newProjectFeatures").value.split("\\n")
    .map(function (line) { return line.trim(); })
    .filter(function (line) { return line; })
    .forEach(function (line) {
      var parts = line.split("|").map(function (x) { return x.trim(); });
      if (parts.length < 2 || !/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(parts[0]) ||
          !parts[1]) {
        featureError = "Řádek přepínače „" + line +
          "“ musí být: klíč | název (případně | citlivá).";
        return;
      }
      features.push({
        key: parts[0],
        name: parts[1],
        sensitive: parts[2] === "citlivá" || parts[2] === "citliva"
      });
    });
  if (featureError) {
    state.textContent = featureError;
    state.className = "err";
    return;
  }
  if (!window.confirm("Založit projekt " + name + " (" + productId + ")?")) return;
  var btn = document.getElementById("newProjectBtn");
  btn.disabled = true;
  state.textContent = "Zakládám projekt…";
  state.className = "";
  api("v1/admin/products", {
    method: "POST",
    body: JSON.stringify({
      productId: productId,
      name: name,
      description: document.getElementById("newProjectDescription").value.trim(),
      entitlements: entitlements,
      features: features
    })
  }).then(function () {
    state.textContent = "Projekt " + name + " (" + productId +
      ") založen. Najdete ho výše ve výběru projektu.";
    state.className = "ok";
    document.getElementById("newProjectId").value = "";
    document.getElementById("newProjectName").value = "";
    document.getElementById("newProjectDescription").value = "";
    document.getElementById("newProjectEntitlements").value = "";
    document.getElementById("newProjectFeatures").value = "";
    load();
  }).catch(function (e) {
    var map = {
      product_exists: "Projekt s tímto ID už existuje.",
      invalid_product_id: "Neplatné ID projektu.",
      invalid_name: "Neplatný název projektu.",
      invalid_entitlements: "Neplatné entitlements (malá písmena, číslice, tečka, pomlčka, podtržítko).",
      invalid_features: "Neplatné přepínače funkcí (klíč nebo název).",
      project_access_denied: "Nový projekt může založit jen neomezený administrátor."
    };
    state.textContent = "Projekt se nepodařilo založit: " +
      ((e.data && e.data.message) || map[e.message] || e.message);
    state.className = "err";
  }).then(function () { btn.disabled = false; });
});

// Nejdřív ověřit session a získat CSRF token + e-mail účtu;
// bez platné session server na /admin vrátí přihlašovací formulář.
api("v1/admin/session").then(function (data) {
  csrfToken = data.csrfToken || null;
  ownScope = data.projectScope || null;
  ownEmail = data.email || "";
  document.getElementById("accountEmail").textContent = data.email || "";
  load();
}).catch(function (e) {
  if (e.status === 401) location.assign(base + "admin");
  else setMsg("Chyba: " + e.message, "err");
});
</script>
${THEME_TOGGLE_SCRIPT}
</body>
</html>
`;
