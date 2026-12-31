# SYNTHESIS | Control 1.22.161 — stránka připojení Muse

Základ: přesná živá verze 1.22.160 stažená přes agentní
code-download, SHA-256 archivu
08e9307b7b77a32057d07c266596db3907cd9efbf477e76307ccd94f6e623511
(shoda s manifestem serveru), health ok 31. 12. 2026.

## Změny
- src/muse-page.mjs: stránka /muse v novém vzhledu Synthesis
  podle šablony (světlý výchozí, tmavý přepínač pamatující
  volbu synthesis-control-theme, levý sloupec 220 px na
  desktopu, drobečky a zelený čip v horní liště, karty
  radius 8 px, modrý akcent; mobil bez sidebaru, karty pod
  sebou, oprávnění jako karty místo široké tabulky, hlavní
  tlačítko přes šířku, cíle aspoň 44 px).
- Všechny texty stránky přepsané profesionální češtinou
  (vykání, prostý jazyk, číslované kroky). Opravený
  zavádějící rozsah: Muse přes konektor pracuje napříč
  projekty Synthesis, vždy jen podle schválení a RBAC role,
  ne jen v projektu Bezpečně se Samem. Stejná oprava
  v manifestu connector.json, popisech oprávnění a
  kopírovatelném příkazu.
- src/verze.mjs + package.json 1.22.161, changelog
  v src/help.mjs, test test/muse-stranka-122161.test.mjs.

## Testy a prohlídka
- node --test test/muse-stranka-122161.test.mjs
  test/rozlozeni-122152.test.mjs: PASS 2/2.
- node --check všech src/*.mjs: OK.
- Screenshoty vlastní prohlídka: screenshot-desktop.png
  (1280 px, sidebar, karty, tabulka oprávnění) a
  screenshot-mobil.png (390 px, karty pod sebou, velké
  tlačítko); nález úzké horní lišty na mobilu opraven
  skrytím čipu. Starší vzhledové testy 1.22.158/159
  očekávají starou verzi, proto neběží jako celek.

## Otroci
Manifest pro Karla (GPT) a Báru (Gemini) stejným textem:
MANIFEST-OTROCI-MUSE-STRANKA.md. Jako subagent nemám
živý prohlížeč, verdikty přes prohlížeč musí vyžádat
rodič; bez verdiktů se čistý PASS nepředstírá.

Nasazení: Git Publisher první, pak jedna vlna
záloha/health/rollback, přepnout jen synthesis-control.
