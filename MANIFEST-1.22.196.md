# SYNTHESIS | Control 1.22.196 — Cockpit SiD bridge

Základ: živá 1.22.195 health ok 1. 1. 2027 ~15:00
Europe/Prague (katalog APK /aplikace/ 200, bridge 404).
Jiří deadline 17:00 vše hotové. Bridge byl připravený
v 1.22.194 balíku balik-e5eb29ec, ale mezitím se
nasadila 1.22.195 bez něj; proto rebase na živou
1.22.195, žádný downgrade, jedna vlna.

## Výzkum
Cockpit [OAuth] jen implicit grant, SiD implicit
zakazuje (RFC 9700, jen code+PKCE S256) => bridge
endpoint po SiD session/code+PKCE vydá krátký access
token a přesměruje na Cockpit s #access_token=
(fragment, ne query/logy). Bearer command na VPS
(/usr/local/libexec/cockpit-auth-sid) ověří token
přes SiD userinfo a namapuje e-mail na unix účet.

## Změna
- First-party klient synthesis-cockpit, redirect přesně
  https://sid.tatovacesta.cz/oauth/cockpit-bridge.
- GET /oauth/cockpit-bridge jen sid host (+loopback
  staging): SiD session, jinak 302 /oauth/authorize
  code+PKCE S256 (verifier/state httpOnly cookie
  Max-Age 600), callback vymění kód, hodinový token
  zneplatní, vydá access token TTL 5 min
  (sid_oidc_access_tokens, v DB jen SHA-256 hash),
  302 https://cockpit.tatovacesta.cz/#access_token=…
- Allowlist sofie/klara/tomas/nela/lenka/pavel
  @tatovacesta.cz, mimo 403 fail-closed; práva drží
  unix skupiny (sofie sudo, ostatní bez sudo),
  PAM basic fallback nedotčený.

## Testy a staging
node --test test/cockpit-bridge-122196.test.mjs
test/apk-katalog-20270101.test.mjs
test/vynuceni-bran-122193.test.mjs
test/nasazeni-preflight-122189.test.mjs
Staging mimo provoz healthz 1.22.196, /aplikace/ 200,
bridge anon 302 authorize PKCE.

## Nasazení
Git Publisher první, balíček do registru se SHA-256
a Dockerfile, záloha, rollback synthesis-control:1.22.195,
staging health mimo provoz, preflight PASS, přepnutí
poslední krok, health + bridge 302 zvenku.
Po nasazení cockpit.conf [OAuth]
URL=https://sid.tatovacesta.cz/oauth/cockpit-bridge
se zálohou předem, restart cockpit, test sofie sudo +
klara bez sudo + uadmin PAM, screenshoty mobil/tablet.
Brány drží Sofie, tajemství jen trezor.
