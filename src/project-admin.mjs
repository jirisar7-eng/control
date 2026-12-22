// Oddělení projektů + menu editor a přesměrování (15. 12. 2026).
//
// Projekt = produkt Controlu (product_id). Per-projekt oprávnění
// admin účtů: účet má scope "all" (dosavadní chování, superadmin
// vč. nouzového admin tokenu) nebo "restricted" a pak vidí a mění
// jen projekty z admin_project_access. Oprávnění se čte z DB při
// každém požadavku, takže odebrání platí okamžitě i pro běžící
// session. Obsah a dobrovolníci patří jen projektu Bezpečně se
// Samem (backend Sama); pro jiný projekt se poctivě odmítnou,
// nikdy se tiše nepodstrčí data Sama.
//
// Menu editor a přesměrování jsou per projekt data v Controlu:
// menu (klíč + jazyk) s položkami (strom max. hloubky 4, pořadí,
// cíl odkazu) a přesměrování zdrojová cesta -> cíl (301/302/307/
// 308). Žádná dětská ani osobní data; jen konfigurace webu.

export const SAM_PRODUCT_ID = "BEZPECNE_SE_SAMEM";
export const MAX_MENU_DEPTH = 4;
export const MAX_MENU_ITEMS = 500;
export const REDIRECT_STATUS_CODES = [301, 302, 307, 308];

const MENU_KEY_RE = /^[a-z][a-z0-9_-]{0,63}$/;
const LANG_RE = /^[a-z]{2}$/;
const PRODUCT_ID_RE = /^[A-Z][A-Z0-9_-]{1,63}$/;

export function isValidProductId(value) {
  return typeof value === "string" && PRODUCT_ID_RE.test(value);
}

// Tabulky oprávnění (bez FK na products: CLI create-admin běží i
// na DB, kde server ještě nevytvořil produkty; formát product_id
// se ověřuje, existenci projektu ověřuje admin API).
export function ensureAdminProjectAccessTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      last_login_at TEXT
    );
    CREATE TABLE IF NOT EXISTS admin_project_access (
      user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      granted_by TEXT,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, product_id)
    );
    CREATE INDEX IF NOT EXISTS idx_admin_project_access_user
      ON admin_project_access(user_id);
  `);
  const cols = db.prepare("PRAGMA table_info(admin_users)").all().map((r) => r.name);
  if (!cols.includes("person_name")) {
    db.exec("ALTER TABLE admin_users ADD COLUMN person_name TEXT");
  }
  if (!cols.includes("project_scope")) {
    // Existující účty si drží dosavadní přístup ke všem projektům;
    // omezení je výslovná akce správce (API/CLI), ne tichá migrace.
    db.exec(
      "ALTER TABLE admin_users ADD COLUMN project_scope TEXT NOT NULL DEFAULT 'all'",
    );
  }
}

// Tabulky menu editoru a přesměrování (volá server po vytvoření
// products; FK na produkt, smazání produktu by smazalo i menu).
export function ensureMenuRedirectTables(db) {
  ensureAdminProjectAccessTables(db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS menus (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
      key TEXT NOT NULL,
      lang TEXT NOT NULL DEFAULT 'cs',
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (product_id, key, lang)
    );
    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      menu_id INTEGER NOT NULL REFERENCES menus(id) ON DELETE CASCADE,
      parent_id INTEGER REFERENCES menu_items(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      url TEXT NOT NULL,
      target TEXT NOT NULL DEFAULT '_self' CHECK (target IN ('_self','_blank')),
      sort_order INTEGER NOT NULL DEFAULT 0,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_menu_items_menu
      ON menu_items(menu_id, parent_id, sort_order, id);
    CREATE TABLE IF NOT EXISTS redirects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
      source_path TEXT NOT NULL,
      target_url TEXT NOT NULL,
      status_code INTEGER NOT NULL DEFAULT 301
        CHECK (status_code IN (301, 302, 307, 308)),
      enabled INTEGER NOT NULL DEFAULT 1,
      lang TEXT NOT NULL DEFAULT 'all',
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (product_id, source_path, lang)
    );
    CREATE INDEX IF NOT EXISTS idx_redirects_product
      ON redirects(product_id, enabled);
  `);
  const redirectCols = db.prepare("PRAGMA table_info(redirects)").all()
    .map((r) => r.name);
  if (!redirectCols.includes("lang")) {
    db.exec("ALTER TABLE redirects ADD COLUMN lang TEXT NOT NULL DEFAULT 'all'");
  }
}

