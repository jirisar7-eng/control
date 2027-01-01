// Capability manifest projektu pro bránu Sofie (Control
// 1.20.28, etapa 1 přímého napojení Sofie, Jiří schválil
// 21. 12. 2026 22:55).
//
// Manifest POPISUJE, co projekt umí přes Control/bránu.
// Nikdy sám o sobě nic nepovoluje: oprávnění dál vynucují
// scopes tokenu, RBAC admin účtu, scope projektového API
// klíče a serverová politika konektoru při každém požadavku.
//
// Bezpečnostní pravidla (fail-closed, nejdou přepsat ani
// uloženým manifestem):
// - připravený (prepared) projekt: všechny operace jen
//   planned/unavailable, veřejně neexistuje;
// - archivovaný projekt: všechny operace unavailable;
// - dětská data a tajemství (security) jsou vždy forbidden;
// - citlivé přepínače jen se schvalovacím záznamem
//   (approval_record_required), manifest to nemění.
//
// Uložení: tabulka project_capabilities drží jen popisnou
// úpravu neomezeného administrátora (stavy a poznámky).
// Efektivní manifest se při každém čtení přepočítá ze
// živého stavu projektu a guardrails se dosadí serverem,
// takže zastaralý nebo ručně upravený řádek v DB nemůže
// projekt aktivovat ani povolit zakázané datové třídy.

export const CAPABILITY_SCHEMA_VERSION = 1;
export const CAPABILITY_OPERATIONS = [
  "read", "find", "content", "settings", "operations",
  "deployments",
];
export const CAPABILITY_STATES = [
  "available", "planned", "unavailable",
];
export const CAPABILITY_DATA_CLASSES = [
  "public", "user", "family", "children", "security",
];
export const CAPABILITY_ACCEPTS = [
  "licences", "featureFlags", "identity", "content", "support",
];

const OPERATION_LABELS = {
  read: "Čtení stavu projektu",
  find: "Vyhledávání v projektu",
  content: "Práce s obsahem",
  settings: "Nastavení a přepínače",
  operations: "Provozní přehled",
  deployments: "Nasazení",
};
const DATA_CLASS_LABELS = {
  public: "Veřejná data",
  user: "Údaje uživatelů (jen metadata)",
  family: "Rodinná data",
  children: "Dětská data",
  security: "Tajemství a bezpečnostní údaje",
};
const ACCEPTS_LABELS = {
  licences: "Licence",
  featureFlags: "Přepínače funkcí",
  identity: "Synthesis ID (pseudonym a entitlement)",
  content: "Obsah",
  support: "Podpora",
};

