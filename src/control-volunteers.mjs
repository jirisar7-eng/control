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
  const cols = db.prepare(
    "PRAGMA table_info(control_volunteers)").all()
    .map((c) => c.name);
  if (!cols.includes("rbac_role")) {
    db.exec("ALTER TABLE control_volunteers " +
      "ADD COLUMN rbac_role TEXT");
  }
  if (!cols.includes("questionnaire_json")) {
    db.exec("ALTER TABLE control_volunteers " +
      "ADD COLUMN questionnaire_json TEXT");
  }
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
    questionnaire: parseQuestionnaire(row.questionnaire_json),
    rbacRole: row.rbac_role ?? null,
    suggestedRbac: questionnaireRbac(
      parseQuestionnaire(row.questionnaire_json)),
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
  return { personName: person.personName, email, kind,
    questionnaire: validateQuestionnaire(body.questionnaire) };
}


// ---- Detailní dotazník dobrovolníka (Jiří 31. 12. 2026):
// společná část napříč Synthesis + tematické otázky podle
// projektu, který si vybere. Jen allowlist hodnoty a délky.
export const VOLUNTEER_PROJECTS = [
  { id: "tata", label: "Táta má právo",
    interests: ["moderace komunity", "psaní a úpravy obsahu",
      "podpora rodičů v chatu", "testování portálu",
      "rešerše ověřených zdrojů"],
    question: "Máte zkušenost s rodinnými spory, sociální " +
      "prací nebo podporou rodičů? (Neposkytujeme právní " +
      "poradenství, jen informace.)" },
  { id: "sam", label: "Bezpečně se Samem",
    interests: ["testování s dětmi s dospělým",
      "kontrola scénářů a textů", "náměty situací",
      "překlady CZ/SK"],
    question: "Máte zkušenost s dětmi, pedagogikou nebo " +
      "bezpečností? Jak staré děti můžete testovat?" },
  { id: "matematika", label: "Matematika se Samem",
    interests: ["tvorba úloh", "kontrola správnosti",
      "testování na zařízení", "didaktika 1.–5. třídy"],
    question: "Které ročníky a témata matematiky ovládáte?" },
  { id: "minihry", label: "Samovy minihry",
    interests: ["testování her", "náměty her",
      "kontrola obtížnosti", "grafika a zvuk"],
    question: "Jaké hry pro děti znáte a co byste vylepšili?" },
  { id: "cteni", label: "Čtení se Samem",
    interests: ["texty a příběhy", "kontrola čitelnosti",
      "namluvení", "testování"],
    question: "Píšete nebo upravujete texty pro děti?" },
  { id: "kalendar", label: "Rodinný kalendář",
    interests: ["testování", "náměty funkcí",
      "podpora uživatelů"],
    question: "Jak plánujete rodinný čas a co vám v " +
      "kalendářích chybí?" },
  { id: "piktos", label: "Piktos (komunikace obrázky)",
    interests: ["testování AAC", "slovní zásoba",
      "zkušenost s autismem", "grafika piktogramů"],
    question: "Máte zkušenost s alternativní komunikací " +
      "nebo autismem?" },
  { id: "prvni-pomoc", label: "První pomoc",
    interests: ["kontrola postupů", "testování",
      "školení a osvěta"],
    question: "Máte zdravotnické vzdělání nebo kurz první " +
      "pomoci?" },
  { id: "chat", label: "SYNTHESIS | Chat a komunita",
    interests: ["moderace", "vítání nováčků",
      "hlídání pravidel", "pořádání akcí"],
    question: "Moderovali jste někdy komunitu nebo skupinu?" },
  { id: "cms", label: "SYNTHESIS | CMS",
    interests: ["testování administrace", "návody a dokumentace",
      "šablony a vzhled", "podpora uživatelů"],
    question: "S jakými CMS jste pracovali?" },
  { id: "technika", label: "Technika a vývoj (Control)",
    interests: ["vývoj webu", "mobilní aplikace", "QA a testy",
      "bezpečnost", "servery a nasazování"],
    question: "Jaké technologie ovládáte a co jste postavili?" },
  { id: "obsah", label: "Obsah a sociální sítě",
    interests: ["psaní příspěvků", "grafika", "video",
      "fotografie", "správa skupin"],
    question: "Ukažte příklad své práce (odkaz nebo popis)." },
  { id: "obecne", label: "Kde bude potřeba",
    interests: ["administrativa", "překlady", "testování čehokoli",
      "šíření povědomí"],
    question: "V čem jste nejlepší a kde pomůžete nejvíc?" },
];
export const VOLUNTEER_SKILLS = ["psaní textů", "korektury",
  "grafika", "video", "programování", "testování", "moderace",
  "podpora uživatelů", "překlady SK", "překlady EN",
  "pedagogika", "sociální práce", "zdravotnictví", "právo",
  "marketing a sítě", "administrativa", "fotografie",
  "namluvení hlasu"];
