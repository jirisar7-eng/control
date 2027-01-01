// Seznam uživatelů pro agentní tokeny (1.21.1):
// GET /v1/agent/users se scopem messages:read vrací
// sjednocený adresář celého Synthesis — admin účty,
// SiD účty, dobrovolníky z Controlu i AI kolegy
// s agentním tokenem. Propojené účty téže osoby
// (admin + SiD přes control_admin_user_id / e-mail /
// ověřený alias, dobrovolník a jeho token, AI kolega
// a jeho týmový účet) se sloučí do jednoho záznamu.
//
// Soukromí (stejné pravidlo jako adresář kolegů
// 1.20.32): ven jde jen veřejné jméno (jméno
// konektoru AI kolegy / dobrovolníka, majitel Jiří),
// druh (ai/člověk), role, oprávnění a scopes,
// projekty a stav. E-mail kolegové nezveřejňují,
// proto tu žádný e-mail není; neveřejné jméno osoby
// (person_name) vidí dál jen neomezený správce.
// Tokeny, prefixy, hashe hesel ani jiná tajemství
// se vůbec nenačítají — dotazy vybírají jen sloupce
// potřebné pro sloučení a veřejný pohled.
//
// Profil (1.21.1): GET /v1/agent/users/{jméno|id}
// otevře detail téhož záznamu — veřejné údaje a údaje
// povolené ke čtení AI (zobrazované jméno týmu,
// specializace, popis rolí, oprávnění česky, projekty
// jménem, přístup do společného chatu, schopnosti bez
// detailu, poslední aktivita tokenu). Nikdy e-mail,
// soukromé jméno osoby, hodnota/prefix tokenu, hash,
// licence ani pseudonym.
import {
  agentRoleById, agentTokenProjects, agentTokenScopes,
} from "./agent-tokens.mjs";
import { isOwnerEmail } from "./team-login.mjs";
import { PEOPLE } from "./ai-stats.mjs";
import { SCOPE_LABELS_CS } from "./agent-messages.mjs";
import { CHAT_DESIGNATED } from "./chat.mjs";
import { PERSONY } from "./persony.mjs";

const ROLE_LABELS = {
  majitel: "Majitel",
  admin: "Správce (všechny projekty)",
  "admin-omezeny": "Správce vybraných projektů",
  "clen-tymu": "Člen týmu",
  dobrovolnik: "Dobrovolník",
  "uzivatel-sid": "Uživatel Synthesis ID",
  dispecer: "Autonomní dispečer",
};
// Pořadí pro primární roli sloučeného záznamu.
const ROLE_PRIORITY = [
  "majitel", "hlavni-ai", "admin", "zastupkyne-sofie",
  "druha-kolegyne",
  "admin-omezeny", "spravce-projektu", "clen-tymu",
  "clen-obsah", "clen-provoz", "tester-zarizeni",
  "dobrovolnik-podpora", "dobrovolnik-cteni",
  "dobrovolnik", "uzivatel-sid",
];
const STATUS_PRIORITY = [
  "active", "pending", "disabled", "expired",
  "revoked", "rejected",
];

function tableExists(db, name) {
  try {
    return Boolean(db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
    ).get(name));
  } catch { return false; }
}
function columnsOf(db, name) {
  try {
    return new Set(db.prepare(`PRAGMA table_info(${name})`)
      .all().map((r) => r.name));
  } catch { return new Set(); }
}
function parseIds(json) {
  try {
    const ids = JSON.parse(json || "[]");
    return Array.isArray(ids)
      ? ids.filter((p) => typeof p === "string") : [];
  } catch { return []; }
}
const normEmail = (v) => typeof v === "string"
  ? v.trim().toLowerCase() : "";