// ------------------------------------------------- oprávnění účtů

// Vrací { scope: "all"|"restricted", projectIds: string[]|null }.
// null = všechny projekty (scope all).
export function getAdminProjectAccess(db, userId) {
  ensureAdminProjectAccessTables(db);
  const user = db
    .prepare("SELECT project_scope FROM admin_users WHERE id = ?")
    .get(userId);
  if (!user || user.project_scope !== "restricted") {
    return { scope: "all", projectIds: null };
  }
  const rows = db
    .prepare(
      "SELECT product_id FROM admin_project_access WHERE user_id = ? ORDER BY product_id",
    )
    .all(userId);
  return { scope: "restricted", projectIds: rows.map((r) => r.product_id) };
}

export function canAccessProject(access, productId) {
  if (!access || access.scope === "all") return true;
  return Array.isArray(access.projectIds) && access.projectIds.includes(productId);
}

// Nastaví scope + granty účtu. Volající ověřuje existenci
// projektů a oprávnění aktéra; tady jen formát a atomický zápis.
export function setAdminProjectAccess(db, userId, scope, productIds, grantedBy) {
  ensureAdminProjectAccessTables(db);
  if (scope !== "all" && scope !== "restricted") throw new Error("invalid_project_scope");
  const ids = [...new Set(productIds ?? [])];
  for (const id of ids) {
    if (!isValidProductId(id)) throw new Error("invalid_product_id");
  }
  const ts = new Date().toISOString();
  db.exec("BEGIN");
  try {
    db.prepare("UPDATE admin_users SET project_scope = ?, updated_at = ? WHERE id = ?")
      .run(scope, ts, userId);
    db.prepare("DELETE FROM admin_project_access WHERE user_id = ?").run(userId);
    if (scope === "restricted") {
      const ins = db.prepare(
        `INSERT INTO admin_project_access (user_id, product_id, granted_by, created_at)
         VALUES (?, ?, ?, ?)`,
      );
      for (const id of ids) ins.run(userId, id, grantedBy ?? null, ts);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return getAdminProjectAccess(db, userId);
}

// ------------------------------------------------------ validace

function hasControlOrSpace(value) {
  return /[\u0000-\u0020\u007f\\]/.test(value);
}

// Interní cesta webu: začíná jedním /, žádný traversal, zpětné
// lomítko, mezery ani řídicí znaky. Query/fragment povolené.
export function isSafeInternalPath(value) {
  if (typeof value !== "string" || value.length < 1 || value.length > 1000) return false;
  if (!value.startsWith("/") || value.startsWith("//")) return false;
  if (hasControlOrSpace(value)) return false;
  const pathPart = value.split(/[?#]/)[0];
  return !pathPart.split("/").some((part) => part === ".." || part === ".");
}

// Odkaz v menu / cíl přesměrování: interní cesta, https URL,
// mailto: nebo tel:. javascript:/data:/http: nikdy.
export function isSafeLinkUrl(value) {
  if (typeof value !== "string" || !value || value.length > 1000) return false;
  if (hasControlOrSpace(value)) return false;
  if (value.startsWith("/")) return isSafeInternalPath(value);
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(value)) return true;
  if (/^tel:\+?[0-9]{3,15}$/.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) &&
      !url.username && !url.password;
  } catch {
    return false;
  }
}

function cleanText(value, max) {
  return typeof value === "string" && value.trim() && value.trim().length <= max
    ? value.trim()
    : null;
}

// Každý validátor vrací { error } nebo { value: {...} }.
export function validateMenuInput(body, { partial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const value = {};
  if (!partial || body.key !== undefined) {
    if (typeof body.key !== "string" || !MENU_KEY_RE.test(body.key)) {
      return { error: "invalid_menu_key" };
    }
    value.key = body.key;
  }
  if (!partial || body.name !== undefined) {
    const name = cleanText(body.name, 120);
    if (!name) return { error: "invalid_menu_name" };
    value.name = name;
  }
  if (body.lang !== undefined) {
    if (typeof body.lang !== "string" || !LANG_RE.test(body.lang)) {
      return { error: "invalid_menu_lang" };
    }
    value.lang = body.lang;
  } else if (!partial) {
    value.lang = "cs";
  }
  if (partial && Object.keys(value).length === 0) return { error: "invalid_body" };
  return { value };
}

export function validateMenuItemInput(body, { partial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const value = {};
  if (!partial || body.label !== undefined) {
    const label = cleanText(body.label, 120);
    if (!label) return { error: "invalid_menu_item_label" };
    value.label = label;
  }
  if (!partial || body.url !== undefined) {
    if (!isSafeLinkUrl(body.url)) return { error: "invalid_menu_item_url" };
    value.url = body.url;
  }
  if (body.parentId !== undefined) {
    if (body.parentId !== null &&
        (!Number.isInteger(body.parentId) || body.parentId < 1)) {
      return { error: "invalid_menu_item_parent" };
    }
    value.parentId = body.parentId;
  } else if (!partial) {
    value.parentId = null;
  }
  if (body.sortOrder !== undefined) {
    if (!Number.isInteger(body.sortOrder) || body.sortOrder < 0 || body.sortOrder > 100000) {
      return { error: "invalid_menu_item_order" };
    }
    value.sortOrder = body.sortOrder;
  }
  if (body.target !== undefined) {
    if (!["_self", "_blank"].includes(body.target)) {
      return { error: "invalid_menu_item_target" };
    }
    value.target = body.target;
  } else if (!partial) {
    value.target = "_self";
  }
  if (body.enabled !== undefined) {
    if (typeof body.enabled !== "boolean") return { error: "invalid_menu_item_enabled" };
    value.enabled = body.enabled;
  } else if (!partial) {
    value.enabled = true;
  }
  if (partial && Object.keys(value).length === 0) return { error: "invalid_body" };
  return { value };
}

export function validateRedirectInput(body, { partial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const value = {};
  if (!partial || body.sourcePath !== undefined) {
    // Zdroj je čistá cesta bez query/fragmentu (přesměrování podle
    // query by bylo překvapivé a těžko auditovatelné).
    if (!isSafeInternalPath(body.sourcePath) ||
        /[?#]/.test(body.sourcePath) || body.sourcePath.length > 500) {
      return { error: "invalid_redirect_source" };
    }
    value.sourcePath = body.sourcePath;
  }
  if (!partial || body.targetUrl !== undefined) {
    if (!isSafeLinkUrl(body.targetUrl) ||
        /^(mailto:|tel:)/i.test(String(body.targetUrl))) {
      return { error: "invalid_redirect_target" };
    }
    value.targetUrl = body.targetUrl;
  }
  if (body.statusCode !== undefined) {
    if (!REDIRECT_STATUS_CODES.includes(body.statusCode)) {
      return { error: "invalid_redirect_status_code" };
    }
    value.statusCode = body.statusCode;
  } else if (!partial) {
    value.statusCode = 301;
  }
  if (body.enabled !== undefined) {
    if (typeof body.enabled !== "boolean") return { error: "invalid_redirect_enabled" };
    value.enabled = body.enabled;
  } else if (!partial) {
    value.enabled = true;
  }
  if (body.lang !== undefined) {
    if (body.lang !== "all" &&
        (typeof body.lang !== "string" || !LANG_RE.test(body.lang))) {
      return { error: "invalid_redirect_lang" };
    }
    value.lang = body.lang;
  } else if (!partial) {
    value.lang = "all";
  }
  if (body.note !== undefined) {
    if (typeof body.note !== "string" || body.note.length > 300) {
      return { error: "invalid_redirect_note" };
    }
    value.note = body.note.trim();
  } else if (!partial) {
    value.note = "";
  }
  if (partial && Object.keys(value).length === 0) return { error: "invalid_body" };
  return { value };
}

// ---------------------------------------------------------- pohledy

export function menuItemView(row) {
  return {
    id: Number(row.id),
    menuId: Number(row.menu_id),
    parentId: row.parent_id == null ? null : Number(row.parent_id),
    label: row.label,
    url: row.url,
    target: row.target,
    sortOrder: Number(row.sort_order),
    enabled: Boolean(row.enabled),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listMenuItems(db, menuId) {
  return db
    .prepare(
      `SELECT * FROM menu_items WHERE menu_id = ?
       ORDER BY parent_id IS NOT NULL, parent_id, sort_order, id`,
    )
    .all(menuId)
    .map(menuItemView);
}

export function menuView(db, row, { withItems = true } = {}) {
  const view = {
    id: Number(row.id),
    productId: row.product_id,
    key: row.key,
    lang: row.lang,
    name: row.name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (withItems) view.items = listMenuItems(db, row.id);
  return view;
}

// Veřejný strom menu: jen zapnuté položky; zapnuté dítě vypnutého
// rodiče se nezobrazí (rodič v stromu chybí).
export function menuTree(items) {
  const byParent = new Map();
  for (const item of items) {
    if (!item.enabled) continue;
    const key = item.parentId ?? 0;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(item);
  }
  const build = (parentId, depth) => {
    if (depth > MAX_MENU_DEPTH) return [];
    return (byParent.get(parentId) ?? [])
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
      .map((item) => ({
        id: item.id,
        label: item.label,
        url: item.url,
        target: item.target,
        children: build(item.id, depth + 1),
      }));
  };
  return build(0, 1);
}

export function redirectView(row) {
  return {
    id: Number(row.id),
    productId: row.product_id,
    sourcePath: row.source_path,
    targetUrl: row.target_url,
    statusCode: Number(row.status_code),
    enabled: Boolean(row.enabled),
    lang: row.lang ?? "all",
    note: row.note ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Hloubka položky (kořen = 1) a výška jejího podstromu; používá
// se proti cyklům a překročení MAX_MENU_DEPTH při přesunu.
export function menuItemDepth(db, itemId) {
  let depth = 0;
  let current = itemId;
  const seen = new Set();
  while (current != null) {
    if (seen.has(current)) return Infinity;
    seen.add(current);
    const row = db.prepare("SELECT parent_id FROM menu_items WHERE id = ?").get(current);
    if (!row) return Infinity;
    depth += 1;
    current = row.parent_id;
  }
  return depth;
}

export function menuSubtreeHeight(db, itemId) {
  const children = db
    .prepare("SELECT id FROM menu_items WHERE parent_id = ?")
    .all(itemId);
  if (!children.length) return 1;
  return 1 + Math.max(...children.map((c) => menuSubtreeHeight(db, c.id)));
}

// Vrací chybový kód, když by přesměrování vytvořilo smyčku
// (vč. přímé source == target a řetězu přes zapnutá pravidla).
export function redirectLoopError(
  db, productId, sourcePath, targetUrl, excludeId = null, lang = "all",
) {
  if (!targetUrl.startsWith("/")) return null;
  const targetPath = targetUrl.split(/[?#]/)[0];
  if (targetPath === sourcePath) return "redirect_loop";
  const rows = db
    .prepare(
      `SELECT id, source_path, target_url, lang FROM redirects
       WHERE product_id = ? AND enabled = 1`,
    )
    .all(productId)
    .filter((r) => Number(r.id) !== Number(excludeId))
    // Smyčka vzniká jen v rámci jazyka: pravidlo "all" platí
    // všude, jazykové jen ve svém jazyce.
    .filter((r) => lang === "all" || (r.lang ?? "all") === "all" || r.lang === lang);
  const bySource = new Map(rows.map((r) => [r.source_path, r.target_url]));
  bySource.set(sourcePath, targetUrl);
  let current = sourcePath;
  const seen = new Set();
  while (bySource.has(current)) {
    if (seen.has(current)) return "redirect_loop";
    seen.add(current);
    const next = bySource.get(current);
    if (!next.startsWith("/")) return null;
    current = next.split(/[?#]/)[0];
  }
  return null;
}
