# Administrace podle schváleného vzoru (ZADÁNÍ id 396, vzor INFO id 420)

Samostatný modul `src/admin-vzor.mjs` bez závislostí, nic nenasazeno.
Zapojení do HTTP/admin rout a nasazení po vlnách řeší Sofie; publikování
verze je brána Jiřího.

## Co modul dělá
- `renderAdministrace(...)` — kostka: přepínač projektu nahoře, PROD a stav
  agentního API (bez doloženého stavu `NOT_VERIFIED`), levé menu
  Projekty a obsah / Tým a AI kolegové / Globální, mobilní spodní navigace
  Domů/Obsah/Úkoly/Brány + Schránka a Více, české popisky, mobilní viewport.
- `renderPrehledProjektu(projekt)` — přehled projektu jako karty.
- `renderDetailBrany(brana)` + `vyhodnotBranu(brana)` — detail brány
  s důkazem a tlačítky Vrátit/Zamítnout/Schválit. Bez důkazu je Schválit
  zakázané (NO EVIDENCE = NO CLAIM), ukázková data jsou vždy označená,
  MFA se vyžaduje jen u lidí, brány Jiřího jsou zvýrazněné (agent jen
  připraví podklady).

## Testy
`node --test test/admin-vzor.test.mjs` — menu/navigace podle vzoru,
kostka, brána bez/s důkazem, ukázková data, MFA, escapování, povinná pole.

## Další vlny (návrh id 376)
API katalog, fronta úkolů, schránka enum, katalog schopností, audit,
drafty obsahu, RBAC tabulka — pořadí drží Sofie.
