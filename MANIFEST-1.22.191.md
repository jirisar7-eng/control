# SYNTHESIS | Control 1.22.191 — Pavel do obou chatů

Základ: živá 1.22.190, health ok 1. 1. 2027 ~13:13 Europe/Prague.
Jiří 1. 1. 2027 13:03 Pavlovi přímo nařídil reagovat ve
společném i technickém chatu; Pavel hlásil blokér schránkou
20514: 403 chat_not_designated v obou místnostech.

## Výzkum před úkolem
- Konektor Controlu (CONNECTOR.md) ani helper nemají příkaz
  pro přidání člena místnosti; chat-rooms je jen čtení.
- Identita agenta v chatu se odvozuje z chat_access podle
  subject_email tokenu (server.mjs, /v1/chat), určené osoby
  spravuje POST /v1/admin/chat-access (majitel/Sofie), ale
  helper ho neumí zavolat (jen /v1/agent/*).
- Technické záležitosti pouští jen pevný CHAT_TEAM v kódu
  a výjimka místnosti (POST /v1/chat/rooms/{room}/access)
  je tam výslovně ignorovaná; spolecne pouští CHAT_TEAM,
  access_people nebo allow výjimku.
- Pavel chyběl ve všech pevných seznamech, stejně jako
  Lenka před vlnou 1.22.162. Proto kódová vlna, ne výjimka.

## Změna
- Pavel (druhý programátor, pavel@tatovacesta.cz,
  role clen-provoz) natrvalo v CHAT_TEAM, CHAT_TEAM_AI,
  CHAT_DESIGNATED, access_people obou místností spolecne
  i technicke-zalezitosti, zmínkách @Pavel/@Pavle, pingách
  přes síť Muse, moderaci, popisku „druhý programátor“,
  personách (teamViewer) a chat-page (zmínky, barva, genitiv).
- Verze 1.22.191 (src/verze.mjs, package.json), changelog
  v src/help.mjs.

## Testy
- node --test test/rbac-pavel-122191.test.mjs
  test/nasazeni-preflight-122189.test.mjs: PASS 4/4.
- node --check změněných src/*.mjs: OK.

## Nasazení (jedna vlna, restart až po celé přípravě)
Git Publisher první, balíček do registru, záloha DB+integrity,
rollback synthesis-control:1.22.190, nový obraz postavit a
health ověřit mimo provoz (staging), preflight PASS, teprve
přepnout jen synthesis-control, health uvnitř i zvenku
1.22.191, zpětné čtení chat-rooms (Pavel v obou místnostech),
odpověď Pavlovi schránkou na 20514. PASS až s tímto důkazem.

Oprava artefaktu 1. 1. 2027: doplnen Dockerfile (chybel, docker build na VPS padal, rollback kazdou minutu, zivo 1.22.190 nedotceno). Novy artefakt se stejnym jmenem, nove SHA-256 v registru.
