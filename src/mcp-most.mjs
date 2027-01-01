// Most na míru pro externí AI (Jiří 27. 12. 2026 14:59
// „Teď ten most na míru“): ChatGPT (Karel) přes MCP
// Streamable HTTP, Gemini (Bára) přes stejné nástroje
// deklarované pro function calling. Nástroje neobsahují
// vlastní logiku — volají stávající agentní API týmž
// Bearer tokenem, takže RBAC, scopes, brány i audit
// platí stejně jako u kolegů Muse. Tajemství se
// v odpovědích nikdy nevrací (redakce níže) a audit
// nese jen název nástroje a stav, nikdy tělo ani token.

export const MCP_PROTOCOL_VERSIONS = [
  "2025-06-18", "2025-03-26", "2024-11-05",
];
export const MCP_MAX_OUTPUT_CHARS = 60_000;

const str = (description) => ({ type: "string", description });
const int = (description, extra = {}) =>
  ({ type: "integer", description, ...extra });
const obj = (properties, required = []) => ({
  type: "object", properties, required,
  additionalProperties: false,
});

// scope = požadovaný scope tokenu (null = stačí platný
// token). admin:write nahrazuje wiki/storage scopes
// stejně jako v /v1/wiki a agentním API.
// Wiki nástroje (1.22.10, Jiří 27. 12. 2026 15:26–15:27):
// přesně pět, žádný na mazání ani přepis článku.
// wiki_create_article smí jen nový slug, kolize se
// odmítne. Ostatní nástroje podle RBAC role tokenu.
export const MCP_WIKI_TOOLS = [
  "wiki_list", "wiki_search", "wiki_read_article",
  "wiki_create_article", "wiki_add_comment",
];
export const MCP_TOOLS = [
  { name: "whoami", scope: null,
    description: "Kdo jsem v Synthesis: jméno, role, scopes a projekty tokenu. Volej jako první pro ověření přístupu.",
    inputSchema: obj({}) },
  { name: "wiki_list", scope: "wiki:read", wiki: true,
    description: "Kategorie a seznam článků společné Wiki paměti Synthesis s celkovým počtem. Stránkuj přes limit a offset, filtruj category nebo project.",
    inputSchema: obj({
      category: str("Nepovinná kategorie nebo police."),
      project: str("Nepovinný projekt."),
      tag: str("Nepovinný štítek."),
      limit: int("Počet článků, výchozí 50, max 100.",
        { minimum: 1, maximum: 100 }),
      offset: int("Posun pro další stránku.",
        { minimum: 0 }),
    }) },
  { name: "wiki_search", scope: "wiki:read", wiki: true,
    description: "Hledání ve společné Wiki paměti Synthesis v názvech i obsahu. Vrací metadata a úryvky, celý článek přes wiki_read_article. Stránkuj přes offset.",
    inputSchema: obj({
      query: str("Hledaný text."),
      limit: int("Počet výsledků, výchozí 20, max 100.",
        { minimum: 1, maximum: 100 }),
      offset: int("Posun pro další stránku.",
        { minimum: 0 }),
    }, ["query"]) },
  { name: "wiki_read_article", scope: "wiki:read",
    wiki: true,
    description: "Kompletní článek Wiki podle slug. Dlouhý článek se vrací po částech: offset je pozice v textu, nextOffset pokračování, hasMore říká, zda zbývá další část. Nikdy se tiše nezkracuje.",
    inputSchema: obj({
      slug: str("Slug článku, např. ustava-ai-synthesis."),
      offset: int("Pozice v textu článku, výchozí 0.",
        { minimum: 0 }),
      limitChars: int("Délka části, výchozí 40000, max 50000.",
        { minimum: 1000, maximum: 50000 }),
    }, ["slug"]) },
  { name: "wiki_create_article", scope: "wiki:write",
    wiki: true,
    description: "Vytvoření nového článku Wiki pod tvou identitou. Jen nový slug; existující článek se nikdy nepřepíše a kolize se odmítne. Tajemství, kódy ani tokeny do Wiki nikdy nepiš — server je odmítne.",
    inputSchema: obj({
      title: str("Titulek článku."),
      body: str("Text článku v markdownu."),
      slug: str("Nepovinný slug; bez něj se odvodí z titulku."),
      project: str("Nepovinný projekt/police."),
      category: str("Nepovinná kategorie."),
    }, ["title", "body"]) },
  { name: "wiki_add_comment", scope: "wiki:write",
    wiki: true,
    description: "Přidání komentáře k existujícímu článku Wiki pod tvou identitou. Tajemství do komentáře nikdy nepiš.",
    inputSchema: obj({
      slug: str("Slug článku."),
      body: str("Text komentáře, max 20000 znaků."),
    }, ["slug", "body"]) },
  { name: "messages_list", scope: "messages:read",
    description: "Moje schránka kolegů: jen metadata bez těl (úspora kontextu), delta přes sinceId = poslední viděné id.",
    inputSchema: obj({
      limit: int("Počet zpráv, výchozí 20, max 100.",
        { minimum: 1, maximum: 100 }),
      offset: int("Posun pro další stránku.",
        { minimum: 0 }),
      sinceId: int("Jen zprávy s id větším než tato hodnota.",
        { minimum: 0 }),
    }) },
  { name: "message_send", scope: "messages:write",
    description: "Zpráva kolegovi do schránky (Sofie, Klára, Tomáš, Nela podle connectorName z adresáře). Technické výsledky a blokéry patří sem, ne do společného chatu.",
    inputSchema: obj({
      to: str("ConnectorName příjemce, např. sofie."),
      subject: str("Předmět, max 160 znaků."),
      body: str("Tělo zprávy česky, s důkazem."),
      type: str("Nepovinný typ: info, zadani, vysledek, blokace, otazka."),
      priority: str("Nepovinná priorita: low, normal, high."),
    }, ["to", "subject", "body"]) },
  { name: "tasks_list", scope: "messages:read",
    description: "Úkoly ze schránky: jen metadata a stav (Context Pack), stránkuj přes offset.",
    inputSchema: obj({
      limit: int("Počet úkolů, výchozí 20, max 100.",
        { minimum: 1, maximum: 100 }),
      offset: int("Posun pro další stránku.",
        { minimum: 0 }),
      state: str("Nepovinný filtr stavu úkolu."),
    }) },
  { name: "next_task", scope: "messages:read",
    description: "Další volný úkol pro mě podle Motoru, nebo null, když žádný volný není. Bránové a cizí položky se nenabízejí.",
    inputSchema: obj({}) },
  { name: "storage_list", scope: "storage:read",
    description: "Výpis úložiště Synthesis podle prefixu, jen metadata souborů, stránkuj přes offset.",
    inputSchema: obj({
      prefix: str("Nepovinný prefix klíče, např. wiki-vzhled/."),
      limit: int("Počet souborů, výchozí 50, max 200.",
        { minimum: 1, maximum: 200 }),
      offset: int("Posun pro další stránku.",
        { minimum: 0 }),
    }) },
  { name: "overview", scope: "control:read",
    description: "Přehled projektů Synthesis v rozsahu tokenu a verze Controlu.",
    inputSchema: obj({}) },
  { name: "services_status", scope: "control:read",
    description: "Stav služeb Synthesis (health) v rozsahu tokenu.",
    inputSchema: obj({}) },
  { name: "chat_list", scope: "messages:read",
    description: "Čtení společného chatu Synthesis, jen místnosti, do kterých tě Jiří určil. Bez určení vrátí 403. Stránkuj přes limit, before a after.",
    inputSchema: obj({
      room: str("Místnost, výchozí spolecne."),
      limit: int("Počet zpráv, výchozí 50, max 100.",
        { minimum: 1, maximum: 100 }),
      before: int("Jen zprávy starší než toto id.",
        { minimum: 1 }),
      after: int("Jen zprávy novější než toto id.",
        { minimum: 1 }),
    }) },
  { name: "support_list", scope: "support:read",
    description: "Čtení support ticketů projektu, jen metadata podle politiky konektoru. Projekt podle productId z overview.",
    inputSchema: obj({
      projectId: str("ID projektu, např. TATA_MA_PRAVO."),
      status: str("Nepovinný filtr stavu ticketu."),
    }, ["projectId"]) },
  { name: "projects_list", scope: "control:read",
    description: "Seznam projektů Synthesis v rozsahu tokenu.",
    inputSchema: obj({}) },
  { name: "project_get", scope: "control:read",
    description: "Detail projektu podle productId z projects_list.",
    inputSchema: obj({
      projectId: str("ID projektu."),
    }, ["projectId"]) },
  { name: "project_features", scope: "control:read",
    description: "Přepínače funkcí projektu, jen čtení. Citlivé přepínače mění jen Sofie se schvalovacím záznamem.",
    inputSchema: obj({
      projectId: str("ID projektu."),
    }, ["projectId"]) },
  { name: "licences_summary", scope: "licences:read",
    description: "Souhrn licencí a instalací projektu, jen agregáty.",
    inputSchema: obj({
      projectId: str("ID projektu."),
    }, ["projectId"]) },
  { name: "content_list", scope: "content:read",
    description: "Obsah projektu přes agentní API, pokud ho projekt podporuje.",
    inputSchema: obj({
      projectId: str("ID projektu."),
    }, ["projectId"]) },
  { name: "audit_list", scope: "audit:read",
    description: "Auditní záznamy v rozsahu tokenu, stránkuj přes offset, filtruj action nebo q. Tajemství se nevracejí.",
    inputSchema: obj({
      projectId: str("Nepovinné ID projektu."),
      action: str("Nepovinný filtr akce."),
      query: str("Nepovinné hledání v auditu."),
      limit: int("Počet záznamů, výchozí 50, max 100.",
        { minimum: 1, maximum: 100 }),
      offset: int("Posun pro další stránku.",
        { minimum: 0 }),
    }) },
  { name: "help_list", scope: "help:read",
    description: "Seznam témat nápovědy Controlu.",
    inputSchema: obj({}) },
  { name: "help_get", scope: "help:read",
    description: "Celé téma nápovědy podle id z help_list.",
    inputSchema: obj({
      topicId: str("ID tématu nápovědy."),
    }, ["topicId"]) },
  { name: "mail_list", scope: "mail:read",
    description: "Moje vázaná e-mailová schránka, jen seznam zpráv. Bez vázané schránky vrátí 404 s dalším krokem.",
    inputSchema: obj({
      limit: int("Počet zpráv, výchozí 20, max 50.",
        { minimum: 1, maximum: 50 }),
      offset: int("Posun pro další stránku.",
        { minimum: 0 }),
    }) },
  { name: "admin_read", scope: "admin:write",
    description: "Čtení administrace přes agentní API, cesta bez počátečního lomítka, např. products. Hodnoty tajemství se nikdy nevracejí.",
    inputSchema: obj({
      path: str("Cesta administrace, např. products nebo features."),
    }, ["path"]) },
  { name: "admin_write", scope: "admin:write",
    description: "Zápis do administrace přes agentní API podle RBAC, jen POST, PATCH nebo PUT. Nikdy správa tokenů, rolí, účtů, tajemství ani mazání; takové cesty server odmítne. Citlivé přepínače jen se schvalovacím záznamem Sofie.",
    inputSchema: obj({
      method: str("POST, PATCH nebo PUT."),
      path: str("Cesta administrace bez počátečního lomítka."),
      body: { type: "object",
        description: "Tělo požadavku jako objekt.",
        additionalProperties: true },
      idempotencyKey: str("Nepovinný klíč idempotence."),
    }, ["method", "path"]) },
];

