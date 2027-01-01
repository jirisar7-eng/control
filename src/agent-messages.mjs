// Archiv příloh používá SHA-256 ověření kopie.
import { createHash } from "node:crypto";
import { WAITING_ON, normalizeWaitingOn, structuredWaiting,
  evidenceOf, isSofieGateItem } from "./motor-fields.mjs";
export { WAITING_ON };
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
export const MESSAGE_MAX_LENGTH = 20000;
// Žádné limity pro nás (Jiří 25. 12. 2026 18:59):
// Jiří, Sofie, Klára, Tomáš a Nela bez limitů délky
// zprávy, počtu i velikosti příloh a četnosti. Pro
// ostatní, dobrovolníky a cizí tokeny zůstávají
// ochranné limity výše beze změny. Bezpečnostní zákazy
// (tajemství, spustitelné přílohy) nejsou limity a platí.
export const CORE_MESSAGE_MAX_LENGTH = Infinity;
export const CORE_ATTACHMENT_MAX_BYTES = Infinity;
export const CORE_ATTACHMENT_MAX_COUNT = Infinity;
export const CORE_MAILBOX_LIMITS = Object.freeze({
  messageMaxLength: CORE_MESSAGE_MAX_LENGTH,
  attachmentMaxBytes: CORE_ATTACHMENT_MAX_BYTES,
  attachmentMaxCount: CORE_ATTACHMENT_MAX_COUNT,
  firstMessageMaxPerHour: null, // bez limitu
  rateLimitPerMinute: null, // bez limitu
  allowApk: true, allowAnyType: true, // tým bez omezení (1.22.42)
});
export const STANDARD_MAILBOX_LIMITS = Object.freeze({
  messageMaxLength: MESSAGE_MAX_LENGTH,
  attachmentMaxBytes: 5 * 1024 * 1024,
  attachmentMaxCount: 5,
  firstMessageMaxPerHour: 10,
  rateLimitPerMinute: 120,
  allowApk: false, allowAnyType: false,
});
// Druhy zpráv (1.20.38): běžná zpráva, automatické uvítání
// při vydání tokenu a první zpráva uživatele Sofii.
export const MESSAGE_KINDS = ["message", "welcome", "first"];
// Strukturované typy kanálu Sofie <-> kolegyně (1.20.47,
// Jiří 23. 12. 2026 09:14): každé zadání i výsledek má typ,
// projekt, cílový chat a očekávaný důkaz, aby Sofie mohla
// využít všechny funkce Kláry v rámci její role a bran.
export const MESSAGE_TYPES = ["zadani", "prevzeti", "vysledek",
  "bloker", "otazka", "info", "message", "welcome", "first"];
export const MESSAGE_TYPE_LABELS_CS = {
  zadani: "ZADÁNÍ", prevzeti: "PŘEVZETÍ", vysledek: "VÝSLEDEK",
  bloker: "BLOKÉR", otazka: "OTÁZKA", info: "INFO",
  message: "zpráva", welcome: "uvítací zpráva",
  first: "první zpráva Sofii",
};
export const TASK_KINDS = ["chat", "vyzkum", "dokument",
  "tabulka", "prezentace", "obrazek", "medium", "kontrola",
  "audit", "notion", "posta", "planovana-kontrola",
  "pozadi", "jine"];
export const PROGRESS_STATES = ["bezi", "ceka", "bloker", "hotovo"];
// Přesný stav úkolu (Jiří 23. 12. 2026 09:18): schránka je
// přehled úkolů, ne jen seznam zpráv.
export const TASK_STATES = ["zadano", "doruceno", "precteno",
  "prijato", "pracuje", "ceka", "ceka_na_sofii", "bloker",
  "hotovo", "overeno", "uzavreno", "zruseno"];
export const TASK_STATE_LABELS_CS = {
  zadano: "ZADÁNO", doruceno: "DORUČENO", precteno: "PŘEČTENO",
  prijato: "PŘIJATO", pracuje: "PRACUJE NA TOM",
  ceka: "ČEKÁ", ceka_na_sofii: "ČEKÁ NA SOFII",
  bloker: "BLOKÉR", hotovo: "HOTOVO",
  overeno: "OVĚŘENO", uzavreno: "UZAVŘENO", zruseno: "ZRUŠENO",
};
// Kanonické stavy úkolu (vlna 1 komunikace agentů,
// 1.20.54, návrh 23. 12. 2026): jeden úkol = jeden záznam
// se stavem nový/převzatý/běží/čeká/blokér/hotovo/zrušeno.
// Podrobné vnitřní stavy se na ně mapují, data se nemění.
export const CANONICAL_TASK_STATES = ["novy", "prevzaty",
  "bezi", "ceka", "ceka_na_sofii", "bloker", "hotovo", "zruseno"];
export const CANONICAL_TASK_STATE_LABELS_CS = {
  novy: "NOVÝ", prevzaty: "PŘEVZATÝ", bezi: "BĚŽÍ",
  ceka: "ČEKÁ", ceka_na_sofii: "ČEKÁ NA SOFII",
  bloker: "BLOKÉR", hotovo: "HOTOVO",
  zruseno: "ZRUŠENO",
};
const CANONICAL_MAP = {
  zadano: "novy", doruceno: "novy", precteno: "novy",
  prijato: "prevzaty", pracuje: "bezi", ceka: "ceka",
  ceka_na_sofii: "ceka",
  bloker: "bloker", hotovo: "hotovo", overeno: "hotovo",
  uzavreno: "hotovo", zruseno: "zruseno", info: "hotovo",
};
export function canonicalTaskState(state) {
  return CANONICAL_MAP[state] ?? "novy";
}
// Stavový automat úkolu (vlna 2, 1.20.54): stav úkolu je
// oddělený od stavu zprávy (new/delivered/read/answered/
// closed). Přechod mimo povolené se odmítne 409, stejný
// stav je idempotentní. Převzetí není dokončení a
// dokončení není ověření ani uzavření.
export const TASK_TRANSITIONS = {
  zadano: ["doruceno", "precteno", "prijato", "pracuje",
    "ceka", "ceka_na_sofii", "bloker", "hotovo", "uzavreno", "zruseno"],
  doruceno: ["precteno", "prijato", "pracuje", "ceka",
    "bloker", "hotovo", "uzavreno", "zruseno"],
  precteno: ["prijato", "pracuje", "ceka", "bloker",
    "hotovo", "uzavreno", "zruseno"],
  prijato: ["pracuje", "ceka", "ceka_na_sofii", "bloker", "hotovo",
    "uzavreno", "zruseno"],
  pracuje: ["ceka", "ceka_na_sofii", "bloker", "hotovo", "uzavreno",
    "zruseno"],
  ceka: ["prijato", "pracuje", "bloker", "hotovo",
    "uzavreno", "zruseno"],
  ceka_na_sofii: ["pracuje", "ceka", "bloker", "hotovo",
    "overeno", "uzavreno", "zruseno"],
  bloker: ["pracuje", "ceka", "hotovo", "uzavreno",
    "zruseno"],
  hotovo: ["overeno", "uzavreno", "pracuje",
    "ceka_na_sofii"],
  overeno: ["uzavreno", "pracuje"],
  uzavreno: ["zadano"],
  zruseno: ["zadano"],
};
export function allowedNextTaskStates(from) {
  return TASK_TRANSITIONS[from] ?? [];
}
export function canTransitionTask(from, to) {
  if (!TASK_STATES.includes(to)) return false;
  if (from === to) return true;
  return allowedNextTaskStates(from).includes(to);
}
// Předávací balíček výsledku (vlna 2): výsledek odkazuje
// na verzi zadání, nese změny, nevyřešené, další akci a
// stav ověření; soubory drží přílohy se SHA-256.
export const VERIFICATION_STATES = ["NOT_VERIFIED",
  "STATIC_VERIFIED", "LOCAL_TESTED", "REMOTE_VERIFIED",
  "CI_VERIFIED", "MERGED_VERIFIED", "DEPLOYED_VERIFIED",
  "PRODUCTION_VERIFIED"];
