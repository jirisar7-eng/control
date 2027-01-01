// SMRC-002 master registr (1.22.62): strojový seznam
// projektů z DB a endpointů z OpenAPI tabulky kódu.
// Vlna 1.22.88 přidává katalog celé inventury registru
// (1 358 řádků funkcí/oblastí s překryvem a 899 řádků
// endpointů, viz registr-inventura.mjs); stávající pole
// API zůstávají beze změny, katalog je aditivní.
// Neověřené zůstává UNVERIFIED; registr nic neaktivuje,
// nerozšiřuje oprávnění a neobsahuje tajemství.
import { createHash } from "node:crypto";
import { OPENAPI_ROUTES, synthesisHomeFor,
  synthesisGateFor } from "./openapi.mjs";
import { katalogInventury } from "./registr-inventura.mjs";
import {
  CTRL_UI_TOTAL, CTRL_UI_ORIGINAL_PRESENT,
  CTRL_UI_ALIAS_ITEMS, CTRL_UI_CATALOG_ITEMS,
  CTRL_UI_CATALOG_UNIQUE, CTRL_UI_CATALOG_DUPLICATES,
  CTRL_UI_CLASSIFICATION_COUNTS, CTRL_UI_NEW_ITEMS,
  CTRL_UI_TOTAL_ITEMS,
  CTRL_UI_FUNCTIONS_COMPLETE_REASONS,
  CTRL_UI_FUNCTIONS_COMPLETE_DETAIL,
} from "./ctrl-ui-registry.mjs";
import { gzipSync } from "node:zlib";

