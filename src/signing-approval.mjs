// Schvalovací rozhraní Controlu pro podpisovou službu
// (sjednoceno 21. 12. 2026; schválení Jiřího 11:52: podpisová
// služba na VPS bez veřejného portu, úzká čtecí cesta jen pro
// záznamy společného release klíče).
//
// Jeden konzistentní tok (kontrakt 11-PODPISOVA-SLUZBA):
// 1. Člověk-neomezený admin v Controlu schválí vydání; schválení
//    váže versionCode + unsignedSha256 (nepodepsaný vstup) +
//    otisk jádra manifestu schema v2 a má generaci.
// 2. Služba claimne (POST .../approvals/claim, vlastní servisní
//    token v x-signing-service-token). Control online ověří
//    všechny vazby a vydá jednorázové approvalId + nonce +
//    expiresAt (TTL 600 s, stejně jako max. platnost schválení
//    pro portál) a zároveň HMAC schválení pro trezor portálu
//    (vaultApproval, SIGNING_APPROVAL_HMAC_SECRET jen Control +
//    portál, nikdy služba ani Sofie).
// 3. Služba čte klíč z portálu s vlastním HMAC
//    (SIGNING_SERVICE_HMAC_SECRET jen služba + portál) +
//    vaultApproval; portál approvalId atomicky spotřebuje
//    (replay ochrana i na jeho straně).
// 4. Služba podepíše, ověří certifikát a consume v Controlu se
//    signedSha256 + signedSizeBytes + certSha256. Consume vazby
//    ověří znovu (stažení/změna manifestu během podpisu =
//    odmítnuto, artefakt se zahodí) a signed SHA zapíše do
//    vydání; teprve ono patří do publikace.
// 5. Selhání po claimu schválení spálí: služba volá burn
//    (nonce + důvod), lístek je 'burned' a lidské schválení se
//    ruší (stav zpět navrh) — opakování vyžaduje nové schválení
//    člověkem, které zvýší generaci. Spotřebované/spálené
//    schválení téže generace už nikdy neclaimne. Vypršený
//    neaktivní lístek bez burnu (pád služby před jakoukoli
//    akcí) lze po expiraci claimnout znovu v téže generaci;
//    služba si ale selhání po claimu lokálně pamatuje a burn
//    volá vždy, takže běžná cesta je nové schválení člověkem.
//
// Agentní token Sofie, session ani nouzový token tudy nefungují.
// Bez servisního tokenu nebo HMAC tajemství v env je rozhraní
// vypnuté (503, fail-closed). Tajemství jen env bootstrap,
// nikdy kód/log/audit. Audit nese jen id/vazby/důvod, nikdy
// token, nonce ani HMAC podpis.

import {
  createHash, createHmac, randomBytes, randomUUID, timingSafeEqual,
} from "node:crypto";
import {
  getStoreProfil, getStoreVydani, storeManifest,
  storeManifestCoreSha256, validateStoreManifest,
} from "./store-obchod.mjs";

// 600 s = max. platnost HMAC schválení na portálu; jeden TTL
// pro claim, vaultApproval i consume.
export const SIGNING_APPROVAL_TTL_MS_DEFAULT = 600_000;
export const SIGNING_APPROVAL_TTL_MS_MAX = 600_000;
const SHA256_RE = /^[a-f0-9]{64}$/;
const PACKAGE_ID_RE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const BURN_REASONS = new Set([
  "vault_read_denied", "vault_unavailable", "signer_unavailable",
  "cert_pin_mismatch", "consume_denied", "internal_error",
]);