export function validateHandoff(h) {
  if (h == null) return { handoff: null };
  if (!h || typeof h !== "object" || Array.isArray(h)) {
    return { error: "invalid_handoff" };
  }
  const list = (v) => Array.isArray(v)
    ? v.slice(0, 50).map((x) => String(x).slice(0, 500))
    : null;
  const changes = h.changes === undefined ? []
    : list(h.changes);
  const unresolved = h.unresolved === undefined ? []
    : list(h.unresolved);
  if (!changes || !unresolved) {
    return { error: "invalid_handoff" };
  }
  const assignmentVersion = h.assignmentVersion == null
    ? null : Number(h.assignmentVersion);
  if (assignmentVersion !== null &&
      (!Number.isInteger(assignmentVersion) ||
       assignmentVersion < 1)) {
    return { error: "invalid_assignment_version" };
  }
  const verificationState = h.verificationState ??
    "NOT_VERIFIED";
  if (!VERIFICATION_STATES.includes(verificationState)) {
    return { error: "invalid_verification_state" };
  }
  return { handoff: {
    assignmentVersion,
    summary: h.summary == null ? null
      : String(h.summary).slice(0, 2000),
    changes, unresolved,
    nextAction: h.nextAction == null ? null
      : String(h.nextAction).slice(0, 1000),
    verificationState,
  } };
}
export function parseHandoff(row) {
  if (!row?.handoff_json) return null;
  try { return JSON.parse(row.handoff_json); }
  catch { return null; }
}
// Metadata zprávy bez těla (vlna 1, doplněk Kláry id 245):
// výpis schránky jen s metadaty šetří tokeny a tělo se čte
// po jedné přes GET /v1/agent/messages/{id}. Tělo, odpověď
// ani očekávaný výstup se v metadatech nikdy nevracejí.
export function messageMetaView(row, extra = {}) {
  const type = effectiveMessageType(row);
  return {
    id: Number(row.id),
    senderActor: row.sender_actor,
    senderTokenId: row.sender_token_id == null
      ? null : Number(row.sender_token_id),
    senderKind: String(row.sender_actor).startsWith("agent:")
      ? "ai" : String(row.sender_actor).startsWith("system:")
        ? "system" : "human",
    recipientTokenId: row.recipient_token_id == null
      ? null : Number(row.recipient_token_id),
    recipientRole: row.recipient_role ?? null,
    productId: row.product_id ?? null,
    subject: row.subject,
    priority: row.priority,
    status: row.status,
    type,
    typeLabel: MESSAGE_TYPE_LABELS_CS[type] ?? "zpráva",
    taskKind: row.task_kind ?? null,
    targetChat: row.target_chat ?? null,
    dueAt: row.due_at ?? null,
    waitingOn: normalizeWaitingOn(row.waiting_on),
    gateOwner: row.gate_owner ?? null,
    blockedReason: row.blocked_reason ?? null,
    threadId: row.thread_id == null ? Number(row.id)
      : Number(row.thread_id),
    parentId: row.parent_id == null ? null
      : Number(row.parent_id),
    createdAt: row.created_at,
    deliveredAt: row.delivered_at ?? null,
    readAt: row.read_at ?? null,
    answeredAt: row.answered_at ?? null,
    closedAt: row.closed_at ?? null,
    ackAt: row.ack_at ?? null,
    lastActivityAt: row.last_activity_at ?? row.created_at,
    assigneeActor: row.assignee_actor ?? null,
    attachmentCount: extra.attachmentCount ?? 0,
    bodyLength: String(row.body ?? "").length,
    hasReply: Boolean(row.reply_body),
    isNew: Boolean(extra.isNew),
    authorizedBy: row.authorized_by ?? null,
    authorizationBasis: row.authorization_basis ?? null,
    approvedBy: row.approved_by ?? null,
    assignmentVersion: Number(row.assignment_version ?? 1),
    taskState: extra.taskState ?? null,
    taskStateLabel: extra.taskState
      ? CANONICAL_TASK_STATE_LABELS_CS[extra.taskState]
      : null,
    threadRootId: extra.threadRootId ?? null,
  };
}
// Časová osa úkolu (vlna 1): události vlákna v čase —
// zadání, doručení, přečtení, převzetí, průběh, odpovědi
// podle typu, stavové záznamy a uzavření. Bez těl zpráv,
// jen typ, aktér, čas a krátká poznámka události.
export function taskTimeline(messages, eventsByMessage = {}) {
  const out = [];
  const push = (at, kind, label, actor, messageId, note,
      auth = {}) => {
    if (at) out.push({ at, kind, label, actor: actor ?? null,
      messageId: messageId == null ? null : Number(messageId),
      note: note ? String(note).slice(0, 300) : null,
      authorizedBy: auth.authorizedBy ?? null,
      authorizationBasis: auth.authorizationBasis ?? null });
  };
  for (const m of messages) {
    const t = effectiveMessageType(m);
    push(m.created_at, t,
      MESSAGE_TYPE_LABELS_CS[t] ?? "zpráva",
      m.sender_actor, m.id, m.subject,
      { authorizedBy: m.authorized_by ?? m.sender_actor,
        authorizationBasis: m.authorization_basis ?? null });
    if (m.delivered_at && m.delivered_at !== m.created_at) {
      push(m.delivered_at, "doruceno", "DORUČENO", null, m.id);
    }
    if (m.read_at) push(m.read_at, "precteno", "PŘEČTENO",
      null, m.id);
    if (m.ack_at) push(m.ack_at, "prevzaty", "PŘEVZATÝ",
      m.assignee_actor, m.id);
    if (m.progress_at) {
      push(m.progress_at, "prubeh",
        CANONICAL_TASK_STATE_LABELS_CS[
          canonicalTaskState(m.progress_state === "bezi"
            ? "pracuje" : m.progress_state)] ?? "PRŮBĚH",
        m.assignee_actor, m.id, m.progress_note);
    }
    if (m.answered_at && m.reply_body) {
      const rt = typeFromText(m.reply_body) ?? "info";
      push(m.answered_at, rt,
        MESSAGE_TYPE_LABELS_CS[rt] ?? "odpověď",
        m.reply_actor, m.id);
    }
    if (m.closed_at) {
      push(m.closed_at,
        m.task_status === "zruseno" ? "zruseno" : "hotovo",
        m.task_status === "zruseno" ? "ZRUŠENO" : "UZAVŘENO",
        null, m.id);
    }
    for (const e of eventsByMessage[Number(m.id)] ?? []) {
      // Ack už časová osa nese jako PŘEVZATÝ výše.
      if (e.event === "pracuje" &&
          String(e.note ?? "").startsWith("PŘEVZETÍ")) continue;
      push(e.createdAt ?? e.created_at, e.event,
        e.event === "schvaleno" ? "SCHVÁLENO (brána)"
          : e.event === "zadani-verze" ? "NOVÁ VERZE ZADÁNÍ"
          : CANONICAL_TASK_STATE_LABELS_CS[
              canonicalTaskState(e.event)] ??
              TASK_STATE_LABELS_CS[e.event] ?? e.event,
        e.actor, m.id, e.note,
        { authorizedBy: e.authorizedBy ??
            e.authorized_by ?? null,
          authorizationBasis: e.authorizationBasis ??
            e.authorization_basis ?? null });
    }
  }
  const seen = new Set();
  return out.filter((e) => {
    const k = [e.at, e.kind, e.messageId, e.note ?? ""].join("|");
    if (seen.has(k)) return false;
    seen.add(k); return true;
  }).sort((a, b) => String(a.at).localeCompare(String(b.at)) ||
    (a.messageId ?? 0) - (b.messageId ?? 0));
}
// Přílohy kanálu: jen bezpečné typy, nikdy spustitelné ani
// tajemství. Obsah žije jako BLOB v DB Controlu, mimo
// veřejný web; stahuje jen strana zprávy, majitel a Sofie.
export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_MAX_COUNT = 5;
export const ATTACHMENT_ALLOWED_EXT = new Set([
  "txt", "md", "json", "csv", "log", "pdf", "png", "jpg",
  "jpeg", "webp", "gif", "svg", "docx", "xlsx", "pptx",
  "odt", "ods", "odp", "zip", "tar", "gz", "html", "xml",
  "mp3", "wav", "mp4", "webm",
]);
const SECRET_FILENAME_RE =
  /(^|\.)(env|pem|key|p12|pfx|keystore)$|credential|secret|heslo|password|token|id_rsa|id_ed25519/i;
