// Vrácené existující položky registru CTRL-UI (1.22.100,
// cíl 6x PASS): z 221 položek klasifikace
// existujici-k-vraceni se na plné položky převádí jen ty,
// kde funkce prokazatelně existuje v kódu/katalogu nebo
// živém API (helper features 29. 12. 2026). Kde důkaz
// chybí, položka zůstává aliasem v ctrl-ui-aliasy.mjs a
// manifest to pravdivě uvádí (36 aliasů). Přepínače se
// generují z definic v projects-registry.mjs a katalogu
// inventury, ne ručním seznamem bez důkazu. Původní
// rozsahy Táty/Miniher/První pomoci byly nepojmenované;
// mapování ID -> klíč je generované podle seřazeného
// klíče ve vlně 1.22.100 a čeká retest, původní pořadí
// se netvrdí. Stránka položky sama nepřidává zápisové
// tlačítko; fyzické ovládání je v domově, citlivé
// přepnutí drží brána Sofie.
import { PREPARED_PROJECTS, PROPOJENI_FEATURES }
  from "./projects-registry.mjs";

// [číslo ID, název z původního registru část 1, sekce,
// důkaz existence v kódu]
const GLOBALNI_RAM = [[1, "Přeskočit na obsah", "Globální rám", "src/admin.mjs odkaz Přeskočit na obsah"], [2, "SYNTHESIS | Control – logo a verze", "Globální rám", "src/novy-control.mjs brand SYNTHESIS | Control + verze"], [3, "Kontext: Globální prostředí", "Globální rám", "src/novy-control.mjs kontext Globální prostředí / projekt"], [4, "Přehled 49", "Globální rám", "src/novy-control.mjs vstup Přehled"], [5, "Projekty", "Globální rám", "src/novy-control.mjs vstup Projekty"], [6, "Práce", "Globální rám", "src/novy-control.mjs vstup Práce"], [7, "Lidé a AI", "Globální rám", "src/novy-control.mjs vstup Lidé a AI"], [8, "Více", "Globální rám", "src/novy-control.mjs vstup Více"], [11, "Obnovit stav", "Globální rám", "src/admin.mjs tlačítko Obnovit stav"], [13, "Odhlásit se", "Globální rám", "src/admin.mjs Odhlásit se"], [15, "Hledat funkci, projekt, úkol, člověka… Ctrl K", "Globální rám", "src/novy-control.mjs hledání Ctrl+K"], [16, "Pro lidi [pressed]", "Globální rám", "src/novy-control.mjs přepínač PRO LIDI"], [17, "Pro AI", "Globální rám", "src/novy-control.mjs přepínač PRO AI"], [18, "Globální prostředí", "Globální rám", "src/admin.mjs Globální prostředí"], [19, "Brána: otevřená", "Globální rám", "src/novy-control.mjs čip Aktivní brána"], [21, "SA, e-mail Jiřího, majitel / neomezený admin", "Globální rám", "src/admin.mjs profilová pilulka"], [22, "PROD · verze / Agentní API: běží", "Globální rám", "src/admin.mjs PROD/verze/Agentní API"], [23, "Přepnout projekt: Globální prostředí", "Globální rám", "src/admin.mjs projectSwitcherBtn"], [24, "Potvrzený stav načten 14:11:58", "Globální rám", "src/admin.mjs Potvrzený stav načten"], [26, "Přehled a oznámení / Úvod", "Přehled", "src/novy-control.mjs Přehled"], [34, "Více — všechny moduly, 49 čeká", "Přehled", "src/novy-control.mjs karta Více"], [35, "Přehled a oznámení, 49 vyžaduje pozornost", "Přehled", "src/novy-control.mjs Přehled a oznámení"], [38, "Citlivá funkce… detail je uvnitř projektu", "Přehled", "src/novy-control.mjs položky vyžadující pozornost"], [39, "Stav služeb, 1 ok", "Přehled", "src/novy-control.mjs Stav služeb"], [40, "Poslední aktivita (agentní zápisy)", "Přehled", "src/novy-control.mjs Poslední aktivita"], [43, "Všechny projekty / Veřejný rozcestník", "Projekty", "src/novy-control.mjs Projekty + src/admin.mjs Veřejný rozcestník"], [44, "Hledat projekt", "Projekty", "src/admin.mjs Hledat projekt"], [45, "Vše / vyžaduje pozornost / bez připojení aj.", "Projekty", "src/admin.mjs filtr projektů"], [46, "17 projektů", "Projekty", "src/novy-control.mjs souhrn projektů"], [49, "Další / předchozí", "Projekty", "src/novy-control.mjs stránkování PAGE_CARDS"], [50, "Otevřít projekt (17×)", "Projekty", "src/novy-control.mjs Otevřít projekt"], [61, "20 záznamů, veřejných 8, vidět 7, skrytých 12, ručních 3", "Veřejný rozcestník", "src/admin.mjs directoryBox souhrn rozcestníku"], [62, "záznamy projektů a ruční záznamy", "Veřejný rozcestník", "src/admin.mjs karty rozcestníku"], [63, "Vidět / Skrytý", "Veřejný rozcestník", "src/admin.mjs directoryVisibility Viditelnost"], [64, "Veřejný / Interní", "Veřejný rozcestník", "src/admin.mjs directoryVisibility Veřejně aktivní/Interní"], [65, "Upravit", "Veřejný rozcestník", "src/admin.mjs Upravit záznam rozcestníku"], [66, "Nový záznam", "Veřejný rozcestník", "src/admin.mjs directoryForm Nový záznam"], [67, "název, URL, popis, stav", "Veřejný rozcestník", "src/admin.mjs directoryForm pole název/URL/popis/stav"], [68, "Vytvořit záznam", "Veřejný rozcestník", "src/admin.mjs Uložit záznam"], [69, "ruční záznam (3)", "Veřejný rozcestník", "src/admin.mjs štítek ruční záznam"], [70, "skrytý (12)", "Veřejný rozcestník", "src/admin.mjs štítek skrytý"], [71, "interní", "Veřejný rozcestník", "src/admin.mjs štítek interní"], [73, "jednokliková změna veřejnosti", "Veřejný rozcestník", "src/admin.mjs změna viditelnosti s confirm:true"], [75, "Schránka, Oprávnění, Schopnosti, Opt-in, Automat, Filtry", "Práce a schránka", "src/admin.mjs sekce schránky"], [76, "Nový úkol", "Práce a schránka", "src/novy-control.mjs + Nový úkol"], [77, "Pro lidi / Pro AI 164", "Práce a schránka", "src/novy-control.mjs Pro lidi/Pro AI počty"], [79, "BLOKÉR 8, BĚŽÍ 10, ČEKÁ 2, NOVÝ 52, ČEKÁ NA ČLOVĚKA 1, HOTOVO 1, VOLNÉ 52, PŘEVZATÉ 10,…", "Práce a schránka", "src/admin.mjs čítače schránky"], [80, "Oprávnění schránky", "Práce a schránka", "src/admin.mjs Oprávnění ke schránce"], [81, "15 osob × vidí/řídí; text „vidí obě“", "Práce a schránka", "src/admin.mjs mailboxPerm checkboxy vidí/řídí"], [82, "Schopnosti kolegů", "Práce a schránka", "src/admin.mjs Schopnosti kolegů"], [83, "Opt-in schránky", "Práce a schránka", "src/admin.mjs Opt-in schránky dobrovolníka"], [84, "Automat", "Práce a schránka", "src/admin.mjs záložka Automat"], [85, "blokéry automatu", "Práce a schránka", "src/admin.mjs položky Automatu"], [86, "Filtry", "Práce a schránka", "src/admin.mjs záložka Filtry"], [87, "stav, osoba, projekt, hledání", "Práce a schránka", "src/admin.mjs agentMessagesSearch/agentTaskStateFilter"], [92, "detail úkolu", "Práce a schránka", "src/novy-control.mjs renderMessage detail úkolu"], [93, "Agenti a konektory / Admin účty / Připravujeme (SiD a adresář)", "Lidé a AI", "src/novy-control.mjs Lidé a AI záložky"], [94, "Nový agentní token", "Lidé a AI", "src/admin.mjs agentTokenForm"], [95, "název, rozsah, role, platnost", "Lidé a AI", "src/admin.mjs agentTokenForm pole"], [96, "Vytvořit token", "Lidé a AI", "src/admin.mjs Vytvořit agentní token"], [97, "aktivní tokeny vč. hostitel, sofie a dalších 6", "Lidé a AI", "src/admin.mjs seznam tokenů"], [100, "až 1 rok", "Lidé a AI", "src/admin.mjs agentTokenExpiry platnost"], [101, "odvolaný", "Lidé a AI", "src/admin.mjs filtr stavu tokenů revoked"], [102, "Odvolat token", "Lidé a AI", "src/admin.mjs Odvolat token"], [103, "poslední použití…", "Lidé a AI", "src/admin.mjs poslední použití tokenu"], [104, "vč. majitele, sofie-test@example.com a dalších 5", "Admin účty", "src/admin.mjs seznam admin účtů"], [108, "1 účet omezený na vybrané projekty", "Admin účty", "src/admin.mjs omezený účet na vybrané projekty"], [110, "Rozcestník modulů / Nastavení / Nápověda", "Více", "src/novy-control.mjs Více rozcestník"], [113, "Můj profil → Nastavení", "Nápověda", "src/admin.mjs Můj profil"], [114, "Hledat v nápovědě", "Nápověda", "src/admin.mjs helpSearch Hledat v nápovědě"], [116, "Rejstřík", "Nápověda", "src/help.mjs Rejstřík"], [117, "Vzhled: Tmavý", "Nápověda", "src/admin.mjs Vzhled"], [118, "Hustota", "Nápověda", "src/admin.mjs densityPref Hustota"], [119, "Co je nového", "Nápověda", "src/admin.mjs Co je nového"], [121, "Hledat v Controlu, pole + výsledky", "Dialogy", "src/novy-control.mjs dialog Ctrl+K"], [123, "Zavřít (×)", "Dialogy", "src/novy-control.mjs Zavřít dialog"], [124, "Escape", "Dialogy", "src/novy-control.mjs Escape zavírá dialog"], [125, "seznam projektů + Globální prostředí", "Dialogy", "src/admin.mjs nabídka přepínače projektu"], [127, "Globální prostředí (aktuální)", "Dialogy", "src/admin.mjs Globální prostředí v nabídce"], [128, "Escape", "Dialogy", "src/admin.mjs Escape zavírá nabídku"]];

