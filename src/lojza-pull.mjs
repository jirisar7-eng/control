// Pilot tahání úkolů z Lojzy (Jiří 29. 12. 2026 20:28,
// probráno s Klárou, Nelou a Tomášem): Lojza je fronta,
// ne dispečer. Sofie, Klára, Nela i Tomáš jsou totožné
// Muse; stejný balíček, převzetí, zámek a důkaz pro
// všechny, rozdíly jen RBAC, role a aktuální zátěž.
// Tento modul je čistá logika fronty nad kandidáty
// schránky a checklistu; atomické převzetí a fencing
// dál drží task-claims.mjs, brány task-registry a
// motor-fields. Žádná duplicitní funkce.

export const PULL_LOCK_MINUTES = 45;
export const PULL_MAX_MAIN = 1;
export const PULL_MAX_SMALL = 2;
export const PULL_AGING_HOURS_PER_POINT = 24;

// Priorita 1-10 (10 nejvyšší). Checklist nese prioritu
// přímo, schránka high/normal/low; staré hodnoty mimo
// rozsah se pravdivě oříznou, nevymýšlí se nová.
export function pullPriority(task = {}) {
  const raw = task.priority;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.min(10, Math.max(1, Math.round(raw)));
  }
  const p = String(raw ?? "").toLowerCase();
  if (p === "high" || p === "vysoka") return 9;
  if (p === "low" || p === "nizka") return 3;
  return 5;
}

// Stárnutí proti hladovění: každý den čekání přidá bod
// efektivní priority, strop 10. Čerstvá P10 tak starou
// P3 nepřebije navždy a těžký úkol se dočká.
const normPull = (v) => String(v ?? "").trim()
  .toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "");

// Priorita podle role: úkol výslovně určený roli
// volajícího dostane +1 efektivní bod (strop 10),
// aby se v rámci stejné priority řadil před obecné.
export function pullScore(task = {}, nowMs = Date.now(),
    { role = null } = {}) {
  const base = pullPriority(task);
  const created = Date.parse(task.createdAt ?? "");
  const ageHours = Number.isFinite(created)
    ? Math.max(0, (nowMs - created) / 3_600_000) : 0;
  const aging = Math.floor(
    ageHours / PULL_AGING_HOURS_PER_POINT);
  const taskRole = task.requiredRole ??
    task.recipientRole ?? null;
  const roleBoost = role && taskRole &&
    normPull(taskRole) === normPull(role) ? 1 : 0;
  const effective = Math.min(10, base + aging + roleBoost);
  return { priority: base, agingPoints: aging, roleBoost,
    effectivePriority: effective,
    ageHours: Math.round(ageHours * 10) / 10 };
}

export function sortPullQueue(tasks = [], nowMs = Date.now(),
    opts = {}) {
  return [...tasks].map((t) => ({
    ...t, pull: pullScore(t, nowMs, opts),
  })).sort((a, b) =>
    b.pull.effectivePriority - a.pull.effectivePriority ||
    String(a.createdAt ?? "").localeCompare(
      String(b.createdAt ?? "")) ||
    String(a.taskKey).localeCompare(String(b.taskKey)));
}

// Připomínka není samostatný úkol: odkazuje na původní
// zadání, které ve frontě zůstává samo. Nabízet obojí
// znamenalo staré duplicity na čele fronty (20342:
// msg:19368 PŘIPOMÍNKA 19361, msg:19390 PŘIPOMÍNKA 19386).
export function isPullReminder(task = {}) {
  const title = normPull(task.title ??
    task.message?.subject ?? "");
  return /^(pripominka|reminder|urguji)\b/.test(title);
}

const PULL_TERMINAL = ["hotovo", "overeno", "uzavreno",
  "zruseno", "done", "archiv", "closed", "HOTOVO",
  "ARCHIV"];
const PULL_BLOCKED = ["blokovano", "bloker",
  "ceka_na_sofii", "CEKA_BRANA"];
const PULL_RUNNING = ["pracuje", "bezi", "PREVZATY"];