const slug = (value) => String(value || "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toUpperCase().replace(/[^A-Z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "").slice(0, 80);

export function endpointRegistry() {
  const seen = new Map();
  for (const route of OPENAPI_ROUTES) {
    const method = String(route.method || "").toUpperCase();
    const path = String(route.path || "");
    const key = `${method} ${path}`;
    if (!method || !path || seen.has(key)) continue;
    const digest = createHash("sha256").update(key)
      .digest("hex").slice(0, 10).toUpperCase();
    seen.set(key, {
      id: `SYN-EP-CONTROL-${digest}`,
      method, path, tag: route.tag || null,
      summary: route.summary || null,
      security: route.security || [],
      owner: "Synthesis Control",
      ui: null,
      home: synthesisHomeFor(path).home,
      homeKind: synthesisHomeFor(path).homeKind,
      homeUrl: synthesisHomeFor(path).homeUrl,
      gate: synthesisGateFor(method, path,
        route.summary || ""),
      gateLabel: synthesisGateFor(method, path,
        route.summary || "") === "cteni-bez-brany"
        ? "čtení bez brány (RBAC serverově)"
        : synthesisGateFor(method, path,
            route.summary || ""),
      evidence: "src/openapi.mjs",
      status: "UNVERIFIED",
    });
  }
  return [...seen.values()].sort((a, b) =>
    a.path.localeCompare(b.path) ||
    a.method.localeCompare(b.method));
}

export function buildMasterRegistry({
  version, projects = [], generatedAt,
} = {}) {
  const endpoints = endpointRegistry();
  const katalog = katalogInventury();
  const projectRows = projects.map((p) => ({
    id: `SYN-F-${slug(p.productId || p.product_id || p.name)}`,
    productId: p.productId || p.product_id || null,
    name: p.name || null,
    status: p.status || "UNVERIFIED",
    publicState: p.publicState || p.public_state || null,
    owner: "Synthesis",
    evidence: "živý registr Controlu",
    verification: p.status === "active" ? "UNVERIFIED" : "PLANNED",
  }));
  const gaps = [
      "OpenAPI parita se server dispatch je UNVERIFIED",
      "UI vazba prvek→funkce→endpoint je UNVERIFIED",
      "E2E a fyzické zařízení jsou UNVERIFIED",
      "capabilities bez vlastního hlášení jsou not_verified",
      "krok 0: unikátní registr vygenerovaný z kódu " +
        "každé služby chybí; katalog je inventura " +
        "s překryvem 1 358 řádků a poměrem 799 " +
        "endpointů Táty vůči 899 celkem, NOT_VERIFIED",
      "jeden schválený domov každé funkce (trezor, " +
        "support, obsah, stav, úložiště, pošta) čeká " +
        "na vynucení v registru z kódu; duplicity " +
        "jsou v katalogu označené jako odkazy",
    ];
  // Davka C 1.22.127: top-level functionsComplete nesmi
  // byt true jen z CTRL-UI duvodu, dokud master nese gaps
  // a endpointy UNVERIFIED bez UI vazby.
  const masterDetail = [
    ...CTRL_UI_FUNCTIONS_COMPLETE_DETAIL,
    { code: "endpointy-unverified",
      count: endpoints.filter(
        (e) => e.status === "UNVERIFIED").length,
      uiNull: endpoints.filter((e) => !e.ui).length,
      nextStep: "parovani prvek-funkce-endpoint s dukazem",
      owner: "Sofie/tym" },
    { code: "master-gaps", count: gaps.length, gaps,
      nextStep: "uzavrit gaps s dukazem, ne smazanim textu",
      owner: "Sofie/koordinator" },
  ].filter((d) => d.count > 0);
  return {
    schema: "synthesis.master-registry/1",
    task: "SMRC-002",
    version: version || null,
    generatedAt: generatedAt || null,
    definitions: {
      project: "položka registru produktů Controlu",
      endpoint: "unikátní metoda+cesta v src/openapi.mjs",
      status: "PASS jen s důkazem; jinak FAIL/MISSING/PLANNED/UNVERIFIED",
      katalog: "inventura 27. 12. 2026: 1 358 řádků " +
        "funkcí/oblastí s překryvem dávek a 899 řádků " +
        "endpointů (862 unikátních); NOT_VERIFIED, " +
        "unikátní registr z kódu je krok 0",
    },
    counts: {
      projects: projectRows.length,
      activeProjects: projectRows.filter((p) =>
        p.status === "active").length,
      preparedProjects: projectRows.filter((p) =>
        p.status === "prepared").length,
      endpoints: endpoints.length,
      endpointRowsInCode: OPENAPI_ROUTES.length,
      // Pocety bran se pocitaji z endpointu kodu,
      // nikdy natvrdo (zadani 357/86 vs zive
      // 359/87 se rozchazely po pridani endpointu).
      gateTotal: endpoints.length,
      gateCteniBezBrany: endpoints.filter((e) =>
        e.gate === "cteni-bez-brany").length,
      gateNull: endpoints.filter((e) => !e.gate).length,
      gateByKind: Object.fromEntries(
        [...new Set(endpoints.map((e) => e.gate))]
          .sort().map((g) => [g, endpoints.filter(
            (e) => e.gate === g).length])),
      katalogFunkciOblasti: katalog.counts.funkceOblasti,
      katalogEndpointu: katalog.counts.endpointy,
      katalogEndpointuUnikatnich:
        katalog.counts.endpointyUnikatni,
      // Registr CTRL-UI agentně (Nela 18914, 1.22.100):
      // počty 3422 a functionsComplete musí jít doložit
      // i z agentní odpovědi, ne jen z manifestu.
      ctrlUiTotal: CTRL_UI_TOTAL,
      ctrlUiFull: CTRL_UI_ORIGINAL_PRESENT,
      ctrlUiAliases: CTRL_UI_ALIAS_ITEMS.length,
      ctrlUiCatalogItems: CTRL_UI_CATALOG_ITEMS.length,
      ctrlUiCatalogUniqueItems: CTRL_UI_CATALOG_UNIQUE,
      ctrlUiCatalogDuplicateItems:
        CTRL_UI_CATALOG_DUPLICATES,
      ctrlUiTotalItems: CTRL_UI_TOTAL_ITEMS,
      ctrlUiNewItems: CTRL_UI_NEW_ITEMS,
    },
    functionsComplete: masterDetail.length === 0,
    functionsCompleteDetail: masterDetail,
    ctrlUiRegistry: {
      totalInRegistry: CTRL_UI_TOTAL,
      originalIdsPresent: CTRL_UI_ORIGINAL_PRESENT,
      aliasItems: CTRL_UI_ALIAS_ITEMS.length,
      originalIdsCovered: CTRL_UI_ORIGINAL_PRESENT +
        CTRL_UI_ALIAS_ITEMS.length,
      catalogItems: CTRL_UI_CATALOG_ITEMS.length,
      catalogUniqueItems: CTRL_UI_CATALOG_UNIQUE,
      catalogDuplicateItems: CTRL_UI_CATALOG_DUPLICATES,
      classificationCounts: CTRL_UI_CLASSIFICATION_COUNTS,
      totalItems: CTRL_UI_TOTAL_ITEMS,
      newItems: CTRL_UI_NEW_ITEMS,
      functionsComplete:
        CTRL_UI_FUNCTIONS_COMPLETE_REASONS.length === 0,
      functionsCompleteReasons:
        CTRL_UI_FUNCTIONS_COMPLETE_REASONS,
      functionsCompleteDetail:
        CTRL_UI_FUNCTIONS_COMPLETE_DETAIL,
      note: "Alias není funkce; úplnost funkcí se " +
        "netvrdí. Katalogové duplicity mají duplicateOf " +
        "na kanonickou položku, ID se nepřečíslovávají.",
    },
    projects: projectRows,
    endpoints,
    katalog,
    gaps,
  };
}

let katalogCache = null;
// Katalog pro stránku /registr/: jen katalog (bez živých
// projektů a endpointů kódu), jednou serializovaný a
// gzipovaný. Nález 1.22.88: stránka čekala přes 35 s na
// celý master-registry; katalog je statická inventura.
export function katalogResponse() {
  if (!katalogCache) {
    const katalog = katalogInventury();
    // P10 (1.22.93): počáteční katalog bez detailních polí
    // `pole` každého řádku (1 275 631 B -> ~740 kB JSON);
    // detail řádku se načítá zvlášť přes katalogDetail.
    // Hledání a filtry pole nepotřebují, detail ano.
    const slim = { ...katalog,
      funkce: katalog.funkce.map(({ pole, ...r }) => r),
      endpointy: katalog.endpointy.map(({ pole, ...r }) => r) };
    const json = JSON.stringify({ ok: true, katalog: slim,
      counts: { endpoints: endpointRegistry().length,
        projects: null } });
    katalogCache = { json, gz: gzipSync(json),
      counts: katalog.counts, katalog,
      etag: '"' + createHash("sha256").update(json)
        .digest("hex").slice(0, 24) + '"' };
  }
  return katalogCache;
}

export function katalogDetail(id) {
  const { katalog } = katalogResponse();
  return katalog.funkce.find((r) => r.id === id) ||
    katalog.endpointy.find((r) => r.id === id) || null;
}

let masterCache = null;
// Latence (1.22.97): celý master-registry (2 MB) se
// serializuje a gzipuje jednou na verzi+seznam projektů,
// odpověď nese ETag; dřív se stavěl při každém čtení
// (živě 3,05 s). generatedAt je čas sestavení cache.
export function masterRegistryResponse({ version, projects = [] } = {}) {
  const key = createHash("sha256")
    .update(JSON.stringify({ version, projects }))
    .digest("hex");
  if (!masterCache || masterCache.key !== key) {
    const registry = buildMasterRegistry({ version, projects,
      generatedAt: new Date().toISOString() });
    const registryJson = JSON.stringify(registry);
    const json = JSON.stringify({ ok: true, registry });
    masterCache = { key, json, registryJson,
      gz: gzipSync(json),
      etag: '"' + createHash("sha256").update(json)
        .digest("hex").slice(0, 24) + '"' };
  }
  return masterCache;
}

// Agentní cesta (1.22.100): stejná cache jako admin,
// tvar odpovědi zachovaný včetně requestId; tělo se
// skládá z cachovaného registry JSON, ETag je z obsahu
// registru (304 před gzipem), gzip jen obálky.
export function agentMasterRegistryResponse({
  version, projects = [], requestId,
} = {}) {
  const cached = masterRegistryResponse({ version, projects });
  const json = `{"ok":true,"requestId":${
    JSON.stringify(requestId ?? null)},"registry":${
    cached.registryJson}}`;
  return { key: cached.key, json, gz: gzipSync(json),
    etag: cached.etag };
}
