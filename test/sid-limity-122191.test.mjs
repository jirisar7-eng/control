// SiD limity/ceník/brána (1.22.192, Jiří 1. 1. 2027):
// základ zdarma, větší množství a firemní použití placené.
import test from "node:test";
import assert from "node:assert/strict";
import { createApp, VERSION } from "../src/server.mjs";
import {
  confirmSidCheckout, getSidClient, sidLoginGate, sidUsage,
} from "../src/sid-oidc.mjs";

test("SiD ceník a brána limitů", async () => {
  const app = createApp({ dbPath: ":memory:", cookieSecure: false });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (method, path, { token, body } = {}) => {
    const res = await fetch(base + path, { method,
      headers: { "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch { /* html */ }
    return { status: res.status, data, text };
  };
  try {
    assert.equal(VERSION, "1.22.192");
    const pricing = await call("GET", "/v1/sid/developers/pricing");
    assert.equal(pricing.status, 200);
    const plans = Object.fromEntries(
      pricing.data.plans.map((p) => [p.id, p]));
    assert.equal(plans.free.priceMonthlyCzk, 0);
    assert.equal(plans.free.maxClients, 3);
    assert.equal(plans.free.monthlyActiveUsers, 1000);
    assert.equal(plans.free.companyUse, false);
    assert.equal(plans.plus.priceMonthlyCzk, 249);
    assert.equal(plans.business.priceMonthlyCzk, 999);
    assert.equal(plans.business.companyUse, true);

    const reg = await call("POST", "/v1/id/register", { body: {
      source: "sid", email: "firma@priklad.cz",
      password: "velmi-dlouhe-heslo-123" } });
    assert.equal(reg.status, 201, JSON.stringify(reg.data));
    const token = reg.data.token;
    const owner = app.db.prepare(
      "SELECT id FROM synthesis_accounts WHERE email = ?",
    ).get("firma@priklad.cz").id;

    // Firemní použití v základu zdarma neprojde.
    const company = await call("POST", "/v1/sid/developers/activate",
      { token, body: { siteUrl: "https://firma-priklad.cz",
        useType: "company" } });
    assert.equal(company.status, 402, JSON.stringify(company.data));
    assert.equal(company.data.error, "upgrade_required");

    // Tři aplikace zdarma, čtvrtá už vyžaduje vyšší plán.
    let firstClient;
    for (let i = 1; i <= 3; i++) {
      const out = await call("POST", "/v1/sid/developers/clients",
        { token, body: { name: `Web ${i}`,
          redirectUris: [`https://web${i}.priklad.cz/auth/sid/callback`] } });
      assert.equal(out.status, 201, JSON.stringify(out.data));
      firstClient ??= out.data.clientId;
    }
    const fourth = await call("POST", "/v1/sid/developers/clients",
      { token, body: { name: "Web 4",
        redirectUris: ["https://web4.priklad.cz/auth/sid/callback"] } });
    assert.equal(fourth.status, 402);
    assert.equal(fourth.data.reason, "client_limit");

    // Vlastní logo až od Plus.
    const logo = await call("PATCH",
      `/v1/sid/developers/clients/${firstClient}`,
      { token, body: { logoUrl: "https://web1.priklad.cz/logo.png" } });
    assert.equal(logo.status, 402);
    assert.equal(logo.data.reason, "custom_branding_plan_required");

    // MAU brána: 1 000 unikátních uživatelů tento měsíc.
    const now = new Date().toISOString();
    const insert = app.db.prepare(
      `INSERT INTO sid_oidc_codes
         (code_hash, client_id, account_id, redirect_uri, scope,
          nonce, code_challenge, auth_time, expires_at, used_at,
          created_at)
       VALUES (?, ?, ?, 'https://web1.priklad.cz/auth/sid/callback',
         'openid', 'n', 'x', 0, ?, ?, ?)`);
    app.db.exec("BEGIN");
    for (let i = 0; i < 1000; i++) {
      insert.run(`hash-${i}`, firstClient, `user-${i}`, now, now, now);
    }
    app.db.exec("COMMIT");
    const usage = sidUsage(app.db, owner);
    assert.equal(usage.usage.monthlyActiveUsers, 1000);
    assert.equal(usage.remaining.monthlyActiveUsers, 0);
    const gate = sidLoginGate(app.db,
      getSidClient(app.db, firstClient), "novy-uzivatel");
    assert.equal(gate.allowed, false);
    assert.equal(gate.reason, "monthly_active_users_limit");
    // Už započítaný uživatel limitem MAU nepadá.
    assert.equal(sidLoginGate(app.db,
      getSidClient(app.db, firstClient), "user-1").allowed, true);

    // Objednávka Firma; bez potvrzení platby se plán nemění,
    // po potvrzení správcem se limity i firemní použití otevřou.
    const checkout = await call("POST",
      "/v1/sid/developers/billing/checkout",
      { token, body: { plan: "business", billingPeriod: "monthly" } });
    assert.equal(checkout.status, 201, JSON.stringify(checkout.data));
    assert.equal(checkout.data.amountCzk, 999);
    assert.equal(checkout.data.status, "awaiting_payment");
    assert.equal(sidUsage(app.db, owner).plan, "free");
    const confirmed = confirmSidCheckout(app.db,
      { checkoutId: checkout.data.checkoutId });
    assert.equal(confirmed.subscription.plan, "business");
    assert.equal(sidUsage(app.db, owner).limits.maxClients, 50);
    const companyOk = await call("POST", "/v1/sid/developers/activate",
      { token, body: { siteUrl: "https://firma-priklad.cz",
        useType: "company" } });
    assert.equal(companyOk.status, 201, JSON.stringify(companyOk.data));
    assert.equal(companyOk.data.plan, "business");

    const docs = await call("GET", "/sid-prihlaseni");
    assert.match(docs.text, /Základ zdarma/);
    assert.match(docs.text, /999 Kč\/měsíc/);
    assert.match(docs.text, /Firemní použití/);
    const konzole = await call("GET", "/sid-konzole");
    assert.match(konzole.text, /Plán, limity a ceník/);
    assert.match(konzole.text, /Objednat Firma/);
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});