const SOURCE_LABELS = {
  admin: "Administrace Controlu",
  sid: "Synthesis ID",
  dobrovolnik: "Dobrovolník / člen týmu",
  "agent-token": "Agentní přístup",
  system: "Systém Synthesis",
};
const EXTRA_PERMISSION_LABELS = {
  "administrace-vsech-projektu":
    "administrace všech projektů",
  "administrace-vybranych-projektu":
    "administrace vybraných projektů",
  "ucet-sid": "účet Synthesis ID",
  "testovaci-ucet": "testovací účet",
  "licence-clena-tymu": "licence člena týmu",
  "licence-dobrovolnika": "licence dobrovolníka",
  "wiki:read": "čtení Wiki", "wiki:write": "zápis do Wiki",
  "storage:read": "čtení úložiště",
  "storage:write": "zápis do úložiště",
  "chat:read": "čtení společného chatu",
  "chat:write": "psaní do společného chatu",
  "support:write": "odpovědi v podpoře",
  "operations:write": "zápis provozu",
  "features:write": "zápis přepínačů funkcí",
  "content:write": "zápis obsahu",
  "licences:write": "zápis licencí",
  "projects:write": "zápis projektů",
};
const ROLE_DESCRIPTIONS = {
  majitel: "Majitel Synthesis, neomezený správce.",
  admin: "Správa všech projektů v Controlu.",
  "admin-omezeny": "Správa jen vybraných projektů.",
  "clen-tymu": "Člen týmu Synthesis.",
  dobrovolnik: "Dobrovolník Synthesis.",
  "uzivatel-sid": "Běžný účet Synthesis ID.",
  dispecer: "Řadí, přiřazuje a hlídá úkoly; nemá vlastní token ani práva navíc.",
};
export const normalizeProfileQuery = (v) =>
  String(v ?? "").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim().replace(/\s+/g, " ");

