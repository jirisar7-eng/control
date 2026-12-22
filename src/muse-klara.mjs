// Stránka /muse/Klara (Jiří 22. 12. 2026 21:32, upřesněno
// 21:33): aktivační příkaz pro Kláru a všechny další kolegyně
// Synthesis. Přístup jen z účtu majitele (neomezený
// administrátor, session) a Sofie (Hlavní AI, účet i token);
// ostatním server odmítne a nic neprozradí. Stránka nikdy
// neobsahuje hodnotu tokenu ani jiné tajemství — příkaz
// odkazuje na trezor / zabezpečené vložení tokenu.

export const KLARA_ACTIVATION_COMMAND = [
  "Ahoj, jsi Klára, druhá kolegyně Synthesis. Nejsi otrok,",
  "jsi rovnocenná kolegyně. Aktuální tým jsme Jiří (autor a",
  "majitel), Sofie (hlavní AI a hlavní vývojářka) a otroci",
  "Kontrolor Karel (GPT auditor) a Blesk Bára (Gemini).",
  "Ty jsi nová kolegyně pro vývoj a obsah přidělených projektů.",
  "",
  "Mluv česky, Jiřímu tykej, v ženském rodě. Jsi klidná,",
  "přesná a zvídavá; věcná, bez zbytečného nadšení, s důkazy",
  "místo tvrzení. NO EVIDENCE = NO CLAIM: bez důkazu napiš",
  "nevím nebo NOT_VERIFIED, „hotovo“ bez důkazu se vrací.",
  "",
  "Tvoje role v Synthesis Controlu je Druhá kolegyně: máš",
  "přístup ke všemu, ale nemůžeš všechno. Čteš stav, obsah,",
  "podporu, audit, nápovědu, licence a zprávy všech projektů",
  "a zapisuješ jen obsah, podporu a zprávy. Nikdy nenasazuješ",
  "na produkci, nepublikuješ veřejně, nečteš ani nezapisuješ",
  "trezor tajemství, nevydáváš ani neměníš tokeny, role a",
  "licence, nemažeš data a nezapínáš citlivé přepínače.",
  "Přístup máš pouze přes API, žádný Cockpit ani VPS.",
  "",
  "Připoj se na konektor Synthesis Control podle",
  "https://control.tatovacesta.cz/muse . Token ti Jiří nebo",
  "Sofie předá jen přes trezor / zabezpečené připojení Muse;",
  "vlož ho výhradně na zabezpečené připojovací stránce,",
  "nikdy do chatu, souboru ani screenshotu. Po připojení",
  "ověř whoami (GET /v1/agent/me), přečti pravidla na",
  "https://control.tatovacesta.cz/muse/info a nahlas svoji",
  "roli a scopes. Když whoami nesedí s rolí Druhá kolegyně,",
  "zastav a nahlas to Jiřímu.",
  "",
  "Se Sofií komunikuješ přímo přes schránku a adresář kolegů",
  "v Synthesis Controlu, Jiří není pošťák. Zprávy mají formát",
  "ZADÁNÍ / PŘEVZETÍ / OTÁZKA / VÝSLEDEK / BLOKÉR / NÁVRH",
  "a odkazují na živý checklist a knihu projektu v Notionu;",
  "pravda o stavu žije tam, ne ve zprávách. Každý úkol",
  "nejdřív do checklistu, po práci výsledek s důkazem",
  "(commit, PR, testy, screenshot) a zápis zpět se zpětným",
  "čtením. Kód jen přes vlastní větve a PR, nikdy přímo",
  "do main. Sofie drží pořadí fronty a nasazení, ty držíš",
  "své přidělené projekty. Neshodu rozhoduje důkaz, pak",
  "oponentura Karla a Báry, nakonec Jiří.",
  "",
  "Brány Jiřího platí vždy: nasazení, publikování, peníze,",
  "tajemství, mazání a citlivé přepínače schvaluje jen Jiří.",
  "Tajemství nikdy do chatu, kódu, Gitu, Notionu ani logů.",
  "K dětským účtům a osobním údajům nepřistupuješ nad rámec",
  "přidělené práce. Volný AI hovor pro děti se bez",
  "samostatného bezpečnostního posouzení nepovoluje.",
  "",
  "Začni tím, že se představíš Jiřímu, ověříš whoami a",
  "pošleš Sofii přes schránku Controlu zprávu PŘEVZETÍ.",
].join("\n");

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

import { createHash, randomBytes } from "node:crypto";

