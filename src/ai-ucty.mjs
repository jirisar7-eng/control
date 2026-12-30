// Snadne zakladani AI uzivatelu a okamzity reset hesla SiD
// (Jiri 30. 12. 2026 22:37, P10). Jedna cesta zaklada
// admin ucet + SiD ucet + API klic (agentni token podle
// RBAC) + e-mail a hesla uklada jen do trezoru Controlu.
// Hodnoty se nikdy nevraceji API, auditu ani logu; cte je
// jen majitel v trezoru po step-up.
import { randomBytes, randomUUID } from "node:crypto";
import { hashPassword, verifyPassword, normalizeEmail, isValidEmail,
  ensureAdminAuthTables, getAdminUserByEmail } from "./auth.mjs";
import { ensureIdentityTables, getAccountByEmailOrAlias,
  recordAccountLink } from "./identity.mjs";
import { ensureVaultTables, insertVaultEntry,
  rotateVaultEntry, vaultEntryView } from "./trezor.mjs";
import { ensureAgentTokenTables, createAgentTokenValue,
  validateAgentTokenInput, agentRoleById,
  generateConnectorName } from "./agent-tokens.mjs";
import { ensureAgentMailTables,
  encryptMailboxPassword } from "./agent-mail.mjs";

export const AI_UCTY_IDS = {
  reset: "CTRL-UI-7063", create: "CTRL-UI-7064",
  status: "CTRL-UI-7065",
};
export function generateAccountPassword() {
  return randomBytes(24).toString("base64url") + "A1!";
}
export function ensureAiAccountTables(db) {
  ensureAdminAuthTables(db); ensureIdentityTables(db);
  ensureVaultTables(db); ensureAgentTokenTables(db);
  ensureAgentMailTables(db);
  db.exec(`CREATE TABLE IF NOT EXISTS ai_account_provisioning(
    email TEXT PRIMARY KEY, person_name TEXT, role TEXT,
    admin_user_id INTEGER, sid_account_id TEXT,
    agent_token_id INTEGER, mailbox_email TEXT,
    mail_sync TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`);
}
function upsertVault(db, { name, value, personName, category,
  purpose, scopes }, actor, now) {
  const existing = db.prepare(
    `SELECT * FROM vault_entries WHERE name=? AND part='nase'
     AND status='active' ORDER BY id`).all(name);
  if (existing.length) {
    const r = rotateVaultEntry(db, existing[0].id, value, now);
    if (!r || r.error) return { error: r?.error || "vault_rotate_failed" };
    db.prepare(`UPDATE vault_entries SET owner_name=?,
      colleague_name=?, purpose=?, scopes=COALESCE(?,scopes)
      WHERE id=?`).run(personName, personName, purpose,
      scopes || null, existing[0].id);
    return { entry: vaultEntryView(db.prepare(
      "SELECT * FROM vault_entries WHERE id=?")
      .get(existing[0].id)), rotated: true };
  }
  const saved = insertVaultEntry(db, { part: "nase",
    category, name, value, ownerName: personName,
    colleagueName: personName, projectId: null, issuer: null,
    purpose, scopes: scopes || null,
    source: "ai-ucty", sourceRef: null, expiresAt: null },
    actor, now);
  if (saved.error) return saved;
  return { entry: saved.entry, rotated: false };
}
const slugOf = (email) => email.split("@")[0]
  .toUpperCase().replace(/[^A-Z0-9]+/g, "_");

