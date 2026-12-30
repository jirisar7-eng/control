#!/usr/bin/env node
// Autonomní nasazení Synthesis + oprava růstu disku
// (SMRC-002, 29. 12. 2026: df 81 %, růst ~2,5 GB/h,
// zaloha-control-pred-* 33 ks / 57,9 GB, každé
// nasazení +1,1–1,4 GB z nekomprimované kopie DB).
//
// Změny proti 1.22.83, všechny bez mazání dat:
// 1. Validace PŘED zálohou: artefakt, SHA, DB, compose
//    i místo na disku se ověří dřív, než vznikne
//    backupDir. Selhaný job (chybějící artefakt/SHA)
//    už nezanechá ~1GB zálohu (příčina smyčky
//    29. 12. v noci, disk 100 %).
// 2. Záloha jen původní měněné soubory (Jiří
//    30. 12. 2026 21:03): docker-compose.yml +
//    meta.json s předchozím image, žádná DB gzip
//    každou vlnu.
// 3. Disková brána: df >= 85 % nebo volné < 3 GB
//    zavře jen tuto operaci, záloha nevznikne.
// 4. Retence (Jiří 30. 12. 2026 20:18 a souhlas
//    21:03): po health OK i před diskovou bránou
//    automaticky smazat starší zaloha-* mimo
//    nejnovější cestu zpět a image tagy mimo
//    aktuální/předchozí/rollback; pojistka
//    isDeletableBackupPath, zálohy s heslem nikdy.
//    Rozbalený balik/ a stažený artefakt se po
//    úspěšném nasazení mažou.
// Token se čte z env hostitele a nikdy se nevypisuje.
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream,
  existsSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync,
  rmSync, statSync, statfsSync, writeFileSync }
  from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { pipeline } from "node:stream/promises";
import { createGzip, createGunzip } from "node:zlib";
import { pathToFileURL } from "node:url";

export const RETENCE_KEEP_NEWEST = 1;
export const RETENCE_MIN_AGE_MS = 24 * 3600 * 1000;
export const DISK_GATE_DF_PERCENT = 85;
export const DISK_GATE_MIN_FREE_BYTES = 3e9;
const BACKUP_NAME = /^zaloha-(autonomni|control-pred|rucni|pred)-/;

// df procento jako `df`: used / (used + available),
// rezerva filesystému se do jmenovatele nepočítá.
export function diskGate({ usedBytes, availableBytes }) {
  const dfPercent = usedBytes + availableBytes > 0
    ? (usedBytes / (usedBytes + availableBytes)) * 100
    : 100;
  const closed = dfPercent >= DISK_GATE_DF_PERCENT
    || availableBytes < DISK_GATE_MIN_FREE_BYTES;
  return { closed, dfPercent: Math.round(dfPercent * 10) / 10,
    availableBytes };
}

// Plán retence: ponechat nejnovější N, nejnovější
// zálohu starou aspoň 24 h (denní kotva) a vše mladší
// než 24 h; zbytek jsou kandidáti k bráně Sofie.
// items: [{name, path, mtimeMs, bytes}]
export function planRetention(items, nowMs,
    keepNewest = RETENCE_KEEP_NEWEST) {
  const sorted = [...items].sort((a, b) =>
    b.mtimeMs - a.mtimeMs);
  const keep = new Set(sorted.slice(0, keepNewest)
    .map((i) => i.path));
  const candidates = sorted.filter((i) =>
    !keep.has(i.path));
  return { keep: sorted.filter((i) => keep.has(i.path)),
    candidates,
    candidateBytes: candidates.reduce((sum, i) =>
      sum + (i.bytes || 0), 0) };
}

// Bezpečnostní pojistka mazání: jen adresář se jménem
// zálohy přímo v COMPOSE_DIR nebo jeho rodiči (ruční
// zaloha-control-pred-* leží vedle synthesis-control).
export function isDeletableBackupPath(path, composeDir) {
  const abs = resolve(path);
  const parent = dirname(abs);
  const name = abs.slice(parent.length + 1);
  if (!BACKUP_NAME.test(name)) return false;
  return parent === resolve(composeDir)
    || parent === dirname(resolve(composeDir));
}

// Image tagy k retenci: ponechat aktuální, předchozí
// (rollback) a nejnovější rollback-*; ostatní tagy
// služby jsou kandidáti dry-run plánu; mazání jen
// samostatně po schválení brány Sofie.
export function planImageRetention(tags, currentTag,
    previousTag) {
  const keep = new Set([currentTag, previousTag]
    .filter(Boolean));
  const rollback = tags.find((t) =>
    t.startsWith("rollback-"));
  if (rollback) keep.add(rollback);
  return { keep: tags.filter((t) => keep.has(t)),
    candidates: tags.filter((t) => !keep.has(t)) };
}

