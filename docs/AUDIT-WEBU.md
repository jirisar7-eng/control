# Auditní nástroj webu (Táta / SiD / Control)

Klára, ZADÁNÍ id 412 (Jiří 23. 12. 2026 20:25, přes Sofii). Jen čtení:
pouze GET požadavky, žádné přihlašování, žádné odesílání formulářů,
žádné změny produkce, žádné osobní údaje. Obsah citlivých cest se
nikdy nezaznamenává — jen status.

## Spuštění

```bash
node tools/audit-webu.mjs                     # Táta, Control, SiD (id.tatovacesta.cz)
node tools/audit-webu.mjs https://tatovacesta.cz/ --max-pages 50 --md audit.md --json audit.json
node --test test/audit-webu.test.mjs          # testy bez sítě (lokální server)
```

Exit code: 0 bez kritických nálezů, 1 kritický nález, 2 chyba spuštění.
Bez závislostí, Node ≥ 18.

## Co kontroluje

- **Dostupnost/DNS:** A/AAAA, MX, SPF, DMARC, CAA; HTTP→HTTPS přesměrování.
- **TLS:** protokol, šifra, vydavatel, expirace certifikátu (varování < 21 dní).
- **Bezpečnostní hlavičky:** HSTS (i síla), CSP (unsafe-inline/eval),
  X-Content-Type-Options, frame ochrana, Referrer/Permissions-Policy,
  COOP/CORP, únik verze (Server/X-Powered-By), CORS `*`, cookie flagy
  Secure/HttpOnly/SameSite.
- **Citlivé cesty:** `/.env`, `/.git/config`, zálohy apod. musí vracet
  401/403/404; 200 = kritický nález (obsah se neukládá).
- **Obsah/SEO/přístupnost:** title, lang, charset, viewport, description,
  canonical, Open Graph, H1 a pořadí nadpisů, alt u obrázků, lazy loading,
  `<main>`, skip-link, formuláře (heslo přes GET = kritické, autocomplete),
  inline handlery, mixed content, externí skripty.
- **Výkon:** čas odpovědi, velikost HTML, Cache-Control, komprese.
- **Procházení:** stejno-origin odkazy do limitu `--max-pages` (výchozí 25),
  robots.txt (vč. zákazu celého webu), sitemap.xml, security.txt, soft-404.

## Poznámky

- Cíl SiD je `https://id.tatovacesta.cz/` — pokud běží jinde, předejte URL
  jako argument; nedostupnost se hlásí jako nález, ne jako pád nástroje.
- Nástroj nic nenasazuje ani nemění; nasazení a opravy nálezů rozhoduje
  Sofie/Jiří podle bran.
