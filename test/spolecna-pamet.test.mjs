import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createMemoryStore,
  slugify,
  extractLinks,
  renderIndexHtml,
  renderArticleHtml,
} from "../src/spolecna-pamet.mjs";

function store() {
  let tick = 0;
  return createMemoryStore({
    clock: () => new Date(Date.UTC(2026, 11, 23, 20, 0, tick++)),
  });
}

test("slugify skládá diakritiku", () => {
  assert.equal(slugify("Bezpečně se Samem!"), "bezpecne-se-samem");
});

test("článek: vytvoření, úprava = nová verze, historie drží obě", () => {
  const s = store();
  const a = s.createArticle({
    title: "Nasazení",
    body: "Nasazuje Sofie.",
    authorActor: "agent:sofie",
  });
  assert.equal(a.version, 1);
  assert.equal(a.status, "navrh");
  const b = s.updateArticle("nasazeni", { body: "Nasazuje Sofie po kontrole." }, "agent:klara", "upřesnění");
  assert.equal(b.version, 2);
  assert.equal(s.history("nasazeni").length, 2);
  assert.deepEqual(s.diffVersions("nasazeni", 1, 2).added, ["Nasazuje Sofie po kontrole."]);
});

test("duplicitní slug se odmítne", () => {
  const s = store();
  s.createArticle({ title: "Paměť", body: "x", authorActor: "agent:sofie" });
  assert.throws(
    () => s.createArticle({ title: "Pamet", body: "y", authorActor: "agent:klara" }),
    /už existuje/,
  );
});

test("tajemství v textu se odmítne a nic se neuloží", () => {
  const s = store();
  assert.throws(
    () =>
      s.createArticle({
        title: "Přístupy",
        body: "token: abcdefgh12345678",
        authorActor: "agent:klara",
      }),
    /tajemství/,
  );
  assert.equal(s.count(), 0);
});

test("schválené rozhodnutí nejde přepsat, jen nahradit; staré zůstává", () => {
  const s = store();
  s.createArticle({
    title: "Brány",
    body: "Nasazení schvaluje Jiří.",
    kind: "rozhodnuti",
    authorActor: "agent:klara",
  });
  assert.throws(() => s.approveArticle("brany", "agent:klara"), /Sofie\/Jiří/);
  s.approveArticle("brany", "agent:sofie", { canApprove: true });
  assert.throws(
    () => s.updateArticle("brany", { body: "jinak" }, "agent:klara"),
    /nepřepisuje/,
  );
  const { old, created } = s.supersedeArticle("brany", {
    title: "Brány 2",
    body: "Nasazení a publikování schvaluje Jiří.",
    kind: "rozhodnuti",
    authorActor: "agent:klara",
  });
  assert.equal(old.status, "nahrazeno");
  assert.equal(old.supersededBySlug, created.slug);
  assert.equal(created.supersedesSlug, "brany");
  assert.equal(s.getArticle("brany").body, "Nasazení schvaluje Jiří.");
});

test("hledání bez diakritiky, řazení titul > štítek > tělo, filtr projektu", () => {
  const s = store();
  s.createArticle({ title: "Paměť agentů", body: "obecné", authorActor: "agent:sofie" });
  s.createArticle({
    title: "Onboarding",
    body: "přečti pamet nejdřív",
    projectId: "BEZPECNE_SE_SAMEM",
    authorActor: "agent:klara",
  });
  s.createArticle({
    title: "Jiný projekt",
    body: "paměť",
    projectId: "PIKTOS",
    authorActor: "agent:klara",
  });
  const all = s.search({ q: "pamet" });
  assert.equal(all[0].slug, "pamet-agentu");
  const scoped = s.search({ q: "pamet", projectId: "BEZPECNE_SE_SAMEM" });
  assert.deepEqual(
    scoped.map((a) => a.slug).sort(),
    ["onboarding", "pamet-agentu"],
  );
});

test("validDecisions vrací jen schválená rozhodnutí projektu a společná", () => {
  const s = store();
  s.createArticle({ title: "Společné", body: "x", kind: "rozhodnuti", authorActor: "agent:sofie" });
  s.createArticle({
    title: "Projektové",
    body: "x",
    kind: "rozhodnuti",
    projectId: "PIKTOS",
    authorActor: "agent:sofie",
  });
  s.createArticle({ title: "Návrh", body: "x", kind: "rozhodnuti", authorActor: "agent:klara" });
  s.approveArticle("spolecne", "agent:sofie", { canApprove: true });
  s.approveArticle("projektove", "agent:sofie", { canApprove: true });
  assert.deepEqual(
    s.validDecisions("PIKTOS").map((a) => a.slug).sort(),
    ["projektove", "spolecne"],
  );
  assert.deepEqual(s.validDecisions("BEZPECNE_SE_SAMEM").map((a) => a.slug), ["spolecne"]);
});

test("wiki odkazy, backlinks a rozbité odkazy", () => {
  const s = store();
  s.createArticle({ title: "Brány", body: "text", authorActor: "agent:sofie" });
  s.createArticle({
    title: "Postup",
    body: "Viz [[Brány]] a [[Neexistuje|chybějící]].",
    authorActor: "agent:klara",
  });
  assert.deepEqual(extractLinks("[[Brány|brány]]")[0].slug, "brany");
  assert.deepEqual(s.backlinks("brany").map((a) => a.slug), ["postup"]);
  assert.deepEqual(s.brokenLinks().map((l) => l.slug), ["neexistuje"]);
});

test("serialize/deserialize přežije restart (uložení na VPS)", () => {
  const s = store();
  s.createArticle({ title: "Paměť", body: "x", authorActor: "agent:sofie" });
  const restored = store();
  restored.deserialize(s.serialize());
  assert.equal(restored.getArticle("pamet").title, "Paměť");
  assert.equal(restored.auditLog().length, 1);
});

test("HTML: index i článek, escapování, mobilní viewport, historie", () => {
  const s = store();
  s.createArticle({
    title: "Brány <script>",
    body: "Viz [[Paměť]].\n\nDruhý odstavec <b>tučně</b>.",
    authorActor: "agent:sofie",
  });
  s.createArticle({ title: "Paměť", body: "x", authorActor: "agent:klara" });
  const index = renderIndexHtml(s, { q: "brany" });
  assert.match(index, /name="viewport"/);
  assert.match(index, /\/pamet\/brany-script/);
  assert.doesNotMatch(index, /<script>/);
  const page = renderArticleHtml(s, "brany-script");
  assert.match(page, /href="\/pamet\/pamet"/);
  assert.match(page, /Historie verzí/);
  assert.doesNotMatch(page, /<b>tučně<\/b>/);
  assert.equal(renderArticleHtml(s, "neni"), null);
});

test("audit log zaznamená každou změnu", () => {
  const s = store();
  s.createArticle({ title: "A", body: "x", authorActor: "agent:sofie" });
  s.updateArticle("a", { body: "y" }, "agent:klara");
  assert.deepEqual(s.auditLog().map((e) => e.action), ["create", "update"]);
});
