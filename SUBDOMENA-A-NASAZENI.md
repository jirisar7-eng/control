# Subdoména pro univerzální licenční a řídicí systém Synthesis

Stav: NÁVRH, nic nenasazeno. Jiří 13. 12. 2026 19:53 chce pro licenční
systém novou subdoménu. Systém vzniká v `synthesis-control/`
(Node, výchozí port 8787, `/healthz`, administrace `/admin`, API `/v1/...`).
Tento dokument obsahuje jen návrh, DNS záznam, Caddy konfiguraci a návod
pro Jiřího. Nasazení až po jeho schválení konkrétního kroku.
Dokument nepatří na Git (obsahuje cesty na serveru), stejně jako DEPLOY.md.

## Doporučení: `control.tatovacesta.cz`

| Kandidát | Hodnocení |
| --- | --- |
| **`control.tatovacesta.cz`** | **Doporučeno.** Systém nedělá jen licence — drží i přepínače funkcí, aktivní instalace/klíče a administraci pro všechny Synthesis aplikace. Název sedí na službu `synthesis-control` i na Jiřího dřívější „Synthesis AI Control Center“. Krátké, bez diakritiky, univerzální pro další produkty. |
| `licence.tatovacesta.cz` | Srozumitelné česky, ale úzké: přepínače a administrace by pod „licencí“ působily cize. Hrozí i záměna s anglickým `license` při ručním psaní adresy partnery. Nechat volné jako možný budoucí partnerský portál (přesměrování), teď nezakládat. |
| `synthesis.tatovacesta.cz` | Značková subdoména studia. Škoda ji spálit na administraci/API — hodí se pro budoucí veřejnou prezentaci studia Synthesis. Administrace na značkové adrese navíc míchá veřejné a neveřejné. Nechat volnou. |

Konflikty: `hry.` je rozhodnutá pro grafiku her, `sam.` je záměr pro
Bezpečně se Samem, `beta.` pro Táta má právo 2.0 staging. `control.`
s ničím nekoliduje.

Adresy po nasazení:

- Administrace: `https://control.tatovacesta.cz/admin` (jen přihlášený admin)
- API pro aplikace: `https://control.tatovacesta.cz/v1/...`
- Health: `https://control.tatovacesta.cz/healthz`

Koordinace s řídicím systémem:

- V kódu klienta (Sam i další aplikace) bude základ
  `https://control.tatovacesta.cz`, žádné jiné jméno se nemá hardcodovat.
- PWA Sama běží na jiném originu (`zachranar.tatovacesta.cz`), takže
  API musí posílat CORS jen pro povolené originy produktů, ne `*`.
- Administrace je veřejně dostupná adresa, ochrana je přihlášení
  v aplikaci; žádné osobní údaje dětí v systému (anonymní ID instalace).

## DNS záznam (Forpsi)

Podle záznamů z 12. 12. 2026 už v zóně je wildcard `*` CNAME na kořen,
takže `control.tatovacesta.cz` už teď resolvuje na stejný server.
Přesto doporučuji přidat explicitní záznam — záměr je pak zdokumentovaný
a budoucí odstranění wildcardu systém nerozbije. Explicitní záznam má
před wildcardem přednost.

| Typ | Název | Hodnota | TTL |
| --- | --- | --- | --- |
| CNAME | `control` | `tatovacesta.cz` | 1800 |

- Žádný AAAA záznam (IPv6 serveru není ověřená).
- MX/SPF/DKIM/DMARC se nemění, mailu se to netýká.
- Po přidání počkat na propagaci (TTL 1800 = do 30 minut), ověřit
  z telefonu v Termuxu: `nslookup control.tatovacesta.cz`
  (musí vrátit stejnou adresu jako `tatovacesta.cz`).

## Caddy konfigurace

Nový blok do `/var/www/server/Caddyfile` (Caddy běží v kontejneru
`caddy_proxy`, upstream se adresuje jménem kontejneru na sdílené síti,
stejně jako `zachranar-api:3001`):

```caddyfile
control.tatovacesta.cz {
	encode gzip
	header {
		X-Content-Type-Options nosniff
		Referrer-Policy no-referrer
		X-Frame-Options DENY
		-Server
	}
	reverse_proxy synthesis-control:8787
}
```

Předpoklady:

- Kontejner se jmenuje `synthesis-control`, poslouchá na 8787,
  běží v síti `tatovacesta_app_network` (stejná jako `caddy_proxy`),
  `--restart unless-stopped`, žádný publikovaný port ven.
- Certifikát si Caddy obstará sám (Let's Encrypt, HTTP-01) po prvním
  reloadu, pokud DNS už míří na server.
- Rate limit v Caddy není (vyžaduje plugin), limity řeší aplikace.

## Návod nasazení pro Jiřího (Termux, po blocích)

Pořadí podle runbooku: snapshot → validate → jedna změna →
kontrolovaný reload → smoke testy. Nic z toho zatím nespouštět,
čeká se na schválení a na hotový balíček řídicího systému.

Blok 1 — DNS ve Forpsi podle tabulky výše, pak ověření:

```bash
nslookup control.tatovacesta.cz
nslookup tatovacesta.cz
```

Blok 2 — záloha Caddyfile a přidání bloku (pozor na lekci z 9. 12.:
Caddyfile neupravovat přes nano, bind mount by dál ukazoval starý
soubor; připojit na konec přes `cat >>` drží stejný inode):

```bash
test "$(hostname -s)" = "tatovacesta" && echo HOST-OK
cp -a /var/www/server/Caddyfile ~/Caddyfile-zaloha-$(date +%Y%m%d-%H%M)
cat >> /var/www/server/Caddyfile <<'EOF'

control.tatovacesta.cz {
	encode gzip
	header {
		X-Content-Type-Options nosniff
		Referrer-Policy no-referrer
		X-Frame-Options DENY
		-Server
	}
	reverse_proxy synthesis-control:8787
}
EOF
sudo docker exec -i caddy_proxy sh -c 'cat > /etc/caddy/Caddyfile' < /var/www/server/Caddyfile
sudo docker exec caddy_proxy caddy validate --config /etc/caddy/Caddyfile
```

Blok 3 — reload a smoke testy (curl ze serveru na vlastní doménu se
zasekává kvůli hairpinu, proto kontrola z telefonu a logů):

```bash
sudo docker exec caddy_proxy caddy reload --config /etc/caddy/Caddyfile
sudo docker logs --tail 30 caddy_proxy
docker exec zachranar-web wget -qO- http://zachranar-api:3001/api/health
docker exec zachranar-web wget -qO- http://localhost/app/version.json
```

Z telefonu pak otevřít `https://control.tatovacesta.cz/healthz`
a `https://zachranar.tatovacesta.cz` — obojí musí fungovat,
certifikát pro `control.` bez varování. Sofie po nasazení ověří
zvenku health, verzi Sama a hlavní web.

Rollback: obnovit zálohu Caddyfile, znovu `cat >` do kontejneru,
validate, reload. DNS záznam může zůstat, ničemu neškodí.

## Otevřené body

1. Jiří schválí jméno `control.tatovacesta.cz` (nebo zvolí jiné).
2. Balíček řídicího systému a příkazy spuštění kontejneru připraví
   práce na `synthesis-control/`; tento návrh řeší jen subdoménu,
   DNS a Caddy.
3. CORS povolené originy a přihlášení administrace řeší řídicí systém.
