import test from "node:test";
import assert from "node:assert/strict";
import { createStudioRouter } from "../src/platform/engine/navigation/router.ts";
import { createReturnBoundary } from "../src/platform/engine/navigation/returnBoundary.ts";
import { createCheckpointTrail } from "../src/platform/engine/navigation/checkpoints.ts";

test("router falls back to homeRoute on unknown route and manages history", () => {
  const routes = new Set(["home", "list", "detail", "flow-a", "flow-b"]);
  const router = createStudioRouter({
    homeRoute: "home",
    hasRoute: (r) => routes.has(r),
  });

  assert.equal(router.route.value, "home");
  assert.deepEqual(router.history.value, ["home"]);

  assert.equal(router.navigate("unknown-page"), "home");
  assert.equal(router.navigate("list"), "list");
  assert.equal(router.previousRoute.value, "home");
  assert.equal(router.transitionName.value, "push");

  assert.equal(router.navigate("detail"), "detail");
  assert.deepEqual(router.history.value, ["home", "list", "detail"]);

  assert.equal(router.back(), true);
  assert.equal(router.route.value, "list");
  assert.equal(router.transitionName.value, "pop");

  assert.equal(router.back(), true);
  assert.equal(router.route.value, "home");
  assert.equal(router.back(), false);
  router.dispose();

  // A screen opened on its own still leads back to home.
  const direct = createStudioRouter({ homeRoute: "home", hasRoute: (r) => routes.has(r), initialRoute: "detail" });
  assert.deepEqual(direct.history.value, ["detail"]);
  assert.equal(direct.back(), true);
  assert.equal(direct.route.value, "home");
  assert.equal(direct.back(), false);
  direct.dispose();
});

test("closeTo restores captured caller and discards completed child steps without calling back repeatedly", () => {
  const routes = new Set(["home", "list", "flow-1", "flow-2", "flow-3"]);
  let navigations = 0;
  const router = createStudioRouter({
    homeRoute: "home",
    hasRoute: (r) => routes.has(r),
    onNavigate: () => {
      navigations += 1;
    },
  });
  const boundary = createReturnBoundary(router, "home");

  router.navigate("list");
  boundary.captureReturn("checkout");
  router.navigate("flow-1");
  router.markCompleted("flow-1");
  router.navigate("flow-2");
  router.markCompleted("flow-2");
  router.navigate("flow-3");

  const beforeClose = navigations;
  const landed = boundary.closeTo("checkout");
  assert.equal(landed, "list");
  assert.deepEqual(router.history.value, ["home", "list"]);
  // Exactly one direct restoration, not three back steps.
  assert.equal(navigations - beforeClose, 1);
  // Completed steps remain marked so returning later never replays them.
  assert.equal(router.isCompleted("flow-1"), true);
  assert.equal(router.isCompleted("flow-2"), true);
  router.dispose();
});

test("checkpoints record navigation and presentation and pop in LIFO order", () => {
  const trail = createCheckpointTrail();
  assert.equal(trail.canPreviousStep.value, false);
  trail.record({ route: "home", history: ["home"], previousRoute: null, presentation: "normal" });
  trail.record({
    route: "list",
    history: ["home", "list"],
    previousRoute: "home",
    presentation: "confirm-sheet",
  });
  assert.equal(trail.canPreviousStep.value, true);

  const firstPop = trail.pop();
  assert.equal(firstPop?.route, "list");
  assert.equal(firstPop?.presentation, "confirm-sheet");

  const secondPop = trail.pop();
  assert.equal(secondPop?.route, "home");
  assert.equal(trail.canPreviousStep.value, false);
});

test("an address naming a route that is added later opens it once the route exists", () => {
  const saved = globalThis.window;
  // The least of a browser the router touches: an address, a history and a listener.
  globalThis.window = {
    location: { hash: "#/p.branch.hello", href: "http://localhost/#/p.branch.hello" },
    history: { state: null, pushState() {}, replaceState() {} },
    addEventListener() {},
    removeEventListener() {},
  };
  try {
    const routes = new Set(["home", "list"]);
    const router = createStudioRouter({ homeRoute: "home", hasRoute: (r) => routes.has(r), syncHash: true });
    // A project's page is not known yet when the address is first read.
    assert.equal(router.route.value, "home");
    router.syncFromHash();
    assert.equal(router.route.value, "home");

    routes.add("p.branch.hello");
    router.syncFromHash();
    assert.equal(router.route.value, "p.branch.hello");
    assert.deepEqual(router.history.value, ["p.branch.hello"]);
    assert.equal(router.transitionName.value, "none");

    // Reading the address again changes nothing once it matches the screen.
    router.navigate("list");
    globalThis.window.location.hash = "#/list";
    router.syncFromHash();
    assert.equal(router.route.value, "list");
    router.dispose();
  } finally {
    globalThis.window = saved;
  }
});

test("hashchange delegates through onHashNavigate so direct #/route jumps obey the one-arrival rule", () => {
  const saved = globalThis.window;
  const listeners = new Map();
  globalThis.window = {
    location: { hash: "#/book", href: "http://localhost/#/book" },
    history: { state: null, pushState() {}, replaceState() {} },
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    removeEventListener(type) {
      listeners.delete(type);
    },
  };
  try {
    const routes = new Set(["book", "confirm-booking"]);
    let arrivedWith = null;
    const router = createStudioRouter({
      homeRoute: "book",
      hasRoute: (r) => routes.has(r),
      syncHash: true,
      onHashNavigate: (target) => {
        arrivedWith = target;
        router.navigate(target, true);
      },
    });
    assert.equal(router.route.value, "book");

    globalThis.window.location.hash = "#/confirm-booking";
    listeners.get("hashchange")?.();
    assert.equal(arrivedWith, "confirm-booking");
    assert.equal(router.route.value, "confirm-booking");
    router.dispose();
  } finally {
    globalThis.window = saved;
  }
});
