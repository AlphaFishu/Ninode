import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "vue";
import { openingOf } from "../src/studio/flows/openingData.ts";

const real = [];
const studio = {
  pack: {
    data: {
      presets: [{ id: "flight-day" }, { id: "first-time" }],
      create: (id) => ({ flights: id === "flight-day" ? 1 : 0 }),
    },
    scenarios: { journeyChoices: (scope) => (scope === "home" ? [{ id: "happy" }, { id: "non-boarding" }] : [{ id: "happy" }]) },
  },
  data: ref({ flights: 0 }),
  startingData: ref("first-time"),
  applyStartingData: (id) => real.push(id),
  chooseJourney: (...args) => real.push(args),
};
const line = (start) => ({ id: "f", title: "F", nodes: [], edges: [], start });

test("a flow's opening (starting data and conditions) comes from its own start, judged from the first preset, without changing anything", () => {
  assert.equal(openingOf(line(undefined), studio), "flight-day");
  // Switches only when the first preset has no flight: it has one, so it opens as the base does.
  assert.equal(
    openingOf(line((s) => { if (!s.data.value.flights) s.applyStartingData("flight-day-2"); s.chooseJourney("happy", "home"); }), studio),
    "flight-day",
    "a condition set to its default counts as not set",
  );
  assert.equal(
    openingOf(line((s) => { s.applyStartingData("first-time"); s.chooseJourney("non-boarding", "home"); }), studio),
    "first-time|home=non-boarding",
  );
  assert.equal(openingOf(line((s) => s.applyStartingData("first-time")), studio), "first-time");
  assert.equal(openingOf(line(() => { throw new Error("x"); }), studio), "f:own-start");
  assert.deepEqual(real, [], "the real studio was never touched");
});
