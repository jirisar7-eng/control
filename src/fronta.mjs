// Živý náhled fronty úkolů (Jiří 21. 12. 2026 19:02–19:04):
// stránka /fronta jen pro přihlášeného admina, data pushuje
// Sofie přes agentní token (POST /v1/agent/admin/queue),
// admin čte a mění prioritu / zadává úkoly (GET/POST
// /v1/admin/queue*). Zdroje položek: živý checklist markdown,
// projektové checklisty v Notionu (odkaz na knihu/sekci,
// tlačítko „Otevřít v Notionu“), ruční zadání na /fronta.
// Změna priority nebo nový úkol od Jiřího se ukládá s auditem
// a Sofie ji čte přes API; při dalším pushi ji promítne do
// checklistu i Notionu (ověřeně zpětným čtením), nic se
// nemaže. Priorita zadaná adminem má přednost: agentní push
// ji nepřepíše, dokud admin změnu nezruší (priority_locked).
// Žádná tajemství ani osobní data v datech fronty.

export const QUEUE_STATUSES = ["ceka", "bezi", "hotovo", "blokovano", "zastaveno"];
export const QUEUE_EXECUTORS = ["Sofie", "Klára", "Tomáš", "Nela", "Kontrolor Karel", "Blesk Bára", "Jiří", "Lojza"];
export const QUEUE_AUTHORS = ["Jiří", "Sofie"];
export const QUEUE_SOURCES = ["checklist", "notion", "fronta"];