// Formuláře a filtry: [ID, název, sekce, projekt, důkaz]
const FORMULARE = [
[338,"Pole URL formuláře rozcestníku","Veřejný rozcestník",null,"src/admin.mjs directoryUrl"],
[339,"Pole popis formuláře rozcestníku","Veřejný rozcestník",null,"src/admin.mjs directoryDescriptionCs/Sk"],
[340,"Pole pořadí formuláře rozcestníku","Veřejný rozcestník",null,"src/admin.mjs directorySortOrder"],
[341,"Pole kategorie formuláře rozcestníku","Veřejný rozcestník",null,"src/admin.mjs directoryCategory"],
[342,"Pole ikona formuláře rozcestníku","Veřejný rozcestník",null,"src/admin.mjs directoryIcon"],
[343,"Pole barva formuláře rozcestníku","Veřejný rozcestník",null,"src/admin.mjs directoryAccent"],
[344,"Pole viditelnost formuláře rozcestníku","Veřejný rozcestník",null,"src/admin.mjs directoryVisibility"],
[351,"Vytvořit záznam rozcestníku (Uložit záznam)","Veřejný rozcestník",null,"src/admin.mjs directorySaveBtn Uložit záznam"],
[414,"Filtr schránky: stav","Práce a schránka",null,"src/admin.mjs agentTaskStateFilter"],
[417,"Filtr schránky: hledání","Práce a schránka",null,"src/admin.mjs agentMessagesSearch"],
[451,"Pole název formuláře tokenu","Konektor a agentní tokeny",null,"src/admin.mjs agentTokenName"],
[452,"Pole rozsah formuláře tokenu (projekty a práva)","Konektor a agentní tokeny",null,"src/admin.mjs Projekty tokenu + práva z role"],
[453,"Pole role formuláře tokenu","Konektor a agentní tokeny",null,"src/admin.mjs agentTokenRole"],
[454,"Pole platnost formuláře tokenu (expirace)","Konektor a agentní tokeny",null,"src/admin.mjs agentTokenExpiry"],
[455,"Vytvořit agentní token","Konektor a agentní tokeny",null,"src/admin.mjs agentTokenCreateBtn"],
[525,"Hledání v nápovědě","Nápověda",null,"src/admin.mjs helpSearch"],
[527,"Hustota zobrazení","Nápověda",null,"src/admin.mjs densityPref"],
[528,"Co je nového (changelog)","Nápověda",null,"src/admin.mjs Co je nového + src/help.mjs CHANGELOG"],
[565,"Hledat v administraci projektu","Táta má právo – přehled","TATA_MA_PRAVO","src/admin.mjs projectAdminSearch"],
[1246,"Formulář pozvání: jméno","Bezpečně se Samem – lidé a registrace","BEZPECNE_SE_SAMEM","src/admin.mjs volunteerFromProjectForm vfpName"],
[1247,"Formulář pozvání: e-mail","Bezpečně se Samem – lidé a registrace","BEZPECNE_SE_SAMEM","src/admin.mjs volunteerFromProjectForm vfpEmail"],
[1248,"Formulář pozvání: role / druh osoby","Bezpečně se Samem – lidé a registrace","BEZPECNE_SE_SAMEM","src/admin.mjs volunteerFromProjectForm vfpKind"],
[1250,"Formulář pozvání: pozvat / převzít z registrace","Bezpečně se Samem – lidé a registrace","BEZPECNE_SE_SAMEM","src/admin.mjs submit Převzít z registrace projektu"],
];

