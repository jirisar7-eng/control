// Async integrita zálohy (C04, vlna 1.22.109,
// CTRL-UI-7015): dlouhý backupReport (hash + gunzip +
// plná integrity_check sady DB+WAL+SHM) neběží
// synchronně v nasazovači před reportem (timeout
// 313 s, evidence ho nenesla). Místo toho je to job
// se stavem ceka/bezi/hotovo/selhalo: nasazovač po
// health a reportu job vytvoří, spočítá mimo cestu
// nasazení a strukturovaný výsledek dopsat sem i do
// deployEvidence balíčku. Nic nemaže, zálohu jen čte.
import { CONTROL_VERSION } from "./verze.mjs";
import { randomUUID } from "node:crypto";
import { containsSecret, ensureWorkRuleTables }
  from "./pravidla-prace.mjs";

export const ZALOHA_INTEGRITA_ID = "CTRL-UI-7015";

const ensured = new WeakSet();
export function ensureBackupIntegrityTables(db) {
  ensureWorkRuleTables(db);
  if (ensured.has(db)) return;
  ensured.add(db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS backup_integrity_jobs (
      id TEXT PRIMARY KEY,
      package_id TEXT NOT NULL DEFAULT '',
      backup_name TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT 'ceka',
      requested_by TEXT NOT NULL DEFAULT '',
      claimed_by TEXT NOT NULL DEFAULT '',
      result TEXT NOT NULL DEFAULT '',
      error TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      claimed_at TEXT, finished_at TEXT);
    CREATE INDEX IF NOT EXISTS idx_bij_state
      ON backup_integrity_jobs(state, created_at);`);
}

function jobView(r) {
  let result = null;
  try { result = JSON.parse(r.result || "null"); } catch {}
  return { id: r.id, packageId: r.package_id,
    backupName: r.backup_name, state: r.state,
    stateLabel: { ceka: "Čeká", bezi: "Běží",
      hotovo: "Hotovo", selhalo: "Selhalo" }[r.state]
      ?? r.state,
    requestedBy: r.requested_by,
    claimedBy: r.claimed_by, result,
    error: r.error, createdAt: r.created_at,
    claimedAt: r.claimed_at,
    finishedAt: r.finished_at,
    page: "/zaloha-integrita/",
    endpoint: `/v1/admin/pravidla/zaloha-integrita/${r.id}` };
}

export function listBackupIntegrityJobs(db, limit = 20) {
  ensureBackupIntegrityTables(db);
  return db.prepare(`SELECT * FROM backup_integrity_jobs
    ORDER BY created_at DESC LIMIT ?`)
    .all(Math.max(1, Math.min(100, Number(limit) || 20)))
    .map(jobView);
}

export function getBackupIntegrityJob(db, id) {
  ensureBackupIntegrityTables(db);
  const r = db.prepare(
    "SELECT * FROM backup_integrity_jobs WHERE id = ?")
    .get(String(id ?? ""));
  return r ? jobView(r) : null;
}

// Jeden běžící job pro tentýž balíček/zálohu stačí:
// opakované vytvoření vrátí existující ceka/bezi.
export function createBackupIntegrityJob(db, input,
    actor, nowIso) {
  ensureBackupIntegrityTables(db);
  const packageId = String(input?.packageId ?? "").trim()
    .slice(0, 80);
  const backupName = String(input?.backupName ?? "").trim()
    .slice(0, 160);
  if (backupName && !/^zaloha-(autonomni|control-pred)-[A-Za-z0-9._-]+$/.test(backupName.replace(/\s/g, ""))) {
    return { error: "invalid_backup_name", status: 400,
      message: "Jméno zálohy musí být zaloha-autonomni-* nebo zaloha-control-pred-*." };
  }
  if (containsSecret(packageId + " " + backupName)) {
    return { error: "tajemstvi_zakazano", status: 400 };
  }
  if (packageId) {
    const pkg = db.prepare(
      "SELECT id FROM work_packages WHERE id = ?")
      .get(packageId);
    if (!pkg) return { error: "package_not_found",
      status: 404, message: "Balíček neexistuje." };
  }
  const existing = db.prepare(
    `SELECT * FROM backup_integrity_jobs
     WHERE package_id = ? AND backup_name = ?
       AND state IN ('ceka', 'bezi')
     ORDER BY created_at DESC`).get(packageId, backupName);
  if (existing) return { job: jobView(existing),
    existed: true };
  const id = "integrita-" + randomUUID().slice(0, 8);
  db.prepare(`INSERT INTO backup_integrity_jobs
      (id, package_id, backup_name, state, requested_by,
       created_at)
    VALUES (?, ?, ?, 'ceka', ?, ?)`)
    .run(id, packageId, backupName, String(actor ?? ""),
      nowIso);
  return { job: getBackupIntegrityJob(db, id),
    existed: false };
}

export function claimBackupIntegrityJob(db, input,
    actor, nowIso) {
  ensureBackupIntegrityTables(db);
  const wanted = String(input?.id ?? "").trim();
  const row = wanted
    ? db.prepare(`SELECT * FROM backup_integrity_jobs
        WHERE id = ? AND state = 'ceka'`).get(wanted)
    : db.prepare(`SELECT * FROM backup_integrity_jobs
        WHERE state = 'ceka' ORDER BY created_at LIMIT 1`)
        .get();
  if (!row) return { job: null };
  db.prepare(`UPDATE backup_integrity_jobs
    SET state = 'bezi', claimed_by = ?, claimed_at = ?
    WHERE id = ? AND state = 'ceka'`)
    .run(String(actor ?? ""), nowIso, row.id);
  return { job: getBackupIntegrityJob(db, row.id) };
}

// Výsledek: strukturovaný backupReport + sync SHA
// nasazovače. Dopsat do deployEvidence balíčku jako
// JSON řádek backupReportAsync (próza zůstává), ať
// evidence nese meta/dbBytes/dbSha256/dbGzipOk/
// dbIntegrity i sync SHA, ne jen externí důkaz.
export function reportBackupIntegrityJob(db, input,
    nowIso) {
  ensureBackupIntegrityTables(db);
  const row = db.prepare(
    "SELECT * FROM backup_integrity_jobs WHERE id = ?")
    .get(String(input?.id ?? ""));
  if (!row) return { error: "not_found", status: 404 };
  if (row.state !== "bezi") return { error: "job_nebezi",
    status: 409, job: jobView(row) };
  const result = input?.result && typeof input.result
    === "object" ? input.result : null;
  const blob = JSON.stringify(result ?? {});
  if (containsSecret(blob) ||
      containsSecret(String(input?.error ?? ""))) {
    return { error: "tajemstvi_zakazano", status: 400 };
  }
  const ok = input?.ok === true && Boolean(result);
  const error = ok ? ""
    : String(input?.error ?? "integrita selhala")
        .slice(0, 500);
  db.prepare(`UPDATE backup_integrity_jobs
    SET state = ?, result = ?, error = ?,
        finished_at = ? WHERE id = ?`)
    .run(ok ? "hotovo" : "selhalo",
      ok ? blob.slice(0, 20000) : "", error, nowIso,
      row.id);
  let packageUpdated = false;
  if (row.package_id) {
    // Dávka A 1.22.112: evidence nese kompaktní
    // parsovatelný souhrn (nejnovější záloha + sync
    // SHA), ne ořezaný blob; plný backupReport je
    // ve výsledku úlohy přes endpoint CTRL-UI-7015.
    const newest = Array.isArray(result?.backupReport)
      ? result.backupReport[0] : null;
    const summary = ok ? {
      jobId: row.id,
      backupName: result?.backupName
        ?? newest?.name ?? row.backup_name ?? null,
      deployerSyncSha256:
        result?.deployerSyncSha256 ?? null,
      computedAt: result?.computedAt ?? nowIso,
      durationMs: result?.durationMs ?? null,
      method: result?.method ?? null,
      backupsChecked: Array.isArray(result?.backupReport)
        ? result.backupReport.length : null,
      newest: newest ? {
        name: newest.name ?? null,
        meta: newest.meta ?? null,
        dbBytes: newest.dbBytes ?? null,
        dbSha256: newest.dbSha256 ?? null,
        dbGzipOk: newest.dbGzipOk ?? null,
        dbIntegrity: newest.dbIntegrity ?? null,
        dbIntegrityScope: newest.dbIntegrityScope ?? null,
        walIncluded: newest.walIncluded ?? null,
        shmIncluded: newest.shmIncluded ?? null,
        sqliteMasterObjects:
          newest.sqliteMasterObjects ?? null,
        dbUnpackedBytes: newest.dbUnpackedBytes ?? null,
        extraFiles: newest.extraFiles ?? null,
      } : null,
    } : null;
    const line = ok
      ? `\nbackupReportAsync: ${JSON.stringify(summary)}`
      : `\nbackupReportAsync: SELHALO ${error}`;
    const upd = db.prepare(`UPDATE work_packages
      SET deploy_evidence = deploy_evidence || ?,
          updated_at = ? WHERE id = ?`)
      .run(line, nowIso, row.package_id);
    packageUpdated = Number(upd.changes) > 0;
  }
  return { job: getBackupIntegrityJob(db, row.id),
    packageUpdated };
}

// Vlastní krátká stránka CTRL-UI-7015: stav jobů,
// fyzické ovládání (spustit kontrolu nejnovější
// zálohy), zpět vždy, mobil karty, cíle 44 px.
export const ZALOHA_INTEGRITA_HTML = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>SYNTHESIS | Integrita zálohy</title>
<style>:root{color-scheme:dark;--bg:#0b0f16;--surface:#10151e;--surface2:#0d1219;--border:#1e2836;--text:#e6edf3;--muted:#8b98a9;--accent:#2f81f7}
*{box-sizing:border-box}
html{background:#0b0f16;min-height:100%}
body{min-height:100dvh;font-family:Inter,system-ui,-apple-system,sans-serif;margin:16px auto;padding:0 16px;line-height:1.45;max-width:900px;background:var(--bg);color:var(--text)}
.card{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:14px;margin:12px 0}
.muted{color:var(--muted);font-size:.92rem}.mono{font-family:monospace;word-break:break-all;font-size:.85rem}
.chip{display:inline-block;border:1px solid var(--border);background:var(--surface2);border-radius:999px;padding:2px 10px;margin:2px}
button,a.btn{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;border-radius:8px;border:1px solid var(--border);background:var(--surface2);color:var(--text);font:inherit;cursor:pointer;text-decoration:none}
button.primary{background:#2f81f7;color:#fff;border-color:#2f81f7;font-weight:700}
@media(max-width:560px){body{margin:10px}}</style></head>
<body><p><a class="btn" href="/novy/#vice">← Zpět na Více</a></p>
<h1>SYNTHESIS | Integrita zálohy</h1>
<p class="muted">Dlouhá kontrola zálohy (hash, gzip a plná
integrity_check sady DB+WAL+SHM) běží jako úloha na pozadí,
ne v cestě nasazení. Výsledek se dopíše do evidence balíčku.
ID: CTRL-UI-7015 · endpoint
/v1/admin/pravidla/zaloha-integrita</p>
<p><button class="primary" id="run" type="button">
Spustit kontrolu nejnovější zálohy</button>
<button id="refresh" type="button">Obnovit stav</button></p>
<p id="msg" class="muted" role="status">Načítám stav…</p>
<div id="app"></div>
<p class="muted" style="text-align:center">control/zaloha-integrita · CTRL-UI-7015 · ${CONTROL_VERSION}</p>
<script>
var esc=function(s){return String(s??"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
function csrf(){return fetch("/v1/admin/session").then(function(r){return r.json()}).then(function(j){return j.csrfToken||""}).catch(function(){return ""})}
function load(){
 fetch("/v1/admin/pravidla/zaloha-integrita").then(function(r){return r.json()}).then(function(d){
  var jobs=d.jobs||[];
  document.getElementById("msg").textContent=jobs.length?
   "Úloh: "+jobs.length+" · nejnovější: "+jobs[0].stateLabel:
   "Zatím žádná úloha integrity. Spusť kontrolu tlačítkem výše.";
  document.getElementById("app").innerHTML=jobs.map(function(j){
   var r=j.result&&j.result.backupReport&&j.result.backupReport[0];
   return "<section class='card'><h2>"+esc(j.backupName||"nejnovější záloha")+"</h2>"+
   "<span class='chip'>"+esc(j.stateLabel)+"</span>"+
   (j.packageId?"<span class='chip'>balíček "+esc(j.packageId)+"</span>":"")+
   "<p class='muted'>Vytvořeno: "+esc(j.createdAt)+
   (j.finishedAt?" · hotovo: "+esc(j.finishedAt):"")+"</p>"+
   (j.error?"<p>Chyba: "+esc(j.error)+"</p>":"")+
   (r?"<p>Integrita: "+esc(r.dbIntegrity||"—")+" ("+esc(r.dbIntegrityScope||"—")+
     ")<br>DB gzip: "+esc(r.dbBytes??"—")+" B · gzip ok: "+esc(r.dbGzipOk)+
     "</p><p class='mono'>SHA-256 DB: "+esc(r.dbSha256||"—")+"</p>":"")+
   (j.result&&j.result.deployerSyncSha256?
     "<p class='mono'>Sync SHA nasazovače: "+esc(j.result.deployerSyncSha256)+"</p>":"")+
   "</section>"}).join("");
 }).catch(function(){document.getElementById("msg").textContent="Stav se nepodařilo načíst."});
}
document.getElementById("refresh").addEventListener("click",load);
document.getElementById("run").addEventListener("click",function(){
 document.getElementById("msg").textContent="Zakládám úlohu…";
 csrf().then(function(t){return fetch("/v1/admin/pravidla/zaloha-integrita",{method:"POST",
  headers:{"content-type":"application/json","x-csrf-token":t},
  body:JSON.stringify({})})}).then(function(r){return r.json()}).then(function(d){
   document.getElementById("msg").textContent=d.job?
    "Úloha "+d.job.id+" je ve stavu "+d.job.stateLabel+". Hostitelský nasazovač ji spočítá na pozadí.":
    "Úlohu se nepodařilo založit: "+(d.message||d.error||"chyba");
   load();
  }).catch(function(){document.getElementById("msg").textContent="Úlohu se nepodařilo založit."});
});
load();
</script></body></html>`;
