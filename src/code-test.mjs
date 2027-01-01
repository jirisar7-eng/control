// Test kódu přímo v chatu (postaveno jako vlna
// 1.22.130, Jiří 30. 12. 2026; sloučeno do 1.22.134
// nad stromem 1.22.133, viz MANIFEST-1.22.134.md).
//
// Bezpečnostní model:
// - JavaScript běží v samostatném dětském procesu Node
//   (--permission: bez čtení souborů, bez spouštění
//   dalších procesů; --max-old-space-size=64; prázdné
//   prostředí; tvrdý kill po limitu) a uvnitř ještě
//   v node:vm kontextu bez jakéhokoli hostitelského
//   objektu: žádný require, process, fetch, Buffer ani fs,
//   zakázané generování kódu z řetězců (eval/Function)
//   i dynamický import. console.* se zachytává uvnitř
//   kontextu, ven jde jen JSON s výstupem.
// - Python a Bash se NIKDY nespouštějí: jen syntax check
//   (python compile() nad stdin, bash -n nad stdin),
//   v dětském procesu s timeoutem a prázdným prostředím.
// - JSON se parsuje, ostatní jazyky pravdivě vrátí
//   "spuštění nepodporováno".
// Limity: kód 20 000 znaků, běh 2 s, výstup 8 000 znaků,
// nejvýš 3 souběžné testy a 30 testů/min na autora.
import { spawn } from "node:child_process";

export const CODE_TEST_MAX_CODE = 20_000;
export const CODE_TEST_TIMEOUT_MS = 2_000;
export const CODE_TEST_MAX_OUTPUT = 8_000;
const CODE_TEST_MAX_CONCURRENT = 3;
const CODE_TEST_PER_MINUTE = 30;

const JS_LANGS = new Set(["javascript", "js", "mjs", "cjs",
  "node", "jsx"]);
const PY_LANGS = new Set(["python", "py", "python3"]);
const BASH_LANGS = new Set(["bash", "sh", "shell", "zsh"]);
const JSON_LANGS = new Set(["json", "jsonc"]);

