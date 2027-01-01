// Stažení a náhled balíčku práce (Jiří 30. 12. 2026
// 10:03): v detailu /balicky/<id>/ chybělo stažení
// artefaktu i náhled. Náhled ukazuje manifest, seznam
// souborů s velikostmi, SHA-256 a stav procesu; obsah
// souborů se nikdy nevrací a tajemství se nerozbalují
// (jen jména a velikosti z hlaviček taru). Stažení
// vydá artefakt z úložiště jen když SHA-256 sedí
// s registrem balíčku.
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";

export const BALIK_STAZENI_ID = "CTRL-UI-7024";
export const BALIK_NAHLED_ID = "CTRL-UI-7025";

// Artefakt balíčku žije v úložišti pod balicky/<jméno>.
// Jméno z registru se nikdy nepoužije jako cesta:
// jen bezpečné jméno souboru bez lomítek a teček navíc.
export function packageArtifactName(pkg) {
  const raw = String(pkg?.artifact ?? "").trim();
  const base = raw.split("/").pop() ?? "";
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.(tar\.gz|tgz|zip)$/
    .test(base) || base.includes("..")) return null;
  return base;
}

export function packageArtifactKey(pkg) {
  const name = packageArtifactName(pkg);
  return name ? `balicky/${name}` : null;
}

const SECRET_NAME =
  /(^|\/)(\.env(\..*)?|.*\.(pem|key|p12|pfx)|id_rsa.*|credentials(\..*)?|secrets?(\..*)?|.*token.*)$/i;

export function isSecretLikeName(name) {
  return SECRET_NAME.test(String(name ?? ""));
}

