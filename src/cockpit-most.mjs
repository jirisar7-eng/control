// Plné pokrytí Cockpitu v agentním API (1.22.68,
// Jiří 28. 12. 2026 22:21 „Musíš mít všechno“):
// hostitelský most posílá snapshot po sekcích
// (přehled, metriky, logy, úložiště, sítě, účty,
// služby, kontejnery/Podman, aktualizace,
// diagnostika), Sofie čte přes agentní API,
// kolegové podle RBAC jen čtení, řídicí a
// destruktivní akce jen brána Sofie s důvodem,
// potvrzením u destruktivních a auditem.
// Terminál = akce command (neinteraktivní příkaz
// přes bránu). Přihlašování do Cockpitu se
// nesdílí, tajemství jen trezor, hesla účtů
// se přes API nikdy nenastavují ani nečtou.
//
// Dostavba SSH/API (1.22.143, audit): souborové
// akce list/stat/read/write/delete po chuncích
// se SHA-256 jen v povolených kořenech, ruční
// rollback nasazení ze zálohy, SSH (sshd stav a
// parametry, relace, veřejné klíče jen otisky,
// fail2ban) a destruktivní potvrzení opsáním
// cíle (confirmTarget), ne jen zaškrtnutím.
// Citlivé soubory (.env, klíče, .ssh, trezorové
// názvy) generické souborové akce nikdy nečtou
// ani nezapisují; veřejný klíč se přidává jen
// akcí ssh-key-add, soukromý nikdy.
import { createHash } from "node:crypto";

export const COCKPIT_SECTIONS = [
  { id: "prehled", label: "Přehled" },
  { id: "metriky", label: "Metriky" },
  { id: "logy", label: "Logy" },
  { id: "uloziste", label: "Úložiště" },
  { id: "site", label: "Sítě" },
  { id: "ucty", label: "Účty" },
  { id: "sluzby", label: "Služby" },
  { id: "kontejnery", label: "Kontejnery / Podman" },
  { id: "aktualizace", label: "Aktualizace" },
  { id: "certifikaty", label: "Certifikaty" },
  { id: "diagnostika", label: "Diagnostika" },
  { id: "soubory", label: "Soubory" },
  { id: "ssh", label: "SSH" },
];
const SECTION_IDS = new Set(COCKPIT_SECTIONS.map((s) => s.id));

// kind -> {destructive, target: "name"|"user"|"path"|"none"|"unit"|"port"}
export const COCKPIT_ACTIONS = {
  "restart-container": {}, "container-start": {},
  "container-stop": {}, "container-logs": {},
  "container-inspect": {}, "container-stats": {},
  "container-remove": { destructive: true },
  "restart-service": {}, "service-start": {},
  "service-stop": {}, "service-enable": {},
  "service-disable": {}, "service-status": {},
  "command": { target: "none" },
  "logs-query": { target: "unit" },
  "updates-check": { target: "none" },
  "updates-apply": { target: "none", destructive: true },
  "account-create": { target: "user" },
  "account-lock": { target: "user" },
  "account-unlock": { target: "user" },
  "account-delete": { target: "user", destructive: true },
  "account-group-add": { target: "user" },
  "account-group-remove": { target: "user" },
  "firewall-status": { target: "none" },
  "firewall-allow": { target: "port" },
  "firewall-deny": { target: "port", destructive: true },
  "storage-du": { target: "path" },
  "diagnostics-run": { target: "none" },
  "disk-cleanup": { target: "none", destructive: true },
  "host-reboot": { target: "none", destructive: true },
  "host-shutdown": { target: "none", destructive: true },
  // Soubory (1.22.143): cíl je absolutní cesta jen
  // v povolených kořenech, chunk max 2048 B, SHA-256
  // chunku i celku, mazání jen soubor/odkaz.
  "file-list": { target: "path" },
  "file-stat": { target: "path" },
  "file-read": { target: "path" },
  "file-write": { target: "path" },
  "file-delete": { target: "path", destructive: true },
  // Ruční rollback nasazení ze zálohy (compose +
  // health, databáze se nepřepisuje).
  "rollback-list": { target: "none" },
  "deploy-rollback": { target: "backup", destructive: true },
  // SSH a fail2ban (1.22.143).
  "ssh-status": { target: "none" },
  "ssh-sessions": { target: "none" },
  "ssh-session-kill": { target: "pid", destructive: true },
  "ssh-keys-list": { target: "user" },
  "ssh-key-add": { target: "user" },
  "ssh-key-remove": { target: "user", destructive: true,
    confirm: "fingerprint" },
  "ssh-config-get": { target: "none" },
  "ssh-config-set": { target: "sshd", destructive: true },
  "fail2ban-status": { target: "none" },
  "fail2ban-ban": { target: "ip", destructive: true },
  "fail2ban-unban": { target: "ip" },
  "fail2ban-set": { target: "fail2ban", destructive: true },
};