// Tvrdý filtr způsobilosti před nabídkou: brána cizího
// vlastníka, cizí executor, blokovaný stav, projekt mimo
// oprávnění a chybějící schopnost úkol vůbec nenabídnou.
// gateForActor dodá server (motor-fields), tady se jen
// skládá rozhodnutí s důvodem pro audit i UI.
export function pullEligibility(task = {}, {
  gateForActor = false, allowedProjects = null,
  capabilities = [], requiredCapabilities = [],
  callerAliases = [], callerRole = null,
} = {}) {
  const reasons = [];
  const mine = new Set((Array.isArray(callerAliases)
    ? callerAliases : [callerAliases]).filter(Boolean)
    .flatMap((a) => [normPull(a),
      normPull(a).replace(/^agent:/, "")]));
  const isMine = (v) => Boolean(v) &&
    (mine.has(normPull(v)) ||
     mine.has(normPull(v).replace(/^agent:/, "")));
  const isSofie = mine.has("sofie") ||
    normPull(callerRole) === "hlavni-ai";
  if (gateForActor) reasons.push("brana_ciziho_vlastnika");
  if (isPullReminder(task)) reasons.push("pripominka");
  if (PULL_TERMINAL.includes(task.state)) {
    reasons.push("terminalni_stav");
  }
  if (task.hasResult ||
      (task.resultMessageIds?.length ?? 0) > 0) {
    reasons.push("ma_vysledek");
  }
  if (task.claim && task.claim.free === false) {
    reasons.push("aktivni_zamek");
  }
  const waiting = normPull(task.waitingOn ??
    task.waitingFor ?? "");
  if (["brana", "sofie", "odpoved", "gate"].includes(waiting) &&
      !isSofie) {
    reasons.push("ceka_na_branu");
  }
  if (task.gate && !isMine(task.gateOwner) && !isSofie) {
    reasons.push("branova_polozka");
  }
  const executor = task.executor ?? task.assignee ??
    task.assigneeActor ?? null;
  if (executor && !isMine(executor) && !isSofie) {
    reasons.push("cizi_executor");
  }
  // Běžící úkol není volný, ledaže ho drží sám volající
  // (obnova po expiraci zámku); běžící bez executora
  // dělá někdo mimo zámky a znovu se nenabízí.
  if (PULL_RUNNING.includes(task.state) &&
      !isMine(executor)) {
    reasons.push("bezi");
  }
  const taskRole = task.requiredRole ??
    task.recipientRole ?? null;
  if (taskRole && callerRole && !isSofie &&
      normPull(taskRole) !== normPull(callerRole)) {
    reasons.push("jina_role");
  }
  if (PULL_BLOCKED.includes(task.state) &&
      !task.gateOwnerIsCaller) {
    reasons.push("blokovany_stav");
  }
  if (allowedProjects && task.project &&
      !allowedProjects.includes(task.project)) {
    reasons.push("projekt_mimo_opravneni");
  }
  const have = new Set(capabilities.map((c) =>
    String(c?.key ?? c).toLowerCase()));
  for (const need of requiredCapabilities) {
    if (!have.has(String(need).toLowerCase())) {
      reasons.push(`chybi_schopnost:${need}`);
    }
  }
  return { eligible: reasons.length === 0, reasons };
}

// Fronta Lojzy (20342/20371): jen skutečně volné
// nebránové úkoly. Po tvrdém filtru způsobilosti se
// deduplikuje podle taskKey/dedupKey a podle
// normalizovaného názvu v projektu; z duplicit
// zůstává nejnovější (nahrazuje starší zadání).
// Výsledek je seřazený podle priority a role.
export function filterPullQueue(tasks = [], opts = {}) {
  const nowMs = opts.nowMs ?? Date.now();
  const eligible = tasks.filter((t) =>
    pullEligibility(t, opts).eligible);
  const byKey = new Map();
  for (const t of eligible) {
    const titleKey = normPull(t.title ??
      t.message?.subject ?? "")
      .replace(/\s+/g, " ");
    const keys = [t.taskKey, t.dedupKey,
      titleKey ? `${t.project ?? ""}|${titleKey}` : null]
      .filter(Boolean).map(String);
    const prevKey = keys.find((k) => byKey.has(k));
    if (!prevKey) {
      for (const k of keys) byKey.set(k, t);
      continue;
    }
    const prev = byKey.get(prevKey);
    const newer = String(t.createdAt ?? "") >
      String(prev.createdAt ?? "") ? t : prev;
    for (const [k, v] of byKey) {
      if (v === prev || v === t) byKey.set(k, newer);
    }
    for (const k of keys) byKey.set(k, newer);
  }
  return sortPullQueue([...new Set(byKey.values())],
    nowMs, { role: opts.callerRole ?? null });
}

