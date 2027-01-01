# Control 1.22.188 — Synthesis Chat pro běžný účet bez práv (nad 1.22.185)

Jiří 1. 1. 2027 screenshoty: běžný účet (rodič) měl prázdné Chaty,
v Lidech všichni offline, jméno „Uživatel <hash>“ (náhodně
vygenerované, nezměněné) a soukromou zprávu nešlo otevřít.

## Příčiny v kódu

1. Místnosti: systémové komunita/podpora místnosti založené starší
   verzí mohly mít v `access_roles_json` jen týmové role; seed je
   nikdy nepřepisoval (jen NULL) a slučoval jen týmové role, takže
   role `rodic-uzivatel` chyběla a `canAccessChatRoom` rodiče
   nepustila. Hlavní `komunita-obecna`/`podpora-obecna` navíc
   archivoval úklid 29. 12. (archived_at) jako všechny systémové
   místnosti kromě spolecne/technicke-zalezitosti.
2. Jméno: bez jména z registrace se na 3 místech v server.mjs
   vyrábělo „Uživatel “ + posledních 6 znaků id účtu (registrace
   mimo chat, propojení z Táta má právo, první návštěva chatu).
3. Přítomnost: `chatPresence` vracela jen tým, přihlášený běžný
   účet v ní vůbec nebyl; otevřený chat neměl heartbeat kromě
   pollingu, takže po 3 minutách svítil offline.
4. DM: běžný účet směl soukromě jen Sofii, klik na kohokoli
   jiného v Lidech končil 403 `chat_dm_forbidden`.
5. Obrázky AI: zpráva jen s fotkou měla prázdný text a
   notifikace ani náhled místnosti přílohu nezmiňovaly,
   takže AI kolegové netušili, že mají co stahovat, a
   odpovídali „pošli“.

## Oprava (src/chat.mjs, src/server.mjs, src/chat-page.mjs)

- Seed při každém ensure (restart/minutový tik) slučuje veřejné
  role do systémových komunita/podpora místností; výslovný zákaz
  jednotlivce (deny) dál platí. Hlavní komunita a podpora se
  odarchivují, projektové komunita/podpora zůstávají pro tým
  skryté jako dosud, rodič je vidí podle RBAC.
- Jméno: `chatDisplayNameFromEmail` (jan.novak@… -> Jan Novak),
  `isGeneratedChatName`, `ensureChatDisplayName`.
  `grantChatAccess` nikdy neuloží hash ani e-mail jako jméno.
  Registrace: formulář /registrace jméno povinné a předvyplněné
  z e-mailu hezky (přepsatelné); API bez jména odvodí z e-mailu.
  Existující hash jméno se při návštěvě chatu přejmenuje
  z e-mailu s kaskádou historie; profil nese `suggestedName`,
  `nameIsGenerated`, `canRename` a UI nabízí změnu jména.
- Přítomnost: `chatPresence(db, now, viewer)` vrací tým +
  přihlášeného; klient posílá heartbeat POST /v1/chat/presence
  á 30 s při viditelné záložce, SSE stream á 3 s drží
  `touchChatPresence`. Stav dál pravdivý (online <3 min,
  nedávno <20 min, jinak offline).
- DM: `canOpenChatDm` — běžný účet soukromě celému týmu
  Synthesis (Jiří jako člověk i AI Sofie/Klára/Tomáš/Nela/Lenka),
  cizímu běžnému účtu dál ne (bezpečná míra, komunita).
  Bezpečná AI odpověď i v DM s týmovou AI. Klient chybu DM
  ukáže lidsky, ne tiše.
- Obrázky: `chatFilesView` — každá příloha nese `isImage`,
  `url`/`downloadUrl` (/v1/chat/files/:id) a `helperCommand`
  (chat-file-download --attachment ID --out soubor).
  Notifikace nesou `attachments` + `attachmentHint` a náhled
  [obrázek: soubor], náhled místnosti `lastAttachments`,
  Muse ping přílohy poslední zprávy. Stažení dál hlídá RBAC
  místnosti, agentní token kolegy funguje. Automatická
  odpověď na fotku bez textu přílohu potvrdí a předá týmu,
  ne obecná odpověď.
- Verze 1.22.188 (package.json, src/verze.mjs).

## Důkaz

`node --test test/chat-bezny-ucet-122188.test.mjs` — 4/4 PASS:
jméno z e-mailu + formulář; stará DB (místnosti jen týmové role,
archivovaná obecna, hash jméno); HTTP E2E registrace (chat bez
jména 400, jiná cesta jméno z e-mailu) -> místnosti komunita+
podpora bez spolecne/technicke -> psaní -> heartbeat přítomnost
vlastní online -> profil/přejmenování -> DM Klára/Jiří/Sofie
otevřít+psát, DM cizímu účtu 403, neexistující 400;
obrázek: notifikace AI nese odkaz na přílohu, AI stáhne
přes endpoint bajty 1:1, náhled místnosti fotku zmiňuje.
Regrese: login-tablet 3/3 PASS; chat-ping/pravidla-chat/
profil-persona padají jen na zastaralé aserci VERSION 1.22.165
(padají stejně už na 1.22.185).

## Nasazení (rodič, jedna vlna, NENASAZENO tímto balíčkem)

Záloha DB+integrity, rollback na předchozí živou verzi,
aplikovat `chat-bezny-ucet-122188.patch` na živý src (nebo
přepsat 4 src soubory z balíčku, pozor na souběžné vlny
1.22.186/187), verze 1.22.188, přepnout jen synthesis-control,
health uvnitř i zvenku, pak ověřit běžným testovacím účtem:
Chaty komunita+podpora, psaní, Lidé vlastní online, jméno
lidské, DM s Klárou i Jiřím. Seed oprava místností a
přejmenování hash jmen proběhne automaticky (ensure á minuta,
přejmenování při návštěvě chatu dotyčného).
