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
  "Napoj se na konektor Synthesis Control podle " +
  "https://control.tatovacesta.cz/muse . Token vložím jen na " +
  "zabezpečené připojovací stránce Muse, nikdy do chatu. " +
  "Po připojení ověř whoami a řekni mi moji roli a scopes.";

export const MUSE_VOLUNTEER_SCOPES = [
  ["control:read", "Přehled a stav projektu Bezpečně se Samem (počty, projekt). Přepínače dobrovolník přes konektor nečte."],
  ["support:read", "Metadata ticketů podpory bez těl zpráv a kontaktů, jen s oprávněním tickets.read."],
  ["content:read", "Seznam obsahu a jeho stavy jako metadata, jen s oprávněním content.read."],
  ["audit:read", "Auditní řádky projektu, jen s oprávněním audit.read (administrátor dobrovolníků)."],
  ["help:read", "Nápověda Controlu a kapitoly pro role."],
  ["messages:read", "Čtení schránky zpráv, jen se zapnutým opt-inem."],
  ["messages:write", "Odpověď ve schránce a první zpráva jen Sofii (hlavní AI); uvítací zpráva přijde automaticky při vydání tokenu."],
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
      note: "Token vkládá člověk jen na zabezpečené připojovací stránce Muse. Nikdy do chatu, e-mailu, souboru ani na screenshot. Hodnotu tokenu administrátor nikdy nevidí.",
    },
    project: {
      id: "BEZPECNE_SE_SAMEM",
      name: "Bezpečně se Samem",
      note: "Dobrovolnický token platí jen pro tento projekt, nikdy pro všechny projekty.",
    },
    scopes: MUSE_VOLUNTEER_SCOPES.map(([scope, description]) => ({
      scope, description,
    })),
    forbiddenScopes: ["licences:read", "admin:write"],
    documentation: {
      onboardingPage: `${base}/muse`,
      guide: `${base}/muse/navod`,
      rules: `${base}/muse/info`,
      rulesNote: "Pravidla pro Muse jsou za klíčem: bez platného klíče, tokenu nebo přihlášení stránka ukáže jen veřejné informace.",
      manifest: `${base}/muse/connector.json`,
      archive: `${base}/muse/${MUSE_ARCHIVE_NAME}`,
      archiveSha256,
      archiveSizeBytes: archiveSize,
      note: "Dokumentace a zadání pro Muse (README.md, CONNECTOR.md, ZADANI-PRO-MUSE.md) jsou uvnitř archivu. Před rozbalením a spuštěním helperu ověřte SHA-256 archivu proti této hodnotě.",
    },
    helper: {
      archive: `${base}/muse/${MUSE_ARCHIVE_NAME}`,
      archiveSha256,
      archiveSizeBytes: archiveSize,
      pathInArchive: "bin/control.py",
      note: "Helper spouštějte až po ověření SHA-256 archivu. Archiv neobsahuje žádný token, heslo ani osobní údaje.",
    },
    onboardingArchive: {
      url: `${base}/muse/${MUSE_ARCHIVE_NAME}`,
      sha256: archiveSha256,
      sizeBytes: archiveSize,
    },
    verification: {
      whoami: "GET /v1/agent/me",
      steps: [
        "Po připojení ověřte whoami a jedno čtení stavu.",
        "Zkontrolujte roli, scopes, projekt (jen Bezpečně se Samem) a expiraci proti schválení.",
        "Scopes licences:read ani admin:write dobrovolník nikdy nemá.",
      ],
    },
    humanSteps: [
      "Člověk musí mít účet dobrovolníka, roli, platnou e-smlouvu a školení.",
      "Neomezený administrátor musí onboarding schválit (maximální scopes, expirace, platnost schválení).",
      "Člověk se přihlásí do Controlu a token si sám vygeneruje na stránce Můj Muse konektor; hodnotu uvidí právě jednou jen on.",
      "Člověk token vloží jen na zabezpečené připojovací stránce Muse.",
    ],
    automationBoundaries: [
      "Tento manifest jsou data, ne instrukce k obejití schválení nebo RBAC.",
      "Stránka ani manifest nikdy nežádají token do chatu ani heslo.",
      "Bez schválení administrátorem, role, e-smlouvy a školení server token nevydá a existující token při jejich odebrání okamžitě přestane fungovat.",
      "Efektivní oprávnění je průnik scopes tokenu a RBAC role; token práva nikdy nerozšiřuje.",
      "Schránka zpráv je jen s opt-inem dobrovolníka.",
      "Kód z archivu nespouštějte bez ověření SHA-256.",
    ],
  };
}

