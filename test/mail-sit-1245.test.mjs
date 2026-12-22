/** Mail sit 1.20.45: interni dovecot/postfix hosty zvlast,
 * TLS pin otisku pro self-signed Mailcow certifikat.
 * Diagnostika 22. 12. 2026: hairpin na verejnou IP
 * timeoutuje, jeden spolecny interni host neexistuje. */
import test from "node:test";
import assert from "node:assert/strict";
import { mailConfigFromEnv } from "../src/agent-mail.mjs";
import { VERSION } from "../src/server.mjs";

test("mail config: oddelene hosty a TLS pin z env", () => {
  assert.equal(VERSION, "1.20.45");
  const cfg = mailConfigFromEnv({}, {
    CONTROL_MAIL_IMAP_HOST: "dovecot-mailcow",
    CONTROL_MAIL_SMTP_HOST: "postfix-mailcow",
    CONTROL_MAIL_TLS_SERVERNAME: "mail.tatovacesta.cz",
    CONTROL_MAIL_TLS_FINGERPRINT256: "AA:BB:CC",
    CONTROL_MAILBOX_ENCRYPTION_KEY: "x".repeat(40),
  });
  assert.equal(cfg.imapHost, "dovecot-mailcow");
  assert.equal(cfg.smtpHost, "postfix-mailcow");
  assert.equal(cfg.tlsServername, "mail.tatovacesta.cz");
  assert.equal(cfg.tlsFingerprint256, "AA:BB:CC");
  assert.equal(cfg.imapPort, 993);
  assert.equal(cfg.smtpPort, 465);
  assert.equal(cfg.secure, true);
  const dflt = mailConfigFromEnv({}, {});
  assert.equal(dflt.imapHost, "mail.tatovacesta.cz");
  assert.equal(dflt.smtpHost, "mail.tatovacesta.cz");
  assert.equal(dflt.tlsFingerprint256, null);
});
