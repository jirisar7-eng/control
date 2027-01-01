// Publisher pro SYNTHESIS CMS 1.22.142.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { DatabaseSync } from "node:sqlite";
import { createApp, VERSION } from "../src/server.mjs";
import { agentTokenHash } from "../src/agent-tokens.mjs";
import { openApiDocument } from "../src/openapi.mjs";
import { CTRL_UI_ITEMS } from "../src/ctrl-ui-registry.mjs";
import { createPushJob, executePushJob, requeuePushJob,
  publisherActorFromToken, listPublisherProjects,
  containsHardSecret }
  from "../src/publisher.mjs";

const NOW = new Date().toISOString();
const FUTURE = "2027-12-25T00:00:00.000Z";

function tar(entries) {
  const blocks = [];
  for (const [name, content] of entries) {
    const data = Buffer.from(content);
    const head = Buffer.alloc(512);
    head.write(name, 0, 100);
    head.write("0000644\0", 100, 8);
    head.write(data.length.toString(8).padStart(11, "0") + "\0", 124, 12);
    head.write("00000000000\0", 136, 12);
    head.write("        ", 148, 8);
    head[156] = 48;
    head.write("ustar\0", 257, 6);
    let sum = 0; for (const b of head) sum += b;
    head.write(sum.toString(8).padStart(6, "0") + "\0 ", 148, 8);
    blocks.push(head, data);
    const pad = (512 - (data.length % 512)) % 512;
    if (pad) blocks.push(Buffer.alloc(pad));
  }
  blocks.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(blocks));
}

