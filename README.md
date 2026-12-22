# Synthesis Control 1.20.40

Vlastní verze služby Control (samostatné verze služeb od 15. 12. 2026). Stav k 16. 12. 2026 večer: **produkce** backend/web 1.20.9, Synthesis Control 1.20.10, aplikace/APK 1.20.5/12009 (nasazeno ~22:28). **Lokálně připravené a nenasazené, ke schválení:** Control 1.20.12 — připravené projekty Matematika se Samem a Samovy minihry (1.20.11) + CMS shell jako WordPress/Joomla a registr Synthesis API klíčů projektů (viz níže); manifest `verze-sluzeb.json` dál popisuje nasazenou kombinaci a aktualizuje se až při schváleném nasazení. Verdikt pro veřejnou betu **BLOCKED**; `freeCall` a `safetyExit` zůstávají vypnuté. Kombinaci a kompatibilitu říká manifest `verze-sluzeb.json` v kořeni služby (lokální strom nese připravené verze).

**Lokálně připravená 1.20.28 (22. 12. 2026, nenasazená):** etapa 1
přímého napojení Sofie — zakládání projektu jako prepared přes admin
i agentní zrcadlo, capability manifest projektu
(`src/capabilities.mjs`, detail projektu v UI) a OpenAPI kontrakt
`/v1/openapi.json` za klíčem (`src/openapi.mjs`). Produkce zatím
1.20.27; nasazení až po schválení balíčku Jiřím a ve frontě vln.

**Lokálně připravená 1.20.40 (22. 12. 2026, nenasazená):** role
Druhá kolegyně a zakládání osob, licencí a tokenů kolegů přes API
jen pro Hlavní AI (hodnota tokenu právě jednou jen jí, do trezoru;
audit a idempotence jen redigované) nad 1.20.39. Nasazení ve frontě
po jedné vlně po schválení verze Jiřím.

**Lokálně připravená 1.20.39 (22. 12. 2026, nenasazená):**
přepracování ovládání projektů (Jiří 22. 12. 2026 19:37–19:40)
nad 1.20.38 (uvítací zpráva; živá produkce 1.20.37): stránka
Projekt jako seskupené karty nastavení, seznam projektů jako
čisté karty s jedním otevřením a formulářem Nový projekt za
tlačítkem, část, kterou projekt nemá, se nezobrazuje vůbec,
duplicitní záložky sloučené, Agenti a konektory jako kroky se
seznamem nahoře, Provoz čtyři záložky a stav služeb bez
duplicit. Nasazení až po schválení verze Jiřím po jedné vlně.

**Lokálně připravená 1.20.38 (22. 12. 2026, nenasazená):** uvítací
zpráva a první zpráva od uživatele (Jiří 22. 12. 2026 19:31) nad
1.20.37 (Piktos; produkce 1.20.36). Při vygenerování agentního tokenu
(administrace i samoobslužné vydání po schválení, rotace = nový token)
systém sám založí jednu uvítací zprávu do schránky podle role, bez
hodnoty tokenu a s auditem bez těla. Token s `messages:write` smí
přes `POST /v1/agent/messages` založit první vlákno jen Sofii (hlavní
AI), s limitem délky a 10 prvních zpráv za hodinu. Whoami `roleLabel`
podle skutečné role, „agent Sofie“ jen pro token sofie. Pravidla
`/muse/info` verze 2026-12-22.8. Nasazení až po schválení verze Jiřím
po jedné vlně.

**Lokálně připravená 1.20.36 (22. 12. 2026, nenasazená):** etapa 2
přímého napojení Sofie, první balíček — čtecí/zjišťovací brána
projektů a provozní centrum nad sloučenou 1.20.35. Control je
jediná brána, projekty přes API, Sofie mluví jen s Controlem a VPS
zůstává jen na nasazení. Nové jen čtecí endpointy
`GET /v1/agent/gateway` (discovery), `GET /v1/agent/gateway/projects`,
`GET /v1/agent/gateway/projects/{productId}` a
`GET /v1/agent/gateway/health` (`src/gateway.mjs`), vše se scopem
`control:read` a projektovou izolací tokenu, prepared/hidden
pravdivě, audit s korelačním ID v odpovědi. V administraci záložka
Provoz › Brána projektů (`GET /v1/admin/gateway` podle RBAC).
Brána nic nezapisuje, neaktivuje, nepublikuje ani nenasazuje;
nasazení až po schválení konkrétní verze Jiřím.

Samostatná univerzální služba pro ovládání aplikací Synthesis (Bezpečně se
Samem i další): každá instalace aplikace automaticky dostane bezplatnou
licenci **COMMUNITY** (podepsaný licenční klíč), služba řídí funkce
(feature flags) a v administraci je vidět přehled aktivních klíčů.

Služba běží samostatně (Node ≥ 22.5, **bez závislostí** — `node:http`,
`node:sqlite`, `node:crypto`), za reverzní proxy na vlastní subdoméně
`control.tatovacesta.cz` (doporučeno; alternativně pod `/control/`
přes Caddy `handle_path`). Sama poslouchá na kořeni.

## Zásady a soukromí (poctivě)

- **Pseudonymní, ne anonymní.** Instalace má pseudonymní ID (UUID, které si
  aplikace vygeneruje a drží u sebe). Záznam instalace na serveru existuje —
  proto neříkáme „anonymní“.
- **Žádná osobní data dítěte**, žádné jméno, e-mail, adresa ani poloha.
  Ukládá se jen: produkt, pseudonymní ID instalace, edice/stav licence,
  verze aplikace, platforma, čas prvního a posledního vidění — a země
  **jen tehdy, když ji uživatel výslovně zvolí** (`CZ`/`SK`). Bez volby se
  země neukládá a nedoplňuje se z IP ani nijak jinak.
- **IP adresa** se používá jen pro rate limit v paměti (hashovaná), nikdy
  se neukládá do databáze ani neloguje. V administraci se nezobrazuje ani
  licenční token.
- **Retence:** instalace neaktivní déle než 180 dní se automaticky mažou
  (kontrola při startu a pak denně; `CONTROL_RETENTION_DAYS`).
- **Právo na výmaz:** `DELETE /v1/installations/me` s licenčním klíčem smaže
  instalaci i licenci okamžitě (i zneplatněnou).
- **Audit** admin akcí (vytvoření produktu, přepnutí funkce,
  revoke/restore) neobsahuje osobní údaje.
- GDPR poznámka: pseudonymní ID instalace může být osobním údajem, pokud
  ho lze spojit s konkrétní osobou/zařízením. Proto: minimalizace dat,
  retence, výmaz na žádost a žádná poloha. Toto README nenahrazuje právní
  posouzení; před širším zveřejněním nech zpracování zkontrolovat odborně
  a doplň informaci do podmínek/ochrany soukromí aplikace.

## Architektura

```
Aplikace (web/PWA/Android/…)
   │  POST https://control.tatovacesta.cz/v1/installations/activate  {productId, installationId, …}
   │  ← {license, licenseKey (Ed25519 token), publicKeyJwk, features}
   │  POST https://control.tatovacesta.cz/v1/installations/heartbeat (Bearer licenseKey)
   ▼
Caddy (control.tatovacesta.cz) ──► Synthesis Control (Node, 127.0.0.1:8787)
                                      │
                                      ├─ SQLite DB (produkty, funkce,
                                      │   instalace, audit) na volume /data
                                      └─ Admin UI: GET https://control.tatovacesta.cz/admin
```

- **Produkty** se identifikují univerzálním `product_id` (např.
  `BEZPECNE_SE_SAMEM`, seed při prvním startu). Další aplikace se přidá
  přes admin API bez změny kódu.
- **Licenční klíč** je podepsaný token `base64url(payload).base64url(sig)`
  (Ed25519). Payload: `license_id`, `instance_id`, `product_id`, `edition`,
  `entitlements`, `issued_at`, `expires_at` (COMMUNITY = `null`, bez
  expirace). Klient si může podpis ověřit offline veřejným klíčem
  (`publicKeyJwk`); server navíc při heartbeatu ověřuje vazbu v DB, takže
  revoke funguje okamžitě.
- **Funkce (feature flags)** jsou per produkt (rozsah jen tento projekt
  a všechny jeho instalace, ne globálně/licence/instalace); citlivé
  funkce lze v UI přepnout jen po potvrzení v dialogu s dopady
  a server dál vyžaduje `confirm: true` (jinak 409). Změna je
  v auditu, historie funkce je v jejím detailu a UI ji ověřuje
  zpětným čtením.
- Seed produktu `BEZPECNE_SE_SAMEM`: entitlement `sam.training.core`,
  funkce `safetyExit` (výchozí vypnuto, citlivá), `freeCall`
  (výchozí vypnuto, citlivá), `serverAi` (citlivá), `sync`,
  `feedback`, `vault` (výchozí vypnuto, citlivá), `extendedSync`
  (výchozí vypnuto, citlivá), `registration` (citlivá) — ostatní
  výchozí zapnuto. Seed doplní chybějící funkce i do existující DB
  (`INSERT OR IGNORE`); existující řádky se nikdy nepřepisují,
  takže např. `freeCall:false` zůstane vypnuté.

## API

Všechny odpovědi jsou JSON `{ok: true, …}` nebo `{ok: false, error: "…"}`.
Níže jsou cesty na kořeni služby; zvenku mají prefix `/control`.