export function ensureQueueTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS task_queue (
      id TEXT PRIMARY KEY,
      position INTEGER NOT NULL DEFAULT 0,
      priority INTEGER NOT NULL DEFAULT 100,
      priority_locked INTEGER NOT NULL DEFAULT 0,
      priority_set_by TEXT,
      priority_set_at TEXT,
      project TEXT NOT NULL DEFAULT '',
      chat TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ceka',
      author TEXT NOT NULL DEFAULT 'Jiří',
      executor TEXT NOT NULL DEFAULT 'Sofie',
      started_at TEXT,
      estimate_minutes INTEGER,
      estimate_updated_at TEXT,
      detail TEXT NOT NULL DEFAULT '',
      gate TEXT NOT NULL DEFAULT '',
      stopped_reason TEXT NOT NULL DEFAULT '',
      stopped_by TEXT NOT NULL DEFAULT '',
      done_at TEXT,
      evidence TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'fronta',
      source_url TEXT NOT NULL DEFAULT '',
      source_ref TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS task_queue_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS task_queue_actions (
      id TEXT PRIMARY KEY,
      queue_id TEXT NOT NULL REFERENCES task_queue(id),
      action_type TEXT NOT NULL DEFAULT 'execute_now',
      status TEXT NOT NULL DEFAULT 'ceka',
      created_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      taken_by TEXT,
      taken_at TEXT,
      done_by TEXT,
      done_at TEXT
    );
    CREATE UNIQUE INDEX IF NOT EXISTS task_queue_actions_active
      ON task_queue_actions(queue_id, action_type)
      WHERE status IN ('ceka','prevzata');
  `);
}

const clean = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
const isIso = (v) => typeof v === "string" && !Number.isNaN(Date.parse(v));

export function validateQueueItem(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { error: "invalid_queue_item" };
  }
  const id = clean(raw.id, 120);
  const title = clean(raw.title, 300);
  if (!id || !/^[A-Za-z0-9._:-]+$/.test(id)) return { error: "invalid_queue_id" };
  if (!title) return { error: "invalid_queue_title" };
  const status = QUEUE_STATUSES.includes(raw.status) ? raw.status : "ceka";
  const executor = QUEUE_EXECUTORS.includes(raw.executor) ? raw.executor : "Sofie";
  const author = QUEUE_AUTHORS.includes(raw.author) ? raw.author : "Jiří";
  const source = QUEUE_SOURCES.includes(raw.source) ? raw.source : "fronta";
  const sourceUrl = clean(raw.sourceUrl, 500);
  if (sourceUrl && !/^https:\/\/(app\.)?notion\.(com|so)\//.test(sourceUrl) &&
      !/^https:\/\/control\.tatovacesta\.cz\//.test(sourceUrl)) {
    return { error: "invalid_queue_source_url" };
  }
  const estimate = Number.isInteger(raw.estimateMinutes) &&
    raw.estimateMinutes >= 0 && raw.estimateMinutes <= 10080
    ? raw.estimateMinutes : null;
  const priority = Number.isInteger(raw.priority) &&
    raw.priority >= 1 && raw.priority <= 9999 ? raw.priority : 100;
  return { item: {
    id, title, status, executor, author, source, sourceUrl,
    project: clean(raw.project, 120), chat: clean(raw.chat, 120),
    detail: clean(raw.detail, 1000), gate: clean(raw.gate, 300),
    stoppedReason: clean(raw.stoppedReason, 500),
    stoppedBy: clean(raw.stoppedBy, 120),
    doneAt: isIso(raw.doneAt) ? raw.doneAt : null,
    evidence: clean(raw.evidence, 500),
    sourceRef: clean(raw.sourceRef, 300),
    startedAt: isIso(raw.startedAt) ? raw.startedAt : null,
    estimateMinutes: estimate,
    estimateUpdatedAt: estimate !== null && isIso(raw.estimateUpdatedAt)
      ? raw.estimateUpdatedAt : null,
    priority,
    position: Number.isInteger(raw.position) ? raw.position : 0,
  } };
}

export function queueItemView(row, now = Date.now()) {
  let estimateState = null;
  let remainingMinutes = null;
  if (row.estimate_minutes !== null && row.estimate_updated_at) {
    const elapsed = (now - Date.parse(row.estimate_updated_at)) / 60000;
    remainingMinutes = Math.round(row.estimate_minutes - elapsed);
    estimateState = remainingMinutes > 0 ? "odhad" : "odhad-vyprsel";
  }
  return {
    id: row.id, position: row.position, priority: row.priority,
    priorityLocked: Boolean(row.priority_locked),
    prioritySetBy: row.priority_set_by, prioritySetAt: row.priority_set_at,
    project: row.project, chat: row.chat, title: row.title,
    status: row.status, author: row.author, executor: row.executor,
    startedAt: row.started_at, estimateMinutes: row.estimate_minutes,
    estimateUpdatedAt: row.estimate_updated_at,
    remainingMinutes, estimateState,
    detail: row.detail, gate: row.gate,
    waitingOn: row.gate ? "brana"
      : row.status === "bezi" ? "aktivni"
      : row.status === "blokovano" ? "brana" : "prevzeti",
    gateOwner: row.gate ? "sofie" : null,
    blockedReason: row.gate || row.stopped_reason || null,
    dueAt: row.due_at ?? null,
    stoppedReason: row.stopped_reason, stoppedBy: row.stopped_by,
    doneAt: row.done_at, evidence: row.evidence, source: row.source,
    sourceUrl: row.source_url, sourceRef: row.source_ref,
    createdBy: row.created_by, createdAt: row.created_at,
    updatedAt: row.updated_at, updatedBy: row.updated_by,
    executeNow: row.action_id ? {
      id: row.action_id, status: row.action_status,
      createdBy: row.action_created_by,
      createdAt: row.action_created_at,
      takenBy: row.action_taken_by, takenAt: row.action_taken_at,
      doneBy: row.action_done_by, doneAt: row.action_done_at,
    } : null,
  };
}

const QUEUE_SELECT = `
  SELECT q.*, a.id AS action_id, a.status AS action_status,
    a.created_by AS action_created_by,
    a.created_at AS action_created_at,
    a.taken_by AS action_taken_by, a.taken_at AS action_taken_at,
    a.done_by AS action_done_by, a.done_at AS action_done_at
  FROM task_queue q
  LEFT JOIN task_queue_actions a ON a.queue_id = q.id
    AND a.action_type = 'execute_now'
    AND a.id = (SELECT id FROM task_queue_actions
      WHERE queue_id = q.id AND action_type = 'execute_now'
      ORDER BY CASE status WHEN 'ceka' THEN 0
        WHEN 'prevzata' THEN 1 ELSE 2 END, created_at DESC LIMIT 1)`;

export function listQueue(db) {
  return db.prepare(
    `${QUEUE_SELECT}
     ORDER BY CASE WHEN a.status IN ('ceka','prevzata') THEN 0 ELSE 1 END,
       a.created_at ASC,
       CASE q.status WHEN 'bezi' THEN 0 WHEN 'blokovano' THEN 1
       WHEN 'ceka' THEN 2 WHEN 'zastaveno' THEN 3 ELSE 4 END,
       q.priority ASC, q.position ASC, q.created_at ASC`,
  ).all().map((r) => queueItemView(r));
}

export function actionView(row) {
  return {
    id: row.id, queueId: row.queue_id, type: row.action_type,
    status: row.status, createdBy: row.created_by,
    createdAt: row.created_at, takenBy: row.taken_by,
    takenAt: row.taken_at, doneBy: row.done_by,
    doneAt: row.done_at,
    item: row.title ? {
      title: row.title, project: row.project, chat: row.chat,
      status: row.item_status, executor: row.executor,
      priority: row.priority, detail: row.detail, gate: row.gate,
      source: row.source, sourceUrl: row.source_url,
      sourceRef: row.source_ref,
    } : null,
  };
}

export function listQueueActions(db, status = null) {
  const where = status ? "WHERE a.status = ?" : "";
  const rows = db.prepare(
    `SELECT a.*, q.title, q.project, q.chat,
       q.status AS item_status, q.executor, q.priority,
       q.detail, q.gate, q.source, q.source_url, q.source_ref
     FROM task_queue_actions a
     JOIN task_queue q ON q.id = a.queue_id ${where}
     ORDER BY a.created_at ASC`,
  ).all(...(status ? [status] : []));
  return rows.map(actionView);
}

export function queueMeta(db) {
  const row = db.prepare(
    "SELECT value FROM task_queue_meta WHERE key = 'last_push_at'",
  ).get();
  const items = listQueue(db);
  const fabricated = new Set(["checklist",
    "doložený výsledek", "hotovo", "uzavřeno"]);
  const realEvidence = (i) => {
    const ev = String(i.evidence ?? "").trim();
    return Boolean(ev) &&
      !fabricated.has(ev.toLowerCase()) &&
      !/^uzavřeno ve vlákně/i.test(ev);
  };
  return {
    lastPushAt: row?.value ?? null,
    // Rozsah summary je pravdivě jen checklist
    // (task_queue); kanonický počet úkolů celého
    // registru přidává server jako
    // canonicalTaskCounts z unified_tasks. Dřív se
    // checklistových 944 a schránkových 1426
    // porovnávalo jako tentýž celek (položky 3/45).
    summaryScope: "jen checklist (task_queue), " +
      "ne celý registr úkolů; kanonický počet je " +
      "canonicalTaskCounts z unified_tasks",
    summarySource: "task_queue",
    summary: {
      total: items.length,
      open: items.filter((i) => i.status !== "hotovo").length,
      bezi: items.filter((i) => i.status === "bezi").length,
      ceka: items.filter((i) => i.status === "ceka").length,
      blokovano: items.filter((i) => i.status === "blokovano").length,
      zastaveno: items.filter((i) => i.status === "zastaveno").length,
      hotovo: items.filter((i) => i.status === "hotovo").length,
      hotovoSEvidenci: items.filter((i) =>
        i.status === "hotovo" && realEvidence(i)).length,
      hotovoBezEvidence: items.filter((i) =>
        i.status === "hotovo" && !realEvidence(i)).length,
      // Brána u hotové položky už na nikoho nečeká;
      // dřív se počítala i po dokončení.
      cekaNaJiriho: items.filter((i) =>
        i.gate && i.status !== "hotovo").length,
      // Aktivní execute-now (1.22.0): čekající i převzaté
      // Sofií — dřív summary hlásilo 0 při 2 převzatých.
      vykonatHned: items.filter((i) =>
        ["ceka", "prevzata"].includes(i.executeNow?.status))
        .length,
      vykonatHnedCeka: items.filter(
        (i) => i.executeNow?.status === "ceka").length,
      vykonatHnedPrevzata: items.filter(
        (i) => i.executeNow?.status === "prevzata").length,
    },
    items,
  };
}

// Push od Sofie: upsert podle id. Prioritu zamčenou adminem
// push nepřepíše (poslední změna admina má přednost a je
// vidět přes prioritySetBy/At). Položky, které v pushi
// chybí, se nemažou — jen se označí updated_by beze změny.
export function pushQueue(db, items, actor, nowIso) {
  const ts = nowIso();
  let inserted = 0, updated = 0, priorityKept = 0;
  const upsert = db.prepare(`
    INSERT INTO task_queue (id, position, priority, project, chat,
      title, status, author, executor, started_at,
      estimate_minutes, estimate_updated_at, detail, gate,
      stopped_reason, stopped_by, done_at, evidence,
      source, source_url, source_ref, created_by, created_at,
      updated_at, updated_by)
    VALUES (@id,@position,@priority,@project,@chat,@title,@status,
      @author,@executor,@startedAt,@estimateMinutes,
      @estimateUpdatedAt,@detail,@gate,@stoppedReason,@stoppedBy,
      @doneAt,@evidence,@source,@sourceUrl,
      @sourceRef,@actor,@ts,@ts,@actor)
    ON CONFLICT(id) DO UPDATE SET
      position=@position, project=@project, chat=@chat,
      title=@title, status=@status, author=@author,
      executor=@executor, started_at=@startedAt,
      estimate_minutes=@estimateMinutes,
      estimate_updated_at=@estimateUpdatedAt, detail=@detail,
      gate=@gate, stopped_reason=@stoppedReason,
      stopped_by=@stoppedBy, done_at=@doneAt, evidence=@evidence,
      source=@source, source_url=@sourceUrl,
      source_ref=@sourceRef, updated_at=@ts, updated_by=@actor,
      priority=CASE WHEN task_queue.priority_locked=1
        THEN task_queue.priority ELSE @priority END`);
  for (const item of items) {
    const before = db.prepare(
      "SELECT priority, priority_locked FROM task_queue WHERE id = ?",
    ).get(item.id);
    if (before?.priority_locked && before.priority !== item.priority) {
      priorityKept += 1;
    }
    upsert.run({ ...item, actor, ts });
    if (before) updated += 1; else inserted += 1;
  }
  db.prepare(
    `INSERT INTO task_queue_meta (key, value) VALUES ('last_push_at', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  ).run(ts);
  return { inserted, updated, priorityKept, pushedAt: ts };
}

