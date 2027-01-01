// Katalog APK z prefixu apk/ v úložišti (proud D,
// položky 4 a 47 znovuotevřených 52): pravdivě jen
// z metadat seznamu objektů. Verze se čte z názvu
// souboru, SHA-256 jen když je etag skutečně 64 hex
// znaků nebo existuje postranní .sha256 soubor (jeho
// obsah seznam objektů nenese, takže se hlásí jen
// jeho klíč, ne vymyšlený otisk). Nic se nemaže ani
// nestahuje; katalog je jen čtení.

export const APK_PREFIX = "apk/";

// Očekávané produkční APK podle ověření 29. 12. 2026
// (položka 4: v prefixu byly jen Chat/testovací APK,
// chyběly Sam, Matematika, Minihry, Dashboard).
// expectedVersion = nejnovější známá vydaná verze k datu
// ověření; při každém vydání aktualizovat spolu s nahráním
// APK + .sha256 do prefixu, jinak katalog pravdivě hlásí
// stale/missing místo falešného „úplný“.
export const APK_EXPECTED_APPS = [
  { id: "bezpecne-se-samem", name: "Bezpečně se Samem",
    expectedVersion: "1.20.10", // /api/version 29. 12. 2026
    match: /bezpecne|zachranar|(^|-)sam(-|$)/ },
  { id: "matematika-se-samem", name: "Matematika se Samem",
    expectedVersion: "0.9.9",
    match: /matematika/ },
  { id: "samovy-minihry", name: "Samovy minihry",
    expectedVersion: "0.19.8",
    match: /minihry/ },
  { id: "synthesis-dashboard", name: "SYNTHESIS | Dashboard",
    expectedVersion: "0.1.12",
    match: /dashboard/ },
  { id: "synthesis-chat", name: "SYNTHESIS | Chat",
    expectedVersion: "1.0.18",
    match: /synthesis-chat|(^|-)chat(-|$)/ },
];

const VERSION_RE = /[-_ ]v?(\d+\.\d+(?:\.\d+){0,2})(?:[-_].*)?\.apk$/i;
const SHA256_RE = /^[0-9a-f]{64}$/i;

export function parseApkObject(obj) {
  const key = String(obj?.key ?? "");
  if (!key.startsWith(APK_PREFIX) || !/\.apk$/i.test(key)) {
    return null;
  }
  const fileName = key.slice(APK_PREFIX.length);
  if (!fileName || fileName.includes("/")) return null;
  const versionMatch = fileName.match(VERSION_RE);
  const version = versionMatch ? versionMatch[1] : null;
  const app = versionMatch
    ? fileName.slice(0, versionMatch.index)
      .replace(/[-_ ]+$/, "").toLowerCase()
    : fileName.replace(/\.apk$/i, "").toLowerCase();
  const etag = String(obj?.etag ?? "")
    .replaceAll("&quot;", '"').replace(/^"|"$/g, "") || null;
  return {
    key,
    fileName,
    app: app || null,
    version,
    sizeBytes: Number.isFinite(Number(obj?.size))
      ? Number(obj.size) : null,
    lastModified: obj?.lastModified ?? null,
    etag,
    // Etag úložiště bývá MD5; za SHA-256 se smí vydávat
    // jen 64hex hodnota, jinak pravdivě null.
    sha256: etag && SHA256_RE.test(etag)
      ? etag.toLowerCase() : null,
    checksumFile: null,
  };
}

function compareVersions(a, b) {
  const pa = String(a ?? "").split(".").map(Number);
  const pb = String(b ?? "").split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}

