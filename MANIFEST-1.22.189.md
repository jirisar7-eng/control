# Control 1.22.189 — stabilita: restart až po celé přípravě vlny

Jiří 1. 1. 2027 12:40: „Proč control padá? Je to nejdůležitější systém“;
12:42: „Restart musí začít až když je vlna celá připravena k nasazení.“

## Příčina 502 (důkaz)
- 12:39 HTTP 502 helper/chat/schránka; 12:41:28 health ok 1.22.188,
  proces uptime 105 s => start 12:39:43, kontejner synthesis-control
  Up About a minute (healthy), image 1.22.188.
- Vlny 1.22.185 (12:22 živě) -> 186/187/188 během ~20 min, každá
  přepíná jediný kontejner za Caddy => okno 502 při každém přepnutí.
- synthesis-nasazeni.service selhával opakovaně 12:09, 12:11, 12:34,
  12:36, 12:38, 12:39 (journal přes Cockpit most); cockpit-most
  selhával souběžně, protože Control při restartu neodpovídal.
- Ne OOM/DB: RAM 43,9 %, load1 1,0, dbOk true, kontejner 255 MB.
- Disk: 31. 12. 19:21 CET 42,3 % -> 1. 1. 11:35 64,7 % ->
  12:22 70,8 % -> 12:41 71,6 % df, volných ~55 GB. Růst = obrazy
  a zálohy častých vln (DB 1,3 GB), retence zatím jen dry-run.

## Oprava
- Tvrdé pravidlo restart-az-po-cele-priprave-vlny živě v pravidlech
  2027-01-01.1 (muse+oai), seed v src/pravidla-prace.mjs, tým
  schránkou 20498-20502.
- scripts/nasazeni-preflight.mjs: brána před restartem — SHA-256
  balíčku, testy PASS, záloha existuje, rollback obraz, nový obraz,
  staging health + verze mimo provoz, žádná souběžná vlna, disk <85 %.
  Nesplněno => exit 1, restart zakázán, stará verze běží dál.
- Graceful shutdown už v serveru (SIGTERM, rozpracované doběhnou).
- Verze 1.22.189, changelog v help.

## Testy
node --test test/nasazeni-preflight-122189.test.mjs 3/3 PASS;
node --check pravidla/help/preflight OK; preflight proti živému
healthz odmítl restart při nesedícím SHA (exit 1).

## Nasazení (jedna vlna, přepnutí poslední krok)
Git Publisher první, balíček do registru, záloha DB+integrity,
rollback synthesis-control:1.22.188, nový obraz postavit a health
ověřit mimo provoz (staging port), preflight PASS, teprve pak
přepnout jen synthesis-control, health uvnitř i zvenku 1.22.189,
měřit 502 okno. Hostitelská část (blue-green/Caddy retry,
oprava synthesis-nasazeni retry smyčky, retence obrazů/záloh)
je další krok vlastníka VPS — bez ní přepnutí dál nese krátké
okno, proto PASS stability až po měření přepnutí bez 502.
