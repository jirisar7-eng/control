// Session dashboard pro APK SYNTHESIS | Dashboard
// (Jiří 26. 12. 2026): GET /v1/session/me a
// GET /v1/session/dashboard pro přihlášenou lidskou
// session (cookie), ne agentní token. Hlavní obrazovka
// APK = přehled všeho důležitého, ale jen dle RBAC:
// majitel/Sofie (neomezený účet) vše, tým/dobrovolník
// jen sekce a projekty podle role + výjimek na člověka
// (rbac.mjs, deny vítězí). Nepovolená sekce v odpovědi
// úplně chybí, nikdy prázdná falešná data. Žádná
// tajemství, tokeny, dětská data ani trezor.
// Data se znovu používají z existujících pohledů
// (operationsView, vpsStatusView, fronta), funkce se
// neduplikuje.
// 1.22.2 (Jiří 26. 12. 2026 14:30 „co nejvíc věcí
// živě“): overview/pozornost, detail fronty (execute-
// now, zámky, nejstarší čekající, registr, brány),
// schránka, společný chat, Wiki, lidé a licence,
// projekty s viditelností/podporou, přepínače,
// provoz a audit, pošta, úložiště a katalog APK.
// Kde zdroj v Controlu chybí (zálohy, fronta Mailcow),
// sekce to pravdivě řekne místo vymyšlených čísel.
// Zámek SYNTHESIS | Dashboard, žádné vlastní logo,
// patička © Synthesis 2026 · autor Jiří Šár.

import {
  PERMISSION_CATALOG, RBAC_ROLE_BY_ID, effectivePermission,
  listUserRoles,
} from "./rbac.mjs";
import { listQueue } from "./fronta.mjs";
import {
  mailboxPartOfActor, mailboxPartsFor,
} from "./agent-messages.mjs";
import { chatAccessFor, chatRooms } from "./chat.mjs";
import {
  isPersonalWikiArticle, wikiCategories, wikiShelfOf,
} from "./wiki.mjs";
import { cockpitVpsView } from "./cockpit-most.mjs";

// Sekce dashboardu a oprávnění, které je otevírá.
// operations.read je nové oprávnění katalogu (1.22.1):
// globální provoz (VPS) nepatří omezenému účtu jen
// proto, že má control.read na své projekty.
// inbox a chat mají navíc existující bránu funkce:
// část schránky (mailbox_part_permissions) a určený
// přístup do chatu (chat_access) — RBAC samo nestačí.
export const SESSION_DASHBOARD_SECTIONS = {
  overview: "control.read",
  services: "control.read",
  vps: "operations.read",
  ai: "people.read",
  tasks: "messages.read",
  inbox: "messages.read",
  chat: "chat.read",
  wiki: "wiki.read",
  people: "people.read",
  projects: "projects.read",
  support: "support.read",
  features: "features.read",
  operations: "operations.read",
  audit: "audit.read",
  mail: "mail.read",
  storage: "storage.read",
  store: "store.read",
};

// Tým jsou jen Sofie, Klára, Tomáš a Nela. Karel a Bára
// jsou Sofiini osobní otroci a v odpovědi se vůbec
// nevracejí (ani jako vykonavatel/držitel zámku).
const TEAM_NAMES = ["Sofie", "Klára", "Tomáš", "Nela"];
const safeExecutor = (name) =>
  TEAM_NAMES.includes(name) || name === "Jiří"
    ? name : "ostatni";

const AI_KNOWN = [
  { key: "sofie", name: "Sofie", roleLabel: "Hlavní AI",
    match: (t) => t.name === "sofie" || t.role === "hlavni-ai" },
  { key: "klara", name: "Klára", roleLabel: "Zástupkyně Sofie",
    match: (t) => t.role === "zastupkyne-sofie" ||
      t.role === "druha-kolegyne" },
  { key: "tomas", name: "Tomáš", roleLabel: "Tester zařízení",
    match: (t) => t.role === "tester-zarizeni" },
  { key: "nela", name: "Nela", roleLabel: "Člen týmu – provoz",
    match: (t) => t.role === "clen-provoz" },
];

function tableExists(db, name) {
  try {
    return Boolean(db.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
    ).get(name));
  } catch { return false; }
}
function count(db, sql, params = []) {
  try {
    return Number(db.prepare(sql).get(...params)?.n || 0);
  } catch { return 0; }
}
function tableCols(db, name) {
  if (!tableExists(db, name)) return [];
  try {
    return db.prepare(`PRAGMA table_info(${name})`).all()
      .map((r) => r.name);
  } catch { return []; }
}
function groupCount(db, sql, params = []) {
  const out = {};
  try {
    for (const r of db.prepare(sql).all(...params)) {
      out[String(r.k ?? "")] = Number(r.n || 0);
    }
  } catch { /* tabulka/sloupec chybí = prázdný souhrn */ }
  return out;
}
// Části schránky přihlášeného člověka stejně jako
// server (mailboxPartsForAuth): neomezený účet obě,
// ostatní jen výslovně povolenou část.
function mailboxParts(db, auth) {
  try {
    return mailboxPartsFor(db, { kind: "admin",
      subjectId: auth.email,
      unlimited: auth.projectScope === "all" });
  } catch { return { lide: false, ai: false }; }
}
function chatAuthor(db, auth) {
  try {
    return chatAccessFor(db, auth.email)?.person_name ?? null;
  } catch { return null; }
}

// Smí účet sekci vidět? RBAC oprávnění + existující
// brána funkce u schránky a chatu.
function sectionAllowed(db, auth, rbac, section) {
  const perm = SESSION_DASHBOARD_SECTIONS[section];
  if (!perm || !rbac.can(perm)) return false;
  if (section === "inbox") {
    const parts = mailboxParts(db, auth);
    return Boolean(parts.lide || parts.ai);
  }
  if (section === "chat") return Boolean(chatAuthor(db, auth));
  if (section === "projects") return rbac.projects.length > 0 ||
    auth.projectScope === "all";
  return true;
}

export function pragueTime(iso) {
  try {
    return new Intl.DateTimeFormat("cs-CZ", {
      timeZone: "Europe/Prague", dateStyle: "medium",
      timeStyle: "medium",
    }).format(new Date(iso));
  } catch { return iso; }
}

// RBAC kontext přihlášeného člověka: základní role
// podle účtu (majitel / neomezený / omezený) stejně
// jako editor RBAC v server.mjs, k tomu přiřazené
// role a výjimky z rbac.mjs.
export function sessionRbac(db, auth, { isOwner = false } = {}) {
  const baseRole = isOwner ? "majitel"
    : auth.projectScope === "all" ? "neomezeny-admin"
    : "omezeny-admin";
  const subjectId = String(auth.userId);
  const can = (permission, projectId = "") =>
    effectivePermission(db, {
      subjectKind: "admin", subjectId, permission, projectId,
      baseRoles: [baseRole],
      // Nové oprávnění operations.read ve staré DB
      // nemusí být naseedované pro roli; neomezený účet
      // je základní cesta, deny výjimka ji přebije.
      baseAllow: permission === "operations.read" &&
        auth.projectScope === "all",
    }).allowed;
  const productCols = tableCols(db, "products");
  const allProducts = tableExists(db, "products")
    ? db.prepare(
        "SELECT product_id, name, status" +
        (productCols.includes("activated_at")
          ? ", activated_at" : ", NULL AS activated_at") +
        " FROM products ORDER BY name").all()
    : [];
  const scoped = auth.projectScope === "all"
    ? allProducts
    : allProducts.filter((p) =>
        (auth.projectIds ?? []).includes(p.product_id));
  // Projekt navíc musí projít projects.read (deny
  // výjimka per projekt ho z dashboardu odstraní).
  const projects = scoped.filter((p) =>
    can("projects.read", p.product_id));
  return { baseRole, can, projects, allProducts };
}

