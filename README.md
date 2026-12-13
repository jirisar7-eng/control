# Synthesis Control 1.19.0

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
- **Funkce (feature flags)** jsou per produkt; citlivé funkce lze přepnout
  jen s výslovným potvrzením (`confirm: true`, jinak 409).
- Seed produktu `BEZPECNE_SE_SAMEM`: entitlement `sam.training.core`,
  funkce `safetyExit` (výchozí vypnuto, citlivá), `freeCall`, `serverAi`
  (citlivá), `sync`, `feedback`, `registration` (citlivá) — ostatní výchozí
  zapnuto.

## API

Všechny odpovědi jsou JSON `{ok: true, …}` nebo `{ok: false, error: "…"}`.
Níže jsou cesty na kořeni služby; zvenku mají prefix `/control`.

### Veřejné / klientské

| Metoda a cesta | Popis |
|---|---|
| `GET /healthz` | `{ok, service: "synthesis-control", version}` |
| `GET /v1/public-key` | `{ok, publicKeyJwk}` |
| `GET /v1/products/:productId/features` | `{ok, productId, features: {klíč: boolean}}`; neznámý produkt 404 |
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

Hlavička `x-control-admin-token` (porovnání timing-safe vůči env
`CONTROL_ADMIN_TOKEN`). Bez nastaveného env admin endpointy vrací **503**,
se špatným tokenem **401**. UI je na `GET /admin` (jedna HTML stránka,
token jen v `sessionStorage`, žádný externí zdroj, CSP hlavičky).

| Metoda a cesta | Popis |
|---|---|
| `GET /v1/admin/overview` | Počty produktů, instalací celkem / aktivních 30 dní, rozpad podle produktu |
| `GET /v1/admin/products` | Produkty vč. funkcí a počtů instalací |
| `POST /v1/admin/products` | Registrace další aplikace (viz níže); existující 409 |
| `GET /v1/admin/installations?productId=&activeDays=&q=` | Seznam klíčů: `licenseId, productId, edition, status, appVersion, platform, country, firstSeenAt, lastSeenAt` (nikdy token ani IP) |
| `POST /v1/admin/installations/:licenseId/revoke` | Zneplatnění klíče |
| `POST /v1/admin/installations/:licenseId/restore` | Obnovení klíče |
| `POST /v1/admin/products/:productId/features/:key` | `{enabled, confirm}`; citlivá funkce bez `confirm: true` → 409 |
| `GET /v1/admin/audit` | Audit admin akcí bez osobních údajů |

## Nasazení krok za krokem (VPS / Termux)

> Nasazení dělá Jiří; tato verze je jen připravená v repozitáři, nic není
> nasazené. Před zásahem do sdíleného VPS platí obvyklý read-only preflight
> a pravidla projektu.

1. **Získej kód** na server (git clone / kopie adresáře `synthesis-control`)
   a přejdi do něj.
2. **Vygeneruj admin token** (ulož jen do `.env`, nikdy do chatu/Gitu):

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

## Konfigurace (env)

| Proměnná | Výchozí | Popis |
|---|---|---|
| `CONTROL_ADMIN_TOKEN` | — | Bez něj admin vrací 503 |
| `CONTROL_LICENSE_PRIVATE_KEY` | generováno do DB | Ed25519 PEM, smí mít doslovné `\n` |
| `PORT` | `8787` | Port služby |
| `HOST` | `0.0.0.0` | Bind adresa (v compose jen localhost ven) |
| `CONTROL_DB_PATH` | `./data/synthesis-control.sqlite` | Cesta k SQLite DB |
| `CONTROL_RETENTION_DAYS` | `180` | Retence neaktivních instalací |

## Testy

```sh
npm test   # node --test test/control.test.mjs test/admin192.test.mjs
```

Pokryto: idempotentní aktivace, podpis a payload tokenu, země bez volby,
heartbeat, revoke/restore, výmaz, admin auth 401/503, citlivé funkce 409,
registrace produktu, neznámý produkt, retence, rate limit, admin UI/CSP.

## Struktura

```
package.json                  verze 1.19.0, scripts start/test
src/index.mjs                 vstupní bod (start z env)
src/server.mjs                API, DB, licence, rate limit, retence
src/admin.mjs                 admin UI (jedna HTML stránka)
test/control.test.mjs         testy (node --test)
Dockerfile                    node:22-alpine, non-root, volume /data
docker-compose.example.yml    příklad (bind jen 127.0.0.1)
.env.example                  šablona bez skutečných hodnot
```
