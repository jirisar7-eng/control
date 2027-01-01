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
