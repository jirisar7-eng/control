// Formát schránky kolegů (Klára, ZADÁNÍ id 703, sloučeno do
// 1.20.65) + lidské překlady Jiřího 24. 12. 2026 22:16:
// schránka čtivá pro člověka, ne pro programátora. Žádná
// technická id v hlavním textu – jména (Jiří, Sofie, Klára,
// Tomáš) a lidské věty; technický detail jen do rozbalitelného
// „Podrobnosti pro správce“. Stejné funkce běží i v klientovi
// administrace (admin.mjs), tady je sdílená verze pro testy.

export const DISPLAY_NAMES = {
  "agent:sofie": "Sofie",
  sofie: "Sofie",
  "hlavni-ai": "Sofie",
  "agent:hlavni-ai": "Sofie",
  "sofie@tatovacesta.cz": "Sofie",
  "agent:druha-kolegyne-vsechny-projekty-muse": "Klára",
  "druha-kolegyne-vsechny-projekty-muse": "Klára",
  "druha-kolegyne": "Klára",
  "zastupkyne-sofie": "Klára",
  "agent:zastupkyne-sofie": "Klára",
  "agent:druha-kolegyne": "Klára",
  "agent:dobrovolnik-podpora-vsechny-projekty-muse": "Tomáš",
  "dobrovolnik-podpora-vsechny-projekty-muse": "Tomáš",
  "agent:tomas": "Tomáš",
  tomas: "Tomáš",
  "tester-zarizeni": "Tomáš",
  "agent:tester-zarizeni": "Tomáš",
  "sarji@seznam.cz": "Jiří",
  "jirisar@tatovacesta.cz": "Jiří",
  "mallfuriionn@gmail.com": "Jiří",
  jiri: "Jiří",
  "agent:jiri": "Jiří",
  "system:synthesis-control": "Control",
  system: "Control",
};

// Nikdy nevrací technické id do hlavního zobrazení.
export function displayName(actor, fallbackName) {
  if (!actor) {
    return fallbackName &&
      !/^(agent:|.*-muse$|.*@)/.test(fallbackName) &&
      !fallbackName.includes("-") ? fallbackName : "—";
  }
  const raw = String(actor);
  if (DISPLAY_NAMES[raw]) return DISPLAY_NAMES[raw];
  const bare = raw.replace(/^(agent|human|user):/, "");
  if (DISPLAY_NAMES[bare]) return DISPLAY_NAMES[bare];
  const low = bare.toLowerCase();
  if (low.includes("kolegyne") || low.includes("klara")) return "Klára";
  if (low.includes("sofie") || low.includes("hlavni-ai")) return "Sofie";
  if (low.includes("tomas") || low.includes("tester")) return "Tomáš";
  if (low.includes("jiri") || low.includes("sarji")) return "Jiří";
  if (fallbackName && !/^(agent:|.*-muse$|.*@)/.test(fallbackName) &&
      !fallbackName.includes("-")) return fallbackName;
  if (low.includes("@")) return "Kolega";
  if (/-muse$/.test(bare) || bare.includes("-") ||
      bare.includes("_")) return "Kolega";
  return bare.charAt(0).toUpperCase() + bare.slice(1);
}

// Příjemce podle tokenu: jméno z mapy tokenů, jinak lidsky.
export function recipientName(message, tokenNames = {}) {
  const m = message || {};
  if (m.recipientName) return displayName(null, m.recipientName);
  if (m.recipientTokenId != null &&
      tokenNames[m.recipientTokenId]) {
    return displayName(tokenNames[m.recipientTokenId]);
  }
  if (m.recipientRole) return displayName(m.recipientRole);
  if (m.recipientEmail) return displayName(m.recipientEmail);
  if (m.recipientSubjectId) return "Kolega";
  if (m.recipientTokenId != null) return "Kolega";
  return "—";
}

