# Control 1.22.185 — login tablet i mobil bez rolování (nad živou 1.22.184)
Jiří 1.1.2027 screenshot tablet: vše se musí vejít bez rolování, všechny druhy přihlášení.
Oprava: poskytovatelé SiD/Microsoft/Google/passkey (CMS i GitHub) v mřížce 2 sloupce,
kompaktní panel, na tabletu (761px+, výška do 980px) height:100dvh bez rolování,
duplicitní hlavička a pageid skryté, Zabloudili kompaktní. Grafika neměněná.
Nasazení rodič jedna vlna: záloha DB+integrity, rollback 1.22.184, aplikovat
login-tablet.patch na živý src/admin.mjs (nepřepisovat celý), verze 1.22.185
(package.json, src/verze.mjs), přepnout jen synthesis-control, health uvnitř i zvenku,
screenshot tablet 1280x800 živého přihlášení bez rolování.
Ostatní služby: login-stranky/*.html (8) nasadit jako login/branding příslušné služby.
Důkaz: testy 13/13 PASS, screenshoty tablet všech 8 v balíčku nahledy/.