// Povolené kořeny souborových akcí. Čtení smí i
// /etc (konfigurace), zápis a mazání nikdy /etc
// ani /root; sshd parametry jdou jen vlastní
// akcí ssh-config-set s ověřením sshd -t.
export const COCKPIT_FILE_READ_ROOTS =
  ["/home", "/var", "/opt", "/srv", "/etc"];
export const COCKPIT_FILE_WRITE_ROOTS =
  ["/home", "/var", "/opt", "/srv"];
export const COCKPIT_CHUNK_BYTES = 2048;

const SENSITIVE_SEGMENTS = new Set(
  [".ssh", ".gnupg", ".aws", ".kube"]);
export function isSensitiveCockpitPath(path) {
  const parts = String(path ?? "").split("/").filter(Boolean);
  if (parts.some((x) => SENSITIVE_SEGMENTS.has(x))) return true;
  const base = (parts[parts.length - 1] ?? "").toLowerCase();
  return base === ".env" || base.startsWith(".env.") ||
    base === ".netrc" || base === "shadow" ||
    base === "gshadow" || base === "authorized_keys" ||
    base.endsWith(".pem") || base.endsWith(".key") ||
    /^id_(rsa|ed25519|ecdsa|dsa)/.test(base) ||
    base.includes("secret") || base.startsWith("credentials");
}

// Vrací normalizovanou cestu, nebo null. Žádné ..,
// žádné //, kořen přesně povolený, citlivé nikdy.
export function validateCockpitPath(path, write = false) {
  const t = String(path ?? "");
  if (t.length < 2 || t.length > 512 || !t.startsWith("/") ||
      t.includes("\0") || t.includes("//") ||
      /[\x00-\x1f\x7f]/.test(t)) return null;
  const parts = t.split("/").slice(1);
  if (parts.some((x) => !x || x === "." || x === "..")) return null;
  const roots = write ? COCKPIT_FILE_WRITE_ROOTS
    : COCKPIT_FILE_READ_ROOTS;
  if (!roots.some((r) => t === r || t.startsWith(r + "/"))) {
    return null;
  }
  if (isSensitiveCockpitPath(t)) return null;
  return t;
}

// Parametry sshd, které smí ssh-config-set měnit,
// s validátorem hodnoty. Ostatní klíče jen čtení
// přes ssh-config-get (allowusers apod. se přes
// API nemění, hrozí zamčení venku).
const yesNo = (v) => ["yes", "no"].includes(v) ? v : null;
const intIn = (lo, hi) => (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= lo && n <= hi &&
    String(v).trim() !== "" ? String(n) : null;
};
export const SSHD_PARAMS = {
  port: intIn(1, 65535),
  permitrootlogin: (v) => ["yes", "no",
    "prohibit-password", "forced-commands-only"]
    .includes(v) ? v : null,
  passwordauthentication: yesNo,
  pubkeyauthentication: yesNo,
  permitemptypasswords: yesNo,
  x11forwarding: yesNo,
  maxauthtries: intIn(1, 10),
  clientaliveinterval: intIn(0, 3600),
  clientalivecountmax: intIn(0, 20),
  logingracetime: intIn(10, 600),
};
export const FAIL2BAN_PARAMS = {
  maxretry: intIn(1, 100),
  findtime: intIn(10, 86400),
  bantime: intIn(10, 31536000),
};
export const SSH_KEY_TYPES = [
  "ssh-ed25519", "ssh-rsa", "ecdsa-sha2-nistp256",
  "ecdsa-sha2-nistp384", "ecdsa-sha2-nistp521",
  "sk-ssh-ed25519@openssh.com",
  "sk-ecdsa-sha2-nistp256@openssh.com",
];
// Veřejný klíč: typ + base64 blob + volitelný
// komentář bez řídicích znaků. Soukromý klíč sem
// nikdy nepatří a formát ho odmítne.
export function validateSshPublicKey(text) {
  const m = String(text ?? "").trim().match(
    /^(\S+)\s+([A-Za-z0-9+/=]+)(?:\s+([^\x00-\x1f\x7f]{1,120}))?$/);
  if (!m || !SSH_KEY_TYPES.includes(m[1])) return null;
  let blob;
  try { blob = Buffer.from(m[2], "base64"); } catch { return null; }
  if (blob.length < 16 || blob.length > 4096 ||
      blob.toString("base64") !== m[2]) return null;
  const fingerprint = "SHA256:" + createHash("sha256")
    .update(blob).digest("base64").replace(/=+$/, "");
  return { type: m[1], key: m[2],
    comment: (m[3] ?? "").trim(), fingerprint };
}
export function expectedConfirmTarget(kind, target, params) {
  const spec = COCKPIT_ACTIONS[kind] ?? {};
  if (spec.confirm === "fingerprint") {
    return params?.fingerprint ?? "";
  }
  return target && target !== "-" ? target : kind;
}


