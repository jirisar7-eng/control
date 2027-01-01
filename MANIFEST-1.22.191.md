# Control 1.22.191 — SiD limity, ceník a brána

Jiří 1. 1. 2027 13:22 Europe/Prague: „Zdarma v základu pro
větší množství firemní účely už zdarma ne.“

## Výzkum

- Microsoft Entra External ID: prvních 50 000 MAU zdarma, potom
  0,03 USD/MAU; prémiové doplňky bez free tieru.
  https://azure.microsoft.com/en-us/pricing/details/microsoft-entra-external-id/
- Clerk: Hobby zdarma do 50 000 MRU, Pro 25 USD/měsíc,
  Business 300 USD/měsíc, B2B organizace a SSO jako placené
  doplňky. https://clerk.com/pricing
- Auth0: Free do 25 000 MAU, placené B2C od 35 USD a B2B od
  150 USD měsíčně; firemní funkce a organizace jsou hlavní
  placená brána.
- Pro SiD zvolen menší český základ, protože provoz běží na
  vlastním VPS a Jiří chce větší množství i firmy zpoplatnit.

## Ceník a limity

Ceny bez DPH, ročně 10 měsíčních plateb. Limity na vlastníka
a kalendářní měsíc, MAU = unikátní aktivní uživatelé.

| Plán | Cena | Aplikace | MAU/měsíc | Přihlášení/měsíc | Firemní |
|---|---:|---:|---:|---:|---|
| Základ zdarma | 0 Kč | 3 | 1 000 | 5 000 | ne |
| Plus | 249 Kč/měsíc, 2 490 Kč/rok | 10 | 10 000 | 50 000 | ne, vlastní logo ano |
| Firma | 999 Kč/měsíc, 9 990 Kč/rok | 50 | 100 000 | 500 000 | ano |
| Enterprise | dohodou | 500 | 1 000 000 | 5 000 000 | ano |

## Brána

- Předplatné vlastníka v `sid_developer_subscriptions`, klient
  má `use_type=personal|company`; první strany Synthesis jsou
  `internal` bez limitů.
- Vytvoření aplikace nad limit, firemní použití bez plánu
  Firma/Enterprise a vlastní logo bez Plus vrací HTTP 402
  `upgrade_required` s důvodem, limity, využitím a odkazem na
  ceník.
- Authorize před vydáním kódu kontroluje firemní plán, měsíční
  přihlášení a nové MAU. Úspěšná přihlášení i platné nevyužité
  kódy se počítají jako rezervace proti souběžnému překročení.
  Už započítaný uživatel měsíce MAU limitem nepadá.
- Token endpoint znovu kontroluje firemní plán, kdyby předplatné
  mezitím vypršelo.
- Vypršelé předplatné padá zpět na Základ zdarma; existující
  aplikace se nemažou, jen nejde přidávat a přihlašovat nad limit.
- Veřejný ceník `GET /v1/sid/developers/pricing`, využití
  `GET /v1/sid/developers/billing`, objednávka
  `POST /v1/sid/developers/billing/checkout`.
- Checkout založí objednávku `awaiting_payment`; když je
  nastavené env `SID_BILLING_CHECKOUT_URL` s `{checkoutId}`,
  `{plan}`, `{amountCzk}`, vrátí platební bránu. Bez ní poctivě
  řekne, že brána není napojená a plán aktivuje správce po
  úhradě. Potvrzení `POST /v1/sid/developers/billing/confirm`
  vyžaduje admin autentizaci Jiřího/Sofie, nikdy samoobsluhu.
- Dokumentace `/sid-prihlaseni#cenik` a konzole
  `/sid-konzole#cenik`: tabulka ceníku, aktuální využití,
  varování od 80 %, objednávka Plus/Firma, volba osobní/firemní
  použití při aktivaci i ručním klientovi.

## Důkaz

`node --test test/sid-limity-122191.test.mjs
test/sid-oidc-122190.test.mjs
test/nasazeni-preflight-122189.test.mjs` — 5/5 PASS:
ceník, firemní aktivace zdarma 402, 3 aplikace zdarma a čtvrtá
402, logo 402, MAU 1 000 a nový uživatel zastavený, započítaný
uživatel projde, checkout 999 Kč bez aktivace před platbou,
potvrzení aktivuje Firma a firemní CMS, dokumentace i konzole,
OIDC E2E regrese a preflight.

## Nasazení rodičem

Jedna vlna nad živou 1.22.190: záloha DB+integrity, rollback,
nový obraz a health mimo provoz, preflight PASS, teprve přepnout.
Po nasazení ověřit `/v1/sid/developers/pricing`,
`/sid-prihlaseni#cenik`, konzoli a testovací firemní aktivaci
402 v základu. Skutečné stržení peněz vyžaduje napojení platební
brány přes `SID_BILLING_CHECKOUT_URL` a webhook/potvrzení
správcem; bez toho se žádná platba nepředstírá.