export function sessionMeView(db, auth, { isOwner = false } = {}) {
  const rbac = sessionRbac(db, auth, { isOwner });
  const user = db.prepare(
    "SELECT email, person_name FROM admin_users WHERE id = ?",
  ).get(auth.userId) ?? {};
  const permissions = PERMISSION_CATALOG
    .map((p) => p.key)
    .filter((key) => rbac.can(key));
  const sections = Object.keys(SESSION_DASHBOARD_SECTIONS)
    .filter((section) => sectionAllowed(db, auth, rbac, section));
  return {
    ok: true,
    user: {
      name: user.person_name || auth.email,
      email: auth.email,
      role: rbac.baseRole,
      roleLabel: RBAC_ROLE_BY_ID[rbac.baseRole]?.label
        ?? rbac.baseRole,
      assignedRoles: listUserRoles(db, "admin",
        String(auth.userId)),
      projectScope: auth.projectScope,
      projects: rbac.projects.map((p) => ({
        productId: p.product_id, name: p.name,
        status: p.status ?? "active",
      })),
      permissions,
      sections,
    },
  };
}

// Stav + barva kolegů (Jiří 26. 12. 2026 14:21 a
// 14:24 schválený návrh „stav + barva“): zelená
// aktivní teď (≤5 min), žlutá >5–10, oranžová >10–15,
// červená >15–20, tmavě červená >20. Počítá server
// z času odpovědi, APK jen kreslí. Tým jsou jen
// Sofie, Klára, Tomáš a Nela; Karel a Bára jsou
// Sofiini osobní otroci a do týmu se nepočítají
// (Jiří 14:25), v sekci vůbec nejsou.
export function activityStatus(lastActivityAt, now = Date.now()) {
  if (!lastActivityAt) {
    return { activityAgeMinutes: null,
      activityStatus: "neevidovano" };
  }
  const ageMs = now - Date.parse(lastActivityAt);
  const age = Number.isFinite(ageMs)
    ? Math.max(0, Math.round(ageMs / 60000 * 10) / 10)
    : null;
  if (age === null) {
    return { activityAgeMinutes: null,
      activityStatus: "neevidovano" };
  }
  const status = age <= 5 ? "zelena"
    : age <= 10 ? "zluta"
    : age <= 15 ? "oranzova"
    : age <= 20 ? "cervena" : "tmave-cervena";
  return { activityAgeMinutes: age, activityStatus: status };
}

const WORK_LABELS = {
  "pracuje": "Pracuje",
  "ceka-na-branu": "Čeká na bránu",
  "ticho": "Ticho – dotaz na stav",
  "ticho-eskalace": "Ticho – eskalace",
  "neevidovano": "Neevidováno",
};

// Odvození pracovního stavu z reálných dat Controlu:
// zámky úkolů (heartbeat, waiting_on), fronta,
// jednotný registr, brány a poslední zpráva/lastUsedAt.
// Bez důkazu neevidováno, nic se nevymýšlí. Pravidlo
// ticha: >15 min dotaz na stav, >20 eskalace –
// endpoint eskalaci sám nespouští, jen vrací stav.
export function deriveWorkStatus({ ageMinutes, hasClaim,
  waitingGate, hasTask }) {
  if (ageMinutes === null || ageMinutes === undefined) {
    return "neevidovano";
  }
  if (ageMinutes > 20) return "ticho-eskalace";
  if (ageMinutes > 15) return "ticho";
  if (waitingGate) return "ceka-na-branu";
  if (hasClaim || hasTask) return "pracuje";
  return "volna";
}