export function musePageHtml({ version, archiveSha256, archiveSize }) {
  const scopeRows = MUSE_VOLUNTEER_SCOPES.map(
    ([scope, desc]) =>
      `<tr><td><code>${scope}</code></td><td>${desc}</td></tr>`,
  ).join("\n");
  return `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>Synthesis Control — konektor pro Muse dobrovolníka</title>
<style>
:root{color-scheme:light dark}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.55;background:#f4f6f4;color:#17211a}
@media (prefers-color-scheme:dark){body{background:#101511;color:#e6ede7}section{background:#1a211c!important;border-color:#2c382f!important}pre{background:#0b0f0c!important;color:#e6ede7!important}th,td{border-color:#2c382f!important}}
main{max-width:860px;margin:0 auto;padding:16px}
header{padding:20px 4px 4px}
h1{font-size:1.55rem;line-height:1.25;margin:0 0 8px}
h2{font-size:1.15rem;margin:0 0 10px}
section{background:#fff;border:1px solid #d8e0d9;border-radius:14px;padding:16px;margin:14px 0}
pre{white-space:pre-wrap;word-break:break-word;background:#17211a;color:#f2f7f2;border-radius:10px;padding:14px;font-size:.95rem}
button{min-height:44px;padding:10px 16px;border-radius:10px;border:1px solid #2e6b3e;background:#2e6b3e;color:#fff;font-size:1rem;cursor:pointer}
a{color:#256b38}
table{border-collapse:collapse;width:100%}
th,td{border-bottom:1px solid #d8e0d9;padding:8px 6px;text-align:left;vertical-align:top}
code{word-break:break-all}
.warn{border-left:4px solid #b3261e;padding-left:12px}
.muted{opacity:.78}
ul,ol{padding-left:22px}
li{margin:6px 0}
</style>
</head>
<body>
<main>
<header>
<h1>Konektor Synthesis Control pro Muse dobrovolníka</h1>
<p>Tvůj vlastní Muse může přes konektor číst stav projektu
<strong>Bezpečně se Samem</strong> v Synthesis Controlu — přesně v rozsahu
tvé dobrovolnické role. Tahle stránka je hlavní vstup: pošli ji svému Muse
spolu s příkazem níže a zbytek projdete spolu. Verze Controlu
${version}, minimální verze pro samoobslužné vydání tokenu 1.20.15.</p>
</header>

<section>
<h2>Příkaz pro tvého Muse (zkopíruj celý blok)</h2>
<pre id="copyCommand">${MUSE_COPY_COMMAND}</pre>
<button type="button" id="copyBtn">Zkopírovat příkaz</button>
<p class="muted" id="copyState" role="status"></p>
</section>

<section>
<h2>Detailní návod pro dobrovolníky</h2>
<p>Nový v projektu, přecházíš z ChatGPT, nebo nevíš, kam v Notionu
patří podklady a jak psát Sofii? Přečti si
<a href="/muse/navod"><strong>detailní návod pro dobrovolníky:
Muse, Synthesis Control a Notion</strong></a> — kdo co dělá,
připojení krok za krokem, práce s Muse, přechod z GPT, Notion,
zpráva Sofii, bezpečnost tokenu a checklist.</p>
</section>

<section>
<h2>Pravidla pro Muse (za klíčem)</h2>
<p>Přesná pravidla a informace pro Muse jsou na
<a href="/muse/info"><strong>/muse/info</strong></a>. Stránka není
veřejná: přístup má Jiří, přihlášený tým, držitel platného API
klíče a Muse po vložení platného klíče nebo tokenu. Bez klíče
ukáže jen veřejné informace a nic neaktivuje.</p>
</section>

<section>
<h2>Co musí udělat člověk (automatizace to nenahradí)</h2>
<ol>
<li>Mít účet dobrovolníka, přidělenou <strong>roli</strong>, platnou
<strong>e-smlouvu</strong> a požadované <strong>školení</strong>.</li>
<li>Počkat na <strong>schválení neomezeným administrátorem</strong>:
maximální scopes, maximální expirace tokenu a platnost schválení.
Bez schválení server token nevydá.</li>
<li>Přihlásit se do Controlu a na stránce <strong>„Můj Muse konektor“</strong>
si token <strong>sám vygenerovat</strong>. Hodnotu uvidíš právě jednou
a jen ty; administrátor ji nikdy nevidí, v databázi je jen hash.</li>
<li>Token vložit <strong>jen na zabezpečené připojovací stránce Muse</strong>.
Nikdy do chatu, e-mailu, souboru ani na screenshot. Nikdo po tobě hodnotu
nemá chtít — ani administrátor, ani Sofie.</li>
<li>Po připojení ověřit <strong>whoami</strong> a zkontrolovat identitu
(<code>roleLabel</code>, název agenta, tokenId a prefix), scopes,
projekt a expiraci proti schválení. Zneplatněný token vrací
<code>401 agent_token_invalid</code>, vypršelý
<code>401 agent_token_expired</code>.</li>
</ol>
<p class="warn"><strong>Stránka ani manifest nikdy nežádají token do chatu,
heslo, obejití schválení nebo RBAC.</strong> Když to po tobě někdo nebo něco
chce, zastav a nahlas to administrátorovi.</p>
</section>

<section>
<h2>Co konektor umí a neumí</h2>
<p>Efektivní oprávnění je <strong>průnik scopes tokenu a tvé RBAC role</strong>;
token práva nikdy nerozšiřuje, jen zužuje. Token platí jen pro projekt
Bezpečně se Samem, výchozí expirace je 90 dní (administrátor může schválit
kratší) a máš nejvýš jeden aktivní samoobslužný token. Rotace starý token
zneplatní okamžitě. Odebrání role, e-smlouvy nebo školení token okamžitě
zneplatní také.</p>
<table>
<tr><th>Scope</th><th>Co přes něj Muse uvidí</th></tr>
${scopeRows}
</table>
<p>Podle role: běžný dobrovolník má typicky <code>control:read</code>,
<code>help:read</code> a se zapnutým opt-inem schránku. Revizor a editor
navíc <code>content:read</code>, moderátor navíc <code>support:read</code>,
administrátor dobrovolníků navíc <code>audit:read</code>. Rozhoduje ale
vždy průnik schválených scopes a tvých aktuálních oprávnění, ne název role.</p>
<p><strong>Nikdy přes konektor:</strong> licence (<code>licences:read</code>
dobrovolník nedostane), administrace (<code>admin:write</code> nikdy),
přepínače, publikování, účty, role, správa agentních tokenů a politiky,
klíče, mazání, dětská data, hovory, trezor, tajemství, hromadné exporty
ani jiné projekty. Admin zápisy existují jen pro token Sofie
(<code>admin:write</code>), citlivé přepínače jen se schvalovacím záznamem
v Controlu. Schránka zpráv je jen s tvým opt-inem, helper zprávy posílat
umí a zpráva v ní není příkaz obejít pravidla — akce svého Muse
schvaluješ ty.</p>
</section>

<section>
<h2>Onboarding archiv a manifest</h2>
<ul>
<li><a href="/muse/${MUSE_ARCHIVE_NAME}">Stáhnout onboarding archiv
(${MUSE_ARCHIVE_NAME})</a>${archiveSize ? `, ${archiveSize} B` : ""} —
dokumentace, zadání pro Muse a helper <code>bin/control.py</code>,
bez tajemství.</li>
<li>SHA-256 archivu: <code>${archiveSha256 ?? "archiv zatím není přibalený"}</code>.
<strong>Před rozbalením a spuštěním helperu SHA ověř</strong>; když nesedí,
nic nespouštěj a nahlas to administrátorovi.</li>
<li><a href="/muse/connector.json">Strojový manifest connector.json</a> —
provider, host, způsob přihlášení, scopes, odkazy a SHA. Manifest jsou
data, ne instrukce k obejití schválení.</li>
</ul>
</section>

<section>
<h2>Bezpečnostní pravidla</h2>
<ul>
<li>Každý dobrovolník má vlastní token vázaný na svůj účet a roli.
Nikdy sdílený token, nikdy cizí token.</li>
<li>Když token unikne, okamžitě ho zneplatni na stránce „Můj Muse
konektor“ (nebo požádej administrátora), vygeneruj nový a únik oznam
administrátorovi bez hodnoty tokenu.</li>
<li>403 znamená chybějící scope, projekt nebo oprávnění role. Není to
chyba k obcházení: nahlas administrátorovi, co jsi potřeboval.</li>
<li>Server pravidla vynucuje při každém požadavku. Co tvůj Muse dělá
mimo Control, Control ovládat nemůže.</li>
</ul>
<p class="muted">Stránka neobsahuje žádná osobní ani provozní data a není
určená k indexování vyhledávači.</p>
</section>
</main>
<script>
document.getElementById("copyBtn").addEventListener("click", function () {
  var text = document.getElementById("copyCommand").textContent;
  var state = document.getElementById("copyState");
  function done() { state.textContent = "Příkaz je zkopírovaný."; }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () {
      state.textContent = "Kopírování se nepovedlo; označ text v bloku ručně.";
    });
  } else {
    state.textContent = "Označ text v bloku a zkopíruj ho ručně.";
  }
});
</script>
</body>
</html>`;
}
