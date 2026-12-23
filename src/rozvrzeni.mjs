// Rozvržení Controlu 1.20.21 (etapy 1–3, Jiří 18. 12. 2026):
// pevné menu Globální + Projekt, sloučená témata záložkami,
// Přehled a Projekty. Jen navigace a rozvržení — API, oprávnění
// ani bezpečnostní pravidla se tímto modulem nemění. Čistá logika
// bez DOM, aby šla testovat (test/rozvrzeni-1221.test.mjs).

export const SAM_PROJECT_ID = "BEZPECNE_SE_SAMEM";

// Záložka: id (hash), label, panel = staré data-section panelu,
// samOnly = sekci má jen projekt Bezpečně se Samem (jiný projekt
// ji vidí šedě s vysvětlením, nemizí), perm = oprávnění nutné
// k zobrazení položky (bez něj se položka nezobrazí vůbec).
// Redesign 1.20.34 (Jiří 22. 12. 2026 13:47): jedno menu,
// šest sekcí prostě česky. Žádné Globální vs Projekt dělení;
// projektový přepínač nahoře určuje, čí data se ukazují.
// Záložka: id (hash), label, panel, samOnly, perm,
// project = potřebuje vybraný projekt.
// Přepracování 1.20.39 (Jiří 22. 12. 2026 19:37–19:40,
// důkazy ze stránek Projekty, Lidé a přístupy, Agenti,
// Obsah, Podpora a Provoz): ovládání projektů bylo extrémně
// zmatečné. Nové pravidlo, které mění pravidlo z 1.20.21:
// část, kterou vybraný projekt nemá (samOnly pro jiný
// projekt), se nezobrazuje vůbec — ani v záložkách, ani na
// kartách stránky Projekt. Žádné šedé záložky ani panely
// „tuto část má jen…". Duplicitní záložky na tentýž panel
// jsou sloučené do jedné (Licence a instalace, Obsah
// aplikace a média, Tickety a podněty vč. šablon,
// Bezpečnost a audit, Nastavení vč. backendu a mého účtu);
// tři „připravujeme" z Lidé a Zprávy z Podpory jsou jedna
// záložka Připravujeme; Brána projektů je karta uvnitř
// Provoz › Stav, ne vlastní záložka. Staré hash odkazy dál
// fungují přes LEGACY_TAB_MAP níže.
export const MAIN_MENU = [
  { id: "prehled", label: "Přehled", tabs: [] },
  { id: "projekty", label: "Projekty", tabs: [
    { id: "seznam", label: "Všechny projekty", panel: "projekty" },
    { id: "projekt", label: "Projekt", panel: "prehled", project: true },
    { id: "prepinace", label: "Přepínače funkcí", panel: "prepinace", project: true },
    { id: "statistiky", label: "Statistiky", panel: "statistiky", samOnly: true },
    { id: "rozcestnik", label: "Veřejný rozcestník", panel: "rozcestnik" },
  ] },
  { id: "lide", label: "Lidé a přístupy", tabs: [
    { id: "dobrovolnici", label: "Dobrovolníci", panel: "dobrovolnici", samOnly: true },
    { id: "uzivatele", label: "Uživatelé", panel: "uzivatele", samOnly: true },
    { id: "agenti", label: "Agenti a konektory", panel: "agenttokeny", perm: "unrestricted" },
    { id: "schranka", label: "Schránka kolegů", panel: "agenttokeny", perm: "unrestricted" },
    { id: "licence", label: "Licence a instalace", panel: "licence", project: true },
    { id: "api-klice", label: "API klíče", panel: "apiklice", project: true },
    { id: "admin-ucty", label: "Admin účty", panel: "nastaveni", perm: "unrestricted" },
    { id: "pripravujeme", label: "Připravujeme", panel: "pripravujeme", planned: true, description: "Připravujeme: Synthesis ID (společný účet napříč projekty; datový základ je od 1.20.35 v Controlu, vlastní prostředí id.tatovacesta.cz, migrace a aktivace čekají na brány), ID karty a razítka, adresář kolegů a zprávy a podání pod aliasem (jádro je v Controlu, produkční pošta, antivirus a úložiště čekají na brány; alias jen ověřeným rodičům). Nic z toho zatím není zapnuté." },
  ] },
  { id: "obsah", label: "Obsah", tabs: [
    { id: "stranky", label: "Stránky webu", panel: "web", samOnly: true },
    { id: "aplikace", label: "Obsah aplikace a média", panel: "obsah", samOnly: true },
    { id: "menu", label: "Menu webu", panel: "menu", project: true },
    { id: "presmerovani", label: "Přesměrování", panel: "presmerovani", project: true },
  ] },
  { id: "podpora", label: "Podpora", tabs: [
    { id: "tickety", label: "Tickety a podněty", panel: "tickety", samOnly: true },
  ] },
  { id: "provoz", label: "Provoz", tabs: [
    { id: "stav", label: "Stav", panel: "provoz" },
    { id: "bezpecnost", label: "Bezpečnost a audit", panel: "bezpecnost" },
    { id: "nastaveni", label: "Nastavení", panel: "nastaveni" },
    { id: "napoveda", label: "Nápověda", panel: "napoveda" },
  ] },
];
// Staré záložky (do 1.20.38) → sloučená záložka 1.20.39.
// Hash odkaz na starou záložku se přesměruje, nic nemizí.
export const LEGACY_TAB_MAP = {
  "lide/instalace": { section: "lide", tab: "licence" },
  "lide/synthesis-id": { section: "lide", tab: "pripravujeme" },
  "lide/id-karty-razitka": { section: "lide", tab: "pripravujeme" },
  "lide/kolegove": { section: "lide", tab: "pripravujeme" },
  "obsah/media": { section: "obsah", tab: "aplikace" },
  "podpora/podnety": { section: "podpora", tab: "tickety" },
  "podpora/sablony": { section: "podpora", tab: "tickety" },
  "podpora/zpravy-alias": { section: "lide", tab: "pripravujeme" },
  "provoz/audit": { section: "provoz", tab: "bezpecnost" },
  "provoz/backend": { section: "provoz", tab: "nastaveni" },
  "provoz/muj-ucet": { section: "provoz", tab: "nastaveni" },
  "provoz/brana-projektu": { section: "provoz", tab: "stav" },
};
export const GLOBAL_MENU = MAIN_MENU;
export const PROJECT_MENU = [];
export const ALL_SECTIONS = MAIN_MENU;
export function sectionById(id) {
  return ALL_SECTIONS.find((s) => s.id === id) || null;
}
export function isGlobalSection(id) {
  return GLOBAL_MENU.some((s) => s.id === id);
}
export function defaultTab(sectionId) {
  const s = sectionById(sectionId);
  return s && s.tabs.length ? s.tabs[0].id : "";
}
export function tabById(sectionId, tabId) {
  const s = sectionById(sectionId);
  if (!s) return null;
  return s.tabs.find((t) => t.id === tabId) || null;
}

