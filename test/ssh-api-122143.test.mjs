// SSH/API dostavba Cockpitu 1.22.143 (audit):
// souborové chunk akce se SHA v povolených
// kořenech, ruční rollback, SSH/fail2ban, helper
// cockpit-*, OpenAPI, UI Soubory/SSH a destruktivní
// potvrzení opsáním cíle.
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { VERSION } from "../src/server.mjs";
import { CHANGELOG } from "../src/help.mjs";
import { OPENAPI_ROUTES } from "../src/openapi.mjs";
import { COCKPIT_HTML } from "../src/cockpit-page.mjs";
import { CTRL_UI_ITEMS } from "../src/ctrl-ui-registry.mjs";
import { COCKPIT_ACTIONS, COCKPIT_SECTIONS,
  createCockpitAction, getCockpitAction,
  validateCockpitPath, validateSshPublicKey }
  from "../src/cockpit-most.mjs";
import { executeCockpitAction }
  from "../scripts/cockpit-akce.mjs";

const sha = (b) => createHash("sha256").update(b).digest("hex");
const root = path.dirname(fileURLToPath(import.meta.url));
const NOW = "2026-12-30T18:00:00.000Z";
const keyBlob = Buffer.alloc(51, 7).toString("base64");
const PUBKEY = `ssh-ed25519 ${keyBlob} test@synthesis`;

test("verze, registr, OpenAPI a UI 1.22.143", () => {
  assert.equal(VERSION, "1.22.165");
  assert.equal(CHANGELOG[0].version, "1.22.165");
  assert.equal(CHANGELOG[1].version, "1.22.158");
  for (const id of ["CTRL-UI-7046", "CTRL-UI-7047",
      "CTRL-UI-7044", "CTRL-UI-7045"]) {
    assert.ok(CTRL_UI_ITEMS.some((i) => i.id === id), id);
  }
  const paths = OPENAPI_ROUTES.map(
    (r) => `${r.method} ${r.path}`);
  for (const p of ["get /v1/admin/cockpit",
      "get /v1/agent/admin/cockpit/sekce/{section}",
      "get /v1/admin/cockpit/akce/{id}",
      "post /v1/admin/cockpit/akce",
      "post /v1/agent/admin/cockpit/akce",
      "post /v1/agent/admin/cockpit/snapshot"]) {
    assert.ok(paths.includes(p), p);
  }
  assert.match(COCKPIT_HTML, /"soubory","Soubory"/);
  assert.match(COCKPIT_HTML, /"ssh","SSH"/);
  assert.match(COCKPIT_HTML, /confirmTarget/);
  assert.match(COCKPIT_HTML, /opiš cíl přesně/);
  assert.match(COCKPIT_HTML, /file-write/);
  assert.match(COCKPIT_HTML, /ssh-config-set/);
  assert.match(COCKPIT_HTML, /deploy-rollback/);
  assert.ok(COCKPIT_SECTIONS.some((s) => s.id === "soubory"));
  assert.ok(COCKPIT_SECTIONS.some((s) => s.id === "ssh"));
  for (const kind of ["file-list", "file-stat", "file-read",
      "file-write", "file-delete", "rollback-list",
      "deploy-rollback", "ssh-status", "ssh-sessions",
      "ssh-session-kill", "ssh-keys-list", "ssh-key-add",
      "ssh-key-remove", "ssh-config-get", "ssh-config-set",
      "fail2ban-status", "fail2ban-ban", "fail2ban-unban",
      "fail2ban-set"]) {
    assert.ok(COCKPIT_ACTIONS[kind], kind);
  }
});

