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
// Druhy zpráv (1.20.38): běžná zpráva, automatické uvítání
// při vydání tokenu a první zpráva uživatele Sofii.
export const MESSAGE_KINDS = ["message", "welcome", "first"];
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
};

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
  if (!cols.includes("kind")) {
    db.exec("ALTER TABLE agent_messages ADD COLUMN kind TEXT NOT NULL DEFAULT 'message'");
  }
  // Jedna uvítací zpráva na token (1.20.38): unikátní
  // částečný index drží idempotenci i při souběhu.
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS
    idx_agent_messages_welcome_token
    ON agent_messages(recipient_token_id)
    WHERE kind = 'welcome' AND recipient_token_id IS NOT NULL`);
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
