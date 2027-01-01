import test from "node:test";
import assert from "node:assert/strict";
import { APK_REGISTRY, apkPublicView, apkRegistryEntry,
  buildApkCatalog, renderApkCatalogHtml }
  from "../src/apk-catalog.mjs";

test("registr ma 5 APK s uplnymi udaji", () => {
  assert.equal(APK_REGISTRY.length, 5);
  for (const e of APK_REGISTRY) {
    assert.match(e.sha256, /^[0-9a-f]{64}$/);
    assert.ok(e.version && e.versionCode > 0);
    assert.ok(e.package.includes("."));
    assert.ok(e.sizeBytes > 0 && e.date && e.fileName.endsWith(".apk"));
    assert.ok(e.descCz && e.descSk && e.notesCz && e.notesSk);
    assert.ok(e.signature && e.deviceTest);
  }
});

test("verejna karta nese detail, zamcena ne", () => {
  const pub = apkPublicView(apkRegistryEntry("bezpecne-se-samem"));
  assert.equal(pub.locked, false);
  assert.equal(pub.version, "1.20.10");
  assert.match(pub.sha256, /^[0-9a-f]{64}$/);
  const locked = apkPublicView(apkRegistryEntry("synthesis-chat"));
  assert.equal(locked.locked, true);
  assert.equal(locked.sha256, undefined);
  assert.equal(locked.version, undefined);
  assert.equal(locked.downloadUrl, "/aplikace/stahnout/synthesis-chat");
});

test("stranka CZ i SK ma vsechny karty a odkazy", () => {
  for (const lang of ["cs", "sk"]) {
    const html = renderApkCatalogHtml(lang);
    for (const e of APK_REGISTRY) {
      assert.ok(html.includes(`id="${e.id}"`), e.id);
      assert.ok(html.includes(`/aplikace/stahnout/${e.id}`), e.id);
    }
    assert.ok(!html.includes(
      apkRegistryEntry("synthesis-dashboard").sha256));
  }
  assert.ok(renderApkCatalogHtml("sk").includes("Stiahnuť APK"));
});

test("agentni katalog doplni registr a SHA", () => {
  const objects = APK_REGISTRY.map((e) => ({
    key: e.key, size: e.sizeBytes,
    lastModified: `${e.date}T00:00:00Z`, etag: "x",
  })).concat(APK_REGISTRY.map((e) => ({
    key: `${e.key}.sha256`, size: 90,
    lastModified: `${e.date}T00:00:00Z`, etag: "y",
  })));
  const c = buildApkCatalog(objects);
  assert.equal(c.completeness.complete, true);
  assert.equal(c.completeness.current, 5);
  for (const e of c.expected) {
    assert.match(e.latestSha256, /^[0-9a-f]{64}$/);
    assert.ok(e.registry && e.cardUrl && e.downloadUrl);
  }
});
