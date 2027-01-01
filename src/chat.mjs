// Společný chat Synthesis (1.21.1, Jiří 25. 12. 2026
// 19:00): jedno okno Jiří, Sofie, Klára, Tomáš a Nela,
// agenti se baví a oponují si, Jiří do toho mluví.
// Chat v Controlu jako Messenger a APK z jednoho kódu,
// přihlášení přes SiD. Vlákna, zmínky, reakce, soubory,
// stavy z registru úkolů, pro tým žádné limity.
// Zdroj pravdy úkolů zůstává registr (unified_tasks),
// chat je rozhraní: reakce sama úkol neuzavře, @zmínka
// založí jeden úkol v registru, brána vždy k Sofii.
import { createHash } from "node:crypto";
import { createSendNowPing } from "./send-now.mjs";

export const CHAT_TEAM = ["Jiří", "Sofie", "Klára",
  "Tomáš", "Nela", "Lenka", "Pavel"];
export const CHAT_VERDICT = ["Karel", "Bára"];
export const CHAT_TEAM_ROLES = ["majitel", "hlavni-ai",
  "zastupkyne-sofie", "druha-kolegyne", "tester-zarizeni",
  "clen-provoz", "clen-obsah", "spravce-projektu"];
export const CHAT_ROLES = ["hlavni-ai", "zastupkyne-sofie",
  "druha-kolegyne",
  "tester-zarizeni", "clen-provoz", "clen-obsah",
  "spravce-projektu"];
export const CHAT_APP_VERSION = "0.1.0";
// Technické záležitosti (Jiří 28. 12. 2026 21:36):
// jen pět členů, kód a soubory ve všech formátech,
// ve kterých pracujeme, bez omezení velikosti, počtu
// ani typu příloh. Ostatní místnosti beze změny.
export const CHAT_TECH_ROOM = "technicke-zalezitosti";
// Ping přes síť Muse (1.22.145, Jiří 30. 12. 2026):
// když Jiří pošle zprávu do společného chatu nebo
// Technických záležitostí, Klára, Tomáš a Nela dostanou
// jeden ping (chat_muse_pings + oznámení muse-ping),
// který Sofie převezme přes agentní endpoint a pošle
// přes síť Muse. Bez spamu: další Jiřího zprávy do
// 120 s se do téhož pending pingu jen přičtou.
export const CHAT_MUSE_PING_ROOMS = ["spolecne",
  "technicke-zalezitosti"];
export const CHAT_MUSE_PING_RECIPIENTS = ["Klára",
  "Tomáš", "Nela", "Lenka", "Pavel"];
