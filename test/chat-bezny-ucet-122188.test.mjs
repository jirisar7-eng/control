// Běžný účet bez práv v Synthesis Chatu (1.22.188,
// Jiří 1. 1. 2027 screenshoty): prázdné Chaty, všichni
// offline, jméno „Uživatel <hash>“ a DM, které nešlo
// otevřít. E2E: registrace -> místnosti -> psaní ->
// přítomnost -> jméno -> DM s AI i člověkem (RBAC).
// Testovací e-maily jsou smyšlené, žádné osobní údaje.
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createApp, VERSION } from "../src/server.mjs";
import { CHAT_REGISTER_HTML, CHAT_HTML }
  from "../src/chat-page.mjs";
import { ensureChatTables, ensureChatAccessTables,
  grantChatAccess, chatRooms, chatPresence,
  chatDisplayNameFromEmail, isGeneratedChatName,
  ensureChatDisplayName, canOpenChatDm, CHAT_TEAM_ROLES }
  from "../src/chat.mjs";

test("jméno hezky z e-mailu, nikdy hash", () => {
  assert.equal(VERSION, "1.22.188");
  assert.equal(chatDisplayNameFromEmail(
    "jan.novak@priklad.cz"), "Jan Novak");
  assert.equal(chatDisplayNameFromEmail(
    "petra_svobodova+chat@priklad.cz"), "Petra Svobodova");
  assert.equal(chatDisplayNameFromEmail(
    "123456@priklad.cz"), "Uživatel Synthesis");
  assert.equal(isGeneratedChatName("Uživatel abc123"), true);
  assert.equal(isGeneratedChatName("Jan Novak"), false);
  // Registrační formulář: jméno povinné + předvyplnění.
  assert.match(CHAT_REGISTER_HTML, /id="name"[^>]*required/);
  assert.ok(CHAT_REGISTER_HTML.includes("hezkeJmeno"));
  assert.ok(CHAT_HTML.includes("/v1/chat/presence"));
});

test("stará DB: místnosti jen s týmovými rolemi, " +
    "archivovaná obecna, hash jméno", () => {
  const db = new DatabaseSync(":memory:");
  ensureChatTables(db, { force: true });
  ensureChatAccessTables(db, { force: true });
  // Simulace živé DB před opravou: komunita/podpora
  // bez role rodič a hlavní místnosti archivované.
  db.prepare(`UPDATE chat_rooms SET access_roles_json = ?,
    archived_at = '2026-12-29T23:44:00.000Z'
    WHERE kind IN ('komunita','podpora')`)
    .run(JSON.stringify(CHAT_TEAM_ROLES));
  grantChatAccess(db, { email: "eva.mala@priklad.cz",
    personName: "Uživatel 0a1b2c", role: "rodic-uzivatel",
    grantedBy: "test" });
  // Grant sám hash jméno nahradí lidským.
  // Seed oprava běží při dalším ensure (restart /
  // minutový tik, cache 60 s).
  ensureChatTables(db, { force: true });
  let rooms = chatRooms(db, "Eva Mala",
    { role: "rodic-uzivatel" });
  assert.ok(rooms.some((r) => r.id === "komunita-obecna"),
    "komunita-obecna po opravě rolí");
  assert.ok(rooms.some((r) => r.id === "podpora-obecna"));
  assert.ok(!rooms.some((r) => r.id === "spolecne"));
  assert.ok(!rooms.some((r) =>
    r.id === "technicke-zalezitosti"));
  // Existující hash jméno v DB se přejmenuje z e-mailu.
  db.prepare(`UPDATE chat_access SET person_name =
    'Uživatel 0a1b2c' WHERE email = 'eva.mala@priklad.cz'`)
    .run();
  const renamed = ensureChatDisplayName(db,
    "eva.mala@priklad.cz");
  assert.equal(renamed.person_name, "Eva Mala");
  rooms = chatRooms(db, "Eva Mala", { role: "rodic-uzivatel" });
  assert.ok(rooms.length >= 2);
  // Přítomnost: běžný účet vidí pravdivě i sebe.
  const pres = chatPresence(db, Date.now(), "Eva Mala");
  assert.ok(pres.some((p) => p.author === "Eva Mala"));
  assert.ok(pres.some((p) => p.author === "Sofie"));
  // DM politika.
  assert.equal(canOpenChatDm({ me: "Eva Mala",
    meRole: "rodic-uzivatel", to: "Sofie" }), true);
  assert.equal(canOpenChatDm({ me: "Eva Mala",
    meRole: "rodic-uzivatel", to: "Jiří" }), true);
  assert.equal(canOpenChatDm({ me: "Eva Mala",
    meRole: "rodic-uzivatel", to: "Jan Novak" }), false);
});