test("server: validace akcí a opsání cíle", () => {
  const db = new DatabaseSync(":memory:");
  const mk = (body) => createCockpitAction(
    db, { reason: "test", ...body }, "sofie", NOW);
  const data = Buffer.from("ahoj chunk");
  const okWrite = mk({ kind: "file-write",
    target: "/home/sofie/poznamka.txt",
    params: { offset: 0, mode: "truncate", final: true,
      dataBase64: data.toString("base64"),
      sha256: sha(data), expectedFileSha256: sha(data),
      nadbytecne: "zahodit" } });
  assert.ok(okWrite.action, JSON.stringify(okWrite));
  assert.equal(getCockpitAction(db, okWrite.action.id)
    .params.nadbytecne, undefined);
  // Špatná SHA chunku, citlivá cesta, mimo kořen,
  // zápis do /etc.
  assert.equal(mk({ kind: "file-write",
    target: "/home/sofie/x.txt",
    params: { dataBase64: data.toString("base64"),
      sha256: sha(Buffer.from("jine")) } }).error,
    "invalid_cockpit_action");
  for (const target of ["/home/sofie/.env",
      "/home/sofie/.ssh/id_ed25519", "/root/x.txt",
      "/home/../etc/passwd", "/etc/ssh/sshd_config"]) {
    assert.equal(mk({ kind: "file-write", target,
      params: { dataBase64: data.toString("base64"),
        sha256: sha(data) } }).error,
      "invalid_cockpit_action", target);
  }
  assert.equal(validateCockpitPath("/etc/hosts"), "/etc/hosts");
  assert.equal(validateCockpitPath("/etc/hosts", true), null);
  // Mazání: confirm:true nestačí, cíl se opisuje.
  assert.equal(mk({ kind: "file-delete",
    target: "/home/sofie/x.txt", confirm: true }).error,
    "cockpit_confirm_required");
  assert.equal(mk({ kind: "file-delete",
    target: "/home/sofie/x.txt", confirm: true,
    confirmTarget: "/home/sofie/jiny.txt" }).error,
    "cockpit_confirm_required");
  assert.ok(mk({ kind: "file-delete",
    target: "/home/sofie/x.txt", confirm: true,
    confirmTarget: "/home/sofie/x.txt" }).action);
  // Akce bez cíle opisuje název akce.
  assert.equal(mk({ kind: "host-reboot",
    confirm: true }).error, "cockpit_confirm_required");
  assert.ok(mk({ kind: "host-reboot", confirm: true,
    confirmTarget: "host-reboot" }).action);
  // SSH klíč a odebrání opsáním otisku.
  const parsed = validateSshPublicKey(PUBKEY);
  assert.ok(parsed.fingerprint.startsWith("SHA256:"));
  assert.equal(validateSshPublicKey(
    "-----BEGIN OPENSSH PRIVATE KEY-----"), null);
  const add = mk({ kind: "ssh-key-add", target: "sofie",
    params: { publicKey: PUBKEY } });
  assert.ok(add.action);
  assert.equal(JSON.parse(add.action.params_json)
    .fingerprint, parsed.fingerprint);
  assert.equal(mk({ kind: "ssh-key-remove", target: "sofie",
    params: { fingerprint: parsed.fingerprint },
    confirm: true, confirmTarget: "sofie" }).error,
    "cockpit_confirm_required");
  assert.ok(mk({ kind: "ssh-key-remove", target: "sofie",
    params: { fingerprint: parsed.fingerprint },
    confirm: true,
    confirmTarget: parsed.fingerprint }).action);
  // sshd parametry jen whitelist, opsání sshd.
  assert.equal(mk({ kind: "ssh-config-set", target: "sshd",
    params: { key: "allowusers", value: "sofie" },
    confirm: true, confirmTarget: "sshd" }).error,
    "invalid_cockpit_action");
  assert.ok(mk({ kind: "ssh-config-set", target: "sshd",
    params: { key: "passwordauthentication",
      value: "no" },
    confirm: true, confirmTarget: "sshd" }).action);
  // Rollback jen název zálohy, fail2ban jen platná IP.
  assert.equal(mk({ kind: "deploy-rollback",
    target: "../../etc", confirm: true,
    confirmTarget: "../../etc" }).error,
    "invalid_cockpit_action");
  assert.ok(mk({ kind: "deploy-rollback",
    target: "zaloha-autonomni-2026-12-30",
    confirm: true,
    confirmTarget: "zaloha-autonomni-2026-12-30" }).action);
  assert.equal(mk({ kind: "fail2ban-ban",
    target: "999.1.1.1", confirm: true,
    confirmTarget: "999.1.1.1" }).error,
    "invalid_cockpit_action");
  assert.ok(mk({ kind: "fail2ban-ban", target: "203.0.113.7",
    params: { jail: "sshd" }, confirm: true,
    confirmTarget: "203.0.113.7" }).action);
});

