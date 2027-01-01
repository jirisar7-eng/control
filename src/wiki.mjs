// Wiki / společná paměť agentů + lokální support ticketů
// ostatních projektů + MinIO storage přes Control API.
// Obnoveno 24. 12. 2026 podle živého API Controlu 1.20.60
// (zdroj nasazené vlny se v lokálním workspace nenašel;
// tvary odpovědí ověřené přes konektor: wiki-categories,
// wiki-list/get/history, support-tickets/ticket, storage-list).
// Tajemství do Wiki nikdy: import odmítne zjevné klíče/tokeny.
import { createHash, createHmac, randomBytes, randomUUID }
  from "node:crypto";
import { TEXT_FORMAT_CSS, TEXT_FORMAT_CLIENT_JS,
  parseFrontmatter } from "./text-format.mjs";

export const WIKI_LIMITS = {
  bodyChars: 2_000_000, titleChars: 300, tags: 50,
  bulkArticles: 500, requestBytes: 20_971_520,
  commentChars: 20_000,
};
export const STORAGE_BUCKET_DEFAULT = "tatovacesta-studies";
export const STORAGE_MAX_BYTES = 50 * 1024 * 1024;

export function ensureWikiTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS wiki_articles (
      slug TEXT PRIMARY KEY, title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      project TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      tags_json TEXT NOT NULL DEFAULT '[]',
      source TEXT NOT NULL DEFAULT '',
      source_ref TEXT NOT NULL DEFAULT '',
      source_date TEXT NOT NULL DEFAULT '',
      version INTEGER NOT NULL DEFAULT 1,
      created_by TEXT NOT NULL DEFAULT '',
      updated_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS wiki_versions (
      slug TEXT NOT NULL, version INTEGER NOT NULL,
      title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '',
      author TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT '',
      source_ref TEXT NOT NULL DEFAULT '',
      source_date TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      PRIMARY KEY (slug, version));
    CREATE TABLE IF NOT EXISTS wiki_comments (
      id TEXT PRIMARY KEY, slug TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS wiki_invites (
      id TEXT PRIMARY KEY, label TEXT NOT NULL DEFAULT '',
      code_hash TEXT NOT NULL UNIQUE,
      created_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL, expires_at TEXT NOT NULL,
      revoked_at TEXT, last_used_at TEXT,
      role TEXT NOT NULL DEFAULT 'externi-ai-zapis');
    CREATE TABLE IF NOT EXISTS wiki_personal_archive (
      slug TEXT PRIMARY KEY, archived_at TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '', article_json TEXT NOT NULL,
      versions_json TEXT NOT NULL DEFAULT '[]',
      comments_json TEXT NOT NULL DEFAULT '[]');
    CREATE TABLE IF NOT EXISTS support_tickets_local (
      id TEXT PRIMARY KEY, product_id TEXT NOT NULL,
      subject TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      created_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS support_replies_local (
      id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL, created_at TEXT NOT NULL);
  `);
  // Pozvánky podle role (Jiří 24. 12. 2026 22:13): starší
  // tabulka bez sloupce role se doplní, existující pozvánky
  // dostanou výchozí externi-ai-zapis (čtení+zápis, jen Wiki).
  const cols = db.prepare("PRAGMA table_info(wiki_invites)")
    .all().map((r) => r.name);
  if (!cols.includes("role")) {
    db.exec("ALTER TABLE wiki_invites ADD COLUMN role " +
      "TEXT NOT NULL DEFAULT 'externi-ai-zapis'");
  }
  // Audience pozvánky (1.21.1): kód platí jen pro Wiki.
  if (!cols.includes("audience")) {
    db.exec("ALTER TABLE wiki_invites ADD COLUMN audience " +
      "TEXT NOT NULL DEFAULT 'synthesis-wiki'");
  }
  db.exec("UPDATE wiki_invites SET audience='synthesis-wiki' " +
    "WHERE audience IS NULL OR audience=''");
  // Expirace „nikdy“ (Jiří 24. 12. 2026 23:19):
  // expires_at smí být NULL = bez expirace.
  const expCol = db.prepare("PRAGMA table_info(wiki_invites)")
    .all().find((r) => r.name === "expires_at");
  if (expCol && expCol.notnull) {
    db.exec(`CREATE TABLE wiki_invites_new (
      id TEXT PRIMARY KEY, label TEXT NOT NULL DEFAULT '',
      code_hash TEXT NOT NULL UNIQUE,
      created_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL, expires_at TEXT,
      revoked_at TEXT, last_used_at TEXT,
      role TEXT NOT NULL DEFAULT 'externi-ai-zapis');
      INSERT INTO wiki_invites_new SELECT id,label,code_hash,
        created_by,created_at,expires_at,revoked_at,
        last_used_at,role FROM wiki_invites;
      DROP TABLE wiki_invites;
      ALTER TABLE wiki_invites_new RENAME TO wiki_invites;`);
  }
}

const now = () => new Date().toISOString();
const norm = (s) => String(s ?? "").normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function wikiSlug(raw, title = "") {
  const base = norm(raw || title).replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "").slice(0, 180);
  return base || null;
}

const SECRET_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bsyn_agent_[A-Za-z0-9_-]{8,}/,
  /\bghp_[A-Za-z0-9]{20,}/, /\bgithub_pat_[A-Za-z0-9_]{20,}/,
  /\bsk-[A-Za-z0-9_-]{20,}/,
];
export function wikiSecretFound(text) {
  return SECRET_PATTERNS.some((re) => re.test(String(text ?? "")));
}

// Výpisový úryvek: prostý text bez HTML/markdown značek, písmena se neztrácejí.
export function wikiPlainExcerpt(text) {
  return parseFrontmatter(String(text ?? "")).body
    .replace(/<[^>]*>/g, " ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~-]+/g, " ")
    .replace(/\s+/g, " ").trim().slice(0, 300);
}

function articleView(row, { body = false } = {}) {
  const text = String(row.body ?? "");
  return {
    slug: row.slug, title: row.title, project: row.project,
    category: row.category,
    tags: JSON.parse(row.tags_json || "[]"),
    source: row.source, sourceRef: row.source_ref,
    sourceDate: row.source_date, version: Number(row.version),
    createdBy: row.created_by, updatedBy: row.updated_by,
    createdAt: row.created_at, updatedAt: row.updated_at,
    excerpt: wikiPlainExcerpt(text),
    ...(body ? { body: text } : {}),
  };
}

export function wikiList(db, { query = "", project = "",
  category = "", tag = "", source = "", limit = 50,
  offset = 0, unlimited = false, shelves = null } = {}) {
  const rows = db.prepare(
    "SELECT * FROM wiki_articles ORDER BY updated_at DESC, slug",
  ).all();
  const q = norm(query);
  // Search guard (1.22.0): dotaz jen z combining značek
  // se normalizací složí na prázdný a nesmí vrátit vše.
  const emptyAfterNormalize =
    String(query ?? "").trim() !== "" && q.trim() === "";
  const filtered = rows.filter((r) => {
    if (emptyAfterNormalize) return false;
    if (isPersonalWikiArticle(r)) return false;
    if (shelves && !shelves.includes(wikiShelfOf(r).shelf)) {
      return false;
    }
    if (project && r.project !== project) return false;
    if (category && r.category !== category &&
        wikiShelfOf(r).category !== category &&
        wikiShelfOf(r).shelf !== category) return false;
    if (source && r.source !== source) return false;
    if (tag && !JSON.parse(r.tags_json || "[]").includes(tag)) {
      return false;
    }
    if (q && !norm(`${r.title} ${r.body} ${r.slug}`)
      .includes(q)) return false;
    return true;
  });
  // Pro nás žádné limity (Jiří 25. 12. 2026 18:59):
  // unlimited bez limit vrátí vše, s limit ho ctí bez
  // stropu 500. Ostatním strop 500 + stránkování offset.
  const cap = unlimited
    ? (limit == null || limit === "" ||
       !Number.isFinite(Number(limit)) || Number(limit) <= 0
      ? Infinity : Math.floor(Number(limit)))
    : Math.min(Math.max(Number(limit) || 50, 1), 500);
  const start = Math.max(Math.floor(Number(offset) || 0), 0);
  const page = filtered.slice(start, start + cap);
  const nextOffset = start + page.length < filtered.length
    ? start + page.length : null;
  return { total: filtered.length, offset: start,
    limit: cap === Infinity ? null : cap,
    hasMore: nextOffset !== null, nextOffset,
    articles: page.map((r) => articleView(r)) };
}

// Všechny články přes stránkování (1.20.78): kniha přes
// 500 článků se dřív tiše ořízla na první stránku.
export function wikiListAll(db, opts = {}) {
  const articles = [];
  let offset = 0, total = 0;
  for (;;) {
    const page = wikiList(db, { ...opts, limit: 500, offset });
    total = page.total;
    articles.push(...page.articles);
    if (!page.hasMore) break;
    offset = page.nextOffset;
  }
  return { total, articles };
}

export function wikiGet(db, slug) {
  const row = db.prepare(
    "SELECT * FROM wiki_articles WHERE slug = ?").get(slug);
  if (!row || isPersonalWikiArticle(row)) return null;
  const comments = db.prepare(
    `SELECT id, author, body, created_at FROM wiki_comments
     WHERE slug = ? ORDER BY created_at`).all(slug)
    .map((c) => ({ id: c.id, author: c.author, body: c.body,
      createdAt: c.created_at }));
  return { ...articleView(row, { body: true }), comments };
}


// Police a kategorie Wiki (Jiří 24. 12. 2026 21:57):
// články roztříděné podle projektů a témat, žádný článek
// bez kategorie. Původní project/category článku se
// nemění (historie zůstává), police je jen pohled nad nimi.
export const WIKI_SHELVES = [
  "PROJEKTY", "OSOBNÍ", "FANTAZIE A SVĚTY",
  "PRAVIDLA A AGENTI", "PROVOZ", "HISTORIE A ARCHIV",
];
export function wikiShelfOf(article) {
  const hay = norm([article?.category, article?.project,
    article?.title].join(" "));
  const has = (...words) => words.some((w) => hay.includes(w));
  if (has("fantazie", "kolebka", "pohadk", "hry a svety",
      "samuv svet", "sam na cestach")) {
    return { shelf: "FANTAZIE A SVĚTY", category: "Hry a světy" };
  }
  if (has("tata ma pravo", "tatova cesta")) {
    return { shelf: "PROJEKTY", category: "Táta má právo" };
  }
  if (has("bezpecne se samem", "matematika se samem",
      "cteni se samem", "samovy minihry", "maly zachranar",
      "rodina sama", "samem")) {
    return { shelf: "PROJEKTY", category: "Sam a projekty se Samem" };
  }
  if (has("piktos", "prvni pomoc", "rodinny kalendar")) {
    return { shelf: "PROJEKTY", category: "Společné projekty" };
  }
  if (has("synthesis control", "synthesis cms", "platforma",
      "cms", "synthesis")) {
    return { shelf: "PROJEKTY",
      category: "Synthesis Control a platforma" };
  }
  if (has("lide a skupiny", "terminy a zavazky", "vyzivne",
      "osobni")) {
    return { shelf: "OSOBNÍ", category: "Lidé, rodina a termíny" };
  }
  if (has("pravidla", "tym a role", "brany a tajemstvi",
      "skillgpt", "prenos chatgpt", "spoluprace", "agenti")) {
    return { shelf: "PRAVIDLA A AGENTI",
      category: "Pravidla, tým a agenti" };
  }
  if (has("infrastruktura", "vps", "docker", "provoz",
      "pristupy", "nasazovani")) {
    return { shelf: "PROVOZ", category: "Infrastruktura a provoz" };
  }
  if (has("historie", "kronika", "archiv", "rozhodnuti",
      "rejstrik", "knihovna", "legacy")) {
    return { shelf: "HISTORIE A ARCHIV",
      category: "Historie, kronika a rejstřík" };
  }
  if (has("aktualni stav", "fronta", "checklist",
      "projektove soubory", "rozcestnik")) {
    return { shelf: "PROJEKTY", category: "Stav, fronta a checklisty" };
  }
  return { shelf: "PROJEKTY", category: "Ostatní projekty" };
}


// Osobní články ve Wiki nemají co dělat, jen projektové
// (Jiří 24. 12. 2026 22:33, zadání 732). Osobní článek se
// přesune do zálohy mimo Wiki (wiki_personal_archive,
// obsah se neztratí) a ve Wiki, hledání, kategoriích ani
// pozvánkách externí AI se nikdy neukáže.
export function isPersonalWikiArticle(article) {
  if (!article) return false;
  if (wikiShelfOf(article).shelf === "OSOBNÍ") return true;
  const hay = norm([article.category, article.project].join(" "));
  return ["osobni", "lide a skupiny", "terminy a zavazky",
    "vyzivne", "rodina a vztahy"].some((w) => hay.includes(w));
}
export function archivePersonalWikiArticles(db) {
  ensureWikiTables(db);
  const rows = db.prepare("SELECT * FROM wiki_articles").all()
    .filter(isPersonalWikiArticle);
  const slugs = [];
  for (const r of rows) {
    const versions = db.prepare(
      "SELECT * FROM wiki_versions WHERE slug = ?").all(r.slug);
    const comments = db.prepare(
      "SELECT * FROM wiki_comments WHERE slug = ?").all(r.slug);
    db.prepare(`INSERT OR REPLACE INTO wiki_personal_archive
      (slug, archived_at, reason, article_json, versions_json,
       comments_json) VALUES (?,?,?,?,?,?)`).run(r.slug, now(),
      "osobni-clanek-mimo-wiki-732", JSON.stringify(r),
      JSON.stringify(versions), JSON.stringify(comments));
    db.prepare("DELETE FROM wiki_comments WHERE slug = ?")
      .run(r.slug);
    db.prepare("DELETE FROM wiki_versions WHERE slug = ?")
      .run(r.slug);
    db.prepare("DELETE FROM wiki_articles WHERE slug = ?")
      .run(r.slug);
    slugs.push(r.slug);
  }
  const remaining = db.prepare(
    "SELECT COUNT(*) n FROM wiki_articles").get().n;
  return { archived: slugs.length, slugs, remaining };
}
export function wikiPersonalArchiveCount(db) {
  ensureWikiTables(db);
  return db.prepare(
    "SELECT COUNT(*) n FROM wiki_personal_archive").get().n;
}

export function wikiCategories(db, allowedShelves = null) {
  const rows = db.prepare("SELECT * FROM wiki_articles").all()
    .filter((r) => !isPersonalWikiArticle(r) &&
      (!allowedShelves || allowedShelves.includes(wikiShelfOf(r).shelf)));
  const count = (fn) => {
    const out = {};
    for (const r of rows) {
      for (const k of fn(r)) if (k) out[k] = (out[k] || 0) + 1;
    }
    return out;
  };
  const shelves = {};
  for (const name of WIKI_SHELVES.filter((n) => n !== "OSOBNÍ")) {
    shelves[name] = { count: 0, categories: {} };
  }
  for (const r of rows) {
    const { shelf, category } = wikiShelfOf(r);
    shelves[shelf].count += 1;
    shelves[shelf].categories[category] =
      (shelves[shelf].categories[category] || 0) + 1;
  }
  return {
    total: rows.length,
    shelves,
    projects: count((r) => [r.project]),
    categories: count((r) => [r.category]),
    sources: count((r) => [r.source]),
    tags: count((r) => JSON.parse(r.tags_json || "[]")),
    limits: { ...WIKI_LIMITS },
  };
}

export function wikiImport(db, articles, author,
  { unlimited = false, inviteOnlyNew = false,
    shelves = null } = {}) {
  const result = { created: 0, updated: 0, errors: [] };
  if (!Array.isArray(articles) ||
      (!unlimited &&
       articles.length > WIKI_LIMITS.bulkArticles)) {
    return { ...result, error: "wiki_import_too_large" };
  }
  for (const a of articles) {
    const slug = wikiSlug(a?.slug, a?.title);
    const title = String(a?.title ?? "").trim();
    const body = String(a?.body ?? "");
    if (!slug || !title ||
        (!unlimited &&
         (title.length > WIKI_LIMITS.titleChars ||
          body.length > WIKI_LIMITS.bodyChars))) {
      result.errors.push({ slug: slug ?? null,
        error: "invalid_article" });
      continue;
    }
    if (wikiSecretFound(body) || wikiSecretFound(title)) {
      result.errors.push({ slug, error: "secret_rejected" });
      continue;
    }
    if (isPersonalWikiArticle({ title, project: a.project,
        category: a.category })) {
      db.prepare(`INSERT OR REPLACE INTO wiki_personal_archive
        (slug, archived_at, reason, article_json, versions_json,
         comments_json) VALUES (?,?,?,?,?,?)`).run(slug, now(),
        "osobni-clanek-mimo-wiki-732",
        JSON.stringify({ slug, title, body,
          project: String(a.project ?? ""),
          category: String(a.category ?? "") }), "[]", "[]");
      result.archivedPersonal = (result.archivedPersonal || 0) + 1;
      continue;
    }
    const tags = Array.isArray(a.tags)
      ? a.tags.map(String).slice(0, WIKI_LIMITS.tags) : [];
    const existing = db.prepare(
      "SELECT * FROM wiki_articles WHERE slug = ?").get(slug);
    // Pozvaná externí AI (1.21.1): smí jen nové články
    // v povolených policích, cizí článek nepřepíše — tak
    // to slibuje i text pozvánky.
    if (inviteOnlyNew && existing) {
      result.errors.push({ slug,
        error: "invite_cannot_overwrite" });
      continue;
    }
    if (shelves && !shelves.includes(wikiShelfOf({
      project: String(a.project ?? ""),
      category: String(a.category ?? ""), title,
      slug }).shelf)) {
      result.errors.push({ slug, error: "shelf_not_allowed" });
      continue;
    }
    const ts = now();
    const version = existing ? Number(existing.version) + 1 : 1;
    const fields = {
      title, body, project: String(a.project ?? ""),
      category: String(a.category ?? ""),
      tags: JSON.stringify(tags),
      source: String(a.source ?? ""),
      sourceRef: String(a.sourceRef ?? a.source_ref ?? ""),
      sourceDate: String(a.sourceDate ?? a.source_date ?? ""),
    };
    if (existing) {
      db.prepare(`UPDATE wiki_articles SET title=?, body=?,
        project=?, category=?, tags_json=?, source=?,
        source_ref=?, source_date=?, version=?, updated_by=?,
        updated_at=? WHERE slug=?`).run(fields.title, fields.body,
        fields.project, fields.category, fields.tags,
        fields.source, fields.sourceRef, fields.sourceDate,
        version, author, ts, slug);
      result.updated += 1;
    } else {
      db.prepare(`INSERT INTO wiki_articles (slug, title, body,
        project, category, tags_json, source, source_ref,
        source_date, version, created_by, updated_by,
        created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(slug,
        fields.title, fields.body, fields.project,
        fields.category, fields.tags, fields.source,
        fields.sourceRef, fields.sourceDate, version, author,
        author, ts, ts);
      result.created += 1;
    }
    db.prepare(`INSERT OR REPLACE INTO wiki_versions (slug,
      version, title, body, author, note, source, source_ref,
      source_date, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(slug, version, fields.title, fields.body, author,
        String(a.note ?? ""), fields.source, fields.sourceRef,
        fields.sourceDate, ts);
  }
  return result;
}

export function wikiHistory(db, slug) {
  const row = db.prepare(
    "SELECT * FROM wiki_articles WHERE slug = ?").get(slug);
  if (!row || isPersonalWikiArticle(row)) return [];
  return db.prepare(
    `SELECT slug, version, title, author, note, source,
     source_ref, source_date, created_at FROM wiki_versions
     WHERE slug = ? ORDER BY version DESC`).all(slug)
    .map((r) => ({ ...r, version: Number(r.version) }));
}

export function wikiRollback(db, slug, version, author) {
  const target = db.prepare(
    "SELECT * FROM wiki_versions WHERE slug = ? AND version = ?",
  ).get(slug, Number(version));
  const current = db.prepare(
    "SELECT * FROM wiki_articles WHERE slug = ?").get(slug);
  if (!target || !current) return null;
  const next = Number(current.version) + 1;
  const ts = now();
  db.prepare(`UPDATE wiki_articles SET title=?, body=?,
    version=?, updated_by=?, updated_at=? WHERE slug=?`)
    .run(target.title, target.body, next, author, ts, slug);
  db.prepare(`INSERT INTO wiki_versions (slug, version, title,
    body, author, note, source, source_ref, source_date,
    created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`).run(slug, next,
    target.title, target.body, author,
    `rollback na verzi ${target.version}`, target.source,
    target.source_ref, target.source_date, ts);
  return wikiGet(db, slug);
}

export function wikiComment(db, slug, body, author,
  { unlimited = false } = {}) {
  const text = String(body ?? "").trim();
  if (!text || (!unlimited &&
      text.length > WIKI_LIMITS.commentChars)) return null;
  if (!db.prepare("SELECT slug FROM wiki_articles WHERE slug=?")
    .get(slug)) return null;
  const id = randomUUID();
  db.prepare(`INSERT INTO wiki_comments (id, slug, author, body,
    created_at) VALUES (?,?,?,?,?)`)
    .run(id, slug, author, text, now());
  return { id, slug, author, body: text };
}

// Pozvánky do Wiki podle role (Jiří 24. 12. 2026 22:13):
// jakákoli AI i uživatel podle role pouhým odkazem s kódem.
// Role řídí čtení/zápis/komentáře a povolené police, nikdy
// nad rámec role, brány a tajemství nikdy. Kód se ukáže
// jednou, v DB jen SHA-256 hash, okamžité zneplatnění.
export const WIKI_INVITE_ROLES = {
  "externi-ai-cteni": { label: "Externí AI — jen čtení",
    read: true, write: false, comment: false, shelves: null },
  "externi-ai-zapis": { label: "Externí AI — čtení a zápis",
    read: true, write: true, comment: true, shelves: null },
  // Exportní AI brána 1.22.19: Jiřího osobní GPT na
  // ChatGPT Free. Jen čtení Context Packu a Wiki,
  // žádný zápis; běžná Wiki pozvánka export neotevře.
  "externi-ai-export": {
    label: "Externí AI — export Context Pack (Jiřího GPT)",
    read: true, write: false, comment: false, shelves: null },
  "dobrovolnik": { label: "Dobrovolník",
    read: true, write: false, comment: true,
    shelves: ["PROJEKTY", "FANTAZIE A SVĚTY",
      "PRAVIDLA A AGENTI"] },
  "clen-tymu": { label: "Člen týmu",
    read: true, write: true, comment: true, shelves: null },
  "tester": { label: "Tester",
    read: true, write: false, comment: true,
    shelves: ["PROJEKTY", "PRAVIDLA A AGENTI", "PROVOZ"] },
};
export const WIKI_INVITE_DEFAULT_ROLE = "externi-ai-zapis";
export const WIKI_INVITE_AUDIENCE = "synthesis-wiki";
export function wikiInviteRoleInfo(role) {
  return WIKI_INVITE_ROLES[role] ??
    WIKI_INVITE_ROLES[WIKI_INVITE_DEFAULT_ROLE];
}
export function wikiInviteShelfAllowed(invite, shelf) {
  const info = wikiInviteRoleInfo(invite?.role);
  return !info.shelves || info.shelves.includes(shelf);
}
// Výběr expirace od minut po nikdy (Jiří 23:19).
export const WIKI_INVITE_EXPIRY_OPTIONS = [
  { minutes: 5, label: "5 minut" },
  { minutes: 15, label: "15 minut" },
  { minutes: 30, label: "30 minut" },
  { minutes: 60, label: "1 hodina" },
  { minutes: 180, label: "3 hodiny" },
  { minutes: 720, label: "12 hodin" },
  { minutes: 1440, label: "1 den" },
  { minutes: 10080, label: "7 dní" },
  { minutes: 43200, label: "30 dní" },
  { minutes: 129600, label: "90 dní" },
  { minutes: 525600, label: "365 dní" },
  { minutes: null, label: "nikdy" },
];
export function wikiInviteExpiryLabel(expiresAt) {
  if (!expiresAt) return "platnost: nikdy (bez expirace)";
  return `platnost do ${new Date(expiresAt)
    .toLocaleString("cs-CZ", { timeZone: "Europe/Prague",
      day: "numeric", month: "long", year: "numeric",
      hour: "2-digit", minute: "2-digit" })}`;
}
export function wikiInviteCreate(db, { label = "", days = 90,
  expiresInMinutes, createdBy = "",
  role = WIKI_INVITE_DEFAULT_ROLE } = {}) {
  ensureWikiTables(db);
  if (!WIKI_INVITE_ROLES[role]) return { error: "invalid_role" };
  let expires;
  if (expiresInMinutes !== undefined) {
    if (expiresInMinutes === null ||
        expiresInMinutes === "never") {
      expires = null;
    } else if (WIKI_INVITE_EXPIRY_OPTIONS.some(
        (o) => o.minutes === Number(expiresInMinutes))) {
      expires = new Date(Date.now() +
        Number(expiresInMinutes) * 60_000).toISOString();
    } else return { error: "invalid_expires" };
  } else {
    expires = new Date(Date.now() +
      Math.min(Math.max(Number(days) || 90, 1), 365) *
      86_400_000).toISOString();
  }
  const code = `wiki_${randomBytes(24).toString("base64url")}`;
  const id = randomUUID();
  db.prepare(`INSERT INTO wiki_invites (id, label, code_hash,
    created_by, created_at, expires_at, role, audience)
    VALUES (?,?,?,?,?,?,?,?)`)
    .run(id, String(label).slice(0, 120),
      createHash("sha256").update(code).digest("hex"),
      createdBy, now(), expires, role, WIKI_INVITE_AUDIENCE);
  return { id, label: String(label), code, expiresAt: expires,
    audience: WIKI_INVITE_AUDIENCE,
    expiresLabel: wikiInviteExpiryLabel(expires),
    role, roleLabel: WIKI_INVITE_ROLES[role].label };
}
// Text pozvánky ke kopírování pro AI (Jiří 24. 12. 2026
// 23:43): kopírovaný text nese, co AI může a nemůže, roli,
// platnost, odkaz a krátký návod. Lidsky česky, připravený
// vložit přímo AI. Kód je jen v odkazu, nikde jinde.
export function wikiInviteUrl(role, code,
    base = "https://control.tatovacesta.cz") {
  const path = role === "externi-ai-export"
    ? "/export.txt" : "/wiki";
  return `${base}${path}?kod=${encodeURIComponent(code)}`;
}
export function wikiInviteCopyText({ label = "", role =
  WIKI_INVITE_DEFAULT_ROLE, expiresAt = null, url = "" } = {}) {
  const info = wikiInviteRoleInfo(role);
  if (role === "externi-ai-export") {
    const wikiUrl = url.replace("/export.txt?", "/wiki.txt?");
    return [
      `Pozvánka do Synthesis${label ? ` pro: ${label}` : ""}`,
      `Role: ${info.label}. ${wikiInviteExpiryLabel(expiresAt)}.`,
      `Odkaz na textový Context Pack (načti přesně tento odkaz): ${url}`,
      `Odkaz na celou Wiki v prostém textu: ${wikiUrl}`,
      "",
      "Krátký návod:",
      "1. Načti odkaz na Context Pack. Je to prostý text bez JavaScriptu: " +
        "aktuální stav projektů, úkolů, výsledků a důkazů, police a " +
        "kategorie Wiki, kontrolní celkový počet článků a přesné další adresy.",
      "2. Celou Wiki čti přes odkaz na prostý text Wiki a přesné adresy " +
        "stránek a článků v něm. Stránkování pokračuj, dokud neuvidíš " +
        "konec; počet přečtených článků porovnej s kontrolním počtem. " +
        "Nic si nesestavuj ani nezkracuj.",
      "3. Máš jen čtení, nic nezapisuj.",
      "",
      "Co smíš: číst Context Pack a všechny police Wiki v prostém textu.",
      "Co nesmíš: zapisovat ani měnit články, mazat, nasazovat, " +
        "publikovat, pracovat s tajemstvími ani vstupovat do " +
        "ostatních částí Controlu.",
      "Tajemství nikdy nepatří do Wiki a kód pozvánky nikomu " +
        "neposílej ani nezveřejňuj.",
    ].join("\n");
  }
  const smi = ["číst články Wiki, které ti role dovolí"];
  if (info.write) smi.push("zapisovat nové články do Wiki");
  if (info.comment) smi.push("komentovat články");
  const nesmi = info.write
    ? "přepisovat cizí články, mazat, nasazovat, publikovat, " +
      "pracovat s tajemstvími ani vstupovat do ostatních " +
      "částí Controlu"
    : "zapisovat ani měnit články, mazat, nasazovat, " +
      "publikovat, pracovat s tajemstvími ani vstupovat " +
      "do ostatních částí Controlu";
  const police = info.shelves
    ? `Vidíš jen police: ${info.shelves.join(", ")}.`
    : "Vidíš všechny police Wiki.";
  const zapis = info.write
    ? "Zápis: načti odkaz /wiki/zapsat?kod=<KÓD Z ODKAZU>" +
      "&titulek=<titulek>&text=<text> (max 8000 znaků). " +
      "Komentář: /wiki/komentar/<slug>?kod=<KÓD>&text=<text>."
    : info.comment
      ? "Komentář: načti odkaz /wiki/komentar/<slug>" +
        "?kod=<KÓD Z ODKAZU>&text=<text> (max 4000 znaků)."
      : "Máš jen čtení, nic nezapisuj.";
  return [
    `Pozvánka do Wiki Synthesis${label ? ` pro: ${label}` : ""}`,
    `Role: ${info.label}. ${wikiInviteExpiryLabel(expiresAt)}.`,
    `Odkaz: ${url}`,
    "",
    "Krátký návod:",
    "1. Načti odkaz výše. Vrátí stránku Wiki s pokyny, " +
      "policemi a kategoriemi. Žádný konektor, přihlášení " +
      "ani formulář nepotřebuješ, stačí načíst odkaz.",
    "2. Články a kategorie otevírej kliknutím na odkazy " +
      "na stránce Wiki, hledání i zápis mají na stránce " +
      "formulář. Přímé adresy: hledání /wiki/hledat?kod=" +
      "<KÓD Z ODKAZU>&q=<dotaz>, článek " +
      "/wiki/clanek/<slug>?kod=<KÓD>.",
    `3. ${zapis}`,
    "",
    `Co smíš: ${smi.join(", ")}. ${police}`,
    `Co nesmíš: ${nesmi}. Přístup je jen do Wiki.`,
    "Tajemství do Wiki nikdy nepatří a kód pozvánky nikomu " +
      "neposílej ani nezveřejňuj.",
  ].join("\n");
}
export function wikiInvites(db) {
  ensureWikiTables(db);
  return db.prepare(
    `SELECT id, label, created_by, created_at, expires_at,
     revoked_at, last_used_at, role, audience FROM wiki_invites
     ORDER BY created_at DESC`).all().map((r) => ({
    audience: r.audience || WIKI_INVITE_AUDIENCE,
    id: r.id, label: r.label, createdBy: r.created_by,
    createdAt: r.created_at, expiresAt: r.expires_at,
    revokedAt: r.revoked_at, lastUsedAt: r.last_used_at,
    role: r.role || WIKI_INVITE_DEFAULT_ROLE,
    roleLabel: wikiInviteRoleInfo(r.role).label,
    expiresLabel: wikiInviteExpiryLabel(r.expires_at),
    status: r.revoked_at ? "revoked"
      : r.expires_at && Date.parse(r.expires_at) <= Date.now()
        ? "expired" : "active",
  }));
}
export function wikiInviteRevoke(db, id) {
  const info = db.prepare(
    "UPDATE wiki_invites SET revoked_at=? WHERE id=? AND revoked_at IS NULL",
  ).run(now(), id);
  return Number(info.changes) > 0;
}
export function wikiInviteResolve(db, code) {
  if (typeof code !== "string" || code.length < 20) return null;
  ensureWikiTables(db);
  const row = db.prepare(
    "SELECT * FROM wiki_invites WHERE code_hash = ?",
  ).get(createHash("sha256").update(code).digest("hex"));
  if (!row || row.revoked_at || (row.expires_at &&
      Date.parse(row.expires_at) <= Date.now())) return null;
  if (row.audience !== WIKI_INVITE_AUDIENCE) {
    return null;
  }
  db.prepare("UPDATE wiki_invites SET last_used_at=? WHERE id=?")
    .run(now(), row.id);
  return row;
}

// ---- lokální support ticketů projektů bez vlastního backendu
export function supportLocalList(db, productId, status = "") {
  return db.prepare(
    `SELECT * FROM support_tickets_local WHERE product_id = ?
     ${status ? "AND status = ?" : ""}
     ORDER BY created_at DESC`,
  ).all(...(status ? [productId, status] : [productId]));
}
export function supportLocalCreate(db, productId,
  { subject = "", body = "" } = {}, author) {
  const id = randomUUID();
  const ts = now();
  db.prepare(`INSERT INTO support_tickets_local (id, product_id,
    subject, body, status, created_by, created_at, updated_at)
    VALUES (?,?,?,?,?,?,?,?)`).run(id, productId,
    String(subject).slice(0, 300), String(body).slice(0, 20000),
    "open", author, ts, ts);
  return supportLocalGet(db, productId, id).ticket;
}
export function supportLocalGet(db, productId, id) {
  const ticket = db.prepare(
    `SELECT * FROM support_tickets_local
     WHERE product_id = ? AND id = ?`).get(productId, id);
  if (!ticket) return null;
  const replies = db.prepare(
    `SELECT * FROM support_replies_local WHERE ticket_id = ?
     ORDER BY created_at`).all(id);
  return { ticket, replies };
}
export function supportLocalReply(db, productId, id, body, author) {
  if (!supportLocalGet(db, productId, id)) return null;
  const reply = { id: randomUUID(), ticket_id: id, author,
    body: String(body ?? "").slice(0, 20000),
    created_at: now() };
  if (!reply.body.trim()) return null;
  db.prepare(`INSERT INTO support_replies_local (id, ticket_id,
    author, body, created_at) VALUES (?,?,?,?,?)`)
    .run(reply.id, id, author, reply.body, reply.created_at);
  db.prepare(
    "UPDATE support_tickets_local SET updated_at=? WHERE id=?",
  ).run(reply.created_at, id);
  return reply;
}
export function supportLocalStatus(db, productId, id, status) {
  if (!["open", "closed", "in_progress"].includes(status)) {
    return null;
  }
  const info = db.prepare(
    `UPDATE support_tickets_local SET status=?, updated_at=?
     WHERE product_id=? AND id=?`).run(status, now(), productId, id);
  return Number(info.changes)
    ? supportLocalGet(db, productId, id).ticket : null;
}

// ---- MinIO/S3 storage: SigV4 ručně, tajemství jen z env serveru
export function storageConfig(env = process.env) {
  const endpoint = env.CONTROL_MINIO_ENDPOINT ||
    env.MINIO_ENDPOINT || "";
  const accessKey = env.CONTROL_MINIO_ACCESS_KEY ||
    env.MINIO_ACCESS_KEY || env.MINIO_ROOT_USER || "";
  const secretKey = env.CONTROL_MINIO_SECRET_KEY ||
    env.MINIO_SECRET_KEY || env.MINIO_ROOT_PASSWORD || "";
  const bucket = env.CONTROL_MINIO_BUCKET || env.MINIO_BUCKET ||
    STORAGE_BUCKET_DEFAULT;
  const region = env.CONTROL_MINIO_REGION || env.MINIO_REGION ||
    "us-east-1";
  return endpoint && accessKey && secretKey
    ? { endpoint: endpoint.replace(/\/+$/, ""), accessKey,
        secretKey, bucket, region }
    : null;
}

function s3Sign(cfg, method, key, query, payloadHash, date) {
  const amzDate = date.toISOString().replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const dateStamp = amzDate.slice(0, 8);
  const url = new URL(cfg.endpoint);
  const canonicalUri = `/${cfg.bucket}` +
    (key ? `/${key.split("/").map(encodeURIComponent).join("/")}`
      : "");
  const canonicalQuery = [...new URLSearchParams(query).entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
  const headers = { host: url.host, "x-amz-content-sha256":
    payloadHash, "x-amz-date": amzDate };
  const signed = Object.keys(headers).sort().join(";");
  const canonical = [method, canonicalUri, canonicalQuery,
    Object.keys(headers).sort()
      .map((k) => `${k}:${headers[k]}\n`).join(""), signed,
    payloadHash].join("\n");
  const scope = `${dateStamp}/${cfg.region}/s3/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope,
    createHash("sha256").update(canonical).digest("hex")]
    .join("\n");
  const hmac = (k, v) => createHmac("sha256", k).update(v)
    .digest();
  const signingKey = hmac(hmac(hmac(hmac(
    `AWS4${cfg.secretKey}`, dateStamp), cfg.region), "s3"),
    "aws4_request");
  const signature = createHmac("sha256", signingKey)
    .update(toSign).digest("hex");
  return {
    url: `${cfg.endpoint}${canonicalUri}` +
      (canonicalQuery ? `?${canonicalQuery}` : ""),
    headers: { ...headers, authorization:
      `AWS4-HMAC-SHA256 Credential=${cfg.accessKey}/${scope}, ` +
      `SignedHeaders=${signed}, Signature=${signature}` },
  };
}

export async function storageRequest(cfg, method, key = "",
  { query = {}, body = null, contentType = "" } = {}) {
  const payload = body == null ? Buffer.alloc(0)
    : Buffer.isBuffer(body) ? body : Buffer.from(body);
  const hash = createHash("sha256").update(payload).digest("hex");
  const signed = s3Sign(cfg, method, key, query, hash, new Date());
  const res = await fetch(signed.url, { method,
    headers: { ...signed.headers,
      ...(contentType ? { "content-type": contentType } : {}) },
    body: ["GET", "HEAD", "DELETE"].includes(method)
      ? undefined : payload,
    signal: AbortSignal.timeout(30_000) });
  return res;
}

export function parseStorageListXml(xml) {
  const objects = [];
  for (const m of String(xml).matchAll(
    /<Contents>([\s\S]*?)<\/Contents>/g)) {
    const pick = (tag) => m[1].match(
      new RegExp(`<${tag}>([^<]*)</${tag}>`))?.[1] ?? null;
    objects.push({ key: pick("Key"),
      size: Number(pick("Size") ?? 0),
      lastModified: pick("LastModified"),
      etag: (pick("ETag") ?? "").replaceAll("&quot;", '"') });
  }
  return objects;
}

export const WIKI_HTML = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wiki — Synthesis Control</title>
<style>
*{box-sizing:border-box}
body{font-family:system-ui,sans-serif;margin:0;color:#10233f;overflow-wrap:anywhere;
background:linear-gradient(165deg,#eef6ff,#f4fbfa 55%,#e8f6f3);min-height:100vh}
main{max-width:860px;margin:0 auto;padding:16px 14px 40px}
.topbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;
background:linear-gradient(135deg,#eef6ff,#e8f6f3);border:1px solid #d7e5f2;
border-radius:22px;padding:12px 14px;margin-bottom:14px}
.back{border-radius:999px;min-height:48px;padding:10px 18px;background:#fff;
color:#10233f;text-decoration:none;font-weight:750;display:inline-flex;align-items:center}
.title{flex:1;min-width:140px}.title b{display:block;font-size:1.15rem}
.title small{color:#5a6b80}
.profile{display:flex;align-items:center;gap:9px;background:#fff;
border:1px solid #d7e5f2;border-radius:999px;padding:6px 14px 6px 6px;min-height:48px}
.avatar{width:36px;height:36px;border-radius:50%;color:#fff;font-weight:800;
display:flex;align-items:center;justify-content:center;
background:linear-gradient(135deg,#0757c9,#00b8a9)}
.profile small{display:block;color:#5a6b80;font-size:.72rem}
.card{background:#fff;border:1px solid #d7e5f2;border-radius:22px;padding:18px;margin:12px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:10px 0}
.cat{border:1px solid #d7e5f2;border-radius:18px;padding:14px;text-align:left;
font:inherit;cursor:pointer;color:#10233f;min-height:88px;background:#eef6ff}
.cat:nth-child(4n+2){background:#e8f6f3}.cat:nth-child(4n+3){background:#fff4e0}
.cat:nth-child(4n){background:#f3eafd}
.cat b{display:block;margin-bottom:4px}.cat span{font-size:.85rem;color:#5a6b80}
.cat[aria-pressed="true"]{outline:3px solid #00a6c8}
button{min-height:48px;border-radius:999px;border:0;padding:10px 18px;font:inherit;
font-weight:700;background:linear-gradient(90deg,#064bb5,#00a6c8);color:#fff;cursor:pointer}
input,textarea{width:100%;box-sizing:border-box;padding:12px;border:1px solid #b9cfe2;
border-radius:14px;font:inherit;margin:6px 0;background:#fff;color:#10233f}
a{color:#064bb5}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;line-height:1.6}
.muted{color:#5a6b80}.item{display:block;width:100%;text-align:left;background:#f4f9fd;overflow-wrap:anywhere;
color:#10233f;border:1px solid #d7e5f2;margin:8px 0;border-radius:16px;padding:14px}
.pageid{text-align:center;opacity:.45;font-size:12px;margin:26px 0 0}
${TEXT_FORMAT_CSS}
@media(min-width:640px){.grid{grid-template-columns:repeat(3,1fr)}}
</style></head>
<body><main>
<div class="topbar">
<a class="back" href="/admin">← Projekty</a>
<div class="title"><b>Wiki — společná paměť</b>
<small id="wikiCount">Načítám články…</small></div>
<div class="profile"><span class="avatar">W</span>
<span>Wiki<small>jen tým a pozvaní</small></span></div>
</div>
<p class="muted">Jen pro tým, agenty a pozvané externí AI.
Tajemství do Wiki nikdy nepatří.</p>
<div class="card" id="inviteLinkCard" hidden>
<h2>Pozvánky pro externí AI</h2>
<p class="muted">Vydávání, platnost a odvolání pozvánek má vlastní stránku.</p>
<a class="back" href="/wiki/pozvanky">Otevřít pozvánky →</a></div>
<div class="card" id="loginCard" hidden>
<h2>Přihlášení kódem pozvánky</h2>
<input id="code" type="password" autocomplete="off" placeholder="Kód pozvánky">
<button id="loginBtn" type="button">Otevřít Wiki</button>
<p class="muted" id="loginErr"></p></div>
<div class="card"><h2>Kategorie</h2>
<div class="grid" id="shelves"></div>
<div class="grid" id="cats"></div></div>
<div class="card"><h2 id="listTitle">Články</h2>
<input id="q" type="search" placeholder="Hledat ve Wiki…">
<button id="searchBtn" type="button">Hledat</button>
<div id="list"></div></div>
<div class="card" id="articleCard" hidden></div>
<p class="pageid">globalni/wiki</p></main><script>
var code = sessionStorage.getItem("wikiCode") || "";
${TEXT_FORMAT_CLIENT_JS}
var csrf = ""; var activeCat = "";
fetch("/v1/admin/session").then(function(r){return r.json();})
.then(function(d){csrf=d.csrfToken||"";}).catch(function(){});
function headers(json){var h={};if(code)h.authorization="Bearer "+code;
if(csrf)h["x-csrf-token"]=csrf;
if(json)h["content-type"]="application/json";return h;}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,
function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
async function api(path,opts){opts=opts||{};opts.headers=headers(opts.body);
// Časový limit (1.21.1): Wiki nesmí viset na „Načítám…“,
// po 15 s chyba s možností zkusit znovu.
var ctrl=("AbortController" in window)?new AbortController():null;
var timer=ctrl?setTimeout(function(){ctrl.abort();},15000):null;
if(ctrl)opts.signal=ctrl.signal;
try{var r=await fetch(path,opts);}catch(e){if(timer)clearTimeout(timer);
return {status:0,data:null,timeout:e&&e.name==="AbortError"};}
if(timer)clearTimeout(timer);
var d=await r.json().catch(function(){return null;});
if(r.status===401){document.getElementById("loginCard").hidden=false;}
return {status:r.status,data:d};}
async function loadShelves(){var r=await api("/v1/wiki/categories");
var box=document.getElementById("shelves");box.innerHTML="";
var cats=document.getElementById("cats");cats.innerHTML="";
if(!r.data||!r.data.shelves){
document.getElementById("wikiCount").textContent=r.status===401
?"Přihlas se kódem pozvánky nebo do Controlu."
:"Wiki se nepodařilo načíst. Zkus obnovit stránku.";
return;}
document.getElementById("wikiCount").textContent =
  r.data.total + " článků · police a kategorie";
Object.keys(r.data.shelves).forEach(function(name){
  var sh=r.data.shelves[name]; if(!sh.count)return;
  var b=document.createElement("button");b.className="cat";b.type="button";
  b.innerHTML="<b>"+esc(name)+"</b><span>"+sh.count+" článků</span>";
  b.onclick=function(){activeCat=name;loadList();};
  box.appendChild(b);
  Object.keys(sh.categories).forEach(function(cat){
    var c=document.createElement("button");c.className="cat";c.type="button";
    c.innerHTML="<b>"+esc(cat)+"</b><span>"+esc(name)+" · "+
      sh.categories[cat]+" článků</span>";
    c.onclick=function(){activeCat=cat;loadList();};
    cats.appendChild(c);});});}
async function loadList(){var q=document.getElementById("q").value;
var r=await api("/v1/wiki/articles?limit=100"+
(q?"&query="+encodeURIComponent(q):"")+
(activeCat?"&category="+encodeURIComponent(activeCat):""));
var box=document.getElementById("list");box.innerHTML="";
document.getElementById("listTitle").textContent =
  activeCat ? "Články — "+activeCat : "Články";
if(!r.data||!r.data.articles){box.innerHTML="";
var err=document.createElement("p");err.className="muted";
err.textContent=r.status===401?"Pro zobrazení článků se přihlas kódem pozvánky nebo do Controlu."
:(r.timeout?"Načítání Wiki trvá příliš dlouho.":"Wiki není dostupná.");
var retry=document.createElement("button");retry.type="button";
retry.textContent="Zkusit znovu";
retry.onclick=function(){loadShelves();loadList();};
box.appendChild(err);box.appendChild(retry);return;}
if(!r.data.articles.length){box.textContent="Žádný článek neodpovídá.";}
r.data.articles.forEach(function(a){var b=document.createElement("button");
b.className="item";b.type="button";
b.innerHTML="<b>"+esc(a.title)+"</b><br><span class=muted>"+
esc(a.project||a.category||"")+" · verze "+a.version+"</span>"+
(a.excerpt?"<br><span class=muted>"+esc(a.excerpt.replace(/\s+/g," ").slice(0,180))+"</span>":"");
b.onclick=function(){openArticle(a.slug);};box.appendChild(b);});
loadInvites();}
async function openArticle(slug){var r=await api(
"/v1/wiki/articles/"+encodeURIComponent(slug));
var c=document.getElementById("articleCard");c.hidden=false;
if(!r.data||!r.data.article){c.textContent="Článek nenalezen.";return;}
var a=r.data.article;
c.innerHTML=articleHtml(a)+"<h3>Komentáře</h3>"+
(a.comments||[]).map(function(x){return "<div><b>"+
esc(x.author)+"</b>"+formatTextHtml(x.body)+"</div>";}).join("")+
'<textarea id="commentBody" placeholder="Komentář"></textarea>'+
'<button id="commentBtn" type="button">Přidat komentář</button>';
document.getElementById("commentBtn").onclick=async function(){
await api("/v1/wiki/articles/"+encodeURIComponent(slug)+"/comments",
{method:"POST",body:JSON.stringify({body:
document.getElementById("commentBody").value})});
openArticle(slug);};
c.scrollIntoView();}
function czDate(iso){var d=new Date(iso);return isNaN(d)?esc(iso):
d.toLocaleString("cs-CZ",{day:"numeric",month:"long",year:"numeric",
hour:"2-digit",minute:"2-digit"});}
function czStatus(s){return s==="active"?"aktivní":
s==="revoked"?"odvolaná":s==="expired"?"vypršela":esc(s);}
async function loadInvites(){var r=await api("/v1/wiki/invites");
document.getElementById("inviteLinkCard").hidden=r.status!==200;}
document.getElementById("searchBtn").onclick=loadList;
document.getElementById("loginBtn").onclick=function(){
code=document.getElementById("code").value.trim();
sessionStorage.setItem("wikiCode",code);loadShelves();loadList();};
if(location.hash.indexOf("#kod=")===0){code=
decodeURIComponent(location.hash.slice(5));
sessionStorage.setItem("wikiCode",code);
history.replaceState(null,"","/wiki");}
loadShelves();loadList();
</script></body></html>`;

// Samostatná stránka pozvánek (Jiří 24. 12. 2026 23:43):
// pozvánky úplně na své vlastní stránce, na stránce Wiki
// jen karta s odkazem. Jedna stránka jedna funkce, vlastní
// ID dole, návrat jedním ťukem. U vygenerovaného odkazu
// tlačítko Kopírovat s ikonou; kopírovaný text nese roli,
// platnost, odkaz, co AI smí a nesmí a krátký návod.
export const WIKI_INVITES_HTML = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pozvánky pro externí AI — Wiki</title>
<style>
body{font-family:system-ui,sans-serif;margin:0;color:#10233f;
background:linear-gradient(165deg,#eef6ff,#f4fbfa 55%,#e8f6f3);min-height:100vh}
main{max-width:860px;margin:0 auto;padding:16px 14px 40px}
.topbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;
background:linear-gradient(135deg,#eef6ff,#e8f6f3);border:1px solid #d7e5f2;
border-radius:22px;padding:12px 14px;margin-bottom:14px}
.back{border-radius:999px;min-height:48px;padding:10px 18px;background:#fff;
color:#10233f;text-decoration:none;font-weight:750;display:inline-flex;align-items:center}
.title{flex:1;min-width:140px}.title b{display:block;font-size:1.15rem}
.title small{color:#5a6b80}
.card{background:#fff;border:1px solid #d7e5f2;border-radius:22px;padding:18px;margin:12px 0}
button{min-height:48px;border-radius:999px;border:0;padding:10px 18px;font:inherit;
font-weight:700;background:linear-gradient(90deg,#064bb5,#00a6c8);color:#fff;cursor:pointer;
display:inline-flex;align-items:center;gap:8px}
button svg{width:20px;height:20px;flex:none}
button.secondary{background:#fff;color:#064bb5;border:2px solid #064bb5}
button.danger{background:#b3261e}
input,select,textarea{width:100%;box-sizing:border-box;padding:12px;border:1px solid #b9cfe2;
border-radius:14px;font:inherit;margin:6px 0;background:#fff;color:#10233f}
a{color:#064bb5}.muted{color:#5a6b80}
.generated{background:#eef6ff;border:1px solid #b9cfe2;border-radius:18px;padding:16px;margin:14px 0}
.generated .link{overflow-wrap:anywhere;font-weight:700;margin:8px 0}
.generated textarea{min-height:220px;line-height:1.55}
.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}
.pageid{text-align:center;opacity:.45;font-size:12px;margin:26px 0 0}
</style></head>
<body><main>
<div class="topbar">
<a class="back" href="/wiki">← Wiki</a>
<div class="title"><b>Pozvánky pro externí AI</b>
<small>vydání, platnost a odvolání</small></div>
</div>
<div class="card" id="inviteCard">
<h2>Vydat pozvánku</h2>
<p class="muted">Jen neomezený admin člověk. Kód se ukáže jednou, ulož ho do trezoru.</p>
<input id="inviteLabel" placeholder="Popisek, např. Jiřího GPT">
<label>Role pozvánky
<select id="inviteRole">
<option value="externi-ai-zapis">Externí AI — čtení a zápis</option>
<option value="externi-ai-cteni">Externí AI — jen čtení</option>
<option value="externi-ai-export">Externí AI — export Context Pack (Jiřího GPT)</option>
<option value="dobrovolnik">Dobrovolník</option>
<option value="clen-tymu">Člen týmu</option>
<option value="tester">Tester</option>
</select></label>
<label>Platnost pozvánky
<select id="inviteExpiry">
<option value="5">5 minut</option><option value="15">15 minut</option>
<option value="30">30 minut</option><option value="60">1 hodina</option>
<option value="180">3 hodiny</option><option value="720">12 hodin</option>
<option value="1440">1 den</option><option value="10080">7 dní</option>
<option value="43200">30 dní</option>
<option value="129600" selected>90 dní</option>
<option value="525600">365 dní</option>
<option value="never">nikdy (bez expirace)</option>
</select></label>
<button id="inviteBtn" type="button">Vydat pozvánku: 90 dní</button>
<div class="generated" id="generated" hidden>
<b>Vygenerovaný odkaz pozvánky</b>
<p class="muted" id="generatedMeta"></p>
<p class="link" id="generatedLink"></p>
<label>Text pro AI ke kopírování
<textarea id="copyText" readonly></textarea></label>
<div class="actions">
<button id="copyBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Kopírovat text pro AI</button>
<button id="copyLinkBtn" type="button" class="secondary"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Kopírovat jen odkaz</button>
</div>
<p class="muted" id="copyState" role="status"></p>
</div>
<p class="muted" id="inviteErr"></p>
</div>
<div class="card"><h2>Vydané pozvánky</h2>
<div id="inviteList"><p class="muted">Načítám pozvánky…</p></div></div>
<p class="pageid">globalni/wiki-pozvanky</p></main><script>
var csrf = "";
fetch("/v1/admin/session").then(function(r){return r.json();})
.then(function(d){csrf=d.csrfToken||"";loadInvites();})
.catch(function(){loadInvites();});
function headers(json){var h={};
if(csrf)h["x-csrf-token"]=csrf;
if(json)h["content-type"]="application/json";return h;}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,
function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
async function api(path,opts){opts=opts||{};opts.headers=headers(opts.body);
// Časový limit (1.21.1): Wiki nesmí viset na „Načítám…“,
// po 15 s chyba s možností zkusit znovu.
var ctrl=("AbortController" in window)?new AbortController():null;
var timer=ctrl?setTimeout(function(){ctrl.abort();},15000):null;
if(ctrl)opts.signal=ctrl.signal;
try{var r=await fetch(path,opts);}catch(e){if(timer)clearTimeout(timer);
return {status:0,data:null,timeout:e&&e.name==="AbortError"};}
if(timer)clearTimeout(timer);
var d=await r.json().catch(function(){return null;});
return {status:r.status,data:d};}
function czDate(iso){var d=new Date(iso);return isNaN(d)?esc(iso):
d.toLocaleString("cs-CZ",{day:"numeric",month:"long",year:"numeric",
hour:"2-digit",minute:"2-digit"});}
function czStatus(s){return s==="active"?"aktivní":
s==="revoked"?"odvolaná":s==="expired"?"vypršela":esc(s);}
async function loadInvites(){var r=await api("/v1/wiki/invites");
var box=document.getElementById("inviteList");box.innerHTML="";
if(r.status!==200){box.innerHTML="<p class=muted>Pozvánky smí spravovat jen neomezený admin člověk přihlášený v Controlu.</p>";return;}
if(!(r.data.invites||[]).length){box.innerHTML="<p class=muted>Žádná pozvánka zatím není vydaná.</p>";}
(r.data.invites||[]).forEach(function(i){
var p=document.createElement("p");
p.innerHTML="<b>"+esc(i.label||"Externí AI")+"</b> · "+
esc(i.roleLabel||i.role||"")+" · "+
esc(czStatus(i.status))+" · "+esc(i.expiresLabel||("platnost do "+czDate(i.expiresAt)))+
(i.lastUsedAt?" · naposledy použita "+esc(czDate(i.lastUsedAt)):"");
if(i.status==="active"){
var b=document.createElement("button");b.type="button";b.className="danger";
b.textContent="Odvolat pozvánku";
b.setAttribute("aria-label","Odvolat pozvánku "+(i.label||""));
b.style.marginLeft="10px";
b.onclick=async function(){
if(!confirm("Opravdu odvolat pozvánku „"+(i.label||"Externí AI")+
"“? Odkaz okamžitě přestane platit."))return;
b.disabled=true;b.textContent="Odvolávám…";
var d=await api("/v1/wiki/invites/"+encodeURIComponent(i.id),
{method:"DELETE"});
if(d.status===200){loadInvites();}
else{b.disabled=false;b.textContent="Odvolat pozvánku";
alert("Pozvánku se nepodařilo odvolat.");}};
p.appendChild(b);}
box.appendChild(p);});}
async function copyToClipboard(text,okMsg){
var state=document.getElementById("copyState");
try{await navigator.clipboard.writeText(text);
state.textContent=okMsg;}
catch(e){var ta=document.getElementById("copyText");
ta.focus();ta.select();
state.textContent=document.execCommand("copy")?okMsg:
"Kopírování se nepodařilo, text označ a zkopíruj ručně.";}}
var expirySel=document.getElementById("inviteExpiry");
function syncInviteBtn(){var o=expirySel.options[expirySel.selectedIndex];
document.getElementById("inviteBtn").textContent=
"Vydat pozvánku: "+o.textContent;}
expirySel.onchange=syncInviteBtn;syncInviteBtn();
document.getElementById("inviteBtn").onclick=async function(){
var v=expirySel.value;
var r=await api("/v1/wiki/invites",{method:"POST",
body:JSON.stringify({label:
document.getElementById("inviteLabel").value,
expiresInMinutes:v==="never"?"never":Number(v),
role:document.getElementById("inviteRole").value})});
var err=document.getElementById("inviteErr");
if(!r.data||!r.data.invite){err.textContent="Pozvánku se nepodařilo vydat.";
document.getElementById("generated").hidden=true;return;}
err.textContent="";
var inv=r.data.invite;
var url=inv.url||(location.origin+"/wiki?kod="+inv.code);
document.getElementById("generatedMeta").textContent=
(inv.label||"Externí AI")+" · "+(inv.roleLabel||inv.role||"")+
" · "+(inv.expiresLabel||"");
document.getElementById("generatedLink").textContent=url;
document.getElementById("copyText").value=inv.copyText||url;
document.getElementById("copyState").textContent=
"Odkaz se ukáže jen jednou. Zkopíruj text pro AI a pošli ho jen soukromě.";
document.getElementById("generated").hidden=false;
document.getElementById("copyBtn").onclick=function(){
copyToClipboard(document.getElementById("copyText").value,
"Text pro AI je zkopírovaný.");};
document.getElementById("copyLinkBtn").onclick=function(){
copyToClipboard(url,"Odkaz je zkopírovaný.");};
loadInvites();};
</script></body></html>`;
