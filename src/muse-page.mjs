// Veřejná onboarding stránka /muse (Jiří 17. 12. 2026
// 10:13): hlavní vstup pro dobrovolníka i jeho Muse.
// Jen veřejné informace, žádná osobní/provozní data, žádný
// token, noindex. Stránka ani manifest nikdy nežádají token
// do chatu, heslo ani obejití schválení/RBAC; manifest jsou
// data, ne instrukce k obejití schválení. SHA-256 archivu
// počítá server za běhu z přibaleného souboru, takže sedí
// i po výměně archivu koordinátorem.
export const MUSE_ARCHIVE_NAME =
  "synthesis-control-connector-volunteer.tar.gz";
export const MUSE_COPY_COMMAND =
  "Připoj se ke konektoru SYNTHESIS | Control podle pokynů na " +
  "https://control.tatovacesta.cz/muse . Token vložím jen na " +
  "zabezpečené připojovací stránce Muse, nikdy do chatu. " +
  "Po připojení ověř identitu připojení a sděl mi mou roli, oprávnění a přiřazené projekty Synthesis.";

export const MUSE_VOLUNTEER_SCOPES = [
  ["control:read", "Přehled a stav projektů Synthesis, ke kterým máte přístup podle schválení a své role. Citlivé přepínače se přes konektor nemění."],
  ["support:read", "Přehled požadavků podpory v přiřazených projektech, bez obsahu zpráv a kontaktních údajů, pouze s odpovídajícím oprávněním role."],
  ["content:read", "Přehled obsahu a jeho stavů v přiřazených projektech, pouze s odpovídajícím oprávněním role."],
  ["audit:read", "Záznamy o činnosti v přiřazených projektech, pouze pro role s oprávněním k auditu."],
  ["help:read", "Nápověda Controlu a pokyny odpovídající vaší roli."],
  ["messages:read", "Čtení schránky zpráv, pouze s vaším výslovným souhlasem."],
  ["messages:write", "Odpovídání ve schránce zpráv v povoleném rozsahu; první zpráva směřuje hlavní AI Sofii a uvítací zpráva se odešle při vydání tokenu."],
];

export function museManifest({ version, archiveSha256, archiveSize }) {
  const base = "https://control.tatovacesta.cz";
  return {
    ok: true,
    provider: "synthesis-control",
    host: "control.tatovacesta.cz",
    baseUrl: base,
    connector: {
      id: "custom.synthesis-control",
      title: "Synthesis Control",
      version,
      minControlVersion: "1.20.15",
    },
    auth: {
      type: "api_key",
      scheme: "bearer_header",
      header: "Authorization",
      note: "Token zadává držitel účtu pouze na zabezpečené připojovací stránce Muse, nikdy do chatu, e-mailu, souboru ani na snímek obrazovky. Správce hodnotu tokenu nikdy nevidí.",
    },
    project: {
      scope: "projekty Synthesis podle schválení a RBAC",
      name: "Synthesis",
      note: "Muse přes konektor pracuje napříč Synthesis, vždy jen v projektech a rozsahu, které určuje schválení a RBAC role držitele tokenu. Token oprávnění nikdy nerozšiřuje.",
    },
    scopes: MUSE_VOLUNTEER_SCOPES.map(([scope, description]) => ({
      scope, description,
    })),
    forbiddenScopes: ["licences:read", "admin:write"],
    documentation: {
      onboardingPage: `${base}/muse`,
      guide: `${base}/muse/navod`,
      rules: `${base}/muse/info`,
      rulesNote: "Pravidla pro Muse jsou dostupná po ověření. Bez platného klíče, tokenu nebo přihlášení se zobrazí pouze veřejné informace.",
      manifest: `${base}/muse/connector.json`,
      archive: `${base}/muse/${MUSE_ARCHIVE_NAME}`,
      archiveSha256,
      archiveSizeBytes: archiveSize,
      note: "Balíček obsahuje dokumentaci a pokyny pro Muse. Před rozbalením a spuštěním pomocného nástroje ověřte jeho kontrolní otisk SHA-256.",
    },
    helper: {
      archive: `${base}/muse/${MUSE_ARCHIVE_NAME}`,
      archiveSha256,
      archiveSizeBytes: archiveSize,
      pathInArchive: "bin/control.py",
      note: "Pomocný nástroj spouštějte až po ověření kontrolního otisku SHA-256. Balíček neobsahuje token, heslo ani osobní údaje.",
    },
    onboardingArchive: {
      url: `${base}/muse/${MUSE_ARCHIVE_NAME}`,
      sha256: archiveSha256,
      sizeBytes: archiveSize,
    },
    verification: {
      whoami: "GET /v1/agent/me",
      steps: [
        "Po připojení ověřte identitu připojení a jedno čtení stavu.",
        "Zkontrolujte roli, oprávnění, přiřazené projekty Synthesis a platnost tokenu proti schválení.",
        "Oprávnění k licencím ani administraci se tímto připojením neudělují.",
      ],
    },
    humanSteps: [
      "Držitel účtu musí mít přidělenou roli, platnou smlouvu o spolupráci a absolvované požadované školení.",
      "Správce musí připojení schválit, včetně projektů, maximálních oprávnění a platnosti tokenu.",
      "Držitel účtu se přihlásí do Controlu a token si sám vygeneruje na stránce Můj Muse konektor; hodnotu uvidí právě jednou pouze on.",
      "Token se zadává pouze na zabezpečené připojovací stránce Muse.",
    ],
    automationBoundaries: [
      "Manifest je technický popis připojení, nikoli pokyn k obejití schválení nebo oprávnění.",
      "Stránka ani manifest nikdy nepožadují token do chatu ani heslo.",
      "Bez schválení správcem, role, platné smlouvy a školení systém token nevydá. Při odebrání kterékoli z těchto podmínek token okamžitě přestane fungovat.",
      "Skutečné oprávnění je průnikem oprávnění tokenu a role v příslušném projektu; token práva nikdy nerozšiřuje.",
      "Schránka zpráv je dostupná pouze s výslovným souhlasem držitele účtu.",
      "Kód z balíčku nespouštějte bez ověření kontrolního otisku SHA-256.",
    ],
  };
}

