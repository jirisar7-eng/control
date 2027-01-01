// Detailní RBAC Synthesis Controlu (Jiří 26. 12. 2026
// 13:38): v Controlu všechny funkce pro všechny role
// napříč projekty podle RBAC a skutečné potřeby; Jiří a
// Sofie detailně editují práva role i člověka, výjimka
// na člověka umí cokoliv přidat i konkrétně ubrat,
// deny vždy vítězí nad allow (role i výjimka), každá
// změna se audituje před/po s důvodem, brány dál drží
// Sofie (záznam brány nic sám neprovádí, viz brany.mjs).
//
// Vztah k dosavadnímu stavu (inventura 1.22.0):
// - admin účet člověka: jen project_scope all/restricted
//   + admin_project_access (project-admin.mjs);
// - agentní token: scopes + preset role AGENT_ROLES
//   (agent-tokens.mjs), colleague-rights jen Sofie;
// - dobrovolník: role + grant/revoke výjimky v backendu
//   Sama (proxy /v1/admin/volunteers/roles/*), ne tady;
// - schránka: mailbox_part_permissions (část lide/ai).
// Tenhle modul je nadstavba, nic z toho neruší ani
// tiše nepřepisuje: katalog oprávnění per funkce/projekt,
// editovatelné oprávnění rolí, přiřazení rolí subjektům
// a per-user allow/deny výjimky. Vynucení: deny výjimka
// blokuje centrálně admin API i agentní scope kontrolu
// (server.mjs), allow výjimka agentovi nahrazuje chybějící
// scope a člověku otevírá editor RBAC; tvrdé zákazy
// agent-policy (účty, tokeny, tajemství, brány…) allow
// výjimka nikdy nepřebíjí. Tajemství sem nepatří a
// důvod změny se na tajemství kontroluje.

import { AGENT_ROLES } from "./agent-tokens.mjs";

// key, český popisek, oblast, per-projekt?, brána?
const P = (key, labelCs, area, projectScoped, gate = false) =>
  ({ key, labelCs, area, projectScoped, gate });

export const PERMISSION_CATALOG = [
  P("control.read", "Čtení stavu Controlu", "Control", false),
  P("help.read", "Nápověda a pravidla", "Control", false),
  P("stats.read", "Statistiky", "Control", true),
  P("audit.read", "Čtení auditu", "Control", true),
  P("projects.read", "Čtení projektů", "Projekty", true),
  P("projects.write", "Úprava projektů a rozcestníku", "Projekty", true),
  P("projects.lifecycle", "Aktivace/pozastavení/skrytí projektu", "Projekty", true, true),
  P("features.read", "Čtení přepínačů funkcí", "Přepínače", true),
  P("features.write", "Úprava přepínačů funkcí", "Přepínače", true),
  P("features.sensitive", "Citlivé přepínače (SiD, sdílení, trezor…)", "Přepínače", true, true),
  P("content.read", "Čtení obsahu a menu", "Obsah", true),
  P("content.write", "Úprava obsahu a menu", "Obsah", true),
  P("content.publish", "Publikování obsahu", "Obsah", true, true),
  P("licences.read", "Čtení licencí", "Licence", true),
  P("licences.write", "Správa licencí a API klíčů projektu", "Licence", true),
  P("support.read", "Čtení podpory a ticketů", "Podpora", true),
  P("support.write", "Odpovídání v podpoře", "Podpora", true),
  P("wiki.read", "Čtení Wiki", "Wiki a úložiště", false),
  P("wiki.write", "Zápis do Wiki", "Wiki a úložiště", false),
  P("storage.read", "Čtení úložiště souborů", "Wiki a úložiště", false),
  P("storage.write", "Zápis do úložiště souborů", "Wiki a úložiště", false),
  P("messages.read", "Čtení schránky zpráv", "Schránka a pošta", false),
  P("messages.write", "Psaní do schránky zpráv", "Schránka a pošta", false),
  P("mailbox.parts", "Správa částí schránky (lidé/AI)", "Schránka a pošta", false, true),
  P("mail.read", "Čtení vlastní poštovní schránky", "Schránka a pošta", false),
  P("mail.send", "Odesílání z vlastní poštovní schránky", "Schránka a pošta", false),
  P("chat.read", "Čtení společného chatu", "Chat", false),
  P("chat.write", "Psaní do společného chatu", "Chat", false),
  P("chat.manage", "Správa přístupu do chatu", "Chat", false, true),
  P("operations.read", "Čtení provozu a stavu VPS", "Provoz", false),
  P("operations.write", "Provozní zápisy (fronta, úkoly, Motor)", "Provoz", true),
  P("people.read", "Čtení lidí, profilů a rolí", "Lidé a přístupy", false),
  P("people.manage", "Správa účtů a pozvánek lidí", "Lidé a přístupy", false, true),
  P("tokens.manage", "Správa agentních tokenů a onboardingu", "Lidé a přístupy", false, true),
  P("rbac.read", "Čtení katalogu a práv RBAC", "Lidé a přístupy", false),
  P("rbac.manage", "Editor práv rolí i lidí (výjimky)", "Lidé a přístupy", false, true),
  P("sid.read", "Čtení Synthesis ID účtů", "Synthesis ID", false),
  P("sid.manage", "Správa Synthesis ID (slučování, klíče)", "Synthesis ID", false, true),
  P("gates.read", "Čtení bran rozhodnutí", "Brány a trezor", true),
  P("gates.decide", "Rozhodování bran (jen člověk, záznam)", "Brány a trezor", false, true),
  P("vault.write", "Zápis do trezoru (Sofie jen zapisuje)", "Brány a trezor", false, true),
  P("vault.read", "Čtení hodnot trezoru (jen majitel)", "Brány a trezor", false, true),
  P("store.read", "Čtení katalogu aplikací", "Katalog aplikací", false),
  P("store.write", "Příprava vydání v katalogu", "Katalog aplikací", false),
  P("store.approve", "Schválení a vydání v katalogu", "Katalog aplikací", false, true),
];
export const PERMISSION_BY_KEY = Object.fromEntries(
  PERMISSION_CATALOG.map((p) => [p.key, p]));

