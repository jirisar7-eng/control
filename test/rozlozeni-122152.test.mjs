import test from "node:test";
import assert from "node:assert/strict";
import { vlozRozlozeni } from "../src/rozlozeni.mjs";
test("rozlozeni mobil tablet desktop", () => {
  const h = vlozRozlozeni("<html><head></head><body>x</body></html>");
  for (const s of ["mobil","tablet","desktop","rozlozeni-dolni",
    "Přehled","Projekty","Chat","Schránka","Více","localStorage"])
    assert.ok(h.includes(s), s);
  assert.equal(vlozRozlozeni(h), h);
});