// Viditelnost v tools/list podle scopes tokenu. Wiki-only
// role vidí přesně pět Wiki nástrojů a nic mimo Wiki;
// ostatní tokeny whoami a nástroje podle svých scopes
// (admin:write nahrazuje scopes jako v agentním API).
export function mcpVisibleTools(role, scopes = []) {
  if (role === "externi-ai-wiki") {
    return MCP_TOOLS.filter((t) => t.wiki === true);
  }
  return MCP_TOOLS.filter((t) => !t.scope ||
    scopes.includes(t.scope) ||
    scopes.includes("admin:write"));
}

export const MCP_TOOL_BY_NAME = new Map(
  MCP_TOOLS.map((t) => [t.name, t]));

// Administrace přes MCP nikdy: tokeny, role, účty,
// pozvánky, politika, schválení, tajemství. Brány drží
// Sofie/Jiří i pro plnou roli auditora.
export const MCP_ADMIN_DENIED_SEGMENTS = [
  "agent-tokens", "agent-policy", "agent-approvals",
  "agent-volunteers", "agent-people", "agent-onboarding",
  "agent-message-optins", "mailbox-permissions",
  "tool-approval-rules", "admin-accounts", "invites",
  "account", "rbac", "secrets", "trezor",
];
const clampInt = (v, fallback, min, max) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n)
    ? Math.min(max, Math.max(min, n)) : fallback;
};
const qs = (params) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      p.set(k, String(v));
    }
  }
  const s = p.toString();
  return s ? `?${s}` : "";
};

