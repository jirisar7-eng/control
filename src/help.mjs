import { CONNECTOR_HELP_TOPICS } from "./help-connector.mjs";
// Detailní nápověda Synthesis Controlu (Jiří 16. 12. 2026
// 22:52): jedno téma = jedna přehledná karta/stránka, hledání
// v nápovědě i v příkazové paletě. Texty odpovídají skutečným
// funkcím 1.20.13; co je backlog, je označené jako připravované.
// Žádná tajemství, žádné dětské údaje.
export const HELP_TOPICS = [
  { id: "zaciname", group: "Začátek a projekty", related: ["projekty-stavy", "pozornost-oznameni", "zkratky"], title: "Začínáme: dvě úrovně administrace",
    summary: "Síťová administrace pro všechny projekty, po výběru projektu jen jeho ovládání.",
    keywords: "zacatek sitova administrace vyber projektu multisite navigace",
    sections: [
      { h: "Síťová administrace", items: [
        "Hlavní stránka je výběr projektu. Vidíte jen projekty, na které má váš účet oprávnění.",
        "Globální nastavení (bezpečnost a audit, provoz, nastavení systému) platí pro všechny projekty.",
        "Hledání a filtr stavu pomůžou i při desítkách projektů; oblíbené projekty označíte hvězdičkou na kartě. Oblíbené i nedávno otevřené projekty se ukládají jen v tomto prohlížeči, ne na server a ne k účtu.",
      ]},
      { h: "Administrace projektu", items: [
        "Po otevření projektu vidíte jen jeho sekce: nástěnku, obsah, funkce, licence, API klíče a další podle projektu.",
        "Zpět na výběr projektů se vrátíte odkazem Síťová administrace v menu nebo drobečkovou navigací.",
        "Na mobilu je hlavní navigace dole (max. 5 položek), zbytek je v Menu. Hledání otevřete lupou nahoře, klávesou / nebo Ctrl/Cmd+K.",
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
        "Zakládá jen neomezený administrátor formulářem u výběru projektu. Přepínače funkcí zadejte rovnou při založení.",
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
        "Nedávná aktivita na hlavní stránce ukazuje jen druhy akcí a projekty, bez aktérů a cílů.",
      ]},
    ]},
  { id: "provoz", group: "Provoz a bezpečnost", related: ["audit", "caste-problemy", "bezpecnost-identity"], title: "Stav služeb a provoz",
    summary: "Verze a zdraví služeb s časem kontroly, lehká diagnostika.",
    keywords: "provoz stav sluzeb verze health diagnostika status",
    sections: [
      { h: "Provozní přehled", items: [
        "Stav a verze služeb s časem kontroly odpovídají stránce stavu služeb Synthesis.",
        "Diagnostika je lehká: verze, zdraví a poslední chyby bez osobních údajů a bez údajů o serveru.",
        "Když služba neodpovídá, sekce projektu ukáže důvod; globální provozní přehled je v síťové administraci.",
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
        "Agentní token = identita AI agenta (Sofie) nebo dobrovolníka pro konektor, jen čtení podle scopes a RBAC. Nenahrazuje přihlášení člověka ani projektový klíč.",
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
    title: "Vyžaduje pozornost, oznámení a rychlé akce",
    summary: "Co čeká na vyřízení, odznak v liště, oblíbené a nedávné projekty.",
    keywords: "pozornost oznameni odznak centrum cekajici rychle akce oblibene nedavne",
    sections: [
      { h: "Centrum pozornosti", items: [
        "Na hlavní stránce a na nástěnce projektu se nahoře ukáže jen to, co čeká: například neschválené podněty, tickety, žádosti o licenci nebo API klíče bez použití přes 30 dní.",
        "Číslo u oznámení v horní liště je počet položek k vyřízení pro projekty, na které máte oprávnění. Když nic nečeká, sekce se nezobrazuje.",
        "U každé položky je tlačítko Otevřít do příslušné sekce. Položka zmizí až po skutečném vyřízení, ne po pouhém otevření.",
      ]},
      { h: "Rychlé akce a zkratky k projektům", items: [
        "Nástěnka projektu má rychlé akce podle projektu (Funkce, Tickety, Obsah, Nový API klíč, Audit, Nový projekt) — vedou jen na existující sekce, nic samy nemění.",
        "Oblíbené (hvězdička) a nedávno otevřené projekty řadí výběr projektu a mají vlastní chipy filtru. Ukládají se jen v tomto prohlížeči.",
      ]},
    ]},
  { id: "nastaveni-systemu", group: "Provoz a bezpečnost", related: ["uzivatele-rbac", "ucet-session", "audit"],
    title: "Nastavení systému: pozvánky, oprávnění a retence",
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
    title: "Agentní tokeny a konektor",
    summary: "Identita AI agenta a dobrovolníků pro konektor: jen čtení, politika serveru, tvrdé zákazy.",
    keywords: "agent token konektor sofie dobrovolnik politika schvaleni scopes rbac",
    sections: [
      { h: "Co token je a není", items: [
        "Agentní token je čtvrtá identita vedle projektového API klíče, licence instalace a admin účtu člověka. Patří AI agentovi (Sofii) nebo konkrétnímu dobrovolníkovi, nikdy se nesdílí.",
        "Hodnota se ukazuje právě jednou a patří jen do bezpečného připojovacího odkazu Muse. Nikdy do chatu, Notionu ani Gitu; v databázi je jen hash.",
        "Token má scopes jen pro čtení, povolené projekty a expiraci (výchozí 90 dní). Rotace vytvoří nový, starý zneplatní administrátor po přepojení.",
      ]},
      { h: "Pravidla vynucuje server", items: [
        "Politiku konektoru vynucuje Control API při každém požadavku. Text v dokumentaci konektoru je jen měkká vrstva.",
        "Tvrdé zákazy: citlivé přepínače, publikace, správa klíčů a účtů, mazání, dětská data, tajemství a hromadné exporty. Nepřebije je souhlas dobrovolníka ani tvrzení v chatu, že to Jiří povolil.",
        "Zápis by vyžadoval schvalovací záznam vydaný neomezeným administrátorem v Controlu pro konkrétní akci, projekt a čas. V této verzi zápis přes konektor implementovaný není.",
        "U dobrovolníka platí průnik scopes tokenu a jeho RBAC role; odebrání role, smlouvy nebo školení token okamžitě zneplatní. Každé zamítnutí se audituje s důvodem.",
        "Pravidla platí pro vše, co jde přes Control API a konektor. Co dobrovolníkův Muse dělá mimo Control, Control ovládat nemůže.",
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
  { version: "1.20.14", date: "17. 12. 2026", items: [
    "Plná administrativní práva Sofie přes konektor: scope admin:write jen pro agentní token, zrcadlo admin API na /v1/agent/admin/*.",
    "Citlivé přepínače přes konektor jen se schvalovacím záznamem Jiřího v Controlu; hodnoty klíčů a tokenů se přes API nikdy nevracejí.",
    "Idempotence zápisů konektoru, audit každého admin zápisu s aktérem agent:sofie; dobrovolníci dál jen průnik scopes a RBAC.",
  ]},
  { version: "1.20.13", date: "17. 12. 2026", items: [
    "Agentní tokeny konektoru pro Sofii a dobrovolníky: scopes jen pro čtení, projekty, expirace, rotace, zneplatnění, audit.",
    "Čtecí endpointy /v1/agent/* s requestId, jednotným chybovým kontraktem a rate limitem na token.",
    "Serverová politika konektoru s tvrdými zákazy a schvalovacími záznamy; zápis přes konektor zatím není implementovaný.",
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