export function buildApkCatalog(objects = []) {
  const list = Array.isArray(objects) ? objects : [];
  const checksumKeys = new Set(list
    .map((o) => String(o?.key ?? ""))
    .filter((k) => /\.apk\.sha256$/i.test(k)));
  const items = list.map(parseApkObject).filter(Boolean)
    .map((item) => ({
      ...item,
      checksumFile: checksumKeys.has(`${item.key}.sha256`)
        ? `${item.key}.sha256` : null,
    }))
    .sort((a, b) => String(b.lastModified ?? "")
      .localeCompare(String(a.lastModified ?? "")));
  const byApp = new Map();
  for (const item of items) {
    const group = byApp.get(item.app) ?? [];
    group.push(item);
    byApp.set(item.app, group);
  }
  const apps = [...byApp.entries()].map(([app, group]) => {
    const latest = [...group].sort((a, b) =>
      compareVersions(b.version, a.version) ||
      String(b.lastModified ?? "")
        .localeCompare(String(a.lastModified ?? "")))[0];
    return { app, count: group.length, latest,
      versions: group.map((i) => i.version).filter(Boolean) };
  }).sort((a, b) => String(a.app).localeCompare(String(b.app)));
  const expected = APK_EXPECTED_APPS.map((exp) => {
    const found = items.filter((i) => exp.match.test(i.app ?? ""));
    const latest = found.length ? [...found].sort((a, b) =>
      compareVersions(b.version, a.version) ||
      String(b.lastModified ?? "")
        .localeCompare(String(a.lastModified ?? "")))[0] : null;
    const latestVersion = latest?.version ?? null;
    const status = !latest ? "missing"
      : compareVersions(latestVersion, exp.expectedVersion) < 0
        ? "stale"
        : !(latest.sha256 || latest.checksumFile)
          ? "missing-checksum" : "current";
    const reg = APK_REGISTRY.find((e) => e.id === exp.id);
    return { id: exp.id, name: exp.name,
      present: found.length > 0, count: found.length,
      expectedVersion: exp.expectedVersion,
      latestVersion, status,
      latestKey: latest?.key ?? null,
      latestSha256: latest?.sha256 ?? reg?.sha256 ?? null,
      checksumFile: latest?.checksumFile ?? null,
      registry: reg ?? null,
      cardUrl: `/aplikace/#${exp.id}`,
      downloadUrl: `/aplikace/stahnout/${exp.id}` };
  });
  return {
    prefix: APK_PREFIX,
    total: items.length,
    otherObjects: list.length - items.length -
      checksumKeys.size,
    checksumFiles: checksumKeys.size,
    withVersion: items.filter((i) => i.version).length,
    withSha256: items.filter((i) => i.sha256).length,
    apps,
    expected,
    missingExpected: expected.filter((e) => !e.present)
      .map((e) => e.id),
    staleExpected: expected.filter((e) => e.status === "stale")
      .map((e) => e.id),
    completeness: {
      expectedTotal: expected.length,
      current: expected.filter((e) => e.status === "current").length,
      complete: expected.every((e) => e.status === "current"),
    },
    items,
    note: "Verze je z názvu souboru; SHA-256 jen z " +
      "64hex etagu, postranní .sha256 soubor se hlásí " +
      "klíčem bez obsahu. Chybějící očekávané APK " +
      "nejsou důkaz, že aplikace neexistuje jinde " +
      "(veřejné stažení), jen že v prefixu apk/ nejsou.",
  };
}

