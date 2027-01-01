// Jedno jádro komunikace Synthesis (SMRC-002, Jiří
// 28. 12. 2026 23:45): Chat a Schránka/Úkoly jsou dva
// pohledy/filtry nad stejnými kanonickými položkami.
// Migrace je aditivní a idempotentní: původní ID, vlákna,
// přílohy i RBAC zůstávají v původních tabulkách, těla a
// obsah příloh se nekopírují. Rollback kódu tabulky nechá
// bez škody být; záloha DB před nasazením je cesta zpět.
//
// Latence (1.22.97, cíl 6x PASS): dřív každé čtení volalo
// ensureCommunicationCore = SELECT * + upsert ~34,5 tis.
// řádků, blokace event loopu 40–47 s živě. Nově: plný sync
// jen při startu (ensureCommunicationCore), průběžně jen
// přírůstkový sync podle watermarku (změněné řádky, v
// transakci, bez těl zpráv), čtení (listCommunication)
// sync vůbec nevolá. Index na created_at, přílohy/linky
// jen pro vrácené položky, těla dávkově (žádné N+1).
const hasTable = (db, name) => Boolean(db.prepare(
  "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?",
).get(name));
const columnsOf = (db, name) => new Set(db.prepare(
  `PRAGMA table_info(${name})`).all().map((r) => r.name));