export const VOLUNTEER_DAYS = ["po", "út", "st", "čt", "pá",
  "so", "ne"];
export const VOLUNTEER_TIMES = ["ráno", "dopoledne",
  "odpoledne", "večer", "v noci", "kdykoli"];

function cleanList(value, allowed, max = 20) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value.slice(0, 60)) {
    if (typeof item === "string" && allowed.includes(item) &&
        !out.includes(item)) out.push(item);
    if (out.length >= max) break;
  }
  return out;
}
function cleanText(value, max = 1000) {
  return typeof value === "string"
    ? value.trim().slice(0, max) : "";
}

export function validateQuestionnaire(body) {
  const q = body && typeof body === "object" &&
    !Array.isArray(body) ? body : {};
  const projectIds = VOLUNTEER_PROJECTS.map((x) => x.id);
  const projects = cleanList(q.projects, projectIds, 13);
  const thematic = {};
  if (q.thematic && typeof q.thematic === "object") {
    for (const proj of VOLUNTEER_PROJECTS) {
      if (!projects.includes(proj.id)) continue;
      const t = q.thematic[proj.id];
      if (!t || typeof t !== "object") continue;
      thematic[proj.id] = {
        interests: cleanList(t.interests, proj.interests, 10),
        answer: cleanText(t.answer, 1500),
      };
    }
  }
  const hours = Number(q.hoursPerWeek);
  return {
    projects,
    interests: cleanText(q.interests, 1000),
    skills: cleanList(q.skills, VOLUNTEER_SKILLS, 18),
    skillsOther: cleanText(q.skillsOther, 500),
    experience: cleanText(q.experience, 2000),
    hoursPerWeek: Number.isFinite(hours)
      ? Math.min(60, Math.max(0, Math.round(hours))) : null,
    days: cleanList(q.days, VOLUNTEER_DAYS, 7),
    times: cleanList(q.times, VOLUNTEER_TIMES, 6),
    availabilityNote: cleanText(q.availabilityNote, 500),
    startWhen: cleanText(q.startWhen, 200),
    duration: cleanText(q.duration, 200),
    device: cleanText(q.device, 200),
    languages: cleanText(q.languages, 200),
    place: cleanText(q.place, 200),
    phone: cleanText(q.phone, 40),
    contactPreference: cleanText(q.contactPreference, 100),
    motivation: cleanText(q.motivation, 2000),
    howHeard: cleanText(q.howHeard, 300),
    adult: q.adult === true,
    thematic,
  };
}