// Staré hash odkazy (1.20.20) → nové umístění sekce+záložka.
// Nic nesmí zmizet: každá stará sekce má právě jeden cíl.
export const OLD_HASH_MAP = {
  projekty: { section: "projekty", tab: "seznam" },
  rozcestnik: { section: "projekty", tab: "rozcestnik" },
  statistiky: { section: "projekty", tab: "statistiky" },
  obsah: { section: "obsah", tab: "aplikace" },
  web: { section: "obsah", tab: "stranky" },
  menu: { section: "obsah", tab: "menu" },
  presmerovani: { section: "obsah", tab: "presmerovani" },
  dobrovolnici: { section: "lide", tab: "dobrovolnici" },
  uzivatele: { section: "lide", tab: "uzivatele" },
  tickety: { section: "podpora", tab: "tickety" },
  prepinace: { section: "projekty", tab: "prepinace" },
  licence: { section: "lide", tab: "licence" },
  apiklice: { section: "lide", tab: "api-klice" },
  agenttokeny: { section: "lide", tab: "agenti" },
  agenti: { section: "lide", tab: "agenti" },
  schranka: { section: "lide", tab: "schranka" },
  nastenka: { section: "projekty", tab: "projekt" },
  moduly: { section: "projekty", tab: "prepinace" },
  integrace: { section: "lide", tab: "api-klice" },
  "provoz-audit": { section: "provoz", tab: "stav" },
  provoz: { section: "provoz", tab: "stav" },
  bezpecnost: { section: "provoz", tab: "bezpecnost" },
  nastaveni: { section: "provoz", tab: "nastaveni" },
  napoveda: { section: "provoz", tab: "napoveda" },
};
// Rozlišení hashe na {section, tab}. Nový tvar sekce/záložka,
// starý tvar podle mapy. #prehled je nový globální Přehled;
// starý odkaz #prehled mířil na nástěnku projektu, proto se
// s vybraným projektem (a ne při čerstvém kliknutí v UI, které
// volá showCategory přímo) přesměruje na nástěnku.
export function resolveHash(hash, { hasProject = false } = {}) {
  const clean = String(hash || "").replace(/^#/, "").trim();
  if (!clean) return { section: "prehled", tab: "" };
  const [head, tail] = clean.split("/");
  // Staré odkazy #licence-klice/* (do 1.20.22) → nové sekce.
  if (head === "licence-klice") {
    const legacy = { licence: ["lide", "licence"],
      instalace: ["lide", "licence"],
      prepinace: ["projekty", "prepinace"],
      "api-klice": ["lide", "api-klice"],
      backend: ["provoz", "nastaveni"] };
    const target = legacy[tail] || ["lide", "licence"];
    return { section: target[0], tab: target[1] };
  }
  const section = sectionById(head);
  if (section && tail) {
    const legacy = LEGACY_TAB_MAP[head + "/" + tail];
    if (legacy) return { ...legacy };
    const tab = tabById(head, tail);
    return { section: head, tab: tab ? tab.id : defaultTab(head) };
  }
  if (head === "uvod") return { section: "prehled", tab: "" };
  if (head === "prehled") return { section: "prehled", tab: "" };
  const old = OLD_HASH_MAP[head];
  if (old) return { ...old };
  if (section) return { section: head, tab: defaultTab(head) };
  return { section: "prehled", tab: "" };
}

export function hashFor(section, tab) {
  if (section === "prehled") return "#uvod";
  if (!tab) return "#" + section;
  return "#" + section + "/" + tab;
}

// Přepnutí projektu zachová sekci i záložku. Globální sekce
// zůstává globální. Záložka, kterou nový projekt nemá, zůstane
// vybraná a UI ji ukáže šedě s vysvětlením (unavailable).
export function switchProjectTarget(current, projectId) {
  const section = current && current.section ? current.section : "projekty";
  const tab = current && current.tab ? current.tab : defaultTab(section);
  const t = tabById(section, tab);
  const unavailable = Boolean(t && t.samOnly && projectId !== SAM_PROJECT_ID);
  return { section, tab, unavailable };
}

export function tabUnavailable(tab, projectId) {
  return Boolean(tab && tab.samOnly && projectId !== SAM_PROJECT_ID);
}

// Viditelné menu pro projekt (1.20.39): položky bez
// oprávnění se nezobrazí a samOnly záložky se pro jiný
// projekt nezobrazí vůbec (dřív šedě). Sekce, které po
// vyfiltrování nic nezbude (např. Podpora pro jiný
// projekt), se nezobrazí celá. Přehled bez záložek zůstává.
export function visibleMenu(menu, permissions, projectId) {
  const perms = new Set(permissions || []);
  return menu
    .filter((s) => !s.perm || perms.has(s.perm))
    .map((s) => ({
      ...s,
      tabs: s.tabs.filter((t) =>
        (!t.perm || perms.has(t.perm)) &&
        !(t.samOnly && projectId !== SAM_PROJECT_ID)),
    }))
    .filter((s) => s.tabs.length > 0 ||
      (sectionById(s.id) && sectionById(s.id).tabs.length === 0));
}

export function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

// Command palette: skupiny Nedávné / Sekce / Akce. Hledá bez
// diakritiky v názvech sekcí, záložek, projektů a akcí.
export function paletteSearch(items, query) {
  const q = normalizeText(query).trim();
  const groups = { Nedávné: [], Sekce: [], Akce: [] };
  for (const item of items || []) {
    const hay = normalizeText([item.label, item.hint || ""].join(" "));
    if (q && !q.split(/\s+/).every((w) => hay.includes(w))) continue;
    const group = groups[item.group] ? item.group : "Sekce";
    groups[group].push(item);
  }
  return Object.entries(groups)
    .filter(([, list]) => list.length)
    .map(([group, list]) => ({ group, items: list.slice(0, 12) }));
}

export function paletteItems({ projects = [], recentIds = [], projectName = "" } = {}) {
  const items = [];
  for (const id of recentIds) {
    const p = projects.find((x) => x.productId === id);
    if (p) items.push({ group: "Nedávné", label: p.name, hint: "projekt " + p.productId, action: "project", projectId: p.productId });
  }
  for (const s of GLOBAL_MENU) {
    items.push({ group: "Sekce", label: s.label, hint: "sekce", action: "section", section: s.id, tab: defaultTab(s.id) });
    for (const t of s.tabs) {
      items.push({ group: "Sekce", label: s.label + " › " + t.label, hint: "sekce", action: "section", section: s.id, tab: t.id });
    }
  }
  for (const s of PROJECT_MENU) {
    const hint = projectName ? "Projekt: " + projectName : "Projekt";
    items.push({ group: "Sekce", label: s.label, hint, action: "section", section: s.id, tab: defaultTab(s.id) });
    for (const t of s.tabs) {
      items.push({ group: "Sekce", label: s.label + " › " + t.label, hint, action: "section", section: s.id, tab: t.id });
    }
  }
  for (const p of projects) {
    items.push({ group: "Sekce", label: p.name, hint: "projekt " + p.productId, action: "project", projectId: p.productId });
  }
  items.push(
    { group: "Akce", label: "Nový projekt", hint: "akce založit projekt", action: "section", section: "projekty", tab: "seznam", focus: "newProjectId" },
    { group: "Akce", label: "Nový Synthesis API klíč", hint: "akce api klíč vytvořit", action: "section", section: "lide", tab: "api-klice" },
    { group: "Akce", label: "Otevřít nápovědu", hint: "akce nápověda", action: "section", section: "provoz", tab: "napoveda" },
    { group: "Akce", label: "Obnovit potvrzený stav", hint: "akce obnovit", action: "refresh" },
  );
  return items;
}

// Mobilní spodní menu (návrh v3): Přehled s odznakem · Projekty ·
// Hledat uprostřed · aktuální projekt názvem · Menu sheet.
export function shortProjectName(name) {
  const clean = String(name || "").trim();
  if (!clean) return "Projekt";
  if (clean === "Bezpečně se Samem") return "Sam";
  const first = clean.split(/\s+/)[0];
  return first.length > 10 ? first.slice(0, 9) + "…" : first;
}
export function bottomNavItems({ attention = 0 } = {}) {
  return [
    { id: "prehled", label: "Přehled", badge: attention > 0 ? attention : 0 },
    { id: "projekty", label: "Projekty", badge: 0 },
    { id: "lide", label: "Lidé", badge: 0 },
    { id: "schranka", label: "Schránka", badge: 0 },
    { id: "obsah", label: "Obsah", badge: 0 },
    { id: "menu", label: "Více", badge: 0 },
  ];
}
// Aktivní položka spodního menu podle sekce: projektové sekce
// drží položku projektu, Agenti/Provoz/Nastavení drží Menu.
export function bottomNavActive(section) {
  if (["prehled", "projekty", "lide", "schranka", "obsah"].includes(section)) return section;
  return "menu";
}
export function breadcrumb(sectionId, tabId, projectName) {
  const s = sectionById(sectionId);
  if (!s) return ["Všechny projekty", "Přehled"];
  const root = projectName || "Všechny projekty";
  const parts = [root, s.label];
  const t = tabById(sectionId, tabId);
  if (t && s.tabs.length > 1) parts.push(t.label);
  return parts;
}

// Projekty jako WP tabulka: uložené pohledy, hledání bez
// diakritiky, stránkování, hromadné akce s náhledem dopadu.
export const PROJECT_VIEWS = [
  { id: "vse", label: "Vše" },
  { id: "aktivni", label: "Aktivní" },
  { id: "pripravujeme", label: "Připravujeme" },
  { id: "pozornost", label: "Vyžaduje pozornost" },
];
export function filterProjects(projects, { query = "", view = "vse", attentionIds = [] } = {}) {
  const q = normalizeText(query).trim();
  const attention = new Set(attentionIds);
  return (projects || []).filter((p) => {
    if (view === "aktivni" && p.status && p.status !== "active") return false;
    if (view === "pripravujeme" && p.status !== "prepared") return false;
    if (view === "pozornost" && !attention.has(p.productId)) return false;
    if (!q) return true;
    const hay = normalizeText([p.name, p.productId, p.description || ""].join(" "));
    return q.split(/\s+/).every((w) => hay.includes(w));
  });
}
export function paginate(list, page = 1, perPage = 10) {
  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, page), pages);
  return {
    items: list.slice((current - 1) * perPage, current * perPage),
    page: current, pages, total,
  };
}
export function bulkPreview(projects, selectedIds, action) {
  const selected = (projects || []).filter((p) => selectedIds.includes(p.productId));
  const labels = {
    archivovat: "Archivovat vybrané projekty",
    obnovit: "Obnovit vybrané projekty",
    aktivovat: "Aktivovat vybrané projekty",
  };
  return {
    action,
    label: labels[action] || action,
    count: selected.length,
    names: selected.map((p) => p.name),
    blocked: selected
      .filter((p) => action === "archivovat" && p.status === "archived")
      .map((p) => p.name + " (už archivovaný)"),
  };
}

