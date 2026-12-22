// Obchod (free store) v Synthesis Controlu — lokální příprava
// 21. 12. 2026 podle 03-PIPELINE-CONTROL-OBCHOD.md §6, pilot
// Matematika se Samem. Control je jediný zdroj pravdy: obchodní
// profil produktu + záznam vydání -> vydávací manifest (schema
// v1, stejný tvar jako generátor store metadat ve vlně).
//
// Brány (fail-closed):
// - připravit profil/návrh vydání smí neomezený admin (člověk
//   v session, nouzový token) nebo plný agentní token Sofie;
// - schválit, označit publikované a stáhnout smí JEN člověk-
//   neomezený administrátor přihlášený session. Agentní token
//   sám nevydává, ani plný (druhá pojistka je v dispatchi
//   konektoru v server.mjs, akce store.publish);
// - schválení váže versionCode + SHA-256 NEPODEPSANÉHO vstupu
//   (unsignedSha256) + otisk jádra manifestu; změna profilu/vydání
//   po schválení publikaci zablokuje (otisk nesedí), návrh po
//   schválení nejde editovat;
// - sémantika SHA (P1 sjednoceno 21. 12. 2026, manifest schema
//   v2): unsigned_sha256/unsigned_size_bytes = vstup předložený
//   podpisové službě, na něj váže schválení člověka i claim;
//   signed_sha256/signed_size_bytes = podepsaná APK zapsaná až
//   při consume podpisové služby, teprve ona patří do publikace,
//   F-Droid repa a obchodů. Starý sloupec sha256/size_bytes je
//   jen zpětně kompatibilní alias unsigned hodnot (aditivní
//   migrace, backfill), nové kódy čtou explicitní pole. Otisk
//   jádra manifestu signed pole vylučuje, takže zápis podepsaného
//   SHA po consume vazbu schválení nerozbije; publikace bez
//   signed_sha256 a spotřebovaného lístku neprojde.
// - veřejný řádek (status/launcher) nese jen stav publikovano,
//   verzi a odkazy do obchodů — nikdy SHA, schválení ani chyby.
//
// Nic tu nepublikuje ven: publikace vlny (APK, F-Droid repo,
// Uptodown/APKPure upload) běží mimo Control podle manifestu;
// „označit publikované“ je zápis dokončené vlny člověkem.

import { createHash } from "node:crypto";

export const STORE_STAVY = ["navrh", "schvaleno", "publikovano", "stazeno"];
// Allowlists drží stejné hodnoty jako generátor store metadat
// (free-store-2026-12-21/generator); rozšíření = vědomá změna
// na obou místech, generátor ve vlně je poslední autorita.
export const STORE_KATEGORIE = [
  "Education", "Games", "Kids", "Health", "Multimedia", "Navigation",
  "Phone & SMS", "Productivity", "Reading", "Science & Education",
  "Social", "Sports & Health", "System", "Time", "Writing",
];
export const STORE_LICENCE = [
  "MIT", "Apache-2.0", "GPL-3.0-or-later", "GPL-3.0-only",
  "AGPL-3.0-or-later", "MPL-2.0", "BSD-3-Clause", "EUPL-1.2",
];
export const STORE_ANTI_FEATURES = [
  "Ads", "Tracking", "NonFreeNet", "NonFreeAdd", "NonFreeDep",
  "UpstreamNonFree", "NonFreeAssets", "KnownVuln", "NoSourceSince",
  "ApplicationDebuggable", "TetheredNet",
];
export const STORE_LOCALES = ["cs-CZ", "sk-SK", "en-US"];
export const STORE_LIMITY = {
  title: 50, shortDescription: 80, fullDescription: 4000, changelog: 500,
};

const PACKAGE_ID_RE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VERZE_RE = /^\d+\.\d+\.\d+$/;
const SHA256_RE = /^[a-f0-9]{64}$/;
const COMMIT_RE = /^[a-f0-9]{40}$/;
const WAVE_RE = /^SYN-VLNA-\d{4}-\d{2}-\d{2}$/;

function text(x) { return typeof x === "string" ? x.trim() : ""; }
function isObj(x) {
  return x !== null && typeof x === "object" && !Array.isArray(x);
}
export function isHttpsUrl(value) {
  if (typeof value !== "string" || !value || value.length > 500) {
    return false;
  }
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password &&
      u.hostname.includes(".");
  } catch { return false; }
}
function isTatovacestaUrl(value) {
  if (!isHttpsUrl(value)) return false;
  const host = new URL(value).hostname.toLowerCase();
  return host === "tatovacesta.cz" || host.endsWith(".tatovacesta.cz");
}

