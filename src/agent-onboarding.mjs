// Onboarding dobrovolníků ke konektoru (1.20.15, Jiří
// schválil lokální přípravu 17. 12. 2026): neomezený admin
// schválí konkrétního dobrovolníka (ID + e-mail), maximální
// scopes, projekt jen Bezpečně se Samem, maximální expiraci
// tokenu a platnost schválení. Dobrovolník si pak token
// vydá sám po přihlášení; hodnotu vidí právě jednou jen on,
// admin vidí jen metadata. Preset scopes se odvozuje
// z VOLUNTEER_SCOPE_PERMISSIONS a aktuálních RBAC oprávnění
// ověřených upstream — nikdy z odhadu podle názvu role.
// licences:read a admin:write dobrovolník nedostane nikdy.
import {
  AGENT_SCOPES, DEFAULT_CLIENT_LABEL, VOLUNTEER_SCOPE_PERMISSIONS,
  validateAgentName, validateClientLabel,
} from "./agent-tokens.mjs";

export const VOLUNTEER_FORBIDDEN_SCOPES = ["licences:read", "admin:write", "projects:write", "features:write", "content:write", "licences:write", "support:write", "operations:write"];
export const VOLUNTEER_ONBOARDING_SCOPES = AGENT_SCOPES.filter(
  (s) => VOLUNTEER_SCOPE_PERMISSIONS[s] != null,
);
export const ONBOARDING_DEFAULT_TOKEN_DAYS = 90;
export const ONBOARDING_MAX_TOKEN_DAYS = 365;
export const ONBOARDING_DEFAULT_APPROVAL_DAYS = 30;
export const ONBOARDING_MAX_APPROVAL_DAYS = 365;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Preset podle role = scopes, jejichž RBAC oprávnění
// dobrovolník právě má. Individuální výjimky v oprávněních
// se tak projeví samy; role bez oprávnění preset nemá.
export function volunteerPresetScopes(permissions) {
  const perms = Array.isArray(permissions) ? permissions : [];
  return VOLUNTEER_ONBOARDING_SCOPES.filter(
    (s) => perms.includes(VOLUNTEER_SCOPE_PERMISSIONS[s]),
  );
}

