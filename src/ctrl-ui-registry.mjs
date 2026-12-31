// Registr CTRL-UI (Jiří 29. 12. 2026 14:37): každá položka
// registru má vlastní endpoint stabilní podle ID, vlastní
// fyzické ovládání v UI, umístění podle sekce a projektu
// (projektové uvnitř projektu s viditelným názvem, globální
// v globálním prostředí bez konkrétního projektu) a vlastní
// stránku s vlastní adresou. Žádné kilometr dlouhé stránky:
// katalog je rozcestník, položka má svoji stránku.
//
// V této vlně (1.22.88, vlny oprav 0–3) jsou tu položky,
// které se opravovaly, plus katalog. Zbytek z 3 422 položek
// se doplňuje po vlnách; katalog to pravdivě přiznává a
// netvrdí úplnost. Stav položky není důkaz živého retestu.

import { katalogInventury } from "./registr-inventura.mjs";
import { CTRL_UI_ALIAS_RANGES } from "./ctrl-ui-aliasy.mjs";
import { CTRL_UI_RETURNED } from "./ctrl-ui-vracene.mjs";

export const CTRL_UI_TOTAL = 3422;
// Měřitelný práh délky stránky (Bára NEOK): přehled je
// rozcestník, na jedné stránce nejvýš 15 položek a obsah
// nejvýš 3 obrazovky mobilu; víc = stránkování nebo vlastní
// stránky položek.
export const CTRL_UI_PAGE_LIMIT = {
  maxItemsPerPage: 15, maxMobileScreens: 3,
  rule: "nejvýš 15 položek a 3 obrazovky mobilu na stránku",
};
// Brána před vlnou 0: záloha a rollback ověřené předem,
// jinak se vlna 0 nespouští. Tajemství, mazání, role a
// citlivé přepínače drží Sofie; Karel (GPT) a Bára (Gemini)
// mají jen poradní roli bez RBAC přístupu k tajemstvím,
// mazání a penězům, odpovědnost nese Sofie a tým.
export const CTRL_UI_GOVERNANCE = {
  backupGateBeforeWave0: true,
  backupGate: "Před vlnou 0 ověřit zálohu a cestu zpět " +
    "(rollback); bez toho se vlna 0 nespouští.",
  gatesHeldBy: "Sofie",
  advisors: [
    { name: "Karel (GPT)", role: "poradní, bez RBAC přístupu" },
    { name: "Bára (Gemini)", role: "poradní, bez RBAC přístupu" },
  ],
  advisorsExcludedFrom: ["tajemství", "mazání", "peníze"],
  accountable: "Sofie a tým",
  // Karel NEOK: RBAC vynucuje server u každé operace,
  // skryté tlačítko v UI není RBAC. Tokeny a citlivé
  // přepínače jen s auditem, izolace projektů se ověřuje
  // negativními testy (cizí projekt = odmítnutí).
  serverRbacEveryOperation: true,
  hiddenButtonIsNotRbac: true,
  auditRequired: ["tokeny", "citlivé přepínače", "role"],
  projectIsolationNegativeTests: true,
  apiContract: "jeden jednotný parametrizovaný kontrakt " +
    "podle CTRL-UI ID, ne 3 422 různých endpointů",
  orderNote: "Duplicity se řeší před počty: nejdřív jeden " +
    "zdroj a deduplikace, pak teprve počítání.",
};


// Gate metadata (1.22.97, REGISTR-NAVRH.md oddíl 4):
// deterministická pravidla metoda + klíčová slova cesty a
// popisu, pořadí podle závažnosti. Žádná zápisová ani
// citlivá položka nesmí mít gate=null; čtecí bez citlivého
// slova gate nemá. Gate se vynucuje na serveru u operace,
// tady je metadata kontraktu položky.
export const CTRL_UI_GATE_LABELS = {
  "tajemstvi": "tajemství (jen majitel čte, Sofie zapisuje)",
  "mazani-dat": "mazání dat (brána Sofie, záloha)",
  "role-a-opravneni": "role a oprávnění (jen Sofie/Jiří)",
  "penize": "peníze / licence (brána Sofie)",
  "citlivy-prepinac": "citlivý přepínač (schvalovací záznam)",
  "zapis-audit": "zápis s auditem (serverové RBAC + audit)",
};
const GATE_RULES = [
  ["tajemstvi", /trezor|vault|secret|tajemstv|heslo|password|api[-_ ]?klic|api[-_ ]?key|pristupov.*klic/i],
  ["mazani-dat", /delete|smaz|mazani|archiv|purge|wipe|odstran/i],
  ["role-a-opravneni", /role|rbac|opravneni|permission|token|ucet|ucty|account|volunteer|dobrovolnik|pozvank|invite/i],
  ["penize", /platb|payment|cenik|predplatne|licenc|invoice|faktur|penize/i],
  ["citlivy-prepinac", /feature|prepinac|toggle|viditelnost|verejn|public|publish|publik|zapnout|vypnout/i],
];
const WRITE_VERBS =
  /vytvor|uprav|edit|odesl|uloz|nastav|zapis|pridat|pridej|schval|potvrd|import|export|nahrat|upload|spust|aktivuj|pozastav/i;
const fold = (v) => String(v ?? "").toLowerCase()
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function ctrlUiGateFor(method, path, text = "") {
  const m = String(method || "").toUpperCase();
  const hay = fold(`${path || ""} ${text || ""}`);
  if (m === "DELETE") return "mazani-dat";
  for (const [gate, re] of GATE_RULES) {
    if (re.test(hay)) return gate;
  }
  if (m && m !== "GET" && m !== "HEAD") return "zapis-audit";
  if (!m && WRITE_VERBS.test(hay)) return "zapis-audit";
  return null;
}
const GATE_ALIASES = {
  "role a oprávnění": "role-a-opravneni",
  "mazání dat": "mazani-dat",
  "citlivý přepínač": "citlivy-prepinac",
};

// Domov funkce: skutečný odkaz ze stránky položky tam, kde
// funkce žije a ovládá se (FakeDone audit 1.22.97: stránka
// položky má skutečné ovládání, ne jen text).
const PLATFORM_HOME = {
  MAIL: ["/admin#lide/schranka", "Schránka kolegů v administraci"],
  CHAT: ["/chat", "SYNTHESIS | Chat"],
  CONTROL: ["/novy/", "Nový Control"],
  DASHBOARD: ["/admin", "Administrace Controlu (Dashboard)"],
  STATUS: ["/admin", "Administrace Controlu (Status)"],
  SOUBORY: ["/admin", "Administrace Controlu (Soubory)"],
  SID: ["/admin", "Administrace Controlu (SiD účet)"],
};
const SECTION_HOME = [
  [/prehled|uvod|horni lista|globalni ram|navigace/i, "/novy/#prehled", "Přehled nového Controlu"],
  [/projekt/i, "/novy/#projekty", "Projekty nového Controlu"],
  [/prace|schranka|fronta/i, "/novy/#prace/schranka", "Práce a schránka nového Controlu"],
  [/vice|registr|nastaveni|napoveda/i, "/novy/#vice", "Více v novém Controlu"],
  [/lide|persony|admin ucty|tokeny|konektor/i, "/novy/#lide", "Lidé a AI nového Controlu"],
  [/rozcestnik/i, "/admin#projekty/rozcestnik",
    "Veřejný rozcestník v administraci"],
  [/support/i, "/admin", "Fronta supportu v administraci"],
  // R-04 (1.22.100): homepage je veřejný kořen /, přihlášení
  // žije v administraci; dřív obojí generické /novy/.
  [/verejny koren/i, "/", "Veřejná homepage Controlu"],
  [/prihlaseni/i, "/admin", "Přihlášení do administrace"],
];
export function ctrlUiHomeFor(project, section, domov = "") {
  if (project && PLATFORM_HOME[project]) {
    const [url, label] = PLATFORM_HOME[project];
    return { homeUrl: url, homeLabel: label };
  }
  if (project) {
    return { homeUrl: `/novy/#projekty/${project}`,
      homeLabel: `Detail projektu ${project} v novém Controlu` };
  }
  const hay = fold(`${section || ""} ${domov || ""}`);
  for (const [re, url, label] of SECTION_HOME) {
    if (re.test(hay)) return { homeUrl: url, homeLabel: label };
  }
  return { homeUrl: "/novy/", homeLabel: "Nový Control" };
}

// Typ položky: "ui-only" (jen ovládání v UI, endpoint vrací
// popis), "read-only" (endpoint jen čte) nebo "redirect"
// (odkaz na vlastní stránku funkce). Endpoint je jeden
// parametrizovaný podle ID, ne 3 422 samostatných rout.
// Globální a projektové adresy jsou oddělené.
const item = (id, title, wave, section, project, control,
  status, gate = null, type = "read-only") => {
  // Sentinel "zadna" (R-04 1.22.100): položka bez přepínače
  // ani změny rolí nesmí dostat falešnou gate z klíčových slov.
  const gateCode = gate === "zadna" ? null :
    GATE_ALIASES[gate] || gate ||
    ctrlUiGateFor("", "", `${title} ${section} ${control}`);
  const home = ctrlUiHomeFor(project, section);
  const statusText = /retest|NOT_VERIFIED/i.test(status)
    ? status : status + ", čeká retest";
  return {
  id,
  title,
  wave,
  section,
  project, // null = globální prostředí, žádný projekt
  context: project ? "project" : "global",
  type,
  control,
  page: project
    ? `/registr-ui/projekt/${project}/${id}/`
    : `/registr-ui/globalni/${id}/`,
  endpoint: project
    ? `/v1/admin/ctrl-ui-registry/projekt/${project}/${id}`
    : `/v1/admin/ctrl-ui-registry/globalni/${id}`,
  endpointPattern: project
    ? "/v1/admin/ctrl-ui-registry/projekt/:project/:id"
    : "/v1/admin/ctrl-ui-registry/globalni/:id",
  status: statusText,
  gate: gateCode,
  gateLabel: gateCode ? CTRL_UI_GATE_LABELS[gateCode] : null,
  write: Boolean(gateCode),
  homeUrl: home.homeUrl,
  homeLabel: home.homeLabel,
  rbac: "server (skryté tlačítko není RBAC)",
  audit: gateCode ? "povinný audit operace" : "podle operace",
  isolationTest: project
    ? "negativní test: cizí projekt nesmí položku vidět ani měnit"
    : "negativní test: projektový rozsah nesmí globální položku měnit",
  acceptance: ["endpoint", "ovládání", "správná sekce",
    "vlastní stránka", "odkaz z registru",
    "test endpointu i ovládání", "serverové RBAC",
    "negativní test izolace projektů"],
  };
};

