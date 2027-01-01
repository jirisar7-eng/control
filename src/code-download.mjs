// Stažení kódu v administraci (Jiří 29. 12. 2026 20:34):
// balík celého kódu přesně živé verze jako funkce Controlu,
// ne příloha do chatu. Generuje se z běžícího kódu serveru,
// bez tajemství, s manifestem, SHA-256, návodem a nasazovacím
// skriptem. RBAC: majitel a Sofie vždy, kolegové podle role.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { gzipSync, deflateRawSync } from "node:zlib";

export const CODE_DOWNLOAD_ID = "CTRL-UI-7014";
export const CODE_DOWNLOAD_ENDPOINT =
  "/v1/admin/code-download";

// Role, které smí stahovat kód. Majitel a Sofie (hlavni-ai)
// vždy, Klára jako zástupkyně a Nela nasazení/QA podle role.
// Tester zařízení, dobrovolník a běžný uživatel ne.
export const CODE_DOWNLOAD_ROLES = [
  "majitel", "hlavni-ai", "zastupkyne-sofie",
  "druha-kolegyne", "clen-provoz",
];

export function codeDownloadRoleAllowed(role) {
  return CODE_DOWNLOAD_ROLES.includes(String(role ?? ""));
}

// Katalog projektů a služeb Synthesis pro stránku. Control
// je hotový (kód běží tady), ostatní pravdivě jako položky
// se stavem, dokud jejich kód nebude napojený stejně.
export const CODE_CATALOG = [
  { id: "synthesis-control", name: "SYNTHESIS | Control",
    kind: "služba", status: "hotovo" },
  { id: "tata-ma-pravo", name: "SYNTHESIS | Táta má právo",
    kind: "projekt", status: "připravuje se" },
  { id: "bezpecne-se-samem", name: "SYNTHESIS | Bezpečně se Samem",
    kind: "projekt", status: "připravuje se" },
  { id: "sid", name: "SYNTHESIS | SiD",
    kind: "služba", status: "připravuje se" },
  { id: "mail", name: "SYNTHESIS | Mail",
    kind: "služba", status: "připravuje se" },
  { id: "status", name: "SYNTHESIS | Status",
    kind: "služba", status: "připravuje se" },
  { id: "soubory", name: "SYNTHESIS | Soubory",
    kind: "služba", status: "připravuje se" },
  { id: "chat", name: "SYNTHESIS | Chat",
    kind: "služba", status: "připravuje se" },
  { id: "minihry", name: "SYNTHESIS | Samovy minihry",
    kind: "projekt", status: "připravuje se" },
  { id: "matematika", name: "SYNTHESIS | Matematika se Samem",
    kind: "projekt", status: "připravuje se" },
  { id: "cteni", name: "SYNTHESIS | Čtení se Samem",
    kind: "projekt", status: "připravuje se" },
  { id: "kalendar", name: "SYNTHESIS | Rodinný kalendář",
    kind: "projekt", status: "připravuje se" },
  { id: "piktos", name: "SYNTHESIS | Piktos",
    kind: "projekt", status: "připravuje se" },
  { id: "prvni-pomoc", name: "SYNTHESIS | První pomoc se Samem",
    kind: "projekt", status: "připravuje se" },
];

const SKIP_DIRS = new Set([
  "node_modules", ".git", "data", "zalohy", "backups",
  ".next", "dist", "coverage",
]);
const SKIP_FILE = /(^|\/)(\.env(\..*)?|.*\.sqlite3?(-wal|-shm)?|.*\.db|.*\.log|.*\.pid|.*\.pem|.*\.key|id_rsa.*|credentials(\..*)?|secrets(\..*)?)$/i;

export function collectCodeFiles(root) {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name));
      } else if (entry.isFile()) {
        const full = join(dir, entry.name);
        const rel = relative(root, full).split(sep).join("/");
        if (SKIP_FILE.test(rel)) continue;
        if (statSync(full).size > 25 * 1024 * 1024) continue;
        out.push({ rel, data: readFileSync(full) });
      }
    }
  };
  walk(root);
  out.sort((a, b) => a.rel.localeCompare(b.rel));
  return out;
}

const sha256 = (buf) =>
  createHash("sha256").update(buf).digest("hex");

