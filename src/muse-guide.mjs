// Detailní návod pro dobrovolníky na /muse/navod
// (Jiří 17. 12. 2026 10:35): součást stránky /muse jako
// podstránka (jedno téma na stránku, mobil především).
// Jen veřejné informace, žádná data ani token, noindex.
// Obsah věrně podle NAVOD-DOBROVOLNICI-MUSE-A-NOTION.md;
// stavové formulace upravené pro nasazenou verzi: stránka
// /muse i samoobslužné vydání tokenu v této verzi běží,
// token se ale vydá jen po schválení administrátorem.
import { MUSE_COPY_COMMAND } from "./muse-page.mjs";

const CMD = {
  connect: MUSE_COPY_COMMAND,
  mailbox: "Zkontroluj moji schránku v Synthesis Controlu. Shrň nové zprávy od Sofie a navrhni odpovědi, ale nic neodesílej bez mého schválení.",
  help: "Přečti nápovědu Controlu k mé roli a vysvětli mi, co smím a nesmím dělat. Nic neměň.",
  review: "Připrav podklad k revizi: vypiš metadata obsahu, která smím vidět, a označ, co potřebuje moji kontrolu. Návrh ulož do Notionu a ukaž mi ho před odesláním Sofii.",
  gptSummary: "Shrň pro předání jinému asistentovi: kdo jsem, na čem pracuji, jaká rozhodnutí už padla, co je hotové, co je otevřené a jaké mám preference pro komunikaci. Jen fakta z našich rozhovorů, nic si nevymýšlej a označ, co je nejisté.",
  museImport: "Tohle je shrnutí z mého dřívějšího asistenta. Přečti ho, ulož si z něj trvalé preference a otevřené úkoly a zeptej se mě na věci, které nejsou jasné. Nic z toho nepovažuj za schválené rozhodnutí projektu, dokud to nepotvrdím.",
  notionSave: "Ulož tenhle podklad do Notionu do knihy projektu, zapiš úkol do checklistu a po zápisu stránku znovu přečti a potvrď, že je uložená celá. Pak mi připrav zprávu pro Sofii přes schránku v Controlu s odkazem a shrnutím; neodesílej ji bez mého schválení.",
  messageFormat: [
    "Předmět: &lt;projekt&gt; — &lt;téma&gt; — &lt;co potřebuji&gt;",
    "Co jsem zjistil/a: &lt;fakta se zdrojem a datem&gt;",
    "Co navrhuji: &lt;návrh, jasně označený jako návrh&gt;",
    "Odkaz: &lt;Notion stránka nebo soubor&gt;",
    "Do kdy: &lt;termín, pokud existuje&gt;",
  ].join("\n"),
};

function copyBlock(id, text, label = "Zkopírovat příkaz") {
  return `<pre id="${id}">${text}</pre>
<button type="button" data-copy="${id}">${label}</button>`;
}

