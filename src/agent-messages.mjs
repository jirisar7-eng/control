// Schránka zpráv/úkolů v Controlu (Jiří 16. 12. 2026 23:15):
// konektor sám není chat mezi Muse. Control drží zprávy jako
// relé: Sofie založí zprávu konkrétnímu dobrovolníkovi,
// dobrovolníkův Muse si ji přes jeho token vyzvedne, předá
// dobrovolníkovi a může poslat potvrzení/odpověď zpět.
// Jen interní projektová komunikace, opt-in dobrovolníka,
// RBAC a projektový rozsah, audit odeslání/přečtení/odpovědi.
// Zpráva není příkaz k akci mimo politiku a dobrovolník
// schvaluje akce svého Muse sám.

export const MESSAGE_STATUSES = [
  "new", "delivered", "read", "answered", "closed",
];
export const MESSAGE_PRIORITIES = ["low", "normal", "high"];
export const MESSAGE_MAX_LENGTH = 2000;

export function ensureAgentMessageTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_message_optins (
      subject_id TEXT PRIMARY KEY,
      subject_email TEXT,
      opted_in INTEGER NOT NULL DEFAULT 0,
      updated_by TEXT,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS agent_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_token_id INTEGER,
      sender_actor TEXT NOT NULL,
      recipient_subject_id TEXT,
      recipient_email TEXT,
      recipient_role TEXT,
      product_id TEXT,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'normal',
      status TEXT NOT NULL DEFAULT 'new',
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      delivered_at TEXT,
      read_at TEXT,
      answered_at TEXT,
      closed_at TEXT,
      reply_body TEXT,
      reply_actor TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_agent_messages_recipient
      ON agent_messages(recipient_subject_id, status, expires_at);
  `);
  const cols = db.prepare("PRAGMA table_info(agent_messages)")
    .all().map((r) => r.name);
  if (!cols.includes("recipient_token_id")) {
    db.exec("ALTER TABLE agent_messages ADD COLUMN recipient_token_id INTEGER");
  }
}

export function validateMessageInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const subject = typeof body.subject === "string"
    ? body.subject.trim() : "";
  if (!subject || subject.length > 160) return { error: "invalid_subject" };
  const text = typeof body.body === "string" ? body.body.trim() : "";
  if (!text || text.length > MESSAGE_MAX_LENGTH) {
    return { error: "invalid_message_body" };
  }
  const priority = body.priority ?? "normal";
  if (!MESSAGE_PRIORITIES.includes(priority)) {
    return { error: "invalid_priority" };
  }
  const recipientSubjectId = body.recipientSubjectId == null
    ? null : String(body.recipientSubjectId).trim();
  if (recipientSubjectId !== null &&
      !/^\d{1,18}$/.test(recipientSubjectId)) {
    return { error: "invalid_recipient" };
  }
  const recipientRole = typeof body.recipientRole === "string"
    ? body.recipientRole.trim() : null;
  if (recipientRole !== null && recipientRole !== "" &&
      !/^[a-z][a-z0-9_-]{1,39}$/.test(recipientRole)) {
    return { error: "invalid_recipient_role" };
  }
  if (!recipientSubjectId && !recipientRole) {
    return { error: "recipient_required" };
  }
  // Konkrétní člověk XOR role: obojí najednou by zprávu
  // určenou jednomu dobrovolníkovi zpřístupnilo celé roli.
  if (recipientSubjectId && recipientRole) {
    return { error: "recipient_ambiguous" };
  }
  const expiresDays = body.expiresDays ?? 14;
  if (!Number.isInteger(expiresDays) || expiresDays < 1 ||
      expiresDays > 90) {
    return { error: "invalid_expiry" };
  }
  return {
    subject, body: text, priority,
    recipientSubjectId, recipientRole: recipientRole || null,
    expiresDays,
  };
}

export function messageView(row) {
  const expired = row.status !== "closed" &&
    Date.parse(row.expires_at) <= Date.now();
  return {
    id: Number(row.id),
    senderActor: row.sender_actor,
    recipientTokenId: row.recipient_token_id == null
      ? null : Number(row.recipient_token_id),
    recipientSubjectId: row.recipient_subject_id,
    recipientEmail: row.recipient_email,
    recipientRole: row.recipient_role,
    productId: row.product_id,
    subject: row.subject,
    body: row.body,
    priority: row.priority,
    status: expired ? "expired" : row.status,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    deliveredAt: row.delivered_at,
    readAt: row.read_at,
    answeredAt: row.answered_at,
    closedAt: row.closed_at,
    replyBody: row.reply_body,
    replyActor: row.reply_actor,
  };
}

export function volunteerOptedIn(db, subjectId) {
  const row = db.prepare(
    "SELECT opted_in FROM agent_message_optins WHERE subject_id = ?",
  ).get(String(subjectId));
  return Boolean(row && row.opted_in);
}
