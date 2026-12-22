// Agentní tokeny konektoru (Jiří schválil návrh 16. 12. 2026
// 23:12, verze po 1.20.12): čtvrtá identita vedle projektového
// Synthesis API klíče, licenčního klíče instalace a admin účtu
// člověka. Token patří AI agentovi (Sofii) nebo konkrétnímu
// dobrovolníkovi vázanému na jeho účet a RBAC; nikdy se
// nesdílí mezi lidmi. Hodnota se ukáže jen jednou při
// vytvoření/rotaci, v DB je jen SHA-256 hash + prefix.
// MVP je výhradně čtecí: žádné write scopes neexistují.
import { createHash, randomBytes } from "node:crypto";

export const AGENT_SCOPES = [
  "control:read", "licences:read", "support:read",
  "content:read", "audit:read", "help:read",
  "messages:read", "messages:write",
  // E-mail vlastní schránky kolegyně (1.20.42): jen
  // schránka vázaná na token osoby, nikdy cizí.
  "mail:read", "mail:send",
  // Plná administrativní práva (Jiří 17. 12. 2026 08:06):
  // jen agentní subjekt Sofie, vydává jen neomezený admin;
  // dobrovolník tento scope nikdy nedostane.
  "admin:write",
  // Etapa 1 (20. 12. 2026): členění admin:write na užší
  // scopes. Starý token s admin:write dál funguje jako
  // souhrn všech užších (zpětná kompatibilita); nový token
  // má dostat jen potřebné užší scopes. Jen agent Sofie.
  "projects:write", "features:write", "content:write",
  "licences:write", "support:write", "operations:write",
];
export const ADMIN_WRITE_SCOPES = [
  "projects:write", "features:write", "content:write",
  "licences:write", "support:write", "operations:write",
];
// Efektivní admin scopes: admin:write = všechny užší.
export function effectiveAdminScopes(row) {
  const scopes = agentTokenScopes(row);
  if (scopes.includes("admin:write")) return [...ADMIN_WRITE_SCOPES];
  return ADMIN_WRITE_SCOPES.filter((s) => scopes.includes(s));
}
// Který užší scope potřebuje cesta zrcadla /v1/agent/admin/*.
// Čtení (GET) stačí kterýkoli admin scope; mutace podle oblasti.
export function adminScopeForPath(method, restSeg) {
  if (method === "GET") return null;
  const head = restSeg[0] || "";
  if (head === "products" && restSeg[2] === "features") return "features:write";
  if (["products", "project-directory"].includes(head)) return "projects:write";
  if (["web", "cms", "menu", "redirects", "media", "content"].includes(head)) return "content:write";
  if (["licences", "licenses", "installations", "api-keys", "project-api-keys"].includes(head)) return "licences:write";
  if (["tickets", "support", "feedback"].includes(head)) return "support:write";
  return "operations:write";
}
export function agentAdminAllowed(row, method, restSeg) {
  if (!row || row.subject_type !== "agent") return false;
  const effective = effectiveAdminScopes(row);
  if (!effective.length) return false;
  const needed = adminScopeForPath(method, restSeg);
  return needed === null || effective.includes(needed);
}
export const AGENT_SUBJECT_TYPES = ["agent", "volunteer"];

