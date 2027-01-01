// Brána projektů — etapa 2 přímého napojení Sofie, první
// balíček (Control 1.20.36; Jiří schválil etapu 2
// 22. 12. 2026 13:56 Europe/Prague hned po předělávce
// designu: Control jediná brána, projekty přes API, Sofie
// mluví jen s Controlem, VPS jen na nasazení).
//
// Tenhle balíček je jen čtecí/zjišťovací: discovery,
// projekty + capability + stav, detail projektu a zdraví
// služeb ekosystému. Brána sama nic nezapisuje, nic
// neaktivuje, nic nepublikuje a nenasazuje. Zápisy dál
// patří stávajícím cestám se svými bránami (admin UI,
// zrcadlo /v1/agent/admin/* se scopes a schvalovacími
// záznamy), nasazení schválené verzi po vlnách.
//
// Modul je čistá logika bez DB a bez DOM: server.mjs mu
// předá jen bezpečná metadata (projekt, efektivní
// capability manifest, karta rozcestníku, souhrny počtů),
// nikdy obsah, dětská data ani tajemství. Oprávnění
// (scope control:read, projektová izolace tokenu, RBAC
// admin účtu) vynucuje server při každém požadavku;
// discovery dokument ani manifest samy nic nepovolují.

import { guardrails } from "./capabilities.mjs";
import { descriptionFreshness } from "./project-directory.mjs";

export const GATEWAY_STAGE = {
  id: "etapa-2",
  package: 1,
  name: "Čtecí/zjišťovací brána + provozní centrum",
  readOnly: true,
  approvedAt: "2026-12-22T13:56:00+01:00",
  note: "Control je jediná brána: agent mluví jen " +
    "s Controlem, projekty se napojují přes API a VPS " +
    "zůstává jen na nasazení schválených verzí. Tenhle " +
    "první balíček etapy 2 je jen čtení; zápisové " +
    "operace brány přijdou až dalším balíčkem po " +
    "schválení konkrétní verze.",
};

export const GATEWAY_ENDPOINTS = [
  { method: "GET", path: "/v1/agent/gateway",
    scope: "control:read",
    summary: "Discovery dokument brány: co umí, co " +
      "neumí, endpointy a guardrails" },
  { method: "GET", path: "/v1/agent/gateway/discovery",
    scope: "control:read",
    summary: "Totéž jako GET /v1/agent/gateway" },
  { method: "GET", path: "/v1/agent/gateway/projects",
    scope: "control:read",
    summary: "Projekty v rozsahu tokenu: stav, karta " +
      "rozcestníku a capability souhrn" },
  { method: "GET",
    path: "/v1/agent/gateway/projects/{productId}",
    scope: "control:read",
    summary: "Detail projektu v rozsahu tokenu: " +
      "capability manifest, přepínače (dobrovolník je " +
      "přes konektor nečte), licence souhrn jen se " +
      "scopem licences:read a služby projektu" },
  { method: "GET", path: "/v1/agent/gateway/health",
    scope: "control:read",
    summary: "Stav služeb ekosystému z registru služeb " +
      "a živých kontrol jako status.tatovacesta.cz" },
];

export const GATEWAY_CAN = [
  "Zjistit z jednoho místa projekty, na které má " +
    "token právo, jejich stav (aktivní / připravujeme " +
    "/ archivovaný) a capability manifest.",
  "Přečíst detail projektu: přepínače, souhrn licencí " +
    "(jen se scopem licences:read) a služby projektu " +
    "z karty rozcestníku.",
  "Zjistit stav a verze služeb ekosystému a souhrn " +
    "registru (počty projektů podle stavu a " +
    "viditelnosti karty).",
  "Ověřit z discovery dokumentu, co brána umí a co " +
    "neumí, bez hádání z paměti.",
];

export const GATEWAY_CANNOT = [
  "Brána v tomhle balíčku nic nezapisuje: žádná " +
    "změna přepínačů, obsahu, licencí ani nastavení " +
    "přes /v1/agent/gateway/* (zápisové metody server " +
    "odmítne).",
  "Neaktivuje připravený (prepared) projekt, " +
    "nepublikuje kartu rozcestníku a viditelnost " +
    "karty není aktivace.",
  "Nenasazuje: nasazení patří schválené verzi po " +
    "jedné vlně, VPS zůstává jen na nasazení.",
  "Nevrací dětská data, tajemství, hodnoty klíčů " +
    "ani tokenů a citlivý přepínač nikdy nemění bez " +
    "schvalovacího záznamu správce v Controlu.",
  "Neukazuje projekty mimo rozsah tokenu: " +
    "dobrovolník vidí jen své projekty a přepínače " +
    "přes konektor nečte vůbec.",
];

// Registr služeb ekosystému pro health: stejné služby a
// kontroly jako provozní přehled a status.tatovacesta.cz.
// Zapsaná kombinace verzí je v verze-sluzeb.json
// v balíčku a aktualizuje se až při schváleném nasazení;
// živý stav a verze tuhle zapsanou kombinaci nenahrazují
// ani nepotvrzují — proto se uvádějí odděleně.
export const GATEWAY_SERVICE_REGISTRY = [
  { id: "web", name: "Web tatovacesta.cz",
    source: "vlastní veřejná kontrola statusu " +
      "(/check/web); verze se nikdy nepřebírá " +
      "z backendu Sama" },
  { id: "app", name: "Aplikace Bezpečně se Samem",
    source: "vlastní veřejná kontrola statusu " +
      "(/check/app); verze webu aplikace se " +
      "nepřebírá z verze backendu Sama" },
  { id: "api", name: "Backend Bezpečně se Samem",
    source: "interní kontrola backendu Sama " +
      "(/api/version), záloha veřejná kontrola statusu" },
  { id: "apk", name: "APK ke stažení",
    source: "interní kontrola backendu Sama " +
      "(apkVersion), záloha veřejná kontrola statusu" },
  { id: "control", name: "Synthesis Control",
    source: "tahle služba (verze z odpovědi)" },
  { id: "mail", name: "Pošta mail.tatovacesta.cz",
    source: "živá kontrola statusu" },
];

