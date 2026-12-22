// Registrace dobrovolníka přímo v Controlu + převzetí
// z registrace projektu a licence osoby (Jiří 22. 12. 2026
// 13:05 a 13:06). Záznam drží jen skutečné (neveřejné)
// jméno, e-mail, zdroj registrace a souhlas — žádná dětská
// data ani heslo z projektu. Licence (dobrovolnická /
// člena týmu) se vydává se schválením správcem, rozsah
// projektů podle role tokenu; odvolání licence zneplatní
// tokeny osoby. Licence nikdy nedává přístup nad roli.
import { randomBytes } from "node:crypto";
import { validatePersonName } from "./agent-tokens.mjs";

export const PERSON_LICENCE_TYPES = ["volunteer", "team"];

export function ensureControlVolunteerTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS control_volunteers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL DEFAULT 'volunteer'
        CHECK (kind IN ('volunteer','team')),
      person_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      source TEXT NOT NULL DEFAULT 'control'
        CHECK (source IN ('control','project')),
      source_project TEXT,
      source_ref TEXT,
      consent_at TEXT,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','approved','rejected','revoked')),
      licence_type TEXT CHECK (licence_type IN ('volunteer','team')),
      licence_id TEXT UNIQUE,
      licence_status TEXT NOT NULL DEFAULT 'none'
        CHECK (licence_status IN ('none','active','revoked')),
      licence_projects_json TEXT NOT NULL DEFAULT '[]',
      approved_by TEXT,
      approved_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}

export function controlVolunteerView(row) {
  if (!row) return null;
  let projects = [];
  try { projects = JSON.parse(row.licence_projects_json || "[]"); }
  catch { projects = []; }
  return {
    id: Number(row.id), kind: row.kind,
    personName: row.person_name, email: row.email,
    source: row.source, sourceProject: row.source_project,
    sourceRef: row.source_ref, consentAt: row.consent_at,
    status: row.status,
    licence: row.licence_id ? {
      id: row.licence_id, type: row.licence_type,
      typeLabel: row.licence_type === "team"
        ? "Licence člena týmu" : "Dobrovolnická licence",
      status: row.licence_status, projectIds: projects,
    } : null,
    approvedBy: row.approved_by, approvedAt: row.approved_at,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

export function validateVolunteerRegistration(body,
  { requireConsent = true } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid_body" };
  }
  const person = validatePersonName(
    body.personName ?? body.person_name ?? body.name,
    { required: true });
  if (person.error) return { error: person.error };
  const email = typeof body.email === "string"
    ? body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "invalid_email" };
  }
  if (requireConsent && body.consent !== true) {
    return { error: "consent_required" };
  }
  const kind = body.kind === "team" ? "team" : "volunteer";
  return { personName: person.personName, email, kind };
}

export function newPersonLicenceId() {
  return `lic_osoba_${randomBytes(12).toString("base64url")}`;
}

export const VOLUNTEER_REGISTRATION_HTML = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Registrace dobrovolníka — Synthesis</title>
<style>body{font-family:system-ui,sans-serif;margin:0;padding:20px;max-width:560px;margin-inline:auto;line-height:1.5;color:#101828;background:#f5f6f8}.brand{display:flex;gap:12px;align-items:center;margin-bottom:18px}.logo{width:44px;height:44px;border-radius:12px;background:#047857;color:#fff;display:grid;place-items:center;font-size:21px;font-weight:800}nav a{margin-right:16px;color:#065f46;font-weight:600}label{display:block;font-weight:600;margin:14px 0 4px}input[type=text],input[type=email]{width:100%;box-sizing:border-box;padding:12px;font-size:16px;border:1px solid #888;border-radius:10px}button{margin-top:18px;padding:14px 20px;font-size:16px;border:0;border-radius:12px;background:#14532d;color:#fff;width:100%}.muted{color:#555}</style>
</head><body>
<div class="brand"><div class="logo" aria-hidden="true">S</div><div><b>Synthesis Control</b><div class="muted">Registrace dobrovolníka</div></div></div><nav><a href="/">Úvod</a><a href="/admin">Přihlášení</a></nav><h1>Registrace dobrovolníka</h1>
<p>Vyplňte skutečné jméno a e-mail. Registrace čeká na schválení správcem; po schválení dostanete dobrovolnickou licenci a přístup podle role. Jméno je neveřejné, vidí ho jen správce.</p>
<form id="f">
<label for="personName">Skutečné jméno a příjmení</label>
<input id="personName" type="text" autocomplete="name" maxlength="80" required>
<label for="email">E-mail</label>
<input id="email" type="email" autocomplete="email" maxlength="254" required>
<label><input id="consent" type="checkbox" required> Souhlasím se zpracováním jména a e-mailu pro dobrovolnickou spolupráci v Synthesis.</label>
<button type="submit">Odeslat registraci</button>
<p id="msg" role="status"></p>
</form>
<script>
document.getElementById("f").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var msg = document.getElementById("msg");
  fetch("/v1/volunteers/register", { method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      personName: document.getElementById("personName").value.trim(),
      email: document.getElementById("email").value.trim(),
      consent: document.getElementById("consent").checked }) })
  .then(function (r) { return r.json().then(function (d) {
    msg.textContent = d.ok
      ? "Registrace přijata. Čeká na schválení správcem."
      : (d.message || "Registraci se nepodařilo odeslat.");
  }); })
  .catch(function () { msg.textContent = "Registraci se nepodařilo odeslat."; });
});
</script></body></html>`;