// Role pro Muse (1.20.31, Jiří 22. 12. 2026 11:32): místo
// ručního výběru scopes se vybírá osoba a role podle práv
// a projektu; scopes se odvodí z role (nejmenší přístup).
// Role je předvolba, ne oprávnění navíc: efektivní práva
// dál určují uložené scopes a u dobrovolníka průnik s jeho
// RBAC. Dobrovolnická role nikdy neobsahuje admin scopes
// ani licences:read; admin role dobrovolníkovi server
// odmítne (403). Ruční doladění scopes smí jen neomezený
// admin při vydání (pokročilá volba v UI).
export const AGENT_ROLES = [
  { id: "dobrovolnik-cteni", label: "Dobrovolník – čtení",
    subjectTypes: ["volunteer"],
    description: "Čtení stavu, obsahu, nápovědy a schránky ve vybraném projektu; bez podpory a bez zápisu.",
    scopes: ["control:read", "content:read", "help:read",
      "messages:read", "messages:write"] },
  { id: "dobrovolnik-podpora", label: "Dobrovolník – podpora",
    subjectTypes: ["volunteer"],
    description: "Čtení podpory a ticketů, stavu a nápovědy, schránka zpráv; bez licencí a bez admin zápisu.",
    scopes: ["control:read", "support:read", "help:read",
      "messages:read", "messages:write"] },
  { id: "clen-obsah", label: "Člen týmu – obsah",
    subjectTypes: ["agent"],
    description: "Čtení a zápis obsahu a menu vybraných projektů, čtení podpory a schránka; bez přepínačů, licencí a provozu.",
    scopes: ["control:read", "content:read", "support:read",
      "help:read", "messages:read", "messages:write",
      "content:write"] },
  { id: "clen-provoz", label: "Člen týmu – provoz",
    subjectTypes: ["agent"],
    description: "Čtení stavu a auditu, zápis provozu a podpory vybraných projektů; bez obsahu, přepínačů a licencí.",
    scopes: ["control:read", "support:read", "audit:read",
      "help:read", "messages:read", "messages:write",
      "support:write", "operations:write"] },
  { id: "spravce-projektu", label: "Správce projektu",
    subjectTypes: ["agent"],
    description: "Správa vybraných projektů: projekty, přepínače, obsah, licence a podpora; citlivé přepínače dál jen se schvalovacím záznamem.",
    scopes: ["control:read", "licences:read", "support:read",
      "content:read", "audit:read", "help:read",
      "messages:read", "messages:write", "projects:write",
      "features:write", "content:write", "licences:write",
      "support:write"] },
  { id: "druha-kolegyne", label: "Druhá kolegyně",
    subjectTypes: ["agent"], allProjects: true,
    description: "Má vše, ale nemůže vše: čtení všeho včetně auditu a licencí, zápis jen obsahu, podpory a zpráv na všech projektech; nikdy přepínače, licence, projekty, provoz ani admin zápis.",
    scopes: ["control:read", "licences:read", "support:read",
      "content:read", "audit:read", "help:read",
      "messages:read", "messages:write", "content:write",
      "support:write", "mail:read", "mail:send"] },
  { id: "hlavni-ai", label: "Hlavní AI (plný přístup)",
    subjectTypes: ["agent"], allProjects: true,
    description: "Plný přístup přes API ke všem projektům včetně budoucích; citlivé přepínače dál jen se schvalovacím záznamem, hodnoty tajemství se nikdy nevracejí.",
    scopes: [...AGENT_SCOPES] },
];
export function agentRoleById(id) {
  return AGENT_ROLES.find((r) => r.id === id) ?? null;
}
export function agentRoleView(role) {
  return role ? { id: role.id, label: role.label,
    description: role.description,
    subjectTypes: [...role.subjectTypes],
    scopes: [...role.scopes],
    allProjects: role.allProjects === true } : null;
}
export const AGENT_TOKEN_DEFAULT_EXPIRY_DAYS = 90;
export const AGENT_TOKEN_MAX_EXPIRY_DAYS = 365;

// Mapování agentního scope na oprávnění dobrovolníka v backendu
// Sama. Efektivní oprávnění = průnik scopes tokenu a role;
// null znamená, že dobrovolník scope nikdy nedostane.
export const VOLUNTEER_SCOPE_PERMISSIONS = {
  "control:read": "dashboard.read",
  "licences:read": null,
  "support:read": "tickets.read",
  "content:read": "content.read",
  "audit:read": "audit.read",
  "help:read": "profile.read",
  "messages:read": "profile.read",
  "messages:write": "profile.read",
  "mail:read": null, "mail:send": null,
  "admin:write": null,
  "projects:write": null, "features:write": null,
  "content:write": null, "licences:write": null,
  "support:write": null, "operations:write": null,
};