### Veřejné / klientské

| Metoda a cesta | Popis |
|---|---|
| `GET /healthz` | `{ok, service: "synthesis-control", version}` |
| `GET /v1/public-key` | `{ok, publicKeyJwk}` |
| `GET /v1/products/:productId/features` | `{ok, productId, features: {klíč: boolean}}`; neznámý produkt 404 |
| `GET /v1/products/:productId/menus?lang=cs` | Veřejný strom menu projektu (jen zapnuté položky) |
| `GET /v1/products/:productId/redirect?path=/stara` | Rozlišení přesměrování `{targetUrl, statusCode}`; bez pravidla 404 |
| `POST /v1/installations/activate` | Viz níže; idempotentní |
| `POST /v1/installations/heartbeat` | `Authorization: Bearer <licenseKey>` |
| `DELETE /v1/installations/me` | `Bearer <licenseKey>` → smaže instalaci i licenci, `{ok: true}` |

**Aktivace** — tělo:

```json
{
  "productId": "BEZPECNE_SE_SAMEM",
  "installationId": "123e4567-e89b-12d3-a456-426614174000",
  "appVersion": "1.19.0",
  "platform": "web",
  "country": "CZ"
}
```

- `platform`: `web | android | ios | desktop | unknown`.
- `country` je volitelné (`"CZ" | "SK" | null`); posílej jen podle volby
  uživatele. Když v požadavku chybí, uložená země se nemění.
- Stejný `productId` + `installationId` vrátí **stejnou licenci** a jen
  aktualizuje `last_seen`/verzi/platformu/zemí.
- Odpověď: `{ok, license: {licenseId, productId, edition: "COMMUNITY",
  entitlements, issuedAt, expiresAt: null, status: "active"}, licenseKey,
  publicKeyJwk, features, serverTime}`.
- Zneplatněná instalace: `403 {ok: false, error, status: "revoked"}`, nový
  klíč se nevydá. Neznámý produkt: 404. Neplatný vstup: 400.

**Heartbeat** — tělo `{appVersion, platform, country?}` (pole volitelná,
aktualizují se jen poslaná). Odpověď `{ok, license, features, serverTime}`.
Neplatný token 401, zneplatněný 403.

Rate limit aktivace a heartbeatu je v paměti podle IP (limit těla 16 KiB);
překročení vrací 429.

### Admin

Klasické přihlášení přímo na subdoméně: `GET /admin` bez platné
session vrátí přihlašovací formulář (e-mail + heslo), po přihlášení
administraci přepínačů a licencí. Podrobnosti v sekci
*Přihlášení administrátora* níže. Hlavička `x-control-admin-token`
zůstává jen jako nouzový serverový fallback (curl ze serveru),
v UI se nenabízí. Bez účtu i bez env tokenu admin endpointy vrací
**503**, bez platné session/tokenu **401**.

| Metoda a cesta | Popis |
|---|---|
| `POST /v1/admin/login` | `{email, password}` → session cookie + CSRF token; chyba genericky 401, zámek 429 |
| `POST /v1/admin/logout` | Zneplatní session (vyžaduje CSRF token), smaže cookie |
| `GET /v1/admin/session` | Stav přihlášení: e-mail účtu, CSRF token, expirace |
| `GET /v1/admin/overview` | Počty produktů, instalací celkem / aktivních 30 dní, rozpad podle produktu |
| `GET /v1/admin/operations` | Etapa 6: stav/verze služeb z kontrol jako status.tatovacesta.cz (`/check/*`, základ `CONTROL_STATUS_BASE_URL`) s časem kontroly, lehká diagnostika a citlivé přepínače projektů účtu; bez tajemství, osobních údajů a údajů o serveru |
| `GET /v1/admin/products` | Produkty vč. funkcí a počtů instalací |
| `POST /v1/admin/products` | Registrace další aplikace (viz níže); existující 409 |
| `GET /v1/admin/installations?productId=&activeDays=&q=` | Seznam klíčů: `licenseId, productId, edition, status, appVersion, platform, country, firstSeenAt, lastSeenAt` (nikdy token ani IP) |
| `POST /v1/admin/installations/:licenseId/revoke` | Zneplatnění klíče |
| `POST /v1/admin/installations/:licenseId/restore` | Obnovení klíče |
| `POST /v1/admin/products/:productId/features/:key` | `{enabled, confirm}`; citlivá funkce bez `confirm: true` → 409 |
| `GET /v1/admin/audit` | Audit admin akcí bez osobních údajů (filtr `action`, `q`, `limit`, `productId`, `licenseId`, `featureKey`, `target` pro historii entity) |
| `GET /v1/admin/projects/:productId` | Detail projektu (název, popis, stav aktivní/archivovaný, funkce); archivovaný čitelný |
| `PATCH /v1/admin/projects/:productId` | Úprava názvu/popisu projektu; jen neomezený administrátor, audit |
| `POST /v1/admin/projects/:productId/archive` / `restore` | Archivace (s `confirm: true`) / obnovení; archivovaný nejde otevřít ani měnit přes projektové admin API (409), data i klientské API zůstávají |
| `GET /v1/admin/projects/:productId/members` | Členství projektu: neomezený vidí členy a čekající pozvánky, omezený jen počty a vlastní účet |
| `GET/POST /v1/admin/invites` | Pozvánky admin účtů; vytváří jen neomezený administrátor se session, token se vrací právě jednou |
| `POST /v1/admin/invites/:id/revoke` | Zrušení čekající pozvánky, odkaz přestane platit hned |
| `POST /v1/admin/invites/validate` / `accept` | Veřejné ověření/přijetí pozvánky jednorázovým tokenem; heslo si nastavuje pozvaný |
| `GET /v1/admin/audit.csv` | Export auditu do CSV podle aktivního filtru; bez tajemství, chráněný proti CSV formula injection, export se audituje |
| `GET /v1/admin/account/sessions` | Vlastní session administrátora (vytvořeno/naposledy/expirace, aktuální označená, bez tokenů); jen session, admin token nestačí |
| `POST /v1/admin/account/sessions/revoke-others` | Odhlášení ostatních session vlastního účtu (CSRF, audit) |
| `POST /v1/admin/account/password` | Změna hesla: ověření současného, min. 12 znaků, potvrzení, CSRF, audit bez hesla, ostatní session končí |
| `GET /v1/admin/admin-accounts` | Admin účty a jejich per-projekt oprávnění; jen neomezený administrátor |
| `PUT /v1/admin/admin-accounts/:id/project-access` | `{scope: "all"\|"restricted", productIds}`; ne vlastní, ne poslední neomezený, audit, platí hned |
| `GET/POST /v1/admin/projects/:productId/menus` | Menu projektu (klíč + jazyk); POST zakládá, duplicita 409 |
| `GET/PATCH/DELETE /v1/admin/projects/:productId/menus/:menuId` | Detail/úprava (klíč neměnný)/smazání menu vč. položek |
| `POST /v1/admin/projects/:productId/menus/:menuId/items` | Položka menu (label, bezpečná URL, rodič, pořadí, target, enabled) |
| `PUT /v1/admin/projects/:productId/menus/:menuId/items/order` | `{itemIds}` přesně všechny položky v novém pořadí |
| `PATCH/DELETE …/menus/:menuId/items/:itemId` | Úprava (cyklus/hloubka max 4 se odmítne) / smazání (s dětmi 409) |
| `GET/POST /v1/admin/projects/:productId/redirects` | Přesměrování projektu; zdroj unikátní, smyčky se odmítnou |
| `PATCH/DELETE /v1/admin/projects/:productId/redirects/:id` | Úprava (vč. vypnutí) / smazání přesměrování |

## Přihlášení administrátora (1.20.0)

- **Účty** vznikají pozvánkou z Controlu (etapa 2, lokálně;
  viz níže) nebo nouzově serverovým CLI, žádná veřejná registrace:
  `docker exec -it synthesis-control node src/create-admin.mjs [e-mail]`.
  Heslo se zadává interaktivně na terminálu bez echa (dvakrát,
  min. 12 znaků) — nikdy jako argument, přes env, chat ani Notion.
  Stejný příkaz pro existující účet heslo resetuje a odhlásí
  všechny jeho session. Účtů může být víc (např. Jiří + testovací
  účet Sofie `sofie-test@tatovacesta.cz`); všechny mají roli admin
  a audit u každé akce nese e-mail účtu (`detail.actor`), takže je
  vidět, kdo přepínač/licenci změnil.
- **Heslo:** scrypt z `node:crypto` (projekt nemá závislosti,
  argon2/bcrypt nejsou k dispozici), parametry **N=65536, r=8, p=1**,
  klíč 64 B, náhodná sůl 16 B; uloženo jako
  `scrypt$N$r$p$salt$hash`. Ověření ~stovky ms a ~64 MiB — OWASP
  pro scrypt doporučuje vyšší N, v malém kontejneru by ale souběžné
  pokusy mohly vyčerpat paměť; kompenzuje rate limit a zámek níže.
  Parametry jsou v hash řetězci, takže je lze později zvýšit bez
  migrace. Porovnání je konstantní (`timingSafeEqual`), neznámý
  e-mail ověřuje proti dummy hashi a chybová hláška je generická
  (`invalid_credentials`), aby nešlo zjišťovat existenci účtu.
