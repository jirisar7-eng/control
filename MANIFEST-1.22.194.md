# SYNTHESIS | Control 1.22.194 — katalog APK, routa /aplikace/

Základ: živá 1.22.193 health ok 1. 1. 2027 ~14:46
Europe/Prague, /aplikace/ zvenku 404. Jiří 14:44 deadline
17:00: katalog APK musí být hotovo, blokér řešit hned.
Vlastník Nela (zadání 20417, popis rout 20446/52/56,
vzorek 21 APK vč. Chat 1.0.18 a Dashboard 0.1.12),
schránkou připomenuto zprávou 20560; skutečný kódový
balíček postavila a slučuje Sofie nad stromem 1.22.193
(overlay z 31. 12. se do vln 184+ nikdy nesloučil,
proto routa dál 404).

## Výzkum před úkolem
- Stránka stažení APK má nést balíček, versionCode,
  velikost, SHA-256 a datum; hash se porovnává před
  instalací, nesoulad = stop. Instalaci potvrzuje
  systémový instalátor Androidu.
  https://www.gptoapk.com/en/blog/how-to-safely-download-apk-files-android-full-verification-workflow
- Release kontrakt: package, versionCode, versionName,
  URL artefaktu, velikost, SHA-256, poznámky.
  https://raylabs.app/articles/secure-in-app-apk-update-android/

## Změna
- src/apk-catalog.mjs: registr 5 APK (Bezpečně se Samem
  1.20.10, Matematika 0.9.9, Minihry 0.19.8, Chat
  1.0.18, Dashboard 0.1.12) s verzí, versionCode,
  balíčkem, velikostí, SHA-256, datem, okruhem,
  poznámkami CZ+SK, podpisem a stavem testu; údaje
  ověřené stažením z prefixu apk/ a SHA-256 sedí
  s postranními .sha256 (přepočítáno 1. 1. 2027).
- GET /aplikace/ veřejná stránka SYNTHESIS | Aplikace,
  karty CZ, ?lang=sk SK, kotva /aplikace/#<id>.
- GET /aplikace/katalog.json veřejný JSON; zamčené
  aplikace bez verze, SHA a poznámek.
- GET /aplikace/stahnout/<id>: veřejné bez přihlášení,
  tým/připravujeme jen se session, jinak přihlášení;
  hlavička x-apk-sha256, typ APK.
- Agentní GET /v1/agent/apk-catalog doplněný
  o registr, cardUrl a downloadUrl; Chat expected
  opravený na 1.0.18.
- Verze 1.22.194 (src/verze.mjs, package.json).

## Testy a staging
node --test test/apk-katalog-20270101.test.mjs
test/vynuceni-bran-122193.test.mjs
test/nasazeni-preflight-122189.test.mjs: PASS 14/14.
Staging mimo provoz: healthz 1.22.194 ok,
/aplikace/ 200, SK „Stiahnuť APK“, katalog.json ok,
zamčený Chat bez session = přihlášení.
Screenshoty mobil 390×844 a desktop 1280×900
prohlédnuté očima, bez přetečení.

## Nasazení
Git Publisher první, balíček do registru se SHA-256
a Dockerfile, záloha, rollback synthesis-control:1.22.193,
staging health 1.22.194 mimo provoz, preflight PASS,
přepnutí poslední krok, měření bez 502, health
a /aplikace/ 200 zvenku, stažení veřejné APK se SHA.
Jedna vlna najednou (Publisher fronta prázdná,
souběžná vlna žádná, disk 62 %).
Brány drží Sofie.

## Doplnění téže vlny: Cockpit SiD bridge (1. 1. 2027 ~15:00)
Jedna vlna s katalogem APK, základ dál živá 1.22.193.
- First-party klient synthesis-cockpit registrovaný
  v SID_FIRST_PARTY_CLIENTS, redirect přesně
  https://sid.tatovacesta.cz/oauth/cockpit-bridge.
- GET /oauth/cockpit-bridge jen na sid hostu (+loopback
  staging): SiD session, jinak 302 na /oauth/authorize
  code+PKCE S256 (verifier/state v httpOnly cookie,
  Max-Age 600), callback vymění kód, hodinový token
  zneplatní a vydá nový access token TTL 5 min
  (sid_oidc_access_tokens, v DB jen SHA-256 hash),
  302 https://cockpit.tatovacesta.cz/#access_token=…
- Allowlist týmových e-mailů sofie/klara/tomas/nela/
  lenka/pavel@tatovacesta.cz, mimo allowlist 403,
  fail-closed. Stejný seznam v cockpit-auth-sid na VPS.
- Testy: cockpit-bridge + apk + vynuceni + preflight
  PASS 16/16 vč. plného PKCE toku, replay kódu 400,
  cizí účet 403, userinfo e-mail.
- Staging mimo provoz: healthz 1.22.194 ok,
  /aplikace/ 200, bridge anon 302 authorize PKCE.
- Po nasazení: cockpit.conf [OAuth]
  URL=https://sid.tatovacesta.cz/oauth/cockpit-bridge
  se zálohou předem, restart cockpit až po health
  bridge, test sofie sudo + klara bez sudo + uadmin
  PAM fallback, screenshoty mobil/tablet.