test("hostitel: souborové chunky, SHA a kořeny", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cockpit-"));
  const opts = { readRoots: [tmp], writeRoots: [tmp] };
  const file = path.join(tmp, "data.bin");
  const whole = Buffer.alloc(5000, 3);
  let offset = 0;
  for (let i = 0; offset < whole.length; i++) {
    const chunk = whole.subarray(offset, offset + 2048);
    const last = offset + chunk.length >= whole.length;
    const r = await executeCockpitAction({
      kind: "file-write", target: file,
      params: { offset: i === 0 ? 0 : offset,
        mode: i === 0 ? "truncate" : "pwrite",
        dataBase64: chunk.toString("base64"),
        sha256: sha(chunk), final: last,
        expectedFileSha256: last ? sha(whole) : undefined },
    }, opts);
    assert.equal(r.ok, true, r.out);
    offset += chunk.length;
  }
  assert.equal(sha(fs.readFileSync(file)), sha(whole));
  const read = JSON.parse((await executeCockpitAction({
    kind: "file-read", target: file,
    params: { offset: 4096, length: 2048 } }, opts)).out);
  assert.equal(read.length, 904);
  assert.equal(read.eof, true);
  assert.equal(read.sha256, sha(whole.subarray(4096)));
  const stat = JSON.parse((await executeCockpitAction({
    kind: "file-stat", target: file, params: {} },
    opts)).out);
  assert.equal(stat.sha256, sha(whole));
  fs.writeFileSync(path.join(tmp, ".env"), "TAJNE=1");
  const list = JSON.parse((await executeCockpitAction({
    kind: "file-list", target: tmp, params: {} },
    opts)).out);
  assert.equal(list.omittedSensitive, 1);
  assert.ok(!list.entries.some((e) => e.name === ".env"));
  // Symlink ven z kořene a citlivý soubor odmítnout.
  const outside = fs.mkdtempSync(
    path.join(os.tmpdir(), "cockpit-out-"));
  fs.writeFileSync(path.join(outside, "x.txt"), "venku");
  fs.symlinkSync(path.join(outside, "x.txt"),
    path.join(tmp, "odkaz.txt"));
  assert.equal((await executeCockpitAction({
    kind: "file-read", target: path.join(tmp, "odkaz.txt"),
    params: {} }, opts)).ok, false);
  assert.equal((await executeCockpitAction({
    kind: "file-read", target: path.join(tmp, ".env"),
    params: {} }, opts)).ok, false);
  // Mazání s nesedící SHA nemaže, se sedící ano.
  assert.equal((await executeCockpitAction({
    kind: "file-delete", target: file,
    params: { expectedSha256: sha(Buffer.from("x")) } },
    opts)).ok, false);
  assert.ok(fs.existsSync(file));
  assert.equal((await executeCockpitAction({
    kind: "file-delete", target: file,
    params: { expectedSha256: sha(whole) } },
    opts)).ok, true);
  assert.ok(!fs.existsSync(file));
});

