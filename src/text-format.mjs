// Společné formátování (Klára, balíček 737, sloučeno do 1.20.67)
// textů v Synthesis Controlu (ZADÁNÍ id 737, 24. 12. 2026).
// Jedna funkce pro Wiki, schránku, zdrojové dokumenty, Ústavu, administraci
// projektů i ostatní texty. Navazuje na balíček 703 (schránka) a nahrazuje ho:
// formatMessageHtml je alias formatTextHtml, ať nevznikají kopie.
// Pravidla: markdown znaky se čtenáři nikdy neukážou, frontmatter a technická
// metadata patří jen do rozbalitelného detailu pro správce, vstup se escapuje.

function tfEsc(s) { return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

// --- Frontmatter -----------------------------------------------------------
// Začátek textu mezi řádky --- ... --- je technické metadata, ne obsah.
export function parseFrontmatter(text) {
  const src = String(text ?? "").replace(/\r\n?/g, "\n");
  const m = src.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { meta: {}, body: src };
  const meta = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^"|"$/g, "");
  }
  return { meta, body: src.slice(m[0].length) };
}

// --- Inline formát ---------------------------------------------------------
function tfInline(s) {
  let out = tfEsc(s);
  // Importované články (Notion) nesou syrové HTML: bezpečné inline značky
  // převést na formátování, ostatní značky odstranit a text zachovat celý.
  out = out.replace(/&lt;(\/?)(b|strong)&gt;/gi, "<$1strong>")
    .replace(/&lt;(\/?)(i|em)&gt;/gi, "<$1em>")
    .replace(/&lt;(\/?)code&gt;/gi, "<$1code>")
    .replace(/&lt;br\s*\/?&gt;/gi, "<br>")
    .replace(/&lt;\/?[a-zA-Z][^&]*?&gt;/g, "");
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  out = out.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g,
    function (m, pre, url) {
      var label = url.length > 48
        ? url.replace(/^https?:\/\//, "").split("/")[0] + "/…"
        : url;
      return pre + '<a href="' + url + '" target="_blank" ' +
        'rel="noopener noreferrer">' + label + "</a>";
    });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  return out;
}

function tfIsTableRow(l) { return /^\|.*\|\s*$/.test(l); }
function tfIsTableSep(l) { return /^\|?[\s:|-]+\|?\s*$/.test(l) && l.includes("-"); }
function tfSplitRow(l) { return l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()); }

// --- Hlavní formátovač -----------------------------------------------------
// Nadpisy, odstavce (zalomené řádky se spojí), odrážky, číslované seznamy,
// zaškrtávací položky, tabulky, citace, kód, oddělovač, klikací odkazy.
export function formatTextHtml(text) {
  const { body } = parseFrontmatter(text);
  const lines = body.split("\n");
  const html = [];
  let list = null; // 'ul' | 'ol'
  let para = [];
  const closeList = () => { if (list) { html.push(`</${list}>`); list = null; } };
  const flushPara = () => {
    if (para.length) { html.push(`<p>${tfInline(para.join(" "))}</p>`); para = []; }
  };
  const openList = (kind) => {
    flushPara();
    if (list !== kind) { closeList(); html.push(`<${kind}>`); list = kind; }
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();

    if (/^```/.test(line)) { // blok kódu
      flushPara(); closeList();
      const code = [];
      while (++i < lines.length && !/^```/.test(lines[i].trim())) code.push(lines[i]);
      html.push(`<pre><code>${tfEsc(code.join("\n"))}</code></pre>`);
      continue;
    }
    if (!line) { flushPara(); closeList(); continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) { flushPara(); closeList(); html.push("<hr>"); continue; }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flushPara(); closeList();
      const level = Math.min(heading[1].length + 1, 6); // h1 článku je titulek stránky
      html.push(`<h${level}>${tfInline(heading[2])}</h${level}>`);
      continue;
    }

    if (tfIsTableRow(line) && i + 1 < lines.length && tfIsTableSep(lines[i + 1].trim())) {
      flushPara(); closeList();
      const head = tfSplitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && tfIsTableRow(lines[i].trim())) rows.push(tfSplitRow(lines[i++]));
      i--;
      html.push('<div class="table-wrap"><table><thead><tr>'
        + head.map((c) => `<th>${tfInline(c)}</th>`).join("") + "</tr></thead><tbody>"
        + rows.map((r) => "<tr>" + r.map((c) => `<td>${tfInline(c)}</td>`).join("") + "</tr>").join("")
        + "</tbody></table></div>");
      continue;
    }

    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      flushPara(); closeList();
      const q = [quote[1]];
      while (i + 1 < lines.length && /^>/.test(lines[i + 1].trim()))
        q.push(lines[++i].trim().replace(/^>\s?/, ""));
      html.push(`<blockquote><p>${tfInline(q.join(" "))}</p></blockquote>`);
      continue;
    }

    const check = line.match(/^[-*]\s+\[( |x|X)\]\s+(.*)$/);
    if (check) {
      openList("ul");
      const done = check[1].toLowerCase() === "x";
      html.push(`<li class="check"><input type="checkbox" disabled${done ? " checked" : ""}> ${tfInline(check[2])}</li>`);
      continue;
    }
    const bullet = line.match(/^[-•*]\s+(.*)$/);
    if (bullet) { openList("ul"); html.push(`<li>${tfInline(bullet[1])}</li>`); continue; }
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (numbered) { openList("ol"); html.push(`<li>${tfInline(numbered[1])}</li>`); continue; }

    closeList();
    para.push(line);
  }
  flushPara(); closeList();
  return html.join("\n");
}