// Kritická oprávnění: deny na chráněný subjekt (majitel,
// hlavní AI) server odmítne, jinak by šlo zamknout
// editor práv i brány všem.
export const CRITICAL_PERMISSIONS = new Set([
  "rbac.manage", "gates.decide", "vault.read",
]);

// Agentní scope -> oprávnění katalogu (allow výjimka
// oprávnění nahrazuje scope, deny ho blokuje).
export const SCOPE_PERMISSION = {
  "control:read": "control.read",
  "licences:read": "licences.read",
  "support:read": "support.read",
  "content:read": "content.read",
  "audit:read": "audit.read",
  "help:read": "help.read",
  "messages:read": "messages.read",
  "messages:write": "messages.write",
  "mail:read": "mail.read",
  "mail:send": "mail.send",
  "projects:write": "projects.write",
  "features:write": "features.write",
  "content:write": "content.write",
  "licences:write": "licences.write",
  "support:write": "support.write",
  "operations:write": "operations.write",
  "wiki:read": "wiki.read",
  "wiki:write": "wiki.write",
  "storage:read": "storage.read",
  "storage:write": "storage.write",
};
export const PERMISSION_SCOPE = Object.fromEntries(
  Object.entries(SCOPE_PERMISSION).map(([s, p]) => [p, s]));

// Role katalogu: dosavadní AGENT_ROLES + lidské role.
// Výchozí oprávnění role se seedují z presetů scopes;
// editor je pak může měnit, seed úpravy nepřepíše.
const ALL_KEYS = PERMISSION_CATALOG.map((p) => p.key);
export const RBAC_ROLES = [
  { id: "majitel", label: "Majitel (Jiří)",
    description: "Vše včetně čtení trezoru a rozhodování bran.",
    permissions: ALL_KEYS },
  { id: "neomezeny-admin", label: "Neomezený administrátor (člověk)",
    description: "Vše kromě čtení hodnot trezoru; brány rozhoduje jako člověk.",
    permissions: ALL_KEYS.filter((k) => k !== "vault.read") },
  { id: "omezeny-admin", label: "Omezený administrátor projektu",
    description: "Čtení a zápis jen přiřazených projektů; žádné brány, tokeny ani editor práv.",
    permissions: ["control.read", "help.read", "stats.read",
      "audit.read", "projects.read", "features.read",
      "features.write", "content.read", "content.write",
      "licences.read", "support.read", "support.write",
      "messages.read", "messages.write", "people.read",
      "rbac.read", "gates.read"] },
  ...AGENT_ROLES.map((r) => ({
    id: r.id, label: r.label, description: r.description,
    permissions: [...new Set(r.scopes.flatMap((s) =>
      s === "admin:write"
        ? ["projects.write", "features.write", "content.write",
           "licences.write", "support.write", "operations.write"]
        : SCOPE_PERMISSION[s] ? [SCOPE_PERMISSION[s]] : []))],
  })),
];
export const RBAC_ROLE_BY_ID = Object.fromEntries(
  RBAC_ROLES.map((r) => [r.id, r]));