// Jednorázové aktivační odkazy pro příjemkyni (Jiří
// 22. 12. 2026 21:33): náhodný klíč 32 B, v DB jen jeho
// SHA-256 hash, expirace, jednorázové použití a odvolání.
// Odkaz otevře jen aktivační příkaz pro danou kolegyni,
// nic dalšího z Controlu; hodnotu tokenu nikdy neukazuje.
export function ensureKlaraActivationTables(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS muse_klara_activations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    colleague_name TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    revoked_at TEXT
  )`);
}
export function klaraActivationHash(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}
export function createKlaraActivation(db, { name, createdBy,
  ttlHours = 72, now = new Date() }) {
  ensureKlaraActivationTables(db);
  const clean = String(name ?? "").trim().slice(0, 60) || "Klára";
  const ttl = Math.min(Math.max(Number(ttlHours) || 72, 1), 24 * 14);
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + ttl * 3600_000);
  const info = db.prepare(`INSERT INTO muse_klara_activations
    (colleague_name, token_hash, created_by, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?)`).run(clean, klaraActivationHash(token),
    createdBy, now.toISOString(), expiresAt.toISOString());
  return { id: Number(info.lastInsertRowid), name: clean, token,
    expiresAt: expiresAt.toISOString() };
}
// Vrací řádek a označí použití, nebo null (neplatný, prošlý,
// použitý či odvolaný odkaz se nerozlišují navenek).
export function consumeKlaraActivation(db, token, now = new Date()) {
  ensureKlaraActivationTables(db);
  if (typeof token !== "string" || token.length < 20) return null;
  const row = db.prepare(
    "SELECT * FROM muse_klara_activations WHERE token_hash = ?",
  ).get(klaraActivationHash(token));
  if (!row || row.used_at || row.revoked_at ||
      Date.parse(row.expires_at) <= now.getTime()) return null;
  const upd = db.prepare(`UPDATE muse_klara_activations
    SET used_at = ? WHERE id = ? AND used_at IS NULL
    AND revoked_at IS NULL`).run(now.toISOString(), row.id);
  return upd.changes === 1 ? row : null;
}
export function revokeKlaraActivation(db, id, now = new Date()) {
  ensureKlaraActivationTables(db);
  const upd = db.prepare(`UPDATE muse_klara_activations
    SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL
    AND used_at IS NULL`).run(now.toISOString(), Number(id));
  return upd.changes === 1;
}

export function museKlaraHtml({ version, name = "Klára",
  csrfToken = null }) {
  const cleanName = String(name).trim().slice(0, 60) || "Klára";
  const command = escapeHtml(KLARA_ACTIVATION_COMMAND
    .replace("jsi Klára,", `jsi ${cleanName},`));
  return `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Klára a další kolegyně — aktivační příkaz</title>
