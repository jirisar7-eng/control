import test from "node:test";
import assert from "node:assert/strict";
import { musePageHtml, museManifest, MUSE_COPY_COMMAND } from "../src/muse-page.mjs";
import { CONTROL_VERSION } from "../src/verze.mjs";

test("muse stranka 1.22.161 vzhled a texty", () => {
  assert.equal(CONTROL_VERSION, "1.22.161");
  const html = musePageHtml({ version: CONTROL_VERSION, archiveSha256: "a".repeat(64), archiveSize: 123 });
  assert.match(html, /SYNTHESIS \| Control — připojení Muse/);
  assert.match(html, /napříč projekty Synthesis/);
  assert.match(html, /schválení a vaší roli|schválení a role/);
  assert.doesNotMatch(html, /Bezpečně se Samem/);
  assert.match(html, /synthesis-control-theme/);
  assert.match(html, /data-theme="dark"/);
  assert.match(html, /grid-template-columns:220px/);
  assert.match(html, /@media\(max-width:860px\)/);
  assert.match(html, /data-label="Oprávnění"/);
  assert.match(html, /min-height:48px/);
  assert.match(html, /id="copyCommand"/);
  assert.match(html, /id="copyBtn"/);
  assert.match(html, /\/muse\/navod/);
  assert.match(html, /\/muse\/info/);
  assert.match(html, /connector\.json/);
  assert.ok(MUSE_COPY_COMMAND.includes("přiřazené projekty Synthesis"));
  const m = museManifest({ version: CONTROL_VERSION, archiveSha256: "a".repeat(64), archiveSize: 123 });
  assert.match(m.project.note, /napříč Synthesis/);
  assert.doesNotMatch(JSON.stringify(m), /Bezpečně se Samem/);
  assert.ok(m.scopes.every((x) => !x.description.includes("Bezpečně")));
});
