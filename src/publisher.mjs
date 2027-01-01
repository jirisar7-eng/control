// Publisher v Controlu pro všechny projekty Synthesis
// (Jiří 27. 12. 2026 20:42): jedna funkce na jednom
// místě v Controlu, registr projektů a větví, RBAC
// podle role, token jen z trezoru (hostitelský agent),
// v Tátovi zůstane maximálně odkaz. Automatický push
// balíku ze schránky pro každý projekt, bez
// schvalovacích karet, force-push nikdy, eskalace
// Sofii/Kláře, nikdy Jiřímu.
import { CONTROL_VERSION } from "./verze.mjs";
import { createHash, randomUUID } from "node:crypto";
import { artifactContents } from "./balik-nahled.mjs";
import { containsSecret, ESCALATE_TO }
  from "./pravidla-prace.mjs";

const ensured = new WeakSet();

// Registr projektů: repo se nevymýšlí. Známé repo má
// Táta a Bezpečně; ostatní nastaví Sofie/majitel přes
// API a do té doby brána push odmítne s eskalací.
export const PUBLISHER_PROJECTS = [
  ["TATA_MA_PRAVO", "Táta má právo", "jirisar7-eng",
    "Tata-ma-pravo-2.0", "main"],
  ["BEZPECNE_SE_SAMEM", "Bezpečně se Samem",
    "jirisar7-eng", "bezpecne-se-samem", "main"],
  ["SYNTHESIS_CONTROL", "Synthesis Control", "", "",
    "main"],
  ["MATEMATIKA_SE_SAMEM", "Matematika se Samem", "",
    "", "main"],
  ["SAMOVY_MINIHY", "Samovy minihry", "", "", "main"],
  ["CTENI_SE_SAMEM", "Čtení se Samem", "", "", "main"],
  ["SAMUV_SVET_KOLEM_NAS", "Samův svět", "", "",
    "main"],
  ["PIKTOS", "Piktos", "", "", "main"],
  ["PRVNI_POMOC_SE_SAMEM", "První pomoc", "", "",
    "main"],
  ["RODINNY_KALENDAR", "Rodinný kalendář", "", "",
    "main"],
  ["SYNTHESIS_KOLEBKA", "Kolébka", "", "", "main"],
  ["SID", "SiD", "", "", "main"],
  ["DASHBOARD", "Dashboard", "", "", "main"],
  ["SYNTHESIS_CMS", "SYNTHESIS | CMS", "jirisar7-eng",
    "synthesis-cms", "main"],
];

// RBAC: main smí jen Sofie, Klára (zástupkyně) a
// majitel; ostatní jen vlastní větev <jméno>/...
export const PUSH_ROLES = {
  sofie: { main: true, prefix: "" },
  klara: { main: true, prefix: "" },
  majitel: { main: true, prefix: "" },
  tomas: { main: false, prefix: "tomas/" },
  nela: { main: false, prefix: "nela/" },
};