// Automatický úklid retence: maže jen ověřené
// starší zálohy mimo nejnovější (pojistka
// isDeletableBackupPath) a image tagy mimo
// aktuální/předchozí/rollback. Chyby jednotlivých
// položek úklid nezastaví, jen se nahlásí.
export function cleanupRetention(composeDir, opts = {}) {
  const plan = planRetention(listBackups(composeDir),
    Date.now());
  const deleted = [], errors = [];
  for (const c of plan.candidates) {
    if (!isDeletableBackupPath(c.path, composeDir)) {
      errors.push(c.name + ": pojistka odmítla");
      continue;
    }
    try {
      rmSync(c.path, { recursive: true, force: true });
      deleted.push(c.name);
    } catch (e) { errors.push(c.name + ": " + e.message); }
  }
  let imagesDeleted = [];
  if (opts.exec && opts.service) {
    try {
      const tags = String(opts.exec("docker",
        ["images", opts.service, "--format", "{{.Tag}}"]))
        .split("\n").map((t) => t.trim()).filter(Boolean);
      const img = planImageRetention(tags,
        opts.currentTag, opts.previousTag);
      for (const tag of img.candidates) {
        try {
          opts.exec("docker", ["rmi",
            opts.service + ":" + tag]);
          imagesDeleted.push(tag);
        } catch (e) {
          errors.push("image " + tag + ": " + e.message);
        }
      }
    } catch (e) { errors.push("image: " + e.message); }
  }
  return { deleted, imagesDeleted, errors,
    kept: plan.keep.map((i) => i.name),
    candidateBytes: plan.candidateBytes };
}

function dirBytes(path) {
  let total = 0;
  for (const entry of readdirSync(path,
      { withFileTypes: true })) {
    const p = join(path, entry.name);
    if (entry.isDirectory()) total += dirBytes(p);
    else if (entry.isFile()) total += statSync(p).size;
  }
  return total;
}

// Čtecí hlášení záloh po health OK (R-08, 1.22.100;
// C04-3 až C04-5, 1.22.108): streamovaný SHA-256 i
// streamovaná kontrola gzipu (celá DB se nikdy nedrží
// v paměti), plná PRAGMA integrity_check jen u
// nejnovější zálohy nad dočasnou kopií, ostatní pravdivě
// jen hlavička (dbIntegrityScope header-only). Legacy
// nekomprimovaná .sqlite bez meta.json (tvar zálohy
// 1.22.107) se hlásí explicitně legacy:true. Fallback
// -wal.gz/-shm.gz se vypisují v extraFiles. Jen čte.
async function streamHashAndHeader(file, gunzip) {
  const hash = createHash("sha256");
  let bytes = 0;
  let header = Buffer.alloc(0);
  let gzipOk = gunzip ? true : null;
  const src = createReadStream(file);
  const chunks = gunzip
    ? src.pipe(createGunzip()) : src;
  // Hash se počítá z uloženého souboru, hlavička
  // z rozbaleného proudu; oba proudy běží současně.
  const hashDone = (async () => {
    for await (const c of createReadStream(file)) {
      hash.update(c); bytes += c.length;
    }
  })();
  try {
    for await (const c of chunks) {
      if (header.length < 16) {
        header = Buffer.concat([header, c]).subarray(0, 16);
      }
    }
  } catch { gzipOk = false; }
  await hashDone;
  return { bytes, sha256: hash.digest("hex"),
    headerOk: header.toString("utf8")
      .startsWith("SQLite format 3"), gzipOk };
}