- **Session:** náhodný token 32 B v cookie `control_session`
  (`HttpOnly; Secure; SameSite=Strict; Path=/`), v DB
  (`admin_sessions`) jen jeho SHA-256 hash, absolutní expirace
  12 h (`CONTROL_SESSION_TTL_HOURS`, 1–168). Odhlášení session
  v DB smaže. `SameSite=Strict` nic nerozbíjí — přihlášení i API
  běží na stejném originu; jen odkaz na `/admin` z cizího webu
  při prvním načtení cookie nepošle a ukáže formulář (po obnovení
  stránky se session načte).
- **CSRF:** mutující admin akce při cookie auth vyžadují hlavičku
  `x-csrf-token` (token odvozený HMACem ze session tokenu, UI ho
  získá z `GET /v1/admin/session`); navíc se odmítá cross-site
  `Origin`/`Sec-Fetch-Site`. Token fallback přes hlavičku CSRF
  token nepotřebuje — vlastní hlavičku cizí web nastavit nemůže.
- **Rate limit přihlášení** (v paměti, IP jen hashovaná): 5 neúspěchů
  za 15 min na kombinaci účet+IP, 20 na IP, 50 na účet globálně →
  zámek 15 min (`429 too_many_attempts` + `Retry-After`). Kombinace
  účet+IP zamyká nejdřív, takže útočník z jedné IP nezamkne účet
  majiteli přihlašujícímu se odjinud.
- **Audit:** `admin_login_success` / `admin_login_failed` /
  `admin_login_locked` / `admin_logout` / `admin_user_created` /
  `admin_password_reset` s e-mailem účtu, nikdy s heslem.
  Změny přepínačů, revoke/restore a vytvoření produktu nesou
  `detail.actor` (e-mail, nebo `admin-token` u nouzového fallbacku).
- **Migrace** je idempotentní (`CREATE TABLE IF NOT EXISTS
  admin_users/admin_sessions` při startu i v CLI) a seed funkcí
  existující řádky nepřepisuje.
- `CONTROL_COOKIE_SECURE=false` vypne `Secure` jen pro lokální
  vývoj bez HTTPS; v produkci za Caddy nikdy.

## Nasazení krok za krokem (server / Termux)

> Nasazení dělá Jiří; tato verze je jen připravená v repozitáři, nic není
> nasazené. Před zásahem do sdíleného serveru platí obvyklý read-only preflight
> a pravidla projektu.

1. **Získej kód** na server (git clone / kopie adresáře `synthesis-control`)
   a přejdi do něj.
2. **Vygeneruj admin token** pro nouzový fallback (ulož jen do `.env`,
   nikdy do chatu/Gitu; běžné přihlášení je e-mail + heslo, účet
   založíš po startu CLI `create-admin` — viz výše):

   ```sh
   openssl rand -hex 32
   ```

3. **Vygeneruj podpisový klíč Ed25519** (doporučeno; jinak se vygeneruje do
   DB a záloha DB je pak zároveň zálohou klíče — viz varování níže):

   ```sh
   openssl genpkey -algorithm ed25519
   ```

   PEM vlož do `.env` jednořádkově s doslovnými `\n` místo řádků, např.
   `CONTROL_LICENSE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n…\n-----END PRIVATE KEY-----`.
   Privátní klíč nikdy neposílej ven, neloguj a necommituj.
4. **Připrav `.env`** podle `.env.example` a compose soubor:

   ```sh
   cp .env.example .env        # doplň CONTROL_ADMIN_TOKEN a klíč
   cp docker-compose.example.yml docker-compose.yml
   chmod 600 .env
   ```

5. **Build a start:**

   ```sh
   docker compose build
   docker compose up -d
   curl -s http://127.0.0.1:8787/healthz
   ```

   Bez Dockeru (Node ≥ 22.5): `CONTROL_ADMIN_TOKEN=… npm start`
   (DB se vytvoří v `./data/`).
6. **Caddy** — doporučeno vlastní subdoména (DNS CNAME `control` → `tatovacesta.cz`, wildcard už existuje):

   ```caddyfile
   control.tatovacesta.cz {
       encode gzip
       reverse_proxy synthesis-control:8787
   }
   ```

   Klientské aplikace na jiném originu potřebují CORS: nastav
   `CONTROL_CORS_ORIGINS=https://zachranar.tatovacesta.cz` (další
   produkty přidej čárkou, nikdy `*`). Alternativa bez subdomény:
   přidej do site bloku domény (před ostatní handlery), služba
   sama běží na kořeni, prefix odřezává `handle_path`:

   ```caddyfile
   handle_path /control/* {
       reverse_proxy 127.0.0.1:8787
   }
   ```

   Pak ověř zvenku: `curl -s https://control.tatovacesta.cz/healthz` a otevři
   `https://control.tatovacesta.cz/admin`.
7. **Záloha DB:** databáze je SQLite soubor na volume `/data`
   (`synthesis-control.sqlite`). Zálohuj konzistentně, např.:

   ```sh
   docker compose exec synthesis-control node -e \
     "const {DatabaseSync}=require('node:sqlite');" # (jen ilustrace přístupu)
   docker run --rm -v synthesis-control-data:/data -v "$PWD":/backup alpine \
     tar czf /backup/synthesis-control-data-$(date +%F).tar.gz -C /data .
   ```

   Jednodušší a bezpečné: krátce zastavit kontejner
   (`docker compose stop`), zkopírovat volume, zase nastartovat. Zálohu
   drž mimo server a ověř obnovení. **Pozor:** pokud podpisový klíč není
   v env, je uložený v DB — ztráta DB = ztráta klíče a všechny vydané
   licenční klíče přestanou platit (klienti si aktivací vyžádají nové, ale
   revoke stav se ztratí). Proto klíč raději do env a DB zálohovat.
8. **Aktualizace:** `git pull` / nová kopie kódu → `docker compose build`
   → `docker compose up -d` → ověř `https://control.tatovacesta.cz/healthz` (verze) a admin UI.

## Přidání další aplikace

```sh
curl -s -X POST https://control.tatovacesta.cz/v1/admin/products \
  -H "x-control-admin-token: $CONTROL_ADMIN_TOKEN" \
  -H "content-type: application/json" \
  -d '{
    "productId": "MOJE_DALSI_APLIKACE",
    "name": "Moje další aplikace",
    "entitlements": ["moje.core"],
    "features": [
      {"key": "beta", "name": "Beta funkce", "description": "",
       "defaultEnabled": false, "sensitive": false}
    ]
  }'
```

Klient pak aktivuje stejným API s novým `productId`. `productId` musí být
velkými písmeny/číslicemi/`_`/`-` (2–64 znaků, začíná písmenem).

## Připravené projekty (1.20.11, 16. 12. 2026)

Matematika se Samem (`MATEMATIKA_SE_SAMEM`) a Samovy minihry
(`SAMOVY_MINIHY`) jsou v registru `src/projects-registry.mjs`
(CZ+SK texty přepínačů; DB zatím seeduje českou variantu) a při
startu se idempotentně seedují ve stavu **`prepared`**
(připravený — veřejně neaktivní):

- V administraci jdou otevřít jako ostatní projekty: samostatné
  ovládání, přepínače, licence (prázdné), menu, přesměrování,
  členství a RBAC oprávnění zvlášť pro každý projekt (společné
  účty/role, omezený účet vidí jen své projekty).
- Veřejné klientské API připravený projekt odmítá jako
  neexistující (`404 unknown_product`): přepínače, limity
  profilů, menu, přesměrování i aktivace instalace. Příprava
  tedy nic veřejně neaktivuje a nespouští žádný server projektu.
- Citlivé/vývojové přepínače jsou výchozí vypnuté a citlivé jdou
  změnit jen s potvrzením: Matematika světy 3.–5. třídy,
  synchronizace, statistiky, zpětná vazba, registrace (světy
  1.–2. třídy zapnuté); Minihry párování, synchronizace,
  statistiky, zpětná vazba, registrace (36 přepínačů her a 3
  věkové kategorie zapnuté). Entitlements jsou prázdné — typy
  licencí ani ceny se přípravou nerozhodují.
- Aktivace je výslovná akce neomezeného administrátora
  (`POST /v1/admin/projects/:id/activate` s `confirm:true`, audit
  `product_activated`; v UI tlačítko v detailu projektu) a patří
  až ke schválené verzi projektu — u Miniher etapa 0.18 / alfa
  0.1.0, u Matematiky po rozhodnutí o licencích. Archivace
  nikdy neaktivovaného projektu se obnoví zpět do `prepared`,
  ne do aktivního stavu (`activated_at`).
- Resolver pro klienty/backend projektu
  (`resolveFeatures` v registru): uložená hodnota z Controlu má
  přednost; při selhání Controlu nebo chybějícím klíči jsou
  citlivé přepínače vypnuté (fail-closed), necitlivé obsahové
  drží výchozí hodnotu pro offline hraní/učení.

## Administrace přepínačů (QA-002, 1.19.2)

Admin UI ukazuje potvrzený stav ze serveru (vč. verze řádku, času
poslední změny a času synchronizace), neuloženou změnu odlišuje a po
chybě se vrací k potvrzenému stavu. Přepnutí posílá
`expectedEnabled`/`expectedVersion`; souběžná změna jiného
administrátora vrátí `409 feature_conflict` s potvrzeným stavem
místo tichého přepsání. Každá změna je v audit logu
(`feature_toggled`, detail `from`/`to`/`version`) a admin UI poslední
změny zobrazuje. Veřejné `GET /v1/products/:id/features` nese
`serverTime` a `featuresUpdatedAt`.

