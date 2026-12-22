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
export const DIRECTORY_VISIBILITIES = ["hidden", "public"];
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
        CHECK (visibility IN ('hidden', 'public')),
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
  const cols = db.prepare(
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
      ORDER BY p.created_at, p.product_id`,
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
  return listDirectoryEntries(db)
    .filter((entry) => entry.visibility === "public")
    .filter((entry) => entry.productStatus !== "archived")
    // Karta s adresou mimo allowlist ven nejde celá (ani jako
    // připravovaná): falešný ani cizí odkaz nabídka nesmí nést.
    // Karta bez adresy jen v launcheru, jako připravovaná.
    .filter((entry) => entry.url
      ? isAllowedPublicUrl(entry.url)
      : launcher)
    .filter((entry) => !wantedCategory ||
      entry.category.trim().toLowerCase() === wantedCategory)
    .map((entry) => {
      const prepared = entry.productStatus === "prepared";
      const withoutUrl = !entry.url;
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
        badge,
        status: comingSoon ? "coming_soon" : "active",
        skupina: normalizeSkupina(entry.skupina),
        // Stav služeb (1.20.19): endpointy jen u viditelné
        // karty a jen z allowlistu; ručně poškozená hodnota
        // v DB se ven nedostane (fail-closed).
        healthUrl: isAllowedPublicUrl(entry.healthUrl)
          ? entry.healthUrl : null,
        versionUrl: isAllowedPublicUrl(entry.versionUrl)
          ? entry.versionUrl : null,
        sortOrder: entry.sortOrder,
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