export function ensureSigningApprovalTables(db) {
  // Aditivní idempotentní migrace; návrat kódu tabulku nechá
  // bez škody být. Seed nic nezakládá.
  db.exec(`
    CREATE TABLE IF NOT EXISTS store_signing_approval (
      id TEXT PRIMARY KEY,
      vydani_id INTEGER NOT NULL REFERENCES store_vydani(id),
      product_id TEXT NOT NULL,
      package_id TEXT NOT NULL,
      version_code INTEGER NOT NULL,
      sha256 TEXT NOT NULL,
      manifest_sha256 TEXT NOT NULL,
      nonce_hash TEXT NOT NULL,
      stav TEXT NOT NULL DEFAULT 'claimed'
        CHECK (stav IN ('claimed','consumed','expired','burned')),
      generation INTEGER NOT NULL DEFAULT 0,
      claimed_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      consumed_at TEXT,
      signed_sha256 TEXT,
      signed_size_bytes INTEGER,
      cert_sha256 TEXT,
      burn_reason TEXT
    );
  `);
  const cols = new Set(db.prepare(
    "PRAGMA table_info(store_signing_approval)").all()
    .map((r) => r.name));
  const add = (name, ddl) => {
    if (!cols.has(name)) {
      db.exec(
        `ALTER TABLE store_signing_approval ADD COLUMN ${name} ${ddl}`);
    }
  };
  add("generation", "INTEGER NOT NULL DEFAULT 0");
  add("signed_size_bytes", "INTEGER");
  add("burn_reason", "TEXT");
  // Starší tabulka měla CHECK bez 'burned': přestavět, data
  // zachovat (spotřebované lístky musí dál blokovat replay).
  const ddl = db.prepare(
    `SELECT sql FROM sqlite_master
      WHERE type = 'table' AND name = 'store_signing_approval'`,
  ).get()?.sql ?? "";
  if (!ddl.includes("'burned'")) {
    db.exec(`
      ALTER TABLE store_signing_approval
        RENAME TO store_signing_approval_old;
      CREATE TABLE store_signing_approval (
        id TEXT PRIMARY KEY,
        vydani_id INTEGER NOT NULL REFERENCES store_vydani(id),
        product_id TEXT NOT NULL,
        package_id TEXT NOT NULL,
        version_code INTEGER NOT NULL,
        sha256 TEXT NOT NULL,
        manifest_sha256 TEXT NOT NULL,
        nonce_hash TEXT NOT NULL,
        stav TEXT NOT NULL DEFAULT 'claimed'
          CHECK (stav IN ('claimed','consumed','expired','burned')),
        generation INTEGER NOT NULL DEFAULT 0,
        claimed_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        consumed_at TEXT,
        signed_sha256 TEXT,
        signed_size_bytes INTEGER,
        cert_sha256 TEXT,
        burn_reason TEXT
      );
      INSERT INTO store_signing_approval
        (id, vydani_id, product_id, package_id, version_code,
         sha256, manifest_sha256, nonce_hash, stav, generation,
         claimed_at, expires_at, consumed_at, signed_sha256,
         signed_size_bytes, cert_sha256, burn_reason)
      SELECT id, vydani_id, product_id, package_id, version_code,
         sha256, manifest_sha256, nonce_hash, stav, generation,
         claimed_at, expires_at, consumed_at, signed_sha256,
         signed_size_bytes, cert_sha256, burn_reason
        FROM store_signing_approval_old;
      DROP TABLE store_signing_approval_old;
    `);
  }
  // Jedinečnost per vydání + generace lidského schválení: po
  // novém schválení člověkem (vyšší generace) smí vzniknout
  // nový lístek, v téže generaci nikdy druhý consumed/burned.
  db.exec(`
    DROP INDEX IF EXISTS idx_signing_one_claimed;
    DROP INDEX IF EXISTS idx_signing_one_consumed;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_signing_one_claimed_gen
      ON store_signing_approval(vydani_id, generation)
      WHERE stav = 'claimed';
    CREATE UNIQUE INDEX IF NOT EXISTS idx_signing_one_consumed_gen
      ON store_signing_approval(vydani_id, generation)
      WHERE stav = 'consumed';
    CREATE UNIQUE INDEX IF NOT EXISTS idx_signing_one_burned_gen
      ON store_signing_approval(vydani_id, generation)
      WHERE stav = 'burned';
    CREATE INDEX IF NOT EXISTS idx_signing_package
      ON store_signing_approval(package_id, version_code, stav);
  `);
}