function navodText(version) {
  return `# SYNTHESIS | Control ${version} — návod k nasazení

Balík obsahuje kompletní zdrojový kód přesně živé verze
${version}, stažený z administrace Controlu (Stažené kódu).
Žádná tajemství, tokeny ani hesla v něm nejsou.

## Co potřebuješ
- Node.js 22.5 nebo novější (ověř: node --version).
  Jiné závislosti nejsou, package.json nemá dependencies.
- Volný port, výchozí 8787.

## Nasazení jedním příkazem
1. Rozbal archiv (tar.gz nebo zip, jsou stejné).
2. V rozbalené složce spusť:

   ./NASAZENI/nasadit.sh

Skript sám zazálohuje předchozí instalaci, zkopíruje nový
kód, zachová data a .env, spustí Control, počká na health
a při selhání sám vrátí zálohu zpět (rollback).

Volitelně: PORT=8787 CIL=/opt/synthesis-control ./NASAZENI/nasadit.sh

## Konfigurace a tajemství
Šablona je NASAZENI/konfigurace.env.example. Skutečné
hodnoty patří jen do .env instalace a do trezoru, nikdy
do archivu, chatu ani Gitu. Admin účet založíš příkazem
node src/create-admin.mjs ve složce instalace.

## Ověření
- NASAZENI/SHA256SUMS.txt má SHA-256 každého souboru,
  ověříš: sha256sum -c NASAZENI/SHA256SUMS.txt
- NASAZENI/MANIFEST.json má verzi a počet souborů.
- Po nasazení health: curl http://127.0.0.1:8787/healthz
`;
}

function nasaditScript() {
  return `#!/bin/sh
# Nasazení SYNTHESIS | Control jedním příkazem: záloha
# předchozí instalace, kopie kódu, health kontrola a
# automatický rollback při selhání. Data a .env se drží.
set -eu
ZDE=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
CIL=\${CIL:-"$ZDE/../synthesis-control-live"}
PORT=\${PORT:-8787}
ZALOHY=\${ZALOHY:-"$CIL/../zalohy"}
RAZITKO=$(date +%Y%m%d-%H%M%S)
mkdir -p "$CIL" "$ZALOHY"
ZALOHA="$ZALOHY/zaloha-$RAZITKO"
if [ -f "$CIL/package.json" ]; then
  echo "Zálohuji předchozí instalaci do $ZALOHA"
  mkdir -p "$ZALOHA"
  cp -a "$CIL/." "$ZALOHA/"
fi
echo "Kopíruji nový kód do $CIL (data a .env zachovávám)"
if command -v rsync >/dev/null 2>&1; then
  rsync -a --exclude data --exclude .env --exclude zalohy "$ZDE/" "$CIL/"
else
  (cd "$ZDE" && tar cf - --exclude ./data --exclude ./.env .) | (cd "$CIL" && tar xf -)
fi
mkdir -p "$CIL/data"
if [ ! -f "$CIL/.env" ]; then
  cp "$ZDE/NASAZENI/konfigurace.env.example" "$CIL/.env"
  echo "Vytvořil jsem $CIL/.env ze šablony, doplň tajemství z trezoru."
fi
cd "$CIL"
if [ -f control.pid ] && kill -0 "$(cat control.pid)" 2>/dev/null; then
  kill "$(cat control.pid)" || true
  sleep 2
fi
echo "Spouštím Control na portu $PORT"
PORT="$PORT" HOST="\${HOST:-0.0.0.0}" CONTROL_DB_PATH="$CIL/data/synthesis-control.sqlite" \\
  nohup node src/index.mjs > control.log 2>&1 &
echo $! > control.pid
i=0
while [ $i -lt 30 ]; do
  if node -e "fetch('http://127.0.0.1:$PORT/healthz').then(r=>r.text()).then(t=>{console.log(t);process.exit(t.includes('\\"ok\\":true')||t.includes('\\"ok\\": true')?0:1)}).catch(()=>process.exit(1))"; then
    echo "HOTOVO: Control běží, health ok, port $PORT, záloha: $ZALOHA"
    exit 0
  fi
  i=$((i+1)); sleep 1
done
echo "CHYBA: health se neozval, vracím zálohu zpět" >&2
kill "$(cat control.pid)" 2>/dev/null || true
if [ -d "$ZALOHA" ]; then
  rm -rf "$CIL"
  mkdir -p "$CIL"
  cp -a "$ZALOHA/." "$CIL/"
  echo "Rollback hotový ze zálohy $ZALOHA" >&2
fi
exit 1
`;
}

function konfiguraceText() {
  return `# Konfigurace SYNTHESIS | Control — šablona bez tajemství.
# Zkopíruj jako .env do složky instalace a doplň skutečné
# hodnoty z trezoru. Nikdy .env neposílej do chatu ani Gitu.
PORT=8787
HOST=0.0.0.0
CONTROL_DB_PATH=./data/synthesis-control.sqlite
# Nouzový admin token (tajemství z trezoru, jinak prázdné):
CONTROL_ADMIN_TOKEN=
# Volitelné služby, bez hodnot je funkce vypnutá:
# MAIL_*, MINIO_*, GEMINI_API_KEY a další podle README.
`;
}