// ------------------------------------------------------------ DB

export function ensureStoreTables(db) {
  // Aditivní idempotentní migrace jako skupina v 1.20.25;
  // návrat kódu tabulky nechá bez škody být. Výchozí stav je
  // prázdný/skrytý: seed nic nezakládá ani nepublikuje.
  db.exec(`
    CREATE TABLE IF NOT EXISTS store_profil (
      product_id TEXT PRIMARY KEY REFERENCES products(product_id),
      manifest_product_id TEXT NOT NULL,
      package_id TEXT NOT NULL,
      licence TEXT NOT NULL,
      kategorie_json TEXT NOT NULL DEFAULT '[]',
      anti_features_json TEXT NOT NULL DEFAULT '[]',
      min_vek INTEGER NOT NULL DEFAULT 0,
      s_dospelym INTEGER NOT NULL DEFAULT 0,
      cilova_skupina TEXT NOT NULL DEFAULT '',
      popisy_json TEXT NOT NULL DEFAULT '{}',
      grafika_json TEXT NOT NULL DEFAULT '{}',
      source_repo TEXT NOT NULL DEFAULT '',
      privacy_url_cs TEXT NOT NULL DEFAULT '',
      privacy_url_sk TEXT NOT NULL DEFAULT '',
      store_url_fdroid TEXT NOT NULL DEFAULT '',
      store_url_uptodown TEXT NOT NULL DEFAULT '',
      store_url_apkpure TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS store_vydani (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT NOT NULL REFERENCES products(product_id),
      version_name TEXT NOT NULL,
      zakladni_version_code INTEGER NOT NULL,
      version_code INTEGER NOT NULL,
      wave_id TEXT,
      stav TEXT NOT NULL DEFAULT 'navrh'
        CHECK (stav IN ('navrh','schvaleno','publikovano','stazeno')),
      sha256 TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      unsigned_sha256 TEXT,
      unsigned_size_bytes INTEGER,
      signed_sha256 TEXT,
      signed_size_bytes INTEGER,
      signed_at TEXT,
      cert_sha256 TEXT NOT NULL,
      source_commit TEXT NOT NULL,
      apk_soubor TEXT NOT NULL,
      apk_url TEXT NOT NULL,
      release_notes_json TEXT NOT NULL DEFAULT '{}',
      schvaleni_role TEXT,
      schvalil TEXT,
      schvaleno_kdy TEXT,
      schvaleni_version_code INTEGER,
      schvaleni_sha256 TEXT,
      schvaleni_manifest_sha256 TEXT,
      schvaleni_generace INTEGER NOT NULL DEFAULT 0,
      published_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      created_by TEXT NOT NULL DEFAULT '',
      UNIQUE (product_id, version_code)
    );
    CREATE INDEX IF NOT EXISTS idx_store_vydani_stav
      ON store_vydani(product_id, stav, version_code);
  `);
  // Aditivní migrace existující DB (schema v2 SHA): sloupce se
  // přidají, unsigned se doplní ze starého sha256 (= vstup pro
  // podpis, jediná dosavadní sémantika). Návrat kódu sloupce
  // nechá být; signed zůstává NULL do consume.
  const cols = new Set(db.prepare(
    "PRAGMA table_info(store_vydani)").all().map((r) => r.name));
  const add = (name, ddl) => {
    if (!cols.has(name)) {
      db.exec(`ALTER TABLE store_vydani ADD COLUMN ${name} ${ddl}`);
    }
  };
  add("unsigned_sha256", "TEXT");
  add("unsigned_size_bytes", "INTEGER");
  add("signed_sha256", "TEXT");
  add("signed_size_bytes", "INTEGER");
  add("signed_at", "TEXT");
  add("schvaleni_generace", "INTEGER NOT NULL DEFAULT 0");
  db.exec(`UPDATE store_vydani
      SET unsigned_sha256 = sha256
      WHERE unsigned_sha256 IS NULL;
    UPDATE store_vydani
      SET unsigned_size_bytes = size_bytes
      WHERE unsigned_size_bytes IS NULL;`);
}

// -------------------------------------------------------- oprávnění

