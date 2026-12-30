// Povinné potvrzení pravidel AI při připojení konektorem
// (Jiří 30. 12. 2026 21:13 P10, doplnění 21:14).
// Připravené k aktivaci po revizi Jiřího: vynucení je
// ve výchozím stavu VYPNUTÉ a nezapne se samo. Sofie
// drží stejná pravidla jako ostatní, žádná výjimka.
// Po aktivaci: před potvrzením jen identita + pravidla,
// ostatní chráněné agentní operace 403. Potvrzení je
// svázané s tokenem (identitou), publikem, verzí a
// SHA-256 otiskem pravidel a volitelně s ID připojení
// (nové připojení = nové potvrzení). Nová verze
// pravidel zneplatní staré potvrzení po lhůtě 1 hodiny.
import { createHash } from "node:crypto";
import { currentRulesVersion, listWorkRules }
  from "./pravidla-prace.mjs";

export const ACK_STATEMENT_VERSION = "2026-12-30.1";
export const ACK_STATEMENT =
  "Potvrzuji, že jsem načetl/a aktuální pravidla " +
  "Synthesis a budu při veškeré práci dodržovat " +
  "Ústavu, bezpečnostní pravidla, svou identitu, " +
  "přidělenou roli a oprávnění (scopes). Nebudu " +
  "obcházet přístupová omezení, měnit si vlastní " +
  "oprávnění, provádět nepovolené operace ani " +
  "vydávat neověřené informace za skutečnost. " +
  "Respektuji řídicí pravomoc Jiřího a Sofie a " +
  "pravidla autonomní spolupráce AI. Pokud narazím " +
  "na rozpor, chybějící oprávnění nebo bezpečnostní " +
  "překážku, nebudu ji obcházet a oznámím ji " +
  "příslušnou cestou. Potvrzuji, že budu pracovat " +
  "pouze v mezích těchto pravidel.";
export const ACK_GRACE_MS = 60 * 60 * 1000;
export const ACK_CTRL_UI = {
  status: "CTRL-UI-7051",
  confirm: "CTRL-UI-7052",
  audit: "CTRL-UI-7053",
};

