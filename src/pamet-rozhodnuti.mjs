// Sdílená paměť projektů (1.21.1, Jiří 25. 12. 2026
// 23:09): vlastní alternativa paměti ostatních projektů
// bez Lovable. Registr rozhodnutí v Motoru Synthesis
// (tabulka decision_memory) se zrcadlí do Wiki článku
// registr-rozhodnuti. Každé rozhodnutí nese projekt,
// rozsah platnosti, kdo smí číst a zapisovat, platnost,
// zdroj a důkaz. Rozhodnutí se použije v dalším projektu
// jen v povoleném rozsahu, soukromé se nesdílí a při
// rozporu vyhrává novější rozhodnutí Jiřího a Sofie
// (Jiří před Sofií, Sofie před ostatními; uvnitř stejné
// autority novější). Nic se nemaže: nahrazené a zrušené
// zůstává v registru s odkazem na nástupce. Tajemství
// do registru ani Wiki nikdy.
import { randomUUID } from "node:crypto";
import { wikiImport, wikiSecretFound, wikiSlug }
  from "./wiki.mjs";

export const DECISION_WIKI_SLUG = "registr-rozhodnuti";
export const DECISION_SCOPES = ["projekt", "synthesis",
  "vybrane-projekty"];
export const DECISION_VISIBILITY = ["tym", "vybrani",
  "soukrome"];
export const DECISION_STATUSES = ["platne", "nahrazene",
  "zrusene"];