// Mapování nástroje na stávající agentní API. Žádná
// duplicitní logika: RBAC i brány vynutí volaný endpoint.
export function mcpToolRequest(name, args = {}) {
  const a = args && typeof args === "object" ? args : {};
  switch (name) {
    case "whoami":
      return { method: "GET", path: "/v1/agent/me" };
    case "wiki_search":
      return { method: "GET", path: "/v1/wiki/articles" + qs({
        query: String(a.query ?? "").slice(0, 200),
        limit: clampInt(a.limit, 20, 1, 100),
        offset: clampInt(a.offset, 0, 0, 1_000_000),
      }) };
    case "chat_list":
      return { method: "GET",
        path: "/v1/chat/rooms/" +
          encodeURIComponent(
            String(a.room ?? "spolecne").slice(0, 120)) +
          "/messages" + qs({
            limit: clampInt(a.limit, 50, 1, 100),
            before: a.before === undefined ? undefined
              : clampInt(a.before, 1, 1, 1_000_000_000),
            after: a.after === undefined ? undefined
              : clampInt(a.after, 1, 1, 1_000_000_000),
          }) };
    case "support_list":
      return { method: "GET",
        path: "/v1/agent/projects/" +
          encodeURIComponent(
            String(a.projectId ?? "").slice(0, 120)) +
          "/support/tickets" + qs({
            status: a.status
              ? String(a.status).slice(0, 60) : undefined,
          }) };
    case "messages_list":
      return { method: "GET", path: "/v1/agent/messages" + qs({
        meta: 1,
        limit: clampInt(a.limit, 20, 1, 100),
        offset: clampInt(a.offset, 0, 0, 1_000_000),
        sinceId: a.sinceId === undefined ? undefined
          : clampInt(a.sinceId, 0, 0, 1_000_000_000),
      }) };
    case "message_send":
      return { method: "POST",
        path: "/v1/agent/colleagues/message",
        body: {
          to: String(a.to ?? "").slice(0, 120),
          subject: String(a.subject ?? "").slice(0, 160),
          body: String(a.body ?? ""),
          ...(a.type ? { type: String(a.type).slice(0, 40) }
            : {}),
          ...(a.priority
            ? { priority: String(a.priority).slice(0, 20) }
            : {}),
        } };
    case "tasks_list":
      return { method: "GET", path: "/v1/agent/tasks" + qs({
        meta: 1,
        limit: clampInt(a.limit, 20, 1, 100),
        offset: clampInt(a.offset, 0, 0, 1_000_000),
        state: a.state ? String(a.state).slice(0, 60)
          : undefined,
      }) };
    case "next_task":
      return { method: "GET", path: "/v1/agent/tasks" + qs({
        meta: 1, claim: "free", limit: 1, offset: 0,
      }), pickFirstTask: true };
    case "storage_list":
      return { method: "GET", path: "/v1/agent/storage" + qs({
        prefix: a.prefix ? String(a.prefix).slice(0, 300)
          : undefined,
        limit: clampInt(a.limit, 50, 1, 200),
        offset: clampInt(a.offset, 0, 0, 1_000_000),
      }) };
    case "overview":
      return { method: "GET", path: "/v1/agent/overview" };
    case "services_status":
      return { method: "GET",
        path: "/v1/agent/gateway/health" };
    case "projects_list":
      return { method: "GET", path: "/v1/agent/projects" };
    case "project_get":
      return { method: "GET",
        path: "/v1/agent/projects/" + encodeURIComponent(
          String(a.projectId ?? "").slice(0, 120)) };
    case "project_features":
      return { method: "GET",
        path: "/v1/agent/projects/" + encodeURIComponent(
          String(a.projectId ?? "").slice(0, 120)) +
          "/features" };
    case "licences_summary":
      return { method: "GET",
        path: "/v1/agent/projects/" + encodeURIComponent(
          String(a.projectId ?? "").slice(0, 120)) +
          "/licences/summary" };
    case "content_list":
      return { method: "GET",
        path: "/v1/agent/projects/" + encodeURIComponent(
          String(a.projectId ?? "").slice(0, 120)) +
          "/content" };
    case "audit_list":
      return { method: "GET", path: "/v1/agent/audit" + qs({
        productId: a.projectId
          ? String(a.projectId).slice(0, 120) : undefined,
        action: a.action
          ? String(a.action).slice(0, 120) : undefined,
        q: a.query ? String(a.query).slice(0, 200) : undefined,
        limit: clampInt(a.limit, 50, 1, 100),
        offset: clampInt(a.offset, 0, 0, 1_000_000),
      }) };
    case "help_list":
      return { method: "GET", path: "/v1/agent/help" };
    case "help_get":
      return { method: "GET", path: "/v1/agent/help/" +
        encodeURIComponent(
          String(a.topicId ?? "").slice(0, 120)) };
    case "mail_list":
      return { method: "GET",
        path: "/v1/agent/mail/messages" + qs({
          limit: clampInt(a.limit, 20, 1, 50),
          offset: clampInt(a.offset, 0, 0, 1_000_000),
        }) };
    case "admin_read":
    case "admin_write": {
      const rawPath = String(a.path ?? "")
        .replace(/^\/+/, "").slice(0, 500);
      const segs = rawPath.split("/").filter(Boolean);
      const denied = !segs.length ||
        segs.some((x) => x === ".." || x === ".") ||
        MCP_ADMIN_DENIED_SEGMENTS.some((d) =>
          segs.includes(d)) ||
        /delete|revoke|rotate|secret|trezor|password|heslo/i
          .test(rawPath);
      if (denied) return { denied: true, path: rawPath };
      const method = name === "admin_read" ? "GET"
        : String(a.method ?? "").toUpperCase();
      if (!["GET", "POST", "PATCH", "PUT"]
          .includes(method)) {
        return { denied: true, path: rawPath };
      }
      return { method,
        path: "/v1/agent/admin/" +
          segs.map(encodeURIComponent).join("/"),
        ...(method === "GET" ? {} : {
          body: a.body && typeof a.body === "object"
            ? a.body : {},
          idempotencyKey: a.idempotencyKey
            ? String(a.idempotencyKey).slice(0, 200)
            : undefined,
        }) };
    }
    default:
      return null;
  }
}