// Responzivní režimy etapy 1 (hranice GPT, schválil Jiří
// 20. 12. 2026): mobil do 599, tablet 600–899, malý desktop
// 900–1199, desktop 1200+. Tablet má sbalitelný sidebar bez
// spodního menu; spodní menu patří jen mobilu.
export const BREAKPOINTS = { mobile: 599, tablet: 899, smallDesktop: 1199 };
export function layoutMode(width) {
  const w = Number(width) || 0;
  if (w <= BREAKPOINTS.mobile) return "mobile";
  if (w <= BREAKPOINTS.tablet) return "tablet";
  if (w <= BREAKPOINTS.smallDesktop) return "small-desktop";
  return "desktop";
}

// Registr budoucích funkcí z jiných chatů (Jiří 22. 12. 2026
// 15:20): každá nová funkce patří právě do jedné ze šesti
// sekcí jako záložka. Žádné další menu se kvůli ní nezakládá;
// po dokončení se planned záložce jen vymění panel za skutečný.
export const FUTURE_FEATURES = [
  { id: "synthesis-id-licence", label: "Synthesis ID a licence", section: "lide", tab: "pripravujeme", status: "planned" },
  { id: "licence-osob", label: "Licence dobrovolníků a týmu", section: "lide", tab: "licence", status: "existing" },
  { id: "zpravy-podani-alias", label: "Zprávy a podání pod aliasem", section: "lide", tab: "pripravujeme", status: "planned" },
  { id: "razitka-id-karty", label: "Razítka a ID karty", section: "lide", tab: "pripravujeme", status: "planned" },
  { id: "adresar-kolegu", label: "Adresář kolegů", section: "lide", tab: "pripravujeme", status: "planned" },
  { id: "registrace-dobrovolniku", label: "Registrace dobrovolníků", section: "lide", tab: "dobrovolnici", status: "existing" },
  { id: "etapa2-brana", label: "Etapa 2 — brána projektů", section: "provoz", tab: "stav", status: "existing" },
];
export function futureFeaturePlacement(id) {
  const f = FUTURE_FEATURES.find((x) => x.id === id) || null;
  if (!f) return null;
  return { ...f, tabDef: tabById(f.section, f.tab) };
}

