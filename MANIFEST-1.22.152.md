# SYNTHESIS | Control 1.22.152 – tři rozložení mobil/tablet/desktop

Jiří 30. 12. 2026 22:49: celý Control ve třech rozloženích, jeden obsah/backend/funkce/endpointy, žádné duplicity ani ořezávání.

- `src/rozlozeni.mjs`: společná vrstva vkládaná přes `firstPaintHtml` do každé HTML stránky.
- Mobil ≤760 px: karty pod sebou, spodních 5 vstupů Přehled/Projekty/Chat/Schránka/Více, sidebar skrytý.
- Tablet 761–1100 px: karty ve 2 sloupcích, levý sloupec 180 px.
- Desktop >1100 px: menu vlevo 220 px.
- Ruční přepínač Auto/Mobil/Tablet/Desktop, volba v localStorage.
- Zahrnuje i rozpracovanou 1.22.151 (AI účty SiD) převerzovanou na 1.22.152; živá před nasazením 1.22.150.
- Testy: `npm test` rc=0 (32/32 v závěrečném výpisu), nový `test/rozlozeni-122152.test.mjs` PASS.
- Nasazení: Git Publisher první, jedna vlna, záloha DB + integrity_check, přepnout jen synthesis-control, health uvnitř i zvenku 1.22.152, rollback 1.22.150, screenshoty mobil/tablet/desktop.
