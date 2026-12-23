/** Zpráva pro agentní roli ve schránce (23. 12. 2026):
 * Sofie poslala ZADÁNÍ id 6 a rozhodnutí id 7 s
 * recipientRole druha-kolegyne, ale seznam agentního
 * tokenu filtroval jen sender/recipient token, takže je
 * Klára neviděla. Zpráva pro roli patří tokenům té role. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";

const PW = "testovaci-heslo-schranka-role";
const SAM = "BEZPECNE_SE_SAMEM";

test("zpráva pro roli druha-kolegyne je vidět a jde odpovědět", async () => {
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db, "spravce-role@tatovacesta.cz",
    PW, { scryptParams: { N: 4096 } });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (path, { method = "GET", body, cookie,
    csrf, bearer } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body !== undefined
          ? { "content-type": "application/json" } : {}),
        ...(cookie ? { cookie } : {}),
        ...(csrf ? { "x-csrf-token": csrf } : {}),
        ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return { status: res.status,
      json: await res.json().catch(() => null),
      headers: res.headers };
  };
  try {
    const login = await call("/v1/admin/login", {
      method: "POST",
      body: { email: "spravce-role@tatovacesta.cz", password: PW },
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    const auth = { cookie, csrf: login.json.csrfToken };
    const mk = async (personName, role, extra = {}) => {
      const r = await call("/v1/admin/agent-tokens", {
        method: "POST", ...auth,
        body: { subjectType: "agent", personName, role, ...extra },
      });
      assert.equal(r.status, 201, JSON.stringify(r.json));
      return r.json.agentTokenValue;
    };
    const sofie = await mk("Sofie", "hlavni-ai");
    const klara = await mk("Klára", "druha-kolegyne");
    const jiny = await mk("Jiný Agent", "clen-obsah",
      { projectIds: [SAM] });

    const sent = await call("/v1/agent/messages", {
      method: "POST", bearer: sofie,
      body: { recipientRole: "druha-kolegyne",
        subject: "ZADÁNÍ pro roli", body: "Text zadání pro Kláru." },
    });
    assert.equal(sent.status, 201, JSON.stringify(sent.json));
    const id = sent.json.message.id;
    assert.equal(sent.json.message.recipientTokenId, null);
    assert.equal(sent.json.message.recipientRole, "druha-kolegyne");

    const list = await call("/v1/agent/messages", { bearer: klara });
    assert.equal(list.status, 200, JSON.stringify(list.json));
    const seen = list.json.messages.find((m) => m.id === id);
    assert.ok(seen, "Klára zprávu pro svou roli vidí");
    assert.equal(seen.status, "delivered");

    const other = await call("/v1/agent/messages", { bearer: jiny });
    assert.equal(other.status, 200);
    assert.ok(!other.json.messages.some((m) => m.id === id),
      "jiná role zprávu nevidí");

    const reply = await call(`/v1/agent/messages/${id}/reply`, {
      method: "POST", bearer: klara,
      body: { body: "PŘEVZETÍ" },
    });
    assert.equal(reply.status, 200, JSON.stringify(reply.json));
    assert.equal(reply.json.message.status, "answered");
  } finally {
    app.server.close();
  }
});
