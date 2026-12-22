/** 1.20.24 (Jiří 20. 12. 2026 20:58 a 20:59): citlivá
 * funkce zapnutá neomezeným adminem se ve Vyžaduje
 * pozornost vůbec neukazuje. Pro zapnutí jinou cestou
 * tlačítko "Vím o tom" jen pro neomezeného admina člověka;
 * potvrzení platí pro projekt+funkci+stav+verzi, po změně
 * přepínače upozornění svítí znovu. */
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { ADMIN_HTML, ADMIN_CSS } from "../src/admin.mjs";
import { CHANGELOG } from "../src/help.mjs";

const SUPER = "super-1224@tatovacesta.cz";
const PW = "testovaci-heslo-1224";
const SAM = "BEZPECNE_SE_SAMEM";
let seq = 0;
const idem = () => ({ "idempotency-key": `ack1224-idem-${++seq}` });

async function start() {
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db, SUPER, PW, { scryptParams: { N: 4096 } });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, cookie, csrf, bearer, headers = {} } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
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
async function login(base) {
  const res = await fetch(`${base}/v1/admin/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: SUPER, password: PW }),
  });
  const json = await res.json();
  return { cookie: res.headers.get("set-cookie")?.split(";")[0], csrf: json.csrfToken };
}
const close = (app) => new Promise((r) => app.server.close(r));
async function feature(base, s, key) {
  const r = await req(base, "/v1/admin/products", s);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return r.json.products.find((p) => p.productId === SAM)
    .features.find((f) => f.key === key);
}

test("verze a UI: tlačítko, odznak, odsazení pod lištou", () => {
  assert.equal(VERSION, "1.20.44");
  assert.equal(CHANGELOG[0].version, "1.20.44");
  assert.ok(ADMIN_HTML.includes('"Vím o tom"'));
  assert.ok(ADMIN_HTML.includes("acknowledgeAttention"));
  assert.ok(ADMIN_HTML.includes("!f.attentionAcknowledged && !f.attentionApproved"));
  assert.ok(ADMIN_HTML.includes('id="acknowledgedAttention"'));
  assert.ok(ADMIN_HTML.includes("bottomAttentionBadge"));
  assert.match(ADMIN_CSS, /scroll-padding-top:calc\(132px/);
});

test("zapnutí neomezeným adminem = schválení, vůbec nesvítí", async () => {
  const { app, base } = await start();
  try {
    const s = await login(base);
    const on = await req(base, `/v1/admin/products/${SAM}/features/vault`, {
      method: "POST", ...s, body: { enabled: true, confirm: true },
    });
    assert.equal(on.status, 200, JSON.stringify(on.json));
    const f = await feature(base, s, "vault");
    assert.equal(f.enabled, true);
    assert.ok(f.attentionApproved, JSON.stringify(f));
    assert.equal(f.attentionApproved.by, SUPER);
    assert.equal(f.attentionAcknowledged, null);
  } finally { await close(app); }
});

test("zapnutí agentem svítí; potvrdí jen člověk-neomezený admin; změna vrací upozornění", async () => {
  const { app, base } = await start();
  try {
    const s = await login(base);
    const tok = await req(base, "/v1/admin/agent-tokens", {
      method: "POST", ...s,
      body: { personName: "Testovací Osoba", name: "sofie", subjectType: "agent",
        scopes: ["control:read", "admin:write"], allProjects: true },
    });
    assert.equal(tok.status, 201, JSON.stringify(tok.json));
    const bearer = tok.json.agentTokenValue;
    // Schvalovací záznam pro citlivý přepínač přes agenta.
    const appr = await req(base, "/v1/admin/agent-approvals", {
      method: "POST", ...s,
      body: { tokenId: tok.json.agentToken.id,
        action: "features.sensitive_toggle", productId: SAM, confirm: true },
    });
    assert.equal(appr.status, 201, JSON.stringify(appr.json));
    const on = await req(base,
      `/v1/agent/admin/products/${SAM}/features/extendedSync`, {
        method: "POST", bearer, headers: { ...idem(),
          "x-agent-approval-id": String(appr.json.approval.id) },
        body: { enabled: true },
      });
    assert.equal(on.status, 200, JSON.stringify(on.json));
    let f = await feature(base, s, "extendedSync");
    assert.equal(f.enabled, true);
    assert.equal(f.attentionApproved, null, JSON.stringify(f));
    assert.equal(f.attentionAcknowledged, null);
    // Agent potvrzení vytvořit nesmí, ani s plným přístupem.
    const agentAck = await req(base,
      `/v1/agent/admin/products/${SAM}/features/extendedSync/acknowledge`, {
        method: "POST", bearer, headers: idem(), body: {},
      });
    assert.equal(agentAck.status, 403, JSON.stringify(agentAck.json));
    // Člověk-neomezený admin potvrdí pro přesnou verzi.
    const ack = await req(base,
      `/v1/admin/products/${SAM}/features/extendedSync/acknowledge`, {
        method: "POST", ...s, body: { expectedVersion: f.version },
      });
    assert.equal(ack.status, 200, JSON.stringify(ack.json));
    f = await feature(base, s, "extendedSync");
    assert.ok(f.attentionAcknowledged);
    assert.equal(f.attentionAcknowledged.by, SUPER);
    assert.equal(f.attentionAcknowledged.featureVersion, ack.json.feature.version);
    // Audit nese aktéra.
    const audit = await req(base,
      "/v1/admin/audit?action=feature_attention_acknowledged", s);
    assert.ok(audit.json.audit.some((a) =>
      a.featureKey === "extendedSync" && a.actor === SUPER));
    // Změna přepínače (vypnout a zapnout adminem) = nová verze;
    // staré potvrzení neplatí, nové zapnutí adminem schvaluje samo.
    await req(base, `/v1/admin/products/${SAM}/features/extendedSync`, {
      method: "POST", ...s, body: { enabled: false, confirm: true },
    });
    f = await feature(base, s, "extendedSync");
    assert.equal(f.attentionAcknowledged, null);
    // Potvrdit ne-citlivou / vypnutou funkci nejde.
    const bad = await req(base,
      `/v1/admin/products/${SAM}/features/extendedSync/acknowledge`, {
        method: "POST", ...s, body: {},
      });
    assert.equal(bad.status, 409);
  } finally { await close(app); }
});