export function ensurePublisherTables(db) {
  if (ensured.has(db)) return;
  ensured.add(db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS publisher_projects (
      id TEXT PRIMARY KEY, title TEXT NOT NULL,
      owner TEXT NOT NULL DEFAULT '',
      repo TEXT NOT NULL DEFAULT '',
      base_branch TEXT NOT NULL DEFAULT 'main',
      enabled INTEGER NOT NULL DEFAULT 1,
      updated_by TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS push_jobs (
      id TEXT PRIMARY KEY, project TEXT NOT NULL,
      owner TEXT NOT NULL DEFAULT '',
      repo TEXT NOT NULL DEFAULT '',
      branch TEXT NOT NULL, base_branch TEXT NOT NULL
        DEFAULT 'main',
      commit_message TEXT NOT NULL,
      files TEXT NOT NULL DEFAULT '[]',
      artifact TEXT NOT NULL DEFAULT '',
      sha256 TEXT NOT NULL DEFAULT '',
      test_evidence TEXT NOT NULL DEFAULT '',
      actor TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT 'ceka',
      gate TEXT NOT NULL DEFAULT '{}',
      claimed_by TEXT NOT NULL DEFAULT '',
      claimed_at TEXT, finished_at TEXT,
      result TEXT NOT NULL DEFAULT '',
      commit_sha TEXT NOT NULL DEFAULT '',
      dedup_key TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS publisher_queue_audit (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id TEXT NOT NULL, event TEXT NOT NULL,
      actor TEXT NOT NULL DEFAULT '',
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS host_watcher (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      last_seen_at TEXT, runs INTEGER NOT NULL DEFAULT 0,
      detail TEXT NOT NULL DEFAULT '');
  `);
  for (const [col, def] of [["heartbeat_at", "TEXT"],
      ["lock_expires_at", "TEXT"],
      ["attempts", "INTEGER NOT NULL DEFAULT 0"]]) {
    const cols = db.prepare("PRAGMA table_info(push_jobs)")
      .all().map((r) => r.name);
    if (!cols.includes(col))
      db.exec(`ALTER TABLE push_jobs ADD COLUMN ${col} ${def}`);
  }
  const ins = db.prepare(`INSERT OR IGNORE INTO
    publisher_projects (id, title, owner, repo,
      base_branch, enabled, updated_by, updated_at)
    VALUES (?, ?, ?, ?, ?, 1, 'seed', ?)`);
  for (const [id, title, owner, repo, base] of
    PUBLISHER_PROJECTS) {
    ins.run(id, title, owner, repo, base,
      "2026-12-27T19:42:00.000Z");
  }
}

const projView = (r) => ({ id: r.id, title: r.title,
  owner: r.owner, repo: r.repo,
  baseBranch: r.base_branch, enabled: Boolean(r.enabled),
  repoNastaveno: Boolean(r.owner && r.repo),
  updatedBy: r.updated_by, updatedAt: r.updated_at });

export function listPublisherProjects(db) {
  ensurePublisherTables(db);
  return db.prepare(`SELECT * FROM publisher_projects
    ORDER BY title`).all().map(projView);
}

export function upsertPublisherProject(db, input, actor,
  nowIso) {
  ensurePublisherTables(db);
  const id = String(input?.id ?? "").trim()
    .toUpperCase().replace(/[^A-Z0-9_]/g, "_");
  if (!id) return { error: "invalid_project",
    status: 400 };
  if (containsSecret(JSON.stringify(input ?? {}))) {
    return { error: "tajemstvi_zakazano", status: 400 };
  }
  const prev = db.prepare(`SELECT * FROM
    publisher_projects WHERE id = ?`).get(id);
  const title = String(input.title ?? prev?.title ?? id)
    .slice(0, 120);
  const owner = String(input.owner ?? prev?.owner ?? "")
    .trim().slice(0, 80);
  const repo = String(input.repo ?? prev?.repo ?? "")
    .trim().slice(0, 120);
  const base = String(input.baseBranch ??
    prev?.base_branch ?? "main").trim().slice(0, 80);
  const enabled = input.enabled === false ? 0 : 1;
  db.prepare(`INSERT INTO publisher_projects (id, title,
      owner, repo, base_branch, enabled, updated_by,
      updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET title = excluded.title,
      owner = excluded.owner, repo = excluded.repo,
      base_branch = excluded.base_branch,
      enabled = excluded.enabled,
      updated_by = excluded.updated_by,
      updated_at = excluded.updated_at`)
    .run(id, title, owner, repo, base, enabled, actor,
      nowIso);
  return { project: projView(db.prepare(`SELECT * FROM
    publisher_projects WHERE id = ?`).get(id)),
    created: !prev };
}

const SECRET_FILE = /(^|\/)(\.env|.*\.pem|.*\.key|id_rsa.*|credentials.*|.*secret.*)$/i;
export function evaluatePushGate(db, input, actor) {
  ensurePublisherTables(db);
  const project = db.prepare(`SELECT * FROM
    publisher_projects WHERE id = ?`)
    .get(String(input.project ?? "").toUpperCase());
  const branch = String(input.branch ?? "").trim();
  const files = Array.isArray(input.files)
    ? input.files.map(String) : [];
  const role = PUSH_ROLES[String(actor ?? "")
    .toLowerCase()] ?? null;
  const checks = {
    project: Boolean(project),
    repoNastaveno: Boolean(project?.owner &&
      project?.repo),
    enabled: Boolean(project?.enabled),
    branch: /^[A-Za-z0-9._/-]+$/.test(branch) &&
      !branch.includes("..") &&
      !branch.startsWith("/") &&
      !branch.endsWith("/"),
    rbac: Boolean(role) && (branch ===
      (project?.base_branch ?? "main")
      ? role.main
      : !role.prefix || branch.startsWith(role.prefix)),
    tests: /PASS/i.test(String(input.testEvidence ??
      "")),
    files: files.length > 0 && files.length <= 200 &&
      files.every((f) => f && !f.startsWith("/") &&
        !f.includes("..") && !SECRET_FILE.test(f)),
    sha256: !input.artifact ||
      /^[0-9a-f]{64}$/i.test(input.sha256 ?? ""),
    commitMessage: String(input.commitMessage ?? "")
      .trim().length >= 8,
    forceNever: input.force !== true,
    noSecret: !containsSecret(JSON.stringify(input)),
  };
  const failed = Object.entries(checks)
    .filter(([, v]) => !v).map(([k]) => k);
  return { ok: failed.length === 0, checks, failed,
    gate: "strojova", force: false,
    escalateTo: ESCALATE_TO, project: project
      ? projView(project) : null };
}

function jobView(r) {
  let gate = {}; try { gate = JSON.parse(r.gate); }
  catch {}
  let files = []; try { files = JSON.parse(r.files); }
  catch {}
  return { id: r.id, project: r.project,
    owner: r.owner, repo: r.repo, branch: r.branch,
    baseBranch: r.base_branch,
    commitMessage: r.commit_message, files,
    artifact: r.artifact, sha256: r.sha256,
    testEvidence: r.test_evidence, actor: r.actor,
    state: r.state, gate, claimedBy: r.claimed_by,
    claimedAt: r.claimed_at, finishedAt: r.finished_at,
    result: r.result, commitSha: r.commit_sha,
    stateLabel: ({ ceka: "čeká", bezi: "běží", hotovo: "hotovo", selhalo: "blokér" })[r.state] ?? r.state,
    heartbeatAt: r.heartbeat_at ?? null,
    lockExpiresAt: r.lock_expires_at ?? null,
    attempts: Number(r.attempts ?? 0),
    createdAt: r.created_at };
}

export function createPushJob(db, input, actor, nowIso) {
  ensurePublisherTables(db);
  const gate = evaluatePushGate(db, input, actor);
  if (!gate.ok) {
    recordPushEscalation(db, input, gate, nowIso);
    return { error: "brana_odmitla", status: 409,
      gate, message: `Strojová brána odmítla push: ${gate.failed.join(", ")}; eskalace Sofii/Kláře.` };
  }
  const dedup = String(input.dedupKey ?? "").trim() ||
    `push:${input.project}:${input.branch}:` +
    `${input.sha256 || input.commitMessage}`;
  const prev = db.prepare(`SELECT * FROM push_jobs
    WHERE dedup_key = ?`).get(dedup);
  if (prev) return { job: jobView(prev), existed: true,
    gate };
  const id = "push-" + randomUUID().slice(0, 8);
  db.prepare(`INSERT INTO push_jobs (id, project, owner,
      repo, branch, base_branch, commit_message, files,
      artifact, sha256, test_evidence, actor, state,
      gate, dedup_key, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ceka',
      ?, ?, ?)`)
    .run(id, gate.project.id, gate.project.owner,
      gate.project.repo, String(input.branch).trim(),
      gate.project.baseBranch,
      String(input.commitMessage).slice(0, 500),
      JSON.stringify(input.files.map(String)),
      String(input.artifact ?? "").slice(0, 200),
      String(input.sha256 ?? "").toLowerCase(),
      String(input.testEvidence).slice(0, 500),
      String(actor), JSON.stringify(gate), dedup, nowIso);
  queueAudit(db, id, "zarazeno", actor, "", nowIso);
  return { job: jobView(db.prepare(
    "SELECT * FROM push_jobs WHERE id = ?").get(id)),
    existed: false, gate };
}

function recordPushEscalation(db, input, gate, nowIso) {
  try {
    db.prepare(`INSERT OR IGNORE INTO work_escalations
      (package_id, kind, escalate_to, detail,
        wave_package_id, dedup_key, created_at)
      VALUES ('', 'push_brana', ?, ?, '', ?, ?)`)
      .run(ESCALATE_TO.join(","),
        `Push ${input.project ?? "?"} větev ${input.branch ?? "?"} odmítla brána: ${gate.failed.join(", ")}; eskalace Sofii/Kláře, nikdy Jiřímu.`,
        `push-brana:${input.project}:${input.branch}:` +
          gate.failed.join("+"), nowIso);
  } catch { /* tabulka eskalací je z pravidel */ }
}

// Balík ze schránky: zpráva s PUSH-MANIFEST {json}
// (project, branch, commitMessage, files, artifact,
// sha256, testEvidence) se sama zařadí do fronty.
export function scanPushManifests(db, nowIso) {
  ensurePublisherTables(db);
  let rows = [];
  try {
    rows = db.prepare(`SELECT id, sender_actor, subject,
        body, created_at FROM agent_messages
      WHERE body LIKE '%PUSH-MANIFEST%'
        AND created_at >= datetime(?, '-7 days')
      ORDER BY id DESC LIMIT 100`).all(nowIso);
  } catch { return { scanned: 0, queued: [] }; }
  const queued = [];
  for (const m of rows) {
    const match = String(m.body)
      .match(/PUSH-MANIFEST\s*(\{[\s\S]*?\})\s*(?:\n|$)/);
    if (!match) continue;
    let manifest = null;
    try { manifest = JSON.parse(match[1]); } catch {
      continue;
    }
    if (containsSecret(JSON.stringify(manifest))) {
      continue;
    }
    const actor = String(manifest.actor ??
      m.sender_actor ?? "").toLowerCase();
    const r = createPushJob(db, { ...manifest,
      dedupKey: `msg:${m.id}` }, actor, nowIso);
    if (r.job && !r.existed) queued.push(r.job.id);
  }
  return { scanned: rows.length, queued };
}

export function listPushJobs(db) {
  ensurePublisherTables(db);
  return db.prepare(`SELECT * FROM push_jobs
    ORDER BY created_at`).all().map(jobView);
}

export const PUBLISHER_LOCK_MS = 15 * 60 * 1000;
function queueAudit(db, jobId, event, actor, detail, nowIso) {
  try { db.prepare(`INSERT INTO publisher_queue_audit
      (job_id, event, actor, detail, created_at)
      VALUES (?, ?, ?, ?, ?)`)
    .run(jobId, event, String(actor ?? ""),
      String(detail ?? "").slice(0, 500), nowIso); } catch {}
}
export function releaseExpiredPushJobs(db, nowIso) {
  ensurePublisherTables(db);
  const expired = db.prepare(`SELECT * FROM push_jobs
    WHERE state = 'bezi' AND lock_expires_at IS NOT NULL
      AND lock_expires_at <= ?`).all(nowIso);
  for (const j of expired) {
    db.prepare(`UPDATE push_jobs SET state = 'ceka',
      claimed_by = '', claimed_at = NULL,
      heartbeat_at = NULL, lock_expires_at = NULL
      WHERE id = ? AND state = 'bezi'`).run(j.id);
    queueAudit(db, j.id, "timeout_uvolneno", "system",
      "Zámek vypršel bez heartbeatu; job vrácen do fronty.", nowIso);
  }
  return expired.map((j) => j.id);
}
export function publisherQueue(db, nowIso) {
  ensurePublisherTables(db);
  releaseExpiredPushJobs(db, nowIso);
  const jobs = listPushJobs(db);
  let pos = 0;
  for (const j of jobs) j.position =
    j.state === "ceka" ? ++pos : null;
  const running = jobs.find((j) => j.state === "bezi") ?? null;
  return { mode: "po-jednom", running,
    waiting: jobs.filter((j) => j.state === "ceka"),
    jobs, lockTimeoutMs: PUBLISHER_LOCK_MS,
    gates: { default: "otevřené",
      closeOnlyOn: ["selhání testů/health",
        "chybějící záloha/cesta zpět", "bezpečnostní nález",
        "tajemství", "mazání dat", "peníze",
        "role/oprávnění", "citlivý přepínač"] },
    audit: db.prepare(`SELECT * FROM publisher_queue_audit
      ORDER BY id DESC LIMIT 50`).all().map((r) => ({
        id: Number(r.id), jobId: r.job_id, event: r.event,
        actor: r.actor, detail: r.detail,
        createdAt: r.created_at })) };
}
export function heartbeatPushJob(db, id, actor, nowIso) {
  ensurePublisherTables(db);
  // 1.22.96: heartbeat bez ID při prázdné frontě není
  // chyba — vrací ok a job:null (dřív 404, nález testu
  // 1.22.95). Bez ID a s běžícím jobem se heartbeatne
  // běžící job; výslovně neznámé ID dál 404.
  if (!String(id ?? "").trim()) {
    releaseExpiredPushJobs(db, nowIso);
    const running = db.prepare(`SELECT * FROM push_jobs
      WHERE state = 'bezi' ORDER BY claimed_at LIMIT 1`).get();
    if (!running) return { job: null, empty: true };
    id = running.id;
  }
  const job = db.prepare("SELECT * FROM push_jobs WHERE id = ?")
    .get(String(id ?? ""));
  if (!job) return { error: "not_found", status: 404 };
  if (job.state !== "bezi")
    return { error: "job_nebezi", status: 409, job: jobView(job) };
  const expires = new Date(Date.parse(nowIso) +
    PUBLISHER_LOCK_MS).toISOString();
  db.prepare(`UPDATE push_jobs SET heartbeat_at = ?,
    lock_expires_at = ? WHERE id = ?`).run(nowIso, expires, job.id);
  queueAudit(db, job.id, "heartbeat", actor, "", nowIso);
  return { job: jobView(db.prepare(
    "SELECT * FROM push_jobs WHERE id = ?").get(job.id)) };
}
// Fronta po jednom (Jiří 29. 12. 2026 00:08): nikdy dvě
// vlny najednou napříč celým Publisherem, ne jen per repo.
export function claimPushJob(db, actor, nowIso) {
  ensurePublisherTables(db);
  releaseExpiredPushJobs(db, nowIso);
  const running = db.prepare(`SELECT * FROM push_jobs
    WHERE state = 'bezi' ORDER BY claimed_at LIMIT 1`).get();
  if (running) return { job: null, running: jobView(running),
    reason: "publisher_obsazen" };
  const next = db.prepare(`SELECT * FROM push_jobs
    WHERE state = 'ceka' ORDER BY created_at LIMIT 1`).get();
  if (!next) return { job: null };
  const expires = new Date(Date.parse(nowIso) +
    PUBLISHER_LOCK_MS).toISOString();
  const changed = db.prepare(`UPDATE push_jobs
    SET state = 'bezi', claimed_by = ?, claimed_at = ?,
      heartbeat_at = ?, lock_expires_at = ?,
      attempts = attempts + 1
    WHERE id = ? AND state = 'ceka'
      AND NOT EXISTS (SELECT 1 FROM push_jobs
        WHERE state = 'bezi')`)
    .run(actor, nowIso, nowIso, expires, next.id);
  if (!changed.changes) return { job: null,
    reason: "publisher_obsazen" };
  queueAudit(db, next.id, "prevzato", actor, "", nowIso);
  return { job: jobView(db.prepare(
    "SELECT * FROM push_jobs WHERE id = ?").get(next.id)) };
}

export function reportPushJob(db, input, nowIso) {
  ensurePublisherTables(db);
  const job = db.prepare(
    "SELECT * FROM push_jobs WHERE id = ?")
    .get(String(input?.id ?? ""));
  if (!job) return { error: "not_found", status: 404 };
  if (job.state !== "bezi") return { error: "job_nebezi",
    status: 409, job: jobView(job) };
  const evidence = String(input.evidence ?? "")
    .slice(0, 800);
  if (containsSecret(evidence)) {
    return { error: "tajemstvi_zakazano", status: 400 };
  }
  const ok = input.ok === true &&
    /^[0-9a-f]{40}$/i.test(input.commitSha ?? "");
  db.prepare(`UPDATE push_jobs SET state = ?,
    finished_at = ?, result = ?, commit_sha = ?,
    heartbeat_at = NULL, lock_expires_at = NULL
    WHERE id = ?`).run(ok ? "hotovo" : "selhalo",
    nowIso, evidence || (ok ? "push ok" : "push selhal"),
    ok ? String(input.commitSha) : "", job.id);
  queueAudit(db, job.id, ok ? "hotovo" : "bloker",
    job.claimed_by, evidence, nowIso);
  if (!ok) {
    try {
      db.prepare(`INSERT OR IGNORE INTO work_escalations
        (package_id, kind, escalate_to, detail,
          wave_package_id, dedup_key, created_at)
        VALUES ('', 'push_selhal', ?, ?, '', ?, ?)`)
        .run(ESCALATE_TO.join(","),
          `Automatický push ${job.project} větev ${job.branch} selhal: ${evidence}; eskalace Sofii/Kláře, nikdy Jiřímu.`,
          `push-selhal:${job.id}`, nowIso);
    } catch {}
  }
  return { job: jobView(db.prepare(
    "SELECT * FROM push_jobs WHERE id = ?").get(job.id)),
    escalateTo: ESCALATE_TO };
}

export function watcherHeartbeat(db, detail, nowIso) {
  ensurePublisherTables(db);
  db.prepare(`INSERT INTO host_watcher (id, last_seen_at,
      runs, detail) VALUES (1, ?, 1, ?)
    ON CONFLICT(id) DO UPDATE SET
      last_seen_at = excluded.last_seen_at,
      runs = runs + 1, detail = excluded.detail`)
    .run(nowIso, String(detail ?? "").slice(0, 300));
  return watcherState(db);
}

export function watcherState(db) {
  ensurePublisherTables(db);
  const row = db.prepare(
    "SELECT * FROM host_watcher WHERE id = 1").get();
  const lastMs = Date.parse(row?.last_seen_at ?? "");
  return { alive: Number.isFinite(lastMs) &&
      Date.now() - lastMs < 30000,
    lastSeenAt: row?.last_seen_at ?? null,
    runs: row?.runs ?? 0, detail: row?.detail ?? "",
    reaction: "do sekund po nahrání (poll 2 s)" };
}

export function publisherOverview(db, nowIso) {
  ensurePublisherTables(db);
  return { projects: listPublisherProjects(db),
    queue: publisherQueue(db, nowIso),
    jobs: listPushJobs(db), watcher: watcherState(db),
    roles: PUSH_ROLES, forcePush: "nikdy",
    token: "jen z trezoru na hostiteli, nikdy v Controlu ani chatu",
    tata: "v Tátovi zůstane maximálně odkaz na Control /publisher",
    escalateTo: ESCALATE_TO, updatedAt: nowIso };
}


// Tvrdá kontrola obsahu souborů při push: jen
// vysokojisté vzory skutečných tajemství, ne jména
// proměnných ani demo přihlášení ve zdrojáku.
const HARD_SECRET_RE = new RegExp(
  "(syn_(prod|agent)_[A-Za-z0-9_-]{8,}" +
  "|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}" +
  "|Bearer\\s+[A-Za-z0-9._-]{30,}" +
  "|-----BEGIN [A-Z ]*PRIVATE KEY-----)");
export function containsHardSecret(value) {
  return HARD_SECRET_RE.test(String(value ?? ""));
}

export const PUBLISHER_CREATE_ID = "CTRL-UI-7038";
export const PUBLISHER_EXECUTE_ID = "CTRL-UI-7039";
export const PUBLISHER_ARTIFACT_ID = "CTRL-UI-7040";
export const PUBLISHER_REQUEUE_ID = "CTRL-UI-7041";

// Aktér se odvozuje z tokenu, nikdy z těla požadavku:
// jméno/role tokenu -> klíč PUSH_ROLES, jinak null.
export function publisherActorFromToken(row) {
  const name = String(row?.name ?? "").toLowerCase();
  const role = String(row?.role ?? "").toLowerCase();
  if (name === "sofie" || role === "hlavni-ai") return "sofie";
  if (name.startsWith("klara") || role === "zastupkyne-sofie" ||
      role === "druha-kolegyne") return "klara";
  if (name.startsWith("tomas") || role === "tester-zarizeni")
    return "tomas";
  if (name.startsWith("nela") || role === "clen-provoz")
    return "nela";
  if (role === "hostitel-nasazovac") return "hostitel";
  return null;
}

export function getPushJob(db, id) {
  ensurePublisherTables(db);
  const r = db.prepare("SELECT * FROM push_jobs WHERE id = ?")
    .get(String(id ?? ""));
  return r ? jobView(r) : null;
}

// Znovu zařadit selhaný/čekající job (starý job bez
// commit SHA): jen Sofie/Klára/majitel, audit, dedup
// klíč zůstává, takže se nezaloží duplicitní job.
export function requeuePushJob(db, id, actor, nowIso) {
  ensurePublisherTables(db);
  if (!["sofie", "klara", "majitel"].includes(actor))
    return { error: "publisher_forbidden", status: 403,
      message: "Znovu zařadit smí jen Sofie, Klára a majitel." };
  const job = db.prepare("SELECT * FROM push_jobs WHERE id = ?")
    .get(String(id ?? ""));
  if (!job) return { error: "not_found", status: 404 };
  if (job.state === "hotovo")
    return { error: "job_hotovy", status: 409,
      job: jobView(job) };
  if (job.state === "bezi")
    return { error: "job_bezi", status: 409, job: jobView(job) };
  db.prepare(`UPDATE push_jobs SET state = 'ceka',
    claimed_by = '', claimed_at = NULL, heartbeat_at = NULL,
    lock_expires_at = NULL, finished_at = NULL, result = ''
    WHERE id = ?`).run(job.id);
  queueAudit(db, job.id, "znovu_zarazeno", actor, "", nowIso);
  return { job: getPushJob(db, job.id) };
}

export function claimPushJobById(db, id, actor, nowIso) {
  ensurePublisherTables(db);
  releaseExpiredPushJobs(db, nowIso);
  const running = db.prepare(`SELECT * FROM push_jobs
    WHERE state = 'bezi' ORDER BY claimed_at LIMIT 1`).get();
  if (running) return { error: "publisher_obsazen",
    status: 409, running: jobView(running) };
  const expires = new Date(Date.parse(nowIso) +
    PUBLISHER_LOCK_MS).toISOString();
  const changed = db.prepare(`UPDATE push_jobs
    SET state = 'bezi', claimed_by = ?, claimed_at = ?,
      heartbeat_at = ?, lock_expires_at = ?,
      attempts = attempts + 1
    WHERE id = ? AND state = 'ceka'
      AND NOT EXISTS (SELECT 1 FROM push_jobs
        WHERE state = 'bezi')`)
    .run(actor, nowIso, nowIso, expires, String(id ?? ""));
  if (!changed.changes) {
    const job = getPushJob(db, id);
    return job ? { error: "job_neceka", status: 409, job }
      : { error: "not_found", status: 404 };
  }
  queueAudit(db, String(id), "prevzato", actor, "", nowIso);
  return { job: getPushJob(db, id) };
}

// Vykonání push jobu backendem Controlu (1.22.142):
// artefakt z úložiště balicky/<jméno>, SHA-256 ověření,
// jen soubory z manifestu jobu, GitHub API token jen
// z trezoru (kandidáti se zkoušejí uvnitř serveru,
// hodnota nikdy neopustí backend ani odpověď),
// force-push nikdy, zpětné čtení větve jako důkaz.
export async function executePushJob(db, id, actor, nowIso,
  { fetchArtifact, githubTokens, fetchImpl = fetch } = {}) {
  const claim = claimPushJobById(db, id, actor, nowIso);
  if (claim.error) return claim;
  const job = claim.job;
  const fail = (evidence) => {
    const r = reportPushJob(db,
      { id: job.id, ok: false, evidence }, nowIso);
    return { error: "push_selhal", status: 502,
      job: r.job ?? getPushJob(db, job.id),
      message: evidence };
  };
  try {
    if (!job.artifact)
      return fail("Job nemá artefakt; backend push " +
        "potřebuje artefakt v úložišti balicky/.");
    const data = await fetchArtifact(job);
    if (!data) return fail("Artefakt jobu není v úložišti.");
    const sha = createHash("sha256").update(data).digest("hex");
    if (job.sha256 && sha !== job.sha256.toLowerCase())
      return fail("SHA-256 artefaktu nesedí s jobem.");
    const entries = artifactContents(data, job.artifact);
    if (!entries) return fail("Artefakt nejde rozbalit (tar.gz).");
    const byPath = new Map();
    for (const e of entries) {
      const rel = e.path.replace(/^\.\//, "");
      byPath.set(rel, e);
      const parts = rel.split("/");
      for (let i = 1; i < parts.length; i++)
        byPath.set(parts.slice(i).join("/"), e);
    }
    const files = [];
    for (const f of job.files) {
      const e = byPath.get(f);
      if (!e || !e.data || e.secretLike || SECRET_FILE.test(f))
        return fail(`Soubor ${f} v artefaktu chybí ` +
          "nebo je citlivý.");
      if (containsHardSecret(e.data.toString("utf8")))
        return fail(`Soubor ${f} obsahuje tajemství.`);
      files.push({ path: f, data: e.data });
    }
    const tokens = (githubTokens ?? []).filter(Boolean);
    if (!tokens.length)
      return fail("GitHub token v trezoru chybí " +
        "(GITHUB_TOKEN); push se nevykonal.");
    let lastStatus = 0;
    for (const token of tokens) {
      const gh = async (path, opts = {}) => {
        const r = await fetchImpl(
          `https://api.github.com${path}`,
          { ...opts, headers: {
            accept: "application/vnd.github+json",
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
            "user-agent": "synthesis-control-publisher",
            ...(opts.headers ?? {}) } });
        const body = await r.json().catch(() => ({}));
        return { status: r.status, data: body };
      };
      const repo = `/repos/${job.owner}/${job.repo}`;
      let ref = await gh(
        `${repo}/git/ref/heads/${job.branch}`);
      if (ref.status === 401 || ref.status === 403) {
        lastStatus = ref.status; continue;
      }
      let branchExists = ref.status === 200;
      if (!branchExists) {
        ref = await gh(
          `${repo}/git/ref/heads/${job.baseBranch}`);
        if (ref.status !== 200)
          return fail(`Základová větev na GitHubu chybí (${ref.status}).`);
      }
      const headSha = ref.data.object.sha;
      const headCommit = await gh(
        `${repo}/git/commits/${headSha}`);
      if (headCommit.status !== 200)
        return fail(`HEAD commit nejde přečíst (${headCommit.status}).`);
      const tree = [];
      for (const f of files) {
        const blob = await gh(`${repo}/git/blobs`, {
          method: "POST", body: JSON.stringify({
            content: f.data.toString("base64"),
            encoding: "base64" }) });
        if (blob.status >= 300)
          return fail(`Blob ${f.path} selhal (${blob.status}).`);
        tree.push({ path: f.path, mode: "100644",
          type: "blob", sha: blob.data.sha });
      }
      const newTree = await gh(`${repo}/git/trees`, {
        method: "POST", body: JSON.stringify({
          base_tree: headCommit.data.tree.sha, tree }) });
      if (newTree.status >= 300)
        return fail(`Tree selhal (${newTree.status}).`);
      if (newTree.data.sha === headCommit.data.tree.sha) {
        const r = reportPushJob(db, { id: job.id, ok: true,
          commitSha: headSha,
          evidence: `Beze změny: větev ${job.branch} už ` +
            `obsahuje soubory jobu, commit ${headSha.slice(0, 10)}` },
          nowIso);
        return { job: r.job, commitSha: headSha,
          unchanged: true };
      }
      const commit = await gh(`${repo}/git/commits`, {
        method: "POST", body: JSON.stringify({
          message: job.commitMessage,
          tree: newTree.data.sha, parents: [headSha] }) });
      if (commit.status >= 300)
        return fail(`Commit selhal (${commit.status}).`);
      const commitSha = commit.data.sha;
      const upd = branchExists
        ? await gh(`${repo}/git/refs/heads/${job.branch}`, {
            method: "PATCH", body: JSON.stringify({
              sha: commitSha, force: false }) })
        : await gh(`${repo}/git/refs`, {
            method: "POST", body: JSON.stringify({
              ref: `refs/heads/${job.branch}`,
              sha: commitSha }) });
      if (upd.status >= 300)
        return fail(`Update větve odmítnut bez force (${upd.status}).`);
      const verify = await gh(
        `${repo}/git/ref/heads/${job.branch}`);
      if (verify.data?.object?.sha !== commitSha)
        return fail("Zpětné čtení větve nesedí.");
      const r = reportPushJob(db, { id: job.id, ok: true,
        commitSha,
        evidence: `Backend push ${job.project} ` +
          `${job.owner}/${job.repo} větev ${job.branch}, ` +
          `${files.length} souborů, bez force, ` +
          "zpětné čtení sedí" }, nowIso);
      return { job: r.job, commitSha };
    }
    return fail(`GitHub token z trezoru odmítnut (${lastStatus}).`);
  } catch (e) {
    return fail(`Backend push selhal: ${String(e?.message ?? e).slice(0, 200)}`);
  }
}

export const PUBLISHER_HTML = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>SYNTHESIS | Publisher</title>
<style>:root{color-scheme:dark;--bg:#0b0f16;--surface:#10151e;--border:#1e2836;--text:#e6edf3;--muted:#9fb0c3;--accent:#58a6ff}
html{background:#0b0f16}
body{font-family:system-ui,sans-serif;margin:16px;line-height:1.45;background:var(--bg);color:var(--text)}
.card{border:1px solid var(--border);background:var(--surface);border-radius:14px;padding:14px;margin:12px 0}
.muted{color:var(--muted);font-size:.92rem}li{margin:8px 0}
a{color:var(--accent)}
@media(max-width:560px){body{margin:10px}}</style></head>
<body><h1>SYNTHESIS | Publisher</h1>
<p class="muted">Automatický push kódu pro všechny projekty Synthesis z jednoho místa v Controlu, bez schvalovacích karet. Force-push nikdy, token jen z trezoru, eskalace Sofii a Kláře.</p>
<div id="app">Načítám…</div>
<p class="muted" style="text-align:center">control/publisher · ${CONTROL_VERSION}</p>
<script>
fetch("/v1/admin/pravidla/publisher").then(r=>r.json()).then(d=>{
 const esc=s=>String(s??"").replace(/[&<>\"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 const o=d.publisher||{};
 document.getElementById("app").innerHTML=
  "<section class='card'><h2>VPS watcher</h2><p>"+(o.watcher?.alive?"běží, reaguje do sekund":"nehlásí se")+" · poslední hlášení "+esc(o.watcher?.lastSeenAt||"—")+"</p></section>"+
  "<section class='card'><h2>Registr projektů</h2><ul>"+
  (o.projects||[]).map(p=>"<li><strong>"+esc(p.title)+"</strong> — "+(p.repoNastaveno?esc(p.owner)+"/"+esc(p.repo)+" · větev "+esc(p.baseBranch):"repo zatím nenastaveno, nastaví Sofie")+"</li>").join("")+"</ul></section>"+
  "<section class='card'><h2>Fronta pushů</h2>"+
  ((o.jobs||[]).length?"<ul>"+(o.queue?.jobs||o.jobs).map(j=>"<li>"+(j.position?"#"+j.position+" ":"")+esc(j.project)+" · "+esc(j.branch)+" · "+esc(j.stateLabel||j.state)+(j.heartbeatAt?" · heartbeat "+esc(j.heartbeatAt):"")+(j.lockExpiresAt?" · zámek do "+esc(j.lockExpiresAt):"")+(j.commitSha?" · commit "+esc(j.commitSha.slice(0,10)):"")+"</li>").join("")+"</ul>":"<p>Žádný push nečeká.</p>")+"</section>";
}).catch(()=>{document.getElementById("app").textContent="Data se nepodařilo načíst."});
</script></body></html>`;
