// Sjednocený editor obsahu a knihovna médií (Jiří 15. 12. 2026
// 17:45): všechny tři administrace (web, aplikace, Synthesis
// Control) jsou jeden systém propracovaný jako WordPress —
// editor obsahu, média, kategorie/štítky, plánování, revize,
// náhled, role a oprávnění, dashboard. Bez pluginů, bezpečnost
// a nejmenší přístup. Tenhle skript je sdílený pracovní plochou
// dobrovolníka (aplikace + web podle oprávnění, API ws) a
// administrací webu (jen kanál web, API wa); oprávnění, zákaz
// vlastního schválení i kanál vynucuje backend při každé akci,
// UI jen skrývá, na co uživatel nemá oprávnění. Náhled i texty
// se vkládají přes textContent (žádné innerHTML z obsahu).
//
// Kontrakt backendu: content má category, tags[], excerpt,
// scheduledAt, featuredMediaId; PATCH content/:id upraví
// koncept/zamítnutý obsah (autor nebo schvalovatel kanálu);
// GET content/:id/revisions a /preview; média GET/POST media
// {channel, mime, dataBase64, fileName, alt} (obrázek max 2 MB,
// PNG/JPEG/WebP/GIF), veřejné GET /api/content/media/:id.
export function cmsScript(apiFn) {
  return `
var CONTENT_KIND = { article: "Článek", news: "Novinka", poll: "Anketa", page: "Stránka webu" };
var CONTENT_CHANNEL = { web: "Web", app: "Aplikace" };
var CONTENT_STATUS = { draft: "koncept", in_review: "čeká na schválení", published: "publikováno", rejected: "zamítnuto", archived: "archivováno" };
var CMS_MEDIA_MIMES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
var CMS_MEDIA_MAX = 2 * 1024 * 1024;
var cmsCfg = null;
var cmsItems = [];
var cmsMediaCache = [];
var cmsFilter = { q: "", status: "", category: "" };

function cmsApi(path, options) { return ${apiFn}(path, options); }
function cmsStatusLabel(i) {
  if (i.status === "published" && i.publishedAt && new Date(i.publishedAt) > new Date()) {
    return "naplánováno na " + fmtDate(i.publishedAt);
  }
  return CONTENT_STATUS[i.status] || i.status;
}
function cmsParseTags(text) {
  var seen = {}, out = [];
  String(text || "").split(",").forEach(function (t) {
    t = t.trim().slice(0, 40);
    if (t && !seen[t]) { seen[t] = 1; out.push(t); }
  });
  return out.slice(0, 12);
}
function cmsLocalInputValue(iso) {
  if (!iso) return "";
  var d = new Date(iso);
  if (isNaN(d)) return "";
  function p(n) { return (n < 10 ? "0" : "") + n; }
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) +
    "T" + p(d.getHours()) + ":" + p(d.getMinutes());
}
function cmsField(labelText, input) {
  var wrap = el("div", null, "field");
  var label = el("label", labelText);
  if (input.id) label.htmlFor = input.id;
  wrap.appendChild(label); wrap.appendChild(input);
  return wrap;
}
function cmsTextInput(id, placeholder, maxLength, value) {
  var input = document.createElement("input");
  input.id = id; input.placeholder = placeholder; input.maxLength = maxLength;
  input.style.width = "100%"; input.value = value || "";
  input.setAttribute("aria-label", placeholder);
  return input;
}
// Kategorie, štítky, perex a plánování — společné pro založení
// i úpravu konceptu (jako WordPress: kategorie/štítky/perex/
// plánování publikace).
function cmsMetaFields(prefix, item) {
  item = item || {};
  var box = el("div");
  var category = cmsTextInput(prefix + "Category", "Kategorie (např. Novinky, Bezpečnost)", 80, item.category || "");
  var tags = cmsTextInput(prefix + "Tags", "Štítky oddělené čárkou (nejvýš 12)", 400,
    Array.isArray(item.tags) ? item.tags.join(", ") : "");
  var excerpt = document.createElement("textarea");
  excerpt.id = prefix + "Excerpt"; excerpt.rows = 2; excerpt.maxLength = 500;
  excerpt.placeholder = "Perex — krátké shrnutí pro výpisy (nejvýš 500 znaků)";
  excerpt.setAttribute("aria-label", "Perex");
  excerpt.value = item.excerpt || "";
  var scheduled = document.createElement("input");
  scheduled.id = prefix + "Scheduled"; scheduled.type = "datetime-local";
  scheduled.value = cmsLocalInputValue(item.scheduledAt);
  scheduled.setAttribute("aria-label", "Plánování publikace");
  box.appendChild(cmsField("Kategorie", category));
  box.appendChild(cmsField("Štítky", tags));
  box.appendChild(cmsField("Perex", excerpt));
  box.appendChild(cmsField("Plánování publikace (prázdné = bez plánování; po schválení se publikuje v naplánovaný čas)", scheduled));
  return {
    node: box,
    read: function () {
      return {
        category: category.value.trim(),
        tags: cmsParseTags(tags.value),
        excerpt: excerpt.value.trim(),
        scheduledAt: scheduled.value ? new Date(scheduled.value).toISOString() : null
      };
    }
  };
}
function cmsRefreshFeatured() {
  var select = document.getElementById("cmsFeatured");
  var channel = document.getElementById("cmsChannel");
  if (!select) return;
  var current = select.value;
  select.textContent = "";
  var none = el("option", "— bez náhledového obrázku —"); none.value = ""; select.appendChild(none);
  cmsMediaCache.filter(function (m) { return !channel || m.channel === channel.value; })
    .forEach(function (m) {
      var o = el("option", (m.alt || m.fileName || ("Obrázek " + m.id)) + " (#" + m.id + ")");
      o.value = String(m.id); select.appendChild(o);
    });
  select.value = current;
}
function cmsRenderCreate() {
  var box = document.getElementById(cmsCfg.createId);
  box.textContent = "";
  if (!cmsCfg.writable.length) return;
  box.appendChild(el("h3", cmsCfg.fixedChannel ? "Nový koncept pro web" : "Nový koncept"));
  var row = el("div", null, "row");
  var kind = document.createElement("select"); kind.id = "cmsKind";
  kind.setAttribute("aria-label", "Druh obsahu");
  cmsCfg.kinds.forEach(function (k) { var o = el("option", CONTENT_KIND[k]); o.value = k; kind.appendChild(o); });
  row.appendChild(kind);
  var channel = document.createElement("select"); channel.id = "cmsChannel";
  channel.setAttribute("aria-label", "Kanál obsahu");
  cmsCfg.writable.forEach(function (c) { var o = el("option", CONTENT_CHANNEL[c]); o.value = c; channel.appendChild(o); });
  if (cmsCfg.fixedChannel) {
    channel.value = cmsCfg.fixedChannel; channel.hidden = true;
    row.appendChild(el("span", "Kanál: Web", "role-badge"));
  }
  row.appendChild(channel);
  var title = cmsTextInput("cmsTitle", "Nadpis (3–200 znaků)", 200, "");
  var body = document.createElement("textarea");
  body.id = "cmsBody"; body.rows = 6; body.maxLength = 20000;
  body.dataset.cmsBody = "1";
  body.placeholder = "Text článku/novinky/ankety/stránky (bez osobních údajů)…";
  body.setAttribute("aria-label", "Text obsahu");
  var poll = document.createElement("textarea");
  poll.id = "cmsPoll"; poll.rows = 4;
  poll.placeholder = "Možnosti ankety, každá na vlastní řádek (aspoň 2, nejvýš 8)";
  poll.setAttribute("aria-label", "Možnosti ankety, každá na vlastní řádek");
  poll.hidden = true;
  kind.addEventListener("change", function () { poll.hidden = kind.value !== "poll"; });
  var meta = cmsMetaFields("cms", null);
  var featured = document.createElement("select"); featured.id = "cmsFeatured";
  featured.setAttribute("aria-label", "Náhledový obrázek z knihovny médií");
  channel.addEventListener("change", cmsRefreshFeatured);
  var create = el("button", "Uložit koncept", "primary"); create.type = "button";
  create.addEventListener("click", function () {
    if (kind.value === "page" && channel.value !== "web") {
      setMsg("Stránky patří jen na web; v aplikaci použijte článek nebo novinku.", "err"); return;
    }
    var payload = Object.assign({
      kind: kind.value, channel: channel.value,
      title: title.value.trim(), body: body.value.trim()
    }, meta.read());
    if (featured.value) payload.featuredMediaId = Number(featured.value);
    if (kind.value === "poll") {
      payload.pollOptions = poll.value.split("\\n").map(function (s) { return s.trim(); }).filter(Boolean);
    }
    create.disabled = true;
    cmsApi("content", { method: "POST", body: JSON.stringify(payload) })
      .then(function () {
        setMsg("Koncept uložen. Ke schválení ho odešlete tlačítkem Odeslat ke schválení.", "ok");
        cmsRenderCreate(); cmsRefreshFeatured(); cmsReloadList();
      })
      .catch(function (e) { setMsg("Chyba: " + e.message, "err"); create.disabled = false; });
  });
  var btnRow = el("div", null, "row"); btnRow.appendChild(create);
  box.appendChild(row);
  box.appendChild(cmsField("Nadpis", title));
  box.appendChild(cmsField("Text", body));
  box.appendChild(poll);
  box.appendChild(meta.node);
  box.appendChild(cmsField("Náhledový obrázek (z knihovny médií)", featured));
  box.appendChild(btnRow);
  cmsRefreshFeatured();
}
function cmsEditForm(item, host) {
  host.textContent = "";
  host.appendChild(el("h3", "Upravit koncept"));
  var title = cmsTextInput("cmsEditTitle" + item.id, "Nadpis (3–200 znaků)", 200, item.title || "");
  var body = document.createElement("textarea");
  body.rows = 6; body.maxLength = 20000; body.dataset.cmsBody = "1";
  body.value = item.body || "";
  body.setAttribute("aria-label", "Text obsahu");
  var meta = cmsMetaFields("cmsEdit" + item.id, item);
  host.appendChild(cmsField("Nadpis", title));
  host.appendChild(cmsField("Text", body));
  if (item.kind === "poll") {
    host.appendChild(el("p", "Možnosti ankety se úpravou nemění.", "muted"));
  }
  host.appendChild(meta.node);
  var row = el("div", null, "row");
  var save = el("button", "Uložit úpravu", "primary"); save.type = "button";
  save.addEventListener("click", function () {
    var payload = Object.assign({ title: title.value.trim(), body: body.value.trim() }, meta.read());
    save.disabled = true;
    cmsApi("content/" + item.id, { method: "PATCH", body: JSON.stringify(payload) })
      .then(function () { setMsg("Koncept upraven; změna je v historii revizí.", "ok"); cmsReloadList(); })
      .catch(function (e) { setMsg("Chyba: " + e.message, "err"); save.disabled = false; });
  });
  var cancel = el("button", "Zrušit úpravu"); cancel.type = "button";
  cancel.addEventListener("click", function () { host.textContent = ""; });
  row.appendChild(save); row.appendChild(cancel);
  host.appendChild(row);
}
function cmsPreview(item, host) {
  host.textContent = "";
  host.appendChild(el("p", "Načítám náhled…", "muted"));
  cmsApi("content/" + item.id + "/preview").then(function (data) {
    var p = data.preview || data.content || item;
    host.textContent = "";
    var box = el("div", null, "cms-preview");
    box.appendChild(el("div", "Náhled — takto obsah uvidí čtenáři po publikaci", "meta"));
    box.appendChild(el("h3", p.title));
    var metaLine = [CONTENT_KIND[p.kind] || p.kind, CONTENT_CHANNEL[p.channel] || p.channel,
      cmsStatusLabel(p)];
    if (p.category) metaLine.push("kategorie " + p.category);
    if (Array.isArray(p.tags) && p.tags.length) metaLine.push("štítky: " + p.tags.join(", "));
    if (p.scheduledAt) metaLine.push("naplánováno " + fmtDate(p.scheduledAt));
    box.appendChild(el("div", metaLine.join(" · "), "muted"));
    if (p.excerpt) box.appendChild(el("p", p.excerpt));
    if (p.featuredMediaId) {
      var featuredMedia = cmsMediaCache.filter(function (m) {
        return Number(m.id) === Number(p.featuredMediaId);
      })[0] || { id: p.featuredMediaId, alt: "Náhledový obrázek obsahu" };
      var featuredThumb = cmsMediaThumb(featuredMedia);
      if (featuredThumb) box.appendChild(featuredThumb);
      box.appendChild(el("p", "Náhledový obrázek: médium #" + p.featuredMediaId +
        " (/api/content/media/" + p.featuredMediaId + ")", "muted"));
    }
    var text = el("div", p.body || "", "msg");
    box.appendChild(text);
    var opts = Array.isArray(p.pollOptions) ? p.pollOptions : [];
    if (opts.length) {
      var ul = el("ul", null, "audit");
      opts.forEach(function (o) { ul.appendChild(el("li", String(o))); });
      box.appendChild(ul);
    }
    host.appendChild(box);
  }).catch(function (e) { host.textContent = ""; setMsg("Náhled se nepodařilo načíst: " + e.message, "err"); });
}
function cmsRevisions(item, host) {
  host.textContent = "";
  host.appendChild(el("p", "Načítám historii revizí…", "muted"));
  cmsApi("content/" + item.id + "/revisions").then(function (data) {
    host.textContent = "";
    host.appendChild(el("h3", "Historie revizí"));
    var revisions = data.revisions || [];
    if (!revisions.length) host.appendChild(el("p", "Zatím žádná revize.", "muted"));
    var ul = el("ul", null, "audit");
    revisions.forEach(function (r) {
      ul.appendChild(el("li", fmtDate(r.createdAt) + " · " +
        (ROLE_LABEL[r.editorRole] || r.editorRole || "—") + " · " +
        (CONTENT_STATUS[r.status] || r.status) + " · " + r.title));
    });
    host.appendChild(ul);
  }).catch(function (e) { host.textContent = ""; setMsg("Revize se nepodařilo načíst: " + e.message, "err"); });
}
function cmsCard(i) {
  var card = el("div", null, "vol-card");
  card.appendChild(el("div", i.title));
  var mine = i.authorId != null && i.authorId === myId();
  var meta = [(CONTENT_KIND[i.kind] || i.kind), (CONTENT_CHANNEL[i.channel] || i.channel),
    cmsStatusLabel(i),
    "autor " + (mine ? "já" : (ROLE_LABEL[i.authorRole] || i.authorRole || "—")),
    fmtDate(i.createdAt)];
  if (i.category) meta.push("kategorie " + i.category);
  if (Array.isArray(i.tags) && i.tags.length) meta.push("štítky: " + i.tags.join(", "));
  if (i.scheduledAt && i.status !== "published") meta.push("naplánováno " + fmtDate(i.scheduledAt));
  if (i.publishedAt && i.status === "published" && new Date(i.publishedAt) <= new Date()) {
    meta.push("publikováno " + fmtDate(i.publishedAt));
  }
  card.appendChild(el("div", meta.join(" · "), "muted"));
  if (i.excerpt) card.appendChild(el("div", i.excerpt, "muted"));
  if (i.body) card.appendChild(el("div", i.body));
  var opts = Array.isArray(i.pollOptions) ? i.pollOptions : [];
  if (opts.length) {
    var ul = el("ul", null, "audit");
    opts.forEach(function (o) { ul.appendChild(el("li", String(o))); });
    card.appendChild(ul);
  }
  if (i.status === "rejected" && i.decisionReason) {
    card.appendChild(el("div", "Důvod zamítnutí: " + i.decisionReason, "warn"));
  }
  var detail = el("div");
  var row = el("div", null, "row");
  var canPublish = has(i.channel + ".content.publish");
  if ((i.status === "draft" || i.status === "rejected") && (mine || canPublish)) {
    var submit = el("button", "Odeslat ke schválení", "primary"); submit.type = "button";
    submit.addEventListener("click", function () {
      cmsApi("content/" + i.id + "/submit", { method: "POST", body: "{}" })
        .then(function () { setMsg("Obsah odeslán ke schválení.", "ok"); cmsReloadList(); })
        .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
    });
    row.appendChild(submit);
  }
  if ((mine || canPublish) && (i.status === "draft" || i.status === "rejected" || canPublish)) {
    var edit = el("button", "Upravit"); edit.type = "button";
    edit.addEventListener("click", function () { cmsEditForm(i, detail); });
    row.appendChild(edit);
  }
  if (has("content.read")) {
    var preview = el("button", "Náhled"); preview.type = "button";
    preview.addEventListener("click", function () { cmsPreview(i, detail); });
    row.appendChild(preview);
    var revisions = el("button", "Historie revizí"); revisions.type = "button";
    revisions.addEventListener("click", function () { cmsRevisions(i, detail); });
    row.appendChild(revisions);
  }
  if (i.status === "in_review" && canPublish) {
    if (mine) {
      row.appendChild(el("span", "Vlastní obsah si schválit nemůžete; schvaluje jiný editor/admin.", "muted"));
    } else {
      [["publish", "Publikovat", "primary"], ["reject", "Zamítnout", "danger"]].forEach(function (pair) {
        var b = el("button", pair[1], pair[2]); b.type = "button";
        b.addEventListener("click", function () {
          var payload = {};
          if (pair[0] === "reject") {
            var reason = window.prompt("Důvod zamítnutí pro autora:", "");
            if (!reason) return;
            payload = { reason: reason };
          }
          cmsApi("content/" + i.id + "/" + pair[0], { method: "POST", body: JSON.stringify(payload) })
            .then(function () {
              setMsg(pair[0] === "publish"
                ? (i.scheduledAt && new Date(i.scheduledAt) > new Date()
                    ? "Obsah schválen a naplánován na " + fmtDate(i.scheduledAt) + "."
                    : "Obsah publikován.")
                : "Obsah zamítnut.", "ok");
              cmsReloadList();
            })
            .catch(function (e) { setMsg("Chyba: " + e.message, "err"); });
        });
        row.appendChild(b);
      });
    }
  }
  if (row.children.length) card.appendChild(row);
  card.appendChild(detail);
  return card;
}
function cmsRenderList() {
  var box = document.getElementById(cmsCfg.listId);
  box.textContent = "";
  var categories = [];
  cmsItems.forEach(function (i) {
    if (i.category && categories.indexOf(i.category) < 0) categories.push(i.category);
  });
  var filterRow = el("div", null, "row");
  var search = document.createElement("input");
  search.type = "search"; search.placeholder = "Hledat v obsahu…";
  search.setAttribute("aria-label", "Hledat v obsahu");
  search.value = cmsFilter.q;
  search.addEventListener("input", function () { cmsFilter.q = search.value; cmsRenderItems(); });
  var status = document.createElement("select");
  status.setAttribute("aria-label", "Filtr podle stavu");
  [["", "Všechny stavy"], ["draft", "Koncepty"], ["in_review", "Čeká na schválení"],
   ["published", "Publikováno"], ["rejected", "Zamítnuto"], ["archived", "Archivováno"]]
    .forEach(function (pair) {
      var o = el("option", pair[1]); o.value = pair[0];
      if (cmsFilter.status === pair[0]) o.selected = true;
      status.appendChild(o);
    });
  status.addEventListener("change", function () { cmsFilter.status = status.value; cmsRenderItems(); });
  var category = document.createElement("select");
  category.setAttribute("aria-label", "Filtr podle kategorie");
  var all = el("option", "Všechny kategorie"); all.value = ""; category.appendChild(all);
  categories.forEach(function (c) {
    var o = el("option", c); o.value = c;
    if (cmsFilter.category === c) o.selected = true;
    category.appendChild(o);
  });
  category.addEventListener("change", function () { cmsFilter.category = category.value; cmsRenderItems(); });
  filterRow.appendChild(search); filterRow.appendChild(status); filterRow.appendChild(category);
  box.appendChild(filterRow);
  var itemsBox = el("div"); itemsBox.id = "cmsItems";
  box.appendChild(itemsBox);
  cmsRenderItems();
}
function cmsRenderItems() {
  var box = document.getElementById("cmsItems");
  if (!box) return;
  box.textContent = "";
  var q = cmsFilter.q.trim().toLowerCase();
  var items = cmsItems.filter(function (i) {
    if (cmsFilter.status && i.status !== cmsFilter.status) return false;
    if (cmsFilter.category && i.category !== cmsFilter.category) return false;
    if (!q) return true;
    var hay = (i.title + " " + (i.excerpt || "") + " " + (i.category || "") + " " +
      (Array.isArray(i.tags) ? i.tags.join(" ") : "")).toLowerCase();
    return hay.indexOf(q) >= 0;
  });
  if (!items.length) {
    box.appendChild(el("p", cmsItems.length
      ? "Filtru neodpovídá žádný obsah."
      : "Žádný obsah pro vaše kanály. Koncepty, čekající schválení, naplánované i publikované položky se tu zobrazí podle oprávnění web/aplikace.", "muted"));
  }
  items.forEach(function (i) { box.appendChild(cmsCard(i)); });
}
function cmsReloadList() {
  return cmsApi("content").then(function (data) {
    cmsItems = (data.content || data.items || []).filter(function (i) {
      return cmsCfg.visible.indexOf(i.channel) >= 0;
    });
    cmsRenderList();
  }).catch(function (e) { setMsg("Obsah se nepodařilo načíst: " + e.message, "err"); });
}
// Miniatura média: jen bezpečná adresa obrázku (https, data:image
// nebo veřejná cesta /api/content/media/ID na originu webu).
// Jiná adresa (javascript:, http:, cizí cesta) se jako obrázek
// nikdy nevloží; alt text je povinný a použije se i tady.
function cmsMediaThumbUrl(m) {
  var url = m && typeof m.url === "string" ? m.url.trim() : "";
  if (/^https:\\/\\/[^\\s"'<>]+$/i.test(url)) return url;
  if (/^data:image\\/(png|jpeg|webp|gif);base64,[a-z0-9+/=\\s]+$/i.test(url)) return url;
  if (/^\\/api\\/content\\/media\\/\\d+$/.test(url)) {
    return "https://zachranar.tatovacesta.cz" + url;
  }
  if (m && /^\\d+$/.test(String(m.id))) {
    return "https://zachranar.tatovacesta.cz/api/content/media/" + m.id;
  }
  return "";
}
function cmsMediaThumb(m) {
  var url = cmsMediaThumbUrl(m);
  if (!url) return null;
  var img = document.createElement("img");
  img.src = url;
  img.alt = (m.alt || m.fileName || ("Obrázek " + m.id));
  img.className = "media-thumb";
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";
  img.addEventListener("error", function () { img.hidden = true; });
  return img;
}
function cmsInsertMedia(m) {
  var url = m.url || ("/api/content/media/" + m.id);
  var reference = "![" + (m.alt || "") + "](" + url + ")";
  var bodies = document.querySelectorAll("[data-cms-body]");
  var target = bodies.length ? bodies[bodies.length - 1] : null;
  var featured = document.getElementById("cmsFeatured");
  if (featured) {
    cmsRefreshFeatured();
    if (featured.querySelector('option[value="' + m.id + '"]')) featured.value = String(m.id);
  }
  if (target) {
    target.value = (target.value ? target.value.replace(/\\s+$/, "") + "\\n\\n" : "") + reference;
    setMsg("Obrázek vložen do textu obsahu a nastaven jako náhledový (pokud je v editoru).", "ok");
  } else {
    setMsg("Odkaz na obrázek: " + reference, "ok");
  }
}
function cmsRenderMedia() {
  if (!cmsCfg.mediaId) return;
  var box = document.getElementById(cmsCfg.mediaId);
  if (!box) return;
  box.textContent = "";
  var canSee = cmsCfg.visible.some(function (c) {
    return has(c + ".content.write") || has(c + ".content.publish");
  });
  if (!canSee) {
    box.appendChild(el("p", "Knihovna médií je jen pro oprávnění psát nebo publikovat obsah vašeho kanálu.", "muted"));
    return;
  }
  box.appendChild(el("p", "Obrázky PNG, JPEG, WebP nebo GIF, nejvýš 2 MB. Alternativní text (alt) je povinný kvůli přístupnosti. Obrázek vložíte do obsahu tlačítkem Vložit do obsahu; veřejná adresa je /api/content/media/ID.", "muted"));
  if (cmsCfg.writable.length) {
    var file = document.createElement("input");
    file.type = "file"; file.id = "cmsMediaFile";
    file.accept = CMS_MEDIA_MIMES.join(",");
    file.setAttribute("aria-label", "Obrázek k nahrání (PNG, JPEG, WebP nebo GIF, nejvýš 2 MB)");
    var alt = cmsTextInput("cmsMediaAlt", "Alternativní text obrázku (alt, povinný)", 200, "");
    var channel = document.createElement("select"); channel.id = "cmsMediaChannel";
    channel.setAttribute("aria-label", "Kanál média");
    cmsCfg.writable.forEach(function (c) { var o = el("option", CONTENT_CHANNEL[c]); o.value = c; channel.appendChild(o); });
    if (cmsCfg.fixedChannel) channel.value = cmsCfg.fixedChannel;
    var upload = el("button", "Nahrát obrázek", "primary"); upload.type = "button";
    upload.addEventListener("click", function () {
      var chosen = file.files && file.files[0];
      if (!chosen) { setMsg("Nejdřív vyberte obrázek.", "err"); return; }
      if (CMS_MEDIA_MIMES.indexOf(chosen.type) < 0) {
        setMsg("Média: jen obrázky PNG, JPEG, WebP nebo GIF.", "err"); return;
      }
      if (chosen.size > CMS_MEDIA_MAX) { setMsg("Obrázek smí mít nejvýš 2 MB.", "err"); return; }
      if (!alt.value.trim()) { setMsg("Vyplňte alternativní text (alt) obrázku.", "err"); return; }
      upload.disabled = true;
      var reader = new FileReader();
      reader.onload = function () {
        var dataUrl = String(reader.result || "");
        var dataBase64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
        cmsApi("media", {
          method: "POST",
          body: JSON.stringify({
            channel: channel.value, mime: chosen.type, dataBase64: dataBase64,
            fileName: chosen.name, alt: alt.value.trim()
          })
        }).then(function () {
          setMsg("Obrázek nahrán do knihovny médií.", "ok");
          file.value = ""; alt.value = "";
          cmsLoadMedia();
        }).catch(function (e) { setMsg("Chyba: " + e.message, "err"); })
          .then(function () { upload.disabled = false; });
      };
      reader.onerror = function () {
        upload.disabled = false;
        setMsg("Obrázek se nepodařilo přečíst.", "err");
      };
      reader.readAsDataURL(chosen);
    });
    box.appendChild(cmsField("Obrázek", file));
    box.appendChild(cmsField("Alternativní text (alt)", alt));
    if (!cmsCfg.fixedChannel && cmsCfg.writable.length > 1) {
      box.appendChild(cmsField("Kanál média", channel));
    } else {
      channel.hidden = true; box.appendChild(channel);
    }
    var uploadRow = el("div", null, "row"); uploadRow.appendChild(upload);
    box.appendChild(uploadRow);
  }
  var list = el("div"); list.id = "cmsMediaList";
  box.appendChild(el("h3", "Knihovna médií"));
  box.appendChild(list);
  cmsLoadMedia();
}
function cmsLoadMedia() {
  var list = document.getElementById("cmsMediaList");
  if (!list) return;
  cmsApi("media").then(function (data) {
    cmsMediaCache = (data.media || []).filter(function (m) {
      return cmsCfg.visible.indexOf(m.channel) >= 0;
    });
    list.textContent = "";
    if (!cmsMediaCache.length) list.appendChild(el("p", "Zatím žádná média pro vaše kanály.", "muted"));
    cmsMediaCache.forEach(function (m) {
      var card = el("div", null, "vol-card");
      var thumb = cmsMediaThumb(m);
      if (thumb) card.appendChild(thumb);
      card.appendChild(el("div", (m.alt || m.fileName || ("Obrázek " + m.id))));
      card.appendChild(el("div",
        (CONTENT_CHANNEL[m.channel] || m.channel) + " · " + (m.mime || "") + " · " +
        (m.sizeBytes != null ? Math.round(m.sizeBytes / 1024) + " kB" : "") +
        " · " + (m.fileName || "") + " · " + fmtDate(m.createdAt) +
        " · " + (m.url || ("/api/content/media/" + m.id)), "muted"));
      var row = el("div", null, "row");
      var insert = el("button", "Vložit do obsahu"); insert.type = "button";
      insert.addEventListener("click", function () { cmsInsertMedia(m); });
      row.appendChild(insert);
      card.appendChild(row);
      list.appendChild(card);
    });
    cmsRefreshFeatured();
  }).catch(function (e) { setMsg("Média se nepodařilo načíst: " + e.message, "err"); });
}
function cmsInitContent(cfg) {
  cmsCfg = cfg;
  cmsRenderCreate();
  cmsReloadList();
  cmsRenderMedia();
}
`;
}

