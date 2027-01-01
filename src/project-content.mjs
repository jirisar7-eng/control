// Pravdivý content kontrakt pro projekty bez vlastního
// backendu obsahu (proud B, položky 1, 2, 7, 8, 34, 35).
//
// Bezpečně se Samem má plný obsah na svém backendu
// (samVolunteerFetch "content"). Ostatní projekty (Táta má
// právo, Matematika, …) žádný napojený zdroj stránek do
// Controlu nemají — dřív proto endpoint vracel prázdný
// seznam a coverage not_connected, ačkoli Control o nich
// reálná data má: registr projektu, kartu rozcestníku,
// menu webu a přesměrování. Tenhle modul z těch řádků
// skládá položky ve stejném tvaru jako obsah Sama a
// coverage pravdivě říká "partial": plné stránky webu
// (sitemap, články, kurzy, mentor, AED mapa) napojené
// nejsou a nikdy se nevymýšlejí. Položka vznikne jen
// z existujícího řádku DB předaného serverem.

import {
  descriptionFreshness, isAllowedPublicUrl,
} from "./project-directory.mjs";

// Bezpecna URL polozky registru: relativni cesta webu
// (/soud) nebo https na allowlistu tatovacesta.cz.
// javascript:, //cizi-host, zpetna lomitka a cizi https
// ven nejdou (url null), stejne jako u karty rozcestniku.
export function safeRegistryUrl(value) {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (!v || v.length > 500 || /[\u0000-\u0020\\]/.test(v)) {
    return null;
  }
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  return isAllowedPublicUrl(v) ? v : null;
}

// Hledani v content polozkach (q): bez diakritiky,
// pres nazev/popis/id/druh/url/slug/menu. Prazdny dotaz
// nic nefiltruje; dotaz bez shody pravdive vraci prazdno,
// ne cely registr (nalezeno zive 29.12.2026: q se
// ignorovalo a kurzy/mentor/aed vracely tytéž 2 polozky).
export function contentMatchesQuery(entry, query) {
  const norm = (s) => String(s ?? "").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const q = norm(query).trim();
  if (!q) return true;
  const hay = norm([
    entry.id, entry.title, entry.description, entry.kind,
    entry.channel, entry.status, entry.url, entry.slug,
    entry.menuKey, entry.skupina,
  ].filter(Boolean).join(" "));
  return q.split(/\s+/).every((w) => hay.includes(w));
}

function item(fields) {
  return {
    id: fields.id,
    title: fields.title ?? null,
    status: fields.status ?? null,
    channel: fields.channel ?? null,
    kind: fields.kind ?? null,
    lang: fields.lang ?? null,
    url: fields.url ?? null,
    source: "control-registry",
    createdAt: fields.createdAt ?? null,
    updatedAt: fields.updatedAt ?? null,
    ...(fields.extra ?? {}),
  };
}

