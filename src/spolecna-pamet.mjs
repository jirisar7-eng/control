// Společná paměť agentů Synthesis (ZADÁNÍ id 403, návrh id 386, UX id 405).
//
// Samostatný modul bez závislostí: články a rozhodnutí jako Wikipedie —
// odkazy [[Článek]], historie verzí, vyhledávání (i bez diakritiky),
// čitelné na mobilu. Úložiště je záměrně oddělené: modul drží data
// v paměti a umí serialize()/deserialize() do JSON, takže zapojení
// do Controlu (soubor na VPS / DB tabulka) udělá Sofie při nasazení
// bez změny logiky. Server musí vynucovat RBAC; funkce canWrite /
// canApprove jsou pomocné kontroly, ne náhrada serverové autorizace.
//
// Zásady z návrhu id 386:
// - NO EVIDENCE = NO CLAIM: schválené rozhodnutí se nepřepisuje,
//   jen nahrazuje novým (supersede), historie se nikdy nemaže.
// - Žádná tajemství ani osobní data v záznamech: zápis s podezřením
//   na tajemství se odmítne (assertNoSecrets).
// - Každá změna má auditní záznam (kdo, kdy, co, verze).

export const STATUSES = ["navrh", "schvaleno", "zruseno", "nahrazeno"];
export const KINDS = ["clanek", "rozhodnuti"];

const SECRET_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._-]{12,}/i,
  /\b(api[_-]?key|access[_-]?token|heslo|password|secret|token)\s*[:=]\s*\S{8,}/i,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bsk-[A-Za-z0-9]{20,}\b/,
];

export function assertNoSecrets(text, field = "text") {
  const value = String(text ?? "");
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(value)) {
      throw new Error(
        `Zápis odmítnut: pole ${field} vypadá jako tajemství. ` +
          "Tajemství do společné paměti nikdy nepatří.",
      );
    }
  }
}

