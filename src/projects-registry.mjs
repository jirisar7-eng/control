// Registr připravených projektů Synthesis (16. 12. 2026).
//
// Matematika se Samem a Samovy minihry se v Controlu připravují
// dopředu: projekt, přepínače a RBAC oprávnění existují, ale
// projekt má stav "prepared" (připravený — neaktivní). Veřejné
// klientské API připravený projekt odmítá stejně jako neexistující
// (žádné přepínače, žádná aktivace instalace/licence), takže
// příprava nic veřejně neaktivuje a nespouští žádný server
// projektu. Aktivace je výslovná akce neomezeného administrátora
// (POST /v1/admin/projects/:id/activate s confirm:true) a patří
// až ke schválené verzi projektu (u Miniher etapa 0.18 / alfa
// 0.1.0, u Matematiky po rozhodnutí o typech licencí).
//
// Texty přepínačů jsou CZ+SK; DB Controlu zatím drží jeden název
// a popis, seeduje se česká varianta a slovenská zůstává v tomto
// registru pro budoucí lokalizaci administrace. Entitlements jsou
// záměrně prázdné: typy licencí ani ceny se přípravou nerozhodují.

const f = (key, cs, sk, descCs, descSk, defaultEnabled, sensitive) => ({
  key,
  name: { cs, sk },
  description: { cs: descCs, sk: descSk },
  defaultEnabled,
  sensitive,
});

// Hry Samových miniher podle katalogu aplikace
// (samovy-minihry/catalog.json, 36 kategorií, verze 0.15.2).
// ID jsou stabilní a nerecyklují se; nová hra = nový přepínač,
// seed chybějící přepínač doplní, existující stav nikdy nepřepíše.
const MINIHY_GAMES = [
  ["tukni", "Ťukni a najdi", "Ťukni a nájdi"],
  ["pexeso", "Pexeso", "Pexeso"],
  ["trideni", "Třídění do košíků", "Triedenie do košíkov"],
  ["puzzle", "Skládání obrázku", "Skladanie obrázka"],
  ["pocitej", "Počítej obrázky", "Počítaj obrázky"],
  ["pismena", "První písmena", "Prvé písmená"],
  ["omalovanky", "Omalovánky", "Omaľovánky"],
  ["bludiste", "Bludiště", "Bludisko"],
  ["rozdil", "Najdi rozdíl", "Nájdi rozdiel"],
  ["vzory", "Vzory a řady", "Vzory a rady"],
  ["stin", "Čí je to stín?", "Čí je to tieň?"],
  ["patri", "Co k sobě patří?", "Čo k sebe patrí?"],
  ["nepatri", "Kdo sem nepatří?", "Kto sem nepatrí?"],
  ["pribeh", "Co se stalo?", "Čo sa stalo?"],
  ["schoval", "Kdepak se schoval?", "Kde sa schoval?"],
  ["kresleni", "Nakresli si svět", "Nakresli si svet"],
  ["nalepky", "Vytvoř si obrázek", "Vytvor si obrázok"],
  ["mozaika", "Barevná mozaika", "Farebná mozaika"],
  ["pocasi", "Počasí a roční období", "Počasie a ročné obdobia"],
  ["zviratka", "Naše zvířátka", "Naše zvieratká"],
  ["xylofon", "Samův xylofon", "Samov xylofón"],
  ["rytmus", "Zopakuj rytmus", "Zopakuj rytmus"],
  ["slysim", "Co slyšíš?", "Čo počuješ?"],
  ["nastroj", "Poznej nástroj", "Spoznaj nástroj"],
  ["hodiny", "Hodiny", "Hodiny"],
  ["slova", "Skládání slov", "Skladanie slov"],
  ["mujden", "Můj den", "Môj deň"],
  ["kamtopatri", "Kam to patří?", "Kam to patrí?"],
  ["tecky", "Spoj tečky", "Spoj bodky"],
  ["bubliny", "Klidné bubliny", "Pokojné bubliny"],
  ["obchudek", "Samův obchůdek", "Samov obchodík"],
  ["sifry", "Tajné šifry", "Tajné šifry"],
  ["tvarovy", "Tvarový kouzelník", "Tvarový kúzelník"],
  ["codela", "Co právě dělá?", "Čo práve robí?"],
  ["opak", "Najdi opak", "Nájdi opak"],
  ["velkymaly", "Velký a malý", "Veľký a malý"],
];