## Plnohodnotná administrace (15. 12. 2026)

Administrace má levou responzivní navigaci sekcí Přehled (zdraví
služeb, verze, počty, čekající úkoly) / Přepínače (historie a audit)
/ Licence (žádosti, schvalování, limity, organizace a učitelé,
instalace) / Dobrovolníci / Uživatelé (účty v mezích RBAC) /
Tickety a podněty (přehled podpory jen z počtů, administrátorské
přiřazení ticketu jen ověřenému dospělému účtu s účinným
`tickets.read`, detail podnětu; odpověď jen dospělému odesílateli
přes systém, nikdy dítěti) / Statistiky (jen anonymní souhrny k=5) /
Bezpečnost a audit / Nastavení systému (jen bool konfigurace,
retence, purge s potvrzením). Sekce Sama jdou přes whitelist proxy
`v1/admin/sam/*` na úzký backend `/api/control-admin/*` a veřejné
statistiky/zdraví; dětské profily, hovory, sync ani trezor v Controlu
nejsou. Bez propojení (`SAM_BACKEND_URL` + servisní token) sekce
poctivě ukážou nedostupnost. Každá mutace je auditovaná v Controlu
i na backendu bez obsahu zpráv a tajemství.

## Jednotná administrace všech projektů Synthesis (15. 12. 2026)

**Všechny administrátorské funkce patří do Controlu, pro všechny
projekty i do budoucna** (rozhodnutí Jiřího 15. 12. 2026 19:45).
Control není administrace jen Bezpečně se Samem: je to jednotná
administrace všech projektů Synthesis. Projekt = produkt Controlu
(`product_id`); nový projekt se zakládá přes `POST /v1/admin/products`
a hned má licence instalací, přepínače funkcí, audit a místo ve
výběru projektu na hlavní stránce administrace, bez nové
administrace jinde. Funkce se řídí podle vybraného projektu: přepínače a licence
instalací jsou per projekt, sekce navázané na backend konkrétního
projektu (u Sama dobrovolníci, uživatelé, tickety, statistiky,
licence Sama) se ukazují jen pro ten projekt. Obsah, média a editor
webu (vč. Puck editoru) běží na plochách aplikace/web téhož
systému se společnými účty, rolemi a auditem.

**RBAC je výchozí model pro všechny projekty:** administrátor
Controlu (účet e-mail + heslo, session, CSRF), dobrovolník jen podle
role a individuálních oprávnění svého projektu/kanálu, nejmenší
přístup (sekce, data i akce jen podle oprávnění, server odmítá
i přímé API), žádný soukromý kontakt s dítětem, žádné dětské
profily/hovory/trezor a audit každé mutace bez tajemství a obsahu
zpráv. Per-projekt oprávnění dobrovolníků dál vynucuje backend
příslušného projektu; nový projekt proto musí před zprovozněním
dobrovolníků přinést vlastní backendové RBAC podle stejného vzoru,
jinak v Controlu běží jen licence/přepínače/audit/menu/přesměrování.

**Dvoustupňové ovládání (Jiří 15. 12. 2026 20:50, lokálně):**
hlavní stránka Controlu je výběr projektu (karty projektů
s počty instalací a funkcí) + tlačítka na globální nastavení
pro všechny projekty (Provoz a stav služeb, Bezpečnost a audit,
Nastavení systému). Po výběru projektu se ukazuje samostatné
ovládání jen toho projektu (Přehled projektu, Přepínače,
Licence, u Sama navíc Dobrovolníci/Uživatelé/Tickety/
Statistiky/Obsah a aplikace/Přehled webu, Menu webu, Přesměrování;
globálně Provoz a stav služeb, Bezpečnost a audit, Nastavení systému)
s návratem „← Všechny projekty“ a drobečkovou navigací.
Žádný select „Všechny projekty“ ani výchozí projekt: bez
výběru projektové sekce neexistují, přepínače/licence/audit
přepínačů se filtrují vybraným projektem a sekce backendu
Sama (vč. jeho nastavení, retence a auditu backendu) se mimo
projekt Sama nenačítají ani neukazují. Globální sekce jdou
otevřít z hlavní stránky i z projektu. Bez hashe v URL se
vždy začíná na výběru projektu; hluboký odkaz na sekci
projektu obnoví naposledy vybraný projekt.

**Oddělení projektů admin účtů (15. 12. 2026, lokálně):** účet má
scope `all` (neomezený; dosavadní účty i nouzový admin token) nebo
`restricted` a pak serverově vidí a mění jen přidělené projekty —
přehled, produkty a přepínače, licence instalací (cizí licence
vypadá jako neexistující) i audit vč. CSV exportu (filtr
`?productId=`; bez něj jen vlastní projekty a vlastní akce bez
projektu). Oprávnění spravuje jen neomezený administrátor
(`GET/PUT /v1/admin/admin-accounts…`, ne vlastní, posledního
neomezeného nejde omezit) nebo CLI
(`create-admin --projects=ID1,ID2` / `--all-projects`); změna platí
okamžitě i pro běžící session a audituje se. Nový projekt zakládá
jen neomezený administrátor. Sekce navázané na backend Sama
(obsah, dobrovolníci, uživatelé, tickety, licence Sama, limity
profilů) patří jen projektu `BEZPECNE_SE_SAMEM`: účet bez něj
dostane 403 a přímé API s cizím `productId` poctivé
`403 project_not_supported` místo podstrčení dat Sama.

**Správa projektů, pozvánky a detaily (etapy 2–3, 15. 12. 2026,
lokálně, nenasazeno):** projekt má popis a stav aktivní/
archivovaný. Název a popis upravuje, archivuje a obnovuje jen
neomezený administrátor v detailu projektu; formulář založení
projektu je na hlavní stránce u výběru projektu. Archivovaný
projekt nejde v Controlu otevřít ani měnit — server odmítá
projektové admin API (`409 project_archived`: instalace,
přepínače, menu, přesměrování i sekce backendu Sama) a smíšený
seznam instalací ho neukazuje. Data (licence, funkce, menu,
audit) zůstávají, detail/členství/historie jsou čitelné a
klientské API aplikace (aktivace, heartbeat, funkce, menu,
přesměrování) se archivací nemění; obnovení je výslovná akce
v detailu. Členství u detailu projektu ukazuje účty s přístupem
a čekající pozvánky; omezený člen vidí jen počty a vlastní účet.
Přehled rolí a oprávnění je v Nastavení systému.

Pozvání administrátora z Controlu místo CLI: neomezený
administrátor přihlášený session vytvoří pozvánku (e-mail,
oprávnění, projekty, platnost 1–168 h, výchozí 72 h). Jednorázový
náhodný token (32 B) se ukazuje právě jednou jako odkaz
s fragmentem `admin#pozvanka=…` (fragment se neposílá serveru
ani do logů proxy), v DB je jen jeho SHA-256 hash a do auditu
se token ani hash nezapisuje. Nová pozvánka na stejný e-mail
starý odkaz zneplatní, zrušení platí okamžitě a pokusy o přijetí
zamyká stejný rate limit jako přihlášení. Heslo si pozvaný
nastavuje sám (min. 12 znaků, scrypt jako ostatní účty), žádné
heslo se neposílá ani nezobrazuje a automatické přihlášení není.
Výchozí oprávnění pozvaného je omezené bez projektu: po přijetí
žádný projekt nevidí ani přes API, dokud mu ho správce nepřidá;
neomezený účet jde pozvat jen s výslovným potvrzením. CLI
`create-admin` zůstává nouzová cesta a reset hesla.

Detailní obrazovky mají jeden vzor (drobečky Projekty › projekt
› sekce › detail, akce, pole, historie z auditu) pro licenci
(žádost/organizace), instalaci, uživatele, tiket s vláknem
(původní zpráva + interní poznámky a odeslané odpovědi
z backendu Sama) a funkci; inline akce v seznamech zůstávají.
Historie entity se čte z auditu Controlu přesnými filtry
(`licenseId`, `featureKey`, `target`) a u entit Sama i z auditu
backendu, vždy v mezích oprávnění účtu a bez obsahu zpráv.

**Menu editor a přesměrování (15. 12. 2026, lokálně):** per projekt
data v Controlu — menu (klíč + jazyk cs/sk/…, název) s položkami
(label, jen interní cesta / https / mailto / tel, rodič, pořadí,
target `_self`/`_blank`, enabled; strom max. hloubky 4, cykly a
mazání rodiče s dětmi se odmítnou, pořadí se ukládá jako přesný
seznam všech položek) a přesměrování (zdrojová cesta bez query
unikátní v projektu, cíl interní/https, status 301/302/307/308,
enabled, jazyk `all`/cs/sk/…, poznámka; přímé i řetězové smyčky se odmítnou). Admin CRUD
je pod `/v1/admin/projects/:productId/menus|redirects`, jen pro
projekt účtu, mutace se session + CSRF (nebo nouzovým tokenem) a
každá se audituje s `productId`. Web čte veřejně
`GET /v1/products/:productId/menus?lang=` (jen zapnuté položky jako
strom) a rozlišuje přesměrování přes
`GET /v1/products/:productId/redirect?path=` (celý seznam pravidel
se ven nedává).