function aiView(db, rbac, auth, now = Date.now()) {
  const canSeeTasks = rbac.can("messages.read");
  const allowedIds = new Set(
    rbac.projects.map((p) => p.product_id));
  const allowedNames = rbac.projects.flatMap((p) =>
    [p.name, p.product_id]);
  const projectVisible = (projectText, productId) => {
    if (auth.projectScope === "all") return true;
    if (productId) return allowedIds.has(productId);
    return Boolean(projectText) && allowedNames.some((n) =>
      projectText === n || projectText.includes(n));
  };
  const tokens = tableExists(db, "agent_tokens")
    ? db.prepare(
        `SELECT id, name, person_name, role, last_used_at
           FROM agent_tokens WHERE revoked_at IS NULL`,
      ).all()
    : [];
  const claims = tableExists(db, "task_claims")
    ? db.prepare(
        `SELECT * FROM task_claims WHERE state = 'active'`,
      ).all()
    : [];
  let queue = [];
  try { queue = listQueue(db); } catch { queue = []; }
  const unified = tableExists(db, "unified_tasks")
    ? db.prepare(
        `SELECT title, project, state, assignee, updated_at
           FROM unified_tasks
          WHERE state IN ('PREVZATY','CEKA_BRANA')
          ORDER BY updated_at DESC LIMIT 200`).all()
    : [];
  const gates = tableExists(db, "gate_requests")
    ? db.prepare(
        `SELECT title, project_id, requested_by, created_at
           FROM gate_requests
          WHERE status IN ('pending','waiting','ceka','ČEKÁ')
          ORDER BY id DESC LIMIT 50`).all()
    : [];
  const lastMessageAt = (tokenIds) => {
    if (!tokenIds.length ||
        !tableExists(db, "agent_messages")) return null;
    const marks = tokenIds.map(() => "?").join(",");
    return db.prepare(
      `SELECT MAX(created_at) AS at FROM agent_messages
        WHERE sender_token_id IN (${marks})`,
    ).get(...tokenIds)?.at ?? null;
  };
  const claimTitle = (claim) => {
    const key = String(claim.task_key ?? "");
    if (key.startsWith("msg:")) {
      const id = Number(key.slice(4));
      const row = Number.isFinite(id) &&
        tableExists(db, "agent_messages")
        ? db.prepare(
            `SELECT subject, product_id FROM agent_messages
              WHERE id = ?`).get(id)
        : null;
      return row ? { title: row.subject,
        productId: row.product_id ?? null,
        project: null } : null;
    }
    if (key.startsWith("queue:")) {
      const item = queue.find((q) =>
        q.id === key.slice(6));
      return item ? { title: item.title,
        productId: null, project: item.project } : null;
    }
    return claim.note
      ? { title: claim.note, productId: null,
          project: null }
      : null;
  };

  const items = AI_KNOWN.map((known) => {
    const rows = tokens.filter(known.match);
    const tokenIds = rows.map((r) => Number(r.id));
    const actors = new Set(rows.flatMap((r) =>
      [`agent:${r.name}`, r.name, known.name]));
    const myClaims = claims.filter((c) =>
      tokenIds.includes(Number(c.holder_token_id)) ||
      actors.has(c.holder_actor) ||
      c.holder_name === known.name);
    const myQueue = queue.filter((q) =>
      q.executor === known.name &&
      ["bezi", "blokovano"].includes(q.status));
    const myUnified = unified.filter((u) =>
      actors.has(u.assignee) || u.assignee === known.name);
    const myGates = gates.filter((g) =>
      actors.has(g.requested_by) ||
      g.requested_by === known.name);
    const activityTimes = [
      ...rows.map((r) => r.last_used_at),
      ...myClaims.map((c) => c.heartbeat_at),
      lastMessageAt(tokenIds),
    ].filter(Boolean).sort();
    const last = activityTimes.at(-1) ?? null;
    const activity = activityStatus(last, now);
    const waitingGate =
      myClaims.some((c) => c.waiting_on === "brana") ||
      myQueue.some((q) => q.status === "blokovano" || q.gate) ||
      myUnified.some((u) => u.state === "CEKA_BRANA") ||
      myGates.length > 0;
    const hasTask = myQueue.some((q) => q.status === "bezi") ||
      myUnified.some((u) => u.state === "PREVZATY");
    const workStatus = deriveWorkStatus({
      ageMinutes: activity.activityAgeMinutes,
      hasClaim: myClaims.length > 0, waitingGate, hasTask });
    let currentTask = null;
    if (canSeeTasks) {
      const claim = myClaims[0];
      const fromClaim = claim ? claimTitle(claim) : null;
      if (claim && fromClaim &&
          projectVisible(fromClaim.project,
            fromClaim.productId)) {
        currentTask = { title: fromClaim.title,
          taskKey: claim.task_key, source: "zamek",
          since: claim.claimed_at,
          heartbeatAt: claim.heartbeat_at,
          waitingOn: claim.waiting_on ?? null };
      } else if (myQueue[0] &&
          projectVisible(myQueue[0].project, null)) {
        currentTask = { title: myQueue[0].title,
          taskKey: `queue:${myQueue[0].id}`,
          source: "fronta",
          since: myQueue[0].startedAt ?? null,
          heartbeatAt: null,
          waitingOn: myQueue[0].waitingOn ?? null };
      } else if (myUnified[0] &&
          projectVisible(myUnified[0].project, null)) {
        currentTask = { title: myUnified[0].title,
          taskKey: null, source: "registr",
          since: null, heartbeatAt: null,
          waitingOn: myUnified[0].state === "CEKA_BRANA"
            ? "brana" : null };
      }
    }
    return {
      key: known.key, name: known.name,
      roleLabel: known.roleLabel,
      lastActivityAt: last,
      lastActivityPrague: last ? pragueTime(last) : null,
      ...activity,
      workStatus,
      statusLabel: workStatus === "volna"
        ? (known.key === "tomas" ? "Volný" : "Volná")
        : WORK_LABELS[workStatus],
      currentTask,
      recorded: Boolean(last),
    };
  });
  return { items };
}

function tasksView(db, rbac, auth) {
  const allowedIds = new Set(
    rbac.projects.map((p) => p.product_id));
  const allowedNames = new Set(rbac.projects.flatMap((p) =>
    [p.name, p.product_id]));
  const projectTextVisible = (text) =>
    auth.projectScope === "all" || Boolean(text) &&
      [...allowedNames].some((n) =>
        text === n || text.includes(n));
  let queue = [];
  try { queue = listQueue(db); } catch { queue = []; }
  // Omezený účet vidí jen úkoly svých projektů; fronta
  // nese projekt jako text, proto shoda na id i název.
  // Úkol bez projektu patří jen neomezenému účtu.
  if (auth.projectScope !== "all") {
    queue = queue.filter((q) => projectTextVisible(q.project));
  }
  const byStatus = {};
  const byExecutor = {};
  for (const q of queue) {
    byStatus[q.status] = (byStatus[q.status] ?? 0) + 1;
    const ex = safeExecutor(q.executor);
    byExecutor[ex] = (byExecutor[ex] ?? 0) + 1;
  }
  const recent = [...queue]
    .sort((a, b) => String(b.updatedAt ?? b.createdAt ?? "")
      .localeCompare(String(a.updatedAt ?? a.createdAt ?? "")))
    .slice(0, 10)
    .map((q) => ({
      id: q.id, title: q.title, project: q.project || null,
      status: q.status, executor: safeExecutor(q.executor),
      priority: q.priority,
      updatedAt: q.updatedAt ?? null,
      doneAt: q.doneAt ?? null,
      gate: q.gate || null,
    }));
  // Execute-now („Vykonat hned“) z existující fronty.
  const actions = queue.filter((q) => q.executeNow &&
    ["ceka", "prevzata"].includes(q.executeNow.status));
  const executeNow = {
    ceka: actions.filter((q) =>
      q.executeNow.status === "ceka").length,
    prevzata: actions.filter((q) =>
      q.executeNow.status === "prevzata").length,
    items: [...actions]
      .sort((a, b) => String(a.executeNow.createdAt ?? "")
        .localeCompare(String(b.executeNow.createdAt ?? "")))
      .slice(0, 10)
      .map((q) => ({
        id: q.executeNow.id, queueId: q.id, title: q.title,
        project: q.project || null,
        status: q.executeNow.status,
        createdAt: q.executeNow.createdAt ?? null,
        takenBy: TEAM_NAMES.includes(q.executeNow.takenBy) ||
          q.executeNow.takenBy === "Jiří"
          ? q.executeNow.takenBy : null,
      })),
  };
  // Zámky převzetí dle kolegů (jen tým; ostatní držitelé
  // se počítají bez jména). Omezený účet jen zámky svých
  // projektů, zámek bez doloženého projektu jen
  // neomezený účet.
  const claimProjectVisible = (claim) => {
    if (auth.projectScope === "all") return true;
    const key = String(claim.task_key ?? "");
    if (key.startsWith("msg:") &&
        tableExists(db, "agent_messages")) {
      const row = db.prepare(
        "SELECT product_id FROM agent_messages WHERE id = ?",
      ).get(Number(key.slice(4)));
      return Boolean(row?.product_id &&
        allowedIds.has(row.product_id));
    }
    if (key.startsWith("queue:")) {
      const item = queue.find((q) => q.id === key.slice(6));
      return Boolean(item);
    }
    return false;
  };
  const claims = (tableExists(db, "task_claims")
    ? db.prepare(
        `SELECT task_key, holder_name, claimed_at,
                heartbeat_at, waiting_on
           FROM task_claims WHERE state = 'active'
          ORDER BY heartbeat_at DESC`).all()
    : []).filter(claimProjectVisible);
  const byHolder = TEAM_NAMES.map((name) => ({
    name,
    count: claims.filter((c) => c.holder_name === name).length,
    waitingGate: claims.filter((c) =>
      c.holder_name === name && c.waiting_on === "brana").length,
  })).filter((h) => h.count > 0);
  const locks = {
    total: claims.length,
    ostatni: claims.filter((c) =>
      !TEAM_NAMES.includes(c.holder_name)).length,
    byHolder,
    items: claims
      .filter((c) => TEAM_NAMES.includes(c.holder_name))
      .slice(0, 10)
      .map((c) => ({
        taskKey: c.task_key, holder: c.holder_name,
        claimedAt: c.claimed_at,
        heartbeatAt: c.heartbeat_at,
        waitingOn: c.waiting_on ?? null,
      })),
  };
  const waiting = queue.filter((q) => q.status === "ceka")
    .sort((a, b) => String(a.createdAt ?? "")
      .localeCompare(String(b.createdAt ?? "")));
  const oldestWaiting = waiting[0] ? {
    id: waiting[0].id, title: waiting[0].title,
    project: waiting[0].project || null,
    executor: safeExecutor(waiting[0].executor),
    priority: waiting[0].priority,
    createdAt: waiting[0].createdAt ?? null,
  } : null;
  // Jednotný registr úkolů (Motor/Lojza) dle stavu.
  let registry = { total: 0, byState: {} };
  if (tableExists(db, "unified_tasks")) {
    const rows = db.prepare(
      "SELECT project, state FROM unified_tasks").all()
      .filter((r) => projectTextVisible(r.project));
    const byState = {};
    for (const r of rows) {
      byState[r.state] = (byState[r.state] ?? 0) + 1;
    }
    registry = { total: rows.length, byState };
  }
  const view = {
    queue: {
      total: queue.length,
      bezi: byStatus.bezi ?? 0,
      ceka: byStatus.ceka ?? 0,
      hotovo: byStatus.hotovo ?? 0,
      blokovano: byStatus.blokovano ?? 0,
      zastaveno: byStatus.zastaveno ?? 0,
      byStatus,
    },
    byExecutor,
    recent,
    executeNow,
    locks,
    oldestWaiting,
    registry,
  };
  if (rbac.can("gates.read")) {
    const gates = tableExists(db, "gate_requests")
      ? db.prepare(
          `SELECT id, kind, title, project_id, requested_by,
                  created_at FROM gate_requests
            WHERE status IN ('pending','waiting','ceka','ČEKÁ')
            ORDER BY id ASC`).all()
          .filter((g) => auth.projectScope === "all" ||
            (g.project_id && allowedIds.has(g.project_id)))
      : [];
    view.gatesWaiting = gates.length;
    view.gates = gates.slice(0, 10).map((g) => ({
      id: Number(g.id), kind: g.kind, title: g.title,
      projectId: g.project_id ?? null,
      requestedBy: TEAM_NAMES.includes(g.requested_by) ||
        g.requested_by === "Jiří" ? g.requested_by : null,
      createdAt: g.created_at,
    }));
  }
  // Poslední výsledky ze schránky: jen předmět, stav
  // a čas, nikdy tělo zprávy; omezený účet jen své
  // projekty.
  if (tableExists(db, "agent_messages")) {
    const cols = tableCols(db, "agent_messages");
    const typeCol = cols.includes("msg_type") ? "msg_type"
      : cols.includes("kind") ? "kind" : null;
    if (typeCol) {
      const rows = db.prepare(
        `SELECT id, subject, product_id, status, created_at
           FROM agent_messages WHERE ${typeCol} = 'vysledek'
          ORDER BY id DESC LIMIT 50`).all()
        .filter((r) => auth.projectScope === "all" ||
          (r.product_id && allowedIds.has(r.product_id)))
        .slice(0, 10);
      view.recentResults = rows.map((r) => ({
        id: Number(r.id), subject: r.subject,
        productId: r.product_id ?? null, status: r.status,
        createdAt: r.created_at,
      }));
    }
  }
  return view;
}

