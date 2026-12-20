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
export const GLOBAL_MENU = [
  { id: "prehled", label: "Přehled", tabs: [] },
  { id: "projekty", label: "Projekty", tabs: [
    { id: "seznam", label: "Seznam projektů", panel: "projekty" },
    { id: "rozcestnik", label: "Veřejný rozcestník", panel: "rozcestnik" },
  ] },
  { id: "agenti", label: "Agenti a konektory", perm: "unrestricted", tabs: [
    { id: "tokeny", label: "Tokeny", panel: "agenttokeny" },
    { id: "onboarding", label: "Onboarding", panel: "agenttokeny" },
    { id: "politika", label: "Politika a schválení", panel: "agenttokeny" },
    { id: "schranka", label: "Schránka", panel: "agenttokeny" },
  ] },
  { id: "provoz-audit", label: "Provoz a audit", tabs: [
    { id: "stav", label: "Stav služeb", panel: "provoz" },
    { id: "bezpecnost", label: "Bezpečnost", panel: "bezpecnost" },
    { id: "audit", label: "Audit", panel: "bezpecnost" },
  ] },
  { id: "nastaveni", label: "Nastavení", tabs: [
    { id: "system", label: "Systém", panel: "nastaveni" },
    { id: "admin-ucty", label: "Admin účty a pozvánky", panel: "nastaveni", perm: "unrestricted" },
    { id: "retence", label: "Retence", panel: "nastaveni" },
    { id: "muj-ucet", label: "Můj účet", panel: "nastaveni" },
    { id: "napoveda", label: "Nápověda", panel: "napoveda" },
  ] },
];

export const PROJECT_MENU = [
  { id: "nastenka", label: "Nástěnka projektu", tabs: [
    { id: "prehled", label: "Přehled", panel: "prehled" },
    { id: "statistiky", label: "Statistiky", panel: "statistiky", samOnly: true },
  ] },
  { id: "obsah", label: "Obsah", tabs: [
    { id: "stranky", label: "Stránky webu", panel: "web", samOnly: true },
    { id: "aplikace", label: "Obsah aplikace", panel: "obsah", samOnly: true },
    { id: "menu", label: "Menu webu", panel: "menu" },
    { id: "presmerovani", label: "Přesměrování", panel: "presmerovani" },
    { id: "media", label: "Média", panel: "obsah", samOnly: true },
  ] },
  { id: "lide", label: "Lidé a role", tabs: [
    { id: "dobrovolnici", label: "Dobrovolníci", panel: "dobrovolnici", samOnly: true },
    { id: "uzivatele", label: "Uživatelé a účty", panel: "uzivatele", samOnly: true },
  ] },
  { id: "podpora", label: "Podpora", tabs: [
    { id: "tickety", label: "Tickety", panel: "tickety", samOnly: true },
    { id: "podnety", label: "Podněty", panel: "tickety", samOnly: true },
    { id: "sablony", label: "Šablony", panel: "tickety", samOnly: true },
  ] },
  // Etapa 1 (20. 12. 2026, diskuse GPT+Gemini, schválil Jiří):
  // „Licence a klíče“ zrušeno — licence patří k Modulům,
  // klíče k Integracím a bezpečnosti.
  { id: "moduly", label: "Moduly", tabs: [
    { id: "licence", label: "Licence", panel: "licence" },
    { id: "instalace", label: "Instalace", panel: "licence" },
    { id: "prepinace", label: "Přepínače funkcí", panel: "prepinace" },
  ] },
  { id: "integrace", label: "Integrace a bezpečnost", tabs: [
    { id: "api-klice", label: "API klíče", panel: "apiklice" },
    { id: "backend", label: "Nastavení backendu", panel: "nastaveni", samOnly: true },
  ] },
];

