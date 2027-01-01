// Striktní stránkování a search guard (1.22.0, balík
// nálezů Motoru 26. 12. 2026): limit/offset se nikdy
// tiše neignorují ani neořezávají na platnou hodnotu —
// záporný, nulový (u limitu), nečíselný nebo desetinný
// vstup je chyba 400. Dotaz složený jen z combining
// značek / neviditelných znaků se normalizací složí na
// prázdný a nesmí vrátit nefiltrovaný seznam.

export function normalizeSearchQuery(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[​‌‍﻿­]/g, "")
    .toLowerCase().replace(/\s+/g, " ").trim();
}

// Guard: původně neprázdný dotaz, po normalizaci prázdný
// => hledání nic nenajde (ne celý seznam).
export function searchGuard(rawQuery) {
  const raw = String(rawQuery ?? "");
  const normalized = normalizeSearchQuery(raw);
  return {
    raw, normalized,
    emptyAfterNormalize: raw.trim() !== "" && normalized === "",
    active: normalized !== "",
  };
}
export function matchesSearch(rawQuery, haystack) {
  const g = searchGuard(rawQuery);
  if (g.emptyAfterNormalize) return false;
  if (!g.active) return true;
  const hay = normalizeSearchQuery(haystack);
  return g.normalized.split(" ").every((w) => hay.includes(w));
}

const INT_RE = /^-?\d+$/;
export function strictIntParam(params, name, {
  fallback = null, min = null, max = null,
} = {}) {
  const raw = params.get(name);
  if (raw == null || raw === "") return { value: fallback };
  if (!INT_RE.test(raw.trim())) {
    return { error: `invalid_${name}`,
      message: `${name} musí být celé číslo.` };
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) ||
      (min != null && value < min) ||
      (max != null && value > max)) {
    return { error: `invalid_${name}`,
      message: `${name} musí být celé číslo` +
        (min != null ? ` >= ${min}` : "") +
        (max != null ? ` a <= ${max}` : "") + "." };
  }
  return { value };
}

// limit/offset pro seznamové endpointy. maxLimit=null
// znamená bez stropu (tým), ale záporné/nulové hodnoty
// jsou pořád chyba. Neznámé parametry řeší volající.
export function parsePageParams(params, {
  defaultLimit = 50, maxLimit = null,
} = {}) {
  const limit = strictIntParam(params, "limit", {
    fallback: defaultLimit, min: 1, max: maxLimit });
  if (limit.error) return limit;
  const offset = strictIntParam(params, "offset", {
    fallback: 0, min: 0 });
  if (offset.error) return offset;
  return { limit: limit.value, offset: offset.value };
}

export function pageSlice(items, { limit, offset }) {
  const total = items.length;
  const page = items.slice(offset, offset + limit);
  return { items: page, total, limit, offset,
    hasMore: offset + page.length < total,
    nextOffset: offset + page.length < total
      ? offset + page.length : null };
}

export function unknownParams(params, allowed) {
  for (const key of params.keys()) {
    if (!allowed.includes(key)) {
      return { error: "unknown_filter",
        message: `Neznámý parametr ${key}; povolené: ` +
          `${allowed.join(", ")}.` };
    }
  }
  return null;
}