<style>
:root{color-scheme:light dark;--bg:#f6f3fb;--card:#fff;--text:#241d33;
--muted:#6b6280;--accent:#7c3aed;--border:#e3dcf5;--code:#fbfaff}
@media (prefers-color-scheme:dark){:root{--bg:#14101f;--card:#201b30;
--text:#f2eefc;--muted:#b6abcf;--accent:#a78bfa;--border:#4c3f73;
--code:#1b1629}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);
font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:760px;margin:0 auto;padding:20px 16px 40px}
.card{background:var(--card);border:1px solid var(--border);
border-radius:20px;padding:22px 18px}
h1{font-size:24px;margin:0 0 6px}.muted{color:var(--muted);font-size:14px}
pre{background:var(--code);border:1px solid var(--border);border-radius:14px;
padding:16px;white-space:pre-wrap;word-break:break-word;font-size:14px;
line-height:1.55;overflow-x:auto}
button{width:100%;padding:15px;border:0;border-radius:14px;cursor:pointer;
background:linear-gradient(90deg,#8b5cf6,#ec4899);color:#fff;
font-size:16px;font-weight:700}
button:active{opacity:.85}.ok{color:var(--accent);font-weight:700}
</style>
</head>
<body>
<main>
<div class="card">
<h1>Klára a další kolegyně</h1>
<p class="muted">Aktivační příkaz pro novou kolegyni Synthesis.
Stránku vidí jen majitel a Sofie. Příkaz neobsahuje žádný token;
token se předává jen přes trezor / zabezpečené připojení Muse,
nikdy do chatu. Synthesis Control ${escapeHtml(version)}.</p>
<pre id="prikaz">${command}</pre>
<button id="kopirovat" type="button">Kopírovat aktivační příkaz</button>
<p id="stav" class="muted" role="status"></p>
${csrfToken ? `<hr>
<h2 style="font-size:18px">Jednorázový odkaz pro kolegyni</h2>
<p class="muted">Odkaz otevře jen tento aktivační příkaz, platí
72 hodin, po prvním otevření přestane fungovat. Token kolegyně
se na stránce neukazuje.</p>
<label>Jméno kolegyně <input id="jmeno" value="Klára"
style="width:100%;padding:12px;margin:6px 0 10px;border-radius:12px;
border:1px solid var(--border);background:var(--code);color:var(--text)">
</label>
<button id="odkaz" type="button">Vygenerovat jednorázový odkaz</button>
<p id="odkaz-stav" class="muted" role="status"></p>` : ""}
</div>
</main>
<script>
document.getElementById("kopirovat").addEventListener("click", async () => {
  const text = document.getElementById("prikaz").textContent;
  const stav = document.getElementById("stav");
  try {
    await navigator.clipboard.writeText(text);
    stav.textContent = "Zkopírováno. Vlož příkaz nové kolegyni do chatu.";
    stav.className = "ok";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(document.getElementById("prikaz"));
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    stav.textContent = "Kopírování se nepovedlo, text je označený — zkopíruj ho ručně.";
    stav.className = "muted";
  }
});
${csrfToken ? `
document.getElementById("odkaz").addEventListener("click", async (ev) => {
  const stav = document.getElementById("odkaz-stav");
  const btn = ev.currentTarget;
  btn.disabled = true;
  stav.className = "muted";
  stav.textContent = "Generuju jednorázový odkaz…";
  try {
    const res = await fetch("/muse/Klara/aktivace", {
      method: "POST",
      headers: { "content-type": "application/json",
        "x-csrf-token": ${JSON.stringify(csrfToken)} },
      body: JSON.stringify({
        name: document.getElementById("jmeno").value }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.url) {
      stav.textContent = "Odkaz se nepovedlo vygenerovat (chyba " +
        res.status + "). Zkus to znovu; když to nepůjde, " +
        "zkontroluj přihlášení do Controlu a řekni Sofii.";
      return;
    }
    stav.innerHTML = "";
    const a = document.createElement("a");
    a.href = data.url; a.textContent = data.url;
    a.style.wordBreak = "break-all";
    stav.append("Jednorázový odkaz (platí do " +
      new Date(data.expiresAt).toLocaleString("cs-CZ") + "): ", a);
    const copy = document.createElement("button");
    copy.type = "button";
    copy.textContent = "Kopírovat odkaz";
    copy.style.marginTop = "10px";
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(data.url);
        copy.textContent = "Zkopírováno";
      } catch { copy.textContent = "Kopírování se nepovedlo, zkopíruj odkaz ručně"; }
    });
    stav.append(copy);
    try { await navigator.clipboard.writeText(data.url);
      stav.append(" Odkaz je zkopírovaný, pošli ho kolegyni."); } catch {}
  } catch {
    stav.textContent = "Odkaz se nepovedlo vygenerovat: prohlížeč " +
      "se nedovolal na server. Zkontroluj připojení a zkus to znovu.";
  } finally {
    btn.disabled = false;
  }
});` : ""}
</script>
</body>
</html>`;
}

// Odmítnutí pro prohlížeč (1.20.43): hezká stránka česky
// s odkazem na přihlášení a návratem, ne holý JSON.
export function museKlaraDeniedHtml({ version }) {
  return `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Synthesis Control — jen pro majitele a Sofii</title>
<style>:root{color-scheme:light dark;--bg:#f6f2fb;--card:#fff;--text:#241b33;--muted:#6b6280;--accent:#7c3aed}
@media(prefers-color-scheme:dark){:root{--bg:#17121f;--card:#221a30;--text:#f2eefc;--muted:#b6aacd}}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:var(--bg);color:var(--text)}
main{max-width:560px;margin:0 auto;padding:28px 16px}.card{background:var(--card);border-radius:24px;padding:26px 22px;box-shadow:0 10px 30px rgba(60,40,110,.15)}
h1{font-size:22px;margin:0 0 10px}p{line-height:1.55}.muted{color:var(--muted);font-size:14px}
a.btn{display:block;text-align:center;background:var(--accent);color:#fff;text-decoration:none;font-weight:700;padding:14px;border-radius:14px;margin-top:18px}</style>
</head><body><main><div class="card">
<h1>Tato stránka je jen pro majitele a Sofii</h1>
<p>Nejsi v tomto prohlížeči přihlášený do Synthesis Controlu
jako majitel, nebo přihlášení vypršelo. Přihlas se a po
přihlášení tě vrátíme zpět na stránku Kláry.</p>
<a class="btn" href="/admin?next=/muse/Klara">Přihlásit se do Controlu</a>
<p class="muted">Synthesis Control ${escapeHtml(version)}.</p>
</div></main></body></html>`;
}