// Seznam položek taru (jméno + velikost) z hlaviček,
// bez čtení obsahu souborů. Strop položek i velikosti
// chrání náhled před obřím artefaktem.
export function tarListing(buffer, { maxEntries = 5000 } = {}) {
  const entries = [];
  let off = 0;
  let longName = null;
  while (off + 512 <= buffer.length &&
      entries.length < maxEntries) {
    const head = buffer.subarray(off, off + 512);
    if (head.every((b) => b === 0)) break;
    const str = (a, b) => head.subarray(a, b)
      .toString("utf8").replace(/\0.*$/, "").trim();
    const name = str(0, 100);
    const prefix = str(345, 500);
    const size = parseInt(str(124, 136) || "0", 8) || 0;
    const type = String.fromCharCode(head[156] || 48);
    const full = longName ||
      (prefix ? `${prefix}/${name}` : name);
    longName = null;
    const dataOff = off + 512;
    if (type === "L") {
      longName = buffer.subarray(dataOff, dataOff + size)
        .toString("utf8").replace(/\0.*$/, "");
    } else if (type === "0" || type === "\0" || type === "") {
      entries.push({ path: full.replace(/^\.\//, ""),
        sizeBytes: size,
        secretLike: isSecretLikeName(full) });
    }
    off = dataOff + Math.ceil(size / 512) * 512;
  }
  return entries;
}

export function artifactListing(data, name) {
  if (!data) return null;
  try {
    const raw = /\.zip$/i.test(name ?? "")
      ? null : gunzipSync(data, { maxOutputLength:
          512 * 1024 * 1024 });
    if (!raw) return null;
    return tarListing(raw);
  } catch { return null; }
}

export const PACKAGE_PROCESS = ["PREVZATO", "OVERENO",
  "OTESTOVANO", "BRANA", "NASAZENO", "HEALTH", "DUKAZ"];

// Náhled balíčku: manifest + soubory (manifest spojený
// se seznamem artefaktu podle cesty) + stav procesu +
// dostupnost artefaktu. Žádný obsah souborů.
export function packagePreview(pkg, artifact = {}) {
  const manifest = pkg?.manifest ?? null;
  const entries = artifact.entries ?? null;
  const byPath = new Map((entries ?? [])
    .map((e) => [e.path, e]));
  const manifestFiles = Array.isArray(manifest?.files)
    ? manifest.files : [];
  const files = manifestFiles.map((f) => {
    const hit = byPath.get(f.path) ??
      [...byPath.values()].find((e) =>
        e.path.endsWith("/" + f.path));
    return { path: f.path, sha256: f.sha256 ?? null,
      sizeBytes: f.sizeBytes ?? hit?.sizeBytes ?? null,
      inArtifact: entries ? Boolean(hit) : null,
      secretLike: isSecretLikeName(f.path) };
  });
  const known = new Set(files.map((f) => f.path));
  const extra = (entries ?? [])
    .filter((e) => !known.has(e.path) &&
      ![...known].some((p) => e.path.endsWith("/" + p)))
    .slice(0, 200)
    .map((e) => ({ path: e.path, sha256: null,
      sizeBytes: e.sizeBytes, inArtifact: true,
      secretLike: e.secretLike }));
  const stateIdx = PACKAGE_PROCESS.indexOf(pkg?.state);
  return {
    id: pkg?.id, title: pkg?.title, project: pkg?.project,
    author: pkg?.author || pkg?.actor,
    baseVersion: pkg?.baseVersion,
    targetVersion: pkg?.targetVersion,
    state: pkg?.state, stateLabel: pkg?.stateLabel,
    process: PACKAGE_PROCESS.map((s, i) => ({
      state: s,
      done: stateIdx >= 0 && i < stateIdx,
      current: pkg?.state === s })),
    returned: pkg?.state === "VRACENO",
    gate: { required: Boolean(pkg?.gateApprovalRequired),
      categories: pkg?.gateCategories ?? [],
      approvedBy: pkg?.gateApprovedBy || null,
      approvedAt: pkg?.gateApprovedAt || null },
    manifest: manifest ? {
      author: manifest.author ?? null,
      project: manifest.project ?? null,
      task: manifest.task ?? pkg?.taskRef ?? null,
      targetVersion: manifest.targetVersion ?? null,
      tests: manifest.tests ?? pkg?.testEvidence ?? null,
      evidence: manifest.evidence ??
        pkg?.proofEvidence ?? null,
      gate: manifest.gate ?? null,
      filesCount: manifestFiles.length } : null,
    files, extraFiles: extra,
    filesTotal: files.length + extra.length,
    artifact: {
      name: packageArtifactName(pkg),
      key: packageArtifactKey(pkg),
      sha256: pkg?.sha256 || null,
      available: Boolean(artifact.available),
      sizeBytes: artifact.sizeBytes ?? null,
      shaVerified: artifact.shaVerified ?? null,
      listingEntries: entries ? entries.length : null,
      downloadUrl:
        `/v1/admin/pravidla/balicky/${pkg?.id}/stazeni`,
      note: artifact.note ?? null },
    backup: pkg?.backup || null,
    rollback: pkg?.rollback || null,
    page: pkg?.page, endpoint: pkg?.endpoint,
  };
}

export function sha256Hex(data) {
  return createHash("sha256").update(data).digest("hex");
}

// --- Kopie balicku pro AI (Jiri 30. 12. 2026 12:34 az
// 12:36, CTRL-UI-7029): co nejkratsi strojovy text pro
// GPT (Karel, kopirovani do schranky, pripadne na casti
// pod 100 000 znaku) a pro Gemini (Bara, jeden md soubor
// ke stazeni bez deleni). Jen to, co AI potrebuje
// k verdiktu: manifest, zmenene soubory jako diff proti
// predchozi verzi (kdyz diff nejde, plne zneni jen
// zmenenych souboru z manifestu), dukazy zkracene na
// podstatne radky, zadne duplicity. Binarni, nezmenene
// a citlive soubory jen jmeno, velikost a SHA-256,
// obsah nikdy. Zadna tajemstvi, hodnoty z trezoru ani
// .env se nikdy neposilaji.
export const BALIK_KOPIE_AI_ID = "CTRL-UI-7029";
export const BALIK_KOPIE_AI_LIMIT = 100000;

const BINARY_EXT =
  /\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|tgz|apk|aab|woff2?|ttf|otf|mp3|mp4|mov|webm|sqlite3?|db|bin|exe|dll|so|dylib|class|jar)$/i;