export const CTRL_UI_ITEMS = [
  // Vlna 0: bezpečnost a přístup (jen označení, brána Sofie)
  item("CTRL-UI-0098", "Tokeny: rozsah všechny projekty",
    0, "Konektor a agentní tokeny", null,
    "Varovný odznak u tokenu s rozsahem všechny projekty",
    "označeno v 1.22.88, omezení rozsahu čeká na bránu",
    "role a oprávnění"),
  item("CTRL-UI-0099", "Tokeny bez role (hostitel, sofie)",
    0, "Konektor a agentní tokeny", null,
    "Odznak „bez role“ u tokenu bez role",
    "označeno v 1.22.88, přiřazení role čeká na bránu",
    "role a oprávnění"),
  item("CTRL-UI-0105", "Admin účty: 6 ze 7 všechny projekty",
    0, "Admin účty", null,
    "Odznak plného rozsahu u účtu",
    "označeno v 1.22.88, omezení čeká na bránu",
    "role a oprávnění"),
  item("CTRL-UI-0106",
    "Testovací účet v produkci (jen označit, nemazat)",
    0, "Admin účty", null,
    "Odznak „testovací účet – v produkci, nemazat bez brány“",
    "označeno v 1.22.88, nemazáno", "mazání dat"),
  item("CTRL-UI-0107", "Uložit oprávnění trvale aktivní",
    0, "Admin účty", null,
    "Tlačítko Uložit aktivní až po změně rozsahu",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-0283",
    "Přepínače veřejného rozcestníku bez potvrzení",
    0, "Veřejný rozcestník", null,
    "Potvrzení před změnou viditelnosti i veřejného stavu, " +
    "zápis do auditu",
    "opraveno v 1.22.88, domov rozcestníku opraven " +
    "v 1.22.100, čeká retest", "citlivý přepínač"),
  item("CTRL-UI-1486",
    "Testovací support tickety v produkci (jen označit)",
    0, "Support", "MATEMATIKA_SE_SAMEM",
    "Štítek „testovací ticket – nemazat bez brány“",
    "označeno v 1.22.88, nemazáno", "mazání dat"),

  // Vlna 1: navigace a slepé vstupy
  item("CTRL-UI-0111", "Více (globální prostředí) prázdné",
    1, "Více", null,
    "Rozcestník modulů se vykreslí při vstupu přes Více",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-0112", "Nastavení prázdné",
    1, "Nastavení", null,
    "Profil a části nastavení se vykreslí při vstupu",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-0120", "Registr chybí v globálním prostředí",
    1, "Více", null,
    "Modul Registr ve Více a záznam v hledání",
    "opraveno v 1.22.88, čeká retest", null, "redirect"),
  item("CTRL-UI-0129", "Karet projektů 19 při souhrnu 17",
    1, "Projekty", null,
    "Karty i souhrn z jednoho zdroje, počet sedí",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-0130", "Otevřít projekt na kartě nereaguje",
    1, "Projekty", null,
    "Tlačítko Otevřít projekt otevře projekt",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-0148", "Historie z auditu se nenačte",
    1, "Detail projektu", null,
    "Historie s časovým limitem a tlačítkem Zkusit znovu",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-0662",
    "Přepínač projektu označuje Globální prostředí jako aktuální",
    1, "Přepínač projektu", "BEZPECNE_SE_SAMEM",
    "Aktuální je jen skutečný kontext (projekt, ne globální)",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-1378", "Příběh se Samem nejde otevřít",
    1, "Projekty", "PRIBEH_SE_SAMEM",
    "Karta i přepínač projekt otevřou",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-1379", "Táto, neblbni nejde otevřít",
    1, "Projekty", "TATO_NEBLBNI",
    "Karta i přepínač projekt otevřou",
    "opraveno v 1.22.88, čeká retest"),

  // Vlna 2: zastaralé UI a data
  item("CTRL-UI-0681",
    "Při přepnutí projektu zůstávají data předchozího",
    2, "Přepnutí projektu", null,
    "Projektové panely se vyčistí a ukážou načítání nového",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-1380", "Nadpis Čtení nad Matematikou",
    2, "Přehled projektu", "MATEMATIKA_SE_SAMEM",
    "Nadpis vždy patří aktuálnímu projektu",
    "opraveno v 1.22.88, čeká retest"),

  // Vlna 3: počty a pravda dat
  item("CTRL-UI-0032", "Počty úkolů nesedí (72/164/170)",
    3, "Práce a schránka", null,
    "Každý počet má pojmenovaný rozsah a definici",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-0036", "Duplicita oznámení (Čeká na tebe)",
    3, "Přehled", null,
    "Jeden seznam, položky s názvem projektu a důvodem",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-0037",
    "Duplicita oznámení (Oznámení a čekající schválení)",
    3, "Přehled", null,
    "Sloučeno do jednoho seznamu, druhý jen odkazuje",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-0167",
    "Citlivá funkce bez názvu projektu v oznámeních",
    3, "Přehled", null,
    "Popisek položky obsahuje název projektu",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-0601", "Táta: 18 304 otevřených úkolů",
    3, "Statistiky", "TATA_MA_PRAVO",
    "Otevřené úkoly = otevřená vlákna projektu, ne zprávy",
    "opraveno v 1.22.88, čeká retest"),
  item("CTRL-UI-0735",
    "Stránky webu Bezpečně: 39 názvů dvakrát",
    3, "Stránky webu", "BEZPECNE_SE_SAMEM",
    "Jedna karta na název s odznaky CZ/SK, data se nemažou",
    "opraveno v 1.22.88, čeká retest"),
  // Vlna 6 (1.22.92): nálezy živého ověření 1.22.90
  item("CTRL-UI-7001", "Záblesk zástupné identity JŠ Profil",
    6, "Horní lišta", null,
    "Profilové pilulky skryté jako skeleton do načtení účtu",
    "opraveno v 1.22.92, čeká retest"),
  item("CTRL-UI-7002", "Nejednotná výchozí záložka Přehledu",
    6, "Přehled", null,
    "Jedna výchozí záložka Přehled a oznámení všude",
    "opraveno v 1.22.92, čeká retest"),
  item("CTRL-UI-7003", "Registr proti Katalog, hledání zakázané",
    6, "Více", null,
    "Jeden název Registr všude a povolené hledání v registru",
    "opraveno v 1.22.92, čeká retest", null, "redirect"),
  item("CTRL-UI-7004", "Schránka práce proti Schránka kolegů",
    6, "Práce", null,
    "Jeden název Schránka kolegů všude",
    "opraveno v 1.22.92, čeká retest"),
  // Vlny 4–5 (1.22.93, Sofie vlastní cestou, dodávka
  // Kláry vln 4–5 ve schránce nebyla): položky mají
  // endpoint podle ID, ovládání v registru a vlastní
  // stránku; oprava UI se netvrdí, čeká na Kláru a retest.
  // Vlna 4: duplicity a úklid
  item("CTRL-UI-0009", "Schránka kolegů duplicitně v menu",
    4, "Hlavní menu", null,
    "Jeden vstup Schránka kolegů, ostatní jen odkaz",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0010", "Nápověda duplicitně v menu a Více",
    4, "Hlavní menu", null,
    "Jeden domov Nápovědy ve Více, menu jen odkazuje",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0027", "Druhá profilová pilulka, nečitelný e-mail",
    4, "Úvod", null,
    "Jedna profilová pilulka s čitelným kontrastem",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0047", "Karty projektů duplicitní s tabulkou",
    4, "Projekty", null,
    "Jeden pohled na projekty, druhý jen přepínač pohledu",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0048", "Tabulka projektů opakuje karty",
    4, "Projekty", null,
    "Tabulka jako přepínač téhož seznamu, ne druhý seznam",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0072", "Formulář Nový záznam trvale rozbalený",
    4, "Veřejný rozcestník", null,
    "Formulář sbalený za tlačítko Nový záznam",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0216", "Oznámení duplicitně podruhé (49 položek)",
    4, "Přehled", null,
    "Jeden seznam oznámení, druhý jen odkaz na něj",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0337", "Formulář rozcestníku: pole název",
    4, "Veřejný rozcestník", null,
    "Pole název uvnitř sbaleného formuláře záznamu",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0429", "Odvolané tokeny v hlavním seznamu",
    4, "Konektor a agentní tokeny", null,
    "Odvolané tokeny v archivu, aktivní zvlášť, nic se nemaže",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5",
    "role a oprávnění"),
  item("CTRL-UI-0529", "Dlaždice připravujeme: Kolébka",
    4, "Úvod", "SYNTHESIS_KOLEBKA",
    "Připravované projekty mimo hlavní dlaždice, jen odkaz",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0813", "Stránky webu Bezpečně: akce Upravit",
    4, "Stránky webu", "BEZPECNE_SE_SAMEM",
    "Upravit u jedné karty názvu s odznaky CZ/SK",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-1047", "Stránky webu Bezpečně: smazat/archivovat",
    4, "Stránky webu", "BEZPECNE_SE_SAMEM",
    "Archivace jen s potvrzením a bránou, data se nemažou",
    "zařazeno v 1.22.93, mazání drží brána Sofie",
    "mazání dat"),
  // Vlna 5: čitelnost a drobné UI
  item("CTRL-UI-0012", "Přepínač vzhledu hlásí opačný stav",
    5, "Horní lišta", null,
    "Popisek přepínače odpovídá skutečnému vzhledu",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0014", "Zpět na vstup v Práci nenaviguje",
    5, "Práce", null,
    "Tlačítko Zpět vede na vstup Práce",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0020", "Centrum oznámení vede na Úvod",
    5, "Horní lišta", null,
    "Klik otevře oznámení a zvýrazní Přehled",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0025", "ID stránky neodpovídá hashi",
    5, "Patička", null,
    "ID stránky shodné s adresou sekce",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0031", "Osm dlaždic připravujeme v popředí",
    5, "Úvod", null,
    "Připravované služby sbalené pod rozcestník",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0042", "Zbytkové záložky Nápovědy po návratu",
    5, "Navigace", null,
    "Navigace vyčistí záložky předchozí sekce",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0052", "Štítek vyžaduje pozornost bez důvodu",
    5, "Projekty", null,
    "Štítek s důvodem a dalším krokem projektu",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0056", "Prázdné popisy karet projektů",
    5, "Projekty", null,
    "Každá karta projektu má krátký popis",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0060", "Chybí důvod pozornosti a další krok",
    5, "Projekty", null,
    "U projektu důvod a tlačítko dalšího kroku",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0078", "Prázdný stav vedle čítačů schránky",
    5, "Práce a schránka", null,
    "Rozsah čítačů vysvětlený u prázdného stavu",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0138", "Překlep SAMOVY_MINIHY v kódu projektu",
    5, "Projekty", "SAMOVY_MINIHY",
    "Zobrazený kód SAMOVY_MINIHRY, alias starého kódu",
    "zařazeno v 1.22.93, přejmenování kódu čeká bránu"),
  item("CTRL-UI-0406", "Automat: bílý text na bílém pozadí",
    5, "Práce a schránka", null,
    "Čitelný kontrast řádků automatu v obou tématech",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-0526", "Nápověda: vzhled Tmavý nesoulad",
    5, "Nápověda", null,
    "Stav vzhledu v nápovědě shodný s přepínačem",
    "zařazeno v 1.22.93, oprava UI čeká Kláru vlny 4–5"),
  item("CTRL-UI-7005", "Občasná 502 /registr/ a těžký katalog",
    5, "Více", null,
    "Lehčí katalog, detail zvlášť, opakování při 502",
    "opraveno v 1.22.93, čeká retest Tomáše"),
  item("CTRL-UI-7006", "Homepage bez indikace přihlášení",
    5, "Veřejný kořen", null,
    "Přihlášen jako a tlačítko Odhlásit na homepage",
    "opraveno v 1.22.93, domov a gate opraveny " +
    "v 1.22.100, čeká retest Tomáše", "zadna"),
  item("CTRL-UI-7007", "Dotykové cíle pod 44 px",
    5, "Celý Control", null,
    "Tlačítka, vstupy, přepínače a checkbox řádky " +
    "nejméně 44 px na výšku; čeká měření na zařízení",
    "CSS dotykových cílů dorovnáno v 1.22.100, " +
    "čeká retest Tomáše", "zadna"),
  item("CTRL-UI-7008", "Fronta vykreslí 2484 prvků najednou",
    5, "Fronta úkolů", null,
    "Vykreslení po 50 s tlačítkem Zobrazit dalších",
    "opraveno v 1.22.93, čeká retest Tomáše"),
  item("CTRL-UI-7009",
    "Přihlášení visí / ERR_CONNECTION_ABORTED při nasazení",
    5, "Přihlášení", null,
    "Graceful shutdown serveru a opakování přihlášení " +
    "při přerušeném spojení (admin, volunteer, web-admin, chat)",
    "opraveno v 1.22.94, domov a gate opraveny " +
    "v 1.22.100, čeká retest Tomáše", "zadna"),
  // Pilot tahání úkolů z Lojzy (Jiří 29. 12. 2026 20:28)
  item("CTRL-UI-7010", "Fronta Lojzy pro tahání úkolů",
    8, "Práce", null,
    "Krátká stránka fronty v novém Controlu, priorita " +
    "se stárnutím, endpoint GET /v1/agent/lojza/queue",
    "pilot nasazený, čeká retest kolegů", "zadna"),
  item("CTRL-UI-7011", "Další úkol z fronty Lojzy",
    8, "Práce", null,
    "Atomické převzetí s fencingem a balíčkem pro Muse, " +
    "endpoint POST /v1/agent/lojza/next, limit 1 hlavní a 2 malé",
    "pilot nasazený, čeká retest kolegů", "zadna"),
  item("CTRL-UI-7012", "Návrat úkolu do fronty Lojzy",
    8, "Práce", null,
    "Návrat jen s povinnou poznámkou o stavu, starý " +
    "držitel po expiraci zámku nesmí úkol uzavřít",
    "pilot nasazený, čeká retest kolegů", "zadna"),
  item("CTRL-UI-7013",
    "Registr balíčků práce AI a celý balíčkový proces",
    8, "Více", null,
    "Stránka /balicky/, detail balíčku vlastní adresa, " +
    "endpoint /v1/admin/pravidla/balicky, manifest, stavy " +
    "PREVZATO až DUKAZ nebo VRACENO",
    "postaveno ve vlně balíčkového procesu, čeká retest",
    "zadna"),
  // Stažení kódu v administraci (Jiří 29. 12. 2026 20:34)
  item("CTRL-UI-7014", "Stažení kódu projektu nebo služby",
    8, "Více", null,
    "Vlastní stránka /novy/#stazeni-kodu, balík celého " +
    "kódu přesně živé verze tar.gz i zip se SHA-256, " +
    "manifestem, návodem a nasazovacím skriptem, " +
    "endpoint GET /v1/admin/code-download, RBAC majitel " +
    "a Sofie, kolegové podle role",
    "nasazeno v 1.22.107, čeká retest kolegů", "zadna"),
  // Async integrita zálohy (C04, vlna 1.22.112)
  item("CTRL-UI-7015", "Integrita zálohy jako úloha na pozadí",
    8, "Více", null,
    "Vlastní stránka /zaloha-integrita/ s tlačítkem " +
    "Spustit kontrolu nejnovější zálohy a stavem úloh, " +
    "endpointy GET/POST /v1/admin/pravidla/zaloha-integrita, " +
    "dlouhý backupReport mimo cestu nasazení, výsledek " +
    "strukturovaně do deployEvidence balíčku",
    "nasazeno v 1.22.115, karta viditelná ve Více a tmavá stránka, čeká retest kolegů", "zadna"),
  // Gate-approval a řídicí čtení (dávka B, 1.22.118)
  item("CTRL-UI-7016", "Schválení brány balíčku práce",
    8, "Více", null,
    "Detail balíčku /balicky/<id>/ ukazuje gateApprovalRequired, " +
    "kategorie a gateApprovedBy/At; endpoint POST " +
    "/v1/admin/pravidla/balicky/<id>/gate-approval jen " +
    "Sofie/Klára/majitel, přechod BRANA/BALIK bez " +
    "schválení 403, hlídač bez schválení nepovyšuje, " +
    "evaluateDeployGate důvod gate_approval_chybi",
    "postaveno v 1.22.118 dávka B, čeká retest kolegů",
    "role a oprávnění"),
  item("CTRL-UI-7017",
    "Řídicí čtecí cesty mimo projektový rozsah",
    8, "Více", null,
    "Omezená session i omezený agentní token přes zrcadlo " +
    "dostanou na řídicí cesty (pravidla/balíčky, cockpit, " +
    "motor, lojza, provoz, statistiky, fronta, účty, " +
    "tokeny, trezor, RBAC, master-registry) 403 " +
    "ridici_cesta_mimo_rozsah; vlastní projekt dál čte, " +
    "plný tým/majitel/Sofie/Klára/Nela podle RBAC",
    "postaveno v 1.22.118 dávka B (B-17/B-18/B-39), čeká retest",
    "role a oprávnění"),
  // Trezor audit agentne (1.22.119)
  item("CTRL-UI-7018", "Audit trezoru přes agentní API",
    8, "Více", null,
    "Endpoint GET /v1/agent/trezor/audit jen přísná Sofie " +
    "(hlavní AI + admin:write), jen metadata auditu a " +
    "počty mimo osobní část, žádná hodnota; ovládání " +
    "helper trezor-audit a stránka položky v registru, " +
    "domov funkce trezor /trezor/",
    "postaveno v 1.22.119, čeká retest kolegů",
    "tajemstvi"),
  // Agentni trezor endpointy (1.22.120): helper prikazy
  // trezor-health/create/metadata/rotate/archive, jen
  // prisna Sofie + admin:write, write-only, osobni cast
  // zakazana, domov funkce trezor /trezor/.
  item("CTRL-UI-7019", "Zdraví záznamu trezoru přes agentní API",
    8, "Více", null,
    "Endpoint GET /v1/agent/trezor/health?name= jen přísná " +
    "Sofie (hlavní AI + admin:write), jen metadata shodných " +
    "záznamů mimo osobní část, žádná hodnota; ovládání " +
    "helper trezor-health a stránka položky v registru, " +
    "domov funkce trezor /trezor/",
    "postaveno v 1.22.120, čeká retest kolegů",
    "tajemstvi"),
  item("CTRL-UI-7020", "Zápis do trezoru přes agentní API",
    8, "Více", null,
    "Endpoint POST /v1/agent/trezor jen přísná Sofie " +
    "(hlavní AI + admin:write), write-only hodnota se nikdy " +
    "nevrací ani neloguje, osobní část zakázaná, ven jen " +
    "metadata; ovládání helper trezor-create a stránka " +
    "položky v registru, domov funkce trezor /trezor/",
    "postaveno v 1.22.120, čeká retest kolegů",
    "tajemstvi"),
  item("CTRL-UI-7021", "Metadata záznamu trezoru přes agentní API",
    8, "Více", null,
    "Endpoint PATCH /v1/agent/trezor/<id> jen přísná Sofie " +
    "(hlavní AI + admin:write), jen metadata mimo osobní " +
    "část, hodnota se nemění ani nevrací; ovládání helper " +
    "trezor-metadata a stránka položky v registru, domov " +
    "funkce trezor /trezor/",
    "postaveno v 1.22.120, čeká retest kolegů",
    "tajemstvi"),
  item("CTRL-UI-7022", "Rotace záznamu trezoru přes agentní API",
    8, "Více", null,
    "Endpoint POST /v1/agent/trezor/<id>/rotate jen přísná " +
    "Sofie (hlavní AI + admin:write), write-only nová " +
    "hodnota se nikdy nevrací ani neloguje, osobní část " +
    "zakázaná; ovládání helper trezor-rotate a stránka " +
    "položky v registru, domov funkce trezor /trezor/",
    "postaveno v 1.22.120, čeká retest kolegů",
    "tajemstvi"),
  item("CTRL-UI-7023", "Archivace záznamu trezoru přes agentní API",
    8, "Více", null,
    "Endpoint POST /v1/agent/trezor/<id>/archive jen přísná " +
    "Sofie (hlavní AI + admin:write), záznam se revokuje a " +
    "hodnota smaže, osobní část zakázaná, ven jen metadata; " +
    "ovládání helper trezor-archive a stránka položky " +
    "v registru, domov funkce trezor /trezor/",
    "postaveno v 1.22.120, čeká retest kolegů",
    "tajemstvi"),
  // Stažení a náhled balíčku (Jiří 30. 12. 2026 10:03)
  item("CTRL-UI-7024", "Stažení artefaktu balíčku práce",
    8, "Více", null,
    "Detail balíčku /balicky/<id>/ má tlačítko Stáhnout " +
    "balíček, endpoint GET /v1/admin/pravidla/balicky/" +
    "<id>/stazeni vydá tar.gz z úložiště balicky/ jen " +
    "když SHA-256 sedí s registrem, RBAC majitel, Sofie, " +
    "Klára a Nela podle role a hostitelský nasazovač, " +
    "tester a omezený účet 403",
    "postaveno ve vlně po 1.22.128, čeká retest kolegů",
    "role a oprávnění"),
  item("CTRL-UI-7025", "Náhled balíčku práce",
    8, "Více", null,
    "Detail balíčku /balicky/<id>/ ukazuje náhled: " +
    "manifest, seznam souborů s velikostmi a SHA-256, " +
    "dostupnost artefaktu a stav procesu, endpoint GET " +
    "/v1/admin/pravidla/balicky/<id>/nahled, obsah " +
    "souborů se nevrací a tajemství se nerozbalují",
    "postaveno ve vlně po 1.22.128, čeká retest kolegů",
    "zadna"),
  // Pravidla pro AI podle publika (Jiří 30. 12. 2026)
  item("CTRL-UI-7026", "Stránka pravidel pro Muse",
    8, "Více", null,
    "Stránka tatovacesta.cz/AIpravidla/muse i " +
    "/pravidla-muse/ v Controlu: pravidla pro Sofii, " +
    "Kláru, Nelu a Tomáše nad týmž registrem jako " +
    "/pravidla/, hledání a filtr role, projekt a " +
    "situace, každé pravidlo vlastní adresa " +
    "/AIpravidla/muse/<id>, cíle aspoň 44 px, " +
    "tmavý i světlý režim",
    "postaveno v 1.22.132, čeká retest kolegů",
    "zadna"),
  item("CTRL-UI-7027", "Stránka pravidel pro ostatní AI",
    8, "Více", null,
    "Stránka tatovacesta.cz/AIpravidla/oai i " +
    "/pravidla-oai/ v Controlu: pravidla pro GPT, " +
    "Gemini a další AI s API nebo konektorem, role, " +
    "formát verdiktu PASS, OK S NÁLEZY a NEOK, " +
    "nálezy P0 až P3, žádná tajemství, nenasazují " +
    "a neautorizují nasazení, každé pravidlo vlastní " +
    "adresa /AIpravidla/oai/<id>",
    "postaveno v 1.22.132, čeká retest kolegů",
    "zadna"),
  item("CTRL-UI-7028", "Agentní endpointy pravidel podle publika",
    8, "Více", null,
    "Endpointy GET /v1/agent/pravidla-muse a GET " +
    "/v1/agent/pravidla-oai s detailem /<id> a " +
    "filtrem role, projekt, situace a q, aby si " +
    "každá Muse i ostatní AI před úkolem i zprávou " +
    "pravidla strojově načetla; tým a externí AI " +
    "celý pohled, dobrovolník a omezený token jen " +
    "pravidla pro všechny, cizí token 401",
    "postaveno v 1.22.132, čeká retest kolegů",
    "zadna"),
  // Kopie balicku pro AI (Jiri 30. 12. 2026 12:34-12:36)
  item("CTRL-UI-7029", "Kopie balíčku pro GPT a Gemini",
    8, "Více", null,
    "Detail balíčku /balicky/<id>/ má Kopírovat pro GPT " +
    "a Stáhnout pro Gemini (md), endpoint GET " +
    "/v1/admin/pravidla/balicky/<id>/kopie-pro-ai " +
    "(?meta=1 odhad velikosti a počtu částí, ?cast=N " +
    "část pod 100 000 znaků s hlavičkou a SHA celku, " +
    "?format=md jeden soubor bez dělení), co nejkratší " +
    "strojový formát: manifest, diffy změněných souborů " +
    "proti základní verzi, důkazy podstatné řádky, " +
    "nezměněné a binární jen jméno velikost SHA, " +
    "citlivé jméno nikdy obsah, RBAC majitel Sofie " +
    "Klára Nela podle role, tester a omezený 403",
    "postaveno v 1.22.136, čeká retest kolegů",
    "role a oprávnění"),

  // Agentní parita nových funkcí (1.22.138)
  item("CTRL-UI-7030", "Kód v chatu jako karta agentně",
    8, "Více", null,
    "Helper chat-code a POST zprávy s code " +
    "{language,filename,code}: karta kopírovat/stáhnout/" +
    "otestovat, příloha soubor, code/codeBlocks v " +
    "odpovědi, ne holý text; RBAC místnosti",
    "postaveno v 1.22.138, čeká retest kolegů", "zadna"),
  item("CTRL-UI-7031", "Test kódu agentně",
    8, "Více", null,
    "POST /v1/agent/chat/code-test a helper " +
    "chat-code-test nad týmž sandboxem jako " +
    "/v1/chat/code-test; RBAC místnosti, audit metadata",
    "postaveno v 1.22.138, čeká retest kolegů", "zadna"),
  item("CTRL-UI-7032", "Swipe odpověď agentně",
    8, "Více", null,
    "Helper chat-send --reply-to posílá replyTo; " +
    "server citaci ověří v téže místnosti a neplatnou " +
    "vrátí 400 reply_to_not_found místo tichého zahození",
    "postaveno v 1.22.138, čeká retest kolegů", "zadna"),
  item("CTRL-UI-7033", "Schránka a chat jedno jádro agentně",
    8, "Více", null,
    "Helper communication --view both --q --offset " +
    "--limit; admin i agent endpoint offset/q/both " +
    "nezahazují, RBAC soukromého podle tokenu",
    "postaveno v 1.22.138, čeká retest kolegů", "zadna"),
  item("CTRL-UI-7034", "Profil AI avatar a persona agentně",
    8, "Více", null,
    "GET /v1/agent/users/{id} vrací avatar/avatarUrl, " +
    "photos 1-3 a persona {role,povaha,ritualy,aiLabel} " +
    "pro Sofii, Kláru, Tomáše a Nelu; helper profile",
    "postaveno v 1.22.138, čeká retest kolegů", "zadna"),
  item("CTRL-UI-7035", "Rozhodnutí bran agentně",
    8, "Více", null,
    "GET/POST /v1/agent/gate-decisions[/{id}] a helper " +
    "gate-decisions/gate-decision/gate-decide; Sofie " +
    "vždy, Klára mimo citlivé, ostatní jen vlastní čtení",
    "postaveno v 1.22.138, čeká retest kolegů",
    "role a oprávnění"),
  item("CTRL-UI-7036", "Helper manifest z Controlu",
    8, "Více", null,
    "GET /v1/agent/helper/manifest a /control.py z " +
    "bundled helperu se SHA-256; helper 1.9.20 se " +
    "aktualizuje z Controlu i ze storage",
    "postaveno v 1.22.138, čeká retest kolegů", "zadna"),
  item("CTRL-UI-7037", "Vlastní účet agentně bez přepínání cizího",
    8, "Více", null,
    "GET /v1/agent/account a POST /account/verify jen " +
    "vlastní účet tokenu; cizí 403 " +
    "account_switch_forbidden, helper account/" +
    "account-verify; dvě místnosti beze změny",
    "postaveno v 1.22.138, čeká retest kolegů",
    "role a oprávnění"),
  // Publisher pro SYNTHESIS CMS (1.22.139)
  item("CTRL-UI-7038", "Založení Publisher jobu agentně",
    8, "Více", null,
    "POST /v1/agent/publisher-queue a helper " +
    "publisher-create: aktér z tokenu, tělo aktéra " +
    "neurčuje, RBAC větve Sofie/Klára main, Tomáš/Nela " +
    "vlastní prefix, strojová brána, bez schvalovacích karet",
    "postaveno v 1.22.139, čeká retest kolegů",
    "role a oprávnění"),
  item("CTRL-UI-7039", "Vykonání Publisher push backendem",
    8, "Více", null,
    "POST /v1/agent/publisher-queue/{id}/vykonat a helper " +
    "publisher-execute: artefakt balicky/, SHA-256, jen " +
    "soubory manifestu, GitHub token jen z trezoru uvnitř " +
    "backendu, force nikdy, zpětné čtení větve",
    "postaveno v 1.22.139, čeká retest kolegů",
    "tajemství"),
  item("CTRL-UI-7040", "Artefakt Publisher jobu pro hostitele",
    8, "Více", null,
    "GET /v1/agent/publisher-queue/{id}/artefakt: jen " +
    "artefakt konkrétního jobu se SHA kontrolou, Sofie, " +
    "Klára a hostitel bez storage:read, cizí 403",
    "postaveno v 1.22.139, čeká retest kolegů",
    "role a oprávnění"),
  item("CTRL-UI-7041", "Znovu zařazení Publisher jobu",
    8, "Více", null,
    "POST /v1/agent/publisher-queue/{id}/znovu a helper " +
    "publisher-requeue: selhaný/čekající job zpět do " +
    "fronty bez duplicity, hotový/běžící 409, Sofie/Klára",
    "postaveno v 1.22.139, čeká retest kolegů", "zadna"),
  // CRUD pravidel (Jiří 30. 12. 2026, 1.22.143)
  item("CTRL-UI-7042", "Přidat pravidlo z Controlu",
    8, "Více", null,
    "Formulář Přidat pravidlo na /pravidla/ a endpointy " +
    "POST /v1/admin/pravidla i POST " +
    "/v1/agent/pravidla-muse a /pravidla-oai nad jedním " +
    "společným registrem, helper pravidla-add; Jiří, " +
    "Sofie a Klára, duplicita 409, tajemství odmítnuto",
    "postaveno v 1.22.143, čeká retest kolegů",
    "role a oprávnění"),
  item("CTRL-UI-7043", "Editovat pravidlo z Controlu",
    8, "Více", null,
    "Tlačítko Editovat u pravidla na /pravidla/ a " +
    "PATCH /v1/admin/pravidla/<id> i PATCH " +
    "/v1/agent/pravidla-muse/<id> a /pravidla-oai/<id>, " +
    "helper pravidla-edit, expectedVersion proti " +
    "přepisu, verze pravidla i rulesVersion roste",
    "postaveno v 1.22.143, čeká retest kolegů",
    "role a oprávnění"),
  item("CTRL-UI-7044", "Smazat pravidlo s potvrzením",
    8, "Více", null,
    "Tlačítko Smazat na /pravidla/ s potvrzením a " +
    "důvodem, DELETE /v1/admin/pravidla/<id> i DELETE " +
    "/v1/agent/pravidla-muse/<id> a /pravidla-oai/<id> " +
    "s confirm:true, helper pravidla-delete --yes; " +
    "jen Jiří a Sofie (brána mazání), Klára 403, " +
    "měkké smazání seed nevzkřísí",
    "postaveno v 1.22.143, čeká retest kolegů",
    "mazání dat"),
  item("CTRL-UI-7045", "Archiv verzí pravidel a helper",
    8, "Více", null,
    "Archiv verzí na /pravidla/ a GET " +
    "/v1/admin/pravidla/<id>/verze i GET " +
    "/v1/agent/pravidla-muse/<id>/verze, každá mutace " +
    "archivuje předchozí podobu s aktérem a důvodem, " +
    "helper pravidla-list/add/edit/delete",
    "postaveno v 1.22.143, čeká retest kolegů",
    "zadna"),
  // SSH/API dostavba Cockpitu (1.22.143, audit)
  item("CTRL-UI-7046", "Souborové akce Cockpitu po chuncích",
    8, "Více", null,
    "Akce file-list/stat/read/write/delete přes POST " +
    "/v1/admin/cockpit/akce a agentní zrcadlo, UI sekce " +
    "Soubory na /cockpit, helper cockpit-file-*: chunk " +
    "2048 B se SHA-256 chunku i celku, jen kořeny " +
    "/home /var /opt /srv (čtení i /etc), citlivé " +
    "soubory a symlinky ven z kořene odmítnuté, mazání " +
    "jen soubor s opsáním cesty",
    "postaveno v 1.22.143, čeká retest kolegů",
    "mazani"),
  item("CTRL-UI-7047", "Ruční rollback nasazení ze zálohy",
    8, "Více", null,
    "Akce rollback-list a deploy-rollback v Cockpitu " +
    "(UI Aktualizace, helper cockpit-rollback-list a " +
    "cockpit-deploy-rollback): zálohy zaloha-* s meta, " +
    "vrácení compose a image služby, před-rollback " +
    "záloha, health kontrola a při nezdravém health " +
    "návrat původního compose, databáze beze změny, " +
    "potvrzení opsáním názvu zálohy",
    "postaveno v 1.22.143, čeká retest kolegů",
    "bezpecnostni nalez"),
  item("CTRL-UI-7048", "SSH správa: sshd, relace a veřejné klíče",
    8, "Více", null,
    "Akce ssh-status/sessions/session-kill/keys-list/" +
    "key-add/key-remove/config-get/config-set v " +
    "Cockpitu (UI sekce SSH, helper cockpit-ssh-*): " +
    "účinné parametry sshd, host klíče jen otisky, " +
    "relace a ukončení jen SSH procesu, veřejné klíče " +
    "jen otisk a komentář, přidání/odebrání se zálohou " +
    "authorized_keys, parametry jen whitelist přes " +
    "drop-in s sshd -t, reload a ověřením účinnosti, " +
    "jinak návrat zpět",
    "postaveno v 1.22.143, čeká retest kolegů",
    "role a oprávnění"),
  item("CTRL-UI-7049", "Fail2ban a opsání cíle u destruktivních akcí",
    8, "Více", null,
    "Akce fail2ban-status/ban/unban/set v Cockpitu " +
    "(UI sekce SSH, helper cockpit-fail2ban-*): jail, " +
    "zabanované IP, parametry maxretry/findtime/bantime " +
    "za běhu se zpětným čtením. Všechny destruktivní " +
    "akce Cockpitu nově vyžadují confirmTarget opsaný " +
    "přesně podle cíle, ne jen zaškrtnutí, v UI, " +
    "helperu i na serveru",
    "postaveno v 1.22.143, čeká retest kolegů",
    "bezpecnostni nalez"),
  item("CTRL-UI-7050",
    "Ping přes síť Muse za Jiřího zprávu v chatu",
    8, "Více", null,
    "Jiřího zpráva do spolecne nebo technicke-zalezitosti " +
    "v deliverChatMessage založí pending ping v " +
    "chat_muse_pings Kláře, Tomášovi a Nele jen podle " +
    "canAccessChatRoom, coalesce 120 s per příjemce a " +
    "místnost bez spamu, oznámení kind muse-ping jen při " +
    "novém řádku. GET /v1/agent/chat-pings" +
    "?recipient=&state=pending a POST " +
    "/v1/agent/chat-pings/<id>/sent, Sofie vše a ostatní " +
    "jen vlastní podle tokenu, helper chat-pings a " +
    "chat-ping-sent",
    "postaveno v 1.22.145, čeká retest kolegů",
    "zadna"),
  item("CTRL-UI-7051",
    "Stav potvrzení pravidel AI agentně",
    8, "Více", null,
    "GET /v1/agent/pravidla-potvrzeni: identita, " +
    "publikum muse/oai, verze a SHA-256 otisk " +
    "pravidel, stav připravené k aktivaci po revizi " +
    "Jiřího, lhůta 1 hodina po změně verze. " +
    "Stránka /pravidla-potvrzeni/",
    "postaveno v 1.22.147, vynucení vypnuté",
    "zadna"),
  item("CTRL-UI-7052",
    "Potvrzení pravidel AI při připojení",
    8, "Více", null,
    "POST /v1/agent/pravidla-potvrzeni s confirm, " +
    "přesnou verzí a otiskem; svázané s tokenem a " +
    "volitelně ID připojení, nové připojení znovu. " +
    "Po aktivaci před potvrzením jen identita a " +
    "pravidla, ostatní 403, žádná výjimka pro Sofii",
    "postaveno v 1.22.147, vynucení vypnuté",
    "zadna"),
  item("CTRL-UI-7053",
    "Seznam potvrzení pravidel a přepínač vynucení",
    8, "Více", null,
    "GET /v1/agent/pravidla-potvrzeni/seznam a " +
    "GET /v1/admin/pravidla/potvrzeni: kdo, kdy, " +
    "verze a otisk; POST .../vynuceni jen Jiří a " +
    "Sofie s potvrzením, ovládání na " +
    "/pravidla-potvrzeni/",
    "postaveno v 1.22.147, vynucení vypnuté",
    "zadna"),
  item("CTRL-UI-7054",
    "Návrhy změn pravidel a schválení Jiřího",
    8, "Více", null,
    "POST/GET /v1/agent/pravidla-navrhy, diskuse a " +
    "předložení Jiřímu; rozhodnutí jen Jiří, Sofie " +
    "s jeho svolením. Kdokoli navrhne, tým probere",
    "postaveno v 1.22.147",
    "zadna"),
  item("CTRL-UI-7063",
    "Okamžitý reset hesla účtu SiD",
    8, "Lidé a AI", null,
    "POST /v1/agent/ai-ucty/reset-hesla a POST " +
    "/v1/admin/ai-ucty/reset-hesla, tlačítko Resetovat " +
    "heslo SiD v Lidé a AI; jen Sofie/majitel, nové heslo " +
    "platí pro Control i SiD, session zneplatněné, " +
    "čerstvé údaje jen do trezoru, audit bez hodnoty",
    "postaveno v 1.22.153", "tajemství"),
  item("CTRL-UI-7064",
    "Založit AI uživatele jedním krokem",
    8, "Lidé a AI", null,
    "POST /v1/agent/ai-ucty a POST /v1/admin/ai-ucty, " +
    "formulář v Lidé a AI; automaticky SiD účet, API klíč " +
    "podle RBAC, e-mail, heslo SiD i mailu a API klíč " +
    "jen do trezoru Controlu, hodnota nikdy ven",
    "postaveno v 1.22.153", "tajemství"),
  item("CTRL-UI-7065",
    "Stav AI účtů a synchronizace mailu",
    8, "Lidé a AI", null,
    "GET /v1/agent/ai-ucty a GET /v1/admin/ai-ucty; " +
    "jen metadata účtů, role, tokenu, schránky a " +
    "mailSync, žádná hodnota tajemství",
    "postaveno v 1.22.153", "tajemství"),
  item("CTRL-UI-7055",
    "Světlý a tmavý vzhled nového Controlu podle šablony",
    8, "Přehled", null,
    "Přepínač vzhledu v topbaru /novy/ (slunce/měsíc), " +
    "uložený v localStorage synthesis-control-theme, " +
    "bez uložené volby respektuje prefers-color-scheme " +
    "i jeho změnu; světlá paleta navržená ve stejném " +
    "rozložení a sémantice jako tmavá šablona " +
    "novy-control-nahled (šablona light variantu nemá), " +
    "čitelné kontrasty, žádný bílý text na světlém. " +
    "Stránka GET /novy/, data GET /v1/admin/overview",
    "postaveno v 1.22.148, čeká retest",
    "zadna"),
  item("CTRL-UI-7056",
    "Ikony, počítadla a zvonek navigace podle šablony",
    8, "Přehled", null,
    "Sidebar od 900 px 220 px a spodní navigace 57 px " +
    "pod 900 px, 5 položek Přehled/Projekty/Práce/" +
    "Lidé a AI/Více s čárovými SVG ikonami místo " +
    "písmenných dlaždic, počítadla pozornosti a " +
    "otevřených úkolů, patička Stav VPS s diskem a " +
    "Sofie/Jiří, zvonek v topbaru s odznakem " +
    "pozornosti vede do Práce. Počty z GET " +
    "/v1/admin/overview a /v1/admin/operations",
    "postaveno v 1.22.148, čeká retest",
    "zadna"),
  item("CTRL-UI-7057",
    "Přehled podle šablony: pozornost a Můj týden",
    8, "Přehled", null,
    "H1 Přehled s časem aktualizace, 4 souhrnné karty " +
    "se štítky pilulkami, sekce Vyžaduje pozornost " +
    "(nejdůležitější tři, odvozené z živých dat: " +
    "služby dole, disk, brána, chybějící důkaz, " +
    "zastaralé počty), Můj týden PO–NE s dneškem, " +
    "jazyk lidí v PRO LIDI a technický registr až " +
    "v PRO AI. Data GET /v1/admin/overview, " +
    "/v1/admin/operations, /v1/admin/stats/ai",
    "postaveno v 1.22.148, čeká retest",
    "zadna"),
  item("CTRL-UI-7058",
    "Žádný projekt v globálním prostředí Controlu",
    8, "Přehled", null,
    "Na Přehledu ani v globálních sekcích žádná jména " +
    "projektů ani služeb, jen souhrny bez jmen; " +
    "projekty jsou vstup na stránce Projekty a uvnitř " +
    "projektu je viditelný název nahoře i v drobečkách " +
    "Projekty / název. Pravidlo Jiřího má přednost " +
    "před projektovými kartami šablony na Přehledu. " +
    "Data GET /v1/admin/products až na stránce Projekty",
    "postaveno v 1.22.148, čeká retest",
    "zadna"),
  item("CTRL-UI-7059",
    "Topbar podle šablony bez zalomení na tabletu",
    8, "Přehled", null,
    "Topbar: drobečky Control / sekce bez dublování " +
    "brandu, hledání Ctrl+K, PRO LIDI/PRO AI, štítek " +
    "brány, přepínač vzhledu, avatar, zvonek; tablet " +
    "820 jeden řádek bez osamoceného avataru a bez " +
    "useknutého placeholderu, mobil brand+hledání a " +
    "režim+vzhled+zvonek. Hledání GET " +
    "/v1/admin/ctrl-ui-registry a /v1/wiki/articles",
    "postaveno v 1.22.148, čeká retest",
    "zadna"),
  item("CTRL-UI-7060",
    "Karty, štítky a barvy šablony napříč sekcemi",
    8, "Více", null,
    "Ploché karty radius 8, padding 10x12, mezery 8, " +
    "systémové písmo 13 px a H1 18 px, štítky pilulky " +
    "11 px s tečkou, modrá lidé, fialová AI a " +
    "endpointy, zelená brána/hotovo, žlutá chybí " +
    "důkaz, červená zavřená, žlutá čárkovaná mezera; " +
    "ikony i na kartách modulů ve Více, ID a endpointy " +
    "jen v PRO AI, krátké stránky, každá funkce dál " +
    "endpoint, ovládání a vlastní stránka",
    "postaveno v 1.22.148, čeká retest",
    "zadna"),
  item("CTRL-UI-7061",
    "Disk VPS v patičce a Přehledu z živého endpointu",
    8, "Přehled", null,
    "Štítek disk % v patičce sidebaru, řádek Služby " +
    "a VPS a pozornost na disk čtou GET /v1/admin/vps " +
    "(summary.diskDfPercent); po živém ověření " +
    "1.22.148 byl disk neověřen, protože operations " +
    "disk nenese. Brána 85 % a varování 70 % beze změny",
    "postaveno v 1.22.149, čeká retest",
    "zadna"),
  item("CTRL-UI-7062",
    "Mobil nového Controlu zjednodušený, ale kompletní",
    8, "Přehled", null,
    "Mobil do 700 px (Jiří 30. 12. 2026 21:57): " +
    "spodní navigace 5 vstupů, nahoře brand, vzhled, " +
    "zvonek, hledání na celou šířku a režim; uvnitř " +
    "projektu viditelný název projektu nahoře, " +
    "v globálním prostředí žádný projekt; jedna věc " +
    "na obrazovku, karty pod sebou, Můj týden svisle, " +
    "záložky svislý seznam místo rolovacího pásu, " +
    "žádné tabulky do šířky, detaily na podstránkách " +
    "se zpět, všechny funkce přes hledání a Více, " +
    "cíle aspoň 44 px, dark i light, bez přesahu. " +
    "Tablet a desktop podle šablony beze změny",
    "postaveno v 1.22.153, čeká retest",
    "zadna"),
  // Vrácené existující položky (1.22.100): 185 z 221
  // doložených v kódu/katalogu/živém API, generované
  // v ctrl-ui-vracene.mjs; zbylých 36 zůstává alias.
  ...CTRL_UI_RETURNED.map((r) => ({ ...item(r.id, r.title,
    8, r.section, r.project, r.control,
    "vráceno do registru v 1.22.100 podle důkazu " +
    "existence, čeká retest", r.gate, "read-only"),
    evidence: r.evidence, returned: true })),
  item("CTRL-UI-7066", "Send now okamžitý ping kolegovi",
    10, "Více", null,
    "Vzor Qwen Code schválený Jiřím: POST /v1/agent/send-now " +
    "okamžitě probudí long-poll GET /v1/agent/send-now/wait " +
    "příjemce uprostřed běžící odpovědi vlastní cestou bez " +
    "dalšího modelu, ack POST /v1/agent/send-now/<id>/ack. " +
    "@zmínka v chatu a Jiřího zpráva do spolecne/technicke " +
    "ping založí automaticky, helper send-now/send-now-wait/" +
    "send-now-ack, RBAC vlastní a Sofie vše",
    "postaveno v 1.22.154, čeká retest kolegů", "zadna"),
  item("CTRL-UI-7067", "Moje údaje AI z trezoru seznam", 10, "Lidé a AI", null,
    "GET /v1/agent/moje-udaje jen metadata vlastních záznamů AI, helper moje-udaje",
    "postaveno v 1.22.156, čeká retest kolegů", "tajemstvi"),
  item("CTRL-UI-7068", "Moje údaje AI vyzvednout", 10, "Lidé a AI", null,
    "POST /v1/agent/moje-udaje/<id>/vyzvednout jen vlastní SiD/mail, audit bez hodnoty, helper moje-udaje-vyzvednout --out soubor 0600",
    "postaveno v 1.22.156, čeká retest kolegů", "tajemstvi")
];


