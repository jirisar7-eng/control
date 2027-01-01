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
    { id: "statistiky", label: "Statistiky", panel: "statistiky", project: true },
    { id: "moduly", label: "Moduly a funkce", panel: "moduly", project: true },
    { id: "kvalita", label: "Kvalita a úplnost", panel: "kvalita", project: true },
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
    { id: "tickety", label: "Tickety a podněty", panel: "tickety", project: true },
  ] },
  { id: "brany", label: "Brány", tabs: [
    { id: "cekajici", label: "Čekající brány", panel: "brany", perm: "unrestricted" },
    { id: "rozhodnuti", label: "Rozhodnutí", panel: "brany", perm: "unrestricted" },
  ] },
  { id: "provoz", label: "Provoz", tabs: [
    { id: "stav", label: "Stav", panel: "provoz" },
    { id: "bezpecnost", label: "Bezpečnost a audit", panel: "bezpecnost" },
    { id: "limity", label: "Bezpečnostní limity", panel: "limity" },
    { id: "nastaveni", label: "Nastavení", panel: "nastaveni" },
    { id: "napoveda", label: "Nápověda", panel: "napoveda" },
  ] },
];
// Levé menu podle schváleného vzoru Jiřího 23. 12. 2026:
// tři skupiny Projekty a obsah / Tým a AI kolegové /
// Globální. Skupina je jen nadpis v levém menu, sekce a
// záložky zůstávají jediné (žádné druhé menu). Každá sekce
// patří právě do jedné skupiny (ověří test vlny 1.20.58).
export const MENU_GROUPS = [
  { id: "projekty-obsah", label: "Projekty a obsah",
    sections: ["prehled", "projekty", "obsah", "podpora"] },
  { id: "tym-ai", label: "Tým a AI kolegové",
    sections: ["lide"] },
  { id: "globalni", label: "Globální",
    sections: ["brany", "provoz"] },
];
export function menuGroupOf(sectionId) {
  return MENU_GROUPS.find((g) => g.sections.includes(sectionId)) || null;
}

// Nový Control (Jiřího obrázky + návrh 29. 12. 2026): pět
// vstupů Přehled / Projekty / Práce / Lidé a AI / Více.
// Vnitřní sekce, záložky, panely i staré hash odkazy zůstávají
// beze změny; tahle vrstva je jen mapuje pod pět vstupů.
// Každá záložka MAIN_MENU a každá zvláštní záložka Přehledu
// patří právě do jednoho vstupu (ověří
// test/novy-control-ui-12286.test.mjs). Více je rozcestník
// zbývajících modulů, ne druhá kopie funkcí: karta vede na
// domov funkce, jinde je maximálně odkaz.
// Žádné rozdělení dobrovolníci versus tým: Lidé a AI je jeden
// seznam a co člověk podle RBAC nemá vidět, se mu vůbec
// nezobrazí (perm/scope/samOnly níže + režim Pro lidi/Pro AI).
// Citlivé akce (tajemství, mazání, peníze) UI jen ukazuje jako
// bránu; blokace je na backendu, ne skrytím tlačítka.
export const SENSITIVE_GATE_NOTE =
  "Citlivé – brána. Tajemství, mazání a peníze blokuje " +
  "backend; tady se jen ukazuje brána se schvalovacím záznamem.";
