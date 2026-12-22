#!/usr/bin/env node
// Migrace pilotního účtu Synthesis ID ze Sama do Controlu
// (Etapa 1, krok 4). Výchozí režim je DRY-RUN bez zápisu.
//
// Příklady (jen lokální syntetická/testovací data):
//   node scripts/migrace-uctu-sama.mjs \
//     --source /tmp/sam-synteticka.db --target /tmp/control-test.db \
//     --email pilot@example.invalid
//   node scripts/migrace-uctu-sama.mjs --source ... --target ... \
//     --email pilot@example.invalid --apply --local-test-db
//   node scripts/migrace-uctu-sama.mjs --target /tmp/control-test.db \
//     --rollback-source-user-id 1 --local-test-db
//
// Ostrý zápis vyžaduje oba přepínače --apply --local-test-db
// a cílová DB musí být :memory:, pod /tmp, nebo mít v názvu
// test/syntet. Skutečná migrace produkčního účtu tímto
// nástrojem v tomto stavu záměrně nejde: až po schválení
// konkrétního balíčku Jiřím, záloze a zkoušce na kopii
// produkční DB se pojistka v balíčku vědomě upraví.
import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {
  applyMigration, planMigration, rollbackMigration,
} from "../src/migration-sam.mjs";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--apply") args.apply = true;
    else if (a === "--local-test-db") args.localTestDb = true;
    else if (a === "--force-password-reset") args.forcePasswordReset = true;
    else if (a === "--force-rollback") args.forceRollback = true;
    else if (a.startsWith("--")) {
      args[a.slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

function isLocalTestPath(path) {
  if (!path) return false;
  if (path === ":memory:") return true;
  const p = String(path).toLowerCase();
  return p.startsWith("/tmp/") || p.includes("test") ||
    p.includes("syntet") || p.includes("synthetic");
}

function fail(message) {
  console.error(`CHYBA: ${message}`);
  process.exit(2);
}

const args = parseArgs(process.argv.slice(2));
const targetPath = args.target;
if (!targetPath) fail("Chybí --target <cesta k DB Controlu>.");

if (args["rollback-source-user-id"]) {
  if (!args.localTestDb || !isLocalTestPath(targetPath)) {
    fail("Rollback jde jen do lokální testovací DB " +
      "(--local-test-db a cesta /tmp, test nebo syntet).");
  }
  const db = new DatabaseSync(targetPath);
  const result = rollbackMigration(db, {
    sourceUserId: args["rollback-source-user-id"],
    force: Boolean(args.forceRollback),
  });
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.ok ? 0 : 1);
}

if (!args.source) fail("Chybí --source <cesta ke kopii DB Sama>.");
if (!args.email && !args["user-id"]) {
  fail("Zadej --email nebo --user-id pilotního účtu.");
}
if (!existsSync(args.source)) fail("Zdrojová DB neexistuje.");

const sourceDb = new DatabaseSync(args.source, { readOnly: true });
const knownExternalEmails = String(args["known-external-emails"] ?? "")
  .split(",").map((s) => s.trim()).filter(Boolean);
const options = {
  email: args.email ?? null,
  userId: args["user-id"] ?? null,
  knownExternalEmails,
  forcePasswordReset: Boolean(args.forcePasswordReset),
};

if (!args.apply) {
  // Dry-run: cíl jen čteme, když existuje; neexistující cíl
  // se nezakládá.
  const targetDb = existsSync(targetPath)
    ? new DatabaseSync(targetPath, { readOnly: true }) : null;
  const result = planMigration(sourceDb, targetDb, options);
  console.log(JSON.stringify(
    { mode: "dry-run", ...result }, null, 2));
  process.exit(result.ok ? 0 : 1);
}

if (!args.localTestDb || !isLocalTestPath(targetPath)) {
  fail("Ostrý zápis jde jen do lokální testovací DB " +
    "(--apply --local-test-db a cesta /tmp, test nebo syntet). " +
    "Produkční migrace čeká schválení konkrétního balíčku Jiřím.");
}
const targetDb = new DatabaseSync(targetPath);
const result = applyMigration(sourceDb, targetDb, options);
console.log(JSON.stringify({ mode: "apply-local-test", ...result }, null, 2));
process.exit(result.ok ? 0 : 1);