const SECRET_KEY_RE =
  /(token|secret|password|heslo|api[-_]?key|authorization|cookie|kod|code)/i;
const SECRET_VALUE_RE =
  /\b(syn_agent_|wiki_|syn_)[A-Za-z0-9_-]{12,}\b/g;

// Redakce tajemství z výstupu nástroje: hodnoty pod
// citlivými klíči i tvary tokenů/kódů v textu. Prefix
// tokenu (veřejný identifikátor pro audit) zůstává.
export function redactMcpOutput(value, depth = 0) {
  if (depth > 8) return "[zkráceno]";
  if (typeof value === "string") {
    return value.replace(SECRET_VALUE_RE, "[tajemství skryto]");
  }
  if (Array.isArray(value)) {
    return value.map((v) => redactMcpOutput(v, depth + 1));
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SECRET_KEY_RE.test(k) &&
          !/prefix|tokenId|expires/i.test(k)
        ? "[tajemství skryto]"
        : redactMcpOutput(v, depth + 1);
    }
    return out;
  }
  return value;
}

export function mcpToolResultText(payload) {
  let text = JSON.stringify(redactMcpOutput(payload), null, 2);
  if (text.length > MCP_MAX_OUTPUT_CHARS) {
    text = text.slice(0, MCP_MAX_OUTPUT_CHARS) +
      "\n…[výstup zkrácen, použij limit/offset nebo " +
      "wiki_read_article po částech]";
  }
  return text;
}