// Klíče Synthesis ID (1.20.19, vlna SYN-VLNA-2026-12-01):
// stejné tři klíče pro Minihry, Matematiku i Sama. Backend
// Sama čte přepínače per projekt (BEZPECNE_SE_SAMEM /
// SAMOVY_MINIHY / MATEMATIKA_SE_SAMEM) a chybějící klíč
// znamená vypnuto, takže bez klíče u Sama by globální
// zapnutí nikdy nenastalo. Všechny citlivé, výchozí
// vypnuté (fail-closed); zapíná jen neomezený administrátor
// v Controlu, agentní token je měnit nesmí (server.mjs).
export const SYNTHESIS_ID_FEATURES = [
  f("synthesisId", "Synthesis ID — společný účet", "Synthesis ID — spoločný účet",
    "Citlivé: společný rodičovský účet projektů se Samem (přihlášení /api/v1/id/*). Výchozí vypnuto; zapnutí až v pilotu po jednom, jen neomezený administrátor.",
    "Citlivé: spoločný rodičovský účet projektov so Samom (prihlásenie /api/v1/id/*). Predvolene vypnuté; zapnutie až v pilote po jednom, len neobmedzený administrátor.", false, true),
  f("synthesisIdProfiles", "Synthesis ID — sdílené profily a nastavení", "Synthesis ID — zdieľané profily a nastavenia",
    "Citlivé: sdílené dětské profily a společné nastavení rodiny napříč projekty se Samem. Adresa a vlastní situace zůstávají jen v Bezpečně se Samem, PIN/hesla/tokeny se nikdy nesynchronizují. Výchozí vypnuto.",
    "Citlivé: zdieľané detské profily a spoločné nastavenia rodiny naprieč projektmi so Samom. Adresa a vlastná situácia zostávajú len v Bezpečne so Samom, PIN/heslá/tokeny sa nikdy nesynchronizujú. Predvolene vypnuté.", false, true),
  f("crossAppUnlock", "Synthesis ID — odemykání napříč aplikacemi", "Synthesis ID — odomykanie naprieč aplikáciami",
    "Citlivé: odemčení tematické minihry pokrokem v Matematice se Samem, jen agregát bez surového pokroku a jen se souhlasem rodiče s propojením. Výchozí vypnuto.",
    "Citlivé: odomknutie tematickej minihry pokrokom v Matematike so Samom, len agregát bez surového pokroku a len so súhlasom rodiča s prepojením. Predvolene vypnuté.", false, true),
];
export const SYNTHESIS_ID_KEYS = SYNTHESIS_ID_FEATURES.map((x) => x.key);