Doplněné funkce (15. 12. 2026, lokálně, bez nasazení): účet
administrátora v Nastavení (změna hesla s ověřením současného,
politikou min. 12 znaků, CSRF, auditem bez hesla a odhlášením
ostatních session; seznam vlastních session bez tokenů; odhlášení
ostatních session — endpointy jen pro session admina, nouzový
`x-control-admin-token` nestačí), export auditu Controlu do CSV
podle aktivního filtru (redakce tajemství, ochrana proti CSV
formula injection), globální hledání sekcí a akcí v hlavičce
(klávesa `/`, Enter otevře první výsledek, mobilní použitelnost),
Přehled s rychlými odkazy (web, aplikace, novinky a obsah, Control,
stav služeb) a stavem/verzemi služeb bez osobních údajů a náhledy
médií v knihovně médií (miniatura s alt textem, jen bezpečná
adresa obrázku, CSP `img-src 'self' data: https:` na plochách
Control/aplikace/web).

**Menu webu a Přesměrování (15. 12. 2026, lokálně):** administrace
má sekce Menu webu a Přesměrování napojené na backend API
`/v1/admin/projects/:productId/menus|redirects` podle projektu
vybraného na hlavní stránce (menu i přesměrování patří vždy jen
jemu a sekce navázané na backend Sama se mimo projekt Sama
skrývají).
Menu: založení/úprava/smazání menu (klíč + jazyk cs/sk),
položky jako strom do hloubky 4 (text, bezpečná adresa,
nadřazená položka, stejné/nové okno, zapnuto/vypnuto),
pořadí šipkami nahoru/dolů přes `items/order`; server odmítá
cykly, příliš hluboké vnoření i mazání položky s podpoložkami.
Přesměrování: seznam, založení/úprava/vypnutí/smazání
(původní cesta, nová adresa, 301/302/307/308, jazyk
oba/cs/sk, poznámka, zapnuto); server odmítá duplicity
a smyčky. Každá mutace jde přes session + CSRF a audituje se.
Uložená data čte web přes veřejné API projektu
(`GET /v1/products/:productId/menus|redirect`); samotné
vykreslení menu a vynucení přesměrování na adrese zajišťuje
web/server projektu. Prvky navigace a patičky jednotlivých
stránek Sama jsou dál prvky webu (`kind=nav/footer`) v editoru
webu (hluboký odkaz `web-admin#menu-cs|sk`, oprávnění
`web.content.*`, koncept → náhled → publikace; přidat/odebrat
prvek stránky editor bloků zatím neumí).

**Obsah a aplikace — obsluha Sama z Controlu (15. 12. 2026,
lokálně):** sekce Obsah a aplikace je rozcestník všech oblastí
Sama s poctivým stavem. Přímo v Controlu: přepínače, licence,
dobrovolníci, tickety/podněty (stav, mazání, schvalování),
statistiky, menu a přesměrování. Na plochách téhož systému
(společné účty, role, audit; vyžadují účet Sama s oprávněním):
obsah aplikace a knihovna médií na ploše Aplikace
(`app.content.*`), web a média na ploše Web (`web.content.*`),
odpovědi na tickety na ploše Aplikace. Zatím z Controlu nejde:
scénáře tísňových hovorů, výukové moduly/světy/aktivity
a obrázky aktivit — jsou součástí balíčku aplikace (scénáře
navíc podléhají odborné revizi) a editační API pro ně
neexistuje; UI to říká poctivě a žádné falešné ukládání
nenabízí. V Nastavení systému je navíc obsluha admin účtů
a jejich oprávnění k projektům (`GET/PUT
/v1/admin/admin-accounts…`, jen neomezený administrátor,
ne vlastní účet, posledního neomezeného nejde omezit)
a založení nového projektu (`POST /v1/admin/products` vč.
přepínačů zadaných při založení).

**Provoz a bezpečnost + web a obsah (etapy 6–7, 15. 12. 2026,
lokálně, nenasazeno):** globální sekce Provoz a stav služeb
ukazuje stav a verze všech služeb z týchž kontrol jako
status.tatovacesta.cz (`/check/web|app|api|control|mail`,
APK sdílí kontrolu backendu) s časem kontroly, jednotný
provozní přehled, lehkou diagnostiku (verze, zdraví DB,
poslední chyby jen jako druh události a čas, jen neomezenému
administrátorovi) a bezpečnostní souhrn; plný bezpečnostní
přehled citlivých přepínačů (stav vs. výchozí, upozornění nad
výchozím nastavením, detail a cesta do Přepínačů) je v sekci
Bezpečnost a audit. Holý odkaz na healthz z hlavní stránky
i rychlých odkazů zmizel. Sekce Přehled webu (jen projekt
Sama) je přehled místo rozcestníku: počty stránek/prvků/
konceptů/právních stránek/SEO, samostatný seznam stránek
CZ/SK s hledáním a filtry, nastavení webu (menu, přesměrování,
editor) a SEO vybrané stránky (title, description, canonical,
OG… z read-only backend `GET /api/control-admin/web-overview`
přes whitelist proxy). Každá stránka/prvek/SEO se upravuje
hlubokým odkazem `web-admin#stranka?lang=&page=&mode=&key=`
v editoru webu přes koncept → schválení jiným → publikace;
právní texty jen administrátor s potvrzením a verzí podmínek.
Plocha Web má nad editorem seznam stránek a tlačítko SEO
prvky stránky. freeCall/safetyExit/převod profilů se
nezapínají, žádná dětská data.

## Dobrovolníci Bezpečně se Samem

Administrace má kategorii Dobrovolníci (schvalování e-smluv, role,
štítek role, individuální oprávnění nad rámec role, školení, ověření
totožnosti, oznámení a moderace interní komunikace, audit).
Dobrovolníci sami pracují na `/volunteer`: přihlášení účtem Bezpečně
se Samem (heslo ověřuje backend Sama přes servisní token, Control ho
neukládá), vlastní session cookie + CSRF, záložky jen podle
oprávnění (přehled, podněty, tickety uživatelů, interní komunikace).
Striktní nejmenší přístup (Jiří 15. 12. 2026): dobrovolník vidí jen
sekce, data a akce své práce podle role a individuálních oprávnění;
přepínače, licence, účty, statistiky, audit ani nastavení
dobrovolnická session neotevře a server je odmítne i přímým API
(matice rolí v backend `test-least-access.mjs`). Oznámení, vlákna
a chat jsou jen interní komunikace dobrovolníků; komunikace
s uživateli běží výhradně přes ticket systém. Bez soukromých zpráv
a bez příloh; zprávy se mažou po 12 měsících (backend).

## Sjednocená administrace web / aplikace / Control (15. 12. 2026 17:45)

Všechny tři administrace jsou jeden systém propracovaný jako
WordPress, bez pluginů: společné účty, role, oprávnění a audit,
navigace ploch Control (`/admin`) / Aplikace (`/volunteer`) / Web
(`/web-admin`) viditelná jen s oprávněním pro danou plochu.
Sdílený editor obsahu (`src/cms.mjs`) na ploše dobrovolníka
(kanály web+aplikace podle `web.content.*` / `app.content.*`) i
v administraci webu (výhradně kanál web): kategorie, štítky,
perex, plánování publikace, úprava konceptu (`PATCH content/:id`),
náhled, historie revizí, filtr podle stavu/kategorie a knihovna
médií (nahrání obrázku PNG/JPEG/WebP/GIF max 2 MB s povinným
alt textem, seznam, vložení do obsahu vč. náhledového obrázku).
Dashboard ukazuje počty obsahu (koncepty / čeká na schválení /
publikováno / naplánováno). Whitelist proxy je rozšířený přesně
o `PATCH content/:id`, `GET content/:id/revisions|preview` a
`GET/POST media` (web-admin proxy vynucuje kanál web i u médií,
revizí, náhledu a úpravy); větší limit těla (obsah 128 kB, média
3 MB) platí jen pro tyhle cesty. Autor si vlastní obsah dál
neschválí; oprávnění ověřuje backend při každé akci.

Administrace webu má navíc vizuální editor prvků statických
stránek („Stránky a prvky webu", `webBlocksScript` v
`src/cms.mjs`): výběr jazyka (cs/sk) a stránky z faset
`GET web-blocks?limit=1`, klikací náhled celé stránky složený
z bloků (`GET web-blocks/preview?lang&page`, účinné hodnoty
v pořadí stránky), klik na prvek otevře editor (koncept →
náhled → publikace, revize a návrat na revizi), seznam prvků
a hledání ve všech stránkách se stránkováním po 1000.
Editor se řídí tvarem hodnoty (`shape` text/link/image/attr,
hodnoty `{text, href}`, `{src, alt}`, případně `{…, attr}`),
ne druhem bloku (`kind` text/link/image/nav/footer/legal);
právní bloky jen administrátor s aktuální `termsVersion` a
potvrzením. Živá stránka z pevného originu
`https://zachranar.tatovacesta.cz` je jen sandboxovaný
iframe/odkaz pro vizuální kontrolu (CSP `frame-src` jen pro
tento origin; klikání v cross-origin iframe se nečte, HTML
se přes proxy netahá). Proxy `v1/web-admin/workspace/*`
pouští bloky přesně jako `GET web-blocks` (sanitizované
filtry `lang/page/section/kind/status/q/limit/offset/legal`),
`GET web-blocks/preview?lang&page`, `PATCH web-blocks/:key`,
`POST web-blocks/:key/publish|revert` a
`GET web-blocks/:key/revisions|preview`, kde `key` je řetězec
`page:lang:selector:occurrence` poslaný jako jeden
URL-encoded segment (proxy ho ověří a backendu pošle znovu
zakódovaný; žádné další cesty ani traversal, v ploše
aplikace bloky nejsou).