// Připravit (profil, návrh vydání, editace návrhu): neomezený
// rozsah a člověk/token/plný agent. Omezený účet jen čte své.
export function storeCanPrepare(auth) {
  return Boolean(auth) && auth.projectScope === "all" &&
    (auth.kind === "session" || auth.kind === "token" ||
     (auth.kind === "agent" && auth.fullAdmin === true));
}
// Schválit / označit publikované / stáhnout: jen člověk-
// neomezený administrátor v session. Agentní token sám
// nevydává (ani plný), nouzový token také ne.
export function storeCanApprove(auth) {
  return Boolean(auth) && auth.kind === "session" &&
    auth.projectScope === "all";
}

// -------------------------------------------------------- validace

export function validateStoreProfilInput(body) {
  if (!isObj(body)) return { error: "invalid_body" };
  const chyby = [];
  if (!SLUG_RE.test(text(body.manifestProductId)) ||
      text(body.manifestProductId).length > 64) {
    chyby.push("manifestProductId musí být slug produktu registru (např. matematika-se-samem)");
  }
  if (!PACKAGE_ID_RE.test(text(body.packageId))) {
    chyby.push("packageId musí být reverzní doména");
  }
  if (!STORE_LICENCE.includes(body.licence)) {
    chyby.push(`licence musí být SPDX z allowlistu: ${STORE_LICENCE.join(", ")}`);
  }
  if (!Array.isArray(body.kategorie) || !body.kategorie.length ||
      body.kategorie.some((k) => !STORE_KATEGORIE.includes(k))) {
    chyby.push("kategorie musí být neprázdný seznam z allowlistu F-Droidu");
  }
  const anti = body.antiFeatures ?? [];
  if (!Array.isArray(anti) ||
      anti.some((a) => !STORE_ANTI_FEATURES.includes(a))) {
    chyby.push("antiFeatures musí být seznam známých anti-features");
  }
  const vek = isObj(body.vek) ? body.vek : {};
  if (!Number.isInteger(vek.minVek) || vek.minVek < 0 || vek.minVek > 18) {
    chyby.push("vek.minVek musí být celé číslo 0–18");
  } else if (vek.minVek < 13 && vek.sDospelym !== true) {
    chyby.push("u dětí pod 13 let musí být vek.sDospelym=true");
  }
  const popisy = isObj(body.popisy) ? body.popisy : {};
  for (const locale of STORE_LOCALES) {
    const p = popisy[locale];
    if (!isObj(p)) { chyby.push(`popisy.${locale} chybí`); continue; }
    if (!text(p.title) || text(p.title).length > STORE_LIMITY.title) {
      chyby.push(`popisy.${locale}.title 1–${STORE_LIMITY.title} znaků`);
    }
    if (!text(p.shortDescription) ||
        text(p.shortDescription).length > STORE_LIMITY.shortDescription) {
      chyby.push(`popisy.${locale}.shortDescription 1–${STORE_LIMITY.shortDescription} znaků`);
    }
    if (!text(p.fullDescription) ||
        text(p.fullDescription).length > STORE_LIMITY.fullDescription) {
      chyby.push(`popisy.${locale}.fullDescription 1–${STORE_LIMITY.fullDescription} znaků`);
    }
  }
  const grafika = isObj(body.grafika) ? body.grafika : {};
  if (grafika.ikona !== "images/icon.png") {
    chyby.push("grafika.ikona musí být images/icon.png (512×512 PNG)");
  }
  if (!Array.isArray(grafika.screenshoty) ||
      grafika.screenshoty.length < 2 ||
      grafika.screenshoty.some((s, i) =>
        s !== `images/phoneScreenshots/${i + 1}.png`)) {
    chyby.push("grafika.screenshoty: aspoň 2, cesty images/phoneScreenshots/N.png");
  }
  if (!/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(text(body.sourceRepo))) {
    chyby.push("sourceRepo musí být https://github.com/<vlastnik>/<repo>");
  }
  for (const [key, label] of [
    ["privacyUrlCs", "privacyUrlCs"], ["privacyUrlSk", "privacyUrlSk"],
  ]) {
    if (body[key] && !isTatovacestaUrl(text(body[key]))) {
      chyby.push(`${label} musí být https na tatovacesta.cz nebo subdoméně`);
    }
  }
  for (const key of ["storeUrlFdroid", "storeUrlUptodown", "storeUrlApkpure"]) {
    if (body[key] && !isHttpsUrl(text(body[key]))) {
      chyby.push(`${key} musí být https URL nebo prázdné`);
    }
  }
  if (chyby.length) return { error: "store_profil_invalid", chyby };
  return {
    values: {
      manifest_product_id: text(body.manifestProductId),
      package_id: text(body.packageId),
      licence: body.licence,
      kategorie_json: JSON.stringify(body.kategorie),
      anti_features_json: JSON.stringify(anti),
      min_vek: vek.minVek,
      s_dospelym: vek.sDospelym === true ? 1 : 0,
      cilova_skupina: text(vek.cilovaSkupina).slice(0, 200),
      popisy_json: JSON.stringify(Object.fromEntries(
        STORE_LOCALES.map((l) => [l, {
          title: text(popisy[l].title),
          shortDescription: text(popisy[l].shortDescription),
          fullDescription: text(popisy[l].fullDescription),
        }]))),
      grafika_json: JSON.stringify({
        ikona: grafika.ikona, screenshoty: grafika.screenshoty,
      }),
      source_repo: text(body.sourceRepo),
      privacy_url_cs: text(body.privacyUrlCs),
      privacy_url_sk: text(body.privacyUrlSk),
      store_url_fdroid: text(body.storeUrlFdroid),
      store_url_uptodown: text(body.storeUrlUptodown),
      store_url_apkpure: text(body.storeUrlApkpure),
    },
  };
}