export const PREPARED_PROJECTS = [
  {
    productId: "MATEMATIKA_SE_SAMEM",
    name: { cs: "Matematika se Samem", sk: "Matematika so Samom" },
    description: {
      cs: "Škola hrou pro 1.–5. třídu. Připravený projekt: veřejně neaktivní, typy licencí zatím nerozhodnuté.",
      sk: "Škola hrou pre 1.–5. ročník. Pripravený projekt: verejne neaktívny, typy licencií zatiaľ nerozhodnuté.",
    },
    entitlements: [],
    features: [
      f("worldGrade1", "Svět 1. třídy — Samův les", "Svet 1. ročníka — Samov les",
        "Mise 1. třídy. Postavený svět; platí až po aktivaci projektu.",
        "Misie 1. ročníka. Postavený svet; platí až po aktivácii projektu.", true, false),
      f("worldGrade2", "Svět 2. třídy — Městečko a obchod", "Svet 2. ročníka — Mestečko a obchod",
        "Mise 2. třídy. Postavený svět; platí až po aktivaci projektu.",
        "Misie 2. ročníka. Postavený svet; platí až po aktivácii projektu.", true, false),
      f("worldGrade3", "Svět 3. třídy — Samova dílna", "Svet 3. ročníka — Samova dielňa",
        "Vývojové: svět 3. třídy zatím není postavený. Výchozí vypnuto.",
        "Vývojové: svet 3. ročníka zatiaľ nie je postavený. Predvolene vypnuté.", false, true),
      f("worldGrade4", "Svět 4. třídy — Samova výprava", "Svet 4. ročníka — Samova výprava",
        "Vývojové: svět 4. třídy zatím není postavený. Výchozí vypnuto.",
        "Vývojové: svet 4. ročníka zatiaľ nie je postavený. Predvolene vypnuté.", false, true),
      f("worldGrade5", "Svět 5. třídy — Kuchyně a laboratoř", "Svet 5. ročníka — Kuchyňa a laboratórium",
        "Vývojové: svět 5. třídy zatím není postavený. Výchozí vypnuto.",
        "Vývojové: svet 5. ročníka zatiaľ nie je postavený. Predvolene vypnuté.", false, true),
      f("sync", "Synchronizace", "Synchronizácia",
        "Citlivé: synchronizace pokroku mezi zařízeními se souhlasem rodiče. Výchozí vypnuto, serverová část neběží.",
        "Citlivé: synchronizácia pokroku medzi zariadeniami so súhlasom rodiča. Predvolene vypnuté, serverová časť nebeží.", false, true),
      f("statistics", "Anonymní statistiky", "Anonymné štatistiky",
        "Citlivé: anonymní souhrnné statistiky bez identifikace dětí. Výchozí vypnuto.",
        "Citlivé: anonymné súhrnné štatistiky bez identifikácie detí. Predvolene vypnuté.", false, true),
      f("feedback", "Zpětná vazba rodičů", "Spätná väzba rodičov",
        "Citlivé: odesílání podnětů rodičů na server. Výchozí vypnuto, serverová část neběží.",
        "Citlivé: odosielanie podnetov rodičov na server. Predvolene vypnuté, serverová časť nebeží.", false, true),
      f("registration", "Registrace účtu rodiče", "Registrácia účtu rodiča",
        "Citlivé: zakládání účtů rodičů (Synthesis ID). Výchozí vypnuto do rozhodnutí o licencích.",
        "Citlivé: zakladanie účtov rodičov (Synthesis ID). Predvolene vypnuté do rozhodnutia o licenciách.", false, true),
      ...SYNTHESIS_ID_FEATURES,
    ],
  },
  {
    productId: "SAMOVY_MINIHY",
    name: { cs: "Samovy minihry", sk: "Samove minihry" },
    description: {
      cs: "Dětské minihry se Samem. Připravený projekt: veřejně neaktivní do etapy 0.18 / alfa 0.1.0, serverová část neběží.",
      sk: "Detské minihry so Samom. Pripravený projekt: verejne neaktívny do etapy 0.18 / alfa 0.1.0, serverová časť nebeží.",
    },
    entitlements: [],
    features: [
      ...MINIHY_GAMES.map(([id, cs, sk]) => f(
        `game_${id}`, `Hra: ${cs}`, `Hra: ${sk}`,
        "Vypnutá hra se nesmí spustit žádnou cestou. Platí až po aktivaci projektu.",
        "Vypnutá hra sa nesmie spustiť žiadnou cestou. Platí až po aktivácii projektu.",
        true, false,
      )),
      f("age_2_4", "Věková kategorie 2–4 roky", "Veková kategória 2–4 roky",
        "Hry a variace pro nejmladší kategorii. Platí až po aktivaci projektu.",
        "Hry a variácie pre najmladšiu kategóriu. Platí až po aktivácii projektu.", true, false),
      f("age_4_6", "Věková kategorie 4–6 let", "Veková kategória 4–6 rokov",
        "Hry a variace pro kategorii 4–6 let. Platí až po aktivaci projektu.",
        "Hry a variácie pre kategóriu 4–6 rokov. Platí až po aktivácii projektu.", true, false),
      f("age_6_9", "Věková kategorie 6–9 let", "Veková kategória 6–9 rokov",
        "Hry a variace pro kategorii 6–9 let. Platí až po aktivaci projektu.",
        "Hry a variácie pre kategóriu 6–9 rokov. Platí až po aktivácii projektu.", true, false),
      f("pairing", "Párování přes rodinné ID", "Párovanie cez rodinné ID",
        "Citlivé: párování zařízení přes rodinný kód/QR za PINem. Výchozí vypnuto, serverová část neběží.",
        "Citlivé: párovanie zariadení cez rodinný kód/QR za PIN-om. Predvolene vypnuté, serverová časť nebeží.", false, true),
      f("sync", "Synchronizace", "Synchronizácia",
        "Citlivé: synchronizace pokroku se souhlasem rodiče za PINem. Výchozí vypnuto, serverová část neběží. PIN se nikdy nesynchronizuje.",
        "Citlivé: synchronizácia pokroku so súhlasom rodiča za PIN-om. Predvolene vypnuté, serverová časť nebeží. PIN sa nikdy nesynchronizuje.", false, true),
      f("statistics", "Anonymní statistiky", "Anonymné štatistiky",
        "Citlivé: anonymní souhrnné statistiky bez identifikace dětí. Výchozí vypnuto.",
        "Citlivé: anonymné súhrnné štatistiky bez identifikácie detí. Predvolene vypnuté.", false, true),
      f("feedback", "Zpětná vazba rodičů", "Spätná väzba rodičov",
        "Citlivé: odesílání podnětů rodičů na server. Výchozí vypnuto, serverová část neběží.",
        "Citlivé: odosielanie podnetov rodičov na server. Predvolene vypnuté, serverová časť nebeží.", false, true),
      f("registration", "Registrace účtu rodiče", "Registrácia účtu rodiča",
        "Citlivé: zakládání účtů rodičů (Synthesis ID). Výchozí vypnuto do schválené etapy.",
        "Citlivé: zakladanie účtov rodičov (Synthesis ID). Predvolene vypnuté do schválenej etapy.", false, true),
      ...SYNTHESIS_ID_FEATURES,
    ],
  },
  {
    productId: "PRIBEH_SE_SAMEM",
    name: { cs: "Příběh se Samem", sk: "Príbeh so Samom" },
    description: {
      cs: "Příběhy se Samem. Připravený projekt: veřejně neaktivní, v Controlu jde otevřít a nastavit předem.",
      sk: "Príbehy so Samom. Pripravený projekt: verejne neaktívny, v Controli sa dá otvoriť a nastaviť vopred.",
    },
    entitlements: [],
    features: [
      f("statistics", "Anonymní statistiky", "Anonymné štatistiky",
        "Citlivé: anonymní souhrnné statistiky bez identifikace dětí. Výchozí vypnuto.",
        "Citlivé: anonymné súhrnné štatistiky bez identifikácie detí. Predvolene vypnuté.", false, true),
      f("feedback", "Zpětná vazba rodičů", "Spätná väzba rodičov",
        "Citlivé: odesílání podnětů rodičů na server. Výchozí vypnuto, serverová část neběží.",
        "Citlivé: odosielanie podnetov rodičov na server. Predvolene vypnuté, serverová časť nebeží.", false, true),
      ...SYNTHESIS_ID_FEATURES,
    ],
  },
  {
    productId: "TATO_NEBLBNI",
    name: { cs: "Táto, neblbni", sk: "Tato, neblbni" },
    description: {
      cs: "Projekt Táto, neblbni. Připravený projekt: veřejně neaktivní, v Controlu jde otevřít a nastavit předem.",
      sk: "Projekt Tato, neblbni. Pripravený projekt: verejne neaktívny, v Controli sa dá otvoriť a nastaviť vopred.",
    },
    entitlements: [],
    features: [
      f("statistics", "Anonymní statistiky", "Anonymné štatistiky",
        "Citlivé: anonymní souhrnné statistiky bez identifikace osob. Výchozí vypnuto.",
        "Citlivé: anonymné súhrnné štatistiky bez identifikácie osôb. Predvolene vypnuté.", false, true),
      f("feedback", "Zpětná vazba", "Spätná väzba",
        "Citlivé: odesílání podnětů na server. Výchozí vypnuto, serverová část neběží.",
        "Citlivé: odosielanie podnetov na server. Predvolene vypnuté, serverová časť nebeží.", false, true),
    ],
  },
  {
    productId: "PIKTOS",
    name: { cs: "Piktos", sk: "Piktos" },
    description: {
      cs: "Komunikace piktogramy a hlasem pro děti i dospělé (AAC). Projekt připravený v Controlu, veřejně neaktivní.",
      sk: "Komunikácia piktogramami a hlasom pre deti aj dospelých (AAC). Projekt pripravený v Controli, verejne neaktívny.",
    },
    entitlements: [],
    features: [
      f("synthesisId", "Synthesis ID — účet rodiče", "Synthesis ID — účet rodiča",
        "Citlivé: účet rodiče / přihlášení přes Synthesis ID. Výchozí vypnuto; zapnutí jen neomezený administrátor po aktivaci projektu a právní revizi.",
        "Citlivé: účet rodiča / prihlásenie cez Synthesis ID. Predvolene vypnuté; zapnutie len neobmedzený administrátor po aktivácii projektu a právnej revízii.", false, true),
      f("syncCustomCards", "Synchronizace vlastních kartiček", "Synchronizácia vlastných kartičiek",
        "Citlivé: synchronizace vlastních kartiček rodiče mezi zařízeními. Výchozí vypnuto, serverová část neběží, žádná data dítěte.",
        "Citlivé: synchronizácia vlastných kartičiek rodiča medzi zariadeniami. Predvolene vypnuté, serverová časť nebeží, žiadne dáta dieťaťa.", false, true),
      f("sharedProfiles", "Sdílené profily", "Zdieľané profily",
        "Citlivé: sdílené profily napříč Synthesis. Výchozí vypnuto do právní revize/DPIA.",
        "Citlivé: zdieľané profily naprieč Synthesis. Predvolene vypnuté do právnej revízie/DPIA.", false, true),
      f("statistics", "Anonymní statistiky", "Anonymné štatistiky",
        "Citlivé: anonymní souhrnné statistiky bez identifikace dětí. Výchozí vypnuto.",
        "Citlivé: anonymné súhrnné štatistiky bez identifikácie detí. Predvolene vypnuté.", false, true),
      f("feedback", "Zpětná vazba rodičů", "Spätná väzba rodičov",
        "Odesílání podnětů rodičů na server. Výchozí vypnuto, serverová část neběží.",
        "Odosielanie podnetov rodičov na server. Predvolene vypnuté, serverová časť nebeží.", false, false),
    ],
  },
];

