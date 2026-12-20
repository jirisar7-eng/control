// Licence napříč Synthesis (Jiří 20. 12. 2026 20:13):
// „Licence musí být na všechny projekty napříč Synthesis.“
// Jeden Synthesis ID účet / instalace, licence s rozsahem
// projektů (ALL nebo seznam), Control je centrální autorita
// licencí pro celý ekosystém. Doplňuje per-projekt instalační
// klíče (installations), nenahrazuje je: instalační klíč je
// pseudonymní instalace jednoho projektu, Synthesis licence
// je nárok účtu napříč projekty.
import { randomUUID } from "node:crypto";

export const LICENCE_EDITIONS = ["COMMUNITY", "FAMILY", "SCHOOL", "ORGANIZATION"];

export function ensureLicenceTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS synthesis_licences (
      id TEXT PRIMARY KEY,
      account_ref TEXT,
      installation_ref TEXT,
      edition TEXT NOT NULL DEFAULT 'COMMUNITY',
      status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','revoked')),
      projects_json TEXT NOT NULL DEFAULT '["ALL"]',
      entitlements_json TEXT NOT NULL DEFAULT '[]',
      issued_at TEXT NOT NULL,
      expires_at TEXT,
      revoked_at TEXT,
      created_by TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_synthesis_licences_account
      ON synthesis_licences(account_ref, status);
  `);
}

const PRODUCT_ID_RE = /^[A-Z][A-Z0-9_-]{1,63}$/;

export function validateLicenceInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const accountRef = body.accountRef == null ? null
    : String(body.accountRef).trim().slice(0, 200) || null;
  const installationRef = body.installationRef == null ? null
    : String(body.installationRef).trim().slice(0, 200) || null;
  if (!accountRef && !installationRef) {
    return { error: "licence_subject_required" };
  }
  const edition = body.edition ?? "COMMUNITY";
  if (!LICENCE_EDITIONS.includes(edition)) return { error: "invalid_edition" };
  let projects = body.projects ?? ["ALL"];
  if (!Array.isArray(projects) || !projects.length ||
      projects.some((p) => p !== "ALL" &&
        (typeof p !== "string" || !PRODUCT_ID_RE.test(p)))) {
    return { error: "invalid_projects" };
  }
  projects = [...new Set(projects)];
  if (projects.includes("ALL")) projects = ["ALL"];
  const entitlements = body.entitlements ?? [];
  if (!Array.isArray(entitlements) ||
      entitlements.some((e) => typeof e !== "string" ||
        !/^[a-z][a-z0-9_-]{0,63}$/.test(e))) {
    return { error: "invalid_entitlements" };
  }
  let expiresDays = null;
  if (body.expiresDays !== undefined && body.expiresDays !== null) {
    if (!Number.isInteger(body.expiresDays) ||
        body.expiresDays < 1 || body.expiresDays > 3650) {
      return { error: "invalid_expiry" };
    }
    expiresDays = body.expiresDays;
  }
  return { accountRef, installationRef, edition, projects,
    entitlements: [...new Set(entitlements)], expiresDays };
}

function parseList(json, fallback) {
  try {
    const v = JSON.parse(json || "[]");
    return Array.isArray(v) ? v : fallback;
  } catch { return fallback; }
}

export function licenceView(row, now = Date.now()) {
  const expired = !row.revoked_at && row.expires_at &&
    Date.parse(row.expires_at) <= now;
  return {
    id: row.id,
    accountRef: row.account_ref,
    installationRef: row.installation_ref,
    edition: row.edition,
    status: row.revoked_at ? "revoked" : expired ? "expired" : "active",
    projects: parseList(row.projects_json, []),
    entitlements: parseList(row.entitlements_json, []),
    issuedAt: row.issued_at,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

export function licenceCoversProject(view, productId) {
  return view.status === "active" &&
    (view.projects.includes("ALL") || view.projects.includes(productId));
}

export function createLicence(db, input, createdBy, nowIso) {
  const id = `syn-lic-${randomUUID()}`;
  const ts = nowIso();
  db.prepare(
    `INSERT INTO synthesis_licences
       (id, account_ref, installation_ref, edition, status,
        projects_json, entitlements_json, issued_at, expires_at,
        created_by, created_at)
     VALUES (?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?)`,
  ).run(id, input.accountRef, input.installationRef, input.edition,
    JSON.stringify(input.projects), JSON.stringify(input.entitlements),
    ts,
    input.expiresDays
      ? new Date(Date.now() + input.expiresDays * 86400000).toISOString()
      : null,
    createdBy, ts);
  return db.prepare("SELECT * FROM synthesis_licences WHERE id = ?").get(id);
}

// Ověření licence pro projekt: podle id, účtu nebo instalace.
// Vrací nejlepší aktivní licenci pokrývající projekt, jinak
// důvod zamítnutí. Fail-closed.
export function verifyLicence(db, { licenceId, accountRef,
  installationRef, productId }) {
  let rows = [];
  if (licenceId) {
    const row = db.prepare(
      "SELECT * FROM synthesis_licences WHERE id = ?").get(licenceId);
    rows = row ? [row] : [];
  } else if (accountRef) {
    rows = db.prepare(
      "SELECT * FROM synthesis_licences WHERE account_ref = ? ORDER BY created_at DESC",
    ).all(accountRef);
  } else if (installationRef) {
    rows = db.prepare(
      "SELECT * FROM synthesis_licences WHERE installation_ref = ? ORDER BY created_at DESC",
    ).all(installationRef);
  }
  const views = rows.map((r) => licenceView(r));
  const covering = views.find((v) => licenceCoversProject(v, productId));
  if (covering) return { valid: true, licence: covering };
  return {
    valid: false,
    reason: !views.length ? "unknown_licence"
      : views.every((v) => v.status !== "active") ? "licence_not_active"
      : "project_not_covered",
    licences: views,
  };
}