// Balík přesně živé verze z běžícího kódu (root = složka
// serveru). Vrací soubory včetně NASAZENI/ a manifest.
export function buildCodePackage(root, version) {
  const prefix = `synthesis-control-${version}`;
  const files = collectCodeFiles(root)
    .filter((f) => !f.rel.startsWith("NASAZENI/"));
  const manifest = {
    id: CODE_DOWNLOAD_ID,
    name: "SYNTHESIS | Control",
    version,
    generatedAt: new Date().toISOString(),
    endpoint: CODE_DOWNLOAD_ENDPOINT,
    files: files.length + 5,
    secrets: "žádná, konfigurace jen šablona",
  };
  const sums = files.map((f) => `${sha256(f.data)}  ${f.rel}`);
  const extra = [
    { rel: "NASAZENI/NAVOD.md",
      data: Buffer.from(navodText(version)) },
    { rel: "NASAZENI/nasadit.sh",
      data: Buffer.from(nasaditScript()), mode: 0o755 },
    { rel: "NASAZENI/konfigurace.env.example",
      data: Buffer.from(konfiguraceText()) },
    { rel: "NASAZENI/MANIFEST.json",
      data: Buffer.from(JSON.stringify(manifest, null, 2)) },
  ];
  for (const f of extra) sums.push(`${sha256(f.data)}  ${f.rel}`);
  extra.push({ rel: "NASAZENI/SHA256SUMS.txt",
    data: Buffer.from(sums.join("\n") + "\n") });
  const all = [...files, ...extra]
    .map((f) => ({ ...f, rel: `${prefix}/${f.rel}` }));
  return { prefix, manifest, files: all };
}

// --- tar.gz (ustar) bez závislostí ---
function tarHeader(name, size, mode) {
  const h = Buffer.alloc(512, 0);
  h.write(name.slice(0, 100), 0, 100, "utf8");
  h.write((mode ?? 0o644).toString(8).padStart(7, "0") + "\0", 100);
  h.write("0000000\0", 108);
  h.write("0000000\0", 116);
  h.write(size.toString(8).padStart(11, "0") + "\0", 124);
  h.write("00000000000\0", 136);
  h.write("        ", 148);
  h.write("0", 156);
  h.write("ustar\0", 257);
  h.write("00", 263);
  if (name.length > 100) {
    let cut = name.indexOf("/", name.length - 101);
    if (cut < 0 || cut > 155) cut = name.lastIndexOf("/", 155);
    h.write(name.slice(0, cut), 345, 155, "utf8");
    h.fill(0, 0, 100);
    h.write(name.slice(cut + 1), 0, 100, "utf8");
  }
  let sum = 0;
  for (const b of h) sum += b;
  h.write(sum.toString(8).padStart(6, "0") + "\0 ", 148);
  return h;
}

export function tarGz(files) {
  const parts = [];
  for (const f of files) {
    parts.push(tarHeader(f.rel, f.data.length, f.mode));
    parts.push(f.data);
    const pad = (512 - (f.data.length % 512)) % 512;
    if (pad) parts.push(Buffer.alloc(pad, 0));
  }
  parts.push(Buffer.alloc(1024, 0));
  return gzipSync(Buffer.concat(parts), { level: 9 });
}

// --- zip (deflate) bez závislostí ---
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++)
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf)
    c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function zipArchive(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.rel, "utf8");
    const crc = crc32(f.data);
    const packed = deflateRawSync(f.data, { level: 9 });
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(f.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, packed);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(0x0314, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(f.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(((f.mode ?? 0o644) << 16) >>> 0, 38);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += local.length + name.length + packed.length;
  }
  const centralSize = centrals.reduce((s, b) => s + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

let cache = null;

// Vygenerovaný balík živé verze, cache podle verze.
export function codePackageArchives(root, version) {
  if (cache && cache.version === version) return cache;
  const pkg = buildCodePackage(root, version);
  const targz = tarGz(pkg.files);
  const zip = zipArchive(pkg.files);
  cache = {
    version,
    manifest: pkg.manifest,
    targz: { name: `${pkg.prefix}-komplet.tar.gz`,
      data: targz, sha256: sha256(targz) },
    zip: { name: `${pkg.prefix}-komplet.zip`,
      data: zip, sha256: sha256(zip) },
  };
  return cache;
}
