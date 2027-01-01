// Jeden účet napříč Synthesis (1.20.82): majitel, AI kolegové
// i lidské účty. Diagnóza selhání Jiřího 25. 12. 2026 19:45:
// SiD účet může být pod jiným e-mailem než admin účet a alias
// neověřený, takže 1.20.82 účet nenašla; když se přihlásil
// e-mailem SiD, chyběl navázaný admin účet a přihlášení stejně
// selhalo. Kolegové měli jen agentní token, žádný účet pro
// přihlášení do chatu. Obnova hesla synchronizovala jen už
// propojený admin účet.
//
// Pravidla: admin účet se automaticky zakládá jen majiteli a
// kolegovi s aktivním agentním tokenem (schválená role od
// Sofie), nikdy běžnému rodiči jen za SiD účet. Rodič a
// dobrovolník používají tentýž SiD účet přes /v1/id/login a
// projekty; dobrovolnická plocha bere SiD heslo, když účet
// patří týmu/dobrovolníkovi s admin záznamem.
import { randomBytes, randomUUID } from "node:crypto";
import { normalizeEmail } from "./auth.mjs";
import { getAccountByEmailOrAlias, recordAccountLink } from "./identity.mjs";

export const OWNER_EMAILS = Object.freeze([
  "sarji@seznam.cz",
  "jirisar@tatovacesta.cz",
  "mallfuriionn@gmail.com",
]);

export function isOwnerEmail(email) {
  return OWNER_EMAILS.includes(normalizeEmail(email));
}

// E-maily, pod kterými může být účet téže osoby: majitel má
// tři známé e-maily (Jiří 25. 12. 2026 19:55), ostatní jen
// zadaný (alias řeší SiD).
export function loginEmailCandidates(email) {
  const e = normalizeEmail(email);
  return isOwnerEmail(e) ? [...OWNER_EMAILS] : [e];
}

// Ověřené aliasy majitele (1.20.82): živá diagnostika
// 25. 12. 2026 ukázala sarji@seznam.cz admin i SiD propojené
// se shodným hashem a jirisar@tatovacesta.cz v OWNER_EMAILS,
// ale mallfuriionn@gmail.com nikde. Všechny tři e-maily proto
// idempotentně patří jako ověřené aliasy k účtu majitele.
// Alias ani primární e-mail jiného účtu se nikdy nepřebírá.
export function ensureOwnerAliases(db, nowIso) {
  const ts = typeof nowIso === "function"
    ? nowIso() : new Date().toISOString();
  let account = null;
  try {
    for (const e of OWNER_EMAILS) {
      account = getAccountByEmailOrAlias(db, e);
      if (account) break;
    }
    if (!account) return null;
    for (const email of OWNER_EMAILS) {
      if (email === account.email) continue;
      const primary = db.prepare(
        "SELECT id FROM synthesis_accounts WHERE email = ?").get(email);
      if (primary && primary.id !== account.id) continue;
      const existing = db.prepare(
        "SELECT * FROM synthesis_account_aliases WHERE email = ?",
      ).get(email);
      if (existing && existing.account_id !== account.id) continue;
      if (existing) {
        if (!existing.verified_at) {
          db.prepare(
            `UPDATE synthesis_account_aliases
                SET verified_at = ?, token_hash = NULL,
                    token_expires_at = NULL WHERE id = ?`,
          ).run(ts, existing.id);
        }
      } else {
        db.prepare(
          `INSERT INTO synthesis_account_aliases
             (id, account_id, email, verified_at, token_hash,
              token_expires_at, created_at)
           VALUES (?, ?, ?, ?, NULL, NULL, ?)`,
        ).run(randomUUID(), account.id, email, ts, ts);
      }
    }
  } catch { return account; }
  return account;
}

function unusableHash() {
  const salt = randomBytes(16).toString("base64url");
  const hash = randomBytes(64).toString("base64url");
  return `scrypt$65536$8$1$${salt}$${hash}`;
}

// Aktivní agentní token = schválený kolega (Sofie, Klára,
// Tomáš, Nela i budoucí). Vrací jméno a rozsah projektů.
export function teamIdentityForEmail(db, email) {
  const e = normalizeEmail(email);
  if (isOwnerEmail(e)) {
    return { personName: "Jiří", scope: "all", owner: true };
  }
  try {
    const row = db.prepare(
      `SELECT person_name, project_scope FROM agent_tokens
        WHERE subject_email = ? AND revoked_at IS NULL
          AND expires_at > ?
        ORDER BY id DESC LIMIT 1`,
    ).get(e, new Date().toISOString());
    if (row) {
      return {
        personName: row.person_name ?? null,
        scope: row.project_scope === "all" ? "all" : "restricted",
        owner: false,
      };
    }
  } catch { /* tabulka tokenů nemusí existovat v testu */ }
  return null;
}