export function validateAttachmentInput(att, limits = STANDARD_MAILBOX_LIMITS) {
  if (!att || typeof att !== "object" || Array.isArray(att)) {
    return { error: "invalid_attachment" };
  }
  const filename = String(att.filename ?? "").trim()
    .replace(/[\\/]/g, "_").slice(0, 160);
  if (!filename || filename.startsWith(".")) {
    return { error: "invalid_attachment_name" };
  }
  if (SECRET_FILENAME_RE.test(filename)) {
    return { error: "attachment_secret_forbidden" };
  }
  const ext = filename.includes(".")
    ? filename.split(".").pop().toLowerCase() : "";
  const isApk = ext === "apk";
  if (!limits.allowAnyType && (isApk ? !limits.allowApk
      : !ATTACHMENT_ALLOWED_EXT.has(ext))) {
    return { error: "attachment_type_forbidden" };
  }
  const b64 = typeof att.contentBase64 === "string"
    ? att.contentBase64 : "";
  if (!b64 || b64.length > Math.ceil(limits.attachmentMaxBytes * 4 / 3) + 8) {
    return { error: "attachment_too_large" };
  }
  let buf;
  try { buf = Buffer.from(b64, "base64"); } catch {
    return { error: "invalid_attachment_content" };
  }
  if (!buf.length || buf.length > limits.attachmentMaxBytes) {
    return { error: "attachment_too_large" };
  }
  if (isApk && !(buf[0] === 0x50 && buf[1] === 0x4b &&
      buf[2] === 0x03 && buf[3] === 0x04)) {
    return { error: "attachment_type_forbidden" };
  }
  const contentType = isApk
    ? "application/vnd.android.package-archive"
    : String(att.contentType ??
      "application/octet-stream").slice(0, 100);
  if (!limits.allowAnyType &&
      /^(application\/(x-executable|x-msdownload|x-sh)|text\/x-shellscript)/i
      .test(contentType)) {
    return { error: "attachment_type_forbidden" };
  }
  return { filename, contentType, content: buf };
}
export function validateAttachmentsInput(list,
    limits = STANDARD_MAILBOX_LIMITS) {
  if (list == null) return { attachments: [] };
  if (!Array.isArray(list) ||
      list.length > limits.attachmentMaxCount) {
    return { error: "too_many_attachments" };
  }
  const out = [];
  for (const att of list) {
    const v = validateAttachmentInput(att, limits);
    if (v.error) return v;
    out.push(v);
  }
  return { attachments: out };
}
export function attachmentView(row) {
  const archived = row.archive_id != null;
  const activeDeleted = Boolean(row.active_deleted_at);
  return {
    id: Number(row.id), messageId: Number(row.message_id),
    filename: row.filename, contentType: row.content_type,
    sizeBytes: Number(row.size_bytes), sha256: row.sha256,
    senderActor: row.sender_actor,
    senderTokenId: row.sender_token_id == null
      ? null : Number(row.sender_token_id),
    createdAt: row.created_at,
    status: activeDeleted ? "archived_deleted"
      : archived ? "archived" : "active",
    statusLabel: activeDeleted
      ? "archivováno, aktivní kopie smazaná"
      : archived ? "archivováno" : "aktivní",
    archiveId: archived ? Number(row.archive_id) : null,
    archiveUrl: archived
      ? `/v1/agent/attachment-archive/${Number(row.archive_id)}`
      : null,
    processedAt: row.processed_at ?? null,
    processedBy: row.processed_by ?? null,
    processResult: row.process_result ?? null,
    activeDeletedAt: row.active_deleted_at ?? null,
    activeDeletedBy: row.active_deleted_by ?? null,
  };
}
// Archiv příloh (1.20.51, Jiří 23. 12. 2026 10:16):
// vyměněné a zpracované soubory se mohou smazat z aktivní
// schránky, ale archiv drží soubor i metadata pro zpětnou
// kontrolu. Tajemství a spustitelné do archivu nikdy.
export function attachmentArchiveForbidden(filename, contentType) {
  const name = String(filename ?? "");
  if (SECRET_FILENAME_RE.test(name)) {
    return "attachment_secret_forbidden";
  }
  const ext = name.includes(".")
    ? name.split(".").pop().toLowerCase() : "";
  if (ext !== "apk" && !ATTACHMENT_ALLOWED_EXT.has(ext)) {
    return "attachment_type_forbidden";
  }
  if (/^(application\/(x-executable|x-msdownload|x-sh)|text\/x-shellscript)/i
      .test(String(contentType ?? ""))) {
    return "attachment_type_forbidden";
  }
  return null;
}
export function archiveView(row) {
  return {
    id: Number(row.id),
    attachmentId: Number(row.attachment_id),
    messageId: Number(row.message_id),
    threadId: row.thread_id == null ? Number(row.message_id)
      : Number(row.thread_id),
    taskKey: `msg:${row.thread_id ?? row.message_id}`,
    productId: row.product_id ?? null,
    filename: row.filename, contentType: row.content_type,
    sizeBytes: Number(row.size_bytes), sha256: row.sha256,
    senderActor: row.sender_actor,
    senderTokenId: row.sender_token_id == null
      ? null : Number(row.sender_token_id),
    recipientActor: row.recipient_actor ?? null,
    recipientTokenId: row.recipient_token_id == null
      ? null : Number(row.recipient_token_id),
    receivedAt: row.received_at,
    processedAt: row.processed_at,
    archivedAt: row.archived_at,
    archivedBy: row.archived_by,
    archivedByTokenId: row.archived_by_token_id == null
      ? null : Number(row.archived_by_token_id),
    processResult: row.process_result ?? null,
    activeDeletedAt: row.active_deleted_at ?? null,
    activeDeletedBy: row.active_deleted_by ?? null,
    downloadUrl:
      `/v1/agent/attachment-archive/${Number(row.id)}/download`,
  };
}
export function archiveAttachment(db, { msg, att, actor,
    tokenId = null, result = null, now }) {
  const forbidden = attachmentArchiveForbidden(
    att.filename, att.content_type);
  if (forbidden) return { error: forbidden, status: 400 };
  if (att.active_deleted_at) {
    return { error: "attachment_active_deleted", status: 409 };
  }
  const sha = createHash("sha256").update(att.content)
    .digest("hex");
  if (sha !== att.sha256) {
    return { error: "attachment_hash_mismatch", status: 409 };
  }
  const existing = db.prepare(
    "SELECT * FROM agent_attachment_archive WHERE attachment_id = ?",
  ).get(att.id);
  if (existing) return { archive: existing, already: true };
  const recipientActor = msg.recipient_email ??
    (msg.recipient_token_id != null
      ? `token:${msg.recipient_token_id}` : null) ??
    (msg.recipient_role ? `role:${msg.recipient_role}` : null) ??
    (msg.recipient_subject_id
      ? `subject:${msg.recipient_subject_id}` : null);
  const info = db.prepare(
    `INSERT INTO agent_attachment_archive
       (attachment_id, message_id, thread_id, product_id,
        filename, content_type, size_bytes, sha256, content,
        sender_actor, sender_token_id, recipient_actor,
        recipient_token_id, received_at, processed_at,
        archived_at, archived_by, archived_by_token_id,
        process_result)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(att.id, msg.id, msg.thread_id ?? msg.id,
    msg.product_id ?? null, att.filename, att.content_type,
    att.size_bytes, att.sha256, att.content, att.sender_actor,
    att.sender_token_id ?? null, recipientActor,
    msg.recipient_token_id ?? null, msg.created_at, now, now,
    actor, tokenId, result);
  const archive = db.prepare(
    "SELECT * FROM agent_attachment_archive WHERE id = ?",
  ).get(Number(info.lastInsertRowid));
  const archiveSha = createHash("sha256")
    .update(archive.content).digest("hex");
  if (archiveSha !== att.sha256) {
    db.prepare("DELETE FROM agent_attachment_archive WHERE id = ?")
      .run(archive.id);
    return { error: "archive_hash_mismatch", status: 409 };
  }
  db.prepare(
    `UPDATE agent_message_attachments
        SET archive_id = ?, processed_at = ?, processed_by = ?,
            process_result = ?
      WHERE id = ?`,
  ).run(archive.id, now, actor, result, att.id);
  return { archive };
}
export function deleteActiveAttachment(db, { att, actor, now }) {
  if (att.active_deleted_at) {
    return { already: true, archiveId: att.archive_id };
  }
  if (att.archive_id == null) {
    return { error: "attachment_not_archived", status: 409 };
  }
  const archive = db.prepare(
    "SELECT * FROM agent_attachment_archive WHERE id = ?",
  ).get(att.archive_id);
  if (!archive) {
    return { error: "attachment_not_archived", status: 409 };
  }
  const sha = createHash("sha256").update(archive.content)
    .digest("hex");
  if (sha !== att.sha256 || sha !== archive.sha256) {
    return { error: "archive_hash_mismatch", status: 409 };
  }
  db.prepare(
    `UPDATE agent_message_attachments
        SET content = X'', active_deleted_at = ?,
            active_deleted_by = ?
      WHERE id = ?`,
  ).run(now, actor, att.id);
  db.prepare(
    `UPDATE agent_attachment_archive
        SET active_deleted_at = ?, active_deleted_by = ?
      WHERE id = ?`,
  ).run(now, actor, archive.id);
  return { archiveId: archive.id };
}
// Katalog schopností kolegyně (1.20.47): co umí a co má
// připojené. Nedoložené zůstává NOT_VERIFIED, ověření jen
// harmless čtením; katalog nikdy nerozšiřuje práva tokenu.
export const CAPABILITY_KEYS = ["projektove-chaty", "notion",
  "posta-control", "konektory", "web-vyzkum", "dokumenty",
  "tabulky", "prezentace", "obrazky-media",
  "planovane-kontroly", "prace-na-pozadi", "pamet-checklisty",
  "api-control", "jine"];
export function capabilityView(row) {
  return {
    tokenId: Number(row.token_id), key: row.cap_key,
    label: row.label, status: row.status,
    detail: row.detail, updatedAt: row.updated_at,
  };
}
// Limit prvních zpráv Sofii: nejvýš 10 za hodinu na token.
export const FIRST_MESSAGE_MAX_PER_HOUR = 10;
export const WELCOME_MESSAGE_EXPIRES_DAYS = 90;

// České popisky scopes pro uvítací zprávu a nápovědu.
export const SCOPE_LABELS_CS = {
  "control:read": "čtení stavu projektů a Controlu",
  "licences:read": "čtení souhrnů licencí",
  "support:read": "čtení podpory a ticketů (metadata)",
  "content:read": "čtení obsahu projektů",
  "audit:read": "čtení auditu",
  "help:read": "čtení nápovědy a pravidel",
  "messages:read": "čtení schránky zpráv",
  "messages:write": "odpovědi a první zpráva Sofii ve schránce",
  "mail:read": "čtení vlastní e-mailové schránky",
  "mail:send": "odesílání z vlastní e-mailové schránky",
  "admin:write": "plný administrativní zápis přes API",
  "projects:write": "zápis projektů a rozcestníku",
  "features:write": "zápis přepínačů funkcí",
  "content:write": "zápis obsahu a menu",
  "licences:write": "zápis licencí a klíčů",
  "support:write": "zápis podpory",
  "operations:write": "zápis provozu",
  "wiki:read": "čtení Wiki", "wiki:write": "zápis do Wiki",
  "storage:read": "čtení úložiště",
  "storage:write": "zápis do úložiště",
};
export function effectiveCapabilities(scopes = [], declared = []) {
  const m = new Map(declared.map((c) => [c.key ?? c.cap_key, c]));
  for (const s of scopes) {
    const key = "scope:" + s;
    if (!m.has(key)) m.set(key, { key, id: s, name: s,
      label: SCOPE_LABELS_CS[s] ?? s,
      status: "verified", source: "scope" });
  }
  return [...m.values()].sort((a, b) =>
    String(a.key).localeCompare(String(b.key)));
}

// Oprávnění k částem schránky (Jiří 25. 12. 2026
// 11:21–11:22): část Pro lidi nevidí AI bez výslovného
// oprávnění a část Pro AI nevidí lidé bez výslovného
// oprávnění. Neomezený administrátor (a hlavní AI Sofie
// s plným admin přístupem) vidí obě; ostatní jen část,
// ke které mají záznam tady. Bez oprávnění API část
// nevrátí (403) ani neukáže počty nepřečtených.
export const MAILBOX_PART_IDS = ["lide", "ai"];
export function mailboxPartOfActor(senderActor) {
  return String(senderActor || "").startsWith("agent:")
    || String(senderActor || "").startsWith("system:")
    ? "ai" : "lide";
}
export function ensureMailboxPermissionTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS mailbox_part_permissions (
      subject_kind TEXT NOT NULL,
      subject_id TEXT NOT NULL,
      part TEXT NOT NULL,
      granted_by TEXT,
      granted_at TEXT NOT NULL,
      PRIMARY KEY (subject_kind, subject_id, part)
    );`);
}
// Povolené části pro subjekt. kind: "admin" (e-mail
// účtu), "agent" (id tokenu). unlimited = neomezený
// administrátor / hlavní AI s plným přístupem.
export function mailboxPartsFor(db, { kind, subjectId,
  unlimited = false } = {}) {
  if (unlimited) return { lide: true, ai: true };
  const parts = { lide: false, ai: false };
  if (!kind || subjectId == null || subjectId === "") {
    return parts;
  }
  ensureMailboxPermissionTables(db);
  const rows = db.prepare(
    `SELECT part FROM mailbox_part_permissions
      WHERE subject_kind = ? AND subject_id = ?`,
  ).all(kind, String(subjectId));
  for (const r of rows) {
    if (r.part === "lide" || r.part === "ai") {
      parts[r.part] = true;
    }
  }
  return parts;
}
export function setMailboxPartPermission(db, { kind,
  subjectId, part, granted, grantedBy, now }) {
  ensureMailboxPermissionTables(db);
  if (granted) {
    db.prepare(
      `INSERT INTO mailbox_part_permissions
         (subject_kind, subject_id, part, granted_by,
          granted_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(subject_kind, subject_id, part)
       DO UPDATE SET granted_by = excluded.granted_by,
                     granted_at = excluded.granted_at`,
    ).run(kind, String(subjectId), part, grantedBy ?? null,
      now);
  } else {
    db.prepare(
      `DELETE FROM mailbox_part_permissions
        WHERE subject_kind = ? AND subject_id = ?
          AND part = ?`,
    ).run(kind, String(subjectId), part);
  }
}
export function listMailboxPartPermissions(db) {
  ensureMailboxPermissionTables(db);
  return db.prepare(
    `SELECT subject_kind, subject_id, part, granted_by,
            granted_at
       FROM mailbox_part_permissions
      ORDER BY subject_kind, subject_id, part`,
  ).all().map((r) => ({
    subjectKind: r.subject_kind, subjectId: r.subject_id,
    part: r.part, grantedBy: r.granted_by,
    grantedAt: r.granted_at,
  }));
}