const ensured = new WeakSet();
export function ensureRuleAckTables(db) {
  if (ensured.has(db)) return;
  ensured.add(db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_rule_ack_meta (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      enforcement_enabled INTEGER NOT NULL DEFAULT 0,
      rules_version TEXT NOT NULL DEFAULT '',
      version_changed_at TEXT NOT NULL DEFAULT '',
      grace_until TEXT NOT NULL DEFAULT '',
      updated_by TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS agent_rule_acks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_id INTEGER NOT NULL,
      identity_key TEXT NOT NULL,
      agent_name TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT '',
      audience TEXT NOT NULL,
      rules_version TEXT NOT NULL,
      rules_hash TEXT NOT NULL,
      statement_version TEXT NOT NULL,
      connection_id TEXT NOT NULL DEFAULT '',
      acknowledged_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_agent_rule_acks_token
      ON agent_rule_acks(token_id, id);
  `);
  const meta = db.prepare(
    "SELECT * FROM agent_rule_ack_meta WHERE id = 1",
  ).get();
  if (!meta) {
    db.prepare(`INSERT INTO agent_rule_ack_meta
      (id, enforcement_enabled, rules_version,
       version_changed_at, grace_until, updated_by,
       updated_at) VALUES (1, 0, ?, '', '', 'seed', ?)`)
      .run(currentRulesVersion(db),
        new Date().toISOString());
  }
}

function syncMeta(db, nowIso) {
  ensureRuleAckTables(db);
  const version = currentRulesVersion(db);
  let meta = db.prepare(
    "SELECT * FROM agent_rule_ack_meta WHERE id = 1",
  ).get();
  if (meta.rules_version !== version) {
    const changed = nowIso || new Date().toISOString();
    const grace = new Date(
      Date.parse(changed) + ACK_GRACE_MS).toISOString();
    db.prepare(`UPDATE agent_rule_ack_meta SET
      rules_version = ?, version_changed_at = ?,
      grace_until = ?, updated_at = ? WHERE id = 1`)
      .run(version, changed, grace, changed);
    meta = db.prepare(
      "SELECT * FROM agent_rule_ack_meta WHERE id = 1",
    ).get();
  }
  return meta;
}

export function audienceForAgentToken(row) {
  const name = String(row?.name ?? "").toLowerCase();
  const role = String(row?.role ?? "").toLowerCase();
  const museNames = ["sofie", "klara", "nela", "tomas"];
  const museRoles = ["hlavni-ai", "zastupkyne-sofie",
    "druha-kolegyne", "clen-provoz", "tester-zarizeni",
    "hostitel-nasazovac"];
  return museNames.includes(name) ||
    museRoles.includes(role) ? "muse" : "oai";
}

export function rulesHashForAudience(db, audience) {
  const rules = listWorkRules(db)
    .filter((r) => r.audience.includes(audience))
    .map((r) => [r.id, r.version, r.title, r.text,
      r.scope, r.enforcement, r.severity]);
  const canonical = JSON.stringify({
    audience, rulesVersion: currentRulesVersion(db),
    statementVersion: ACK_STATEMENT_VERSION, rules });
  return createHash("sha256").update(canonical)
    .digest("hex");
}

function ackView(r) {
  if (!r) return null;
  return { id: Number(r.id), tokenId: Number(r.token_id),
    identityKey: r.identity_key, agentName: r.agent_name,
    role: r.role, audience: r.audience,
    rulesVersion: r.rules_version,
    rulesHash: r.rules_hash,
    statementVersion: r.statement_version,
    connectionId: r.connection_id || null,
    acknowledgedAt: r.acknowledged_at };
}

export function ruleAckStatus(db, row, opts = {}) {
  const nowIso = opts.nowIso ?? new Date().toISOString();
  const meta = syncMeta(db, nowIso);
  const audience = audienceForAgentToken(row);
  const rulesVersion = currentRulesVersion(db);
  const rulesHash = rulesHashForAudience(db, audience);
  const connectionId = String(
    opts.connectionId ?? "").slice(0, 128);
  const acks = db.prepare(
    `SELECT * FROM agent_rule_acks WHERE token_id = ?
     ORDER BY id DESC LIMIT 20`).all(row.id);
  const nowMs = Date.parse(nowIso);
  const graceUntil = meta.grace_until || null;
  let validAck = null, reason = "missing";
  for (const ack of acks) {
    if (ack.audience !== audience) continue;
    if (connectionId && ack.connection_id !== connectionId) {
      reason = "new_connection";
      continue;
    }
    if (ack.rules_version === rulesVersion &&
        ack.rules_hash === rulesHash &&
        ack.statement_version === ACK_STATEMENT_VERSION) {
      validAck = ack; reason = "current"; break;
    }
    if (graceUntil && nowMs <= Date.parse(graceUntil) &&
        ack.statement_version === ACK_STATEMENT_VERSION) {
      validAck = ack; reason = "grace_period"; break;
    }
    reason = "rules_changed";
  }
  const enforcementEnabled =
    Number(meta.enforcement_enabled) === 1;
  return {
    required: true,
    enforcementEnabled,
    state: enforcementEnabled ? "active"
      : "prepared_waiting_owner_review",
    stateLabel: enforcementEnabled
      ? "Vynucení zapnuté"
      : "Připravené k aktivaci po revizi Jiřího",
    acknowledged: Boolean(validAck),
    valid: Boolean(validAck),
    reason,
    audience,
    rulesVersion,
    rulesHash,
    statementVersion: ACK_STATEMENT_VERSION,
    statement: ACK_STATEMENT,
    graceUntil,
    graceMinutes: 60,
    connectionId: connectionId || null,
    ack: ackView(validAck),
    identity: { tokenId: Number(row.id),
      name: row.name ?? null, role: row.role ?? null },
    endpoints: {
      rules: audience === "muse"
        ? "/v1/agent/pravidla-muse"
        : "/v1/agent/pravidla-oai",
      status: "/v1/agent/pravidla-potvrzeni",
      confirm: "POST /v1/agent/pravidla-potvrzeni",
      audit: "/v1/agent/pravidla-potvrzeni/seznam",
      ui: "/pravidla-potvrzeni/",
    },
    ctrlUi: ACK_CTRL_UI,
  };
}

export function acknowledgeRules(db, row, input = {},
    opts = {}) {
  const nowIso = opts.nowIso ?? new Date().toISOString();
  const status = ruleAckStatus(db, row, {
    connectionId: input.connectionId ?? opts.connectionId,
    nowIso });
  if (input.confirm !== true) {
    return { error: "rules_ack_confirm_required",
      status: 400,
      message: "Potvrzení vyžaduje confirm:true po " +
        "načtení aktuálních pravidel.",
      acknowledgement: status };
  }
  if (String(input.rulesVersion ?? "") !==
        status.rulesVersion ||
      String(input.rulesHash ?? "") !== status.rulesHash) {
    return { error: "rules_ack_version_mismatch",
      status: 409,
      message: "Verze nebo otisk pravidel nesedí s " +
        "aktuálním registrem; načti pravidla znovu a " +
        "potvrď přesnou verzi a otisk.",
      acknowledgement: status };
  }
  if (status.valid && status.reason === "current") {
    return { ok: true, existed: true,
      acknowledgement: status };
  }
  const info = db.prepare(`INSERT INTO agent_rule_acks
    (token_id, identity_key, agent_name, role, audience,
     rules_version, rules_hash, statement_version,
     connection_id, acknowledged_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(Number(row.id), `token:${row.id}`,
      String(row.name ?? ""), String(row.role ?? ""),
      status.audience, status.rulesVersion,
      status.rulesHash, ACK_STATEMENT_VERSION,
      String(input.connectionId ??
        opts.connectionId ?? "").slice(0, 128), nowIso);
  return { ok: true, existed: false, id: Number(
      info.lastInsertRowid),
    acknowledgement: ruleAckStatus(db, row, {
      connectionId: input.connectionId ??
        opts.connectionId, nowIso }) };
}

export function listRuleAcks(db, limit = 100) {
  const meta = syncMeta(db, new Date().toISOString());
  const lim = Math.min(500, Math.max(1,
    Number(limit) || 100));
  const rows = db.prepare(
    `SELECT * FROM agent_rule_acks
     ORDER BY id DESC LIMIT ?`).all(lim);
  return {
    enforcementEnabled:
      Number(meta.enforcement_enabled) === 1,
    state: Number(meta.enforcement_enabled) === 1
      ? "active" : "prepared_waiting_owner_review",
    stateLabel: Number(meta.enforcement_enabled) === 1
      ? "Vynucení zapnuté"
      : "Připravené k aktivaci po revizi Jiřího",
    rulesVersion: currentRulesVersion(db),
    graceUntil: meta.grace_until || null,
    total: rows.length,
    acknowledgements: rows.map(ackView),
    ctrlUi: ACK_CTRL_UI,
  };
}

export function setRuleAckEnforcement(db, enabled, actor,
    nowIso = new Date().toISOString()) {
  syncMeta(db, nowIso);
  db.prepare(`UPDATE agent_rule_ack_meta SET
    enforcement_enabled = ?, updated_by = ?,
    updated_at = ? WHERE id = 1`)
    .run(enabled ? 1 : 0, String(actor ?? ""), nowIso);
  return listRuleAcks(db, 20);
}

// Před potvrzením jen identita a načtení pravidel.
export function allowedBeforeRuleAck(method, path) {
  if (method === "GET" && path === "/v1/agent/me") {
    return true;
  }
  if (method === "GET" &&
      /^\/v1\/agent\/pravidla-(muse|oai)(\/[a-z0-9-]+)?$/
        .test(path)) return true;
  if (path === "/v1/agent/pravidla-potvrzeni" &&
      (method === "GET" || method === "POST")) {
    return true;
  }
  return false;
}

export const PRAVIDLA_POTVRZENI_HTML = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SYNTHESIS | Control – Potvrzení pravidel AI</title>
<style>
:root{color-scheme:light}*{box-sizing:border-box}
body{margin:0;font-family:system-ui,sans-serif;background:#f4f6fb;color:#172033}
main{max-width:880px;margin:auto;padding:16px}
a{color:#3157d5} .card{background:#fff;border:1px solid #dbe2ef;border-radius:16px;padding:16px;margin:12px 0}
button{min-height:44px;border:0;border-radius:12px;padding:10px 16px;background:#3157d5;color:#fff;font:inherit;cursor:pointer}
button.secondary{background:#e8edf8;color:#172033}
.badge{display:inline-block;padding:4px 10px;border-radius:999px;background:#fff3cd;color:#664d03}
.row{padding:10px 0;border-top:1px solid #e5eaf3;overflow-wrap:anywhere}
.muted{color:#5b6b82} code{overflow-wrap:anywhere}
</style></head><body><main>
<p><a href="/pravidla/">← Zpět na pravidla</a></p>
<h1>Potvrzení pravidel AI</h1>
<section class="card"><h2>Stav</h2>
<p><span class="badge" id="state">Načítám…</span></p>
<p id="meta" class="muted"></p>
<p>Tvrdé vynucení se zapne až po revizi pravidel
Jiřím a potvrzení konečného znění. Sofie drží stejná
pravidla jako ostatní, žádná výjimka.</p>
<button id="toggle" class="secondary">Načítám…</button>
<p id="msg" role="status"></p></section>
<section class="card"><h2>Kdo potvrdil</h2>
<div id="list">Načítám…</div></section>
<p class="muted">SYNTHESIS | Control · CTRL-UI-7051–7053</p>
</main><script>
var enabled=false;
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function csrf(){return fetch("/v1/admin/session",{credentials:"same-origin"}).then(function(r){return r.json()}).then(function(j){return j.csrfToken||""})}
function load(){fetch("/v1/admin/pravidla/potvrzeni",{credentials:"same-origin"})
.then(function(r){return r.json()}).then(function(j){
 enabled=!!j.enforcementEnabled;
 document.getElementById("state").textContent=j.stateLabel;
 document.getElementById("meta").textContent="Verze pravidel "+j.rulesVersion+(j.graceUntil?" · lhůta do "+j.graceUntil:"");
 document.getElementById("toggle").textContent=enabled?"Vypnout vynucení":"Zapnout vynucení po revizi";
 var a=j.acknowledgements||[];
 document.getElementById("list").innerHTML=a.length?a.map(function(x){
  return '<div class="row"><strong>'+esc(x.agentName||x.identityKey)+'</strong> · '+esc(x.audience)+' · verze '+esc(x.rulesVersion)+'<br><span class="muted">'+esc(x.acknowledgedAt)+' · otisk <code>'+esc(String(x.rulesHash).slice(0,16))+'…</code></span></div>'}).join("")
  :'<p class="muted">Zatím žádné potvrzení.</p>';
}).catch(function(){document.getElementById("msg").textContent="Seznam se nepodařilo načíst."})}
document.getElementById("toggle").onclick=function(){
 if(!confirm(enabled?"Opravdu vypnout vynucení?":"Zapnout tvrdé vynucení? Jen po revizi Jiřího."))return;
 csrf().then(function(t){return fetch("/v1/admin/pravidla/potvrzeni/vynuceni",{method:"POST",credentials:"same-origin",
 headers:{"content-type":"application/json","x-csrf-token":t},
 body:JSON.stringify({enabled:!enabled,confirm:true})})})
 .then(function(r){return r.json()}).then(function(j){
  document.getElementById("msg").textContent=j.ok?"Uloženo.":(j.message||"Nepodařilo se.");
  load();});};
load();
</script></body></html>`;

// Během lhůty po změně verze: jen čtení a dokončení
// rozběhnuté vlny (Jiří 30. 12. 2026 21:19).
export function allowedDuringRuleAckGrace(method, path) {
  if (method === "GET" || method === "HEAD") return true;
  if (allowedBeforeRuleAck(method, path)) return true;
  // Dokončit vlnu: přechod balíčku, výsledek nasazení,
  // vykonání Publisher jobu, heartbeat.
  if (/^\/v1\/agent\/admin\/pravidla\/balicky\/[^/]+\/transition$/
      .test(path)) return true;
  if (path === "/v1/agent/admin/pravidla/nasazeni/vysledek") {
    return true;
  }
  if (/^\/v1\/agent\/publisher-queue\/push-[A-Za-z0-9]+\/vykonat$/
      .test(path)) return true;
  if (path === "/v1/agent/publisher-queue/heartbeat") {
    return true;
  }
  return false;
}

// Návrhy změn pravidel (Jiří 30. 12. 2026 21:19):
// kdokoli navrhne, tým probere, Jiří schvaluje.
export function ensureRuleProposalTables(db) {
  ensureRuleAckTables(db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_rule_proposals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_token_id INTEGER,
      author_name TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      text TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'navrh',
      discussion TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      decided_by TEXT NOT NULL DEFAULT '',
      decided_at TEXT NOT NULL DEFAULT '');
  `);
}
function proposalView(r) {
  let discussion = [];
  try { discussion = JSON.parse(r.discussion); } catch {}
  return { id: Number(r.id), authorName: r.author_name,
    title: r.title, text: r.text, reason: r.reason,
    status: r.status, discussion,
    createdAt: r.created_at,
    decidedBy: r.decided_by || null,
    decidedAt: r.decided_at || null,
    ctrlUi: "CTRL-UI-7054" };
}
export function createRuleProposal(db, row, input = {},
    nowIso = new Date().toISOString()) {
  ensureRuleProposalTables(db);
  const title = String(input.title ?? "").trim();
  const text = String(input.text ?? "").trim();
  if (!title || !text || title.length > 200 ||
      text.length > 10000) {
    return { error: "invalid_proposal", status: 400,
      message: "Návrh vyžaduje title a text." };
  }
  const info = db.prepare(`INSERT INTO
    agent_rule_proposals (author_token_id, author_name,
     title, text, reason, status, created_at)
    VALUES (?, ?, ?, ?, ?, 'navrh', ?)`)
    .run(row?.id ?? null, String(row?.name ?? "jiri"),
      title, text, String(input.reason ?? "")
        .slice(0, 2000), nowIso);
  return { ok: true, proposal: proposalView(db.prepare(
    "SELECT * FROM agent_rule_proposals WHERE id = ?")
    .get(info.lastInsertRowid)) };
}
export function listRuleProposals(db, limit = 100) {
  ensureRuleProposalTables(db);
  const lim = Math.min(500, Math.max(1,
    Number(limit) || 100));
  return { total: lim, ctrlUi: "CTRL-UI-7054",
    proposals: db.prepare(`SELECT * FROM
      agent_rule_proposals ORDER BY id DESC LIMIT ?`)
      .all(lim).map(proposalView) };
}
export function discussRuleProposal(db, id, author, text,
    nowIso = new Date().toISOString()) {
  ensureRuleProposalTables(db);
  const row = db.prepare(
    "SELECT * FROM agent_rule_proposals WHERE id = ?")
    .get(Number(id));
  if (!row) return { error: "proposal_not_found",
    status: 404, message: "Návrh neexistuje." };
  const clean = String(text ?? "").trim();
  if (!clean || clean.length > 5000) {
    return { error: "invalid_discussion", status: 400,
      message: "Diskuse vyžaduje text." };
  }
  let discussion = [];
  try { discussion = JSON.parse(row.discussion); }
  catch {}
  discussion.push({ author: String(author ?? ""),
    text: clean, at: nowIso });
  const status = row.status === "navrh"
    ? "projednava_se" : row.status;
  db.prepare(`UPDATE agent_rule_proposals
    SET discussion = ?, status = ? WHERE id = ?`)
    .run(JSON.stringify(discussion), status, row.id);
  return { ok: true, proposal: proposalView(db.prepare(
    "SELECT * FROM agent_rule_proposals WHERE id = ?")
    .get(row.id)) };
}
export function submitRuleProposalToOwner(db, id) {
  ensureRuleProposalTables(db);
  const row = db.prepare(
    "SELECT * FROM agent_rule_proposals WHERE id = ?")
    .get(Number(id));
  if (!row) return { error: "proposal_not_found",
    status: 404, message: "Návrh neexistuje." };
  let discussion = [];
  try { discussion = JSON.parse(row.discussion); }
  catch {}
  if (!discussion.length) {
    return { error: "proposal_discussion_required",
      status: 409,
      message: "Tým návrh nejdřív probere mezi sebou, " +
        "pak ho dá Jiřímu ke schválení." };
  }
  db.prepare(`UPDATE agent_rule_proposals
    SET status = 'ceka_jiri' WHERE id = ?`).run(row.id);
  return { ok: true, proposal: proposalView(db.prepare(
    "SELECT * FROM agent_rule_proposals WHERE id = ?")
    .get(row.id)) };
}
export function decideRuleProposal(db, id, decision,
    actor, nowIso = new Date().toISOString()) {
  ensureRuleProposalTables(db);
  if (!["schvaleno", "zamitnuto"].includes(decision)) {
    return { error: "invalid_decision", status: 400,
      message: "Rozhodnutí: schvaleno nebo zamitnuto." };
  }
  const row = db.prepare(
    "SELECT * FROM agent_rule_proposals WHERE id = ?")
    .get(Number(id));
  if (!row) return { error: "proposal_not_found",
    status: 404, message: "Návrh neexistuje." };
  db.prepare(`UPDATE agent_rule_proposals SET
    status = ?, decided_by = ?, decided_at = ?
    WHERE id = ?`).run(decision, String(actor ?? ""),
      nowIso, row.id);
  return { ok: true, proposal: proposalView(db.prepare(
    "SELECT * FROM agent_rule_proposals WHERE id = ?")
    .get(row.id)) };
}
