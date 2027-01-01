// Wiki pro externí AI pouhým načtením odkazu (Jiří
// 24. 12. 2026 22:11): ChatGPT/Gemini prohlížení neumí
// interaktivní přihlášení formulářem, proto odkaz s kódem
// pozvánky vrací prostý text/markdown bez JS, cookies
// i formulářů. Hledání, článek i zápis závěrů jdou přes
// GET odkazy; kód je jen v odkazech pro pozvanou AI,
// nikdy v auditu, logu ani článku. Přístup jen Wiki.
import { createHash, randomUUID } from "node:crypto";
import { wikiCategories, wikiComment, wikiGet,
  wikiInviteRoleInfo, wikiInviteShelfAllowed, wikiList, wikiListAll,
  wikiSecretFound, wikiShelfOf, wikiSlug,
  isPersonalWikiArticle } from "./wiki.mjs";

export const WIKI_TEXT_LIMITS = {
  titleChars: 200, bodyChars: 8_000, commentChars: 4_000,
  queryChars: 200, categoryChars: 80, results: 50,
};

const enc = encodeURIComponent;
const clean = (s, max) => String(s ?? "").trim().slice(0, max);

export function wikiTextBase(req) {
  const host = String(req?.headers?.host ?? "");
  const safeHost = /^[a-z0-9.-]+(:\d+)?$/i.test(host)
    ? host : "control.tatovacesta.cz";
  const protoHeader = String(
    req?.headers?.["x-forwarded-proto"] ?? "").split(",")[0].trim();
  const proto = protoHeader === "https" || protoHeader === "http"
    ? protoHeader
    : /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(safeHost)
      ? "http" : "https";
  return `${proto}://${safeHost}`;
}

const link = (base, path, code, extra = {}) => {
  const params = new URLSearchParams({ kod: code, ...extra });
  return `${base}${path}?${params.toString()}`;
};

// Textový most pro GPT (Jiří 27. 12. 2026 14:59:
// „Předtím mu to otevřít šlo jen neviděl všechno“):
// původní textová cesta nástroji ChatGPT funguje, HTML
// adresa ne. Proto každá další adresa je prostý text
// na vlastním řádku, vždy celá i s kódem, žádný
// markdown odkaz a žádná adresa bez kódu. Přehled,
// hledání i kategorie stránkují parametrem stranka.
export const WIKI_TEXT_PAGE_SIZE = 50;

const pageOf = (raw) => {
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) && n >= 1 ? n : 1;
};

function articleLines(base, code, articles) {
  if (!articles.length) return ["Žádný článek neodpovídá."];
  const lines = [];
  for (const a of articles) {
    lines.push(
      `- ${a.title} — ${a.project || a.category || "Wiki"}, ` +
      `verze ${a.version}, slug: ${a.slug}`);
    if (a.excerpt) {
      lines.push(`  ${a.excerpt.replace(/\s+/g, " ").slice(0, 200)}`);
    }
    lines.push("  Článek (načti přesně tuto adresu):");
    lines.push(`  ${link(base, "/wiki.txt", code,
      { slug: a.slug })}`);
  }
  return lines;
}

// Stránka výpisu + jasné adresy další/předchozí stránky
// v prostém textu. makeUrl(stranka) vrací celou adresu.
function pagedLines(base, code, all, page, makeUrl) {
  const pages = Math.max(1,
    Math.ceil(all.length / WIKI_TEXT_PAGE_SIZE));
  const current = Math.min(pageOf(page), pages);
  const slice = all.slice(
    (current - 1) * WIKI_TEXT_PAGE_SIZE,
    current * WIKI_TEXT_PAGE_SIZE);
  const lines = [
    `Stránka ${current} z ${pages}, článků celkem: ` +
    `${all.length}, na stránce: ${slice.length}.`,
    "",
    ...articleLines(base, code, slice),
    "",
  ];
  if (current < pages) {
    lines.push("Další stránka (načti přesně tuto adresu):",
      makeUrl(current + 1), "");
  }
  if (current > 1) {
    lines.push("Předchozí stránka (načti přesně tuto adresu):",
      makeUrl(current - 1), "");
  }
  lines.push(
    "Všechny stránky přehledu (každou načti zvlášť):");
  for (let p = 1; p <= pages; p += 1) {
    lines.push(`Stránka ${p}: ${makeUrl(p)}`);
  }
  return lines;
}