export function fold(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

export function slugify(title) {
  const slug = fold(title)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  if (!slug) throw new Error("Název článku musí obsahovat písmena nebo čísla.");
  return slug;
}

export function extractLinks(body) {
  const links = [];
  const re = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  let m;
  while ((m = re.exec(String(body ?? ""))) !== null) {
    links.push({ target: m[1].trim(), slug: slugify(m[1].trim()), label: (m[2] ?? m[1]).trim() });
  }
  return links;
}

function esc(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function nowIso(clock) {
  return (clock ? clock() : new Date()).toISOString();
}

function requireActor(actor) {
  if (!actor || typeof actor !== "string") throw new Error("Chybí actor (kdo zápis dělá).");
  return actor;
}

export function createMemoryStore({ clock } = {}) {
  const articles = new Map(); // slug -> article
  const audit = [];
  let seq = 0;

  function log(action, slug, actor, version, note = "") {
    audit.push({ seq: ++seq, action, slug, actor, version, note, at: nowIso(clock) });
  }

  function snapshotVersion(article, actor, note) {
    article.history.push({
      version: article.version,
      title: article.title,
      body: article.body,
      status: article.status,
      tags: [...article.tags],
      authorActor: actor,
      note: note ?? "",
      at: nowIso(clock),
    });
  }

  function validateInput({ title, body, tags, evidenceRefs, sourceRef }) {
    if (!title?.trim()) throw new Error("Chybí title.");
    if (!body?.trim()) throw new Error("Chybí body.");
    assertNoSecrets(title, "title");
    assertNoSecrets(body, "body");
    for (const t of tags ?? []) assertNoSecrets(t, "tags");
    for (const e of evidenceRefs ?? []) assertNoSecrets(e, "evidenceRefs");
    if (sourceRef) assertNoSecrets(sourceRef, "sourceRef");
  }

  function createArticle(input) {
    const actor = requireActor(input.authorActor);
    validateInput(input);
    const kind = input.kind ?? "clanek";
    if (!KINDS.includes(kind)) throw new Error(`Neznámý kind: ${kind}`);
    const slug = input.slug ? slugify(input.slug) : slugify(input.title);
    if (articles.has(slug)) {
      throw new Error(`Článek ${slug} už existuje; uprav ho, nebo zvol jiný název.`);
    }
    const at = nowIso(clock);
    const article = {
      slug,
      title: input.title.trim(),
      body: input.body,
      kind,
      status: "navrh",
      projectId: input.projectId ?? null,
      tags: [...(input.tags ?? [])],
      authorActor: actor,
      approvedBy: null,
      approvedAt: null,
      supersedesSlug: input.supersedesSlug ?? null,
      supersededBySlug: null,
      sourceRef: input.sourceRef ?? null,
      evidenceRefs: [...(input.evidenceRefs ?? [])],
      version: 1,
      createdAt: at,
      updatedAt: at,
      history: [],
    };
    snapshotVersion(article, actor, input.note ?? "vytvořeno");
    articles.set(slug, article);
    log("create", slug, actor, 1, input.note ?? "");
    return structuredClone(article);
  }

  function getArticle(slug) {
    const article = articles.get(slugify(slug));
    return article ? structuredClone(article) : null;
  }

  function mustGet(slug) {
    const article = articles.get(slugify(slug));
    if (!article) throw new Error(`Článek ${slug} neexistuje.`);
    return article;
  }

  function updateArticle(slug, patch, actor, note = "") {
    requireActor(actor);
    const article = mustGet(slug);
    if (article.kind === "rozhodnuti" && article.status === "schvaleno") {
      throw new Error(
        "Schválené rozhodnutí se nepřepisuje; vytvoř nové přes supersedeArticle.",
      );
    }
    if (article.status === "nahrazeno" || article.status === "zruseno") {
      throw new Error(`Článek ve stavu ${article.status} už nelze upravovat.`);
    }
    const next = {
      title: patch.title ?? article.title,
      body: patch.body ?? article.body,
      tags: patch.tags ?? article.tags,
      evidenceRefs: patch.evidenceRefs ?? article.evidenceRefs,
      sourceRef: patch.sourceRef ?? article.sourceRef,
    };
    validateInput(next);
    Object.assign(article, next, {
      title: next.title.trim(),
      version: article.version + 1,
      updatedAt: nowIso(clock),
    });
    snapshotVersion(article, actor, note);
    log("update", article.slug, actor, article.version, note);
    return structuredClone(article);
  }

  // Schválení: canApprove dodá server podle RBAC (Sofie/Jiří, brány).
  function approveArticle(slug, actor, { canApprove = false } = {}) {
    requireActor(actor);
    if (!canApprove) throw new Error("Schválit smí jen Sofie/Jiří podle bran (canApprove).");
    const article = mustGet(slug);
    if (article.status !== "navrh") {
      throw new Error(`Schválit lze jen návrh, článek je ${article.status}.`);
    }
    article.status = "schvaleno";
    article.approvedBy = actor;
    article.approvedAt = nowIso(clock);
    article.version += 1;
    article.updatedAt = article.approvedAt;
    snapshotVersion(article, actor, "schváleno");
    log("approve", article.slug, actor, article.version);
    return structuredClone(article);
  }

  // Nahrazení: staré rozhodnutí zůstává čitelné, nové na něj odkazuje.
  function supersedeArticle(oldSlug, input) {
    const old = mustGet(oldSlug);
    if (old.status === "nahrazeno") throw new Error("Článek už byl nahrazen.");
    const created = createArticle({ ...input, supersedesSlug: old.slug });
    old.status = "nahrazeno";
    old.supersededBySlug = created.slug;
    old.version += 1;
    old.updatedAt = nowIso(clock);
    snapshotVersion(old, input.authorActor, `nahrazeno článkem ${created.slug}`);
    log("supersede", old.slug, input.authorActor, old.version, created.slug);
    return { old: structuredClone(old), created };
  }

  function cancelArticle(slug, actor, { canApprove = false } = {}) {
    requireActor(actor);
    if (!canApprove) throw new Error("Zrušit smí jen Sofie/Jiří podle bran (canApprove).");
    const article = mustGet(slug);
    article.status = "zruseno";
    article.version += 1;
    article.updatedAt = nowIso(clock);
    snapshotVersion(article, actor, "zrušeno");
    log("cancel", article.slug, actor, article.version);
    return structuredClone(article);
  }

  function search({ q = "", projectId, status, tag, kind } = {}) {
    const needle = fold(q).trim();
    const results = [];
    for (const article of articles.values()) {
      if (projectId !== undefined && article.projectId !== projectId && article.projectId !== null) continue;
      if (status && article.status !== status) continue;
      if (kind && article.kind !== kind) continue;
      if (tag && !article.tags.some((t) => fold(t) === fold(tag))) continue;
      let score = 0;
      if (needle) {
        if (fold(article.title).includes(needle)) score += 10;
        if (article.tags.some((t) => fold(t).includes(needle))) score += 5;
        if (fold(article.body).includes(needle)) score += 1;
        if (score === 0) continue;
      }
      results.push({ article: structuredClone(article), score });
    }
    return results
      .sort((a, b) => b.score - a.score || a.article.title.localeCompare(b.article.title, "cs"))
      .map((r) => r.article);
  }

  // Platná (schválená, nenahrazená) rozhodnutí pro projekt + společná.
  function validDecisions(projectId = null) {
    return search({ projectId, status: "schvaleno", kind: "rozhodnuti" });
  }

  function backlinks(slug) {
    const target = slugify(slug);
    return [...articles.values()]
      .filter((a) => a.slug !== target && extractLinks(a.body).some((l) => l.slug === target))
      .map((a) => structuredClone(a));
  }

  function brokenLinks() {
    const broken = [];
    for (const article of articles.values()) {
      for (const link of extractLinks(article.body)) {
        if (!articles.has(link.slug)) broken.push({ from: article.slug, ...link });
      }
    }
    return broken;
  }

  function history(slug) {
    return structuredClone(mustGet(slug).history);
  }

  function diffVersions(slug, fromVersion, toVersion) {
    const hist = mustGet(slug).history;
    const from = hist.find((h) => h.version === fromVersion);
    const to = hist.find((h) => h.version === toVersion);
    if (!from || !to) throw new Error("Verze v historii neexistuje.");
    const fromLines = new Set(from.body.split("\n"));
    const toLines = new Set(to.body.split("\n"));
    return {
      added: [...toLines].filter((l) => l && !fromLines.has(l)),
      removed: [...fromLines].filter((l) => l && !toLines.has(l)),
    };
  }

  function serialize() {
    return JSON.stringify({ articles: [...articles.values()], audit, seq });
  }

  function deserialize(json) {
    const data = JSON.parse(json);
    articles.clear();
    for (const article of data.articles ?? []) articles.set(article.slug, article);
    audit.length = 0;
    audit.push(...(data.audit ?? []));
    seq = data.seq ?? audit.length;
  }

  return {
    createArticle,
    getArticle,
    updateArticle,
    approveArticle,
    supersedeArticle,
    cancelArticle,
    search,
    validDecisions,
    backlinks,
    brokenLinks,
    history,
    diffVersions,
    serialize,
    deserialize,
    auditLog: () => structuredClone(audit),
    count: () => articles.size,
  };
}

// --- Wiki zobrazení (id 405: články, odkazy, historie, hledání, mobil) ---

function renderBodyHtml(body, basePath) {
  const paragraphs = String(body ?? "").split(/\n{2,}/);
  return paragraphs
    .map((p) => {
      const withLinks = esc(p).replace(
        /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
        (_m, target, label) =>
          `<a href="${basePath}/${slugify(target)}">${esc(label ?? target)}</a>`,
      );
      return `<p>${withLinks.replace(/\n/g, "<br>")}</p>`;
    })
    .join("\n");
}

const PAGE_STYLE =
  "body{font-family:system-ui,sans-serif;max-width:44rem;margin:0 auto;padding:1rem;line-height:1.55}" +
  "a{color:#0b57d0}input[type=search]{width:100%;padding:.6rem;font-size:1rem}" +
  ".meta{color:#555;font-size:.9rem}li{margin:.35rem 0}";

export function renderIndexHtml(store, { q = "", basePath = "/pamet" } = {}) {
  const items = store
    .search({ q })
    .map(
      (a) =>
        `<li><a href="${basePath}/${a.slug}">${esc(a.title)}</a> ` +
        `<span class="meta">${esc(a.kind)} · ${esc(a.status)} · v${a.version}` +
        `${a.projectId ? ` · ${esc(a.projectId)}` : ""}</span></li>`,
    )
    .join("\n");
  return (
    `<!doctype html><html lang="cs"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>Společná paměť Synthesis</title><style>${PAGE_STYLE}</style></head><body>` +
    `<h1>Společná paměť Synthesis</h1>` +
    `<form method="get" action="${basePath}"><input type="search" name="q" ` +
    `value="${esc(q)}" placeholder="Hledat v paměti…" aria-label="Hledat"></form>` +
    `<ul>${items || "<li>Nic nenalezeno.</li>"}</ul></body></html>`
  );
}

export function renderArticleHtml(store, slug, { basePath = "/pamet" } = {}) {
  const article = store.getArticle(slug);
  if (!article) return null;
  const backs = store
    .backlinks(slug)
    .map((a) => `<li><a href="${basePath}/${a.slug}">${esc(a.title)}</a></li>`)
    .join("\n");
  const hist = article.history
    .map(
      (h) =>
        `<li>v${h.version} · ${esc(h.at)} · ${esc(h.authorActor)} · ${esc(h.status)}` +
        `${h.note ? ` · ${esc(h.note)}` : ""}</li>`,
    )
    .join("\n");
  const replaced = article.supersededBySlug
    ? `<p><strong>Nahrazeno:</strong> <a href="${basePath}/${article.supersededBySlug}">` +
      `${esc(article.supersededBySlug)}</a></p>`
    : "";
  return (
    `<!doctype html><html lang="cs"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>${esc(article.title)} – Společná paměť</title><style>${PAGE_STYLE}</style></head><body>` +
    `<p><a href="${basePath}">← Společná paměť</a></p>` +
    `<h1>${esc(article.title)}</h1>` +
    `<p class="meta">${esc(article.kind)} · ${esc(article.status)} · verze ${article.version} · ` +
    `autor ${esc(article.authorActor)}${article.projectId ? ` · ${esc(article.projectId)}` : ""}` +
    `${article.tags.length ? ` · štítky: ${article.tags.map(esc).join(", ")}` : ""}</p>` +
    replaced +
    renderBodyHtml(article.body, basePath) +
    (backs ? `<h2>Odkazují sem</h2><ul>${backs}</ul>` : "") +
    `<h2>Historie verzí</h2><ul>${hist}</ul>` +
    `</body></html>`
  );
}