export const FRONTA_HTML = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fronta úkolů — Synthesis Control</title>
<style>
:root{color-scheme:light dark}
*{box-sizing:border-box}html,body{width:100%;overflow-x:hidden}body{margin:0;font-family:system-ui,sans-serif;
background:linear-gradient(165deg,#eef6ff,#f4fbfa 55%,#e8f6f3);color:#10233f}
header{background:linear-gradient(90deg,#064bb5,#008fd6 55%,#00b8a9);color:#fff;border-radius:0 0 22px 22px;padding:14px 16px;position:sticky;top:0}
header h1{font-size:20px;margin:0}header p{margin:4px 0 0;opacity:.85;font-size:14px}
main{width:100%;max-width:900px;margin:0 auto;padding:14px}
.summary{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.chip{background:#fff;border:1px solid #cfd8d2;border-radius:999px;
padding:8px 14px;font-weight:600}
.chip.gate{border-color:#c2410c;color:#c2410c}
.filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
select,input,textarea{font:inherit;padding:10px;min-height:44px;max-width:100%;min-width:0;border:1px solid #b9c6be;
border-radius:10px;background:#fff;color:inherit}
.card{background:#fff;border:1px solid #d7e5f2;border-radius:20px;
padding:14px;margin-bottom:10px;overflow-wrap:anywhere}
.card.bezi{border-left:6px solid #0d7a55}.card.blokovano{border-left:6px solid #c2410c}
.card.hotovo{opacity:.65}.card.zastaveno{border-left:6px solid #6b7280}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.title{font-weight:700;font-size:17px;flex:1;min-width:0;overflow-wrap:anywhere}
.badge{font-size:13px;font-weight:700;border-radius:999px;padding:3px 10px;
background:#e6efe9}.badge.gate{background:#fde8dd;color:#9a3412}
.badge.now{background:#c2410c;color:#fff}.badge.taken{background:#0d7a55;color:#fff}
button.now{background:#c2410c;border-color:#c2410c}
.meta{color:#4b5a52;font-size:14px;margin-top:6px;line-height:1.5;overflow-wrap:anywhere}
button{font:inherit;padding:10px 16px;border-radius:999px;border:0;
background:linear-gradient(90deg,#064bb5,#00a6c8);color:#fff;font-weight:700;min-height:44px}
button.ghost{background:#fff;color:#0d3b2e}
a{color:#0d7a55;font-weight:600}
form.new{background:#fff;border:1px solid #d7dfda;border-radius:14px;
padding:14px;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin-bottom:14px}
.stale{color:#9a3412;font-weight:700}
@media(prefers-color-scheme:dark){body{background:#101613;color:#e8f0ea}
.card,form.new,.chip,select,input,textarea{background:#1a221d;border-color:#33413a}
.meta{color:#a9bab0}button.ghost{background:#1a221d;color:#7fd6ae}}
</style></head><body>
<header><h1>Fronta úkolů</h1>
<p id="fresh">Načítám…</p></header>
<main>
<div class="summary" id="summary"></div>
<div class="filters">
<select id="fProject" aria-label="Filtr projektu"><option value="">Všechny projekty</option></select>
<select id="fExecutor" aria-label="Filtr vykonavatele"><option value="">Všichni vykonavatelé</option></select>
<button class="ghost" id="refresh" type="button">Obnovit</button>
<a href="/admin">← Control</a></div>
<form class="new" id="newForm">
<strong>Nový úkol</strong>
<input name="title" required maxlength="300" placeholder="Název úkolu">
<input name="project" maxlength="120" placeholder="Projekt">
<textarea name="detail" maxlength="1000" placeholder="Detail (volitelně)"></textarea>
<div class="row">
<select name="executor"><option>Sofie</option><option>Klára</option><option>Tomáš</option><option>Nela</option><option>Kontrolor Karel</option>
<option>Blesk Bára</option><option>Jiří</option></select>
<input name="priority" type="number" min="1" max="9999" value="100"
 aria-label="Priorita (nižší = dřív)" style="width:110px">
<button type="submit">Zadat úkol</button></div>
<p class="meta">Úkol se uloží s autorem Jiří a Sofie ho uvidí přes API
i v checklistu a Notionu při další synchronizaci.</p></form>
<div id="list"></div>
<p style="text-align:center;opacity:.45;font-size:12px;margin:26px 0 0">globalni/fronta-ukolu</p></main>
<script>
var csrf=null, data=null;
var STATUS={ceka:"Čeká ve frontě",bezi:"Běží",hotovo:"Hotovo",blokovano:"Blokováno",zastaveno:"Zastavené"};
var SOURCE={checklist:"živý checklist",notion:"Notion checklist",fronta:"zadáno na /fronta"};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){
return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fmtTime(iso){if(!iso)return"—";return new Date(iso).toLocaleString("cs-CZ",
{day:"numeric",month:"numeric",hour:"2-digit",minute:"2-digit"})}
function estimate(i){
 if(i.estimateMinutes==null)return"odhad zatím není";
 if(i.estimateState==="odhad-vyprsel")
  return"odhad vypršel, čeká aktualizaci (odhad "+i.estimateMinutes+
   " min z "+fmtTime(i.estimateUpdatedAt)+")";
 return"zbývá odhadem ~"+i.remainingMinutes+" min (odhad z "+
  fmtTime(i.estimateUpdatedAt)+")"}
async function api(path,opts){
 opts=opts||{};opts.headers=Object.assign({"content-type":"application/json"},
  opts.headers||{});
 if(opts.method&&opts.method!=="GET"&&csrf)opts.headers["x-csrf-token"]=csrf;
 var r=await fetch(path,opts);
 if(r.status===401){location.href="/admin";throw new Error("unauthorized")}
 var d=await r.json();if(!r.ok)throw new Error(d.error||r.status);return d}
var renderLimit=50;
async function load(){
 var s=await api("/v1/admin/session");csrf=s.csrfToken||csrf;
 data=await api("/v1/admin/queue");render()}
function render(){
 var age=data.lastPushAt?Math.round((Date.now()-Date.parse(data.lastPushAt))/60000):null;
 document.getElementById("fresh").innerHTML=data.lastPushAt?
  "Data od Sofie naposledy "+fmtTime(data.lastPushAt)+
  (age>30?' <span class="stale">(zastaralé '+age+' min)</span>':""):
  "Sofie zatím stav nepushovala";
 var sm=data.summary;
 document.getElementById("summary").innerHTML=
  '<span class="chip">Běží '+sm.bezi+'</span><span class="chip">Čeká '+sm.ceka+
  '</span><span class="chip">Blokováno '+sm.blokovano+
  '</span><span class="chip">Zastavené '+sm.zastaveno+
  '</span><span class="chip">Hotovo '+sm.hotovo+
  '</span><span class="chip gate">Čeká na Jiřího '+sm.cekaNaJiriho+'</span>';
 var fp=document.getElementById("fProject"),fe=document.getElementById("fExecutor");
 var projects=[...new Set(data.items.map(function(i){return i.project}).filter(Boolean))];
 var execs=[...new Set(data.items.map(function(i){return i.executor}))];
 if(fp.options.length-1!==projects.length)fp.innerHTML='<option value="">Všechny projekty</option>'+
  projects.map(function(p){return'<option>'+esc(p)+'</option>'}).join("");
 if(fe.options.length-1!==execs.length)fe.innerHTML='<option value="">Všichni vykonavatelé</option>'+
  execs.map(function(p){return'<option>'+esc(p)+'</option>'}).join("");
 var items=data.items.filter(function(i){
  return(!fp.value||i.project===fp.value)&&(!fe.value||i.executor===fe.value)});
 var shown=items.slice(0,renderLimit);
 document.getElementById("list").innerHTML=(items.length>shown.length?
  '<p class="meta" role="status">Zobrazeno '+shown.length+' z '+items.length+' úkolů (limit vykreslení, filtry zužují seznam).</p>':"")+
  shown.map(function(i){
  return '<article class="card '+i.status+'"><div class="row">'+
  '<span class="title">'+esc(i.title)+'</span>'+
  '<span class="badge">'+STATUS[i.status]+'</span>'+
  (i.executeNow&&i.executeNow.status==="ceka"?'<span class="badge now">Vykonat hned — čeká na Sofii</span>':"")+
  (i.executeNow&&i.executeNow.status==="prevzata"?'<span class="badge taken">Vykonat hned — Sofie převzala</span>':"")+
  (i.gate?'<span class="badge gate">Brána: '+esc(i.gate)+'</span>':"")+
  '</div><div class="meta">'+
  esc(i.project)+(i.chat?" · "+esc(i.chat):"")+
  "<br>Autor: "+esc(i.author)+" · Vykonavatel: "+esc(i.executor)+
  " · Priorita "+i.priority+(i.priorityLocked?" (nastavil "+esc(i.prioritySetBy)+")":"")+
  "<br>Začátek: "+fmtTime(i.startedAt)+" · "+estimate(i)+
  (i.detail?"<br>"+esc(i.detail):"")+
  (i.status==="zastaveno"?"<br>Zastavené: "+esc(i.stoppedReason||"bez uvedeného důvodu")+(i.stoppedBy?" (zastavil "+esc(i.stoppedBy)+")":""):"")+
  (i.status==="hotovo"?"<br>Hotovo "+fmtTime(i.doneAt)+(i.evidence?" · důkaz: "+esc(i.evidence):""):"")+
  "<br>Zdroj: "+(SOURCE[i.source]||i.source)+
  (i.sourceRef?" · "+esc(i.sourceRef):"")+
  (i.sourceUrl?' · <a href="'+esc(i.sourceUrl)+'" target="_blank" rel="noopener">'+
   (i.source==="notion"?"Otevřít v Notionu":"Otevřít zdroj")+"</a>":"")+
  "<br>Aktualizováno "+fmtTime(i.updatedAt)+" ("+esc(i.updatedBy)+")"+
  '</div><div class="row" style="margin-top:10px">'+
  (i.status!=="hotovo"&&!(i.executeNow&&(i.executeNow.status==="ceka"||i.executeNow.status==="prevzata"))?'<button class="now" data-now="1" data-id="'+esc(i.id)+'">Vykonat hned</button>':"")+
  '<button class="ghost" data-move="-1" data-id="'+esc(i.id)+'">↑ Dřív</button>'+
  '<button class="ghost" data-move="1" data-id="'+esc(i.id)+'">↓ Později</button>'+
  "</div></article>"}).join("")+
  (items.length>shown.length?'<button class="ghost" id="showMore" type="button">Zobrazit dalších 50</button>':"")||
  "<p>Fronta je prázdná.</p>";
 var sm2=document.getElementById("showMore");
 if(sm2)sm2.onclick=function(){renderLimit+=50;render()}}
document.getElementById("list").addEventListener("click",async function(e){
 var n=e.target.closest("[data-now]");
 if(n){n.disabled=true;
  await api("/v1/admin/queue/"+encodeURIComponent(n.dataset.id)+"/execute-now",
   {method:"POST",body:JSON.stringify({})});load();return}
 var b=e.target.closest("[data-move]");if(!b)return;
 await api("/v1/admin/queue/"+encodeURIComponent(b.dataset.id)+"/priority",
  {method:"POST",body:JSON.stringify({move:Number(b.dataset.move)})});
 load()});
document.getElementById("newForm").addEventListener("submit",async function(e){
 e.preventDefault();var f=new FormData(e.target);
 await api("/v1/admin/queue",{method:"POST",body:JSON.stringify({
  title:f.get("title"),project:f.get("project"),detail:f.get("detail"),
  executor:f.get("executor"),priority:Number(f.get("priority"))})});
 e.target.reset();load()});
document.getElementById("refresh").onclick=load;
document.getElementById("fProject").onchange=function(){renderLimit=50;render()};
document.getElementById("fExecutor").onchange=function(){renderLimit=50;render()};
load();setInterval(load,15000);
</script></body></html>`;
