// OpenAPI 3.1 kontrakt /v1 (Control 1.20.28, etapa 1
// přímého napojení Sofie, Jiří schválil 21. 12. 2026 22:55).
//
// Dokument se generuje z tabulky rout níže (inventura
// skutečných rout ze server.mjs: public, installations,
// project, agent, admin, licences, queue, info). Test
// etapa1-1228 ověří, že klíčové routy v dokumentu jsou,
// všechny paths začínají /v1 a dokument je validní JSON.
//
// Dokument sám není veřejný: GET /v1/openapi.json vyžaduje
// admin session/token, agentní token Sofie nebo projektový
// API klíč — stejně jako pravidla /muse/info (Jiří
// 21. 12. 2026 23:00) interní kontrakt ven nepatří, ačkoli
// neobsahuje žádná tajemství ani interní detaily. Interní
// podpisové rozhraní /v1/internal/* v dokumentu záměrně
// není (servisní cesta bez veřejného portu).
//
// Proxy oblasti (Sam, dobrovolníci, workspace) jsou
// popsané jako {rest} s poznámkou, že server pouští jen
// whitelist cest; upstream detaily sem nepatří.

const R = (method, path, tag, summary, security, extra = {}) =>
  ({ method, path, tag, summary, security, ...extra });

const PUBLIC = [];
const ADMIN = [{ adminSession: [] }, { adminToken: [] }];
const AGENT = [{ agentToken: [] }];
const PROJECT_KEY = [{ projectApiKey: [] }];
const IDENTITY = [{ identitySession: [] }];
const ANY_KEY = [
  { adminSession: [] }, { adminToken: [] },
  { agentToken: [] }, { projectApiKey: [] },
];

