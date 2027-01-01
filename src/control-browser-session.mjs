// Jednorázové přihlášení kolegů do Controlu v prohlížeči
// bez hesla v chatu (1.22.88, blokér Kláry 18428).
//
// Dosavadní POST /api/agent/browser-session vydává jen
// session do administrace Táty (tatovacesta.cz) a parametry
// email/tokenId ignoruje, takže kolega se do Controlu
// v prohlížeči nedostal jinak než heslem, které prohlížeč
// ze šifrovaného předání sám do formuláře nevpíše.
//
// Nová cesta target:"control" na témž endpointu:
// - Sofie (hlavní AI + admin:write) smí vydat odkaz pro
//   konkrétního kolegu podle email nebo tokenId.
// - Kolega si přes vlastní agentní token vydá odkaz jen
//   pro vlastní účet (bez email/tokenId, nebo se svým).
// - Odkaz je jednorázový, platí 5 minut, v DB je jen
//   SHA-256 hash tokenu, hodnota se vrací právě jednou
//   volajícímu a nikdy není v auditu ani logu.
// - Uplatnění: stránka /agent-prihlaseni čte token jen
//   z fragmentu URL (#token=…) a pošle ho POST tělem na
//   /v1/agent/control-browser-session/claim; server token
//   atomicky spotřebuje a založí běžnou admin session
//   cílového účtu (cookie control_session). RBAC účtu
//   (project_scope + admin_project_access) se čte při
//   každém požadavku jako u přihlášení heslem, takže
//   session nedává nic navíc proti účtu kolegy.
// - Cílový účet musí existovat jako admin_users a být
//   navázaný na aktivní agentní token kolegy (subject_email
//   nebo schránka tokenu), případně být účet hlavní AI.
//   Běžný lidský účet ani majitel se touhle cestou
//   nepřihlašuje: majitel dál heslo + MFA, kolegové mají
//   agentní token jako druhý faktor místo hesla.

import { createHash, randomBytes } from "node:crypto";
import { normalizeEmail } from "./auth.mjs";

export const CONTROL_BROWSER_LINK_TTL_MS = 5 * 60_000;
export const CONTROL_BROWSER_LINK_PATH = "/agent-prihlaseni";
export const CONTROL_BROWSER_PUBLIC_BASE =
  "https://control.tatovacesta.cz";

export function ensureControlBrowserLinkTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS control_browser_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      admin_user_id INTEGER NOT NULL
        REFERENCES admin_users(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      issued_by_token_id INTEGER,
      issued_by_actor TEXT,
      target_token_id INTEGER,
      self_service INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      revoked_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_control_browser_links_user
      ON control_browser_links(admin_user_id);
    CREATE INDEX IF NOT EXISTS idx_control_browser_links_expires
      ON control_browser_links(expires_at);
  `);
}

export function controlBrowserLinkTokenHash(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

// E-mail vázaný na agentní token: subject_email, jinak
// schránka tokenu (agent_mailboxes). Obojí zakládá jen
// Sofie/majitel, kolega si vazbu sám nepřepíše.
export function emailForAgentToken(db, tokenRow) {
  if (!tokenRow) return null;
  const direct = normalizeEmail(tokenRow.subject_email ?? "");
  if (direct) return direct;
  try {
    const box = db.prepare(
      "SELECT email FROM agent_mailboxes WHERE token_id = ?",
    ).get(Number(tokenRow.id));
    const email = normalizeEmail(box?.email ?? "");
    if (email) return email;
  } catch { /* tabulka schránek nemusí v testu existovat */ }
  return null;
}

// Aktivní agentní token navázaný na e-mail (kolega), nebo
// null. Slouží jako důkaz, že cílový admin účet patří
// kolegovi s agentní identitou, ne běžnému člověku.
export function activeAgentTokenForEmail(db, email, nowIso) {
  const e = normalizeEmail(email);
  if (!e) return null;
  const rows = db.prepare(
    `SELECT * FROM agent_tokens
      WHERE subject_type = 'agent' AND revoked_at IS NULL
        AND expires_at > ?
      ORDER BY id DESC`,
  ).all(nowIso);
  for (const row of rows) {
    if (emailForAgentToken(db, row) === e) return row;
  }
  return null;
}

// Vydá jednorázový odkaz. Nový odkaz pro týž účet ruší
// předchozí nepoužité (platí vždy jen poslední).
export function createControlBrowserLink(db, {
  adminUserId, email, issuedByTokenId = null,
  issuedByActor = null, targetTokenId = null,
  selfService = false, nowIso, ttlMs = CONTROL_BROWSER_LINK_TTL_MS,
}) {
  ensureControlBrowserLinkTables(db);
  const token = randomBytes(32).toString("base64url");
  const createdAt = nowIso();
  const expiresAt = new Date(
    Date.parse(createdAt) + ttlMs).toISOString();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      `UPDATE control_browser_links SET revoked_at = ?
        WHERE admin_user_id = ? AND used_at IS NULL
          AND revoked_at IS NULL`,
    ).run(createdAt, adminUserId);
    const info = db.prepare(
      `INSERT INTO control_browser_links
         (token_hash, admin_user_id, email, issued_by_token_id,
          issued_by_actor, target_token_id, self_service,
          created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(controlBrowserLinkTokenHash(token), adminUserId,
      normalizeEmail(email), issuedByTokenId, issuedByActor,
      targetTokenId, selfService ? 1 : 0, createdAt, expiresAt);
    db.exec("COMMIT");
    return {
      id: Number(info.lastInsertRowid),
      token,
      url: `${CONTROL_BROWSER_PUBLIC_BASE}` +
        `${CONTROL_BROWSER_LINK_PATH}#token=${token}`,
      expiresAt,
    };
  } catch (err) {
    try { db.exec("ROLLBACK"); } catch { /* uzavřená */ }
    throw err;
  }
}

// Atomické uplatnění: právě jeden požadavek token
// spotřebuje, opakování i souběh dostanou null.
export function consumeControlBrowserLink(db, token, nowIso) {
  ensureControlBrowserLinkTables(db);
  if (typeof token !== "string" ||
      token.length < 20 || token.length > 128) return null;
  const hash = controlBrowserLinkTokenHash(token);
  const row = db.prepare(
    "SELECT * FROM control_browser_links WHERE token_hash = ?",
  ).get(hash);
  if (!row || row.used_at || row.revoked_at) return null;
  if (Date.parse(row.expires_at) <= Date.parse(nowIso())) {
    return null;
  }
  const used = db.prepare(
    `UPDATE control_browser_links SET used_at = ?
      WHERE token_hash = ? AND used_at IS NULL
        AND revoked_at IS NULL AND expires_at > ?`,
  ).run(nowIso(), hash, nowIso());
  if (Number(used.changes ?? 0) === 0) return null;
  return row;
}

export function purgeExpiredControlBrowserLinks(db, nowIso) {
  ensureControlBrowserLinkTables(db);
  const res = db.prepare(
    `DELETE FROM control_browser_links
      WHERE expires_at <= ? AND used_at IS NULL`,
  ).run(nowIso());
  return Number(res.changes ?? 0);
}