const STATE_LABELS = {
  novy: "NOVÝ", zadano: "ZADÁNO", doruceno: "DORUČENO",
  precteno: "PŘEČTENO", prijato: "PŘIJATO", prevzaty: "PŘEVZATÝ",
  pracuje: "PRACUJE NA TOM", bezi: "BĚŽÍ", ceka: "ČEKÁ",
  bloker: "BLOKÉR", hotovo: "HOTOVO", overeno: "OVĚŘENO",
  uzavreno: "UZAVŘENO", zruseno: "ZRUŠENO", info: "INFORMACE",
  answered: "ODPOVĚZENO", delivered: "DORUČENO",
  read: "PŘEČTENO", closed: "UZAVŘENO", new: "NOVÁ",
  expired: "VYPRŠELÁ", active: "AKTIVNÍ", revoked: "ODVOLANÁ",
  pending: "ČEKÁ NA SCHVÁLENÍ", approved: "SCHVÁLENO",
  rejected: "ZAMÍTNUTO", verified: "OVĚŘENO",
  not_verified: "ZATÍM NEOVĚŘENO",
};
export function stateLabel(state) {
  const key = String(state || "").toLowerCase();
  return STATE_LABELS[key] || "—";
}

export function typeLabel(type, fallback) {
  const labels = {
    zadani: "ZADÁNÍ", prevzeti: "PŘEVZETÍ", vysledek: "VÝSLEDEK",
    bloker: "BLOKÉR", otazka: "OTÁZKA", info: "INFORMACE",
    message: "ZPRÁVA",
  };
  return labels[String(type || "").toLowerCase()] ||
    (fallback && !fallback.includes("-") ? fallback : "ZPRÁVA");
}

export function priorityLabel(priority) {
  return { low: "nízká", normal: "běžná", high: "vysoká" }[
    String(priority || "").toLowerCase()] || "běžná";
}

export function verificationLabel(state) {
  const labels = {
    verified: "ověřeno", not_verified: "zatím neověřeno",
    local_tested: "ověřeno lokálně",
    deployed_verified: "ověřeno po nasazení",
    production_verified: "ověřeno v provozu",
  };
  return labels[String(state || "").toLowerCase()] ||
    "zatím neověřeno";
}

// Autorizace lidsky: sofie-jiriho-jmenem -> Sofie jedná
// Jiřího jménem. Neznámý základ se do hlavního textu nepíše.
export function authorizationSentence(authorization) {
  const a = authorization || {};
  const parts = [];
  if (a.createdBy) parts.push(`Zadal(a) ${displayName(a.createdBy)}`);
  if (a.authorizedBy &&
      displayName(a.authorizedBy) !== displayName(a.createdBy)) {
    parts.push(`pověřil(a) ${displayName(a.authorizedBy)}`);
  }
  if (a.authorizationBasis === "sofie-jiriho-jmenem") {
    parts.push("Sofie jedná Jiřího jménem");
  } else if (a.authorizationBasis === "jiri-osobne") {
    parts.push("schválil Jiří osobně");
  }
  if (a.approvedBy) {
    parts.push(`bránu schválil(a) ${displayName(a.approvedBy)}`);
  }
  return parts.join(" · ");
}

