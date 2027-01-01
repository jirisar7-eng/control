// Jednotný registr úkolů Synthesis (1.20.76, Jiří
// 25. 12. 2026 12:30–12:31): jeden úkol = jeden záznam
// s jedním ID napříč checklistem, schránkou, Wiki Hotovo
// a statistikami. Stavy jen NOVÝ, PŘEVZATÝ, ČEKÁ brána,
// HOTOVO s důkazem, ARCHIV duplicity. Lojza je jen
// dispečer nad registrem, nevytváří kopie zpráv; schránka
// ukazuje vlákno úkolu, ne nové úkoly z každé zprávy.
// Duplicitní Lojzovy kopie se archivují s odkazem na
// originál, nic se nemaže.
import { deriveMailboxThreads, effectiveMessageType }
  from "./agent-messages.mjs";
import { structuredWaiting, evidenceOf }
  from "./motor-fields.mjs";
import { isGateTask } from "./mailbox-automat.mjs";

// Jeden zdroj pravdy pro bránu (audit Lojzy 29. 12. 2026):
// dřív syncUnifiedRegistry bez parametru bral isGate=false,
// Lojza širší pravidlo, takže se CEKA_BRANA mezi pohledy
// překlápělo (živě 93 vs 105 v téže minutě). Brány jsou
// výchozí otevřené; zavírá se jen konkrétní operace níže.
const GATE_EXTRA_RE =
  /peniz|platb|faktur|citliv.*prepinac|prepinac.*citliv|smaz|mazani dat|tajemstv|zmena roli|zmena opravneni|role\/opravneni|bezpecnostni nalez|kriticka zranitelnost|smazat.*token|token.*smaz/i;
export function isGateTaskText(text) {
  return isGateTask(text) || GATE_EXTRA_RE.test(norm(text));
}

export const UNIFIED_STATES = ["NOVY", "PREVZATY",
  "CEKA_BRANA", "HOTOVO", "ARCHIV"];
export const UNIFIED_STATE_LABELS = {
  NOVY: "NOVÝ", PREVZATY: "PŘEVZATÝ",
  CEKA_BRANA: "ČEKÁ brána", HOTOVO: "HOTOVO s důkazem",
  ARCHIV: "ARCHIV duplicity",
};
const norm = (s) => String(s ?? "").normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/\s+/g, " ").trim();
// Předpona jen jednou: opakované Lojzovy/ZADÁNÍ předpony
// se při normalizaci strhávají všechny.
const PREFIX_RE = new RegExp(
  "^(?:zadani od lojzy|zadani|lojza:\\s*ceka brana|" +
  "lojza pripomina|lojza eskaluje|lojza|" +
  "vysledek|bloker|prevzeti|info)\\s*(?:[:—–-]|\\bid\\b)?\\s*",
  "i");
export function stripTaskPrefixes(title) {
  let t = String(title ?? "").trim();
  const re = new RegExp(
    "^(?:zad[aá]n[ií] od lojzy|zad[aá]n[ií]|" +
    "lojza:\\s*[cč]ek[aá] br[aá]na|lojza p[rř]ipom[ií]n[aá]|" +
    "lojza eskaluje|lojza|v[yý]sledek|blok[eé]r|" +
    "p[rř]evzet[ií]|info)\\s*(?:[:—–-]|\\bid\\b)?\\s*",
    "i");
  for (let i = 0; i < 10; i++) {
    const m = t.match(re);
    if (!m || m[0].length >= t.length) break;
    t = t.slice(m[0].length).trim();
    if (!t) break;
  }
  return t;
}
export function normTaskTitle(title) {
  return norm(stripTaskPrefixes(title))
    .replace(/^(?:id\s*)?\d{1,9}\s*[:—–-]?\s*/, "")
    .replace(/[.!?]+$/, "").trim();
}
export function isLojzaCopy(row) {
  return String(row?.sender_actor ?? "") === "agent:lojza" ||
    /^(?:zadani od lojzy|lojza[:\s])/i.test(
      norm(row?.subject ?? ""));
}

