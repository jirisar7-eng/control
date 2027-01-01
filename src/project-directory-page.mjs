// Veřejná stránka rozcestníku /projekty a vkládací skript
// /projekty/embed.js (1.20.17). Stránka se vykresluje na serveru
// z databáze Controlu, takže nový projekt se objeví bez nového
// nasazení. Veškerý text od administrátora se escapuje. Embed je
// obecný pro libovolný web i budoucí portál: cíl, jazyk, kategorie
// i adresa API jdou přes data atributy a karty se staví jen přes
// DOM a textContent, nikdy přes innerHTML s daty.

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const BADGE_LABELS = {
  cs: { coming_soon: "Připravujeme", beta: "Beta", new: "Novinka" },
  sk: { coming_soon: "Pripravujeme", beta: "Beta", new: "Novinka" },
};

const TEXTS = {
  cs: {
    title: "Projekty Synthesis",
    heading: "Rozcestník projektů",
    intro: "Všechny projekty na jednom místě. Seznam se aktualizuje z administrace Synthesis Control — nový projekt se tu objeví sám, bez nového nasazení webu.",
    empty: "Zatím tu žádný veřejný projekt není.",
    open: "Otevřít",
    footer: "Synthesis Control · rozcestník se načítá z centrálního registru projektů.",
    paused: "Pozastavená",
    unavailable: "Tento projekt není dostupný.",
    groups: { tata: "Táta má právo",
      spolecny: "Společné projekty", sam: "Sam",
      ostatni: "Ostatní projekty" },
    sharedNote: "patří víc projektům",
    otherLang: "Slovenčina",
    otherHref: "/projekty?lang=sk",
  },
  sk: {
    title: "Projekty Synthesis",
    heading: "Rozcestník projektov",
    intro: "Všetky projekty na jednom mieste. Zoznam sa aktualizuje z administrácie Synthesis Control — nový projekt sa tu objaví sám, bez nového nasadenia webu.",
    empty: "Zatiaľ tu žiadny verejný projekt nie je.",
    open: "Otvoriť",
    footer: "Synthesis Control · rozcestník sa načítava z centrálneho registra projektov.",
    paused: "Pozastavená",
    unavailable: "Tento projekt nie je dostupný.",
    groups: { tata: "Táta má právo",
      spolecny: "Spoločné projekty", sam: "Sam",
      ostatni: "Ostatné projekty" },
    sharedNote: "patria viacerým projektom",
    otherLang: "Čeština",
    otherHref: "/projekty",
  },
};