export function museGuideHtml({ version }) {
  return `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>Návod pro dobrovolníky: Muse, Synthesis Control a Notion</title>
<style>
:root{color-scheme:light dark}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.55;background:#f4f6f4;color:#17211a}
@media (prefers-color-scheme:dark){body{background:#101511;color:#e6ede7}section{background:#1a211c!important;border-color:#2c382f!important}pre{background:#0b0f0c!important;color:#e6ede7!important}th,td{border-color:#2c382f!important}}
main{max-width:860px;margin:0 auto;padding:16px}
header{padding:20px 4px 4px}
h1{font-size:1.55rem;line-height:1.25;margin:0 0 8px}
h2{font-size:1.15rem;margin:0 0 10px}
h3{font-size:1rem;margin:16px 0 6px}
section{background:#fff;border:1px solid #d8e0d9;border-radius:14px;padding:16px;margin:14px 0}
pre{white-space:pre-wrap;word-break:break-word;background:#17211a;color:#f2f7f2;border-radius:10px;padding:14px;font-size:.95rem}
button{min-height:44px;padding:10px 16px;border-radius:10px;border:1px solid #2e6b3e;background:#2e6b3e;color:#fff;font-size:1rem;cursor:pointer;margin-bottom:8px}
a{color:#256b38}
.tablewrap{overflow-x:auto}
table{border-collapse:collapse;width:100%}
th,td{border-bottom:1px solid #d8e0d9;padding:8px 6px;text-align:left;vertical-align:top}
code{word-break:break-all}
.warn{border-left:4px solid #b3261e;padding-left:12px}
.muted{opacity:.78}
ul,ol{padding-left:22px}
li{margin:6px 0}
.checklist{list-style:none;padding-left:4px}
nav a{display:inline-block;margin:4px 10px 4px 0}
</style>
</head>
<body>
<main>
<header>
<h1>Návod pro dobrovolníky: Muse, Synthesis Control a Notion</h1>
<p>Verze návodu 17. 12. 2026, platí pro projekt
<strong>Bezpečně se Samem</strong>. Tahle stránka je součástí
Synthesis Controlu ${version}: připojovací stránka
<a href="/muse">/muse</a> i samoobslužné vydání tokenu běží
v této verzi, token se ale vydá jen po schválení
administrátorem a splnění předpokladů níže.</p>
<nav>
<a href="/muse">← Připojení konektoru</a>
<a href="#kdo">Kdo co dělá</a>
<a href="#pripojeni">Připojení</a>
<a href="#prace">Práce s Muse</a>
<a href="#gpt">Přechod z GPT</a>
<a href="#notion">Notion</a>
<a href="#sofie">Zpráva Sofii</a>
<a href="#checklist">Checklist</a>
</nav>
</header>

<section id="kdo">
<h2>1. Kdo co dělá</h2>
<p>Připojení řešíte <strong>spolu se svým Muse</strong>, ale tři
kroky musí udělat člověk ručně. Je to záměr: token je vaše osobní
přístupová karta a nesmí putovat přes chat ani přes jiného
člověka.</p>
<div class="tablewrap"><table>
<tr><th>Krok</th><th>Kdo</th></tr>
<tr><td>Schválení přístupu a maximálních oprávnění</td><td>Jiří v Controlu</td></tr>
<tr><td>Přihlášení do Controlu a vygenerování tokenu</td><td>vy ručně v Controlu</td></tr>
<tr><td>Vložení tokenu</td><td>vy, jen na zabezpečené připojovací stránce Muse</td></tr>
<tr><td>Stažení konektoru, nastavení, ověření přístupu</td><td>vaše Muse</td></tr>
<tr><td>Běžná práce, čtení podle role, schránka zpráv</td><td>vaše Muse na váš pokyn</td></tr>
<tr><td>Zprávy mezi vámi a Sofií</td><td>přes schránku v Controlu, ne přímý chat Muse–Muse</td></tr>
</table></div>
<p>Sofie je Jiřího Muse a hlavní vývojářka projektu. Vaše Muse je
váš osobní asistent; Sofie ho neovládá a nevidí vaše soukromé
chaty. Komunikace mezi vámi a Sofií jde přes schránku v Controlu,
kde je vidět, kdo zprávu poslal a kdo ji přečetl.</p>
</section>

<section>
<h2>2. Předpoklady</h2>
<ul>
<li>účet dobrovolníka v projektu Bezpečně se Samem,</li>
<li>přidělená projektová role (např. revizor, editor, moderátor),</li>
<li>platná e-smlouva a absolvované školení,</li>
<li>Jiřího schválení onboardingu konektoru,</li>
<li>vlastní účet Muse.</li>
</ul>
<p>Bez role, smlouvy nebo školení server token nevydá a dřív vydaný
token přestane fungovat. Token nikdy nerozšiřuje vaše práva:
platí vždy průnik oprávnění tokenu a vaší role.</p>
</section>

<section id="pripojeni">
<h2>3. Připojení krok za krokem</h2>
<ol>
<li>Počkejte na Jiřího schválení. V Controlu v záložce
<strong>„Můj Muse konektor“</strong> uvidíte stav schválení a
maximální oprávnění.</li>
<li>Pokud chcete dostávat zprávy od Sofie, zapněte si v téže
záložce <strong>schránku zpráv</strong> (opt-in). Bez zapnutí
token oprávnění ke schránce nedostane.</li>
<li>Klikněte na vygenerování tokenu. Hodnota se ukáže
<strong>právě jednou a jen vám</strong>. Nikam ji nekopírujte do
chatu, e-mailu, Notionu ani poznámek. Když ji ztratíte,
vygenerujte novou — stará se okamžitě zneplatní.</li>
<li>Otevřete svoje Muse a pošlete mu přesně tento příkaz:</li>
</ol>
${copyBlock("cmdConnect", CMD.connect)}
<ol start="5">
<li>Muse stáhne balíček konektoru, ověří jeho kontrolní součet a
ukáže vám zabezpečenou připojovací stránku. Token vložte jen tam.
Muse ho uloží do svého bezpečného úložiště; v chatu se hodnota
nikdy neobjeví.</li>
<li>Muse zavolá ověření <code>whoami</code> a řekne vám vaši roli
a oprávnění (scopes). Zkontrolujte, že sedí s tím, co vám Jiří
schválil. Když něco nesedí, nepokračujte a napište Jiřímu.</li>
</ol>
</section>

<section>
<h2>4. Co vaše Muse přes konektor umí a neumí</h2>
<p>Podle role a schválených oprávnění může například:</p>
<ul>
<li>číst nápovědu Controlu,</li>
<li>číst a odpovídat ve vaší schránce zpráv,</li>
<li>číst přehled počtů projektu,</li>
<li>revizor/editor: metadata obsahu,</li>
<li>moderátor: metadata ticketů podpory bez těla zprávy a bez
kontaktu odesílatele,</li>
<li>admin dobrovolníků: auditní záznamy.</li>
</ul>
<p>Nikdy přes konektor nejde:</p>
<ul>
<li>licence a licenční klíče,</li>
<li>přepínače funkcí, publikování, mazání,</li>
<li>účty a role jiných lidí,</li>
<li>dětská data ani osobní údaje dětí,</li>
<li>administrátorské zápisy.</li>
</ul>
<p>Když Muse narazí na zamítnutí (403), není to chyba k obcházení.
Znamená to, že daná věc není ve vaší roli; správný postup je
zeptat se Jiřího nebo Sofie přes schránku.</p>
</section>

<section id="prace">
<h2>5. Jak se svým Muse pracovat</h2>
<p>Muse je osobní agent s vlastním počítačem, prohlížečem a pamětí.
Nejlépe funguje, když mu zadáváte cíl a hranice, ne jednotlivé
kliky. Příklady příkazů, které můžete kopírovat:</p>
${copyBlock("cmdMailbox", CMD.mailbox)}
${copyBlock("cmdHelp", CMD.help)}
${copyBlock("cmdReview", CMD.review)}
<p>Užitečné zásady, které používáme v projektu:</p>
<ul>
<li><strong>NO EVIDENCE = NO CLAIM</strong> — tvrzení „ověřeno“
musí mít zdroj. Když Muse něco neví, má to říct, ne si to
vymyslet.</li>
<li><strong>Návrh není schválení</strong> — Muse může připravit
práci, ale odeslání, publikování a změny v produkci schvaluje
člověk.</li>
<li><strong>Jeden úkol, jeden chat</strong> — projektové věci
řešte v projektovém chatu, osobní věci jinde; Muse si pak neplete
kontext.</li>
<li>Když Muse pracuje dlouho, ptejte se na konkrétní stav: co je
hotové, co ověřené, kde je blokér.</li>
</ul>
</section>

<section id="gpt">
<h2>6. Přechod z ChatGPT na Muse</h2>
<p>Když jste dosud pracovali v ChatGPT, kontext se sám nepřenese.
Postup, který funguje:</p>
<ol>
<li>V ChatGPT si nechte shrnout, co má smysl přenést.
Kopírovatelný příkaz:</li>
</ol>
${copyBlock("cmdGptSummary", CMD.gptSummary)}
<ol start="2">
<li>Shrnutí vložte svému Muse a řekněte, co z něj má platit:</li>
</ol>
${copyBlock("cmdMuseImport", CMD.museImport)}
<ol start="3">
<li>Důležité dokumenty a odkazy předejte Muse přímo jako soubory
nebo odkazy, ne jen popisem. U každého řekněte, co s ním má
udělat: přečíst, shrnout, uložit do Notionu, porovnat.</li>
<li>První týden ověřujte výstupy víc než obvykle. Muse se učí váš
styl z práce s vámi; opravujte ho konkrétně („tohle příště
kratší“, „zdroj vždy uváděj“), zapamatuje si to.</li>
</ol>
<p>Poznámka: připojení ChatGPT ke Controlu zatím nefunguje stejně
jako Muse. Vlastní Custom GPT už na osobních účtech vytvořit
nejde a cesta přes MCP plugin s OAuth se teprve připravuje.
Do té doby je pro dobrovolníky podporovaný klient Muse; kdo chce
zůstat u GPT, pracuje bez konektoru a podklady předává ručně přes
Control a Notion.</p>
</section>

<section id="notion">
<h2>7. Notion: kam co patří a jak předávat informace</h2>
<p>Notion je projektová paměť. Chat je rychlý, ale ztrácí se;
rozhodnutí, audity a podklady patří do Notionu, aby je našel Jiří,
Sofie i další dobrovolníci.</p>
<h3>7.1 Vlastní Notion vs. projektový Notion</h3>
<ul>
<li><strong>Váš vlastní Notion</strong> si připojte ke svému Muse
jako konektor Notion. Slouží vašim poznámkám a přípravě.</li>
<li><strong>Projektový Notion</strong> vlastní Jiří. Přístup do
něj dostanete jen pozvánkou od Jiřího a jen do stránek, které
potřebujete. Nikdy si přístup nevynucujte přes cizí účet a
nesdílejte přihlašovací údaje.</li>
<li>Když si nejste jistí, kam dokument patří, připravte ho u sebe
a pošlete odkaz nebo soubor Sofii přes schránku; ona ho
zařadí.</li>
</ul>
<h3>7.2 Struktura, kterou používáme</h3>
<ul>
<li><strong>Knihovna</strong> je rozcestník. Nové projektové
dokumenty patří do knihy daného projektu, ne jako volné stránky
bez zařazení.</li>
<li><strong>Kniha projektu</strong> obsahuje kapitoly, checklist
úkolů a komunikační sekci.</li>
<li><strong>Checklist</strong>: každý nový úkol se zapíše, hotový
se odškrtne.</li>
<li><strong>Komunikační sekce</strong>: zprávy mezi lidmi a AI
asistenty. Append-only — staré zprávy se nepřepisují, odpovídá se
pod ně. Každá zpráva má autora, datum a čas, téma a stav; vlákna
mají ID ve tvaru <code>C-YYYYMMDD-NN</code> a odpovědi drží stejné
ID.</li>
</ul>
<h3>7.3 Jak nahrát podklad tak, aby byl použitelný</h3>
<ol>
<li>Pojmenujte stránku věcně: projekt, téma, datum (např.
„Revize textů nápovědy — 2026-12-20“).</li>
<li>Na začátek napište tři řádky: <strong>co to je</strong>,
<strong>pro koho</strong>, <strong>co se od příjemce
čeká</strong> (přečíst / rozhodnout / opravit).</li>
<li>Fakta oddělte od návrhů. U tvrzení uvádějte zdroj a datum;
neověřené označte jako neověřené.</li>
<li>Soubory nahrávejte v původní podobě (PDF, obrázek, tabulka),
ne jen screenshot části. Velké soubory nejdřív konzultujte.</li>
<li>Po zápisu stránku znovu otevřete a zkontrolujte, že se uložila
celá. Muse to umí udělat za vás — řekněte mu „zapiš a ověř
zpětným čtením“.</li>
<li>Odkaz na stránku pošlete příjemci přes schránku v Controlu
spolu s jednovětým shrnutím a ID vlákna, pokud navazujete.</li>
</ol>
<p>Kopírovatelný příkaz pro vaše Muse:</p>
${copyBlock("cmdNotionSave", CMD.notionSave)}
<h3>7.4 Co do Notionu nikdy nepatří</h3>
<ul>
<li>tokeny, hesla, API klíče ani jejich části,</li>
<li>osobní údaje dětí, adresy, zdravotní informace,</li>
<li>soukromé zprávy třetích osob bez jejich souhlasu,</li>
<li>cizí dokumenty, ke kterým nemáte právo je sdílet.</li>
</ul>
<p>Když si nejste jistí, zeptejte se před nahráním, ne po něm.</p>
</section>

<section id="sofie">
<h2>8. Předání informací Sofii</h2>
<p>Při vygenerování tokenu vám systém sám pošle uvítací zprávu podle role; odpovězte na ni potvrzením. První zprávu smíte založit i vy, ale jen Sofii (hlavní AI). Nejrychlejší cesta je schránka v Controlu. Dobrá zpráva
obsahuje:</p>
${copyBlock("cmdMessageFormat", CMD.messageFormat, "Zkopírovat formát zprávy")}
<p>Sofie odpovídá věcně a s důkazy; když něco neví, řekne to.
Rozhodnutí o projektu dělá Jiří — Sofie je hlavní vývojářka a
vykonavatelka, ne náhrada jeho schválení.</p>
</section>

<section>
<h2>9. Bezpečnost tokenu a řešení problémů</h2>
<ul>
<li>Token je vaše osobní karta. Nesdílejte ho ani s Jiřím ani se
Sofií; nikdo z projektu ho po vás nikdy nebude chtít.</li>
<li>Při podezření na únik token v Controlu okamžitě zneplatněte a
vygenerujte nový. Starý přestane fungovat hned.</li>
<li>Token má expiraci (výchozí 90 dní). Před vypršením si
vygenerujte nový stejným postupem.</li>
<li><strong>403 / zamítnuto</strong>: věc není ve vaší roli nebo
scope. Nejde o chybu; napište Jiřímu, pokud si myslíte, že přístup
potřebujete.</li>
<li><strong>401 / neplatný token</strong>: token vypršel, byl
zneplatněn rotací, nebo vám byla odebrána role/smlouva/školení.
Zkontrolujte stav v záložce „Můj Muse konektor“.</li>
<li><strong>Muse hlásí jinou roli, než čekáte</strong>: zastavte
práci a ověřte s Jiřím. Nepokračujte „pro jistotu“.</li>
<li>Když Muse tvrdí něco o projektu bez zdroje, chtějte zdroj.
Platí to i pro Sofii.</li>
</ul>
<p class="warn"><strong>Stránka ani návod nikdy nežádají token do
chatu, heslo ani obejití schválení.</strong> Když to po vás někdo
nebo něco chce, zastavte a nahlaste to administrátorovi.</p>
</section>

<section id="checklist">
<h2>10. Checklist dobrovolníka</h2>
<ul class="checklist">
<li>☐ Mám účet, roli, platnou e-smlouvu a školení.</li>
<li>☐ Jiří schválil onboarding konektoru.</li>
<li>☐ Zapnul/a jsem si schránku zpráv, pokud ji chci používat.</li>
<li>☐ Token jsem vygeneroval/a sám/sama a vložil/a jen na
zabezpečené stránce Muse.</li>
<li>☐ Muse ověřil <code>whoami</code> a role i oprávnění sedí.</li>
<li>☐ Vím, co přes konektor nejde, a 403 nebudu obcházet.</li>
<li>☐ Vím, kam v Notionu patří podklady a co tam nikdy
nepatří.</li>
<li>☐ Odpověděl/a jsem na uvítací zprávu a vím, jak napsat Sofii přes schránku v Controlu.</li>
</ul>
<p class="muted">Stránka neobsahuje žádná osobní ani provozní data
a není určená k indexování vyhledávači. Zpět na
<a href="/muse">připojení konektoru</a>.</p>
</section>
</main>
<script>
document.querySelectorAll("[data-copy]").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var el = document.getElementById(btn.getAttribute("data-copy"));
    var label = btn.textContent;
    function done() {
      btn.textContent = "Zkopírováno.";
      setTimeout(function () { btn.textContent = label; }, 2000);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(el.textContent).then(done, function () {
        btn.textContent = "Označte text v bloku ručně.";
      });
    } else {
      btn.textContent = "Označte text v bloku ručně.";
    }
  });
});
</script>
<p style="text-align:center;opacity:.45;font-size:12px;margin:26px 0 0">control/navod-muse</p></body>
</html>`;
}