export function parseQuestionnaire(json) {
  if (!json) return null;
  try {
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch { return null; }
}

export function questionnaireSummary(q) {
  if (!q) return "";
  const label = (id) => (VOLUNTEER_PROJECTS
    .find((x) => x.id === id) || {}).label || id;
  const lines = [];
  if (q.projects?.length) lines.push("Projekty: " +
    q.projects.map(label).join(", "));
  if (q.interests) lines.push("O co má zájem: " + q.interests);
  if (q.skills?.length) lines.push("Dovednosti: " +
    q.skills.join(", ") +
    (q.skillsOther ? "; " + q.skillsOther : ""));
  if (q.experience) lines.push("Zkušenosti: " + q.experience);
  if (q.hoursPerWeek != null) lines.push("Čas: " +
    q.hoursPerWeek + " h týdně");
  if (q.days?.length || q.times?.length) lines.push(
    "Dostupnost: " + [...(q.days || []), ...(q.times || [])]
      .join(", ") + (q.availabilityNote
        ? " (" + q.availabilityNote + ")" : ""));
  if (q.startWhen) lines.push("Začátek: " + q.startWhen);
  if (q.duration) lines.push("Na jak dlouho: " + q.duration);
  if (q.device) lines.push("Zařízení: " + q.device);
  if (q.languages) lines.push("Jazyky: " + q.languages);
  if (q.place) lines.push("Místo: " + q.place);
  if (q.motivation) lines.push("Motivace: " + q.motivation);
  if (q.howHeard) lines.push("Odkud o nás ví: " + q.howHeard);
  for (const [id, t] of Object.entries(q.thematic || {})) {
    if (t.interests?.length) lines.push(label(id) +
      " – zájem: " + t.interests.join(", "));
    if (t.answer) lines.push(label(id) + " – " + t.answer);
  }
  return lines.join("\n");
}


// Základní práva podle dotazníku (Jiří 31. 12. 2026):
// mix projektů najednou, role dobrovolník čtení, při
// moderaci/podpoře dobrovolník podpora. Nikdy nad to.
export const QUESTIONNAIRE_PRODUCT_MAP = {
  tata: "tata-ma-pravo", sam: "bezpecne-se-samem",
  matematika: "matematika", minihry: "minihry",
  cteni: "cteni", kalendar: "kalendar", piktos: "piktos",
  "prvni-pomoc": "prvni-pomoc", chat: "chat",
  cms: "synthesis-cms", technika: "synthesis-control",
  obsah: "chat", obecne: null,
};
export function questionnaireRbac(q) {
  if (!q) return { role: "dobrovolnik-cteni", projectIds: [] };
  const projectIds = [];
  for (const id of q.projects || []) {
    const product = QUESTIONNAIRE_PRODUCT_MAP[id];
    if (product && !projectIds.includes(product)) {
      projectIds.push(product);
    }
  }
  const text = JSON.stringify(q).toLowerCase();
  const support = ["moderace", "podpora", "vítání",
    "hlídání pravidel"].some((w) => text.includes(w));
  return { role: support ? "dobrovolnik-podpora"
    : "dobrovolnik-cteni", projectIds };
}

export function newPersonLicenceId() {
  return `lic_osoba_${randomBytes(12).toString("base64url")}`;
}

export const VOLUNTEER_REGISTRATION_HTML = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Registrace dobrovolníka — Synthesis</title>
<style>body{font-family:system-ui,sans-serif;margin:0;padding:20px;max-width:640px;margin-inline:auto;line-height:1.5;color:#101828;background:#f5f6f8}.brand{display:flex;gap:12px;align-items:center;margin-bottom:18px}.logo{width:44px;height:44px;border-radius:12px;background:#047857;color:#fff;display:grid;place-items:center;font-size:21px;font-weight:800}nav a{margin-right:16px;color:#065f46;font-weight:600}label{display:block;font-weight:600;margin:14px 0 4px}label.check{font-weight:400;margin:6px 0}input[type=text],input[type=email],input[type=tel],input[type=number],textarea,select{width:100%;box-sizing:border-box;padding:12px;font-size:16px;border:1px solid #888;border-radius:10px;background:#fff}textarea{min-height:76px}fieldset{border:1px solid #cbd5e1;border-radius:14px;margin:18px 0;padding:14px;background:#fff}legend{font-weight:800;padding:0 6px}button{margin-top:18px;padding:14px 20px;font-size:16px;border:0;border-radius:12px;background:#14532d;color:#fff;width:100%}.muted{color:#555}.thematic{display:none}</style>
</head><body>
<div class="brand"><div class="logo" aria-hidden="true">S</div><div><b>Synthesis Control</b><div class="muted">Registrace dobrovolníka</div></div></div><nav><a href="/">Úvod</a><a href="/admin">Přihlášení</a></nav><h1>Registrace dobrovolníka</h1>
<p>Vyplňte jméno, e-mail a dotazník. Podle projektů, které vyberete, se ukážou tematické otázky. Registrace čeká na schválení správcem; odpovědi se uloží k vašemu profilu osoby v Synthesis a vidí je jen správce.</p>
<form id="f">
<fieldset><legend>O vás</legend>
<label for="personName">Skutečné jméno a příjmení</label>
<input id="personName" type="text" autocomplete="name" maxlength="80" required>
<label for="email">E-mail</label>
<input id="email" type="email" autocomplete="email" maxlength="254" required>
<label for="phone">Telefon (nepovinný)</label>
<input id="phone" type="tel" autocomplete="tel" maxlength="40">
<label class="check"><input id="adult" type="checkbox"> Je mi 18 a více let</label>
<label for="place">Kde působíte (město / jen online)</label>
<input id="place" type="text" maxlength="200" placeholder="např. Pardubice, nebo jen online">
<label for="languages">Jazyky</label>
<input id="languages" type="text" maxlength="200" placeholder="čeština, slovenština, angličtina…">
<label for="device">Na čem budete pracovat</label>
<input id="device" type="text" maxlength="200" placeholder="mobil, tablet, počítač…">
</fieldset>
<fieldset><legend>Projekty, které vás zajímají</legend>
<div id="projects"></div>
<div id="thematic"></div>
</fieldset>
<fieldset><legend>Zájem, dovednosti a zkušenosti</legend>
<label for="interests">O co máte zájem obecně?</label>
<textarea id="interests" maxlength="1000"></textarea>
<p><b>Dovednosti</b></p><div id="skills"></div>
<label for="skillsOther">Další dovednosti</label>
<input id="skillsOther" type="text" maxlength="500">
<label for="experience">Zkušenosti (práce, dobrovolnictví, projekty)</label>
<textarea id="experience" maxlength="2000"></textarea>
<label for="motivation">Proč chcete pomáhat v Synthesis?</label>
<textarea id="motivation" maxlength="2000"></textarea>
<label for="howHeard">Odkud o nás víte?</label>
<input id="howHeard" type="text" maxlength="300">
</fieldset>
<fieldset><legend>Čas a dostupnost</legend>
<label for="hoursPerWeek">Kolik hodin týdně můžete dát?</label>
<input id="hoursPerWeek" type="number" min="0" max="60" step="1">
<p><b>Které dny</b></p><div id="days"></div>
<p><b>Která část dne</b></p><div id="times"></div>
<label for="availabilityNote">Poznámka k dostupnosti</label>
<input id="availabilityNote" type="text" maxlength="500" placeholder="např. sudé týdny, jen víkendy…">
<label for="startWhen">Kdy můžete začít?</label>
<input id="startWhen" type="text" maxlength="200" placeholder="hned, od příštího měsíce…">
<label for="duration">Na jak dlouho?</label>
<input id="duration" type="text" maxlength="200" placeholder="dlouhodobě, jednorázově, pár měsíců…">
<label for="contactPreference">Jak vás máme kontaktovat?</label>
<select id="contactPreference"><option value="">vyberte</option><option>e-mail</option><option>telefon</option><option>chat Synthesis</option></select>
</fieldset>
<label class="check"><input id="consent" type="checkbox" required> Souhlasím se zpracováním jména, e-mailu a odpovědí z dotazníku pro dobrovolnickou spolupráci v Synthesis.</label>
<button type="submit">Odeslat registraci</button>
<p id="msg" role="status"></p>
</form>
<script>
var PROJECTS = __PROJECTS_JSON__;
var SKILLS = __SKILLS_JSON__;
var DAYS = __DAYS_JSON__;
var TIMES = __TIMES_JSON__;
function checks(boxId, items, name) {
  var box = document.getElementById(boxId);
  items.forEach(function (item) {
    var id = typeof item === "string" ? item : item.id;
    var label = typeof item === "string" ? item : item.label;
    var l = document.createElement("label"); l.className = "check";
    var c = document.createElement("input");
    c.type = "checkbox"; c.name = name; c.value = id;
    l.appendChild(c); l.appendChild(document.createTextNode(" " + label));
    box.appendChild(l);
  });
}
checks("projects", PROJECTS, "projects");
checks("skills", SKILLS, "skills");
checks("days", DAYS, "days");
checks("times", TIMES, "times");
var thematicBox = document.getElementById("thematic");
PROJECTS.forEach(function (proj) {
  var fs = document.createElement("fieldset");
  fs.className = "thematic"; fs.id = "thematic-" + proj.id;
  var lg = document.createElement("legend");
  lg.textContent = proj.label; fs.appendChild(lg);
  var p = document.createElement("p");
  p.textContent = "Co byste v projektu dělali?"; fs.appendChild(p);
  proj.interests.forEach(function (interest) {
    var l = document.createElement("label"); l.className = "check";
    var c = document.createElement("input");
    c.type = "checkbox"; c.name = "interest-" + proj.id;
    c.value = interest;
    l.appendChild(c);
    l.appendChild(document.createTextNode(" " + interest));
    fs.appendChild(l);
  });
  var lab = document.createElement("label");
  lab.textContent = proj.question; fs.appendChild(lab);
  var ta = document.createElement("textarea");
  ta.id = "answer-" + proj.id; ta.maxLength = 1500;
  fs.appendChild(ta);
  thematicBox.appendChild(fs);
});
function refreshThematic() {
  PROJECTS.forEach(function (proj) {
    var chosen = document.querySelector(
      'input[name="projects"][value="' + proj.id + '"]').checked;
    document.getElementById("thematic-" + proj.id).style.display =
      chosen ? "block" : "none";
  });
}
document.getElementById("projects").addEventListener("change", refreshThematic);
function vals(name) {
  return Array.prototype.map.call(
    document.querySelectorAll('input[name="' + name + '"]:checked'),
    function (c) { return c.value; });
}
function val(id) { return document.getElementById(id).value.trim(); }
document.getElementById("f").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var msg = document.getElementById("msg");
  var projects = vals("projects");
  var thematic = {};
  projects.forEach(function (id) {
    thematic[id] = { interests: vals("interest-" + id),
      answer: val("answer-" + id) };
  });
  fetch("/v1/volunteers/register", { method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      personName: val("personName"), email: val("email"),
      consent: document.getElementById("consent").checked,
      questionnaire: {
        projects: projects, thematic: thematic,
        interests: val("interests"), skills: vals("skills"),
        skillsOther: val("skillsOther"),
        experience: val("experience"),
        motivation: val("motivation"), howHeard: val("howHeard"),
        hoursPerWeek: val("hoursPerWeek") === "" ? null
          : Number(val("hoursPerWeek")),
        days: vals("days"), times: vals("times"),
        availabilityNote: val("availabilityNote"),
        startWhen: val("startWhen"), duration: val("duration"),
        device: val("device"), languages: val("languages"),
        place: val("place"), phone: val("phone"),
        contactPreference: val("contactPreference"),
        adult: document.getElementById("adult").checked } }) })
  .then(function (r) { return r.json().then(function (d) {
    msg.textContent = d.ok
      ? "Registrace přijata. Čeká na schválení správcem."
      : (d.message || "Registraci se nepodařilo odeslat.");
  }); })
  .catch(function () { msg.textContent = "Registraci se nepodařilo odeslat."; });
});
</script><p style="text-align:center;opacity:.45;font-size:12px;margin:26px 0 0">control/registrace-dobrovolnika</p></body></html>`
  .replace("__PROJECTS_JSON__", JSON.stringify(VOLUNTEER_PROJECTS))
  .replace("__SKILLS_JSON__", JSON.stringify(VOLUNTEER_SKILLS))
  .replace("__DAYS_JSON__", JSON.stringify(VOLUNTEER_DAYS))
  .replace("__TIMES_JSON__", JSON.stringify(VOLUNTEER_TIMES));