export function ensureAgentOnboardingTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_onboarding_approvals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id TEXT NOT NULL,
      subject_email TEXT NOT NULL,
      role_at_approval TEXT,
      max_scopes_json TEXT NOT NULL DEFAULT '[]',
      project_id TEXT NOT NULL,
      max_token_days INTEGER NOT NULL DEFAULT 90,
      expires_at TEXT NOT NULL,
      issued_by TEXT,
      created_at TEXT NOT NULL,
      revoked_at TEXT,
      revoked_by TEXT,
      client_label TEXT NOT NULL DEFAULT 'Muse',
      agent_name TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_agent_onboarding_subject
      ON agent_onboarding_approvals(subject_id, revoked_at, expires_at);
  `);
  // Vazba samoobslužného tokenu na schválení (migrace
  // existující DB 1.20.13/1.20.14, idempotentní).
  const cols = db.prepare("PRAGMA table_info(agent_tokens)")
    .all().map((r) => r.name);
  if (!cols.includes("onboarding_approval_id")) {
    db.exec("ALTER TABLE agent_tokens ADD COLUMN onboarding_approval_id INTEGER");
  }
  if (!cols.includes("self_service")) {
    db.exec("ALTER TABLE agent_tokens ADD COLUMN self_service INTEGER NOT NULL DEFAULT 0");
  }
  if (!cols.includes("client_label")) {
    db.exec("ALTER TABLE agent_tokens ADD COLUMN client_label TEXT NOT NULL DEFAULT 'Muse'");
  }
  const approvalCols = db.prepare(
    "PRAGMA table_info(agent_onboarding_approvals)",
  ).all().map((r) => r.name);
  if (!approvalCols.includes("client_label")) {
    db.exec("ALTER TABLE agent_onboarding_approvals ADD COLUMN client_label TEXT NOT NULL DEFAULT 'Muse'");
  }
  if (!approvalCols.includes("agent_name")) {
    db.exec("ALTER TABLE agent_onboarding_approvals ADD COLUMN agent_name TEXT");
  }
}

// Validace vstupu schválení. presetScopes = aktuální preset
// podle upstream oprávnění; admin smí maximum jen zúžit.
export function validateOnboardingApprovalInput(body, { presetScopes, samProductId }) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  if (body.confirm !== true) return { error: "confirm_required" };
  const subjectId = body.subjectId == null ? "" : String(body.subjectId).trim();
  if (!/^\d{1,18}$/.test(subjectId)) return { error: "invalid_subject_id" };
  const subjectEmail = typeof body.subjectEmail === "string"
    ? body.subjectEmail.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(subjectEmail) || subjectEmail.length > 254) {
    return { error: "invalid_subject_email" };
  }
  // Projekt jen Sam; all-projects ani jiný projekt nikdy.
  if (body.allProjects === true) return { error: "volunteer_all_projects_forbidden" };
  const askedProject = body.productId ?? body.projectId ??
    (Array.isArray(body.projectIds)
      ? (body.projectIds.length === 1 ? body.projectIds[0] : "MULTI")
      : null);
  if (askedProject !== null && askedProject !== samProductId) {
    return { error: "volunteer_project_not_supported" };
  }
  let maxScopes;
  if (body.maxScopes === undefined || body.maxScopes === null) {
    maxScopes = [...presetScopes];
  } else {
    if (!Array.isArray(body.maxScopes) || !body.maxScopes.length ||
        body.maxScopes.some((s) => typeof s !== "string")) {
      return { error: "invalid_scopes" };
    }
    maxScopes = [...new Set(body.maxScopes)];
    if (maxScopes.some((s) => VOLUNTEER_FORBIDDEN_SCOPES.includes(s))) {
      return { error: "volunteer_scope_forbidden" };
    }
    if (maxScopes.some((s) => !AGENT_SCOPES.includes(s))) {
      return { error: "invalid_scopes" };
    }
    if (maxScopes.some((s) => !presetScopes.includes(s))) {
      return { error: "scopes_exceed_role_preset" };
    }
  }
  if (!maxScopes.length) return { error: "no_scopes_for_role" };
  const maxTokenDays = body.maxTokenDays ?? ONBOARDING_DEFAULT_TOKEN_DAYS;
  if (!Number.isInteger(maxTokenDays) || maxTokenDays < 1 ||
      maxTokenDays > ONBOARDING_MAX_TOKEN_DAYS) {
    return { error: "invalid_max_token_days" };
  }
  const nameCheck = validateAgentName(
    body.agentName ?? body.name, "volunteer");
  if (nameCheck.error) return { error: nameCheck.error };
  const label = validateClientLabel(body.clientLabel);
  if (label.error) return { error: label.error };
  const approvalDays = body.approvalDays ?? ONBOARDING_DEFAULT_APPROVAL_DAYS;
  if (!Number.isInteger(approvalDays) || approvalDays < 1 ||
      approvalDays > ONBOARDING_MAX_APPROVAL_DAYS) {
    return { error: "invalid_approval_days" };
  }
  return { subjectId, subjectEmail, maxScopes, maxTokenDays,
    approvalDays, clientLabel: label.clientLabel,
    agentName: nameCheck.agentName };
}

export function onboardingMaxScopes(row) {
  try {
    const scopes = JSON.parse(row?.max_scopes_json || "[]");
    return Array.isArray(scopes)
      ? scopes.filter((s) => VOLUNTEER_ONBOARDING_SCOPES.includes(s))
      : [];
  } catch { return []; }
}

export function onboardingApprovalView(row, now = Date.now()) {
  return {
    id: Number(row.id),
    subjectId: row.subject_id,
    subjectEmail: row.subject_email,
    roleAtApproval: row.role_at_approval,
    maxScopes: onboardingMaxScopes(row),
    projectId: row.project_id,
    maxTokenDays: Number(row.max_token_days),
    expiresAt: row.expires_at,
    issuedBy: row.issued_by,
    createdAt: row.created_at,
    revokedAt: row.revoked_at,
    clientLabel: row.client_label || DEFAULT_CLIENT_LABEL,
    agentName: row.agent_name || null,
    status: row.revoked_at ? "revoked"
      : Date.parse(row.expires_at) <= now ? "expired" : "active",
  };
}

// Nejnovější schválení dobrovolníka (i zneplatněné/prošlé,
// aby UI umělo říct proč), nebo null.
export function latestOnboardingApproval(db, subjectId) {
  return db.prepare(
    `SELECT * FROM agent_onboarding_approvals
      WHERE subject_id = ? ORDER BY id DESC LIMIT 1`,
  ).get(String(subjectId)) ?? null;
}

// Efektivní maximum při vydání/rotaci: průnik schváleného
// maxima a aktuálního presetu podle RBAC. Ztráta oprávnění
// tak maximum okamžitě zužuje, rozšíření role ho samo
// nerozšíří nad schválení admina.
export function effectiveOnboardingScopes(approvalRow, permissions) {
  const preset = volunteerPresetScopes(permissions);
  return onboardingMaxScopes(approvalRow)
    .filter((s) => preset.includes(s));
}