function supportView(db, rbac) {
  if (!tableExists(db, "support_tickets_local")) {
    return { open: 0, byStatus: {}, oldestOpenAt: null,
      byProject: [] };
  }
  const byProject = rbac.projects.map((p) => ({
    productId: p.product_id, name: p.name,
    open: count(db,
      `SELECT COUNT(*) n FROM support_tickets_local
        WHERE product_id = ?
          AND status NOT IN ('closed','done')`,
      [p.product_id]),
  }));
  const ids = rbac.projects.map((p) => p.product_id);
  let byStatus = {};
  let oldestOpenAt = null;
  if (ids.length) {
    const marks = ids.map(() => "?").join(",");
    byStatus = groupCount(db,
      `SELECT status AS k, COUNT(*) AS n
         FROM support_tickets_local
        WHERE product_id IN (${marks}) GROUP BY status`, ids);
    oldestOpenAt = db.prepare(
      `SELECT MIN(created_at) AS at FROM support_tickets_local
        WHERE product_id IN (${marks})
          AND status NOT IN ('closed','done')`,
    ).get(...ids)?.at ?? null;
  }
  return {
    open: byProject.reduce((s, p) => s + p.open, 0),
    byStatus,
    oldestOpenAt,
    byProject,
  };
}

// ---- nové sekce 1.22.2 --------------------------------

const SENDER_LABELS = {
  "agent:sofie": "Sofie", "agent:klara": "Klára",
  "agent:tomas": "Tomáš", "agent:nela": "Nela",
};
function senderLabel(actor) {
  if (SENDER_LABELS[actor]) return SENDER_LABELS[actor];
  const part = mailboxPartOfActor(actor);
  if (String(actor ?? "").startsWith("system:")) return "systém";
  return part === "ai" ? "AI" : "člověk";
}

function inboxView(db, rbac, auth) {
  const parts = mailboxParts(db, auth);
  const empty = { parts, threads: { total: 0, open: 0 },
    messages: { total: 0, byStatus: {}, byType: {},
      byTypeOpen: {}, byTypeTotal: {} },
    recent: [] };
  if (!tableExists(db, "agent_messages")) return empty;
  const allowedIds = new Set(
    rbac.projects.map((p) => p.product_id));
  const cols = tableCols(db, "agent_messages");
  const typeCol = cols.includes("msg_type") ? "msg_type" : "kind";
  const threadCol = cols.includes("thread_id")
    ? "thread_id" : "id";
  const rows = db.prepare(
    `SELECT id, ${threadCol} AS thread_id, sender_actor,
            product_id, subject, priority, status,
            ${typeCol} AS msg_type, created_at, read_at
       FROM agent_messages ORDER BY id DESC`).all()
    .filter((r) => parts[mailboxPartOfActor(r.sender_actor)])
    .filter((r) => auth.projectScope === "all" ||
      (r.product_id && allowedIds.has(r.product_id)));
  const byStatus = {};
  // 1.22.5: byType počítá jen otevřené zprávy
  // (new/delivered/read), ne celou historii vč.
  // closed/answered — jinak Dashboard hlásil 43
  // blokérů a 22 otázek z historie (Jiří 26. 12.
  // 2026 16:14). Historie je v byTypeTotal.
  const byType = {};
  const byTypeTotal = {};
  const threads = new Map();
  for (const r of rows) {
    byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    byTypeTotal[r.msg_type] =
      (byTypeTotal[r.msg_type] ?? 0) + 1;
    const tid = Number(r.thread_id ?? r.id);
    const open = ["new", "delivered", "read"].includes(r.status);
    if (open) {
      byType[r.msg_type] = (byType[r.msg_type] ?? 0) + 1;
    }
    threads.set(tid, Boolean(threads.get(tid)) || open);
  }
  return {
    parts,
    threads: { total: threads.size,
      open: [...threads.values()].filter(Boolean).length },
    messages: { total: rows.length, byStatus, byType,
      byTypeOpen: byType, byTypeTotal },
    recent: rows.slice(0, 10).map((r) => ({
      id: Number(r.id),
      threadId: Number(r.thread_id ?? r.id),
      subject: r.subject,
      productId: r.product_id ?? null,
      status: r.status, msgType: r.msg_type,
      priority: r.priority,
      part: mailboxPartOfActor(r.sender_actor),
      sender: senderLabel(r.sender_actor),
      createdAt: r.created_at, readAt: r.read_at ?? null,
    })),
  };
}

