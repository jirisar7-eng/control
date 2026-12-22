// E-mail kolegyně přes API (1.20.42, Jiří 22. 12. 2026
// 22:29–22:30): Klára i Sofie čtou a posílají poštu jen
// z vlastní schránky přes scopes mail:read/mail:send,
// bez přihlašovacích údajů. Schránka je vázaná na token
// osoby; heslo schránky server drží jen šifrované
// (AES-256-GCM, klíč jen v serverovém prostředí
// CONTROL_MAILBOX_ENCRYPTION_KEY, min. 32 znaků) a nikdy
// ho nevrací API, auditu ani logům. Provisioning smí jen
// Hlavní AI (admin:write); hodnota hesla jde jednorázově
// z trezoru portálu do tohoto uložiště přes serverový
// skript, nikdy přes chat.
import { createCipheriv, createDecipheriv, createHash,
  randomBytes } from "node:crypto";
import net from "node:net";
import tls from "node:tls";

export function ensureAgentMailTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_mailboxes (
      token_id INTEGER PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      person_name TEXT,
      password_enc TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS agent_mail_sends (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_id INTEGER NOT NULL,
      sent_at TEXT NOT NULL
    );`);
}

function mailKey(secret) {
  if (typeof secret !== "string" || secret.length < 32) return null;
  return createHash("sha256").update(secret).digest();
}
export function encryptMailboxPassword(secret, password) {
  const key = mailKey(secret);
  if (!key) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(password, "utf8"),
    cipher.final()]);
  return ["v1", iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    enc.toString("base64url")].join(".");
}
export function decryptMailboxPassword(secret, stored) {
  const key = mailKey(secret);
  if (!key || typeof stored !== "string") return null;
  const [v, iv, tag, enc] = stored.split(".");
  if (v !== "v1" || !iv || !tag || !enc) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key,
      Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(
      Buffer.from(enc, "base64url")), decipher.final()])
      .toString("utf8");
  } catch { return null; }
}

export function mailboxForToken(db, tokenId) {
  return db.prepare(
    "SELECT token_id, email, person_name, created_at, updated_at " +
    "FROM agent_mailboxes WHERE token_id = ?").get(tokenId) ?? null;
}
export function mailboxSecretForToken(db, tokenId, secret) {
  const row = db.prepare(
    "SELECT * FROM agent_mailboxes WHERE token_id = ?")
    .get(tokenId);
  if (!row) return null;
  const password = decryptMailboxPassword(secret, row.password_enc);
  return password ? { email: row.email,
    personName: row.person_name, password } : null;
}

// --- minimální IMAP/SMTP klient (Mailcow/Dovecot/Postfix) ---
function normalizeFingerprint(value) {
  return typeof value === "string"
    ? value.replace(/[^0-9a-f]/gi, "").toLowerCase() : "";
}
function connect({ host, port, secure, timeoutMs = 15000,
    tlsServername = null, tlsFingerprint256 = null }) {
  const pin = normalizeFingerprint(tlsFingerprint256);
  return new Promise((resolve, reject) => {
    // Interni Mailcow (1.20.45): dovecot/postfix jsou zvlast
    // kontejnery v mailcow siti a certifikat je self-signed
    // CN=mail.tatovacesta.cz bez SAN. Kdyz je nastaveny pin
    // otisku, retez se neoveruje, ale otisk certifikatu se
    // musi presne shodovat jeste pred odeslanim hesla.
    const socket = secure
      ? tls.connect({ host, port,
          servername: tlsServername || host,
          rejectUnauthorized: !pin })
      : net.connect({ host, port });
    let buffer = "";
    const waiters = [];
    const fail = (err) => { socket.destroy(); reject(err); };
    socket.setTimeout(timeoutMs, () =>
      fail(new Error("mail_timeout")));
    socket.on("error", fail);
    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      for (let i = waiters.length - 1; i >= 0; i--) {
        if (waiters[i].test(buffer)) {
          const w = waiters.splice(i, 1)[0];
          const out = buffer; buffer = "";
          w.resolve(out);
        }
      }
    });
    const ready = secure ? "secureConnect" : "connect";
    socket.once(ready, () => {
      if (secure && pin) {
        const cert = socket.getPeerCertificate?.() ?? {};
        if (normalizeFingerprint(cert.fingerprint256) !== pin) {
          socket.destroy();
          reject(new Error("mail_tls_fingerprint_mismatch"));
          return;
        }
      }
      resolve({
      socket,
      readUntil: (test) => new Promise((res, rej) => {
        if (test(buffer)) { const out = buffer; buffer = "";
          return res(out); }
        const w = { test, resolve: res };
        waiters.push(w);
        setTimeout(() => {
          const i = waiters.indexOf(w);
          if (i >= 0) { waiters.splice(i, 1);
            rej(new Error("mail_timeout")); }
        }, timeoutMs);
      }),
      write: (line) => socket.write(line + "\r\n"),
      close: () => socket.destroy(),
      });
    });
  });
}
const imapQuote = (s) =>
  `"${String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

async function imapSession(cfg, email, password, fn) {
  const c = await connect({ host: cfg.imapHost || cfg.host,
    port: cfg.imapPort, secure: cfg.secure,
    tlsServername: cfg.tlsServername,
    tlsFingerprint256: cfg.tlsFingerprint256 });
  let n = 0;
  const cmd = async (line) => {
    const tag = `a${++n}`;
    c.write(`${tag} ${line}`);
    const out = await c.readUntil((b) =>
      new RegExp(`^${tag} (OK|NO|BAD)`, "m").test(b));
    if (!new RegExp(`^${tag} OK`, "m").test(out)) {
      throw new Error("imap_command_failed");
    }
    return out;
  };
  try {
    await c.readUntil((b) => /^\* OK/m.test(b));
    await cmd(`LOGIN ${imapQuote(email)} ${imapQuote(password)}`);
    await cmd("SELECT INBOX");
    return await fn(cmd);
  } finally {
    try { c.write("a999 LOGOUT"); } catch { /* zavřeno */ }
    c.close();
  }
}
function parseHeaders(raw) {
  const head = raw.split(/\r?\n\r?\n/)[0] ?? "";
  const unfolded = head.replace(/\r?\n[ \t]+/g, " ");
  const get = (name) => {
    const m = unfolded.match(new RegExp(`^${name}:\\s*(.*)$`, "im"));
    return m ? decodeMimeWords(m[1].trim()) : null;
  };
  return { from: get("From"), to: get("To"),
    subject: get("Subject"), date: get("Date"),
    messageId: get("Message-ID") };
}
function decodeMimeWords(s) {
  return String(s).replace(
    /=\?([^?]+)\?([bq])\?([^?]*)\?=/gi, (_, cs, enc, data) => {
      try {
        const buf = enc.toLowerCase() === "b"
          ? Buffer.from(data, "base64")
          : Buffer.from(data.replace(/_/g, " ")
              .replace(/=([0-9a-f]{2})/gi,
                (_, h) => String.fromCharCode(parseInt(h, 16))),
              "binary");
        return buf.toString("utf8");
      } catch { return data; }
    });
}
function extractLiteral(text) {
  const m = text.match(/\{(\d+)\}\r?\n/);
  if (!m) return "";
  const start = m.index + m[0].length;
  return text.slice(start, start + Number(m[1]));
}
export async function imapList(cfg, email, password, limit) {
  return imapSession(cfg, email, password, async (cmd) => {
    const search = await cmd("UID SEARCH ALL");
    const uids = (search.match(/^\* SEARCH ([0-9 ]*)/m)?.[1] ?? "")
      .trim().split(/\s+/).filter(Boolean).map(Number);
    const picked = uids.slice(-limit).reverse();
    const messages = [];
    for (const uid of picked) {
      const out = await cmd(
        `UID FETCH ${uid} (UID FLAGS BODY.PEEK[HEADER.FIELDS ` +
        `(FROM TO SUBJECT DATE MESSAGE-ID)])`);
      const h = parseHeaders(extractLiteral(out));
      messages.push({ uid, ...h,
        seen: /\\Seen/.test(out) });
    }
    return { total: uids.length, messages };
  });
}
export async function imapRead(cfg, email, password, uid) {
  return imapSession(cfg, email, password, async (cmd) => {
    const out = await cmd(`UID FETCH ${uid} (UID BODY.PEEK[])`);
    const raw = extractLiteral(out);
    if (!raw) return null;
    const splitAt = raw.search(/\r?\n\r?\n/);
    const bodyRaw = splitAt >= 0 ? raw.slice(splitAt).trim() : "";
    let body = bodyRaw;
    if (/content-transfer-encoding:\s*base64/i.test(raw) &&
        !/multipart\//i.test(raw)) {
      try { body = Buffer.from(
        bodyRaw.replace(/\s/g, ""), "base64").toString("utf8");
      } catch { /* nech původní */ }
    }
    return { uid, ...parseHeaders(raw),
      body: body.slice(0, 100_000) };
  });
}
export async function smtpSend(cfg, email, password,
  { to, subject, body, inReplyTo = null, fromName = null }) {
  const c = await connect({ host: cfg.smtpHost || cfg.host,
    port: cfg.smtpPort, secure: cfg.secure,
    tlsServername: cfg.tlsServername,
    tlsFingerprint256: cfg.tlsFingerprint256 });
  const expect = async (codes) => {
    const out = await c.readUntil((b) =>
      new RegExp(`^(${codes.join("|")})[ ]`, "m").test(b));
    return out;
  };
  try {
    await expect([220]);
    c.write(`EHLO ${cfg.host}`); await expect([250]);
    c.write("AUTH LOGIN"); await expect([334]);
    c.write(Buffer.from(email).toString("base64"));
    await expect([334]);
    c.write(Buffer.from(password).toString("base64"));
    await expect([235]);
    c.write(`MAIL FROM:<${email}>`); await expect([250]);
    for (const rcpt of to) {
      c.write(`RCPT TO:<${rcpt}>`); await expect([250, 251]);
    }
    c.write("DATA"); await expect([354]);
    const headers = [
      `From: ${fromName ? `${fromName} <${email}>` : email}`,
      `To: ${to.join(", ")}`,
      `Subject: ${subject}`,
      `Date: ${new Date().toUTCString()}`,
      "MIME-Version: 1.0",
      'Content-Type: text/plain; charset="utf-8"',
      ...(inReplyTo ? [`In-Reply-To: ${inReplyTo}`,
        `References: ${inReplyTo}`] : []),
    ];
    const stuffed = String(body).replace(/\r?\n/g, "\r\n")
      .replace(/^\./gm, "..");
    c.socket.write(headers.join("\r\n") + "\r\n\r\n" +
      stuffed + "\r\n.\r\n");
    await expect([250]);
    c.write("QUIT");
    return { sent: true };
  } finally { c.close(); }
}
export function mailConfigFromEnv(options = {}, env = process.env) {
  const host = options.mailHost ?? env.CONTROL_MAIL_HOST ??
    "mail.tatovacesta.cz";
  const secureRaw = options.mailSecure ??
    (env.CONTROL_MAIL_TLS === undefined
      ? true : env.CONTROL_MAIL_TLS !== "false");
  // Bez TLS jen na localhost (testy), v produkci nikdy.
  const secure = secureRaw || !["127.0.0.1", "localhost"]
    .includes(host);
  return {
    host, secure,
    imapHost: options.mailImapHost ??
      env.CONTROL_MAIL_IMAP_HOST ?? host,
    smtpHost: options.mailSmtpHost ??
      env.CONTROL_MAIL_SMTP_HOST ?? host,
    tlsServername: options.mailTlsServername ??
      env.CONTROL_MAIL_TLS_SERVERNAME ?? null,
    tlsFingerprint256: options.mailTlsFingerprint256 ??
      env.CONTROL_MAIL_TLS_FINGERPRINT256 ?? null,
    imapPort: Number(options.mailImapPort ??
      env.CONTROL_MAIL_IMAP_PORT ?? 993),
    smtpPort: Number(options.mailSmtpPort ??
      env.CONTROL_MAIL_SMTP_PORT ?? 465),
    secret: options.mailboxEncryptionKey ??
      env.CONTROL_MAILBOX_ENCRYPTION_KEY ?? null,
  };
}
