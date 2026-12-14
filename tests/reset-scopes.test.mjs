import test from "node:test";
import assert from "node:assert/strict";
import { usePrototypeStudio } from "../src/platform/engine/usePrototypeStudio.ts";

function makeFixturePack() {
  let sessionDrafts = ["unsent-draft"];
  const Dummy = {};
  const pack = {
    id: "sample",
    name: "Sample",
    version: "1.0.0",
    designSystem: "starter",
    locales: [{ id: "en", label: "English", lang: "en" }],
    rootScreens: [{ id: "home", label: "Home", component: Dummy }],
    homeRoute: "home",
    domains: [
      {
        id: "main",
        label: "Main",
        description: "Main domain",
        entry: "step-1",
        sourceFeature: "main",
        routes: [
          { id: "step-1", title: "Step 1", component: Dummy },
          { id: "step-2", title: "Step 2", component: Dummy },
        ],
      },
    ],
    featureRoutes: [],
    featureEntries: [],
    entrySlots: ["home"],
    data: {
      presets: [
        { id: "standard", name: "Standard", description: "Default preset" },
        { id: "empty", name: "Empty", description: "Zero balance" },
      ],
      create: (presetId) => ({
        updatedAt: "2026-12-05T00:00:00Z",
        balance: presetId === "empty" ? 0 : 100,
        historyRecords: ["tx-1"],
        dismissedBanners: [],
      }),
      validate: (input) => ({ data: input }),
      clearInteractions: (d) => ({
        ...d,
        dismissedBanners: [],
      }),
      fields: [],
    },
    profile: {
      capabilities: [{ key: "verified", label: "Verified", kind: "flag" }],
      valueFields: ["balance"],
      presets: [
        { id: "default", name: "Default", capabilities: { verified: false } },
        { id: "verified", name: "Verified", capabilities: { verified: true } },
      ],
      defaultPreset: "default",
      apply: (d, p) => {
        d.verified = Boolean(p.capabilities.verified);
      },
    },
    scenarios: {
      journeyScope: (r) => `page:${r}`,
      journeyChoices: () => [
        { id: "happy", label: "Success" },
        { id: "failed", label: "Failed" },
      ],
      pageStates: () => [
        { id: "ready", label: "Ready" },
        { id: "offline", label: "Offline" },
      ],
      sectionSlots: () => [],
      pageData: () => ({ fields: [], capabilities: [] }),
      branches: {},
    },
    journeys: [],
    pageReferences: {
      registry: {
        version: 1,
        pages: [
          { id: "AAAA", entryCode: 1, route: "home", flow: "root", file: "home.vue" },
          { id: "BBBB", entryCode: 2, route: "step-1", flow: "main", file: "step1.vue" },
          { id: "CCCC", entryCode: 3, route: "step-2", flow: "main", file: "step2.vue" },
        ],
      },
      presetCodes: { standard: 0, empty: 1 },
      stateCodes: { ready: 0, offline: 1 },
      journeyCodes: { happy: 0, failed: 1 },
      presentationCodes: { normal: 0, confirm: 1 },
    },
    sessionState: {
      clear: () => {
        sessionDrafts = [];
      },
    },
    knowledge: ".md/products/sample",
  };

  const ds = {
    id: "starter",
    name: "Starter",
    version: "0.1.0",
    device: { safeTop: 44, safeBottom: 34, navHeight: 44, devices: [], defaultDevice: "standard" },
    chrome: { NavHeader: Dummy },
    presentation: {
      Sheet: Dummy,
      SheetActions: Dummy,
      ErrorPresentation: Dummy,
      FullscreenLoading: Dummy,
      Toast: Dummy,
    },
    icons: {},
    catalogNavigation: [],
    catalog: [],
    catalogSearch: [],
    knowledge: ".md/design-systems/starter",
  };

  return { pack, ds, getDrafts: () => sessionDrafts };
}

test("refreshPage, runFromStart, previousStep, and both clearCache scopes obey §7.6", () => {
  const { pack, ds, getDrafts } = makeFixturePack();
  const studio = usePrototypeStudio(pack, ds, { latencyMs: 0 });

  studio.applyProfile({ id: "verified", name: "Verified", capabilities: { verified: true } });
  studio.editPreviewData((d) => {
    d.balance = 250;
    d.historyRecords.push("tx-2");
    d.dismissedBanners.push("welcome");
  });
  studio.choosePage("offline", "step-1");
  studio.navigate("step-1");
  studio.publishPagePresentation("confirm", false);
  studio.navigate("step-2");

  // Refresh page: increments epoch & runRevision, keeps route, data, history, conditions, profile.
  const revBefore = studio.runRevision.value;
  const epochBefore = studio.requestEpoch.value;
  studio.refreshPage();
  assert.equal(studio.route.value, "step-2");
  assert.equal(studio.runRevision.value, revBefore + 1);
  assert.ok(studio.requestEpoch.value > epochBefore);
  assert.equal(studio.data.value.balance, 250);
  assert.equal(studio.scenePlan.value.pages["step-1"], "offline");

  // Previous step: restores step-1 and its presentation without undoing data.
  assert.equal(studio.canPreviousStep.value, true);
  assert.equal(studio.previousStep(), true);
  assert.equal(studio.route.value, "step-1");
  assert.equal(studio.pagePresentation.value, "confirm");
  assert.equal(studio.data.value.balance, 250);

  // Run from start: returns to startRoute while keeping data, conditions, profile.
  studio.runFromStart();
  assert.equal(studio.route.value, "home");
  assert.equal(studio.data.value.balance, 250);
  assert.equal(studio.profile.value?.capabilities.verified, true);
  assert.equal(studio.scenePlan.value.pages["step-1"], "offline");

  // Clear cache > interactions (default): clears activity & sessionState, keeps authored values, history & conditions.
  studio.navigate("step-1");
  studio.clearCache("interactions");
  assert.equal(studio.route.value, "home");
  assert.deepEqual(studio.data.value.dismissedBanners, []);
  assert.deepEqual(getDrafts(), []);
  assert.equal(studio.data.value.balance, 250);
  assert.deepEqual(studio.data.value.historyRecords, ["tx-1", "tx-2"]);
  assert.equal(studio.scenePlan.value.pages["step-1"], "offline");
  assert.equal(studio.previousRoute.value, null);

  // Clear cache > all: restores startingData + saved profile AND resets Journey/State switches to default.
  studio.chooseJourney("failed", "page:step-1");
  studio.clearCache("all");
  assert.equal(studio.data.value.balance, 100);
  assert.deepEqual(studio.data.value.historyRecords, ["tx-1"]);
  assert.equal(studio.data.value.verified, true);
  assert.equal(studio.scenePlan.value.pages["step-1"], undefined);
  assert.equal(studio.scenePlan.value.journeys["page:step-1"], undefined);
  assert.equal(studio.previousRoute.value, null);

  studio.dispose();
});
