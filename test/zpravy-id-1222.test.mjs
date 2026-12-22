/** Zprávy přes systém Synthesis (22. 12. 2026): adresář,
 * souhlas, blokace, broadcast, alias @tatovacesta.cz, podání,
 * přílohy s antivirem. Syntetická data. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
import { CONSENT_VERSION } from "../src/identity.mjs";
import {
  BACKUP_QUOTA_BYTES, decryptBackupArchive, emailIdentityMap,
  encryptBackupArchive, markSubmissionStatus, planBackupStorage,
  receiveAliasReply, resolveEmailOwner, submissionBackupRecord,
} from "../src/messages.mjs";

const PRODUCT = "SYNTHESIS_ID";

async function start() {
  const app = createApp({ dbPath: ":memory:" });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, bearer } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined
        ? { "content-type": "application/json" } : {}),
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* ignore */ }
  return { status: res.status, json, text };
}
async function user(app, base, email, publicName) {
  const r = await req(base, "/v1/id/register", {
    method: "POST",
    body: { email, password: "silne-testovaci-heslo-1" } });
  assert.equal(r.status, 201, r.text);
  const token = r.json.token;
  const consent = await req(base, "/v1/id/consent", {
    method: "PUT", bearer: token,
    body: { granted: true, version: CONSENT_VERSION } });
  assert.equal(consent.status, 200, consent.text);
  const profile = await req(base, "/v1/id/messages/profile", {
    method: "PUT", bearer: token,
    body: { publicName, contactConsent: true, discoverable: true } });
  assert.equal(profile.status, 200, profile.text);
  const row = app.db.prepare("SELECT id FROM synthesis_accounts WHERE email = ?").get(email);
  return { token, id: row.id, email };
}
function licence(app, accountId, entitlements) {
  app.db.prepare(
    `INSERT INTO synthesis_licences
       (id, account_id, projects_json, entitlements_json,
        issued_at, created_at)
     VALUES (?, ?, '["ALL"]', ?, ?, ?)`,
  ).run(`lic-${accountId}`, accountId,
    JSON.stringify(entitlements),
    new Date().toISOString(), new Date().toISOString());
}

test("adresář, zpráva, přečteno, blokace, nahlášení", async () => {
  const { app, base } = await start();
  try {
    const a = await user(app, base, "rodic-a@example.cz", "Rodič A");
    const b = await user(app, base, "rodic-b@example.cz", "Rodič B");
    const dir = await req(base,
      `/v1/id/messages/directory?productId=${PRODUCT}`,
      { bearer: a.token });
    assert.equal(dir.status, 200, dir.text);
    assert.equal(dir.json.contacts.length, 1);
    assert.equal(dir.json.contacts[0].publicName, "Rodič B");
    assert.ok(!dir.text.includes("rodic-b@example.cz"));
    const pseudonym = dir.json.contacts[0].pseudonym;

    const sent = await req(base, "/v1/id/messages/conversations", {
      method: "POST", bearer: a.token,
      body: { productId: PRODUCT, recipientPseudonym: pseudonym,
        body: "Dobrý den, píšu přes systém Synthesis." } });
    assert.equal(sent.status, 201, sent.text);
    const convId = sent.json.conversationId;
    const messageId = sent.json.message.id;

    const inbox = await req(base, "/v1/id/messages/conversations",
      { bearer: b.token });
    assert.equal(inbox.json.conversations[0].unread, 1);
    const read = await req(base,
      `/v1/id/messages/conversations/${convId}/read`,
      { method: "POST", bearer: b.token, body: {} });
    assert.equal(read.status, 200, read.text);
    const inbox2 = await req(base, "/v1/id/messages/conversations",
      { bearer: b.token });
    assert.equal(inbox2.json.conversations[0].unread, 0);

    const report = await req(base,
      `/v1/id/messages/${messageId}/report`,
      { method: "POST", bearer: b.token, body: { reason: "test" } });
    assert.equal(report.status, 201, report.text);

    // Blokace okamžitě zastaví další zprávy.
    const dirB = await req(base,
      `/v1/id/messages/directory?productId=${PRODUCT}`,
      { bearer: b.token });
    const block = await req(base, "/v1/id/messages/block", {
      method: "POST", bearer: b.token,
      body: { productId: PRODUCT,
        pseudonym: dirB.json.contacts[0].pseudonym } });
    assert.equal(block.status, 200, block.text);
    const reply = await req(base,
      `/v1/id/messages/conversations/${convId}/messages`,
      { method: "POST", bearer: a.token, body: { body: "Ještě jednou" } });
    assert.equal(reply.status, 403);
    assert.equal(reply.json.error, "blocked");
    // Audit bez obsahu zprávy.
    const audit = app.db.prepare(
      "SELECT detail_json FROM audit WHERE action LIKE 'message%'",
    ).all().map((r) => r.detail_json).join(" ");
    assert.ok(!audit.includes("píšu přes systém"));
  } finally { app.server.close(); }
});