// Registr vydání APK (1. 1. 2027): údaje ověřené
// stažením APK z prefixu apk/ a zpětným SHA-256 proti
// postrannímu .sha256; verze, versionCode a balíček
// přečtené z AndroidManifest.xml každého souboru.
// Okruh: verejna = stažení i detaily veřejně;
// tym/pripravujeme = karta veřejně, detaily a stažení
// jen po přihlášení (session Controlu) nebo agentně.
export const APK_REGISTRY = [
  { id: "bezpecne-se-samem", name: "Bezpečně se Samem",
    circle: "verejna", accent: "#0e7c86", icon: "S",
    version: "1.20.10", versionCode: 12014,
    package: "cz.tatovacesta.malyzachranar",
    sizeBytes: 46398915,
    sha256: "34b774e8928747df8b3502553ad187bee41d4dfdc058c106a354cefebc49a44f",
    fileName: "bezpecne-se-samem-1.20.10.apk",
    key: "apk/bezpecne-se-samem-1.20.10.apk",
    date: "2026-12-29", signature: "SHA-256 ověřeno stažením",
    deviceTest: "čeká na test na zařízení (Tomáš)",
    descCz: "Děti se v klidné simulaci učí volat tísňová čísla 112, 150, 155 a 158.",
    descSk: "Deti sa v pokojnej simulácii učia volať tiesňové čísla 112, 150, 155 a 158.",
    notesCz: "Veřejná beta. Stažení je akce rodiče, instalaci potvrdí systémový instalátor Androidu.",
    notesSk: "Verejná beta. Stiahnutie je akcia rodiča, inštaláciu potvrdí systémový inštalátor Androidu." },
  { id: "matematika-se-samem", name: "Matematika se Samem",
    circle: "verejna", accent: "#6d4fc2", icon: "M",
    version: "0.9.9", versionCode: 21,
    package: "cz.tatovacesta.matematikasesamem",
    sizeBytes: 82590106,
    sha256: "38f6c0a022ea6e057db40df973df241ddee855e552a81a93f1fe6f91f2d1464e",
    fileName: "matematika-se-samem-0.9.9.apk",
    key: "apk/matematika-se-samem-0.9.9.apk",
    date: "2026-12-29", signature: "SHA-256 ověřeno stažením",
    deviceTest: "čeká na test na zařízení (Tomáš)",
    descCz: "Matematika hrou pro 1.–5. třídu, mise a světy se Samem.",
    descSk: "Matematika hrou pre 1.–5. triedu, misie a svety so Samom.",
    notesCz: "Vnitřní verze 0.9.9, veřejná alfa. Instalaci potvrdí systémový instalátor Androidu.",
    notesSk: "Vnútorná verzia 0.9.9, verejná alfa. Inštaláciu potvrdí systémový inštalátor Androidu." },
  { id: "samovy-minihry", name: "Samovy minihry",
    circle: "pripravujeme", accent: "#c2571b", icon: "H",
    version: "0.19.8", versionCode: 1908,
    package: "cz.tatovacesta.samovyminihry",
    sizeBytes: 8604350,
    sha256: "7ea7737c0daa07ae7b36a9d14c57b8b981d7ac7d3b7327b90a955b7f0a4ee2bd",
    fileName: "samovy-minihry-0.19.8.apk",
    key: "apk/samovy-minihry-0.19.8.apk",
    date: "2026-12-29", signature: "debug (ANDROIDD), SHA-256 ověřeno stažením",
    deviceTest: "čeká na test na zařízení (Tomáš)",
    descCz: "Krátké hry se Samem pro děti, připravujeme veřejnou verzi.",
    descSk: "Krátke hry so Samom pre deti, pripravujeme verejnú verziu.",
    notesCz: "Vnitřní verze, stažení jen pro tým po přihlášení.",
    notesSk: "Vnútorná verzia, stiahnutie len pre tím po prihlásení." },
  { id: "synthesis-chat", name: "SYNTHESIS | Chat",
    circle: "tym", accent: "#1b6ac2", icon: "C",
    version: "1.0.18", versionCode: 22,
    package: "cz.tatovacesta.synthesis.chat",
    sizeBytes: 580124,
    sha256: "cd96074e9a3508e1e53a1877860489a91e797ada8ed488c7fc5690c26268acea",
    fileName: "synthesis-chat-1.0.18.apk",
    key: "apk/synthesis-chat-1.0.18.apk",
    date: "2026-12-30", signature: "SHA-256 ověřeno stažením",
    deviceTest: "čeká na test na zařízení (Tomáš)",
    descCz: "Chat Synthesis pro tým a komunitu.",
    descSk: "Chat Synthesis pre tím a komunitu.",
    notesCz: "Jen pro tým, stažení po přihlášení.",
    notesSk: "Len pre tím, stiahnutie po prihlásení." },
  { id: "synthesis-dashboard", name: "SYNTHESIS | Dashboard",
    circle: "tym", accent: "#3a3f4a", icon: "D",
    version: "0.1.12", versionCode: 13,
    package: "cz.tatovacesta.synthesis.dashboard",
    sizeBytes: 75493,
    sha256: "72668ac387ed8daaa7071e1d088dda3c922f255fcff9f08917a575d94865f8ca",
    fileName: "synthesis-dashboard-0.1.12.apk",
    key: "apk/synthesis-dashboard-0.1.12.apk",
    date: "2026-12-29", signature: "debug, SHA-256 ověřeno stažením",
    deviceTest: "čeká na test na zařízení (Tomáš)",
    descCz: "Přehled Synthesis pro tým na mobilu a tabletu.",
    descSk: "Prehľad Synthesis pre tím na mobile a tablete.",
    notesCz: "Jen pro tým, stažení po přihlášení.",
    notesSk: "Len pre tím, stiahnutie po prihlásení." },
];

export function apkRegistryEntry(id) {
  return APK_REGISTRY.find((e) => e.id === id) ?? null;
}

export function apkPublicView(entry) {
  const pub = entry.circle === "verejna";
  const base = { id: entry.id, name: entry.name,
    circle: entry.circle, accent: entry.accent,
    cardUrl: `/aplikace/#${entry.id}`,
    downloadUrl: `/aplikace/stahnout/${entry.id}`,
    descCz: entry.descCz, descSk: entry.descSk };
  if (!pub) return { ...base, locked: true };
  return { ...base, locked: false, version: entry.version,
    versionCode: entry.versionCode, package: entry.package,
    sizeBytes: entry.sizeBytes, sha256: entry.sha256,
    fileName: entry.fileName, date: entry.date,
    signature: entry.signature, deviceTest: entry.deviceTest,
    notesCz: entry.notesCz, notesSk: entry.notesSk };
}