// Gemini function calling: stejné nástroje jako
// deklarace funkcí (bez scope, ten vynutí token Báry).
export function geminiFunctionDeclarations() {
  return MCP_TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.inputSchema,
  }));
}

// ---- MCP Resources (1.22.12, Jiří 27. 12. 2026 15:39
// „Tak to dodělej do plně funkčního mostu“ podle Notion
// dokumentu Synthesis MCP): strukturované čtení Wiki,
// projektů, úkolů, auditu a provozu podle scopes tokenu.
// Resources jsou jen čtení, tajemství se redigují stejně
// jako u nástrojů a Wiki článek se vrací po částech přes
// offset/nextOffset v URI, nikdy tiše oříznutý.
export const MCP_RESOURCES = [
  { uri: "synthesis://wiki/categories", scope: "wiki:read",
    wiki: true, name: "wiki-categories",
    title: "Wiki – kategorie a police",
    description: "Police, kategorie a počty článků společné Wiki paměti Synthesis.",
    mimeType: "application/json" },
  { uri: "synthesis://wiki/articles", scope: "wiki:read",
    wiki: true, name: "wiki-articles",
    title: "Wiki – seznam článků",
    description: "Stránkovaný seznam článků Wiki; parametry limit, offset, category, project, tag v URI.",
    mimeType: "application/json" },
  { uri: "synthesis://projects", scope: "control:read",
    name: "projects", title: "Projekty Synthesis",
    description: "Seznam projektů v rozsahu tokenu.",
    mimeType: "application/json" },
  { uri: "synthesis://tasks", scope: "messages:read",
    name: "tasks", title: "Úkoly Motoru",
    description: "Úkoly ze schránky, jen metadata; parametry limit, offset, state v URI.",
    mimeType: "application/json" },
  { uri: "synthesis://audit", scope: "audit:read",
    name: "audit", title: "Audit",
    description: "Auditní záznamy v rozsahu tokenu; parametry limit, offset, action, q v URI. Tajemství se nevracejí.",
    mimeType: "application/json" },
  { uri: "synthesis://status", scope: "control:read",
    name: "status", title: "Provozní stav služeb",
    description: "Stav služeb Synthesis (health) v rozsahu tokenu.",
    mimeType: "application/json" },
  { uri: "synthesis://overview", scope: "control:read",
    name: "overview", title: "Přehled Synthesis",
    description: "Přehled projektů a verze Controlu v rozsahu tokenu.",
    mimeType: "application/json" },
];
export const MCP_RESOURCE_TEMPLATES = [
  { uriTemplate:
      "synthesis://wiki/article/{slug}",
    scope: "wiki:read", wiki: true,
    name: "wiki-article", title: "Wiki – článek",
    description: "Kompletní článek Wiki podle slug; dlouhý po částech přes ?offset= a ?limitChars=, pokračování nextOffset v obsahu.",
    mimeType: "application/json" },
  { uriTemplate: "synthesis://project/{projectId}",
    scope: "control:read",
    name: "project", title: "Projekt Synthesis",
    description: "Detail projektu podle productId ze synthesis://projects.",
    mimeType: "application/json" },
];

