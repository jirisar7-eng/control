/** E-mail kolegyně přes API 1.20.42 (Jiří 22. 12. 2026
 * 22:29–22:30): Klára i Sofie jen vlastní schránka přes
 * mail:read/mail:send, heslo server drží šifrované a nikdy
 * ho nevrací. Falešný IMAP/SMTP, testovací hodnoty. */
import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";

const PW = "testovaci-heslo-mail-api";
const BOX_PW = "testovaci-heslo-schranky-123456";
const SECRET = "testovaci-klic-sifrovani-schranek-123456";

function fakeImap() {
  const state = { logins: [] };
  const server = net.createServer((socket) => {
    socket.write("* OK fake imap\r\n");
    let buf = "";
    socket.on("data", (chunk) => {
      buf += chunk.toString();
      let i;
      while ((i = buf.indexOf("\r\n")) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 2);
        const [tag, cmd, ...rest] = line.split(" ");
        if (cmd === "LOGIN") {
          state.logins.push(line);
          socket.write(`${tag} OK logged in\r\n`);
        } else if (cmd === "SELECT") {
          socket.write(`* 1 EXISTS\r\n${tag} OK selected\r\n`);
        } else if (cmd === "UID" && rest[0] === "SEARCH") {
          socket.write(`* SEARCH 11\r\n${tag} OK search\r\n`);
        } else if (cmd === "UID" && rest[0] === "FETCH" &&
            line.includes("HEADER.FIELDS")) {
          const head = "From: Sofie <sofie@tatovacesta.cz>\r\n" +
            "To: klara@tatovacesta.cz\r\n" +
            "Subject: Test\r\nDate: Tue, 22 Dec 2026 22:30:00 +0100\r\n" +
            "Message-ID: <test-1@tatovacesta.cz>\r\n\r\n";
          socket.write(`* 1 FETCH (UID 11 FLAGS (\\Seen) ` +
            `BODY[HEADER.FIELDS (FROM TO SUBJECT DATE ` +
            `MESSAGE-ID)] {${Buffer.byteLength(head)}}\r\n` +
            `${head})\r\n${tag} OK fetch\r\n`);
        } else if (cmd === "UID" && rest[0] === "FETCH") {
          const raw = "From: Sofie <sofie@tatovacesta.cz>\r\n" +
            "To: klara@tatovacesta.cz\r\nSubject: Test\r\n" +
            "Message-ID: <test-1@tatovacesta.cz>\r\n" +
            "Content-Type: text/plain; charset=utf-8\r\n\r\n" +
            "Ahoj Kláro, testovací zpráva.\r\n";
          socket.write(`* 1 FETCH (UID 11 BODY[] ` +
            `{${Buffer.byteLength(raw)}}\r\n${raw})\r\n` +
            `${tag} OK fetch\r\n`);
        } else if (cmd === "LOGOUT") {
          socket.write(`* BYE\r\n${tag} OK logout\r\n`);
          socket.end();
        } else {
          socket.write(`${tag} OK\r\n`);
        }
      }
    });
  });
  return { server, state };
}
function fakeSmtp() {
  const state = { data: [], auth: [] };
  const server = net.createServer((socket) => {
    socket.write("220 fake smtp\r\n");
    let buf = "", inData = false, data = "";
    socket.on("data", (chunk) => {
      buf += chunk.toString();
      let i;
      while ((i = buf.indexOf("\r\n")) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 2);
        if (inData) {
          if (line === ".") {
            inData = false; state.data.push(data); data = "";
            socket.write("250 queued\r\n");
          } else data += line + "\n";
          continue;
        }
        if (line.startsWith("EHLO")) socket.write("250 fake\r\n");
        else if (line === "AUTH LOGIN") socket.write("334 VXNlcm5hbWU6\r\n");
        else if (line.startsWith("MAIL FROM")) socket.write("250 ok\r\n");
        else if (line.startsWith("RCPT TO")) socket.write("250 ok\r\n");
        else if (line === "DATA") { inData = true; socket.write("354 go\r\n"); }
        else if (line === "QUIT") { socket.write("221 bye\r\n"); socket.end(); }
        else { state.auth.push(line); socket.write("334 UGFzc3dvcmQ6\r\n"); 
          if (state.auth.length % 2 === 0) socket.write("235 ok\r\n"); }
      }
    });
  });
  return { server, state };
}

