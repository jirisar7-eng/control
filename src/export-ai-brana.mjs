// Bezpečná exportní AI brána (1.22.19): textový
// Context Pack pro Jiřího osobního GPT na ChatGPT
// Free, kde přímé vlastní MCP připojení není. Stejný
// pozvánkový kód jako /wiki.txt, ale jen nová role
// externi-ai-export; běžná Wiki pozvánka se sama
// nerozšíří na projekty a úkoly. Jen čtení, prostý
// text, stránkování a pokračování dlouhých textů,
// nikdy tiché oříznutí. Bez tajemství, e-mailů,
// telefonů a osobních údajů; těla zpráv jen u
// výsledků a po redakci, osobní obsah se skryje celý.
import { wikiCategories, wikiInviteRoleInfo,
  wikiGet, wikiListAll, wikiSecretFound } from "./wiki.mjs";

export const EXPORT_PAGE_SIZE = 50;
export const EXPORT_TEXT_CHUNK = 8000;
export const EXPORT_FULL_CHUNK = 250000;
export const EXPORT_ROLE = "externi-ai-export";

const PERSONAL_RE = /(výživn|exekuc|ospod|plazm|datov[áé] schrán|rodn[ée] číslo|trval[ée] bydliště|osobn|neplacen)/i;
const SECRET_RE = /(-----BEGIN [A-Z ]*PRIVATE KEY-----|syn_agent_[A-Za-z0-9_-]+|wiki_[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]+|github_pat_[A-Za-z0-9_]+|sk-[A-Za-z0-9_-]{16,}|Bearer\s+\S+)/gi;

export function exportSanitize(value) {
  let s = String(value ?? "");
  if (!s) return "";
  if (PERSONAL_RE.test(s)) return "[skryto: osobní údaj]";
  s = s.replace(SECRET_RE, "[skryto: tajemství]");
  s = s.replace(/([?&](?:kod|code|token|heslo|password|api[_-]?key)=)[^&\s]+/gi,
    "$1[skryto]");
  s = s.replace(/\b(kod|code|token|heslo|password|api[_-]?key)\s*[:=]\s*\S+/gi,
    "$1=[skryto]");
  s = s.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    "[skryto: e-mail]");
  s = s.replace(/(?:\+420\s*)?\b[2-9]\d{2}[ -]?\d{3}[ -]?\d{3}\b/g,
    "[skryto: telefon]");
  s = s.replace(/\b\d{6}\/\d{3,4}\b/g, "[skryto: osobní údaj]");
  s = s.replace(/\bCZ\d{2}(?:[ ]?\d{4}){5}\b/gi,
    "[skryto: účet]");
  if (wikiSecretFound(s)) return "[skryto: tajemství]";
  return s;
}
const clean = (v) => exportSanitize(v).replace(/\s+/g, " ").trim();
const pageOf = (raw) => {
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) && n >= 1 ? n : 1;
};
const link = (base, code, params = {}) =>
  `${base}/export.txt?${new URLSearchParams(
    { kod: code, ...params }).toString()}`;
const wikiLink = (base, code, slug) =>
  `${base}/wiki.txt?${new URLSearchParams(
    { kod: code, slug }).toString()}`;
const tableExists = (db, name) => Boolean(db.prepare(
  "SELECT name FROM sqlite_master WHERE type='table' AND name=?")
  .get(name));
const columns = (db, name) => tableExists(db, name)
  ? db.prepare(`PRAGMA table_info(${name})`).all().map((r) => r.name)
  : [];
const count = (db, sql) => {
  try { return Number(db.prepare(sql).get()?.n ?? 0); }
  catch { return 0; }
};

function paged({ base, code, cast, items, page, render }) {
  const pages = Math.max(1, Math.ceil(items.length / EXPORT_PAGE_SIZE));
  const current = Math.min(pageOf(page), pages);
  const slice = items.slice((current - 1) * EXPORT_PAGE_SIZE,
    current * EXPORT_PAGE_SIZE);
  const lines = [
    `Stránka ${current} z ${pages}, položek celkem: ${items.length}, ` +
    `na stránce: ${slice.length}. Nic není tiše oříznuté.`, ""];
  if (!slice.length) lines.push("Žádná položka.");
  for (const item of slice) lines.push(...render(item), "");
  if (current < pages) lines.push("Další stránka (načti přesně tuto adresu):",
    link(base, code, { cast, stranka: current + 1 }), "");
  if (current > 1) lines.push("Předchozí stránka (načti přesně tuto adresu):",
    link(base, code, { cast, stranka: current - 1 }), "");
  lines.push("Všechny stránky této části (každou načti zvlášť):");
  for (let p = 1; p <= pages; p += 1) {
    lines.push(`Stránka ${p}: ${link(base, code, { cast, stranka: p })}`);
  }
  lines.push("", "Zpět na přehled Context Packu:",
    link(base, code), "");
  return lines;
}