export function buildAgentUsers(db, { now = new Date(),
  allProjectIds = [], projectNames = {},
  detail = false, viewerConnectorName = null } = {}) {
  const nowMs = now instanceof Date ? now.getTime()
    : Date.parse(now);
  const entries = [];
  const byEmail = new Map();
  const byAdminId = new Map();
  const byVolunteerSubject = new Map();

  const newEntry = (id, kind) => {
    const e = {
      id, kind, name: null, owner: false,
      roles: new Set(), scopes: new Set(),
      permissions: new Set(), projects: new Set(),
      allProjects: false, statuses: new Set(),
      sources: new Set(), emails: new Set(),
      connectorNames: new Set(), clientLabels: new Set(),
      tokenIds: new Set(), lastUsedAt: null,
      chatAccess: null, volunteer: null,
    };
    entries.push(e);
    return e;
  };
  const linkEmail = (e, email) => {
    const m = normEmail(email);
    if (!m) return;
    e.emails.add(m);
    if (!byEmail.has(m)) byEmail.set(m, e);
  };
  // Sloučí b do a (a zůstává primární záznam).
  const absorb = (a, b) => {
    if (a === b) return a;
    a.name ??= b.name;
    a.owner ||= b.owner;
    for (const k of ["roles", "scopes", "permissions",
      "projects", "statuses", "sources", "connectorNames",
      "clientLabels", "tokenIds"]) {
      for (const v of b[k]) a[k].add(v);
    }
    a.allProjects ||= b.allProjects;
    a.chatAccess ??= b.chatAccess;
    a.volunteer ??= b.volunteer;
    if (b.lastUsedAt && (!a.lastUsedAt ||
        b.lastUsedAt > a.lastUsedAt)) {
      a.lastUsedAt = b.lastUsedAt;
    }
    for (const m of b.emails) {
      a.emails.add(m);
      byEmail.set(m, a);
    }
    for (const map of [byAdminId, byVolunteerSubject]) {
      for (const [k, v] of map) if (v === b) map.set(k, a);
    }
    entries.splice(entries.indexOf(b), 1);
    return a;
  };

  // 1) Admin účty Controlu.
  if (tableExists(db, "admin_users")) {
    const cols = columnsOf(db, "admin_users");
    const scopeCol = cols.has("project_scope")
      ? "project_scope" : "'all' AS project_scope";
    const access = new Map();
    if (tableExists(db, "admin_project_access")) {
      for (const r of db.prepare(
        `SELECT user_id, product_id FROM admin_project_access
          ORDER BY product_id`).all()) {
        if (!access.has(r.user_id)) access.set(r.user_id, []);
        access.get(r.user_id).push(r.product_id);
      }
    }
    for (const r of db.prepare(
      `SELECT id, email, ${scopeCol} FROM admin_users
        ORDER BY id ASC`).all()) {
      const e = newEntry(`admin:${r.id}`, "clovek");
      e.sources.add("admin");
      e.statuses.add("active");
      linkEmail(e, r.email);
      byAdminId.set(Number(r.id), e);
      if (isOwnerEmail(r.email)) {
        e.owner = true;
        e.name = "Jiří";
        e.roles.add("majitel");
      }
      if (r.project_scope === "restricted") {
        e.roles.add("admin-omezeny");
        e.permissions.add("administrace-vybranych-projektu");
        for (const p of access.get(r.id) ?? []) {
          e.projects.add(p);
        }
      } else {
        e.roles.add("admin");
        e.permissions.add("administrace-vsech-projektu");
        e.allProjects = true;
      }
    }
  }

  // 2) SiD účty; propojené s adminem se sloučí.
  if (tableExists(db, "synthesis_accounts")) {
    const cols = columnsOf(db, "synthesis_accounts");
    const opt = (name, fallback) => cols.has(name)
      ? name : `${fallback} AS ${name}`;
    const aliases = new Map();
    if (tableExists(db, "synthesis_account_aliases")) {
      for (const r of db.prepare(
        `SELECT account_id, email FROM synthesis_account_aliases
          WHERE verified_at IS NOT NULL`).all()) {
        if (!aliases.has(r.account_id)) {
          aliases.set(r.account_id, []);
        }
        aliases.get(r.account_id).push(r.email);
      }
    }
    const connections = new Map();
    if (tableExists(db, "synthesis_project_connections")) {
      for (const r of db.prepare(
        `SELECT account_id, product_id
           FROM synthesis_project_connections
          ORDER BY product_id`).all()) {
        if (!connections.has(r.account_id)) {
          connections.set(r.account_id, []);
        }
        connections.get(r.account_id).push(r.product_id);
      }
    }
    for (const r of db.prepare(
      `SELECT id, email, status,
              ${opt("control_admin_user_id", "NULL")},
              ${opt("merged_into", "NULL")},
              ${opt("is_test", "0")}
         FROM synthesis_accounts ORDER BY created_at ASC, id ASC`,
    ).all()) {
      // Sloučený účet je jen alias primárního, ne další
      // uživatel.
      if (r.merged_into) continue;
      let e = (r.control_admin_user_id != null
        ? byAdminId.get(Number(r.control_admin_user_id))
        : null)
        ?? byEmail.get(normEmail(r.email))
        ?? (aliases.get(r.id) ?? [])
          .map((m) => byEmail.get(normEmail(m))).find(Boolean)
        ?? null;
      if (!e) e = newEntry(`sid:${r.id}`, "clovek");
      e.sources.add("sid");
      e.roles.add("uzivatel-sid");
      e.permissions.add("ucet-sid");
      if (r.is_test) e.permissions.add("testovaci-ucet");
      e.statuses.add(r.status === "disabled"
        ? "disabled" : "active");
      if (isOwnerEmail(r.email) ||
          (aliases.get(r.id) ?? []).some(isOwnerEmail)) {
        e.owner = true;
        e.name ??= "Jiří";
        e.roles.add("majitel");
      }
      linkEmail(e, r.email);
      for (const m of aliases.get(r.id) ?? []) linkEmail(e, m);
      for (const p of connections.get(r.id) ?? []) {
        e.projects.add(p);
      }
    }
  }

  // 3) Dobrovolníci / členové týmu registrovaní v Controlu.
  if (tableExists(db, "control_volunteers")) {
    for (const r of db.prepare(
      `SELECT id, kind, email, status, licence_type,
              licence_status, licence_projects_json,
              ${columnsOf(db, "control_volunteers")
                .has("questionnaire_json")
                ? "questionnaire_json" : "NULL AS questionnaire_json"}
         FROM control_volunteers ORDER BY id ASC`).all()) {
      let e = byEmail.get(normEmail(r.email)) ?? null;
      if (!e) e = newEntry(`dobrovolnik:${r.id}`, "clovek");
      e.sources.add("dobrovolnik");
      e.roles.add(r.kind === "team" ||
          r.licence_type === "team"
        ? "clen-tymu" : "dobrovolnik");
      e.permissions.add(r.licence_type === "team"
        ? "licence-clena-tymu" : "licence-dobrovolnika");
      e.statuses.add(r.status === "approved"
        ? (r.licence_status === "revoked"
          ? "revoked" : "active")
        : r.status);
      linkEmail(e, r.email);
      for (const p of parseIds(r.licence_projects_json)) {
        e.projects.add(p);
      }
      // Dotazník patří k osobě/ID: jeden profil napříč
      // Synthesis, do sjednoceného profilu jde shrnutí
      // (projekty, dovednosti, čas), celé odpovědi jen správce.
      let q = null;
      try { q = JSON.parse(r.questionnaire_json || "null"); }
      catch { q = null; }
      e.volunteer = { id: Number(r.id),
        questionnaireProjects: Array.isArray(q?.projects)
          ? q.projects : [],
        skills: Array.isArray(q?.skills) ? q.skills : [],
        hoursPerWeek: q?.hoursPerWeek ?? null };
      for (const p of e.volunteer.questionnaireProjects) {
        e.projects.add(p);
      }
    }
  }

  // 4) Agentní tokeny: AI kolegové a tokeny dobrovolníků.
  // Více tokenů téhož konektoru = jeden záznam, scopes
  // a projekty se sjednotí, stav rozhodne nejživější.
  if (tableExists(db, "agent_tokens")) {
    const cols = columnsOf(db, "agent_tokens");
    const roleCol = cols.has("role") ? "role" : "NULL AS role";
    const clientCol = cols.has("client_label")
      ? "client_label" : "NULL AS client_label";
    const usedCol = cols.has("last_used_at")
      ? "last_used_at" : "NULL AS last_used_at";
    const aiByName = new Map();
    for (const r of db.prepare(
      `SELECT id, name, subject_type, subject_id,
              subject_email, scopes_json, project_scope,
              project_ids_json, expires_at, revoked_at,
              ${roleCol}, ${clientCol}, ${usedCol}
         FROM agent_tokens ORDER BY id ASC`).all()) {
      const status = r.revoked_at ? "revoked"
        : Date.parse(r.expires_at) <= nowMs ? "expired"
        : "active";
      let e;
      if (r.subject_type === "volunteer") {
        e = (r.subject_id != null
          ? byVolunteerSubject.get(String(r.subject_id))
          : null)
          ?? byEmail.get(normEmail(r.subject_email))
          ?? null;
        if (!e) {
          e = newEntry(`dobrovolnik-token:${r.id}`, "clovek");
        }
        if (r.subject_id != null) {
          byVolunteerSubject.set(String(r.subject_id), e);
        }
        e.sources.add("agent-token");
        // Jméno konektoru je veřejné (adresář kolegů),
        // neveřejné jméno osoby se nikdy neukazuje.
        e.name ??= r.name || null;
      } else {
        e = aiByName.get(r.name) ?? null;
        if (!e) {
          e = newEntry(`ai:${r.name}`, "ai");
          e.name = r.name || null;
          aiByName.set(r.name, e);
        }
        e.sources.add("agent-token");
        // Týmový účet AI kolegy (admin/SiD pod jeho
        // e-mailem) patří témuž záznamu, druh zůstává ai.
        const linked = byEmail.get(normEmail(r.subject_email));
        if (linked && linked !== e && !linked.owner) {
          absorb(e, linked);
        }
      }
      const role = agentRoleById(r.role);
      if (role) e.roles.add(role.id);
      if (r.name) e.connectorNames.add(r.name);
      if (r.client_label) e.clientLabels.add(r.client_label);
      e.tokenIds.add(Number(r.id));
      if (r.last_used_at && (!e.lastUsedAt ||
          r.last_used_at > e.lastUsedAt)) {
        e.lastUsedAt = r.last_used_at;
      }
      for (const s of agentTokenScopes(r)) e.scopes.add(s);
      if (r.project_scope === "all" &&
          r.subject_type !== "volunteer") {
        e.allProjects = true;
      } else {
        for (const p of agentTokenProjects(r)) {
          e.projects.add(p);
        }
      }
      e.statuses.add(status);
      linkEmail(e, r.subject_email);
    }
  }

  // Přístup do společného chatu (jen určení Jiřím):
  // páruje se interně přes e-mail, ven jde jen ano/ne,
  // role a čtení/psaní — nikdy e-mail ani jméno z tabulky.
  {
    let rows = [];
    if (tableExists(db, "chat_access")) {
      rows = db.prepare(
        `SELECT email, role, can_read, can_write
           FROM chat_access WHERE revoked_at IS NULL`).all()
        .map((r) => ({ email: r.email, role: r.role,
          canRead: Boolean(r.can_read),
          canWrite: Boolean(r.can_write) }));
    } else {
      rows = CHAT_DESIGNATED.map(([email, , role]) =>
        ({ email, role, canRead: true, canWrite: true }));
    }
    for (const r of rows) {
      const e = byEmail.get(normEmail(r.email));
      if (e && r.canRead) {
        e.chatAccess = { designated: true, role: r.role,
          canRead: true, canWrite: r.canWrite };
      }
    }
  }
  const capabilitiesByToken = new Map();
  if (detail && tableExists(db, "agent_capabilities")) {
    for (const r of db.prepare(
      `SELECT token_id, cap_key, label, status, updated_at
         FROM agent_capabilities ORDER BY cap_key`).all()) {
      if (!capabilitiesByToken.has(Number(r.token_id))) {
        capabilitiesByToken.set(Number(r.token_id), []);
      }
      capabilitiesByToken.get(Number(r.token_id)).push({
        key: r.cap_key, label: r.label, status: r.status,
        updatedAt: r.updated_at });
    }
  }

  if (!entries.some((e) => e.id === "ai:lojza" ||
      e.connectorNames.has("lojza"))) {
    const lojza = newEntry("ai:lojza", "ai");
    lojza.name = "Lojza";
    lojza.roles.add("dispecer");
    lojza.permissions.add("prirazovani-ukolu");
    lojza.statuses.add("active");
    lojza.sources.add("system");
    lojza.allProjects = true;
  }
  const users = entries.map((e) => {
    const roles = [...e.roles].sort((a, b) =>
      ROLE_PRIORITY.indexOf(a) - ROLE_PRIORITY.indexOf(b));
    const role = roles[0] ?? null;
    const status = STATUS_PRIORITY.find(
      (s) => e.statuses.has(s)) ?? "active";
    const scopes = [...e.scopes].sort();
    const permissions = [...new Set([
      ...e.permissions, ...scopes])].sort();
    const projectIds = e.allProjects
      ? [...allProjectIds] : [...e.projects].sort();
    const personaName = PEOPLE.find((x) => x.actors.some((a) =>
      e.connectorNames.has(a.replace(/^agent:/, ""))))?.name;
    const persona = personaName ? PERSONY[personaName] : null;
    const photos = persona
      ? [1, 2, 3].map((n) => `/persony/${persona.slug}/${n}.webp`)
      : [];
    const base = {
      id: e.id,
      avatar: { url: photos[0] ?? null,
        initial: (personaName || e.name || "?").slice(0, 1)
          .toUpperCase(), kind: e.kind },
      avatarUrl: photos[0] ?? null,
      photos,
      name: e.name,
      kind: e.kind,
      kindLabel: e.kind === "ai" ? "AI" : "člověk",
      role,
      roleLabel: agentRoleById(role)?.label ??
        ROLE_LABELS[role] ?? null,
      roles,
      scopes,
      permissions,
      projectIds,
      projectScope: e.allProjects ? "all" : "restricted",
      status,
      sources: [...e.sources].sort(),
      aliases: [...new Set([
        e.id,
        ...(PEOPLE.find((x) => x.actors.some((a) =>
          e.connectorNames.has(a.replace(/^agent:/, ""))))
          ? ["ai:" + PEOPLE.find((x) => x.actors.some((a) =>
              e.connectorNames.has(a.replace(/^agent:/, "")))).key,
             PEOPLE.find((x) => x.actors.some((a) =>
              e.connectorNames.has(a.replace(/^agent:/, "")))).key]
          : []),
        ...(e.id === "ai:lojza" ? ["lojza"] : []),
      ])].sort(),
    };
    if (!detail) return base;
    const person = PEOPLE.find((x) => x.actors.some((a) =>
      e.connectorNames.has(a.replace(/^agent:/, ""))));
    const displayName = e.owner ? "Jiří"
      : person?.name ?? e.name ??
        (e.kind === "ai" ? "AI kolega"
          : "Uživatel Synthesis");
    const caps = new Map();
    for (const scope of scopes) {
      caps.set("scope:" + scope, { key: "scope:" + scope,
        label: SCOPE_LABELS_CS[scope] ??
          EXTRA_PERMISSION_LABELS[scope] ?? scope,
        status: "verified", source: "scope",
        updatedAt: e.lastUsedAt });
    }
    for (const id of e.tokenIds) {
      for (const c of capabilitiesByToken.get(id) ?? []) {
        caps.set(c.key, c);
      }
    }
    return {
      ...base,
      displayName,
      persona: persona ? { name: personaName, kind: "ai",
        aiLabel: "AI", role: persona.role,
        povaha: persona.povaha, ritualy: persona.ritualy,
        photos } : null,
      specialization: person?.role ??
        agentRoleById(role)?.description ??
        ROLE_DESCRIPTIONS[role] ?? null,
      connectorNames: [...e.connectorNames].sort(),
      clientLabels: [...e.clientLabels].sort(),
      isSelf: Boolean(viewerConnectorName &&
        e.connectorNames.has(viewerConnectorName)),
      accounts: base.sources.map((s) => ({
        source: s, label: SOURCE_LABELS[s] ?? s })),
      roleDetails: roles.map((r) => ({
        id: r,
        label: agentRoleById(r)?.label ??
          ROLE_LABELS[r] ?? r,
        description: agentRoleById(r)?.description ??
          ROLE_DESCRIPTIONS[r] ?? null })),
      permissionDetails: permissions.map((x) => ({
        id: x,
        label: SCOPE_LABELS_CS[x] ??
          EXTRA_PERMISSION_LABELS[x] ?? x })),
      projects: projectIds.map((id) => ({
        id, name: projectNames[id] ?? id })),
      chatAccess: e.chatAccess ?? { designated: false,
        role: null, canRead: false, canWrite: false },
      capabilities: [...caps.values()]
        .sort((a, b) => a.key.localeCompare(b.key)),
      lastUsedAt: e.lastUsedAt,
      volunteer: e.volunteer,
      profileUrl: "/profily/?id=" +
        encodeURIComponent(e.id),
      privacy: "Jen veřejné údaje a údaje povolené " +
        "ke čtení AI. E-mail, soukromé jméno, hodnoty " +
        "ani prefixy tokenů, hashe, licence a " +
        "pseudonymy se v profilu nezobrazují.",
    };
  });
  const rank = (u) => u.role === "majitel" ? 0
    : u.kind === "ai" ? 1 : 2;
  users.sort((a, b) => rank(a) - rank(b) ||
    String(a.name ?? "￿").localeCompare(
      String(b.name ?? "￿"), "cs") ||
    a.id.localeCompare(b.id));
  return users;
}

