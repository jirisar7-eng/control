// Automatický rozcestník projektů (1.20.17, Jiří 17. 12. 2026).
//
// Registr karet je oddělený od licenčních produktů Controlu:
// záznam může být propojený na produkt (product_id), nebo ruční
// bez produktu (typ Tátova cesta na hlavní doméně — jen karta
// s odkazem, přístup na cílový web není potřeba). Každý produkt
// bez záznamu dostane automaticky skrytý návrh; veřejně se karta
// ukáže až po doplnění odkazu a výslovném zapnutí viditelnosti
// neomezeným administrátorem v Controlu. Viditelnost v
// rozcestníku nikdy neaktivuje projekt: připravený (prepared)
// projekt dál odmítá veřejné API přepínačů/licencí, v rozcestníku
// se po výslovném zapnutí ukáže jen s označením „připravujeme“.
// Archivovaný propojený projekt se veřejně neukáže nikdy.
//
// 1.20.25 (Jiří 21. 12. 2026): společná nabídka „Služby
// Synthesis“ na všech projektech čte z Controlu. Nové pole
// skupina (sam = rodina Sama, synthesis = hlavní projekty,
// ostatni = další projekty Synthesis) a pohled
// ?view=launcher, který navíc vrací veřejné karty bez adresy
// jako připravované (url: null, status coming_soon) —
// neklikací, bez falešného odkazu. Skryté karty ven nejdou
// ani v launcheru, archivované nikdy. Veřejné adresy jen
// z allowlistu tatovacesta.cz + subdomény (fail-closed
// i při ručním zásahu do DB); cizí https ven nejde.

export const DIRECTORY_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const DIRECTORY_VISIBILITIES = ["hidden", "paused", "public"];
// Veřejný stav projektu (Jiří 24. 12. 2026 19:44–19:45):
// public = Veřejně aktivní (klikací), paused = Pozastavená
// (veřejně vidět šedě, neklikací, jen varování), hidden =
// Skrytá (nikde veřejně). Vnitřní stav active/prepared je
// něco jiného než veřejný stav.
export const PUBLIC_STATE_LABELS = {
  public: "Veřejně aktivní", paused: "Pozastavená", hidden: "Skrytá",
};
export const DIRECTORY_BADGES = ["", "coming_soon", "beta", "new"];
export const DIRECTORY_SKUPINY = ["sam", "synthesis", "ostatni"];
export const DIRECTORY_DEFAULT_SKUPINA = "synthesis";
// Známé zařazení existujících karet pro jednorázový backfill
// při přidání sloupce skupina (1.20.25). Nový/neznámý projekt
// padá pravdivě do "synthesis", nikdy sám do rodiny Sama.
export const DIRECTORY_KNOWN_SKUPINY = {
  "bezpecne-se-samem": "sam",
  "matematika-se-samem": "sam",
  "prvni-pomoc-se-samem": "sam",
  "samovy-minihry": "sam",
  "cteni-se-samem": "sam",
  "samuv-svet-kolem-nas": "sam",
  "samovy-pohadky-a-pisnicky": "sam",
  "sam-na-cestach": "sam",
  "rodinny-kalendar-a-ritualy": "sam",
  "ai-council": "ostatni",
  "mezi-mesty": "ostatni",
};
export function normalizeSkupina(value) {
  return DIRECTORY_SKUPINY.includes(value)
    ? value : DIRECTORY_DEFAULT_SKUPINA;
}
export const DIRECTORY_DEFAULT_ACCENT = "#176b4d";