export function validateStoreVydaniInput(body, profil) {
  if (!isObj(body)) return { error: "invalid_body" };
  if (!profil) {
    return { error: "store_profil_missing",
      chyby: ["nejdřív založte obchodní profil produktu"] };
  }
  const chyby = [];
  if (!VERZE_RE.test(text(body.versionName))) {
    chyby.push("versionName musí být X.Y.Z");
  }
  if (!Number.isInteger(body.zakladniVersionCode) ||
      body.zakladniVersionCode <= 0) {
    chyby.push("zakladniVersionCode musí být kladné celé číslo");
  }
  const versionCode = Number.isInteger(body.zakladniVersionCode)
    ? body.zakladniVersionCode * 10 + 1 : null;
  if (body.versionCode !== undefined && body.versionCode !== versionCode) {
    chyby.push(`versionCode store flavoru musí být zakladniVersionCode*10+1 (${versionCode})`);
  }
  if (body.waveId != null && body.waveId !== "" &&
      !WAVE_RE.test(text(body.waveId))) {
    chyby.push("waveId musí být SYN-VLNA-RRRR-MM-NN nebo null");
  }
  // Vstup pro podpis: explicitní unsignedSha256; staré sha256 je
  // alias téhož pole a při obou musí sedět (jinak nejednoznačné).
  const unsignedSha256 = text(body.unsignedSha256 ?? body.sha256);
  if (body.unsignedSha256 !== undefined &&
      body.sha256 !== undefined &&
      text(body.unsignedSha256) !== text(body.sha256)) {
    chyby.push("unsignedSha256 a sha256 se liší; sha256 je jen alias nepodepsaného vstupu");
  }
  if (!SHA256_RE.test(unsignedSha256.toLowerCase()) ||
      unsignedSha256 !== unsignedSha256.toLowerCase()) {
    chyby.push("unsignedSha256 musí být 64 malých hex znaků z nepodepsané APK");
  }
  const unsignedSizeBytes = body.unsignedSizeBytes ?? body.sizeBytes;
  if (body.unsignedSizeBytes !== undefined &&
      body.sizeBytes !== undefined &&
      body.unsignedSizeBytes !== body.sizeBytes) {
    chyby.push("unsignedSizeBytes a sizeBytes se liší; sizeBytes je jen alias nepodepsaného vstupu");
  }
  if (!Number.isInteger(unsignedSizeBytes) || unsignedSizeBytes <= 0) {
    chyby.push("unsignedSizeBytes musí být kladné celé číslo");
  }
  // Podepsané SHA smí zapsat jen consume podpisové služby,
  // nikdy příprava vydání (jinak by šlo publikovat bez podpisu).
  if (body.signedSha256 !== undefined ||
      body.signedSizeBytes !== undefined) {
    chyby.push("signedSha256/signedSizeBytes zapisuje jen podpisová služba při consume");
  }
  if (!SHA256_RE.test(text(body.certSha256).toLowerCase())) {
    chyby.push("certSha256 musí být otisk podpisového certifikátu (64 hex)");
  }
  if (body.podpisTyp !== undefined && body.podpisTyp !== "release") {
    chyby.push('podpisTyp musí být "release" (debug APK do obchodu nepatří)');
  }
  if (!COMMIT_RE.test(text(body.sourceCommit))) {
    chyby.push("sourceCommit musí být plný 40hex SHA commitu buildu");
  }
  const apkSoubor =
    `${profil.manifestProductId}-${text(body.versionName)}-store.apk`;
  if (body.apkSoubor !== undefined && body.apkSoubor !== apkSoubor) {
    chyby.push(`apkSoubor musí být ${apkSoubor}`);
  }
  if (!isTatovacestaUrl(text(body.apkUrl)) ||
      !text(body.apkUrl).endsWith(`/${apkSoubor}`)) {
    chyby.push(`apkUrl musí být https na tatovacesta.cz/…/${apkSoubor}`);
  }
  const notes = isObj(body.releaseNotes) ? body.releaseNotes : {};
  for (const locale of STORE_LOCALES) {
    const n = text(notes[locale]);
    if (!n || n.length > STORE_LIMITY.changelog) {
      chyby.push(`releaseNotes.${locale} 1–${STORE_LIMITY.changelog} znaků`);
    }
  }
  if (chyby.length) return { error: "store_vydani_invalid", chyby };
  return {
    values: {
      version_name: text(body.versionName),
      zakladni_version_code: body.zakladniVersionCode,
      version_code: versionCode,
      wave_id: text(body.waveId) || null,
      sha256: unsignedSha256,
      size_bytes: unsignedSizeBytes,
      unsigned_sha256: unsignedSha256,
      unsigned_size_bytes: unsignedSizeBytes,
      cert_sha256: text(body.certSha256).toLowerCase(),
      source_commit: text(body.sourceCommit),
      apk_soubor: apkSoubor,
      apk_url: text(body.apkUrl),
      release_notes_json: JSON.stringify(Object.fromEntries(
        STORE_LOCALES.map((l) => [l, text(notes[l])]))),
    },
  };
}