## Konfigurace (env)

| Proměnná | Výchozí | Popis |
|---|---|---|
| `CONTROL_ADMIN_TOKEN` | — | Nouzový fallback přes hlavičku; bez něj a bez admin účtu admin vrací 503 |
| `CONTROL_SESSION_TTL_HOURS` | `12` | Absolutní expirace session (1–168 h) |
| `CONTROL_COOKIE_SECURE` | `true` | `false` jen pro lokální vývoj bez HTTPS |
| `CONTROL_LICENSE_PRIVATE_KEY` | generováno do DB | Ed25519 PEM, smí mít doslovné `\n` |
| `PORT` | `8787` | Port služby |
| `HOST` | `0.0.0.0` | Bind adresa (v compose jen localhost ven) |
| `CONTROL_DB_PATH` | `./data/synthesis-control.sqlite` | Cesta k SQLite DB |
| `CONTROL_RETENTION_DAYS` | `180` | Retence neaktivních instalací |
| `SAM_BACKEND_URL` | — | Interní adresa backendu Bezpečně se Samem pro sekce Sama a Dobrovolníci (např. `http://zachranar-api:3001`) |
| `SAM_VOLUNTEER_SERVICE_TOKEN` | — | Servisní token pro `/api/volunteer-admin/*`, licence/limity a úzký `/api/control-admin/*` backendu (min. 32 znaků); stejná hodnota v backend `.env` jako `VOLUNTEER_SERVICE_TOKEN`. Bez obojího jsou sekce Sama a Dobrovolníci vypnuté |

## Testy

```sh
npm test   # vč. test/volunteers.test.mjs, test/volunteer-workspace.test.mjs a test/full-system.test.mjs
```

Pokryto: idempotentní aktivace, podpis a payload tokenu, země bez volby,
heartbeat, revoke/restore, výmaz, admin auth 401/503, citlivé funkce 409,
registrace produktu, neznámý produkt, retence, rate limit, admin UI/CSP,
přihlášení/odhlášení, cookie a session expirace, CSRF, rate limit
a zámek přihlášení, dva admin účty a audit aktéra, migrace/seed
(`vault`/`extendedSync` false, `freeCall:false` zachováno), CLI
založení účtu vč. odmítnutí bez terminálu.

## Struktura

```
package.json                  verze 1.20.12, scripts start/test/create-admin
src/index.mjs                 vstupní bod (start z env)
src/server.mjs                API, DB, licence, rate limit, retence
src/auth.mjs                  hesla (scrypt), session, CSRF, cookie
src/create-admin.mjs          CLI založení/resetu admin účtu (interaktivně)
src/admin.mjs                 přihlašovací stránka + admin UI
src/volunteer.mjs             pracovní plocha dobrovolníka (aplikace)
src/web-admin.mjs             administrace webu (jen kanál web)
src/cms.mjs                   sdílený editor obsahu + knihovna médií
src/project-admin.mjs         per-projekt oprávnění, menu, přesměrování
src/projects-registry.mjs     registr připravených projektů + resolver
test/nove-projekty.test.mjs   připravené projekty, RBAC, aktivace, migrace
test/project-separation.test.mjs  oddělení projektů, menu, přesměrování
test/project-home.test.mjs        dvoustupňové ovládání, výběr projektu
test/control.test.mjs         testy (node --test)
test/admin192.test.mjs        potvrzený stav přepínačů (QA-002)
test/admin-login.test.mjs     přihlášení, CSRF, zámek, dva účty, migrace
Dockerfile                    node:22-alpine, non-root, volume /data
docker-compose.example.yml    příklad (bind jen 127.0.0.1)
.env.example                  šablona bez skutečných hodnot
```


## CMS hub a Synthesis API klíče (1.20.12, 16. 12. 2026)

Lokálně, nenasazeno. Control jako centrální CMS pro desítky vlastních
projektů: horní admin lišta, levé menu (síťová administrace →
administrace projektu: Nástěnka, Obsah, Správa), mobil hamburger +
spodní navigace. Každý projekt se připojí vlastním Synthesis API
klíčem (server-to-server identita projektu/prostředí, scopes,
hash v DB, hodnota jen jednou při vytvoření, rotace/zneplatnění,
audit) — odděleně od licenčních klíčů instalací i admin účtů lidí.
Heartbeat hlásí manifest schopností projektu; prepared projekt ani
s klíčem není veřejně aktivní. Návrh a přepracování předchozího
Synthesis CMS/API pokusu pro naše účely:
`workspace/vibecoding/control-audit-struktury-2026-12-16/`.

## Onboarding dobrovolníků ke konektoru a stránka /muse (1.20.15, 17. 12. 2026)

Lokálně připravené, nenasazené (produkce 1.20.13; nasazení až po 1.20.14).
Neomezený administrátor přihlášený session v sekci Agentní tokeny schválí
onboarding konkrétního dobrovolníka (ID + e-mail ověřené upstream):
maximální scopes podle presetu role odvozeného z RBAC oprávnění (lze
zúžit), projekt jen Bezpečně se Samem, maximální expiraci tokenu (výchozí
90 dní) a platnost schválení. Dobrovolník si token vydá sám na stránce
„Můj Muse konektor“ po přihlášení a upstream ověření role/e-smlouvy/
školení; hodnotu vidí právě jednou jen on, v DB je jen hash, admin vidí
jen metadata. Jeden aktivní samoobslužný token, rotace starý zneplatní
okamžitě, zneplatnění schválení zneplatní i token, schránka jen s opt-inem
dobrovolníka, `licences:read` a `admin:write` nikdy.

Veřejná stránka `GET /muse` (noindex, jen GET, bez session a dat) je hlavní
vstup pro dobrovolníka i jeho Muse: kopírovatelný příkaz, předpoklady,
scopes podle role a bezpečnostní pravidla. `GET /muse/connector.json` je
strojový manifest (provider, host, bearer auth, minimální verze 1.20.15,
scopes, whoami, hranice automatizace) a
`GET /muse/synthesis-control-connector-volunteer.tar.gz` servíruje archiv
přibalený v `public/muse/`; SHA-256 se počítá za běhu z přibaleného
souboru. Pilot se skutečným cizím Muse je NOT_VERIFIED.

## Detailní návod pro dobrovolníky /muse/navod (1.20.16, 17. 12. 2026)

Lokálně připravené, nenasazené. Jiří 17. 12. 2026 10:35 schválil zabalit
detailní návod pro dobrovolníky do další verze jako součást stránky
`/muse`. Návod je podstránka `GET /muse/navod` (jedno téma na stránku,
mobil především), odkazovaná ze stránky `/muse` i z manifestu
`connector.json` (`documentation.guide`). Obsah: kdo co dělá ručně a co
Muse, předpoklady, připojení krok za krokem s kopírovatelným příkazem,
co konektor umí a neumí, práce s Muse, přechod z ChatGPT (Custom GPT na
osobních účtech vytvořit nejde, MCP plugin s OAuth se připravuje),
Notion (vlastní vs. projektový, struktura, nahrávání podkladů, zákazy),
formát zprávy Sofii přes schránku, bezpečnost tokenu a checklist.
Kopírovatelné příkazy jsou v blocích s tlačítkem.

Veřejná stránka dál jen GET, noindex, bez session/cookies/dat/tokenu,
bezpečnostní hlavičky a rate limit jako `/muse`, žádný externí skript.
Minimální verze pro konektor zůstává 1.20.15 a helper archiv se nemění,
protože 1.20.16 přidává jen návod a odkazy, ne změnu API ani onboardingu.
Žádná migrace DB navíc oproti 1.20.15. Pilot se skutečným cizím Muse
je NOT_VERIFIED.

## Automatický rozcestník projektů (1.20.17, 17. 12. 2026)

Lokálně připravené, nenasazené. Jiří 17. 12. 2026 schválil lokální
přípravu veřejného i interního rozcestníku projektů napojeného na
Control, včetně ručního záznamu Tátova cesta na hlavní doméně
`tatovacesta.cz` (jen karta s odkazem, přístup na hlavní doménu
není potřeba).

- Registr karet `project_directory_entries` je oddělený od
  licenčních produktů: záznam může být propojený na produkt, nebo
  ruční bez produktu. Každý produkt bez záznamu dostane při startu
  i hned po založení automaticky skrytý návrh karty (slug
  z `product_id`, název z produktu, pořadí za posledním). Nový
  projekt se veřejně přidá jen doplněním odkazu a zapnutím
  viditelnosti v globální sekci Rozcestník projektů — bez nového
  nasazení na VPS a bez úpravy webu.
- Počáteční karty (seed jen jednou, úpravy se nepřepisují):
  Tátova cesta a Bezpečně se Samem veřejné, Matematika se Samem
  a Samovy minihry skryté s označením Připravujeme a bez odkazu.