function chatView(db, auth) {
  const author = chatAuthor(db, auth);
  if (!author) return null;
  // Znovu použít existující seznam místností (přístup,
  // nepřečtené, zmínky); náhled těla a členové se do
  // dashboardu nepředávají, jen metadata.
  const rooms = chatRooms(db, author).map((r) => ({
    id: r.id, title: r.title, kind: r.kind,
    unread: Number(r.unread || 0),
    mentionUnread: Number(r.mentionUnread || 0),
    lastAt: r.lastAt ?? null,
    lastAuthor: r.lastPreview
      ? r.lastPreview.split(":")[0] : null,
  }));
  return {
    unread: rooms.reduce((s, r) => s + r.unread, 0),
    unreadMentions: rooms.reduce(
      (s, r) => s + r.mentionUnread, 0),
    rooms,
  };
}

function wikiView(db) {
  if (!tableExists(db, "wiki_articles")) {
    return { total: 0, shelves: {}, categories: {}, recent: [] };
  }
  const cats = wikiCategories(db);
  const recent = db.prepare(
    `SELECT slug, title, project, category, version,
            updated_at FROM wiki_articles
      ORDER BY updated_at DESC LIMIT 50`).all()
    .filter((r) => !isPersonalWikiArticle(r))
    .slice(0, 10)
    .map((r) => ({
      slug: r.slug, title: r.title, project: r.project,
      category: r.category, shelf: wikiShelfOf(r).shelf,
      version: Number(r.version), updatedAt: r.updated_at,
    }));
  return { total: cats.total, shelves: cats.shelves,
    categories: cats.categories, recent };
}

function peopleView(db, rbac) {
  const view = {
    adminAccounts: tableExists(db, "admin_users") ? {
      total: count(db, "SELECT COUNT(*) n FROM admin_users"),
      all: count(db,
        `SELECT COUNT(*) n FROM admin_users
          WHERE project_scope = 'all'`),
      restricted: count(db,
        `SELECT COUNT(*) n FROM admin_users
          WHERE project_scope <> 'all'`),
    } : { total: 0, all: 0, restricted: 0 },
    volunteers: tableExists(db, "control_volunteers") ? {
      total: count(db,
        "SELECT COUNT(*) n FROM control_volunteers"),
      byStatus: groupCount(db,
        `SELECT status AS k, COUNT(*) AS n
           FROM control_volunteers GROUP BY status`),
      byKind: groupCount(db,
        `SELECT kind AS k, COUNT(*) AS n
           FROM control_volunteers GROUP BY kind`),
    } : { total: 0, byStatus: {}, byKind: {} },
    roles: tableExists(db, "rbac_user_roles") ? {
      assigned: count(db,
        "SELECT COUNT(*) n FROM rbac_user_roles"),
      byRole: groupCount(db,
        `SELECT role_id AS k, COUNT(*) AS n
           FROM rbac_user_roles GROUP BY role_id`),
    } : { assigned: 0, byRole: {} },
    activations: {
      adminInvitesPending: tableExists(db, "admin_invites")
        ? count(db,
            `SELECT COUNT(*) n FROM admin_invites
              WHERE accepted_at IS NULL AND revoked_at IS NULL
                AND expires_at > ?`,
            [new Date().toISOString()]) : 0,
      volunteersPending: tableExists(db, "control_volunteers")
        ? count(db,
            `SELECT COUNT(*) n FROM control_volunteers
              WHERE status = 'pending'`) : 0,
      musePending: 0,
      muse: [],
    },
  };
  if (tableExists(db, "muse_klara_activations")) {
    const cols = tableCols(db, "muse_klara_activations");
    const nameCol = cols.includes("colleague_name")
      ? "colleague_name" : null;
    const rows = db.prepare(
      `SELECT ${nameCol ?? "''"} AS name, created_at,
              expires_at FROM muse_klara_activations
        WHERE used_at IS NULL AND revoked_at IS NULL
          AND expires_at > ? ORDER BY id DESC LIMIT 10`,
    ).all(new Date().toISOString());
    view.activations.musePending = count(db,
      `SELECT COUNT(*) n FROM muse_klara_activations
        WHERE used_at IS NULL AND revoked_at IS NULL
          AND expires_at > ?`, [new Date().toISOString()]);
    view.activations.muse = rows
      .filter((r) => TEAM_NAMES.includes(r.name))
      .map((r) => ({ name: r.name, createdAt: r.created_at,
        expiresAt: r.expires_at }));
  }
  if (rbac.can("licences.read") &&
      tableExists(db, "synthesis_licences")) {
    const soon = new Date(Date.now() + 30 * 86400000)
      .toISOString();
    view.licences = {
      total: count(db,
        "SELECT COUNT(*) n FROM synthesis_licences"),
      byStatus: groupCount(db,
        `SELECT status AS k, COUNT(*) AS n
           FROM synthesis_licences GROUP BY status`),
      byEdition: groupCount(db,
        `SELECT edition AS k, COUNT(*) AS n
           FROM synthesis_licences GROUP BY edition`),
      expiring30d: count(db,
        `SELECT COUNT(*) n FROM synthesis_licences
          WHERE status = 'active' AND expires_at IS NOT NULL
            AND expires_at <= ?`, [soon]),
    };
  }
  if (rbac.can("sid.read") &&
      tableExists(db, "synthesis_accounts")) {
    const cols = tableCols(db, "synthesis_accounts");
    view.sidAccounts = {
      total: count(db,
        "SELECT COUNT(*) n FROM synthesis_accounts"),
      byStatus: groupCount(db,
        `SELECT status AS k, COUNT(*) AS n
           FROM synthesis_accounts GROUP BY status`),
      verified: cols.includes("verification_level")
        ? count(db,
            `SELECT COUNT(*) n FROM synthesis_accounts
              WHERE verification_level > 0`) : 0,
    };
  }
  return view;
}