function projects(db) {
  if (!tableExists(db, "products")) return [];
  const cols = columns(db, "products");
  const pick = (c, alias = c) => cols.includes(c) ? c : `'' AS ${alias}`;
  const rows = db.prepare(`SELECT product_id, name,
    ${pick("description")}, ${pick("status")}, updated_at
    FROM products ORDER BY name, product_id`).all()
    .map((r) => ({ ...r,
      updated_at: cols.includes("updated_at") ? r.updated_at : "" }));
  const features = tableExists(db, "features")
    ? db.prepare(`SELECT product_id, COUNT(*) total,
        SUM(enabled) enabled, SUM(sensitive) sensitive
        FROM features GROUP BY product_id`).all() : [];
  const byId = new Map(features.map((f) => [f.product_id, f]));
  return rows.map((r) => ({ ...r, features: byId.get(r.product_id) }));
}
function tasks(db) {
  if (!tableExists(db, "unified_tasks")) return [];
  return db.prepare(`SELECT id, title, project, state, assignee,
    evidence_level, result_message_ids, waiting_on, gate_owner,
    blocked_reason, root_message_id, created_at, updated_at
    FROM unified_tasks ORDER BY updated_at DESC, id`).all();
}
function results(db) {
  if (!tableExists(db, "agent_messages")) return [];
  return db.prepare(`SELECT id, sender_actor, product_id, subject,
    status, task_status, created_at, closed_at
    FROM agent_messages WHERE msg_type='vysledek'
    ORDER BY id DESC`).all();
}
function auditRows(db) {
  if (!tableExists(db, "audit")) return [];
  const cols = columns(db, "audit");
  return db.prepare(`SELECT id, action, product_id, feature_key,
    ${cols.includes("actor") ? "actor" : "'' AS actor"}, created_at
    FROM audit WHERE action NOT LIKE 'export_ai_%' ORDER BY id DESC`).all();
}
function wikiArticles(db, invite) {
  const info = wikiInviteRoleInfo(invite.role);
  return wikiListAll(db, { shelves: info.shelves }).articles;
}

function header(base, code, invite, title) {
  return [
    `# ${title}`, "",
    `Context Pack Synthesis pro pozvanou externí AI (${clean(invite.label) || "Jiřího GPT"}), ` +
    `role: ${wikiInviteRoleInfo(invite.role).label}.`,
    `Vygenerováno: ${new Date().toLocaleString("cs-CZ", {
      timeZone: "Europe/Prague" })} Europe/Prague.`,
    "Jen čtení. Bez tajemství a osobních údajů. Kód z adresy nikomu " +
    "nepředávej ani neopisuj do odpovědí. Načítej jen celé adresy " +
    "z této stránky, nic si nesestavuj ani nezkracuj.",
    "Tvrzení bez důkazu označ jako neověřené. Brány tajemství, peněz, " +
    "mazání a rolí drží Sofie, případně Jiří.", ""];
}


