import { CONTROL_VERSION } from "./verze.mjs";
import { HELP_TOPICS, CHANGELOG } from "./help.mjs";
import { DESIGN_JIRI_CSS, DESIGN_JIRI_CLIENT_JS } from "./design-jiri.mjs";
import { TEXT_FORMAT_CSS, TEXT_FORMAT_CLIENT_JS } from "./text-format.mjs";
import { AI_STATS_CSS, AI_STATS_CLIENT_JS } from "./ai-stats.mjs";
import { MAIN_MENU, MENU_GROUPS, PRIMARY_ENTRIES, MORE_MODULES, SENSITIVE_GATE_NOTE, PROJECT_CONTEXT_TARGETS, OLD_HASH_MAP, PROJECT_GROUPS, LEGACY_TAB_MAP, PUBLIC_STATES, PUBLIC_STATE_EXPLANATION, HOME_PROJECT_ORDER, PROJECT_TILES, SAM_CATEGORY_PROJECT_IDS, SHARED_PROJECT_IDS, GLOBAL_SETTINGS_GROUPS, HOME_FUNCTION_CARDS, PROJECT_ADMIN_SECTIONS, PROJECT_ADMIN_AREAS, PORTAL_MODES, MODE_TABS, MAILBOX_PARTS, SOFIE_AI_AREAS } from "./rozvrzeni.mjs";

// Pevné menu 1.20.21: jedno menu všude stejně (Globální +
// Projekt), hierarchické podmenu záložek. Generuje se ze
// sdílené definice v rozvrzeni.mjs, aby UI a testy držely
// stejnou strukturu.
function escHtml(v) {
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;");
}
// Nový Control 29. 12. 2026: pět vstupů Přehled / Projekty /
// Práce / Lidé a AI / Více v tmavém sidebaru (desktop i tablet)
// a ve spodní navigaci (mobil). Vnitřní sekce, záložky, panely
// i staré hash odkazy zůstávají; mapování drží rozvrzeni.mjs
// (PRIMARY_ENTRIES) a viditelnost podle RBAC řeší klient
// stejně pro navigaci, záložky, rozcestník Více i Ctrl+K.
const PRIMARY_ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  grid: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  check: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v2"/><path d="M3 13h18"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 5.9M18.6 15.4c1.6.8 2.6 2.3 3 4.6"/>',
  dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
};
function primaryIcon(icon) {
  return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true">' +
    (PRIMARY_ICONS[icon] || PRIMARY_ICONS.dots) + "</svg>";
}
const MENU_HTML =
  `<div class="navproject">Kontext: <b id="navProjectName">Globální prostředí</b>` +
  `<div class="navprojectid" id="navProjectId"></div></div>` +
  PRIMARY_ENTRIES.map((entry) =>
    `<div class="navgroup" data-primary-group="${entry.id}">` +
    `<button type="button" class="navitem primarynav" ` +
    `data-primary="${entry.id}">` +
    `<span class="navico" aria-hidden="true">${primaryIcon(entry.icon)}</span>` +
    `<span class="navlabel">${escHtml(entry.label)}</span>` +
    `<span class="navbadge" data-primary-badge="${entry.id}" hidden></span>` +
    `</button></div>`).join("");
const BOTTOM_NAV_HTML = PRIMARY_ENTRIES.map((entry) =>
  `<button type="button" data-bottom="${entry.id}"` +
  (entry.id === "vice" ? ' id="bottomMenuBtn"' : "") +
  ` aria-label="${escHtml(entry.label)}">` +
  `<span class="pill"><span class="ico">${primaryIcon(entry.icon)}</span></span>` +
  `<span class="blabel">${escHtml(entry.label)}</span>` +
  (entry.id === "prehled"
    ? '<span class="bbadge" id="bottomAttentionBadge" hidden>0</span>'
    : entry.id === "prace"
    ? '<span class="bbadge" id="bottomGatesBadge" hidden>0</span>'
    : "") +
  `</button>`).join("\n  ");
const ROZVRZENI_JSON = JSON.stringify({
  global: MAIN_MENU, menuGroups: MENU_GROUPS, primaryEntries: PRIMARY_ENTRIES,
  moreModules: MORE_MODULES, sensitiveGateNote: SENSITIVE_GATE_NOTE,
  projectContextTargets: [...PROJECT_CONTEXT_TARGETS],
  project: [], oldHash: OLD_HASH_MAP,
  projectGroups: PROJECT_GROUPS, legacyTabs: LEGACY_TAB_MAP,
  publicStates: PUBLIC_STATES, publicStateExplanation: PUBLIC_STATE_EXPLANATION,
  homeOrder: HOME_PROJECT_ORDER, projectTiles: PROJECT_TILES,
  samCategory: SAM_CATEGORY_PROJECT_IDS, sharedProjects: SHARED_PROJECT_IDS,
  globalSettings: GLOBAL_SETTINGS_GROUPS,
  homeFunctions: HOME_FUNCTION_CARDS,
  projectAdmin: PROJECT_ADMIN_SECTIONS,
  projectAdminAreas: PROJECT_ADMIN_AREAS,
  portalModes: PORTAL_MODES, modeTabs: MODE_TABS,
  mailboxParts: MAILBOX_PARTS, sofieAiAreas: SOFIE_AI_AREAS,
});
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
    --sidebar:#ffffff; --sidebar2:#f4f8f6; --sidebar-text:#1d2939; --sidebar-muted:#667085;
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
  .sidavatar.skeleton{background:var(--surface3);min-width:34px;min-height:34px}
  html{-webkit-text-size-adjust:100%}
  body{margin:0;background:var(--bg);color:var(--text);
    font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
    font-size:16px;line-height:1.55;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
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
  .sidebar{position:sticky;top:24px;background:var(--sidebar);
    color:var(--sidebar-text);border:1px solid var(--border);border-radius:18px;
    box-shadow:var(--shadow-lg);padding:20px 14px 16px;max-height:calc(100vh - 48px);overflow:auto}
  .sidebar .brand{display:flex;align-items:center;gap:12px;padding:2px 8px 18px;border-bottom:1px solid var(--border);margin-bottom:14px}
  .sidebar .brand>div:nth-child(2){flex:1;min-width:0}
  .sidebar h1{font-size:1.05rem;color:var(--text);white-space:nowrap}
  .sidebar .brand .sub{color:var(--sidebar-muted);font-size:.78rem;margin-top:1px;white-space:nowrap}
  .sidebar .logo{width:40px;height:40px;border-radius:11px;font-size:19px}
  .sidebar .muted,.sidebar .sidenote{color:var(--sidebar-muted)}
  .catnav{display:flex;flex-direction:column;gap:2px}
  .catnav button{flex:none;border:1px solid transparent;border-radius:12px;padding:12px 14px;min-height:52px;font-size:1.02rem;
    text-align:left;background:transparent;color:var(--sidebar-text);font-weight:560;box-shadow:none}
  .catnav button:hover{background:var(--surface3);color:var(--text);border-color:transparent}
  .catnav button[aria-current="page"]{background:var(--accent-soft);color:var(--accent2);font-weight:700}
  :root[data-theme="dark"] .mailbox-automat{background:#16233a;color:#eef3fa;border:1px solid #27374e}
  :root[data-theme="dark"] .mailbox-automat .muted{color:#bccddd}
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
  /* Úvodní stránka podle SiD 1.20.62: nahoře jen profil,
     ikony projektů, dole Globální nastavení. */
  /* Nové rozhraní všude (Jiří 24. 12. 2026 21:55, 1.20.65):
     žádná obrazovka ve starém vzhledu. Levé menu, horní admin
     lišta s přepínačem projektu i spodní navigace jsou pryč
     na všech obrazovkách; nahoře je nová lišta (zpět, název
     česky, profil), podstránky jsou pastelové bento čipy a
     panely mají stejný styl jako úvodní stránka podle SiD.
     Funkce, panely i staré hash odkazy zůstávají. */
  .shell{display:block;max-width:920px;margin:0 auto;padding:16px 14px 64px}
  body.home-mode .sectiontabs,body.project-mode .sectiontabs,
  body.global-mode .sectiontabs{display:none!important}
  .rezimbar{display:flex;gap:8px;align-items:stretch;margin:0 0 12px;
    background:var(--surface);border:1px solid var(--border);
    border-radius:22px;padding:8px}
  .rezimbar button{flex:1;border-radius:16px;min-height:56px;
    padding:8px 10px;font:inherit;font-weight:800;cursor:pointer;
    border:1px solid transparent;background:transparent;color:var(--text)}
  .rezimbar button small{display:block;font-weight:600;
    color:var(--muted);font-size:.78rem;margin-top:2px}
  .rezimbar button[aria-pressed="true"]{
    background:linear-gradient(90deg,#064bb5,#00a6c8);color:#fff}
  .rezimbar button[aria-pressed="true"] small{color:#e0f2fe}
  .mailbox-parts{display:flex;gap:8px;margin:10px 0}
  .mailbox-parts button{flex:1;min-height:52px;border-radius:16px;
    font-weight:800}
  .mailbox-parts .unread{display:inline-block;background:#b91c1c;
    color:#fff;border-radius:999px;padding:0 8px;margin-left:6px;
    font-size:.8rem}
  .newtopbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;
    background:linear-gradient(135deg,#eef6ff,#e8f6f3);
    border:1px solid var(--border);border-radius:22px;
    padding:12px 14px;margin:0 0 14px}
  .newtopbar .backbtn{border-radius:999px;min-height:48px;padding:10px 18px;
    font-weight:750;background:#fff}
  .newtopbar .newtitle{flex:1;min-width:140px}
  .newtopbar .newtitle b{display:block;font-size:1.12rem;line-height:1.25}
  .newtopbar .newtitle small{color:var(--muted);font-size:.82rem}
  .newtopbar .newtools{display:flex;gap:8px;flex-wrap:wrap}
  .newtopbar .newtools button{border-radius:999px;min-height:48px;background:#fff}
  .sectiontabs{gap:8px;padding:2px 0 12px}
  .sectiontabs button{border-radius:16px;min-height:52px;padding:10px 16px;
    background:#eef6ff;border:1px solid var(--border);font-weight:700}
  .sectiontabs button:nth-child(4n+2){background:#e8f6f3}
  .sectiontabs button:nth-child(4n+3){background:#fff4e0}
  .sectiontabs button:nth-child(4n){background:#f3eafd}
  .sectiontabs button[aria-current="page"]{
    background:linear-gradient(90deg,#064bb5,#00a6c8);
    border-color:transparent;color:#fff}
  .main .panel{border-radius:22px;padding:20px 18px;margin-top:14px}
  .main .panel>h2{border-bottom:0;padding-bottom:0}
  .item-card,.vol-card,.card,.feature,.directorycard,.projectcard{
    border-radius:18px}
  .item-card:nth-of-type(4n+2),.vol-card:nth-of-type(4n+2){background:#f4fbfa}
  .item-card:nth-of-type(4n+3),.vol-card:nth-of-type(4n+3){background:#fffaf0}
  .item-card:nth-of-type(4n),.vol-card:nth-of-type(4n){background:#faf7ff}
  button{border-radius:999px}
  input,select,textarea{border-radius:14px}
  table{display:block;overflow-x:auto;max-width:100%}
  .pid,.navprojectid{display:none!important}
  .pageid{margin:26px 4px 0;text-align:center;color:var(--muted);
    opacity:.45;font-size:.72rem;letter-spacing:.04em;user-select:text}
  .pagetoc{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));
    gap:10px;margin:0 0 14px}
  .pagetoc button{border:1px solid var(--border);border-radius:18px;
    padding:14px;font:inherit;font-weight:700;text-align:left;cursor:pointer;
    color:var(--text);min-height:64px;background:#eef6ff}
  .pagetoc button:nth-child(4n+2){background:#e8f6f3}
  .pagetoc button:nth-child(4n+3){background:#fff4e0}
  .pagetoc button:nth-child(4n){background:#f3eafd}

  .sidhome{background:linear-gradient(165deg,#eef6ff,#f4fbfa 55%,#e8f6f3);
    border:1px solid var(--border);border-radius:26px;padding:18px 16px 20px}
  .sidtop{display:flex;justify-content:flex-end}
  .sidprofile{display:flex;align-items:center;gap:9px;background:#fff;
    border:1px solid var(--border);border-radius:999px;padding:6px 14px 6px 6px;
    min-height:48px;font:inherit;cursor:pointer;color:var(--text)}
  .sidavatar{width:36px;height:36px;border-radius:50%;color:#fff;font-weight:800;
    display:flex;align-items:center;justify-content:center;
    background:linear-gradient(135deg,#0757c9,#00b8a9)}
  .sidprofile small{display:block;color:var(--muted);font-size:.72rem;text-align:left}
  .sidgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px 10px;margin:14px 0 20px}
  @media(min-width:640px){.sidgrid{grid-template-columns:repeat(5,1fr)}}
  .sidtile{background:none;border:0;font:inherit;color:var(--text);cursor:pointer;padding:2px;min-height:44px}
  .sidicon{width:66px;height:66px;margin:0 auto 7px;border-radius:20px;color:#fff;
    font-weight:800;font-size:1.2rem;display:flex;align-items:center;justify-content:center;
    box-shadow:0 8px 18px rgba(0,90,160,.22)}
  .sidtile .sidname{display:block;font-size:.82rem;line-height:1.25;min-height:2em}
  .sidtile .sidstate{display:block;font-size:.7rem;color:var(--muted)}
  .sidtile.prepared .sidicon{filter:saturate(.35);opacity:.62}
  .sidtile.paused .sidicon{filter:grayscale(1);opacity:.55}
  .sidfunctions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 14px}
  .sidfunction{display:flex;align-items:center;gap:12px;text-align:left;
    border:1px solid var(--border);border-radius:20px;padding:14px;
    font:inherit;color:var(--text);cursor:pointer;min-height:76px;background:#fff}
  .sidfunction:nth-child(2){background:#f4fbfa}
  .sidfunction .sidicon{margin:0;width:52px;height:52px;border-radius:16px;flex:none;font-size:1.05rem}
  .sidfunction b{display:block;line-height:1.25}
  .sidfunction small{display:block;color:var(--muted);font-size:.8rem;margin-top:2px}
  .sidfunction .sidcount{display:inline-block;background:#eef6ff;border-radius:999px;
    padding:1px 9px;font-size:.78rem;font-weight:750;margin-top:5px}
  @media(max-width:420px){.sidfunctions{grid-template-columns:1fr}}
  .sidglobal{width:100%;border:0;border-radius:999px;padding:16px;min-height:56px;
    background:linear-gradient(90deg,#064bb5,#008fd6 55%,#00b8a9);color:#fff;
    font:inherit;font-weight:800;font-size:1.02rem;cursor:pointer;
    display:flex;align-items:center;justify-content:center;gap:10px}
  .sidbadge{background:#fff;color:#064bb5;border-radius:999px;padding:1px 9px;font-size:.8rem}
  .pubstate{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}
  .pubstate .publabel{font-weight:700;font-size:.86rem}
  .pubstate button{border:1px solid var(--border-strong);background:var(--surface);
    border-radius:999px;padding:8px 12px;min-height:44px;font:inherit;cursor:pointer;color:var(--text)}
  .pubstate button[aria-pressed="true"]{background:linear-gradient(90deg,#064bb5,#00a6c8);
    color:#fff;border-color:transparent;font-weight:800}
  .pubstate button:disabled{opacity:.55;cursor:not-allowed}
  .themebtn{flex:none}
  /* Vlastní administrace projektu ve stylu Táta má právo
     1.20.62: pastelové bento karty, přehled nahoře. */
  .padmin-head{display:flex;gap:14px;align-items:center;flex-wrap:wrap;
    background:linear-gradient(135deg,#eef6ff,#e8f6f3);border:1px solid var(--border);
    border-radius:20px;padding:16px;margin:10px 0 14px}
  .padmin-head .sidicon{margin:0;width:58px;height:58px;border-radius:17px;flex:none}
  .padmin-head h2{margin:0}
  .padmin-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .padmin-meta span{background:#fff;border:1px solid var(--border);
    border-radius:999px;padding:3px 10px;font-size:.8rem;font-weight:650}
  .padmin-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:10px 0 16px}
  .padmin-card{border:1px solid var(--border);border-radius:18px;padding:14px;
    font:inherit;text-align:left;cursor:pointer;color:var(--text);min-height:88px;background:#eef6ff}
  .padmin-card:nth-child(4n+2){background:#e8f6f3}
  .padmin-card:nth-child(4n+3){background:#fff4e0}
  .padmin-card:nth-child(4n){background:#f3eafd}
  .padmin-card b{display:block;margin-bottom:4px}
  .padmin-card span{font-size:.82rem;color:var(--muted);display:block}
  .padmin-card.padmin-planned{background:#f2f4f7;color:var(--muted);cursor:not-allowed;opacity:.75}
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
    font-weight:700;text-decoration:none;box-shadow:var(--shadow);
    max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:center}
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

  /* Sloučená navigace 22. 12. 2026 15:02: jedna navigace,
     záložky jediné podmenu, horní lišta jen projekt + účet. */
  .navgroup-label{font-size:.78rem;font-weight:750;letter-spacing:.08em;
    text-transform:uppercase;color:var(--sidebar-muted);padding:14px 14px 6px}
  .morenav{margin-top:10px;border-top:1px solid var(--border);padding-top:6px}
  .sectiontabs{display:flex;flex-wrap:wrap;gap:8px;overflow-x:visible;padding:4px 2px 10px;
    scrollbar-width:none;-webkit-overflow-scrolling:touch}
  .sectiontabs::-webkit-scrollbar{display:none}
  .sectiontabs button{flex:none;border-radius:999px;min-height:44px;
    padding:9px 16px;font-weight:620;white-space:nowrap}
  .sectiontabs button[aria-current="page"]{background:var(--accent);
    border-color:var(--accent);color:var(--on-accent)}
  .adminbar .accountbar{display:flex;gap:10px;align-items:center}
  .adminbar .switcherwrap{flex:1;min-width:0}
  .adminbar #projectSwitcherBtn{width:100%;justify-content:space-between;min-height:52px}
  @media (max-width:599px){
    .admincontext{display:none}
    .sectiontabs{position:sticky;top:0;z-index:20;background:var(--bg);
      margin:0 -4px;padding:8px 4px}
  }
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
  /* Rozcestník projektů (1.20.17): náhled karty jako na veřejné stránce */
  .directorygrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:14px;margin-top:14px}
  .directorycard{background:var(--surface);border:1px solid var(--border);
    border-top:5px solid var(--dir-accent,var(--accent));border-radius:14px;
    padding:18px;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:8px;min-width:0}
  .directorycard .dirhead{display:flex;gap:12px;align-items:flex-start;min-width:0}
  .directorycard .diricon{flex:none;width:48px;height:48px;border-radius:12px;display:grid;
    place-items:center;font-size:1.4rem;background:var(--surface2);border:1px solid var(--border)}
  .directorycard h3{margin:0;font-size:1.08rem;overflow-wrap:anywhere}
  .directorycard .dirdesc{color:var(--muted);overflow-wrap:anywhere}
  .directorycard .dirmeta{color:var(--muted);font-size:.88rem;overflow-wrap:anywhere}
  .directorycard .row{margin-top:auto;padding-top:8px}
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
  .switch{position:relative;width:56px;height:44px;min-height:44px;flex:none;border-radius:999px;border:1px solid var(--border-strong);
    background:var(--surface3);padding:0;min-height:44px;box-shadow:none;transition:background .15s}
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
  .perm-grid label{font-weight:500;display:flex;gap:8px;align-items:center;min-height:44px;color:var(--text)}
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
  label:has(>input[type=checkbox]),label:has(>input[type=radio]){min-height:44px}
  .checkrow{display:flex;gap:10px;align-items:center;min-height:48px;font-weight:600;color:var(--text2)}
  .checkrow input{width:24px;height:24px;flex:none}
  details.subform summary{min-height:48px;display:flex;align-items:center;font-size:1rem}
  /* Přihlášení */
  /* Login 1:1 dle návrhu Jiřího 1.1.2027 */
  body:has(.loginWrap){background:#fff}
  .loginWrap{max-width:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;min-height:100dvh}
  .loginLeft{position:relative;overflow:hidden;background:linear-gradient(160deg,#fff,#f6f7ff 60%,#fff);padding:64px 72px;border-right:1px solid #eef2f7}
  .loginLeft .shape{position:absolute;width:560px;height:560px;right:-280px;bottom:-320px;background:linear-gradient(135deg,#6366f155,#f9731688);transform:rotate(38deg);border-radius:70px}
  .loginLeft h1{font-size:clamp(42px,4.4vw,64px);line-height:1.02;letter-spacing:-.035em;margin:17vh 0 0;position:relative;z-index:2}
  .loginLeft .accent{font-size:36px;background:linear-gradient(90deg,#6366f1,#ec4899);-webkit-background-clip:text;color:transparent;position:relative;z-index:2}
  .loginLeft .desc{font-size:20px;line-height:1.5;color:#334155;max-width:520px;position:relative;z-index:2}
  .loginLeft .systems{position:absolute;left:72px;bottom:42px;color:#475569;line-height:1.7;z-index:2}
  .loginRight{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:48px 40px}
  .loginWrap .panel{width:min(440px,100%);border:1px solid #e5e7eb;border-radius:16px;padding:34px;box-shadow:0 18px 50px #0f172a12;background:#fff}
  .loginWrap button.primary{width:100%;height:48px;border:0;border-radius:8px;color:#fff;background:linear-gradient(90deg,#6366f1,#ec4899,#f97316)}
  .loginWrap .prov{width:100%;height:42px;border:1px solid #cbd5e1;background:#fff;border-radius:8px;margin-top:10px;cursor:pointer}
  .loginWrap .or{display:flex;align-items:center;gap:14px;color:#94a3b8;font-size:13px;margin:20px 0 6px}.loginWrap .or:before,.loginWrap .or:after{content:'';flex:1;border-top:1px solid #e5e7eb}

  /* Tablet bez rolování (Jiří 1.1.2027) */
  .loginWrap .provGrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
  .loginWrap .provGrid .prov{margin-top:0;height:40px;font-size:14px}
  @media(min-width:761px) and (max-height:980px){
    .loginWrap{height:100dvh;overflow:hidden}
    .loginLeft{padding:30px 44px}.loginLeft h1{margin-top:6vh;font-size:48px}
    .loginLeft .accent{font-size:28px}.loginLeft .desc{font-size:16px}
    .loginLeft .systems{left:44px;bottom:22px;font-size:13px;line-height:1.5}
    .loginRight{padding:14px 28px}.loginRight>header{display:none}
    .loginWrap .panel{padding:18px 24px 14px;width:min(470px,100%)}
    .loginWrap .panel h2{font-size:22px;margin:0 0 4px}
    .loginWrap .field{margin:8px 0}.loginWrap label{margin:0 0 4px;font-size:13px}
    .loginWrap input{min-height:40px;height:40px}
    .loginWrap button.primary{height:44px;min-height:44px;margin-top:10px}
    .loginWrap .or{margin:10px 0 2px}.loginWrap #msg{margin:2px 0;min-height:0}
    .loginWrap .panel p{margin:6px 0 0!important;font-size:13px;line-height:1.4}
    .loginWrap .pageid{display:none}
    .loginWrap .panel section{margin-top:10px!important;padding-top:8px!important}
    .loginWrap .panel h3{margin:0;font-size:15px}
    .loginWrap .themebtn{min-height:36px;padding:6px 12px}
  }

  /* Mobil bez rolování (Jiří 1.1.2027) */
  @media(max-width:820px){
    .loginWrap{height:100dvh;overflow:hidden;grid-template-rows:auto 1fr}
    .loginLeft{padding:14px 18px 4px}.loginLeft h1{margin-top:10px;font-size:27px}
    .loginLeft .accent{font-size:18px}.loginLeft .desc{display:none}.loginLeft .systems{display:none}
    .loginRight{padding:8px 14px 10px;justify-content:flex-start}.loginRight>header{display:none}
    .loginWrap .panel{padding:16px 18px 12px;width:100%}
    .loginWrap .panel h2{font-size:20px;margin:0}
    .loginWrap .field{margin:7px 0}.loginWrap label{margin:0 0 3px;font-size:13px}
    .loginWrap input{min-height:40px;height:40px}
    .loginWrap button.primary{height:44px;min-height:44px;margin-top:10px}
    .loginWrap .or{margin:9px 0 0}.loginWrap #msg{margin:2px 0;min-height:0}
    .loginWrap .panel p{margin:5px 0 0!important;font-size:12.5px;line-height:1.35}
    .loginWrap .pageid{display:none}
    .loginWrap .panel section{margin-top:8px!important;padding-top:7px!important}
    .loginWrap .panel h3{margin:0;font-size:14px}
    .loginWrap .themebtn{min-height:34px;padding:5px 11px}
  }
  @media(max-width:820px) and (max-height:700px){
    .loginLeft h1{font-size:23px}.loginLeft .accent{display:none}
    .loginWrap input{height:36px;min-height:36px}
    .loginWrap button.primary{height:40px;min-height:40px}
    .loginWrap .provGrid .prov{height:36px}
  }
  @media(max-width:820px){.loginWrap{grid-template-columns:1fr}.loginLeft{padding:28px 24px 10px}.loginLeft h1{margin-top:30px;font-size:40px}.loginLeft .systems{position:relative;left:0;bottom:0;margin-top:20px}.loginRight{padding:16px}}

  body:has(.loginWrap){background:linear-gradient(165deg,#eef6ff,#f4fbfa 55%,#e8f6f3)}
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
    .bottomnav{display:grid;grid-template-columns:repeat(6,1fr);position:fixed;left:0;right:0;bottom:0;z-index:50;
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
  .capgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:10px;margin:10px 0}
  .capcard{background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:12px 14px;overflow-wrap:anywhere}
  .capcard h4{margin:0 0 6px;font-size:.98rem;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .capcard p{margin:0;color:var(--muted)}
  .badge.available{background:var(--accent-soft);color:var(--accent2);border:1px solid var(--accent)}
  .badge.planned{background:var(--warn-soft);color:var(--warn);border:1px solid var(--warn)}
  .badge.unavailable{background:var(--surface3);color:var(--muted);border:1px solid var(--border-strong)}
  .badge.forbidden{background:var(--danger-soft);color:var(--danger);border:1px solid var(--danger)}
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
  /* Stránka Projekt: seskupené karty nastavení (1.20.39).
     Velký dotykový cíl min. 56px, krátký popis na kartě. */
  .pgroup{margin:20px 0}
  .pgroup>h3{margin:0 0 2px}
  .pgroupdesc{margin:0 0 10px}
  .pgroupgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}
  .pcard{min-height:56px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;
    text-align:left;padding:12px 14px;border:1px solid var(--border-strong);border-radius:12px;background:var(--surface);
    color:var(--text);text-decoration:none;box-shadow:var(--shadow);cursor:pointer;font:inherit;width:100%}
  .pcard b{font-size:1rem}
  .pcard span{font-size:.9rem;line-height:1.35}
  .pcard:hover{border-color:var(--accent);background:var(--accent-soft)}
  .pcard.greyed{opacity:.55;cursor:not-allowed}
  .pcard.greyed:hover{border-color:var(--border-strong);background:var(--surface)}
  details.help{border:1px solid var(--border);border-radius:12px;background:var(--surface2);padding:6px 14px;margin:12px 0}
  details.help summary{min-height:48px;display:flex;align-items:center;font-weight:700;color:var(--text2)}
  details.help .helpbody{padding:0 0 12px;color:var(--text2)}
  .scopechips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
  .scopechip{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:10px 14px;
    border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);cursor:pointer;font-weight:600}
  .scopechip input{width:22px;height:22px;flex:none;margin:0}
  .scopechip:has(input:checked){background:var(--accent-soft);border-color:var(--accent);color:var(--accent2)}
  .scopechip.sensitive:has(input:checked){background:var(--warn-soft);border-color:var(--warn);color:var(--warn)}
  /* Agentní tokeny (revize 1.20.19, Jiří 17. 12. 2026 21:07):
     vizuálně odlišené části vytvoření / seznam / onboarding,
     projekty zaškrtávátky, velká tlačítka, text min. 15px. */
  .agent-section{border:1px solid var(--border);border-left:6px solid var(--border-strong);
    border-radius:14px;padding:18px;margin:16px 0;background:var(--surface);font-size:15px}
  .agent-section.create{border-left-color:var(--accent);background:var(--accent-soft)}
  .agent-section.list{border-left-color:var(--text2)}
  .agent-section.onboarding{border-left-color:#7c3aed;background:var(--surface2)}
  .agent-section.policy{border-left-color:var(--warn)}
  .agent-section>h3{margin:0 0 8px;font-size:1.12rem;display:flex;flex-wrap:wrap;gap:10px;align-items:center}
  .agent-section .step{display:inline-grid;place-items:center;width:32px;height:32px;flex:none;
    border-radius:50%;background:var(--accent);color:var(--on-accent);font-size:15px;font-weight:800}
  .agent-section.list .step{background:var(--text2);color:var(--surface)}
  .agent-section.onboarding .step{background:#7c3aed;color:#fff}
  .agent-section.policy .step{background:var(--warn);color:#fff}
  .agent-section .section-lead{margin:0 0 12px;color:var(--text2)}
  .agent-section .subform{background:var(--surface)}
  .agent-section.onboarding .subform,.agent-section.policy .subform{background:var(--surface)}
  .agent-section label,.agent-section .muted,.agent-section p{font-size:15px}
  .agent-section button{min-height:52px;font-size:15px}
  .agent-section .scopechips{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:10px}
  .agent-section .scopechip{border-radius:12px;min-height:56px;padding:12px 14px;font-size:15px;align-items:flex-start}
  .agent-section .scopechip input{width:26px;height:26px;margin-top:2px}
  .agent-section .scopechip:has(input:disabled){opacity:.5;cursor:not-allowed}
  .scope-text{display:grid;gap:1px;min-width:0}
  .scope-text b{overflow-wrap:anywhere}
  .scope-text span{color:var(--muted);font-weight:500;font-size:15px}
  .scopechip.sensitive{border-color:var(--warn)}
  .checkactions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:10px 0}
  .checkactions button{flex:1 1 180px}
  .checkcount{font-weight:700;color:var(--text2);font-size:15px}
  .projectchecks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:10px;margin:10px 0}
  .projectcheck{display:flex;gap:12px;align-items:flex-start;min-height:60px;padding:12px 14px;
    border:1px solid var(--border-strong);border-radius:12px;background:var(--surface);cursor:pointer;font-size:15px}
  .projectcheck input{width:26px;height:26px;flex:none;margin-top:2px}
  .projectcheck:has(input:checked){background:var(--accent-soft);border-color:var(--accent)}
  .projectcheck:has(input:disabled){opacity:.5;cursor:not-allowed}
  .projectcheck .pname{font-weight:750;color:var(--text);overflow-wrap:anywhere}
  .projectcheck .pid,.projectcheck .pstatus{color:var(--muted);font-weight:500;font-size:15px;overflow-wrap:anywhere}
  .projectcheck.allprojects{border-color:var(--warn);background:var(--warn-soft);margin:10px 0}
  .projectcheck.allprojects:has(input:checked){border-color:var(--warn);background:var(--warn-soft);outline:2px solid var(--warn);outline-offset:-2px}
  .token-once{border:2px solid var(--warn);background:var(--warn-soft);border-radius:14px;
    padding:16px;margin:14px 0;font-size:15px}
  .token-once h4{margin:0 0 8px;font-size:1.05rem}
  .token-once input{width:100%;min-height:56px;font-size:15px;
    font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
  .token-once .row{margin-top:12px}
  .token-once .row>button{flex:1 1 180px;min-height:56px}
  .copy-status{min-height:1.5em;margin:10px 0 0;font-weight:700;font-size:15px}
  .agent-section .item-card{font-size:15px}
  .agent-section .item-card .meta-line{margin-top:4px;color:var(--text2);overflow-wrap:anywhere}
  .mailbox-msg{padding:0;overflow:hidden}
  .mailbox-msg>button{width:100%;text-align:left;background:transparent;border:none;color:var(--text);padding:16px 18px;min-height:56px;font:inherit;cursor:pointer}
  .mailbox-msg .mailbox-subject{font-weight:700;overflow-wrap:anywhere}
  .mailbox-msg .mailbox-meta{margin-top:4px;color:var(--muted);font-size:.92rem;overflow-wrap:anywhere}
  .mailbox-msg .mailbox-status{font-weight:800;color:var(--accent2)}
  .mailbox-chip{display:inline-block;padding:2px 10px;border-radius:999px;font-weight:800;font-size:.85rem;border:2px solid currentColor}
  .mailbox-chip.st-hotovo,.mailbox-chip.st-overeno,.mailbox-chip.st-uzavreno{color:#15803d}
  .mailbox-chip.st-bloker{color:#b91c1c}
  .mailbox-chip.st-pracuje,.mailbox-chip.st-prijato{color:#1d4ed8}
  .mailbox-chip.st-ceka,.mailbox-chip.st-zadano,.mailbox-chip.st-doruceno,.mailbox-chip.st-precteno{color:#b45309}
  .mailbox-chip.st-info,.mailbox-chip.st-zruseno{color:var(--muted)}
  .mailbox-chip.st-novy{color:#b45309}
  .mailbox-chip.st-prevzaty{color:#1d4ed8}
  .mailbox-boxes{display:flex;flex-wrap:wrap;gap:8px}
  .mailbox-boxes button{flex:1 1 42%;min-height:44px;padding:8px 10px}
  .mailbox-filters{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mailbox-filters .field{min-width:0}.mailbox-filters select{width:100%;min-width:0;box-sizing:border-box}.mailbox-automat{background:#eef4ff;color:#16233a;border-radius:16px;padding:14px;margin:12px 0}.mailbox-automat h5{margin:0 0 8px}.mailbox-automat ul{margin:6px 0;padding-left:20px}
  @media (max-width:480px){.mailbox-filters{grid-template-columns:1fr 1fr}}
  .mailbox-chip.st-bezi{color:#1d4ed8}
  .mailbox-timeline{border-top:1px dashed var(--border);padding:10px 0}
  .mailbox-timeline h5{margin:0 0 6px}
  .mailbox-timeline ol{margin:0;padding-left:20px}
  .mailbox-timeline li{margin:2px 0;overflow-wrap:anywhere}
  .mailbox-thread-msg{border-top:1px dashed var(--border);padding:10px 0}
  .mailbox-thread-msg:first-child{border-top:none}
  @media (max-width:480px){.mailbox-msg>button{padding:14px}.mailbox-body{padding:12px 14px}}
  .mailbox-body{border-top:1px solid var(--border);padding:14px 18px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--text)}
  .mailbox-body h5{margin:0 0 8px;font-size:.95rem}
  /* Schránka čtivá pro lidi (Klára 703 + Jiří 24. 12. 2026
     22:16): mobil 390 bez přetečení, ovládací prvky 44 px,
     technický detail jen rozbalitelný. */
  .mailbox-msg,.mailbox-msg *{box-sizing:border-box}
  .mailbox-msg{max-width:100%;overflow-x:hidden}
  .mailbox-body{white-space:normal;font-size:16px;line-height:1.55}
  .message-body{overflow-wrap:anywhere;word-break:break-word}
  .message-body p{margin:0 0 10px}
  .message-body h4{margin:14px 0 6px;font-size:16px}
  .message-body ul,.message-body ol{margin:0 0 10px;padding-left:22px}
  .message-body li{margin:0 0 4px}
  .message-body a{overflow-wrap:anywhere;word-break:break-all}
  .mailbox-timeline li{overflow-wrap:anywhere}
  .mailbox-msg button,.mailbox-msg a.btn,.mailbox-msg summary{min-height:44px;min-width:44px}
  .mailbox-msg summary{display:inline-flex;align-items:center;padding:10px 14px;cursor:pointer;font-weight:700}
  details.tech{margin-top:12px;font-size:13px;opacity:.85}
  details.tech code{overflow-wrap:anywhere;word-break:break-all}
  .mailbox-human{font-size:1rem}
  @media (max-width:430px){.mailbox-body{padding:12px 14px}}
  ${TEXT_FORMAT_CSS}
  ${AI_STATS_CSS}
  .mailbox-body .text-body{padding:0;margin:0}
  .attachment-card{display:flex;flex-wrap:wrap;gap:8px;align-items:center;
    background:#eef6ff;border:1px solid var(--border);border-radius:16px;
    padding:12px 14px;margin:8px 0;overflow-wrap:anywhere}
  .attachment-card b{flex:1 1 160px;min-width:0;overflow-wrap:anywhere}
  .attachment-card a,.attachment-card button{min-height:44px;
    display:inline-flex;align-items:center}
  .mailbox-who{display:block;margin-top:6px;color:var(--text);
    font-size:.95rem;overflow-wrap:anywhere}
  .mailbox-subject{overflow-wrap:anywhere}
  .sidfunction:nth-child(3){background:#fff7e8;grid-column:1/-1}
  .navitem.mailbox-nav{font-weight:800;color:var(--accent2);background:var(--accent-soft);border-radius:10px}
  .agent-section.person{border-left-color:var(--accent)}
  .agent-section.person .step{background:var(--accent);color:var(--on-accent)}
  #agentOverviewCards{margin:12px 0 4px}
  #agentOverviewCards .card span{color:var(--muted);font-weight:560;font-size:15px}
  #agentOverviewCards .card.attention{border-color:var(--warn);background:var(--warn-soft)}
  .vol-picker{margin:10px 0}
  .vol-picker input[type="search"]{width:100%;min-height:56px;font-size:16px}
  .vol-picker-results{display:grid;gap:10px;margin-top:10px}
  .vol-picker-card{text-align:left;width:100%;min-height:64px;padding:14px;border:1px solid var(--border-strong);
    border-radius:12px;background:var(--surface);color:var(--text);font-size:15px;line-height:1.45}
  .vol-picker-card b{display:block;font-size:16px;overflow-wrap:anywhere}
  .vol-picker-card .meta-line{display:block;color:var(--text2);overflow-wrap:anywhere}
  .vol-picker-card[aria-selected="true"]{border-color:var(--accent);background:var(--accent-soft);outline:2px solid var(--accent);outline-offset:-2px}
  .vol-picker-card:disabled{opacity:.65;cursor:not-allowed;background:var(--surface2)}
  .vol-picker-card .ineligible{color:var(--danger);font-weight:700}
  .vol-picker-selected{margin-top:10px}
  .vol-picker-selected .picked{border:1px solid var(--accent);background:var(--accent-soft);
    border-radius:12px;padding:14px;font-size:15px}
  .vol-picker-selected input[readonly]{width:100%;min-height:52px;font-size:16px;margin-top:8px;background:var(--surface)}
  .agent-summary{border:1px dashed var(--border-strong);border-radius:12px;padding:14px;margin:12px 0;
    font-size:15px;color:var(--text2);background:var(--surface)}
  .agent-summary:empty{display:none}
  .token-group{margin:16px 0}
  .token-group>h4{margin:0 0 8px;font-size:1.05rem;overflow-wrap:anywhere}
  .token-group .group-actions{margin:0 0 8px}
  .expiry-warn{color:var(--warn);font-weight:750}
  .person-steps{display:grid;gap:8px;margin:12px 0;padding:0;list-style:none}
  .person-steps li{border:1px solid var(--border);border-radius:12px;padding:12px 14px;font-size:15px;background:var(--surface)}
  .person-steps li.done{border-color:var(--accent);background:var(--accent-soft)}
  .copyblock{width:100%;min-height:56px;font-size:15px;margin:8px 0}
  textarea.copyblock{min-height:96px}
  .agent-section textarea{width:100%;font-size:16px}
  @media (max-width:900px){
    .agent-section{padding:16px 14px}
    .agent-section .scopechips,.projectchecks{grid-template-columns:1fr}
    .checkactions button{flex:1 1 42%}
    .token-once .row>button{flex:1 1 100%}
  }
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

  /* Rozvržení 1.20.21: pevné menu, záložky, přepínač projektu,
     command palette skupiny, spodní menu a menu sheet. */
  .navgroup{margin:0}
  .navitem{display:flex;align-items:center;gap:8px;width:100%}
  .navbadge{margin-left:auto;background:var(--warn);color:#fff;border-radius:999px;
    min-width:22px;height:22px;padding:0 6px;display:inline-flex;align-items:center;
    justify-content:center;font-size:.78rem;font-weight:750}
  .submenu{display:flex;flex-direction:column;gap:1px;margin:2px 0 8px 14px;
    border-left:1px solid rgba(255,255,255,.16);padding-left:8px}
  .catnav button.subitem{min-height:44px;padding:8px 10px;font-size:.92rem;font-weight:520}
  .catnav button.subitem[aria-current="page"]{background:rgba(52,211,153,.2);color:#a7f3d0;font-weight:700}
  .catnav button.greyed{opacity:.45}
  .catnav button.subitem.greyed::after{content:" — tento projekt nemá";font-size:.78rem;font-weight:500}
  .sectiontabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
  .sectiontabs button{flex:none;border-radius:999px;padding:10px 16px;min-height:44px;background:var(--surface)}
  .sectiontabs button[aria-current="page"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:700}
  .sectiontabs button.greyed{opacity:.55;background:var(--surface2)}
  .unavailablebox{background:var(--surface2);border:1px dashed var(--border-strong);
    border-radius:14px;padding:18px;margin-bottom:14px;color:var(--text2)}
  .switcherwrap{position:relative}
  .switcherpanel{position:absolute;left:0;top:calc(100% + 8px);z-index:65;
    width:min(420px,92vw);background:var(--surface);border:1px solid var(--border);
    border-radius:14px;box-shadow:var(--shadow-lg);padding:12px;color:var(--text)}
  .switcherpanel input{width:100%;margin-bottom:8px}
  .switcherlist{display:flex;flex-direction:column;gap:2px;max-height:52vh;overflow:auto}
  .switcherlist button{display:flex;align-items:center;gap:8px;text-align:left;
    border-color:transparent;box-shadow:none;min-height:48px;width:100%}
  .switcherlist button:hover{background:var(--surface2)}
  .switcherlist .where{margin-left:auto;color:var(--muted);font-size:.82rem}
  .switcherhead{font-size:.78rem;font-weight:750;text-transform:uppercase;
    letter-spacing:.05em;color:var(--muted);margin:8px 4px 4px}
  .palettegroup{font-size:.78rem;font-weight:750;text-transform:uppercase;
    letter-spacing:.05em;color:var(--muted);margin:12px 4px 4px;list-style:none}
  .viewchips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
  .viewchips button{border-radius:999px;padding:9px 15px;min-height:44px;background:var(--surface)}
  .viewchips button[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:700}
  .bulkbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--surface2);
    border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin:10px 0}
  .pagination{display:flex;gap:8px;align-items:center;margin:12px 0;flex-wrap:wrap}
  .pagination button{min-height:44px;min-width:44px}
  .projecttablewrap{overflow-x:auto}
  .projecttable{width:100%;border-collapse:collapse;background:var(--surface)}
  .projecttable th,.projecttable td{padding:10px 12px;text-align:left;
    border-bottom:1px solid var(--border);vertical-align:middle;white-space:normal}
  .bottomnav button{position:relative}
  .bottomnav .ico svg{width:24px;height:24px;display:block;margin:0 auto}
  .bottomnav .pill{display:flex;align-items:center;justify-content:center;
    width:52px;height:30px;border-radius:999px;margin:0 auto}
  .bottomnav button[aria-current="page"]{background:transparent}
  .bottomnav button[aria-current="page"] .pill{background:var(--accent-soft)}
  .bottomnav button[aria-current="page"] .blabel{font-weight:800;color:var(--accent2)}
  .bottomnav .bbadge{position:absolute;top:2px;right:calc(50% - 26px);
    background:var(--warn);color:#fff;border-radius:999px;min-width:20px;height:20px;
    padding:0 5px;font-size:.72rem;font-weight:800;display:flex;align-items:center;justify-content:center}
  .bottomnav button.center .pill{width:54px;height:54px;border-radius:50%;
    background:var(--accent);color:var(--on-accent);margin-top:-22px;
    box-shadow:0 8px 18px -6px rgba(4,120,87,.55);border:3px solid var(--surface)}
  .bottomnav button.center .ico svg{width:26px;height:26px}
  @media (max-width:760px){
    .sidebar.open .drawer{display:block;position:fixed;left:0;right:0;bottom:0;z-index:70;
      max-height:84dvh;overflow:auto;background:var(--surface);border-top:1px solid var(--border);
      border-radius:20px 20px 0 0;padding:16px 14px calc(18px + env(safe-area-inset-bottom));
      box-shadow:0 -18px 44px -12px rgba(0,0,0,.5)}
    .sidebar .catnav{display:flex;flex-direction:column;gap:2px}
    .sidebar .catnav button{text-align:left;min-height:48px}
    .sectiontabs{flex-wrap:wrap;overflow-x:visible;padding-bottom:4px}
    .sectiontabs button{white-space:normal;text-align:center}
    .bottomnav button{min-height:64px;min-width:44px}
    .projecttablewrap{overflow-x:auto}
  }

  .adminbar .projectbar{display:none}
  .sidebar .brand .sub{white-space:normal}
  .adminbar .admincontext{display:none}
  .breadcrumb{flex-wrap:wrap}
  .breadcrumb .here{white-space:normal;overflow:visible;text-overflow:clip}
  #projectSwitcherBtn{display:flex;align-items:center;gap:8px;min-height:48px}
  @media (max-width:760px){
    .adminbar .accountbar{flex-wrap:wrap}
    .switcherwrap{flex:1 1 100%;order:-2}
    #projectSwitcherBtn{width:100%;justify-content:space-between}
    .adminbar .accountwrap{flex:1 1 auto}
    .adminbar .iconbtn{flex:1 1 0;min-width:52px}
    .switcherpanel{width:calc(100vw - 48px)}
    .adminbar #refresh{display:none}
  }
  @media (min-width:761px){
  }

  /* Lista 1.20.22 (Jiri 18. 12. 2026 19:08): stihla admin lista
     jako WordPress/Joomla, zadny obri tmavy blok. Jeden radek:
     prepinac projektu, hledani, oznameni, ucet; Napoveda a
     Obnovit jako ikony. Drobecky a stav jako drobny text pod
     listou na svetlem pozadi. */
  .panel.adminbar{background:#1d2327;border:0;border-radius:8px;
    padding:4px 10px;margin-bottom:6px;min-height:44px}
  .adminbar .accountbar{flex-wrap:nowrap;gap:6px;align-items:center}
  .adminbar .accountbar>button,.adminbar .accountwrap>button,
  .adminbar #projectSwitcherBtn{min-height:44px;padding:4px 10px;
    border-radius:6px;font-size:.9rem;background:transparent;
    border-color:transparent;box-shadow:none;color:#f0f0f1}
  .adminbar .accountbar>button:hover,.adminbar .accountwrap>button:hover,
  .adminbar #projectSwitcherBtn:hover{background:#2c3338}
  .adminbar #projectSwitcherBtn{background:#2c3338;border-color:rgba(255,255,255,.25)}
  .adminbar .btnlabel{display:none}
  .adminbar #accountEmail{max-width:180px;overflow:hidden;
    text-overflow:ellipsis;white-space:nowrap}
  .adminbar .iconbtn{min-width:44px;min-height:44px;padding:4px 8px;position:relative}
  .adminbar .notifbadge{position:absolute;top:0;right:0;min-width:18px;height:18px;
    font-size:.7rem}
  .adminbar .breadcrumb{margin:6px 2px 0;color:var(--muted);font-size:.86rem;
    display:flex;gap:6px;align-items:center;flex-wrap:wrap;
    overflow:visible;white-space:normal;max-width:100%}
  .adminbar .breadcrumb .here{color:var(--text);font-weight:650;
    overflow-wrap:anywhere;min-width:0}
  .adminbar .breadcrumb span{overflow-wrap:anywhere}
  .adminbar #msg{margin:2px 2px 0;font-size:.86rem}
  .adminbar #msg.ok{color:var(--accent2)}
  .adminbar #msg.err{color:var(--danger)}
  .adminbar .offlinebar{margin:6px 0 0}
  /* Drobecky a zprava nejsou uvnitr tmaveho bloku: lista je
     jen horni radek, zbytek sekce je pruhledny. */
  .panel.adminbar{background:transparent;padding:0;border-radius:0}
  .adminbar .accountbar{background:#1d2327;border-radius:8px;padding:4px 10px}
  .projectpick{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));
    gap:12px;margin-top:14px}
  .projectpick button{text-align:left;padding:16px;border-radius:12px;
    background:var(--surface);min-height:76px}
  .projectpick b{display:block;font-size:1rem;margin-bottom:4px}
  .projectpick .muted{font-size:.86rem}
  @media (max-width:760px){
    .adminbar .accountbar{flex-wrap:nowrap}
    .switcherwrap{flex:1 1 auto;order:0}
    #projectSwitcherBtn{width:auto}
    .adminbar .accountwrap{flex:none}
    .adminbar .iconbtn{flex:none;min-width:44px;min-height:44px}
    .adminbar .accountbar>button,.adminbar .accountwrap>button,
    .adminbar #projectSwitcherBtn{min-height:44px}
    .adminbar #accountEmail{display:none}
    .adminbar .btnlabel{display:none}
  }

  /* Etapa 1 (20. 12. 2026): tri rezimy podle hranic GPT.
     Mobil do 599: spodni menu + sheet 1 sloupec. Tablet
     600-899: sbalitelny sidebar bez spodniho menu, seznam
     a detail vedle sebe. Maly desktop 900-1199 uzsi sidebar,
     desktop 1200+ plny. */
  @media (max-width:599px){
    .sidebar .catnav{display:flex;flex-direction:column}
    .cards{grid-template-columns:1fr 1fr}
    .projectgrid,.globalgrid{grid-template-columns:1fr}
  }
  @media (min-width:600px) and (max-width:899px){
    .shell{display:grid;grid-template-columns:220px minmax(0,1fr);gap:16px;
      padding:16px 16px 40px;align-items:start}
    .bottomnav{display:none}
    .sidebar{position:sticky;top:16px;max-height:calc(100vh - 32px);
      overflow:auto;border-radius:10px;padding:14px 8px}
    .sidebar .brand{padding:0 0 12px;margin-bottom:10px}
    .sidebar .brand h1{font-size:.95rem;white-space:normal}
    .sidebar .brand .sub{white-space:normal}
    .sidebar .drawer{display:block;padding-top:0}
    .sidebar.open .drawer{position:static;max-height:none;
      background:transparent;border:0;border-radius:0;padding:0;
      box-shadow:none}
    .sidebar .catnav{display:flex;flex-direction:column;gap:4px}
    .sidebar .catnav button{min-height:52px;padding:10px 12px;text-align:left;
      font-size:.98rem;line-height:1.3}
    .sidebar .subnav{display:flex;flex-direction:column;gap:2px}
    .sidebar .subnav button{min-height:44px;font-size:.68rem;padding:6px 2px}
    .sidebar .surfacenav{display:flex;flex-direction:column;gap:4px}
    .sidebar .surfacelink{min-height:48px}
    .menubtn{display:none}
    .sidebar.open{position:fixed;left:0;top:0;bottom:0;width:280px;z-index:70;
      max-height:none;border-radius:0;padding:18px 14px}
    .sidebar.open .brand{flex-direction:row}
    .sidebar.open .brand h1,.sidebar.open .brand .sub,
    .sidebar.open .navhead,.sidebar.open .navproject{display:block}
    .sidebar.open .catnav button,.sidebar.open .subnav button{font-size:.95rem;text-align:left;padding:10px 12px}
    .main{padding:0}
    .cards{grid-template-columns:repeat(3,1fr)}
    .projectgrid,.globalgrid{grid-template-columns:1fr 1fr}
    .formgrid{grid-template-columns:1fr 1fr}
    .kv{grid-template-columns:minmax(140px,1fr) 2fr}
    .health{grid-template-columns:1fr 1fr}
  }
  @media (min-width:900px) and (max-width:1199px){
    .shell{grid-template-columns:216px minmax(0,1fr);gap:18px;padding:18px 18px 48px}
    .bottomnav{display:none}
  }
  @media (min-width:1200px){ .bottomnav{display:none} }
  /* 1.20.24: nadpis pod fixni/sticky horni listou na mobilu
     (Jiri screenshot 20. 12. 2026 20:58): obsah ma odsazeni
     a kotvy scroll-margin vetsi nez vyska list + drobecku. */
  @media (max-width:599px){
    html{scroll-padding-top:calc(132px + env(safe-area-inset-top))}
    .main{padding-top:18px}
    .panel{scroll-margin-top:calc(132px + env(safe-area-inset-top))}
    #globalOverview>h3{scroll-margin-top:calc(132px + env(safe-area-inset-top))}
  }
  /* Redesign 1.20.34: světlé a klidné všude, jedno menu. */
  .sidebar{background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:18px}
  .sidebar h1{color:var(--text)}
  .catnav button,.surfacelink{color:var(--text);border-radius:12px}
  .catnav button:hover,.surfacelink:hover{background:var(--surface3);color:var(--text)}
  .adminbar{background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:16px}
  .adminbar label{color:var(--text)}
  .adminbar .muted{color:var(--muted)}
  .adminbar .accountbar>button,.adminbar .accountwrap>button{background:var(--surface2);border-color:var(--border);color:var(--text)}
  .admincontext{color:var(--text)}
  .panel.adminbar{background:var(--surface);border:1px solid var(--border);border-radius:16px}
  .adminbar .accountbar{background:transparent}
  .adminbar #projectSwitcherBtn,.adminbar #projectSwitcherBtn:hover{background:var(--accent-soft);border-color:var(--border);color:var(--text)}
  .navproject{padding:4px 10px 12px;color:var(--muted)}
  .tablewrap,table{display:block;max-width:100%;overflow-x:auto}
  .catnav .navitem[aria-current="page"]{background:transparent;color:var(--text)}
  .catnav .subitem[aria-current="page"]{background:var(--accent-soft);color:var(--accent2);font-weight:700}
  .surfacenav{display:none!important}
  .navproject b{color:var(--text)}
  .panel{border-radius:16px}
  @media (min-width:600px) and (max-width:899px){
    .shell{grid-template-columns:200px minmax(0,1fr)}
    .sidebar .brand{flex-direction:row}
    .sidebar .brand h1,.sidebar .brand .sub,.sidebar .navproject{display:block}
    .sidebar .catnav button{font-size:.95rem;text-align:left;padding:12px}
    .menubtn{display:none}
  }

  /* ===== Nový Control 29. 12. 2026 (Jiřího obrázky + návrh):
     pět vstupů, tmavý sidebar, horní lišta s drobečky,
     hledáním Ctrl+K, přepínačem Pro lidi/Pro AI a stavem
     brány, mobilní spodní navigace, stejné husté karty,
     záložky v jednom řádku s posunem, mobilní filtry na
     plnou šířku, kontrast AA. Tahle vrstva přebíjí staré
     vzhledy výše; funkce, panely ani oprávnění se nemění. */
  :root{--nc-sidebar:#111927;--nc-sidebar2:#151f2d;
    --nc-sidebar-text:#eef3fa;--nc-sidebar-muted:#bccddd;
    --nc-line:#27374e;--nc-active:#173453;--nc-focus:#7dbcec;
    --nc-amber:#e8b34b;--nc-amber-text:#1a1405}
  body{font-size:15px}
  .shell{display:grid;grid-template-columns:220px minmax(0,1fr);
    gap:0;max-width:none;margin:0;padding:0;align-items:start;
    min-height:100vh}
  .main{min-width:0;max-width:1180px;width:100%;margin:0 auto;
    padding:14px 20px 40px}
  /* Tmavý sidebar (tablet a počítač) */
  .sidebar{display:block;position:sticky;top:0;height:100vh;
    overflow:auto;background:var(--nc-sidebar);
    color:var(--nc-sidebar-text);border:0;border-right:1px solid var(--nc-line);
    border-radius:0;box-shadow:none;padding:16px 12px;max-height:none}
  .sidebar .brand{display:flex;align-items:center;gap:10px;
    padding:2px 8px 14px;border-bottom:1px solid var(--nc-line);
    margin-bottom:10px}
  .sidebar h1{font-size:.98rem;color:var(--nc-sidebar-text);
    white-space:normal;letter-spacing:.04em}
  .sidebar .brand .sub{color:var(--nc-sidebar-muted);white-space:normal}
  .sidebar .logo{background:var(--nc-active);color:#fff;
    border:1px solid var(--nc-focus);box-shadow:none;border-radius:8px}
  .navproject{color:var(--nc-sidebar-muted);margin:2px 8px 10px;
    font-size:.86rem;overflow-wrap:anywhere}
  .navproject b{color:var(--nc-sidebar-text)}
  .navprojectid{color:var(--nc-sidebar-muted);font-size:.78rem;
    margin:2px 0 0;overflow-wrap:anywhere}
  .catnav{display:flex;flex-direction:column;gap:3px}
  .catnav button.primarynav{display:flex;align-items:center;gap:10px;
    width:100%;min-height:44px;padding:9px 10px;border-radius:8px;
    border:1px solid transparent;background:transparent;
    color:var(--nc-sidebar-muted);font-weight:600;text-align:left;
    box-shadow:none}
  .catnav button.primarynav:hover{background:var(--nc-sidebar2);
    color:var(--nc-sidebar-text)}
  .catnav button.primarynav[aria-current="page"]{
    background:var(--nc-active);color:#fff;border-color:var(--nc-focus)}
  .catnav .navico{display:inline-flex;flex:none}
  .catnav .navlabel{flex:1;min-width:0}
  .navbadge{background:var(--nc-amber);color:var(--nc-amber-text);
    margin-left:auto}
  .morenav{margin-top:14px;border-top:1px solid var(--nc-line);
    padding-top:10px;display:flex;flex-direction:column;gap:3px}
  .morenav .navitem{display:flex;align-items:center;gap:8px;width:100%;
    min-height:44px;padding:8px 10px;border-radius:8px;
    border:1px solid transparent;background:transparent;
    color:var(--nc-sidebar-muted);font-weight:560;text-align:left;
    box-shadow:none;overflow-wrap:anywhere}
  .morenav .navitem:hover{background:var(--nc-sidebar2);
    color:var(--nc-sidebar-text)}
  .sidebar .themebtn{width:100%}
  .sidebar :focus-visible{outline-color:var(--nc-focus)}
  .surfacenav{display:none!important}
  .menubtn{display:none}
  /* Horní lišta: drobečky, hledání Ctrl+K, Pro lidi/Pro AI,
     stav brány, oznámení, profil */
  .topbar{position:sticky;top:0;z-index:40;display:flex;
    align-items:center;gap:10px;flex-wrap:wrap;
    background:var(--surface);border:1px solid var(--border);
    border-radius:8px;padding:8px 10px;margin:0 0 10px;
    box-shadow:var(--shadow)}
  .topbar .brand{display:none;font-weight:750;letter-spacing:.04em}
  .topbar .backbtn{min-height:44px;padding:8px 12px;border-radius:8px;
    background:var(--surface2);font-weight:700}
  .crumbs{display:flex;align-items:center;gap:4px;flex-wrap:wrap;
    overflow:visible;min-width:180px;flex:1 1 220px}
  @media(max-width:900px){.crumbs{flex:1 1 100%;min-width:0}}
  .crumbs::-webkit-scrollbar{display:none}
  .crumbs button{min-height:44px;padding:8px 8px;border:0;
    background:transparent;box-shadow:none;color:var(--accent2);
    font-weight:650;white-space:nowrap;border-radius:8px}
  .crumbs .here{font-weight:750;color:var(--text);white-space:normal}
  .crumbs .sep{color:var(--muted);flex:none}
  .topsearch{flex:1 1 180px;min-width:0;display:flex;align-items:center;
    gap:8px;min-height:44px;padding:8px 12px;border-radius:8px;
    background:var(--surface2);color:var(--muted);text-align:left}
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
    color:var(--muted);font-weight:700}
  .rezimbar button small{display:none}
  .rezimbar button[aria-pressed="true"]{background:var(--accent-soft);
    border-color:var(--accent);color:var(--accent2)}
  body[data-portal-mode="ai"] .rezimbar button[aria-pressed="true"]{
    background:#2c2145;border-color:#c9abf2;color:#e6dbfa}
  .gatechip{flex:none;display:inline-flex;align-items:center;gap:6px;
    min-height:44px;padding:7px 12px;border-radius:999px;
    border:1px solid var(--border-strong);background:var(--surface2);
    color:var(--text2);font-weight:700;font-size:.88rem}
  .gatechip.open{border-color:var(--accent);color:var(--accent2)}
  .gatechip.waiting{border-color:var(--warn);color:var(--warn)}
  .contextchip{border-color:var(--accent);color:var(--accent2);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .contextchip.project{background:var(--accent-soft)}
  .topbar .iconbtn{min-width:44px;min-height:44px;border-radius:8px;
    position:relative}
  .topbar .sidprofile{border-radius:8px;background:var(--surface2);
    flex:none;flex-wrap:nowrap;white-space:nowrap;color:var(--text)}
  .topbar{display:flex;flex-wrap:wrap;align-items:center}
  .crumbs{display:none}
  .topsearch{order:10;flex:1 1 100%;min-width:0;width:100%}
  .topbar .sidprofile{margin-left:auto;max-width:240px;overflow:hidden;flex-wrap:nowrap;white-space:nowrap;color:var(--text)}
  .topbar .sidprofile>span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .navloading{color:var(--nc-sidebar-muted);font-size:.86rem;padding:8px 10px;margin:0}
  .catnav button.primarynav[disabled]{opacity:.55;cursor:wait}
  #accountEmail{display:none!important}
  .adminbar #adminContext{display:none!important}
  .sectiontabs button[aria-current="page"]{background:transparent;
    border-color:transparent;box-shadow:inset 0 -3px 0 var(--accent);
    color:var(--text);font-weight:800}
  @media (max-width:1100px){
    .contextchip{display:none!important}
  }
  @media (max-width:599px){
    .contextchip{display:inline-flex!important}
    .topbar .backbtn{display:none!important}
    .contextchip{order:4;flex:1 1 100%;justify-content:center}
    .topsearch{order:5}
    .rezimbar{order:6}
    .gatechip:not(.contextchip){order:7;margin-left:auto}
    .topbar .iconbtn{display:none}
    .topbar .sidprofile{order:3}
    .topbar .sidprofile>span:last-child{display:none}
  }
  .newtitle{position:absolute;left:-9999px;width:1px;height:1px;
    overflow:hidden}
  /* Stavový pruh pod horní lištou: přepínač projektu a zprávy */
  .panel.adminbar{background:var(--surface);border:1px solid var(--border);
    border-radius:8px;padding:8px 10px;margin:0 0 10px;box-shadow:none}
  .adminbar .accountbar{display:flex;gap:8px;align-items:center;
    flex-wrap:wrap;background:transparent;padding:0}
  .adminbar #projectSwitcherBtn{min-height:44px;border-radius:8px;
    background:var(--surface2);border:1px solid var(--border-strong);
    color:var(--text);width:auto}
  .adminbar .switcherwrap{flex:1 1 220px;min-width:0}
  .adminbar #msg{margin:6px 2px 0}
  /* Záložky vstupu: jeden řádek s vodorovným posunem */
  .sectiontabs{display:flex;flex-wrap:nowrap;overflow-x:auto;
    gap:3px;margin:0 0 10px;padding:3px;scrollbar-width:none;
    background:var(--surface);border:1px solid var(--border);
    border-radius:8px;position:static}
  .sectiontabs::-webkit-scrollbar{display:none}
  body.home-mode .sectiontabs,body.project-mode .sectiontabs,
  body.global-mode .sectiontabs{display:flex!important}
  .sectiontabs[hidden]{display:none!important}
  .sectiontabs button{flex:0 0 auto;min-height:44px;padding:8px 12px;
    border-radius:6px;border:1px solid transparent;background:transparent;
    color:var(--muted);font-weight:650;white-space:nowrap;box-shadow:none}
  .sectiontabs button:hover{background:var(--surface2);color:var(--text)}
  .sectiontabs button[aria-current="page"]{background:var(--accent-soft);
    border-color:var(--accent);color:var(--accent2)}
  body[data-portal-mode="ai"] .sectiontabs button[aria-current="page"]{
    background:#2c2145;border-color:#c9abf2;color:#e6dbfa}
  .pagetoc{display:flex;flex-wrap:nowrap;overflow-x:auto;gap:6px;
    margin:0 0 10px;padding-bottom:2px;scrollbar-width:none}
  .pagetoc::-webkit-scrollbar{display:none}
  .pagetoc button{flex:0 0 auto;min-height:44px;border-radius:8px;
    padding:8px 12px;background:var(--surface);font-weight:650}
  /* Stejné husté karty všude, jedna stránka jedna funkce */
  .main .panel{border-radius:8px;padding:14px;margin-top:10px;
    box-shadow:none}
  .panel{border-radius:8px}
  .sidhome{background:var(--surface);border-radius:8px;padding:14px}
  .item-card,.vol-card,.card,.feature,.directorycard,.projectcard,
  .menu-card,.globalcard,.padmin-card,.sidfunction,.tasks li,
  .activity li,.msg,.subform,.codebox,.unavailablebox{
    border-radius:8px;box-shadow:none;background:var(--surface)}
  .item-card,.vol-card,.feature,.menu-card{padding:10px 12px;
    margin-bottom:8px}
  .item-card:nth-of-type(n),.vol-card:nth-of-type(n),
  .sidfunction:nth-child(n),.padmin-card:nth-child(n),
  .pagetoc button:nth-child(n),.sectiontabs button:nth-child(n){
    background:var(--surface)}
  .sectiontabs button[aria-current="page"]{background:var(--accent-soft)}
  .cards,.health,.projectgrid,.globalgrid,.directorygrid,
  .padmin-grid,.sidfunctions{gap:8px}
  .sidfunction{min-height:64px;padding:10px 12px}
  .sidfunction .sidicon{border-radius:8px;width:44px;height:44px}
  .sidicon{border-radius:8px}
  .sidglobal{border-radius:8px;background:var(--accent);
    color:var(--on-accent);min-height:48px}
  .padmin-head{background:var(--surface2);border-radius:8px;padding:12px}
  button{border-radius:8px}
  input,select,textarea{border-radius:8px}
  .chiprow .chip{border-radius:999px}
  /* Rozcestník Více */
  .moregrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));
    gap:8px;margin-top:10px}
  .morecard{display:flex;flex-direction:column;gap:4px;text-align:left;
    width:100%;min-height:76px;padding:10px 12px;border-radius:8px;
    background:var(--surface);color:var(--text)}
  .morecard b{font-size:1rem}
  .morecard .meta{color:var(--muted);font-size:.86rem;
    display:flex;flex-wrap:wrap;gap:4px 10px}
  .morecard.gap{border:1px dashed var(--warn)}
  .statechip{display:inline-flex;align-items:center;gap:5px;
    border:1px solid var(--border-strong);border-radius:999px;
    padding:1px 8px;font-size:.78rem;font-weight:700;color:var(--text2)}
  .statechip.ok{border-color:var(--accent);color:var(--accent2)}
  .statechip.gap{border:1px dashed var(--warn);color:var(--warn)}
  .statechip.gate{border-color:var(--warn);color:var(--warn)}
  /* Přepínače se stavem: Zapnuto/Vypnuto + citlivé = brána */
  .feature .state{min-width:76px}
  .gatenote{color:var(--warn);font-weight:700;font-size:.86rem;
    white-space:nowrap}
  .switch{width:56px;height:44px;min-height:44px}
  .switch::after{width:32px;height:32px;top:5px;left:5px}
  .switch[aria-checked="true"]::after{left:17px}
  /* Spodní navigace jen mobil; obsah má odsazení, nic se
     nepřekrývá (padding dole + safe-area). */
  .bottomnav{display:none}
  @media (max-width:899px){
    .shell{grid-template-columns:200px minmax(0,1fr)}
    .main{padding:12px 14px 32px}
  }
  @media (max-width:599px){
    .shell{display:block;padding:0}
    .sidebar{display:none}
    .sidebar.open{display:block;position:fixed;left:0;right:0;
      bottom:0;top:auto;z-index:80;height:auto;max-height:86dvh;
      overflow:auto;border-radius:12px 12px 0 0;
      padding:14px 12px calc(16px + env(safe-area-inset-bottom))}
    .sidebar .drawer{display:block;padding-top:0}
    .main{padding:10px 10px calc(92px + env(safe-area-inset-bottom))}
    .topbar{top:0;padding:8px;gap:8px}
    .topbar .brand{display:block;flex:1;min-width:0;
      overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .menubtn{display:inline-flex;align-items:center;justify-content:center;
      min-width:44px;min-height:44px;padding:8px;border-radius:8px;
      background:var(--surface2);color:var(--text);
      border:1px solid var(--border-strong);box-shadow:none}
    .crumbs{order:5;flex:1 1 100%}
    .topsearch{order:6;flex:1 1 100%}
    .topsearch kbd{display:none}
    .rezimbar{order:7}
    .contextchip{order:4;flex:1 1 auto;justify-content:center}
    .gatechip{order:8}
    .topbar .sidprofile small{display:none}
    .bottomnav{display:grid;grid-template-columns:repeat(5,1fr);
      position:fixed;left:0;right:0;bottom:0;z-index:70;
      background:var(--nc-sidebar);border-top:1px solid var(--nc-line);
      padding:4px 4px calc(4px + env(safe-area-inset-bottom))}
    .bottomnav button{position:relative;display:flex;
      flex-direction:column;align-items:center;gap:2px;
      min-height:56px;min-width:44px;padding:6px 2px;border:0;
      border-radius:8px;background:transparent;box-shadow:none;
      color:var(--nc-sidebar-muted);font-size:.72rem;font-weight:650}
    .bottomnav .pill{display:flex;align-items:center;justify-content:center;
      width:48px;height:28px;border-radius:999px}
    .bottomnav button[aria-current="page"]{color:#fff}
    .bottomnav button[aria-current="page"] .pill{background:var(--nc-active)}
    .bottomnav button[aria-current="page"] .blabel{color:#fff;
      font-weight:800}
    .bottomnav .bbadge{position:absolute;top:2px;right:calc(50% - 26px);
      background:var(--nc-amber);color:var(--nc-amber-text);
      border-radius:999px;min-width:20px;height:20px;padding:0 5px;
      font-size:.72rem;font-weight:800;display:flex;align-items:center;
      justify-content:center}
    .bottomnav :focus-visible{outline-color:var(--nc-focus)}
    /* Mobilní filtry na plnou šířku */
    .toolbar{flex-direction:column;align-items:stretch;gap:8px}
    .toolbar .field,.toolbar input,.toolbar select,
    .toolbar button{width:100%;min-width:0}
    .mailbox-filters{grid-template-columns:1fr}
    .formgrid,.prefrow{grid-template-columns:1fr}
    .bulkbar select,.bulkbar button{width:100%}
    .moregrid{grid-template-columns:1fr}
    .sidfunctions{grid-template-columns:1fr}
    .feature{flex-wrap:wrap}
    .adminbar .switcherwrap{flex:1 1 100%}
    .adminbar #projectSwitcherBtn{width:100%;justify-content:space-between}
    .formactions{position:static}
  }
  @media (min-width:600px){ .bottomnav{display:none!important} }
  /* Opravy administrace 1.22.88 (živé ověření 1.22.88):
     jedno zvýraznění navigace bez přechodného dvojitého,
     titulek stránky v horní liště vždy viditelný, lepivá
     jen horní lišta (admin lišta už nelepí a nezakrývá
     nadpis Práce), hledání tokenů a záložka bez oříznutí
     na úzkém displeji. */
  .catnav button.primarynav,.bottomnav button,
  .sectiontabs button,.morenav .navitem{transition:none}
  .sectiontabs button[aria-current="page"]{background:transparent;
    border-color:transparent;box-shadow:inset 0 -3px 0 var(--accent);
    color:var(--text);font-weight:800}
  body[data-portal-mode="ai"] .sectiontabs button[aria-current="page"]{
    background:transparent;border-color:transparent;
    box-shadow:inset 0 -3px 0 #c9abf2;color:var(--text)}
  .topbar .newtitle{position:static;left:auto;width:auto;height:auto;
    flex:1 1 120px;min-width:0;overflow:hidden;text-overflow:ellipsis;
    white-space:nowrap;font-weight:750;font-size:1.02rem;order:2}
  .topbar .backbtn{order:1}
  .panel.adminbar{position:static}
  html{scroll-padding-top:124px}
  .main .panel,.main h2,.main h3,.main h4,#agentMailboxPart{
    scroll-margin-top:124px}
  .toolbar .field{flex:1 1 220px;min-width:0}
  .toolbar input,.toolbar select{width:100%;min-width:0;max-width:100%}
  .toolbar input[type=search]{min-width:0}
  .sectiontabs{scroll-padding-inline:8px}
  .sectiontabs button{max-width:calc(100vw - 48px);
    overflow-wrap:anywhere}
  @media (min-width:600px) and (max-width:1100px){
    html{scroll-padding-top:176px}
    .main .panel,.main h2,.main h3,.main h4,#agentMailboxPart{
      scroll-margin-top:176px}
  }
  @media (max-width:599px){
    .topbar .brand{display:none}
    .topbar .newtitle{order:2}
    html{scroll-padding-top:220px}
    .main .panel,.main h2,.main h3,.main h4,#agentMailboxPart{
      scroll-margin-top:220px}
    .toolbar .field{flex:none;width:100%}
    .sectiontabs button{white-space:normal;text-align:center}
  }
${DESIGN_JIRI_CSS}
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
<div class="loginWrap"><section class="loginLeft"><div class="shape"></div><header><div class="logo" aria-hidden="true">S</div><div><b>Synthesis CMS</b><div class="muted">CONTENT MANAGEMENT SYSTEM</div></div></header><h1>Synthesis Control</h1><div class="accent">řízení všeho</div><p class="desc">Komplexní dohled a správa všech řídicích systémů na jednom místě.</p><footer class="systems"><b>Ostatní systémy:</b><br>SiD • Synthesis CMS • Cockpit • Mail • Status • Soubory • Chat</footer></section><section class="loginRight">
<header>
  <div class="logo" aria-hidden="true">S</div>
  <div>
    <h1>Synthesis Control</h1>
    <div class="muted">Administrace projektů Synthesis · verze ${CONTROL_VERSION}</div>
  </div>
</header>
<section class="panel" aria-label="Přihlášení">
  <h2 id="loginTitle">Přihlášení</h2><p class="muted" id="loginContext" hidden></p>
  <form id="loginForm" method="post" action="/v1/admin/login">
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
  <p id="msg" role="status"></p><div class="or">nebo</div><div class="provGrid"><button type="button" class="prov" data-provider="sid">S&nbsp; Přihlásit se přes SiD</button><button type="button" class="prov" data-provider="microsoft">Microsoft</button><button type="button" class="prov" data-provider="google">G&nbsp; Google</button><button type="button" class="prov" id="passkeyBtn">🔑 Přihlásit se passkey</button></div>
  <script>document.querySelectorAll('[data-provider]').forEach(function(b){b.onclick=function(){location.href='/prihlaseni/'+b.dataset.provider+'?next='+encodeURIComponent(location.pathname)}});
document.getElementById('passkeyBtn').onclick=async function(){var m=document.getElementById('msg');try{var r=await fetch('/v1/id/passkey/options',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:document.getElementById('email').value})});if(!r.ok)throw new Error('Passkey zatím není pro tento účet nastavená.');var o=await r.json();var b64u=function(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),function(c){return c.charCodeAt(0)})};var b64e=function(a){return btoa(String.fromCharCode.apply(null,new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};o.challenge=b64u(o.challenge);(o.allowCredentials||[]).forEach(function(c){c.id=b64u(c.id)});var cred=await navigator.credentials.get({publicKey:o});var v=await fetch('/v1/id/passkey/verify',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:cred.id,response:{clientDataJSON:b64e(cred.response.clientDataJSON),authenticatorData:b64e(cred.response.authenticatorData),signature:b64e(cred.response.signature)}})});if(!v.ok)throw new Error('Přihlášení passkey se nezdařilo.');location.reload();}catch(e){m.textContent=e.message}};</script><p style="margin:12px 0 0"><a href="#" id="forgotPassword">Zapomenuté heslo?</a></p>
  <p class="muted" id="forgotHelp" hidden>Pošleme ti odkaz na obnovu hesla Synthesis ID. Nové heslo pak platí pro SiD, Control i společný chat.</p>
  <p class="muted" style="margin:12px 0 0">Účet vzniká jen pozvánkou správce. Dobrovolník se může <a href="/dobrovolnik-registrace">registrovat tady</a>.</p>
<p style="margin:14px 0 0"><button type="button" class="themebtn" aria-pressed="false">Tmavý vzhled</button></p>
<p class="pageid">control/prihlaseni</p>
<section aria-label="Zabloudili jste" style="margin:18px 0 0;border-top:1px solid var(--border);padding-top:14px">
<h3>Zabloudili jste?</h3>
<p class="muted" id="zabloudiliText">Tady jste nejspíš omylem. Nehledáte některý z veřejných projektů Synthesis?</p>
<p><a href="https://tatovacesta.cz">Táta má právo</a> · <a href="https://zachranar.tatovacesta.cz">Bezpečně se Samem</a> · <a href="https://kalendar.tatovacesta.cz">Kalendář</a> · <a href="https://matematika.tatovacesta.cz">Matematika se Samem</a> · <a href="https://piktos.tatovacesta.cz">Piktos</a> · <a href="https://chat.tatovacesta.cz">SYNTHESIS | Chat</a></p>
</section>
<script>(function(){try{var r=document.referrer;if(!r)return;var u=new URL(r);var map={"tatovacesta.cz":["Táta má právo","https://tatovacesta.cz"],"zachranar.tatovacesta.cz":["Bezpečně se Samem","https://zachranar.tatovacesta.cz"],"kalendar.tatovacesta.cz":["Kalendář","https://kalendar.tatovacesta.cz"],"matematika.tatovacesta.cz":["Matematika se Samem","https://matematika.tatovacesta.cz"],"piktos.tatovacesta.cz":["Piktos","https://piktos.tatovacesta.cz"],"chat.tatovacesta.cz":["SYNTHESIS | Chat","https://chat.tatovacesta.cz"]};var m=map[u.hostname];var el=document.getElementById("zabloudiliText");if(m&&el){el.innerHTML="Přišli jste z projektu "+m[0]+". Tady jste nejspíš omylem, vrátit se můžete na <a href='"+m[1]+"'>"+m[0]+"</a>, nebo si vyberte jiný veřejný projekt:";}else if(el&&u.hostname&&u.hostname!=="control.tatovacesta.cz"){el.textContent="Přišli jste z "+u.hostname+". Tady jste nejspíš omylem. Nehledáte některý z veřejných projektů Synthesis?";}}catch(e){}})();</script>
<p style="margin:14px 0 0">Administrace dobrovolníka: <a href="/volunteer">Aplikace</a> · <a href="/web-admin">Web</a></p>
</section>
<section class="panel" id="invitePanel" aria-label="Přijetí pozvánky" hidden>
  <h2>Pozvánka do Synthesis Controlu</h2>
  <p id="inviteInfo" role="status" style="font-weight:600">Ověřuji pozvánku…</p>
  <p class="muted">Heslo si nastavujete sami, nikdo jiný ho nezná. Po přijetí se přihlásíte e-mailem a tímto heslem. Pozvánka je jednorázová.</p>
  <form id="inviteForm" method="post" action="/v1/admin/invites/accept">
    <div class="field">
      <label for="invitePersonName">Skutečné jméno a příjmení</label>
      <input id="invitePersonName" type="text" autocomplete="name" maxlength="80" required>
      <span class="muted">Neveřejné jméno z registrace; vidí ho jen správce, používá se u vašeho Muse konektoru.</span>
    </div>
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
</section></section>
</div>
<script>
"use strict";
// Přihlašovací formulář se servíruje na /admin, /fronta/,
// /chat, /pamet/, /profily/ i /trezor/ (1.21.1, nález
// 26. 12. 2026: přihlášení z /chat viselo na „Přihlašuji…“).
// base proto musí odebrat každou z těchto cest, jinak by se
// přihlášení z /chat posílalo na /chatv1/admin/login (404)
// a návrat na /chatadmin. Po přihlášení se vracíme na
// stránku, ze které člověk přišel.
// 1.22.96: novy/registr/registr-ui v seznamu chyběly, login
// z /novy/ posílal POST /novy/v1/admin/login (404) a hluboký
// odkaz /registr-ui/globalni/CTRL-UI-XXXX/ stejně. Base je
// proto vše před známým segmentem aplikace, návrat je celá
// původní cesta včetně hlubokého odkazu a hashe.
var strankaMatch = /\\/(admin|fronta|chat|pamet|profily|trezor|pravidla|lojza|cockpit|publisher|rbac|novy|registr-ui|registr)(\\/.*)?$/.exec(location.pathname);
var stranka = strankaMatch ? strankaMatch[1] : "admin";
var base = strankaMatch ? location.pathname.slice(0, strankaMatch.index + 1) : "/";
var navratCesta = location.pathname;
if (stranka !== "admin" && navratCesta === base + stranka) navratCesta += "/";
var navrat = navratCesta + (location.hash && location.hash.indexOf("#pozvanka=") !== 0 ? location.hash : "");
// Žádné přihlášení nesmí viset donekonečna: po 20 s se
// požadavek zruší a formulář se znovu povolí s hláškou.
// (1.22.96: špatné heslo 401 trvalo až 11 s, timeout 10 s
// ho rušil dřív, než server odpověděl.)
function fetchSTimeoutem(url, opts) {
  var ctrl = ("AbortController" in window) ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
  var o = {}; for (var k in opts) o[k] = opts[k];
  if (ctrl) o.signal = ctrl.signal;
  return fetch(url, o).then(function (r) {
    if (timer) clearTimeout(timer); return r;
  }, function (e) {
    if (timer) clearTimeout(timer); throw e;
  });
}
function jeTimeout(e) { return e && (e.name === "AbortError" || e.name === "TimeoutError"); }
// Opakování přihlášení při přerušeném spojení (1.22.96,
// nález Jiřího 29. 12. 2026: ERR_CONNECTION_ABORTED a
// visící „Přihlašuji…“ při nasazení/restartu). Síťová
// chyba, timeout i 502/503/504 se automaticky zopakují
// až 2x s krátkou pauzou a českou průběžnou hláškou;
// 401/429 se neopakují. Po vyčerpání pokusů chyba
// propadne volajícímu, který znovu povolí tlačítko.
function prihlaseniSOpakovanim(url, opts, msgEl) {
  var pokus = 0;
  function jeden() {
    pokus++;
    return fetchSTimeoutem(url, opts).then(function (r) {
      if (r.status === 502 || r.status === 503 ||
          r.status === 504) {
        var e = new Error("spojeni_preruseno");
        e.sitovaChyba = true; throw e;
      }
      return r;
    }).catch(function (e) {
      if (pokus >= 3) throw e;
      if (msgEl) {
        msgEl.className = "";
        msgEl.textContent = "Spojení se přerušilo, " +
          "zkouším znovu… (pokus " + (pokus + 1) + " ze 3)";
      }
      return new Promise(function (res) {
        setTimeout(res, pokus * 800);
      }).then(jeden);
    });
  }
  return jeden();
}

try {
  var nextParam = new URLSearchParams(location.search).get("next");
  if (nextParam && /^\\/(?!\\/)[A-Za-z0-9_\\-\\/]*$/.test(nextParam)) {
    navrat = nextParam;
  }
} catch (e) {}
var msg = document.getElementById("msg");
var strankyCtx = {
  fronta: ["Fronta úkolů", "Přihlas se a fronta se otevře rovnou tady."],
  chat: ["Společný chat", "Přihlas se a společný chat se otevře rovnou tady."],
  pamet: ["Sdílená paměť", "Přihlas se a sdílená paměť se otevře rovnou tady."],
  profily: ["Profily", "Přihlas se a profily se otevřou rovnou tady."],
  trezor: ["Trezor", "Přihlas se a trezor se otevře rovnou tady."],
  pravidla: ["Pravidla práce", "Přihlas se a pravidla se otevřou rovnou tady."],
  lojza: ["Lojza", "Přihlas se a Lojza se otevře rovnou tady."],
  cockpit: ["Cockpit", "Přihlas se a Cockpit se otevře rovnou tady."],
  publisher: ["Publisher", "Přihlas se a Publisher se otevře rovnou tady."],
  rbac: ["Oprávnění", "Přihlas se a oprávnění se otevřou rovnou tady."],
  novy: ["Nový Control", "Přihlas se a nový Control se otevře rovnou tady."],
  registr: ["Registr funkcí a endpointů", "Přihlas se a registr se otevře rovnou tady."],
  "registr-ui": ["Registr CTRL-UI", "Přihlas se a registr CTRL-UI se otevře rovnou tady."]
};
if (strankyCtx[stranka]) {
  document.title = strankyCtx[stranka][0] + " — přihlášení";
  document.getElementById("loginTitle").textContent = strankyCtx[stranka][0];
  var loginCtx = document.getElementById("loginContext");
  loginCtx.hidden = false;
  loginCtx.textContent = strankyCtx[stranka][1];
}
document.getElementById("forgotPassword").addEventListener("click", function (ev) {
  ev.preventDefault();
  var help = document.getElementById("forgotHelp");
  help.hidden = false;
  var email = document.getElementById("email").value.trim();
  if (!email) { help.textContent = "Nejdřív vyplň e-mail a pak klikni na Zapomenuté heslo."; return; }
  help.textContent = "Posílám odkaz na obnovu hesla…";
  fetchSTimeoutem(base + "v1/id/password-reset/request", {
    method: "POST", headers: { "content-type": "application/json" },
    credentials: "same-origin", cache: "no-store",
    body: JSON.stringify({ email: email })
  }).then(function () {
    help.textContent = "Pokud účet existuje, poslali jsme odkaz na obnovu hesla Synthesis ID na tvůj e-mail. Nové heslo pak platí pro SiD, Control i společný chat.";
  }).catch(function () {
    help.textContent = "Odkaz se nepodařilo odeslat. Zkontroluj připojení a zkus to znovu.";
  });
});
document.getElementById("loginForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var btn = document.getElementById("loginBtn");
  btn.disabled = true;
  msg.textContent = "Přihlašuji…"; msg.className = "";
  prihlaseniSOpakovanim(base + "v1/admin/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify({
      email: document.getElementById("email").value,
      password: document.getElementById("password").value
    })
  }, msg).then(function (r) {
    return r.json().catch(function () { return { ok: false }; }).then(function (data) {
      if (r.ok && data.ok) {
        document.getElementById("password").value = "";
        location.assign(navrat);
        return;
      }
      btn.disabled = false;
      msg.className = "err";
      msg.textContent = r.status === 429
        ? "Příliš mnoho pokusů o přihlášení. Zkuste to prosím později."
        : r.status === 401
          ? "Přihlášení se nezdařilo. Zkontrolujte e-mail a heslo."
          : "Přihlášení se nezdařilo kvůli chybě serveru (" + r.status +
            "), není to heslem. Zkuste to prosím znovu.";
    });
  }).catch(function (e) {
    btn.disabled = false;
    msg.className = "err";
    msg.textContent = jeTimeout(e)
      ? "Přihlášení trvá příliš dlouho a bylo zrušeno. Zkuste to prosím znovu."
      : "Přihlášení se nezdařilo. Zkontrolujte připojení a zkuste to znovu.";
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
    return fetchSTimeoutem(base + path, {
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
      personName: document.getElementById("invitePersonName").value.trim(),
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
      <h1>SYNTHESIS | Control</h1>
      <div class="sub">jeden domov každé funkce · Administrace · ${CONTROL_VERSION}</div>
    </div>
    <button type="button" class="menubtn" id="menuBtn" aria-expanded="false" aria-controls="drawer" aria-label="Otevřít menu sekcí">☰</button>
  </div>
  <div class="drawer" id="drawer">
  <!-- Dvoustupňová navigace: hlavní stránka (výběr projektu +
       globální nastavení) a samostatné ovládání projektu. -->
  <nav class="catnav" aria-label="Hlavní menu" aria-busy="true">
${MENU_HTML}
    <p class="navloading" id="navLoading" role="status">Načítám menu a oprávnění…</p>
  </nav>
  <nav class="catnav morenav" aria-label="Účet a nástroje">
    <button type="button" id="mailboxNavBtn" class="navitem mailbox-nav" data-perm="unrestricted" hidden>Schránka kolegů</button>
    <button type="button" id="helpBtn" class="navitem" aria-label="Otevřít nápovědu">Nápověda</button>
    <button type="button" id="refresh" class="navitem">Obnovit stav</button>
    <button type="button" class="navitem themebtn" aria-pressed="false">Tmavý vzhled</button>
    <span class="navitem" id="accountEmail" aria-label="Přihlášený účet">…</span>
    <button type="button" id="logout" class="navitem">Odhlásit se</button>
  </nav>
  </div>
</aside>
<main class="main" id="obsah" tabindex="-1">
<header class="topbar" id="newTopbar" aria-label="Horní lišta Controlu">
  <button type="button" class="menubtn" id="topMenuBtn" aria-expanded="false" aria-controls="drawer" aria-label="Otevřít menu">☰</button>
  <span class="brand">SYNTHESIS | Control</span>
  <button type="button" class="backbtn" id="newBackBtn" aria-label="Zpět na vstup">←</button>
  <nav class="crumbs" id="topCrumbs" aria-label="Drobečková navigace"></nav>
  <span class="newtitle" id="newTitle">Přehled</span>
  <button type="button" class="topsearch" id="searchToggle" aria-label="Hledat v Controlu" title="Hledat v Controlu (Ctrl+K)" aria-expanded="false" aria-controls="commandPalette">
    <span aria-hidden="true">⌕</span>
    <span class="grow">Hledat...</span>
    <kbd>Ctrl+K</kbd>
  </button>
  <div class="rezimbar" role="group" aria-label="Režim portálu: pro lidi, nebo pro AI">
    <button type="button" data-portal-mode="lide" aria-pressed="true">PRO LIDI<small>projekty, obsah, podpora, lidé</small></button>
    <button type="button" data-portal-mode="ai" aria-pressed="false">PRO AI<small>agenti, schránka, klíče, brány, provoz</small></button>
  </div>
  <span class="gatechip contextchip" id="contextChip" role="status">Globální prostředí</span>
  <span class="gatechip" id="gateChip" role="status" hidden>Aktivní brána: ověřuju…</span>
  <button type="button" class="iconbtn" id="notificationsBtn" aria-label="Otevřít centrum oznámení na Přehledu" title="Vyžaduje pozornost"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/></svg><span class="notifbadge" id="notificationsCount" hidden>0</span></button>
  <button type="button" class="sidprofile profile-loading" id="newProfileBtn" aria-label="Můj profil" aria-busy="true" hidden>
    <span class="sidavatar skeleton" id="newAvatar" aria-hidden="true"></span>
    <span><span id="newProfileName"></span><small id="newProfileRole"></small></span>
  </button>
</header>
<section class="panel adminbar" aria-label="Horní admin lišta: účet, projekt a hledání">
  <div class="row accountbar">
    <span class="admincontext" id="adminContext">Globální prostředí</span>
    <span class="pill" id="envProdChip" title="Prostředí Controlu">PROD · ${CONTROL_VERSION}</span>
    <span class="pill" id="agentApiChip" title="Stav agentního API">Agentní API: ověřuju…</span>
    <div class="switcherwrap">
      <button type="button" id="projectSwitcherBtn" aria-haspopup="true" aria-expanded="false" aria-controls="projectSwitcherPanel" aria-label="Přepnout projekt"><span class="btnlabel">Projekt</span><b id="projectSwitcherName">Všechny projekty</b><span aria-hidden="true">▾</span></button>
      <div class="switcherpanel" id="projectSwitcherPanel" hidden>
        <label for="projectSwitcherSearch">Hledat projekt</label>
        <input id="projectSwitcherSearch" type="search" autocomplete="off" placeholder="Název projektu (i bez diakritiky)…">
        <div class="switcherlist" id="projectSwitcherList"></div>
        <p class="muted" style="margin:8px 4px 0;font-size:.86rem">Přepnutí zachová sekci, ve které právě jste.</p>
      </div>
    </div>
  </div>
  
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

<nav class="sectiontabs" id="sectionTabs" aria-label="Záložky sekce" hidden></nav>
<nav class="pagetoc" id="pageToc" aria-label="Rozcestník stránky" hidden></nav>
<section class="panel" id="plannedBox" data-section="pripravujeme" data-ready="1" hidden>
  <h2 id="plannedTitle">Připravujeme</h2>
  <p><strong>Připravujeme.</strong> Tahle část ještě není hotová, nic tu zatím nejde nastavit.</p>
  <p class="muted" id="plannedText"></p>
  <p class="muted">Patří sem jako záložka téhle sekce, žádné další menu kvůli ní nevznikne.</p>
</section>
<section class="unavailablebox" id="unavailableBox" hidden>
  <h2 id="unavailableTitle">Tuhle část projekt nemá</h2>
  <p id="unavailableText"></p>
  <div class="projectpick" id="unavailableProjects"></div>
  <div class="row"><button type="button" id="unavailableGo">Otevřít vybraný projekt</button></div>
</section>
<section class="panel sidhome" id="sidHome" data-section="uvod-sid" data-ready="1" hidden aria-label="Úvodní stránka: projekty">
  <div class="sidtop">
    <button type="button" class="sidprofile profile-loading" id="sidProfileBtn" aria-label="Můj profil" aria-busy="true" hidden>
      <span class="sidavatar skeleton" id="sidAvatar" aria-hidden="true"></span>
      <span><span id="sidProfileName"></span><small id="sidProfileRole"></small></span>
    </button>
  </div>
  <button type="button" id="sidSamBack" hidden>← Projekty</button>
  <h2 style="margin:10px 2px 2px" id="sidHomeTitle">Projekty</h2>
  <p class="muted" style="margin:0 2px" id="sidHomeSub">Synthesis Control · vyber projekt</p>
  <div class="sidgrid" id="sidGrid"></div>
  <div class="sidfunctions" id="sidFunctions" aria-label="Samostatné funkce">
    <button type="button" class="sidfunction" id="sidMailboxCard" aria-label="Otevřít schránku kolegů">
      <span class="sidicon" style="background:linear-gradient(135deg,#064bb5,#00a6c8)" aria-hidden="true">✉</span>
      <span><b>Schránka kolegů</b><small>úkoly a zprávy týmu</small>
      <span class="sidcount" id="sidMailboxCount">načítám…</span></span>
    </button>
    <button type="button" class="sidfunction" id="sidWikiCard" aria-label="Otevřít Wiki, sdílenou paměť">
      <span class="sidicon" style="background:linear-gradient(135deg,#0b7a55,#00b8a9)" aria-hidden="true">W</span>
      <span><b>Wiki — sdílená paměť</b><small>společná paměť týmu</small>
      <span class="sidcount" id="sidWikiCount">načítám…</span></span>
    </button>
    <button type="button" class="sidfunction" id="sidSofieAiCard" aria-label="Otevřít Sofii a umělou inteligenci">
      <span class="sidicon" style="background:linear-gradient(135deg,#4c1d95,#2563eb)" aria-hidden="true">🤖</span>
      <span><b>Sofie a umělá inteligence</b><small>globální správa AI Synthesis</small>
      <span class="sidcount" id="sidSofieAiCount">7 oblastí</span></span>
    </button>
    <button type="button" class="sidfunction" id="sidAiStatsCard" aria-label="Otevřít statistiky úspěšnosti AI">
      <span class="sidicon" style="background:linear-gradient(135deg,#b45309,#f59e0b)" aria-hidden="true">★</span>
      <span><b>Statistiky úspěšnosti AI</b><small>živá tabulka týmu ze schránky</small>
      <span class="sidcount" id="sidAiStatsCount">načítám…</span></span>
    </button>
    <button type="button" class="sidfunction" id="sidLojzaCard" aria-label="Otevřít Lojzu, autonomního dispečera">
      <span class="sidicon" style="background:linear-gradient(135deg,#0f766e,#22c55e)" aria-hidden="true">L</span>
      <span><b>Lojza — autonomní dispečer</b><small>sám řadí, přiřazuje a hlídá Wiki</small>
      <span class="sidcount" id="sidLojzaCount">načítám…</span></span>
    </button>
    <button type="button" class="sidfunction" id="sidTrezorCard" aria-label="Otevřít trezor" onclick="location.href='/trezor/'">
      <span class="sidicon" style="background:linear-gradient(135deg,#7c2d12,#dc2626)" aria-hidden="true">🔐</span>
      <span><b>Trezor</b><small>naše Synthesis i třetí strany, AI zvlášť</small>
      <span class="sidcount">/trezor/</span></span>
    </button>
    <button type="button" class="sidfunction" id="sidEngineeringCard" aria-label="Otevřít checklist Engineering systému">
      <span class="sidicon" style="background:linear-gradient(135deg,#6d28d9,#2563eb)" aria-hidden="true">✓</span>
      <span><b>Engineering a strojové učení — checklist</b><small>standard napříč projekty, učící se pořadí</small>
      <span class="sidcount" id="sidEngineeringCount">načítám…</span></span>
    </button>
  </div>
  <button type="button" class="sidglobal" id="sidGlobalBtn" aria-label="Více — rozcestník modulů">
    <span aria-hidden="true">⚙</span> Více — všechny moduly
    <span class="sidbadge" id="sidGlobalBadge" hidden></span>
  </button>
  <p class="muted" style="text-align:center;margin:12px 0 0">Control · ${CONTROL_VERSION}</p>
</section>
<section class="panel" id="sidGlobal" data-section="globalni-nastaveni" data-ready="1" hidden aria-label="Více — rozcestník modulů">
  <button type="button" id="sidGlobalBack">← Přehled</button>
  <h2>Více</h2>
  <p class="muted">Rozcestník modulů a domovů. Funkce žije vždy jen ve svém domově, tady je stav a odkaz. Žlutá čárkovaná karta je mezera se stavem a ticketem. Citlivé moduly ukazuje UI jen jako bránu; tajemství, mazání a peníze blokuje backend.</p>
  <div id="sidGlobalGroups"></div>
</section>
<section class="panel" id="aiStatsBox" data-section="statistiky-ai" data-ready="1" hidden aria-label="Statistiky úspěšnosti AI">
  <button type="button" id="aiStatsBack">← Projekty</button>
  <div id="aiStatsMount"><p class="muted">Načítám živou tabulku ze schránky…</p></div>
</section>
<section class="panel" id="engineeringBox" data-section="engineering" data-ready="1" hidden aria-label="Engineering a strojové učení — checklist">
  <button type="button" id="engineeringBack">← Projekty</button>
  <h2>Engineering a strojové učení — checklist</h2>
  <p class="muted">Jednotný standard napříč projekty. Stavy, kdo pracuje, důkaz, co zbývá a blokér ze živé schránky, fronty, Wiki a statistik. Pořadí navrhuje učící se systém; Jiřího priority a brány Sofie nikdy nepřepíše.</p>
  <div id="engineeringMount"><p class="muted">Načítám checklist ze živých dat…</p></div>
</section>
<section class="panel" id="lojzaBox" data-section="lojza" data-ready="1" hidden aria-label="Lojza, autonomní dispečer">
  <button type="button" id="lojzaBack">← Projekty</button>
  <h2>Lojza — autonomní dispečer</h2>
  <p class="muted">Sofie i ostatní jen zapíšou úkol, Lojza sám seřadí, přiřadí, pošle ZADÁNÍ, hlídá převzetí a Wiki. Brány nikdy sám, označuje ČEKÁ a posílá Sofii.</p>
  <p><a href="/cockpit">Cockpit — všechny funkce serveru</a> <span class="muted">— přehled, metriky, logy, úložiště, sítě, účty, služby, kontejnery, terminál, aktualizace, diagnostika; akce jen brána Sofie.</span></p>
  <p><a href="/lojza">Detailní nastavení Lojzy</a> <span class="muted">— sekce zvlášť: přehled a heartbeat, učení a zdroje, přiřazování a role, limity a pojistky, joby a fronta, audit a historie.</span></p>
  <div id="lojzaMount"><p class="muted">Načítám Lojzu…</p></div>
</section>
<section class="panel" id="globalOverview" data-section="prehled-global" data-ready="1" hidden>
  <h2>Přehled</h2>
  <p class="muted">Co na tebe čeká a co chceš udělat dál.</p>
  <h3 id="homeAttentionTitle">Čeká na tebe</h3>
  
  <p class="muted">Jen počty a názvy, žádná nová osobní data.</p>
  <p id="homeAttentionState" role="status" style="font-weight:600">Načítám čekající položky…</p>
  <ul class="tasks" id="homeAttention"></ul>
  <details id="acknowledgedAttention" hidden>
    <summary>Citlivé funkce zapnuté adminem / potvrzené</summary>
    <p class="muted">Potvrzené funkce nesvítí jako upozornění. Po jakékoli změně přepínače se upozornění vrátí. Potvrzení je zapsané v auditu.</p>
    <ul class="tasks" id="acknowledgedAttentionList"></ul>
  </details>
  <h3>Nedávné projekty</h3>
  <div class="row" id="recentProjectsRow"></div>
  <h3>Stav služeb</h3>
  <p class="muted" id="globalServiceState">Stav služeb najdeš v sekci Provoz.</p>
  <div class="row"><button type="button" data-goto-global="provoz">Otevřít stav služeb</button></div>
  
  <h3 id="notificationsTitle">Oznámení</h3>
  
  <ul class="tasks" id="notificationList"></ul>
  <h3>Nedávná aktivita</h3>
  
  <ul class="activity" id="recentActivity"></ul>
</section>
<section class="panel" id="projectsHome" data-section="projekty" data-ready="1" hidden>
  <div class="row" style="justify-content:space-between;align-items:center">
    <h2 style="margin:0">Projekty</h2>
    <button type="button" class="primary" id="newProjectToggle" aria-expanded="false">+ Registrovat projekt</button>
  </div>
  <p id="projectsState" role="status" style="font-weight:600">Načítám projekty…</p>
  <div class="toolbar" aria-label="Hledání a filtr projektů">
    <div class="field"><label for="projectSearch">Hledat projekt</label>
    <input id="projectSearch" type="search" placeholder="Hledat projekt..."></div>
    <div class="field"><label for="projectStatusFilter">Stav projektu</label>
    <select id="projectStatusFilter" class="sr-only" aria-hidden="true" tabindex="-1"><option value="">Všechny stavy</option><option value="active">Aktivní</option><option value="prepared">Připravené — neaktivní</option><option value="archived">Archivované</option><option value="favorite">Oblíbené</option><option value="recent">Nedávno otevřené</option><option value="attention">Vyžaduje pozornost</option></select>
    <div class="chiprow" id="projectStatusChips" role="group" aria-label="Filtr stavu projektů">
      <button type="button" class="chip" data-status-chip="" aria-pressed="true">Všechny</button>
      <button type="button" class="chip" data-status-chip="favorite" aria-pressed="false">★ Oblíbené</button>
      <button type="button" class="chip" data-status-chip="recent" aria-pressed="false">Nedávné</button>
      <button type="button" class="chip" data-status-chip="active" aria-pressed="false">Aktivní</button>
      <button type="button" class="chip" data-status-chip="prepared" aria-pressed="false">Připravené</button>
      <button type="button" class="chip" data-status-chip="archived" aria-pressed="false">Archivované</button>
      <button type="button" class="chip" data-status-chip="attention" aria-pressed="false">Vyžaduje pozornost</button>
    </div></div>
  </div>
  <div class="projectgrid" id="projectCards"></div>
  <div class="row" style="margin-top:14px">
    <button type="button" id="projectTableToggle" aria-expanded="false">Tabulka a hromadné akce</button>
  </div>
  <div id="projectTableWrap" hidden>
  <div class="bulkbar" id="projectBulkBar">
    <span id="projectBulkState">Hromadné akce: zaškrtněte projekty.</span>
    <select id="projectBulkAction" aria-label="Hromadná akce">
      <option value="archivovat">Archivovat vybrané</option>
      <option value="obnovit">Obnovit vybrané</option>
      <option value="aktivovat">Aktivovat vybrané</option>
    </select>
    <button type="button" id="projectBulkPreview">Náhled dopadu</button>
    <span id="projectBulkResult" role="status"></span>
  </div>
  <div class="projecttablewrap"><table class="projecttable" id="projectTable" aria-label="Seznam projektů">
    <thead><tr><th scope="col"><span class="sr-only">Vybrat</span></th><th scope="col">Projekt</th><th scope="col">Stav</th><th scope="col">Instalace</th><th scope="col">Funkce</th><th scope="col">Připojení</th><th scope="col">Akce</th></tr></thead>
    <tbody id="projectTableBody"></tbody>
  </table></div>
  <div class="pagination" id="projectPagination"></div>
  </div>
  <div id="newProjectWrap" hidden>
  <h3>Nový projekt</h3>
  <p class="muted">Výchozí stav je Připravujeme (veřejně neaktivní). Přepínače funkcí jdou zadat jen při založení, vyplňte je rovnou.</p>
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
        <label for="newProjectStatus">Stav projektu</label>
        <select id="newProjectStatus">
          <option value="prepared" selected>Připravený — veřejně neaktivní</option>
          <option value="active">Aktivní — veřejně běží hned</option>
        </select>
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
  </div>
</section>

<section class="panel" id="directoryBox" data-section="rozcestnik" hidden>
  <h2>Veřejný rozcestník</h2>
  <p class="muted">Karty projektů na veřejném rozcestníku. Viditelnost není aktivace; podrobnosti v nápovědě.</p>
  <div class="row">
    <button type="button" class="primary" id="directoryFormToggle" aria-expanded="false">+ Nový záznam</button>
    <button type="button" id="directoryEmbedToggle" aria-expanded="false">Vkládací úryvek</button>
    <button type="button" id="storeToggle" aria-expanded="false">Obchod</button>
  </div>
  <p id="directoryState" role="status" style="font-weight:600">Načítám rozcestník…</p>
  <div id="directoryReconciliation" class="item-card" hidden></div>
  <div class="toolbar" aria-label="Hledání a filtr rozcestníku">
    <div class="field"><label for="directorySearch">Hledat v rozcestníku</label>
    <input id="directorySearch" type="search" placeholder="Název, kód v adrese, kategorie, odkaz…"></div>
    <div class="field"><label for="directoryFilter">Filtr</label>
    <select id="directoryFilter">
      <option value="">Všechny záznamy</option>
      <option value="public">Veřejně aktivní</option>
      <option value="paused">Pozastavené</option>
      <option value="hidden">Skryté</option>
      <option value="manual">Ruční bez projektu</option>
      <option value="active">Aktivní projekt</option>
      <option value="prepared">Připravený projekt</option>
      <option value="archived">Archivovaný projekt</option>
    </select></div>
  </div>
  <div class="directorygrid" id="directoryList"></div>
  <div id="directoryEditWrap" hidden>
  <h3 id="directoryFormTitle">Nový ruční záznam bez projektu</h3>
  <form id="directoryForm" class="subform">
    <input type="hidden" id="directoryEditingSlug" value="">
    <p class="muted" id="directoryProductInfo" hidden></p>
    <div class="formgrid">
      <div class="field"><label for="directorySlug">Slug (malá písmena, číslice, pomlčky)</label>
      <input id="directorySlug" type="text" autocomplete="off" maxlength="64" placeholder="napr-novy-projekt"></div>
      <div class="field"><label for="directoryNameCs">Název česky</label>
      <input id="directoryNameCs" type="text" autocomplete="off" maxlength="120" placeholder="Název projektu"></div>
      <div class="field"><label for="directoryNameSk">Název slovensky (nepovinný)</label>
      <input id="directoryNameSk" type="text" autocomplete="off" maxlength="120" placeholder="Názov projektu"></div>
      <div class="field"><label for="directoryUrl">Odkaz https na tatovacesta.cz (prázdný = připravujeme)</label>
      <input id="directoryUrl" type="url" autocomplete="off" maxlength="500" placeholder="https://…"></div>
      <div class="field"><label for="directoryHealthUrl">Health endpoint https pro stav služeb (nepovinný)</label>
      <input id="directoryHealthUrl" type="url" autocomplete="off" maxlength="500" placeholder="https://…/healthz"></div>
      <div class="field"><label for="directoryVersionUrl">Version endpoint https pro stav služeb (nepovinný)</label>
      <input id="directoryVersionUrl" type="url" autocomplete="off" maxlength="500" placeholder="https://…/api/version"></div>
      <div class="field"><label for="directoryCategory">Kategorie</label>
      <input id="directoryCategory" type="text" autocomplete="off" maxlength="60" placeholder="Aplikace / Web"></div>
      <div class="field"><label for="directoryIcon">Ikona (emoji nebo krátký text)</label>
      <input id="directoryIcon" type="text" autocomplete="off" maxlength="32" placeholder="◆"></div>
      <div class="field"><label for="directoryAccent">Barva karty (#rrggbb)</label>
      <input id="directoryAccent" type="text" autocomplete="off" maxlength="7" placeholder="#176b4d"></div>
      <div class="field"><label for="directorySortOrder">Pořadí (menší dřív)</label>
      <input id="directorySortOrder" type="number" step="1" min="-10000" max="100000" value="100"></div>
      <div class="field"><label for="directoryVisibility">Viditelnost</label>
      <select id="directoryVisibility"><option value="hidden">Skrytá</option><option value="paused">Pozastavená</option><option value="public">Veřejně aktivní</option></select></div>
      <div class="field"><label for="directoryBadge">Označení</label>
      <select id="directoryBadge"><option value="">Žádné</option><option value="coming_soon">Připravujeme</option><option value="beta">Beta</option><option value="new">Novinka</option></select></div>
      <div class="field"><label for="directorySkupina">Skupina v nabídce Služby Synthesis</label>
      <select id="directorySkupina"><option value="synthesis">Synthesis (hlavní projekty)</option><option value="sam">Rodina Sama</option><option value="ostatni">Další projekty Synthesis</option></select></div>
    </div>
    <div class="field" style="margin-top:12px"><label for="directoryDescriptionCs">Popis česky (nejvýš 500 znaků)</label>
    <textarea id="directoryDescriptionCs" rows="2" maxlength="500"></textarea></div>
    <div class="field"><label for="directoryDescriptionSk">Popis slovensky (nepovinný)</label>
    <textarea id="directoryDescriptionSk" rows="2" maxlength="500"></textarea></div>
    <div class="row formactions">
      <button type="submit" class="primary" id="directorySaveBtn">Uložit záznam</button>
      <button type="button" id="directoryNewBtn">Nový ruční záznam</button>
    </div>
  </form>
  <p id="directoryFormState" role="status" style="font-weight:600"></p>
  </div>
  <div id="directoryEmbedWrap" hidden>
  <h3>Vložení rozcestníku na jiný web</h3>
  <p class="muted">Úryvek se vkládá jednou, seznam se pak aktualizuje sám z Controlu.</p>
  <div class="field"><label for="directoryEmbedSnippet">Kopírovatelný vkládací úryvek</label>
  <textarea id="directoryEmbedSnippet" class="codebox" rows="3" readonly></textarea></div>
  <div class="row"><button type="button" id="directoryEmbedCopy">Zkopírovat úryvek</button></div>
  </div>
</section>


<section class="panel" id="storeBox" data-section="rozcestnik" hidden>
  <h2>Obchod (free store)</h2>
  <p class="muted">Obchodní profily a vydání; nic se samo nepublikuje ven. Podrobnosti v nápovědě.</p>
  <p id="storeState" role="status" style="font-weight:600">Načítám obchod…</p>
  <div id="storeList"></div>
</section>

<section class="panel" id="overview" data-section="prehled" hidden>
  <button type="button" id="projectAdminBack">← Projekty</button>
  <div class="padmin-head" id="projectAdminHead"></div>
  <h2 id="overviewTitle">Administrace projektu</h2>
  <p class="muted" style="margin:0 0 4px">Stejná kostra jako Táta má právo: přehled systému, oblasti administrace podle toho, co projekt skutečně má, jedna stránka jedna funkce. Připravované je pravdivě označené bez slibu.</p>
  <div id="projectSystemOverview"></div>
  <div class="field" style="margin:10px 0"><label for="projectAdminSearch">Hledat v administraci projektu</label>
  <input id="projectAdminSearch" type="search" placeholder="Např. podpora, licence, menu, statistiky…"></div>
  <h3>Oblasti administrace</h3>
  <nav class="padmin-grid" id="projectAdminMenu" aria-label="Oblasti administrace projektu"></nav>
  <p id="projectAdminSearchState" class="muted" role="status"></p>
</section>

<section class="panel" id="projectModulesBox" data-section="moduly" data-ready="1" hidden>
  <h2>Moduly a funkce projektu</h2>
  <p class="muted">Samostatná stránka modulů. Zpět na přehled projektu jedním ťukem nahoře.</p>
  <div id="projectModules"></div>
</section>

<section class="panel" id="projectQualityBox" data-section="kvalita" data-ready="1" hidden>
  <h2>Kvalita a úplnost administrace</h2>
  <p class="muted">Samostatná stránka kvality, pravdivě bez slibů.</p>
  <div id="projectQuality"></div>
  <div class="attentionbox" id="overviewAttention" hidden>
    <h3>Vyžaduje pozornost</h3>
    <ul class="tasks" id="overviewAttentionList"></ul>
  </div>
  <div id="projectSummary"></div>
</section>

<section class="panel" id="projectCountsBox" data-section="statistiky-pocty" data-ready="1" hidden>
  <h2>Počty a nastavení projektu</h2>
  <div id="overviewPublicState"></div>
  <h3>Počty projektu</h3>
  <div class="cards" id="cards"></div>
  <h3>Nastavení projektu</h3>
  <div id="projectGroups"></div>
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
  <h2>Funkce</h2>
  <p class="muted" style="margin:4px 0 0">Přepínače platí jen pro tento projekt. Podrobnosti v Detailu řádku a nápovědě.</p>
  <p id="featuresSync" role="status" style="margin:6px 0 10px;font-weight:600"></p>
  <div id="features"></div>
  <p class="muted" style="margin-top:14px">Každá funkce má strojový kontrakt, UI ovládání a agentní endpoint pro Sofii.</p>
  <div class="row" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
    <button type="button" class="primary" id="featuresSaveBtn">💾 Uložit sekci</button>
    <button type="button" id="featuresHistoryBtn">↺ Historie změn</button>
    <span class="muted">Kontrakt generovaný z kódu · změny se ukládají hned po přepnutí a ověřují zpětným čtením</span>
  </div>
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
  <h2>Licence podle typu užívání — Bezpečně se Samem</h2>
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

<section class="panel" id="synthesisLicencesBox" data-section="licence" hidden>
  <h2>Licence napříč Synthesis</h2>
  <p class="muted">Jeden Synthesis ID účet, licence pro všechny projekty napříč Synthesis. Control je centrální autorita licencí celého ekosystému; rozsah ALL = všechny projekty, nebo seznam projektů.</p>
  <p id="synthesisLicencesState" role="status" style="font-weight:600">Načítám licence…</p>
  <div id="synthesisLicencesList"></div>
  <h3>Nová licence napříč Synthesis</h3>
  <form id="synthesisLicenceForm" class="subform"><div class="formgrid">
    <div class="field"><label for="licAccountRef">Synthesis ID účet (reference)</label>
    <input id="licAccountRef" type="text" autocomplete="off" maxlength="200"></div>
    <div class="field"><label for="licEdition">Edice</label>
    <select id="licEdition"><option value="COMMUNITY">Komunitní</option><option value="FAMILY">Rodinná</option><option value="SCHOOL">Školní</option><option value="ORGANIZATION">Organizace</option></select></div>
    <div class="field"><label for="licProjects">Rozsah projektů</label>
    <select id="licProjects"><option value="ALL">Všechny projekty</option><option value="current">Jen aktuální projekt</option></select></div>
    <div class="field"><label for="licExpiry">Platnost</label>
    <select id="licExpiry"><option value="">Bez expirace</option><option value="365">365 dní</option><option value="730">730 dní</option></select></div>
  </div>
  <div class="row formactions"><button type="submit" class="primary">Vydat licenci</button></div></form>
</section>

<section class="panel" id="installationsBox" data-section="licence" hidden>
  <h2>Licenční klíče (instalace)</h2>
  <p class="muted">Aktivní licenční klíče jsou pseudonymní instalace. Neobsahují jméno, adresu, polohu ani údaje dítěte.</p>
  <div class="toolbar">
    <div class="field"><label for="installationSearch">Hledat instalaci</label>
    <input id="installationSearch" type="search" placeholder="ID licence, verze, platforma, země…"></div>
    <div class="field"><label for="installationStatus">Stav</label>
    <select id="installationStatus"><option value="">Všechny stavy</option><option value="active">Aktivní</option><option value="revoked">Zneplatněné</option></select></div>
  </div>
  <div class="scroll"><table>
    <thead><tr>
      <th>ID licence</th><th>Produkt</th><th>Edice</th><th>Stav</th><th>Verze</th>
      <th>Platforma</th><th>Země</th><th>Typ užívání</th><th>První vidění</th><th>Naposledy</th><th>Akce</th>
    </tr></thead>
    <tbody id="rows"></tbody>
  </table></div>
  <p class="muted" id="count"></p>
</section>

<section class="panel" id="apiKeysBox" data-section="apiklice" hidden>
  <h2>Synthesis API klíče projektu</h2>
  <p class="muted">Server-to-server identita projektu. Hodnota klíče se ukazuje právě jednou při vytvoření.</p>
  <p class="muted">Kontrakt API pro bránu Sofie a projekty: <a href="v1/openapi.json" target="_blank" rel="noopener">OpenAPI /v1/openapi.json</a> (za přihlášením/klíčem, není veřejný). Co projekt umí přes bránu, ukazuje přehled schopností v detailu projektu; manifest sám nic nepovoluje.</p>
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
      <div class="field"><label for="apiKeyExpiry">Platnost klíče</label>
      <select id="apiKeyExpiry"><option value="">Nikdy</option><option value="30">30 dní</option><option value="90">90 dní</option><option value="365">365 dní</option><option value="custom">Vlastní datum</option></select></div>
      <div class="field"><label for="apiKeyExpiryDate">Vlastní datum platnosti</label>
      <input id="apiKeyExpiryDate" type="date"></div>
      <div class="field"><label for="apiKeyDescription">Popisek klíče</label>
      <input id="apiKeyDescription" type="text" autocomplete="off" maxlength="500" placeholder="K čemu klíč slouží"></div>
      <div class="field"><label for="apiKeyIp">IP allowlist (volitelně, čárkou)</label>
      <input id="apiKeyIp" type="text" autocomplete="off" placeholder="203.0.113.10, 198.51.100.0/24"></div>
      <div class="field"><label for="apiKeyRate">Limit použití za minutu (volitelně)</label>
      <input id="apiKeyRate" type="number" min="1" max="100000" placeholder="240"></div>
    </div>
    <fieldset style="border:none;margin:0;padding:0">
      <legend style="font-weight:600;color:var(--text2)">Projekty klíče</legend>
      <div class="scopechips" id="apiKeyProjectChips"></div>
    </fieldset>
    <fieldset style="border:none;margin:0;padding:0">
      <legend style="font-weight:600;color:var(--text2)">Rozsahy práv (scopes) — nejmenší přístup</legend>
      <div class="scopechips" id="apiKeyScopeChips"></div>
      <p class="muted">Zápisové scopes (write) jsou citlivé. Vydává jen Jiří (neomezený administrátor); Sofie má plný přístup zachovaný. Klíč se ukáže právě jednou, uložený je jen otisk.</p>
    </fieldset>
    <div class="row formactions"><button type="submit" class="primary" id="apiKeyCreateBtn">Vygenerovat API klíč</button></div>
  </form>
  <div id="apiKeyOnce" hidden></div>
</section>

<section class="panel" id="agentTokensBox" data-section="agenttokeny" hidden>
  <h2 id="agentTokensTitle">Agenti a konektory</h2>
  <p class="muted" id="agentTokensIntro">Tokeny pro Muse a další agenty. Hodnota tokenu se ukazuje jen jednou při vytvoření; podrobnosti jsou v nápovědě.</p>
  <div class="row" id="agentStepButtons" role="group" aria-label="Akce agentů a konektorů">
    <button type="button" class="primary" data-agent-step-btn="create">+ Nový token</button>
    <button type="button" data-agent-step-btn="registrace">Registrovat osobu</button>
    <button type="button" data-agent-step-btn="schvaleni">Schválení</button>
    <button type="button" data-agent-step-btn="schranka">Schránka</button>
    <button type="button" data-agent-step-btn="politika">Politika a onboarding</button>
  </div>
  <div id="agentListWrap">
  <div class="cards" id="agentOverviewCards" aria-live="polite" style="margin-top:12px">
    <div class="card"><b>…</b><span>Načítám přehled tokenů a schválení…</span></div>
  </div>
  </div>

<div class="agent-section onboarding" id="agentOnboardingSection" data-agent-step="schvaleni politika" hidden>
    <h3>Schválení onboardingu dobrovolníků</h3>
    <p class="section-lead">Schválení dobrovolníka ke konektoru; token si pak vydá sám.</p>
    <form id="agentOnboardingForm" class="subform">
      <div class="vol-picker" id="onboardingPicker">
        <div class="field"><label for="onboardingPickerSearch">Vyberte dobrovolníka ze seznamu</label>
        <input id="onboardingPickerSearch" type="search" autocomplete="off" placeholder="Hledat podle jména nebo e-mailu…"></div>
        <div class="vol-picker-results" id="onboardingPickerResults" role="listbox" aria-label="Výsledky hledání dobrovolníků"></div>
        <div class="vol-picker-selected" id="onboardingPickerSelected" aria-live="polite"></div>
      </div>
      <div class="formgrid">
        <div class="field"><label for="onboardingClientLabel">Štítek klienta</label>
        <input id="onboardingClientLabel" type="text" autocomplete="off" maxlength="40" value="Muse" list="agentClientLabels">
        <datalist id="agentClientLabels"><option value="Muse"></option><option value="ChatGPT"></option><option value="Codex"></option><option value="Gemini"></option></datalist></div>
        <div class="field"><label for="onboardingAgentName">Název agenta (automaticky, lze upravit)</label>
        <input id="onboardingAgentName" type="text" autocomplete="off" maxlength="60" placeholder="Vyberte dobrovolníka…">
        <span class="muted" id="onboardingAgentNamePreview" role="status">Název se vygeneruje z dobrovolníka a klienta.</span></div>
        <div class="field"><label for="onboardingMaxTokenDays">Max. expirace tokenu (dní)</label>
        <input id="onboardingMaxTokenDays" type="number" min="1" max="365" value="90"></div>
        <div class="field"><label for="onboardingApprovalDays">Platnost schválení (dní)</label>
        <input id="onboardingApprovalDays" type="number" min="1" max="365" value="30"></div>
      </div>
      <fieldset style="border:none;margin:0;padding:0">
        <legend style="font-weight:700;color:var(--text2);font-size:15px">Maximální práva — preset podle role, zúžení možné</legend>
        <div class="scopechips" id="onboardingScopeChips"></div>
        <p class="muted" id="onboardingScopesHint">Nejdřív vyberte dobrovolníka; preset práv podle jeho role se předzaškrtne. Práva nad preset jsou vypnutá a server je odmítne. licences:read a admin:write dobrovolník nikdy nedostane.</p>
      </fieldset>
      <div class="agent-summary" id="onboardingSummary" aria-live="polite"></div>
      <div class="row formactions"><button type="submit" class="primary">Schválit onboarding</button></div>
    </form>
    <p id="agentOnboardingState" role="status" style="font-weight:600">Načítám schválení onboardingu…</p>
    <div id="agentOnboardingList"></div>
  </div>

  <div class="agent-section create" id="agentTokenCreateSection" data-agent-step="create" hidden>
    <h3>Nový token</h3>
    <p class="section-lead">Vyberte osobu, roli a projekty; práva se odvodí z role.</p>
    <form id="agentTokenForm" class="subform">
      <div class="formgrid">
        <div class="field"><label for="agentTokenName">Jméno konektoru (vygeneruje se automaticky)</label>
        <input id="agentTokenName" type="text" autocomplete="off" maxlength="60" readonly placeholder="Vygeneruje se z role, projektu a klienta">
        <span class="muted" id="agentTokenNamePreview" role="status">Jméno konektoru se při vydání vždy vygeneruje automaticky z role, projektu a klienta; pokynem v chatu ho agent může změnit, správce v úpravě tokenu.</span></div>
        <div class="field"><label for="agentTokenTeamMember">Člen týmu (účet v Controlu)</label>
        <select id="agentTokenTeamMember"><option value="">— vyberte člena týmu —</option></select>
        <span class="muted">Neveřejné jméno se doplní z registrace dle skutečného jména osoby; dobrovolníkovi z registrace v Bezpečně se Samem.</span></div>
        <div class="field"><label for="agentTokenPersonName">Neveřejné jméno (z registrace, ručně jen oprava správcem)</label>
        <input id="agentTokenPersonName" type="text" autocomplete="off" maxlength="80" placeholder="Doplní se z registrace">
        <span class="muted">Vidí ho jen neomezený administrátor v seznamu tokenů. Nikdy se neukazuje ve whoami, adresáři kolegů, veřejném API ani auditu.</span></div>
        <div class="field"><label for="agentTokenSubject">Subjekt</label>
        <select id="agentTokenSubject"><option value="agent">AI agent (Sofie)</option><option value="volunteer">Dobrovolník (vlastní token)</option></select></div>
        <div class="field"><label for="agentTokenClientLabel">Štítek klienta</label>
        <input id="agentTokenClientLabel" type="text" autocomplete="off" maxlength="40" value="Muse" list="agentClientLabels"></div>
        <div class="field"><label for="agentTokenExpiry">Expirace (dní, max. 365)</label>
        <input id="agentTokenExpiry" type="number" min="1" max="365" value="90"></div>
      </div>
      <div class="vol-picker" id="agentTokenPicker" hidden>
        <div class="field"><label for="agentTokenPickerSearch">Vyberte dobrovolníka ze seznamu</label>
        <input id="agentTokenPickerSearch" type="search" autocomplete="off" placeholder="Hledat podle jména nebo e-mailu…"></div>
        <div class="vol-picker-results" id="agentTokenPickerResults" role="listbox" aria-label="Výsledky hledání dobrovolníků"></div>
        <div class="vol-picker-selected" id="agentTokenPickerSelected" aria-live="polite"></div>
      </div>
      <div class="field"><label for="agentTokenRole">Role Muse (práva se odvodí z role)</label>
      <select id="agentTokenRole"></select>
      <span class="muted" id="agentTokenRoleHint" role="status"></span></div>
      <fieldset style="border:none;margin:0;padding:0">
        <legend style="font-weight:700;color:var(--text2);font-size:15px">Projekty tokenu</legend>
        <label class="projectcheck allprojects">
          <input id="agentTokenAllProjects" type="checkbox">
          <span><span class="pname">Všechny projekty</span><br>
          <span class="pstatus">Včetně projektů založených v budoucnu. Jen pro AI agenta (Sofii); dobrovolník ALL nikdy nedostane.</span></span>
        </label>
        <div class="projectchecks" id="agentTokenProjectChecks">
          <p class="muted">Načítám projekty…</p>
        </div>
        <p class="muted" id="agentTokenProjectsHint" role="status">Výchozí je jen Bezpečně se Samem. Zaškrtněte další projekty podle účelu tokenu.</p>
      </fieldset>
      <fieldset style="border:none;margin:0;padding:0">
        <legend style="font-weight:700;color:var(--text2);font-size:15px">Práva odvozená z role — pokročilé ruční doladění (jen neomezený admin)</legend>
        <div class="checkactions">
          <button type="button" id="agentTokenScopesAll">Vybrat všechna práva</button>
          <button type="button" id="agentTokenScopesNone">Zrušit výběr</button>
          <span class="checkcount" id="agentTokenScopesCount" role="status"></span>
        </div>
        <div class="scopechips" id="agentTokenScopeChips"></div>
        <p class="muted" id="agentTokenScopesHint">U dobrovolníka platí průnik práv a jeho RBAC role; token práva nikdy nerozšiřuje a licences:read ani admin:write dobrovolník nedostane. „Vybrat všechna práva“ u dobrovolníka vybere jen práva, která smí mít.</p>
      </fieldset>
      <p class="muted" id="agentTokenEditState" role="status" hidden></p>
      <div class="row formactions"><button type="submit" class="primary" id="agentTokenCreateBtn">Vytvořit agentní token</button><button type="button" id="agentTokenEditCancel" hidden>Zrušit úpravu</button></div>
    </form>
    <div id="agentTokenOnce" hidden></div>
  </div>

  <div class="agent-section" id="volunteerRegSection" data-agent-step="registrace" hidden>
    <h3>Registrace dobrovolníků a licence osob</h3>
    <p class="section-lead">Registrace na /dobrovolnik-registrace, nebo převzetí z registrace projektu níže.</p>
    <form id="volunteerFromProjectForm" class="subform"><div class="formgrid">
      <div class="field"><label for="vfpName">Skutečné jméno osoby z registrace projektu</label>
      <input id="vfpName" type="text" maxlength="80" required></div>
      <div class="field"><label for="vfpEmail">E-mail</label>
      <input id="vfpEmail" type="email" maxlength="254" required></div>
      <div class="field"><label for="vfpProject">Projekt registrace</label>
      <input id="vfpProject" type="text" maxlength="64" placeholder="TATA_MA_PRAVO"></div>
      <div class="field"><label for="vfpKind">Druh osoby</label>
      <select id="vfpKind"><option value="volunteer">Dobrovolník</option><option value="team">Člen týmu</option></select></div>
    </div><div class="row formactions"><button type="submit" class="primary">Převzít z registrace projektu</button></div></form>
    <p id="volunteerRegState" role="status" style="font-weight:600"></p>
    <div id="volunteerRegList"></div>
  </div>

  <div class="agent-section list" id="agentTokenListSection">
    <h3>Seznam tokenů</h3>
    <p class="section-lead">Seznam tokenů; hodnota tokenu se tu nikdy nezobrazuje.</p>
    <div class="toolbar">
      <div class="field"><label for="agentTokenSearch">Hledat osobu nebo klienta</label>
      <input id="agentTokenSearch" type="search" autocomplete="off" placeholder="Jméno, e-mail, název, klient, prefix…"></div>
      <div class="field"><label for="agentTokenStatusFilter">Stav</label>
      <select id="agentTokenStatusFilter"><option value="">Všechny stavy</option><option value="active">Aktivní</option><option value="expired">Vypršelé</option><option value="revoked">Zneplatněné</option></select></div>
      <div class="field"><label for="agentTokenExpiryFilter">Expirace a použití</label>
      <select id="agentTokenExpiryFilter"><option value="">Vše</option><option value="expiring">Před expirací (do 14 dní)</option><option value="never-used">Nikdy nepoužité aktivní</option></select></div>
    </div>
    <div id="agentDuplicateNamesWarning" role="alert"></div>
    <p id="agentTokensState" role="status" style="font-weight:600">Načítám agentní tokeny…</p>
    <div class="row"><button type="button" id="emergencyRevokeBtn" class="danger">Nouzově zneplatnit všechny agentní tokeny</button></div>
    <p class="muted">Nouzová revokace okamžitě zneplatní všechny agentní tokeny včetně Sofie; nové pak vydá jen neomezený administrátor.</p>
    <div id="agentTokensList"></div>
  </div>

  <div class="agent-section person" id="agentPersonSection" hidden>
    <h3>Detail osoby</h3>
    <div id="agentPersonDetail" aria-live="polite"></div>
  </div>

  <div class="agent-section policy" id="agentPolicySection" data-agent-step="schranka politika" hidden>
    <h3>Politika, schválení a schránka</h3>
    <div id="agentPolicyPart">
    <h4>Politika konektoru</h4>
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
      <p class="muted">Tvrdé zákazy politikou vypnout nejdou; podrobnosti v nápovědě.</p>
      <div class="row formactions"><button type="submit" class="primary">Uložit politiku</button></div>
    </form>
    <h4>Schválení zápisu</h4>
    <p class="muted">Schválení zápisu musí existovat jako záznam tady v Controlu.</p>
    <div id="agentApprovalsList"></div>
    </div>
    <div id="agentMailboxPart">
    <h4>Úkoly a schránka kolegů</h4>
    <p class="muted">Jeden úkol = jeden záznam: stav, kdo na něm pracuje (nebo VOLNÝ) a poslední aktivita. Ťuknutím se otevře vlákno s časovou osou. Výchozí jen otevřené úkoly.</p>
    <div class="mailbox-parts" role="tablist" aria-label="Část schránky podle odesílatele">
      <button type="button" data-mailbox-part="lide" aria-pressed="false">Pro lidi<span class="unread" data-mailbox-unread="lide" hidden></span></button>
      <button type="button" data-mailbox-part="ai" aria-pressed="false">Pro AI<span class="unread" data-mailbox-unread="ai" hidden></span></button>
    </div>
    <p class="muted" id="mailboxPartNote">Schránka je rozdělená podle odesílatele. Každou část vidí jen oprávnění; nic se nemaže, jen se filtruje.</p>
    <details class="help" id="mailboxPermBox" hidden><summary>Oprávnění ke schránce</summary>
      <p class="muted">Část Pro lidi nevidí AI bez výslovného oprávnění a část Pro AI nevidí lidé bez výslovného oprávnění. Neomezený administrátor vidí obě. Každá změna se zapíše do auditu.</p>
      <div id="mailboxPermList"><p class="muted">Načítám oprávnění…</p></div>
    </details>
    <div class="row" role="tablist" aria-label="Pohledy schránky">
      <button type="button" class="primary" data-mailbox-view="ukoly">Úkoly</button>
      <button type="button" data-mailbox-view="automat">Automat</button>
      <button type="button" data-mailbox-view="filtry">Filtry</button>
    </div>
    <div id="mailboxViewUkoly">
    <div id="agentTaskCounts" class="row" aria-label="Počty úkolů podle stavu"></div>
    <p class="muted" id="agentTaskCountsScope" role="status">Počítadla platí pro seznam níže (zvolená část schránky a aktivní filtry).</p>
    </div>
    <div id="mailboxViewAutomat" hidden>
    <div id="mailboxAutomat" class="mailbox-automat" aria-label="Automat schránky"><h5>Automat schránky</h5><p class="muted">Načítám plán automatu…</p></div>
    </div>
    <div id="mailboxViewFiltry" hidden>
    <div class="field"><label for="agentMessagesSearch">Hledat ve schránce</label>
    <input id="agentMessagesSearch" type="search" placeholder="Předmět, text, odesílatel, typ…"></div>
    <div class="row mailbox-boxes" role="tablist" aria-label="Schránky">
      <button type="button" class="primary" data-mailbox-box="">Spojená schránka</button>
      <button type="button" data-mailbox-box="lide">Pro lidi</button>
      <button type="button" data-mailbox-box="ai">Pro AI</button>
      <button type="button" data-mailbox-box="archiv">Archiv příloh</button>
    </div>
    <div class="mailbox-filters">
    <div class="field"><label for="agentTaskStateFilter">Stav úkolu</label>
    <select id="agentTaskStateFilter"><option value="">Všechny stavy</option>
    <option value="novy">NOVÝ</option><option value="prevzaty">PŘEVZATÝ</option>
    <option value="bezi">BĚŽÍ</option><option value="ceka">ČEKÁ</option>
    <option value="bloker">BLOKÉR</option><option value="hotovo">HOTOVO</option>
    <option value="zruseno">ZRUŠENO</option></select></div>
    <div class="field"><label for="agentTaskClaimFilter">Převzetí úkolu</label>
    <select id="agentTaskClaimFilter"><option value="">Všechny úkoly</option>
    <option value="free">Volné</option>
    <option value="claimed">Převzaté (pracuje na tom někdo)</option></select></div>
    </div>
    <div class="row"><button type="button" id="agentMailboxShowAll" aria-expanded="false">Zobrazit i hotové a informace</button></div>
    </div>
    <div id="agentMessagesList"></div>
    <details class="help"><summary>Schopnosti kolegů a jednorázová tajemství</summary>
    <div id="agentCapabilitiesList"></div>
    <div class="card" id="agentSecretsCard"><h5>Jednorázová tajemství</h5>
    <p class="muted">Hlavní AI předává kolegyni tajemství přes konektor (secret-send / secret-claim), hodnota je šifrovaná, nikdy ve zprávě schránky ani v této administraci; vyzvednutí je jednorázové a po něm se hodnota maže. Tady je vidět jen popisek, příjemkyně, stav a expirace z oznámení ve schránce.</p></div>
    </details>
    <details class="help"><summary>Opt-in schránky dobrovolníka</summary>
    <form id="agentOptinForm" class="subform">
      <div class="vol-picker" id="agentOptinPicker">
        <div class="field"><label for="agentOptinPickerSearch">Vyberte dobrovolníka ze seznamu</label>
        <input id="agentOptinPickerSearch" type="search" autocomplete="off" placeholder="Hledat podle jména nebo e-mailu…"></div>
        <div class="vol-picker-results" id="agentOptinPickerResults" role="listbox" aria-label="Výsledky hledání dobrovolníků"></div>
        <div class="vol-picker-selected" id="agentOptinPickerSelected" aria-live="polite"></div>
      </div>
      <div class="formgrid">
        <div class="field"><label for="agentOptinValue">Opt-in schránky</label>
        <select id="agentOptinValue"><option value="true">Zapnutý</option><option value="false">Vypnutý</option></select></div>
      </div>
      <div class="row formactions"><button type="submit" class="primary">Uložit opt-in</button></div>
    </form>
    </details>
    </div>
  </div>
</section>

<section class="panel" id="volunteersBox" data-section="dobrovolnici" data-project="sam" hidden>
  <h2>Dobrovolníci — Bezpečně se Samem</h2>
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
  <h2>Uživatelé a účty</h2>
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
  <h2>Tickety a podněty</h2>
  <p id="ticketsState" role="status" style="font-weight:600"></p>
  <div data-tabpart="podpora:tickety podpora:podnety podpora:sablony">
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
  </div>
  <div data-tabpart="podpora:sablony podpora:tickety">
  <h3>Šablony odpovědí podpory</h3>
  <p class="muted">Předvyplněné texty odpovědí CZ+SK. Vidí a používá je jen účet s oprávněním odpovídat na tickety (tickets.reply) na ploše Aplikace; zakládat, upravovat a archivovat je smí jen vyšší role — tady administrátor Controlu, na ploše Aplikace administrátor dobrovolníků (tickets.templates.manage). Do šablony nepatří žádné osobní údaje, povolené placeholdery jsou jen {{cislo_ticketu}} a {{nazev_aplikace}}. Šablona nic sama neposílá: odpověď odejde až po potvrzení řešitele jen dospělému odesílateli ticketu přes systém, nikdy dítěti. Mutace se auditují bez obsahu šablony.</p>
  <div id="ticketTemplatesBox"></div>
  </div>
  <div data-tabpart="podpora:podnety podpora:tickety">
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
  </div>
</section>

<section class="panel" id="localSupportBox" data-section="tickety" hidden>
  <h2>Podpora projektu</h2>
  <p class="muted">Dotazy a podněty k tomuto projektu přímo v Controlu. Odpověď a změna stavu se zapisují do auditu bez obsahu zprávy.</p>
  <p id="localSupportState" role="status" style="font-weight:600"></p>
  <div id="localSupportList"></div>
</section>

<section class="panel" id="statsBox" data-section="statistiky" hidden>
  <h2>Statistiky</h2>
  <p class="muted">Přehled napříč projekty i za vybraný projekt zvlášť. Jen metadata a anonymní souhrny, žádná dětská ani osobní data.</p>
  <div class="row" role="group" aria-label="Období statistik">
    <button type="button" data-stats-period="dnes">Dnes</button>
    <button type="button" data-stats-period="tyden">Týden</button>
    <button type="button" data-stats-period="mesic">Měsíc</button>
    <label>Od <input type="date" id="statsFrom"></label>
    <label>Do <input type="date" id="statsTo"></label>
    <button type="button" id="statsCustom">Vlastní období</button>
  </div>
  <p id="statsOverviewState" role="status" style="font-weight:600"></p>
  <div class="cards" id="statsOverviewCards"></div>
  <h3>Projekty</h3>
  <div id="statsProjects"></div>
  <h3>Schránka, Wiki, podpora a provoz</h3>
  <div id="statsAreas"></div>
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


<section class="panel" id="limitsBox" data-section="limity" data-ready="1" hidden>
  <h2>Bezpečnostní limity</h2>
  <p class="muted">U každého limitu: co chrání, pro koho platí, aktuální hodnota a kdo ho smí změnit. Změna jen neomezený admin člověk / Sofie podle bran, s auditem. Klára ani dobrovolník nikdy. Nic se tiše neuvolňuje.</p>
  <p id="limitsState" role="status" style="font-weight:600"></p>
  <div id="limitsList"></div>
</section>

<section class="panel" id="contentBox" data-section="obsah" data-project="sam" hidden>
  <h2>Obsah a aplikace — Bezpečně se Samem</h2>
  <p class="muted">Vše pro Sama z jednoho místa: co se obsluhuje přímo v Controlu, co na plochách Aplikace/Web téhož systému (společné účty, role a audit; vyžadují účet Sama s oprávněním) a co zatím z Controlu upravit nejde.</p>
  <p class="muted">Plný přehled a přístup má neomezený administrátor (všechny projekty); omezený účet jen přidělené projekty, server to vynucuje. Každá mutace se audituje. Brány pro děti se nemění: freeCall i safetyExit zůstávají výchozí vypnuté a citlivé, žádný soukromý kontakt s dítětem, profily/hovory/trezor v Controlu nejsou.</p>

  <div class="item-card">
    <div><b>Obsah aplikace (novinky, články, ankety)</b> <span class="pill">obsluhovatelné</span></div>
    <p class="muted">Editor na ploše Aplikace: koncept → schválení jiným editorem → publikace, kategorie, štítky, plánování, náhled a revize. Vyžaduje oprávnění app.content.write / app.content.publish.</p>
    <div class="row"><a class="btnlink" href="volunteer">Otevřít plochu Aplikace</a></div>
  </div>
  <div class="item-card" data-tabpart="obsah:media obsah:aplikace">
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
    <p class="muted">Katalog modulů, témat a aktivit je součástí balíčku aplikace, bez editačního API. Související funkce (např. volný hovor, synchronizace) se zapínají a vypínají v Licence a klíče › Přepínače funkcí.</p>
    <div class="row"><button type="button" data-goto="prepinace">Přepínače funkcí</button></div>
  </div>
  <div class="item-card" data-tabpart="obsah:media obsah:aplikace">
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
    <p class="muted">Přehled podpory, stav a mazání ticketů, administrátorské přiřazení oprávněnému řešiteli i schvalování podnětů přímo tady v Controlu; odpověď na ticket vč. vložení šablony podpory a interní poznámka jsou na ploše Aplikace s oprávněním pro tickety a odpověď jde jen dospělému odesílateli přes systém; šablony se spravují tady v Podpoře, záložka Šablony.</p>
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
  <h2>Menu webu</h2>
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
  <h2>Přesměrování</h2>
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


<section class="panel" id="branyBox" data-section="brany" hidden>
  <h2>Brány</h2>
  <p class="muted">Detail brány s důkazem a rozhodnutí <b>Vrátit / Zamítnout / Schválit</b>. Rozhodnutí se tady <b>jen zaznamená</b> — schválení samo nic nenasadí, nepublikuje, nezaplatí ani nesmaže. Provedení dál dělá oprávněná cesta po vlnách a bez jejího oprávnění se nestane nic. Rozhodnout smí jen přihlášený člověk s plným oprávněním; agent si vlastní bránu neschválí. Dvoufázové ověření (MFA) je jen pro lidi, agentní přístup jede přes RBAC roli bez MFA kódu.</p>
  <p id="branyState" role="status" style="font-weight:600">Načítám brány…</p>
  <div id="branyCounts" class="row" aria-label="Počty bran podle stavu"></div>
  <div id="branyList"></div>
  <div id="branaDetail" hidden></div>
  <details class="help" id="branaCreateWrap">
    <summary>Nová brána k rozhodnutí</summary>
    <form id="branaCreateForm" class="subform">
      <div class="formgrid">
        <div class="field"><label for="branaKind">Druh brány</label>
        <select id="branaKind">
          <option value="nasazeni">Nasazení verze</option>
          <option value="publikovani">Publikování</option>
          <option value="penize">Peníze / placená služba</option>
          <option value="mazani">Mazání dat</option>
          <option value="tajemstvi">Tajemství / přístup</option>
          <option value="citlivy-prepinac">Citlivý přepínač</option>
          <option value="jine">Jiná brána majitele</option>
        </select></div>
        <div class="field"><label for="branaVersion">Verze (u nasazení povinná)</label>
        <input id="branaVersion" type="text" maxlength="80" placeholder="např. 1.20.58"></div>
      </div>
      <div class="field"><label for="branaTitle">Název</label>
      <input id="branaTitle" type="text" maxlength="160" required placeholder="Co přesně se má schválit"></div>
      <div class="field"><label for="branaSummary">Shrnutí</label>
      <textarea id="branaSummary" rows="3" maxlength="2000" required placeholder="Rozsah, co se změní a co se nezmění"></textarea></div>
      <div class="field"><label for="branaEvidence">Důkaz (povinný)</label>
      <textarea id="branaEvidence" rows="4" maxlength="4000" required placeholder="Testy, screenshoty, kontrolní součet balíčku a co je zatím neověřeno. Bez důkazu brána nevznikne. Tajemství sem nepatří."></textarea></div>
      <div class="field"><label for="branaRisk">Riziko a co je zatím neověřeno</label>
      <textarea id="branaRisk" rows="2" maxlength="2000"></textarea></div>
      <div class="field"><label for="branaRollback">Cesta zpět (u nasazení povinná)</label>
      <textarea id="branaRollback" rows="2" maxlength="2000" placeholder="Záloha a návrat na předchozí verzi"></textarea></div>
      <div class="row formactions"><button type="submit" class="primary">Předložit bránu k rozhodnutí</button></div>
      <p id="branaCreateState" role="status"></p>
    </form>
  </details>
</section>
<section class="panel" id="operationsBox" data-section="provoz" hidden>
  <h2>Stav</h2>
  <p class="muted">Stav a verze služeb, každá jednou. Podrobnosti jsou v nápovědě.</p>
  <p id="operationsState" role="status" style="font-weight:600">Načítám stav služeb…</p>
  <div class="opsummary" id="operationsSummary" hidden></div>
  <div class="svcgrid" id="serviceCards"></div>
  <h3>Stav VPS</h3>
  <p class="muted">Živě: CPU, paměť, disk, kontejnery, služby a pingy vnitřní cestou, pošta, databáze, joby, nálezy a historie měření.</p>
  <p id="vpsState" role="status">Načítám Stav VPS…</p>
  <div id="vpsBox"></div>
  <div class="row">
    <button type="button" id="vpsRefresh">Změřit znovu</button>
    <button type="button" id="vpsBefore">Zapsat měření před</button>
    <button type="button" id="vpsAfter">Zapsat měření po</button>
  </div>
  <div class="row">
    <button type="button" class="primary" id="operationsRefresh">Zkontrolovat znovu</button>
    <a class="btnlink" href="https://status.tatovacesta.cz" target="_blank" rel="noopener">Veřejná stránka stavu služeb</a>
  </div>
  <div class="pgroupgrid" style="margin-top:14px">
    <button type="button" class="pcard" id="gatewayToggle" aria-expanded="false">
      <b>Brána projektů</b>
      <span class="muted">Přímé napojení projektů přes Control. Klik rozbalí přehled brány.</span>
    </button>
    <button type="button" class="pcard" id="diagnosticsToggle" aria-expanded="false">
      <b>Diagnostika a bezpečnostní souhrn</b>
      <span class="muted">Verze, zdraví, poslední chyby a citlivé přepínače. Klik rozbalí.</span>
    </button>
  </div>
  <div id="diagnosticsWrap" hidden>
  <h3>Diagnostika</h3>
  <div id="diagnosticsBox"></div>
  <h3>Bezpečnostní souhrn</h3>
  <div id="operationsSecurity"></div>
  <div class="row" style="margin-top:12px">
    <button type="button" data-goto-global="bezpecnost">Bezpečnost a audit</button>
  </div>
  </div>
</section>

<section class="panel" id="gatewayBox" data-section="brana" hidden>
  <h2>Brána projektů</h2>
  <p class="muted">Připojení projektů přes Control, jen čtení. Podrobnosti v detailu projektu a nápovědě.</p>
  <p id="gatewayState" role="status" style="font-weight:600">Načítám bránu projektů…</p>
  <div class="opsummary" id="gatewaySummary" hidden></div>
  <h3>Projekty</h3>
  <div id="gatewayProjects"></div>
  <p class="muted" id="gatewayHealthLine"></p>
  <div class="row"><button type="button" id="gatewayCanToggle" aria-expanded="false">Co brána umí a neumí</button></div>
  <div id="gatewayCanCannot" hidden></div>
  <div class="row">
    <button type="button" class="primary" id="gatewayRefresh">Načíst znovu</button>
    <button type="button" data-goto-global="provoz">Stav služeb a diagnostika</button>
  </div>
</section>

<section class="panel" id="webBox" data-section="web" data-project="sam" hidden>
  <h2>Přehled webu — Bezpečně se Samem</h2>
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
  <h2>Bezpečnost a audit</h2>
  <div data-tabpart="provoz:bezpecnost">
  <h3>Bezpečnostní přehled citlivých přepínačů</h3>
  <div id="sensitiveSummary"></div>
  <div id="sensitiveFeatures"></div>
  <h3>Pravidelné kontroly (heartbeat)</h3>
  <p class="muted">Support tickety, fronta chatu, denní audit VPS,
  noční aktuálnost a zprávy/notifikace. U každé je poslední běh
  s důkazem; ticho přes práh eskaluje Sofii a Kláře.</p>
  <div id="recurringChecks"></div>
  </div>
  <div data-tabpart="provoz:audit provoz:bezpecnost">
  <h3>Audit Controlu</h3>
  <form class="toolbar" id="controlAuditFilter">
    <div class="field"><label for="controlAuditAction">Akce obsahuje</label>
    <input id="controlAuditAction" type="search" placeholder="feature, volunteer, sam…"></div>
    <div class="field"><label for="controlAuditSearch">Hledat</label>
    <input id="controlAuditSearch" type="search" placeholder="Aktér, produkt, detail…"></div>
    <button type="submit" class="primary">Filtrovat</button>
    <button type="button" id="controlAuditExport">Exportovat audit do CSV</button>
  </form>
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
  </div>
</section>

<section class="panel" id="settingsBox" data-section="nastaveni" data-ready="1" hidden>
  <h2>Nastavení</h2>
  <div id="settingsProfileSummary" data-tabpart="provoz:nastaveni"></div>
  <p class="muted">Systém, backend, admin účty a můj účet jako kroky níže.</p>
  <p class="muted">Globální nastavení pro všechny projekty: admin účty, pozvánky, oprávnění k projektům a váš účet. Nový projekt se zakládá v sekci Projekty. Nastavení backendu Bezpečně se Samem je v Licence a klíče › Nastavení backendu projektu Bezpečně se Samem.</p>
  <div id="samSettingsWrap" data-tabpart="provoz:backend provoz:nastaveni" hidden>
  <div id="samBackendPart" data-tabpart="provoz:backend provoz:nastaveni">
  <h3>Nastavení backendu Bezpečně se Samem</h3>
  <p class="muted">Stav konfigurace jen jako „nastaveno / nenastaveno“ — hodnoty tajemství se nikdy nezobrazují. Přepínače funkcí se mění v Licence a klíče › Přepínače funkcí, limity profilů v Licence a klíče › Licence.</p>
  <p id="settingsState" role="status" style="font-weight:600"></p>
  <div id="settingsList"></div>
  </div>
  <div data-tabpart="provoz:nastaveni">
  <h3>Retence</h3>
  <div id="retentionList"></div>
  <div class="row" style="margin-top:12px">
    <button type="button" class="danger" id="purgeBtn">Spustit úklid podle retence</button>
  </div>
  <p class="muted">Úklid smaže jen záznamy po době retence (podněty, tickety, události, audit a další podle pravidel) a zapíše se do auditu. Před spuštěním se zeptá na potvrzení.</p>
  </div>
  </div>
  <div data-tabpart="provoz:nastaveni">
  <h3>Přehled rolí a oprávnění</h3>
  <p class="muted">RBAC a nejmenší přístup jsou výchozí pro všechny projekty. Server oprávnění vynucuje při každém požadavku, ne jen v tomto rozhraní; každá mutace je v auditu.</p>
  <div class="rolesgrid" id="rolesOverview">
    <div class="rolecard"><h4>Neomezený administrátor Controlu</h4><p>Všechny projekty, zakládání, úprava a archivace projektů, pozvánky a oprávnění admin účtů. Posledního neomezeného administrátora nejde omezit.</p></div>
    <div class="rolecard"><h4>Omezený administrátor Controlu</h4><p>Jen přidělené projekty. Bez přiděleného projektu nevidí žádný projekt ani přes API. Nemůže zakládat projekty, zvát účty ani měnit oprávnění.</p></div>
    <div class="rolecard"><h4>Dobrovolník (Bezpečně se Samem)</h4><p>Není administrátor Controlu. Pracovní plocha jen podle role a individuálních oprávnění z backendu Sama; přepínače, licence ani admin účty nevidí. Žádná role neopravňuje ke kontaktu s dítětem.</p></div>
    <div class="rolecard"><h4>Uživatel Bezpečně se Samem</h4><p>Účet dospělého v aplikaci; do Controlu nemá přístup. Dětské profily, hovory ani trezor se v Controlu nezobrazují.</p></div>
  </div>
  </div>
  <div data-tabpart="lide:admin-ucty">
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
  </div>
  <div data-tabpart="provoz:muj-ucet provoz:nastaveni">
  <h3>Můj účet</h3>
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
  <h3>Moje přihlášení</h3>
  <p class="muted">Přihlášení vašeho účtu. Tokeny se nezobrazují; aktuální session je označená.</p>
  <ul class="sessionlist" id="accountSessions"></ul>
  <div class="row" style="margin-top:12px">
    <button type="button" class="danger" id="revokeOtherSessions">Odhlásit ostatní session</button>
    <button type="button" id="logoutAccount">Odhlásit se</button>
  </div>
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
    <div class="row"><button type="button" id="changelogToggle" aria-expanded="false">Zobrazit přehled změn verzí</button></div>
    <div id="changelogBox" hidden></div>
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
<dialog class="palette" id="commandPalette" aria-label="Hledání Ctrl+K: funkce, projekty, úkoly, lidé, nastavení a dokumenty">
  <div class="palette-head">
    <span aria-hidden="true">⌕</span>
    <input id="paletteSearch" type="search" autocomplete="off" placeholder="Hledat funkci, projekt, úkol, člověka…" aria-label="Hledat v Controlu">
    <kbd>Ctrl+K</kbd><kbd>ESC</kbd>
  </div>
  <ul class="searchresults" id="paletteResults" aria-live="polite"></ul>
  <div class="palette-foot">
    <span id="paletteCount">0 výsledků</span>
    <span>↑↓ navigace · Enter vybrat · Esc zavřít</span>
  </div>
</dialog>
<p class="pageid" id="pageId" aria-label="ID stránky">control/uvodni</p>
<nav class="bottomnav" aria-label="Hlavní navigace">
  ${BOTTOM_NAV_HTML}
</nav>
</div>

<script>
${TEXT_FORMAT_CLIENT_JS}
${AI_STATS_CLIENT_JS}

"use strict";
var base = location.pathname.replace(/\\/admin\\/?$/, "/");
var msg = document.getElementById("msg");
var csrfToken = null; // z /v1/admin/session, jen v paměti stránky
var HELP_TOPICS = ${JSON.stringify(HELP_TOPICS)};
var ROZVRZENI = ${ROZVRZENI_JSON};
var CHANGELOG = ${JSON.stringify(CHANGELOG)};

function setMsg(text, cls) { msg.textContent = text; msg.className = cls || ""; }
function setSectionMsg(id, text, cls) { setMsg(text, cls); var s = document.getElementById(id); if (s) { s.textContent = text; s.className = cls || ""; } }
// Davka E: timeout pro api() (stejny vzor jako
// prihlaseni 1.22.96, ale vlastni kopie pro ADMIN_HTML).
function fetchSTimeoutem(url, opts) {
  var ctrl = ("AbortController" in window) ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
  var o = {}; for (var k in opts) o[k] = opts[k];
  if (ctrl) o.signal = ctrl.signal;
  return fetch(url, o).then(function (r) {
    if (timer) clearTimeout(timer); return r;
  }, function (e) {
    if (timer) clearTimeout(timer); throw e;
  });
}
function jeTimeout(e) { return e && (e.name === "AbortError" || e.name === "TimeoutError"); }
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
  // Davka E (Tomáš 19295): bez timeoutu viselo
  // "Načítám…" donekonečna, když server neodpověděl.
  // 20 s jako u přihlášení, pak lidská chyba.
  return fetchSTimeoutem(base + path, options).then(function (r) {
    return r.json().catch(function () { return { ok: false, error: "bad_response" }; })
      .then(function (data) {
        if (!r.ok || !data.ok) {
          var e = new Error(data.error || ("HTTP " + r.status));
          e.status = r.status; e.data = data;
          throw e;
        }
        return data;
      });
  }).catch(function (e) {
    if (jeTimeout(e)) {
      var t = new Error("Server neodpovídá. Zkontroluj připojení a zkus Obnovit stav.");
      t.timeout = true; throw t;
    }
    throw e;
  });
}
function el(tag, text, cls) { var n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
function fmtDate(iso) { return iso ? new Date(iso).toLocaleString("cs-CZ") : "—"; }
// Schránka čtivá pro lidi (Klára 703, Jiří 24. 12. 2026
// 22:16): žádná technická id v hlavním textu, jména a lidské
// věty, technický detail jen v „Podrobnosti pro správce“.
var MB_NAMES = {
  "agent:sofie": "Sofie", "sofie": "Sofie",
  "hlavni-ai": "Sofie", "agent:hlavni-ai": "Sofie",
  "sofie@tatovacesta.cz": "Sofie",
  "agent:druha-kolegyne-vsechny-projekty-muse": "Klára",
  "druha-kolegyne-vsechny-projekty-muse": "Klára",
  "druha-kolegyne": "Klára",
  "zastupkyne-sofie": "Klára",
  "agent:zastupkyne-sofie": "Klára", "agent:druha-kolegyne": "Klára",
  "agent:dobrovolnik-podpora-vsechny-projekty-muse": "Tomáš",
  "dobrovolnik-podpora-vsechny-projekty-muse": "Tomáš",
  "agent:tomas": "Tomáš", "tomas": "Tomáš",
  "tester-zarizeni": "Tomáš", "agent:tester-zarizeni": "Tomáš",
  "sarji@seznam.cz": "Jiří", "jirisar@tatovacesta.cz": "Jiří",
  "mallfuriionn@gmail.com": "Jiří",
  "jiri": "Jiří", "agent:jiri": "Jiří",
  "system:synthesis-control": "Control", "system": "Control"
};
function mbName(actor, fallbackName) {
  if (!actor) {
    return fallbackName &&
      !/^(agent:|.*-muse$|.*@)/.test(fallbackName) &&
      fallbackName.indexOf("-") < 0 ? fallbackName : "—";
  }
  var raw = String(actor);
  if (MB_NAMES[raw]) return MB_NAMES[raw];
  var bare = raw.replace(/^(agent|human|user):/, "");
  if (MB_NAMES[bare]) return MB_NAMES[bare];
  var low = bare.toLowerCase();
  if (low.indexOf("kolegyne") >= 0 || low.indexOf("klara") >= 0) return "Klára";
  if (low.indexOf("sofie") >= 0 || low.indexOf("hlavni-ai") >= 0) return "Sofie";
  if (low.indexOf("tomas") >= 0 || low.indexOf("tester") >= 0) return "Tomáš";
  if (low.indexOf("jiri") >= 0 || low.indexOf("sarji") >= 0) return "Jiří";
  if (fallbackName && !/^(agent:|.*-muse$|.*@)/.test(fallbackName) &&
      fallbackName.indexOf("-") < 0) return fallbackName;
  if (low.indexOf("@") >= 0) return "Kolega";
  if (/-muse$/.test(bare) || bare.indexOf("-") >= 0 ||
      bare.indexOf("_") >= 0) return "Kolega";
  return bare.charAt(0).toUpperCase() + bare.slice(1);
}
function mbTokenName(tokenId) {
  var list = (typeof agentTokensCache !== "undefined" &&
    agentTokensCache) || [];
  for (var i = 0; i < list.length; i++) {
    if (Number(list[i].id) === Number(tokenId)) {
      return mbName(list[i].name, list[i].roleLabel);
    }
  }
  return null;
}
function mbGenitive(name) {
  var gen = { "Klára": "Kláry", "Sofie": "Sofie",
    "Tomáš": "Tomáše", "Jiří": "Jiřího", "Karel": "Karla",
    "Bára": "Báry" };
  return gen[name] || name;
}
function mbFrom(actor, fallbackName) {
  return "od " + mbGenitive(mbName(actor, fallbackName));
}
function mbRecipientAcc(m) {
  var name = mbRecipient(m);
  var acc = { "Klára": "Kláru", "Sofie": "Sofii",
    "Tomáš": "Tomáše", "Jiří": "Jiřího" };
  return acc[name] || name;
}
function mbRecipient(m) {
  if (!m) return "—";
  if (m.recipientName) return mbName(null, m.recipientName);
  if (m.recipientTokenId != null) {
    return mbTokenName(m.recipientTokenId) || "Kolega";
  }
  if (m.recipientRole) return mbName(m.recipientRole);
  if (m.recipientEmail) return mbName(m.recipientEmail);
  if (m.recipientSubjectId) return "Kolega";
  return "—";
}
var MB_STATES = {
  novy: "NOVÝ", zadano: "ZADÁNO", doruceno: "DORUČENO",
  precteno: "PŘEČTENO", prijato: "PŘIJATO", prevzaty: "PŘEVZATÝ",
  pracuje: "PRACUJE NA TOM", bezi: "BĚŽÍ", ceka: "ČEKÁ",
  bloker: "BLOKÉR", hotovo: "HOTOVO", overeno: "OVĚŘENO",
  uzavreno: "UZAVŘENO", zruseno: "ZRUŠENO", info: "INFORMACE",
  answered: "ODPOVĚZENO", delivered: "DORUČENO",
  read: "PŘEČTENO", closed: "UZAVŘENO", new: "NOVÁ",
  expired: "VYPRŠELÁ", active: "AKTIVNÍ", revoked: "ODVOLANÁ",
  pending: "ČEKÁ NA SCHVÁLENÍ", approved: "SCHVÁLENO",
  rejected: "ZAMÍTNUTO", verified: "OVĚŘENO",
  not_verified: "ZATÍM NEOVĚŘENO"
};
function mbState(state) {
  return MB_STATES[String(state || "").toLowerCase()] || "—";
}
function mbType(type, fallback) {
  var labels = { zadani: "ZADÁNÍ", prevzeti: "PŘEVZETÍ",
    vysledek: "VÝSLEDEK", bloker: "BLOKÉR", otazka: "OTÁZKA",
    info: "INFORMACE", message: "ZPRÁVA" };
  return labels[String(type || "").toLowerCase()] ||
    (fallback && fallback.indexOf("-") < 0 ? fallback : "ZPRÁVA");
}
function mbPriority(priority) {
  return { low: "nízká", normal: "běžná", high: "vysoká" }[
    String(priority || "").toLowerCase()] || "běžná";
}
function mbVerification(state) {
  var labels = { verified: "ověřeno",
    not_verified: "zatím neověřeno",
    local_tested: "ověřeno lokálně",
    deployed_verified: "ověřeno po nasazení",
    production_verified: "ověřeno v provozu" };
  return labels[String(state || "").toLowerCase()] ||
    "zatím neověřeno";
}
function mbCzech(text) {
  var out = String(text == null ? "" : text);
  var pairs = [
    [/\\bCEKA\\b/g, "ČEKÁ"], [/\\bCeka\\b/g, "Čeká"],
    [/\\bceka\\b/g, "čeká"], [/\\bBLOKER\\b/g, "BLOKÉR"],
    [/brana tajemstvi/g, "brána tajemství"],
    [/branu tajemstvi/g, "bránu tajemství"],
    [/brana\\b/g, "brána"], [/branu\\b/g, "bránu"],
    [/tajemstvi/g, "tajemství"],
    [/dalsi krok/g, "další krok"], [/nasazeni/g, "nasazení"],
    [/pristupy/g, "přístupy"], [/overeni/g, "ověření"],
    [/zprava/g, "zpráva"], [/schranka/g, "schránka"],
    [/NOT_VERIFIED/g, "zatím neověřeno"],
    [/agent:druha-kolegyne-vsechny-projekty-muse/g, "Klára"],
    [/agent:sofie/g, "Sofie"], [/agent:tomas/g, "Tomáš"],
    [/sofie-jiriho-jmenem/g, "Sofie jedná Jiřího jménem"]
  ];
  pairs.forEach(function (pair) {
    out = out.replace(pair[0], pair[1]);
  });
  return out;
}
function mbAuthSentence(a) {
  if (!a) return "";
  var parts = [];
  if (a.createdBy) parts.push("Zadal(a) " + mbName(a.createdBy));
  if (a.authorizedBy &&
      mbName(a.authorizedBy) !== mbName(a.createdBy)) {
    parts.push("pověřil(a) " + mbName(a.authorizedBy));
  }
  if (a.authorizationBasis === "sofie-jiriho-jmenem") {
    parts.push("Sofie jedná Jiřího jménem");
  } else if (a.authorizationBasis === "jiri-osobne") {
    parts.push("schválil Jiří osobně");
  }
  if (a.approvedBy) {
    parts.push("bránu schválil(a) " + mbName(a.approvedBy));
  }
  return parts.join(" · ");
}
function mbEsc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function mbFormatBody(body) {
  var text = String(body == null ? "" : body)
    .replace(/https?:\\/\\/[^\\s)]*\\/attachments\\/\\d+[^\\s)]*/g, "")
    .replace(/\\battachment\\s*(id\\s*)?\\d+\\b/gi, "příloha")
    .replace(/\\bpříloha\\s+(id\\s*)?\\d+\\b/gi, "příloha");
  var box = el("div", null, "message-body text-body");
  box.innerHTML = formatTextHtml(text);
  return box;
}
function mbTechDetails(lines) {
  var details = el("details", null, "tech");
  details.appendChild(el("summary", "Podrobnosti pro správce"));
  lines.filter(Boolean).forEach(function (line) {
    var row = el("div");
    row.appendChild(el("code", line));
    details.appendChild(row);
  });
  return details;
}
function mbDedupeTimeline(events) {
  var seen = {}; var out = [];
  (events || []).forEach(function (e) {
    var key = e.at + "|" + e.kind + "|" + (e.actor || "") +
      "|" + (e.messageId || "");
    if (seen[key]) return;
    seen[key] = true; out.push(e);
  });
  return out;
}


// Časová osa lidsky (Jiří 24. 12. 2026 22:20): věty se
// jmény, stručný čas, duplicitní kroky sloučené.
function mbCleanNote(note, subject) {
  var t = mbCzech(String(note || ""))
    .replace(/BEZPECNE_SE_SAMEM|TATA_MA_PRAVO|MATEMATIKA_SE_SAMEM|PIKTOS|PRVNI_POMOC_SE_SAMEM|SAMOVY_MINIHY|CTENI_SE_SAMEM|RODINNY_KALENDAR|SYNTHESIS_KOLEBKA|SAMUV_SVET_KOLEM_NAS/g, "")
    .replace(/agent:[a-z0-9-]+/gi, function (m) { return mbName(m); })
    .replace(/\\s+/g, " ").trim();
  if (subject) {
    var strip = function (x) {
      return String(x).replace(/^(ZADÁNÍ|VÝSLEDEK|INFO):\\s*/, "");
    };
    if (strip(t) === strip(subject)) return "";
  }
  return t;
}
function mbShortDate(iso) {
  if (!iso) return "—";
  var d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  return d.getDate() + ". " + (d.getMonth() + 1) + ". " +
    pad(d.getHours()) + ":" + pad(d.getMinutes());
}
function mbVerb(name, key) {
  var fem = name === "Sofie" || name === "Klára";
  var masc = name === "Tomáš" || name === "Jiří";
  if (!fem && !masc) return key + "(a)";
  return key + (fem ? "a" : "");
}
function mbTimelineSentence(e, recipient, subject) {
  var who = e.actor ? mbName(e.actor) : null;
  var note = mbCleanNote(e.note, subject);
  var kind = String(e.kind || e.event || "").toLowerCase();
  var dative = { "Klára": "Kláře", "Sofie": "Sofii",
    "Tomáš": "Tomášovi", "Jiří": "Jiřímu" };
  if (kind === "zadano" || kind === "novy") {
    return who ? who + " " + mbVerb(who, "zadal") + " úkol" +
      (recipient && recipient !== who
        ? " " + (dative[recipient] || recipient) : "")
      : "Úkol byl zadán";
  }
  if (kind === "doruceno") return "Zpráva byla doručena";
  if (kind === "precteno") return "Zpráva byla přečtena";
  if (kind === "prijato" || kind === "prevzaty") {
    return who ? who + " si úkol " + mbVerb(who, "převzal")
      : "Úkol byl převzat";
  }
  if (kind === "pracuje" || kind === "bezi") {
    return (who ? who + " na úkolu pracuje"
      : "Na úkolu se pracuje") + (note ? " – " + note : "");
  }
  if (kind === "vysledek") {
    return who ? who + " " + mbVerb(who, "poslal") + " výsledek"
      : "Výsledek byl poslán";
  }
  if (kind === "bloker") {
    return (who ? who + " " + mbVerb(who, "narazil") + " na blokér"
      : "Narazilo se na blokér") + (note ? " – " + note : "");
  }
  if (kind === "ceka") {
    return note ? "Čeká se: " + note : "Čeká se na další krok";
  }
  if (kind === "hotovo") return "Úkol je hotový";
  if (kind === "overeno") return "Výsledek je ověřený";
  if (kind === "uzavreno") return "Úkol byl uzavřen";
  if (kind === "zruseno") return "Úkol byl zrušen";
  if (kind === "info") {
    return note || (who ? "Informace od " + mbGenitive(who) : "Informace");
  }
  var label = mbCzech(e.label || mbState(kind));
  return (who ? label + " – " + who : label) +
    (note ? ": " + note : "");
}
function mbHumanTimeline(events, recipient, subject) {
  var rows = mbDedupeTimeline(events);
  var hasZadano = rows.some(function (r) {
    return String(r.kind || "").toLowerCase() === "zadano";
  });
  var out = []; var delivery = null;
  function flush() {
    if (delivery) { out.push(delivery); delivery = null; }
  }
  rows.forEach(function (e) {
    var kind = String(e.kind || e.event || "").toLowerCase();
    if (kind === "doruceno" || kind === "precteno") {
      if (!delivery) {
        delivery = { at: e.at, text: kind === "precteno"
          ? "Zpráva byla doručena a přečtena"
          : "Zpráva byla doručena" };
      } else if (kind === "precteno") {
        delivery.text = "Zpráva byla doručena a přečtena";
        delivery.at = e.at;
      }
      return;
    }
    if (kind === "zadani" && hasZadano) return;
    flush();
    var text = mbTimelineSentence(e, recipient, subject);
    var last = out[out.length - 1];
    if (last && last.text === text) return;
    out.push({ at: e.at, text: text });
  });
  flush();
  return out;
}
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
    "Vnitřní stav: " + (prod.status === "archived" ? "Archivovaný" : prod.status === "prepared" ? "Připravujeme" : "Aktivní"),
    "muted"));
  box.appendChild(el("p", ROZVRZENI.publicStateExplanation, "muted"));
  box.appendChild(publicStateControl(prod));
}
function renderOverview(o) {
  // Přehled projektu se plní jen uvnitř projektu; v globálním
  // prostředí se data zapamatovaného projektu ani nenačítají
  // do skrytých panelů.
  if (!screenProjectId()) {
    document.getElementById("overview").dataset.ready = "1";
    showCategory(currentCategory, true);
    return;
  }
  // Přehled je přehled vybraného projektu, ne všech dohromady.
  var mine = ((o && o.byProduct) || []).filter(function (r) {
    return r.productId === currentProject;
  })[0] || {};
  var cards = document.getElementById("cards");
  cards.textContent = "";
  var countPairs = [["Instalací celkem", mine.installationsTotal],
   ["Aktivních za 30 dní", mine.installationsActive30d],
   ["Zneplatněných", mine.revoked]]
    .filter(function (pair) { return Number(pair[1]) > 0; });
  if (!countPairs.length) {
    cards.appendChild(el("p", "Zatím žádné instalace.", "muted"));
  }
  countPairs.forEach(function (pair) {
    var card = el("div", null, "card");
    card.appendChild(el("b", String(pair[1] == null ? "—" : pair[1])));
    card.appendChild(el("span", pair[0]));
    cards.appendChild(card);
  });
  renderProjectSummary();
  renderProjectAdmin();
  renderProjectGroups();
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
var projectView = "vse";
var projectPage = 1;
var projectSelected = {};
function projectAttentionIds() {
  var ids = {};
  try {
    attentionItems().forEach(function (i) { if (i.projectId) ids[i.projectId] = true; });
  } catch (e) {}
  return ids;
}
function renderProjectTable(visible, statsById) {
  var body = document.getElementById("projectTableBody");
  var pager = document.getElementById("projectPagination");
  if (!body || !pager) return;
  body.textContent = ""; pager.textContent = "";
  var perPage = 10;
  var pages = Math.max(1, Math.ceil(visible.length / perPage));
  var tableWrap = document.getElementById("projectTableWrap");
  var tableToggle = document.getElementById("projectTableToggle");
  if (tableWrap && products.length > 12 && tableWrap.hidden &&
      !(tableToggle && tableToggle.dataset.userClosed)) {
    tableWrap.hidden = false;
    if (tableToggle) tableToggle.setAttribute("aria-expanded", "true");
  }
  pager.hidden = pages <= 1;
  if (projectPage > pages) projectPage = pages;
  var slice = visible.slice((projectPage - 1) * perPage, projectPage * perPage);
  slice.forEach(function (prod) {
    var stats = statsById[prod.productId] || {};
    var on = (prod.features || []).filter(function (x) { return x.enabled; }).length;
    var tr = el("tr");
    var tdCheck = el("td");
    var check = document.createElement("input");
    check.type = "checkbox";
    check.checked = Boolean(projectSelected[prod.productId]);
    check.setAttribute("aria-label", "Vybrat projekt " + prod.name + " pro hromadnou akci");
    check.addEventListener("change", function () {
      if (check.checked) projectSelected[prod.productId] = true;
      else delete projectSelected[prod.productId];
      renderBulkState();
    });
    tdCheck.appendChild(check); tr.appendChild(tdCheck);
    var tdName = el("td");
    tdName.appendChild(el("b", prod.name));
    tdName.appendChild(el("div", prod.productId, "muted"));
    tr.appendChild(tdName);
    tr.appendChild(el("td", prod.status === "archived" ? "archivovaný" :
      prod.status === "prepared" ? "připravujeme" : "aktivní"));
    tr.appendChild(el("td", String(stats.installationsTotal == null ? "—" : stats.installationsTotal)));
    tr.appendChild(el("td", on + "/" + (prod.features || []).length));
    tr.appendChild(el("td", connectionState(stats).label));
    var tdAct = el("td");
    var row = el("div", null, "row");
    var open = el("button", prod.status === "archived" ? "Archivovaný" : "Otevřít", "primary");
    open.type = "button"; open.disabled = prod.status === "archived";
    if (open.disabled) open.title = "Archivovaný projekt nejde otevřít; obnovení je v detailu.";
    open.addEventListener("click", function () { openProject(prod.productId); });
    row.appendChild(open);
    row.appendChild(detailButton("Detail", function () { openProjectDetail(prod); }));
    tdAct.appendChild(row); tr.appendChild(tdAct);
    body.appendChild(tr);
  });
  if (!slice.length) {
    var tr2 = el("tr");
    var td2 = el("td", "Žádný projekt neodpovídá pohledu a hledání.");
    td2.colSpan = 7; tr2.appendChild(td2); body.appendChild(tr2);
  }
  var prev = el("button", "← Předchozí"); prev.type = "button";
  prev.disabled = projectPage <= 1;
  prev.addEventListener("click", function () { projectPage--; renderProjectCards(); });
  var next = el("button", "Další →"); next.type = "button";
  next.disabled = projectPage >= pages;
  next.addEventListener("click", function () { projectPage++; renderProjectCards(); });
  pager.appendChild(prev);
  pager.appendChild(el("span", "Stránka " + projectPage + " z " + pages +
    " · projektů " + visible.length));
  pager.appendChild(next);
  renderBulkState();
}
function renderBulkState() {
  var state = document.getElementById("projectBulkState");
  var btn = document.getElementById("projectBulkPreview");
  var count = Object.keys(projectSelected).length;
  if (state) {
    state.textContent = ownScope !== "all"
      ? "Hromadné akce smí jen neomezený administrátor; váš účet je omezený, proto jsou vypnuté."
      : count ? "Vybráno projektů: " + count + "."
      : "Hromadné akce: zaškrtněte projekty.";
  }
  if (btn) {
    btn.disabled = ownScope !== "all" || !count;
    btn.title = ownScope !== "all"
      ? "Hromadné akce smí jen neomezený administrátor." : "";
  }
}
// Úvodní stránka podle SiD (1.20.62) + veřejný stav projektu.
function publicStateOf(prod) {
  var entry = directoryEntries.filter(function (e) {
    return e.productId === prod.productId;
  })[0];
  var state = (entry && entry.visibility) || prod.publicState || "hidden";
  return ["public", "paused"].includes(state) ? state : "hidden";
}
function publicStateLabel(state) {
  var found = (ROZVRZENI.publicStates || []).filter(function (x) {
    return x.id === state;
  })[0];
  return found ? found.label : "Skrytá";
}
function setPublicState(slug, state, name, after) {
  if (!slug) { setMsg("Projekt zatím nemá kartu katalogu.", "warn"); return; }
  var label = publicStateLabel(state);
  if (!window.confirm("Změnit veřejný stav projektu " + name +
      " na „" + label + "“? " +
      (state === "public"
        ? "Bude vidět a půjde otevřít v katalogu, Službách Synthesis, embedu i veřejném API."
        : state === "paused"
        ? "Bude veřejně vidět šedě a neklikací, jen s varováním, že není dostupný."
        : "Nebude vidět nikde veřejně; v Controlu zůstává."))) return;
  api("v1/admin/project-directory/" + encodeURIComponent(slug), {
    method: "PATCH",
    body: JSON.stringify({ visibility: state, confirm: true }),
  }).then(function () {
    setMsg("Veřejný stav projektu " + name + ": " + label + ".", "ok");
    loadDirectory();
    if (after) after();
    load();
  }).catch(function (e) {
    setMsg("Změna veřejného stavu se nezdařila: " +
      ((e.data && e.data.message) || e.message), "err");
  });
}
function publicStateControl(prod) {
  var wrap = el("div", null, "pubstate");
  wrap.appendChild(el("span", "Veřejný stav:", "publabel"));
  var entry = directoryEntries.filter(function (e) {
    return e.productId === prod.productId;
  })[0];
  var slug = (entry && entry.slug) || prod.directorySlug || "";
  var current = publicStateOf(prod);
  (ROZVRZENI.publicStates || []).forEach(function (st) {
    var b = el("button", st.label);
    b.type = "button";
    b.dataset.publicState = st.id;
    b.setAttribute("aria-pressed", st.id === current ? "true" : "false");
    b.disabled = ownScope !== "all" || !slug;
    if (ownScope !== "all") {
      b.title = "Veřejný stav mění jen neomezený administrátor člověk.";
    }
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (st.id !== current) setPublicState(slug, st.id, prod.name);
    });
    wrap.appendChild(b);
  });
  return wrap;
}
var sidCategoryOpen = null;
function renderSidHome() {
  var grid = document.getElementById("sidGrid");
  if (!grid) return;
  grid.textContent = "";
  var order = ROZVRZENI.homeOrder || [];
  var tiles = ROZVRZENI.projectTiles || {};
  var categories = [
    { id: "sam", label: "Sam", icon: "Sam",
      sub: "Projekty se Samem · vyber projekt",
      note: "projektů se Samem",
      ids: ROZVRZENI.samCategory || [],
      bg: "linear-gradient(135deg,#0b7a55,#37b24d)" },
    { id: "spolecny", label: "Společné projekty",
      icon: "Sp", sub: "Patří víc projektům · vyber projekt",
      note: "patří víc projektům",
      ids: ROZVRZENI.sharedProjects || [],
      bg: "linear-gradient(135deg,#0c8599,#3bc9db)" },
  ];
  var list = products.filter(function (p) {
    return p.status !== "archived";
  }).slice().sort(function (a, b) {
    var ra = order.indexOf(a.productId), rb = order.indexOf(b.productId);
    return (ra < 0 ? 999 : ra) - (rb < 0 ? 999 : rb) ||
      String(a.name).localeCompare(String(b.name), "cs");
  });
  categories.forEach(function (c) {
    c.projects = list.filter(function (p) {
      return c.ids.indexOf(p.productId) >= 0;
    });
  });
  var openCat = categories.filter(function (c) {
    return c.id === sidCategoryOpen && c.projects.length;
  })[0] || null;
  if (!openCat) sidCategoryOpen = null;
  var title = document.getElementById("sidHomeTitle");
  var sub = document.getElementById("sidHomeSub");
  var back = document.getElementById("sidSamBack");
  if (title) title.textContent = openCat ? openCat.label : "Projekty";
  if (sub) sub.textContent = openCat ? openCat.sub
    : "Synthesis Control · vyber projekt";
  if (back) {
    back.hidden = !openCat;
    back.onclick = function () {
      sidCategoryOpen = null; renderSidHome();
    };
  }
  function projectTile(prod) {
    var state = publicStateOf(prod);
    var tile = tiles[prod.productId] || ["◆",
      "linear-gradient(135deg,#0757c9,#00b8a9)"];
    var b = el("button", null, "sidtile" +
      (prod.status === "prepared" ? " prepared" : "") +
      (state === "paused" ? " paused" : ""));
    b.type = "button";
    b.dataset.projectTile = prod.productId;
    b.setAttribute("aria-label", "Otevřít projekt " + prod.name);
    var icon = el("span", tile[0], "sidicon");
    icon.style.background = tile[1];
    icon.setAttribute("aria-hidden", "true");
    b.appendChild(icon);
    b.appendChild(el("span", prod.name, "sidname"));
    var state2 = state === "paused" ? "Pozastavená"
      : prod.status === "prepared" ? "připravujeme" : "";
    if (state2) b.appendChild(el("span", state2, "sidstate"));
    b.addEventListener("click", function () {
      openProject(prod.productId, "projekty/projekt");
    });
    return b;
  }
  if (!list.length) {
    grid.appendChild(el("p", "Načítám projekty…", "muted"));
  } else if (openCat) {
    openCat.projects.forEach(function (prod) {
      grid.appendChild(projectTile(prod));
    });
  } else {
    var catOf = function (p) {
      var found = categories.filter(function (c) {
        return c.ids.indexOf(p.productId) >= 0;
      })[0];
      return found ? found.id : null;
    };
    var rankOf = function (p) {
      if (p.productId === "TATA_MA_PRAVO") return 0;
      var c = catOf(p);
      return c === "sam" ? 1 : c === "spolecny" ? 2 : 3;
    };
    var placed = {};
    list.slice().sort(function (a, b) {
      return rankOf(a) - rankOf(b);
    }).forEach(function (prod) {
      var catId = catOf(prod);
      if (catId) {
        if (placed[catId]) return;
        placed[catId] = true;
        var cat = categories.filter(function (c) {
          return c.id === catId;
        })[0];
        if (!cat.projects.length) return;
        var b = el("button", null, "sidtile");
        b.type = "button";
        b.dataset.categoryTile = cat.id;
        b.setAttribute("aria-label",
          "Otevřít kategorii " + cat.label);
        var icon = el("span", cat.icon, "sidicon");
        icon.style.background = cat.bg;
        icon.setAttribute("aria-hidden", "true");
        b.appendChild(icon);
        b.appendChild(el("span", cat.label, "sidname"));
        b.appendChild(el("span",
          cat.id === "sam"
            ? cat.projects.length + " " + cat.note
            : cat.note, "sidstate"));
        b.addEventListener("click", function () {
          sidCategoryOpen = cat.id; renderSidHome();
          window.scrollTo(0, 0);
        });
        grid.appendChild(b);
        return;
      }
      grid.appendChild(projectTile(prod));
    });
  }
  // Samostatné funkce na úvodní stránce (Jiří 24. 12. 2026
  // 22:53): schránka a Wiki jako vlastní karty s počty,
  // jeden ťuk. Podle role: když API funkci odmítne, karta
  // se skryje. V kategorii projektů se karty neukazují.
  var fnBox = document.getElementById("sidFunctions");
  if (fnBox) {
    fnBox.hidden = Boolean(openCat);
    if (!fnBox.dataset.ready) {
      fnBox.dataset.ready = "1";
      var mbCard = document.getElementById("sidMailboxCard");
      var wikiCard = document.getElementById("sidWikiCard");
      var sofieAiCard = document.getElementById("sidSofieAiCard");
      if (sofieAiCard) sofieAiCard.addEventListener("click", function () {
        showCategory("prehled", false, "sofie-ai");
        window.scrollTo(0, 0);
        loadSofieAi();
      });
      var sofieAiBack = document.getElementById("sofieAiBack");
      if (sofieAiBack) sofieAiBack.addEventListener("click", function () {
        showCategory("prehled", false, "");
        window.scrollTo(0, 0);
      });
      // RBAC: kartu vidí jen ten, komu server dovolí AI statistiky
      // (stejná brána jako ostatní AI karty); panel sám data neukazuje.
      api("v1/admin/stats/ai").catch(function () {
        if (sofieAiCard) { sofieAiCard.hidden = true;
          sofieAiCard.dataset.roleHidden = "1"; }
      });
      var aiCard = document.getElementById("sidAiStatsCard");
      if (aiCard) aiCard.addEventListener("click", function () {
        showCategory("prehled", false, "statistiky-ai");
        window.scrollTo(0, 0);
        loadAiStats();
      });
      var lojzaCard = document.getElementById("sidLojzaCard");
      if (lojzaCard) lojzaCard.addEventListener("click", function () {
        showCategory("prehled", false, "lojza");
        window.scrollTo(0, 0);
        loadLojza();
      });
      var lojzaBack = document.getElementById("lojzaBack");
      if (lojzaBack) lojzaBack.addEventListener("click", function () {
        showCategory("prehled", false, "");
        window.scrollTo(0, 0);
      });
      api("v1/admin/lojza").then(function (data) {
        var l = data.lojza || {}; var c = l.counts || {};
        var el = document.getElementById("sidLojzaCount");
        if (el) el.textContent = (l.enabled ? "běží" : "vypnutý") +
          " · přiřazeno " + (c.prirazeno || 0) +
          " · zavřeno při problému " + (c.cekaBrana || 0) +
          " · Wiki k doplnění " + (c.wikiKDoplneni || 0);
      }).catch(function () {
        if (lojzaCard) { lojzaCard.hidden = true;
          lojzaCard.dataset.roleHidden = "1"; }
      });
      var engCard = document.getElementById("sidEngineeringCard");
      if (engCard) engCard.addEventListener("click", function () {
        showCategory("prehled", false, "engineering");
        window.scrollTo(0, 0);
        loadEngineering();
      });
      var engBack = document.getElementById("engineeringBack");
      if (engBack) engBack.addEventListener("click", function () {
        showCategory("prehled", false, "");
        window.scrollTo(0, 0);
      });
      api("v1/admin/engineering").then(function (data) {
        var areas = (data.engineering && data.engineering.areas) || [];
        var open = areas.reduce(function (n, a) {
          return n + (a.open || 0); }, 0);
        var c = document.getElementById("sidEngineeringCount");
        if (c) c.textContent = areas.length + " oblastí · " +
          open + " otevřených položek";
      }).catch(function () {
        if (engCard) { engCard.hidden = true; engCard.dataset.roleHidden = "1"; }
      });
      var aiBack = document.getElementById("aiStatsBack");
      if (aiBack) aiBack.addEventListener("click", function () {
        showCategory("prehled", false, "");
        window.scrollTo(0, 0);
      });
      api("v1/admin/stats/ai").then(function (data) {
        var rows = (data.stats && data.stats.rows) || [];
        var total = rows.reduce(function (n, r) {
          return n + (r.count || 0); }, 0);
        var c = document.getElementById("sidAiStatsCount");
        if (c) c.textContent = total + " doložených úspěchů · " +
          rows.map(function (r) {
            return r.name + " " + r.count; }).join(" · ");
      }).catch(function () {
        if (aiCard) { aiCard.hidden = true; aiCard.dataset.roleHidden = "1"; }
      });
      if (mbCard) mbCard.addEventListener("click", function () {
        window.__bottomTasks = false;
        showCategory("lide", false, "schranka");
        window.scrollTo(0, 0);
      });
      if (wikiCard) wikiCard.addEventListener("click", function () {
        window.location.assign("/wiki");
      });
      api("v1/admin/agent-messages").then(function (data) {
        mailboxPermissions = data.mailboxPermissions || null;
        mailboxUnread = data.unreadCounts || {};
        renderMailboxPartTabs();
        var threads = data.threads || [];
        var open = threads.length
          ? threads.filter(function (t) { return t.open; }).length
          : (data.messages || []).filter(function (m) {
              return m.threadOpen !== false &&
                m.status !== "closed"; }).length;
        var c = document.getElementById("sidMailboxCount");
        var part = portalMode === "ai" ? "ai" : "lide";
        var unread = mailboxUnread[part];
        if (c) c.textContent = open + " otevřených úkolů" +
          (unread ? " · " + unread + " nepřečtených (" +
            (part === "ai" ? "Pro AI" : "Pro lidi") + ")" : "");
      }).catch(function () {
        if (mbCard) { mbCard.hidden = true; mbCard.dataset.roleHidden = "1"; }
      });
      api("v1/wiki/categories").then(function (data) {
        var c = document.getElementById("sidWikiCount");
        if (c) c.textContent = (data.total || 0) + " článků";
      }).catch(function () {
        if (wikiCard) { wikiCard.hidden = true; wikiCard.dataset.roleHidden = "1"; }
      });
    }
  }
  var badge = document.getElementById("sidGlobalBadge");
  if (badge) {
    var waiting = attentionTotal() + (gatesPendingCount || 0);
    badge.hidden = !waiting;
    badge.textContent = waiting ? waiting + " čeká" : "";
  }
  // Profil bez zástupné identity (nález 1.22.90): pilulky
  // skryté jako skeleton, dokud není známý skutečný účet.
  var email = document.getElementById("accountEmail");
  var nameEl = document.getElementById("sidProfileName");
  var roleEl = document.getElementById("sidProfileRole");
  if (email && nameEl && email.textContent && email.textContent !== "…") {
    nameEl.textContent = email.textContent;
    var av = document.getElementById("sidAvatar");
    if (av) { av.textContent = email.textContent.slice(0, 2).toUpperCase();
      av.classList.remove("skeleton"); }
    if (roleEl) roleEl.textContent = ownScope === "all"
      ? "majitel / neomezený admin"
      : "člen týmu / dobrovolník · moje projekty";
    ["newProfileBtn", "sidProfileBtn"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) { b.hidden = false; b.removeAttribute("aria-busy");
        b.classList.remove("profile-loading"); }
    });
    var nAv = document.getElementById("newAvatar");
    if (nAv) nAv.classList.remove("skeleton");
    var nName = document.getElementById("newProfileName");
    if (nName) nName.textContent = email.textContent;
    var nRole = document.getElementById("newProfileRole");
    if (nRole && roleEl) nRole.textContent = roleEl.textContent;
    if (nAv) nAv.textContent = email.textContent.slice(0, 2).toUpperCase();
  }
}
var aiStatsTimer = null;
function loadSofieAi() {
  var mount = document.getElementById("sofieAiMount");
  if (!mount || mount.dataset.ready) return;
  mount.dataset.ready = "1";
  var areas = (ROZVRZENI.sofieAiAreas) || [];
  mount.innerHTML = areas.map(function (a) {
    var main = a.href
      ? '<a class="btn" href="' + a.href + '">Otevřít v Controlu</a>'
      : (a.section
        ? '<button type="button" class="btn" data-sofie-section="' + a.section +
          '" data-sofie-tab="' + a.tab + '">Otevřít v Controlu</button>'
        : "");
    var tata = a.tataPath
      ? ' <a class="btn" href="https://tatovacesta.cz' + a.tataPath +
        '">Zatím v Tátovi ↗</a>'
      : "";
    return '<div class="menu-card"><h3>' + a.label + '</h3>' +
      '<p class="muted">' + a.note + '</p><p>' + main + tata + '</p></div>';
  }).join("");
  mount.querySelectorAll("[data-sofie-section]").forEach(function (b) {
    b.addEventListener("click", function () {
      showCategory(b.dataset.sofieSection, false, b.dataset.sofieTab);
      window.scrollTo(0, 0);
      if (b.dataset.sofieTab === "statistiky-ai") loadAiStats();
      if (b.dataset.sofieTab === "lojza") loadLojza();
    });
  });
}
function loadAiStats() {
  var mount = document.getElementById("aiStatsMount");
  if (!mount) return;
  var tick = function () {
    api("v1/admin/stats/ai").then(function (data) {
      mount.innerHTML = renderTable(data.stats, {
        wikiHref: "/wiki",
        updatedAt: new Date(data.updatedAt || Date.now()) });
    }).catch(function () {
      if (!mount.querySelector(".ai-stats")) {
        mount.innerHTML = "<p class=muted>Data se právě " +
          "nepodařilo načíst ze schránky, zkusím to znovu.</p>";
      }
    });
  };
  tick();
  if (aiStatsTimer) clearInterval(aiStatsTimer);
  aiStatsTimer = setInterval(function () {
    if (currentSection === "prehled" &&
        currentTab === "statistiky-ai") tick();
  }, 30000);
}
function loadLojza() {
  var esc = function (s) { return String(s == null ? "" : s)
    .replace(/[&<>"]/g, function (c) { return {"&":"&amp;",
      "<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); };
  var mount = document.getElementById("lojzaMount");
  if (!mount) return;
  api("v1/admin/lojza").then(function (data) {
    var l = data.lojza || {}; var c = l.counts || {};
    var html = "<p><b>Lojza " + (l.enabled ? "běží sám" :
      "je vypnutý") + ".</b> Přiřazeno " + (c.prirazeno || 0) +
      " · zavřeno při problému " + (c.cekaBrana || 0) +
      " · eskalováno " + (c.eskalovano || 0) +
      " · uzavřeno " + (c.uzavreno || 0) + "</p>";
    html += (l.rules || []).map(function (r) {
      return "<p class=muted>" + esc(r) + "</p>"; }).join("");
    html += '<p><button type="button" id="lojzaToggle">' +
      (l.enabled ? "Vypnout Lojzu" : "Zapnout Lojzu") +
      '</button> <button type="button" id="lojzaTick">' +
      "Spustit Lojzu hned</button></p>";
    html += "<h3>Co Lojza přiřadil</h3>";
    html += (l.assignments || []).length
      ? (l.assignments || []).map(function (a) {
          return "<p><b>" + esc(a.title) + "</b><br>" +
            esc(a.assignee) + " · " + esc(a.stateLabel) +
            " · skóre " + esc(a.score) + "<br><span class=muted>" +
            esc(a.reason) + (a.evidence
              ? " · důkaz: " + esc(a.evidence) : "") +
            "</span></p>"; }).join("")
      : "<p class=muted>Zatím nic. Zapiš úkol do checklistu " +
        "nebo schránky a Lojza ho sám přiřadí.</p>";
    html += "<h3>Wiki fronta Lojzy</h3>";
    html += (l.wiki || []).length
      ? (l.wiki || []).map(function (w) {
          return "<p><b>" + esc(w.title) + "</b><br>" +
            esc(w.stateLabel) +
            (w.assignee ? " · " + esc(w.assignee) : "") +
            "<br><span class=muted>" +
            esc(w.findings || w.evidence || "") +
            "</span></p>"; }).join("")
      : "<p class=muted>Wiki fronta je prázdná.</p>";
    html += "<h3>Hotovo — hotové úkoly s důkazem</h3>";
    html += "<p class=muted>Celkem " + (l.doneTotal || 0) +
      " · " + Object.keys(l.doneByWho || {}).map(function (k) {
        return k + " " + l.doneByWho[k]; }).join(" · ") +
      ' · <a href="/wiki/hotovo">sekce Hotovo ve Wiki</a></p>';
    html += '<p><label>Kolega <input id="lojzaDoneWho" ' +
      'placeholder="Klára"></label> <label>Projekt ' +
      '<input id="lojzaDoneProject"></label> ' +
      '<label>Den <input id="lojzaDoneDay" type="date">' +
      '</label> <button type="button" id="lojzaDoneFilter">' +
      "Filtrovat Hotovo</button></p>";
    html += (l.done || []).length
      ? (l.done || []).map(function (d) {
          return "<p><b>" + esc(d.what) + "</b><br>kdo: " +
            esc(d.who) + " · kdy: " + esc(d.donePrague) +
            " · projekt: " + esc(d.project || "—") +
            (d.version ? " · verze " + esc(d.version) : "") +
            "<br><span class=muted>proč: " + esc(d.why || "—") +
            " · důkaz: " + esc(d.evidence) +
            (d.messageId ? " · zpráva č. " + d.messageId : "") +
            ' · <a href="' + esc(d.articleHref) +
            '">článek</a></span></p>'; }).join("")
      : "<p class=muted>Zatím žádný hotový úkol s důkazem.</p>";
    html += "<h3>Poslední kroky Lojzy</h3>" +
      (l.events || []).slice(0, 20).map(function (e) {
        return "<p class=muted>" + esc(e.createdAt) + " · " +
          esc(e.detail) + "</p>"; }).join("");
    mount.innerHTML = html;
    var tg = document.getElementById("lojzaToggle");
    if (tg) tg.addEventListener("click", function () {
      api("v1/admin/lojza/toggle", { method: "POST",
        body: { enabled: !l.enabled } })
        .then(loadLojza).catch(function () {
          mount.insertAdjacentHTML("beforeend",
            "<p>Lojzu zapíná a vypíná jen majitel a Sofie.</p>");
        });
    });
    var df = document.getElementById("lojzaDoneFilter");
    if (df) df.addEventListener("click", function () {
      var q = new URLSearchParams();
      var w = document.getElementById("lojzaDoneWho").value;
      var pr = document.getElementById("lojzaDoneProject").value;
      var dy = document.getElementById("lojzaDoneDay").value;
      if (w) q.set("who", w); if (pr) q.set("project", pr);
      if (dy) q.set("day", dy);
      api("v1/admin/lojza?" + q.toString()).then(function () {
        loadLojza();
      }).catch(function () {});
    });
    var tk = document.getElementById("lojzaTick");
    if (tk) tk.addEventListener("click", function () {
      api("v1/admin/lojza/tick", { method: "POST", body: {} })
        .then(loadLojza).catch(function () {});
    });
  }).catch(function () {
    mount.innerHTML = "<p class=muted>Lojzu se právě " +
      "nepodařilo načíst.</p>";
  });
}
function loadEngineering() {
  var esc = function (s) { return String(s == null ? "" : s)
    .replace(/[&<>"]/g, function (c) { return {"&":"&amp;",
      "<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); };
  var mount = document.getElementById("engineeringMount");
  if (!mount) return;
  api("v1/admin/engineering").then(function (data) {
    var eng = data.engineering || {};
    var ep = eng.endpoints || {};
    var html = "<p class=muted>" + esc(eng.rule || "") + "</p>";
    var tr = data.training || {};
    if (tr.totalRecords != null) {
      html += "<p><b>Učení nakrmené historií:</b> " +
        tr.totalRecords + " záznamů (schránka, checklist, " +
        "Wiki, statistiky AI, audit, ruční zásahy). " +
        esc(tr.note || "") + "</p>" +
        (tr.learned || []).map(function (l) {
          return "<p class=muted>" + esc(l) + "</p>";
        }).join("");
    }
    html += "<p><b>Napojené živé zdroje:</b> projekty " +
      esc(ep.projekty == null ? "?" : ep.projekty) +
      " · fronta " + esc(ep.fronta == null ? "?" : ep.fronta) +
      " · Wiki " + esc(ep.wiki == null ? "?" : ep.wiki) +
      " článků · aktivní pozvánky " +
      esc(ep.pozvanky == null ? "?" : ep.pozvanky) +
      " · API klíče " + esc(ep.apiKlice == null ? "?" : ep.apiKlice) +
      " · bezpečnostní limity " +
      esc(ep.limity == null ? "?" : ep.limity) +
      " · verze " + esc((ep.provoz || {}).verze || "") + "</p>";
    html += "<h3>Oblasti checklistu</h3>";
    (eng.areas || []).forEach(function (a) {
      html += "<div class=card style='padding:14px;margin:10px 0'>" +
        "<b>" + esc(a.title) + "</b> · " + esc(a.status) +
        "<br><span class=muted>otevřené " + a.open +
        " · doložené " + a.done +
        (a.workers && a.workers.length
          ? " · pracuje: " + esc(a.workers.join(", ")) : "") +
        "</span>" +
        (a.evidence ? "<br>Důkaz: " + esc(a.evidence) : "") +
        (a.remains && a.remains.length
          ? "<br>Co zbývá: " + esc(a.remains.join(" · ")) : "") +
        (a.blocker ? "<br><b>Blokér:</b> " + esc(a.blocker) : "") +
        (a.wiki && a.wiki.length
          ? "<br>Wiki: " + a.wiki.map(function (w) {
              return "<a href='/wiki'>" + esc(w.title) + "</a>";
            }).join(" · ") : "") +
        "</div>";
    });
    html += "<h3>Pořadí úkolů — navržené učením, ruční vrstva Jiřího a Sofie</h3>" +
      "<p class=muted>Ruční pořadí má vždy přednost před učením a algoritmus nenaruší. " +
      "Přetáhni položku, nebo použij tlačítka jedním prstem.</p>" +
      "<div class=row><button type=button id=engReset>Vrátit navržené pořadí</button>" +
      "<button type=button id=engBulkTop>Vybrané na vrchol</button>" +
      "<button type=button id=engBulkUp>Vybrané nahoru</button>" +
      "<button type=button id=engBulkDown>Vybrané dolů</button></div>" +
      "<div id=engRanked></div>";
    mount.innerHTML = html;
    var ranked = (eng.ranked || []).slice(0, 30);
    var box = document.getElementById("engRanked");
    function saveManual() {
      var items = ranked.map(function (r, i) {
        return { key: r.key, position: i + 1,
          locked: Boolean(r.manualLocked),
          assignee: r.assignee, priority: r.priority,
          state: r.stateLabel, dueAt: r.dueAt,
          specialization: r.specialization };
      });
      api("v1/admin/engineering/manual", { method: "POST",
        body: JSON.stringify({ items: items }) })
        .then(loadEngineering);
    }
    function move(idx, delta) {
      var j = idx + delta;
      if (j < 0 || j >= ranked.length) return;
      var tmp = ranked[idx]; ranked[idx] = ranked[j];
      ranked[j] = tmp; saveManual();
    }
    ranked.forEach(function (r, i) {
      var row = document.createElement("div");
      row.className = "card"; row.draggable = true;
      row.style.cssText = "padding:14px;margin:10px 0";
      row.innerHTML =
        "<label><input type=checkbox class=engPick data-i='" + i +
        "'> vybrat</label> <b>" + (i + 1) + ". " + esc(r.title) +
        "</b><br><span class=muted>navržené pořadí " +
        r.suggestedRank + " · ruční pořadí " +
        (r.manualRank == null ? "—" : r.manualRank) +
        (r.manualLocked ? " · zamčeno" : "") +
        (r.manualBy ? " · ručně: " + esc(r.manualBy) : "") +
        "<br>" + esc(r.stateLabel) + " · patří: " +
        esc(r.assignee) + " · skóre " + r.score +
        "<br>Proč tady: " + esc(r.why) + "</span>" +
        "<div class=row style='margin-top:8px'>" +
        "<button type=button data-act=top>⤒ Na vrchol</button>" +
        "<button type=button data-act=up>↑ Nahoru</button>" +
        "<button type=button data-act=down>↓ Dolů</button>" +
        "<button type=button data-act=lock>" +
        (r.manualLocked ? "Odemknout pořadí" : "Zamknout pořadí") +
        "</button></div>" +
        "<div class=row style='margin-top:8px'>" +
        "<label>Patří <select data-f=assignee>" +
        ["Sofie", "Klára", "Tomáš"].map(function (n) {
          return "<option" + (r.assignee === n ? " selected" : "") +
            ">" + n + "</option>"; }).join("") + "</select></label>" +
        "<label>Priorita <input data-f=priority type=number value='" +
        esc(r.priority == null ? "" : r.priority) +
        "' style='width:70px'></label>" +
        "<label>Stav <input data-f=state value='" +
        esc(r.stateLabel) + "'></label>" +
        "<label>Termín <input data-f=dueAt type=date value='" +
        esc((r.dueAt || "").slice(0, 10)) + "'></label>" +
        "<label>Specializace <input data-f=specialization value='" +
        esc(r.specialization || "") + "'></label>" +
        "<button type=button data-act=save>Uložit úpravy</button></div>";
      row.addEventListener("dragstart", function (e) {
        e.dataTransfer.setData("text/plain", String(i)); });
      row.addEventListener("dragover", function (e) {
        e.preventDefault(); });
      row.addEventListener("drop", function (e) {
        e.preventDefault();
        var from = Number(e.dataTransfer.getData("text/plain"));
        var item = ranked.splice(from, 1)[0];
        ranked.splice(i, 0, item); saveManual(); });
      row.querySelectorAll("button[data-act]").forEach(
        function (b) { b.onclick = function () {
          var act = b.getAttribute("data-act");
          if (act === "up") move(i, -1);
          else if (act === "down") move(i, 1);
          else if (act === "top") {
            ranked.splice(i, 1); ranked.unshift(r);
            saveManual(); }
          else if (act === "lock") {
            r.manualLocked = !r.manualLocked; saveManual(); }
          else if (act === "save") {
            row.querySelectorAll("[data-f]").forEach(
              function (inp) {
                var f = inp.getAttribute("data-f");
                r[f] = f === "priority"
                  ? (inp.value === "" ? null : Number(inp.value))
                  : inp.value; });
            saveManual(); }
        }; });
      box.appendChild(row);
    });
    function bulk(delta, toTop) {
      var picked = [...box.querySelectorAll(".engPick:checked")]
        .map(function (c) { return Number(c.getAttribute("data-i")); })
        .sort(function (a, b) { return a - b; });
      if (!picked.length) return;
      var items = picked.map(function (i) { return ranked[i]; });
      ranked = ranked.filter(function (_, i) {
        return !picked.includes(i); });
      var at = toTop ? 0
        : Math.max(0, Math.min(ranked.length,
            picked[0] + delta));
      ranked.splice.apply(ranked, [at, 0].concat(items));
      saveManual();
    }
    document.getElementById("engBulkTop").onclick =
      function () { bulk(0, true); };
    document.getElementById("engBulkUp").onclick =
      function () { bulk(-1, false); };
    document.getElementById("engBulkDown").onclick =
      function () { bulk(1, false); };
    document.getElementById("engReset").onclick = function () {
      api("v1/admin/engineering/manual", { method: "POST",
        body: JSON.stringify({ reset: true }) })
        .then(loadEngineering); };
    html = "";
    var w = eng.weights || {};
    var names = Object.keys(w);
    if (names.length) {
      html += "<h3>Co se systém naučil z historie</h3>" +
        names.map(function (k) {
          return "<p>" + esc(w[k].name) + ": doloženo " +
            w[k].done + ", úspěšnost " + w[k].successRate +
            " %" + (w[k].avgHours == null ? ""
              : ", průměrně " + w[k].avgHours + " h do výsledku") +
            "</p>";
        }).join("");
    }
    if (html) mount.insertAdjacentHTML("beforeend", html);
  }).catch(function () {
    mount.innerHTML = "<p class=muted>Checklist se právě " +
      "nepodařilo načíst ze živých dat.</p>";
  });
}
function renderSidGlobal() {
  // Více = rozcestník zbývajících modulů a domovů. Karta vede
  // na domov funkce (odkaz, ne kopie), žlutá čárkovaná mezera
  // má stav a ticket, citlivý modul je označený jako brána.
  // Viditelnost podle RBAC a režimu stejně jako navigace:
  // co účet nemá vidět, karta se mu vůbec neukáže.
  var box = document.getElementById("sidGlobalGroups");
  if (!box) return;
  box.textContent = "";
  var grid = el("div", null, "moregrid");
  (ROZVRZENI.moreModules || []).forEach(function (m) {
    // Rozcestník je globální obrazovka: projektové moduly
    // (obsah, licence, support projektu) tu nejsou, žijí
    // uvnitř projektu.
    if ((m.context || "global") !== "global") return;
    if (m.scope === "all" && ownScope !== "all") return;
    if (m.samOnly && !samProjectActive()) return;
    if (m.mode && m.mode !== portalMode) return;
    if (m.section && !primaryTargetVisibleClient(
        { section: m.section, tab: m.tab || "" })) return;
    var card = el("button", null,
      "morecard" + (m.state === "mezera" ? " gap" : ""));
    card.type = "button";
    var modIcons = { editor: "</>", licence: "◎", support: "💬",
      mail: "✉", soubory: "⬇", server: "▦", cockpit: "▦",
      status: "●", trezor: "🛡", audit: "🛡", registr: "☰",
      "ctrl-ui-registr": "☰", wiki: "☑", nastaveni: "⚙",
      limity: "🛡", napoveda: "?" };
    card.appendChild(el("span", modIcons[m.id] || "◆", "dj-modico"));
    card.appendChild(el("b", m.label + (m.href ? " ↗" : "")));
    card.appendChild(el("span",
      "ID: " + m.id.toUpperCase() + " · domov: " + m.home, "meta"));
    card.appendChild(el("span", m.description, "meta"));
    var meta = el("span", null, "meta");
    meta.appendChild(el("span", "domov: " + m.home));
    var stateChip = el("span", m.state,
      "statechip " + (m.state === "mezera" ? "gap" : "ok"));
    meta.appendChild(stateChip);
    if (m.gate) {
      meta.appendChild(el("span", "citlivé – brána",
        "statechip gate"));
    }
    if (m.state === "mezera") {
      meta.appendChild(el("span", m.ticket
        ? "ticket: " + m.ticket
        : "ticket: zatím bez ticketu – založit v Práci"));
    }
    card.appendChild(meta);
    card.addEventListener("click", function () {
      if (m.href) { window.location.assign(m.href); return; }
      if (m.section) {
        showCategory(m.section, false, m.tab || "");
        window.scrollTo(0, 0);
      }
    });
    grid.appendChild(card);
  });
  if (!grid.children.length) {
    box.appendChild(el("p",
      "Pro tenhle účet a režim tu žádné další moduly nejsou.",
      "muted"));
    return;
  }
  box.appendChild(grid);
  box.appendChild(el("p", ROZVRZENI.sensitiveGateNote || "",
    "muted"));
}
// Vlastní administrace projektu ve stylu Táta má právo
// (1.20.62): hlavička se stavem a veřejným stavem a
// pastelové bento menu sekcí jen podle capability
// manifestu projektu a oprávnění účtu. Co projekt nemá,
// se nezobrazuje vůbec; bez manifestu jen základní sekce.
var projectAdminCaps = {};
var projectAdminOverview = {};
var projectAdminSearchText = "";
function areaStateLabel(state) {
  return state === "available" ? "Dostupné" : "Připravujeme";
}
function renderProjectAdmin() {
  var head = document.getElementById("projectAdminHead");
  var menu = document.getElementById("projectAdminMenu");
  if (!head || !menu) return;
  var prod = products.filter(function (x) {
    return x.productId === currentProject;
  })[0];
  head.textContent = ""; menu.textContent = "";
  if (!prod) return;
  var tile = (ROZVRZENI.projectTiles || {})[prod.productId] ||
    ["◆", "linear-gradient(135deg,#0757c9,#00b8a9)"];
  var icon = el("span", tile[0], "sidicon");
  icon.style.background = tile[1];
  icon.setAttribute("aria-hidden", "true");
  head.appendChild(icon);
  var titleBox = el("div");
  titleBox.appendChild(el("h2", prod.name));
  var ov = projectAdminOverview[prod.productId];
  var meta = el("div", null, "padmin-meta");
  meta.appendChild(el("span", "Vnitřní stav: " +
    (prod.status === "archived" ? "Archivovaný"
      : prod.status === "prepared" ? "Připravujeme" : "Aktivní")));
  meta.appendChild(el("span", "Veřejný stav: " +
    publicStateLabel(publicStateOf(prod))));
  meta.appendChild(el("span", ov && ov.project && ov.project.version
    ? "Verze projektu: " + ov.project.version
    : "Verze projektu: v Controlu nezjištěna"));
  if (ov) meta.appendChild(el("span", "Aktivní moduly: " +
    ov.modulesActive + "/" + ov.modulesTotal));
  titleBox.appendChild(meta);
  head.appendChild(titleBox);
  var djActions = el("div", null, "row");
  djActions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-left:auto";
  [["🌐 Veřejná aktivace"], ["⏸ Pozastavit"], ["🙈 Skrýt"]]
    .forEach(function (pair) {
      var b = el("button", pair[0]); b.type = "button";
      b.title = "Veřejný stav projektu se mění v rozcestníku projektu";
      b.addEventListener("click", function () {
        showCategory("projekty", false, "rozcestnik");
        window.scrollTo(0, 0);
      });
      djActions.appendChild(b);
    });
  var saveBtn = el("button", "💾 Uložit změny", "primary");
  saveBtn.type = "button";
  saveBtn.addEventListener("click", function () {
    if (typeof load === "function") load();
    setMsg("Stav projektu znovu načtený a potvrzený serverem.", "ok");
  });
  djActions.appendChild(saveBtn);
  head.appendChild(djActions);
  if (ov === undefined) {
    projectAdminOverview[prod.productId] = null;
    api("v1/admin/products/" + encodeURIComponent(prod.productId) +
        "/admin-overview")
      .then(function (data) {
        projectAdminOverview[prod.productId] = data;
        projectAdminCaps[prod.productId] = data.capabilities || {};
        if (currentProject === prod.productId) renderProjectAdmin();
      })
      .catch(function () {
        projectAdminOverview[prod.productId] = false;
        if (currentProject === prod.productId) renderProjectAdmin();
      });
  }
  // Přehled systému + rychlé akce
  var sys = document.getElementById("projectSystemOverview");
  if (sys) {
    sys.textContent = "";
    if (!ov) {
      sys.appendChild(el("p", ov === false
        ? "Přehled systému se nepodařilo načíst."
        : "Načítám přehled systému…", "muted"));
    } else {
      var cards = el("div", null, "cards");
      cardInto(cards, ov.modulesActive + "/" + ov.modulesTotal,
        "Aktivní moduly");
      cardInto(cards, ov.counts.featuresEnabled + "/" +
        ov.counts.featuresTotal, "Zapnuté přepínače funkcí");
      cardInto(cards, ov.counts.installations, "Instalace");
      cardInto(cards, ov.counts.supportOpen == null
        ? "—" : ov.counts.supportOpen, "Otevřené tickety podpory");
      sys.appendChild(cards);
      var actions = el("div", null, "row");
      (ov.quickActions || []).forEach(function (a) {
        var b = el("button", a.label);
        b.type = "button";
        b.addEventListener("click", function () {
          if (a.href) { window.open(a.href, "_blank", "noopener"); return; }
          showCategory(a.section, false, a.tab);
          window.scrollTo(0, 0);
        });
        actions.appendChild(b);
      });
      sys.appendChild(actions);
    }
  }
  // Oblasti administrace + hledání
  var search = document.getElementById("projectAdminSearch");
  if (search && !search.dataset.bound) {
    search.dataset.bound = "1";
    search.addEventListener("input", function () {
      projectAdminSearchText = search.value || "";
      renderProjectAdmin();
      var again = document.getElementById("projectAdminSearch");
      if (again) { again.focus(); again.setSelectionRange(
        again.value.length, again.value.length); }
    });
  }
  if (search && search.value !== projectAdminSearchText) {
    search.value = projectAdminSearchText;
  }
  var q = projectAdminSearchText.trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  var areas = ov ? (ov.areas || []) :
    (ROZVRZENI.projectAdminAreas || []).map(function (a) {
      return Object.assign({}, a, { state: "planned" });
    });
  var shown = 0;
  areas.forEach(function (area) {
    // Uvnitř projektu jen věci projektu: globální provoz,
    // audit a veřejný rozcestník žijí v globálním prostředí.
    if (["provoz", "audit", "verejny-stav"].indexOf(area.id) >= 0) return;
    if (area.section &&
        !tabInPortalMode(area.section, area.tab || "")) return;
    var hay = (area.label + " " + area.description + " " +
      (area.functions || []).map(function (f) {
        return f.label; }).join(" "))
      .toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    if (q && hay.indexOf(q) < 0) return;
    shown += 1;
    var card = el("button", null, "padmin-card");
    card.type = "button";
    card.dataset.projectAdminSection = area.id;
    card.dataset.areaState = area.state;
    if (area.state !== "available") {
      card.disabled = true;
      card.classList.add("padmin-planned");
    }
    card.appendChild(el("b", area.label +
      (area.count != null ? " · " + area.count : "")));
    card.appendChild(el("span", areaStateLabel(area.state) +
      " — " + area.description));
    (area.functions || []).forEach(function (f) {
      card.appendChild(el("span", "• " + f.label, "muted"));
    });
    if (area.state === "available") {
      card.addEventListener("click", function () {
        if (area.action === "detail") {
          openProjectDetail(prod); return;
        }
        showCategory(area.section, false, area.tab);
        window.scrollTo(0, 0);
      });
    }
    menu.appendChild(card);
  });
  var searchState = document.getElementById(
    "projectAdminSearchState");
  if (searchState) searchState.textContent = q
    ? (shown ? "Nalezeno oblastí: " + shown + "."
      : "Žádná oblast administrace neodpovídá hledání.")
    : "";
  // Moduly a kvalita
  var mods = document.getElementById("projectModules");
  if (mods) {
    mods.textContent = "";
    if (ov) (ov.modules || []).forEach(function (m) {
      var row = el("div", null, "item-card");
      row.appendChild(el("b", m.label + " — " +
        areaStateLabel(m.state)));
      row.appendChild(el("p", m.note, "muted"));
      mods.appendChild(row);
    });
  }
  var qual = document.getElementById("projectQuality");
  if (qual) {
    qual.textContent = "";
    if (ov) (ov.quality || []).forEach(function (item) {
      var row = el("div", null, "item-card");
      row.appendChild(el("b", (item.ok ? "✓ " : "✕ ") + item.label));
      row.appendChild(el("p", item.note, "muted"));
      qual.appendChild(row);
    });
  }
}
function loadLocalSupport() {
  if (!currentProject || samProjectActive()) return;
  var supportProjectId = currentProject;
  var supportGeneration = projectDataGeneration;
  var list = document.getElementById("localSupportList");
  var state = document.getElementById("localSupportState");
  if (!list) return;
  api("v1/admin/products/" + encodeURIComponent(supportProjectId) +
      "/support/tickets").then(function (data) {
    if (supportGeneration !== projectDataGeneration ||
        supportProjectId !== currentProject) return;
    list.textContent = "";
    var tickets = data.tickets || [];
    state.textContent = tickets.length
      ? "Ticketů projektu " + projectName(supportProjectId) +
        ": " + tickets.length + " (jen tento projekt)."
      : "Zatím žádné tickety podpory projektu " +
        projectName(supportProjectId) + ".";
    state.className = "ok";
    tickets.forEach(function (t) {
      var card = el("div", null, "item-card");
      card.appendChild(el("b", t.subject || "(bez předmětu)"));
      if (/test/i.test(String(t.subject || "") + " " +
          String(t.body || ""))) {
        card.appendChild(el("span",
          "testovací ticket – v produkci, nemazat bez brány",
          "badge pending"));
      }
      card.appendChild(el("p", "Stav: " +
        (t.status === "closed" ? "Vyřízený"
          : t.status === "in_progress" ? "V řešení" : "Nový") +
        " · " + fmtDate(t.created_at), "muted"));
      card.appendChild(el("p", t.body || ""));
      var reply = document.createElement("textarea");
      reply.placeholder = "Odpověď…";
      reply.setAttribute("aria-label", "Odpověď na ticket");
      card.appendChild(reply);
      var row = el("div", null, "row");
      var send = el("button", "Odeslat odpověď", "primary");
      send.type = "button";
      send.addEventListener("click", function () {
        api("v1/admin/products/" +
          encodeURIComponent(currentProject) +
          "/support/tickets/" + encodeURIComponent(t.id) +
          "/reply", { method: "POST",
            body: { body: reply.value } })
          .then(loadLocalSupport)
          .catch(function (e) {
            state.textContent = "Odpověď se nepodařilo uložit: " +
              e.message; state.className = "err";
          });
      });
      row.appendChild(send);
      [["in_progress", "V řešení"], ["closed", "Vyřídit"],
       ["open", "Znovu otevřít"]].forEach(function (pair) {
        var b = el("button", pair[1]);
        b.type = "button";
        b.addEventListener("click", function () {
          api("v1/admin/products/" +
            encodeURIComponent(currentProject) +
            "/support/tickets/" + encodeURIComponent(t.id) +
            "/status", { method: "POST",
              body: { status: pair[0] } })
            .then(loadLocalSupport);
        });
        row.appendChild(b);
      });
      card.appendChild(row);
      list.appendChild(card);
    });
    markReady("localSupportBox");
  }).catch(function (e) {
    state.textContent = "Podporu se nepodařilo načíst: " + e.message;
    state.className = "err";
    markReady("localSupportBox");
  });
}
function loadProjectStats() {
  if (samProjectActive()) { loadStats(); return; }
  if (!currentProject) { markReady("statsBox"); return; }
  api("v1/admin/products/" + encodeURIComponent(currentProject) +
      "/admin-overview").then(function (ov) {
    var cards = document.getElementById("statsCards");
    cards.textContent = "";
    cardInto(cards, ov.counts.installations, "Instalace celkem");
    cardInto(cards, ov.counts.installationsActive30d,
      "Aktivní instalace za 30 dní");
    cardInto(cards, ov.counts.featuresEnabled + "/" +
      ov.counts.featuresTotal, "Zapnuté přepínače funkcí");
    cardInto(cards, ov.counts.supportOpen == null
      ? "—" : ov.counts.supportOpen, "Otevřené tickety podpory");
    cardInto(cards, ov.modulesActive + "/" + ov.modulesTotal,
      "Aktivní moduly");
    var sc = document.getElementById("statsScenarios");
    if (sc) sc.textContent =
      "Rozpad podle scénářů má zatím jen Bezpečně se Samem.";
    var so = document.getElementById("statsSources");
    if (so) so.textContent =
      "Rozpad podle zdrojů má zatím jen Bezpečně se Samem.";
    var state = document.getElementById("statsState");
    state.textContent = "Anonymní souhrny projektu " +
      ov.project.name + " z Controlu.";
    state.className = "ok";
    markReady("statsBox");
  }).catch(function (e) {
    unavailable("statsCards", "statsState", e);
    markReady("statsBox");
  });
}
function renderProjectCards() {
  var box = document.getElementById("projectCards");
  var state = document.getElementById("projectsState");
  if (!box) return;
  box.textContent = "";
  var byProduct = (controlOverview && controlOverview.overview &&
    controlOverview.overview.byProduct) || [];
  if (!products.length) {
    state.textContent = "Zatím žádný projekt. Nový založí neomezený administrátor tlačítkem + Nový projekt.";
    state.className = "warn";
    renderProjectTable([], {});
    return;
  }
  var searchEl = document.getElementById("projectSearch");
  var statusEl = document.getElementById("projectStatusFilter");
  var attentionIds = projectAttentionIds();
  var statusValue = statusEl ? statusEl.value : "";
  // Jeden zdroj pravdy: duplicitní productId se sloučí,
  // souhrn i karty počítají tentýž seznam (19 karet při
  // souhrnu 17, CTRL-UI-0129). Duplicity před počty.
  var seenProduct = {};
  var uniqueProducts = products.filter(function (prod) {
    if (seenProduct[prod.productId]) return false;
    seenProduct[prod.productId] = true; return true;
  });
  var visible = uniqueProducts.filter(function (prod) {
    if (statusValue === "attention") {
      if (!attentionIds[prod.productId]) return false;
      return projectMatchesFilter(prod, searchEl ? searchEl.value : "", "");
    }
    return projectMatchesFilter(prod,
      searchEl ? searchEl.value : "", statusValue);
  });
  var favs = favoriteProjects(); var recent = recentProjects();
  // Desítky projektů: statistiky a oblíbené přes Map/Set místo
  // opakovaného filter/indexOf pro každou kartu (O(n^2)) a
  // karty se vkládají najednou přes fragment.
  var statsById = {};
  byProduct.forEach(function (r) { statsById[r.productId] = r; });
  var favSet = {};
  favs.forEach(function (id) { favSet[id] = true; });
  var catRank = function (p) {
    if (p.productId === "TATA_MA_PRAVO") return 0;
    if ((ROZVRZENI.samCategory || [])
      .indexOf(p.productId) >= 0) return 1;
    if ((ROZVRZENI.sharedProjects || [])
      .indexOf(p.productId) >= 0) return 2;
    return 3;
  };
  visible.sort(function (a, b) {
    var cr = catRank(a) - catRank(b);
    if (cr) return cr;
    var fa = favs.indexOf(a.productId), fb = favs.indexOf(b.productId);
    if ((fa >= 0) !== (fb >= 0)) return fa >= 0 ? -1 : 1;
    var ra = recent.indexOf(a.productId), rb = recent.indexOf(b.productId);
    if ((ra >= 0) !== (rb >= 0)) return ra >= 0 ? -1 : 1;
    if (ra >= 0 && rb >= 0 && ra !== rb) return ra - rb;
    var homeOrder = ROZVRZENI.homeOrder || [];
    var ha = homeOrder.indexOf(a.productId);
    var hb = homeOrder.indexOf(b.productId);
    if ((ha >= 0) !== (hb >= 0)) return ha >= 0 ? -1 : 1;
    if (ha >= 0 && hb >= 0 && ha !== hb) return ha - hb;
    return String(a.name).localeCompare(String(b.name), "cs");
  });
  state.textContent = "Celkem " + uniqueProducts.length +
    " projektů · Zobrazeno " + visible.length +
    " · Všechny projekty mají kontrakt v kódu";
  state.className = "muted";
  if (!visible.length) {
    box.appendChild(el("p",
      "Žádný projekt neodpovídá hledání a filtru stavu. Zkuste jiný text nebo všechny stavy.",
      "muted"));
    renderProjectTable([], statsById);
    return;
  }
  var fragment = document.createDocumentFragment();
  var lastCat = -1;
  var catLabels = ["Táta má právo", "Sam",
    "Společné projekty (patří víc projektům)",
    "Ostatní projekty"];
  visible.forEach(function (prod) {
    var cr2 = catRank(prod);
    if (cr2 !== lastCat) {
      lastCat = cr2;
      var h = el("h3", catLabels[cr2]);
      h.style.gridColumn = "1 / -1";
      h.dataset.projectCategory = String(cr2);
      fragment.appendChild(h);
    }
    var stats = statsById[prod.productId] || {};
    var on = (prod.features || []).filter(function (f) { return f.enabled; }).length;
    var archived = prod.status === "archived";
    var prepared = prod.status === "prepared";
    var card = el("div", null, "projectcard" + (archived ? " archived" : ""));
    var pid = el("div", null, "pid");
    pid.appendChild(el("span", "ID: " + prod.productId));
    pid.appendChild(el("span",
      archived ? "Archivovaný" : prepared ? "◐ Beta" : "✓ Běží",
      "badge " + (archived ? "archived" : prepared ? "prepared" : "active")));
    card.appendChild(pid);
    var title = el("h3", prod.name);
    title.dataset.noToc = "1";
    card.appendChild(title);
    var ver = stats.version || prod.version || null;
    var health = stats.healthPercent != null ? stats.healthPercent + "%"
      : (prod.features || []).length
        ? Math.round(on * 100 / prod.features.length) + "% funkcí"
        : "zatím neověřeno";
    card.appendChild(el("div",
      (ver ? "v" + ver : "verze zatím neověřena") +
      " · Health: " + health, "pstats"));
    card.appendChild(el("div",
      "Nasazeno: " + (stats.deployedAt || prod.updatedAt
        ? new Date(stats.deployedAt || prod.updatedAt).toLocaleString("cs-CZ")
        : "neověřeno"), "pstats"));
    card.appendChild(el("div",
      "👤 " + (prod.ownerName || prod.owner || "vlastník neuveden"), "powner"));
    var nextStep = attentionIds[prod.productId]
      ? "Vyžaduje pozornost"
      : prepared ? "Veřejná aktivace po ověření" : "—";
    var nextEl = el("div", null, "pnext");
    nextEl.appendChild(document.createTextNode("Další krok: "));
    nextEl.appendChild(el("b", nextStep));
    card.appendChild(nextEl);
    var row = el("div", null, "row");
    var btn = el("button", archived ? "Detail a obnovení" : "Otevřít", "primary");
    btn.type = "button";
    btn.setAttribute("aria-label", archived
      ? "Detail archivovaného projektu " + prod.name
      : "Otevřít projekt " + prod.name);
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (archived) openProjectDetail(prod);
      else openProject(prod.productId);
    });
    row.appendChild(btn);
    card.appendChild(row);
    card.addEventListener("click", function (ev) {
      if (ev.target.closest("button")) return;
      if (archived) openProjectDetail(prod);
      else openProject(prod.productId);
    });
    fragment.appendChild(card);
  });
  box.appendChild(fragment);
  renderProjectTable(visible, statsById);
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
    box.appendChild(el("p", "Nejdřív vyberte projekt v sekci Projekty nebo přepínačem nahoře.", "muted"));
  }
  products.filter(function (p) { return p.productId === currentProject; })
    .forEach(function (p) {
      box.appendChild(el("h3", "Přepínače funkcí projektu · " +
        p.features.length + " registrovaných capabilities"));
      if (!p.features.length) { box.appendChild(el("p", "Žádné funkce.", "muted")); return; }
      p.features.forEach(function (f) {
        var pk = pendingKey(p.productId, f.key);
        var pend = pending[pk];
        var shown = pend ? pend.next : f.enabled;
        var row = el("div", null, "feature" + (pend ? " pending" : "") +
          (f.sensitive ? " sensitive-card" : ""));
        var grow = el("div", null, "grow");
        grow.appendChild(el("div", "ID: " + p.productId + " · " + f.key, "fid"));
        var name = el("div", null, "name");
        name.appendChild(document.createTextNode(f.name + " "));
        // Štítek citlivá jen u skutečně citlivých (bezpečnost
        // dětí, synchronizace, trezor, volání, účty); běžné a
        // nepostavené světy/hry bez štítku. Příznak v datech
        // se nemění, potvrzení změny dál platí podle něj.
        var trulySensitive = f.sensitive &&
          !/^(world|game_|age_)/.test(f.key || "");
        if (trulySensitive) {
          name.appendChild(el("span", "Citlivá funkce · Neaktivní", "badge sensitive"));
        } else {
          name.appendChild(el("span", shown ? "Běží" : "Vypnuto",
            "badge " + (shown ? "active" : "archived")));
        }
        if (pend) name.appendChild(el("span", " neuložená změna", "badge pending"));
        grow.appendChild(name);
        if (f.description) {
          var firstSentence = String(f.description).replace(/^Citlivé:\s*/,"").split(/(?<=[.!?])\s+/)[0];
          grow.appendChild(el("div", firstSentence, "desc"));
        }
        var ep = el("div", null, "fep");
        ep.appendChild(document.createTextNode("Endpoint: "));
        ep.appendChild(el("code",
          "/v1/admin/products/" + p.productId + "/features/" + f.key));
        grow.appendChild(ep);
        if (trulySensitive) {
          grow.appendChild(el("div", "Vyžaduje bránu Jiřího", "desc"));
        }
        // Rozsah, verze a dopady jsou v Detailu řádku.
        var state = el("span",
          pend ? "Ukládám…" : (shown ? "ON" : "OFF"),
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
  var labels = ["ID licence", "Produkt", "Edice", "Stav", "Verze", "Platforma", "Země", "Typ užívání", "První vidění", "Naposledy"];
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
  // Historie z auditu se nesmí zaseknout na Načítám
  // (CTRL-UI-0148): každý loader má časový limit 10 s,
  // po něm chyba s tlačítkem Zkusit znovu.
  return Promise.all(loaders.map(function (fn) {
    return Promise.race([
      fn(),
      new Promise(function (_, reject) {
        setTimeout(function () {
          reject(new Error("Historie z auditu neodpověděla " +
            "do 10 sekund."));
        }, 10000);
      }),
    ]);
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
  function loadHistory() {
  historyState.textContent = "Načítám historii z auditu…";
  historyState.className = "muted";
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
  }).catch(function (e) {
    if (detailState !== opts) return;
    historyState.textContent = "Historii z auditu se " +
      "nepodařilo načíst: " + (e && e.message ? e.message : e);
    historyState.className = "warn";
    var retry = el("button", "Zkusit znovu historii");
    retry.type = "button";
    retry.addEventListener("click", loadHistory);
    historyList.textContent = "";
    var li = el("li"); li.appendChild(retry);
    historyList.appendChild(li);
  });
  }
  loadHistory();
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
// Capability manifest projektu (1.20.28, etapa 1): čitelně
// česky v detailu projektu, mobil first. Jen zobrazení;
// manifest nic nepovoluje a upravuje ho jen neomezený
// administrátor přes API.
function renderProjectCapabilities(box, productId) {
  // Vlastní kontejner: asynchronní obsah manifestu se nesmí
  // vklínit za nadpis následující sekce (členství).
  var wrap = el("div");
  box.appendChild(wrap);
  box = wrap;
  box.appendChild(el("h3", "Capability manifest — co projekt umí přes bránu Sofie"));
  var state = el("p", "Načítám přehled schopností…", "muted");
  box.appendChild(state);
  var stateLabels = {
    available: "dostupné", planned: "připravované",
    unavailable: "nedostupné", forbidden: "zakázané"
  };
  function section(title, map) {
    box.appendChild(el("h4", title));
    var grid = el("div", null, "capgrid");
    Object.keys(map || {}).forEach(function (key) {
      var item = map[key] || {};
      var card = el("div", null, "capcard");
      var head = el("h4");
      head.appendChild(el("span", item.label || key));
      head.appendChild(el("span",
        stateLabels[item.state] || item.state || "—",
        "badge " + (item.state || "unavailable")));
      card.appendChild(head);
      card.appendChild(el("p", item.note || ""));
      grid.appendChild(card);
    });
    box.appendChild(grid);
  }
  api("v1/admin/products/" + encodeURIComponent(productId) +
      "/capabilities")
    .then(function (data) {
      state.remove();
      var cap = data.capabilities || {};
      box.appendChild(el("p",
        "Stav projektu: " + (data.status === "prepared"
          ? "připravený — veřejně neaktivní"
          : data.status === "archived" ? "archivovaný" : "aktivní") +
        " · zdroj manifestu: " + (cap.source === "stored"
          ? "úprava neomezeného administrátora" +
            (cap.updatedAt ? " (" + fmtDate(cap.updatedAt) + ")" : "")
          : "odvozený ze stavu projektu a funkcí Controlu") +
        ". Manifest je popisný a sám nic nepovoluje: " +
        "oprávnění vynucuje server (scopes, RBAC, politika " +
        "konektoru).", "muted"));
      section("Operace brány", cap.operations);
      section("Datové třídy", cap.dataClasses);
      section("Projekt přijímá", cap.accepts);
      if (cap.guardrails && cap.guardrails.note) {
        box.appendChild(el("p", cap.guardrails.note, "warn"));
      }
      var linkRow = el("p", null, "muted");
      var link = el("a", "Popis API /v1/openapi.json");
      link.href = "v1/openapi.json";
      link.target = "_blank";
      link.rel = "noopener";
      linkRow.appendChild(link);
      linkRow.appendChild(el("span",
        " (za přihlášením/klíčem, není veřejný)"));
      box.appendChild(linkRow);
    })
    .catch(function (e) {
      state.textContent = "Capability manifest se nepodařilo " +
        "načíst: " + ((e.data && e.data.message) || e.message);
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
      ["Instalací celkem", prod.installationsTotal == null ? "—" : prod.installationsTotal],
      ["Připojení", connectionState(((controlOverview && controlOverview.overview &&
        controlOverview.overview.byProduct) || []).filter(function (r) {
          return r.productId === prod.productId;
        })[0] || {}).label]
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
      renderProjectCapabilities(box, prod.productId);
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
      ["ID licence", i.licenseId],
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

// ---- Pevné menu a kontext (1.20.21, etapy 1–3) ----
// Jedno menu všude stejně: Globální (Přehled, Projekty, Agenti
// a konektory, Provoz a audit, Nastavení) + Projekt (Nástěnka,
// Obsah, Lidé a role, Podpora, Licence a klíče). Sloučená
// témata jsou záložky uvnitř sekce. Staré hash odkazy se
// přesměrují podle mapy; API ani oprávnění se nemění.
var SAM_PROJECT = "BEZPECNE_SE_SAMEM";
var currentProject = "";
try { currentProject = localStorage.getItem("synthesis-control-project") || ""; } catch (e) {}
var GLOBAL_MENU = ROZVRZENI.global;
var PROJECT_MENU = ROZVRZENI.project;
var OLD_HASH = ROZVRZENI.oldHash;
var ALL_MENU = GLOBAL_MENU.concat(PROJECT_MENU);
var CATEGORIES = ["brany", "projekty", "rozcestnik", "prehled", "prepinace", "licence", "dobrovolnici", "uzivatele", "tickety", "statistiky", "obsah", "web", "menu", "presmerovani", "apiklice", "provoz", "brana", "bezpecnost", "agenttokeny", "provoz", "napoveda"];
var GLOBAL_CATEGORIES = ["brany", "rozcestnik", "provoz", "brana", "bezpecnost", "agenttokeny", "provoz", "napoveda"];
var SAM_CATEGORIES = ["dobrovolnici", "uzivatele", "tickety", "statistiky", "obsah", "web"];
var viewMode = "home";
// Režim portálu Pro lidi / Pro AI (Jiří 25. 12. 2026
// 11:20): výchozí Pro lidi, volba se pamatuje, přímý hash
// odkaz na stránku druhého režimu režim přepne sám.
var portalMode = "lide";
try {
  if (localStorage.getItem("synthesis-control-rezim") === "ai") {
    portalMode = "ai";
  }
} catch (e) {}
var mailboxPermissions = null;
var mailboxUnread = {};
function modeForTargetClient(section, tab) {
  var tabs = ROZVRZENI.modeTabs || {};
  var inLide = ((tabs.lide || {})[section] || [])
    .indexOf(tab || "") >= 0;
  var inAi = ((tabs.ai || {})[section] || [])
    .indexOf(tab || "") >= 0;
  if (inLide && inAi) return null;
  if (inAi) return "ai";
  if (inLide) return "lide";
  return null;
}
function tabInPortalMode(section, tab) {
  var target = modeForTargetClient(section, tab);
  return target === null || target === portalMode;
}
function applyPortalMode() {
  document.body.dataset.portalMode = portalMode;
  document.querySelectorAll("[data-portal-mode]")
    .forEach(function (b) {
      b.setAttribute("aria-pressed",
        b.dataset.portalMode === portalMode ? "true" : "false");
    });
  // Karty úvodní stránky: schránka v obou režimech (část
  // podle režimu), Wiki/statistiky AI/Engineering jen Pro AI.
  [["sidWikiCard", "ai"], ["sidSofieAiCard", "ai"], ["sidAiStatsCard", "ai"],
   ["sidEngineeringCard", "ai"], ["sidLojzaCard", "ai"]].forEach(function (pair) {
    var card = document.getElementById(pair[0]);
    if (card && !card.dataset.roleHidden) {
      card.hidden = portalMode !== pair[1];
    }
  });
  var mbBtn = document.getElementById("mailboxNavBtn");
  if (mbBtn && ownScope === "all") mbBtn.hidden = false;
  renderMailboxPartTabs();
}
function setPortalMode(mode, navigate) {
  portalMode = mode === "ai" ? "ai" : "lide";
  try {
    localStorage.setItem("synthesis-control-rezim", portalMode);
  } catch (e) {}
  applyPortalMode();
  if (navigate &&
      !tabInPortalMode(currentSection, currentTab)) {
    // Cíl podle režimu i RBAC: první viditelný cíl vstupu,
    // citlivá položka se bez oprávnění nenabídne ani tady.
    if (portalMode === "ai" &&
        visiblePrimaryTargetsClient("lide-ai").length) {
      goPrimaryEntry("lide-ai");
    } else {
      goPrimaryEntry("prehled");
    }
    window.scrollTo(0, 0);
    return;
  }
  renderNav();
  renderSidGlobal();
  if (currentSection === "lide" && currentTab === "schranka") {
    setMailboxPart(portalMode === "ai" ? "ai" : "lide");
  }
}
document.querySelectorAll("[data-portal-mode]")
  .forEach(function (b) {
    b.addEventListener("click", function () {
      setPortalMode(b.dataset.portalMode, true);
    });
  });
// Část schránky Pro lidi / Pro AI (Jiří 11:21–11:22):
// otevírá se část podle režimu, záložkou jde přepnout,
// bez oprávnění záložka chybí a počty se neukazují.
var mailboxPart = portalMode === "ai" ? "ai" : "lide";
function renderMailboxPartTabs() {
  document.querySelectorAll("[data-mailbox-part]")
    .forEach(function (b) {
      var part = b.dataset.mailboxPart;
      var allowed = !mailboxPermissions ||
        mailboxPermissions[part];
      b.hidden = !allowed;
      b.setAttribute("aria-pressed",
        part === mailboxPart ? "true" : "false");
      b.classList.toggle("primary", part === mailboxPart);
      var badge = b.querySelector("[data-mailbox-unread]");
      if (badge) {
        var n = allowed ? mailboxUnread[part] : null;
        badge.hidden = !n;
        badge.textContent = n ? String(n) : "";
      }
    });
  var note = document.getElementById("mailboxPartNote");
  if (note) {
    note.textContent = mailboxPart === "ai"
      ? "Část Pro AI: zprávy AI kolegů (Sofie, Klára, Tomáš, Nela). Vidí ji jen oprávnění."
      : "Část Pro lidi: zprávy lidí (Jiří, dobrovolníci, uživatelé). Vidí ji jen oprávnění.";
  }
}
function setMailboxPart(part) {
  if (part !== "lide" && part !== "ai") return;
  if (mailboxPermissions && !mailboxPermissions[part]) {
    var other = part === "ai" ? "lide" : "ai";
    if (mailboxPermissions[other]) part = other;
    else { renderMailboxPartTabs(); return; }
  }
  mailboxPart = part;
  renderMailboxPartTabs();
  document.querySelectorAll("[data-mailbox-box]")
    .forEach(function (b) {
      b.classList.toggle("primary",
        b.getAttribute("data-mailbox-box") === mailboxPart);
    });
  if (window.__mailboxSetBox) window.__mailboxSetBox(mailboxPart);
}
document.querySelectorAll("[data-mailbox-part]")
  .forEach(function (b) {
    b.addEventListener("click", function () {
      setMailboxPart(b.dataset.mailboxPart);
    });
  });
// Správa oprávnění ke schránce: jen neomezený admin
// (server rozhoduje, bez oprávnění se box nezobrazí).
function loadMailboxPermissions() {
  var box = document.getElementById("mailboxPermBox");
  var list = document.getElementById("mailboxPermList");
  if (!box || !list) return;
  api("v1/admin/mailbox-permissions").then(function (data) {
    box.hidden = false;
    list.textContent = "";
    var granted = {};
    (data.permissions || []).forEach(function (perm) {
      granted[perm.subjectKind + ":" + perm.subjectId +
        ":" + perm.part] = true;
    });
    var subjects = [];
    (data.admins || []).forEach(function (a) {
      subjects.push({ kind: "admin", id: a.email,
        label: (a.personName || a.email) + " (člověk)" +
          (a.unrestricted ? " — neomezený admin, vidí obě" : "") });
    });
    (data.agents || []).forEach(function (a) {
      subjects.push({ kind: "agent", id: String(a.tokenId),
        label: (a.personName || a.name) + " (AI kolega)" });
    });
    subjects.forEach(function (s) {
      var row = el("div", null, "item-card");
      row.appendChild(el("b", s.label));
      ["lide", "ai"].forEach(function (part) {
        var label = el("label");
        var check = document.createElement("input");
        check.type = "checkbox";
        check.checked = Boolean(
          granted[s.kind + ":" + s.id + ":" + part]);
        check.addEventListener("change", function () {
          api("v1/admin/mailbox-permissions", {
            method: "POST",
            body: JSON.stringify({ confirm: true,
              subjectKind: s.kind, subjectId: s.id,
              part: part, granted: check.checked }),
          }).then(function () {
            loadMailboxPermissions();
          }).catch(function (e) {
            check.checked = !check.checked;
            window.alert("Oprávnění se nepodařilo uložit: " +
              e.message);
          });
        });
        label.appendChild(check);
        label.appendChild(document.createTextNode(
          part === "lide" ? " vidí část Pro lidi"
            : " vidí část Pro AI"));
        row.appendChild(label);
      });
      list.appendChild(row);
    });
    if (!subjects.length) {
      list.appendChild(el("p", "Žádné účty ani kolegové.", "muted"));
    }
  }).catch(function () { box.hidden = true; });
}
var currentSection = "prehled";
var currentTab = "prehled";
var currentCategory = "projekty";
var gatewayOpen = false;
var storeOpen = false;
function samProjectActive() { return currentProject === SAM_PROJECT; }
function projectName(productId) {
  var p = products.filter(function (x) { return x.productId === productId; })[0];
  return p ? p.name : productId;
}
function menuSection(id) {
  return ALL_MENU.filter(function (x) { return x.id === id; })[0] || null;
}
function menuTab(sectionId, tabId) {
  var sec = menuSection(sectionId);
  if (!sec) return null;
  return sec.tabs.filter(function (t) { return t.id === tabId; })[0] || null;
}
function isGlobalSection(id) {
  return GLOBAL_MENU.some(function (x) { return x.id === id; });
}
function defaultTabOf(sectionId) {
  if (sectionId === "prehled") return "prehled";
  var sec = menuSection(sectionId);
  return sec && sec.tabs.length ? sec.tabs[0].id : "";
}
function panelCategory(sectionId, tabId) {
  if (sectionId === "prehled") return "projekty";
  var t = menuTab(sectionId, tabId);
  return t ? t.panel : sectionId;
}
// Panely pro sekci+záložku (stávající panely, nic nemizí).
function panelsFor(sectionId, tabId) {
  var key = sectionId + "/" + tabId;
  var map = {
    "prehled/": ["sidHome"],
    "prehled/globalni": ["sidGlobal"],
    "prehled/prehled": ["globalOverview"],
    "prehled/sofie-ai": ["sofieAiBox"],
    "prehled/statistiky-ai": ["aiStatsBox"],
    "prehled/engineering": ["engineeringBox"],
    "prehled/uceni": ["engineeringBox"],
    "prehled/lojza": ["lojzaBox"],
    "projekty/seznam": ["projectsHome"],
    "projekty/projekt": ["overview"],
    "projekty/prepinace": ["featuresBox"],
    "projekty/statistiky": ["statsBox"],
    "projekty/moduly": ["projectModulesBox"],
    "projekty/kvalita": ["projectQualityBox"],
    "projekty/rozcestnik": ["directoryBox"],
    "lide/dobrovolnici": ["volunteersBox"],
    "lide/uzivatele": ["usersBox"],
    "lide/agenti": ["agentTokensBox"],
    "lide/schranka": ["agentTokensBox"],
    "lide/licence": ["synthesisLicencesBox", "samLicensesBox", "installationsBox"],
    "lide/api-klice": ["apiKeysBox"],
    "lide/admin-ucty": ["settingsBox"],
    "obsah/stranky": ["webBox"],
    "obsah/aplikace": ["contentBox"],
    "obsah/menu": ["menuBox"],
    "obsah/presmerovani": ["redirectsBox"],
    "podpora/tickety": samProjectActive() ? ["ticketsBox"] : ["localSupportBox"],
    "brany/cekajici": ["branyBox"],
    "brany/rozhodnuti": ["branyBox"],
    "provoz/stav": ["operationsBox", "projectCountsBox"],
    "provoz/bezpecnost": ["securityBox"],
    "provoz/limity": ["limitsBox"],
    "provoz/nastaveni": ["settingsBox"],
    "provoz/napoveda": ["helpBox"]
  };
  var t = menuTab(sectionId, tabId);
  if (t && t.planned) return ["plannedBox"];
  return map[key] || [];
}
function tabIsUnavailable(sectionId, tabId) {
  var t = menuTab(sectionId, tabId);
  if (sectionId === "lide" && tabId === "licence" && screenProjectId() && !samProjectActive()) return false;
  return Boolean(t && t.samOnly && !samProjectActive());
}
// Jedna výchozí záložka Přehledu všude (nález 1.22.90).
var DEFAULT_PREHLED_TAB = "prehled";
function resolveTarget(name, tabArg) {
  // Nový tvar sekce/záložka, nová sekce, nebo stará kategorie.
  if (!name) return { section: "prehled", tab: DEFAULT_PREHLED_TAB };
  if (name === "globalni") return { section: "prehled", tab: "globalni" };
  if (String(name).indexOf("/") > 0) {
    var legacy = (ROZVRZENI.legacyTabs || {})[name];
    if (legacy) return { section: legacy.section, tab: legacy.tab };
    var parts = String(name).split("/");
    return { section: parts[0], tab: parts[1] || defaultTabOf(parts[0]) };
  }
  if (!tabArg && OLD_HASH[name]) {
    return { section: OLD_HASH[name].section, tab: OLD_HASH[name].tab };
  }
  if (menuSection(name)) {
    return { section: name, tab: tabArg || defaultTabOf(name) };
  }
  if (name === "heslo") return { section: "provoz", tab: "nastaveni" };
  return { section: "prehled", tab: DEFAULT_PREHLED_TAB };
}
function attentionTotal() {
  try {
    return attentionItems().reduce(function (sum, i) { return sum + i.count; }, 0);
  } catch (e) { return 0; }
}
function attentionBySection() {
  var counts = {};
  try {
    attentionItems().forEach(function (i) {
      var t = resolveTarget(i.category);
      counts[t.section] = (counts[t.section] || 0) + i.count;
    });
  } catch (e) {}
  return counts;
}
function shortProjectLabel(name) {
  if (!name) return "Projekt";
  if (name === "Bezpečně se Samem") return "Sam";
  var first = String(name).split(/\s+/)[0];
  return first.length > 10 ? first.slice(0, 9) + "…" : first;
}
// Pět vstupů nového Controlu (mapování v rozvrzeni.mjs).
// Viditelnost podle RBAC je stejná pro sidebar, spodní
// navigaci, záložky vstupu, rozcestník Více i hledání Ctrl+K:
// bez oprávnění se citlivá položka neukáže nikde a backend
// ji navíc odmítne (fail-closed). Žádné rozdělení
// dobrovolníci versus tým — jeden seznam podle oprávnění.
// Oddělení globální / projekt (Jiří 29. 12. 2026 12:59):
// kontext určuje obrazovka, ne výběr projektu. Globální
// obrazovka ukazuje jen obecné funkce a nahoře "Globální
// prostředí"; projektová obrazovka jen věci projektu a
// nahoře název aktuálního projektu.
function targetContextClient(section, tab) {
  var key = section + "/" + (tab || "");
  return (ROZVRZENI.projectContextTargets || []).indexOf(key) >= 0
    ? "project" : "global";
}
function currentContextClient() {
  return targetContextClient(currentSection, currentTab);
}
// Zapamatovaný projekt není aktivní v globálním prostředí
// (Jiří 29. 12. 2026 13:03): globální obrazovky ho nesmí tiše
// používat (hledání, instalace, API klíče, brána, licence).
// Aktivní je jen uvnitř projektové obrazovky.
function screenProjectId() {
  return currentContextClient() === "project" ? currentProject : "";
}
function contextLabelClient() {
  return currentContextClient() === "project" && currentProject
    ? "Projekt: " + projectName(currentProject)
    : "Globální prostředí";
}
function renderContextChip() {
  var chip = document.getElementById("contextChip");
  if (!chip) return;
  var isProject = currentContextClient() === "project";
  chip.textContent = contextLabelClient();
  chip.className = "gatechip contextchip" + (isProject ? " project" : "");
  chip.title = isProject
    ? "Jsi uvnitř projektu; vidíš jen jeho funkce, obsah a nastavení."
    : "Globální prostředí: jen obecné funkce, žádný projekt.";
}
function primaryEntriesClient() {
  return ROZVRZENI.primaryEntries || [];
}
function primaryEntryOfClient(section, tab) {
  var t = section === "prehled" && tab === "uceni"
    ? "engineering" : (tab || "");
  var entries = primaryEntriesClient();
  for (var i = 0; i < entries.length; i++) {
    var hit = entries[i].targets.some(function (x) {
      return x.section === section && (x.tab || "") === t;
    });
    if (hit) return entries[i];
  }
  var fallback = section === "prehled" ? "prehled"
    : section === "projekty" || section === "obsah" ? "projekty"
    : section === "brany" ? "prace"
    : section === "lide" ? "lide-ai" : "vice";
  return entries.filter(function (e) {
    return e.id === fallback; })[0] || entries[0];
}
function primaryTargetVisibleClient(target) {
  if (!target) return false;
  if (target.scope === "all" && ownScope !== "all") return false;
  if (target.mode && target.mode !== portalMode) return false;
  if (target.href) {
    return !(target.samOnly && !samProjectActive());
  }
  var tabDef = menuTab(target.section, target.tab || "");
  if (tabDef && tabDef.perm && ownScope !== "all") return false;
  if (tabDef && tabDef.samOnly && !samProjectActive()) return false;
  return tabInPortalMode(target.section, target.tab || "");
}
function visiblePrimaryTargetsClient(entryId) {
  var entry = primaryEntriesClient().filter(function (e) {
    return e.id === entryId; })[0];
  if (!entry) return [];
  return entry.targets.filter(primaryTargetVisibleClient);
}
function goPrimaryEntry(entryId) {
  var targets = visiblePrimaryTargetsClient(entryId);
  if (!targets.length) return;
  // Globální vstupy začínají v globálním prostředí, nikdy
  // projektovým cílem (nález 1.22.88: Lidé a AI přepnulo
  // kontext na Bezpečně se Samem).
  var globalFirst = targets.filter(function (t) {
    return t.href || targetContextClient(t.section, t.tab || "") === "global";
  });
  var first = entryId === "projekty" ? targets[0]
    : (globalFirst[0] || targets[0]);
  if (first.href) { window.location.assign(first.href); return; }
  showCategory(first.section, false, first.tab || "");
  setDrawer(false);
  window.scrollTo(0, 0);
}
var gatesKnown = false;
function renderGateChip() {
  var chip = document.getElementById("gateChip");
  if (!chip) return;
  // Stav brány vidí jen účet, kterého se brány týkají.
  if (ownScope !== "all" || !gatesKnown) { chip.hidden = true; return; }
  chip.hidden = false;
  if (gatesPendingCount > 0) {
    chip.textContent = "Aktivní brána: čeká " + gatesPendingCount +
      (gatesPendingCount === 1 ? " rozhodnutí" : " rozhodnutí");
    chip.className = "gatechip waiting";
    chip.title = "Čekající brány najdeš v Práci. " +
      (ROZVRZENI.sensitiveGateNote || "");
  } else {
    chip.textContent = "Aktivní brána: OTEVŘENA";
    chip.className = "gatechip open";
    chip.title = ROZVRZENI.sensitiveGateNote || "";
  }
}
function renderPrimaryNav() {
  var loading = ownScope === null;
  document.querySelectorAll(".catnav,.bottomnav").forEach(function (n) {
    n.setAttribute("aria-busy", loading ? "true" : "false");
  });
  var loadNote = document.getElementById("navLoading");
  if (loadNote) loadNote.hidden = !loading;
  var active = primaryEntryOfClient(currentSection, currentTab);
  var counts = attentionBySection();
  var attention = attentionTotal();
  document.querySelectorAll("[data-primary]").forEach(function (b) {
    var id = b.dataset.primary;
    var visible = loading || visiblePrimaryTargetsClient(id).length > 0;
    b.disabled = loading;
    b.setAttribute("aria-disabled", loading ? "true" : "false");
    var group = b.closest("[data-primary-group]");
    if (group) group.hidden = !visible;
    if (active && id === active.id) {
      b.setAttribute("aria-current", "page");
    } else b.removeAttribute("aria-current");
  });
  document.querySelectorAll("[data-primary-badge]").forEach(function (n) {
    var id = n.dataset.primaryBadge;
    var c = id === "prehled" ? attention
      : id === "prace" ? gatesPendingCount : 0;
    n.hidden = !c;
    n.textContent = c ? String(c) : "";
    n.title = id === "prace"
      ? "Čekající brány: " + c + ". Schránka kolegů má vlastní počty na své záložce."
      : "Vyžaduje pozornost: " + c;
  });
  renderGateChip();
}
function renderNav() {
  var inProject = Boolean(currentProject);
  var pname = inProject ? projectName(currentProject) : "";
  var counts = attentionBySection();
  // Položky bez oprávnění se nezobrazí (jen oprávnění, ne kontext).
  document.querySelectorAll("[data-perm]").forEach(function (n) {
    n.hidden = ownScope !== "all";
  });
  renderPrimaryNav();
  var navName = document.getElementById("navProjectName");
  if (navName) navName.textContent = contextLabelClient();
  var navId = document.getElementById("navProjectId");
  if (navId) navId.textContent =
    currentContextClient() === "project" && inProject
      ? currentProject
      : "obecné funkce, žádný projekt";
  var surface = document.getElementById("surfaceNav");
  if (surface) surface.hidden = !(screenProjectId() && samProjectActive());
  var ctx = document.getElementById("adminContext");
  if (ctx) ctx.textContent = contextLabelClient();
  var swName = document.getElementById("projectSwitcherName");
  if (swName) swName.textContent = contextLabelClient();
  renderContextChip();
  // Drobečky: Globální › sekce / <projekt> › sekce › záložka
  var sec = menuSection(currentSection);
  var root = document.getElementById("breadcrumbRoot");
  if (root) root.textContent = currentContextClient() === "project"
    ? (pname || "Projekt") : "Globální prostředí";
  var bsec = document.getElementById("breadcrumbSection");
  if (bsec) bsec.textContent = sec ? sec.label : currentSection;
  var t = menuTab(currentSection, currentTab);
  var btab = document.getElementById("breadcrumbTab");
  var bsep = document.getElementById("breadcrumbTabSep");
  var showTab = Boolean(t && sec && sec.tabs.length > 1);
  if (btab) { btab.hidden = !showTab; btab.textContent = showTab ? t.label : ""; }
  if (bsep) bsep.hidden = !showTab;
  var title = document.getElementById("overviewTitle");
  if (title && screenProjectId()) {
    var chip = title.querySelector("[data-help-topic]");
    title.textContent = pname + " ";
    if (chip) title.appendChild(chip);
  }
  var samExtra = document.getElementById("samOverviewExtra");
  if (samExtra) samExtra.hidden = !(screenProjectId() && samProjectActive());
  if (screenProjectId()) renderProjectGroups();
  var backendAudit = document.getElementById("backendAuditWrap");
  if (backendAudit) backendAudit.hidden = !samProjectActive() || currentTab !== "bezpecnost";
  ["menuProjectLabel", "redirectProjectLabel"].forEach(function (id) {
    var n = document.getElementById(id);
    if (n) n.textContent = currentProject ? pname : "—";
  });
  renderSectionTabs();
  if (currentSection === "brany" && branyData) renderBrany();
  renderBottomNav();
  renderRecentProjects();
}
function renderSectionTabs() {
  // Záložky aktivního vstupu v jednom řádku s posunem:
  // cíle vstupu podle RBAC a režimu, aktivní zvýrazněná.
  // Jedna stránka jedna funkce, žádné druhé podmenu.
  var bar = document.getElementById("sectionTabs");
  if (!bar) return;
  var entry = primaryEntryOfClient(currentSection, currentTab);
  bar.textContent = "";
  if (!entry) { bar.hidden = true; return; }
  bar.setAttribute("aria-label", "Záložky: " + entry.label);
  var context = currentContextClient();
  var targets = visiblePrimaryTargetsClient(entry.id)
    .filter(function (t) {
      return t.href || targetContextClient(t.section, t.tab || "") === context;
    });
  if (targets.length < 2) { bar.hidden = true; return; }
  bar.hidden = false;
  targets.forEach(function (t) {
    var unreadTotal = (mailboxUnread.lide || 0) +
      (mailboxUnread.ai || 0);
    var countNote = t.section === "brany" && t.tab === "cekajici"
      ? (gatesKnown ? " (" + gatesPendingCount + " čeká)"
        : " (načítám…)")
      : t.section === "lide" && t.tab === "schranka"
      ? (unreadTotal ? " (" + unreadTotal + " nepřečtených)"
        : " (zprávy a úkoly)") : "";
    var b = el("button", t.label + countNote + (t.href ? " ↗" : ""));
    if (t.section === "brany") b.title = "Počítadlo u vstupu Práce a na téhle záložce ukazuje jen čekající brány, ne všechny zprávy schránky.";
    if (t.section === "lide" && t.tab === "schranka") b.title = "Číslo na záložce jsou nepřečtené zprávy obou částí schránky; počítadla uvnitř platí pro zobrazený seznam.";
    b.type = "button";
    if (t.section) b.dataset.tab = t.tab || "";
    var isActive = t.section === currentSection &&
      (t.tab || "") === currentTab;
    if (isActive) b.setAttribute("aria-current", "page");
    b.addEventListener("click", function () {
      if (t.href) { window.location.assign(t.href); return; }
      showCategory(t.section, false, t.tab || "");
      window.scrollTo(0, 0);
    });
    bar.appendChild(b);
  });
  var activeBtn = bar.querySelector('[aria-current="page"]');
  if (activeBtn) {
    // Jen posun řádku záložek, ne celé stránky; aktivní
    // záložka musí být celá vidět i na úzkém displeji.
    var left = activeBtn.offsetLeft;
    var right = left + activeBtn.offsetWidth;
    if (left < bar.scrollLeft + 8) {
      bar.scrollLeft = Math.max(0, left - 8);
    } else if (right > bar.scrollLeft + bar.clientWidth - 8) {
      bar.scrollLeft = Math.max(0,
        right - bar.clientWidth + 8);
    }
  }
}
var gatesPendingCount = 0;
function renderBottomNav() {
  var total = attentionTotal();
  var badge = document.getElementById("bottomAttentionBadge");
  if (badge) { badge.hidden = !total; badge.textContent = String(total); }
  var gatesBadge = document.getElementById("bottomGatesBadge");
  if (gatesBadge) { gatesBadge.hidden = !gatesPendingCount;
    gatesBadge.textContent = String(gatesPendingCount); }
  var active = primaryEntryOfClient(currentSection, currentTab);
  var visibleCount = 0;
  document.querySelectorAll("[data-bottom]").forEach(function (b) {
    var loading = ownScope === null;
    var visible = loading || visiblePrimaryTargetsClient(b.dataset.bottom).length > 0;
    b.hidden = !visible;
    b.disabled = loading;
    if (visible) visibleCount += 1;
    if (active && b.dataset.bottom === active.id) {
      b.setAttribute("aria-current", "page");
    } else b.removeAttribute("aria-current");
  });
  var nav = document.querySelector(".bottomnav");
  if (nav && visibleCount > 0) {
    nav.style.gridTemplateColumns =
      "repeat(" + visibleCount + ",1fr)";
  }
  renderGateChip();
}
function renderRecentProjects() {
  var row = document.getElementById("recentProjectsRow");
  if (!row) return;
  row.textContent = "";
  var recent = recentProjects()
    .map(function (id) { return products.filter(function (p) { return p.productId === id; })[0]; })
    .filter(Boolean).slice(0, 6);
  if (!recent.length) {
    row.appendChild(el("span", "Zatím žádný nedávno otevřený projekt.", "muted"));
    return;
  }
  recent.forEach(function (p) {
    var b = el("button", p.name);
    b.type = "button";
    b.addEventListener("click", function () { openProject(p.productId); });
    row.appendChild(b);
  });
}

function renderNewTopbar(section, tab) {
  // Horní lišta: drobečky Control / vstup / cíl (u projektu
  // název projektu), hledání Ctrl+K, Pro lidi/Pro AI a stav
  // brány jsou v HTML lišty; tady se plní drobečky a profil.
  var bar = document.getElementById("newTopbar");
  if (!bar) return;
  bar.hidden = false;
  var entry = primaryEntryOfClient(section, tab);
  var target = entry ? entry.targets.filter(function (x) {
    return x.section === section && (x.tab || "") === (tab || "");
  })[0] : null;
  var projName = currentProject ? projectName(currentProject) : "";
  var leaf = section === "projekty" && tab === "projekt" && projName
    ? projName
    : target ? target.label
    : menuTab(section, tab) ? menuTab(section, tab).label
    : entry ? entry.label : "Přehled";
  var title = document.getElementById("newTitle");
  if (title) title.textContent = leaf;
  var crumbs = document.getElementById("topCrumbs");
  if (crumbs) {
    crumbs.textContent = "";
    var rootBtn = el("button", "SYNTHESIS | Control");
    rootBtn.type = "button";
    rootBtn.addEventListener("click", function () {
      goPrimaryEntry("prehled");
    });
    crumbs.appendChild(rootBtn);
    if (entry) {
      crumbs.appendChild(el("span", "›", "sep"));
      var entryBtn = el("button", entry.label);
      entryBtn.type = "button";
      entryBtn.addEventListener("click", function () {
        goPrimaryEntry(entry.id);
      });
      crumbs.appendChild(entryBtn);
    }
    if (leaf && (!entry || leaf !== entry.label)) {
      crumbs.appendChild(el("span", "›", "sep"));
      var here = el("span", leaf, "here");
      here.setAttribute("aria-current", "page");
      crumbs.appendChild(here);
    }
  }
  var back = document.getElementById("newBackBtn");
  if (back) {
    back.onclick = function () {
      if (entry && entry.id !== "prehled") goPrimaryEntry(entry.id);
      else goPrimaryEntry("prehled");
    };
  }
  var name = document.getElementById("sidProfileName");
  var role = document.getElementById("sidProfileRole");
  var avatar = document.getElementById("sidAvatar");
  var nName = document.getElementById("newProfileName");
  var nRole = document.getElementById("newProfileRole");
  var nAvatar = document.getElementById("newAvatar");
  if (nName && name) nName.textContent = name.textContent;
  if (nRole && role) nRole.textContent = role.textContent;
  if (nAvatar && avatar) nAvatar.textContent = avatar.textContent;
  renderGateChip();
}

var PAGE_ID_SLUGS = {
  "prehled/": "control/uvodni",
  "prehled/globalni": "control/globalni-nastaveni",
  "prehled/prehled": "control/prehled-a-oznameni",
  "prehled/statistiky-ai": "uvod-statistiky-ai",
  "prehled/engineering": "globalni/engineering-system",
  "prehled/uceni": "globalni/engineering-system",
  "projekty/seznam": "globalni/vsechny-projekty",
  "projekty/prepinace": "projekt/prepinace-funkci",
  "projekty/statistiky": "projekt/statistiky",
  "projekty/moduly": "projekt/moduly-a-funkce",
  "projekty/kvalita": "projekt/kvalita-a-uplnost",
  "projekty/rozcestnik": "globalni/verejny-rozcestnik",
  "lide/dobrovolnici": "globalni/dobrovolnici",
  "lide/uzivatele": "projekt/uzivatele-a-role",
  "lide/agenti": "globalni/agenti-a-konektory",
  "lide/schranka": "globalni/schranka",
  "lide/licence": "globalni/licence-a-instalace",
  "lide/api-klice": "globalni/api-klice",
  "lide/admin-ucty": "globalni/admin-ucty",
  "lide/pripravujeme": "globalni/pripravujeme",
  "obsah/stranky": "projekt/stranky-webu",
  "obsah/aplikace": "projekt/obsah-aplikace",
  "obsah/menu": "projekt/menu-webu",
  "obsah/presmerovani": "projekt/presmerovani",
  "podpora/tickety": "projekt/podpora-tickety",
  "brany/cekajici": "globalni/brany-ke-schvaleni",
  "brany/rozhodnuti": "globalni/rozhodnuti-bran",
  "provoz/stav": "globalni/stav-sluzeb",
  "provoz/bezpecnost": "globalni/bezpecnost-a-audit",
  "provoz/limity": "globalni/bezpecnostni-limity",
  "provoz/nastaveni": "globalni/nastaveni-a-muj-ucet",
  "provoz/napoveda": "globalni/napoveda"
};
function pageIdFor(section, tab) {
  if (section === "projekty" && tab === "projekt") {
    var prod = products.filter(function (x) {
      return x.productId === currentProject; })[0];
    var slug = prod ? String(prod.name).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : "projekt";
    return "projekt/" + slug;
  }
  return PAGE_ID_SLUGS[section + "/" + tab] ||
    "control/" + section + (tab ? "/" + tab : "");
}
function renderPageIdAndToc(section, tab) {
  var pid = document.getElementById("pageId");
  if (pid) pid.textContent = pageIdFor(section, tab);
  // Staré prvky rozdělené po vzoru nového rozhraní: dlouhá
  // stránka dostane nahoře bento rozcestník svých částí
  // (nadpisy panelu), jedna část = jedna karta, ťuknutí
  // posune na část. Krátké stránky rozcestník nemají.
  var toc = document.getElementById("pageToc");
  if (!toc) return;
  toc.textContent = ""; toc.hidden = true;
  if (section === "prehled") return;
  var heads = [];
  document.querySelectorAll("[data-section]:not([hidden]) h3, " +
    "[data-section]:not([hidden]) h2").forEach(function (h) {
    if (h.dataset && h.dataset.noToc) return;
    var text = (h.textContent || "").trim();
    if (text && heads.indexOf(text) < 0 &&
        h.offsetParent !== null) heads.push(text);
  });
  var panelHeads = heads.slice(1, 13);
  if (panelHeads.length < 3) return;
  panelHeads.forEach(function (text) {
    var b = el("button", text);
    b.type = "button";
    b.addEventListener("click", function () {
      var target = Array.prototype.slice.call(
        document.querySelectorAll("[data-section]:not([hidden]) h3, " +
          "[data-section]:not([hidden]) h2")).filter(function (h) {
        return (h.textContent || "").trim() === text; })[0];
      if (target) target.scrollIntoView({ behavior: "smooth" });
    });
    toc.appendChild(b);
  });
  toc.hidden = false;
}
function renderSettingsProfile() {
  var box = document.getElementById("settingsProfileSummary");
  if (!box) return;
  var email = document.getElementById("accountEmail");
  var role = document.getElementById("accountRole");
  box.textContent = "";
  box.appendChild(el("h3", "Můj profil"));
  box.appendChild(el("p",
    "Přihlášený účet: " +
    (email && email.textContent ? email.textContent : "—") +
    (role && role.textContent ? " · " + role.textContent : "") +
    ". Globální nastavení, žádný konkrétní projekt; " +
    "projektové nastavení žije uvnitř projektu.", "muted"));
  box.appendChild(el("p",
    "Tady najdeš svůj účet, změnu hesla, moje přihlášení, " +
    "vzhled, retenci a přehled rolí. Projektové nastavení " +
    "žije uvnitř konkrétního projektu.", "muted"));
  var links = el("p", null, "row");
  [["Můj účet a heslo", "#provoz/muj-ucet"],
   ["Profily lidí a AI", "/profily/"],
   ["Trezor", "/trezor/"],
   ["Nápověda", "#provoz/napoveda"]].forEach(function (x) {
    var link = el("a", x[0], "btn"); link.href = x[1];
    links.appendChild(link);
  });
  box.appendChild(links);
}
function showCategory(name, keepHash, tabArg) {
  if (name === "provoz/brana-projektu" || name === "brana") gatewayOpen = true;
  // Opakované vykreslení po načtení dat drží sekci i záložku.
  if (keepHash && name === currentCategory && currentSection) {
    name = currentSection; tabArg = currentTab;
  }
  var target = resolveTarget(name, tabArg);
  var section = target.section;
  var tab = target.tab || defaultTabOf(section);
  // Přímý odkaz na stránku druhého režimu přepne režim sám.
  var targetMode = modeForTargetClient(section, tab);
  if (targetMode && targetMode !== portalMode) {
    portalMode = targetMode;
    try {
      localStorage.setItem("synthesis-control-rezim", portalMode);
    } catch (e) {}
    applyPortalMode();
  }
  if (!menuSection(section)) { section = "prehled"; tab = DEFAULT_PREHLED_TAB; }
  if (tab && !menuTab(section, tab) &&
      !(section === "prehled" && ["globalni", "prehled", "statistiky-ai", "engineering", "lojza"].includes(tab))) {
    tab = defaultTabOf(section);
  }
  document.body.classList.toggle("home-mode",
    section === "prehled" && tab === "");
  // Administrace projektu a globální nastavení bez staré
  // duplicitní kostry (1.20.63): jen vlastní hlavička,
  // menu a tlačítko ← Projekty.
  document.body.classList.toggle("project-mode",
    section === "projekty" && tab === "projekt");
  document.body.classList.toggle("global-mode",
    section === "prehled" && tab === "globalni");
  // Projektová sekce bez vybraného projektu: menu zůstává,
  // obsah vysvětlí výběr projektu místo tichého přesměrování.
  currentSection = section;
  currentTab = tab;
  currentCategory = panelCategory(section, tab);
  viewMode = targetContextClient(section, tab) === "project" && currentProject ? "project" : "home";
  var detailBox = document.getElementById("detailBox");
  if (detailBox && !detailState) detailBox.hidden = true;
  if (detailBox && detailState && currentCategory !== detailState.category &&
      !(detailState.category === "projekty" && section === "projekty")) {
    detailBox.hidden = true;
    detailState = null;
  }
  var tabDef = menuTab(section, tab);
  var needsProject = Boolean(tabDef && (tabDef.project || tabDef.samOnly));
  // 1.20.39: část, kterou projekt nemá, se neukazuje vůbec
  // ani jako vysvětlující panel — odkaz vede na stránku
  // Projekt (bez vybraného projektu na seznam projektů).
  if (tabIsUnavailable(section, tab) && currentProject) {
    showCategory("projekty", false, "projekt");
    return;
  }
  if (needsProject && !currentProject) {
    showCategory("projekty", false, "seznam");
    return;
  }
  var unavailable = false;
  var panels = panelsFor(section, tab);
  // Schránka kolegů (1.20.46): přímý odkaz #lide/schranka
  // otevře rovnou schránku, záložka Agenti seznam tokenů.
  var agentTitle = document.getElementById("agentTokensTitle");
  if (section === "lide" && tab === "schranka") {
    // Část podle režimu ještě před odkrytím panelu, žádný
    // záblesk starého obsahu ani opožděný skok pod lepivou
    // lištu (oprava 1.22.88).
    setMailboxPart(portalMode === "ai" ? "ai" : "lide");
    showAgentStep("schranka");
    if (agentTitle) agentTitle.textContent = "Schránka kolegů";
    var stepBtns = document.getElementById("agentStepButtons");
    if (stepBtns) stepBtns.hidden = true;
    var agentIntro = document.getElementById("agentTokensIntro");
    if (agentIntro) agentIntro.hidden = true;
  } else if (section === "lide" && tab === "agenti") {
    showAgentStep("");
    if (agentTitle) agentTitle.textContent = "Agenti a konektory";
    var stepBtns2 = document.getElementById("agentStepButtons");
    if (stepBtns2) stepBtns2.hidden = false;
    var agentIntro2 = document.getElementById("agentTokensIntro");
    if (agentIntro2) agentIntro2.hidden = false;
  }
  if (tabDef && tabDef.planned) {
    var pt = document.getElementById("plannedTitle");
    var px = document.getElementById("plannedText");
    if (pt) pt.textContent = tabDef.label;
    if (px) px.textContent = tabDef.description || "";
  }
  document.querySelectorAll("[data-section]").forEach(function (sec) {
    sec.hidden = Boolean(detailState) || unavailable ||
      panels.indexOf(sec.id) < 0 || !sec.dataset.ready;
  });
  // Více (globální prostředí) se musí vykreslit i při vstupu
  // přes navigaci, ne jen tlačítkem/hashí (CTRL-UI-0111).
  if (section === "prehled" && tab === "globalni") {
    renderSidGlobal();
  }
  // Nastavení nesmí být prázdné (CTRL-UI-0112): profilová
  // část se vykreslí vždy, i bez projektu Sama.
  if (section === "provoz" && tab === "nastaveni") {
    renderSettingsProfile();
  }
  if (section === "prehled" && tab === "lojza") loadLojza();
  if (section === "prehled" && tab === "engineering") loadEngineering();
  if (section === "prehled" && tab === "statistiky-ai") loadAiStats();
  // Brána projektů je krok uvnitř Provoz › Stav (1.20.39).
  var gwBox = document.getElementById("gatewayBox");
  if (gwBox) gwBox.hidden = !(gatewayOpen && section === "provoz" &&
    tab === "stav" && !detailState);
  if (section !== "provoz" || tab !== "stav") gatewayOpen = false;
  var storeBoxEl = document.getElementById("storeBox");
  if (storeBoxEl) storeBoxEl.hidden = !(storeOpen &&
    section === "projekty" && tab === "rozcestnik" && !detailState);
  if (section !== "projekty" || tab !== "rozcestnik") storeOpen = false;
  // Části panelů podle záložky (jedno téma na obrazovku).
  var partKey = section + ":" + tab;
  document.querySelectorAll("[data-tabpart]").forEach(function (n) {
    var parts = n.dataset.tabpart.split(/\s+/);
    if (parts.indexOf(partKey) >= 0) {
      if (n.id !== "agentPersonSection" && n.id !== "samSettingsWrap") n.hidden = false;
      if (n.id === "samSettingsWrap") n.hidden = false;
      if (n.id === "samBackendPart") n.hidden = !samProjectActive();
    } else {
      n.hidden = true;
    }
  });
  var ubox = document.getElementById("unavailableBox");
  if (ubox) {
    ubox.hidden = Boolean(detailState) || !unavailable;
    if (unavailable) {
      var ut = document.getElementById("unavailableTitle");
      var ux = document.getElementById("unavailableText");
      var secLabel = menuSection(section) ? menuSection(section).label : section;
      var tabLabel = menuTab(section, tab) ? menuTab(section, tab).label : "";
      var pick = document.getElementById("unavailableProjects");
      var goBtn = document.getElementById("unavailableGo");
      if (!currentProject) {
        if (ut) ut.textContent = secLabel + (tabLabel ? " › " + tabLabel : "") +
          ": vyberte projekt";
        if (ux) ux.textContent = "Sekce " + secLabel + " patří konkrétnímu projektu. " +
          "Klikněte na projekt a sekce se otevře rovnou v něm.";
        if (goBtn) goBtn.hidden = true;
        if (pick) {
          pick.textContent = "";
          products.filter(function (p) { return p.status !== "archived"; })
            .forEach(function (p) {
              var card = el("button");
              card.type = "button";
              var head = el("b", p.name);
              var sub = el("span",
                (p.status === "active" ? "Aktivní" : "Připravujeme") +
                " · otevřít " + secLabel, "muted");
              card.appendChild(head); card.appendChild(sub);
              card.addEventListener("click", function () {
                openProject(p.productId);
              });
              pick.appendChild(card);
            });
          if (!pick.children.length) {
            pick.appendChild(el("p",
              "Zatím tu není žádný projekt, který by šel otevřít.", "muted"));
          }
        }
      } else {
        if (goBtn) goBtn.hidden = false;
        if (pick) pick.textContent = "";
        if (ut) ut.textContent = (tabLabel || secLabel) + " — tento projekt tuhle část nemá";
        if (ux) ux.textContent = "Část „" + (tabLabel || secLabel) + "“ má jen projekt " +
          "Bezpečně se Samem. Projekt " + projectName(currentProject) +
          " ji nemá, proto je v menu šedě a obsah se tu nezobrazuje. Nic tím nezmizelo: " +
          "po přepnutí na Bezpečně se Samem bude zase dostupná.";
      }
    }
  }
  renderNav();
  renderNewTopbar(section, tab);
  setTimeout(function () { renderPageIdAndToc(section, tab); }, 60);
  var entryDef = primaryEntryOfClient(section, tab);
  var targetDef = entryDef ? entryDef.targets.filter(function (x) {
    return x.section === section && (x.tab || "") === tab;
  })[0] : null;
  document.title = (entryDef ? entryDef.label : "Přehled") +
    (targetDef && targetDef.label !== (entryDef && entryDef.label)
      ? " › " + targetDef.label : "") +
    " — SYNTHESIS | Control";
  if (!keepHash) {
    var hash = section === "prehled" && tab === "globalni" ? "#globalni"
      : section === "prehled" && tab === "prehled" ? "#prehled/prehled"
      : section === "prehled" && tab === "statistiky-ai" ? "#prehled/statistiky-ai"
      : section === "prehled" && tab === "engineering" ? "#prehled/engineering"
      : section === "prehled" && tab === "lojza" ? "#prehled/lojza"
      : section === "prehled" ? "#uvod"
      : "#" + section + (tab ? "/" + tab : "");
    if (location.hash !== hash) history.replaceState(null, "", hash);
  }
}
function clearProject() {
  currentProject = "";
  try { localStorage.removeItem("synthesis-control-project"); } catch (e) {}
}
function goHome(category) {
  // Globální kontext: zapamatovaný projekt zůstává pro návrat
  // přepínačem, ale v globálním prostředí není aktivní a
  // globální obrazovky ho nepoužívají (screenProjectId).
  var target = category ? resolveTarget(category) : { section: "prehled", tab: DEFAULT_PREHLED_TAB };
  showCategory(target.section, false, target.tab);
  setDrawer(false);
  window.scrollTo(0, 0);
  load();
}
// Při přepnutí projektu nesmí zůstat data, nadpisy ani
// záložky předchozího (CTRL-UI-0681, nadpis Čtení nad
// Matematikou CTRL-UI-1380): projektové panely se synchronně
// vyčistí a ukážou načítání nového projektu, odpovědi pro
// starý projekt se zahodí podle zachyceného ID.
var projectDataGeneration = 0;
function clearProjectScopedData(nextProjectId) {
  projectDataGeneration += 1;
  var name = nextProjectId ? projectName(nextProjectId) : "";
  ["overviewBox", "statsBox", "statsOverviewBox",
   "localSupportBox", "webPagesBox", "webMenuBox",
   "qualityBox", "featuresBox"].forEach(function (id) {
    var box = document.getElementById(id);
    if (!box) return;
    box.removeAttribute("data-ready");
    box.querySelectorAll("[data-project-data]").forEach(
      function (n) { n.textContent = ""; });
  });
  ["statsCards", "statsOverviewCards", "localSupportList",
   "webPagesList", "webMenuList"].forEach(function (id) {
    var n = document.getElementById(id);
    if (n) n.textContent = "";
  });
  ["statsState", "statsOverviewState", "localSupportState",
   "webPagesState"].forEach(function (id) {
    var n = document.getElementById(id);
    if (n) {
      n.textContent = name ? "Načítám projekt " + name + "…" : "";
      n.className = "muted";
    }
  });
  var title = document.getElementById("projectAdminTitle");
  if (title && name) title.textContent = name;
  document.title = (name ? name + " — " : "") +
    "SYNTHESIS | Control";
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
  // Sekci zachovat jen uvnitř projektového cíle. Ze seznamu
  // projektů (globální) musí Otevřít projekt reagovat a jít
  // na stránku projektu (CTRL-UI-0130).
  var keepSection = !category &&
    targetContextClient(currentSection, currentTab) === "project"
    ? { section: currentSection, tab: currentTab } : null;
  var previousProject = currentProject;
  currentProject = productId || "";
  if (previousProject !== currentProject) {
    clearProjectScopedData(currentProject);
  }
  try {
    if (currentProject) localStorage.setItem("synthesis-control-project", currentProject);
  } catch (e) {}
  viewMode = "project";
  recordRecentProject(currentProject);
  if (category) {
    var t = resolveTarget(category);
    showCategory(t.section, false, t.tab);
  } else if (keepSection) {
    // Přepnutí projektu zachová sekci i záložku.
    showCategory(keepSection.section, false, keepSection.tab);
  } else {
    showCategory("projekty", false, "projekt");
  }
  setDrawer(false);
  closeSwitcher();
  window.scrollTo(0, 0);
  load();
}
function setDrawer(open) {
  var sb = document.querySelector(".sidebar");
  if (sb) sb.classList.toggle("open", open);
  ["menuBtn", "topMenuBtn"].forEach(function (id) {
    var b = document.getElementById(id);
    if (b) { b.setAttribute("aria-expanded", open ? "true" : "false"); b.setAttribute("aria-label", open ? "Zavřít menu" : "Otevřít menu"); }
  });
}
document.querySelectorAll("[data-primary]").forEach(function (b) {
  b.addEventListener("click", function () {
    goPrimaryEntry(b.dataset.primary);
  });
});
document.querySelectorAll("[data-bottom]").forEach(function (b) {
  b.addEventListener("click", function () {
    window.__bottomTasks = false;
    goPrimaryEntry(b.dataset.bottom);
  });
});
var mailboxNavBtn = document.getElementById("mailboxNavBtn");
if (mailboxNavBtn) mailboxNavBtn.addEventListener("click", function () {
  showCategory("lide", false, "schranka");
  setDrawer(false);
  window.scrollTo(0, 0);
});
var sidGlobalBtn = document.getElementById("sidGlobalBtn");
if (sidGlobalBtn) sidGlobalBtn.addEventListener("click", function () {
  renderSidGlobal();
  showCategory("globalni");
  window.scrollTo(0, 0);
});

var newProfileBtn = document.getElementById("newProfileBtn");
if (newProfileBtn) newProfileBtn.addEventListener("click", function () {
  showCategory("provoz", false, "nastaveni"); window.scrollTo(0, 0);
});
var newSearchBtn = document.getElementById("newSearchBtn");
if (newSearchBtn) newSearchBtn.addEventListener("click", function () {
  if (typeof openPalette === "function") openPalette();
});
var newRefreshBtn = document.getElementById("newRefreshBtn");
if (newRefreshBtn) newRefreshBtn.addEventListener("click", function () { load(); });
var sidGlobalBack = document.getElementById("sidGlobalBack");
if (sidGlobalBack) sidGlobalBack.addEventListener("click", function () {
  goHome("prehled");
});
var projectAdminBack = document.getElementById("projectAdminBack");
if (projectAdminBack) projectAdminBack.addEventListener("click", function () {
  goHome("prehled");
});
var sidProfileBtn = document.getElementById("sidProfileBtn");
if (sidProfileBtn) sidProfileBtn.addEventListener("click", function () {
  showCategory("provoz", false, "nastaveni");
  window.scrollTo(0, 0);
});
var unavailableGo = document.getElementById("unavailableGo");
if (unavailableGo) unavailableGo.addEventListener("click", function () {
  if (currentProject) showCategory("projekty", false, "projekt");
  else showCategory("projekty", false, "seznam");
  window.scrollTo(0, 0);
});
// Rozbalovací kroky (1.20.39): formuláře a podrobnosti až
// po kliku, ne vše najednou na dlouhé stránce.
function wireToggle(btnId, wrapId, onToggle) {
  var btn = document.getElementById(btnId);
  var wrap = document.getElementById(wrapId);
  if (!btn || !wrap) return;
  btn.addEventListener("click", function () {
    var open = wrap.hidden;
    wrap.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (onToggle) onToggle(open);
  });
}
wireToggle("diagnosticsToggle", "diagnosticsWrap");
wireToggle("changelogToggle", "changelogBox");
wireToggle("gatewayCanToggle", "gatewayCanCannot");
wireToggle("directoryFormToggle", "directoryEditWrap");
wireToggle("directoryEmbedToggle", "directoryEmbedWrap");
var storeToggleBtn = document.getElementById("storeToggle");
if (storeToggleBtn) storeToggleBtn.addEventListener("click", function () {
  storeOpen = !storeOpen;
  storeToggleBtn.setAttribute("aria-expanded", storeOpen ? "true" : "false");
  showCategory("projekty", false, "rozcestnik");
  if (storeOpen) {
    var sb = document.getElementById("storeBox");
    if (sb) sb.scrollIntoView();
  }
});
// Agenti a konektory jako kroky (1.20.39): nahoře seznam
// tokenů, každá akce vlastní obrazovka po kliku, zpět
// tlačítkem na seznam. Formuláře nejsou vidět najednou.
function showAgentStep(step) {
  var listWrap = document.getElementById("agentListWrap");
  var listSection = document.getElementById("agentTokenListSection");
  document.querySelectorAll("[data-agent-step]").forEach(function (sec) {
    sec.hidden = !step ||
      sec.dataset.agentStep.split(/\\s+/).indexOf(step) < 0;
  });
  var policyPart = document.getElementById("agentPolicyPart");
  if (policyPart) policyPart.hidden = step === "schranka";
  if (listWrap) listWrap.hidden = Boolean(step);
  if (listSection) listSection.hidden = Boolean(step);
  document.querySelectorAll("[data-agent-step-btn]").forEach(function (b) {
    b.setAttribute("aria-pressed",
      b.dataset.agentStepBtn === step ? "true" : "false");
  });
  if (step) window.scrollTo(0, 0);
}
document.querySelectorAll("[data-agent-step-btn]").forEach(function (b) {
  b.addEventListener("click", function () {
    showAgentStep(b.dataset.agentStepBtn);
  });
});
document.querySelectorAll("[data-agent-step]").forEach(function (sec) {
  var back = el("button", "← Zpět na seznam tokenů");
  back.type = "button";
  back.addEventListener("click", function () { showAgentStep(""); });
  sec.insertBefore(back, sec.firstChild);
});
wireToggle("newProjectToggle", "newProjectWrap", function (open) {
  if (open) {
    var f = document.getElementById("newProjectId");
    if (f) setTimeout(function () { f.focus(); }, 60);
  }
});
wireToggle("projectTableToggle", "projectTableWrap", function (open) {
  var t = document.getElementById("projectTableToggle");
  if (t) t.dataset.userClosed = open ? "" : "1";
});
var gatewayToggleBtn = document.getElementById("gatewayToggle");
if (gatewayToggleBtn) gatewayToggleBtn.addEventListener("click", function () {
  gatewayOpen = !gatewayOpen;
  gatewayToggleBtn.setAttribute("aria-expanded", gatewayOpen ? "true" : "false");
  showCategory("provoz", false, "stav");
  if (gatewayOpen) {
    var gw = document.getElementById("gatewayBox");
    if (gw) gw.scrollIntoView();
  }
});
document.querySelectorAll("[data-goto-global]").forEach(function (b) {
  b.addEventListener("click", function () {
    var t = resolveTarget(b.dataset.gotoGlobal);
    showCategory(t.section, false, t.tab);
    window.scrollTo(0, 0);
  });
});
["menuBtn", "topMenuBtn"].forEach(function (id) {
  var b = document.getElementById(id);
  if (b) b.addEventListener("click", function () {
    var sb = document.querySelector(".sidebar");
    setDrawer(!(sb && sb.classList.contains("open")));
  });
});
document.addEventListener("keydown", function (ev) {
  if (ev.key === "Escape") { setDrawer(false); closeSwitcher(); }
});
// ---- Přepínač projektu: hledání bez diakritiky, nedávné
// první, odznaky pozornosti, položka Globální ----
function projectAttentionCount(productId) {
  try {
    return attentionItems()
      .filter(function (i) { return i.projectId === productId; })
      .reduce(function (sum, i) { return sum + i.count; }, 0);
  } catch (e) { return 0; }
}
function renderSwitcher(query) {
  var list = document.getElementById("projectSwitcherList");
  if (!list) return;
  list.textContent = "";
  var q = searchNormalize(query || "").trim();
  function matches(p) {
    if (!q) return true;
    return searchNormalize(p.name + " " + p.productId + " " + (p.description || "")).indexOf(q) >= 0;
  }
  var globalBtn = el("button", null);
  globalBtn.type = "button";
  globalBtn.appendChild(el("span", "Globální prostředí"));
  // Globální prostředí je aktuální jen v globálním kontextu,
// uvnitř projektu nikdy (CTRL-UI-0662).
  globalBtn.appendChild(el("span",
    currentContextClient() === "global" ? "aktuální" : "", "where"));
  globalBtn.addEventListener("click", function () { closeSwitcher(); goHome("prehled"); });
  list.appendChild(globalBtn);
  var recentIds = recentProjects();
  var recent = recentIds
    .map(function (id) { return products.filter(function (p) { return p.productId === id; })[0]; })
    .filter(function (p) { return p && matches(p); });
  var rest = products.filter(function (p) {
    return matches(p) && recentIds.indexOf(p.productId) < 0;
  }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), "cs"); });
  function addGroup(title, items) {
    if (!items.length) return;
    list.appendChild(el("div", title, "switcherhead"));
    items.forEach(function (p) {
      var b = el("button", null);
      b.type = "button";
      b.appendChild(el("span", p.name));
      var att = projectAttentionCount(p.productId);
      var meta = (p.status === "prepared" ? "připravujeme" :
        p.status === "archived" ? "archivovaný" : "aktivní") +
        (att ? " · pozornost " + att : "") +
        (p.productId === screenProjectId() && screenProjectId() ? " · aktuální" : "");
      b.appendChild(el("span", meta, "where"));
      b.disabled = p.status === "archived";
      if (b.disabled) b.title = "Archivovaný projekt nejde otevřít; obnovení je v detailu projektu.";
      b.addEventListener("click", function () { openProject(p.productId); });
      list.appendChild(b);
    });
  }
  addGroup("Nedávné", recent);
  addGroup("Všechny projekty", rest);
  if (!recent.length && !rest.length) {
    list.appendChild(el("p", "Žádný projekt neodpovídá hledání.", "muted"));
  }
}
function closeSwitcher() {
  var panel = document.getElementById("projectSwitcherPanel");
  var btn = document.getElementById("projectSwitcherBtn");
  if (panel) panel.hidden = true;
  if (btn) btn.setAttribute("aria-expanded", "false");
}
var switcherBtn = document.getElementById("projectSwitcherBtn");
if (switcherBtn) switcherBtn.addEventListener("click", function () {
  var panel = document.getElementById("projectSwitcherPanel");
  var open = Boolean(panel && panel.hidden);
  if (panel) panel.hidden = !open;
  switcherBtn.setAttribute("aria-expanded", open ? "true" : "false");
  if (open) {
    renderSwitcher("");
    var input = document.getElementById("projectSwitcherSearch");
    if (input) { input.value = ""; setTimeout(function () { input.focus(); }, 30); }
  }
});
var switcherSearch = document.getElementById("projectSwitcherSearch");
if (switcherSearch) switcherSearch.addEventListener("input", function (ev) {
  renderSwitcher(ev.target.value);
});
document.addEventListener("click", function (ev) {
  var wrap = document.querySelector(".switcherwrap");
  if (wrap && !wrap.contains(ev.target)) closeSwitcher();
});
function routeFromHash() {
  var hash = location.hash.replace("#", "");
  if (!hash) { showCategory("prehled", true); return; }
  if (hash === "uvod") { showCategory("prehled", false, ""); return; }
  if (hash === "globalni") { renderSidGlobal();
    showCategory("globalni", true); return; }
  if (hash === "prehled") { showCategory("prehled", true); return; }
  var target = resolveTarget(hash);
  showCategory(target.section, false, target.tab);
}
window.addEventListener("hashchange", routeFromHash);
applyPortalMode();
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
      " · stav " + mbState(r.status) + " · " + fmtDate(r.createdAt)));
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
    card.appendChild(el("div", "Typ užívání: " + ((r.usageTypes || []).join(", ") || "neuvedeno") + " · stav " + mbState(r.status) + " · " + fmtDate(r.createdAt)));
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
  var shown = value == null ? "—"
    : typeof value === "object"
      ? String(value.value ?? value.count ?? value.total ?? "—")
      : String(value);
  card.appendChild(el("b", shown));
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
        " (tahle administrace).",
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
  feature_attention_acknowledged: "Potvrzení citlivé funkce (vím o tom)",
  recurring_check_run: "Běh pravidelné kontroly",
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
  redirect_deleted: "Smazání přesměrování",
  directory_entry_created: "Vytvoření karty rozcestníku",
  directory_entry_updated: "Úprava karty rozcestníku",
  directory_entry_deleted: "Smazání karty rozcestníku",
  agent_admin_write: "Zápis agenta přes admin API",
  agent_token_created: "Vytvoření agentního tokenu",
  agent_token_updated: "Úprava agentního tokenu",
  agent_token_revoked: "Zneplatnění agentního tokenu",
  agent_token_rotated: "Rotace agentního tokenu",
  agent_token_renamed: "Přejmenování agentního tokenu",
  agent_tokens_emergency_revoke_all: "Nouzové zneplatnění všech agentních tokenů",
  agent_onboarding_approved: "Schválení onboardingu dobrovolníka",
  agent_onboarding_revoked: "Zneplatnění schválení onboardingu",
  agent_onboarding_token_issued: "Vydání tokenu dobrovolníkovi",
  agent_onboarding_token_revoked: "Zneplatnění tokenu dobrovolníka",
  agent_onboarding_token_rotated: "Rotace tokenu dobrovolníka",
  agent_approval_issued: "Vydání schválení zápisu agenta",
  agent_approval_revoked: "Zrušení schválení zápisu agenta",
  agent_policy_updated: "Úprava politiky konektoru",
  agent_message_sent: "Odeslání zprávy agentovi",
  agent_first_message_sent: "První zpráva od uživatele Sofii",
  agent_welcome_message_created: "Uvítací zpráva k tokenu",
  agent_colleague_message_sent: "Zpráva kolegovi",
  agent_message_answered: "Odpověď na zprávu",
  agent_message_closed: "Uzavření zprávy",
  agent_message_optin_updated: "Změna opt-inu schránky",
  agent_request_denied: "Odmítnutý požadavek agenta",
  agent_scope_denied: "Odmítnutí pro chybějící právo agenta",
  agent_policy_denied: "Odmítnutí podle politiky konektoru",
  agent_token_denied: "Odmítnutí neplatného tokenu",
  agent_audit_read: "Čtení auditu agentem",
  agent_content_read: "Čtení obsahu agentem",
  agent_support_read: "Čtení podpory agentem",
  agent_licences_read: "Čtení licencí agentem",
  agent_capabilities_read: "Čtení schopností agentem",
  accounts_merged: "Sloučení účtů",
  accounts_merge_reverted: "Vrácení sloučení účtů",
  alias_requested: "Žádost o alias",
  alias_revoked: "Zrušení aliasu"
};
function auditActionLabel(action) {
  if (AUDIT_ACTION_LABELS[action]) return AUDIT_ACTION_LABELS[action];
  // Neznámý technický kód česky aspoň rozložit, kód je v detailu.
  return String(action || "záznam").replace(/_/g, " ");
}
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
      items.push({ label: "API klíč bez použití přes 30 dní" +
        " — zvažte rotaci nebo zneplatnění (detail uvnitř projektu)", count: r.apiKeysUnused,
        category: "apiklice", projectId: r.productId });
    }
  });
  products.forEach(function (p) {
    if (p.status === "archived") return;
    (p.features || []).forEach(function (f) {
      // Potvrzené "vím o tom" (1.20.24) nesvítí na Přehledu,
      // v oznámeních ani v odznaku spodního menu; potvrzení
      // platí jen pro tento stav a verzi přepínače.
      if (f.sensitive && f.enabled && !f.defaultEnabled &&
          !f.attentionAcknowledged && !f.attentionApproved) {
        items.push({ label: "Citlivá funkce zapnutá nad výchozí stav: " + f.name +
          " (detail uvnitř projektu)", count: 1, category: "prepinace",
          projectId: p.productId, featureKey: f.key,
          featureVersion: f.version, acknowledgeable: ownScope === "all" });
      }
    });
  });
  return items;
}
function acknowledgedAttentionItems() {
  var items = [];
  products.forEach(function (p) {
    if (p.status === "archived") return;
    (p.features || []).forEach(function (f) {
      if (f.sensitive && f.enabled && !f.defaultEnabled &&
          (f.attentionAcknowledged || f.attentionApproved)) {
        var src = f.attentionAcknowledged || f.attentionApproved;
        items.push({ label: f.name + " (detail uvnitř projektu)",
          projectId: p.productId, featureKey: f.key,
          acknowledgedBy: src.by,
          acknowledgedAt: src.at,
          acknowledgedScope: src.scope || null,
          approvedByToggle: Boolean(f.attentionApproved) &&
            !f.attentionAcknowledged });
      }
    });
  });
  return items;
}
function acknowledgeAttention(item, btn) {
  if (btn) btn.disabled = true;
  api("v1/admin/products/" + encodeURIComponent(item.projectId) +
      "/features/" + encodeURIComponent(item.featureKey) + "/acknowledge",
    { method: "POST",
      body: JSON.stringify({ expectedVersion: item.featureVersion }) })
    .then(function (data) {
      products.forEach(function (p) {
        if (p.productId !== item.projectId) return;
        (p.features || []).forEach(function (f) {
          if (f.key === item.featureKey && data.feature) {
            f.attentionAcknowledged = data.feature.attentionAcknowledged;
          }
        });
      });
      renderHomeAttention();
      renderNav();
      renderBottomNav();
      renderProjectCards();
    })
    .catch(function (e) {
      if (btn) btn.disabled = false;
      showMsg("Potvrzení se nepovedlo: " +
        ((e.data && (e.data.message || e.data.error)) || e.message), "err");
    });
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
    // Jeden seznam, žádná duplicita Čeká na tebe vs
    // Oznámení (CTRL-UI-0036/0037); druhý jen odkazuje.
    var summaryLi = el("li");
    summaryLi.appendChild(el("span",
      "Položek vyžadujících pozornost: " + total +
      " — seznam je v části Čeká na tebe výše, tady se " +
      "neopakuje."));
    list.appendChild(summaryLi);
    items.forEach(function (item) {
      [box].forEach(function (target) {
        var li = el("li");
        var labelWithProject = item.projectId
          ? projectName(item.projectId) + ": " + item.label
          : item.label;
        li.appendChild(el("span", labelWithProject));
        var right = el("span", null, "row");
        right.appendChild(el("span", String(item.count), "count"));
        var go = el("button", "Otevřít"); go.type = "button";
        go.setAttribute("aria-label", "Otevřít: " + item.label);
        go.addEventListener("click", function () {
          openProject(item.projectId, item.category);
        });
        right.appendChild(go);
        if (item.acknowledgeable && item.featureKey) {
          var ack = el("button", "Vím o tom"); ack.type = "button";
          ack.setAttribute("aria-label", "Vím o tom: " + item.label);
          ack.addEventListener("click", function () {
            acknowledgeAttention(item, ack);
          });
          right.appendChild(ack);
        }
        li.appendChild(right);
        target.appendChild(li);
      });
    });
  }
  var ackBox = document.getElementById("acknowledgedAttention");
  var ackList = document.getElementById("acknowledgedAttentionList");
  if (ackBox && ackList) {
    var acked = acknowledgedAttentionItems();
    ackBox.hidden = !acked.length;
    ackList.textContent = "";
    acked.forEach(function (item) {
      var li = el("li");
      li.appendChild(el("span", item.label + " — " +
        (item.approvedByToggle ? "zapnuto neomezeným adminem " : "potvrzeno ") +
        fmtDate(item.acknowledgedAt) + " (" + item.acknowledgedBy + ")" +
        (item.acknowledgedScope
          ? " · rozsah " +
            item.acknowledgedScope.featureKey + " verze " +
            item.acknowledgedScope.featureVersion
          : "")));
      ackList.appendChild(li);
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
    renderNav();
    renderProjectCards();
    renderSidHome();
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
var OPERATIONS_STATE = { ok: "Běží", down: "Nedostupná", unknown: "Neověřeno", prepared: "Připraveno (skryté)" };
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
  var globalSvc = document.getElementById("globalServiceState");
  if (globalSvc) globalSvc.textContent = d.summary.text +
    " Poslední kontrola: " + fmtDate(d.checkedAt) + ".";
  // 1.20.39: web, aplikace a backend Sama sdílejí verzi —
  // jedna řádka místo tří duplicit, odkazy zůstanou všechny.
  var svcRows = [];
  (d.services || []).forEach(function (svc) {
    var mergeable = ["web", "app", "api"].indexOf(svc.id) >= 0;
    var existing = mergeable && svcRows.filter(function (r) {
      return r.merged && r.version === svc.version && r.state === svc.state;
    })[0];
    if (existing) {
      existing.parts.push(svc);
      existing.name = "Bezpečně se Samem (web, aplikace, backend)";
      return;
    }
    var rowSvc = Object.assign({}, svc, { parts: [svc], merged: mergeable });
    svcRows.push(rowSvc);
  });
  svcRows.forEach(function (svc) {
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
    svc.parts.forEach(function (part) {
      if (!part.link) return;
      var a = el("a", part.linkLabel || "Otevřít", "btnlink");
      a.href = part.link; a.target = "_blank"; a.rel = "noopener";
      a.setAttribute("aria-label", "Otevřít " + part.name);
      row.appendChild(a);
    });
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

// Stav VPS (1.21.2): data z GET v1/admin/vps.
var vpsData = null;
function fmtBytes(n) {
  if (n == null) return "—";
  var u = ["B", "kB", "MB", "GB", "TB"], i = 0;
  while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
  return (Math.round(n * 10) / 10) + " " + u[i];
}
function renderVps() {
  var box = document.getElementById("vpsBox");
  var state = document.getElementById("vpsState");
  if (!box) return;
  box.textContent = "";
  if (!vpsData) { state.textContent = "Stav VPS se zatím nenačetl."; return; }
  var d = vpsData, h = d.host || {}, sum = d.summary || {};
  state.textContent = "Poslední měření: " + fmtDate(d.checkedAt) +
    " · Control " + (d.version || "—") + " · služby " +
    sum.servicesOk + "/" + sum.servicesTotal +
    " · ping průměr " + (sum.pingAvgMs == null ? "—" : sum.pingAvgMs + " ms") +
    (sum.pingSlowest ? " · nejpomalejší " + sum.pingSlowest : "");
  state.className = "ok";
  var dl = el("dl", null, "kv");
  function kv(k, v) { dl.appendChild(el("dt", k)); dl.appendChild(el("dd", v)); }
  kv("CPU", (h.cpu.usedPercent == null ? "první vzorek" : h.cpu.usedPercent + " %") +
    " · " + h.cpu.cores + " jader · load " + h.cpu.load1 + "/" + h.cpu.load5 + "/" + h.cpu.load15);
  kv("Paměť", h.memory.usedPercent + " % · volná " + fmtBytes(h.memory.availableBytes) +
    " z " + fmtBytes(h.memory.totalBytes) +
    (h.memory.swapTotalBytes ? " · swap " + h.memory.swapUsedPercent + " %" : ""));
  (h.disks || []).forEach(function (disk) {
    kv("Disk " + disk.path, (disk.dfPercent ?? disk.usedPercent) +
      " % (df) · volno " + fmtBytes(disk.availableBytes) +
      " z " + fmtBytes(disk.totalBytes));
  });
  (function () {
    var a = (d.diskAlerts || [])[0];
    if (!a) return;
    function g(label, w) {
      return w ? label + " " + (w.percent >= 0 ? "+" : "") +
        w.percent + " % (" + w.windowMinutes + " min" +
        (w.partial ? ", částečné okno" : "") + ")" : null;
    }
    var parts = [g("1 h", a.growth1h), g("24 h", a.growth24h)]
      .filter(Boolean);
    if (parts.length) kv("Růst disku", parts.join(" · ") +
      " · úroveň " + a.level + " podle df");
  })();
  (function () {
    var r = d.backupRetention;
    if (!r) return;
    var g = r.diskGate || {};
    kv("Zálohy a retence", "jen dry-run/plán, nic se " +
      "automaticky nemaže (mazání brána Sofie) · " +
      "ponechat nejnovější " + r.keepNewest +
      " + denní kotvu ≥ " + r.anchorMinAgeHours +
      " h · disková brána " +
      (g.closed == null ? "neznámá"
        : g.closed ? "ZAVŘENÁ pro nasazení"
        : "otevřená") +
      " (df " + (g.dfPercent == null ? "—" : g.dfPercent) +
      " %, zavírá při " + g.closesAtDfPercent +
      " % nebo volném < " + fmtBytes(g.minFreeBytes) +
      ") · záloha compose + DB gzip (VACUUM INTO), " +
      "validace před zálohou");
  })();
  kv("Kontejnery", d.containers.available
    ? d.containers.running + " běží z " + d.containers.total
    : "nedostupné: " + d.containers.note);
  kv("Vlastní kontejner", "paměť " + fmtBytes(h.containerSelf.memoryUsedBytes) +
    (h.containerSelf.memoryLimitBytes
      ? " z " + fmtBytes(h.containerSelf.memoryLimitBytes) : " (bez limitu)") +
    " · proces RSS " + fmtBytes(h.process.rssBytes));
  kv("Databáze", (d.database.ok ? "odpovídá" : "neodpovídá") +
    " · ping " + d.database.pingMs + " ms · " + fmtBytes(d.database.sizeBytes) +
    " · tabulek " + d.database.tables);
  kv("Pošta", d.mail.service
    ? d.mail.service.state + " · ping " + d.mail.service.avgMs + " ms (" +
      d.mail.service.route + ") · schránek agentů " + d.mail.mailboxesProvisioned
    : "—");
  kv("Joby a fronta", "Motor " + JSON.stringify(d.jobs.motorJobs || {}) +
    " · fronta " + JSON.stringify(d.jobs.queueByStatus || {}) +
    " · brány čekají " + (d.jobs.gatesWaiting == null ? "—" : d.jobs.gatesWaiting));
  kv("Nálezy", "chyb v auditu za 24 h: " + d.findings.auditErrors24h);
  box.appendChild(dl);
  box.appendChild(el("h4", "Ping služeb vnitřní cestou"));
  var list = el("ul", null, "history");
  (d.ping.items || []).forEach(function (i) {
    var li = el("li");
    li.appendChild(el("b", i.name + ": "));
    li.appendChild(document.createTextNode(i.state +
      (i.version ? " · verze " + i.version : "") +
      " · průměr " + (i.avgMs == null ? "—" : i.avgMs + " ms") +
      " · min " + (i.minMs == null ? "—" : i.minMs) +
      " · max " + (i.maxMs == null ? "—" : i.maxMs) +
      " · ztráta " + i.lossPercent + " % · cesta " + (i.route || "—")));
    list.appendChild(li);
  });
  box.appendChild(list);
  if ((d.measurements || []).length) {
    box.appendChild(el("h4", "Měření před/po"));
    var ml = el("ul", null, "history");
    d.measurements.forEach(function (m) {
      var li = el("li");
      li.appendChild(el("span", fmtDate(m.checkedAt) + " · " + m.label + " · ", "when"));
      li.appendChild(document.createTextNode("ping " +
        (m.summary.pingAvgMs == null ? "—" : m.summary.pingAvgMs + " ms") +
        ", CPU " + m.summary.cpuUsedPercent + " %, paměť " +
        m.summary.memoryUsedPercent + " %, disk " + m.summary.diskUsedPercent + " %"));
      ml.appendChild(li);
    });
    box.appendChild(ml);
  }
  if ((d.history || []).length) {
    box.appendChild(el("p", "Historie: " + d.history.length +
      " posledních měření, nejnovější " + fmtDate(d.history[0].checkedAt) + ".", "muted"));
  }
}
function loadVps(label) {
  var state = document.getElementById("vpsState");
  var qs = "samples=3&history=20" + (label ? "&label=" + label : "");
  return api("v1/admin/vps?" + qs).then(function (data) {
    vpsData = data; renderVps();
  }).catch(function (e) {
    if (state) { state.textContent = "Stav VPS se nepodařilo načíst: " + e.message; state.className = "err"; }
  });
}
document.getElementById("vpsRefresh").addEventListener("click", function () { loadVps(); });
document.getElementById("vpsBefore").addEventListener("click", function () { loadVps("pred"); });
document.getElementById("vpsAfter").addEventListener("click", function () { loadVps("po"); });
loadVps();

// ---- Brána projektů, etapa 2 (1.20.36): provozní centrum ----
// Data z GET v1/admin/gateway (RBAC účtu, jen čtení):
// projekty + capability souhrn, stav služeb a pravdivý
// seznam co brána umí/neumí. Nic se tu nenastavuje.
var gatewayData = null;
var gatewayLoadedAt = 0;
var GATEWAY_STATE = { available: "dostupné", planned: "připravujeme",
  unavailable: "nedostupné", forbidden: "zakázané" };
function gatewayCountsText(counts) {
  var parts = Object.keys(counts || {}).sort().map(function (k) {
    return (GATEWAY_STATE[k] || k) + " " + counts[k];
  });
  return parts.length ? parts.join(" · ") : "—";
}
function renderGateway() {
  var state = document.getElementById("gatewayState");
  var summary = document.getElementById("gatewaySummary");
  var projectsBox = document.getElementById("gatewayProjects");
  var canBox = document.getElementById("gatewayCanCannot");
  if (!projectsBox) return;
  projectsBox.textContent = "";
  canBox.textContent = "";
  if (!gatewayData) {
    summary.hidden = true;
    projectsBox.appendChild(el("p",
      "Brána projektů se zatím nenačetla.", "muted"));
    return;
  }
  var d = gatewayData;
  var g = d.gateway || {};
  state.textContent = "Načteno " + fmtDate(d.serverTime) + ".";
  state.className = "ok";
  var reg = d.registry || {};
  var byStatus = reg.byStatus || {};
  summary.hidden = false;
  summary.textContent = "";
  summary.appendChild(el("span",
    "Projektů v rozsahu oprávnění: " +
    (reg.projectsInScope == null ? "—" : reg.projectsInScope) +
    " (aktivních " + (byStatus.active || 0) +
    ", připravujeme " + (byStatus.prepared || 0) +
    ", archivovaných " + (byStatus.archived || 0) + "). " +
    ((d.health && d.health.summary && d.health.summary.text) || "")));
  (d.projects || []).forEach(function (p) {
    var card = el("div", null, "item-card");
    var cap = p.capabilities || {};
    var ops = cap.operations || {};
    var connected = p.status === "active" &&
      ((ops.available || 0) > 0 || Boolean(p.directory && p.directory.url));
    var connLabel = p.status === "prepared" ? "Připravujeme"
      : p.status === "archived" ? "Archivovaný"
      : connected ? "Připojený" : "Nepřipojený";
    var head = el("div");
    head.appendChild(el("b", p.name + " "));
    head.appendChild(el("span", connLabel,
      "badge" + (connected ? " active" : " pending")));
    card.appendChild(head);
    var detail = el("div");
    detail.hidden = true;
    detail.appendChild(el("div", p.productId +
      (p.publicActive ? " · veřejně aktivní" : " · veřejně neaktivní") +
      (p.directory && p.directory.visibility === "public"
        ? " · karta veřejná" : " · karta skrytá"), "meta"));
    if (p.description) detail.appendChild(el("p", p.description, "muted"));
    detail.appendChild(el("div",
      "Capability operace: " + gatewayCountsText(cap.operations) +
      " · datové třídy: " + gatewayCountsText(cap.dataClasses), "meta"));
    var accepts = cap.accepts || {};
    var acceptLabels = { licences: "licence",
      featureFlags: "přepínače", identity: "Synthesis ID",
      content: "obsah", support: "podpora" };
    detail.appendChild(el("div", "Přijímá: " +
      Object.keys(acceptLabels).map(function (k) {
        return acceptLabels[k] + " " + (accepts[k] ? "ano" : "ne");
      }).join(" · "), "meta"));
    if (p.directory && p.directory.note) {
      detail.appendChild(el("div", p.directory.note, "meta"));
    }
    if (p.directory && p.directory.url) {
      var row = el("div", null, "row");
      var a = el("a", p.directory.url, "btnlink");
      a.href = p.directory.url; a.target = "_blank"; a.rel = "noopener";
      row.appendChild(a);
      detail.appendChild(row);
    }
    var detailBtn = el("button", "Detail připojení");
    detailBtn.type = "button";
    detailBtn.setAttribute("aria-expanded", "false");
    detailBtn.addEventListener("click", function () {
      detail.hidden = !detail.hidden;
      detailBtn.setAttribute("aria-expanded", detail.hidden ? "false" : "true");
    });
    card.appendChild(detailBtn);
    card.appendChild(detail);
    projectsBox.appendChild(card);
  });
  if (!(d.projects || []).length) {
    projectsBox.appendChild(el("p",
      "Žádný projekt v rozsahu vašeho oprávnění.", "muted"));
  }
  var healthLine = document.getElementById("gatewayHealthLine");
  if (healthLine) {
    healthLine.textContent = "Zdraví služeb: " +
      ((d.health && d.health.summary && d.health.summary.text) ||
        "neověřeno") + " Podrobnosti nahoře ve Stavu.";
  }
  function listInto(title, items) {
    canBox.appendChild(el("h4", title));
    var ul = el("ul");
    (items || []).forEach(function (item) {
      ul.appendChild(el("li", item));
    });
    canBox.appendChild(ul);
  }
  listInto("Brána umí", g.can);
  listInto("Brána neumí", g.cannot);
  if (g.note) canBox.appendChild(el("p", g.note, "muted"));
}
function loadGateway(force) {
  if (!force && gatewayData && Date.now() - gatewayLoadedAt < 60000) {
    renderGateway();
    return Promise.resolve();
  }
  var state = document.getElementById("gatewayState");
  if (state && !gatewayData) state.textContent = "Načítám bránu projektů…";
  var btn = document.getElementById("gatewayRefresh");
  if (btn) btn.disabled = true;
  return api("v1/admin/gateway").then(function (data) {
    gatewayData = data;
    gatewayLoadedAt = Date.now();
    renderGateway();
  }).catch(function (e) {
    if (state) {
      state.textContent = "Bránu projektů se nepodařilo načíst: " +
        e.message + ".";
      state.className = "err";
    }
    if (!gatewayData) renderGateway();
  }).then(function () {
    if (btn) btn.disabled = false;
    markReady("gatewayBox");
  });
}
document.getElementById("gatewayRefresh")
  .addEventListener("click", function () { loadGateway(true); });
markReady("gatewayBox");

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
  // Deduplikace v zobrazení (CTRL-UI-0735): CZ+SK varianty
  // téhož názvu jedna karta s odznaky jazyků, data se
  // nemažou. Počítadlo uvádí unikátní názvy i záznamy.
  var groupedPages = [];
  var pageGroupByName = {};
  pages.forEach(function (p) {
    var key = String(p.page || "").toLowerCase();
    if (!pageGroupByName[key]) {
      pageGroupByName[key] = { page: p.page, variants: [] };
      groupedPages.push(pageGroupByName[key]);
    }
    pageGroupByName[key].variants.push(p);
  });
  count.textContent = "Zobrazeno " + groupedPages.length +
    " unikátních názvů stránek (" + pages.length +
    " záznamů CZ/SK) z " + (webOverview.pages || []).length +
    " záznamů. Každá stránka i prvek se upravuje v editoru " +
    "webu přes koncept a schválení.";
  if (!pages.length) {
    list.appendChild(el("p", "Filtru neodpovídá žádná stránka webu.", "muted"));
    return;
  }
  groupedPages.forEach(function (group) {
    var p = group.variants[0];
    var card = el("div", null, "item-card webpage");
    var head = el("div");
    head.appendChild(el("b", p.page + " "));
    group.variants.forEach(function (v) {
      head.appendChild(el("span", v.lang.toUpperCase() + " ", "badge"));
    });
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
    group.variants.forEach(function (variant) {
    var row = el("div", null, "row");
    row.appendChild(el("span",
      variant.lang.toUpperCase() + ": ", "badge"));
    [["Upravit prvky", webEditorLink(variant.lang, variant.page, "visual")],
     ["Puck editor", webEditorLink(variant.lang, variant.page, "puck")],
     ["Živá stránka", webPageUrl(variant.lang, variant.page)]].forEach(function (pair) {
      var a = el("a", pair[0], "btnlink");
      a.href = pair[1];
      if (pair[0] === "Živá stránka") { a.target = "_blank"; a.rel = "noopener"; }
      a.setAttribute("aria-label", pair[0] + ": " + variant.page + " (" + variant.lang + ")");
      row.appendChild(a);
    });
    var seoBtn = el("button", "SEO stránky"); seoBtn.type = "button";
    seoBtn.setAttribute("aria-label",
      "SEO prvky stránky " + variant.page + " (" + variant.lang + ")");
    seoBtn.addEventListener("click", function () {
      loadWebSeo(variant.lang, variant.page, true);
    });
    row.appendChild(seoBtn);
    card.appendChild(row);
    });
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
      sc.appendChild(el("div", (r.scenarioId || r.id || r.name || "scénář") + ": zahájeno " + (r.started ?? r.value ?? "—") + ", dokončeno " + r.completed, "item-card"));
    });
    var so = document.getElementById("statsSources");
    so.textContent = "";
    if (!(data.bySource || []).length) so.appendChild(el("p", "Zatím žádná data zdrojů.", "muted"));
    (data.bySource || []).forEach(function (r) {
      so.appendChild(el("div", (r.source || r.name || "zdroj") + ": " + (r.visits ?? r.value ?? "—") + " návštěv", "item-card"));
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
  if (typeof loadRecurringChecks === "function") loadRecurringChecks();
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
        "jde jen v Licence a klíče › Přepínače funkcí projektu po potvrzení s dopady.", "warn"));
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
      "Projekt " + p.name +
      (p.status === "archived" ? " — archivovaný projekt" : "") +
      " · výchozí stav " + (f.defaultEnabled ? "zapnuto" : "vypnuto") +
      " · verze " + f.version +
      (f.updatedAt ? " · poslední změna " + fmtDate(f.updatedAt) : "") +
      (f.updatedBy ? " (" + f.updatedBy + ")" : "") +
      " · rozsah jen tento projekt", "muted"));
    var ackSrc = f.attentionAcknowledged || f.attentionApproved;
    if (ackSrc) {
      card.appendChild(el("div",
        (f.attentionAcknowledged
          ? "Potvrzeno „vím o tom“ " : "Zapnuto neomezeným adminem ") +
        fmtDate(ackSrc.at) + " (" + ackSrc.by + ")" +
        (ackSrc.scope
          ? " · rozsah: " + ackSrc.scope.productId + "/" +
            ackSrc.scope.featureKey + " stav " +
            (ackSrc.scope.enabled ? "zapnuto" : "vypnuto") +
            " verze " + ackSrc.scope.featureVersion +
            " · rozsah potvrzujícího " +
            (ackSrc.scope.actorScope || "all")
          : ""), "muted"));
    }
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
var recurringChecksLoadedAt = 0;
function loadRecurringChecks() {
  var box = document.getElementById("recurringChecks");
  if (!box || Date.now() - recurringChecksLoadedAt < 30000) return;
  recurringChecksLoadedAt = Date.now();
  api("v1/admin/recurring-checks").then(function (data) {
    var rc = data.recurringChecks || {};
    box.textContent = "";
    (rc.checks || []).forEach(function (c) {
      var card = el("div", null, "item-card");
      var head = el("div");
      head.appendChild(el("b", c.label + " "));
      head.appendChild(el("span", c.state,
        "pill" + (c.escalationNeeded ? " revoked" : "")));
      card.appendChild(head);
      card.appendChild(el("div",
        "Interval " + c.intervalMinutes + " min · práh ticha " +
        c.silenceMinutes + " min" +
        (c.silenceElapsedMinutes != null
          ? " · ticho " + c.silenceElapsedMinutes + " min" : "") +
        (c.dueAt ? " · termín " + fmtDate(c.dueAt) : "") +
        (c.inWindow === false ? " · mimo okno" : "") +
        " · běhů " + c.runs +
        (c.lastRun
          ? " · poslední běh " + fmtDate(c.lastRun.finishedAt) +
            " (" + c.lastRun.actor + ", " + c.lastRun.status + "): " +
            c.lastRun.summary
          : " · zatím žádný zaznamenaný běh") +
        (c.escalationNeeded
          ? " · ESKALACE Sofii/Kláře" : ""), "muted"));
      box.appendChild(card);
    });
    if (!(rc.checks || []).length) {
      box.appendChild(el("p", "Žádné pravidelné kontroly.", "muted"));
    }
  }).catch(function (e) {
    box.textContent = "";
    box.appendChild(el("p",
      "Pravidelné kontroly se nenačetly: " + e.message, "warn"));
  });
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
    // Duplicitní agent_admin_write ke každé akci sloučit do
    // jednoho záznamu v zobrazení (data se nemažou): seskupit
    // podle času, aktéra a cíle, počet ukázat.
    var grouped = [];
    var seenWrite = {};
    data.audit.forEach(function (a) {
      if (a.action === "agent_admin_write") {
        var d0 = a.detail || {};
        var key = [a.createdAt, d0.actor || "", d0.target || "",
          a.productId || ""].join("|");
        if (seenWrite[key]) { seenWrite[key].count++; return; }
        var entry = { a: a, count: 1 };
        seenWrite[key] = entry;
        grouped.push(entry);
        return;
      }
      grouped.push({ a: a, count: 1 });
    });
    grouped.forEach(function (entry) {
      var a = entry.a;
      var d = a.detail || {};
      var li = el("li", fmtDate(a.createdAt) + " · " +
        auditActionLabel(a.action) +
        (entry.count > 1 ? " (×" + entry.count + " sloučeno)" : "") +
        (a.productId ? " · " + projectName(a.productId) : "") +
        (a.featureKey ? " · " + a.featureKey : "") +
        (d.actor ? " · " + d.actor : "") +
        (d.target ? " · " + d.target : ""));
      li.title = "Technický kód akce: " + a.action;
      list.appendChild(li);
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
      list.appendChild(el("li", fmtDate(a.createdAt) + " · " + a.actor + " · " + auditActionLabel(a.action) +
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
  var copy = el("button", "Kopírovat klíč", "primary");
  copy.type = "button";
  copy.addEventListener("click", function () {
    input.select();
    if (navigator.clipboard) navigator.clipboard.writeText(value);
    copy.textContent = "Zkopírováno";
  });
  box.appendChild(copy);
  box.appendChild(el("p", "Ulož klíč hned do serverového prostředí projektu. Znovu se neukáže; v Controlu je jen otisk a prefix.", "warn"));
  input.focus(); input.select();
}
function loadSynthesisLicences() {
  var state = document.getElementById("synthesisLicencesState");
  var list = document.getElementById("synthesisLicencesList");
  if (!state || !list) return;
  api("v1/admin/licences").then(function (data) {
    document.getElementById("synthesisLicencesBox").dataset.ready = "1";
    showCategory(currentCategory, true);
    list.textContent = "";
    state.textContent = "Licencí napříč Synthesis: " + data.licences.length;
    data.licences.forEach(function (l) {
      var card = el("div", null, "item-card");
      card.appendChild(el("b", l.edition + " · " + mbState(l.status) + " · " +
        (l.projects.indexOf("ALL") >= 0 ? "všechny projekty" : l.projects.join(", "))));
      card.appendChild(el("div", "Účet: " + (l.accountRef || "—") +
        " · vydána " + fmtDate(l.issuedAt) +
        (l.expiresAt ? " · platí do " + fmtDate(l.expiresAt) : " · bez expirace"), "muted"));
      if (l.status === "active" && data.canManage) {
        var row = el("div", null, "row");
        var btn = el("button", "Zneplatnit licenci", "danger"); btn.type = "button";
        btn.addEventListener("click", function () {
          if (!window.confirm("Zneplatnit licenci " + l.id + " napříč projekty?")) return;
          api("v1/admin/licences/" + encodeURIComponent(l.id) + "/revoke",
            { method: "POST", body: JSON.stringify({ confirm: true }) })
            .then(loadSynthesisLicences)
            .catch(function (e) { state.textContent = "Chyba: " + ((e.data && e.data.message) || e.message); });
        });
        row.appendChild(btn); card.appendChild(row);
      }
      list.appendChild(card);
    });
  }).catch(function (e) {
    state.textContent = "Licence se nepodařilo načíst: " + ((e.data && e.data.message) || e.message);
    state.className = "err";
  });
}
document.getElementById("synthesisLicenceForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var state = document.getElementById("synthesisLicencesState");
  var projects = document.getElementById("licProjects").value === "ALL"
    ? ["ALL"] : [currentProject];
  api("v1/admin/licences", { method: "POST", body: JSON.stringify({
    accountRef: document.getElementById("licAccountRef").value.trim(),
    edition: document.getElementById("licEdition").value,
    projects: projects,
    expiresDays: document.getElementById("licExpiry").value
      ? Number(document.getElementById("licExpiry").value) : null
  })}).then(loadSynthesisLicences)
    .catch(function (e) { state.textContent = "Licenci se nepodařilo vydat: " + ((e.data && e.data.message) || e.message); state.className = "err"; });
});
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
          (k.statusLabel || k.status) +
          (k.expiringSoon ? " · brzy vyprší" : "") +
          (k.unused ? " · nepoužívaný" : "")));
        card.appendChild(el("div",
          (k.description ? k.description + " · " : "") +
          "Projekty: " + (k.projectIds || [k.productId]).join(", ") +
          " · Rozsahy práv: " + k.scopes.join(", ") +
          " · použití: " + (k.usageCount || 0) + "×" +
          (k.rateLimitPerMinute ? " · limit " + k.rateLimitPerMinute + "/min" : "") +
          ((k.ipAllowlist || []).length ? " · IP: " + k.ipAllowlist.join(", ") : "") +
          " · vytvořil " + (k.createdBy || "—") +
          " · schopnosti: " + (k.capabilities.join(", ") || "zatím nehlášené") +
          " · vytvořen " + fmtDate(k.createdAt) +
          " · poslední použití " + fmtDate(k.lastUsedAt) +
          (k.expiresAt ? " · platí do " + fmtDate(k.expiresAt)
            : " · bez expirace"), "muted"));
        if (k.status === "active") {
          var row = el("div", null, "row");
          var rotate = el("button", "Rotovat klíč"); rotate.type = "button";
          rotate.addEventListener("click", function () {
            if (!window.confirm("Rotovat API klíč " + k.prefix +
              "…? Vznikne nový klíč, starý zůstane platný ještě 7 dní (přechodná platnost) a pak vyprší.")) return;
            api("v1/admin/projects/" + encodeURIComponent(currentProject) +
              "/api-keys/" + k.id + "/rotate",
              { method: "POST", body: JSON.stringify({ confirm: true, graceDays: 7 }) })
              .then(function (res) {
                showApiKeyOnce(res.apiKeyValue, res.warning); loadApiKeys();
              })
              .catch(function (e) { state.textContent = "Chyba: " +
                ((e.data && e.data.message) || e.message); state.className = "err"; });
          });
          var revoke = el("button", "Odvolat klíč", "danger"); revoke.type = "button";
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
      description: document.getElementById("apiKeyDescription").value.trim(),
      projectIds: Array.prototype.map.call(
        document.querySelectorAll("#apiKeyProjectChips input:checked"),
        function (x) { return x.value; }),
      ipAllowlist: document.getElementById("apiKeyIp").value
        .split(",").map(function (x) { return x.trim(); })
        .filter(Boolean),
      rateLimitPerMinute: document.getElementById("apiKeyRate").value
        ? Number(document.getElementById("apiKeyRate").value) : null,
      environment: document.getElementById("apiKeyEnv").value,
      expiresAt: document.getElementById("apiKeyExpiry").value === "custom"
        && document.getElementById("apiKeyExpiryDate").value
        ? new Date(document.getElementById("apiKeyExpiryDate").value)
            .toISOString() : null,
      expiresDays: document.getElementById("apiKeyExpiry").value
        && document.getElementById("apiKeyExpiry").value !== "custom"
        ? Number(document.getElementById("apiKeyExpiry").value) : null,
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

// ---- Agentní tokeny konektoru (1.20.13; UI předělání
// 1.20.20, Jiří 17. 12. 2026 22:33 + automatický název
// agenta 22:37): přehled, picker dobrovolníků místo
// ručního ID (e-mail se doplní sám, jen ke čtení), preset
// práv podle role, seznam seskupený podle osoby a
// klienta, detail osoby, štítek klienta. Oprávnění dál
// vynucuje server: picker/detail/zprávu smí jen neomezený
// admin session, ALL i admin:write jen AI agent,
// dobrovolník jen Sam a průnik s RBAC, OAuth v této
// verzi není (větev 1.20.18).
var AGENT_SCOPES_UI = ["control:read", "licences:read", "support:read",
  "content:read", "audit:read", "help:read",
  "messages:read", "messages:write", "mail:read", "mail:send", "admin:write",
  "projects:write", "features:write", "content:write",
  "licences:write", "support:write", "operations:write"];
var AGENT_SCOPE_LABELS_UI = {
  "control:read": "čtení stavu Controlu a projektů",
  "licences:read": "čtení licencí (jen Sofie)",
  "support:read": "čtení podpory a ticketů",
  "content:read": "čtení obsahu",
  "audit:read": "čtení auditu",
  "help:read": "čtení nápovědy",
  "messages:read": "čtení schránky zpráv",
  "messages:write": "psaní do schránky zpráv",
  "admin:write": "plná administrace — všechny oblasti (jen Sofie, citlivé)",
  "projects:write": "zápis projektů (jen Sofie)",
  "features:write": "zápis přepínačů (jen Sofie, citlivé se schválením)",
  "content:write": "zápis obsahu a menu (jen Sofie)",
  "licences:write": "zápis licencí a klíčů (jen Sofie)",
  "support:write": "zápis podpory (jen Sofie)",
  "operations:write": "zápis provozu a ostatní administrace (jen Sofie)"
};
var VOLUNTEER_FORBIDDEN_SCOPES_UI = ["licences:read", "admin:write", "projects:write", "features:write", "content:write", "licences:write", "support:write", "operations:write"];
var AGENT_ROLES_UI = [
  { id: "dobrovolnik-cteni", label: "Dobrovolník – čtení",
    subjectTypes: ["volunteer"],
    description: "Čtení stavu, obsahu, nápovědy a schránky; zprávy týmu a dobrovolníkům v základu.",
    scopes: ["control:read", "content:read", "help:read", "messages:read", "messages:write"] },
  { id: "dobrovolnik-podpora", label: "Dobrovolník – podpora",
    subjectTypes: ["volunteer"],
    description: "Čtení podpory a ticketů, stavu a nápovědy, schránka zpráv; bez licencí a admin zápisu.",
    scopes: ["control:read", "support:read", "help:read", "messages:read", "messages:write"] },
  { id: "clen-obsah", label: "Člen týmu – obsah",
    subjectTypes: ["agent"],
    description: "Čtení a zápis obsahu a menu vybraných projektů, čtení podpory a schránka.",
    scopes: ["control:read", "content:read", "support:read", "help:read", "messages:read", "messages:write", "content:write"] },
  { id: "clen-provoz", label: "Člen týmu – provoz",
    subjectTypes: ["agent"],
    description: "Čtení stavu a auditu, zápis provozu a podpory vybraných projektů.",
    scopes: ["control:read", "support:read", "audit:read", "help:read", "messages:read", "messages:write", "support:write", "operations:write"] },
  { id: "spravce-projektu", label: "Správce projektu",
    subjectTypes: ["agent"],
    description: "Správa vybraných projektů včetně přepínačů a licencí; citlivé přepínače jen se schvalovacím záznamem.",
    scopes: ["control:read", "licences:read", "support:read", "content:read", "audit:read", "help:read", "messages:read", "messages:write", "projects:write", "features:write", "content:write", "licences:write", "support:write"] },
  { id: "druha-kolegyne", label: "Druhá kolegyně",
    subjectTypes: ["agent"], allProjects: true,
    description: "Čtení všeho včetně auditu a licencí, zápis jen obsahu, podpory a zpráv; nikdy přepínače, licence, projekty ani admin zápis.",
    scopes: ["control:read", "licences:read", "support:read", "content:read", "audit:read", "help:read", "messages:read", "messages:write", "content:write", "support:write", "mail:read", "mail:send"] },
  { id: "zastupkyne-sofie", label: "Zástupkyně Sofie",
    subjectTypes: ["agent"], allProjects: true,
    description: "Zástupkyně hlavní AI: přiřazuje práci kolegům, uzavírá ověřené a duplicitní úkoly, schvaluje retesty a pouští bránou připravený a otestovaný kód; tajemství, peníze, mazání, role, licence a citlivé přepínače dál jen hlavní AI.",
    scopes: AGENT_SCOPES_UI.slice() },
  { id: "externi-ai-auditor", label: "Externí AI – auditor (Karel)",
    subjectTypes: ["agent"], allProjects: true,
    description: "Jiřího GPT jako AI kolega dle RBAC: plné schopnosti AI kolegů, brány tajemství, peněz, mazání a rolí dál Sofie/Jiří.",
    scopes: AGENT_SCOPES_UI.slice() },
  { id: "externi-ai-pomocnik", label: "Externí AI – pomocník (Bára)",
    subjectTypes: ["agent"], allProjects: true,
    description: "Gemini jako AI kolegyně dle RBAC: plné schopnosti AI kolegů, brány tajemství, peněz, mazání a rolí dál Sofie/Jiří.",
    scopes: AGENT_SCOPES_UI.slice() },
  { id: "externi-ai-wiki", label: "Externí AI – jen Wiki (ChatGPT)",
    subjectTypes: ["agent"], allProjects: true,
    description: "Jen Wiki přes MCP: čtení, nový článek a komentář; bez mazání, přepisu a přístupu mimo Wiki.",
    scopes: ["wiki:read", "wiki:write"] },
  { id: "hostitel-nasazovac", label: "Hostitelský nasazovač a most",
    subjectTypes: ["agent"], allProjects: false,
    presetProjectIds: ["SYNTHESIS_CONTROL"],
    description: "Jen hostitelský agent na VPS: snapshot a akce cockpit mostu, claim nasazení a Publisheru, artefakt z úložiště a vlastní pošta; žádný plný admin.",
    scopes: ["operations:write", "storage:read", "mail:read", "mail:send"] },
  { id: "hlavni-ai", label: "Hlavní AI (plný přístup)",
    subjectTypes: ["agent"], allProjects: true,
    description: "Plný přístup ke všem projektům včetně budoucích; citlivé přepínače jen se schvalovacím záznamem.",
    scopes: AGENT_SCOPES_UI.slice() }
];
function agentRoleUi(id) {
  return AGENT_ROLES_UI.filter(function (r) { return r.id === id; })[0] || null;
}
function renderAgentRoleOptions() {
  var select = document.getElementById("agentTokenRole");
  if (!select) return;
  var subject = agentTokenSubjectIsVolunteer() ? "volunteer" : "agent";
  var previous = select.value;
  select.textContent = "";
  AGENT_ROLES_UI.filter(function (r) {
    return subject === "agent" ||
      r.subjectTypes.indexOf(subject) >= 0;
  }).forEach(function (r) {
    var opt = document.createElement("option");
    opt.value = r.id; opt.textContent = r.label;
    select.appendChild(opt);
  });
  if (agentRoleUi(previous) && (subject === "agent" ||
      agentRoleUi(previous).subjectTypes.indexOf(subject) >= 0)) {
    select.value = previous;
  }
  applyAgentRole();
}
function applyAgentRole() {
  var select = document.getElementById("agentTokenRole");
  var hint = document.getElementById("agentTokenRoleHint");
  if (!select) return;
  var role = agentRoleUi(select.value);
  if (!role) { if (hint) hint.textContent = ""; return; }
  Array.prototype.forEach.call(document.querySelectorAll(
    "#agentTokenScopeChips input"), function (input) {
      input.checked = role.scopes.indexOf(input.value) >= 0 &&
        !input.disabled;
    });
  var all = document.getElementById("agentTokenAllProjects");
  if (all && !agentTokenSubjectIsVolunteer()) {
    all.checked = Boolean(role.allProjects);
  }
  if (hint) {
    hint.textContent = role.description + " Odvozená práva: " +
      role.scopes.map(function (s) {
        return AGENT_SCOPE_LABELS_UI[s] || s;
      }).join("; ") + ".";
  }
  updateAgentTokenSubjectUi();
}
var editingAgentTokenId = null;
function startEditAgentToken(t) {
  showAgentStep("create");
  editingAgentTokenId = t.id;
  var subject = document.getElementById("agentTokenSubject");
  subject.value = t.subjectType === "volunteer" ? "volunteer" : "agent";
  subject.disabled = true;
  var nameInput = document.getElementById("agentTokenName");
  nameInput.value = t.name; nameInput.dataset.manual = "1";
  nameInput.disabled = false; nameInput.readOnly = false;
  var personInput = document.getElementById("agentTokenPersonName");
  if (personInput) personInput.value = t.personName || "";
  updateAgentTokenSubjectUi();
  renderAgentRoleOptions();
  var roleSelect = document.getElementById("agentTokenRole");
  if (t.role && agentRoleUi(t.role)) roleSelect.value = t.role;
  applyAgentRole();
  // Přesné uložené scopes a projekty tokenu (i ruční doladění).
  Array.prototype.forEach.call(document.querySelectorAll(
    "#agentTokenScopeChips input"), function (input) {
      input.checked = t.scopes.indexOf(input.value) >= 0 &&
        !input.disabled;
    });
  var all = document.getElementById("agentTokenAllProjects");
  if (all) all.checked = t.projectScope === "all" &&
    t.subjectType !== "volunteer";
  Array.prototype.forEach.call(document.querySelectorAll(
    "#agentTokenProjectChecks input"), function (input) {
      if (t.subjectType !== "volunteer") {
        input.checked = t.projectIds.indexOf(input.value) >= 0;
      }
    });
  updateAgentTokenSubjectUi();
  var state = document.getElementById("agentTokenEditState");
  state.hidden = false;
  state.textContent = "Upravujete existující token „" + t.name +
    "“ (ID " + t.id + "). Hodnota tokenu se nemění; změní se jen role, práva a projekty.";
  document.getElementById("agentTokenCreateBtn").textContent =
    "Uložit úpravu tokenu";
  document.getElementById("agentTokenEditCancel").hidden = false;
  document.getElementById("agentTokenForm")
    .scrollIntoView({ block: "start" });
}
function cancelEditAgentToken() {
  editingAgentTokenId = null;
  document.getElementById("agentTokenSubject").disabled = false;
  var nameInput = document.getElementById("agentTokenName");
  nameInput.disabled = false; nameInput.readOnly = true;
  nameInput.value = ""; delete nameInput.dataset.manual;
  var personInput = document.getElementById("agentTokenPersonName");
  if (personInput) personInput.value = "";
  document.getElementById("agentTokenEditState").hidden = true;
  document.getElementById("agentTokenCreateBtn").textContent =
    "Vytvořit agentní token";
  document.getElementById("agentTokenEditCancel").hidden = true;
  updateAgentTokenSubjectUi();
  renderAgentRoleOptions();
}
var ONBOARDING_SCOPES_UI = ["control:read", "support:read",
  "content:read", "audit:read", "help:read",
  "messages:read", "messages:write"];
var agentTokensCache = [];
var agentApprovalsCache = [];
var agentDuplicateNamesCache = [];
var volunteerPickers = {};

function agentStatusLabel(status) {
  return status === "revoked" ? "zneplatněný"
    : status === "expired" ? "vypršelý" : "aktivní";
}
function approvalStatusLabel(status) {
  return status === "revoked" ? "zneplatněné"
    : status === "expired" ? "prošlé" : "aktivní";
}
function slugifyAgentPartUi(value) {
  return String(value || "").normalize("NFD")
    .replace(/[\\u0300-\\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}
function activeAgentNamesUi() {
  var names = {};
  agentTokensCache.forEach(function (t) {
    if (t.status === "active" && t.name) names[t.name] = true;
  });
  agentApprovalsCache.forEach(function (a) {
    if (a.status === "active" && a.agentName) names[a.agentName] = true;
  });
  return names;
}
// Automatický název agenta: osoba + klient, slug bez
// diakritiky, kolize s aktivními názvy řeší -2, -3…
// Server tvar i unikátnost vynutí znovu.
function generateAgentNameUi(person, clientLabel) {
  var emailLocal = person && person.email
    ? String(person.email).split("@")[0] : "";
  var base = slugifyAgentPartUi(person && person.name) ||
    slugifyAgentPartUi(emailLocal) || "dobrovolnik";
  var client = slugifyAgentPartUi(clientLabel) || "muse";
  if (base !== client && base.slice(-client.length - 1) !== "-" + client) {
    base = base + "-" + client;
  }
  var reserved = ["sofie", "admin", "administrator", "system",
    "synthesis", "control", "root", "support"];
  if (reserved.indexOf(base.split("-")[0]) >= 0) {
    base = "dobrovolnik-" + base;
  }
  base = base.slice(0, 56).replace(/-+$/, "");
  var taken = activeAgentNamesUi();
  if (!taken[base]) return base;
  for (var n = 2; n < 1000; n++) {
    var candidate = base.slice(0, 52) + "-" + n;
    if (!taken[candidate]) return candidate;
  }
  return base;
}
function updateAgentNamePreview(inputId, previewId, generated) {
  var input = document.getElementById(inputId);
  var preview = document.getElementById(previewId);
  if (!input || !preview) return;
  if (!input.dataset.manual) input.value = generated || "";
  var value = input.value.trim();
  var taken = activeAgentNamesUi();
  preview.textContent = !value
    ? "Název se vygeneruje z dobrovolníka a klienta."
    : taken[value]
      ? "Pozor: aktivní token nebo schválení „" + value +
        "“ už existuje; server duplicitní název odmítne (409)."
      : "Název agenta: " + value +
        " (slug bez diakritiky, unikátní mezi aktivními).";
  preview.className = taken[value] ? "warn" : "muted";
}

// ---- Sdílený picker dobrovolníka (onboarding, vytvoření
// tokenu, opt-in). Výběr drží jen JS stav; žádné ruční
// pole ID/e-mailu ve formuláři není, e-mail je po výběru
// jen ke čtení.
function initVolunteerPicker(prefix, options) {
  var search = document.getElementById(prefix + "PickerSearch");
  var results = document.getElementById(prefix + "PickerResults");
  var selectedBox = document.getElementById(prefix + "PickerSelected");
  if (!search || !results || !selectedBox) return null;
  var picker = { selected: null, timer: null, seq: 0,
    requireEligible: Boolean(options && options.requireEligible),
    onSelect: options && options.onSelect };
  volunteerPickers[prefix] = picker;
  function renderSelected() {
    selectedBox.textContent = "";
    if (!picker.selected) return;
    var v = picker.selected;
    var box = el("div", null, "picked");
    box.appendChild(el("b", "Vybraný dobrovolník: " +
      (v.name || v.email || v.subjectId)));
    box.appendChild(el("div",
      "Role " + (v.role || "—") + " · e-smlouva " +
      (v.agreement ? v.agreement.label : "neznámá") +
      " · školení " + (v.training ? v.training.label : "neznámé") +
      " · opt-in schránky " + (v.messageOptIn ? "zapnutý" : "vypnutý"),
      "meta-line"));
    var emailInput = document.createElement("input");
    emailInput.type = "email"; emailInput.readOnly = true;
    emailInput.value = v.email || "";
    emailInput.setAttribute("aria-label",
      "E-mail vybraného dobrovolníka (jen ke čtení)");
    box.appendChild(emailInput);
    var row = el("div", null, "row");
    var clear = el("button", "Zrušit výběr");
    clear.type = "button";
    clear.addEventListener("click", function () {
      picker.selected = null;
      renderSelected();
      Array.prototype.forEach.call(results.children, function (card) {
        card.setAttribute("aria-selected", "false");
      });
      if (picker.onSelect) picker.onSelect(null);
    });
    row.appendChild(clear);
    box.appendChild(row);
    selectedBox.appendChild(box);
  }
  picker.renderSelected = renderSelected;
  function renderResults(data) {
    results.textContent = "";
    if (!data.volunteers.length) {
      results.appendChild(el("p",
        "Žádný dobrovolník neodpovídá hledání.", "muted"));
      return;
    }
    data.volunteers.forEach(function (v) {
      var card = el("button", null, "vol-picker-card");
      card.type = "button";
      card.setAttribute("role", "option");
      card.setAttribute("aria-selected",
        picker.selected && picker.selected.subjectId === v.subjectId
          ? "true" : "false");
      var blocked = picker.requireEligible && !v.eligible;
      card.disabled = blocked;
      card.appendChild(el("b", (v.name || v.email || v.subjectId) +
        (v.name && v.email ? " · " + v.email : "")));
      card.appendChild(el("span",
        "Role " + (v.role || "—") + " · e-smlouva " +
        (v.agreement ? v.agreement.label : "neznámá") +
        " · školení " + (v.training ? v.training.label : "neznámé") +
        " · opt-in " + (v.messageOptIn ? "zapnutý" : "vypnutý"),
        "meta-line"));
      card.appendChild(el("span",
        "Schválení: " + (v.approval
          ? approvalStatusLabel(v.approval.status) + " (" +
            (v.approval.clientLabel || "Muse") + ")"
          : "žádné") +
        " · tokeny aktivní/celkem " + v.tokens.active + "/" +
        v.tokens.total +
        (v.presetScopes && v.presetScopes.length
          ? " · preset práv: " + v.presetScopes.join(", ") : ""),
        "meta-line"));
      if (!v.eligible) {
        card.appendChild(el("span",
          "Nezpůsobilý pro schválení: " +
          (v.ineligibilityReasons || []).join(" "),
          "meta-line ineligible"));
      }
      card.addEventListener("click", function () {
        picker.selected = v;
        Array.prototype.forEach.call(results.children, function (c) {
          c.setAttribute("aria-selected", "false");
        });
        card.setAttribute("aria-selected", "true");
        renderSelected();
        if (picker.onSelect) picker.onSelect(v);
      });
      results.appendChild(card);
    });
    if (data.total > data.volunteers.length) {
      results.appendChild(el("p",
        "Zobrazeno " + data.volunteers.length + " z " + data.total +
        "; hledání zpřesněte jménem nebo e-mailem.", "muted"));
    }
  }
  function load() {
    var seq = ++picker.seq;
    var q = search.value.trim();
    results.textContent = "";
    results.appendChild(el("p", "Hledám dobrovolníky…", "muted"));
    api("v1/admin/agent-volunteers?q=" + encodeURIComponent(q) +
      "&limit=25&offset=0").then(function (data) {
        if (seq !== picker.seq) return;
        renderResults(data);
      }).catch(function (e) {
        if (seq !== picker.seq) return;
        results.textContent = "";
        results.appendChild(el("p",
          "Seznam dobrovolníků se nepodařilo načíst: " +
          ((e.data && e.data.message) || e.message), "err"));
      });
  }
  picker.load = load;
  search.addEventListener("input", function () {
    window.clearTimeout(picker.timer);
    picker.timer = window.setTimeout(load, 250);
  });
  search.addEventListener("focus", function () {
    if (!results.children.length) load();
  });
  return picker;
}
function agentTokenSubjectIsVolunteer() {
  var subject = document.getElementById("agentTokenSubject");
  return Boolean(subject && subject.value === "volunteer");
}
function agentScopeChip(scope, checked) {
  var label = el("label", null, "scopechip" +
    (scope === "admin:write" || scope === "messages:write"
      ? " sensitive" : ""));
  var input = document.createElement("input");
  input.type = "checkbox"; input.value = scope;
  input.checked = Boolean(checked);
  label.appendChild(input);
  var text = el("span", null, "scope-text");
  text.appendChild(el("b", scope));
  text.appendChild(el("span", AGENT_SCOPE_LABELS_UI[scope] || ""));
  label.appendChild(text);
  return label;
}
function updateAgentScopesCount() {
  var count = document.getElementById("agentTokenScopesCount");
  var hint = document.getElementById("agentTokenScopesHint");
  if (!count) return;
  var inputs = Array.prototype.slice.call(document.querySelectorAll(
    "#agentTokenScopeChips input"));
  var enabled = inputs.filter(function (x) { return !x.disabled; });
  var checked = enabled.filter(function (x) { return x.checked; });
  count.textContent = "Vybráno práv: " + checked.length +
    " z " + enabled.length + (agentTokenSubjectIsVolunteer()
      ? " povolených pro dobrovolníka" : "");
  if (hint) {
    var hasAdminWrite = checked.some(function (x) {
      return x.value === "admin:write";
    });
    hint.textContent = hasAdminWrite
      ? "Pozor: admin:write znamená plná administrativní práva Sofie přes konektor. Citlivé přepínače dál jen se schvalovacím záznamem a klíče Synthesis ID nikdy."
      : agentTokenSubjectIsVolunteer()
        ? "U dobrovolníka platí průnik práv a jeho RBAC role; token práva nikdy nerozšiřuje a licences:read ani admin:write dobrovolník nedostane. „Vybrat všechna práva“ vybere jen práva, která smí mít."
        : "Nejmenší přístup: zaškrtněte jen práva podle účelu tokenu. „Vybrat všechna práva“ zahrnuje i citlivé admin:write.";
    hint.className = hasAdminWrite ? "warn" : "muted";
  }
}
function renderAgentScopeChips() {
  var box = document.getElementById("agentTokenScopeChips");
  if (!box) return;
  if (!box.children.length) {
    AGENT_SCOPES_UI.forEach(function (scope) {
      box.appendChild(agentScopeChip(scope,
        scope === "control:read" || scope === "help:read"));
    });
    box.addEventListener("change", updateAgentScopesCount);
  }
  updateAgentTokenSubjectUi();
  renderAgentRoleOptions();
}
function agentProjectStatusLabel(prod) {
  return prod.status === "archived" ? "archivovaný — nelze vybrat"
    : prod.status === "prepared"
      ? "připravený projekt (veřejně neaktivní)" : "aktivní projekt";
}
function updateAgentProjectsHint() {
  var hint = document.getElementById("agentTokenProjectsHint");
  var all = document.getElementById("agentTokenAllProjects");
  if (!hint) return;
  if (all && all.checked) {
    hint.textContent = "Vybráno: všechny projekty včetně budoucích. Jednotlivé projekty jsou proto vypnuté.";
    hint.className = "warn";
    return;
  }
  var checked = Array.prototype.slice.call(document.querySelectorAll(
    "#agentTokenProjectChecks input:checked"));
  hint.textContent = checked.length
    ? "Vybraných projektů: " + checked.length + "."
    : "Není vybraný žádný projekt — token bez projektu vytvořit nejde.";
  hint.className = checked.length ? "muted" : "err";
}
function renderAgentProjectChecks() {
  var box = document.getElementById("agentTokenProjectChecks");
  if (!box) return;
  var previous = {};
  var hadPrevious = false;
  Array.prototype.forEach.call(
    box.querySelectorAll("input"), function (input) {
      hadPrevious = true;
      if (input.checked) previous[input.value] = true;
    });
  box.textContent = "";
  if (!products.length) {
    box.appendChild(el("p",
      "Projekty se zatím nenačetly. Obnovte stránku; bez seznamu projektů token nevytvářejte.",
      "warn"));
    updateAgentProjectsHint();
    return;
  }
  var sorted = products.slice().sort(function (a, b) {
    if (a.productId === SAM_PROJECT) return -1;
    if (b.productId === SAM_PROJECT) return 1;
    return String(a.name).localeCompare(String(b.name), "cs");
  });
  sorted.forEach(function (prod) {
    var label = el("label", null, "projectcheck");
    var input = document.createElement("input");
    input.type = "checkbox"; input.value = prod.productId;
    input.checked = hadPrevious
      ? Boolean(previous[prod.productId])
      : prod.productId === SAM_PROJECT;
    label.appendChild(input);
    var text = el("span");
    text.appendChild(el("span", prod.name, "pname"));
    text.appendChild(document.createElement("br"));
    text.appendChild(el("span", prod.productId, "pid"));
    text.appendChild(document.createElement("br"));
    text.appendChild(el("span",
      agentProjectStatusLabel(prod), "pstatus"));
    label.appendChild(text);
    box.appendChild(label);
  });
  updateAgentTokenSubjectUi();
}
function refreshCreateAgentName() {
  if (editingAgentTokenId) return;
  var client = document.getElementById("agentTokenClientLabel").value;
  var role = document.getElementById("agentTokenRole").value;
  var selected = selectedAgentProjects();
  var generated = role === "hlavni-ai" ? "sofie"
    : [role, selected.allProjects ? "vsechny-projekty"
        : slugifyAgentPartUi(selected.projectIds[0] || ""),
       slugifyAgentPartUi(client) || "muse"]
      .filter(Boolean).join("-");
  var input = document.getElementById("agentTokenName");
  if (input) input.value = generated;
  var preview = document.getElementById("agentTokenNamePreview");
  if (preview) preview.textContent =
    "Jméno konektoru se vygeneruje automaticky: " + generated +
    " (kolizi server vyřeší příponou). Změnit ho jde pokynem v chatu.";
}
function updateAgentTokenSubjectUi() {
  var volunteer = agentTokenSubjectIsVolunteer();
  var pickerBox = document.getElementById("agentTokenPicker");
  if (pickerBox) pickerBox.hidden = !volunteer;
  var all = document.getElementById("agentTokenAllProjects");
  if (all) {
    if (volunteer) all.checked = false;
    all.disabled = volunteer;
  }
  Array.prototype.forEach.call(document.querySelectorAll(
    "#agentTokenProjectChecks input"), function (input) {
      var prod = products.filter(function (p) {
        return p.productId === input.value;
      })[0];
      var archived = Boolean(prod && prod.status === "archived");
      if (volunteer) {
        input.checked = input.value === SAM_PROJECT;
        input.disabled = true;
      } else {
        input.disabled = archived || Boolean(all && all.checked);
        if (archived) input.checked = false;
      }
    });
  Array.prototype.forEach.call(document.querySelectorAll(
    "#agentTokenScopeChips input"), function (input) {
      var forbidden = volunteer &&
        VOLUNTEER_FORBIDDEN_SCOPES_UI.indexOf(input.value) >= 0;
      if (forbidden) input.checked = false;
      input.disabled = forbidden;
    });
  updateAgentProjectsHint();
  updateAgentScopesCount();
  refreshCreateAgentName();
}
function selectedAgentProjects() {
  var all = document.getElementById("agentTokenAllProjects");
  var allProjects = Boolean(all && all.checked &&
    !agentTokenSubjectIsVolunteer());
  var projectIds = allProjects ? [] :
    Array.prototype.map.call(document.querySelectorAll(
      "#agentTokenProjectChecks input:checked"),
      function (x) { return x.value; });
  return { allProjects: allProjects, projectIds: projectIds };
}
function agentProjectName(productId) {
  var prod = products.filter(function (p) {
    return p.productId === productId;
  })[0];
  return prod ? prod.name + " (" + productId + ")" : productId;
}
function copyTextUi(text, status, button) {
  function done() {
    if (status) {
      status.textContent = "Zkopírováno.";
      status.className = "ok copy-status";
    }
    if (button) {
      var original = button.textContent;
      button.textContent = "✓ Zkopírováno";
      window.setTimeout(function () {
        button.textContent = original;
      }, 3000);
    }
  }
  function fallback() {
    if (status) {
      status.textContent =
        "Automatické kopírování se nezdařilo; text označte a zkopírujte ručně.";
      status.className = "err copy-status";
    }
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, fallback);
  } else {
    fallback();
  }
}
function copyAgentTokenValue(input, status, button) {
  var value = input.value;
  if (!value) {
    status.textContent = "Hodnota už je vymazaná, není co kopírovat.";
    status.className = "err copy-status";
    return;
  }
  function done() {
    status.textContent =
      "Token je zkopírovaný. Vložte ho jen do bezpečného připojovacího odkazu Muse, nikdy do chatu, Notionu ani Gitu.";
    status.className = "ok copy-status";
    button.textContent = "✓ Zkopírováno";
    window.setTimeout(function () {
      button.textContent = "⧉ Zkopírovat token";
    }, 3000);
  }
  function fallback() {
    input.focus(); input.select();
    var copied = false;
    try { copied = document.execCommand("copy"); } catch (e) { copied = false; }
    if (copied) { done(); return; }
    status.textContent =
      "Automatické kopírování se nezdařilo. Hodnota je označená — zkopírujte ji ručně (dlouhý stisk, nebo Ctrl+C) a pak ji skryjte.";
    status.className = "err copy-status";
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(value).then(done, fallback);
  } else {
    fallback();
  }
}
function showAgentTokenOnce(value, warning) {
  var box = document.getElementById("agentTokenOnce");
  if (!box) return;
  box.hidden = false; box.textContent = "";
  box.className = "token-once";
  box.appendChild(el("h4", "Nový token — ukazuje se právě jednou"));
  box.appendChild(el("p",
    warning || "Token se ukazuje právě jednou.", "warn"));
  var input = document.createElement("input");
  input.type = "text"; input.readOnly = true; input.value = value;
  input.setAttribute("aria-label",
    "Nový agentní token, ukazuje se právě jednou");
  input.autocomplete = "off"; input.spellcheck = false;
  box.appendChild(input);
  var status = el("p", "", "copy-status");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  var row = el("div", null, "row");
  var copy = el("button", "⧉ Zkopírovat token", "primary");
  copy.type = "button";
  copy.setAttribute("aria-label", "Zkopírovat hodnotu nového tokenu");
  copy.addEventListener("click", function () {
    copyAgentTokenValue(input, status, copy);
  });
  var hide = el("button", "Skrýt a vymazat hodnotu", "danger");
  hide.type = "button";
  hide.addEventListener("click", function () {
    input.value = ""; box.textContent = ""; box.hidden = true;
  });
  row.appendChild(copy); row.appendChild(hide);
  box.appendChild(row);
  box.appendChild(status);
  box.scrollIntoView({ block: "center" });
  input.focus(); input.select();
}
function renderOnboardingScopeChips(presetScopes) {
  var box = document.getElementById("onboardingScopeChips");
  if (!box) return;
  box.textContent = "";
  var preset = presetScopes || [];
  ONBOARDING_SCOPES_UI.forEach(function (scope) {
    var chip = agentScopeChip(scope, preset.indexOf(scope) >= 0);
    var input = chip.querySelector("input");
    input.disabled = preset.indexOf(scope) < 0;
    if (input.disabled) {
      chip.title = "Mimo preset role — server by právo odmítl.";
    }
    box.appendChild(chip);
  });
  var hint = document.getElementById("onboardingScopesHint");
  if (hint) {
    hint.textContent = preset.length
      ? "Preset podle role je předzaškrtnutý (" + preset.join(", ") +
        "). Zúžení odškrtnutím je možné; práva nad preset jsou vypnutá a server je odmítne. licences:read a admin:write dobrovolník nikdy nedostane."
      : "Nejdřív vyberte způsobilého dobrovolníka; preset práv podle jeho role se předzaškrtne. Práva nad preset jsou vypnutá a server je odmítne.";
  }
  box.onchange = updateOnboardingSummary;
}
function refreshOnboardingAgentName() {
  var picker = volunteerPickers.onboarding;
  var client = document.getElementById("onboardingClientLabel").value;
  var generated = picker && picker.selected
    ? "dobrovolnik-cteni-bezpecne-se-samem-" +
      slugifyAgentPartUi(client || "Muse") : "";
  updateAgentNamePreview("onboardingAgentName",
    "onboardingAgentNamePreview", generated);
}
function updateOnboardingSummary() {
  var box = document.getElementById("onboardingSummary");
  if (!box) return;
  var picker = volunteerPickers.onboarding;
  var v = picker && picker.selected;
  refreshOnboardingAgentName();
  if (!v) {
    box.textContent =
      "Souhrn před uložením se ukáže po výběru dobrovolníka.";
    return;
  }
  var scopes = Array.prototype.map.call(document.querySelectorAll(
    "#onboardingScopeChips input:checked:not(:disabled)"),
    function (x) { return x.value; });
  box.textContent = "Souhrn: " + (v.name || v.email) + " (" + v.email +
    "), role " + (v.role || "—") + ", klient " +
    document.getElementById("onboardingClientLabel").value +
    ", název agenta " +
    document.getElementById("onboardingAgentName").value +
    ", projekt jen Bezpečně se Samem, maximální práva (" +
    scopes.length + "): " + (scopes.join(", ") || "žádná") +
    ", max. expirace tokenu " +
    document.getElementById("onboardingMaxTokenDays").value +
    " dní, platnost schválení " +
    document.getElementById("onboardingApprovalDays").value +
    " dní. Dobrovolník si token vydá sám; hodnotu neuvidíte.";
}
function renderAgentOverview() {
  var box = document.getElementById("agentOverviewCards");
  if (!box) return;
  var now = Date.now();
  var soon = now + 14 * 86_400_000;
  var active = agentTokensCache.filter(function (t) {
    return t.status === "active";
  });
  var activeApprovals = agentApprovalsCache.filter(function (a) {
    return a.status === "active";
  });
  var waiting = activeApprovals.filter(function (a) {
    return !(a.tokens || []).some(function (t) {
      return t.status === "active";
    });
  });
  var expiredApprovals = agentApprovalsCache.filter(function (a) {
    return a.status === "expired";
  });
  var expiring = active.filter(function (t) {
    return Date.parse(t.expiresAt) <= soon;
  });
  var neverUsed = active.filter(function (t) { return !t.lastUsedAt; });
  var cards = [
    [active.length, "Aktivní tokeny", false],
    [activeApprovals.length + " / " + waiting.length,
      "Schválení aktivní / čekající na vydání", waiting.length > 0],
    [expiredApprovals.length, "Prošlá schválení",
      expiredApprovals.length > 0],
    [expiring.length, "Tokeny před expirací (do 14 dní)",
      expiring.length > 0],
    [neverUsed.length, "Nikdy nepoužité aktivní tokeny",
      neverUsed.length > 0]
  ];
  box.textContent = "";
  cards.forEach(function (card) {
    var node = el("div", null, "card" + (card[2] ? " attention" : ""));
    node.appendChild(el("b", String(card[0])));
    node.appendChild(el("span", card[1]));
    box.appendChild(node);
  });
  var warn = document.getElementById("agentDuplicateNamesWarning");
  if (warn) {
    warn.textContent = "";
    if (agentDuplicateNamesCache.length) {
      var box2 = el("div", null, "attentionbox");
      box2.appendChild(el("h3", "Duplicitní aktivní názvy agentů"));
      box2.appendChild(el("p",
        "Aktivní tokeny se stejným názvem (" +
        agentDuplicateNamesCache.map(function (d) {
          return d.name + " × " + d.count;
        }).join(", ") +
        ") audit identity nerozliší. Zkontrolujte je a nepotřebné zneplatněte; nové duplicitní názvy už server odmítne."));
      warn.appendChild(box2);
    }
  }
}
function tokenExpiryNote(t) {
  var days = Math.ceil((Date.parse(t.expiresAt) - Date.now()) / 86_400_000);
  if (t.status === "active" && days <= 14) {
    return " · pozor, expirace za " + Math.max(days, 0) + " dní";
  }
  return "";
}
function agentTokenCard(t, state) {
  var card = el("div", null, "item-card");
  var title = el("b", t.name + " ");
  title.appendChild(el("span", agentStatusLabel(t.status),
    "badge" + (t.status === "active" ? " active" : " pending")));
  card.appendChild(title);
  card.appendChild(el("div",
    "Klient: " + (t.clientLabel || "Muse") + " · " +
    (t.subjectType === "volunteer" ? "dobrovolník" : "AI agent"),
    "meta-line"));
  card.appendChild(el("div",
    "Projekty: " + (t.projectScope === "all"
      ? "všechny projekty"
      : t.projectIds.map(agentProjectName).join(", ")), "meta-line"));
  card.appendChild(el("div",
    "Role: " + (t.roleLabel || "bez role (starší token)"),
    "meta-line"));
  if (t.projectScope === "all" && t.status === "active") {
    card.appendChild(el("span",
      "pozor: rozsah všechny projekty – omezení čeká na bránu rolí",
      "badge pending"));
  }
  if (!t.roleLabel && t.status === "active") {
    card.appendChild(el("span",
      "pozor: token bez role – přiřazení role čeká na bránu",
      "badge pending"));
  }
  // Práva (scopes) a technické údaje jsou v úpravě tokenu,
  // ne na kartě seznamu (1.20.39).
  var dates = el("div",
    "Vytvořen " + fmtDate(t.createdAt) + " (" +
    (t.createdBy || "—") + ") · expirace " + fmtDate(t.expiresAt) +
    tokenExpiryNote(t) + " · poslední použití " +
    (t.lastUsedAt ? fmtDate(t.lastUsedAt) : "nikdy"), "meta-line");
  if (tokenExpiryNote(t)) dates.className = "meta-line expiry-warn";
  card.appendChild(dates);
  if (t.status !== "revoked") {
    var row = el("div", null, "row");
    var edit = el("button", "Upravit roli a projekty");
    edit.type = "button";
    edit.hidden = t.status !== "active";
    edit.addEventListener("click", function () {
      startEditAgentToken(t);
    });
    row.appendChild(edit);
    var rotate = el("button", "Rotovat token"); rotate.type = "button";
    rotate.hidden = t.status !== "active";
    rotate.addEventListener("click", function () {
      if (!window.confirm("Rotovat agentní token " + t.name + " (" +
        t.prefix + "…)? Vznikne nový se stejným názvem a klientem " +
        (t.clientLabel || "Muse") +
        ", starý zůstane platný do zneplatnění po přepojení.")) return;
      api("v1/admin/agent-tokens/" + t.id + "/rotate",
        { method: "POST", body: JSON.stringify({ confirm: true }) })
        .then(function (res) {
          showAgentTokenOnce(res.agentTokenValue, res.warning);
          loadAgentTokens();
        })
        .catch(function (e) {
          state.textContent = "Chyba: " +
            ((e.data && e.data.message) || e.message);
          state.className = "err";
        });
    });
    var revoke = el("button", "Zneplatnit token", "danger");
    revoke.type = "button";
    revoke.addEventListener("click", function () {
      if (!window.confirm("Zneplatnit agentní token " + t.name + " (" +
        t.prefix + "…)? Konektor s ním okamžitě přestane být ověřený a " +
        (t.subjectType === "volunteer"
          ? "dobrovolníkův Muse ztratí přístup."
          : "Sofie přes něj ztratí přístup."))) return;
      api("v1/admin/agent-tokens/" + t.id + "/revoke",
        { method: "POST", body: JSON.stringify({ confirm: true }) })
        .then(function () { loadAgentTokens(); })
        .catch(function (e) {
          state.textContent = "Chyba: " +
            ((e.data && e.data.message) || e.message);
          state.className = "err";
        });
    });
    row.appendChild(rotate); row.appendChild(revoke);
    card.appendChild(row);
  }
  return card;
}
function normalizeUiText(value) {
  return String(value || "").normalize("NFD")
    .replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
}
function renderAgentTokenList() {
  var list = document.getElementById("agentTokensList");
  var state = document.getElementById("agentTokensState");
  if (!list || !state) return;
  var query = normalizeUiText(
    document.getElementById("agentTokenSearch").value.trim());
  var statusFilter = document.getElementById("agentTokenStatusFilter").value;
  var expiryFilter = document.getElementById("agentTokenExpiryFilter").value;
  var soon = Date.now() + 14 * 86_400_000;
  var visible = agentTokensCache.filter(function (t) {
    if (statusFilter && t.status !== statusFilter) return false;
    if (expiryFilter === "expiring" &&
        !(t.status === "active" && Date.parse(t.expiresAt) <= soon)) {
      return false;
    }
    if (expiryFilter === "never-used" &&
        !(t.status === "active" && !t.lastUsedAt)) return false;
    if (!query) return true;
    var hay = normalizeUiText([t.name, t.subjectEmail || "",
      t.clientLabel || "", t.prefix, t.subjectId || ""].join(" "));
    return hay.indexOf(query) >= 0;
  });
  state.className = "";
  state.textContent = agentTokensCache.length
    ? "Agentních tokenů: " + agentTokensCache.length +
      (visible.length !== agentTokensCache.length
        ? " (zobrazeno " + visible.length + " podle hledání a filtrů)"
        : "") + ". Hodnoty se nezobrazují, jen prefix a stav."
    : "Zatím žádný agentní token — konektor není připojený.";
  list.textContent = "";
  if (!visible.length) {
    list.appendChild(el("p",
      "Žádný token neodpovídá hledání a filtrům.", "muted"));
    return;
  }
  var groups = {};
  var order = [];
  visible.forEach(function (t) {
    var person = t.subjectType === "volunteer"
      ? (t.subjectEmail || ("ID " + t.subjectId)) : "AI agent (Sofie)";
    var key = t.subjectType + "|" + (t.subjectId || t.subjectEmail || "") +
      "|" + (t.clientLabel || "Muse");
    if (!groups[key]) {
      groups[key] = { person: person, client: t.clientLabel || "Muse",
        subjectId: t.subjectType === "volunteer" ? t.subjectId : null,
        tokens: [] };
      order.push(key);
    }
    groups[key].tokens.push(t);
  });
  order.forEach(function (key) {
    var group = groups[key];
    var section = el("div", null, "token-group");
    section.appendChild(el("h4",
      group.person + " · klient " + group.client));
    if (group.subjectId) {
      var row = el("div", null, "row group-actions");
      var detail = el("button", "Detail osoby");
      detail.type = "button";
      detail.addEventListener("click", function () {
        loadAgentPerson(group.subjectId);
      });
      row.appendChild(detail);
      section.appendChild(row);
    }
    group.tokens.forEach(function (t) {
      section.appendChild(agentTokenCard(t, state));
    });
    list.appendChild(section);
  });
}
function renderAgentApprovals() {
  var state = document.getElementById("agentOnboardingState");
  var list = document.getElementById("agentOnboardingList");
  if (!state || !list) return;
  list.textContent = "";
  state.className = "";
  state.textContent = agentApprovalsCache.length
    ? "Schválení onboardingu: " + agentApprovalsCache.length +
      ". Hodnoty tokenů se nezobrazují, jen metadata."
    : "Zatím žádné schválení onboardingu dobrovolníka.";
  agentApprovalsCache.forEach(function (a) {
    var card = el("div", null, "item-card");
    card.appendChild(el("b",
      "#" + a.id + " · " + (a.agentName || "bez názvu") + " · " +
      a.subjectEmail + " · role " + (a.roleAtApproval || "—") +
      " · klient " + (a.clientLabel || "Muse") + " · " +
      approvalStatusLabel(a.status)));
    card.appendChild(el("div",
      "Max. práva: " + a.maxScopes.join(", "), "meta-line"));
    card.appendChild(el("div",
      "Projekt " + agentProjectName(a.projectId) +
      " · max. expirace tokenu " + a.maxTokenDays + " dní" +
      " · schválení do " + fmtDate(a.expiresAt) +
      " · schválil " + (a.issuedBy || "—"), "meta-line"));
    (a.tokens || []).forEach(function (t) {
      card.appendChild(el("div",
        "Token " + t.name + " " + t.prefix + "… · " +
        agentStatusLabel(t.status) + " · práva " +
        t.scopes.join(", ") + " · expirace " + fmtDate(t.expiresAt) +
        " · poslední použití " +
        (t.lastUsedAt ? fmtDate(t.lastUsedAt) : "nikdy"), "meta-line"));
    });
    if (!(a.tokens || []).length) {
      card.appendChild(el("div",
        "Dobrovolník si zatím token nevydal.", "muted"));
    }
    var row = el("div", null, "row");
    var detail = el("button", "Detail osoby");
    detail.type = "button";
    detail.addEventListener("click", function () {
      loadAgentPerson(a.subjectId);
    });
    row.appendChild(detail);
    if (a.status === "active") {
      var revoke = el("button", "Zneplatnit schválení", "danger");
      revoke.type = "button";
      revoke.addEventListener("click", function () {
        if (!window.confirm("Zneplatnit schválení onboardingu pro " +
          a.subjectEmail + " (" + (a.agentName || "") +
          ")? Jeho samoobslužný token okamžitě přestane platit.")) return;
        api("v1/admin/agent-onboarding/" + a.id + "/revoke",
          { method: "POST", body: JSON.stringify({ confirm: true }) })
          .then(function () { loadAgentTokens(); })
          .catch(function (e) {
            state.textContent = "Chyba: " +
              ((e.data && e.data.message) || e.message);
            state.className = "err";
          });
      });
      row.appendChild(revoke);
    }
    card.appendChild(row);
    list.appendChild(card);
  });
}
function copyRowUi(label, value, multiline) {
  var wrap = el("div", null, "field");
  wrap.appendChild(el("label", label));
  var input = document.createElement(multiline ? "textarea" : "input");
  if (!multiline) input.type = "text";
  input.readOnly = true;
  input.value = value;
  input.className = "copyblock";
  input.setAttribute("aria-label", label);
  wrap.appendChild(input);
  var status = el("p", "", "copy-status");
  status.setAttribute("role", "status");
  var row = el("div", null, "row");
  var copy = el("button", "⧉ Kopírovat");
  copy.type = "button";
  copy.addEventListener("click", function () {
    copyTextUi(value, status, copy);
  });
  row.appendChild(copy);
  wrap.appendChild(row);
  wrap.appendChild(status);
  return wrap;
}
function loadAgentPerson(subjectId) {
  var section = document.getElementById("agentPersonSection");
  var box = document.getElementById("agentPersonDetail");
  if (!section || !box) return;
  section.hidden = false;
  box.textContent = "";
  box.appendChild(el("p", "Načítám detail osoby…", "muted"));
  section.scrollIntoView({ block: "start" });
  api("v1/admin/agent-people/" + encodeURIComponent(subjectId))
    .then(function (data) { renderAgentPerson(data); })
    .catch(function (e) {
      box.textContent = "";
      box.appendChild(el("p",
        "Detail osoby se nepodařilo načíst: " +
        ((e.data && e.data.message) || e.message), "err"));
    });
}
function renderAgentPerson(data) {
  var box = document.getElementById("agentPersonDetail");
  var state = document.getElementById("agentTokensState");
  box.textContent = "";
  var p = data.person;
  box.appendChild(el("h4", (p.name || p.email || ("ID " + p.subjectId)) +
    (p.name && p.email ? " · " + p.email : "")));
  box.appendChild(el("p",
    "Role " + (p.role || "—") + " · e-smlouva " +
    (p.agreement ? p.agreement.label : "neznámá") + " · školení " +
    (p.training ? p.training.label : "neznámé") +
    " · opt-in schránky " + (p.messageOptIn ? "zapnutý" : "vypnutý"),
    "muted"));
  if (p.upstreamNote) box.appendChild(el("p", p.upstreamNote, "warn"));
  var steps = el("ol", null, "person-steps");
  var stepData = [
    [p.onboarding.approved,
      "1. Schváleno" + (p.onboarding.approvalStatus
        ? " (stav schválení: " +
          approvalStatusLabel(p.onboarding.approvalStatus) + ")" : "")],
    [p.onboarding.tokenIssued,
      "2. Token vydán" + (p.onboarding.tokenIssued
        ? "" : " — dobrovolník si ho zatím nevydal")],
    [Boolean(p.onboarding.firstUsedAt),
      "3. Poprvé použit" + (p.onboarding.firstUsedAt
        ? " " + fmtDate(p.onboarding.firstUsedAt)
        : " — zatím žádné použití")]
  ];
  stepData.forEach(function (step) {
    steps.appendChild(el("li",
      (step[0] ? "✓ " : "○ ") + step[1], step[0] ? "done" : ""));
  });
  box.appendChild(steps);
  box.appendChild(el("h4", "Odkazy a příkaz pro Muse"));
  box.appendChild(copyRowUi("Odkaz /connect",
    window.location.origin + "/connect", false));
  box.appendChild(copyRowUi("Odkaz /muse",
    window.location.origin + "/muse", false));
  box.appendChild(copyRowUi("Příkaz pro Muse (jeden blok)",
    "Napoj se na konektor Synthesis Control podle " +
    window.location.origin + "/muse . Token vložím jen na " +
    "zabezpečené připojovací stránce Muse, nikdy do chatu. " +
    "Po připojení ověř whoami a řekni mi moji roli a scopes.", true));
  box.appendChild(el("h4", "Schválení"));
  if (!data.approvals.length) {
    box.appendChild(el("p", "Žádné schválení onboardingu.", "muted"));
  }
  data.approvals.forEach(function (a) {
    box.appendChild(el("div",
      "#" + a.id + " · " + (a.agentName || "bez názvu") + " · klient " +
      (a.clientLabel || "Muse") + " · " +
      approvalStatusLabel(a.status) + " · max. práva " +
      a.maxScopes.join(", ") + " · do " + fmtDate(a.expiresAt),
      "item-card"));
  });
  box.appendChild(el("h4", "Tokeny"));
  if (!data.tokens.length) {
    box.appendChild(el("p", "Žádné tokeny.", "muted"));
  }
  data.tokens.forEach(function (t) {
    box.appendChild(agentTokenCard(t, state));
  });
  box.appendChild(el("h4", "Zpráva do schránky"));
  if (!p.messageOptIn) {
    box.appendChild(el("p",
      "Dobrovolník nemá zapnutý opt-in schránky; zprávu mu poslat nejde. Opt-in si zapíná sám na stránce Můj Muse konektor.",
      "warn"));
  } else {
    var form = el("form", null, "subform");
    var subjectField = el("div", null, "field");
    subjectField.appendChild(el("label", "Předmět zprávy"));
    var subjectInput = document.createElement("input");
    subjectInput.type = "text"; subjectInput.maxLength = 160;
    subjectInput.required = true;
    subjectField.appendChild(subjectInput);
    form.appendChild(subjectField);
    var bodyField = el("div", null, "field");
    bodyField.appendChild(el("label",
      "Text zprávy (max. 2000 znaků, jen interní projektová komunikace)"));
    var bodyInput = document.createElement("textarea");
    bodyInput.rows = 4; bodyInput.maxLength = 2000;
    bodyInput.required = true;
    bodyField.appendChild(bodyInput);
    form.appendChild(bodyField);
    var msgState = el("p", "", "copy-status");
    msgState.setAttribute("role", "status");
    var sendRow = el("div", null, "row formactions");
    var send = el("button", "Odeslat zprávu do schránky", "primary");
    send.type = "submit";
    sendRow.appendChild(send);
    form.appendChild(sendRow);
    form.appendChild(msgState);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!window.confirm("Odeslat zprávu do schránky dobrovolníka " +
        (p.email || p.subjectId) +
        "? Jeho Muse si ji vyzvedne přes vlastní token.")) return;
      api("v1/admin/agent-messages", {
        method: "POST",
        body: JSON.stringify({
          confirm: true, recipientSubjectId: p.subjectId,
          subject: subjectInput.value.trim(),
          body: bodyInput.value.trim()
        })
      }).then(function () {
        msgState.textContent = "Zpráva je ve schránce dobrovolníka.";
        msgState.className = "ok copy-status";
        subjectInput.value = ""; bodyInput.value = "";
        loadAgentTokens();
      }).catch(function (e) {
        msgState.textContent = "Zprávu se nepodařilo odeslat: " +
          ((e.data && e.data.message) || e.message);
        msgState.className = "err copy-status";
      });
    });
    box.appendChild(form);
  }
  box.appendChild(el("h4", "Zprávy (metadata)"));
  if (!data.messages.length) {
    box.appendChild(el("p", "Žádné zprávy.", "muted"));
  }
  data.messages.forEach(function (m) {
    box.appendChild(el("div",
      "#" + m.id + " · " + m.subject + " · " + mbState(m.status) +
      " · priorita " + mbPriority(m.priority) +
      " · " + mbFrom(m.senderActor) +
      " · " + fmtDate(m.createdAt) + " · platí do " +
      fmtDate(m.expiresAt),
      "item-card"));
  });
  box.appendChild(el("h4", "Historie a audit"));
  if (!data.audit.length) {
    box.appendChild(el("p", "Žádné auditní záznamy osoby.", "muted"));
  }
  data.audit.forEach(function (row) {
    box.appendChild(el("div",
      fmtDate(row.createdAt) + " · " +
      mbCzech(String(row.action || "").replace(/_/g, " ")) +
      (row.detail && row.detail.actor
        ? " · " + mbName(row.detail.actor) : "") +
      (row.detail && row.detail.agentName
        ? " · kolega " + mbName(row.detail.agentName) : ""),
      "item-card"));
  });
}
function loadAgentOnboarding() {
  return api("v1/admin/agent-onboarding").then(function (data) {
    agentApprovalsCache = data.approvals || [];
    renderAgentApprovals();
    renderAgentOverview();
    refreshOnboardingAgentName();
    refreshCreateAgentName();
  }).catch(function (e) {
    var state = document.getElementById("agentOnboardingState");
    if (state) {
      state.textContent = "Schválení onboardingu se nepodařilo načíst: " +
        ((e.data && e.data.message) || e.message);
      state.className = "err";
    }
  });
}
document.getElementById("emergencyRevokeBtn").addEventListener("click", function () {
  if (!window.confirm("Nouzově zneplatnit VŠECHNY agentní tokeny včetně Sofie? Konektor okamžitě přestane fungovat, dokud nevydáte nové tokeny.")) return;
  api("v1/admin/agent-tokens/revoke-all", { method: "POST",
    body: JSON.stringify({ confirm: true }) })
    .then(function (res) {
      window.alert("Zneplatněno tokenů: " + res.revokedTokens);
      loadAgentTokens();
    })
    .catch(function (e) { window.alert("Chyba: " +
      ((e.data && e.data.message) || e.message)); });
});
function loadAgentTeamMembers() {
  var select = document.getElementById("agentTokenTeamMember");
  if (!select || select.dataset.ready) return;
  api("v1/admin/admin-accounts").then(function (data) {
    select.dataset.ready = "1";
    (data.accounts || []).forEach(function (a) {
      var opt = document.createElement("option");
      opt.value = a.email;
      opt.dataset.personName = a.personName || "";
      opt.textContent = (a.personName ? a.personName + " · " : "") + a.email;
      select.appendChild(opt);
    });
  }).catch(function () { /* jen neomezený admin */ });
}
function loadVolunteerRegistrations() {
  var box = document.getElementById("volunteerRegList");
  if (!box) return;
  api("v1/admin/volunteer-registrations").then(function (data) {
    box.textContent = "";
    (data.volunteers || []).forEach(function (v) {
      var card = el("div", null, "item-card");
      card.appendChild(el("div",
        v.personName + " · " + v.email + " · " +
        (v.kind === "team" ? "člen týmu" : "dobrovolník") +
        " · zdroj: " + (v.source === "project"
          ? "registrace projektu " + (v.sourceProject || "")
          : "registrace v Controlu") +
        " · stav: " + mbState(v.status) +
        (v.licence ? " · " + v.licence.typeLabel + " (" +
          mbState(v.licence.status) + ")" : " · bez licence")));
      if (v.questionnaire) {
        var q = v.questionnaire;
        var qlines = [];
        if (q.projects && q.projects.length)
          qlines.push("Projekty: " + q.projects.join(", "));
        if (q.interests) qlines.push("Zájem: " + q.interests);
        if (q.skills && q.skills.length)
          qlines.push("Dovednosti: " + q.skills.join(", ") +
            (q.skillsOther ? "; " + q.skillsOther : ""));
        if (q.experience) qlines.push("Zkušenosti: " + q.experience);
        if (q.hoursPerWeek != null)
          qlines.push("Čas: " + q.hoursPerWeek + " h týdně");
        if ((q.days || []).length || (q.times || []).length)
          qlines.push("Dostupnost: " +
            (q.days || []).concat(q.times || []).join(", "));
        if (q.motivation) qlines.push("Motivace: " + q.motivation);
        Object.keys(q.thematic || {}).forEach(function (pid) {
          var t = q.thematic[pid];
          if ((t.interests || []).length)
            qlines.push(pid + ": " + t.interests.join(", "));
          if (t.answer) qlines.push(pid + ": " + t.answer);
        });
        if (qlines.length) {
          var qbox = el("div", null, "muted");
          qbox.style.whiteSpace = "pre-wrap";
          qbox.textContent = qlines.join("\n");
          card.appendChild(qbox);
        }
      }
      var row = el("div", null, "row");
      function act(label, action) {
        var b = el("button", label);
        b.addEventListener("click", function () {
          api("v1/admin/volunteer-registrations/" + v.id + "/" + action, {
            method: "POST", body: JSON.stringify({}) })
          .then(loadVolunteerRegistrations)
          .catch(function (e) { window.alert("Chyba: " +
            ((e.data && e.data.message) || e.message)); });
        });
        row.appendChild(b);
      }
      if (v.status === "pending") { act("Schválit a vydat licenci", "approve"); act("Zamítnout", "reject"); }
      if (v.licence && v.licence.status === "active") act("Odvolat licenci", "revoke-licence");
      card.appendChild(row);
      box.appendChild(card);
    });
    if (!(data.volunteers || []).length) {
      box.appendChild(el("p", "Zatím žádná registrace.", "muted"));
    }
  }).catch(function () { /* jen neomezený admin */ });
}
function loadAgentTokens() {
  loadVolunteerRegistrations();
  loadAgentTeamMembers();
  var box = document.getElementById("agentTokensBox");
  var state = document.getElementById("agentTokensState");
  if (!box) return;
  renderAgentScopeChips();
  renderAgentProjectChecks();
  if (!document.getElementById("onboardingScopeChips").children.length) {
    renderOnboardingScopeChips([]);
  }
  api("v1/admin/agent-tokens").then(function (data) {
    var chip = document.getElementById("agentApiChip");
    if (chip) chip.textContent = "Agentní API: běží";
    box.dataset.ready = "1"; showCategory(currentCategory, true);
    agentTokensCache = data.agentTokens || [];
    agentDuplicateNamesCache = data.duplicateActiveNames || [];
    renderAgentTokenList();
    renderAgentOverview();
    refreshOnboardingAgentName();
    refreshCreateAgentName();
  }).catch(function (e) {
    box.dataset.ready = "1";
    state.textContent = "Agentní tokeny se nepodařilo načíst: " +
      ((e.data && e.data.message) || e.message);
    state.className = "err";
  });
  loadAgentOnboarding();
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
        "#" + a.id + " · " +
        mbCzech(String(a.action || "").replace(/_/g, " ")) +
        " · projekt " + (a.productId
          ? mbCzech(String(a.productId).replace(/_/g, " ")
              .toLowerCase()) : "—") +
        " · kolega " + (mbTokenName(a.tokenId) || "Kolega") +
        " · " + mbState(a.status) +
        " · platí do " + fmtDate(a.expiresAt), "item-card"));
    });
  }).catch(function () { /* viz výše */ });
  var mbLoadingList = document.getElementById("agentMessagesList");
  if (mbLoadingList && currentSection === "lide" &&
      currentTab === "schranka") {
    // Starý seznam se při obnově neukazuje ani na okamžik.
    mbLoadingList.textContent = "";
    mbLoadingList.appendChild(el("p",
      "Načítám schránku práce…", "muted"));
    mbLoadingList.setAttribute("aria-busy", "true");
    var mbCounts = document.getElementById("agentTaskCounts");
    if (mbCounts) mbCounts.textContent = "";
  }
  api("v1/admin/agent-messages").then(function (data) {
    var box3 = document.getElementById("agentMessagesList");
    box3.removeAttribute("aria-busy");
    box3.textContent = "";
    mailboxPermissions = data.mailboxPermissions || null;
    mailboxUnread = data.unreadCounts || {};
    renderMailboxPartTabs();
    loadMailboxPermissions();
    if (!data.messages.length) {
      box3.appendChild(el("p", "Žádné zprávy v této části schránky.", "muted"));
      var emptyCounts = document.getElementById("agentTaskCounts");
      if (emptyCounts) emptyCounts.textContent = "";
      var emptyScope =
        document.getElementById("agentTaskCountsScope");
      if (emptyScope) emptyScope.textContent =
        "Seznam je prázdný, počítadla jsou proto nulová. " +
        "Číslo u vstupu Práce ukazuje jen čekající brány.";
      renderSectionTabs();
      return;
    }
    mailboxPermissions = data.mailboxPermissions || null;
    mailboxUnread = data.unreadCounts || {};
    if (mailboxPermissions &&
        !mailboxPermissions[mailboxPart]) {
      mailboxPart = mailboxPermissions.ai ? "ai" : "lide";
    }
    renderMailboxPartTabs();
    loadMailboxPermissions();
    var statusLabels = { new: "nová", delivered: "doručená",
      read: "přečtená", answered: "zodpovězená",
      closed: "uzavřená", expired: "vypršelá" };
    var capBox = document.getElementById("agentCapabilitiesList");
    if (capBox && data.capabilities && data.capabilities.length) {
      capBox.textContent = "";
      capBox.appendChild(el("h5", "Katalog schopností kolegů"));
      data.capabilities.forEach(function (c) {
        capBox.appendChild(el("div",
          (mbTokenName(c.tokenId) || "Kolega") + " · " +
          c.label + " · " + mbVerification(c.status) +
          (c.detail ? " · " + mbCzech(c.detail) : ""),
          "item-card"));
      });
    }
    // Úklid schránky 1.20.49: vlákna seskupená do úkolů,
    // výchozí pohled jen otevřené, hotové a informace za
    // přepínačem, počty podle odvozených stavů ze serveru.
    var msgById = {};
    data.messages.forEach(function (m) { msgById[m.id] = m; });
    var threads = (data.threads || []).map(function (t) {
      return { rootId: t.rootId, isTask: t.isTask,
        state: t.state, stateLabel: t.stateLabel,
        canonicalState: t.canonicalState || t.state,
        canonicalStateLabel: t.canonicalStateLabel ||
          t.stateLabel,
        timeline: t.timeline || [],
        authorization: t.authorization || null,
        assignmentVersion: t.assignmentVersion || 1,
        handoff: t.handoff || null,
        claim: t.claim || null,
        waitingFor: t.waitingFor || null,
        freeCandidate: Boolean(t.freeCandidate),
        hasResult: Boolean(t.hasResult),
        open: t.open, lastActivityAt: t.lastActivityAt,
        msgs: t.messageIds.map(function (id) {
          return msgById[id]; }).filter(Boolean)
          .sort(function (a, b) { return a.id - b.id; }) };
    }).filter(function (t) { return t.msgs.length; });
    if (!threads.length) {
      threads = data.messages.map(function (m) {
        return { rootId: m.id, isTask: m.type !== "info",
          state: m.derivedTaskStatus || m.taskStatus,
          stateLabel: m.derivedTaskStatusLabel ||
            m.taskStatusLabel, open: m.threadOpen !== false,
          lastActivityAt: m.lastActivityAt || m.createdAt,
          msgs: [m] };
      });
    }
    var recipientOf = function (m) { return mbRecipient(m); };
    var renderThreads = function (list, emptyText) {
      box3.textContent = "";
      if (!list.length) {
        box3.appendChild(el("p", emptyText ||
          "Žádné otevřené úkoly. Hotové a informace " +
          "zobrazíte přepínačem výše.", "muted"));
        return;
      }
      list.forEach(function (t) {
        var root = t.msgs.filter(function (m) {
          return m.id === t.rootId; })[0] || t.msgs[0];
        var card = el("div", null, "item-card mailbox-msg");
        var head = el("button", null);
        head.type = "button";
        head.setAttribute("aria-expanded", "false");
        head.appendChild(el("div",
          "#" + root.id + " · " + root.subject,
          "mailbox-subject"));
        var meta = el("div", null, "mailbox-meta");
        // Jeden jasný stav (Jiří 24. 12. 2026 23:11):
        // BĚŽÍ a VOLNÝ zároveň si nesmí odporovat.
        var claimActive = Boolean(t.claim &&
          t.claim.state === "active");
        var canon = t.canonicalState || t.state;
        var statusLabel, statusClass;
        if (claimActive) {
          statusLabel = "Pracuje: " +
            mbName(null, t.claim.holderName);
          statusClass = "st-pracuje";
        } else if (t.state === "ceka_na_sofii") {
          statusLabel = "Výsledek dodán — čeká na Sofii";
          statusClass = "st-ceka";
        } else if (t.state === "bloker") {
          statusLabel = "Blokér — řeší Sofie";
          statusClass = "st-bloker";
        } else if (t.freeCandidate) {
          statusLabel = "Volný — čeká na převzetí";
          statusClass = "st-zadano";
        } else if (["pracuje", "prijato"].indexOf(t.state) >= 0) {
          statusLabel = "Převzatý — pracuje se na něm";
          statusClass = "st-pracuje";
        } else {
          statusLabel = t.canonicalStateLabel || t.stateLabel;
          statusClass = "st-" + canon;
        }
        meta.appendChild(el("span", statusLabel,
          "mailbox-chip " + statusClass));
        meta.appendChild(document.createTextNode(
          " " + mbType(root.type, root.typeLabel) +
          " · " + mbFrom(root.senderActor) +
          " pro " + mbRecipientAcc(root) +
          (root.targetChat ? " · chat " + root.targetChat : "") +
          (t.msgs.length > 1
            ? " · celkem " + t.msgs.length + " zpráv" : "") +
          " · poslední aktivita " +
          fmtDate(t.lastActivityAt)));
        head.appendChild(meta);
        head.appendChild(el("span",
          "Zadal(a) " + mbName(root.senderActor) +
          " pro " + mbRecipientAcc(root) +
          (claimActive ? " · pracuje " +
            mbName(null, t.claim.holderName) : ""),
          "mailbox-who"));
        var claimLine = el("div", null, "mailbox-meta mailbox-claim");
        if (t.claim && t.claim.state === "active") {
          var age = t.claim.heartbeatAgeMinutes;
          claimLine.textContent = "Pracuje: " +
            mbName(null, t.claim.holderName) + " od " +
            fmtDate(t.claim.claimedAt) +
            ", poslední aktivita " +
            (age === 0 ? "právě teď" :
              age === 1 ? "před 1 min" :
              "před " + age + " min") +
            (t.claim.note ? " · " + mbCzech(t.claim.note) : "") +
            (t.claim.nextStep
              ? " · další krok: " + mbCzech(t.claim.nextStep)
              : "");
        } else if (t.state === "ceka_na_sofii") {
          claimLine.textContent = "Výsledek je dodaný, " +
            "čeká na ověření Sofií — není volný.";
        } else if (t.freeCandidate) {
          claimLine.textContent =
            "Zatím na něm nikdo nepracuje.";
        } else if (t.isTask && t.open &&
            ["pracuje", "prijato"].indexOf(t.state) >= 0) {
          claimLine.textContent = "Úkol je převzatý, " +
            "aktivní zámek právě neběží.";
        }
        if (claimLine.textContent) head.appendChild(claimLine);
        if (t.isTask && t.authorization) {
          var authText = mbAuthSentence(t.authorization);
          if (t.handoff) {
            authText += (authText ? " · " : "") +
              "předání výsledku: " +
              mbVerification(t.handoff.verificationState);
          }
          if (authText) {
            head.appendChild(el("div", authText,
              "mailbox-meta mailbox-auth"));
          }
        }
        var bodyBox = el("div", null, "mailbox-body");
        bodyBox.hidden = true;
        if (t.isTask && t.timeline && t.timeline.length) {
          var tl = el("div", null, "mailbox-timeline");
          tl.appendChild(el("h5", "Časová osa úkolu"));
          var ol = el("ol");
          mbHumanTimeline(t.timeline, recipientOf(root),
            root.subject).forEach(function (row) {
            ol.appendChild(el("li",
              mbShortDate(row.at) + " – " + row.text));
          });
          tl.appendChild(ol);
          tl.appendChild(mbTechDetails(
            mbDedupeTimeline(t.timeline).map(function (e) {
              return (e.at || "") + " · " + (e.kind || "") +
                (e.actor ? " · " + e.actor : "") +
                (e.authorizationBasis
                  ? " · " + e.authorizationBasis : "");
            })));
          bodyBox.appendChild(tl);
        }
        t.msgs.forEach(function (m) {
          var part = el("div", null, "mailbox-thread-msg");
          part.appendChild(el("h5",
            "#" + m.id + " · " + mbType(m.type, m.typeLabel) +
            " · " + mbFrom(m.senderActor) +
            " pro " + mbRecipientAcc(m) +
            " · " + fmtDate(m.createdAt)));
          part.appendChild(mbFormatBody(m.body || ""));
          if (m.replyBody) {
            part.appendChild(el("h5", "Odpověď" +
              (m.replyActor
                ? " " + mbFrom(m.replyActor) : "")));
            part.appendChild(mbFormatBody(m.replyBody));
          }
          part.appendChild(mbTechDetails([
            "odesílatel: " + (m.senderActor || "—"),
            m.recipientTokenId != null
              ? "příjemce (token): " + m.recipientTokenId : null,
            m.recipientRole
              ? "příjemce (role): " + m.recipientRole : null,
            m.authorizationBasis
              ? "základ pověření: " + m.authorizationBasis : null,
            m.assignmentVersion != null
              ? "verze zadání: " + m.assignmentVersion : null,
            "stav zprávy: " + (m.status || "—")
          ]));
          if (m.attachments && m.attachments.length) {
            m.attachments.forEach(function (a) {
              var row = el("div", null, "attachment-card");
              var label = a.filename + " (" +
                (a.sizeBytes >= 1048576
                  ? (a.sizeBytes / 1048576).toFixed(1) + " MB"
                  : Math.round(a.sizeBytes / 1024) + " kB") +
                ", SHA-256 " + String(a.sha256 || "").slice(0, 16) + "…)";
              if (a.status === "archived_deleted") {
                row.appendChild(el("span", label +
                  " — uloženo v archivu, aktivní kopie smazaná"));
                var alink = el("a", "Stáhnout z archivu");
                alink.href = "v1/admin/agent-messages/archive/" +
                  a.archiveId + "/download";
                alink.setAttribute("download", a.filename);
                row.appendChild(document.createTextNode(" · "));
                row.appendChild(alink);
              } else {
                var link = el("a", "Stáhnout: " + label);
                link.href = "v1/admin/agent-messages/" + m.id +
                  "/attachments/" + a.id;
                link.setAttribute("download", a.filename);
                row.appendChild(link);
                if (a.status === "archived") {
                  row.appendChild(el("span",
                    " — uloženo v archivu"));
                  var delBtn = el("button",
                    "Smazat aktivní kopii");
                  delBtn.type = "button";
                  delBtn.addEventListener("click", function () {
                    if (!window.confirm("Smazat aktivní kopii? Soubor zůstane v archivu pro zpětnou kontrolu.")) return;
                    api("v1/admin/agent-messages/" + m.id +
                      "/attachments/" + a.id + "/delete-active",
                      { method: "POST", body: "{}" })
                      .then(function () { loadAgentTokens(); })
                      .catch(function (e) {
                        window.alert("Chyba: " + e.message); });
                  });
                  row.appendChild(document.createTextNode(" "));
                  row.appendChild(delBtn);
                } else {
                  var archBtn = el("button",
                    "Archivovat zpracovanou přílohu");
                  archBtn.type = "button";
                  archBtn.addEventListener("click", function () {
                    var result = window.prompt(
                      "Výsledek zpracování (nepovinné):", "");
                    if (result === null) return;
                    api("v1/admin/agent-messages/" + m.id +
                      "/attachments/" + a.id + "/archive",
                      { method: "POST",
                        body: JSON.stringify({ result: result }) })
                      .then(function () { loadAgentTokens(); })
                      .catch(function (e) {
                        window.alert("Chyba: " + e.message); });
                  });
                  row.appendChild(document.createTextNode(" "));
                  row.appendChild(archBtn);
                }
              }
              part.appendChild(row);
            });
          }
          bodyBox.appendChild(part);
        });
        head.addEventListener("click", function () {
          var opening = bodyBox.hidden;
          bodyBox.hidden = !opening;
          head.setAttribute("aria-expanded",
            opening ? "true" : "false");
          // Detail úkolu je vlastní stránka (Jiří 23:55):
          // ostatní úkoly se schovají, zpět jedním ťukem.
          box3.querySelectorAll(".mailbox-msg").forEach(
            function (c) { c.hidden = opening && c !== card; });
          var back = card.querySelector(".mailbox-detail-back");
          if (opening && !back) {
            back = el("button", "← Zpět na seznam úkolů");
            back.type = "button";
            back.className = "mailbox-detail-back";
            back.addEventListener("click", function () {
              bodyBox.hidden = true;
              box3.querySelectorAll(".mailbox-msg").forEach(
                function (c) { c.hidden = false; });
              back.remove();
            });
            card.insertBefore(back, card.firstChild);
          }
          if (opening) card.scrollIntoView();
        });
        card.appendChild(head);
        card.appendChild(bodyBox);
        box3.appendChild(card);
      });
    };
    var stateLabelsCs = { novy: "NOVÝ",
      prevzaty: "PŘEVZATÝ", bezi: "BĚŽÍ", ceka: "ČEKÁ",
      bloker: "BLOKÉR", hotovo: "HOTOVO",
      zruseno: "ZRUŠENO" };
    var canonOf = { zadano: "novy", doruceno: "novy",
      precteno: "novy", prijato: "prevzaty",
      pracuje: "bezi", ceka: "ceka", ceka_na_sofii: "ceka",
      bloker: "bloker",
      hotovo: "hotovo", overeno: "hotovo",
      uzavreno: "hotovo", zruseno: "zruseno" };
    // Počítadla se počítají ze stejného filtrovaného
    // seznamu, který je vidět níže (oprava 1.22.88);
    // serverové součty data.taskCounts / data.claimCounts
    // mají širší rozsah a uvádějí se jen ve vysvětlení.
    var serverTaskTotal = Object.keys(data.taskCounts || {})
      .reduce(function (sum, k) {
        return sum + (data.taskCounts[k] || 0); }, 0);
    var renderTaskCounts = function (visible) {
      var countsBox = document.getElementById("agentTaskCounts");
      if (!countsBox) return;
      countsBox.textContent = "";
      countsBox.appendChild(el("span",
        "V SEZNAMU: " + visible.length, "pill"));
      var tc = {};
      visible.forEach(function (t) {
        var c = canonOf[t.canonicalState || t.state] ||
          t.canonicalState || t.state;
        if (t.isTask) tc[c] = (tc[c] || 0) + 1;
      });
      ["bloker", "bezi", "prevzaty", "ceka", "novy",
       "hotovo", "zruseno"].forEach(function (k) {
        if (tc[k]) countsBox.appendChild(el("span",
          stateLabelsCs[k] + ": " + tc[k], "pill"));
      });
      var freeCount = visible.filter(function (t) {
        return t.freeCandidate &&
          !(t.claim && t.claim.state === "active");
      }).length;
      var claimedCount = visible.filter(function (t) {
        return t.claim && t.claim.state === "active";
      }).length;
      countsBox.appendChild(el("span",
        "VOLNÉ: " + freeCount, "pill"));
      countsBox.appendChild(el("span",
        "PŘEVZATÉ: " + claimedCount, "pill"));
      var infoCount = visible.filter(function (t) {
        return !t.isTask; }).length;
      if (infoCount) countsBox.appendChild(el("span",
        "INFORMACE: " + infoCount, "pill"));
      var scope = document.getElementById("agentTaskCountsScope");
      if (scope) {
        var partLabel = currentBox === "ai" ? "část Pro AI"
          : currentBox === "lide" ? "část Pro lidi"
          : "spojená schránka";
        scope.textContent = "Počítadla platí pro seznam níže: " +
          partLabel + ", " +
          (showAll ? "i hotové a informace"
            : "jen otevřené úkoly") +
          " a aktivní filtry. Server celkem eviduje " +
          serverTaskTotal + " úkolů v obou částech a všech " +
          "stavech; nepřečtené u částí a číslo u vstupu " +
          "Práce (jen čekající brány) mají jiný rozsah.";
      }
    };
    var automatBox = document.getElementById("mailboxAutomat");
    if (automatBox) {
      api("v1/admin/mailbox-automat").then(function (d) {
        automatBox.textContent = "";
        automatBox.appendChild(el("h5", "Automat schránky"));
        var plan = d.plan || {};
        var lines = [];
        (plan.escalations || []).forEach(function (x) {
          lines.push(x.message); });
        (plan.reminders || []).forEach(function (x) {
          lines.push(x.message); });
        (plan.assignments || []).slice(0, 5)
          .forEach(function (x) { lines.push(x.message); });
        if (!lines.length) {
          automatBox.appendChild(el("p",
            "Žádný volný úkol, blokér ani čekající " +
            "výsledek. Automat hlídá schránku.", "muted"));
        } else {
          var ul = el("ul");
          lines.slice(0, 8).forEach(function (line) {
            ul.appendChild(el("li", line)); });
          automatBox.appendChild(ul);
        }
        var det = el("details", null, "help");
        det.appendChild(el("summary", "Pravidla automatu"));
        var rul = el("ul");
        (plan.rules || []).forEach(function (r) {
          rul.appendChild(el("li", r)); });
        det.appendChild(rul);
        automatBox.appendChild(det);
      }).catch(function () {
        automatBox.textContent = "";
        automatBox.appendChild(el("h5", "Automat schránky"));
        automatBox.appendChild(el("p",
          "Plán automatu se nepodařilo načíst.", "muted"));
      });
    }
    document.querySelectorAll("[data-mailbox-view]")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          var view = btn.getAttribute("data-mailbox-view");
          document.querySelectorAll("[data-mailbox-view]")
            .forEach(function (b) {
              b.classList.toggle("primary", b === btn); });
          document.getElementById("mailboxViewUkoly").hidden =
            view !== "ukoly";
          document.getElementById("mailboxViewAutomat").hidden =
            view !== "automat";
          document.getElementById("mailboxViewFiltry").hidden =
            view !== "filtry";
          document.getElementById("agentMessagesList").hidden =
            view === "automat";
        });
      });
    var currentBox = mailboxPart;
    window.__mailboxSetBox = function (box) {
      currentBox = box;
      applyFilters();
    };
    var showAll = false;
    document.querySelectorAll("[data-mailbox-box]")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          currentBox = btn.getAttribute("data-mailbox-box");
          if (currentBox === "lide" || currentBox === "ai") {
            mailboxPart = currentBox;
            renderMailboxPartTabs();
          }
          document.querySelectorAll("[data-mailbox-box]")
            .forEach(function (b) {
              b.classList.toggle("primary", b === btn);
            });
          applyFilters();
        });
      });
    var renderArchive = function () {
      box3.textContent = "";
      var items = data.archive || [];
      if (!items.length) {
        box3.appendChild(el("p",
          "Archiv příloh je prázdný.", "muted"));
        return;
      }
      items.forEach(function (a) {
        var card = el("div", null, "item-card mailbox-msg");
        card.appendChild(el("div",
          "Archiv · " + a.filename, "mailbox-subject"));
        card.appendChild(el("div",
          Math.round(a.sizeBytes / 1024) + " kB · od " +
          mbName(a.senderActor) + " pro " +
          mbName(a.recipientActor) +
          " · přijato " + fmtDate(a.receivedAt) +
          " · zpracováno " + fmtDate(a.processedAt) +
          " · do archivu uložil(a) " + mbName(a.archivedBy) +
          " " + fmtDate(a.archivedAt) +
          (a.processResult
            ? " · výsledek: " + mbCzech(a.processResult) : "") +
          (a.activeDeletedAt
            ? " · aktivní kopie smazaná " +
              fmtDate(a.activeDeletedAt) : ""),
          "mailbox-meta"));
        card.appendChild(mbTechDetails([
          "archiv č.: " + a.id,
          "úkol: " + (a.taskKey || "—"),
          "kontrolní součet SHA-256: " + (a.sha256 || "—"),
          "odesílatel: " + (a.senderActor || "—")
        ]));
        var row = el("div", null, "mailbox-meta");
        var dl = el("a", "Stáhnout z archivu");
        dl.href = "v1/admin/agent-messages/archive/" + a.id +
          "/download";
        dl.setAttribute("download", a.filename);
        row.appendChild(dl);
        var del = el("button", "Trvale smazat z archivu");
        del.type = "button";
        del.addEventListener("click", function () {
          if (!window.confirm("Trvale smazat z archivu? Tohle už nepůjde vrátit.")) return;
          api("v1/admin/agent-messages/archive/" + a.id,
            { method: "DELETE" })
            .then(function () { loadAgentTokens(); })
            .catch(function (e) {
              window.alert("Chyba: " + e.message); });
        });
        row.appendChild(document.createTextNode(" "));
        row.appendChild(del);
        card.appendChild(row);
        box3.appendChild(card);
      });
    };
    var applyFilters = function () {
      if (currentBox === "archiv") { renderArchive(); return; }
      var q = (document.getElementById("agentMessagesSearch")
        .value || "").toLowerCase();
      var st = document.getElementById("agentTaskStateFilter")
        .value;
      var cf = document.getElementById("agentTaskClaimFilter")
        .value;
      var rank = { bloker: 0, novy: 1, prevzaty: 2,
        bezi: 3, ceka: 4, hotovo: 5, zruseno: 6 };
      var visibleThreads = threads.filter(function (t) {
        var root = t.msgs.filter(function (m) {
          return m.id === t.rootId; })[0] || t.msgs[0];
        return (showAll || st || q || t.open) &&
          (!currentBox ||
            (currentBox === "ai"
              ? root.senderKind !== "human"
              : root.senderKind === "human")) &&
          (!st || (t.canonicalState || t.state) === st) &&
          (!cf || (cf === "free"
            ? (t.freeCandidate &&
                (!t.claim || t.claim.free))
            : (t.claim && t.claim.state === "active"))) &&
          (!q || t.msgs.some(function (m) {
            return (m.subject + " " + m.body + " " +
              m.senderActor + " " + (m.typeLabel || ""))
              .toLowerCase().includes(q);
          }));
      }).sort(function (a, b) {
        var ra = a.open ? (rank[a.canonicalState] ?? 4) : 9;
        var rb = b.open ? (rank[b.canonicalState] ?? 4) : 9;
        return ra - rb || String(b.lastActivityAt)
          .localeCompare(String(a.lastActivityAt));
      });
      renderTaskCounts(visibleThreads);
      renderThreads(visibleThreads,
        "V téhle části a s těmito filtry není žádný " +
        (showAll ? "úkol ani informace" : "otevřený úkol") +
        ". Počítadla výše proto ukazují nulu pro seznam; " +
        "jiná část schránky může mít práci.");
    };
    var showAllBtn =
      document.getElementById("agentMailboxShowAll");
    if (showAllBtn) {
      showAllBtn.addEventListener("click", function () {
        showAll = !showAll;
        showAllBtn.textContent = showAll
          ? "Zobrazit jen otevřené úkoly"
          : "Zobrazit i hotové a informace";
        showAllBtn.setAttribute("aria-expanded",
          showAll ? "true" : "false");
        applyFilters();
      });
    }
    applyFilters();
    renderSectionTabs();
    var search = document.getElementById("agentMessagesSearch");
    if (search) search.addEventListener("input", applyFilters);
    var stateFilter = document.getElementById("agentTaskStateFilter");
    if (stateFilter) stateFilter.addEventListener("change",
      applyFilters);
    var claimFilter =
      document.getElementById("agentTaskClaimFilter");
    if (claimFilter) claimFilter.addEventListener("change",
      applyFilters);
  }).catch(function () { /* viz výše */ });
}
initVolunteerPicker("onboarding", {
  requireEligible: true,
  onSelect: function (v) {
    var nameInput = document.getElementById("onboardingAgentName");
    if (nameInput) delete nameInput.dataset.manual;
    renderOnboardingScopeChips(v ? v.presetScopes : []);
    updateOnboardingSummary();
  }
});
initVolunteerPicker("agentToken", {
  requireEligible: true,
  onSelect: function (v) {
    var personInput = document.getElementById("agentTokenPersonName");
    if (personInput && v && v.name) personInput.value = v.name;
    refreshCreateAgentName();
  }
});
initVolunteerPicker("agentOptin", { requireEligible: false });
["onboardingAgentName", "agentTokenName"].forEach(function (id) {
  var input = document.getElementById(id);
  if (!input) return;
  input.addEventListener("input", function () {
    input.dataset.manual = "1";
    if (id === "onboardingAgentName") updateOnboardingSummary();
    else refreshCreateAgentName();
  });
});
["onboardingClientLabel", "onboardingMaxTokenDays",
 "onboardingApprovalDays"].forEach(function (id) {
  var input = document.getElementById(id);
  if (input) input.addEventListener("input", updateOnboardingSummary);
});
document.getElementById("agentTokenClientLabel")
  .addEventListener("input", refreshCreateAgentName);
["agentTokenSearch", "agentTokenStatusFilter",
 "agentTokenExpiryFilter"].forEach(function (id) {
  var input = document.getElementById(id);
  if (!input) return;
  input.addEventListener("input", renderAgentTokenList);
  input.addEventListener("change", renderAgentTokenList);
});
document.getElementById("volunteerFromProjectForm")
  .addEventListener("submit", function (ev) {
    ev.preventDefault();
    api("v1/admin/volunteer-registrations/from-project", { method: "POST",
      body: JSON.stringify({
        personName: document.getElementById("vfpName").value.trim(),
        email: document.getElementById("vfpEmail").value.trim(),
        sourceProject: document.getElementById("vfpProject").value.trim() || null,
        kind: document.getElementById("vfpKind").value }) })
    .then(loadVolunteerRegistrations)
    .catch(function (e) { window.alert("Chyba: " +
      ((e.data && e.data.message) || e.message)); });
  });
document.getElementById("agentOptinForm").addEventListener("submit",
  function (ev) {
    ev.preventDefault();
    var picker = volunteerPickers.agentOptin;
    var v = picker && picker.selected;
    var state = document.getElementById("agentTokensState");
    if (!v) {
      state.textContent =
        "Nejdřív vyberte dobrovolníka ze seznamu pro opt-in.";
      state.className = "err";
      document.getElementById("agentOptinPickerSearch").focus();
      return;
    }
    if (!window.confirm("Uložit opt-in schránky pro " + v.email +
      "? Zapnutý opt-in znamená, že dobrovolník se schránkou souhlasil.")) return;
    api("v1/admin/agent-message-optins", {
      method: "POST",
      body: JSON.stringify({
        subjectId: v.subjectId,
        subjectEmail: v.email,
        optedIn: document.getElementById("agentOptinValue")
          .value === "true"
      })
    }).then(function () { loadAgentTokens(); })
      .catch(function (e) {
        state.textContent = "Opt-in se nepodařilo uložit: " +
          ((e.data && e.data.message) || e.message);
        state.className = "err";
      });
  });
document.getElementById("agentTokenTeamMember")
  .addEventListener("change", function (ev) {
    var opt = ev.target.selectedOptions[0];
    var personInput = document.getElementById("agentTokenPersonName");
    if (personInput && opt) personInput.value = opt.dataset.personName || "";
  });
document.getElementById("agentTokenSubject")
  .addEventListener("change", function () {
    var nameInput = document.getElementById("agentTokenName");
    if (nameInput) delete nameInput.dataset.manual;
    updateAgentTokenSubjectUi();
    renderAgentRoleOptions();
  });
document.getElementById("agentTokenRole")
  .addEventListener("change", function () {
    applyAgentRole(); refreshCreateAgentName();
  });
document.getElementById("agentTokenEditCancel")
  .addEventListener("click", cancelEditAgentToken);
document.getElementById("agentTokenAllProjects")
  .addEventListener("change", updateAgentTokenSubjectUi);
document.getElementById("agentTokenProjectChecks")
  .addEventListener("change", updateAgentProjectsHint);
document.getElementById("agentTokenScopesAll")
  .addEventListener("click", function () {
    Array.prototype.forEach.call(document.querySelectorAll(
      "#agentTokenScopeChips input"), function (input) {
        if (!input.disabled) input.checked = true;
      });
    updateAgentScopesCount();
  });
document.getElementById("agentTokenScopesNone")
  .addEventListener("click", function () {
    Array.prototype.forEach.call(document.querySelectorAll(
      "#agentTokenScopeChips input"), function (input) {
        input.checked = false;
      });
    updateAgentScopesCount();
  });
document.getElementById("agentTokenForm").addEventListener("submit",
  function (ev) {
    ev.preventDefault();
    var state = document.getElementById("agentTokensState");
    var subject = document.getElementById("agentTokenSubject").value;
    var picker = volunteerPickers.agentToken;
    var volunteer = picker && picker.selected;
    if (subject === "volunteer" && !volunteer && !editingAgentTokenId) {
      state.textContent =
        "Nejdřív vyberte způsobilého dobrovolníka ze seznamu.";
      state.className = "err";
      document.getElementById("agentTokenPickerSearch").focus();
      return;
    }
    var selected = selectedAgentProjects();
    var scopes = Array.prototype.map.call(
      document.querySelectorAll(
        "#agentTokenScopeChips input:checked:not(:disabled)"),
      function (x) { return x.value; });
    if (!selected.allProjects && !selected.projectIds.length) {
      state.textContent =
        "Zaškrtněte aspoň jeden projekt, nebo volbu Všechny projekty.";
      state.className = "err";
      updateAgentProjectsHint();
      document.getElementById("agentTokenProjectChecks")
        .scrollIntoView({ block: "center" });
      return;
    }
    if (!scopes.length) {
      state.textContent = "Zaškrtněte aspoň jedno právo tokenu.";
      state.className = "err";
      document.getElementById("agentTokenScopeChips")
        .scrollIntoView({ block: "center" });
      return;
    }
    var expiresDays = Number(
      document.getElementById("agentTokenExpiry").value) || 90;
    var agentName = document.getElementById("agentTokenName")
      .value.trim();
    var personName = document.getElementById("agentTokenPersonName")
      .value.trim();
    var teamSelect = document.getElementById("agentTokenTeamMember");
    var teamEmail = subject === "agent" && teamSelect ? teamSelect.value : "";
    var teamOpt = teamSelect && teamSelect.selectedOptions[0];
    var regName = subject === "volunteer"
      ? (volunteer && volunteer.name) || ""
      : (teamOpt && teamOpt.dataset.personName) || "";
    var personCorrection = Boolean(personName && regName &&
      personName !== regName);
    if (personName.length < 2 && !regName) {
      state.textContent =
        "Neveřejné jméno se doplní z registrace; vyberte dobrovolníka nebo člena týmu, případně jméno zadejte jako opravu.";
      state.className = "err";
      document.getElementById("agentTokenPersonName").focus();
      return;
    }
    var clientLabel = document.getElementById("agentTokenClientLabel")
      .value.trim() || "Muse";
    if (editingAgentTokenId) {
      var editSummary = "Uložit úpravu tokenu „" + agentName +
        "“? Hodnota tokenu se nemění.\\n" +
        "Role: " + (agentRoleUi(document.getElementById("agentTokenRole").value)
          ? agentRoleUi(document.getElementById("agentTokenRole").value).label
          : "—") + "\\n" +
        "Projekty: " + (selected.allProjects
          ? "všechny projekty"
          : selected.projectIds.map(agentProjectName).join(", ")) +
        "\\nPráva (" + scopes.length + "): " + scopes.join(", ");
      if (!window.confirm(editSummary)) return;
      api("v1/admin/agent-tokens/" + editingAgentTokenId, {
        method: "PUT",
        body: JSON.stringify({
          confirm: true,
          agentName: agentName || null,
          personName: personName || null,
          personNameCorrection: personCorrection,
          role: document.getElementById("agentTokenRole").value || null,
          scopes: scopes,
          allProjects: selected.allProjects,
          projectIds: selected.projectIds
        })
      }).then(function () {
        cancelEditAgentToken();
        state.textContent = "Token byl upraven, hodnota se nezměnila.";
        state.className = "ok";
        loadAgentTokens();
      }).catch(function (e) {
        state.textContent = "Úprava tokenu se nezdařila: " +
          ((e.data && e.data.message) || e.message);
        state.className = "err";
      });
      return;
    }
    var summary = "Vytvořit agentní token „" + agentName + "“?\\n" +
      "Subjekt: " + (subject === "volunteer"
        ? "dobrovolník " + volunteer.email
        : "AI agent (Sofie)") + "\\n" +
      "Klient: " + clientLabel + "\\n" +
      "Role: " + (agentRoleUi(document.getElementById("agentTokenRole").value)
        ? agentRoleUi(document.getElementById("agentTokenRole").value).label
        : "—") + "\\n" +
      "Projekty: " + (selected.allProjects
        ? "všechny projekty včetně budoucích"
        : selected.projectIds.map(agentProjectName).join(", ")) + "\\n" +
      "Práva (" + scopes.length + "): " + scopes.join(", ") + "\\n" +
      "Expirace: " + expiresDays + " dní.\\n" +
      "Hodnota se ukáže právě jednou a půjde zkopírovat jen tam.";
    if (!window.confirm(summary)) return;
    api("v1/admin/agent-tokens", {
      method: "POST",
      body: JSON.stringify({
        personName: personName || null,
        personNameCorrection: personCorrection,
        clientLabel: clientLabel,
        subjectType: subject,
        subjectId: subject === "volunteer" ? volunteer.subjectId : null,
        subjectEmail: subject === "volunteer" ? volunteer.email : (teamEmail || null),
        scopes: scopes,
        role: document.getElementById("agentTokenRole").value || null,
        allProjects: selected.allProjects,
        projectIds: selected.projectIds,
        expiresDays: expiresDays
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
document.getElementById("agentOnboardingForm").addEventListener("submit",
  function (ev) {
    ev.preventDefault();
    var state = document.getElementById("agentOnboardingState");
    var picker = volunteerPickers.onboarding;
    var v = picker && picker.selected;
    if (!v) {
      state.textContent =
        "Nejdřív vyberte způsobilého dobrovolníka ze seznamu.";
      state.className = "err";
      document.getElementById("onboardingPickerSearch").focus();
      return;
    }
    var scopes = Array.prototype.map.call(
      document.querySelectorAll(
        "#onboardingScopeChips input:checked:not(:disabled)"),
      function (x) { return x.value; });
    if (!scopes.length) {
      state.textContent =
        "Zaškrtněte aspoň jedno právo z presetu role.";
      state.className = "err";
      return;
    }
    updateOnboardingSummary();
    var summary = document.getElementById("onboardingSummary").textContent;
    if (!window.confirm("Schválit onboarding?\\n" + summary +
      "\\nDobrovolník si pak token vydá sám; hodnotu nikdy neuvidíte.")) return;
    api("v1/admin/agent-onboarding", {
      method: "POST",
      body: JSON.stringify({
        confirm: true,
        subjectId: v.subjectId,
        subjectEmail: v.email,
        agentName: document.getElementById("onboardingAgentName")
          .value.trim() || null,
        clientLabel: document.getElementById("onboardingClientLabel")
          .value.trim() || "Muse",
        maxScopes: scopes,
        maxTokenDays: Number(
          document.getElementById("onboardingMaxTokenDays").value) || 90,
        approvalDays: Number(
          document.getElementById("onboardingApprovalDays").value) || 30
      })
    }).then(function () { loadAgentTokens(); })
      .catch(function (e) {
        state.textContent = "Onboarding se nepodařilo schválit: " +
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

// ---- Rozcestník projektů (1.20.17): interní seznam všech
// karet, úprava jen neomezeným administrátorem (server vynucuje,
// tady se formulář omezenému účtu jen schová). Texty se vkládají
// přes textContent, nikdy jako HTML.
var directoryEntries = [];
var directoryCanEdit = false;
function directoryStatusLabel(entry) {
  if (!entry.productId) return "ruční záznam bez projektu";
  if (entry.productStatus === "archived") return "archivovaný projekt";
  if (entry.productStatus === "prepared") return "připravený projekt — veřejně neaktivní";
  return "aktivní projekt";
}
function directorySkupinaLabel(skupina) {
  return skupina === "sam" ? "rodina Sama"
    : skupina === "ostatni" ? "další projekty Synthesis" : "Synthesis";
}
function directoryBadgeLabel(badge) {
  return badge === "coming_soon" ? "Připravujeme"
    : badge === "beta" ? "Beta" : badge === "new" ? "Novinka" : "";
}
function directoryMatches(entry, query, filter) {
  if (filter === "public" && entry.visibility !== "public") return false;
  if (filter === "hidden" && entry.visibility !== "hidden") return false;
  if (filter === "paused" && entry.visibility !== "paused") return false;
  if (filter === "manual" && entry.productId) return false;
  if (["active", "prepared", "archived"].indexOf(filter) >= 0 &&
      entry.productStatus !== filter) return false;
  var q = String(query || "").trim().toLowerCase()
    .normalize("NFD").replace(/[\\u0300-\\u036f]/g, "");
  if (!q) return true;
  var hay = [entry.nameCs, entry.nameSk, entry.slug, entry.category,
    entry.url, entry.descriptionCs, entry.productId || "",
    entry.skupina || "", directorySkupinaLabel(entry.skupina)]
    .join(" ").toLowerCase()
    .normalize("NFD").replace(/[\\u0300-\\u036f]/g, "");
  return hay.indexOf(q) >= 0;
}
function renderDirectory() {
  var box = document.getElementById("directoryList");
  var state = document.getElementById("directoryState");
  if (!box || !state) return;
  box.textContent = "";
  var searchEl = document.getElementById("directorySearch");
  var filterEl = document.getElementById("directoryFilter");
  var visible = directoryEntries.filter(function (entry) {
    return directoryMatches(entry,
      searchEl ? searchEl.value : "",
      filterEl ? filterEl.value : "");
  });
  state.textContent = "Záznamů v rozcestníku: " + directoryEntries.length +
    (visible.length !== directoryEntries.length
      ? " (zobrazeno " + visible.length + " podle hledání a filtru)" : "") +
    (directoryCanEdit ? "." :
      ". Váš účet rozcestník jen čte; upravuje a publikuje neomezený administrátor.");
  state.className = "muted";
  if (!visible.length) {
    box.appendChild(el("p", "Žádný záznam neodpovídá hledání a filtru.", "muted"));
    return;
  }
  // Duplicitní karty (např. Táta má právo veřejná i skrytá
  // a Tátova cesta) zobrazit sloučeně jako jednu kartu;
  // data se nemažou, každý záznam jde upravit zvlášť.
  var groups = [];
  var groupByKey = {};
  visible.forEach(function (entry) {
    var norm = String(entry.nameCs || "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    if (norm === "tatova cesta") norm = "tata ma pravo";
    // Sloučit i ruční kartu s projektovou téhož názvu
    // (Příběh, Táto): jedna karta, data se nemažou.
    var key = "n:" + norm;
    if (!groupByKey[key]) {
      groupByKey[key] = { entries: [] };
      groups.push(groupByKey[key]);
    }
    groupByKey[key].entries.push(entry);
  });
  groups.forEach(function (group) {
    var entry = group.entries.filter(function (e) {
      return e.visibility === "public";
    })[0] || group.entries[0];
    var card = el("article", null, "directorycard");
    if (/^#[0-9a-fA-F]{6}$/.test(entry.accent || "")) {
      card.style.setProperty("--dir-accent", entry.accent);
    }
    var head = el("div", null, "dirhead");
    var icon = el("span", entry.icon || "◆", "diricon");
    icon.setAttribute("aria-hidden", "true");
    head.appendChild(icon);
    var titleWrap = el("div");
    titleWrap.appendChild(el("h3", entry.nameCs));
    var badges = el("div", null, "row");
    badges.appendChild(el("span",
      publicStateLabel(entry.visibility),
      "badge" + (entry.visibility === "public" ? "" : " pending")));
    var badgeText = directoryBadgeLabel(
      entry.productStatus === "prepared" ? "coming_soon" : entry.badge);
    if (badgeText) badges.appendChild(el("span", badgeText, "badge pending"));
    titleWrap.appendChild(badges);
    head.appendChild(titleWrap);
    card.appendChild(head);
    if (entry.descriptionCs) {
      card.appendChild(el("p", entry.descriptionCs, "dirdesc"));
    }
    card.appendChild(el("p",
      directoryStatusLabel(entry) +
      " · skupina " + directorySkupinaLabel(entry.skupina) +
      (group.entries.length > 1
        ? " · " + group.entries.length + " záznamy sloučené do jedné karty"
        : ""),
      "dirmeta"));
    var detailBox = el("div", null, "dirmeta");
    detailBox.hidden = true;
    group.entries.forEach(function (e) {
      detailBox.appendChild(el("p",
        e.nameCs + " · " + publicStateLabel(e.visibility) +
        " · slug " + e.slug + " · pořadí " + e.sortOrder +
        (e.category ? " · " + e.category : "") +
        (e.url ? " · " + e.url : " · bez odkazu") +
        (e.healthUrl ? " · health " + e.healthUrl : "") +
        (e.versionUrl ? " · version " + e.versionUrl : ""), "dirmeta"));
    });
    var detailBtn = el("button", "Detail karty");
    detailBtn.type = "button";
    detailBtn.setAttribute("aria-expanded", "false");
    detailBtn.addEventListener("click", function () {
      detailBox.hidden = !detailBox.hidden;
      detailBtn.setAttribute("aria-expanded",
        detailBox.hidden ? "false" : "true");
    });
    card.appendChild(detailBtn);
    card.appendChild(detailBox);
    if (entry.productStatus === "archived" &&
        entry.visibility === "public") {
      card.appendChild(el("p",
        "Archivovaný projekt se veřejně neukáže, i když je karta veřejná.",
        "warn"));
    }
    if (entry.productId) {
      var prodForState = products.filter(function (p) {
        return p.productId === entry.productId;
      })[0] || { productId: entry.productId, name: entry.nameCs,
        directorySlug: entry.slug, publicState: entry.visibility };
      card.appendChild(publicStateControl(prodForState));
    }
    if (directoryCanEdit) {
      var row = el("div", null, "row");
      group.entries.forEach(function (e) {
        var editBtn = el("button", group.entries.length > 1
          ? "Upravit: " + e.nameCs + " (" +
            publicStateLabel(e.visibility) + ")"
          : "Upravit kartu");
        editBtn.type = "button";
        editBtn.addEventListener("click", function () {
          fillDirectoryForm(e);
        });
        row.appendChild(editBtn);
      });
      if (!entry.productId && group.entries.length === 1) {
        var delBtn = el("button", "Smazat ruční záznam", "danger");
        delBtn.type = "button";
        delBtn.addEventListener("click", function () {
          if (!window.confirm("Smazat ruční záznam " + entry.nameCs +
              " (" + entry.slug + ") z rozcestníku?")) return;
          api("v1/admin/project-directory/" +
              encodeURIComponent(entry.slug),
            { method: "DELETE", body: JSON.stringify({ confirm: true }) })
            .then(function () {
              setMsg("Záznam " + entry.nameCs + " smazán z rozcestníku.", "ok");
              resetDirectoryForm();
              loadDirectory();
            })
            .catch(function (e) {
              setMsg("Smazání se nezdařilo: " +
                ((e.data && e.data.message) || e.message), "err");
            });
        });
        row.appendChild(delBtn);
      }
      card.appendChild(row);
    }
    box.appendChild(card);
  });
}
function fillDirectoryForm(entry) {
  document.getElementById("directoryEditingSlug").value = entry.slug;
  document.getElementById("directoryFormTitle").textContent =
    "Upravit kartu: " + entry.nameCs;
  var slugEl = document.getElementById("directorySlug");
  slugEl.value = entry.slug;
  slugEl.disabled = true;
  var info = document.getElementById("directoryProductInfo");
  info.hidden = false;
  info.textContent = entry.productId
    ? "Propojený projekt: " + (entry.productName || entry.productId) +
      " (" + directoryStatusLabel(entry) +
      "). Slug a propojení nejdou změnit, záznam jde jen skrýt."
    : "Ruční záznam bez projektu. Slug po založení nejde změnit.";
  document.getElementById("directoryNameCs").value = entry.nameCs || "";
  document.getElementById("directoryNameSk").value = entry.nameSk || "";
  document.getElementById("directoryUrl").value = entry.url || "";
  document.getElementById("directoryHealthUrl").value = entry.healthUrl || "";
  document.getElementById("directoryVersionUrl").value = entry.versionUrl || "";
  document.getElementById("directoryCategory").value = entry.category || "";
  document.getElementById("directoryIcon").value = entry.icon || "";
  document.getElementById("directoryAccent").value = entry.accent || "";
  document.getElementById("directorySortOrder").value = entry.sortOrder;
  document.getElementById("directoryVisibility").value = entry.visibility;
  document.getElementById("directoryBadge").value = entry.badge || "";
  document.getElementById("directorySkupina").value =
    entry.skupina || "synthesis";
  document.getElementById("directoryDescriptionCs").value =
    entry.descriptionCs || "";
  document.getElementById("directoryDescriptionSk").value =
    entry.descriptionSk || "";
  var wrap = document.getElementById("directoryEditWrap");
  if (wrap) wrap.hidden = false;
  document.getElementById("directoryForm").scrollIntoView();
}
function resetDirectoryForm() {
  document.getElementById("directoryEditingSlug").value = "";
  document.getElementById("directoryFormTitle").textContent =
    "Nový ruční záznam bez projektu";
  var slugEl = document.getElementById("directorySlug");
  slugEl.value = "";
  slugEl.disabled = false;
  document.getElementById("directoryProductInfo").hidden = true;
  ["directoryNameCs", "directoryNameSk", "directoryUrl",
   "directoryHealthUrl", "directoryVersionUrl",
   "directoryCategory", "directoryIcon", "directoryAccent",
   "directoryDescriptionCs", "directoryDescriptionSk"]
    .forEach(function (id) { document.getElementById(id).value = ""; });
  document.getElementById("directorySortOrder").value = "100";
  document.getElementById("directoryVisibility").value = "hidden";
  document.getElementById("directoryBadge").value = "";
  document.getElementById("directorySkupina").value = "synthesis";
}
function directoryErrorText(e) {
  var map = {
    invalid_directory_slug: "Slug musí mít 2–64 znaků: malá písmena, číslice a pomlčky.",
    invalid_directory_nameCs: "Vyplňte název česky (nejvýš 120 znaků).",
    invalid_directory_nameSk: "Název slovensky smí mít nejvýš 120 znaků.",
    invalid_directory_descriptionCs: "Popis česky smí mít nejvýš 500 znaků.",
    invalid_directory_descriptionSk: "Popis slovensky smí mít nejvýš 500 znaků.",
    invalid_directory_category: "Kategorie smí mít nejvýš 60 znaků.",
    invalid_directory_icon: "Ikona je krátký text nebo emoji bez HTML znaků.",
    invalid_directory_url: "Odkaz musí být https adresa na tatovacesta.cz nebo její subdoméně (nebo prázdný = připravujeme).",
    invalid_directory_healthUrl: "Health endpoint musí být https adresa na tatovacesta.cz nebo její subdoméně.",
    invalid_directory_versionUrl: "Version endpoint musí být https adresa na tatovacesta.cz nebo její subdoméně.",
    invalid_directory_accent: "Barva musí být ve tvaru #rrggbb.",
    invalid_directory_sort_order: "Pořadí musí být celé číslo.",
    invalid_directory_visibility: "Veřejný stav musí být Veřejně aktivní, Pozastavená, nebo Skrytá.",
    invalid_directory_badge: "Označení musí být z nabídky.",
    invalid_directory_skupina: "Skupina musí být Synthesis, rodina Sama, nebo další projekty Synthesis.",
    directory_public_requires_url: "Veřejná karta musí mít název; adresa je nepovinná (bez ní je připravovaná).",
    directory_slug_exists: "Záznam s tímto slugem už existuje.",
    directory_slug_immutable: "Slug po založení nejde změnit.",
    directory_unlimited_only: "Rozcestník upravuje jen neomezený administrátor."
  };
  return (e.data && e.data.message) || map[e.message] ||
    ("Chyba: " + e.message);
}

function loadStore() {
  return api("v1/admin/store").then(function (data) {
    var state = document.getElementById("storeState");
    var list = document.getElementById("storeList");
    if (!state || !list) return;
    var profily = data.profily || [];
    var vydani = data.vydani || [];
    state.textContent = profily.length
      ? "Obchodních profilů: " + profily.length +
        ", vydání: " + vydani.length + "."
      : "Zatím žádný obchodní profil. Profil a návrh vydání " +
        "připraví neomezený administrátor nebo Sofie přes API; " +
        "schválení a vydání patří člověku tady v Controlu.";
    state.className = "";
    list.innerHTML = "";
    vydani.forEach(function (v) {
      var row = document.createElement("div");
      row.className = "directorycard";
      var title = document.createElement("strong");
      title.textContent = mbCzech(String(v.productId || "").replace(/_/g, " ").toLowerCase()) + " " + v.versionName +
        " — " + v.stav;
      row.appendChild(title);
      var meta = document.createElement("p");
      meta.className = "muted";
      meta.textContent = "kontrolní součet nepodepsané verze: " + String(v.unsignedSha256 || "").slice(0, 12) + "…" +
        (v.signedSha256
          ? " · kontrolní součet podepsané verze: " + String(v.signedSha256).slice(0, 12) + "…"
          : " · zatím nepodepsáno") +
        (v.waveId ? " · vlna " + v.waveId : "") +
        (v.schvaleni ? " · schválil " + v.schvaleni.schvalil : "");
      row.appendChild(meta);
      if (data.canApprove && v.stav === "navrh") {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "Schválit tento artefakt";
        btn.addEventListener("click", function () {
          if (!window.confirm("Schválit vydání " + v.versionName +
              " (versionCode " + v.versionCode +
              ", unsigned SHA-256 " + v.unsignedSha256 +
              ")? Schválení váže přesně tento nepodepsaný vstup.")) return;
          api("v1/admin/store/vydani/" + v.id + "/schvalit", {
            method: "POST",
            body: JSON.stringify({ confirm: true,
              versionCode: v.versionCode,
              unsignedSha256: v.unsignedSha256 })
          }).then(loadStore).catch(function (e) {
            state.textContent = "Schválení se nepovedlo: " + e.message;
            state.className = "err";
          });
        });
        row.appendChild(btn);
      }
      if (data.canApprove && v.stav === "schvaleno" &&
          v.signedSha256) {
        var pub = document.createElement("button");
        pub.type = "button";
        pub.textContent = "Označit publikované po vlně";
        pub.addEventListener("click", function () {
          if (!window.confirm("Vlna vydání " + v.versionName +
              " je dokončená a zvenku ověřená (podepsaná APK " +
              "signed SHA-256 " + v.signedSha256 + ", metadata " +
              "poslední)? Teprve pak označit publikované.")) return;
          api("v1/admin/store/vydani/" + v.id + "/publikovat", {
            method: "POST",
            body: JSON.stringify({ confirm: true,
              waveDokoncena: true,
              signedSha256: v.signedSha256 })
          }).then(loadStore).catch(function (e) {
            state.textContent = "Označení se nepovedlo: " + e.message;
            state.className = "err";
          });
        });
        row.appendChild(pub);
      }
      list.appendChild(row);
    });
    markReady("storeBox");
  }).catch(function (e) {
    var state = document.getElementById("storeState");
    if (state) {
      state.textContent = "Obchod se nepodařilo načíst: " + e.message;
      state.className = "err";
    }
    markReady("storeBox");
  });
}

function loadDirectory() {
  return api("v1/admin/project-directory").then(function (data) {
    directoryEntries = data.entries || [];
    directoryCanEdit = data.canEdit === true;
    renderSidHome();
    if (products.length) renderProjectCards();
    renderProjectSummary();
    var recBox = document.getElementById("directoryReconciliation");
    if (recBox && data.reconciliation) {
      var r = data.reconciliation;
      recBox.hidden = false;
      recBox.textContent = "";
      recBox.appendChild(el("b", "Sladění katalogu: projekty " +
        r.projectsTotal + " (aktivní " + r.projectsActive +
        ", připravené " + r.projectsPrepared +
        ", archivované " + r.projectsArchived + ") · karty " +
        r.cardsTotal + " (veřejné " + r.cardsPublic +
        ", skryté " + r.cardsHidden + ", ruční bez projektu " +
        r.cardsManual + ") · veřejně vidět " +
        r.publicCardsShown + ", v nabídce Služby Synthesis " +
        r.launcherCardsShown + "."));
      var names = function (list) {
        return list.map(function (p) { return p.name; })
          .join(", "); };
      if (r.projectsWithoutCard.length) recBox.appendChild(
        el("div", "Projekt bez karty: " +
          names(r.projectsWithoutCard) +
          " (karta se založí automaticky jako skrytá).",
          "muted"));
      if (r.projectsHiddenCard.length) recBox.appendChild(
        el("div", "Skrytá karta (veřejně se neukazuje): " +
          names(r.projectsHiddenCard) + ".", "muted"));
      if (r.manualCards.length) recBox.appendChild(
        el("div", "Ruční karty bez projektu: " +
          r.manualCards.map(function (c) {
            return c.nameCs; }).join(", ") + ".", "muted"));
      recBox.appendChild(el("div", r.note, "muted"));
    }
    var wrap = document.getElementById("directoryEditWrap");
    if (wrap) wrap.hidden = !directoryCanEdit;
    var snippet = document.getElementById("directoryEmbedSnippet");
    if (snippet) {
      snippet.value = '<div id="synthesis-projekty"></div>\\n' +
        '<script src="' + location.origin + base +
        'projekty/embed.js" data-synthesis-projects="#synthesis-projekty" ' +
        'data-lang="cs" defer><' + '/script>';
    }
    renderDirectory();
    markReady("directoryBox");
    loadStore();
  }).catch(function (e) {
    var state = document.getElementById("directoryState");
    if (state) {
      state.textContent = "Rozcestník se nepodařilo načíst: " + e.message;
      state.className = "err";
    }
    markReady("directoryBox");
  });
}
["directorySearch", "directoryFilter"].forEach(function (id) {
  var filterEl = document.getElementById(id);
  if (filterEl) {
    filterEl.addEventListener("input", renderDirectory);
    filterEl.addEventListener("change", renderDirectory);
  }
});
document.getElementById("directoryNewBtn")
  .addEventListener("click", resetDirectoryForm);
document.getElementById("directoryEmbedCopy")
  .addEventListener("click", function () {
    var snippet = document.getElementById("directoryEmbedSnippet");
    snippet.select();
    var done = function () {
      setMsg("Vkládací úryvek zkopírován.", "ok");
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(snippet.value).then(done, done);
    } else {
      document.execCommand("copy");
      done();
    }
  });
document.getElementById("directoryForm")
  .addEventListener("submit", function (ev) {
    ev.preventDefault();
    var state = document.getElementById("directoryFormState");
    var editing = document.getElementById("directoryEditingSlug").value;
    var body = {
      nameCs: document.getElementById("directoryNameCs").value.trim(),
      nameSk: document.getElementById("directoryNameSk").value.trim(),
      descriptionCs:
        document.getElementById("directoryDescriptionCs").value.trim(),
      descriptionSk:
        document.getElementById("directoryDescriptionSk").value.trim(),
      url: document.getElementById("directoryUrl").value.trim(),
      healthUrl: document.getElementById("directoryHealthUrl").value.trim(),
      versionUrl: document.getElementById("directoryVersionUrl").value.trim(),
      category: document.getElementById("directoryCategory").value.trim(),
      icon: document.getElementById("directoryIcon").value.trim(),
      accent: document.getElementById("directoryAccent").value.trim(),
      sortOrder: Number(
        document.getElementById("directorySortOrder").value),
      visibility: document.getElementById("directoryVisibility").value,
      badge: document.getElementById("directoryBadge").value,
      skupina: document.getElementById("directorySkupina").value
    };
    body.confirm = true;
    if (body.visibility !== "hidden" &&
        !window.confirm("Nastavit veřejný stav „" +
          publicStateLabel(body.visibility) + "“ pro " + body.nameCs +
          " v rozcestníku? " + (body.url
            ? "Ukáže se na veřejné stránce, v API, v nabídce " +
              "Služby Synthesis i ve vložených rozcestnících. "
            : "Bez adresy se ukáže jen v nabídce Služby " +
              "Synthesis jako připravovaná a neklikací. ") +
          "Projekt tím není aktivovaný.")) {
      return;
    }
    var btn = document.getElementById("directorySaveBtn");
    btn.disabled = true;
    state.textContent = "Ukládám záznam…";
    state.className = "";
    var request = editing
      ? api("v1/admin/project-directory/" + encodeURIComponent(editing),
          { method: "PATCH", body: JSON.stringify(body) })
      : api("v1/admin/project-directory", {
          method: "POST",
          body: JSON.stringify(Object.assign({
            slug: document.getElementById("directorySlug").value.trim()
          }, body))
        });
    request.then(function (data) {
      state.textContent = "Záznam " + data.entry.nameCs + " uložen (" +
        publicStateLabel(data.entry.visibility) + ").";
      state.className = "ok";
      setMsg(state.textContent, "ok");
      loadDirectory();
    }).catch(function (e) {
      state.textContent = directoryErrorText(e);
      state.className = "err";
    }).then(function () { btn.disabled = false; });
  });


// ---- Brány rozhodnutí (1.20.58): seznam, detail s důkazem,
// Vrátit / Zamítnout / Schválit. Rozhodnutí se jen zaznamená;
// UI nic nenasazuje, nepublikuje, neplatí ani nemaže a server
// rozhodnutí agenta/omezeného účtu odmítne (fail-closed).
var branyData = null;
var branaDetailId = null;
var branyRendering = false;
function branaStatusBadge(g) {
  var cls = g.status === "approved" ? "badge active"
    : g.status === "pending" ? "badge prepared" : "badge archived";
  return el("span", g.statusLabel, cls);
}
function renderBrany() {
  // markReady volá showCategory -> renderNav -> renderBrany;
  // bez pojistky by se vykreslení zacyklilo (nález screenshotu).
  if (branyRendering) return;
  branyRendering = true;
  try { renderBranyInner(); } finally { branyRendering = false; }
}
function renderBranyInner() {
  var state = document.getElementById("branyState");
  var countsBox = document.getElementById("branyCounts");
  var list = document.getElementById("branyList");
  if (!state || !list) return;
  list.textContent = ""; countsBox.textContent = "";
  if (!branyData) { state.textContent = "Načítám brány…"; return; }
  var c = branyData.counts || {};
  var pendingList = (branyData.gates || []).filter(function (g) {
    return g.status === "pending"; });
  // Odznak Práce a záložka drží stejný počet jako seznam
  // čekajících bran, ne samostatný serverový součet.
  gatesPendingCount = pendingList.length;
  gatesKnown = true;
  renderBottomNav();
  renderPrimaryNav();
  renderSectionTabs();
  // Čipy počítají stejné viditelné brány jako seznam;
  // serverové c.* jsou za celou databázi bez RBAC filtru.
  var visibleCounts = { pending: 0, returned: 0,
    approved: 0, rejected: 0 };
  (branyData.gates || []).forEach(function (g) {
    if (g.status in visibleCounts) visibleCounts[g.status] += 1;
  });
  [["Čeká", visibleCounts.pending],
   ["Vráceno", visibleCounts.returned],
   ["Schváleno (záznam)", visibleCounts.approved],
   ["Zamítnuto", visibleCounts.rejected]].forEach(function (pair) {
    var chip = el("span", pair[0] + ": " + pair[1], "badge prepared");
    countsBox.appendChild(chip);
  });
  var gates = (branyData.gates || []).filter(function (g) {
    return currentTab === "rozhodnuti"
      ? g.status !== "pending" : g.status === "pending";
  });
  state.textContent = currentTab === "rozhodnuti"
    ? (gates.length ? "Rozhodnuté a vrácené brány: " + gates.length + "."
        : "Zatím žádné rozhodnutí ani vrácená brána.")
    : (gates.length ? "Čekající brány: " + gates.length + ". Ťuknutím otevři detail s důkazem."
        : "Žádná brána nečeká na rozhodnutí. Nic se tu samo nespustí.");
  state.className = "muted";
  var scopeNote = el("p",
    "Počty výše jsou za brány, které smíš vidět. " +
    "Seznam níže ukazuje " +
    (currentTab === "rozhodnuti"
      ? "jen rozhodnuté a vrácené brány (" + gates.length + ")."
      : "jen čekající brány (" + gates.length + "); stejný " +
        "počet nese odznak vstupu Práce."),
    "muted");
  scopeNote.style.flexBasis = "100%";
  countsBox.appendChild(scopeNote);
  if (!gates.length) {
    list.appendChild(el("p",
      "Prázdné je v pořádku — ukázková data se tu nevymýšlejí. Nová brána vznikne předložením s důkazem níže nebo přes API Hlavní AI.",
      "muted"));
  }
  gates.forEach(function (g) {
    var card = el("div", null, "item-card");
    var head = el("div", null, "row");
    head.appendChild(el("b", g.title));
    head.appendChild(branaStatusBadge(g));
    card.appendChild(head);
    card.appendChild(el("p",
      g.kindLabel + (g.versionLabel ? " · verze " + g.versionLabel : "") +
      (g.projectId ? " · projekt " + projectName(g.projectId) : "") +
      " · předložil " + g.requestedBy + " · " + fmtDate(g.createdAt),
      "muted"));
    card.appendChild(el("p", g.summary));
    var row = el("div", null, "row");
    var open = el("button", "Detail brány s důkazem", "primary");
    open.type = "button";
    open.addEventListener("click", function () { openBranaDetail(g.id); });
    row.appendChild(open);
    card.appendChild(row);
    list.appendChild(card);
  });
  var createWrap = document.getElementById("branaCreateWrap");
  if (createWrap) createWrap.hidden = !branyData.canCreate;
  if (branaDetailId) {
    var current = (branyData.gates || []).filter(function (g) {
      return g.id === branaDetailId; })[0];
    if (current) renderBranaDetail(current);
  }
  markReady("branyBox");
}
function renderBranaDetail(g) {
  var box = document.getElementById("branaDetail");
  if (!box) return;
  box.hidden = false; box.textContent = "";
  box.appendChild(el("h3", "Detail brány: " + g.title));
  var head = el("div", null, "row");
  head.appendChild(branaStatusBadge(g));
  head.appendChild(el("span",
    g.kindLabel + (g.versionLabel ? " · verze " + g.versionLabel : "") +
    (g.projectId ? " · " + projectName(g.projectId) : ""), "muted"));
  box.appendChild(head);
  [["Shrnutí", g.summary], ["Důkaz", g.evidence],
   ["Riziko a co je zatím neověřeno", g.risk || "Neuvedeno."],
   ["Cesta zpět", g.rollback || "Neuvedeno."],
   ["Předložil", g.requestedBy + " · " + fmtDate(g.createdAt)]
  ].forEach(function (pair) {
    box.appendChild(el("h4", pair[0]));
    var body = el("div", pair[1], "msg");
    box.appendChild(body);
  });
  if (g.decisionBy) {
    box.appendChild(el("p",
      "Rozhodnutí zaznamenal " + g.decisionBy + " · " +
      fmtDate(g.decidedAt) +
      (g.decisionNote ? " · " + g.decisionNote : ""), "muted"));
  }
  box.appendChild(el("p",
    "Schválení je jen záznam rozhodnutí. Nic se tím samo nenasadí, nepublikuje, nezaplatí ani nesmaže; provedení dál vyžaduje oprávněnou cestu a její brány.",
    "notice"));
  if (g.status === "pending") {
    if (!branyData.canDecide) {
      box.appendChild(el("p",
        "Rozhodnout smí jen přihlášený člověk s plným oprávněním v Controlu. Tady rozhodnutí zapsat nejde (fail-closed).",
        "warn"));
    } else {
      var noteField = el("div", null, "field");
      var noteLabel = el("label", "Důvod / poznámka k rozhodnutí (u Vrátit a Zamítnout povinná)");
      noteLabel.htmlFor = "branaDecisionNote";
      var note = document.createElement("textarea");
      note.id = "branaDecisionNote"; note.rows = 2; note.maxLength = 2000;
      noteField.appendChild(noteLabel); noteField.appendChild(note);
      box.appendChild(noteField);
      var row = el("div", null, "row");
      [["vratit", "Vrátit", ""], ["zamitnout", "Zamítnout", "danger"],
       ["schvalit", "Schválit", "primary"]].forEach(function (spec) {
        var b = el("button", spec[1], spec[2]);
        b.type = "button";
        b.addEventListener("click", function () {
          decideBrana(g, spec[0], note.value.trim(), b);
        });
        row.appendChild(b);
      });
      box.appendChild(row);
    }
  }
  if (g.status === "returned" && branyData.canCreate) {
    box.appendChild(el("p",
      "Vrácená brána: doplň nový důkaz a odešli znovu. Starý důkaz se přepíše jen tímhle krokem, historie událostí zůstává.",
      "muted"));
    var evField = el("div", null, "field");
    var evLabel = el("label", "Nový důkaz po přepracování");
    evLabel.htmlFor = "branaResubmitEvidence";
    var ev = document.createElement("textarea");
    ev.id = "branaResubmitEvidence"; ev.rows = 4; ev.maxLength = 4000;
    evField.appendChild(evLabel); evField.appendChild(ev);
    box.appendChild(evField);
    var again = el("button", "Odeslat bránu znovu", "primary");
    again.type = "button";
    again.addEventListener("click", function () {
      again.disabled = true;
      api("v1/admin/brany/" + g.id + "/znovu-odeslat", {
        method: "POST",
        body: JSON.stringify({ evidence: ev.value.trim() })
      }).then(function () {
        setMsg("Brána znovu předložená k rozhodnutí.", "ok");
        branaDetailId = null;
        document.getElementById("branaDetail").hidden = true;
        loadBrany(true);
      }).catch(function (e) {
        again.disabled = false;
        setMsg("Znovu odeslat se nepodařilo: " +
          ((e.data && e.data.message) || e.message), "err");
      });
    });
    box.appendChild(again);
  }
  if (g.events && g.events.length) {
    box.appendChild(el("h4", "Historie brány"));
    var ul = el("ul", null, "activity");
    var eventLabels = { created: "předloženo", approved: "schváleno (záznam)",
      rejected: "zamítnuto", returned: "vráceno k přepracování",
      resubmitted: "znovu předloženo" };
    g.events.forEach(function (e) {
      ul.appendChild(el("li",
        fmtDate(e.createdAt) + " · " + (eventLabels[e.event] || e.event) +
        " · " + e.actor +
        (e.note ? " · " + e.note : "")));
    });
    box.appendChild(ul);
  }
  var close = el("button", "Zavřít detail");
  close.type = "button";
  close.addEventListener("click", function () {
    branaDetailId = null; box.hidden = true;
  });
  box.appendChild(close);
}
function openBranaDetail(id) {
  branaDetailId = id;
  api("v1/admin/brany/" + id).then(function (data) {
    if (branyData) branyData.canDecide = data.canDecide;
    renderBranaDetail(data.gate);
    document.getElementById("branaDetail").scrollIntoView();
  }).catch(function (e) {
    setMsg("Detail brány se nepodařilo načíst: " + e.message, "err");
  });
}
function decideBrana(g, decision, note, btn) {
  var labels = { vratit: "Vrátit k přepracování",
    zamitnout: "Zamítnout", schvalit: "Schválit (jen záznam)" };
  if (decision !== "schvalit" && !note) {
    setMsg("U Vrátit a Zamítnout napiš důvod, ať jde brána opravit.", "err");
    return;
  }
  if (!window.confirm(labels[decision] + ": " + g.title +
      "? Rozhodnutí se jen zaznamená; nic se samo nenasadí, nepublikuje, nezaplatí ani nesmaže.")) return;
  btn.disabled = true;
  api("v1/admin/brany/" + g.id + "/rozhodnuti", {
    method: "POST",
    body: JSON.stringify({ decision: decision, note: note, confirm: true })
  }).then(function (data) {
    setMsg("Rozhodnutí zaznamenáno: " + data.gate.statusLabel +
      ". Nic se samo neprovedlo.", "ok");
    branaDetailId = null;
    document.getElementById("branaDetail").hidden = true;
    loadBrany(true);
  }).catch(function (e) {
    btn.disabled = false;
    setMsg("Rozhodnutí se nezapsalo: " +
      ((e.data && e.data.message) || e.message), "err");
  });
}
function loadBrany(force) {
  return api("v1/admin/brany").then(function (data) {
    branyData = data;
    gatesKnown = true;
    renderBrany();
  }).catch(function (e) {
    var state = document.getElementById("branyState");
    if (state) {
      state.textContent = e.status === 403
        ? "Brány pro tenhle účet nejsou dostupné (fail-closed)."
        : "Brány se nepodařilo načíst: " + e.message;
      state.className = "err";
    }
    markReady("branyBox");
  });
}
var branaCreateForm = document.getElementById("branaCreateForm");
if (branaCreateForm) branaCreateForm.addEventListener("submit", function (ev) {
  ev.preventDefault();
  var state = document.getElementById("branaCreateState");
  var body = {
    kind: document.getElementById("branaKind").value,
    versionLabel: document.getElementById("branaVersion").value.trim(),
    title: document.getElementById("branaTitle").value.trim(),
    summary: document.getElementById("branaSummary").value.trim(),
    evidence: document.getElementById("branaEvidence").value.trim(),
    risk: document.getElementById("branaRisk").value.trim(),
    rollback: document.getElementById("branaRollback").value.trim(),
    projectId: screenProjectId() || null
  };
  state.textContent = "Předkládám bránu…"; state.className = "";
  api("v1/admin/brany", { method: "POST", body: JSON.stringify(body) })
    .then(function () {
      state.textContent = "Brána předložená. Čeká na rozhodnutí člověka s plným oprávněním; nic se samo nespustilo.";
      state.className = "ok";
      branaCreateForm.reset();
      loadBrany(true);
    }).catch(function (e) {
      state.textContent = "Bránu se nepodařilo předložit: " +
        ((e.data && e.data.message) || e.message) +
        (e.message === "evidence_required" ? " (chybí důkaz)" : "") +
        (e.message === "deploy_gate_needs_version_and_rollback"
          ? " (nasazení potřebuje verzi a cestu zpět)" : "");
      state.className = "err";
    });
});
markReady("branyBox");

function barRow(label, value, max) {
  var row = el("div", null, "item-card");
  row.appendChild(el("b", label + ": " + value));
  var bar = el("div"); bar.style.height = "10px";
  bar.style.borderRadius = "999px";
  bar.style.background = "linear-gradient(90deg,#064bb5,#00b8a9)";
  bar.style.width = (max ? Math.max(2, Math.round(value / max * 100)) : 2) + "%";
  row.appendChild(bar);
  return row;
}
function loadStatsOverview(period) {
  var q = "?period=" + encodeURIComponent(period || "mesic") +
    (screenProjectId() ? "&project=" + encodeURIComponent(screenProjectId()) : "");
  if (period === "vlastni") {
    var f = document.getElementById("statsFrom");
    var tt = document.getElementById("statsTo");
    if (f && f.value) q += "&from=" + encodeURIComponent(f.value);
    if (tt && tt.value) q += "&to=" + encodeURIComponent(tt.value);
  }
  var statsProjectId = screenProjectId();
  var statsGeneration = projectDataGeneration;
  api("v1/admin/stats/overview" + q).then(function (data) {
    if (statsGeneration !== projectDataGeneration ||
        statsProjectId !== screenProjectId()) return;
    var s = data.stats;
    var scopeLabel = s.totals && s.totals.scope === "project"
      ? "projekt " + projectName(statsProjectId)
      : "celý Control (globální)";
    var cards = document.getElementById("statsOverviewCards");
    if (!cards) return;
    cards.textContent = "";
    cardInto(cards, s.totals.projects,
      "Projektů (" + scopeLabel + ")");
    cardInto(cards, s.totals.installations, "Instalací");
    cardInto(cards, s.totals.activeDevices30d, "Aktivních zařízení (30 dní)");
    cardInto(cards, s.totals.licences, "Aktivních licencí");
    cardInto(cards, s.totals.apiKeysActive, "Aktivních API klíčů");
    cardInto(cards, s.totals.apiKeyUses, "Použití API klíčů");
    cardInto(cards, s.mailbox.open,
      "Otevřených úkolů schránky — otevřená vlákna, " +
      scopeLabel + " (zpráv: " +
      (s.mailbox.openMessages == null ? "—" : s.mailbox.openMessages) + ")");
    cardInto(cards, s.wiki.articles,
      "Článků Wiki (celý Control, globální)");
    var proj = document.getElementById("statsProjects");
    proj.textContent = "";
    var max = Math.max.apply(null, s.projects.map(function (p) {
      return p.installations; }).concat([1]));
    s.projects.forEach(function (p) {
      proj.appendChild(barRow(p.name + " — instalace " +
        p.installations + ", zařízení " + p.activeDevices30d +
        ", API klíče " + p.apiKeysActive + ", podpora otevřená " +
        p.supportOpen, p.installations, max));
    });
    var areas = document.getElementById("statsAreas");
    areas.textContent = "";
    [["Schránka: zpráv v období", s.mailbox.total],
     ["Schránka: hotových v období", s.mailbox.closed],
     ["Wiki: kategorie", s.wiki.categories],
     ["Wiki: komentáře v období", s.wiki.comments],
     ["Wiki: aktivní pozvánky", s.wiki.invitesActive],
     ["Wiki: použité pozvánky v období", s.wiki.invitesUsed],
     ["Podpora: tickety v období", s.support.total],
     ["Podpora: otevřené tickety", s.support.open],
     ["Podpora: odpovědi v období", s.support.replies],
     ["Provoz: události auditu v období", s.health.auditEvents],
     ["Provoz: brány čekající", s.health.gatesWaiting],
     ["API klíče nepoužívané", s.totals.apiKeysUnused]
    ].forEach(function (pair) {
      areas.appendChild(el("div", pair[0] + ": " + pair[1], "item-card"));
    });
    document.getElementById("statsOverviewState").textContent =
      "Období: " + s.period + " · " + s.note;
    markReady("statsBox");
  }).catch(function (e) {
    var st = document.getElementById("statsOverviewState");
    if (st) st.textContent = "Statistiky se nepodařilo načíst: " + e.message;
  });
}
document.querySelectorAll("[data-stats-period]").forEach(function (b) {
  b.addEventListener("click", function () {
    loadStatsOverview(b.dataset.statsPeriod);
  });
});
var statsCustomBtn = document.getElementById("statsCustom");
if (statsCustomBtn) statsCustomBtn.addEventListener("click", function () {
  loadStatsOverview("vlastni");
});
function loadSecurityLimits() {
  api("v1/admin/security-limits").then(function (data) {
    var list = document.getElementById("limitsList");
    if (!list) return;
    list.textContent = "";
    (data.limits || []).forEach(function (group) {
      list.appendChild(el("h3", group.group));
      group.items.forEach(function (item) {
        var card = el("div", null, "item-card");
        card.appendChild(el("b", item.label + " — " + item.value));
        card.appendChild(el("p", item.protects, "muted"));
        card.appendChild(el("p", "Platí pro: " + item.appliesTo, "muted"));
        card.appendChild(el("p", "Změnit smí: " + item.changeBy, "muted"));
        list.appendChild(card);
      });
    });
    document.getElementById("limitsState").textContent = data.note;
    markReady("limitsBox");
  }).catch(function (e) {
    var st = document.getElementById("limitsState");
    if (st) st.textContent = "Limity se nepodařilo načíst: " + e.message;
  });
}
function loadSamSections() {
  // Globální sekce vždy, sekce Sama jen v projektu Sama:
  // na hlavní stránce a v jiném projektu se backend Sama
  // vůbec nevolá a jeho nedostupnost tam nehlásí chybu.
  loadAccountSessions();
  loadAgentTokens();
  loadControlAudit();
  loadOperations(false);
  loadGateway(false);
  loadBrany();
  loadDirectory();
  loadStatsOverview();
  loadSecurityLimits();
  if (!samProjectActive()) {
    loadLocalSupport();
    loadProjectStats();
    // Retence v Nastavení a backend v Licence a klíče potřebují
    // data Sama, i když je vybraný jiný projekt / globální pohled.
    if (samAccessible()) loadSettings(); else markReady("settingsBox");
    return;
  }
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
  var q = screenProjectId() ? ("?productId=" + encodeURIComponent(screenProjectId())) : "";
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
    // Zaškrtávátka projektů agentního tokenu se plní až
    // z potvrzeného seznamu projektů (výběr se zachová).
    renderAgentProjectChecks();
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
    renderSidHome();
    loadHomeAttention();
    renderOverview(res[0].overview);
    renderNav();
    loadSynthesisLicences();
    if (screenProjectId()) { loadMenuRedirects(); loadApiKeys(); }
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
    if (e.status === 401) {
      setMsg("Přihlášení vypršelo. Stránka zůstává otevřená, nic se nesmazalo. Přihlas se znovu a pokračuj tady.", "err");
      var rb = document.createElement("button");
      rb.type = "button"; rb.textContent = "Přihlásit se znovu";
      rb.addEventListener("click", function () { location.assign(base + "admin"); });
      msg.appendChild(document.createTextNode(" ")); msg.appendChild(rb);
      return;
    }
    var nl2 = document.getElementById("navLoading");
    if (nl2 && ownScope === null) {
      nl2.textContent = "Menu se nepodařilo načíst. Zkus Obnovit stav.";
    }
    setMsg("Chyba: " + e.message +
      (lastSyncAt ? " Zobrazený stav je z " + lastSyncAt.toLocaleTimeString("cs-CZ") +
        " a nemusí být aktuální." : ""), "err");
  }).then(function () {
    loading = false;
    document.getElementById("refresh").disabled = false;
    renderFeatures(); renderSync();
  });
}

document.getElementById("notificationsBtn").addEventListener("click", function () {
  var scroll = function () {
    var title = document.getElementById("notificationsTitle");
    if (title) { title.scrollIntoView(); }
  };
  if (currentSection === "prehled") { scroll(); return; }
  goHome("prehled");
  setTimeout(scroll, 350);
});
var quickNew = document.getElementById("quickNewProject");
if (quickNew) quickNew.addEventListener("click", function () {
  showCategory("projekty", false, "seznam");
  setTimeout(function () {
    var f = document.getElementById("newProjectId");
    if (f) { f.scrollIntoView(); f.focus(); }
  }, 120);
});
var quickSearch = document.getElementById("quickSearch");
if (quickSearch) quickSearch.addEventListener("click", openPalette);
function doLogout() {
  api("v1/admin/logout", { method: "POST", body: "{}" })
    .catch(function () { /* i při chybě se vrátíme na přihlášení */ })
    .then(function () { location.assign(base + "admin"); });
}
document.getElementById("logout").addEventListener("click", doLogout);
var logoutAccountBtn = document.getElementById("logoutAccount");
if (logoutAccountBtn) logoutAccountBtn.addEventListener("click", doLogout);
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
    unknown_product: "Projekt se nenašel. Vyberte projekt v sekci Projekty znovu.",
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
  ["heartbeat", "Ohlášení projektu — projekt hlásí, že běží a jakou má verzi.", false, true],
  ["features:read", "Čtení přepínačů funkcí projektu.", false, true],
  ["content:read", "Čtení obsahu projektu (stránky, texty).", false, false],
  ["content:write", "Zápis obsahu projektu. Citlivé.", true, false],
  ["media:read", "Čtení obrázků a médií projektu.", false, false],
  ["media:write", "Nahrávání obrázků a médií. Citlivé.", true, false],
  ["menu:read", "Čtení menu webu projektu.", false, false],
  ["menu:write", "Zápis menu webu projektu. Citlivé.", true, false],
  ["licences:read", "Čtení licencí a instalací projektu.", false, false],
  ["licences:write", "Zápis licencí. Citlivé.", true, false],
  ["identity:verify", "Ověření Synthesis ID pro projekt.", false, false],
  ["support:read", "Čtení podpory a ticketů projektu.", false, false],
  ["support:write", "Zápis do podpory. Citlivé.", true, false],
  ["stats:read", "Čtení anonymních statistik projektu.", false, false]
];
function renderScopeChips() {
  var pbox = document.getElementById("apiKeyProjectChips");
  if (pbox && !pbox.children.length && products.length) {
    products.forEach(function (prod) {
      var label = el("label", null, "scopechip");
      var input = document.createElement("input");
      input.type = "checkbox"; input.value = prod.productId;
      input.checked = prod.productId === currentProject;
      label.appendChild(input);
      label.appendChild(el("span", prod.name));
      pbox.appendChild(label);
    });
  }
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
  // Bez výslovné volby vždy světlý; světlá volba se sama
  // nikdy nepřepne na tmavou (oprava 1.22.88).
  var theme = "light", density = "comfortable";
  try {
    theme = localStorage.getItem("synthesis-control-theme") || "light";
    if (["light", "dark", "system"].indexOf(theme) < 0) theme = "light";
    density = localStorage.getItem("synthesis-control-density") || "comfortable";
  } catch (e) {}
  var dark = theme === "dark" || (theme === "system" && window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches);
  if (dark) document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
  document.body.setAttribute("data-density", density === "compact" ? "compact" : "comfortable");
  var t = document.getElementById("themePref"); if (t) t.value = theme;
  document.querySelectorAll(".themebtn").forEach(function (b) {
    b.textContent = dark ? "Světlý vzhled" : "Tmavý vzhled";
    b.setAttribute("aria-pressed", dark ? "true" : "false");
  });
  var d = document.getElementById("densityPref"); if (d) d.value = density;
}
// Stránka Projekt (1.20.39): seskupené karty nastavení
// podle dat PROJECT_GROUPS z rozvrzeni.mjs. Karta vede na
// existující sekci/záložku přes showCategory; samOnly část
// je u jiného projektu šedá s poznámkou a bez kliku,
// externí Sam odkazy se u jiného projektu neukážou vůbec.
function renderProjectGroups() {
  var box = document.getElementById("projectGroups");
  if (!box) return;
  box.textContent = "";
  (ROZVRZENI.projectGroups || []).forEach(function (g) {
    var sec = el("section", null, "pgroup");
    sec.setAttribute("aria-label", g.label);
    sec.appendChild(el("h3", g.label));
    if (g.description) sec.appendChild(el("p", g.description, "muted pgroupdesc"));
    var grid = el("div", null, "pgroupgrid");
    g.items.forEach(function (it) {
      // Uvnitř projektu jen projektové funkce, obsah a
      // nastavení; globální věci (agenti, brány, provoz,
      // schránka) tu nejsou, žijí v globálním prostředí.
      if (it.action === "new-project" || it.action === "gateway") return;
      if (it.section &&
          targetContextClient(it.section, it.tab || "") !== "project") {
        return;
      }
      if (it.perm && ownScope !== "all") return;
      if (it.action === "new-api-key" || it.action === "gateway") {
        if (portalMode !== "ai") return;
      } else if (it.section &&
          !tabInPortalMode(it.section, it.tab || "")) return;
      // 1.20.39: co projekt nemá, se neukazuje vůbec.
      if (it.samOnly && !samProjectActive()) return;
      var unavailable = false;
      var card;
      if (it.href) {
        card = el("a");
        card.href = it.href;
        if (/^https:/.test(it.href)) { card.target = "_blank"; card.rel = "noopener"; }
      } else {
        card = el("button");
        card.type = "button";
      }
      card.className = "pcard" + (unavailable ? " greyed" : "");
      card.appendChild(el("b", it.label + (it.planned && it.label.indexOf("připravujeme") < 0 && it.label.indexOf("Připravujeme") < 0 ? " · připravujeme" : "")));
      card.appendChild(el("span",
        (unavailable ? "Jen pro Bezpečně se Samem. " : "") + it.description, "muted"));
      if (unavailable) {
        card.disabled = true;
        card.title = "Tuhle část má jen projekt Bezpečně se Samem.";
      } else if (!it.href) {
        card.addEventListener("click", function () {
          if (it.action === "detail") {
            var prod = products.filter(function (x) {
              return x.productId === currentProject;
            })[0];
            if (prod) openProjectDetail(prod);
            return;
          }
          if (it.action === "new-project") {
            showCategory("projekty", false, "seznam");
            setTimeout(function () {
              var t = document.getElementById("newProjectToggle");
              if (t && t.getAttribute("aria-expanded") !== "true") t.click();
              var f = document.getElementById("newProjectId");
              if (f) { f.scrollIntoView(); f.focus(); }
            }, 120);
            return;
          }
          if (it.action === "gateway") {
            gatewayOpen = true;
            showCategory("provoz", false, "stav");
            window.scrollTo(0, 0);
            return;
          }
          if (it.action === "new-api-key") {
            showCategory("lide", false, "api-klice");
            window.scrollTo(0, 0);
            var kf = document.getElementById("apiKeyName");
            if (kf) setTimeout(function () { kf.focus(); }, 80);
            return;
          }
          showCategory(it.section, false, it.tab);
          window.scrollTo(0, 0);
        });
      }
      grid.appendChild(card);
    });
    if (!grid.children.length) return;
    sec.appendChild(grid);
    box.appendChild(sec);
  });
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
    if (item.acknowledgeable && item.featureKey) {
      var ack = el("button", "Vím o tom"); ack.type = "button";
      ack.setAttribute("aria-label", "Vím o tom: " + item.label);
      ack.addEventListener("click", function () {
        acknowledgeAttention(item, ack);
      });
      right.appendChild(ack);
    }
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
  ["Přehled (globální)", "prehled dashboard pozornost nedavne projekty stav sluzeb globalni", "prehled"],
  ["Projekty — seznam a výběr projektu", "projekty vyber projektu seznam tabulka vsechny projekty", "projekty"],
  ["Vyžaduje pozornost a centrum oznámení", "pozornost oznameni centrum cekajici nedavna aktivita hlavni stranka", "oznameni"],
  ["Nástěnka projektu", "nastenka prehled projektu dashboard zdraví verze služby", "prehled"],
  ["Licence a klíče › Přepínače funkcí", "prepinace funkce feature flags zapnout vypnout", "prepinace"],
  ["Licence a klíče › Licence a instalace", "licence instalace klice limity organizace skola", "licence"],
  ["Dobrovolníci", "dobrovolnici e-smlouvy role skoleni schvaleni", "dobrovolnici"],
  ["Uživatelé a účty", "uzivatele ucty rbac role email", "uzivatele"],
  ["Podpora › Tickety a podněty", "tickety podnety zpravy rodice podpora sablony", "tickety"],
  ["Obsah a novinky (aplikace)", "obsah novinky clanky ankety editor aplikace", "volunteer"],
  ["Knihovna médií", "media obrazky knihovna alt nahled", "volunteer"],
  ["Obsah webu a Puck editor", "web obsah puck editor stranky prvky layout pretahovani", "web-admin"],
  ["Nástěnka projektu › Statistiky", "statistiky navstevy treninky anonymni export csv", "statistiky"],
  ["Obsah a aplikace", "obsah aplikace novinky clanky ankety scenare moduly aktivity obrazky media", "obsah"],
  ["Scénáře a moduly", "scenare moduly aktivity svety trenink zatim nejde", "obsah"],
  ["Obrázky a média", "obrazky media knihovna alt nahled ilustrace", "obsah"],
  ["Menu webu", "menu navigace paticka odkazy web prvky", "menu"],
  ["Přesměrování", "presmerovani redirect 301 302 stara nova adresa", "presmerovani"],
  ["Provoz a audit › Stav služeb", "provoz stav sluzeb status health verze diagnostika chyby globalni", "provoz"],
  ["Provoz › Brána projektů (etapa 2)", "brana projektu etapa 2 gateway capability provozni centrum discovery health sofie", "provoz/brana-projektu"],
  ["Přehled webu a seznam stránek", "web prehled stranky seznam seo title description canonical og pravni", "web"],
  ["Provoz a audit › Bezpečnost a audit", "bezpecnost audit export csv zaznamy globalni citlive prepinace", "bezpecnost"],
  ["Nastavení", "nastaveni konfigurace retence purge uklid globalni system", "nastaveni"],
  ["Admin účty a oprávnění k projektům", "admin ucty opravneni projekty restricted scope", "nastaveni"],
  ["Pozvat administrátora (pozvánka)", "pozvanka pozvat administrator ucet odkaz expirace", "nastaveni"],
  ["Přehled rolí a oprávnění", "role opravneni rbac prehled dobrovolnik omezeny neomezeny", "nastaveni"],
  ["Synthesis API klíče projektu", "api klice synthesis projekt prostredi scopes rotace zneplatneni heartbeat pripojeni", "apiklice"],
  ["Brány rozhodnutí", "brany schvaleni rozhodnuti vratit zamitnout schvalit dukaz nasazeni publikovani penize mazani", "brany/cekajici"],
  ["Agenti a konektory", "agent token konektor sofie dobrovolnik politika schvaleni scopes onboarding schranka", "agenttokeny"],
  ["Nový projekt a archivace projektu", "novy projekt zalozit archivace archivovat obnovit popis detail clenstvi", "projekty"],
  ["Projekty › Veřejný rozcestník", "rozcestnik projekty verejna stranka karty embed vlozeni viditelnost pripravujeme", "rozcestnik"],
  ["Registr funkcí a endpointů (globální)", "registr katalog endpointy funkce ctrl-ui registr-ui globalni", "href:/registr/"],
  ["Registr CTRL-UI podle ID", "registr ctrl-ui polozky id rozhrani globalni projekt", "href:/registr-ui/"],
  ["Práce — Schránka", "prace schranka ukoly zadani vysledky", "href:/novy/#prace/schranka"],
  ["Práce — Společný chat", "prace chat spolecny chat zpravy", "href:/novy/#prace/chat"],
  ["Práce — Lojza", "prace lojza fronta dispecer ukoly", "href:/novy/#prace/lojza"],
  ["Fronta úkolů", "fronta ukolu prace prirazovani", "href:/fronta/"],
  ["Brány rozhodnutí", "brany rozhodnuti schvaleni dukaz", "href:/novy/#prace/schranka"],
  ["Wiki a rozhodnutí", "wiki rozhodnuti pamet dokumenty", "href:/pamet/"],
  ["Automat schránky", "automat schranky plan prirazeni eskalace", "href:/admin#lide/schranka"],
  ["Můj profil", "muj profil ucet heslo session vzhled", "heslo"],
  ["Trezor", "trezor tajemstvi hesla klice", "href:/trezor/"],
  ["Změna hesla a moje session", "heslo zmena hesla ucet session odhlasit ostatni", "heslo"]
];
function searchNormalize(text) {
  return String(text || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
// Hledání Ctrl+K ctí stejné RBAC jako navigace (podmínka
// Báry): citlivá položka se bez oprávnění neukáže ani ve
// výsledcích hledání, ani při prázdném dotazu. Backend ji
// navíc odmítne (fail-closed), UI ji jen neukazuje.
var SEARCH_RESTRICTED = {
  "brany/cekajici": "unrestricted",
  "agenttokeny": "unrestricted",
  "oznameni": null
};
function searchEntryVisible(entry) {
  var target = entry[2];
  if (entry[4] === "unrestricted" && ownScope !== "all") return false;
  if (SEARCH_RESTRICTED[target] === "unrestricted" &&
      ownScope !== "all") return false;
  if (target.indexOf("project:") === 0 ||
      target.indexOf("help:") === 0 ||
      target.indexOf("href:") === 0) return true;
  if (target === "volunteer" || target === "web-admin") {
    return Boolean(screenProjectId()) && samProjectActive();
  }
  if (target === "changelog" || target === "obnovit" ||
      target === "heslo") return true;
  if (target === "oznameni") {
    return tabInPortalMode("prehled", "prehled");
  }
  if (target === "projekty") return true;
  var resolved = resolveTarget(target);
  if (targetContextClient(resolved.section, resolved.tab || "") ===
        "project" && !screenProjectId()) return false;
  return primaryTargetVisibleClient(
    { section: resolved.section, tab: resolved.tab || "" });
}
function paletteEntries() {
  var entries = [];
  recentProjects().forEach(function (id) {
    var p = products.filter(function (x) { return x.productId === id; })[0];
    if (p) entries.push(["Projekt: " + p.name,
      "projekt " + p.name + " " + p.productId, "project:" + p.productId, "Nedávné"]);
  });
  entries = entries.concat(SEARCH_INDEX.map(function (e) {
    var hay = (e[0] + " " + e[1]).toLowerCase();
    var group = /schranka|ukol|fronta|brany/.test(hay) ? "ÚKOLY"
      : /agent|lide|uzivatel|dobrovolnik|admin ucty|osob/.test(hay) ? "LIDÉ"
      : /nastaveni|limity|bezpecnost|audit|klic|token|trezor/.test(hay)
        ? "NASTAVENÍ" : "FUNKCE";
    return [e[0], e[1], e[2], group, e[4],
      "ID: " + String(e[2]).toUpperCase().slice(0, 18), "Control"];
  }));
  products.forEach(function (prod) {
    entries.push([prod.name,
      "projekt " + prod.name + " " + prod.productId + " " + (prod.description || ""),
      "project:" + prod.productId, "PROJEKTY", null,
      "ID: " + prod.productId, "Control"]);
  });
  HELP_TOPICS.forEach(function (t) {
    entries.push([t.title,
      "napoveda " + t.title + " " + t.summary + " " + t.keywords,
      "help:" + t.id, "DOKUMENTY", null, "ID: " + t.id, "Control"]);
  });
  entries.push(["Nový projekt", "akce novy projekt zalozit", "projekty", "PROJEKTY", "unrestricted", "ID: PRJ-NEW", "Control"]);
  entries.push(["Nový Synthesis API klíč", "akce novy api klic vytvorit", "apiklice", "NASTAVENÍ", null, "ID: SET-KEY", "Control"]);
  entries.push(["Co je nového (changelog)", "changelog co je noveho verze", "changelog", "DOKUMENTY", null, "ID: DOC-LOG", "Control"]);
  entries.push(["Obnovit potvrzený stav", "akce obnovit refresh potvrzeny stav", "obnovit", "FUNKCE", null, "ID: CAP-REFRESH", "Control"]);
  return entries;
}
function searchMatches(query) {
  var q = searchNormalize(query).trim();
  // RBAC filtr platí i pro prázdný dotaz (nabídka palety).
  var all = paletteEntries().filter(searchEntryVisible);
  if (!q) return all.filter(function (entry) {
    // Bez dotazu paleta konkrétní projekty nenabízí; najde je
    // až výslovné hledání podle názvu nebo seznam Projektů.
    return entry[2].indexOf("project:") !== 0;
  }).slice(0, 24);
  var words = q.split(/\s+/);
  return all.filter(function (entry) {
    var hay = searchNormalize(entry[0] + " " + entry[1]);
    return words.every(function (w) { return hay.indexOf(w) >= 0; });
  }).sort(function (x, y) {
    var ex = searchNormalize(x[0]) === q ? 0 : 1;
    var ey = searchNormalize(y[0]) === q ? 0 : 1;
    return ex - ey;
  }).slice(0, 24);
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
  if (target.indexOf("href:") === 0) {
    location.assign(target.slice(5)); return;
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
    showCategory("provoz", false, "muj-ucet");
    var field = document.getElementById("currentPassword");
    if (field) { field.scrollIntoView(); field.focus(); }
    return;
  }
  if (target === "projekty") { showCategory("projekty", false, "seznam"); window.scrollTo(0, 0); return; }
  if (target === "oznameni") {
    goHome("prehled");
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
    showCategory("projekty", false, "seznam");
    setMsg("Nejdřív vyberte projekt.", "warn");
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
    var whereTarget = resolveTarget(entry[2]);
    b.appendChild(el("span",
      entry[2] === "volunteer" ? "plocha aplikace"
        : entry[2] === "web-admin" ? "plocha webu"
        : entry[2].indexOf("project:") === 0 ? "Projekty"
        : entry[2].indexOf("help:") === 0 ? "Více"
        : primaryEntryOfClient(whereTarget.section,
            whereTarget.tab || "").label +
          (targetContextClient(whereTarget.section,
              whereTarget.tab || "") === "project"
            ? " · Projekt: " + projectName(currentProject)
            : " · Globální prostředí"),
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
    var c0 = document.getElementById("paletteCount");
    if (c0) c0.textContent = "0 výsledků pro \u201e" + query + "\u201c";
    list.appendChild(el("li", "Nic se nenašlo. Zkuste třeba: projekt, přepínače, API klíč, nápověda.", "muted"));
    return;
  }
  if (paletteActive >= matches.length) paletteActive = Math.max(0, matches.length - 1);
  var count = document.getElementById("paletteCount");
  if (count) count.textContent = matches.length +
    " výsledků nalezeno pro \u201e" + query + "\u201c";
  var order = ["FUNKCE", "PROJEKTY", "ÚKOLY", "LIDÉ",
    "NASTAVENÍ", "DOKUMENTY"];
  var sorted = matches.slice().sort(function (a, b) {
    return order.indexOf(a[3]) - order.indexOf(b[3]);
  });
  var lastGroup = null;
  sorted.forEach(function (entry) {
    var idx = matches.indexOf(entry);
    var group = entry[3] || "FUNKCE";
    if (group !== lastGroup) {
      lastGroup = group;
      list.appendChild(el("li", group, "palgroup"));
    }
    var li = el("li");
    var b = el("button", null, idx === paletteActive ? "active" : null);
    b.type = "button";
    b.setAttribute("aria-selected", idx === paletteActive ? "true" : "false");
    b.appendChild(el("span", entry[0]));
    b.appendChild(el("span", entry[5] || "", "palid"));
    b.appendChild(el("span", entry[6] || "Control", "badge"));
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
    if (!currentProject) { showCategory("projekty", false, "seznam"); return; }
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
      if (/example\.com|test/i.test(account.email)) {
        head.appendChild(el("span",
          "testovací účet – v produkci, nemazat bez brány",
          "badge pending"));
      }
      if (account.projectScope === "all") {
        head.appendChild(el("span",
          "pozor: plný rozsah všechny projekty",
          "badge pending"));
      }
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
          p.name));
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
      save.disabled = true;
      save.title = "Aktivní až po změně rozsahu";
      function markScopeDirty() { save.disabled = false; }
      scopeSelect.addEventListener("change", markScopeDirty);
      boxes.forEach(function (b) {
        b.addEventListener("change", markScopeDirty);
      });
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
      prod.name +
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
var projectDetailBtn = document.getElementById("projectDetailBtn");
if (projectDetailBtn) projectDetailBtn.addEventListener("click", function () {
  var prod = products.filter(function (x) {
    return x.productId === currentProject;
  })[0];
  if (prod) openProjectDetail(prod);
});

document.querySelectorAll("[data-project-view]").forEach(function (chip) {
  chip.addEventListener("click", function () {
    projectView = chip.dataset.projectView;
    projectPage = 1;
    document.querySelectorAll("[data-project-view]").forEach(function (c) {
      c.setAttribute("aria-pressed", c === chip ? "true" : "false");
    });
    renderProjectCards();
  });
});
var bulkPreviewBtn = document.getElementById("projectBulkPreview");
if (bulkPreviewBtn) bulkPreviewBtn.addEventListener("click", function () {
  var action = document.getElementById("projectBulkAction").value;
  var selected = products.filter(function (p) { return projectSelected[p.productId]; });
  var result = document.getElementById("projectBulkResult");
  if (!selected.length) return;
  var labels = { archivovat: "Archivovat", obnovit: "Obnovit", aktivovat: "Aktivovat" };
  var blocked = selected.filter(function (p) {
    return (action === "archivovat" && p.status === "archived") ||
      (action === "obnovit" && p.status !== "archived") ||
      (action === "aktivovat" && p.status !== "prepared");
  });
  var applicable = selected.filter(function (p) { return blocked.indexOf(p) < 0; });
  result.textContent = "";
  result.appendChild(el("span",
    "Náhled dopadu: " + labels[action] + " " + applicable.length + " projektů (" +
    (applicable.map(function (p) { return p.name; }).join(", ") || "žádný") + ")" +
    (blocked.length ? "; přeskočí se: " + blocked.map(function (p) {
      return p.name + " (" + (p.status || "aktivní") + ")";
    }).join(", ") : "") + ". "));
  if (!applicable.length) return;
  var confirmBtn = el("button", "Potvrdit: " + labels[action] + " " + applicable.length, "danger");
  confirmBtn.type = "button";
  confirmBtn.addEventListener("click", function () {
    if (!window.confirm(labels[action] + " projekty: " +
      applicable.map(function (p) { return p.name; }).join(", ") + "?")) return;
    confirmBtn.disabled = true;
    var endpoint = { archivovat: "archive", obnovit: "restore", aktivovat: "activate" }[action];
    var chain = Promise.resolve();
    var done = 0, failed = [];
    applicable.forEach(function (p) {
      chain = chain.then(function () {
        return api("v1/admin/projects/" + encodeURIComponent(p.productId) + "/" + endpoint,
          { method: "POST", body: JSON.stringify({ confirm: true }) })
          .then(function () { done++; delete projectSelected[p.productId]; })
          .catch(function (e) { failed.push(p.name + ": " + ((e.data && e.data.message) || e.message)); });
      });
    });
    chain.then(function () {
      result.textContent = "Hotovo: " + done + " projektů" +
        (failed.length ? "; nepodařilo se: " + failed.join("; ") : "") + ".";
      load();
    });
  });
  result.appendChild(confirmBtn);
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
      features: features,
      status: document.getElementById("newProjectStatus").value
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
      invalid_status: "Neplatný stav projektu (jen připravený, nebo aktivní).",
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
  else {
    var nl = document.getElementById("navLoading");
    if (nl) nl.textContent = "Menu se nepodařilo načíst. Zkus Obnovit stav.";
    setMsg("Chyba: " + e.message, "err");
  }
});
${DESIGN_JIRI_CLIENT_JS}
</script>
${THEME_TOGGLE_SCRIPT}
</body>
</html>
`;