test("mail API: vlastní schránka ano, cizí ne, audit bez tajemství",
  async () => {
    assert.equal(VERSION, "1.20.42");
    const imap = fakeImap(); const smtp = fakeSmtp();
    await new Promise((r) => imap.server.listen(0, "127.0.0.1", r));
    await new Promise((r) => smtp.server.listen(0, "127.0.0.1", r));
    const app = createApp({ dbPath: ":memory:",
      mailHost: "127.0.0.1", mailSecure: false,
      mailImapPort: imap.server.address().port,
      mailSmtpPort: smtp.server.address().port,
      mailboxEncryptionKey: SECRET });
    const owner = await createOrResetAdminUser(app.db,
      "majitel@tatovacesta.cz", PW, { scryptParams: { N: 4096 } });
    await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
    const base = `http://127.0.0.1:${app.server.address().port}`;
    const call = async (path, { method = "GET", body, cookie,
      csrf, bearer } = {}) => {
      const res = await fetch(`${base}${path}`, { method,
        headers: { ...(body !== undefined
            ? { "content-type": "application/json" } : {}),
          ...(cookie ? { cookie } : {}),
          ...(csrf ? { "x-csrf-token": csrf } : {}),
          ...(bearer ? { authorization: `Bearer ${bearer}` } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined });
      const text = await res.text();
      let json = null; try { json = JSON.parse(text); } catch {}
      return { status: res.status, text, json,
        headers: res.headers };
    };
    try {
      const login = await call("/v1/admin/login", { method: "POST",
        body: { email: "majitel@tatovacesta.cz", password: PW } });
      const auth = { cookie: login.headers.get("set-cookie")
        ?.split(";")[0], csrf: login.json.csrfToken };
      const mk = async (body) => {
        const r = await call("/v1/admin/agent-tokens",
          { method: "POST", ...auth, body });
        assert.equal(r.status, 201, r.text);
        return r.json;
      };
      const sofie = await mk({ subjectType: "agent",
        personName: "Sofie", role: "hlavni-ai" });
      const klara = await mk({ subjectType: "agent",
        personName: "Klára", role: "druha-kolegyne",
        subjectEmail: "klara@tatovacesta.cz" });
      const kamil = await mk({ subjectType: "agent",
        personName: "Kamil", role: "dobrovolnik-cteni",
        projectIds: ["BEZPECNE_SE_SAMEM"] });
      // Role mají mail scopes, dobrovolník ne.
      const me = await call("/v1/agent/me",
        { bearer: klara.agentTokenValue });
      assert.ok(me.json.scopes.includes("mail:read"));
      assert.ok(me.json.scopes.includes("mail:send"));

      // Provisioning: Klára sama ne, Sofie ano; heslo se
      // nikde nevrátí a v DB je jen šifrované.
      const denied = await call("/v1/agent/mail/provision", {
        method: "POST", bearer: klara.agentTokenValue,
        body: { tokenId: klara.agentToken.id,
          email: "klara@tatovacesta.cz", password: BOX_PW } });
      assert.equal(denied.status, 403, denied.text);
      for (const [tok, email, name] of [
        [klara.agentToken.id, "klara@tatovacesta.cz", "Klára"],
        [sofie.agentToken.id, "sofie@tatovacesta.cz", "Sofie"]]) {
        const ok = await call("/v1/agent/mail/provision", {
          method: "POST", bearer: sofie.agentTokenValue,
          body: { tokenId: tok, email, personName: name,
            password: BOX_PW } });
        assert.equal(ok.status, 201, ok.text);
        assert.ok(!ok.text.includes(BOX_PW));
      }
      const stored = app.db.prepare(
        "SELECT * FROM agent_mailboxes").all();
      assert.equal(stored.length, 2);
      assert.ok(!JSON.stringify(stored).includes(BOX_PW));

      // Klára čte vlastní schránku; Kamil bez scopes ne.
      const list = await call("/v1/agent/mail/messages",
        { bearer: klara.agentTokenValue });
      assert.equal(list.status, 200, list.text);
      assert.equal(list.json.mailbox, "klara@tatovacesta.cz");
      assert.equal(list.json.messages[0].subject, "Test");
      const read = await call("/v1/agent/mail/messages/11",
        { bearer: klara.agentTokenValue });
      assert.equal(read.status, 200, read.text);
      assert.ok(read.json.message.body.includes("testovací"));
      const noScope = await call("/v1/agent/mail/messages",
        { bearer: kamil.agentTokenValue });
      assert.equal(noScope.status, 403, noScope.text);

      // Odeslání a odpověď jen z vlastní schránky.
      const send = await call("/v1/agent/mail/send", {
        method: "POST", bearer: klara.agentTokenValue,
        body: { to: ["sofie@tatovacesta.cz"],
          subject: "Ahoj", body: "Test z Kláry." } });
      assert.equal(send.status, 201, send.text);
      const reply = await call(
        "/v1/agent/mail/messages/11/reply", {
          method: "POST", bearer: sofie.agentTokenValue,
          body: { body: "Odpověď Sofie." } });
      assert.equal(reply.status, 201, reply.text);
      assert.equal(smtp.state.data.length, 2);
      assert.ok(smtp.state.data[0]
        .includes("From: Klára <klara@tatovacesta.cz>"));
      assert.ok(smtp.state.data[1]
        .includes("In-Reply-To: <test-1@tatovacesta.cz>"));

      // Audit bez těla, předmětu i hesla.
      const audit = app.db.prepare(
        "SELECT detail_json FROM audit WHERE action " +
        "LIKE 'agent_mail%'").all();
      assert.ok(audit.length >= 4);
      const auditText = JSON.stringify(audit);
      assert.ok(!auditText.includes(BOX_PW));
      assert.ok(!auditText.includes("Test z Kláry"));
      assert.ok(!auditText.includes("testovací zpráva"));
    } finally {
      app.server.close(); imap.server.close(); smtp.server.close();
    }
  });