export function projectDirectoryPageHtml({ cards, lang = "cs", version }) {
  const t = TEXTS[lang] ?? TEXTS.cs;
  const badges = BADGE_LABELS[lang] ?? BADGE_LABELS.cs;
  // Seskupení podle slugu karty (product_id ven nejde):
  // Táta samostatně, Sam jen jádro, společné projekty
  // (Kalendář, První pomoc, Piktos) zvlášť, ostatní samostatně.
  const SAM_SLUGS = ["bezpecne-se-samem",
    "matematika-se-samem", "cteni-se-samem", "samovy-minihry",
    "samuv-svet-kolem-nas"];
  const SHARED_SLUGS = ["rodinny-kalendar",
    "prvni-pomoc-se-samem", "piktos"];
  const groupOf = (card) =>
    card.slug === "tata-ma-pravo" ||
    card.slug === "tatova-cesta" ? "tata"
    : SHARED_SLUGS.includes(card.slug) ? "spolecny"
    : SAM_SLUGS.includes(card.slug) ||
      card.skupina === "sam" ? "sam" : "ostatni";
  const cardHtml = (card) => {
    const badge = card.badge && badges[card.badge]
      ? `<span class="badge">${escapeHtml(badges[card.badge])}</span>`
      : "";
    const category = card.category
      ? `<span class="cat">${escapeHtml(card.category)}</span>` : "";
    const icon = card.icon
      ? `<span class="icon" aria-hidden="true">${escapeHtml(card.icon)}</span>`
      : `<span class="icon" aria-hidden="true">◆</span>`;
    if (card.status === "paused" || card.visibility === "paused") {
      return `<button type="button" class="card paused" aria-disabled="true"
        data-unavailable="${escapeHtml(t.unavailable)}"
        onclick="alert(this.dataset.unavailable)">
      ${icon}
      <span class="body">
        <span class="top"><strong>${escapeHtml(card.name)}</strong><span class="badge pausedbadge">${escapeHtml(t.paused)}</span></span>
        ${card.description ? `<span class="desc">${escapeHtml(card.description)}</span>` : ""}
        <span class="meta">${category}<span>${escapeHtml(t.unavailable)}</span></span>
      </span>
    </button>`;
    }
    return `<a class="card" href="${escapeHtml(card.url)}" style="--accent:${escapeHtml(card.accent)}">
      ${icon}
      <span class="body">
        <span class="top"><strong>${escapeHtml(card.name)}</strong>${badge}</span>
        ${card.description ? `<span class="desc">${escapeHtml(card.description)}</span>` : ""}
        <span class="meta">${category}<span class="open">${escapeHtml(t.open)} →</span></span>
      </span>
    </a>`;
  };
  const cardsHtml = ["tata", "sam", "spolecny", "ostatni"]
    .map((g) => {
      const inGroup = cards.filter((c) => groupOf(c) === g);
      if (!inGroup.length) return "";
      const note = g === "spolecny"
        ? `<p class="intro">${escapeHtml(t.sharedNote)}</p>` : "";
      return `<section aria-label="${escapeHtml(t.groups[g])}">` +
        `<h2>${escapeHtml(t.groups[g])}</h2>${note}` +
        `<div class="grid">${inGroup.map(cardHtml).join("\n")}</div></section>`;
    }).join("\n");
  return `<!doctype html>
<html lang="${lang === "sk" ? "sk" : "cs"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtml(t.title)} — ${escapeHtml(t.heading)}</title>
<meta name="description" content="${escapeHtml(t.intro)}">
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
    background:#f4f7f4;color:#17251c;line-height:1.55}
  main{max-width:880px;margin:0 auto;padding:28px 18px 48px}
  header{display:flex;flex-wrap:wrap;gap:12px;align-items:start;justify-content:space-between}
  h1{font-size:clamp(1.7rem,6vw,2.4rem);line-height:1.15;margin:0 0 8px;letter-spacing:-.02em}
  .intro{color:#44564a;max-width:42rem;margin:0}
  .lang{flex:none;padding:10px 16px;border:1px solid #c9d6cc;border-radius:999px;
    background:#fff;color:#176b4d;font-weight:700;text-decoration:none;min-height:44px;
    display:inline-flex;align-items:center}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));
    gap:14px;margin-top:26px}
  .card{display:flex;gap:14px;align-items:flex-start;background:#fff;
    border:1px solid #dbe5dd;border-top:5px solid var(--accent,#176b4d);
    border-radius:16px;padding:18px;text-decoration:none;color:inherit;
    box-shadow:0 2px 10px rgba(23,37,28,.06);min-height:44px}
  .card:hover{border-color:var(--accent,#176b4d)}
  button.card{font:inherit;text-align:left;width:100%;cursor:not-allowed}
  .card.paused{filter:grayscale(1);opacity:.62;border-top-color:#9aa3ab}
  .pausedbadge{background:#eceff1;color:#455a64;border-color:#cfd8dc}
  .card:focus-visible{outline:3px solid var(--accent,#176b4d);outline-offset:2px}
  .icon{flex:none;width:52px;height:52px;border-radius:14px;display:grid;place-items:center;
    font-size:1.55rem;background:#eef5ef;border:1px solid #dbe5dd}
  .body{display:grid;gap:5px;min-width:0}
  .top{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .top strong{font-size:1.12rem;overflow-wrap:anywhere}
  .badge{background:#fff3d6;color:#7a5200;border:1px solid #e8cf8a;border-radius:999px;
    padding:1px 9px;font-size:.78rem;font-weight:750}
  .desc{color:#44564a;overflow-wrap:anywhere}
  .meta{display:flex;flex-wrap:wrap;gap:10px;align-items:center;color:#5b6f61;font-size:.9rem}
  .cat{font-weight:650}
  .open{color:var(--accent,#176b4d);font-weight:750}
  .empty{background:#fff;border:1px solid #dbe5dd;border-radius:16px;padding:22px;margin-top:26px}
  footer{color:#5b6f61;font-size:.9rem;margin-top:34px}
  @media (prefers-color-scheme:dark){
    body{background:#101713;color:#e8f0ea}
    .intro,.desc,.meta,footer{color:#a9bcb0}
    .card,.empty,.lang{background:#18211b;border-color:#2a3a2f;color:#e8f0ea}
    .icon{background:#1e2a22;border-color:#2a3a2f}
    .lang{color:#7fd6a8}
  }
</style>
</head>
<body>
<main>
  <header>
    <div>
      <h1>${escapeHtml(t.heading)}</h1>
      <p class="intro">${escapeHtml(t.intro)}</p>
    </div>
    <a class="lang" href="${escapeHtml(t.otherHref)}">${escapeHtml(t.otherLang)}</a>
  </header>
  ${cards.length ? cardsHtml
    : `<p class="empty">${escapeHtml(t.empty)}</p>`}
  <footer>${escapeHtml(t.footer)}${version ? ` · Control ${escapeHtml(version)}` : ""}</footer>
</main>
<p style="text-align:center;opacity:.45;font-size:12px;margin:26px 0 0">verejne/projekty</p></body>
</html>
`;
}