const propojeniByKey = new Map(
  PROPOJENI_FEATURES.map((f) => [f.key, f]));
function featureName(f) {
  return f?.name?.cs || f?.name || f?.key || "";
}
function switchItem(idNum, project, section, key, name,
  evidence) {
  return {
    id: "CTRL-UI-" + String(idNum).padStart(4, "0"),
    title: `Přepínač ${name} (${key})`,
    section, project,
    control: "Fyzické ovládání: přepínač funkce " + key +
      " v detailu projektu / administraci projektu; " +
      "stránka položky má odkaz do domova a ověření " +
      "endpointu, citlivé přepnutí je brána Sofie",
    gate: "citlivy-prepinac",
    evidence,
  };
}
function sortedSwitches(startId, project, section,
  features, evidence) {
  return [...features]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((f, i) => switchItem(startId + i, project,
      section, f.key, featureName(f), evidence));
}

// Táta má právo: 14 přepínačů, počet sedí s živým API
// (helper features TATA_MA_PRAVO 29. 12. 2026) i
// katalogem inventury (TATA_MA_PRAVO:<klíč>).
const TATA_SPECIFIC = [
  ["aiAssistant", "AI asistent portálu (Gemini)"],
  ["coparent", "CoParent – společná péče"],
  ["legalGuide", "Právní průvodce"],
  ["registry", "Registr odborníků a poraden"],
  ["sofieChat", "Chat se Sofií"],
  ["volunteering", "Dobrovolníci"],
].map(([key, name]) => ({ key, name: { cs: name } }));
const tataFeatures = [...TATA_SPECIFIC,
  ...PROPOJENI_FEATURES];

