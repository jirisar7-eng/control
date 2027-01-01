import test from "node:test";
import assert from "node:assert/strict";
import { systemMailHtml, systemMailFromName }
  from "../src/system-mail.mjs";
import { readFileSync } from "node:fs";

test("odesílatel a grafická šablona", () => {
  assert.equal(systemMailFromName("Control"),
    "SYNTHESIS | Control – systém");
  const html = systemMailHtml({ project: "Control",
    subject: "Test", body: "Dobrý den, Antoníne,\n\n" +
    "schváleno. https://tatovacesta.cz\n\nSynthesis" });
  assert.match(html, /SYNTHESIS \| Control/);
  assert.match(html, /background:#f1f5f9/);
  assert.match(html, /Antoníne/);
  assert.match(html, /href="https:\/\/tatovacesta\.cz"/);
  assert.match(html, /neodpovídejte/);
  assert.doesNotMatch(html, /<script/);
});
test("server posílá html a lidské texty", () => {
  const s = readFileSync(new URL("../src/server.mjs",
    import.meta.url), "utf8");
  assert.match(s, /html: systemMailHtml/);
  assert.match(s, /vítáme vás mezi/);
  assert.match(s, /děkujeme za registraci/);
  assert.doesNotMatch(s, /registrace dobrovolníka v Synthesis " \+\s*"byla přijata/);
});