// Čekání na bránu lidsky, např. „Čeká na bránu tajemství –
// drží Sofie.“
export function waitingSentence(text) {
  const t = czechText(String(text || ""));
  if (!t) return "";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// Texty psané bez diakritiky převést na čitelnou češtinu a
// technické hodnoty nahradit lidskými jmény/větami.
const DIACRITICS = [
  [/\bCEKA\b/g, "ČEKÁ"], [/\bCeka\b/g, "Čeká"],
  [/\bceka\b/g, "čeká"], [/\bBLOKER\b/g, "BLOKÉR"],
  [/\bHOTOVO\b/g, "HOTOVO"],
  [/brana tajemstvi/g, "brána tajemství"],
  [/branu tajemstvi/g, "bránu tajemství"],
  [/brana\b/g, "brána"], [/branu\b/g, "bránu"],
  [/tajemstvi/g, "tajemství"], [/dalsi krok/g, "další krok"],
  [/nasazeni/g, "nasazení"], [/pristupy/g, "přístupy"],
  [/overeni/g, "ověření"], [/zprava/g, "zpráva"],
  [/schranka/g, "schránka"], [/ukol/g, "úkol"],
  [/NOT_VERIFIED/g, "zatím neověřeno"],
  [/agent:druha-kolegyne-vsechny-projekty-muse/g, "Klára"],
  [/agent:sofie/g, "Sofie"], [/agent:tomas/g, "Tomáš"],
  [/sofie-jiriho-jmenem/g, "Sofie jedná Jiřího jménem"],
];
export function czechText(text) {
  let out = String(text ?? "");
  for (const [re, rep] of DIACRITICS) out = out.replace(re, rep);
  return out;
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Formát těla zprávy: odstavce, nadpisy, odrážky i číslované
// seznamy, klikací odkazy, escapování HTML.
export function formatMessageHtml(body) {
  const lines = String(body ?? "").replace(/\r\n?/g, "\n")
    .split("\n");
  const html = [];
  let list = null;
  const closeList = () => {
    if (list) { html.push(`</${list}>`); list = null; }
  };
  const inline = (s) => esc(s)
    .replace(/(https?:\/\/[^\s<]+)/g,
      '<a href="$1" target="_blank" ' +
      'rel="noopener noreferrer">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { closeList(); continue; }
    const bullet = line.match(/^[-•*]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    const heading = line.match(/^#{1,3}\s+(.*)$/) ||
      (/^[A-ZÁ-Ž][^.!?]{2,60}:$/.test(line) ? [null, line] : null);
    if (bullet || numbered) {
      const kind = bullet ? "ul" : "ol";
      if (list !== kind) {
        closeList(); html.push(`<${kind}>`); list = kind;
      }
      html.push(`<li>${inline((bullet || numbered)[1])}</li>`);
    } else if (heading) {
      closeList(); html.push(`<h4>${inline(heading[1])}</h4>`);
    } else {
      closeList(); html.push(`<p>${inline(line)}</p>`);
    }
  }
  closeList();
  return html.join("\n");
}

// Časová osa: sloučit duplicitní řádky, jména a stavy lidsky,
// autorizace jako věta, ne technický základ.
export function dedupeTimeline(events) {
  const seen = new Set(); const out = [];
  for (const e of events || []) {
    const key = `${e.at}|${e.kind}|${e.actor || ""}|` +
      `${e.messageId || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...e,
      actorName: e.actor ? displayName(e.actor) : null,
      label: czechText(e.label || stateLabel(e.kind)),
      authorizedName: e.authorizedBy
        ? displayName(e.authorizedBy) : null,
      authorizationText: authorizationSentence(e),
      noteText: e.note ? czechText(e.note) : null });
  }
  return out;
}

// Stručná hlavička úkolu pro seznam i detail.
export function taskHeader({ id, type, typeLabel: tl, subject,
  state, holderActor, holderName, lastActivityAt }) {
  return {
    title: `#${id} · ${typeLabel(type, tl)} · ${subject}`,
    state: stateLabel(state),
    worker: holderActor || holderName
      ? displayName(holderActor, holderName) : "nikdo",
    lastActivityAt: lastActivityAt || null,
  };
}

// Slabě viditelné ID stránky dole na každé stránce.
export function pageIdFooter(pageId) {
  return `<footer class="page-id" aria-hidden="true">` +
    `${esc(String(pageId))}</footer>`;
}

// Časová osa lidsky (Jiří 24. 12. 2026 22:20): věty se
// jmény, stručný český čas, duplicitní kroky sloučené,
// technický detail jen do „Podrobnosti pro správce“.
const VERBS = {
  "Sofie": { zadal: "zadala", prevzal: "převzala",
    poslal: "poslala", narazil: "narazila" },
  "Klára": { zadal: "zadala", prevzal: "převzala",
    poslal: "poslala", narazil: "narazila" },
  "Tomáš": { zadal: "zadal", prevzal: "převzal",
    poslal: "poslal", narazil: "narazil" },
  "Jiří": { zadal: "zadal", prevzal: "převzal",
    poslal: "poslal", narazil: "narazil" },
};
function verb(name, key) {
  return (VERBS[name] || {})[key] || `${key}(a)`;
}
const DATIVE = { "Klára": "Kláře", "Sofie": "Sofii",
  "Tomáš": "Tomášovi", "Jiří": "Jiřímu" };
export function cleanNote(note, subject) {
  let t = czechText(String(note || ""))
    .replace(/BEZPECNE_SE_SAMEM|TATA_MA_PRAVO|MATEMATIKA_SE_SAMEM|PIKTOS|PRVNI_POMOC_SE_SAMEM|SAMOVY_MINIHY|CTENI_SE_SAMEM|RODINNY_KALENDAR|SYNTHESIS_KOLEBKA|SAMUV_SVET_KOLEM_NAS/g, "")
    .replace(/agent:[a-z0-9-]+/gi, (m) => displayName(m))
    .replace(/\s*·\s*verze zadání \d+/g, "")
    .replace(/\s+/g, " ").trim();
  if (subject && (t === subject ||
      t.replace(/^(ZADÁNÍ|VÝSLEDEK|INFO):\s*/, "") ===
        String(subject).replace(/^(ZADÁNÍ|VÝSLEDEK|INFO):\s*/, ""))) {
    return "";
  }
  return t;
}
export function shortDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getDate()}. ${d.getMonth() + 1}. ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function timelineSentence(event, context = {}) {
  const e = event || {};
  const who = e.actor ? displayName(e.actor) : null;
  const recipient = context.recipientName || null;
  const note = cleanNote(e.note, context.subject);
  const kind = String(e.kind || e.event || "").toLowerCase();
  switch (kind) {
    case "zadano": case "novy":
      return who
        ? `${who} ${verb(who, "zadal")} úkol` +
          (recipient && recipient !== who
            ? ` ${DATIVE[recipient] || recipient}` : "")
        : "Úkol byl zadán";
    case "doruceno": return "Zpráva byla doručena";
    case "precteno": return "Zpráva byla přečtena";
    case "prijato": case "prevzaty":
      return who ? `${who} si úkol ${verb(who, "prevzal")}`
        : "Úkol byl převzat";
    case "pracuje": case "bezi":
      return (who ? `${who} na úkolu pracuje` : "Na úkolu se pracuje") +
        (note ? ` – ${note}` : "");
    case "vysledek":
      return who ? `${who} ${verb(who, "poslal")} výsledek`
        : "Výsledek byl poslán";
    case "bloker":
      return (who ? `${who} ${verb(who, "narazil")} na blokér`
        : "Narazilo se na blokér") + (note ? ` – ${note}` : "");
    case "ceka":
      return note ? `Čeká se: ${note}` : "Čeká se na další krok";
    case "hotovo": return "Úkol je hotový";
    case "overeno": return "Výsledek je ověřený";
    case "uzavreno": return "Úkol byl uzavřen";
    case "zruseno": return "Úkol byl zrušen";
    case "info":
      return note || (who ? `Informace od ${genitiveName(who)}` : "Informace");
    default: {
      const label = czechText(e.label || stateLabel(kind));
      return (who ? `${label} – ${who}` : label) +
        (note ? `: ${note}` : "");
    }
  }
}
// Sloučí NOVÝ/DORUČENO/PŘEČTENO po sobě do jednoho řádku a
// odstraní duplicity; vrací {at, text} pro zobrazení.
export function genitiveName(name) {
  return { "Klára": "Kláry", "Sofie": "Sofie",
    "Tomáš": "Tomáše", "Jiří": "Jiřího",
    "Karel": "Karla", "Bára": "Báry" }[name] || name;
}
export function humanTimeline(events, context = {}) {
  const rows = dedupeTimeline(events);
  const kinds = new Set(rows.map((e) =>
    String(e.kind || e.event || "").toLowerCase()));
  const out = [];
  let delivery = null;
  const flush = () => {
    if (delivery) { out.push(delivery); delivery = null; }
  };
  for (const e of rows) {
    const kind = String(e.kind || e.event || "").toLowerCase();
    if (["doruceno", "precteno"].includes(kind)) {
      if (!delivery) {
        delivery = { at: e.at, kinds: [kind],
          text: kind === "precteno"
            ? "Zpráva byla doručena a přečtena"
            : "Zpráva byla doručena" };
      } else if (kind === "precteno") {
        delivery.text = "Zpráva byla doručena a přečtena";
        delivery.at = e.at;
      }
      continue;
    }
    if ((kind === "zadani" && kinds.has("zadano")) ||
        (kind === "vysledek" &&
          rows.some((r) => r !== e &&
            String(r.kind || "").toLowerCase() === "vysledek" &&
            r.actor))) continue;
    flush();
    const text = timelineSentence(e, context);
    const last = out[out.length - 1];
    if (last && last.text === text) continue;
    out.push({ at: e.at, text });
  }
  flush();
  return out;
}