export const PLATFORM_PROJECTS = [
  ["SYNTHESIS_CONTROL", "SYNTHESIS | Control"],
  ["SYNTHESIS_CHAT", "SYNTHESIS | Chat"],
  ["SYNTHESIS_DASHBOARD", "SYNTHESIS | Dashboard"],
  ["SYNTHESIS_SID", "SYNTHESIS | SiD"],
  ["SYNTHESIS_MAIL", "SYNTHESIS | Mail"],
  ["SYNTHESIS_SOUBORY", "SYNTHESIS | Soubory"],
  ["SYNTHESIS_STATUS", "SYNTHESIS | Status"],
].map(([productId, name]) => ({
  productId, name: { cs: name, sk: name },
  description: {
    cs: "Platformní položka Synthesis v registru Controlu; připravená a skrytá, aktivace jen výslovně administrátorem.",
    sk: "Platformná položka Synthesis v registri Controlu; pripravená a skrytá, aktivácia len výslovne administrátorom.",
  },
  entitlements: [], platform: true,
  features: [
    f("core", "Jádro služby", "Jadro služby",
      "Základní běh platformní služby Synthesis.",
      "Základný beh platformnej služby Synthesis.", true, false),
    f("agentApi", "Agentní API", "Agentné API",
      "Agentní endpointy podle RBAC.",
      "Agentné endpointy podľa RBAC.", true, false),
    f("health", "Health kontrola", "Health kontrola",
      "Health a stav služby pro monitoring.",
      "Health a stav služby pre monitoring.", true, false),
  ],
}));
PREPARED_PROJECTS.push(...PLATFORM_PROJECTS);

