#!/usr/bin/env node
// Auditni nastroj webu Synthesis (Tata / SiD / Control) — Klara, zadani id 412.
// POUZE CTENI: jen GET/HEAD, zadne prihlasovani, zadne zmeny produkce,
// zadne odesilani formularu, zadne osobni udaje. Bez zavislosti (Node >= 18).
//
// Pouziti:
//   node tools/audit-webu.mjs [--json out.json] [--md out.md] [--max-pages 25]
//                             [--timeout 15000] [--no-crawl] [URL ...]
// Bez URL audituje vychozi cile: tatovacesta.cz, control.tatovacesta.cz
// a (pokud je dostupny) id.tatovacesta.cz jako Synthesis ID (SiD).
// Exit code: 0 = bez kritickych nalezu, 1 = kriticky nalez, 2 = chyba spusteni.
import { writeFileSync } from "node:fs";
import dns from "node:dns/promises";
import tls from "node:tls";
import { performance } from "node:perf_hooks";

export const DEFAULT_TARGETS = [
  { name: "Tata ma pravo", url: "https://tatovacesta.cz/" },
  { name: "Synthesis Control", url: "https://control.tatovacesta.cz/" },
  { name: "Synthesis ID (SiD)", url: "https://id.tatovacesta.cz/" },
];

// Cesty, ktere nesmi byt verejne citelne (jen GET, ocekava se 401/403/404).
export const SENSITIVE_PATHS = [
  "/.env", "/.git/config", "/.git/HEAD", "/wp-config.php", "/config.json",
  "/backup.zip", "/dump.sql", "/.DS_Store", "/server-status", "/phpinfo.php",
];

const SECURITY_HEADERS = [
  ["strict-transport-security", "HSTS", "high"],
  ["content-security-policy", "CSP", "medium"],
  ["x-content-type-options", "X-Content-Type-Options", "medium"],
  ["x-frame-options", "X-Frame-Options / frame-ancestors", "medium"],
  ["referrer-policy", "Referrer-Policy", "low"],
  ["permissions-policy", "Permissions-Policy", "low"],
  ["cross-origin-opener-policy", "COOP", "low"],
  ["cross-origin-resource-policy", "CORP", "low"],
];

export function finding(severity, area, title, detail, evidence = "") {
  return { severity, area, title, detail, evidence: String(evidence).slice(0, 500) };
}