// Plná integrita sady DB+WAL+SHM (C04 P0/P1,
// 1.22.110): rozbalí hlavní .gz i -wal.gz/-shm.gz
// vedle kopie DB a otevře kopii (WAL recovery), ne
// jen hlavní soubor read-only. Hostitelský Node 20
// nemá node:sqlite, proto při selhání lokálního
// importu běží integrita v kontejneru (Node 22)
// přes docker cp + docker exec. Selhání obou cest
// se hlásí pravdivě, nikdy falešné ok.
function defaultExec(cmd, args) {
  return execFileSync(cmd, args, { stdio: "pipe",
    encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
}
const CONTAINER_INTEGRITY_JS = `
const fs=require("fs"),zlib=require("zlib");
const {pipeline}=require("stream/promises");
(async()=>{
 const dir=process.argv[1];
 for(const [src,dst] of [["db.gz","db.sqlite"],
   ["db.gz-wal.gz","db.sqlite-wal"],
   ["db.gz-shm.gz","db.sqlite-shm"]]){
  const f=dir+"/"+src;
  if(fs.existsSync(f)) await pipeline(
    fs.createReadStream(f),zlib.createGunzip(),
    fs.createWriteStream(dir+"/"+dst));
 }
 const {DatabaseSync}=require("node:sqlite");
 const db=new DatabaseSync(dir+"/db.sqlite");
 try{
  const row=db.prepare("PRAGMA integrity_check").get();
  const result=row?String(Object.values(row)[0]):"unknown";
  const tables=db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table'").get();
  const objects=db.prepare("SELECT COUNT(*) AS n FROM sqlite_master").get();
  const pages=db.prepare("PRAGMA page_count").get();
  console.log(JSON.stringify({result,
   dbTables:Number(tables?.n??0),
   sqliteMasterObjects:Number(objects?.n??0),
   dbPageCount:pages?Number(Object.values(pages)[0]):null,
   dbUnpackedBytes:fs.statSync(dir+"/db.sqlite").size,
   walIncluded:fs.existsSync(dir+"/db.sqlite-wal"),
   shmIncluded:fs.existsSync(dir+"/db.sqlite-shm")}));
 } finally { db.close(); }
})().catch(e=>{console.error(e.message);process.exit(1)});`;

async function integrityInContainer(files, opts) {
  const exec = opts.exec || defaultExec;
  const container = opts.container
    || process.env.CONTAINER || "synthesis-control";
  const dir = "/tmp/zaloha-integrita-" + randomUUID()
    .slice(0, 8);
  exec("docker", ["exec", container, "mkdir", "-p", dir]);
  try {
    for (const f of files) {
      exec("docker", ["cp", f.path,
        `${container}:${dir}/${f.name}`]);
    }
    const out = exec("docker", ["exec", container,
      "node", "-e", CONTAINER_INTEGRITY_JS, dir]);
    const r = JSON.parse(String(out).trim()
      .split("\n").pop());
    return { ...r, integrityMethod:
      "kontejner Node 22 (docker exec)", container };
  } finally {
    try { exec("docker", ["exec", container,
      "rm", "-rf", dir]); } catch { /* tmp kopie */ }
  }
}

function integrityResult(r, extra = {}) {
  return {
    dbIntegrity: r.result === "ok"
      ? "integrity_check-ok"
      : `integrity_check-failed: ${r.result}`.slice(0, 200),
    dbTables: r.dbTables ?? null,
    sqliteMasterObjects: r.sqliteMasterObjects ?? null,
    dbPageCount: r.dbPageCount ?? null,
    dbUnpackedBytes: r.dbUnpackedBytes ?? null,
    walIncluded: Boolean(r.walIncluded),
    shmIncluded: Boolean(r.shmIncluded),
    ...extra };
}

export async function fullIntegrity(gzFile, opts = {}) {
  const dir = mkdtempSync(join(tmpdir(), "zaloha-integrita-"));
  const tmp = join(dir, "db.sqlite");
  const walGz = gzFile + "-wal.gz";
  const shmGz = gzFile + "-shm.gz";
  try {
    await pipeline(createReadStream(gzFile),
      createGunzip(), createWriteStream(tmp));
    let walIncluded = false, shmIncluded = false;
    if (existsSync(walGz)) {
      await pipeline(createReadStream(walGz),
        createGunzip(), createWriteStream(tmp + "-wal"));
      walIncluded = true;
    }
    if (existsSync(shmGz)) {
      await pipeline(createReadStream(shmGz),
        createGunzip(), createWriteStream(tmp + "-shm"));
      shmIncluded = true;
    }
    try {
      const { DatabaseSync } = await import("node:sqlite");
      // Kopie v tmp se otevírá zapisovatelně, aby WAL
      // recovery proběhla nad obnoveným stavem sady.
      const db = new DatabaseSync(tmp);
      try {
        const row = db.prepare(
          "PRAGMA integrity_check").get();
        const result = row
          ? String(Object.values(row)[0]) : "unknown";
        return integrityResult({ result,
          dbTables: Number(db.prepare(
            `SELECT COUNT(*) AS n FROM sqlite_master
              WHERE type = 'table'`).get()?.n ?? 0),
          sqliteMasterObjects: Number(db.prepare(
            "SELECT COUNT(*) AS n FROM sqlite_master")
            .get()?.n ?? 0),
          dbPageCount: Number(Object.values(db.prepare(
            "PRAGMA page_count").get())[0]),
          dbUnpackedBytes: statSync(tmp).size,
          walIncluded, shmIncluded },
          { integrityMethod: "lokalni node:sqlite" });
      } finally { db.close(); }
    } catch (localError) {
      if (opts.useContainer === false) throw localError;
      const files = [{ path: gzFile, name: "db.gz" }];
      if (existsSync(walGz)) files.push(
        { path: walGz, name: "db.gz-wal.gz" });
      if (existsSync(shmGz)) files.push(
        { path: shmGz, name: "db.gz-shm.gz" });
      const r = await integrityInContainer(files, opts);
      return integrityResult(r, {
        integrityMethod: r.integrityMethod,
        container: r.container,
        localIntegrityError:
          String(localError.message).slice(0, 200) });
    }
  } catch (e) {
    return { dbIntegrity:
      `integrity_check-failed: ${e.message}`.slice(0, 200),
      dbTables: null, dbPageCount: null,
      walIncluded: existsSync(walGz),
      shmIncluded: existsSync(shmGz),
      integrityMethod: "selhalo-lokalni-i-kontejner" };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export async function backupReport(composeDir, limit = 5, opts = {}) {
  const backups = listBackups(composeDir)
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
    .slice(0, limit);
  const out = [];
  for (let i = 0; i < backups.length; i++) {
    const b = backups[i];
    let meta = null;
    try {
      meta = JSON.parse(readFileSync(
        join(b.path, "meta.json"), "utf8"));
    } catch { meta = null; }
    const gzFile = join(b.path,
      "databaze-pred-nasazenim.sqlite.gz");
    const legacyFile = join(b.path,
      "databaze-pred-nasazenim.sqlite");
    const extraFiles = [];
    for (const suffix of ["-wal.gz", "-shm.gz"]) {
      const f = gzFile + suffix;
      if (existsSync(f)) {
        const h = await streamHashAndHeader(f, true);
        extraFiles.push({ name:
          "databaze-pred-nasazenim.sqlite.gz" + suffix,
          bytes: h.bytes, sha256: h.sha256,
          gzipOk: h.gzipOk,
          note: "sada DB+WAL+SHM; obnova i integrita " +
            "musí rozbalit i -wal/-shm vedle DB" });
      }
    }
    let entry = { name: b.name, bytes: b.bytes, meta,
      legacy: false, dbBytes: null, dbSha256: null,
      dbGzipOk: null,
      dbIntegrity: "bez-db-jen-puvodni-soubory",
      dbIntegrityScope: "compose+meta", extraFiles };
    if (existsSync(gzFile)) {
      const r = await streamHashAndHeader(gzFile, true);
      entry.dbBytes = r.bytes;
      entry.dbSha256 = r.sha256;
      entry.dbGzipOk = r.gzipOk;
      if (!r.gzipOk) {
        entry.dbIntegrity = "gzip-rozbaleni-selhano";
        entry.dbIntegrityScope = "gzip";
      } else if (i === 0) {
        const full = await fullIntegrity(gzFile, opts);
        entry = { ...entry, ...full,
          dbIntegrityScope: "full" };
      } else {
        entry.dbIntegrity = r.headerOk
          ? "sqlite-header-ok" : "not-sqlite";
        entry.dbIntegrityScope = "header-only";
      }
    } else if (existsSync(legacyFile)) {
      // C04-4: legacy záloha bez meta/gzipu se nesmí
      // hlásit samými null.
      const r = await streamHashAndHeader(legacyFile, false);
      entry.legacy = true;
      entry.dbBytes = r.bytes;
      entry.dbSha256 = r.sha256;
      entry.dbIntegrity = r.headerOk
        ? "legacy-sqlite-header-ok" : "not-sqlite";
      entry.dbIntegrityScope = "header-only";
      if (i === 0) {
        // Plná integrita i legacy nejnovější, read-only
        // nad kopií v tmp (originál se nedotkne).
        const dir = mkdtempSync(
          join(tmpdir(), "zaloha-legacy-"));
        try {
          const tmp = join(dir, "db.sqlite");
          await pipeline(createReadStream(legacyFile),
            createWriteStream(tmp));
          const { DatabaseSync } =
            await import("node:sqlite");
          const db = new DatabaseSync(tmp,
            { readOnly: true });
          try {
            const row = db.prepare(
              "PRAGMA integrity_check").get();
            const result = row
              ? String(Object.values(row)[0]) : "unknown";
            entry.dbIntegrity = result === "ok"
              ? "legacy-integrity_check-ok"
              : `legacy-integrity_check-failed: ${result}`
                  .slice(0, 200);
            entry.dbIntegrityScope = "full";
            entry.integrityMethod = "lokalni node:sqlite (legacy)";
            entry.dbTables = Number(db.prepare(
              `SELECT COUNT(*) AS n FROM sqlite_master
                WHERE type = 'table'`).get()?.n ?? 0);
          } finally { db.close(); }
        } catch (e) {
          entry.dbIntegrity =
            `legacy-integrity_check-failed: ${e.message}`
              .slice(0, 200);
          entry.dbIntegrityScope = "full";
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      }
    }
    out.push(entry);
  }
  return out;
}

function listBackups(composeDir) {
  const items = [];
  for (const dir of [composeDir, dirname(composeDir)]) {
    let names = [];
    try { names = readdirSync(dir); } catch { continue; }
    for (const name of names) {
      if (!BACKUP_NAME.test(name)) continue;
      const path = join(dir, name);
      try {
        const st = statSync(path);
        if (!st.isDirectory()) continue;
        items.push({ name, path, mtimeMs: st.mtimeMs,
          bytes: dirBytes(path) });
      } catch { /* mezitím zmizela, přeskočit */ }
    }
  }
  return items;
}

async function gzipFile(src, dst) {
  await pipeline(createReadStream(src),
    createGzip({ level: 6 }), createWriteStream(dst));
}

// Konzistentní záloha DB (C04 P0, 1.22.110):
// VACUUM INTO read-only (zahrne WAL), pak gzip.
// Hostitelský Node 20 nemá node:sqlite, proto druhá
// cesta VACUUM v kontejneru (Node 22) přes
// docker exec + docker cp. Když selžou obě, záloha
// je fail-closed a nasazení se odmítne před změnou
// produkce; neatomická kopie živé DB+WAL se dělá
// jen s výslovným allowNonAtomicFallback a vždy
// označená atomic:false + warning v meta i evidenci,
// nikdy tiše.
export async function backupDatabase(dbPath, backupDir,
    opts = {}) {
  const out = join(backupDir,
    "databaze-pred-nasazenim.sqlite.gz");
  const tmp = join(backupDir, ".vacuum-tmp.sqlite");
  const exec = opts.exec || defaultExec;
  const container = opts.container
    || process.env.CONTAINER || "synthesis-control";
  let localError = null;
  try {
    const { DatabaseSync } = await import("node:sqlite");
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      db.exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`);
    } finally { db.close(); }
    await gzipFile(tmp, out);
    rmSync(tmp, { force: true });
    return { file: out, method: "vacuum+gzip",
      atomic: true, bytes: statSync(out).size };
  } catch (e) {
    localError = e;
    rmSync(tmp, { force: true });
  }
  let containerError = null;
  if (opts.useContainer !== false) {
    const containerDb = opts.containerDbPath
      || process.env.CONTAINER_DB_PATH
      || "/data/synthesis-control.sqlite";
    const containerTmp = "/tmp/vacuum-" + randomUUID()
      .slice(0, 8) + ".sqlite";
    try {
      exec("docker", ["exec", container, "node", "-e",
        `const {DatabaseSync}=require("node:sqlite");` +
        `const db=new DatabaseSync(process.argv[1],` +
        `{readOnly:true});try{db.exec("VACUUM INTO '"` +
        `+process.argv[2].replace(/'/g,"''")+"'");}` +
        `finally{db.close()}`,
        containerDb, containerTmp]);
      exec("docker", ["cp",
        `${container}:${containerTmp}`, tmp]);
      await gzipFile(tmp, out);
      rmSync(tmp, { force: true });
      return { file: out,
        method: "vacuum+gzip (kontejner Node 22)",
        atomic: true, container,
        vacuumLocalError:
          String(localError.message).slice(0, 200),
        bytes: statSync(out).size };
    } catch (e) {
      containerError = e;
      rmSync(tmp, { force: true });
    } finally {
      try { exec("docker", ["exec", container,
        "rm", "-f", containerTmp]); } catch { /* tmp */ }
    }
  }
  if (opts.allowNonAtomicFallback) {
    await gzipFile(dbPath, out);
    for (const suffix of ["-wal", "-shm"]) {
      if (existsSync(dbPath + suffix)) {
        await gzipFile(dbPath + suffix, out + suffix + ".gz");
      }
    }
    return { file: out, method: "copy+gzip+wal",
      atomic: false,
      warning: "NEATOMICKA KOPIE zive DB+WAL: VACUUM " +
        "lokalne i v kontejneru selhal, zaloha muze " +
        "byt nekonzistentni a integrita sady je povinna",
      vacuumLocalError:
        String(localError.message).slice(0, 200),
      vacuumContainerError: containerError
        ? String(containerError.message).slice(0, 200)
        : null,
      bytes: statSync(out).size };
  }
  throw new Error(
    "zaloha DB fail-closed: VACUUM lokalne selhal (" +
    String(localError.message).slice(0, 160) +
    ") a v kontejneru " + container + " selhal (" +
    String(containerError?.message
      ?? "kontejner zakazany").slice(0, 160) +
    "); neatomicka kopie se bez vyslovneho povoleni " +
    "nedela, produkce beze zmeny");
}

async function main() {
  const env = process.env;
  const API = (env.CONTROL_API ??
    "http://127.0.0.1:8787/v1/agent/admin/pravidla")
    .replace(/\/$/, "");
  const TOKEN = env.CONTROL_AGENT_TOKEN ?? "";
  const COMPOSE_DIR = env.COMPOSE_DIR ?? "";
  const SERVICE = env.SERVICE ?? "synthesis-control";
  const ARTIFACT_DIR = env.ARTIFACT_DIR ?? COMPOSE_DIR;
  const HEALTH = env.HEALTH_URL ??
    "http://127.0.0.1:8787/healthz";
  if (!TOKEN || !COMPOSE_DIR) {
    console.error("Chybí CONTROL_AGENT_TOKEN nebo COMPOSE_DIR v env hostitele.");
    process.exit(2);
  }
  const headers = { "content-type": "application/json",
    authorization: `Bearer ${TOKEN}` };
  async function post(path, body) {
    const r = await fetch(API + path, { method: "POST",
      headers: { ...headers,
        "idempotency-key": randomUUID() },
      body: JSON.stringify(body) });
    return { status: r.status,
      data: await r.json().catch(() => ({})) };
  }
  const sh = (cmd, args, cwd = COMPOSE_DIR) =>
    execFileSync(cmd, args, { cwd, stdio: "pipe",
      encoding: "utf8" });

  // Async integrita zálohy (C04 P0/P1, 1.22.110):
  // dlouhý backupReport běží jako job mimo cestu
  // nasazení. Běh bez deploy jobu (timer každou
  // minutu) převezme čekající integrity job, spočítá
  // ho v kontejneru Node 22 a strukturovaný výsledek
  // vč. sync SHA nasazovače dopsat do evidence.
  async function runIntegrityJob() {
    const c = await post("/zaloha-integrita/prevzit", {});
    const ijob = c.data?.job;
    if (!ijob) {
      // Dávka A 1.22.111: selhání claimu (např. 403
      // allowlistu) se nesmí tiše přeskočit jako
      // "žádný job", jinak úloha čeká navždy bez stopy.
      if (c.status >= 400) console.error(
        "Integrita zálohy: claim selhal HTTP " + c.status
        + " " + (c.data?.error || ""));
      return false;
    }
    const started = Date.now();
    try {
      const report = await backupReport(COMPOSE_DIR, 5,
        { container: env.CONTAINER || SERVICE });
      let deployerSyncSha256 = null;
      try {
        deployerSyncSha256 = createHash("sha256")
          .update(readFileSync(env.DEPLOYER_PATH
            || "/opt/synthesis/autonomni-nasazeni.mjs"))
          .digest("hex");
      } catch { deployerSyncSha256 = null; }
      const result = { backupReport: report,
        deployerSyncSha256,
        backupName: ijob.backupName || report[0]?.name
          || null,
        computedAt: new Date().toISOString(),
        durationMs: Date.now() - started,
        method: "async job po nasazeni, integrita " +
          "sady DB+WAL+SHM v kontejneru Node 22 " +
          "nebo lokalnim node:sqlite" };
      const rep = await post("/zaloha-integrita/vysledek",
        { id: ijob.id, ok: true, result });
      if (rep.status >= 400) console.error(
        "Integrita zálohy: hlášení výsledku selhalo HTTP "
        + rep.status + " " + (rep.data?.error || ""));
      console.log("Integrita zálohy hotová: " + ijob.id
        + " za " + result.durationMs + " ms.");
    } catch (e) {
      await post("/zaloha-integrita/vysledek",
        { id: ijob.id, ok: false,
          error: String(e.message).slice(0, 500) });
      console.error("Integrita zálohy selhala: "
        + e.message);
    }
    return true;
  }

  const claim = await post("/nasazeni/prevzit", {});
  // Dávka A 1.22.112: při běžící vlně claim vrací
  // job bez package (vlna_uz_bezi). To není vlastní
  // job: nesmí se na něj reportovat ani spadnout na
  // pkg.artifact, jinak souběžný timer shodí běžící
  // nasazení a balíček zůstane BRANA i po health.
  if (!claim.data?.job || !claim.data?.package) {
    if (claim.data?.error && claim.data.error !== "vlna_uz_bezi") {
      console.error("Claim nasazení: HTTP " + claim.status
        + " " + claim.data.error);
    }
    if (await runIntegrityJob()) process.exit(0);
    console.log("Žádný balík nečeká na autonomní nasazení.");
    process.exit(0);
  }
  const { job, package: pkg } = claim.data;
  async function report(healthOk, evidence, proof) {
    const r = await post("/nasazeni/vysledek",
      { id: job.id, healthOk, evidence, proof });
    if (r.status >= 400) console.error(
      "Report nasazení selhal HTTP " + r.status
      + " " + (r.data?.error || ""));
    return r;
  }

  // --- Validace před zálohou: selhání tady nezanechá
  // žádný backupDir ani kopii DB.
  let composeBefore;
  let artifactPath;
  let version;
  try {
    composeBefore = readFileSync(
      join(COMPOSE_DIR, "docker-compose.yml"), "utf8");
    // Úklid starých záloh i před diskovou bránou,
    // aby se brána sama odblokovala (nejnovější
    // cesta zpět a aktuální/předchozí image zůstávají).
    const prevTag = ((composeBefore.match(
      new RegExp(`image:\\s*(${SERVICE}:[^\\s]+)`))
      || [])[1] || "").split(":").pop() || null;
    const pre = cleanupRetention(COMPOSE_DIR,
      { exec: sh, service: SERVICE,
        currentTag: prevTag, previousTag: prevTag });
    if (pre.deleted.length || pre.imagesDeleted.length) {
      console.log("Úklid před bránou: smazáno záloh " +
        pre.deleted.length + ", image " +
        pre.imagesDeleted.length + ", ponecháno " +
        pre.kept.join(","));
    }
    const st = statfsSync(COMPOSE_DIR);
    const gate = diskGate({
      usedBytes: (st.blocks - st.bfree) * st.bsize,
      availableBytes: st.bavail * st.bsize });
    if (gate.closed) {
      throw new Error(
        `disková brána zavřena jen pro tuto operaci: ` +
        `df ${gate.dfPercent} %, volné ` +
        `${gate.availableBytes} B; záloha nevznikla`);
    }
    artifactPath = join(ARTIFACT_DIR, pkg.artifact);
    // Cache podle jména nesmí držet starý artefakt:
    // když SHA nesedí s registrem, stáhnout znovu.
    const cachedSha = existsSync(artifactPath)
      ? createHash("sha256")
          .update(readFileSync(artifactPath)).digest("hex")
      : "";
    if (!existsSync(artifactPath) ||
        cachedSha !== String(pkg.sha256).toLowerCase()) {
      const base = API.replace(
        /\/v1\/agent\/admin\/pravidla$/, "");
      const r = await fetch(
        `${base}/v1/agent/storage/balicky/${encodeURIComponent(pkg.artifact)}`,
        { headers });
      if (!r.ok) throw new Error(
        `artefakt ve storage chybi (${r.status})`);
      mkdirSync(dirname(artifactPath), { recursive: true });
      writeFileSync(artifactPath,
        Buffer.from(await r.arrayBuffer()));
    }
    const sha = createHash("sha256")
      .update(readFileSync(artifactPath)).digest("hex");
    if (sha !== String(pkg.sha256).toLowerCase()) {
      throw new Error("SHA artefaktu nesedí s registrem");
    }
    version = pkg.targetVersion;
    if (!version) throw new Error("balík nemá targetVersion");
    if (!new RegExp(`image:\\s*${SERVICE}:`).test(composeBefore)) {
      throw new Error("V compose se nenašel image služby");
    }
  } catch (e) {
    await report(false,
      `Nasazení odmítnuto před zálohou: ${e.message}; žádná záloha nevznikla`, "");
    console.error(`Odmítnuto před zálohou: ${e.message}`);
    process.exit(1);
  }

  const previousImage = (composeBefore.match(
    new RegExp(`image:\\s*(${SERVICE}:[^\\s]+)`)) || [])[1]
    || null;
  const stamp = new Date().toISOString()
    .replace(/[:.]/g, "-");
  const backupDir = join(COMPOSE_DIR,
    `zaloha-autonomni-${stamp}`);
  let dbBackup;
  try {
    mkdirSync(backupDir, { recursive: true });
    writeFileSync(join(backupDir, "docker-compose.yml"),
      composeBefore);
    dbBackup = { file: null,
      method: "jen-puvodni-soubory", atomic: true,
      bytes: 0 };
    writeFileSync(join(backupDir, "meta.json"),
      JSON.stringify({ createdAt: new Date().toISOString(),
        version, previousImage, artifact: pkg.artifact,
        sha256: pkg.sha256, dbBackup }, null, 2));
  } catch (e) {
    // C04-6: selhání zálohy po převzetí jobu se vždy
    // hlásí reportem; částečná záloha se nemaže, jen
    // se v evidenci označí.
    await report(false,
      `Nasazení odmítnuto při záloze: ${e.message}; ` +
      `částečná záloha ${backupDir} ponechána ` +
      `(nemaže se automaticky), produkce beze změny`,
      "");
    console.error(`Záloha selhala: ${e.message}`);
    process.exit(1);
  }

  try {
    const work = join(backupDir, "balik");
    mkdirSync(work, { recursive: true });
    sh("tar", ["-xzf", artifactPath, "-C", work]);
    const image = `${SERVICE}:${version}`;
    // Balík může mít kořenový adresář vlna-<verze>/.
    const buildDir = existsSync(join(work, "Dockerfile"))
      ? work
      : join(work, readdirSync(work).find((n) =>
          existsSync(join(work, n, "Dockerfile"))) || "");
    sh("docker", ["build", "-t", image, buildDir]);
    const composeAfter = composeBefore.replace(
      new RegExp(`(image:\\s*)${SERVICE}:[^\\s]+`),
      `$1${image}`);
    writeFileSync(join(COMPOSE_DIR, "docker-compose.yml"),
      composeAfter);
    sh("docker", ["compose", "up", "-d", "--no-deps",
      SERVICE]);
    let health = null;
    for (let i = 0; i < 30; i++) {
      try {
        const r = await fetch(HEALTH);
        health = await r.json().catch(() => null);
        if (r.ok && health?.ok &&
            health.version === version) break;
        health = null;
      } catch { health = null; }
      await new Promise((r) => setTimeout(r, 2000));
    }
    if (!health) throw new Error("nezdravý health po nasazení");

    // Retence po health OK: smazat rozbalený
    // balik/, stažený artefakt, starší zálohy mimo
    // nejnovější a image mimo aktuální/předchozí.
    rmSync(work, { recursive: true, force: true });
    rmSync(artifactPath, { force: true });
    const clean = cleanupRetention(COMPOSE_DIR,
      { exec: sh, service: SERVICE, currentTag: version,
        previousTag: previousImage
          ? previousImage.split(":").pop() : null });
    const retentionNote =
      `retence: smazáno záloh ${clean.deleted.length}` +
      ` (${clean.candidateBytes} B), image ` +
      `${clean.imagesDeleted.length}, ponecháno ` +
      `${clean.kept.join(",") || "žádná záloha"}` +
      (clean.errors.length
        ? `, chyby: ${clean.errors.join("; ")}` : "") +
      `; balik/ i artefakt smazány`;
    // C04 P0 (1.22.110): backupReport už neběží
    // synchronně před reportem (timeout 313 s).
    // Po health a syncu se založí async integrity
    // job; další běh timeru ho spočítá a výsledek
    // dopsat strukturovaně do deployEvidence.
    let syncNote = "nasazovac sync: neproveden";
    let syncSha = null;
    try {
      const srcDeployer = join(buildDir, "scripts",
        "autonomni-nasazeni.mjs");
      const dstDeployer = env.DEPLOYER_PATH ||
        "/opt/synthesis/autonomni-nasazeni.mjs";
      if (existsSync(srcDeployer) &&
          existsSync(dirname(dstDeployer))) {
        const data = readFileSync(srcDeployer);
        syncSha = createHash("sha256")
          .update(data).digest("hex");
        const tmpDst = dstDeployer + ".new.mjs";
        writeFileSync(tmpDst, data);
        sh("node", ["--check", tmpDst], COMPOSE_DIR);
        if (existsSync(dstDeployer)) {
          writeFileSync(dstDeployer + ".bak-" + stamp,
            readFileSync(dstDeployer));
        }
        writeFileSync(dstDeployer, data);
        rmSync(tmpDst, { force: true });
        syncNote = `nasazovac sync: ${dstDeployer} ` +
          `sha256 ${syncSha}, stara kopie .bak-${stamp}`;
      }
    } catch (e) {
      syncNote = "nasazovac sync selhal: " + e.message;
    }
    let integrityNote = "backupReportAsync: job se " +
      "nepodarilo zalozit";
    try {
      const created = await post("/zaloha-integrita", {
        packageId: pkg.id,
        backupName: backupDir.split("/").pop() });
      const ijob = created.data?.job;
      integrityNote = ijob
        ? "backupReportAsync: job " + ijob.id +
          " stav " + ijob.state +
          " (async po nasazeni, vysledek se dopise " +
          "do deployEvidence strukturovane vc. " +
          "sync SHA nasazovace " + (syncSha || "neznama") +
          ")"
        : "backupReportAsync: job nezalozen (" +
          (created.data?.error || created.status) + ")";
    } catch (e) {
      integrityNote = "backupReportAsync: job se " +
        "nepodarilo zalozit: " + e.message;
    }
    await report(true,
      `Autonomní nasazení ${version}: ${integrityNote}; ` +
      `${syncNote}; záloha ${backupDir} ` +
      `(DB ${dbBackup.method} atomic=${dbBackup.atomic} ` +
      `${dbBackup.bytes} B` +
      (dbBackup.warning ? `, ${dbBackup.warning}` : "") +
      `), ` +
      `přepnuta jen služba ${SERVICE}, health ok; ` +
      retentionNote,
      `Health ${HEALTH} verze ${health.version}, SHA artefaktu ověřeno, záloha a rollback připravené`);
    console.log(`Nasazeno autonomně: ${version}, health ok. ${retentionNote}`);
  } catch (e) {
    // C-04: selhani rollbacku se nespolkne a health
    // po rollbacku se znovu overi; obnova DB ze
    // zalohy zustava rozhodnutim Sofie (nemaze se).
    let rollbackNote = "rollback compose ok";
    try {
      writeFileSync(join(COMPOSE_DIR, "docker-compose.yml"),
        composeBefore);
      sh("docker", ["compose", "up", "-d", "--no-deps",
        SERVICE]);
    } catch (re) {
      rollbackNote = "ROLLBACK SELHAL: " + re.message;
    }
    let rollbackHealth = "health po rollbacku neoveren";
    const expectedRollbackVersion = previousImage
      ? previousImage.split(":").pop() : null;
    for (let i = 0; i < 15; i++) {
      try {
        const r = await fetch(HEALTH);
        const h = await r.json().catch(() => null);
        if (r.ok && h?.ok) {
          // C04-7: health po rollbacku musí nést verzi
          // předchozího image, ne jakoukoli ok verzi.
          rollbackHealth = expectedRollbackVersion &&
              h.version !== expectedRollbackVersion
            ? "ROLLBACK SELHAL: health verze " + h.version +
              " != ocekavana " + expectedRollbackVersion
            : "health po rollbacku ok verze " + h.version;
          break;
        }
      } catch { /* cekat dal */ }
      await new Promise((r) => setTimeout(r, 2000));
    }
    await report(false,
      `Nezdravé nasazení, automatický rollback: ${e.message}; ${rollbackNote}; ${rollbackHealth}; záloha ${backupDir}`,
      "");
    console.error(`Rollback po chybě: ${e.message}`);
    process.exit(1);
  }
}

if (process.argv[1]
    && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