function featuresView(db, rbac, listFeatures) {
  // Data přes existující listFeatures serveru (vč.
  // potvrzení pozornosti); pravidlo pozornosti stejné
  // jako Přehled v administraci. Bez závislosti záloha
  // z DB bez schválení zapnutím (pozornost může být
  // nadhodnocená, nikdy podhodnocená).
  const view = { total: 0, sensitive: 0, enabled: 0,
    sensitiveEnabled: 0, attention: 0, items: [],
    attentionByProject: {},
    note: "Dashboard přepínače jen ukazuje, nepřepíná." };
  if (!tableExists(db, "features")) return view;
  for (const p of rbac.projects) {
    if (!rbac.can("features.read", p.product_id)) continue;
    let feats;
    if (listFeatures) {
      feats = listFeatures(p.product_id,
        { acknowledgements: true });
    } else {
      const acks = tableExists(
        db, "feature_attention_acknowledgements")
        ? new Set(db.prepare(
            `SELECT feature_key, enabled, feature_version
               FROM feature_attention_acknowledgements
              WHERE product_id = ?`).all(p.product_id)
            .map((a) =>
              `${a.feature_key}|${a.enabled}|${a.feature_version}`))
        : new Set();
      feats = db.prepare(
        "SELECT * FROM features WHERE product_id = ?",
      ).all(p.product_id).map((r) => ({
        key: r.key, name: r.name,
        enabled: Boolean(r.enabled),
        defaultEnabled: Boolean(r.default_enabled),
        sensitive: Boolean(r.sensitive),
        updatedAt: r.updated_at ?? null,
        version: Number(r.version ?? 1),
        attentionAcknowledged: acks.has(
          `${r.key}|${r.enabled}|${Number(r.version ?? 1)}`)
          ? true : null,
        attentionApproved: null,
      }));
    }
    for (const f of feats) {
      view.total += 1;
      if (f.sensitive) view.sensitive += 1;
      if (f.enabled) view.enabled += 1;
      if (f.sensitive && f.enabled) view.sensitiveEnabled += 1;
      if (f.sensitive && f.enabled && !f.defaultEnabled &&
          !f.attentionAcknowledged && !f.attentionApproved) {
        view.attention += 1;
        view.attentionByProject[p.product_id] =
          (view.attentionByProject[p.product_id] ?? 0) + 1;
        if (view.items.length < 20) {
          view.items.push({
            productId: p.product_id, projectName: p.name,
            key: f.key, name: f.name, enabled: f.enabled,
            defaultEnabled: f.defaultEnabled,
            version: f.version, updatedAt: f.updatedAt ?? null,
          });
        }
      }
    }
  }
  return view;
}

function projectsView(db, rbac, features) {
  const directory = tableExists(db, "project_directory_entries")
    ? new Map(db.prepare(
        `SELECT product_id, visibility
           FROM project_directory_entries
          WHERE product_id IS NOT NULL`).all()
        .map((r) => [r.product_id, r.visibility]))
    : new Map();
  const canStore = rbac.can("store.read") &&
    tableExists(db, "store_vydani");
  const canSupport = rbac.can("support.read");
  const canFeatures = rbac.can("features.read");
  const support = canSupport ? supportView(db, rbac) : null;
  const items = rbac.projects.map((p) => {
    const item = {
      productId: p.product_id, name: p.name,
      status: p.status ?? "active",
      visibility: directory.get(p.product_id) ?? null,
      activatedAt: p.activated_at ?? null,
      // Registr projektů verzi nenese; doložená verze je
      // nejnovější publikované vydání katalogu APK a jen
      // se store.read, jinak pravdivě null.
      version: null, versionSource: null,
    };
    if (canStore) {
      const rel = db.prepare(
        `SELECT version_name FROM store_vydani
          WHERE product_id = ? AND stav = 'publikovano'
          ORDER BY version_code DESC LIMIT 1`,
      ).get(p.product_id);
      if (rel) {
        item.version = rel.version_name;
        item.versionSource = "store";
      }
    }
    if (canSupport) {
      item.supportOpen = support.byProject.find(
        (s) => s.productId === p.product_id)?.open ?? 0;
    }
    if (canFeatures && features) {
      item.featuresAttention =
        features.attentionByProject?.[p.product_id] ?? 0;
    }
    return item;
  });
  return { items };
}

const ERROR_ACTION_SQL =
  `(action LIKE '%failed%' OR action LIKE '%error%'
    OR action LIKE '%locked%')`;

function operationsSectionView(db) {
  const since = new Date(Date.now() - 86400000).toISOString();
  const errors = tableExists(db, "audit") ? {
    total: count(db,
      `SELECT COUNT(*) n FROM audit
        WHERE ${ERROR_ACTION_SQL} AND created_at >= ?`, [since]),
    byAction: db.prepare(
      `SELECT action, COUNT(*) AS n FROM audit
        WHERE ${ERROR_ACTION_SQL} AND created_at >= ?
        GROUP BY action ORDER BY n DESC LIMIT 10`,
    ).all(since).map((r) => ({ action: r.action,
      count: Number(r.n) })),
  } : { total: 0, byAction: [] };
  const jobs = tableExists(db, "motor_jobs") ? {
    total: count(db, "SELECT COUNT(*) n FROM motor_jobs"),
    byStatus: groupCount(db,
      `SELECT status AS k, COUNT(*) AS n
         FROM motor_jobs GROUP BY status`),
    duePending: count(db,
      `SELECT COUNT(*) n FROM motor_jobs
        WHERE status = 'pending' AND run_at <= ?`,
      [new Date().toISOString()]),
    oldestPendingAt: db.prepare(
      `SELECT MIN(created_at) AS at FROM motor_jobs
        WHERE status = 'pending'`).get()?.at ?? null,
    recent: db.prepare(
      `SELECT id, kind, status, run_at, attempts, updated_at
         FROM motor_jobs ORDER BY id DESC LIMIT 10`).all()
      .map((r) => ({ id: Number(r.id), kind: r.kind,
        status: r.status, runAt: r.run_at,
        attempts: Number(r.attempts),
        updatedAt: r.updated_at })),
  } : { total: 0, byStatus: {}, duePending: 0,
    oldestPendingAt: null, recent: [] };
  const queueActions = tableExists(db, "task_queue_actions") ? {
    ceka: count(db,
      `SELECT COUNT(*) n FROM task_queue_actions
        WHERE status = 'ceka'`),
    prevzata: count(db,
      `SELECT COUNT(*) n FROM task_queue_actions
        WHERE status = 'prevzata'`),
  } : { ceka: 0, prevzata: 0 };
  return {
    errors24h: errors,
    jobs,
    queueActions,
    // Zdroj chybí: stav záloh Control neeviduje.
    backups: { available: false, reason: "zdroj_chybi",
      note: "Stav záloh Control neeviduje; celé VPS je " +
        "zálohované průběžně mimo Control." },
  };
}

