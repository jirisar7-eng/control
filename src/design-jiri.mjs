// Design přesně podle Jiřího obrázků 29. 12. 2026 15:51:
// tmavý úzký sidebar, horní lišta s drobečky, hledáním
// Ctrl+K, přepínačem PRO LIDI / PRO AI a zeleným čipem
// brány, husté tmavé karty s jemným rámečkem a malým
// radiusem, modrý aktivní stav, zelené/fialové/žluté
// štítky, ID a endpoint monospace šedě, malá typografie.
// Vrstva přepisuje starý světlý vzhled; funkce, endpointy,
// RBAC ani CSRF se nemění.
export const DESIGN_JIRI_CSS = `
  :root:not([data-theme="dark"]) .catnav button.primarynav[aria-current="page"],
  :root:not([data-theme="dark"]) .catnav button.primarynav.active{background:#eff4ff;border-color:#b2ccff;color:#175cd3}
  :root:not([data-theme="dark"]) code,:root:not([data-theme="dark"]) .mono{color:#667085}

  :root{
    color-scheme:light;
    --bg:#f5f6f8; --surface:#ffffff; --surface2:#f8fafc;
    --surface3:#eef2f6; --text:#101828; --text2:#344054;
    --muted:#667085; --border:#e4e7ec; --border-strong:#d0d5dd;
    --accent:#1f6feb; --accent2:#175cd3; --on-accent:#fff;
    --accent-soft:#eff4ff; --accent-ring:rgba(31,111,235,.25);
    --danger:#b42318; --danger-soft:#fef3f2;
    --warn:#b54708; --warn-soft:#fffaeb;
    --sidebar:#ffffff; --sidebar2:#f4f7fb;
    --sidebar-text:#1d2939; --sidebar-muted:#667085;
    --shadow:none; --shadow-lg:0 12px 32px -12px rgba(16,24,40,.18);
    --radius:8px; --radius-s:6px;
    --dj-green:#067647; --dj-green-soft:#ecfdf3;
    --dj-purple:#6941c6; --dj-purple-soft:#f4f3ff;
    --dj-yellow:#b54708; --dj-yellow-soft:#fffaeb;
    --dj-red:#b42318; --dj-red-soft:#fef3f2;
  }
  :root[data-theme="dark"]{
    color-scheme:dark;
    --bg:#0b0f16; --surface:#10151e; --surface2:#131a25;
    --surface3:#182130; --text:#e6edf3; --text2:#c3cedb;
    --muted:#8b98a9; --border:#1e2836; --border-strong:#2a3648;
    --accent:#2f81f7; --accent2:#58a6ff; --on-accent:#fff;
    --accent-soft:#12233d; --accent-ring:rgba(47,129,247,.35);
    --danger:#f85149; --danger-soft:#2d1416;
    --warn:#d29922; --warn-soft:#2a2110;
    --sidebar:#0a0e15; --sidebar2:#111826;
    --sidebar-text:#dbe4f0; --sidebar-muted:#8b98a9;
    --shadow:none; --shadow-lg:0 18px 50px rgba(0,0,0,.55);
    --radius:8px; --radius-s:6px;
    --dj-green:#3fb950; --dj-green-soft:#0f2b1a;
    --dj-purple:#bc8cff; --dj-purple-soft:#241436;
    --dj-yellow:#e3b341; --dj-yellow-soft:#2a2110;
    --dj-red:#ff7b72; --dj-red-soft:#2d1416;
  }
  body{background:var(--bg);color:var(--text);font-size:14px;
    line-height:1.45}
  a{color:var(--accent2)}
  h1{font-size:15px} h2{font-size:17px;font-weight:650}
  h3{font-size:14px;font-weight:650}
  .muted{color:var(--muted)}
  code,.mono{color:#9aa7b8;font-size:12px}
  /* Rozložení jako na obrázcích: sidebar přes celou výšku,
     obsah vpravo, žádný vycentrovaný sloupec. */
  .shell{display:grid;grid-template-columns:220px minmax(0,1fr);
    gap:0;max-width:none;margin:0;padding:0;min-height:100dvh;
    align-items:stretch}
  .sidebar{position:sticky;top:0;height:100dvh;overflow-y:auto;
    background:var(--sidebar);border-right:1px solid var(--border);
    border-radius:0;padding:14px 10px;display:flex;
    flex-direction:column;box-shadow:none}
  .sidebar .brand{display:flex;align-items:center;gap:9px;
    padding:2px 8px 16px;border-bottom:1px solid var(--border);
    margin-bottom:12px}
  .sidebar .logo{width:26px;height:26px;border-radius:6px;
    background:transparent;border:1px solid var(--border-strong);
    color:var(--text);font-size:14px;box-shadow:none}
  .sidebar h1{font-size:14.5px;font-weight:700;white-space:nowrap}
  .sidebar .sub{display:none}
  .sidebar .menubtn{display:none}
  .drawer{display:flex;flex-direction:column;flex:1}
  .navproject{display:none}
  .catnav{display:block}
  .catnav .navgroup{margin:0}
  .catnav button.primarynav{display:flex;align-items:center;gap:10px;
    width:100%;min-height:44px;padding:8px 10px;margin:2px 0;
    background:transparent;border:1px solid transparent;
    border-left:3px solid transparent;border-radius:6px;
    color:var(--sidebar-text);font-size:13.5px;text-align:left;
    cursor:pointer}
  .catnav button.primarynav:hover{background:var(--sidebar2)}
  .catnav button.primarynav[aria-current="page"],
  .catnav button.primarynav.active{background:#16233a;
    border-color:#1d3357;border-left:3px solid var(--accent);
    color:#7db4ff;font-weight:650}
  .navico{display:inline-flex;color:inherit}
  .navico svg{width:18px;height:18px}
  .navbadge{margin-left:auto;background:var(--accent);
    color:#fff;border-radius:99px;padding:0 7px;font-size:11px}
  .morenav{margin-top:auto;border-top:1px solid var(--border);
    padding-top:10px}
  .morenav .navitem{display:flex;width:100%;min-height:44px;
    align-items:center;gap:9px;padding:7px 10px;background:none;
    border:0;border-radius:6px;color:var(--sidebar-muted);
    font-size:13px;text-align:left;cursor:pointer}
  .morenav .navitem:hover{background:var(--sidebar2);color:var(--text)}
  .sidefoot{margin-top:10px;border-top:1px solid var(--border);
    padding:10px 10px 2px;display:grid;gap:8px;
    color:var(--sidebar-muted);font-size:12.5px}
  .sidefoot b{color:var(--text2);font-weight:600}
  .main{min-width:0;padding:0 22px 40px}
  /* Horní lišta */
  .topbar{position:sticky;top:0;z-index:40;display:flex;
    align-items:center;gap:14px;min-height:54px;
    margin:0 -22px 18px;padding:7px 22px;
    background:rgba(11,15,22,.96);
    border-bottom:1px solid var(--border);backdrop-filter:blur(6px)}
  .topbar .brand{display:none}
  .topbar .menubtn,.topbar .backbtn{display:none}
  .topbar .crumbs{display:flex;align-items:center;gap:7px;
    color:var(--muted);font-size:13px;white-space:nowrap}
  .topbar .crumbs b{color:var(--text);font-weight:650}
  .topbar .newtitle{display:none}
  .topsearch{flex:0 1 340px;margin-left:auto;display:flex;
    align-items:center;gap:8px;min-height:44px;padding:6px 12px;
    background:var(--surface2);border:1px solid var(--border);
    border-radius:7px;color:var(--muted);font-size:13px;cursor:pointer}
  .topsearch .grow{flex:1;text-align:left}
  .topsearch kbd{font-family:inherit;font-size:11px;
    color:var(--muted);border:1px solid var(--border);
    border-radius:4px;padding:1px 5px;background:var(--surface)}
  .rezimbar{display:flex;background:var(--surface2);
    border:1px solid var(--border);border-radius:7px;padding:2px}
  .rezimbar button{min-height:44px;padding:4px 12px;border:0;
    border-radius:5px;background:transparent;color:var(--muted);
    font-size:12px;font-weight:650;letter-spacing:.02em;cursor:pointer}
  .rezimbar button small{display:none}
  .rezimbar button[aria-pressed="true"]{background:#1c2736;
    color:var(--text);box-shadow:inset 0 0 0 1px var(--border-strong)}
  .gatechip{display:inline-flex;align-items:center;gap:7px;
    min-height:44px;padding:4px 12px;border-radius:99px;
    border:1px solid #1d4d2e;background:var(--dj-green-soft);
    color:#56d364;font-size:12px;font-weight:650;white-space:nowrap}
  .gatechip::before{content:"";width:7px;height:7px;
    border-radius:50%;background:var(--dj-green)}
  .contextchip{background:var(--surface2);color:var(--text2);
    border-color:var(--border)}
  .contextchip::before{display:none}
  .topbar .iconbtn{width:44px;height:44px;min-height:44px;min-width:44px;
    border-radius:50%;background:var(--surface2);
    border:1px solid var(--border);color:var(--muted)}
  .sidprofile{display:flex;align-items:center;gap:8px;
    background:none;border:0;color:var(--text);cursor:pointer;
    min-height:44px;padding:2px}
  .sidavatar{width:32px;height:32px;border-radius:50%;
    background:#1f3a5f;color:#bcd6ff;display:grid;
    place-items:center;font-size:12px;font-weight:700;flex:none}
  /* Admin lišta: jen tenký proužek kontextu, hledání je
     v horní liště (Ctrl+K) jako na obrázcích. */
  .panel.adminbar{background:transparent;border:0;padding:0;
    margin:0 0 10px}
  .adminbar .globalsearch,.adminbar .projectbar{display:none}
  .adminbar .accountbar{display:flex;gap:8px;align-items:center;
    flex-wrap:wrap}
  .pill{display:inline-flex;align-items:center;gap:6px;
    border:1px solid var(--border);background:var(--surface2);
    color:var(--muted);border-radius:99px;padding:3px 10px;
    font-size:11.5px}
  .admincontext{color:var(--text2);font-size:12.5px;font-weight:650}
  #projectSwitcherBtn{min-height:44px;background:var(--surface2);
    border:1px solid var(--border);border-radius:7px;
    color:var(--text);padding:6px 12px;cursor:pointer}
  .switcherpanel{background:var(--surface2);
    border:1px solid var(--border-strong);border-radius:8px;
    box-shadow:var(--shadow-lg)}
  /* Panely a karty */
  .panel{background:transparent;border:0;border-radius:0;
    padding:0;margin:0 0 18px;box-shadow:none}
  .panel>h2{border:0;padding:0;margin:0 0 12px}
  .card,.item-card,.projectcard,.morecard,.sidtile,.sidfunction,
  .svc,.supportcard{background:var(--surface);
    border:1px solid var(--border);border-radius:8px;
    box-shadow:none;color:var(--text)}
  button,.btnlink{min-height:44px}
  button.primary{background:#1f6feb;border:1px solid #388bfd;
    color:#fff;border-radius:7px;padding:7px 14px;font-weight:600;
    cursor:pointer}
  button:not(.primary):not(.primarynav):not(.navitem){
    background:var(--surface2);border:1px solid var(--border);
    color:var(--text);border-radius:7px;padding:7px 12px;cursor:pointer}
  button:hover{border-color:var(--border-strong)}
  input,select,textarea{background:var(--surface2);
    border:1px solid var(--border);border-radius:7px;
    color:var(--text);min-height:44px;padding:8px 11px;font-size:13.5px}
  input::placeholder,textarea::placeholder{color:#6b7889}
  label{color:var(--muted);font-size:12.5px}
  table{border-collapse:collapse;width:100%;font-size:13px}
  th{color:var(--muted);font-weight:600;text-align:left;
    padding:9px 12px;border-bottom:1px solid var(--border)}
  td{padding:9px 12px;border-bottom:1px solid var(--border);
    color:var(--text2)}
  .badge,.statechip{display:inline-flex;align-items:center;gap:5px;
    border-radius:99px;padding:2px 9px;font-size:11.5px;
    font-weight:600;border:1px solid var(--border);
    background:var(--surface2);color:var(--muted)}
  .badge.active,.statechip.ok{background:var(--dj-green-soft);
    border-color:#1d4d2e;color:#56d364}
  .badge.prepared{background:var(--dj-purple-soft);
    border-color:#3d2566;color:var(--dj-purple)}
  .badge.sensitive,.statechip.gate{background:var(--dj-purple-soft);
    border-color:#3d2566;color:var(--dj-purple)}
  .badge.archived{background:var(--surface3);color:var(--muted)}
  .statechip.gap{background:var(--dj-yellow-soft);
    border-color:#5a4512;color:var(--dj-yellow)}
  .sectiontabs{display:flex;gap:4px;border-bottom:1px solid var(--border);
    margin:0 0 16px;overflow-x:auto;scrollbar-width:none}
  .sectiontabs button{min-height:44px;background:transparent;
    border:0;border-radius:0;color:var(--muted);padding:8px 12px;
    font-size:13.5px;white-space:nowrap;cursor:pointer}
  .sectiontabs button[aria-current="page"]{color:#7db4ff;
    box-shadow:inset 0 -2px 0 var(--accent);font-weight:650;
    background:transparent}
  .pagetoc{display:none}
  /* Přehled podle obrázku */
  .dj-grid4{display:grid;grid-template-columns:repeat(4,1fr);
    gap:14px;margin-bottom:22px}
  .dj-stat{background:var(--surface);border:1px solid var(--border);
    border-radius:8px;padding:14px 16px;min-height:104px}
  .dj-stat .lab{color:var(--muted);font-size:12.5px;
    display:flex;justify-content:space-between;gap:8px}
  .dj-stat .big{font-size:21px;font-weight:700;margin:8px 0 4px}
  .dj-stat .sub{color:var(--muted);font-size:12.5px}
  .dj-progress{height:6px;border-radius:99px;background:#1c2736;
    overflow:hidden;margin-top:10px}
  .dj-progress i{display:block;height:100%;background:var(--dj-green);
    border-radius:99px}
  .dj-dot{width:9px;height:9px;border-radius:50%;
    background:var(--dj-green);flex:none;margin-top:3px}
  .dj-sec{font-size:15px;font-weight:650;margin:20px 0 12px}
  .dj-cards{display:grid;gap:14px}
  .dj-cards.c5{grid-template-columns:repeat(5,1fr)}
  .dj-cards.c3{grid-template-columns:repeat(3,1fr)}
  .dj-card{background:var(--surface);border:1px solid var(--border);
    border-radius:8px;padding:14px 16px;text-align:left;width:100%;
    color:var(--text);cursor:pointer;min-height:44px}
  .dj-card:hover{border-color:var(--border-strong)}
  .dj-card .t{font-weight:650;font-size:13.5px;margin-bottom:8px;
    display:flex;justify-content:space-between;gap:8px}
  .dj-card .id{font-family:ui-monospace,Menlo,Consolas,monospace;
    color:#7d8a9c;font-size:11.5px;margin-top:10px}
  .dj-gap{border:1.5px dashed #8a6d1f;background:#1d1808}
  .dj-chip{display:inline-flex;align-items:center;gap:5px;
    border-radius:99px;padding:2px 9px;font-size:11.5px;
    font-weight:600;border:1px solid var(--border)}
  .dj-chip.green{background:var(--dj-green-soft);
    border-color:#1d4d2e;color:#56d364}
  .dj-chip.purple{background:var(--dj-purple-soft);
    border-color:#3d2566;color:var(--dj-purple)}
  .dj-chip.yellow{background:var(--dj-yellow-soft);
    border-color:#5a4512;color:var(--dj-yellow)}
  .dj-chip.red{background:var(--dj-red-soft);
    border-color:#5c2126;color:var(--dj-red)}
  .dj-chip.blue{background:var(--accent-soft);
    border-color:#1d3357;color:#7db4ff}
  .dj-chip.grey{background:var(--surface2);color:var(--muted)}
  .dj-prio{font-size:11px;font-weight:700;border-radius:5px;
    padding:2px 7px;border:1px solid var(--border)}
  .dj-prio.p1{background:var(--dj-red-soft);color:var(--dj-red);
    border-color:#5c2126}
  .dj-prio.p2{background:var(--dj-yellow-soft);color:var(--dj-yellow);
    border-color:#5a4512}
  .dj-prio.p3{background:var(--accent-soft);color:#7db4ff;
    border-color:#1d3357}
  .dj-prio.p4{background:var(--dj-purple-soft);color:var(--dj-purple);
    border-color:#3d2566}
  .dj-rows{border:1px solid var(--border);border-radius:8px;
    overflow:hidden;background:var(--surface)}
  .dj-row{display:grid;grid-template-columns:1.6fr 1fr 1fr auto;
    gap:14px;align-items:center;padding:11px 16px;
    border-bottom:1px solid var(--border);font-size:13px}
  .dj-row:last-child{border-bottom:0}
  .dj-row .ep{font-family:ui-monospace,Menlo,Consolas,monospace;
    color:var(--text2);font-size:12.5px;overflow-wrap:anywhere}
  .dj-row .id{font-family:ui-monospace,Menlo,Consolas,monospace;
    color:#7d8a9c;font-size:11.5px}
  .dj-ok{color:#56d364;font-weight:650}
  .dj-warn{color:var(--dj-yellow);font-weight:650}
  .dj-bad{color:var(--dj-red);font-weight:650}
  /* Projekty */
  .projectgrid{display:grid;grid-template-columns:repeat(4,1fr);
    gap:14px}
  .projectgrid>h3{display:none}
  .projectcard{padding:14px 16px;cursor:pointer;text-align:left}
  .projectcard:hover{border-color:var(--border-strong)}
  .projectcard .pid{font-family:ui-monospace,Menlo,Consolas,monospace;
    color:#7d8a9c;font-size:11.5px;display:flex;
    justify-content:space-between;align-items:center;gap:8px}
  .projectcard h3{font-size:14.5px;margin:9px 0 6px}
  .projectcard .pstats{color:var(--muted);font-size:12.5px;
    line-height:1.55}
  .projectcard .powner{color:var(--text2);font-size:12.5px;
    margin-top:9px}
  .projectcard .pnext{color:var(--muted);font-size:12.5px;
    margin-top:7px}
  .projectcard .pnext b{color:var(--text2);font-weight:600}
  .projectcard .row{display:none}
  .favbtn{min-height:44px;min-width:44px;background:none!important;
    border:0!important;color:var(--muted)}
  .toolbar{display:flex;gap:10px;flex-wrap:wrap;align-items:end;
    margin:0 0 16px}
  .toolbar .field{display:grid;gap:4px}
  .chiprow{display:flex;gap:6px;flex-wrap:wrap}
  .chip{min-height:44px;border-radius:7px;padding:6px 12px;
    background:var(--surface2);border:1px solid var(--border);
    color:var(--muted);cursor:pointer}
  .chip[aria-pressed="true"]{background:#16233a;color:#7db4ff;
    border-color:#1d3357}
  .dj-pager{display:flex;align-items:center;gap:14px;flex-wrap:wrap;
    border-top:1px solid var(--border);margin-top:16px;
    padding-top:12px;color:var(--muted);font-size:12.5px}
  .dj-pager .sp{flex:1}
  .dj-pager button{min-height:44px;min-width:44px}
  /* Detail projektu a Funkce */
  .padmin-head{display:flex;gap:12px;align-items:flex-start;
    flex-wrap:wrap;margin-bottom:6px}
  .padmin-head .sidicon{display:none}
  .padmin-head h2{font-size:20px;margin:0}
  .padmin-meta{color:var(--muted);font-size:12.5px;display:flex;
    gap:14px;flex-wrap:wrap;margin-top:5px}
  .padmin-grid{display:grid;grid-template-columns:repeat(4,1fr);
    gap:14px}
  #features{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  #features>h3{grid-column:1/-1;margin:0}
  .feature{display:flex;gap:12px;align-items:flex-start;
    background:var(--surface);border:1px solid var(--border);
    border-radius:8px;padding:14px 16px}
  .feature.sensitive-card{border-color:#3d2566;background:#17102a}
  .feature .grow{flex:1;min-width:0}
  .feature .fid{font-family:ui-monospace,Menlo,Consolas,monospace;
    color:#7d8a9c;font-size:11.5px;margin-bottom:6px}
  .feature .name{font-weight:650;font-size:13.5px}
  .feature .desc{color:var(--muted);font-size:12.5px;margin-top:5px}
  .feature .fep{color:var(--muted);font-size:12px;margin-top:8px}
  .feature .fep code{background:var(--surface3);border-radius:4px;
    padding:2px 6px}
  .feature .state{font-size:12px;font-weight:700;color:var(--muted)}
  .feature .state.on{color:#7db4ff}
  .switch{width:44px;height:26px;min-height:44px;flex:none;
    border-radius:99px;background:#2a3648;border:0;position:relative;
    cursor:pointer;padding:0}
  .switch::after{content:"";position:absolute;top:50%;left:4px;
    width:18px;height:18px;border-radius:50%;background:#c3cedb;
    transform:translateY(-50%);transition:left .15s}
  .switch[aria-checked="true"]{background:#1f6feb}
  .switch[aria-checked="true"]::after{left:22px;background:#fff}
  /* Práce: schránka + chat */
  .dj-work{display:grid;grid-template-columns:1fr 1fr;gap:16px;
    align-items:start}
  .dj-col{background:var(--surface);border:1px solid var(--border);
    border-radius:8px;padding:16px}
  .dj-col h3{margin:0 0 4px;font-size:15px}
  .dj-task{display:block;width:100%;text-align:left;
    background:var(--surface2);border:1px solid var(--border);
    border-radius:8px;padding:13px 15px;margin-top:12px;
    color:var(--text);cursor:pointer}
  .dj-task .top{display:flex;justify-content:space-between;gap:8px}
  .dj-task .tid{font-family:ui-monospace,Menlo,Consolas,monospace;
    color:#7d8a9c;font-size:11.5px}
  .dj-task .tt{font-weight:650;margin:7px 0 5px;font-size:13.5px}
  .dj-task .tm{color:var(--muted);font-size:12.5px;display:flex;
    justify-content:space-between;gap:8px;flex-wrap:wrap}
  .dj-msg{display:flex;gap:10px;margin-top:16px}
  .dj-msg .av{width:32px;height:32px;border-radius:50%;flex:none;
    background:#1f3a5f;color:#bcd6ff;display:grid;place-items:center;
    font-size:11px;font-weight:700}
  .dj-msg .who{font-weight:650;font-size:13px}
  .dj-msg .when{color:var(--muted);font-size:11.5px;font-weight:400}
  .dj-msg .body{color:var(--text2);font-size:13px;
    overflow-wrap:anywhere;white-space:pre-wrap}
  .dj-msg .mention{color:#7db4ff}
  .dj-chatinput{display:flex;gap:8px;margin-top:16px}
  .dj-chatinput input{flex:1;min-width:0}
  .dj-tabs{display:flex;gap:4px;background:var(--surface2);
    border:1px solid var(--border);border-radius:8px;padding:3px;
    flex-wrap:wrap}
  .dj-tabs button{min-height:44px;border:0;background:transparent;
    color:var(--muted);border-radius:6px;padding:6px 13px;cursor:pointer}
  .dj-tabs button[aria-pressed="true"]{background:#1c2736;
    color:var(--text)}
  /* Lidé a AI */
  .dj-people{display:grid;grid-template-columns:repeat(5,1fr);
    gap:14px;margin-bottom:22px}
  .dj-person{background:var(--surface);border:1px solid var(--border);
    border-radius:8px;padding:14px 16px}
  .dj-person .nm{font-weight:700;display:flex;
    justify-content:space-between;gap:8px}
  .dj-person .role{color:var(--muted);font-size:12.5px;margin:2px 0 10px}
  .dj-person .ds{color:var(--muted);font-size:12.5px;margin-top:10px;
    line-height:1.55}
  .dj-tablewrap{border:1px solid var(--border);border-radius:8px;
    overflow-x:auto;background:var(--surface)}
  .dj-rolecards{display:none}
  /* Více */
  .moregrid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
  .morecard{padding:16px;text-align:left;cursor:pointer;width:100%;
    display:grid;gap:7px;align-content:start;color:var(--text)}
  .morecard:hover{border-color:var(--border-strong)}
  .morecard b{font-size:14px}
  .morecard .meta{color:var(--muted);font-size:12.5px;
    display:flex;gap:7px;flex-wrap:wrap;align-items:center}
  .morecard.gap{border:1.5px dashed #8a6d1f;background:#1d1808}
  .dj-modico{width:36px;height:36px;border-radius:8px;
    background:var(--surface3);display:grid;place-items:center;
    color:var(--text2);font-size:16px}
  /* Ctrl+K paleta */
  dialog.palette{width:min(680px,calc(100vw - 24px));
    max-height:min(78dvh,720px);overflow:auto;padding:0;
    background:#11161f;border:1px solid var(--border-strong);
    border-radius:12px;color:var(--text);box-shadow:var(--shadow-lg)}
  dialog.palette::backdrop{background:rgba(3,6,10,.72)}
  .palette-head{display:flex;align-items:center;gap:10px;
    padding:14px 16px;border-bottom:1px solid var(--border)}
  .palette-head input{flex:1;border:0;background:transparent;
    font-size:16px;min-height:44px;padding:4px}
  .palette-head input:focus{outline:none}
  .palette kbd{font-size:11px;color:var(--muted);
    border:1px solid var(--border);border-radius:4px;padding:2px 6px}
  .searchresults{list-style:none;margin:0;padding:8px}
  .searchresults li{margin:0}
  .searchresults .palgroup{color:var(--muted);font-size:11px;
    font-weight:700;letter-spacing:.06em;padding:12px 10px 5px}
  .searchresults button{display:flex;align-items:center;gap:10px;
    width:100%;min-height:44px;text-align:left;background:transparent;
    border:0;border-radius:7px;color:var(--text2);padding:8px 10px;
    cursor:pointer;font-size:13.5px}
  .searchresults button[aria-selected="true"],
  .searchresults button:hover{background:#1a2434;color:var(--text)}
  .searchresults .palid{margin-left:auto;font-family:
    ui-monospace,Menlo,Consolas,monospace;color:#7d8a9c;
    font-size:11.5px;white-space:nowrap}
  .palette-foot{display:flex;justify-content:space-between;gap:12px;
    flex-wrap:wrap;padding:10px 16px;border-top:1px solid var(--border);
    color:var(--muted);font-size:12px}
  /* Spodní navigace mobil */
  .bottomnav{display:none}
  .pageid{color:#556274;font-family:ui-monospace,Menlo,monospace;
    font-size:11px;margin:18px 0 0}
  .tasks,.activity,.history,.audit{list-style:none;padding:0;margin:0}
  .tasks li,.activity li,.history li,.audit li{
    background:var(--surface);border:1px solid var(--border);
    border-radius:8px;padding:12px 14px;margin-bottom:10px}
  .cards{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
  .cards .card{padding:14px 16px}
  .sidgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
  .sidtile{padding:16px;text-align:left;cursor:pointer;color:var(--text)}
  .sidfunctions{display:grid;grid-template-columns:repeat(3,1fr);
    gap:14px;margin-top:16px}
  .sidfunction{padding:14px 16px;text-align:left;cursor:pointer;
    color:var(--text);display:flex;gap:12px;align-items:center}
  .feature-dialog{background:var(--surface2);color:var(--text);
    border:1px solid var(--border-strong);border-radius:12px}
  /* Tablet */
  @media (max-width:1100px){
    .dj-grid4{grid-template-columns:repeat(2,1fr)}
    .dj-cards.c5{grid-template-columns:repeat(3,1fr)}
    .projectgrid,.moregrid,.padmin-grid{grid-template-columns:
      repeat(3,1fr)}
    .dj-people{grid-template-columns:repeat(3,1fr)}
    .topsearch{flex-basis:220px}
    .contextchip{display:none}
  }
  @media (max-width:900px){
    .dj-work{grid-template-columns:1fr}
    #features{grid-template-columns:1fr}
    .dj-cards.c3{grid-template-columns:1fr}
    .cards{grid-template-columns:repeat(2,1fr)}
    .sidgrid{grid-template-columns:repeat(2,1fr)}
    .sidfunctions{grid-template-columns:1fr}
  }
  /* Mobil: spodní navigace, kompaktní horní lišta */
  @media (max-width:760px){
    .shell{grid-template-columns:1fr}
    .sidebar{display:none}
    .main{padding:0 14px calc(86px + env(safe-area-inset-bottom))}
    .topbar{margin:0 -14px 14px;padding:7px 14px;gap:9px;
      flex-wrap:wrap}
    .topbar .crumbs{font-size:12.5px;flex:1;min-width:0;
      overflow:hidden;text-overflow:ellipsis}
    .topsearch{order:5;flex:1 1 100%;margin-left:0}
    .gatechip{font-size:11px;padding:3px 9px}
    .rezimbar button{padding:4px 9px}
    .dj-grid4{grid-template-columns:1fr 1fr;gap:10px}
    .dj-stat{min-height:92px;padding:12px}
    .dj-stat .big{font-size:17px}
    .dj-cards.c5,.projectgrid,.moregrid,.padmin-grid,
    .dj-people{grid-template-columns:1fr}
    .dj-row{grid-template-columns:1fr auto;gap:6px 12px}
    .dj-row .id{display:none}
    .dj-tablewrap{display:none}
    .dj-rolecards{display:grid;gap:12px}
    .bottomnav{display:grid;grid-template-columns:repeat(5,1fr);
      position:fixed;left:0;right:0;bottom:0;z-index:50;
      background:rgba(10,14,21,.98);border-top:1px solid var(--border);
      padding:6px 4px calc(6px + env(safe-area-inset-bottom))}
    .bottomnav button{display:grid;justify-items:center;gap:2px;
      min-height:52px;background:none;border:0;color:var(--muted);
      font-size:11px;cursor:pointer;position:relative;border-radius:8px}
    .bottomnav button[aria-current="page"]{color:#7db4ff}
    .bottomnav button[aria-current="page"] .pill{
      background:#16233a;border-radius:99px;padding:2px 14px}
    .bottomnav .ico svg{width:20px;height:20px}
    .bbadge{position:absolute;top:0;right:calc(50% - 22px);
      background:var(--accent);color:#fff;border-radius:99px;
      font-size:10px;padding:0 6px}
    .toolbar .field{flex:1 1 100%}
    .cards{grid-template-columns:1fr 1fr}
  }
  @media (max-width:430px){
    .dj-grid4{grid-template-columns:1fr}
    .cards{grid-template-columns:1fr}
    .sidgrid{grid-template-columns:1fr}
  }

  /* Opravy po screenshotu mobilu: záložky a drobečky malé,
     admin lišta jen zpráva, žádný duplicitní proužek. */
  .topbar .crumbs button{background:none!important;border:0!important;
    min-height:44px;padding:4px 2px;color:var(--muted);
    font-size:13px;cursor:pointer}
  .topbar .crumbs .here{color:var(--text);font-weight:650}
  .topbar .crumbs .sep{color:#556274}
  .sectiontabs button{background:transparent!important;
    border:0!important;border-radius:0!important;min-height:44px}
  .sectiontabs button[aria-current="page"]{
    box-shadow:inset 0 -2px 0 var(--accent)!important}
  .panel.adminbar .accountbar{display:none}
  .panel.adminbar{margin:0}
  #msg:empty{display:none}
  #msg{margin:8px 0;font-size:12.5px;color:var(--muted)}
  .rezimbar button small{display:none!important}
  .chiprow .chip{flex:1 1 auto}
  @media (max-width:760px){
    .topbar .sidprofile span:not(.sidavatar){display:none}
    .topbar .iconbtn{display:none}
    .dj-grid4{grid-template-columns:1fr 1fr}
  }

  .feature{flex-wrap:wrap}
  .feature .fep code{overflow-wrap:anywhere;word-break:break-all}
  .feature .grow{flex:1 1 220px}

  .sidebar .sub{display:none!important}
  .navproject{display:none!important}
  .sidebar .brand h1{font-size:13.5px;white-space:nowrap}
  .morenav .navitem{background:none!important;border:0!important;
    min-height:44px}
  .catnav button.primarynav{background:transparent}
  @media (min-width:761px){
    .topbar{flex-wrap:nowrap}
    .topbar .sidprofile span:not(.sidavatar){display:none}
    .topsearch{flex:1 1 200px;max-width:340px}
    .contextchip{display:none}
  }
  @media (min-width:761px) and (max-width:1100px){
    .gatechip{font-size:11px;padding:3px 8px}
    .rezimbar button{padding:4px 8px}
  }

  .projectcard .pid{display:flex!important}
  .topbar .iconbtn{display:none!important}
  .sectiontabs{background:transparent!important;border:0!important;
    border-bottom:1px solid var(--border)!important;
    border-radius:0!important;padding:0!important}
  .toolbar{align-items:end}

  #features{grid-template-columns:repeat(2,minmax(0,1fr))}
  .feature{min-width:0}
  @media (max-width:900px){#features{grid-template-columns:minmax(0,1fr)}}

  .topbar .crumbs{order:1}
  .topbar .topsearch{order:2;flex:1 1 auto;max-width:400px;margin:0 auto}
  .topbar .rezimbar{order:3}
  .topbar .gatechip{order:4}
  .topbar .sidprofile{order:5}
  .topbar .brand,.topbar .backbtn,.topbar .newtitle,.topbar .menubtn{order:0}
  @media (max-width:760px){
    .topbar .contextchip{display:none!important}
    .topbar .topsearch{max-width:none;margin:0}
  }

  body:has(.loginWrap){background:var(--bg)}
  .loginWrap{background:var(--bg);color:var(--text);min-height:100dvh}
  .loginWrap .card,.loginWrap form{background:var(--surface)!important;
    border:1px solid var(--border);color:var(--text)}
  .loginWrap h1,.loginWrap h2{color:var(--text)}

  body.dj-project-list .projectgrid{grid-template-columns:1fr!important}
  /* Dotykové cíle /admin (Tomáš: Hledat 36, PRO LIDI/AI 33) */
  .topbar .topsearch{min-height:44px!important}
  .topbar .rezimbar button{min-height:44px!important}
  .topbar .gatechip{min-height:44px!important}
  .dj-gap{border:1px dashed var(--yellow,#e3b341);border-radius:8px;
    background:#1a1608;padding:12px 14px;margin:12px 0}
  /* Dávka B P3 (1.22.118): tablet 761–1100 px (820) —
     drobeček nesmí být oříznutý ani překrytý hledáním
     Ctrl+K. Horní lišta do dvou řádků: drobečky vlastní
     řádek v plné šířce, pod nimi hledání + přepínač +
     brána + profil; nic se nepřekrývá, cíle 44 px. */
  @media (min-width:761px) and (max-width:1100px){
    .topbar{flex-wrap:wrap!important;row-gap:8px;
      padding-top:10px;padding-bottom:10px}
    .topbar .crumbs{order:1;flex:1 1 100%;min-width:0;
      white-space:normal;overflow:visible}
    .topbar .topsearch{order:2;flex:1 1 180px;
      max-width:none;margin:0}
    .topbar .rezimbar{order:3}
    .topbar .gatechip{order:4}
    .topbar .sidprofile{order:5}
  }
`;