function nonceHash(nonce) {
  return createHash("sha256").update(String(nonce)).digest("hex");
}
function timingSafeHexEqual(a, b) {
  const ha = Buffer.from(String(a), "hex");
  const hb = Buffer.from(String(b), "hex");
  return ha.length === hb.length && ha.length > 0 &&
    timingSafeEqual(ha, hb);
}
function denied(status, error, reason, extra = {}) {
  return { status, error, ...extra,
    audit: { action: "signing_approval_denied",
      detail: { actor: "signing-service", reason, ...extra.auditDetail } } };
}

// HMAC schválení pro trezor portálu. Kanonický řetězec je
// kontrakt s portálem (signingVaultPolicy.ts
// approvalCanonical) — měnit jen s novou verzí „v2“ na obou
// stranách. manifestHash = otisk jádra manifestu schema v2
// (storeManifestCoreSha256), apkSha256 = unsignedSha256 vstupu.
export function vaultApprovalCanonical(a) {
  return [
    "synthesis-release-approval:v1",
    a.approvalId,
    a.packageName,
    String(a.versionCode),
    a.apkSha256.toLowerCase(),
    a.manifestHash.toLowerCase(),
    a.approvedBy,
    String(a.issuedAt),
    String(a.expiresAt),
  ].join("\n");
}
export function signVaultApproval(a, secret) {
  return createHmac("sha256", secret)
    .update(vaultApprovalCanonical(a), "utf8").digest("hex");
}

// Ověří vazby vydání proti dotazu služby. Vrací buď
// { vydani, profil, manifestCoreSha256 }, nebo denied výsledek.
function checkBindings(db, { packageId, versionCode,
  unsignedSha256, manifestSha256 }) {
  const rows = db.prepare(
    `SELECT v.id AS vydani_id, v.product_id
       FROM store_vydani v
       JOIN store_profil p ON p.product_id = v.product_id
      WHERE p.package_id = ? AND v.version_code = ?`,
  ).all(packageId, versionCode);
  if (!rows.length) {
    return denied(404, "signing_release_not_found", "not_found",
      { auditDetail: { packageId, versionCode } });
  }
  if (rows.length > 1) {
    // Stejný balíček+versionCode u více produktů: nejednoznačné,
    // fail-closed, nic se nepodepisuje.
    return denied(409, "signing_release_ambiguous", "ambiguous",
      { auditDetail: { packageId, versionCode } });
  }
  const vydani = getStoreVydani(db, Number(rows[0].vydani_id));
  const profil = getStoreProfil(db, vydani.productId);
  const base = { productId: vydani.productId,
    auditDetail: { packageId, versionCode, vydaniId: vydani.id } };
  if (vydani.stav !== "schvaleno") {
    return denied(409, "signing_release_not_approved",
      `stav_${vydani.stav}`, base);
  }
  const s = vydani.schvaleni;
  if (!s || s.role !== "neomezeny-admin" || !s.schvalil ||
      s.versionCode !== vydani.versionCode ||
      s.unsignedSha256 !== vydani.unsignedSha256) {
    return denied(409, "signing_approval_binding_mismatch",
      "approval_record", base);
  }
  if (unsignedSha256 !== vydani.unsignedSha256) {
    return denied(409, "signing_approval_binding_mismatch",
      "unsigned_sha256", base);
  }
  const manifest = storeManifest(profil, vydani);
  const core = storeManifestCoreSha256(manifest);
  if (manifestSha256 !== core || s.manifestSha256 !== core) {
    return denied(409, "signing_approval_binding_mismatch",
      "manifest_sha256", base);
  }
  const chyby = validateStoreManifest(manifest);
  if (chyby.length) {
    return denied(409, "signing_manifest_invalid",
      "manifest_invalid", { ...base, chyby });
  }
  return { vydani, profil, manifestCoreSha256: core };
}

