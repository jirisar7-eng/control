// Trezor v Synthesis Control (1.20.77, Jiří 25. 12. 2026:
// trezor pryč z Táta má právo, do control.tatovacesta.cz/trezor/).
// Části: Naše Synthesis (AI trezor zvlášť, projekty/API,
// servery, pošta, databáze), Třetí strany (externí služby,
// dodavatelé, cizí API — vydavatel a účel), Osobní Jiřího
// zvlášť. Hodnoty jen šifrovaně (AES-256-GCM, klíč jen
// v serverovém prostředí, stejný jako jednorázová
// předání), nikdy v seznamu, hledání, auditu ani logu.
// Majitel čte hodnotu jen po step-up ověření, Sofie jen
// zapisuje a hodnotu zpět nečte, kolega jen svoje.
// Osobní část vidí jen majitel, ani metadata ne.
import { createHash, randomBytes } from "node:crypto";
import { decryptHandoffValue, encryptHandoffValue,
  secretHandoffAvailable } from "./agent-secrets.mjs";

export const VAULT_PARTS = [
  { id: "nase", label: "Naše Synthesis" },
  { id: "treti", label: "Třetí strany" },
  { id: "osobni", label: "Osobní Jiřího" },
];
export const VAULT_CATEGORIES = {
  nase: [
    { id: "ai", label: "AI kolegové (AI trezor)" },
    { id: "projekty", label: "Projekty a API klíče" },
    { id: "servery", label: "Servery a hosting" },
    { id: "posta", label: "Pošta" },
    { id: "databaze", label: "Databáze" },
  ],
  treti: [
    { id: "externi", label: "Externí služby" },
    { id: "dodavatele", label: "Dodavatelé" },
    { id: "cizi-api", label: "Cizí API" },
  ],
  osobni: [{ id: "osobni", label: "Osobní" }],
};
export const vaultAvailable = (env = process.env) =>
  secretHandoffAvailable(env);