export function ensureCapabilityTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS project_capabilities (
      product_id TEXT PRIMARY KEY
        REFERENCES products(product_id) ON DELETE CASCADE,
      manifest_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT,
      updated_by TEXT
    );
  `);
}

function entry(state, note) {
  return { state, note };
}

// Výchozí manifest odvozený ze stavu projektu a funkcí,
// které Control pro projekt skutečně má. `context` nese
// jen bezpečná metadata (počet přepínačů, existence API
// klíče, karta rozcestníku), nikdy obsah ani tajemství.
export function defaultCapabilityManifest(product, context = {}) {
  const status = product?.status ?? "prepared";
  const isSam = product?.productId === "BEZPECNE_SE_SAMEM";
  const featureCount = Number(context.featureCount ?? 0);
  const sensitiveCount = Number(context.sensitiveFeatureCount ?? 0);
  const hasApiKey = Boolean(context.hasActiveApiKey);

  let operations;
  let accepts;
  if (status === "archived") {
    const note = "Projekt je archivovaný; operace přes bránu " +
      "nejdou, dokud ho neomezený administrátor neobnoví.";
    operations = Object.fromEntries(CAPABILITY_OPERATIONS.map(
      (op) => [op, entry("unavailable", note)]));
    accepts = Object.fromEntries(CAPABILITY_ACCEPTS.map(
      (key) => [key, entry("unavailable", note)]));
  } else if (status !== "active") {
    // Prepared (i neznámý stav = fail-closed): projekt je
    // registrovaný v Controlu, ale veřejně neexistuje a
    // jeho brána neběží. Nic není available.
    const note = "Projekt je připravený (prepared), veřejně " +
      "neaktivní; operace poběží až po výslovné aktivaci " +
      "neomezeným administrátorem.";
    operations = {
      read: entry("planned", note),
      find: entry("planned", note),
      content: entry("planned", note),
      settings: entry("planned",
        "Přepínače jdou v Controlu nastavit předem, aplikace " +
        "je ale nedostane, dokud projekt není aktivní."),
      operations: entry("planned", note),
      deployments: entry("unavailable",
        "Nasazení přes Control nejde; nasazuje se po vlnách " +
        "se schválením konkrétní verze."),
    };
    accepts = {
      licences: entry("planned",
        "Licence/instalace připravený projekt veřejně odmítá."),
      featureFlags: entry("planned",
        "Přepínače existují v Controlu, veřejné API je nevydává."),
      identity: entry("planned",
        "Synthesis ID připravený projekt nedostane; " +
        "ověření identity poběží až po aktivaci."),
      content: entry("planned", note),
      support: entry("planned", note),
    };
  } else {
    operations = {
      read: entry("available",
        "Stav projektu, přepínače a souhrny přes Control " +
        "podle scopes/RBAC přístupu."),
      find: entry("available",
        "Vyhledávání v metadatech Controlu (projekty, audit, " +
        "licence) v rozsahu přístupu; žádný volný dotaz do " +
        "dat projektu."),
      content: isSam
        ? entry("available",
          "Obsah Bezpečně se Samem přes konektor jen jako " +
          "metadata; publikace patří člověku/schválení.")
        : entry("available",
          "Obsah přes konektor z registru Controlu: " +
          "registr projektu, karta rozcestníku, menu a " +
          "přesměrování (coverage partial); plné stránky " +
          "má napojené zatím jen Bezpečně se Samem."),
      settings: entry("available",
        featureCount
          ? `Přepínače funkcí v Controlu (${featureCount}, ` +
            `z toho citlivých ${sensitiveCount}); citlivé jen ` +
            "se schvalovacím záznamem."
          : "Přepínače funkcí v Controlu; citlivé jen se " +
            "schvalovacím záznamem."),
      operations: entry("available",
        "Provozní přehled a stav služeb přes Control."),
      deployments: entry("unavailable",
        "Nasazení přes Control nejde; nasazuje se po vlnách " +
        "se schválením konkrétní verze."),
    };
    accepts = {
      licences: entry("available",
        "Licence napříč Synthesis a instalace projektu; " +
        "ověření přes projektový klíč (scope licences:read)."),
      featureFlags: entry("available",
        hasApiKey
          ? "Projekt má aktivní API klíč; přepínače čte přes " +
            "/v1/project/features (scope features:read)."
          : "Přepínače přes /v1/project/features po vydání " +
            "projektového API klíče (scope features:read)."),
      identity: entry("available",
        "Ověření Synthesis ID přes projektový klíč " +
        "(scope identity:verify): jen pairwise pseudonym, " +
        "stav účtu, úroveň ověření a entitlement po " +
        "souhlasu uživatele; nikdy e-mail ani údaje dětí."),
      content: isSam
        ? entry("available",
          "Obsahová metadata přes konektor; těla zpráv a " +
          "publikace podle politiky a schválení.")
        : entry("available",
          "Registrový obsah projektu v Controlu (karta, " +
          "menu, přesměrování, coverage partial); plný " +
          "obsah zatím jen Bezpečně se Samem."),
      support: isSam
        ? entry("available",
          "Podpora Bezpečně se Samem přes konektor jen jako " +
          "metadata ticketů podle politiky.")
        : entry("available",
          "Podpora projektu přímo v Controlu: tickety, " +
          "odpovědi a stavy pro každý aktivní projekt."),
    };
  }

  const dataClasses = {
    public: status === "active"
      ? entry("available",
        "Veřejné karty rozcestníku a veřejné API projektu.")
      : entry(status === "archived" ? "unavailable" : "planned",
        "Veřejně se projekt zatím neukazuje jako aktivní; " +
        "karta rozcestníku je skrytá, dokud ji neomezený " +
        "administrátor nezapne."),
    user: status === "active"
      ? entry("available",
        "Jen pseudonymní metadata (instalace, licence, " +
        "souhrny), nikdy obsah účtu.")
      : entry(status === "archived" ? "unavailable" : "planned",
        "Žádná uživatelská data, dokud projekt není aktivní."),
    family: entry("unavailable",
      "Rodinná data přes bránu Sofie nejdou; patří jen " +
      "samotnému projektu a rodiči."),
    children: entry("forbidden",
      "Dětská data přes bránu nikdy. Žádná capability to " +
      "nemůže povolit."),
    security: entry("forbidden",
      "Tajemství, hesla, tokeny ani hodnoty klíčů přes " +
      "bránu nikdy; patří jen do trezoru."),
  };

  return {
    schemaVersion: CAPABILITY_SCHEMA_VERSION,
    productId: product?.productId ?? null,
    projectStatus: status,
    source: "derived",
    updatedAt: null,
    updatedBy: null,
    operations: withLabels(operations, OPERATION_LABELS),
    dataClasses: withLabels(dataClasses, DATA_CLASS_LABELS),
    accepts: withLabels(accepts, ACCEPTS_LABELS),
    // Zkratky pro strojové čtení; pravda je ve stavech výše.
    acceptsLicences: accepts.licences.state === "available",
    acceptsIdentity: accepts.identity.state === "available",
    acceptsFeatureFlags:
      accepts.featureFlags.state === "available",
    acceptsContent: accepts.content.state === "available",
    acceptsSupport: accepts.support.state === "available",
    guardrails: guardrails(),
  };
}

function withLabels(map, labels) {
  return Object.fromEntries(Object.entries(map).map(
    ([key, value]) => [key, { label: labels[key] ?? key, ...value }]));
}

export function guardrails() {
  return {
    childrenData: "forbidden",
    secrets: "forbidden",
    sensitiveSettings: "approval_record_required",
    note: "Manifest nic nepovoluje sám o sobě. Dětská data " +
      "a tajemství přes bránu nikdy; citlivý přepínač jen " +
      "se schvalovacím záznamem v Controlu. Oprávnění " +
      "vynucuje server (scopes, RBAC, politika konektoru).",
  };
}

function isPlainObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

// Validace úpravy manifestu neomezeným administrátorem.
// Přijímá jen známé klíče, stavy z výčtu a krátké poznámky.
// Zakázané datové třídy (children/security) nejdou nastavit
// na nic jiného než forbidden; pokus je chyba, ne tichý přepis.
export function validateCapabilityInput(body) {
  if (!isPlainObject(body)) return { error: "invalid_body" };
  const allowedTop = new Set(["operations", "dataClasses", "accepts"]);
  for (const key of Object.keys(body)) {
    if (!allowedTop.has(key)) {
      return { error: "invalid_capabilities",
        message: `Neznámé pole manifestu: ${key}. Guardrails ` +
          "nastavuje server a nejdou přepsat." };
    }
  }
  const sections = [
    ["operations", CAPABILITY_OPERATIONS, CAPABILITY_STATES],
    ["accepts", CAPABILITY_ACCEPTS, CAPABILITY_STATES],
    ["dataClasses", CAPABILITY_DATA_CLASSES,
      [...CAPABILITY_STATES, "forbidden"]],
  ];
  const out = {};
  for (const [section, keys, states] of sections) {
    if (body[section] === undefined) continue;
    if (!isPlainObject(body[section])) {
      return { error: "invalid_capabilities" };
    }
    out[section] = {};
    for (const [key, value] of Object.entries(body[section])) {
      if (!keys.includes(key) || !isPlainObject(value)) {
        return { error: "invalid_capabilities",
          message: `Neznámá capability ${section}.${key}.` };
      }
      if (value.state !== undefined &&
          !states.includes(value.state)) {
        return { error: "invalid_capability_state",
          message: `Neplatný stav ${section}.${key}.state; ` +
            `povoleno: ${states.join(", ")}.` };
      }
      if (section === "dataClasses" &&
          ["children", "security"].includes(key) &&
          value.state !== undefined && value.state !== "forbidden") {
        return { error: "capability_forbidden",
          message: "Dětská data a tajemství přes bránu nikdy; " +
            "tuhle datovou třídu manifest povolit nemůže." };
      }
      if (section !== "dataClasses" && value.state === "forbidden") {
        return { error: "invalid_capability_state" };
      }
      if (value.note !== undefined &&
          (typeof value.note !== "string" || value.note.length > 500)) {
        return { error: "invalid_capability_note",
          message: "Poznámka capability smí mít nejvýš 500 znaků." };
      }
      for (const field of Object.keys(value)) {
        if (!["state", "note"].includes(field)) {
          return { error: "invalid_capabilities",
            message: `Neznámé pole ${section}.${key}.${field}.` };
        }
      }
      out[section][key] = {
        ...(value.state !== undefined ? { state: value.state } : {}),
        ...(value.note !== undefined
          ? { note: value.note.trim() } : {}),
      };
    }
  }
  if (!Object.keys(out).length) {
    return { error: "nothing_to_update",
      message: "Manifest se nemění: pošlete operations, " +
        "dataClasses nebo accepts." };
  }
  return { value: out };
}

// Efektivní manifest: uložená úprava se promítne jen tam,
// kde to živý stav projektu dovolí. Prepared/archived
// projekt uložený manifest nikdy neaktivuje.
export function effectiveCapabilityManifest(product, context, stored) {
  const base = defaultCapabilityManifest(product, context);
  if (!stored || !isPlainObject(stored.manifest)) return base;
  const status = product?.status ?? "prepared";
  const merged = {
    ...base,
    source: "stored",
    updatedAt: stored.updatedAt ?? null,
    updatedBy: stored.updatedBy ?? null,
  };
  for (const section of ["operations", "dataClasses", "accepts"]) {
    const patch = stored.manifest[section];
    if (!isPlainObject(patch)) continue;
    for (const [key, value] of Object.entries(patch)) {
      if (!merged[section][key] || !isPlainObject(value)) continue;
      const next = { ...merged[section][key] };
      if (typeof value.note === "string" && value.note) {
        next.note = value.note.slice(0, 500);
      }
      if (typeof value.state === "string") {
        // Fail-closed stropy podle živého stavu projektu.
        if (section === "dataClasses" &&
            ["children", "security"].includes(key)) {
          next.state = "forbidden";
        } else if (status === "archived") {
          next.state = "unavailable";
        } else if (status !== "active" &&
            value.state === "available") {
          next.state = "planned";
        } else if ([...CAPABILITY_STATES, "forbidden"]
            .includes(value.state)) {
          next.state = value.state;
        }
      }
      merged[section][key] = next;
    }
  }
  merged.acceptsLicences =
    merged.accepts.licences.state === "available";
  merged.acceptsIdentity =
    merged.accepts.identity.state === "available";
  merged.acceptsFeatureFlags =
    merged.accepts.featureFlags.state === "available";
  merged.acceptsContent =
    merged.accepts.content.state === "available";
  merged.acceptsSupport =
    merged.accepts.support.state === "available";
  merged.guardrails = guardrails();
  return merged;
}

// Krátký pravdivý výpis schopností z manifestu (1.20.57):
// dřív /v1/agent/info vracelo capabilities: [] natvrdo a
// /muse/info jen heartbeat projektového klíče, takže živě
// vypadalo, že žádný projekt nic neumí. Výpis se odvozuje
// z efektivního manifestu (guardrails platí dál): available
// zvlášť, planned zvlášť, unavailable/forbidden se jako
// schopnost nikdy neuvádí. Manifest sám nic nepovoluje.
export function capabilitySummary(manifest) {
  const pick = (section, state) => Object.entries(
    manifest?.[section] ?? {})
    .filter(([, v]) => v?.state === state)
    .map(([k]) => `${section}.${k}`);
  return {
    available: [...pick("operations", "available"),
      ...pick("accepts", "available")],
    planned: [...pick("operations", "planned"),
      ...pick("accepts", "planned")],
    source: manifest?.source ?? "derived",
    projectStatus: manifest?.projectStatus ?? null,
    note: "Odvozeno z capability manifestu Controlu; " +
      "oprávnění dál vynucují scopes, RBAC a politika.",
  };
}

export function getStoredCapabilities(db, productId) {
  const row = db.prepare(
    "SELECT manifest_json, updated_at, updated_by " +
    "FROM project_capabilities WHERE product_id = ?",
  ).get(productId);
  if (!row) return null;
  let manifest = {};
  try { manifest = JSON.parse(row.manifest_json || "{}"); }
  catch { manifest = {}; }
  return {
    manifest: isPlainObject(manifest) ? manifest : {},
    updatedAt: row.updated_at ?? null,
    updatedBy: row.updated_by ?? null,
  };
}

export function capabilityManifestFor(db, product, context = {}) {
  return effectiveCapabilityManifest(
    product, context, getStoredCapabilities(db, product.productId));
}
