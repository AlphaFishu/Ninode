import test from "node:test";
import assert from "node:assert/strict";
import { chooseStep, followRoute, pageOf, stepHere } from "../src/studio/flows/currentStep.ts";

const multiStepFlow = {
  id: "form-flow",
  title: "Multi-step form",
  summary: "",
  entryConditions: [],
  sourceFeature: "fixture",
  nodes: [
    { id: "s1", label: "Part 1", kind: "screen", route: "form", column: 0, lane: 0 },
    { id: "d1", label: "Validate", kind: "decision", column: 1, lane: 0 },
    { id: "s2", label: "Part 2", kind: "screen", route: "form", column: 2, lane: 0 },
    { id: "ev", label: "Submitted", kind: "event", column: 3, lane: 0 },
    { id: "done", label: "Done", kind: "result", route: "done", column: 4, lane: 0 },
  ],
  edges: [
    { from: "s1", to: "d1" },
    { from: "d1", to: "s2" },
    { from: "s2", to: "ev" },
    { from: "ev", to: "done" },
    { from: "s1", to: "done" },
  ],
};

test("stepHere selects earliest step by default, respects chooseStep, and advances with followRoute", () => {
  assert.equal(stepHere(multiStepFlow, "form"), "s1");

  chooseStep("form-flow", "s2", "form");
  assert.equal(stepHere(multiStepFlow, "form"), "s2");

  // Moving along an outgoing edge from s1 -> done advances cleanly.
  chooseStep("form-flow", "s1", "form");
  followRoute(multiStepFlow, "done");
  assert.equal(stepHere(multiStepFlow, "done"), "done");
});

test("pageOf resolves decisions, events, and arrows to the nearest preceding page", () => {
  assert.equal(pageOf(multiStepFlow, "step:s2")?.id, "s2");
  assert.equal(pageOf(multiStepFlow, "step:d1")?.id, "s1");
  assert.equal(pageOf(multiStepFlow, "step:ev")?.id, "s2");
  // Arrow 3 is ev -> done, nearest preceding page is s2.
  assert.equal(pageOf(multiStepFlow, "arrow:3")?.id, "s2");
});
