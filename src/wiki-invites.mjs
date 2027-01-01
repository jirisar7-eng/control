// Wiki pozvánky pro externí AI (Jiřího GPT) — agentní
// správa jen hlavní AI Sofií (1.20.61, příprava po Wiki).
// Schéma wiki_invites je shodné s živou Wiki vlnou 1.20.60
// (id, label, code_hash, created_by, created_at,
// expires_at, revoked_at, last_used_at), aby šel modul při
// sloučení s Wiki přenést bez migrace dat. Kód se ukáže
// právě jednou volající, v DB je jen SHA-256 hash; audit
// ani seznam hodnotu ani hash nikdy nenesou.
import { createHash, randomBytes, randomUUID } from "node:crypto";

export const WIKI_INVITE_MIN_DAYS = 1;
export const WIKI_INVITE_MAX_DAYS = 365;
export const WIKI_INVITE_DEFAULT_DAYS = 90;

export function ensureWikiInviteTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS wiki_invites (
      id TEXT PRIMARY KEY, label TEXT NOT NULL DEFAULT '',
      code_hash TEXT NOT NULL UNIQUE,
      created_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL, expires_at TEXT NOT NULL,
      revoked_at TEXT, last_used_at TEXT,
      role TEXT NOT NULL DEFAULT 'externi-ai-zapis');
  `);
  const cols = db.prepare("PRAGMA table_info(wiki_invites)")
    .all().map((r) => r.name);
  if (!cols.includes("role")) {
    db.exec("ALTER TABLE wiki_invites ADD COLUMN role " +
      "TEXT NOT NULL DEFAULT 'externi-ai-zapis'");
  }
  if (!cols.includes("audience")) {
    db.exec("ALTER TABLE wiki_invites ADD COLUMN audience " +
      "TEXT NOT NULL DEFAULT 'synthesis-wiki'");
  }
  db.exec("UPDATE wiki_invites SET audience='synthesis-wiki' " +
    "WHERE audience IS NULL OR audience=''");
}

const now = () => new Date().toISOString();
export const wikiInviteCodeHash = (code) =>
  createHash("sha256").update(String(code)).digest("hex");

// Platnost: celé dny 1–365; cokoli jiného je chyba vstupu,
// ne tiché oříznutí (volající musí vědět, co vydal).
export function validateWikiInviteInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const label = String(body.label ?? "Externí AI").trim()
    .replace(/\s+/g, " ");
  if (!label || label.length > 120 ||
      /[\u0000-\u001f\u007f]/.test(label)) {
    return { error: "invalid_label" };
  }
  const days = body.expiresDays === undefined
    ? WIKI_INVITE_DEFAULT_DAYS : Number(body.expiresDays);
  if (!Number.isInteger(days) ||
      days < WIKI_INVITE_MIN_DAYS ||
      days > WIKI_INVITE_MAX_DAYS) {
    return { error: "invalid_expires_days" };
  }
  return { label, days };
}

export function wikiInviteCreate(db, { label, days, createdBy }) {
  const code = `wiki_${randomBytes(24).toString("base64url")}`;
  const id = randomUUID();
  const createdAt = now();
  const expiresAt = new Date(
    Date.now() + days * 86_400_000).toISOString();
  db.prepare(`INSERT INTO wiki_invites (id, label, code_hash,
    created_by, created_at, expires_at) VALUES (?,?,?,?,?,?)`)
    .run(id, label, wikiInviteCodeHash(code), createdBy,
      createdAt, expiresAt);
  // Kód vracíme právě jednou a jen volající; dál žije jen
  // jako hash výše.
  return { id, label, code, createdBy, createdAt, expiresAt,
    status: "active" };
}

export function wikiInvites(db) {
  return db.prepare(
    `SELECT id, label, created_by, created_at, expires_at,
     revoked_at, last_used_at FROM wiki_invites
     ORDER BY created_at DESC`).all().map((r) => ({
    id: r.id, label: r.label, createdBy: r.created_by,
    createdAt: r.created_at, expiresAt: r.expires_at,
    revokedAt: r.revoked_at, lastUsedAt: r.last_used_at,
    status: r.revoked_at ? "revoked"
      : Date.parse(r.expires_at) <= Date.now()
        ? "expired" : "active",
  }));
}

// Okamžité zneplatnění; opakované zneplatnění i neznámé id
// vrací false (volající odpoví 404), historie zůstává.
export function wikiInviteRevoke(db, id) {
  const info = db.prepare(
    `UPDATE wiki_invites SET revoked_at=?
     WHERE id=? AND revoked_at IS NULL`,
  ).run(now(), String(id));
  return Number(info.changes) > 0;
}

// Ověření kódu pozvánky pro Wiki přístup externí AI:
// zneplatněný i expirovaný kód neplatí okamžitě.
export function wikiInviteResolve(db, code) {
  if (typeof code !== "string" || code.length < 20) return null;
  const row = db.prepare(
    "SELECT * FROM wiki_invites WHERE code_hash = ?",
  ).get(wikiInviteCodeHash(code));
  if (!row || row.revoked_at ||
      Date.parse(row.expires_at) <= Date.now()) return null;
  if (row.audience !== "synthesis-wiki") return null;
  db.prepare("UPDATE wiki_invites SET last_used_at=? WHERE id=?")
    .run(now(), row.id);
  return row;
}