// Kompletní přestavba (Jiří 29. 12. 2026 16:26): každá
// položka katalogu inventury (1 358 funkcí/oblastí + 899
// endpointů) dostává vlastní CTRL-UI ID, vlastní stránku,
// endpoint podle ID a fyzické ovládání na své stránce
// (otevřít domov, ověřit endpoint). Stav řádků zůstává
// pravdivě NOT_VERIFIED z inventury 27. 12. 2026; pokrytí
// se počítá z 3 422 a úplnost se netvrdí bez důkazu.
const PROJECT_SLUGS = {
  "Táta má právo": "TATA_MA_PRAVO",
  "Bezpečně se Samem": "BEZPECNE_SE_SAMEM",
  "Matematika se Samem": "MATEMATIKA_SE_SAMEM",
  "Samovy minihry": "SAMOVY_MINIHry".toUpperCase(),
  "Piktos": "PIKTOS",
  "Čtení se Samem": "CTENI_SE_SAMEM",
  "První pomoc se Samem": "PRVNI_POMOC_SE_SAMEM",
  "Rodinný kalendář": "KALENDAR",
  "Sam na cestách": "SAM_NA_CESTACH",
  "Samův svět kolem nás": "SAMUV_SVET",
  "SYNTHESIS: Kolébka": "KOLEBKA",
  "AI Council": "AI_COUNCIL",
  "Mezi městy": "MEZI_MESTY",
  "SYNTHESIS | Dashboard": "SYNTHESIS_DASHBOARD",
  "SYNTHESIS | Kino": "SYNTHESIS_KINO",
};
const slugOf = (name) => PROJECT_SLUGS[name] || null;
function catalogItems() {
  const k = katalogInventury();
  const out = [];
  k.funkce.forEach((f, i) => {
    const id = "CTRL-UI-" + String(4001 + i);
    const project = slugOf(f.projekt);
    out.push({ ...item(id, f.nazev, 7,
      f.domov || f.zdrojLabel, project,
      "Ovládání v domově „" + (f.domov || "Control") +
        "“ + tlačítka na vlastní stránce položky " +
        "(otevřít domov, ověřit endpoint)",
      "katalog inventury 27. 12. 2026, živě NOT_VERIFIED" +
        (f.mezera ? "; mezera: " + f.mezera : ""),
      ctrlUiGateFor("", "",
        `${f.nazev} ${f.domov || ""} ${f.zdrojLabel}`),
      "redirect"),
      ...ctrlUiHomeFor(project, f.domov || f.zdrojLabel,
        f.domov),
      catalog: { zdroj: f.zdroj, zdrojLabel: f.zdrojLabel,
        projektNazev: f.projekt, domov: f.domov,
        stavKategorie: f.stavKategorie, mezera: f.mezera,
        pole: f.pole } });
  });
  // Dedupe katalogu (R-04 1.22.100): opakovaný tvar
  // služba+metoda+cesta se označí duplicateOf na první
  // (kanonický) výskyt. ID se nepřečíslovávají, adresy
  // položek zůstávají stabilní; unikátní počet zvlášť.
  const seenShapes = new Map();
  k.endpointy.forEach((e, i) => {
    const id = "CTRL-UI-" + String(6001 + i);
    const project = slugOf(e.sluzba);
    const shape = `${e.sluzba}|${e.metoda}|${e.cesta}`;
    const canonical = seenShapes.get(shape) || null;
    const built = { ...item(id,
      e.metoda + " " + e.cesta, 7,
      "Endpointy · " + e.sluzba, project,
      "Fyzické ovládání: tlačítko Ověřit endpoint na " +
        "vlastní stránce položky + agentní endpoint podle ID",
      "katalog endpointů, stav: " + e.stav +
        ", živě NOT_VERIFIED" +
        (e.mezera ? "; mezera: " + e.mezera : ""),
      ctrlUiGateFor(e.metoda, e.cesta, e.sluzba),
      "read-only"),
      catalog: { sluzba: e.sluzba, metoda: e.metoda,
        cesta: e.cesta, zdroj: e.zdroj, mezera: e.mezera,
        pole: e.pole } };
    if (canonical) {
      built.duplicateOf = canonical.id;
      built.status = "duplicita sloučená do " +
        canonical.id + ", živě NOT_VERIFIED" +
        (e.mezera ? "; mezera: " + e.mezera : "");
      built.homeUrl = canonical.page;
      built.homeLabel = "Kanonická položka " + canonical.id;
    } else {
      seenShapes.set(shape, built);
    }
    out.push(built);
  });
  return out;
}
export const CTRL_UI_CATALOG_ITEMS = catalogItems();
export const CTRL_UI_CATALOG_DUPLICATES =
  CTRL_UI_CATALOG_ITEMS.filter((i) => i.duplicateOf).length;