export const ALL_SECTIONS = [...GLOBAL_MENU, ...PROJECT_MENU];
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
  statistiky: { section: "nastenka", tab: "statistiky" },
  obsah: { section: "obsah", tab: "aplikace" },
  web: { section: "obsah", tab: "stranky" },
  menu: { section: "obsah", tab: "menu" },
  presmerovani: { section: "obsah", tab: "presmerovani" },
  dobrovolnici: { section: "lide", tab: "dobrovolnici" },
  uzivatele: { section: "lide", tab: "uzivatele" },
  tickety: { section: "podpora", tab: "tickety" },
  prepinace: { section: "moduly", tab: "prepinace" },
  licence: { section: "moduly", tab: "licence" },
  apiklice: { section: "integrace", tab: "api-klice" },
  agenttokeny: { section: "agenti", tab: "tokeny" },
  provoz: { section: "provoz-audit", tab: "stav" },
  bezpecnost: { section: "provoz-audit", tab: "bezpecnost" },
  nastaveni: { section: "nastaveni", tab: "system" },
  napoveda: { section: "nastaveni", tab: "napoveda" },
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
    const legacy = { licence: ["moduly", "licence"],
      instalace: ["moduly", "instalace"],
      prepinace: ["moduly", "prepinace"],
      "api-klice": ["integrace", "api-klice"],
      backend: ["integrace", "backend"] };
    const target = legacy[tail] || ["moduly", "licence"];
    return { section: target[0], tab: target[1] };
  }
  const section = sectionById(head);
  if (section && tail) {
    const tab = tabById(head, tail);
    return { section: head, tab: tab ? tab.id : defaultTab(head) };
  }
  if (head === "uvod") return { section: "prehled", tab: "" };
  if (head === "prehled") {
    return hasProject
      ? { section: "nastenka", tab: "prehled" }
      : { section: "prehled", tab: "" };
  }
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
  const section = current && current.section ? current.section : "nastenka";
  const tab = current && current.tab ? current.tab : defaultTab(section);
  const t = tabById(section, tab);
  const unavailable = Boolean(t && t.samOnly && projectId !== SAM_PROJECT_ID);
  return { section, tab, unavailable };
}

export function tabUnavailable(tab, projectId) {
  return Boolean(tab && tab.samOnly && projectId !== SAM_PROJECT_ID);
}

// Položky bez oprávnění se nezobrazí; kontext menu nemění.
export function visibleMenu(menu, permissions) {
  const perms = new Set(permissions || []);
  return menu
    .filter((s) => !s.perm || perms.has(s.perm))
    .map((s) => ({
      ...s,
      tabs: s.tabs.filter((t) => !t.perm || perms.has(t.perm)),
    }));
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
    items.push({ group: "Sekce", label: s.label, hint: "Globální", action: "section", section: s.id, tab: defaultTab(s.id) });
    for (const t of s.tabs) {
      items.push({ group: "Sekce", label: s.label + " › " + t.label, hint: "Globální", action: "section", section: s.id, tab: t.id });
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
    { group: "Akce", label: "Nový Synthesis API klíč", hint: "akce api klíč vytvořit", action: "section", section: "integrace", tab: "api-klice" },
    { group: "Akce", label: "Otevřít nápovědu", hint: "akce nápověda", action: "section", section: "nastaveni", tab: "napoveda" },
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
export function bottomNavItems({ projectName = "", attention = 0 } = {}) {
  return [
    { id: "prehled", label: "Přehled", badge: attention > 0 ? attention : 0 },
    { id: "projekty", label: "Projekty", badge: 0 },
    { id: "hledat", label: "Hledat", badge: 0, center: true },
    { id: "projekt", label: shortProjectName(projectName),
      ariaLabel: projectName ? "Aktuální projekt " + projectName : "Aktuální projekt",
      badge: 0 },
    { id: "menu", label: "Menu", badge: 0 },
  ];
}

// Aktivní položka spodního menu podle sekce: projektové sekce
// drží položku projektu, Agenti/Provoz/Nastavení drží Menu.
export function bottomNavActive(section) {
  if (section === "prehled") return "prehled";
  if (section === "projekty") return "projekty";
  if (PROJECT_MENU.some((s) => s.id === section)) return "projekt";
  return "menu";
}

export function breadcrumb(sectionId, tabId, projectName) {
  const s = sectionById(sectionId);
  if (!s) return ["Globální", "Přehled"];
  const root = isGlobalSection(sectionId)
    ? "Globální"
    : (projectName || "Projekt");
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