// Schránka používá tentýž formátovač (žádná druhá kopie).
export const formatMessageHtml = formatTextHtml;

// --- Článek Wiki / zdrojový dokument ---------------------------------------
// Čtenář vidí titulek, projekt, kategorii, verzi a zdroj lidsky;
// slug, notion_id, url a celý frontmatter jen v rozbalitelném detailu.
export function articleHtml(article) {
  const { meta, body } = parseFrontmatter(article.body ?? article.excerpt ?? "");
  const title = article.title || meta.titulek || "Bez názvu";
  const project = article.project || meta.projekt || "";
  const category = article.category || meta.police || "";
  const version = article.version ?? meta.verze;
  const source = article.source || "";
  const metaLine = [project, category, version ? `verze ${version}` : "", source ? `zdroj: ${source}` : ""]
    .filter(Boolean).map(tfEsc).join(" · ");
  const tech = { slug: article.slug || meta.slug, notion_id: meta.notion_id,
    url: meta.url, ...meta };
  const techRows = Object.entries(tech).filter(([, v]) => v)
    .map(([k, v]) => `<div><dt>${tfEsc(k)}</dt><dd>${tfEsc(v)}</dd></div>`).join("");
  return `<article class="text-body">
<h1>${tfEsc(title)}</h1>
${metaLine ? `<p class="article-meta">${metaLine}</p>` : ""}
${formatTextHtml(body)}
<details class="tech"><summary>Technické údaje pro správce</summary><dl>${techRows}</dl></details>
</article>`;
}