function auditView(db, rbac, auth) {
  const since = new Date(Date.now() - 86400000).toISOString();
  if (!tableExists(db, "audit")) {
    return { events24h: 0, byAction: [], recent: [] };
  }
  const ids = rbac.projects.map((p) => p.product_id);
  const scoped = auth.projectScope !== "all";
  if (scoped && !ids.length) {
    return { events24h: 0, byAction: [], recent: [] };
  }
  const where = scoped
    ? `product_id IN (${ids.map(() => "?").join(",")})`
    : "1 = 1";
  const params = scoped ? ids : [];
  return {
    events24h: count(db,
      `SELECT COUNT(*) n FROM audit
        WHERE ${where} AND created_at >= ?`,
      [...params, since]),
    byAction: db.prepare(
      `SELECT action, COUNT(*) AS n FROM audit
        WHERE ${where} AND created_at >= ?
        GROUP BY action ORDER BY n DESC LIMIT 10`,
    ).all(...params, since).map((r) => ({
      action: r.action, count: Number(r.n) })),
    // Jen metadata: nikdy aktér, detail ani cíl.
    recent: db.prepare(
      `SELECT id, action, product_id, feature_key, created_at
         FROM audit WHERE ${where}
        ORDER BY id DESC LIMIT 10`,
    ).all(...params).map((r) => ({
      id: Number(r.id), action: r.action,
      productId: r.product_id ?? null,
      featureKey: r.feature_key ?? null,
      createdAt: r.created_at,
    })),
  };
}

function mailView(db, ops) {
  const mail = ops?.services?.find((s) => s.id === "mail");
  const since = new Date(Date.now() - 86400000).toISOString();
  const submissions = tableExists(db, "synthesis_submissions")
    ? {
        total: count(db,
          "SELECT COUNT(*) n FROM synthesis_submissions"),
        byStatus: groupCount(db,
          `SELECT status AS k, COUNT(*) AS n
             FROM synthesis_submissions GROUP BY status`),
        queued: count(db,
          `SELECT COUNT(*) n FROM synthesis_submissions
            WHERE status = 'queued'`),
        lastDeliveredAt: db.prepare(
          `SELECT MAX(delivered_at) AS at
             FROM synthesis_submissions`).get()?.at ?? null,
        lastFailedAt: db.prepare(
          `SELECT MAX(created_at) AS at
             FROM synthesis_submissions
            WHERE status = 'failed'`).get()?.at ?? null,
      }
    : { total: 0, byStatus: {}, queued: 0,
        lastDeliveredAt: null, lastFailedAt: null };
  return {
    state: mail?.state ?? "unknown",
    latencyMs: mail?.latencyMs ?? null,
    link: mail?.link ?? "https://mail.tatovacesta.cz/",
    submissions,
    aliases: tableExists(db, "synthesis_mail_aliases") ? {
      active: count(db,
        `SELECT COUNT(*) n FROM synthesis_mail_aliases
          WHERE status = 'active'`),
      revoked: count(db,
        `SELECT COUNT(*) n FROM synthesis_mail_aliases
          WHERE status <> 'active'`),
    } : { active: 0, revoked: 0 },
    agentSends24h: tableExists(db, "agent_mail_sends")
      ? count(db,
          `SELECT COUNT(*) n FROM agent_mail_sends
            WHERE sent_at >= ?`, [since]) : 0,
    lastAgentSendAt: tableExists(db, "agent_mail_sends")
      ? db.prepare(
          "SELECT MAX(sent_at) AS at FROM agent_mail_sends",
        ).get()?.at ?? null : null,
    // Zdroj chybí: frontu Mailcow Control nečte.
    queue: { available: false, reason: "zdroj_chybi",
      note: "Frontu Mailcow Control nečte." },
    note: "Stav pošty je ping služby mail; podání a " +
      "odeslání agentů jsou z databáze Controlu.",
  };
}

async function storageView(storageList) {
  const unavailable = (reason) => ({
    available: false, reason, bucket: null,
    total: null, totalBytes: null, recent: [],
  });
  if (!storageList) return unavailable("storage_not_configured");
  try {
    const list = await storageList();
    if (!list?.available) {
      return unavailable(list?.reason ?? "storage_unreachable");
    }
    const objects = list.objects ?? [];
    return {
      available: true, reason: null,
      bucket: list.bucket ?? null,
      total: objects.length,
      totalBytes: objects.reduce(
        (s, o) => s + Number(o.size || 0), 0),
      recent: [...objects]
        .sort((a, b) => String(b.lastModified ?? "")
          .localeCompare(String(a.lastModified ?? "")))
        .slice(0, 10)
        .map((o) => ({ key: o.key, size: Number(o.size || 0),
          lastModified: o.lastModified ?? null })),
    };
  } catch { return unavailable("storage_unreachable"); }
}

function storeView(db) {
  if (!tableExists(db, "store_vydani")) {
    return { profiles: 0,
      releases: { total: 0, byStatus: {} }, recent: [] };
  }
  return {
    profiles: tableExists(db, "store_profil")
      ? count(db, "SELECT COUNT(*) n FROM store_profil") : 0,
    releases: {
      total: count(db, "SELECT COUNT(*) n FROM store_vydani"),
      byStatus: groupCount(db,
        `SELECT stav AS k, COUNT(*) AS n
           FROM store_vydani GROUP BY stav`),
    },
    recent: db.prepare(
      `SELECT product_id, version_name, version_code, stav,
              size_bytes, published_at, created_at, apk_url
         FROM store_vydani ORDER BY id DESC LIMIT 10`).all()
      .map((r) => ({
        productId: r.product_id,
        versionName: r.version_name,
        versionCode: Number(r.version_code),
        stav: r.stav, sizeBytes: Number(r.size_bytes),
        publishedAt: r.published_at ?? null,
        createdAt: r.created_at,
        apkUrl: r.stav === "publikovano" ? r.apk_url : null,
      })),
  };
}

// Celkový stav a pozornost jen z povolených sekcí:
// nepovolená sekce do souhrnu nic nepřidá.
function overviewView(out) {
  const items = [];
  const add = (key, section, label, countValue, severity) => {
    if (countValue > 0) {
      items.push({ key, section, label,
        count: countValue, severity });
    }
  };
  if (out.services) {
    add("services-down", "services", "Služby mimo provoz",
      out.services.summary?.down ?? 0, "error");
    add("services-unknown", "services",
      "Služby se nepodařilo ověřit",
      out.services.summary?.unknown ?? 0, "warn");
  }
  if (out.tasks) {
    add("gates", "tasks", "Brány čekající na rozhodnutí",
      out.tasks.gatesWaiting ?? 0, "warn");
    add("tasks-blocked", "tasks", "Blokované úkoly",
      out.tasks.queue?.blokovano ?? 0, "warn");
    add("execute-now", "tasks", "Vykonat hned čeká",
      out.tasks.executeNow?.ceka ?? 0, "info");
  }
  if (out.support) {
    add("support-open", "support", "Otevřené tickety podpory",
      out.support.open ?? 0, "info");
  }
  if (out.inbox) {
    add("inbox-new", "inbox", "Nové zprávy ve schránce",
      out.inbox.messages?.byStatus?.new ?? 0, "info");
  }
  if (out.chat) {
    add("chat-mentions", "chat", "Nepřečtené zmínky v chatu",
      out.chat.unreadMentions ?? 0, "info");
  }
  if (out.features) {
    add("features-attention", "features",
      "Citlivé přepínače vyžadující pozornost",
      out.features.attention ?? 0, "warn");
  }
  if (out.operations) {
    add("errors-24h", "operations", "Chyby provozu za 24 h",
      out.operations.errors24h?.total ?? 0, "warn");
  }
  if (out.ai) {
    add("ai-silence", "ai", "Kolegové v tichu (eskalace)",
      out.ai.items.filter((i) =>
        i.workStatus === "ticho-eskalace").length, "warn");
  }
  if (out.mail?.state === "down") {
    add("mail-down", "mail", "Pošta mimo provoz", 1, "error");
  }
  if (out.store) {
    add("store-drafts", "store",
      "Návrhy vydání v katalogu APK",
      out.store.releases?.byStatus?.navrh ?? 0, "info");
  }
  const attentionTotal = items.reduce((s, i) => s + i.count, 0);
  const problem = items.some((i) => i.severity === "error");
  return {
    state: problem ? "problem"
      : attentionTotal > 0 ? "pozornost" : "ok",
    attentionTotal,
    text: attentionTotal === 0
      ? "Nic nevyžaduje pozornost."
      : `Vyžaduje pozornost: ${attentionTotal} ` +
        (attentionTotal === 1 ? "položka."
          : attentionTotal < 5 ? "položky." : "položek."),
    items,
  };
}

