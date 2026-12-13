import test from "node:test";
import assert from "node:assert/strict";
import { appMapOf } from "../src/studio/flows/appMap.ts";

const flow = (id, nodes, edges) => ({
  id,
  title: id,
  summary: "",
  entryConditions: [],
  sourceFeature: "fixture",
  nodes: nodes.map(([nid, kind, column, lane, route]) => ({ id: nid, label: nid, kind, column, lane, route })),
  edges: edges.map(([from, to, label]) => ({ from, to, label })),
});

const overview = flow(
  "overview",
  [
    ["home", "screen", 0, 0, "home"],
    ["pay", "screen", 1, 0, "pay"],
    ["done", "result", 2, 0, "done"],
    ["trips", "screen", 1, 1, "trips"],
  ],
  [
    ["home", "pay", "Book"],
    ["pay", "done", "Pay"],
    ["home", "trips", "Trips tab"],
  ],
);
const booking = flow(
  "booking",
  [
    ["pay", "screen", 0, 0, "pay"],
    ["check", "decision", 1, 0],
    ["ok", "result", 2, 0, "done"],
    ["held", "event", 2, 1, "trips"],
    ["retry", "result", 2, 2, "pay"],
  ],
  [
    ["pay", "check", "Pay and book"],
    ["check", "ok", "Authorized"],
    ["check", "held", "Held"],
    ["check", "retry", "Declined"],
  ],
);

test("the app map joins the flows: one step per page, branches kept, shorthand dropped", () => {
  const map = appMapOf(overview, [booking], [
    { id: "home", label: "Home" },
    { id: "pay", label: "Pay" },
    { id: "done", label: "Done" },
    { id: "trips", label: "Trips" },
    { id: "help", label: "Help" },
  ]);
  const ids = map.nodes.map((node) => node.id).sort();
  assert.deepEqual(ids, [
    "booking:check",
    "booking:retry", // a second step on Pay inside one flow stays an outcome of its own
    "page:done",
    "page:help", // in no flow: still on the map
    "page:home",
    "page:pay",
    "page:trips",
  ]);
  const spans = map.edges.map((edge) => `${edge.from}>${edge.to}`);
  // Pay → Done is shorthand for Pay → check → Done.
  assert.ok(!spans.includes("page:pay>page:done"));
  // The held booking leads to the same Trips page the tab opens: two ways in, one step.
  assert.ok(spans.includes("booking:check>page:trips") && spans.includes("page:home>page:trips"));
  // Trips is reached from Home (the tab), one step in; the held booking only links to it.
  const trips = map.nodes.find((node) => node.id === "page:trips");
  assert.equal(trips.column, 1);
  // No two steps share a place on the chart.
  const places = map.nodes.map((node) => `${node.column}:${node.lane}`);
  assert.equal(new Set(places).size, places.length);
});

test("with no overview the flows still join into one map", () => {
  const map = appMapOf(undefined, [booking], [{ id: "pay", label: "Pay" }]);
  assert.equal(map.nodes.length, 5); // Pay, the decision, Done, Trips, and the retry as its own step
  assert.equal(map.nodes.filter((node) => node.column === 0).length, 1);
});