export const DEFAULT_CLIENT_LABEL = "Muse";

// Štítek klienta (1.20.20): lidský popis aplikace, přes
// kterou token používá (Muse, ChatGPT, …). Není to
// oprávnění ani identita; jen popis pro přehled a seskupení.
// Prázdné = výchozí Muse, řídicí znaky a HTML metaznaky ne.
export function validateClientLabel(value) {
  if (value === undefined || value === null ||
      (typeof value === "string" && !value.trim())) {
    return { clientLabel: DEFAULT_CLIENT_LABEL };
  }
  if (typeof value !== "string") return { error: "invalid_client_label" };
  const clientLabel = value.trim().replace(/\s+/g, " ");
  if (clientLabel.length > 40 ||
      !/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(clientLabel)) {
    return { error: "invalid_client_label" };
  }
  return { clientLabel };
}

// Automatický název agenta (1.20.20, Jiří 17. 12. 2026
// 22:37): slug z jména dobrovolníka (jinak části e-mailu
// před @) a klienta, bez diakritiky, unikátní mezi
// aktivními tokeny. Název jde do auditu jako actor, proto
// jen malá písmena, čísla a pomlčky. Rezervovaná jména
// smí mít jen agentní subjekt Sofie; dobrovolník je
// nedostane ani ruční úpravou, aby audit nezaměnil
// identity (tři aktivní tokeny „sofie“ v produkci
// 17. 12. 2026 audit nerozlišil).
export const RESERVED_AGENT_NAMES = [
  "sofie", "admin", "administrator", "system", "synthesis",
  "control", "root", "support",
];
export const AGENT_NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function slugifyAgentNamePart(value) {
  return String(value ?? "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "").replace(/-{2,}/g, "-");
}

// Generování: osoba + klient; kolize s taken (aktivní
// názvy) řeší přípona -2, -3… Vrací vždy platný slug.
export function generateAgentName({ displayName, email,
  clientLabel, taken } = {}) {
  const emailLocal = typeof email === "string"
    ? email.split("@")[0] : "";
  let person = slugifyAgentNamePart(displayName) ||
    slugifyAgentNamePart(emailLocal) || "dobrovolnik";
  const client = slugifyAgentNamePart(clientLabel) || "muse";
  if (person === client || person.endsWith(`-${client}`)) {
    // klient už v názvu je, nepřidávat podruhé
  } else {
    person = `${person}-${client}`;
  }
  // Generovaný název nikdy nezačíná rezervovaným segmentem
  // (sofie-*, admin-*, system-*… patří jen Sofii/systému);
  // dobrovolník se jménem Sofie/Admin dostane prefix.
  if (RESERVED_AGENT_NAMES.includes(person.split("-")[0])) {
    person = `dobrovolnik-${person}`;
  }
  let base = person.slice(0, 56).replace(/-+$/, "");
  if (base.length < 2) base = `${base}-agent`.slice(0, 56);
  const used = taken instanceof Set ? taken : new Set(taken ?? []);
  if (!used.has(base)) return base;
  for (let n = 2; n < 1000; n++) {
    const candidate = `${base.slice(0, 52)}-${n}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${base.slice(0, 48)}-${Date.now() % 100000}`;
}

// Dvě jména tokenu (1.20.32, Jiří 22. 12. 2026 12:37):
// (1) jméno konektoru/agenta se při vydání vždy vygeneruje
// automaticky z role, projektu a klienta (ne z jména
// osoby, aby osobu neprozradilo) a pokynem v chatu ho lze
// změnit; (2) neveřejné jméno dobrovolníka/člena týmu je
// povinné při vydání a vidí ho jen neomezený admin
// v seznamu tokenů — nikdy whoami, veřejné API ani audit.
export function generateConnectorName({ role, projectIds,
  allProjects, clientLabel, taken, scopes = [],
  subjectType = "agent" } = {}) {
  if (role === "hlavni-ai" ||
      (subjectType === "agent" &&
       scopes.includes("admin:write"))) {
    // Hlavní AI (Sofie) má vždy jméno sofie.
    return uniqueAgentName("sofie",
      taken instanceof Set ? taken : new Set(taken ?? []));
  }
  const rolePart = slugifyAgentNamePart(role) || "agent";
  const projectPart = allProjects ? "vsechny-projekty"
    : slugifyAgentNamePart((projectIds ?? [])[0] ?? "");
  const client = slugifyAgentNamePart(clientLabel) || "muse";
  let base = [rolePart, projectPart, client]
    .filter(Boolean).join("-").slice(0, 56).replace(/-+$/, "");
  if (RESERVED_AGENT_NAMES.includes(base.split("-")[0])) {
    base = `konektor-${base}`.slice(0, 56);
  }
  return uniqueAgentName(base,
    taken instanceof Set ? taken : new Set(taken ?? []));
}

export function validatePersonName(value, { required = false } = {}) {
  if (value === undefined || value === null ||
      (typeof value === "string" && !value.trim())) {
    return required ? { error: "person_name_required" }
      : { personName: null };
  }
  if (typeof value !== "string") {
    return { error: "invalid_person_name" };
  }
  const personName = value.trim().replace(/\s+/g, " ");
  if (personName.length < 2 || personName.length > 80 ||
      !/^[\p{L}][\p{L} .'-]*$/u.test(personName)) {
    return { error: "invalid_person_name" };
  }
  return { personName };
}

export function uniqueAgentName(base, taken) {
  const used = taken instanceof Set ? taken : new Set(taken ?? []);
  if (!used.has(base)) return base;
  for (let n = 2; n < 1000; n++) {
    const candidate = `${base.slice(0, 52)}-${n}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${base.slice(0, 48)}-${Date.now() % 100000}`;
}

// Ruční úprava názvu: tvar slug, rezervovaná jména jen
// pro agentní subjekt. Prázdné = generovat automaticky.
export function validateAgentName(value, subjectType) {
  if (value === undefined || value === null ||
      (typeof value === "string" && !value.trim())) {
    return { agentName: null };
  }
  if (typeof value !== "string") return { error: "invalid_agent_name" };
  const agentName = value.trim().toLowerCase();
  if (agentName.length < 2 || agentName.length > 60 ||
      !AGENT_NAME_RE.test(agentName)) {
    return { error: "invalid_agent_name" };
  }
  // Rezervované jméno i jeho varianty (sofie-2, admin-*,
  // system-*…) smí jen agentní subjekt Sofie, a to přesně
  // jako „sofie“; dobrovolník ani jiný agent je nedostane.
  const reservedClaim = RESERVED_AGENT_NAMES.includes(agentName) ||
    RESERVED_AGENT_NAMES.includes(agentName.split("-")[0]);
  if (reservedClaim &&
      !(subjectType === "agent" && agentName === "sofie")) {
    return { error: "reserved_agent_name" };
  }
  return { agentName };
}

export function ensureAgentTokenTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL DEFAULT '',
      subject_type TEXT NOT NULL DEFAULT 'agent',
      subject_id TEXT,
      subject_email TEXT,
      token_prefix TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      scopes_json TEXT NOT NULL DEFAULT '[]',
      project_scope TEXT NOT NULL DEFAULT 'restricted',
      project_ids_json TEXT NOT NULL DEFAULT '[]',
      expires_at TEXT NOT NULL,
      created_by TEXT,
      created_at TEXT NOT NULL,
      last_used_at TEXT,
      revoked_at TEXT,
      client_label TEXT NOT NULL DEFAULT 'Muse'
    );
    CREATE INDEX IF NOT EXISTS idx_agent_tokens_subject
      ON agent_tokens(subject_type, subject_id, revoked_at);
  `);
  const cols = db.prepare("PRAGMA table_info(agent_tokens)")
    .all().map((r) => r.name);
  if (!cols.includes("client_label")) {
    db.exec("ALTER TABLE agent_tokens ADD COLUMN client_label TEXT NOT NULL DEFAULT 'Muse'");
  }
  if (!cols.includes("role")) {
    db.exec("ALTER TABLE agent_tokens ADD COLUMN role TEXT");
  }
  if (!cols.includes("person_name")) {
    db.exec("ALTER TABLE agent_tokens ADD COLUMN person_name TEXT");
  }
}

export function agentTokenHash(value) {
  return createHash("sha256").update(String(value)).digest("hex");
}

// Formát: syn_agent_<náhodných 32 bajtů base64url>.
export function createAgentTokenValue() {
  const value = `syn_agent_${randomBytes(32).toString("base64url")}`;
  return { value, prefix: value.slice(0, 16), hash: agentTokenHash(value) };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRODUCT_ID_RE = /^[A-Z][A-Z0-9_-]{1,63}$/;

// Validace vstupu správy tokenů. Projekty ověřuje volající
// proti DB; dobrovolník smí jen projekt Sama (jeho RBAC žije
// v backendu Sama), což vynutí volající přes samProductId.
export function validateAgentTokenInput(body,
  { samProductId, requirePersonName = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const subjectType = body.subjectType ?? "agent";
  if (!AGENT_SUBJECT_TYPES.includes(subjectType)) {
    return { error: "invalid_subject_type" };
  }
  // Název agenta: ruční úprava musí být slug a rezervované
  // jméno smí jen agentní subjekt; prázdné generuje server
  // z osoby a klienta. Název jde do auditu jako actor.
  // Jméno konektoru se při vydání vždy generuje
  // automaticky; ruční jméno ve vstupu se ignoruje.
  // Řídicí znaky v něm se ale odmítnou (falšování auditu).
  const rawName = body.agentName ?? body.name;
  if (typeof rawName === "string" &&
      /[\u0000-\u001f\u007f]/.test(rawName)) {
    return { error: "invalid_agent_name" };
  }
  const name = null;
  let subjectId = null;
  let subjectEmail = null;
  if (subjectType === "volunteer") {
    subjectId = body.subjectId == null ? "" : String(body.subjectId).trim();
    if (!/^\d{1,18}$/.test(subjectId)) return { error: "invalid_subject_id" };
    subjectEmail = typeof body.subjectEmail === "string"
      ? body.subjectEmail.trim().toLowerCase() : "";
    if (!EMAIL_RE.test(subjectEmail)) return { error: "invalid_subject_email" };
  } else if (body.subjectEmail != null && body.subjectEmail !== "") {
    // Člen týmu: e-mail účtu v Controlu, ze kterého se
    // neveřejné jméno doplní z registrace (13:04).
    subjectEmail = typeof body.subjectEmail === "string"
      ? body.subjectEmail.trim().toLowerCase() : "";
    if (!EMAIL_RE.test(subjectEmail)) return { error: "invalid_subject_email" };
    subjectId = body.subjectId == null ? null : String(body.subjectId).trim() || null;
  }
  const roleId = body.role ?? body.agentRole ?? null;
  let role = null;
  if (roleId !== null) {
    role = typeof roleId === "string" ? agentRoleById(roleId) : null;
    if (!role) return { error: "invalid_agent_role" };
    // Dobrovolník smí jen dobrovolnickou roli; agentní
    // subjekt smí i dobrovolnickou roli jako snížení práv
    // (úprava existujícího tokenu bez změny hodnoty).
    if (subjectType === "volunteer" &&
        !role.subjectTypes.includes("volunteer")) {
      return { error: "volunteer_role_forbidden" };
    }
  }
  const scopes = body.scopes ?? (role ? [...role.scopes] :
    ["control:read", "licences:read", "support:read",
     "content:read", "audit:read", "help:read"]);
  if (!Array.isArray(scopes) || !scopes.length ||
      scopes.some((s) => !AGENT_SCOPES.includes(s))) {
    return { error: "invalid_scopes" };
  }
  // Každý token má v základu svolení přijímat a psát
  // členům týmu a dobrovolníkům (Jiří 22. 12. 2026 12:40):
  // messages:read i messages:write se vždy doplní.
  for (const base of ["messages:read", "messages:write"]) {
    if (!scopes.includes(base)) scopes.push(base);
  }
  if (subjectType === "volunteer" &&
      scopes.some((s) => s === "admin:write" ||
        ADMIN_WRITE_SCOPES.includes(s))) {
    return { error: "volunteer_admin_write_forbidden" };
  }
  if (subjectType === "volunteer" && scopes.includes("licences:read")) {
    return { error: "volunteer_licences_read_forbidden" };
  }
  const allProjects = body.allProjects === undefined && role
    ? role.allProjects === true : body.allProjects === true;
  if (allProjects && subjectType === "volunteer") {
    return { error: "volunteer_all_projects_forbidden" };
  }
  let projectIds = [];
  if (!allProjects) {
    projectIds = body.projectIds;
    if (!Array.isArray(projectIds) || !projectIds.length ||
        projectIds.some((p) => typeof p !== "string" ||
          !PRODUCT_ID_RE.test(p))) {
      return { error: "invalid_projects" };
    }
    projectIds = [...new Set(projectIds)];
  }
  if (subjectType === "volunteer" && samProductId &&
      projectIds.some((p) => p !== samProductId)) {
    return { error: "volunteer_project_not_supported" };
  }
  const person = validatePersonName(
    body.personName ?? body.person_name,
    { required: requirePersonName });
  if (person.error) return { error: person.error };
  const label = validateClientLabel(body.clientLabel);
  if (label.error) return { error: label.error };
  const expiresDays = body.expiresDays ??
    AGENT_TOKEN_DEFAULT_EXPIRY_DAYS;
  if (!Number.isInteger(expiresDays) || expiresDays < 1 ||
      expiresDays > AGENT_TOKEN_MAX_EXPIRY_DAYS) {
    return { error: "invalid_expiry" };
  }
  return {
    name, subjectType, subjectId, subjectEmail,
    scopes: [...new Set(scopes)],
    projectScope: allProjects ? "all" : "restricted",
    projectIds, expiresDays, clientLabel: label.clientLabel,
    role: role ? role.id : null,
    roleLabel: role ? role.label : null,
    personName: person.personName,
  };
}

export function agentTokenView(row, now = Date.now(),
  { includePersonName = false } = {}) {
  const expired = !row.revoked_at &&
    Date.parse(row.expires_at) <= now;
  return {
    id: Number(row.id),
    name: row.name,
    subjectType: row.subject_type,
    subjectId: row.subject_id,
    subjectEmail: row.subject_email,
    prefix: row.token_prefix,
    // Fail-closed parse přes whitelist: poškozený JSON v DB
    // nesmí shodit seznam tokenů ani propustit neznámý scope.
    scopes: agentTokenScopes(row),
    projectScope: row.project_scope,
    projectIds: agentTokenProjects(row),
    expiresAt: row.expires_at,
    createdBy: row.created_by,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
    revokedAt: row.revoked_at,
    selfService: Boolean(row.self_service),
    clientLabel: row.client_label || DEFAULT_CLIENT_LABEL,
    role: agentRoleById(row.role)?.id ?? null,
    roleLabel: agentRoleById(row.role)?.label ?? null,
    onboardingApprovalId: row.onboarding_approval_id == null
      ? null : Number(row.onboarding_approval_id),
    // Neveřejné jméno osoby jen pro neomezený admin seznam
    // tokenů; ostatní pohledy ho vůbec neobsahují.
    ...(includePersonName
      ? { personName: row.person_name ?? null } : {}),
    status: row.revoked_at ? "revoked" : expired ? "expired" : "active",
  };
}

// Resolver: hodnota tokenu -> řádek, nebo null (fail-closed).
// Projektový klíč, licenční klíč ani session sem nikdy
// nepatří: jiný formát se odmítne ještě před dotazem do DB.
export function resolveAgentToken(db, value) {
  if (typeof value !== "string" ||
      !value.startsWith("syn_agent_") ||
      value.length < 30 || value.length > 200) {
    return null;
  }
  return db.prepare(
    "SELECT * FROM agent_tokens WHERE token_hash = ?",
  ).get(agentTokenHash(value)) ?? null;
}

export function agentTokenScopes(row) {
  try {
    const scopes = JSON.parse(row?.scopes_json || "[]");
    return Array.isArray(scopes)
      ? scopes.filter((s) => AGENT_SCOPES.includes(s)) : [];
  } catch { return []; }
}

export function agentTokenProjects(row) {
  try {
    const ids = JSON.parse(row?.project_ids_json || "[]");
    return Array.isArray(ids) ? ids.filter((p) => typeof p === "string") : [];
  } catch { return []; }
}

export function agentCanAccessProject(row, productId) {
  if (row.subject_type === "volunteer") {
    return agentTokenProjects(row).includes(productId);
  }
  return row.project_scope === "all" ||
    agentTokenProjects(row).includes(productId);
}

// Průnik scopes tokenu a oprávnění dobrovolníka. Pro agentní
// subjekt (Sofii) rozhodují jen scopes tokenu.
export function agentScopeAllowed(row, scope, volunteerPermissions) {
  if (!agentTokenScopes(row).includes(scope)) return false;
  if (row.subject_type !== "volunteer") return true;
  const permission = VOLUNTEER_SCOPE_PERMISSIONS[scope];
  if (!permission) return false;
  return Array.isArray(volunteerPermissions) &&
    volunteerPermissions.includes(permission);
}

export function agentActor(row, volunteerEmail = null) {
  if (row.subject_type === "volunteer") {
    return volunteerEmail || row.subject_email ||
      `volunteer:${row.subject_id}`;
  }
  return `agent:${row.name || "sofie"}`;
}


// Popisek identity pro whoami (1.20.38): „agent Sofie“
// jen pro token sofie; ostatní podle skutečné role
// tokenu, aby dobrovolník s agentním subjektem (kamil)
// nebyl označený jako Sofie. Role a agentRole zůstávají
// strojově čitelné zvlášť.
export function identityRoleLabel(row, volunteerRole = null) {
  const role = agentRoleById(row?.role);
  if (row?.subject_type === "agent" && row?.name === "sofie") {
    return "agent Sofie";
  }
  if (role) {
    const prefix = role.id.startsWith("dobrovolnik-")
      ? "dobrovolník"
      : role.id.startsWith("clen-") ? "člen týmu"
      : role.id === "spravce-projektu" ? "správce projektu"
      : role.id === "hlavni-ai" ? "hlavní AI" : "agent";
    return `${prefix}: ${role.label}`;
  }
  if (row?.subject_type === "volunteer") {
    return `dobrovolník: ${volunteerRole ?? "bez role"}`;
  }
  return `agent: ${row?.name || "bez jména"}`;
}

// Je token hlavní AI (Sofie)? Podle jména, role, nebo
// staršího plného admin:write (tak se jméno sofie při
// vydání generuje).
export function isMainAiToken(row) {
  return Boolean(row) && row.subject_type === "agent" &&
    (row.name === "sofie" || row.role === "hlavni-ai" ||
     agentTokenScopes(row).includes("admin:write"));
}