test("E2E běžný účet: registrace, místnosti, psaní, " +
    "přítomnost, jméno, DM AI + člověk + RBAC", async () => {
  const app = createApp({ dbPath: ":memory:",
    cookieSecure: false });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (method, path, { token, body } = {}) => {
    const res = await fetch(base + path, { method,
      headers: { "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined });
    return { status: res.status,
      data: await res.json().catch(() => ({})) };
  };
  try {
    // Registrace přes chat bez jména = 400 (formulář
    // jméno vyžaduje a předvyplní z e-mailu).
    const noName = await call("POST", "/v1/id/register", {
      body: { source: "chat", consent: true,
        email: "jan.novak@priklad.cz",
        password: "dlouhe-testovaci-heslo-188" } });
    assert.equal(noName.status, 400);
    // Registrace jinou cestou bez jména: jméno hezky
    // z e-mailu, nikdy hash.
    const reg = await call("POST", "/v1/id/register", {
      body: { source: "sid",
        email: "jan.novak@priklad.cz",
        password: "dlouhe-testovaci-heslo-188" } });
    assert.equal(reg.status, 201, JSON.stringify(reg.data));
    const token = reg.data.token;
    assert.ok(token);
    // Místnosti automaticky: komunita + podpora,
    // ne Jiřího společný ani Technické záležitosti.
    const rooms = await call("GET", "/v1/chat/rooms",
      { token });
    assert.equal(rooms.status, 200, JSON.stringify(rooms.data));
    assert.equal(rooms.data.me, "Jan Novak");
    assert.equal(rooms.data.role, "rodic-uzivatel");
    const ids = rooms.data.rooms.map((r) => r.id);
    assert.ok(ids.includes("komunita-obecna"), ids.join(","));
    assert.ok(ids.includes("podpora-obecna"));
    assert.ok(!ids.includes("spolecne"));
    assert.ok(!ids.includes("technicke-zalezitosti"));
    assert.ok(rooms.data.defaultRoom);
    // Psaní do podpory projde.
    const post = await call("POST",
      "/v1/chat/rooms/podpora-obecna/messages",
      { token, body: { body: "Ahoj, potřebuji poradit s účtem." } });
    assert.ok([200, 201].includes(post.status),
      JSON.stringify(post.data));
    const msgs = await call("GET",
      "/v1/chat/rooms/podpora-obecna/messages", { token });
    assert.ok(msgs.data.messages.some((m) =>
      m.author === "Jan Novak"));
    // Přítomnost pravdivá: já online po heartbeat,
    // tým v seznamu.
    const hb = await call("POST", "/v1/chat/presence",
      { token, body: {} });
    assert.equal(hb.status, 200);
    const mePres = hb.data.presence.find((p) =>
      p.author === "Jan Novak");
    assert.ok(mePres, "vlastní přítomnost v seznamu");
    assert.equal(mePres.online, true);
    assert.ok(hb.data.presence.some((p) =>
      p.author === "Sofie"));
    const members = await call("GET", "/v1/chat/members",
      { token });
    assert.ok(members.data.presence.some((p) =>
      p.author === "Jan Novak" && p.online));
    // Profil: jméno editovatelné + návrh z e-mailu.
    const prof = await call("GET", "/v1/chat/profile",
      { token });
    assert.equal(prof.data.profile.name, "Jan Novak");
    assert.equal(prof.data.profile.canRename, true);
    assert.equal(prof.data.profile.suggestedName, "Jan Novak");
    assert.equal(prof.data.profile.nameIsGenerated, false);
    const renamed = await call("POST", "/v1/chat/profile",
      { token, body: { name: "Jan Novák" } });
    assert.equal(renamed.status, 200,
      JSON.stringify(renamed.data));
    assert.equal(renamed.data.me, "Jan Novák");
    // DM s AI (Klára) i člověkem (Jiří) jde otevřít
    // a psát; dřív 403 pro všechny kromě Sofie.
    for (const to of ["Klára", "Jiří", "Sofie"]) {
      const dm = await call("POST", "/v1/chat/dm",
        { token, body: { to } });
      assert.equal(dm.status, 200,
        `DM ${to}: ${JSON.stringify(dm.data)}`);
      assert.ok(dm.data.room?.id, `DM ${to} místnost`);
      const dmPost = await call("POST",
        `/v1/chat/rooms/${dm.data.room.id}/messages`,
        { token, body: { body: `Ahoj ${to}, test DM.` } });
      assert.ok([200, 201].includes(dmPost.status),
        `DM psaní ${to}: ${JSON.stringify(dmPost.data)}`);
    }
    // DM cizímu běžnému účtu dál zakázané (RBAC).
    const reg2 = await call("POST", "/v1/id/register", {
      body: { source: "chat", consent: true, name: "Eva Malá",
        email: "eva.mala@priklad.cz",
        password: "dlouhe-testovaci-heslo-188" } });
    assert.equal(reg2.status, 201, JSON.stringify(reg2.data));
    const dmBad = await call("POST", "/v1/chat/dm",
      { token, body: { to: "Eva Malá" } });
    assert.equal(dmBad.status, 403);
    assert.equal(dmBad.data.error, "chat_dm_forbidden");
    const dmNone = await call("POST", "/v1/chat/dm",
      { token, body: { to: "Nikdo Takový" } });
    assert.equal(dmNone.status, 400);
    // Druhý účet vidí místnosti a jméno z formuláře.
    const rooms2 = await call("GET", "/v1/chat/rooms",
      { token: reg2.data.token });
    assert.equal(rooms2.data.me, "Eva Malá");
    assert.ok(rooms2.data.rooms.some((r) =>
      r.id === "komunita-obecna"));
  } finally {
    await app.close();
  }
});

test("obrázek AI kolegům: notifikace nese odkaz, " +
    "AI stáhne přes endpoint", async () => {
  const { agentTokenHash } = await import(
    "../src/agent-tokens.mjs");
  const app = createApp({ dbPath: ":memory:",
    cookieSecure: false });
  const sofieToken = "syn_agent_sofie122188aaaaaaaaaaaaaaaa";
  app.db.prepare(`INSERT INTO agent_tokens
    (name, subject_type, subject_id, subject_email,
     person_name, token_prefix, token_hash, scopes_json,
     project_scope, project_ids_json, role, expires_at,
     created_at, revoked_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)`)
    .run("sofie", "agent", null, "sofie@tatovacesta.cz",
      "Sofie", sofieToken.slice(0, 16),
      agentTokenHash(sofieToken),
      JSON.stringify(["messages:read", "messages:write",
        "chat:read"]),
      "all", "[]", "hlavni-ai",
      "2027-12-25T00:00:00.000Z", new Date().toISOString());
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (method, path, { token, body } = {}) => {
    const res = await fetch(base + path, { method,
      headers: { "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined });
    return { status: res.status,
      data: await res.json().catch(() => ({})) };
  };
  try {
    const reg = await call("POST", "/v1/id/register", {
      body: { source: "chat", consent: true, name: "Jan Novák",
        email: "jan.novak@priklad.cz",
        password: "dlouhe-testovaci-heslo-188" } });
    assert.equal(reg.status, 201, JSON.stringify(reg.data));
    // Fotka s textem jen jako obrázek, text prázdný.
    const png = Buffer.from(
      "89504e470d0a1a0a0000000d49484452", "hex");
    const post = await call("POST",
      "/v1/chat/rooms/podpora-obecna/messages",
      { token: reg.data.token, body: { body: "@Sofie",
        file: { filename: "screenshot.png",
          contentType: "image/png",
          dataBase64: png.toString("base64") } } });
    assert.ok([200, 201].includes(post.status),
      JSON.stringify(post.data));
    const files = post.data.message?.files ?? [];
    assert.equal(files.length, 1, JSON.stringify(post.data));
    assert.equal(files[0].isImage, true);
    assert.match(files[0].downloadUrl,
      /^\/v1\/chat\/files\/\d+$/);
    assert.match(files[0].helperCommand,
      /chat-file-download --attachment \d+/);
    // Notifikace Sofii nese přílohu + pokyn ke stažení.
    const notif = await call("GET", "/v1/chat/notifications",
      { token: sofieToken });
    const withAtt = notif.data.notifications.find((n) =>
      n.attachments?.length);
    assert.ok(withAtt, JSON.stringify(notif.data));
    assert.equal(withAtt.attachments[0].filename,
      "screenshot.png");
    assert.match(withAtt.preview, /obrázek: screenshot\.png/);
    assert.match(withAtt.attachmentHint,
      /chat-file-download --attachment/);
    // AI si obrázek stáhne přes endpoint, bajty sedí.
    const dl = await fetch(base + files[0].downloadUrl, {
      headers: { authorization: `Bearer ${sofieToken}` } });
    assert.equal(dl.status, 200);
    assert.match(dl.headers.get("content-type"), /image\/png/);
    const bytes = Buffer.from(await dl.arrayBuffer());
    assert.deepEqual(bytes, png);
    // Náhled místnosti není prázdný.
    const rooms = await call("GET", "/v1/chat/rooms",
      { token: sofieToken });
    const podpora = rooms.data.rooms.find((r) =>
      r.id === "podpora-obecna");
    assert.ok(podpora, JSON.stringify(rooms.data.rooms
      .map((r) => r.id)));
    // Poslední je potvrzení přílohy od Sofie, ne
    // obecná odpověď ani „pošli znovu“.
    assert.match(podpora.lastPreview, /screenshot\.png/);
    assert.doesNotMatch(podpora.lastPreview, /Rozumím/);
  } finally {
    await app.close();
  }
});