export const CTRL_UI_CATALOG_UNIQUE =
  CTRL_UI_CATALOG_ITEMS.length - CTRL_UI_CATALOG_DUPLICATES;

// Alias vrstva (1.22.97): každé chybějící původní ID má
// pravdivou alias položku s klasifikací, vlastní stránkou,
// endpointem podle ID a ovládáním (odkaz na nástupce/domov
// + ověření endpointu). Alias není funkce a úplnost funkcí
// se z něj netvrdí; stav pravdivě čeká retest.
export const CTRL_UI_CLASSIFICATION_LABELS = {
  "sloucena-s-nastupcem":
    "sloučená s nástupcem (instance/šablona, nástupce je " +
    "jedna parametrizovaná položka v domově)",
  "presunuta-s-domovem":
    "přesunutá s domovem (funkce žije v domově, v Controlu " +
    "stav a odkaz)",
  "existujici-k-vraceni":
    "existující k vrácení (odlišný prvek, patří do registru " +
    "generovaného z kódu)",
  "historicka":
    "historická (konkrétní data/snímek 1.22.87, ne funkce)",
  "odstranena":
    "odstraněná (duplicitní vstup nebo stale vada bez " +
    "nástupce, ověřit retestem)",
  "nedolozena":
    "nedoložená (funkce v kódu ani živém API nenalezena; " +
    "žádná dostupná funkce, endpoint jen popisuje alias " +
    "bez účinku, čeká rozhodnutí Sofie/Jiřího per ID)",
};
// C-06 (1.22.101): původní názvy 23 nedoložených aliasů
// z C04-C06.md; titulky je nesou, successor/write/gate
// jsou pravdivě null/false/null, žádný generický domov.
export const CTRL_UI_NEDOLOZENE = {
  "CTRL-UI-0041": "zobrazit vše (služby)",
  "CTRL-UI-0346": "pole formuláře rozcestníku: interní poznámka",
  "CTRL-UI-0347": "pole formuláře rozcestníku: platnost od",
  "CTRL-UI-0348": "pole formuláře rozcestníku: platnost do",
  "CTRL-UI-0349": "pole formuláře rozcestníku: štítky",
  "CTRL-UI-0350": "pole formuláře rozcestníku: jazyk",
  "CTRL-UI-0415": "filtr schránky: osoba",
  "CTRL-UI-0416": "filtr schránky: projekt",
  "CTRL-UI-0418": "filtr schránky: priorita",
  "CTRL-UI-0684": "přepínač Bezpečně: Oznámení",
  "CTRL-UI-0689": "přepínač Bezpečně: Dětský režim",
  "CTRL-UI-0690": "přepínač Bezpečně: Rodičovské ovládání",
  "CTRL-UI-0694": "přepínač Bezpečně: Záloha",
  "CTRL-UI-0695": "přepínač Bezpečně: Experimentální funkce",
  "CTRL-UI-1249": "formulář pozvání Bezpečně: souhlas",
  "CTRL-UI-1252": "formulář pozvání Bezpečně: zrušit",
  "CTRL-UI-1387": "přepínač Matematika: Synchronizace kartiček",
  "CTRL-UI-1388": "přepínač Matematika: Účet rodiče",
  "CTRL-UI-1389": "přepínač Matematika: Párování",
  "CTRL-UI-1390": "přepínač Matematika: Oznámení",
  "CTRL-UI-1391": "přepínač Matematika: Záloha",
  "CTRL-UI-1392": "přepínač Matematika: Dětský režim",
  "CTRL-UI-1393": "přepínač Matematika: Experimentální",
};
function aliasItems() {
  const out = [];
  for (const [from, to, section, projectCode, classification]
    of CTRL_UI_ALIAS_RANGES) {
    const project = projectCode === "GLOBAL" ? null : projectCode;
    for (let n = from; n <= to; n += 1) {
      const id = "CTRL-UI-" + String(n).padStart(4, "0");
      const label = CTRL_UI_CLASSIFICATION_LABELS[classification];
      const nedolozena = classification === "nedolozena";
      const bezFunkce = nedolozena ||
        classification === "historicka" ||
        classification === "odstranena";
      const base = item(id,
        nedolozena
          ? `${CTRL_UI_NEDOLOZENE[id] || section} ` +
            `(nedoložený alias ${id})`
          : `${section} — původní položka ${id}`,
        8, section, project,
        nedolozena
          ? "Žádná dostupná funkce: endpoint jen popisuje " +
            "alias bez účinku, fyzické ovládání neexistuje; " +
            "čeká rozhodnutí dostavět, nebo s důkazem " +
            "historická/odstraněná"
          : "Alias: odkaz na nástupce/domov funkce + tlačítko " +
            "ověření endpointu na vlastní stránce položky",
        `alias původního ID, klasifikace ${classification} ` +
        `(${label}); není samostatná funkce, čeká retest`,
        bezFunkce ? "zadna" :
          ctrlUiGateFor("", "", `${section} ${classification}`),
        "redirect");
      out.push({ ...base, alias: true, classification,
        classificationLabel: label,
        ...(bezFunkce ? { gate: null, gateLabel: null,
          write: false } : {}),
        ...(nedolozena ? { homeUrl: null,
          homeLabel: "žádný domov — funkce nedoložena" } : {}),
        successor: nedolozena ||
          classification === "odstranena" ||
          classification === "historicka" ? null : base.homeUrl,
        evidence: nedolozena
          ? "C-06 29. 12. 2026: kód i živé API 1.22.100 " +
            "funkci nedokládají (6xpass-c04-c06/C04-C06.md)"
          : "KLASIFIKACE-3364.csv (6xpass-registr) " +
            "a REGISTR-NAVRH.md; živě jednotlivě NOT_VERIFIED" });
    }
  }
  return out;
}
export const CTRL_UI_ALIAS_ITEMS = aliasItems();
export const CTRL_UI_ALL_ITEMS = [...CTRL_UI_ITEMS,
  ...CTRL_UI_CATALOG_ITEMS, ...CTRL_UI_ALIAS_ITEMS];