// ------------------------------------------------------------ pohledy

function parseJson(raw, fallback) {
  try { return JSON.parse(raw); } catch { return fallback; }
}

export function storeProfilView(row) {
  if (!row) return null;
  return {
    productId: row.product_id,
    manifestProductId: row.manifest_product_id,
    packageId: row.package_id,
    licence: row.licence,
    kategorie: parseJson(row.kategorie_json, []),
    antiFeatures: parseJson(row.anti_features_json, []),
    vek: {
      minVek: Number(row.min_vek),
      sDospelym: Number(row.s_dospelym) === 1,
      cilovaSkupina: row.cilova_skupina ?? "",
    },
    popisy: parseJson(row.popisy_json, {}),
    grafika: parseJson(row.grafika_json, {}),
    sourceRepo: row.source_repo ?? "",
    privacyUrlCs: row.privacy_url_cs ?? "",
    privacyUrlSk: row.privacy_url_sk ?? "",
    storeUrlFdroid: row.store_url_fdroid ?? "",
    storeUrlUptodown: row.store_url_uptodown ?? "",
    storeUrlApkpure: row.store_url_apkpure ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by ?? "",
  };
}

export function storeVydaniView(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    productId: row.product_id,
    versionName: row.version_name,
    zakladniVersionCode: Number(row.zakladni_version_code),
    versionCode: Number(row.version_code),
    waveId: row.wave_id ?? null,
    stav: row.stav,
    // sha256/sizeBytes = deprecated alias unsigned vstupu.
    sha256: row.unsigned_sha256 ?? row.sha256,
    sizeBytes: Number(row.unsigned_size_bytes ?? row.size_bytes),
    unsignedSha256: row.unsigned_sha256 ?? row.sha256,
    unsignedSizeBytes: Number(
      row.unsigned_size_bytes ?? row.size_bytes),
    signedSha256: row.signed_sha256 ?? null,
    signedSizeBytes: row.signed_size_bytes == null
      ? null : Number(row.signed_size_bytes),
    signedAt: row.signed_at ?? null,
    schvaleniGenerace: Number(row.schvaleni_generace ?? 0),
    certSha256: row.cert_sha256,
    sourceCommit: row.source_commit,
    apkSoubor: row.apk_soubor,
    apkUrl: row.apk_url,
    releaseNotes: parseJson(row.release_notes_json, {}),
    tag: `v${row.version_name}-store.${row.version_code}`,
    schvaleni: row.schvalil ? {
      role: row.schvaleni_role,
      schvalil: row.schvalil,
      kdy: row.schvaleno_kdy,
      versionCode: Number(row.schvaleni_version_code),
      sha256: row.schvaleni_sha256,
      unsignedSha256: row.schvaleni_sha256,
      manifestSha256: row.schvaleni_manifest_sha256,
      generace: Number(row.schvaleni_generace ?? 0),
    } : null,
    publishedAt: row.published_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by ?? "",
  };
}

