// Agentní přihlášení Muse do administrace Táty přes Control
// (1.20.56, Jiří 23. 12. 2026 19:16–19:18): Muse zavolá
// POST /api/agent/browser-session na control.tatovacesta.cz
// svým agentním tokenem, Control token ověří a server-server
// zavolá stejný endpoint na Tátovi, který vydá jednorázový
// odkaz podle RBAC role účtu Muse. Agentní token jde jen
// v hlavičce Authorization server-server volání; nikdy do
// URL, odpovědi, auditu ani logu. Vrácený jednorázový odkaz
// se nikam neukládá ani neloguje, jen se předá volajícímu.
//
// Vnitřní cesta (1.20.76, Jiří 25. 12. 2026 12:00): serverová
// komunikace v rámci Synthesis jde vnitřní cestou, veřejná
// adresa je jen záloha při síťové chybě a pro prohlížeč.
// VPS se přes hairpin NAT nedokáže připojit ke své vlastní
// veřejné adrese z kontejneru, veřejné volání timeoutuje.
// Výchozí upstream je proto kontejner Táty tatovacesta_app
// na portu 3000 (síť tatovacesta_app_network; Control do ní
// musí být připojený, ověří se při nasazení). Při síťové
// chybě interního volání se jednou zkusí veřejná záloha.
// Jednorázový odkaz pro prohlížeč dál vzniká jen jako
// https://tatovacesta.cz/agent-prihlaseni#token=…

export const TATA_BROWSER_SESSION_URL_DEFAULT =
  "http://tatovacesta_app:3000/api/agent/browser-session";

export const TATA_BROWSER_SESSION_URL_PUBLIC_FALLBACK =
  "https://tatovacesta.cz/api/agent/browser-session";

// Endpoint Táty jde přepsat jen serverovým prostředím
// (CONTROL_TATA_BROWSER_SESSION_URL), např. na jinou vnitřní
// adresu kontejneru. Přijímá se jen http(s) URL bez
// přihlašovacích údajů, query a fragmentu, s cestou přesně
// /api/agent/browser-session; jinak fail-closed null.
export function parseTataBrowserSessionUrl(raw) {
  const value = String(raw ?? "").trim() ||
    TATA_BROWSER_SESSION_URL_DEFAULT;
  let url;
  try { url = new URL(value); } catch { return null; }
  if ((url.protocol !== "https:" && url.protocol !== "http:") ||
      url.username || url.password || url.search || url.hash ||
      url.pathname.replace(/\/+$/, "") !==
        "/api/agent/browser-session") {
    return null;
  }
  return url.toString();
}

// Veřejná záloha patří jen k výchozí interní adrese (ať už
// vznikla jako výchozí, nebo ji prostředí nastavilo přesně
// na ni). Jiná adresa z prostředí je výslovná volba serveru
// a záloha na produkční veřejnou adresu se k ní nepřidává.
export const TATA_AUTH_URL_DEFAULT =
  "http://tatovacesta_app:3000/api/auth/login";
export const TATA_AUTH_URL_PUBLIC_FALLBACK =
  "https://tatovacesta.cz/api/auth/login";

// C-02 (6x PASS davka B): CONTROL_TATA_AUTH_URL se
// validuje stejne prisne jako browser-session URL.
// Hesla uzivatelu SiD nesmi jit na adresu z env bez
// kontroly hostu/cesty; neplatna adresa = fail-closed
// null (zadne volani), vychozi je vnitrni cesta a
// verejna jen zaloha pri sitove chybe vychozi adresy.
export function parseTataAuthUrl(raw) {
  if (raw === null) return null;
  const value = String(raw ?? "").trim() ||
    TATA_AUTH_URL_DEFAULT;
  let url;
  try { url = new URL(value); } catch { return null; }
  if ((url.protocol !== "https:" && url.protocol !== "http:") ||
      url.username || url.password || url.search || url.hash ||
      url.pathname.replace(/\/+$/, "") !== "/api/auth/login") {
    return null;
  }
  return url.toString();
}
export function tataAuthFallbackUrl(url) {
  return url === TATA_AUTH_URL_DEFAULT
    ? TATA_AUTH_URL_PUBLIC_FALLBACK : null;
}

