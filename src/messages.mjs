// Odesílání zpráv přes systém Synthesis (22. 12. 2026).
//
// Rozdělení odpovědnosti:
// - Synthesis ID vlastní identitu, adresář kontaktů, souhlas
//   s kontaktováním, blokace a pairwise pseudonymy per projekt.
// - Control vlastní role a licence (dobrovolník / člen týmu),
//   registr projektů a oprávnění k broadcastu; zprávy týmu,
//   dobrovolníků a agentů jedou přes tutéž vrstvu.
// - Projekty vlastní obsahové zprávy (CoParent, podpora) a přes
//   API používají společnou vrstvu; vlastní schránky nestaví.
// - Táta má právo si ponechává administraci vlastních účtů.
// - Dítě nemá volný chat ani zprávy cizím lidem: účty Synthesis
//   ID jsou účty dospělých, dětské profily do zpráv nevstupují.
//
// Klíčový scénář (Jiří 22. 12. 2026 13:15): rodič s trapným
// e-mailem napíše podání (úřad, soud, OSPOD, škola) přes systém
// a ven odejde pod slušným aliasem @tatovacesta.cz navázaným na
// jeho Synthesis ID; odpovědi se vrací přes systém do schránky.
// Alias jen ověřeným rodičům, patička říká, že za obsah odpovídá
// odesílatel, skutečný e-mail rodiče se příjemci neukazuje.
// Produkční odesílání (Mailcow) se tady neimplementuje: podání
// se lokálně zařadí do fronty a doručovací callback provozovatele
// ho v produkci odešle; příchozí odpověď se páruje podle aliasu.
//
// Audit nese jen metadata, nikdy obsah zprávy ani podání.
import {
  createCipheriv, createDecipheriv, createHash, randomBytes,
  randomUUID,
} from "node:crypto";
import {
  accountEntitlement, consentGranted, getAccountById, isTestAccount,
} from "./identity.mjs";

export const MESSAGE_MAX_LENGTH = 4000;
export const SUBMISSION_MAX_LENGTH = 20000;
export const ALIAS_DOMAIN = "tatovacesta.cz";
// Alias pro podání jen ověřeným rodičům: úroveň SYN-ID-2 a výš
// (jméno ověřené mikroplatbou, doklad, datová schránka).
export const ALIAS_MIN_VERIFICATION_LEVEL = 2;
export const SUBMISSION_FOOTER = {
  cs: "\n\n---\nOdesláno přes systém Synthesis (alias " +
    "@tatovacesta.cz). Za obsah této zprávy odpovídá " +
    "odesílatel; odpověď prosím pošlete na adresu aliasu, " +
    "doručí se mu do schránky Synthesis.",
  sk: "\n\n---\nOdoslané cez systém Synthesis (alias " +
    "@tatovacesta.cz). Za obsah tejto správy zodpovedá " +
    "odosielateľ; odpoveď prosím pošlite na adresu aliasu, " +
    "doručí sa mu do schránky Synthesis.",
};
const BLOCKED_ATTACHMENT_TYPES = new Set([
  "application/x-msdownload", "application/x-executable",
  "application/x-sh", "application/x-bat", "text/x-script",
]);
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_ATTACHMENTS = 5;

