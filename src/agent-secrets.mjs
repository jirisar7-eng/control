// Jednorázové předání tajemství mezi agenty (1.20.55,
// Jiří 23. 12. 2026 17:11 „Tak to dodělej“): hlavní AI
// (Sofie) uloží tajemství pro konkrétní kolegyni, hodnota
// je v DB jen šifrovaně (AES-256-GCM, klíč jen v serverovém
// prostředí CONTROL_SECRET_HANDOFF_KEY, záložně
// CONTROL_MAILBOX_ENCRYPTION_KEY, min. 32 znaků) a nikdy
// není ve zprávě schránky, logu ani auditu. Kolegyně si
// ho přes API vyzvedne právě jednou; po vyzvednutí se
// šifrovaná hodnota smaže a záznam zneplatní. Platnost
// je omezená expirací, po ní se hodnota maže. Audit nese
// jen metadata (id, popisek, odesílatel, příjemce, časy).
import { createCipheriv, createDecipheriv, createHash,
  randomBytes } from "node:crypto";

export function ensureAgentSecretTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_secret_handoffs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_token_id INTEGER NOT NULL,
      sender_actor TEXT NOT NULL,
      recipient_token_id INTEGER NOT NULL,
      recipient_name TEXT NOT NULL,
      label TEXT NOT NULL,
      purpose TEXT,
      value_enc TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      claimed_at TEXT,
      revoked_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_agent_secret_recipient
      ON agent_secret_handoffs(recipient_token_id, status);
  `);
}

function handoffKey(env = process.env) {
  const secret = env.CONTROL_SECRET_HANDOFF_KEY ??
    env.CONTROL_MAILBOX_ENCRYPTION_KEY ?? null;
  if (typeof secret !== "string" || secret.length < 32) {
    return null;
  }
  return createHash("sha256").update(secret).digest();
}
export function secretHandoffAvailable(env = process.env) {
  return handoffKey(env) !== null;
}
export function encryptHandoffValue(value, env = process.env) {
  const key = handoffKey(env);
  if (!key) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(value, "utf8"),
    cipher.final()]);
  return ["v1", iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    enc.toString("base64url")].join(".");
}
export function decryptHandoffValue(stored, env = process.env) {
  const key = handoffKey(env);
  if (!key || typeof stored !== "string") return null;
  const [v, iv, tag, enc] = stored.split(".");
  if (v !== "v1" || !iv || !tag || !enc) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key,
      Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(
      Buffer.from(enc, "base64url")), decipher.final()])
      .toString("utf8");
  } catch { return null; }
}

// Metadata záznamu; hodnota se nikdy nevrací v seznamu.
export function secretHandoffView(row, now = new Date()) {
  if (!row) return null;
  const expired = row.status === "pending" &&
    new Date(row.expires_at) <= now;
  return {
    id: Number(row.id),
    label: row.label,
    purpose: row.purpose ?? null,
    senderActor: row.sender_actor,
    senderTokenId: Number(row.sender_token_id),
    recipientTokenId: Number(row.recipient_token_id),
    recipientName: row.recipient_name,
    status: expired ? "expired" : row.status,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    claimedAt: row.claimed_at ?? null,
    revokedAt: row.revoked_at ?? null,
  };
}

// Expirované hodnoty se mažou, ať v DB neleží déle, než
// je nutné. Vrací počet smazaných.
export function purgeExpiredSecrets(db, nowIso) {
  const info = db.prepare(
    `UPDATE agent_secret_handoffs
        SET status = 'expired', value_enc = NULL
      WHERE status = 'pending' AND expires_at <= ?`,
  ).run(nowIso);
  return Number(info.changes);
}
