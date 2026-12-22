#!/usr/bin/env node
// Fronta úkolů Sofie: z živého checklistu markdown vygeneruje
// payload pro POST /v1/agent/admin/queue/push a volitelně ho
// pushne přes konektor Controlu (token jen z prostředí
// konektoru, nikdy v tomto skriptu).
//
// Použití:
//   node scripts/fronta-z-checklistu.mjs <checklist.md> [--push]
// Bez --push jen vypíše JSON payload na stdout (kontrola).
// S --push zavolá helper konektoru:
//   python3 ~/workspace/custom-connectors/custom.synthesis-control/bin/control.py
//     admin POST queue/push --data @payload --yes
//     --idempotency-key fronta-<čas>
// Notion položky přidává Sofie do payloadu sama (source:
// "notion", sourceUrl = URL knihy/checklistu, sourceRef =
// sekce); změny z /fronta (priorita, nový úkol) čte Sofie
// GET queue a promítne je do checklistu i Notionu ověřeně
// zpětným čtením, nic se nemaže.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";

const file = process.argv[2];
const push = process.argv.includes("--push");
if (!file) {
  console.error("Použití: fronta-z-checklistu.mjs <checklist.md> [--push]");
  process.exit(2);
}
const text = readFileSync(file, "utf8");
const lines = text.split("\n");
const items = [];
let section = "";
let position = 0;
for (let i = 0; i < lines.length; i += 1) {
  const line = lines[i];
  const heading = line.match(/^#{1,3}\s+(.*)/);
  if (heading) section = heading[1].trim();
  const task = line.match(/^- \[( |x)\]\s+\*\*(.+?)\*\*(.*)$/);
  if (!task) continue;
  const done = task[1] === "x";
  const title = task[2].trim();
  const rest = task[3] || "";
  const context = lines.slice(i, i + 4).join(" ");
  const state = /HOTOVO/.test(rest) || done ? "hotovo"
    : /BĚŽÍ/.test(rest) ? "bezi"
    : /ZASTAV|POZASTAV/.test(rest) ? "zastaveno"
    : /BLOK|ČEKÁ NA/.test(rest) ? "blokovano" : "ceka";
  const executor = /Karel/.test(context) ? "Kontrolor Karel"
    : /Bára/.test(context) ? "Blesk Bára" : "Sofie";
  const gate = /schválení|schválit|brána/i.test(context) && state !== "hotovo"
    ? "čeká schválení Jiřího" : "";
  position += 1;
  items.push({
    id: "checklist-" + createHash("sha256")
      .update(section + "|" + title).digest("hex").slice(0, 16),
    position, priority: position * 10,
    project: section.slice(0, 120), chat: "",
    title: title.slice(0, 300), status: state,
    author: "Jiří", executor, gate,
    source: "checklist",
    sourceRef: `${section} · řádek ${i + 1}`,
    detail: rest.replace(/—\s*stav:.*$/, "").trim().slice(0, 1000),
  });
}
const payload = { items: items.slice(-300) };
if (!push) {
  console.log(JSON.stringify(payload, null, 2));
  console.error(`Položek: ${payload.items.length}`);
} else {
  const tmp = "/tmp/fronta-payload.json";
  writeFileSync(tmp, JSON.stringify(payload));
  const helper = `${homedir()}/workspace/custom-connectors/` +
    "custom.synthesis-control/bin/control.py";
  const out = execFileSync("python3", [helper, "admin", "POST",
    "queue/push", "--data", readFileSync(tmp, "utf8"), "--yes",
    "--idempotency-key", `fronta-${Date.now()}`],
    { encoding: "utf8" });
  console.log(out);
}