// Vkládací skript pro libovolný web (hlavní doména, budoucí
// portál, další weby). Příklad vložení je v administraci a
// nápovědě Controlu. Skript si adresu API odvodí z vlastní
// adresy, takže funguje i za reverzní proxy pod cestou;
// data-api ji umí přepsat, data-lang volí jazyk a data-category
// zužuje seznam na kategorii.
export function projectDirectoryEmbedScript() {
  return `// Synthesis Control — rozcestník projektů (embed).
// Karty se načítají z veřejného API Controlu a staví se jen
// přes DOM a textContent; data z API se nikdy nevkládají jako HTML.
(function () {
  "use strict";
  var script = document.currentScript;
  if (!script) return;
  var selector = script.getAttribute("data-synthesis-projects") ||
    "#synthesis-projekty";
  var lang = script.getAttribute("data-lang") === "sk" ? "sk" : "cs";
  var category = script.getAttribute("data-category") || "";
  var api = script.getAttribute("data-api") || "";
  if (!api) {
    try {
      var src = new URL(script.src, window.location.href);
      api = src.origin + src.pathname.replace(/\\/projekty\\/embed\\.js$/, "") +
        "/v1/public/projects";
    } catch (e) { return; }
  }
  var labels = lang === "sk"
    ? { coming_soon: "Pripravujeme", beta: "Beta", new: "Novinka",
        open: "Otvoriť", paused: "Pozastavená",
        unavailable: "Tento projekt nie je dostupný.",
        empty: "Zatiaľ tu žiadny verejný projekt nie je." }
    : { coming_soon: "Připravujeme", beta: "Beta", new: "Novinka",
        open: "Otevřít", paused: "Pozastavená",
        unavailable: "Tento projekt není dostupný.",
        empty: "Zatím tu žádný veřejný projekt není." };
  function safeHttps(value) {
    try {
      var parsed = new URL(String(value || ""));
      return parsed.protocol === "https:" && !parsed.username &&
        !parsed.password ? parsed.href : "";
    } catch (e) { return ""; }
  }
  function render(target, projects) {
    target.textContent = "";
    var style = document.createElement("style");
    style.textContent =
      ".syn-dir{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:14px}" +
      ".syn-dir-card{display:flex;gap:14px;align-items:flex-start;background:#fff;" +
      "border:1px solid #dbe5dd;border-top:5px solid var(--syn-accent,#176b4d);" +
      "border-radius:16px;padding:18px;text-decoration:none;color:#17251c;" +
      "font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;line-height:1.5}" +
      ".syn-dir-icon{flex:none;width:52px;height:52px;border-radius:14px;display:grid;" +
      "place-items:center;font-size:1.55rem;background:#eef5ef;border:1px solid #dbe5dd}" +
      ".syn-dir-body{display:grid;gap:5px;min-width:0}" +
      ".syn-dir-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center}" +
      ".syn-dir-name{font-size:1.12rem;overflow-wrap:anywhere}" +
      ".syn-dir-badge{background:#fff3d6;color:#7a5200;border:1px solid #e8cf8a;" +
      "border-radius:999px;padding:1px 9px;font-size:.78rem;font-weight:750}" +
      ".syn-dir-desc{color:#44564a;overflow-wrap:anywhere}" +
      ".syn-dir-meta{display:flex;flex-wrap:wrap;gap:10px;color:#5b6f61;font-size:.9rem}" +
      ".syn-dir-open{color:var(--syn-accent,#176b4d);font-weight:750}" +
      ".syn-dir-paused{filter:grayscale(1);opacity:.62;cursor:not-allowed;width:100%;text-align:left;font:inherit}";
    target.appendChild(style);
    if (!projects.length) {
      var empty = document.createElement("p");
      empty.textContent = labels.empty;
      target.appendChild(empty);
      return;
    }
    var grid = document.createElement("div");
    grid.className = "syn-dir";
    projects.forEach(function (project) {
      var paused = project && (project.status === "paused" ||
        project.visibility === "paused");
      var url = paused ? "" : safeHttps(project && project.url);
      if (!url && !paused) return;
      var card = document.createElement(paused ? "button" : "a");
      card.className = "syn-dir-card" + (paused ? " syn-dir-paused" : "");
      if (paused) {
        card.type = "button";
        card.setAttribute("aria-disabled", "true");
        card.addEventListener("click", function () {
          window.alert(labels.unavailable);
        });
      } else {
        card.href = url;
      }
      if (/^#[0-9a-fA-F]{6}$/.test(String(project.accent || ""))) {
        card.style.setProperty("--syn-accent", project.accent);
      }
      var icon = document.createElement("span");
      icon.className = "syn-dir-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = project.icon || "◆";
      card.appendChild(icon);
      var body = document.createElement("span");
      body.className = "syn-dir-body";
      var top = document.createElement("span");
      top.className = "syn-dir-top";
      var name = document.createElement("strong");
      name.className = "syn-dir-name";
      name.textContent = project.name || "";
      top.appendChild(name);
      if (paused) {
        var pbadge = document.createElement("span");
        pbadge.className = "syn-dir-badge";
        pbadge.textContent = labels.paused;
        top.appendChild(pbadge);
      } else if (project.badge && labels[project.badge]) {
        var badge = document.createElement("span");
        badge.className = "syn-dir-badge";
        badge.textContent = labels[project.badge];
        top.appendChild(badge);
      }
      body.appendChild(top);
      if (project.description) {
        var desc = document.createElement("span");
        desc.className = "syn-dir-desc";
        desc.textContent = project.description;
        body.appendChild(desc);
      }
      var meta = document.createElement("span");
      meta.className = "syn-dir-meta";
      if (project.category) {
        var cat = document.createElement("span");
        cat.textContent = project.category;
        meta.appendChild(cat);
      }
      var open = document.createElement("span");
      open.className = "syn-dir-open";
      open.textContent = paused ? labels.unavailable
        : labels.open + " →";
      meta.appendChild(open);
      body.appendChild(meta);
      card.appendChild(body);
      grid.appendChild(card);
    });
    target.appendChild(grid);
  }
  function start() {
    var target = document.querySelector(selector);
    if (!target) return;
    var url = api + (api.indexOf("?") >= 0 ? "&" : "?") +
      "lang=" + encodeURIComponent(lang) +
      (category ? "&category=" + encodeURIComponent(category) : "");
    fetch(url, { credentials: "omit", cache: "no-cache" })
      .then(function (res) {
        if (!res.ok) throw new Error("http_" + res.status);
        return res.json();
      })
      .then(function (data) {
        render(target, Array.isArray(data && data.projects)
          ? data.projects : []);
      })
      .catch(function () { render(target, []); });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
`;
}