// Okamzity reset hesla libovolneho uctu SiD: nove heslo
// plati pro Control i SiD (jeden ucet), stare session se
// zneplatni, cerstve udaje jdou do trezoru. Mail heslo =
// stejne heslo (Jiri: k mailu ma jit taky SiD); synchronizace
// Mailcow jen kdyz je nakonfigurovana, jinak pending a
// agent_mailboxes se neprepise (jinak by se rozbila posta).
export async function resetSidPassword(db, { email,
  personName, actor, now, mailSecret, mailcowSync }) {
  ensureAiAccountTables(db);
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized)) return { error: "invalid_email", status: 400 };
  const admin = getAdminUserByEmail(db, normalized);
  const sid = getAccountByEmailOrAlias(db, normalized);
  if (!admin && !sid) return { error: "account_not_found", status: 404 };
  const name = personName || admin?.person_name ||
    normalized.split("@")[0];
  const password = generateAccountPassword();
  const hash = await hashPassword(password);
  let mailSync = "pending";
  if (mailcowSync) {
    try { mailSync = await mailcowSync(normalized, password)
      ? "ok" : "pending"; } catch { mailSync = "pending"; }
  }
  const vault = [];
  db.exec("BEGIN IMMEDIATE");
  try {
    if (admin) {
      db.prepare(`UPDATE admin_users SET password_hash=?,
        updated_at=? WHERE id=?`).run(hash, now, admin.id);
      db.prepare("DELETE FROM admin_sessions WHERE user_id=?")
        .run(admin.id);
    }
    if (sid) {
      db.prepare(`UPDATE synthesis_accounts SET password_hash=?,
        status='active' WHERE id=?`).run(hash, sid.id);
      db.prepare(`UPDATE synthesis_sessions SET revoked_at=?
        WHERE account_id=? AND revoked_at IS NULL`)
        .run(now, sid.id);
    }
    for (const [suffix, category, purpose] of [
      ["SID_PASSWORD", "ai",
        `Heslo SiD/Control uctu ${normalized}; cte jen majitel`],
      ["MAIL_PASSWORD", "posta",
        `Heslo mailu ${normalized} (stejne jako SiD); synchronizace Mailcow: ${mailSync}`],
    ]) {
      const saved = upsertVault(db, {
        name: `${slugOf(normalized)}_${suffix}`,
        value: password, personName: name, category, purpose,
      }, actor, now);
      if (saved.error) throw new Error(saved.error);
      vault.push({ name: saved.entry.name, id: saved.entry.id,
        rotated: saved.rotated });
    }
    if (mailSync === "ok" && mailSecret) {
      const enc = encryptMailboxPassword(mailSecret, password);
      if (enc) db.prepare(`UPDATE agent_mailboxes
        SET password_enc=?, updated_at=? WHERE lower(email)=?`)
        .run(enc, now, normalized);
    }
    db.prepare(`INSERT INTO ai_account_provisioning
      (email,person_name,admin_user_id,sid_account_id,
       mailbox_email,mail_sync,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?)
      ON CONFLICT(email) DO UPDATE SET
       person_name=excluded.person_name,
       admin_user_id=COALESCE(excluded.admin_user_id,admin_user_id),
       sid_account_id=COALESCE(excluded.sid_account_id,sid_account_id),
       mailbox_email=excluded.mailbox_email,
       mail_sync=excluded.mail_sync, updated_at=excluded.updated_at`)
      .run(normalized, name, admin?.id ?? null, sid?.id ?? null,
        normalized, mailSync, now, now);
    db.exec("COMMIT");
  } catch (e) {
    try { db.exec("ROLLBACK"); } catch {}
    return { error: e.message || "reset_failed", status: 503 };
  }
  const loginVerified = await verifyPassword(password, hash);
  return { ok: true, email: normalized, personName: name,
    adminUserId: admin?.id ?? null,
    sidAccountId: sid?.id ?? null, mailSync, vault,
    loginVerified };
}