export function tataBrowserSessionFallbackUrl(url) {
  return url === TATA_BROWSER_SESSION_URL_DEFAULT
    ? TATA_BROWSER_SESSION_URL_PUBLIC_FALLBACK
    : null;
}

// Jednorázový odkaz z Táty přijímáme jen v očekávaném tvaru:
// https://tatovacesta.cz/agent-prihlaseni#token=<dlouhý token>.
// Jiný host, cesta nebo chybějící token = neplatná odpověď
// upstreamu, odkaz se volajícímu nepředá. Interní adresa
// upstreamu na tvaru odkazu nic nemění: odkaz je pro
// prohlížeč, proto vždy veřejná https adresa.
export function validateBrowserLinkUrl(value) {
  if (typeof value !== "string" || value.length > 2048) {
    return null;
  }
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== "https:" ||
      url.hostname !== "tatovacesta.cz" ||
      url.username || url.password || url.search ||
      url.pathname !== "/agent-prihlaseni") {
    return null;
  }
  const token = new URLSearchParams(
    url.hash.replace(/^#/, "")).get("token");
  if (!token || token.length < 20 || token.length > 512) {
    return null;
  }
  return value;
}

function sanitizedUpstreamError(data, token) {
  const raw = typeof data?.error === "string" ? data.error
    : typeof data?.message === "string" ? data.message : "";
  // Chyba upstreamu se nikdy nevrací s hodnotou tokenu,
  // i kdyby ji upstream omylem zopakoval.
  return raw.split(token).join("[redacted]").slice(0, 300);
}

// Server-server volání Táty. Vrací { ok, status, url,
// expiresAt, role, user } nebo { ok:false, status, error }.
// Token se používá jen v hlavičce a v žádném výstupu není.
//
// Pořadí adres: nejdřív zadaná (výchozí interní), při
// síťové chybě — fetch vyhodí, včetně timeoutu — jednou
// záložní, pokud nějaká je. Jakmile upstream odpoví HTTP
// odpovědí (i chybovou 401/403/5xx), záloha se nezkouší:
// služba odpověděla, opakování by jen zdvojilo vydání
// odkazu nebo zakrylo skutečné odmítnutí.
export async function requestTataBrowserSession({
  url, token, fetchImpl = fetch, timeoutMs = 10000,
  fallbackUrl,
} = {}) {
  if (!url || !token) {
    return { ok: false, status: 503,
      error: "browser_session_not_configured" };
  }
  const fallback = fallbackUrl === undefined
    ? tataBrowserSessionFallbackUrl(url)
    : fallbackUrl
      ? parseTataBrowserSessionUrl(fallbackUrl)
      : null;
  const attempts = fallback && fallback !== url
    ? [url, fallback]
    : [url];
  let res = null;
  for (const attemptUrl of attempts) {
    try {
      res = await fetchImpl(attemptUrl, {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          accept: "application/json",
          "content-type": "application/json",
        },
        body: "{}",
        redirect: "manual",
        signal: AbortSignal.timeout(
          Math.min(Math.max(Number(timeoutMs) || 10000, 250),
            30000)),
      });
      break;
    } catch {
      // Síťová chyba: žádná odpověď nepřišla, smí se zkusit
      // záložní adresa. Chyba se neloguje (mohla by nést
      // adresu ani token, obojí sem nepatří).
      res = null;
    }
  }
  if (!res) {
    return { ok: false, status: 502,
      error: "browser_session_upstream_unreachable" };
  }
  const text = await res.text().catch(() => "");
  let data = null;
  try { data = JSON.parse(text.slice(0, 16384)); }
  catch { data = null; }
  if (!res.ok) {
    return { ok: false, status: res.status,
      error: sanitizedUpstreamError(data, token) ||
        "browser_session_upstream_error" };
  }
  const link = validateBrowserLinkUrl(data?.url);
  if (!link) {
    return { ok: false, status: 502,
      error: "browser_session_invalid_upstream_response" };
  }
  return {
    ok: true,
    status: 200,
    url: link,
    expiresAt: typeof data.expiresAt === "string"
      ? data.expiresAt : null,
    role: typeof data.role === "string" ? data.role : null,
    user: data.user && typeof data.user === "object"
      ? { id: data.user.id ?? null,
          name: typeof data.user.name === "string"
            ? data.user.name : null }
      : null,
  };
}