export function claimSigningApproval(db, body, {
  now = new Date(), ttlMs = SIGNING_APPROVAL_TTL_MS_DEFAULT,
  approvalHmacSecret = null,
} = {}) {
  const packageId = typeof body?.packageId === "string"
    ? body.packageId.trim() : "";
  const versionCode = body?.versionCode;
  // unsignedSha256 je kanonické pole; sha256 jen alias a při
  // obou musí sedět.
  const unsignedSha256 = typeof body?.unsignedSha256 === "string"
    ? body.unsignedSha256.trim().toLowerCase()
    : typeof body?.sha256 === "string"
      ? body.sha256.trim().toLowerCase() : "";
  const aliasMismatch =
    typeof body?.unsignedSha256 === "string" &&
    typeof body?.sha256 === "string" &&
    body.unsignedSha256.trim().toLowerCase() !==
      body.sha256.trim().toLowerCase();
  const manifestSha256 = typeof body?.manifestSha256 === "string"
    ? body.manifestSha256.trim().toLowerCase() : "";
  if (aliasMismatch || !PACKAGE_ID_RE.test(packageId) ||
      !Number.isInteger(versionCode) || versionCode <= 0 ||
      !SHA256_RE.test(unsignedSha256) ||
      !SHA256_RE.test(manifestSha256)) {
    return denied(400, "signing_claim_invalid", "invalid_body",
      { auditDetail: { packageId: packageId.slice(0, 120),
        versionCode: Number.isInteger(versionCode) ? versionCode : null } });
  }
  if (typeof approvalHmacSecret !== "string" ||
      approvalHmacSecret.length < 32) {
    // Bez HMAC tajemství claim nevydá vaultApproval pro portál;
    // služba by klíč stejně nedostala. Fail-closed.
    return denied(503, "signing_service_not_configured",
      "approval_hmac_not_configured",
      { auditDetail: { packageId, versionCode } });
  }
  const checked = checkBindings(db,
    { packageId, versionCode, unsignedSha256, manifestSha256 });
  if (checked.error) return checked;
  const { vydani } = checked;
  const generation = vydani.schvaleniGenerace;
  const nowIso = now.toISOString();
  // Vypršené lístky uvolnit pro nový claim (pád služby před
  // akcí; selhání po claimu služba burnuje a schválení padá).
  db.prepare(
    `UPDATE store_signing_approval SET stav = 'expired'
      WHERE vydani_id = ? AND generation = ?
        AND stav = 'claimed' AND expires_at <= ?`,
  ).run(vydani.id, generation, nowIso);
  const terminal = db.prepare(
    `SELECT id, stav FROM store_signing_approval
      WHERE vydani_id = ? AND generation = ?
        AND stav IN ('consumed','burned')`).get(vydani.id, generation);
  if (terminal) {
    return denied(409,
      terminal.stav === "consumed"
        ? "signing_approval_consumed" : "signing_approval_burned",
      `replay_${terminal.stav}`,
      { productId: vydani.productId,
        auditDetail: { packageId, versionCode, vydaniId: vydani.id,
          approvalId: terminal.id, generation } });
  }
  // Monotónní versionCode per balíček: starší nebo stejné
  // vydání po spotřebovaném novějším se nepodepisuje. Totéž
  // vydání po novém schválení člověkem (vyšší generace) je
  // výjimka — člověk vědomě schválil znovu.
  const newer = db.prepare(
    `SELECT version_code FROM store_signing_approval
      WHERE package_id = ? AND stav = 'consumed'
        AND version_code >= ? AND vydani_id != ?
      ORDER BY version_code DESC LIMIT 1`,
  ).get(packageId, versionCode, vydani.id);
  if (newer) {
    return denied(409, "signing_version_code_not_monotonic",
      "not_monotonic",
      { productId: vydani.productId,
        auditDetail: { packageId, versionCode, vydaniId: vydani.id,
          lastConsumedVersionCode: Number(newer.version_code) } });
  }
  const active = db.prepare(
    `SELECT id, expires_at FROM store_signing_approval
      WHERE vydani_id = ? AND generation = ?
        AND stav = 'claimed'`).get(vydani.id, generation);
  if (active) {
    return denied(409, "signing_approval_already_claimed",
      "already_claimed",
      { productId: vydani.productId,
        expiresAt: active.expires_at,
        auditDetail: { packageId, versionCode, vydaniId: vydani.id,
          approvalId: active.id, generation } });
  }
  const approvalId = randomUUID();
  const nonce = randomBytes(32).toString("base64url");
  const issuedAtSec = Math.floor(now.getTime() / 1000);
  const expiresAt = new Date(now.getTime() + ttlMs).toISOString();
  const expiresAtSec = issuedAtSec + Math.round(ttlMs / 1000);
  try {
    db.prepare(
      `INSERT INTO store_signing_approval
         (id, vydani_id, product_id, package_id, version_code,
          sha256, manifest_sha256, nonce_hash, stav, generation,
          claimed_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'claimed', ?, ?, ?)`,
    ).run(approvalId, vydani.id, vydani.productId, packageId,
      versionCode, unsignedSha256, manifestSha256,
      nonceHash(nonce), generation, nowIso, expiresAt);
  } catch {
    // Souběžný claim vyhrál unikátní index: replay/concurrent.
    return denied(409, "signing_approval_already_claimed",
      "already_claimed_race",
      { productId: vydani.productId,
        auditDetail: { packageId, versionCode, vydaniId: vydani.id } });
  }
  // HMAC schválení pro trezor portálu: váže totéž approvalId,
  // balíček, versionCode, unsigned SHA a otisk jádra manifestu.
  // Služba ho jen předá portálu, sama ho ověřit neumí (tajemství
  // nemá) a změnit ho nemůže.
  const vaultApproval = {
    approvalId,
    packageName: packageId,
    versionCode,
    apkSha256: unsignedSha256,
    manifestHash: checked.manifestCoreSha256,
    approvedBy: vydani.schvaleni.schvalil,
    issuedAt: issuedAtSec,
    expiresAt: expiresAtSec,
  };
  vaultApproval.signature =
    signVaultApproval(vaultApproval, approvalHmacSecret);
  return {
    status: 201,
    approval: {
      approvalId, nonce,
      issuedAt: nowIso, expiresAt,
      ttlSeconds: Math.round(ttlMs / 1000),
      packageId, versionCode,
      unsignedSha256,
      manifestSha256: checked.manifestCoreSha256,
      productId: vydani.productId,
      versionName: vydani.versionName,
      waveId: vydani.waveId,
      generation,
      // Připnutý otisk release certifikátu: služba po podpisu
      // ověří apksigner verify proti němu a při consume ho
      // musí vrátit shodný.
      certSha256: vydani.certSha256,
      schvalil: vydani.schvaleni.schvalil,
      schvalenoKdy: vydani.schvaleni.kdy,
      vaultApproval,
    },
    audit: { action: "signing_approval_claimed",
      productId: vydani.productId,
      detail: { actor: "signing-service", approvalId,
        packageId, versionCode, unsignedSha256,
        manifestSha256: checked.manifestCoreSha256,
        vydaniId: vydani.id, generation, expiresAt } },
  };
}