export function normalizeCodeTestLang(language, filename = "") {
  let lang = String(language ?? "").trim().toLowerCase()
    .replace(/[^a-z0-9+#-]/g, "");
  if (!lang || lang === "auto" || lang === "text") {
    const name = String(filename ?? "").toLowerCase();
    const ext = name.includes(".") ? name.split(".").pop() : "";
    const byExt = { js: "javascript", mjs: "javascript",
      cjs: "javascript", jsx: "javascript", py: "python",
      sh: "bash", bash: "bash", zsh: "bash", json: "json" };
    if (byExt[ext]) lang = byExt[ext];
  }
  if (JS_LANGS.has(lang)) return "javascript";
  if (PY_LANGS.has(lang)) return "python";
  if (BASH_LANGS.has(lang)) return "bash";
  if (JSON_LANGS.has(lang)) return "json";
  return lang || "text";
}

// Runner dětského procesu. Běží přes `node -e`, takže
// nepotřebuje číst žádný soubor a --permission mu
// zakáže fs i child_process. Uživatelský kód přichází
// JSONem na stdin, výsledek odchází JSONem na stdout.
const JS_RUNNER = `
const vm = require("node:vm");
let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => { input += c; });
process.stdin.on("end", () => {
  const started = Date.now();
  const budget = ${CODE_TEST_TIMEOUT_MS};
  let payload;
  try { payload = JSON.parse(input); }
  catch { payload = { code: "" }; }
  const ctx = vm.createContext(Object.create(null), {
    codeGeneration: { strings: false, wasm: false },
    microtaskMode: "afterEvaluate",
  });
  const setup = \`
    globalThis.__logs = [];
    globalThis.__logChars = 0;
    globalThis.__fmt = (v, depth) => {
      if (typeof v === "string") return v;
      if (v === undefined) return "undefined";
      if (v === null) return "null";
      if (typeof v === "number" || typeof v === "boolean"
          || typeof v === "bigint") return String(v);
      if (typeof v === "symbol") return v.toString();
      if (typeof v === "function")
        return "[funkce " + (v.name || "anonymní") + "]";
      if (v instanceof Error) return v.name + ": " + v.message;
      if (depth > 2) return Array.isArray(v) ? "[…]" : "{…}";
      try {
        const seen = new WeakSet();
        return JSON.stringify(v, (k, val) => {
          if (typeof val === "bigint") return String(val) + "n";
          if (typeof val === "function") return "[funkce]";
          if (val && typeof val === "object") {
            if (seen.has(val)) return "[kruh]";
            seen.add(val);
          }
          return val;
        });
      } catch { return String(v); }
    };
    globalThis.__push = (prefix, args) => {
      if (globalThis.__logChars > ${CODE_TEST_MAX_OUTPUT}) return;
      let line = prefix + args.map((a) => __fmt(a, 0)).join(" ");
      if (line.length > 2000) line = line.slice(0, 2000) + "…";
      globalThis.__logs.push(line);
      globalThis.__logChars += line.length + 1;
    };
    globalThis.console = {
      log: (...a) => { __push("", a); },
      info: (...a) => { __push("", a); },
      debug: (...a) => { __push("", a); },
      warn: (...a) => { __push("⚠ ", a); },
      error: (...a) => { __push("✖ ", a); },
    };
    globalThis.__timers = [];
    globalThis.__timerSeq = 0;
    globalThis.setTimeout = (fn, ms, ...args) => {
      const id = ++globalThis.__timerSeq;
      if (typeof fn === "function")
        globalThis.__timers.push({ id, fn, args,
          at: Math.min(Number(ms) || 0, 2000), repeat: 0 });
      return id;
    };
    globalThis.setInterval = (fn, ms, ...args) => {
      const id = ++globalThis.__timerSeq;
      if (typeof fn === "function")
        globalThis.__timers.push({ id, fn, args,
          at: Math.min(Number(ms) || 0, 2000), repeat: 10 });
      return id;
    };
    globalThis.clearTimeout = (id) => {
      globalThis.__timers =
        globalThis.__timers.filter((t) => t.id !== id);
    };
    globalThis.clearInterval = globalThis.clearTimeout;
    globalThis.__drainOne = () => {
      const t = globalThis.__timers.shift();
      if (!t) return false;
      t.fn(...t.args);
      if (t.repeat > 1) {
        t.repeat -= 1;
        globalThis.__timers.push(t);
      }
      return true;
    };
  \`;
  new vm.Script(setup).runInContext(ctx, { timeout: 500 });
  let error = null;
  let resultText = null;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    let logs = [];
    try {
      logs = JSON.parse(new vm.Script(
        "JSON.stringify(globalThis.__logs)")
        .runInContext(ctx, { timeout: 200 }));
    } catch {}
    process.stdout.write(JSON.stringify({
      logs, error, result: error ? null : resultText,
      durationMs: Date.now() - started,
    }));
  };
  process.on("unhandledRejection", (e) => {
    if (!error) error = (e && e.name ? e.name + ": " : "")
      + String((e && e.message) || e);
    finish();
  });
  const remaining = () =>
    Math.max(50, budget - (Date.now() - started));
  try {
    const value = new vm.Script(String(payload.code ?? ""), {
      filename: "kod.js",
    }).runInContext(ctx, { timeout: remaining() });
    if (value !== undefined) {
      // Hodnota posledního výrazu se formátuje uvnitř
      // kontextu (žádný hostitelský objekt dovnitř nejde,
      // hodnota sama vznikla uvnitř vm).
      try {
        ctx.__resultValue = value;
        resultText = new vm.Script(
          "__fmt(globalThis.__resultValue, 0)")
          .runInContext(ctx, { timeout: 100 });
        if (typeof resultText !== "string") resultText = null;
        if (resultText && resultText.length > 500)
          resultText = resultText.slice(0, 500) + "…";
      } catch { resultText = null; }
    }
  } catch (e) {
    error = e && e.code === "ERR_SCRIPT_EXECUTION_TIMEOUT"
      ? "Časový limit 2 s vypršel (nekonečná smyčka?)."
      : ((e && e.name ? e.name + ": " : "")
        + String((e && e.message) || e));
    const line = /kod\\.js:(\\d+)/.exec(
      String((e && e.stack) || ""));
    if (line && !/řádek/.test(error))
      error += " (řádek " + line[1] + ")";
  }
  // Falešné časovače: callbacky setTimeout/setInterval
  // se provedou hned (bez čekání), nejvýš 100, v rozpočtu.
  if (!error) {
    try {
      for (let i = 0; i < 100; i++) {
        const more = new vm.Script("__drainOne()")
          .runInContext(ctx, { timeout: remaining() });
        if (!more) break;
      }
    } catch (e) {
      error = e && e.code === "ERR_SCRIPT_EXECUTION_TIMEOUT"
        ? "Časový limit 2 s vypršel (nekonečná smyčka?)."
        : ((e && e.name ? e.name + ": " : "")
          + String((e && e.message) || e));
    }
  }
  // Krátká prodleva, ať doběhnou odmítnuté promisy.
  setTimeout(finish, 30);
});
`;

function permissionFlag() {
  const major = Number(process.versions.node.split(".")[0]);
  return major >= 23 ? "--permission" : "--experimental-permission";
}

function runChild(command, args, stdinText, timeoutMs) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(command, args, {
        env: {}, stdio: ["pipe", "pipe", "pipe"],
        cwd: "/tmp",
      });
    } catch (e) {
      resolve({ spawnError: String(e?.message ?? e),
        stdout: "", stderr: "", code: null, signal: null,
        timedOut: false });
      return;
    }
    let stdout = "", stderr = "", timedOut = false;
    const kill = setTimeout(() => {
      timedOut = true;
      try { child.kill("SIGKILL"); } catch {}
    }, timeoutMs);
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (d) => {
      if (stdout.length < 64_000) stdout += d;
    });
    child.stderr.on("data", (d) => {
      if (stderr.length < 16_000) stderr += d;
    });
    child.on("error", (e) => {
      clearTimeout(kill);
      resolve({ spawnError: String(e?.message ?? e),
        stdout, stderr, code: null, signal: null, timedOut });
    });
    child.on("close", (code, signal) => {
      clearTimeout(kill);
      resolve({ spawnError: null, stdout, stderr, code,
        signal, timedOut });
    });
    child.stdin.on("error", () => {});
    child.stdin.end(stdinText);
  });
}

