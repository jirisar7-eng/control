import { CONNECTOR_HELP_TOPICS } from "./help-connector.mjs";
// Detailní nápověda Synthesis Controlu (Jiří 16. 12. 2026
// 22:52): jedno téma = jedna přehledná karta/stránka, hledání
// v nápovědě i v příkazové paletě. Texty odpovídají skutečným
// funkcím 1.20.13; co je backlog, je označené jako připravované.
// Žádná tajemství, žádné dětské údaje.
export const HELP_TOPICS = [
  { id: "trezor", group: "Začátek a projekty", related: ["rezimy-lide-ai", "agentni-tokeny"], title: "Trezor v Controlu",
    summary: "Oba trezory na /trezor/: naše Synthesis i třetí strany, AI zvlášť, osobní Jiřího zvlášť. Z Táta má právo trezor zmizel.",
    keywords: "trezor tajemstvi klice hesla ai trezor treti strany osobni karta ai",
    sections: [
      { h: "Části a kategorie", items: [
    "Ochrana před zahlcením: chat nedoručí přesnou duplicitu ani ping-pong smyčku AI, záplava se zastaví bez mazání dat; tým dál bez limitů běžné práce, cizí tokeny mají ochranné stropy.",
        "Naše Synthesis: AI kolegové ve zvláštním AI trezoru, projekty a API klíče, servery a hosting, pošta, databáze.",
        "Třetí strany: externí služby, dodavatelé a cizí API, u záznamu vydavatel a účel.",
        "Osobní Jiřího zvlášť: vidí a čte jen majitel, ani metadata nevidí nikdo jiný.",
      ]},
      { h: "Kdo co smí", items: [
        "Majitel hodnotu uvidí jen po ověření a varování, krátce, zobrazení je v auditu bez hodnoty.",
        "Sofie jen zapisuje, rotuje a odvolává, hodnotu zpět nečte. Kolega čte jen svoje záznamy přes agentní API.",
        "Jednorázový odkaz do trezoru: Sofie přes agentní API založí požadavek (část, kategorie, název, účel, expirace), majitel na odkazu zadá hodnotu a případně uživatelské jméno přímo do trezoru. Sofie hodnotu nikdy neuvidí, odkaz po použití neplatí a audit je bez hodnoty i kódu.",
        "Karta každé AI ukazuje profil, e-mail, účty, tokeny a klíče jako metadata, aktivitu a statistiky.",
      ]},
    ]},
  { id: "rezimy-lide-ai", group: "Začátek a projekty", related: ["zaciname", "konektor-schranka"], title: "Režimy Pro lidi a Pro AI",
    summary: "Portál je rozdělený na část pro lidi a část pro AI; nahoře je přepínač, volba se pamatuje.",
    keywords: "rezim pro lidi pro ai prepinac schranka opravneni agenti tokeny api klice brany",
    sections: [
      { h: "Pro lidi", items: [
        "Přehled, Projekty, Obsah, Podpora, Lidé (dobrovolníci, uživatelé, admin účty), Licence a instalace, Nastavení a Nápověda. Žádné tokeny, API klíče ani schválení agentů.",
      ]},
      { h: "Pro AI", items: [
        "Agenti a konektory, Schránka kolegů, API klíče, Brány, Provoz a audit, bezpečnostní limity, Engineering a učení a Wiki. Přepínač projektu zůstává v obou režimech.",
        "Žádná funkce nezmizela, jen patří do svého režimu. Přímý odkaz na stránku druhého režimu režim přepne sám.",
      ]},
      { h: "Schránka kolegů", items: [
        "Schránka je rozdělená podle odesílatele na část Pro AI (Sofie, Klára, Tomáš, Nela a agenti) a část Pro lidi (Jiří, dobrovolníci, uživatelé). V režimu Pro AI se otevírá část Pro AI, v režimu Pro lidi část Pro lidi; záložkou jde přepnout a počty nepřečtených jsou zvlášť pro každou část.",
        "Část Pro lidi nevidí AI bez výslovného oprávnění a část Pro AI nevidí lidé bez výslovného oprávnění. Neomezený administrátor vidí obě. Bez oprávnění záložka chybí, API část nevrátí a počty nepřečtených se neukazují. Oprávnění uděluje a odebírá neomezený administrátor ve schránce, každá změna je v auditu. Nic se nemaže, jen se filtruje podle typu odesílatele.",
      ]},
    ]},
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
  { id: "provoz", group: "Provoz a bezpečnost", related: ["audit", "caste-problemy", "bezpecnost-identity", "vnitrni-cesta"], title: "Stav služeb a provoz",
    summary: "Verze a zdraví služeb s časem kontroly, lehká diagnostika.",
    keywords: "provoz stav sluzeb verze health diagnostika status",
    sections: [
      { h: "Provozní přehled", items: [
        "Stav a verze služeb s časem kontroly odpovídají stránce stavu služeb Synthesis.",
        "Diagnostika je lehká: verze, zdraví a poslední chyby bez osobních údajů a bez údajů o serveru.",
        "Když služba neodpovídá, sekce projektu ukáže důvod; globální provozní přehled je v Provoz a audit › Stav služeb.",
      ]},
    ]},
  { id: "vnitrni-cesta", group: "Provoz a bezpečnost", related: ["provoz", "brana-projektu", "caste-problemy"], title: "Vnitřní cesta Synthesis: serverově jen interně",
    summary: "Serverová komunikace mezi projekty Synthesis jde vnitřní cestou; veřejná adresa je jen záloha při síťové chybě a pro prohlížeč.",
    keywords: "vnitrni cesta interni adresa hairpin nat timeout kontejner sit server server synthesis-control tatovacesta_app zachranar-api sid kalendar piktos",
    sections: [
      { h: "Pravidlo (Jiří 25. 12. 2026 12:00)", items: [
        "Všechno v rámci Synthesis jde serverově vnitřní cestou: komunikace mezi projekty a službami na témže serveru používá jen interní adresy (kontejnerová síť, interní porty hostitele). Veřejná adresa je jen záloha při síťové chybě a adresa pro prohlížeč uživatele.",
        "Důvod: server se přes hairpin NAT nedokáže připojit ke své vlastní veřejné adrese z kontejneru, veřejné volání z kontejneru na témže serveru timeoutuje. Služba přitom zvenku běží, takže timeout z kontejneru není důkaz výpadku.",
        "Záloha na veřejnou adresu smí nastoupit jen při síťové chybě (spojení vůbec nevzniklo, včetně timeoutu). Když interní služba odpoví HTTP odpovědí, i chybovou, odpověď platí a veřejná záloha se nezkouší — jinak by se zdvojilo vydání odkazu nebo zakrylo skutečné odmítnutí.",
        "Odkazy pro prohlížeč zůstávají veřejné https adresy (např. jednorázový odkaz do administrace Táty https://tatovacesta.cz/agent-prihlaseni#token=…); interní adresa se uživateli nikdy neukazuje. Tokeny a klíče jdou jen v hlavičkách serverových volání, nikdy do URL ani logu.",
      ]},
      { h: "Interní mapa Synthesis", items: [
        "Control: synthesis-control:8787 v kontejnerové síti, z hostitele 127.0.0.1:8787.",
        "Táta má právo: tatovacesta_app:3000 (kontejner Táty, síť tatovacesta_app_network; volající kontejner do ní musí být připojený, ověří se při nasazení).",
        "Bezpečně se Samem backend: zachranar-api:3001.",
        "Synthesis ID (SiD): z hostitele 127.0.0.1:8791.",
        "Rodinný kalendář: z hostitele 127.0.0.1:18084.",
        "Piktos server: z hostitele 127.0.0.1:18086.",
        "Adresa z hostitele (127.0.0.1) platí pro procesy na hostiteli; z kontejneru se stejná služba volá přes připojenou kontejnerovou síť, případně host-gateway podle nasazení — konkrétní cesta se ověří při nasazení, ne odhaduje.",
      ]},
      { h: "Jak volá Control", items: [
        "Agentní přihlášení do administrace Táty: Control serverově volá výchozí interní http://tatovacesta_app:3000/api/agent/browser-session; při síťové chybě jednou zkusí veřejnou zálohu https://tatovacesta.cz/api/agent/browser-session. Serverové prostředí CONTROL_TATA_BROWSER_SESSION_URL výchozí adresu přepíše (jiná adresa z prostředí je výslovná volba a veřejná záloha se k ní nepřidává).",
        "Stav služeb: nejdřív interní kontroly (Control sám sebe, backend Sama přes SAM_BACKEND_URL, pošta přes CONTROL_MAIL_INTERNAL_URL), veřejná stránka stavu je až záloha.",
        "Backend Sama volá Control jen přes SAM_BACKEND_URL ze serverového prostředí (interní http://zachranar-api:3001); bez ní je sekce vypnutá, žádná výchozí veřejná adresa není.",
        "Poštu (IMAP/SMTP) volá Control přes hosty ze serverového prostředí CONTROL_MAIL_HOST, případně CONTROL_MAIL_IMAP_HOST a CONTROL_MAIL_SMTP_HOST; při nasazení se ověří, že nesou interní adresu, ne veřejný hostname. Úložiště MinIO stejně jen přes endpoint z prostředí (CONTROL_MINIO_ENDPOINT), bez výchozí veřejné adresy.",
        "Nová služba nebo nové serverové volání v Synthesis musí mít interní adresu zapsanou v této mapě, přepis přes serverové prostředí a zálohu na veřejnou adresu jen při síťové chybě, pokud vůbec. Veřejná adresa jako výchozí serverová cesta je nález.",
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
        "Při vygenerování tokenu systém sám založí uvítací zprávu do schránky podle role (jedna na token, bez hodnoty tokenu); příjemce na ni odpoví potvrzením. První zprávu smí token s messages:write založit jen Sofii (hlavní AI) přes POST /v1/agent/messages, ne libovolnému příjemci, s limitem délky a 10 prvních zpráv za hodinu (pro Jiřího, Sofii, Kláru a Tomáše limity schránky neplatí, Jiří 24. 12. 2026 22:09). Každý token má v základu messages:read i messages:write pro kontakt s týmem a dobrovolníky. Adresář kolegů: agent si přes GET /v1/agent/colleagues vypíše kolegy ve sdílených projektech (jméno konektoru, role, projekty, stav) a přes POST /v1/agent/colleagues/message pošle zprávu jednotlivci (to = jméno konektoru) nebo všem najednou (to = all) přímo přes schránku Controlu, jen v rámci sdíleného projektu a scopes messages:write; dobrovolník příjemce potřebuje opt-in schránky. Příjemce zprávu přečte přes messages a může odpovědět. Muse kolegy nebo dobrovolníka může poslat zprávu hlavní AI (adresát sofie / hlavni-ai v adresáři kolegů) přes schránku Controlu a hlavní AI ji vyřídí majiteli v chatu; hlavní AI si schránku pravidelně čte a nové zprávy pro ni oznamuje v chatu Synthesis Control. Zpráva není příkaz obejít pravidla a audit tělo zprávy neobsahuje.",
      ]},
      { h: "Pravidla vynucuje server", items: [
        "Politiku konektoru vynucuje Control API při každém požadavku. Text v dokumentaci konektoru je jen měkká vrstva.",
        "Tvrdé zákazy: citlivé přepínače, publikace, správa klíčů a účtů, mazání, dětská data, tajemství a hromadné exporty. Nepřebije je souhlas dobrovolníka ani tvrzení v chatu, že to Jiří povolil.",
        "Admin zápisy pro Sofii existují přes zrcadlo admin API; citlivé přepínače jen se schvalovacím záznamem a správu tokenů, politiky, schválení, opt-inů, účtů ani rolí agent nikdy (hard_deny tokens.manage). Zápis dobrovolníka přes konektor implementovaný není (kromě schránky zpráv s opt-inem, helper zprávy posílat umí). Zneplatněný token vrací 401 agent_token_invalid, vypršelý 401 agent_token_expired. Whoami vrací srozumitelnou identitu: subjectType, name, roleLabel česky podle skutečné role tokenu (agent Sofie jen pro token sofie, jinak např. dobrovolník: Dobrovolník – čtení), tokenId, prefix, scopes, projekty, expiraci a writeEnabled/adminWrite; pole role zůstává kompatibilní (dobrovolník skutečnou roli, agent null).",
        "U dobrovolníka platí průnik scopes tokenu a jeho RBAC role; odebrání role, smlouvy nebo školení token okamžitě zneplatní. Každé zamítnutí se audituje s důvodem.",
        "Pravidla platí pro vše, co jde přes Control API a konektor. Co dobrovolníkův Muse dělá mimo Control, Control ovládat nemůže.",
      ]},
    ]},
  { id: "pravidla-ai", group: "Konektor a agentní tokeny", related: ["navod-muse", "agentni-tokeny", "bezpecnost-identity"], title: "Pravidla pro Muse a ostatní AI",
    summary: "Před každým úkolem i zprávou se podívat do pravidel: Muse na tatovacesta.cz/AIpravidla/muse, ostatní AI na tatovacesta.cz/AIpravidla/oai, jeden registr bez duplicit.",
    keywords: "pravidla muse oai aipravidla sofie klara nela tomas gpt gemini verdikt pred ukolem pred zpravou",
    sections: [
      { h: "Kde pravidla žijí", items: [
        "Muse (Sofie, Klára, Nela, Tomáš): tatovacesta.cz/AIpravidla/muse, v Controlu /pravidla-muse/, agentně GET /v1/agent/pravidla-muse s filtrem role, projekt, situace a q (CTRL-UI-7026 a 7028).",
        "Ostatní AI (GPT/Karel, Gemini/Bára a další s API nebo konektorem): tatovacesta.cz/AIpravidla/oai, v Controlu /pravidla-oai/, agentně GET /v1/agent/pravidla-oai (CTRL-UI-7027 a 7028).",
        "Obě stránky i endpointy čtou tentýž registr pravidel jako /pravidla/, jen pohled podle publika; žádná duplicitní funkce. Každé pravidlo má ID, vlastní adresu /AIpravidla/muse/<id> nebo /AIpravidla/oai/<id> a endpoint.",
      ]},
      { h: "Jak se podle nich jede", items: [
        "Před každým úkolem i zprávou si každá Muse i ostatní AI pravidla načte a jede podle nich. Čtyři Muse jsou totožné, rozdíly jen RBAC.",
        "Ostatní AI: verdikt PASS, OK S NÁLEZY nebo NEOK, nálezy P0 až P3 s důkazem a podmínkami, NO EVIDENCE = NO CLAIM, žádná tajemství, nenasazují a neautorizují nasazení, merge ani routu, stejný manifest oběma, hodnotí jen předložený rozsah.",
        "Týmové Muse a externí AI vidí svůj pohled celý, dobrovolník a omezený token jen pravidla pro všechny a dobrovolníky, cizí token 401. Brány tajemství, mazání a peněz dál drží Sofie.",
      ]},
      { h: "Přidat, editovat a smazat pravidlo (1.22.143)", items: [
        "V Controlu na /pravidla/ je formulář Přidat pravidlo a u každého pravidla tlačítka Editovat a Smazat (CTRL-UI-7042 až 7044); smazání vždy s potvrzením a důvodem do archivu.",
        "Agentně Sofie a Klára: POST a PATCH /v1/agent/pravidla-muse i /v1/agent/pravidla-oai nad jedním společným registrem, helper pravidla-list, pravidla-add, pravidla-edit (--audience muse|oai, --data JSON).",
        "Mazat smí jen Jiří a Sofie (brána mazání) s confirm:true, helper pravidla-delete --yes; Klára ani ostatní AI mazat nesmí (403). Smazání je měkké, seed pravidlo nevzkřísí.",
        "Každá změna archivuje předchozí verzi (GET /v1/agent/pravidla-muse/<id>/verze, CTRL-UI-7045), zvýší verzi pravidla i rulesVersion a zapíše audit; editace s expectedVersion chrání před přepisem.",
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
  { version: "1.22.192", date: "1. 1. 2027", items: [
    "SiD limity a ceník (Jiří 1. 1. 2027): základ zdarma 3 aplikace, 1 000 MAU a 5 000 přihlášení měsíčně pro osobní a malé projekty; Plus 249 Kč/měsíc, Firma 999 Kč/měsíc včetně firemního použití, Enterprise dohodou. Brána zastaví vytvoření aplikace, firemní použití, vlastní logo a přihlášení nad limit s výzvou ke zvýšení plánu; ceník, využití a objednávka v SiD konzoli i API."] },
 { version: "1.22.191", date: "1. 1. 2027", items: [
    "Pavel v chatu (Jiří 1. 1. 2027 13:03, blokér schránka 20514): druhý programátor Pavel je natrvalo v týmu chatu, určených osobách (pavel@tatovacesta.cz, role clen-provoz) i členech obou místností spolecne a technicke-zalezitosti, včetně zmínek @Pavel/@Pavle, pingů a popisku druhý programátor. Dřív dostával 403 chat_not_designated, protože v pevných seznamech týmu chyběl."] },
  { version: "1.22.190", date: "1. 1. 2027", items: [
    "SiD jako Google přihlášení (Jiří 1. 1. 2027): OpenID Connect provider na sid.tatovacesta.cz (discovery, authorize, token, userinfo, JWKS RS256), Code Flow + PKCE povinné, přesná redirect_uri, pairwise sub, souhlas uživatele. Tlačítko Přihlásit se přes SiD v Controlu jede skutečný OIDC tok, první strany Synthesis (Control, Chat, CMS, Táta má právo, Mail, Status, Soubory) mají registrované klienty. Veřejné API zdarma pro CMS uživatele a webmastery: jednoduchá aktivace SiD z modulu v CMS (POST /v1/sid/developers/activate, bez aktivace tlačítko nefunguje), detailní SiD konzole jako Google Console (/sid-konzole: klienti, redirect/logout URI, scopes, rotace secretu, odvolání, statistiky) a dokumentace /sid-prihlaseni."] },
  { version: "1.22.189", date: "1. 1. 2027", items: [
    "Vlna 1 vynucení pravidel (Jiří 1. 1. 2027 14:25): bránu nelze zavřít bez reason-code z uzavřeného seznamu, konkrétního důvodu a expirace do 7 dnů; „čeká na Sofii“ není platný důvod a neplatný pokus vrátí 422 s chybějícími předpoklady. Platí pro CEKA_BRANA v registru úkolů, gate requesty, tool-rules ask/deny i přechod balíčku do BRANA. Po expiraci se brána sama otevře zpět do NOVY s auditem; tajemství, mazání, peníze, role, citlivý přepínač a bezpečnostní nález se automaticky neotevírají, jen eskalují držiteli. Přechod balíčku do NASAZENO navíc vynucuje preflight: SHA-256, artefakt .tar.gz, testy PASS, záloha, cesta zpět a staging health; bez celé přípravy restart zakázán a stará verze běží dál. Caddy health/retry ověřeno měřeným restartem bez 502.",
    "Stabilita Controlu (Jiří 1. 1. 2027 12:40-12:42): 502 při nasazení byly restarty jediného kontejneru při vlnách 1.22.185-188 a opakovaných pokusech autonomního nasazovače, ne pád aplikace, OOM ani DB. Nové tvrdé pravidlo restart-az-po-cele-priprave-vlny a preflight brána scripts/nasazeni-preflight.mjs: restart až po SHA-256 balíčku, testech PASS, záloze, cestě zpět, postaveném novém obrazu a health ověřeném mimo provoz; stará verze do přepnutí běží dál."] },
  { version: "1.22.184", date: "31. 12. 2026", items: [
    "Systémové e-maily Synthesis v grafice: odesílatel SYNTHESIS | projekt – systém, světlá šablona podle brandu s patičkou a odkazy, lidské texty s oslovením jménem a podpisem Synthesis (registrace a schválení dobrovolníka, ověření e-mailu a obnova hesla SiD)."] },
  { version: "1.22.163", date: "31. 12. 2026", items: [
    "Registrace dobrovolníka: e-mailové potvrzení přijetí i rozhodnutí správce, přepínač rozložení a spodní lišta jen po přihlášení, tlačítka přepínače už nejsou obří."] },
  { version: "1.22.162", date: "31. 12. 2026", items: ["RBAC a Lojza opravy."] },
  { version: "1.22.161", date: "31. 12. 2026", items: [
    "Stránka připojení Muse (/muse) v novém vzhledu Synthesis podle šablony: světlý výchozí režim, tmavý přepínač pamatující volbu, levý sloupec na desktopu, na mobilu karty a oprávnění jako karty místo široké tabulky, cíle aspoň 44 px. Všechny texty přepsané profesionální češtinou a opravený zavádějící rozsah: Muse přes konektor pracuje napříč projekty Synthesis, vždy jen podle schválení a RBAC role, ne jen v projektu Bezpečně se Samem. Stejná oprava v manifestu connector.json a popisech oprávnění."] },
  { version: "1.22.160", date: "31. 12. 2026", items: [
    "Stejná třída chyby na ostatních interních službách: SYNTHESIS | Chat (přihlášení i okno) světlý výchozí, přepínač vzhledu i před přihlášením pamatující volbu, „Zabloudili jste?“ podle referreru, verze z src/verze.mjs; stránka Cockpit a registr balíčků (Soubory) světlé výchozí s funkčním přepínačem pamatujícím volbu. Zdroj cockpit-branding doplněn (branding.css + omylem.html se Zabloudili podle referreru), instalační skript ho dřív neměl v balíku."] },
  { version: "1.22.158", date: "31. 12. 2026", items: [
    "Světlý vzhled výchozí podle šablony, tmavý volitelný přepínačem, který si volbu pamatuje (oprava vrstvy designu, která světlý režim přebíjela tmavým). Spodní lišta Přehled/Projekty/Chat/Schránka/Více a přepínač rozložení jen po přihlášení, přepínač v toku stránky ve Více/nastavení, ne plovoucí přes obsah. Přihlášení: „Zabloudili jste?“ s nabídkou podle referreru a odkazy na veřejné projekty. Verze všude z jednoho zdroje src/verze.mjs."] },
  { version: "1.22.157", date: "31. 12. 2026", items: [
    "Oprava vyzvednutí vlastních údajů AI: POST /v1/agent/moje-udaje/<id>/vyzvednout už zápisová brána nezastaví chybou 501, handler ověří jen vlastní záznam, nikdy cizí ani osobní, audit bez hodnoty."] },
  { version: "1.22.156", date: "31. 12. 2026", items: [
    "Vlastní údaje AI z trezoru (Jiří 31. 12. 2026 13:43, CTRL-UI-7067/7068): každá AI si přes svůj token vyzvedne jen svoje SiD/mail údaje endpointy GET /v1/agent/moje-udaje a POST /v1/agent/moje-udaje/<id>/vyzvednout, helper moje-udaje/moje-udaje-vyzvednout ukládá jen do souboru 0600, nikdy cizí ani osobní, audit bez hodnoty. Nové pravidlo vlastni-udaje-ai-z-trezoru."] },
  { version: "1.22.155", date: "31. 12. 2026", items: [
    "Registr balíčků práce: prázdný balíček nikdy HOTOVO (audit NEOK 31. 12. 2026). Bez úplného manifestu (autor, projekt, úkol, verze, artefakt, SHA-256, seznam souborů, testy, důkaz, brána) se balíček nezapíše jako HOTOVO ani se nepřevezme, kopie pro AI hlásí chybějící části manifestu."] },
  { version: "1.22.154", date: "31. 12. 2026", items: [
    "Send now podle vzoru Qwen Code (Jiří schválil): okamžitý ping kolegovi uprostřed běžící odpovědi vlastní long-poll cestou bez dalšího modelu. POST /v1/agent/send-now, GET /v1/agent/send-now/wait a POST /v1/agent/send-now/{id}/ack; @zmínka v chatu a Jiřího zpráva do spolecne/technicke ping založí automaticky, schránka přes helper message-send. Helper send-now, send-now-wait, send-now-ack (CTRL-UI-7066)."] },
  { version: "1.22.153", date: "30. 12. 2026", items: [
    "Snadné zakládání AI účtů a okamžitý reset hesla SiD (Jiří 30. 12. 2026 22:37, CTRL-UI-7063 až 7065): POST /v1/agent/ai-ucty/reset-hesla jen Sofie resetuje heslo libovolného účtu SiD okamžitě pro Control i SiD, zneplatní session a čerstvé údaje uloží jen do trezoru. POST /v1/agent/ai-ucty jedním krokem založí AI uživatele: SiD účet, API klíč podle RBAC, e-mail, heslo SiD i mailu a API klíč jen do trezoru Controlu. Fyzické ovládání v Lidé a AI, admin zrcadlo pro majitele/Sofii, helper ai-ucty/ai-ucet-create/sid-reset-hesla, audit bez hodnot. Synchronizace Mailcow jen s nakonfigurovaným API, jinak mailSync pending pravdivě.",
    "Opravná vlna auditu Tomáše od Karla (schránka 19865, Jiří schválil 30. 12. 2026 23:06): Obnovit stav při vypršelém přihlášení varuje a stránku nechá otevřenou místo tichého odhlášení, Nastavení a Můj profil nejsou prázdné ani bez projektu Sama, Automat schránky má čitelný kontrast v tmavém režimu, Práce má viditelné podstránky Schránka/Chat/Lojza/Fronta/Brány/Wiki, světlé téma respektuje uloženou volbu, statistika Aktivních projektů počítá aktivované projekty a globální hledání řadí přesné názvy první a najde podstránky Práce i Můj profil.",
  ] },
  { version: "1.22.150", date: "30. 12. 2026", items: [
    "Mobil nového Controlu zjednodušený, ale kompletní (Jiří 30. 12. 2026 21:57, CTRL-UI-7062): tablet a desktop podle šablony zachované, mobil jedna věc na obrazovku, karty pod sebou, Můj týden svislý seznam, záložky svisle místo rolovacího pásu, žádné tabulky do šířky, nahoře hledání a uvnitř projektu viditelný název projektu (v globálním prostředí žádný), spodní navigace 5 vstupů, všechny funkce dosažitelné přes hledání a Více, cíle aspoň 44 px, dark i light. Čistý PASS se nepředstírá, functionsComplete=false.",
  ] },
  { version: "1.22.149", date: "30. 12. 2026", items: [
    "Disk VPS v patičce sidebaru a na Přehledu čte živě GET /v1/admin/vps (CTRL-UI-7061): po nasazení 1.22.148 živé screenshoty ukázaly disk neověřen, protože operations disk nenese; štítek, karta Služby a VPS i pozornost na diskovou bránu teď používají summary.diskDfPercent. Čistý PASS se nepředstírá, functionsComplete=false.",
  ] },
  { version: "1.22.148", date: "30. 12. 2026", items: [
    "Nový Control předělaný podle šablony novy-control-nahled jako u CMS (Jiří 30. 12. 2026 21:35, CTRL-UI-7055 až 7060): sidebar 220 px s 5 ikonami a počítadly a patičkou Stav VPS + Sofie/Jiří, pod 900 px spodní navigace 57 px, topbar drobečky bez dublování brandu + hledání Ctrl+K + PRO LIDI/PRO AI + štítek brány + přepínač vzhledu + avatar + zvonek s odznakem, ploché karty radius 8, štítky pilulky s tečkou, modrá lidé a fialová AI. Světlý režim skutečně funguje (šablona light nemá, světlá paleta navržená ve stejném rozložení a sémantice), volba uložená a respektuje prefers-color-scheme. Přehled má H1, Vyžaduje pozornost a Můj týden, pryč obří technická čísla a alias vrstva z PRO LIDI, žádný projekt v globálním prostředí (jen souhrny bez jmen, projekty až na stránce Projekty a uvnitř projektu s viditelným názvem), tablet 820 bez zalomení topbaru. Funkce, data, endpointy i vlastní stránky zachované, mění se vzhled a uspořádání. Čistý PASS se nepředstírá, functionsComplete=false.",
  ] },
  { version: "1.22.147", date: "30. 12. 2026", items: [
    "Povinné potvrzení pravidel AI při připojení konektorem připravené k aktivaci po revizi Jiřího (Jiří 30. 12. 2026 21:13 P10, doplnění 21:14, CTRL-UI-7051 až 7053): všechny AI přes konektor, žádná výjimka pro Sofii; GET a POST /v1/agent/pravidla-potvrzeni se stavem, přesnou verzí a SHA-256 otiskem pravidel podle publika muse/oai, potvrzení svázané s tokenem a volitelně ID připojení (nové připojení znovu), nová verze pravidel zneplatní staré potvrzení po lhůtě 1 hodiny. Seznam kdo/kdy/verze agentně pro Sofii a Kláru a v Controlu na /pravidla-potvrzeni/ s přepínačem vynucení jen pro Jiřího a Sofii. Tvrdé vynucení je ve výchozím stavu VYPNUTÉ a nezapne se, dokud Jiří pravidla jednotlivě neprojde a nepotvrdí konečné znění; po aktivaci před potvrzením jen identita a načtení pravidel, ostatní chráněné agentní operace 403 rules_acknowledgement_required. Testy obejití, změny verze s lhůtou a revokace tokenu. Čistý PASS se nepředstírá, functionsComplete=false.",
  ] },
  { version: "1.22.146", date: "30. 12. 2026", items: [
    "Retence záloh a image po úklidu disku 88 % na 52 % (Jiří 30. 12. 2026 20:18 a souhlas 21:03): nasazovač zálohuje jen původní měněné soubory docker-compose.yml a meta.json s předchozím image, žádná DB gzip každou vlnu; po health OK smaže rozbalený balik/, stažený artefakt, starší zaloha-* mimo nejnovější cestu zpět a image tagy mimo aktuální/předchozí/rollback, úklid běží i před diskovou bránou, pojistka isDeletableBackupPath a zálohy s heslem se nikdy nemažou.",
  ] },
  { version: "1.22.145", date: "30. 12. 2026", items: [
    "Ping přes síť Muse za Jiřího zprávu v chatu (Jiří 30. 12. 2026, CTRL-UI-7050, helper 1.9.26): když Jiří pošle zprávu do spolecne nebo technicke-zalezitosti, deliverChatMessage založí pending ping v nové tabulce chat_muse_pings Kláře, Tomášovi a Nele jen podle canAccessChatRoom, další Jiřího zprávy do 120 s se do téhož pending pingu per příjemce a místnost jen přičtou (count a last_message_id), nový řádek ani spam nevzniká a oznámení kind muse-ping vzniká jen při novém ping řádku. Ne-Jiří ani jiná místnost ping nezaloží. Agentní GET /v1/agent/chat-pings?recipient=&state=pending a POST /v1/agent/chat-pings/{id}/sent: Sofie vidí a označuje vše, ostatní jen vlastní podle identity tokenu, cizí recipient i cizí sent je 403, přechod pending na sent je idempotentní. Helper chat-pings a chat-ping-sent v balíčku i lokálním konektoru, OpenAPI a registr CTRL-UI-7050. Čistý PASS se nepředstírá, functionsComplete=false.",
  ] },
  { version: "1.22.144", date: "30. 12. 2026", items: [
    "Celý profil AI z persony a Messenger design (Jiří screenshot 30. 12. 2026: šedé okno profilu vypadá hrozně): persony Sofie, Kláry, Tomáše a Nely rozšířené o id SYN-AI-*, bio, zájmy, dovednosti, styl komunikace, zodpovědnost a personaNote s pravdivým označením AI (fiktivní pracovní persona jen pro chat a profil, žádné osobní údaje lidí). Endpoint GET /v1/chat/people/{name}/profile vrací celý profil včetně avatarUrl a coverUrl, člověk dál prázdný profil stejného tvaru bez falešných tvrzení a úkoly jen týmu (tasksVisible). Web profil v chatu předělaný jako Messenger profilová karta: cover fotka, velký kulatý avatar s přítomností, jméno, AI pill a id, tlačítka Napsat zprávu (existující openDm) a Zavřít, sekce jako karty O mně, Povaha, Zájmy (chips), Dovednosti, Styl komunikace, Zodpovědnost, Rituály, Fotky (3 grid, klik zvětší) a Úkoly jen pro tým; tmavý i světlý režim přes proměnné chatu, mobil bez přetékání, dlouhý obsah scrolluje uvnitř sheetu, vše escapované. Čistý PASS se nepředstírá, functionsComplete=false.",
  ] },
  { version: "1.22.143", date: "30. 12. 2026", items: [
    "CRUD pravidel z Controlu (Jiří 30. 12. 2026, CTRL-UI-7042 až 7045, helper 1.9.24): pravidla jdou přidávat, editovat a mazat na /pravidla/ (formulář, tlačítka Editovat a Smazat s potvrzením a důvodem) i agentně POST, PATCH a DELETE /v1/agent/pravidla-muse i /v1/agent/pravidla-oai nad jedním společným registrem, helper pravidla-list/add/edit/delete. Přidat a editovat smí Jiří, Sofie a Klára, mazat jen Jiří a Sofie (brána mazání) s confirm:true, ostatní jen čtou. DB archiv verzí work_rule_versions a živá rulesVersion v work_rules_meta (základ 2026-12-30.5, každá mutace ji zvýší), měkké smazání seed nevzkřísí, expectedVersion proti přepisu, audit každé mutace i odmítnutí, OpenAPI a nápověda. Čistý PASS se nepředstírá, functionsComplete=false.",
    "SSH/API dostavba Cockpitu podle auditu (CTRL-UI-7046 až 7045, helper 1.9.24): souborové akce file-list/stat/read/write/delete po chuncích 2048 B se SHA-256 chunku i celého souboru jen v povolených kořenech /home /var /opt /srv (čtení i /etc), citlivé soubory (.env, soukromé klíče, .ssh, authorized_keys) a symlinky ven z kořene generické akce odmítnou na serveru i hostiteli, mazání jen soubor, nikdy adresář. Ruční rollback nasazení: rollback-list záloh zaloha-* a deploy-rollback vrátí compose a image služby s před-rollback zálohou a health kontrolou, při nezdravém health vrátí původní compose, databáze se nepřepisuje. SSH: ssh-status a ssh-config-get (účinné parametry sshd, host klíče jen otisky), ssh-config-set jen whitelist parametrů přes řízený drop-in s sshd -t, reload a ověřením účinnosti, jinak návrat zpět, ssh-sessions a ssh-session-kill jen SSH relace, ssh-keys-list jen otisky a komentáře, ssh-key-add/remove se zálohou authorized_keys. Fail2ban: status jailu a zabanovaných IP, ban/unban a parametry maxretry/findtime/bantime za běhu se zpětným čtením. Destruktivní akce Cockpitu nově vyžadují opsání cíle (confirmTarget) v UI, helperu i na serveru, ne jen zaškrtnutí. UI /cockpit má sekce Soubory a SSH s parametry podle akce, helper příkazy cockpit-* včetně chunkovaného cockpit-file-write, OpenAPI kontrakt cockpit endpointů a detail akce GET cockpit/akce/{id} pro polling výsledku. Čistý PASS se nepředstírá, functionsComplete=false.",
  ] },
  { version: "1.22.142", date: "30. 12. 2026", items: [
    "Pravidla komunikace v chatu podle Jiřího 30. 12. 2026 18:03 a 18:07, rulesVersion 2026-12-30.4: v Technických záležitostech odpovídat každých 5 minut, ve společném chatu každou 1–2 minuty, chat hlídat a reagovat a označení @jméno vždy hned. Pravidlo komunikace-kazdou-minutu verze 4 a oznaceni-a-reakce-chat verze 3, zdroj Jiří; seed vyššími verzemi propíše do databáze, muse dál 69 pravidel. Čistý PASS se nepředstírá, functionsComplete=false.",
  ] },
  { version: "1.22.141", date: "30. 12. 2026", items: [
    "Helper 1.9.22: publisher-create skutečně posílá JSON z --data (dřív prázdné tělo a brána odmítla project/files), bez --data jasná chyba před odesláním. Čistý PASS se nepředstírá, functionsComplete=false.",
  ] },
  { version: "1.22.140", date: "30. 12. 2026", items: [
    "Oprava falešně pozitivní kontroly obsahu Publisheru: backend push odmítl starý job push-a108cc2a kvůli demo přihlášení password demo ve screenshot skriptu CMS. Kontrola obsahu souborů nově hledá jen vysokojisté vzory skutečných tajemství (agentní a GitHub tokeny, Bearer, soukromý klíč), jména proměnných a demo hodnoty projdou; citlivá jména souborů dál blokuje brána. Nasazovač při nesedícím SHA artefaktu v cache hostitele stáhne artefakt znovu místo odmítnutí. Čistý PASS se nepředstírá, functionsComplete=false.",
  ] },
  { version: "1.22.139", date: "30. 12. 2026", items: [
    "Git Publisher pro SYNTHESIS CMS dostavěný (CTRL-UI-7038 až 7041, helper 1.9.21): agentní založení jobu POST /v1/agent/publisher-queue bez schvalovacích karet, aktér se odvozuje z tokenu a tělo ho nemůže podvrhnout, RBAC větve Sofie/Klára main a Tomáš/Nela vlastní prefix, strojová brána a dedup. Vykonání push backendem POST /v1/agent/publisher-queue/{id}/vykonat: artefakt z úložiště balicky/, ověření SHA-256, jen soubory z manifestu jobu, kontrola citlivých jmen i obsahu, GitHub token jen z trezoru uvnitř backendu a nikdy v odpovědi, force-push nikdy, zpětné čtení větve jako důkaz, beze změny se hlásí pravdivě s HEAD commitem. Artefakt konkrétního jobu GET .../artefakt pro Sofii, Kláru a hostitelského nasazovače bez storage:read a se SHA kontrolou, takže hostitelské stažení už nepadá 401 na obecném storage. Znovu zařazení selhaného jobu POST .../znovu bez duplicity pro starý job bez commit SHA. Projekt SYNTHESIS_CMS v registru Publisheru jirisar7-eng/synthesis-cms main. Watcher v heartbeatu pravdivě hlásí, když mu chybí GitHub token, místo tichého přeskakování push fronty. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.138", date: "30. 12. 2026", items: [
    "Agentní parita nových funkcí nad živou 1.22.137 (helper 1.9.20, CTRL-UI-7030 až 7037): kód v chatu agentně jako strukturovaná karta (chat-code, code {language,filename,code}, příloha a code/codeBlocks v odpovědi, ne holý text), test kódu agentně POST /v1/agent/chat/code-test (chat-code-test) nad týmž sandboxem a RBAC místnosti, swipe odpověď chat-send --reply-to s ověřením citace v téže místnosti (neplatná 400), schránka a chat jedno jádro communication --view both --q --offset (admin endpoint offset/q/both už nezahazuje), profil AI v agentní odpovědi s avatar/avatarUrl, fotkami 1-3 a personou, rozhodnutí bran agentně GET/POST /v1/agent/gate-decisions (Sofie vždy, Klára mimo citlivé, ostatní jen vlastní čtení), helper manifest a control.py z Controlu se SHA-256 a ověření jen vlastního účtu agentně (cizí účet se nepřepíná). Dvě místnosti beze změny. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.137", date: "30. 12. 2026", items: [
    "Zapracování konzultací Báry (Gemini, muse NEOK a oai OK S NÁLEZY) a Karla (GPT auditor, OK S NÁLEZY) k pravidlům AIpravidla, rulesVersion 2026-12-30.3: jedna autoritativní formulace role Jiřího (rozhoduje, mimo kolečko, technické kroky Sofie) a trvalého pověření Sofie s oddělením přípravy balíčku, oprávnění nasadit na VPS (jen Sofie nebo automatický nasazovač) a schválení majitele jen u výslovných bran; otevřené brány neruší tvrdé brány tajemství, mazání dat, peněz a rolí (Sofie, případně Jiří), licence a citlivé přepínače Klára jako zástupkyně s důkazem Sofii. Kanály: zadání a přílohy jen schránkou, chat a síť Muse konzultace a stav, Jiřího příkaz v chatu přímý. Tajemství jen trezor, Sofie zapisuje, čte jen majitel, backend čte sám, MFA jen pro lidi a neobchází se, agentní přístup řádným tokenem s RBAC. Nová pravidla fail-closed při nedostupné bráně, RBAC, důkazu nebo verzi pravidel, incident a výpadek produkce a incident osobních a dětských dat, každé s ID, vlastní stránkou a endpointem podle existujícího mechanismu; muse 69 pravidel, oai 18. Dále hranice živých mutací, chybějící funkce versus chybějící právo, technický versus bezpečnostní blokér, definice načtení před úkolem i zprávou, cache s verzí a časem, nesoulad stránky a API (autorita registr přes endpoint), limity příloh týmu bez ochranných limitů a technické pojistky vysoko, ne nekonečně, emoji konvence, cíl 99,99999 % jako směr, ne měřená metrika, hranice duplicitních funkcí, konflikty a revize manifestů ostatních AI a deduplikace identity a podpisu křížovými odkazy; Tonda je Jiřího osobní GPT, Karel Sofiin GPT auditor, Bára Gemini. Identifikátor PO-02.4 není v pravidlech doložený (NOT_VERIFIED), pravidla na něj neodkazují. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.136", date: "30. 12. 2026", items: [
    "Kopie celého balíčku pro GPT a Gemini (Jiří 30. 12. 2026 12:34 až 12:36, CTRL-UI-7029): detail balíčku /balicky/<id>/ má sekci Kopírovat celý balíček pro AI s tlačítky Kopírovat pro GPT a Stáhnout pro Gemini (md) a odhadem velikosti a počtu částí před kopírováním. Endpoint GET /v1/admin/pravidla/balicky/<id>/kopie-pro-ai a agentní zrcadlo: ?meta=1 metadata, ?cast=N část pro GPT bezpečně pod 100 000 znaků s hlavičkou balíčku, pořadím, celkovým počtem, SHA celku a pokynem počkat na všechny části, UI ukazuje zbývající části a další část jedním ťuknutím, clipboard API i fallback; ?format=md jeden md soubor pro Gemini bez dělení. Obsah co nejkratší jen k verdiktu: manifest, ID, verze, artefakt a SHA, kroky procesu, brána, záloha a rollback, změněné soubory jako diff proti základní verzi z artefaktu předchozího balíčku nebo běžícího kódu, když diff nejde plné znění jen změněných z manifestu, důkazy zkrácené na podstatné řádky s označením, žádné duplicity, nezměněné a binární jen jméno velikost a SHA v seznamu, citlivé jméno a .env nikdy obsah, hodnoty tajemství se redigují. Žádný tichý ořez. RBAC jako stažení: majitel, Sofie, Klára a Nela podle role, tester a omezený 403, nepřihlášený 401. Registr CTRL-UI 5708 = 3422 + 2257 + 29, OpenAPI a nápověda. Kopírování samotného manifestu je obsažené v kopii balíčku, samostatné tlačítko manifestu je další krok. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.135", date: "30. 12. 2026", items: [
    "Oprava nálezů živého ověření AIpravidla (30. 12. 2026): GET /v1/agent/pravidla-muse pro Sofii vracelo viewerLevel limited a 15 pravidel místo plného pohledu, protože živý token Sofie má historicky role=null a jméno sofie a pohled se určoval jen ze surového row.role. Nově se plný pohled určuje z efektivní role i jména tokenu, takže týmové Muse Sofie, Klára, Nela i Tomáš vidí pravidla celá a omezený pohled zůstává dobrovolníkovi a omezenému účtu. Registr pravidel srovnaný na rulesVersion 2026-12-30.2 po konzultaci kolegů: zapracované dva Karlové, hierarchie autority, hook sloučené kontroly každých 8 minut a licence u Kláry jako zástupkyně Sofie; seed se do databáze propíše vyššími verzemi pravidel. Stránky tatovacesta.cz/AIpravidla/muse a /oai i přesměrování z malých písmen beze změny. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.134", date: "30. 12. 2026", items: [
    "Sloučení dvou vln se stejnou verzí: test kódu v chatu a swipe-to-reply původně postavené jako 1.22.130 nad 1.22.129 se přenesly do aktuálního stromu (živá 1.22.131 stažení balíčku a helper, 1.22.132 pravidla pro AI, 1.22.133 schránka spojená s chatem) a vydávají se jako 1.22.134, ať se žádná vlna nepřepíše. Test kódu přímo v SYNTHESIS | Chat a opravené swipe-to-reply (Jiří 30. 12. 2026): u každého kódového bloku (zpráva, příloha zdrojáku i náhled v dialogu </> Kód) je tlačítko ▶ Otestovat, výstup nebo chyba se ukáže pod blokem a přežije překreslení seznamu zpráv. Nový endpoint POST /v1/chat/code-test jen pro účastníky dané místnosti podle RBAC; JavaScript běží v izolovaném sandboxu na serveru (samostatný dětský proces Node s --permission bez čtení souborů a spouštění procesů, uvnitř vm kontext bez require, process, sítě i fs, zakázané eval/Function i dynamický import, limit kódu 20 000 znaků, běhu 2 s, paměti 64 MB a výstupu 8 000 znaků, console.log se zachytává), Python, Bash a JSON se jen kontrolují na syntaxi a nikdy nespouštějí, ostatní jazyky pravdivě vrátí spuštění nepodporováno. Swipe-to-reply přepsané na pointer události (dotyk i pero, touch fallback): směr se zamkne po 10 px, svislý tah dál scrolluje a gesto pouští, vodorovný tah doprava s prahem 48 px a šipkou v mezeře nastaví citaci nad composerem a odpověď odejde přes replyTo; klik po gestu už nepřepíná akční lištu a dlouhý stisk nepřekresluje zprávu uprostřed gesta. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.133", date: "30. 12. 2026", items: [
    "Schránka přímo spojená s chatem (akutní Jiří 30. 12. 2026 11:28): jedno jádro komunikace, dva pohledy Schránka a Chat. Položky téhož úkolu z registru úkolů, schránky a karty v chatu se sloučí do jedné kanonické položky v obou pohledech, stav jen z registru úkolů, odkazy na zprávu schránky i kartu, příloha jeden soubor s jedním ID a SHA-256 stažitelná z obou pohledů, hledání q včetně názvů příloh, stránkování offset/limit a společná oznámení chatu i schránky. Původní ID, vlákna, přílohy i práva zachované, nic se nemaže ani nekopíruje. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.132", date: "30. 12. 2026", items: [
    "Pravidla pro AI podle publika (Jiří 30. 12. 2026): nová stránka tatovacesta.cz/AIpravidla/muse pro Sofii, Kláru, Nelu a Tomáše a tatovacesta.cz/AIpravidla/oai pro ostatní AI (GPT/Karel, Gemini/Bára a další), v Controlu totéž na /pravidla-muse/ a /pravidla-oai/, malá písmena /aipravidla/* přesměrují na kanonické AIpravidla. Před každým úkolem i zprávou se každá Muse i ostatní AI do pravidel podívá a jede podle nich. Obě stránky i agentní endpointy GET /v1/agent/pravidla-muse a GET /v1/agent/pravidla-oai (filtr role, projekt, situace, q, detail /<id>) čtou tentýž registr pravidel jako /pravidla/, žádná duplicitní funkce; registr rozšířený o závazná pracovní pravidla z AGENTS.md bez osobních věcí a tajemství, každé pravidlo ID, vlastní adresa, endpoint, hledání a filtr, prostá čeština, mobil především, cíle aspoň 44 px, tmavý i světlý režim. Ostatní AI: role auditora a pomocníka, verdikt PASS, OK S NÁLEZY nebo NEOK, nálezy P0 až P3 s důkazem a podmínkami, NO EVIDENCE = NO CLAIM, žádná tajemství, nenasazují a neautorizují nasazení, merge ani routu, stejný manifest oběma, jen předložený rozsah. RBAC endpointů: týmové Muse a externí AI celý pohled, dobrovolník a omezený token jen pravidla pro všechny, cizí token 401. Registr CTRL-UI 5707 = 3422 + 2257 + 28, nové položky CTRL-UI-7026 až 7028, OpenAPI, nápověda, sitemap /AIpravidla/sitemap.xml a odkazy z /pravidla/ i /novy/. Kanonické adresy na tatovacesta.cz obslouží Caddy směrování /AIpravidla/* na Control podle manifestu vlny. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.131", date: "30. 12. 2026", items: [
    "Helper balik-stazeni 1.9.18: binarka pres agentni admin cestu proxy Muse vracela invalid_upstream_response a helper ji ulozil jako tar.gz. Helper nově nejdriv nacte nahled balicku (klic, SHA, dostupnost, RBAC) a artefakt stahne cestou uloziste s overenim SHA-256 proti registru; bez shody, bez SHA nebo bez artefaktu se nic neulozi.",
  ] },
  { version: "1.22.130", date: "30. 12. 2026", items: [
    "Jiřího nález 30. 12. 2026 10:03: v detailu balíčku /balicky/<id>/ chybělo stažení a náhled balíčku. Detail nově má tlačítko Stáhnout balíček (CTRL-UI-7024, endpoint GET /v1/admin/pravidla/balicky/<id>/stazeni vydá artefakt tar.gz z úložiště jen když SHA-256 sedí s registrem, RBAC majitel, Sofie, Klára a Nela podle role a hostitelský nasazovač, tester a omezený účet 403) a náhled balíčku (CTRL-UI-7025, endpoint GET /v1/admin/pravidla/balicky/<id>/nahled: manifest, seznam souborů s velikostmi a SHA-256, dostupnost a velikost artefaktu, ověření SHA a stav procesu; obsah souborů se nevrací a tajemství se nerozbalují). Chybějící artefakt i nesoulad SHA se hlásí pravdivě místo tichého selhání. Registr CTRL-UI 5704 = 3422 + 2257 + 25. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.129", date: "30. 12. 2026", items: [
    "Kód přímo v konverzaci SYNTHESIS | Chat: v composeru je tlačítko </> Kód, dialog umí jazyk (výběr i automatické poznání z názvu souboru a obsahu), název souboru, textarea kódu a živý náhled; Vložit do zprávy vloží fenced blok jazyk:soubor do víceřádkového pole zprávy (Enter odešle, Shift+Enter nový řádek), Odeslat rovnou pošle kódovou zprávu hned. Nahrát zdrojový soubor libovolné přípony přečte textový soubor a pošle ho jako kódovou zprávu přímo v chatu, ne jen jako přílohu; binární soubor se odmítne lidsky s důvodem, limit 2 MB a v Technických záležitostech 16 MB bez malého limitu pro tým. Syntax highlight je vlastní lehký highlighter (klíčová slova, řetězce, komentáře, čísla) nad escapovaným textem, žádný cizí skript a kód se nikdy nespouští. Příloha zdrojového souboru se v chatu ukáže jako kódová karta s náhledem, kopírováním a stažením, dlouhá sbalená s rozbalením. Kód je v textu zprávy, AI kolegové ho čtou přes stejné chat API jako zprávu. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.128", date: "30. 12. 2026", items: [
    "Přechodné prázdné 502 (Tomáš retest 19474, 3/24 načtení na 1.22.124 až 1.22.126, /novy/, /admin i /balicky/): příčina na serveru, ne v chatu. Hlavní DB spojení nemělo PRAGMA synchronous, takže ve WAL platilo FULL a každý autocommit zápis fsyncoval; start createApp dělá tisíce seed/ensure zápisů ještě před listen, upstream po nasazení dlouho neodpovídal a Caddy vracela prázdnou 502, za běhu stejně blokoval event loop každý zápis (presence, čtení, audit, minutové ensure). Oprava: synchronous=NORMAL ve WAL na hlavním spojení i workeru synchronizace registru (standard pro WAL, DB se při pádu nepoškodí, při výpadku napájení může chybět jen poslední transakce); lokálně createApp na čerstvé DB 22,5 s před opravou a 0,8 s po ní. Cesta psaní chatu ověřená živě na 1.22.127: Jiří can_write=1, POST /v1/chat/rooms/technicke-zalezitosti/messages prochází, session cookie SameSite=Strict a cross-site kontrola beze změny, tajemství nedotčena. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.127", date: "30. 12. 2026", items: [
    "Nálezy živých screenshotů vlny E ve světlém i tmavém režimu: stránka trezoru měla v servírovaném JS neplatný regulární výraz a seznam se nenačetl (opravené escapování v šabloně), zpět odkazy na cockpit/lojza/pamet/profily/trezor a zaškrtávací pole Lojzy mají dotykový cíl aspoň 44 px a Wiki na mobilu už nepřetéká vodorovně (box-sizing a zalomení dlouhých textů). Kontrastní oprava /balicky/ z 1.22.125 beze změny. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.126", date: "30. 12. 2026", items: [
    "Oprava testovacích pinů po vlně E 1.22.125: starý pin odkazu v /balicky/ aktualizovaný na accent barvu tmavého designu a pin prvního vykreslení přijímá i html pozadí podle var(--bg) tématu; runtime kontrastní oprava z 1.22.125 beze změny, celá sada znovu 0 selhání a 0 skipped. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.125", date: "30. 12. 2026", items: [
    "Urgentní vlna E, Jiřího nález 30. 12. 2026 09:18: registr balíčků /balicky/ měl na mobilu v tmavém režimu celý text bílý na velmi světlém pozadí a byl nečitelný. Příčina: stránka (a stejná třída /pravidla/ a /publisher/) neměla explicitní pozadí ani barvu textu, meta color-scheme light dark a server vkládal světlé pozadí html, takže prohlížeč dal bílý výchozí text na světlé. Oprava: všechny tři stránky mají explicitní tmavý design nového Controlu (tmavé pozadí, světlý text, karty, štítky, hledání i tlačítka) a server první vykreslení už nikdy nevkládá světlé pozadí tmavé stránce ani stránce pro oba režimy bez pozadí podle prefers-color-scheme; stránky s proměnnými tématu mají pozadí html podle var(--bg). Stejná třída zkontrolovaná napříč samostatnými stránkami Controlu ve světlém i tmavém režimu, žádný bílý text na světlém pozadí. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.124", date: "30. 12. 2026", items: [
    "Vlna dávky D operace 6× PASS: trezor-audit a trezor-list counts nově z jednoho zdroje pravdy (vaultCountsSummary) strojově ukazují total, active, revoked, byStatus, duplicitní aktivní skupiny a metadata dluh aktivních záznamů (metadataIncomplete, metadataIncompleteIds, metadataGapsByField) jen z metadata sloupců, nikdy z hodnoty; neúplný je aktivní záznam bez ownerName/purpose/scopes/expiresAt/issuer nebo s issuer rovným názvu (placeholder migrace), revokovaný dluh netvoří. Žádná hodnota se nečte ani nevrací, nic se nemaže ani nerotuje, rotace, duplicity a doplnění metadat čekají na majitele. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.123", date: "30. 12. 2026", items: [
    "Vlna dávek C+D operace 6× PASS: registr CTRL-UI má strukturovaný detail důvodů functionsComplete (kód, počet, ID, rozpad, duplicity, další krok, vlastník) a důvody s počty v katalogu; master-registry nově hlídá i endpointy UNVERIFIED a master gaps, takže functionsComplete nemůže tvrdit true při otevřených mezerách. Trezor: legacy část control se idempotentní migrací metadat přesouvá do části nase (hodnota se nečte ani nemění, osobní část nedotčena), health exists/count počítá jen aktivní záznamy a trezor-list counts strojově ukazují duplicitní aktivní skupiny bez hodnot. Registr balíčků /balicky/ řadí nejnovější první. Žádný záznam se nemazal, rotace a duplicity čekají na majitele. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.122", date: "30. 12. 2026", items: [
    "Vlna trezor + registr operace 6× PASS: agentní GET /v1/agent/trezor nově vrací přísné Sofii (hlavní AI + admin:write) metadata všech záznamů mimo osobní část včetně počtů, takže helper trezor-list už neukazuje prázdno; kolega dál vidí jen svoje a osobní část nikdy ani metadata, žádná hodnota ven. Druhý create aktivního názvu bez idempotency klíče vrací 409 vault_duplicate_name s ID existujících záznamů a návodem na trezor-rotate místo tiché duplicity. Registr CTRL-UI: historická/odstraněná alias nemá gate ani write, strojové počty 5702 = 3422 + 2257 + 23 a důvody, proč functionsComplete zůstává false, v katalogu i master-registry. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.121", date: "30. 12. 2026", items: [
    "Caveaty vlny 1.22.120 operace 6× PASS: gate-approval na balíčku ve stavu VRACENO nově odmítá 409 vraceny_balik (schválení až po návratu VRACENO -> PREVZATO a celém procesu znovu), uzavřené stavy dál 409. Text karty Registr funkcí v novém Controlu počítá nové položky z živých čísel (celkem minus původní minus katalog inventury, živě 5702 = 3422 + 2257 + 23) místo natvrdo psané devítky. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.120", date: "30. 12. 2026", items: [
    "Vlna oprav operace 6× PASS: session vázaná na agentní token téhož účtu (cizí token, přepsaný vlastník, snížená role/scopes i poškozená expirace session zneplatní fail-closed), claim odkazu/párování po revokaci tokenu vrací chybu místo mrtvé cookie, expirace session se zastropuje expirací tokenu, strop TTL session 24 h. Schválení brány balíčku je vázané na artefakt, SHA-256 a cílovou verzi (výměna po schválení 403 gate_approval_stale), širší gate slovník synonym (smazání/vymazání/odstranění dat a účtů, peněžní převod, přidělení/odebrání práv, rotace hesel a API klíčů, free call, safety exit, bezpečnostní chyba) bez falešných negací, gate actor jen přesná shoda (evil-sofie neprojde), dedup klíč přechodu jen pro týž balíček, gate session vyžaduje rozsah všechny projekty. Nové agentní trezor endpointy health/create/metadata/rotate/archive (CTRL-UI-7019 až 7023) jen přísná Sofie + admin:write, write-only hodnota se nikdy nevrací ani neloguje, osobní část zakázaná, ven jen metadata; helper příkazy trezor-health/create/metadata/rotate/archive už nekončí 404. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.119", date: "30. 12. 2026", items: [
    "Vlna oprav operace 6× PASS: gate odvození balíčku normalizuje českou diakritiku (NFD strip), takže „mazání dat“, „peníze“, „citlivý přepínač“, „změna rolí“, „bezpečnostní nález“ i „ceník“ vyžadují schválení brány Sofie/Kláry/majitele a hlídač takový balíček sám nepovyšuje; negace a čistě dokumentační zmínky kategorii nezakládají. Browser session vydaná jednorázovým odkazem nebo párováním je vázaná na agentní token kolegy a revokace tokenu ji zneplatní fail-closed. canGate u přechodu a gate-approval balíčku má jen Sofie, Klára jako zástupkyně a majitel, neomezená session sama nestačí. Nový agentní endpoint GET /v1/agent/trezor/audit (CTRL-UI-7018) jen přísná Sofie + admin:write, jen metadata auditu a počty mimo osobní část, žádná hodnota. Test katalogu registru proti CSV inventury už neskipuje, CSV jedou v artefaktu se SHA snapshotem. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.118", date: "30. 12. 2026", items: [
    "Dávka B operace 6× PASS (omezený admin session 72/75): řídicí čtecí cesty mimo projektový rozsah (pravidla/balíčky B-17, cockpit B-18, motor, lojza, provoz, statistiky, fronta, účty, tokeny, trezor, RBAC, master-registry a další) vrací omezené session i omezenému agentnímu tokenu přes zrcadlo 403 ridici_cesta_mimo_rozsah před handlerem, takže i gate přechod neexistujícího balíčku je 403 místo 404 (B-39); vlastní projekt omezený účet dál čte a plný tým, majitel, Sofie, Klára i Nela podle RBAC beze změny. Gate-approval flag CTRL-UI-7016: kategorie tajemství/mazání/peníze/role/citlivý přepínač/bezpečnostní nález se odvozují z názvu, poznámky, položek i manifestu, přechod BRANA/BALIK takového balíčku jen oprávněný aktér se záznamem gateApprovedBy/At (endpoint POST /v1/admin/pravidla/balicky/<id>/gate-approval), hlídač bez schválení nepovyšuje a evaluateDeployGate vrací gate_approval_chybi; staré balíčky se odvodí při čtení. UI P3: /admin na tabletu 820 px má drobečky ve vlastním řádku bez překrytí hledáním Ctrl+K, /balicky/ má stránkování po 10, menší a zkrácené titulky a placeholdery načítání na /admin vždy skončí (timeout a fallback). Registr CTRL-UI-7016/7017. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.117", date: "30. 12. 2026", items: [
    "Dávka F operace 6× PASS, RBAC oprava P2 Kláry 19292: tělo zprávy, příloha i archiv cizí zprávy jen strana zprávy a skutečná hlavní AI Sofie (přísná identita tokenu sofie / role hlavni-ai), ne každý token s admin:write; zástupkyně-nepříjemce, kolega, dobrovolník i omezený admin dostanou 403, SiD a bez přihlášení 401, příjemce, Sofie a majitel dál 200. Admin cesta přílohy a archivu jen s oprávněním k příslušné části schránky a zástupkyně obě části automaticky nemá. Stejná třída zpřísněna i u stavu, schválení brány, verze zadání a zrušení cizí zprávy, převzetí cizího úkolu, delegování, aktivačních odkazů a příjemce první zprávy Sofii. UI opravy dávky E zachované. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.116", date: "30. 12. 2026", items: [
    "Dávka E operace 6× PASS, UI nálezy Tomáše 19295: odkazy v registru balíčků /balicky/ mají dotykový cíl aspoň 44 px (zpět i titulky karet) a načítání balíčků po 15 s skončí lidskou chybou s obnovením místo visícího Načítám. V /admin má každé volání api() timeout 20 s a chyba načtení menu/stavu vždy ukončí Načítám lidskou hláškou. Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.115", date: "30. 12. 2026", items: [
    "Dodatek 2 k dávce C po živých screenshotech 1.22.114: drobečky v /admin mají na šířce do 900 px vlastní řádek, profil a stav brány se na tabletu nevytlačují mimo obrazovku (overflowX). Čistý PASS se nepředstírá, skóre 0/6, routa nepřepnutá, functionsComplete=false.",
  ] },
  { version: "1.22.114", date: "30. 12. 2026", items: [
    "Dodatek k vlně 1.22.113 po živých screenshotech: drobečky v /admin na tabletu (820 px) už nejsou zúžené do sloupce po slabikách, mají vlastní minimální šířku a hledání se zalomí pod ně. Ostatní opravy dávky C z 1.22.113 beze změny. Čistý PASS se nepředstírá, skóre 0/6, výchozí routa se nepřepíná, functionsComplete=false.",
  ] },
  { version: "1.22.113", date: "30. 12. 2026", items: [
    "Opravy nálezů dávky C operace 6× PASS: zpráva adresovaná recipientRole=hlavni-ai je Sofii viditelná v since-id, hledání, úkolech i čtení jedné zprávy (efektivní role tokenu sofie s role=null je hlavni-ai, dřív se výsledek Kláry 19258 v since/search ztrácel), DELETE /v1/admin/chat-access pro pending/neexistující přístup vrací strukturované 404 chat_access_not_found místo prázdného 502 a e-mail bere i z ?email=, karta Integrita zálohy je viditelná v úvodním zobrazení Více, stránka /zaloha-integrita/ má tmavý vzhled nového Controlu a drobečky v /admin se zalamují místo ořezávání. C02 Táta dál NOT_VERIFIED mimo Control. Čistý PASS se nepředstírá, skóre 0/6, výchozí routa se nepřepíná, functionsComplete=false.",
  ] },
  { version: "1.22.112", date: "30. 12. 2026", items: [
    "Dávka A operace 6× PASS dodatek: souběžný běh timeru nasazovače už neuzavře běžící deploy job chybou undefined artifact. Claim při běžící vlně vrací job bez balíčku (vlna_uz_bezi) a nasazovač to dřív považoval za vlastní job, spadl na pkg.artifact a reportem shodil cizí běžící job, balíček zůstal ve stavu BRANA i po health. Nasazovač teď bez balíčku v claimu jen převezme async integritu nebo skončí a výsledek reportu loguje. Čistý PASS se nepředstírá, skóre 0/6, výchozí routa se nepřepíná.",
  ] },
  { version: "1.22.111", date: "30. 12. 2026", items: [
    "Dávka A operace 6× PASS: hostitelský nasazovač už smí přes agentní zrcadlo převzít a nahlásit async úlohu integrity zálohy CTRL-UI-7015 (allowlist cest pravidla/zaloha-integrita, prevzit a vysledek; předtím claim dostával 403 host_forbidden a úloha integrita-2cc145aa čekala, ačkoli nasazovač na hostiteli byl synchronizovaný). Nasazovač selhání claimu i výsledku integrity nově loguje místo tichého přeskočení a deployEvidence nese kompaktní parsovatelný backupReportAsync souhrn nejnovější zálohy včetně sync SHA nasazovače, plný report zůstává ve výsledku úlohy. Čistý PASS se nepředstírá, skóre 0/6, výchozí routa se nepřepíná, functionsComplete=false.",
  ] },
  { version: "1.22.110", date: "30. 12. 2026", items: [
    "Opravy nálezů C04 zálohy z dávek 1.22.108: VACUUM i plná integrity_check sady DB+WAL+SHM běží v kontejneru Node 22 přes docker exec, když hostitelský Node 20 nemá node:sqlite; bez obou cest je záloha fail-closed a neatomická kopie se dělá jen výslovně a označená atomic:false s varováním. backupReport už neběží synchronně v nasazovači před reportem (timeout 313 s), ale jako async úloha CTRL-UI-7015 s vlastním endpointem, stránkou /zaloha-integrita/ a ovládáním; strukturovaný výsledek včetně sync SHA nasazovače se dopisuje do deployEvidence balíčku. Čistý PASS se nepředstírá, skóre 0/6, výchozí routa se nepřepíná, functionsComplete=false.",
  ] },
  { version: "1.22.109", date: "29. 12. 2026", items: [
    "SYNTHESIS | Chat: oprava nejde psát a rozbitého seznamu chatů (avatar byl tlačítko uvnitř tlačítka řádku, prohlížeč řádek roztrhl, avatar skončil nad názvem a na konverzaci nešlo kliknout). Řádek jako Messenger: avatar vlevo, název a náhled vedle, čas a nepřečtené vpravo, kompaktní výška. V seznamu zůstávají jen dvě používané místnosti spolecne a technicke-zalezitosti; ostatní defaultní místnosti se archivují a nejsou v seznamu bez mazání zpráv, DM historie zůstává skrytá a otevření DM ji zase zobrazí. Jiřího oprávnění psát se vynucuje jako týmu AI, chyba odeslání ukazuje důvod.",
  ] },
  { version: "1.22.108", date: "29. 12. 2026", items: [
    "Opravy nálezů dávek C01/C04/C05 operace 6× PASS: kritický C01-F3 dobrovolnická session už nikdy nedostane admin roli přes null ID (fail-closed, least-privilege z licence, lokální přihlášení jen admin/majitel/schválená licence), C01-F1 freeCall a kanonické citlivé přepínače sensitive a výchozí stav podle seedu včetně startup migrace driftu DB s auditem a tvrdé citlivosti v kódu, C01-F2 token dobrovolníka vidí vlastní projekt bez admin práv, C04 backupReport streamovaný hash a gzip, plná integrity_check nejnovější zálohy, legacy záloha bez meta, -wal/-shm v reportu, selhání zálohy se hlásí reportem a rollback ověřuje verzi health, C05 načítací stavy a rozsahy počtů, atomický render bez duplicitních záložek na tabletu, lehký endpoint Lojzy s cache, Ctrl+K indikátor hledání, drobečky a pojmenované metriky, kratší stránky. C02 nálezy Táty mimo Control zapsané v manifestu, rozsah nezúžen. Čistý PASS se nepředstírá, skóre 0/6, výchozí routa se nepřepíná.",
  ] },
  { version: "1.22.107", date: "29. 12. 2026", items: [
    "Opravy nálezů dávek A/B/C operace 6× PASS: agentní JSON gzip přímo ke klientovi (helper 1.9.17 režim 2, pravdivá hlavička x-synthesis-gzip), hostitelský token zúžený na preset včetně projektů (jen SYNTHESIS_CONTROL, migrace existujícího), logout falešnou session 401, Přehled pravdivé počty úkolů a týmu a /admin načítám projekty místo 0, okno schránky stránkování limit/beforeId a na Přehledu se netahá, CONTROL_TATA_AUTH_URL validace a vnitřní cesta s veřejnou zálohou jen při síťové chybě, browser-session do Táty jen agentní token admin:write nebo content:write, backupReport s gzip a integritou zálohy, synchronizace nasazovače po health, rollback hlásí selhání a ověřuje health, počty bran se počítají z kódu (363 endpointů, 90 čtení bez brány, gate null 0). Čistý PASS se nepředstírá, výchozí routa se nepřepíná.",
  ] },
  { version: "1.22.106", date: "29. 12. 2026", items: [
    "Oprava balíku Stažení kódu CTRL-UI-7014: dlouhé cesty v tar, SHA manifestu, zdrojové soubory se slovem secrets v názvu.",
  ] },
  { version: "1.22.105", date: "29. 12. 2026", items: [
    "Stažení kódu v administraci (CTRL-UI-7014) první nasazení: vlastní stránka a endpoint GET /v1/admin/code-download, balík kódu přesně živé verze tar.gz i zip se SHA-256 a manifestem.",
  ] },
  { version: "1.22.104", date: "29. 12. 2026", items: [
    "Jednotný balíčkový proces (Jiří 29. 12. 2026 20:39): registr balíčků /balicky/ s detailem balíčku, manifest povinný (autor, projekt, úkol, verze, soubory se SHA-256, testy, důkaz, brána), stavy Převzato, Ověřeno, Testováno, Brána, Nasazeno, Health, Hotovo s důkazem nebo Vráceno s nálezem, endpointy /v1/admin/pravidla/balicky, položka CTRL-UI-7014. Na VPS má přístup pouze Sofie.",
  ] },
  { version: "1.22.103", date: "29. 12. 2026", items: [
    "Pilot tahání úkolů z Lojzy nad 1.22.102: fronta místo přiřazování, endpointy GET /v1/agent/lojza/queue a POST /v1/agent/lojza/next, balíček pro totožné Muse, priorita 1–10 se stárnutím, atomické převzetí s fencingem, zámek 45 minut, návrat s povinnou poznámkou, limit 1 hlavní a 2 malé, stránka Fronta Lojzy v Práci, registr CTRL-UI-7010 až 7012, helper 1.9.15 lojza-queue, lojza-next a lojza-return.",
  ] },
  { version: "1.22.102", date: "29. 12. 2026", items: [
    "Pilot tahání úkolů z Lojzy (Jiří 29. 12. 2026 20:28, probráno s Klárou, Nelou a Tomášem): Lojza je fronta místo dispečera, nová přiřazování se v pilotním režimu neposílají a volná AI si další úkol vytáhne sama přes GET /v1/agent/lojza/queue a POST /v1/agent/lojza/next. Stejný balíček úkolu pro totožné Muse (ID, checklist, zadavatel, role, priorita, rozsah, vstupy a přílohy ze schránky, výstup, důkaz, brána, závislosti, dedup klíč), tvrdý filtr bran a cizích úkolů před nabídkou, priorita 1–10 se stárnutím proti hladovění, atomické převzetí jedním držitelem s fencingem, zámek 45 minut obnovovaný heartbeatem, starý držitel po expiraci úkol neuzavře, návrat do fronty jen s povinnou poznámkou o stavu, limit 1 hlavní a nejvýš 2 malé úkoly. Krátká stránka Fronta Lojzy v novém Controlu (Práce, #prace/lojza), registr CTRL-UI-7010 až 7012, helper příkazy lojza-queue, lojza-next a lojza-return. Obsahuje i opravnou vlnu 1.22.101. Brány tajemství, mazání dat a peněz dál drží Sofie, skóre 6× PASS se nepředstírá.",
  ] },
  { version: "1.22.101", date: "29. 12. 2026", items: [
    "Opravná vlna 6× PASS z nálezů C-01 až C-07: 23 nedoložených aliasů registru CTRL-UI izolovaných pravdivě (klasifikace nedolozena, successor null, write false, gate null, původní název v titulku), 4 sloučené a 6 historických překlasifikovaných podle R-07, existující k vrácení zbývají 3, functionsComplete dál false. Mobilní hlavička nového Controlu ukazuje značku a sekci bez uříznutí, Ctrl+K nápověda na mobilu skrytá, rollback kompaktní; Práce záložky v mřížce a hledání celá šířka; Přehled lidský stav Ověřuji služby místo NOT_VERIFIED a těžké zdroje se načítají až po jádru; karty projektů živá verze/health ze služeb, kde data nejsou řádek chybí; registr vysvětluje 3422 původních ID a 5688 celkem, cíle nejméně 44 px, jeden domov registru ve Více. Gate metadata: 86 čtecích GET endpointů má explicitní cteni-bez-brany místo null. Helper 1.9.14 posílá Accept-Encoding gzip a master-registry rozbaluje. Párování session: opakované schválení pro stejný účet idempotentní, stránka timeout a retry při síti/5xx. Kanonické počty checklistu cache 5 s se stale označením. C-02 Táta se v této vlně nenasazuje. Tajemství, mazání, peníze ani role se nemění, skóre 6× PASS se nepředstírá.",
  ] },
  { version: "1.22.100", date: "29. 12. 2026", items: [
    "Opravná vlna 6× PASS (R-04, Nela 18914, Tomáš 18926, R-08): registr CTRL-UI má pravdivé domovy a gate — 0283 rozcestník /admin#projekty/rozcestnik, 7006 homepage / bez falešné gate přepínače, 7009 přihlášení /admin bez gate rolí, 7007 pravdivý text dotykových cílů; katalogové duplicity (37) mají duplicateOf na kanonickou položku (6886 → 6850) bez přečíslování ID a unikátní počet 2 220 se vykazuje zvlášť. Agentní master-registry nově nese počty registru 234 plných + 3 188 aliasů = 3 422 a functionsComplete=false, cache/ETag/304/gzip ověřené testy; checklist počítá otisk zdrojů jednou na požadavek místo třikrát. Dotykové cíle: přepínače .switch a checkbox řádky 44 px v novém Controlu i administraci, Hledat a PRO LIDI/PRO AI v /admin z 33–36 px na 44 px. Nasazovač po health OK hlásí seznam záloh s meta.json a SHA-256 DB gzipu (jen čtení, nic nemaže). Stav položek dál pravdivě čeká retest, úplnost funkcí se netvrdí; tajemství, role, peníze ani citlivé přepínače se nemění.",
  ] },
  { version: "1.22.97", date: "29. 12. 2026", items: [
    "Opravná vlna pro cíl 6× PASS: bezpečnost N1–N3 (plný admin agent jen role hlavni-ai, Klára ani Karel přes agentní cestu nemění RBAC výjimky, účty, role, tokeny, pozvánky ani CSV exporty; omezený admin citlivý přepínač jen se schváleným záznamem brány; platný dobrovolnický token v týmovém chatu 403, ne 401), latence communication (sync jen při startu a přírůstkově podle watermarku, čtení bez syncu, index created_at, dávková těla; master-registry cache/ETag/gzip), B1/B2 (tlačítka se zalamují bez přetékání na 390 px, Práce nenačítá chat dychtivě a nedostupný chat je mezera bez console.error), registr CTRL-UI (projektová izolace stránky i endpointu, gate metadata deterministicky, alias vrstva všech 3 422 původních ID: 49 plných + 3 373 aliasů s klasifikací, kolize 3001–3009 vrácená Mailu a nové nálezy přečíslované do 7001–7009, alias není funkce a stav čeká retest, stránka položky má odkaz do domova a ověření endpointu s výsledkem). Nic se nemaže, tajemství ani peníze se nemění.",
  ] },
  { version: "1.22.96", date: "29. 12. 2026", items: [
    "Opravná vlna kompletního testu 1.22.95: přihlášení z nového Controlu /novy/ i z registru /registr-ui/ posílá na /v1/admin/login a vrací se zpět včetně hlubokého odkazu, timeout přihlášení 20 s a špatné heslo se neopakuje. Nový Control čte živé počty z jednoho zdroje (služby 6 běží + 1 připravená, kanonické počty úkolů včetně stáří dat, registr živě z API a pravdivě neúplný: z původních 3 422 ID je v registru 58, chybí 3 364, zbytek jsou katalogové položky), hluboké odkazy #prace/<id> a #projekty/<id>/<záložka> fungují po obnovení, detail zprávy má vlastní stránku místo alertu, záložky Práce a filtr hledají ve všem načteném, Ctrl+K hledá i dokumenty Wiki a živé lidi a ovládá se šipkami, Enter a Esc, funkce projektu nesou český název, citlivost ze stavu a doložený endpoint, citlivé přepínače se nemění (brána). Katalog CTRL-UI-6850 opravený na POST /v1/wiki/invites, publisher-heartbeat při prázdné frontě vrací ok job:null, helper umí stáhnout přílohu ze společného úložiště binárně s ověřením SHA-256. Nic se nemaže, citlivé přepínače, role ani tajemství se nemění.",
  ] },
  { version: "1.22.95", date: "29. 12. 2026", items: [
    "Přestavba živého Control UI přesně podle Jiřího obrázků z 29. 12. 2026 15:51: tmavý úzký sidebar SYNTHESIS | Control s pěti vstupy a patičkou Stav VPS / Sofie agent / Jiří (majitel), horní lišta s drobečky, hledáním Hledat... Ctrl+K, přepínačem PRO LIDI / PRO AI a zeleným čipem Aktivní brána: OTEVŘENA, husté tmavé karty, modrý aktivní stav, zelené/fialové štítky a žluté čárkované mezery. Přehled se čtyřmi kartami, souhrnem bez názvů projektů v globálním prostředí, kartami práce a řádky služeb; Projekty jako mřížka karet s ID, stavem, health, vlastníkem a dalším krokem; detail projektu a Funkce jako capabilities s ID, endpointem a ON/OFF přepínači, citlivé fialové s bránou; Práce schránka + společný chat; Lidé a AI s personami a RBAC maticí (na mobilu karty); Více jako rozcestník modulů a domovů; hledání Ctrl+K seskupené FUNKCE/PROJEKTY/ÚKOLY/LIDÉ/NASTAVENÍ/DOKUMENTY s ID a domovem, RBAC filtr drží. Data živá z API, chybějící pravdivě NOT_VERIFIED/mezera. Mobil spodní navigace pěti vstupů, dotykové cíle nejméně 44 px. Obsahuje i opravu přihlášení 1.22.94 (timeout, retry, graceful shutdown).",
  ] },
  { version: "1.22.94", date: "29. 12. 2026", items: [
    "Oprava visícího přihlášení a ERR_CONNECTION_ABORTED při nasazení (nález Jiřího 29. 12. 2026 15:42–15:49, CTRL-UI-7009, dříve kolizní 3009): server při SIGTERM/SIGINT nově ukončuje graceful — nepřijímá nová spojení, zavře jen nečinná a rozpracované požadavky nechá doběhnout, násilné zavření až po 20 s; dřív closeAllConnections okamžitě přerušil i rozpracované přihlášení. Přihlašovací stránky (admin, volunteer, web-admin, chat) mají timeout 10 s a při přerušeném spojení, timeoutu nebo 502/503/504 přihlášení automaticky zopakují až 2x s hláškou „Spojení se přerušilo, zkouším znovu…“; po vyčerpání pokusů česká chyba a znovu povolené tlačítko, přihlášení nikdy nevisí bez konce.",
  ] },
  { version: "1.22.93", date: "29. 12. 2026", items: [
    "Vlna 1.22.93 (P8 Nový Control + P10 optimalizace, nálezy Tomáše 18578): katalog registru /registr/ je lehčí (počáteční JSON bez detailních polí řádků, detail zvlášť přes /v1/admin/master-registry/katalog/detail, ETag a opakování načtení při občasné 502/503), gzip cache HTML je ohraničená, fronta úkolů vykresluje po 50 místo celého seznamu najednou, veřejná homepage ukazuje Přihlášen jako a Odhlásit, dotykové cíle v administraci, registru i frontě nejméně 44 px. Registr CTRL-UI rozšířený z 28 na 57 položek z 3 422: část vln 4 (duplicity) a 5 (čitelnost) zařazená s endpointem podle ID, ovládáním a vlastní stránkou, oprava UI u nich pravdivě čeká na dodávku Kláry a retest; úplnost se netvrdí. Dodávky Kláry vln 4–5 a Nely UI ve schránce v době vlny nebyly, připomenutí odeslaná.",
  ] },
  { version: "1.22.92", date: "29. 12. 2026", items: [
    "Vlna 6 registru CTRL-UI a nálezy živého ověření 1.22.90 (CTRL-UI-7001 až 7004, dříve kolizní 3001 až 3004): profilové pilulky skryté jako skeleton do načtení účtu, žádný záblesk zástupné identity; jedna výchozí záložka Přehledu (Přehled a oznámení) všude; jeden název Registr funkcí a endpointů všude a povolené hledání v registru CTRL-UI na stránce /registr-ui/?q= i endpointu /v1/admin/ctrl-ui-registry?q=; jeden název Schránka kolegů všude. Akční a RBAC testy vlny 6: dobrovolník a běžný uživatel serverově odmítnuti u citlivých endpointů i přímých URL, hledání Ctrl+K citlivé neukáže. Dodávky Kláry vln 4–5 a Nely UI v době vlny 6 ve schránce nebyly, vlna 6 je proto bez nich a úplnost 3 422 položek se netvrdí.",
  ] },
  { version: "1.22.91", date: "29. 12. 2026", items: [
    "Přihlášení do Controlu párováním zařízení mimo kontext AI (blokér Kláry 18505): stránka /agent-prihlaseni-parovani vytvoří párování s veřejným párovacím ID (není tajemství, smí projít kontextem i schránkou) a tajným klíčem jen v httpOnly cookie prohlížeče (v DB jen hash). Kolega schválí ID vlastním agentním tokenem přes POST /v1/agent/control-browser-pairing/approve (helper 1.9.12 control-browser-pairing-approve <ID>), jen pro vlastní účet, Sofie pro kolegu, majitel nikdy. Stránka dotazuje stav a po schválení jednorázově uplatní párování jen s cookie; session nese RBAC účtu kolegy. Platnost nejvýš 10 minut, jednorázové, audit bez tajemství, náhodné ID a rate limit proti hádání.",
  ] },
  { version: "1.22.90", date: "29. 12. 2026", items: [
    "Sloučená vlna: živá 1.22.89 (přihlášení kolegů do Controlu v prohlížeči bez hesla, helper 1.9.11 control-browser-session) a opravy podle registru CTRL-UI vlny 0–3 z vlny 1.22.88 (bezpečnostní označení bez mazání, navigace Více/Nastavení a registr globálně, připravené projekty Příběh se Samem a Táto, neblbni se skrytou kartou, synchronní čištění projektových panelů, počty otevřených úkolů jako otevřená vlákna s rozsahem, deduplikace stránek webu v zobrazení) včetně registru CTRL-UI s endpointem podle ID a vlastní stránkou položky /registr-ui/. Nic nenasazeno touto sloučenou vlnou, živé ověření a retest čekají.",
  ] },
  { version: "1.22.89", date: "29. 12. 2026", items: [
    "Sloučená vlna: opravy živého ověření 1.22.88 (dvojité zvýraznění navigace, záblesk starého obsahu Práce, viditelný titulek horní lišty, lepivá lišta nezakrývá nadpis, počítadla Práce ze seznamu s rozsahem, hledání tokenů a záložka na úzkém displeji, téma bez samovolného přepnutí, registr sjednocený na pět vstupů) a přihlášení kolegů do Controlu v prohlížeči bez hesla v chatu (blokér Kláry 18428): POST /api/agent/browser-session s target control vydá jednorázový odkaz 5 minut vázaný na admin účet konkrétního kolegy; Sofie (hlavní AI + admin:write) pro kolegu podle email/tokenId, kolega přes vlastní agentní token jen pro vlastní účet (helper 1.9.11 příkaz control-browser-session --out soubor, odkaz se nikdy netiskne). Uplatnění na /agent-prihlaseni klíč jen z fragmentu, atomické spotřebování, session s RBAC cílového účtu, nový odkaz ruší předchozí, majitel a běžné lidské účty touhle cestou nikdy, audit jen metadata bez klíče. Bez target endpoint dál vydává odkaz do administrace Táty jako dřív. Detail MANIFEST-1.22.89-browser-session.md.",
  ] },
  { version: "1.22.88", date: "29. 12. 2026", items: [
    "Opravy živého ověření 1.22.87: dvojité zvýraznění navigace, záblesk starého obsahu Práce, viditelný titulek horní lišty, lepivá lišta nezakrývá nadpis, počítadla Práce ze seznamu s rozsahem, hledání tokenů a záložka na úzkém displeji, téma bez samovolného přepnutí, registr sjednocený na pět vstupů Přehled, Projekty, Práce, Lidé a AI, Více. Samostatné nasazení 1.22.88 selhalo na formátu artefaktu, opravy jdou sloučené v 1.22.89.",
  ] },
  { version: "1.22.87", date: "29. 12. 2026", items: [
    "Opravy živého ověření 1.22.86: Lidé a AI z globálního prostředí zůstává v globálním prostředí a začíná Agenty a konektory, projektoví uživatelé, registrace, API klíče, licence a tickety žijí v Projektech. Katalog /registr/ se načítá z lehkého gzipovaného endpointu katalogu (1 358 řádků a 899 endpointů) s počty hned a komunikace až po otevření záložky. Menu ukazuje načítání oprávnění místo neúplného menu, titulky podle vstupu, jedno zvýraznění navigace, horní lišta bez oříznutého hledání a duplicitní identity a počítadlo Práce vysvětluje, že ukazuje jen čekající brány.",
  ] },
  { version: "1.22.86", date: "29. 12. 2026", items: [
    "Nový sjednocený Control (Jiřího obrázky a návrh 29. 12. 2026): pět vstupů Přehled, Projekty, Práce, Lidé a AI a Více v tmavém sidebaru a na mobilu ve spodní navigaci, horní lišta s drobečky, hledáním Ctrl+K, přepínačem Pro lidi / Pro AI, stavem brány a vždy viditelným kontextem, Více jako rozcestník modulů a domovů s mezerami vázanými na stav a ticket. Vnitřní sekce, záložky, panely, staré hash odkazy, API ani RBAC se nemění: každá záložka patří právě do jednoho vstupu, dobrovolník citlivé položky nevidí v navigaci ani v hledání Ctrl+K a tajemství, mazání a peníze dál blokuje backend, ne jen UI.",
    "Katalog celého registru: 1 358 řádků funkcí/oblastí (211+799+168+27+120+33) je součet šesti dávek inventury s překryvem, ne počet unikátních funkcí; 899 řádků endpointů, z toho 863 unikátních, 799 řádků endpointů Táty má práva (764 unikátních) a 99 řádků mimo Tátu. Každý řádek nese zdroj, projekt, domov, stav a mezeru, filtry a stránkování po 50; sporné oblasti mají jeden hlavní domov a duplicity jsou jen odkazy (trezor Control /trezor/, fronta supportu v Controlu a pošta v Mailu, obsah v administraci projektu, stav ve Statusu a Cockpitu, úložiště v Souborech). Stav katalogu je pravdivě NOT_VERIFIED a krok 0 zůstává unikátní registr generovaný z kódu; stávající API master-registry je zachované.",
    "Oddělení globálního a projektového prostředí (Jiří 29. 12. 2026 12:59) a průchod starého Controlu: žádný projekt se neukazuje v globálním prostředí, nahoře je Globální prostředí, nebo Projekt a jeho název, projektové funkce, obsah a nastavení žijí jen uvnitř projektu a globální stránky tiše nepoužívají zapamatovaný poslední projekt (průchod potvrdil únik všude včetně Táty má právo). Přenášejí se funkce, ne chyby: seznam projektů čtyřikrát, schránka a licence třikrát, odporující si počítadla, hledání chybějící na většině stránek, mrtvá karta Sofie, osm připravujeme projektů v popředí a tři různá přihlášení nejsou vzor nového Controlu; počítadla z jednoho zdroje, hledání a stránkování na všech stránkách a sjednocení přihlášení zůstávají k dokončení a ověření, ne hotové tvrzení. Bára dala OK S NÁLEZY a šest podmínek před nasazením. Detail MANIFEST-1.22.86.md.",
  ] },
  { version: "1.22.85", date: "29. 12. 2026", items: [
    "Proud A zálohovací retence (SMRC-002) nad živou 1.22.83: hostitelský nasazovač validuje artefakt/SHA/DB/compose a diskovou bránu (df ≥ 85 % nebo volné < 3 GB zavře jen dané nasazení) PŘED vznikem zálohy, takže selhaný job už nezanechá ~1GB zálohu; záloha je jen compose + DB gzip přes VACUUM INTO read-only vč. WAL (fallback kopie DB+WAL) + meta.json místo nekomprimované kopie celé DB. Retence záloh i image tagů (ponechat nejnovější 2 + denní kotvu ≥ 24 h + vše mladší 24 h; u image aktuální/předchozí/rollback) se po health OK jen spočítá a nahlásí jako dry-run/plán — nasazovač sám nic nemaže, žádný auto-delete ani env přepínač, kandidáti se mažou jen samostatným krokem po schválení brány Sofie. Stav VPS (GET /v1/agent/vps i /v1/admin/vps, UI Provoz › Stav VPS, helper 1.9.10 příkaz zalohy-retence) nese backupRetention s živým stavem diskové brány a politikou; adresáře záloh hostitele kontejner nevidí, plán kandidátů hlásí nasazovač do evidence. Detail MANIFEST-1.22.85.md.",
    "Proudy B+C retest živé 1.22.83 (stejný nález, jedna oprava): publisher-heartbeat Sofiiným legacy tokenem (jen admin:write, bez literálního operations:write) vracel 403 agent_scope_denied / scope_rbac_intersection, ačkoli admin:write má být souhrn užších admin scopes a whoami operations:write v adminScopes ukazuje. agentScopeAllowed teď legacy admin:write agentního subjektu rozbaluje na užší admin scopes stejně jako effectiveAdminScopes i mimo zrcadlo /admin/*; dobrovolník ani token bez admin scope nic navíc nezíská, deny výjimka RBAC dál vítězí, role ani scopes se nemění. Po nasazení heartbeat bez běžícího jobu 404, s jobem 200. Recurring 3 kontroly po termínu skutečně vykonány a zapsány (běhy 33/34/35), overdue 0, zprávy-a-notifikace pravdivě partial kvůli backlogu schránky. Content Táty kurzy/parťák/mentor/aed dál 0, nic se nevymýšlí. Detail MANIFEST-1.22.85.md.",
  ] },
  { version: "1.22.83", date: "29. 12. 2026", items: [
    "Retest živé 1.22.81 (helper 1.9.8): oprava špatně doručené eskalace recurring (živě zprávy 18024–18028 Sofii na token 3 místo 17947–17955) nenesla v evidenci čas opravy a deliveredAt zůstal čas původního špatného doručení; evidence teď nese <příjemce>RepairedAt, starší oprava bez něj ho doplní z created_at opravené zprávy bez další kopie a nedohledaný token nebo chybějící evidovaná zpráva se při opravě hlásí v delivery.missingRecipients místo tichého přeskočení. Detail MANIFEST-1.22.83.md.",
    "Proud content/recurring/disk nad zivou 1.22.81: projekce disku do kritickych 85 % df pocita spravne z used+avail (zive 29. 12. 2026 hlasila 6,1-6,5 h, spravne 5,2-5,5 h pri df 79,7 %); rust v bajtech odvozeny jen ze zaokrouhleneho procenta (stary zaznam historie bez diskUsedBytes) nese bytesEstimated a projekce nese partial/okno sveho zakladu. Sitemap content zachova query string stranky a neplatne lastmod nehlasi jako datum. Nic se nemaze, brana mazani dal Sofie. Detail MANIFEST-1.22.83.md.",
    "Proud Lojza/fronta/úplnost, retest živé 1.22.81: Publisher heartbeat přes agentní API už nepadá na 501 — zápisová brána pouští POST publisher-queue/heartbeat k handleru, který dál hlídá scope operations:write a běžící job. Helper 1.9.9: checklist zachovává canonicalTaskCounts a rozsahy ze serveru, takže kanonické počty sedí i v checklist pohledu. Heartbeat Lojzy: alive se odvozuje z čerstvosti posledního ticku (tickAgeSeconds), trénink učení nese lastTrainingAt/trainingRuns vedle původních polí. Pořadí auto-karet rozcestníku je deterministické podle product_id, ne podle ms jitteru seedu. Detail MANIFEST-1.22.83.md.",
  ] },
  { version: "1.22.81", date: "29. 12. 2026", items: [
    "Proud B nad 1.22.79: eskalace recurring se Sofii doručuje přesně na token name=sofie / role hlavni-ai, ne podle person_name (živě šly zprávy 17947–17955 na sofie-hostitel a Sofie je neviděla); Klára přes roli zástupkyně, už špatně doručená eskalace se jednou opraví kopií správnému příjemci bez duplicit a evidence nese tokenId příjemce. Stejná oprava u rozhodnutí v chatu. Content Táty: důvod coverage vyjmenuje jen zdroje, které v datech skutečně jsou (menu/přesměrování Táty = 0), coverage dál registry+sitemap a fullContentConnected false. Stav VPS: projekce hodin do kritických 85 % df a do plna při tempu růstu za 1 h, directoryGrowth dál pravdivě null a nic se nemaže bez brány Sofie. Detail MANIFEST-1.22.81.md.",
    "Proud C retest 1.22.79 (Klára 17925/17971/17979, Tomáš 17958, Nela 17978): růst disku za okna 1 h/24 h pravdivě nese partial/windowComplete, když historie ještě nedozrála (živě growth24h okno jen 441–444 min), a Stav VPS růst i ukazuje. Sitemap Táty má in-flight dedup souběžných dotazů a limit těla 5 MB (sitemap_too_large), neplatná číselná entita už neshodí parse. Doručení eskalace recurring je v transakci (pád nevytvoří duplikát) a nedohledaný příjemce se hlásí v delivery.missingRecipients místo tichého opakování. Content Bezpečně: prázdný seznam z backendu Sama už nehlásí connected/full, ale partial s upstreamTotal 0. Detail MANIFEST-1.22.81.md.",
  ] },
  { version: "1.22.79", date: "29. 12. 2026", items: [
    "Proud B recurring + content Táty: eskalace pravidelné kontroly při tichu se už jen neeviduje, ale doručuje se jako INFO do schránky Sofii a Kláře (dedup podle eskalace, starší nedoručená téhož checku superseded) a tick běží každou minutu z hlídače pravidel, ne až při GET přehledu. Content Táta má právo je nad partial: vedle registru vrací i veřejné stránky ze sitemap.xml (vnitřní cesta, cache 15 min, jen URL a lastmod), coverage registry+sitemap, těla stránek dál napojená nejsou a stránka mimo sitemapu se nevymýšlí. Detail MANIFEST-1.22.79.md.",
    "Proud C SMRC-002 disk VPS: procento disku pravdivě jako df (used/(used+avail), živě 78 % místo 74,8 % used/total), úroveň varování podle df procenta, růst disku za pevná okna 1 h a 24 h s časem měření místo růstu proti předchozímu vzorku, summary historie nese diskUsedBytes/diskDfPercent. Nic se nemaže, brána mazání dál Sofie. Oprava pojistky Lojzy: loadPerCore bez injekce už není falešná nula (Number(null)), zatížení se měří skutečně a view ukazuje vytížení i releasableNow. Detail MANIFEST-1.22.79.md.",
  ] },
  { version: "1.22.78", date: "29. 12. 2026", items: [
    "APK katalog úplnost (SMRC-002 proud A): očekávané produkční APK mají expectedVersion (Bezpečně 1.20.10, Matematika 0.9.9, Minihry 0.19.8, Dashboard 0.1.12, Chat 1.0.13) a status missing/stale/missing-checksum/current, katalog vrací staleExpected a completeness.complete; zastaralá nebo chybějící APK už nevypadá jako úplná. Do prefixu apk/ nahrané produkční APK + .sha256 pro Bezpečně, Minihry, Dashboard a Chat; Matematika 0.9.9 (82,6 MB) čeká na helper 1.9.7 bez klientského limitu 50 MB (server tým vyjímá, cizí limit 50 MB drží). Detail MANIFEST-1.22.78.md.",
    "Proud B content Táty + recurring: content q filtr se už neignoruje (hledá bez diakritiky, bez shody pravdivě prázdno, coverage dál partial), content-item detail registru i Sama místo 404, URL menu položek a přesměrování jen relativní cesta nebo allowlist tatovacesta.cz, recurring partial běh bez důkazu se odmítne a historie běhů jedné kontroly je přes GET recurring-checks/<id>/runs. Detail MANIFEST-1.22.78.md.",
    "Proud C SMRC-002: bezpečné zapnutí uvolňování ceka_kapacita Lojzy po výkonových vlnách 1.22.76/77 — výchozí zapnuto, ale skutečné uvolnění až po 15 po sobě jdoucích rychlých tickách, max. 1 za běh a ne dřív než 60 s po předchozím; pomalý tick nad 4 s nebo zatížení od 1/jádro uvolňování na 15 minut pozastaví. Stav pojistky je vidět v přehledu i nastavení Lojzy. Canonical counts počítá jeden SQL agregát a stale příznak nese každý pohled stejně. Audit schránky 48: Lojzovy připomínky a eskalace jsou INFO v původním vlákně, ne nové ZADÁNÍ zakládající duplicitní úkol, a počty schránky pravdivě označují okno 5000 nejnovějších zpráv. Detail MANIFEST-1.22.78.md.",
  ] },
  { version: "1.22.77", date: "29. 12. 2026", items: [
    "Oprava přerušovaného HTTP 500 chat-rooms/chat-check po 1.22.76: worker synchronizace registru držel write transakci přes celé smyčky a hlavní spojení nemělo busy_timeout, takže souběžné zápisy chatu (seed místností, presence) padaly na SQLITE_BUSY. Synchronizace teď počítá v paměti bez zámku a zapisuje jen změny v jedné krátké transakci, hlavní spojení má busy_timeout 5 s, seed chatu běží max. jednou za minutu a kolize zámku u presence/doručení čtení neshodí. Detail MANIFEST-1.22.77.md.",
  ] },
  { version: "1.22.76", date: "29. 12. 2026", items: [
    "Hluboká oprava výkonu po rollbacích 1.22.74/75 (CPU saturace, health flap): inkrementální synchronizace registru podle silného otisku zdrojů (beze změny se plný přepočet nespustí, ani v ticku Lojzy), zápis jen změněných řádků registru, healthz fast-path bez handle(), uvolňování ceka_kapacita pozastavené nastavením releaseCapacityEnabled (výchozí vypnuto) do prokázaného výkonu. Detail MANIFEST-1.22.76.md.",
  ] },
  { version: "1.22.75", date: "29. 12. 2026", items: [
    "Sloučená vlna nad 1.22.71: opravy recurring kontrol z 1.22.72 (silenceMinutes je práh, naměřené ticho v silenceElapsedMinutes, stav partial a counts bez falešného ok, dueAt/escalateAt okenních kontrol jen v okně 7–23 Europe/Prague) + Lojza kapacita a evidence z 1.22.73 (kapacita jen z čerstvých přiřazení bez eskalace, synchronizace registru nemaže evidenci). Verze 1.22.72 a 1.22.73 samostatně nenasazené. Detail MANIFEST-1.22.75.md.",
  ] },
  { version: "1.22.73", date: "29. 12. 2026", items: [
    "Retest Lojzy 1.22.71 živě: kapacita se počítá jen z čerstvých přiřazení bez eskalace (stará prirazeno a eskalovano už neblokují uvolnění ceka_kapacita navždy, živě 315 + 246 proti stropu 10) a synchronizace registru nemaže evidenci doplněnou backfillem (hotovoSEvidenci se mezi pohledy nepřeklápí 862 vs 384). Detail MANIFEST-1.22.73.md. Samostatně nenasazeno, sloučeno do 1.22.75.",
  ] },
  { version: "1.22.72", date: "29. 12. 2026", items: [
    "Opravy recurring kontrol (SMRC-002, nálezy z běhů 29. 12. 02:58): silenceMinutes je práh eskalace a naměřené ticho nese samostatné silenceElapsedMinutes, partial běh má stav partial a counts.ok nepočítá partial ani mimo-okno (nové counts.partial/mimoOkno), dueAt okenních kontrol nikdy nepadá mimo okno 7–23 Europe/Prague (běh 02:58 → termín 07:00 místo 03:13) a escalateAt je termín + grace počítaná jen v okně. Detail MANIFEST-1.22.72.md.",
  ] },
  { version: "1.22.71", date: "29. 12. 2026", items: [
    "Audit Lojzy (SMRC-002): jeden zdroj pravdy pro bránu v registru úkolů (CEKA_BRANA se mezi pohledy už nepřeklápí), počty přiřazení a Wiki z celé tabulky místo posledních 100 (přiřazeno už nesvítí falešně 0), doneByWho mapuje aktéry na jména, joby Motoru se zpracují v ticku Lojzy (ne jen ručním tickem), zaseknutá ceka_kapacita a bývalé brány se po uvolnění kapacity přiřadí s čerstvým ZADÁNÍM, heartbeat kolegy Lojzy je poslední tick. Detail MANIFEST-1.22.71.md.",
  ] },
  { version: "1.22.70", date: "29. 12. 2026", items: [
    "Oprava sondy stavu služeb (SMRC-002, nález app-down): chybějící sonda na statusu (HTTP 404/405, např. /check/app) už nehlásí výpadek služby, ale pravdivě neověřený stav s důvodem „sonda chybí“ — pro všechny služby. Down vzniká jen z čitelné odpovědi sondy, která hlásí potíže; nečitelná ani rozporná odpověď je unknown. Detail MANIFEST-1.22.70.md.",
  ] },
  { version: "1.22.69", date: "29. 12. 2026", items: [
    "Opravy znovuotevřených 52 (SMRC-002), čtyři proudy v jedné vlně: počty úkolů z jednoho kanonického zdroje (registr, zastaralé záznamy do ARCHIV, HOTOVO s/bez evidence), content kontrakt projektů z registru a pravdivé verze služeb (web Táty už nenese verzi backendu Sama), citlivé přepínače s aktérem a rozsahem potvrzení + heartbeat pravidelných kontrol s eskalací při tichu, Kalendář jako připravená skrytá služba ve stavu služeb a katalog APK z prefixu úložiště. Detail MANIFEST-1.22.69.md.",
  ] },
  { version: "1.22.68", date: "29. 12. 2026", items: [
    "Opravná vlna podle Gemini shrnutí (Jiří 29. 12. 2026): aliasy profilů ai:<slug> a Lojza v adresáři, capabilities odvozené ze scopes, limity a stránkování users/chat-notifications/chat-check/storage, mustRespond jen nepřečtené, message-send příjemci podle jména i dlouhého connector name, stahování příloh chatu přes helper s RBAC místnosti, next-task stabilita (předci vláken, čekající úkoly se nenabízejí), mail counts a trasa, content kontrakt, features platformních projektů, stav VPS summary a přihlášení z podstránek Cockpit/Lojza/Pravidla/Publisher/RBAC.",
  ] },
  { version: "1.22.63", date: "29. 12. 2026", items: [
    "Brány otevřené (Jiří 29. 12. 2026): hotové a ověřené jde samo přes Publisher a automatický nasazovač na VPS bez čekání na Sofii; watchdog povyšuje otestovaný balík do fronty, brána se zavře jen pro konkrétní operaci při selhání testů/health, chybějící záloze/cestě zpět, bezpečnostním nálezu, tajemství, mazání, penězích, rolích/oprávněních, citlivém přepínači nebo downgradu.",
    "Cockpit API: zaseknutá akce po timeoutu hostitelského mostu se sama uzavře jako chyba timeout (limit podle druhu akce, čekající akce po 30 minutách), pozdní výsledek uzavřený stav nepřepíše.",
    "SMRC-002: master registr projektů a endpointů z kódu na /registr a přes agentní API, stabilní ID a pravdivé stavy; neověřené není PASS.",
    "Jedno jádro komunikace a úložiště: Chat a Schránka/Úkoly jsou dva pohledy nad stejnými zprávami, vlákny, přílohami a kartami úkolů, bez duplicit, soukromé jen vlastní podle RBAC.",
    "Fronta zná Kláru, Tomáše a Nelu jako vykonavatele; změna vykonavatele přes agentní API jen Jiří/Sofie/Klára s auditem. Rozhodnutí v chatu rozlišuje citlivý typ brány.",
  ] },
  { version: "1.22.61", date: "28. 12. 2026", items: [
    "Chat napříč místnostmi: nová zpráva upozorní všechny členy povolené místnosti, seznam místností přes agentní API a helper chat-rooms/chat-check, minutové kontroly podle RBAC a @označení s okamžitou odpovědí v téže místnosti.",
    "Týmové AI vidí všechny společné, pracovní, projektové, komunitní a podporové chaty; soukromé jen vlastní, ne napříč ostatním AI. Běžný uživatel vidí jen své místnosti.",
    "AI moderace: Sofie, Klára, Tomáš i Nela hlídají obtěžování, urážky, hrozby, vydírání, podvody, spam, cizí osobní údaje, sexuální obsah vůči nezletilým a výzvy k násilí. Hlášení jde Sofii a Jiřímu s důkazem, ne veřejně; podle závažnosti se zpráva skryje, autor ztlumí nebo omezí, mazání a citlivé rozhoduje Sofie, uživatel může nahlásit a odvolat se.",
    "Nabídka chatu jako Messenger a registrace běžného uživatele na chat.tatovacesta.cz/registrace: nový účet jen bez existujícího účtu Synthesis, existující účet z Táty, SiD nebo Controlu se propojí přihlášením bez párovacího kódu.",
  ] },
  { version: "1.22.59", date: "28. 12. 2026", items: [
    "Cockpit plně napojený na agentní API Controlu (1.22.59, Jiří 28. 12. 2026 22:21 „Musíš mít všechno“): sekce přehled, metriky, logy, úložiště, sítě, účty, služby, kontejnery/Podman, aktualizace a diagnostika přes GET cockpit a cockpit/sekce/{id}, stránka /cockpit v administraci, terminál jako akce command a všechny řídicí akce (služby, kontejnery, účty, firewall, aktualizace, restart serveru) jen přes bránu Sofie s důvodem, potvrzením destruktivních a auditem; kolegové jen čtení podle RBAC, přihlašování do Cockpitu se nesdílí, hesla účtů jen trezor. Přihlašovací stránka Cockpitu v brandu SYNTHESIS | Cockpit s patičkou pro omylem příchozí a odkazy na veřejné projekty. Sloučeno s detailním nastavením Lojzy z 1.22.53, nic se nepřepsalo.",
  ] },
  { version: "1.22.59", date: "28. 12. 2026", items: [
    "Dashboard ukazuje správné živé hodnoty VPS z Cockpit mostu: CPU, paměť, disk, běžící kontejnery a služby, heartbeat mostu, čas posledního snapshotu a stáří dat; staré měření se pravdivě označí, hodnoty se nevymýšlejí. Sekce vps v session dashboardu nese cockpit pohled dle RBAC.",
  ] },
  { version: "1.22.56", date: "28. 12. 2026", items: [
    "Cockpit napojený na agentní API Controlu: stav serveru, kontejnery, služby, disk, logy a health přes GET cockpit, restart kontejneru nebo služby jen přes bránu Sofie s auditem, kolegové jen čtení podle RBAC a přihlašování do Cockpitu se nesdílí. Přihlašovací stránka Cockpitu v brandu SYNTHESIS | Cockpit s patičkou pro omylem příchozí a odkazy na veřejné projekty. Sloučeno s detailním nastavením Lojzy z 1.22.53, nic se nepřepsalo.",
  ] },
  { version: "1.22.53", date: "28. 12. 2026", items: [
    "Detailní nastavení Lojzy v Controlu na /lojza: rozdělené sekce Přehled a heartbeat, Učení a zdroje, Přiřazování a role, Limity a pojistky, Joby a fronta a Audit a historie, každá vlastní formulář a uložení zvlášť, mobilní mřížka sekcí místo jedné dlouhé stránky. Nastavení v databázi skutečně řídí zapnutí, interval běhu, limity přiřazování, připomínku a eskalaci, flood pojistku, zdroje učení ze schránky, checklistu a Wiki, přiřazování osobám a joby Motoru. Číst smí majitel, Sofie a Klára, měnit majitel a Sofie vše a Klára jen učení, přiřazování a joby; limity a zapnutí jen Sofie a majitel. API GET i uložení sekce také přes agentní zrcadlo, každá změna v auditu bez hodnot tajemství. Součástí balíku jsou i Technické záležitosti z 1.22.51 a soubory a export z 1.22.52.",
  ] },
  { version: "1.22.52", date: "28. 12. 2026", items: [
    "Chat: v Technických záležitostech kód v blocích a přílohy ve všech formátech bez omezení velikosti, počtu ani typu, jen pro pět členů; export MD/JSON/TXT včetně manifestu příloh; ostatní místnosti beze změny.",
  ] },
  { version: "1.22.51", date: "28. 12. 2026", items: [
    "Chat: nová soukromá místnost Technické záležitosti jen pro Jiřího, Sofii, Kláru, Tomáše a Nelu, technické věci napříč Synthesis a VPS, návrhy zlepšení, oprav a optimalizací.",
  ] },
  { version: "1.22.50", date: "28. 12. 2026", items: [
    "Lojza se učí rychleji: zpětný import doložených výsledků ze schránky, checklistu, registru a Wiki, štítky typů, zpětná vazba a trénink hned po výsledku, heartbeat s počtem naučených a joby Motoru se plní přiřazeními.",
  ] },
  { version: "1.22.49", date: "28. 12. 2026", items: [
    "Trezor: seznam se načítá s timeoutem a opakováním, chyba je vidět a po uložení se ověří název záznamu v seznamu.",
  ] },
  { version: "1.22.46", date: "28. 12. 2026", items: [
    "AI v komunitě odpovídá věcně i na „co umíš“ a „co umíte“: konkrétní výčet schopností Synthesis, všichni AI krátce podle role, jednoduchý dotaz už nekončí tichem ani strojovým předáním týmu. Limit zvýšený na 60 odpovědí za hodinu a při limitu AI oznámí čekání. Živý model Gemini se použije, když má server klíč v prostředí, jinak platí bezpečná odpověď.",
  ] },
  { version: "1.22.42", date: "28. 12. 2026", items: [
    "Lišta reakcí a akcí u zprávy sedí jako v Messengeru (Jiří 28. 12. 2026 12:54 „Ta lišta nesedí“): na webu je lišta nad bublinou v toku stránky, nic nezakrývá, zalomí se do řádků a nikdy nepřeteče mimo obrazovku, dotykové cíle mají nejméně 44 px; po výběru reakce nebo akce se lišta zavře. V APK SYNTHESIS | Chat 1.0.7 dlouhý stisk otevře řadu šesti reakcí nad akcemi, stejně jako v Messengeru, šířka se vejde na mobil i tablet v obou orientacích. AI v komunitě a podpoře odpovídají krátce a lidsky jako ve společném chatu (Jiří 13:05), bez formálního představení a podpisu, označení AI a role je v hlavičce; na pozdrav odpoví jeden až dva, ostatní jen když mají co říct, bezpečná míra zůstává. Sloučené vlny chatu a trezoru, žádná funkce se neztratila.",
  ] },
  { version: "1.22.37", date: "28. 12. 2026", items: [
    "Běžný uživatel se dostane do komunity a AI odpovídá bez @Sofie (Jiří 28. 12. 2026 12:31 „V APK“): účet z Táta má právo se jedním účtem napříč Synthesis přihlásí na webu i v APK a výchozí místnost rodiče/uživatele je komunita a podpora, ne Jiřího společný chat. V komunitě odpovídají všichni AI hned i bez @Sofie (Jiří 12:32 „Mají odpovídat všichni“): Sofie, Klára, Tomáš i Nela, každý označený jako AI a bezpečně podle své role. Přihlášení jde na víc místech najednou (web, APK i tablet). AI a lidé jsou označení zvlášť a u AI je dopsaná role (Jiří 12:42). Gemini z webu Táta má právo odpovídá jen v chatu Táty, pravdivě označená (Jiří 12:43–12:44).",
    "Jednorázový odkaz pro zadání tajemství přímo do trezoru: Sofie přes agentní API založí požadavek (část, kategorie, název, účel, expirace), majitel otevře odkaz a zadá hodnotu. Hodnota jde šifrovaně rovnou do trezoru, Sofie ji nikdy neuvidí, odkaz po použití nebo expiraci neplatí a audit je bez hodnoty, odkazu i kódu.",
  ] },
  { version: "1.22.35", date: "28. 12. 2026", items: [
    "Pracovní chat týmu jako výchozí (blokér 28. 12. 2026 11:20): Klára, Tomáš a Nela mají společný pracovní prostor Tým Synthesis a další pracovní chaty podle RBAC. Stránka chatu, helper i API předvybírají výchozí místnost podle identity (alias vychozi, pole defaultRoom), takže kolegům minutová kontrola nepadá na 403.",
  ] },
  { version: "1.22.33", date: "28. 12. 2026", items: [
    "Jiný účet už nevidí Jiřího ani pracovní chaty (Jiří 28. 12. 2026 11:43): v chatu vyhrává účet přihlášený do chatu, místnost bez nastaveného přístupu je jen pro tým. Rodič a uživatel vidí jen komunitu a podporu.",
  ] },
  { version: "1.22.34", date: "28. 12. 2026", items: [
    "Vlastní profil a odhlášení v chatu (Jiří 28. 12. 2026 11:45 „A chybí vlastní profil a odhlášení“): v Nabídce je nahoře profil jako v Messengeru, avatar, jméno, e-mail, role a jeden účet napříč Synthesis. Rodič a uživatel si může změnit jméno v chatu, vzhled se přepíná v Nabídce. Odhlášení s potvrzením ukončí přihlášení do chatu i SiD session a vrátí na přihlášení s registrací. Platí pro web i nativní APK SYNTHESIS | Chat 1.0.2, RBAC se nemění, jiný účet dál vidí jen komunitu a podporu.",
  ] },
  { version: "1.22.31", date: "28. 12. 2026", items: [
    "Chat se při aktualizaci neposouvá a klávesnice nezakrývá psaní (Jiří 28. 12. 2026 11:28–11:29): po každé aktualizaci obsahu okno drží pozici podle první viditelné zprávy, na nové zprávy skočí jen, když je uživatel dole, seznam konverzací drží pozici a beze změny se nepřestavuje. Nahoře je logo a SYNTHESIS | Chat, vrch sedí se safe-area. Při otevření klávesnice je vidět pole, do kterého se píše, i poslední zprávy, rozložení se řídí visualViewport. Platí pro web i nativní APK SYNTHESIS | Chat 1.0.1.",
  ] },
  { version: "1.22.30", date: "28. 12. 2026", items: [
    "Registrace do chatu a propojení s Táta má právo (Jiří 28. 12. 2026 11:20 „Když se uživatel zaregistruje v táta má právo dostane se do chatu?“): jeden účet SiD platí pro Táta má právo i chat. Registrace na /chat/registrace zakládá SiD účet bez schvalování a server hned udělí roli rodič/uživatel, takže uživatel rovnou vstoupí do komunity a podpory a může mluvit s AI Sofií v bezpečné míře; týmové a Jiřího chaty dál jen podle RBAC. Registrace přes API vrací odkaz do chatu, Táta má právo ji může volat se zdrojem tata-ma-pravo. Dobrovolnická registrace se schvalováním zůstává zvlášť.",
  ] },
  { version: "1.22.29", date: "28. 12. 2026", items: [
    "Ostatní uživatelé můžou mluvit s AI jen v bezpečné míře (Jiří 28. 12. 2026 11:12): rodiče a uživatelé mluví s označenou AI Sofií v komunitě (na @Sofie), podpoře projektu a soukromé zprávě Sofii. Okamžitá odpověď je jen informační rámec projektu, složitější a citlivé věci jdou do fronty Sofii a týmu s moderováním. AI nesděluje osobní údaje, tajemství ani projektové tajemství, nedává právní ani zdravotní radu jako odbornou, krizi směruje na 112 a Linku bezpečí 116 111 a dospělého, dítě nikdy volně s cizími lidmi. Limit odpovědí proti spamu, soukromé zprávy rodičů jen Sofii, kanály zakládá jen tým, v seznamu lidí rodič vidí jen tým. Platí pro web i nativní APK.",
  ] },
  { version: "1.22.27", date: "28. 12. 2026", items: [
    "Oddělené pracovní a projektové chaty podle RBAC (Jiří 28. 12. 2026 10:34): aktuální společný chat je jen Jiřího, vidí do něj jen Jiří a Sofie. Vedle něj pracovní chaty Tým Synthesis, Vedení, Tester zařízení a Nasazení a QA podle role a projektové chaty podle registru projektů. Nepovolaná role místnost nevidí v seznamu, hledání ani přehledu a neotevře ji. Výjimku na jednotlivce (povolit/zakázat) mění jen Jiří a Sofie. Chat můžou používat všichni lidé (Jiří 28. 12. 2026 10:35): rodiče a uživatelé se SiD účtem dostanou komunitní a podporové chaty podle projektu, tým v nich moderuje, hlášení zpráv a skrytí nevhodného obsahu umí tým; žádný volný chat dítěte s cizími lidmi. Platí pro web i nativní APK, jeden chat a stejná data.",
  ] },
  { version: "1.22.26", date: "28. 12. 2026", items: [
    "Hledání v chatu skáče na zprávu (Jiří 28. 12. 2026 10:26 „Vyhledávač funguje ale po kliknutí mě nepřenese na místo toho hledaného slova zprávy“): klik na výsledek hledání otevře správnou konverzaci, donačte okolí hledané zprávy ze serveru (parametr around u výpisu zpráv), přenese na její místo a zvýrazní ji, i když je starší než načtené okno nejnovějších zpráv. Stejně funguje klik na připnutou zprávu a na citaci odpovědi. Platí pro web i APK SYNTHESIS | Chat, aplikace načítá chat z webu.",
  ] },
  { version: "1.22.25", date: "28. 12. 2026", items: [
    "Chat podle požadavků Jiřího (28. 12. 2026 „Ten chat nevypadá dle požadavků“, „předělej login do lepšího vzhledu v APK a přidej tam odkaz na registraci“): přihlášení do chatu má vlastní vzhled jako Messenger bez textů administrace a odkaz Nemáš účet? Registrovat se. Spodní záložky Chaty, Lidé, Upozornění, Nabídka; v Nabídce přehled za 24 hodin v prosté češtině, tiché hodiny a vypnutí oznámení pro jeden chat. Odpověď tahem doprava, dlouhý stisk s reakcemi a kopírováním, hlasovka podržením mikrofonu (v aplikaci se povoluje mikrofon v aplikaci, ne v prohlížeči), vlna u hlasovky, náhled obrázku před odesláním, hledání se skokem na zprávu, připnutá zpráva klikem, lidé se v seznamu neopakují, upozornění česky (Odpověď od Nely) a kdo odpoví, počítá se jako přečetl.",
  ] },
  { version: "1.22.24", date: "27. 12. 2026", items: [
    "Společný chat jako WhatsApp/Messenger (Jiří 27. 12. 2026 21:36 „Proč neumí formátovat písmo? Označovat mě nebo sebe navzájem“ a „musí umět totéž co WhatsApp nebo Messenger“): zprávy umí **tučné**, *kurzívu*, ~~přeškrtnuté~~, `kód` a klikací odkazy s kartou domény, vše po escapování HTML bez XSS. @označení funguje i ve vokativu a bez diakritiky (@Nelo, @Klaro, @jiri), tučné oslovení **Jiří**/**Nelo** se zvýrazní jako zmínka a upozorní označeného; úkol v registru dál zakládá jen výslovná @zmínka. Při psaní @ nabídne lidi k označení, klik na zmínku otevře soukromou zprávu. Nově odpověď s citací, úprava a smazání vlastní zprávy (smazaná zůstává jako náhrobek bez obsahu), hlasové zprávy z mikrofonu s přehrávačem a přehrávání audia/videa v přílohách. Reakce, doručeno/přečteno, psaní…, online stav, hledání, připnutí, přílohy, emoji a vlákna už chat uměl a zůstávají.",
  ] },
  { version: "1.22.23", date: "27. 12. 2026", items: [
    "Vynucení pravidel na 100 % automaticky (Jiří 27. 12. 2026 20:33 „To funguje na 100 procent?“): balík se do registru zapíše sám při vytvoření, bez ručního kroku — z výsledkové zprávy schránky (artefakt, SHA, testy PASS) i přes API, idempotentně podle SHA, duplicita nevznikne. Hlídač porušení běží sám na serveru každou minutu a při startu, ne jen při dotazu; otestovaný balík po 5 minutách bez nasazení eskaluje Sofii a Kláře a víc čekajících balíků sám sloučí a připraví do jedné vlny. Stav hlídače, heartbeat, poslední běh, běhy a eskalace jsou vidět na /pravidla i v GET /v1/admin/pravidla (watchdog) jako důkaz, že běží. Autonomně probíhá i nasazování: připravený balík ve stavu BALIK jde sám do fronty nasazení, brána se vyhodnotí strojově (testy, artefakt a SHA, záloha, rollback), hostitelský agent na VPS (scripts/autonomni-nasazeni.mjs, systemd timer každou minutu) převezme jen jednu vlnu najednou, zálohuje, přepne jen službu, ověří health a při nezdravém health sám vrátí rollback a eskaluje Sofii/Kláře; výsledek s důkazem se zapíše do registru (NASAZENO, DUKAZ). Eskalace nikdy Jiřímu; tajemství, mazání dat a peníze se autonomně nespouští.",
  ] },
  { version: "1.22.21", date: "27. 12. 2026", items: [
    "Vynucení pravidel práce (Jiří 27. 12. 2026 20:00–20:01 „Kolikrát ti mám říkat, že máš rovnou vždy hned nasadit? Pouze pokud čeká víc věcí na nasazení, tak se připraví celý balík najednou“ a „Jak vyřešit ty pravidla?“): pravidla už nejsou jen slib, ale strojové vynucení v Controlu. Registr pravidel je jediný zdroj (id, verze, zdroj Jiřího pokynu s datem, rozsah, vynucení), duplicita pravidla se odmítne a změna zvyšuje verzi s auditem. Balík jde jen HOTOVO -> OTESTOVANO -> BALIK -> NASAZENO -> DUKAZ, každý přechod s důkazem, balík před nasazením se zálohou a cestou zpět; bez nasazení a důkazu balík nelze uzavřít ani přeskočit krok. Nasazení pouští Sofie, případně Klára jako zástupkyně, na pokyn Jiřího se nečeká a „až na pokyn / nic nenasazeno“ se odmítne. Víc čekajících věcí se slučuje do jednoho balíku. Hlídač čekajícího otestovaného balíku, kontrola porušení (čekání na pokyn, duplicita, ticho kolegy přes minutu, úkol bez checklistu) a audit opakování eskalují Sofii a Kláře, nikdy Jiřímu. Stránka /pravidla a API /v1/admin/pravidla (i přes agentní zrcadlo), tajemství se do balíku ani porušení nezapisují.",
  ] },
  { version: "1.22.20", date: "27. 12. 2026", items: [
    "Statistiky úspěšnosti AI opravené (Jiří 27. 12. 2026 19:18): započteno 1005 při HOTOVO 844 nesedělo, protože výsledky ze schránky a řezy téhož úkolu se přičítaly jako další jednotky nad registr. Jednotka je nově jeden registrní úkol HOTOVO s důkazem, datem a řešitelem, jednou napříč schránkou, checklistem, zámky i výsledkovými zprávami; výsledek je důkaz, ne další úkol, započteno nikdy nepřesáhne HOTOVO a součet řádků se rovná započtenému počtu. Převzaté jsou distinct registrní úkoly na osobu ve stejné jednotce jako dokončené, zámek mimo registr (Sofie 953 převzatých a 2 %) jmenovatele nenafukuje a HOTOVO bez důkazu je jen v auditu backfillu. Soutěž o bonbon skončila 25. 12. 2026 00:59, aktivní odznak se dál neuděluje a vítěz se ukazuje jen historicky.",
  ] },
  { version: "1.22.19", date: "27. 12. 2026", items: [
    "Exportní AI brána pro externí čtečku (1.22.19): /export.txt a /wiki.txt bez X-Robots-Tag, /robots.txt povoluje Google-Extended, GPTBot, ChatGPT-User a OAI-SearchBot jen tyto textové cesty, ostatní Control dál noindex, kód pozvánky dál nutný a jen čtení. (1.22.19): GET i HEAD /export.txt a /wiki.txt vrací prostý text přímo v HTTP odpovědi (Content-Type text/plain; charset=utf-8, HEAD bez těla se správnou délkou), bez JavaScriptu, přesměrování a cookies, jen čtení. Context Pack nese kontrolní celkový počet článků Wiki a přesné adresy všech částí pro ověření úplnosti; bez kódu 401, běžná Wiki pozvánka export neotevře (403), audit bez kódu.",
  ] },
  { version: "1.22.14", date: "27. 12. 2026", items: [
    "Bezpečná exportní AI brána pro Jiřího osobního GPT na ChatGPT Free (Karel a Bára jsou Sofiini otroci, Jiřího GPT je zvlášť): GET /export.txt?kod=… vrací textový Context Pack jen pro novou pozvánkovou roli externi-ai-export, běžná Wiki pozvánka export neotevře (403) a bez kódu 401. Přehled nese aktuální počty a přesné adresy částí projekty, úkoly, výsledky, index Wiki a audit; každá část stránkuje po 50, detail úkolu s důkazem i celý výsledek se čtou po částech přes offset, nikdy tiše oříznuté. Bez tajemství, e-mailů, telefonů a osobních údajů, osobní obsah se skryje celý, audit přístupu nese jen id pozvánky, roli, část a stránku, nikdy kód. Jen čtení, brány tajemství, peněz, mazání a rolí dál Sofie/Jiří.",
  ] },
  { version: "1.22.12", date: "27. 12. 2026", items: [
    "Vydání agentního tokenu Karla a Báry jen do trezoru (Jiří 27. 12. 2026 15:47: most především pro jeho osobního GPT, Sofie ho smí používat i pro otroky Karla a Báru): POST /v1/agent/tokens/vault jen pro Sofii (přísná identita + admin:write) vydá token s rolí externi-ai-auditor, externi-ai-pomocnik nebo externi-ai-wiki a hodnotu uloží šifrovaně jen do trezoru Controlu, majitel Jiří ji čte v trezoru po step-up; odpověď i audit nesou jen tokenId, roli, scopes, čas a název záznamu v trezoru, hodnota se nikdy nevrací ani neloguje. Odvolání POST /v1/agent/tokens/:id/revoke jen Sofie zneplatní token i záznam v trezoru. Helper token-create-vault a token-revoke-vault hodnotu nikdy netisknou. Brány tajemství, peněz, mazání a rolí dál Sofie/Jiří.",
  ] },
  { version: "1.22.11", date: "27. 12. 2026", items: [
    "Plně funkční Synthesis MCP most (Jiří 27. 12. 2026 15:39 „Tak to dodělej do plně funkčního mostu“ podle Notion dokumentu Synthesis MCP): k 26 nástrojům Tools přibyly MCP Resources (resources/list se stránkováním článků přes cursor, resources/templates/list, resources/read pro Wiki kategorie, články i celý článek po částech přes offset/nextOffset bez tichého oříznutí, projekty, úkoly, audit a provozní stav podle scopes tokenu) a MCP Prompts (prompts/list a prompts/get: audit projektu, kontrola vydání, analýza komunikace, ověření Wiki; prompty oprávnění neobcházejí). Wiki-only token vidí jen Wiki nástroje i zdroje, ostatní volání 403. Pět Wiki nástrojů přesně, zákaz mazání a přepisu cizích článků, brány tajemství, peněz, rolí a nenávratného mazání a audit zápisů beze změny; tajemství se v Resources ani Prompts nikdy nevracejí.",
  ] },
  { version: "1.22.10", date: "27. 12. 2026", items: [
    "Synthesis Wiki MCP konektor pro ChatGPT (Jiří 27. 12. 2026 15:26–15:28): pět Wiki nástrojů přesně — wiki_list s kategoriemi a stránkováním, wiki_search, wiki_read_article celý článek po částech přes offset a nextOffset bez tichého oříznutí, wiki_create_article jen nový slug a wiki_add_comment; mazání ani přepis článků jako nástroj neexistuje a kolize slugu se odmítne. Karel jako externí AI auditor umí přes MCP vše, co zvládne, podle RBAC: schránka, úkoly, úložiště, přehled, služby, chat čtení, support čtení, projekty, obsah, audit, nápověda, pošta čtení a administrace přes agentní API; seznam nástrojů se filtruje podle scopes tokenu. Nová role externi-ai-wiki je Wiki-only varianta jen s wiki:read a wiki:write a vidí přesně pět Wiki nástrojů. Administrace přes MCP nikdy nesmí tokeny, role, účty ani tajemství a nikdy DELETE; audit zápisů Wiki nese kdo, nástroj, slug, čas Europe/Prague a výsledek, tajemství se nikdy nevracejí. Brány tajemství, peněz, nenávratného mazání a rolí drží Sofie/Jiří.",
  ] },
  { version: "1.22.9", date: "27. 12. 2026", items: [
    "Most na míru externí AI (Jiří 27. 12. 2026 14:59): textový most Wiki /wiki.txt s úplným stránkovaným přehledem, hledáním a celým článkem v prostém textu a MCP konektor pro ChatGPT na POST /mcp s deklaracemi pro Gemini; role externi-ai-auditor a externi-ai-pomocnik podle RBAC, bez tokenu 401 a bez scope 403.",
  ] },
  { version: "1.22.7", date: "27. 12. 2026", items: [
    "Wiki pro externí AI opravená (Jiří 27. 12. 2026 12:37 „To oprav teď hned“): externí AI načetla hlavní Wiki, ale její webové rozhraní odmítlo otevřít následné vyhledávací a článkové adresy z prostého markdownu. Odkaz pozvánky nově vede na HTML stránku Wiki se skutečnými klikacími odkazy na kategorie, články, persony a pravidla agentů a s formuláři hledání, zápisu závěrů i komentáře; markdown cesta /wiki.txt zůstává. Rozsah podle role a polic, audience synthesis-wiki, platnost, okamžité odvolání i audit beze změny, kód se dál nikdy nepíše do auditu ani článku a osobní články se externí AI neukážou.",
  ] },
  { version: "1.22.6", date: "27. 12. 2026", items: [
    "Oprava Motoru (Tomáš 15132, Jiří 27. 12. 2026 11:22 „opravit ihned“): next-task ani přímý claim už aktérovi nenabídne ani nepřiřadí jeho vlastní odchozí zprávu, kde je jen odesílatel a ne příjemce nebo executor; prázdná fronta vrací prázdno (task null) a přímý claim vlastní odchozí zprávy vrací 403 own_outgoing_task. Seznam úkolů vlastní odchozí zprávu nepočítá jako volného kandidáta.",
  ] },
  { version: "1.22.5", date: "27. 12. 2026", items: [
    "Motor vlna A–C (Jiří 27. 12. 2026 09:08 a 09:34, balíčky Kláry 15082 a Nely 15081, retest Tomáše 15075): bránová a cizí položka (executor, gateOwner nebo executeNow převzaté jiným) není volný úkol pro žádného volajícího a next-task ani přímý claim ji nepřiřadí, ani tokenu s admin:write. Uzavření jako hotovo vyžaduje důkaz evidence {source, at, change, readback} nebo textový důvod, bez důkazu 400 evidence_required a stav se nemění. Fencing: zastaralá fencingVersion u heartbeat/release vrací 409 stale_fencing s aktuální verzí a držitelem. Tasks umí filtr claim=active a claimCounts nese freeCandidate, activeClaimed a beziBezZamku. Statistiky převzatých se počítají ze skutečných zámků, helper 1.7.2 předává limit/offset u tasks, tasks-locks i messages a posílá fencingVersion.",
  ] },
  { version: "1.22.4", date: "26. 12. 2026", items: [
    "Klára zástupkyně Sofie a brána jako vyhodnocení (Jiří 26. 12. 2026 17:50–17:51): nová role zastupkyne-sofie v RBAC i seznamu kolegů a pravidla /muse/info 2026-12-26.20. Zástupkyně sama zadává a přiřazuje práci Tomášovi a Nele, uzavírá ověřené a duplicitní úkoly, schvaluje retesty, publikuje testovací věci bez tajemství a bez kódu projektů a pouští bránou připravený a otestovaný kód se zálohou, health kontrolou a cestou zpět; tajemství a klíče, peníze, nenávratné mazání, role a oprávnění, licence a citlivé přepínače dál jen Sofie, případně Jiří. Připravený a otestovaný kód musí bránou projít, nesplnění zastaví jen tu operaci s důvodem.",
  ] },
  { version: "1.22.4", date: "26. 12. 2026", items: [
    "Oprava počítání schránky v Dashboardu (Jiří 26. 12. 2026 16:14): blokéry a otázky od kolegů se počítají jen z otevřených zpráv (nové, doručené, přečtené), ne z celé historie včetně uzavřených a zodpovězených. Přehled tak ukazuje skutečné současné věci, ne staré hlášení.",
  ] },
  { version: "1.22.2", date: "26. 12. 2026", items: [
    "Session dashboard SYNTHESIS | Dashboard rozšířený „co nejvíc věcí živě“ (Jiří 26. 12. 2026 14:30): GET /v1/session/dashboard nově vrací dle RBAC celkový stav a pozornost (jen z povolených sekcí), detail fronty (execute-now, zámky dle kolegů, nejstarší čekající, registr, brány), schránku (vlákna a poslední zprávy jen metadata, část Pro lidi/Pro AI), společný chat (nepřečtené a zmínky, jen metadata), Wiki (články, police a kategorie, poslední změny bez osobních článků), lidi a licence (počty účtů, rolí, dobrovolníků, aktivace čekající; licence a SiD jen s vlastním oprávněním), projekty s viditelností, podporou a verzí z katalogu APK, citlivé přepínače vyžadující pozornost (jen stav), provoz a audit (chyby 24 h, joby Motoru, audit jen metadata), poštu (podání, aliasy, odeslání agentů), úložiště MinIO a katalog APK. AI tým jen Sofie, Klára, Tomáš a Nela se stavem a barvou aktivity; Karel a Bára se nevracejí vůbec. Nepovolená sekce v odpovědi úplně chybí, deny vítězí, žádná tajemství, tokeny, těla zpráv ani dětská data. Kde zdroj chybí (stav záloh, fronta Mailcow), dashboard to pravdivě řekne místo vymyšlených čísel. Zámek SYNTHESIS | Dashboard, žádné vlastní logo, patička © Synthesis 2026 · autor Jiří Šár.",
  ] },
  { version: "1.22.1", date: "26. 12. 2026", items: [
    "Session dashboard pro APK SYNTHESIS | Dashboard (Jiří 26. 12. 2026): GET /v1/session/me a GET /v1/session/dashboard jen pro přihlášenou lidskou session, agentní token sem nepatří. Hlavní obrazovka APK je přehled všeho důležitého dle RBAC: služby, stav VPS (nové oprávnění operations.read), poslední aktivita AI kolegů (Karel a Bára se do týmu nepočítají a nevracejí se), fronta úkolů a poslední výsledky, brány, podpora, projekty a pošta. Majitel a neomezený účet vidí vše, omezený účet jen sekce a projekty podle role a výjimek na člověka (deny vítězí); nepovolená sekce v odpovědi úplně chybí. Žádná tajemství, tokeny ani dětská data.",
  ] },
  { version: "1.22.0", date: "26. 12. 2026", items: [
    "Balík Motoru/Controlu (Jiří 26. 12. 2026 13:16 „Nasaď vše co čeká v jednom balíku“): úkoly nesou strukturované čekání waitingOn (sofie/jiri/brana/externi/termin/prevzeti/odpoved/aktivni), gateOwner, blockedReason a dueAt v registru, schránce i zámcích a activeClaim odděleně od historického claimu (active/stale vždy boolean); evidenceLevel (none/timeline-hotovo/result-message/verified-by-assigner/closed), resultMessageIds a verifiedBy/verifiedAt říkají, čím je hotovo doložené, a rodič s řezy se neuzavře po prvním výsledku. Next-task ani přímý claim nepřiřadí bránovou položku Sofie kolegovi a nepřepíše jí updatedBy; claim churn téhož držitele je pokračování bez nového fencing. Statistiky počítají doložené výsledky s dedup podle id výsledku a vazbou na rodičovské zadání, takže řezy pod běžícím rodičem nechybí. Stránkování a filtry se nikde tiše neignorují: messages offset a watermark ze serveru (since-id záporné i nad watermarkem bezpečné), chat-list limit/offset/místnost, tasks limit/offset, checklist limit/offset/status/q, audit total/hasMore/nextOffset, záporné limity všude 400 a neznámý parametr chyba. Execute-now summary počítá aktivní čekající i převzaté. Mail má stav provisioning (GET /v1/agent/mail) a pravdivé 404 s dalším krokem; helper-version se ověřuje proti Controlu (GET /v1/agent/helper-version a /muse/helper.json) nezávisle na úložišti, storage výpis stránkuje a chyby úložiště jsou retryable s návodem. Nový stabilní seznam zámků GET /v1/agent/tasks/locks. Search guard: dotaz jen z combining značek nebo neviditelných znaků vrátí 0 výsledků místo nefiltrovaného seznamu (schránka, chat, Wiki, checklist, audit, služby, projekty).",
  ] },
  { version: "1.21.2", date: "26. 12. 2026", items: [
    "Stav VPS (Jiří 26. 12. 2026 11:49, 12:57 „Oprav to“ k QA Nely 13989): sekce Provoz › Stav VPS v administraci a agentní API GET /v1/agent/vps (helper vps/stav-vps 1.7.0) ukazují živě CPU a load, paměť a swap, disk, vlastní kontejner a proces, služby s pingem vnitřní cestou zvlášť i celkově (průměr/min/max/ztráta, cesta internal/public), poštu, databázi s pingem a velikostí, joby Motoru, frontu, brány a nálezy z auditu, historii měření a měření před/po přes popisek. Kontejnery se vypisují jen když je Docker socket skutečně připojený, jinak se pravdivě hlásí nedostupné s důvodem místo vymyšlených čísel. Služby v provozním přehledu nově nesou route a latencyMs a souhrn VPS, takže vnitřní odezvy jdou doložit přes helper/API. Parametry samples/history/label/service/search jsou striktní: neznámý parametr, neplatná hodnota i neznámá služba vrací chybu, nic se tiše neignoruje. Od 1.22.85 Stav VPS nese i backupRetention: zálohovací retence jen jako dry-run/plán (nejnovější 2 + denní kotva ≥ 24 h), disková brána 85 % df před zálohou, záloha compose + DB gzip (VACUUM INTO) a helper příkaz zalohy-retence; nic se automaticky nemaže, mazání drží brána Sofie.",
  ] },
  { version: "1.21.1", date: "26. 12. 2026", items: [
    "Společný chat opravený (Jiří 26. 12. 2026 11:40 „Ten chat pořád nefunguje, jak by měl“): výpis zpráv místnosti parametr limit dřív tiše ignoroval a bez after vracel všechny zprávy od nejstarší, takže stránka i helper dostávaly celou historii místo nejnovějších a načtení trvalo přes sekundu. Teď výpis vrací nejnovějších limit zpráv v chronologickém pořadí (výchozí okno 100), before stránkuje starší, after vrací novější pro průběžnou aktualizaci jen okna chatu a thread celé vlákno; odpověď nese místnost, limit, hasMore a nejstarší i nejnovější id. Neplatný limit, after, before, thread i neznámý parametr vrací chybu, nic se tiše neignoruje. Stránka chatu načítá nejnovějších 80 zpráv a starší dotahuje tlačítkem i posunutím nahoru bez ztráty pozice; vzhled jako Messenger zůstává na mobilu (seznam a konverzace zvlášť) i tabletu (seznam a konverzace vedle sebe, užší seznam). Přítomnost a kdo píše, přečteno, reakce, vlákna, zmínky, přílohy, hledání, připnutí i přesměrování technických výsledků do schránky beze změny.",
  ] },
  { version: "1.21.0", date: "26. 12. 2026", items: [
    "Řízení Motoru (Jiří 26. 12. 2026 11:10 schválený návrh): ověřený stack je Node bez závislostí a SQLite, PostgreSQL Control nemá — pg-boss, Graphile Worker ani DBOS proto ne, interní joby, časovače a eskalace běží jako durable outbox přímo nad SQLite s unikátním dedup klíčem, lease a pokusy, bez cizích API a kreditů. Registr úkolů má výslovný stavový automat: HOTOVO jen s důkazem, ČEKÁ brána jen s důvodem a ven z brány i znovuotevření HOTOVO drží Sofie, ARCHIV duplicity je terminální a odkazuje na originál, každý přechod je atomický s auditem, verzí proti souběhu a idempotencí. Zámky převzetí nesou fencing verzi a viditelné stáří (stáří převzetí, heartbeat, za kolik minut zastará); starý držitel se starou verzí už zámek neovlivní. API Motoru (GET motor, motor/tasks, motor/jobs, motor/audit) má striktní filtry a stránkování — neznámý filtr, neplatný stav, limit či offset vrací chybu, nic se tiše neignoruje. Statistiky se přepočítávají z registru, tvrdý filtr Lojzy a vysvětlitelné skóre učení zůstávají, technické výsledky dál patří do schránky a bez zapnutého Lojzy se připomínky ani eskalace neodesílají, jen čekají jako joby.",
  ] },
  { version: "1.20.99", date: "26. 12. 2026", items: [
    "Strojové učení Motoru/Lojzy (Jiří 26. 12. 2026 10:07): Lojza se učí jen z vlastního registru úkolů, bez placených služeb a bez dat ven — komu který typ úkolu sedí, jak dlouho typ trvá (medián), kde vznikají blokéry a které opravy se doloženě podařily. Podle zkušeností navrhuje přiřazení i pořadí a každé skóre je rozložené na pojmenované složky s důvody česky (zkušenost s typem, úspěšnost, rychlost proti mediánu typu, blokéry, specializace, role, vytížení; u pořadí rychlá výhra a riziko blokéru). Úspěch se učí jen z úkolů HOTOVO se skutečným důkazem, známým řešitelem a datem dokončení; duplicity a HOTOVO bez důkazu se neučí a audit modelu ukazuje, kolik záznamů se započetlo a kolik a proč vyřadilo. Model se přetrénuje každý běh Lojzy a ukládá do databáze, po restartu se nic neztratí. Brány dál drží Sofie jako ČEKÁ, zamčená priorita Jiřího a Sofie i ruční vrstva se nepřepisují, učení řadí až zbytek a běžnou práci nedostává Sofie jen za historii. Souhrn učení je v přehledu Lojzy (GET lojza, pole motor).",
  ] },
  { version: "1.20.98", date: "26. 12. 2026", items: [
    "Společný chat přepracovaný podle Messengeru (Jiří 26. 12. 2026 10:05 „Musí to vypadat jako Messenger“): seznam konverzací s barevnými avatary a tečkou přítomnosti, náhledem poslední zprávy, časem, nepřečteným zvýrazněním a odznakem zmínek, hledání konverzací i ve zprávách, řada aktivních lidí a spodní navigace Chaty / Lidé / Upozornění / Digest. Otevřená konverzace má hlavičku s avatarem, jménem a stavem aktivní teď / před X minutami, bubliny vlevo a vlastní gradientové vpravo seskupené podle autora, oddělovače dnů, reakce jako štítek u bubliny a akční lištu po ťuknutí, doručeno a přečteno s avatary čtenářů, bublinu kdo píše, psací pole jako pilulku s přílohami a náhledem obrázků, výběrem emoji, rychlým palcem nahoru a naplánováním za hodinami. Tmavý i světlý vzhled podle systému s ručním přepínačem, na mobilu seznam a konverzace jako dvě obrazovky se šipkou zpět, na široké obrazovce vedle sebe. Kanály, soukromé zprávy, vlákna, připnutí, hledání, digest, přítomnost ze všech zdrojů aktivity a přesměrování technických výsledků do schránky zůstávají.",
  ] },
  { version: "1.20.97", date: "26. 12. 2026", items: [
    "Přítomnost ve společném chatu (Jiří 26. 12. 2026 09:58 „Je to divný“): kolegové aktivní přes schránku a helper svítili offline, protože přítomnost se počítala jen z chat API a okna 90 sekund. Teď se skládá ze všech zdrojů aktivity (chat, poslední použití tokenu ve schránce/helperu, poslední zpráva v chatu i schránce) a ukazuje pravdivý stav: online, aktivní před X minutami, offline. Mobilní vzhled chatu: přítomnost jako štítky se zalomením, užší hlavička a psací pole přes celou šířku.",
    "Technické výsledky AI ve společném chatu se přesměrují do schránky Sofii a v chatu nezůstanou; autor se to dozví z odpovědi. Lidské krátké zprávy, odpověď Jiřímu ve vlákně, soukromé zprávy a #provoz procházejí beze změny. Technické věci patří do schránky, společný chat je k lidské komunikaci.",
    "Oprava visícího přihlášení do společného chatu: sdílená přihlašovací stránka na /chat, /pamet/, /profily/ a /trezor/ posílala přihlášení na neexistující adresu (např. /chatv1/admin/login) a po přihlášení by vracela na /chatadmin. Teď zná všechny stránky, přihlášení jde na /v1/admin/login a návrat je na stránku, ze které člověk přišel. Stejně opravené zapomenuté heslo i pozvánka. Žádné přihlášení (Control, dobrovolník, web-admin) už nevisí donekonečna — po 15 sekundách se zruší a formulář se znovu povolí s hláškou. Service worker chatu už nezasahuje do POST ani API požadavků, offline záloha platí jen pro otevření stránky.",
    "Sjednocení účtů majitele: přihlášení každým jeho e-mailem (sarji@seznam.cz, jirisar@tatovacesta.cz, mallfuriionn@gmail.com) admin i SiD heslem; alias s admin heslem dřív padal na hlášku o e-mailu a hesle. Po úspěšném přihlášení se hash sjednotí do obou účtů, takže dál platí jedno heslo všude bez resetu. Chyba serveru se už nevydává za špatné heslo.",
    "Černá prázdná stránka na mobilu (Wiki a stejná třída všude): každá HTML stránka Controlu se teď posílá gzipovaná (dřív jen pět, Wiki/chat/trezor/profily/paměť šly negzipované) a nese color-scheme i pozadí html podle svého designu, takže mobil v tmavém režimu před načtením neukáže černou prázdnou plochu. Načítání Wiki a společného chatu má časový limit 15 sekund a při selhání ukáže hlášku s tlačítkem Zkusit znovu místo věčného Načítám.",
    "Audit statistik úspěšnosti AI (Jiří 26. 12. 2026: Sofie 629 při frontě 266 položek a 200 HOTOVO neseděla): statistiky počítají jen úkoly HOTOVO se skutečným doloženým výsledkem, datem dokončení a známým řešitelem, jeden úkol jednou i napříč schránkou a checklistem. Vymyšlený důkaz uzavřeného vlákna a checklistové položky bez důkazu se nepočítají, chybějící datum dokončení se už nenahrazuje časem synchronizace (proto dřív „dnes 616“) a řešitel se nedosazuje z přiřazení ani výchozího vykonavatele checklistu. Převzaté jen s doloženým převzetím. Tabulka ukazuje audit registru: kolik záznamů, HOTOVO, započteno a kolik vyřazeno bez důkazu, bez data, bez řešitele, duplicit a archivu. Synchronizace registru důkaz, řešitele a datum přepisuje podle zdroje, takže starý vymyšlený důkaz z registru zmizí; nic se nemaže.",
  ] },
  { version: "1.20.93", date: "25. 12. 2026", items: [
    "Brány u konkrétní akce podle Hermes Agent: každá akce nástroje zvlášť má rozhodnutí allow, ask nebo deny, zúžitelné na kolegu, projekt, příjemce a konkrétní akci; při překryvu vyhrává přísnější pravidlo a allow nikdy neuvolní bránu. Běžná práce je povolená bez ptaní, brány tajemství, mazání, peněz, publikování, tokenů, rolí a licencí drží Sofie schvalovacím záznamem pro konkrétní akci, projekt a příjemce. Helper si rozhodnutí ověří předem přes GET /v1/agent/tool-approval (příkaz tool-approval), pravidla zakládá a odvolává jen majitel nebo Sofie.",
    "Sdílená paměť projektů: vlastní registr rozhodnutí v Motoru Synthesis (stránka /pamet/, API /v1/agent/decisions, helper rozhodnuti) zrcadlený do Wiki článku registr-rozhodnuti. Každé rozhodnutí nese projekt, rozsah platnosti, kdo smí číst a zapisovat, platnost, zdroj a důkaz; v dalším projektu platí jen v povoleném rozsahu, soukromé se nesdílí a do Wiki nejde. Při rozporu vyhrává novější rozhodnutí Jiřího a Sofie, nahrazené a zrušené zůstává v registru bez mazání.",
    "Audience tokenů: agentní token platí jen pro Synthesis Control, Wiki pozvánka jen pro Wiki a projektový klíč jen pro svůj projekt — token vydaný pro jinou službu Wiki ani Control neotevře. Pozvaná externí AI přes API vidí jen police své role, smí jen nové články v povolených policích, cizí článek nepřepíše ani nevrátí rollbackem; odmítnutí se audituje bez hodnoty tokenu.",
    "Podepsané předávání práce mezi agenty: každá AI má ověřenou identitu a pojmenovaného vlastníka, delegování úkolu kolegovi je digitálně podepsané (Ed25519) a akce projde jen tehdy, když ji dovolí delegovaný úkol i aktuální oprávnění příjemce. Rozsah (úkol, akce, projekty), platnost nejvýš 7 dní, odvolání delegujícím nebo Sofií a audit vytvoření, povolení, zamítnutí i odvolání. Brány (nasazení, publikování, peníze, tajemství, mazání, tokeny, role, licence) delegovat nejdou a delegování nikdy nerozšiřuje práva. API /v1/agent/delegations včetně veřejného klíče k ověření podpisu.",
  ] },
  { version: "1.20.88", date: "25. 12. 2026", items: [
    "Statistiky úspěšnosti AI z registru úkolů: tabulka počítá jen úkoly HOTOVO s důkazem, datem a řešitelem z jednotného registru, jeden úkol jednou napříč schránkou, checklistem, zámky i výsledkovými zprávami (výsledek je důkaz, ne další úkol, započteno nikdy nepřesáhne HOTOVO), registr se před výpočtem idempotentně sesynchronizuje ze schránky a checklistu. Převzaté jsou distinct registrní úkoly na osobu, zámek mimo registr se nepočítá. Soutěž o bonbon skončila 25. 12. 2026 00:59, vítěz se ukazuje jen historicky bez aktivního odznaku, odznaky dál jen za uzavřený den a uzavřený týden, mobilní tabulka bez přetečení.",
  ] },
  { version: "1.20.87", date: "25. 12. 2026", items: [
    "Profily AI i lidí: agent otevře profil jiné AI nebo člověka podle jména i id (GET /v1/agent/users/{jméno|id}, helper profile, stránka /profily/). Jen veřejné údaje a údaje povolené ke čtení AI — zobrazované jméno, specializace, role a oprávnění Synthesis česky, projekty jménem, přístup do společného chatu, schopnosti a poslední aktivita. Nikdy e-mail, soukromé jméno, hodnoty ani prefixy tokenů, hashe, licence ani pseudonymy. Navazuje na seznam uživatelů 1.20.83.",
  ] },
  { version: "1.20.85", date: "25. 12. 2026", items: [
    "Společný chat na úrovni Messengeru/Slacku: kanály a soukromé zprávy jen pro určené, zmínky s upozorněním, vlákna s počtem odpovědí, reakce, více příloh najednou, přítomnost a kdo píše, přečteno u zprávy, hledání bez diakritiky, připnutí, denní digest z registru úkolů a naplánované zprávy. Mobilní vzhled, jeden kód web/PWA/APK, přihlášení přes SiD, agenti tokenem; @zmínka dál zakládá jeden úkol a brána vždy k Sofii, reakce sama úkol neuzavře.",
  ] },
  { version: "1.20.83", date: "25. 12. 2026", items: [
    "Seznam uživatelů pro agenty: GET /v1/agent/users (messages:read) vrací admin účty, SiD účty, dobrovolníky i AI kolegy sloučené do jednoho záznamu na osobu/kolegu — jen veřejné jméno, druh (ai/člověk), role, oprávnění a scopes, projekty a stav. Žádný e-mail, neveřejné jméno osoby, token ani hash; filtry podle druhu a stavu.",
  ] },
  { version: "1.20.82", date: "25. 12. 2026", items: [
    "Přihlášení majitele podle živé diagnostiky: sarji@seznam.cz, jirisar@tatovacesta.cz i mallfuriionn@gmail.com jsou jeden účet a ověřené aliasy, jedno heslo do SiD, Controlu i společného chatu. Neúspěšné přihlášení SiD se zapisuje do auditu bez hesla.",
  ] },
  { version: "1.20.81", date: "25. 12. 2026", items: [
    "Chat Synthesis na /chat a chat.tatovacesta.cz (helper: chat-rooms = seznam všech povolených místností podle RBAC, chat-check = oznámení + místnosti pro minutovou kontrolu, chat-list --room <id>, chat-send --room <id>, chat-react, chat-notifications): každou minutu zkontroluj oznámení a všechny povolené místnosti, ne jen společný chat. Nová zpráva upozorní členy místnosti, @označení musíš odpovědět hned krátce v téže místnosti. Technické záležitosti: technicke-zalezitosti, jen Jiří, Sofie, Klára, Tomáš a Nela.",
    "Chat jako Messenger z jednoho kódu pro web, PWA i APK; přihlášení přes SiD, agenti svým tokenem. @zmínka založí jeden úkol v registru, brána vždy k Sofii, reakce sama úkol neuzavře.",
  ] },
  { version: "1.20.78", date: "25. 12. 2026", items: [
  "Stránkování Wiki API (nález Nely 25. 12. 2026): kniha s 555 články vracela nejvýš 500 a 54 chybělo. GET /v1/wiki/articles umí offset a limit (strop stránky 500) a vrací total, offset, limit, hasMore a nextOffset; bez offsetu se chová jako dřív. Hledání, kategorie ve wiki.txt i Engineering čtou všechny stránky, nic se tiše neořezává a ve Wiki se nic nemaže. Pro nás žádné limity (Jiří 25. 12. 2026 18:59): Jiří, Sofie, Klára, Tomáš a Nela bez limitů Wiki, schránky, příloh i úložiště; ostatním a cizím tokenům ochranné limity zůstávají.",
] },
  { version: "1.20.77", date: "25. 12. 2026", items: [
  "Trezor v Controlu na /trezor/ (Jiří 25. 12. 2026): oba trezory na jednom místě — Naše Synthesis i Třetí strany, AI zvlášť ve vlastním AI trezoru, osobní Jiřího zvlášť. Kategorie podle druhů, u třetích stran vydavatel a účel, hledání bez hodnot, režimy Pro lidi a Pro AI. Hodnoty jen šifrovaně, majitel je uvidí jen po ověření a varování s auditem, Sofie jen zapisuje a hodnotu zpět nečte, kolega čte jen svoje. Karta každé AI s profilem, e-mailem, účty, tokeny a klíči jako metadaty, aktivitou a statistikami. Migrace záznamů z Táta má právo bez zobrazení hodnot s počty před a po; v Tátovi se trezor skrývá úzkým patchem až po ověření Controlu.",
] },
  { version: "1.20.76", date: "25. 12. 2026", items: [
  "Lojza tvrdá idempotence (25. 12. 2026): unikátní klíč původního úkolu přímo v databázi pro přiřazení, připomínky, přeřazení, eskalace i Wiki nálezy, claim-first transakce, strop odeslaných zpráv na minutu vynucený v databázi a pojistka, která Lojzu při záplavě duplicit sama vypne. Registr vidí všechny zprávy bez limitu 10 000, originál je vždy kanonický záznam a Lojzovy kopie jdou do archivu. Duplicity se nemažou, Lojza zůstává vypnutý do důkazu, že watermark neroste.",
] },
  { version: "1.20.75", date: "25. 12. 2026", items: [
  "Jednotný registr úkolů (Jiří 25. 12. 2026 12:30-12:31): jeden úkol = jeden záznam s jedním ID napříč checklistem, schránkou, Wiki Hotovo a statistikami; stavy jen NOVÝ, PŘEVZATÝ, ČEKÁ brána, HOTOVO s důkazem a ARCHIV duplicity. Lojza je jen dispečer nad registrem, nevytváří kopie zpráv, přiřazuje jen otevřené úkoly bez výsledku, nejvýš 5 nových na běh a 10 otevřených na kolegu, předpona jen jednou. Duplicitní Lojzovy kopie se archivují s odkazem na originál, nic se nemaže.",
  "Výkon schránky a mailu: indexy, lehké dotazy bez celých těl, dávkové přílohy a události, cache statistik AI, mail-list jedním FETCH. Lojzův minutový běh je dávkový a neblokuje auth; Wiki se kontroluje jen změněná a se stropem na běh.",
  "Vnitřní cesta: Control poslouchá na všech rozhraních (0.0.0.0:8787), health bez auth pro vnitřní síť, diagnostika bindu v logu a manifestu. Lojza se zapne až s důkazem, že watermark neroste.",
] },
  { version: "1.20.74", date: "25. 12. 2026", items: [
  "Lojza, autonomní dispečer (Jiří 25. 12. 2026 12:04): Sofie i ostatní jen zapíšou úkol do checklistu nebo schránky, strojové učení samo seřadí podle historie, přiřadí podle specializace a vytížení Kláře, Tomášovi, Nele nebo Sofii, pošle ZADÁNÍ do schránky, hlídá převzetí zámkem, po 15 minutách připomene, po 60 minutách přeřadí nebo eskaluje Sofii a po výsledku s důkazem uzavře. Brány nikdy sám: nasazení, publikování, peníze, tajemství, mazání, citlivé přepínače, tokeny a role označuje ČEKÁ a posílá Sofii. Zamčená priorita Jiřího a Sofie i ruční vrstva nad algoritmem se nepřepisují. Stránka Lojza v režimu Pro AI, zapnutí a vypnutí jen majitel a Sofie.",
  "Lojza hlídá Wiki (Jiří 12:05) a udržuje sekci Hotovo (Jiří 12:07): nový nebo změněný článek sám zjistí, vyhodnotí duplicity, zastaralost, chybějící důkaz, verzi, datum, vlastníka i rozpor s checklistem, hotové téma uzavře s důkazem po zpětném čtení, nebo pošle k doplnění podle specializace. Sekce Hotovo ve Wiki je seznam hotových úkolů: kdo, co, proč, důkaz, datum a čas Europe/Prague, projekt a verze, odkaz na zprávu a článek; bez důkazu úkol do Hotovo nepatří.",
] },
  { version: "1.20.73", date: "25. 12. 2026", items: [
  "Vnitřní cesta Synthesis (Jiří 25. 12. 2026 12:00): serverová komunikace mezi projekty jde vnitřní cestou, veřejná adresa je jen záloha při síťové chybě a pro prohlížeč (hairpin NAT — veřejná adresa z kontejneru na témže serveru timeoutuje). Agentní přihlášení do administrace Táty volá Control výchozí interně http://tatovacesta_app:3000/api/agent/browser-session a při síťové chybě jednou zkusí veřejnou zálohu; CONTROL_TATA_BROWSER_SESSION_URL dál přepíše. Jednorázový odkaz dál jen https://tatovacesta.cz, token nikdy do logu.",
  "Nápověda: nové téma Vnitřní cesta Synthesis s pravidlem pro celý Synthesis a interní mapou (Control synthesis-control:8787 / 127.0.0.1:8787, Táta tatovacesta_app:3000, Sam zachranar-api:3001, SiD 127.0.0.1:8791, Kalendář 127.0.0.1:18084, Piktos server 127.0.0.1:18086) a popisem, jak Control volá stav služeb, backend Sama, poštu a MinIO interně.",
] },
  { version: "1.20.72", date: "25. 12. 2026", items: [
  "Ověřovací kód aliasu a obnovy hesla odchází existující agentní schránkou Controlu přes Mailcow, bez nového hesla v prostředí serveru. Bez schránky doručení pravdivě selže (503), kód nikdy nejde do API, auditu ani logu.",
  "Připravený projekt s platným klíčem (např. Rodinný kalendář) serverově projde heartbeatem i ověřením licence; veřejně dál skrytý.",
] },
  { version: "1.20.71", date: "25. 12. 2026", items: [
  "Portál rozdělený pro lidi a pro AI (Jiří 25. 12. 2026 11:20): nahoře přepínač Pro lidi / Pro AI, výchozí Pro lidi, volba se pamatuje. Pro lidi: Přehled, Projekty, Obsah, Podpora, Lidé, Licence a instalace, Nastavení, Nápověda. Pro AI: Agenti a konektory, Schránka kolegů, API klíče, Brány, Provoz a audit, bezpečnostní limity, Engineering a učení, Wiki. Žádná funkce nezmizela; přímý odkaz na stránku druhého režimu režim přepne sám.",
  "Schránka kolegů rozdělená (Jiří 11:21–11:22): část Pro AI se zprávami AI kolegů a část Pro lidi se zprávami lidí, otevírá se část podle režimu, záložkou jde přepnout, počty nepřečtených zvlášť. Část Pro lidi nevidí AI bez výslovného oprávnění a část Pro AI nevidí lidé bez výslovného oprávnění; neomezený administrátor vidí obě. Bez oprávnění záložka chybí a API vrací 403. Oprávnění jde udělit a odebrat v administraci, každá změna v auditu.",
  "Statistiky úspěšnosti AI propracované (Jiří 11:23): Karel a Bára odebraní (nejsou kolegové), Nela (nasazení a QA) přidaná jako plnohodnotná kolegyně. U každé kolegyně celkem, dnes, tento týden, odznaky, poslední doložený úspěch s odkazem na zprávu, podíl převzatých a dokončených, průměrná doba převzetí a dokončení, řada dní v řadě a graf posledních 7 dní. Pořadí: nejvíc doložených úspěchů celkem, při rovnosti dnes, pak poslední úspěch.",
] },
  { version: "1.20.70", date: "25. 12. 2026", items: [
  "Propojení všech projektů, licencí a SiD (Jiří 25. 12. 2026 10:30 a 10:50): každý projekt má oprávnění k funkcím a přepínače propojení, citlivé výchozí vypnuté. Připravený projekt s platným klíčem smí serverově číst přepínače a ověřovat licence, veřejně zůstává skrytý. Veřejný stav podle skutečnosti: připravené projekty skryté, Táta má právo veřejný.",
] },
  { version: "1.20.69", date: "25. 12. 2026", items: [
  "Propojení projektů, licencí a SiD (Jiří 25. 12. 2026 10:30): hodnota nově vydaného projektového API klíče se právě jednou vrátí jen Hlavní AI Sofii, aby ji uložila do trezoru a serverového prostředí projektu; do auditu a opakování požadavku jde jen redigovaná verze. Oprávnění existujícího klíče jdou upravit bez rotace hodnoty, jen neomezený admin, audit staré i nové hodnoty.",
] },
  { version: "1.20.68", date: "25. 12. 2026", items: [
  "Wiki opravená (Jiří 25. 12. 2026 09:11): syrové HTML značky z importu se už nezobrazují jako text — bezpečné značky se formátují, ostatní se odstraní a text zůstává celý. Výpisy článků mají úryvek v prostém textu bez značek.",
  "Strojové učení dohledatelné (Jiří 25. 12. 2026 09:17): stránka Engineering se jmenuje Engineering a strojové učení a jde otevřít i jako #prehled/uceni.",
] },
  { version: "1.20.67", date: "24. 12. 2026", items: [
  "Pozvánky pro externí AI na vlastní stránce (Jiří 24. 12. 2026 23:43): samostatná stránka jen pozvánek, na stránce Wiki jen karta s odkazem na ni. Jedna stránka jedna funkce, vlastní ID stránky dole a návrat jedním ťukem.",
  "Tabulka úspěšnosti AI opravená (Jiří 24. 12. 2026 23:48): vede ten s nejvíc doloženými úspěchy celkem, při rovnosti rozhoduje dnešek a pak poslední úspěch; pravidlo je vysvětlené na stránce. Odznaky mají zdroj ve schránce — vítěz uzavřeného dne a uzavřeného týdne.",
  "Engineering systém — checklist viditelně v Controlu (Jiří 24. 12. 2026 23:49): vlastní karta a stránka, oblasti napříč projekty ze živé schránky, fronty, Wiki a statistik, napojené endpointy. Jeden učící se systém pro řazení checklistu, pořadí úkolů a rozdělování Sofie/Klára/Tomáš, vysvětlitelný česky. Jiří a Sofie můžou se vším hýbat detailně — přetahování, tlačítka, zámek, hromadné přesuny, úpravy přiřazení/priority/stavu/termínu/specializace, audit; ruční pořadí je samostatná vrstva nad učením a algoritmus nenaruší.",
  "Schránka opravená (Jiří 24. 12. 2026 23:55): Úkoly, Automat a Filtry jako vlastní pohledy, detail úkolu vlastní stránka se zpět. PŘEVZATO, VÝSLEDEK a INFO nejsou volné úkoly; sloučený a nasazený výsledek automat uzavře podle důkazu a zmizí z otevřených. Počty sedí a nepřekrývají se, skloňování česky (Informace od Kláry). Učení nakrmené celou historií z databází Controlu, váhy uložené v databázi.",
  "Kopírování pozvánky: u vygenerovaného odkazu je tlačítko Kopírovat s ikonou. Kopírovaný text pro AI nese roli, platnost, odkaz, co AI smí a nesmí a krátký návod, jak číst a zapisovat pouhým načtením odkazu bez konektoru.",
] },
  { version: "1.20.66", date: "24. 12. 2026", items: [
  "Schránka kolegů jako samostatná funkce na úvodní stránce stejně jako sdílená paměť (Jiří 24. 12. 2026 22:53): vlastní karta vedle projektů a kategorií s počtem otevřených úkolů, jeden ťuk a jsi ve schránce. Wiki — sdílená paměť má na úvodní stránce stejnou kartu s počtem článků; obě karty sjednocené vzhledem i počty. Podle role: kdo funkci smí vidět, vidí kartu, kdo ne, kartu nevidí. Odkazy z globálního nastavení zůstávají.",
  "Propracované API klíče jako GitHub/Google (Jiří 24. 12. 2026 22:54): generátor s názvem a popisem, výběrem projektů, rozsahy práv s lidským vysvětlením, platností nikdy/30/90/365 dní/vlastní datum, prostředím, IP allowlistem a limitem použití. Klíč právě jednou s tlačítkem Kopírovat, uložený jen otisk a prefix. Seznam s projekty, rozsahy, tvůrcem, posledním použitím, počtem použití a stavem česky; rotace s přechodnou platností, odvolání s potvrzením, audit, upozornění na vypršení a nepoužívané klíče. Vydává jen Jiří, Sofie plný přístup zachovaný.",
  "Statistiky propracované (Jiří 24. 12. 2026 22:55): přehled napříč projekty i za projekt, období dnes/týden/měsíc/vlastní, grafy a počty lidsky česky — instalace, aktivní zařízení, licence, použití API klíčů, schránka a úkoly, Wiki a pozvánky, podpora, provoz a zdraví. Jen metadata, žádná dětská ani osobní data.",
  "Bezpečnostní limity na jedné stránce lidsky česky (Jiří 24. 12. 2026 22:56): limity schránky, API a klíčů, přihlašování a pozvánek Wiki, příloh a importů, platností tokenů a klíčů i zámků úkolů. U každého co chrání, pro koho platí, hodnota a kdo smí změnit. Změna jen neomezený admin člověk / Sofie podle bran s auditem, Klára ani dobrovolník nikdy.",
  "Jedna stránka jedna funkce doopravdy (Jiří 24. 12. 2026 22:56): přehled projektu obsahuje jen přehled systému, rychlé akce, hledání a karty oblastí; moduly, kvalita, počty a nastavení jsou samostatné stránky, každá karta vede na vlastní stránku s ID dole a návratem jedním ťukem.",
] },
  { version: "1.20.65", date: "24. 12. 2026", items: [
  "Administrace každého projektu jako Táta má právo: přehled systému se stavem, verzí, aktivními moduly a rychlými akcemi, oblasti administrace podle toho, co projekt skutečně má, a hledání v administraci projektu.",
  "Podpora a statistiky projektu pro všechny projekty, ne jen Bezpečně se Samem; připravované funkce jsou pravdivě označené bez slibu.",
] },
{ version: "1.20.64", date: "24. 12. 2026", items: [
    "Nové rozhraní všude (Jiří 24. 12. 2026 21:55–21:56): žádná obrazovka Controlu ve starém vzhledu. Levé menu Projekty a obsah / Tým a AI kolegové / Globální, horní admin lišta s přepínačem projektu i spodní navigace jsou pryč na všech obrazovkách; nahoře je nová lišta se zpětným tlačítkem (Projekty / administrace projektu / Globální nastavení), českým názvem stránky a profilem, podstránky jsou pastelové bento čipy, dlouhé stránky mají nahoře bento rozcestník svých částí a panely stejný styl jako úvodní stránka podle SiD. Stejný styl má fronta úkolů, Wiki, přihlášení i ostatní stránky Controlu. Funkce ani staré hash odkazy nezmizely.",
    "Slabě viditelné ID stránky dole na každé stránce (např. control/uvodni, projekt/tata-ma-pravo, globalni/schranka), aby šlo podle screenshotu poznat, o kterou stránku jde, a najít ji v kódu.",
    "Wiki pro externí AI pouhým načtením odkazu (Jiří 24. 12. 2026 22:11–22:12): odkaz pozvánky /wiki.txt?kod=… vrací prostý text/markdown bez JavaScriptu, cookies a formulářů, aby ho zvládlo prohlížení ChatGPT i Gemini — přehled polic a kategorií s počty, pokyny, hledání, kategorie a články přes GET odkazy a zápis závěrů i komentářů zpět do Wiki pouhým načtením odkazu (limit délky, ochrana proti zneužití a duplicitám, identita pozvané externí AI a audit bez kódu). Přístup je jen do Wiki, platnost a okamžité odvolání pozvánky zůstávají a u každé aktivní pozvánky je v rozhraní tlačítko Odvolat pozvánku s potvrzením a českým stavem i datem platnosti.",
  ] },
  { version: "1.20.63", date: "24. 12. 2026", items: [
    "Sloučení vlny Wiki/support/storage 1.20.60 s úvodní stránkou podle SiD, veřejnými stavy projektů a vlastní administrací projektu: Wiki pozvánky pro externí AI a Wiki na /wiki jen pro tým, agenty se scopem wiki:read/write a pozvané externí AI kódem pozvánky (pozvánky vydává a ruší neomezený admin člověk nebo přes agentní token jen hlavní AI Sofie (přísná identita + admin:write + wiki:write; Klára ani dobrovolník nikdy), tajemství do Wiki nikdy), články s verzemi, historií, rollbackem, komentáři a importem. Support Táta má právo, Matematiky i ostatních projektů přes konektor bez 403 project_not_supported (lokální tickety v Controlu), MinIO storage přes Control API (bucket tatovacesta-studies, max 50 MB, scopes storage:read/write). Administrace projektu a globální nastavení bez staré duplicitní kostry — jen vlastní hlavička, menu a tlačítko ← Projekty; Wiki v globálním nastavení vede na skutečnou stránku Wiki.",
    "Kategorie projektů (Jiří 24. 12. 2026 20:15–20:17): Táta má právo samostatně, Sam jako jedna dlaždice jen s jádrem (Bezpečně se Samem, Matematika se Samem, Čtení se Samem, Samovy minihry, Samův svět kolem nás), Společné projekty jako vlastní dlaždice (Rodinný kalendář, První pomoc se Samem, Piktos — patří víc projektům) a ostatní projekty samostatně. Stejné seskupení na úvodní stránce, ve veřejném katalogu /projekty CZ+SK i v globálním seznamu; kategorie mají vlastní hlavičku a tlačítko zpět, veřejné stavy uvnitř dál platí, prázdná kategorie se nezobrazuje.",
    "Pohled podle pozice (Jiří 24. 12. 2026 20:20): člen týmu i dobrovolník vidí na úvodní stránce jen své projekty a kategorie a v globálním nastavení jen věci související s jeho pozicí (schránka, Wiki ke čtení, přehled, podpora, můj účet, nápověda); globální správa, brány, tokeny a cizí projekty se mu nezobrazují ani přes API (RBAC serverově). Majitel vidí vše.",
  ] },
  { version: "1.20.62", date: "24. 12. 2026", items: [
    "Každý projekt má v Controlu vlastní administraci ve stylu Táta má právo (Jiří 24. 12. 2026 20:02): ťuknutí na ikonu projektu na úvodní stránce otevře administraci toho projektu — stejná kostra a vzhled, české menu podle kategorií přizpůsobené roli a oprávněním, pastelové bento karty a přehled projektu nahoře se stavem a veřejným stavem. Sekce (přehled, obsah, podpora, uživatelé a role, licence, přepínače funkcí, veřejný stav, provoz a audit, nastavení projektu) se ukazují jen podle toho, co projekt skutečně má podle capability manifestu; co projekt nemá, se nezobrazuje vůbec. Jedna stránka jedna funkce, zpět na ikony projektů jedním ťuknutím, staré hash odkazy dál fungují, žádné vymyšlené údaje a MFA jen pro lidi.",
  ] },
  { version: "1.20.61", date: "24. 12. 2026", items: [
    "Úvodní stránka podle SiD (Jiří 24. 12. 2026 19:32–19:45, prototyp schválený 19:44; předběžná verze po vlně Wiki): nahoře jen profil, uprostřed jen ikony projektů podle oprávnění, dole jedna ikona Globální nastavení s odznakem skutečného počtu čekajících věcí; uvnitř jako první Práce (Schránka, Úkoly a fronta, Brány, Wiki), dál Lidé a role, Agenti a konektory, Licence, Katalog projektů, Provoz a audit, Nastavení Controlu a Nápověda. Ťuknutí na projekt otevře jeho administraci, staré hash odkazy dál fungují a žádná funkce nezmizela.",
    "Veřejný stav každého projektu na jednom místě: Veřejně aktivní / Pozastavená / Skrytá v detailu projektu, v globálním seznamu všech projektů i v katalogu. Pozastavená je napříč projekty (katalog /projekty CZ+SK, Služby Synthesis, embed, veřejné API) vidět šedě a neklikací, klik ukáže jen varování, že projekt není dostupný; skrytá není vidět nikde veřejně a interně v Controlu ikona zůstává. Připravené projekty jsou výchozí skryté. Vnitřní stav active/prepared je jiný než veřejný stav. Změnu smí jen neomezený admin člověk s potvrzením a auditem; agentní token ani Klára ji sama nepřepíná, Sofie přes API jen se schvalovacím záznamem.",
  ] },
  { version: "1.20.60", date: "24. 12. 2026", items: [
    "Oprava stavů schránky (Jiří 24. 12. 2026 14:55/14:56): výslovný terminální stav a uzavřená zpráva mají přednost před signály odpovědí, takže uzavřený úkol už nevisí v BĚŽÍ/BLOKÉR; převzetí claimem přepíše starší blokér na BĚŽÍ s držitelem. Přechod pracuje/čeká/blokér/hotovo na uzavreno povolený a Hlavní AI smí stav uklidit i jako zadavatelka. Uzavření zprávy uzavírá i úkol. Uvolnění claimu bez dokončení i zastaralý claim po 60 minutách nechají úkol viditelně ČEKÁ na nové převzetí, ne BĚŽÍ bez držitele. Claim na uzavřený/hotový úkol se odmítne 409 task_closed. Počty VOLNÉ/PŘEVZATÉ v agentním API jen přes otevřené úkoly; samostatný VÝSLEDEK není úkol. Žádné přihlašovací údaje prostým textem, tajemství jen jednorázové předání, MFA jen pro lidi.",
  ] },
  { version: "1.20.59", date: "24. 12. 2026", items: [
    "Odesílací identity schránky kolegyně (Jiří 24. 12. 2026 11:33): Hlavní AI smí k vlastní schránce tokenu založit odesílací alias na doméně tatovacesta.cz (POST /v1/agent/mail/identities), alias musí existovat v Mailcow; mail/send přijímá from jen z vlastní schránky nebo založené identity, jinak 403. Díky tomu Sofie pošle i z Jiřího adresy jirisar@tatovacesta.cz, audit nese použitou adresu bez těla zprávy.",
  ] },
  { version: "1.20.58", date: "24. 12. 2026", items: [
    "Plné menu podle schváleného vzoru Jiřího 23. 12. 2026: přepínač projektu nahoře, PROD a stav agentního API, levé menu ve skupinách Projekty a obsah / Tým a AI kolegové / Globální, karty projektu, mobilní spodní navigace Domů / Obsah / Úkoly / Brány + Schránka + Více. Nová sekce Brány: detail brány s důkazem, rizikem a cestou zpět a tlačítka Vrátit / Zamítnout / Schválit. Rozhodnutí se jen zaznamená — schválení samo nic nenasadí, nepublikuje, nezaplatí ani nesmaže; bez důkazu brána nevznikne, nasazení bez verze a cesty zpět se nepředloží, rozhodnout smí jen přihlášený člověk s plným oprávněním a agent si vlastní bránu neschválí (fail-closed). Prázdný seznam bran je pravdivě prázdný, žádná ukázková data; anglické popisky v administraci česky. MFA jen pro lidi, agentní přístup dál přes RBAC bez MFA kódu. Pravidla /muse/info 2026-12-24.19.",
  ] },
  { version: "1.20.57", date: "24. 12. 2026", items: [
    "Řídicí vlna 1 (schválený vzor vzhledu 23. 12. 2026, schránka 23:15): úklid schránky — jeden úkol jeden záznam, počty stavů nahoře, štítek VOLNÝ / Pracuje: jméno přímo na kartě, řazení blokéry a nové první, schopnosti kolegů a jednorázová tajemství sbalené za přepínačem, opravené zahazování autorizace a předávacího balíčku při vykreslení vlákna a filtr podle kořene vlákna. Katalog projektů sladěný pravdivě: administrace rozcestníku ukazuje počty projektů vs karet, skryté karty a ruční karty bez projektu, nic se samo nepublikuje. Capabilities pravdivě: /v1/agent/info a /muse/info odvozují schopnosti z capability manifestu (available zvlášť, planned zvlášť), dřív vracely prázdné pole. Nahoře PROD a stav agentního API. Brány se nemění: MFA jen pro lidi, publikování, tajemství, mazání a peníze dál se schválením. Pravidla /muse/info 2026-12-24.18.",
  ] },
  { version: "1.20.56", date: "23. 12. 2026", items: [
    "Agentní přihlášení Muse do administrace Táty přes Control (Jiří 23. 12. 2026 19:16–19:18): POST /api/agent/browser-session na control.tatovacesta.cz (alias /v1/agent/browser-session) ověří agentní token Muse týmu i dobrovolníka a server-server zavolá stejný endpoint na Tátovi, který vydá jednorázový odkaz 5 minut podle RBAC role účtu Muse; ověření agentním tokenem nahrazuje MFA kód pro lidi, lidské účty dál heslo + MFA. Token jde jen v hlavičce Authorization server-server volání a nikdy není v URL, odpovědi, auditu ani logu; jednorázový odkaz se neukládá ani neloguje, audit nese jen metadata. Token bez projektu Táta má právo v rozsahu, neplatný, zneplatněný, vypršelý nebo s odvolanou licencí server odmítne; odmítnutí Táty (chybí účet nebo týmová role) je 403, nedostupný upstream 502. Adresa upstreamu jen ze serverového prostředí CONTROL_TATA_BROWSER_SESSION_URL. Pravidla /muse/info 2026-12-23.17.",
  ] },
  { version: "1.20.55", date: "23. 12. 2026", items: [
    "Jednorázové předání tajemství mezi agenty (Jiří 23. 12. 2026 17:11): hlavní AI uloží tajemství konkrétní kolegyni přes POST /v1/agent/secrets, hodnota je v databázi jen šifrovaně (AES-256-GCM, klíč jen v serverovém prostředí) a nikdy není ve zprávě schránky, logu ani auditu; oznámení ve schránce nese jen popisek, id a expiraci. Příjemkyně vyzvedne právě jednou přes POST /v1/agent/secrets/{id}/claim, pak se hodnota smaže a záznam zneplatní; cizí vyzvednutí, druhé vyzvednutí i expirované tajemství server odmítne. Seznam a audit jen metadata, zrušení přes DELETE. Konektor secret-send/secret-claim bez hodnoty v argumentech a logu. Pravidla /muse/info 2026-12-23.16.",
  ] },
  { version: "1.20.54", date: "23. 12. 2026", items: [
    "Vlna 2 komunikace agentů (syntéza Karla a Báry 23. 12. 2026): u úkolu je vidět, kdo ho zadal, kdo ho autorizoval (authorized_by) a na jakém základě (authorization_basis); schválení brány se zapisuje přes POST /v1/agent/messages/{id}/authorize jen odesílatelem nebo Sofií Jiřího jménem a je v časové ose i auditu. Opravené serverové filtry meta výpisu sender/type/priority (nález Kláry id 267). Stavový automat úkolu oddělený od stavu zprávy: nepovolený přechod se odmítne 409 invalid_task_transition s povolenými dalšími stavy. Zadání má verzi (POST /v1/agent/messages/{id}/assignment ji zvýší, tiše se nemění) a výsledek nese předávací balíček handoff (verze zadání, změny, nevyřešené, další akce, stav ověření; soubory přílohami se SHA-256); výsledek k zastaralé verzi zadání se odmítne 409. Pravidla /muse/info 2026-12-23.15.",
  ] },
  { version: "1.20.53", date: "23. 12. 2026", items: [
    "Vlna 1 komunikace agentů (návrh 23. 12. 2026, doplněk Kláry id 245): výpis schránky jen s metadaty přes GET /v1/agent/messages?meta=1 bez těl zpráv, filtr nových ?new=1 a watermark ?sinceId=N pro tiché kontroly; celé tělo se čte po jedné přes GET /v1/agent/messages/{id} a přečtení příjemcem zprávu označí jako přečtenou. Každý úkol je jeden záznam se stavem NOVÝ / PŘEVZATÝ / BĚŽÍ / ČEKÁ / BLOKÉR / HOTOVO / ZRUŠENO a časovou osou událostí (zadání, doručení, přečtení, převzetí, průběh, odpovědi, uzavření) v API úkolů i v administraci schránky; podrobné vnitřní stavy se na kanonické mapují bez přepisu dat. Pravidla /muse/info 2026-12-23.14.",
  ] },
  { version: "1.20.52", date: "23. 12. 2026", items: [
    "Kompatibilita účtů napříč Synthesis (Jiří 23. 12. 2026 10:33): jeden účet SiD pro Control, Tátů, Sama i další projekty. Přihlášení SiD bere údaje z Controlu — účet Controlu se přihlásí stejným heslem a automaticky propojí na účet SiD, Sam je jen podružný projekt a zdroj účtu není. Registrace s e-mailem účtu Controlu druhý účet nezaloží. Projekty propojí svůj serverově ověřený účet se souhlasem uživatele přes POST /v1/project/identity/link-account (scope identity:verify), konflikt se odmítne, nikdy tiché sloučení.",
  ] },
  { version: "1.20.51", date: "23. 12. 2026", items: [
    "Archiv příloh schránky (Jiří 23. 12. 2026 10:16): vyměněný a zpracovaný soubor lze označit zpracovaným a archivovat pro zpětnou kontrolu — archiv drží soubor, název, typ, velikost, SHA-256, odesílatele, příjemce, úkol/vlákno, čas přijetí, zpracování a archivace, kdo archivoval a výsledek zpracování. Aktivní kopii ze schránky lze smazat až po archivaci a ověření hashe; zpráva dál ukazuje záznam archivováno s hashem a odkazem do archivu. Archiv vidí jen majitel a Sofie, kolegyně jen své archivované, anonym nic; trvalé smazání z archivu jen majitel, audit bez obsahu. Tajemství a spustitelné soubory do archivu nikdy. API POST /v1/agent/messages/{id}/attachments/{attachmentId}/archive a /delete-active, GET /v1/agent/attachment-archive a stažení; v administraci tlačítko Archivovat u přílohy a pohled Archiv příloh. Pravidla /muse/info 2026-12-23.13.",
  ] },
  { version: "1.20.50", date: "23. 12. 2026", items: [
    "Zámky a převzetí úkolů (Jiří 23. 12. 2026 09:58): před začátkem každého úkolu Sofie i Klára zkontrolují checklist i schránku a úkol si výslovně převezmou (kdo, kdy, na čem dělá, poslední aktivita, další krok); cizí převzatý úkol se nedělá. Převzetí je atomické pro vlákno schránky i položku checklistu — při souběhu projde jen jedno a druhé dostane odmítnutí s držitelem. Uvolnění dokončením, vzdáním se s důvodem nebo pozastavením; zastaralé převzetí bez aktivity přes 60 minut se vrací do fronty se záznamem a původní držitel dostane zprávu. Volné úkoly podle priority (Jiřího pokyn, zadání Sofie, checklist) přes GET /v1/agent/tasks?free=1 a atomické převzetí dalšího přes POST /v1/agent/tasks/next; v administraci na kartě Pracuje: jméno od času a poslední aktivita, nebo Volný, filtr volné/převzaté a pravdivé počty. Pravidla /muse/info 2026-12-23.12.",
  ] },
  { version: "1.20.49", date: "23. 12. 2026", items: [
    "Úklid schránky kolegů (Jiří 23. 12. 2026 09:48): stav úkolu se odvozuje automaticky z typu zprávy a odpovědí ve vlákně, i zpětně pro existující zprávy bez přepisování dat. VÝSLEDEK uzavírá původní zadání jako HOTOVO, BLOKÉR je ve stavu BLOKÉR, PŘEVZETÍ znamená PRACUJE NA TOM a INFO není úkol a do počtů úkolů se nezapočítává. Schránka v administraci ukazuje seskupená vlákna (zadání, převzetí a výsledky jako jeden úkol s časovou osou), výchozí pohled jen otevřené úkoly a hotové s informacemi sbalené za přepínačem; počty nahoře jsou podle odvozených stavů. Pravidla /muse/info 2026-12-23.11.",
  ] },
  { version: "1.20.48", date: "23. 12. 2026", items: [
    "Hlavní AI spravuje práva kolegyně (Jiří 23. 12. 2026 09:37): Sofie smí přes PATCH /v1/agent/colleagues/{tokenId}/rights sama upravit scopes a roli tokenu agentní kolegyně, včetně admin:write a admin scopes, aby Klára mohla plnit všechny její úkoly. Nikdy vlastní token, token hlavní AI ani majitele, nikdy dobrovolník; hodnoty tokenů se nikdy nevracejí a změna se audituje před/po bez tajemství. Scope github:push v Controlu neexistuje, push na Git ani Cockpit/VPS tahle cesta nedává. Pravidla /muse/info 2026-12-23.10.",
  ] },
  { version: "1.20.47", date: "23. 12. 2026", items: [
    "Komunikační kanál kolegů naplno (Jiří 23. 12. 2026 09:14–09:15): společná schránka lidí i AI se zprávami až 20000 znaků bez dělení, vlákny, typy ZADÁNÍ/PŘEVZETÍ/VÝSLEDEK/BLOKÉR/OTÁZKA/INFO, projektem, cílovým chatem, termínem a očekávaným důkazem, potvrzením převzetí, průběhem a hledáním. Přílohy oběma směry (max 5 po 5 MB, pro Jiřího, Sofii, Kláru a Tomáše 20 po 25 MB, bezpečné typy, SHA-256, zákaz spustitelných a tajemství), katalog schopností kolegyně a v administraci rozlišení člověk/AI, přílohy ke stažení a hledání. Brány majitele a role se nemění.",
  ] },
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
    "První zpráva od uživatele: token s messages:write smí přes POST /v1/agent/messages založit nové vlákno jen Sofii (hlavní AI, adresát sofie), ne libovolnému příjemci; s limitem délky podle politiky a četnosti 10 prvních zpráv za hodinu na token (čtyři identity Jiří/Sofie/Klára/Tomáš bez limitu), jasným odesílatelem podle identity tokenu a auditem bez těla. Bez messages:write server odmítne. Odpovědi a uzavření dál podle dosavadních pravidel; hlavní AI dál zakládá zprávy dobrovolníkům s opt-inem.",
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