function loadTicket(db, approvalId) {
  return db.prepare(
    "SELECT * FROM store_signing_approval WHERE id = ?",
  ).get(String(approvalId));
}

export function consumeSigningApproval(db, approvalId, body, {
  now = new Date(),
} = {}) {
  const nonce = typeof body?.nonce === "string" ? body.nonce : "";
  const signedSha256 = typeof body?.signedSha256 === "string"
    ? body.signedSha256.trim().toLowerCase() : "";
  const signedSizeBytes = body?.signedSizeBytes;
  const certSha256 = typeof body?.certSha256 === "string"
    ? body.certSha256.trim().toLowerCase() : "";
  if (!nonce || nonce.length > 200 ||
      !SHA256_RE.test(signedSha256) || !SHA256_RE.test(certSha256) ||
      !Number.isInteger(signedSizeBytes) || signedSizeBytes <= 0) {
    return denied(400, "signing_consume_invalid", "invalid_body",
      { auditDetail: { approvalId: String(approvalId).slice(0, 80) } });
  }
  const row = loadTicket(db, approvalId);
  if (!row) {
    return denied(404, "signing_approval_not_found", "not_found",
      { auditDetail: { approvalId: String(approvalId).slice(0, 80) } });
  }
  const base = { productId: row.product_id,
    auditDetail: { approvalId: row.id, packageId: row.package_id,
      versionCode: Number(row.version_code),
      vydaniId: Number(row.vydani_id),
      generation: Number(row.generation ?? 0) } };
  if (!timingSafeHexEqual(nonceHash(nonce), row.nonce_hash)) {
    return denied(403, "signing_nonce_mismatch", "nonce_mismatch", base);
  }
  if (row.stav === "consumed") {
    return denied(409, "signing_approval_consumed", "replay_consumed",
      base);
  }
  if (row.stav === "burned") {
    return denied(409, "signing_approval_burned", "replay_burned",
      base);
  }
  const nowIso = now.toISOString();
  if (row.stav !== "claimed" || row.expires_at <= nowIso) {
    db.prepare(
      `UPDATE store_signing_approval SET stav = 'expired'
        WHERE id = ? AND stav = 'claimed'`).run(row.id);
    return denied(409, "signing_approval_expired", "expired", base);
  }
  if (signedSha256 === row.sha256) {
    // Podepsaná APK má jiné SHA než vstup; shoda znamená, že
    // služba předkládá nepodepsaný artefakt jako podepsaný.
    return denied(409, "signing_signed_sha_equals_unsigned",
      "signed_equals_unsigned", base);
  }
  // Vazby znovu ověřit při consume: stažení vydání nebo změna
  // manifestu během podpisu consume zastaví a podepsaný
  // artefakt se podle kontraktu zahodí. Generace musí sedět
  // s aktuálním lidským schválením.
  const checked = checkBindings(db, {
    packageId: row.package_id,
    versionCode: Number(row.version_code),
    unsignedSha256: row.sha256,
    manifestSha256: row.manifest_sha256,
  });
  if (checked.error) return checked;
  if (checked.vydani.schvaleniGenerace !==
      Number(row.generation ?? 0)) {
    return denied(409, "signing_approval_binding_mismatch",
      "generation", base);
  }
  if (certSha256 !== checked.vydani.certSha256) {
    return denied(409, "signing_cert_mismatch", "cert_mismatch", base);
  }
  // Lístek i signed pole vydání atomicky: publikace čte signed
  // SHA z vydání a spotřebovaný lístek je důkaz podpisu.
  db.exec("BEGIN IMMEDIATE");
  try {
    const info = db.prepare(
      `UPDATE store_signing_approval
          SET stav = 'consumed', consumed_at = ?,
              signed_sha256 = ?, signed_size_bytes = ?,
              cert_sha256 = ?
        WHERE id = ? AND stav = 'claimed' AND expires_at > ?`,
    ).run(nowIso, signedSha256, signedSizeBytes, certSha256,
      row.id, nowIso);
    if (Number(info.changes) !== 1) {
      db.exec("ROLLBACK");
      return denied(409, "signing_approval_consumed",
        "replay_race", base);
    }
    db.prepare(
      `UPDATE store_vydani
          SET signed_sha256 = ?, signed_size_bytes = ?,
              signed_at = ?, updated_at = ?
        WHERE id = ?`,
    ).run(signedSha256, signedSizeBytes, nowIso, nowIso,
      Number(row.vydani_id));
    db.exec("COMMIT");
  } catch (e) {
    try { db.exec("ROLLBACK"); } catch { /* už vráceno */ }
    throw e;
  }
  return {
    status: 200,
    approval: {
      approvalId: row.id, stav: "consumed", consumedAt: nowIso,
      packageId: row.package_id,
      versionCode: Number(row.version_code),
      unsignedSha256: row.sha256, signedSha256, signedSizeBytes,
      certSha256, manifestSha256: row.manifest_sha256,
      generation: Number(row.generation ?? 0),
    },
    audit: { action: "signing_approval_consumed",
      productId: row.product_id,
      detail: { actor: "signing-service", approvalId: row.id,
        packageId: row.package_id,
        versionCode: Number(row.version_code),
        unsignedSha256: row.sha256, signedSha256, certSha256,
        vydaniId: Number(row.vydani_id),
        generation: Number(row.generation ?? 0) } },
  };
}

