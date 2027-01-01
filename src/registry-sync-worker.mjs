// Worker synchronizace registru (1.22.76): plný
// přepočet přes všechny zprávy běží mimo event loop
// hlavního procesu, healthz nikdy nečeká. Vlastní DB
// spojení, WAL, busy_timeout proti souběžným zápisům.
import { workerData, parentPort } from "node:worker_threads";
import { DatabaseSync } from "node:sqlite";
import { syncUnifiedRegistry } from "./task-registry.mjs";

try {
  const db = new DatabaseSync(workerData.dbPath);
  try { db.exec("PRAGMA journal_mode=WAL"); } catch {}
  // 1.22.128: NORMAL jako hlavní spojení, jinak worker
  // fsyncuje každý zápis a drží zámek DB (502/500).
  try { db.exec("PRAGMA synchronous=NORMAL"); } catch {}
  try { db.exec("PRAGMA busy_timeout=30000"); } catch {}
  const stats = syncUnifiedRegistry(
    db, workerData.nowIso || new Date().toISOString());
  db.close();
  parentPort.postMessage({ ok: true, stats });
} catch (e) {
  parentPort.postMessage(
    { ok: false, error: String(e?.message ?? e) });
}
