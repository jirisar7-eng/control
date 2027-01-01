// Stav VPS (1.21.2, Jiří 26. 12. 2026 11:49 + 12:57
// „Oprav to“ k QA Nely 13989): živá data o serveru pro
// sekci Stav VPS v administraci i agentní API/helper.
// Pravdivě: co kontejner Controlu nevidí (Docker socket
// není připojený), to se hlásí jako nedostupné s důvodem,
// nikdy vymyšlené. Žádná tajemství, adresy ani obsah.

import { readFileSync, statfsSync, existsSync } from "node:fs";
import os from "node:os";
import http from "node:http";

export function ensureVpsTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS vps_status_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      checked_at TEXT NOT NULL,
      label TEXT,
      version TEXT,
      summary_json TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS vps_status_history_at
      ON vps_status_history(checked_at DESC);
  `);
}

function readText(path) {
  try { return readFileSync(path, "utf8"); } catch { return null; }
}
function round1(n) {
  return n == null || !Number.isFinite(n) ? null
    : Math.round(n * 10) / 10;
}
function pct(used, total) {
  return total > 0 ? round1((used / total) * 100) : null;
}

// CPU: /proc/stat (hostitel i v kontejneru) + loadavg +
// vzorek využití za krátké okno, ať číslo není odhad.
let lastCpuSample = null;
function cpuTimes() {
  const line = (readText("/proc/stat") || "")
    .split("\n").find((l) => l.startsWith("cpu "));
  if (!line) return null;
  const v = line.trim().split(/\s+/).slice(1).map(Number);
  const idle = (v[3] || 0) + (v[4] || 0);
  const total = v.reduce((a, b) => a + (b || 0), 0);
  return { idle, total };
}
export function hostMetrics() {
  const now = cpuTimes();
  let cpuPercent = null;
  if (now && lastCpuSample &&
      now.total > lastCpuSample.total) {
    const dTotal = now.total - lastCpuSample.total;
    const dIdle = now.idle - lastCpuSample.idle;
    cpuPercent = round1((1 - dIdle / dTotal) * 100);
  }
  if (now) lastCpuSample = now;
  const meminfo = readText("/proc/meminfo") || "";
  const kb = (key) => {
    const m = meminfo.match(new RegExp(`^${key}:\\s+(\\d+)`, "m"));
    return m ? Number(m[1]) * 1024 : null;
  };
  const memTotal = kb("MemTotal") ?? os.totalmem();
  const memAvail = kb("MemAvailable") ?? os.freemem();
  const swapTotal = kb("SwapTotal");
  const swapFree = kb("SwapFree");
  const disks = [];
  for (const path of ["/", "/data"]) {
    try {
      const s = statfsSync(path);
      const total = Number(s.blocks) * Number(s.bsize);
      const free = Number(s.bfree) * Number(s.bsize);
      const avail = Number(s.bavail) * Number(s.bsize);
      if (total > 0 && !disks.some((d) => d.totalBytes === total &&
          d.freeBytes === free)) {
        disks.push({ path, totalBytes: total,
          usedBytes: total - free, freeBytes: free,
          availableBytes: avail,
          reservedBytes: Math.max(0, free - avail),
          usedPercent: pct(total - free, total),
          // df procento: used/(used+avail) — stejné číslo,
          // jaké ukazuje df/Cockpit; usedPercent výše je
          // used/total a rezervu rootu schovává (74,8 vs 78 %).
          dfPercent: pct(total - free, (total - free) + avail) });
      }
    } catch { /* cesta v kontejneru nemusí existovat */ }
  }
  const proc = process.memoryUsage();
  // cgroup limit paměti kontejneru (v2 i v1), když je.
  let cgroupMemLimit = null, cgroupMemUsed = null;
  for (const [limitPath, usedPath] of [
    ["/sys/fs/cgroup/memory.max", "/sys/fs/cgroup/memory.current"],
    ["/sys/fs/cgroup/memory/memory.limit_in_bytes",
     "/sys/fs/cgroup/memory/memory.usage_in_bytes"],
  ]) {
    const lim = (readText(limitPath) || "").trim();
    const used = (readText(usedPath) || "").trim();
    if (/^\d+$/.test(lim) && Number(lim) < 2 ** 62) {
      cgroupMemLimit = Number(lim);
    }
    if (/^\d+$/.test(used)) cgroupMemUsed = Number(used);
    if (cgroupMemLimit || cgroupMemUsed) break;
  }
  return {
    cpu: {
      cores: os.cpus().length,
      model: os.cpus()[0]?.model ?? null,
      load1: round1(os.loadavg()[0]),
      load5: round1(os.loadavg()[1]),
      load15: round1(os.loadavg()[2]),
      usedPercent: cpuPercent,
      usedPercentNote: cpuPercent == null
        ? "První vzorek po startu, procento bude od " +
          "dalšího měření."
        : "Mezi posledními dvěma měřeními Stav VPS.",
    },
    memory: {
      totalBytes: memTotal,
      availableBytes: memAvail,
      usedBytes: memTotal != null && memAvail != null
        ? memTotal - memAvail : null,
      usedPercent: pct(memTotal - memAvail, memTotal),
      swapTotalBytes: swapTotal,
      swapUsedBytes: swapTotal != null && swapFree != null
        ? swapTotal - swapFree : null,
      swapUsedPercent: swapTotal
        ? pct(swapTotal - swapFree, swapTotal) : null,
    },
    disks,
    process: {
      pid: process.pid,
      uptimeSeconds: Math.round(process.uptime()),
      rssBytes: proc.rss, heapUsedBytes: proc.heapUsed,
      heapTotalBytes: proc.heapTotal,
      nodeVersion: process.version,
    },
    containerSelf: {
      hostname: os.hostname(),
      memoryLimitBytes: cgroupMemLimit,
      memoryUsedBytes: cgroupMemUsed,
      memoryUsedPercent: cgroupMemLimit
        ? pct(cgroupMemUsed, cgroupMemLimit) : null,
    },
    hostUptimeSeconds: Math.round(os.uptime()),
    platform: `${os.platform()} ${os.arch()}`,
  };
}

// Kontejnery: jen když je Docker socket skutečně
// připojený do kontejneru Controlu (CONTROL_DOCKER_SOCKET
// nebo /var/run/docker.sock). Jinak pravdivě nedostupné.
function dockerSocketPath() {
  const env = process.env.CONTROL_DOCKER_SOCKET;
  if (env) return env;
  return existsSync("/var/run/docker.sock")
    ? "/var/run/docker.sock" : null;
}
function dockerGet(socketPath, path, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      socketPath, path, method: "GET",
      headers: { accept: "application/json" },
    }, (res) => {
      let data = "";
      res.on("data", (c) => { data += c; });
      res.on("end", () => {
        if (res.statusCode !== 200) {
          return reject(new Error(`http_${res.statusCode}`));
        }
        try { resolve(JSON.parse(data)); }
        catch { reject(new Error("bad_json")); }
      });
    });
    req.setTimeout(timeoutMs, () => req.destroy(
      new Error("timeout")));
    req.on("error", reject);
    req.end();
  });
}
export async function containersView() {
  const socketPath = dockerSocketPath();
  if (!socketPath) {
    return {
      available: false,
      reason: "docker_socket_not_mounted",
      note: "Kontejner Controlu nemá připojený Docker " +
        "socket, seznam ani spotřeba ostatních " +
        "kontejnerů se z něj pravdivě zjistit nedají. " +
        "Vlastní kontejner je v containerSelf; pro " +
        "ostatní připojit socket jen ke čtení nebo " +
        "sběrného agenta na hostiteli.",
      items: [],
    };
  }
  try {
    const list = await dockerGet(
      socketPath, "/containers/json?all=1");
    const items = (Array.isArray(list) ? list : []).map((c) => ({
      id: String(c.Id || "").slice(0, 12),
      name: (c.Names?.[0] || "").replace(/^\//, "") || null,
      image: c.Image ?? null,
      state: c.State ?? null,
      status: c.Status ?? null,
    }));
    return {
      available: true, reason: null,
      total: items.length,
      running: items.filter((i) => i.state === "running").length,
      items,
      note: "Spotřeba jednotlivých kontejnerů se " +
        "neměří při každém dotazu (zátěž); seznam a " +
        "stav jsou živé z Dockeru.",
    };
  } catch (err) {
    return {
      available: false, reason: "docker_socket_error",
      note: "Docker socket je připojený, ale neodpověděl " +
        `(${err?.message || "chyba"}).`,
      items: [],
    };
  }
}

function countWhere(db, sql, params = []) {
  try {
    const row = db.prepare(sql).get(...params);
    return row ? Number(Object.values(row)[0] ?? 0) : null;
  } catch { return null; }
}
function groupCounts(db, sql) {
  try {
    return Object.fromEntries(db.prepare(sql).all()
      .map((r) => [String(Object.values(r)[0] ?? "?"),
        Number(Object.values(r)[1] ?? 0)]));
  } catch { return null; }
}

export function dbView(db) {
  let pageCount = null, pageSize = null, walBytes = null;
  try {
    pageCount = Number(db.prepare("PRAGMA page_count")
      .get().page_count);
    pageSize = Number(db.prepare("PRAGMA page_size")
      .get().page_size);
    const wal = db.prepare("PRAGMA wal_checkpoint(PASSIVE)")
      .get();
    walBytes = wal ? Number(wal.log ?? 0) * (pageSize || 0)
      : null;
  } catch { /* poctivě null níže */ }
  const tables = countWhere(db,
    "SELECT COUNT(*) FROM sqlite_master WHERE type='table'");
  let dbOk = false, pingMs = null;
  const t0 = performance.now();
  try {
    dbOk = db.prepare("SELECT 1 AS ok").get().ok === 1;
    pingMs = round1(performance.now() - t0);
  } catch { dbOk = false; }
  return {
    ok: dbOk, pingMs, tables,
    sizeBytes: pageCount != null && pageSize != null
      ? pageCount * pageSize : null,
    pageCount, pageSize, walBytes,
  };
}

// Crony/joby, nálezy a vlny z registru Controlu: počty
// podle stavu, žádné obsahy ani tajemství.
export function jobsAndFindingsView(db) {
  return {
    motorJobs: groupCounts(db,
      "SELECT status, COUNT(*) FROM motor_jobs GROUP BY status"),
    queueByStatus: groupCounts(db,
      "SELECT status, COUNT(*) FROM task_queue GROUP BY status"),
    queueExecuteNow: countWhere(db,
      `SELECT COUNT(*) FROM task_queue_actions
        WHERE action_type = 'execute_now'
          AND status IN ('pending','waiting','new')`),
    gatesWaiting: countWhere(db,
      `SELECT COUNT(*) FROM gate_requests
        WHERE status IN ('pending','waiting','ceka','ČEKÁ')`),
    mailboxesProvisioned: countWhere(db,
      "SELECT COUNT(*) FROM agent_mailboxes"),
    auditErrors24h: countWhere(db,
      `SELECT COUNT(*) FROM audit
        WHERE created_at >= datetime('now','-1 day')
          AND (action LIKE '%failed%' OR action LIKE '%error%'
               OR action LIKE '%locked%')`),
    note: "Crony Muse běží mimo Control; tady jsou " +
      "joby Motoru, fronta úkolů, brány a poštovní " +
      "schránky agentů z registru Controlu.",
  };
}

// Ping služeb: opakované vzorky vnitřní cestou (a veřejnou
// zálohou), průměr/min/max/ztráta zvlášť i celkově.
// probe(svc) vrací {state, version, route} nebo hodí.
export async function pingServices(services, probe, samples) {
  const items = [];
  for (const svc of services) {
    const latencies = [];
    let state = "unknown", version = null, route = null, detail = null, reason = null;
    for (let i = 0; i < samples; i++) {
      const t0 = performance.now();
      try {
        const r = await probe(svc);
        const ms = performance.now() - t0;
        if (r && r.state === "ok") {
          latencies.push(ms);
          state = "ok";
          version = r.version ?? version;
          route = r.route ?? route;
          detail = r.detail ?? detail;
          reason = null;
        } else if (r) {
          state = r.state || "down";
          version = r.version ?? version;
          route = r.route ?? route;
          detail = r.detail ?? detail;
          reason = r.reason ?? r.detail ?? state;
        }
      } catch (err) {
        state = state === "ok" ? state : "unknown";
        reason = err?.name === "TimeoutError" || err?.name === "AbortError"
          ? "timeout" : "probe_unavailable";
        detail = detail ?? "Sondu se nepodařilo ověřit.";
      }
    }
    const avg = latencies.length
      ? latencies.reduce((a, b) => a + b, 0) / latencies.length
      : null;
    items.push({
      id: svc.id, name: svc.name, state, version, route, detail, reason: state === "ok" ? null : reason,
      samples, okSamples: latencies.length,
      // Připravená/skrytá služba (Kalendář) se nepingá;
      // ztráta u ní nedává smysl a nesmí kazit souhrn.
      lossPercent: state === "prepared" ? null : round1(
        ((samples - latencies.length) / samples) * 100),
      avgMs: round1(avg),
      minMs: latencies.length ? round1(Math.min(...latencies)) : null,
      maxMs: latencies.length ? round1(Math.max(...latencies)) : null,
    });
  }
  const all = items.filter((i) => i.avgMs != null);
  return {
    samplesPerService: samples,
    items,
    overall: {
      services: items.length,
      ok: items.filter((i) => i.state === "ok").length,
      avgMs: all.length ? round1(
        all.reduce((a, i) => a + i.avgMs, 0) / all.length) : null,
      slowest: all.length
        ? all.reduce((a, i) => (i.avgMs > a.avgMs ? i : a)).id
        : null,
      routes: {
        internal: items.filter((i) => i.route === "internal").length,
        public: items.filter((i) => i.route === "public").length,
        unknown: items.filter((i) => !i.route).length,
      },
      prepared: items.filter((i) => i.state === "prepared").length,
      lossPercent: (() => {
        const measured = items.filter((i) => i.lossPercent != null);
        return measured.length ? round1(measured.reduce(
          (a, i) => a + i.lossPercent, 0) / measured.length) : null;
      })(),
    },
  };
}

export function recordHistory(db, { label, version, summary }) {
  try {
    ensureVpsTables(db);
    const last = db.prepare(
      `SELECT checked_at, label FROM vps_status_history
        ORDER BY id DESC LIMIT 1`).get();
    const now = Date.now();
    // Bez popisku nejvýš jeden záznam za minutu, ať
    // historie neroste pollingem; popisek (před/po)
    // se zapisuje vždy.
    if (!label && last &&
        now - Date.parse(last.checked_at) < 60000) {
      return { recorded: false, reason: "throttled_60s" };
    }
    const info = db.prepare(
      `INSERT INTO vps_status_history
         (checked_at, label, version, summary_json)
       VALUES (?, ?, ?, ?)`,
    ).run(new Date(now).toISOString(), label || null,
      version || null, JSON.stringify(summary));
    // Držet posledních 500 záznamů.
    db.prepare(
      `DELETE FROM vps_status_history WHERE id NOT IN
         (SELECT id FROM vps_status_history
           ORDER BY id DESC LIMIT 500)`).run();
    return { recorded: true, id: Number(info.lastInsertRowid) };
  } catch (err) {
    return { recorded: false, reason: String(err?.message || err) };
  }
}
export function historyView(db, limit) {
  try {
    ensureVpsTables(db);
    return db.prepare(
      `SELECT id, checked_at, label, version, summary_json
         FROM vps_status_history ORDER BY id DESC LIMIT ?`,
    ).all(limit).map((r) => ({
      id: Number(r.id), checkedAt: r.checked_at,
      label: r.label, version: r.version,
      summary: JSON.parse(r.summary_json),
    }));
  } catch { return []; }
}

// Striktní parametry Stav VPS: neznámý parametr i
// neplatná hodnota = chyba, nic se tiše neignoruje
// (třída nálezů Tomáše/Nely).
export function parseVpsQuery(searchParams) {
  const allowed = new Set(
    ["samples", "history", "label", "service", "search", "view"]);
  for (const key of searchParams.keys()) {
    if (!allowed.has(key)) {
      return { error: `Neznámý parametr: ${key}. ` +
        "Povolené: samples, history, label, service, search." };
    }
  }
  const intParam = (name, def, min, max) => {
    const raw = searchParams.get(name);
    if (raw == null) return { value: def };
    if (!/^\d+$/.test(raw)) {
      return { error: `Parametr ${name} musí být celé ` +
        `číslo ${min}–${max}.` };
    }
    const v = Number(raw);
    if (v < min || v > max) {
      return { error: `Parametr ${name} musí být ${min}–${max}.` };
    }
    return { value: v };
  };
  const samples = intParam("samples", 3, 1, 10);
  if (samples.error) return samples;
  const history = intParam("history", 20, 0, 200);
  if (history.error) return history;
  const label = searchParams.get("label");
  if (label != null &&
      !/^[a-z0-9][a-z0-9\-_]{0,39}$/i.test(label)) {
    return { error: "Parametr label smí mít jen písmena, " +
      "číslice, pomlčku a podtržítko (max 40 znaků)." };
  }
  const service = searchParams.get("service");
  if (service != null && !/^[a-z0-9\-]{1,40}$/i.test(service)) {
    return { error: "Parametr service není platné id služby." };
  }
  const search = searchParams.get("search");
  if (search != null && search.length > 80) {
    return { error: "Parametr search je moc dlouhý (max 80)." };
  }
  const view = searchParams.get("view");
  if (view != null && !["summary", "full"].includes(view)) {
    return { error: "Parametr view smí být summary nebo full." };
  }
  return {
    samples: samples.value, history: history.value,
    label: label || null, service: service || null,
    search: search || null, view: view || "full",
  };
}

export function diskAlerts(disks = [], history = [], nowMs = Date.now()) {
  const withDisk = history.filter(
    (h) => h?.summary?.diskUsedPercent != null);
  const previous = withDisk[0] || null;
  // Růst za pevné okno: záznam nejblíž hranici okna
  // (historie je od nejnovějšího). Bez okna růst proti
  // předchozímu měření maskoval skok 69,3 -> 74,8 %
  // za ~100 minut jako +0,1 % za 3 minuty.
  const growthWindow = (d, hours) => {
    if (d.path !== "/" || !withDisk.length) return null;
    const target = nowMs - hours * 3600000;
    let best = null;
    for (const h of withDisk) {
      const t = Date.parse(h.checkedAt || "");
      if (!Number.isFinite(t)) continue;
      if (!best || Math.abs(t - target) < Math.abs(best.t - target)) {
        best = { h, t };
      }
    }
    if (!best) return null;
    // Pravdive okno: zaznam musi byt aspon priblizne
    // na hranici okna, jinak se rust za 55 minut
    // nesmi tvarit jako growth24h (nalezeno zive
    // 29.12.2026 pri history=5).
    const windowMinutes = Math.round((nowMs - best.t) / 60000);
    // Slouceni B+C: prilis kratka historie (< 1/4 okna,
    // napr. 55 min pro 24 h) rust za okno nevraci vubec;
    // delsi, ale nedozrala (444/1440 min) se vraci
    // pravdive s partial=true (proud C).
    if (windowMinutes < hours * 15 ||
        windowMinutes > hours * 90) return null;
    const percent = round1(
      d.usedPercent - best.h.summary.diskUsedPercent);
    // Bajty z diskUsedBytes jsou merene; fallback ze
    // zaokrouhleneho procenta (stary zaznam historie bez
    // diskUsedBytes, zive 29.12.2026 growth24h) je jen
    // odhad a musi to rict sam (bytesEstimated).
    const bytesEstimated = !(d.usedBytes != null &&
        best.h.summary.diskUsedBytes != null);
    const bytes = bytesEstimated
      ? Math.round(d.totalBytes * percent / 100)
      : d.usedBytes - best.h.summary.diskUsedBytes;
    const requestedWindowMinutes = hours * 60;
    // Historie se teprve plni (zive 29.12. growth24h melo
    // okno jen 435-444 min): cislo neni rust za plnych
    // 24 h a musi to rict samo, ne az ctenar z casu.
    const windowComplete =
      windowMinutes >= requestedWindowMinutes * 0.9;
    return { percent, bytes, bytesEstimated,
      fromCheckedAt: best.h.checkedAt || null,
      windowMinutes, requestedWindowMinutes,
      windowComplete, partial: !windowComplete };
  };
  return disks.map((d) => {
    // Úroveň podle df procenta (used/(used+avail)),
    // jinak práh 85 % nastane až při df ~89 %.
    const levelPercent = d.dfPercent ?? d.usedPercent;
    const level = levelPercent >= 85 ? "critical"
      : levelPercent >= 70 ? "warning" : "ok";
    const growthPercent = previous && d.path === "/"
      ? round1(d.usedPercent - previous.summary.diskUsedPercent) : null;
    // Projekce z rustu za 1 h (pravdive oznacena jako
    // odhad pri soucasnem tempu, ne slib): kdy disk
    // narazi na kritickych 85 % df a na plno. Zive
    // 29.12.2026 rust 1,63 GB/h pri avail 41 GB.
    const g1 = growthWindow(d, 1);
    const rate = g1 && g1.bytes > 0 && g1.windowMinutes > 0
      ? g1.bytes * 60 / g1.windowMinutes : null;
    const hoursTo = (targetDf) => {
      if (!rate || d.availableBytes == null) return null;
      // df% = used/(used+avail) a soucet used+avail se
      // rustem nemeni (used roste o stejny objem, o jaky
      // avail klesa), takze avail pri cili je
      // (used+avail)*(100-cil)/100. Puvodni vzorec
      // used*(100-cil)/cil pocital s dnesnim used misto
      // budouciho a projekci nadhodnocoval (zive
      // 29.12.2026 df 79,7 %: 6,1 h misto spravnych 5,2 h).
      const used = d.usedBytes;
      if (used == null) return null;
      const availAtTarget =
        (used + d.availableBytes) * (100 - targetDf) / 100;
      const bytesLeft = d.availableBytes - availAtTarget;
      return bytesLeft <= 0 ? 0
        : Math.round(bytesLeft / rate * 10) / 10;
    };
    return { path: d.path, usedPercent: d.usedPercent,
      dfPercent: d.dfPercent ?? null, level,
      levelBasis: "dfPercent",
      warningAtPercent: 70, criticalAtPercent: 85,
      growthPercent,
      growthBytes: growthPercent != null
        ? (d.usedBytes != null &&
            previous.summary.diskUsedBytes != null
          ? d.usedBytes - previous.summary.diskUsedBytes
          : Math.round(d.totalBytes * growthPercent / 100)) : null,
      growthBytesEstimated: growthPercent != null
        ? !(d.usedBytes != null &&
            previous.summary.diskUsedBytes != null)
        : null,
      growthFromCheckedAt: previous?.checkedAt || null,
      growth1h: g1,
      growth24h: growthWindow(d, 24),
      growthRateBytesPerHour: rate ? Math.round(rate) : null,
      growthRateEstimated: rate ? Boolean(g1.bytesEstimated) : null,
      // Projekce stoji na growth1h; nedozrale okno nebo
      // odhadnute bajty musi byt videt u projekce same.
      projectionPartial: rate ? Boolean(g1.partial) : null,
      projectionWindowMinutes: rate ? g1.windowMinutes : null,
      projectedHoursToCritical85: hoursTo(85),
      projectedHoursToFull: rate && d.availableBytes != null
        ? Math.round(d.availableBytes / rate * 10) / 10 : null,
      projectionNote: rate
        ? "Odhad pri tempu rustu za posledni hodinu; " +
          "zdroj rustu podle adresaru Control nevidí " +
          "(directoryGrowth null), urcuje se pres " +
          "Cockpit du/docker system df, nic se nemaže " +
          "bez brany Sofie."
        : null,
      directoryGrowth: null,
      directoryGrowthReason: "Kontejner Controlu nevidí adresáře hostitele; růst podle adresářů musí dodat sběrný agent/Cockpit, nic se nemaže bez brány Sofie.",
      deletionGate: "sofie" };
  });
}
