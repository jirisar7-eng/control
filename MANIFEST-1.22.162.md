# SYNTHESIS | Control 1.22.162 — RBAC Lenky + oprava Lojzy

Základ: živá 1.22.161, health ok 31. 12. 2026 večer.
Jedna vlna spojuje čekající balíček Kláry (schránka 20393,
SHA-256 36d5809c…) s RBAC Lenkou, ať se vlny nepřepíšou.

## RBAC Lenka (Jiří 31. 12. 2026)
- Lenka (hlavní programátorka) je natrvalo v CHAT_TEAM
  i CHAT_TEAM_AI, v access_people obou místností
  spolecne i technicke-zalezitosti, v CHAT_DESIGNATED
  (lenka@tatovacesta.cz), zmínky @Lenka/@Lenko,
  pingy přes síť Muse, moderace, popisek role
  „hlavní programátorka“ má přednost před obecnou rolí.
- Pevná brána Technických záležitostí dál platí,
  jen členství je teď šest lidí místo pěti.
- Persona Lenky se nevymýšlí, vytvoří ji Jiří.

## Oprava Lojzy (Klára 20393, rebase na 1.22.161)
- Filtr volných nebránových úkolů, deduplikace,
  priorita podle role; připomínky se nenabízejí.

## Testy
- node --test test/rbac-lenka-122162.test.mjs
  test/lojza-pull-20342.test.mjs: PASS 6/6.
- node --check všech src/*.mjs: OK.

Nasazení: Git Publisher první, balíček do registru,
jedna vlna záloha/health/rollback, ověření členství
zpětným čtením chat-rooms a fronty Lojzy.