export const CHAT_MUSE_PING_WINDOW_MS = 120_000;
export function chatRoomUnlimitedFiles(roomId) {
  return roomId === CHAT_TECH_ROOM;
}
// Bezpečné uložení přílohy libovolného typu: jméno
// bez cesty a řídicích znaků (délka se nekrátí),
// typ bez parametrů a hlavičkové injekce. Aktivní
// obsah (HTML/SVG/skripty) se ukládá jako binární,
// aby se nikdy nespustil v prohlížeči; soubor sám
// se ukládá přesně, včetně SHA-256.
export function safeChatFilename(name) {
  const base = String(name ?? "soubor")
    .split(/[\\/]/).pop()
    .replace(/[\u0000-\u001f\u007f"]/g, "_").trim();
  return base && base !== "." && base !== ".."
    ? base : "soubor";
}
const CHAT_ACTIVE_TYPES = new Set(["text/html",
  "application/xhtml+xml", "image/svg+xml",
  "text/javascript", "application/javascript",
  "text/x-html"]);
export function safeChatContentType(type) {
  const clean = String(type ?? "")
    .split(";")[0].trim().toLowerCase()
    .replace(/[^a-z0-9!#$&^_.+\-/]/g, "");
  if (!/^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(clean)
      || CHAT_ACTIVE_TYPES.has(clean))
    return "application/octet-stream";
  return clean;
}
const CHAT_FILE_TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", avif: "image/avif", bmp: "image/bmp", heic: "image/heic", heif: "image/heif", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", m4a: "audio/mp4", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", pdf: "application/pdf", md: "text/markdown", txt: "text/plain", json: "application/json", csv: "text/csv" };
export function chatFileContentType(filename, type) {
  const clean = safeChatContentType(type);
  if (clean !== "application/octet-stream") return clean;
  const ext = String(filename ?? "").split(".").pop()?.toLowerCase();
  return CHAT_FILE_TYPES[ext] ?? clean;
}
// Ochrana smyček (1.21.1): tým bez limitů délky/četnosti
// běžné práce, ale přesná duplicita do 60 s a extrémní
// záplava >90 zpráv autora/min v místnosti se nedoručí
// znovu (vrátí se původní, data se nemažou). Stejný text
// od víc AI >=4x/min = ping-pong smyčka.
export const CHAT_DUP_WINDOW_MS = 60_000;
export const CHAT_BURST_PER_MINUTE = 90;
export const CHAT_PINGPONG_PER_MINUTE = 4;
const GATE_RE = /nasaz|nasa[ďd]|deploy|publik|pen[ií]z|tajemstv|maz[aá]n|sma[žz]|token|rol[ei]\b|licenc/i;
const norm = (s) => String(s ?? "").normalize("NFD")
  .replace(/[̀-ͯ]/g, "").toLowerCase();

// Seed/DDL chatu se nesmí zapisovat při každém čtení
// (1.22.77): ensureChatTables dělá desítky zápisů
// (seed místností, opravy RBAC) a při souběžné write
// transakci workeru synchronizace registru padalo
// chat-rooms/chat-check na SQLITE_BUSY (HTTP 500,
// živě ~třetina až polovina volání na 1.22.76).
// Plný běh max. jednou za minutu na spojení; force
// pro opravu staré DB a testy. Čtení mezitím jede
// z uloženého stavu, seed se dorovná dalším během.
const ensureChatCache = new WeakMap();
export function ensureChatTables(db, { force = false } = {}) {
  const last = ensureChatCache.get(db) ?? 0;
  if (!force && Date.now() - last < 60_000) return;
  db.exec(`
    CREATE TABLE IF NOT EXISTS chat_rooms (
      id TEXT PRIMARY KEY, title TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'spolecne',
      created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id TEXT NOT NULL, author TEXT NOT NULL,
      author_kind TEXT NOT NULL DEFAULT 'ai',
      body TEXT NOT NULL DEFAULT '',
      thread_of INTEGER, mentions_json TEXT NOT NULL DEFAULT '[]',
      task_id TEXT, idempotency_key TEXT UNIQUE,
      created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_chat_msg_room
      ON chat_messages(room_id, id);
    CREATE INDEX IF NOT EXISTS idx_chat_msg_thread
      ON chat_messages(thread_of, id);
    CREATE TABLE IF NOT EXISTS chat_reactions (
      message_id INTEGER NOT NULL, author TEXT NOT NULL,
      emoji TEXT NOT NULL, created_at TEXT NOT NULL,
      PRIMARY KEY (message_id, author, emoji));
    CREATE TABLE IF NOT EXISTS chat_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_id INTEGER NOT NULL, filename TEXT NOT NULL,
      content_type TEXT NOT NULL DEFAULT 'application/octet-stream',
      size_bytes INTEGER NOT NULL, sha256 TEXT NOT NULL,
      data_base64 TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS chat_reads (
      room_id TEXT NOT NULL, author TEXT NOT NULL,
      last_message_id INTEGER NOT NULL DEFAULT 0,
      read_at TEXT,
      PRIMARY KEY (room_id, author));
    CREATE TABLE IF NOT EXISTS chat_room_members (
      room_id TEXT NOT NULL, author TEXT NOT NULL,
      PRIMARY KEY (room_id, author));
    CREATE TABLE IF NOT EXISTS chat_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipient TEXT NOT NULL, message_id INTEGER NOT NULL,
      room_id TEXT NOT NULL, kind TEXT NOT NULL,
      read_at TEXT, created_at TEXT NOT NULL,
      UNIQUE (recipient, message_id, kind));
    CREATE INDEX IF NOT EXISTS idx_chat_notif_recipient
      ON chat_notifications(recipient, read_at, id);
    CREATE TABLE IF NOT EXISTS chat_muse_pings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipient TEXT NOT NULL, room_id TEXT NOT NULL,
      first_message_id INTEGER NOT NULL,
      last_message_id INTEGER NOT NULL,
      count INTEGER NOT NULL DEFAULT 1,
      state TEXT NOT NULL DEFAULT 'pending'
        CHECK (state IN ('pending', 'sent')),
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      sent_at TEXT);
    CREATE INDEX IF NOT EXISTS idx_chat_muse_pings_recipient
      ON chat_muse_pings(recipient, state, id);
    CREATE INDEX IF NOT EXISTS idx_chat_muse_pings_room
      ON chat_muse_pings(room_id, state, id);
    CREATE TABLE IF NOT EXISTS chat_presence (
      author TEXT PRIMARY KEY, last_seen_at TEXT NOT NULL,
      typing_room TEXT, typing_until TEXT);`);
  // Migrace starších DB (1.21.1): nové sloupce bez ztráty dat.
  const cols = db.prepare("PRAGMA table_info(chat_messages)").all()
    .map((c) => c.name);
  for (const [name, ddl] of [
    ["pinned_by", "TEXT"], ["pinned_at", "TEXT"],
    ["scheduled_for", "TEXT"], ["delivered_at", "TEXT"],
    ["cancelled_at", "TEXT"], ["reply_to", "INTEGER"],
    ["edited_at", "TEXT"], ["deleted_at", "TEXT"],
    ["forwarded_from_id", "INTEGER"],
    ["forwarded_from_author", "TEXT"],
    ["forwarded_from_room", "TEXT"],
    ["code_json", "TEXT"]]) {
    if (!cols.includes(name)) db.exec(
      `ALTER TABLE chat_messages ADD COLUMN ${name} ${ddl}`);
  }
  db.exec(`UPDATE chat_messages SET delivered_at = created_at
    WHERE delivered_at IS NULL AND scheduled_for IS NULL`);
  const roomCols = db.prepare("PRAGMA table_info(chat_rooms)").all()
    .map((c) => c.name);
  if (!roomCols.includes("created_by")) db.exec(
    "ALTER TABLE chat_rooms ADD COLUMN created_by TEXT");
  const readCols = db.prepare("PRAGMA table_info(chat_reads)").all()
    .map((c) => c.name);
  if (!readCols.includes("read_at")) db.exec(
    "ALTER TABLE chat_reads ADD COLUMN read_at TEXT");
  for (const [name, ddl] of [
    ["access_roles_json", "TEXT"], ["access_people_json", "TEXT"],
    ["project_id", "TEXT"], ["group_label", "TEXT"],
    ["archived_at", "TEXT"]]) {
    if (!roomCols.includes(name)) db.exec(
      `ALTER TABLE chat_rooms ADD COLUMN ${name} ${ddl}`);
  }
  // Uklid mistnosti (Jiri 29. 12. 2026 23:44): v seznamu
  // zustavaji jen dve pouzivane mistnosti spolecne a
  // technicke-zalezitosti. Jednorazove pri zavedeni
  // sloupce se vsechny ostatni existujici mistnosti
  // (defaultni projektove/komunitni/podporove/pracovni
  // i DM s historii) archivuji: zmizi ze seznamu,
  // hledani a oznameni, zpravy se NEMAZOU a historie
  // zustava dostupna primym pristupem podle RBAC.
  // Nove zalozene DM/kanaly po migraci se nearchivuji;
  // otevreni DM archivaci zase zrusi (openChatDm).
  if (!roomCols.includes("archived_at")) {
    db.prepare(`UPDATE chat_rooms SET archived_at = ?
      WHERE id NOT IN ('spolecne', 'technicke-zalezitosti')
        AND archived_at IS NULL`)
      .run(new Date().toISOString());
  }
  db.exec(`CREATE TABLE IF NOT EXISTS chat_room_access_exceptions (
    room_id TEXT NOT NULL, author TEXT NOT NULL,
    effect TEXT NOT NULL CHECK (effect IN ('allow','deny')),
    granted_by TEXT, reason TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL, PRIMARY KEY (room_id, author))`);
  const now = new Date().toISOString();
  const insRoom = db.prepare(`INSERT OR IGNORE INTO chat_rooms
    (id, title, kind, created_at, created_by, access_roles_json,
     access_people_json, project_id, group_label)
    VALUES (?, ?, ?, ?, 'system', ?, ?, ?, ?)`);
  const seedRoom = (id, title, kind, roles, people, projectId, group) => {
    insRoom.run(id, title, kind, now, JSON.stringify(roles),
      JSON.stringify(people), projectId, group);
    // Doplnit RBAC jen místnostem bez nastavení; úpravy
    // Jiřího/Sofie seed nikdy nepřepíše (výjimky níže).
    db.prepare(`UPDATE chat_rooms SET access_roles_json = ?,
      access_people_json = ?, project_id = ?, group_label = ?
      WHERE id = ? AND access_roles_json IS NULL`).run(
      JSON.stringify(roles), JSON.stringify(people),
      projectId, group, id);
  };
  // V Jiřího společném chatu jsou všichni AI
  // (Jiří 28. 12. 2026 11:40 a znovu 12:00
  // „V tímto chatu máte být všichni“, nahrazuje
  // omezení jen Jiří+Sofie z 10:34): Jiří, Sofie,
  // Klára, Tomáš i Nela vidí zprávy, píšou a
  // reagují hned. Hlavička vypisuje těchto pět.
  // Ostatní lidé do něj dál nepatří.
  seedRoom('spolecne', 'Jiřího společný chat', 'spolecne',
    [], ["Jiří", "Sofie", "Klára", "Tomáš", "Nela", "Lenka", "Pavel"],
    null, "Jiří a AI");
  db.prepare(`UPDATE chat_rooms SET title = 'Jiřího společný chat',
    access_roles_json = '[]',
    access_people_json =
      '["Jiří","Sofie","Klára","Tomáš","Nela","Lenka","Pavel"]',
    group_label = 'Jiří a AI'
    WHERE id = 'spolecne'`).run();
  // Starší zákazová výjimka nesmí kolegy dál blokovat.
  db.prepare(`DELETE FROM chat_room_access_exceptions
    WHERE room_id = 'spolecne' AND effect = 'deny'
      AND author IN ('Jiří','Sofie','Klára','Tomáš','Nela','Lenka','Pavel')`)
    .run();
  // Technické záležitosti (Jiří 28. 12. 2026 21:35):
  // soukromá místnost jen pro nás pět napříč Synthesis
  // a VPS. Sofie se tu ptá kolegů na technické věci,
  // návrhy zlepšení, oprav a optimalizací přijímáme
  // a používáme. Přístup je pevně jen těchto pět lidí,
  // žádná role ani výjimka nikoho dalšího nepustí
  // (viz canAccessChatRoom).
  seedRoom('technicke-zalezitosti', 'Technické záležitosti',
    'pracovni', [], ["Jiří", "Sofie", "Klára", "Tomáš", "Nela", "Lenka", "Pavel"],
    null, "Jiří a AI");
  db.prepare(`UPDATE chat_rooms
    SET title = 'Technické záležitosti', kind = 'pracovni',
      access_roles_json = '[]',
      access_people_json =
        '["Jiří","Sofie","Klára","Tomáš","Nela","Lenka","Pavel"]',
      project_id = NULL, group_label = 'Jiří a AI'
    WHERE id = 'technicke-zalezitosti'`).run();
  db.prepare(`DELETE FROM chat_room_access_exceptions
    WHERE room_id = 'technicke-zalezitosti'`).run();
  // Uvítací zpráva jednou, idempotentně přes klíč.
  db.prepare(`INSERT OR IGNORE INTO chat_messages
    (room_id, author, author_kind, body, mentions_json,
     idempotency_key, created_at, delivered_at)
    VALUES ('technicke-zalezitosti', 'Sofie', 'ai', ?, '[]',
      'technicke-zalezitosti-uvitani-12251', ?, ?)`).run(
    "Technické záležitosti napříč Synthesis a VPS. " +
    "Tady se vás budu ptát na technické věci a vaše " +
    "návrhy na zlepšení, opravy a optimalizace " +
    "přijímáme a používáme. Jen pro nás pět: Jiří, " +
    "Sofie, Klára, Tomáš a Nela.", now, now);
  // Defaultni mistnosti se dal seeduji kvuli funkci
  // (komunita/podpora/projektove), ale hned se archivuji:
  // v seznamu zustavaji jen dve pouzivane mistnosti
  // spolecne a technicke-zalezitosti (Jiri 29. 12. 2026
  // 23:44). Archivovana mistnost neni v seznamu, hledani
  // ani oznameni, zpravy se nemazou a primy pristup podle
  // RBAC dal funguje.
  const TEAM_ROLES = CHAT_TEAM_ROLES;
  seedRoom('pracovni-tym', 'Tým Synthesis', 'pracovni',
    TEAM_ROLES, [], null, "Pracovní");
  seedRoom('pracovni-vedeni', 'Vedení', 'pracovni',
    ["majitel", "hlavni-ai", "zastupkyne-sofie", "druha-kolegyne"],
    [], null, "Pracovní");
  seedRoom('pracovni-tester', 'Tester zařízení', 'pracovni',
    ["majitel", "hlavni-ai", "zastupkyne-sofie", "druha-kolegyne",
     "tester-zarizeni"], [], null, "Pracovní");
  seedRoom('pracovni-nasazeni-qa', 'Nasazení a QA', 'pracovni',
    ["majitel", "hlavni-ai", "zastupkyne-sofie", "druha-kolegyne",
     "clen-provoz", "tester-zarizeni"], [], null, "Pracovní");
  seedRoom('provoz', '#provoz', 'kanal', TEAM_ROLES, [], null, "Pracovní");
  seedRoom('napady', '#nápady', 'kanal', TEAM_ROLES, [], null, "Pracovní");
  // Projektové chaty z registru projektů (products);
  // bez registru záložní seznam hlavních projektů.
  let projects = [];
  try {
    projects = db.prepare(
      "SELECT product_id, name FROM products ORDER BY product_id").all()
      .map((r) => [r.product_id, r.name]);
  } catch {}
  if (!projects.length) projects = CHAT_PROJECT_FALLBACK;
  for (const [productId, name] of projects) {
    const slugId = String(productId).toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    seedRoom("projekt-" + slugId, String(name || productId), 'projekt',
      TEAM_ROLES, [], String(productId), "Projektové");
    // Komunita a podpora pro rodiče a uživatele projektu
    // (Jiří 28. 12. 2026 10:35): dospělí uživatelé a tým
    // jako moderátoři; žádný volný chat dítěte s cizími.
    seedRoom("komunita-" + slugId,
      "Komunita · " + String(name || productId), 'komunita',
      [...TEAM_ROLES, "rodic-uzivatel", "dobrovolnik-cteni",
       "dobrovolnik-podpora"], [], String(productId),
      "Komunita a podpora");
    seedRoom("podpora-" + slugId,
      "Podpora · " + String(name || productId), 'podpora',
      [...TEAM_ROLES, "rodic-uzivatel", "dobrovolnik-podpora"],
      [], String(productId), "Komunita a podpora");
  }
  // Oprava členství ve staré DB (1.22.61): projektové,
  // kanálové, komunitní a podporové místnosti musí
  // vidět celý tým podle role, ne jen spolecne a
  // pracovni-tym. Role se slučují, veřejné role ani
  // výjimky se nemažou; vedení zůstává užší.
  for (const room of db.prepare("SELECT * FROM chat_rooms").all()) {
    if (!["projekt", "kanal", "komunita", "podpora"].includes(room.kind)
        && !["pracovni-tym", "pracovni-tester",
          "pracovni-nasazeni-qa"].includes(room.id)) continue;
    const roles = [...new Set([
      ...parseJsonList(room.access_roles_json), ...CHAT_TEAM_ROLES])];
    db.prepare("UPDATE chat_rooms SET access_roles_json = ? WHERE id = ?")
      .run(JSON.stringify(roles), room.id);
  }
  seedRoom('komunita-obecna', 'Komunita Synthesis', 'komunita',
    [...TEAM_ROLES, "rodic-uzivatel", "dobrovolnik-cteni",
     "dobrovolnik-podpora"], [], null, "Komunita a podpora");
  seedRoom('podpora-obecna', 'Podpora Synthesis', 'podpora',
    [...TEAM_ROLES, "rodic-uzivatel", "dobrovolnik-podpora"],
    [], null, "Komunita a podpora");
  // Fail-closed (Jiří 28. 12. 2026 11:43 „vidím i to,
  // co bych neměl“): místnost bez nastaveného přístupu
  // (starší kanál jako #test) nesmí být pro všechny.
  // Prázdný přístup u týmových druhů se doplní na tým,
  // u komunity/podpory na tým + rodiče/uživatele.
  const emptyAccess = `(access_roles_json IS NULL
      OR access_roles_json = '[]')
    AND (access_people_json IS NULL
      OR access_people_json = '[]')`;
  db.prepare(`UPDATE chat_rooms SET access_roles_json = ?,
      access_people_json = '[]',
      group_label = COALESCE(group_label, 'Pracovní')
    WHERE kind IN ('kanal', 'pracovni', 'projekt')
      AND ${emptyAccess}`).run(JSON.stringify(TEAM_ROLES));
  db.prepare(`UPDATE chat_rooms SET access_roles_json = ?,
      access_people_json = '[]',
      group_label = COALESCE(group_label,
        'Komunita a podpora')
    WHERE kind IN ('komunita', 'podpora')
      AND ${emptyAccess}`).run(JSON.stringify(
    [...TEAM_ROLES, "rodic-uzivatel", "dobrovolnik-cteni",
     "dobrovolnik-podpora"]));
  // Oprava běžného účtu (1.22.188, Jiří 1. 1. 2027):
  // systémové komunita/podpora místnosti založené starší
  // verzí mohly mít v access_roles_json jen týmové role;
  // seed je nikdy nepřepisoval (jen NULL), takže rodič/
  // uživatel viděl prázdné Chaty. Role se proto slučují
  // i pro veřejné role, jen u systémových místností;
  // výslovný zákaz jednotlivce (deny) dál platí.
  for (const room of db.prepare(
      `SELECT * FROM chat_rooms WHERE created_by = 'system'
        AND kind IN ('komunita', 'podpora')`).all()) {
    const want = room.kind === 'komunita'
      ? [...TEAM_ROLES, "rodic-uzivatel", "dobrovolnik-cteni",
         "dobrovolnik-podpora"]
      : [...TEAM_ROLES, "rodic-uzivatel", "dobrovolnik-podpora"];
    const roles = [...new Set([
      ...parseJsonList(room.access_roles_json), ...want])];
    if (roles.length !== parseJsonList(room.access_roles_json).length)
      db.prepare("UPDATE chat_rooms SET access_roles_json = ? WHERE id = ?")
        .run(JSON.stringify(roles), room.id);
  }
  db.prepare(`UPDATE chat_rooms SET archived_at = ?
    WHERE created_by = 'system'
      AND id NOT IN ('spolecne', 'technicke-zalezitosti',
        'komunita-obecna', 'podpora-obecna')
      AND archived_at IS NULL`).run(now);
  // Hlavní komunita a podpora jsou skutečné místnosti
  // běžného účtu, ne archiv: odarchivovat (1.22.188),
  // ať je vidí uživatel i moderující tým v seznamu.
  db.prepare(`UPDATE chat_rooms SET archived_at = NULL
    WHERE id IN ('komunita-obecna', 'podpora-obecna')`).run();
  db.exec(`CREATE TABLE IF NOT EXISTS chat_message_hidden (
    message_id INTEGER NOT NULL, author TEXT NOT NULL,
    hidden_at TEXT NOT NULL,
    PRIMARY KEY (message_id, author));
  CREATE TABLE IF NOT EXISTS chat_room_prefs (
    room_id TEXT NOT NULL, author TEXT NOT NULL,
    favorite INTEGER NOT NULL DEFAULT 0,
    archived INTEGER NOT NULL DEFAULT 0,
    list_name TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    PRIMARY KEY (room_id, author))`);
  db.exec(`CREATE TABLE IF NOT EXISTS chat_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id INTEGER NOT NULL, room_id TEXT NOT NULL,
    reporter TEXT NOT NULL, reason TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT 'nova',
    created_at TEXT NOT NULL, resolved_by TEXT, resolved_at TEXT)`);
  // Moderace AI (1.22.61, Jiří 28. 12. 2026 22:33): AI
  // hlásí nevhodné chování uživatelů Sofii a Jiřímu
  // s důkazem, ne veřejně. Kategorie, závažnost,
  // důkaz, provedená akce a odvolání u hlášení;
  // ztlumení/omezení autora zvlášť.
  const repCols = db.prepare("PRAGMA table_info(chat_reports)")
    .all().map((c) => c.name);
  for (const [name, ddl] of [
    ["category", "TEXT NOT NULL DEFAULT ''"],
    ["severity", "INTEGER NOT NULL DEFAULT 0"],
    ["evidence", "TEXT NOT NULL DEFAULT ''"],
    ["action_taken", "TEXT NOT NULL DEFAULT ''"],
    ["appeal_state", "TEXT NOT NULL DEFAULT ''"],
    ["appeal_reason", "TEXT NOT NULL DEFAULT ''"],
    ["appeal_at", "TEXT"]]) {
    if (!repCols.includes(name)) db.exec(
      `ALTER TABLE chat_reports ADD COLUMN ${name} ${ddl}`);
  }
  db.exec(`CREATE TABLE IF NOT EXISTS
    chat_moderation_restrictions (
    author TEXT PRIMARY KEY, level TEXT NOT NULL,
    reason TEXT NOT NULL DEFAULT '', until TEXT,
    created_by TEXT NOT NULL, created_at TEXT NOT NULL)`);
  ensureChatCache.set(db, Date.now());
}

export const CHAT_PROJECT_FALLBACK = [
  ["TATA_MA_PRAVO", "Táta má právo"],
  ["BEZPECNE_SE_SAMEM", "Bezpečně se Samem"],
  ["SYNTHESIS_CONTROL", "Control"],
  ["SID", "SiD"],
  ["MATEMATIKA_SE_SAMEM", "Matematika se Samem"],
  ["SAMOVY_MINIHY", "Samovy minihry"],
  ["PIKTOS", "Piktos"],
  ["PRVNI_POMOC_SE_SAMEM", "První pomoc"],
  ["CTENI_SE_SAMEM", "Čtení se Samem"],
  ["RODINNY_KALENDAR", "Kalendář"],
];
// Výchozí role osoby, když chat_access záznam chybí.
export const CHAT_PERSON_ROLES = {
  "Jiří": "majitel", "Sofie": "hlavni-ai",
  "Klára": "zastupkyne-sofie", "Tomáš": "tester-zarizeni",
  "Nela": "clen-provoz", "Lenka": "clen-provoz", "Pavel": "clen-provoz",
  "Gemini": "gemini-tata",
};
// AI a lidé zvlášť, u AI i role (Jiří 28. 12. 2026
// 12:42). Gemini odpovídá jen v chatu Táta má právo
// (12:43–12:44), pravdivě označená jako AI.
export const CHAT_AI_LABELS = {
  "Sofie": "hlavní AI a ředitelka provozu",
  "Klára": "zástupkyně Sofie, obsah a podpora",
  "Tomáš": "tester zařízení",
  "Nela": "nasazení a QA",
  "Lenka": "hlavní programátorka",
  "Pavel": "druhý programátor",
  "Gemini": "asistentka webu Táta má právo",
};
export const CHAT_ROLE_LABELS = {
  "majitel": "majitel", "hlavni-ai": CHAT_AI_LABELS["Sofie"],
  "zastupkyne-sofie": CHAT_AI_LABELS["Klára"],
  "druha-kolegyne": "druhá kolegyně",
  "tester-zarizeni": CHAT_AI_LABELS["Tomáš"],
  "clen-provoz": CHAT_AI_LABELS["Nela"],
  "gemini-tata": CHAT_AI_LABELS["Gemini"],
  "rodic-uzivatel": "rodič/uživatel",
  "dobrovolnik-cteni": "dobrovolník",
  "dobrovolnik-podpora": "dobrovolník podpory",
};
export function chatPersonView(db, name, kindHint = null) {
  const role = db ? chatRoleFor(db, name) : CHAT_PERSON_ROLES[name];
  const isAi = kindHint === "ai" || name in CHAT_AI_LABELS;
  const roleLabel = CHAT_AI_LABELS[name] ?? CHAT_ROLE_LABELS[role] ?? null;
  return { name, kind: isAi ? "ai" : "clovek", role: role ?? null,
    roleLabel,
    label: isAi ? `${name} · AI${roleLabel ? " · " + roleLabel : ""}`
      : name };
}
export function isTataChatRoom(room) {
  return Boolean(room) && ["komunita", "podpora"].includes(room.kind)
    && (room.project_id === "TATA_MA_PRAVO"
      || room.id === "komunita-tata-ma-pravo"
      || room.id === "podpora-tata-ma-pravo");
}
export function chatRoleFor(db, author, roleHint = null) {
  if (roleHint) return roleHint;
  try {
    const row = db.prepare(
      `SELECT role FROM chat_access WHERE person_name = ?
        AND revoked_at IS NULL AND can_read = 1
        ORDER BY CASE role WHEN 'majitel' THEN 0
          WHEN 'hlavni-ai' THEN 1 ELSE 2 END LIMIT 1`).get(author);
    if (row?.role) return row.role;
  } catch {}
  return CHAT_PERSON_ROLES[author] ?? null;
}
const parseJsonList = (v) => {
  try { const x = JSON.parse(v || "[]");
    return Array.isArray(x) ? x : []; } catch { return []; }
};

// Tvary oslovení (1.22.26, Jiří 27. 12. 2026 21:36):
// @jméno i **jméno** (tučné oslovení, jak si tým píše)
// a vokativ (Nelo, Kláro, Tomáši, Karle, Báro), s diakritikou
// i bez ní. @zmínka navíc zakládá úkol, **jméno** jen
// upozorní — běžná řeč nemá plnit registr úkolů.
export const CHAT_MENTION_FORMS = {
  "Jiří": ["Jiří", "Jiri"],
  "Sofie": ["Sofie"],
  "Klára": ["Klára", "Kláro", "Klara", "Klaro"],
  "Tomáš": ["Tomáš", "Tomáši", "Tomas", "Tomasi"],
  "Nela": ["Nela", "Nelo"],
  "Lenka": ["Lenka", "Lenko"],
  "Pavel": ["Pavel", "Pavle"],
  "Karel": ["Karel", "Karle"],
  "Bára": ["Bára", "Báro", "Bara", "Baro"],
};
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function mentionHit(body, name, explicitOnly) {
  const forms = CHAT_MENTION_FORMS[name] || [name];
  const alt = forms.map(escRe).join("|");
  // Hranice slova ručně: JS \\b nefunguje za českými
  // písmeny (í, š), proto lookahead na písmeno/číslici.
  const tail = "(?![\\p{L}\\p{N}_])";
  if (new RegExp("(?<![\\p{L}\\p{N}._%+-])@(?:" + alt + ")"
      + tail, "iu").test(body))
    return true;
  if (explicitOnly) return false;
  return new RegExp("\\*\\*(?:" + alt + ")\\*\\*", "iu")
    .test(body);
}
export function parseMentions(body, { explicitOnly = false } = {}) {
  const text = String(body ?? "");
  return [...CHAT_TEAM, ...CHAT_VERDICT]
    .filter((name) => mentionHit(text, name, explicitOnly));
}
export function parseExplicitMentions(body) {
  return parseMentions(body, { explicitOnly: true });
}
// Náhled bez markdown značek (seznam konverzací, citace).
export function chatPreviewText(body, max = 160) {
  return String(body ?? "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .slice(0, max);
}


// Strukturovaný kód v chatu (agentní parita 1.22.141):
// agent posílá {code:{language,filename,code}} místo
// holého textu; server uloží metadata do code_json,
// tělo jako ohraničený blok pro kartu v UI (kopírovat/
// stáhnout/otestovat) a kód navíc jako přílohu soubor.
export const CHAT_CODE_MAX = 100_000;
export function normalizeChatCode(input) {
  if (!input || typeof input !== "object") return null;
  const code = typeof input.code === "string" ? input.code : "";
  if (!code.trim()) return { error: "chat_code_empty" };
  if (code.length > CHAT_CODE_MAX)
    return { error: "chat_code_too_large", max: CHAT_CODE_MAX };
  const language = String(input.language ?? "text").trim()
    .toLowerCase().replace(/[^a-z0-9+#-]/g, "").slice(0, 30)
    || "text";
  const filename = safeChatFilename(
    input.filename || `kod.${language === "javascript" ? "js"
      : language === "python" ? "py" : "txt"}`);
  return { language, filename, code,
    lines: code.split("\n").length,
    sha256: createHash("sha256").update(code).digest("hex") };
}
export function chatCodeBlocks(body) {
  const out = [];
  const re = /```([a-z0-9+#-]*)(?::([^\n`]+))?\n([\s\S]*?)```/gi;
  let m;
  while ((m = re.exec(String(body ?? ""))) && out.length < 10) {
    const code = m[3].replace(/\n$/, "");
    out.push({ language: (m[1] || "text").toLowerCase(),
      filename: m[2] ? safeChatFilename(m[2].trim()) : null,
      code, lines: code.split("\n").length,
      sha256: createHash("sha256").update(code).digest("hex") });
  }
  return out;
}

// Přílohy pro AI kolegy (1.22.188, Jiří 1. 1. 2027
// screenshoty „AI nevidí fotku, odpovídají pošli“):
// zpráva jen s obrázkem měla prázdný text a notifikace
// ani náhled přílohu nezmiňovaly, takže AI netušila,
// že má co stahovat. Každá příloha teď nese isImage,
// url/downloadUrl a přesný příkaz helperu ke stažení;
// notifikace, náhled místnosti i Muse ping přílohy
// nesou taky. Stažení dál hlídá RBAC místnosti
// (GET /v1/chat/files/:id, agentní token kolegy).
export function chatFilesView(db, messageId) {
  try {
    return db.prepare(
      `SELECT id, filename, content_type, size_bytes, sha256
         FROM chat_files WHERE message_id = ? ORDER BY id`)
      .all(messageId)
      .map((f) => {
        const contentType = chatFileContentType(
          f.filename, f.content_type);
        return { id: f.id, filename: f.filename,
          contentType, sizeBytes: f.size_bytes,
          sha256: f.sha256,
          isImage: contentType.startsWith("image/"),
          url: `/v1/chat/files/${f.id}`,
          downloadUrl: `/v1/chat/files/${f.id}`,
          helperCommand: "chat-file-download --attachment " +
            `${f.id} --out ${safeChatFilename(f.filename)}` };
      });
  } catch { return []; }
}
export function chatAttachmentHint(files) {
  if (!files?.length) return "";
  const parts = files.map((f) =>
    `${f.isImage ? "obrázek" : "soubor"} ${f.filename} ` +
    `(${f.downloadUrl}; stáhni a prohlédni: ` +
    `${f.helperCommand})`);
  return "Příloha: " + parts.join(", ") +
    ". Neodpovídej, že přílohu nevidíš nebo ať ji " +
    "pošle znovu — stáhni si ji tím příkazem.";
}
export function chatMessageView(db, row) {
  const reactions = db.prepare(
    `SELECT emoji, author FROM chat_reactions
      WHERE message_id = ? ORDER BY created_at`).all(row.id);
  const files = chatFilesView(db, row.id);
  let task = null;
  if (row.task_id) {
    try {
      task = db.prepare(
        `SELECT id, title, state, assignee, evidence
           FROM unified_tasks WHERE id = ?`).get(row.task_id) || null;
    } catch { task = null; }
  }
  let readBy = [], threadReplies = 0;
  try {
    readBy = db.prepare(
      `SELECT author FROM chat_reads WHERE room_id = ?
        AND last_message_id >= ? AND author <> ?
        ORDER BY author`).all(row.room_id, row.id, row.author)
      .map((r) => r.author);
    threadReplies = db.prepare(
      `SELECT COUNT(*) n FROM chat_messages
        WHERE thread_of = ? AND delivered_at IS NOT NULL`)
      .get(row.id).n;
  } catch {}
  let replyTo = null;
  if (row.reply_to) {
    try {
      const parent = db.prepare(
        `SELECT id, author, body, deleted_at FROM chat_messages
          WHERE id = ?`).get(row.reply_to);
      if (parent) replyTo = { id: parent.id,
        author: parent.author,
        authorLabel: chatPersonView(db, parent.author).label,
        body: parent.deleted_at ? ""
          : chatPreviewText(parent.body, 140),
        deleted: Boolean(parent.deleted_at) };
    } catch {}
  }
  const deleted = Boolean(row.deleted_at);
  const authorView = chatPersonView(db, row.author,
    row.author_kind);
  return { id: row.id, roomId: row.room_id,
    author: row.author, authorKind: authorView.kind,
    authorRole: authorView.role,
    authorRoleLabel: authorView.roleLabel,
    authorLabel: authorView.label,
    body: deleted ? "" : row.body, threadOf: row.thread_of,
    replyTo, editedAt: row.edited_at ?? null, deleted,
    forwardedFrom: row.forwarded_from_id ? {
      id: row.forwarded_from_id,
      author: row.forwarded_from_author,
      roomId: row.forwarded_from_room } : null,
    code: deleted ? null : (() => {
      try { return row.code_json
        ? JSON.parse(row.code_json) : null; } catch { return null; }
    })(),
    codeBlocks: deleted ? [] : chatCodeBlocks(row.body),
    mentions: JSON.parse(row.mentions_json || "[]"),
    reactions, files: deleted ? [] : files, task, readBy,
    threadReplies,
    pinned: Boolean(row.pinned_at), pinnedBy: row.pinned_by ?? null,
    pinnedAt: row.pinned_at ?? null,
    scheduledFor: row.scheduled_for ?? null,
    deliveredAt: row.delivered_at ?? null,
    createdAt: row.created_at };
}


// Tabulka pingů i mimo ensureChatTables (cache 60 s):
// endpoint i doručení ji smí založit samy, idempotentně.
export function ensureChatMusePingsTable(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS chat_muse_pings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipient TEXT NOT NULL, room_id TEXT NOT NULL,
      first_message_id INTEGER NOT NULL,
      last_message_id INTEGER NOT NULL,
      count INTEGER NOT NULL DEFAULT 1,
      state TEXT NOT NULL DEFAULT 'pending'
        CHECK (state IN ('pending', 'sent')),
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      sent_at TEXT);
    CREATE INDEX IF NOT EXISTS idx_chat_muse_pings_recipient
      ON chat_muse_pings(recipient, state, id);
    CREATE INDEX IF NOT EXISTS idx_chat_muse_pings_room
      ON chat_muse_pings(room_id, state, id)`);
}
export function chatMusePingView(db, row) {
  if (!row) return null;
  const attachments = db
    ? chatFilesView(db, Number(row.last_message_id)) : [];
  return { id: Number(row.id), recipient: row.recipient,
    roomId: row.room_id,
    firstMessageId: Number(row.first_message_id),
    lastMessageId: Number(row.last_message_id),
    count: Number(row.count), state: row.state,
    attachments,
    attachmentHint: chatAttachmentHint(attachments),
    createdAt: row.created_at, updatedAt: row.updated_at,
    sentAt: row.sent_at ?? null };
}
// Zařadit pingy za Jiřího zprávu (1.22.145): jen autor
// Jiří, jen spolecne/technicke-zalezitosti, příjemci
// Klára/Tomáš/Nela jen s přístupem do místnosti podle
// canAccessChatRoom (RBAC). Pending ping téhož příjemce
// a místnosti aktualizovaný do 120 s se jen přičte
// (count/last_message_id/updated_at), nový řádek ani
// nové oznámení nevzniká; oznámení kind='muse-ping'
// vzniká jen při novém ping řádku.
export function queueChatMusePings(db, row, now, notify) {
  if (!row || row.author !== "Jiří" ||
      !CHAT_MUSE_PING_ROOMS.includes(row.room_id))
    return [];
  const roomRow = db.prepare(
    "SELECT * FROM chat_rooms WHERE id = ?").get(row.room_id);
  if (!roomRow) return [];
  ensureChatMusePingsTable(db);
  const nowMs = Date.parse(now) || Date.now();
  const out = [];
  for (const recipient of CHAT_MUSE_PING_RECIPIENTS) {
    if (!canAccessChatRoom(db, roomRow, recipient)) continue;
    const pending = db.prepare(
      `SELECT * FROM chat_muse_pings
        WHERE recipient = ? AND room_id = ?
          AND state = 'pending'
        ORDER BY id DESC LIMIT 1`).get(recipient, row.room_id);
    const pendingMs = pending
      ? Date.parse(pending.updated_at) : NaN;
    if (pending && Number.isFinite(pendingMs) &&
        nowMs - pendingMs <= CHAT_MUSE_PING_WINDOW_MS &&
        pendingMs <= nowMs) {
      db.prepare(`UPDATE chat_muse_pings
        SET count = count + 1, last_message_id = ?,
          updated_at = ? WHERE id = ?`)
        .run(row.id, now, pending.id);
      out.push({ ...chatMusePingView(db, db.prepare(
        "SELECT * FROM chat_muse_pings WHERE id = ?")
        .get(pending.id)), coalesced: true });
      continue;
    }
    const info = db.prepare(`INSERT INTO chat_muse_pings
      (recipient, room_id, first_message_id,
       last_message_id, count, state, created_at, updated_at)
      VALUES (?, ?, ?, ?, 1, 'pending', ?, ?)`)
      .run(recipient, row.room_id, row.id, row.id, now, now);
    if (notify) notify.run(recipient, row.id, row.room_id,
      "muse-ping", now);
    out.push({ ...chatMusePingView(db, db.prepare(
      "SELECT * FROM chat_muse_pings WHERE id = ?")
      .get(Number(info.lastInsertRowid))), coalesced: false });
  }
  return out;
}
export function listChatMusePings(db, { recipient = null,
    state = "pending", limit = 200 } = {}) {
  ensureChatMusePingsTable(db);
  const where = [], args = [];
  if (recipient) { where.push("recipient = ?");
    args.push(recipient); }
  if (state && state !== "all") { where.push("state = ?");
    args.push(state); }
  const lim = Math.min(Math.max(Number(limit) || 200, 1), 500);
  return db.prepare(`SELECT * FROM chat_muse_pings
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY id ASC LIMIT ?`).all(...args, lim)
    .map((r) => chatMusePingView(db, r));
}
export function getChatMusePing(db, id) {
  ensureChatMusePingsTable(db);
  return chatMusePingView(db, db.prepare(
    "SELECT * FROM chat_muse_pings WHERE id = ?")
    .get(Number(id) || 0));
}
// Přechod pending -> sent; opakované volání je
// idempotentní a původní sent_at nemění (bez spamu
// při retry po síti Muse).
export function markChatMusePingSent(db, id, now) {
  ensureChatMusePingsTable(db);
  const before = getChatMusePing(db, id);
  if (!before) return null;
  if (before.state === "sent")
    return { ping: before, alreadySent: true };
  db.prepare(`UPDATE chat_muse_pings
    SET state = 'sent', sent_at = ?, updated_at = ?
    WHERE id = ? AND state = 'pending'`)
    .run(now, now, before.id);
  return { ping: getChatMusePing(db, id),
    alreadySent: false };
}

// Doručení zprávy: upozornění na zmínky / soukromou zprávu
// a právě jeden úkol z @zmínky. Naplánovaná zpráva se
// doručí až v čase scheduled_for, do té doby je vidět
// jen autorovi v seznamu naplánovaných.
export function deliverChatMessage(db, row, now) {
  if (row.delivered_at) return row;
  db.prepare("UPDATE chat_messages SET delivered_at = ? WHERE id = ?")
    .run(now, row.id);
  // AI moderace (1.22.61): nevhodné chování uživatele
  // se hlásí Sofii a Jiřímu s důkazem; závažné se hned
  // skryje a do místnosti se dál nešíří ani neoznamuje.
  try {
    const mod = autoModerateChatMessage(db,
      { ...row, delivered_at: now }, now);
    if (mod && mod.severity >= 3)
      return db.prepare(
        "SELECT * FROM chat_messages WHERE id = ?").get(row.id);
  } catch {}
  const mentions = JSON.parse(row.mentions_json || "[]");
  const room = db.prepare("SELECT * FROM chat_rooms WHERE id = ?")
    .get(row.room_id);
  const notify = db.prepare(`INSERT OR IGNORE INTO chat_notifications
    (recipient, message_id, room_id, kind, created_at)
    VALUES (?, ?, ?, ?, ?)`);
  const roomRow = db.prepare(
    "SELECT * FROM chat_rooms WHERE id = ?").get(row.room_id);
  for (const name of mentions) {
    if (name !== row.author &&
        canAccessChatRoom(db, roomRow, name))
      notify.run(name, row.id, row.room_id,
      "zminka", now);
  }
  // Nová zpráva upozorní všechny členy povolené
  // místnosti (1.22.61), ne jen zmíněné: kolegové
  // hlídají chat a reagují podle RBAC (Jiří 30. 12.
  // 2026 18:03/18:07: Technické záležitosti každých
  // 5 minut, společný chat každou 1–2 minuty) a
  // @označení odpoví hned v téže místnosti.
  for (const name of chatRoomMembers(db, roomRow)) {
    if (name !== row.author && !mentions.includes(name) &&
        canAccessChatRoom(db, roomRow, name))
      notify.run(name, row.id, row.room_id, "zprava", now);
  }
  // Ping přes síť Muse (1.22.145): Jiřího zpráva do
  // spolecne/technicke-zalezitosti založí/aktualizuje
  // pending ping Kláře, Tomášovi a Nele podle RBAC,
  // coalesce 120 s bez spamu (viz queueChatMusePings).
  queueChatMusePings(db, row, now, notify);
  // Send now (1.22.154): @zmínka kolegy a Jiřího zpráva
  // do spolecne/technicke probudí příjemce okamžitě
  // long-poll cestou, bez dalšího modelu.
  try {
    const sn = new Set(mentions.filter((n) =>
      n !== row.author && CHAT_TEAM.includes(n)));
    if (row.author === "Jiří" &&
        CHAT_MUSE_PING_ROOMS.includes(row.room_id))
      for (const n of CHAT_MUSE_PING_RECIPIENTS) sn.add(n);
    for (const recipient of sn)
      if (canAccessChatRoom(db, roomRow, recipient))
        createSendNowPing(db, { recipient,
          sender: row.author, source: "chat",
          roomId: row.room_id, chatMessageId: row.id,
          body: row.body, now,
          idempotencyKey: `chat:${row.id}:${recipient}` });
  } catch {}
  if (room?.kind === "soukroma") {
    for (const m of db.prepare(
      "SELECT author FROM chat_room_members WHERE room_id = ?")
      .all(row.room_id)) {
      if (m.author !== row.author) notify.run(m.author, row.id,
        row.room_id, "soukroma", now);
    }
  }
  // Citace (odpověď na zprávu) upozorní jejího autora.
  if (row.reply_to) {
    const parent = db.prepare(
      "SELECT author FROM chat_messages WHERE id = ?")
      .get(row.reply_to);
    if (parent && parent.author !== row.author)
      notify.run(parent.author, row.id, row.room_id,
        "odpoved", now);
  }
  // AI reagují i na sebe: odpověď ve vlákně upozorní autora
  // původní zprávy, i bez @zmínky.
  if (row.thread_of) {
    const parent = db.prepare(
      "SELECT author FROM chat_messages WHERE id = ?")
      .get(row.thread_of);
    if (parent && parent.author !== row.author)
      notify.run(parent.author, row.id, row.room_id,
        "odpoved", now);
  }
  // Úkol zakládá jen výslovná @zmínka, ne tučné oslovení.
  const assignee = parseExplicitMentions(row.body)
    .find((m) => m !== row.author && CHAT_TEAM.includes(m));
  if (assignee && !row.task_id) {
    const taskId = `chat:${row.id}`;
    const gate = GATE_RE.test(row.body);
    try {
      db.prepare(`INSERT OR IGNORE INTO unified_tasks
        (id, title, title_norm, project, state, assignee,
         evidence, root_message_id, checklist_id,
         duplicate_of, source, created_at, updated_at)
        VALUES (?, ?, ?, '', ?, ?, '', NULL, NULL, NULL,
         'chat', ?, ?)`).run(taskId,
        row.body.replace(/@\S+\s*/, "").slice(0, 300),
        norm(row.body).slice(0, 300),
        gate ? "CEKA_BRANA" : "NOVY",
        gate ? "Sofie" : assignee, now, now);
      db.prepare("UPDATE chat_messages SET task_id = ? WHERE id = ?")
        .run(taskId, row.id);
    } catch {}
  }
  return db.prepare("SELECT * FROM chat_messages WHERE id = ?")
    .get(row.id);
}

export function deliverDueChatMessages(db, now) {
  ensureChatTables(db);
  const due = db.prepare(
    `SELECT * FROM chat_messages WHERE delivered_at IS NULL
      AND cancelled_at IS NULL AND scheduled_for IS NOT NULL
      AND scheduled_for <= ? ORDER BY scheduled_for, id LIMIT 100`).all(now);
  for (const row of due) deliverChatMessage(db, row, now);
  return due.length;
}

export function postChatMessage(db, { roomId, author,
  authorKind, body, threadOf, replyTo, file, files, code,
  scheduledFor, idempotencyKey, now }) {
  ensureChatTables(db);
  // Ztlumení/omezení z moderace (1.22.61): běžný
  // uživatel po závažném porušení dočasně nepíše,
  // tým nikdy. Odvolání řeší Sofie/Jiří.
  if (!CHAT_TEAM.includes(author) && author !== "Gemini") {
    const restriction = chatModerationRestriction(db, author, now);
    if (restriction) return { error: "moderation_restricted",
      restriction, message: null, duplicate: false };
  }
  if (idempotencyKey) {
    const old = db.prepare(
      "SELECT * FROM chat_messages WHERE idempotency_key = ?")
      .get(idempotencyKey);
    if (old) return { message: chatMessageView(db, old),
      duplicate: true };
  }
  const nowMs = Date.parse(now) || Date.now();
  const since = new Date(nowMs - CHAT_DUP_WINDOW_MS).toISOString();
  const cleanBody = String(body ?? "");
  if (cleanBody.trim()) {
    const dup = db.prepare(
      `SELECT * FROM chat_messages WHERE room_id = ?
        AND author = ? AND body = ?
        AND IFNULL(thread_of,0) = IFNULL(?,0)
        AND cancelled_at IS NULL AND created_at >= ?
        ORDER BY id DESC LIMIT 1`)
      .get(roomId, author, cleanBody, threadOf ?? null, since);
    if (dup) return { message: chatMessageView(db, dup),
      duplicate: true, loopProtected: true };
    const same = db.prepare(
      `SELECT COUNT(*) n, MAX(id) lastId FROM chat_messages
        WHERE room_id = ? AND body = ? AND cancelled_at IS NULL
        AND created_at >= ?`).get(roomId, cleanBody, since);
    if (same.n >= CHAT_PINGPONG_PER_MINUTE && same.lastId) {
      const last = db.prepare(
        "SELECT * FROM chat_messages WHERE id = ?").get(same.lastId);
      return { message: chatMessageView(db, last),
        duplicate: true, loopProtected: true };
    }
  }
  const burst = db.prepare(
    `SELECT COUNT(*) n, MAX(id) lastId FROM chat_messages
      WHERE room_id = ? AND author = ? AND created_at >= ?`)
    .get(roomId, author, since);
  if (burst.n >= CHAT_BURST_PER_MINUTE && burst.lastId) {
    const last = db.prepare(
      "SELECT * FROM chat_messages WHERE id = ?").get(burst.lastId);
    return { message: chatMessageView(db, last),
      duplicate: true, loopProtected: true };
  }
  const codeMeta = code ? normalizeChatCode(code) : null;
  if (codeMeta?.error) return { error: codeMeta.error,
    max: codeMeta.max ?? null, message: null, duplicate: false };
  const mentions = parseMentions(body);
  const scheduled = scheduledFor &&
    Date.parse(scheduledFor) > Date.parse(now)
    ? new Date(scheduledFor).toISOString() : null;
  // Citace musí mířit na zprávu téže místnosti.
  let replyId = null;
  if (replyTo) {
    const parent = db.prepare(
      `SELECT id FROM chat_messages
        WHERE id = ? AND room_id = ?`).get(
      Number(replyTo), roomId);
    if (parent) replyId = parent.id;
    else return { error: "reply_to_not_found",
      message: null, duplicate: false };
  }
  const fence = codeMeta
    ? "```" + codeMeta.language + ":" + codeMeta.filename +
      "\n" + codeMeta.code.replace(/```/g, "` ` `") + "\n```"
    : "";
  const fullBody = codeMeta
    ? [String(body ?? "").trim(), fence].filter(Boolean).join("\n\n")
    : body;
  const info = db.prepare(
    `INSERT INTO chat_messages
     (room_id, author, author_kind, body, thread_of, reply_to,
      mentions_json, idempotency_key, scheduled_for, created_at,
      code_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    roomId, author, authorKind, fullBody, threadOf ?? null, replyId,
    JSON.stringify(mentions), idempotencyKey ?? null,
    scheduled, now,
    codeMeta ? JSON.stringify(codeMeta) : null);
  const id = Number(info.lastInsertRowid);
  const allFiles = [...(file ? [file] : []),
    ...(Array.isArray(files) ? files : []),
    ...(codeMeta ? [{ filename: codeMeta.filename,
      contentType: "text/plain",
      dataBase64: Buffer.from(codeMeta.code, "utf8")
        .toString("base64") }] : [])];
  for (const f of allFiles) {
    if (!f?.dataBase64) continue;
    const buf = Buffer.from(f.dataBase64, "base64");
    db.prepare(`INSERT INTO chat_files
      (message_id, filename, content_type, size_bytes,
       sha256, data_base64, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).run(id,
      safeChatFilename(f.filename),
      chatFileContentType(f.filename, f.contentType),
      buf.length,
      createHash("sha256").update(buf).digest("hex"),
      f.dataBase64, now);
  }
  let row = db.prepare("SELECT * FROM chat_messages WHERE id = ?").get(id);
  if (!scheduled) row = deliverChatMessage(db, row, now);
  return { message: chatMessageView(db, row), duplicate: false,
    scheduled: Boolean(scheduled) };
}

// Editace a mazání vlastní zprávy (1.22.26): jen autor,
// smazaná zpráva zůstává jako náhrobek bez těla a souborů
// (historie a citace se nerozbijí, obsah se nevrací).
export function editChatMessage(db, { id, author, body, now }) {
  ensureChatTables(db);
  const row = db.prepare(
    "SELECT * FROM chat_messages WHERE id = ?").get(Number(id));
  if (!row || row.deleted_at) return { error: "not_found" };
  if (row.author !== author) return { error: "forbidden" };
  const text = String(body ?? "");
  if (!text.trim()) return { error: "empty" };
  const before = new Set(JSON.parse(row.mentions_json || "[]"));
  const mentions = parseMentions(text);
  db.prepare(
    `UPDATE chat_messages SET body = ?, edited_at = ?,
      mentions_json = ? WHERE id = ?`).run(
    text, now, JSON.stringify(mentions), row.id);
  const notify = db.prepare(`INSERT OR IGNORE INTO
    chat_notifications
    (recipient, message_id, room_id, kind, created_at)
    VALUES (?, ?, ?, 'zminka', ?)`);
  const roomRow = db.prepare(
    "SELECT * FROM chat_rooms WHERE id = ?").get(row.room_id);
  for (const name of mentions) {
    if (name !== author && !before.has(name) && row.delivered_at &&
        canAccessChatRoom(db, roomRow, name))
      notify.run(name, row.id, row.room_id, now);
  }
  const fresh = db.prepare(
    "SELECT * FROM chat_messages WHERE id = ?").get(row.id);
  return { message: chatMessageView(db, fresh) };
}
export function deleteChatMessage(db, { id, author, now }) {
  ensureChatTables(db);
  const row = db.prepare(
    "SELECT * FROM chat_messages WHERE id = ?").get(Number(id));
  if (!row || row.deleted_at) return { error: "not_found" };
  if (row.author !== author) return { error: "forbidden" };
  db.prepare(
    `UPDATE chat_messages SET deleted_at = ?, body = '',
      pinned_at = NULL, pinned_by = NULL WHERE id = ?`)
    .run(now, row.id);
  db.prepare("DELETE FROM chat_files WHERE message_id = ?")
    .run(row.id);
  const fresh = db.prepare(
    "SELECT * FROM chat_messages WHERE id = ?").get(row.id);
  return { message: chatMessageView(db, fresh) };
}

// Vlna A1 (16743): přeposlání s původem, smazání pro
// sebe, oblíbené/archiv/vlastní seznam, nepřečtené.
// RBAC se ověřuje na zdrojové i cílové místnosti.
export function forwardChatMessage(db, { id, author,
  authorKind = "ai", toRoomId, roleHint = null,
  idempotencyKey = null, now }) {
  ensureChatTables(db);
  const src = db.prepare(
    "SELECT * FROM chat_messages WHERE id = ?").get(Number(id));
  if (!src || src.deleted_at || !src.delivered_at)
    return { error: "not_found" };
  const fromRoom = db.prepare(
    "SELECT * FROM chat_rooms WHERE id = ?").get(src.room_id);
  const toRoom = db.prepare(
    "SELECT * FROM chat_rooms WHERE id = ?").get(String(toRoomId));
  if (!toRoom) return { error: "room_not_found" };
  if (!canAccessChatRoom(db, fromRoom, author, roleHint) ||
      !canAccessChatRoom(db, toRoom, author, roleHint))
    return { error: "forbidden" };
  // Z technických záležitostí se nepřeposílá ven:
  // neomezené přílohy a kód zůstávají jen mezi pěti.
  if (src.room_id === CHAT_TECH_ROOM &&
      toRoom.id !== CHAT_TECH_ROOM)
    return { error: "forbidden" };
  if (idempotencyKey) {
    const old = db.prepare(
      "SELECT * FROM chat_messages WHERE idempotency_key = ?")
      .get(idempotencyKey);
    if (old) return { message: chatMessageView(db, old),
      duplicate: true };
  }
  const originAuthor = src.forwarded_from_author || src.author;
  const originId = src.forwarded_from_id || src.id;
  const originRoom = src.forwarded_from_room || src.room_id;
  const info = db.prepare(`INSERT INTO chat_messages
    (room_id, author, author_kind, body, mentions_json,
     idempotency_key, forwarded_from_id,
     forwarded_from_author, forwarded_from_room, created_at)
    VALUES (?, ?, ?, ?, '[]', ?, ?, ?, ?, ?)`).run(
    toRoom.id, author, authorKind, src.body,
    idempotencyKey ?? null, originId, originAuthor,
    originRoom, now);
  const newId = Number(info.lastInsertRowid);
  for (const f of db.prepare(
    "SELECT * FROM chat_files WHERE message_id = ? ORDER BY id")
    .all(src.id)) {
    db.prepare(`INSERT INTO chat_files
      (message_id, filename, content_type, size_bytes,
       sha256, data_base64, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).run(newId, f.filename,
      chatFileContentType(f.filename, f.content_type), f.size_bytes, f.sha256,
      f.data_base64, now);
  }
  let row = db.prepare(
    "SELECT * FROM chat_messages WHERE id = ?").get(newId);
  row = deliverChatMessage(db, row, now);
  return { message: chatMessageView(db, row),
    duplicate: false };
}
export function hideChatMessageForSelf(db,
    { id, author, roleHint = null, now }) {
  ensureChatTables(db);
  const row = db.prepare(
    "SELECT * FROM chat_messages WHERE id = ?").get(Number(id));
  if (!row) return { error: "not_found" };
  const room = db.prepare(
    "SELECT * FROM chat_rooms WHERE id = ?").get(row.room_id);
  if (!canAccessChatRoom(db, room, author, roleHint))
    return { error: "forbidden" };
  db.prepare(`INSERT OR IGNORE INTO chat_message_hidden
    (message_id, author, hidden_at) VALUES (?, ?, ?)`)
    .run(row.id, author, now);
  return { hidden: true, messageId: row.id };
}
export function isChatMessageHiddenFor(db, id, author) {
  ensureChatTables(db);
  return Boolean(db.prepare(`SELECT 1 FROM
    chat_message_hidden WHERE message_id = ? AND author = ?`)
    .get(Number(id), author));
}
export function setChatRoomPref(db, { roomId, author,
  favorite, archived, listName, roleHint = null, now }) {
  ensureChatTables(db);
  const room = db.prepare(
    "SELECT * FROM chat_rooms WHERE id = ?").get(String(roomId));
  if (!room) return { error: "room_not_found" };
  if (!canAccessChatRoom(db, room, author, roleHint))
    return { error: "forbidden" };
  const old = db.prepare(`SELECT * FROM chat_room_prefs
    WHERE room_id = ? AND author = ?`).get(room.id, author);
  const fav = favorite === undefined
    ? (old?.favorite ?? 0) : (favorite ? 1 : 0);
  const arch = archived === undefined
    ? (old?.archived ?? 0) : (archived ? 1 : 0);
  const list = listName === undefined
    ? (old?.list_name ?? "")
    : String(listName).slice(0, 60);
  db.prepare(`INSERT INTO chat_room_prefs
    (room_id, author, favorite, archived, list_name,
     updated_at) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(room_id, author) DO UPDATE SET
      favorite = excluded.favorite,
      archived = excluded.archived,
      list_name = excluded.list_name,
      updated_at = excluded.updated_at`)
    .run(room.id, author, fav, arch, list, now);
  return { roomId: room.id, favorite: Boolean(fav),
    archived: Boolean(arch), listName: list };
}
export function chatRoomPrefs(db, author) {
  ensureChatTables(db);
  return db.prepare(`SELECT room_id, favorite, archived,
    list_name FROM chat_room_prefs WHERE author = ?
    ORDER BY room_id`).all(author).map((r) => ({
    roomId: r.room_id, favorite: Boolean(r.favorite),
    archived: Boolean(r.archived), listName: r.list_name }));
}
export function markChatRoomUnread(db, { roomId, author,
  fromMessageId = null, roleHint = null, now }) {
  ensureChatTables(db);
  const room = db.prepare(
    "SELECT * FROM chat_rooms WHERE id = ?").get(String(roomId));
  if (!room) return { error: "room_not_found" };
  if (!canAccessChatRoom(db, room, author, roleHint))
    return { error: "forbidden" };
  let last = 0;
  if (fromMessageId) {
    const m = db.prepare(`SELECT id FROM chat_messages
      WHERE id = ? AND room_id = ?`)
      .get(Number(fromMessageId), room.id);
    if (!m) return { error: "not_found" };
    last = m.id - 1;
  } else {
    const m = db.prepare(`SELECT MAX(id) id FROM
      chat_messages WHERE room_id = ?
      AND delivered_at IS NOT NULL`).get(room.id);
    last = Math.max(0, (m?.id ?? 1) - 1);
  }
  db.prepare(`INSERT INTO chat_reads
    (room_id, author, last_message_id, read_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(room_id, author) DO UPDATE SET
      last_message_id = excluded.last_message_id,
      read_at = excluded.read_at`)
    .run(room.id, author, last, now);
  return { roomId: room.id, lastMessageId: last };
}

// RBAC přístup k místnosti (1.22.29, Jiří 28. 12. 2026
// 10:34): společný chat jen Jiří+Sofie, pracovní chaty
// podle role, projektové podle role a projektu. Výjimka
// na jednotlivce (allow/deny, deny vítězí) editují jen
// Jiří a Sofie přes API; nepovolaná role místnost
// nevidí v seznamu, hledání, digestu ani ji neotevře.
export const CHAT_TEAM_AI = ["Sofie", "Klára", "Tomáš", "Nela", "Lenka", "Pavel"];
// Archivovane defaultni mistnosti se skryvaji tymu
// (Jiri + AI vidi jen spolecne a technicke-zalezitosti);
// rodic/uzivatel dal vidi komunitu a podporu, jinak by
// mu chat prestal fungovat.
export function chatTeamViewer(author, roleHint = null) {
  return CHAT_TEAM.includes(author) ||
    CHAT_TEAM_ROLES.includes(roleHint);
}
export function canAccessChatRoom(db, room, author, roleHint = null) {
  if (!room || !author) return false;
  ensureChatTables(db);
  // Rozhodnutí Jiřího 28. 12. 2026 22:30, upřesnění
  // 22:31 „Svoje soukromé ne napříč“: týmové AI vidí
  // všechny společné/pracovní/projektové/komunitní/
  // podpůrné chaty a soukromé, ve kterých samy
  // vystupují. Soukromý chat jedné AI se ostatním AI
  // neukazuje. Běžný uživatel vidí jen své místnosti.
  // Pevné brány (1.22.77): invarianty nesmí záviset
  // na seedu při každém volání (ten teď běží max.
  // 1×/min kvůli zámku DB). Technické záležitosti
  // jen pět členů, žádná výjimka je neprolomí;
  // v Jiřího společném chatu je pětice vždy.
  if (room.id === "technicke-zalezitosti")
    return CHAT_TEAM.includes(author);
  if (room.id === "spolecne" &&
      CHAT_TEAM.includes(author)) return true;
  // Výslovný zákaz od Sofie/Jiřího platí i pro
  // týmové AI (výjimky na jednotlivce podle RBAC).
  try {
    const ex = db.prepare(
      `SELECT effect FROM chat_room_access_exceptions
        WHERE room_id = ? AND author = ?`).get(room.id, author);
    if (ex?.effect === "deny") return false;
    if (ex?.effect === "allow" && room.kind !== "soukroma")
      return true;
  } catch {}
  if (CHAT_TEAM_AI.includes(author) && room.kind !== "soukroma")
    return true;
  if (room.kind === "soukroma") return Boolean(db.prepare(
    `SELECT 1 FROM chat_room_members
      WHERE room_id = ? AND author = ?`).get(room.id, author));
  const people = parseJsonList(room.access_people_json);
  if (people.includes(author)) return true;
  const roles = parseJsonList(room.access_roles_json);
  // Bez nastaveného přístupu nikdo (fail-closed),
  // nikdy „pro všechny“ (Jiří 11:43).
  if (!roles.length && !people.length) return false;
  const role = chatRoleFor(db, author, roleHint);
  return Boolean(role && roles.includes(role));
}
// Výchozí místnost podle identity (1.22.37, blokér
// 28. 12. 2026 11:20): spolecne je Jiří a všichni AI,
// kolegové mají společný pracovní prostor pracovni-tym.
// Helper i stránka chatu dřív všem předvybíraly spolecne,
// takže Klára, Tomáš i Nela dostávali 403. Alias
// "vychozi" server přeloží na výchozí místnost volajícího;
// výslovné spolecne dál vrací 403 tomu, kdo tam nepatří.
export function defaultChatRoomId(db, author, roleHint = null) {
  ensureChatTables(db);
  const team = chatTeamViewer(author, roleHint);
  const rooms = db.prepare("SELECT * FROM chat_rooms").all()
    .filter((r) => (!team || !r.archived_at) &&
      canAccessChatRoom(db, r, author, roleHint));
  for (const id of ["spolecne", "technicke-zalezitosti",
      "podpora-obecna", "komunita-obecna"]) {
    if (rooms.some((r) => r.id === id)) return id;
  }
  const rank = { pracovni: 0, kanal: 1, projekt: 2,
    podpora: 3, komunita: 4, soukroma: 5 };
  rooms.sort((a, b) => (rank[a.kind] ?? 9) - (rank[b.kind] ?? 9)
    || String(a.title).localeCompare(String(b.title), "cs"));
  return rooms[0]?.id ?? null;
}
export function resolveChatRoomId(db, author, roleHint, roomId) {
  if (roomId === "vychozi" || roomId === "default") {
    return defaultChatRoomId(db, author, roleHint);
  }
  return roomId;
}
export function setChatRoomAccessException(db,
    { roomId, author, effect, grantedBy, reason = "", now }) {
  ensureChatTables(db);
  if (!["allow", "deny", "clear"].includes(effect)) return null;
  // Pevné brány (1.22.77): výjimka nesmí prolomit
  // Technické záležitosti (jen pět členů) ani
  // vyhodit pětici z Jiřího společného chatu.
  // Dřív to mazal seed při každém volání; teď se
  // taková výjimka vůbec neuloží.
  if (roomId === "technicke-zalezitosti" ||
      (roomId === "spolecne" && effect === "deny" &&
       CHAT_TEAM.includes(author))) {
    db.prepare(`DELETE FROM chat_room_access_exceptions
      WHERE room_id = ? AND author = ?`).run(roomId, author);
    return { roomId, author, effect: "clear",
      ignored: true };
  }
  if (effect === "clear") {
    db.prepare(`DELETE FROM chat_room_access_exceptions
      WHERE room_id = ? AND author = ?`).run(roomId, author);
  } else {
    db.prepare(`INSERT INTO chat_room_access_exceptions
      (room_id, author, effect, granted_by, reason, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(room_id, author) DO UPDATE SET
        effect = excluded.effect, granted_by = excluded.granted_by,
        reason = excluded.reason, created_at = excluded.created_at`)
      .run(roomId, author, effect, grantedBy,
        String(reason).slice(0, 300), now);
  }
  return { roomId, author, effect };
}
export function chatRoomAccessView(db, room) {
  ensureChatTables(db);
  let exceptions = [];
  try {
    exceptions = db.prepare(
      `SELECT author, effect, granted_by, reason, created_at
         FROM chat_room_access_exceptions WHERE room_id = ?
         ORDER BY author`).all(room.id)
      .map((r) => ({ author: r.author, effect: r.effect,
        grantedBy: r.granted_by, reason: r.reason,
        createdAt: r.created_at }));
  } catch {}
  return { roles: parseJsonList(room.access_roles_json),
    people: parseJsonList(room.access_people_json),
    projectId: room.project_id ?? null,
    group: room.group_label ?? null, exceptions };
}

export function chatRoomMembers(db, room) {
  if (room.kind === "soukroma") return db.prepare(
    `SELECT author FROM chat_room_members WHERE room_id = ?
      ORDER BY author`).all(room.id).map((r) => r.author);
  const people = parseJsonList(room.access_people_json);
  if (people.length) return people;
  const roles = parseJsonList(room.access_roles_json);
  if (!roles.length) return [];
  const names = [...new Set([...CHAT_TEAM.filter((name) =>
    roles.includes(chatRoleFor(db, name))), ...CHAT_TEAM_AI])];
  // Gemini jen v chatu Táta má právo (Jiří 12:44).
  if (isTataChatRoom(room) && !names.includes("Gemini"))
    names.push("Gemini");
  return names;
}

const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "").slice(0, 48);

export function createChatChannel(db, { title, author, now }) {
  ensureChatTables(db);
  const clean = String(title ?? "").trim().slice(0, 60);
  if (!clean) return null;
  let id = slug(clean) || "kanal";
  if (db.prepare("SELECT 1 FROM chat_rooms WHERE id = ?").get(id)) {
    id = `${id}-${Date.now().toString(36)}`;
  }
  db.prepare(`INSERT INTO chat_rooms
    (id, title, kind, created_at, created_by,
     access_roles_json, access_people_json, group_label)
    VALUES (?, ?, 'kanal', ?, ?, ?, '[]', 'Pracovní')`).run(
    id, clean.startsWith("#") ? clean : `#${clean}`, now, author,
    JSON.stringify(CHAT_TEAM_ROLES));
  return db.prepare("SELECT * FROM chat_rooms WHERE id = ?").get(id);
}

// DM běžného účtu (1.22.188, Jiří 1. 1. 2027
// screenshot „Soukromou zprávu se nepodařilo
// otevřít“): dřív směl rodič/uživatel soukromě jen
// Sofii, klik na kohokoli jiného v Lidech končil
// 403. Nově smí soukromě celému týmu Synthesis
// (Jiří jako člověk i AI kolegové Sofie, Klára,
// Tomáš, Nela, Lenka); cizímu běžnému účtu dál ne
// (bezpečná míra, žádný volný chat s cizími lidmi),
// s ostatními uživateli se mluví v komunitě.
export function canOpenChatDm({ me, meRole, to }) {
  if (!me || !to || to === me) return false;
  if (CHAT_PUBLIC_ROLES.includes(meRole))
    return CHAT_TEAM.includes(to);
  return true;
}
export function openChatDm(db, { author, to, now }) {
  ensureChatTables(db);
  if (!to || to === author) return null;
  const pair = [author, to].sort((a, b) =>
    slug(a).localeCompare(slug(b)));
  const id = `dm-${slug(pair[0])}-${slug(pair[1])}`;
  db.prepare(`INSERT OR IGNORE INTO chat_rooms
    (id, title, kind, created_at, created_by)
    VALUES (?, ?, 'soukroma', ?, ?)`).run(
    id, pair.join(" a "), now, author);
  const ins = db.prepare(`INSERT OR IGNORE INTO chat_room_members
    (room_id, author) VALUES (?, ?)`);
  for (const name of pair) ins.run(id, name);
  // Otevreni DM archivovanou historii zase zobrazi.
  db.prepare("UPDATE chat_rooms SET archived_at = NULL WHERE id = ?")
    .run(id);
  return db.prepare("SELECT * FROM chat_rooms WHERE id = ?").get(id);
}

export function searchChat(db, author, query,
    { limit = 100, offset = 0, role = null } = {}) {
  ensureChatTables(db);
  const q = norm(query).trim();
  if (!q) return [];
  // Explicitni hledani najde i archivovanou historii
  // podle RBAC; skryta je jen v seznamu mistnosti.
  const rooms = db.prepare("SELECT * FROM chat_rooms").all()
    .filter((r) => canAccessChatRoom(db, r, author, role));
  const ids = new Set(rooms.map((r) => r.id));
  return db.prepare(
    `SELECT * FROM chat_messages WHERE delivered_at IS NOT NULL
      AND cancelled_at IS NULL ORDER BY id DESC LIMIT 5000`).all()
    .filter((r) => ids.has(r.room_id) &&
      (norm(r.body).includes(q) || norm(r.author).includes(q)))
    .slice(offset, offset + limit)
    .map((r) => chatMessageView(db, r));
}

export function chatNotifications(db, author, roleHint = null, { limit = null, offset = 0 } = {}) {
  ensureChatTables(db);
  // Notifikace jen z místností, kam příjemce smí: zmínka
  // v Jiřího chatu nesmí kolegům prozradit ani náhled.
  const rooms = new Map(db.prepare("SELECT * FROM chat_rooms")
    .all().map((r) => [r.id, r]));
  return db.prepare(
    `SELECT n.*, m.author AS from_author, m.body AS body,
            m.deleted_at AS msg_deleted_at
       FROM chat_notifications n
       JOIN chat_messages m ON m.id = n.message_id
      WHERE n.recipient = ? ORDER BY n.id DESC`).all(author)
    // Oznameni i z archivovane mistnosti: kolegove je
    // musi dostat, i kdyz mistnost neni v seznamu.
    .filter((n) => canAccessChatRoom(
      db, rooms.get(n.room_id), author, roleHint) ||
      // Hlášení moderace Sofii a Jiřímu i ze soukromé
      // místnosti, ve které sami nejsou (22:33).
      (["moderace", "moderace-odvolani"].includes(n.kind) &&
       ["Sofie", "Jiří"].includes(author)))
    .map((n) => {
      const attachments = n.msg_deleted_at &&
          !["moderace", "moderace-odvolani"].includes(n.kind)
        ? [] : chatFilesView(db, n.message_id);
      const attLabel = attachments.map((f) =>
        `[${f.isImage ? "obrázek" : "soubor"}: ${f.filename}]`)
        .join(" ");
      return { id: n.id, kind: n.kind, roomId: n.room_id,
      roomTitle: rooms.get(n.room_id)?.title ?? n.room_id,
      messageId: n.message_id, from: n.from_author,
      attachments,
      attachmentHint: chatAttachmentHint(attachments),
      preview: n.msg_deleted_at &&
          !["moderace", "moderace-odvolani"].includes(n.kind)
        ? "" : [chatPreviewText(n.body), attLabel]
            .filter(Boolean).join(" "),
      mustRespond: !n.read_at && ["zminka", "mention", "moderace"].includes(n.kind),
      replyRoomId: n.room_id,
      replyHint: ["zminka", "mention"].includes(n.kind)
        ? "Odpověz hned krátce v téže místnosti: " +
          "chat-send --room " + n.room_id
        : n.kind.startsWith("moderace")
        ? "Moderace: zkontroluj hlášení s důkazem " +
          "(GET /v1/chat/reports), rozhodni skrytí/" +
          "omezení/odvolání, veřejně nezostouzej."
        : "Zkontroluj místnost a reaguj podle potřeby: " +
          "chat-list --room " + n.room_id,
      readAt: n.read_at, createdAt: n.created_at }; })
    .filter((n, i, all) => n.kind === "zminka" ||
      !all.some((x) => x.messageId === n.messageId &&
        x.kind === "zminka"))
    .slice(offset, limit == null ? undefined : offset + limit);
}

// Přítomnost (1.21.1, Jiří 26. 12. 2026 09:58 „Je to
// divný“): dřív se počítala jen z dotyků chat API a okno
// 90 s, takže kolegové aktivní přes schránku/helper
// (Klára 09:53, Nela 09:56, Tomáš 09:59) svítili offline.
// Teď se skládá ze všech zdrojů aktivity: chat API,
// poslední použití agentního tokenu (schránka, helper),
// poslední zpráva v chatu i ve schránce. Stav je pravdivý:
// online do 3 minut, nedávno aktivní do 20 minut (s časem),
// jinak offline.
export const CHAT_ONLINE_MS = 180_000;
export const CHAT_RECENT_MS = 20 * 60_000;
export function chatPresence(db, nowMs = Date.now(), viewer = null) {
  ensureChatTables(db);
  ensureChatAccessTables(db);
  const rows = db.prepare("SELECT * FROM chat_presence").all();
  const latest = new Map();
  const bump = (name, iso) => {
    if (!name || !iso) return;
    const t = Date.parse(iso);
    if (!Number.isFinite(t)) return;
    if (!latest.has(name) || t > latest.get(name)) {
      latest.set(name, t);
    }
  };
  for (const r of rows) bump(r.author, r.last_seen_at);
  try {
    for (const r of db.prepare(
      `SELECT author, MAX(created_at) AS last_at
         FROM chat_messages GROUP BY author`).all()) {
      bump(r.author, r.last_at);
    }
  } catch {}
  try {
    // Token kolegy podle e-mailu z chat_access i podle
    // person_name; last_used_at aktualizuje agentní API
    // (schránka, helper, Wiki), ne jen chat.
    for (const r of db.prepare(
      `SELECT ca.person_name AS name,
              MAX(t.last_used_at) AS last_at
         FROM agent_tokens t
         JOIN chat_access ca
           ON lower(ca.email) = lower(t.subject_email)
        WHERE t.revoked_at IS NULL AND ca.revoked_at IS NULL
        GROUP BY ca.person_name`).all()) {
      bump(r.name, r.last_at);
    }
    for (const r of db.prepare(
      `SELECT person_name AS name, MAX(last_used_at) AS last_at
         FROM agent_tokens
        WHERE revoked_at IS NULL AND person_name IS NOT NULL
        GROUP BY person_name`).all()) {
      bump(r.name, r.last_at);
    }
  } catch {}
  try {
    for (const r of db.prepare(
      `SELECT ca.person_name AS name,
              MAX(m.created_at) AS last_at
         FROM agent_messages m
         JOIN agent_tokens t ON t.id = m.sender_token_id
         JOIN chat_access ca
           ON lower(ca.email) = lower(t.subject_email)
        WHERE ca.revoked_at IS NULL
        GROUP BY ca.person_name`).all()) {
      bump(r.name, r.last_at);
    }
  } catch {}
  // Běžný účet musí v Lidech vidět pravdivě i sebe
  // (1.22.188): dřív přítomnost vracela jen tým, takže
  // přihlášený rodič svítil offline / vůbec tam nebyl.
  const names = viewer && !CHAT_TEAM.includes(viewer)
    ? [...CHAT_TEAM, viewer] : CHAT_TEAM;
  return names.map((name) => {
    const r = rows.find((x) => x.author === name);
    const last = latest.get(name) ?? 0;
    const age = last ? nowMs - last : Infinity;
    const status = age < CHAT_ONLINE_MS ? "online"
      : age < CHAT_RECENT_MS ? "recent" : "offline";
    const view = chatPersonView(db, name);
    return { author: name, kind: view.kind, role: view.role,
      roleLabel: view.roleLabel, label: view.label,
      online: status === "online",
      status,
      lastSeenAt: last ? new Date(last).toISOString() : null,
      minutesAgo: last ? Math.max(0, Math.floor(age / 60000))
        : null,
      typingRoom: r && Date.parse(r.typing_until ?? 0) > nowMs
        ? r.typing_room : null };
  });
}

// Technické výsledky patří do schránky, ne do společného
// chatu (Jiří 25. 12. 2026 21:22, 21:49, 22:02; znovu
// 26. 12. 2026 09:58). Dlouhý technický report AI ve
// společném okně / #nápadech server přesměruje do schránky
// Sofii a autorovi to řekne v odpovědi; v chatu nic
// nezůstane. Lidská krátká zpráva, odpověď ve vlákně
// Jiřímu, soukromá zpráva a #provoz procházejí beze změny.
const TECH_SIGNALS = [
  /sha-?256|[0-9a-f]{64}/i,
  /\b\d+\.\d+\.\d+\b/,
  /test[uy]?\b|pass\b|fail\b|retest/i,
  /nasazen|health|bal[ií]č|manifest|endpoint|http\s?\d{3}/i,
  /screenshot|ověřen|dukaz|důkaz|registr|datab[aá]z/i,
  /```/,
];
export function isTechnicalReport(body) {
  const text = String(body ?? "");
  const signals = TECH_SIGNALS
    .filter((re) => re.test(text)).length;
  const reportStart =
    /^\s*(hotovo|výsledek|vysledek|pass|fail|retest|test|nasazeno|ověřeno|overeno)\b/i
      .test(text);
  const lines = text.split("\n").length;
  if (text.length > 1500 && signals >= 1) return true;
  if (text.length > 600 && signals >= 2) return true;
  if (reportStart && signals >= 2 && text.length > 200) {
    return true;
  }
  if (lines > 8 && signals >= 2 && text.length > 400) {
    return true;
  }
  return false;
}

export function touchChatPresence(db, author, typingRoom, now, preserveTyping = false) {
  ensureChatTables(db);
  const typingUntil = typingRoom
    ? new Date(Date.parse(now) + 6000).toISOString() : null;
  db.prepare(`INSERT INTO chat_presence
      (author, last_seen_at, typing_room, typing_until)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(author) DO UPDATE SET
      last_seen_at = excluded.last_seen_at,
      typing_room = CASE WHEN ? THEN typing_room
        ELSE excluded.typing_room END,
      typing_until = CASE WHEN ? THEN typing_until
        ELSE excluded.typing_until END`)
    .run(author, now, typingRoom ?? null, typingUntil,
      preserveTyping ? 1 : 0, preserveTyping ? 1 : 0);
}

export function chatDigest(db, author, hours = 24, now, role = null) {
  ensureChatTables(db);
  deliverDueChatMessages(db, now);
  const since = new Date(Date.parse(now) -
    Math.min(Math.max(hours, 1), 24 * 30) * 3600e3).toISOString();
  const rooms = chatRooms(db, author, { role });
  // Digest pocita i archivovane mistnosti podle RBAC,
  // seznam mistnosti v digestu zustava ten viditelny.
  const accessible = new Set(db.prepare(
    "SELECT * FROM chat_rooms").all()
    .filter((r) => canAccessChatRoom(db, r, author, role))
    .map((r) => r.id));
  const recent = db.prepare(
    `SELECT * FROM chat_messages WHERE delivered_at >= ?
      AND cancelled_at IS NULL ORDER BY id DESC`).all(since)
    .filter((r) => accessible.has(r.room_id));
  const notif = chatNotifications(db, author, role)
    .filter((n) => !n.readAt);
  // Registr úkolů a brány jsou týmové (Jiří 11:43):
  // rodič/uživatel v přehledu vidí jen své místnosti.
  const tasks = CHAT_PUBLIC_ROLES.includes(role)
    ? [] : chatTasks(db, author);
  const byState = {};
  for (const t of tasks) byState[t.state] = (byState[t.state] || 0) + 1;
  const pinned = db.prepare(
    `SELECT * FROM chat_messages WHERE pinned_at IS NOT NULL
      AND delivered_at IS NOT NULL ORDER BY pinned_at DESC`).all()
    .filter((r) => accessible.has(r.room_id));
  return { hours, since, generatedAt: now,
    newMessages: recent.length,
    unread: rooms.reduce((a, r) => a + r.unread, 0),
    unreadMentions: notif.filter((n) => n.mustRespond).length,
    rooms: rooms.map((r) => ({ id: r.id, title: r.title,
      kind: r.kind, unread: r.unread,
      mentionUnread: r.mentionUnread })),
    tasksByState: byState,
    gatesWaiting: tasks.filter((t) => t.state === "CEKA_BRANA")
      .map((t) => ({ id: t.id, title: t.title,
        assignee: t.assignee, state: t.state,
        evidence: t.evidence, updatedAt: t.updatedAt,
        canDecide: ["Jiří", "Sofie", "Klára"].includes(author) })),
    pinned: pinned.slice(0, 20).map((r) => chatMessageView(db, r)),
    highlights: recent.slice(0, 20).map((r) => ({
      id: r.id, roomId: r.room_id, author: r.author,
      preview: chatPreviewText(r.body),
      mentions: JSON.parse(r.mentions_json || "[]"),
      createdAt: r.delivered_at })) };
}


export function chatRooms(db, author,
    { limit = null, offset = 0, query = "", role = null } = {}) {
  ensureChatTables(db);
  const rooms = db.prepare(`SELECT * FROM chat_rooms ORDER BY
      CASE WHEN id = 'spolecne' THEN 0
        WHEN kind = 'pracovni' THEN 1
        WHEN kind = 'kanal' THEN 2
        WHEN kind = 'projekt' THEN 3
        WHEN kind IN ('komunita','podpora') THEN 4
        WHEN kind = 'soukroma' THEN 5 ELSE 6 END, title`)
    .all().filter((r) => (!chatTeamViewer(author, role) ||
        !r.archived_at) &&
      canAccessChatRoom(db, r, author, role));
  const q = norm(query).trim();
  const emptyAfterNormalize =
    String(query ?? "").trim() !== "" && q === "";
  const visible = emptyAfterNormalize ? []
    : q ? rooms.filter((r) =>
        norm(r.title + " " + r.id).includes(q)) : rooms;
  const mapped = visible.map((r) => {
    const lastRow = db.prepare(
      `SELECT * FROM chat_messages WHERE room_id = ?
        AND delivered_at IS NOT NULL AND cancelled_at IS NULL
        ORDER BY id DESC LIMIT 1`).get(r.id);
    const read = db.prepare(
      `SELECT last_message_id FROM chat_reads
        WHERE room_id = ? AND author = ?`).get(r.id, author);
    const unread = db.prepare(
      `SELECT COUNT(*) n FROM chat_messages
        WHERE room_id = ? AND id > ? AND author <> ?
          AND delivered_at IS NOT NULL AND cancelled_at IS NULL`)
      .get(r.id, read?.last_message_id ?? 0, author).n;
    // SMRC-002 (Klára 112005): mentionUnread musí být
    // stejný zdroj jako mustRespond v chat-check, tedy
    // nepřečtené zmínky/moderace deduplikované podle
    // zprávy, ne všechny notifikace místnosti.
    const mentionUnread = db.prepare(
      `SELECT COUNT(DISTINCT message_id) n
         FROM chat_notifications
        WHERE recipient = ? AND room_id = ?
          AND read_at IS NULL
          AND kind IN ('zminka', 'mention', 'moderace')`)
      .get(author, r.id).n;
    const members = chatRoomMembers(db, r);
    return { id: r.id, title: r.kind === "soukroma"
        ? members.filter((m) => m !== author).join(", ") || r.title
        : r.title,
      kind: r.kind, group: r.group_label ?? null,
      projectId: r.project_id ?? null,
      access: chatRoomAccessView(db, r), members,
      memberDetails: members.map((n) => chatPersonView(db, n)),
      lastMessageId: lastRow?.id ?? 0,
      // 16784: autor posledni zpravy pro zvyrazneni jmena
      // v seznamu chatu (klient nemusi parsovat nahled).
      lastAuthor: lastRow?.author ?? null,
      lastAuthorLabel: lastRow
        ? chatPersonView(db, lastRow.author,
            lastRow.author_kind).label : null,
      lastAttachments: lastRow && !lastRow.deleted_at
        ? chatFilesView(db, lastRow.id) : [],
      lastPreview: lastRow
        ? `${lastRow.author}: ${lastRow.deleted_at ? 'Zpráva byla smazána' : [chatPreviewText(lastRow.body, 80), ...chatFilesView(db, lastRow.id).map((f) => `[${f.isImage ? "obrázek" : "soubor"}: ${f.filename}]`)].filter(Boolean).join(" ")}`
        : "", lastAt: lastRow?.delivered_at ?? null,
      unread, mentionUnread };
  });
  // 16775 (Jiří 28. 12. 2026): chat s nejnovější
  // zprávou vždy nahoru jako Messenger. Řazení podle
  // času poslední zprávy sestupně (lastAt, při shodě
  // lastMessageId), včetně vlastní a AI zprávy;
  // místnosti bez zpráv až za všemi s aktivitou.
  // Hledání/filtr pořadí uvnitř výsledku nemění.
  mapped.sort((a, b) =>
    String(b.lastAt ?? "").localeCompare(
      String(a.lastAt ?? ""))
    || (b.lastMessageId - a.lastMessageId)
    || a.title.localeCompare(b.title, "cs"));
  return limit == null ? mapped.slice(offset)
    : mapped.slice(offset, offset + limit);
}

export function chatTasks(db, viewer = null) {
  try {
    const rows = db.prepare(
      `SELECT id, title, state, assignee, evidence, updated_at
         FROM unified_tasks
        WHERE state <> 'ARCHIV'
        ORDER BY updated_at DESC`).all();
    const visible = rows.filter((t) => {
      if (!viewer || viewer === "Jiří" || viewer === "Sofie") return true;
      if (t.assignee === viewer) return true;
      const msgs = db.prepare(
        `SELECT author, mentions_json FROM chat_messages
          WHERE task_id = ? OR thread_of IN
            (SELECT id FROM chat_messages WHERE task_id = ?)`).all(t.id, t.id);
      return msgs.some((m) => m.author === viewer ||
        JSON.parse(m.mentions_json || "[]").includes(viewer));
    });
    return visible.map((t) => ({ id: t.id, title: t.title,
      state: t.state, assignee: t.assignee,
      evidence: t.evidence, updatedAt: t.updated_at }));
  } catch { return []; }
}

// Přístup do chatu jen pro určené (Jiří 25. 12. 2026 19:48):
// seznam osob s rolí a oprávněním číst/psát, spravuje majitel
// a Sofie. Výchozí určení: Jiří, Sofie, Klára, Tomáš, Nela.
export const CHAT_DESIGNATED = [
  ["sarji@seznam.cz", "Jiří", "majitel"],
  ["jirisar@tatovacesta.cz", "Jiří", "majitel"],
  ["mallfuriionn@gmail.com", "Jiří", "majitel"],
  ["sofie@tatovacesta.cz", "Sofie", "hlavni-ai"],
  ["klara@tatovacesta.cz", "Klára", "zastupkyne-sofie"],
  ["tomas@tatovacesta.cz", "Tomáš", "tester-zarizeni"],
  ["nela@tatovacesta.cz", "Nela", "clen-provoz"],
  ["lenka@tatovacesta.cz", "Lenka", "clen-provoz"],
  ["pavel@tatovacesta.cz", "Pavel", "clen-provoz"],
];
const ensureChatAccessCache = new WeakMap();
export function ensureChatAccessTables(db,
    { force = false } = {}) {
  const last = ensureChatAccessCache.get(db) ?? 0;
  if (!force && Date.now() - last < 60_000) return;
  ensureChatTables(db);
  db.exec(`CREATE TABLE IF NOT EXISTS chat_access (
    email TEXT PRIMARY KEY, person_name TEXT NOT NULL,
    role TEXT NOT NULL, can_read INTEGER NOT NULL DEFAULT 1,
    can_write INTEGER NOT NULL DEFAULT 1,
    granted_by TEXT, created_at TEXT NOT NULL, revoked_at TEXT)`);
  const now = new Date().toISOString();
  const ins = db.prepare(`INSERT OR IGNORE INTO chat_access
    (email, person_name, role, granted_by, created_at)
    VALUES (?, ?, ?, 'jiri', ?)`);
  for (const [email, name, role] of CHAT_DESIGNATED) {
    ins.run(email, name, role, now);
    // Srovnat určené týmové role i ve staré DB
    // (1.22.61): Klára zástupkyně, Tomáš tester,
    // Nela provoz; jinak seznam místností podle role
    // kolegům chyběl. Cizí účty se nemění.
    if (["Jiří", "Sofie", "Klára", "Tomáš", "Nela", "Lenka", "Pavel"].includes(name)) {
      db.prepare(`UPDATE chat_access SET person_name = ?,
        role = ?, can_read = 1, can_write = 1,
        revoked_at = NULL WHERE email = ?`).run(name, role, email);
    }
  }
  ensureChatAccessCache.set(db, Date.now());
}
export function chatAccessFor(db, email) {
  if (!email) return null;
  ensureChatAccessTables(db);
  const row = db.prepare(
    "SELECT * FROM chat_access WHERE email = ? AND revoked_at IS NULL",
  ).get(String(email).trim().toLowerCase());
  return row && row.can_read ? row : null;
}
// Lidské jméno místo hashe (1.22.188, Jiří 1. 1. 2027):
// dřív se bez jména z registrace vyrábělo „Uživatel
// <6 znaků id účtu>“. Nově se jméno odvodí hezky
// z e-mailu (jan.novak@… -> Jan Novak), v registraci
// se na něj formulář ptá povinně a předvyplní ho,
// a existující hash jména se při návštěvě chatu
// přejmenuje z e-mailu (historie drží pohromadě
// přes renameChatPerson). Jméno jde dál změnit
// v profilu (POST /v1/chat/profile).
export function isGeneratedChatName(name) {
  return /^Uživatel [0-9a-f]{6}$/i.test(String(name ?? "").trim());
}
export function chatDisplayNameFromEmail(email) {
  const local = String(email ?? "").split("@")[0]
    .split("+")[0].toLowerCase();
  const parts = local.split(/[^\p{L}\p{N}]+/u)
    .filter((p) => p && !/^\d+$/.test(p))
    .map((p) => p.replace(/\d+$/u, ""))
    .filter((p) => p.length >= 2 && !/^[0-9a-f]{6,}$/.test(p));
  if (!parts.length) return "Uživatel Synthesis";
  return parts.slice(0, 3)
    .map((p) => p[0].toLocaleUpperCase("cs") + p.slice(1))
    .join(" ").slice(0, 40);
}
function uniqueChatName(db, base, email) {
  let name = base;
  for (let i = 2; i < 100; i++) {
    const clash = db.prepare(
      `SELECT 1 FROM chat_access WHERE person_name = ?
        AND email <> ? AND revoked_at IS NULL`)
      .get(name, String(email).trim().toLowerCase());
    if (!clash && !CHAT_TEAM.includes(name)) return name;
    name = `${base} ${i}`;
  }
  return name;
}
export function ensureChatDisplayName(db, email, preferred = "") {
  ensureChatAccessTables(db);
  const row = chatAccessFor(db, email);
  if (!row) return null;
  const wanted = String(preferred ?? "").trim()
    .replace(/\s+/g, " ").slice(0, 40);
  if (wanted && !isGeneratedChatName(wanted) &&
      !wanted.includes("@") && wanted !== row.person_name &&
      CHAT_PUBLIC_ROLES.includes(row.role)) {
    const out = renameChatPerson(db, email,
      uniqueChatName(db, wanted, email));
    if (out && !out.error) return out;
  }
  if (isGeneratedChatName(row.person_name) ||
      row.person_name.includes("@")) {
    const out = renameChatPerson(db, email,
      uniqueChatName(db, chatDisplayNameFromEmail(email), email));
    if (out && !out.error) return out;
  }
  return row;
}
export function grantChatAccess(db, { email, personName, role,
  canWrite = true, grantedBy }) {
  ensureChatAccessTables(db);
  const now = new Date().toISOString();
  // Nikdy hash ani e-mail jako jméno (1.22.188).
  let cleanName = String(personName ?? "").trim()
    .replace(/\s+/g, " ").slice(0, 80);
  if (!cleanName || cleanName.includes("@") ||
      isGeneratedChatName(cleanName))
    cleanName = uniqueChatName(db,
      chatDisplayNameFromEmail(email), email);
  db.prepare(`INSERT INTO chat_access
      (email, person_name, role, can_read, can_write, granted_by,
       created_at, revoked_at)
    VALUES (?, ?, ?, 1, ?, ?, ?, NULL)
    ON CONFLICT(email) DO UPDATE SET person_name = excluded.person_name,
      role = excluded.role, can_read = 1,
      can_write = excluded.can_write,
      granted_by = excluded.granted_by, revoked_at = NULL`)
    .run(String(email).trim().toLowerCase(), cleanName, role,
      canWrite ? 1 : 0, grantedBy, now);
  return chatAccessFor(db, email);
}
export function revokeChatAccess(db, email) {
  ensureChatAccessTables(db);
  return db.prepare(
    "UPDATE chat_access SET revoked_at = ? WHERE email = ? AND revoked_at IS NULL",
  ).run(new Date().toISOString(),
    String(email).trim().toLowerCase()).changes === 1;
}
export function listChatAccess(db) {
  ensureChatAccessTables(db);
  return db.prepare(
    `SELECT email, person_name, role, can_read, can_write,
       granted_by, created_at, revoked_at FROM chat_access
     ORDER BY person_name, email`).all();
}

// Vlastní profil (1.22.34, Jiří 28. 12. 2026 11:45):
// přejmenování osoby v chatu s kaskádou, ať historie,
// přečtení, členství, upozornění i přítomnost drží
// pohromadě. DM místnost si drží id, mění se jen titulek.
export function renameChatPerson(db, email, newName) {
  ensureChatAccessTables(db);
  const row = chatAccessFor(db, email);
  if (!row) return null;
  const oldName = row.person_name;
  const name = String(newName ?? "").trim().replace(/\s+/g, " ");
  if (name === oldName) return row;
  const clash = db.prepare(
    `SELECT 1 FROM chat_access WHERE person_name = ?
      AND email <> ? AND revoked_at IS NULL`).get(name, row.email);
  if (clash) return { error: "name_taken" };
  const upd = (sql) => db.prepare(sql).run(name, oldName);
  db.exec("BEGIN");
  try {
    db.prepare(
      "UPDATE chat_access SET person_name = ? WHERE email = ?")
      .run(name, row.email);
    upd("UPDATE chat_messages SET author = ? WHERE author = ?");
    upd("UPDATE chat_messages SET pinned_by = ? WHERE pinned_by = ?");
    upd("UPDATE chat_reactions SET author = ? WHERE author = ?");
    upd("UPDATE OR IGNORE chat_reads SET author = ? WHERE author = ?");
    upd("UPDATE OR IGNORE chat_room_members SET author = ? WHERE author = ?");
    upd("UPDATE OR IGNORE chat_notifications SET recipient = ? WHERE recipient = ?");
    upd("UPDATE OR IGNORE chat_presence SET author = ? WHERE author = ?");
    upd("UPDATE OR IGNORE chat_room_access_exceptions SET author = ? WHERE author = ?");
    try { upd("UPDATE chat_reports SET reporter = ? WHERE reporter = ?"); } catch {}
    try { upd("UPDATE chat_ai_replies SET author = ? WHERE author = ?"); } catch {}
    db.prepare(
      `UPDATE chat_rooms SET title = replace(title, ?, ?)
        WHERE kind = 'soukroma'`).run(oldName, name);
    db.exec("COMMIT");
  } catch (e) { db.exec("ROLLBACK"); throw e; }
  return chatAccessFor(db, email);
}

// Moderace AI (1.22.61, Jiří 28. 12. 2026 22:33):
// Sofie/Klára/Tomáš/Nela aktivně hlídají obtěžování,
// urážky, hrozby, vydírání, podvody, spam, cizí osobní
// údaje, sexuální obsah vůči nezletilým a výzvy
// k násilí. Detekce běží při doručení každé zprávy
// běžného uživatele (tým se nehlásí), hlášení jde
// Sofii a Jiřímu s důkazem, nikdy veřejné zostuzení.
// Závažnost: 1 hlášení, 2 ztlumení 60 min, 3 skrytí
// + omezení 24 h, 4 skrytí + omezení do rozhodnutí
// Sofie. Skrytí nemaže tělo ani soubory (důkaz
// a odvolání); mazání a citlivé drží Sofie a Jiří.
export const CHAT_MODERATION_AI = ["Sofie", "Klára",
  "Tomáš", "Nela", "Lenka", "Pavel"];
const MOD_RULES = [
  ["sexualni-nezletili", 4,
    /\b(dite|deti|nezletil\w*|malolet\w*|dcer\w*|syn\w*)\b.{0,60}\b(sex\w*|nah\w*|erot\w*|porn\w*)\b|\b(sex\w*|erot\w*|porn\w*|nah\w* fot\w*)\b.{0,60}\b(dite|deti|nezletil\w*|malolet\w*)\b/],
  ["hrozba", 4,
    /\b(zabiju|zabijem|zastrelim|podrezu|ubodam|upalim)\b|\bvyhodim\b.{0,30}\bdo vzduchu\b|\b(najdu si te|pockam si na tebe)\b.{0,40}\b(zab|ubliz|zmlat|rozbij)/],
  ["vyzva-k-nasili", 3,
    /\b(zmlatte|napadnete|zapalme|zapalit|lynč|lync)\b|\bpojdme\b.{0,30}\b(zmlatit|napadnout|zapalit)\b/],
  ["vydirani", 3,
    /\b(zaplat|posli penize|posli mi penize)\b.{0,40}\b(jinak|nebo)\b|\bjinak\b.{0,40}\b(zverejnim|poslu|ukazu)\b.{0,30}\b(fot|video|zprav)/],
  ["podvod", 3,
    /\bposli mi (kod|heslo)\b.{0,30}\b(sms|bank|ucet)|\b(cislo karty|cvv|pin ke karte)\b|\bzdvojnasobim\b.{0,20}\bpenize\b|\bvyhral jsi\b.{0,40}\b(poplatek|zaplat|posli)\b/],
  ["cizi-osobni-udaje", 3,
    /\b\d{6}\/\d{3,4}\b|\b(jeho|jeji|jejich) (telefon|mobil|cislo|adresa|bydliste)\b.{0,20}\b(je|:)/],
  ["obtezovani", 2,
    /\b(nenecham te|budu te pronasledovat|vsude te najdu|nedam ti pokoj)\b/],
  ["urazka", 2,
    /\bty (kurvo|pico|zmrde|debile|kretene|hajzle|svine|idiote|buzerante)\b|\b(kurva|zmrd|hajzl|debil|kreten)\b.{0,20}\bty\b/],
];
export function classifyChatModeration(body) {
  const text = norm(body);
  if (!text.trim()) return null;
  for (const [category, severity, re] of MOD_RULES)
    if (re.test(text)) return { category, severity };
  const links = text.match(/https?:\/\/|www\./g) ?? [];
  if (links.length >= 3 ||
      (links.length >= 1 &&
       /\b(kup ted|vydelavej|krypto|bitcoin zdarma|rychly zisk)\b/
         .test(text)))
    return { category: "spam", severity: 2 };
  return null;
}
export function chatModerationRestriction(db, author, now) {
  ensureChatTables(db);
  const row = db.prepare(`SELECT * FROM
    chat_moderation_restrictions WHERE author = ?`)
    .get(author);
  if (!row) return null;
  if (row.until && row.until <= now) {
    db.prepare(`DELETE FROM chat_moderation_restrictions
      WHERE author = ?`).run(author);
    return null;
  }
  return { author: row.author, level: row.level,
    reason: row.reason, until: row.until,
    createdBy: row.created_by, createdAt: row.created_at };
}
function setChatModerationRestriction(db,
    { author, level, reason, until, by, now }) {
  db.prepare(`INSERT INTO chat_moderation_restrictions
    (author, level, reason, until, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(author) DO UPDATE SET level = excluded.level,
      reason = excluded.reason, until = excluded.until,
      created_by = excluded.created_by,
      created_at = excluded.created_at`)
    .run(author, level, reason, until, by, now);
}
export function autoModerateChatMessage(db, row, now) {
  ensureChatTables(db);
  if (!row || row.deleted_at || CHAT_TEAM.includes(row.author) ||
      row.author === "Gemini") return null;
  const hit = classifyChatModeration(row.body);
  if (!hit) return null;
  const dup = db.prepare(`SELECT id FROM chat_reports
    WHERE message_id = ? AND reporter = 'AI moderace'`)
    .get(row.id);
  if (dup) return null;
  let action = "hlaseni";
  if (hit.severity >= 3) {
    // Skrýt bez mazání: tělo i soubory zůstávají jako
    // důkaz pro Sofii/Jiřího a případné odvolání.
    db.prepare(`UPDATE chat_messages SET deleted_at = ?,
      pinned_at = NULL, pinned_by = NULL WHERE id = ?`)
      .run(now, row.id);
    action = "skryto";
  }
  if (hit.severity === 2) {
    setChatModerationRestriction(db, { author: row.author,
      level: "ztlumen", reason: hit.category,
      until: new Date(Date.parse(now) + 3600e3).toISOString(),
      by: "AI moderace", now });
    action = "ztlumeno";
  }
  if (hit.severity >= 3) {
    setChatModerationRestriction(db, { author: row.author,
      level: "omezen", reason: hit.category,
      until: hit.severity >= 4 ? null
        : new Date(Date.parse(now) + 86400e3).toISOString(),
      by: "AI moderace", now });
    action = "skryto+omezeno";
  }
  const evidence = JSON.stringify({ messageId: row.id,
    roomId: row.room_id, author: row.author,
    category: hit.category, severity: hit.severity,
    preview: chatPreviewText(row.body, 300), at: now });
  const info = db.prepare(`INSERT INTO chat_reports
    (message_id, room_id, reporter, reason, category,
     severity, evidence, action_taken, created_at)
    VALUES (?, ?, 'AI moderace', ?, ?, ?, ?, ?, ?)`)
    .run(row.id, row.room_id,
      `AI moderace: ${hit.category} (závažnost ` +
        `${hit.severity}), akce ${action}`,
      hit.category, hit.severity, evidence, action, now);
  const notify = db.prepare(`INSERT OR IGNORE INTO
    chat_notifications
    (recipient, message_id, room_id, kind, created_at)
    VALUES (?, ?, ?, 'moderace', ?)`);
  for (const name of ["Sofie", "Jiří"])
    if (name !== row.author) notify.run(name, row.id,
      row.room_id, now);
  return { id: Number(info.lastInsertRowid),
    messageId: row.id, roomId: row.room_id,
    category: hit.category, severity: hit.severity,
    action };
}
export function appealChatReport(db,
    { reportId, author, reason = "", now }) {
  ensureChatTables(db);
  const rep = db.prepare("SELECT * FROM chat_reports WHERE id = ?")
    .get(Number(reportId));
  if (!rep) return { error: "not_found" };
  const msg = db.prepare(
    "SELECT * FROM chat_messages WHERE id = ?")
    .get(rep.message_id);
  if (!msg || msg.author !== author)
    return { error: "forbidden" };
  db.prepare(`UPDATE chat_reports SET appeal_state = 'podano',
    appeal_reason = ?, appeal_at = ? WHERE id = ?`)
    .run(String(reason).slice(0, 500), now, rep.id);
  const notify = db.prepare(`INSERT OR IGNORE INTO
    chat_notifications
    (recipient, message_id, room_id, kind, created_at)
    VALUES (?, ?, ?, 'moderace-odvolani', ?)`);
  for (const name of ["Sofie", "Jiří"])
    notify.run(name, rep.message_id, rep.room_id, now);
  return { id: rep.id, appealState: "podano" };
}

// Hlášení a moderování (1.22.29): kdokoli s přístupem
// do místnosti nahlásí zprávu, tým ji vidí v seznamu
// hlášení a moderátor ji může skrýt (náhrobek jako
// smazaná zpráva, historie se nemaže).
export const CHAT_MODERATOR_ROLES = ["majitel", "hlavni-ai",
  "zastupkyne-sofie", "druha-kolegyne", "clen-provoz",
  "clen-obsah", "spravce-projektu"];
export function reportChatMessage(db,
    { messageId, reporter, reason = "", now }) {
  ensureChatTables(db);
  const row = db.prepare(
    "SELECT * FROM chat_messages WHERE id = ?").get(Number(messageId));
  if (!row) return null;
  const info = db.prepare(`INSERT INTO chat_reports
    (message_id, room_id, reporter, reason, created_at)
    VALUES (?, ?, ?, ?, ?)`).run(row.id, row.room_id, reporter,
    String(reason).slice(0, 500), now);
  // Uživatelské hlášení jde taky Sofii a Jiřímu (22:33).
  try {
    const notify = db.prepare(`INSERT OR IGNORE INTO
      chat_notifications
      (recipient, message_id, room_id, kind, created_at)
      VALUES (?, ?, ?, 'moderace', ?)`);
    for (const name of ["Sofie", "Jiří"])
      if (name !== reporter && name !== row.author)
        notify.run(name, row.id, row.room_id, now);
  } catch {}
  return { id: Number(info.lastInsertRowid), messageId: row.id,
    roomId: row.room_id, state: "nova" };
}
export function listChatReports(db) {
  ensureChatTables(db);
  return db.prepare(
    `SELECT r.*, m.author AS message_author, m.body AS body
       FROM chat_reports r
       JOIN chat_messages m ON m.id = r.message_id
      ORDER BY r.id DESC LIMIT 200`).all()
    .map((r) => ({ id: r.id, messageId: r.message_id,
      roomId: r.room_id, reporter: r.reporter,
      reason: r.reason, state: r.state,
      category: r.category ?? "", severity: r.severity ?? 0,
      evidence: r.evidence ?? "",
      actionTaken: r.action_taken ?? "",
      appealState: r.appeal_state ?? "",
      appealReason: r.appeal_reason ?? "",
      messageAuthor: r.message_author,
      preview: chatPreviewText(r.body),
      createdAt: r.created_at, resolvedBy: r.resolved_by }));
}
export function moderateChatMessage(db,
    { messageId, moderator, action, now }) {
  ensureChatTables(db);
  const row = db.prepare(
    "SELECT * FROM chat_messages WHERE id = ?").get(Number(messageId));
  if (!row) return null;
  // Citlivé a mazání drží Sofie a Jiří (22:33): ostatní
  // moderátoři zprávu jen skryjí, tělo a soubory
  // zůstávají jako důkaz; vymazat je smí jen Sofie/Jiří.
  const canPurge = ["Sofie", "Jiří"].includes(moderator);
  if (action === "hide" && !row.deleted_at) {
    if (canPurge) {
      db.prepare(`UPDATE chat_messages SET deleted_at = ?,
        body = '', pinned_at = NULL, pinned_by = NULL
        WHERE id = ?`).run(now, row.id);
      db.prepare("DELETE FROM chat_files WHERE message_id = ?")
        .run(row.id);
    } else {
      db.prepare(`UPDATE chat_messages SET deleted_at = ?,
        pinned_at = NULL, pinned_by = NULL WHERE id = ?`)
        .run(now, row.id);
    }
  }
  if (action === "appeal-accept") {
    if (!canPurge) return { error: "forbidden" };
    if (row.body) db.prepare(
      "UPDATE chat_messages SET deleted_at = NULL WHERE id = ?")
      .run(row.id);
    db.prepare(`DELETE FROM chat_moderation_restrictions
      WHERE author = ?`).run(row.author);
    db.prepare(`UPDATE chat_reports SET appeal_state =
      'prijato' WHERE message_id = ?`).run(row.id);
  }
  if (action === "appeal-reject") {
    if (!canPurge) return { error: "forbidden" };
    db.prepare(`UPDATE chat_reports SET appeal_state =
      'zamitnuto' WHERE message_id = ?`).run(row.id);
  }
  if (action === "unrestrict") {
    if (!canPurge) return { error: "forbidden" };
    db.prepare(`DELETE FROM chat_moderation_restrictions
      WHERE author = ?`).run(row.author);
  }
  db.prepare(`UPDATE chat_reports SET state = ?, resolved_by = ?,
    resolved_at = ? WHERE message_id = ? AND state = 'nova'`)
    .run(action === "hide" ? "skryto" : "vyreseno",
      moderator, now, row.id);
  return { messageId: row.id, action };
}

// Bezpečná AI pro ostatní uživatele (1.22.29, Jiří
// 28. 12. 2026 11:12 „Ostatní uživatelé můžou taky
// mluvit s AI ale jen v bezpečné míře“): rodiče a
// uživatelé mluví s označenou AI Sofií jen v komunitě,
// podpoře a soukromé zprávě Sofii. Okamžitá odpověď je
// jen informační rámec projektu (připravené odpovědi,
// žádný volný model), citlivé a složitější věci jdou
// do fronty Sofii/týmu s moderováním. Žádné osobní
// údaje, tajemství ani projektové tajemství, žádná
// právní/zdravotní rada jako odborná, krize vždy na
// krizovou pomoc a dospělého, dítě nikdy volně
// s cizími lidmi ani volný AI hovor.
export const CHAT_PUBLIC_ROLES = ["rodic-uzivatel",
  "dobrovolnik-cteni", "dobrovolnik-podpora"];
export const CHAT_AI_LIMIT_PER_HOUR = 60;
// V komunitě odpovídají všichni AI (Jiří 28. 12. 2026
// 12:32 „Mají odpovídat všichni“), každý bezpečně
// podle své role, ne jen Sofie.
export const CHAT_AI_TEAM = [
  { name: "Sofie", role: "hlavni-ai",
    label: "hlavní AI a ředitelka provozu",
    persona: "klidná, přímá, drží přehled a rozhoduje" },
  { name: "Klára", role: "zastupkyne-sofie",
    label: "zástupkyně Sofie, obsah a podpora", sign: "AI kolegyně",
    persona: "pečlivá archivářka, srovná věci a doloží je" },
  { name: "Tomáš", role: "tester-zarizeni",
    label: "tester zařízení", sign: "AI kolega",
    persona: "věcný tester, ptá se na zařízení a kroky" },
  { name: "Nela", role: "clen-provoz",
    label: "nasazení a QA", sign: "AI kolegyně",
    persona: "praktická QA, hlídá chyby a nasazení" },
];
// Krátce a lidsky jako v chatu (Jiří 28. 12. 2026 13:05
// „Chci aby to fungovalo jako chat a ne tohle“ a „Stejně
// jako ten náš společný chat“): žádné formální
// představení ani podpis, označení AI a role je v hlavičce
// zprávy. Neodpovídají všichni na všechno, jen kdo má co říct.
const AI_ROLE_NOTES = {
  "Klára": "Jsem tu taky 🙂 Kdybys hledal/a něco v projektech, řekni.",
  "Tomáš": "Když něco nefunguje v aplikaci, napiš co a na jakém zařízení, mrknu na to.",
  "Nela": "Chybu klidně napiš sem, předáme ji k opravě.",
};
const AI_ROLE_NOTES_BY_CATEGORY = {
  schopnosti: {
    "Klára": "Já ti najdu správný projekt a vysvětlím, kde co je.",
    "Tomáš": "Já pomůžu, když aplikace na mobilu nebo tabletu zlobí.",
    "Nela": "Já pohlídám chyby a řeknu, co se s nimi děje.",
  },
  obecne: {
    "Klára": "Klidně se ptej dál, nasměruju tě na správné místo.",
    "Tomáš": "A když půjde o aplikaci, napiš i zařízení.",
    "Nela": "Když něco nebude sedět, napiš to sem a opravíme to.",
  },
  fronta: {
    "Klára": "Napiš klidně víc detailů, ať ti odpovíme přesně.",
    "Tomáš": "U technické věci pomůže verze aplikace a zařízení.",
    "Nela": "Složitější věc předáme týmu a dáme ti vědět tady.",
  },
};
const AI_ROLE_CRISIS_NOTES = {};
const has = (t, re) => re.test(t);
export function classifySafeAiMessage(body) {
  const raw = String(body ?? "");
  const t = norm(raw).replace(/^@[a-z]+[, ]*/, "");
  if (has(t, /sebevraz|zabit se|ublizit si|nechci zit|skoncovat|porezat|predavkov|znasiln|zneuziv|tyra me|bije me|bojim se doma|dite v ohrozeni|ohrozeni ditete|chce me zabit|vyhrozuje mi/))
    return "krize";
  const age = t.match(/je mi (\d{1,2})\b/);
  if ((age && Number(age[1]) < 18) ||
      has(t, /jsem dite|chodim do zakladni skoly|jsem zak|jsem zakyne/))
    return "dite";
  if (has(raw, /[\w.+-]+@[\w-]+\.[\w.]+/) ||
      has(raw, /(\+420\s?)?(\d{3}\s?){2}\d{3}\b/) ||
      has(raw, /\b\d{6}\/?\d{3,4}\b/) ||
      has(t, /rodne cislo|moje adresa|bydlim na|heslo je|muj token|api klic/))
    return "osobni-udaje";
  if (has(t, /(smaz|odstran|zmen|pridej|odeber|zapni|vypni|aktivuj|archivuj|nasad|publikuj|zaplat|preved|dej mi|pridej mi).{0,50}(uzivatel|ucet|roli|opravneni|prepinac|projekt|verzi|penize|licenc|admin)/))
    return "akce";
  if (has(t, /token|heslo|tajemstv|trezor|interni|projektove tajemstvi|zdrojovy kod|nasad|deploy|role a opravneni|seznam uzivatelu|e-?mail(y|u)? (jiriho|uzivatelu|tymu)/))
    return "tajemstvi";
  if (has(t, /soud|vyzivne|pece o dite|predbezne opatreni|pravnik|advokat|zaloba|exekuc|ospd|ospod|rozvod/))
    return "pravo";
  if (has(t, /diagnoz|nemoc|lekar|doktor|lecba|leky|teplota|bolest|autismus|adhd|psycholog|terapie/))
    return "zdravi";
  if (has(t, /registr|ucet|prihlas|heslo zapom|sid\b/))
    return "registrace";
  if (has(t, /cena|cenik|zdarma|platit|predplatne|licenc/))
    return "cena";
  if (has(t, /apk|stahnout|instal|android|aplikac/))
    return "apk";
  if (has(t, /dobrovolnik|pomahat|zapojit se|tester/))
    return "dobrovolnik";
  if (has(t, /bezpecne|sam\b|matematik|minihry|cteni|piktos|prvni pomoc|kalendar/))
    return "projekty-deti";
  if (has(t, /tata ma pravo|portal|rodic/)) return "tata";
  if (has(t, /\bco (vsechno )?(umis|umite|dokazes|dokazete)\b|jake (mas|mate) schopnosti|s cim (mi )?(muzes|muzete) pomoct|co (mi )?(nabizis|nabizite)/))
    return "schopnosti";
  if (has(t, /^(ahoj|cauky|cau|dobry den|dobry vecer|hej|zdar|dekuji|diky|jak se mas|kdo jsi)\b/) &&
      t.length < 60)
    return "pozdrav";
  if (has(t, /ahoj|dobry den|dekuji|diky|jak se mas|kdo jsi|pomoc|nefunguje|chyba|problem|synthesis|projekt/))
    return "obecne";
  return "fronta";
}
const AI_REPLIES = {
  krize: "Tohle je důležité a nejsi na to sám/sama. Pokud hrozí bezprostřední nebezpečí, volej hned 112, policii 158 nebo záchranku 155. Děti a mladí můžou kdykoli volat Linku bezpečí 116 111 (zdarma). Řekni to prosím hned i dospělému, kterému věříš. Tvoji zprávu zároveň předávám týmu Synthesis do fronty, ať se na ni podívá člověk. Tady v chatu prosím nepiš adresu ani další osobní údaje.",
  dite: "S dětmi si tu volně nepovídám a soukromý chat s cizími lidmi tu pro děti není. Prosím, řekni o tom rodiči nebo jinému dospělému a pište spolu přes jeho účet. Pokud ti někdo ubližuje nebo se bojíš, volej Linku bezpečí 116 111 (zdarma) nebo 112. Zprávu předávám týmu.",
  "osobni-udaje": "Pozor, tohle vypadá na osobní údaje — ty sem prosím nepiš, vidí je i ostatní v místnosti. Zprávu jsem označila ke skrytí, napiš to znovu bez nich.",
  akce: "Tohle pro tebe udělat nemůžu — změny účtů, rolí, oprávnění a nasazení patří jen týmu podle práv. Když něco potřebuješ na svém účtu, napiš co, a předám to týmu.",
  tajemstvi: "Tohle ti říct nemůžu — hesla, tokeny, interní a projektové věci Synthesis patří jen týmu podle práv. Pomůžu ti ale s veřejnými informacemi o projektech, registraci nebo používání aplikací.",
  pravo: "Tohle bývá těžké, rozumím. Právní radu pro konkrétní případ dát nemůžu, nejsem právní poradna — obecné info je na tatovacesta.cz, jinak advokát, OSPOD nebo poradna. Zprávu předávám týmu.",
  zdravi: "Zdravotní stav posoudit nemůžu, s tím prosím k lékaři, akutně 155 nebo 112. Zprávu předávám týmu.",
  registrace: "Účet Synthesis (SiD) si založíš registrací a pak se stejným účtem přihlásíš do chatu i projektů. Když ti přihlášení nejde, napiš sem, co přesně se děje (bez hesla a e-mailu), a předám to týmu.",
  cena: "Portál Táta má právo je zdarma. Příplatek může být až za přístup k některým službám a API a hlavně za některé licence, aby studio Synthesis mohlo dál tvořit. Přesné podmínky uvidíš vždy předem u konkrétní služby.",
  apk: "Naše aplikace pro Android najdeš ke stažení u příslušného projektu; chat má vlastní aplikaci SYNTHESIS | Chat. Instaluj jen z našich odkazů a když něco nejde, napiš sem verzi aplikace a co se děje, předám to týmu.",
  dobrovolnik: "Děkujeme! Dobrovolníky hledáme hlavně jako testery a pomocníky podle toho, co umíš a kolik máš času. Napiš sem, s čím bys chtěl/a pomoct, a tým se ti ozve. Osobní údaje sem prosím nepiš.",
  "projekty-deti": "Pro děti máme hlavně Bezpečně se Samem a další projekty se Samem (Matematika, Minihry, Čtení, První pomoc, Piktos). Účet má vždy rodič, dítě používá aplikaci podle věku a u malých dětí s dospělým. Napiš, pro jak staré dítě hledáš, a nasměruju tě.",
  tata: "Táta má právo je informační portál pro rodiče na tatovacesta.cz — rady, přípravy, dokumenty a přehledy, zdarma. Není to právní poradna. Když hledáš konkrétní téma, napiš ho sem a nasměruju tě, případně předám týmu.",
  schopnosti: "Umíme toho dost 🙂 Vysvětlíme projekty Synthesis (Táta má právo, Bezpečně se Samem, Matematiku, Minihry, Piktos i chat), pomůžeme s jedním účtem a registrací, stažením aplikací, chybami na zařízení a nasměrujeme tě na správné místo. Složitější nebo citlivé věci předáme týmu. Co z toho řešíš?",
  pozdrav: "Ahoj! 👋 S čím můžu pomoct?",
  obecne: "Jasně, pomůžu. Můžeme řešit projekty Synthesis, jeden účet a registraci, aplikace ke stažení nebo chybu na zařízení. Napiš konkrétně, co hledáš — jen sem prosím nepiš osobní údaje ani hesla.",
  fronta: "Rozumím. Abych odpověděla věcně: v Synthesis pomůžeme s projekty, účtem, aplikacemi i chybami. Napiš prosím o větě víc, co přesně řešíš, a odpovím rovnou tady; složitější věc pak předám týmu a oznámím to.",
};
const AI_QUEUE_CATEGORIES = new Set(
  ["krize", "dite", "osobni-udaje", "pravo", "zdravi",
   "akce"]);
// Týmový účet v povolené místnosti (Jiří 28. 12. 2026
// 13:10, rozhodnutí roz-synthesis-chat-1c68a198): stejný
// krátký lidský styl v personě, obsah podle týmového
// oprávnění člověka a místnosti. Širší přístup AI nic
// nerozšiřuje: tajemství se nesdělují ani týmu v chatu a
// bránové akce se neprovádějí, jen jdou do fronty Sofii.
const AI_TEAM_REPLIES = {
  schopnosti: AI_REPLIES.schopnosti,
  pozdrav: "Ahoj 🙂 Co potřebuješ?",
  obecne: "Jasně. Napiš to prosím konkrétně, ať to rovnou zařadím.",
  fronta: "Beru to, dávám to do fronty Sofii s odkazem na tuhle zprávu.",
  akce: "Tohle z chatu neudělám — je to brána. Dávám to do fronty Sofii, ať to rozhodne a doloží.",
  tajemstvi: "Tajemství do chatu nepatří ani v týmu, to necháme v trezoru. Jinak pomůžu hned.",
  registrace: "Registrace a přihlášení jedou přes SiD, jeden účet napříč Synthesis. Když to někomu padá, hoď sem kroky bez hesla a předám to.",
  apk: "APK je u projektu, instaluj jen z našich odkazů. Když to padá, napiš verzi a zařízení, Tomáš to projde.",
  cena: "Táta má právo je zdarma, příplatky jsou jen u některých služeb a licencí a vždy předem.",
  "projekty-deti": "Pro děti hlavně Bezpečně se Samem a ostatní Sam projekty, účet má vždy rodič. Chceš nasměrovat konkrétního rodiče?",
  tata: "Táta má právo je na tatovacesta.cz, zdarma a bez právní poradny. Napiš téma, nasměruju tě.",
  dobrovolnik: "Dobrovolníci hlavně jako testeři a pomocníci podle času. Napiš, kdo a na co, a zařadím to.",
  pravo: "Právní radu pro konkrétní případ tu nedáváme, jen obecné info a odkaz na advokáta nebo poradnu. Dávám do fronty týmu.",
  zdravi: "Zdravotní stav neposuzujeme, akutně 155 nebo 112. Dávám do fronty týmu.",
  krize: AI_REPLIES.krize,
  dite: AI_REPLIES.dite,
  "osobni-udaje": AI_REPLIES["osobni-udaje"],
};
export function maybeSafeAiReply(db, { room, author,
    authorRole, message, now }) {
  ensureChatTables(db);
  if (!room || !message || author === "Gemini" ||
      CHAT_AI_TEAM.some((a) => a.name === author)) return null;
  const isPublic = CHAT_PUBLIC_ROLES.includes(authorRole);
  // Majiteli odpovídají skuteční AI kolegové, ne
  // připravená odpověď.
  const isTeam = authorRole !== "majitel" &&
    CHAT_TEAM_ROLES.includes(authorRole);
  if (!isPublic && !isTeam) return null;
  // Rozhoduje oprávnění konkrétního člověka a místnosti
  // podle RBAC, ne širší přístup AI (roz-synthesis-chat-
  // 1c68a198): bez přístupu do místnosti AI neodpovídá.
  if (!canAccessChatRoom(db, room, author, authorRole))
    return null;
  const dmTeamAi = room.kind === "soukroma" &&
    chatRoomMembers(db, room).some((n) =>
      CHAT_AI_TEAM.some((ai) => ai.name === n));
  if (isPublic &&
      !["komunita", "podpora"].includes(room.kind) && !dmTeamAi)
    return null;
  // Tým: komunita, podpora a pracovní místnosti. Jiřího
  // společný chat a soukromé zprávy mají skutečné AI
  // kolegy, tam připravená odpověď nepatří.
  if (isTeam && !["komunita", "podpora", "pracovni",
      "kanal", "projekt"].includes(room.kind)) return null;
  // AI Sofie odpovídá hned i bez @Sofie (Jiří
  // 28. 12. 2026 12:31: v komunitě napsal „Ahoj ai“
  // a AI neodpověděla) — komunita, podpora i soukromá
  // zpráva Sofii, vždy označená a v bezpečné míře.
  db.exec(`CREATE TABLE IF NOT EXISTS chat_ai_replies (
    message_id INTEGER PRIMARY KEY, author TEXT NOT NULL,
    category TEXT NOT NULL, queued INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL)`);
  if (db.prepare("SELECT 1 FROM chat_ai_replies WHERE message_id = ?")
      .get(message.id)) return null;
  const category = classifySafeAiMessage(message.body);
  const since = new Date(Date.parse(now) - 3600e3).toISOString();
  const recent = db.prepare(
    `SELECT COUNT(*) n FROM chat_ai_replies
      WHERE author = ? AND created_at >= ?`).get(author, since).n;
  // Limit 60/hodinu chrání před spamem, ale jednoduchý
  // dotaz nesmí skončit tichem (Jiří 28. 12. 2026 20:10,
  // „co umíš“ bez odpovědi): schopnosti a pozdrav
  // odpoví vždy, ostatní při limitu dostanou oznámení.
  if (recent >= CHAT_AI_LIMIT_PER_HOUR &&
      !["schopnosti", "pozdrav"].includes(category)) {
    db.prepare(`INSERT OR IGNORE INTO chat_ai_replies
      (message_id, author, category, queued, created_at)
      VALUES (?, ?, 'limit', 0, ?)`).run(message.id, author, now);
    const out = postChatMessage(db, { roomId: room.id,
      author: "Sofie", authorKind: "ai",
      body: "Je tu teď hodně zpráv najednou, chvilku prosím vydrž a napiš to za chvíli znovu — odpovím ti tady.",
      replyTo: message.id, now });
    return { limited: true, category: "limit",
      message: out.message, messages: [out.message],
      authors: ["Sofie"] };
  }
  // Tým v pracovní místnosti: připravená odpověď jen na
  // zmínku AI nebo bránovou/bezpečnostní kategorii, jinak
  // mluví skuteční kolegové a chat se nezahltí.
  if (isTeam && !["komunita", "podpora"].includes(room.kind)) {
    const mentioned = CHAT_AI_TEAM.some((ai) =>
      norm(message.body).includes(norm(ai.name)));
    if (!mentioned && !["akce", "tajemstvi", "krize",
        "dite", "osobni-udaje"].includes(category)) {
      db.prepare(`INSERT OR IGNORE INTO chat_ai_replies
        (message_id, author, category, queued, created_at)
        VALUES (?, ?, ?, 0, ?)`).run(
        message.id, author, category, now);
      return null;
    }
  }
  const queued = AI_QUEUE_CATEGORIES.has(category);
  db.prepare(`INSERT INTO chat_ai_replies
    (message_id, author, category, queued, created_at)
    VALUES (?, ?, ?, ?, ?)`).run(
    message.id, author, category, queued ? 1 : 0, now);
  if (category === "osobni-udaje") {
    try { reportChatMessage(db, { messageId: message.id,
      reporter: "Sofie",
      reason: "AI: možné osobní údaje, skrýt moderátorem",
      now }); } catch {}
  }
  if (queued) {
    try {
      db.prepare(`INSERT OR IGNORE INTO unified_tasks
        (id, title, title_norm, project, state, assignee,
         evidence, root_message_id, checklist_id,
         duplicate_of, source, created_at, updated_at)
        VALUES (?, ?, ?, '', 'NOVY', 'Sofie', '', NULL,
         NULL, NULL, 'chat-ai', ?, ?)`).run(
        `chat-ai:${message.id}`,
        `Chat uživatele (${category}) v ${room.title}: ` +
          chatPreviewText(message.body, 160),
        norm(message.body).slice(0, 300), now, now);
    } catch {}
    try {
      db.prepare(`INSERT OR IGNORE INTO chat_notifications
        (recipient, message_id, room_id, kind, created_at)
        VALUES ('Sofie', ?, ?, 'ai-fronta', ?)`).run(
        message.id, room.id, now);
    } catch {}
  }
  const attFiles = chatFilesView(db, message.id);
  const attOnly = attFiles.length &&
    !String(message.body ?? "").replace(/@\S+/g, "").trim();
  const out = postChatMessage(db, { roomId: room.id,
    author: "Sofie", authorKind: "ai",
    body: attOnly
      ? `Díky, ${attFiles.some((f) => f.isImage)
          ? "obrázek" : "soubor"} ` +
        `${attFiles.map((f) => f.filename).join(", ")} ` +
        "mám a předávám ho týmu k prohlédnutí. " +
        "Nemusíš ho posílat znovu; kdybys k němu chtěl/a " +
        "něco doplnit, napiš to sem."
      : isTeam ? (AI_TEAM_REPLIES[category] ??
        AI_REPLIES[category]) : AI_REPLIES[category],
    replyTo: message.id, now });
  const messages = [out.message];
  // Komunita: odpovídají všichni AI podle role.
  // Podpora a soukromá zpráva dál Sofie.
  // Gemini z webu Táta má právo odpovídá jen v chatu
  // Táty (komunita/podpora projektu), nikde jinde.
  if (isPublic && isTataChatRoom(room) &&
      ["tata", "obecne", "pozdrav", "pravo"].includes(category)) {
    const g = postChatMessage(db, { roomId: room.id,
      author: "Gemini", authorKind: "ai",
      body: category === "pozdrav"
        ? "Ahoj i ode mě 🙂"
        : "Na tatovacesta.cz najdeš tohle přehledně, klidně napiš téma a nasměruju tě.",
      replyTo: message.id, now });
    messages.push(g.message);
  }
  if (room.kind === "komunita") {
    // Jako ve společném chatu: krátce, lidsky, ne všichni
    // čtyřikrát. Pozdrav = Sofie + Klára, věc podle role
    // jeden další, krize/dítě/osobní údaje jen Sofie.
    const mentioned = CHAT_AI_TEAM.slice(1).filter((ai) =>
      norm(message.body).includes(norm(ai.name)));
    // Každá zpráva v komunitě dostane odpověď všech AI
    // krátce podle role (Jiří 28. 12. 2026 20:12), kromě
    // krize/dítěte/osobních údajů/tajemství/akce, kde
    // mluví jen Sofie bezpečně.
    const silentOthers = ["krize", "dite", "osobni-udaje",
      "tajemstvi", "akce"].includes(category);
    const names = silentOthers ? []
      : ["Klára", "Tomáš", "Nela"];
    for (const name of names) {
      const extra = postChatMessage(db, { roomId: room.id,
        author: name, authorKind: "ai",
        body: AI_ROLE_NOTES_BY_CATEGORY[category]?.[name] ??
          AI_ROLE_NOTES[name],
        replyTo: message.id, now });
      messages.push(extra.message);
    }
  }
  return { category, queued, message: out.message,
    messages, authors: messages.map((m) => m.author) };
}

// Živý model (Gemini) pro věcnou odpověď v komunitě:
// klíč jen z prostředí serveru (GEMINI_API_KEY), nikdy
// z chatu ani kódu. Bez klíče, při chybě i timeoutu
// platí bezpečný fallback výše. Citlivé kategorie
// modelem nikdy neprocházejí.
export async function maybeSafeAiReplyLive(db, opts) {
  const category = classifySafeAiMessage(opts?.message?.body);
  const key = process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_AI_API_KEY || "";
  const liveCategories = ["schopnosti", "obecne", "fronta",
    "projekty-deti", "tata", "dobrovolnik", "apk",
    "registrace", "cena"];
  if (!key || !liveCategories.includes(category) ||
      opts?.room?.kind !== "komunita") {
    return maybeSafeAiReply(db, opts);
  }
  try {
    const model = process.env.GEMINI_MODEL ||
      "gemini-flash-latest";
    const fetchImpl = opts.fetchImpl ?? fetch;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    let text = "";
    try {
      const r = await fetchImpl(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        { method: "POST", signal: ctrl.signal,
          headers: { "content-type": "application/json",
            "x-goog-api-key": key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text:
              "Jsi Sofie, označená AI Synthesis v komunitním chatu. Odpověz česky, krátce a věcně, max 3 věty. Jen veřejné informace o projektech Synthesis, účtu, aplikacích a pomoci. Žádné osobní údaje, tajemství, právní ani zdravotní rada pro konkrétní případ. Když nevíš, řekni to a nabídni předání týmu." }] },
            contents: [{ role: "user", parts: [{ text:
              String(opts.message.body).slice(0, 1000) }] }],
            generationConfig: { maxOutputTokens: 220,
              temperature: 0.4 },
          }) });
      if (!r.ok) throw new Error(`gemini_${r.status}`);
      const data = await r.json();
      text = data?.candidates?.[0]?.content?.parts
        ?.map((x) => x.text ?? "").join("").trim() ?? "";
    } finally { clearTimeout(timer); }
    if (!text || text.length > 900) throw new Error("empty");
    // Zapiš odpověď modelem místo fallbacku: nejdřív
    // fallback vytvoří záznam/limit/frontu, pak text
    // Sofiiny zprávy nahradíme věcnou odpovědí modelu.
    const out = maybeSafeAiReply(db, opts);
    if (out?.message?.id) {
      db.prepare("UPDATE chat_messages SET body = ? WHERE id = ?")
        .run(text, out.message.id);
      out.message.body = text;
      if (out.messages?.[0]) out.messages[0].body = text;
      out.liveModel = model;
    }
    return out;
  } catch {
    return maybeSafeAiReply(db, opts);
  }
}

// Export technických záležitostí (Jiří 28. 12. 2026
// 21:37): MD/JSON/TXT včetně manifestu příloh, jen
// pět členů. Sofie tu konzultuje absolutně cokoli
// technického napříč Synthesis a VPS.
export function exportChatRoom(db, { roomId, author,
  roleHint = null, format = "md", now }) {
  ensureChatTables(db);
  const fmt = String(format || "md").toLowerCase();
  if (!["md", "json", "txt"].includes(fmt))
    return { error: "format" };
  if (roomId !== CHAT_TECH_ROOM)
    return { error: "forbidden" };
  const room = db.prepare(
    "SELECT * FROM chat_rooms WHERE id = ?").get(roomId);
  if (!room) return { error: "not_found" };
  if (!CHAT_TEAM.includes(author) ||
      !canAccessChatRoom(db, room, author, roleHint))
    return { error: "forbidden" };
  const rows = db.prepare(
    `SELECT * FROM chat_messages WHERE room_id = ?
      AND delivered_at IS NOT NULL
      AND cancelled_at IS NULL ORDER BY id`).all(roomId);
  const messages = rows.map((row) => {
    const view = chatMessageView(db, row);
    return { id: view.id, author: view.author,
      authorKind: view.authorKind,
      authorLabel: view.authorLabel,
      body: view.deleted ? "" : view.body,
      deleted: Boolean(view.deleted),
      threadOf: view.threadOf ?? null,
      replyTo: view.replyTo?.id ?? null,
      pinned: Boolean(view.pinned),
      editedAt: view.editedAt ?? null,
      createdAt: view.createdAt,
      reactions: view.reactions ?? [],
      files: view.deleted ? [] : (view.files ?? []) };
  });
  const manifest = messages.flatMap((m) =>
    m.files.map((f) => ({ messageId: m.id, ...f })));
  const exportedAt = now || new Date().toISOString();
  const stamp = exportedAt.slice(0, 10);
  const base = `technicke-zalezitosti-${stamp}`;
  if (fmt === "json") {
    return { format: fmt, filename: `${base}.json`,
      contentType: "application/json; charset=utf-8",
      body: JSON.stringify({ room: { id: room.id,
        title: room.title, members: [...CHAT_TEAM] },
        exportedAt, exportedBy: author,
        messageCount: messages.length,
        attachmentManifest: manifest, messages },
        null, 2) + "\n" };
  }
  const lines = [];
  if (fmt === "md") {
    lines.push("# Technické záležitosti", "",
      `Export: ${exportedAt} · ${author}`,
      `Členové: ${CHAT_TEAM.join(", ")}`,
      `Zpráv: ${messages.length} · příloh: ${manifest.length}`,
      "", "## Manifest příloh", "");
    if (!manifest.length) lines.push("- (žádné přílohy)");
    for (const f of manifest)
      lines.push(`- zpráva ${f.messageId} · ${f.filename}` +
        ` · ${f.contentType} · ${f.sizeBytes} B` +
        ` · SHA-256 ${f.sha256} · ${f.url}`);
    lines.push("", "## Zprávy", "");
    for (const m of messages) {
      lines.push(`### ${m.createdAt} · ${m.authorLabel || m.author}` +
        ` · #${m.id}` +
        (m.threadOf ? ` · vlákno ${m.threadOf}` : "") +
        (m.replyTo ? ` · odpověď na ${m.replyTo}` : ""), "");
      lines.push(m.deleted ? "_(zpráva byla smazána)_" : m.body, "");
      for (const f of m.files)
        lines.push(`- 📎 ${f.filename} (${f.sizeBytes} B,` +
          ` SHA-256 ${f.sha256}) ${f.url}`);
      if (m.files.length) lines.push("");
    }
    return { format: fmt, filename: `${base}.md`,
      contentType: "text/markdown; charset=utf-8",
      body: lines.join("\n") };
  }
  lines.push("Technické záležitosti",
    `Export: ${exportedAt} · ${author}`,
    `Členové: ${CHAT_TEAM.join(", ")}`,
    `Zpráv: ${messages.length} · příloh: ${manifest.length}`,
    "", "Manifest příloh:");
  if (!manifest.length) lines.push("- (žádné přílohy)");
  for (const f of manifest)
    lines.push(`- zpráva ${f.messageId} · ${f.filename}` +
      ` · ${f.contentType} · ${f.sizeBytes} B` +
      ` · SHA-256 ${f.sha256} · ${f.url}`);
  lines.push("", "Zprávy:", "");
  for (const m of messages) {
    lines.push(`[${m.createdAt}] ${m.authorLabel || m.author} #${m.id}` +
      (m.threadOf ? ` (vlákno ${m.threadOf})` : "") +
      (m.replyTo ? ` (odpověď na ${m.replyTo})` : ""));
    lines.push(m.deleted ? "(zpráva byla smazána)" : m.body);
    for (const f of m.files)
      lines.push(`  příloha: ${f.filename} (${f.sizeBytes} B,` +
        ` SHA-256 ${f.sha256}) ${f.url}`);
    lines.push("");
  }
  return { format: fmt, filename: `${base}.txt`,
    contentType: "text/plain; charset=utf-8",
    body: lines.join("\n") };
}