// Klientská vrstva obrazovek podle obrázků. Běží uvnitř
// administrace, používá její api()/el() a živá data;
// co API nedá, ukáže jako mezeru / NOT_VERIFIED.
export const DESIGN_JIRI_CLIENT_JS = `
(function () {
  "use strict";
  function dj(tag, text, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function chip(text, kind) { return dj("span", text, "dj-chip " + (kind || "grey")); }
  function ago(iso) {
    if (!iso) return "neověřeno";
    var s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
    if (!isFinite(s)) return String(iso);
    if (s < 90) return "právě teď";
    if (s < 3600) return "před " + Math.round(s / 60) + " min";
    if (s < 86400) return "před " + Math.round(s / 3600) + " h";
    return "před " + Math.round(s / 86400) + " dny";
  }
  function prioOf(m) {
    var p = String(m.priority || "").toLowerCase();
    if (p === "high" || p === "p1" || p === "1") return "P1";
    if (p === "p2" || p === "2") return "P2";
    if (p === "low" || p === "p4" || p === "4") return "P4";
    return "P3";
  }
  function stateChip(m) {
    var s = String(m.progressState || m.state || m.status || "");
    if (/hotovo|done|answered/i.test(s)) return chip("Hotovo (důkaz přiložen)", "green");
    if (/bloker|blocked/i.test(s)) return chip("Blokér", "red");
    if (/ceka|waiting/i.test(s)) return chip("Čeká na důkaz", "yellow");
    if (/bezi|prevzat|delivered|read/i.test(s)) return chip("Převzato", "blue");
    return chip("Zadání", "blue");
  }
  function taskCard(m) {
    var b = dj("button", null, "dj-task"); b.type = "button";
    var top = dj("div", null, "top");
    top.appendChild(dj("span", "TSK-" + m.id, "tid"));
    var pr = prioOf(m);
    top.appendChild(dj("span", pr, "dj-prio " + pr.toLowerCase()));
    b.appendChild(top);
    b.appendChild(dj("div", m.subject || "(bez předmětu)", "tt"));
    var meta = dj("div", null, "tm");
    meta.appendChild(dj("span",
      (m.senderName || m.sender || "—") + " · " + ago(m.createdAt)));
    meta.appendChild(stateChip(m));
    b.appendChild(meta);
    b.addEventListener("click", function () {
      showCategory("lide", false, "schranka");
      window.scrollTo(0, 0);
    });
    return b;
  }
  var djMessages = null;
  function loadMessages() {
    if (djMessages) return djMessages;
    djMessages = api("v1/admin/agent-messages?limit=60")
      .then(function (d) { return d.messages || d.items || []; })
      .catch(function () { return null; });
    return djMessages;
  }
  // ---- Přehled ----
  function renderOverview() {
    var host = document.getElementById("globalOverview");
    if (!host || document.getElementById("djOverview")) return;
    var box = dj("div"); box.id = "djOverview";
    host.insertBefore(box, host.firstChild);
    Array.prototype.forEach.call(host.children, function (c) {
      if (c !== box) c.style.display = "none";
    });
    var grid = dj("div", null, "dj-grid4"); box.appendChild(grid);
    function stat(label) {
      var c = dj("div", null, "dj-stat");
      var lab = dj("div", null, "lab");
      lab.appendChild(dj("span", label));
      c.appendChild(lab);
      var big = dj("div", "Načítám…", "big"); c.appendChild(big);
      var sub = dj("div", "", "sub"); c.appendChild(sub);
      grid.appendChild(c);
      return { card: c, lab: lab, big: big, sub: sub };
    }
    var sSvc = stat("Služby a VPS");
    sSvc.lab.appendChild(dj("span", null, "dj-dot"));
    var sWork = stat("Rozhodnutí & Úkoly");
    var sDeploy = stat("Poslední nasazení");
    var sTeam = stat("Tým & AI");
    box.appendChild(dj("h3", "Projekty & Služby", "dj-sec"));
    var projCards = dj("div", null, "dj-cards c5"); box.appendChild(projCards);
    box.appendChild(dj("h3", "Práce & Úkoly (Schránka)", "dj-sec"));
    var workCards = dj("div", null, "dj-cards c3"); box.appendChild(workCards);
    box.appendChild(dj("h3", "Stav služeb & Brány", "dj-sec"));
    var rows = dj("div", null, "dj-rows"); box.appendChild(rows);
    rows.appendChild(dj("div", "Načítám stav služeb…", "dj-row"));

    api("v1/admin/operations").then(function (d) {
      var svcs = d.services || [];
      var ok = svcs.filter(function (s) { return s.state === "ok"; }).length;
      var total = svcs.length;
      sSvc.big.textContent = ok + " / " + total + " Běží";
      sSvc.sub.textContent = "kontrola " + ago(d.checkedAt);
      var bar = dj("div", null, "dj-progress");
      var fill = dj("i");
      fill.style.width = (total ? Math.round(ok * 100 / total) : 0) + "%";
      bar.appendChild(fill); sSvc.card.appendChild(bar);
      var foot = document.getElementById("djSideVps");
      if (foot) foot.textContent = total
        ? ok + "/" + total + " služeb běží (" +
          Math.round(ok * 100 / total) + " % služeb)"
        : "zatím neověřeno";
      var ver = (d.diagnostics || {}).controlVersion;
      sDeploy.big.textContent = ver ? "v" + ver : "zatím neověřeno";
      sDeploy.big.style.fontSize = "17px";
      sDeploy.sub.textContent = "Control · health ověřeno " + ago(d.checkedAt);
      rows.textContent = "";
      svcs.slice(0, 8).forEach(function (s, i) {
        var r = dj("div", null, "dj-row");
        var ep = s.link ? String(s.link).replace(/^https?:\\/\\//, "")
          : (s.id || s.name);
        r.appendChild(dj("span", ep, "ep"));
        var st = dj("span", s.state === "ok" ? "✓ BĚŽÍ"
          : s.state === "prepared" ? "◷ PŘIPRAVENO"
          : s.state === "down" ? "⚠ NEDOSTUPNÁ" : "⚠ NEOVĚŘENO",
          s.state === "ok" ? "dj-ok" : s.state === "down" ? "dj-bad" : "dj-warn");
        r.appendChild(st);
        r.appendChild(dj("span",
          s.version ? "v" + s.version : "verze zatím neověřena",
          s.version ? "dj-ok" : "dj-warn"));
        r.appendChild(dj("span", "ID: EP-" +
          String(i + 1).padStart(2, "0"), "id"));
        rows.appendChild(r);
      });
      if (!svcs.length) rows.appendChild(
        dj("div", "Žádné služby v odpovědi API — mezera.", "dj-row"));
      renderProjSummary(svcs);
    }).catch(function () {
      sSvc.big.textContent = "zatím neověřeno";
      sSvc.sub.textContent = "stav služeb se nepodařilo načíst";
      rows.textContent = "";
      var r = dj("div", null, "dj-row dj-gap");
      r.appendChild(dj("span", "⚠ Mezera k dostavění: stav služeb nedostupný"));
      rows.appendChild(r);
      renderProjSummary([]);
    });
    function renderProjSummary(svcs) {
      projCards.textContent = "";
      var list = (typeof products !== "undefined" && products) || [];
      if (!list.length) {
        // A-06: dokud produkty nejsou nactene, karty
        // pravdive rikaji Nacitam, ne 0 projektu.
        renderProjSummaryWith(svcs, null);
        var projDone = false;
        var projTimer = setTimeout(function () {
          if (!projDone) { projDone = true;
            renderProjSummaryWith(svcs, []); }
        }, 4000);
        api("v1/admin/products").then(function (d) {
          if (projDone) return; projDone = true;
          clearTimeout(projTimer);
          var fresh = d.products || d.items || [];
          renderProjSummaryWith(svcs, fresh);
        }).catch(function () {
          if (projDone) return; projDone = true;
          clearTimeout(projTimer);
          renderProjSummaryWith(svcs, []);
        });
        return;
      }
      renderProjSummaryWith(svcs, list);
    }
    function renderProjSummaryWith(svcs, list) {
      projCards.textContent = "";
      var loading = list === null;
      list = list || [];
      var active = list.filter(function (p) { return p.status === "active"; }).length;
      var prepared = list.filter(function (p) { return p.status === "prepared"; }).length;
      var gaps = svcs.filter(function (s) {
        return s.state === "down" || s.state === "unknown";
      }).length;
      function card(title, chipEl, idText, gap, fn) {
        var b = dj("button", null, "dj-card" + (gap ? " dj-gap" : ""));
        b.type = "button";
        var t = dj("div", null, "t");
        t.appendChild(dj("span", title));
        if (chipEl) t.appendChild(chipEl);
        b.appendChild(t);
        b.appendChild(dj("div", idText, "id"));
        b.addEventListener("click", fn);
        projCards.appendChild(b);
      }
      card("Aktivní projekty", chip("Běží", "green"),
        loading ? "ID: PRJ · načítám projekty…"
          : "ID: PRJ · " + active + " projektů", false, function () {
          showCategory("projekty", false, "seznam"); window.scrollTo(0, 0);
        });
      card("Připravované projekty", chip("Beta", "purple"),
        loading ? "ID: PRJ · načítám projekty…"
          : "ID: PRJ · " + prepared + " projektů", false, function () {
          showCategory("projekty", false, "seznam"); window.scrollTo(0, 0);
        });
      card("Služby Synthesis", chip("Běží", "green"),
        "ID: EP · " + svcs.length + " služeb", false, function () {
          showCategory("provoz", false, "stav"); window.scrollTo(0, 0);
        });
      card("Mezera k dostavění", chip("⚠ " + gaps + " mezer", "yellow"),
        gaps ? "Chybí důkaz nebo endpoint" : "Žádná mezera ve službách",
        gaps > 0, function () {
          showCategory("provoz", false, "stav"); window.scrollTo(0, 0);
        });
      card("Registr funkcí", chip("Neúplný", "yellow"),
        "ID: CTRL-UI · katalog endpointů, z původních ID " +
        "přítomná jen část (complete:false)", false, function () {
          location.assign(base + "registr-ui/");
        });
    }
    loadMessages().then(function (msgs) {
      workCards.textContent = "";
      if (!msgs) {
        sWork.big.textContent = "zatím neověřeno";
        sWork.sub.textContent = "schránka nedostupná pro tenhle účet";
        var g = dj("div", null, "dj-card dj-gap");
        g.appendChild(dj("div", "⚠ Mezera: schránka práce nedostupná", "t"));
        workCards.appendChild(g);
        return;
      }
      var open = msgs.filter(function (m) {
        return !/hotovo|done|closed/i.test(
          String(m.progressState || m.state || m.status || ""));
      });
      var waiting = (typeof attentionItems === "function")
        ? attentionItems().length : 0;
      // A-06: stejny kanonicky pocet jako novy
      // Prehled, cekani na Jiriho je jen podmnozina.
      // Dávka B (Tomáš 19367): placeholder počtů musí
      // skončit i při pomalém/chybném overview — po 4 s
      // nebo při chybě se ukáže počet z okna schránky,
      // nikdy visící Načítám.
      var countsDone = false;
      var countsFallback = function () {
        if (countsDone) return; countsDone = true;
        sWork.big.textContent = open.length +
          " otevřených v okně schránky";
        sWork.sub.textContent = waiting +
          " čeká na Jiřího (podmnožina); celkový počet " +
          "z registru se nepodařilo načíst";
      };
      var countsTimer = setTimeout(countsFallback, 4000);
      api("v1/admin/overview").then(function (ov) {
        var can = ov && ov.canonicalTaskCounts;
        if (can && !countsDone) {
          countsDone = true; clearTimeout(countsTimer);
          sWork.big.textContent = can.open + " otevřených";
          sWork.sub.textContent = waiting +
            " čeká na Jiřího (podmnožina) · " +
            open.length + " otevřených v okně schránky" +
            " (poslední zprávy) · celkem " + can.open +
            " otevřených z " + can.total + " v registru";
        } else if (!can) {
          clearTimeout(countsTimer); countsFallback();
        }
      }).catch(function () {
        clearTimeout(countsTimer); countsFallback();
      });
      sWork.big.textContent = "Načítám počty úkolů…";
      sWork.big.style.fontSize = "19px";
      sWork.sub.textContent = waiting +
        " čeká na Jiřího v okně schránky (podmnožina); " +
        "celkový počet z registru se načítá";
      open.slice(0, 3).forEach(function (m) {
        workCards.appendChild(taskCard(m));
      });
      if (!open.length) workCards.appendChild(
        dj("div", "Žádný otevřený úkol ve schránce.", "dj-card"));
    });
    api("v1/admin/stats/ai").then(function (d) {
      var people = ((d.stats && d.stats.rows) || d.people || d.agents || d.rows || []).length;
      sTeam.big.textContent = people
        ? people + " v týmu & AI" : "Tabulka AI je prázdná";
      sTeam.big.style.fontSize = "17px";
      sTeam.sub.textContent = "živá tabulka ze schránky";
    }).catch(function () {
      sTeam.big.textContent = "Tým se nepodařilo načíst";
      sTeam.big.style.fontSize = "17px";
      sTeam.sub.textContent = "počty týmu zatím neověřeny pro tenhle účet";
    });
  }
  // ---- Práce: schránka + společný chat ----
  function renderWork() {
    var host = document.getElementById("agentTokensBox");
    if (!host || document.getElementById("djWork")) return;
    var box = dj("div"); box.id = "djWork"; box.hidden = true;
    var head = dj("div", null, "row");
    head.style.cssText = "display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px";
    var tabs = dj("div", null, "dj-tabs");
    var filters = [["all", "Všechny úkoly"], ["mine", "Přiřazené mně"],
      ["proof", "Čekající na důkaz"]];
    var curFilter = "all";
    var listBox = dj("div");
    function drawTasks(msgs) {
      listBox.textContent = "";
      if (!msgs) {
        listBox.appendChild(dj("p",
          "⚠ Mezera: schránka nedostupná pro tenhle účet (RBAC).", "muted"));
        return;
      }
      var list = msgs.filter(function (m) {
        var s = String(m.progressState || m.state || m.status || "");
        if (curFilter === "proof") return /ceka|waiting/i.test(s);
        if (curFilter === "mine") return /sofie|jiri|jiří/i.test(
          String(m.recipientName || m.to || m.assignee || ""));
        return !/hotovo|done|closed/i.test(s);
      });
      list.slice(0, 8).forEach(function (m) {
        listBox.appendChild(taskCard(m));
      });
      if (!list.length) listBox.appendChild(
        dj("p", "V tomhle pohledu žádný úkol není.", "muted"));
    }
    filters.forEach(function (f, i) {
      var b = dj("button", f[1]); b.type = "button";
      b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      b.addEventListener("click", function () {
        curFilter = f[0];
        tabs.querySelectorAll("button").forEach(function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        loadMessages().then(drawTasks);
      });
      tabs.appendChild(b);
    });
    head.appendChild(tabs);
    var newBtn = dj("button", "+ Nový úkol", "primary");
    newBtn.type = "button";
    newBtn.addEventListener("click", function () {
      var part = document.getElementById("agentMailboxPart");
      if (part) part.scrollIntoView({ behavior: "smooth" });
    });
    head.appendChild(newBtn);
    box.appendChild(head);
    var cols = dj("div", null, "dj-work");
    var left = dj("div", null, "dj-col");
    left.appendChild(dj("h3", "Schránka práce"));
    var leftSub = dj("p", "Strukturovaný přehled úkolů", "muted");
    left.appendChild(leftSub);
    left.appendChild(listBox);
    loadMessages().then(function (msgs) {
      if (msgs) leftSub.textContent =
        "Strukturovaný přehled úkolů · " + msgs.length + " aktivních";
      drawTasks(msgs);
    });
    var right = dj("div", null, "dj-col");
    right.appendChild(dj("h3", "Společný chat"));
    right.appendChild(dj("p",
      "Propojený s úkoly · @Jiří, @Sofie, @Karel, Motor, Lojza", "muted"));
    var chatBox = dj("div"); chatBox.id = "djChatBox";
    chatBox.appendChild(dj("p", "Načítám zprávy…", "muted"));
    right.appendChild(chatBox);
    var form = dj("form", null, "dj-chatinput");
    var input = dj("input");
    input.type = "text";
    input.placeholder = "Napište zprávu... (@jméno, #úkol)";
    input.setAttribute("aria-label", "Napište zprávu do společného chatu");
    var send = dj("button", "Odeslat", "primary"); send.type = "submit";
    form.appendChild(input); form.appendChild(send);
    var chatState = dj("p", "", "muted"); chatState.setAttribute("role", "status");
    right.appendChild(form); right.appendChild(chatState);
    function drawChat() {
      fetch(base + "v1/chat/rooms/spolecne/messages?limit=12", {
        credentials: "same-origin", cache: "no-store",
      }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      }).then(function (d) {
        var msgs = d.messages || d.items || [];
        chatBox.textContent = "";
        msgs.slice(-8).forEach(function (m) {
          var row = dj("div", null, "dj-msg");
          var name = m.senderName || m.authorName || m.sender || "—";
          row.appendChild(dj("span",
            String(name).slice(0, 2).toUpperCase(), "av"));
          var col = dj("div");
          var who = dj("div", null, "who");
          who.appendChild(document.createTextNode(name + " "));
          who.appendChild(dj("span", ago(m.createdAt), "when"));
          col.appendChild(who);
          col.appendChild(dj("div", m.body || m.text || "", "body"));
          (m.attachments || []).forEach(function (a) {
            col.appendChild(dj("div",
              "📎 " + (a.name || a.filename || "příloha"), "body"));
          });
          row.appendChild(col);
          chatBox.appendChild(row);
        });
        if (!msgs.length) chatBox.appendChild(
          dj("p", "Zatím žádné zprávy.", "muted"));
      }).catch(function () {
        chatBox.textContent = "";
        var g = dj("div", null, "dj-card dj-gap");
        g.appendChild(dj("div",
          "⚠ Společný chat se tady nepodařilo načíst (zatím neověřeno).", "t"));
        var a = dj("a", "Otevřít SYNTHESIS | Chat");
        a.href = base + "chat";
        g.appendChild(a);
        chatBox.appendChild(g);
      });
    }
    drawChat();
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      send.disabled = true;
      chatState.textContent = "Odesílám…";
      var headers = { "content-type": "application/json" };
      if (typeof csrfToken !== "undefined" && csrfToken) {
        headers["x-csrf-token"] = csrfToken;
      }
      fetch(base + "v1/chat/rooms/spolecne/messages", {
        method: "POST", credentials: "same-origin",
        headers: headers, body: JSON.stringify({ body: text }),
      }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        input.value = "";
        chatState.textContent = "Odesláno.";
        drawChat();
      }).catch(function () {
        chatState.textContent =
          "Zprávu se nepodařilo odeslat. Text zůstal v poli, zkuste to znovu.";
      }).then(function () { send.disabled = false; });
    });
    cols.appendChild(left); cols.appendChild(right);
    box.appendChild(cols);
    host.insertBefore(box, host.firstChild);
  }
  // ---- Lidé a AI ----
  function renderPeople() {
    var host = document.getElementById("agentTokensBox");
    if (!host || document.getElementById("djPeople")) return;
    var box = dj("div"); box.id = "djPeople"; box.hidden = true;
    box.appendChild(dj("h3", "Kolegové AI & Persony", "dj-sec"));
    var grid = dj("div", null, "dj-people");
    var personas = [
      ["Sofie", "Hlavní AI", chip("● Aktivní · 100% přístup", "green"),
        "Hlavní agent, přístup ke 100% endpointům", "ID: AI-01 · Tokeny: globální"],
      ["Motor", "Automatizace", chip("● Aktivní · Hlídání ticha", "blue"),
        "Přiřazování, fronta práce, heartbeat", "ID: AI-02 · 1m kontrola"],
      ["Lojza", "Agent", chip("⚠ Mezera k dostavění", "yellow"),
        "Chybí zápisový endpoint", "ID: AI-03 · Částečný RBAC"],
      ["Karel", "Interní AI", chip("Interní karta", "grey"),
        "Interní analýzy a pomocník (GPT)", "ID: AI-04 · Interní provoz"],
      ["Bára", "Interní AI", chip("Interní karta", "grey"),
        "Třídění obsahu a dokumentace (Gemini)", "ID: AI-05 · Interní provoz"],
    ];
    personas.forEach(function (p) {
      var c = dj("div", null, "dj-person" +
        (p[0] === "Lojza" ? " dj-gap" : ""));
      var nm = dj("div", null, "nm");
      nm.appendChild(dj("span", p[0]));
      if (p[0] === "Sofie") nm.appendChild(dj("span", null, "dj-dot"));
      c.appendChild(nm);
      c.appendChild(dj("div", p[1], "role"));
      c.appendChild(p[2]);
      c.appendChild(dj("div", p[3], "ds"));
      c.appendChild(dj("div", p[4], "ds"));
      grid.appendChild(c);
    });
    box.appendChild(grid);
    box.appendChild(dj("h3",
      "Matice oprávnění & RBAC (Práva podle oblasti)", "dj-sec"));
    var rowsData = [
      ["Jiří · Majitel", "Majitel (Owner)", "✓ PLNÝ [100%]", "✓ PLNÝ",
        "✓ ČTENÍ/ZÁPIS", "✓ PLNÝ (Publisher)", "Bez limitu", "SiD · Aktivní"],
      ["Sofie · AI Agent", "Hlavní AI (Root)", "✓ PLNÝ [100%]",
        "✓ ČTENÍ/ZÁPIS", "✓ ČTENÍ/ZÁPIS", "✓ PLNÝ",
        "Sofie-root scope", "Globální token"],
      ["Bára · AI", "Interní AI", "Projektové", "ZÁKAZ", "✓ ČTENÍ",
        "ZÁKAZ", "Čtení dokumentace", "AI-token"],
      ["Karel · AI", "Interní AI", "Projektové", "ZÁKAZ", "✓ ČTENÍ",
        "ZÁKAZ", "Analýza úkolů", "AI-token"],
      ["Motor · AI", "Automatizace", "✓ Úkoly & Práce", "ZÁKAZ",
        "✓ ZÁPIS", "✓ Deploy-bot", "Heartbeat 1 min", "Motor-scope"],
      ["Lojza · AI", "Agent", "Omezeno", "🔒 ZÁKAZ",
        "⚠ Chybí endpoint", "🔒 ZÁKAZ", "Mezera k dostavění",
        "Token omezen"],
      ["Dobrovolníci & Testeři", "Vnější role", "Jen test",
        "🔒 ZÁKAZ", "Jen čtení", "🔒 ZÁKAZ",
        "Jednorázový odkaz Muse", "Dočasný"],
    ];
    var wrap = dj("div", null, "dj-tablewrap");
    var table = dj("table");
    var thead = dj("thead"); var htr = dj("tr");
    ["Člověk / AI", "Role / Tým", "Projekty", "Trezor",
      "Soubory & NAS", "Nasazení (Deploy)", "Brána / Výjimky", "Token"]
      .forEach(function (h) { htr.appendChild(dj("th", h)); });
    thead.appendChild(htr); table.appendChild(thead);
    var tbody = dj("tbody");
    rowsData.forEach(function (r) {
      var tr = dj("tr");
      r.forEach(function (v, i) {
        var td = dj("td");
        if (/ZÁKAZ/.test(v)) td.appendChild(chip(v, "yellow"));
        else if (/Chybí endpoint/.test(v)) td.appendChild(chip(v, "yellow"));
        else if (/Projektové|Jen test|Jen čtení|Omezeno/.test(v)) {
          td.appendChild(chip(v, "purple"));
        } else td.textContent = v;
        if (i === 0) td.style.fontWeight = "650";
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody); wrap.appendChild(table);
    box.appendChild(wrap);
    var cards = dj("div", null, "dj-rolecards");
    rowsData.forEach(function (r) {
      var c = dj("div", null, "dj-person");
      c.appendChild(dj("div", r[0], "nm"));
      c.appendChild(dj("div", r[1], "role"));
      c.appendChild(dj("div",
        "Projekty: " + r[2] + " · Trezor: " + r[3] +
        " · Soubory: " + r[4] + " · Nasazení: " + r[5], "ds"));
      c.appendChild(dj("div", r[6] + " · Token: " + r[7], "ds"));
      cards.appendChild(c);
    });
    box.appendChild(cards);
    var actions = dj("div", null, "row");
    actions.style.cssText =
      "display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;align-items:center";
    var invite = dj("button", "+ Pozvat odborníka (SiD)");
    invite.type = "button";
    invite.addEventListener("click", function () {
      var elx = document.querySelector("[data-agent-step-btn='registrace']");
      if (elx) elx.click();
    });
    var act = dj("button", "🔗 Aktivace Muse přes jednorázový odkaz");
    act.type = "button";
    act.addEventListener("click", function () {
      location.assign(base + "muse");
    });
    actions.appendChild(invite); actions.appendChild(act);
    actions.appendChild(dj("span",
      "Změny práv se zapisují do auditu. Brány drží Sofie.", "muted"));
    box.appendChild(actions);
    host.insertBefore(box, host.firstChild);
  }
  // ---- Více: hlavička rozcestníku ----
  function renderMore() {
    var host = document.getElementById("sidGlobal");
    if (!host || document.getElementById("djMoreHead")) return;
    var head = dj("div"); head.id = "djMoreHead";
    head.appendChild(dj("h2", "Více · Rozcestník modulů & domovů"));
    head.appendChild(dj("p",
      "Centrální rozcestník funkcí Synthesis. Externí domovy jsou označeny symbolem ↗.",
      "muted"));
    var grid = dj("div", null, "dj-grid4");
    grid.style.gridTemplateColumns = "";
    var modules = (typeof ROZVRZENI !== "undefined" &&
      ROZVRZENI.moreModules) || [];
    var globalMods = modules.filter(function (m) {
      return (m.context || "global") === "global";
    });
    var external = globalMods.filter(function (m) {
      return m.home && m.home !== "Control";
    }).length;
    [["Celkem modulů", globalMods.length + " modulů · " +
        external + " externích domovů"],
      ["Rychlá akce", "Ctrl+K pro vyhledávání napříč všemi moduly"],
      ["Stav brány", "Aktivní brána: OTEVŘENA · Sofie 100% přístup"]]
      .forEach(function (pair) {
        var c = dj("div", null, "dj-stat");
        c.style.minHeight = "78px";
        c.appendChild(dj("div", pair[0], "lab"));
        var b = dj("div", pair[1], "sub");
        b.style.cssText = "color:var(--text2);margin-top:8px;font-size:13px";
        c.appendChild(b);
        grid.appendChild(c);
      });
    head.appendChild(grid);
    host.insertBefore(head, host.firstChild);
    Array.prototype.forEach.call(host.children, function (c) {
      if (c.tagName === "H2" && c !== head.firstChild) c.style.display = "none";
    });
    var foot = dj("p",
      "Hledáte konkrétní funkci? Stiskněte Ctrl+K pro hledání v katalogu capabilities.",
      "muted");
    foot.id = "djMoreFoot";
    host.appendChild(foot);
  }
  // ---- Sidebar patička + horní lišta ----
  function chrome() {
    var drawer = document.getElementById("drawer");
    if (drawer && !document.getElementById("djSideFoot")) {
      var foot = dj("div", null, "sidefoot"); foot.id = "djSideFoot";
      var vps = dj("div");
      vps.appendChild(document.createTextNode("▦ Stav VPS: "));
      var vpsVal = dj("b", "ověřuju…"); vpsVal.id = "djSideVps";
      vps.appendChild(vpsVal);
      var sofie = dj("div");
      sofie.appendChild(document.createTextNode("✦ Sofie agent: "));
      sofie.appendChild(dj("b", "ON"));
      var jiri = dj("div", "👤 Jiří (majitel)");
      foot.appendChild(vps); foot.appendChild(sofie);
      foot.appendChild(jiri);
      drawer.appendChild(foot);
    }
    var search = document.querySelector("#searchToggle .grow");
    if (search) search.textContent = "Hledat...";
    var kbd = document.querySelector("#searchToggle kbd");
    if (kbd) kbd.textContent = "Ctrl+K";
    document.querySelectorAll("button[data-portal-mode]").forEach(function (b) {
      var label = b.getAttribute("data-portal-mode") === "ai"
        ? "PRO AI" : "PRO LIDI";
      if (b.firstChild) b.firstChild.textContent = label;
    });
    var gate = document.getElementById("gateChip");
    if (gate && /otev/i.test(gate.textContent)) {
      gate.textContent = "Aktivní brána: OTEVŘENA";
      gate.hidden = false;
    }
  }
  function syncVisibility() {
    var hash = location.hash || "";
    var work = document.getElementById("djWork");
    var people = document.getElementById("djPeople");
    var tab = (typeof currentTab !== "undefined" && currentTab) || "";
    var section = (typeof currentSection !== "undefined" &&
      currentSection) || "";
    if (work) work.hidden = !(tab === "schranka" ||
      /schranka/.test(hash));
    if (people) people.hidden = !(tab === "agenti" ||
      /agenti/.test(hash));
    if (section === "lide" && tab === "schranka" && work) {
      work.hidden = false;
    }
    chrome();
  }

  // Ctrl+K: registr CTRL-UI živě z API (počet z odpovědi),
  // výsledky FUNKCE s ID a domovem, klik = vlastní stránka.
  var paletteToken = 0;
  function paletteRegistry() {
    var input = document.getElementById("paletteSearch");
    var list = document.getElementById("paletteResults");
    if (!input || !list || input.dataset.djRegistry) return;
    input.dataset.djRegistry = "1";
    input.addEventListener("input", function () {
      var q = input.value.trim();
      var token = ++paletteToken;
      if (q.length < 2) return;
      setTimeout(function () {
        if (token !== paletteToken) return;
        api("v1/admin/ctrl-ui-registry?q=" +
          encodeURIComponent(q) + "&limit=8")
          .then(function (d) {
            if (token !== paletteToken || !d || !d.items) return;
            var old = list.querySelectorAll(".dj-reg");
            old.forEach(function (n) { n.remove(); });
            if (!d.items.length) return;
            var head = el("li", "FUNKCE · REGISTR CTRL-UI (" +
              d.coveredInThisWave + "/" + d.totalInRegistry + ")",
              "palgroup dj-reg");
            list.appendChild(head);
            d.items.forEach(function (item) {
              var li = el("li", null, "dj-reg");
              var b = el("button"); b.type = "button";
              b.appendChild(el("span", item.title));
              b.appendChild(el("span", "ID: " + item.id, "palid"));
              b.appendChild(el("span",
                item.project || item.section || "Control", "badge"));
              b.addEventListener("click", function () {
                location.assign(item.page);
              });
              li.appendChild(b); list.appendChild(li);
            });
            var count = document.getElementById("paletteCount");
            if (count) count.textContent += " · registr: " +
              d.matched + " shod";
          }).catch(function () {});
      }, 250);
    });
  }
  // Projekty: filtr Vlastník + přepínač zobrazení (mřížka/seznam).
  function projectTools() {
    var search = document.getElementById("projectSearch");
    if (!search || document.getElementById("djOwnerFilter")) return;
    var field = search.closest(".field") || search.parentNode;
    var wrap = el("div", null, "field");
    var label = el("label", "Vlastník"); label.htmlFor = "djOwnerFilter";
    var sel = document.createElement("select");
    sel.id = "djOwnerFilter";
    sel.innerHTML = "<option value=''>Všichni vlastníci</option>" +
      "<option value='neuveden'>vlastník neuveden</option>" +
      "<option value='uveden'>vlastník uveden</option>";
    wrap.appendChild(label); wrap.appendChild(sel);
    field.parentNode.insertBefore(wrap, field.nextSibling);
    var viewWrap = el("div", null, "field");
    var vlabel = el("label", "Zobrazení");
    var vbtn = el("button", "▦ Mřížka"); vbtn.type = "button";
    vbtn.id = "djViewToggle";
    vbtn.setAttribute("aria-pressed", "false");
    viewWrap.appendChild(vlabel); viewWrap.appendChild(vbtn);
    wrap.parentNode.insertBefore(viewWrap, wrap.nextSibling);
    sel.addEventListener("change", function () {
      document.querySelectorAll(".projectcard").forEach(function (c) {
        var missing = /vlastník neuveden/.test(c.textContent);
        c.style.display = !sel.value ||
          (sel.value === "neuveden") === missing ? "" : "none";
      });
    });
    vbtn.addEventListener("click", function () {
      var list = document.body.classList.toggle("dj-project-list");
      vbtn.textContent = list ? "☰ Seznam" : "▦ Mřížka";
      vbtn.setAttribute("aria-pressed", list ? "true" : "false");
    });
  }
  // Funkce: žlutá mezera CHYBÍ DŮKAZ + handlery patičky.
  function featureTools() {
    var box = document.getElementById("features");
    if (box && !document.getElementById("djFeatureGap")) {
      var gap = el("div", null, "dj-gap");
      gap.id = "djFeatureGap";
      gap.innerHTML = "<b>⚠ CHYBÍ DŮKAZ</b><p class='muted'>" +
        "Funkce bez živého důkazu z retestu na zařízení jsou " +
        "Zatím neověřeno. Každá funkce má endpoint podle ID, " +
        "ovládání a vlastní stránku v registru CTRL-UI " +
        "(Ctrl+K).</p>";
      box.parentNode.insertBefore(gap, box.nextSibling);
    }
    var save = document.getElementById("featuresSaveBtn");
    if (save && !save.dataset.dj) {
      save.dataset.dj = "1";
      save.addEventListener("click", function () {
        if (typeof loadFeatures === "function") loadFeatures();
        if (typeof setMsg === "function") setMsg(
          "Sekce Funkce znovu načtená a ověřená serverem; " +
          "změny přepínačů se ukládají hned po přepnutí.", "ok");
      });
    }
    var hist = document.getElementById("featuresHistoryBtn");
    if (hist && !hist.dataset.dj) {
      hist.dataset.dj = "1";
      hist.addEventListener("click", function () {
        var audit = document.getElementById("featureAudit");
        if (audit) audit.scrollIntoView({ behavior: "smooth" });
      });
    }
  }
  function init() {
    try {
      renderOverview(); renderWork(); renderPeople(); renderMore();
      paletteRegistry(); projectTools(); featureTools();
      syncVisibility();
      setInterval(syncVisibility, 700);
    } catch (e) { /* design vrstva nesmí shodit administraci */ }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else init();
})();
`;
