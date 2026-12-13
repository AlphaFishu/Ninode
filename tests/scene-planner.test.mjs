import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "vue";
import { useScenePlanner } from "../src/platform/engine/scenarios/useScenePlanner.ts";
import { validateScenePlan } from "../src/platform/engine/data/validation.ts";

const mockPack = {
  scenarios: {
    journeyScope: (route) => (route === "pay-confirm" ? "checkout" : `page:${route}`),
    journeyChoices: (scope) =>
      scope === "checkout"
        ? [
            { id: "happy", label: "Approved" },
            { id: "pending", label: "Pending" },
            { id: "declined", label: "Declined" },
          ]
        : [{ id: "happy", label: "Default" }],
    pageStates: () => [
      { id: "ready", label: "Ready" },
      { id: "loading", label: "Loading" },
      { id: "offline", label: "Offline" },
    ],
    sectionSlots: (route) =>
      route === "home"
        ? [
            { slot: "summary-card", label: "Summary" },
            { slot: "recent-feed", label: "Recent feed" },
          ]
        : [],
    pageData: () => ({ fields: [], capabilities: [] }),
    branches: {},
  },
};

test("useScenePlanner tracks scopes, defaults, section slots, and per-tab resets", () => {
  const route = ref("home");
  let stateChanges = 0;
  const planner = useScenePlanner(mockPack, route, {
    onStateChanged: () => {
      stateChanges += 1;
    },
  });

  assert.equal(planner.sceneScope.value, "page:home");
  assert.equal(planner.pageScene.value, "ready");
  assert.deepEqual(planner.sectionScenes.value, {
    "summary-card": "ready",
    "recent-feed": "ready",
  });

  planner.choosePage("offline");
  planner.setSectionScene("summary-card", "load-error");
  assert.equal(planner.pageScene.value, "offline");
  assert.equal(planner.sectionScenes.value["summary-card"], "load-error");
  assert.equal(stateChanges, 2);

  // Switch route to shared operation scope.
  route.value = "pay-confirm";
  assert.equal(planner.sceneScope.value, "checkout");
  assert.equal(planner.sceneJourney.value, "happy");
  planner.chooseJourney("pending");
  assert.equal(planner.sceneJourney.value, "pending");
  assert.deepEqual(planner.journeyChoiceForScope("checkout"), {
    outcome: "pending",
    isHappy: false,
    isPending: true,
  });

  // Resetting journey tab resets only journey scope, not home page state.
  planner.resetSceneTab("journey");
  assert.equal(planner.sceneJourney.value, "happy");
  route.value = "home";
  assert.equal(planner.pageScene.value, "offline");

  // Resetting state tab resets page and sections for active route.
  planner.resetSceneTab("state");
  assert.equal(planner.pageScene.value, "ready");
  assert.equal(planner.sectionScenes.value["summary-card"], "ready");
});

test("validateScenePlan enforces unknown keys, slot patterns, declared ids, and bounds", () => {
  const validRoutes = new Set(["home", "pay-confirm"]);
  assert.ok(
    validateScenePlan(
      {
        journeys: { checkout: "declined" },
        pages: { home: "loading" },
        sections: { home: { "summary-card": "maintenance" } },
      },
      mockPack,
      validRoutes,
    ).plan,
  );

  // Rejects unknown key
  assert.match(
    validateScenePlan({ journeys: {}, extra: {} }, mockPack, validRoutes).error,
    /Unknown conditions key/,
  );

  // Rejects unknown journey choice
  assert.match(
    validateScenePlan({ journeys: { checkout: "invented" } }, mockPack, validRoutes).error,
    /Unknown journey choice/,
  );

  // Rejects bad slot pattern
  assert.match(
    validateScenePlan({ sections: { home: { BAD_SLOT: "loading" } } }, mockPack, validRoutes).error,
    /Invalid section slot name/,
  );

  // Rejects >250 journey entries
  const huge = {};
  for (let i = 0; i < 251; i++) huge[`s${i}`] = "happy";
  assert.match(
    validateScenePlan({ journeys: huge }, mockPack, validRoutes).error,
    /exceed limit/,
  );
});