// --- Jména a stavy (z balíčku 703, beze změny chování) ----------------------
export const DISPLAY_NAMES = {
  "agent:sofie": "Sofie", sofie: "Sofie",
  "agent:druha-kolegyne-vsechny-projekty-muse": "Klára",
  "druha-kolegyne-vsechny-projekty-muse": "Klára",
  "agent:dobrovolnik-podpora-vsechny-projekty-muse": "Tomáš",
  "dobrovolnik-podpora-vsechny-projekty-muse": "Tomáš",
};
export function displayName(actor, fallbackName) {
  if (fallbackName && !/^(agent:|.*-muse$)/.test(fallbackName)) return fallbackName;
  if (!actor) return "—";
  if (DISPLAY_NAMES[actor]) return DISPLAY_NAMES[actor];
  const bare = String(actor).replace(/^agent:/, "");
  if (DISPLAY_NAMES[bare]) return DISPLAY_NAMES[bare];
  if (/-muse$/.test(bare) || bare.includes("-")) return "Kolega";
  return bare.charAt(0).toUpperCase() + bare.slice(1);
}
const STATE_LABELS = {
  novy: "NOVÝ", zadano: "ZADÁNO", doruceno: "DORUČENO", precteno: "PŘEČTENO",
  prijato: "PŘIJATO", pracuje: "PRACUJE NA TOM", ceka: "ČEKÁ", bloker: "BLOKÉR",
  hotovo: "HOTOVO", overeno: "OVĚŘENO", uzavreno: "UZAVŘENO", zruseno: "ZRUŠENO",
  answered: "ODPOVĚZENO", delivered: "DORUČENO", read: "PŘEČTENO", closed: "UZAVŘENO",
};
export function stateLabel(state) {
  return STATE_LABELS[String(state || "").toLowerCase()] || String(state || "—");
}
export function pageIdFooter(pageId) {
  return `<footer class="page-id" aria-hidden="true">${tfEsc(String(pageId))}</footer>`;
}

export const TEXT_FORMAT_CSS = '/* Společné formátování textů (id 737): řádkování a šířka čtení jako SiD,\n   mobil 390 px bez přetečení, dlouhé URL se zalomí. */\n.text-body { max-width: 72ch; margin: 0 auto; padding: 16px;\n  font-size: 17px; line-height: 1.65; overflow-wrap: anywhere; }\n.text-body h1 { font-size: 28px; line-height: 1.25; margin: 0 0 8px; }\n.text-body h2 { font-size: 22px; margin: 28px 0 10px; }\n.text-body h3 { font-size: 19px; margin: 24px 0 8px; }\n.text-body h4, .text-body h5, .text-body h6 { font-size: 17px; margin: 20px 0 8px; }\n.text-body p { margin: 0 0 14px; }\n.text-body ul, .text-body ol { margin: 0 0 14px; padding-left: 26px; }\n.text-body li { margin: 6px 0; }\n.text-body li.check { list-style: none; margin-left: -26px; }\n.text-body li.check input { width: 20px; height: 20px; vertical-align: -4px; margin-right: 8px; }\n.text-body blockquote { margin: 0 0 14px; padding: 4px 16px;\n  border-left: 4px solid #c9c9c9; color: #444; }\n.text-body pre { overflow-x: auto; padding: 12px; background: #f4f4f4;\n  border-radius: 8px; font-size: 14px; line-height: 1.5; }\n.text-body code { overflow-wrap: anywhere; }\n.text-body hr { border: 0; border-top: 1px solid #ddd; margin: 24px 0; }\n.text-body a { overflow-wrap: anywhere; }\n.article-meta { color: #555; font-size: 15px; margin-bottom: 20px; }\n.table-wrap { overflow-x: auto; margin: 0 0 16px; }\n.text-body table { border-collapse: collapse; min-width: 100%; font-size: 15px; }\n.text-body th, .text-body td { border: 1px solid #ddd; padding: 8px 10px;\n  text-align: left; vertical-align: top; }\n.text-body th { background: #f4f4f4; }\ndetails.tech { margin-top: 32px; font-size: 14px; color: #555; }\ndetails.tech summary { cursor: pointer; min-height: 44px; }\ndetails.tech dl div { display: flex; gap: 12px; padding: 4px 0; }\ndetails.tech dt { font-weight: 600; min-width: 110px; }\ndetails.tech dd { margin: 0; overflow-wrap: anywhere; }\n.page-id { text-align: center; font-size: 11px; color: #bbb; padding: 12px; }\n@media (max-width: 480px) {\n  .text-body { padding: 14px; font-size: 16px; }\n  .text-body h1 { font-size: 24px; }\n}\n';
// Tentýž kód pro klienta administrace a Wiki stránky:
// žádná druhá kopie formátovače.
export const TEXT_FORMAT_CLIENT_JS = [
  tfEsc, parseFrontmatter, tfInline, tfIsTableRow,
  tfIsTableSep, tfSplitRow, formatTextHtml, articleHtml,
].map((f) => f.toString()).join("\n");