export function getStoreProfil(db, productId) {
  const row = db.prepare(
    "SELECT * FROM store_profil WHERE product_id = ?").get(productId);
  return storeProfilView(row);
}
export function listStoreProfily(db) {
  return db.prepare(
    "SELECT * FROM store_profil ORDER BY product_id").all()
    .map(storeProfilView);
}
export function getStoreVydani(db, id) {
  const row = db.prepare(
    "SELECT * FROM store_vydani WHERE id = ?").get(id);
  return storeVydaniView(row);
}
export function listStoreVydani(db) {
  return db.prepare(
    "SELECT * FROM store_vydani ORDER BY product_id, version_code DESC")
    .all().map(storeVydaniView);
}

// ------------------------------------------------------------ manifest

// Vydávací manifest schema v2 — jediný zdroj pravdy pro vlnu
// (fastlane, F-Droid metadata, GitHub Release, upload checklisty
// Uptodown/APKPure se generují z něj, nikdy ručně podruhé).
export function storeManifest(profil, vydani) {
  if (!profil || !vydani) return null;
  return {
    schemaVersion: 2,
    productId: profil.manifestProductId,
    packageId: profil.packageId,
    flavor: "store",
    vlastniUpdater: false,
    versionName: vydani.versionName,
    zakladniVersionCode: vydani.zakladniVersionCode,
    versionCode: vydani.versionCode,
    stav: vydani.stav,
    waveId: vydani.waveId,
    publishedAt: vydani.publishedAt,
    schvaleni: vydani.schvaleni ? {
      role: vydani.schvaleni.role,
      schvalil: vydani.schvaleni.schvalil,
      kdy: vydani.schvaleni.kdy,
      versionCode: vydani.schvaleni.versionCode,
      unsignedSha256: vydani.schvaleni.unsignedSha256,
    } : null,
    apkSoubor: vydani.apkSoubor,
    apkUrl: vydani.apkUrl,
    unsignedSha256: vydani.unsignedSha256,
    unsignedSizeBytes: vydani.unsignedSizeBytes,
    signedSha256: vydani.signedSha256 ?? null,
    signedSizeBytes: vydani.signedSizeBytes ?? null,
    podpis: { typ: "release", certSha256: vydani.certSha256 },
    sourceRepo: profil.sourceRepo,
    sourceCommit: vydani.sourceCommit,
    licence: profil.licence,
    kategorie: profil.kategorie,
    antiFeatures: profil.antiFeatures,
    vek: profil.vek,
    popisy: profil.popisy,
    releaseNotes: vydani.releaseNotes,
    grafika: profil.grafika,
  };
}

// Otisk jádra manifestu bez stavových polí: schválení váže
// konkrétní obsah (popisy, artefakt, verze), ne jen SHA APK.
// Změna profilu po schválení otisk změní a publikace se zastaví.
export function storeManifestCoreSha256(manifest) {
  if (!manifest) return null;
  // Signed pole jsou výsledek podpisu, ne schvalovaný obsah:
  // vyloučením z jádra zápis při consume vazbu nerozbije.
  const { stav, publishedAt, schvaleni,
    signedSha256, signedSizeBytes, ...core } = manifest;
  return createHash("sha256")
    .update(JSON.stringify(core)).digest("hex");
}