function fullExport(db, base, code, invite) {
  const p=projects(db), t=tasks(db), r=results(db), a=auditRows(db);
  const w=wikiArticles(db, invite);
  const states={}; for(const x of t) states[x.state]=(states[x.state]||0)+1;
  const L=[...header(base,code,invite,"Synthesis Context Pack — VŠE v jednom odkazu"),
   "Tato jedna odpověď nese vše: projekty, úkoly s důkazy, výsledky celé, audit a celou Wiki plné texty článků. Další adresy načítat nemusíš.",
   `Kontrolní celkový počet článků Wiki přístupných roli: ${w.length}`,
   `- Projekty: ${p.length}`,`- Úkoly: ${t.length} (${Object.entries(states).map(([k,v])=>clean(k)+": "+v).join(", ")})`,
   `- Výsledky: ${r.length}`,`- Záznamy auditu: ${a.length}`,"",
   "## PROJEKTY"];
  for(const x of p) L.push(`- ${clean(x.name)} (ID: ${clean(x.product_id)}) stav ${clean(x.status)||"neuveden"} aktualizace ${clean(x.updated_at)||"neuvedena"}`, ...(clean(x.description)?[`  Popis: ${clean(x.description)}`]:[]), x.features?`  Funkce: ${x.features.enabled}/${x.features.total} zapnutých, citlivých ${x.features.sensitive||0}.`:"  Funkce: bez záznamu.");
  L.push("","## ÚKOLY (včetně důkazů)");
  const ev=new Map(tableExists(db,"unified_tasks")?db.prepare("SELECT id, evidence FROM unified_tasks").all().map(x=>[x.id,x.evidence]):[]);
  for(const x of t) L.push(`- ${clean(x.title)} (ID: ${clean(x.id)}) projekt ${clean(x.project)||"neuveden"} stav ${clean(x.state)} řešitel ${clean(x.assignee)||"nepřiřazen"} aktualizace ${clean(x.updated_at)} důkaz úroveň ${clean(x.evidence_level)||"none"} výsledky ${clean(x.result_message_ids)||"[]"}`, ...(clean(x.waiting_on)||clean(x.gate_owner)||clean(x.blocked_reason)?[`  Čekání: ${clean(x.waiting_on)||"neuvedeno"}; brána: ${clean(x.gate_owner)||"neuvedena"}; důvod: ${clean(x.blocked_reason)||"neuveden"}`]:[]), "  Důkaz:", exportSanitize(ev.get(x.id)||"")||"(bez textu důkazu)","");
  L.push("## VÝSLEDKY (celé texty)");
  const bodies=new Map(tableExists(db,"agent_messages")?db.prepare("SELECT id, body FROM agent_messages WHERE msg_type='vysledek'").all().map(x=>[x.id,x.body]):[]);
  for(const x of r) L.push(`- ${clean(x.subject)} (ID: ${x.id}) od ${clean(x.sender_actor)} projekt ${clean(x.product_id)||"neuveden"} stav ${clean(x.task_status||x.status)} čas ${clean(x.created_at)}`, exportSanitize(bodies.get(x.id)||"")||"(bez textu)","");
  L.push("## AUDIT (metadata)");
  for(const x of a) L.push(`- ${clean(x.created_at)} ${clean(x.action)} (ID: ${x.id}) aktér ${clean(x.actor)||"neuveden"} projekt ${clean(x.product_id)||"neuveden"} funkce ${clean(x.feature_key)||"neuvedena"}`);
  const cats=wikiCategories(db, wikiInviteRoleInfo(invite.role).shelves);
  L.push("","## WIKI — police a kategorie",`Kontrolní celkový počet článků Wiki: ${cats.total}`);
  for(const [shelf,info] of Object.entries(cats.shelves)){L.push(`- Police ${clean(shelf)}: ${info.count}`);for(const [c,n] of Object.entries(info.categories))L.push(`  - Kategorie ${clean(c)}: ${n}`);}
  L.push("","## WIKI — všechny články, plné texty");
  let done=0;
  for(const art of w){const full=wikiGet(db,art.slug);done++;L.push(`### Článek ${done} z ${w.length}: ${clean(art.title)}`,`Slug: ${clean(art.slug)}; projekt: ${clean(art.project||art.category||"Wiki")}; verze ${art.version}; aktualizace ${clean(art.updatedAt)}`,"",exportSanitize(full?.body||"")||"(bez textu)","");for(const c of full?.comments||[])L.push(`Komentář ${clean(c.author)} ${clean(c.createdAt)}:`,exportSanitize(c.body),"");}
  L.push(`KONEC EXPORTU. Kontrolní celkový počet článků Wiki: ${w.length}. Načteno článků v této odpovědi: ${done}. Projekty ${p.length}, úkoly ${t.length}, výsledky ${r.length}, audit ${a.length}.`);
  return L.join("\n");
}