// Spálení schválení po selhání služby po claimu: lístek je
// terminální a lidské schválení se ruší, takže opakování
// vyžaduje nové schválení člověkem (vyšší generace). Důvod je
// jen kód z allowlistu, nikdy volný text/hodnoty.
export function burnSigningApproval(db, approvalId, body, {
  now = new Date(),
} = {}) {
  const nonce = typeof body?.nonce === "string" ? body.nonce : "";
  const reason = typeof body?.reason === "string" ? body.reason : "";
  if (!nonce || nonce.length > 200 || !BURN_REASONS.has(reason)) {
    return denied(400, "signing_burn_invalid", "invalid_body",
      { auditDetail: { approvalId: String(approvalId).slice(0, 80) } });
  }
  const row = loadTicket(db, approvalId);
  if (!row) {
    return denied(404, "signing_approval_not_found", "not_found",
      { auditDetail: { approvalId: String(approvalId).slice(0, 80) } });
  }
  const base = { productId: row.product_id,
    auditDetail: { approvalId: row.id, packageId: row.package_id,
      versionCode: Number(row.version_code),
      vydaniId: Number(row.vydani_id),
      generation: Number(row.generation ?? 0), reason } };
  if (!timingSafeHexEqual(nonceHash(nonce), row.nonce_hash)) {
    return denied(403, "signing_nonce_mismatch", "nonce_mismatch", base);
  }
  if (row.stav === "consumed") {
    return denied(409, "signing_approval_consumed", "burn_consumed",
      base);
  }
  if (row.stav === "burned") {
    return denied(409, "signing_approval_burned", "replay_burned",
      base);
  }
  const nowIso = now.toISOString();
  db.exec("BEGIN IMMEDIATE");
  try {
    const info = db.prepare(
      `UPDATE store_signing_approval
          SET stav = 'burned', burn_reason = ?
        WHERE id = ? AND stav IN ('claimed','expired')`,
    ).run(reason, row.id);
    if (Number(info.changes) !== 1) {
      db.exec("ROLLBACK");
      return denied(409, "signing_approval_burned", "burn_race", base);
    }
    // Lidské schválení padá: vydání zpět do návrhu, signed pole
    // pryč. Nové schválení člověkem zvýší generaci.
    db.prepare(
      `UPDATE store_vydani
          SET stav = CASE WHEN stav = 'schvaleno'
                THEN 'navrh' ELSE stav END,
              schvaleni_role = NULL, schvalil = NULL,
              schvaleno_kdy = NULL,
              schvaleni_version_code = NULL,
              schvaleni_sha256 = NULL,
              schvaleni_manifest_sha256 = NULL,
              signed_sha256 = NULL, signed_size_bytes = NULL,
              signed_at = NULL, updated_at = ?
        WHERE id = ? AND schvaleni_generace = ?`,
    ).run(nowIso, Number(row.vydani_id), Number(row.generation ?? 0));
    db.exec("COMMIT");
  } catch (e) {
    try { db.exec("ROLLBACK"); } catch { /* už vráceno */ }
    throw e;
  }
  return {
    status: 200,
    approval: {
      approvalId: row.id, stav: "burned", reason,
      packageId: row.package_id,
      versionCode: Number(row.version_code),
      generation: Number(row.generation ?? 0),
    },
    audit: { action: "signing_approval_burned",
      productId: row.product_id,
      detail: { actor: "signing-service", approvalId: row.id,
        packageId: row.package_id,
        versionCode: Number(row.version_code),
        vydaniId: Number(row.vydani_id),
        generation: Number(row.generation ?? 0), reason } },
  };
}