- Veřejné výstupy jen GET, bez session/cookies/osobních dat,
  s rate limitem, krátkou cache a ETag: stránka `GET /projekty`
  (slovensky `?lang=sk`, fallback na češtinu), JSON
  `GET /v1/public/projects` s `Access-Control-Allow-Origin: *`
  jen pro tento veřejný GET a obecný vkládací skript
  `GET /projekty/embed.js` (cíl/jazyk/kategorie/API přes data
  atributy, karty přes DOM a `textContent`). Vložení úryvku na
  konkrétní web musí jednou udělat někdo s přístupem tam; pak se
  seznam aktualizuje sám z Controlu. Totéž rozhraní použije i
  každý další web nebo portál, který se na Control napojí později.
- Viditelnost není aktivace: připravený projekt se po výslovném
  zapnutí ukáže jen jako Připravujeme a jeho přepínače, licence
  ani API dál veřejně neexistují; archivovaný propojený projekt
  se veřejně neukáže nikdy. Veřejná karta musela mít platnou
  https adresu (od 1.20.25 může být i bez adresy, viz níže).
- Interní API `GET/POST/PATCH/DELETE /v1/admin/project-directory`:
  upravovat, zakládat, mazat a měnit viditelnost smí jen neomezený
  administrátor v Controlu; omezený účet vidí jen záznamy svých
  projektů a veřejné ruční záznamy. Ruční záznam jde smazat
  s potvrzením, propojený jen skrýt. Každá mutace je v auditu
  (`directory_entry_created/updated/deleted`). Agentní token
  konektoru rozcestník měnit ani publikovat nemůže, ani se scopem
  `admin:write` (tvrdý zákaz `directory.publish`).
- Migrace je aditivní a idempotentní; návrat kódu tabulku nechá
  bez škody být. Minimální verze pro konektor zůstává 1.20.15,
  helper archiv se nemění. Nasazení, produkční chování i vložení
  embedu na hlavní doménu jsou NOT_VERIFIED.

## Služby Synthesis: launcher a skupina (1.20.25, 21. 12. 2026)

Lokálně připravené, nenasazené (fronta nasazení obsazená).
Jiří 21. 12. 2026 schválil lokální přípravu vlny 1 společné
nabídky Služby Synthesis načítané z Controlu.

- `GET /v1/public/projects?view=launcher` (CZ+SK přes `lang`)
  navíc vrací veřejné karty bez adresy jako připravované
  (`url: null`, `status` i `badge` `coming_soon`, neklikací)
  a pole `skupina` (`sam` rodina Sama, `synthesis` hlavní
  projekty, `ostatni` další projekty Synthesis; výchozí
  `synthesis`). Pole `skupina` je aditivně i v default
  pohledu. Default pohled, stránka `/projekty` a embed dál
  ukazují jen karty s adresou. Neznámý `view` je 400
  `invalid_view`. Cache 60 s, ETag (nově i podle pohledu)
  a CORS `*` jen pro veřejný GET beze změny.
- Skryté karty ven nejdou ani v launcheru, archivované
  nikdy. Publikování (i karty bez adresy) dál jen neomezený
  administrátor; viditelnost není aktivace. Nová karta ani
  automatický návrh projektu se sám nepublikuje.
- Veřejné adresy karet i `healthUrl`/`versionUrl` jen
  z allowlistu `tatovacesta.cz` + subdomény, https bez
  credentials, fail-closed i při ručním zásahu do DB (karta
  s cizí adresou ven nejde celá, cizí endpoint padá na
  `null`); v administraci cizí adresu nejde uložit.
- Sloupec `skupina` aditivní idempotentní migrací, návrat
  kódu ho nechá bez škody být. Jednorázový backfill známých
  karet rodiny Sama a dalších projektů (jen z výchozí
  hodnoty, značka v meta, viditelnost ani adresy se nemění,
  nic se nepublikuje). Skupina se nastavuje v administraci
  rozcestníku u karty.
- Seed nové připravované karty nezakládá ani nepublikuje;
  přesný seznam karet k založení/publikování administrátorem
  je v runbooku vlny
  (`sluzby-synthesis-2026-12-21/VLNA1-CONTROL-1.20.25.md`).
  Živá data se touto verzí sama nemění.

## Klíče Synthesis ID a endpointy stavu (1.20.19, 17. 12. 2026)

Lokálně připravené, nenasazené, část vlny SYN-VLNA-2026-12-01.
Vychází z nasazené 1.20.17 (rozcestník /projekty), neobsahuje
MCP+OAuth z 1.20.18.

- Registr projektů Bezpečně se Samem, Samovy minihry
  a Matematika se Samem nese klíče `synthesisId`,
  `synthesisIdProfiles` a `crossAppUnlock` (CZ+SK texty).
  Klíč i u Sama je nutný: backend čte přepínače per projekt
  a chybějící klíč znamená vypnuto, takže bez klíče u Sama
  by globální zapnutí nikdy nenastalo. Všechny tři jsou
  citlivé, výchozí vypnuté (fail-closed), seed chybějící
  řádky doplní vypnuté a existující stav nikdy nepřepíše.
  Nasazení samo nic nezapíná; pilot zapíná po jednom.
- Měnit je smí jen neomezený administrátor přihlášený
  v Controlu (s potvrzením citlivého přepínače). Agentní
  token je nemění nikdy — ani se scopem `admin:write`,
  ani se schvalovacím záznamem — a omezený admin účet
  také ne. Vynucuje server v admin handleru i v zrcadle
  konektoru.
- Karta rozcestníku může nést volitelné `healthUrl`
  a `versionUrl` (jen platné https bez přihlašovacích
  údajů) pro stránku stavu služeb. Veřejné API
  `/v1/public/projects` je vrací jen u viditelných karet,
  skrytá karta endpointy ven nedává. Migrace sloupců je
  aditivní a idempotentní, návrat kódu je nechá bez škody.
- Číslo verze 1.20.19: čtyřdílné 1.20.17.1 by rozbilo
  semver v package.json i řazení verzí, proto další číslo
  v řadě. Balíček 1.20.18 (MCP+OAuth, SHA
  2d4a6ee61260b3bdf7172d675139495476cd1a37e09be7b504d958090926b451)
  se po nasazení 1.20.19 už nenasazuje (byl by to downgrade
  bez klíčů Synthesis ID); zůstává auditním artefaktem
  a po nezávislém auditu se jeho diff rebasuje na aktuální
  verzi (číslo 1.20.20 mezitím patří předělání administrace
  agentních tokenů níže) s novým SHA a novým schválením
  Jiřího.
- Bezpečnostní oprava (revize téhož balíčku 1.20.19,
  nález 17. 12. 2026 ~21:15): dispatch `/v1/agent/admin/*`
  v nasazené 1.20.17 technicky nevynucoval hard-deny
  `accounts.manage` / `roles.manage` (blokoval jen
  `account/*`, `.csv`, rozcestník a citlivé přepínače),
  ačkoli politika a dokumentace konektoru správu účtů
  a rolí zakazují. Nově politika řadí obě akce mezi
  „never“ i pro `admin:write`, dispatch mutace účtů/rolí
  odmítá 403 `hard_deny` (oprávnění admin účtů, pozvánky,
  role uživatelů Sama, role/oprávnění dobrovolníků,
  schvalování e-smluv/školení/identity, vlastní účet
  a heslo) a stejný zákaz drží i admin handlery jako
  druhá pojistka. Schvalovací záznam zákaz nepřebije
  a pro tyto akce ho ani nejde vydat. Čtení seznamů
  a správa člověkem v Controlu beze změny. Nasazená
  1.20.17 mezeru dál má; oprava jde až s 1.20.19.
- Stránka Agentní tokeny (revize téhož balíčku 1.20.19,
  Jiří 17. 12. 2026 21:07): projekty se vybírají
  zaškrtávátky z potvrzeného seznamu projektů včetně volby
  Všechny projekty (ALL) místo ručního psaní ID; práva
  (scopes) jdou vybrat všechna nebo výběr zrušit (u
  dobrovolníka jen práva, která smí mít — `licences:read`
  a `admin:write` nikdy); hodnota tokenu jde zkopírovat
  tlačítkem jen při jednorázovém zobrazení po vytvoření či
  rotaci (clipboard API s ručním fallbackem a potvrzením),
  v seznamu se hodnota nezobrazuje a v DB je dál jen hash.
  Části vytvoření / seznam / onboarding (a politika) jsou
  vizuálně odlišené, mobil především, text min. 15 px.
  Serverové oprávnění beze změny: ALL i `admin:write` jen
  AI agent, vydává jen neomezený administrátor, dobrovolník
  jen Bezpečně se Samem v průniku s RBAC, klíče Synthesis
  ID agentní token nemění nikdy.
- Minimální verze pro konektor zůstává 1.20.15, helper
  archiv se nemění. Nasazení a produkční chování jsou
  NOT_VERIFIED.

## Administrace agentních tokenů (1.20.20, 17. 12. 2026)

- Stránka `/admin#agenttokeny` kompletně předělaná (Jiří
  17. 12. 2026 22:33): přehled nahoře (aktivní tokeny,
  schválení aktivní/čekající na vydání, prošlá schválení,
  tokeny před expirací do 14 dní, nikdy nepoužité aktivní),
  seznam tokenů s hledáním a filtry (osoba/klient, stav,
  expirace) seskupený podle osoby a klienta, detail osoby
  (stav onboardingu krok za krokem, tokeny a schválení
  s akcemi, kopírovatelné odkazy `/connect` a `/muse`,
  příkaz pro Muse v jednom bloku, zpráva do schránky jen
  s opt-inem, historie z auditu bez tajemství).
