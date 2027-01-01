// Zálohovací retence (1.22.85, SMRC-002 proud A):
// politika a dry-run plán pro Stav VPS. Hostitelský
// nasazovač scripts/autonomni-nasazeni.mjs běží na VPS
// samostatně (mimo kontejner), proto nese vlastní kopii
// stejné čisté logiky; test zalohy-retence-12284 hlídá,
// že konstanty i plán obou kopií sedí. Nic se tady ani
// v nasazovači nemaže: retence je jen plán, mazání
// kandidátů jen samostatně po schválení brány Sofie.

import { dirname, resolve } from "node:path";

export const RETENCE_KEEP_NEWEST = 2;
export const RETENCE_MIN_AGE_MS = 24 * 3600 * 1000;
export const DISK_GATE_DF_PERCENT = 85;
export const DISK_GATE_MIN_FREE_BYTES = 3e9;
const BACKUP_NAME = /^zaloha-(autonomni|control-pred)-/;

// df procento jako `df`: used / (used + available).
export function diskGate({ usedBytes, availableBytes }) {
  const dfPercent = usedBytes + availableBytes > 0
    ? (usedBytes / (usedBytes + availableBytes)) * 100
    : 100;
  const closed = dfPercent >= DISK_GATE_DF_PERCENT
    || availableBytes < DISK_GATE_MIN_FREE_BYTES;
  return { closed, dfPercent: Math.round(dfPercent * 10) / 10,
    availableBytes };
}

// Plán retence: ponechat nejnovější N, nejnovější
// zálohu starou aspoň 24 h (denní kotva) a vše mladší
// než 24 h; zbytek jsou kandidáti k bráně Sofie.
export function planRetention(items, nowMs,
    keepNewest = RETENCE_KEEP_NEWEST) {
  const sorted = [...items].sort((a, b) =>
    b.mtimeMs - a.mtimeMs);
  const keep = new Set();
  for (const item of sorted.slice(0, keepNewest)) {
    keep.add(item.path);
  }
  const anchor = sorted.find((i) =>
    nowMs - i.mtimeMs >= RETENCE_MIN_AGE_MS);
  if (anchor) keep.add(anchor.path);
  for (const item of sorted) {
    if (nowMs - item.mtimeMs < RETENCE_MIN_AGE_MS) {
      keep.add(item.path);
    }
  }
  const candidates = sorted.filter((i) =>
    !keep.has(i.path));
  return { keep: sorted.filter((i) => keep.has(i.path)),
    candidates,
    candidateBytes: candidates.reduce((s, i) =>
      s + (i.bytes || 0), 0) };
}

// Pojistka pro schválený mazací krok (mimo nasazovač):
// jen adresář se jménem zálohy přímo v COMPOSE_DIR
// nebo jeho rodiči.
export function isDeletableBackupPath(path, composeDir) {
  const abs = resolve(path);
  const parent = dirname(abs);
  const name = abs.slice(parent.length + 1);
  if (!BACKUP_NAME.test(name)) return false;
  return parent === resolve(composeDir)
    || parent === dirname(resolve(composeDir));
}

// Image tagy k retenci: ponechat aktuální, předchozí
// (rollback) a nejnovější rollback-*; ostatní jsou
// kandidáti plánu, mazání jen bránou Sofie.
export function planImageRetention(tags, currentTag,
    previousTag) {
  const keep = new Set([currentTag, previousTag]
    .filter(Boolean));
  const rollback = tags.find((t) =>
    t.startsWith("rollback-"));
  if (rollback) keep.add(rollback);
  return { keep: tags.filter((t) => keep.has(t)),
    candidates: tags.filter((t) => !keep.has(t)) };
}

// Pohled pro Stav VPS (agentní API, admin UI, helper):
// živá disková brána z měření disku + politika retence.
// Adresáře záloh na hostiteli kontejner Controlu nevidí,
// proto se plán kandidátů nevymýšlí: počítá ho
// nasazovač po health OK a hlásí do evidence nasazení.
export function backupRetentionView(disks = []) {
  const disk = disks[0] || null;
  const gate = disk && disk.usedBytes != null &&
      disk.availableBytes != null
    ? diskGate({ usedBytes: disk.usedBytes,
        availableBytes: disk.availableBytes })
    : null;
  return {
    mode: "dry-run",
    autoDelete: false,
    deletionGate: "sofie",
    keepNewest: RETENCE_KEEP_NEWEST,
    anchorMinAgeHours: RETENCE_MIN_AGE_MS / 3600000,
    keepYoungerThanHours: RETENCE_MIN_AGE_MS / 3600000,
    diskGate: {
      closed: gate ? gate.closed : null,
      dfPercent: gate ? gate.dfPercent : null,
      availableBytes: gate ? gate.availableBytes : null,
      closesAtDfPercent: DISK_GATE_DF_PERCENT,
      minFreeBytes: DISK_GATE_MIN_FREE_BYTES,
      effect: "Zavřená brána zastaví jen dané nasazení " +
        "před zálohou; ostatní práce běží dál.",
    },
    backupMethod: "compose + DB gzip (VACUUM INTO " +
      "read-only vč. WAL, fallback kopie DB+WAL) + " +
      "meta.json; validace artefaktu/SHA/DB/compose " +
      "a disková brána před vznikem zálohy",
    hostBackupsVisible: false,
    hostBackupsReason: "Kontejner Controlu nevidí " +
      "adresáře záloh hostitele; plán kandidátů " +
      "(nejnovější 2 + denní kotva) počítá a hlásí " +
      "hostitelský nasazovač po health OK.",
    plan: null,
    note: "Retence je jen dry-run/plán. Nic se " +
      "automaticky nemaže; kandidáti se mažou jen " +
      "samostatným krokem po schválení brány Sofie.",
  };
}