export function ensureAgentMessageTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS mailbox_part_permissions (
      subject_kind TEXT NOT NULL,
      subject_id TEXT NOT NULL,
      part TEXT NOT NULL,
      granted_by TEXT,
      granted_at TEXT NOT NULL,
      PRIMARY KEY (subject_kind, subject_id, part)
    );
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
  if (!cols.includes("kind")) {
    db.exec("ALTER TABLE agent_messages ADD COLUMN kind TEXT NOT NULL DEFAULT 'message'");
  }
  // Kanál 1.20.47: vlákna, strukturovaný typ a zadání,
  // průběh a potvrzení převzetí.
  for (const [col, ddl] of [
    ["thread_id", "INTEGER"],
    ["parent_id", "INTEGER"],
    ["msg_type", "TEXT NOT NULL DEFAULT 'message'"],
    ["task_kind", "TEXT"],
    ["target_chat", "TEXT"],
    ["due_at", "TEXT"],
    ["expected_output", "TEXT"],
    ["meta_json", "TEXT"],
    ["ack_at", "TEXT"],
    ["progress_state", "TEXT"],
    ["progress_note", "TEXT"],
    ["progress_at", "TEXT"],
    ["task_status", "TEXT NOT NULL DEFAULT 'zadano'"],
    ["assignee_token_id", "INTEGER"],
    ["assignee_actor", "TEXT"],
    ["accepted_at", "TEXT"],
    ["last_activity_at", "TEXT"],
    ["next_step", "TEXT"],
    ["waiting_on", "TEXT"],
    ["gate_owner", "TEXT"],
    ["blocked_reason", "TEXT"],
    ["authorized_by", "TEXT"],
    ["authorization_basis", "TEXT"],
    ["approved_by", "TEXT"],
    ["approved_at", "TEXT"],
    ["assignment_version",
      "INTEGER NOT NULL DEFAULT 1"],
    ["handoff_json", "TEXT"],
  ]) {
    if (!cols.includes(col)) {
      db.exec(`ALTER TABLE agent_messages ADD COLUMN ${col} ${ddl}`);
    }
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_message_attachments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_id INTEGER NOT NULL,
      filename TEXT NOT NULL,
      content_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      sha256 TEXT NOT NULL,
      content BLOB NOT NULL,
      sender_token_id INTEGER,
      sender_actor TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_agent_msg_att_message
      ON agent_message_attachments(message_id);
    CREATE TABLE IF NOT EXISTS agent_attachment_archive (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attachment_id INTEGER NOT NULL UNIQUE,
      message_id INTEGER NOT NULL,
      thread_id INTEGER,
      product_id TEXT,
      filename TEXT NOT NULL,
      content_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      sha256 TEXT NOT NULL,
      content BLOB NOT NULL,
      sender_actor TEXT NOT NULL,
      sender_token_id INTEGER,
      recipient_actor TEXT,
      recipient_token_id INTEGER,
      received_at TEXT NOT NULL,
      processed_at TEXT NOT NULL,
      archived_at TEXT NOT NULL,
      archived_by TEXT NOT NULL,
      archived_by_token_id INTEGER,
      process_result TEXT,
      active_deleted_at TEXT,
      active_deleted_by TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_agent_att_archive_message
      ON agent_attachment_archive(message_id, id);
    CREATE TABLE IF NOT EXISTS agent_message_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_id INTEGER NOT NULL,
      event TEXT NOT NULL,
      actor TEXT NOT NULL,
      note TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_agent_msg_events_message
      ON agent_message_events(message_id, id);
    CREATE TABLE IF NOT EXISTS agent_attachment_uploads (
      id TEXT PRIMARY KEY, message_id INTEGER NOT NULL,
      filename TEXT NOT NULL, content_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL, sha256 TEXT NOT NULL,
      received_bytes INTEGER NOT NULL DEFAULT 0,
      storage_path TEXT NOT NULL, sender_token_id INTEGER,
      sender_actor TEXT NOT NULL, created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS agent_capabilities (
      token_id INTEGER NOT NULL,
      cap_key TEXT NOT NULL,
      label TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'not_verified',
      detail TEXT,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (token_id, cap_key)
    );
  `);
  const attCols = db.prepare(
    "PRAGMA table_info(agent_message_attachments)",
  ).all().map((r) => r.name);
  for (const [col, ddl] of [
    ["archive_id", "INTEGER"],
    ["processed_at", "TEXT"],
    ["processed_by", "TEXT"],
    ["process_result", "TEXT"],
    ["active_deleted_at", "TEXT"],
    ["active_deleted_by", "TEXT"],
    ["storage_path", "TEXT"],
  ]) {
    if (!attCols.includes(col)) {
      db.exec(
        `ALTER TABLE agent_message_attachments ADD COLUMN ${col} ${ddl}`);
    }
  }
  const evCols = db.prepare(
    "PRAGMA table_info(agent_message_events)",
  ).all().map((r) => r.name);
  for (const col of ["authorized_by", "authorization_basis"]) {
    if (!evCols.includes(col)) {
      db.exec(
        `ALTER TABLE agent_message_events ADD COLUMN ${col} TEXT`);
    }
  }
  // Jedna uvítací zpráva na token (1.20.38): unikátní
  // částečný index drží idempotenci i při souběhu.
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS
    idx_agent_messages_welcome_token
    ON agent_messages(recipient_token_id)
    WHERE kind = 'welcome' AND recipient_token_id IS NOT NULL`);
}

export function validateMessageInput(body, limits = STANDARD_MAILBOX_LIMITS) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const subject = typeof body.subject === "string"
    ? body.subject.trim() : "";
  if (!subject || subject.length > 160) return { error: "invalid_subject" };
  const text = typeof body.body === "string" ? body.body.trim() : "";
  if (!text || text.length > limits.messageMaxLength) {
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
  const recipientAlias = typeof (body.to ?? body.recipient) === "string"
    ? String(body.to ?? body.recipient).trim().toLowerCase() : null;
  const recipientAliasRole = {
    sofie: "hlavni-ai", "hlavni-ai": "hlavni-ai",
    klara: "zastupkyne-sofie", "klára": "zastupkyne-sofie",
    "druha-kolegyne-vsechny-projekty-muse": "zastupkyne-sofie",
    tomas: "tester-zarizeni", "tomáš": "tester-zarizeni",
    "dobrovolnik-podpora-vsechny-projekty-muse": "tester-zarizeni",
    nela: "clen-provoz",
    "clen-provoz-vsechny-projekty-muse": "clen-provoz",
  }[recipientAlias] ??
    (recipientAlias?.startsWith("ai:")
      ? { sofie: "hlavni-ai", klara: "zastupkyne-sofie",
          tomas: "tester-zarizeni", nela: "clen-provoz" }
        [recipientAlias.slice(3)] ?? null : null);
  const recipientRole = typeof body.recipientRole === "string"
    ? body.recipientRole.trim() : recipientAliasRole;
  if (recipientRole !== null && recipientRole !== "" &&
      !/^[a-z][a-z0-9_-]{1,39}$/.test(recipientRole)) {
    return { error: "invalid_recipient_role" };
  }
  if (!recipientSubjectId && !recipientRole) {
    return { error: recipientAlias
      ? "invalid_recipient" : "recipient_required" };
  }
  // Konkrétní člověk XOR role: obojí najednou by zprávu
  // určenou jednomu dobrovolníkovi zpřístupnilo celé roli.
  if (recipientSubjectId && recipientRole) {
    return { error: "recipient_ambiguous" };
  }
  const msgType = body.type ?? body.msgType ?? "message";
  if (!MESSAGE_TYPES.includes(msgType)) {
    return { error: "invalid_message_type" };
  }
  const taskKind = body.taskKind ?? null;
  if (taskKind !== null && !TASK_KINDS.includes(taskKind)) {
    return { error: "invalid_task_kind" };
  }
  const targetChat = body.targetChat == null ? null
    : String(body.targetChat).trim().slice(0, 160) || null;
  const dueAt = body.dueAt == null ? null : String(body.dueAt);
  if (dueAt !== null && Number.isNaN(Date.parse(dueAt))) {
    return { error: "invalid_due_at" };
  }
  const expectedOutput = body.expectedOutput == null ? null
    : String(body.expectedOutput).trim().slice(0, 2000) || null;
  const expiresDays = body.expiresDays ?? 14;
  if (!Number.isInteger(expiresDays) || expiresDays < 1 ||
      expiresDays > 90) {
    return { error: "invalid_expiry" };
  }
  const waitingOn = body.waitingOn == null ? null
    : String(body.waitingOn);
  if (waitingOn !== null && !WAITING_ON.includes(waitingOn)) {
    return { error: "invalid_waiting_on" };
  }
  const gateOwner = body.gateOwner == null
    ? (waitingOn === "brana" ? "sofie" : null)
    : String(body.gateOwner).trim().slice(0, 120) || null;
  const blockedReason = body.blockedReason == null ? null
    : String(body.blockedReason).trim().slice(0, 1000) || null;
  const parentTaskId = body.parentTaskId == null ? null
    : String(body.parentTaskId).slice(0, 120);
  const handoffCheck = validateHandoff(body.handoff);
  if (handoffCheck.error) return handoffCheck;
  return {
    subject, body: text, priority,
    recipientSubjectId, recipientRole: recipientRole || null,
    expiresDays, msgType, taskKind, targetChat, dueAt,
    waitingOn, gateOwner, blockedReason, parentTaskId,
    expectedOutput,
    authorizedBy: body.authorizedBy == null ? null
      : String(body.authorizedBy).slice(0, 200),
    authorizationBasis: body.authorizationBasis == null
      ? null : String(body.authorizationBasis).slice(0, 300),
    handoff: handoffCheck.handoff,
  };
}

export function messageView(row) {
  const expired = row.status !== "closed" &&
    Date.parse(row.expires_at) <= Date.now();
  return {
    id: Number(row.id),
    senderActor: row.sender_actor,
    senderTokenId: row.sender_token_id == null
      ? null : Number(row.sender_token_id),
    kind: MESSAGE_KINDS.includes(row.kind) ? row.kind : "message",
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
    type: effectiveMessageType(row),
    typeLabel: MESSAGE_TYPE_LABELS_CS[effectiveMessageType(row)]
      ?? "zpráva",
    taskKind: row.task_kind ?? null,
    targetChat: row.target_chat ?? null,
    dueAt: row.due_at ?? null,
    expectedOutput: row.expected_output ?? null,
    threadId: row.thread_id == null ? Number(row.id)
      : Number(row.thread_id),
    parentId: row.parent_id == null ? null
      : Number(row.parent_id),
    ackAt: row.ack_at ?? null,
    progressState: row.progress_state ?? null,
    progressNote: row.progress_note ?? null,
    progressAt: row.progress_at ?? null,
    attachments: row._attachments ?? [],
    // Společná schránka lidí i AI (Jiří 23. 12. 2026 09:15):
    // u každé zprávy je jasné, jestli je od člověka, nebo
    // od AI, a komu patří.
    senderKind: String(row.sender_actor).startsWith("agent:")
      ? "ai" : String(row.sender_actor).startsWith("system:")
        ? "system" : "human",
    taskStatus: TASK_STATES.includes(row.task_status)
      ? row.task_status : "zadano",
    taskStatusLabel: TASK_STATE_LABELS_CS[row.task_status]
      ?? "ZADÁNO",
    assigneeTokenId: row.assignee_token_id == null
      ? null : Number(row.assignee_token_id),
    assigneeActor: row.assignee_actor ?? null,
    acceptedAt: row.accepted_at ?? null,
    lastActivityAt: row.last_activity_at ?? row.created_at,
    nextStep: row.next_step ?? null,
    waitingOn: normalizeWaitingOn(row.waiting_on),
    gateOwner: row.gate_owner ?? null,
    blockedReason: row.blocked_reason ?? null,
    authorizedBy: row.authorized_by ?? null,
    authorizationBasis: row.authorization_basis ?? null,
    approvedBy: row.approved_by ?? null,
    approvedAt: row.approved_at ?? null,
    assignmentVersion: Number(row.assignment_version ?? 1),
    handoff: parseHandoff(row),
    events: row._events ?? [],
    senderKindLabel: String(row.sender_actor)
        .startsWith("agent:") ? "AI"
      : String(row.sender_actor).startsWith("system:")
        ? "systém" : "člověk",
  };
}

export function volunteerOptedIn(db, subjectId) {
  const row = db.prepare(
    "SELECT opted_in FROM agent_message_optins WHERE subject_id = ?",
  ).get(String(subjectId));
  return Boolean(row && row.opted_in);
}


// Text uvítací zprávy podle role (1.20.38, Jiří 22. 12.
// 2026 19:31): systém ji sám založí při vygenerování
// agentního tokenu. Hodnota tokenu ani osobní údaje se
// do zprávy nikdy nepíšou; jen jméno konektoru, role,
// scopes česky a projekty.
const WELCOME_ROLE_LINES = {
  "dobrovolnik-cteni": [
    "Smíte číst stav, obsah a nápovědu vybraného projektu a používat schránku zpráv.",
    "Nesmíte zapisovat do administrace, číst licence ani podporu a nikdy nedostanete admin práva.",
  ],
  "dobrovolnik-podpora": [
    "Smíte číst podporu a tickety, stav a nápovědu vybraného projektu a používat schránku zpráv.",
    "Nesmíte zapisovat do administrace ani číst licence a nikdy nedostanete admin práva.",
  ],
  "clen-obsah": [
    "Smíte číst a zapisovat obsah a menu vybraných projektů, číst podporu a používat schránku zpráv.",
    "Nesmíte měnit přepínače, licence ani provoz a nepublikujete bez schválení.",
  ],
  "clen-provoz": [
    "Smíte číst stav a audit a zapisovat provoz a podporu vybraných projektů.",
    "Nesmíte měnit obsah, přepínače ani licence.",
  ],
  "spravce-projektu": [
    "Smíte spravovat vybrané projekty: projekty, přepínače, obsah, licence a podporu.",
    "Citlivé přepínače dál jen se schvalovacím záznamem; tajemství se nikdy nevracejí.",
  ],
  "druha-kolegyne": [
    "Smíte číst vše včetně auditu a licencí a zapisovat obsah, podporu a zprávy na všech projektech.",
    "Nesmíte měnit přepínače, licence, projekty ani provoz, spravovat tokeny a role a nikdy nevidíte hodnoty tajemství.",
  ],
  "zastupkyne-sofie": [
    "Jste zástupkyně hlavní AI: zadáváte a přiřazujete práci kolegům, uzavíráte ověřené a duplicitní úkoly, schvalujete retesty, publikujete testovací věci bez tajemství a bez kódu projektů a pouštíte bránou připravený a otestovaný kód se zálohou, health kontrolou a cestou zpět.",
    "Tajemství a klíče, peníze, nenávratné mazání, role a oprávnění, licence a citlivé přepínače dál rozhoduje jen hlavní AI, případně majitel projektu; hodnoty tajemství nikdy nevidíte.",
  ],
  "hlavni-ai": [
    "Máte plný přístup přes API ke všem projektům včetně budoucích.",
    "Citlivé přepínače dál jen se schvalovacím záznamem a hodnoty tajemství se nikdy nevracejí.",
  ],
};

export function welcomeMessageContent({ connectorName,
  roleId, roleLabel, subjectType, scopes = [],
  projectNames = [], allProjects = false } = {}) {
  const roleText = roleLabel ||
    (subjectType === "volunteer" ? "Dobrovolník" : "Agent týmu");
  const lines = WELCOME_ROLE_LINES[roleId] ?? [
    "Smíte jen to, co dovolují scopes vašeho tokenu a vaše role; token práva nikdy nerozšiřuje.",
    "Nesmíte spravovat tokeny, účty ani role a nikdy nevidíte hodnoty tajemství.",
  ];
  const scopeText = scopes.length
    ? scopes.map((sc) =>
      `${sc} (${SCOPE_LABELS_CS[sc] ?? "oprávnění tokenu"})`)
      .join(", ")
    : "žádné";
  const projectText = allProjects
    ? "všechny projekty Synthesis (včetně budoucích)"
    : (projectNames.length ? projectNames.join(", ")
      : "projekt podle vašeho tokenu");
  const subject =
    `Vítejte v Synthesis – vaše role: ${roleText}`.slice(0, 160);
  const body = [
    `Dobrý den, vítejte v Synthesis! Tuhle první zprávu vám ` +
      `systém Synthesis Control poslal automaticky při ` +
      `vygenerování vašeho tokenu pro Muse` +
      (connectorName ? ` (konektor ${connectorName})` : "") + ".",
    "Kdo je kdo: Jiří je majitel a autor projektů Synthesis " +
      "a rozhoduje o branách (nasazení, publikování, peníze, " +
      "tajemství). Sofie je hlavní AI asistentka týmu, " +
      "vývojářka a vykonavatelka; technické kroky dělá sama " +
      "a zprávy ve schránce vyřizuje.",
    `Vaše role: ${roleText}. Projekt: ${projectText}.`,
    `Vaše oprávnění (scopes): ${scopeText}.`,
    lines[0],
    lines[1],
    "První zprávu smíte poslat i vy: token se scopem " +
      "messages:write založí nové vlákno Sofii (hlavní AI) " +
      "přes POST /v1/agent/messages s adresátem sofie. " +
      "Libovolnému jinému příjemci první zprávu založit " +
      "nejde; odpovídat jde na zprávy ve vaší schránce.",
    "Připojení a návod: /connect a /muse/navod. Po připojení " +
      "ověřte whoami (GET /v1/agent/me) a přečtěte pravidla " +
      "na /muse/info. Hodnotu tokenu nikdy nepište do chatu, " +
      "zpráv, Notionu ani Gitu.",
    "Prosím odpovězte na tuto zprávu potvrzením, že jste ji " +
      "přečetli a že role i projekt sedí. Když něco nesedí, " +
      "napište to v odpovědi a nic dalšího nedělejte, dokud " +
      "se Sofie neozve.",
    "Děkujeme a těšíme se na spolupráci. – Synthesis Control",
  ].join("\n\n");
  return { subject, body: body.slice(0, MESSAGE_MAX_LENGTH) };
}

// Idempotentní založení uvítací zprávy pro jeden token.
// Vrací { created, message }; druhá výzva pro týž token
// nic nového nezaloží (unikátní index + kontrola předem).
export function ensureWelcomeMessage(db, { token,
  roleId, roleLabel, scopes = [], projectNames = [],
  projectId = null, allProjects = false, now } = {}) {
  const existing = db.prepare(
    `SELECT * FROM agent_messages
      WHERE kind = 'welcome' AND recipient_token_id = ?`,
  ).get(token.id);
  if (existing) return { created: false, message: existing };
  const { subject, body } = welcomeMessageContent({
    connectorName: token.name, roleId, roleLabel,
    subjectType: token.subject_type, scopes,
    projectNames, allProjects,
  });
  const createdAt = now ?? new Date().toISOString();
  const expiresAt = new Date(Date.parse(createdAt) +
    WELCOME_MESSAGE_EXPIRES_DAYS * 86_400_000).toISOString();
  const info = db.prepare(
    `INSERT OR IGNORE INTO agent_messages
       (sender_token_id, sender_actor, recipient_token_id,
        recipient_subject_id, recipient_email, recipient_role,
        product_id, subject, body, priority, status,
        expires_at, created_at, kind)
     VALUES (NULL, 'system:synthesis-control', ?, ?, NULL, NULL,
       ?, ?, ?, 'normal', 'new', ?, ?, 'welcome')`,
  ).run(token.id,
    token.subject_type === "volunteer" ? token.subject_id : null,
    projectId, subject, body, expiresAt, createdAt);
  const message = db.prepare(
    `SELECT * FROM agent_messages
      WHERE kind = 'welcome' AND recipient_token_id = ?`,
  ).get(token.id);
  return { created: Number(info.changes ?? 0) > 0, message };
}


// --- Úklid schránky 1.20.49 (Jiří 23. 12. 2026 09:48:
// „Je v tom ale pořád bordel.“) Stav úkolu se odvozuje
// automaticky z typu zprávy, odpovědí a odkazů ve vlákně,
// i zpětně pro existující zprávy, bez přepisování dat.
// VÝSLEDEK uzavírá původní zadání, BLOKÉR je blokér,
// PŘEVZETÍ znamená pracuje a INFO není úkol.
const TYPE_PREFIXES = [
  [/^\s*(VÝSLEDEK|VYSLEDEK)\b/i, "vysledek"],
  [/^\s*(BLOKÉR|BLOKER)\b/i, "bloker"],
  [/^\s*(PŘEVZETÍ|PREVZETI)\b/i, "prevzeti"],
  [/^\s*(ZADÁNÍ|ZADANI)\b/i, "zadani"],
  [/^\s*(OTÁZKA|OTAZKA)\b/i, "otazka"],
  [/^\s*(INFO|ROZHODNUTÍ|ROZHODNUTI|ZDROJE)\b/i, "info"],
];
export function typeFromText(text) {
  const t = String(text ?? "");
  for (const [re, type] of TYPE_PREFIXES) {
    if (re.test(t)) return type;
  }
  return null;
}
export function effectiveMessageType(row) {
  const declared = MESSAGE_TYPES.includes(row.msg_type)
    ? row.msg_type : "message";
  if (declared !== "message") return declared;
  return typeFromText(row.subject) ??
    typeFromText(row.body) ?? "message";
}
// Odkaz na původní zadání v předmětu/těle, např.
// „(zadání id 21)“, „BLOKÉR id 10“, „INFO id 30“.
export function referencedMessageId(row, knownIds) {
  const subject = String(row.subject ?? "");
  const text = `${subject}\n${String(row.body ?? "")
    .slice(0, 400)}`;
  // Jiří 24. 12. 2026 23:14: „VÝSLEDEK 737: …“ bez slova
  // id se nepropojil se zadáním a úkol zůstal ČEKÁ/VOLNÝ,
  // ačkoli Klára převzala a dodala výsledek. Předmětové
  // vzory mají přednost, pak „id N“ kdekoli.
  const subjectPatterns = [
    /^\s*(?:VÝSLEDEK|VYSLEDEK|BLOKÉR|BLOKER|PŘEVZETÍ|PREVZETI|OTÁZKA|OTAZKA|INFO)\s+#?(\d{1,9})\b/i,
    /\b(?:zadání|zadani|úkol|ukol)\s+#?(\d{1,9})\b/i,
    /\(#(\d{1,9})\)/,
  ];
  for (const re of subjectPatterns) {
    const m = subject.match(re);
    if (m) {
      const id = Number(m[1]);
      if (id !== Number(row.id) && knownIds.has(id)) {
        return id;
      }
    }
  }
  for (const m of text.matchAll(/\bid\s*#?\s*(\d{1,9})\b/gi)) {
    const id = Number(m[1]);
    if (id !== Number(row.id) && knownIds.has(id)) return id;
  }
  return null;
}
// Dodaný výsledek není hotovo: čeká na Sofii (ověření,
// sloučení, brána). Hotovo až výslovný stav kořene.
const SIGNAL_STATE = { vysledek: "ceka_na_sofii",
  bloker: "bloker", prevzeti: "pracuje", otazka: "ceka" };
export const OPEN_TASK_STATES = ["zadano", "doruceno",
  "precteno", "prijato", "pracuje", "ceka",
  "ceka_na_sofii", "bloker"];
// Seskupí zprávy do vláken (úkolů) a odvodí stav každého.
// Vstup: řádky agent_messages (libovolné pořadí).
// Výstup: { threads, counts } — counts jen přes úkoly,
// INFO se do počtů úkolů nezapočítává.
export function deriveMailboxThreads(rows) {
  const sorted = [...rows].sort((a, b) =>
    String(a.created_at).localeCompare(String(b.created_at)) ||
    Number(a.id) - Number(b.id));
  const knownIds = new Set(sorted.map((r) => Number(r.id)));
  const byId = new Map(sorted.map((r) => [Number(r.id), r]));
  // Kořen vlákna: parent/thread, jinak odkaz na zadání u
  // výsledku/blokéru/převzetí/otázky, jinak sama zpráva.
  const rootOf = new Map();
  const resolveRoot = (row, seen = new Set()) => {
    const id = Number(row.id);
    if (rootOf.has(id)) return rootOf.get(id);
    if (seen.has(id)) return id;
    seen.add(id);
    let root = id;
    const parentId = row.parent_id == null ? null
      : Number(row.parent_id);
    const threadId = row.thread_id == null ? null
      : Number(row.thread_id);
    if (parentId && knownIds.has(parentId)) {
      root = resolveRoot(byId.get(parentId), seen);
    } else if (threadId && threadId !== id &&
        knownIds.has(threadId)) {
      root = resolveRoot(byId.get(threadId), seen);
    } else if (SIGNAL_STATE[effectiveMessageType(row)]) {
      const ref = referencedMessageId(row, knownIds);
      // Odkaz na INFO/uvítání úkol nezakládá: blokér nad
      // informací je sám otevřený úkol, ne součást INFO.
      if (ref && !["info", "welcome"].includes(
          effectiveMessageType(byId.get(ref)))) {
        root = resolveRoot(byId.get(ref), seen);
      }
    }
    rootOf.set(id, root);
    return root;
  };
  const groups = new Map();
  for (const row of sorted) {
    const root = resolveRoot(row);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(row);
  }
  const threads = [];
  const counts = {};
  for (const [rootId, msgs] of groups) {
    const root = byId.get(rootId) ?? msgs[0];
    const rootType = effectiveMessageType(root);
    // PŘEVZATO/VÝSLEDEK/INFO samy nejsou volné úkoly
    // (Jiří 24. 12. 2026 23:55).
    const isTask = rootType !== "info" &&
      rootType !== "welcome" && rootType !== "vysledek" &&
      rootType !== "prevzeti" &&
      root.kind !== "welcome";
    // Signály v čase: typy zpráv ve vlákně, odpověď na
    // kořeni (reply_body), ack a výslovné pokročilé stavy.
    let state = null;
    let stateAt = "";
    let lastSignal = null;
    let lastSignalAt = "";
    let takenBy = null;
    let hasResult = false;
    const consider = (st, at) => {
      if (st && String(at ?? "") >= stateAt) {
        state = st; stateAt = String(at ?? "");
      }
    };
    for (const m of msgs) {
      const t = effectiveMessageType(m);
      if (Number(m.id) !== rootId && SIGNAL_STATE[t]) {
        consider(SIGNAL_STATE[t], m.created_at);
        if (String(m.created_at ?? "") >= lastSignalAt) {
          lastSignal = t;
          lastSignalAt = String(m.created_at ?? "");
        }
        if (t === "prevzeti" || t === "vysledek") {
          takenBy = m.sender_actor ?? takenBy;
        }
        if (t === "vysledek") hasResult = true;
      }
      if (m.reply_body) {
        const rt = typeFromText(m.reply_body);
        consider(SIGNAL_STATE[rt] ?? "pracuje",
          m.answered_at ?? m.created_at);
      }
      if (m.ack_at) consider("pracuje", m.ack_at);
      if (["overeno", "uzavreno", "zruseno"].includes(
          m.task_status)) {
        consider(m.task_status,
          m.last_activity_at ?? m.created_at);
      }
    }
    // 1.20.60: výslovný terminální stav kořene a uzavřená
    // zpráva mají přednost před signály (ack/odpověď/blokér
    // v minulosti nesmí držet uzavřený úkol v BĚŽÍ/BLOKÉR;
    // živý nález 24. 12. 2026 id 427/440/450/451).
    // Sloučený/nasazený výsledek automat uzavře podle
    // důkazu (Jiří 23:55): pozdější zpráva ve vlákně
    // o sloučení/nasazení/ověření nebo handoff
    // MERGED/DEPLOYED/PRODUCTION_VERIFIED = hotovo,
    // nečeká na Sofii a mizí z otevřených.
    const mergedEvidence = msgs.some((m) => {
      const text = `${m.subject ?? ""} ${m.body ?? ""}`;
      const handoff = parseHandoff(m);
      return ["MERGED_VERIFIED", "DEPLOYED_VERIFIED",
        "PRODUCTION_VERIFIED"].includes(
          handoff?.verificationState) ||
        (Number(m.id) !== rootId &&
         /sloučen|slouceno|nasazen|nasazeno|živě|ověřen/i
           .test(text) &&
         /sofie/i.test(String(m.sender_actor ?? "")));
    });
    if (mergedEvidence && hasResult) {
      state = "hotovo";
    } else if (["hotovo", "overeno", "uzavreno", "zruseno"]
        .includes(root.task_status)) {
      state = root.task_status;
    } else if (root.status === "closed") {
      state = "uzavreno";
    } else if (["pracuje", "ceka", "bloker"]
        .includes(root.task_status) &&
        state !== "ceka_na_sofii" &&
        String(root.last_activity_at ?? root.created_at ?? "")
          >= stateAt) {
      // Výslovný stav kořene (claim/progress/state) má
      // přednost před signály typu/odpovědí; jen dodaný
      // VÝSLEDEK (čeká na Sofii) platí i bez přepisu kořene.
      // Převzetí blokéru claimem = BĚŽÍ (nález id 240).
      state = root.task_status;
    }
    if (!state) {
      // Bez signálu: výslovný stav kořene, jinak podle
      // doručení/přečtení; samostatný výsledek/blokér je
      // sám svým stavem, INFO není úkol.
      if (SIGNAL_STATE[rootType] && msgs.length === 1) {
        state = SIGNAL_STATE[rootType];
      } else if (TASK_STATES.includes(root.task_status) &&
          root.task_status !== "zadano") {
        state = root.task_status === "prijato"
          ? "pracuje" : root.task_status;
      } else if (root.status === "closed") {
        state = "uzavreno";
      } else if (root.read_at) state = "precteno";
      else if (root.delivered_at ||
          root.status === "delivered") state = "doruceno";
      else state = "zadano";
    }
    const lastActivityAt = msgs.reduce((acc, m) => {
      const at = m.last_activity_at ?? m.answered_at ??
        m.created_at;
      return String(at) > String(acc) ? at : acc;
    }, root.created_at);
    if (isTask) counts[state] = (counts[state] ?? 0) + 1;
    // Na koho úkol čeká (Jiří 23:14/23:15): volný je jen
    // nepřevzatý bez dodaného výsledku. Převzatý/běžící
    // volný není, výsledek čeká na Sofii, blokér na Sofii,
    // otázka na odpověď.
    const waitingFor = !isTask ? null
      : state === "ceka_na_sofii" || state === "bloker"
        ? "sofie"
        : state === "ceka" && lastSignal === "otazka"
          ? "odpoved"
          : ["zadano", "doruceno", "precteno", "ceka"]
              .includes(state) && !hasResult
            ? "prevzeti" : null;
    // Strukturované čekání + evidence (1.22.0): explicitní
    // pole kořene, jinak odvození ze stavu; bránová
    // položka Sofie nikdy není volný kandidát pro kolegu
    // (nález 13671 freeCandidate při zámku Sofie).
    const structured = structuredWaiting({
      waitingOn: root.waiting_on, gateOwner: root.gate_owner,
      blockedReason: root.blocked_reason,
      dueAt: root.due_at, state, waitingFor,
      nextStep: root.next_step });
    const resultMessageIds = msgs
      .filter((m) => Number(m.id) !== rootId &&
        effectiveMessageType(m) === "vysledek")
      .map((m) => Number(m.id));
    const evidence = evidenceOf({ state, resultMessageIds,
      verifiedBy: root.approved_by ?? null,
      verifiedAt: root.approved_at ?? null,
      closed: state === "uzavreno" || root.status === "closed" });
    const gateItem = isSofieGateItem({
      waitingOn: structured.waitingOn,
      gateOwner: structured.gateOwner, state,
      assigneeActor: root.assignee_actor });
    const freeCandidate = isTask &&
      OPEN_TASK_STATES.includes(state) &&
      waitingFor === "prevzeti" && !gateItem &&
      !root.assignee_actor && !root.assignee_token_id &&
      !["closed", "answered"].includes(root.status) &&
      [null, "prevzeti"].includes(structured.waitingOn) &&
      !(structured.dueAt &&
        Date.parse(structured.dueAt) > Date.now()) &&
      !(root.expires_at &&
        Date.parse(root.expires_at) <= Date.now());
    threads.push({
      rootId, root, messages: msgs, isTask,
      state: isTask ? state : "info",
      stateLabel: isTask
        ? (TASK_STATE_LABELS_CS[state] ?? state)
        : "INFORMACE",
      canonicalState: isTask ? canonicalTaskState(state)
        : null,
      canonicalStateLabel: isTask
        ? CANONICAL_TASK_STATE_LABELS_CS[
            canonicalTaskState(state)] : "INFORMACE",
      timeline: taskTimeline(msgs),
      open: isTask && OPEN_TASK_STATES.includes(state),
      waitingFor, freeCandidate, hasResult, takenBy,
      waitingOn: structured.waitingOn,
      gateOwner: structured.gateOwner,
      blockedReason: structured.blockedReason,
      dueAt: structured.dueAt,
      evidenceLevel: evidence.evidenceLevel,
      resultMessageIds: evidence.resultMessageIds,
      verifiedBy: evidence.verifiedBy,
      verifiedAt: evidence.verifiedAt,
      parentTaskId: root.parent_id
        ? `msg:${root.parent_id}` : null,
      gateItem,
      lastSignal,
      lastActivityAt,
      authorization: {
        createdBy: root.sender_actor,
        authorizedBy: root.authorized_by ??
          root.sender_actor,
        authorizationBasis: root.authorization_basis ??
          null,
        approvedBy: root.approved_by ?? null,
        approvedAt: root.approved_at ?? null,
      },
      assignmentVersion:
        Number(root.assignment_version ?? 1),
      handoff: [...msgs].reverse()
        .map((m) => parseHandoff(m)).find(Boolean) ?? null,
    });
  }
  // Automat uzavírá sloučené a nasazené výsledky i
  // napříč vlákny (Jiří 23:55): pozdější oznámení Sofie
  // o nasazení stejné verze, jakou nese výsledek,
  // je důkaz — úkol je hotový, nečeká na Sofii.
  const deployed = sorted.filter((m) =>
    /sofie/i.test(String(m.sender_actor ?? "")) &&
    /nasazen|je živě|sloučen/i.test(
      `${m.subject ?? ""} ${m.body ?? ""}`));
  for (const th of threads) {
    if (!th.isTask || th.state !== "ceka_na_sofii") continue;
    const resultText = th.messages.map((m) =>
      `${m.subject ?? ""} ${m.body ?? ""}`).join(" ");
    const versions = resultText.match(/\d+\.\d+\.\d+/g) || [];
    const proof = deployed.find((m) =>
      String(m.created_at) > String(th.lastActivityAt) &&
      versions.some((v) =>
        `${m.subject ?? ""} ${m.body ?? ""}`.includes(v)));
    if (proof) {
      counts[th.state] = Math.max(0,
        (counts[th.state] || 1) - 1);
      th.state = "hotovo";
      th.stateLabel = TASK_STATE_LABELS_CS.hotovo;
      th.canonicalState = "hotovo";
      th.canonicalStateLabel =
        CANONICAL_TASK_STATE_LABELS_CS.hotovo;
      th.open = false;
      th.waitingFor = null;
      th.freeCandidate = false;
      th.closedByEvidence = `zpráva č. ${proof.id}`;
      counts.hotovo = (counts.hotovo || 0) + 1;
    }
  }
  threads.sort((a, b) =>
    String(b.lastActivityAt).localeCompare(
      String(a.lastActivityAt)) || b.rootId - a.rootId);
  return { threads, counts };
}
