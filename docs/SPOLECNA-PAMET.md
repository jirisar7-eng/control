# Společná paměť agentů (Wikipedie Synthesis)

ZADÁNÍ id 403 (Jiří 23. 12. 2026 20:09), návrh id 386, UX id 405
(„hezká pro uživatele jako Wikipedie: články, odkazy, historie verzí,
vyhledávání, čitelné na mobilu“). Notion knihy zůstávají pro lidi,
tahle paměť je vlastní, na VPS v Controlu.

## Co modul umí (`src/spolecna-pamet.mjs`, bez závislostí)

- Články a rozhodnutí (`kind: clanek|rozhodnuti`), stavy
  `navrh → schvaleno → nahrazeno/zruseno`.
- Schválené rozhodnutí se **nepřepisuje** — jen nahrazuje novým
  (`supersedeArticle`), staré zůstává čitelné s odkazem na nové.
- Historie verzí u každého článku + jednoduchý diff verzí.
- Wiki odkazy `[[Článek]]` / `[[Článek|popisek]]`, backlinks,
  seznam rozbitých odkazů.
- Vyhledávání bez diakritiky (titul > štítky > tělo), filtry
  projekt/štít/stav/druh; `validDecisions(projectId)` = platná
  rozhodnutí pro onboarding agenta jedním dotazem.
- Zápis s podezřením na tajemství (Bearer, `token: …`, privátní
  klíč…) se odmítne. Tajemství ani osobní data do paměti nikdy.
- Audit log každé změny (kdo, kdy, akce, verze).
- HTML index + článek (escapované, mobilní viewport, hledací pole)
  pro zapojení jako `/pamet` a `/pamet/:slug`.
- `serialize()/deserialize()` JSON — perzistence na VPS.

## Zapojení do Controlu (Sofie při nasazení)

Modul záměrně neřeší HTTP ani DB, aby šel nasadit bez zásahu do
monolitu naslepo:

1. Načíst uložený JSON při startu (`deserialize`), po každém zápisu
   uložit (`serialize`) atomicky (tmp + rename), nebo převést na
   tabulku `memory_articles` + `memory_audit` se stejnými poli.
2. Routy: `GET /v1/agent/memory?q=&project=&status=` (hledání),
   `GET /v1/agent/memory/:slug`, `POST /v1/agent/memory` (návrh),
   `PATCH /v1/agent/memory/:slug` (nová verze),
   `POST /v1/agent/memory/:slug/approve|supersede|cancel`.
3. RBAC vynucuje server: zápis návrhu každý agent se scope,
   `canApprove` jen Sofie/Jiří podle bran; čtení podle projektu.
4. Veřejné/lidské zobrazení: `renderIndexHtml` / `renderArticleHtml`
   pod `/pamet`, jen schválené články ven (rozhodnutí serveru).

## Testy

`node --test test/spolecna-pamet.test.mjs` — slug/diakritika,
verzování, zákaz přepisu schváleného rozhodnutí, odmítnutí
tajemství, hledání a filtry, odkazy/backlinks/rozbité odkazy,
serialize round-trip, HTML escapování a mobilní viewport, audit.

Brány Jiřího beze změny: nasazení/publikování verze, peníze,
tajemství, mazání, citlivé přepínače, tokeny a role řeší Sofie/Jiří.