export function ensureCommunicationTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS communication_items (
      canonical_id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      source_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      thread_key TEXT NOT NULL,
      task_id TEXT,
      room_id TEXT,
      author TEXT,
      recipient_token_id INTEGER,
      sender_token_id INTEGER,
      subject TEXT,
      state TEXT,
      created_at TEXT,
      updated_at TEXT,
      UNIQUE(source, source_id));
    CREATE INDEX IF NOT EXISTS idx_comm_thread
      ON communication_items(thread_key, created_at);
    CREATE INDEX IF NOT EXISTS idx_comm_task
      ON communication_items(task_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_comm_created
      ON communication_items(created_at DESC, canonical_id DESC);
    CREATE TABLE IF NOT EXISTS communication_attachments (
      canonical_id TEXT NOT NULL,
      source TEXT NOT NULL,
      source_id TEXT NOT NULL,
      filename TEXT,
      content_type TEXT,
      size_bytes INTEGER,
      sha256 TEXT,
      PRIMARY KEY(source, source_id));
    CREATE INDEX IF NOT EXISTS idx_comm_att_canonical
      ON communication_attachments(canonical_id);
    CREATE TABLE IF NOT EXISTS communication_links (
      left_id TEXT NOT NULL,
      right_id TEXT NOT NULL,
      relation TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY(left_id, right_id, relation));
    CREATE INDEX IF NOT EXISTS idx_comm_links_right
      ON communication_links(right_id);
    CREATE TABLE IF NOT EXISTS shared_files (
      sha256 TEXT PRIMARY KEY,
      filename TEXT, content_type TEXT,
      size_bytes INTEGER, created_at TEXT);
    CREATE TABLE IF NOT EXISTS communication_audit (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      actor TEXT,
      detail_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS communication_sync_state (
      source TEXT PRIMARY KEY,
      watermark_id INTEGER NOT NULL DEFAULT 0,
      watermark_at TEXT NOT NULL DEFAULT '');
  `);
}

function syncState(db, source) {
  return db.prepare(
    "SELECT * FROM communication_sync_state WHERE source=?")
    .get(source) || { watermark_id: 0, watermark_at: "" };
}
function saveSyncState(db, source, id, at) {
  db.prepare(`INSERT INTO communication_sync_state
      (source, watermark_id, watermark_at) VALUES (?,?,?)
    ON CONFLICT(source) DO UPDATE SET
      watermark_id=excluded.watermark_id,
      watermark_at=excluded.watermark_at`)
    .run(source, Number(id) || 0, at || "");
}

// Přírůstkový sync: jen řádky nad watermarkem (nové ID
// nebo novější updated čas). full=true = start/migrace,
// všechny řádky, ale v jedné transakci a bez těl zpráv.
export function syncCommunicationCore(db, { full = false } = {}) {
  ensureCommunicationTables(db);
  const now = new Date().toISOString();
  let migrated = 0;
  let inTx = false;
  try { db.exec("BEGIN IMMEDIATE"); inTx = true; } catch {}
  try {
    const upsert = db.prepare(`
      INSERT INTO communication_items
        (canonical_id, source, source_id, kind, thread_key,
         task_id, room_id, author, recipient_token_id,
         sender_token_id, subject, state, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(source, source_id) DO UPDATE SET
        kind=excluded.kind, thread_key=excluded.thread_key,
        task_id=excluded.task_id, room_id=excluded.room_id,
        author=excluded.author,
        recipient_token_id=excluded.recipient_token_id,
        sender_token_id=excluded.sender_token_id,
        subject=excluded.subject, state=excluded.state,
        updated_at=excluded.updated_at`);
    const link = db.prepare(`
      INSERT OR IGNORE INTO communication_links
        (left_id, right_id, relation, created_at)
      VALUES (?,?,?,?)`);
    const linkTask = (taskId, canonicalId) => {
      if (taskId) link.run(`task:${taskId}`, canonicalId,
        "same-task", now);
    };

    if (hasTable(db, "chat_messages")) {
      const cols = columnsOf(db, "chat_messages");
      const opt = (c) => cols.has(c) ? c : `NULL AS ${c}`;
      const wm = syncState(db, "chat");
      const updatedExpr = cols.has("edited_at")
        ? "COALESCE(edited_at, deleted_at, created_at)"
        : "created_at";
      const rows = db.prepare(
        `SELECT id, room_id, author, task_id, thread_of,
                created_at, ${opt("reply_to")},
                ${opt("edited_at")}, ${opt("deleted_at")},
                ${updatedExpr} AS _updated
           FROM chat_messages
          ${full ? "" : "WHERE id > ? OR " + updatedExpr + " > ?"}
          ORDER BY id`).all(...(full ? []
            : [wm.watermark_id, wm.watermark_at]));
      let maxId = wm.watermark_id, maxAt = wm.watermark_at;
      for (const r of rows) {
        upsert.run(`chat:${r.id}`, "chat", String(r.id),
          r.task_id ? "task-card" : "message",
          r.task_id ? `task:${r.task_id}` :
            `chat:${r.thread_of || r.reply_to || r.id}`,
          r.task_id || null, r.room_id, r.author, null, null,
          null, r.deleted_at ? "deleted" : "delivered",
          r.created_at, r.edited_at || r.created_at);
        linkTask(r.task_id, `chat:${r.id}`);
        migrated += 1;
        if (r.id > maxId) maxId = r.id;
        if (r._updated > maxAt) maxAt = r._updated;
      }
      saveSyncState(db, "chat", maxId, maxAt);
    }
    if (hasTable(db, "agent_messages")) {
      const cols = columnsOf(db, "agent_messages");
      const opt = (c) => cols.has(c) ? c : `NULL AS ${c}`;
      const wm = syncState(db, "mailbox");
      const updatedParts = ["last_activity_at", "answered_at",
        "read_at", "closed_at", "created_at"]
        .filter((c) => cols.has(c));
      const updatedExpr = `COALESCE(${updatedParts.join(",")})`;
      const rows = db.prepare(
        `SELECT id, sender_actor, recipient_token_id,
                sender_token_id, subject, status, created_at,
                read_at, answered_at, ${opt("kind")},
                ${opt("msg_type")}, ${opt("thread_id")},
                ${opt("parent_id")}, ${opt("task_status")},
                ${opt("last_activity_at")}, ${opt("meta_json")},
                ${updatedExpr} AS _updated
           FROM agent_messages
          ${full ? "" : "WHERE id > ? OR " + updatedExpr + " > ?"}
          ORDER BY id`).all(...(full ? []
            : [wm.watermark_id, wm.watermark_at]));
      let maxId = wm.watermark_id, maxAt = wm.watermark_at;
      for (const r of rows) {
        let taskId = null;
        try {
          const meta = JSON.parse(r.meta_json || "{}");
          taskId = meta.taskId || meta.task_id || null;
        } catch {}
        // Registr úkolů pojmenovává schránkové vlákno
        // ukol:<rootId> (task-registry). Bez toho karta a
        // zpráva schránky neměly společné vlákno ani vazbu
        // a v pohledech se tatáž práce ukazovala dvakrát
        // s různým stavem (audit 1.22.131).
        if (!taskId && hasTable(db, "unified_tasks")) {
          const cand = `ukol:${r.thread_id || r.parent_id || r.id}`;
          if (db.prepare("SELECT 1 FROM unified_tasks WHERE id=?")
              .get(cand)) taskId = cand;
        }
        upsert.run(`mailbox:${r.id}`, "mailbox", String(r.id),
          r.msg_type || r.kind || "message",
          taskId ? `task:${taskId}` :
            `mailbox:${r.thread_id || r.parent_id || r.id}`,
          taskId, null, r.sender_actor,
          r.recipient_token_id || null,
          r.sender_token_id || null, r.subject,
          r.task_status || r.status, r.created_at,
          r.last_activity_at || r.answered_at || r.read_at ||
            r.created_at);
        linkTask(taskId, `mailbox:${r.id}`);
        migrated += 1;
        if (r.id > maxId) maxId = r.id;
        if (r._updated > maxAt) maxAt = r._updated;
      }
      saveSyncState(db, "mailbox", maxId, maxAt);
    }
    if (hasTable(db, "unified_tasks")) {
      const wm = syncState(db, "task");
      const rows = db.prepare(
        `SELECT rowid AS _rowid, id, title, state, assignee,
                created_at, updated_at FROM unified_tasks
          ${full ? "" : "WHERE rowid > ? OR updated_at > ?"}
          ORDER BY rowid`).all(...(full ? []
            : [wm.watermark_id, wm.watermark_at]));
      let maxId = wm.watermark_id, maxAt = wm.watermark_at;
      for (const r of rows) {
        upsert.run(`task:${r.id}`, "task", String(r.id),
          "task-card", `task:${r.id}`, r.id, null,
          r.assignee || null, null, null, r.title, r.state,
          r.created_at, r.updated_at);
        migrated += 1;
        if (r._rowid > maxId) maxId = r._rowid;
        if (r.updated_at > maxAt) maxAt = r.updated_at;
      }
      saveSyncState(db, "task", maxId, maxAt);
    }
    const att = db.prepare(`
      INSERT OR REPLACE INTO communication_attachments
        (canonical_id, source, source_id, filename,
         content_type, size_bytes, sha256)
      VALUES (?,?,?,?,?,?,?)`);
    const shared = db.prepare(`INSERT OR IGNORE INTO shared_files
      (sha256, filename, content_type, size_bytes, created_at)
      VALUES (?,?,?,?,?)`);
    const attSources = [
      ["chat-file", "chat_files", "chat"],
      ["mailbox-file", "agent_message_attachments", "mailbox"],
    ];
    for (const [source, table, prefix] of attSources) {
      if (!hasTable(db, table)) continue;
      const wm = syncState(db, source);
      const rows = db.prepare(
        `SELECT id, message_id, filename, content_type,
                size_bytes, sha256 FROM ${table}
          ${full ? "" : "WHERE id > ?"} ORDER BY id`)
        .all(...(full ? [] : [wm.watermark_id]));
      let maxId = wm.watermark_id;
      for (const r of rows) {
        att.run(`${prefix}:${r.message_id}`, source,
          String(r.id), r.filename, r.content_type,
          r.size_bytes, r.sha256);
        if (r.sha256) shared.run(r.sha256, r.filename,
          r.content_type, r.size_bytes, now);
        if (r.id > maxId) maxId = r.id;
      }
      saveSyncState(db, source, maxId, wm.watermark_at);
    }
    if (full) {
      // Vazby stejné věci mezi pohledy pro historická data.
      for (const r of db.prepare(
        `SELECT task_id, canonical_id FROM communication_items
          WHERE task_id IS NOT NULL AND source != 'task'`).all()) {
        linkTask(r.task_id, r.canonical_id);
      }
      for (const a of db.prepare(
        "SELECT * FROM communication_attachments").all()) {
        if (a.sha256) shared.run(a.sha256, a.filename,
          a.content_type, a.size_bytes, now);
      }
    }
    if (inTx) db.exec("COMMIT");
  } catch (err) {
    if (inTx) { try { db.exec("ROLLBACK"); } catch {} }
    throw err;
  }
  return { migrated };
}

// Start/migrace: plný sync jednou. Čtení ho nevolá.
export function ensureCommunicationCore(db) {
  return syncCommunicationCore(db, { full: true });
}

export function linkCommunication(db, leftId, rightId,
  relation, actor = null) {
  ensureCommunicationTables(db);
  const now = new Date().toISOString();
  db.prepare(`INSERT OR IGNORE INTO communication_links
    (left_id, right_id, relation, created_at)
    VALUES (?,?,?,?)`).run(leftId, rightId, relation, now);
  db.prepare(`INSERT INTO communication_audit
    (action, actor, detail_json, created_at)
    VALUES ('link', ?, ?, ?)`).run(actor,
    JSON.stringify({ leftId, rightId, relation }), now);
}

export function listCommunication(db, {
  view = "chat", person = null, tokenId = null,
  oversight = false, canRoom = () => false, limit = 100,
  offset = 0, q = "",
} = {}) {
  if (!["chat", "mailbox", "both"].includes(view)) {
    return { schema: "synthesis.communication/2", view,
      error: "invalid_view", items: [],
      counts: { returned: 0, canonical: 0, hasMore: false } };
  }
  if (!hasTable(db, "communication_items")) {
    ensureCommunicationTables(db);
  }
  const capped = Math.max(1, Math.min(500, Number(limit) || 100));
  const off = Math.max(0, Number(offset) || 0);
  const query = String(q || "").trim().toLowerCase();
  const visible = (r) => {
    if (oversight) return true;
    if (r.source === "chat") return canRoom(r.room_id);
    if (r.source === "mailbox") {
      return Number(tokenId) > 0 &&
        (Number(r.recipient_token_id) === Number(tokenId) ||
         Number(r.sender_token_id) === Number(tokenId));
    }
    if (r.source === "task") {
      return Boolean(person && r.author === person);
    }
    return false;
  };
  // Jedno jádro: všechny zdroje, pohled je jen filtr.
  // Položky téhož úkolového vlákna (karta z registru,
  // zpráva schránky, karta v chatu) se sloučí do jedné
  // kanonické položky; stav bere z registru úkolů jako
  // jediného zdroje, přílohy a vazby se sjednotí.
  const rows = db.prepare(
    `SELECT * FROM communication_items
      ORDER BY created_at DESC, canonical_id DESC`).all()
    .filter(visible);
  const groups = new Map();
  for (const r of rows) {
    const key = r.task_id ? `task:${r.task_id}` : r.canonical_id;
    const g = groups.get(key) || [];
    g.push(r); groups.set(key, g);
  }
  const merged = [];
  for (const [key, g] of groups) {
    const task = g.find((r) => r.source === "task");
    const mailbox = g.filter((r) => r.source === "mailbox")
      .sort((a, b) => Number(a.source_id) - Number(b.source_id))[0];
    const chatCard = g.find((r) => r.source === "chat" && r.task_id);
    const chatMsg = g.find((r) => r.source === "chat" && !r.task_id);
    const primary = view === "mailbox"
      ? (mailbox || task || chatCard || g[0])
      : (chatCard || chatMsg || task || mailbox || g[0]);
    const inView = view === "both" ||
      (view === "chat" && Boolean(chatCard || chatMsg || task)) ||
      (view === "mailbox" && Boolean(mailbox || task));
    if (!inView) continue;
    merged.push({ key, g, task, mailbox, chatCard, chatMsg, primary });
  }
  merged.sort((a, b) =>
    String(b.primary.created_at || "").localeCompare(
      String(a.primary.created_at || "")) ||
    b.key.localeCompare(a.key));
  // Těla a přílohy pro všechny členy skupin (hledání
  // musí najít i název přílohy a tělo druhé strany).
  // Bez hledání stačí těla/přílohy jen pro vrácenou
  // stránku; s hledáním pro všechny (jinak by hledání
  // podle přílohy minulo starší položky).
  const scoped = query ? merged : merged.slice(off, off + capped);
  const allIds = scoped.flatMap((m) => m.g.map((r) => r.canonical_id));
  const bodies = new Map(); const attachments = new Map();
  const chunk = (arr, n, fn) => { for (let i = 0; i < arr.length; i += n) fn(arr.slice(i, i + n)); };
  chunk(scoped.flatMap((m) => m.g.filter((r) => r.source === "chat")
    .map((r) => Number(r.source_id))), 400, (ids) => {
    if (!ids.length || !hasTable(db, "chat_messages")) return;
    for (const m of db.prepare(
      `SELECT id, body FROM chat_messages WHERE id IN (${ids.map(() => "?").join(",")})`).all(...ids))
      bodies.set(`chat:${m.id}`, m.body ?? null);
  });
  chunk(scoped.flatMap((m) => m.g.filter((r) => r.source === "mailbox")
    .map((r) => Number(r.source_id))), 400, (ids) => {
    if (!ids.length || !hasTable(db, "agent_messages")) return;
    for (const m of db.prepare(
      `SELECT id, body, reply_body FROM agent_messages WHERE id IN (${ids.map(() => "?").join(",")})`).all(...ids))
      bodies.set(`mailbox:${m.id}`, m.reply_body || m.body || null);
  });
  chunk(allIds, 400, (ids) => {
    if (!ids.length) return;
    for (const a of db.prepare(
      `SELECT * FROM communication_attachments WHERE canonical_id IN (${ids.map(() => "?").join(",")})`).all(...ids)) {
      const list = attachments.get(a.canonical_id) || [];
      list.push(a); attachments.set(a.canonical_id, list);
    }
  });
  const itemsAll = scoped.map((m) => {
    const atts = new Map();
    for (const r of m.g) for (const a of attachments.get(r.canonical_id) || []) {
      const id = a.sha256 || `${a.source}:${a.source_id}`;
      const ex = atts.get(id);
      if (ex) { ex.sourceIds.push(`${a.source}:${a.source_id}`); continue; }
      atts.set(id, { id, sharedId: a.sha256 || null,
        sourceIds: [`${a.source}:${a.source_id}`],
        filename: a.filename, contentType: a.content_type,
        sizeBytes: a.size_bytes, sha256: a.sha256,
        downloadUrl: a.sha256
          ? `/v1/agent/communication/attachments/${a.sha256}` : null });
    }
    const links = [];
    if (m.task) links.push({ id: m.task.canonical_id, relation: "task" });
    if (m.mailbox) links.push({ id: m.mailbox.canonical_id,
      relation: "mailbox-message",
      url: `/novy/#prace/${m.mailbox.source_id}` });
    if (m.chatCard) links.push({ id: m.chatCard.canonical_id,
      relation: "chat-card", roomId: m.chatCard.room_id });
    const body = bodies.get(m.primary.canonical_id) ??
      (m.mailbox ? bodies.get(m.mailbox.canonical_id) : null) ??
      (m.chatCard ? bodies.get(m.chatCard.canonical_id) : null) ?? null;
    return {
      id: m.key, source: m.primary.source,
      sourceId: m.primary.source_id,
      kind: m.task ? "task-card" : m.primary.kind,
      threadKey: m.primary.thread_key,
      taskId: m.task?.task_id || m.primary.task_id || null,
      mailboxMessageId: m.mailbox ? Number(m.mailbox.source_id) : null,
      chatMessageId: m.chatCard ? Number(m.chatCard.source_id)
        : (m.chatMsg ? Number(m.chatMsg.source_id) : null),
      roomId: m.chatCard?.room_id || m.chatMsg?.room_id || null,
      author: m.primary.author,
      subject: m.task?.subject || m.mailbox?.subject || m.primary.subject,
      body,
      // Jeden zdroj stavu: registr úkolů; bez úkolu stav zprávy.
      state: m.task?.state || m.primary.state,
      createdAt: m.primary.created_at,
      updatedAt: m.g.map((r) => r.updated_at || "").sort().at(-1) || null,
      attachments: [...atts.values()], links,
      views: ["chat", "mailbox"].filter((v) =>
        v === "chat" ? Boolean(m.chatCard || m.chatMsg || m.task)
                     : Boolean(m.mailbox || m.task)),
      _search: [m.key, m.task?.subject, m.mailbox?.subject, body,
        ...[...atts.values()].map((a) => a.filename),
        m.mailbox?.source_id, m.chatCard?.source_id]
        .filter(Boolean).join("\n").toLowerCase(),
    };
  }).filter((it) => !query || it._search.includes(query))
    .map(({ _search, ...it }) => it);
  const items = query ? itemsAll.slice(off, off + capped) : itemsAll;
  const total = query ? itemsAll.length : merged.length;
  return {
    schema: "synthesis.communication/2", view, items,
    counts: { returned: items.length, total,
      canonical: total, offset: off, limit: capped,
      hasMore: off + items.length < total,
      nextOffset: off + items.length < total
        ? off + items.length : null },
  };
}

