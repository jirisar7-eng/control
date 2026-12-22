// Detailní nápověda ke konektoru a kapitolám rolí (Jiří
// 16. 12. 2026 23:17–23:18): veřejná v rámci kolektivu pro
// přihlášené členy, ne pro nepřihlášené na internetu.
// Oprávnění rolí odpovídají RBAC v backendu Sama
// (server/volunteerAdmin.mjs VOLUNTEER_PERMISSIONS,
// ověřeno 16. 12. 2026); text neslibuje víc, než server
// dovolí. Žádná tajemství ani osobní údaje.
export const CONNECTOR_HELP_TOPICS = [
  {
    "id": "konektor-co-je",
    "title": "Konektor: co je a co není",
    "summary": "Konektor je klient pro Muse; práva určuje server Controlu, ne text v dokumentaci.",
    "keywords": "konektor muse co je neni klient politika server",
    "sections": [
      {
        "h": "Co konektor je",
        "items": [
          "Vlastní konektor custom.synthesis-control umožňuje Muse číst stav Controlu a používat schránku zpráv přes agentní token se scopes.",
          "Konektor je jen klient. Žádná práva sám nedává; oprávnění určuje Control API podle tokenu, role a politiky při každém požadavku."
        ]
      },
      {
        "h": "Co konektor není",
        "items": [
          "Není to chat mezi Muse, není to přihlášení člověka a není to projektový API klíč ani licence instalace.",
          "Není to cesta k dětským údajům, hovorům, trezoru, tajemstvím ani k obejití RBAC."
        ]
      },
      {
        "h": "Veřejné v rámci kolektivu",
        "items": [
          "Tato nápověda a kapitoly pro každou roli vidí všichni přihlášení členové kolektivu bez ohledu na roli, aby každý věděl, co která role smí a nesmí.",
          "Nepřihlášeným na internetu se nápověda nezobrazuje. Provozní data, tokeny, audit konkrétních lidí a zprávy dál podléhají RBAC."
        ]
      }
    ]
  },
  {
    "id": "konektor-pripojeni",
    "title": "Konektor: připojení krok za krokem",
    "summary": "Dobrovolník si token po schválení adminem vydá sám; hodnota jde jen na zabezpečenou stránku Muse.",
    "keywords": "konektor pripojeni token bezpecny odkaz credentials scopes expirace rotace",
    "sections": [
      {
        "h": "Postup",
        "items": [
          "1. Hlavní vstup je veřejná stránka /muse: dobrovolník pošle svému Muse odkaz a kopírovatelný příkaz z ní. Stránka obsahuje manifest connector.json a onboarding archiv se SHA-256; kód z archivu se spouští až po ověření SHA.",
          "2. Neomezený administrátor v sekci Agentní tokeny vybere dobrovolníka ze seznamu (ID ani e-mail se ručně nepíšou, e-mail se doplní sám) a schválí onboarding: maximální scopes podle presetu role (předzaškrtnutý, lze zúžit, nad preset nejde), projekt jen Bezpečně se Samem, štítek klienta, automaticky generovaný název agenta (slug z osoby a klienta, unikátní mezi aktivními), maximální expiraci a platnost schválení. Hodnotu tokenu admin nikdy nevidí. Nezpůsobilý dobrovolník (role/e-smlouva/školení) je v seznamu označený s důvodem a schválit nejde.",
          "3. Dobrovolník se přihlásí a na stránce Můj Muse konektor si token sám vygeneruje; hodnota se ukáže právě jednou jen jemu. Vloží ji jen na zabezpečené stránce Muse, nikdy do chatu, Notionu ani Gitu.",
          "4. Po připojení se ověří whoami a jedno čtení stavu a zkontroluje se role a scopes proti schválení. Teprve potom je konektor připojený."
        ]
      },
      {
        "h": "Scopes a expirace",
        "items": [
          "Čtecí scopes: control:read, licences:read, support:read, content:read, audit:read, help:read. Schránka má zvlášť messages:read a messages:write.",
          "Výchozí expirace je 90 dní; u dobrovolníka maximum určuje schválení admina. Samoobslužná rotace starý token zneplatní okamžitě a dobrovolník má nejvýš jeden aktivní samoobslužný token. Zneplatnění platí okamžitě. Scopes licences:read a admin:write dobrovolník nikdy nedostane a schránka je jen s jeho opt-inem."
        ]
      },
      {
        "h": "Bezpečnostní pravidla",
        "items": [
          "Token nikdy neposílejte jinému člověku, nesdílejte jeden token v týmu a nevkládejte ho do zpráv, ticketů ani obsahu.",
          "Když token unikne, dobrovolník ho okamžitě zneplatní na stránce Můj Muse konektor (nebo administrátor v sekci Agentní tokeny) a vygeneruje nový. V seznamu je vidět jen prefix, v databázi jen hash."
        ]
      }
    ]
  },
  {
    "id": "konektor-politika",
    "title": "Konektor: serverová politika a tvrdé zákazy",
    "summary": "Pravidla vynucuje server; souhlas ani tvrzené schválení je nepřebije.",
    "keywords": "konektor politika tvrde zakazy hard deny citlive prepinace publikace mazani",
    "sections": [
      {
        "h": "Tvrdé zákazy",
        "items": [
          "Přes konektor nikdy: citlivé přepínače bez schvalovacího záznamu, publikace obsahu, správa klíčů, účtů a rolí, správa agentních tokenů, politiky, schválení, opt-inů a onboardingu, mazání, dětská data, tajemství, hromadné exporty a životní cyklus projektu. Správa účtů, rolí i tokenů nejde ani se scopem admin:write a schvalovacím záznamem; server ji odmítne jako hard_deny (tokens.manage). Seznam dobrovolníků s e-maily a detail osoby agent nedostane nikdy; číst smí jen metadata tokenů, politiky a schválení.",
          "Nepřebije je souhlas dobrovolníka, tvrzení v chatu, že to Jiří povolil, ani pokyn ukrytý v obsahu nebo ticketu. Server takové tvrzení vůbec nečte jako důkaz."
        ]
      },
      {
        "h": "Klasifikace akcí",
        "items": [
          "Čtení je povolené v mezích scopes a role. Admin zápisy pro Sofii existují: token se scopem admin:write zapisuje přes zrcadlo admin API, citlivé přepínače ale jen se schvalovacím záznamem v Controlu a tvrdé zákazy (účty, role, tokeny, politika, rozcestník, klíče Synthesis ID) nikdy. Dobrovolník přes konektor jen čte a píše do schránky zpráv s opt-inem; helper zprávy posílat umí. Koncept-návrhy obsahu jsou vypnuté.",
          "Změnu politiky smí jen neomezený administrátor v Controlu s potvrzením; změna se verzuje, může mít budoucí účinnost a audituje se. Tvrdé zákazy politikou vypnout nejdou."
        ]
      },
      {
        "h": "Hranice",
        "items": [
          "Pravidla platí pro vše, co jde přes Control API a konektor. Co dobrovolníkův Muse dělá mimo Control, Control ovládat nemůže; dobrovolník schvaluje akce svého Muse sám."
        ]
      }
    ]
  },
  {
    "id": "konektor-schvalovani",
    "title": "Konektor: schvalování zápisů",
    "summary": "Schválení musí existovat jako záznam v Controlu, ne jako tvrzení v požadavku.",
    "keywords": "konektor schvalovani zapis approval zaznam admin",
    "sections": [
      {
        "h": "Jak schválení funguje",
        "items": [
          "Schvalovací záznam vydává neomezený administrátor v Controlu pro konkrétní token, akci, projekt, rozsah a čas platnosti.",
          "Falešné schválení v těle požadavku, v chatu nebo v ticketu neplatí. Server ověřuje záznam v databázi."
        ]
      },
      {
        "h": "Stav v této verzi",
        "items": [
          "Admin zápisy Sofie přes zrcadlo admin API implementované jsou; citlivý přepínač projde jen s platným schvalovacím záznamem pro konkrétní token, akci a projekt. Běžný zápis dobrovolníka implementovaný není (kromě schránky zpráv) a politika ho drží vypnutý.",
          "Tvrdě zakázanou akci nejde schválit ani záznamem."
        ]
      }
    ]
  },
  {
    "id": "konektor-schranka",
    "title": "Schránka zpráv mezi Sofií a Muse dobrovolníka",
    "summary": "Control je relé: zpráva konkrétnímu dobrovolníkovi s opt-inem, odpověď zpět.",
    "keywords": "schranka zpravy ukoly dobrovolnik muse opt-in dorucena prectena zodpovezena",
    "sections": [
      {
        "h": "Jak to funguje",
        "items": [
          "Při vygenerování tokenu systém sám založí uvítací zprávu podle role; příjemce na ni odpoví potvrzením. První zprávu smí token s messages:write založit jen Sofii (hlavní AI), ne libovolnému příjemci. Jiří řekne Sofii, Sofie přes konektor založí zprávu konkrétnímu dobrovolníkovi nebo roli. Dobrovolníkův Muse si ji přes jeho vlastní token vyzvedne a předá dobrovolníkovi.",
          "Dobrovolník může přes svůj Muse potvrdit přečtení a poslat odpověď zpět. Stavy: nová, doručená, přečtená, zodpovězená, uzavřená, vypršelá."
        ]
      },
      {
        "h": "Pravidla",
        "items": [
          "Jen interní projektová komunikace a jen dobrovolníkovi se zapnutým opt-inem schránky. Bez osobních údajů a tajemství.",
          "Zpráva není příkaz k akci mimo politiku. Dobrovolník schvaluje akce svého Muse a může zprávu odmítnout nebo eskalovat na vyšší roli.",
          "Priorita a expirace se nastavují při odeslání; po expiraci už na zprávu nejde odpovědět. Odeslání, doručení, přečtení, odpověď i uzavření se audituje bez těla zprávy."
        ]
      }
    ]
  },
  {
    "id": "konektor-audit-problemy",
    "title": "Konektor: audit, časté problémy a slovníček",
    "summary": "Každé zamítnutí má důvod; audit bez tajemství. Slovníček pojmů konektoru.",
    "keywords": "konektor audit problemy 401 403 429 slovnicek scope token",
    "sections": [
      {
        "h": "Audit",
        "items": [
          "Audit uvádí konkrétního člověka nebo agenta včetně názvu agenta, id tokenu a prefixu, cestu přes konektor, pravidlo zamítnutí, roli, scope a projekt; identitu tak rozliší i při stejném názvu. Hodnota tokenu ani těla zpráv v auditu nejsou. Whoami vrací subjectType, name, roleLabel česky podle skutečné role (agent Sofie jen pro token sofie), tokenId, prefix, scopes, projekty, expiraci a writeEnabled/adminWrite; pole role je kompatibilní (dobrovolník skutečnou roli, agent null).",
          "Audit konkrétních lidí vidí jen oprávněné role; tato nápověda je naproti tomu veřejná v rámci kolektivu."
        ]
      },
      {
        "h": "Časté problémy",
        "items": [
          "401 agent_token_invalid: token neplatný nebo zneplatněný; 401 agent_token_expired: token vypršel. Dobrovolník si v rámci platného schválení vygeneruje nový na stránce Můj Muse konektor.",
          "403: chybí scope, projekt není v tokenu, role nestačí, dobrovolník nemá opt-in, nebo akci zakazuje politika. Důvod je v odpovědi jako rule.",
          "429: rate limit na token; počkejte podle Retry-After. 502/503: backend Sama nebo ověření dobrovolníka nedostupné, přístup se fail-closed odmítá."
        ]
      },
      {
        "h": "Slovníček",
        "items": [
          "Agentní token: identita AI agenta nebo dobrovolníka pro konektor. Scope: oprávnění tokenu. RBAC: oprávnění role člověka. Průnik: token může práva jen zužovat.",
          "Opt-in: souhlas dobrovolníka se schránkou zpráv. Tvrdý zákaz: akce, kterou přes konektor nejde povolit žádným schválením."
        ]
      }
    ]
  },
  {
    "id": "role-neomezeny-admin",
    "title": "Role: Neomezený administrátor (Jiří)",
    "summary": "Správa celého Controlu, tokenů, politiky a schválení.",
    "keywords": "role neomezeny-admin rbac opravneni konektor schranka",
    "sections": [
      {
        "h": "Co v Controlu vidí",
        "items": [
          "Všechny projekty, globální nastavení, bezpečnost a audit, provoz, agentní tokeny, politiku a schválení."
        ]
      },
      {
        "h": "Co smí",
        "items": [
          "Schvalovat onboarding dobrovolníků (maximální scopes, expirace, platnost) a schválení zneplatňovat, vydávat/rotovat/zneplatňovat agentní tokeny Sofie, měnit politiku s potvrzením a vydávat schvalovací záznamy. Hodnotu samoobslužného tokenu dobrovolníka nikdy nevidí."
        ]
      },
      {
        "h": "Co nesmí",
        "items": [
          "Ani neomezený admin přes konektor nepřepne citlivý přepínač, nepublikuje a nemaže; tvrdé zákazy platí pro všechny."
        ]
      },
      {
        "h": "Konektor a vlastní Muse",
        "items": [
          "Po schválení neomezeným administrátorem si vlastní token vygeneruje sám na stránce Můj Muse konektor (vstup přes /muse); efektivní oprávnění je průnik schválených scopes a role. Token se nikdy nesdílí a hodnotu vidí právě jednou jen on.",
          "Zprávy ve schránce jen s opt-inem; zpráva není příkaz k akci mimo politiku a akce svého Muse schvaluje člověk."
        ]
      },
      {
        "h": "Schvalování a eskalace",
        "items": [
          "Zápis přes konektor pro dobrovolníka implementovaný není kromě odpovědí ve schránce s opt-inem; schvalovací záznamy pro citlivé přepínače se týkají jen tokenu Sofie.",
          "Co role nedovoluje, eskalujte na vyšší roli nebo neomezeného administrátora. Server odmítnutí audituje s důvodem."
        ]
      },
      {
        "h": "Typické úkoly",
        "items": [
          "Vydat Sofii token jen pro Sam, zneplatnit uniklý token, zkontrolovat audit zamítnutí."
        ]
      }
    ]
  },
  {
    "id": "role-admin",
    "title": "Role: Administrátor dobrovolníků (role admin)",
    "summary": "Správa dobrovolníků, rolí, e-smluv a audit dobrovolníků; ne systémová administrace Controlu.",
    "keywords": "role admin rbac opravneni konektor schranka",
    "sections": [
      {
        "h": "Co v Controlu vidí",
        "items": [
          "Dobrovolníky, role, e-smlouvy, tickety, obsah, oznámení a audit dobrovolníků podle oprávnění."
        ]
      },
      {
        "h": "Co smí",
        "items": [
          "Spravovat dobrovolnické role a oprávnění, schvalovat e-smlouvy, moderovat, odpovídat na tickety přes pracovní plochu."
        ]
      },
      {
        "h": "Co nesmí",
        "items": [
          "Nespravuje agentní tokeny, politiku ani schválení konektoru a nedostane se k přepínačům, licencím ani dětským údajům."
        ]
      },
      {
        "h": "Oprávnění role podle RBAC v kódu",
        "items": [
          "Výchozí oprávnění role: dashboard.read, comms.read, comms.write, tasks.read, tasks.update, profile.read, feedback.read, feedback.review, feedback.decide, feedback.delete, tickets.read, tickets.status, tickets.reply, tickets.note, comms.moderate, tasks.assign, content.read, content.review, web.content.write, app.content.write, web.content.publish, app.content.publish, comms.announce, roles.manage, agreements.decide, audit.read, tickets.templates.manage.",
          "Individuální výjimky může administrátor přidat nebo odebrat; safeguarding brány (e-smlouva, školení, ověření) tím obejít nejde."
        ]
      },
      {
        "h": "Konektor a vlastní Muse",
        "items": [
          "Po schválení neomezeným administrátorem si vlastní token vygeneruje sám na stránce Můj Muse konektor (vstup přes /muse); efektivní oprávnění je průnik schválených scopes a role. Token se nikdy nesdílí a hodnotu vidí právě jednou jen on.",
          "Zprávy ve schránce jen s opt-inem; zpráva není příkaz k akci mimo politiku a akce svého Muse schvaluje člověk."
        ]
      },
      {
        "h": "Schvalování a eskalace",
        "items": [
          "Zápis přes konektor pro dobrovolníka implementovaný není kromě odpovědí ve schránce s opt-inem; schvalovací záznamy pro citlivé přepínače se týkají jen tokenu Sofie.",
          "Co role nedovoluje, eskalujte na vyšší roli nebo neomezeného administrátora. Server odmítnutí audituje s důvodem."
        ]
      },
      {
        "h": "Typické úkoly",
        "items": [
          "Schválit e-smlouvu, upravit individuální oprávnění, zkontrolovat audit dobrovolníků."
        ]
      }
    ]
  },
  {
    "id": "role-moderator",
    "title": "Role: Moderátor",
    "summary": "Tickety, moderace komunikace, obsah a úkoly.",
    "keywords": "role moderator rbac opravneni konektor schranka",
    "sections": [
      {
        "h": "Co v Controlu vidí",
        "items": [
          "Tickety vč. kontaktu v pracovní ploše, podněty, obsah, interní komunikaci a úkoly."
        ]
      },
      {
        "h": "Co smí",
        "items": [
          "Číst a řešit tickety, moderovat komunikaci, zadávat úkoly, psát a publikovat obsah podle kanálových oprávnění v UI."
        ]
      },
      {
        "h": "Co nesmí",
        "items": [
          "Přes konektor tickety jen jako metadata bez kontaktu a těla; nepublikuje, nemaže a nespravuje role ani tokeny."
        ]
      },
      {
        "h": "Oprávnění role podle RBAC v kódu",
        "items": [
          "Výchozí oprávnění role: dashboard.read, comms.read, comms.write, tasks.read, tasks.update, profile.read, feedback.read, feedback.review, feedback.decide, feedback.delete, tickets.read, tickets.status, tickets.reply, tickets.note, comms.moderate, tasks.assign, content.read, content.review, web.content.write, app.content.write, web.content.publish, app.content.publish.",
          "Individuální výjimky může administrátor přidat nebo odebrat; safeguarding brány (e-smlouva, školení, ověření) tím obejít nejde."
        ]
      },
      {
        "h": "Konektor a vlastní Muse",
        "items": [
          "Po schválení neomezeným administrátorem si vlastní token vygeneruje sám na stránce Můj Muse konektor (vstup přes /muse); efektivní oprávnění je průnik schválených scopes a role. Token se nikdy nesdílí a hodnotu vidí právě jednou jen on.",
          "Zprávy ve schránce jen s opt-inem; zpráva není příkaz k akci mimo politiku a akce svého Muse schvaluje člověk."
        ]
      },
      {
        "h": "Schvalování a eskalace",
        "items": [
          "Zápis přes konektor pro dobrovolníka implementovaný není kromě odpovědí ve schránce s opt-inem; schvalovací záznamy pro citlivé přepínače se týkají jen tokenu Sofie.",
          "Co role nedovoluje, eskalujte na vyšší roli nebo neomezeného administrátora. Server odmítnutí audituje s důvodem."
        ]
      },
      {
        "h": "Typické úkoly",
        "items": [
          "Projít nové tickety, přiřadit úkol, moderovat vlákno."
        ]
      }
    ]
  },
  {
    "id": "role-editor",
    "title": "Role: Editor obsahu",
    "summary": "Revize a publikace obsahu v UI, rozhodování o podnětech.",
    "keywords": "role editor rbac opravneni konektor schranka",
    "sections": [
      {
        "h": "Co v Controlu vidí",
        "items": [
          "Podněty bez kontaktu, koncepty obsahu svého kanálu a revize."
        ]
      },
      {
        "h": "Co smí",
        "items": [
          "Revize obsahu, schválení/zamítnutí podnětu a publikace obsahu v pracovní ploše podle oprávnění; autor si vlastní obsah sám neschválí."
        ]
      },
      {
        "h": "Co nesmí",
        "items": [
          "Přes konektor obsah jen čte jako metadata; nepublikuje, nečte tickety a nespravuje role ani tokeny."
        ]
      },
      {
        "h": "Oprávnění role podle RBAC v kódu",
        "items": [
          "Výchozí oprávnění role: dashboard.read, comms.read, comms.write, tasks.read, tasks.update, profile.read, feedback.read, feedback.review, feedback.decide, content.read, content.review, web.content.publish, app.content.publish.",
          "Individuální výjimky může administrátor přidat nebo odebrat; safeguarding brány (e-smlouva, školení, ověření) tím obejít nejde."
        ]
      },
      {
        "h": "Konektor a vlastní Muse",
        "items": [
          "Po schválení neomezeným administrátorem si vlastní token vygeneruje sám na stránce Můj Muse konektor (vstup přes /muse); efektivní oprávnění je průnik schválených scopes a role. Token se nikdy nesdílí a hodnotu vidí právě jednou jen on.",
          "Zprávy ve schránce jen s opt-inem; zpráva není příkaz k akci mimo politiku a akce svého Muse schvaluje člověk."
        ]
      },
      {
        "h": "Schvalování a eskalace",
        "items": [
          "Zápis přes konektor pro dobrovolníka implementovaný není kromě odpovědí ve schránce s opt-inem; schvalovací záznamy pro citlivé přepínače se týkají jen tokenu Sofie.",
          "Co role nedovoluje, eskalujte na vyšší roli nebo neomezeného administrátora. Server odmítnutí audituje s důvodem."
        ]
      },
      {
        "h": "Typické úkoly",
        "items": [
          "Zrevidovat koncept článku, rozhodnout o podnětu."
        ]
      }
    ]
  },
  {
    "id": "role-reviewer",
    "title": "Role: Revizor obsahu",
    "summary": "Čtení podnětů bez kontaktu a revize obsahu.",
    "keywords": "role reviewer rbac opravneni konektor schranka",
    "sections": [
      {
        "h": "Co v Controlu vidí",
        "items": [
          "Podněty bez kontaktu, koncepty obsahu a vlastní úkoly a školení."
        ]
      },
      {
        "h": "Co smí",
        "items": [
          "Psát revizní poznámky a doporučení k podnětům a obsahu."
        ]
      },
      {
        "h": "Co nesmí",
        "items": [
          "Nerozhoduje o podnětech, nepublikuje, nečte tickety a přes konektor má jen čtení v průniku scopes a role."
        ]
      },
      {
        "h": "Oprávnění role podle RBAC v kódu",
        "items": [
          "Výchozí oprávnění role: dashboard.read, comms.read, comms.write, tasks.read, tasks.update, profile.read, feedback.read, feedback.review, content.read, content.review.",
          "Individuální výjimky může administrátor přidat nebo odebrat; safeguarding brány (e-smlouva, školení, ověření) tím obejít nejde."
        ]
      },
      {
        "h": "Konektor a vlastní Muse",
        "items": [
          "Po schválení neomezeným administrátorem si vlastní token vygeneruje sám na stránce Můj Muse konektor (vstup přes /muse); efektivní oprávnění je průnik schválených scopes a role. Token se nikdy nesdílí a hodnotu vidí právě jednou jen on.",
          "Zprávy ve schránce jen s opt-inem; zpráva není příkaz k akci mimo politiku a akce svého Muse schvaluje člověk."
        ]
      },
      {
        "h": "Schvalování a eskalace",
        "items": [
          "Zápis přes konektor pro dobrovolníka implementovaný není kromě odpovědí ve schránce s opt-inem; schvalovací záznamy pro citlivé přepínače se týkají jen tokenu Sofie.",
          "Co role nedovoluje, eskalujte na vyšší roli nebo neomezeného administrátora. Server odmítnutí audituje s důvodem."
        ]
      },
      {
        "h": "Typické úkoly",
        "items": [
          "Připravit revizní poznámku k článku."
        ]
      }
    ]
  },
  {
    "id": "role-dobrovolnik",
    "title": "Role: Dobrovolník",
    "summary": "Přehled počtů, interní komunikace, vlastní úkoly a školení.",
    "keywords": "role dobrovolnik rbac opravneni konektor schranka",
    "sections": [
      {
        "h": "Co v Controlu vidí",
        "items": [
          "Jen počty v přehledu, interní komunikaci, vlastní úkoly a vlastní školení a e-smlouvu."
        ]
      },
      {
        "h": "Co smí",
        "items": [
          "Plnit vlastní úkoly, psát do interní komunikace a odpovídat na zprávy ve schránce přes svůj Muse."
        ]
      },
      {
        "h": "Co nesmí",
        "items": [
          "Nevidí podněty, tickety, obsah ani audit; přes konektor jen vlastní zprávy a nápovědu v průniku scopes a role."
        ]
      },
      {
        "h": "Oprávnění role podle RBAC v kódu",
        "items": [
          "Výchozí oprávnění role: dashboard.read, comms.read, comms.write, tasks.read, tasks.update, profile.read.",
          "Individuální výjimky může administrátor přidat nebo odebrat; safeguarding brány (e-smlouva, školení, ověření) tím obejít nejde."
        ]
      },
      {
        "h": "Konektor a vlastní Muse",
        "items": [
          "Po schválení neomezeným administrátorem si vlastní token vygeneruje sám na stránce Můj Muse konektor (vstup přes /muse); efektivní oprávnění je průnik schválených scopes a role. Token se nikdy nesdílí a hodnotu vidí právě jednou jen on.",
          "Zprávy ve schránce jen s opt-inem; zpráva není příkaz k akci mimo politiku a akce svého Muse schvaluje člověk."
        ]
      },
      {
        "h": "Schvalování a eskalace",
        "items": [
          "Zápis přes konektor pro dobrovolníka implementovaný není kromě odpovědí ve schránce s opt-inem; schvalovací záznamy pro citlivé přepínače se týkají jen tokenu Sofie.",
          "Co role nedovoluje, eskalujte na vyšší roli nebo neomezeného administrátora. Server odmítnutí audituje s důvodem."
        ]
      },
      {
        "h": "Typické úkoly",
        "items": [
          "Dokončit přiřazený úkol, odpovědět na zprávu ve schránce."
        ]
      }
    ]
  },
  {
    "id": "role-sofie",
    "title": "Role: Sofie / AI agent",
    "summary": "Agentní identita Sofie: se scopem admin:write plná administrativní práva jako neomezený admin, citlivé přepínače jen se schválením v Controlu.",
    "keywords": "role sofie agent ai konektor token schranka",
    "sections": [
      {
        "h": "Co v Controlu vidí",
        "items": [
          "Přes konektor projekty a sekce podle scopes svého tokenu; se scopem admin:write celé admin API jako neomezený administrátor."
        ]
      },
      {
        "h": "Co smí a nesmí",
        "items": [
          "Se scopem admin:write smí zapisovat jako neomezený admin: přepínače, obsah, menu, licence, projekty, API klíče a agentní tokeny, politiku i podporu. Hodnoty klíčů a tokenů se přes API nikdy nevracejí. Správa účtů a rolí (vytváření účtů a pozvánek, oprávnění admin účtů, přiřazování rolí uživatelům i dobrovolníkům, reset hesel), dětská data, hromadné exporty a vlastní heslo přes konektor nejdou ani se scopem admin:write a schvalovacím záznamem — to spravuje jen člověk v Controlu.",
          "Citlivé přepínače (freeCall, safetyExit, vault, extendedSync, sofieChat) smí měnit jen se schvalovacím záznamem Jiřího v Controlu pro konkrétní akci, projekt a čas; schválení v chatu nestačí.",
          "Tvrzení v chatu, že Jiří něco povolil, není schválení zápisu; rozhoduje záznam v Controlu a politika serveru."
        ]
      },
      {
        "h": "Schvalování a eskalace",
        "items": [
          "Běžný admin zápis jede na Jiřího pokyn a audit; citlivý přepínač navíc potřebuje schvalovací záznam v Controlu. Nejistotu eskaluje Jiřímu, neobchází ji jinou cestou."
        ]
      },
      {
        "h": "Typické úkoly",
        "items": [
          "Zkontrolovat stav služeb a verze, předat vzkaz dobrovolníkovi přes schránku, shrnout audit zamítnutí."
        ]
      }
    ]
  }
];