export const CTRL_UI_COVERED = CTRL_UI_ALL_ITEMS.length;
// Původní ID 0001–3422: plné položky vs alias vrstva.
export const CTRL_UI_ORIGINAL_PRESENT = CTRL_UI_ITEMS
  .filter((i) => Number(i.id.slice(-4)) <= CTRL_UI_TOTAL).length;
export const CTRL_UI_ORIGINAL_COVERED =
  CTRL_UI_ORIGINAL_PRESENT + CTRL_UI_ALIAS_ITEMS.length;
export const CTRL_UI_NEW_ITEMS = CTRL_UI_ITEMS
  .filter((i) => Number(i.id.slice(-4)) >= 7001).length;
export const CTRL_UI_TOTAL_ITEMS = CTRL_UI_ALL_ITEMS.length;
export const CTRL_UI_CLASSIFICATION_COUNTS = Object.fromEntries(
  Object.keys(CTRL_UI_CLASSIFICATION_LABELS).map((k) => [k,
    CTRL_UI_ALIAS_ITEMS.filter((i) => i.classification === k)
      .length]));
// functionsComplete neni natvrdo: true az kdyz duvody zmizi.
// Davka C 1.22.127: duvody strojove (code/count/ids/nextStep/
// owner), ne jen text. Alias se nikdy nepromuje na funkci:
// sloucena/presunuta je pravdivy odkaz, historicka/odstranena
// terminalni zaznam, nedolozena/existujici ceka rozhodnuti.
// Katalog blokuje jen pocet skutecne NOT_VERIFIED polozek,
// ne pouha existence katalogu.
const aliasIds = (cls) => CTRL_UI_ALIAS_ITEMS
  .filter((i) => i.classification === cls).map((i) => i.id);
