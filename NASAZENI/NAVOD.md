# SYNTHESIS | Control 1.22.148 — návod k nasazení

Balík obsahuje kompletní zdrojový kód verze 1.22.148
nad 1.22.147 (zdroj úložiště balicky/).
Žádná tajemství, tokeny ani hesla v něm nejsou.

## Co potřebuješ
- Node.js 22.5 nebo novější (ověř: node --version).
  Jiné závislosti nejsou, package.json nemá dependencies.
- Volný port, výchozí 8787.

## Nasazení jedním příkazem
1. Rozbal archiv (tar.gz nebo zip, jsou stejné).
2. V rozbalené složce spusť:

   ./NASAZENI/nasadit.sh

Skript sám zazálohuje předchozí instalaci, zkopíruje nový
kód, zachová data a .env, spustí Control, počká na health
a při selhání sám vrátí zálohu zpět (rollback).

Volitelně: PORT=8787 CIL=/opt/synthesis-control ./NASAZENI/nasadit.sh

## Konfigurace a tajemství
Šablona je NASAZENI/konfigurace.env.example. Skutečné
hodnoty patří jen do .env instalace a do trezoru, nikdy
do archivu, chatu ani Gitu. Admin účet založíš příkazem
node src/create-admin.mjs ve složce instalace.

## Ověření
- NASAZENI/SHA256SUMS.txt má SHA-256 každého souboru,
  ověříš: sha256sum -c NASAZENI/SHA256SUMS.txt
- NASAZENI/MANIFEST.json má verzi a počet souborů.
- Po nasazení health: curl http://127.0.0.1:8787/healthz

Hostitelský most Cockpitu: scripts/cockpit-most.mjs
i scripts/cockpit-akce.mjs kopírovat vedle sebe;
rollback akce potřebuje COMPOSE_DIR v env mostu.
