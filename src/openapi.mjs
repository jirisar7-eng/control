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
  R("get", "/v1/agent/pravidla-muse", "agent",
    "Pravidla pro Muse (Sofie, Klára, Nela, Tomáš) " +
    "z registru pravidel, filtr role, projekt, " +
    "situace a q, CTRL-UI-7028; stránka " +
    "tatovacesta.cz/AIpravidla/muse, CTRL-UI-7026", AGENT),
  R("get", "/v1/agent/pravidla-muse/{id}", "agent",
    "Detail pravidla pro Muse podle ID, CTRL-UI-7028", AGENT),
  R("get", "/v1/agent/pravidla-oai", "agent",
    "Pravidla pro ostatní AI (GPT, Gemini a další) " +
    "z téhož registru, filtr role, projekt, situace " +
    "a q, CTRL-UI-7028; stránka " +
    "tatovacesta.cz/AIpravidla/oai, CTRL-UI-7027", AGENT),
  R("get", "/v1/agent/pravidla-oai/{id}", "agent",
    "Detail pravidla pro ostatní AI podle ID, CTRL-UI-7028", AGENT),
  R("get", "/v1/admin/pravidla/muse", "admin",
    "Pohled pravidel pro Muse pro session a agentní " +
    "zrcadlo, tentýž registr jako /pravidla/", ADMIN),
  R("get", "/v1/admin/pravidla/oai", "admin",
    "Pohled pravidel pro ostatní AI pro session a " +
    "agentní zrcadlo, tentýž registr jako /pravidla/", ADMIN),
  // CRUD pravidel (1.22.143): jeden společný registr,
  // přidat/editovat Jiří, Sofie a Klára, mazat jen
  // Jiří a Sofie s confirm:true, archiv verzí.
  R("post", "/v1/agent/pravidla-muse", "agent",
    "Přidat pravidlo do společného registru (Sofie a " +
    "Klára, admin:write), CTRL-UI-7042", AGENT),
  R("patch", "/v1/agent/pravidla-muse/{id}", "agent",
    "Editovat pravidlo, expectedVersion proti " +
    "přepisu, CTRL-UI-7043", AGENT),
  R("delete", "/v1/agent/pravidla-muse/{id}", "agent",
    "Smazat pravidlo, jen Sofie (brána mazání) " +
    "s confirm:true, měkké smazání a archiv, " +
    "CTRL-UI-7044", AGENT),
  R("get", "/v1/agent/pravidla-muse/{id}/verze", "agent",
    "Archiv verzí pravidla, jen Sofie a Klára, " +
    "CTRL-UI-7045", AGENT),
  R("post", "/v1/agent/pravidla-oai", "agent",
    "Přidat pravidlo pro ostatní AI do téhož " +
    "registru (Sofie a Klára), CTRL-UI-7042", AGENT),
  R("patch", "/v1/agent/pravidla-oai/{id}", "agent",
    "Editovat pravidlo pro ostatní AI, CTRL-UI-7043",
    AGENT),
  R("delete", "/v1/agent/pravidla-oai/{id}", "agent",
    "Smazat pravidlo pro ostatní AI, jen Sofie " +
    "s confirm:true, CTRL-UI-7044", AGENT),
  R("get", "/v1/agent/pravidla-oai/{id}/verze", "agent",
    "Archiv verzí pravidla pro ostatní AI, " +
    "CTRL-UI-7045", AGENT),
  R("get", "/v1/agent/pravidla-potvrzeni", "agent",
    "Stav povinného potvrzení pravidel AI: verze, " +
    "otisk, lhůta, připravené k aktivaci po revizi " +
    "Jiřího, CTRL-UI-7051", AGENT),
  R("post", "/v1/agent/pravidla-potvrzeni", "agent",
    "Potvrdit aktuální pravidla přesnou verzí a " +
    "otiskem, svázané s identitou a připojením, " +
    "CTRL-UI-7052", AGENT),
  R("get", "/v1/agent/pravidla-potvrzeni/seznam",
    "agent",
    "Seznam potvrzení kdo/kdy/verze, jen Sofie a " +
    "Klára, CTRL-UI-7053", AGENT),
  R("get", "/v1/admin/pravidla/potvrzeni", "admin",
    "Seznam potvrzení pravidel pro UI " +
    "/pravidla-potvrzeni/, CTRL-UI-7053", ADMIN),
  R("post", "/v1/admin/pravidla/potvrzeni/vynuceni",
    "admin",
    "Zapnout/vypnout tvrdé vynucení, jen Jiří a " +
    "Sofie s confirm:true, CTRL-UI-7053", ADMIN),
  R("get", "/v1/agent/pravidla-navrhy", "agent",
    "Návrhy změn pravidel, CTRL-UI-7054", AGENT),
  R("post", "/v1/agent/pravidla-navrhy", "agent",
    "Navrhnout změnu pravidel, kdokoli, " +
    "CTRL-UI-7054", AGENT),
  R("post", "/v1/agent/pravidla-navrhy/{id}/diskuse",
    "agent", "Diskuse týmu k návrhu, CTRL-UI-7054",
    AGENT),
  R("post",
    "/v1/agent/pravidla-navrhy/{id}/predlozit-jirimu",
    "agent",
    "Předložit projednaný návrh Jiřímu, CTRL-UI-7054",
    AGENT),
  R("get", "/v1/admin/pravidla/navrhy", "admin",
    "Návrhy změn pravidel pro Jiřího, Sofii a Kláru, " +
    "CTRL-UI-7054", ADMIN),
  R("post", "/v1/admin/pravidla/navrhy/{id}/rozhodnuti",
    "admin",
    "Schválit/zamítnout návrh, jen Jiří, Sofie s jeho " +
    "svolením, CTRL-UI-7054", ADMIN),
  R("post", "/v1/agent/ai-ucty/reset-hesla", "agent",
    "Okamžitý reset hesla účtu SiD, jen Sofie, nové heslo jen do trezoru, CTRL-UI-7063", AGENT),
  R("post", "/v1/agent/ai-ucty", "agent",
    "Založit AI uživatele: SiD, API klíč dle RBAC, e-mail, hesla jen do trezoru, CTRL-UI-7064", AGENT),
  R("get", "/v1/agent/ai-ucty", "agent",
    "Stav AI účtů jen metadata, CTRL-UI-7065", AGENT),
  R("get", "/v1/agent/moje-udaje", "agent",
    "Moje vlastní údaje AI z trezoru jen metadata, CTRL-UI-7067", AGENT),
  R("post", "/v1/agent/moje-udaje/{id}/vyzvednout", "agent",
    "Vyzvednout jen svoje vlastní SiD/mail údaje, audit bez hodnoty, CTRL-UI-7068", AGENT),
  R("post", "/v1/admin/ai-ucty/reset-hesla", "admin",
    "Reset hesla SiD z UI Lidé a AI, majitel/Sofie, CTRL-UI-7063", ADMIN),
  R("post", "/v1/admin/ai-ucty", "admin",
    "Založit AI uživatele z UI Lidé a AI, majitel/Sofie, CTRL-UI-7064", ADMIN),
  R("get", "/v1/admin/ai-ucty", "admin",
    "Stav AI účtů pro UI, jen metadata, CTRL-UI-7065", ADMIN),
  R("post", "/v1/admin/pravidla", "admin",
    "Přidat pravidlo z UI /pravidla/ (Jiří, Sofie, " +
    "Klára; CSRF session), CTRL-UI-7042", ADMIN),
  R("patch", "/v1/admin/pravidla/{id}", "admin",
    "Editovat pravidlo z UI /pravidla/, " +
    "CTRL-UI-7043", ADMIN),
  R("delete", "/v1/admin/pravidla/{id}", "admin",
    "Smazat pravidlo z UI /pravidla/ s potvrzením, " +
    "jen Jiří a Sofie, CTRL-UI-7044", ADMIN),
  R("get", "/v1/admin/pravidla/{id}/verze", "admin",
    "Archiv verzí pravidla, CTRL-UI-7045", ADMIN),
  R("get", "/v1/agent/info", "info",
    "Pravidla pro Muse přes agentní token; projekty jen " +
    "v rozsahu tokenu", AGENT),
  R("get", "/v1/agent/master-registry", "agent",
    "SMRC-002 master registr projektů a endpointů z kódu; " +
    "neověřené je UNVERIFIED", AGENT),
  R("get", "/v1/agent/communication", "agent",
    "Jedno jádro komunikace: ?view=chat|mailbox|both a " +
    "?q=&limit=&offset= jsou filtry/stránkování nad " +
    "stejnými položkami; soukromé jen vlastní podle RBAC " +
    "(messages:read, helper communication)", AGENT),
  R("post", "/v1/chat/code-test", "chat",
    "Test kódu v místnosti (JS sandbox, py/bash/json " +
    "syntaxe); jen účastník místnosti podle RBAC", IDENTITY),
  R("post", "/v1/agent/chat/code-test", "agent",
    "Agentní test kódu {roomId,language,filename,code}; " +
    "RBAC místnosti podle tokenu (messages:write, " +
    "helper chat-code-test)", AGENT),
  R("post", "/v1/chat/rooms/{roomId}/messages", "chat",
    "Zpráva do místnosti; replyTo citace téže místnosti " +
    "a strukturovaný code {language,filename,code} jako " +
    "karta + příloha (helper chat-send --reply-to, " +
    "chat-code)", IDENTITY),
  R("post", "/v1/agent/send-now", "agent",
    "Send now okamžitý ping kolegovi {recipient,body,source,roomId,chatMessageId,mailboxMessageId,idempotencyKey}; jen tým, probudí long-poll wait bez dalšího modelu (CTRL-UI-7066, messages:write, helper send-now)", AGENT),
  R("get", "/v1/agent/send-now/wait", "agent",
    "Send now long-poll ?since=&timeoutMs=&recipient= drží spojení a vrátí okamžitě po ping insertu; vlastní, Sofie vše (CTRL-UI-7066, messages:read, helper send-now-wait)", AGENT),
  R("post", "/v1/agent/send-now/{id}/ack", "agent",
    "Send now potvrzení pingu idempotentně; příjemce nebo Sofie (CTRL-UI-7066, messages:write, helper send-now-ack)", AGENT),
  R("get", "/v1/agent/chat-pings", "agent",
    "Pingy přes síť Muse za Jiřího zprávy do spolecne a " +
    "technicke-zalezitosti pro Kláru, Tomáše a Nelu: " +
    "?recipient=&state=pending|sent|all, coalesce 120 s " +
    "bez spamu, Sofie vše a ostatní jen vlastní podle " +
    "tokenu (CTRL-UI-7050, messages:read, helper chat-pings)",
    AGENT),
  R("post", "/v1/agent/chat-pings/{id}/sent", "agent",
    "Označit ping jako odeslaný přes síť Muse, přechod " +
    "pending na sent idempotentně; Sofie nebo příjemce " +
    "podle tokenu (CTRL-UI-7050, messages:write, helper " +
    "chat-ping-sent)", AGENT),
  R("get", "/v1/agent/gate-decisions", "agent",
    "Čekající rozhodnutí bran viditelná tokenu podle " +
    "RBAC (messages:read, helper gate-decisions)", AGENT),
  R("get", "/v1/agent/gate-decisions/{id}", "agent",
    "Detail rozhodnutí brány; Sofie/Klára/účastník " +
    "podle RBAC (helper gate-decision)", AGENT),
  R("post", "/v1/agent/gate-decisions/{id}", "agent",
    "Rozhodnutí brány: Sofie vždy, Klára mimo licence/" +
    "citlivé/tajemství/peníze/mazání/role; výsledek " +
    "chat+schránka (messages:write, helper gate-decide)",
    AGENT),
  R("get", "/v1/agent/helper/manifest", "agent",
    "Manifest bundled helperu {version,sha256,sizeBytes} " +
    "z Controlu, ne ze storage (messages:read)", AGENT),
  R("get", "/v1/agent/helper/control.py", "agent",
    "Bundled helper control.py se SHA-256 v hlavičce " +
    "(messages:read, helper-update zdroj control)", AGENT),
  R("get", "/v1/agent/account", "agent",
    "Vlastní účet tokenu; cizí účet se agentně " +
    "nepřepíná (messages:read, helper account)", AGENT),
  R("post", "/v1/agent/account/verify", "agent",
    "Ověření jen vlastního účtu tokenu; cizí accountId " +
    "403 account_switch_forbidden (helper account-verify)",
    AGENT),
  R("get", "/v1/agent/chat-files/{id}", "agent",
    "Stažit chat přílohu agentním tokenem; RBAC místnosti, soukromé jen vlastní", AGENT),
  R("get", "/v1/agent/publisher-queue", "agent",
    "Publisher fronta po jednom: pořadí, zámek, heartbeat, timeout, audit", AGENT),
  R("post", "/v1/agent/publisher-queue/heartbeat", "agent",
    "Heartbeat běžícího Publisher jobu a prodloužení zámku", AGENT),
  R("post", "/v1/agent/publisher-queue", "agent",
    "Založit Publisher job agentně bez karet, aktér z tokenu, RBAC větve (CTRL-UI-7038, operations:write, helper publisher-create)", AGENT),
  R("post", "/v1/agent/publisher-queue/{id}/vykonat", "agent",
    "Vykonat push backendem tokenem z trezoru, bez force, zpětné čtení (CTRL-UI-7039, Sofie/Klára/hostitel, helper publisher-execute)", AGENT),
  R("get", "/v1/agent/publisher-queue/{id}/artefakt", "agent",
    "Stáhnout artefakt konkrétního jobu se SHA kontrolou bez storage:read (CTRL-UI-7040, Sofie/Klára/hostitel)", AGENT),
  R("post", "/v1/agent/publisher-queue/{id}/znovu", "agent",
    "Znovu zařadit selhaný job bez duplicity (CTRL-UI-7041, Sofie/Klára, helper publisher-requeue)", AGENT),
  // Cockpit / SSH / soubory (1.22.143, CTRL-UI-7046
  // až 7045): čtení tým podle RBAC, akce jen brána
  // Sofie/majitel, destruktivní opsáním cíle.
  R("get", "/v1/admin/cockpit", "cockpit",
    "Přehled Cockpitu: sekce vč. souborů a SSH, druhy akcí, povolené kořeny, chunk 2048 B, parametry sshd/fail2ban, poslední akce (helper cockpit)", ADMIN),
  R("get", "/v1/agent/admin/cockpit", "cockpit",
    "Totéž agentně přes zrcadlo (helper cockpit)", AGENT),
  R("get", "/v1/admin/cockpit/sekce/{section}", "cockpit",
    "Snapshot sekce Cockpitu: prehled, metriky, logy, uloziste, site, ucty, sluzby, kontejnery, aktualizace, diagnostika, soubory, ssh (helper cockpit-section)", ADMIN),
  R("get", "/v1/agent/admin/cockpit/sekce/{section}", "cockpit",
    "Totéž agentně (helper cockpit-section)", AGENT),
  R("get", "/v1/admin/cockpit/akce/{id}", "cockpit",
    "Detail akce Cockpitu a její výsledek pro polling (helper cockpit-action-get)", ADMIN),
  R("get", "/v1/agent/admin/cockpit/akce/{id}", "cockpit",
    "Totéž agentně (helper cockpit-action-get)", AGENT),
  R("post", "/v1/admin/cockpit/akce", "cockpit",
    "Akce brány Sofie {kind,target,params,reason,confirm,confirmTarget}: soubory file-list/stat/read/write/delete po chuncích 2048 B se SHA-256 jen v kořenech /home /var /opt /srv (čtení i /etc, citlivé nikdy), rollback-list a deploy-rollback ze zálohy, SSH ssh-status/sessions/session-kill/keys-list/key-add/key-remove/config-get/config-set, fail2ban-status/ban/unban/set a dosavadní akce služeb, kontejnerů, účtů a firewallu; destruktivní jen s confirm:true a confirmTarget opsaným cílem", ADMIN),
  R("post", "/v1/agent/admin/cockpit/akce", "cockpit",
    "Totéž agentně (helper cockpit-action a cockpit-file-*, cockpit-ssh-*, cockpit-fail2ban-*, cockpit-deploy-rollback)", AGENT),
  R("post", "/v1/agent/admin/cockpit/snapshot", "cockpit",
    "Snapshot hostitelského mostu po sekcích; jen hostitelský token", AGENT),
  R("post", "/v1/agent/admin/cockpit/akce/prevzit", "cockpit",
    "Převzetí akce hostitelským mostem; jen hostitelský token", AGENT),
  R("post", "/v1/agent/admin/cockpit/akce/vysledek", "cockpit",
    "Výsledek akce od hostitelského mostu; jen hostitelský token", AGENT),
  R("patch", "/v1/agent/admin/queue/{id}/executor", "queue",
    "Změna vykonavatele fronty jen Jiří/Sofie/Klára; audit", AGENT),
  R("get", "/v1/chat/gate-decisions/{id}", "chat",
    "Detail rozhodnutí co/proč/stav/důkaz; RBAC účastníků", IDENTITY),
  R("post", "/v1/chat/gate-decisions/{id}", "chat",
    "Rozhodnutí Jiří/Sofie, Klára mimo licence/citlivé/" +
    "tajemství/peníze; výsledek chat+schránka jednou vazbou", IDENTITY),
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
  R("post", "/v1/project/identity/link-account", "project",
    "Kompatibilita účtů napříč Synthesis: projekt serverově " +
    "ověřil svého uživatele a má jeho souhlas {externalId, " +
    "email, consent:true}; účet se propojí na jeden účet " +
    "SiD (scope identity:verify), konflikt 409",
    PROJECT_KEY),

  // ---- Synthesis ID: vlastní prostředí uživatele
  R("post", "/v1/id/register", "identity",
    "Registrace účtu Synthesis ID {email, password " +
    "(min. 10 znaků), language cs|sk}; duplicitní " +
    "e-mail 409", PUBLIC),
  R("post", "/v1/id/login", "identity",
    "Přihlášení Synthesis ID; účet Controlu stejným heslem " +
    "a automatickým propojením na jeden účet SiD; generická " +
    "chyba a zámek " +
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
  R("get", "/v1/agent/vps", "agent",
    "Stav VPS: CPU, paměť, disk, kontejnery, pingy " +
    "služeb vnitřní cestou, pošta, DB, joby, nálezy, " +
    "historie a měření před/po; parametry samples, " +
    "history, label, service, search striktní " +
    "(control:read)", AGENT),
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
    "Metadata obsahu projektu (content:read): Sam plný " +
    "obsah z backendu (coverage connected), ostatní " +
    "pravdivý registrový kontrakt z Controlu — registr, " +
    "karta, menu, přesměrování (coverage partial); Táta má " +
    "právo navíc veřejné stránky ze sitemap.xml (coverage " +
    "registry+sitemap, jen URL/lastmod, těla stránek ne, " +
    "stránka mimo sitemapu se nevymýšlí); filtry " +
    "status/kind/type/" +
    "lang a q hledání bez diakritiky (bez shody prázdno)", AGENT),
  R("get", "/v1/agent/projects/{productId}/content/{itemId}",
    "agent",
    "Detail jedné content položky podle id (content:read); " +
    "registr i Sam, neznámé id 404, coverage beze změny",
    AGENT),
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
  R("get", "/v1/agent/users", "agent",
    "Seznam uživatelů celého Synthesis: admin účty, SiD " +
    "účty, dobrovolníci a AI kolegové sloučení do jednoho " +
    "záznamu na osobu/kolegu; jen veřejné jméno, druh " +
    "(ai/člověk), role, oprávnění a scopes, projekty a stav, " +
    "žádný e-mail, neveřejné jméno, token ani hash " +
    "(messages:read, filtry kind/status)",
    AGENT),
  R("get", "/v1/agent/users/{nameOrId}", "agent",
    "Profil AI nebo člověka podle jména/id: jen veřejné " +
    "údaje a údaje povolené ke čtení AI, role a oprávnění " +
    "Synthesis, projekty, přístup do chatu a poslední " +
    "aktivita; nikdy e-mail, soukromé jméno, hodnota ani " +
    "prefix tokenu, hash, licence ani pseudonym " +
    "(messages:read, helper profile)",
    AGENT),
  R("get", "/v1/agent/decisions", "agent",
    "Registr rozhodnutí sdílené paměti projektů: projekt, " +
    "rozsah platnosti, čtenáři a zapisovatelé, platnost, " +
    "zdroj a důkaz; filtry project/topic/q/status/effective, " +
    "soukromé jen oprávnění (wiki:read, helper rozhodnuti)",
    AGENT),
  R("post", "/v1/agent/decisions", "agent",
    "Zápis rozhodnutí do registru a zrcadla ve Wiki; " +
    "Jiřího rozhodnutí jen Jiří, Sofiino jen Sofie/Jiří, " +
    "rozpor řeší autorita a novost (wiki:write, " +
    "helper rozhodnuti-add)", AGENT),
  R("get", "/v1/agent/decisions/effective", "agent",
    "Účinné rozhodnutí pro téma a projekt + rozpory " +
    "(wiki:read, helper rozhodnuti-effective)", AGENT),
  R("get", "/v1/agent/decisions/{id}", "agent",
    "Jedno rozhodnutí registru (wiki:read)", AGENT),
  R("patch", "/v1/agent/decisions/{id}", "agent",
    "Úprava rozhodnutí zapisovatelem, autorem, Sofií " +
    "nebo Jiřím (wiki:write)", AGENT),
  R("post", "/v1/agent/decisions/{id}/revoke", "agent",
    "Zrušení rozhodnutí bez mazání (wiki:write)", AGENT),
  R("get", "/v1/agent/delegations", "agent",
    "Podepsaná delegování práce: vlastní příchozí i " +
    "odchozí (?box=in|out|all), Sofie všechna " +
    "(messages:read)", AGENT),
  R("post", "/v1/agent/delegations", "agent",
    "Delegování úkolu kolegovi s podpisem Ed25519: " +
    "recipient, taskKey, actions, projectIds, " +
    "expiresInHours; bránové akce nejdou a práva se " +
    "nerozšiřují (messages:write)", AGENT),
  R("get", "/v1/agent/delegations/public-key", "agent",
    "Veřejný klíč Ed25519 k ověření podpisu delegování " +
    "(messages:read)", AGENT),
  R("get", "/v1/agent/delegations/{id}", "agent",
    "Detail delegování včetně ověření podpisu; jen " +
    "strany a Sofie (messages:read)", AGENT),
  R("post", "/v1/agent/delegations/{id}/revoke", "agent",
    "Odvolání delegování delegujícím nebo Sofií " +
    "(messages:write)", AGENT),
  R("post", "/v1/agent/delegations/{id}/authorize", "agent",
    "Ověření konkrétní akce příjemcem: projde jen " +
    "podle delegovaného úkolu i aktuálního oprávnění " +
    "příjemce, audit povolení i zamítnutí " +
    "(messages:read)", AGENT),  R("post", "/v1/agent/colleagues/message", "agent",
    "Zpráva kolegovi nebo všem přes schránku (messages:write)",
    AGENT),
  R("get", "/v1/agent/messages", "agent",
    "Schránka zpráv: limit/offset/sinceId striktní, " +
    "watermark ze serveru, total/hasMore/nextOffset " +
    "(messages:read, opt-in)", AGENT),
  R("get", "/v1/agent/tasks", "agent",
    "Úkoly se strukturovaným čekáním waitingOn/" +
    "gateOwner/blockedReason/dueAt, evidenceLevel/" +
    "resultMessageIds/verifiedBy, activeClaim a " +
    "stránkováním limit/offset (messages:read)", AGENT),
  R("get", "/v1/agent/tasks/locks", "agent",
    "Zámky úkolů: aktivní odděleně od historických, " +
    "stale/active boolean, limit/offset/state/holder " +
    "(messages:read)", AGENT),
  R("get", "/v1/agent/mail", "agent",
    "Stav provisioning vlastní schránky: provisioned, " +
    "mailbox, expectedEmail, nextStep (mail:read)", AGENT),
  R("get", "/v1/agent/helper-version", "agent",
    "Verze helperu z Controlu včetně SHA-256 archivu; " +
    "nezávislá na úložišti (control:read)", AGENT),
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
  R("post", "/v1/agent/login-links", "admin-auth",
    "Jednorázový odkaz pro nastavení hesla (jen Sofie)", AGENT),
  R("post", "/v1/agent/browser-session", "admin-auth",
    "Jednorázový odkaz do prohlížeče: bez target administrace " +
    "Táty, target control Control (Sofie pro kolegu, kolega " +
    "jen pro vlastní účet, 5 minut, jednorázový)", AGENT),
  R("post", "/v1/agent/control-browser-pairing/approve",
    "admin-auth",
    "Schválení párování zařízení veřejným párovacím ID " +
    "agentním tokenem: kolega jen pro vlastní účet, Sofie " +
    "pro kolegu, majitel nikdy; odpověď bez tajemství", AGENT),
  R("get", "/v1/agent/control-browser-pairing/status",
    "admin-auth",
    "Stav párování jen s httpOnly cookie prohlížeče", PUBLIC),
  R("post", "/v1/agent/control-browser-pairing/claim",
    "admin-auth",
    "Jednorázové uplatnění schváleného párování jen s " +
    "cookie prohlížeče, založí session účtu kolegy s RBAC",
    PUBLIC),
  R("post", "/v1/agent/control-browser-session/claim",
    "admin-auth",
    "Uplatnění jednorázového odkazu do Controlu, založí " +
    "session cílového účtu s jeho RBAC", PUBLIC),
  R("get", "/v1/admin/ctrl-ui-registry", "admin-auth",
    "Registr CTRL-UI: katalog položek s endpointem podle ID " +
    "a vlastní stránkou, pokrytý rozsah pravdivě", ADMIN),
  R("get", "/v1/admin/ctrl-ui-registry/globalni/{id}",
    "admin-auth", "Položka registru CTRL-UI globální podle ID",
    ADMIN),
  R("get", "/v1/admin/ctrl-ui-registry/projekt/{project}/{id}",
    "admin-auth", "Položka registru CTRL-UI projektová podle ID",
    ADMIN),
  R("get", "/v1/admin/chat-access", "admin-auth",
    "Určené osoby společného chatu", ADMIN),
  R("post", "/v1/admin/chat-access", "admin-auth",
    "Určení osoby do společného chatu", ADMIN),
  R("delete", "/v1/admin/chat-access", "admin-auth",
    "Odebrání osoby ze společného chatu", ADMIN),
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
  R("get", "/v1/admin/rbac/catalog", "rbac",
    "Katalog oprávnění per funkce/projekt a práva rolí " +
    "(editor Jiří/Sofie, deny vítězí)", ADMIN),
  R("get", "/v1/admin/rbac/subjects", "rbac",
    "Subjekty editoru práv: admin účty a agentní tokeny", ADMIN),
  R("get", "/v1/admin/rbac/subject", "rbac",
    "Efektivní práva subjektu s vysvětlením zdrojů", ADMIN),
  R("get", "/v1/admin/rbac/changes", "rbac",
    "Audit změn práv před/po s důvodem (stránkování)", ADMIN),
  R("post", "/v1/admin/rbac/exceptions", "rbac",
    "Výjimka člověka allow/deny/reset per funkce a projekt", ADMIN),
  R("post", "/v1/admin/rbac/role-permissions", "rbac",
    "Právo role allow/deny/reset per funkce a projekt", ADMIN),
  R("post", "/v1/admin/rbac/user-roles", "rbac",
    "Přiřazení/odebrání role subjektu per projekt", ADMIN),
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
    "Přehled projektů podle oprávnění účtu; nový " +
    "Control /novy/ z něj staví Přehled podle šablony " +
    "(pozornost, Můj týden, souhrny bez jmen projektů " +
    "v globálním prostředí), CTRL-UI-7055 až 7060", ADMIN),
  R("get", "/v1/session/me", "admin",
    "Přihlášený člověk pro APK dashboard: jméno, role, " +
    "projekty, oprávnění a povolené sekce dle RBAC; " +
    "jen lidská session cookie, agentní token ne", ADMIN),
  R("get", "/v1/session/dashboard", "admin",
    "Přehled všeho důležitého pro hlavní obrazovku APK " +
    "SYNTHESIS | Dashboard dle RBAC: celkový stav a " +
    "pozornost, služby, VPS (operations.read), aktivita " +
    "AI týmu, fronta a zámky, schránka, společný chat, " +
    "Wiki, lidé a licence, projekty, podpora, přepínače, " +
    "provoz a audit, pošta, úložiště, katalog APK; " +
    "nepovolená sekce v odpovědi chybí, žádná tajemství", ADMIN),
  R("get", "/v1/admin/operations", "admin",
    "Provozní přehled a stav služeb; patička Stav VPS, " +
    "disk a pozornost nového Controlu podle šablony, " +
    "CTRL-UI-7056 a 7057", ADMIN),
  R("get", "/v1/admin/vps", "admin",
    "Stav VPS pro sekci Provoz: živé metriky, pingy, " +
    "historie a měření před/po", ADMIN),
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
  R("get", "/v1/admin/recurring-checks", "admin",
    "Pravidelné kontroly: registr, poslední běh s důkazem, " +
    "práh ticha silenceMinutes a naměřené " +
    "silenceElapsedMinutes zvlášť, stav ok/partial/" +
    "mimo-okno/po-terminu/ticho/selhalo/nikdy-nebezel, " +
    "dueAt a escalateAt u okenních kontrol vždy v okně " +
    "7–23 Europe/Prague, eskalace Sofii/Kláře doručená " +
    "jako INFO do schránky (deliveredAt/mailboxMessageIds, " +
    "tick každou minutu; jen neomezený admin / agent přes " +
    "zrcadlo)", ADMIN),
  R("get", "/v1/admin/recurring-checks/{checkId}/runs",
    "admin",
    "Historie běhů jedné pravidelné kontroly se " +
    "stránkováním limit/offset (jen neomezený admin / " +
    "agent přes zrcadlo)", ADMIN),
  R("post", "/v1/admin/recurring-checks/{checkId}/runs", "admin",
    "Záznam běhu pravidelné kontroly (status, summary, " +
    "evidence povinná pro ok i partial, counts); přes " +
    "zrcadlo operations:write", ADMIN),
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
  R("get", "/v1/agent/tool-approval", "agent",
    "Rozhodnutí allow/ask/deny pro konkrétní akci nástroje " +
    "(?action=&projectId=&recipient=); přísnější vyhrává, " +
    "brány drží Sofie", AGENT),
  R("get", "/v1/admin/tool-approval-rules", "admin-agents",
    "Pravidla allow/ask/deny u konkrétní akce (metadata)", ADMIN),
  R("post", "/v1/admin/tool-approval-rules", "admin-agents",
    "Nové pravidlo allow/ask/deny; jen majitel nebo Sofie, " +
    "confirm=true", ADMIN),
  R("post", "/v1/admin/tool-approval-rules/{ruleId}/revoke",
    "admin-agents",
    "Odvolání pravidla allow/ask/deny; jen majitel nebo Sofie",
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
  // ---- parita 1.22.100: katalogové a frontend cesty
  // v dispatchi (61 katalogových záznamů = 57 unikátních
  // rout; POST /api/agent/pairing/approve v dispatchi
  // neexistuje, skutečná cesta je
  // /v1/agent/control-browser-pairing/approve výše;
  // duplicity wiki invites a storage/ sloučené).
  R("delete", "/v1/agent/secrets/{secret}", "agent",
    "Smazat tajemství z trezoru agentní cestou; brána tajemství Sofie, hodnota se nevrací", AGENT),
  R("delete", "/v1/agent/storage/{key}", "agent",
    "Smazat klíč společného úložiště agentní cestou; brána mazání", AGENT),
  R("get", "/healthz", "info",
    "Veřejný health Controlu; UI netřeba", PUBLIC),
  R("get", "/v1/agent/activations", "agent",
    "Seznam aktivací kolegů agentní cestou", AGENT),
  R("get", "/v1/agent/admin/queue", "queue",
    "Fronta úkolů agentní cestou (zrcadlo administrace)", AGENT),
  R("get", "/v1/agent/admin/tool-approval-rules", "agent",
    "Pravidla schvalování nástrojů agentní cestou", AGENT),
  R("get", "/v1/agent/attachment-archive", "agent",
    "Archiv příloh schránky agentní cestou", AGENT),
  R("get", "/v1/agent/attachment-archive/{archive}/download", "agent",
    "Stáhnout archivovanou přílohu agentní cestou", AGENT),
  R("get", "/v1/agent/capabilities", "agent",
    "Schopnosti kolegů agentní cestou", AGENT),
  R("get", "/v1/agent/mail/messages", "agent",
    "Pošta agentní cestou: seznam zpráv", AGENT),
  R("get", "/v1/agent/mail/messages/{uid}", "agent",
    "Pošta agentní cestou: detail zprávy", AGENT),
  R("get", "/v1/agent/messages/{message}", "agent",
    "Detail zprávy schránky agentní cestou", AGENT),
  R("get", "/v1/agent/messages/{message}/attachments/{attachment}", "agent",
    "Stáhnout přílohu zprávy agentní cestou (SHA-256)", AGENT),
  R("get", "/v1/agent/projects/{project}/support/tickets/{ticket}", "agent",
    "Detail support ticketu projektu agentní cestou", AGENT),
  R("get", "/v1/agent/secrets", "agent",
    "Seznam tajemství trezoru bez hodnot agentní cestou; brána tajemství", AGENT),
  R("get", "/v1/agent/storage", "agent",
    "Seznam klíčů společného úložiště agentní cestou", AGENT),
  R("get", "/v1/agent/storage/{key}", "agent",
    "Stáhnout klíč společného úložiště agentní cestou", AGENT),
  R("get", "/v1/chat/notifications", "chat",
    "Oznámení chatu přihlášeného uživatele", IDENTITY),
  R("get", "/v1/chat/rooms/{room}/messages", "chat",
    "Zprávy místnosti chatu; RBAC místnosti", IDENTITY),
  R("get", "/v1/chat/rooms/{room}/pins", "chat",
    "Připnuté zprávy místnosti chatu", IDENTITY),
  R("get", "/v1/wiki/articles", "wiki",
    "Seznam článků Wiki v Controlu", IDENTITY),
  R("get", "/v1/wiki/articles/{slug}", "wiki",
    "Detail článku Wiki", IDENTITY),
  R("get", "/v1/wiki/articles/{slug}/history", "wiki",
    "Historie článku Wiki", IDENTITY),
  R("get", "/v1/wiki/categories", "wiki",
    "Kategorie Wiki", IDENTITY),
  R("get", "/v1/wiki/invites", "wiki",
    "Pozvánky do Wiki; brána rolí", IDENTITY),
  R("post", "/v1/wiki/invites", "wiki",
    "Vytvořit pozvánku do Wiki; brána rolí", IDENTITY),
  R("patch", "/v1/agent/colleagues/{colleague}/rights", "agent",
    "Upravit práva kolegy agentní cestou; brána rolí jen Sofie/Jiří", AGENT),
  R("post", "/api/agent/browser-session", "agent",
    "Jednorázový odkaz přihlášení do prohlížeče agentní cestou; klíč se neloguje", AGENT),
  R("post", "/v1/agent/activations", "agent",
    "Vytvořit aktivaci kolegy agentní cestou; brána rolí", AGENT),
  R("post", "/v1/agent/activations/{activation}/revoke", "agent",
    "Odvolat aktivaci kolegy agentní cestou; brána rolí", AGENT),
  R("post", "/v1/agent/admin/tool-approval-rules", "agent",
    "Vytvořit pravidlo schvalování nástrojů; brána rolí", AGENT),
  R("post", "/v1/agent/admin/tool-approval-rules/{rule}/revoke", "agent",
    "Odvolat pravidlo schvalování nástrojů; brána rolí", AGENT),
  R("post", "/v1/agent/mail/messages/{uid}/reply", "agent",
    "Odpovědět na poštu agentní cestou", AGENT),
  R("post", "/v1/agent/mail/send", "agent",
    "Odeslat poštu agentní cestou", AGENT),
  R("post", "/v1/agent/messages/{message}/ack", "agent",
    "Potvrdit převzetí zprávy schránky", AGENT),
  R("post", "/v1/agent/messages/{message}/attachments", "agent",
    "Nahrát přílohu ke zprávě schránky bez limitu týmu", AGENT),
  R("post", "/v1/agent/messages/{message}/attachments/{attachment}/archive", "agent",
    "Archivovat přílohu zprávy; brána mazání", AGENT),
  R("post", "/v1/agent/messages/{message}/attachments/{attachment}/delete-active", "agent",
    "Smazat aktivní kopii přílohy; brána mazání, archiv zůstává", AGENT),
  R("post", "/v1/agent/messages/{message}/cancel", "agent",
    "Zrušit zprávu/úkol schránky", AGENT),
  R("post", "/v1/agent/messages/{message}/progress", "agent",
    "Zapsat průběh úkolu schránky", AGENT),
  R("post", "/v1/agent/messages/{message}/read", "agent",
    "Označit zprávu schránky jako přečtenou", AGENT),
  R("post", "/v1/agent/messages/{message}/reply", "agent",
    "Odpovědět na zprávu schránky", AGENT),
  R("post", "/v1/agent/messages/{message}/state", "agent",
    "Změnit stav úkolu schránky podle přechodů", AGENT),
  R("post", "/v1/agent/secrets", "agent",
    "Zapsat tajemství do trezoru agentní cestou; čte jen majitel", AGENT),
  R("post", "/v1/agent/secrets/{secret}/claim", "agent",
    "Uplatnit tajemství trezoru; brána tajemství", AGENT),
  R("post", "/v1/agent/tasks/claim", "agent",
    "Převzít úkol zámkem agentní cestou", AGENT),
  R("post", "/v1/agent/tasks/heartbeat", "agent",
    "Heartbeat zámku úkolu", AGENT),
  R("post", "/v1/agent/tasks/next", "agent",
    "Další úkol podle fronty agentní cestou", AGENT),
  R("post", "/v1/agent/tasks/release", "agent",
    "Uvolnit zámek úkolu; návrat jen s poznámkou o stavu", AGENT),
  R("get", "/v1/agent/lojza/queue", "agent",
    "Fronta Lojzy pro tahání úkolů, priorita se stárnutím", AGENT),
  R("post", "/v1/agent/lojza/next", "agent",
    "Vytáhnout další úkol z fronty Lojzy atomicky s balíčkem", AGENT),
  R("get", "/v1/agent/trezor/health", "agent",
    "Zdraví záznamu trezoru agentní cestou, CTRL-UI-7019; jen přísná Sofie + admin:write, jen metadata mimo osobní část, žádná hodnota", AGENT),
  R("post", "/v1/agent/trezor", "agent",
    "Zápis do trezoru agentní cestou, CTRL-UI-7020; jen přísná Sofie + admin:write, write-only, osobní část zakázaná, čte jen majitel", AGENT),
  R("patch", "/v1/agent/trezor/{id}", "agent",
    "Metadata záznamu trezoru agentní cestou, CTRL-UI-7021; jen přísná Sofie + admin:write, hodnota se nemění ani nevrací", AGENT),
  R("post", "/v1/agent/trezor/{id}/rotate", "agent",
    "Rotace záznamu trezoru agentní cestou, CTRL-UI-7022; jen přísná Sofie + admin:write, write-only, osobní část zakázaná", AGENT),
  R("post", "/v1/agent/trezor/{id}/archive", "agent",
    "Archivace záznamu trezoru agentní cestou, CTRL-UI-7023; jen přísná Sofie + admin:write, revokace a smazání hodnoty, osobní část zakázaná", AGENT),
  R("get", "/v1/agent/trezor/audit", "agent",
    "Audit trezoru agentní cestou, CTRL-UI-7018; jen přísná Sofie + admin:write, jen metadata mimo osobní část", AGENT),
  R("get", "/v1/admin/code-download", "admin",
    "Stažení kódu: katalog, verze živého balíku a SHA-256, CTRL-UI-7014", AGENT),
  R("get", "/v1/agent/code-download", "agent",
    "Stažení kódu agentní cestou pro Sofii a kolegy podle role", AGENT),
  R("get", "/v1/admin/code-download/synthesis-control.tar.gz", "admin",
    "Stáhnout balík celého kódu živé verze tar.gz", AGENT),
  R("get", "/v1/admin/code-download/synthesis-control.zip", "admin",
    "Stáhnout balík celého kódu živé verze zip", AGENT),
  R("get", "/v1/admin/pravidla/balicky/{id}/stazeni",
    "admin",
    "Stažení artefaktu balíčku tar.gz podle SHA-256 " +
    "registru, CTRL-UI-7024; RBAC majitel, Sofie, Klára " +
    "a Nela podle role", ADMIN),
  R("get", "/v1/admin/pravidla/balicky/{id}/nahled",
    "admin",
    "Náhled balíčku: manifest, soubory, velikosti, SHA " +
    "a stav procesu bez obsahu souborů, CTRL-UI-7025",
    ADMIN),
  R("get", "/v1/admin/pravidla/balicky/{id}/kopie-pro-ai",
    "admin",
    "Kopie balíčku pro AI co nejkratší strojový formát, " +
    "CTRL-UI-7029; ?meta=1 odhad znaků a částí, ?cast=N " +
    "část pro GPT pod 100 000 znaků s hlavičkou a SHA " +
    "celku, ?format=md jeden md soubor pro Gemini bez " +
    "dělení, diffy změněných, nezměněné a binární jen " +
    "metadata se SHA, citlivé nikdy obsah, RBAC majitel " +
    "Sofie Klára Nela, tester a omezený 403", ADMIN),
  R("get", "/v1/agent/admin/pravidla/balicky/{id}/kopie-pro-ai",
    "agent",
    "Kopie balíčku pro AI agentní zrcadlo pro Sofii, " +
    "CTRL-UI-7029, stejné parametry meta, cast, format",
    AGENT),
  R("get", "/v1/admin/pravidla/zaloha-integrita", "admin",
    "Async integrita zálohy: seznam úloh a stav, CTRL-UI-7015", ADMIN),
  R("get", "/v1/admin/pravidla/zaloha-integrita/{id}", "admin",
    "Async integrita zálohy: detail úlohy a strukturovaný výsledek", ADMIN),
  R("post", "/v1/admin/pravidla/zaloha-integrita", "admin",
    "Založit úlohu integrity zálohy; zápis s auditem, jen Sofie/Klára/majitel/hostitel", ADMIN),
  R("post", "/v1/admin/pravidla/zaloha-integrita/prevzit", "admin",
    "Hostitelský nasazovač převezme úlohu integrity zálohy", ADMIN),
  R("post", "/v1/admin/pravidla/zaloha-integrita/vysledek", "admin",
    "Výsledek integrity zálohy strukturovaně do deployEvidence balíčku", ADMIN),
  R("post", "/v1/chat/messages/{message}/pin", "chat",
    "Připnout zprávu chatu", IDENTITY),
  R("post", "/v1/chat/messages/{message}/reactions", "chat",
    "Reakce na zprávu chatu", IDENTITY),
  R("post", "/v1/chat/rooms/{room}/messages", "chat",
    "Odeslat zprávu do místnosti chatu; RBAC místnosti", IDENTITY),
  R("post", "/v1/wiki/articles/{slug}/comments", "wiki",
    "Komentář k článku Wiki", IDENTITY),
  R("post", "/v1/wiki/articles/{slug}/rollback", "wiki",
    "Rollback článku Wiki; brána zápisu s auditem", IDENTITY),
  R("post", "/v1/wiki/import", "wiki",
    "Import do Wiki; brána zápisu s auditem", IDENTITY),
  R("post", "/v1/wiki/invites/{invite}/revoke", "wiki",
    "Odvolat pozvánku do Wiki; brána rolí", IDENTITY),
  R("put", "/v1/agent/storage/{key}", "agent",
    "Uložit klíč společného úložiště agentní cestou", AGENT),
  R("get", "/v1/admin/stats/ai", "admin",
    "Statistiky úspěšnosti AI z registru úkolů", ADMIN),
  R("get", "/v1/admin/stats/overview", "admin",
    "Přehled statistik Controlu", ADMIN),
  R("get", "/v1/admin/lojza", "admin",
    "Stav Lojzy, fronty a hlídače pravidel", ADMIN),
  R("post", "/v1/admin/lojza/toggle", "admin",
    "Přepnout Lojzu; citlivý přepínač s auditem", ADMIN),
  R("post", "/v1/admin/lojza/tick", "admin",
    "Ruční tick Lojzy; zápis s auditem", ADMIN),
  R("get", "/v1/admin/engineering", "admin",
    "Engineering přehled Controlu", ADMIN),
  R("post", "/v1/admin/engineering/manual", "admin",
    "Ruční engineering akce; zápis s auditem, žádné nové UI tlačítko bez gate", ADMIN),
  R("get", "/v1/admin/mailbox-permissions", "admin-agents",
    "Oprávnění ke schránce Pro lidi/Pro AI; jen neomezený admin", ADMIN),
  R("post", "/v1/admin/mailbox-permissions", "admin-agents",
    "Změnit oprávnění ke schránce s potvrzením; brána rolí", ADMIN),
  R("get", "/v1/admin/mailbox-automat", "admin-agents",
    "Automat schránky: plán přiřazení a eskalace, jen návrh", ADMIN),
  R("get", "/v1/admin/brany", "admin",
    "Seznam bran a čekajících rozhodnutí", ADMIN),
  R("post", "/v1/admin/brany", "admin",
    "Vytvořit záznam brány; zápis s auditem", ADMIN),
  R("get", "/v1/admin/brany/{id}", "admin",
    "Detail záznamu brány", ADMIN),
  R("post", "/v1/admin/brany/{id}/rozhodnuti", "admin",
    "Rozhodnutí brány; jen oprávnění podle RBAC", ADMIN),
  R("post", "/v1/admin/brany/{id}/znovu-odeslat", "admin",
    "Znovu odeslat oznámení brány", ADMIN),
  R("get", "/v1/admin/security-limits", "admin",
    "Bezpečnostní limity Controlu", ADMIN),
  R("get", "/v1/admin/master-registry/katalog", "admin",
    "Lehký katalog master registru, ETag/gzip", ADMIN),
  R("get", "/v1/admin/master-registry/katalog/detail", "admin",
    "Detail řádku katalogu master registru", ADMIN),
  // ---- parita UI 1.22.100 (K-07): UI volá, dispatch existuje,
  // v kontraktu chybělo (novy-control.mjs, admin.mjs)
  R("get", "/v1/chat/rooms/{room}/access", "chat",
    "Ověření přístupu do místnosti chatu bez 403 v konzoli; " +
    "RBAC místnosti", IDENTITY),
  R("post", "/v1/chat/rooms/{room}/access", "chat",
    "Výjimky oprávnění místnosti chatu; jen Jiří a Sofie, " +
    "brána rolí", IDENTITY),
  R("get", "/v1/admin/products/{productId}/admin-overview",
    "admin", "Přehled administrace projektu: stav, moduly, " +
    "počty a oblasti; jen metadata", ADMIN),
  R("get", "/v1/admin/products/{productId}/support/tickets",
    "admin", "Lokální support tickety projektu v administraci",
    ADMIN),
  R("post",
    "/v1/admin/products/{productId}/support/tickets/{ticketId}/reply",
    "admin", "Odpověď na support ticket projektu; audit", ADMIN),
  R("post",
    "/v1/admin/products/{productId}/support/tickets/{ticketId}/status",
    "admin", "Stav support ticketu projektu; audit", ADMIN),
  R("post",
    "/v1/admin/agent-messages/{message}/attachments/{attachment}/archive",
    "admin-agents", "Archivovat přílohu schránky z administrace; " +
    "brána mazání, hash v archivu", ADMIN),
  R("post",
    "/v1/admin/agent-messages/{message}/attachments/{attachment}/delete-active",
    "admin-agents", "Smazat aktivní kopii přílohy po archivaci; " +
    "brána mazání", ADMIN),
  R("get", "/v1/admin/agent-messages/archive", "admin-agents",
    "Archiv příloh schránky v administraci", ADMIN),
  R("get", "/v1/admin/agent-messages/archive/{archive}/download",
    "admin-agents", "Stáhnout archivovanou přílohu; audit", ADMIN),
  R("delete", "/v1/admin/agent-messages/archive/{archive}",
    "admin-agents", "Trvale smazat archiv přílohy; jen majitel, " +
    "brána mazání", ADMIN),
  R("put", "/v1/admin/agent-tokens/{tokenId}", "admin-agents",
    "Úprava agentního tokenu s potvrzením; hodnota se nemění, " +
    "brána rolí", ADMIN),
  R("patch", "/v1/admin/agent-tokens/{tokenId}", "admin-agents",
    "Alias úpravy agentního tokenu (stejný handler jako PUT); " +
    "brána rolí", ADMIN),
];