export const SUBJECT_KINDS = ["admin", "agent", "volunteer", "sid"];
const SUBJECT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._@-]{0,127}$/;
const PROJECT_ID_RE = /^[A-Z][A-Z0-9_-]{1,63}$/;
const SECRET_LIKE =
  /(bearer\s+[A-Za-z0-9._-]{12,}|-----BEGIN [A-Z ]*PRIVATE KEY|syn_(agent|prod|test)_[A-Za-z0-9_-]{8,}|(heslo|password|secret|token|api[_-]?key)\s*[:=]\s*\S{6,})/i;

export function ensureRbacTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS rbac_role_permissions (
      role_id TEXT NOT NULL,
      permission_key TEXT NOT NULL,
      project_id TEXT NOT NULL DEFAULT '',
      effect TEXT NOT NULL CHECK (effect IN ('allow','deny')),
      updated_by TEXT, reason TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      PRIMARY KEY (role_id, permission_key, project_id)
    );
    CREATE TABLE IF NOT EXISTS rbac_user_roles (
      subject_kind TEXT NOT NULL, subject_id TEXT NOT NULL,
      role_id TEXT NOT NULL,
      project_id TEXT NOT NULL DEFAULT '',
      granted_by TEXT, reason TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      PRIMARY KEY (subject_kind, subject_id, role_id, project_id)
    );
    CREATE TABLE IF NOT EXISTS rbac_exceptions (
      subject_kind TEXT NOT NULL, subject_id TEXT NOT NULL,
      permission_key TEXT NOT NULL,
      project_id TEXT NOT NULL DEFAULT '',
      effect TEXT NOT NULL CHECK (effect IN ('allow','deny')),
      reason TEXT NOT NULL DEFAULT '',
      expires_at TEXT,
      created_by TEXT, created_at TEXT NOT NULL,
      PRIMARY KEY (subject_kind, subject_id, permission_key, project_id)
    );
    CREATE TABLE IF NOT EXISTS rbac_changes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor TEXT NOT NULL, action TEXT NOT NULL,
      subject_kind TEXT, subject_id TEXT, role_id TEXT,
      permission_key TEXT, project_id TEXT NOT NULL DEFAULT '',
      effect TEXT, before_json TEXT NOT NULL DEFAULT 'null',
      after_json TEXT NOT NULL DEFAULT 'null',
      reason TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_rbac_changes_id
      ON rbac_changes(id DESC);
    CREATE INDEX IF NOT EXISTS idx_rbac_exceptions_subject
      ON rbac_exceptions(subject_kind, subject_id);
  `);
  // Seed výchozích práv rolí jen pro roli bez záznamů:
  // pozdější úpravy editoru seed nikdy nepřepíše.
  const ts = new Date().toISOString();
  const has = db.prepare(
    "SELECT COUNT(*) AS c FROM rbac_role_permissions WHERE role_id = ?");
  const ins = db.prepare(
    `INSERT OR IGNORE INTO rbac_role_permissions
       (role_id, permission_key, project_id, effect,
        updated_by, reason, updated_at)
     VALUES (?, ?, '', 'allow', 'system-seed', 'výchozí preset role', ?)`);
  for (const role of RBAC_ROLES) {
    if (Number(has.get(role.id).c) > 0) continue;
    for (const key of role.permissions) ins.run(role.id, key, ts);
  }
}

function cleanReason(value) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (text.length < 3 || text.length > 500) return null;
  if (SECRET_LIKE.test(text)) return null;
  return text;
}

// Validace společného vstupu editoru. Vrací {error} nebo
// normalizovaná pole. projectId '' = globálně/všechny
// projekty; u neprojektového oprávnění jiná hodnota nejde.
export function validateRbacInput(body, { needSubject = true,
  needPermission = true, needRole = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const out = {};
  if (needSubject) {
    if (!SUBJECT_KINDS.includes(body.subjectKind) ||
        typeof body.subjectId !== "string" ||
        !SUBJECT_ID_RE.test(body.subjectId.trim())) {
      return { error: "invalid_subject" };
    }
    out.subjectKind = body.subjectKind;
    out.subjectId = body.subjectId.trim();
  }
  if (needPermission) {
    const perm = PERMISSION_BY_KEY[body.permission];
    if (!perm) return { error: "invalid_permission" };
    out.permission = perm.key;
    out.perm = perm;
  }
  if (needRole) {
    if (!RBAC_ROLE_BY_ID[body.roleId]) {
      return { error: "invalid_role" };
    }
    out.roleId = body.roleId;
  }
  const projectId = body.projectId == null ? "" : body.projectId;
  if (typeof projectId !== "string" ||
      (projectId !== "" && !PROJECT_ID_RE.test(projectId))) {
    return { error: "invalid_project" };
  }
  if (out.perm && !out.perm.projectScoped && projectId !== "") {
    return { error: "permission_not_project_scoped" };
  }
  out.projectId = projectId;
  const reason = cleanReason(body.reason);
  if (!reason) return { error: "reason_required" };
  out.reason = reason;
  if (body.expiresAt != null && body.expiresAt !== "") {
    const t = Date.parse(body.expiresAt);
    if (!Number.isFinite(t) || t <= Date.now()) {
      return { error: "invalid_expiry" };
    }
    out.expiresAt = new Date(t).toISOString();
  } else out.expiresAt = null;
  return out;
}

function recordChange(db, actor, action, fields) {
  db.prepare(
    `INSERT INTO rbac_changes
       (actor, action, subject_kind, subject_id, role_id,
        permission_key, project_id, effect, before_json,
        after_json, reason, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(actor, action, fields.subjectKind ?? null,
    fields.subjectId ?? null, fields.roleId ?? null,
    fields.permission ?? null, fields.projectId ?? "",
    fields.effect ?? null,
    JSON.stringify(fields.before ?? null),
    JSON.stringify(fields.after ?? null),
    fields.reason ?? "", new Date().toISOString());
}

