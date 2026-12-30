# SYNTHESIS | Control 1.22.148 – nový Control podle šablony novy-control-nahled

Jiří 30. 12. 2026 21:35: „To vůbec není podle šablony … Chtěl jsem Control
předělat taky podle podobné šablony jako CMS.“ Pravidla načtena z
https://tatovacesta.cz/AIpravidla/muse (2026-12-30.5, 69 pravidel).
Podklady: SABLONA-ANALYZA.md (52 screenshotů šablony), ZIVY-CONTROL-NALEZY.md,
KOD-A-NASAZENI.md v your_files/novy-control-ui-ux/sablona-1.22.148/.

## Co se mění (jen vzhled a uspořádání, funkce a data zůstávají)

- Kostra šablony: sidebar ≥900 px 220 px, 5 položek Přehled/Projekty/Práce/
  Lidé a AI/Více s čárovými SVG ikonami a počítadly (pozornost, otevřené
  úkoly), patička Stav VPS + disk + health + Sofie/Jiří; pod 900 px spodní
  navigace 57 px s ikonami a odznaky; topbar drobečky Control / sekce (brand
  se nedubluje) + hledání Ctrl+K + PRO LIDI/PRO AI + štítek brány + přepínač
  vzhledu + avatar + zvonek s odznakem pozornosti. Tablet 820 jeden řádek
  bez osamoceného avataru a bez useknutého placeholderu, mobil brand+hledání
  a režim+vzhled+zvonek.
- Ploché karty radius 8, padding 10×12, mezery 8, systémové písmo 13 px,
  H1 18 px, štítky pilulky 11 px s tečkou; modrá #7dbcec lidé, fialová
  #c9abf2 AI/endpointy, zelená brána/hotovo, žlutá chybí důkaz, červená
  zavřená, žlutá čárkovaná mezera. Ikony i na kartách modulů ve Více.
- Světlý režim skutečně funguje (dřív light = dark). Šablona light variantu
  nemá, světlá paleta je navržená ve stejném rozložení a sémantice
  (Jiří 29. 12. chtěl světlou variantu), přepínač v topbaru, volba uložená
  v localStorage synthesis-control-theme, bez volby respektuje
  prefers-color-scheme i jeho změnu, žádný bílý text na světlém.
- Přehled podle šablony: H1 + čas aktualizace, 4 souhrnné karty se štítky,
  „Vyžaduje pozornost“ (nejdůležitější tři z živých dat), „Můj týden“ PO–NE
  s dneškem, pryč obří technická čísla a alias vrstva z PRO LIDI (registr
  a parita jen v PRO AI), karty bez velkého prázdna, jazyk lidí.
- Žádný projekt v globálním prostředí: na Přehledu ani v globálních sekcích
  žádná jména projektů ani služeb (ani „Stav služeb“), jen souhrny bez jmen;
  projekty až na stránce Projekty jako vstup a uvnitř projektu s viditelným
  názvem nahoře i v drobečkách Projekty / název. Pravidlo Jiřího má přednost
  před projektovými kartami šablony na Přehledu.
- Krátké stránky, každá funkce dál endpoint + ovládání + vlastní stránka,
  ID a endpointy jen v PRO AI, funkce a data se nemažou, routa se nepřepíná.

## Registr a endpointy

- CTRL-UI-7055 až 7060 (vzhled, ikony/počítadla/zvonek, Přehled pozornost
  a týden, žádný projekt globálně, topbar tablet, karty/štítky/barvy),
  každý s vlastní stránkou a endpointem registru podle ID.
- Data dál z existujících endpointů GET /v1/admin/overview,
  /v1/admin/operations, /v1/admin/products, /v1/admin/stats/ai,
  /v1/admin/ctrl-ui-registry; OpenAPI u overview/operations doplněná
  o prvky 1.22.148. Nový serverový endpoint vlna nepotřebuje (vzhled
  je klientský, uložený lokálně jako v administraci).

## Testy a důkaz před nasazením

- Vlastní test test/sablona-control-122148.test.mjs 8/8 PASS.
- Všechny přítomné testy balíku 28/28 PASS (node --test test/*.test.mjs;
  strom má jen 10 test souborů, celé npm test vyjmenovává stovky testů,
  které v tomto stromu nejsou – netvrdí se).
- Screenshoty lokálně s mock daty mobil 390 / tablet 820 / desktop 1280,
  dark i light, porovnané očima se šablonou prvek po prvku; bez vodorovného
  přesahu, bez cílů pod 44 px, bez JS chyb, na Přehledu žádné jméno projektu.
  Opraveno po prohlídce: řádky pozornosti do řádku jako šablona, mobilní
  topbar brand+hledání / režim+vzhled+zvonek, PO místo „posta“, pluralizace.
- Živý stav před vlnou: Control 1.22.147 health ok, Publisher fronta prázdná
  (running null, waiting 0), jedna vlna, nikdy dvě najednou.
- Čistý PASS se nepředstírá, functionsComplete=false, skóre 6× PASS pravdivě
  až po retestech Tomáše (zařízení), Kláry a Nely schránkou.