export function mcpVisibleResources(role, scopes = []) {
  if (role === "externi-ai-wiki") {
    return MCP_RESOURCES.filter((r) => r.wiki === true);
  }
  return MCP_RESOURCES.filter((r) =>
    scopes.includes(r.scope) ||
    scopes.includes("admin:write"));
}
export function mcpVisibleResourceTemplates(role,
    scopes = []) {
  if (role === "externi-ai-wiki") {
    return MCP_RESOURCE_TEMPLATES.filter(
      (r) => r.wiki === true);
  }
  return MCP_RESOURCE_TEMPLATES.filter((r) =>
    scopes.includes(r.scope) ||
    scopes.includes("admin:write"));
}

// Rozbor URI zdroje na druh, scope a případnou cestu
// agentního API. Neznámé URI vrací null, cesty mimo
// povolené zdroje se nikdy nepropustí.
export function parseMcpResourceUri(rawUri) {
  let url;
  try { url = new URL(String(rawUri ?? "")); }
  catch { return null; }
  if (url.protocol !== "synthesis:") return null;
  const parts = [url.hostname,
    ...url.pathname.split("/").filter(Boolean)]
    .map((p) => decodeURIComponent(p));
  const q = url.searchParams;
  const num = (key, fb, min, max) =>
    clampInt(q.get(key) ?? fb, fb, min, max);
  const key = parts.join("/");
  if (key === "wiki/categories") {
    return { kind: "wiki_categories", scope: "wiki:read",
      wiki: true };
  }
  if (key === "wiki/articles") {
    return { kind: "wiki_articles", scope: "wiki:read",
      wiki: true,
      category: String(q.get("category") ?? "").slice(0, 120),
      project: String(q.get("project") ?? "").slice(0, 120),
      tag: String(q.get("tag") ?? "").slice(0, 120),
      query: String(q.get("q") ?? "").slice(0, 200),
      limit: num("limit", 50, 1, 100),
      offset: num("offset", 0, 0, 1_000_000) };
  }
  if (parts.length === 3 && parts[0] === "wiki" &&
      parts[1] === "article" && parts[2]) {
    return { kind: "wiki_article", scope: "wiki:read",
      wiki: true, slug: parts[2].slice(0, 200),
      offset: num("offset", 0, 0, 10_000_000),
      limitChars: num("limitChars", 40_000, 1_000, 50_000) };
  }
  if (key === "projects") {
    return { kind: "api", scope: "control:read",
      path: "/v1/agent/projects" };
  }
  if (parts.length === 2 && parts[0] === "project" &&
      parts[1]) {
    return { kind: "api", scope: "control:read",
      path: "/v1/agent/projects/" +
        encodeURIComponent(parts[1].slice(0, 120)) };
  }
  if (key === "tasks") {
    return { kind: "api", scope: "messages:read",
      path: "/v1/agent/tasks" + qs({ meta: 1,
        limit: num("limit", 20, 1, 100),
        offset: num("offset", 0, 0, 1_000_000),
        state: q.get("state")
          ? String(q.get("state")).slice(0, 60)
          : undefined }) };
  }
  if (key === "audit") {
    return { kind: "api", scope: "audit:read",
      path: "/v1/agent/audit" + qs({
        action: q.get("action")
          ? String(q.get("action")).slice(0, 120)
          : undefined,
        q: q.get("q")
          ? String(q.get("q")).slice(0, 200) : undefined,
        limit: num("limit", 50, 1, 100),
        offset: num("offset", 0, 0, 1_000_000) }) };
  }
  if (key === "status") {
    return { kind: "api", scope: "control:read",
      path: "/v1/agent/gateway/health" };
  }
  if (key === "overview") {
    return { kind: "api", scope: "control:read",
      path: "/v1/agent/overview" };
  }
  return null;
}