export function wikiTextHome(db, base, code, invite,
    page = 1) {
  const cats = wikiCategories(db);
  const lines = [
    "# Wiki — společná paměť Synthesis",
    "",
    `Jsi pozvaný uživatel/AI (${invite.label || "externí AI"}), ` +
    `role: ${wikiInviteRoleInfo(invite.role).label}. ` +
    "Tento odkaz tě pouští jen do Wiki, nikam jinam do Controlu. " +
    "Funguje pouhým načtením odkazu, bez přihlašování.",
    "Toto je textový most Wiki: každá další adresa je " +
    "prostý text na vlastním řádku a vždy obsahuje kód. " +
    "Načítej přesně ty adresy, nic neopisuj ani nezkracuj.",
    `Celkem článků ve Wiki: ${cats.total}. ` +
    (invite.expires_at
      ? `Platnost pozvánky do: ${invite.expires_at}.`
      : "Pozvánka nemá expiraci (platnost: nikdy)."),
    "",
    ...(wikiInviteRoleInfo(invite.role).write ? [
      "## MÁŠ PRÁVO ZAPISOVAT — žádný konektor nepotřebuješ",
      "",
      "Tvoje role je čtení a zápis. Zápis do Wiki uděláš " +
      "pouhým NAČTENÍM jednoho odkazu (GET), stejně jako " +
      "čtení. Nepotřebuješ žádný konektor, plugin, " +
      "přihlášení ani formulář. Když umíš načíst tento " +
      "odkaz, umíš i zapsat.",
      "",
      "Postup zápisu krok za krokem:",
      "1. Vezmi odkaz Zápis závěrů níže.",
      "2. Nahraď TITULEK nadpisem svého článku a " +
      "TEXT-ZAVERU textem článku. Obě hodnoty URL-kóduj " +
      "(mezery %20, nové řádky %0A, češtinu UTF-8).",
      "3. Takto upravený odkaz načti (otevři). Tím je " +
      "článek zapsaný; odpověď ti potvrdí slug a verzi.",
      "4. Ověř zpětným načtením odkazu článku z odpovědi.",
      "",
      `- Zápis závěrů: ${link(base, "/wiki.txt/zapsat", code,
        { titulek: "TITULEK", text: "TEXT-ZAVERU" })}`,
      "",
      "Netvrď, že nemáš zapisovací konektor — zápis je " +
      "právě tohle načtení odkazu. Když zápis selže, " +
      "uveď přesnou odpověď serveru.",
      "",
    ] : []),
    "## Pokyny pro externí AI",
    "- Čti články následováním odkazů níže; přihlašování ani formuláře nejsou potřeba.",
    "- Hledej odkazem Hledání: nahraď hodnotu parametru q hledaným textem (URL-kódovaným).",
    ...(wikiInviteRoleInfo(invite.role).write
      ? ["- Závěry zapiš zpět odkazem Zápis závěrů: vyplň titulek a text (URL-kódované), pak odkaz načti."]
      : ["- Tvoje role je jen ke čtení" +
         (wikiInviteRoleInfo(invite.role).comment
           ? " a komentování u článků." : ".")]),
    ...(wikiInviteRoleInfo(invite.role).comment
      ? ["- Komentář k článku zapíšeš odkazem u článku (parametr text)."]
      : []),
    "- Tajemství, kódy ani tokeny do Wiki nikdy nepiš. Kód z odkazu nikomu nepředávej.",
    "- Tvrzení bez důkazu označ jako neověřené; u závěrů uveď, z kterých článků vycházejí.",
    "",
    "## Hledání a zápis",
    "Hledání (nahraď HLEDANY-TEXT hledaným textem, URL-kódovaným):",
    link(base, "/wiki.txt", code, { q: "HLEDANY-TEXT" }),
    ...(wikiInviteRoleInfo(invite.role).write
      ? ["",
        `Zápis závěrů (nový článek, max ${WIKI_TEXT_LIMITS.bodyChars} znaků):`,
        link(base, "/wiki.txt/zapsat", code,
          { titulek: "TITULEK", text: "TEXT-ZAVERU" })]
      : []),
    "",
    "## Police a kategorie (všechny)",
  ];
  for (const [shelf, info] of Object.entries(cats.shelves)) {
    if (!info.count || !wikiInviteShelfAllowed(invite, shelf)) {
      continue;
    }
    lines.push(`### ${shelf} (${info.count} článků)`);
    for (const [category, count] of Object.entries(info.categories)) {
      lines.push(`- ${category} (${count} článků)`);
      lines.push("  Kategorie (načti přesně tuto adresu):");
      lines.push(`  ${link(base, "/wiki.txt/kategorie", code,
        { kategorie: category })}`);
    }
    lines.push("");
  }
  // Úplný přehled všech článků v povolených policích,
  // stránkovaný — GPT dřív viděl jen část (14:59).
  const all = wikiListAll(db, {}).articles
    .filter((a) => wikiInviteShelfAllowed(invite,
      wikiShelfOf(a).shelf));
  lines.push("## Všechny články (úplný přehled)",
    `Článků přístupných tvé roli: ${all.length} ` +
    `z celkem ${cats.total} ve Wiki.`, "",
    ...pagedLines(base, code, all, page,
      (p) => link(base, "/wiki.txt", code, { stranka: p })),
    "",
    "globalni/wiki-text");
  return lines.join("\n");
}