export const OPENAPI_ROUTES = [
  // ---- kontrakt a info
  R("get", "/v1/openapi.json", "info",
    "Tento OpenAPI kontrakt (za klíčem, není veřejný)", ANY_KEY),
  R("get", "/v1/agent/info", "info",
    "Pravidla pro Muse přes agentní token; projekty jen " +
    "v rozsahu tokenu", AGENT),
  R("get", "/v1/project/info", "info",
    "Pravidla pro Muse přes projektový API klíč; jen " +
    "vlastní projekt", PROJECT_KEY),

  // ---- veřejné a klientské API
  R("get", "/v1/public/projects", "public",
    "Veřejný rozcestník projektů (?lang=cs|sk, " +
    "?view=launcher, ?category=)", PUBLIC),
  R("get", "/v1/public/store", "public",
    "Veřejný obchod: jen publikovaná vydání", PUBLIC),
  R("get", "/v1/public-key", "public",
    "Veřejný podpisový klíč licencí (Ed25519)", PUBLIC),
  R("get", "/v1/products/{productId}/features", "public",
    "Přepínače aktivního projektu; prepared = 404", PUBLIC),
  R("get", "/v1/products/{productId}/profile-limits", "public",
    "Limity profilů aktivního projektu", PUBLIC),
  R("get", "/v1/products/{productId}/menus", "public",
    "Menu webu aktivního projektu", PUBLIC),
  R("get", "/v1/products/{productId}/redirect", "public",
    "Přesměrování aktivního projektu (?from=)", PUBLIC),
  R("post", "/v1/installations/activate", "installations",
    "Aktivace pseudonymní instalace a vydání licence; " +
    "prepared projekt odmítá", PUBLIC),
  R("post", "/v1/installations/heartbeat", "installations",
    "Heartbeat instalace (verze, platforma, země)", PUBLIC),
  R("delete", "/v1/installations/me", "installations",
    "Smazání vlastní instalace", PUBLIC),

  // ---- projektový API klíč (server-to-server)
  R("post", "/v1/project/heartbeat", "project",
    "Heartbeat backendu projektu + hlášení schopností " +
    "(scope heartbeat)", PROJECT_KEY),
  R("get", "/v1/project/features", "project",
    "Přepínače vlastního projektu (scope features:read); " +
    "prepared = 404", PROJECT_KEY),
  R("get", "/v1/project/licence", "project",
    "Ověření licence pro vlastní projekt " +
    "(scope licences:read)", PROJECT_KEY),
  R("get", "/v1/project/capabilities", "project",
    "Capability manifest vlastního projektu", PROJECT_KEY),
  R("post", "/v1/project/identity/verify", "project",
    "Ověření Synthesis ID jednorázovým presentation " +
    "tokenem (scope identity:verify); odpověď jen " +
    "pairwise pseudonym, stav účtu, souhlas, úroveň " +
    "ověření a entitlement, nikdy e-mail ani id účtu",
    PROJECT_KEY),

  // ---- Synthesis ID: vlastní prostředí uživatele
  R("post", "/v1/id/register", "identity",
    "Registrace účtu Synthesis ID {email, password " +
    "(min. 10 znaků), language cs|sk}; duplicitní " +
    "e-mail 409", PUBLIC),
  R("post", "/v1/id/login", "identity",
    "Přihlášení Synthesis ID; generická chyba a zámek " +
    "po neúspěšných pokusech", PUBLIC),
  R("post", "/v1/id/logout", "identity",
    "Odhlášení aktuální relace Synthesis ID", IDENTITY),
  R("get", "/v1/id/me", "identity",
    "Můj účet a stav souhlasu", IDENTITY),
  R("get", "/v1/id/consent", "identity",
    "Stav a text souhlasu s ekosystémem (CZ/SK, verze)",
    IDENTITY),
  R("put", "/v1/id/consent", "identity",
    "Udělení/odvolání souhlasu {granted, version}; " +
    "jiná verze 409, historie se nepřepisuje", IDENTITY),
  R("get", "/v1/id/projects", "identity",
    "Aktivní projekty registru a první připojení účtu; " +
    "prepared/archivované se neukazují", IDENTITY),
  R("get", "/v1/id/devices", "identity",
    "Moje zařízení", IDENTITY),
  R("post", "/v1/id/devices", "identity",
    "Přidání zařízení {name, publicKey?}", IDENTITY),
  R("delete", "/v1/id/devices/{deviceId}", "identity",
    "Odebrání (zneplatnění) vlastního zařízení", IDENTITY),
  R("get", "/v1/id/licences", "identity",
    "Licence navázané na můj účet", IDENTITY),
  R("get", "/v1/id/sessions", "identity",
    "Moje aktivní relace", IDENTITY),
  R("post", "/v1/id/sessions/revoke-others", "identity",
    "Zneplatnění ostatních relací", IDENTITY),
  R("get", "/v1/id/aliases", "identity",
    "Moje další e-maily (aliasy) a stav ověření", IDENTITY),
  R("post", "/v1/id/aliases", "identity",
    "Žádost o alias {email}; ověřovací token jen " +
    "e-mailem, kolize 409 s nabídkou sloučení", IDENTITY),
  R("post", "/v1/id/aliases/confirm", "identity",
    "Potvrzení aliasu ověřovacím tokenem {token}", IDENTITY),
  R("post", "/v1/id/merge", "identity",
    "Řízené sloučení druhého účtu {email, password, " +
    "confirm:true}; vratné 30 dní", IDENTITY),
  R("post", "/v1/id/merge/{mergeId}/revert", "identity",
    "Vrácení sloučení v okně vratnosti", IDENTITY),
  R("post", "/v1/id/password-reset/request", "identity",
    "Žádost o obnovu hesla {email}; odpověď neprozrazuje " +
    "existenci účtu", PUBLIC),
  R("post", "/v1/id/password-reset/confirm", "identity",
    "Obnova hesla jednorázovým tokenem {token, password}",
    PUBLIC),
  R("post", "/v1/id/test-accounts", "identity",
    "Založení testovacího účtu členem týmu se schválenou " +
    "výjimkou", IDENTITY),
  R("get", "/v1/id/messages/profile", "identity",
    "Profil zpráv: veřejné jméno, souhlas s kontaktováním, aliasy", IDENTITY),
  R("put", "/v1/id/messages/profile", "identity",
    "Nastavení profilu zpráv {publicName, contactConsent, discoverable}", IDENTITY),
  R("get", "/v1/id/messages/directory", "identity",
    "Adresář kontaktů podle projektu a role, jen pseudonymy", IDENTITY),
  R("get", "/v1/id/messages/conversations", "identity",
    "Moje schránka: konverzace a nepřečtené", IDENTITY),
  R("post", "/v1/id/messages/conversations", "identity",
    "Nová zpráva {productId, recipientPseudonym|broadcast, body}", IDENTITY),
  R("get", "/v1/id/messages/conversations/{id}", "identity",
    "Konverzace a její zprávy", IDENTITY),
  R("post", "/v1/id/messages/conversations/{id}/messages", "identity",
    "Odpověď v konverzaci {body}", IDENTITY),
  R("post", "/v1/id/messages/conversations/{id}/read", "identity",
    "Označit konverzaci jako přečtenou", IDENTITY),
  R("post", "/v1/id/messages/block", "identity",
    "Blokace kontaktu {productId, pseudonym}", IDENTITY),
  R("post", "/v1/id/messages/unblock", "identity",
    "Zrušení blokace {productId, pseudonym}", IDENTITY),
  R("post", "/v1/id/messages/{id}/report", "identity",
    "Nahlášení zprávy {reason}", IDENTITY),
  R("post", "/v1/id/mail-alias", "identity",
    "Alias @tatovacesta.cz ověřenému rodiči {localPart}", IDENTITY),
  R("get", "/v1/id/submissions", "identity",
    "Moje podání přes systém a jejich doručenky", IDENTITY),
  R("post", "/v1/id/submissions", "identity",
    "Podání pod aliasem po potvrzeném náhledu {alias, recipient, subject, body, previewConfirmed}", IDENTITY),
  R("get", "/v1/id/backup", "identity",
    "JSON záloha účtu: e-maily, souhlasy, zařízení, licence, bez hesel a tokenů", IDENTITY),
  R("post", "/v1/project/identity/webhook", "identity",
    "Registrace webhooků odvolání vlastního projektu " +
    "{url}; podpis Ed25519, scope identity:verify",
    PROJECT_KEY),
  R("get", "/v1/admin/identity/stats", "identity",
    "Statistiky účtů bez testovacích (neomezený admin)",
    IDENTITY),
  R("post", "/v1/admin/identity/test-accounts", "identity",
    "Založení testovacího účtu majitelem/hlavní AI",
    IDENTITY),
  R("post", "/v1/admin/identity/test-grants", "identity",
    "Udělení výjimky testovacích účtů členu týmu",
    IDENTITY),
  R("post", "/v1/id/presentation", "identity",
    "Jednorázový presentation token pro aktivní projekt " +
    "{productId}, jen se souhlasem; platnost 5 minut",
    IDENTITY),

  // ---- agentní konektor (Sofie / dobrovolník)
  R("get", "/v1/agent/me", "agent",
    "Identita tokenu: subjekt, scopes, projekty, expirace",
    AGENT),
  R("get", "/v1/agent/overview", "agent",
    "Přehled projektů v rozsahu tokenu (control:read)", AGENT),
  R("get", "/v1/agent/operations", "agent",
    "Provozní přehled (control:read)", AGENT),
  R("get", "/v1/agent/gateway", "agent",
    "Discovery čtecí brány projektů etapy 2: co umí, " +
    "co neumí, endpointy a guardrails (control:read)",
    AGENT),
  R("get", "/v1/agent/gateway/discovery", "agent",
    "Discovery čtecí brány projektů (control:read)", AGENT),
  R("get", "/v1/agent/gateway/projects", "agent",
    "Brána: projekty v rozsahu tokenu, stav, karta " +
    "rozcestníku a capability souhrn (control:read); " +
    "prepared/hidden pravdivě, odpověď nese " +
    "correlationId auditu", AGENT),
  R("get", "/v1/agent/gateway/projects/{productId}",
    "agent",
    "Brána: detail projektu v rozsahu tokenu " +
    "(control:read) — capability manifest, přepínače " +
    "(dobrovolník je přes konektor nečte), licence " +
    "souhrn jen se scopem licences:read, služby " +
    "projektu; žádná dětská data ani tajemství", AGENT),
  R("get", "/v1/agent/gateway/health", "agent",
    "Brána: stav služeb ekosystému z registru a " +
    "živých kontrol jako status (control:read)",
    AGENT),
  R("get", "/v1/agent/projects", "agent",
    "Projekty v rozsahu tokenu (control:read)", AGENT),
  R("get", "/v1/agent/projects/{productId}", "agent",
    "Detail projektu v rozsahu tokenu (control:read)", AGENT),
  R("get", "/v1/agent/projects/{productId}/capabilities",
    "agent",
    "Capability manifest projektu v rozsahu tokenu " +
    "(control:read)", AGENT),
  R("get", "/v1/agent/projects/{productId}/features", "agent",
    "Přepínače jen čtení, jen agentní subjekt (control:read)",
    AGENT),
  R("get", "/v1/agent/projects/{productId}/licences/summary",
    "agent", "Souhrn licencí/instalací (licences:read)", AGENT),
  R("get", "/v1/agent/projects/{productId}/support/tickets",
    "agent",
    "Metadata ticketů podpory Sama (support:read)", AGENT),
  R("get", "/v1/agent/projects/{productId}/content", "agent",
    "Metadata obsahu Sama (content:read)", AGENT),
  R("get", "/v1/agent/audit", "agent",
    "Audit v rozsahu tokenu (audit:read)", AGENT),
  R("get", "/v1/agent/help", "agent",
    "Témata nápovědy (help:read)", AGENT),
  R("get", "/v1/agent/help/{topicId}", "agent",
    "Detail tématu nápovědy (help:read)", AGENT),
  R("patch", "/v1/agent/me/name", "agent",
    "Změna jména vlastního konektoru pokynem v chatu", AGENT),
  R("get", "/v1/agent/colleagues", "agent",
    "Adresář kolegů ve sdílených projektech (messages:read)",
    AGENT),
  R("post", "/v1/agent/colleagues/message", "agent",
    "Zpráva kolegovi nebo všem přes schránku (messages:write)",
    AGENT),
  R("get", "/v1/agent/messages", "agent",
    "Schránka zpráv (messages:read, opt-in)", AGENT),
  R("post", "/v1/agent/messages", "agent",
    "Zpráva do schránky (messages:write, opt-in)", AGENT),
  R("post", "/v1/agent/messages/{messageId}/close", "agent",
    "Uzavření zprávy ve schránce (messages:write)", AGENT),
  R("get", "/v1/agent/admin/{rest}", "agent",
    "Zrcadlo admin API pro Sofii (čtení; admin scope). " +
    "{rest} = cesta pod /v1/admin bez prefixu", AGENT),
  R("post", "/v1/agent/admin/{rest}", "agent",
    "Zrcadlo admin API pro Sofii (zápis; užší admin scope, " +
    "Idempotency-Key povinná, citlivé přepínače jen se " +
    "schvalovacím záznamem, tajemství se nikdy nevracejí)",
    AGENT),
  R("put", "/v1/agent/admin/{rest}", "agent",
    "Zrcadlo admin API pro Sofii (PUT; stejná pravidla " +
    "jako POST)", AGENT),
  R("patch", "/v1/agent/admin/{rest}", "agent",
    "Zrcadlo admin API pro Sofii (PATCH; stejná pravidla " +
    "jako POST)", AGENT),
  R("delete", "/v1/agent/admin/{rest}", "agent",
    "Zrcadlo admin API pro Sofii (DELETE; stejná pravidla " +
    "jako POST)", AGENT),

  // ---- admin přihlášení a účet
  R("post", "/v1/admin/login", "admin-auth",
    "Přihlášení administrátora e-mail + heslo (session " +
    "cookie + CSRF token v odpovědi)", PUBLIC),
  R("post", "/v1/admin/logout", "admin-auth",
    "Odhlášení administrátora", ADMIN),
  R("get", "/v1/admin/session", "admin-auth",
    "Aktuální admin session a oprávnění", ADMIN),
  R("post", "/v1/admin/invites/validate", "admin-auth",
    "Ověření pozvánky admin účtu", PUBLIC),
  R("post", "/v1/admin/invites/accept", "admin-auth",
    "Přijetí pozvánky a založení admin účtu", PUBLIC),
  R("get", "/v1/admin/account/sessions", "admin-auth",
    "Moje session", ADMIN),
  R("post", "/v1/admin/account/sessions/revoke-others",
    "admin-auth", "Zneplatnění ostatních session", ADMIN),
  R("post", "/v1/admin/account/password", "admin-auth",
    "Změna vlastního hesla", ADMIN),
  R("get", "/v1/admin/admin-accounts", "admin-auth",
    "Admin účty a jejich oprávnění", ADMIN),
  R("put", "/v1/admin/admin-accounts/{userId}/project-access",
    "admin-auth",
    "Nastavení projektového oprávnění účtu (jen neomezený " +
    "administrátor člověk)", ADMIN),
  R("get", "/v1/admin/invites", "admin-auth",
    "Pozvánky admin účtů", ADMIN),
  R("post", "/v1/admin/invites", "admin-auth",
    "Nová pozvánka admin účtu", ADMIN),
  R("post", "/v1/admin/invites/{inviteId}/revoke", "admin-auth",
    "Zneplatnění pozvánky", ADMIN),

  // ---- admin: přehled, projekty, přepínače
  R("get", "/v1/admin/overview", "admin",
    "Přehled projektů podle oprávnění účtu", ADMIN),
  R("get", "/v1/admin/operations", "admin",
    "Provozní přehled a stav služeb", ADMIN),
  R("get", "/v1/admin/gateway", "admin",
    "Provozní centrum brány projektů etapy 2 podle " +
    "RBAC účtu: discovery, projekty + capability, " +
    "stav služeb; jen čtení", ADMIN),
  R("get", "/v1/admin/products", "admin",
    "Projekty účtu včetně přepínačů a počtů instalací", ADMIN),
  R("post", "/v1/admin/products", "admin",
    "Založení projektu (jen neomezený administrátor). " +
    "Volitelné status: prepared|active; bez status active " +
    "(kompatibilita), prepared = veřejně neaktivní, " +
    "activatedAt null, karta rozcestníku skrytá. Jiný " +
    "status = 400 invalid_status", ADMIN),
  R("get", "/v1/admin/products/{productId}/capabilities",
    "admin",
    "Capability manifest projektu (RBAC účtu)", ADMIN),
  R("put", "/v1/admin/products/{productId}/capabilities",
    "admin",
    "Úprava capability manifestu (jen neomezený " +
    "administrátor; dětská data a tajemství povolit " +
    "nejde, prepared/archivovaný manifest neaktivuje)",
    ADMIN),
  R("post",
    "/v1/admin/products/{productId}/features/{featureKey}",
    "admin",
    "Přepnutí funkce projektu; citlivá jen s confirm, " +
    "přes konektor jen se schvalovacím záznamem", ADMIN),
  R("post",
    "/v1/admin/products/{productId}/features/{featureKey}" +
    "/acknowledge", "admin",
    "Potvrzení „vím o tom“ citlivé funkce (jen neomezený " +
    "administrátor člověk)", ADMIN),
  R("get", "/v1/admin/projects/{productId}", "admin",
    "Detail projektu (RBAC; archivovaný čitelný)", ADMIN),
  R("patch", "/v1/admin/projects/{productId}", "admin",
    "Úprava názvu/popisu (jen neomezený administrátor)",
    ADMIN),
  R("get", "/v1/admin/projects/{productId}/members", "admin",
    "Členství projektu; e-maily jen neomezený administrátor",
    ADMIN),
  R("post", "/v1/admin/projects/{productId}/activate", "admin",
    "Aktivace prepared projektu (confirm:true, jen " +
    "neomezený administrátor)", ADMIN),
  R("post", "/v1/admin/projects/{productId}/archive", "admin",
    "Archivace projektu (confirm:true)", ADMIN),
  R("post", "/v1/admin/projects/{productId}/restore", "admin",
    "Obnovení archivovaného projektu", ADMIN),
  R("get", "/v1/admin/projects/{productId}/api-keys", "admin",
    "Metadata API klíčů projektu (jen prefix/scopes/stav)",
    ADMIN),
  R("post", "/v1/admin/projects/{productId}/api-keys", "admin",
    "Nový API klíč projektu; hodnota právě jednou", ADMIN),
  R("post",
    "/v1/admin/projects/{productId}/api-keys/{keyId}/revoke",
    "admin", "Zneplatnění API klíče (confirm:true)", ADMIN),
  R("post",
    "/v1/admin/projects/{productId}/api-keys/{keyId}/rotate",
    "admin", "Rotace API klíče (confirm:true)", ADMIN),
  R("get", "/v1/admin/projects/{productId}/menus", "admin",
    "Menu webu projektu", ADMIN),
  R("post", "/v1/admin/projects/{productId}/menus", "admin",
    "Nové menu webu projektu", ADMIN),
  R("get", "/v1/admin/projects/{productId}/menus/{menuId}",
    "admin", "Detail menu", ADMIN),
  R("patch", "/v1/admin/projects/{productId}/menus/{menuId}",
    "admin", "Úprava menu", ADMIN),
  R("delete", "/v1/admin/projects/{productId}/menus/{menuId}",
    "admin", "Smazání menu", ADMIN),
  R("post",
    "/v1/admin/projects/{productId}/menus/{menuId}/items",
    "admin", "Nová položka menu", ADMIN),
  R("put",
    "/v1/admin/projects/{productId}/menus/{menuId}/items/order",
    "admin", "Pořadí položek menu", ADMIN),
  R("patch",
    "/v1/admin/projects/{productId}/menus/{menuId}" +
    "/items/{itemId}", "admin", "Úprava položky menu", ADMIN),
  R("delete",
    "/v1/admin/projects/{productId}/menus/{menuId}" +
    "/items/{itemId}", "admin", "Smazání položky menu", ADMIN),
  R("get", "/v1/admin/projects/{productId}/redirects", "admin",
    "Přesměrování projektu", ADMIN),
  R("post", "/v1/admin/projects/{productId}/redirects", "admin",
    "Nové přesměrování", ADMIN),
  R("patch",
    "/v1/admin/projects/{productId}/redirects/{redirectId}",
    "admin", "Úprava přesměrování", ADMIN),
  R("delete",
    "/v1/admin/projects/{productId}/redirects/{redirectId}",
    "admin", "Smazání přesměrování", ADMIN),
  R("get", "/v1/admin/project-directory", "admin",
    "Karty rozcestníku včetně skrytých (RBAC)", ADMIN),
  R("post", "/v1/admin/project-directory", "admin",
    "Nová ruční karta rozcestníku (jen neomezený admin)",
    ADMIN),
  R("patch", "/v1/admin/project-directory/{slug}", "admin",
    "Úprava karty a viditelnosti; viditelnost není aktivace",
    ADMIN),
  R("delete", "/v1/admin/project-directory/{slug}", "admin",
    "Smazání ruční karty rozcestníku", ADMIN),

  // ---- admin: licence, instalace, obchod, fronta
  R("get", "/v1/admin/licences", "licences",
    "Licence napříč Synthesis (RBAC)", ADMIN),
  R("get", "/v1/admin/licences/verify", "licences",
    "Ověření licence pro projekt", ADMIN),
  R("post", "/v1/admin/licences", "licences",
    "Vydání licence napříč Synthesis (neomezený admin / " +
    "plný token Sofie)", ADMIN),
  R("post", "/v1/admin/licences/{licenceId}/revoke", "licences",
    "Zneplatnění licence (confirm:true)", ADMIN),
  R("get", "/v1/admin/installations", "licences",
    "Pseudonymní instalace (RBAC, bez tokenů a IP)", ADMIN),
  R("post", "/v1/admin/installations/{licenseId}/revoke",
    "licences", "Zneplatnění instalace", ADMIN),
  R("post", "/v1/admin/installations/{licenseId}/restore",
    "licences", "Obnovení instalace", ADMIN),
  R("get", "/v1/admin/profile-limits", "licences",
    "Limity profilů Sama podle typu užívání", ADMIN),
  R("post", "/v1/admin/profile-limits", "licences",
    "Nastavení limitů profilů Sama", ADMIN),
  R("get", "/v1/admin/store", "admin",
    "Obchod: profily a vydání (RBAC)", ADMIN),
  R("put", "/v1/admin/store/profil/{productId}", "admin",
    "Profil obchodu projektu (příprava)", ADMIN),
  R("post", "/v1/admin/store/vydani", "admin",
    "Návrh vydání v obchodu (příprava)", ADMIN),
  R("get", "/v1/admin/store/vydani/{vydaniId}/manifest",
    "admin", "Manifest vydání obchodu a jeho chyby", ADMIN),
  R("post", "/v1/admin/store/vydani/{vydaniId}/schvalit",
    "admin",
    "Schválení vydání (jen člověk-neomezený administrátor)",
    ADMIN),
  R("post", "/v1/admin/store/vydani/{vydaniId}/publikovat",
    "admin",
    "Označení vydání publikovaným (jen člověk-neomezený " +
    "administrátor)", ADMIN),
  R("post", "/v1/admin/store/vydani/{vydaniId}/stahnout",
    "admin",
    "Stažení vydání (jen člověk-neomezený administrátor)",
    ADMIN),
  R("get", "/v1/admin/queue", "queue",
    "Fronta úkolů Sofie (živý náhled /fronta)", ADMIN),
  R("post", "/v1/admin/queue/push", "queue",
    "Push stavu fronty (jen Sofie přes agentní token)", ADMIN),
  R("post", "/v1/admin/queue", "queue",
    "Nový úkol od admina (jen neomezený administrátor " +
    "člověk)", ADMIN),
  R("post", "/v1/admin/queue/{queueId}/priority", "queue",
    "Priorita úkolu (jen neomezený administrátor člověk)",
    ADMIN),

  // ---- admin: agenti a konektory
  R("post", "/v1/volunteers/register", "admin-agents",
    "Veřejná registrace dobrovolníka v Controlu (čeká na schválení)", ADMIN),
  R("get", "/v1/admin/volunteer-registrations", "admin-agents",
    "Registrace dobrovolníků a licence osob (jen neomezený administrátor člověk)", ADMIN),
  R("post", "/v1/admin/volunteer-registrations/from-project", "admin-agents",
    "Převzetí osoby z registrace projektu jako dobrovolníka/člena týmu", ADMIN),
  R("post", "/v1/admin/volunteer-registrations/{id}/approve", "admin-agents",
    "Schválení osoby a vydání licence (dobrovolnická / člena týmu)", ADMIN),
  R("post", "/v1/admin/volunteer-registrations/{id}/reject", "admin-agents",
    "Zamítnutí registrace osoby", ADMIN),
  R("post", "/v1/admin/volunteer-registrations/{id}/revoke-licence", "admin-agents",
    "Odvolání licence osoby; zneplatní tokeny všude", ADMIN),
  R("get", "/v1/admin/agent-tokens", "admin-agents",
    "Metadata agentních tokenů", ADMIN),
  R("post", "/v1/admin/agent-tokens", "admin-agents",
    "Nový agentní token; hodnota právě jednou (jen " +
    "neomezený administrátor člověk)", ADMIN),
  R("post", "/v1/admin/agent-tokens/revoke-all", "admin-agents",
    "Nouzová revokace všech agentních tokenů", ADMIN),
  R("post", "/v1/admin/agent-tokens/{tokenId}/revoke",
    "admin-agents", "Zneplatnění agentního tokenu", ADMIN),
  R("post", "/v1/admin/agent-tokens/{tokenId}/rotate",
    "admin-agents", "Rotace agentního tokenu", ADMIN),
  R("get", "/v1/admin/agent-policy", "admin-agents",
    "Politika konektoru", ADMIN),
  R("put", "/v1/admin/agent-policy", "admin-agents",
    "Úprava politiky konektoru (jen neomezený admin člověk)",
    ADMIN),
  R("get", "/v1/admin/agent-approvals", "admin-agents",
    "Schvalovací záznamy konektoru", ADMIN),
  R("post", "/v1/admin/agent-approvals", "admin-agents",
    "Nový schvalovací záznam (jen neomezený admin člověk)",
    ADMIN),
  R("post", "/v1/admin/agent-approvals/{approvalId}/revoke",
    "admin-agents", "Zneplatnění schvalovacího záznamu", ADMIN),
  R("get", "/v1/admin/agent-messages", "admin-agents",
    "Schránka zpráv konektoru (metadata)", ADMIN),
  R("post", "/v1/admin/agent-messages", "admin-agents",
    "Zpráva dobrovolníkovi s opt-inem (jen neomezený " +
    "admin člověk)", ADMIN),
  R("get", "/v1/admin/agent-message-optins", "admin-agents",
    "Opt-iny schránky", ADMIN),
  R("post", "/v1/admin/agent-message-optins", "admin-agents",
    "Nastavení opt-inu schránky", ADMIN),
  R("get", "/v1/admin/agent-onboarding", "admin-agents",
    "Schválení onboardingu dobrovolníků", ADMIN),
  R("post", "/v1/admin/agent-onboarding", "admin-agents",
    "Schválení onboardingu (jen neomezený admin člověk)",
    ADMIN),
  R("post", "/v1/admin/agent-onboarding/{approvalId}/revoke",
    "admin-agents", "Zneplatnění schválení onboardingu", ADMIN),
  R("get", "/v1/admin/agent-volunteers", "admin-agents",
    "Picker dobrovolníků (jen neomezený admin člověk)", ADMIN),
  R("get", "/v1/admin/agent-people/{subjectId}", "admin-agents",
    "Detail osoby konektoru (jen neomezený admin člověk)",
    ADMIN),

  // ---- admin: proxy oblasti Sama a dobrovolníků
  R("get", "/v1/admin/sam/{rest}", "admin-proxy",
    "Whitelist proxy na backend Sama (přehled, tickety, " +
    "obsah, web, statistiky); jiná cesta = 404", ADMIN),
  R("post", "/v1/admin/sam/{rest}", "admin-proxy",
    "Whitelist proxy na backend Sama (zápisy podle " +
    "whitelistu)", ADMIN),
  R("patch", "/v1/admin/sam/{rest}", "admin-proxy",
    "Whitelist proxy na backend Sama (PATCH šablon)", ADMIN),
  R("delete", "/v1/admin/sam/{rest}", "admin-proxy",
    "Whitelist proxy na backend Sama (DELETE ticketů a " +
    "podnětů)", ADMIN),
  R("get", "/v1/admin/sam-licenses/{rest}", "admin-proxy",
    "Žádosti o licence Sama (license-requests, " +
    "profile-limit-requests, organizations)", ADMIN),
  R("post", "/v1/admin/sam-licenses/{rest}", "admin-proxy",
    "Rozhodnutí o žádosti o licenci Sama", ADMIN),
  R("get", "/v1/admin/volunteers/{rest}", "admin-proxy",
    "Whitelist proxy dobrovolníků Sama (role, smlouvy, " +
    "školení, audit)", ADMIN),
  R("post", "/v1/admin/volunteers/{rest}", "admin-proxy",
    "Whitelist proxy dobrovolníků Sama (zápisy)", ADMIN),
  R("delete", "/v1/admin/volunteers/{rest}", "admin-proxy",
    "Whitelist proxy dobrovolníků Sama (DELETE)", ADMIN),
  R("get", "/v1/admin/audit", "admin",
    "Audit Controlu (RBAC, redakce tajemství)", ADMIN),
  R("get", "/v1/admin/audit.csv", "admin",
    "Export auditu CSV (jen neomezený administrátor)", ADMIN),

  // ---- dobrovolník a pracovní plochy
  R("post", "/v1/volunteer/login", "volunteer",
    "Přihlášení dobrovolníka (ověřuje backend Sama)", PUBLIC),
  R("get", "/v1/volunteer/session", "volunteer",
    "Session dobrovolníka", [{ volunteerSession: [] }]),
  R("get", "/v1/volunteer/help", "volunteer",
    "Nápověda dobrovolníka podle role",
    [{ volunteerSession: [] }]),
  R("post", "/v1/volunteer/logout", "volunteer",
    "Odhlášení dobrovolníka", [{ volunteerSession: [] }]),
  R("get", "/v1/volunteer/connector", "volunteer",
    "Stav vlastního Muse konektoru dobrovolníka",
    [{ volunteerSession: [] }]),
  R("post", "/v1/volunteer/connector/opt-in", "volunteer",
    "Opt-in schránky dobrovolníka",
    [{ volunteerSession: [] }]),
  R("post", "/v1/volunteer/connector/token", "volunteer",
    "Samoobslužné vydání tokenu po schválení; hodnota " +
    "právě jednou", [{ volunteerSession: [] }]),
  R("post", "/v1/volunteer/connector/token/rotate",
    "volunteer", "Rotace vlastního tokenu",
    [{ volunteerSession: [] }]),
  R("post", "/v1/volunteer/connector/token/revoke",
    "volunteer", "Zneplatnění vlastního tokenu",
    [{ volunteerSession: [] }]),
  R("get", "/v1/volunteer/workspace/{rest}", "volunteer",
    "Whitelist proxy pracovní plochy dobrovolníka",
    [{ volunteerSession: [] }]),
  R("post", "/v1/volunteer/workspace/{rest}", "volunteer",
    "Whitelist proxy pracovní plochy dobrovolníka (zápis)",
    [{ volunteerSession: [] }]),
  R("patch", "/v1/volunteer/workspace/{rest}", "volunteer",
    "Whitelist proxy pracovní plochy dobrovolníka (PATCH)",
    [{ volunteerSession: [] }]),
  R("delete", "/v1/volunteer/workspace/{rest}", "volunteer",
    "Whitelist proxy pracovní plochy dobrovolníka (DELETE)",
    [{ volunteerSession: [] }]),
  R("get", "/v1/web-admin/workspace/{rest}", "admin-proxy",
    "Whitelist proxy web administrace Sama (obsah, média, " +
    "layout)", ADMIN),
  R("post", "/v1/web-admin/workspace/{rest}", "admin-proxy",
    "Whitelist proxy web administrace Sama (zápis)", ADMIN),
  R("put", "/v1/web-admin/workspace/{rest}", "admin-proxy",
    "Whitelist proxy web administrace Sama (layout)", ADMIN),
  R("patch", "/v1/web-admin/workspace/{rest}", "admin-proxy",
    "Whitelist proxy web administrace Sama (PATCH)", ADMIN),
  R("delete", "/v1/web-admin/workspace/{rest}", "admin-proxy",
    "Whitelist proxy web administrace Sama (DELETE)", ADMIN),
];