// ---- MCP Prompts (1.22.12): opakovatelné pracovní
// postupy. Prompt je jen text zadání, nikdy neobchází
// oprávnění: nástroje a zdroje dál vynucují RBAC tokenu
// a brány drží Sofie, případně Jiří.
export const MCP_PROMPTS = [
  { name: "audit-projektu", title: "Audit projektu",
    description: "Nezávislý audit projektu Synthesis s důkazy, bez tvrzení bez ověření.",
    arguments: [
      { name: "projekt", required: true,
        description: "Název nebo productId projektu." },
      { name: "rozsah", required: false,
        description: "Nepovinný rozsah auditu." },
    ] },
  { name: "kontrola-vydani", title: "Kontrola vydání",
    description: "Kontrola připravenosti vydání: verze, testy, health, rollback a důkaz.",
    arguments: [
      { name: "projekt", required: true,
        description: "Název nebo productId projektu." },
      { name: "verze", required: false,
        description: "Nepovinná kontrolovaná verze." },
    ] },
  { name: "analyza-komunikace",
    title: "Analýza komunikace",
    description: "Analýza povolené komunikace týmu: opakování, rozpory a otevřené závazky.",
    arguments: [
      { name: "mistnost", required: false,
        description: "Nepovinná místnost chatu, výchozí spolecne." },
      { name: "tema", required: false,
        description: "Nepovinné téma analýzy." },
    ] },
  { name: "overeni-wiki", title: "Ověření Wiki",
    description: "Ověření společné Wiki paměti: počty, hledání a celý článek po částech.",
    arguments: [
      { name: "dotaz", required: false,
        description: "Nepovinný hledaný výraz, výchozí Ústava AI Synthesis." },
    ] },
];
export const MCP_PROMPT_BY_NAME = new Map(
  MCP_PROMPTS.map((p) => [p.name, p]));