function capOutput(text) {
  const s = String(text ?? "");
  return s.length > CODE_TEST_MAX_OUTPUT
    ? s.slice(0, CODE_TEST_MAX_OUTPUT)
      + "\n… výstup zkrácený (limit 8 000 znaků)"
    : s;
}

async function runJavaScript(code) {
  const started = Date.now();
  const r = await runChild(process.execPath,
    [permissionFlag(), "--max-old-space-size=64",
      "-e", JS_RUNNER],
    JSON.stringify({ code }), CODE_TEST_TIMEOUT_MS + 1_500);
  if (r.spawnError) {
    return { ok: false, mode: "executed",
      error: "Sandbox se nepodařilo spustit: " + r.spawnError,
      output: "", durationMs: Date.now() - started };
  }
  if (r.timedOut) {
    return { ok: false, mode: "executed",
      error: "Časový limit 2 s vypršel, běh byl ukončený.",
      output: "", durationMs: Date.now() - started };
  }
  let parsed = null;
  try { parsed = JSON.parse(r.stdout); } catch {}
  if (!parsed) {
    const oom = /heap|memory|allocation failure/i.test(r.stderr)
      || r.signal === "SIGABRT";
    return { ok: false, mode: "executed",
      error: oom
        ? "Kód překročil limit paměti sandboxu (64 MB), běh byl ukončený."
        : "Sandbox skončil bez výsledku"
          + (r.signal ? " (signál " + r.signal + ")" : "")
          + ".",
      output: "", durationMs: Date.now() - started };
  }
  const lines = Array.isArray(parsed.logs) ? parsed.logs : [];
  let output = lines.join("\n");
  if (parsed.result != null && parsed.result !== "")
    output += (output ? "\n" : "") + "→ " + parsed.result;
  return { ok: !parsed.error, mode: "executed",
    output: capOutput(output),
    error: parsed.error ? capOutput(parsed.error) : null,
    durationMs: parsed.durationMs ?? (Date.now() - started) };
}