// Samovy minihry: definice z PREPARED_PROJECTS
// (SAMOVY_MINIHY) + licence/služby z propojení = 49,
// počet sedí s živým API.
const minihry = PREPARED_PROJECTS
  .find((p) => p.productId === "SAMOVY_MINIHY");
const minihryFeatures = [...(minihry?.features || []),
  propojeniByKey.get("licenceControl"),
  propojeniByKey.get("sluzbySynthesis")].filter(Boolean);

// První pomoc: seedPropojeni výslovně jen 4 přepínače,
// živé API PRVNI_POMOC_SE_SAMEM potvrzuje 4; zbylých 6
// původních ID zůstává alias bez důkazu.
const prvniPomocFeatures = PROPOJENI_FEATURES.filter((f) =>
  ["statistics", "feedback", "licenceControl",
    "sluzbySynthesis"].includes(f.key));

// Pojmenované přepínače Bezpečně a Matematiky:
// ID -> klíč podle původního názvu; klíč doložený
// živým API features daného projektu 29. 12. 2026.
const POJMENOVANE = [
[682,"BEZPECNE_SE_SAMEM","Bezpečně se Samem – přepínače funkcí","sync","Synchronizace"],
[683,"BEZPECNE_SE_SAMEM","Bezpečně se Samem – přepínače funkcí","extendedSync","Rozšířená synchronizace"],
[685,"BEZPECNE_SE_SAMEM","Bezpečně se Samem – přepínače funkcí","statistics","Anonymní statistiky"],
[686,"BEZPECNE_SE_SAMEM","Bezpečně se Samem – přepínače funkcí","synthesisIdProfiles","Sdílené profily"],
[687,"BEZPECNE_SE_SAMEM","Bezpečně se Samem – přepínače funkcí","synthesisId","Společný účet"],
[688,"BEZPECNE_SE_SAMEM","Bezpečně se Samem – přepínače funkcí","vault","Trezor dokumentů"],
[691,"BEZPECNE_SE_SAMEM","Bezpečně se Samem – přepínače funkcí","feedback","Zpětná vazba"],
[692,"BEZPECNE_SE_SAMEM","Bezpečně se Samem – přepínače funkcí","registration","Registrace"],
[693,"BEZPECNE_SE_SAMEM","Bezpečně se Samem – přepínače funkcí","safetyExit","Bezpečnostní východ"],
[1381,"MATEMATIKA_SE_SAMEM","Matematika se Samem – přepínače funkcí","crossAppUnlock","Odemykání"],
[1382,"MATEMATIKA_SE_SAMEM","Matematika se Samem – přepínače funkcí","sync","Synchronizace"],
[1383,"MATEMATIKA_SE_SAMEM","Matematika se Samem – přepínače funkcí","synthesisIdProfiles","Sdílené profily a nastavení"],
[1384,"MATEMATIKA_SE_SAMEM","Matematika se Samem – přepínače funkcí","synthesisId","Společný profil"],
[1385,"MATEMATIKA_SE_SAMEM","Matematika se Samem – přepínače funkcí","registration","Registrace"],
[1386,"MATEMATIKA_SE_SAMEM","Matematika se Samem – přepínače funkcí","feedback","Zpětná vazba"],
];