const now = () => new Date().toISOString();
export const normDecision = (s) => String(s ?? "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().trim();

export function ensureDecisionTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS decision_memory (
      id TEXT PRIMARY KEY,
      topic_key TEXT NOT NULL,
      title TEXT NOT NULL,
      decision TEXT NOT NULL,
      rationale TEXT NOT NULL DEFAULT '',
      project_id TEXT,
      scope TEXT NOT NULL DEFAULT 'projekt',
      scope_projects_json TEXT NOT NULL DEFAULT '[]',
      visibility TEXT NOT NULL DEFAULT 'tym',
      readers_json TEXT NOT NULL DEFAULT '[]',
      writers_json TEXT NOT NULL DEFAULT '[]',
      valid_from TEXT,
      valid_until TEXT,
      status TEXT NOT NULL DEFAULT 'platne',
      source_type TEXT NOT NULL DEFAULT '',
      source_ref TEXT NOT NULL DEFAULT '',
      evidence TEXT NOT NULL DEFAULT '',
      decided_by TEXT NOT NULL,
      decided_by_name TEXT NOT NULL DEFAULT '',
      authority_rank INTEGER NOT NULL DEFAULT 50,
      decided_at TEXT NOT NULL,
      supersedes_id TEXT,
      superseded_by_id TEXT,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1);
    CREATE INDEX IF NOT EXISTS decision_memory_topic
      ON decision_memory(topic_key, status);
    CREATE INDEX IF NOT EXISTS decision_memory_project
      ON decision_memory(project_id, status);
  `);
}

// Autorita rozhodujícího: Jiří > Sofie > ostatní tým.
// Novější rozhodnutí stejné autority vyhrává; novější
// rozhodnutí nižší autority starší Jiřího/Sofiino
// rozhodnutí nepřepíše, jen se označí jako rozpor.
export function authorityRank(decidedBy) {
  const who = normDecision(decidedBy);
  if (who === "jiri" || who === "majitel") return 100;
  if (who === "sofie" || who === "hlavni-ai") return 90;
  return 50;
}

const listOf = (v) => {
  const arr = Array.isArray(v) ? v
    : typeof v === "string" && v.trim()
      ? v.split(",").map((x) => x.trim()) : [];
  return [...new Set(arr.map((x) =>
    normDecision(x)).filter(Boolean))].slice(0, 100);
};
const parseList = (json) => {
  try {
    const v = JSON.parse(json || "[]");
    return Array.isArray(v) ? v : [];
  } catch { return []; }
};
const text = (v, max) =>
  String(v ?? "").trim().slice(0, max);
const dateOrNull = (v) => {
  if (v == null || v === "") return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined
    : d.toISOString();
};

export function validateDecisionInput(input, actor) {
  if (!input || typeof input !== "object" ||
      Array.isArray(input)) return { error: "invalid_body" };
  const title = text(input.title, 300);
  const decision = text(input.decision ?? input.body, 20000);
  if (!title || !decision) {
    return { error: "decision_title_and_text_required" };
  }
  const topicKey = normDecision(input.topic ??
    input.topicKey ?? title).replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "").slice(0, 160);
  if (!topicKey) return { error: "decision_topic_required" };
  const scope = DECISION_SCOPES.includes(input.scope)
    ? input.scope : "projekt";
  const projectId = text(input.projectId ??
    input.project, 80).toUpperCase() || null;
  const scopeProjects = listOf(input.scopeProjects ??
    input.projects).map((x) => x.toUpperCase());
  if (scope === "projekt" && !projectId) {
    return { error: "decision_project_required" };
  }
  if (scope === "vybrane-projekty" &&
      !scopeProjects.length) {
    return { error: "decision_scope_projects_required" };
  }
  const visibility = DECISION_VISIBILITY
    .includes(input.visibility) ? input.visibility : "tym";
  const readers = listOf(input.readers);
  const writers = listOf(input.writers);
  if (visibility === "vybrani" && !readers.length) {
    return { error: "decision_readers_required" };
  }
  const validFrom = dateOrNull(input.validFrom);
  const validUntil = dateOrNull(input.validUntil);
  const decidedAt = dateOrNull(input.decidedAt) ?? now();
  if (validFrom === undefined || validUntil === undefined ||
      decidedAt === undefined) {
    return { error: "decision_invalid_date" };
  }
  if (validFrom && validUntil && validUntil <= validFrom) {
    return { error: "decision_validity_order" };
  }
  const sourceType = text(input.sourceType ?? input.source,
    80);
  const sourceRef = text(input.sourceRef, 500);
  const evidence = text(input.evidence, 2000);
  if (!sourceType || !evidence) {
    return { error: "decision_source_and_evidence_required" };
  }
  // Kdo rozhodl: Jiřího rozhodnutí smí zapsat jen Jiří,
  // Sofiino jen Sofie (nebo Jiří). Ostatní zapisují
  // vlastní rozhodnutí pod svým jménem.
  let decidedBy = normDecision(input.decidedBy) ||
    actor.id;
  if (decidedBy === "jiri" && !actor.isJiri) {
    return { error: "decision_jiri_only" };
  }
  if (decidedBy === "sofie" && !actor.isSofie &&
      !actor.isJiri) {
    return { error: "decision_sofie_only" };
  }
  if (!actor.isJiri && !actor.isSofie &&
      decidedBy !== actor.id) {
    decidedBy = actor.id;
  }
  const joined = [title, decision, input.rationale,
    sourceRef, evidence].join("\n");
  if (wikiSecretFound(joined)) {
    return { error: "secret_rejected" };
  }
  return { value: {
    topicKey, title, decision,
    rationale: text(input.rationale, 5000),
    projectId: scope === "synthesis" ? null : projectId,
    scope, scopeProjects, visibility, readers, writers,
    validFrom, validUntil, sourceType, sourceRef,
    evidence, decidedBy,
    decidedByName: text(input.decidedByName, 80) ||
      (decidedBy === "jiri" ? "Jiří"
        : decidedBy === "sofie" ? "Sofie" : actor.name),
    authorityRank: authorityRank(decidedBy), decidedAt,
    supersedesId: text(input.supersedesId, 120) || null,
  } };
}

export function decisionView(row, extra = {}) {
  return {
    id: row.id, topic: row.topic_key, title: row.title,
    decision: row.decision, rationale: row.rationale,
    projectId: row.project_id, scope: row.scope,
    scopeProjects: parseList(row.scope_projects_json),
    visibility: row.visibility,
    readers: parseList(row.readers_json),
    writers: parseList(row.writers_json),
    validFrom: row.valid_from, validUntil: row.valid_until,
    status: row.status, sourceType: row.source_type,
    sourceRef: row.source_ref, evidence: row.evidence,
    decidedBy: row.decided_by,
    decidedByName: row.decided_by_name,
    authorityRank: Number(row.authority_rank),
    decidedAt: row.decided_at,
    supersedesId: row.supersedes_id,
    supersededById: row.superseded_by_id,
    createdBy: row.created_by, createdAt: row.created_at,
    updatedAt: row.updated_at, version: Number(row.version),
    wikiSlug: DECISION_WIKI_SLUG,
    ...extra,
  };
}

const actorKeys = (actor) => new Set([
  actor.id, `osoba:${actor.id}`,
  actor.role ? `role:${normDecision(actor.role)}` : "",
  ...(actor.projects ?? []).map((p) =>
    `projekt:${normDecision(p)}`),
].filter(Boolean));

export function canReadDecision(row, actor) {
  if (actor.isJiri || actor.isSofie) return true;
  if (row.created_by === actor.id ||
      row.decided_by === actor.id) return true;
  if (row.visibility === "soukrome") return false;
  if (row.visibility === "tym") return true;
  const keys = actorKeys(actor);
  return parseList(row.readers_json)
    .some((r) => keys.has(r) || r === "tym");
}

export function canWriteDecision(row, actor) {
  if (actor.isJiri || actor.isSofie) return true;
  if (row.created_by === actor.id) return true;
  const keys = actorKeys(actor);
  return parseList(row.writers_json)
    .some((w) => keys.has(w));
}

export function appliesToProject(row, projectId) {
  if (!projectId) return true;
  const wanted = String(projectId).toUpperCase();
  if (row.scope === "synthesis") return true;
  if (row.project_id === wanted) return true;
  return parseList(row.scope_projects_json)
    .includes(wanted);
}

const overlaps = (a, b) =>
  a.scope === "synthesis" || b.scope === "synthesis" ||
  (a.project_id && a.project_id === b.project_id) ||
  parseList(a.scope_projects_json).some((p) =>
    p === b.project_id ||
    parseList(b.scope_projects_json).includes(p)) ||
  parseList(b.scope_projects_json)
    .includes(a.project_id);

const isCurrent = (row, at = new Date()) =>
  row.status === "platne" &&
  (!row.valid_from || Date.parse(row.valid_from) <= at) &&
  (!row.valid_until || Date.parse(row.valid_until) > at);

// Účinné rozhodnutí pro téma a projekt: nejvyšší
// autorita, při shodě nejnovější. Ostatní platná
// rozhodnutí téhož tématu jsou rozpor, ne účinná.
export function effectiveDecision(rows, { projectId = "",
  topic = "", at = new Date() } = {}) {
  const candidates = rows.filter((r) =>
    isCurrent(r, at) &&
    (!topic || r.topic_key === normDecision(topic)
      .replace(/[^a-z0-9]+/g, "-")) &&
    appliesToProject(r, projectId));
  candidates.sort((a, b) =>
    Number(b.authority_rank) - Number(a.authority_rank) ||
    String(b.decided_at).localeCompare(a.decided_at) ||
    String(b.created_at).localeCompare(a.created_at));
  return { effective: candidates[0] ?? null,
    conflicts: candidates.slice(1) };
}

export function listDecisions(db, actor, { projectId = "",
  topic = "", query = "", status = "",
  effectiveOnly = false } = {}) {
  ensureDecisionTables(db);
  const rows = db.prepare(
    `SELECT * FROM decision_memory
     ORDER BY decided_at DESC, created_at DESC`).all()
    .filter((r) => canReadDecision(r, actor));
  const q = normDecision(query);
  const filtered = rows.filter((r) =>
    (!status || r.status === status) &&
    (!topic || r.topic_key === normDecision(topic)
      .replace(/[^a-z0-9]+/g, "-")) &&
    appliesToProject(r, projectId) &&
    (!q || normDecision(
      `${r.title} ${r.decision} ${r.topic_key}`)
      .includes(q)));
  // Účinnost se počítá po tématech nad čitelnými řádky.
  const byTopic = new Map();
  for (const r of rows) {
    if (!byTopic.has(r.topic_key)) byTopic.set(r.topic_key, []);
    byTopic.get(r.topic_key).push(r);
  }
  const effectiveIds = new Set();
  const conflictWith = new Map();
  for (const group of byTopic.values()) {
    const { effective, conflicts } =
      effectiveDecision(group, { projectId });
    if (effective) effectiveIds.add(effective.id);
    for (const c of conflicts) {
      conflictWith.set(c.id, effective?.id ?? null);
    }
  }
  let views = filtered.map((r) => decisionView(r, {
    effective: effectiveIds.has(r.id),
    current: isCurrent(r),
    conflictsWith: conflictWith.get(r.id) ?? null,
  }));
  if (effectiveOnly) views = views.filter((v) => v.effective);
  return views;
}

export function getDecision(db, actor, id) {
  ensureDecisionTables(db);
  const row = db.prepare(
    "SELECT * FROM decision_memory WHERE id = ?").get(id);
  if (!row || !canReadDecision(row, actor)) return null;
  return row;
}

// Zrcadlo do Wiki: jeden článek registr-rozhodnuti jen
// s týmovými rozhodnutími. Soukromá a vybraná se do Wiki
// nikdy nepíšou (Wiki čte celý tým i pozvané AI).
export function syncDecisionWiki(db, actorName = "sofie") {
  ensureDecisionTables(db);
  const rows = db.prepare(
    `SELECT * FROM decision_memory
     WHERE visibility = 'tym'
     ORDER BY topic_key, decided_at DESC`).all();
  const lines = [
    "# Registr rozhodnutí — sdílená paměť projektů",
    "",
    "Zdroj pravdy je registr rozhodnutí v Controlu " +
      "(Motor Synthesis); tento článek je jeho zrcadlo " +
      "pro Wiki. Rozhodnutí se v dalším projektu použije " +
      "jen v uvedeném rozsahu. Při rozporu vyhrává " +
      "novější rozhodnutí Jiřího a Sofie. Soukromá a " +
      "vybraná rozhodnutí tu nejsou.",
    "",
  ];
  if (!rows.length) lines.push("Zatím žádná rozhodnutí.", "");
  for (const r of rows) {
    const v = decisionView(r);
    lines.push(
      `## ${v.title}`,
      "",
      `- ID: ${v.id}; téma: ${v.topic}; stav: ${v.status}`,
      `- Projekt: ${v.projectId ?? "—"}; rozsah: ${v.scope}` +
        (v.scopeProjects.length
          ? ` (${v.scopeProjects.join(", ")})` : ""),
      `- Rozhodl: ${v.decidedByName} (${v.decidedAt})`,
      `- Platnost: ${v.validFrom ?? "od rozhodnutí"} – ` +
        `${v.validUntil ?? "bez konce"}`,
      `- Čtenáři: ${v.readers.join(", ") || "tým"}; ` +
        `zapisovatelé: ${v.writers.join(", ") || "autor, Sofie, Jiří"}`,
      `- Zdroj: ${v.sourceType}` +
        (v.sourceRef ? ` — ${v.sourceRef}` : ""),
      `- Důkaz: ${v.evidence}`,
      ...(v.supersedesId
        ? [`- Nahrazuje: ${v.supersedesId}`] : []),
      ...(v.supersededById
        ? [`- Nahrazeno: ${v.supersededById}`] : []),
      "",
      v.decision,
      ...(v.rationale ? ["", `Odůvodnění: ${v.rationale}`] : []),
      "",
    );
  }
  const result = wikiImport(db, [{
    slug: DECISION_WIKI_SLUG,
    title: "Registr rozhodnutí — sdílená paměť projektů",
    body: lines.join("\n"),
    project: "Synthesis Control",
    category: "PRAVIDLA A AGENTI",
    tags: ["rozhodnuti", "sdilena-pamet", "motor"],
    source: "registr-rozhodnuti",
    sourceRef: "decision_memory",
    note: "zrcadlo registru rozhodnutí 1.21.1",
  }], actorName, { unlimited: true });
  return result;
}