test("broadcast jen s oprávněním, příjemci tým/dobrovolníci", async () => {
  const { app, base } = await start();
  try {
    const lead = await user(app, base, "vedouci@example.cz", "Vedoucí");
    const vol = await user(app, base, "dobrovolnik@example.cz", "Dobrovolník");
    await user(app, base, "rodic-c@example.cz", "Rodič C");
    licence(app, vol.id, ["volunteer"]);
    const denied = await req(base, "/v1/id/messages/conversations", {
      method: "POST", bearer: lead.token,
      body: { productId: PRODUCT, broadcast: true, body: "Týme" } });
    assert.equal(denied.status, 403);
    licence(app, lead.id, ["team:member", "messages:broadcast"]);
    const sent = await req(base, "/v1/id/messages/conversations", {
      method: "POST", bearer: lead.token,
      body: { productId: PRODUCT, broadcast: true,
        body: "Schůzka týmu zítra." } });
    assert.equal(sent.status, 201, sent.text);
    assert.equal(sent.json.recipients, 1);
  } finally { app.server.close(); }
});

test("alias a podání: ověření, náhled, patička, doručenka, odpověď", async () => {
  const { app, base } = await start();
  try {
    const parent = await user(app, base, "trapny.email123@example.cz",
      "Rodič");
    const denied = await req(base, "/v1/id/mail-alias", {
      method: "POST", bearer: parent.token,
      body: { localPart: "j.novak" } });
    assert.equal(denied.status, 403);
    assert.equal(denied.json.error, "verification_level_required");
    app.db.prepare(
      "UPDATE synthesis_accounts SET verification_level = 2 WHERE id = ?",
    ).run(parent.id);
    const alias = await req(base, "/v1/id/mail-alias", {
      method: "POST", bearer: parent.token,
      body: { localPart: "j.novak" } });
    assert.equal(alias.status, 201, alias.text);
    assert.equal(alias.json.alias, "j.novak@tatovacesta.cz");

    const noPreview = await req(base, "/v1/id/submissions", {
      method: "POST", bearer: parent.token,
      body: { alias: alias.json.alias,
        recipient: "podatelna@urad.example.cz",
        subject: "Podání", body: "Dobrý den." } });
    assert.equal(noPreview.status, 400);

    const pdf = Buffer.from("%PDF-1.4 synteticky dokument");
    const sent = await req(base, "/v1/id/submissions", {
      method: "POST", bearer: parent.token,
      body: { alias: alias.json.alias,
        recipient: "podatelna@urad.example.cz",
        subject: "Podání ve věci péče",
        body: "Dobrý den, podávám návrh.",
        previewConfirmed: true,
        attachments: [{ name: "navrh.pdf",
          type: "application/pdf",
          contentBase64: pdf.toString("base64") }] } });
    assert.equal(sent.status, 201, sent.text);
    assert.equal(sent.json.status, "queued");

    const list = await req(base, "/v1/id/submissions",
      { bearer: parent.token });
    assert.equal(list.json.submissions[0].alias,
      "j.novak@tatovacesta.cz");
    assert.equal(list.json.submissions[0].attachments[0].scanStatus,
      "clean");
    assert.ok(!list.text.includes("trapny.email123"));
    const stored = app.db.prepare(
      "SELECT body FROM synthesis_submissions WHERE id = ?",
    ).get(sent.json.submissionId);
    assert.ok(stored.body.includes("Za obsah této zprávy odpovídá"));
    assert.ok(!stored.body.includes("trapny.email123"));

    const now = new Date().toISOString();
    assert.equal(markSubmissionStatus(app.db,
      sent.json.submissionId, "delivered", now).ok, true);
    const reply = receiveAliasReply(app.db, {
      alias: "j.novak@tatovacesta.cz",
      subject: "Re: Podání ve věci péče",
      body: "Vaše podání jsme přijali." }, now);
    assert.equal(reply.ok, true);
    const conv = await req(base,
      `/v1/id/messages/conversations/${sent.json.conversationId}`,
      { bearer: parent.token });
    assert.ok(conv.text.includes("Vaše podání jsme přijali"));
  } finally { app.server.close(); }
});