// Stránka uplatnění odkazu. Token žije jen ve fragmentu,
// skript ho hned smaže z adresy a pošle POST tělem;
// server ho nikdy nevidí v URL ani v logu proxy.
export const CONTROL_BROWSER_LINK_HTML =
  `<!doctype html><html lang="cs"><head><meta charset="utf-8">` +
  `<meta name="viewport" content="width=device-width,initial-scale=1">` +
  `<meta name="robots" content="noindex,nofollow">` +
  `<title>SYNTHESIS | Control – přihlášení</title>` +
  `<style>body{font-family:system-ui,sans-serif;margin:0;padding:24px;` +
  `background:#0f1712;color:#e8f2ea}main{max-width:420px;margin:8vh auto;` +
  `background:#18241c;border:1px solid #2b3d31;border-radius:18px;` +
  `padding:24px}button{width:100%;padding:14px;margin:12px 0 0;` +
  `border-radius:12px;font-size:16px;border:0;background:#0b6b3a;` +
  `color:#fff;font-weight:700}.muted{opacity:.75;font-size:.92rem}` +
  `</style></head><body><main>` +
  `<h1>SYNTHESIS | Control</h1>` +
  `<p>Přihlášení kolegy jednorázovým odkazem. Odkaz platí ` +
  `5 minut a jen jednou; heslo se nezadává.</p>` +
  `<button id="b">Přihlásit se do Controlu</button>` +
  `<p id="s" class="muted" role="status"></p></main><script>` +
  `const token=new URLSearchParams(location.hash.slice(1)).get("token")||"";` +
  `history.replaceState(null,"",location.pathname);` +
  `const s=document.getElementById("s");` +
  `if(!token)s.textContent="Odkaz nemá platný klíč. Vyžádej si nový přes helper.";` +
  `document.getElementById("b").onclick=async()=>{` +
  `if(!token)return;s.textContent="Přihlašuji…";` +
  `try{const r=await fetch("/v1/agent/control-browser-session/claim",` +
  `{method:"POST",headers:{"content-type":"application/json"},` +
  `body:JSON.stringify({token})});` +
  `if(r.ok){const v=await fetch("/v1/admin/session");` +
  `if(v.ok){s.textContent="Přihlášeno, otevírám Control…";` +
  `location.href="/novy/";return;}` +
  `s.textContent="Session se v tomhle prohlížeči neuchytila. ` +
  `Zkontroluj, že párování i Control běží ve stejném ` +
  `prohlížeči, a vytvoř nové párování.";again.hidden=false;return;}` +
  `s.textContent="Odkaz už neplatí (vypršel nebo byl použitý). ` +
  `Vyžádej si nový přes helper.";` +
  `}catch(e){s.textContent="Přihlášení se nepodařilo, zkus to znovu.";}};` +
  `</script></body></html>`;

// ---- Párování zařízení mimo kontext AI (1.22.92,
// blokér Kláry 18505) ----
// Jednorázový odkaz z browser-session nese tajemství,
// které redakce kontextu skrývá a prohlížeč neumí přečíst
// z místního souboru. Párování tajemství do kontextu
// vůbec nepustí:
// - Stránka /agent-prihlaseni-parovani vytvoří párování:
//   veřejné párovací ID (není tajemství, smí projít
//   kontextem i schránkou) se ukáže na stránce a tajný
//   prohlížečový klíč jde jen do httpOnly cookie, v DB
//   je jen jeho SHA-256 hash.
// - Kolega schválí párovací ID vlastním agentním tokenem
//   (POST /v1/agent/control-browser-pairing/approve):
//   jen pro vlastní účet, Sofie pro kolegu, majitel
//   touhle cestou nikdy (stejná pravidla jako odkaz).
// - Stránka dotazuje stav a po schválení jednorázově
//   uplatní párování jen s prohlížečovou cookie; server
//   založí běžnou session účtu kolegy s jeho RBAC.
// - Platnost nejvýš 10 minut, jednorázové, audit jen
//   metadata bez tajemství. ID je náhodné (20 znaků
//   z 32znakové abecedy, ~100 bitů), hádání brzdí
//   rate limit a expirace; bez cookie klíče ID samo
//   o sobě session nedá.
import { timingSafeEqual } from "node:crypto";

export const CONTROL_PAIRING_TTL_MS = 10 * 60_000;
export const CONTROL_PAIRING_PATH = "/agent-prihlaseni-parovani";
export const CONTROL_PAIRING_COOKIE = "control_pairing_key";
const PAIRING_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function normalizePairingId(value) {
  const raw = String(value ?? "").toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith("SYNPAIR")
    ? raw.slice(7) : raw;
  if (!/^[A-Z2-9]{20}$/.test(body)) return null;
  if ([...body].some((c) => !PAIRING_ALPHABET.includes(c))) {
    return null;
  }
  return "SYN-PAIR-" + body.match(/.{4}/g).join("-");
}