const esc = (s) => String(s ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const mb = (n) => `${(n / 1048576).toFixed(1).replace(".", ",")} MB`;

export function renderApkCatalogHtml(lang = "cs") {
  const sk = lang === "sk";
  const t = sk ? {
    title: "SYNTHESIS | Aplikácie",
    lead: "Všetky naše aplikácie na jednom mieste. Nie sme obchod, nič sa tu nepredáva.",
    download: "Stiahnuť APK", locked: "Stiahnutie po prihlásení",
    pub: "Verejná", prep: "Pripravujeme", team: "Len pre tím",
    version: "Verzia", size: "Veľkosť", date: "Dátum",
    install: "Android pri inštalácii mimo Google Play vždy ukáže potvrdenie v systémovom inštalátore. Stiahnutie detskej aplikácie je akcia rodiča.",
  } : {
    title: "SYNTHESIS | Aplikace",
    lead: "Všechny naše aplikace na jednom místě. Nejsme obchod, nic se tu neprodává.",
    download: "Stáhnout APK", locked: "Stažení po přihlášení",
    pub: "Veřejná", prep: "Připravujeme", team: "Jen pro tým",
    version: "Verze", size: "Velikost", date: "Datum",
    install: "Android při instalaci mimo Google Play vždy ukáže potvrzení v systémovém instalátoru. Stažení dětské aplikace je akce rodiče.",
  };
  const label = { verejna: t.pub, pripravujeme: t.prep, tym: t.team };
  const cards = APK_REGISTRY.map((e) => {
    const v = apkPublicView(e);
    const desc = sk ? e.descSk : e.descCz;
    const notes = sk ? e.notesSk : e.notesCz;
    const detail = v.locked ? "" : `
      <dl>
        <div><dt>${t.version}</dt><dd>${esc(e.version)} (${e.versionCode})</dd></div>
        <div><dt>${t.size}</dt><dd>${mb(e.sizeBytes)}</dd></div>
        <div><dt>${t.date}</dt><dd>${esc(e.date.split("-").reverse().map((x) => String(Number(x))).join(". "))}</dd></div>
      </dl>
      <p class="notes">${esc(notes)}</p>
      <p class="sha">SHA-256<br><code>${esc(e.sha256)}</code></p>`;
    return `<article class="card" id="${esc(e.id)}">
      <div class="head"><span class="icon" style="background:${esc(e.accent)}">${esc(e.icon)}</span>
      <div><h2>${esc(e.name)}</h2><span class="badge">${esc(label[e.circle])}</span></div></div>
      <p>${esc(desc)}</p>${detail}
      <a class="btn${v.locked ? " locked" : ""}" href="${esc(v.downloadUrl)}">${v.locked ? t.locked : t.download}</a>
    </article>`;
  }).join("\n");
  return `<!doctype html><html lang="${sk ? "sk" : "cs"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${esc(t.lead)}">
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#f4f6f8;color:#17202a}
header{background:#101820;color:#fff;padding:28px 20px}header h1{margin:0 0 8px;font-size:28px}
header p{margin:0;opacity:.85;max-width:640px}.lang{margin-top:14px}.lang a{color:#fff;margin-right:14px}
main{max-width:980px;margin:0 auto;padding:20px;display:grid;gap:16px}
@media(min-width:720px){main{grid-template-columns:1fr 1fr}}
.card{background:#fff;border:1px solid #dbe2e8;border-radius:16px;padding:20px}
.head{display:flex;gap:14px;align-items:center}.icon{width:52px;height:52px;border-radius:14px;color:#fff;
display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;flex:none}
h2{margin:0 0 6px;font-size:20px}.badge{background:#e8eef3;border-radius:999px;padding:3px 10px;font-size:13px}
dl{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}dt{color:#5a6a76;font-size:13px}dd{margin:2px 0;font-weight:600}
.sha code{word-break:break-all;font-size:12px}.btn{display:inline-flex;min-height:48px;align-items:center;
background:#0e7c86;color:#fff;text-decoration:none;border-radius:12px;padding:12px 20px;font-weight:700}
.btn.locked{background:#5a6a76}footer{max-width:980px;margin:0 auto;padding:0 20px 32px;color:#43525e}
@media(prefers-color-scheme:dark){body{background:#10161c;color:#e8eef3}.card{background:#18222c;border-color:#2a3947}
.badge{background:#24313e}dt,footer{color:#a9b8c4}}
</style></head><body>
<header><h1>${t.title}</h1><p>${esc(t.lead)}</p>
<nav class="lang"><a href="/aplikace/">Čeština</a><a href="/aplikace/?lang=sk">Slovenčina</a></nav></header>
<main>${cards}</main>
<footer><p>${esc(t.install)}</p></footer>
</body></html>`;
}