const exceptionView = (r) => r ? {
  subjectKind: r.subject_kind, subjectId: r.subject_id,
  permission: r.permission_key, projectId: r.project_id,
  effect: r.effect, reason: r.reason,
  expiresAt: r.expires_at, createdBy: r.created_by,
  createdAt: r.created_at,
} : null;

// Nastaví/zruší (effect reset) výjimku člověka. Deny na
// kritické oprávnění chráněného subjektu odmítne.
export function setException(db, actor, input, { protectedSubject = false } = {}) {
  ensureRbacTables(db);
  const { subjectKind, subjectId, permission, projectId,
    reason, expiresAt } = input;
  const effect = input.effect;
  if (!["allow", "deny", "reset"].includes(effect)) {
    return { error: "invalid_effect" };
  }
  if (effect === "deny" && protectedSubject &&
      CRITICAL_PERMISSIONS.has(permission)) {
    return { error: "protected_subject_critical_deny" };
  }
  const before = exceptionView(db.prepare(
    `SELECT * FROM rbac_exceptions WHERE subject_kind = ?
       AND subject_id = ? AND permission_key = ? AND project_id = ?`,
  ).get(subjectKind, subjectId, permission, projectId));
  let after = null;
  if (effect === "reset") {
    db.prepare(
      `DELETE FROM rbac_exceptions WHERE subject_kind = ?
         AND subject_id = ? AND permission_key = ? AND project_id = ?`,
    ).run(subjectKind, subjectId, permission, projectId);
  } else {
    db.prepare(
      `INSERT INTO rbac_exceptions
         (subject_kind, subject_id, permission_key, project_id,
          effect, reason, expires_at, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(subject_kind, subject_id, permission_key, project_id)
       DO UPDATE SET effect = excluded.effect,
         reason = excluded.reason,
         expires_at = excluded.expires_at,
         created_by = excluded.created_by,
         created_at = excluded.created_at`,
    ).run(subjectKind, subjectId, permission, projectId, effect,
      reason, expiresAt ?? null, actor, new Date().toISOString());
    after = exceptionView(db.prepare(
      `SELECT * FROM rbac_exceptions WHERE subject_kind = ?
         AND subject_id = ? AND permission_key = ? AND project_id = ?`,
    ).get(subjectKind, subjectId, permission, projectId));
  }
  recordChange(db, actor, "exception_set",
    { subjectKind, subjectId, permission, projectId,
      effect, before, after, reason });
  return { before, after };
}