export async function sessionDashboardView(db, auth, deps = {}) {
  const { isOwner = false, operationsView, vpsStatusView,
    listFeatures, storageList, version = null } = deps;
  const checkedAt = new Date().toISOString();
  const rbac = sessionRbac(db, auth, { isOwner });
  const me = sessionMeView(db, auth, { isOwner }).user;
  const out = {
    ok: true, version, checkedAt,
    checkedAtPrague: pragueTime(checkedAt),
    timezone: "Europe/Prague",
    me,
    sections: me.sections,
  };

  let operations = null;
  const getOperations = async () => {
    if (!operations && operationsView) {
      operations = await operationsView(auth);
    }
    return operations;
  };

  if (rbac.can("control.read")) {
    const ops = await getOperations();
    if (ops) {
      out.services = {
        summary: ops.summary,
        items: (ops.services ?? []).map((s) => ({
          id: s.id, name: s.name, state: s.state,
          version: s.version ?? null,
          latencyMs: s.latencyMs ?? null,
          route: s.route ?? null, link: s.link,
          checkedAt: s.checkedAt,
        })),
      };
    }
  }
  if (rbac.can("operations.read") && vpsStatusView) {
    const view = await vpsStatusView({
      samples: 1, history: 0, label: null,
      service: null, search: null,
    });
    if (view && !view.errorStatus) {
      out.vps = {
        summary: view.summary,
        cpu: {
          usedPercent: view.host?.cpu?.usedPercent ?? null,
          load1: view.host?.cpu?.load1 ?? null,
          load5: view.host?.cpu?.load5 ?? null,
          load15: view.host?.cpu?.load15 ?? null,
          cores: view.host?.cpu?.cores ?? null,
        },
        memory: {
          usedPercent: view.host?.memory?.usedPercent ?? null,
          usedBytes: view.host?.memory?.usedBytes ?? null,
          totalBytes: view.host?.memory?.totalBytes ?? null,
          availableBytes:
            view.host?.memory?.availableBytes ?? null,
        },
        disk: (view.host?.disks ?? []).map((d) => ({
          path: d.path, usedPercent: d.usedPercent,
          usedBytes: d.usedBytes, totalBytes: d.totalBytes,
          availableBytes: d.availableBytes,
        })),
        database: {
          ok: view.database?.ok ?? null,
          pingMs: view.database?.pingMs ?? null,
          tables: view.database?.tables ?? null,
          sizeBytes: view.database?.sizeBytes ?? null,
        },
        containers: {
          available: view.containers?.available ?? false,
          reason: view.containers?.reason ?? null,
        },
        hostUptimeSeconds:
          view.host?.hostUptimeSeconds ?? null,
      };
      // Živé hodnoty VPS z Cockpit mostu (1.22.61):
      // čerstvý snapshot má přednost před měřením
      // z kontejneru, zastaralý se pravdivě označí
      // a hodnoty se nevymýšlejí.
      try {
        const cv = cockpitVpsView(db, new Date().toISOString());
        out.vps.cockpit = cv;
        if (cv.available && !cv.stale) {
          if (cv.cpu?.usedPercent != null)
            out.vps.cpu.usedPercent = cv.cpu.usedPercent;
          if (cv.cpu?.load1 != null) {
            out.vps.cpu.load1 = cv.cpu.load1;
            out.vps.cpu.load5 = cv.cpu.load5;
            out.vps.cpu.load15 = cv.cpu.load15;
            out.vps.cpu.cores = cv.cpu.cores;
          }
          if (cv.memory?.usedPercent != null)
            out.vps.memory = cv.memory;
          if (cv.disk?.usedPercent != null)
            out.vps.disk = [{ path: cv.disk.mount || "/",
              usedPercent: cv.disk.usedPercent,
              size: cv.disk.size, used: cv.disk.used,
              avail: cv.disk.avail }];
          if (cv.uptimeSeconds != null)
            out.vps.hostUptimeSeconds = cv.uptimeSeconds;
          out.vps.summary = { ...out.vps.summary,
            cpuUsedPercent: out.vps.cpu.usedPercent,
            load1: out.vps.cpu.load1,
            memoryUsedPercent: out.vps.memory.usedPercent,
            diskUsedPercent:
              out.vps.disk[0]?.usedPercent ?? null };
          out.vps.containers = { available: true,
            total: cv.containers.total,
            running: cv.containers.running,
            healthy: cv.containers.healthy };
        }
      } catch { /* most zatím bez snapshotu */ }
    }
  }
  const allowed = (section) =>
    sectionAllowed(db, auth, rbac, section);
  if (allowed("ai")) out.ai = aiView(db, rbac, auth);
  if (allowed("tasks")) out.tasks = tasksView(db, rbac, auth);
  if (allowed("inbox")) out.inbox = inboxView(db, rbac, auth);
  if (allowed("chat")) {
    const chat = chatView(db, auth);
    if (chat) out.chat = chat;
  }
  if (allowed("wiki")) out.wiki = wikiView(db);
  if (allowed("people")) out.people = peopleView(db, rbac);
  const features = allowed("features")
    ? featuresView(db, rbac, listFeatures) : null;
  if (allowed("projects")) {
    out.projects = projectsView(db, rbac, features);
  }
  if (allowed("support")) out.support = supportView(db, rbac);
  if (features) {
    // Interní rozpad per projekt do odpovědi nepatří.
    delete features.attentionByProject;
    out.features = features;
  }
  if (allowed("operations")) {
    out.operations = operationsSectionView(db);
  }
  if (allowed("audit")) out.audit = auditView(db, rbac, auth);
  if (allowed("mail")) {
    out.mail = mailView(db, await getOperations());
  }
  if (allowed("storage")) {
    out.storage = await storageView(storageList);
  }
  if (allowed("store")) out.store = storeView(db);
  if (allowed("overview")) out.overview = overviewView(out);
  // sections musí odpovídat skutečně vráceným sekcím.
  out.sections = Object.keys(SESSION_DASHBOARD_SECTIONS)
    .filter((s) => s in out);
  out.me.sections = out.sections;
  return out;
}
