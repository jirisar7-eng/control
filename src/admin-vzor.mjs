// Administrace Controlu podle schvaleneho vzoru vzhledu (Jiri 23. 12. 2026,
// INFO id 420): prepinac projektu nahore, PROD + stav agentniho API, leve menu
// Projekty a obsah / Tym a AI kolegove / Globalni, prehled projektu jako karty,
// detail brany s dukazem a tlacitky Vratit/Zamitnout/Schvalit, mobilni spodni
// navigace Domu/Obsah/Ukoly/Brany + Schranka a Vice. Ciste renderovaci funkce
// bez zavislosti; zapojeni do HTTP a nasazeni resi Sofie podle bran.
// Pravidla vzoru: ukazkova data musi byt oznacena, popisky cesky, MFA jen pro lidi.

export const LEVE_MENU = [
  { id: "projekty-obsah", popisek: "Projekty a obsah" },
  { id: "tym-kolegove", popisek: "Tým a AI kolegové" },
  { id: "globalni", popisek: "Globální" },
];

export const MOBILNI_NAVIGACE = [
  { id: "domu", popisek: "Domů" },
  { id: "obsah", popisek: "Obsah" },
  { id: "ukoly", popisek: "Úkoly" },
  { id: "brany", popisek: "Brány" },
  { id: "schranka", popisek: "Schránka" },
  { id: "vice", popisek: "Více" },
];

export const AKCE_BRANY = [
  { id: "vratit", popisek: "Vrátit" },
  { id: "zamitnout", popisek: "Zamítnout" },
  { id: "schvalit", popisek: "Schválit" },
];

// Brany Jiriho: tyto akce nikdy neprovadi agent sam, jen pripravi podklady.
export const BRANY_JIRIHO = [
  "nasazeni-verze",
  "publikovani-verze",
  "penize",
  "tajemstvi",
  "mazani-dat",
  "citlive-prepinace",
  "tokeny",
  "role",
];

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function requireText(value, field) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Chybí povinné pole: ${field}`);
  }
  return value.trim();
}

// Stav brany: bez dukazu nelze schvalit (NO EVIDENCE = NO CLAIM).
export function vyhodnotBranu(brana) {
  const dukaz = typeof brana?.dukaz === "string" ? brana.dukaz.trim() : "";
  const jeBranaJiriho = BRANY_JIRIHO.includes(brana?.druh);
  return {
    id: requireText(brana?.id, "id brány"),
    nazev: requireText(brana?.nazev, "název brány"),
    druh: brana?.druh ?? null,
    jeBranaJiriho,
    maDukaz: dukaz !== "",
    lzeSchvalit: dukaz !== "",
    duvod: dukaz === "" ? "Chybí důkaz — bez důkazu nelze schválit (NOT_VERIFIED)." : null,
    // MFA se vyzaduje jen u lidi, nikdy u agentu.
    mfa: brana?.schvalovatel?.druh === "clovek" ? "vyžadováno" : "neplatí pro agenty",
  };
}

export function renderDetailBrany(brana) {
  const stav = vyhodnotBranu(brana);
  const ukazkova = brana?.ukazkovaData === true;
  const tlacitka = AKCE_BRANY.map((akce) => {
    const disabled =
      akce.id === "schvalit" && !stav.lzeSchvalit ? " disabled" : "";
    return `<button type="button" data-akce="${akce.id}"${disabled}>${akce.popisek}</button>`;
  }).join("");
  return `<section class="detail-brany" aria-label="Detail brány">
  <h2>${escapeHtml(stav.nazev)}</h2>
  ${ukazkova ? '<p class="ukazkova-data">Ukázková data — nejde o živý stav.</p>' : ""}
  ${stav.jeBranaJiriho ? '<p class="brana-jiriho">Brána Jiřího: agent jen připraví podklady, rozhoduje Jiří.</p>' : ""}
  <h3>Důkaz</h3>
  ${stav.maDukaz ? `<p>${escapeHtml(brana.dukaz)}</p>` : `<p>${escapeHtml(stav.duvod)}</p>`}
  <p>Schvalovatel: ${escapeHtml(brana?.schvalovatel?.jmeno ?? "neuveden")} (MFA: ${stav.mfa})</p>
  <div class="akce-brany">${tlacitka}</div>
</section>`;
}

export function renderPrehledProjektu(projekt) {
  const karty = (projekt?.karty ?? []).map((karta) => {
    const ukazkova = karta.ukazkovaData === true || projekt.ukazkovaData === true;
    return `<article class="karta">
      <h3>${escapeHtml(requireText(karta.nazev, "název karty"))}</h3>
      <p>${escapeHtml(karta.hodnota ?? "")}</p>
      ${ukazkova ? '<p class="ukazkova-data">Ukázková data</p>' : ""}
    </article>`;
  }).join("");
  return `<section class="prehled-projektu" aria-label="Přehled projektu">
  <h2>${escapeHtml(requireText(projekt?.nazev, "název projektu"))}</h2>
  <div class="karty">${karty}</div>
</section>`;
}

// Kostka administrace: hlavicka s prepinacem projektu, PROD a stavem API,
// leve menu, obsah a mobilni spodni navigace.
export function renderAdministrace({ projekty = [], aktivniProjektId, prostredi = "PROD", stavApi, obsahHtml = "" } = {}) {
  const moznosti = projekty.map((p) => {
    const selected = p.id === aktivniProjektId ? " selected" : "";
    return `<option value="${escapeHtml(p.id)}"${selected}>${escapeHtml(p.nazev)}</option>`;
  }).join("");
  const menu = LEVE_MENU.map(
    (polozka) => `<li><a href="#${polozka.id}">${polozka.popisek}</a></li>`,
  ).join("");
  const mobilni = MOBILNI_NAVIGACE.map(
    (polozka) => `<a href="#${polozka.id}">${polozka.popisek}</a>`,
  ).join("");
  const api = stavApi?.ok === true
    ? `Agentní API: v provozu${stavApi.verze ? ` (verze ${escapeHtml(stavApi.verze)})` : ""}`
    : "Agentní API: stav NOT_VERIFIED";
  return `<!doctype html>
<html lang="cs">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Administrace Synthesis Control</title></head>
<body>
<header>
  <label>Projekt <select name="projekt" aria-label="Přepínač projektu">${moznosti}</select></label>
  <span class="prostredi">${escapeHtml(prostredi)}</span>
  <span class="stav-api">${api}</span>
</header>
<nav class="leve-menu" aria-label="Hlavní menu"><ul>${menu}</ul></nav>
<main>${obsahHtml}</main>
<nav class="mobilni-navigace" aria-label="Mobilní navigace">${mobilni}</nav>
</body>
</html>`;
}