export function exportContextPack(db, base, code, invite,
    params = new URLSearchParams()) {
  const cast = params.get("cast") || "prehled";
  const page = params.get("stranka") || 1;
  if (/^\d+$/.test(cast)) {
    const all = fullExport(db, base, code, invite);
    const chunks = Math.max(1, Math.ceil(all.length / EXPORT_FULL_CHUNK));
    const n = Math.min(Math.max(1, Number(cast)), chunks);
    const part = all.slice((n-1)*EXPORT_FULL_CHUNK, n*EXPORT_FULL_CHUNK);
    return `# Synthesis export — část ${n} z ${chunks}\n` +
      `Celý export má ${all.length} znaků. Tuto část jsi dostal přes jeden odkaz s cast=${n}; ` +
      `další části jsou cast=1 až cast=${chunks} na stejném odkazu, každou musí vložit Jiří.\n\n` + part;
  }
  if (cast === "prehled") return fullExport(db, base, code, invite);
  if (cast === "prehled-stary") {
    const p = projects(db), t = tasks(db), r = results(db);
    const w = wikiArticles(db, invite), a = auditRows(db);
    const states = {};
    for (const x of t) states[x.state] = (states[x.state] || 0) + 1;
    const lines = [...header(base, code, invite,
      "Synthesis Context Pack — přehled"),
      "## Aktuální počty",
      `- Projekty: ${p.length}`,
      `- Úkoly v registru: ${t.length}` +
        (Object.keys(states).length
          ? ` (${Object.entries(states).map(([k, v]) =>
              `${clean(k)}: ${v}`).join(", ")})` : ""),
      `- Výsledky ve schránce: ${r.length}`,
      `- Kontrolní celkový počet článků Wiki přístupných roli: ${w.length}`,
      `- Záznamy auditu: ${a.length}`, "",
      "## Části Context Packu (každou adresu načti přesně takto)"];
    for (const [name, label, total] of [
      ["projekty", "Projekty a stav funkcí", p.length],
      ["ukoly", "Úkoly, čekání, brány a úroveň důkazu", t.length],
      ["vysledky", "Výsledky práce (metadata, detail po částech)", r.length],
      ["wiki", "Index Wiki s přesnými odkazy na články", w.length],
      ["audit", "Audit (jen metadata, bez detailů)", a.length],
    ]) {
      lines.push(`- ${label}: ${total} položek`,
        `  ${link(base, code, { cast: name })}`);
    }
    const cats = wikiCategories(db,
      wikiInviteRoleInfo(invite.role).shelves);
    lines.push("", "## Wiki — police a kategorie",
      `Kontrolní celkový počet článků Wiki: ${cats.total}. ` +
      "Po přečtení všech stránek indexu i článků počet porovnej; " +
      "chybí-li článek, Wiki není přečtená celá.");
    for (const [shelf, info] of Object.entries(cats.shelves)) {
      lines.push(`- Police ${clean(shelf)}: ${info.count} článků`);
      for (const [category, total] of
          Object.entries(info.categories)) {
        lines.push(`  - Kategorie ${clean(category)}: ${total} článků`);
      }
    }
    lines.push("", "## Textová Wiki (prostý text, bez JavaScriptu)",
      "Celá Wiki se stránkováním a kontrolním počtem článků " +
      "(načti přesně tuto adresu a pokračuj přesné další adresy):",
      `${base}/wiki.txt?${new URLSearchParams({ kod: code })}`, "");
    return lines.join("\n");
  }
  if (cast === "projekty") {
    return [...header(base, code, invite, "Context Pack — projekty"),
      ...paged({ base, code, cast, items: projects(db), page,
        render: (p) => [
          `- ${clean(p.name)} (ID: ${clean(p.product_id)})`,
          `  Stav: ${clean(p.status) || "neuveden"}; aktualizace: ${clean(p.updated_at) || "neuvedena"}`,
          ...(clean(p.description)
            ? [`  Popis: ${clean(p.description)}`] : []),
          p.features
            ? `  Funkce: ${p.features.enabled}/${p.features.total} zapnutých, citlivých ${p.features.sensitive || 0}.`
            : "  Funkce: bez záznamu v Controlu.",
        ] })].join("\n");
  }
  if (cast === "ukoly") {
    return [...header(base, code, invite, "Context Pack — úkoly"),
      ...paged({ base, code, cast, items: tasks(db), page,
        render: (t) => [
          `- ${clean(t.title)} (ID: ${clean(t.id)})`,
          `  Projekt: ${clean(t.project) || "neuveden"}; stav: ${clean(t.state)}; ` +
          `řešitel: ${clean(t.assignee) || "nepřiřazen"}; aktualizace: ${clean(t.updated_at)}`,
          `  Důkaz: úroveň ${clean(t.evidence_level) || "none"}; ` +
          `výsledky: ${clean(t.result_message_ids) || "[]"}; ` +
          `kořenová zpráva: ${t.root_message_id ?? "neuvedena"}`,
          ...(clean(t.waiting_on) || clean(t.gate_owner) ||
              clean(t.blocked_reason)
            ? [`  Čekání: ${clean(t.waiting_on) || "neuvedeno"}; ` +
               `brána: ${clean(t.gate_owner) || "neuvedena"}; ` +
               `důvod: ${clean(t.blocked_reason) || "neuveden"}`] : []),
          "  Detail s důkazem po částech (načti přesně tuto adresu):",
          `  ${link(base, code, { cast: "ukol", id: t.id })}`,
        ] })].join("\n");
  }
  if (cast === "vysledky") {
    return [...header(base, code, invite, "Context Pack — výsledky"),
      ...paged({ base, code, cast, items: results(db), page,
        render: (r) => [
          `- ${clean(r.subject)} (ID: ${r.id})`,
          `  Od: ${clean(r.sender_actor)}; projekt: ${clean(r.product_id) || "neuveden"}; ` +
          `stav: ${clean(r.task_status || r.status)}; čas: ${clean(r.created_at)}`,
          "  Celý výsledek po částech (načti přesně tuto adresu):",
          `  ${link(base, code, { cast: "vysledek", id: r.id })}`,
        ] })].join("\n");
  }
  if (cast === "wiki") {
    return [...header(base, code, invite, "Context Pack — index Wiki"),
      ...paged({ base, code, cast, items: wikiArticles(db, invite), page,
        render: (a) => [
          `- ${clean(a.title)} — ${clean(a.project || a.category || "Wiki")}, ` +
          `verze ${a.version}, slug: ${clean(a.slug)}, aktualizace: ${clean(a.updatedAt)}`,
          "  Celý článek (načti přesně tuto adresu):",
          `  ${wikiLink(base, code, a.slug)}`,
        ] })].join("\n");
  }
  if (cast === "audit") {
    return [...header(base, code, invite, "Context Pack — audit"),
      ...paged({ base, code, cast, items: auditRows(db), page,
        render: (a) => [
          `- ${clean(a.created_at)} — ${clean(a.action)} (ID: ${a.id})`,
          `  Aktér: ${clean(a.actor) || "neuveden"}; projekt: ` +
          `${clean(a.product_id) || "neuveden"}; funkce: ${clean(a.feature_key) || "neuvedena"}`,
        ] })].join("\n");
  }
  if (cast === "ukol" || cast === "vysledek") {
    const id = params.get("id") || "";
    const offset = Math.max(0, Math.floor(Number(
      params.get("offset")) || 0));
    let title, meta, body;
    if (cast === "ukol") {
      const t = tableExists(db, "unified_tasks")
        ? db.prepare("SELECT * FROM unified_tasks WHERE id=?").get(id)
        : null;
      if (!t) return null;
      title = clean(t.title);
      meta = [`ID: ${clean(t.id)}`, `Projekt: ${clean(t.project)}`,
        `Stav: ${clean(t.state)}`, `Řešitel: ${clean(t.assignee)}`,
        `Úroveň důkazu: ${clean(t.evidence_level)}`,
        `Výsledky: ${clean(t.result_message_ids)}`,
        `Aktualizace: ${clean(t.updated_at)}`];
      body = exportSanitize(t.evidence || "");
    } else {
      const r = tableExists(db, "agent_messages")
        ? db.prepare(`SELECT * FROM agent_messages
            WHERE id=? AND msg_type='vysledek'`).get(Number(id))
        : null;
      if (!r) return null;
      title = clean(r.subject);
      meta = [`ID: ${r.id}`, `Od: ${clean(r.sender_actor)}`,
        `Projekt: ${clean(r.product_id)}`,
        `Stav: ${clean(r.task_status || r.status)}`,
        `Čas: ${clean(r.created_at)}`];
      body = exportSanitize(r.body || "");
    }
    const chunk = body.slice(offset, offset + EXPORT_TEXT_CHUNK);
    const next = offset + chunk.length < body.length
      ? offset + chunk.length : null;
    const lines = [...header(base, code, invite,
      `Context Pack — ${cast === "ukol" ? "úkol" : "výsledek"}`),
      `## ${title}`, ...meta.map((x) => `- ${x}`), "",
      `Text znaků celkem: ${body.length}, tato část od znaku ${offset}, ` +
      `délka části: ${chunk.length}. Nic není tiše oříznuté.`, "",
      chunk || "(bez textu důkazu/výsledku)", ""];
    if (next !== null) lines.push(
      "Další část textu (načti přesně tuto adresu):",
      link(base, code, { cast, id, offset: next }), "");
    if (offset > 0) lines.push(
      "Předchozí část textu (načti přesně tuto adresu):",
      link(base, code, { cast, id,
        offset: Math.max(0, offset - EXPORT_TEXT_CHUNK) }), "");
    lines.push("Zpět na přehled Context Packu:", link(base, code), "");
    return lines.join("\n");
  }
  return null;
}