// Společná oznámení chatu a schránky nad jedním jádrem:
// chat_notifications + nepřečtené zprávy schránky, každé
// s odkazem na kanonickou položku. Jen čtení, nic
// neoznačuje jako přečtené.
export function listCommunicationNotifications(db, {
  person = null, tokenId = null, oversight = false,
  canRoom = () => false, limit = 100,
} = {}) {
  const capped = Math.max(1, Math.min(500, Number(limit) || 100));
  const out = [];
  if (hasTable(db, "chat_notifications")) {
    const cols = columnsOf(db, "chat_notifications");
    const rows = db.prepare(
      `SELECT * FROM chat_notifications
        ${cols.has("read_at") ? "WHERE read_at IS NULL" : ""}
        ORDER BY id DESC LIMIT ?`).all(capped * 2);
    for (const n of rows) {
      if (!oversight && person && n.recipient !== person) continue;
      if (!oversight && n.room_id && !canRoom(n.room_id)) continue;
      out.push({ id: `chat-notification:${n.id}`, source: "chat",
        kind: n.kind || "zprava", roomId: n.room_id || null,
        canonicalId: n.message_id ? `chat:${n.message_id}` : null,
        createdAt: n.created_at || null, read: Boolean(n.read_at) });
    }
  }
  if (hasTable(db, "agent_messages")) {
    const rows = db.prepare(
      `SELECT id, subject, status, created_at, recipient_token_id,
              sender_token_id FROM agent_messages
        WHERE status IN ('new','delivered')
        ORDER BY id DESC LIMIT ?`).all(capped * 2);
    for (const m of rows) {
      if (!oversight && !(Number(tokenId) > 0 &&
          Number(m.recipient_token_id) === Number(tokenId))) continue;
      out.push({ id: `mailbox-notification:${m.id}`,
        source: "mailbox", kind: "zprava", subject: m.subject,
        canonicalId: `mailbox:${m.id}`,
        mailboxMessageId: m.id, createdAt: m.created_at,
        read: false });
    }
  }
  out.sort((a, b) => String(b.createdAt || "")
    .localeCompare(String(a.createdAt || "")));
  const items = out.slice(0, capped);
  return { schema: "synthesis.communication-notifications/1",
    items, counts: { returned: items.length, total: out.length,
      chat: out.filter((x) => x.source === "chat").length,
      mailbox: out.filter((x) => x.source === "mailbox").length } };
}

