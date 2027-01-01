# Control 1.22.168 — šíření aktualizace CMS (sloučeno nad živou 1.22.167 Lojza)
Živě 31.12.2026 22:42 Control 1.22.167 (Lojza vlna), cms-nasazeni 404.
Overlay, NEpřepisovat celý server.mjs živé vlny: aplikovat cms-nasazeni-server.patch na živý src/server.mjs (3 hunks: import, RIDICI_AREAS, handler), přidat src/cms-aktualizace.mjs a scripts/cms-aktualizace-host.mjs, verze 1.22.168 (src/verze.mjs, package.json).
Mechanismus: registr cms_deployments (seed cms/control/mail), endpointy GET/POST /v1/admin/cms-nasazeni (+agentní zrcadlo), releases, vlna po jednom záloha→deploy→health (verze sedí)→rollback při selhání, důkaz SHA-256 u jobu, host executor.
Nasazení: záloha DB+integrity → rollback živá 1.22.167 → patch+overlay → přepnout jen synthesis-control → health uvnitř i zvenku 1.22.168 → ověřit GET cms-nasazeni 200 (3 nasazení).