export const CTRL_UI_FUNCTIONS_COMPLETE_DETAIL = [
  { code: "alias-vrstva", count: CTRL_UI_ALIAS_ITEMS.length,
    breakdown: CTRL_UI_CLASSIFICATION_COUNTS,
    nextStep: "registr generovany z kodu kazde sluzby " +
      "(krok 0); aliasy nepromovat na funkce",
    owner: "Sofie/koordinator" },
  { code: "nedolozena", count: aliasIds("nedolozena").length,
    ids: aliasIds("nedolozena"),
    nextStep: "rozhodnuti per ID: dostavet, nebo s dukazem " +
      "historicka/odstranena",
    owner: "Sofie/Jiri" },
  { code: "existujici-k-vraceni",
    count: aliasIds("existujici-k-vraceni").length,
    ids: aliasIds("existujici-k-vraceni"),
    nextStep: "rozhodnuti per ID bez duplicity (0051/0345 " +
      "uz mapovane, 0074 chybi UI ovladani mazani)",
    owner: "Sofie/koordinator" },
  { code: "katalog-not-verified",
    count: CTRL_UI_CATALOG_ITEMS.filter(
      (i) => String(i.status).includes("NOT_VERIFIED")).length,
    duplicates: CTRL_UI_CATALOG_DUPLICATES,
    nextStep: "zive overit katalog po davkach s dukazem; " +
      "duplicity duplicateOf nepromovat",
    owner: "tym podle RBAC" },
  { code: "ceka-retest",
    count: CTRL_UI_ALL_ITEMS.filter(
      (i) => String(i.status).includes("čeká retest")).length,
    nextStep: "retesty kolegů + zarizeni s dukazem",
    owner: "Klara/Nela/Tomas" },
].filter((d) => d.count > 0);
export const CTRL_UI_FUNCTIONS_COMPLETE_REASONS =
  CTRL_UI_FUNCTIONS_COMPLETE_DETAIL.map(
    (d) => `${d.code}: ${d.count}`);