// Počáteční karty. Seed běží jen jednou (značka v meta) a je
// insert-or-ignore: úpravy administrátora se nikdy nepřepisují
// a smazaný ruční záznam se při restartu nevrátí. Připravené
// projekty jsou skryté a bez odkazu, dokud je správce v Controlu
// nedoplní.
export const DIRECTORY_SEED = [
  {
    slug: "tatova-cesta", productId: null,
    nameCs: "Tátova cesta", nameSk: "Tátova cesta",
    descriptionCs: "Hlavní web Tátovy cesty: projekty, příběhy a pomoc pro táty a rodiny.",
    descriptionSk: "Hlavný web Tátovej cesty: projekty, príbehy a pomoc pre otcov a rodiny.",
    url: "https://tatovacesta.cz/", category: "Web", icon: "🧭",
    accent: "#8a5a12", sortOrder: 10, visibility: "public", badge: "",
    skupina: "synthesis",
  },
  {
    slug: "bezpecne-se-samem", productId: "BEZPECNE_SE_SAMEM",
    nameCs: "Bezpečně se Samem", nameSk: "Bezpečne so Samom",
    descriptionCs: "Bezpečnostní a naučná aplikace pro děti i dospělé: nácvik volání tísňových linek a další moduly.",
    descriptionSk: "Bezpečnostná a náučná aplikácia pre deti aj dospelých: nácvik volania tiesňových liniek a ďalšie moduly.",
    url: "https://zachranar.tatovacesta.cz/", category: "Aplikace",
    versionUrl: "https://zachranar.tatovacesta.cz/api/version",
    icon: "🐕", accent: "#176b4d", sortOrder: 20,
    visibility: "public", badge: "", skupina: "sam",
  },
  {
    slug: "matematika-se-samem", productId: "MATEMATIKA_SE_SAMEM",
    nameCs: "Matematika se Samem", nameSk: "Matematika so Samom",
    descriptionCs: "Škola hrou pro 1.–5. třídu.",
    descriptionSk: "Škola hrou pre 1.–5. ročník.",
    url: "", category: "Aplikace", icon: "🔢", accent: "#2456a6",
    sortOrder: 30, visibility: "hidden", badge: "coming_soon", skupina: "sam",
  },
  {
    slug: "samovy-minihry", productId: "SAMOVY_MINIHY",
    nameCs: "Samovy minihry", nameSk: "Samove minihry",
    descriptionCs: "Dětské minihry se Samem.",
    descriptionSk: "Detské minihry so Samom.",
    url: "", category: "Aplikace", icon: "🎲", accent: "#7a3b8f",
    sortOrder: 40, visibility: "hidden", badge: "coming_soon", skupina: "sam",
  },
];