test("přílohy: antivirus, skutečný typ, limity", async () => {
  const { app, base } = await start();
  try {
    const parent = await user(app, base, "rodic-d@example.cz", "Rodič D");
    app.db.prepare(
      "UPDATE synthesis_accounts SET verification_level = 3 WHERE id = ?",
    ).run(parent.id);
    const alias = await req(base, "/v1/id/mail-alias", {
      method: "POST", bearer: parent.token,
      body: { localPart: "rodic.d" } });
    assert.equal(alias.status, 201, alias.text);
    const submit = (attachments) => req(base, "/v1/id/submissions", {
      method: "POST", bearer: parent.token,
      body: { alias: alias.json.alias,
        recipient: "skola@example.cz", subject: "Příloha",
        body: "V příloze.", previewConfirmed: true, attachments } });

    const eicar = "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR" +
      "-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";
    const infected = await submit([{ name: "test.txt",
      type: "text/plain",
      contentBase64: Buffer.from(eicar).toString("base64") }]);
    assert.equal(infected.status, 422, infected.text);
    assert.equal(infected.json.error, "attachment_infected");

    const mismatch = await submit([{ name: "falesny.pdf",
      type: "application/pdf",
      contentBase64: Buffer.from("tohle neni pdf").toString("base64") }]);
    assert.equal(mismatch.status, 422, mismatch.text);
    assert.equal(mismatch.json.error, "attachment_type_mismatch");

    const exe = await submit([{ name: "program.exe",
      type: "application/pdf",
      contentBase64: Buffer.from("%PDF-1.4 x").toString("base64") }]);
    assert.equal(exe.status, 400, exe.text);

    const scans = app.db.prepare(
      "SELECT result, sha256 FROM synthesis_attachment_scans",
    ).all();
    assert.ok(scans.some((s) => s.result === "infected"));
    assert.ok(scans.every((s) => s.sha256.length === 64));
  } finally { app.server.close(); }
});

test("každý e-mail propojený s ID a obě JSON zálohy", async () => {
  const { app, base } = await start();
  try {
    const parent = await user(app, base, "osobni@example.cz", "Rodič");
    app.db.prepare(
      "UPDATE synthesis_accounts SET verification_level = 2 WHERE id = ?",
    ).run(parent.id);
    const alias = await req(base, "/v1/id/mail-alias", {
      method: "POST", bearer: parent.token,
      body: { localPart: "rodic.projekt", kind: "project" } });
    assert.equal(alias.status, 201, alias.text);
    const map = emailIdentityMap(app.db, parent.id);
    assert.ok(map.some((e) => e.email === "osobni@example.cz" &&
      e.kind === "primary"));
    assert.ok(map.some((e) =>
      e.email === "rodic.projekt@tatovacesta.cz" &&
      e.kind === "project"));
    assert.equal(resolveEmailOwner(app.db,
      "rodic.projekt@tatovacesta.cz").accountId, parent.id);
    assert.equal(resolveEmailOwner(app.db,
      "neznamy@example.cz").accountId, null);

    const sent = await req(base, "/v1/id/submissions", {
      method: "POST", bearer: parent.token,
      body: { alias: alias.json.alias,
        recipient: "urad@example.cz", subject: "Záloha",
        body: "Text podání.", previewConfirmed: true } });
    assert.equal(sent.status, 201, sent.text);
    const backup = submissionBackupRecord(app.db,
      sent.json.submissionId);
    assert.equal(backup.kind, "sent-email");
    assert.equal(backup.senderAccountId, parent.id);
    assert.equal(backup.checksum.length, 64);
    const stored = app.db.prepare(
      `SELECT backup_json, backup_checksum
         FROM synthesis_submissions WHERE id = ?`,
    ).get(sent.json.submissionId);
    assert.equal(stored.backup_checksum, backup.checksum);
    assert.ok(stored.backup_json.includes("sent-email"));

    const accountBackup = await req(base, "/v1/id/backup",
      { bearer: parent.token });
    assert.equal(accountBackup.status, 200, accountBackup.text);
    assert.equal(accountBackup.json.backup.kind, "account");
    assert.ok(accountBackup.json.backup.emails.length >= 2);
    assert.ok(!accountBackup.text.includes("password"));
    assert.ok(!accountBackup.text.includes("token"));
  } finally { app.server.close(); }
});

test("úložiště záloh: kvóta MinIO, FTP jen šifrovaný archiv", () => {
  assert.equal(planBackupStorage({ usedBytes: 0,
    backupBytes: 1024 }).target, "minio");
  assert.equal(planBackupStorage({
    usedBytes: BACKUP_QUOTA_BYTES, backupBytes: 1 }).target,
    "ftp-encrypted-archive");
  const key = Buffer.alloc(32, 7);
  const record = { kind: "sent-email", subject: "Syntetické" };
  const encrypted = encryptBackupArchive(record, key);
  assert.equal(encrypted.ok, true);
  assert.ok(!JSON.stringify(encrypted.archive)
    .includes("Syntetické"));
  const decrypted = decryptBackupArchive(encrypted.archive, key);
  assert.equal(decrypted.ok, true);
  assert.equal(decrypted.record.subject, "Syntetické");
  const tampered = { ...encrypted.archive,
    ciphertext: Buffer.from("poskozene").toString("base64") };
  assert.equal(decryptBackupArchive(tampered, key).ok, false);
});