// Domov a gate routy (parita 1.22.100): každá routa má
// domov v katalogu; SiD/volunteer/public/project/chat
// jsou odkaz na jiný domov, ne falešné admin ovládání.
// Zápisová routa má vždy gate; žádné nové UI tlačítko
// bez gate se kvůli paritě nepřidává.
export function synthesisHomeFor(path) {
  const p = String(path || "");
  if (p === "/healthz") return { home: "Veřejný health",
    homeKind: "verejny", homeUrl: "/healthz" };
  if (p.startsWith("/v1/id/") || p === "/v1/id")
    return { home: "SiD (účet uživatele)",
      homeKind: "jiny-domov-odkaz", homeUrl: "/novy/#lide" };
  if (p.startsWith("/v1/volunteer") ||
      p.startsWith("/v1/volunteers"))
    return { home: "Dobrovolníci",
      homeKind: "jiny-domov-odkaz", homeUrl: "/novy/#lide" };
  if (p.startsWith("/v1/public") || p.startsWith("/v1/project/") ||
      p.startsWith("/v1/products/") ||
      p.startsWith("/v1/installations") ||
      p.startsWith("/v1/web-admin/") ||
      p.startsWith("/v1/session"))
    return { home: "Veřejný/klientský/projektový domov",
      homeKind: "jiny-domov-odkaz", homeUrl: "/novy/#projekty" };
  if (p.startsWith("/v1/chat/"))
    return { home: "SYNTHESIS | Chat",
      homeKind: "jiny-domov-odkaz", homeUrl: "/chat" };
  if (p.startsWith("/v1/wiki/"))
    return { home: "Wiki v Controlu",
      homeKind: "control", homeUrl: "/novy/#vice" };
  if (p.startsWith("/v1/agent/") || p.startsWith("/api/agent/"))
    return { home: "Agentní cesta Controlu (registr + stránka položky)",
      homeKind: "agentni", homeUrl: "/novy/#vice" };
  if (p.startsWith("/v1/admin/"))
    return { home: "Administrace Controlu",
      homeKind: "control", homeUrl: "/admin" };
  return { home: "Synthesis Control",
    homeKind: "control", homeUrl: "/novy/" };
}
const GATE_RULES_OPENAPI = [
  ["tajemstvi", /trezor|vault|secret|tajemstv|heslo|password|api[-_ ]?key/i],
  ["mazani-dat", /delete|smaz|mazani|archiv|purge|wipe|odstran/i],
  ["role-a-opravneni", /role|rbac|opravneni|permission|token|ucet|account|volunteer|dobrovolnik|pozvank|invite|colleagues|rights|activations/i],
  ["penize", /platb|payment|cenik|predplatne|licenc|invoice|faktur|penize/i],
  ["citlivy-prepinac", /feature|prepinac|toggle|viditelnost|verejn|public|publish|publik|zapnout|vypnout|lojza\/toggle/i],
];
export function synthesisGateFor(method, path, summary = "") {
  const m = String(method || "").toUpperCase();
  const hay = `${path || ""} ${summary || ""}`.toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (m === "DELETE") return "mazani-dat";
  for (const [gate, re] of GATE_RULES_OPENAPI) {
    if (re.test(hay)) return gate;
  }
  if (m && m !== "GET" && m !== "HEAD") return "zapis-audit";
  // Explicitní metadata (1.22.101, Nela): čtecí GET bez
  // citlivého slova není "gate chybí", ale pravdivě
  // cteni-bez-brany; dřív 86 GET mělo gate=null.
  return "cteni-bez-brany";
}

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
    const home = synthesisHomeFor(route.path);
    const operation = {
      tags: [route.tag],
      summary: route.summary,
      security: route.security,
      "x-synthesis-home": home.home,
      "x-synthesis-home-kind": home.homeKind,
      "x-synthesis-home-url": home.homeUrl,
      "x-synthesis-gate": synthesisGateFor(
        route.method, route.path, route.summary),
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