// Limit totožné Muse: 1 hlavní a nejvýš 2 malé úkoly.
// Hlavní = efektivní priorita 8-10, malý = zbytek.
// Překročení se odmítne s důvodem, úkol zůstane ve frontě.
export function pullLimitCheck(activeClaims = [],
    nextTask = {}, nowMs = Date.now()) {
  const active = activeClaims.filter((c) =>
    c && (c.active === true || c.state === "active"));
  const main = active.filter((c) =>
    pullScore(c, nowMs).effectivePriority >= 8).length;
  const small = active.length - main;
  const nextMain =
    pullScore(nextTask, nowMs).effectivePriority >= 8;
  if (nextMain && main >= PULL_MAX_MAIN) {
    return { ok: false, reason: "limit_hlavniho_ukolu",
      main, small, maxMain: PULL_MAX_MAIN,
      maxSmall: PULL_MAX_SMALL };
  }
  if (!nextMain && small >= PULL_MAX_SMALL) {
    return { ok: false, reason: "limit_malych_ukolu",
      main, small, maxMain: PULL_MAX_MAIN,
      maxSmall: PULL_MAX_SMALL };
  }
  return { ok: true, main, small, maxMain: PULL_MAX_MAIN,
    maxSmall: PULL_MAX_SMALL };
}

// Balíček úkolu pro Muse: malý, stejný pro všechny
// čtyři, bez celého checklistu do kontextu. Přílohy jen
// metadata a odkaz na stažení ze schránky se SHA-256,
// obsah si AI stáhne sama podle RBAC.
export function pullPackage(task = {}, {
  claim = null, caller = {}, nowMs = Date.now(),
} = {}) {
  const msg = task.message ?? {};
  const attachments = (msg.attachments ?? [])
    .map((a) => ({
      id: a.id ?? null, filename: a.filename ?? null,
      sizeBytes: a.sizeBytes ?? a.size_bytes ?? null,
      sha256: a.sha256 ?? null,
      download: a.id != null && task.id != null
        ? `/v1/agent/messages/${task.id}` +
          `/attachments/${a.id}` : null,
    }));
  return {
    pilot: "lojza-tahani-ukolu",
    taskKey: task.taskKey,
    id: task.id ?? null,
    checklistId: task.source === "checklist"
      ? task.id : (task.checklistId ?? null),
    title: task.title ?? msg.subject ?? "",
    project: task.project ?? msg.productId ?? null,
    chat: task.chat ?? null,
    source: task.source ?? null,
    state: task.state ?? null,
    assigner: msg.senderActor ?? task.author ??
      task.createdBy ?? null,
    role: caller.role ?? null,
    holder: caller.name ?? null,
    ...pullScore(task, nowMs),
    scope: task.detail ?? msg.body ?? "",
    inputs: {
      messageId: task.source === "schranka"
        ? task.id : null,
      attachments,
    },
    expectedOutput: task.expected ?? msg.expected ?? null,
    evidence: "výsledek schránkou s důkazem; hotovo " +
      "bez důkazu server odmítne",
    gate: task.gate ?? task.gateOwner ?? null,
    waitingOn: task.waitingOn ?? null,
    dependencies: task.dependencies ?? [],
    dedupKey: task.taskKey,
    previousAttempt: task.claim?.releaseReason ??
      task.previousAttempt ?? null,
    lock: claim ? {
      fencingVersion: claim.fencingVersion,
      claimedAt: claim.claimedAt,
      heartbeatAt: claim.heartbeatAt,
      staleInMinutes: claim.staleInMinutes,
      lockMinutes: PULL_LOCK_MINUTES,
      heartbeat: "POST /v1/agent/tasks/heartbeat " +
        "s fencingVersion",
      return: "POST /v1/agent/tasks/release " +
        "mode=released s povinnou poznámkou o stavu",
    } : null,
  };
}

// Návrat do fronty jen s poznámkou o stavu, aby další
// totožná Muse nezačínala od nuly a nic nezduplikovala.
export function validatePullReturn(body = {}) {
  const note = String(body.note ?? body.reason ?? "")
    .trim();
  if (note.length < 3) {
    return { ok: false, error: "return_note_required",
      message: "Návrat úkolu do fronty vyžaduje " +
        "poznámku o stavu: co je hotové, co zbývá " +
        "a kde je důkaz." };
  }
  return { ok: true, note: note.slice(0, 1000) };
}
