#!/usr/bin/env node
// Založení / reset hesla administrátora Synthesis Control.
//
// Použití (na serveru, v kontejneru):
//   docker exec -it synthesis-control node src/create-admin.mjs [e-mail]
// Per-projekt omezení účtu: --projects=ID1,ID2 (účet smí jen tyhle
// projekty), --all-projects vrátí neomezený přístup. Bez přepínače
// se oprávnění existujícího účtu nemění, nový účet je neomezený.
//
// Heslo se zadává interaktivně na terminálu (bez echa, dvakrát),
// nikdy jako argument (bylo by v historii shellu a v `ps`), nikdy
// přes env a nikdy přes chat. Bez terminálu (pipe) skript odmítne
// pokračovat. Veřejná registrace neexistuje; toto CLI je jediná
// cesta, jak admin účet vznikne.
//
// DB: --db <cesta>, jinak CONTROL_DB_PATH, jinak
// ./data/synthesis-control.sqlite (v kontejneru env ukazuje na
// /data/synthesis-control.sqlite).

import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MIN_PASSWORD_LENGTH,
  createOrResetAdminUser,
  ensureAdminAuthTables,
  getAdminUserByEmail,
  isValidEmail,
  normalizeEmail,
  passwordPolicyError,
} from "./auth.mjs";
import {
  ensureAdminProjectAccessTables,
  isValidProductId,
  setAdminProjectAccess,
} from "./project-admin.mjs";

export async function createAdmin({ dbPath, email, password, projects = null }) {
  // projects: null = oprávnění neměnit (nový účet neomezený),
  // "all" = neomezený, pole product_id = omezený jen na ně.
  if (dbPath !== ":memory:") mkdirSync(dirname(resolve(dbPath)), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;");
    ensureAdminAuthTables(db);
    ensureAdminProjectAccessTables(db);
    const result = await createOrResetAdminUser(db, email, password);
    let access = null;
    if (projects === "all") {
      access = setAdminProjectAccess(db, result.id, "all", [], "cli");
    } else if (Array.isArray(projects)) {
      access = setAdminProjectAccess(db, result.id, "restricted", projects, "cli");
    }
    db.prepare(
      `INSERT INTO audit (action, detail_json, created_at) VALUES (?, ?, ?)`,
    ).run(
      result.created ? "admin_user_created" : "admin_password_reset",
      JSON.stringify({
        email: result.email, via: "cli",
        ...(access
          ? { projectScope: access.scope, projectIds: access.projectIds }
          : {}),
      }),
      new Date().toISOString(),
    );
    return { ...result, access };
  } finally {
    db.close();
  }
}

function readLineHidden(prompt) {
  return new Promise((resolvePromise, reject) => {
    const stdin = process.stdin;
    // Echo vypnout dřív, než se prompt objeví — jinak by rychlé
    // psaní (nebo paste) mohlo heslo na terminál vypsat.
    stdin.setRawMode(true);
    process.stdout.write(prompt);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", onData);
      process.stdout.write("\n");
    };
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          cleanup();
          resolvePromise(value);
          return;
        }
        if (ch === "\u0003") { // Ctrl-C
          cleanup();
          reject(new Error("zruseno"));
          return;
        }
        if (ch === "\u007f" || ch === "\b") {
          value = value.slice(0, -1);
        } else if (ch >= " ") {
          value += ch;
        }
      }
    };
    stdin.on("data", onData);
  });
}

function readLineVisible(prompt) {
  return new Promise((resolvePromise) => {
    process.stdout.write(prompt);
    process.stdin.resume();
    process.stdin.setEncoding("utf8");
    let value = "";
    const onData = (chunk) => {
      value += chunk;
      if (value.includes("\n")) {
        process.stdin.pause();
        process.stdin.removeListener("data", onData);
        resolvePromise(value.split("\n")[0].trim());
      }
    };
    process.stdin.on("data", onData);
  });
}

async function main(argv) {
  let dbPath = process.env.CONTROL_DB_PATH ?? "./data/synthesis-control.sqlite";
  let email = null;
  let projects = null;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--db" && argv[i + 1]) {
      dbPath = argv[i + 1];
      i += 1;
    } else if (argv[i] === "--all-projects") {
      projects = "all";
    } else if (argv[i].startsWith("--projects=")) {
      projects = argv[i].slice("--projects=".length).split(",")
        .map((id) => id.trim()).filter(Boolean);
      if (!projects.length || projects.some((id) => !isValidProductId(id))) {
        console.error("Chyba: --projects=ID1,ID2 musí obsahovat platná product_id.");
        process.exitCode = 2;
        return;
      }
    } else if (!argv[i].startsWith("--") && email === null) {
      email = argv[i];
    } else {
      console.error(`Neznámý argument: ${argv[i]}`);
      console.error(
        "Použití: node src/create-admin.mjs [e-mail] [--db <cesta>] " +
        "[--projects=ID1,ID2 | --all-projects]",
      );
      process.exitCode = 2;
      return;
    }
  }

  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error(
      "Chyba: heslo lze zadat jen interaktivně na terminálu " +
        "(docker exec -it …). Přes pipe/argument/env se heslo nepřijímá.",
    );
    process.exitCode = 2;
    return;
  }

  if (!email) email = await readLineVisible("E-mail administrátora: ");
  email = normalizeEmail(email);
  if (!isValidEmail(email)) {
    console.error("Chyba: neplatný e-mail.");
    process.exitCode = 2;
    return;
  }

  // Existující účet = reset hesla + zneplatnění všech session.
  if (dbPath !== ":memory:") mkdirSync(dirname(resolve(dbPath)), { recursive: true });
  const probe = new DatabaseSync(dbPath);
  let exists = false;
  try {
    probe.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;");
    ensureAdminAuthTables(probe);
    exists = Boolean(getAdminUserByEmail(probe, email));
  } finally {
    probe.close();
  }
  if (exists) {
    const answer = await readLineVisible(
      `Účet ${email} už existuje. Nastavit nové heslo a odhlásit všechny session? [ano/NE] `,
    );
    if (answer.toLowerCase() !== "ano") {
      console.log("Zrušeno, nic se nezměnilo.");
      return;
    }
  }

  const password = await readLineHidden(
    `Heslo (min. ${MIN_PASSWORD_LENGTH} znaků, nezobrazuje se): `,
  );
  const policy = passwordPolicyError(password);
  if (policy === "password_too_short") {
    console.error(`Chyba: heslo musí mít aspoň ${MIN_PASSWORD_LENGTH} znaků.`);
    process.exitCode = 2;
    return;
  }
  if (policy) {
    console.error("Chyba: heslo je příliš dlouhé.");
    process.exitCode = 2;
    return;
  }
  const again = await readLineHidden("Heslo znovu: ");
  if (again !== password) {
    console.error("Chyba: hesla se neshodují, nic se neuložilo.");
    process.exitCode = 2;
    return;
  }

  const result = await createAdmin({ dbPath, email, password, projects });
  console.log(
    result.created
      ? `Admin účet ${result.email} založen. Přihlášení: /admin na subdoméně Controlu.`
      : `Heslo účtu ${result.email} změněno, všechny session odhlášeny.`,
  );
  if (result.access) {
    console.log(result.access.scope === "all"
      ? "Oprávnění: všechny projekty (neomezený administrátor)."
      : `Oprávnění: jen projekty ${result.access.projectIds.join(", ") || "(žádný)"}.`);
  }
}

const isMain =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(`Chyba: ${err?.message ?? err}`);
    process.exitCode = 1;
  });
}