test("hostitel: ruční rollback a návrat při health", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rb-"));
  const backup = path.join(tmp,
    "zaloha-autonomni-2026-12-30");
  fs.mkdirSync(backup);
  fs.writeFileSync(path.join(tmp, "docker-compose.yml"),
    "services:\n  synthesis-control:\n" +
    "    image: synthesis-control:1.22.143\n");
  fs.writeFileSync(path.join(backup, "docker-compose.yml"),
    "services:\n  synthesis-control:\n" +
    "    image: synthesis-control:1.22.142\n");
  fs.writeFileSync(path.join(backup, "meta.json"),
    JSON.stringify({ previousImage:
      "synthesis-control:1.22.142", version: "1.22.143" }));
  const runner = () => ({ ok: true, out: "up" });
  const list = JSON.parse((await executeCockpitAction(
    { kind: "rollback-list", target: "-", params: {} },
    { composeDir: tmp, runner })).out);
  assert.equal(list.currentImage,
    "synthesis-control:1.22.143");
  assert.equal(list.backups[0].previousImage,
    "synthesis-control:1.22.142");
  const okHealth = async () => ({ ok: true,
    json: async () => ({ ok: true, version: "1.22.142" }) });
  const done = await executeCockpitAction(
    { kind: "deploy-rollback",
      target: "zaloha-autonomni-2026-12-30", params: {} },
    { composeDir: tmp, runner, fetchHealth: okHealth,
      healthAttempts: 1 });
  assert.equal(done.ok, true, done.out);
  assert.match(fs.readFileSync(
    path.join(tmp, "docker-compose.yml"), "utf8"),
    /1\.22\.142/);
  assert.ok(fs.readdirSync(tmp).some((n) =>
    n.startsWith("zaloha-rollback-rucni-")));
  // Nezdravý health vrátí původní compose.
  const bad = await executeCockpitAction(
    { kind: "deploy-rollback",
      target: "zaloha-autonomni-2026-12-30", params: {} },
    { composeDir: tmp, runner, healthAttempts: 1,
      fetchHealth: async () => ({ ok: false,
        json: async () => ({ ok: false }) }) });
  assert.equal(bad.ok, false);
  assert.match(fs.readFileSync(
    path.join(tmp, "docker-compose.yml"), "utf8"),
    /1\.22\.142/);
});

