import assert from "node:assert/strict";
import test from "node:test";
import {
  AKCE_BRANY,
  LEVE_MENU,
  MOBILNI_NAVIGACE,
  renderAdministrace,
  renderDetailBrany,
  renderPrehledProjektu,
  vyhodnotBranu,
} from "../src/admin-vzor.mjs";

test("vzor: leve menu a mobilni navigace podle id 420", () => {
  assert.deepEqual(LEVE_MENU.map((p) => p.popisek), [
    "Projekty a obsah",
    "Tým a AI kolegové",
    "Globální",
  ]);
  assert.deepEqual(MOBILNI_NAVIGACE.map((p) => p.popisek), [
    "Domů", "Obsah", "Úkoly", "Brány", "Schránka", "Více",
  ]);
  assert.deepEqual(AKCE_BRANY.map((a) => a.popisek), ["Vrátit", "Zamítnout", "Schválit"]);
});

test("kostka: prepinac projektu, PROD a stav API; bez stavu NOT_VERIFIED", () => {
  const html = renderAdministrace({
    projekty: [{ id: "a", nazev: "Bezpečně se Samem" }],
    aktivniProjektId: "a",
    stavApi: { ok: true, verze: "1.20.55" },
    obsahHtml: "<p>obsah</p>",
  });
  assert.match(html, /Přepínač projektu/);
  assert.match(html, /PROD/);
  assert.match(html, /Agentní API: v provozu \(verze 1\.20\.55\)/);
  assert.match(renderAdministrace({}), /NOT_VERIFIED/);
});

test("brana bez dukazu nejde schvalit, s dukazem ano", () => {
  const bez = vyhodnotBranu({ id: "b1", nazev: "Nasazení", druh: "nasazeni-verze" });
  assert.equal(bez.lzeSchvalit, false);
  assert.equal(bez.jeBranaJiriho, true);
  assert.match(renderDetailBrany({ id: "b1", nazev: "Nasazení" }), /data-akce="schvalit" disabled/);
  const s = vyhodnotBranu({ id: "b1", nazev: "Nasazení", dukaz: "PR #20, testy 8/8" });
  assert.equal(s.lzeSchvalit, true);
});

test("ukazkova data jsou oznacena, MFA jen pro lidi", () => {
  const html = renderDetailBrany({
    id: "b2", nazev: "Ukázka", dukaz: "x", ukazkovaData: true,
    schvalovatel: { jmeno: "Jiří", druh: "clovek" },
  });
  assert.match(html, /Ukázková data — nejde o živý stav/);
  assert.match(html, /MFA: vyžadováno/);
  const agent = vyhodnotBranu({
    id: "b3", nazev: "x", dukaz: "y",
    schvalovatel: { jmeno: "Sofie", druh: "agent" },
  });
  assert.equal(agent.mfa, "neplatí pro agenty");
});

test("prehled projektu jako karty, escapovani vstupu", () => {
  const html = renderPrehledProjektu({
    nazev: "<script>Projekt</script>",
    karty: [{ nazev: "Úkoly", hodnota: "5 čeká", ukazkovaData: true }],
  });
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /Ukázková data/);
  assert.match(html, /5 čeká/);
});

test("chybejici povinne pole je chyba, ne tichy pruchod", () => {
  assert.throws(() => vyhodnotBranu({ nazev: "x" }), /id brány/);
  assert.throws(() => renderPrehledProjektu({ karty: [] }), /název projektu/);
});