const TEXT_EXT =
  /\.(mjs|cjs|js|ts|tsx|jsx|json|md|txt|html|css|py|sh|ya?ml|toml|xml|csv|sql|env\.example|gitignore|dockerignore)$/i;

// Obsah polozek taru jen pro kopii pro AI: bezpecne
// rozbaleni v pameti, stropy polozek i velikosti,
// cesty s .. se zahazuji, citlive jmeno nikdy obsah.
export function tarContents(buffer,
    { maxEntries = 5000, maxFileBytes = 4 * 1024 * 1024 } = {}) {
  const entries = [];
  let off = 0;
  let longName = null;
  while (off + 512 <= buffer.length &&
      entries.length < maxEntries) {
    const head = buffer.subarray(off, off + 512);
    if (head.every((b) => b === 0)) break;
    const str = (a, b) => head.subarray(a, b)
      .toString("utf8").replace(/\0.*$/, "").trim();
    const name = str(0, 100);
    const prefix = str(345, 500);
    const size = parseInt(str(124, 136) || "0", 8) || 0;
    const type = String.fromCharCode(head[156] || 48);
    const full = (longName ||
      (prefix ? `${prefix}/${name}` : name))
      .replace(/^\.\//, "");
    longName = null;
    const dataOff = off + 512;
    if (type === "L") {
      longName = buffer.subarray(dataOff, dataOff + size)
        .toString("utf8").replace(/\0.*$/, "");
    } else if ((type === "0" || type === "\0" ||
        type === "") && full &&
        !full.split("/").includes("..") &&
        !full.startsWith("/")) {
      entries.push({ path: full, sizeBytes: size,
        secretLike: isSecretLikeName(full),
        data: size <= maxFileBytes
          ? buffer.subarray(dataOff, dataOff + size)
          : null });
    }
    off = dataOff + Math.ceil(size / 512) * 512;
  }
  return entries;
}

export function artifactContents(data, name) {
  if (!data || /\.zip$/i.test(name ?? "")) return null;
  try {
    return tarContents(gunzipSync(data,
      { maxOutputLength: 512 * 1024 * 1024 }));
  } catch { return null; }
}

function entryText(entry) {
  if (!entry?.data || entry.secretLike) return null;
  if (BINARY_EXT.test(entry.path)) return null;
  if (entry.data.subarray(0, 8192).includes(0)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true })
      .decode(entry.data);
  } catch { return null; }
}

// Obrana do hloubky: i v textovem souboru se hodnota
// zjevneho tajemstvi nahradi, klic zustava videt.
export function redactSecretValues(text) {
  return String(text ?? "").replace(
    /((?:api[_-]?key|access[_-]?token|auth[_-]?token|password|passwd|secret|private[_-]?key)\s*[:=]\s*["'])([^"'\s]{8,})(["'])/gi,
    "$1<redigovano>$3");
}

// Dukaz na podstatne radky: dedup, klicove radky,
// pravdive oznacene zkraceni, zadny tichy orez.
export function shortenEvidence(text, max = 1600) {
  const seen = new Set();
  const lines = String(text ?? "").split(/\r?\n/)
    .map((l) => l.trim()).filter((l) => {
      if (!l || seen.has(l)) return false;
      seen.add(l); return true;
    });
  const joined = lines.join("\n");
  if (joined.length <= max) return joined;
  const key = lines.filter((l) =>
    /PASS|health|sha-?256|verze|test|dukaz|důkaz|zaloha|záloha|rollback|nasazen|endpoint|registr|skipped|selhan/i
      .test(l));
  const picked = [...new Set(
    [...lines.slice(0, 3), ...key])];
  let out = "";
  for (const l of picked) {
    if (out.length + l.length + 1 > max) break;
    out += (out ? "\n" : "") + l;
  }
  return out + `\n[zkraceno ${joined.length}->${out.length} znaku, podstatne radky]`;
}

