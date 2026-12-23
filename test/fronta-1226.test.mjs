/** Fronta úkolů Sofie 1.20.26 (Jiří 21. 12. 2026 19:02–19:04):
 * /fronta jen admin, push Sofie, priorita a nové úkoly od
 * admina, zdroje checklist/Notion, stavy vč. zastaveného. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp, VERSION } from "../src/server.mjs";
import { createOrResetAdminUser } from "../src/auth.mjs";
import { FRONTA_HTML } from "../src/fronta.mjs";

const SUPER = "super-fronta@tatovacesta.cz";
const PW = "testovaci-heslo-fronta";
let seq = 0;
const idem = () => ({ "idempotency-key": `fronta-idem-${++seq}` });

async function start() {
  const app = createApp({ dbPath: ":memory:" });
  await createOrResetAdminUser(app.db, SUPER, PW,
    { scryptParams: { N: 4096 } });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}
async function req(base, path, { method = "GET", body, cookie, csrf,
  bearer, headers = {} } = {}) {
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
  return { cookie: res.headers.get("set-cookie")?.split(";")[0],
    csrf: json.csrfToken };
}
const close = (app) => new Promise((r) => app.server.close(r));

test("fronta: verze, přihlášení, push, priorita, nový úkol", async () => {
  assert.equal(VERSION, "1.20.46");
  const { app, base } = await start();
  try {
    // Bez přihlášení jen login, API 401.
    const anon = await req(base, "/fronta/");
    assert.match(anon.text, /Přihl|heslo/i);
    assert.doesNotMatch(anon.text, /Nový úkol/);
    assert.equal((await req(base, "/v1/admin/queue")).status, 401);

    const s = await login(base);
    const page = await req(base, "/fronta", { cookie: s.cookie });
    assert.match(page.text, /Fronta úkolů/);
    assert.match(page.text, /setInterval\(load,15000\)/);
    assert.match(page.text, /Otevřít v Notionu/);

    // Token Sofie s plným přístupem.
    const tok = await req(base, "/v1/admin/agent-tokens", {
      method: "POST", ...s,
      body: { personName: "Testovací Osoba", name: "sofie", subjectType: "agent",
        scopes: ["control:read", "admin:write"], allProjects: true },
    });
    assert.equal(tok.status, 201, JSON.stringify(tok.json));
    const bearer = tok.json.agentTokenValue;
    assert.ok(bearer, JSON.stringify(tok.json));

    const now = new Date().toISOString();
    const push = await req(base, "/v1/agent/admin/queue/push", {
      method: "POST", bearer, headers: idem(),
      body: { items: [
        { id: "a1", title: "Běžící úkol", project: "Control",
          chat: "Synthesis Control", status: "bezi", author: "Jiří",
          executor: "Sofie", startedAt: now, estimateMinutes: 30,
          estimateUpdatedAt: now, priority: 10, source: "notion",
          sourceUrl: "https://app.notion.com/p/435a127f178a811ca1e6f03f2bbba825",
          sourceRef: "Kniha Controlu · Fronta" },
        { id: "a2", title: "Zastavený úkol", project: "Táta má právo",
          status: "zastaveno", author: "Jiří", executor: "Kontrolor Karel",
          stoppedReason: "čeká na rozhodnutí", stoppedBy: "Jiří",
          priority: 20, source: "checklist", sourceRef: "řádek 10" },
        { id: "a3", title: "Hotový úkol", project: "Control",
          status: "hotovo", author: "Sofie", executor: "Blesk Bára",
          doneAt: now, evidence: "testy 5/5", priority: 30,
          source: "checklist", gate: "" },
        { id: "a4", title: "Čeká na bránu", project: "Control",
          status: "ceka", author: "Jiří", executor: "Sofie",
          gate: "schválení balíčku", priority: 40, source: "checklist" },
      ] },
    });
    assert.equal(push.status, 200, JSON.stringify(push.json));
    assert.equal(push.json.summary.bezi, 1);
    assert.equal(push.json.summary.zastaveno, 1);
    assert.equal(push.json.summary.hotovo, 1);
    assert.equal(push.json.summary.cekaNaJiriho, 1);
    const a1 = push.json.items.find((i) => i.id === "a1");
    assert.equal(a1.estimateState, "odhad");
    assert.ok(a1.remainingMinutes > 25);

    // Admin změní prioritu, push ji nepřepíše.
    const prio = await req(base, "/v1/admin/queue/a4/priority", {
      method: "POST", ...s, body: { priority: 5 },
    });
    assert.equal(prio.status, 200, JSON.stringify(prio.json));
    const push2 = await req(base, "/v1/agent/admin/queue/push", {
      method: "POST", bearer, headers: idem(),
      body: { items: [{ id: "a4", title: "Čeká na bránu",
        project: "Control", status: "bezi", author: "Jiří",
        executor: "Sofie", priority: 40, source: "checklist" }] },
    });
    assert.equal(push2.json.priorityKept, 1);
    const a4 = push2.json.items.find((i) => i.id === "a4");
    assert.equal(a4.priority, 5);
    assert.equal(a4.priorityLocked, true);
    assert.ok(a4.prioritySetBy);

    // Nový úkol od admina, autor Jiří, Sofie ho čte přes API.
    const created = await req(base, "/v1/admin/queue", {
      method: "POST", ...s,
      body: { title: "Nový úkol od Jiřího", project: "Control",
        detail: "detail", executor: "Sofie", priority: 15 },
    });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    const viaAgent = await req(base, "/v1/agent/admin/queue",
      { bearer });
    assert.equal(viaAgent.status, 200);
    const novy = viaAgent.json.items
      .find((i) => i.title === "Nový úkol od Jiřího");
    assert.ok(novy);
    assert.equal(novy.author, "Jiří");
    assert.equal(novy.source, "fronta");

    // Agent prioritu ani nový úkol sám nezadá.
    const agentPrio = await req(base,
      "/v1/agent/admin/queue/a1/priority", {
        method: "POST", bearer, headers: idem(),
        body: { priority: 1 },
      });
    assert.equal(agentPrio.status, 403);
    // Admin session nepushuje.
    const adminPush = await req(base, "/v1/admin/queue/push", {
      method: "POST", ...s, body: { items: [] },
    });
    assert.equal(adminPush.status, 403);
    // Cizí URL zdroje odmítnutá.
    const bad = await req(base, "/v1/agent/admin/queue/push", {
      method: "POST", bearer, headers: idem(),
      body: { items: [{ id: "x1", title: "X", source: "notion",
        sourceUrl: "https://example.com/evil" }] },
    });
    assert.equal(bad.status, 400);
  } finally { await close(app); }
});

test("skript z checklistu generuje payload", () => {
  const dir = mkdtempSync(join(tmpdir(), "fronta-"));
  const file = join(dir, "checklist.md");
  writeFileSync(file, [
    "## Úkol z 21. 12. 2026 (Synthesis Control)",
    "- [ ] **Živý náhled fronty** — stav: `BĚŽÍ`",
    "  - Sofie: implementace",
    "- [x] **Hotová věc** — HOTOVO",
    "- [ ] **Čekající věc** — stav: `VE FRONTĚ`",
  ].join("\n"));
  const out = execFileSync("node",
    ["scripts/fronta-z-checklistu.mjs", file],
    { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname });
  const payload = JSON.parse(out);
  assert.equal(payload.items.length, 3);
  assert.equal(payload.items[0].status, "bezi");
  assert.equal(payload.items[1].status, "hotovo");
  assert.equal(payload.items[0].source, "checklist");
});

test("fronta: mobilní rozvržení na celou šířku bez přetečení", () => {
  // Regrese 22. 12. 2026: dlouhý odkaz v kartě roztahoval
  // stránku a mobil ji zobrazil zmenšenou na levou polovinu.
  assert.match(FRONTA_HTML, /html,body\{width:100%;overflow-x:hidden\}/);
  assert.match(FRONTA_HTML, /main\{width:100%;max-width:900px/);
  assert.match(FRONTA_HTML, /\.title\{[^}]*min-width:0;overflow-wrap:anywhere\}/);
  assert.match(FRONTA_HTML, /grid-template-columns:minmax\(0,1fr\)/);
});