export const PRIMARY_ENTRIES = [
  { id: "prehled", label: "Přehled", icon: "home", targets: [
    { section: "prehled", tab: "prehled", label: "Přehled a oznámení",
      description: "Co čeká, oznámení a nedávná aktivita." },
    { section: "prehled", tab: "", label: "Úvod",
      description: "Projekty a samostatné funkce na jednom místě." },
  ] },
  { id: "projekty", label: "Projekty", icon: "grid", targets: [
    { section: "projekty", tab: "seznam", label: "Všechny projekty" },
    { section: "projekty", tab: "projekt", label: "Projekt" },
    { section: "projekty", tab: "prepinace", label: "Přepínače funkcí" },
    { section: "projekty", tab: "statistiky", label: "Statistiky" },
    { section: "projekty", tab: "moduly", label: "Moduly a funkce" },
    { section: "projekty", tab: "kvalita", label: "Kvalita a úplnost" },
    { section: "projekty", tab: "rozcestnik", label: "Veřejný rozcestník" },
    { section: "obsah", tab: "stranky", label: "Obsah: stránky webu" },
    { section: "obsah", tab: "aplikace", label: "Obsah: aplikace a média" },
    { section: "obsah", tab: "menu", label: "Obsah: menu webu" },
    { section: "obsah", tab: "presmerovani", label: "Obsah: přesměrování" },
    { section: "lide", tab: "uzivatele", label: "Uživatelé projektu" },
    { section: "lide", tab: "dobrovolnici",
      label: "Lidé a registrace projektu" },
    { section: "lide", tab: "api-klice", label: "API klíče projektu" },
    { section: "lide", tab: "licence", label: "Licence a instalace projektu" },
    { section: "podpora", tab: "tickety", label: "Support a tickety projektu" },
  ] },
  { id: "prace", label: "Práce", icon: "check", targets: [
    { section: "lide", tab: "schranka", label: "Schránka kolegů" },
    { section: "brany", tab: "cekajici", label: "Čekající brány" },
    { section: "brany", tab: "rozhodnuti", label: "Rozhodnutí bran" },
    { section: "prehled", tab: "lojza", label: "Lojza", scope: "all" },
    { section: "prehled", tab: "engineering", label: "Engineering",
      scope: "all" },
    { href: "fronta/", label: "Úkoly a fronta", scope: "all",
      mode: "ai", description: "Jeden registr úkolů a fronta práce." },
  ] },
  { id: "lide-ai", label: "Lidé a AI", icon: "users", targets: [
    { section: "lide", tab: "agenti", label: "Agenti a konektory" },
    { section: "lide", tab: "admin-ucty", label: "Admin účty" },
    { section: "lide", tab: "pripravujeme",
      label: "Připravujeme (SiD a adresář)" },
    { section: "prehled", tab: "sofie-ai",
      label: "Sofie a umělá inteligence", scope: "all" },
    { section: "prehled", tab: "statistiky-ai",
      label: "Statistiky úspěšnosti AI", scope: "all" },
  ] },
  { id: "vice", label: "Více", icon: "dots", targets: [
    { section: "prehled", tab: "globalni", label: "Rozcestník modulů",
      description: "Všechny zbývající moduly a jejich domovy." },
    { section: "provoz", tab: "stav", label: "Stav služeb a server" },
    { section: "provoz", tab: "bezpecnost",
      label: "Bezpečnost a audit" },
    { section: "provoz", tab: "limity", label: "Bezpečnostní limity" },
    { section: "provoz", tab: "nastaveni", label: "Nastavení" },
    { section: "provoz", tab: "napoveda", label: "Nápověda" },
  ] },
];
// Oddělení globální / projekt (Jiří 29. 12. 2026 12:59):
// žádný projekt se nesmí ukazovat v globálním prostředí.
// Globální obrazovky drží jen obecné funkce; projektové
// funkce, obsah a nastavení žijí jen uvnitř projektu.
// Nahoře je vždy vidět název aktuálního projektu, nebo
// "Globální prostředí" (kontext obrazovky, ne výběru).
export const PROJECT_CONTEXT_TARGETS = new Set([
  "projekty/projekt", "projekty/prepinace", "projekty/statistiky",
  "projekty/moduly", "projekty/kvalita",
  "obsah/stranky", "obsah/aplikace", "obsah/menu",
  "obsah/presmerovani",
  "lide/uzivatele", "lide/dobrovolnici", "lide/api-klice",
  "lide/licence", "podpora/tickety",
]);
export function targetContext(section, tab = "") {
  return PROJECT_CONTEXT_TARGETS.has(section + "/" + (tab || ""))
    ? "project" : "global";
}
export function contextLabel(context, projectName = "") {
  return context === "project" && projectName
    ? "Projekt: " + projectName : "Globální prostředí";
}
export function primaryEntryById(id) {
  return PRIMARY_ENTRIES.find((e) => e.id === id) || null;
}
// Cíl (sekce+záložka) -> vstup. Alias uceni je tentýž panel
// jako engineering, proto patří do Práce stejně.
export function primaryEntryOf(section, tab = "") {
  const t = section === "prehled" && tab === "uceni"
    ? "engineering" : (tab || "");
  for (const entry of PRIMARY_ENTRIES) {
    if (entry.targets.some((x) => x.section === section &&
        (x.tab || "") === t)) return entry;
  }
  if (section === "prehled") return primaryEntryById("prehled");
  if (section === "projekty" || section === "obsah") {
    return primaryEntryById("projekty");
  }
  if (section === "brany") return primaryEntryById("prace");
  if (section === "lide") return primaryEntryById("lide-ai");
  return primaryEntryById("vice");
}
export function primaryTargetOf(section, tab = "") {
  const entry = primaryEntryOf(section, tab);
  const t = section === "prehled" && tab === "uceni"
    ? "engineering" : (tab || "");
  return entry.targets.find((x) => x.section === section &&
    (x.tab || "") === t) || null;
}
// Viditelnost cíle podle RBAC: oprávnění záložky (perm),
// scope "all" jen neomezený admin, samOnly část jen projekt
// Bezpečně se Samem, režim Pro lidi / Pro AI. Platí stejně
// pro navigaci, záložky, rozcestník Více i hledání Ctrl+K —
// citlivá položka se bez oprávnění neukáže nikde, backend
// ji navíc odmítne (fail-closed).
export function targetVisible(section, tab = "",
  { permissions = [], projectId = "", mode = null } = {}) {
  const perms = new Set(permissions || []);
  const def = primaryTargetOf(section, tab);
  if (def && def.scope === "all" && !perms.has("unrestricted")) {
    return false;
  }
  const tabDef = tabById(section, tab);
  if (tabDef && tabDef.perm && !perms.has(tabDef.perm)) return false;
  if (tabDef && tabDef.samOnly && projectId !== SAM_PROJECT_ID) {
    return false;
  }
  if (mode && !tabInMode(mode, section, tab || "")) return false;
  return true;
}
export function primaryTargetVisible(target,
  { permissions = [], projectId = "", mode = null } = {}) {
  const perms = new Set(permissions || []);
  if (!target) return false;
  if (target.scope === "all" && !perms.has("unrestricted")) {
    return false;
  }
  if (target.mode && mode &&
      normalizePortalMode(mode) !== target.mode) return false;
  if (target.href) return true;
  return targetVisible(target.section, target.tab || "",
    { permissions, projectId, mode });
}
// Vstupy s viditelnými cíli; vstup bez jediného viditelného
// cíle se nezobrazí vůbec. Výchozí cíl vstupu je první
// viditelný v pořadí výše.
export function visiblePrimaryEntries(opts = {}) {
  return PRIMARY_ENTRIES
    .map((entry) => ({
      ...entry,
      targets: entry.targets.filter((t) =>
        primaryTargetVisible(t, opts) &&
        (!opts.context || t.href ||
          targetContext(t.section, t.tab || "") === opts.context)),
    }))
    .filter((entry) => entry.targets.length > 0)
    .map((entry) => ({ ...entry, defaultTarget: entry.targets[0] }));
}
export function primaryBreadcrumb(section, tab = "", projectName = "") {
  const entry = primaryEntryOf(section, tab);
  const target = primaryTargetOf(section, tab);
  const parts = ["Control", entry.label];
  if (projectName && entry.id === "projekty" &&
      section === "projekty" && tab === "projekt") {
    parts.push(projectName);
  } else if (target && target.label !== entry.label) {
    parts.push(target.label);
  }
  return parts;
}
// Rozcestník Více: zbývající moduly a domovy mimo pět vstupů.
// Funkce žije jen ve svém domově, tady je stav a odkaz.
// Žlutá mezera (gap) má vždy stav a ticket; ticket se
// nevymýšlí — bez ticketu je null a UI ukáže, že se má
// založit v Práci. Citlivý modul (gate) UI jen označí jako
// bránu, blokace je na backendu.
export const MORE_MODULES = [
  { id: "editor", label: "Obsah a živý editor", context: "project",
    description: "Obsah projektů je v Projektech; živý editor " +
      "kódu a šablon zatím chybí.",
    home: "Projekty", section: "obsah", tab: "aplikace",
    state: "mezera", ticket: null },
  { id: "licence", label: "Licence a instalace", context: "project",
    description: "Centrální licence napříč projekty, i anonymní.",
    home: "Control", section: "lide", tab: "licence", state: "běží" },
  { id: "support", label: "Support a tickety", context: "project",
    description: "Dotazy a podněty podle projektu, šablony odpovědí.",
    home: "Control", section: "podpora", tab: "tickety",
    state: "běží" },
  { id: "mail", label: "Pošta",
    description: "Domov pošty je Mail; odkaz z Controlu zatím chybí.",
    home: "Mail", state: "mezera", ticket: null },
  { id: "soubory", label: "Soubory a APK",
    description: "Katalog APK a stahování; odkaz z Controlu zatím chybí.",
    home: "Soubory", state: "mezera", ticket: null },
  { id: "server", label: "Server a nasazení",
    description: "Stav služeb tady, domov serveru je Cockpit, " +
      "akce jen bránou.",
    home: "Cockpit", section: "provoz", tab: "stav", state: "běží",
    gate: true },
  { id: "cockpit", label: "Cockpit",
    description: "Kontejnery, terminál a nasazení; akce jen bránou " +
      "Sofie nebo majitele.",
    home: "Cockpit", href: "/cockpit", scope: "all", state: "běží",
    gate: true },
  { id: "status", label: "Status",
    description: "Veřejný stav služeb a APK ke stažení.",
    home: "Status", href: "https://status.tatovacesta.cz",
    state: "běží" },
  { id: "trezor", label: "Trezor",
    description: "Tajemství čte jen majitel; Sofie jen zapisuje.",
    home: "Control", href: "/trezor/", scope: "all",
    state: "běží", gate: true },
  { id: "audit", label: "Bezpečnost a audit",
    description: "Citlivé přepínače a záznam změn, kdo je udělal.",
    home: "Control", section: "provoz", tab: "bezpecnost",
    state: "běží", gate: true },
  { id: "registr", label: "Registr funkcí a endpointů",
    description: "Registr funkcí a endpointů Synthesis a registr CTRL-UI " +
      "s položkami podle ID; globální prostředí, žádný projekt.",
    home: "Control", href: "/registr/", state: "běží" },
  { id: "ctrl-ui-registr", label: "Registr CTRL-UI",
    description: "Položky registru rozhraní podle ID CTRL-UI, " +
      "každá s vlastním endpointem a stránkou.",
    home: "Control", href: "/registr-ui/", state: "běží" },
  { id: "wiki", label: "Wiki a rozhodnutí",
    description: "Společná paměť lidí i AI, registr rozhodnutí.",
    home: "Control", href: "/wiki", mode: "ai", state: "běží" },
  { id: "nastaveni", label: "Nastavení",
    description: "Nastavení Controlu, backendu a mého účtu.",
    home: "Control", section: "provoz", tab: "nastaveni",
    state: "běží" },
  { id: "limity", label: "Bezpečnostní limity",
    description: "Limity schránky, API, pozvánek a tokenů.",
    home: "Control", section: "provoz", tab: "limity",
    state: "běží", gate: true },
  { id: "napoveda", label: "Nápověda",
    description: "Návody a přehled změn verzí.",
    home: "Control", section: "provoz", tab: "napoveda",
    state: "běží" },
  { id: "aplikace-sam", label: "Aplikace dobrovolníka", context: "project",
    description: "Pracovní plocha pro obsah a tickety Sama.",
    home: "Bezpečně se Samem", href: "volunteer", samOnly: true,
    state: "běží" },
  { id: "web-sam", label: "Web — editor stránek", context: "project",
    description: "Editor webu a Puck pro Bezpečně se Samem.",
    home: "Bezpečně se Samem", href: "web-admin", samOnly: true,
    state: "běží" },
];
export function visibleMoreModules(opts = {}) {
  const perms = new Set(opts.permissions || []);
  const context = opts.context || "global";
  return MORE_MODULES.filter((m) => {
    if ((m.context || "global") !== context) return false;
    if (m.scope === "all" && !perms.has("unrestricted")) return false;
    if (m.samOnly && opts.projectId !== SAM_PROJECT_ID) return false;
    if (m.mode && opts.mode &&
        normalizePortalMode(opts.mode) !== m.mode) return false;
    if (m.section) {
      return targetVisible(m.section, m.tab || "", opts);
    }
    return true;
  });
}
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
export const DEFAULT_PREHLED_TAB = "prehled";
export function defaultTab(sectionId) {
  if (sectionId === "prehled") return DEFAULT_PREHLED_TAB;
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
  brany: { section: "brany", tab: "cekajici" },
  schvalovani: { section: "brany", tab: "cekajici" },
};
// Rozlišení hashe na {section, tab}. Nový tvar sekce/záložka,
// starý tvar podle mapy. #prehled je nový globální Přehled;
// starý odkaz #prehled mířil na nástěnku projektu, proto se
// s vybraným projektem (a ne při čerstvém kliknutí v UI, které
// volá showCategory přímo) přesměruje na nástěnku.
export function resolveHash(hash, { hasProject = false } = {}) {
  const clean = String(hash || "").replace(/^#/, "").trim();
  if (!clean) return { section: "prehled", tab: DEFAULT_PREHLED_TAB };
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
  if (head === "prehled") return { section: "prehled", tab: DEFAULT_PREHLED_TAB };
  const old = OLD_HASH_MAP[head];
  if (old) return { ...old };
  if (section) return { section: head, tab: defaultTab(head) };
  return { section: "prehled", tab: DEFAULT_PREHLED_TAB };
}

export function hashFor(section, tab) {
  if (section === "prehled" && !tab) return "#uvod";
  if (section === "prehled") return "#prehled/" + tab;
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
  if (String(query ?? "").trim() !== "" && q === "") {
    return [];
  }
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

export function paletteItems({ projects = [], recentIds = [],
  projectName = "", permissions = [], projectId = "",
  mode = null } = {}) {
  const perms = new Set(permissions || []);
  const items = [];
  for (const id of recentIds) {
    const p = projects.find((x) => x.productId === id);
    if (p) items.push({ group: "Nedávné", label: p.name, hint: "projekt " + p.productId, action: "project", projectId: p.productId });
  }
  // Hledání Ctrl+K ctí stejné RBAC jako navigace: záložka bez
  // oprávnění, samOnly část jiného projektu ani cíl druhého
  // režimu se ve výsledcích vůbec neukáže.
  for (const s of GLOBAL_MENU) {
    for (const t of s.tabs) {
      if (!targetVisible(s.id, t.id,
          { permissions, projectId, mode })) continue;
      const entry = primaryEntryOf(s.id, t.id);
      items.push({ group: "Sekce",
        label: entry.label + " › " + t.label,
        hint: "sekce " + s.label, action: "section",
        section: s.id, tab: t.id });
    }
  }
  for (const entry of PRIMARY_ENTRIES) {
    const visible = entry.targets.filter((t) =>
      primaryTargetVisible(t, { permissions, projectId, mode }));
    if (!visible.length) continue;
    const first = visible[0];
    if (first.href) continue;
    items.push({ group: "Sekce", label: entry.label,
      hint: "vstup", action: "section",
      section: first.section, tab: first.tab || "" });
  }
  for (const p of projects) {
    items.push({ group: "Sekce", label: p.name, hint: "projekt " + p.productId, action: "project", projectId: p.productId });
  }
  if (perms.has("unrestricted")) {
    items.push({ group: "Akce", label: "Nový projekt", hint: "akce založit projekt", action: "section", section: "projekty", tab: "seznam", focus: "newProjectId" });
  }
  if (targetVisible("lide", "api-klice",
      { permissions, projectId, mode })) {
    items.push({ group: "Akce", label: "Nový Synthesis API klíč", hint: "akce api klíč vytvořit", action: "section", section: "lide", tab: "api-klice" });
  }
  items.push(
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
// Mobilní spodní navigace nového Controlu: pět vstupů
// Přehled / Projekty / Práce / Lidé a AI / Více. Vstup bez
// viditelného cíle podle RBAC se nezobrazí (filtruje UI
// přes visiblePrimaryEntries), tady je kanonické složení.
export function bottomNavItems({ attention = 0, gates = 0 } = {}) {
  return PRIMARY_ENTRIES.map((entry) => ({
    id: entry.id,
    label: entry.label,
    badge: entry.id === "prehled" && attention > 0 ? attention
      : entry.id === "prace" && gates > 0 ? gates : 0,
  }));
}
// Aktivní vstup spodního menu i sidebaru podle sekce+záložky.
export function bottomNavActive(section, tab = "") {
  return primaryEntryOf(section, tab).id;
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
  if (String(query ?? "").trim() !== "" && q === "") {
    return [];
  }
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
      { label: "Moduly a funkce", section: "projekty", tab: "moduly",
        description: "Samostatná stránka modulů a funkcí projektu." },
      { label: "Kvalita a úplnost", section: "projekty", tab: "kvalita",
        description: "Samostatná stránka kvality a úplnosti administrace." },
      { label: "Bezpečnostní limity", section: "provoz", tab: "limity",
        description: "Limity schránky, API, pozvánek a tokenů lidsky česky." },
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
      { label: "Dobrovolníci", scope: "all", section: "lide", tab: "dobrovolnici", samOnly: true,
        description: "Registrace, schvalování a oprávnění dobrovolníků." },
      { label: "Uživatelé", scope: "all", section: "lide", tab: "uzivatele", samOnly: true,
        description: "Uživatelské účty projektu a jejich role." },
      { label: "Agenti a konektory", scope: "all", section: "lide", tab: "agenti", perm: "unrestricted",
        description: "Tokeny pro Muse a další agenty, role a projekty." },
      { label: "Schránka kolegů", section: "lide", tab: "schranka", perm: "unrestricted",
        description: "Zprávy mezi Sofií a kolegyněmi, stav a celé tělo zprávy." },
      { label: "API klíče", scope: "all", section: "lide", tab: "api-klice",
        description: "Klíče projektu pro napojení přes API." },
      { label: "Nový API klíč", action: "new-api-key",
        description: "Vytvořit nový klíč projektu, hodnota se ukáže jednou." },
      { label: "Admin účty", scope: "all", section: "lide", tab: "admin-ucty", perm: "unrestricted",
        description: "Účty správců Controlu a jejich oprávnění." },
      { label: "Připravujeme", section: "lide", tab: "pripravujeme", planned: true,
        description: "Synthesis ID, ID karty a razítka, adresář kolegů." },
    ] },
  { id: "licence", label: "Licence a instalace",
    description: "Kdo projekt používá a na kolika zařízeních.",
    items: [
      { label: "Licence a instalace", scope: "all", section: "lide", tab: "licence",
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
      { label: "Brány rozhodnutí", section: "brany", tab: "cekajici", perm: "unrestricted",
        description: "Detail brány s důkazem a Vrátit / Zamítnout / Schválit; rozhodnutí se jen zaznamená, nic se samo nenasadí ani nepublikuje." },
      { label: "Rozhodnutí bran", scope: "all", section: "brany", tab: "rozhodnuti", perm: "unrestricted",
        description: "Už rozhodnuté brány a vrácené k přepracování, s důvodem a časem rozhodnutí." },
      { label: "Brána projektů", action: "gateway",
        description: "Přímé napojení projektů přes Control, uvnitř Stavu." },
      { label: "Bezpečnost a audit", scope: "all", section: "provoz", tab: "bezpecnost",
        description: "Citlivé přepínače a záznam změn, kdo je udělal." },
      { label: "Nastavení", section: "provoz", tab: "nastaveni",
        description: "Nastavení Controlu, backendu a mého účtu." },
      { label: "Nápověda", section: "provoz", tab: "napoveda",
        description: "Návody a přehled změn verzí." },
    ] },
];

// Úvodní stránka podle SiD (Jiří 24. 12. 2026 19:32–19:45,
// prototyp schválený 19:44): nahoře jen profil, uprostřed
// jen ikony projektů, dole jedna ikona Globální nastavení.
// Veřejný stav projektu má tři možnosti a je jiný než
// vnitřní stav active/prepared.
export const PUBLIC_STATES = [
  { id: "public", label: "Veřejně aktivní" },
  { id: "paused", label: "Pozastavená" },
  { id: "hidden", label: "Skrytá" },
];
export const PUBLIC_STATE_EXPLANATION =
  "Vnitřní stav říká, jestli projekt běží uvnitř Synthesis; " +
  "veřejný stav říká, jestli ho lidé venku vidí a můžou otevřít.";
export const HOME_PROJECT_ORDER = [
  "TATA_MA_PRAVO", "BEZPECNE_SE_SAMEM", "PRIBEH_SE_SAMEM",
  "TATO_NEBLBNI", "MATEMATIKA_SE_SAMEM",
  "CTENI_SE_SAMEM", "SAMOVY_MINIHY", "PIKTOS",
  "PRVNI_POMOC_SE_SAMEM", "RODINNY_KALENDAR",
  "SAMUV_SVET_KOLEM_NAS", "SYNTHESIS_KOLEBKA",
];
export const PROJECT_TILES = {
  TATA_MA_PRAVO: ["Tá", "linear-gradient(135deg,#064bb5,#00a6c8)"],
  BEZPECNE_SE_SAMEM: ["Sa", "linear-gradient(135deg,#0b7a55,#37b24d)"],
  PRIBEH_SE_SAMEM: ["Př", "linear-gradient(135deg,#862e9c,#cc5de8)"],
  TATO_NEBLBNI: ["Tn", "linear-gradient(135deg,#a61e4d,#fa5252)"],
  MATEMATIKA_SE_SAMEM: ["∑", "linear-gradient(135deg,#7048c9,#9775fa)"],
  CTENI_SE_SAMEM: ["Čt", "linear-gradient(135deg,#c2255c,#f06595)"],
  SAMOVY_MINIHY: ["Mi", "linear-gradient(135deg,#e67700,#fab005)"],
  PIKTOS: ["Pi", "linear-gradient(135deg,#1971c2,#4dabf7)"],
  PRVNI_POMOC_SE_SAMEM: ["+", "linear-gradient(135deg,#c92a2a,#ff6b6b)"],
  RODINNY_KALENDAR: ["Ka", "linear-gradient(135deg,#0c8599,#3bc9db)"],
  SAMUV_SVET_KOLEM_NAS: ["Sv", "linear-gradient(135deg,#2b8a3e,#94d82d)"],
  SYNTHESIS_KOLEBKA: ["Ko", "linear-gradient(135deg,#212529,#495057)"],
};
// Kategorie Sam (Jiří 24. 12. 2026 20:15, oprava 20:16):
// projekty se Samem jako jedna kategorie; Rodinný kalendář
// do Sama nepatří, je společný pro všechny projekty a stojí
// samostatně vedle Táta má právo.
export const SAM_CATEGORY_PROJECT_IDS = [
  "BEZPECNE_SE_SAMEM", "PRIBEH_SE_SAMEM", "MATEMATIKA_SE_SAMEM",
  "CTENI_SE_SAMEM", "SAMOVY_MINIHY",
  "SAMUV_SVET_KOLEM_NAS",
];
// Společné projekty (Jiří 24. 12. 2026 20:16–20:17):
// Rodinný kalendář, První pomoc i Piktos patří víc
// projektům, ne jen Samovi ani Tátovi.
export const SHARED_PROJECT_IDS = [
  "RODINNY_KALENDAR", "PRVNI_POMOC_SE_SAMEM", "PIKTOS",
];
export function projectCategoryOf(productId) {
  if (productId === "TATA_MA_PRAVO") return "tata";
  if (SAM_CATEGORY_PROJECT_IDS.includes(productId)) return "sam";
  if (SHARED_PROJECT_IDS.includes(productId)) return "spolecny";
  return "ostatni";
}
// Dlaždice úvodní stránky: Táta samostatně, kategorie Sam
// a Společné projekty jako vlastní dlaždice, ostatní
// samostatně. Prázdná kategorie se nezobrazuje; vstup už je
// filtrovaný podle RBAC.
export function homeTiles(projects) {
  const list = homeProjects(projects);
  const tiles = [];
  for (const [id, label, note] of [
    ["sam", "Sam", "projekty se Samem"],
    ["spolecny", "Společné projekty",
      "patří víc projektům"],
  ]) {
    const inCat = list.filter(
      (p) => projectCategoryOf(p.productId) === id);
    if (inCat.length) {
      tiles.push({ type: "category", id, label, note,
        projects: inCat });
    }
  }
  for (const prod of list) {
    const cat = projectCategoryOf(prod.productId);
    if (cat === "sam" || cat === "spolecny") continue;
    tiles.push({ type: "project", project: prod,
      category: cat, note: "" });
  }
  const rank = (t) => t.type === "category"
    ? (t.id === "sam" ? 1 : 2)
    : t.category === "tata" ? 0 : 3;
  return tiles.sort((a, b) => rank(a) - rank(b));
}
export function homeProjects(projects) {
  const rank = new Map(HOME_PROJECT_ORDER.map((id, i) => [id, i]));
  return [...(projects || [])]
    .filter((p) => p.status !== "archived")
    .sort((a, b) =>
      (rank.get(a.productId) ?? 999) - (rank.get(b.productId) ?? 999) ||
      String(a.name).localeCompare(String(b.name), "cs"));
}
// Globální nastavení z úvodní stránky: jako první Práce,
// pohled podle pozice (Jiří 24. 12. 2026 20:20): položky
// scope:"all" vidí jen neomezený admin (majitel); člen týmu
// a dobrovolník vidí jen věci své pozice (schránka, Wiki,
// přehled, podpora svých projektů, můj účet, nápověda) a
// na úvodní stránce jen své projekty/kategorie (server
// filtruje /v1/admin/products podle RBAC).
// dál zbytek. Každá položka vede na existující sekci/záložku,
// Wiki má vlastní stránku /wiki (vlna 1.20.60 sloučená
// do 1.20.63), položka vede přímo na ni.
export const GLOBAL_SETTINGS_GROUPS = [
  { id: "prace", label: "Práce", items: [
    { label: "Schránka", section: "lide", tab: "schranka" },
    { label: "Úkoly a fronta", scope: "all", href: "fronta/" },
    { label: "Brány ke schválení", scope: "all", section: "brany", tab: "cekajici" },
    { label: "Wiki", href: "/wiki" },
    { label: "Přehled a oznámení", section: "prehled", tab: "prehled" },
    { label: "Podpora a tickety", section: "podpora", tab: "tickety" },
    { label: "Statistiky", section: "projekty", tab: "statistiky" },
    { label: "Bezpečnostní limity", section: "provoz", tab: "limity" },
  ] },
  { id: "lide", label: "Lidé a role", items: [
    { label: "Dobrovolníci", scope: "all", section: "lide", tab: "dobrovolnici" },
    { label: "Uživatelé", scope: "all", section: "lide", tab: "uzivatele" },
    { label: "Admin účty", scope: "all", section: "lide", tab: "admin-ucty" },
    { label: "Připravujeme (SiD, adresář)", scope: "all", section: "lide", tab: "pripravujeme" },
  ] },
  { id: "agenti", label: "Agenti a konektory", items: [
    { label: "Agenti a konektory", scope: "all", section: "lide", tab: "agenti" },
    { label: "API klíče", scope: "all", section: "lide", tab: "api-klice" },
  ] },
  { id: "licence", label: "Licence", items: [
    { label: "Licence a instalace", scope: "all", section: "lide", tab: "licence" },
  ] },
  { id: "katalog", label: "Katalog projektů", items: [
    { label: "Všechny projekty a veřejný stav", scope: "all", section: "projekty", tab: "seznam" },
    { label: "Veřejný rozcestník a obchod", scope: "all", section: "projekty", tab: "rozcestnik" },
    { label: "Obsah a stránky projektů", scope: "all", section: "obsah", tab: "stranky" },
  ] },
  { id: "provoz", label: "Provoz a audit", items: [
    { label: "Stav služeb", scope: "all", section: "provoz", tab: "stav" },
    { label: "Bezpečnost a audit", scope: "all", section: "provoz", tab: "bezpecnost" },
    { label: "Rozhodnutí bran", scope: "all", section: "brany", tab: "rozhodnuti" },
  ] },
  { id: "nastaveni", label: "Nastavení Controlu", items: [
    { label: "Nastavení a můj účet", section: "provoz", tab: "nastaveni" },
  ] },
  { id: "napoveda", label: "Nápověda", items: [
    { label: "Nápověda", section: "provoz", tab: "napoveda" },
  ] },
];

// Samostatné funkce na úvodní stránce (Jiří 24. 12. 2026
// 22:53): schránka kolegů jako samostatná funkce na hlavní
// stránce stejně jako sdílená paměť (Wiki) — vlastní karta
// vedle projektů/kategorií s počtem, jeden ťuk a jsi tam.
// Ne schované v globálním nastavení ani pod Lidé; odkaz
// z globálního nastavení zůstává. Podle role: kdo funkci
// smí vidět, vidí kartu; kdo ne, kartu nevidí (počty se
// načítají z API a při odmítnutí se karta skryje).
export const HOME_FUNCTION_CARDS = [
  { id: "schranka", label: "Schránka kolegů", icon: "✉",
    note: "úkoly a zprávy týmu", countLabel: "otevřených úkolů",
    section: "lide", tab: "schranka",
    bg: "linear-gradient(135deg,#064bb5,#00a6c8)" },
  { id: "wiki", label: "Wiki — sdílená paměť", icon: "W",
    note: "společná paměť týmu", countLabel: "článků",
    href: "/wiki",
    bg: "linear-gradient(135deg,#0b7a55,#00b8a9)" },
  { id: "sofie-ai", label: "Sofie a umělá inteligence",
    icon: "🤖", note: "globální správa AI Synthesis",
    countLabel: "oblastí správy AI",
    section: "prehled", tab: "sofie-ai",
    bg: "linear-gradient(135deg,#4c1d95,#2563eb)" },
  { id: "statistiky-ai", label: "Statistiky úspěšnosti AI",
    icon: "★", note: "živá tabulka týmu ze schránky",
    countLabel: "doložených úspěchů",
    section: "prehled", tab: "statistiky-ai",
    bg: "linear-gradient(135deg,#b45309,#f59e0b)" },
];

// Vlastní administrace projektu ve stylu Táta má právo
// (Jiří 24. 12. 2026 20:02): ťuknutí na ikonu projektu
// otevře administraci toho projektu — stejná kostra a
// vzhled, české menu podle kategorií přizpůsobené roli,
// pastelové bento karty, přehled nahoře. Sekce jen podle
// toho, co projekt skutečně má podle capability
// manifestu (accepts/operations ve stavu available);
// co projekt nemá, se nezobrazuje vůbec. Jedna stránka
// jedna funkce: karta vede na existující sekci/záložku.
// requires: "accepts.<klíč>" / "operations.<klíč>" / null
// (vždy). perm vidí jen neomezený admin. samOnly část má
// jen Bezpečně se Samem.
export const PROJECT_ADMIN_SECTIONS = [
  { id: "prehled", label: "Přehled projektu", requires: null,
    section: "projekty", tab: "projekt",
    description: "Stav, veřejný stav a počty projektu na jednom místě." },
  { id: "obsah", label: "Obsah", requires: "accepts.content",
    section: "obsah", tab: "aplikace", samOnly: true,
    description: "Stránky, texty a média projektu." },
  { id: "podpora", label: "Podpora", requires: "accepts.support",
    section: "podpora", tab: "tickety", samOnly: true,
    description: "Dotazy a podněty od lidí a odpovědi na ně." },
  { id: "lide", label: "Uživatelé a role", requires: "accepts.identity",
    section: "lide", tab: "uzivatele", samOnly: true,
    description: "Uživatelské účty projektu a jejich role." },
  { id: "licence", label: "Licence", requires: "accepts.licences",
    section: "lide", tab: "licence",
    description: "Licence a instalace projektu." },
  { id: "prepinace", label: "Přepínače funkcí",
    requires: "accepts.featureFlags",
    section: "projekty", tab: "prepinace",
    description: "Co má projekt zapnuté a vypnuté, citlivé jen s potvrzením." },
  { id: "verejny-stav", label: "Veřejný stav", requires: null,
    section: "projekty", tab: "rozcestnik",
    description: "Veřejně aktivní, pozastavená nebo skrytá napříč projekty." },
  { id: "provoz", label: "Provoz a audit",
    requires: "operations.operations",
    section: "provoz", tab: "bezpecnost",
    description: "Stav služeb, bezpečnost a záznam změn projektu." },
  { id: "nastaveni", label: "Nastavení projektu",
    requires: "operations.settings", action: "detail",
    description: "Údaje projektu, členství a oprávnění." },
];
function capabilityAvailable(capabilities, requires) {
  if (!requires) return true;
  const [group, key] = requires.split(".");
  const entry = capabilities && capabilities[group] &&
    capabilities[group][key];
  if (entry === true) return true;
  return Boolean(entry && entry.state === "available");
}
// Viditelné sekce administrace projektu pro daný manifest,
// oprávnění a projekt. Bez manifestu (ještě nenačtený)
// jen sekce bez požadavku — nic se nepředstírá.
export function projectAdminSections(capabilities,
  { permissions = [], projectId = "" } = {}) {
  const perms = new Set(permissions || []);
  return PROJECT_ADMIN_SECTIONS.filter((s) =>
    (!s.perm || perms.has(s.perm)) &&
    !(s.samOnly && projectId !== SAM_PROJECT_ID) &&
    capabilityAvailable(capabilities, s.requires));
}

// Oblasti administrace každého projektu jako Táta má právo
// (Jiří 24. 12. 2026 22:28, 1.20.65): stejná kostra napříč
// projekty — přehled systému, obsah, lidé a přístupy, pomoc
// a komunita, provoz, audit, statistiky, kvalita, licence,
// přepínače, veřejný stav, nastavení. Oblast je dostupná
// jen podle capability manifestu; připravovaná se pravdivě
// označí bez slibu a nevede na hotovou funkci. Podfunkce
// samOnly má jen Bezpečně se Samem, ostatní projekty ji
// nedostanou ani jako slib.
export const PROJECT_ADMIN_AREAS = [
  { id: "prehled-systemu", label: "Přehled systému",
    description: "Stav, verze, aktivní moduly a rychlé akce projektu.",
    requires: null, section: "projekty", tab: "projekt",
    functions: [
      { label: "Stav a verze projektu", section: "projekty", tab: "projekt" },
      { label: "Aktivní moduly a funkce", section: "projekty", tab: "moduly" },
      { label: "Rychlé akce", section: "projekty", tab: "projekt" },
    ] },
  { id: "obsah", label: "Obsah webu a aplikace",
    description: "Menu webu, přesměrování a obsah projektu.",
    requires: "accepts.content", section: "obsah", tab: "menu",
    functions: [
      { label: "Menu webu", section: "obsah", tab: "menu" },
      { label: "Přesměrování", section: "obsah", tab: "presmerovani" },
      { label: "Stránky webu", section: "obsah", tab: "stranky", samOnly: true },
      { label: "Obsah aplikace a média", section: "obsah", tab: "aplikace", samOnly: true },
    ] },
  { id: "lide", label: "Lidé a přístupy",
    description: "Kdo má k projektu přístup a v jaké roli.",
    requires: "accepts.identity", section: "lide", tab: "api-klice",
    functions: [
      { label: "API klíče projektu", section: "lide", tab: "api-klice" },
      { label: "Uživatelé a role", section: "lide", tab: "uzivatele", samOnly: true },
      { label: "Dobrovolníci", section: "lide", tab: "dobrovolnici", samOnly: true },
    ] },
  { id: "pomoc", label: "Pomoc a komunita",
    description: "Dotazy a podněty od lidí a odpovědi na ně.",
    requires: "accepts.support", section: "podpora", tab: "tickety",
    functions: [
      { label: "Tickety a podněty", section: "podpora", tab: "tickety" },
    ] },
  { id: "provoz", label: "Provoz",
    description: "Stav služeb a provozní přehled projektu.",
    requires: "operations.operations", section: "provoz", tab: "stav",
    functions: [
      { label: "Stav služeb", section: "provoz", tab: "stav" },
    ] },
  { id: "audit", label: "Bezpečnost a audit",
    description: "Záznam změn a bezpečnostní přehled projektu.",
    requires: "operations.operations", section: "provoz", tab: "bezpecnost",
    functions: [
      { label: "Bezpečnost a audit", section: "provoz", tab: "bezpecnost" },
    ] },
  { id: "statistiky", label: "Statistiky",
    description: "Anonymní souhrny instalací a používání projektu.",
    requires: "accepts.licences", section: "projekty", tab: "statistiky",
    functions: [
      { label: "Statistiky projektu", section: "projekty", tab: "statistiky" },
      { label: "Licence a instalace", section: "lide", tab: "licence" },
    ] },
  { id: "kvalita", label: "Kvalita a úplnost",
    description: "Co projektu chybí k úplné administraci, pravdivě bez slibů.",
    requires: null, section: "projekty", tab: "kvalita",
    functions: [
      { label: "Kontrola úplnosti administrace", section: "projekty", tab: "kvalita" },
    ] },
  { id: "licence", label: "Licence",
    description: "Licence a instalace projektu.",
    requires: "accepts.licences", section: "lide", tab: "licence",
    functions: [
      { label: "Licence a instalace", section: "lide", tab: "licence" },
    ] },
  { id: "prepinace", label: "Přepínače funkcí",
    description: "Co má projekt zapnuté a vypnuté, citlivé jen s potvrzením.",
    requires: "accepts.featureFlags", section: "projekty", tab: "prepinace",
    functions: [
      { label: "Přepínače funkcí", section: "projekty", tab: "prepinace" },
    ] },
  { id: "verejny-stav", label: "Veřejný stav",
    description: "Veřejně aktivní, pozastavená nebo skrytá napříč projekty.",
    requires: null, section: "projekty", tab: "rozcestnik",
    functions: [
      { label: "Veřejný stav a rozcestník", section: "projekty", tab: "rozcestnik" },
    ] },
  { id: "nastaveni", label: "Nastavení projektu",
    description: "Údaje projektu, členství a oprávnění.",
    requires: "operations.settings", action: "detail",
    functions: [
      { label: "Nastavení projektu", action: "detail" },
    ] },
];
function capabilityState(capabilities, requires) {
  if (!requires) return "available";
  const [group, key] = requires.split(".");
  const entry = capabilities && capabilities[group] &&
    capabilities[group][key];
  if (entry === true) return "available";
  return entry && entry.state ? entry.state : "planned";
}
// Oblasti administrace projektu se stavem podle manifestu:
// available = obsloužitelné v Controlu, planned =
// připravované (pravdivě označené, bez slibu a bez odkazu
// na hotovou funkci). Podfunkce, kterou projekt nemá
// (samOnly pro jiný projekt), se vůbec neuvádí.
export function projectAdminAreas(capabilities,
  { projectId = "" } = {}) {
  return PROJECT_ADMIN_AREAS.map((area) => {
    const state = capabilityState(capabilities, area.requires);
    return {
      ...area,
      state,
      stateLabel: state === "available" ? "Dostupné"
        : "Připravujeme",
      functions: area.functions.filter((f) =>
        !(f.samOnly && projectId !== SAM_PROJECT_ID)),
    };
  });
}

// Rozdělení portálu pro lidi a pro AI (Jiří 25. 12. 2026
// 11:20–11:22): nahoře přepínač Pro lidi / Pro AI, výchozí
// Pro lidi, volba v localStorage. Žádná funkce nemizí, jen
// patří do svého režimu; přímý hash odkaz režim přepne sám.
// Schránka kolegů je v obou režimech, ale rozdělená na část
// Pro AI a Pro lidi podle typu odesílatele a každá část je
// jen pro oprávněné (serverově, viz agent-messages.mjs).
export const PORTAL_MODES = [
  { id: "lide", label: "Pro lidi",
    note: "Projekty, obsah, podpora a lidé" },
  { id: "ai", label: "Pro AI",
    note: "Agenti, schránka, klíče, brány a provoz" },
];
export const DEFAULT_PORTAL_MODE = "lide";
// Záložky podle režimu. Schránka je v obou (část podle
// režimu), ostatní právě v jednom.
export const MODE_TABS = {
  lide: {
    prehled: ["", "prehled", "globalni"],
    projekty: ["seznam", "projekt", "prepinace", "statistiky",
      "moduly", "kvalita", "rozcestnik"],
    lide: ["dobrovolnici", "uzivatele", "licence", "agenti",
      "admin-ucty", "pripravujeme", "schranka"],
    obsah: ["stranky", "aplikace", "menu", "presmerovani"],
    podpora: ["tickety"],
    provoz: ["nastaveni", "napoveda"],
  },
  ai: {
    prehled: ["", "globalni", "sofie-ai", "statistiky-ai", "engineering",
      "uceni", "lojza"],
    lide: ["agenti", "schranka", "api-klice"],
    brany: ["cekajici", "rozhodnuti"],
    provoz: ["stav", "bezpecnost", "limity"],
  },
};
export function normalizePortalMode(mode) {
  return mode === "ai" ? "ai" : "lide";
}
// Režim cíle, nebo null = oba režimy (úvod, globální
// nastavení, schránka). Přímý odkaz na cíl jednoho režimu
// přepne portál do toho režimu.
export function modeForTarget(section, tab = "") {
  const inLide = (MODE_TABS.lide[section] || []).includes(tab);
  const inAi = (MODE_TABS.ai[section] || []).includes(tab);
  if (inLide && inAi) return null;
  if (inAi) return "ai";
  if (inLide) return "lide";
  return null;
}
export function tabInMode(mode, section, tab = "") {
  const target = modeForTarget(section, tab);
  return target === null || target === normalizePortalMode(mode);
}
export function sectionInMode(mode, section) {
  const sec = sectionById(section);
  if (!sec) return section === "prehled";
  if (!sec.tabs.length) return tabInMode(mode, section, "");
  return sec.tabs.some((t) => tabInMode(mode, section, t.id));
}
export function modeHomeTarget(mode) {
  return normalizePortalMode(mode) === "ai"
    ? { section: "lide", tab: "agenti" }
    : { section: "prehled", tab: DEFAULT_PREHLED_TAB };
}
// Část schránky podle typu odesílatele: AI kolegové a
// systém = Pro AI, lidé = Pro lidi. Nic se nemaže, jen filtr.
export function mailboxPartOfSenderKind(senderKind) {
  return senderKind === "human" ? "lide" : "ai";
}
export function mailboxPartForMode(mode) {
  return normalizePortalMode(mode) === "ai" ? "ai" : "lide";
}
export const MAILBOX_PARTS = [
  { id: "lide", label: "Pro lidi",
    note: "zprávy lidí — Jiří, dobrovolníci, uživatelé" },
  { id: "ai", label: "Pro AI",
    note: "zprávy AI kolegů — Sofie, Klára, Tomáš, Nela" },
];
// Nepřečtené zvlášť pro každou část; část bez oprávnění
// se do počtů vůbec nedostane (volající filtruje podle
// oprávnění, tady jen čistý součet povolených částí).
export function mailboxUnreadCounts(messages, allowedParts) {
  const allowed = new Set(allowedParts || ["lide", "ai"]);
  const counts = {};
  for (const part of allowed) counts[part] = 0;
  for (const m of messages || []) {
    const part = mailboxPartOfSenderKind(m.senderKind);
    if (!allowed.has(part)) continue;
    if (["new", "delivered"].includes(m.status) && !m.readAt) {
      counts[part] += 1;
    }
  }
  return counts;
}

// Globální správa AI (Jiří 26. 12. 2026): sekce přesunutá
// z administrace Táta má právo do Controlu. Karty vedou na
// funkce, které už v Controlu žijí (Wiki, statistiky AI,
// Lojza, schránka); oblasti, jejichž data a API zatím žijí
// v Tátovi (modely, telemetrie, QA, testy, trace, AI index),
// vedou pravdivě označeným odkazem tam, dokud nevznikne
// serverová proxy Control -> Táta vnitřní cestou. Žádná
// duplicitní data, žádný odkaz netvrdí hotový přesun.
export const SOFIE_AI_AREAS = [
  { id: "velin", label: "Řídicí přehled / Velín",
    note: "Lojza, fronta a stav týmu v Controlu; provozní velín Táty zatím odkazem",
    section: "prehled", tab: "lojza",
    tataPath: "/administrace/operations" },
  { id: "znalosti", label: "Znalosti Sofie a index",
    note: "Wiki — sdílená paměť v Controlu; AI index Táty zatím odkazem",
    href: "/wiki", tataPath: "/administrace?tab=ai-context" },
  { id: "kvalita", label: "Kontrola kvality / audity",
    note: "QA a audity zatím v Tátovi, přesun po proxy",
    tataPath: "/administrace/qa" },
  { id: "testy", label: "Automatické testy webu",
    note: "E2E testy zatím v Tátovi, přesun po proxy",
    tataPath: "/administrace?tab=tests" },
  { id: "zaznamy", label: "Záznamy práce Sofie",
    note: "Statistiky úspěšnosti AI a schránka v Controlu; trace zatím v Tátovi",
    section: "prehled", tab: "statistiky-ai",
    tataPath: "/administrace/orion" },
  { id: "modely", label: "Modely AI",
    note: "Registr modelů zatím v Tátovi, přesun po proxy a migraci dat",
    tataPath: "/administrace/ai-control-center" },
  { id: "spotreba", label: "Spotřeba a náklady AI",
    note: "Telemetrie zatím v Tátovi, přesun po proxy",
    tataPath: "/administrace/telemetrie" },
];
