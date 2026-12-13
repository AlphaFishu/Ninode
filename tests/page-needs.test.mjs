import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "vue";
import { pageNeed, prepareArrival, wayToArrive } from "../src/platform/app/pageNeeds.ts";
import { canDrawNothing } from "../scripts/check-packs.mjs";

/** A small app: Check-in shows the picked trip, so it needs a trip; "clean" data has none. */
function fakeStudio(preset = "clean") {
  const session = { picked: "none" };
  const create = (id) => ({ trips: id === "clean" ? [] : [{ id: "t1" }, { id: "t2" }] });
  const studio = {
    session,
    data: ref(create(preset)),
    startingData: ref(preset),
    route: ref("home"),
    applyStartingData(id) {
      studio.startingData.value = id;
      studio.data.value = create(id);
    },
    chooseJourney() {},
    editPreviewData(mutate) {
      mutate(studio.data.value);
    },
    pack: {
      data: {
        presets: [
          { id: "clean", name: "Clean account" },
          { id: "flyer", name: "Frequent flyer" },
        ],
        create,
      },
      featureRoutes: [],
      domains: [
        {
          routes: [
            { id: "home" },
            {
              id: "checkin",
              needs: (s) => (s.data.value.trips.length ? null : "a trip"),
              arrive: (s) => {
                if (!s.data.value.trips.some((t) => t.id === session.picked))
                  session.picked = s.data.value.trips[0]?.id ?? "none";
              },
            },
          ],
        },
      ],
    },
  };
  return studio;
}

const flow = (id, start) => ({
  id,
  title: id,
  start,
  nodes: [
    { id: "home", route: "home" },
    { id: "checkin", route: "checkin" },
  ],
  edges: [{ from: "home", to: "checkin" }],
});

test("a jump keeps the test when the page has what it needs, and only picks what the path picks", () => {
  const studio = fakeStudio("flyer");
  studio.session.picked = "gone";
  assert.equal(pageNeed(studio, "checkin"), null);
  assert.deepEqual(prepareArrival(studio, "checkin"), {});
  assert.equal(studio.startingData.value, "flyer", "data untouched");
  assert.equal(studio.session.picked, "gone", "nothing picked when the page already shows");
});

test("a jump to a page the test cannot show opens it the way a flow that leads there opens", () => {
  const studio = fakeStudio("clean");
  const searchFirst = flow("search-first", (s) => s.applyStartingData("clean"));
  const travelDay = flow("travel-day", (s) => s.applyStartingData("flyer"));
  assert.equal(pageNeed(studio, "checkin"), "a trip");

  // Tried on a stand-in first: asking changes nothing.
  assert.equal(wayToArrive(studio, "checkin", [searchFirst, travelDay], searchFirst).flow, travelDay);
  assert.equal(studio.startingData.value, "clean");

  const result = prepareArrival(studio, "checkin", [searchFirst, travelDay], searchFirst);
  assert.equal(result.opened.flow, travelDay);
  assert.equal(studio.startingData.value, "flyer");
  assert.equal(studio.session.picked, "t1", "the steps before picked the trip");
  assert.equal(pageNeed(studio, "checkin"), null);
});

test("with no flow that leads there, starting data that has it opens the page", () => {
  const studio = fakeStudio("clean");
  const result = prepareArrival(studio, "checkin", [flow("plain")]);
  assert.equal(result.opened.preset, "flyer");
  assert.equal(pageNeed(studio, "checkin"), null);
});

test("when nothing gives the page what it needs, the test stays and the need is said", () => {
  const studio = fakeStudio("clean");
  studio.pack.data.presets = [{ id: "clean", name: "Clean account" }];
  assert.deepEqual(wayToArrive(studio, "checkin", []), { unmet: "a trip" });
  assert.deepEqual(prepareArrival(studio, "checkin", []), { unmet: "a trip" });
  assert.equal(studio.startingData.value, "clean");
});

test("a page that can draw nothing is found from its template", () => {
  assert.equal(canDrawNothing(`<template><div v-if="trip">x</div></template>`), true);
  assert.equal(canDrawNothing(`<template><!-- c --><div v-if="a" /><p v-else-if="b" /></template>`), true);
  assert.equal(canDrawNothing(`<template><li v-for="t in trips" :key="t">{{ t }}</li></template>`), true);
  assert.equal(canDrawNothing(`<template><div v-if="a" /><p v-else>none</p></template>`), false);
  assert.equal(canDrawNothing(`<template><div class="page">x</div></template>`), false);
  assert.equal(canDrawNothing(`<template><div v-if="a" /><footer /></template>`), false);
});