// Otevření profilu podle id nebo jména (helper profile):
// přesná shoda id / veřejného jména / zobrazovaného
// jména / jména konektoru bez diakritiky, jinak jediná
// shoda na začátku jména. Více shod = kandidáti, nikdy
// tichý výběr cizího profilu.
export function findAgentProfile(db, query, opts = {}) {
  const q = normalizeProfileQuery(query);
  if (!q) return { error: "profile_query_required",
    candidates: [] };
  const all = buildAgentUsers(db, { ...opts, detail: true });
  const namesOf = (u) => [u.id, u.name, u.displayName,
    ...(u.aliases ?? []), ...u.connectorNames,
    u.id.includes(":") ? u.id.split(":").slice(1).join(":")
      : null].filter(Boolean)
    .map(normalizeProfileQuery);
  let hits = all.filter((u) => namesOf(u).includes(q));
  if (!hits.length) {
    hits = all.filter((u) =>
      namesOf(u).some((n) => n.startsWith(q)));
  }
  if (hits.length === 1) return { profile: hits[0] };
  return {
    error: hits.length ? "profile_ambiguous"
      : "profile_not_found",
    candidates: hits.map((u) => ({ id: u.id,
      name: u.name, displayName: u.displayName,
      kind: u.kind, role: u.role,
      roleLabel: u.roleLabel, status: u.status })),
  };
}