export function wikiTextSearch(db, base, code, query, invite,
    page = 1) {
  const q = clean(query, WIKI_TEXT_LIMITS.queryChars);
  const all = wikiListAll(db, { query: q }).articles
    .filter((a) => wikiInviteShelfAllowed(invite,
      wikiShelfOf(a).shelf));
  return [
    `# Hledání ve Wiki: ${q || "(bez dotazu)"}`,
    "",
    `Nalezeno článků: ${all.length}`,
    "",
    ...pagedLines(base, code, all, page,
      (p) => link(base, "/wiki.txt", code,
        { q, stranka: p })),
    "",
    "Zpět na přehled Wiki (načti přesně tuto adresu):",
    link(base, "/wiki.txt", code),
    "",
    "globalni/wiki-text-hledani",
  ].join("\n");
}

export function wikiTextCategory(db, base, code, category,
    invite, page = 1) {
  const cat = clean(category, WIKI_TEXT_LIMITS.categoryChars);
  const all = wikiListAll(db, { category: cat }).articles
    .filter((a) => wikiInviteShelfAllowed(invite,
      wikiShelfOf(a).shelf));
  return [
    `# Kategorie Wiki: ${cat}`,
    "",
    `Článků v kategorii: ${all.length}`,
    "",
    ...pagedLines(base, code, all, page,
      (p) => link(base, "/wiki.txt/kategorie", code,
        { kategorie: cat, stranka: p })),
    "",
    "Hledání (nahraď HLEDANY-TEXT):",
    link(base, "/wiki.txt", code, { q: "HLEDANY-TEXT" }),
    `Zpět na přehled Wiki: ${link(base, "/wiki.txt", code)}`,
    "",
    "globalni/wiki-text-kategorie",
  ].join("\n");
}

export function wikiTextArticle(db, base, code, slug, invite) {
  const a = wikiGet(db, slug);
  if (!a || !wikiInviteShelfAllowed(invite, wikiShelfOf(a).shelf)) {
    return null;
  }
  const lines = [
    `# ${a.title}`,
    "",
    `- Projekt: ${a.project || "—"}`,
    `- Kategorie: ${a.category || "—"}`,
    `- Verze: ${a.version}, upraveno: ${a.updatedAt}, autor: ${a.updatedBy || "—"}`,
    `- Původ: ${a.source || "—"}` +
      (a.sourceDate ? `, datum zdroje: ${a.sourceDate}` : "") +
      (a.sourceRef ? `, odkaz zdroje: ${a.sourceRef}` : ""),
    `- Štítky: ${(a.tags || []).join(", ") || "—"}`,
    "",
    a.body,
    "",
    "## Komentáře",
  ];
  if (a.comments?.length) {
    for (const c of a.comments) {
      lines.push(`- ${c.author} (${c.createdAt}): ${c.body}`);
    }
  } else lines.push("Žádné komentáře.");
  lines.push("");
  if (wikiInviteRoleInfo(invite?.role).comment) {
    lines.push(
      "Zapsat komentář k tomuto článku (nahraď TEXT, URL-kódovaný, " +
      `max ${WIKI_TEXT_LIMITS.commentChars} znaků):`,
      link(base, `/wiki.txt/komentar/${a.slug}`, code,
        { text: "TEXT" }));
  }
  lines.push(
    "",
    `Zpět na přehled Wiki: ${link(base, "/wiki.txt", code)}`,
    "",
    "globalni/wiki-text-clanek");
  return lines.join("\n");
}