// Vytvoreni AI uzivatele jednim krokem: admin+SiD ucet,
// API klic podle RBAC role, e-mail, hesla+klíč do trezoru.
export async function createAiAccount(db, { personName,
  email, role, projectIds, allProjects, actor, now,
  mailSecret, mailcowSync, samProductId }) {
  ensureAiAccountTables(db);
  const name = String(personName || "").trim().slice(0, 80);
  if (!name) return { error: "invalid_person_name", status: 400 };
  const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const normalized = normalizeEmail(email || `${slug}@tatovacesta.cz`);
  if (!isValidEmail(normalized) ||
      !normalized.endsWith("@tatovacesta.cz")) {
    return { error: "invalid_email", status: 400 };
  }
  const roleObj = agentRoleById(role || "clen-provoz");
  if (!roleObj) return { error: "invalid_agent_role", status: 400 };
  const input = validateAgentTokenInput({
    subjectType: "agent", personName: name, role: roleObj.id,
    subjectEmail: normalized,
    allProjects: allProjects ?? roleObj.allProjects,
    projectIds: projectIds?.length ? projectIds
      : ["SYNTHESIS_CONTROL"],
    clientLabel: "Muse", expiresDays: 365,
  }, { samProductId });
  if (input.error) return { error: input.error, status: 400 };
  const password = generateAccountPassword();
  const hash = await hashPassword(password);
  let mailSync = "pending";
  if (mailcowSync) {
    try { mailSync = await mailcowSync(normalized, password, name)
      ? "ok" : "pending"; } catch { mailSync = "pending"; }
  }
  const taken = new Set(db.prepare(
    `SELECT name FROM agent_tokens WHERE revoked_at IS NULL`)
    .all().map((r) => r.name));
  const agentName = generateConnectorName({ role: input.role,
    projectIds: input.projectIds, allProjects: input.projectScope === "all",
    clientLabel: input.clientLabel, taken,
    scopes: input.scopes, subjectType: "agent" });
  const created = createAgentTokenValue();
  const expiresAt = new Date(Date.parse(now) +
    input.expiresDays * 86400000).toISOString();
  const vault = [];
  let adminId, sidId, tokenId;
  db.exec("BEGIN IMMEDIATE");
  try {
    const admin = getAdminUserByEmail(db, normalized);
    if (admin) {
      adminId = admin.id;
      db.prepare(`UPDATE admin_users SET password_hash=?,
        person_name=?, updated_at=? WHERE id=?`)
        .run(hash, name, now, adminId);
      db.prepare("DELETE FROM admin_sessions WHERE user_id=?")
        .run(adminId);
    } else {
      adminId = Number(db.prepare(`INSERT INTO admin_users
        (email,password_hash,created_at,updated_at,person_name)
        VALUES(?,?,?,?,?)`).run(normalized, hash, now, now, name)
        .lastInsertRowid);
    }
    const sid = getAccountByEmailOrAlias(db, normalized);
    if (sid) {
      sidId = sid.id;
      db.prepare(`UPDATE synthesis_accounts SET password_hash=?,
        control_admin_user_id=?, status='active' WHERE id=?`)
        .run(hash, adminId, sidId);
    } else {
      sidId = randomUUID();
      db.prepare(`INSERT INTO synthesis_accounts
        (id,email,password_hash,language,status,
         verification_level,created_at,control_admin_user_id)
        VALUES(?,?,?,'cs','active',1,?,?)`)
        .run(sidId, normalized, hash, now, adminId);
    }
    recordAccountLink(db, sidId, "control", String(adminId),
      normalized, () => now);
    tokenId = Number(db.prepare(`INSERT INTO agent_tokens
      (name,subject_type,subject_id,subject_email,token_prefix,
       token_hash,scopes_json,project_scope,project_ids_json,
       expires_at,created_by,created_at,client_label,role,
       person_name) VALUES(?,'agent',?,?, ?,?,?,?,?,?,?,?,?,?,?)`)
      .run(agentName, String(adminId), normalized,
        created.prefix, created.hash,
        JSON.stringify(input.scopes), input.projectScope,
        JSON.stringify(input.projectIds), expiresAt, actor, now,
        input.clientLabel, input.role, name).lastInsertRowid);
    if (mailSecret) {
      const enc = encryptMailboxPassword(mailSecret, password);
      if (enc) db.prepare(`INSERT INTO agent_mailboxes
        (token_id,email,person_name,password_enc,created_at,updated_at)
        VALUES(?,?,?,?,?,?) ON CONFLICT(token_id) DO UPDATE SET
        email=excluded.email,password_enc=excluded.password_enc,
        updated_at=excluded.updated_at`)
        .run(tokenId, normalized, name, enc, now, now);
    }
    for (const [suffix, category, value, purpose, scopes] of [
      ["SID_PASSWORD", "ai", password,
        `Heslo SiD/Control uctu ${normalized}; cte jen majitel`, null],
      ["MAIL_PASSWORD", "posta", password,
        `Heslo mailu ${normalized} (stejne jako SiD); synchronizace Mailcow: ${mailSync}`, null],
      ["API_KEY", "ai", created.value,
        `API klic AI uzivatele ${name}, role ${roleObj.label}`,
        input.scopes.join(", ")],
    ]) {
      const saved = upsertVault(db, {
        name: `${slugOf(normalized)}_${suffix}`, value,
        personName: name, category, purpose, scopes,
      }, actor, now);
      if (saved.error) throw new Error(saved.error);
      vault.push({ name: saved.entry.name, id: saved.entry.id,
        rotated: saved.rotated });
    }
    db.prepare(`INSERT INTO ai_account_provisioning
      (email,person_name,role,admin_user_id,sid_account_id,
       agent_token_id,mailbox_email,mail_sync,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(email) DO UPDATE SET person_name=excluded.person_name,
       role=excluded.role,admin_user_id=excluded.admin_user_id,
       sid_account_id=excluded.sid_account_id,
       agent_token_id=excluded.agent_token_id,
       mailbox_email=excluded.mailbox_email,
       mail_sync=excluded.mail_sync,updated_at=excluded.updated_at`)
      .run(normalized, name, roleObj.id, adminId, sidId, tokenId,
        normalized, mailSync, now, now);
    db.exec("COMMIT");
  } catch (e) {
    try { db.exec("ROLLBACK"); } catch {}
    return { error: e.message || "create_failed", status: 503 };
  }
  return { ok: true, email: normalized, personName: name,
    role: roleObj.id, roleLabel: roleObj.label,
    scopes: input.scopes, projectScope: input.projectScope,
    projectIds: input.projectIds, adminUserId: adminId,
    sidAccountId: sidId, agentTokenId: tokenId,
    agentName, mailboxEmail: normalized, mailSync, vault,
    expiresAt };
}
export function aiAccountStatus(db) {
  ensureAiAccountTables(db);
  return db.prepare(`SELECT email,person_name,role,
    admin_user_id,sid_account_id,agent_token_id,
    mailbox_email,mail_sync,updated_at
    FROM ai_account_provisioning ORDER BY email`).all()
    .map((r) => ({ email: r.email, personName: r.person_name,
      role: r.role, adminUserId: r.admin_user_id,
      sidAccountId: r.sid_account_id,
      agentTokenId: r.agent_token_id,
      mailboxEmail: r.mailbox_email, mailSync: r.mail_sync,
      updatedAt: r.updated_at }));
}