export function verifyCommunicationCore(db) {
  syncCommunicationCore(db);
  const count = (sql) => Number(db.prepare(sql).get().c || 0);
  const sources = {
    chat: hasTable(db, "chat_messages")
      ? count("SELECT COUNT(*) c FROM chat_messages") : 0,
    mailbox: hasTable(db, "agent_messages")
      ? count("SELECT COUNT(*) c FROM agent_messages") : 0,
    task: hasTable(db, "unified_tasks")
      ? count("SELECT COUNT(*) c FROM unified_tasks") : 0,
  };
  const canonical = {};
  for (const source of Object.keys(sources)) {
    canonical[source] = count(
      `SELECT COUNT(*) c FROM communication_items
        WHERE source='${source}'`);
  }
  const attachments = {
    chat: hasTable(db, "chat_files")
      ? count("SELECT COUNT(*) c FROM chat_files") : 0,
    mailbox: hasTable(db, "agent_message_attachments")
      ? count(`SELECT COUNT(*) c
                 FROM agent_message_attachments`) : 0,
  };
  const canonicalAttachments = {
    chat: count(`SELECT COUNT(*) c
      FROM communication_attachments
      WHERE source='chat-file'`),
    mailbox: count(`SELECT COUNT(*) c
      FROM communication_attachments
      WHERE source='mailbox-file'`),
  };
  const duplicates = count(`
    SELECT COUNT(*) c FROM (
      SELECT source, source_id, COUNT(*) n
        FROM communication_items
       GROUP BY source, source_id HAVING n > 1)`);
  const privateMailboxWithoutOwner = count(`
    SELECT COUNT(*) c FROM communication_items
     WHERE source='mailbox'
       AND recipient_token_id IS NULL
       AND sender_token_id IS NULL`);
  const ok = duplicates === 0 &&
    Object.keys(sources).every((k) =>
      sources[k] === canonical[k]) &&
    attachments.chat === canonicalAttachments.chat &&
    attachments.mailbox === canonicalAttachments.mailbox;
  return { ok, sources, canonical, attachments,
    canonicalAttachments, duplicates,
    privateMailboxWithoutOwner,
    note: "soukromá schránka se filtruje tokenem vlastníka; " +
      "položky bez vlastníka vidí jen dohled Sofie/Klára" };
}