- Picker dobrovolníka sdílený pro onboarding, vytvoření
  dobrovolnického tokenu i opt-in: serverové hledání bez
  diakritiky a stránkování nad upstream seznamem rolí
  (`GET /v1/admin/agent-volunteers?q=&limit=&offset=`,
  limit max. 25), karty se jménem/e-mailem, rolí,
  e-smlouvou, školením (chybějící údaj v seznamu poctivě
  „neznámé“), opt-inem, schválením, tokeny, presetem práv
  a důvody nezpůsobilosti. Způsobilost a preset pro
  vrácenou stránku ověří server přesně upstream `me`
  (omezená souběžnost 5); nezpůsobilí jsou pro schválení
  nevolitelní. Ruční pole ID/e-mailu v hlavním toku
  nejsou, e-mail se po výběru doplní sám jen ke čtení.
  Bez propojeného backendu Sama picker fail-closed 503.
  Audit čtení seznamu nese jen počet a délku dotazu,
  žádné e-maily.
- Nové endpointy jen pro neomezeného administrátora
  přihlášeného session: picker výše,
  `GET /v1/admin/agent-people/:subjectId` (schválení,
  tokeny, opt-in, zprávy jen metadata, audit historie
  osoby max. 100 bez tajemství) a
  `POST /v1/admin/agent-messages` (jen dobrovolníkovi
  s opt-inem, limity jako existující schránka, audit bez
  předmětu i těla). Agentní token Sofie i nouzový token
  dostanou 403 a zamítnutí se audituje
  (`agent_people_denied`).
- Štítek klienta (`client_label`, výchozí `Muse`) u
  schválení i tokenu, idempotentní migrace obou tabulek;
  samoobslužné vydání i rotace ho dědí ze schválení,
  admin rotace z původního tokenu. Formulář schválení:
  preset práv předzaškrtnutý s CZ vysvětlením, zúžení
  možné, nad preset vypnuté v UI a odmítnuté serverem,
  projekt Sam pevně, souhrn před uložením + potvrzení.
- Automatické generování názvu agenta (Jiří 17. 12. 2026
  22:37): slug z jména dobrovolníka (jinak části e-mailu
  před @) a klienta bez diakritiky (např.
  `jan-novak-muse`), kolize s aktivními názvy řeší
  přípona `-2`, `-3` (u schválení se počítají i aktivní
  schválení a jejich budoucí tokeny). Živý náhled ve
  formuláři (`onboardingAgentName` /
  `onboardingAgentNamePreview`, `agentTokenName` /
  `agentTokenNamePreview`), ruční úprava povolená, server
  vynutí tvar (neplatný 400) i unikátnost mezi aktivními
  tokeny a schváleními (duplicitní 409 s českou chybou).
  Rezervovaná jména (`sofie`, `admin`, `administrator`,
  `system`, `synthesis`, `control`, `root`, `support`)
  i jejich varianty smí jen přesně `sofie` agentního
  Sofie; druhý aktivní token `sofie` vytvořit nejde,
  rotace existujícího název zachová. Samoobslužný token
  název dědí ze schválení (`agent_name`). Existující
  duplicity v DB start ani seznam neshodí a tiše se
  nemění; seznam vrací `duplicateActiveNames` a přehled
  je varovně označí (záměna identity v auditu).
- OAuth ani MCP v 1.20.20 nejsou: větev 1.20.18 čeká
  nezávislý bezpečnostní audit a rebase; UI to poctivě
  uvádí a žádné OAuth tlačítko ani granty nefinguje.
  `/connect` je alias veřejné onboarding stránky `/muse`.
- Nasazení a produkční chování jsou NOT_VERIFIED;
  produkce zůstává 1.20.19, dokud Jiří neschválí balíček.

- Bezpečnostní oprava správy tokenů (nález 17. 12. 2026
  22:40 z živého testu jiného Muse): dispatch
  `/v1/agent/admin/*` v 1.20.19 blokoval účty/role,
  rozcestník, klíče Synthesis ID a `.csv`, ale ne
  `agent-tokens`, `agent-policy`, `agent-approvals`,
  `agent-messages`, `agent-message-optins` ani
  `agent-onboarding` — agentní token s `admin:write` si
  přes zrcadlo mohl vytvářet/rotovat/zneplatňovat tokeny
  (perzistence oprávnění), měnit politiku a vydávat
  schválení. Nově fail-closed oběma vrstvami jako účty/role
  v 1.20.19: (a) dispatch hard-deny `tokens.manage`
  (nová akce mezi „never“ v `agent-policy.mjs`) pro
  mutace správy tokenů i se schvalovacím záznamem a pro
  čtení seznamu dobrovolníků/detailu osoby; (b) druhá
  pojistka v admin handlerech — mutace jen neomezený
  admin session, agentní subjekt i nouzový token 403
  s auditem. Čtení seznamu tokenů, politiky a schválení
  (jen metadata) přes zrcadlo dál jde; seznam
  dobrovolníků s e-maily a detail osoby nikdy. Produkční
  1.20.19 díru dál má do nasazení 1.20.20; proti produkci
  se nevyužila. Aktivní je v produkci jediný token č. 3
  `sofie` (expirace 17. 12. 2027), tokeny 1, 2, 4, 5 jsou
  zneplatněné.
- Whoami `/v1/agent/me`: `subjectType`, `name`,
  `roleLabel` česky („agent Sofie“ / „dobrovolník:
  <role>“), `tokenId`, `prefix`, `clientLabel`, scopes,
  projekty, expirace, `writeEnabled`/`adminWrite`. Pole
  `role` zůstává zpětně kompatibilní (dobrovolník
  skutečnou roli, agent `null`). Audit agentních akcí
  nese název agenta + id tokenu + prefix. Rezervovaná
  jména i varianty (`sofie-2`, `admin-*`, `system-*`)
  smí jen přesně `sofie` agentního subjektu; generovaný
  název dobrovolníka s rezervovaným prvním segmentem
  dostane prefix `dobrovolnik-`. Unikátnost názvu při
  vytvoření drží transakční kontrola (částečný unikátní
  index by spadl na historických duplicitách a rozbil
  rotaci).

## Nové rozvržení administrace (1.20.21, 18. 12. 2026)

Etapy 1–3 nového rozvržení schválené Jiřím 18. 12. 2026
18:46 Europe/Prague (návrh v3 vč. spodního menu). Jen
rozvržení a navigace; API, konektor, oprávnění/RBAC,
citlivé přepínače se schvalovacím záznamem ani
bezpečnostní oprava správy tokenů z 1.20.20 se nemění.
Lokálně připravené, nenasazené.

- **Pevné menu a kontext:** levý tmavý sidebar,
  hierarchické menu s podmenu (vzor WordPress/Joomla),
  jedno menu všude stejně — Globální (Přehled, Projekty,
  Agenti a konektory, Provoz a audit, Nastavení) +
  Projekt: <název> (Nástěnka projektu, Obsah, Lidé a
  role, Podpora, Licence a klíče). Horní lišta: drobečky,
  přepínač projektu (hledání bez diakritiky, nedávné
  první, odznaky pozornosti, položka Globální, přepnutí
  zachová sekci), command palette (Ctrl/Cmd+K i ťuknutí,
  skupiny Nedávné/Sekce/Akce), účet, nápověda. Mobil:
  spodní menu Přehled (odznak) · Projekty · Hledat
  uprostřed vystouplý kruh · aktuální projekt názvem ·
  Menu sheet zdola; SVG ikony, popisky vždy, aktivní
  pilulka, cíle min. 44×44, safe-area. Sekce, kterou
  projekt nemá, je šedě s vysvětlením; položky bez
  oprávnění se nezobrazí.
- **Sloučená témata záložkami:** Obsah (Stránky webu,
  Obsah aplikace, Menu webu, Přesměrování, Média);
  Licence a klíče (Licence, Instalace, API klíče,
  Přepínače funkcí, nastavení backendu Sama); Provoz a
  audit (Stav služeb, Bezpečnost, Audit); Lidé a role
  (Dobrovolníci, Uživatelé a účty); Agenti a konektory
  (Tokeny, Onboarding, Politika a schválení, Schránka);
  Nastavení (Systém, Admin účty a pozvánky, Retence,
  Můj účet, Nápověda); Projekty (Veřejný rozcestník);
  Podpora (Tickety, Podněty, Šablony); Statistiky jako
  záložka Nástěnky projektu. Nic nezmizelo; staré hash
  odkazy se přesměrují na nové umístění (mapa v
  `src/rozvrzeni.mjs`, otestovaná).
- **Přehled a Projekty:** Přehled jako nástěnka
  (pozornost napříč projekty s přímými odkazy, nedávné
  projekty, stav služeb, rychlé akce), Projekty jako
  tabulka (sloupce, uložené pohledy Vše/Aktivní/
  Připravujeme/Vyžaduje pozornost, hledání/filtry,
  hromadné akce s náhledem dopadu a potvrzením,
  stránkování), záložka Veřejný rozcestník.

Čisté české texty, světlý vzhled výchozí, mobil
především, jedna obrazovka = jedno téma. Zakázaná akce
je vidět s důvodem.