async function syntaxCheck(lang, code) {
  const started = Date.now();
  if (lang === "json") {
    try {
      const value = JSON.parse(code);
      const kind = Array.isArray(value)
        ? "pole (" + value.length + " položek)"
        : value && typeof value === "object"
          ? "objekt (" + Object.keys(value).length + " klíčů)"
          : typeof value;
      return { ok: true, mode: "syntax",
        output: "JSON je platný: " + kind + ".",
        error: null, durationMs: Date.now() - started };
    } catch (e) {
      return { ok: false, mode: "syntax", output: "",
        error: "Neplatný JSON: " + String(e?.message ?? e),
        durationMs: Date.now() - started };
    }
  }
  const isPy = lang === "python";
  const r = isPy
    ? await runChild("python3",
        ["-c",
          "import sys; compile(sys.stdin.read(), 'kod.py', 'exec')"],
        code, CODE_TEST_TIMEOUT_MS)
    : await runChild("bash", ["--norc", "-n"],
        code, CODE_TEST_TIMEOUT_MS);
  const label = isPy ? "Python" : "Bash";
  if (r.spawnError) {
    return { ok: false, mode: "syntax", output: "",
      error: label + " syntax check není na serveru dostupný ("
        + r.spawnError + "). Kód se nespouštěl.",
      durationMs: Date.now() - started };
  }
  if (r.timedOut) {
    return { ok: false, mode: "syntax", output: "",
      error: label + " syntax check překročil časový limit 2 s.",
      durationMs: Date.now() - started };
  }
  if (r.code === 0) {
    return { ok: true, mode: "syntax",
      output: "Syntaxe " + label + " je v pořádku. "
        + "Kód se nespouštěl, jen se zkontrolovala syntaxe.",
      error: null, durationMs: Date.now() - started };
  }
  // Z chybového výstupu ven jen řádky o uživatelském kódu,
  // žádné cesty serveru.
  const cleaned = r.stderr.split("\n")
    .filter((line) => !/File "<string>"/.test(line)
      && !/^\s*File "\/dev\/stdin"/.test(line))
    .join("\n").trim()
    .replaceAll("/dev/stdin", "kod.sh");
  return { ok: false, mode: "syntax", output: "",
    error: capOutput(cleaned
      || (label + " syntaxe není v pořádku.")),
    durationMs: Date.now() - started };
}

let concurrent = 0;
const perAuthor = new Map();

export async function runCodeTest({ language, filename, code,
  author = "" } = {}) {
  const lang = normalizeCodeTestLang(language, filename);
  const text = String(code ?? "");
  if (!text.trim()) {
    return { status: 400, error: "code_test_empty",
      message: "Kód je prázdný, není co testovat." };
  }
  if (text.length > CODE_TEST_MAX_CODE) {
    return { status: 413, error: "code_test_too_large",
      message: "Kód má " + text.length + " znaků, limit testu je "
        + CODE_TEST_MAX_CODE + " znaků." };
  }
  const now = Date.now();
  const hits = (perAuthor.get(author) ?? [])
    .filter((t) => now - t < 60_000);
  if (hits.length >= CODE_TEST_PER_MINUTE) {
    return { status: 429, error: "code_test_rate_limit",
      message: "Příliš mnoho testů kódu za minutu (limit "
        + CODE_TEST_PER_MINUTE + "), zkus to za chvíli." };
  }
  if (concurrent >= CODE_TEST_MAX_CONCURRENT) {
    return { status: 429, error: "code_test_busy",
      message: "Sandbox právě testuje jiný kód, zkus to za pár sekund." };
  }
  hits.push(now);
  perAuthor.set(author, hits);
  concurrent += 1;
  try {
    let result;
    if (lang === "javascript") result = await runJavaScript(text);
    else if (lang === "python" || lang === "bash"
        || lang === "json") result = await syntaxCheck(lang, text);
    else {
      result = { ok: false, mode: "unsupported", output: "",
        error: "Spuštění jazyka " + lang + " v chatu nepodporujeme "
          + "a syntaxi tu nekontrolujeme. Spustit jde JavaScript, "
          + "syntaxi zkontrolujeme u Pythonu, Bashe a JSONu.",
        durationMs: 0 };
    }
    return { status: 200, language: lang, ...result };
  } finally {
    concurrent -= 1;
  }
}