test("publisher cms 1.22.142", async () => {
  assert.equal(VERSION, "1.22.165");
  assert.equal(containsHardSecret("password:'demo'"), false);
  assert.equal(containsHardSecret("ghp_"+"a".repeat(30)), true);
  const api = openApiDocument(VERSION).paths;
  for (const p of ["/v1/agent/publisher-queue",
    "/v1/agent/publisher-queue/{id}/vykonat",
    "/v1/agent/publisher-queue/{id}/artefakt",
    "/v1/agent/publisher-queue/{id}/znovu"])
    assert.ok(api[p], p);
  for (let i = 7038; i <= 7041; i++)
    assert.ok(CTRL_UI_ITEMS.some((x) => x.id === `CTRL-UI-${i}`), i);
  const helper = readFileSync(new URL("../helper/control.py",
    import.meta.url), "utf8");
  assert.match(helper, /helper-version: 1\.9\.27/);
  for (const c of ["publisher-create", "publisher-execute",
    "publisher-requeue"]) assert.ok(helper.includes(c), c);
  assert.equal(publisherActorFromToken({ name: "sofie" }), "sofie");
  assert.equal(publisherActorFromToken(
    { name: "x", role: "hostitel-nasazovac" }), "hostitel");
  assert.equal(publisherActorFromToken({ name: "cizi" }), null);

  // Executor s falešným GitHubem: žádný force, zpětné čtení.
  const db = new DatabaseSync(":memory:");
  const cms = listPublisherProjects(db)
    .find((p) => p.id === "SYNTHESIS_CMS");
  assert.equal(cms.owner, "jirisar7-eng");
  assert.equal(cms.repo, "synthesis-cms");
  const artifact = tar([["14-ci-a-nasazeni/vlna.sh", "echo ok\n"]]);
  const sha = createHash("sha256").update(artifact).digest("hex");
  const created = createPushJob(db, {
    project: "SYNTHESIS_CMS", branch: "main",
    commitMessage: "CMS vlna test publisher",
    files: ["14-ci-a-nasazeni/vlna.sh"],
    artifact: "cms-vlna.tar.gz", sha256: sha,
    testEvidence: "PASS test" }, "sofie", NOW);
  assert.ok(created.job, JSON.stringify(created));
  const calls = [];
  let head = "a".repeat(40);
  const fetchImpl = async (url, opts = {}) => {
    calls.push([url, opts.method ?? "GET", opts.body ?? ""]);
    const json = (status, data) => ({ status,
      json: async () => data });
    if (url.endsWith("/git/ref/heads/main") &&
        (opts.method ?? "GET") === "GET")
      return json(200, { object: { sha: head } });
    if (url.includes("/git/commits/") && !opts.method)
      return json(200, { tree: { sha: "b".repeat(40) } });
    if (url.endsWith("/git/blobs"))
      return json(201, { sha: "c".repeat(40) });
    if (url.endsWith("/git/trees"))
      return json(201, { sha: "d".repeat(40) });
    if (url.endsWith("/git/commits") && opts.method === "POST")
      return json(201, { sha: "e".repeat(40) });
    if (url.endsWith("/git/refs/heads/main") &&
        opts.method === "PATCH") {
      assert.equal(JSON.parse(opts.body).force, false);
      head = "e".repeat(40);
      return json(200, {});
    }
    return json(404, {});
  };
  const done = await executePushJob(db, created.job.id,
    "sofie", NOW, { fetchArtifact: async () => artifact,
      githubTokens: ["test-token"], fetchImpl });
  assert.equal(done.commitSha, "e".repeat(40),
    JSON.stringify(done));
  assert.equal(done.job.state, "hotovo");
  // Hotový job nejde znovu zařadit.
  assert.equal(requeuePushJob(db, created.job.id, "sofie",
    NOW).status, 409);

  // Agentní založení přes HTTP: aktér z tokenu, podvrh
  // v těle se ignoruje, Tomáš na main odmítnut bránou.
  const app = createApp({ dbPath: ":memory:",
    cookieSecure: false });
  const tok = app.db.prepare(`INSERT INTO agent_tokens
    (name, subject_type, subject_id, subject_email,
     person_name, token_prefix, token_hash, scopes_json,
     project_scope, project_ids_json, role, expires_at,
     created_at, revoked_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)`);
  const add = (name, value, role) => tok.run(name, "agent",
    null, `${name}@tatovacesta.cz`, name, value.slice(0, 16),
    agentTokenHash(value),
    JSON.stringify(["control:read", "admin:write"]),
    "all", "[]", role, FUTURE, NOW);
  const SOFIE = "syn_agent_sofie122139aaaaaaaaaaaaaaaa";
  const TOMAS = "syn_agent_tomas122139aaaaaaaaaaaaaaaa";
  add("sofie", SOFIE, "hlavni-ai");
  add("tomas", TOMAS, "tester-zarizeni");
  const srv = app.server ?? app;
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    const body = { project: "SYNTHESIS_CMS", branch: "main",
      commitMessage: "CMS publisher agentni zalozeni",
      files: ["14-ci-a-nasazeni/vlna.sh"],
      artifact: "cms-vlna.tar.gz", sha256: sha,
      testEvidence: "PASS test", actor: "tomas" };
    const r1 = await fetch(`${base}/v1/agent/publisher-queue`, {
      method: "POST",
      headers: { authorization: `Bearer ${SOFIE}`,
        "content-type": "application/json" },
      body: JSON.stringify(body) });
    const j1 = await r1.json();
    assert.equal(r1.status, 201, JSON.stringify(j1));
    assert.equal(j1.job.actor, "sofie");
    assert.equal(j1.id, "CTRL-UI-7038");
    const r2 = await fetch(`${base}/v1/agent/publisher-queue`, {
      method: "POST",
      headers: { authorization: `Bearer ${TOMAS}`,
        "content-type": "application/json" },
      body: JSON.stringify({ ...body,
        commitMessage: "CMS publisher tomas main pokus" }) });
    assert.equal(r2.status, 409, await r2.text());
    const r3 = await fetch(
      `${base}/v1/agent/publisher-queue/${j1.job.id}/znovu`,
      { method: "POST",
        headers: { authorization: `Bearer ${SOFIE}`,
          "content-type": "application/json" }, body: "{}" });
    assert.equal(r3.status, 200, await r3.text());
  } finally {
    await new Promise((r) => srv.close(r));
  }
});
