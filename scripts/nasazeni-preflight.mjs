// Preflight brána nasazení (Jiří 1. 1. 2027 12:42):
// Restart služby smí začít až když je celá vlna připravená:
// balíček SHA-256, testy PASS, záloha, cesta zpět, nový
// obraz/kontejner postavený a health ověřený mimo provoz.
// Do té doby stará verze běží dál; přepnutí je poslední krok.
// Skript nic nerestartuje, jen ověří připravenost a vrátí
// exit 0 (smí se přepnout) / 1 (nesmí, stará verze dál běží).
import { createHash } from "node:crypto";
import { readFileSync, existsSync, statSync } from "node:fs";

export function evaluatePreflight(manifest, checks) {
  const fail = [];
  const sha = String(manifest?.sha256 ?? "");
  if (!/^[0-9a-f]{64}$/.test(sha)) fail.push("balicek-sha256-chybi");
  else if (checks.artifactSha256 !== sha) fail.push("balicek-sha256-nesedi");
  if (manifest?.testEvidence !== "PASS") fail.push("testy-nejsou-pass");
  if (!manifest?.backup) fail.push("zaloha-chybi");
  else if (!checks.backupExists) fail.push("zaloha-neexistuje");
  if (!manifest?.rollbackImage) fail.push("cesta-zpet-chybi");
  else if (!checks.rollbackImageExists) fail.push("rollback-obraz-neexistuje");
  if (!manifest?.newImage) fail.push("novy-obraz-chybi");
  else if (!checks.newImageExists) fail.push("novy-obraz-neexistuje");
  if (!checks.stagingHealthOk) fail.push("staging-health-neprosel");
  if (checks.stagingVersion !== manifest?.version)
    fail.push("staging-verze-nesedi");
  if (checks.anotherWaveRunning) fail.push("jina-vlna-bezi");
  if (checks.diskDfPercent >= 85) fail.push("diskova-brana-zavrena");
  return { ready: fail.length === 0, fail,
    restartAllowed: fail.length === 0 };
}

export function sha256File(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

async function stagingHealth(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return { ok: false, version: null };
    const j = await r.json().catch(() => ({}));
    return { ok: j.ok === true, version: j.version ?? null };
  } catch { return { ok: false, version: null }; }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const manifestPath = process.argv[2];
  if (!manifestPath) {
    console.error("pouziti: nasazeni-preflight.mjs <manifest.json>");
    process.exit(2);
  }
  const m = JSON.parse(readFileSync(manifestPath, "utf8"));
  const health = m.stagingHealthUrl
    ? await stagingHealth(m.stagingHealthUrl)
    : { ok: false, version: null };
  const checks = {
    artifactSha256: m.artifact && existsSync(m.artifact)
      ? sha256File(m.artifact) : null,
    backupExists: Boolean(m.backup && existsSync(m.backup)
      && statSync(m.backup).size > 0),
    rollbackImageExists: m.rollbackImageExists === true,
    newImageExists: m.newImageExists === true,
    stagingHealthOk: health.ok,
    stagingVersion: health.version,
    anotherWaveRunning: m.anotherWaveRunning === true,
    diskDfPercent: Number(m.diskDfPercent ?? 0),
  };
  const result = evaluatePreflight(m, checks);
  console.log(JSON.stringify({ ...result, version: m.version,
    checkedAt: new Date().toISOString() }, null, 2));
  process.exit(result.ready ? 0 : 1);
}