test("hostitel: SSH klíče, sshd parametr, fail2ban, relace",
  async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ssh-"));
    const home = path.join(tmp, "sofie");
    fs.mkdirSync(home, { recursive: true });
    const configDir = path.join(tmp, "etc-ssh");
    fs.mkdirSync(configDir, { recursive: true });
    fs.writeFileSync(path.join(configDir, "sshd_config"),
      "Port 22\n");
    // Fake runner: sshd -T čte řízený drop-in.
    const runner = (cmd, args) => {
      if (cmd.endsWith("sshd") && args[0] === "-t") {
        return { ok: true, out: "" };
      }
      if (cmd.endsWith("sshd") && args[0] === "-T") {
        let value = "yes";
        try {
          const managed = fs.readFileSync(path.join(
            configDir, "sshd_config.d",
            "99-synthesis-control.conf"), "utf8");
          value = managed.match(
            /passwordauthentication (\w+)/)?.[1] ?? value;
        } catch { /* bez drop-inu */ }
        return { ok: true, out:
          `port 22\npasswordauthentication ${value}\n` };
      }
      if (cmd === "systemctl") {
        return { ok: true, out: args[0] === "cat"
          ? "unit" : "active" };
      }
      if (cmd === "fail2ban-client") {
        if (args[0] === "status" && args.length === 1) {
          return { ok: true, out: "Jail list:\tsshd" };
        }
        if (args[0] === "status") {
          return { ok: true, out:
            "Banned IP list:\t203.0.113.7" };
        }
        if (args[0] === "get") return { ok: true, out: "5" };
        return { ok: true, out: "1" };
      }
      return { ok: true, out: "" };
    };
    const opts = { runner, sshdConfigDir: configDir,
      homeFor: () => home };
    const add = JSON.parse((await executeCockpitAction(
      { kind: "ssh-key-add", target: "sofie",
        params: { publicKey: PUBKEY } }, opts)).out);
    assert.equal(add.added, true);
    const again = JSON.parse((await executeCockpitAction(
      { kind: "ssh-key-add", target: "sofie",
        params: { publicKey: PUBKEY } }, opts)).out);
    assert.equal(again.added, false);
    const keys = JSON.parse((await executeCockpitAction(
      { kind: "ssh-keys-list", target: "sofie",
        params: {} }, opts)).out);
    assert.equal(keys.keys.length, 1);
    assert.equal(keys.keys[0].fingerprint, add.fingerprint);
    assert.equal(keys.keys[0].key, undefined);
    const removed = JSON.parse((await executeCockpitAction(
      { kind: "ssh-key-remove", target: "sofie",
        params: { fingerprint: add.fingerprint } },
      opts)).out);
    assert.equal(removed.removed, true);
    assert.ok(removed.backup);
    const set = JSON.parse((await executeCockpitAction(
      { kind: "ssh-config-set", target: "sshd",
        params: { key: "passwordauthentication",
          value: "no" } }, opts)).out);
    assert.equal(set.effective, "no");
    const status = JSON.parse((await executeCockpitAction(
      { kind: "fail2ban-status", target: "-",
        params: { jail: "sshd" } }, opts)).out);
    assert.deepEqual(status.banned, ["203.0.113.7"]);
    assert.equal(status.params.maxretry, "5");
    const ban = JSON.parse((await executeCockpitAction(
      { kind: "fail2ban-ban", target: "203.0.113.9",
        params: { jail: "sshd" } }, opts)).out);
    assert.equal(ban.action, "banip");
    // Relace: jen sshd: uzivatel@..., listener nikdy.
    const proc = path.join(tmp, "proc");
    fs.mkdirSync(path.join(proc, "123"), { recursive: true });
    fs.mkdirSync(path.join(proc, "124"), { recursive: true });
    fs.writeFileSync(path.join(proc, "123", "cmdline"),
      "sshd: sofie@pts/0\0");
    fs.writeFileSync(path.join(proc, "124", "cmdline"),
      "sshd: /usr/sbin/sshd -D\0");
    const killed = [];
    const killOpts = { ...opts, procDir: proc,
      kill: (pid) => killed.push(pid) };
    assert.equal((await executeCockpitAction(
      { kind: "ssh-session-kill", target: "123",
        params: {} }, killOpts)).ok, true);
    assert.deepEqual(killed, [123]);
    assert.equal((await executeCockpitAction(
      { kind: "ssh-session-kill", target: "124",
        params: {} }, killOpts)).ok, false);
  });

test("helper cockpit-* dry-run a opsání cíle", () => {
  const helper = path.join(root, "..", "helper", "control.py");
  const run = (args) => execFileSync("python3",
    [helper, ...args], { encoding: "utf8" });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hlp-"));
  const local = path.join(tmp, "soubor.txt");
  fs.writeFileSync(local, Buffer.alloc(5000, 5));
  const write = JSON.parse(run(["cockpit-file-write",
    "--path", "/home/sofie/soubor.txt", "--file", local,
    "--reason", "test", "--dry-run"]));
  assert.equal(write.actions, 3);
  assert.equal(write.payloads[0].params.mode, "truncate");
  assert.equal(write.payloads[2].params.final, true);
  assert.equal(write.payloads[2].params
    .expectedFileSha256, sha(Buffer.alloc(5000, 5)));
  const set = JSON.parse(run(["cockpit-ssh-config-set",
    "--key", "passwordauthentication", "--value", "no",
    "--reason", "test", "--yes",
    "--confirm-target", "sshd", "--dry-run"]));
  assert.equal(set.payloads[0].kind, "ssh-config-set");
  assert.equal(set.payloads[0].confirmTarget, "sshd");
  assert.throws(() => run(["cockpit-file-delete",
    "--path", "/home/sofie/x.txt", "--reason", "test",
    "--yes", "--dry-run"]), /confirm-target/);
  const section = JSON.parse(run(["cockpit-section",
    "--section", "ssh", "--dry-run"]));
  assert.match(section.url, /cockpit\/sekce\/ssh/);
});