// Idempotentně zajistí propojený admin + SiD účet týmu.
// Heslo se nikdy nevymýšlí: bez hashe vznikne nepoužitelný
// hash a osoba si heslo nastaví jednorázovým odkazem.
export function provisionTeamAccount(db, {
  email, personName = null, scope = "restricted",
  passwordHash = null, nowIso,
}) {
  const e = normalizeEmail(email);
  const ts = nowIso();
  let admin = db.prepare(
    "SELECT * FROM admin_users WHERE email = ?").get(e) ?? null;
  if (!admin && isOwnerEmail(e)) {
    for (const alt of OWNER_EMAILS) {
      admin = db.prepare(
        "SELECT * FROM admin_users WHERE email = ?").get(alt) ?? null;
      if (admin) break;
    }
  }
  let account = getAccountByEmailOrAlias(db, e);
  if (!account && isOwnerEmail(e)) {
    for (const alt of OWNER_EMAILS) {
      account = getAccountByEmailOrAlias(db, alt);
      if (account) break;
    }
  }
  const hash = passwordHash ?? account?.password_hash ??
    admin?.password_hash ?? unusableHash();
  if (!admin) {
    const cols = db.prepare("PRAGMA table_info(admin_users)")
      .all().map((r) => r.name);
    const hasScope = cols.includes("project_scope");
    const info = hasScope
      ? db.prepare(
        `INSERT INTO admin_users
           (email, password_hash, project_scope, created_at,
            updated_at, person_name)
         VALUES (?, ?, ?, ?, ?, ?)`)
        .run(e, hash, scope, ts, ts, personName)
      : db.prepare(
        `INSERT INTO admin_users
           (email, password_hash, created_at, updated_at, person_name)
         VALUES (?, ?, ?, ?, ?)`)
        .run(e, hash, ts, ts, personName);
    admin = db.prepare("SELECT * FROM admin_users WHERE id = ?")
      .get(Number(info.lastInsertRowid));
  } else if (personName && !admin.person_name) {
    db.prepare("UPDATE admin_users SET person_name = ? WHERE id = ?")
      .run(personName, admin.id);
    admin = { ...admin, person_name: personName };
  }
  if (!account) {
    const id = randomUUID();
    db.prepare(
      `INSERT INTO synthesis_accounts
         (id, email, password_hash, language, status,
          verification_level, created_at, control_admin_user_id)
       VALUES (?, ?, ?, 'cs', 'active', 1, ?, ?)`,
    ).run(id, e, hash, ts, admin.id);
    account = db.prepare(
      "SELECT * FROM synthesis_accounts WHERE id = ?").get(id);
  } else if (!account.control_admin_user_id) {
    db.prepare(
      "UPDATE synthesis_accounts SET control_admin_user_id = ? WHERE id = ?",
    ).run(admin.id, account.id);
    account = { ...account, control_admin_user_id: admin.id };
  }
  if (isOwnerEmail(e)) ensureOwnerAliases(db, nowIso);
  recordAccountLink(db, account.id, "control",
    String(admin.id), admin.email, nowIso);
  return { admin, account };
}

// Nový hash platí všude: SiD i propojený admin účet (i když
// propojení zatím chybělo a e-maily se liší u majitele).
export function syncPasswordHash(db, account, passwordHash, nowIso) {
  db.prepare(
    "UPDATE synthesis_accounts SET password_hash = ? WHERE id = ?",
  ).run(passwordHash, account.id);
  let admin = account.control_admin_user_id
    ? db.prepare("SELECT * FROM admin_users WHERE id = ?")
      .get(account.control_admin_user_id)
    : null;
  if (!admin) {
    for (const e of loginEmailCandidates(account.email)) {
      admin = db.prepare(
        "SELECT * FROM admin_users WHERE email = ?").get(e) ?? null;
      if (admin) break;
    }
  }
  if (admin) {
    db.prepare(
      "UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?",
    ).run(passwordHash, nowIso(), admin.id);
    if (!account.control_admin_user_id) {
      db.prepare(
        "UPDATE synthesis_accounts SET control_admin_user_id = ? WHERE id = ?",
      ).run(admin.id, account.id);
    }
    recordAccountLink(db, account.id, "control",
      String(admin.id), admin.email, nowIso);
  }
  return admin;
}