export function ensureCockpitTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS cockpit_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      received_at TEXT NOT NULL,
      host TEXT,
      summary_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cockpit_sections (
      section TEXT PRIMARY KEY,
      received_at TEXT NOT NULL,
      data_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cockpit_actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      created_by TEXT NOT NULL,
      kind TEXT NOT NULL,
      target TEXT NOT NULL,
      reason TEXT NOT NULL,
      state TEXT NOT NULL DEFAULT 'ceka',
      claimed_at TEXT,
      finished_at TEXT,
      result TEXT
    );
  `);
  const cols = db.prepare(
    "PRAGMA table_info(cockpit_actions)").all()
    .map((c) => c.name);
  if (!cols.includes("params_json")) {
    db.exec("ALTER TABLE cockpit_actions ADD COLUMN params_json TEXT");
  }
}

const NAME = /^[A-Za-z0-9][A-Za-z0-9_.\-]{0,80}$/;
const USER = /^[a-z_][a-z0-9_\-]{0,31}$/;
const SECRET = /(token|password|heslo|secret|api[_-]?key|authorization)\s*[:=]\s*\S+/gi;

export function redactLog(text) {
  return String(text ?? "").replace(SECRET, "$1=[skryto]")
    .slice(-8000);
}

function cleanData(value, depth = 0) {
  if (depth > 6) return null;
  if (typeof value === "string") return redactLog(value).slice(0, 4000);
  if (typeof value === "number" || typeof value === "boolean" ||
      value == null) return value;
  if (Array.isArray(value)) {
    return value.slice(0, 250).map((v) => cleanData(v, depth + 1));
  }
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value).slice(0, 60)) {
      if (/token|password|heslo|secret|api[_-]?key/i.test(k)) continue;
      out[String(k).slice(0, 60)] = cleanData(v, depth + 1);
    }
    return out;
  }
  return null;
}
const num = (v) => Number.isFinite(Number(v)) && v !== null && v !== ""
  ? Number(v) : null;
function sanitizeCpu(c) {
  if (!c || typeof c !== "object") return null;
  return { usedPercent: num(c.usedPercent), load1: num(c.load1),
    load5: num(c.load5), load15: num(c.load15),
    cores: num(c.cores) };
}
function sanitizeMemory(m) {
  if (!m || typeof m !== "object") return null;
  return { usedPercent: num(m.usedPercent),
    usedBytes: num(m.usedBytes), totalBytes: num(m.totalBytes),
    availableBytes: num(m.availableBytes) };
}

// Živé hodnoty VPS pro Dashboard (1.22.68, Jiří
// 28. 12. 2026 22:22): jen počty a procenta ze
// snapshotu mostu, stáří dat pravdivě, žádné logy
// ani názvy nad rámec počtu.
export function cockpitVpsView(db, now) {
  ensureCockpitTables(db);
  const row = db.prepare(
    "SELECT * FROM cockpit_snapshots ORDER BY id DESC LIMIT 1").get();
  if (!row) return { available: false, bridgeAlive: false,
    lastSnapshotAt: null, ageSec: null, stale: true };
  const s = JSON.parse(row.summary_json);
  const ageSec = Math.round(
    (Date.parse(now) - Date.parse(row.received_at)) / 1000);
  const containers = Array.isArray(s.containers) ? s.containers : [];
  const services = Array.isArray(s.services) ? s.services : [];
  const disk0 = Array.isArray(s.disk) ? s.disk[0] : null;
  const diskPercent = disk0
    ? num(String(disk0.usePercent ?? "").replace("%", "")) : null;
  return {
    available: true,
    bridgeAlive: ageSec < 180,
    stale: ageSec >= 180,
    lastSnapshotAt: row.received_at,
    ageSec,
    host: s.host ?? null,
    uptime: s.uptime || null,
    uptimeSeconds: s.uptimeSeconds ?? null,
    cpu: s.cpu ?? null,
    memory: s.memory ?? null,
    disk: disk0 ? { usedPercent: diskPercent,
      size: disk0.size ?? null, used: disk0.used ?? null,
      avail: disk0.avail ?? null, mount: disk0.mount ?? null } : null,
    containers: {
      total: containers.length,
      running: containers.filter(
        (c) => /^Up/.test(c.status || "")).length,
      healthy: containers.filter(
        (c) => /\(healthy\)/.test(c.status || "")).length,
    },
    services: {
      total: services.length,
      running: services.filter((x) => x.active === "active").length,
      failed: services.filter((x) => x.active === "failed").length,
    },
  };
}

// Timeout zaseknuté akce (1.22.68, akce id 9
// zůstala bezi po timeoutu příkazu mostu):
// akce bezi déle než limit druhu se uzavře jako
// chyba s důvodem timeout, akce ceka déle než
// 30 minut (most nežije) také chyba. Limity
// vycházejí z timeoutů mostu (command/storage-du
// 120 s, updates-apply 900 s) + rezerva na
// doručení výsledku. Uzavření běží při každém
// snapshotu mostu, převzetí i čtení přehledu,
// takže stav nikdy nezůstane viset.
export const COCKPIT_ACTION_TIMEOUT_SEC = {
  default: 300,
  "updates-apply": 1200,
  "deploy-rollback": 900,
  ceka: 1800,
};
export function expireStaleCockpitActions(db, now) {
  ensureCockpitTables(db);
  const nowMs = Date.parse(now);
  if (!Number.isFinite(nowMs)) return { expired: [] };
  const rows = db.prepare(
    "SELECT id, kind, state, created_at, claimed_at " +
    "FROM cockpit_actions WHERE state IN ('bezi','ceka')").all();
  const expired = [];
  for (const row of rows) {
    const since = row.state === "bezi"
      ? (row.claimed_at ?? row.created_at) : row.created_at;
    const limit = row.state === "ceka"
      ? COCKPIT_ACTION_TIMEOUT_SEC.ceka
      : (COCKPIT_ACTION_TIMEOUT_SEC[row.kind] ??
        COCKPIT_ACTION_TIMEOUT_SEC.default);
    const ageSec = Math.round((nowMs - Date.parse(since)) / 1000);
    if (!Number.isFinite(ageSec) || ageSec <= limit) continue;
    const r = db.prepare(
      "UPDATE cockpit_actions SET state='chyba', finished_at=?, " +
      "result=? WHERE id=? AND state=?")
      .run(now,
        `timeout: akce ${row.state} ${ageSec} s bez výsledku ` +
        `(limit ${limit} s), uzavřena jako chyba`,
        row.id, row.state);
    if (r.changes) expired.push(row.id);
  }
  return { expired };
}

export function saveCockpitSnapshot(db, body, now) {
  expireStaleCockpitActions(db, now);
  if (!body || typeof body !== "object") {
    return { error: "invalid_body", status: 400 };
  }
  if (body.section !== undefined) {
    if (!SECTION_IDS.has(body.section)) {
      return { error: "cockpit_unknown_section", status: 400 };
    }
    const data = cleanData(body.data ?? {});
    db.prepare(`INSERT INTO cockpit_sections
      (section, received_at, data_json) VALUES (?,?,?)
      ON CONFLICT(section) DO UPDATE SET
      received_at=excluded.received_at,
      data_json=excluded.data_json`)
      .run(body.section, now, JSON.stringify(data));
    return { section: body.section, summary: { host: data?.host ?? null } };
  }
  const arr = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
  const summary = {
    host: String(body.host ?? "").slice(0, 80) || null,
    cockpitUrl: "https://cockpit.tatovacesta.cz",
    uptime: String(body.uptime ?? "").slice(0, 120),
    disk: arr(body.disk, 20),
    containers: arr(body.containers, 200),
    services: arr(body.services, 200),
    health: arr(body.health, 100),
    cpu: sanitizeCpu(body.cpu),
    memory: sanitizeMemory(body.memory),
    uptimeSeconds: num(body.uptimeSeconds),
    logs: redactLog(body.logs),
  };
  const r = db.prepare(
    "INSERT INTO cockpit_snapshots (received_at, host, summary_json) VALUES (?,?,?)")
    .run(now, summary.host, JSON.stringify(summary));
  db.prepare("DELETE FROM cockpit_snapshots WHERE id NOT IN (SELECT id FROM cockpit_snapshots ORDER BY id DESC LIMIT 200)").run();
  return { id: Number(r.lastInsertRowid), summary };
}

export function cockpitSection(db, id) {
  ensureCockpitTables(db);
  if (!SECTION_IDS.has(id)) return null;
  const row = db.prepare(
    "SELECT * FROM cockpit_sections WHERE section=?").get(id);
  return {
    id,
    label: COCKPIT_SECTIONS.find((s) => s.id === id).label,
    receivedAt: row?.received_at ?? null,
    data: row ? JSON.parse(row.data_json) : null,
  };
}

export function cockpitOverview(db, now) {
  expireStaleCockpitActions(db, now);
  const row = db.prepare(
    "SELECT * FROM cockpit_snapshots ORDER BY id DESC LIMIT 1").get();
  const sectionRows = db.prepare(
    "SELECT section, received_at FROM cockpit_sections").all();
  const byId = Object.fromEntries(
    sectionRows.map((r) => [r.section, r.received_at]));
  const lastAt = [row?.received_at,
    ...sectionRows.map((r) => r.received_at)]
    .filter(Boolean).sort().pop() ?? null;
  const actions = db.prepare(
    "SELECT * FROM cockpit_actions ORDER BY id DESC LIMIT 50").all();
  const ageSec = lastAt
    ? Math.round((Date.parse(now) - Date.parse(lastAt)) / 1000)
    : null;
  return {
    cockpitUrl: "https://cockpit.tatovacesta.cz",
    bridge: { alive: ageSec != null && ageSec < 180,
      lastSnapshotAt: lastAt, ageSec },
    sections: COCKPIT_SECTIONS.map((s) => ({
      ...s, receivedAt: byId[s.id] ?? null,
      endpoint: `cockpit/sekce/${s.id}` })),
    actionKinds: Object.keys(COCKPIT_ACTIONS),
    destructiveActions: Object.entries(COCKPIT_ACTIONS)
      .filter(([, v]) => v.destructive).map(([k]) => k),
    actions: Object.entries(COCKPIT_ACTIONS).map(
      ([kind, v]) => ({ kind,
        destructive: Boolean(v.destructive),
        target: v.target ?? "name",
        confirm: v.confirm ?? "target" })),
    fileRoots: { read: COCKPIT_FILE_READ_ROOTS,
      write: COCKPIT_FILE_WRITE_ROOTS,
      chunkBytes: COCKPIT_CHUNK_BYTES },
    sshdParams: Object.keys(SSHD_PARAMS),
    fail2banParams: Object.keys(FAIL2BAN_PARAMS),
    snapshot: row ? JSON.parse(row.summary_json) : null,
    recentActions: actions,
    note: "Čtení pro tým podle RBAC, řídicí a destruktivní akce jen brána Sofie s důvodem a auditem, destruktivní navíc opsáním cíle (confirmTarget), přihlašování do Cockpitu se nesdílí, hesla účtů jen trezor, citlivé soubory souborové akce nečtou.",
  };
}

const BACKUP_NAME =
  /^zaloha-(autonomni|control-pred)-[A-Za-z0-9_.\-]{1,80}$/;
const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^[0-9a-fA-F:]{2,45}$/;
function validIp(t) {
  if (IPV4.test(t ?? "")) {
    return t.split(".").every((x) => Number(x) <= 255);
  }
  return IPV6.test(t ?? "") && t.includes(":");
}
const WRITE_KINDS = new Set(["file-write", "file-delete"]);

function validTarget(spec, target, params, kind) {
  const t = spec.target ?? "name";
  if (t === "none") return true;
  if (t === "user") return USER.test(target ?? "");
  if (t === "unit") return target === "-" || NAME.test(target ?? "");
  if (t === "port") {
    const p = Number(target);
    return Number.isInteger(p) && p >= 1 && p <= 65535 &&
      ["tcp", "udp"].includes(params?.proto ?? "tcp");
  }
  if (t === "path") {
    if (kind === "storage-du") {
      return /^\/(home|var|opt|srv|etc)(\/[A-Za-z0-9_.\-]+)*$/
        .test(target ?? "") && !String(target).includes("..");
    }
    return validateCockpitPath(target,
      WRITE_KINDS.has(kind)) !== null;
  }
  if (t === "pid") {
    const n = Number(target);
    return Number.isInteger(n) && n > 1 && n <= 4194304 &&
      String(target) === String(n);
  }
  if (t === "ip") return validIp(target);
  if (t === "backup") return BACKUP_NAME.test(target ?? "");
  if (t === "sshd") return target === "sshd";
  if (t === "fail2ban") return target === "fail2ban";
  return NAME.test(target ?? "");
}

// Whitelist parametrů podle druhu akce (1.22.143):
// nic navíc se do fronty ani auditu nedostane a
// obsah chunku se nerediguje ani neořezává.
const PARAM_KEYS = {
  command: ["command"],
  "container-logs": ["engine", "lines"],
  "logs-query": ["lines", "priority"],
  "account-group-add": ["group"],
  "account-group-remove": ["group"],
  "firewall-allow": ["proto"],
  "firewall-deny": ["proto"],
  "file-list": ["limit", "offset"],
  "file-read": ["offset", "length"],
  "file-write": ["offset", "dataBase64", "sha256",
    "mode", "final", "expectedFileSha256"],
  "file-delete": ["expectedSha256"],
  "ssh-key-add": ["publicKey"],
  "ssh-key-remove": ["fingerprint"],
  "ssh-config-set": ["key", "value"],
  "fail2ban-ban": ["jail"],
  "fail2ban-unban": ["jail"],
  "fail2ban-set": ["jail", "key", "value"],
};
const HEX64 = /^[0-9a-f]{64}$/;
const nonNegInt = (v, max) => Number.isInteger(v) &&
  v >= 0 && v <= max;

function cleanParams(kind, raw) {
  const allowed = PARAM_KEYS[kind] ??
    (kind.startsWith("container-") ||
     kind === "restart-container" ? ["engine"] : []);
  const params = {};
  for (const k of allowed) {
    if (raw?.[k] !== undefined) params[k] = raw[k];
  }
  const bad = (message) => ({ error: "invalid_cockpit_action",
    status: 400, message });
  if (kind === "command") {
    const cmd = String(params.command ?? "");
    if (!cmd.trim() || cmd.length > 2000) {
      return bad("Akce command potřebuje params.command do 2000 znaků.");
    }
    params.command = cmd;
  }
  if (params.engine !== undefined &&
      !["docker", "podman"].includes(params.engine)) {
    return bad("params.engine smí být jen docker nebo podman.");
  }
  if (params.group !== undefined && !USER.test(params.group)) {
    return bad("params.group musí být platný název skupiny.");
  }
  if (params.lines !== undefined &&
      !nonNegInt(params.lines, 500)) {
    return bad("params.lines musí být celé číslo 0 až 500.");
  }
  if (params.priority !== undefined &&
      !["err", "warning", "info"].includes(params.priority)) {
    return bad("params.priority smí být err, warning nebo info.");
  }
  if (kind === "file-list") {
    params.limit = params.limit ?? 100;
    params.offset = params.offset ?? 0;
    if (!nonNegInt(params.limit, 200) || params.limit < 1 ||
        !nonNegInt(params.offset, 100000)) {
      return bad("file-list: limit 1 až 200, offset od 0.");
    }
  }
  if (kind === "file-read") {
    params.offset = params.offset ?? 0;
    params.length = params.length ?? COCKPIT_CHUNK_BYTES;
    if (!nonNegInt(params.offset, 2 ** 40) ||
        !nonNegInt(params.length, COCKPIT_CHUNK_BYTES) ||
        params.length < 1) {
      return bad(`file-read: offset od 0, length 1 až ${COCKPIT_CHUNK_BYTES}.`);
    }
  }
  if (kind === "file-write") {
    params.offset = params.offset ?? 0;
    params.mode = params.mode ?? "pwrite";
    params.final = params.final === true;
    if (!nonNegInt(params.offset, 2 ** 40) ||
        !["truncate", "append", "pwrite"].includes(params.mode) ||
        (params.mode === "truncate" && params.offset !== 0) ||
        (params.mode === "append" && params.offset !== 0)) {
      return bad("file-write: mode truncate/append jen s offset 0, jinak pwrite.");
    }
    const b64 = String(params.dataBase64 ?? "");
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64) ||
        b64.length % 4 !== 0) {
      return bad("file-write: dataBase64 není platné base64.");
    }
    const data = Buffer.from(b64, "base64");
    if (data.length > COCKPIT_CHUNK_BYTES ||
        data.toString("base64") !== b64) {
      return bad(`file-write: chunk smí mít nejvýš ${COCKPIT_CHUNK_BYTES} B.`);
    }
    const sha = createHash("sha256").update(data).digest("hex");
    if (params.sha256 !== sha) {
      return bad("file-write: params.sha256 nesedí s obsahem chunku.");
    }
    if (params.expectedFileSha256 !== undefined &&
        (!params.final || !HEX64.test(params.expectedFileSha256))) {
      return bad("file-write: expectedFileSha256 jen u final chunku, 64 hex.");
    }
  }
  if (kind === "file-delete" &&
      params.expectedSha256 !== undefined &&
      !HEX64.test(params.expectedSha256)) {
    return bad("file-delete: expectedSha256 musí být 64 hex.");
  }
  if (kind === "ssh-key-add") {
    const key = validateSshPublicKey(params.publicKey);
    if (!key) {
      return bad("ssh-key-add: params.publicKey musí být platný veřejný klíč (typ, base64, komentář), soukromý nikdy.");
    }
    params.publicKey = `${key.type} ${key.key}` +
      (key.comment ? ` ${key.comment}` : "");
    params.fingerprint = key.fingerprint;
  }
  if (kind === "ssh-key-remove" &&
      !/^SHA256:[A-Za-z0-9+/]{43}$/.test(params.fingerprint ?? "")) {
    return bad("ssh-key-remove: params.fingerprint ve tvaru SHA256:…");
  }
  if (kind === "ssh-config-set") {
    const key = String(params.key ?? "").toLowerCase();
    const validate = SSHD_PARAMS[key];
    const value = validate
      ? validate(String(params.value ?? "").toLowerCase()) : null;
    if (!validate || value === null) {
      return bad("ssh-config-set: povolené klíče " +
        Object.keys(SSHD_PARAMS).join(", ") +
        " s platnou hodnotou.");
    }
    params.key = key;
    params.value = value;
  }
  if (kind.startsWith("fail2ban-")) {
    params.jail = params.jail ?? "sshd";
    if (!/^[a-z0-9][a-z0-9_.\-]{0,40}$/.test(params.jail)) {
      return bad("fail2ban: neplatný název jailu.");
    }
    if (kind === "fail2ban-set") {
      const validate = FAIL2BAN_PARAMS[params.key];
      const value = validate
        ? validate(String(params.value ?? "")) : null;
      if (!validate || value === null) {
        return bad("fail2ban-set: povolené klíče " +
          Object.keys(FAIL2BAN_PARAMS).join(", ") + ".");
      }
      params.value = value;
    }
  }
  return { params };
}

// Allowlist bezpecnych ctecich prikazu 31.12.2026: jen ty bez brany;
// vse ostatni je citlive a jde branou Sofie. Bez shell metaznaku.
export const COCKPIT_SAFE_COMMANDS=[/^(hostname|whoami|id|date|uptime|uname( -[a-z]+)?|df( -h)?|free( -[mh])?|ps aux|systemctl (status|is-active|is-enabled) [A-Za-z0-9@._-]+|systemctl list-units --failed|docker ps( -a)?|docker stats --no-stream|journalctl -n [0-9]{1,3} --no-pager|ip( -br)? (a|addr|route)|ss -tlnp)$/];
export function classifyCockpitCommand(cmd){const c=String(cmd??'').trim();if(!c||/[;&|<>`$]/.test(c))return{tier:'brana',reason:'shell-metaznaky'};return COCKPIT_SAFE_COMMANDS.some(r=>r.test(c))?{tier:'bezpecny',reason:'allowlist'}:{tier:'brana',reason:'mimo-allowlist'};}
export function createCockpitAction(db, body, actor, now) {
  ensureCockpitTables(db);
  const kind = body?.kind;
  const spec = COCKPIT_ACTIONS[kind];
  if (!spec) {
    return { error: "invalid_cockpit_action", status: 400,
      message: "Neznámý druh akce Cockpitu." };
  }
  const cleaned = cleanParams(kind,
    (body?.params && typeof body.params === "object")
      ? body.params : {});
  if (cleaned.error) return cleaned;
  const params = cleaned.params;
  if (!validTarget(spec, body?.target, params, kind) ||
      !String(body?.reason ?? "").trim()) {
    return { error: "invalid_cockpit_action", status: 400,
      message: "Akce potřebuje platný kind, cíl v povolených " +
        "kořenech a důvod." };
  }
  const target = (spec.target ?? "name") === "none"
    ? "-" : String(body.target);
  // Destruktivní potvrzení opsáním cíle (1.22.143):
  // confirm:true nestačí, confirmTarget musí přesně
  // sedět s cílem (u odebrání klíče s otiskem, u akcí
  // bez cíle s názvem akce).
  if (spec.destructive) {
    const expected = expectedConfirmTarget(kind, target, params);
    if (body.confirm !== true ||
        body.confirmTarget !== expected) {
      return { error: "cockpit_confirm_required", status: 400,
        message: `Destruktivní akce potřebuje confirm:true a ` +
          `confirmTarget přesně „${expected}“ (opsání cíle).` };
    }
  }
  const paramsJson = JSON.stringify(params);
  if (paramsJson.length > 3900) {
    return { error: "invalid_cockpit_action", status: 400,
      message: "Parametry akce jsou moc velké, chunk zmenši." };
  }
  const r = db.prepare(
    `INSERT INTO cockpit_actions
     (created_at, created_by, kind, target, reason, params_json)
     VALUES (?,?,?,?,?,?)`)
    .run(now, actor, kind, target,
      String(body.reason).slice(0, 500), paramsJson);
  return { action: db.prepare(
    "SELECT * FROM cockpit_actions WHERE id=?")
    .get(Number(r.lastInsertRowid)) };
}