export function createDecision(db, input, actor) {
  ensureDecisionTables(db);
  const checked = validateDecisionInput(input, actor);
  if (checked.error) return checked;
  const v = checked.value;
  const id = `roz-${wikiSlug(v.topicKey) ?? "rozhodnuti"}-` +
    randomUUID().slice(0, 8);
  const ts = now();
  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO decision_memory
       (id, topic_key, title, decision, rationale,
        project_id, scope, scope_projects_json, visibility,
        readers_json, writers_json, valid_from, valid_until,
        status, source_type, source_ref, evidence,
        decided_by, decided_by_name, authority_rank,
        decided_at, supersedes_id, superseded_by_id,
        created_by, created_at, updated_at, version)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'platne',?,?,?,?,?,?,
               ?,?,NULL,?,?,?,1)`)
      .run(id, v.topicKey, v.title, v.decision, v.rationale,
        v.projectId, v.scope, JSON.stringify(v.scopeProjects),
        v.visibility, JSON.stringify(v.readers),
        JSON.stringify(v.writers), v.validFrom, v.validUntil,
        v.sourceType, v.sourceRef, v.evidence, v.decidedBy,
        v.decidedByName, v.authorityRank, v.decidedAt,
        v.supersedesId, actor.id, ts, ts);
    const row = db.prepare(
      "SELECT * FROM decision_memory WHERE id = ?").get(id);
    // Rozpor: starší překrývající se rozhodnutí téhož
    // tématu se nahradí jen tehdy, když nové má stejnou
    // nebo vyšší autoritu a není starší. Jinak zůstává
    // účinné starší a nové je evidovaný rozpor.
    const others = db.prepare(
      `SELECT * FROM decision_memory
       WHERE topic_key = ? AND id != ? AND status = 'platne'`)
      .all(v.topicKey, id)
      .filter((o) => overlaps(row, o) &&
        o.visibility === row.visibility);
    const superseded = [];
    for (const o of others) {
      const wins = v.authorityRank > Number(o.authority_rank) ||
        (v.authorityRank === Number(o.authority_rank) &&
         v.decidedAt >= o.decided_at);
      if (wins && isCurrent(row)) {
        db.prepare(
          `UPDATE decision_memory SET status = 'nahrazene',
           superseded_by_id = ?, updated_at = ?
           WHERE id = ?`).run(id, ts, o.id);
        superseded.push(o.id);
      }
    }
    if (v.supersedesId && !superseded.includes(v.supersedesId)) {
      const target = db.prepare(
        "SELECT * FROM decision_memory WHERE id = ?")
        .get(v.supersedesId);
      if (target && canWriteDecision(target, actor)) {
        db.prepare(
          `UPDATE decision_memory SET status = 'nahrazene',
           superseded_by_id = ?, updated_at = ?
           WHERE id = ?`).run(id, ts, target.id);
        superseded.push(target.id);
      }
    }
    db.exec("COMMIT");
    const fresh = db.prepare(
      "SELECT * FROM decision_memory WHERE id = ?").get(id);
    const wiki = syncDecisionWiki(db, actor.id);
    const { effective, conflicts } = effectiveDecision(
      db.prepare(
        `SELECT * FROM decision_memory
         WHERE topic_key = ?`).all(v.topicKey)
        .filter((r) => canReadDecision(r, actor)),
      { projectId: v.projectId ?? "" });
    return { decision: decisionView(fresh, {
      effective: effective?.id === id,
      conflictsWith: effective && effective.id !== id
        ? effective.id : null,
    }), superseded, conflicts: conflicts.map((c) => c.id),
      wiki };
  } catch (e) {
    try { db.exec("ROLLBACK"); } catch {}
    throw e;
  }
}

export function updateDecision(db, id, input, actor) {
  const row = getDecision(db, actor, id);
  if (!row) return { error: "not_found" };
  if (!canWriteDecision(row, actor)) {
    return { error: "decision_write_forbidden" };
  }
  const merged = {
    title: input.title ?? row.title,
    decision: input.decision ?? input.body ?? row.decision,
    rationale: input.rationale ?? row.rationale,
    topic: input.topic ?? row.topic_key,
    projectId: input.projectId ?? input.project ??
      row.project_id,
    scope: input.scope ?? row.scope,
    scopeProjects: input.scopeProjects ??
      parseList(row.scope_projects_json),
    visibility: input.visibility ?? row.visibility,
    readers: input.readers ?? parseList(row.readers_json),
    writers: input.writers ?? parseList(row.writers_json),
    validFrom: input.validFrom ?? row.valid_from,
    validUntil: input.validUntil ?? row.valid_until,
    sourceType: input.sourceType ?? input.source ??
      row.source_type,
    sourceRef: input.sourceRef ?? row.source_ref,
    evidence: input.evidence ?? row.evidence,
    decidedBy: row.decided_by,
    decidedByName: row.decided_by_name,
    decidedAt: row.decided_at,
    supersedesId: row.supersedes_id,
  };
  const checked = validateDecisionInput(merged,
    { ...actor, isJiri: true, isSofie: true });
  if (checked.error) return checked;
  const v = checked.value;
  const ts = now();
  db.prepare(
    `UPDATE decision_memory SET topic_key = ?, title = ?,
     decision = ?, rationale = ?, project_id = ?,
     scope = ?, scope_projects_json = ?, visibility = ?,
     readers_json = ?, writers_json = ?, valid_from = ?,
     valid_until = ?, source_type = ?, source_ref = ?,
     evidence = ?, updated_at = ?, version = version + 1
     WHERE id = ?`)
    .run(v.topicKey, v.title, v.decision, v.rationale,
      v.projectId, v.scope, JSON.stringify(v.scopeProjects),
      v.visibility, JSON.stringify(v.readers),
      JSON.stringify(v.writers), v.validFrom, v.validUntil,
      v.sourceType, v.sourceRef, v.evidence, ts, id);
  const fresh = db.prepare(
    "SELECT * FROM decision_memory WHERE id = ?").get(id);
  const wiki = syncDecisionWiki(db, actor.id);
  return { decision: decisionView(fresh), wiki };
}

export function revokeDecision(db, id, actor) {
  const row = getDecision(db, actor, id);
  if (!row) return { error: "not_found" };
  if (!canWriteDecision(row, actor)) {
    return { error: "decision_write_forbidden" };
  }
  db.prepare(
    `UPDATE decision_memory SET status = 'zrusene',
     updated_at = ?, version = version + 1 WHERE id = ?`)
    .run(now(), id);
  const fresh = db.prepare(
    "SELECT * FROM decision_memory WHERE id = ?").get(id);
  const wiki = syncDecisionWiki(db, actor.id);
  return { decision: decisionView(fresh), wiki };
}