export const CTRL_UI_RETURNED = [
  ...GLOBALNI_RAM.map(([n, title, section, evidence]) => ({
    id: "CTRL-UI-" + String(n).padStart(4, "0"),
    title, section, project: null,
    control: "Fyzické ovládání v domově prvku " +
      "(nový Control / administrace) + odkaz do domova " +
      "a ověření endpointu na vlastní stránce položky",
    gate: null, evidence,
  })),
  ...FORMULARE.map(([n, title, section, project,
    evidence]) => ({
    id: "CTRL-UI-" + String(n).padStart(4, "0"),
    title, section, project,
    control: "Fyzické ovládání: pole/tlačítko formuláře " +
      "v administraci (domov) + odkaz do domova a " +
      "ověření endpointu na vlastní stránce položky; " +
      "žádné nové zápisové tlačítko bez gate",
    gate: null, evidence,
  })),
  ...sortedSwitches(574, "TATA_MA_PRAVO",
    "Táta má právo – přepínače funkcí", tataFeatures,
    "katalog inventury TATA_MA_PRAVO:<klíč> + živé API " +
    "features 14 přepínačů 29. 12. 2026; mapování " +
    "ID->klíč generované podle seřazeného klíče, čeká retest"),
  ...POJMENOVANE.map(([n, project, section, key, name]) =>
    switchItem(n, project, section, key, name,
      "původní pojmenovaný přepínač + živé API features " +
      project + " klíč " + key + " 29. 12. 2026")),
  ...sortedSwitches(1869, "PRVNI_POMOC_SE_SAMEM",
    "První pomoc se Samem – přepínače funkcí",
    prvniPomocFeatures,
    "src/projects-registry.mjs seedPropojeni filtr 4 " +
    "přepínačů + živé API features 4; mapování ID->klíč " +
    "generované podle seřazeného klíče, čeká retest"),
  ...sortedSwitches(2095, "SAMOVY_MINIHY",
    "Samovy minihry – přepínače funkcí", minihryFeatures,
    "src/projects-registry.mjs PREPARED_PROJECTS " +
    "SAMOVY_MINIHY + propojení; živé API features 49 " +
    "přepínačů 29. 12. 2026; mapování ID->klíč " +
    "generované podle seřazeného klíče, čeká retest"),
];
export const CTRL_UI_RETURNED_IDS =
  CTRL_UI_RETURNED.map((i) => i.id);
