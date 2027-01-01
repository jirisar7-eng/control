# Control 1.22.184 — 8 login stránek + passkey (sloučeno nad živou 1.22.183)

Živě ověřeno 1. 1. 2027: health 1.22.183, /prihlaseni/sid 404,
POST /v1/id/passkey/options not_found — login vlna 1.22.170
v živé verzi chybí, proto overlay patch, NE přepis celého zdroje
(živý zdroj 1.22.171–183 ve workspace není).

## Nasazení Control (rodič, jedna vlna)
1. Záloha DB + integrity_check, rollback 1.22.183.
2. Na živý zdroj aplikovat `login-passkey.patch` (5 hunks:
   src/server.mjs passkey options/verify + /prihlaseni/{sid,
   microsoft,google,github}; src/admin.mjs login 1:1 dle návrhu
   Jiřího, tlačítka SiD/Microsoft/Google/passkey).
   Patch nesmí selhat; při konfliktu zastavit a řešit ručně,
   nepřepisovat server.mjs/admin.mjs z tohoto archivu.
3. Verzi zvednout na 1.22.184 (package.json, src/verze.mjs).
4. Přepnout jen synthesis-control, health uvnitř i zvenku
   1.22.184, ověřit /prihlaseni/sid 302 a passkey options
   (neznámý e-mail 404 passkey_not_set), screenshot mobil+desktop.

## Ostatní služby (login-stranky/, 8 stránek)
chat, cms (+GitHub), cockpit, control, mail, sid, soubory, status.
Každá stránka: SiD/Microsoft/Google/passkey, formulář na
/v1/id/passkey/* Controlu. Nasadit jako login/branding stránku
příslušné služby (Cockpit branding, Mail /administrace login,
CMS, SiD, Status, Soubory, Chat), ověřit očima mobil+desktop.
Samostatné balíčky v login-sluzby/.

## Testy
node --test test/login-stranky-122184.test.mjs
test/login-122170.test.mjs: 11/11 PASS.