export function getCockpitAction(db, id) {
  ensureCockpitTables(db);
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1) return null;
  const row = db.prepare(
    "SELECT * FROM cockpit_actions WHERE id=?").get(n);
  if (!row) return null;
  return { ...row,
    params: row.params_json ? JSON.parse(row.params_json) : {} };
}

export function claimCockpitAction(db, now) {
  expireStaleCockpitActions(db, now);
  const row = db.prepare(
    "SELECT * FROM cockpit_actions WHERE state='ceka' ORDER BY id LIMIT 1").get();
  if (!row) return { action: null };
  const r = db.prepare(
    "UPDATE cockpit_actions SET state='bezi', claimed_at=? WHERE id=? AND state='ceka'")
    .run(now, row.id);
  if (!r.changes) return { action: null };
  return { action: { ...row, state: "bezi", claimed_at: now,
    params: row.params_json ? JSON.parse(row.params_json) : {} } };
}

export function reportCockpitAction(db, body, now) {
  expireStaleCockpitActions(db, now);
  const id = Number(body?.id);
  if (!Number.isInteger(id)) {
    return { error: "invalid_cockpit_action", status: 400 };
  }
  const state = body.ok ? "hotovo" : "chyba";
  const r = db.prepare(
    "UPDATE cockpit_actions SET state=?, finished_at=?, result=? WHERE id=? AND state='bezi'")
    .run(state, now, redactLog(body.result).slice(0, 4000), id);
  if (!r.changes) {
    return { error: "cockpit_action_not_running", status: 409 };
  }
  return { action: db.prepare(
    "SELECT * FROM cockpit_actions WHERE id=?").get(id) };
}