export function setRolePermission(db, actor, input) {
  ensureRbacTables(db);
  const { roleId, permission, projectId, reason } = input;
  const effect = input.effect;
  if (!["allow", "deny", "reset"].includes(effect)) {
    return { error: "invalid_effect" };
  }
  // Majiteli editor práva neubere: jinak by šlo zamknout
  // celý Control jedním kliknutím.
  if (roleId === "majitel" && effect !== "allow") {
    return { error: "owner_role_immutable" };
  }
  const row = db.prepare(
    `SELECT effect FROM rbac_role_permissions
      WHERE role_id = ? AND permission_key = ? AND project_id = ?`,
  ).get(roleId, permission, projectId);
  const before = row ? { effect: row.effect } : null;
  if (effect === "reset") {
    db.prepare(
      `DELETE FROM rbac_role_permissions WHERE role_id = ?
         AND permission_key = ? AND project_id = ?`,
    ).run(roleId, permission, projectId);
  } else {
    db.prepare(
      `INSERT INTO rbac_role_permissions
         (role_id, permission_key, project_id, effect,
          updated_by, reason, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(role_id, permission_key, project_id)
       DO UPDATE SET effect = excluded.effect,
         updated_by = excluded.updated_by,
         reason = excluded.reason,
         updated_at = excluded.updated_at`,
    ).run(roleId, permission, projectId, effect, actor,
      reason, new Date().toISOString());
  }
  const after = effect === "reset" ? null : { effect };
  recordChange(db, actor, "role_permission_set",
    { roleId, permission, projectId, effect, before, after, reason });
  return { before, after };
}

