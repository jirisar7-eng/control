// Testy auditniho nastroje webu (Klara, zadani id 412). Bez site: lokalni server.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { auditHtml, auditHeaders, auditTarget, parseHtml, summarize, toMarkdown, SENSITIVE_PATHS } from "../tools/audit-webu.mjs";

const GOOD = `<!doctype html><html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tata ma pravo</title><meta name="description" content="Portal">
<link rel="canonical" href="https://tatovacesta.cz/">
<meta property="og:title" content="T"><meta property="og:image" content="https://tatovacesta.cz/o.png">
</head><body><a href="#main">Preskocit</a><nav></nav><main id="main"><h1>Nadpis</h1>
<img src="/a.png" alt="Popis"><a href="/o-nas">O nas</a></main></body></html>`;

test("parseHtml vytahne zakladni metadata", () => {
  const p = parseHtml(GOOD);
  assert.equal(p.title, "Tata ma pravo"); assert.equal(p.lang, "cs");
  assert.deepEqual(p.h1, ["Nadpis"]); assert.equal(p.links.length, 1);
});

test("dobra stranka nema kriticke/vysoke nalezy", () => {
  const { findings } = auditHtml(GOOD, "https://tatovacesta.cz/");
  assert.equal(findings.filter((f) => ["critical", "high"].includes(f.severity)).length, 0);
});

test("spatna stranka: chybejici title/viewport, img bez alt, mixed content", () => {
  const bad = `<html><body><h2>X</h2><img src="http://x.cz/a.png"><script src="http://x.cz/s.js"></script></body></html>`;
  const titles = auditHtml(bad, "https://tatovacesta.cz/").findings.map((f) => f.title);
  for (const t of ["Chybi <title>", "Chybi viewport", "Obrazky bez alt", "Mixed content"]) assert.ok(titles.includes(t), t);
});

test("heslo pres GET je kriticke", () => {
  const html = `<html lang="cs"><head><title>t</title><meta name="viewport" content="x"></head>
  <body><main><h1>h</h1><form method="get"><input type="password" name="pass"></form></main></body></html>`;
  const f = auditHtml(html, "https://x.cz/").findings;
  assert.ok(f.some((x) => x.severity === "critical"));
});

test("hlavicky: chybejici bezpecnostni + cookie bez flagu", () => {
  const h = new Headers({ "content-type": "text/html", "x-powered-by": "PHP/8.1" });
  h.append("set-cookie", "session=abc; Path=/");
  const titles = auditHeaders(h, "https://x.cz/").map((f) => f.title);
  assert.ok(titles.some((t) => t.includes("HSTS")));
  assert.ok(titles.includes("Cookie bez Secure"));
  assert.ok(titles.includes("Cookie bez HttpOnly"));
  assert.ok(titles.includes("X-Powered-By prozrazuje technologii"));
});

test("frame-ancestors v CSP nahrazuje X-Frame-Options", () => {
  const h = new Headers({ "content-security-policy": "default-src 'self'; frame-ancestors 'none'" });
  assert.ok(!auditHeaders(h, "https://x.cz/").some((f) => f.title.includes("X-Frame")));
});

test("auditTarget proti lokalnimu serveru (jen GET, citliva cesta = kriticke)", async () => {
  const methods = [];
  const server = http.createServer((req, res) => {
    methods.push(req.method);
    if (req.url === "/") { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(GOOD); }
    else if (req.url === "/robots.txt") { res.writeHead(200); res.end("User-agent: *\nAllow: /\n"); }
    else if (req.url === "/sitemap.xml") { res.writeHead(200); res.end("<urlset><url><loc>https://x.cz/</loc></url></urlset>"); }
    else if (req.url === "/.env") { res.writeHead(200); res.end("SECRET=neukladat"); }
    else { res.writeHead(404); res.end("ne"); }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    const port = server.address().port;
    const r = await auditTarget({ name: "test", url: `http://127.0.0.1:${port}/` }, { crawl: false, timeout: 5000 });
    assert.equal(r.pages[0].status, 200);
    assert.ok(r.findings.some((f) => f.severity === "critical" && f.title === "Verejne citliva cesta"));
    // Obsah citliveho souboru se nikdy nezaznamenava do nalezu.
    assert.ok(!JSON.stringify(r.findings).includes("neukladat"));
    assert.ok(methods.every((m) => m === "GET"), "jen GET");
    assert.equal(r.sensitive.length, SENSITIVE_PATHS.length);
  } finally { server.close(); }
});

test("summarize a markdown", () => {
  assert.deepEqual(summarize([{ severity: "high" }, { severity: "high" }, { severity: "low" }]),
    { critical: 0, high: 2, medium: 0, low: 1, info: 0 });
  const md = toMarkdown({ generatedAt: "2026-12-23", targets: [{ name: "T", url: "https://x.cz/",
    pages: [{}], summary: { critical: 0, high: 1, medium: 0, low: 0, info: 0 }, tls: null,
    robots: { status: 200 }, sitemap: { status: 200, urls: 3 },
    findings: [{ severity: "high", area: "bezpecnost", title: "X", detail: "Y", evidence: "Z" }] }] });
  assert.match(md, /## T/); assert.match(md, /\[bezpecnost\] X/);
});
