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
    expectedVersion: "1.0.13",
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
    return { id: exp.id, name: exp.name,
      present: found.length > 0, count: found.length,
      expectedVersion: exp.expectedVersion,
      latestVersion, status,
      latestKey: latest?.key ?? null,
      latestSha256: latest?.sha256 ?? null,
      checksumFile: latest?.checksumFile ?? null };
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