export function ensureVaultTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS vault_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      part TEXT NOT NULL,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      owner_name TEXT NOT NULL DEFAULT '',
      colleague_name TEXT,
      project_id TEXT,
      issuer TEXT,
      purpose TEXT,
      scopes TEXT,
      value_enc TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      source TEXT NOT NULL DEFAULT 'control',
      source_ref TEXT,
      created_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      rotated_at TEXT,
      revoked_at TEXT,
      last_used_at TEXT,
      expires_at TEXT
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_vault_source_ref
      ON vault_entries(source, source_ref)
      WHERE source_ref IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_vault_part_cat
      ON vault_entries(part, category, status);
    CREATE INDEX IF NOT EXISTS idx_vault_colleague
      ON vault_entries(colleague_name, status);
    CREATE TABLE IF NOT EXISTS vault_stepup (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      email TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS vault_entry_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code_hash TEXT NOT NULL UNIQUE,
      part TEXT NOT NULL,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      purpose TEXT NOT NULL,
      issuer TEXT,
      owner_name TEXT NOT NULL DEFAULT '',
      colleague_name TEXT,
      project_id TEXT,
      scopes TEXT,
      entry_expires_at TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      vault_entry_id INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_vault_req_status
      ON vault_entry_requests(status, expires_at);
  `);
  // Davka D: legacy part=control neni ve VAULT_PARTS,
  // UI taby ho neukazou (zive 1 aktivni zaznam skryty).
  // Idempotentni migrace metadat na nase; hodnota se
  // necte ani nemeni, osobni cast se netyka.
  db.prepare(
    `UPDATE vault_entries SET part = 'nase',
       category = CASE WHEN category IN
         ('ai','projekty','servery','posta','databaze')
         THEN category ELSE 'projekty' END
     WHERE part = 'control'`).run();
}

const clean = (v, max) => typeof v === "string"
  ? v.trim().slice(0, max) : "";
const isIso = (v) => typeof v === "string" &&
  !Number.isNaN(Date.parse(v));

export function validateVaultInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const part = clean(body.part, 20);
  const category = clean(body.category, 40);
  if (!VAULT_PARTS.some((p) => p.id === part)) {
    return { error: "invalid_vault_part" };
  }
  if (!VAULT_CATEGORIES[part].some((c) => c.id === category)) {
    return { error: "invalid_vault_category" };
  }
  const name = clean(body.name, 200);
  if (!name || /[\u0000-\u001f\u007f]/.test(name)) {
    return { error: "invalid_vault_name" };
  }
  const value = typeof body.value === "string" ? body.value : "";
  if (!value || value.length > 8192) {
    return { error: "invalid_vault_value" };
  }
  if (part === "treti" && !clean(body.issuer, 200)) {
    return { error: "vault_issuer_required" };
  }
  return { entry: {
    part, category, name, value,
    ownerName: clean(body.ownerName, 120),
    colleagueName: clean(body.colleagueName, 120) || null,
    projectId: clean(body.projectId, 80) || null,
    issuer: clean(body.issuer, 200) || null,
    purpose: clean(body.purpose, 500) || null,
    scopes: clean(body.scopes, 500) || null,
    source: clean(body.source, 40) || "control",
    sourceRef: clean(body.sourceRef, 200) || null,
    expiresAt: isIso(body.expiresAt) ? body.expiresAt : null,
  } };
}

// Metadata záznamu; hodnota se nikdy nevrací v seznamu.
export function vaultEntryView(row) {
  if (!row) return null;
  const part = VAULT_PARTS.find((p) => p.id === row.part);
  const cat = (VAULT_CATEGORIES[row.part] || [])
    .find((c) => c.id === row.category);
  return {
    id: Number(row.id),
    part: row.part, partLabel: part?.label ?? row.part,
    category: row.category,
    categoryLabel: cat?.label ?? row.category,
    name: row.name,
    ownerName: row.owner_name || null,
    colleagueName: row.colleague_name ?? null,
    projectId: row.project_id ?? null,
    issuer: row.issuer ?? null,
    purpose: row.purpose ?? null,
    scopes: row.scopes ?? null,
    status: row.status,
    source: row.source,
    createdBy: row.created_by || null,
    createdAt: row.created_at,
    rotatedAt: row.rotated_at ?? null,
    revokedAt: row.revoked_at ?? null,
    lastUsedAt: row.last_used_at ?? null,
    expiresAt: row.expires_at ?? null,
    hasValue: Boolean(row.value_enc),
  };
}

// Davka C 1.22.127: strojovy metadata dluh trezoru (jen
// metadata, hodnota se necte). Aktivni zaznam je neuplny,
// kdyz chybi vlastnik/ucel/scopes/expirace/vydavatel, nebo
// je vydavatel placeholder migrace (= nazev zaznamu).
// Revokovany zaznam dluh netvori. Nic se nemaze ani
// nerotuje; doplneni/rotace/duplicity cekaji majitele.
export function vaultMetadataGaps(row) {
  if (!row || row.status !== "active") return [];
  const gaps = [];
  if (!String(row.owner_name ?? "").trim()) gaps.push("ownerName");
  if (!String(row.purpose ?? "").trim()) gaps.push("purpose");
  if (!String(row.scopes ?? "").trim()) gaps.push("scopes");
  const issuer = String(row.issuer ?? "").trim();
  if (!issuer) gaps.push("issuer");
  else if (issuer === String(row.name ?? "").trim()) {
    gaps.push("issuerPlaceholder");
  }
  if (!row.expires_at) gaps.push("expiresAt");
  return gaps;
}

export function vaultCountsSummary(rows) {
  const active = rows.filter((r) => r.status === "active");
  const dupNames = new Map();
  for (const r of active) {
    dupNames.set(r.name, (dupNames.get(r.name) || 0) + 1);
  }
  const dupGroups = [...dupNames.values()].filter((n) => n > 1);
  const byField = {};
  const incompleteIds = [];
  for (const r of active) {
    const gaps = vaultMetadataGaps(r);
    if (!gaps.length) continue;
    incompleteIds.push(Number(r.id));
    for (const g of gaps) byField[g] = (byField[g] || 0) + 1;
  }
  return {
    total: rows.length,
    active: active.length,
    revoked: rows.filter((r) => r.status === "revoked").length,
    duplicateActiveGroups: dupGroups.length,
    duplicateActiveExtra: dupGroups
      .reduce((a, n) => a + n - 1, 0),
    metadataIncomplete: incompleteIds.length,
    metadataIncompleteIds: incompleteIds,
    metadataGapsByField: byField,
  };
}

export function insertVaultEntry(db, entry, actor, nowIso,
  env = process.env) {
  const enc = encryptHandoffValue(entry.value, env);
  if (!enc) return { error: "vault_not_configured", status: 503 };
  if (entry.sourceRef) {
    const existing = db.prepare(
      "SELECT * FROM vault_entries WHERE source=? AND source_ref=?",
    ).get(entry.source, entry.sourceRef);
    if (existing) {
      return { entry: vaultEntryView(existing), duplicate: true };
    }
  }
  const info = db.prepare(
    `INSERT INTO vault_entries
       (part, category, name, owner_name, colleague_name,
        project_id, issuer, purpose, scopes, value_enc,
        source, source_ref, created_by, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(entry.part, entry.category, entry.name, entry.ownerName,
    entry.colleagueName, entry.projectId, entry.issuer,
    entry.purpose, entry.scopes, enc, entry.source,
    entry.sourceRef, actor, nowIso, entry.expiresAt);
  const row = db.prepare("SELECT * FROM vault_entries WHERE id=?")
    .get(Number(info.lastInsertRowid));
  return { entry: vaultEntryView(row), duplicate: false };
}

export function revealVaultEntry(db, id, nowIso,
  env = process.env) {
  const row = db.prepare("SELECT * FROM vault_entries WHERE id=?")
    .get(id);
  if (!row || row.status !== "active" || !row.value_enc) {
    return null;
  }
  const value = decryptHandoffValue(row.value_enc, env);
  if (value === null) return null;
  db.prepare("UPDATE vault_entries SET last_used_at=? WHERE id=?")
    .run(nowIso, id);
  return { entry: vaultEntryView(row), value };
}

export function rotateVaultEntry(db, id, value, nowIso,
  env = process.env) {
  const row = db.prepare("SELECT * FROM vault_entries WHERE id=?")
    .get(id);
  if (!row || row.status !== "active") return null;
  const enc = encryptHandoffValue(value, env);
  if (!enc) return { error: "vault_not_configured", status: 503 };
  db.prepare(
    "UPDATE vault_entries SET value_enc=?, rotated_at=? WHERE id=?",
  ).run(enc, nowIso, id);
  return { entry: vaultEntryView(db.prepare(
    "SELECT * FROM vault_entries WHERE id=?").get(id)) };
}

export function revokeVaultEntry(db, id, nowIso) {
  const row = db.prepare("SELECT * FROM vault_entries WHERE id=?")
    .get(id);
  if (!row) return null;
  if (row.status === "active") {
    db.prepare(
      `UPDATE vault_entries
          SET status='revoked', value_enc=NULL, revoked_at=?
        WHERE id=?`).run(nowIso, id);
  }
  return vaultEntryView(db.prepare(
    "SELECT * FROM vault_entries WHERE id=?").get(id));
}

// Step-up majitele: krátký token vázaný na účet, v DB jen
// otisk. Vydává se po ověření hesla majitele (server.mjs),
// platí 5 minut, hodnotu bez něj majitel neuvidí.
export function createVaultStepUp(db, userId, email, nowIso) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.parse(nowIso) + 5 * 60_000)
    .toISOString();
  db.prepare("DELETE FROM vault_stepup WHERE expires_at <= ?")
    .run(nowIso);
  db.prepare(
    `INSERT INTO vault_stepup
       (token_hash, user_id, email, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(createHash("sha256").update(token).digest("hex"),
    userId, email, expiresAt, nowIso);
  return { token, expiresAt };
}
export function verifyVaultStepUp(db, token, userId, nowIso) {
  if (typeof token !== "string" || token.length < 20) return false;
  const row = db.prepare(
    "SELECT * FROM vault_stepup WHERE token_hash=?",
  ).get(createHash("sha256").update(token).digest("hex"));
  return Boolean(row && Number(row.user_id) === Number(userId) &&
    row.expires_at > nowIso);
}

// Mapování starých kategorií trezoru Táty na části a
// kategorie Controlu. Nezařaditelné se nehádá: vrací null
// a rozhodne Sofie.
const TATA_CATEGORY_MAP = {
  vps: ["nase", "servery"],
  web: ["nase", "projekty"],
  sofie: ["nase", "ai"],
  ai: ["treti", "externi"],
  posta: ["nase", "posta"],
  integrace: ["treti", "cizi-api"],
  "statni-data": ["treti", "externi"],
};
export function mapTataVaultCategory(category) {
  const key = String(category || "").trim().toLowerCase();
  const mapped = TATA_CATEGORY_MAP[key];
  return mapped ? { part: mapped[0], category: mapped[1] } : null;
}

export function vaultCounts(db) {
  const rows = db.prepare(
    `SELECT part, category, status, COUNT(*) n
       FROM vault_entries GROUP BY part, category, status`,
  ).all();
  const counts = { total: 0, byPart: {}, byCategory: {} };
  for (const r of rows) {
    counts.total += Number(r.n);
    counts.byPart[r.part] = (counts.byPart[r.part] || 0) +
      Number(r.n);
    const key = `${r.part}/${r.category}`;
    counts.byCategory[key] = (counts.byCategory[key] || 0) +
      Number(r.n);
  }
  return counts;
}

// WebAuthn/passkey otisk majitele (1.22.16, Jiří 27. 12.
// 2026 18:01: Má chtít otisk). Heslo jen záloha.
import { createVerify, createPublicKey } from "node:crypto";
// Jednorázový odkaz pro zadání hodnoty tajemství přímo
// do trezoru (1.22.42): Sofie přes agentní API založí
// požadavek (část, kategorie, název, účel, expirace),
// majitel otevře odkaz a zadá hodnotu a případně
// uživatelské jméno. Hodnota jde šifrovaně rovnou do
// trezoru, Sofie ji nikdy neuvidí ani v odpovědi API.
// V DB je jen otisk kódu odkazu, odkaz po použití nebo
// expiraci neplatí, audit je bez hodnoty, uživatelského
// jména, odkazu i kódu.
export function validateVaultEntryRequest(body, nowIso) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const part = clean(body.part, 20);
  const category = clean(body.category, 40);
  if (!VAULT_PARTS.some((p) => p.id === part)) {
    return { error: "invalid_vault_part" };
  }
  if (!VAULT_CATEGORIES[part].some((c) => c.id === category)) {
    return { error: "invalid_vault_category" };
  }
  const name = clean(body.name, 200);
  if (!name || /[\u0000-\u001f\u007f]/.test(name)) {
    return { error: "invalid_vault_name" };
  }
  const purpose = clean(body.purpose, 500);
  if (!purpose) return { error: "vault_purpose_required" };
  if (part === "treti" && !clean(body.issuer, 200)) {
    return { error: "vault_issuer_required" };
  }
  const now = Date.parse(nowIso);
  let expiresAt = null;
  if (body.expiresAt !== undefined && body.expiresAt !== null) {
    if (!isIso(body.expiresAt)) {
      return { error: "invalid_vault_link_expiry" };
    }
    expiresAt = new Date(body.expiresAt).toISOString();
  } else {
    const minutes = body.expiresMinutes === undefined
      ? 60 : Number(body.expiresMinutes);
    if (!Number.isFinite(minutes) || minutes < 5 ||
        minutes > 7 * 24 * 60) {
      return { error: "invalid_vault_link_expiry" };
    }
    expiresAt = new Date(now + Math.trunc(minutes) * 60_000)
      .toISOString();
  }
  if (Date.parse(expiresAt) <= now ||
      Date.parse(expiresAt) > now + 7 * 24 * 60 * 60_000) {
    return { error: "invalid_vault_link_expiry" };
  }
  return { request: {
    part, category, name, purpose,
    issuer: clean(body.issuer, 200) || null,
    ownerName: clean(body.ownerName, 120),
    colleagueName: clean(body.colleagueName, 120) || null,
    projectId: clean(body.projectId, 80) || null,
    scopes: clean(body.scopes, 500) || null,
    entryExpiresAt: isIso(body.entryExpiresAt)
      ? new Date(body.entryExpiresAt).toISOString() : null,
    expiresAt,
  } };
}

export function vaultEntryRequestView(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    part: row.part, category: row.category,
    name: row.name, purpose: row.purpose,
    issuer: row.issuer ?? null,
    status: row.status,
    createdBy: row.created_by || null,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    usedAt: row.used_at ?? null,
    vaultEntryId: row.vault_entry_id == null
      ? null : Number(row.vault_entry_id),
  };
}

export function createVaultEntryRequest(db, request, actor,
  nowIso) {
  ensureVaultTables(db);
  const code = randomBytes(32).toString("base64url");
  const info = db.prepare(
    `INSERT INTO vault_entry_requests
       (code_hash, part, category, name, purpose, issuer,
        owner_name, colleague_name, project_id, scopes,
        entry_expires_at, created_by, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(createHash("sha256").update(code).digest("hex"),
    request.part, request.category, request.name,
    request.purpose, request.issuer, request.ownerName,
    request.colleagueName, request.projectId, request.scopes,
    request.entryExpiresAt, actor, nowIso, request.expiresAt);
  const row = db.prepare(
    "SELECT * FROM vault_entry_requests WHERE id=?")
    .get(Number(info.lastInsertRowid));
  return { request: vaultEntryRequestView(row), code };
}

const vaultLinkCodeOk = (code) => typeof code === "string" &&
  /^[A-Za-z0-9_-]{20,128}$/.test(code);

export function getVaultEntryRequestByCode(db, code, nowIso) {
  ensureVaultTables(db);
  if (!vaultLinkCodeOk(code)) return null;
  const hash = createHash("sha256").update(code).digest("hex");
  const row = db.prepare(
    "SELECT * FROM vault_entry_requests WHERE code_hash=?")
    .get(hash);
  if (!row) return null;
  if (row.status === "pending" && row.expires_at <= nowIso) {
    db.prepare(
      `UPDATE vault_entry_requests SET status='expired'
        WHERE id=? AND status='pending'`).run(row.id);
    return { ...row, status: "expired" };
  }
  return row;
}

export function fulfillVaultEntryRequest(db, code, input,
  nowIso, env = process.env) {
  const value = typeof input?.value === "string"
    ? input.value : "";
  if (!value || value.length > 8192) {
    return { error: "invalid_vault_value", status: 400 };
  }
  const username = clean(input?.username, 120);
  if (/[\u0000-\u001f\u007f]/.test(username)) {
    return { error: "invalid_vault_username", status: 400 };
  }
  if (!vaultAvailable(env)) {
    return { error: "vault_not_configured", status: 503 };
  }
  ensureVaultTables(db);
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = getVaultEntryRequestByCode(db, code, nowIso);
    if (!row || row.status !== "pending") {
      db.exec("COMMIT");
      return { error: "vault_link_invalid", status: 410 };
    }
    const claimed = db.prepare(
      `UPDATE vault_entry_requests
          SET status='used', used_at=?
        WHERE id=? AND status='pending' AND expires_at>?`,
    ).run(nowIso, row.id, nowIso);
    if (Number(claimed.changes) !== 1) {
      db.exec("COMMIT");
      return { error: "vault_link_invalid", status: 410 };
    }
    const saved = insertVaultEntry(db, {
      part: row.part, category: row.category, name: row.name,
      value, ownerName: username || row.owner_name || "",
      colleagueName: row.colleague_name,
      projectId: row.project_id, issuer: row.issuer,
      purpose: row.purpose, scopes: row.scopes,
      source: "jednorazovy-odkaz",
      sourceRef: `pozadavek-${row.id}`,
      expiresAt: row.entry_expires_at,
    }, "majitel-pres-jednorazovy-odkaz", nowIso, env);
    if (saved.error) {
      db.exec("ROLLBACK");
      return { error: saved.error, status: saved.status ?? 503 };
    }
    db.prepare(
      `UPDATE vault_entry_requests SET vault_entry_id=?
        WHERE id=?`).run(saved.entry.id, row.id);
    db.exec("COMMIT");
    return { request: vaultEntryRequestView(db.prepare(
      "SELECT * FROM vault_entry_requests WHERE id=?")
      .get(row.id)), entry: saved.entry };
  } catch (e) {
    try { db.exec("ROLLBACK"); } catch {}
    throw e;
  }
}