// Kontrola manifestu v Controlu (zrcadlo pravidel generátoru;
// generátor ve vlně zůstává poslední autoritou vč. registru
// produktů a prefixu APK URL).
export function validateStoreManifest(manifest) {
  const chyby = [];
  if (!manifest) return ["manifest chybí (profil nebo vydání neexistuje)"];
  const profilCheck = validateStoreProfilInput({
    manifestProductId: manifest.productId,
    packageId: manifest.packageId,
    licence: manifest.licence,
    kategorie: manifest.kategorie,
    antiFeatures: manifest.antiFeatures,
    vek: manifest.vek,
    popisy: manifest.popisy,
    grafika: manifest.grafika,
    sourceRepo: manifest.sourceRepo,
  });
  if (profilCheck.chyby) chyby.push(...profilCheck.chyby);
  if (manifest.flavor !== "store" || manifest.vlastniUpdater !== false) {
    chyby.push("store flavor musí mít vlastniUpdater=false");
  }
  if (manifest.versionCode !== manifest.zakladniVersionCode * 10 + 1) {
    chyby.push("versionCode musí být zakladniVersionCode*10+1");
  }
  if (manifest.schemaVersion !== 2) {
    chyby.push("schemaVersion musí být 2 (unsigned/signed SHA odděleně)");
  }
  if (!SHA256_RE.test(manifest.unsignedSha256 ?? "")) {
    chyby.push("unsignedSha256 musí být 64 hex znaků nepodepsaného vstupu");
  }
  if (!Number.isInteger(manifest.unsignedSizeBytes) ||
      manifest.unsignedSizeBytes <= 0) {
    chyby.push("unsignedSizeBytes musí být kladné celé číslo");
  }
  const signedSet = manifest.signedSha256 != null ||
    manifest.signedSizeBytes != null;
  if (signedSet &&
      (!SHA256_RE.test(manifest.signedSha256 ?? "") ||
       !Number.isInteger(manifest.signedSizeBytes) ||
       manifest.signedSizeBytes <= 0)) {
    chyby.push("signedSha256 a signedSizeBytes musí být vyplněné společně a platně");
  }
  if (signedSet &&
      manifest.signedSha256 === manifest.unsignedSha256) {
    chyby.push("signedSha256 nesmí být stejné jako unsignedSha256 (podepsaná APK má jiné SHA)");
  }
  if (manifest.stav === "publikovano" && !signedSet) {
    chyby.push("publikované vydání musí mít signedSha256 z consume podpisové služby");
  }
  if (manifest.podpis?.typ !== "release" ||
      !SHA256_RE.test(manifest.podpis?.certSha256 ?? "")) {
    chyby.push("podpis musí být release s otiskem certifikátu");
  }
  if (manifest.stav === "schvaleno" || manifest.stav === "publikovano") {
    const s = manifest.schvaleni ?? {};
    if (s.role !== "neomezeny-admin" || !text(s.schvalil) ||
        s.versionCode !== manifest.versionCode ||
        s.unsignedSha256 !== manifest.unsignedSha256) {
      chyby.push("schválení musí vázat versionCode a unsignedSha256 vstupu");
    }
  }
  if (manifest.stav === "publikovano" && !manifest.publishedAt) {
    chyby.push("publikované vydání musí mít publishedAt");
  }
  return chyby;
}

// ------------------------------------------------- veřejný řádek

// Veřejný obchodní řádek pro status/launcher: jen publikované
// vydání, verze a odkazy. SHA, schválení, chyby ani návrhy ven
// nejdou. Bez publikovaného vydání je řádek null (žádné
// falešné „ke stažení v obchodu“).
export function publicStoreRow(db, productId) {
  if (!productId) return null;
  const row = db.prepare(
    `SELECT v.version_name, v.published_at,
            p.store_url_fdroid, p.store_url_uptodown,
            p.store_url_apkpure, p.manifest_product_id
       FROM store_vydani v
       JOIN store_profil p ON p.product_id = v.product_id
      WHERE v.product_id = ? AND v.stav = 'publikovano'
      ORDER BY v.version_code DESC LIMIT 1`).get(productId);
  if (!row) return null;
  return {
    stav: "publikovano",
    verze: row.version_name,
    publishedAt: row.published_at,
    odkazFdroid: isHttpsUrl(row.store_url_fdroid)
      ? row.store_url_fdroid : null,
    odkazUptodown: isHttpsUrl(row.store_url_uptodown)
      ? row.store_url_uptodown : null,
    odkazApkpure: isHttpsUrl(row.store_url_apkpure)
      ? row.store_url_apkpure : null,
  };
}

export function listPublicStoreRows(db) {
  const rows = db.prepare(
    `SELECT DISTINCT product_id FROM store_vydani
      WHERE stav = 'publikovano'`).all();
  return rows.map((r) => ({
    productId: r.product_id,
    obchod: publicStoreRow(db, r.product_id),
  })).filter((r) => r.obchod);
}