export function preparedProject(productId) {
  return PREPARED_PROJECTS.find((p) => p.productId === productId) ?? null;
}

// Idempotentní seed připravených projektů. Existující projekt se
// nikdy nepřepisuje (stav, název ani zapnutí přepínačů); doplní se
// jen chybějící přepínače z registru s jejich výchozí hodnotou.
export function seedPreparedProjects(db, nowIso, audit = null) {
  const insFeature = db.prepare(
    `INSERT OR IGNORE INTO features
       (product_id, key, name, description, default_enabled, enabled, sensitive)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const project of PREPARED_PROJECTS) {
    const existing = db
      .prepare("SELECT product_id FROM products WHERE product_id = ?")
      .get(project.productId);
    if (!existing) {
      db.prepare(
        `INSERT INTO products
           (product_id, name, description, entitlements_json, created_at, updated_at, status, activated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'prepared', NULL)`,
      ).run(
        project.productId,
        project.name.cs,
        project.description.cs,
        JSON.stringify(project.entitlements),
        nowIso(),
        nowIso(),
      );
      audit?.("product_prepared", {
        productId: project.productId,
        detail: { features: project.features.map((x) => x.key), actor: "seed" },
      });
    }
    for (const feature of project.features) {
      insFeature.run(
        project.productId, feature.key, feature.name.cs,
        feature.description.cs,
        feature.defaultEnabled ? 1 : 0,
        feature.defaultEnabled ? 1 : 0,
        feature.sensitive ? 1 : 0,
      );
    }
  }
}

// Resolver přepínačů pro klienta/backend projektu. Pořadí:
// uložená hodnota z Controlu > výchozí hodnota registru.
// Selhání Controlu (remoteMap null) nebo chybějící klíč:
// citlivé přepínače vždy vypnuté (fail-closed), necitlivé obsahové
// přepínače drží výchozí hodnotu, aby offline hraní/učení běželo.
export function resolveFeatures(definitions, remoteMap) {
  const out = {};
  for (const def of definitions) {
    const remote = remoteMap && typeof remoteMap === "object"
      ? remoteMap[def.key] : undefined;
    if (typeof remote === "boolean") out[def.key] = remote;
    else out[def.key] = def.sensitive ? false : def.defaultEnabled;
  }
  return out;
}

// Propojení všech projektů, licencí a SiD (Jiří 25. 12. 2026
// 10:30 a 10:50 „vše opravit dodělat a nasadit jako balík"):
// každý projekt má oprávnění k funkcím (entitlement) a
// přepínače propojení. Citlivé výchozí vypnuté (fail-closed),
// zapnutí je brána. Existující hodnoty se nikdy nepřepisují,
// jen se doplní chybějící. Veřejný stav: připravený projekt
// skrytý, Táta má právo veřejný (hlavní portál Synthesis).
export const PROPOJENI_ENTITLEMENTS = {
  BEZPECNE_SE_SAMEM: ["sam.training.core"],
  TATA_MA_PRAVO: ["tata.core"],
  MATEMATIKA_SE_SAMEM: ["matematika.core"],
  SAMOVY_MINIHY: ["minihry.core"],
  PIKTOS: ["piktos.core"],
  PRIBEH_SE_SAMEM: ["pribeh.core"],
  TATO_NEBLBNI: ["tato-neblbni.core"],
  PRVNI_POMOC_SE_SAMEM: ["pomoc.core"],
  RODINNY_KALENDAR: ["kalendar.core"],
  CTENI_SE_SAMEM: ["cteni.core"],
  SAMUV_SVET_KOLEM_NAS: ["svet.core"],
  SYNTHESIS_KOLEBKA: ["kolebka.core"],
};
export const PROPOJENI_FEATURES = [
  ...SYNTHESIS_ID_FEATURES,
  f("sync", "Synchronizace", "Synchronizácia",
    "Citlivé: synchronizace pokroku a nastavení se souhlasem rodiče. PIN, hesla, tokeny ani klíče se nikdy nesynchronizují. Výchozí vypnuto.",
    "Citlivé: synchronizácia pokroku a nastavení so súhlasom rodiča. PIN, heslá, tokeny ani kľúče sa nikdy nesynchronizujú. Predvolene vypnuté.", false, true),
  f("statistics", "Anonymní statistiky", "Anonymné štatistiky",
    "Citlivé: anonymní souhrnné statistiky bez identifikace dětí. Výchozí vypnuto.",
    "Citlivé: anonymné súhrnné štatistiky bez identifikácie detí. Predvolene vypnuté.", false, true),
  f("feedback", "Zpětná vazba", "Spätná väzba",
    "Odesílání podnětů na server. Výchozí vypnuto.",
    "Odosielanie podnetov na server. Predvolene vypnuté.", false, false),
  f("licenceControl", "Licence přes Control", "Licencia cez Control",
    "Ověřování licence a oprávnění přes Synthesis Control, jeden licenční systém napříč projekty. Výchozí zapnuto.",
    "Overovanie licencie a oprávnení cez Synthesis Control, jeden licenčný systém naprieč projektmi. Predvolene zapnuté.", true, false),
  f("sluzbySynthesis", "Služby Synthesis", "Služby Synthesis",
    "Rozcestník služeb Synthesis z Controlu; u dětí jen v rodičovské sekci. Výchozí zapnuto.",
    "Rozcestník služieb Synthesis z Controlu; u detí len v rodičovskej sekcii. Predvolene zapnuté.", true, false),
];
export function seedPropojeni(db, nowIso, audit = null) {
  const insFeature = db.prepare(
    `INSERT OR IGNORE INTO features
       (product_id, key, name, description, default_enabled, enabled, sensitive)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const products = db.prepare(
    "SELECT product_id, status, entitlements_json FROM products",
  ).all();
  for (const row of products) {
    const wanted = PROPOJENI_ENTITLEMENTS[row.product_id] ?? [];
    let current = [];
    try { current = JSON.parse(row.entitlements_json || "[]"); }
    catch { current = []; }
    const merged = [...new Set([...current, ...wanted])];
    if (merged.length !== current.length) {
      db.prepare(
        "UPDATE products SET entitlements_json = ?, updated_at = ? WHERE product_id = ?",
      ).run(JSON.stringify(merged), nowIso(), row.product_id);
      audit?.("entitlements_seeded", {
        productId: row.product_id,
        detail: { entitlements: merged, actor: "seed-propojeni" },
      });
    }
    const features = PLATFORM_PROJECTS.some((x) => x.productId === row.product_id)
      ? (PLATFORM_PROJECTS.find((x) =>
          x.productId === row.product_id)?.features ?? [])
      : row.product_id === "PRVNI_POMOC_SE_SAMEM"
      ? PROPOJENI_FEATURES.filter((x) =>
          ["statistics", "feedback", "licenceControl", "sluzbySynthesis"]
            .includes(x.key))
      : PROPOJENI_FEATURES;
    for (const feature of features) {
      // Jiří 25. 12. 2026 10:56: citlivé přepínače dle
      // potřeb — propojení zapnuté, freeCall/safetyExit
      // v tomto seznamu nejsou a zůstávají vypnuté.
      const enabled = true;
      insFeature.run(
        row.product_id, feature.key, feature.name.cs,
        feature.description.cs,
        feature.defaultEnabled ? 1 : 0,
        enabled ? 1 : 0,
        feature.sensitive ? 1 : 0,
      );
    }
  }
  // Přepínače propojení zapnuté dle potřeb (Jiří 25. 12.
  // 2026 10:56), jen nikdy nepřepnuté (version 1); ruční
  // vypnutí administrátorem se restartem nepřepíše.
  // freeCall a safetyExit zůstávají vypnuté.
  db.prepare(
    `UPDATE features SET enabled = 1
     WHERE version = 1 AND updated_at IS NULL AND key IN
       ('synthesisId','synthesisIdProfiles','crossAppUnlock',
        'sync','statistics','feedback','registration','pairing',
        'syncCustomCards','sharedProfiles',
        'licenceControl','sluzbySynthesis')`,
  ).run();
  // Veřejný stav podle skutečnosti: připravený projekt není
  // veřejný, Táta má právo je hlavní veřejný portál.
  try {
    db.prepare(
      `UPDATE project_directory_entries SET visibility = 'hidden', updated_at = ?
       WHERE product_id IN (SELECT product_id FROM products WHERE status = 'prepared')
         AND visibility = 'public'`,
    ).run(nowIso());
    db.prepare(
      `UPDATE project_directory_entries SET visibility = 'public', updated_at = ?
       WHERE product_id = 'TATA_MA_PRAVO' AND visibility = 'hidden'`,
    ).run(nowIso());
  } catch { /* tabulka rozcestníku ještě nemusí existovat */ }
}