// product: getProduct() tvar; directory: řádek
// project_directory_entries nebo null; menus/menuItems/
// redirects: řádky tabulek menu editoru (menuItems nesou
// navíc menu_key a menu_lang z JOINu serveru).
export function buildRegistryContent({
  product, directory = null, menus = [], menuItems = [],
  redirects = [], nowMs = Date.now(),
}) {
  const items = [];
  items.push(item({
    id: `registry:project:${product.productId}`,
    title: product.name,
    status: product.status,
    channel: "registry",
    kind: "project",
    url: directory && isAllowedPublicUrl(directory.url)
      ? directory.url : null,
    createdAt: product.createdAt ?? null,
    updatedAt: product.updatedAt ?? null,
    extra: {
      description: product.description ?? "",
      publicState: product.publicState ?? "hidden",
      ...descriptionFreshness(product.updatedAt, {
        nowMs, description: product.description ?? "",
        productStatus: product.status,
      }),
    },
  }));
  if (directory) {
    items.push(item({
      id: `registry:directory:${directory.slug}`,
      title: directory.name_cs,
      status: directory.visibility,
      channel: "directory",
      kind: "directory-card",
      lang: "cs",
      url: isAllowedPublicUrl(directory.url)
        ? directory.url : null,
      createdAt: directory.created_at ?? null,
      updatedAt: directory.updated_at ?? null,
      extra: {
        slug: directory.slug,
        description: directory.description_cs ?? "",
        badge: directory.badge ?? "",
        skupina: directory.skupina ?? null,
        versionUrl: isAllowedPublicUrl(directory.version_url)
          ? directory.version_url : null,
        ...descriptionFreshness(directory.updated_at, {
          nowMs, description: directory.description_cs ?? "",
          productStatus: product.status,
        }),
      },
    }));
  }
  const itemCountByMenu = new Map();
  for (const row of menuItems) {
    itemCountByMenu.set(row.menu_id,
      (itemCountByMenu.get(row.menu_id) ?? 0) + 1);
  }
  for (const menu of menus) {
    items.push(item({
      id: `registry:menu:${menu.id}`,
      title: menu.name,
      // Menu nemá vlastní enabled příznak; pravdivý stav
      // je jen to, že v registru existuje.
      status: "registered",
      channel: "web",
      kind: "menu",
      lang: menu.lang ?? null,
      createdAt: menu.created_at ?? null,
      updatedAt: menu.updated_at ?? null,
      extra: {
        menuKey: menu.key,
        itemCount: itemCountByMenu.get(menu.id) ?? 0,
      },
    }));
  }
  for (const row of menuItems) {
    items.push(item({
      id: `registry:menu-item:${row.id}`,
      title: row.label,
      status: row.enabled ? "enabled" : "disabled",
      channel: "web",
      kind: "menu-item",
      lang: row.menu_lang ?? null,
      url: safeRegistryUrl(row.url),
      createdAt: row.created_at ?? null,
      updatedAt: row.updated_at ?? null,
      extra: { menuKey: row.menu_key ?? null },
    }));
  }
  for (const row of redirects) {
    items.push(item({
      id: `registry:redirect:${row.id}`,
      title: row.source_path,
      status: row.enabled ? "enabled" : "disabled",
      channel: "web",
      kind: "redirect",
      lang: row.lang ?? null,
      url: safeRegistryUrl(row.target_url),
      createdAt: row.created_at ?? null,
      updatedAt: row.updated_at ?? null,
      extra: { statusCode: row.status_code ?? null },
    }));
  }
  const countsByKind = {};
  for (const entry of items) {
    countsByKind[entry.kind] =
      (countsByKind[entry.kind] ?? 0) + 1;
  }
  return {
    items,
    coverage: {
      status: "partial",
      source: "control-registry",
      fullContentConnected: false,
      countsByKind,
      // Jen zdroje, ktere v datech skutecne jsou
      // (menu/presmerovani vetsiny projektu = 0).
      reason: "Plný obsah stránek projektu do Controlu " +
        "napojený není; vrací se jen reálná data: " + [
          countsByKind.project ? "registr projektu" : null,
          countsByKind["directory-card"]
            ? "karta rozcestníku" : null,
          countsByKind.menu ? "menu" : null,
          countsByKind["menu-item"] ? "položky menu" : null,
          countsByKind.redirect ? "přesměrování" : null,
        ].filter(Boolean).join(", ") +
        ". Stránky mimo registr (sitemap webu, články) se " +
        "nevymýšlejí a jejich existenci tenhle endpoint " +
        "nepotvrzuje ani nevyvrací.",
    },
  };
}