export function setUserRole(db, actor, input) {
  ensureRbacTables(db);
  const { subjectKind, subjectId, roleId, projectId, reason } = input;
  const assign = input.assign === true;
  const row = db.prepare(
    `SELECT * FROM rbac_user_roles WHERE subject_kind = ?
       AND subject_id = ? AND role_id = ? AND project_id = ?`,
  ).get(subjectKind, subjectId, roleId, projectId);
  const before = row ? { assigned: true } : null;
  if (assign) {
    db.prepare(
      `INSERT OR IGNORE INTO rbac_user_roles
         (subject_kind, subject_id, role_id, project_id,
          granted_by, reason, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(subjectKind, subjectId, roleId, projectId, actor,
      reason, new Date().toISOString());
  } else {
    db.prepare(
      `DELETE FROM rbac_user_roles WHERE subject_kind = ?
         AND subject_id = ? AND role_id = ? AND project_id = ?`,
    ).run(subjectKind, subjectId, roleId, projectId);
  }
  const after = assign ? { assigned: true } : null;
  recordChange(db, actor, assign ? "user_role_assigned" : "user_role_removed",
    { subjectKind, subjectId, roleId, projectId,
      effect: assign ? "allow" : "reset", before, after, reason });
  return { before, after };
}

// Efektivní rozhodnutí s vysvětlením. Pořadí: jakýkoli
// platný deny (výjimka člověka i role, globální i
// projektový) vítězí nad každým allow; pak allow
// výjimka; pak allow role; jinak zamítnuto. baseAllow
// = dosavadní cesta (scope tokenu / all admin), kterou
// deny výjimka přebije, ale absence záznamu nemění.
export function effectivePermission(db, { subjectKind, subjectId,
  permission, projectId = "", baseAllow = false, baseRoles = [] } = {}) {
  ensureRbacTables(db);
  const now = new Date().toISOString();
  const sources = [];
  const exceptions = db.prepare(
    `SELECT * FROM rbac_exceptions WHERE subject_kind = ?
       AND subject_id = ? AND permission_key = ?
       AND project_id IN ('', ?)`,
  ).all(subjectKind, String(subjectId), permission, projectId)
    .filter((r) => !r.expires_at || r.expires_at > now);
  for (const r of exceptions) {
    sources.push({ from: "exception", effect: r.effect,
      projectId: r.project_id, reason: r.reason });
  }
  const assigned = db.prepare(
    `SELECT role_id, project_id FROM rbac_user_roles
      WHERE subject_kind = ? AND subject_id = ?
        AND project_id IN ('', ?)`,
  ).all(subjectKind, String(subjectId), projectId)
    .map((r) => r.role_id);
  const roleIds = [...new Set([...baseRoles, ...assigned])];
  for (const roleId of roleIds) {
    const rows = db.prepare(
      `SELECT effect, project_id FROM rbac_role_permissions
        WHERE role_id = ? AND permission_key = ?
          AND project_id IN ('', ?)`,
    ).all(roleId, permission, projectId);
    for (const r of rows) {
      sources.push({ from: "role", roleId, effect: r.effect,
        projectId: r.project_id });
    }
  }
  if (baseAllow) sources.push({ from: "base", effect: "allow" });
  const denied = sources.some((s) => s.effect === "deny");
  const allowed = !denied && sources.some((s) => s.effect === "allow");
  return { allowed, denied, permission, projectId,
    subjectKind, subjectId: String(subjectId), roleIds, sources,
    rule: denied ? "deny_wins"
      : allowed ? "allow" : "no_allow" };
}

// Rychlá kontrola jen výjimek (centrální vynucení):
// explicitní deny / allow bez rolí a base cesty.
export function exceptionEffect(db, subjectKind, subjectId,
  permission, projectId = "") {
  ensureRbacTables(db);
  const now = new Date().toISOString();
  const rows = db.prepare(
    `SELECT effect, expires_at FROM rbac_exceptions
      WHERE subject_kind = ? AND subject_id = ?
        AND permission_key = ? AND project_id IN ('', ?)`,
  ).all(subjectKind, String(subjectId), permission, projectId)
    .filter((r) => !r.expires_at || r.expires_at > now);
  if (rows.some((r) => r.effect === "deny")) return "deny";
  if (rows.some((r) => r.effect === "allow")) return "allow";
  return null;
}

export function rbacCatalogView(db) {
  ensureRbacTables(db);
  const rolePerms = db.prepare(
    `SELECT role_id, permission_key, project_id, effect
       FROM rbac_role_permissions ORDER BY role_id, permission_key`,
  ).all();
  return {
    permissions: PERMISSION_CATALOG,
    roles: RBAC_ROLES.map((r) => ({
      id: r.id, label: r.label, description: r.description,
      permissions: rolePerms.filter((x) => x.role_id === r.id)
        .map((x) => ({ permission: x.permission_key,
          projectId: x.project_id, effect: x.effect })),
    })),
    rule: "deny_wins",
  };
}

export function listExceptions(db, subjectKind, subjectId) {
  ensureRbacTables(db);
  return db.prepare(
    `SELECT * FROM rbac_exceptions WHERE subject_kind = ?
       AND subject_id = ? ORDER BY permission_key, project_id`,
  ).all(subjectKind, String(subjectId)).map(exceptionView);
}

export function listUserRoles(db, subjectKind, subjectId) {
  ensureRbacTables(db);
  return db.prepare(
    `SELECT role_id, project_id, granted_by, reason, created_at
       FROM rbac_user_roles WHERE subject_kind = ? AND subject_id = ?
      ORDER BY role_id, project_id`,
  ).all(subjectKind, String(subjectId)).map((r) => ({
    roleId: r.role_id, projectId: r.project_id,
    grantedBy: r.granted_by, reason: r.reason,
    createdAt: r.created_at }));
}

export function listRbacChanges(db, { limit = 50, offset = 0 } = {}) {
  ensureRbacTables(db);
  const total = Number(db.prepare(
    "SELECT COUNT(*) AS c FROM rbac_changes").get().c);
  const rows = db.prepare(
    "SELECT * FROM rbac_changes ORDER BY id DESC LIMIT ? OFFSET ?",
  ).all(limit, offset);
  return { total, limit, offset,
    hasMore: offset + rows.length < total,
    nextOffset: offset + rows.length < total
      ? offset + rows.length : null,
    changes: rows.map((r) => ({
      id: Number(r.id), actor: r.actor, action: r.action,
      subjectKind: r.subject_kind, subjectId: r.subject_id,
      roleId: r.role_id, permission: r.permission_key,
      projectId: r.project_id, effect: r.effect,
      before: JSON.parse(r.before_json || "null"),
      after: JSON.parse(r.after_json || "null"),
      reason: r.reason, createdAt: r.created_at })) };
}