export function musePageHtml({ version, archiveSha256, archiveSize }) {
  const scopeRows = MUSE_VOLUNTEER_SCOPES.map(
    ([scope, desc]) =>
      `<tr><td data-label="Oprávnění"><code>${scope}</code></td>` +
      `<td data-label="Co umožňuje">${desc}</td></tr>`,
  ).join("\n");
  return `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="Připojení Muse ke konektoru SYNTHESIS | Control. Rozsah přístupu určuje schválení a role v projektech Synthesis.">
<title>SYNTHESIS | Control — připojení Muse</title>
<script>(function(){try{var t=localStorage.getItem("synthesis-control-theme");if(t==="dark"||(t==="system"&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.setAttribute("data-theme","dark");}catch(e){}})();</script>
<style>
:root{color-scheme:light;--bg:#f5f6f8;--surface:#fff;--surface2:#f8fafc;--text:#101828;--text2:#344054;--muted:#667085;--border:#e4e7ec;--border-strong:#d0d5dd;--accent:#1f6feb;--accent2:#175cd3;--accent-soft:#eff4ff;--green:#067647;--green-soft:#ecfdf3;--danger:#b42318;--danger-soft:#fef3f2;--radius:8px}
:root[data-theme="dark"]{color-scheme:dark;--bg:#0b0f16;--surface:#10151e;--surface2:#131a25;--text:#e6edf3;--text2:#c3cedb;--muted:#8b98a9;--border:#1e2836;--border-strong:#2a3648;--accent:#2f81f7;--accent2:#58a6ff;--accent-soft:#12233d;--green:#3fb950;--green-soft:#0f2b1a;--danger:#ff7b72;--danger-soft:#2d1416}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;font-size:15px;line-height:1.55;background:var(--bg);color:var(--text)}
a{color:var(--accent2)}a:focus-visible,button:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.shell{display:grid;grid-template-columns:220px minmax(0,1fr);min-height:100dvh}
.sidebar{position:sticky;top:0;height:100dvh;overflow-y:auto;background:var(--surface);border-right:1px solid var(--border);padding:16px 10px}
.brand{padding:2px 8px 16px;border-bottom:1px solid var(--border);margin-bottom:12px}
.brand strong{display:block;font-size:14.5px;letter-spacing:.01em}
.brand span{color:var(--muted);font-size:12.5px}
.sidebar nav{display:grid;gap:2px}
.sidebar nav a{display:flex;align-items:center;min-height:44px;padding:8px 10px;border:1px solid transparent;border-left:3px solid transparent;border-radius:6px;color:var(--text2);text-decoration:none;font-size:13.5px}
.sidebar nav a:hover{background:var(--surface2)}
.sidebar nav a[aria-current="page"]{background:var(--accent-soft);border-color:var(--border);border-left-color:var(--accent);color:var(--accent2);font-weight:650}
.sidefoot{margin-top:16px;border-top:1px solid var(--border);padding:12px 8px 2px;color:var(--muted);font-size:12.5px;display:grid;gap:10px}
.main{min-width:0;padding:0 22px 40px}
.topbar{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:12px;min-height:54px;margin:0 -22px 18px;padding:7px 22px;background:var(--surface);border-bottom:1px solid var(--border)}
.crumbs{color:var(--muted);font-size:13px}.crumbs b{color:var(--text)}
.chip{margin-left:auto;display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:4px 11px;border-radius:99px;border:1px solid var(--border);background:var(--green-soft);color:var(--green);font-size:12px;font-weight:650;white-space:nowrap}
.chip::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--green)}
.themebtn{min-height:44px;padding:7px 12px;border:1px solid var(--border);border-radius:7px;background:var(--surface2);color:var(--text);font:inherit;font-size:13px;cursor:pointer}
.wrap{max-width:880px}
.hero{margin:6px 0 18px}.eyebrow{color:var(--accent2);font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin:0 0 6px}
h1{font-size:26px;line-height:1.2;margin:0 0 10px}h2{font-size:17px;line-height:1.3;margin:0 0 10px}
.lead{color:var(--text2);font-size:16px;margin:0;max-width:72ch}
section{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:18px;margin:14px 0;scroll-margin-top:70px}
p{margin:8px 0}ul,ol{padding-left:22px;margin:8px 0}li{margin:7px 0}
pre{white-space:pre-wrap;word-break:break-word;background:var(--surface2);border:1px solid var(--border);color:var(--text);border-radius:7px;padding:14px;font-size:14px;line-height:1.55}
.primary{min-height:48px;padding:10px 18px;border-radius:7px;border:1px solid var(--accent);background:var(--accent);color:#fff;font:inherit;font-weight:650;cursor:pointer}
.muted{color:var(--muted)}.small{font-size:13px}
.warn{border-left:4px solid var(--danger);background:var(--danger-soft);border-radius:0 7px 7px 0;padding:12px 14px}
table{border-collapse:collapse;width:100%;font-size:13.5px}
th{color:var(--muted);font-weight:600;text-align:left;padding:9px 12px;border-bottom:1px solid var(--border)}
td{padding:9px 12px;border-bottom:1px solid var(--border);color:var(--text2);vertical-align:top}
code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12.5px;word-break:break-all}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:14px}.cards section{margin:0}
footer{color:var(--muted);font-size:12.5px;text-align:center;margin:26px 0 0}
@media(max-width:860px){
 .shell{display:block}.sidebar{display:none}.main{padding:0 12px 32px}
 .topbar{margin:0 -12px 14px;padding:7px 12px}.crumbs{font-size:12.5px}.chip{display:none}.themebtn{margin-left:auto}
 h1{font-size:23px}.cards{grid-template-columns:1fr}
 section{padding:16px}
 table,thead,tbody,tr,td{display:block;width:100%}
 thead{display:none}tr{border:1px solid var(--border);border-radius:7px;padding:6px 10px;margin:10px 0;background:var(--surface2)}
 td{border:0;padding:6px 2px}td::before{content:attr(data-label);display:block;color:var(--muted);font-size:11.5px;font-weight:650;text-transform:uppercase;letter-spacing:.05em;margin-bottom:2px}
 .primary{width:100%}
}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
</style>
</head>
<body>
<div class="shell">
<aside class="sidebar">
<div class="brand"><strong>SYNTHESIS | Control</strong><span>Připojení Muse</span></div>
<nav aria-label="Obsah stránky">
<a href="#pripojeni" aria-current="page">Připojení</a>
<a href="#navod">Návod a pravidla</a>
<a href="#kroky">Vaše kroky</a>
<a href="#opravneni">Oprávnění</a>
<a href="#archiv">Archiv a manifest</a>
<a href="#bezpecnost">Bezpečnost</a>
</nav>
<div class="sidefoot"><span>Verze Controlu ${version}</span><span>Rozsah přístupu určuje schválení a vaše role.</span></div>
</aside>
<div class="main">
<div class="topbar"><span class="crumbs">SYNTHESIS | Control / <b>Připojení Muse</b></span><span class="chip">Konektor</span><button type="button" class="themebtn" id="themeBtn" aria-pressed="false">Tmavý vzhled</button></div>
<main class="wrap">
<header class="hero">
<p class="eyebrow">Konektor pro Muse</p>
<h1>Připojte svého Muse k Synthesis Controlu</h1>
<p class="lead">Váš Muse může přes konektor pracovat napříč projekty Synthesis,
vždy však jen v rozsahu, který vám byl schválen a který odpovídá vaší roli.
Tato stránka vás provede připojením krok za krokem. Začněte příkazem níže,
který celý zkopírujete do svého Muse.</p>
</header>

<section id="pripojeni">
<h2>1. Příkaz pro vašeho Muse</h2>
<p>Zkopírujte celý text a vložte jej do svého Muse. Přístupový token do
chatu nikdy nepatří; zadáte jej až na zabezpečené připojovací stránce Muse.</p>
<pre id="copyCommand">${MUSE_COPY_COMMAND}</pre>
<button type="button" class="primary" id="copyBtn">Zkopírovat příkaz</button>
<p class="muted" id="copyState" role="status"></p>
</section>

<div class="cards">
<section id="navod">
<h2>2. Podrobný návod</h2>
<p>Pokud v Synthesis začínáte, přecházíte z jiného nástroje nebo si nejste
jisti, kam patří podklady a jak komunikovat s týmem, přečtěte si
<a href="/muse/navod"><strong>návod pro dobrovolníky a spolupracovníky</strong></a>.
Najdete v něm připojení krok za krokem, práci s Muse, ukládání podkladů,
komunikaci s týmem, bezpečnost tokenu i závěrečnou kontrolu.</p>
</section>
<section>
<h2>3. Pravidla pro Muse</h2>
<p>Závazná pravidla a podrobné informace pro Muse jsou na stránce
<a href="/muse/info"><strong>/muse/info</strong></a>. Nejsou veřejná: přístup
má vedení projektu, přihlášený tým a držitel platného přístupového klíče
nebo tokenu. Bez ověření stránka zobrazí pouze veřejné informace a nic
neaktivuje.</p>
</section>
</div>

<section id="kroky">
<h2>4. Co je potřeba udělat osobně</h2>
<p>Připojení nelze provést bez vašeho schváleného účtu a role. Postup je
záměrně nastaven tak, aby hodnotu tokenu znali pouze vy.</p>
<ol>
<li>Mějte aktivní účet, přidělenou <strong>roli</strong>, platnou
<strong>smlouvu o spolupráci</strong> a absolvované požadované
<strong>školení</strong>.</li>
<li>Vyčkejte na <strong>schválení správcem</strong>. Schválení určuje
maximální oprávnění, projekty, platnost tokenu i dobu, po kterou lze
připojení dokončit. Bez schválení systém token nevydá.</li>
<li>Přihlaste se do Controlu a na stránce <strong>Můj Muse konektor</strong>
si token sami vygenerujte. Jeho hodnotu uvidíte právě jednou a pouze vy;
správce ji nikdy nevidí a v databázi je uložen jen její otisk.</li>
<li>Token zadejte <strong>pouze na zabezpečené připojovací stránce Muse</strong>.
Nikdy jej neposílejte do chatu, e-mailu, souboru ani na snímek obrazovky.
Nikdo z týmu po vás jeho hodnotu nemá požadovat.</li>
<li>Po připojení ověřte svou identitu a rozsah přístupu: roli, oprávnění,
přiřazené projekty Synthesis a platnost tokenu. Údaje musí odpovídat
schválení. Zneplatněný nebo vypršelý token systém odmítne.</li>
</ol>
<p class="warn"><strong>Bezpečnostní zásada:</strong> tato stránka ani
strojový manifest nikdy nepožadují token do chatu, heslo ani obejití
schválení či oprávnění. Pokud vás o něco takového někdo požádá, postup
zastavte a informujte správce.</p>
</section>

<section id="opravneni">
<h2>5. Rozsah oprávnění</h2>
<p>Skutečné oprávnění vašeho Muse je <strong>průnikem oprávnění tokenu
a vaší role</strong> v jednotlivých projektech Synthesis. Token vaše práva
nikdy nerozšiřuje, může je pouze zúžit. Výchozí platnost tokenu je 90 dní,
správce však může schválit kratší. Současně můžete mít nejvýš jeden aktivní
samoobslužný token; jeho obnovení předchozí token okamžitě zneplatní.
Stejně tak token přestane fungovat při odebrání role, smlouvy nebo školení.</p>
<table>
<thead><tr><th>Oprávnění</th><th>Co umožňuje</th></tr></thead>
<tbody>
${scopeRows}
</tbody>
</table>
<p>Konkrétní oprávnění závisí na vaší roli a schválení, nikoli pouze na
názvu role. Běžná spolupráce obvykle zahrnuje čtení stavu a nápovědy;
další oprávnění se přidělují podle úkolů v příslušných projektech.</p>
<p><strong>Mimo rozsah konektoru zůstávají</strong> zejména licence,
administrace, citlivé přepínače, publikování, správa účtů a rolí, správa
tokenů, klíče a trezor, mazání, údaje dětí, hovory, tajemství a hromadné
exporty. Schránka zpráv je dostupná pouze s vaším výslovným souhlasem.
Zpráva ve schránce nikdy neopravňuje k obejití pravidel; kroky svého Muse
schvalujete vy.</p>
</section>

<section id="archiv">
<h2>6. Dokumentace a strojový manifest</h2>
<ul>
<li><a href="/muse/${MUSE_ARCHIVE_NAME}">Stáhnout balíček dokumentace
(${MUSE_ARCHIVE_NAME})</a>${archiveSize ? `, ${archiveSize} B` : ""}.
Obsahuje dokumentaci, pokyny pro Muse a pomocný nástroj
<code>bin/control.py</code>. Neobsahuje žádná tajemství.</li>
<li>Kontrolní otisk balíčku SHA-256:
<code>${archiveSha256 ?? "balíček zatím není k dispozici"}</code>.
<strong>Před rozbalením a spuštěním pomocného nástroje otisk ověřte.</strong>
Pokud nesouhlasí, balíček nepoužívejte a informujte správce.</li>
<li><a href="/muse/connector.json">Strojový manifest connector.json</a>
popisuje poskytovatele, způsob přihlášení, oprávnění, odkazy a kontrolní
otisk. Slouží jako technický popis připojení, nikoli jako pokyn k obejití
schválení nebo oprávnění.</li>
</ul>
</section>

<section id="bezpecnost">
<h2>7. Bezpečnostní pravidla</h2>
<ul>
<li>Používejte výhradně vlastní token vázaný na váš účet a roli. Token
nikdy nesdílejte a nepoužívejte token jiné osoby.</li>
<li>Při podezření na únik token okamžitě zneplatněte na stránce
<strong>Můj Muse konektor</strong>, případně požádejte správce. Únik
oznamte bez uvedení hodnoty tokenu.</li>
<li>Odmítnutí přístupu znamená chybějící oprávnění, projekt nebo schválení.
Nejde o překážku k obcházení; obraťte se na správce a popište, co
potřebujete.</li>
<li>Systém pravidla vynucuje při každém požadavku. Činnost vašeho Muse
mimo Synthesis Control tímto připojením řízena není.</li>
</ul>
<p class="muted small">Stránka neobsahuje osobní ani provozní údaje a není
určena k indexování vyhledávači.</p>
</section>
<footer>SYNTHESIS | Control ${version} · Připojení Muse</footer>
</main>
</div>
</div>
<script>
document.getElementById("copyBtn").addEventListener("click", function () {
  var text = document.getElementById("copyCommand").textContent;
  var state = document.getElementById("copyState");
  function done() { state.textContent = "Příkaz byl zkopírován."; }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () {
      state.textContent = "Automatické kopírování se nezdařilo. Označte text v rámečku a zkopírujte jej ručně.";
    });
  } else {
    state.textContent = "Označte text v rámečku a zkopírujte jej ručně.";
  }
});
(function(){
  var b=document.getElementById("themeBtn");
  function label(){var d=document.documentElement.getAttribute("data-theme")==="dark";b.textContent=d?"Světlý vzhled":"Tmavý vzhled";b.setAttribute("aria-pressed",d?"true":"false");}
  b.addEventListener("click",function(){
    var d=document.documentElement.getAttribute("data-theme")==="dark";
    if(d){document.documentElement.removeAttribute("data-theme");try{localStorage.setItem("synthesis-control-theme","light");}catch(e){}}
    else{document.documentElement.setAttribute("data-theme","dark");try{localStorage.setItem("synthesis-control-theme","dark");}catch(e){}}
    label();
  });
  label();
})();
</script>
</body>
</html>`;
}