// Myers diff radku s kontextem 3; kdyz je zmena moc
// velka, vrati null a volajici posle plne zneni.
export function unifiedDiff(oldText, newText, path) {
  const a = String(oldText).split("\n");
  const b = String(newText).split("\n");
  if (a[a.length - 1] === "") a.pop();
  if (b[b.length - 1] === "") b.pop();
  let pre = 0;
  while (pre < a.length && pre < b.length &&
      a[pre] === b[pre]) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre &&
      a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  const am = a.slice(pre, a.length - suf);
  const bm = b.slice(pre, b.length - suf);
  if (!am.length && !bm.length) return "";
  const CAP = 2500;
  const N = am.length, M = bm.length;
  let ops = null;
  if (N + M <= CAP) {
    ops = [...am.map((l) => ["-", l]),
      ...bm.map((l) => ["+", l])];
    // Maly stred: presny LCS neni potreba, ale pro
    // citelnost diffu ho spocitame dynamicky.
    if (N * M <= 400000) {
      const dp = Array.from({ length: N + 1 },
        () => new Uint32Array(M + 1));
      for (let i = N - 1; i >= 0; i--)
        for (let j = M - 1; j >= 0; j--)
          dp[i][j] = am[i] === bm[j]
            ? dp[i + 1][j + 1] + 1
            : Math.max(dp[i + 1][j], dp[i][j + 1]);
      ops = [];
      let i = 0, j = 0;
      while (i < N && j < M) {
        if (am[i] === bm[j]) { ops.push([" ", am[i]]); i++; j++; }
        else if (dp[i + 1][j] >= dp[i][j + 1]) {
          ops.push(["-", am[i]]); i++;
        } else { ops.push(["+", bm[j]]); j++; }
      }
      while (i < N) ops.push(["-", am[i++]]);
      while (j < M) ops.push(["+", bm[j++]]);
    }
  } else {
    // Velky soubor, mala zmena: Myers s limitem D.
    const max = CAP;
    const off = max;
    let v = new Int32Array(2 * max + 1);
    const trace = [];
    let found = -1;
    outer:
    for (let d = 0; d <= max; d++) {
      trace.push(v.slice());
      for (let k = -d; k <= d; k += 2) {
        let x = (k === -d ||
            (k !== d && v[k - 1 + off] < v[k + 1 + off]))
          ? v[k + 1 + off] : v[k - 1 + off] + 1;
        let y = x - k;
        while (x < N && y < M && am[x] === bm[y]) { x++; y++; }
        v[k + off] = x;
        if (x >= N && y >= M) { found = d; break outer; }
      }
    }
    if (found < 0) return null;
    ops = [];
    let x = N, y = M;
    for (let d = found; d > 0; d--) {
      const vv = trace[d];
      const k = x - y;
      const prevK = (k === -d ||
          (k !== d && vv[k - 1 + off] < vv[k + 1 + off]))
        ? k + 1 : k - 1;
      const prevX = vv[prevK + off];
      const prevY = prevX - prevK;
      while (x > prevX && y > prevY) {
        ops.push([" ", am[x - 1]]); x--; y--;
      }
      if (x === prevX) { ops.push(["+", bm[y - 1]]); y--; }
      else { ops.push(["-", am[x - 1]]); x--; }
    }
    while (x > 0 && y > 0) {
      ops.push([" ", am[x - 1]]); x--; y--;
    }
    ops.reverse();
  }
  const ctxPre = a.slice(Math.max(0, pre - 3), pre)
    .map((l) => [" ", l]);
  const ctxSuf = suf
    ? a.slice(a.length - suf, a.length - suf + 3)
      .map((l) => [" ", l]) : [];
  const all = [...ctxPre, ...ops, ...ctxSuf];
  // Dlouhe nezmenene useky uvnitr zkrátit na kontext.
  const out = [`--- a/${path}`, `+++ b/${path}`];
  let i = 0;
  while (i < all.length) {
    if (all[i][0] === " ") {
      let j = i;
      while (j < all.length && all[j][0] === " ") j++;
      const run = all.slice(i, j);
      if (run.length > 6 && i > 0 && j < all.length) {
        for (const [, l] of run.slice(0, 3)) out.push(" " + l);
        out.push(`@@ … ${run.length - 6} nezmenenych radku … @@`);
        for (const [, l] of run.slice(-3)) out.push(" " + l);
      } else {
        for (const [, l] of run) out.push(" " + l);
      }
      i = j;
    } else {
      out.push(all[i][0] + all[i][1]);
      i++;
    }
  }
  return out.join("\n");
}