export function gatewayDiscovery({ version, rulesVersion }) {
  return {
    gateway: {
      ...GATEWAY_STAGE,
      controlVersion: version,
      rulesVersion,
      scope: "control:read",
      endpoints: GATEWAY_ENDPOINTS,
      can: GATEWAY_CAN,
      cannot: GATEWAY_CANNOT,
      guardrails: guardrails(),
      audit: "Každé čtení brány se zapisuje do auditu " +
        "Controlu; odpověď nese requestId a " +
        "correlationId téhož auditního záznamu.",
      isolation: "Projekty se filtrují podle rozsahu " +
        "tokenu (dobrovolník jen své projekty); cizí " +
        "projekt server odmítne, i když existuje.",
    },
  };
}

function stateCounts(section) {
  const counts = {};
  for (const entry of Object.values(section ?? {})) {
    const state = entry?.state ?? "unknown";
    counts[state] = (counts[state] ?? 0) + 1;
  }
  return counts;
}

// Karta rozcestníku pro bránu: jen metadata a adresy
// z allowlistu tatovacesta.cz. Skrytá karta se pravdivě
// hlásí jako hidden, připravovaný projekt jako
// připravujeme — nikdy jako veřejně aktivní.
export function gatewayDirectoryView(entry, product, allowedUrl) {
  if (!entry) {
    return {
      slug: null, visibility: "hidden", skupina: null,
      badge: "", url: null, healthUrl: null,
      versionUrl: null,
      note: "Projekt zatím nemá kartu rozcestníku.",
    };
  }
  const url = allowedUrl(entry.url) ? entry.url : null;
  return {
    slug: entry.slug,
    visibility: ["public", "paused"].includes(entry.visibility)
      ? entry.visibility : "hidden",
    skupina: entry.skupina ?? null,
    badge: entry.badge ?? "",
    url: entry.visibility === "paused" ? null : url,
    healthUrl: entry.visibility !== "paused" && allowedUrl(entry.healthUrl)
      ? entry.healthUrl : null,
    versionUrl: entry.visibility !== "paused" && allowedUrl(entry.versionUrl)
      ? entry.versionUrl : null,
    note: product?.status === "prepared"
      ? "Připravujeme: karta může být viditelná jen " +
        "jako připravovaná, projekt veřejně aktivní není."
      : product?.status === "archived"
        ? "Archivovaný projekt se veřejně neukazuje."
        : entry.visibility === "public"
          ? "Karta je veřejná; viditelnost sama projekt " +
            "neaktivuje."
          : entry.visibility === "paused"
            ? "Projekt je pozastavený: veřejně šedě a " +
              "neklikací, jen varování, že není dostupný."
            : "Karta je skrytá, veřejně se neukazuje.",
  };
}

export function gatewayProjectSummary(product, manifest, directory) {
  return {
    productId: product.productId,
    name: product.name,
    description: product.description ?? "",
    ...descriptionFreshness(product.updatedAt ?? null, {
      description: product.description ?? "",
      productStatus: product.status,
    }),
    status: product.status,
    // Veřejně aktivní je jen active; prepared/hidden se
    // nikdy netváří jako spuštěný projekt.
    publicActive: product.status === "active",
    statusLabel: product.status === "active" ? "Aktivní"
      : product.status === "archived" ? "Archivovaný"
      : "Připravujeme",
    entitlements: product.entitlements ?? [],
    activatedAt: product.activatedAt ?? null,
    archivedAt: product.archivedAt ?? null,
    updatedAt: product.updatedAt ?? null,
    directory,
    capabilities: {
      schemaVersion: manifest.schemaVersion,
      projectStatus: manifest.projectStatus,
      source: manifest.source,
      operations: stateCounts(manifest.operations),
      accepts: {
        licences: manifest.acceptsLicences,
        featureFlags: manifest.acceptsFeatureFlags,
        identity: manifest.acceptsIdentity,
        content: manifest.acceptsContent,
        support: manifest.acceptsSupport,
      },
      dataClasses: stateCounts(manifest.dataClasses),
      guardrails: manifest.guardrails,
    },
  };
}

// Souhrn registru pro health: jen počty v rozsahu
// přístupu, žádná jména cizích projektů.
export function gatewayRegistrySummary(summaries) {
  const byStatus = { active: 0, prepared: 0, archived: 0 };
  const byVisibility = { public: 0, paused: 0, hidden: 0 };
  const operations = {};
  for (const s of summaries) {
    if (byStatus[s.status] !== undefined) byStatus[s.status] += 1;
    const vis = ["public", "paused"].includes(
      s.directory?.visibility) ? s.directory.visibility : "hidden";
    byVisibility[vis] += 1;
    for (const [state, count] of
        Object.entries(s.capabilities?.operations ?? {})) {
      operations[state] = (operations[state] ?? 0) + count;
    }
  }
  return {
    projectsInScope: summaries.length,
    byStatus,
    directoryVisibility: byVisibility,
    capabilityOperations: operations,
    note: "Počty jsou jen za projekty v rozsahu " +
      "přístupu. Připravovaný projekt není veřejně " +
      "aktivní a skrytá karta se veřejně neukazuje.",
  };
}