function secretIn(code, ...texts) {
  return texts.some((t) => wikiSecretFound(t) ||
    (code && String(t).includes(code)) ||
    /\bwiki_[A-Za-z0-9_-]{20,}/.test(String(t)));
}

// Zápis závěrů přes GET: nový článek pod identitou pozvané
// externí AI. Existující článek se nikdy nepřepíše; stejný
// titulek+text je idempotentní (opakované načtení odkazu
// nevytvoří duplicitu ani novou verzi).
export function wikiTextWrite(db, code, invite, params) {
  if (!wikiInviteRoleInfo(invite?.role).write) {
    return { error: "role_jen_cteni" };
  }
  const title = clean(params.get("titulek") ?? params.get("title"),
    WIKI_TEXT_LIMITS.titleChars);
  const body = clean(params.get("text") ?? params.get("body"),
    WIKI_TEXT_LIMITS.bodyChars + 1);
  const category = clean(params.get("kategorie") ??
    "Externí AI – závěry", WIKI_TEXT_LIMITS.categoryChars) ||
    "Externí AI – závěry";
  if (!title || !body) return { error: "chybi_titulek_nebo_text" };
  if (body.length > WIKI_TEXT_LIMITS.bodyChars) {
    return { error: "text_prilis_dlouhy" };
  }
  if (secretIn(code, title, body, category)) {
    return { error: "tajemstvi_odmitnuto" };
  }
  if (isPersonalWikiArticle({ title, category,
      project: "Wiki" })) {
    return { error: "osobni_clanek_odmitnut" };
  }
  const author = `invite:${invite.label || invite.id}`;
  const baseSlug = wikiSlug("", title) || "zavery-externi-ai";
  const existing = db.prepare(
    "SELECT * FROM wiki_articles WHERE slug = ?").get(baseSlug);
  if (existing && existing.title === title &&
      existing.body === body) {
    return { slug: baseSlug, created: false, duplicate: true };
  }
  const slug = existing
    ? `${baseSlug}-${createHash("sha256")
        .update(`${author}\n${title}\n${body}`).digest("hex")
        .slice(0, 8)}`
    : baseSlug;
  const same = db.prepare(
    "SELECT slug FROM wiki_articles WHERE slug = ?").get(slug);
  if (same) return { slug, created: false, duplicate: true };
  const ts = new Date().toISOString();
  const source = `Pozvaná externí AI (${invite.label || "externí AI"})`;
  db.prepare(`INSERT INTO wiki_articles (slug, title, body,
    project, category, tags_json, source, source_ref,
    source_date, version, created_by, updated_by,
    created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(slug, title, body, "Wiki", category,
      JSON.stringify(["externi-ai", "zavery"]), source, "",
      ts.slice(0, 10), 1, author, author, ts, ts);
  db.prepare(`INSERT OR REPLACE INTO wiki_versions (slug,
    version, title, body, author, note, source, source_ref,
    source_date, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run(slug, 1, title, body, author,
      "Zápis závěrů externí AI přes odkaz", source, "",
      ts.slice(0, 10), ts);
  return { slug, created: true, duplicate: false };
}

export function wikiTextComment(db, code, invite, slug, params) {
  if (!wikiInviteRoleInfo(invite?.role).comment) {
    return { error: "role_bez_komentaru" };
  }
  const target = wikiGet(db, slug);
  if (!target || !wikiInviteShelfAllowed(invite,
      wikiShelfOf(target).shelf)) {
    return { error: "clanek_nenalezen" };
  }
  const text = clean(params.get("text") ?? params.get("body"),
    WIKI_TEXT_LIMITS.commentChars + 1);
  if (!text) return { error: "chybi_text" };
  if (text.length > WIKI_TEXT_LIMITS.commentChars) {
    return { error: "text_prilis_dlouhy" };
  }
  if (secretIn(code, text)) return { error: "tajemstvi_odmitnuto" };
  const author = `invite:${invite.label || invite.id}`;
  const dup = db.prepare(
    `SELECT id FROM wiki_comments WHERE slug=? AND author=?
     AND body=?`).get(slug, author, text);
  if (dup) return { id: dup.id, slug, duplicate: true };
  const comment = wikiComment(db, slug, text, author);
  return comment ? { ...comment, duplicate: false }
    : { error: "clanek_nenalezen" };
}

export const wikiTextId = () => randomUUID();

// ---- Wiki pro externí AI jako HTML se skutečnými odkazy
// (Jiří 27. 12. 2026 12:37 „To oprav teď hned“): externí
// AI (Gpt2) načetla hlavní Wiki (1 711 článků), ale její
// webové rozhraní odmítlo otevřít následné vyhledávací a
// článkové adresy z prostého markdownu — pokusy na server
// vůbec nedorazily (last_used_at pozvánky jen z načtení
// domova). Prohlížecí nástroje externích AI následují
// skutečné <a href> odkazy stránky, ne adresy opsané
// z textu s kódem. Proto /wiki?kod=… a podcesty vrací
// HTML s klikacími odkazy, formuláři hledání/zápisu a
// přímými odkazy na persony a pravidla agentů; markdown
// /wiki.txt zůstává pro textové čtení. Rozsah, police,
// role, platnost, odvolání i audit jsou stejné.
const escHtml = (s) => String(s ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function wikiHtmlPage(title, bodyHtml) {
  return `<!doctype html><html lang="cs"><head>` +
    `<meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="robots" content="noindex,nofollow">` +
    `<title>${escHtml(title)} | SYNTHESIS Wiki</title>` +
    `<style>body{font-family:system-ui,sans-serif;margin:0;` +
    `padding:20px;line-height:1.55;color:#17251d;background:#f4f7f5}` +
    `main{max-width:860px;margin:auto;background:#fff;` +
    `border-radius:16px;padding:22px}h1{font-size:1.5rem}` +
    `a{color:#0b6b3a}li{margin:.35rem 0}` +
    `input,textarea{width:100%;padding:10px;margin:6px 0;` +
    `box-sizing:border-box;border:1px solid #b9c8be;` +
    `border-radius:10px;font:inherit}` +
    `button{padding:10px 18px;border:0;border-radius:10px;` +
    `background:#0b6b3a;color:#fff;font-weight:700}` +
    `pre{white-space:pre-wrap;word-break:break-word;` +
    `font:inherit}.muted{color:#5a6b60}</style></head>` +
    `<body><main>${bodyHtml}` +
    `<p class="muted">globalni/wiki-html</p>` +
    `</main></body></html>`;
}

const htmlLink = (base, path, code, extra = {}) =>
  escHtml(link(base, path, code, extra));

function articleListHtml(base, code, articles) {
  if (!articles.length) return "<p>Žádný článek neodpovídá.</p>";
  return "<ul>" + articles.map((a) =>
    `<li><a href="${htmlLink(base, `/wiki/clanek/${a.slug}`, code)}">` +
    `${escHtml(a.title)}</a> — ` +
    `${escHtml(a.project || a.category || "Wiki")}, ` +
    `verze ${a.version}` +
    (a.excerpt
      ? `<br><span class="muted">${escHtml(
          a.excerpt.replace(/\s+/g, " ").slice(0, 200))}</span>`
      : "") + "</li>").join("") + "</ul>";
}

function searchFormHtml(base, code, q = "") {
  return `<form method="get" action="${escHtml(base)}/wiki/hledat">` +
    `<input type="hidden" name="kod" value="${escHtml(code)}">` +
    `<label>Hledat ve Wiki<input name="q" ` +
    `value="${escHtml(q)}" maxlength="${WIKI_TEXT_LIMITS.queryChars}">` +
    `</label><button type="submit">Hledat</button></form>`;
}

function writeFormHtml(base, code) {
  return `<form method="get" action="${escHtml(base)}/wiki/zapsat">` +
    `<input type="hidden" name="kod" value="${escHtml(code)}">` +
    `<label>Titulek nového článku<input name="titulek" ` +
    `maxlength="${WIKI_TEXT_LIMITS.titleChars}" required></label>` +
    `<label>Text závěrů (max ${WIKI_TEXT_LIMITS.bodyChars} znaků)` +
    `<textarea name="text" rows="8" required></textarea></label>` +
    `<button type="submit">Zapsat závěry do Wiki</button></form>`;
}

export function wikiHtmlHome(db, base, code, invite) {
  const info = wikiInviteRoleInfo(invite.role);
  const cats = wikiCategories(db);
  const allowed = (a) => wikiInviteShelfAllowed(invite,
    wikiShelfOf(a).shelf);
  const all = wikiList(db, { limit: 500 }).articles
    .filter(allowed);
  const persony = all.filter((a) =>
    wikiShelfOf(a).shelf === "PRAVIDLA A AGENTI" ||
    /persona|persony|pravidla agent/i.test(
      `${a.title} ${a.category}`)).slice(0, 50);
  const recent = all.slice(0, 20);
  let shelvesHtml = "";
  for (const [shelf, shelfInfo] of Object.entries(cats.shelves)) {
    if (!shelfInfo.count ||
        !wikiInviteShelfAllowed(invite, shelf)) continue;
    shelvesHtml += `<h3>${escHtml(shelf)} ` +
      `(${shelfInfo.count} článků)</h3><ul>` +
      Object.entries(shelfInfo.categories).map(
        ([category, count]) =>
          `<li><a href="${htmlLink(base, "/wiki/kategorie",
            code, { kategorie: category })}">` +
          `${escHtml(category)} (${count})</a></li>`).join("") +
      "</ul>";
  }
  return wikiHtmlPage("Wiki — společná paměť Synthesis",
    `<h1>Wiki — společná paměť Synthesis</h1>` +
    `<p>Jsi pozvaný uživatel/AI (${escHtml(
      invite.label || "externí AI")}), role: ` +
    `${escHtml(info.label)}. Tento odkaz tě pouští jen ` +
    `do Wiki, nikam jinam do Controlu. Články otevírej ` +
    `kliknutím na odkazy na této stránce; přihlašování ` +
    `ani konektor nepotřebuješ.</p>` +
    `<p>Celkem článků: ${cats.total}. ` +
    (invite.expires_at
      ? `Platnost pozvánky do: ${escHtml(invite.expires_at)}.`
      : "Pozvánka nemá expiraci (platnost: nikdy).") +
    `</p>` +
    `<h2>Hledání</h2>${searchFormHtml(base, code)}` +
    (persony.length
      ? `<h2>Persony a pravidla agentů</h2>` +
        articleListHtml(base, code, persony) : "") +
    (info.write
      ? `<h2>Zápis závěrů</h2><p>Máš právo zapisovat. ` +
        `Vyplň formulář a odešli ho, nebo načti odkaz ` +
        `zápisu s vyplněným titulkem a textem. Po zápisu ` +
        `ověř článek zpětným otevřením odkazu z odpovědi.</p>` +
        writeFormHtml(base, code) : "") +
    `<h2>Police a kategorie</h2>${shelvesHtml}` +
    `<h2>Naposledy upravené články</h2>` +
    articleListHtml(base, code, recent) +
    `<p class="muted">Tajemství, kódy ani tokeny do Wiki ` +
    `nikdy nepiš. Kód z odkazu nikomu nepředávej. ` +
    `Tvrzení bez důkazu označ jako neověřené.</p>`);
}

export function wikiHtmlSearch(db, base, code, query, invite) {
  const q = clean(query, WIKI_TEXT_LIMITS.queryChars);
  const all = wikiListAll(db, { query: q }).articles
    .filter((a) => wikiInviteShelfAllowed(invite,
      wikiShelfOf(a).shelf));
  const shown = all.slice(0, WIKI_TEXT_LIMITS.results);
  return wikiHtmlPage(`Hledání ve Wiki: ${q}`,
    `<h1>Hledání ve Wiki: ${escHtml(q || "(bez dotazu)")}</h1>` +
    searchFormHtml(base, code, q) +
    `<p>Nalezeno článků: ${all.length}` +
    (all.length > shown.length
      ? ` (ukazuji prvních ${shown.length})` : "") + `</p>` +
    articleListHtml(base, code, shown) +
    `<p><a href="${htmlLink(base, "/wiki", code)}">` +
    `Zpět na přehled Wiki</a></p>`);
}

export function wikiHtmlCategory(db, base, code, category,
    invite) {
  const cat = clean(category, WIKI_TEXT_LIMITS.categoryChars);
  const all = wikiListAll(db, { category: cat }).articles
    .filter((a) => wikiInviteShelfAllowed(invite,
      wikiShelfOf(a).shelf));
  const shown = all.slice(0, WIKI_TEXT_LIMITS.results);
  return wikiHtmlPage(`Kategorie Wiki: ${cat}`,
    `<h1>Kategorie Wiki: ${escHtml(cat)}</h1>` +
    `<p>Článků v kategorii: ${all.length}` +
    (all.length > shown.length
      ? ` (ukazuji prvních ${shown.length}; další najdeš ` +
        `hledáním)` : "") + `</p>` +
    articleListHtml(base, code, shown) +
    searchFormHtml(base, code) +
    `<p><a href="${htmlLink(base, "/wiki", code)}">` +
    `Zpět na přehled Wiki</a></p>`);
}

export function wikiHtmlArticle(db, base, code, slug, invite) {
  const a = wikiGet(db, slug);
  if (!a || !wikiInviteShelfAllowed(invite,
      wikiShelfOf(a).shelf)) return null;
  const info = wikiInviteRoleInfo(invite?.role);
  const comments = a.comments?.length
    ? "<ul>" + a.comments.map((c) =>
        `<li>${escHtml(c.author)} (${escHtml(c.createdAt)}): ` +
        `${escHtml(c.body)}</li>`).join("") + "</ul>"
    : "<p>Žádné komentáře.</p>";
  const commentForm = info.comment
    ? `<h2>Zapsat komentář</h2>` +
      `<form method="get" action="${escHtml(base)}` +
      `/wiki/komentar/${escHtml(a.slug)}">` +
      `<input type="hidden" name="kod" ` +
      `value="${escHtml(code)}">` +
      `<label>Text komentáře (max ` +
      `${WIKI_TEXT_LIMITS.commentChars} znaků)` +
      `<textarea name="text" rows="4" required></textarea>` +
      `</label><button type="submit">Zapsat komentář` +
      `</button></form>` : "";
  return wikiHtmlPage(a.title,
    `<h1>${escHtml(a.title)}</h1>` +
    `<p class="muted">Projekt: ${escHtml(a.project || "—")} · ` +
    `Kategorie: ${escHtml(a.category || "—")} · ` +
    `Verze: ${a.version}, upraveno: ${escHtml(a.updatedAt)}, ` +
    `autor: ${escHtml(a.updatedBy || "—")}<br>` +
    `Původ: ${escHtml(a.source || "—")}` +
    (a.sourceDate
      ? `, datum zdroje: ${escHtml(a.sourceDate)}` : "") +
    `<br>Štítky: ${escHtml((a.tags || []).join(", ") || "—")}</p>` +
    `<pre>${escHtml(a.body)}</pre>` +
    `<h2>Komentáře</h2>${comments}${commentForm}` +
    `<p><a href="${htmlLink(base, "/wiki", code)}">` +
    `Zpět na přehled Wiki</a></p>`);
}

export function wikiHtmlMessage(title, bodyHtml) {
  return wikiHtmlPage(title, `<h1>${escHtml(title)}</h1>` +
    bodyHtml);
}
