import test from "node:test";
import assert from "node:assert/strict";
import { createPackRouteRegistry } from "../src/platform/engine/packs.ts";

const Page = { name: "Page" };
const pack = {
  rootScreens: [{ id: "explore", label: { en: "Explore" }, component: Page, chrome: { stickyHeader: true } }],
  domains: [],
  featureRoutes: [],
};

test("a project page standing in for a tab is a top-level screen with that tab's chrome; a manifest can update it", () => {
  const routes = createPackRouteRegistry(pack);

  // Registered at start from the file alone: a pushed page.
  assert.equal(routes.registerProjectRoute({ id: "p.x.explore-b", title: "Explore B", component: Page }), true);
  assert.equal(routes.isRootRoute("p.x.explore-b"), false);

  // The project's manifest names the tab: it becomes a stand-in for Explore.
  assert.equal(routes.registerProjectRoute({ id: "p.x.explore-b", title: "Explore", component: Page, tab: "explore" }), true);
  const b = routes.getRoute("p.x.explore-b");
  assert.equal(b.isRoot, true);
  assert.equal(b.tab, "explore");
  assert.deepEqual(b.chrome, { stickyHeader: true });

  // Same again changes nothing; a project page never replaces a Master route; an unknown tab is ignored.
  assert.equal(routes.registerProjectRoute({ id: "p.x.explore-b", title: "Explore", component: Page, tab: "explore" }), false);
  assert.equal(routes.registerProjectRoute({ id: "explore", title: "Mine", component: Page }), false);
  routes.registerProjectRoute({ id: "p.x.other", title: "Other", component: Page, tab: "nope" });
  assert.equal(routes.isRootRoute("p.x.other"), false);
});
