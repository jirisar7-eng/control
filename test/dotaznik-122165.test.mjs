import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VOLUNTEER_PROJECTS, VOLUNTEER_REGISTRATION_HTML,
  validateQuestionnaire, questionnaireSummary,
  controlVolunteerView } from "../src/control-volunteers.mjs";

test("dotaznik katalog projektu a tematicke otazky", () => {
  assert.ok(VOLUNTEER_PROJECTS.length >= 12);
  for (const p of VOLUNTEER_PROJECTS) {
    assert.ok(p.label && p.question && p.interests.length >= 3);
  }
  assert.ok(VOLUNTEER_REGISTRATION_HTML.includes("thematic-"));
  assert.ok(VOLUNTEER_REGISTRATION_HTML.includes("hoursPerWeek"));
  assert.ok(!VOLUNTEER_REGISTRATION_HTML.includes("__PROJECTS_JSON__"));
});

test("validace dotazniku allowlist a delky", () => {
  const q = validateQuestionnaire({
    projects: ["tata", "neexistuje", "sam"],
    skills: ["moderace", "hackovani"],
    hoursPerWeek: 999, days: ["po", "xx"], times: ["večer"],
    interests: "x".repeat(5000),
    thematic: { tata: { interests: ["moderace komunity", "zle"],
      answer: "zkušenost" }, sam: { interests: [], answer: "děti" },
      cizi: { answer: "ne" } },
  });
  assert.deepEqual(q.projects, ["tata", "sam"]);
  assert.deepEqual(q.skills, ["moderace"]);
  assert.equal(q.hoursPerWeek, 60);
  assert.deepEqual(q.days, ["po"]);
  assert.equal(q.interests.length, 1000);
  assert.deepEqual(q.thematic.tata.interests, ["moderace komunity"]);
  assert.equal(q.thematic.cizi, undefined);
  assert.ok(questionnaireSummary(q).includes("Táta má právo"));
});

test("dotaznik u osoby a sjednoceny profil", () => {
  const view = controlVolunteerView({ id: 11, kind: "volunteer",
    person_name: "Antonín", email: "a@b.cz", source: "control",
    status: "approved", licence_projects_json: "[]",
    questionnaire_json: JSON.stringify({ projects: ["chat"] }) });
  assert.deepEqual(view.questionnaire.projects, ["chat"]);
  const server = readFileSync(new URL("../src/server.mjs",
    import.meta.url), "utf8");
  assert.ok(server.includes("questionnaire_json"));
  assert.ok(server.includes("volunteer_questionnaire_updated"));
  assert.ok(server.includes("questionnaire-catalog"));
  const users = readFileSync(new URL("../src/agent-users.mjs",
    import.meta.url), "utf8");
  assert.ok(users.includes("questionnaireProjects"));
});

import { questionnaireRbac } from "../src/control-volunteers.mjs";
test("rbac z dotazniku mix projektu", () => {
  const r = questionnaireRbac({ projects: ["tata", "sam", "obsah", "obecne"],
    skills: ["moderace"] });
  assert.equal(r.role, "dobrovolnik-podpora");
  assert.deepEqual(r.projectIds,
    ["tata-ma-pravo", "bezpecne-se-samem", "chat"]);
  assert.equal(questionnaireRbac({ projects: ["matematika"] }).role,
    "dobrovolnik-cteni");
});
