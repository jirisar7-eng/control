// Cockpit SiD bridge (1.22.194, Jiří 1. 1. 2027): session
// nebo authorize code+PKCE, allowlist týmu, 5min token,
// 302 na Cockpit #access_token=, userinfo e-mail pro bearer.
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
import { resetSidSigningKeyCache, cockpitBridgeUnixUser,
  COCKPIT_BRIDGE_TOKEN_TTL_MS } from "../src/sid-oidc.mjs";

test("allowlist mapování a TTL", () => {
  assert.equal(cockpitBridgeUnixUser("Sofie@TatovaCesta.cz"), "sofie");
  assert.equal(cockpitBridgeUnixUser("klara@tatovacesta.cz"), "klara");
  assert.equal(cockpitBridgeUnixUser("cizi@priklad.cz"), null);
  assert.equal(COCKPIT_BRIDGE_TOKEN_TTL_MS, 5 * 60 * 1000);
});

test("bridge E2E: PKCE redirect, session token, cizí 403", async () => {
  resetSidSigningKeyCache();
  const app = createApp({ dbPath: ":memory:", cookieSecure: false });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (method, path, { token, body, cookie } = {}) => {
    const res = await fetch(base + path, { method, redirect: "manual",
      headers: { "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(cookie ? { cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch { /* html */ }
    return { status: res.status, data, text,
      location: res.headers.get("location"),
      setCookie: res.headers.get("set-cookie") };
  };
  try {
    // Bez session: redirect na authorize, klient + PKCE S256.
    const anon = await call("GET", "/oauth/cockpit-bridge");
    assert.equal(anon.status, 302, anon.text.slice(0, 200));
    const auth = new URL(anon.location);
    assert.equal(auth.origin + auth.pathname,
      "https://sid.tatovacesta.cz/oauth/authorize");
    assert.equal(auth.searchParams.get("client_id"),
      "synthesis-cockpit");
    assert.equal(auth.searchParams.get("redirect_uri"),
      "https://sid.tatovacesta.cz/oauth/cockpit-bridge");
    assert.equal(auth.searchParams.get("code_challenge_method"),
      "S256");
    assert.match(anon.setCookie, /cockpit_bridge_pkce=/);
    assert.match(anon.setCookie, /HttpOnly/);

    // Týmový účet se session: 302 Cockpit fragment + token.
    const reg = await call("POST", "/v1/id/register", { body: {
      source: "sid", email: "sofie@tatovacesta.cz",
      password: "testovaci-heslo-123" } });
    assert.equal(reg.status, 201, JSON.stringify(reg.data));
    const bridged = await call("GET", "/oauth/cockpit-bridge",
      { token: reg.data.token });
    assert.equal(bridged.status, 302, bridged.text.slice(0, 200));
    const target = new URL(bridged.location);
    assert.equal(target.origin, "https://cockpit.tatovacesta.cz");
    const access = new URLSearchParams(
      target.hash.slice(1)).get("access_token");
    assert.ok(access && access.length >= 32);
    // Token funguje na userinfo a nese týmový e-mail.
    const info = await call("GET", "/oauth/userinfo",
      { token: access });
    assert.equal(info.status, 200, JSON.stringify(info.data));
    assert.equal(info.data.email, "sofie@tatovacesta.cz");

    // Plný PKCE tok: authorize se session -> kód -> bridge
    // callback s cookie -> Cockpit fragment.
    const pkceCookie = anon.setCookie.split(";")[0];
    const authorize = await call("GET",
      `/oauth/authorize?${auth.searchParams}`,
      { token: reg.data.token });
    assert.equal(authorize.status, 302,
      authorize.text.slice(0, 200));
    const cb = new URL(authorize.location);
    assert.equal(cb.pathname, "/oauth/cockpit-bridge");
    const callback = await call("GET",
      `/oauth/cockpit-bridge?${cb.searchParams}`,
      { cookie: pkceCookie });
    assert.equal(callback.status, 302,
      callback.text.slice(0, 200));
    assert.match(callback.location,
      /^https:\/\/cockpit\.tatovacesta\.cz\/#access_token=/);
    // Opakování kódu neprojde (jednorázovost).
    const replay = await call("GET",
      `/oauth/cockpit-bridge?${cb.searchParams}`,
      { cookie: pkceCookie });
    assert.equal(replay.status, 400);

    // Cizí účet mimo allowlist: 403, žádný token.
    const reg2 = await call("POST", "/v1/id/register", { body: {
      source: "sid", email: "cizi@priklad.cz",
      password: "testovaci-heslo-123" } });
    assert.equal(reg2.status, 201, JSON.stringify(reg2.data));
    const denied = await call("GET", "/oauth/cockpit-bridge",
      { token: reg2.data.token });
    assert.equal(denied.status, 403);
    assert.ok(!String(denied.location).includes("access_token"));
  } finally {
    await new Promise((r) => app.server.close(r));
  }
});