const normPath = (p) => String(p ?? "")
  .replace(/^\.\//, "").replace(/^\//, "");

// Sestavi kopii. readBase(path) -> text predchozi verze
// nebo null (z artefaktu predchoziho balicku, pripadne
// z beziciho kodu, kdyz je zakladni verze ziva).
export function buildPackageAiCopy(pkg, artifact = {}) {
  const manifest = pkg?.manifest ?? null;
  const entries = artifact.entries ?? null;
  const readBase = artifact.readBase ?? null;
  const findEntry = (path) => {
    const p = normPath(path);
    return (entries ?? []).find((e) =>
      normPath(e.path) === p ||
      normPath(e.path).endsWith("/" + p)) ?? null;
  };
  const manifestFiles = Array.isArray(manifest?.files)
    ? manifest.files : [];
  const changedPaths = new Set(
    manifestFiles.map((f) => normPath(f.path)));
  const sections = [];
  let diffCount = 0, fullCount = 0, metaChanged = 0;
  for (const f of manifestFiles) {
    const path = normPath(f.path);
    const entry = findEntry(path);
    const sha = f.sha256 ||
      (entry?.data ? sha256Hex(entry.data) : "-");
    const size = f.sizeBytes ?? entry?.sizeBytes ?? "-";
    const head = (mode) => `-- ${path}|${size}|${sha}|${mode}`;
    if (isSecretLikeName(path) || entry?.secretLike) {
      sections.push(head("meta-citlive-jmeno-obsah-nikdy"));
      metaChanged++; continue;
    }
    const text = entry ? entryText(entry) : null;
    if (!entry) {
      sections.push(head("meta-neni-v-artefaktu"));
      metaChanged++; continue;
    }
    if (text === null) {
      sections.push(head(entry.data
        ? "meta-binarni" : "meta-velky-soubor"));
      metaChanged++; continue;
    }
    const clean = redactSecretValues(text);
    const base = readBase ? readBase(path) : null;
    if (typeof base === "string") {
      if (base === text) {
        sections.push(head("meta-beze-zmeny-proti-zakladu"));
        metaChanged++; continue;
      }
      const diff = unifiedDiff(
        redactSecretValues(base), clean, path);
      if (diff && diff.length < clean.length) {
        sections.push(head("diff") + "\n" + diff);
        diffCount++; continue;
      }
    }
    sections.push(head("plne-zneni") + "\n" + clean);
    fullCount++;
  }
  // Nezmenene a ostatni soubory artefaktu: jen seznam
  // se SHA, obsah se neposila (uplnost nelze).
  const metaLines = [];
  for (const e of entries ?? []) {
    const p = normPath(e.path);
    if ([...changedPaths].some((c) =>
        p === c || p.endsWith("/" + c))) continue;
    const sha = e.data ? sha256Hex(e.data) : "-";
    metaLines.push(`${p}|${e.sizeBytes}|${sha}|` +
      (e.secretLike ? "citlive-jmeno"
        : BINARY_EXT.test(p) ? "binarni" : "nezmeneny"));
  }
  const ev = (label, value, seen) => {
    const v = shortenEvidence(value);
    if (!v || seen.has(v)) return null;
    seen.add(v);
    return `${label}=${v}`;
  };
  const seenEv = new Set();
  // Audit NEOK: kopie pro AI musí vždy nést manifest
  // včetně seznamu souborů, nikdy prázdno. Chybí-li
  // manifest v registru, sestaví se pravdivě
  // z registru a artefaktu s výčtem toho, co chybí;
  // balíček se tím nevydává za úplný.
  const entryFiles = (entries ?? []).map((e) => ({
    path: normPath(e.path), sizeBytes: e.sizeBytes,
    sha256: e.data ? sha256Hex(e.data) : null }));
  const fileList = manifestFiles.length
    ? manifestFiles.map((f) => {
        const hit = entryFiles.find((e) =>
          e.path === normPath(f.path) ||
          e.path.endsWith("/" + normPath(f.path)));
        return { path: normPath(f.path),
          sha256: f.sha256 ?? hit?.sha256 ?? null,
          sizeBytes: f.sizeBytes ??
            hit?.sizeBytes ?? null }; })
    : entryFiles;
  const manifestMissing = Array.isArray(
      pkg?.manifestMissing)
    ? pkg.manifestMissing
    : [...(!manifest ? ["manifest"] : []),
       ...(!fileList.length ? ["soubory"] : []),
       ...(!pkg?.artifact ? ["artefakt .tar.gz"] : []),
       ...(!/^[0-9a-f]{64}$/i.test(pkg?.sha256 ?? "")
         ? ["SHA-256 artefaktu"] : [])];
  const manifestOut = manifest
    ? { ...manifest, files: fileList,
        ...(manifestMissing.length
          ? { manifestMissing } : {}) }
    : { author: pkg?.author || pkg?.actor || null,
        project: pkg?.project || null,
        task: pkg?.taskRef || pkg?.title || null,
        baseVersion: pkg?.baseVersion || null,
        targetVersion: pkg?.targetVersion || null,
        artifact: pkg?.artifact || null,
        sha256: pkg?.sha256 || null,
        files: fileList,
        tests: pkg?.testEvidence || null,
        evidence: pkg?.proofEvidence || null,
        gate: null,
        manifestMissing,
        note: "manifest v registru chybi; sestaveno " +
          "z registru a artefaktu, balicek neni uplny" };
  const fileListLines = fileList.length
    ? fileList.map((f) =>
        `${f.path}|${f.sizeBytes ?? "-"}|` +
        `${f.sha256 ?? "-"}`)
    : ["- zadne soubory v manifestu ani artefaktu; " +
       "duvod: " + (manifestMissing.join(", ") ||
         "seznam souboru neni k dispozici") +
       "; kopie neni dukazem hotoveho balicku"];
  const lines = [
    "SYNTHESIS-BALICEK-PRO-AI v1 CTRL-UI-7029",
    `id=${pkg?.id} titul=${pkg?.title ?? ""}`,
    `projekt=${pkg?.project ?? manifest?.project ?? ""} autor=${pkg?.author || pkg?.actor || manifest?.author || ""}`,
    `verze=${pkg?.baseVersion || "?"}->${pkg?.targetVersion || manifest?.targetVersion || "?"} stav=${pkg?.state ?? ""}`,
    `artefakt=${packageArtifactName(pkg) ?? pkg?.artifact ?? "-"} sha256=${pkg?.sha256 || "-"} velikost=${artifact.sizeBytes ?? "-"} shaOvereno=${artifact.shaVerified === true ? "ano" : artifact.shaVerified === false ? "NESSEDI" : "neovereno"} vUlozisti=${artifact.available ? "ano" : "ne"}`,
    ...(artifact.note ? [`poznamka-artefakt=${artifact.note}`] : []),
    `proces=${PACKAGE_PROCESS.join(">")} aktualni=${pkg?.state ?? ""}`,
    `brana=${manifest?.gate ?? ""} schvaleni=${pkg?.gateApprovalRequired ? (pkg?.gateApprovedBy ? `schvalil ${pkg.gateApprovedBy} ${pkg.gateApprovedAt}` : "ceka") : "nevyzadovano"}`,
    `zaloha=${pkg?.backup || manifest?.backup || "-"} rollback=${pkg?.rollback || manifest?.rollback || "-"}`,
    ev("testy", pkg?.testEvidence || manifest?.tests, seenEv),
    ev("dukaz", pkg?.proofEvidence || manifest?.evidence, seenEv),
    ev("nasazeni", pkg?.deployEvidence, seenEv),
    `manifest=${JSON.stringify(manifestOut)}`,
    ...(manifestMissing.length
      ? [`manifest-neuplny=chybi: ${manifestMissing.join(", ")}; stav ${pkg?.state ?? ""} neni dukazem hotoveho balicku`]
      : []),
    "pokyn=Verdikt PASS / OK S NALEZY / NEOK jen k predlozenemu rozsahu, nalezy P0-P3 s dukazem, NO EVIDENCE = NO CLAIM, nic nenasazuj ani neautorizuj. Zmenene soubory jsou diff proti zakladni verzi, kdyz to slo, jinak plne zneni jen zmenenych; nezmenene a binarni jsou v seznamu se SHA bez obsahu, citlive jmeno nikdy obsah.",
    `==SEZNAM-SOUBORU ${fileList.length} (jmeno|velikost|sha256)==`,
    ...fileListLines,
    `==ZMENENE ${manifestFiles.length} (diff ${diffCount}, plne ${fullCount}, meta ${metaChanged})==`,
    ...(sections.length ? sections
      : ["- zadne zmenene soubory k predlozeni; " +
         "viz SEZNAM-SOUBORU a manifest-neuplny vyse"]),
    `==NEZMENENE-A-OSTATNI-META ${metaLines.length} (jmeno|velikost|sha256|druh, obsah se neposila)==`,
    ...(metaLines.length ? metaLines
      : ["- zadne dalsi soubory v artefaktu"]),
    `==KONEC ${pkg?.id} sha256-artefaktu=${pkg?.sha256 || "-"}==`,
  ].filter((l) => l !== null);
  const text = lines.join("\n") + "\n";
  return { text, changed: manifestFiles.length,
    diffCount, fullCount, metaChanged,
    metaOnly: metaLines.length,
    filesListed: fileList.length,
    manifest: manifestOut, manifestMissing };
}

// Deleni do schranky: kazda cast bezpecne pod limitem
// vcetne hlavicky s poradim, celkovym poctem a SHA celku.
export function splitAiCopy(text, pkg,
    limit = BALIK_KOPIE_AI_LIMIT) {
  const sha = sha256Hex(Buffer.from(text));
  const reserve = 420;
  const chunkSize = Math.max(1000, limit - reserve);
  const chunks = [];
  for (let i = 0; i < text.length; i += chunkSize) {
    chunks.push(text.slice(i, i + chunkSize));
  }
  if (!chunks.length) chunks.push("");
  const total = chunks.length;
  const parts = chunks.map((chunk, i) => {
    const head = `[BALICEK ${pkg?.id} CAST ${i + 1}/${total} ` +
      `sha256-celku=${sha} znaku-celku=${text.length}]\n` +
      (total > 1 && i + 1 < total
        ? `Pokyn AI: pockej na vsechny casti (${i + 1}/${total}), ` +
          "zatim nehodnot, jen potvrd prijeti casti.\n"
        : total > 1
          ? "Pokyn AI: posledni cast, ted hodnot cely balicek.\n"
          : "Pokyn AI: jedina cast, hodnot cely balicek.\n");
    const foot = `\n[KONEC CASTI ${i + 1}/${total} ${pkg?.id}]`;
    return head + chunk + foot;
  });
  return { sha256: sha, chars: text.length,
    partLimit: limit, parts, total };
}
