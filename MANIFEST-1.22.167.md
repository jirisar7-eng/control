# Control 1.22.167 — šíření aktualizace CMS (sloučeno nad živou 1.22.166)
Živě 31.12.2026 1.22.166 jiná vlna, cms-nasazeni 404. Tento balíček je overlay: NEpřepisovat celý server.mjs živé vlny, aplikovat cms-nasazeni-server.patch na živý src/server.mjs (3 hunks: import, RIDICI_AREAS, handler), přidat src/cms-aktualizace.mjs a scripts/, verze 1.22.167.
Mechanismus: registr cms_deployments (seed cms/control/mail), endpointy GET/POST cms-nasazeni, releases, vlna po jednom záloha→deploy→health→rollback při selhání, důkaz SHA-256, host executor scripts/cms-aktualizace-host.mjs.
Testy cms-aktualizace 4/4 PASS, node --check OK.
Nasazení: záloha DB+integrity → rollback živá 1.22.166 → patch+overlay → přepnout jen synthesis-control → health 1.22.167 → ověřit GET cms-nasazeni 200 (3 nasazení).
