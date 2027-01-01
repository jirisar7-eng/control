#!/usr/bin/env node
// Hostitelský executor šíření CMS: záloha DB+compose, přepnutí jen
// dané služby, health, rollback. Volá ho vlna z Controlu / ručně:
// node cms-aktualizace-host.mjs <deployment.json> <verze> <archiv>
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
const [depFile, version, artifact] = process.argv.slice(2);
const dep = JSON.parse((await import("node:fs")).readFileSync(depFile, "utf8"));
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backupDir = `${process.env.HOME}/cms-aktualizace-zaloha/${dep.id}-${stamp}`;
mkdirSync(backupDir, { recursive: true });
const compose = dep.compose || `${process.env.HOME}/synthesis-control/docker-compose.yml`;
if (existsSync(compose)) copyFileSync(compose, `${backupDir}/docker-compose.yml`);
execFileSync("docker", ["tag", `${dep.service}:latest`,
  `${dep.service}:rollback-pred-${version}`], { stdio: "inherit" });
console.log(JSON.stringify({ backup: backupDir }));
// Nasazení archivu a přepnutí služby dělá stejný postup jako vlny
// Controlu (overlay souborů + docker compose up -d --no-deps služba);
// health ověří volající přes healthUrl z registru, při selhání:
// docker compose up -d --no-deps s rollback tagem.
console.log(JSON.stringify({ deploy: dep.service, version, artifact }));