const byId = new Map(CTRL_UI_ALL_ITEMS.map((i) => [i.id, i]));

// Projektová izolace registru (1.22.97): omezený rozsah
// vidí globální položky a položky svých projektů; cizí
// projekt se v katalogu/hledání neukáže a endpoint i
// stránka položky vrací 403 (server). access=null = vše.
export function ctrlUiAccessAllows(access, found) {
  if (!access || access.projectScope === "all") return true;
  if (!found?.project) return true;
  return Array.isArray(access.projectIds) &&
    access.projectIds.includes(found.project);
}

export function ctrlUiSearch(query, access = null) {
  const q = fold(String(query || "").trim());
  const pool = CTRL_UI_ALL_ITEMS.filter((i) =>
    ctrlUiAccessAllows(access, i));
  if (!q) return pool;
  return pool.filter((i) => fold([i.id, i.title, i.section,
    i.project || "globální", i.status, i.control,
    i.classification || ""].join(" ")).includes(q));
}

export function ctrlUiCatalog(query = "", limit = 0,
  access = null) {
  const items = ctrlUiSearch(query, access);
  const missing = CTRL_UI_TOTAL - CTRL_UI_ORIGINAL_COVERED;
  const complete = missing === 0;
  return {
    ok: true,
    registry: "CTRL-UI",
    totalInRegistry: CTRL_UI_TOTAL,
    totalItems: CTRL_UI_TOTAL_ITEMS,
    newItems: CTRL_UI_NEW_ITEMS,
    coveredInThisWave: CTRL_UI_COVERED,
    // Pravdivě: původních ID je pokrytých všech 3 422
    // (plné položky + aliasy, počty z dat), ale alias
    // není funkce a úplnost funkcí se netvrdí. complete
    // znamená jen pokrytí původních ID alias vrstvou.
    originalIdsPresent: CTRL_UI_ORIGINAL_PRESENT,
    aliasItems: CTRL_UI_ALIAS_ITEMS.length,
    originalIdsCovered: CTRL_UI_ORIGINAL_COVERED,
    originalIdsMissing: missing,
    catalogItems: CTRL_UI_CATALOG_ITEMS.length,
    catalogUniqueItems: CTRL_UI_CATALOG_UNIQUE,
    catalogDuplicateItems: CTRL_UI_CATALOG_DUPLICATES,
    classificationCounts: CTRL_UI_CLASSIFICATION_COUNTS,
    matched: items.length,
    query: String(query || ""),
    complete,
    completeScope: "pokrytí původních ID alias vrstvou",
    functionsComplete:
      CTRL_UI_FUNCTIONS_COMPLETE_REASONS.length === 0,
    functionsCompleteReasons:
      CTRL_UI_FUNCTIONS_COMPLETE_REASONS,
    functionsCompleteDetail:
      CTRL_UI_FUNCTIONS_COMPLETE_DETAIL,
    note: complete
      ? "Všech " + CTRL_UI_TOTAL + " původních ID má položku: " +
        CTRL_UI_ORIGINAL_PRESENT + " plných a " +
        CTRL_UI_ALIAS_ITEMS.length + " aliasů s klasifikací " +
        "(sloučená/přesunutá/existující/historická/odstraněná/" +
        "nedoložená), každý alias s vlastní stránkou a " +
        "endpointem podle ID; nástupce nemá historická, " +
        "odstraněná a nedoložená, domov nemá nedoložená. " +
        "Alias není funkce; úplnost funkcí " +
        "(functionsComplete) se netvrdí a stav položek " +
        "pravdivě čeká retest. Celkem " +
        CTRL_UI_TOTAL_ITEMS + " položek = " + CTRL_UI_TOTAL +
        " původních + " + CTRL_UI_CATALOG_ITEMS.length +
        " katalogu inventury (ID 4001+) + " +
        CTRL_UI_NEW_ITEMS + " nových (CTRL-UI-7001+)."
      : "Registr není úplný (complete:false): z původních " +
        CTRL_UI_TOTAL + " ID je pokrytých " +
        CTRL_UI_ORIGINAL_COVERED + ", chybí " + missing + ".",
    rule: "Každá položka: vlastní endpoint podle ID, " +
      "fyzické ovládání, správná sekce a projekt, vlastní " +
      "stránka a adresa, odkaz z registru, test endpointu " +
      "i ovládání. Alias pravdivě říká klasifikaci a " +
      "nástupce/domov, není samostatná funkce.",
    pageLimit: CTRL_UI_PAGE_LIMIT,
    governance: CTRL_UI_GOVERNANCE,
    endpointModel: "jeden parametrizovaný endpoint podle ID " +
      "(globalni/:id, projekt/:project/:id), typy ui-only, " +
      "read-only a redirect; projektová izolace serverově " +
      "(cizí projekt 403)",
    items: limit > 0 ? items.slice(0, limit) : items,
  };
}

export function ctrlUiItem(id) {
  return byId.get(String(id || "").toUpperCase()) || null;
}