const ensuredDbs = new WeakSet();
export function ensureUnifiedTables(db) {
  if (ensuredDbs.has(db)) return;
  ensuredDbs.add(db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS unified_tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      title_norm TEXT NOT NULL DEFAULT '',
      project TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT 'NOVY',
      assignee TEXT NOT NULL DEFAULT '',
      evidence TEXT NOT NULL DEFAULT '',
      root_message_id INTEGER,
      checklist_id INTEGER,
      duplicate_of TEXT,
      source TEXT NOT NULL DEFAULT 'schranka',
      completed_by TEXT NOT NULL DEFAULT '',
      completed_at TEXT,
      taken_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_unified_state
      ON unified_tasks(state, assignee);
    CREATE INDEX IF NOT EXISTS idx_unified_norm
      ON unified_tasks(title_norm, project);
    CREATE TABLE IF NOT EXISTS unified_task_links (
      task_id TEXT NOT NULL, kind TEXT NOT NULL,
      ref TEXT NOT NULL,
      PRIMARY KEY (task_id, kind, ref));
    CREATE INDEX IF NOT EXISTS idx_unified_links_ref
      ON unified_task_links(kind, ref);
    CREATE TABLE IF NOT EXISTS unified_sync_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      fingerprint TEXT NOT NULL DEFAULT '',
      stats_json TEXT NOT NULL DEFAULT '{}',
      synced_at TEXT);
  `);
  // Statistiky z registru (1.21.1): kdo a kdy úkol
  // převzal a dokončil; starší DB sloupce doplní.
  try {
    const ucols = db.prepare(
      "PRAGMA table_info(unified_tasks)").all()
      .map((r) => r.name);
    if (!ucols.includes("completed_by")) db.exec(
      "ALTER TABLE unified_tasks ADD COLUMN " +
      "completed_by TEXT NOT NULL DEFAULT ''");
    if (!ucols.includes("completed_at")) db.exec(
      "ALTER TABLE unified_tasks ADD COLUMN completed_at TEXT");
    if (!ucols.includes("taken_at")) db.exec(
      "ALTER TABLE unified_tasks ADD COLUMN taken_at TEXT");
    // Strukturované čekání a evidence (1.22.0).
    for (const [col, ddl] of [
        ["waiting_on", "TEXT"], ["gate_owner", "TEXT"],
        ["blocked_reason", "TEXT"], ["due_at", "TEXT"],
        ["evidence_level", "TEXT NOT NULL DEFAULT 'none'"],
        ["result_message_ids", "TEXT NOT NULL DEFAULT '[]'"],
        ["verified_by", "TEXT"], ["verified_at", "TEXT"],
        ["parent_task_id", "TEXT"]]) {
      if (!ucols.includes(col)) db.exec(
        `ALTER TABLE unified_tasks ADD COLUMN ${col} ${ddl}`);
    }
  } catch { /* tabulka vznikla výše */ }
  // Výkon schránky (1.20.76): indexy pro výpisy, vlákna,
  // role a stavy; bez nich OR dotazy skenují celou tabulku
  // včetně těl zpráv a auth čeká za Lojzovým během.
  try {
    const cols = db.prepare(
      "PRAGMA table_info(agent_messages)").all()
      .map((r) => r.name);
    if (cols.length) {
      if (!cols.includes("duplicate_of_id")) {
        db.exec("ALTER TABLE agent_messages ADD COLUMN " +
          "duplicate_of_id INTEGER");
      }
      if (!cols.includes("archived_at")) {
        db.exec("ALTER TABLE agent_messages ADD COLUMN " +
          "archived_at TEXT");
      }
      // Tvrdá idempotence Lojzy (1.20.76): unikátní klíč
      // původního úkolu přímo v DB. Opakované odeslání
      // téhož zadání/připomínky/Wiki nálezu DB odmítne,
      // i kdyby běželo víc procesů nebo starý kód.
      if (!cols.includes("lojza_dedup_key")) {
        db.exec("ALTER TABLE agent_messages ADD COLUMN " +
          "lojza_dedup_key TEXT");
      }
      db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS
        idx_msg_lojza_dedup ON agent_messages(lojza_dedup_key)
        WHERE lojza_dedup_key IS NOT NULL`);
      db.exec(`
        CREATE INDEX IF NOT EXISTS idx_msg_recipient_id
          ON agent_messages(recipient_token_id, id DESC);
        CREATE INDEX IF NOT EXISTS idx_msg_sender_id
          ON agent_messages(sender_token_id, id DESC);
        CREATE INDEX IF NOT EXISTS idx_msg_thread
          ON agent_messages(thread_id, id);
        CREATE INDEX IF NOT EXISTS idx_msg_parent
          ON agent_messages(parent_id, id);
        CREATE INDEX IF NOT EXISTS idx_msg_role
          ON agent_messages(recipient_role, id DESC);
        CREATE INDEX IF NOT EXISTS idx_msg_type_state
          ON agent_messages(msg_type, task_status, id DESC);
        CREATE INDEX IF NOT EXISTS idx_msg_activity
          ON agent_messages(last_activity_at DESC, id DESC);
        CREATE INDEX IF NOT EXISTS idx_msg_subject_id
          ON agent_messages(recipient_subject_id, id DESC);
      `);
    }
  } catch { /* tabulka ještě neexistuje */ }
  try {
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_lojza_assign_state
        ON lojza_assignments(state, assignee);
      CREATE INDEX IF NOT EXISTS idx_mail_sends_token
        ON agent_mail_sends(token_id, sent_at);
    `);
  } catch { /* tabulky vzniknou později */ }
}

// Lehký výběr zpráv pro registr/statistiky: bez celých těl
// (jen začátek pro typ/odkaz), přílohy nikdy.
export const LIGHT_MESSAGE_COLUMNS =
  "id, sender_token_id, sender_actor, recipient_token_id, " +
  "recipient_subject_id, recipient_role, product_id, " +
  "subject, substr(body,1,400) AS body, priority, status, " +
  "expires_at, created_at, delivered_at, read_at, " +
  "answered_at, closed_at, substr(reply_body,1,400) AS reply_body, thread_id, " +
  "parent_id, msg_type, task_status, ack_at, " +
  "last_activity_at, assignee_actor, kind, " +
  "duplicate_of_id, archived_at, lojza_dedup_key, " +
  "waiting_on, gate_owner, blocked_reason, due_at, " +
  "next_step, approved_by, approved_at, handoff_json";
export function lightMessages(db, { limit = null } = {}) {
  ensureUnifiedTables(db);
  // Bez stropu (1.20.76): dřívější LIMIT 10000 ASC
  // oslepil registr i deduplikaci nad 10 000 zpráv —
  // nové originály i Lojzovy kopie za limitem registr
  // vůbec neviděl (produkce 25. 12. 2026, watermark
  // přes 11 000). Lehké sloupce bez těl výkon drží.
  if (limit == null) {
    return db.prepare(
      `SELECT ${LIGHT_MESSAGE_COLUMNS} FROM agent_messages
        ORDER BY id ASC`).all();
  }
  return db.prepare(
    `SELECT ${LIGHT_MESSAGE_COLUMNS} FROM agent_messages
      ORDER BY id ASC LIMIT ?`).all(limit);
}

function stateOfThread(t, gate, hasChildren = false) {
  // Rodič s řezy (1.22.0, nález 13783): samotný výsledek
  // rodiče neuzavře, když kořen dál běží/čeká — každý
  // řez má vlastní výsledek navázaný na rodiče a rodič
  // se uzavře až výslovným terminálním stavem.
  if (["hotovo", "overeno", "uzavreno"].includes(t.state)) {
    return "HOTOVO";
  }
  // Výsledek uzavře běžný úkol; rodič s dětskými řezy
  // (parent_id) nebo výslovně běžící kořen zůstává
  // otevřený do terminálního stavu (nález 13783).
  const rootRunning = ["pracuje", "prijato"]
    .includes(t.root?.task_status);
  if (t.hasResult && !hasChildren && !rootRunning) {
    return "HOTOVO";
  }
  if (t.hasResult && t.state === "ceka_na_sofii") {
    return "CEKA_BRANA";
  }
  if (t.state === "zruseno") return "ARCHIV";
  if (gate || t.state === "bloker" ||
      t.state === "ceka_na_sofii") return "CEKA_BRANA";
  if (["pracuje", "prijato"].includes(t.state) || t.takenBy) {
    return "PREVZATY";
  }
  return "NOVY";
}

// Synchronizace registru ze schránky a checklistu.
// Idempotentní, nic nemaže; duplicity (Lojzovy kopie a
// stejný normalizovaný název v projektu) archivuje
// s odkazem na originál.
const syncCache = new WeakMap();
export function syncFingerprint(db) {
  // Silný otisk zdrojů (1.22.76): počet, max id,
  // aktivita i součty délek stavových polí, aby i
  // úprava existující zprávy/položky bez nové zprávy
  // synchronizaci znovu spustila. Dotaz je indexovaný
  // agregát, řádově levnější než plná synchronizace.
  try {
    const m = db.prepare(`SELECT COUNT(*) c, MAX(id) mx,
      MAX(last_activity_at) la,
      COALESCE(SUM(length(status)),0) ss,
      COALESCE(SUM(length(COALESCE(task_status,''))),0) st,
      COALESCE(SUM(length(subject)),0) sj,
      COALESCE(SUM(CASE WHEN closed_at IS NULL
        THEN 0 ELSE 1 END),0) cl,
      COALESCE(SUM(CASE WHEN duplicate_of_id IS NULL
        THEN 0 ELSE 1 END),0) du
      FROM agent_messages`).get();
    const q = db.prepare(`SELECT COUNT(*) c,
      MAX(updated_at) u,
      COALESCE(SUM(length(status)),0) ss,
      COALESCE(SUM(length(COALESCE(evidence,''))),0) se,
      COALESCE(SUM(length(title)),0) st
      FROM task_queue`).get();
    return `${m.c}:${m.mx}:${m.la}:${m.ss}:${m.st}:` +
      `${m.sj}:${m.cl}:${m.du}|${q.c}:${q.u}:${q.ss}:` +
      `${q.se}:${q.st}`;
  } catch { return null; }
}
export function syncUnifiedRegistry(db, nowIso, {
  isGate = isGateTaskText, cacheMs = 0, force = false,
  fingerprint = undefined,
} = {}) {
  ensureUnifiedTables(db);
  // Inkrementální synchronizace (1.22.76, rollbacky
  // 1.22.74/75, CPU saturace i na 1.22.71): když se
  // zdroje od poslední synchronizace nezměnily, plný
  // přepočet přes ~17,5 tis. zpráv se vůbec nespustí
  // — pro čtecí pohledy i tick Lojzy. Dřív tick každou
  // minutu synchronizoval celý registr a přepisoval
  // všechny řádky (updated_at), což saturovalo jediný
  // event loop a healthz čekal >10 s. cacheMs dál
  // omezuje stáří pro čtecí pohledy, otisk rozhoduje
  // vždy; force synchronizaci vynutí.
  const fp = force ? null :
    (fingerprint !== undefined ? fingerprint
      : syncFingerprint(db));
  const hit = syncCache.get(db);
  if (fp && hit && hit.fp === fp) {
    return { ...hit.stats, cached: true, skipped: true };
  }
  // Otisk uložený v DB (1.22.76): synchronizaci mohl
  // udělat worker v jiném vlákně; hlavní proces pak
  // plný přepočet přeskočí stejně jako vlastní cache.
  if (fp) {
    try {
      const stored = db.prepare(
        "SELECT fingerprint, stats_json " +
        "FROM unified_sync_state WHERE id = 1").get();
      if (stored && stored.fingerprint === fp) {
        const stats = JSON.parse(stored.stats_json || "{}");
        syncCache.set(db, { fp, at: Date.now(), stats });
        return { ...stats, cached: true, skipped: true };
      }
    } catch { /* tabulka vznikne v ensure */ }
  }
  const stats = syncUnifiedRegistryInner(db, nowIso, isGate);
  const fpAfter = syncFingerprint(db);
  if (fpAfter) {
    syncCache.set(db, { fp: fpAfter, at: Date.now(), stats });
    try {
      db.prepare(`INSERT INTO unified_sync_state
        (id, fingerprint, stats_json, synced_at)
        VALUES (1, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          fingerprint=excluded.fingerprint,
          stats_json=excluded.stats_json,
          synced_at=excluded.synced_at`)
        .run(fpAfter, JSON.stringify(stats), nowIso);
    } catch { /* stav je jen optimalizace */ }
  }
  return stats;
}

// Potřebuje registr synchronizaci? (otisk zdrojů se
// liší od poslední synchronizace v paměti i DB)
export function registrySyncNeeded(db, fingerprint) {
  ensureUnifiedTables(db);
  const fp = fingerprint !== undefined ? fingerprint
    : syncFingerprint(db);
  if (!fp) return true;
  const hit = syncCache.get(db);
  if (hit && hit.fp === fp) return false;
  try {
    const stored = db.prepare(
      "SELECT fingerprint FROM unified_sync_state " +
      "WHERE id = 1").get();
    return !stored || stored.fingerprint !== fp;
  } catch { return true; }
}

// Synchronizace mimo event loop (1.22.76): worker
// vlákno s vlastním DB spojením, hlavní proces a
// healthz neblokuje. Jen pro souborovou DB; pro
// :memory: vrací null a volající synchronizuje sám.
export async function syncUnifiedRegistryInWorker(
    dbPath, nowIso) {
  if (!dbPath || dbPath === ":memory:") return null;
  const { Worker } = await import("node:worker_threads");
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => {
      if (!done) { done = true; resolve(v); }
    };
    try {
      const worker = new Worker(
        new URL("./registry-sync-worker.mjs",
          import.meta.url),
        { workerData: { dbPath, nowIso } });
      const timer = setTimeout(() => {
        worker.terminate().catch(() => {});
        finish(null);
      }, 120_000);
      timer.unref?.();
      worker.once("message", (msg) => {
        clearTimeout(timer);
        finish(msg?.ok ? msg.stats : null);
      });
      worker.once("error", () => {
        clearTimeout(timer);
        finish(null);
      });
    } catch { finish(null); }
  });
}
function syncUnifiedRegistryInner(db, nowIso, isGate) {
  const rows = lightMessages(db);
  const derived = deriveMailboxThreads(rows);
  const queue = (() => { try {
    return db.prepare(
      "SELECT * FROM task_queue ORDER BY position ASC").all();
  } catch { return []; } })();
  const upsert = db.prepare(`
    INSERT INTO unified_tasks
      (id, title, title_norm, project, state, assignee,
       evidence, root_message_id, checklist_id,
       duplicate_of, source, completed_by, completed_at,
       taken_at, created_at, updated_at, waiting_on,
       gate_owner, blocked_reason, due_at, evidence_level,
       result_message_ids, verified_by, verified_at,
       parent_task_id)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET
      title=excluded.title, title_norm=excluded.title_norm,
      project=excluded.project, state=excluded.state,
      assignee=CASE WHEN excluded.assignee=''
        THEN unified_tasks.assignee ELSE excluded.assignee END,
      -- Skutečná evidence (backfill/checklist) se
      -- syncem nemaže, vymyšlená ano (hasRealEvidence).
      evidence=CASE WHEN excluded.evidence<>''
          THEN excluded.evidence
        WHEN (lower(trim(unified_tasks.evidence)) IN
          ('checklist','doložený výsledek','hotovo',
           'uzavřeno')
        OR unified_tasks.evidence
          LIKE 'uzavřeno ve vlákně%') THEN ''
        ELSE unified_tasks.evidence END,
      root_message_id=COALESCE(excluded.root_message_id,
        unified_tasks.root_message_id),
      checklist_id=COALESCE(excluded.checklist_id,
        unified_tasks.checklist_id),
      duplicate_of=excluded.duplicate_of,
      completed_by=CASE WHEN excluded.completed_by<>''
          THEN excluded.completed_by
        WHEN (lower(trim(unified_tasks.evidence)) IN
          ('checklist','doložený výsledek','hotovo',
           'uzavřeno')
        OR unified_tasks.evidence
          LIKE 'uzavřeno ve vlákně%') THEN ''
        ELSE unified_tasks.completed_by END,
      completed_at=CASE
        WHEN excluded.completed_at IS NOT NULL
          THEN excluded.completed_at
        WHEN (lower(trim(unified_tasks.evidence)) IN
          ('checklist','doložený výsledek','hotovo',
           'uzavřeno')
        OR unified_tasks.evidence
          LIKE 'uzavřeno ve vlákně%') THEN NULL
        ELSE unified_tasks.completed_at END,
      taken_at=COALESCE(unified_tasks.taken_at,
        excluded.taken_at),
      waiting_on=excluded.waiting_on,
      gate_owner=excluded.gate_owner,
      blocked_reason=excluded.blocked_reason,
      due_at=excluded.due_at,
      evidence_level=excluded.evidence_level,
      result_message_ids=excluded.result_message_ids,
      verified_by=excluded.verified_by,
      verified_at=excluded.verified_at,
      parent_task_id=COALESCE(excluded.parent_task_id,
        unified_tasks.parent_task_id),
      updated_at=excluded.updated_at`);
  const link = db.prepare(`
    INSERT OR IGNORE INTO unified_task_links
      (task_id, kind, ref) VALUES (?,?,?)`);
  const canonicalByNorm = new Map();
  const canonicalByTitle = new Map();
  const stats = { total: 0, duplicates: 0, linked: 0,
    staleArchived: 0, written: 0, unchanged: 0 };
  // Zápis jen změněných řádků (1.22.76): dřív každý
  // běh přepsal všech ~3900 řádků registru včetně
  // indexů a updated_at, WAL a checkpoint pak
  // blokovaly event loop. Nezměněný řádek se
  // nezapisuje; zachovávací CASE pravidla upsertu
  // (evidence/assignee/COALESCE) se v porovnání
  // berou jako rovnost, vymyšlená evidence se dál
  // maže skutečným zápisem.
  const existingById = new Map();
  try {
    for (const r of db.prepare(
        "SELECT * FROM unified_tasks").all()) {
      existingById.set(r.id, r);
    }
  } catch { /* čerstvá tabulka */ }
  const FABRICATED = new Set(["checklist",
    "doložený výsledek", "hotovo", "uzavřeno"]);
  const isFabricated = (v) => {
    const t = String(v ?? "").trim().toLowerCase();
    return FABRICATED.has(t) ||
      t.startsWith("uzavřeno ve vlákně");
  };
  const eq = (a, b) => (a ?? null) === (b ?? null) ||
    String(a ?? "") === String(b ?? "");
  // Krátká write transakce (1.22.77): výpočet přes
  // celé vlákno/checklist běží v paměti bez zámku DB
  // a zápisy se jen řadí do fronty; BEGIN IMMEDIATE
  // drží zámek až na samotné provedení změn (milisekundy).
  // Dřív transakce držela zámek přes celé smyčky
  // (~3900 link INSERT OR IGNORE i beze změny) a
  // souběžné zápisy hlavního procesu (chat presence,
  // seed místností) padaly na SQLITE_BUSY = HTTP 500
  // chat-rooms/chat-check na 1.22.76.
  const writes = [];
  const existingLinks = new Set();
  try {
    for (const r of db.prepare(
        "SELECT task_id, kind, ref FROM " +
        "unified_task_links").all()) {
      existingLinks.add(
        `${r.task_id}|${r.kind}|${r.ref}`);
    }
  } catch { /* čerstvá tabulka */ }
  const linkIfMissing = (taskId, kind, ref) => {
    const key = `${taskId}|${kind}|${ref}`;
    if (existingLinks.has(key)) return;
    existingLinks.add(key);
    writes.push(() => link.run(taskId, kind, ref));
  };
  const upsertIfChanged = (...a) => {
    const ex = existingById.get(a[0]);
    if (ex) {
      const preserved = (computed, current) =>
        computed === "" || computed == null
          ? !isFabricated(current) : eq(computed, current);
      const same =
        eq(a[1], ex.title) && eq(a[2], ex.title_norm) &&
        eq(a[3], ex.project) && eq(a[4], ex.state) &&
        preserved(a[5], ex.assignee) &&
        preserved(a[6], ex.evidence) &&
        (a[7] == null || eq(a[7], ex.root_message_id)) &&
        (a[8] == null || eq(a[8], ex.checklist_id)) &&
        eq(a[9], ex.duplicate_of) &&
        preserved(a[11], ex.completed_by) &&
        (a[12] == null
          ? !isFabricated(ex.evidence)
          : eq(a[12], ex.completed_at)) &&
        eq(a[16], ex.waiting_on) &&
        eq(a[17], ex.gate_owner) &&
        eq(a[18], ex.blocked_reason) &&
        eq(a[19], ex.due_at) &&
        eq(a[20], ex.evidence_level) &&
        eq(a[21], ex.result_message_ids) &&
        eq(a[22], ex.verified_by) &&
        eq(a[23], ex.verified_at) &&
        (a[24] == null || eq(a[24], ex.parent_task_id));
      if (same) { stats.unchanged++; return; }
    }
    writes.push(() => upsert.run(...a));
    stats.written++;
  };
  // Záznamy viděné v tomto běhu synchronizace. Řádek
  // registru ze schránky/checklistu, který už žádný
  // zdroj nedrží (přejmenování, sloučení checklistové
  // položky do schránkového úkolu, odebrání vlákna),
  // se níže archivuje — dřív v registru zůstal navždy
  // jako druhý záznam téhož úkolu a nafukoval počty
  // proti checklistu i schránce (položky 3/45/46).
  const seenIds = new Set();
  const staleDuplicateOf = new Map();
  {
    const taskThreads = derived.threads
      .filter((t) => t.isTask)
      // Originál před Lojzovou kopií: kanonický záznam
      // nikdy není kopie, i kdyby měla nižší id.
      .sort((a, b) =>
        (isLojzaCopy(a.root) ? 1 : 0) -
          (isLojzaCopy(b.root) ? 1 : 0) ||
        a.rootId - b.rootId);
    const childRoots = new Set(rows
      .map((r) => r.parent_id).filter(Boolean)
      .map(Number));
    for (const t of taskThreads) {
      const title = stripTaskPrefixes(t.root.subject);
      const titleNorm = normTaskTitle(t.root.subject);
      const project = t.root.product_id || "";
      const id = `ukol:${t.rootId}`;
      const key = `${project}|${titleNorm}`;
      const canonical = titleNorm
        ? canonicalByNorm.get(key) : null;
      const lojzaCopy = isLojzaCopy(t.root);
      let state = stateOfThread(t, isGate(title),
        childRoots.has(t.rootId));
      let duplicateOf = null;
      if (canonical && canonical !== id &&
          (lojzaCopy || canonicalByNorm.get(key + ":lojza") ||
           true)) {
        // Jeden úkol = jeden záznam: pozdější vlákno se
        // stejným názvem v projektu je duplicita.
        state = "ARCHIV";
        duplicateOf = canonical;
        stats.duplicates++;
      } else if (titleNorm && !canonical) {
        canonicalByNorm.set(key, id);
        if (!canonicalByTitle.has(titleNorm)) {
          canonicalByTitle.set(titleNorm, id);
        }
        if (lojzaCopy) canonicalByNorm.set(key + ":lojza", id);
      }
      const result = t.messages.find((m) =>
        effectiveMessageType(m) === "vysledek");
      // Důkaz jen skutečný výsledek ve vlákně (audit
      // statistik 26. 12. 2026): uzavřené vlákno bez
      // výsledku důkaz nemá a do statistik nepatří.
      const evidence = state === "HOTOVO" && result
        ? `výsledek zpráva č. ${result.id}` : "";
      const takenMsg = t.messages.find((m) =>
        effectiveMessageType(m) === "prevzeti");
      const ev = evidenceOf({ state: t.state,
        resultMessageIds: t.resultMessageIds ?? [],
        verifiedBy: t.verifiedBy, verifiedAt: t.verifiedAt,
        closed: t.state === "uzavreno" });
      upsertIfChanged(id, title, titleNorm, project, state,
        t.takenBy || t.root.assignee_actor || "",
        evidence, t.rootId, null, duplicateOf, "schranka",
        state === "HOTOVO" && result
          ? (result.sender_actor || "") : "",
        state === "HOTOVO" && result
          ? (result.created_at || null) : null,
        takenMsg?.created_at || null,
        t.root.created_at || nowIso, nowIso,
        t.waitingOn ?? null, t.gateOwner ?? null,
        t.blockedReason ?? null, t.dueAt ?? null,
        ev.evidenceLevel,
        JSON.stringify(ev.resultMessageIds),
        ev.verifiedBy, ev.verifiedAt,
        t.parentTaskId ?? null);
      seenIds.add(id);
      linkIfMissing(id, "schranka", String(t.rootId));
      if (duplicateOf) {
        linkIfMissing(id, "duplicita", duplicateOf);
        // Jen když označení duplicity ještě chybí,
        // jinak by každá synchronizace zapisovala
        // stovky no-op UPDATE (1.22.77).
        if (t.root.duplicate_of_id == null ||
            t.root.archived_at == null)
        writes.push(() => {
          try {
            db.prepare(`UPDATE agent_messages
              SET duplicate_of_id = COALESCE(duplicate_of_id, ?),
                  archived_at = COALESCE(archived_at, ?)
              WHERE id = ?`)
              .run(Number(duplicateOf.split(":")[1]) || null,
                nowIso, t.rootId);
          } catch { /* sloupce doplní ensure */ }
        });
      }
      stats.total++;
    }
    for (const q of queue) {
      const title = stripTaskPrefixes(q.title);
      const titleNorm = normTaskTitle(q.title);
      const project = q.project || "";
      const key = `${project}|${titleNorm}`;
      // Checklistový projekt je volný text, schránkový
      // product_id: tentýž úkol se pozná podle názvu,
      // jinak vzniknou dva HOTOVO záznamy a statistiky
      // ho započtou dvakrát (audit 26. 12. 2026).
      const canonical = titleNorm
        ? (canonicalByNorm.get(key) ||
           canonicalByTitle.get(titleNorm)) : null;
      const done = ["hotovo", "overeno", "uzavreno", "done"]
        .includes(q.status);
      const qEvidence = done
        ? String(q.evidence || "").trim() : "";
      if (canonical) {
        // Checklistová položka téhož úkolu se připojí
        // k existujícímu záznamu, nevzniká druhý.
        // Skutečný důkaz a datum z checklistu doplní
        // záznam, kterému chybí; nic se nepřepisuje
        // vymyšleným důkazem.
        const canonRow = existingById.get(canonical);
        const canonNeedsWrite = !canonRow ||
          canonRow.checklist_id == null ||
          (qEvidence && !canonRow.evidence) ||
          (qEvidence && !canonRow.completed_by) ||
          (qEvidence && q.done_at &&
            !canonRow.completed_at);
        if (canonNeedsWrite) writes.push(() =>
          db.prepare(`UPDATE unified_tasks
          SET checklist_id = COALESCE(checklist_id, ?),
              state = CASE WHEN ? = 1 AND evidence = ''
                THEN 'HOTOVO' ELSE state END,
              evidence = CASE WHEN evidence = ''
                THEN ? ELSE evidence END,
              completed_by = CASE WHEN completed_by = ''
                THEN ? ELSE completed_by END,
              completed_at = COALESCE(completed_at, ?),
              updated_at = ? WHERE id = ?`)
          .run(q.id, qEvidence ? 1 : 0, qEvidence,
            qEvidence ? (q.executor || "") : "",
            qEvidence ? (q.done_at || null) : null,
            nowIso, canonical));
        linkIfMissing(canonical, "checklist", String(q.id));
        // Případný dřívější samostatný checklistový
        // záznam téhož úkolu je duplicita kanonického.
        staleDuplicateOf.set(
          `ukol:checklist-${q.id}`, canonical);
        stats.linked++;
        continue;
      }
      const id = `ukol:checklist-${q.id}`;
      const state = done ? "HOTOVO"
        : q.gate || isGate(title) ? "CEKA_BRANA"
        : q.status === "bezi" ? "PREVZATY" : "NOVY";
      const qw = structuredWaiting({ gate: q.gate,
        state: q.status, dueAt: q.due_at ?? null });
      upsertIfChanged(id, title, titleNorm, project, state,
        q.executor || "",
        qEvidence,
        null, q.id, null, "checklist",
        qEvidence ? (q.executor || "") : "",
        qEvidence ? (q.done_at || null) : null,
        q.started_at || null,
        q.created_at || nowIso, nowIso,
        qw.waitingOn, qw.gateOwner, qw.blockedReason,
        qw.dueAt,
        qEvidence ? "timeline-hotovo" : "none",
        "[]", null, null, null);
      seenIds.add(id);
      linkIfMissing(id, "checklist", String(q.id));
      if (titleNorm) {
        canonicalByNorm.set(key, id);
        if (!canonicalByTitle.has(titleNorm)) {
          canonicalByTitle.set(titleNorm, id);
        }
      }
      stats.total++;
    }
    // Archivace zastaralých záznamů (nic se nemaže):
    // jen řádky, které synchronizace sama zakládá
    // (schránka/checklist). Úkoly z chatu a ruční
    // přechody Motoru nad nimi se nedotýkají, dokud
    // je zdroj drží; záznam už v ARCHIV zůstává.
    // Prázdné zdroje (čerstvá/částečná DB) nic
    // nearchivují — absence důkazu není důkaz zániku.
    const stale = (rows.length || queue.length)
      ? db.prepare(
      `SELECT id, state FROM unified_tasks
        WHERE source IN ('schranka', 'checklist')
          AND state <> 'ARCHIV'`).all()
        .filter((r) => !seenIds.has(r.id))
      : [];
    const archiveStale = db.prepare(
      `UPDATE unified_tasks
          SET state = 'ARCHIV',
              duplicate_of = COALESCE(?, duplicate_of),
              updated_at = ?
        WHERE id = ?`);
    for (const r of stale) {
      const dup = staleDuplicateOf.get(r.id) ?? null;
      writes.push(() => archiveStale.run(dup, nowIso, r.id));
      stats.staleArchived++;
    }
  }
  // Samotný zápis: jedna krátká transakce jen se
  // změnami. Když není co zapisovat, zámek se
  // vůbec nebere.
  if (writes.length) {
    db.exec("BEGIN IMMEDIATE");
    try {
      for (const write of writes) write();
      db.exec("COMMIT");
    } catch (e) {
      try { db.exec("ROLLBACK"); } catch {}
      throw e;
    }
  }
  return stats;
}

// Jeden zdroj pravdy počtů úkolů (položky 3/45/46,
// 29. 12. 2026): tasks total 1426 (vlákna schránky
// volajícího), checklist 944 (task_queue) a registr
// se lišily, protože každý pohled počítal jiný rozsah
// a tasks ho navíc vydával za registr. Kanonický
// počet proto počítá jen tahle funkce z unified_tasks
// a všechny pohledy (tasks, checklist summary,
// overview, Motor, Lojza, statistiky) ji vracejí
// beze změny jako canonicalTaskCounts; vlastní
// projekce pohledu se označuje svým rozsahem.
export const TASK_SOURCE_OF_TRUTH =
  "registr úkolů Controlu";
export const TASK_COUNTS_SCOPE =
  "celý registr Synthesis (unified_tasks): jeden " +
  "kanonický záznam na úkol, schránka i checklist " +
  "sloučené; ARCHIV duplicity není úkol a do total " +
  "se nepočítá, uvádí se zvlášť jako archivDuplicit";
const FABRICATED_EVIDENCE = new Set(["checklist",
  "doložený výsledek", "hotovo", "uzavřeno"]);
export function hasRealEvidence(evidence) {
  const ev = String(evidence ?? "").trim();
  if (!ev || FABRICATED_EVIDENCE.has(ev.toLowerCase())) {
    return false;
  }
  return !/^uzavřeno ve vlákně/i.test(ev);
}
export function canonicalTaskCounts(db,
    { stale = null } = {}) {
  ensureUnifiedTables(db);
  const byState = Object.fromEntries(
    UNIFIED_STATES.map((s) => [s, 0]));
  const unknownStates = {};
  // Jeden SQL agregát místo načtení všech řádků
  // registru (1.22.78, živě 13 220 záznamů při každém
  // pohledu). Evidence se hodnotí stejně jako
  // hasRealEvidence: neprázdná, ne vymyšlená
  // (checklist/doložený výsledek/hotovo/uzavřeno)
  // a ne „uzavřeno ve vlákně…“.
  const rows = db.prepare(
    `SELECT state, COUNT(*) n,
       COALESCE(SUM(CASE WHEN state = 'HOTOVO'
         AND trim(COALESCE(evidence, '')) <> ''
         AND lower(trim(evidence)) NOT IN
           ('checklist', 'doložený výsledek',
            'hotovo', 'uzavřeno')
         AND lower(trim(evidence)) NOT LIKE
           'uzavřeno ve vlákně%'
         THEN 1 ELSE 0 END), 0) hotovo_evidence,
       COALESCE(SUM(CASE WHEN state <> 'ARCHIV'
         AND checklist_id IS NOT NULL
         AND checklist_id <> ''
         THEN 1 ELSE 0 END), 0) checklist_linked,
       COALESCE(SUM(CASE WHEN state <> 'ARCHIV'
         AND root_message_id IS NOT NULL
         THEN 1 ELSE 0 END), 0) mailbox_linked
       FROM unified_tasks GROUP BY state`).all();
  let hotovoSEvidenci = 0;
  let checklistLinked = 0;
  let mailboxLinked = 0;
  let recordsTotal = 0;
  for (const r of rows) {
    recordsTotal += r.n;
    if (Object.hasOwn(byState, r.state)) byState[r.state] = r.n;
    else unknownStates[r.state] = r.n;
    hotovoSEvidenci += r.hotovo_evidence;
    checklistLinked += r.checklist_linked;
    mailboxLinked += r.mailbox_linked;
  }
  const unknownTotal = Object.values(unknownStates)
    .reduce((a, b) => a + b, 0);
  const total = byState.NOVY + byState.PREVZATY +
    byState.CEKA_BRANA + byState.HOTOVO + unknownTotal;
  // stale nese každý pohled stejně (1.22.77): dřív ho
  // přidávala jen fronta a ostatní pohledy (Motor,
  // Lojza, statistiky) zastaralý stav tiše vydávaly
  // za čerstvý. Bez explicitní hodnoty se odvodí
  // z otisku zdrojů.
  const isStale = stale == null
    ? registrySyncNeeded(db) : Boolean(stale);
  return {
    source: "unified_tasks",
    sourceOfTruth: TASK_SOURCE_OF_TRUTH,
    scope: TASK_COUNTS_SCOPE,
    stale: isStale,
    ...(isStale ? { staleNote: "registr se " +
      "synchronizuje na pozadí, počet je " +
      "z posledního uloženého stavu" } : {}),
    total,
    open: byState.NOVY + byState.PREVZATY +
      byState.CEKA_BRANA + unknownTotal,
    byState,
    novy: byState.NOVY,
    prevzaty: byState.PREVZATY,
    cekaBrana: byState.CEKA_BRANA,
    hotovo: byState.HOTOVO,
    // HOTOVO bez skutečného důkazu se pravdivě
    // odděluje (položka 46); do statistik AI patří
    // jen hotovoSEvidenci s datem a řešitelem.
    hotovoSEvidenci,
    hotovoBezEvidence: byState.HOTOVO - hotovoSEvidenci,
    archivDuplicit: byState.ARCHIV,
    recordsTotal,
    checklistLinked,
    mailboxLinked,
    unknownStates,
  };
}
export function unifiedCounts(db) {
  const canonical = canonicalTaskCounts(db);
  // Zpětná kompatibilita: total tu historicky znamená
  // všechny záznamy registru včetně ARCHIV duplicit;
  // kanonický počet úkolů je canonicalTotal/total
  // v canonicalTaskCounts. Obojí je teď pojmenované.
  return { ...canonical.byState, volne: canonical.novy,
    total: canonical.recordsTotal,
    recordsTotal: canonical.recordsTotal,
    canonicalTotal: canonical.total,
    open: canonical.open,
    hotovoSEvidenci: canonical.hotovoSEvidenci,
    hotovoBezEvidence: canonical.hotovoBezEvidence,
    archivDuplicit: canonical.archivDuplicit,
    stale: canonical.stale,
    ...(canonical.staleNote
      ? { staleNote: canonical.staleNote } : {}),
    source: canonical.source,
    sourceOfTruth: canonical.sourceOfTruth,
    scope: canonical.scope,
    canonicalTaskCounts: canonical };
}
export function unifiedDone(db) {
  ensureUnifiedTables(db);
  return db.prepare(
    `SELECT * FROM unified_tasks WHERE state='HOTOVO'
      ORDER BY updated_at DESC`).all();
}