export function revokeVaultEntryRequest(db, id, nowIso) {
  ensureVaultTables(db);
  const row = db.prepare(
    "SELECT * FROM vault_entry_requests WHERE id=?").get(id);
  if (!row) return null;
  if (row.status === "pending") {
    db.prepare(
      `UPDATE vault_entry_requests SET status='revoked'
        WHERE id=? AND status='pending'`).run(id);
  }
  return vaultEntryRequestView(db.prepare(
    "SELECT * FROM vault_entry_requests WHERE id=?").get(id));
}

export function ensureWebAuthnTables(db){db.exec(`CREATE TABLE IF NOT EXISTS vault_webauthn_credentials(credential_id TEXT PRIMARY KEY,user_id INTEGER NOT NULL,email TEXT NOT NULL,public_key_jwk TEXT NOT NULL,sign_count INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL,last_used_at TEXT);CREATE TABLE IF NOT EXISTS vault_webauthn_challenges(challenge_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL,purpose TEXT NOT NULL,expires_at TEXT NOT NULL,created_at TEXT NOT NULL);`)}
const b64u=(b)=>Buffer.from(b).toString("base64url");
const unb64u=(s)=>Buffer.from(String(s||""),"base64url");
export function createWebAuthnChallenge(db,userId,purpose,nowIso){ensureWebAuthnTables(db);const challenge=randomBytes(32).toString("base64url");const expiresAt=new Date(Date.parse(nowIso)+5*60_000).toISOString();db.prepare("DELETE FROM vault_webauthn_challenges WHERE expires_at<=?").run(nowIso);db.prepare("INSERT INTO vault_webauthn_challenges VALUES(?,?,?,?,?)").run(createHash("sha256").update(challenge).digest("hex"),userId,purpose,expiresAt,nowIso);return{challenge,expiresAt}}
function consumeChallenge(db,challenge,userId,purpose,nowIso){const h=createHash("sha256").update(String(challenge||"")).digest("hex");const row=db.prepare("SELECT * FROM vault_webauthn_challenges WHERE challenge_hash=?").get(h);db.prepare("DELETE FROM vault_webauthn_challenges WHERE challenge_hash=?").run(h);return Boolean(row&&Number(row.user_id)===Number(userId)&&row.purpose===purpose&&row.expires_at>nowIso)}
// Minimal CBOR decoder for attestation/authenticator data.
function cbor(buf,off=0){const ib=buf[off++],major=ib>>5,ai=ib&31;let len;if(ai<24)len=ai;else if(ai===24)len=buf[off++];else if(ai===25){len=buf.readUInt16BE(off);off+=2}else if(ai===26){len=buf.readUInt32BE(off);off+=4}else if(ai===27){len=Number(buf.readBigUInt64BE(off));off+=8}else throw new Error("cbor");if(major===0)return[len,off];if(major===1)return[-1-len,off];if(major===2)return[buf.subarray(off,off+len),off+len];if(major===3)return[buf.subarray(off,off+len).toString(),off+len];if(major===4){const a=[];for(let i=0;i<len;i++){const[v,o]=cbor(buf,off);a.push(v);off=o}return[a,off]}if(major===5){const m=new Map();for(let i=0;i<len;i++){const[k,o1]=cbor(buf,off);const[v,o2]=cbor(buf,o1);m.set(k,v);off=o2}return[m,off]}if(major===7){if(ai===20)return[false,off];if(ai===21)return[true,off];if(ai===22)return[null,off]}throw new Error("cbor_major")}
function parseAuthData(buf){if(buf.length<37)throw new Error("auth_data");const rpIdHash=buf.subarray(0,32),flags=buf[32],signCount=buf.readUInt32BE(33);let off=37,credentialId=null,publicKeyJwk=null;if(flags&0x40){const credLen=buf.readUInt16BE(off+16);credentialId=b64u(buf.subarray(off+18,off+18+credLen));const coseOff=off+18+credLen;const[cose]=cbor(buf,coseOff);const kty=cose.get(1);if(kty===2){publicKeyJwk={kty:"EC",crv:"P-256",x:b64u(cose.get(-2)),y:b64u(cose.get(-3))}}else if(kty===3){publicKeyJwk={kty:"RSA",n:b64u(cose.get(-1)),e:b64u(cose.get(-2))}}else throw new Error("cose_kty")}return{rpIdHash,flags,signCount,credentialId,publicKeyJwk}}
function checkClient(clientDataJSON,type,origin,rpId,authData){const client=JSON.parse(unb64u(clientDataJSON).toString());if(client.type!==type)throw new Error("client_type");if(client.origin!==origin)throw new Error("origin");const parsed=parseAuthData(authData);if(!parsed.rpIdHash.equals(createHash("sha256").update(rpId).digest()))throw new Error("rp_id");if(!(parsed.flags&0x01))throw new Error("user_presence");if(!(parsed.flags&0x04))throw new Error("user_verification_required");return{client,parsed}}
export function registerWebAuthnCredential(db,{userId,email,credential,origin,rpId,nowIso}){ensureWebAuthnTables(db);const att=unb64u(credential?.response?.attestationObject);const[attObj]=cbor(att);const authData=attObj.get("authData");const{client,parsed}=checkClient(credential.response.clientDataJSON,"webauthn.create",origin,rpId,authData);if(!consumeChallenge(db,client.challenge,userId,"register",nowIso))throw new Error("challenge");if(!parsed.credentialId||!parsed.publicKeyJwk)throw new Error("credential");db.prepare("INSERT OR REPLACE INTO vault_webauthn_credentials VALUES(?,?,?,?,?,?,NULL)").run(parsed.credentialId,userId,email,JSON.stringify(parsed.publicKeyJwk),parsed.signCount,nowIso);return{credentialId:parsed.credentialId}}
export function listWebAuthnCredentials(db,userId){ensureWebAuthnTables(db);return db.prepare("SELECT credential_id,sign_count,created_at,last_used_at FROM vault_webauthn_credentials WHERE user_id=?").all(userId).map(r=>({id:r.credential_id,type:"public-key",signCount:r.sign_count,createdAt:r.created_at,lastUsedAt:r.last_used_at}))}
export function verifyWebAuthnAssertion(db,{userId,credential,origin,rpId,nowIso}){ensureWebAuthnTables(db);const credId=credential?.id;const row=db.prepare("SELECT * FROM vault_webauthn_credentials WHERE credential_id=? AND user_id=?").get(credId,userId);if(!row)throw new Error("credential_not_found");const authData=unb64u(credential.response.authenticatorData);const clientData=unb64u(credential.response.clientDataJSON);const{client,parsed}=checkClient(credential.response.clientDataJSON,"webauthn.get",origin,rpId,authData);if(!consumeChallenge(db,client.challenge,userId,"auth",nowIso))throw new Error("challenge");const signed=Buffer.concat([authData,createHash("sha256").update(clientData).digest()]);const key=createPublicKey({key:JSON.parse(row.public_key_jwk),format:"jwk"});const verifier=createVerify("sha256");verifier.update(signed);verifier.end();const sig=unb64u(credential.response.signature);const ok=key.asymmetricKeyType==="ec"?verifier.verify({key,dsaEncoding:"der"},sig):verifier.verify(key,sig);if(!ok)throw new Error("signature");if(parsed.signCount>0&&row.sign_count>0&&parsed.signCount<=row.sign_count)throw new Error("sign_count");db.prepare("UPDATE vault_webauthn_credentials SET sign_count=?,last_used_at=? WHERE credential_id=?").run(parsed.signCount,nowIso,credId);return{credentialId:credId,signCount:parsed.signCount}}