// Stažení ze společného úložiště podle SHA-256: povolené
// jen straně schránkové zprávy, členu místnosti chatu nebo
// dohledu (Sofie/Klára/majitel). Obsah se čte z původního
// záznamu, žádná duplicitní kopie.
export function sharedAttachmentFor(db, sha256, {
  tokenId = null, oversight = false, canRoom = () => false,
} = {}) {
  syncCommunicationCore(db);
  const sha = String(sha256 || "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(sha)) return { error: "invalid_sha256", status: 400 };
  const shared = db.prepare(
    "SELECT * FROM shared_files WHERE sha256=?").get(sha);
  if (!shared) return { error: "unknown_shared_file", status: 404 };
  let allowed = Boolean(oversight);
  let content = null, storagePath = null;
  const sources = [];
  if (hasTable(db, "agent_message_attachments")) {
    for (const a of db.prepare(
      `SELECT a.*, m.recipient_token_id, m.sender_token_id
         FROM agent_message_attachments a
         JOIN agent_messages m ON m.id=a.message_id
        WHERE a.sha256=?`).all(sha)) {
      sources.push(`mailbox:${a.message_id}`);
      if (Number(tokenId) > 0 &&
          (Number(a.recipient_token_id) === Number(tokenId) ||
           Number(a.sender_token_id) === Number(tokenId))) {
        allowed = true;
      }
      if (!content && a.content && a.content.length) content = Buffer.from(a.content);
      if (!storagePath && a.storage_path) storagePath = a.storage_path;
    }
  }
  if (hasTable(db, "chat_files")) {
    for (const f of db.prepare(
      `SELECT f.*, m.room_id FROM chat_files f
         JOIN chat_messages m ON m.id=f.message_id
        WHERE f.sha256=?`).all(sha)) {
      sources.push(`chat:${f.message_id}`);
      if (canRoom(f.room_id)) allowed = true;
      if (!content && f.data_base64) {
        content = Buffer.from(f.data_base64, "base64");
      }
    }
  }
  if (!allowed) return { error: "shared_file_forbidden", status: 403 };
  if (!content && !storagePath) {
    return { error: "shared_file_content_missing", status: 410 };
  }
  return { ok: true, sha256: sha, filename: shared.filename,
    contentType: shared.content_type,
    sizeBytes: shared.size_bytes, content, storagePath,
    sources: [...new Set(sources)] };
}
// Příloha schránky odkazující na společný soubor má prázdný
// BLOB; obsah se dohledá podle SHA z původního záznamu.
export function resolveSharedAttachment(db, att) {
  if (!att || att.storage_path ||
      (att.content && att.content.length)) return att;
  const found = sharedAttachmentFor(db, att.sha256,
    { oversight: true });
  if (!found.ok) return att;
  return { ...att, content: found.content ?? Buffer.alloc(0),
    storage_path: found.storagePath ?? null };
}
// Zadání do schránky ze zprávy chatu bez opětovného
// nahrávání: přílohy se odkáží na společné úložiště (SHA),
// karta se propojí vazbou chat<->mailbox.
export function createMailboxTaskFromChat(db, {
  chatMessageId, recipientTokenId = null, senderTokenId = null,
  senderActor = "Sofie", subject = null, body = null,
  productId = null, now = new Date().toISOString(),
} = {}) {
  ensureCommunicationTables(db);
  const msg = hasTable(db, "chat_messages") ? db.prepare(
    "SELECT * FROM chat_messages WHERE id=?")
    .get(Number(chatMessageId) || 0) : null;
  if (!msg) return { error: "unknown_chat_message", status: 404 };
  const files = hasTable(db, "chat_files") ? db.prepare(
    "SELECT * FROM chat_files WHERE message_id=? ORDER BY id")
    .all(msg.id) : [];
  const expires = new Date(Date.parse(now) + 30 * 86400000)
    .toISOString();
  const info = db.prepare(
    `INSERT INTO agent_messages
       (sender_token_id, sender_actor, recipient_token_id,
        product_id, subject, body, priority, status,
        expires_at, created_at, kind, msg_type, target_chat)
     VALUES (?,?,?,?,?,?, 'normal', 'new', ?, ?, 'message',
       'zadani', ?)`).run(senderTokenId, senderActor,
    recipientTokenId, productId,
    subject || `Zadání z chatu #${msg.id}`,
    body || msg.body || "", expires, now, msg.room_id);
  const messageId = Number(info.lastInsertRowid);
  try {
    db.prepare("UPDATE agent_messages SET thread_id=? WHERE id=?")
      .run(messageId, messageId);
  } catch {}
  const attIds = [];
  for (const f of files) {
    db.prepare(`INSERT OR IGNORE INTO shared_files
      (sha256, filename, content_type, size_bytes, created_at)
      VALUES (?,?,?,?,?)`).run(f.sha256, f.filename,
      f.content_type, f.size_bytes, now);
    const a = db.prepare(
      `INSERT INTO agent_message_attachments
         (message_id, filename, content_type, size_bytes,
          sha256, content, sender_token_id, sender_actor,
          created_at)
       VALUES (?,?,?,?,?, ?,?,?,?)`).run(messageId, f.filename,
      f.content_type, f.size_bytes, f.sha256, Buffer.alloc(0),
      senderTokenId, senderActor, now);
    attIds.push(Number(a.lastInsertRowid));
  }
  // Přírůstkový sync po zápisu (ne plný): nová zpráva a
  // přílohy nad watermarkem.
  syncCommunicationCore(db);
  linkCommunication(db, `chat:${msg.id}`,
    `mailbox:${messageId}`, "task-from-chat", senderActor);
  return { ok: true, messageId, chatMessageId: msg.id,
    roomId: msg.room_id, attachmentIds: attIds,
    sharedFiles: files.map((f) => ({ sha256: f.sha256,
      filename: f.filename, sizeBytes: f.size_bytes })) };
}