// Editovatelnost webu — „Stránky a prvky webu" (Jiří
// 15. 12. 2026): vizuální editor prvků statických stránek
// webu. Výběr jazyka a stránky načte celou stránku přes
// GET web-blocks/preview?lang&page (účinné hodnoty koncept
// ?? publikovaná ?? výchozí, v pořadí stránky) a vykreslí ji
// jako klikací náhled složený z bloků — klik na prvek ho
// zvýrazní a otevře editor. Živá stránka z pevného originu
// https://zachranar.tatovacesta.cz se nabízí jen jako
// sandboxovaný iframe/odkaz pro vizuální kontrolu: klikání
// v cross-origin iframe číst nelze a HTML se přes proxy
// netahá (žádné SSRF ani sanitizace cizího HTML). Seznam
// prvků a hledání ve všech stránkách (stránkování
// limit/offset po 1000, backend max) jsou záloha k náhledu.
// Skript běží jen v administraci webu (src/web-admin.mjs,
// API wa = v1/web-admin/workspace/*), nikdy v pracovní
// ploše aplikace; oprávnění web.content.* i právní bloky
// vynucuje backend při každé akci, UI jen skrývá, na co
// uživatel nemá oprávnění. Právní bloky vidí a mění jen
// administrátor, vždy s varováním, aktuální verzí podmínek
// (termsVersion ze seznamu bloků) a výslovným potvrzením.
// Hodnoty se vkládají přes textContent, odkaz/obrázek se
// zobrazí jen s bezpečnou adresou — žádný javascript: ani
// vložené HTML; relativní adresy se pro náhled přepíšou na
// origin webu, uložená hodnota se nemění.
//
// Kontrakt backendu: id = key je řetězec
// page:lang:selector:occurrence (ne číslo); kind je
// text/link/image/nav/footer/legal, shape je
// text/link/image (případně attr) — editor se řídí tvarem
// (shape), ne druhem (kind): navigační odkaz je kind=nav,
// shape=link. Hodnota: text = řetězec, link = {text, href?},
// image = {src, alt}, attr varianta {text, attr} nebo
// {src, alt, attr} (attr řetězec, {name, value} nebo mapa
// {název: hodnota}) — neznámé klíče hodnoty se při uložení
// zachovají. GET web-blocks?lang&page&section&kind&status&
// q&limit&offset vrací {blocks, total, limit, offset, pages,
// sections, termsVersion}; GET web-blocks/preview?lang&page
// celou stránku; PATCH web-blocks/:key {value[,
// termsVersion, legalAck]} uloží koncept; POST
// web-blocks/:key/publish a /revert {revisionId[, …]};
// GET web-blocks/:key/revisions a /preview. Klíč se posílá
// jako jeden URL-encoded segment.
//
// Puck-style editor (třetí režim, vlastní drag-and-drop kód
// bez cizí knihovny Puck): layout stránky
// {version:1, items:[{type:"block",key} |
// {type:"custom",id:"c-…",component,props}]}, komponenty
// heading{text,level:2|3}, text{text}, button{text,href},
// image{src,alt}, card{title,text}, divider{},
// spacer{size:"s|m|l"}. GET web-layout?lang&page vrací
// {layout:{lang,page,legal,status,draft,published,draftBy},
// termsVersion}; PUT web-layout?lang&page
// {layout,legalAck,termsVersion} uloží koncept; POST
// web-layout/publish?lang&page publikuje; POST
// web-layout/revert?lang&page {revisionId} vrací revizi;
// GET web-layout/revisions?lang&page historie. Existující
// bloky se na plátně skládají z preview stránky a jejich
// obsah se dál upravuje stávajícím editorem prvku
// (wbEditor); layout mění jen pořadí a vlastní komponenty.
// Právní stránku vidí a mění jen administrátor s verzí
// podmínek a potvrzením jako u právních bloků. Veškerý
// obsah se vkládá přes textContent, adresy se ověřují
// wbSafeUrl — žádné innerHTML z obsahu.
//
// Hluboký odkaz z Controlu (sekce Menu webu, 15. 12. 2026):
// web-admin#menu-cs / #menu-sk otevře editor filtrovaný na
// položky menu (kind=nav) ve zvoleném jazyce, hledání ve
// všech stránkách — položky menu se opakují na každé stránce,
// seznam je přehlednější než klikání stránku po stránce.
// Etapa 7: přehled webu v Controlu odkazuje hluboko na
// stránku/prvek: web-admin#stranka?lang=cs&page=index&
// mode=visual|list|puck a volitelně key=<klíč prvku> (SEO).
// Nad editorem je seznam stránek jazyka (prvky, koncepty,
// právní) a tlačítko SEO prvky stránky (sekce meta); editace
// dál běží koncept → schválení jiným → publikace, právní
// jen admin s potvrzením a verzí podmínek.
export function webBlocksScript(apiFn) {
  return `
var WB_KIND = { text: "Text", link: "Odkaz", image: "Obrázek",
  nav: "Navigace", footer: "Patička", legal: "Právní text" };
var WB_SHAPE = { text: "text", link: "odkaz", image: "obrázek", attr: "atribut", ownText: "vlastní text" };
var WB_STATUS = { draft: "koncept", published: "publikováno",
  unpublished: "nepublikováno", modified: "upraveno", default: "výchozí",
  in_review: "čeká na schválení", archived: "archivováno",
  rejected: "zamítnuto" };
var WB_SITE_ORIGIN = "https://zachranar.tatovacesta.cz";
var wbBlocks = [];
var wbPages = [];
var wbSections = [];
var wbTermsVersion = "";
var wbFilter = { lang: "cs", page: "", section: "", kind: "", status: "", q: "" };
var wbHostId = null;
var wbMode = "visual";
var wbGlobal = false;
var wbSelectedKey = null;
var wbElByKey = {};
var wbLiveShown = false;
var wbUid = 0;
// Puck-style editor layoutu stránky (vlastní kód): paleta
// komponent, plátno v pořadí layoutu, panel vlastností.
var PK_COMPONENTS = [
  ["heading", "Nadpis", "Nadpis H2/H3"],
  ["text", "Text", "Odstavec textu"],
  ["button", "Tlačítko", "Text + odkaz"],
  ["image", "Obrázek", "Adresa + alt text"],
  ["card", "Karta", "Titulek + text"],
  ["divider", "Oddělovač", "Vodorovná čára"],
  ["spacer", "Mezera", "Svislá mezera s/m/l"]
];
var PK_LABEL = { heading: "Nadpis", text: "Text", button: "Tlačítko",
  image: "Obrázek", card: "Karta", divider: "Oddělovač", spacer: "Mezera" };
var pkState = null;
var pkDevice = "desktop";
var pkDrag = null;
var pkElById = {};
var pkUid = 0;
var pkUnloadBound = false;

function wbApi(path, options) { return ${apiFn}(path, options); }
function wbIsAdmin() { return !!(me && me.role === "admin"); }
function wbCanWrite() { return wbIsAdmin() || has("web.content.write"); }
function wbCanPublish() { return wbIsAdmin() || has("web.content.publish"); }
function wbKeyOf(block) { return String(block.key != null ? block.key : (block.id != null ? block.id : "")); }
function wbKeyPath(block, action) {
  return "web-blocks/" + encodeURIComponent(wbKeyOf(block)) + (action ? "/" + action : "");
}
function wbShapeOf(block, value) {
  if (block && ["text", "link", "image", "attr", "ownText"].indexOf(block.shape) >= 0) return block.shape;
  var v = value != null ? value : (block ? block.defaultValue : null);
  if (v && typeof v === "object") {
    if (typeof v.src === "string") return "image";
    if (typeof v.href === "string" || typeof v.label === "string") return "link";
    if ("attr" in v) return "attr";
    if (typeof v.text === "string") return "text";
  }
  if (block && block.kind === "link") return "link";
  if (block && block.kind === "image") return "image";
  return "text";
}
function wbAttrParts(attr) {
  if (attr == null) return null;
  if (typeof attr === "string") return { name: "", value: attr, form: "string" };
  if (typeof attr === "object") {
    if (typeof attr.value === "string") {
      return { name: String(attr.name || attr.attr || ""), value: attr.value, form: "named" };
    }
    var keys = Object.keys(attr);
    for (var i = 0; i < keys.length; i++) {
      if (typeof attr[keys[i]] === "string") {
        return { name: keys[i], value: attr[keys[i]], form: "map" };
      }
    }
  }
  return { name: "", value: "", form: "string" };
}
function wbValueParts(block, value) {
  var shape = wbShapeOf(block, value);
  var parts = { shape: shape, base: "text", main: "", extra: "",
    attrName: "", attrValue: "", attrForm: null, hasAttr: false, attrOnly: false };
  if (value && typeof value === "object") {
    // Skutečný backend tvar attr: {attr: "placeholder", value: "…"}.
    if (shape === "attr" && typeof value.attr === "string" &&
        typeof value.value === "string") {
      parts.base = "attr"; parts.attrOnly = true; parts.hasAttr = true;
      parts.attrName = value.attr; parts.attrValue = value.value;
      parts.attrForm = "backend"; parts.main = value.value;
      return parts;
    }
    var attr = "attr" in value ? wbAttrParts(value.attr) : null;
    if (attr) {
      parts.hasAttr = true; parts.attrName = attr.name;
      parts.attrValue = attr.value; parts.attrForm = attr.form;
    }
    if (typeof value.src === "string" || (shape === "image" && typeof value.url === "string")) {
      parts.base = "image";
      parts.main = String(value.src || value.url || "");
      parts.extra = String(value.alt || "");
    } else if (shape === "link" || typeof value.href === "string" ||
        typeof value.label === "string") {
      parts.base = "link";
      parts.main = String(value.text != null ? value.text : (value.label || ""));
      parts.extra = String(value.href != null ? value.href : (value.url || ""));
    } else if (typeof value.text === "string" || typeof value.value === "string") {
      parts.base = "text";
      parts.main = String(value.text != null ? value.text : value.value);
    } else if (attr) {
      parts.base = "attr"; parts.attrOnly = true;
      parts.main = attr.value;
    }
    return parts;
  }
  parts.main = value == null ? "" : String(value);
  if (shape === "link") parts.base = "link";
  if (shape === "image") parts.base = "image";
  if (shape === "attr") { parts.base = "attr"; parts.attrOnly = true; parts.hasAttr = true; }
  return parts;
}
function wbCurrentValue(block) {
  if (block.effectiveValue != null) return block.effectiveValue;
  if (block.draftValue != null) return block.draftValue;
  if (block.publishedValue != null) return block.publishedValue;
  return block.defaultValue;
}
function wbDisplayValue(block, value) {
  var parts = wbValueParts(block, value);
  if (!parts.main && !parts.extra && !parts.attrValue) return "—";
  var main = /^data:image\\//i.test(parts.main)
    ? "vložený obrázek (data:image, " + Math.round(parts.main.length / 1024) + " kB)"
    : parts.main;
  var out = main;
  if (parts.base === "link" && parts.extra) out += " → " + parts.extra;
  if (parts.base === "image" && parts.extra) out += " (" + parts.extra + ")";
  if (parts.hasAttr && !parts.attrOnly && parts.attrValue) {
    out += " [" + (parts.attrName || "atribut") + "=" + parts.attrValue + "]";
  }
  return out;
}
function wbSafeUrl(url, base) {
  var u = String(url || "").trim();
  if (!u || /[\\s<>"'\\u0060\\u0000-\\u001f]/.test(u)) return false;
  if (/^https:\\/\\//i.test(u)) return true;
  if (base === "link" && /^(http:\\/\\/|mailto:|tel:)/i.test(u)) return true;
  if (base === "image" && /^data:image\\/(png|jpeg|webp|gif);base64,/i.test(u)) return true;
  if (u.indexOf("//") === 0) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return false;
  return true;
}
function wbLiveUrl(lang, page) {
  var p = String(page || "");
  if (!/^[a-z0-9][a-z0-9/_-]{0,119}$/.test(p) || p.indexOf("//") >= 0) {
    return WB_SITE_ORIGIN + "/";
  }
  var prefix = lang === "sk" ? "/sk" : "";
  if (p === "index") return WB_SITE_ORIGIN + prefix + "/";
  return WB_SITE_ORIGIN + prefix + "/" + p + ".html";
}
function wbResolveUrl(block, url) {
  var u = String(url || "").trim();
  if (!u) return u;
  if (/^(https?:|mailto:|tel:|data:)/i.test(u)) return u;
  if (u.charAt(0) === "#") return wbLiveUrl(block.lang, block.page) + u;
  if (u.charAt(0) === "/") return WB_SITE_ORIGIN + u;
  return WB_SITE_ORIGIN + "/" + u.replace(/^\\.\\//, "");
}
function wbBuildValue(block, main, extra, attrValue) {
  var original = wbCurrentValue(block);
  var parts = wbValueParts(block, original);
  if (parts.shape === "text" && typeof original === "string" && !parts.hasAttr) return main;
  var out = {};
  if (original && typeof original === "object") {
    Object.keys(original).forEach(function (k) { out[k] = original[k]; });
  }
  if (parts.base === "image") {
    out.src = main;
    if ("url" in out) out.url = main;
    out.alt = extra;
  } else if (parts.base === "link") {
    out.text = main;
    if ("label" in out) out.label = main;
    if (extra) out.href = extra; else delete out.href;
    if ("url" in out && extra) out.url = extra;
  } else if (parts.base === "text") {
    out.text = main;
  }
  if (parts.attrForm === "backend") {
    return { attr: parts.attrName, value: main };
  }
  if (parts.hasAttr || parts.shape === "attr") {
    var value = parts.attrOnly ? main : attrValue;
    if (parts.attrForm === "named") {
      var named = {};
      if (original && typeof original === "object" && original.attr &&
          typeof original.attr === "object") {
        Object.keys(original.attr).forEach(function (k) { named[k] = original.attr[k]; });
      }
      if (parts.attrName && !named.name) named.name = parts.attrName;
      named.value = value;
      out.attr = named;
    } else if (parts.attrForm === "map" && parts.attrName) {
      var map = {};
      map[parts.attrName] = value;
      out.attr = map;
    } else {
      out.attr = value;
    }
  }
  return out;
}
function wbHasDraftChanges(block) {
  return block.draftValue != null &&
    JSON.stringify(block.draftValue) !== JSON.stringify(
      block.publishedValue != null ? block.publishedValue : block.defaultValue);
}
function wbStatusText(block) {
  var text = WB_STATUS[block.status] || block.status || "—";
  if (wbHasDraftChanges(block)) text += " · nepublikovaný koncept";
  return text;
}
function wbLegalPayload(block, termsInput, confirmInput) {
  if (!block.legal) return {};
  var termsVersion = termsInput ? termsInput.value.trim()
    : String(wbTermsVersion || block.termsVersion || "");
  if (!termsVersion) throw new Error("U právního bloku vyplňte verzi podmínek.");
  if (confirmInput && !confirmInput.checked) {
    throw new Error("U právního bloku potvrďte, že změnu smí provést jen administrátor a rozumíte jejímu dopadu.");
  }
  return { termsVersion: termsVersion, legalAck: true };
}
function wbLegalFields(block) {
  var box = el("div");
  var terms = cmsTextInput("wbTerms" + (++wbUid),
    "Verze podmínek (např. 2026-12-15)", 60,
    wbTermsVersion || block.termsVersion || "");
  var confirm = document.createElement("input");
  confirm.type = "checkbox"; confirm.id = "wbConfirm" + wbUid;
  confirm.style.minHeight = "0"; confirm.style.width = "24px"; confirm.style.height = "24px";
  var label = el("label",
    " Potvrzuji jako administrátor, že jsem změnu právního bloku zkontroloval/a a rozumím jejímu dopadu.");
  label.htmlFor = confirm.id;
  label.style.fontWeight = "500";
  var row = el("div", null, "row");
  row.appendChild(confirm); row.appendChild(label);
  box.appendChild(cmsField("Verze podmínek (povinná u právního bloku)", terms));
  box.appendChild(row);
  return { node: box, terms: terms, confirm: confirm };
}
function wbRenderValuePreview(box, block, parts) {
  box.textContent = "";
  if (!parts.main && !parts.extra) {
    box.appendChild(el("span", "Prázdná hodnota.", "muted"));
    return;
  }
  if (parts.base === "image") {
    if (wbSafeUrl(parts.main, "image")) {
      var img = document.createElement("img");
      img.src = wbResolveUrl(block, parts.main);
      img.alt = parts.extra || block.label || "";
      img.style.maxWidth = "100%"; img.style.maxHeight = "240px";
      img.style.borderRadius = "10px"; img.loading = "lazy";
      box.appendChild(img);
      box.appendChild(el("div", parts.main, "muted"));
    } else {
      box.appendChild(el("div", "Obrázek se nenáhledne: adresa není bezpečná (https nebo relativní).", "warn"));
      box.appendChild(el("div", parts.main, "muted"));
    }
    if (parts.extra) box.appendChild(el("div", "Alternativní text: " + parts.extra, "muted"));
    return;
  }
  if (parts.base === "link") {
    box.appendChild(el("div", parts.main || "(bez textu odkazu)"));
    if (parts.extra) {
      if (wbSafeUrl(parts.extra, "link")) {
        var a = el("a", parts.extra);
        a.href = wbResolveUrl(block, parts.extra);
        a.target = "_blank"; a.rel = "noopener noreferrer";
        box.appendChild(a);
      } else {
        box.appendChild(el("div", "Odkaz se nenáhledne: adresa není bezpečná (https, relativní, mailto: nebo tel:).", "warn"));
        box.appendChild(el("div", parts.extra, "muted"));
      }
    } else {
      box.appendChild(el("div", "Bez adresy (tlačítko).", "muted"));
    }
    return;
  }
  box.appendChild(el("div", parts.main, "msg"));
  if (parts.hasAttr && !parts.attrOnly && parts.attrValue) {
    box.appendChild(el("div",
      "Atribut " + (parts.attrName || "") + ": " + parts.attrValue, "muted"));
  }
}
function wbEditorHost() { return document.getElementById("wbEditorHost"); }
function wbMarkSelected() {
  Object.keys(wbElByKey).forEach(function (key) {
    var node = wbElByKey[key];
    var selected = key === wbSelectedKey;
    node.classList.toggle("wb-selected", selected);
    node.setAttribute("aria-pressed", selected ? "true" : "false");
  });
}
function wbSelectBlock(block, scroll) {
  wbSelectedKey = wbKeyOf(block);
  wbMarkSelected();
  var host = wbEditorHost();
  if (host) {
    wbEditor(block, host);
    if (scroll && host.scrollIntoView) {
      var rect = host.getBoundingClientRect();
      if (rect.top < 0 || rect.top > window.innerHeight * 0.6) {
        host.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }
}
function wbBackButton(block) {
  var back = el("button", "Zpět do editoru prvku"); back.type = "button";
  back.addEventListener("click", function () { wbSelectBlock(block, false); });
  return back;
}
function wbPreview(block, host) {
  host.textContent = "";
  host.appendChild(el("p", "Načítám náhled…", "muted"));
  wbApi(wbKeyPath(block, "preview")).then(function (data) {
    var p = data.preview || data.block || data;
    host.textContent = "";
    var box = el("div", null, "cms-preview");
    box.appendChild(el("div", "Náhled bloku — takto prvek uvidí návštěvníci webu po publikaci", "meta"));
    box.appendChild(el("h3", p.label || block.label || wbKeyOf(block)));
    var meta = [p.lang || block.lang, p.page || block.page, p.section || block.section,
      WB_KIND[p.kind || block.kind] || p.kind || block.kind,
      "tvar " + (WB_SHAPE[wbShapeOf(p, null)] || wbShapeOf(p, null)),
      WB_STATUS[p.status || block.status] || p.status || block.status];
    if (p.effectiveSource) {
      meta.push("zdroj hodnoty: " +
        ({ draft: "koncept", published: "publikovaná", default: "výchozí" }[p.effectiveSource] || p.effectiveSource));
    }
    if (p.selector || block.selector) meta.push("selektor " + (p.selector || block.selector));
    if (block.legal) meta.push("právní blok, verze podmínek " + (wbTermsVersion || p.termsVersion || block.termsVersion || "—"));
    box.appendChild(el("div", meta.filter(Boolean).join(" · "), "muted"));
    var value = p.effectiveValue != null ? p.effectiveValue
      : p.value != null ? p.value
      : p.draftValue != null ? p.draftValue
      : p.publishedValue != null ? p.publishedValue : wbCurrentValue(block);
    var valueBox = el("div");
    wbRenderValuePreview(valueBox, block, wbValueParts(block, value));
    box.appendChild(valueBox);
    host.appendChild(box);
    var row = el("div", null, "row");
    row.appendChild(wbBackButton(block));
    host.appendChild(row);
  }).catch(function (e) {
    host.textContent = "";
    setMsg("Náhled bloku se nepodařilo načíst: " + e.message, "err");
  });
}
function wbRevert(block, revision, termsInput, confirmInput) {
  var payload;
  try { payload = wbLegalPayload(block, termsInput, confirmInput); }
  catch (e) { setMsg(e.message, "err"); return; }
  if (revision && revision.id != null) payload.revisionId = revision.id;
  if (!window.confirm("Opravdu vrátit blok „" + (block.label || wbKeyOf(block)) +
      "“ na vybranou revizi?" +
      (block.legal ? " Jde o právní blok; akce se audituje." : ""))) return;
  wbApi(wbKeyPath(block, "revert"), {
    method: "POST", body: JSON.stringify(payload)
  }).then(function () {
    setMsg("Blok „" + (block.label || wbKeyOf(block)) + "“ byl vrácen na revizi (revert).", "ok");
    wbReload(wbKeyOf(block));
  }).catch(function (e) { setMsg("Návrat bloku se nezdařil: " + e.message, "err"); });
}
function wbRevisions(block, host) {
  host.textContent = "";
  host.appendChild(el("p", "Načítám historii revizí…", "muted"));
  wbApi(wbKeyPath(block, "revisions")).then(function (data) {
    host.textContent = "";
    host.appendChild(el("h3", "Historie revizí bloku"));
    var legal = null;
    if (block.legal && wbIsAdmin()) {
      host.appendChild(el("p",
        "⚠ Právní blok: návrat na revizi smí jen administrátor, s verzí podmínek a potvrzením.", "warn"));
      legal = wbLegalFields(block);
      host.appendChild(legal.node);
    }
    var revisions = data.revisions || data.items || [];
    if (!revisions.length) host.appendChild(el("p", "Zatím žádná revize.", "muted"));
    revisions.forEach(function (r) {
      var card = el("div", null, "vol-card");
      card.style.overflowWrap = "anywhere";
      var value = r.value != null ? r.value
        : r.draftValue != null ? r.draftValue
        : r.publishedValue != null ? r.publishedValue : null;
      var meta = [fmtDate(r.createdAt),
        ROLE_LABEL[r.editorRole || r.createdByRole || r.role] || r.editorRole || r.createdByRole || r.role || "—",
        WB_STATUS[r.status] || r.status || r.action || "revize"];
      if (r.termsVersion) meta.push("verze podmínek " + r.termsVersion);
      card.appendChild(el("div", meta.filter(Boolean).join(" · "), "muted"));
      if (value != null) {
        var text = wbDisplayValue(block, value);
        card.appendChild(el("div", text.length > 400 ? text.slice(0, 400) + "…" : text));
      }
      if (wbCanPublish() && (!block.legal || wbIsAdmin())) {
        var row = el("div", null, "row");
        var revert = el("button", "Vrátit na tuto revizi"); revert.type = "button";
        revert.addEventListener("click", function () {
          wbRevert(block, r, legal ? legal.terms : null, legal ? legal.confirm : null);
        });
        row.appendChild(revert);
        card.appendChild(row);
      }
      host.appendChild(card);
    });
    if (!wbCanPublish()) {
      host.appendChild(el("p", "Návrat na revizi smí jen editor s web.content.publish (právní blok jen administrátor).", "muted"));
    }
    var backRow = el("div", null, "row");
    backRow.appendChild(wbBackButton(block));
    host.appendChild(backRow);
  }).catch(function (e) {
    host.textContent = "";
    setMsg("Revize bloku se nepodařilo načíst: " + e.message, "err");
  });
}
function wbEditor(block, host) {
  host.textContent = "";
  var parts = wbValueParts(block, wbCurrentValue(block));
  var legalLocked = block.legal && !wbIsAdmin();
  host.appendChild(el("h3", "Upravit prvek webu: " + (block.label || wbKeyOf(block))));
  host.appendChild(el("div",
    [block.lang, block.page, block.section,
     WB_KIND[block.kind] || block.kind,
     "tvar " + (WB_SHAPE[parts.shape] || parts.shape),
     wbStatusText(block)].filter(Boolean).join(" · "), "muted"));
  if (block.legal) {
    host.appendChild(el("p",
      "⚠ Právní blok: tenhle prvek smí upravovat a publikovat jen administrátor. " +
      "Změna podmínek může ovlivnit práva a povinnosti uživatelů; před uložením i publikací " +
      "vyplňte verzi podmínek a výslovně potvrďte. Akce se audituje.", "warn"));
  }
  if (legalLocked) {
    host.appendChild(el("p", "Nejste administrátor, proto právní blok nevidíte ani neupravujete.", "warn"));
    return;
  }
  var uid = ++wbUid;
  var mainInput, extraInput = null, attrInput = null;
  if (parts.base === "text" || parts.base === "attr") {
    mainInput = document.createElement("textarea");
    mainInput.rows = parts.main.length > 600 ? 14 : parts.main.length > 160 ? 6 : 3;
    mainInput.maxLength = 20000;
  } else {
    mainInput = document.createElement("input");
    mainInput.type = parts.base === "image" ? "url" : "text";
    mainInput.maxLength = parts.base === "image" ? 2048 : 1000;
    mainInput.style.width = "100%";
    if (parts.base === "image") {
      mainInput.placeholder = "Adresa obrázku (https://… nebo /cesta/obrazek.png)";
    }
  }
  mainInput.id = "wbMain" + uid;
  mainInput.value = parts.main;
  mainInput.disabled = !wbCanWrite();
  mainInput.setAttribute("aria-label", "Hodnota prvku webu");
  if (parts.base === "link") {
    extraInput = document.createElement("input");
    extraInput.type = "url"; extraInput.id = "wbExtra" + uid;
    extraInput.maxLength = 2048; extraInput.style.width = "100%";
    extraInput.placeholder = "Adresa odkazu (https://…, /stranka, mailto:… nebo tel:…; prázdné = tlačítko)";
    extraInput.value = parts.extra;
    extraInput.disabled = !wbCanWrite();
    extraInput.setAttribute("aria-label", "Adresa odkazu");
  } else if (parts.base === "image") {
    extraInput = cmsTextInput("wbExtra" + uid,
      "Alternativní text obrázku (alt)", 500, parts.extra);
    extraInput.disabled = !wbCanWrite();
  }
  if (parts.hasAttr && !parts.attrOnly) {
    attrInput = cmsTextInput("wbAttr" + uid,
      "Hodnota atributu" + (parts.attrName ? " " + parts.attrName : ""), 1000, parts.attrValue);
    attrInput.disabled = !wbCanWrite();
  }
  var legal = null;
  if (block.legal) {
    legal = wbLegalFields(block);
    host.appendChild(legal.node);
  }
  host.appendChild(cmsField(
    parts.base === "image" ? "Obrázek — adresa (src)"
      : parts.base === "link" ? "Text odkazu"
      : parts.base === "attr" ? "Hodnota atributu" + (parts.attrName ? " " + parts.attrName : "")
      : "Text prvku",
    mainInput));
  if (extraInput) {
    host.appendChild(cmsField(
      parts.base === "image" ? "Alternativní text (alt)" : "Adresa odkazu (href)", extraInput));
  }
  if (attrInput) {
    host.appendChild(cmsField(
      "Atribut" + (parts.attrName ? " " + parts.attrName : ""), attrInput));
  }
  var previewBox = el("div", null, "cms-preview");
  previewBox.appendChild(el("div", "Živý náhled z editoru (neuložená hodnota)", "meta"));
  var previewValue = el("div");
  previewBox.appendChild(previewValue);
  function readParts() {
    var p = wbValueParts(block, wbCurrentValue(block));
    p.main = mainInput.value;
    p.extra = extraInput ? extraInput.value : "";
    if (attrInput) p.attrValue = attrInput.value;
    if (p.attrOnly) p.attrValue = mainInput.value;
    return p;
  }
  function refreshPreview() { wbRenderValuePreview(previewValue, block, readParts()); }
  mainInput.addEventListener("input", refreshPreview);
  if (extraInput) extraInput.addEventListener("input", refreshPreview);
  if (attrInput) attrInput.addEventListener("input", refreshPreview);
  refreshPreview();
  host.appendChild(previewBox);
  var compare = el("div");
  compare.appendChild(el("div", "Publikovaná hodnota: " +
    wbDisplayValue(block, block.publishedValue), "muted"));
  compare.appendChild(el("div", "Výchozí hodnota: " +
    wbDisplayValue(block, block.defaultValue), "muted"));
  if (block.selector) compare.appendChild(el("div", "Selektor na stránce: " + block.selector, "muted"));
  compare.appendChild(el("div", "Klíč bloku: " + wbKeyOf(block), "muted"));
  host.appendChild(compare);
  if (!wbCanWrite()) {
    host.appendChild(el("p", "Koncept smí ukládat jen editor s web.content.write (právní blok jen administrátor).", "muted"));
  }
  function readPayload() {
    var p = readParts();
    var main = p.main.trim();
    var extra = p.extra.trim();
    if (!main) throw new Error("Hodnota prvku nesmí být prázdná; pro návrat použijte výchozí hodnotu nebo revizi.");
    if (p.base === "image" && !wbSafeUrl(main, "image")) {
      throw new Error("Adresa obrázku musí být https nebo relativní cesta.");
    }
    if (p.base === "link" && extra && !wbSafeUrl(extra, "link")) {
      throw new Error("Adresa odkazu musí být https, relativní, mailto: nebo tel:.");
    }
    if (p.base === "attr" && (p.attrName === "href" || p.attrName === "src") &&
        !wbSafeUrl(main, p.attrName === "src" ? "image" : "link")) {
      throw new Error("Hodnota atributu " + p.attrName + " musí být bezpečná adresa.");
    }
    var payload = { value: wbBuildValue(block, main, extra,
      attrInput ? attrInput.value.trim() : p.attrValue) };
    var legalPayload = wbLegalPayload(block,
      legal ? legal.terms : null, legal ? legal.confirm : null);
    Object.keys(legalPayload).forEach(function (k) { payload[k] = legalPayload[k]; });
    return payload;
  }
  function saveDraft() {
    return wbApi(wbKeyPath(block), {
      method: "PATCH", body: JSON.stringify(readPayload())
    });
  }
  var row = el("div", null, "row");
  if (wbCanWrite()) {
    var save = el("button", "Uložit koncept", "primary"); save.type = "button";
    save.addEventListener("click", function () {
      save.disabled = true;
      var pending;
      try { pending = saveDraft(); }
      catch (e) { save.disabled = false; setMsg(e.message, "err"); return; }
      pending.then(function () {
        setMsg("Koncept prvku „" + (block.label || wbKeyOf(block)) + "“ uložen; na webu se projeví až po publikaci.", "ok");
        wbReload(wbKeyOf(block));
      }).catch(function (e) { save.disabled = false; setMsg("Uložení konceptu se nezdařilo: " + e.message, "err"); });
    });
    row.appendChild(save);
    var useDefault = el("button", "Použít výchozí hodnotu"); useDefault.type = "button";
    useDefault.addEventListener("click", function () {
      var d = wbValueParts(block, block.defaultValue);
      mainInput.value = d.main;
      if (extraInput) extraInput.value = d.extra;
      if (attrInput) attrInput.value = d.attrValue;
      refreshPreview();
    });
    row.appendChild(useDefault);
  }
  if (wbCanPublish()) {
    var publish = el("button", wbCanWrite() ? "Uložit a publikovat" : "Publikovat koncept", "primary");
    publish.type = "button";
    publish.addEventListener("click", function () {
      var legalPayload;
      try {
        legalPayload = wbLegalPayload(block,
          legal ? legal.terms : null, legal ? legal.confirm : null);
        if (wbCanWrite()) readPayload();
      } catch (e) { setMsg(e.message, "err"); return; }
      if (!window.confirm("Publikovat prvek „" + (block.label || wbKeyOf(block)) + "“ na web?" +
          (block.legal ? " Jde o právní blok, verze podmínek " + legalPayload.termsVersion + "." : ""))) return;
      publish.disabled = true;
      var chain = wbCanWrite() ? saveDraft() : Promise.resolve();
      chain.then(function () {
        return wbApi(wbKeyPath(block, "publish"), {
          method: "POST", body: JSON.stringify(legalPayload)
        });
      }).then(function () {
        setMsg("Prvek „" + (block.label || wbKeyOf(block)) + "“ publikován na web.", "ok");
        wbReload(wbKeyOf(block));
      }).catch(function (e) {
        publish.disabled = false;
        setMsg("Publikace prvku se nezdařila: " + e.message, "err");
      });
    });
    row.appendChild(publish);
  }
  var savedPreview = el("button", "Náhled uloženého konceptu"); savedPreview.type = "button";
  savedPreview.addEventListener("click", function () { wbPreview(block, host); });
  row.appendChild(savedPreview);
  var revisions = el("button", "Historie revizí / návrat"); revisions.type = "button";
  revisions.addEventListener("click", function () { wbRevisions(block, host); });
  row.appendChild(revisions);
  var backToElement = el("button", "Zpět na prvek v náhledu"); backToElement.type = "button";
  backToElement.addEventListener("click", function () {
    var node = wbElByKey[wbKeyOf(block)];
    if (node && node.scrollIntoView) node.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  row.appendChild(backToElement);
  var cancel = el("button", "Zavřít editor"); cancel.type = "button";
  cancel.addEventListener("click", function () {
    host.textContent = "";
    wbSelectedKey = null;
    wbMarkSelected();
  });
  row.appendChild(cancel);
  host.appendChild(row);
}
function wbHeadingLevel(block) {
  var selector = String(block.selector || "");
  var match = /(^|>)\\s*(h[1-6])([.#:\\s]|$)/.exec(selector) ||
    /^(h[1-6])\\s*:/.exec(String(block.label || ""));
  return match ? match[2] : "";
}
function wbVisualElement(block) {
  var parts = wbValueParts(block, wbCurrentValue(block));
  var button = el("button", null, "wb-el");
  button.type = "button";
  button.title = (block.label || wbKeyOf(block)) + " — kliknutím upravit";
  button.setAttribute("aria-label",
    "Upravit prvek: " + (block.label || wbKeyOf(block)));
  button.setAttribute("aria-pressed", wbKeyOf(block) === wbSelectedKey ? "true" : "false");
  if (block.legal) button.classList.add("wb-legal");
  if (block.section === "meta") button.classList.add("wb-meta-el");
  if (block.kind === "nav" || block.kind === "footer") button.classList.add("wb-nav-el");
  var heading = wbHeadingLevel(block);
  if (heading) button.classList.add("wb-" + heading);
  if (wbKeyOf(block) === wbSelectedKey) button.classList.add("wb-selected");
  var content = el("span", null, "wb-el-content");
  if (block.legal && !wbIsAdmin()) {
    content.appendChild(el("span", "⚠ Právní blok — jen administrátor", "warn"));
  } else if (parts.base === "image") {
    if (wbSafeUrl(parts.main, "image")) {
      var img = document.createElement("img");
      img.src = wbResolveUrl(block, parts.main);
      img.alt = parts.extra || "";
      img.loading = "lazy";
      img.className = "wb-el-img";
      content.appendChild(img);
    } else {
      content.appendChild(el("span", "Obrázek: " + parts.main));
    }
    if (parts.extra) content.appendChild(el("span", parts.extra, "wb-el-sub"));
  } else if (parts.base === "link") {
    content.appendChild(el("span", parts.main || "(bez textu odkazu)", "wb-el-link"));
    if (parts.extra) content.appendChild(el("span", parts.extra, "wb-el-sub"));
  } else {
    var prefix = block.section === "meta"
      ? String(block.label || "meta").split(":")[0] + ": " : "";
    content.appendChild(el("span", prefix + (parts.main || "(prázdné)"), "wb-el-text"));
    if (parts.hasAttr && !parts.attrOnly && parts.attrValue) {
      content.appendChild(el("span",
        (parts.attrName || "atribut") + ": " + parts.attrValue, "wb-el-sub"));
    }
  }
  button.appendChild(content);
  var meta = el("span", null, "wb-el-meta");
  meta.appendChild(el("span",
    [WB_KIND[block.kind] || block.kind,
     WB_SHAPE[parts.shape] || parts.shape,
     wbStatusText(block)].filter(Boolean).join(" · ")));
  if (wbHasDraftChanges(block)) meta.appendChild(el("span", "koncept", "badge pending"));
  if (block.legal) meta.appendChild(el("span", "právní", "badge sensitive"));
  button.appendChild(meta);
  button.addEventListener("click", function () { wbSelectBlock(block, true); });
  wbElByKey[wbKeyOf(block)] = button;
  return button;
}
function wbCard(block) {
  var parts = wbValueParts(block, wbCurrentValue(block));
  var card = el("div", null, "vol-card");
  card.style.overflowWrap = "anywhere";
  var head = el("div", null, "row");
  head.appendChild(el("b", block.label || wbKeyOf(block)));
  if (block.legal) head.appendChild(el("span", "právní blok — jen administrátor", "badge sensitive"));
  if (wbHasDraftChanges(block)) head.appendChild(el("span", "nepublikovaný koncept", "badge pending"));
  card.appendChild(head);
  var meta = [block.lang, block.page, block.section,
    WB_KIND[block.kind] || block.kind,
    "tvar " + (WB_SHAPE[parts.shape] || parts.shape),
    wbStatusText(block), "klíč " + wbKeyOf(block)];
  if (block.selector) meta.push("selektor " + block.selector);
  if (block.legal && (wbTermsVersion || block.termsVersion)) {
    meta.push("verze podmínek " + (wbTermsVersion || block.termsVersion));
  }
  card.appendChild(el("div", meta.filter(Boolean).join(" · "), "muted"));
  if (block.legal && !wbIsAdmin()) {
    card.appendChild(el("p",
      "⚠ Právní blok smí zobrazit, upravovat a publikovat jen administrátor.", "warn"));
    return card;
  }
  var current = wbDisplayValue(block, wbCurrentValue(block));
  card.appendChild(el("div", current.length > 300 ? current.slice(0, 300) + "…" : current));
  if (wbHasDraftChanges(block)) {
    card.appendChild(el("div", "Publikováno: " + wbDisplayValue(block, block.publishedValue), "muted"));
  }
  var row = el("div", null, "row");
  var edit = el("button", wbCanWrite() || wbCanPublish() ? "Upravit" : "Zobrazit"); edit.type = "button";
  edit.addEventListener("click", function () { wbSelectBlock(block, true); });
  row.appendChild(edit);
  var preview = el("button", "Náhled"); preview.type = "button";
  preview.addEventListener("click", function () {
    wbSelectedKey = wbKeyOf(block);
    var host = wbEditorHost();
    if (host) { wbPreview(block, host); host.scrollIntoView({ behavior: "smooth", block: "start" }); }
  });
  row.appendChild(preview);
  var revisions = el("button", "Revize / návrat"); revisions.type = "button";
  revisions.addEventListener("click", function () {
    wbSelectedKey = wbKeyOf(block);
    var host = wbEditorHost();
    if (host) { wbRevisions(block, host); host.scrollIntoView({ behavior: "smooth", block: "start" }); }
  });
  row.appendChild(revisions);
  if (wbCanPublish()) {
    var publish = el("button", "Publikovat", "primary"); publish.type = "button";
    publish.addEventListener("click", function () {
      if (block.legal) {
        wbSelectBlock(block, true);
        setMsg("Právní blok publikujte v editoru po vyplnění verze podmínek a potvrzení.", "err");
        return;
      }
      if (!window.confirm("Publikovat uložený koncept prvku „" + (block.label || wbKeyOf(block)) + "“ na web?")) return;
      wbApi(wbKeyPath(block, "publish"), { method: "POST", body: "{}" })
        .then(function () {
          setMsg("Prvek „" + (block.label || wbKeyOf(block)) + "“ publikován na web.", "ok");
          wbReload(wbKeyOf(block));
        })
        .catch(function (e) { setMsg("Publikace prvku se nezdařila: " + e.message, "err"); });
    });
    row.appendChild(publish);
  }
  card.appendChild(row);
  return card;
}
function wbFilteredBlocks() {
  var q = wbFilter.q.trim().toLowerCase();
  return wbBlocks.filter(function (b) {
    if (wbFilter.section && b.section !== wbFilter.section) return false;
    if (wbFilter.kind && b.kind !== wbFilter.kind) return false;
    if (wbFilter.status && b.status !== wbFilter.status) return false;
    if (!q) return true;
    var hay = [b.label, wbKeyOf(b), b.lang, b.page, b.section, b.selector,
      b.kind, wbShapeOf(b, null), wbDisplayValue(b, wbCurrentValue(b))]
      .join(" ").toLowerCase();
    return hay.indexOf(q) >= 0;
  });
}
function pkKey() { return wbFilter.lang + "|" + wbFilter.page; }
function pkLayoutPath(action) {
  return "web-layout" + (action ? "/" + action : "") +
    "?lang=" + encodeURIComponent(wbFilter.lang) +
    "&page=" + encodeURIComponent(wbFilter.page);
}
function pkEnsureState() {
  if (!pkState || pkState.key !== pkKey()) {
    pkState = { key: pkKey(), lang: wbFilter.lang, page: wbFilter.page,
      meta: null, items: [], savedJson: "", selectedId: null,
      loaded: false, loading: false, error: "", termsVersion: "",
      legalTerms: "", legalAck: false, showRevisions: false };
  }
  return pkState;
}
function pkItemId(item) {
  return item.type === "block" ? "block:" + item.key : String(item.id || "");
}
function pkBlockByKey(key) {
  return wbBlocks.filter(function (b) { return wbKeyOf(b) === String(key); })[0] || null;
}
function pkDefaultProps(component) {
  if (component === "heading") return { text: "Nový nadpis", level: 2 };
  if (component === "text") return { text: "Nový text…" };
  if (component === "button") return { text: "Tlačítko", href: "/" };
  if (component === "image") return { src: "", alt: "" };
  if (component === "card") return { title: "Karta", text: "Text karty…" };
  if (component === "spacer") return { size: "m" };
  return {};
}
function pkNewId() {
  var id;
  do {
    id = "c-" + Date.now().toString(36) + "-" + (++pkUid).toString(36) +
      Math.random().toString(36).slice(2, 8);
  } while (pkState && pkState.items.some(function (i) { return i.id === id; }));
  return id;
}
function pkNormalizeProps(component, props) {
  var p = props && typeof props === "object" ? props : {};
  function str(v) { return v == null ? "" : String(v); }
  if (component === "heading") {
    return { text: str(p.text), level: Number(p.level) === 3 ? 3 : 2 };
  }
  if (component === "text") return { text: str(p.text) };
  if (component === "button") return { text: str(p.text), href: str(p.href) };
  if (component === "image") return { src: str(p.src), alt: str(p.alt) };
  if (component === "card") return { title: str(p.title), text: str(p.text) };
  if (component === "spacer") {
    return { size: ["s", "m", "l"].indexOf(p.size) >= 0 ? p.size : "m" };
  }
  return {};
}
function pkNormalizeItems(raw) {
  var items = [];
  var seenBlocks = {};
  var seenIds = {};
  (Array.isArray(raw) ? raw : []).forEach(function (item) {
    if (!item || typeof item !== "object") return;
    if (item.type === "block" && item.key) {
      var key = String(item.key);
      if (seenBlocks[key]) return;
      seenBlocks[key] = 1;
      items.push({ type: "block", key: key });
    } else if (item.type === "custom" && PK_LABEL[item.component]) {
      var id = String(item.id || "");
      if (!/^c-[A-Za-z0-9_-]+$/.test(id) || seenIds[id]) id = pkNewId();
      seenIds[id] = 1;
      items.push({ type: "custom", id: id, component: item.component,
        props: pkNormalizeProps(item.component, item.props) });
    }
  });
  return items;
}
function pkSerialize() {
  return { version: 1, items: pkState.items.map(function (item) {
    if (item.type === "block") return { type: "block", key: item.key };
    return { type: "custom", id: item.id, component: item.component,
      props: pkNormalizeProps(item.component, item.props) };
  }) };
}
function pkIsDirty() {
  return !!(pkState && pkState.loaded &&
    JSON.stringify(pkSerialize()) !== pkState.savedJson);
}
function pkConfirmDiscard() {
  if (!pkIsDirty()) return true;
  return window.confirm(
    "Layout stránky má neuložené změny. Opravdu je zahodit a pokračovat?");
}
function pkLegalLocked() {
  return !!(pkState && pkState.meta && pkState.meta.legal && !wbIsAdmin());
}
function pkCanEdit() { return wbCanWrite() && !pkLegalLocked(); }
function pkValidate() {
  for (var i = 0; i < pkState.items.length; i++) {
    var item = pkState.items[i];
    if (item.type !== "custom") continue;
    var p = pkNormalizeProps(item.component, item.props);
    var label = PK_LABEL[item.component];
    if ((item.component === "heading" || item.component === "text" ||
        item.component === "button") && !p.text.trim()) {
      throw new Error(label + " nesmí mít prázdný text (položka " + (i + 1) + ").");
    }
    if (item.component === "button" && p.href.trim() &&
        !wbSafeUrl(p.href.trim(), "link")) {
      throw new Error("Adresa tlačítka musí být https, relativní, mailto: nebo tel: (položka " + (i + 1) + ").");
    }
    if (item.component === "image") {
      if (!p.src.trim()) throw new Error("Obrázek musí mít adresu src (položka " + (i + 1) + ").");
      if (!wbSafeUrl(p.src.trim(), "image")) {
        throw new Error("Adresa obrázku musí být https nebo relativní cesta (položka " + (i + 1) + ").");
      }
    }
    if (item.component === "card" && !p.title.trim()) {
      throw new Error("Karta musí mít titulek (položka " + (i + 1) + ").");
    }
  }
}
function pkLegalPayload() {
  if (!pkState.meta || !pkState.meta.legal) return {};
  var termsVersion = String(pkState.legalTerms || pkState.termsVersion ||
    wbTermsVersion || "").trim();
  if (!termsVersion) throw new Error("U právní stránky vyplňte verzi podmínek.");
  if (!pkState.legalAck) {
    throw new Error("U právní stránky potvrďte, že změnu smí provést jen administrátor a rozumíte jejímu dopadu.");
  }
  return { termsVersion: termsVersion, legalAck: true };
}
function pkApplyLayout(data) {
  var layout = data && data.layout && typeof data.layout === "object"
    ? data.layout : {};
  pkState.meta = layout;
  if (data && data.termsVersion) pkState.termsVersion = String(data.termsVersion);
  if (!pkState.legalTerms) {
    pkState.legalTerms = pkState.termsVersion || wbTermsVersion || "";
  }
  var source = layout.draft != null ? layout.draft
    : layout.published != null ? layout.published : null;
  if (source && Array.isArray(source.items)) {
    pkState.items = pkNormalizeItems(source.items);
  } else {
    pkState.items = wbBlocks.map(function (b) {
      return { type: "block", key: wbKeyOf(b) };
    });
  }
  pkState.savedJson = JSON.stringify(pkSerialize());
  if (pkState.selectedId &&
      !pkState.items.some(function (i) { return pkItemId(i) === pkState.selectedId; })) {
    pkState.selectedId = null;
  }
  pkState.loaded = true;
  pkState.error = "";
}
function pkLoad() {
  pkEnsureState();
  if (pkState.loading) return Promise.resolve();
  pkState.loading = true;
  pkState.error = "";
  var key = pkState.key;
  return wbApi(pkLayoutPath("")).then(function (data) {
    pkState.loading = false;
    if (pkState.key !== key) return;
    pkApplyLayout(data);
    if (wbMode === "puck" && !wbGlobal) wbRenderMain();
  }).catch(function (e) {
    pkState.loading = false;
    if (pkState.key !== key) return;
    pkState.loaded = false;
    pkState.error = e.message;
    if (wbMode === "puck" && !wbGlobal) wbRenderMain();
  });
}
function pkDirtyBadge() {
  var badge = document.getElementById("pkDirty");
  if (!badge) return;
  var dirty = pkIsDirty();
  badge.textContent = dirty ? "● Neuložené změny layoutu" : "Layout bez neuložených změn";
  badge.className = dirty ? "badge pending pk-dirty" : "badge pk-dirty";
}
function pkAfterChange(selectId, focusKind) {
  if (selectId !== undefined) pkState.selectedId = selectId;
  pkRenderCanvas();
  pkRenderProps();
  pkDirtyBadge();
  if (focusKind && pkState.selectedId && pkElById[pkState.selectedId]) {
    var target = pkElById[pkState.selectedId][focusKind];
    if (target && target.focus) target.focus();
  }
}
function pkSelect(id) {
  pkState.selectedId = id;
  pkState.showRevisions = false;
  pkRenderCanvas();
  pkRenderProps();
}
function pkInsertCustom(component, index) {
  if (!pkCanEdit()) return;
  var item = { type: "custom", id: pkNewId(), component: component,
    props: pkDefaultProps(component) };
  var at = index == null ? pkState.items.length
    : Math.max(0, Math.min(index, pkState.items.length));
  pkState.items.splice(at, 0, item);
  pkAfterChange(item.id, "root");
  var node = pkElById[item.id] && pkElById[item.id].root;
  if (node && node.scrollIntoView) {
    node.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}
function pkAddFromPalette(component) {
  var selected = pkState.items.findIndex(function (i) {
    return pkItemId(i) === pkState.selectedId;
  });
  pkInsertCustom(component, selected >= 0 ? selected + 1 : null);
}
function pkMove(index, delta) {
  var target = index + delta;
  if (!pkCanEdit() || target < 0 || target >= pkState.items.length) return;
  var item = pkState.items.splice(index, 1)[0];
  pkState.items.splice(target, 0, item);
  pkAfterChange(pkItemId(item), delta < 0 ? "up" : "down");
}
function pkMoveTo(from, to) {
  if (!pkCanEdit() || from === to || from < 0 || to < 0 ||
      from >= pkState.items.length) return;
  var item = pkState.items.splice(from, 1)[0];
  var at = Math.max(0, Math.min(to, pkState.items.length));
  pkState.items.splice(at, 0, item);
  pkAfterChange(pkItemId(item), "root");
}
function pkDuplicate(item) {
  if (!pkCanEdit() || item.type !== "custom") return;
  var copy = { type: "custom", id: pkNewId(), component: item.component,
    props: pkNormalizeProps(item.component,
      JSON.parse(JSON.stringify(item.props || {}))) };
  var index = pkState.items.indexOf(item);
  pkState.items.splice(index + 1, 0, copy);
  pkAfterChange(copy.id, "root");
}
function pkRemove(item) {
  if (!pkCanEdit()) return;
  var index = pkState.items.indexOf(item);
  if (index < 0) return;
  pkState.items.splice(index, 1);
  var next = pkState.items[Math.min(index, pkState.items.length - 1)];
  pkAfterChange(next ? pkItemId(next) : null, "root");
}
function pkCustomPreview(item) {
  var p = pkNormalizeProps(item.component, item.props);
  var box = el("div", null, "pk-custom");
  if (item.component === "heading") {
    box.appendChild(el(p.level === 3 ? "h3" : "h2",
      p.text || "(prázdný nadpis)", "pk-c-heading pk-h" + p.level));
  } else if (item.component === "text") {
    box.appendChild(el("p", p.text || "(prázdný text)", "pk-c-text"));
  } else if (item.component === "button") {
    box.appendChild(el("span", p.text || "(tlačítko)", "pk-c-button"));
    if (p.href) box.appendChild(el("span", p.href, "wb-el-sub"));
  } else if (item.component === "image") {
    if (p.src && wbSafeUrl(p.src, "image")) {
      var img = document.createElement("img");
      img.src = wbResolveUrl({ lang: wbFilter.lang, page: wbFilter.page }, p.src);
      img.alt = p.alt || "";
      img.loading = "lazy";
      img.className = "wb-el-img";
      box.appendChild(img);
    } else {
      box.appendChild(el("span",
        p.src ? "Obrázek se nenáhledne: adresa není bezpečná (https nebo relativní)."
          : "Obrázek zatím bez adresy — doplňte src v panelu vlastností.", "warn"));
      if (p.src) box.appendChild(el("span", p.src, "wb-el-sub"));
    }
    if (p.alt) box.appendChild(el("span", p.alt, "wb-el-sub"));
  } else if (item.component === "card") {
    var card = el("div", null, "pk-c-card");
    card.appendChild(el("b", p.title || "(karta bez titulku)"));
    if (p.text) card.appendChild(el("p", p.text, "pk-c-text"));
    box.appendChild(card);
  } else if (item.component === "divider") {
    box.appendChild(el("hr", null, "pk-c-divider"));
  } else if (item.component === "spacer") {
    box.appendChild(el("div",
      "Mezera " + ({ s: "malá", m: "střední", l: "velká" }[p.size] || p.size),
      "pk-c-spacer pk-spacer-" + p.size));
  }
  return box;
}
function pkBlockPreview(block) {
  var parts = wbValueParts(block, wbCurrentValue(block));
  var box = el("div", null, "pk-block-preview");
  if (block.legal && !wbIsAdmin()) {
    box.appendChild(el("span", "⚠ Právní blok — jen administrátor", "warn"));
    return box;
  }
  var heading = wbHeadingLevel(block);
  if (heading) box.classList.add("wb-" + heading);
  if (parts.base === "image") {
    if (wbSafeUrl(parts.main, "image")) {
      var img = document.createElement("img");
      img.src = wbResolveUrl(block, parts.main);
      img.alt = parts.extra || "";
      img.loading = "lazy";
      img.className = "wb-el-img";
      box.appendChild(img);
    } else {
      box.appendChild(el("span", "Obrázek: " + parts.main));
    }
    if (parts.extra) box.appendChild(el("span", parts.extra, "wb-el-sub"));
  } else if (parts.base === "link") {
    box.appendChild(el("span", parts.main || "(bez textu odkazu)", "wb-el-link"));
    if (parts.extra) box.appendChild(el("span", parts.extra, "wb-el-sub"));
  } else {
    var prefix = block.section === "meta"
      ? String(block.label || "meta").split(":")[0] + ": " : "";
    box.appendChild(el("span", prefix + (parts.main || "(prázdné)"), "wb-el-text"));
    if (parts.hasAttr && !parts.attrOnly && parts.attrValue) {
      box.appendChild(el("span",
        (parts.attrName || "atribut") + ": " + parts.attrValue, "wb-el-sub"));
    }
  }
  return box;
}
function pkClearDropMarks() {
  var marked = document.querySelectorAll(".pk-drop-before, .pk-drop-after");
  Array.prototype.forEach.call(marked, function (node) {
    node.classList.remove("pk-drop-before");
    node.classList.remove("pk-drop-after");
  });
}
function pkItemNode(item, index) {
  var id = pkItemId(item);
  var block = item.type === "block" ? pkBlockByKey(item.key) : null;
  var node = el("div", null, "pk-item");
  if (id === pkState.selectedId) node.classList.add("pk-selected");
  if (block && block.legal) node.classList.add("wb-legal");
  node.tabIndex = 0;
  node.setAttribute("role", "button");
  node.setAttribute("aria-pressed", id === pkState.selectedId ? "true" : "false");
  var title = item.type === "custom"
    ? PK_LABEL[item.component]
    : block ? (block.label || item.key) : "Prvek stránky (chybí v náhledu)";
  node.setAttribute("aria-label",
    "Položka layoutu " + (index + 1) + ": " + title +
    ". Enter vybere, Alt a šipky nahoru/dolů přesunou.");
  if (pkCanEdit()) node.draggable = true;
  var head = el("div", null, "pk-item-head");
  var handle = el("span", "⠿", "pk-handle");
  handle.title = "Přetáhnout pro změnu pořadí";
  handle.setAttribute("aria-hidden", "true");
  head.appendChild(handle);
  head.appendChild(el("span", String(index + 1) + ". " + title, "pk-item-title"));
  if (item.type === "custom") head.appendChild(el("span", "vlastní", "badge"));
  if (block && wbHasDraftChanges(block)) {
    head.appendChild(el("span", "koncept prvku", "badge pending"));
  }
  if (block && block.legal) head.appendChild(el("span", "právní", "badge sensitive"));
  var up = el("button", "↑", "pk-move");
  up.type = "button";
  up.title = "Posunout nahoru";
  up.setAttribute("aria-label", "Posunout položku " + (index + 1) + " nahoru");
  up.disabled = !pkCanEdit() || index === 0;
  up.addEventListener("click", function (ev) {
    ev.stopPropagation();
    pkMove(index, -1);
  });
  var down = el("button", "↓", "pk-move");
  down.type = "button";
  down.title = "Posunout dolů";
  down.setAttribute("aria-label", "Posunout položku " + (index + 1) + " dolů");
  down.disabled = !pkCanEdit() || index === pkState.items.length - 1;
  down.addEventListener("click", function (ev) {
    ev.stopPropagation();
    pkMove(index, 1);
  });
  head.appendChild(up);
  head.appendChild(down);
  node.appendChild(head);
  node.appendChild(item.type === "custom" ? pkCustomPreview(item)
    : block ? pkBlockPreview(block)
    : el("p", "Tenhle prvek už v náhledu stránky není (klíč " + item.key +
        "). Z layoutu ho můžete odebrat v panelu vlastností.", "warn"));
  node.addEventListener("click", function () { pkSelect(id); });
  node.addEventListener("keydown", function (ev) {
    if (ev.altKey && (ev.key === "ArrowUp" || ev.key === "ArrowDown")) {
      ev.preventDefault();
      pkState.selectedId = id;
      pkMove(index, ev.key === "ArrowUp" ? -1 : 1);
    } else if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      pkSelect(id);
    }
  });
  node.addEventListener("dragstart", function (ev) {
    pkDrag = { kind: "item", index: index, id: id };
    if (ev.dataTransfer) {
      ev.dataTransfer.effectAllowed = "move";
      try { ev.dataTransfer.setData("text/plain", "puck-item:" + id); } catch (e) {}
    }
    node.classList.add("pk-dragging");
  });
  node.addEventListener("dragend", function () {
    pkDrag = null;
    node.classList.remove("pk-dragging");
    pkClearDropMarks();
  });
  node.addEventListener("dragover", function (ev) {
    if (!pkDrag || !pkCanEdit()) return;
    ev.preventDefault();
    if (ev.dataTransfer) {
      ev.dataTransfer.dropEffect = pkDrag.kind === "palette" ? "copy" : "move";
    }
    var rect = node.getBoundingClientRect();
    var after = ev.clientY > rect.top + rect.height / 2;
    pkClearDropMarks();
    node.classList.add(after ? "pk-drop-after" : "pk-drop-before");
    node.setAttribute("data-pk-after", after ? "1" : "0");
  });
  node.addEventListener("dragleave", function () {
    node.classList.remove("pk-drop-before");
    node.classList.remove("pk-drop-after");
  });
  node.addEventListener("drop", function (ev) {
    if (!pkDrag || !pkCanEdit()) return;
    ev.preventDefault();
    ev.stopPropagation();
    var after = node.getAttribute("data-pk-after") === "1";
    var at = index + (after ? 1 : 0);
    var drag = pkDrag;
    pkDrag = null;
    pkClearDropMarks();
    if (drag.kind === "palette") {
      pkInsertCustom(drag.component, at);
    } else if (drag.kind === "item") {
      pkMoveTo(drag.index, drag.index < at ? at - 1 : at);
    }
  });
  pkElById[id] = { root: node, up: up, down: down };
  if (item.type === "block") wbElByKey[item.key] = node;
  return node;
}
function pkRenderCanvas() {
  var host = document.getElementById("pkCanvas");
  if (!host) return;
  host.textContent = "";
  pkElById = {};
  var pageBox = el("div", null, "wb-page pk-page");
  var bar = el("div", null, "wb-page-bar");
  bar.appendChild(el("span", wbLiveUrl(wbFilter.lang, wbFilter.page), "wb-page-url"));
  bar.appendChild(el("span",
    pkDevice === "mobile" ? "plátno — mobil" : "plátno — desktop", "badge"));
  pageBox.appendChild(bar);
  var canvas = el("div", null, "pk-canvas");
  canvas.setAttribute("aria-label",
    "Plátno stránky: položky layoutu v pořadí, přetahováním změníte pořadí");
  if (!pkState.items.length) {
    canvas.appendChild(el("p",
      "Plátno je prázdné. Přidejte komponentu z palety, nebo prvek stránky níže.", "muted"));
  }
  pkState.items.forEach(function (item, index) {
    canvas.appendChild(pkItemNode(item, index));
  });
  canvas.addEventListener("dragover", function (ev) {
    if (pkDrag && pkCanEdit()) ev.preventDefault();
  });
  canvas.addEventListener("drop", function (ev) {
    if (!pkDrag || !pkCanEdit()) return;
    ev.preventDefault();
    var drag = pkDrag;
    pkDrag = null;
    pkClearDropMarks();
    if (drag.kind === "palette") pkInsertCustom(drag.component, null);
    else if (drag.kind === "item") pkMoveTo(drag.index, pkState.items.length - 1);
  });
  pageBox.appendChild(canvas);
  host.appendChild(pageBox);
  var inLayout = {};
  pkState.items.forEach(function (item) {
    if (item.type === "block") inLayout[item.key] = 1;
  });
  var missing = wbBlocks.filter(function (b) { return !inLayout[wbKeyOf(b)]; });
  if (missing.length) {
    var box = el("div", null, "pk-missing");
    box.appendChild(el("h3", "Prvky stránky mimo layout (" + missing.length + ")"));
    box.appendChild(el("p",
      "Tyhle prvky na stránce jsou, ale v layoutu chybí (např. nově přidané). " +
      "Přidáním se zařadí na konec plátna; pořadí pak upravíte přetažením.", "muted"));
    missing.forEach(function (block) {
      var row = el("div", null, "row pk-missing-row");
      row.appendChild(el("span", block.label || wbKeyOf(block)));
      var add = el("button", "Přidat do layoutu");
      add.type = "button";
      add.disabled = !pkCanEdit();
      add.addEventListener("click", function () {
        pkState.items.push({ type: "block", key: wbKeyOf(block) });
        pkAfterChange("block:" + wbKeyOf(block), "root");
      });
      row.appendChild(add);
      box.appendChild(row);
    });
    host.appendChild(box);
  }
}
function pkTextField(label, value, maxLength, onInput, multiline) {
  var input;
  if (multiline) {
    input = document.createElement("textarea");
    input.rows = value && value.length > 160 ? 6 : 3;
  } else {
    input = document.createElement("input");
    input.type = "text";
    input.style.width = "100%";
  }
  input.id = "pkField" + (++wbUid);
  input.maxLength = maxLength;
  input.value = value || "";
  input.disabled = !pkCanEdit();
  input.setAttribute("aria-label", label);
  input.addEventListener("input", function () {
    onInput(input.value);
    pkRenderCanvas();
    pkDirtyBadge();
  });
  return cmsField(label, input);
}
function pkSelectField(label, value, options, onChange) {
  var select = document.createElement("select");
  select.id = "pkField" + (++wbUid);
  select.style.width = "100%";
  select.disabled = !pkCanEdit();
  select.setAttribute("aria-label", label);
  options.forEach(function (pair) {
    var o = el("option", pair[1]);
    o.value = String(pair[0]);
    if (String(value) === String(pair[0])) o.selected = true;
    select.appendChild(o);
  });
  select.value = String(value);
  select.addEventListener("change", function () {
    onChange(select.value);
    pkRenderCanvas();
    pkDirtyBadge();
  });
  return cmsField(label, select);
}
function pkPropsCustom(host, item) {
  var p = item.props;
  host.appendChild(el("h3", "Vlastnosti: " + PK_LABEL[item.component]));
  if (item.component === "heading") {
    host.appendChild(pkTextField("Text nadpisu", p.text, 300,
      function (v) { p.text = v; }));
    host.appendChild(pkSelectField("Úroveň nadpisu", p.level,
      [[2, "H2 — hlavní nadpis sekce"], [3, "H3 — podnadpis"]],
      function (v) { p.level = Number(v) === 3 ? 3 : 2; }));
  } else if (item.component === "text") {
    host.appendChild(pkTextField("Text odstavce", p.text, 5000,
      function (v) { p.text = v; }, true));
  } else if (item.component === "button") {
    host.appendChild(pkTextField("Text tlačítka", p.text, 120,
      function (v) { p.text = v; }));
    host.appendChild(pkTextField(
      "Adresa odkazu (href; https, relativní, mailto: nebo tel:)", p.href, 2048,
      function (v) { p.href = v; }));
  } else if (item.component === "image") {
    host.appendChild(pkTextField(
      "Obrázek — adresa (src; https nebo relativní cesta)", p.src, 2048,
      function (v) { p.src = v; }));
    host.appendChild(pkTextField("Alternativní text (alt)", p.alt, 500,
      function (v) { p.alt = v; }));
  } else if (item.component === "card") {
    host.appendChild(pkTextField("Titulek karty", p.title, 200,
      function (v) { p.title = v; }));
    host.appendChild(pkTextField("Text karty", p.text, 2000,
      function (v) { p.text = v; }, true));
  } else if (item.component === "divider") {
    host.appendChild(el("p", "Oddělovač nemá žádné vlastnosti.", "muted"));
  } else if (item.component === "spacer") {
    host.appendChild(pkSelectField("Velikost mezery", p.size,
      [["s", "Malá (s)"], ["m", "Střední (m)"], ["l", "Velká (l)"]],
      function (v) { p.size = v; }));
  }
  var row = el("div", null, "row");
  var duplicate = el("button", "Duplikovat");
  duplicate.type = "button";
  duplicate.disabled = !pkCanEdit();
  duplicate.addEventListener("click", function () { pkDuplicate(item); });
  row.appendChild(duplicate);
  var remove = el("button", "Smazat komponentu");
  remove.type = "button";
  remove.disabled = !pkCanEdit();
  remove.addEventListener("click", function () {
    if (window.confirm("Smazat vlastní komponentu „" +
        PK_LABEL[item.component] + "“ z layoutu?")) pkRemove(item);
  });
  row.appendChild(remove);
  host.appendChild(row);
}
function pkPropsBlock(host, item, block) {
  host.appendChild(el("h3", "Prvek stránky: " + (block.label || item.key)));
  host.appendChild(el("div",
    [block.lang, block.page, block.section,
     WB_KIND[block.kind] || block.kind, wbStatusText(block)]
      .filter(Boolean).join(" · "), "muted"));
  host.appendChild(el("p",
    "Obsah prvku se upravuje ve stávajícím editoru prvku (koncept → náhled → " +
    "publikace prvku). Tady v Puck editoru měníte jen jeho pořadí v layoutu " +
    "šipkami nahoru/dolů nebo přetažením.", "muted"));
  if (block.legal) {
    host.appendChild(el("p",
      "⚠ Právní blok: upravovat a publikovat ho smí jen administrátor, " +
      "s verzí podmínek a potvrzením v editoru prvku.", "warn"));
  }
  var row = el("div", null, "row");
  var edit = el("button", "Upravit obsah prvku (editor prvku)", "primary");
  edit.type = "button";
  edit.addEventListener("click", function () {
    var editorBox = el("div");
    host.textContent = "";
    host.appendChild(editorBox);
    wbEditor(block, editorBox);
    var backRow = el("div", null, "row");
    var back = el("button", "Zpět do Puck editoru");
    back.type = "button";
    back.addEventListener("click", function () { pkRenderProps(); });
    backRow.appendChild(back);
    host.appendChild(backRow);
  });
  row.appendChild(edit);
  host.appendChild(row);
}
function pkRenderProps() {
  var host = document.getElementById("pkProps");
  if (!host) return;
  host.textContent = "";
  if (pkState.showRevisions) { pkRenderRevisions(host); return; }
  var item = pkState.items.filter(function (i) {
    return pkItemId(i) === pkState.selectedId;
  })[0];
  if (!item) {
    host.appendChild(el("h3", "Vlastnosti"));
    host.appendChild(el("p",
      "Klikněte na položku na plátně a tady upravíte její vlastnosti. " +
      "Komponentu z palety přidáte kliknutím (za vybranou položku, jinak na " +
      "konec) nebo přetažením na plátno. Pořadí mění přetažení, tlačítka " +
      "↑ ↓ i Alt + šipky na vybrané položce.", "muted"));
    return;
  }
  if (item.type === "custom") { pkPropsCustom(host, item); return; }
  var block = pkBlockByKey(item.key);
  if (block) { pkPropsBlock(host, item, block); return; }
  host.appendChild(el("h3", "Prvek stránky chybí v náhledu"));
  host.appendChild(el("p", "Klíč bloku: " + item.key, "muted"));
  host.appendChild(el("p",
    "Prvek už na stránce není. Odebráním z layoutu se nic na webu nesmaže, " +
    "jen layout přestane odkazovat na neexistující prvek.", "muted"));
  var row = el("div", null, "row");
  var remove = el("button", "Odebrat z layoutu");
  remove.type = "button";
  remove.disabled = !pkCanEdit();
  remove.addEventListener("click", function () { pkRemove(item); });
  row.appendChild(remove);
  host.appendChild(row);
}
function pkSaveDraft() {
  pkValidate();
  var payload = { layout: pkSerialize() };
  var legal = pkLegalPayload();
  Object.keys(legal).forEach(function (k) { payload[k] = legal[k]; });
  var sentJson = JSON.stringify(payload.layout);
  return wbApi(pkLayoutPath(""), {
    method: "PUT", body: JSON.stringify(payload)
  }).then(function (data) {
    if (data && data.layout && data.layout.draft &&
        Array.isArray(data.layout.draft.items)) {
      pkApplyLayout(data);
    } else {
      if (data && data.layout) pkState.meta = data.layout;
      if (data && data.termsVersion) pkState.termsVersion = String(data.termsVersion);
      pkState.savedJson = sentJson;
    }
    pkState.legalAck = false;
  });
}
function pkPublish() {
  var legal;
  try {
    pkValidate();
    legal = pkLegalPayload();
  } catch (e) { setMsg(e.message, "err"); return; }
  if (!window.confirm("Publikovat layout stránky " + wbFilter.page +
      " (" + wbFilter.lang + ") na web?" +
      (pkIsDirty() ? " Neuložené změny se nejdřív uloží jako koncept." : "") +
      (pkState.meta && pkState.meta.legal
        ? " Jde o právní stránku, verze podmínek " + legal.termsVersion + "." : ""))) {
    return;
  }
  var chain = pkIsDirty() ? pkSaveDraft() : Promise.resolve();
  chain.then(function () {
    var payload = {};
    Object.keys(legal).forEach(function (k) { payload[k] = legal[k]; });
    return wbApi(pkLayoutPath("publish"), {
      method: "POST", body: JSON.stringify(payload)
    });
  }).then(function () {
    pkState.legalAck = false;
    setMsg("Layout stránky " + wbFilter.page + " (" + wbFilter.lang +
      ") publikován na web.", "ok");
    pkState.loaded = false;
    return pkLoad();
  }).catch(function (e) {
    setMsg("Publikace layoutu se nezdařila: " + e.message, "err");
    pkDirtyBadge();
  });
}
function pkRenderRevisions(host) {
  host.appendChild(el("h3", "Historie revizí layoutu"));
  var backRow = el("div", null, "row");
  var back = el("button", "Zpět na vlastnosti");
  back.type = "button";
  back.addEventListener("click", function () {
    pkState.showRevisions = false;
    pkRenderProps();
  });
  backRow.appendChild(back);
  host.appendChild(backRow);
  var list = el("div");
  list.appendChild(el("p", "Načítám historii revizí layoutu…", "muted"));
  host.appendChild(list);
  wbApi(pkLayoutPath("revisions")).then(function (data) {
    list.textContent = "";
    var revisions = data.revisions || data.items || [];
    if (!revisions.length) {
      list.appendChild(el("p", "Zatím žádná revize layoutu.", "muted"));
    }
    revisions.forEach(function (r) {
      var card = el("div", null, "vol-card pk-revision");
      var count = r.layout && Array.isArray(r.layout.items) ? r.layout.items.length
        : Array.isArray(r.items) ? r.items.length : null;
      var meta = [fmtDate(r.createdAt),
        ROLE_LABEL[r.editorRole || r.createdByRole || r.role] ||
          r.editorRole || r.createdByRole || r.role || r.draftBy || r.createdBy || "—",
        WB_STATUS[r.status] || r.status || r.action || "revize"];
      if (count != null) meta.push(count + " položek");
      if (r.termsVersion) meta.push("verze podmínek " + r.termsVersion);
      card.appendChild(el("div", meta.filter(Boolean).join(" · "), "muted"));
      if (wbCanPublish() && !pkLegalLocked() && (r.id != null || r.revisionId != null)) {
        var row = el("div", null, "row");
        var revert = el("button", "Vrátit layout na tuto revizi");
        revert.type = "button";
        revert.addEventListener("click", function () {
          var legal;
          try { legal = pkLegalPayload(); }
          catch (e) { setMsg(e.message, "err"); return; }
          if (pkIsDirty() && !window.confirm(
              "Layout má neuložené změny; návrat na revizi je zahodí. Pokračovat?")) return;
          if (!window.confirm("Opravdu vrátit layout stránky " + wbFilter.page +
              " na vybranou revizi?" +
              (pkState.meta && pkState.meta.legal
                ? " Jde o právní stránku; akce se audituje." : ""))) return;
          var payload = { revisionId: r.id != null ? r.id : r.revisionId };
          Object.keys(legal).forEach(function (k) { payload[k] = legal[k]; });
          wbApi(pkLayoutPath("revert"), {
            method: "POST", body: JSON.stringify(payload)
          }).then(function () {
            pkState.legalAck = false;
            pkState.showRevisions = false;
            setMsg("Layout stránky " + wbFilter.page +
              " byl vrácen na revizi (revert).", "ok");
            pkState.loaded = false;
            return pkLoad();
          }).catch(function (e) {
            setMsg("Návrat layoutu se nezdařil: " + e.message, "err");
          });
        });
        row.appendChild(revert);
        card.appendChild(row);
      }
      list.appendChild(card);
    });
    if (!wbCanPublish()) {
      list.appendChild(el("p",
        "Návrat na revizi smí jen editor s web.content.publish (právní stránku jen administrátor).",
        "muted"));
    }
  }).catch(function (e) {
    list.textContent = "";
    list.appendChild(el("p",
      "Revize layoutu se nepodařilo načíst: " + e.message, "err"));
  });
}
function pkPaletteNode() {
  var box = el("div", null, "pk-palette");
  box.appendChild(el("h3", "Paleta komponent"));
  box.appendChild(el("p",
    "Kliknutím přidáte za vybranou položku, přetažením na místo na plátně.",
    "muted pk-palette-hint"));
  PK_COMPONENTS.forEach(function (pair) {
    var b = el("button", null, "pk-palette-item");
    b.type = "button";
    b.disabled = !pkCanEdit();
    b.draggable = pkCanEdit();
    b.setAttribute("aria-label", "Přidat komponentu: " + pair[1]);
    b.appendChild(el("span", pair[1], "pk-palette-name"));
    b.appendChild(el("span", pair[2], "pk-palette-desc"));
    b.addEventListener("click", function () { pkAddFromPalette(pair[0]); });
    b.addEventListener("dragstart", function (ev) {
      pkDrag = { kind: "palette", component: pair[0] };
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = "copy";
        try {
          ev.dataTransfer.setData("text/plain", "puck-palette:" + pair[0]);
        } catch (e) {}
      }
    });
    b.addEventListener("dragend", function () {
      pkDrag = null;
      pkClearDropMarks();
    });
    box.appendChild(b);
  });
  return box;
}
function pkActionsNode() {
  var box = el("div", null, "pk-actions");
  var row = el("div", null, "row");
  [["desktop", "Náhled: desktop"], ["mobile", "Náhled: mobil"]].forEach(function (pair) {
    var b = el("button", pair[1], pkDevice === pair[0] ? "primary" : "");
    b.type = "button";
    b.setAttribute("aria-pressed", pkDevice === pair[0] ? "true" : "false");
    b.addEventListener("click", function () {
      pkDevice = pair[0];
      wbRenderMain();
    });
    row.appendChild(b);
  });
  var dirty = el("span", "", "badge pk-dirty");
  dirty.id = "pkDirty";
  dirty.setAttribute("role", "status");
  row.appendChild(dirty);
  box.appendChild(row);
  var meta = pkState.meta || {};
  var metaText = ["layout stránky " + wbFilter.page + " (" + wbFilter.lang + ")",
    WB_STATUS[meta.status] || meta.status || "",
    meta.draft ? "koncept layoutu uložen" : "bez uloženého konceptu layoutu",
    meta.published ? "publikovaný layout existuje" : "zatím nepublikováno",
    meta.draftBy ? "koncept od: " + meta.draftBy : "",
    pkState.items.length + " položek"].filter(Boolean).join(" · ");
  box.appendChild(el("p", metaText, "muted pk-meta"));
  if (meta.legal) {
    box.appendChild(el("p",
      "⚠ Právní stránka: layout smí zobrazit, upravovat a publikovat jen " +
      "administrátor. Před uložením, publikací i návratem na revizi vyplňte " +
      "verzi podmínek a výslovně potvrďte. Akce se audituje.", "warn"));
    var legal = wbLegalFields({ termsVersion: pkState.termsVersion });
    legal.terms.value = pkState.legalTerms || pkState.termsVersion || wbTermsVersion || "";
    legal.confirm.checked = !!pkState.legalAck;
    legal.terms.addEventListener("input", function () {
      pkState.legalTerms = legal.terms.value;
    });
    legal.confirm.addEventListener("change", function () {
      pkState.legalAck = legal.confirm.checked;
    });
    box.appendChild(legal.node);
  }
  var actions = el("div", null, "row pk-action-row");
  if (wbCanWrite()) {
    var save = el("button", "Uložit koncept layoutu", "primary");
    save.type = "button";
    save.addEventListener("click", function () {
      save.disabled = true;
      var pending;
      try { pending = pkSaveDraft(); }
      catch (e) { save.disabled = false; setMsg(e.message, "err"); return; }
      pending.then(function () {
        setMsg("Koncept layoutu stránky " + wbFilter.page + " (" + wbFilter.lang +
          ") uložen; na webu se projeví až po publikaci.", "ok");
        wbRenderMain();
      }).catch(function (e) {
        save.disabled = false;
        setMsg("Uložení konceptu layoutu se nezdařilo: " + e.message, "err");
      });
    });
    actions.appendChild(save);
  } else {
    actions.appendChild(el("span",
      "Koncept layoutu smí ukládat jen editor s web.content.write (právní stránku jen administrátor).",
      "muted"));
  }
  if (wbCanPublish()) {
    var publish = el("button", "Publikovat layout", "primary");
    publish.type = "button";
    publish.addEventListener("click", pkPublish);
    actions.appendChild(publish);
  }
  var revisions = el("button", "Historie revizí layoutu");
  revisions.type = "button";
  revisions.addEventListener("click", function () {
    pkState.showRevisions = true;
    pkRenderProps();
    var props = document.getElementById("pkProps");
    if (props && props.scrollIntoView && window.innerWidth <= 1100) {
      props.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
  actions.appendChild(revisions);
  var reload = el("button", "Načíst znovu");
  reload.type = "button";
  reload.addEventListener("click", function () {
    if (!pkConfirmDiscard()) return;
    pkState.loaded = false;
    pkState.showRevisions = false;
    wbLoadPage(null);
  });
  actions.appendChild(reload);
  box.appendChild(actions);
  return box;
}
function pkRenderMain(box) {
  pkEnsureState();
  if (!pkUnloadBound) {
    pkUnloadBound = true;
    window.addEventListener("beforeunload", function (ev) {
      if (pkIsDirty()) {
        ev.preventDefault();
        ev.returnValue = "";
      }
    });
  }
  var count = document.getElementById("wbCount");
  if (count) {
    count.textContent = "Puck editor (přetahování): stránka " + wbFilter.page +
      " (" + wbFilter.lang + ") — paleta komponent, plátno v pořadí layoutu " +
      "a panel vlastností. Obsah existujících prvků upravíte kliknutím na " +
      "položku a tlačítkem v panelu vlastností.";
  }
  if (pkState.error && !pkState.loaded) {
    box.appendChild(el("p",
      "Layout stránky se nepodařilo načíst: " + pkState.error, "err"));
    var retry = el("button", "Zkusit načíst layout znovu", "primary");
    retry.type = "button";
    retry.addEventListener("click", function () {
      pkState.error = "";
      wbRenderMain();
    });
    box.appendChild(retry);
    return;
  }
  if (!pkState.loaded) {
    box.appendChild(el("p", "Načítám layout stránky…", "muted"));
    pkLoad();
    return;
  }
  if (pkLegalLocked()) {
    box.appendChild(el("p",
      "⚠ Právní stránka: layout smí zobrazit, upravovat a publikovat jen " +
      "administrátor. Nejste administrátor, proto layout nevidíte.", "warn"));
    return;
  }
  var root = el("div", null, "pk-root");
  root.appendChild(pkActionsNode());
  var grid = el("div", null, "pk-grid");
  grid.appendChild(pkPaletteNode());
  var canvasWrap = el("div", null,
    "pk-canvas-wrap" + (pkDevice === "mobile" ? " pk-canvas-mobile" : " pk-canvas-desktop"));
  canvasWrap.id = "pkCanvas";
  grid.appendChild(canvasWrap);
  var props = el("div", null, "pk-props wb-editor");
  props.id = "pkProps";
  grid.appendChild(props);
  root.appendChild(grid);
  box.appendChild(root);
  pkRenderCanvas();
  pkRenderProps();
  pkDirtyBadge();
}
function wbRenderMain() {
  var box = document.getElementById("wbMain");
  if (!box) return;
  box.textContent = "";
  wbElByKey = {};
  if (wbMode === "puck" && !wbGlobal) { pkRenderMain(box); return; }
  var items = wbFilteredBlocks();
  var count = document.getElementById("wbCount");
  if (count) {
    count.textContent = wbGlobal
      ? "Výsledky hledání ve všech stránkách (" + wbFilter.lang + "): zobrazeno " +
        items.length + " z " + wbBlocks.length + " nalezených prvků. Kliknutím na prvek ho upravíte."
      : "Stránka " + wbFilter.page + " (" + wbFilter.lang + "): zobrazeno " +
        items.length + " z " + wbBlocks.length +
        " prvků. Klikněte na prvek v náhledu stránky a upravte ho v editoru.";
  }
  if (!items.length) {
    box.appendChild(el("p", wbBlocks.length
      ? "Filtru neodpovídá žádný prvek webu."
      : "Zatím žádné prvky webu. Bloky stránek se tu zobrazí podle oprávnění web.content.*.", "muted"));
    return;
  }
  if (wbMode === "list" || wbGlobal) {
    items.forEach(function (b) { box.appendChild(wbCard(b)); });
    return;
  }
  var pageBox = el("div", null, "wb-page");
  var bar = el("div", null, "wb-page-bar");
  bar.appendChild(el("span", wbLiveUrl(wbFilter.lang, wbFilter.page), "wb-page-url"));
  bar.appendChild(el("span", "náhled z bloků — klikací", "badge"));
  pageBox.appendChild(bar);
  var currentSection = null;
  var sectionBox = null;
  items.forEach(function (b) {
    if (b.section !== currentSection) {
      currentSection = b.section;
      sectionBox = el("div", null, "wb-section");
      sectionBox.appendChild(el("div", currentSection || "obsah", "wb-section-name"));
      pageBox.appendChild(sectionBox);
    }
    sectionBox.appendChild(wbVisualElement(b));
  });
  box.appendChild(pageBox);
}
function wbPageOptions() {
  return wbPages.filter(function (p) { return p.lang === wbFilter.lang; });
}
function wbOpenPage(lang, page, mode) {
  if (!pkConfirmDiscard()) { wbRenderShell(); wbRenderMain(); return; }
  wbFilter.lang = lang;
  wbFilter.page = page;
  wbFilter.section = "";
  wbFilter.kind = "";
  wbFilter.status = "";
  wbFilter.q = "";
  wbMode = mode || "visual";
  wbGlobal = false;
  wbSelectedKey = null;
  wbRenderShell();
  wbLoadPage(null);
  var host = document.getElementById(wbHostId);
  if (host && host.scrollIntoView) host.scrollIntoView();
}
function wbRenderPagesOverview(box) {
  var pages = wbPageOptions();
  var drafts = pages.reduce(function (a, p) { return a + (p.drafts || 0); }, 0);
  var legal = pages.filter(function (p) { return p.legalBlocks; }).length;
  var wrap = el("div", null, "wb-overview");
  wrap.appendChild(el("h3", "Přehled webu a seznam stránek (" + wbFilter.lang + ")"));
  wrap.appendChild(el("p",
    "Stránek: " + pages.length + " · prvků s konceptem: " + drafts +
    " · právních stránek: " + legal + ". Každá stránka i prvek se " +
    "upravuje přes koncept a schválení jiným editorem; právní texty " +
    "jen administrátor s potvrzením a verzí podmínek.", "muted"));
  var details = document.createElement("details");
  details.className = "wb-pages-box";
  if (window.innerWidth > 900) details.open = true;
  details.appendChild(el("summary",
    "Seznam stránek webu (" + wbFilter.lang + ", " + pages.length + ")"));
  var list = el("div", null, "wb-pages-list");
  pages.forEach(function (p) {
    var row = el("div", null, "wb-page-row");
    var main = el("button", null, "wb-page-main");
    main.type = "button";
    main.appendChild(el("b", p.page + " "));
    main.appendChild(el("span",
      p.blocks + " prvků" +
      (p.drafts ? " · " + p.drafts + " konceptů" : "") +
      (p.legalBlocks ? " · právní (" + p.legalBlocks + ")" : ""), "muted"));
    main.setAttribute("aria-label",
      "Otevřít stránku " + p.page + " v editoru prvků");
    if (p.page === wbFilter.page) main.setAttribute("aria-current", "page");
    main.addEventListener("click", function () {
      wbOpenPage(p.lang, p.page, "visual");
    });
    row.appendChild(main);
    var puck = el("button", "Puck"); puck.type = "button";
    puck.setAttribute("aria-label", "Puck editor stránky " + p.page);
    puck.addEventListener("click", function () {
      wbOpenPage(p.lang, p.page, "puck");
    });
    row.appendChild(puck);
    var live = el("a", "Živá", "surfacelink");
    live.href = wbLiveUrl(p.lang, p.page);
    live.target = "_blank"; live.rel = "noopener noreferrer";
    live.setAttribute("aria-label", "Živá stránka " + p.page);
    row.appendChild(live);
    list.appendChild(row);
  });
  details.appendChild(list);
  wrap.appendChild(details);
  box.appendChild(wrap);
}
function wbRenderShell() {
  var box = document.getElementById(wbHostId);
  if (!box) return;
  box.textContent = "";
  wbRenderPagesOverview(box);
  var toolbar = el("div", null, "wb-toolbar");
  var lang = document.createElement("select");
  lang.setAttribute("aria-label", "Jazyk stránky");
  [["cs", "Čeština (cs)"], ["sk", "Slovenčina (sk)"]].forEach(function (pair) {
    var o = el("option", pair[1]); o.value = pair[0];
    if (wbFilter.lang === pair[0]) o.selected = true;
    lang.appendChild(o);
  });
  lang.addEventListener("change", function () {
    if (!pkConfirmDiscard()) { wbRenderShell(); wbRenderMain(); return; }
    wbFilter.lang = lang.value;
    wbGlobal = false;
    var pages = wbPageOptions();
    var index = pages.filter(function (p) { return p.page === "index"; })[0];
    wbFilter.page = index ? "index" : (pages.length ? pages[0].page : "");
    wbSelectedKey = null;
    wbRenderShell();
    wbLoadPage(null);
  });
  var pagePick = el("div", null, "wb-pagepick");
  pagePick.appendChild(cmsField("Jazyk", lang));
  var page = document.createElement("select");
  page.id = "wbPageSelect";
  page.setAttribute("aria-label", "Stránka webu");
  wbPageOptions().forEach(function (p) {
    var label = p.page + " (" + p.blocks + " prvků" +
      (p.drafts ? ", " + p.drafts + " konceptů" : "") +
      (p.legalBlocks ? ", právních " + p.legalBlocks : "") + ")";
    var o = el("option", label); o.value = p.page;
    if (wbFilter.page === p.page) o.selected = true;
    page.appendChild(o);
  });
  page.value = wbFilter.page;
  page.addEventListener("change", function () {
    if (!pkConfirmDiscard()) { wbRenderShell(); wbRenderMain(); return; }
    wbFilter.page = page.value;
    wbGlobal = false;
    wbSelectedKey = null;
    wbRenderShell();
    wbLoadPage(null);
  });
  pagePick.appendChild(cmsField("Stránka", page));
  toolbar.appendChild(pagePick);
  var modeRow = el("div", null, "row wb-mode-row");
  [["visual", "Vizuální editor (klikací náhled)"], ["list", "Seznam prvků"],
   ["puck", "Puck editor (přetahování)"]].forEach(function (pair) {
    var b = el("button", pair[1], wbMode === pair[0] && !wbGlobal ? "primary" : "");
    b.type = "button";
    b.setAttribute("aria-pressed", wbMode === pair[0] && !wbGlobal ? "true" : "false");
    b.addEventListener("click", function () {
      if (pair[0] !== "puck" && !pkConfirmDiscard()) return;
      wbMode = pair[0];
      wbGlobal = false;
      wbRenderShell();
      wbLoadPage(wbSelectedKey);
    });
    modeRow.appendChild(b);
  });
  var live = el("a", "Otevřít živou stránku", "surfacelink");
  live.href = wbLiveUrl(wbFilter.lang, wbFilter.page);
  live.target = "_blank"; live.rel = "noopener noreferrer";
  modeRow.appendChild(live);
  var liveToggle = el("button",
    wbLiveShown ? "Skrýt živou stránku" : "Živá stránka (jen náhled)");
  liveToggle.type = "button";
  liveToggle.addEventListener("click", function () {
    wbLiveShown = !wbLiveShown;
    wbRenderShell();
    wbRenderMain();
  });
  modeRow.appendChild(liveToggle);
  var seoBtn = el("button", "SEO prvky stránky");
  seoBtn.type = "button";
  seoBtn.setAttribute("aria-pressed",
    wbFilter.section === "meta" && wbMode === "list" && !wbGlobal
      ? "true" : "false");
  seoBtn.addEventListener("click", function () {
    if (!pkConfirmDiscard()) return;
    wbFilter.section = "meta";
    wbFilter.kind = "";
    wbFilter.status = "";
    wbMode = "list";
    wbGlobal = false;
    wbRenderShell();
    wbLoadPage(wbSelectedKey);
    setMsg("SEO prvky stránky " + wbFilter.page + " (" + wbFilter.lang +
      "): title, meta description, canonical, Open Graph a další meta. " +
      "Úprava jde přes koncept a schválení jiným editorem.", "ok");
  });
  modeRow.appendChild(seoBtn);
  toolbar.appendChild(modeRow);
  if (wbLiveShown) {
    var liveBox = el("div", null, "wb-live");
    liveBox.appendChild(el("p",
      "Živá stránka je jen pro vizuální kontrolu — klikání v ní se nečte (jiný origin) " +
      "a je v sandboxu bez skriptů. Editujte kliknutím na prvek v náhledu z bloků níže.", "muted"));
    var frame = document.createElement("iframe");
    frame.src = wbLiveUrl(wbFilter.lang, wbFilter.page);
    frame.title = "Živá stránka " + wbFilter.page + " (" + wbFilter.lang + ") — jen náhled";
    frame.setAttribute("sandbox", "");
    frame.setAttribute("loading", "lazy");
    frame.setAttribute("referrerpolicy", "no-referrer");
    frame.className = "wb-live-frame";
    liveBox.appendChild(frame);
    toolbar.appendChild(liveBox);
  }
  var filterRow = el("div", null, "wb-filters");
  function filterSelect(label, field, options) {
    var select = document.createElement("select");
    select.setAttribute("aria-label", label);
    options.forEach(function (pair) {
      var o = el("option", pair[1]); o.value = pair[0];
      if (wbFilter[field] === pair[0]) o.selected = true;
      select.appendChild(o);
    });
    select.value = wbFilter[field];
    select.addEventListener("change", function () {
      wbFilter[field] = select.value;
      wbRenderMain();
    });
    return cmsField(label, select);
  }
  var sectionOptions = [["", "Všechny sekce"]];
  var seenSections = {};
  wbBlocks.forEach(function (b) {
    if (b.section && !seenSections[b.section]) {
      seenSections[b.section] = 1;
      sectionOptions.push([b.section, b.section]);
    }
  });
  wbSections.forEach(function (section) {
    if (!seenSections[section]) sectionOptions.push([section, section]);
  });
  filterRow.appendChild(filterSelect("Sekce", "section", sectionOptions));
  filterRow.appendChild(filterSelect("Druh prvku", "kind",
    [["", "Všechny druhy"]].concat(Object.keys(WB_KIND).map(function (k) {
      return [k, WB_KIND[k]];
    }))));
  filterRow.appendChild(filterSelect("Stav", "status",
    [["", "Všechny stavy"], ["default", "Výchozí"], ["draft", "Koncept"],
     ["published", "Publikováno"], ["archived", "Archivováno"]]));
  var search = document.createElement("input");
  search.type = "search";
  search.placeholder = "Hledat prvek, klíč, selektor nebo text…";
  search.setAttribute("aria-label", "Hledat prvek webu");
  search.value = wbFilter.q;
  search.addEventListener("input", function () {
    wbFilter.q = search.value;
    wbRenderMain();
  });
  filterRow.appendChild(cmsField("Hledání na stránce", search));
  var filtersBox = document.createElement("details");
  filtersBox.className = "wb-filters-box";
  if (window.innerWidth > 900 || wbFilter.q || wbFilter.section ||
      wbFilter.kind || wbFilter.status) {
    filtersBox.open = true;
  }
  var filtersSummary = el("summary", "Filtry a hledání");
  filtersBox.appendChild(filtersSummary);
  filtersBox.appendChild(filterRow);
  // V Puck editoru filtry nejsou: plátno ukazuje všechny
  // položky layoutu v pořadí, filtrování by pořadí rozbilo.
  if (wbMode !== "puck" || wbGlobal) toolbar.appendChild(filtersBox);
  var globalRow = el("div", null, "row");
  var globalSearch = el("button", "Hledat ve všech stránkách");
  globalSearch.type = "button";
  globalSearch.addEventListener("click", function () { wbLoadGlobal(); });
  globalRow.appendChild(globalSearch);
  if (wbGlobal) {
    var backToPage = el("button", "Zpět na stránku " + wbFilter.page, "primary");
    backToPage.type = "button";
    backToPage.addEventListener("click", function () {
      wbGlobal = false;
      wbRenderShell();
      wbLoadPage(wbSelectedKey);
    });
    globalRow.appendChild(backToPage);
  }
  globalRow.appendChild(el("span",
    "Hledání ve všech stránkách použije jazyk, sekci, druh, stav a hledaný text; " +
    "načítá se stránkovaně po 1000 prvcích.", "muted"));
  filtersBox.appendChild(globalRow);
  box.appendChild(toolbar);
  var count = el("p", "", "muted"); count.id = "wbCount";
  box.appendChild(count);
  if (wbMode === "puck" && !wbGlobal) {
    // Puck editor má vlastní mřížku paleta/plátno/vlastnosti
    // přes celou šířku; editor prvku se otevírá v panelu
    // vlastností, samostatný sloupec tu není.
    var puckMain = el("div"); puckMain.id = "wbMain";
    box.appendChild(puckMain);
    return;
  }
  var layout = el("div", null, "wb-layout");
  var main = el("div"); main.id = "wbMain";
  var editor = el("div", null, "wb-editor");
  editor.id = "wbEditorHost";
  editor.appendChild(el("p",
    "Klikněte na prvek v náhledu stránky (nebo v seznamu) a tady ho upravíte: " +
    "koncept → náhled → publikace, historie revizí a návrat.", "muted"));
  layout.appendChild(main);
  layout.appendChild(editor);
  box.appendChild(layout);
}
function wbApplyFacets(data) {
  if (Array.isArray(data.pages)) wbPages = data.pages;
  if (Array.isArray(data.sections)) wbSections = data.sections;
  if (data.termsVersion) wbTermsVersion = String(data.termsVersion);
}
function wbLoadFacets() {
  return wbApi("web-blocks?limit=1").then(function (data) {
    wbApplyFacets(data);
    return data;
  });
}
function wbLoadPage(reopenKey) {
  var main = document.getElementById("wbMain");
  if (main && !wbBlocks.length) main.textContent = "Načítám prvky stránky…";
  var query = "web-blocks/preview?lang=" + encodeURIComponent(wbFilter.lang) +
    "&page=" + encodeURIComponent(wbFilter.page);
  return wbApi(query).then(function (data) {
    wbBlocks = data.blocks || data.webBlocks || data.items || [];
    if (data.termsVersion) wbTermsVersion = String(data.termsVersion);
    wbRenderShell();
    wbRenderMain();
    if (reopenKey != null) {
      var block = wbBlocks.filter(function (b) { return wbKeyOf(b) === String(reopenKey); })[0];
      if (block) wbSelectBlock(block, false);
    }
  }).catch(function (e) {
    if (main) {
      main.textContent = "";
      main.appendChild(el("p", "Prvky stránky se nepodařilo načíst: " + e.message, "err"));
    }
  });
}
function wbFetchAllBlocks(params) {
  var collected = [];
  var offset = 0;
  function next() {
    var query = Object.keys(params).filter(function (k) { return params[k]; })
      .map(function (k) { return k + "=" + encodeURIComponent(params[k]); })
      .join("&");
    var path = "web-blocks?" + (query ? query + "&" : "") +
      "limit=1000&offset=" + offset;
    return wbApi(path).then(function (data) {
      wbApplyFacets(data);
      var batch = data.blocks || data.webBlocks || data.items || [];
      collected = collected.concat(batch);
      var total = typeof data.total === "number" ? data.total : collected.length;
      offset += batch.length;
      if (batch.length && collected.length < total && offset < 30000) return next();
      return collected;
    });
  }
  return next();
}
function wbLoadGlobal() {
  var main = document.getElementById("wbMain");
  if (main) main.textContent = "Hledám ve všech stránkách…";
  return wbFetchAllBlocks({
    lang: wbFilter.lang, section: wbFilter.section, kind: wbFilter.kind,
    status: wbFilter.status, q: wbFilter.q.trim()
  }).then(function (blocks) {
    wbBlocks = blocks;
    wbGlobal = true;
    wbMode = "list";
    wbRenderShell();
    wbRenderMain();
  }).catch(function (e) {
    if (main) {
      main.textContent = "";
      main.appendChild(el("p", "Hledání se nepodařilo: " + e.message, "err"));
    }
  });
}
function wbReload(reopenKey) {
  if (wbGlobal) {
    return wbLoadGlobal().then(function () {
      if (reopenKey != null) {
        var block = wbBlocks.filter(function (b) { return wbKeyOf(b) === String(reopenKey); })[0];
        if (block) wbSelectBlock(block, false);
      }
    });
  }
  return wbLoadFacets().catch(function () { return null; })
    .then(function () { return wbLoadPage(reopenKey); });
}
function wbInitWebBlocks(hostId) {
  wbHostId = hostId;
  var box = document.getElementById(hostId);
  if (box) box.textContent = "Načítám stránky webu…";
  // Hluboký odkaz na menu z Controlu: #menu, #menu-cs, #menu-sk.
  var menuMatch = /^#menu(?:-(cs|sk))?$/.exec(location.hash || "");
  if (menuMatch) {
    if (menuMatch[1]) wbFilter.lang = menuMatch[1];
    wbFilter.kind = "nav";
    wbMode = "list";
  }
  // Etapa 7: hluboký odkaz z přehledu webu v Controlu na
  // konkrétní stránku, režim a případně prvek (SEO).
  var deep = null;
  if ((location.hash || "").indexOf("#stranka?") === 0) {
    var params = new URLSearchParams(location.hash.slice("#stranka?".length));
    var deepLang = params.get("lang");
    var deepPage = params.get("page") || "";
    var deepMode = params.get("mode") || "visual";
    var deepKey = params.get("key") || "";
    if ((deepLang === "cs" || deepLang === "sk") &&
        /^[a-z0-9][a-z0-9/_-]{0,119}$/.test(deepPage) &&
        deepPage.indexOf("//") < 0 &&
        ["visual", "list", "puck"].indexOf(deepMode) >= 0 &&
        deepKey.length <= 300) {
      deep = { lang: deepLang, page: deepPage, mode: deepMode,
        key: deepKey || null };
      wbFilter.lang = deep.lang;
      wbMode = deep.mode;
      if (deep.key) wbFilter.section = "meta";
    }
  }
  wbLoadFacets().then(function () {
    var langs = {};
    wbPages.forEach(function (p) { langs[p.lang] = 1; });
    if (!langs[wbFilter.lang] && wbPages.length) wbFilter.lang = wbPages[0].lang;
    var pages = wbPageOptions();
    var index = pages.filter(function (p) { return p.page === "index"; })[0];
    wbFilter.page = index ? "index" : (pages.length ? pages[0].page : "");
    if (deep) {
      var found = wbPages.filter(function (p) {
        return p.lang === deep.lang && p.page === deep.page;
      })[0];
      if (found) {
        wbFilter.lang = deep.lang;
        wbFilter.page = deep.page;
      } else {
        setMsg("Stránka " + deep.page + " (" + deep.lang + ") v registru " +
          "webu není; otevírám úvodní stránku.", "warn");
        deep = null;
      }
    }
    wbRenderShell();
    if (menuMatch) {
      setMsg("Menu webu (" + wbFilter.lang + "): položky navigace ze všech stránek. " +
        "Kliknutím na položku ji upravíte; změna jde přes koncept a publikaci.", "ok");
      var host = document.getElementById(hostId);
      if (host && host.scrollIntoView) host.scrollIntoView();
      return wbLoadGlobal();
    }
    if (deep) {
      setMsg("Stránka " + deep.page + " (" + deep.lang + ") z přehledu " +
        "webu v Controlu. Úprava jde přes koncept a schválení jiným " +
        "editorem" + (deep.key ? "; vybraný je SEO prvek." : "."), "ok");
      var deepHost = document.getElementById(hostId);
      if (deepHost && deepHost.scrollIntoView) deepHost.scrollIntoView();
      return wbLoadPage(deep.key);
    }
    return wbLoadPage(null);
  }).catch(function (e) {
    if (box) {
      box.textContent = "";
      box.appendChild(el("p", "Stránky webu se nepodařilo načíst: " + e.message, "err"));
    }
  });
}
`;
}
