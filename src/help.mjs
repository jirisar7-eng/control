import { CONNECTOR_HELP_TOPICS } from "./help-connector.mjs";
// Detailní nápověda Synthesis Controlu (Jiří 16. 12. 2026
// 22:52): jedno téma = jedna přehledná karta/stránka, hledání
// v nápovědě i v příkazové paletě. Texty odpovídají skutečným
// funkcím 1.20.13; co je backlog, je označené jako připravované.
// Žádná tajemství, žádné dětské údaje.
export const HELP_TOPICS = [
  { id: "zaciname", group: "Začátek a projekty", related: ["projekty-stavy", "pozornost-oznameni", "zkratky"], title: "Začínáme: pevné menu Globální + Projekt",
    summary: "Jedno menu všude stejně: globální sekce nahoře, sekce aktuálního projektu pod nimi.",
    keywords: "zacatek pevne menu globalni projekt vyber projektu multisite navigace rozvrzeni",
    sections: [
      { h: "Globální (všechny projekty)", items: [
        "Menu je pořád stejné. Nahoře je Globální: Přehled (co vyžaduje pozornost, nedávné projekty, stav služeb), Projekty (seznam jako tabulka, uložené pohledy, záložka Veřejný rozcestník), Agenti a konektory, Provoz a audit a Nastavení (včetně nápovědy).",
        "Vidíte jen projekty, na které má váš účet oprávnění. Položky bez oprávnění se v menu nezobrazí.",
        "Projekt přepnete přepínačem nahoře (hledání i bez diakritiky, nedávné první, odznaky pozornosti, položka Globální). Přepnutí zachová sekci, ve které právě jste.",
      ]},
      { h: "Projekt: aktuální projekt", items: [
        "Pod globální částí je Projekt s názvem aktuálního projektu: Nástěnka projektu (záložka Statistiky), Obsah, Lidé a role, Podpora a Licence a klíče (licence, instalace, API klíče i přepínače funkcí). Sloučená témata jsou záložky uvnitř sekce.",
        "Sekce, kterou projekt nemá (např. obsah aplikace u projektu bez webu), zůstane v menu šedě s vysvětlením — nemizí.",
        "Na mobilu je dole pevných 5 položek: Přehled s odznakem pozornosti, Projekty, Hledat uprostřed, aktuální projekt názvem a Menu (celé menu jako sheet zdola). Hledání je command palette se skupinami Nedávné / Sekce / Akce; otevřete ho ťuknutím, klávesou / nebo Ctrl/Cmd+K.",
        "Staré odkazy na sekce (např. #tickety, #prepinace, #rozcestnik) dál fungují a přesměrují na nové umístění.",
      ]},
    ]},
  { id: "projekty-stavy", group: "Začátek a projekty", related: ["zaciname", "pripojeni-api-klic", "caste-problemy"], title: "Projekty a jejich stavy",
    summary: "Aktivní, připravený (veřejně neaktivní) a archivovaný projekt.",
    keywords: "projekt aktivni pripraveny prepared archivovany stav aktivace",
    sections: [
      { h: "Aktivní", items: ["Projekt je veřejně aktivní: aplikace dostává přepínače a licence podle nastavení."] },
      { h: "Připravený — veřejně neaktivní", items: [
        "Přepínače, oprávnění a API klíče jdou nastavit předem, ale veřejné API projekt odmítá jako neexistující.",
        "Aktivovat ho smí jen neomezený administrátor v detailu projektu, výslovně a s potvrzením. Ani API klíč připravený projekt sám neaktivuje.",
      ]},
      { h: "Archivovaný", items: [
        "Archivovaný projekt nejde otevřít do ovládání ani měnit jeho data a jeho API klíč server odmítá. Data zůstávají, obnovení je v detailu projektu.",
        "Pozor: archivace zatím sama nevypíná veřejné čtení přepínačů a menu projektu — je to otevřené rozhodnutí. Nespoléhejte na archivaci jako na vypnutí veřejného přístupu.",
        "Nikdy neaktivovaný projekt se po obnovení vrátí do stavu připravený, ne aktivní.",
      ]},
      { h: "Nový projekt", items: [
        "Zakládá jen neomezený administrátor formulářem u výběru projektu, výchozí stav je připravený (veřejně neaktivní, karta rozcestníku skrytá). Přepínače funkcí zadejte rovnou při založení. Přes API jde stav zvolit polem status (prepared/active); bez něj zůstává active kvůli kompatibilitě.",
      ]},
    ]},
  { id: "rozcestnik-projektu", group: "Začátek a projekty", related: ["projekty-stavy", "zaciname", "obsah"], title: "Rozcestník projektů bez nového nasazení",
    summary: "Veřejná stránka /projekty, API a embed se plní z Controlu; nový projekt se přidá jen úpravou v administraci.",
    keywords: "rozcestnik projekty verejna stranka embed vlozeni api karty viditelnost pripravujeme",
    sections: [
      { h: "Jak přidat projekt bez nasazení", items: [
        "Záložka Projekty › Veřejný rozcestník ukazuje všechny karty včetně skrytých. Každý projekt založený v Controlu tam má automaticky skrytý návrh karty; stačí doplnit odkaz a zapnout viditelnost Veřejná. Změna se projeví hned na veřejné stránce /projekty, ve veřejném API i ve vložených rozcestnících — bez nasazení na VPS a bez úpravy webu.",
        "Ruční záznam bez projektu (typ Tátova cesta na hlavní doméně) založí neomezený administrátor formulářem v téže sekci; je to jen karta s odkazem, přístup na cílový web není potřeba. Ruční záznam jde smazat, záznam propojený na projekt jen skrýt (automatika by ho jinak založila znovu).",
        "Upravovat, zakládat, mazat a měnit viditelnost smí jen neomezený administrátor přihlášený v Controlu. Omezený účet vidí jen záznamy svých projektů a veřejné ruční záznamy a nic nemění. Agentní token konektoru rozcestník měnit ani publikovat nemůže, ani s právy admin:write.",
      ]},
      { h: "Viditelnost není aktivace", items: [
        "Zapnutí viditelnosti kartu jen ukáže v rozcestníku. Připravený (prepared) projekt tím není aktivovaný: přepínače, licence ani API projektu dál veřejně neexistují a karta nese označení Připravujeme. Aktivace projektu je dál samostatná výslovná akce v detailu projektu.",
        "Archivovaný projekt se v rozcestníku veřejně neukáže nikdy, i kdyby karta měla viditelnost Veřejná. Adresa karty musí být https na tatovacesta.cz nebo subdoméně, jinak ji server odmítne uložit a ven by nešla ani při ručním zásahu do databáze.",
        "Nabídka Služby Synthesis na projektech čte /v1/public/projects?view=launcher: navíc veřejné karty bez adresy jako připravované a neklikací a skupinu karty (rodina Sama / Synthesis / další projekty Synthesis, nastavuje se u karty). Bez adresy se karta na stránce /projekty ani v API bez view neukáže; skrytá karta ven nejde nikam.",
        "Počáteční karty: Tátova cesta a Bezpečně se Samem veřejné, Matematika se Samem a Samovy minihry skryté s označením Připravujeme, dokud jim správce viditelnost nezapne (s odkazem jako běžící, bez odkazu jako připravované v nabídce Služby).",
      ]},
      { h: "Vložení na jiný web (embed)", items: [
        "V záložce Projekty › Veřejný rozcestník je kopírovatelný vkládací úryvek: prázdný prvek a skript /projekty/embed.js. Vložení na konkrétní web musí jednou udělat někdo, kdo tam má přístup; pak už se seznam na tom webu aktualizuje sám z Controlu. Totéž platí pro hlavní doménu i pro každý další web nebo portál, který se na Control napojí později.",
        "Embed je obecný: data-synthesis-projects určuje cílový prvek, data-lang jazyk (cs/sk), data-category zužuje na kategorii a data-api umí přepsat adresu veřejného API. Karty se staví bezpečně přes DOM, data z API se nevkládají jako HTML.",
        "Veřejné API GET /v1/public/projects vrací jen veřejné karty (název, popis, odkaz, kategorie, ikona, barva, označení, pořadí) bez interních ID projektů a smí ho číst jakýkoli web. Slovenská varianta stránky je /projekty?lang=sk, chybějící slovenský text padá na češtinu.",
      ]},
    ]},
  { id: "pripojeni-api-klic", group: "Projekt a připojení", related: ["api-klice", "projekty-stavy", "caste-problemy"], title: "Připojení projektu přes Synthesis API klíč",
    summary: "Krok za krokem: registrace, klíč, serverové prostředí, heartbeat.",
    keywords: "pripojeni projekt api klic heartbeat manifest schopnosti registrace",
    sections: [
      { h: "Postup", items: [
        "1. V Controlu otevřete projekt a sekci Synthesis API klíče.",
        "2. Vytvořte klíč pro správné prostředí (produkce/test) jen s potřebnými scopes. Hodnota se ukáže právě jednou — zkopírujte ji hned.",
        "3. Klíč vložte jen do serverového prostředí projektu (proměnná prostředí backendu). Nikdy do APK, webového bundlu, chatu, Notionu ani Gitu.",
        "4. Backend projektu pošle heartbeat s manifestem schopností (features, content, media, menu, licences, support, stats) a verzí.",
        "5. Na kartě projektu a v seznamu klíčů pak vidíte stav připojení a poslední použití klíče.",
      ]},
      { h: "Když připojení nefunguje", items: [
        "Zkontrolujte prostředí klíče, scopes a jestli klíč nebyl zneplatněný.",
        "Připravený projekt heartbeat přijme, ale veřejné přepínače ani licence nevydá, dokud není aktivovaný.",
        "Archivovaný projekt API klíč odmítá, dokud ho správce neobnoví.",
      ]},
    ]},
  { id: "capability-openapi", group: "Projekt a připojení", related: ["api-klice", "pripojeni-api-klic", "projekty-stavy"], title: "Capability manifest a OpenAPI kontrakt",
    summary: "Co projekt umí přes bránu Sofie a strojový kontrakt API za klíčem.",
    keywords: "capability manifest schopnosti projektu openapi kontrakt brana sofie operace datove tridy",
    sections: [
      { h: "Capability manifest", items: [
        "Detail projektu ukazuje manifest česky: operace brány (čtení, vyhledávání, obsah, nastavení a přepínače, provozní přehled, nasazení), datové třídy (veřejná, uživatelská metadata, rodinná, dětská, tajemství) a co projekt přijímá (licence, přepínače, obsah, podpora). Každá položka má stav dostupné / připravované / nedostupné / zakázané a poznámku.",
        "Manifest je popisný a sám nic nepovoluje. Oprávnění dál vynucuje server: scopes agentního tokenu, RBAC admin účtu, scope projektového API klíče a politika konektoru. Dětská data a tajemství přes bránu nikdy; citlivý přepínač jen se schvalovacím záznamem.",
        "Připravený projekt má všechny operace jen připravované nebo nedostupné a veřejně neexistuje, dokud ho neomezený administrátor výslovně neaktivuje. Archivovaný projekt má vše nedostupné. Úpravu manifestu smí jen neomezený administrátor a ani ta projekt neaktivuje ani nepovolí zakázané datové třídy.",
        "Strojově: GET /v1/agent/projects/:id/capabilities (agentní token, jen projekty v jeho rozsahu), GET /v1/admin/products/:id/capabilities (admin podle RBAC) a GET /v1/project/capabilities (projektový API klíč, jen vlastní projekt).",
      ]},
      { h: "OpenAPI kontrakt", items: [
        "GET /v1/openapi.json je OpenAPI 3.1 kontrakt celého /v1 (veřejné API, instalace, projektový klíč, agentní konektor, administrace, licence, fronta i info) včetně schémat chyb a bezpečnostních schémat.",
        "Kontrakt není veřejný, stejně jako pravidla /muse/info: otevře ho přihlášený administrátor, agentní token Sofie nebo projektový API klíč. Odkaz najdete v sekci Integrace u API klíčů a v detailu projektu.",
        "Nový projekt zakládá jen neomezený administrátor; ve formuláři je výchozí stav připravený (veřejně neaktivní). Přes API volitelné status prepared/active, bez statusu zůstává active kvůli kompatibilitě starších volání.",
      ]},
    ]},
  { id: "api-klice", group: "Projekt a připojení", related: ["pripojeni-api-klic", "bezpecnost-identity", "roadmapa"], title: "API klíče: scopes, rotace a zneplatnění",
    summary: "Co klíč smí, jak se mění a kam patří a nepatří.",
    keywords: "api klice scopes prostredi rotace zneplatneni prefix hash",
    sections: [
      { h: "Scopes (oprávnění klíče)", items: [
        "heartbeat — ohlášení projektu a schopností. features:read — čtení přepínačů.",
        "content/media/menu/licences/support mají varianty read a write; stats:read čte statistiky. Zápisové scopes jsou citlivé.",
        "Dávejte klíči jen scopes, které projekt skutečně používá (nejmenší přístup). Endpoint bez potřebného scope server odmítne.",
        "Pozor: scope endpointy obsahu, médií, licencí, podpory a statistik jsou zatím připravované; dnes běží heartbeat a features:read.",
      ]},
      { h: "Rotace a zneplatnění", items: [
        "Rotace vytvoří nový klíč a starý zůstane platný, dokud ho nezneplatníte — výměna bez výpadku. Zneplatněný klíč rotovat nejde; vytvořte nový.",
        "Klíče zatím nemají expiraci: platí, dokud je nezneplatníte. Expirace a připomínka rotace jsou připravované (viz Roadmapa). Klíč bez použití přes 30 dní Control ukáže v centru pozornosti.",
        "Zneplatnění platí okamžitě: projekt se starým klíčem přestane být ověřený.",
        "V seznamu je jen prefix klíče, scopes, prostředí a poslední použití. Hodnota se ukáže právě jednou při vytvoření; v databázi je jen její hash.",
        "Vytvářet, rotovat a zneplatňovat smí jen neomezený administrátor. Každá akce je v auditu bez hodnoty klíče.",
      ]},
    ]},
  { id: "prepinace", group: "Projekt a připojení", related: ["bezpecnost-identity", "audit", "licence"], title: "Přepínače a citlivé funkce",
    summary: "Rozsah jen tento projekt, potvrzení dopadů, fail-closed.",
    keywords: "prepinace funkce citlive potvrzeni dopady fail closed",
    sections: [
      { h: "Jak přepínače fungují", items: [
        "Přepínač platí jen pro tento projekt a všechny jeho instalace — ne globálně a ne pro jednotlivou licenci.",
        "Zobrazený stav je potvrzený stav ze serveru. Aplikace si přepínače obnoví při startu, návratu do popředí a každých 15 minut.",
        "Když Control nebo klíč selže, citlivé funkce zůstávají vypnuté (fail-closed), obsahové drží výchozí stav pro offline.",
      ]},
      { h: "Citlivé funkce", items: [
        "Citlivou funkci jde změnit jen po potvrzení v dialogu s dopady; zrušení nic nemění.",
        "Citlivé funkce jsou výchozí vypnuté do odborné a právní revize. Zapnutí v Controlu samo neruší žádné bezpečnostní verdikty.",
        "Každá změna je v auditu a po uložení se ověří zpětným čtením ze serveru.",
      ]},
    ]},
  { id: "licence", group: "Projekt a připojení", related: ["prepinace", "uzivatele-rbac", "statistiky"], title: "Licence a instalace",
    summary: "Pseudonymní licenční klíče instalací, typy užívání, limity profilů.",
    keywords: "licence instalace klice limity skola organizace zneplatnit obnovit",
    sections: [
      { h: "Licenční klíče instalací", items: [
        "Každá instalace aplikace dostane pseudonymní licenční klíč. Neobsahuje jméno, adresu, polohu ani údaje dítěte.",
        "V seznamu instalací lze hledat a filtrovat podle stavu, klíč zneplatnit a zase obnovit. Akce jsou v auditu.",
      ]},
      { h: "Typy užívání (Bezpečně se Samem)", items: [
        "Domácí licence je okamžitá při registraci (5 profilů zdarma). Škola, kroužek a organizace až po schválení administrátorem a ověření e-mailu; škola se registruje školním e-mailem na doméně školy.",
        "Vše je zdarma. Limity profilů podle typu užívání a žádosti o navýšení se řeší v sekci Licence.",
      ]},
    ]},
  { id: "uzivatele-rbac", group: "Lidé a podpora", related: ["nastaveni-systemu", "ucet-session", "bezpecnost-identity"], title: "Uživatelé, role, RBAC a dobrovolníci",
    summary: "Společné účty, oprávnění zvlášť pro každý projekt, nejmenší přístup.",
    keywords: "uzivatele role rbac opravneni dobrovolnici pozvanka omezeny neomezeny",
    sections: [
      { h: "Admin účty a RBAC", items: [
        "Účty a role jsou společné, oprávnění platí zvlášť pro každý projekt. Omezený účet vidí jen přidělené projekty, server to vynucuje i na přímém API.",
        "Neomezený administrátor vidí všechny projekty a smí zakládat projekty, pozvánky a API klíče.",
        "Nový admin účet vzniká pozvánkou z Controlu; veřejná registrace není. Posledního administrátora nejde snížit.",
      ]},
      { h: "Dobrovolníci (Bezpečně se Samem)", items: [
        "Dobrovolník vidí jen práci podle své role a individuálních oprávnění. Žádná role neopravňuje ke kontaktu s dítětem.",
        "E-smlouva musí být schválená, teprve pak lze udělit roli. Školení a ověření totožnosti se nedají obejít oprávněním.",
        "Dětské profily, hovory ani trezor v Controlu nejsou a administrátor je přes Control nevidí.",
      ]},
    ]},
  { id: "obsah", group: "Projekt a připojení", related: ["podpora", "audit", "roadmapa"], title: "Obsah, média, menu webu, přesměrování a publikace",
    summary: "Editace webu a aplikace z administrace, menu webu a přesměrování, koncept → náhled → publikace.",
    keywords: "obsah media menu presmerovani publikace editor puck stranky seo",
    sections: [
      { h: "Obsah a média", items: [
        "Každá sekce, stránka i prvek webu mají být editovatelné z administrace, včetně tlačítek, textů a obrázků.",
        "Obsah prochází konceptem, náhledem a publikací; právní texty vyžadují čtyřoči (schválení jiným editorem).",
        "Knihovna médií vyžaduje alternativní text obrázku. Editor prvků a Puck editor jsou na ploše Web.",
      ]},
      { h: "Menu a přesměrování", items: [
        "Menu webu a přesměrování (301/302) se spravují v sekcích projektu; změny se auditují.",
        "SEO údaje stránek jsou v přehledu webu. Scénáře, moduly a obrázky aktivit zůstávají v balíčku aplikace do odborné revize.",
      ]},
    ]},
  { id: "podpora", group: "Lidé a podpora", related: ["pozornost-oznameni", "obsah", "audit"], title: "Podpora: tickety a podněty",
    summary: "Soukromé tickety dospělých, podněty rodičů, šablony odpovědí.",
    keywords: "podpora tickety podnety sablony odpovedi prirazeni",
    sections: [
      { h: "Tickety", items: [
        "Ticket je soukromá pošta od dospělého uživatele a nikdy se nezveřejňuje. Odpověď jde jen dospělému odesílateli přes systém, nikdy dítěti.",
        "V detailu ticketu je vlákno, přiřazení řešitele a historie. Po vyřízení se e-mail odesílatele smaže.",
        "Šablony odpovědí CZ+SK nic samy neposílají; odpověď odejde až po potvrzení řešitele. Do šablony nepatří osobní údaje.",
      ]},
      { h: "Podněty rodičů", items: [
        "Veřejně se ukáže jen schválený podnět se souhlasem se zveřejněním, vždy bez kontaktu. Kontakt je vidět jen u čekajících.",
      ]},
    ]},
  { id: "statistiky", group: "Lidé a podpora", related: ["audit", "licence", "bezpecnost-identity"], title: "Statistiky",
    summary: "Jen anonymní souhrny s prahem k=5, export do CSV.",
    keywords: "statistiky anonymni export csv prah navstevy treninky",
    sections: [
      { h: "Co statistiky ukazují", items: [
        "Jen anonymní souhrny. Rozpad podle scénáře a zdroje je prahovaný k=5: malé skupiny se slučují, aby nešlo nepřímo identifikovat návštěvníka.",
        "Export do CSV obsahuje tytéž souhrny; buňky 1–4 jsou potlačené. Žádná jména, adresy ani údaje dětí. Export je v auditu bez obsahu.",
      ]},
    ]},
  { id: "audit", group: "Provoz a bezpečnost", related: ["bezpecnost-identity", "nastaveni-systemu", "provoz"], title: "Audit",
    summary: "Kdo, kdy a co změnil; filtr a export do CSV.",
    keywords: "audit zaznamy historie export csv kdo kdy",
    sections: [
      { h: "Auditní záznamy", items: [
        "Citlivé mutace vytvářejí auditní záznam s výsledkem operace. Hodnoty tajemství ani obsah zpráv se do auditu nezapisují.",
        "Audit lze filtrovat a exportovat do CSV podle aktivního filtru (nejvýš 1000 záznamů, bez tajemství, chráněné proti vzorcům v tabulkovém procesoru). Historie konkrétní entity je v jejím detailu.",
        "Nedávná aktivita na globálním Přehledu ukazuje jen druhy akcí a projekty, bez aktérů a cílů.",
      ]},
    ]},
  { id: "provoz", group: "Provoz a bezpečnost", related: ["audit", "caste-problemy", "bezpecnost-identity"], title: "Stav služeb a provoz",
    summary: "Verze a zdraví služeb s časem kontroly, lehká diagnostika.",
    keywords: "provoz stav sluzeb verze health diagnostika status",
    sections: [
      { h: "Provozní přehled", items: [
        "Stav a verze služeb s časem kontroly odpovídají stránce stavu služeb Synthesis.",
        "Diagnostika je lehká: verze, zdraví a poslední chyby bez osobních údajů a bez údajů o serveru.",
        "Když služba neodpovídá, sekce projektu ukáže důvod; globální provozní přehled je v Provoz a audit › Stav služeb.",
      ]},
    ]},
  { id: "brana-projektu", group: "Provoz a bezpečnost", related: ["provoz", "bezpecnost-identity", "projekty-stavy"], title: "Brána projektů (etapa 2)",
    summary: "Čtecí brána projektů a provozní centrum v sekci Provoz.",
    keywords: "brana projektu etapa 2 gateway capability discovery health sofie provozni centrum",
    sections: [
      { h: "Co brána je", items: [
        "Control je jediná brána: projekty se napojují přes API, Sofie mluví jen s Controlem a VPS zůstává jen na nasazení schválených verzí.",
        "První balíček etapy 2 (1.20.36) je jen čtení a zjišťování: discovery, projekty a capability, detail projektu a stav služeb ekosystému. Brána sama nic nezapisuje, neaktivuje připravený projekt, nepublikuje kartu rozcestníku ani nenasazuje.",
        "Provozní centrum je v sekci Provoz › Brána projektů a ukazuje jen projekty podle vašeho oprávnění; připravený projekt a skrytá karta se hlásí pravdivě, nikdy jako veřejně aktivní.",
      ]},
      { h: "Přístup agenta", items: [
        "Agent čte bránu přes GET /v1/agent/gateway, /v1/agent/gateway/projects, /v1/agent/gateway/projects/{productId} a /v1/agent/gateway/health, vždy jen se scopem control:read a jen projekty svého tokenu.",
        "Dobrovolník vidí jen své projekty, přepínače přes konektor nečte a souhrn licencí dostane jen token se scopem licences:read. Každé čtení je v auditu a odpověď nese korelační ID.",
        "Dětská data a tajemství přes bránu nikdy; citlivý přepínač dál jen se schvalovacím záznamem správce.",
      ]},
    ]},
  { id: "bezpecnost-identity", group: "Provoz a bezpečnost", related: ["api-klice", "uzivatele-rbac", "ucet-session"], title: "Bezpečnost: čtyři identity",
    summary: "API klíč projektu ≠ licenční klíč instalace ≠ admin účet člověka ≠ agentní token konektoru.",
    keywords: "bezpecnost identity api klic licence admin ucet rbac tajemstvi",
    sections: [
      { h: "Čtyři různé věci", items: [
        "Synthesis API klíč = identita projektu a prostředí, server-to-server. Patří jen do serverového prostředí projektu.",
        "Licenční klíč = konkrétní instalace aplikace, pseudonymní, bez osobních údajů.",
        "Admin účet + RBAC = člověk a jeho práva zvlášť pro každý projekt. Klíč projektu člověku žádná práva nedává a člověk se klíčem projektu nepřihlašuje.",
        "Agentní token = identita AI agenta (Sofie) nebo dobrovolníka pro konektor: čtení podle scopes a RBAC, admin zápisy jen token Sofie se scopem admin:write (citlivé přepínače jen se schvalovacím záznamem), správu tokenů a politiky agent nikdy. Nenahrazuje přihlášení člověka ani projektový klíč.",
      ]},
      { h: "Pravidla", items: [
        "Tajemství nikdy do chatu, Notionu, Gitu ani do APK a webového bundlu. V Controlu se hodnoty klíčů po vytvoření už nezobrazují.",
        "Citlivé funkce jsou fail-closed: při selhání zůstávají vypnuté. Dětské údaje v Controlu nejsou.",
        "Zálohy z administrace se neřeší; celé VPS je zálohované průběžně.",
      ]},
    ]},
  { id: "caste-problemy", group: "Rejstřík", related: ["pripojeni-api-klic", "projekty-stavy", "provoz"], title: "Časté problémy a řešení",
    summary: "Projekt nejde otevřít, klíč nefunguje, sekce chybí, stav není aktuální.",
    keywords: "problemy reseni chyba nejde otevrit klic nefunguje sekce chybi",
    sections: [
      { h: "Projekt nejde otevřít", items: [
        "Archivovaný projekt otevřít nejde — obnovení je v jeho detailu. Připravený projekt otevřít jde, ale veřejně je neaktivní.",
        "Když projekt v seznamu není, váš účet na něj pravděpodobně nemá oprávnění. Správce ho přidá v nastavení systému.",
      ]},
      { h: "API klíč nefunguje", items: [
        "Ověřte prostředí (produkce/test), scopes a jestli klíč nebyl zneplatněný. Hodnotu klíče zpětně zobrazit nejde — vytvořte nový a starý zneplatněte.",
        "Připravený projekt přepínače přes API nevydá, dokud není aktivovaný. To není chyba klíče.",
      ]},
      { h: "Sekce chybí nebo stav není aktuální", items: [
        "Některé sekce patří jen projektu Bezpečně se Samem; v jiném projektu se nezobrazují.",
        "Zobrazený stav přepínačů je potvrzený stav ze serveru s časem synchronizace. Při rozporu použijte Obnovit v horní liště, na mobilu v nabídce Účet → Obnovit potvrzený stav.",
        "Když jste bez připojení, Control to ukáže nahoře a změny se nemusí uložit — po návratu připojení stav obnovte a změnu zkontrolujte, neopakujte ji naslepo.",
        "Opakované neplatné pokusy o API klíč nebo přihlášení server dočasně omezí (chyba 429) — počkejte a zkuste to znovu, nezkoušejte hodnoty klíčů hádat.",
        "Když vás Control odhlásí, session vypršela nebo ji někdo odhlásil v nastavení účtu. Přihlaste se znovu; neuložené změny ve formulářích se neobnoví.",
      ]},
    ]},
  { id: "slovnicek", group: "Rejstřík", related: ["api-klice", "uzivatele-rbac", "zkratky"], title: "Slovníček pojmů",
    summary: "Projekt, scope, heartbeat, entitlement, prepared, RBAC a další.",
    keywords: "slovnicek pojmy scope heartbeat entitlement prepared rbac manifest",
    sections: [
      { h: "Pojmy", items: [
        "Projekt (produkt) — jeden web/aplikace v Controlu, ovládaný samostatně.",
        "Scope — oprávnění API klíče, například features:read. Klíč smí jen to, co má ve scopes.",
        "Heartbeat — ohlášení projektu Controlu: jsem tady, umím tyhle schopnosti, mám tuhle verzi.",
        "Manifest schopností — seznam modulů projektu (features, content, media, menu, licences, support, stats).",
        "Entitlement — oprávnění licence k funkcím; typy licencí a ceny se rozhodují zvlášť pro každý projekt.",
        "Prepared — připravený, veřejně neaktivní projekt. RBAC — role a oprávnění podle účtu a projektu.",
        "Fail-closed — při selhání se citlivá funkce vypne, ne zapne. Čtyřoči — publikaci schvaluje jiný člověk než autor.",
      ]},
    ]},
  { id: "zkratky", group: "Rejstřík", related: ["zaciname", "pozornost-oznameni", "slovnicek"], title: "Klávesové zkratky a předvolby",
    summary: "Hledání, příkazová paleta, vzhled a hustota zobrazení.",
    keywords: "klavesove zkratky hledani paleta vzhled hustota tema",
    sections: [
      { h: "Zkratky", items: [
        "/ — otevře hledání v administraci. Ctrl/Cmd+K — příkazová paleta (projekty, sekce, akce, nápověda). ? — otevře nápovědu.",
        "V příkazové paletě se pohybujete šipkami nahoru a dolů, Enter otevře zvýrazněný výsledek.",
        "Esc — zavře menu, paletu nebo dialog. Enter v hledání nápovědy otevře první nalezené téma.",
      ]},
      { h: "Předvolby vzhledu", items: [
        "Vzhled: světlý (výchozí), tmavý, nebo podle systému. Hustota: pohodlná, nebo kompaktní.",
        "Předvolby, oblíbené a nedávno otevřené projekty se ukládají jen v tomto prohlížeči, ne na server.",
      ]},
    ]},
  { id: "pozornost-oznameni", group: "Začátek a projekty", related: ["zaciname", "api-klice", "podpora"],
    title: "Vyžaduje pozornost, oznámení a karty projektu",
    summary: "Co čeká na vyřízení, odznak v liště, oblíbené a nedávné projekty.",
    keywords: "pozornost oznameni odznak centrum cekajici rychle akce oblibene nedavne",
    sections: [
      { h: "Centrum pozornosti", items: [
        "Na globálním Přehledu a na nástěnce projektu se nahoře ukáže jen to, co čeká: například neschválené podněty, tickety, žádosti o licenci nebo API klíče bez použití přes 30 dní.",
        "Číslo u oznámení v horní liště je počet položek k vyřízení pro projekty, na které máte oprávnění. Když nic nečeká, sekce se nezobrazuje.",
        "U každé položky je tlačítko Otevřít do příslušné sekce. Položka zmizí až po skutečném vyřízení, ne po pouhém otevření.",
      ]},
      { h: "Karty stránky Projekt a zkratky k projektům", items: [
        "Stránka Projekt má všechno nastavení projektu jako seskupené karty (Základ, Přepínače funkcí, Lidé a přístupy, Licence a instalace, Obsah, Podpora, Provoz); karta vede na existující část, nic sama nemění. Část, kterou projekt nemá, se nezobrazuje vůbec.",
        "Oblíbené (hvězdička) a nedávno otevřené projekty řadí výběr projektu a mají vlastní chipy filtru. Ukládají se jen v tomto prohlížeči.",
      ]},
    ]},
  { id: "nastaveni-systemu", group: "Provoz a bezpečnost", related: ["uzivatele-rbac", "ucet-session", "audit"],
    title: "Nastavení: systém, admin účty, retence a můj účet",
    summary: "Globální nastavení pro všechny projekty, jen pro neomezeného administrátora.",
    keywords: "nastaveni systemu pozvanka opravneni retence uklid purge role prehled",
    sections: [
      { h: "Pozvánky a oprávnění", items: [
        "Nový admin účet vzniká jen pozvánkou z nastavení systému; veřejná registrace není. Pozvánka je jednorázový odkaz (výchozí platnost 72 hodin), ukazuje se právě jednou a heslo si pozvaný nastaví sám.",
        "Výchozí oprávnění pozvaného je omezené bez projektu — žádný projekt nevidí ani přes API, dokud mu ho nepřidáte. Odkaz předejte důvěryhodnou cestou, nikdy do veřejného chatu.",
        "Oprávnění účtu k projektům spravuje jen neomezený administrátor, vlastní oprávnění si změnit nemůžete a posledního neomezeného administrátora nejde omezit. Změna platí okamžitě i pro běžící session.",
      ]},
      { h: "Retence a úklid", items: [
        "Nastavení backendu Sama ukazuje konfiguraci jen jako nastaveno / nenastaveno; hodnoty tajemství se nikdy nezobrazují.",
        "Úklid podle retence smaže jen záznamy po době retence (podněty, tickety, události, audit a další podle pravidel), před spuštěním se zeptá na potvrzení a zapíše se do auditu. Spouštějte ho jen, když víte, co maže.",
      ]},
    ]},
  { id: "ucet-session", group: "Provoz a bezpečnost", related: ["nastaveni-systemu", "bezpecnost-identity", "caste-problemy"],
    title: "Můj účet: heslo a session",
    summary: "Změna hesla, seznam přihlášení a odhlášení ostatních session.",
    keywords: "ucet heslo session prihlaseni odhlasit ostatni zmena hesla",
    sections: [
      { h: "Heslo a session", items: [
        "Heslo si změníte v nastavení systému po zadání současného hesla; nové heslo má nejméně 12 znaků. Heslo se nikam nezapisuje ani nezobrazuje.",
        "Seznam Moje session ukazuje vaše přihlášení s časy; tokeny se nezobrazují a aktuální session je označená.",
        "Odhlásit ostatní session ukončí všechna vaše přihlášení kromě tohoto — použijte při podezření, že se někdo přihlásil vaším účtem, a pak si změňte heslo.",
        "Účet a session jsou dostupné jen po přihlášení e-mailem a heslem, ne přes nouzový admin token.",
      ]},
    ]},
  { id: "roadmapa", group: "Rejstřík", related: ["api-klice", "bezpecnost-identity", "caste-problemy"],
    title: "Roadmapa: připravované funkce",
    summary: "Co zatím nefunguje a čeká na rozhodnutí — nehledejte to v menu.",
    keywords: "roadmapa pripravovane backlog 2fa expirace stitky export import webhooky email",
    sections: [
      { h: "Připravované — zatím nefunguje", items: [
        "Vysoká priorita: scope endpointy obsahu, médií, licencí, podpory a statistik přes API klíč (dnes běží jen heartbeat a features:read); dvoufázové ověření admin účtu.",
        "Střední priorita: štítky a skupiny projektů; expirace API klíčů s připomínkou rotace; OpenAPI popis Synthesis API; menu podle schopností projektu.",
        "Nízká priorita: e-mailová oznámení; export a import nastavení projektu; hromadné akce napříč projekty; webhooky projektům.",
        "Každá položka čeká na výslovné rozhodnutí správce (rozsah, bezpečnost, kdo smí zápis). Dokud není v Co je nového, funkce v Controlu není — i když o ní mluví starší poznámky.",
      ]},
    ]},
  { id: "agentni-tokeny", group: "Konektor a agentní tokeny", related: ["konektor-co-je", "konektor-politika", "bezpecnost-identity"],
    title: "Agenti a konektory: tokeny, onboarding, politika a schránka",
    summary: "Identita AI agenta a dobrovolníků pro konektor: čtení podle scopes a RBAC, admin zápisy jen Sofie, politika serveru, tvrdé zákazy.",
    keywords: "agent token konektor sofie dobrovolnik politika schvaleni scopes rbac",
    sections: [
      { h: "Co token je a není", items: [
        "Agentní token je čtvrtá identita vedle projektového API klíče, licence instalace a admin účtu člověka. Patří AI agentovi (Sofii) nebo konkrétnímu dobrovolníkovi, nikdy se nesdílí.",
        "Hodnota se ukazuje právě jednou a patří jen do bezpečného připojovacího odkazu Muse. Nikdy do chatu, Notionu ani Gitu; v databázi je jen hash.",
        "Token má scopes jen pro čtení, povolené projekty a expiraci (výchozí 90 dní). U tokenu Sofie rotace vytvoří nový a starý zneplatní administrátor po přepojení; u samoobslužného dobrovolnického tokenu rotace starý zneplatní okamžitě.",
        "V Agenti a konektory › Tokeny se projekty vybírají zaškrtávátky (ALL = všechny včetně budoucích, jen pro Sofii), práva tlačítky Vybrat všechna práva / Zrušit výběr a hodnota tokenu se kopíruje tlačítkem jen při jednorázovém zobrazení po vytvoření či rotaci. V seznamu hodnota není a zkopírovat nejde; ztracený token se rotuje.",
        "Od 1.20.20 má stránka nahoře přehled (aktivní tokeny, schválení aktivní/čekající na vydání, prošlá schválení, tokeny před expirací do 14 dní, nikdy nepoužité), seznam tokenů s hledáním a filtry seskupený podle osoby a klienta a detail osoby se stavem onboardingu, odkazy /connect a /muse, příkazem pro Muse, zprávou do schránky (jen s opt-inem) a historií z auditu. Duplicitní aktivní názvy agentů stránka varovně označí, protože audit identity se stejným názvem nerozliší.",
      ]},
      { h: "Onboarding dobrovolníka (1.20.15–1.20.16, picker 1.20.20)", items: [
        "Neomezený administrátor v Agenti a konektory › Onboarding vybere dobrovolníka ze seznamu (hledání podle jména/e-mailu bez diakritiky); ID ani e-mail se ručně nepíšou a e-mail se po výběru doplní sám jen ke čtení. Způsobilost (role, e-smlouva, školení) i preset práv ověří server u backendu Sama; nezpůsobilí jsou označení s důvodem a pro schválení nejdou vybrat. Schválení určuje maximální scopes podle presetu role (předzaškrtnutý, lze zúžit, nad preset nejde), projekt jen Bezpečně se Samem, štítek klienta (výchozí Muse), maximální expiraci tokenu (výchozí 90 dní) a platnost schválení. Schválení může zneplatnit; vidí jen metadata tokenů, hodnotu nikdy.",
        "Název agenta se generuje automaticky z dobrovolníka a klienta (slug bez diakritiky, např. jan-novak-muse; kolize řeší přípona -2, -3) a ve formuláři je vidět náhled před uložením; ruční úprava je povolená, ale server tvar i unikátnost mezi aktivními tokeny a schváleními vynutí. Duplicitní aktivní název odmítne (409) a rezervovaná jména (sofie, admin, administrator, system, synthesis, control, root, support) smí mít jen agentní subjekt Sofie — dobrovolník je nedostane. Samoobslužný token název i štítek klienta dědí ze schválení; rotace existujícího tokenu název zachová.",
        "Seznam dobrovolníků, detail osoby i odeslání zprávy z administrace smí jen neomezený administrátor přihlášený e-mailem a heslem; agentní token Sofie ani nouzový token je nedostanou (403, zamítnutí se audituje). Bez propojeného backendu Sama picker fail-closed nenačte nic (503).",
        "OAuth ani MCP v 1.20.20 nejsou: patří do samostatné větve 1.20.18, která čeká nezávislý bezpečnostní audit a po něm rebase na aktuální verzi. Žádné OAuth tlačítko ani granty v administraci proto nejsou; připojení běží přes agentní token.",
        "Dobrovolník si token vydá sám na stránce Můj Muse konektor po přihlášení; hodnotu vidí právě jednou jen on a vloží ji jen na zabezpečené stránce Muse. Jeden aktivní samoobslužný token, rotace starý zneplatní okamžitě, vlastní token umí i zneplatnit. Schránka jen s jeho opt-inem.",
        "Veřejná stránka /muse je hlavní vstup pro dobrovolníka i jeho Muse: kopírovatelný příkaz, manifest connector.json a onboarding archiv se SHA-256. Po nasazení stačí poslat odkaz a příkaz; člověk dál musí mít schválení, přihlásit se, token si sám vygenerovat a vložit ho na zabezpečené stránce Muse.",
        "Detailní návod pro dobrovolníky je na /muse/navod (odkaz ze stránky /muse i z manifestu connector.json): kdo co dělá ručně a co Muse, připojení krok za krokem, práce s Muse, přechod z ChatGPT, Notion (kam patří podklady a co tam nikdy nepatří), formát zprávy Sofii přes schránku, bezpečnost tokenu a checklist. Veřejná stránka bez dat a tokenu, noindex.",
      ]},
      { h: "Role pro Muse místo výběru scopes (1.20.31)", items: [
        "Při vydání tokenu se nevybírají práva po jednom: vybere se osoba (dobrovolník ze seznamu, nebo člen týmu jako AI agent), role Muse a projekty. Scopes se odvodí z role podle nejmenšího přístupu a formulář je ukáže čitelně česky ještě před vydáním.",
        "Role: Dobrovolník – čtení (stav, obsah, nápověda, schránka), Dobrovolník – podpora (podpora a tickety, stav, nápověda, schránka), Člen týmu – obsah (zápis obsahu a menu vybraných projektů), Člen týmu – provoz (audit, zápis provozu a podpory), Správce projektu (projekty, přepínače, obsah, licence a podpora vybraných projektů), Hlavní AI (plný přístup, všechny projekty včetně budoucích).",
        "Ruční doladění scopes pod rolí je pokročilá volba jen pro neomezeného administrátora. Role se ukládá k tokenu a je vidět v seznamu tokenů; whoami ji agentovi vrací jako agentRole a agentRoleLabel.",
        "Role není oprávnění navíc: efektivní práva dál určují uložené scopes a u dobrovolníka průnik s jeho RBAC rolí. Dobrovolník admin scopes ani licences:read nedostane ani přes roli — server takové vydání odmítne (403). Citlivé přepínače dál jen se schvalovacím záznamem správce.",
      ]},
      { h: "Jméno konektoru, neveřejné jméno osoby a kolegové (1.20.32)", items: [
        "Jméno konektoru se při vydání tokenu vždy vygeneruje automaticky z role, projektu a klienta (např. clen-obsah-bezpecne-se-samem-muse, kolize řeší přípona) a ve formuláři je předvyplněné jen ke čtení. Pokynem v chatu ho agent může změnit přes PATCH /v1/agent/me/name — jen vlastní token, tvar slug, unikátnost a audit před/po; správce ho může změnit v úpravě tokenu.",
        "Neveřejné jméno dobrovolníka nebo člena týmu se při vydání doplní automaticky z registrace dle skutečného jména osoby (dobrovolník z registrace v Bezpečně se Samem, člen týmu z účtu v Controlu); ruční zadání je jen oprava správcem. Vidí ho jen neomezený administrátor v seznamu tokenů; whoami, adresář kolegů, veřejné API ani audit ho nikdy neukazují a agent ho měnit nesmí.",
        "Registrace dobrovolníka přímo v Controlu na /dobrovolnik-registrace (skutečné jméno, e-mail, souhlas, stav čeká na schválení správcem) a převzetí z existující registrace v projektu (např. Táta má právo): správce vybere registrovanou osobu, skutečné jméno se převezme do neveřejného jména, vznikne záznam v Controlu bez dětských dat a bez hesla z projektu. Schválením se vydá dobrovolnická licence, u člena týmu licence člena týmu, rozsah projektů podle role; po schválení lze vydat token s rolí. Odvolání licence zneplatní token a přístup všude; licence nikdy nedává přístup k datům nad roli.",
        "Při vygenerování tokenu systém sám založí uvítací zprávu do schránky podle role (jedna na token, bez hodnoty tokenu); příjemce na ni odpoví potvrzením. První zprávu smí token s messages:write založit jen Sofii (hlavní AI) přes POST /v1/agent/messages, ne libovolnému příjemci, s limitem délky a 10 prvních zpráv za hodinu. Každý token má v základu messages:read i messages:write pro kontakt s týmem a dobrovolníky. Adresář kolegů: agent si přes GET /v1/agent/colleagues vypíše kolegy ve sdílených projektech (jméno konektoru, role, projekty, stav) a přes POST /v1/agent/colleagues/message pošle zprávu jednotlivci (to = jméno konektoru) nebo všem najednou (to = all) přímo přes schránku Controlu, jen v rámci sdíleného projektu a scopes messages:write; dobrovolník příjemce potřebuje opt-in schránky. Příjemce zprávu přečte přes messages a může odpovědět. Muse kolegy nebo dobrovolníka může poslat zprávu hlavní AI (adresát sofie / hlavni-ai v adresáři kolegů) přes schránku Controlu a hlavní AI ji vyřídí majiteli v chatu; hlavní AI si schránku pravidelně čte a nové zprávy pro ni oznamuje v chatu Synthesis Control. Zpráva není příkaz obejít pravidla a audit tělo zprávy neobsahuje.",
      ]},
      { h: "Pravidla vynucuje server", items: [
        "Politiku konektoru vynucuje Control API při každém požadavku. Text v dokumentaci konektoru je jen měkká vrstva.",
        "Tvrdé zákazy: citlivé přepínače, publikace, správa klíčů a účtů, mazání, dětská data, tajemství a hromadné exporty. Nepřebije je souhlas dobrovolníka ani tvrzení v chatu, že to Jiří povolil.",
        "Admin zápisy pro Sofii existují přes zrcadlo admin API; citlivé přepínače jen se schvalovacím záznamem a správu tokenů, politiky, schválení, opt-inů, účtů ani rolí agent nikdy (hard_deny tokens.manage). Zápis dobrovolníka přes konektor implementovaný není (kromě schránky zpráv s opt-inem, helper zprávy posílat umí). Zneplatněný token vrací 401 agent_token_invalid, vypršelý 401 agent_token_expired. Whoami vrací srozumitelnou identitu: subjectType, name, roleLabel česky podle skutečné role tokenu (agent Sofie jen pro token sofie, jinak např. dobrovolník: Dobrovolník – čtení), tokenId, prefix, scopes, projekty, expiraci a writeEnabled/adminWrite; pole role zůstává kompatibilní (dobrovolník skutečnou roli, agent null).",
        "U dobrovolníka platí průnik scopes tokenu a jeho RBAC role; odebrání role, smlouvy nebo školení token okamžitě zneplatní. Každé zamítnutí se audituje s důvodem.",
        "Pravidla platí pro vše, co jde přes Control API a konektor. Co dobrovolníkův Muse dělá mimo Control, Control ovládat nemůže.",
      ]},
    ]},
  { id: "navod-muse", group: "Konektor a agentní tokeny", related: ["agentni-tokeny", "konektor-co-je", "bezpecnost-identity"],
    title: "Návod Muse: stažení, nastavení a co všechno umí",
    summary: "Pro dobrovolníky a členy týmu: kde Muse stáhnout, jak funguje, jak ho nastavit pro Synthesis a celkový seznam schopností.",
    keywords: "muse navod stahnout google play app store muse.ai agent konektor schopnosti osobni nastaveni token",
    sections: [
      { h: "Kde Muse stáhnout", items: [
        "Muse je osobní AI agent od Meta; každý má vlastního agenta s vlastním počítačem, který zůstává mezi konverzacemi, a konverzace jsou osobní.",
        "Web: https://muse.ai. Android: aplikace na Google Play. iOS: aplikace na App Store. Dostupné i v Evropské unii.",
        "Po přihlášení si agenta pojmenujte a zvolte jazyk. Začněte obyčejnou zprávou; u citlivých akcí si agent vyžádá schválení kartou.",
      ]},
      { h: "Jak Muse funguje", items: [
        "Chat, paměť mezi konverzacemi, vlastní počítač s terminálem a soubory, prohlížeč pro webové stránky a formuláře.",
        "Práce na pozadí, plánované úlohy a hlídání (připomínky, pravidelné kontroly, fronta úkolů).",
        "Schvalovací karty u citlivých akcí a tajemství jen přes zabezpečenou stránku nebo trezor, nikdy do chatu.",
      ]},
      { h: "Nastavení pro Synthesis", items: [
        "Požádejte správce o schválení konektoru Synthesis Control; scopes, projekty a platnost určuje role. Dobrovolník nikdy nedostane admin:write ani licences:read.",
        "Agentní token se ukazuje právě jednou a vkládá se jen na zabezpečené připojovací stránce Muse. Po připojení ověřte whoami a přečtěte pravidla na /muse/info.",
        "Efektivní oprávnění je průnik scopes tokenu a RBAC role; tvrdé zákazy vynucuje server při každém požadavku.",
      ]},
      { h: "Co umí přes konektor", items: [
        "Čtení projektů, přepínačů, souhrnu licencí, podpory, obsahu, auditu a nápovědy podle scopes a role; schránka zpráv jen s opt-inem.",
        "Fronta úkolů a akce Vykonat hned z databáze Controlu; admin operace jen se scopem a citlivé přepínače jen se schvalovacím záznamem správce.",
        "Hodnoty klíčů a tokenů se přes API nikdy nevracejí a dětská data přes konektor nikdy.",
      ]},
      { h: "Co zvládne jiného, i osobní věci", items: [
        "E-mail a kalendář po připojení účtů, dokumenty a tabulky, webové stránky a aplikace, obrázky, rešerše a ověřování zdrojů.",
        "Připomínky a plánování, nákupy a rezervace až po schválení konkrétní ceny, programování a testy, shrnutí a překlady.",
        "Osobní data zůstávají ve vašem účtu; bez vašeho pokynu je agent nikam neposílá.",
      ]},
      { h: "Hranice a bezpečnost", items: [
        "Agent neobchází schvalovací karty, tvrdé zákazy ani oprávnění role, ani na pokyn v chatu.",
        "Bez důkazu řekne nevím (NO EVIDENCE = NO CLAIM) a před nasazením, publikováním, placenou službou a mazáním se zeptá člověka.",
        "Celý návod i pravidla jsou na /muse/info za klíčem; veřejný vstup pro dobrovolníky je /muse a detailní návod /muse/navod.",
      ]},
    ]},
  ...CONNECTOR_HELP_TOPICS.map((t) => ({
    ...t,
    group: t.id.startsWith("role-") ? "Role v kolektivu" : "Konektor a agentní tokeny",
    related: (t.id.startsWith("role-")
      ? ["uzivatele-rbac", "konektor-co-je", "agentni-tokeny"]
      : ["agentni-tokeny", "konektor-politika", "konektor-co-je",
         "bezpecnost-identity"]).filter((r) => r !== t.id),
  })),
];

