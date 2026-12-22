/** Tlačítko „Vykonat hned“ 1.20.30 (Jiří 22. 12. 2026 10:55):
 * akce v DB, jen admin vytvoří, Sofie čte/potvrzuje přes
 * agentní token, položka na vrcholu fronty. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { FRONTA_HTML } from "../src/fronta.mjs";

const SUPER = "super-vykonat@tatovacesta.cz";
const PW = "testovaci-heslo-vykonat";
let seq = 0;
const idem = () => ({ "idempotency-key": `vykonat-idem-${++seq}` });

async function req(base, path, { method = "GET", body, cookie,
  csrf, bearer, headers = {} } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined
        ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML */ }
  return { status: res.status, json, text };
}

test("vykonat hned: admin vytvoří, agent čte a potvrzuje", async () => {
  assert.equal(VERSION, "1.20.32");
  assert.match(FRONTA_HTML, /Vykonat hned/);
  assert.match(FRONTA_HTML, /čeká na Sofii/);
  assert.match(FRONTA_HTML, /Sofie převzala/);
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db, SUPER, PW,
    { scryptParams: { N: 4096 } });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  try {
    const loginRes = await fetch(`${base}/v1/admin/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: SUPER, password: PW }),
    });
    const loginJson = await loginRes.json();
    const s = {
      cookie: loginRes.headers.get("set-cookie")?.split(";")[0],
      csrf: loginJson.csrfToken,
    };
    const tok = await req(base, "/v1/admin/agent-tokens", {
      method: "POST", ...s,
      body: { personName: "Testovací Osoba", name: "sofie", subjectType: "agent",
        scopes: ["control:read", "admin:write"],
        allProjects: true },
    });
    assert.equal(tok.status, 201, JSON.stringify(tok.json));
    const bearer = tok.json.agentTokenValue;
    const push = await req(base, "/v1/agent/admin/queue/push", {
      method: "POST", bearer, headers: idem(),
      body: { items: [
        { id: "b1", title: "První", project: "Control",
          status: "bezi", author: "Jiří", executor: "Sofie",
          priority: 10, source: "checklist" },
        { id: "b2", title: "Druhý hned", project: "Control",
          status: "ceka", author: "Jiří", executor: "Sofie",
          priority: 90, source: "checklist" },
      ] },
    });
    assert.equal(push.status, 200, JSON.stringify(push.json));

    // Agent akci sám vytvořit nesmí.
    const agentCreate = await req(base,
      "/v1/agent/admin/queue/b2/execute-now", {
        method: "POST", bearer, headers: idem(), body: {} });
    assert.equal(agentCreate.status, 403,
      JSON.stringify(agentCreate.json));
    // Bez přihlášení také ne.
    assert.equal((await req(base,
      "/v1/admin/queue/b2/execute-now",
      { method: "POST", body: {} })).status, 401);

    // Admin vytvoří, položka jde na vrchol s prioritou 1.
    const created = await req(base,
      "/v1/admin/queue/b2/execute-now",
      { method: "POST", ...s, body: {} });
    assert.equal(created.status, 201,
      JSON.stringify(created.json));
    assert.equal(created.json.items[0].id, "b2");
    assert.equal(created.json.items[0].priority, 1);
    assert.equal(created.json.items[0].executeNow.status, "ceka");
    assert.equal(created.json.summary.vykonatHned, 1);
    const actionId = created.json.actionId;
    assert.ok(actionId);
    // Opakované kliknutí nevytvoří druhou akci.
    const again = await req(base,
      "/v1/admin/queue/b2/execute-now",
      { method: "POST", ...s, body: {} });
    assert.equal(again.status, 200);
    assert.equal(again.json.actionId, actionId);

    // Sofie čte čekající akce přes agentní token.
    const waiting = await req(base,
      "/v1/agent/admin/queue/actions?status=ceka", { bearer });
    assert.equal(waiting.status, 200);
    assert.equal(waiting.json.actions.length, 1);
    assert.equal(waiting.json.actions[0].queueId, "b2");
    assert.equal(waiting.json.actions[0].item.title, "Druhý hned");
    assert.ok(waiting.json.actions[0].createdBy);
    assert.ok(waiting.json.actions[0].createdAt);

    // Admin session převzetí nepotvrdí, jen agent.
    assert.equal((await req(base,
      `/v1/admin/queue/actions/${actionId}/take`,
      { method: "POST", ...s, body: {} })).status, 403);

    // Převzetí s idempotencí: opakování se stejným klíčem
    // vrátí stejnou odpověď, stav zůstane převzata.
    const key = idem();
    const take = await req(base,
      `/v1/agent/admin/queue/actions/${actionId}/take`,
      { method: "POST", bearer, headers: key, body: {} });
    assert.equal(take.status, 200, JSON.stringify(take.json));
    assert.equal(take.json.actions[0].status, "prevzata");
    assert.ok(take.json.actions[0].takenAt);
    const take2 = await req(base,
      `/v1/agent/admin/queue/actions/${actionId}/take`,
      { method: "POST", bearer, headers: key, body: {} });
    assert.equal(take2.status, 200);
    const item = take2.json.items.find((i) => i.id === "b2");
    assert.equal(item.executeNow.status, "prevzata");

    // Dokončení.
    const done = await req(base,
      `/v1/agent/admin/queue/actions/${actionId}/done`,
      { method: "POST", bearer, headers: idem(), body: {} });
    assert.equal(done.status, 200, JSON.stringify(done.json));
    assert.equal(done.json.actions[0].status, "hotovo");
    assert.ok(done.json.actions[0].doneAt);
    assert.equal(done.json.summary.vykonatHned, 0);
    const noneWaiting = await req(base,
      "/v1/agent/admin/queue/actions?status=ceka", { bearer });
    assert.equal(noneWaiting.json.actions.length, 0);
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});
