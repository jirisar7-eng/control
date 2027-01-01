# SYNTHESIS | Control 1.22.193 — vlna 1 vynucení pravidel

Základ: živá 1.22.192 health ok 1. 1. 2027 ~14:25
Europe/Prague. Jiří 14:25 schválil „Do toho, nasaď vlnu 1
vynucení pravidel“. Návrh:
~/workspace/vynuceni-pravidel/NAVRH-VYNUCENI-PRAVIDEL.md

## Výzkum před úkolem
- OPA policy-as-code: rozhodnutí oddělit od vynucení,
  allow/deny s důvody. https://www.openpolicyagent.org/docs/agent-tool-calling
- OWASP AI Agent Security: allowlist/limity vynucovat
  v runtime, ne v promptu.
  https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html
- GitHub required status checks, Argo Rollouts blue-green
  vzor, Docker/Caddy health, RabbitMQ dead-letter/SLA.
- Kolegové: Lenka 20524, Tomáš 20530, Nela 20531,
  Klára 20532 — guard v API, povinná pole, odmítnutí
  serveru, expirace/eskalace, důkaz jako data.

## Změna (strojově, ne textově)
- Nový src/vynuceni-bran.mjs: uzavřený seznam
  reason-code, konkrétní důvod („čeká na Sofii“ neplatný),
  expirace do 7 dnů, evaluateDeployPreflight.
- CEKA_BRANA v registru úkolů (motor-rizeni): bez
  gateReasonCode/gateExpiresAt přechod vrátí 422
  gate_closure_incomplete s chybějícími předpoklady;
  po expiraci se brána sama otevře do NOVY s auditem,
  kódy tajemství/mazání/peníze/role/citlivý přepínač/
  bezpečnostní nález jen eskalují držiteli.
- Gate requesty (brany) a tool-rules ask/deny: totéž
  vynucení reason-code + expirace.
- Registr balíčků: přechod do BRANA vyžaduje
  reason-code/expiraci; přechod do NASAZENO vynucuje
  preflight (SHA-256, artefakt .tar.gz, testy PASS,
  záloha, cesta zpět, staging health), jinak 422
  preflight_neprosel a stará verze běží dál.
- Caddy health/retry už živě z stability PASS
  (lb_try_duration 30s, měřený restart 186/186 bez 502).

## Testy
node --test test/vynuceni-bran-122193.test.mjs
test/nasazeni-preflight-122189.test.mjs: PASS 10/10
včetně negativních (bez reason-code/expirace selže,
„čeká na Sofii“ selže, preflight bez přípravy selže,
expirace bránu otevře).

## Nasazení
Git Publisher první, balíček do registru se SHA-256
a Dockerfile, záloha, rollback synthesis-control:1.22.192,
staging health 1.22.193 mimo provoz, preflight PASS,
přepnutí poslední krok, měření bez 502, health zvenku,
negativní test živě (zavření brány bez kódu odmítnuto).
Brány tajemství/mazání/peněz/rolí drží Sofie.
