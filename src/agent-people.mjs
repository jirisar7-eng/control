// Picker dobrovolníků a detail osoby (1.20.20, Jiří
// 17. 12. 2026 22:33): administrátor vybírá dobrovolníka
// ze seznamu místo ručního psaní ID, e-mail se doplní sám.
// Upstream seznam rolí (GET roles backendu Sama) vrací
// users[] s id/e-mailem/rolí/e-smlouvou/oprávněními; jméno
// a školení v něm být nemusí, proto se mapují defenzivně
// z více možných tvarů a chybějící školení se poctivě
// označí „neznámé“ — nikdy se nedomýšlí způsobilost.
// Způsobilost a preset scopes pro vrácenou stránku výsledků
// ověřuje server přesně upstream "me" (stejná brána jako
// schválení onboardingu), tady jsou jen čisté mapovače.

export function normalizeSearchText(value) {
  return String(value ?? "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim();
}

function cleanText(value, max = 200) {
  if (typeof value !== "string") return null;
  const text = value.trim().replace(/\s+/g, " ");
  if (!text || text.length > max ||
      /[\u0000-\u001f\u007f]/.test(text)) return null;
  return text;
}

export function volunteerDisplayName(user) {
  if (!user || typeof user !== "object") return null;
  return cleanText(user.displayName) || cleanText(user.name) ||
    cleanText(user.fullName) || cleanText(user.full_name) ||
    cleanText(user.display_name) || null;
}

export function volunteerRoleOf(user) {
  if (!user || typeof user !== "object") return null;
  return cleanText(user.volunteerRole, 80) || cleanText(user.role, 80) ||
    cleanText(user.badge, 80) || null;
}

export function volunteerEmailOf(user) {
  const email = cleanText(user?.email, 254);
  return email ? email.toLowerCase() : null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// E-smlouva: agreement{active,status} z upstream seznamu,
// defenzivně i ploché tvary. active=null znamená „ze
// seznamu nevíme“ — rozhodne až upstream "me".
export function volunteerAgreementOf(user) {
  const agreement = user?.agreement;
  let active = null;
  let status = null;
  if (agreement && typeof agreement === "object") {
    if (typeof agreement.active === "boolean") active = agreement.active;
    status = cleanText(agreement.status, 80);
    if (active === null && status) {
      active = ["active", "approved", "signed", "platna", "platná"]
        .includes(status.toLowerCase());
    }
  }
  if (typeof user?.agreementActive === "boolean") {
    active = user.agreementActive;
  }
  if (!status) status = cleanText(user?.agreementStatus, 80);
  return {
    active,
    status,
    label: active === true ? "aktivní"
      : active === false ? "není aktivní" : "neznámá",
  };
}

const TRAINING_DONE = new Set([
  "completed", "complete", "done", "passed", "finished",
  "hotovo", "dokonceno", "dokončeno", "splneno", "splněno",
]);
const TRAINING_PENDING = new Set([
  "incomplete", "pending", "missing", "in_progress",
  "in-progress", "started", "nedokonceno", "nedokončeno",
  "chybi", "chybí",
]);

function trainingFromValue(value) {
  if (typeof value === "boolean") {
    return value ? "completed" : "incomplete";
  }
  if (typeof value === "string") {
    const key = value.trim().toLowerCase();
    if (TRAINING_DONE.has(key)) return "completed";
    if (TRAINING_PENDING.has(key)) return "incomplete";
    return null;
  }
  if (Array.isArray(value)) {
    if (!value.length) return null;
    const states = value.map((item) => {
      if (item && typeof item === "object") {
        if (typeof item.completed === "boolean") {
          return item.completed ? "completed" : "incomplete";
        }
        return trainingFromValue(item.status ?? item.state);
      }
      return trainingFromValue(item);
    });
    if (states.some((s) => s === "incomplete")) return "incomplete";
    if (states.every((s) => s === "completed")) return "completed";
    return null;
  }
  if (value && typeof value === "object") {
    if (typeof value.completed === "boolean") {
      return value.completed ? "completed" : "incomplete";
    }
    if (typeof value.complete === "boolean") {
      return value.complete ? "completed" : "incomplete";
    }
    const byStatus = trainingFromValue(value.status ?? value.state);
    if (byStatus) return byStatus;
    if (Array.isArray(value.modules)) {
      return trainingFromValue(value.modules);
    }
    if (Number.isFinite(value.completedCount) &&
        Number.isFinite(value.totalCount) && value.totalCount > 0) {
      return value.completedCount >= value.totalCount
        ? "completed" : "incomplete";
    }
  }
  return null;
}

// Školení: v upstream seznamu být nemusí. Chybějící údaj
// je „neznámé“, ne „hotové“ ani „chybí“ — způsobilost
// rozhodne upstream "me", ne odhad z neúplného seznamu.
export function volunteerTrainingOf(user) {
  const candidates = [
    user?.training, user?.trainingStatus, user?.training_status,
    user?.trainingCompleted, user?.training_complete,
    user?.safeguarding, user?.safeguardingStatus,
    user?.trainingModulesCompleted,
  ];
  let status = null;
  for (const candidate of candidates) {
    status = trainingFromValue(candidate);
    if (status) break;
  }
  if (!status) status = "unknown";
  return {
    status,
    label: status === "completed" ? "dokončené"
      : status === "incomplete" ? "nedokončené" : "neznámé",
  };
}

// Důvody nezpůsobilosti odvoditelné ze seznamu rolí.
// Konečné slovo má upstream "me" pro vrácenou stránku:
// role, e-smlouva i školení se tam ověří přesně.
export function volunteerListIneligibilityReasons(user) {
  const reasons = [];
  const email = volunteerEmailOf(user);
  if (!email || !EMAIL_RE.test(email)) {
    reasons.push("Účet nemá platný e-mail.");
  }
  if (user?.emailVerified === false) {
    reasons.push("E-mail účtu není ověřený.");
  }
  const role = volunteerRoleOf(user);
  if (!role || ["none", "user", "uzivatel", "uživatel"].includes(
    role.toLowerCase())) {
    reasons.push("Bez role dobrovolníka.");
  }
  const agreement = volunteerAgreementOf(user);
  if (agreement.active === false) {
    reasons.push("E-smlouva není aktivní.");
  }
  return reasons;
}

export function volunteerMatchesQuery(user, normalizedQuery,
    rawQuery = null) {
  // Search guard: neprázdný dotaz po normalizaci prázdný
  // nesmí vrátit nefiltrovaný seznam.
  if (rawQuery != null && String(rawQuery).trim() !== "" &&
      !normalizedQuery) return false;
  if (!normalizedQuery) return true;
  const haystack = normalizeSearchText([
    volunteerDisplayName(user) ?? "",
    volunteerEmailOf(user) ?? "",
    volunteerRoleOf(user) ?? "",
    user?.id ?? user?.userId ?? "",
  ].join(" "));
  return normalizedQuery.split(/\s+/)
    .every((part) => haystack.includes(part));
}

export function volunteerSubjectId(user) {
  const raw = user?.id ?? user?.userId ?? user?.subjectId;
  if (raw === null || raw === undefined) return null;
  const id = String(raw).trim();
  return /^\d{1,18}$/.test(id) ? id : null;
}