function pathParameters(path) {
  return [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({
    name: m[1],
    in: "path",
    required: true,
    schema: { type: "string" },
  }));
}

const ERROR_RESPONSE = {
  description: "Chyba: ok=false, stabilní machine-readable " +
    "error, případně requestId a česká message.",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/Error" },
    },
  },
};

export function openApiDocument(version) {
  const paths = {};
  for (const route of OPENAPI_ROUTES) {
    paths[route.path] ??= {};
    const operation = {
      tags: [route.tag],
      summary: route.summary,
      security: route.security,
      responses: {
        200: {
          description: "Úspěch (ok=true, pokud odpověď nese ok).",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Ok" },
            },
          },
        },
        201: {
          description: "Vytvořeno (ok=true).",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Ok" },
            },
          },
        },
        400: ERROR_RESPONSE,
        401: ERROR_RESPONSE,
        403: ERROR_RESPONSE,
        404: ERROR_RESPONSE,
        409: ERROR_RESPONSE,
        429: ERROR_RESPONSE,
      },
    };
    const params = pathParameters(route.path);
    if (params.length) operation.parameters = params;
    if (["post", "put", "patch"].includes(route.method)) {
      operation.requestBody = {
        required: false,
        content: {
          "application/json": {
            schema: { type: "object", additionalProperties: true },
          },
        },
      };
    }
    if (route.path === "/v1/admin/products" &&
        route.method === "post") {
      operation.requestBody = {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ProductCreate" },
          },
        },
      };
    }
    if (route.path.endsWith("/capabilities") &&
        route.method === "put") {
      operation.requestBody = {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/CapabilityUpdate",
            },
          },
        },
      };
    }
    paths[route.path][route.method] = operation;
  }
  return {
    openapi: "3.1.0",
    info: {
      title: "Synthesis Control API",
      version,
      description:
        "Kontrakt /v1 Synthesis Controlu pro bránu Sofie, " +
        "projekty a administraci. Manifest capability nic " +
        "nepovoluje sám o sobě; oprávnění vynucuje server. " +
        "Dětská data a tajemství přes API nikdy; citlivý " +
        "přepínač přes konektor jen se schvalovacím " +
        "záznamem. Připravený (prepared) projekt veřejně " +
        "neexistuje, dokud ho neomezený administrátor " +
        "výslovně neaktivuje.",
    },
    servers: [{ url: "/" }],
    tags: [
      { name: "info", description: "Kontrakt a pravidla" },
      { name: "public", description: "Veřejné API" },
      { name: "installations", description: "Instalace" },
      { name: "project", description: "Projektový API klíč" },
      { name: "identity",
        description: "Synthesis ID prostředí uživatele" },
      { name: "agent", description: "Agentní konektor" },
      { name: "admin-auth", description: "Admin přihlášení" },
      { name: "admin", description: "Administrace" },
      { name: "licences", description: "Licence" },
      { name: "queue", description: "Fronta úkolů" },
      { name: "admin-agents", description: "Agenti" },
      { name: "admin-proxy", description: "Proxy Sama" },
      { name: "volunteer", description: "Dobrovolníci" },
    ],
    paths,
    components: {
      securitySchemes: {
        agentToken: {
          type: "http", scheme: "bearer",
          description: "Agentní token Sofie/dobrovolníka " +
            "(Authorization: Bearer). Scopes a projekty " +
            "vynucuje server; zápisy zrcadla vyžadují " +
            "Idempotency-Key.",
        },
        projectApiKey: {
          type: "http", scheme: "bearer",
          description: "Synthesis API klíč projektu " +
            "(Authorization: Bearer nebo hlavička " +
            "x-synthesis-api-key). Jen vlastní projekt, " +
            "scopes klíče vynucuje server.",
        },
        adminSession: {
          type: "apiKey", in: "cookie", name: "control_session",
          description: "Admin session po přihlášení e-mail " +
            "+ heslo. Mutace vyžadují hlavičku " +
            "x-csrf-token z odpovědi přihlášení/session.",
        },
        adminToken: {
          type: "apiKey", in: "header",
          name: "x-control-admin-token",
          description: "Nouzový serverový admin token " +
            "(fallback ze serveru, v UI se nenabízí).",
        },
        identitySession: {
          type: "http", scheme: "bearer",
          description: "Session token Synthesis ID " +
            "(Authorization: Bearer). V DB jen hash; " +
            "projektům se nikdy nepředává, ty dostanou " +
            "jednorázový presentation token.",
        },
        volunteerSession: {
          type: "apiKey", in: "cookie",
          name: "control_volunteer_session",
          description: "Session dobrovolníka po ověření " +
            "backendem Sama.",
        },
      },
      schemas: {
        Ok: {
          type: "object",
          properties: {
            ok: { type: "boolean", const: true },
            requestId: { type: "string", format: "uuid" },
          },
          additionalProperties: true,
        },
        Error: {
          type: "object",
          required: ["ok", "error"],
          properties: {
            ok: { type: "boolean", const: false },
            error: {
              type: "string",
              description: "Stabilní machine-readable kód, " +
                "např. invalid_status, unknown_product, " +
                "project_access_denied.",
            },
            requestId: { type: "string", format: "uuid" },
            message: {
              type: "string",
              description: "České vysvětlení pro člověka.",
            },
          },
          additionalProperties: true,
        },
        ProductCreate: {
          type: "object",
          required: ["productId", "name"],
          properties: {
            productId: {
              type: "string",
              pattern: "^[A-Z][A-Z0-9_-]{1,63}$",
            },
            name: { type: "string", maxLength: 120 },
            description: { type: "string", maxLength: 500 },
            status: {
              type: "string",
              enum: ["prepared", "active"],
              description: "prepared = registrovaný, veřejně " +
                "neaktivní. Bez status active (kompatibilita).",
            },
            entitlements: {
              type: "array", items: { type: "string" },
            },
            features: {
              type: "array",
              items: {
                type: "object",
                required: ["key", "name"],
                properties: {
                  key: { type: "string" },
                  name: { type: "string" },
                  description: { type: "string" },
                  defaultEnabled: { type: "boolean" },
                  sensitive: { type: "boolean" },
                },
              },
            },
          },
        },
        CapabilityEntry: {
          type: "object",
          properties: {
            state: {
              type: "string",
              enum: ["available", "planned", "unavailable",
                "forbidden"],
            },
            note: { type: "string", maxLength: 500 },
          },
        },
        CapabilityUpdate: {
          type: "object",
          description: "Jen popisná úprava; guardrails " +
            "nastavuje server. children/security nejdou " +
            "nastavit jinak než forbidden.",
          properties: {
            operations: {
              type: "object",
              additionalProperties: {
                $ref: "#/components/schemas/CapabilityEntry",
              },
            },
            dataClasses: {
              type: "object",
              additionalProperties: {
                $ref: "#/components/schemas/CapabilityEntry",
              },
            },
            accepts: {
              type: "object",
              additionalProperties: {
                $ref: "#/components/schemas/CapabilityEntry",
              },
            },
          },
        },
        CapabilityManifest: {
          type: "object",
          properties: {
            schemaVersion: { type: "integer" },
            productId: { type: "string" },
            projectStatus: {
              type: "string",
              enum: ["prepared", "active", "archived"],
            },
            source: {
              type: "string", enum: ["derived", "stored"],
            },
            operations: { type: "object" },
            dataClasses: { type: "object" },
            accepts: { type: "object" },
            guardrails: {
              type: "object",
              properties: {
                childrenData: { const: "forbidden" },
                secrets: { const: "forbidden" },
                sensitiveSettings: {
                  const: "approval_record_required",
                },
              },
            },
          },
        },
      },
    },
  };
}