// Sitemap Taty jako druhy realny zdroj obsahu (1.22.79,
// proud B: content nad partial). Stranky se nevymysleji:
// polozka vznikne jen z <loc> v sitemap.xml, jen https
// na hostu tatovacesta.cz, dedup podle cesty. Telo stranek
// napojene neni, proto coverage neni "connected" ani
// fullContentConnected, ale pravdive "registry+sitemap".
function sitemapHash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
function xmlUnescape(v) {
  // Cislena entita nad U+10FFFF (nebo nahradni znak)
  // nesmi shodit parse RangeErrorem; neplatna entita
  // zustane pravdive jako text, URL pak neprojde.
  const codePoint = (n) => Number.isInteger(n) &&
      n >= 0 && n <= 0x10FFFF && !(n >= 0xD800 && n <= 0xDFFF)
    ? String.fromCodePoint(n) : null;
  return String(v ?? "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (m, n) =>
      codePoint(parseInt(n, 16)) ?? m)
    .replace(/&#(\d+);/g, (m, n) =>
      codePoint(Number(n)) ?? m)
    .replace(/&amp;/g, "&").trim();
}
export function parseSitemapXml(xml, {
  host = "tatovacesta.cz", limit = 5000,
} = {}) {
  const text = typeof xml === "string" ? xml.slice(0, 5_000_000) : "";
  const seen = new Set(); const items = [];
  const blocks = text.match(/<url>[\s\S]*?<\/url>/g) ?? [];
  for (const block of blocks) {
    if (items.length >= limit) break;
    const loc = xmlUnescape(
      block.match(/<loc>([\s\S]*?)<\/loc>/)?.[1] ?? "");
    const lastmod = xmlUnescape(
      block.match(/<lastmod>([\s\S]*?)<\/lastmod>/)?.[1] ?? "");
    let url;
    try { url = new URL(loc); } catch { continue; }
    if (url.protocol !== "https:" || url.hostname !== host) continue;
    const path = url.pathname || "/";
    // Query string je soucast stranky: dve URL lisici se
    // jen query nejsou duplicita a odkaz bez query by
    // vedl jinam, nez sitemap tvrdi.
    const pageKey = path + url.search;
    if (seen.has(pageKey)) continue;
    seen.add(pageKey);
    // Neplatne lastmod se nehlasi jako datum aktualizace.
    const lastmodOk = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?([.,]\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/
      .test(lastmod) && Number.isFinite(Date.parse(lastmod));
    items.push({
      id: `sitemap:${sitemapHash(pageKey)}`,
      title: pageKey,
      status: "published",
      channel: "web",
      kind: "page",
      lang: path.startsWith("/sk/") || path === "/sk" ? "sk" : "cs",
      url: `https://${host}${pageKey}`,
      source: "tata-sitemap",
      createdAt: null,
      updatedAt: lastmodOk ? lastmod : null,
      slug: pageKey,
      description: "",
    });
  }
  return items;
}

// Slouci registr + sitemap stranky. Prazdna sitemap
// coverage nezvedne (zustava partial + duvod v sitemap
// poli), neprazdna zvedne na registry+sitemap.
export function mergeSitemapContent(built, pages, meta = {}) {
  const countsByKind = {};
  const items = [...built.items, ...pages];
  for (const entry of items) {
    countsByKind[entry.kind] =
      (countsByKind[entry.kind] ?? 0) + 1;
  }
  if (!pages.length) {
    return { items: built.items, coverage: {
      ...built.coverage,
      countsByKind: built.coverage.countsByKind,
      pagesConnected: false,
      sitemap: { count: 0, ...meta },
    } };
  }
  return { items, coverage: {
    status: "registry+sitemap",
    source: "control-registry+tata-sitemap",
    fullContentConnected: false,
    pagesConnected: true,
    countsByKind,
    sitemap: { count: pages.length, ...meta },
    // Duvod vyjmenuje jen druhy, ktere v datech skutecne
    // jsou (zive menu/presmerovani Taty = 0, tvrzeni
    // o nich by lhala).
    reason: "Zdroje: " + [
        countsByKind.project ? "registr projektu" : null,
        countsByKind["directory-card"] ? "karta rozcestniku" : null,
        countsByKind.menu ? "menu" : null,
        countsByKind["menu-item"] ? "polozky menu" : null,
        countsByKind.redirect ? "presmerovani" : null,
        "verejne stranky ze sitemap.xml webu Tata ma pravo",
      ].filter(Boolean).join(", ") +
      " (jen URL a lastmod, tela stranek napojena nejsou). " +
      "Stranka, ktera v sitemape neni, se nevymysli a " +
      "endpoint jeji existenci nepotvrzuje.",
  } };
}