export function parseHtml(html) {
  const pick = (re) => { const m = html.match(re); return m ? m[1].trim() : null; };
  const all = (re) => [...html.matchAll(re)].map((m) => m[1]);
  return {
    title: pick(/<title[^>]*>([^<]*)<\/title>/i),
    lang: pick(/<html[^>]*\blang=["']([^"']+)["']/i),
    charset: pick(/<meta[^>]*charset=["']?([\w-]+)/i),
    viewport: pick(/<meta[^>]*name=["']viewport["'][^>]*content=["']([^"']*)["']/i),
    description: pick(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i),
    robotsMeta: pick(/<meta[^>]*name=["']robots["'][^>]*content=["']([^"']*)["']/i),
    canonical: pick(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i),
    manifest: pick(/<link[^>]*rel=["']manifest["'][^>]*href=["']([^"']*)["']/i),
    ogTitle: pick(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["']/i),
    ogImage: pick(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["']/i),
    themeColor: pick(/<meta[^>]*name=["']theme-color["'][^>]*content=["']([^"']*)["']/i),
    h1: all(/<h1[^>]*>([\s\S]*?)<\/h1>/gi).map((s) => s.replace(/<[^>]+>/g, "").trim()),
    headings: all(/<(h[1-6])\b/gi),
    links: all(/<a[^>]*\bhref=["']([^"'#]+)["']/gi),
    images: [...html.matchAll(/<img\b([^>]*)>/gi)].map((m) => m[1]),
    forms: [...html.matchAll(/<form\b([^>]*)>/gi)].map((m) => m[1]),
    inputs: [...html.matchAll(/<input\b([^>]*)>/gi)].map((m) => m[1]),
    scripts: all(/<script[^>]*\bsrc=["']([^"']+)["']/gi),
    styles: all(/<link[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["']/gi),
    hasMain: /<main\b/i.test(html), hasNav: /<nav\b/i.test(html),
    hasSkipLink: /href=["']#(main|obsah|content)["']/i.test(html),
    inlineScripts: (html.match(/<script(?![^>]*\bsrc=)[^>]*>/gi) || []).length,
    inlineHandlers: (html.match(/\son\w+=["']/gi) || []).length,
  };
}

export function auditHtml(html, pageUrl) {
  const p = parseHtml(html); const out = [];
  const add = (s, t, d, e) => out.push(finding(s, "obsah/pristupnost", t, d, e));
  if (!p.title) add("high", "Chybi <title>", "Stranka bez titulku.", pageUrl);
  else if (p.title.length > 70) add("low", "Dlouhy titulek", `${p.title.length} znaku.`, p.title);
  if (!p.lang) add("medium", "Chybi lang", "Atribut lang na <html> chybi (ctecky, SEO).");
  if (!p.charset) add("medium", "Chybi charset", "Meta charset neni uvedena.");
  if (!p.viewport) add("high", "Chybi viewport", "Mobilni zobrazeni nebude responzivni.");
  if (!p.description) add("low", "Chybi meta description", "Vysledek ve vyhledavaci si text vybere sam.");
  if (!p.canonical) add("low", "Chybi canonical", "Riziko duplicitnich URL.");
  if (!p.ogTitle || !p.ogImage) add("low", "Neu plne Open Graph", "og:title/og:image pro sdileni.");
  if (p.h1.length === 0) add("medium", "Chybi H1", "Stranka nema hlavni nadpis.");
  if (p.h1.length > 1) add("low", "Vice H1", `${p.h1.length}x H1.`, p.h1.join(" | "));
  let prev = 0;
  for (const h of p.headings) { const n = Number(h[1]); if (prev && n > prev + 1) add("low", "Preskocene urovne nadpisu", `${prev} -> ${n}`); prev = n; }
  const noAlt = p.images.filter((a) => !/\balt=/i.test(a));
  if (noAlt.length) add("medium", "Obrazky bez alt", `${noAlt.length}/${p.images.length} obrazku nema alt.`);
  const noLazy = p.images.filter((a) => !/loading=["']lazy["']/i.test(a)).length;
  if (p.images.length > 5 && noLazy === p.images.length) add("low", "Obrazky bez lazy loading", `${p.images.length} obrazku.`);
  if (!p.hasMain) add("low", "Chybi <main>", "Landmark pro ctecky.");
  if (!p.hasSkipLink) add("low", "Chybi skip-link", "Odkaz na preskoceni navigace.");
  for (const f of p.forms) {
    if (/method=["']?get/i.test(f) && /pass|heslo/i.test(html)) add("critical", "Formular s heslem pres GET", "Heslo by skoncilo v URL/logu.", f);
    if (!/method=/i.test(f)) add("low", "Formular bez method", "Vychozi GET muze uniknout data do URL.", f);
  }
  const pwNoAutocomplete = p.inputs.filter((a) => /type=["']password["']/i.test(a) && !/autocomplete=/i.test(a));
  if (pwNoAutocomplete.length) add("low", "Heslo bez autocomplete", "current-password/new-password chybi.");
  if (p.inlineHandlers) add("medium", "Inline event handlery", `${p.inlineHandlers}x on*= (CSP unsafe-inline).`);
  const mixed = [...p.scripts, ...p.styles, ...p.links].filter((u) => u.startsWith("http://"));
  if (pageUrl.startsWith("https://") && mixed.length) add("high", "Mixed content", `${mixed.length} odkazu pres http://.`, mixed.slice(0, 3).join(", "));
  const extScripts = p.scripts.filter((u) => /^https?:\/\//.test(u) && !u.includes(new URL(pageUrl).hostname));
  if (extScripts.length) add("info", "Externi skripty", `${extScripts.length} cizich skriptu (SRI?).`, extScripts.slice(0, 3).join(", "));
  return { parsed: p, findings: out };
}

export function auditHeaders(headers, pageUrl) {
  const out = []; const h = (n) => headers.get(n);
  for (const [name, label, sev] of SECURITY_HEADERS) {
    if (name === "x-frame-options" && (h("content-security-policy") || "").includes("frame-ancestors")) continue;
    if (!h(name)) out.push(finding(sev, "bezpecnost", `Chybi hlavicka ${label}`, `Odpoved neobsahuje ${name}.`, pageUrl));
  }
  const hsts = h("strict-transport-security") || "";
  if (hsts && !/max-age=(\d{7,})/.test(hsts)) out.push(finding("medium", "bezpecnost", "Slabe HSTS", "max-age < 10000000 nebo chybi.", hsts));
  const csp = h("content-security-policy") || "";
  if (/unsafe-inline/.test(csp)) out.push(finding("medium", "bezpecnost", "CSP unsafe-inline", "Oslabuje ochranu proti XSS.", csp.slice(0, 200)));
  if (/unsafe-eval/.test(csp)) out.push(finding("medium", "bezpecnost", "CSP unsafe-eval", "Povoluje eval().", csp.slice(0, 200)));
  if (h("server") && /\d/.test(h("server"))) out.push(finding("low", "bezpecnost", "Server prozrazuje verzi", h("server")));
  if (h("x-powered-by")) out.push(finding("low", "bezpecnost", "X-Powered-By prozrazuje technologii", h("x-powered-by")));
  if ((h("access-control-allow-origin") || "") === "*") out.push(finding("medium", "bezpecnost", "CORS *", "Access-Control-Allow-Origin: * na strance."));
  const ct = h("content-type") || "";
  if (ct.includes("text/html") && !/charset=/i.test(ct)) out.push(finding("low", "obsah", "Content-Type bez charset", ct));
  if (!h("cache-control")) out.push(finding("low", "vykon", "Chybi Cache-Control", "Prohlizec si cache ridi sam."));
  if (!h("content-encoding")) out.push(finding("low", "vykon", "Bez komprese", "Chybi Content-Encoding (gzip/br)."));
  const cookies = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];
  for (const c of cookies) {
    const name = c.split("=")[0];
    if (pageUrl.startsWith("https://") && !/;\s*Secure/i.test(c)) out.push(finding("high", "bezpecnost", "Cookie bez Secure", name));
    if (!/;\s*HttpOnly/i.test(c)) out.push(finding("medium", "bezpecnost", "Cookie bez HttpOnly", name));
    if (!/;\s*SameSite/i.test(c)) out.push(finding("medium", "bezpecnost", "Cookie bez SameSite", name));
  }
  return out;
}

async function fetchRead(url, { timeout = 15000, method = "GET", redirect = "follow" } = {}) {
  const t0 = performance.now();
  const res = await fetch(url, {
    method, redirect, signal: AbortSignal.timeout(timeout),
    headers: { "user-agent": "SynthesisAudit/1.0 (read-only; Klara)", accept: "*/*" },
  });
  const body = method === "HEAD" ? "" : await res.text();
  return { res, body, ms: Math.round(performance.now() - t0), finalUrl: res.url || url };
}

export async function tlsInfo(hostname, port = 443, timeout = 10000) {
  return new Promise((resolve) => {
    const sock = tls.connect({ host: hostname, port, servername: hostname, timeout }, () => {
      const cert = sock.getPeerCertificate();
      const info = {
        protocol: sock.getProtocol(), cipher: sock.getCipher()?.name,
        issuer: cert.issuer?.O || cert.issuer?.CN, subject: cert.subject?.CN,
        validFrom: cert.valid_from, validTo: cert.valid_to,
        daysLeft: cert.valid_to ? Math.floor((new Date(cert.valid_to) - Date.now()) / 864e5) : null,
        san: cert.subjectaltname,
      };
      sock.end(); resolve(info);
    });
    sock.on("error", (e) => resolve({ error: e.message }));
    sock.on("timeout", () => { sock.destroy(); resolve({ error: "timeout" }); });
  });
}

export async function auditTarget(target, opts = {}) {
  const { maxPages = 25, timeout = 15000, crawl = true } = opts;
  const findings = []; const pages = [];
  const base = new URL(target.url);
  const result = { name: target.name, url: target.url, checkedAt: new Date().toISOString(), dns: {}, tls: null, pages, findings };

  try { result.dns.a = await dns.resolve4(base.hostname); } catch (e) { result.dns.aError = e.code; }
  try { result.dns.aaaa = await dns.resolve6(base.hostname); } catch { result.dns.aaaa = []; }
  try { result.dns.mx = (await dns.resolveMx(base.hostname)).map((m) => m.exchange); } catch { result.dns.mx = []; }
  try { result.dns.txt = (await dns.resolveTxt(base.hostname)).map((t) => t.join("")); } catch { result.dns.txt = []; }
  if (!result.dns.a?.length) findings.push(finding("critical", "dostupnost", "DNS bez A zaznamu", base.hostname));
  const spf = result.dns.txt.find((t) => t.startsWith("v=spf1"));
  if (result.dns.mx.length && !spf) findings.push(finding("medium", "mail", "Chybi SPF", "MX existuje, SPF TXT ne."));
  try {
    const dmarc = (await dns.resolveTxt(`_dmarc.${base.hostname}`)).map((t) => t.join(""));
    result.dns.dmarc = dmarc;
    if (!dmarc.some((t) => t.startsWith("v=DMARC1"))) findings.push(finding("medium", "mail", "Chybi DMARC", `_dmarc.${base.hostname}`));
  } catch { if (result.dns.mx.length) findings.push(finding("medium", "mail", "Chybi DMARC", `_dmarc.${base.hostname}`)); }
  try { result.dns.caa = await dns.resolveCaa(base.hostname); } catch { result.dns.caa = []; }
  if (!result.dns.caa.length) findings.push(finding("low", "bezpecnost", "Chybi CAA", "Kdokoliv muze vydat certifikat pro domenu."));

  if (base.protocol === "https:") {
    result.tls = await tlsInfo(base.hostname);
    if (result.tls.error) findings.push(finding("info", "tls", "TLS detail NOT_VERIFIED", `Prime TLS spojeni selhalo (${result.tls.error.slice(0,120)}); HTTPS pres fetch overuje zvlast.`));
    else {
      if (result.tls.daysLeft !== null && result.tls.daysLeft < 21)
        findings.push(finding(result.tls.daysLeft < 7 ? "critical" : "high", "tls", "Certifikat brzy vyprsi", `${result.tls.daysLeft} dni, do ${result.tls.validTo}`));
      if (["TLSv1", "TLSv1.1"].includes(result.tls.protocol))
        findings.push(finding("high", "tls", "Stary TLS protokol", result.tls.protocol));
    }
    // HTTP -> HTTPS presmerovani
    try {
      const http = await fetchRead(`http://${base.hostname}/`, { timeout, redirect: "manual" });
      const loc = http.res.headers.get("location") || "";
      if (![301, 302, 307, 308].includes(http.res.status) || !loc.startsWith("https://"))
        findings.push(finding("high", "bezpecnost", "HTTP nepresmerovava na HTTPS", `status ${http.res.status}, location ${loc || "-"}`));
    } catch (e) { findings.push(finding("info", "dostupnost", "HTTP port neodpovida", e.message)); }
  }

  // Hlavni stranka + crawl stejno-origin odkazu (jen GET, limit).
  const queue = [target.url]; const seen = new Set();
  while (queue.length && pages.length < (crawl ? maxPages : 1)) {
    const url = queue.shift();
    if (seen.has(url)) continue; seen.add(url);
    let page;
    try { page = await fetchRead(url, { timeout }); }
    catch (e) { findings.push(finding("critical", "dostupnost", "Stranka nedostupna", e.message, url)); continue; }
    const { res, body, ms, finalUrl } = page;
    const info = { url, finalUrl, status: res.status, ms, bytes: Buffer.byteLength(body),
      contentType: res.headers.get("content-type"), redirected: finalUrl !== url };
    pages.push(info);
    if (res.status >= 400) { findings.push(finding(res.status >= 500 ? "critical" : "high", "dostupnost", `HTTP ${res.status}`, url)); continue; }
    if (ms > 3000) findings.push(finding("medium", "vykon", "Pomala odpoved", `${ms} ms`, url));
    else if (ms > 1500) findings.push(finding("low", "vykon", "Pomalejsi odpoved", `${ms} ms`, url));
    if (info.bytes > 500_000) findings.push(finding("medium", "vykon", "Velke HTML", `${info.bytes} B`, url));
    findings.push(...auditHeaders(res.headers, finalUrl).map((f) => ({ ...f, evidence: f.evidence || url })));
    if ((info.contentType || "").includes("text/html")) {
      const { parsed, findings: hf } = auditHtml(body, finalUrl);
      findings.push(...hf.map((f) => ({ ...f, evidence: f.evidence || url })));
      info.title = parsed.title; info.links = parsed.links.length;
      if (crawl) for (const href of parsed.links) {
        try {
          const u = new URL(href, finalUrl);
          if (u.origin === base.origin && !/\.(png|jpe?g|gif|svg|webp|css|js|pdf|zip|ico|woff2?)$/i.test(u.pathname)) {
            u.hash = ""; if (!seen.has(u.href)) queue.push(u.href);
          }
        } catch { /* neplatny odkaz */ }
      }
    }
  }

  // robots.txt, sitemap, manifest, security.txt, citlive cesty
  const probe = async (path) => { try { return await fetchRead(new URL(path, base).href, { timeout }); } catch { return null; } };
  const robots = await probe("/robots.txt");
  result.robots = robots ? { status: robots.res.status, bytes: robots.body.length } : null;
  if (!robots || robots.res.status !== 200) findings.push(finding("low", "seo", "Chybi robots.txt", `status ${robots?.res.status ?? "chyba"}`));
  else if (/Disallow:\s*\/\s*$/m.test(robots.body)) findings.push(finding("high", "seo", "robots.txt zakazuje cely web", "Disallow: /"));
  const sitemap = await probe("/sitemap.xml");
  result.sitemap = sitemap ? { status: sitemap.res.status, urls: (sitemap.body.match(/<loc>/g) || []).length } : null;
  if (!sitemap || sitemap.res.status !== 200) findings.push(finding("low", "seo", "Chybi sitemap.xml", `status ${sitemap?.res.status ?? "chyba"}`));
  const secTxt = await probe("/.well-known/security.txt");
  if (!secTxt || secTxt.res.status !== 200) findings.push(finding("info", "bezpecnost", "Chybi security.txt", "/.well-known/security.txt"));
  // Neexistujici stranka ma vracet 404, ne 200 (soft-404 / SPA fallback).
  const nf = await probe("/audit-neexistujici-stranka-404-test");
  if (nf && nf.res.status === 200) findings.push(finding("medium", "seo", "Soft-404", "Neexistujici URL vraci 200 (SPA fallback maskuje 404 i citlive cesty)."));
  result.sensitive = [];
  for (const path of SENSITIVE_PATHS) {
    const r = await probe(path);
    const status = r?.res.status ?? null;
    result.sensitive.push({ path, status });
    if (status === 200 && r.body.length > 0) {
      // SPA fallback vraci stejne HTML jako pro neexistujici URL: neni to unik souboru.
      const isFallback = nf && nf.res.status === 200 && Math.abs(r.body.length - nf.body.length) < 200
        && (r.res.headers.get("content-type") || "").includes("text/html");
      if (isFallback) findings.push(finding("medium", "bezpecnost", "Citliva cesta maskovana SPA fallbackem", `${path} vraci 200 HTML jako soft-404; skutecny soubor NOT_VERIFIED, server ma vracet 404.`));
      else findings.push(finding("critical", "bezpecnost", "Verejne citliva cesta", `${path} vraci 200 (${r.body.length} B). Obsah se nezaznamenava.`));
    }
  }
  result.summary = summarize(findings);
  return result;
}

export function summarize(findings) {
  const s = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const f of findings) s[f.severity] = (s[f.severity] || 0) + 1;
  return s;
}

export function toMarkdown(report) {
  const lines = [`# Audit webu Synthesis — ${report.generatedAt}`, "",
    "Jen cteni (GET), bez prihlasovani a bez zmen produkce.", ""];
  for (const t of report.targets) {
    lines.push(`## ${t.name} — ${t.url}`, "",
      `- Stranek zkontrolovano: ${t.pages.length}`,
      `- Nalezy: kriticke ${t.summary.critical}, vysoke ${t.summary.high}, stredni ${t.summary.medium}, nizke ${t.summary.low}, info ${t.summary.info}`,
      t.tls && !t.tls.error ? `- TLS: ${t.tls.protocol}, certifikat do ${t.tls.validTo} (${t.tls.daysLeft} dni), vydavatel ${t.tls.issuer}` : "- TLS: NOT_VERIFIED",
      `- robots.txt: ${t.robots?.status ?? "?"}, sitemap.xml: ${t.sitemap?.status ?? "?"} (${t.sitemap?.urls ?? 0} URL)`, "");
    for (const sev of ["critical", "high", "medium", "low", "info"]) {
      const fs = t.findings.filter((f) => f.severity === sev);
      if (!fs.length) continue;
      lines.push(`### ${sev} (${fs.length})`, "");
      for (const f of fs) lines.push(`- **[${f.area}] ${f.title}** — ${f.detail}${f.evidence ? ` (${f.evidence})` : ""}`);
      lines.push("");
    }
  }
  return lines.join("\n");
}

async function main(argv) {
  const opts = { maxPages: 25, timeout: 15000, crawl: true };
  const urls = []; let jsonOut, mdOut;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") jsonOut = argv[++i];
    else if (a === "--md") mdOut = argv[++i];
    else if (a === "--max-pages") opts.maxPages = Number(argv[++i]);
    else if (a === "--timeout") opts.timeout = Number(argv[++i]);
    else if (a === "--no-crawl") opts.crawl = false;
    else if (a === "--help" || a === "-h") { console.log("node tools/audit-webu.mjs [--json f] [--md f] [--max-pages N] [--no-crawl] [URL ...]"); return 0; }
    else urls.push(a);
  }
  const targets = urls.length ? urls.map((u) => ({ name: new URL(u).hostname, url: u })) : DEFAULT_TARGETS;
  const report = { generatedAt: new Date().toISOString(), targets: [] };
  for (const t of targets) {
    console.error(`Audituji ${t.name} ${t.url} ...`);
    report.targets.push(await auditTarget(t, opts));
  }
  const md = toMarkdown(report);
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(report, null, 2));
  if (mdOut) writeFileSync(mdOut, md);
  console.log(md);
  return report.targets.some((t) => t.summary.critical > 0) ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).then((c) => process.exit(c)).catch((e) => { console.error(e); process.exit(2); });
}
