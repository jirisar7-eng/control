// Automatické šíření aktualizace CMS do všech nasazení Synthesis
// (Jiří 31. 12. 2026): registr nasazení, vlna po jednom, záloha,
// health, rollback při selhání, důkaz u každého kroku.
import { createHash, randomUUID } from "node:crypto";

export const CMS_DEPLOYMENTS_SEED = [
  { id: "cms", name: "SYNTHESIS | CMS", service: "synthesis-cms",
    healthUrl: "https://cms.tatovacesta.cz/healthz" },
  { id: "control", name: "SYNTHESIS | Control", service: "synthesis-control",
    healthUrl: "https://control.tatovacesta.cz/healthz" },
  { id: "mail", name: "SYNTHESIS | Mail", service: "synthesis-mail",
    healthUrl: "https://mail.tatovacesta.cz/healthz" },
];

export function ensureCmsUpdateTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS cms_deployments (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, service TEXT NOT NULL,
      health_url TEXT NOT NULL, version TEXT, enabled INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS cms_releases (
      id TEXT PRIMARY KEY, version TEXT NOT NULL, artifact TEXT,
      sha256 TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL,
      proof_json TEXT);
    CREATE TABLE IF NOT EXISTS cms_release_jobs (
      id TEXT PRIMARY KEY, release_id TEXT NOT NULL,
      deployment_id TEXT NOT NULL, status TEXT NOT NULL,
      backup TEXT, health TEXT, error TEXT, proof_json TEXT,
      created_at TEXT NOT NULL, finished_at TEXT);`);
  const now = new Date().toISOString();
  const ins = db.prepare(`INSERT OR IGNORE INTO cms_deployments
    (id,name,service,health_url,enabled,updated_at) VALUES (?,?,?,?,1,?)`);
  for (const d of CMS_DEPLOYMENTS_SEED)
    ins.run(d.id, d.name, d.service, d.healthUrl, now);
}

export function listDeployments(db) {
  ensureCmsUpdateTables(db);
  return db.prepare("SELECT * FROM cms_deployments ORDER BY id").all()
    .map((r) => ({ id: r.id, name: r.name, service: r.service,
      healthUrl: r.health_url, version: r.version,
      enabled: !!r.enabled, updatedAt: r.updated_at }));
}

export function upsertDeployment(db, d) {
  ensureCmsUpdateTables(db);
  if (!/^[a-z0-9-]{2,40}$/.test(d?.id || "") || !d?.service ||
      !/^https:\/\//.test(d?.healthUrl || ""))
    return { error: "invalid_deployment" };
  db.prepare(`INSERT INTO cms_deployments
    (id,name,service,health_url,version,enabled,updated_at)
    VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
    name=excluded.name, service=excluded.service,
    health_url=excluded.health_url, version=excluded.version,
    enabled=excluded.enabled, updated_at=excluded.updated_at`)
    .run(d.id, d.name || d.id, d.service, d.healthUrl,
      d.version || null, d.enabled === false ? 0 : 1,
      new Date().toISOString());
  return { ok: true, deployments: listDeployments(db) };
}

// Vlna: každé zapnuté nasazení po jednom. Executor dodává hostitel
// (backup/deploy/health/rollback); bez něj joby čekají na hostitele.
export async function propagateRelease(db, release, executor) {
  ensureCmsUpdateTables(db);
  if (!release?.version) return { error: "invalid_release" };
  const id = release.id || `cms-${release.version}-${randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(`INSERT OR REPLACE INTO cms_releases
    (id,version,artifact,sha256,status,created_at) VALUES (?,?,?,?,?,?)`)
    .run(id, release.version, release.artifact || null,
      release.sha256 || null, "running", now);
  const jobs = [];
  for (const dep of listDeployments(db).filter((d) => d.enabled)) {
    const jobId = `${id}:${dep.id}`;
    const proof = { deployment: dep.id, version: release.version,
      steps: [] };
    let status = "pending_host", backup = null, health = null, error = null;
    if (executor) {
      try {
        backup = await executor.backup(dep);
        proof.steps.push({ step: "backup", ok: true, ref: backup });
        await executor.deploy(dep, release);
        proof.steps.push({ step: "deploy", ok: true });
        health = await executor.health(dep, release);
        if (!health?.ok || (health.version &&
            health.version !== release.version))
          throw new Error("health_failed");
        proof.steps.push({ step: "health", ok: true, health });
        status = "done";
        db.prepare(`UPDATE cms_deployments SET version=?, updated_at=?
          WHERE id=?`).run(release.version, new Date().toISOString(), dep.id);
      } catch (e) {
        error = String(e?.message || e);
        proof.steps.push({ step: "error", ok: false, error });
        try {
          await executor.rollback(dep, backup);
          proof.steps.push({ step: "rollback", ok: true });
          status = "rolled_back";
        } catch (e2) {
          proof.steps.push({ step: "rollback", ok: false,
            error: String(e2?.message || e2) });
          status = "failed";
        }
      }
    }
    proof.sha256 = createHash("sha256")
      .update(JSON.stringify(proof.steps)).digest("hex");
    db.prepare(`INSERT OR REPLACE INTO cms_release_jobs
      (id,release_id,deployment_id,status,backup,health,error,
       proof_json,created_at,finished_at) VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(jobId, id, dep.id, status, backup,
        health ? JSON.stringify(health) : null, error,
        JSON.stringify(proof), now,
        status === "pending_host" ? null : new Date().toISOString());
    jobs.push({ id: jobId, deployment: dep.id, status, backup,
      health, error, proof });
    if (status === "failed") break; // nikdy dvě vlny, stop při selhání
  }
  const done = jobs.every((j) => j.status === "done");
  const status = done ? "done"
    : jobs.some((j) => j.status === "pending_host") ? "pending_host"
    : "partial";
  db.prepare("UPDATE cms_releases SET status=?, proof_json=? WHERE id=?")
    .run(status, JSON.stringify({ jobs: jobs.map((j) =>
      ({ deployment: j.deployment, status: j.status,
         proofSha256: j.proof.sha256 })) }), id);
  return { ok: true, release: { id, version: release.version, status },
    jobs };
}

export function releaseStatus(db, id) {
  ensureCmsUpdateTables(db);
  const rel = db.prepare("SELECT * FROM cms_releases WHERE id=?").get(id);
  if (!rel) return null;
  const jobs = db.prepare(
    "SELECT * FROM cms_release_jobs WHERE release_id=? ORDER BY deployment_id")
    .all(id).map((r) => ({ id: r.id, deployment: r.deployment_id,
      status: r.status, backup: r.backup, error: r.error,
      proof: r.proof_json ? JSON.parse(r.proof_json) : null }));
  return { id: rel.id, version: rel.version, status: rel.status, jobs };
}
