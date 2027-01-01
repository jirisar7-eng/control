// Statistiky napříč projekty i za každý projekt zvlášť
// (Jiří 24. 12. 2026 22:55): jen metadata a anonymní
// souhrny, žádná dětská ani osobní data. Období
// dnes/týden/měsíc/vlastní.
import { canonicalTaskCounts }
  from "./task-registry.mjs";
function tableExists(db, name) {
  return Boolean(db.prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
  ).get(name));
}
function count(db, sql, params = []) {
  try {
    const row = db.prepare(sql).get(...params);
    return Number(row?.n || 0);
  } catch { return 0; }
}
export function statsPeriod(query, now = Date.now()) {
  const period = ["dnes", "tyden", "mesic", "vlastni"]
    .includes(query?.period) ? query.period : "mesic";
  let from; let to = new Date(now).toISOString();
  if (period === "dnes") {
    const d = new Date(now); d.setHours(0, 0, 0, 0);
    from = d.toISOString();
  } else if (period === "tyden") {
    from = new Date(now - 7 * 86400000).toISOString();
  } else if (period === "vlastni" &&
      Number.isFinite(Date.parse(query?.from || ""))) {
    from = new Date(Date.parse(query.from)).toISOString();
    if (Number.isFinite(Date.parse(query?.to || ""))) {
      to = new Date(Date.parse(query.to)).toISOString();
    }
  } else {
    from = new Date(now - 30 * 86400000).toISOString();
  }
  return { period, from, to };
}
export function statsOverview(db, query = {}) {
  const { period, from, to } = statsPeriod(query);
  const projectId = typeof query.project === "string" &&
    /^[A-Z0-9_]{2,60}$/.test(query.project) ? query.project : null;
  const pWhere = projectId ? " AND product_id = ?" : "";
  const pParams = projectId ? [projectId] : [];
  const has = (t) => tableExists(db, t);
  const projects = has("products") ? db.prepare(
    "SELECT product_id, name, status FROM products ORDER BY name",
  ).all().map((p) => ({
    productId: p.product_id, name: p.name, status: p.status,
    installations: has("installations") ? count(db,
      "SELECT COUNT(*) n FROM installations WHERE product_id=?",
      [p.product_id]) : 0,
    activeDevices30d: has("installations") ? count(db,
      `SELECT COUNT(*) n FROM installations
       WHERE product_id=? AND status='active' AND last_seen_at>=?`,
      [p.product_id,
        new Date(Date.now() - 30 * 86400000).toISOString()]) : 0,
    apiKeysActive: has("project_api_keys") ? count(db,
      `SELECT COUNT(*) n FROM project_api_keys
       WHERE product_id=? AND revoked_at IS NULL`, [p.product_id]) : 0,
    apiKeyUses: has("project_api_keys") ? count(db,
      `SELECT COALESCE(SUM(usage_count),0) n
       FROM project_api_keys WHERE product_id=?`, [p.product_id]) : 0,
    supportOpen: has("support_tickets_local") ? count(db,
      `SELECT COUNT(*) n FROM support_tickets_local
       WHERE product_id=? AND status NOT IN ('closed','done')`,
      [p.product_id]) : 0,
  })) : [];
  // Otevřené úkoly = otevřená vlákna schránky, ne zprávy
  // (CTRL-UI-0601: 18 304 byl počet zpráv, ne úkolů).
  // Rozsah: s projectId jen vlákna toho projektu, jinak
  // celý Control; rozsah je v odpovědi pojmenovaný.
  const mailboxCols = has("agent_messages")
    ? db.prepare("PRAGMA table_info(agent_messages)").all()
      .map((r) => r.name) : [];
  const threadExpr = mailboxCols.includes("thread_id")
    ? "COALESCE(thread_id, id)" : "id";
  const mailbox = has("agent_messages") ? {
    total: count(db,
      "SELECT COUNT(*) n FROM agent_messages WHERE created_at BETWEEN ? AND ?",
      [from, to]),
    open: count(db,
      `SELECT COUNT(DISTINCT ${threadExpr}) n FROM agent_messages
       WHERE status NOT IN ('closed','expired')${pWhere}`,
      pParams),
    openMessages: count(db,
      `SELECT COUNT(*) n FROM agent_messages
       WHERE status NOT IN ('closed','expired')${pWhere}`,
      pParams),
    closed: count(db,
      `SELECT COUNT(*) n FROM agent_messages
       WHERE status='closed' AND created_at BETWEEN ? AND ?`,
      [from, to]),
    scope: projectId ? "project" : "global",
    openDefinition: "otevřená vlákna schránky (jeden úkol = " +
      "jedno vlákno), ne jednotlivé zprávy",
  } : { total: 0, open: 0, openMessages: 0, closed: 0,
    scope: projectId ? "project" : "global",
    openDefinition: "otevřená vlákna schránky" };
  const support = has("support_tickets_local") ? {
    total: count(db,
      `SELECT COUNT(*) n FROM support_tickets_local
       WHERE created_at BETWEEN ? AND ?${pWhere}`,
      [from, to, ...pParams]),
    open: count(db,
      `SELECT COUNT(*) n FROM support_tickets_local
       WHERE status NOT IN ('closed','done')${pWhere}`, pParams),
    replies: has("support_replies_local") ? count(db,
      `SELECT COUNT(*) n FROM support_replies_local
       WHERE created_at BETWEEN ? AND ?`, [from, to]) : 0,
  } : { total: 0, open: 0, replies: 0 };
  return {
    period, from, to, projectId,
    projects: projectId
      ? projects.filter((p) => p.productId === projectId)
      : projects,
    totals: {
      // S rozsahem projektu je součet projektů za rozsah,
      // ne globální počet vydávaný za projektový.
      projects: projectId
        ? projects.filter((p) => p.productId === projectId).length
        : projects.length,
      projectsGlobal: projects.length,
      scope: projectId ? "project" : "global",
      activeProjects: projects.filter((p) => p.status === "active").length,
      installations: has("installations") ? count(db,
        `SELECT COUNT(*) n FROM installations WHERE 1=1${pWhere}`,
        pParams) : 0,
      activeDevices30d: projects.reduce(
        (s, p) => s + p.activeDevices30d, 0),
      licences: has("synthesis_licences") ? count(db,
        "SELECT COUNT(*) n FROM synthesis_licences WHERE status='active'") : 0,
      apiKeysActive: has("project_api_keys") ? count(db,
        `SELECT COUNT(*) n FROM project_api_keys
         WHERE revoked_at IS NULL${pWhere}`, pParams) : 0,
      apiKeyUses: has("project_api_keys") ? count(db,
        `SELECT COALESCE(SUM(usage_count),0) n
         FROM project_api_keys WHERE 1=1${pWhere}`, pParams) : 0,
      apiKeysUnused: has("project_api_keys") ? count(db,
        `SELECT COUNT(*) n FROM project_api_keys
         WHERE revoked_at IS NULL AND (last_used_at IS NULL
           OR last_used_at < ?)${pWhere}`,
        [new Date(Date.now() - 90 * 86400000).toISOString(),
          ...pParams]) : 0,
    },
    mailbox,
    // Kanonický počet úkolů z jednoho zdroje
    // (unified_tasks) stejně jako tasks/checklist;
    // synchronizaci registru před voláním dělá
    // server, tady se jen počítá. Období overview
    // se na úkoly nevztahuje — je to stav registru.
    tasks: (() => { try {
      return canonicalTaskCounts(db);
    } catch { return null; } })(),
    canonicalTaskCounts: (() => { try {
      return canonicalTaskCounts(db);
    } catch { return null; } })(),
    wiki: {
      articles: has("wiki_articles") ? count(db,
        "SELECT COUNT(*) n FROM wiki_articles") : 0,
      categories: has("wiki_articles") ? count(db,
        `SELECT COUNT(DISTINCT category) n FROM wiki_articles
         WHERE category <> ''`) : 0,
      comments: has("wiki_comments") ? count(db,
        `SELECT COUNT(*) n FROM wiki_comments
         WHERE created_at BETWEEN ? AND ?`, [from, to]) : 0,
      invitesActive: has("wiki_invites") ? count(db,
        `SELECT COUNT(*) n FROM wiki_invites
         WHERE revoked_at IS NULL AND expires_at > ?`,
        [new Date().toISOString()]) : 0,
      invitesUsed: has("wiki_invites") ? count(db,
        `SELECT COUNT(*) n FROM wiki_invites
         WHERE last_used_at BETWEEN ? AND ?`, [from, to]) : 0,
    },
    support,
    health: {
      auditEvents: has("audit") ? count(db,
        "SELECT COUNT(*) n FROM audit WHERE created_at BETWEEN ? AND ?",
        [from, to]) : 0,
      gatesWaiting: has("gate_requests") ? count(db,
        `SELECT COUNT(*) n FROM gate_requests
         WHERE status IN ('pending','waiting','ceka')`) : 0,
    },
    note: (projectId
      ? "Rozsah: jen projekt " + projectId +
        " (úkoly, podpora, instalace a klíče); Wiki a " +
        "licence jsou globální a tak označené. "
      : "Rozsah: celý Control (globální prostředí). ") +
      "Jen metadata a anonymní souhrny. Žádná dětská ani osobní data.",
  };
}