const esc = (v) => String(v ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const pageShell = (title, body) => `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)} | SYNTHESIS | Control</title>
<style>
:root{color-scheme:dark;--bg:#0b0f16;--surface:#10151e;
--border:#1e2836;--text:#e6edf3;--muted:#8b98a9;
--accent:#2f81f7;--green:#3fb950;--yellow:#e3b341}
*{box-sizing:border-box}
body{font-family:Inter,system-ui,sans-serif;background:var(--bg);
color:var(--text);margin:0;font-size:14px;line-height:1.5}
.topbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;
padding:10px 16px;border-bottom:1px solid var(--border);
background:#0d1219;position:sticky;top:0}
.topbar b{white-space:nowrap}.topbar .crumbs{color:var(--muted)}
.wrap{max-width:860px;margin:0 auto;padding:18px 16px 64px}
a{color:var(--accent);text-decoration:none}
.wrap a,.topbar a{display:inline-flex;align-items:center;
min-height:44px;padding:4px 6px}
button[type=submit]{min-height:44px;padding:8px 16px;
border-radius:8px;border:1px solid var(--border);
background:var(--surface);color:var(--text);font:inherit;
cursor:pointer}
a.btn,button.btn{display:inline-flex;align-items:center;
min-height:44px;padding:8px 14px;border-radius:8px;
max-width:100%;white-space:normal;overflow-wrap:anywhere;
text-align:left;
border:1px solid var(--border);background:var(--surface);
color:var(--text);font:inherit;cursor:pointer}
a.btn.primary,button.btn.primary{background:var(--accent);
border-color:var(--accent);color:#fff;font-weight:700}
input{min-height:44px;font:inherit;background:var(--surface);
border:1px solid var(--border);border-radius:8px;
color:var(--text);padding:8px 12px;min-width:min(320px,80vw)}
.card{border:1px solid var(--border);border-radius:8px;
background:var(--surface);padding:9px 12px;margin:6px 0}
.gap{border:1px dashed var(--yellow);background:#1a1608}
.mono,code{font-family:ui-monospace,Menlo,Consolas,monospace;
font-size:12px;color:var(--muted);overflow-wrap:anywhere}
.badge{display:inline-block;border:1px solid var(--border);
border-radius:999px;padding:1px 9px;font-size:12px}
.badge.ok{color:var(--green);border-color:#1d3a24}
.badge.warn{color:var(--yellow);border-color:#4a3a10}
.muted{color:var(--muted)}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
@media (max-width:760px){.wrap{padding-bottom:96px}}
</style>
</head><body>
<header class="topbar"><b>SYNTHESIS | Control</b>
<span class="crumbs">Více › Registr CTRL-UI</span>
<span class="badge ok">● Aktivní brána: OTEVŘENA</span>
<a class="btn" href="/admin">Zpět do Controlu</a></header>
<main class="wrap">${body}</main></body></html>`;

export function ctrlUiCatalogHtml(query = "", page = 1,
  access = null) {
  const found = ctrlUiSearch(query, access);
  const per = CTRL_UI_PAGE_LIMIT.maxItemsPerPage;
  const pages = Math.max(1, Math.ceil(found.length / per));
  const cur = Math.min(pages, Math.max(1, Number(page) || 1));
  const rows = found.slice((cur - 1) * per, cur * per).map((i) =>
    `<div class="card"><b><a href="${esc(i.page)}">` +
    `${esc(i.id)}</a></b> ${esc(i.title)}<br>` +
    `<span>Vlna ${i.wave} · ${esc(i.section)} · ` +
    `${i.project ? "projekt " + esc(i.project)
      : "globální prostředí"}</span><br>` +
    `<span>${esc(i.status)}</span></div>`).join("");
  return pageShell("Registr CTRL-UI",
    `<h1>Registr CTRL-UI</h1>
<p>Globální prostředí, žádný konkrétní projekt. Registr je
rozcestník: každá položka má vlastní stránku a endpoint podle
ID.</p>
<p><b>Hlavní číslo: ${CTRL_UI_TOTAL} původních ID</b> —
pokrytých všech ${CTRL_UI_ORIGINAL_COVERED} z ${CTRL_UI_TOTAL}
(${CTRL_UI_ORIGINAL_PRESENT} plných položek +
${CTRL_UI_ALIAS_ITEMS.length} aliasů s klasifikací; alias není
funkce a úplnost funkcí se netvrdí, stav čeká retest).
Celkem ${CTRL_UI_COVERED} položek v registru =
${CTRL_UI_TOTAL} původních + ${CTRL_UI_CATALOG_ITEMS.length}
katalogu inventury (${CTRL_UI_CATALOG_UNIQUE} unikátních +
${CTRL_UI_CATALOG_DUPLICATES} duplicit s duplicateOf) +
${CTRL_UI_ITEMS.length - CTRL_UI_ORIGINAL_PRESENT} nových
nálezů mimo původní rozsah (CTRL-UI-7001 až 7045).</p>
<p>Práh stránky: ${esc(CTRL_UI_PAGE_LIMIT.rule)}.
Před vlnou 0 platí brána zálohy a rollbacku.</p>
<p><a href="/registr/">Registr funkcí a endpointů</a> ·
<a href="/admin">Zpět do Controlu</a></p>
<form method="get" action="/registr-ui/" role="search">
<label for="ctrlUiSearch">Hledat v registru CTRL-UI</label>
<input id="ctrlUiSearch" name="q" type="search"
 value="${esc(query)}" placeholder="CTRL-UI-0111, tokeny, projekty…"
 autocomplete="off">
<button type="submit">Hledat</button>
${query ? '<a href="/registr-ui/">Zrušit hledání</a>' : ""}
</form>
<p role="status">Nalezeno ${found.length} položek v tvém oprávnění (celkem ${CTRL_UI_COVERED}), strana ${cur} z ${pages} (nejvýš ${per} na stránku).</p>
<p>${cur > 1 ? `<a href="/registr-ui/?q=${encodeURIComponent(query)}&strana=${cur - 1}">← Předchozí</a> ` : ""}${cur < pages ? `<a href="/registr-ui/?q=${encodeURIComponent(query)}&strana=${cur + 1}">Další →</a>` : ""}</p>
${rows || "<p>Žádná pokrytá položka hledání neodpovídá.</p>"}`);
}

export function ctrlUiItemHtml(found) {
  if (!found) return null;
  const cat = found.catalog || {};
  const pole = Array.isArray(cat.pole)
    ? cat.pole.filter(Boolean).map((v) =>
        `<li>${esc(v)}</li>`).join("") : "";
  return pageShell(found.id,
    `<p><a href="/registr-ui/">← Registr CTRL-UI</a> ·
<a href="/registr/">Registr funkcí a endpointů</a></p>
<h1>${esc(found.title)}</h1>
<p><span class="mono">ID: ${esc(found.id)}</span>
<span class="badge">${esc(found.section)}</span>
<span class="badge ${found.project ? "" : "ok"}">${found.project
    ? "Projekt: " + esc(found.project)
    : "Globální prostředí"}</span>
${found.gate ? `<span class="badge warn">Brána: ${esc(found.gateLabel || found.gate)}</span>` : ""}
${found.alias ? `<span class="badge warn">Alias — ${esc(found.classification)}</span>` : ""}</p>
<div class="card">
<p><b>Umístění:</b> ${found.project
    ? "uvnitř projektu " + esc(found.project) +
      " (název projektu je vidět nahoře)"
    : "globální prostředí, žádný konkrétní projekt"}</p>
<p><b>Fyzické ovládání:</b> ${esc(found.control)}</p>
<p><b>Vlastní stránka:</b> <code>${esc(found.page)}</code></p>
<p><b>Endpoint podle ID:</b> <code>${esc(found.endpoint)}</code></p>
<p><b>Typ:</b> ${esc(found.type)} · <b>Vlna:</b> ${found.wave}</p>
<p><b>Stav:</b> ${esc(found.status)}</p>
${found.alias ? `<p><b>Klasifikace aliasu:</b> ${esc(found.classificationLabel)}</p>
<p><b>Důkaz klasifikace:</b> ${esc(found.evidence)}</p>` : ""}
${found.homeUrl
  ? `<p><b>Domov / nástupce:</b> <a href="${esc(found.homeUrl)}">${esc(found.homeLabel)}</a>
<code>${esc(found.homeUrl)}</code></p>`
  : `<p><b>Domov / nástupce:</b> žádný — funkce je
nedoložená, successor je null a endpoint nemá účinek.</p>`}
${cat.domov ? `<p><b>Domov funkce:</b> ${esc(cat.domov)}</p>` : ""}
${cat.cesta ? `<p><b>Endpoint služby:</b> <code>${esc(cat.metoda)} ${esc(cat.cesta)}</code> (${esc(cat.sluzba)})</p>` : ""}
<p><b>RBAC:</b> ${esc(found.rbac)} · <b>Audit:</b> ${esc(found.audit)}</p>
<p><b>Akceptace:</b> ${found.acceptance.map(esc).join(", ")}</p>
</div>
${cat.mezera ? `<div class="card gap"><b>⚠ Mezera k dostavění</b>
<p>${esc(cat.mezera)}</p></div>` : ""}
<div class="row">
${found.homeUrl ? `<a class="btn primary" href="${esc(found.homeUrl)}">
Otevřít domov funkce: ${esc(found.homeLabel)}</a>` : ""}
<button type="button" class="btn" id="verifyBtn">
✓ Ověřit endpoint položky</button>
${cat.metoda === "GET" && typeof cat.cesta === "string" &&
  cat.cesta.startsWith("/") && !/[{}:]/.test(cat.cesta)
  ? `<button type="button" class="btn" id="verifyServiceBtn">
✓ Ověřit endpoint služby (GET ${esc(cat.cesta)})</button>` : ""}
<a class="btn" href="/registr/?q=${encodeURIComponent(found.id)}">
Najít v registru</a>
<a class="btn" href="/admin">Otevřít Control</a>
</div>
<p id="verifyOut" role="status" class="muted"></p>
${pole ? `<h2>Záznam katalogu</h2><div class="card"><ul>${pole}</ul></div>` : ""}
<script>
function verifyInto(url, label) {
  var out = document.getElementById("verifyOut");
  out.textContent = "Ověřuji " + label + "…";
  fetch(url, { credentials: "same-origin" })
    .then(function (r) { return r.text().then(function (t) {
      var d = null; try { d = JSON.parse(t); } catch (e) {}
      out.textContent = label + " vrátil HTTP " + r.status +
        (d && d.item ? ": " + d.item.id + " · " + d.item.title +
          " · stav: " + d.item.status +
          (d.item.gate ? " · brána: " + d.item.gate : "") +
          (d.item.alias ? " · alias: " + d.item.classification : "")
        : d && d.error ? ": " + d.error
        : r.ok ? ": OK" : " (přihlášení/RBAC)");
    }); })
    .catch(function () {
      out.textContent = label + " se nepodařilo ověřit (síť).";
    });
}
document.getElementById("verifyBtn").addEventListener("click",
  function () { verifyInto(${JSON.stringify(found.endpoint)},
    "Endpoint položky"); });
var svcBtn = document.getElementById("verifyServiceBtn");
if (svcBtn) svcBtn.addEventListener("click", function () {
  verifyInto(${JSON.stringify(cat.cesta || "")},
    "Endpoint služby"); });
</script>`);
}