export function ensureProjectDirectoryTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS project_directory_entries (
      slug TEXT PRIMARY KEY,
      product_id TEXT UNIQUE REFERENCES products(product_id),
      name_cs TEXT NOT NULL,
      name_sk TEXT NOT NULL DEFAULT '',
      description_cs TEXT NOT NULL DEFAULT '',
      description_sk TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT '',
      accent TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      visibility TEXT NOT NULL DEFAULT 'hidden'
        CHECK (visibility IN ('hidden', 'paused', 'public')),
      badge TEXT NOT NULL DEFAULT ''
        CHECK (badge IN ('', 'coming_soon', 'beta', 'new')),
      health_url TEXT NOT NULL DEFAULT '',
      version_url TEXT NOT NULL DEFAULT '',
      skupina TEXT NOT NULL DEFAULT 'synthesis'
        CHECK (skupina IN ('sam', 'synthesis', 'ostatni')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_directory_visibility_order
      ON project_directory_entries(visibility, sort_order, slug);
  `);
  // 1.20.19: volitelné health/version endpointy karty pro
  // stránku stavu služeb. Aditivní idempotentní migrace;
  // návrat kódu sloupce nechá bez škody být.
  let cols = db.prepare(
    "PRAGMA table_info(project_directory_entries)").all()
    .map((r) => r.name);
  // 1.20.62: veřejný stav Pozastavená. Stará tabulka má
  // CHECK jen hidden/public, SQLite ho neumí změnit —
  // idempotentní přestavba tabulky se zachováním dat.
  const tableSql = db.prepare(
    "SELECT sql FROM sqlite_master WHERE type='table' " +
    "AND name='project_directory_entries'").get()?.sql ?? "";
  if (tableSql && !tableSql.includes("'paused'")) {
    const expr = (col, fallback) => cols.includes(col)
      ? `COALESCE(${col}, ${fallback})` : fallback;
    db.exec(`
      ALTER TABLE project_directory_entries
        RENAME TO project_directory_entries_old61;
      CREATE TABLE project_directory_entries (
        slug TEXT PRIMARY KEY,
        product_id TEXT UNIQUE REFERENCES products(product_id),
        name_cs TEXT NOT NULL,
        name_sk TEXT NOT NULL DEFAULT '',
        description_cs TEXT NOT NULL DEFAULT '',
        description_sk TEXT NOT NULL DEFAULT '',
        url TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT '',
        icon TEXT NOT NULL DEFAULT '',
        accent TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        visibility TEXT NOT NULL DEFAULT 'hidden'
          CHECK (visibility IN ('hidden', 'paused', 'public')),
        badge TEXT NOT NULL DEFAULT ''
          CHECK (badge IN ('', 'coming_soon', 'beta', 'new')),
        health_url TEXT NOT NULL DEFAULT '',
        version_url TEXT NOT NULL DEFAULT '',
        skupina TEXT NOT NULL DEFAULT 'synthesis'
          CHECK (skupina IN ('sam', 'synthesis', 'ostatni')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      INSERT INTO project_directory_entries
        SELECT slug, ${expr("product_id", "NULL")}, name_cs,
          ${expr("name_sk", "''")}, ${expr("description_cs", "''")},
          ${expr("description_sk", "''")}, ${expr("url", "''")},
          ${expr("category", "''")}, ${expr("icon", "''")},
          ${expr("accent", "''")}, ${expr("sort_order", "0")},
          visibility, ${expr("badge", "''")},
          ${expr("health_url", "''")}, ${expr("version_url", "''")},
          CASE WHEN ${expr("skupina", "'synthesis'")}
              IN ('sam', 'synthesis', 'ostatni')
            THEN ${expr("skupina", "'synthesis'")}
            ELSE 'synthesis' END, created_at, updated_at
        FROM project_directory_entries_old61;
      DROP TABLE project_directory_entries_old61;
      CREATE INDEX IF NOT EXISTS idx_directory_visibility_order
        ON project_directory_entries(visibility, sort_order, slug);
    `);
  }
  cols = db.prepare(
    "PRAGMA table_info(project_directory_entries)").all()
    .map((r) => r.name);
  if (!cols.includes("health_url")) {
    db.exec("ALTER TABLE project_directory_entries " +
      "ADD COLUMN health_url TEXT NOT NULL DEFAULT ''");
  }
  if (!cols.includes("version_url")) {
    db.exec("ALTER TABLE project_directory_entries " +
      "ADD COLUMN version_url TEXT NOT NULL DEFAULT ''");
  }
  // 1.20.25: skupina pro společnou nabídku Služby Synthesis.
  // Aditivní idempotentní migrace; návrat kódu sloupec nechá
  // bez škody být. Neplatná hodnota (ruční zásah do DB) se
  // srovná na výchozí "synthesis", nikdy na rodinu Sama.
  if (!cols.includes("skupina")) {
    db.exec("ALTER TABLE project_directory_entries " +
      "ADD COLUMN skupina TEXT NOT NULL DEFAULT 'synthesis' " +
      "CHECK (skupina IN ('sam', 'synthesis', 'ostatni'))");
  }
  db.exec(
    "UPDATE project_directory_entries SET skupina = 'synthesis' " +
    "WHERE skupina NOT IN ('sam', 'synthesis', 'ostatni')");
  // Jednorázový backfill známých karet (1.20.25): existující
  // karty rodiny Sama a dalších projektů dostanou správnou
  // skupinu, jen dokud jsou na výchozí hodnotě. Značka v meta,
  // aby pozdější úprava administrátora držela a backfill ji
  // při restartu nepřepsal. Viditelnost ani adresy se nemění,
  // nic se nepublikuje.
  const skupinaBackfilled = db.prepare(
    "SELECT value FROM meta WHERE key = 'directory_skupina_backfill_v1'",
  ).get();
  if (!skupinaBackfilled) {
    const update = db.prepare(
      "UPDATE project_directory_entries SET skupina = ? " +
      "WHERE slug = ? AND skupina = 'synthesis'");
    for (const [slug, skupina] of
        Object.entries(DIRECTORY_KNOWN_SKUPINY)) {
      update.run(skupina, slug);
    }
    db.prepare(
      "INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)",
    ).run("directory_skupina_backfill_v1", new Date().toISOString());
  }
  // Jednorázový backfill (1.20.19): existující karta Sama
  // z 1.20.17 dostane známý version endpoint backendu, jen
  // když je prázdný a karta dál míří na zachranar doménu.
  // Značka v meta, aby pozdější ruční vymazání drželo.
  const backfilled = db.prepare(
    "SELECT value FROM meta WHERE key = 'directory_version_url_backfill_v1'",
  ).get();
  if (!backfilled) {
    db.prepare(
      `UPDATE project_directory_entries
         SET version_url = 'https://zachranar.tatovacesta.cz/api/version'
       WHERE slug = 'bezpecne-se-samem' AND version_url = ''
         AND url = 'https://zachranar.tatovacesta.cz/'`,
    ).run();
    db.prepare(
      "INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)",
    ).run("directory_version_url_backfill_v1", new Date().toISOString());
  }
}

function insertEntry(db, entry, nowIso) {
  const ts = nowIso();
  const info = db.prepare(
    `INSERT OR IGNORE INTO project_directory_entries
       (slug, product_id, name_cs, name_sk, description_cs,
        description_sk, url, category, icon, accent, sort_order,
        visibility, badge, health_url, version_url, skupina,
        created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    entry.slug, entry.productId ?? null, entry.nameCs,
    entry.nameSk ?? "", entry.descriptionCs ?? "",
    entry.descriptionSk ?? "", entry.url ?? "",
    entry.category ?? "", entry.icon ?? "", entry.accent ?? "",
    entry.sortOrder ?? 0, entry.visibility ?? "hidden",
    entry.badge ?? "", entry.healthUrl ?? "",
    entry.versionUrl ?? "", normalizeSkupina(entry.skupina), ts, ts,
  );
  return Number(info.changes) > 0;
}

// Seed počátečních karet, jen při prvním spuštění 1.20.17
// (značka v meta, aby smazaná ruční karta nevstávala z mrtvých).
// Vrací skutečně vytvořené záznamy pro audit; existující záznamy
// se nikdy nepřepisují.
export function seedProjectDirectory(db, nowIso) {
  const seeded = db.prepare(
    "SELECT value FROM meta WHERE key = 'project_directory_seeded_v1'",
  ).get();
  if (seeded) return [];
  const created = [];
  for (const entry of DIRECTORY_SEED) {
    // Propojený seed jen když produkt existuje (seed produktů
    // běží předtím); jinak by FK vložení odmítla.
    if (entry.productId) {
      const product = db.prepare(
        "SELECT product_id FROM products WHERE product_id = ?",
      ).get(entry.productId);
      if (!product) continue;
    }
    if (insertEntry(db, entry, nowIso)) created.push(entry);
  }
  db.prepare(
    "INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)",
  ).run("project_directory_seeded_v1", nowIso());
  return created;
}

export function slugFromProductId(productId) {
  const slug = String(productId ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
  return slug || "projekt";
}

function uniqueSlug(db, base) {
  let slug = base;
  for (let n = 2; ; n += 1) {
    const taken = db.prepare(
      "SELECT slug FROM project_directory_entries WHERE slug = ?",
    ).get(slug);
    if (!taken) return slug;
    const suffix = `-${n}`;
    slug = base.slice(0, 64 - suffix.length).replace(/-+$/g, "") + suffix;
  }
}

// Automatika: každý produkt bez záznamu dostane skrytý návrh
// (slug z product_id, název a popis z produktu, pořadí za
// posledním). Běží při startu i hned po založení projektu, takže
// nový projekt je v interním rozcestníku bez restartu a bez
// nového nasazení. Vrací vytvořené záznamy pro audit.
export function ensureDirectoryEntriesForProducts(db, nowIso) {
  const missing = db.prepare(
    `SELECT p.product_id, p.name, p.description, p.status
       FROM products p
       LEFT JOIN project_directory_entries d
         ON d.product_id = p.product_id
      WHERE d.slug IS NULL
      -- 1.22.83: ne podle created_at. Seed produktů běží
      -- v jedné dávce a ms jitter pod zátěží přehazoval
      -- pořadí auto-karet (chat/control, mail/sid),
      -- rozcestník i test pak byly nestabilní.
      -- product_id je deterministické.
      ORDER BY p.product_id`,
  ).all();
  const created = [];
  for (const product of missing) {
    const max = db.prepare(
      "SELECT COALESCE(MAX(sort_order), 0) AS m FROM project_directory_entries",
    ).get().m;
    const entry = {
      slug: uniqueSlug(db, slugFromProductId(product.product_id)),
      productId: product.product_id,
      nameCs: String(product.name ?? product.product_id).slice(0, 120),
      nameSk: "",
      descriptionCs: String(product.description ?? "").slice(0, 500),
      descriptionSk: "",
      url: "", category: "", icon: "", accent: "",
      sortOrder: Number(max) + 10,
      visibility: "hidden",
      badge: product.status === "prepared" ? "coming_soon" : "",
      // Nový projekt bez známého zařazení = synthesis; skupinu
      // mění neomezený administrátor v rozcestníku.
      skupina: DIRECTORY_DEFAULT_SKUPINA,
    };
    if (insertEntry(db, entry, nowIso)) created.push(entry);
  }
  return created;
}

// Sladění katalogu s registrem projektů (1.20.57): pravdivé
// počty pro administraci, aby rozdíl „10 projektů vs 8
// veřejných karet" nebyl záhada. Jen čtení, nic se
// nepublikuje ani nemaže: veřejná karta dál vzniká jen
// výslovným zapnutím neomezeným administrátorem, skrytá
// karta ani připravený projekt se ven neukazují.
export function directoryReconciliation(db) {
  const products = db.prepare(
    `SELECT product_id, name, status FROM products
      ORDER BY name, product_id`).all();
  const entries = listDirectoryEntries(db);
  const byProduct = new Map(entries
    .filter((e) => e.productId)
    .map((e) => [e.productId, e]));
  const publicCards = publicDirectoryCards(db);
  const launcherCards = publicDirectoryCards(db, "cs", "", "launcher");
  const brief = (p) => ({ productId: p.product_id,
    name: p.name, status: p.status,
    slug: byProduct.get(p.product_id)?.slug ?? null,
    visibility: byProduct.get(p.product_id)?.visibility ?? null });
  return {
    projectsTotal: products.length,
    projectsActive: products.filter((p) => p.status === "active").length,
    projectsPrepared: products.filter((p) => p.status === "prepared").length,
    projectsArchived: products.filter((p) => p.status === "archived").length,
    cardsTotal: entries.length,
    cardsPublic: entries.filter((e) => e.visibility === "public").length,
    cardsHidden: entries.filter((e) => e.visibility !== "public").length,
    cardsManual: entries.filter((e) => !e.productId).length,
    publicCardsShown: publicCards.length,
    launcherCardsShown: launcherCards.length,
    projectsWithoutCard: products
      .filter((p) => !byProduct.has(p.product_id)).map(brief),
    projectsHiddenCard: products.filter((p) =>
      byProduct.get(p.product_id)?.visibility !== "public" &&
      byProduct.has(p.product_id)).map(brief),
    manualCards: entries.filter((e) => !e.productId)
      .map((e) => ({ slug: e.slug, nameCs: e.nameCs,
        visibility: e.visibility })),
    note: "Rozdíl veřejných karet a veřejně vidět: veřejná " +
      "karta bez adresy z allowlistu, archivovaného nebo " +
      "připraveného projektu se veřejně neukáže, proto může " +
      "být vidět míň, než je veřejných karet. " +
      "Veřejně se ukazuje jen výslovně zapnutá karta " +
      "s adresou z allowlistu (launcher navíc veřejné karty " +
      "bez adresy jako připravované). Skrytá karta, " +
      "připravený ani archivovaný projekt se veřejně " +
      "neukazují; viditelnost projekt neaktivuje.",
  };
}

// Čerstvost popisu v katalogu (proud B, položka 34):
// popis ze seedu/registru se časem rozejde se skutečností
// (projekt mezitím aktivní, server běží), a katalog to
// nesmí tvářit jako ověřený fakt. Zastaralý = karta/projekt
// přes 30 dní neaktualizované, čas chybí/nejde přečíst,
// nebo popis dál tvrdí připravenost/neaktivitu projektu,
// který už je aktivní. Označení nic nemaže ani nepřepisuje.
export const DESCRIPTION_STALE_DAYS = 30;
const STALE_DESCRIPTION_RE =
  /veřejně neaktivní|verejne neaktívny|serverová část neběží|serverová časť nebeží|připravený projekt|pripravený projekt|veřejně neaktivní do|neaktivní do etapy/i;
export function descriptionFreshness(updatedAt, {
  nowMs = Date.now(), description = "", productStatus = null,
} = {}) {
  const parsed = typeof updatedAt === "string"
    ? Date.parse(updatedAt) : NaN;
  const ageDays = Number.isFinite(parsed)
    ? Math.floor((nowMs - parsed) / 86_400_000) : null;
  const contradictsStatus = productStatus === "active" &&
    STALE_DESCRIPTION_RE.test(String(description ?? ""));
  const stale = contradictsStatus || ageDays === null ||
    ageDays > DESCRIPTION_STALE_DAYS;
  return {
    descriptionUpdatedAt: Number.isFinite(parsed)
      ? updatedAt : null,
    descriptionAgeDays: ageDays,
    descriptionStale: stale,
    descriptionNote: contradictsStatus
      ? "Popis je zastaralý: tvrdí připravenost/neaktivitu, " +
        "ale projekt už je aktivní; před použitím ověřit."
      : stale
        ? "Popis je zastaralý: přes " + DESCRIPTION_STALE_DAYS +
          " dní neaktualizovaný (nebo bez času aktualizace); " +
          "před použitím ověřit proti živému stavu."
        : null,
  };
}

export function directoryEntryView(row) {
  if (!row) return null;
  const productStatus = row.product_id
    ? (["archived", "prepared"].includes(row.product_status)
      ? row.product_status : "active")
    : null;
  return {
    slug: row.slug,
    productId: row.product_id ?? null,
    productName: row.product_name ?? null,
    productStatus,
    manual: !row.product_id,
    nameCs: row.name_cs,
    nameSk: row.name_sk ?? "",
    descriptionCs: row.description_cs ?? "",
    descriptionSk: row.description_sk ?? "",
    url: row.url ?? "",
    category: row.category ?? "",
    icon: row.icon ?? "",
    accent: row.accent ?? "",
    sortOrder: Number(row.sort_order ?? 0),
    visibility: row.visibility,
    badge: row.badge ?? "",
    healthUrl: row.health_url ?? "",
    versionUrl: row.version_url ?? "",
    skupina: normalizeSkupina(row.skupina),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...descriptionFreshness(row.updated_at, {
      description: row.description_cs ?? "",
      productStatus,
    }),
  };
}

const ENTRY_SELECT = `
  SELECT d.*, p.name AS product_name, p.status AS product_status
    FROM project_directory_entries d
    LEFT JOIN products p ON p.product_id = d.product_id`;

export function listDirectoryEntries(db) {
  return db.prepare(
    `${ENTRY_SELECT} ORDER BY d.sort_order, d.slug`,
  ).all().map(directoryEntryView);
}

export function getDirectoryEntry(db, slug) {
  const row = db.prepare(`${ENTRY_SELECT} WHERE d.slug = ?`).get(slug);
  return directoryEntryView(row);
}

export function isHttpsUrl(value) {
  if (typeof value !== "string" || !value || value.length > 500) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && !parsed.username &&
      !parsed.password && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

// Allowlist veřejných adres (1.20.25): jen https na
// tatovacesta.cz a jejích subdoménách, bez credentials.
// Platí pro kartu i health/version endpointy ve veřejném a
// launcher výstupu; cizí https ven nejde (fail-closed).
export function isAllowedPublicUrl(value) {
  if (!isHttpsUrl(value)) return false;
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    return hostname === "tatovacesta.cz" ||
      hostname.endsWith(".tatovacesta.cz");
  } catch {
    return false;
  }
}

// Veřejné karty: jen výslovně zapnutá viditelnost, propojený
// archivovaný produkt nikdy, propojený připravený projekt jen
// jako „připravujeme“. Výchozí pohled (stránka /projekty,
// embed, API bez view) dál vrací jen karty s adresou
// z allowlistu. Pohled launcher (1.20.25) navíc vrací veřejné
// karty bez adresy jako připravované (url: null, status
// i badge coming_soon) pro společnou nabídku Služby
// Synthesis; skryté karty ven nejdou ani tam. product_id ven
// nejde. Jazyk sk padá na češtinu, když slovenský text chybí.
export function publicDirectoryCards(db, lang = "cs", category = "",
    view = "default") {
  const launcher = view === "launcher";
  const wantedCategory = String(category ?? "").trim().toLowerCase();
  const entries = listDirectoryEntries(db);
  const tataProductCard = entries.some((e) =>
    e.productId === "TATA_MA_PRAVO" &&
    ["public", "paused"].includes(e.visibility));
  return entries
    .filter((entry) => !(tataProductCard &&
      entry.slug === "tatova-cesta" && !entry.productId))
    .filter((entry) => entry.visibility === "public" ||
      entry.visibility === "paused")
    .filter((entry) => entry.productStatus !== "archived")
    // Karta s adresou mimo allowlist ven nejde celá (ani jako
    // připravovaná): falešný ani cizí odkaz nabídka nesmí nést.
    // Karta bez adresy jen v launcheru, jako připravovaná.
    .filter((entry) => entry.visibility === "paused"
      ? true
      : entry.url ? isAllowedPublicUrl(entry.url) : launcher)
    .filter((entry) => !wantedCategory ||
      entry.category.trim().toLowerCase() === wantedCategory)
    .map((entry) => {
      const paused = entry.visibility === "paused";
      const prepared = entry.productStatus === "prepared";
      const withoutUrl = paused || !entry.url;
      const comingSoon = prepared || withoutUrl;
      const badge = comingSoon ? "coming_soon" : entry.badge;
      return {
        slug: entry.slug,
        name: lang === "sk" && entry.nameSk ? entry.nameSk : entry.nameCs,
        description: lang === "sk" && entry.descriptionSk
          ? entry.descriptionSk : entry.descriptionCs,
        url: withoutUrl ? null : entry.url,
        category: entry.category,
        icon: entry.icon,
        accent: /^#[0-9a-fA-F]{6}$/.test(entry.accent)
          ? entry.accent.toLowerCase() : DIRECTORY_DEFAULT_ACCENT,
        badge: paused ? "" : badge,
        visibility: entry.visibility,
        status: paused ? "paused"
          : comingSoon ? "coming_soon" : "active",
        skupina: normalizeSkupina(entry.skupina),
        // Stav služeb (1.20.19): endpointy jen u viditelné
        // karty a jen z allowlistu; ručně poškozená hodnota
        // v DB se ven nedostane (fail-closed).
        healthUrl: !paused && isAllowedPublicUrl(entry.healthUrl)
          ? entry.healthUrl : null,
        versionUrl: !paused && isAllowedPublicUrl(entry.versionUrl)
          ? entry.versionUrl : null,
        sortOrder: entry.sortOrder,
        // Zastaralý popis katalog označí, netváří se jako
        // ověřený fakt (proud B, položka 34).
        descriptionUpdatedAt: entry.descriptionUpdatedAt ?? null,
        descriptionStale: entry.descriptionStale === true,
        descriptionNote: entry.descriptionNote ?? null,
      };
    });
}

const TEXT_FIELDS = [
  ["nameCs", "name_cs", 120, true],
  ["nameSk", "name_sk", 120, false],
  ["descriptionCs", "description_cs", 500, false],
  ["descriptionSk", "description_sk", 500, false],
  ["category", "category", 60, false],
  ["icon", "icon", 32, false],
];

// Validace vstupu admin API. partial=true pro PATCH (chybějící
// pole se nemění), existing je současný záznam pro kontrolu
// výsledného stavu. Veřejný záznam musí mít název; adresa je
// nepovinná (bez adresy = připravovaná karta jen v launcheru),
// ale když je vyplněná, musí být z allowlistu tatovacesta.cz.
// Vrací { error } nebo { values } s klíči sloupců DB.
export function validateDirectoryInput(body, { partial = false, existing = null } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const values = {};
  if (!partial || Object.hasOwn(body, "slug")) {
    if (typeof body.slug !== "string" ||
        body.slug.length < 2 || body.slug.length > 64 ||
        !DIRECTORY_SLUG_RE.test(body.slug)) {
      return { error: "invalid_directory_slug" };
    }
    values.slug = body.slug;
  }
  for (const [key, column, max, required] of TEXT_FIELDS) {
    if (partial && !Object.hasOwn(body, key)) continue;
    const raw = body[key] ?? "";
    if (typeof raw !== "string" || raw.length > max ||
        (required && !raw.trim())) {
      return { error: `invalid_directory_${key}` };
    }
    if (key === "icon" && /[<>&"']/.test(raw)) {
      return { error: "invalid_directory_icon" };
    }
    values[column] = raw.trim();
  }
  for (const [key, column] of [["url", "url"],
      ["healthUrl", "health_url"], ["versionUrl", "version_url"]]) {
    if (partial && !Object.hasOwn(body, key)) continue;
    const raw = body[key] ?? "";
    if (typeof raw !== "string" || raw.length > 500 ||
        (raw.trim() && !isAllowedPublicUrl(raw.trim()))) {
      return { error: `invalid_directory_${key}` };
    }
    values[column] = raw.trim();
  }
  if (!partial || Object.hasOwn(body, "accent")) {
    const raw = body.accent ?? "";
    if (typeof raw !== "string" ||
        (raw.trim() && !/^#[0-9a-fA-F]{6}$/.test(raw.trim()))) {
      return { error: "invalid_directory_accent" };
    }
    values.accent = raw.trim().toLowerCase();
  }
  if (!partial || Object.hasOwn(body, "sortOrder")) {
    const raw = body.sortOrder ?? 0;
    if (!Number.isInteger(raw) || raw < -10000 || raw > 100000) {
      return { error: "invalid_directory_sort_order" };
    }
    values.sort_order = raw;
  }
  if (!partial || Object.hasOwn(body, "visibility")) {
    const raw = body.visibility ?? "hidden";
    if (!DIRECTORY_VISIBILITIES.includes(raw)) {
      return { error: "invalid_directory_visibility" };
    }
    values.visibility = raw;
  }
  if (!partial || Object.hasOwn(body, "badge")) {
    const raw = body.badge ?? "";
    if (!DIRECTORY_BADGES.includes(raw)) {
      return { error: "invalid_directory_badge" };
    }
    values.badge = raw;
  }
  if (!partial || Object.hasOwn(body, "skupina")) {
    const raw = body.skupina === undefined
      ? DIRECTORY_DEFAULT_SKUPINA : body.skupina;
    if (!DIRECTORY_SKUPINY.includes(raw)) {
      return { error: "invalid_directory_skupina" };
    }
    values.skupina = raw;
  }
  // Výsledný stav: veřejná karta musí mít název. Bez adresy je
  // to připravovaná karta (jen launcher, neklikací); adresa
  // mimo allowlist veřejnou kartu neudělá. Starší záznam
  // s cizí adresou v DB jde PATCHem bez změny adresy dál
  // upravovat/skrýt, ven ale adresa nikdy nejde (výstupní
  // allowlist) — proto se tu kontroluje jen nově zadaná adresa,
  // ne zděděná hodnota.
  const finalVisibility = values.visibility ?? existing?.visibility ?? "hidden";
  const finalName = values.name_cs ?? existing?.nameCs ?? "";
  if (finalVisibility === "public" && !finalName.trim()) {
    return { error: "directory_public_requires_url" };
  }
  return { values };
}