export function ensureMessageTables(db) {
  const aliasCols = db.prepare(
    "PRAGMA table_info(synthesis_mail_aliases)").all()
    .map((r) => r.name);
  db.exec(`
    CREATE TABLE IF NOT EXISTS synthesis_message_profiles (
      account_id TEXT PRIMARY KEY
        REFERENCES synthesis_accounts(id) ON DELETE CASCADE,
      public_name TEXT NOT NULL DEFAULT '',
      contact_consent INTEGER NOT NULL DEFAULT 0,
      discoverable INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS synthesis_message_blocks (
      blocker_account_id TEXT NOT NULL,
      blocked_account_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (blocker_account_id, blocked_account_id)
    );
    CREATE TABLE IF NOT EXISTS synthesis_conversations (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('direct','team','submission')),
      created_at TEXT NOT NULL,
      last_message_at TEXT
    );
    CREATE TABLE IF NOT EXISTS synthesis_conversation_participants (
      conversation_id TEXT NOT NULL
        REFERENCES synthesis_conversations(id) ON DELETE CASCADE,
      account_id TEXT NOT NULL,
      pseudonym TEXT NOT NULL,
      last_read_at TEXT,
      PRIMARY KEY (conversation_id, account_id)
    );
    CREATE TABLE IF NOT EXISTS synthesis_messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL
        REFERENCES synthesis_conversations(id) ON DELETE CASCADE,
      sender_account_id TEXT NOT NULL,
      sender_pseudonym TEXT NOT NULL,
      body TEXT NOT NULL,
      attachments_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_synthesis_messages_conv
      ON synthesis_messages(conversation_id, created_at);
    CREATE TABLE IF NOT EXISTS synthesis_message_reports (
      id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL,
      reporter_account_id TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open'
        CHECK (status IN ('open','reviewed','dismissed')),
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS synthesis_mail_aliases (
      alias TEXT PRIMARY KEY,
      account_id TEXT NOT NULL
        REFERENCES synthesis_accounts(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','revoked')),
      kind TEXT NOT NULL DEFAULT 'submission'
        CHECK (kind IN ('submission','project')),
      verification_level INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      revoked_at TEXT
    );
    CREATE TABLE IF NOT EXISTS synthesis_submissions (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      alias TEXT NOT NULL,
      recipient TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      attachments_json TEXT NOT NULL DEFAULT '[]',
      verification_level INTEGER NOT NULL,
      backup_json TEXT,
      backup_checksum TEXT,
      status TEXT NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued','sent','delivered','failed')),
      conversation_id TEXT,
      created_at TEXT NOT NULL,
      sent_at TEXT,
      delivered_at TEXT
    );
    CREATE TABLE IF NOT EXISTS synthesis_attachment_scans (
      id TEXT PRIMARY KEY,
      sha256 TEXT NOT NULL,
      declared_type TEXT NOT NULL DEFAULT '',
      detected_type TEXT NOT NULL DEFAULT '',
      size INTEGER NOT NULL,
      result TEXT NOT NULL
        CHECK (result IN ('clean','infected','rejected')),
      scanner TEXT NOT NULL DEFAULT 'local',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS synthesis_submission_events (
      id TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL,
      event TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  const colsOf = (table) => db.prepare(
    `PRAGMA table_info(${table})`).all().map((r) => r.name);
  if (!colsOf("synthesis_mail_aliases").includes("kind")) {
    db.exec(`ALTER TABLE synthesis_mail_aliases ADD COLUMN
      kind TEXT NOT NULL DEFAULT 'submission'`);
  }
  for (const col of ["backup_json", "backup_checksum"]) {
    if (!colsOf("synthesis_submissions").includes(col)) {
      db.exec(`ALTER TABLE synthesis_submissions
        ADD COLUMN ${col} TEXT`);
    }
  }
  if (!colsOf("synthesis_messages").includes("attachments_json")) {
    db.exec(`ALTER TABLE synthesis_messages ADD COLUMN
      attachments_json TEXT NOT NULL DEFAULT '[]'`);
  }
}

function fail(status, reason) { return { ok: false, status, reason }; }

export function ensurePseudonym(db, accountId, productId, nowIso) {
  const row = db.prepare(
    `SELECT pseudonym FROM synthesis_project_connections
      WHERE account_id = ? AND product_id = ?`,
  ).get(accountId, productId);
  if (row) return row.pseudonym;
  const pseudonym = `syn-${randomUUID()}`;
  db.prepare(
    `INSERT INTO synthesis_project_connections
       (account_id, product_id, pseudonym, first_connected_at)
     VALUES (?, ?, ?, ?)`,
  ).run(accountId, productId, pseudonym, nowIso);
  return pseudonym;
}

function accountByPseudonym(db, productId, pseudonym) {
  const row = db.prepare(
    `SELECT account_id FROM synthesis_project_connections
      WHERE product_id = ? AND pseudonym = ?`,
  ).get(productId, pseudonym);
  return row ? getAccountById(db, row.account_id) : null;
}

export function messageProfile(db, accountId) {
  const row = db.prepare(
    "SELECT * FROM synthesis_message_profiles WHERE account_id = ?",
  ).get(accountId);
  return {
    publicName: row?.public_name ?? "",
    contactConsent: Boolean(row?.contact_consent),
    discoverable: Boolean(row?.discoverable),
  };
}

export function setMessageProfile(db, accountId, input, nowIso) {
  const publicName = typeof input?.publicName === "string"
    ? input.publicName.trim().slice(0, 80) : "";
  db.prepare(
    `INSERT INTO synthesis_message_profiles
       (account_id, public_name, contact_consent, discoverable,
        updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(account_id) DO UPDATE SET
       public_name = excluded.public_name,
       contact_consent = excluded.contact_consent,
       discoverable = excluded.discoverable,
       updated_at = excluded.updated_at`,
  ).run(accountId, publicName,
    input?.contactConsent ? 1 : 0,
    input?.discoverable ? 1 : 0, nowIso);
  return messageProfile(db, accountId);
}

function blockedEitherWay(db, a, b) {
  return Boolean(db.prepare(
    `SELECT 1 FROM synthesis_message_blocks
      WHERE (blocker_account_id = ? AND blocked_account_id = ?)
         OR (blocker_account_id = ? AND blocked_account_id = ?)`,
  ).get(a, b, b, a));
}

function roleLabel(db, accountId, productId) {
  if (accountEntitlement(db, accountId, productId,
    "team:member").granted) return "team";
  if (accountEntitlement(db, accountId, productId,
    "volunteer").granted) return "volunteer";
  return "parent";
}

// Adresář podle role/projektu: jen účty se souhlasem
// s kontaktováním a viditelností, veřejné jméno zvolené
// uživatelem (nikdy neveřejné jméno z registrace ani e-mail),
// pseudonym projektu. Testovací účty jen mezi sebou.
export function messageDirectory(db, requester, productId, nowIso) {
  if (!consentGranted(db, requester.id)) return [];
  const rows = db.prepare(
    `SELECT a.*, p.public_name FROM synthesis_accounts a
       JOIN synthesis_message_profiles p ON p.account_id = a.id
      WHERE a.status = 'active' AND a.merged_into IS NULL
        AND p.contact_consent = 1 AND p.discoverable = 1
        AND a.id <> ?`,
  ).all(requester.id);
  const requesterTest = isTestAccount(requester);
  return rows
    .filter((r) => isTestAccount(r) === requesterTest)
    .filter((r) => !blockedEitherWay(db, requester.id, r.id))
    .map((r) => ({
      pseudonym: ensurePseudonym(db, r.id, productId, nowIso),
      publicName: r.public_name || "Rodič Synthesis",
      role: roleLabel(db, r.id, productId),
      productId,
    }));
}

function canContact(db, sender, recipient) {
  if (!sender || !recipient) return fail(404, "recipient_not_found");
  if (sender.id === recipient.id) return fail(400, "self_message");
  if (recipient.status !== "active" || recipient.merged_into) {
    return fail(404, "recipient_not_found");
  }
  if (isTestAccount(sender) !== isTestAccount(recipient)) {
    return fail(403, "test_account_boundary");
  }
  if (!consentGranted(db, sender.id) ||
      !consentGranted(db, recipient.id)) {
    return fail(403, "consent_required");
  }
  if (!messageProfile(db, recipient.id).contactConsent) {
    return fail(403, "contact_consent_required");
  }
  if (blockedEitherWay(db, sender.id, recipient.id)) {
    return fail(403, "blocked");
  }
  return { ok: true };
}

function validBody(body, max = MESSAGE_MAX_LENGTH) {
  return typeof body === "string" && body.trim().length > 0 &&
    body.length <= max;
}

function addMessage(db, conversationId, sender, productId, body,
  nowIso, attachments = []) {
  const id = randomUUID();
  const pseudonym = ensurePseudonym(db, sender.id, productId, nowIso);
  db.prepare(
    `INSERT INTO synthesis_messages
       (id, conversation_id, sender_account_id,
        sender_pseudonym, body, attachments_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, conversationId, sender.id, pseudonym, body,
    JSON.stringify(attachments), nowIso);
  db.prepare(
    `UPDATE synthesis_conversations SET last_message_at = ?
      WHERE id = ?`,
  ).run(nowIso, conversationId);
  return { id, conversationId, senderPseudonym: pseudonym,
    body, attachments, createdAt: nowIso };
}

function createConversation(db, productId, kind, participants, nowIso) {
  const id = randomUUID();
  db.prepare(
    `INSERT INTO synthesis_conversations
       (id, product_id, kind, created_at) VALUES (?, ?, ?, ?)`,
  ).run(id, productId, kind, nowIso);
  for (const account of participants) {
    db.prepare(
      `INSERT INTO synthesis_conversation_participants
         (conversation_id, account_id, pseudonym)
       VALUES (?, ?, ?)`,
    ).run(id, account.id,
      ensurePseudonym(db, account.id, productId, nowIso));
  }
  return id;
}

export function startDirectConversation(db, sender,
  { productId, recipientPseudonym, body, attachments, scanner },
  nowIso) {
  if (!validBody(body)) return fail(400, "invalid_body");
  const att = processAttachments(db, attachments, nowIso, scanner);
  if (!att.ok) return att;
  const recipient = accountByPseudonym(db, productId, recipientPseudonym);
  const check = canContact(db, sender, recipient);
  if (!check.ok) return check;
  const existing = db.prepare(
    `SELECT c.id FROM synthesis_conversations c
       JOIN synthesis_conversation_participants p1
         ON p1.conversation_id = c.id AND p1.account_id = ?
       JOIN synthesis_conversation_participants p2
         ON p2.conversation_id = c.id AND p2.account_id = ?
      WHERE c.product_id = ? AND c.kind = 'direct'`,
  ).get(sender.id, recipient.id, productId);
  const conversationId = existing?.id ??
    createConversation(db, productId, "direct",
      [sender, recipient], nowIso);
  const message = addMessage(db, conversationId, sender,
    productId, body.trim(), nowIso, att.list);
  return { ok: true, conversationId, message };
}

// Broadcast týmu: jen role s oprávněním messages:broadcast
// (licence člena týmu), příjemci jen tým/dobrovolníci projektu
// se souhlasem s kontaktováním, bez blokací.
export function startTeamBroadcast(db, sender,
  { productId, body, attachments, scanner }, nowIso) {
  if (!validBody(body)) return fail(400, "invalid_body");
  const att = processAttachments(db, attachments, nowIso, scanner);
  if (!att.ok) return att;
  if (!accountEntitlement(db, sender.id, productId,
    "messages:broadcast").granted) {
    return fail(403, "broadcast_not_allowed");
  }
  if (!consentGranted(db, sender.id)) {
    return fail(403, "consent_required");
  }
  const candidates = db.prepare(
    `SELECT a.* FROM synthesis_accounts a
       JOIN synthesis_message_profiles p ON p.account_id = a.id
      WHERE a.status = 'active' AND a.merged_into IS NULL
        AND p.contact_consent = 1 AND a.id <> ?`,
  ).all(sender.id).filter((r) =>
    isTestAccount(r) === isTestAccount(sender) &&
    !blockedEitherWay(db, sender.id, r.id) &&
    ["team", "volunteer"].includes(roleLabel(db, r.id, productId)));
  if (candidates.length === 0) return fail(409, "no_recipients");
  const conversationId = createConversation(db, productId, "team",
    [sender, ...candidates], nowIso);
  const message = addMessage(db, conversationId, sender,
    productId, body.trim(), nowIso, att.list);
  return { ok: true, conversationId, message,
    recipients: candidates.length };
}

export function listConversations(db, accountId) {
  const rows = db.prepare(
    `SELECT c.*, p.last_read_at FROM synthesis_conversations c
       JOIN synthesis_conversation_participants p
         ON p.conversation_id = c.id AND p.account_id = ?
      ORDER BY COALESCE(c.last_message_at, c.created_at) DESC`,
  ).all(accountId);
  return rows.map((c) => {
    const unread = db.prepare(
      `SELECT COUNT(*) AS n FROM synthesis_messages
        WHERE conversation_id = ? AND sender_account_id <> ?
          AND (? IS NULL OR created_at > ?)`,
    ).get(c.id, accountId, c.last_read_at, c.last_read_at).n;
    const participants = db.prepare(
      `SELECT pseudonym FROM synthesis_conversation_participants
        WHERE conversation_id = ? AND account_id <> ?`,
    ).all(c.id, accountId).map((r) => r.pseudonym);
    return { id: c.id, productId: c.product_id, kind: c.kind,
      participants, unread, lastMessageAt: c.last_message_at };
  });
}

function participant(db, conversationId, accountId) {
  return db.prepare(
    `SELECT * FROM synthesis_conversation_participants
      WHERE conversation_id = ? AND account_id = ?`,
  ).get(conversationId, accountId);
}

export function getConversation(db, accountId, conversationId) {
  const conv = db.prepare(
    "SELECT * FROM synthesis_conversations WHERE id = ?",
  ).get(conversationId);
  if (!conv || !participant(db, conversationId, accountId)) {
    return fail(404, "conversation_not_found");
  }
  const messages = db.prepare(
    `SELECT * FROM synthesis_messages
      WHERE conversation_id = ? ORDER BY created_at, id`,
  ).all(conversationId).map((m) => ({
    id: m.id, senderPseudonym: m.sender_pseudonym,
    mine: m.sender_account_id === accountId,
    body: m.body,
    attachments: JSON.parse(m.attachments_json ?? "[]"),
    createdAt: m.created_at,
  }));
  return { ok: true, conversation: {
    id: conv.id, productId: conv.product_id, kind: conv.kind,
    messages } };
}

export function replyToConversation(db, sender,
  conversationId, body, nowIso, attachments, scanner) {
  if (!validBody(body)) return fail(400, "invalid_body");
  const att = processAttachments(db, attachments, nowIso, scanner);
  if (!att.ok) return att;
  const conv = db.prepare(
    "SELECT * FROM synthesis_conversations WHERE id = ?",
  ).get(conversationId);
  if (!conv || !participant(db, conversationId, sender.id)) {
    return fail(404, "conversation_not_found");
  }
  if (!consentGranted(db, sender.id)) {
    return fail(403, "consent_required");
  }
  // Blokace nebo odvolaný souhlas příjemce zastaví další zprávy
  // okamžitě, i v existující konverzaci.
  const others = db.prepare(
    `SELECT account_id FROM synthesis_conversation_participants
      WHERE conversation_id = ? AND account_id <> ?`,
  ).all(conversationId, sender.id);
  for (const other of others) {
    if (blockedEitherWay(db, sender.id, other.account_id)) {
      return fail(403, "blocked");
    }
    if (conv.kind === "direct" &&
        !messageProfile(db, other.account_id).contactConsent) {
      return fail(403, "contact_consent_required");
    }
  }
  const message = addMessage(db, conversationId, sender,
    conv.product_id, body.trim(), nowIso, att.list);
  return { ok: true, message };
}

export function markConversationRead(db, accountId, conversationId, nowIso) {
  if (!participant(db, conversationId, accountId)) {
    return fail(404, "conversation_not_found");
  }
  db.prepare(
    `UPDATE synthesis_conversation_participants
        SET last_read_at = ?
      WHERE conversation_id = ? AND account_id = ?`,
  ).run(nowIso, conversationId, accountId);
  return { ok: true };
}

export function blockByPseudonym(db, blocker,
  { productId, pseudonym }, nowIso) {
  const target = accountByPseudonym(db, productId, pseudonym);
  if (!target || target.id === blocker.id) {
    return fail(404, "recipient_not_found");
  }
  db.prepare(
    `INSERT OR IGNORE INTO synthesis_message_blocks
       (blocker_account_id, blocked_account_id, created_at)
     VALUES (?, ?, ?)`,
  ).run(blocker.id, target.id, nowIso);
  return { ok: true };
}

export function unblockByPseudonym(db, blocker, { productId, pseudonym }) {
  const target = accountByPseudonym(db, productId, pseudonym);
  if (!target) return fail(404, "recipient_not_found");
  db.prepare(
    `DELETE FROM synthesis_message_blocks
      WHERE blocker_account_id = ? AND blocked_account_id = ?`,
  ).run(blocker.id, target.id);
  return { ok: true };
}

export function reportMessage(db, reporter, messageId, reason, nowIso) {
  const message = db.prepare(
    "SELECT * FROM synthesis_messages WHERE id = ?",
  ).get(messageId);
  if (!message ||
      !participant(db, message.conversation_id, reporter.id)) {
    return fail(404, "message_not_found");
  }
  const id = randomUUID();
  db.prepare(
    `INSERT INTO synthesis_message_reports
       (id, message_id, reporter_account_id, reason, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(id, messageId, reporter.id,
    String(reason ?? "").slice(0, 500), nowIso);
  return { ok: true, reportId: id };
}

// ---- Alias @tatovacesta.cz a podání přes systém ----

export function requestMailAlias(db, account, localPart, nowIso,
  kind = "submission") {
  if (!consentGranted(db, account.id)) {
    return fail(403, "consent_required");
  }
  if ((account.verification_level ?? 0) <
      ALIAS_MIN_VERIFICATION_LEVEL) {
    return fail(403, "verification_level_required");
  }
  const local = String(localPart ?? "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,40}$/.test(local) ||
      ["admin", "sofie", "podpora", "info", "postmaster",
        "noreply", "system"].includes(local)) {
    return fail(400, "invalid_alias");
  }
  const alias = `${local}@${ALIAS_DOMAIN}`;
  const owner = resolveEmailOwner(db, alias);
  if (!owner.ok || (owner.accountId &&
      owner.accountId !== account.id)) {
    return fail(409, "alias_taken");
  }
  const existing = db.prepare(
    "SELECT * FROM synthesis_mail_aliases WHERE alias = ?",
  ).get(alias);
  if (existing && existing.account_id !== account.id) {
    return fail(409, "alias_taken");
  }
  if (!existing) {
    db.prepare(
      `INSERT INTO synthesis_mail_aliases
         (alias, account_id, kind, verification_level, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(alias, account.id,
      kind === "project" ? "project" : "submission",
      account.verification_level, nowIso);
  } else if (existing.status !== "active") {
    return fail(409, "alias_revoked");
  }
  return { ok: true, alias,
    verificationLevel: account.verification_level };
}

export function listMailAliases(db, accountId) {
  return db.prepare(
    `SELECT alias, status, verification_level, created_at
       FROM synthesis_mail_aliases WHERE account_id = ?`,
  ).all(accountId).map((r) => ({ alias: r.alias, status: r.status,
    verificationLevel: r.verification_level,
    createdAt: r.created_at }));
}

// Přílohy (Jiří 22. 12. 2026 13:16): PDF a další běžné
// dokumenty/obrázky jen po antivirové kontrole. Skutečný typ
// se určuje z obsahu (magic bytes), ne z přípony ani hlavičky.
// Sken běží před uložením i před odesláním (stav u záznamu);
// nakažená příloha se odmítne a zaloguje jen otisk a výsledek,
// nikdy obsah. Lokální skener je rozhraní: v produkci ho
// nahradí ClamAV ekosystému (u Táty) přes stejný kontrakt
// scan(buffer) -> { clean, scanner }.
export const ALLOWED_ATTACHMENT_TYPES = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpeg",
  "image/webp": "webp",
  "text/plain": "txt",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.oasis.opendocument.text": "odt",
};
const EICAR = "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR" +
  "-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";

export function detectAttachmentType(buffer) {
  if (buffer.subarray(0, 4).toString("latin1") === "%PDF") return "pdf";
  if (buffer[0] === 0x89 && buffer[1] === 0x50) return "png";
  if (buffer[0] === 0xff && buffer[1] === 0xd8) return "jpeg";
  if (buffer.subarray(0, 4).toString("latin1") === "RIFF" &&
      buffer.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  if (buffer[0] === 0x50 && buffer[1] === 0x4b) return "zip-office";
  const text = buffer.subarray(0, 512).toString("utf8");
  if (!text.includes("\u0000")) return "txt";
  return "unknown";
}

export function localAttachmentScanner(buffer) {
  const infected = buffer.includes(Buffer.from(EICAR));
  return { clean: !infected, scanner: "local-test-scanner" };
}

export function processAttachments(db, attachments, nowIso,
  scanner = localAttachmentScanner) {
  if (attachments === undefined) return { ok: true, list: [] };
  if (!Array.isArray(attachments) ||
      attachments.length > MAX_ATTACHMENTS) {
    return fail(400, "invalid_attachments");
  }
  const list = [];
  for (const a of attachments) {
    const name = String(a?.name ?? "").slice(0, 120);
    const declaredType = String(a?.type ?? "");
    const expected = ALLOWED_ATTACHMENT_TYPES[declaredType];
    let buffer = null;
    try {
      buffer = typeof a?.contentBase64 === "string"
        ? Buffer.from(a.contentBase64, "base64") : null;
    } catch { buffer = null; }
    if (!name || !expected || !buffer || buffer.length === 0 ||
        buffer.length > MAX_ATTACHMENT_BYTES ||
        /\.(exe|bat|sh|msi|scr|js)$/i.test(name)) {
      return fail(400, "attachment_rejected");
    }
    const detected = detectAttachmentType(buffer);
    const typeMatches = detected === expected ||
      (detected === "zip-office" &&
        ["docx", "xlsx", "odt"].includes(expected));
    const sha256 = createHash("sha256").update(buffer).digest("hex");
    const scan = typeMatches ? scanner(buffer)
      : { clean: false, scanner: "type-check" };
    const result = !typeMatches ? "rejected"
      : scan.clean ? "clean" : "infected";
    db.prepare(
      `INSERT INTO synthesis_attachment_scans
         (id, sha256, declared_type, detected_type, size,
          result, scanner, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(randomUUID(), sha256, declaredType, detected,
      buffer.length, result, scan.scanner ?? "local", nowIso);
    if (result !== "clean") {
      return fail(422, result === "infected"
        ? "attachment_infected" : "attachment_type_mismatch");
    }
    // Ukládají se jen metadata, otisk a výsledek skenu;
    // obsah přílohy lokální jádro nedrží.
    list.push({ name, size: buffer.length, type: declaredType,
      detectedType: detected, sha256, scanStatus: "clean",
      scanner: scan.scanner ?? "local" });
  }
  return { ok: true, list };
}

// Podání: náhled musí uživatel výslovně potvrdit
// (previewConfirmed), server přidá patičku, uloží záznam
// a zařadí do fronty. Skutečný e-mail rodiče v záznamu
// pro příjemce není; odesílatel je alias.
export function createSubmission(db, account, input, nowIso) {
  if (!input?.previewConfirmed) {
    return fail(400, "preview_confirmation_required");
  }
  const aliasRow = db.prepare(
    `SELECT * FROM synthesis_mail_aliases
      WHERE alias = ? AND account_id = ? AND status = 'active'`,
  ).get(String(input.alias ?? ""), account.id);
  if (!aliasRow) return fail(403, "alias_not_active");
  if ((account.verification_level ?? 0) <
      ALIAS_MIN_VERIFICATION_LEVEL) {
    return fail(403, "verification_level_required");
  }
  const recipient = String(input.recipient ?? "").trim();
  const subject = String(input.subject ?? "").trim().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient) || !subject ||
      !validBody(input.body, SUBMISSION_MAX_LENGTH)) {
    return fail(400, "invalid_submission");
  }
  const attachments = processAttachments(db, input.attachments, nowIso,
    input.scanner);
  if (!attachments.ok) return attachments;
  const language = account.language === "sk" ? "sk" : "cs";
  const body = input.body.trim() + SUBMISSION_FOOTER[language];
  const id = randomUUID();
  const conversationId = createConversation(db, "SYNTHESIS_ID",
    "submission", [account], nowIso);
  db.prepare(
    `INSERT INTO synthesis_submissions
       (id, account_id, alias, recipient, subject, body,
        attachments_json, verification_level, conversation_id,
        created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, account.id, aliasRow.alias, recipient, subject, body,
    JSON.stringify(attachments.list),
    account.verification_level, conversationId, nowIso);
  db.prepare(
    `INSERT INTO synthesis_submission_events
       (id, submission_id, event, created_at) VALUES (?, ?, ?, ?)`,
  ).run(randomUUID(), id, "queued", nowIso);
  addMessage(db, conversationId, account, "SYNTHESIS_ID",
    `${subject}\n\n${body}`, nowIso);
  storeSubmissionBackup(db, id);
  return { ok: true, submissionId: id, status: "queued",
    alias: aliasRow.alias, conversationId };
}

export function listSubmissions(db, accountId) {
  return db.prepare(
    `SELECT * FROM synthesis_submissions
      WHERE account_id = ? ORDER BY created_at DESC`,
  ).all(accountId).map((r) => ({
    id: r.id, alias: r.alias, recipient: r.recipient,
    subject: r.subject, status: r.status,
    verificationLevel: r.verification_level,
    attachments: JSON.parse(r.attachments_json),
    createdAt: r.created_at, sentAt: r.sent_at,
    deliveredAt: r.delivered_at,
    conversationId: r.conversation_id,
  }));
}

// Doručovací callback provozovatele (v produkci Mailcow):
// posune stav podání a zapíše doručenku jako událost.
export function markSubmissionStatus(db, submissionId, status, nowIso) {
  if (!["sent", "delivered", "failed"].includes(status)) {
    return fail(400, "invalid_status");
  }
  const row = db.prepare(
    "SELECT * FROM synthesis_submissions WHERE id = ?",
  ).get(submissionId);
  if (!row) return fail(404, "submission_not_found");
  db.prepare(
    `UPDATE synthesis_submissions SET status = ?,
       sent_at = CASE WHEN ? = 'sent' THEN ? ELSE sent_at END,
       delivered_at = CASE WHEN ? = 'delivered'
         THEN ? ELSE delivered_at END
     WHERE id = ?`,
  ).run(status, status, nowIso, status, nowIso, submissionId);
  db.prepare(
    `INSERT INTO synthesis_submission_events
       (id, submission_id, event, created_at) VALUES (?, ?, ?, ?)`,
  ).run(randomUUID(), submissionId, status, nowIso);
  storeSubmissionBackup(db, submissionId);
  return { ok: true, status };
}

// Příchozí odpověď na alias (v produkci z Mailcow): spáruje se
// s účtem vlastníka aliasu a přistane v jeho schránce jako
// zpráva v konverzaci podání. Odesílatel odpovědi se ukazuje
// jen jako pseudonym instituce, ne jako účet.
export function receiveAliasReply(db,
  { alias, subject, body }, nowIso) {
  const aliasRow = db.prepare(
    `SELECT * FROM synthesis_mail_aliases
      WHERE alias = ? AND status = 'active'`,
  ).get(String(alias ?? ""));
  if (!aliasRow) return fail(404, "alias_not_found");
  if (!validBody(body, SUBMISSION_MAX_LENGTH)) {
    return fail(400, "invalid_body");
  }
  const owner = getAccountById(db, aliasRow.account_id);
  const submission = db.prepare(
    `SELECT * FROM synthesis_submissions
      WHERE alias = ? ORDER BY created_at DESC LIMIT 1`,
  ).get(aliasRow.alias);
  const conversationId = submission?.conversation_id ??
    createConversation(db, "SYNTHESIS_ID", "submission",
      [owner], nowIso);
  const id = randomUUID();
  db.prepare(
    `INSERT INTO synthesis_messages
       (id, conversation_id, sender_account_id,
        sender_pseudonym, body, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, conversationId, `external:${aliasRow.alias}`,
    "odpoved-na-podani",
    `${String(subject ?? "Odpověď na podání").slice(0, 200)}\n\n${body.trim()}`,
    nowIso);
  db.prepare(
    `UPDATE synthesis_conversations SET last_message_at = ?
      WHERE id = ?`,
  ).run(nowIso, conversationId);
  return { ok: true, conversationId, messageId: id };
}


// ---- Každý e-mail propojený s ID uživatele (Jiří 22. 12.
// 2026 13:18): osobní ověřený alias, alias @tatovacesta.cz
// pro podání i projektový e-mail člena týmu patří právě
// jednomu účtu. Jeden člověk jeden účet, více e-mailů jako
// aliasy téhož ID. Kolize řeší řízené sloučení, nikdy
// automatika podle shody e-mailu.
export function emailIdentityMap(db, accountId) {
  const account = getAccountById(db, accountId);
  if (!account) return [];
  const emails = [{ email: account.email, kind: "primary",
    verified: true, accountId }];
  for (const row of db.prepare(
    `SELECT email, verified_at FROM synthesis_account_aliases
      WHERE account_id = ?`,).all(accountId)) {
    emails.push({ email: row.email, kind: "personal-alias",
      verified: Boolean(row.verified_at), accountId });
  }
  for (const row of db.prepare(
    `SELECT alias, kind, status FROM synthesis_mail_aliases
      WHERE account_id = ?`,).all(accountId)) {
    emails.push({ email: row.alias,
      kind: row.kind === "project" ? "project" : "submission-alias",
      verified: row.status === "active", accountId });
  }
  return emails;
}

export function resolveEmailOwner(db, email) {
  const normalized = String(email ?? "").trim().toLowerCase();
  const owners = new Set();
  const primary = db.prepare(
    "SELECT id FROM synthesis_accounts WHERE lower(email) = ?",
  ).get(normalized);
  if (primary) owners.add(primary.id);
  for (const row of db.prepare(
    `SELECT account_id FROM synthesis_account_aliases
      WHERE lower(email) = ? AND verified_at IS NOT NULL`,
  ).all(normalized)) owners.add(row.account_id);
  for (const row of db.prepare(
    `SELECT account_id FROM synthesis_mail_aliases
      WHERE lower(alias) = ? AND status = 'active'`,
  ).all(normalized)) owners.add(row.account_id);
  if (owners.size === 0) return { ok: true, accountId: null };
  if (owners.size > 1) {
    // Kolize: nikdy automatické sloučení, jen řízený proces.
    return { ok: false, status: 409, reason: "email_collision",
      mergeOffer: true };
  }
  return { ok: true, accountId: [...owners][0] };
}

// ---- JSON zálohy (Jiří 22. 12. 2026 13:18-13:19): platí
// obě — samotný odeslaný e-mail i účet. Bez hesel, tokenů
// a tajemství, s verzí formátu a kontrolním součtem.
export const BACKUP_FORMAT_VERSION = "synthesis-backup-v1";

function checksumOf(record) {
  return createHash("sha256")
    .update(JSON.stringify(record)).digest("hex");
}

export function submissionBackupRecord(db, submissionId) {
  const row = db.prepare(
    "SELECT * FROM synthesis_submissions WHERE id = ?",
  ).get(submissionId);
  if (!row) return null;
  const events = db.prepare(
    `SELECT event, created_at FROM synthesis_submission_events
      WHERE submission_id = ? ORDER BY created_at`,
  ).all(submissionId).map((e) => ({ event: e.event,
    at: e.created_at }));
  const record = {
    formatVersion: BACKUP_FORMAT_VERSION,
    kind: "sent-email",
    submissionId: row.id,
    senderAlias: row.alias,
    senderAccountId: row.account_id,
    verificationLevel: row.verification_level,
    recipient: row.recipient,
    subject: row.subject,
    body: row.body,
    attachments: JSON.parse(row.attachments_json),
    status: row.status,
    createdAt: row.created_at,
    sentAt: row.sent_at,
    deliveredAt: row.delivered_at,
    events,
  };
  return { ...record, checksum: checksumOf(record) };
}

export function storeSubmissionBackup(db, submissionId) {
  const backup = submissionBackupRecord(db, submissionId);
  if (!backup) return null;
  db.prepare(
    `UPDATE synthesis_submissions
        SET backup_json = ?, backup_checksum = ? WHERE id = ?`,
  ).run(JSON.stringify(backup), backup.checksum, submissionId);
  return backup;
}

export function accountBackupRecord(db, accountId, nowIso) {
  const account = getAccountById(db, accountId);
  if (!account) return null;
  const consent = db.prepare(
    `SELECT version, status, granted_at, revoked_at, created_at
       FROM synthesis_consent_grants WHERE account_id = ?
      ORDER BY created_at`,).all(accountId);
  const devices = db.prepare(
    `SELECT id, name, status, created_at, revoked_at
       FROM synthesis_devices WHERE account_id = ?`,
  ).all(accountId);
  const licences = db.prepare(
    `SELECT id, edition, status, projects_json,
            entitlements_json, issued_at, expires_at
       FROM synthesis_licences WHERE account_id = ?`,
  ).all(accountId).map((l) => ({ ...l,
    projects: JSON.parse(l.projects_json),
    entitlements: JSON.parse(l.entitlements_json),
    projects_json: undefined, entitlements_json: undefined }));
  const record = {
    formatVersion: BACKUP_FORMAT_VERSION,
    kind: "account",
    exportedAt: nowIso,
    account: { id: account.id, email: account.email,
      language: account.language, status: account.status,
      verificationLevel: account.verification_level,
      isTestAccount: Boolean(account.is_test),
      createdAt: account.created_at },
    emails: emailIdentityMap(db, accountId),
    consentHistory: consent,
    devices,
    licences,
    mailAliases: listMailAliases(db, accountId),
  };
  return { ...record, checksum: checksumOf(record) };
}


// Úložiště JSON záloh (Jiří 22. 12. 2026 13:19-13:20):
// soukromé MinIO na serveru, každý uživatel vlastní složka,
// šifrované, přístup jen přes jeho Synthesis ID, stažení
// v prostředí id.tatovacesta.cz. Nikdy veřejné FTP, Git ani
// Notion. Kvóta 10 MB na uživatele; přetečení jde na FTP
// hostingu jen jako šifrovaný archiv (AES-256-GCM), nikdy
// čitelný JSON, protože hostingové FTP není soukromé.
// Lokálně jen rozhraní a plánování se syntetickými daty.
export const BACKUP_QUOTA_BYTES = 10 * 1024 * 1024;

export function backupObjectKey(accountId, kind, id) {
  // Vlastní složka uživatele v soukromém bucketu.
  return `users/${accountId}/backups/${kind}/${id}.json.enc`;
}

export function planBackupStorage({ usedBytes, backupBytes,
  quotaBytes = BACKUP_QUOTA_BYTES }) {
  if (usedBytes + backupBytes <= quotaBytes) {
    return { target: "minio", encrypted: true,
      remainingBytes: quotaBytes - usedBytes - backupBytes };
  }
  return { target: "ftp-encrypted-archive", encrypted: true,
    remainingBytes: Math.max(0, quotaBytes - usedBytes),
    reason: "quota_exceeded" };
}

export function encryptBackupArchive(record, key) {
  if (!Buffer.isBuffer(key) || key.length !== 32) {
    return fail(500, "backup_key_invalid");
  }
  const plaintext = Buffer.from(JSON.stringify(record), "utf8");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat(
    [cipher.update(plaintext), cipher.final()]);
  const archive = {
    formatVersion: BACKUP_FORMAT_VERSION,
    algorithm: "aes-256-gcm",
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    ciphertext: ciphertext.toString("base64"),
    checksum: createHash("sha256").update(ciphertext).digest("hex"),
  };
  return { ok: true, archive };
}

export function decryptBackupArchive(archive, key) {
  const ciphertext = Buffer.from(archive?.ciphertext ?? "", "base64");
  const checksum = createHash("sha256")
    .update(ciphertext).digest("hex");
  if (checksum !== archive?.checksum) {
    return fail(422, "backup_checksum_mismatch");
  }
  try {
    const decipher = createDecipheriv("aes-256-gcm", key,
      Buffer.from(archive.iv, "base64"));
    decipher.setAuthTag(Buffer.from(archive.authTag, "base64"));
    const plaintext = Buffer.concat(
      [decipher.update(ciphertext), decipher.final()]);
    return { ok: true, record: JSON.parse(plaintext.toString("utf8")) };
  } catch {
    return fail(422, "backup_decrypt_failed");
  }
}