export function ensureControlPairingTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS control_browser_pairings (
      pairing_id TEXT PRIMARY KEY,
      browser_key_hash TEXT NOT NULL,
      admin_user_id INTEGER
        REFERENCES admin_users(id) ON DELETE CASCADE,
      email TEXT,
      approved_by_token_id INTEGER,
      approved_by_actor TEXT,
      target_token_id INTEGER,
      self_service INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      approved_at TEXT,
      used_at TEXT,
      revoked_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_control_pairings_expires
      ON control_browser_pairings(expires_at);
  `);
}

export function createControlPairing(db, {
  nowIso, ttlMs = CONTROL_PAIRING_TTL_MS,
}) {
  ensureControlPairingTables(db);
  const createdAt = nowIso();
  const expiresAt = new Date(
    Date.parse(createdAt) + ttlMs).toISOString();
  const browserKey = randomBytes(32).toString("base64url");
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const bytes = randomBytes(20);
    const body = [...bytes]
      .map((b) => PAIRING_ALPHABET[b % PAIRING_ALPHABET.length])
      .join("");
    const pairingId = "SYN-PAIR-" + body.match(/.{4}/g).join("-");
    try {
      db.prepare(
        `INSERT INTO control_browser_pairings
           (pairing_id, browser_key_hash, created_at, expires_at)
         VALUES (?, ?, ?, ?)`,
      ).run(pairingId,
        controlBrowserLinkTokenHash(browserKey),
        createdAt, expiresAt);
      return { pairingId, browserKey, expiresAt };
    } catch (err) {
      if (!/UNIQUE|PRIMARY KEY/i.test(String(err?.message))) {
        throw err;
      }
    }
  }
  throw new Error("pairing_id_collision");
}

function pairingRow(db, pairingId) {
  const id = normalizePairingId(pairingId);
  if (!id) return null;
  ensureControlPairingTables(db);
  return db.prepare(
    "SELECT * FROM control_browser_pairings WHERE pairing_id = ?",
  ).get(id) ?? null;
}

function browserKeyMatches(row, browserKey) {
  if (!row || typeof browserKey !== "string" ||
      browserKey.length < 20 || browserKey.length > 128) {
    return false;
  }
  const a = Buffer.from(
    controlBrowserLinkTokenHash(browserKey), "hex");
  const b = Buffer.from(String(row.browser_key_hash), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function controlPairingState(row, nowIso) {
  if (!row) return "not_found";
  if (row.used_at) return "used";
  if (row.revoked_at) return "revoked";
  if (Date.parse(row.expires_at) <= Date.parse(nowIso())) {
    return "expired";
  }
  return row.approved_at ? "approved" : "pending";
}

// Schválení agentním tokenem: naváže párování na účet
// kolegy. Atomicky jen z pending; opakované schválení
// (i cizím tokenem) se odmítne.
export function approveControlPairing(db, {
  pairingId, adminUserId, email, approvedByTokenId = null,
  approvedByActor = null, targetTokenId = null,
  selfService = false, nowIso,
}) {
  const row = pairingRow(db, pairingId);
  if (!row) return { error: "pairing_not_found", status: 404 };
  const state = controlPairingState(row, nowIso);
  // Idempotentní opakování (1.22.101, Tomáš landscape):
  // approve mohl projít, ale odpověď se ztratila (502/
  // timeout). Stejný účet smí schválení zopakovat a
  // dostane ok alreadyApproved; cizí účet dál 409.
  if (state === "approved" &&
      Number(row.admin_user_id) === Number(adminUserId) &&
      normalizeEmail(row.email) === normalizeEmail(email)) {
    return { pairing: row, alreadyApproved: true };
  }
  if (state !== "pending") {
    return { error: "pairing_not_pending", status: 409, state };
  }
  const res = db.prepare(
    `UPDATE control_browser_pairings
        SET admin_user_id = ?, email = ?,
            approved_by_token_id = ?, approved_by_actor = ?,
            target_token_id = ?, self_service = ?,
            approved_at = ?
      WHERE pairing_id = ? AND approved_at IS NULL
        AND used_at IS NULL AND revoked_at IS NULL
        AND expires_at > ?`,
  ).run(adminUserId, normalizeEmail(email), approvedByTokenId,
    approvedByActor, targetTokenId, selfService ? 1 : 0,
    nowIso(), row.pairing_id, nowIso());
  if (Number(res.changes ?? 0) === 0) {
    return { error: "pairing_not_pending", status: 409,
      state: controlPairingState(pairingRow(db, pairingId), nowIso) };
  }
  return { pairing: pairingRow(db, pairingId) };
}

// Stav pro stránku: jen s prohlížečovou cookie klíčem.
export function controlPairingStatus(db, {
  pairingId, browserKey, nowIso,
}) {
  const row = pairingRow(db, pairingId);
  if (!row || !browserKeyMatches(row, browserKey)) return null;
  return { pairingId: row.pairing_id,
    state: controlPairingState(row, nowIso),
    email: row.approved_at ? row.email : null,
    expiresAt: row.expires_at };
}

// Jednorázové uplatnění jen s cookie klíčem po schválení.
export function consumeControlPairing(db, {
  pairingId, browserKey, nowIso,
}) {
  const row = pairingRow(db, pairingId);
  if (!row || !browserKeyMatches(row, browserKey)) return null;
  if (controlPairingState(row, nowIso) !== "approved") return null;
  const res = db.prepare(
    `UPDATE control_browser_pairings SET used_at = ?
      WHERE pairing_id = ? AND approved_at IS NOT NULL
        AND used_at IS NULL AND revoked_at IS NULL
        AND expires_at > ?`,
  ).run(nowIso(), row.pairing_id, nowIso());
  if (Number(res.changes ?? 0) === 0) return null;
  return pairingRow(db, pairingId);
}

export function purgeExpiredControlPairings(db, nowIso) {
  ensureControlPairingTables(db);
  const res = db.prepare(
    `DELETE FROM control_browser_pairings
      WHERE expires_at <= ? AND used_at IS NULL`,
  ).run(nowIso());
  return Number(res.changes ?? 0);
}

export function controlPairingCookie(browserKey, {
  secure = true, maxAgeSec = CONTROL_PAIRING_TTL_MS / 1000,
} = {}) {
  const parts = [
    `${CONTROL_PAIRING_COOKIE}=${encodeURIComponent(browserKey)}`,
    "Path=/", "HttpOnly", "SameSite=Strict",
  ];
  if (secure) parts.push("Secure");
  parts.push(`Max-Age=${Math.max(0, Math.trunc(maxAgeSec))}`);
  return parts.join("; ");
}

export function clearControlPairingCookie({ secure = true } = {}) {
  return controlPairingCookie("", { secure, maxAgeSec: 0 });
}

// Stránka párování: ukazuje jen veřejné ID, dotazuje stav
// (cookie posílá prohlížeč sám) a po schválení uplatní.
export function controlPairingHtml(pairingId, expiresAt) {
  const id = String(pairingId).replace(/[^A-Z0-9-]/g, "");
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8">` +
  `<meta name="viewport" content="width=device-width,initial-scale=1">` +
  `<meta name="robots" content="noindex,nofollow">` +
  `<title>SYNTHESIS | Control – párování prohlížeče</title>` +
  `<style>body{font-family:system-ui,sans-serif;margin:0;padding:24px;` +
  `background:#0f1712;color:#e8f2ea}main{max-width:460px;margin:8vh auto;` +
  `background:#18241c;border:1px solid #2b3d31;border-radius:18px;` +
  `padding:24px}.pairing{font-size:1.35rem;font-weight:800;` +
  `letter-spacing:.04em;word-break:break-all;background:#0f1712;` +
  `border:1px dashed #3d5a46;border-radius:12px;padding:14px;` +
  `text-align:center}button{width:100%;padding:14px;margin:12px 0 0;` +
  `border-radius:12px;font-size:16px;border:0;background:#0b6b3a;` +
  `color:#fff;font-weight:700}.muted{opacity:.78;font-size:.92rem}` +
  `code{background:#0f1712;padding:2px 6px;border-radius:6px}` +
  `</style></head><body><main>` +
  `<h1>SYNTHESIS | Control</h1>` +
  `<p>Přihlášení kolegy párováním zařízení. Tohle párovací ID ` +
  `není tajemství — pošli ho svému Muse (klidně schránkou) ` +
  `a on ho schválí svým agentním tokenem:</p>` +
  `<p class="pairing" id="pairingId">${id}</p>` +
  `<p class="muted">Helper: <code>control.py ` +
  `control-browser-pairing-approve ${id}</code></p>` +
  `<p class="muted">Platí do ${String(expiresAt).slice(0, 19)}Z, ` +
  `nejvýš 10 minut a jen jednou. Tajný klíč zůstává jen ` +
  `v cookie tohoto prohlížeče, heslo se nezadává.</p>` +
  `<p id="s" class="muted" role="status">Čekám na schválení…</p>` +
  `<button id="again" hidden>Vytvořit nové párování</button>` +
  `</main><script>` +
  `const pairingId=${JSON.stringify(id)};` +
  `const s=document.getElementById("s");` +
  `const again=document.getElementById("again");` +
  `again.onclick=()=>location.reload();` +
  `function timedFetch(url,opts){const c=new AbortController();` +
  `const t=setTimeout(()=>c.abort(),8000);` +
  `return fetch(url,Object.assign({},opts,{signal:c.signal}))` +
  `.finally(()=>clearTimeout(t));}` +
  `async function claim(attempt){attempt=attempt||1;` +
  `s.textContent="Schváleno, přihlašuji…";` +
  `try{const r=await timedFetch("/v1/agent/control-browser-pairing/claim",` +
  `{method:"POST",headers:{"content-type":"application/json"},` +
  `body:JSON.stringify({pairingId})});` +
  `if(r.status>=500&&attempt<5){s.textContent=` +
  `"Server neodpovídá, zkouším znovu ("+attempt+"/5)…";` +
  `setTimeout(()=>claim(attempt+1),1500*attempt);return;}` +
  `if(r.ok){const v=await fetch("/v1/admin/session");` +
  `if(v.ok){s.textContent="Přihlášeno, otevírám Control…";` +
  `location.href="/novy/";return;}` +
  `s.textContent="Session se v tomhle prohlížeči neuchytila. ` +
  `Zkontroluj, že párování i Control běží ve stejném ` +
  `prohlížeči, a vytvoř nové párování.";again.hidden=false;return;}` +
  `s.textContent="Párování už neplatí. Vytvoř nové.";again.hidden=false;` +
  `}catch(e){if(attempt<5){s.textContent=` +
  `"Spojení selhalo, zkouším znovu ("+attempt+"/5)…";` +
  `setTimeout(()=>claim(attempt+1),1500*attempt);return;}` +
  `s.textContent="Přihlášení se nepodařilo. Vytvoř nové párování.";` +
  `again.hidden=false;}}` +
  `async function poll(){try{` +
  `const r=await timedFetch("/v1/agent/control-browser-pairing/status?pairingId="` +
  `+encodeURIComponent(pairingId));` +
  `if(r.status>=500){s.textContent="Server neodpovídá, zkouším znovu…";` +
  `setTimeout(poll,3000);return;}` +
  `if(!r.ok){s.textContent="Párování už neplatí. Vytvoř nové.";` +
  `again.hidden=false;return;}` +
  `const j=await r.json();` +
  `if(j.state==="approved"){claim();return;}` +
  `if(j.state!=="pending"){s.textContent="Párování vypršelo nebo bylo použité. Vytvoř nové.";again.hidden=false;return;}` +
  `s.textContent="Čekám na schválení párovacího ID…";` +
  `setTimeout(poll,2000);` +
  `}catch(e){setTimeout(poll,3000);}}` +
  `poll();` +
  `</script></body></html>`;
}
