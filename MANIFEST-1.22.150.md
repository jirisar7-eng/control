# SYNTHESIS | Control 1.22.150 – mobil zjednodušený, ale kompletní

Jiří 30. 12. 2026 21:57: „Na tabletu to vypadá dobře, na mobilu vůbec.
Můžeme udělat zjednodušeně, ale přitom kompletní?“ Vlna 1.22.148 už
byla nasazená a 1.22.149 opravila disk z živého ověření, mobil je
proto hned další vlna 1.22.150, jen mobil, stejný balíčkový proces.

- Tablet a desktop podle šablony beze změny.
- Mobil (do 700 px): nahoře brand + přepínač vzhledu + zvonek, pod ním
  hledání na celou šířku a režim PRO LIDI/PRO AI; uvnitř projektu
  viditelný název projektu nahoře, v globálním prostředí žádný projekt.
- Jedna věc na obrazovku: souhrnné karty pod sebou (ne 2×2), Můj týden
  svislý seznam dnů, pozornost s štítky pod textem, větší písmo 14 px.
- Záložky na mobilu svislý seznam velkých cílů, žádný rolovací pás,
  žádné tabulky do šířky ani vodorovné menu.
- Spodní navigace 5 vstupů, odznaky počtů zkrácené 999+/99+ (přesný
  počet v aria popisku a v sidebaru), detaily na podstránkách se zpět,
  všechny funkce dosažitelné přes hledání Ctrl+K a Více, nic nechybí.
- Registr CTRL-UI-7062, testy přítomných testů balíku, screenshoty
  mobil 390 dark i light očima před ukázáním, cíle aspoň 44 px,
  žádný vodorovný přesah. Čistý PASS se nepředstírá.