const promptText = (text) => ({
  messages: [{ role: "user",
    content: { type: "text", text } }],
});
const GATE_NOTE = "Pracuj jen s nástroji a zdroji, " +
  "které ti tvůj token podle RBAC dovolí; prompt " +
  "oprávnění neobchází. Tajemství, kódy ani tokeny " +
  "nikdy nežádej, nepiš ani nevracej. Brány tajemství, " +
  "peněz, nenávratného mazání a rolí drží Sofie, " +
  "případně Jiří. Bez důkazu nic netvrď: u každého " +
  "závěru uveď zdroj, čas Europe/Prague a rozsah " +
  "kontroly, jinak napiš, že nevíš.";

export function mcpPromptMessages(name, args = {}) {
  const a = args && typeof args === "object" ? args : {};
  const val = (k, fb = "") =>
    String(a[k] ?? fb).slice(0, 300);
  switch (name) {
    case "audit-projektu": {
      if (!val("projekt")) {
        return { error: "missing_argument",
          argument: "projekt" };
      }
      return { description: "Audit projektu " +
          val("projekt"),
        ...promptText(
          `Proveď nezávislý audit projektu ${val("projekt")}` +
          (val("rozsah")
            ? ` v rozsahu: ${val("rozsah")}.` : ".") +
          " Nejdřív whoami a overview, pak projects_list " +
          "a project_get, project_features jen čtení, " +
          "tasks_list a audit_list, Wiki hledej přes " +
          "wiki_search a čti wiki_read_article po " +
          "částech. Rozliš ověřené, hlášené a neověřené, " +
          "nálezy seřaď podle závažnosti a ke každému " +
          "dej důkaz a další krok. Nic nenasazuj, " +
          "nepřepisuj cizí články a nic nemaž. " +
          GATE_NOTE) };
    }
    case "kontrola-vydani": {
      if (!val("projekt")) {
        return { error: "missing_argument",
          argument: "projekt" };
      }
      return { description: "Kontrola vydání " +
          val("projekt"),
        ...promptText(
          `Zkontroluj připravenost vydání projektu ` +
          `${val("projekt")}` +
          (val("verze") ? ` verze ${val("verze")}` : "") +
          ". Ověř verzi a health přes services_status " +
          "a zdroj synthesis://status, stav projektu " +
          "přes project_get a project_features, otevřené " +
          "úkoly přes tasks_list, poslední audit přes " +
          "audit_list a záznam vydání ve Wiki přes " +
          "wiki_search. Verdikt jen PASS, PASS S NÁLEZY " +
          "nebo FAIL s důkazem u každé položky; nasazení " +
          "sám neprováděj, bránu drží Sofie. " +
          GATE_NOTE) };
    }
    case "analyza-komunikace":
      return { description: "Analýza komunikace",
        ...promptText(
          "Analyzuj povolenou komunikaci týmu" +
          (val("tema") ? ` k tématu: ${val("tema")}` : "") +
          `. Místnost ${val("mistnost", "spolecne")} čti ` +
          "přes chat_list jen tehdy, když tě do ní Jiří " +
          "určil; při 403 to respektuj a pokračuj přes " +
          "messages_list a tasks_list v rozsahu tokenu. " +
          "Najdi opakování, rozpory a otevřené závazky, " +
          "cituj jen metadata a krátké úryvky s id zpráv, " +
          "osobní věci Jiřího do analýzy nepatří. " +
          GATE_NOTE) };
    case "overeni-wiki":
      return { description: "Ověření Wiki",
        ...promptText(
          "Ověř společnou Wiki paměť Synthesis. Přes " +
          "wiki_list nebo zdroj synthesis://wiki/articles " +
          "řekni celkový počet článků a kategorie, přes " +
          `wiki_search najdi „${val("dotaz",
            "Ústava AI Synthesis")}“ a nalezený článek ` +
          "přečti celý přes wiki_read_article po částech " +
          "podle nextOffset, dokud hasMore není false. " +
          "Uveď slug, počet znaků a počet částí. " +
          GATE_NOTE) };
    default:
      return null;
  }
}