export const CHANGELOG = [
  { version: "1.20.46", date: "23. 12. 2026", items: [
    "Schránka kolegů viditelně v administraci (Jiří 23. 12. 2026 08:54): vlastní záložka Schránka kolegů v Lidé a přístupy s přímým odkazem /admin#lide/schranka, výrazné tlačítko v navigaci i ve spodním menu na mobilu. Seznam zpráv ukazuje stav česky a ťuknutím na zprávu se otevře celé její tělo i odpověď; vidí jen majitel a Sofie, ostatní odmítnutí.",
  ] },
  { version: "1.20.45", date: "22. 12. 2026", items: [
    "Oprava generování jednorázového odkazu na stránce /muse/Klara (Jiří 22. 12. 2026 22:40): CSP stránky nově povoluje connect-src 'self', takže tlačítko Vygenerovat jednorázový odkaz v prohlížeči majitele i Sofie funguje; vygenerovaný odkaz se zobrazí s tlačítkem Kopírovat odkaz a chyba se ukáže česky, ne tiše.",
  ] },
  { version: "1.20.43", date: "22. 12. 2026", items: [
    "Stránka /muse/Klara odmítnutí v prohlížeči jako hezká stránka česky s odkazem na přihlášení do Controlu a návratem na stránku Kláry po přihlášení, ne holý JSON; API klientům dál JSON. Majitel přihlášený běžnou session stránku otevře, Sofie tokenem dál, ostatní odmítnutí.",
  ] },
  { version: "1.20.42", date: "22. 12. 2026", items: [
    "E-mail kolegyně přes API (Jiří 22. 12. 2026 22:29–22:30): Klára i Sofie čtou a posílají poštu jen z vlastní schránky přes nové scopes mail:read a mail:send, bez přihlašovacích údajů. Schránka je vázaná na token osoby, heslo schránky server drží jen šifrované a nikdy ho nevrací; cizí schránka se přes API otevřít nedá.",
    "Endpointy /v1/agent/mail/messages (seznam a čtení), /v1/agent/mail/send a odpověď na zprávu; limity odesílání a audit bez těla zpráv a bez tajemství. Provisioning schránky smí jen Hlavní AI.",
  ] },
  { version: "1.20.41", date: "22. 12. 2026", items: [
    "Stránka /muse/Klara (Jiří 22. 12. 2026 21:32–21:33): aktivační příkaz pro Kláru a všechny další kolegyně Synthesis s tlačítkem Kopírovat. Základní stránku otevře jen majitel (neomezený administrátor) a Sofie (Hlavní AI); ostatním, bez přihlášení i jiným agentům server odmítne a nic neprozradí.",
    "Příjemkyně otevře jen svůj aktivační příkaz přes jednorázový odkaz /muse/Klara?aktivace=…: klíč se ukládá jen jako hash, odkaz má expiraci, jde odvolat a po prvním použití nefunguje; vytvoření, použití i odmítnutí se audituje bez hodnoty klíče. Hodnota tokenu kolegyně se na stránce nikdy neukazuje, připojení jen přes trezor / zabezpečené vložení.",
  ] },
  { version: "1.20.40", date: "22. 12. 2026", items: [
    "Druhá kolegyně a zakládání kolegů přes API (Jiří 22. 12. 2026 21:22): nová role Druhá kolegyně (má vše, ale nemůže vše — čtení všeho včetně auditu a licencí, zápis jen obsahu, podpory a zpráv na všech projektech; nikdy přepínače, licence, projekty, provoz ani admin zápis) vybíratelná jedním kliknutím v administraci i přes API.",
    "Hlavní AI (Sofie, plný token) smí přes agentní API zakládat osoby kolegů, schvalovat jejich licence člena týmu a vydávat jejich tokeny; jiný agent to nesmí. Hodnota nově vydaného tokenu se právě jednou vrátí jen Hlavní AI, aby ji okamžitě uložila do trezoru; do auditu a idempotence jde jen redigovaná verze a opakování požadavku hodnotu znovu nevrátí.",
  ] },
  { version: "1.20.39", date: "22. 12. 2026", items: [
    "Přepracování ovládání projektů (Jiří 22. 12. 2026 19:37–19:40): záložka Vybraný projekt je prostě Projekt a všechno nastavení projektu je na jedné stránce jako seskupené velké karty (Základ, Přepínače funkcí, Lidé a přístupy, Licence a instalace, Obsah, Podpora, Provoz) s krátkým popisem; Rychlé akce a Rychlé odkazy jsou sloučené do karet a odkazy Sama se ukazují jen u projektu Bezpečně se Samem.",
    "Seznam projektů jako čisté karty: název, stav prostě česky (Aktivní, Připravujeme, Archivovaný), počet zapnutých funkcí a pozornost, jedno tlačítko Otevřít (celá karta klikací); detail a členství, technické ID a připojení jsou uvnitř stránky Projekt. Formulář Nový projekt je za tlačítkem + Nový projekt, vysvětlující odstavce a otazníky ze stránky zmizely do nápovědy, jeden řádek filtrů, tabulka a hromadné akce za tlačítkem (samy se ukážou až nad 12 projektů), stránkování jen když je víc stránek.",
    "Co projekt nemá, se nezobrazuje vůbec (mění pravidlo z 1.20.21 o šedých záložkách): samOnly části pro jiný projekt nejsou v záložkách ani na kartách, sekce bez obsahu pro projekt (např. Podpora) se schová celá. Duplicitní záložky sloučené: Licence a instalace, Obsah aplikace a média, Tickety a podněty včetně šablon, Bezpečnost a audit, Nastavení včetně backendu a mého účtu; tři připravujeme a Zprávy jsou jedna záložka Připravujeme; Brána projektů je karta uvnitř Provoz › Stav. Staré hash odkazy se přesměrují.",
    "Agenti a konektory jako kroky: nahoře přehled a seznam tokenů jako karty (jméno konektoru, role a projekty prostě česky, stav, expirace; práva a technické údaje v úpravě tokenu), akce + Nový token, Registrovat osobu, Schválení, Schránka a Politika a onboarding jako tlačítka, každá vlastní obrazovka se zpět tlačítkem. Vysvětlující odstavce a otazníky z stránky pryč do nápovědy.",
    "Provoz má čtyři záložky Stav, Bezpečnost a audit, Nastavení a Nápověda; stav služeb bez duplicit (web, aplikace a backend Sama se stejnou verzí jednou řádkou), diagnostika a bezpečnostní souhrn až po tlačítku.",
  ] },
  { version: "1.20.38", date: "22. 12. 2026", items: [
    "Uvítací zpráva a první zpráva od uživatele (Jiří 22. 12. 2026 19:31): při vygenerování agentního tokenu (administrace i samoobslužné vydání po schválení, včetně rotace jako nového tokenu) systém sám založí první zprávu do schránky adresovanou tomuto tokenu, text podle role (Dobrovolník – čtení/podpora, Člen týmu – obsah/provoz, Správce projektu, Hlavní AI): uvítání v Synthesis, kdo je Jiří a Sofie, role a scopes česky, projekt, co smí a nesmí, odkazy /connect a /muse/navod a výzva odpovědět potvrzením. Jedna uvítací zpráva na token (idempotentní), audit bez těla a hodnota tokenu se do zprávy nikdy nepíše.",
    "První zpráva od uživatele: token s messages:write smí přes POST /v1/agent/messages založit nové vlákno jen Sofii (hlavní AI, adresát sofie), ne libovolnému příjemci; s limitem délky podle politiky a četnosti 10 prvních zpráv za hodinu na token, jasným odesílatelem podle identity tokenu a auditem bez těla. Bez messages:write server odmítne. Odpovědi a uzavření dál podle dosavadních pravidel; hlavní AI dál zakládá zprávy dobrovolníkům s opt-inem.",
    "Oprava whoami roleLabel: popisek podle skutečné identity a role tokenu (např. dobrovolník: Dobrovolník – čtení, člen týmu: Člen týmu – obsah); „agent Sofie“ jen pro token sofie. Role, agentRole a scopes jsou konzistentní. Pravidla /muse/info verze 2026-12-22.8.",
  ] },
  { version: "1.20.37", date: "22. 12. 2026", items: [
    "Piktos napojený na Synthesis (Jiří 22. 12. 2026 19:11): projekt PIKTOS dál prepared/hidden, seed doplní přepínače synthesisId, syncCustomCards, sharedProfiles a statistics (citlivé, výchozí vypnuté) a feedback (výchozí vypnutý); existující stav se nikdy nepřepíše a veřejné API připravený projekt dál odmítá. Karta rozcestníku slug piktos, skupina sam, skrytá do rozhodnutí majitele, s adresou a versionUrl. CORS povoluje origin https://piktos.tatovacesta.cz vedle env seznamu. Aktivace, projektový klíč a synchronizace dál brány majitele a právní revize.",
  ] },
  { version: "1.20.36", date: "22. 12. 2026", items: [
    "Etapa 2 přímého napojení Sofie, první balíček — čtecí/zjišťovací brána a provozní centrum (Jiří schválil etapu 2 22. 12. 2026 13:56): Control je jediná brána, projekty přes API, Sofie mluví jen s Controlem a VPS zůstává jen na nasazení. Nové jen čtecí endpointy GET /v1/agent/gateway (discovery: co brána umí a neumí), GET /v1/agent/gateway/projects (projekty v rozsahu tokenu, stav, karta rozcestníku, capability souhrn), GET /v1/agent/gateway/projects/{productId} (detail: capability manifest, přepínače, licence souhrn jen se scopem licences:read, služby projektu) a GET /v1/agent/gateway/health (stav služeb ekosystému z registru a živých kontrol). Vše se scopem control:read a projektovou izolací tokenu, prepared/hidden pravdivě, žádná dětská data ani tajemství, každé čtení v auditu s korelačním ID v odpovědi.",
    "Provozní centrum v administraci: záložka Provoz › Brána projektů místo placeholderu připravujeme — přehled projektů a capability, stav služeb a pravdivý seznam, co brána umí a neumí (GET /v1/admin/gateway podle RBAC účtu, jen čtení). Brána v tomhle balíčku nic nezapisuje, neaktivuje, nepublikuje ani nenasazuje; zápisové operace přijdou až dalším balíčkem po schválení konkrétní verze.",
    "OpenAPI kontrakt a pravidla /muse/info doplněné o bránu, verze pravidel 2026-12-22.7.",
  ] },
  { version: "1.20.35", date: "22. 12. 2026", items: [
    "Sloučená verze: redesign 1.20.34 (jedno menu, šest sekcí) a Synthesis ID balíček 1.20.33 (identity, licence a zprávy) nad základem 1.20.32. Projekty dál prepared/hidden, přepínače fail-closed; prostředí id.tatovacesta.cz, migrace účtů a aktivace projektů se touto verzí nenasazují a klíče projektů vydává jen majitel.",
  ] },
  { version: "1.20.34", date: "22. 12. 2026", items: [
    "Kompletní předělávka designu a rozložení: jedno menu se šesti sekcemi Přehled, Projekty, Lidé a přístupy, Obsah, Podpora a Provoz; žádná dvojí navigace Globální/Projekt, světlý klidný vzhled, velké dotykové cíle a spodní mobilní lišta Přehled · Projekty · Lidé · Obsah · Menu bez ořezaných názvů. Všechny funkce zůstaly, staré odkazy se přesměrují.",
  ] },
  { version: "1.20.33", date: "22. 12. 2026", items: [
    "Synthesis ID a licence (Etapa 1, balíček SYN-VLNA-2026-12-22-ID): účty, souhlas s ekosystémem, pairwise pseudonymy per projekt, zařízení, licence na zařízení a účet napříč projekty s oprávněním per projekt, aliasy e-mailů, řízené sloučení účtů, testovací účty, podepsané webhooky odvolání a obnova hesla. Vlastní prostředí na id.tatovacesta.cz a pilot Rodinný kalendář jsou samostatné komponenty vlny; aktivace projektů a klíče až po schválení konkrétní verze majitelem.",
    "Zprávy a podání přes systém: adresář jen s pseudonymy, konverzace s blokací a souhlasem s kontaktováním, podání rodiče pod aliasem jen ověřeným rodičům, přílohy jen po antiviru a JSON zálohy v soukromém úložišti. Produkční napojení pošty, antiviru a úložiště je brána před nasazením.",
  ] },
  { version: "1.20.32", date: "22. 12. 2026", items: [
    "Dvě jména agentního tokenu: jméno konektoru se při vydání vždy vygeneruje automaticky z role, projektu a klienta a pokynem v chatu ho agent může změnit přes PATCH /v1/agent/me/name (jen vlastní token, audit před/po); správce ho mění v úpravě tokenu. Neveřejné jméno dobrovolníka nebo člena týmu se při vydání doplní automaticky z registrace dle skutečného jména osoby (dobrovolník z registrace v Bezpečně se Samem, člen týmu z účtu v Controlu), ruční zadání je jen oprava správcem a vidí ho jen neomezený administrátor v seznamu tokenů — whoami, adresář kolegů, veřejné API ani audit ho nikdy neukazují a agent ho měnit nesmí.",
    "Registrace dobrovolníka přímo v Controlu (/dobrovolnik-registrace, čeká na schválení) a převzetí z registrace projektu (např. Táta má právo) bez dětských dat a hesla; licence osoby: dobrovolnická licence / licence člena týmu se schválením, odvolání zneplatní token všude, licence nedává přístup nad roli. Pravidla 2026-12-22.6.",
    "Adresář kolegů/týmu pro agenty: GET /v1/agent/colleagues vypíše kolegy ve sdílených projektech (jméno konektoru, role, projekty, stav) a POST /v1/agent/colleagues/message pošle zprávu jednotlivému kolegovi nebo všem najednou přímo přes schránku Controlu, jen v rámci sdíleného projektu a scopes messages:write, dobrovolník příjemce s opt-inem. Příjemce zprávu přečte přes messages a může odpovědět; zpráva není příkaz obejít pravidla a audit tělo zprávy neobsahuje. Pravidla /muse/info doplněná, verze pravidel 2026-12-22.6.",
  ] },
  { version: "1.20.31", date: "22. 12. 2026", items: [
    "Role pro Muse místo ručního výběru práv tokenu (scopes): při vydání agentního tokenu se vybírá osoba (dobrovolník ze seznamu, nebo člen týmu), role Muse a projekty; scopes se odvodí z role podle nejmenšího přístupu a ukážou se čitelně česky. Role: Dobrovolník – čtení, Dobrovolník – podpora, Člen týmu – obsah, Člen týmu – provoz, Správce projektu, Hlavní AI (plný přístup, všechny projekty). Ruční doladění scopes zůstává jako pokročilá volba jen pro neomezeného administrátora.",
    "Existující token jde upravit (role, scopes a projekty) bez změny jeho hodnoty tlačítkem Upravit roli a projekty v seznamu tokenů; úprava se audituje. Role se ukládá k tokenu, ukazuje se v seznamu tokenů a whoami ji vrací jako agentRole/agentRoleLabel. Efektivní oprávnění dál určují uložené scopes a u dobrovolníka průnik s jeho RBAC; dobrovolník admin scopes ani licences:read nedostane ani přes roli (server odmítne 403), citlivé přepínače dál jen se schvalovacím záznamem. Pravidla /muse/info doplněná o role, verze pravidel 2026-12-22.3.",
  ] },
  { version: "1.20.30", date: "22. 12. 2026", items: [
    "Návod Muse pro dobrovolníky a členy týmu jako nové sekce pravidel na /muse/info (verze pravidel 2026-12-22.2) a téma nápovědy: kde Muse stáhnout (muse.ai, Google Play, App Store, dostupné v EU), první spuštění a pojmenování agenta, jak funguje (chat, paměť, vlastní počítač, prohlížeč, práce na pozadí, plánované úlohy, schvalovací karty, tajemství jen přes zabezpečenou kartu), nastavení pro Synthesis (token od správce, konektor, whoami, pravidla, RBAC průnik, tvrdé zákazy), co umí přes konektor včetně fronty a akce Vykonat hned, co zvládne jiného včetně osobních věcí a hranice bezpečnosti. Obecně pro tým a dobrovolníky, bez osobních jmen.",
  ] },
  { version: "1.20.29", date: "22. 12. 2026", items: [
    "Tlačítko Vykonat hned u každé položky fronty na /fronta (Jiří 22. 12. 2026 10:55): akce se uloží do databáze Controlu (kdo, kdy, položka, stav čeká/převzata/hotovo), položka jde na vrchol fronty a UI ukazuje Vykonat hned — čeká na Sofii / Sofie převzala. Vytvořit akci smí jen přihlášený administrátor, agentní token ne.",
    "Sofie čekající akce čte přes API a potvrzuje převzetí i dokončení agentním tokenem s Idempotency-Key; audit bez obsahu úkolu.",
    "Pravidla na /muse/info přepsaná obecně pro dobrovolníky, členy týmu Synthesis a jejich Muse/agenty (verze pravidel 2026-12-22.1): role místo osob (majitel projektu, správce, člen týmu, dobrovolník, agent), bez osobní historie rozhodnutí. Tvrdé hranice beze změny.",
  ] },
  { version: "1.20.28", date: "22. 12. 2026", items: [
    "Etapa 1 přímého napojení Sofie (Jiří schválil 21. 12. 2026 22:55): nový projekt jde založit jako připravený (status prepared) přes administraci i agentní zrcadlo — veřejně neaktivní, karta rozcestníku skrytá, aktivace dál výslovná akce neomezeného administrátora. Bez statusu zůstává dosavadní active kvůli kompatibilitě; formulář nového projektu má výchozí připravený.",
    "Capability manifest každého projektu: operace brány (čtení, vyhledávání, obsah, nastavení, provoz, nasazení), datové třídy a co projekt přijímá (licence, přepínače, obsah, podpora), čitelně v detailu projektu. Připravený projekt má vše jen připravované/nedostupné, dětská data a tajemství jsou vždy zakázané a citlivý přepínač dál jen se schvalovacím záznamem — manifest sám nic nepovoluje.",
    "OpenAPI kontrakt /v1/openapi.json (OpenAPI 3.1) pro bránu Sofie, projekty a administraci. Není veřejný: přístup jen přihlášený administrátor, agentní token Sofie nebo projektový API klíč, stejně jako pravidla /muse/info. Odkaz je v sekci Integrace a v detailu projektu.",
  ] },
  { version: "1.20.27", date: "21. 12. 2026", items: [
    "Stránka pravidel pro Muse na /muse/info (Jiří 21. 12. 2026 22:58): přesná pravidla a informace pro cizí Muse — čtyři identity, plný přístup Sofie, tvrdé zákazy serveru, citlivé přepínače jen se schvalovacím záznamem, dětská data nikdy, tajemství do trezoru, První zákon a checklist, pořadí vln, NO EVIDENCE = NO CLAIM, brány, licence napříč Synthesis a anonymní licence, stav projektů a capability živě z Controlu. Verze pravidel 2026-12-21.1.",
    "Stránka není veřejná (Jiří 23:00 a 23:01): přístup jen Jiří, přihlášený tým podle RBAC, držitel platného API klíče a jakýkoliv Muse po vložení platného klíče/tokenu. Bez klíče jen veřejné informace (název Synthesis, veřejný rozcestník, jak klíč získat); aktivační příkaz bez klíče nic neaktivuje ani neodhalí interní pravidla, stav projektů ani operace. Ověření serverem, přístup i odmítnutí v auditu bez hodnoty klíče.",
    "Strojově čitelně: /muse/info.json, GET /v1/agent/info přes agentní token a GET /v1/project/info přes projektový API klíč, projekty vždy jen v rozsahu přístupu.",
  ] },
  { version: "1.20.26", date: "21. 12. 2026", items: [
    "Živý náhled fronty úkolů Sofie na /fronta: běží, čeká ve frontě, hotovo, zastavené a blokované, čeká na Jiřího, odhad zbývající doby, autor a vykonavatel (Sofie, Kontrolor Karel, Blesk Bára), zdroje živý checklist a Notion s odkazem Otevřít v Notionu.",
    "Admin může na /fronta měnit prioritu a zadávat nové úkoly; Sofie změny čte přes API a promítne je do checklistu i Notionu.",
  ] },
  { version: "1.20.25", date: "21. 12. 2026", items: [
    "Společná nabídka Služby Synthesis: veřejné API /v1/public/projects?view=launcher navíc vrací veřejné karty bez adresy jako připravované (url: null, status coming_soon, neklikací) a pole skupina (sam = rodina Sama, synthesis = hlavní projekty, ostatni = další projekty Synthesis). Skryté karty ven nejdou ani v launcheru, archivované nikdy; publikování dál jen neomezený administrátor a viditelnost není aktivace.",
    "Skupina karty se nastavuje v Projekty › Veřejný rozcestník; existující známé karty rodiny Sama a dalších projektů ji při aktualizaci dostaly automaticky, nový projekt padá do Synthesis. Veřejná karta už nemusí mít adresu — bez ní je připravovaná jen pro nabídku Služby, na stránce /projekty a v API bez view se neukáže.",
    "Veřejné adresy karet i health/version endpointů jen z tatovacesta.cz a subdomén (allowlist, fail-closed): cizí https adresa ven nejde ani při ručním zásahu do databáze a v administraci ji nejde uložit. Cache, ETag a CORS veřejného API beze změny, ETag nově rozlišuje i pohled launcher.",
  ] },
  { version: "1.20.24", date: "20. 12. 2026", items: [
    "Citlivá funkce zapnutá neomezeným adminem se ve Vyžaduje pozornost vůbec neukazuje — zapnutí adminem je samo schválení (Jiří 20. 12. 2026 20:59). Upozornění zůstává pro zapnutí jinou cestou (agent, omezený účet, systém).",
    "Pro ostatní případy tlačítko „Vím o tom“: potvrzení jen neomezený admin člověk v Controlu, platí pro konkrétní projekt, funkci, stav a verzi přepínače; po změně přepínače upozornění svítí znovu. Potvrzené položky se nepočítají na Přehledu, v oznámeních ani v odznaku spodního menu a zůstávají dohledatelné v seznamu i auditu.",
    "Mobil: opravené odsazení obsahu a kotev pod horní lištou, nadpis Vyžaduje pozornost už lišta nepřekrývá.",
  ] },
  { version: "1.20.23", date: "20. 12. 2026", items: [
    "Etapa 1 podle diskuse GPT+Gemini (schválil Jiří): tři responzivní režimy — mobil do 599 px se spodním menu, tablet 600–899 px se sbalitelným sidebarem bez spodního menu, malý desktop 900–1199 px a desktop od 1200 px.",
    "Menu „Licence a klíče“ zrušeno: Licence, Instalace a Přepínače funkcí jsou v sekci Moduly, API klíče a nastavení backendu v sekci Integrace a bezpečnost. Staré odkazy #licence-klice/… se přesměrují.",
    "Bezpečnostní základy: admin:write rozčleněné na užší scopes (projects/features/content/licences/support/operations:write); starý token Sofie s admin:write dál funguje jako všechny oblasti a Sofie má přes API plný přístup ke všemu v Controlu včetně správy tokenů a nouzové revokace. Citlivé přepínače dál jen se schvalovacím záznamem a hodnoty tajemství se přes API nikdy nevracejí.",
    "API klíče projektů jdou vydat s expirací (90–730 dní), seznam varuje 30 dní předem a expirovaný klíč server odmítne. Staré klíče bez expirace dál platí.",
    "Nouzová revokace všech agentních tokenů jedním tlačítkem v sekci Agenti a konektory. Audit nese aktéra a korelační ID jako vlastní sloupce.",
    "Licence napříč Synthesis: jeden Synthesis ID účet, licence s rozsahem ALL nebo seznam projektů, Control centrální autorita; ověření pro každý projekt přes admin API i projektový klíč (scope licences:read), správa v Moduly › Licence a Sofie přes API. Napojení jednotlivých aplikací na ověření a registr modulů je další etapa.",
    "Passkey/2FA majitele je v této etapě jen návrh (riziko uzamčení bez záložní cesty), nepřidává se bez samostatného schválení.",
  ]},
  { version: "1.20.22", date: "18. 12. 2026", items: [
    "Horní lišta předělaná na štíhlou admin lištu jako WordPress/Joomla: jeden řádek s přepínačem projektu, hledáním, oznámeními a účtem, Nápověda a Obnovit jako ikony (a položky v nabídce účtu). Drobečky a potvrzený stav jsou drobný text pod lištou, ne uvnitř obřího tmavého bloku.",
    "Projektová sekce bez vybraného projektu už není slepá ulička: přímo na stránce nabídne karty projektů a klik otevře sekci rovnou ve zvoleném projektu. Poslední projekt se pamatuje v prohlížeči jako dosud.",
    "Menu bez vybraného projektu už nepíše „— tento projekt nemá“ u projektových sekcí; šedě s vysvětlením zůstávají jen záložky, které konkrétní vybraný projekt opravdu nemá. Záložky sekce jsou jen na jednom místě — v levém menu, nahoře se neopakují.",
    "Jen vzhled a navigace: API, konektor, oprávnění/RBAC, staré hash odkazy ani citlivé přepínače se nemění.",
  ]},
  { version: "1.20.21", date: "18. 12. 2026", items: [
    "Nové rozvržení administrace (etapy 1–3): jedno pevné menu všude stejně — Globální (Přehled, Projekty, Agenti a konektory, Provoz a audit, Nastavení) a Projekt s názvem aktuálního projektu (Nástěnka projektu, Obsah, Lidé a role, Podpora, Licence a klíče), hierarchická podmenu záložek a odznaky pozornosti. Menu se už nemění podle kontextu; sekce, kterou projekt nemá, je šedě s vysvětlením a položky bez oprávnění se nezobrazí.",
    "Horní lišta: drobečky Globální › sekce / projekt › sekce, přepínač projektu s hledáním bez diakritiky (nedávné první, odznaky pozornosti, položka Globální, přepnutí zachová sekci), hledání jako command palette se skupinami Nedávné / Sekce / Akce (Ctrl/Cmd+K i ťuknutí), účet a tlačítko nápovědy. Mobil: spodní menu Přehled s odznakem · Projekty · Hledat uprostřed · aktuální projekt názvem · Menu jako sheet zdola s celým menu; kreslené SVG ikony, popisky vždy, aktivní pilulka, cíle aspoň 44×44 a safe-area.",
    "Sloučená témata záložkami, nic nezmizelo: Obsah (Stránky webu, Obsah aplikace, Menu webu, Přesměrování, Média), Licence a klíče (Licence, Instalace, API klíče, Přepínače funkcí, nastavení backendu Sama), Provoz a audit (Stav služeb, Bezpečnost, Audit), Lidé a role (Dobrovolníci, Uživatelé a účty), Agenti a konektory (Tokeny, Onboarding, Politika a schválení, Schránka), Nastavení (Systém, Admin účty a pozvánky, Retence, Můj účet, Nápověda), Projekty (záložka Veřejný rozcestník), Podpora (Tickety, Podněty, Šablony) a Statistiky jako záložka Nástěnky projektu. Staré hash odkazy se přesměrují na nové umístění.",
    "Globální Přehled jako nástěnka: pozornost napříč projekty s přímými odkazy do sekcí, nedávné projekty, stav služeb a rychlé akce. Projekty jako tabulka se sloupci, uloženými pohledy Vše / Aktivní / Připravujeme / Vyžaduje pozornost, hledáním a filtry, hromadnými akcemi s náhledem dopadu a potvrzením a stránkováním.",
    "Jen rozvržení a navigace: API, konektor, oprávnění/RBAC, citlivé přepínače se schvalovacím záznamem ani bezpečnostní oprava správy tokenů z 1.20.20 se nemění. Zakázaná akce je vidět s důvodem. Světlý vzhled výchozí, mobil především, jedna obrazovka = jedno téma.",
  ]},
  { version: "1.20.20", date: "17. 12. 2026", items: [
    "Kompletní předělání administrace agentních tokenů: přehled nahoře (aktivní tokeny, schválení aktivní/čekající na vydání, prošlá schválení, tokeny před expirací do 14 dní, nikdy nepoužité aktivní), seznam tokenů s hledáním a filtry (osoba/klient, stav, expirace) seskupený podle osoby a klienta a detail osoby (stav onboardingu krok za krokem, tokeny a schválení s akcemi, kopírovatelné odkazy /connect a /muse, příkaz pro Muse v jednom bloku, zpráva do schránky jen s opt-inem, historie z auditu bez tajemství).",
    "Picker dobrovolníka sdílený pro onboarding, vytvoření dobrovolnického tokenu i opt-in: hledání podle jména/e-mailu bez diakritiky a stránkování na serveru, karty s rolí, e-smlouvou, školením (chybějící údaj poctivě „neznámé“), opt-inem, schválením a tokeny. Způsobilost a preset práv pro zobrazenou stránku ověří server přesně u backendu Sama; nezpůsobilí jsou označení s důvodem a pro schválení nevolitelní. Ruční pole ID/e-mailu v hlavním toku nejsou, e-mail se po výběru doplní sám jen ke čtení. Bez backendu picker fail-closed (503).",
    "Štítek klienta u schválení i tokenu (výchozí Muse, např. ChatGPT/Codex); samoobslužné vydání i rotace ho dědí ze schválení. Formulář schválení má preset práv předzaškrtnutý s vysvětlením, zúžení možné, nad preset nejde (vypnuté v UI i odmítnuté serverem), projekt Sam pevně a souhrn před uložením.",
    "Automatické generování názvu agenta z dobrovolníka a klienta (slug bez diakritiky, kolize -2, -3) s živým náhledem ve formuláři a povolenou ruční úpravou. Server vynutí tvar i unikátnost mezi aktivními tokeny a schváleními: duplicitní aktivní název odmítne s českou chybou (409), neplatný tvar 400 a rezervovaná jména (sofie, admin, administrator, system, synthesis, control, root, support) smí jen agentní subjekt Sofie. Existující duplicity v databázi start ani seznam neshodí a tiše se nemění; přehled je varovně označí a rotace téhož tokenu název zachová.",
    "Bezpečnostní oprava správy tokenů (nález 17. 12. 2026 22:40): zrcadlo /v1/agent/admin/* v 1.20.19 blokovalo účty/role, rozcestník, klíče Synthesis ID a exporty, ale ne správu agentních tokenů — token s admin:write si přes něj mohl vytvářet, rotovat a zneplatňovat tokeny, měnit politiku a vydávat schválení. Nově hard-deny tokens.manage v dispatchi i druhá pojistka v admin handlerech: mutace správy tokenů, politiky, schválení, opt-inů a onboardingu smí jen neomezený administrátor přihlášený session, agent ani nouzový token ne, ani se schvalovacím záznamem. Čtení metadat tokenů, politiky a schválení agentovi dál jde, seznam dobrovolníků s e-maily a detail osoby nikdy. Produkční 1.20.19 díru dál má do nasazení 1.20.20.",
    "Whoami (/v1/agent/me) vrací srozumitelnou identitu: subjectType, name, roleLabel česky (agent Sofie / dobrovolník: role), tokenId, prefix, štítek klienta, scopes, projekty, expiraci a writeEnabled/adminWrite; pole role zůstává kompatibilní (dobrovolník skutečnou roli, agent null). Audit agentních akcí nese název agenta, id tokenu a prefix, takže identitu rozliší i při stejném názvu. Rezervovaná jména i varianty (sofie-2, admin-*, system-*) smí jen přesně „sofie“ agentního subjektu; dobrovolník ani jiný agent je nedostane.",
    "Nové endpointy jen pro neomezeného administrátora přihlášeného session: GET /v1/admin/agent-volunteers (hledání/stránkování, audit čtení bez e-mailů), GET /v1/admin/agent-people/:id a POST /v1/admin/agent-messages (jen s opt-inem, audit bez těla zprávy). Agentní token Sofie i nouzový token dostanou 403 a zamítnutí se audituje. OAuth ani MCP v této verzi nejsou — větev 1.20.18 čeká nezávislý audit a rebase, žádné falešné OAuth tlačítko.",
  ]},
  { version: "1.20.19", date: "17. 12. 2026", items: [
    "Bezpečnostní oprava: agentní token už přes konektor nemůže spravovat účty ani role (oprávnění admin účtů, pozvánky, přiřazování rolí uživatelům i dobrovolníkům, reset hesel) ani se scopem admin:write a schvalovacím záznamem — server vrací 403 hard_deny. Nasazená 1.20.17 tuto mezeru má; oprava jde až s 1.20.19.",
    "Stránka Agentní tokeny přehlednější: projekty se vybírají zaškrtávátky z položek (včetně volby Všechny projekty ALL) místo ručního psaní ID, práva jdou vybrat všechna nebo výběr zrušit a hodnota tokenu jde zkopírovat tlačítkem při jednorázovém zobrazení po vytvoření či rotaci. V seznamu se hodnota dál nikdy nezobrazuje a v databázi je jen hash. Části vytvoření, seznam a onboarding jsou vizuálně odlišené. Oprávnění se nemění: ALL i admin:write jen pro Sofii, vydává jen neomezený administrátor.",
    "Klíče Synthesis ID synthesisId, synthesisIdProfiles a crossAppUnlock v registru projektů Bezpečně se Samem, Samovy minihry a Matematika se Samem. Všechny citlivé a výchozí vypnuté (fail-closed); zapíná je jen neomezený administrátor přihlášený v Controlu, agentní token je nemění ani se scopem admin:write. Samotné nasazení nic nezapíná, pilot zapíná po jednom.",
    "Karta rozcestníku může nést volitelné health a version endpointy (jen https) pro stránku stavu služeb; veřejné API je vrací jen u viditelných karet. Číslo 1.20.19 je vědomě po 1.20.18 (MCP+OAuth čeká nezávislý audit): balíček 1.20.18 se po 1.20.19 nenasazuje, jeho diff se po auditu rebasuje na 1.20.19 a vydá jako 1.20.20 s novým SHA a novým schválením.",
  ]},
  { version: "1.20.17", date: "17. 12. 2026", items: [
    "Automatický rozcestník projektů: veřejná stránka /projekty (i slovensky), veřejné API /v1/public/projects a obecný vkládací skript /projekty/embed.js pro libovolný web. Seznam se čte z Controlu, takže nový projekt se přidá jen úpravou v administraci, bez nového nasazení.",
    "Globální sekce Rozcestník projektů: všechny karty včetně skrytých, hledání a filtr, náhled karty, úprava CZ/SK textů, odkazu, kategorie, ikony, barvy, pořadí, viditelnosti a označení. Každý nový projekt dostane skrytý návrh karty automaticky; ruční záznam bez projektu (Tátova cesta) jde založit i smazat.",
    "Viditelnost není aktivace: připravený projekt se po zapnutí ukáže jen jako Připravujeme a jeho přepínače ani licence dál veřejně neexistují, archivovaný se neukáže nikdy. Publikovat smí jen neomezený administrátor v Controlu, agentní token rozcestník měnit nemůže. Minimální verze pro konektor zůstává 1.20.15, helper archiv se nemění.",
  ]},
  { version: "1.20.16", date: "17. 12. 2026", items: [
    "Detailní návod pro dobrovolníky jako podstránka /muse/navod, odkazovaná ze stránky /muse i z manifestu connector.json: kdo co dělá, připojení, scopes, práce s Muse, přechod z ChatGPT (Custom GPT na osobních účtech nejde, MCP s OAuth se připravuje), Notion, zpráva Sofii, bezpečnost a checklist. Kopírovatelné příkazy v blocích.",
    "Veřejná stránka dál jen GET, noindex, bez session, cookies, dat a tokenu, s bezpečnostními hlavičkami a rate limitem. Minimální verze pro konektor zůstává 1.20.15, helper archiv se nemění. Pilot se skutečným cizím Muse zatím NOT_VERIFIED.",
  ]},
  { version: "1.20.15", date: "17. 12. 2026", items: [
    "Onboarding dobrovolníků ke konektoru: neomezený administrátor schválí konkrétního dobrovolníka, maximální scopes podle role, projekt jen Bezpečně se Samem, maximální expiraci a platnost schválení; dobrovolník si token vydá sám na stránce Můj Muse konektor, hodnotu vidí právě jednou jen on.",
    "Jeden aktivní samoobslužný token, rotace starý zneplatní okamžitě, schránka jen s opt-inem; licences:read a admin:write dobrovolník nikdy nedostane.",
    "Veřejná stránka /muse jako hlavní vstup pro dobrovolníka i jeho Muse: příkaz ke zkopírování, manifest connector.json a onboarding archiv se SHA-256 počítanou za běhu. Pilot se skutečným cizím Muse zatím NOT_VERIFIED.",
  ]},
  { version: "1.20.14", date: "17. 12. 2026", items: [
    "Plná administrativní práva Sofie přes konektor: scope admin:write jen pro agentní token, zrcadlo admin API na /v1/agent/admin/*.",
    "Citlivé přepínače přes konektor jen se schvalovacím záznamem Jiřího v Controlu; hodnoty klíčů a tokenů se přes API nikdy nevracejí.",
    "Idempotence zápisů konektoru, audit každého admin zápisu s aktérem agent:sofie; dobrovolníci dál jen průnik scopes a RBAC.",
  ]},
  { version: "1.20.13", date: "17. 12. 2026", items: [
    "Agentní tokeny konektoru pro Sofii a dobrovolníky: scopes jen pro čtení, projekty, expirace, rotace, zneplatnění, audit.",
    "Čtecí endpointy /v1/agent/* s requestId, jednotným chybovým kontraktem a rate limitem na token.",
    "Serverová politika konektoru s tvrdými zákazy a schvalovacími záznamy; admin zápisy Sofie existují, citlivé přepínače jen se schvalovacím záznamem.",
    "Schránka zpráv mezi Sofií a Muse dobrovolníka s opt-inem; nápověda ke konektoru a kapitoly pro každou roli, veřejné v rámci kolektivu.",
    "Sloučeno s finální 1.20.12 včetně noční mobilní QA, bezpečnostních oprav a nápovědy s 20 tématy.",
  ]},
  { version: "1.20.12", date: "16. 12. 2026", items: [
    "CMS vzhled jako WordPress/Joomla: síťová administrace a administrace projektu, mobilní spodní navigace.",
    "Registr Synthesis API klíčů projektů: scopes, prostředí, rotace, zneplatnění, heartbeat s manifestem schopností.",
    "Mobilní UI/UX: štíhlá lišta, kompaktní karty projektů, chipy filtrů a scopes, příkazová paleta.",
    "Detailní nápověda s hledáním, oblíbené a nedávno otevřené projekty, stav připojení projektu.",
    "Připravené projekty Matematika a Minihry zůstávají veřejně neaktivní do výslovné aktivace.",
    "Noční QA a bezpečnostní fáze: mobilní lišta s popisky, kontrast tmavého režimu, rate limit per API klíč, redakce auditu, gzip administrace.",
    "Nápověda rozšířená na 20 témat s rozcestníkem podle oblastí, souvisejícími tématy a roadmapou připravovaných funkcí.",
  ]},
  { version: "1.20.11", date: "16. 12. 2026", items: [
    "Stav projektu prepared a registr nových projektů s přepínači nastavitelnými předem.",
  ]},
  { version: "1.20.10", date: "16. 12. 2026", items: [
    "Produkční verze před 1.20.12: výběr projektu, etapy pozornosti, detailů, podpory, provozu a webu.",
  ]},
];