// Stránka Projekt jako seskupené karty (1.20.39, Jiří
// 22. 12. 2026 19:37: ovládání projektů je extrémně
// zmatečné). Nastavení jednoho projektu bylo rozházené do
// pěti sekcí a nástěnka měla duplicitní Rychlé akce a
// Rychlé odkazy. Teď je všechno k projektu na jedné
// stránce seskupené podle smyslu; každá karta vede na
// existující sekci/záložku z MAIN_MENU, žádná funkce
// nezmizela (ověří test/projekty-prehledne-1239.test.mjs).
// Položka: label, description (krátce česky, co tam je),
// section+tab, nebo action (detail / new-project /
// new-api-key / gateway), nebo href (externí odkaz).
// samOnly karta se u jiného projektu nezobrazí vůbec
// (pravidlo 1.20.39, Jiří 22. 12. 2026 19:39); skupina,
// které nic nezbude, se nezobrazí celá. perm položku vidí
// jen neomezený admin, planned vede na záložku
// Připravujeme.
export const PROJECT_GROUPS = [
  { id: "zaklad", label: "Základ projektu",
    description: "Co projekt je, jak vypadá navenek a jak si vede.",
    items: [
      { label: "Detail a členství", action: "detail",
        description: "Údaje projektu, členové a oprávnění, archivace." },
      { label: "Projekt (tato stránka)", section: "projekty", tab: "projekt",
        description: "Přehled a nastavení vybraného projektu na jednom místě." },
      { label: "Všechny projekty", section: "projekty", tab: "seznam",
        description: "Seznam projektů, přepnutí a založení nového." },
      { label: "Nový projekt", action: "new-project",
        description: "Založit další projekt jako připravený, veřejně neaktivní." },
      { label: "Veřejný rozcestník", section: "projekty", tab: "rozcestnik",
        description: "Karta projektu na veřejném rozcestníku a obchod." },
      { label: "Statistiky", section: "projekty", tab: "statistiky", samOnly: true,
        description: "Instalace a používání aplikace v čase." },
      { label: "Web Bezpečně se Samem", href: "https://zachranar.tatovacesta.cz/", samOnly: true,
        description: "Veřejný web projektu, otevře se v nové kartě." },
    ] },
  { id: "prepinace", label: "Přepínače funkcí",
    description: "Co má projekt zapnuté a vypnuté pro všechny své instalace.",
    items: [
      { label: "Přepínače funkcí", section: "projekty", tab: "prepinace",
        description: "Zapnutí a vypnutí funkcí projektu, citlivé jen s potvrzením." },
    ] },
  { id: "lide", label: "Lidé a přístupy",
    description: "Kdo do projektu smí: lidé, agenti a klíče.",
    items: [
      { label: "Dobrovolníci", section: "lide", tab: "dobrovolnici", samOnly: true,
        description: "Registrace, schvalování a oprávnění dobrovolníků." },
      { label: "Uživatelé", section: "lide", tab: "uzivatele", samOnly: true,
        description: "Uživatelské účty projektu a jejich role." },
      { label: "Agenti a konektory", section: "lide", tab: "agenti", perm: "unrestricted",
        description: "Tokeny pro Muse a další agenty, role a projekty." },
      { label: "Schránka kolegů", section: "lide", tab: "schranka", perm: "unrestricted",
        description: "Zprávy mezi Sofií a kolegyněmi, stav a celé tělo zprávy." },
      { label: "API klíče", section: "lide", tab: "api-klice",
        description: "Klíče projektu pro napojení přes API." },
      { label: "Nový API klíč", action: "new-api-key",
        description: "Vytvořit nový klíč projektu, hodnota se ukáže jednou." },
      { label: "Admin účty", section: "lide", tab: "admin-ucty", perm: "unrestricted",
        description: "Účty správců Controlu a jejich oprávnění." },
      { label: "Připravujeme", section: "lide", tab: "pripravujeme", planned: true,
        description: "Synthesis ID, ID karty a razítka, adresář kolegů." },
    ] },
  { id: "licence", label: "Licence a instalace",
    description: "Kdo projekt používá a na kolika zařízeních.",
    items: [
      { label: "Licence a instalace", section: "lide", tab: "licence",
        description: "Licence, žádosti škol a organizací a licenční klíče instalací." },
    ] },
  { id: "obsah", label: "Obsah",
    description: "Texty a stránky webu i aplikace projektu.",
    items: [
      { label: "Stránky webu", section: "obsah", tab: "stranky", samOnly: true,
        description: "Veřejné stránky webu a jejich nastavení." },
      { label: "Obsah aplikace a média", section: "obsah", tab: "aplikace", samOnly: true,
        description: "Obsah a novinky uvnitř aplikace, obrázky a soubory." },
      { label: "Menu webu", section: "obsah", tab: "menu",
        description: "Položky menu webu projektu." },
      { label: "Přesměrování", section: "obsah", tab: "presmerovani",
        description: "Přesměrování starých adres na nové." },
      { label: "Pracovní plocha dobrovolníka", href: "volunteer", samOnly: true,
        description: "Aplikace pro dobrovolníky, novinky a obsah." },
      { label: "Web — editor stránek", href: "web-admin", samOnly: true,
        description: "Editor webu a Puck." },
    ] },
  { id: "podpora", label: "Podpora",
    description: "Dotazy a podněty od lidí a odpovědi na ně.",
    items: [
      { label: "Tickety a podněty", section: "podpora", tab: "tickety", samOnly: true,
        description: "Dotazy, hlášení a podněty k vyřízení, šablony odpovědí." },
      { label: "Zprávy a podání", section: "lide", tab: "pripravujeme", planned: true,
        description: "Zprávy pod aliasem, zatím připravujeme." },
    ] },
  { id: "provoz", label: "Provoz",
    description: "Stav služeb, bezpečnost a nastavení systému.",
    items: [
      { label: "Stav", section: "provoz", tab: "stav",
        description: "Zdraví služeb a verze ekosystému, diagnostika po tlačítku." },
      { label: "Brána projektů", action: "gateway",
        description: "Přímé napojení projektů přes Control, uvnitř Stavu." },
      { label: "Bezpečnost a audit", section: "provoz", tab: "bezpecnost",
        description: "Citlivé přepínače a záznam změn, kdo je udělal." },
      { label: "Nastavení", section: "provoz", tab: "nastaveni",
        description: "Nastavení Controlu, backendu a mého účtu." },
      { label: "Nápověda", section: "provoz", tab: "napoveda",
        description: "Návody a přehled změn verzí." },
    ] },
];
