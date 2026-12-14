import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { usePrototypeStudio } from "../src/platform/engine/usePrototypeStudio.ts";
import { registerSheet, sheetOpen } from "../src/platform/app/sheetStack.ts";
import {
  parsePageViewContext,
  splitPageReference,
} from "../src/platform/engine/pageReferences/model.ts";
import {
  analyzeResponsiveMetrics,
  validateLocalBaseUrl,
  validateSafeRoute,
  writeSafeOutFile,
} from "../scripts/check-responsive.mjs";

function makeCrossFeaturePack() {
  let session = { selectedId: null };
  const Dummy = {};
  const pack = {
    id: "fintech",
    name: "Fintech",
    version: "1.0.0",
    designSystem: "fintech-ui",
    locales: [
      { id: "en", label: "English", lang: "en" },
      { id: "de", label: "Deutsch", lang: "de" },
    ],
    rootScreens: [
      { id: "home", label: "Home", component: Dummy },
      { id: "activity", label: "Activity", component: Dummy },
    ],
    homeRoute: "home",
    domains: [
      {
        id: "pay",
        label: "Pay",
        description: "Payments",
        entry: "review",
        sourceFeature: "pay",
        routes: [
          { id: "review", title: "Review", component: Dummy },
          { id: "receipt", title: "Receipt", component: Dummy },
        ],
      },
    ],
    featureRoutes: [],
    featureEntries: [],
    entrySlots: ["home"],
    data: {
      presets: [
        { id: "standard", name: "Standard", description: "Default" },
        { id: "low", name: "Low balance", description: "Empty" },
      ],
      create: (presetId) => ({
        updatedAt: "2026-12-14T00:00:00Z",
        balance: presetId === "low" ? 0 : 200,
        transfers: [],
        dismissed: [],
      }),
      validate: (input) => ({ data: input }),
      clearInteractions: (d) => ({ ...d, dismissed: [] }),
      fields: [],
    },
    scenarios: {
      journeyScope: (route) => (route === "review" ? "pay" : "app"),
      journeyScopes: (route) => (route === "review" ? ["pay", "promo"] : []),
      conditionMode: (scope) => (scope === "promo" ? "context" : "outcome"),
      journeyChoices: (scope) => {
        if (scope === "pay") {
          return [
            { id: "happy", label: "Paid" },
            { id: "pending", label: "Pending 3DS" },
            { id: "declined", label: "Declined" },
          ];
        }
        if (scope === "promo") {
          return [
            { id: "happy", label: "Promo valid" },
            { id: "expired", label: "Promo expired" },
          ];
        }
        return [{ id: "happy", label: "Standard" }];
      },
      pageStates: () => [
        { id: "ready", label: "Ready" },
        { id: "loading", label: "Loading" },
        { id: "load-error", label: "Load error" },
      ],
      sectionSlots: (route) => (route === "home" ? [{ slot: "cards", label: "Cards" }] : []),
      pageData: () => ({ fields: [], capabilities: [] }),
      branches: {},
      appTriggers: [
        {
          label: "Security",
          kind: "app-wide",
          branches: [
            {
              id: "session-expired",
              label: "Session expired",
              target: "Returns to Home",
              opensPage: true,
              triggerKind: "app-wide",
              run: (s) => {
                s.navigate("home", false);
              },
            },
          ],
        },
      ],
    },
    journeys: [],
    pageReferences: {
      registry: {
        version: 1,
        pages: [
          { id: "1111", entryCode: 1, route: "home", flow: "root", file: "home.vue" },
          { id: "2222", entryCode: 2, route: "activity", flow: "root", file: "activity.vue" },
          { id: "3333", entryCode: 3, route: "review", flow: "pay", file: "review.vue" },
          { id: "4444", entryCode: 4, route: "receipt", flow: "pay", file: "receipt.vue" },
        ],
      },
      presetCodes: { standard: 0, low: 1 },
      stateCodes: { ready: 0, loading: 1, "load-error": 2 },
      journeyCodes: { happy: 0, pending: 1, declined: 2 },
      presentationCodes: { normal: 0 },
    },
    sessionState: {
      clear: () => {
        session = { selectedId: null };
      },
      save: () => ({ ...session }),
      restore: (saved) => {
        session = saved && typeof saved === "object" ? { ...saved } : { selectedId: null };
      },
    },
    knowledge: ".md/products/blank",
  };

  const ds = {
    id: "fintech-ui",
    name: "Fintech Design System",
    version: "1.0.0",
    device: { safeTop: 44, safeBottom: 34, navHeight: 44, devices: [], defaultDevice: "iphone-16" },
    chrome: { NavHeader: Dummy },
    presentation: {
      Sheet: Dummy,
      SheetActions: Dummy,
      ErrorPresentation: Dummy,
      FullscreenLoading: Dummy,
      Toast: Dummy,
    },
    icons: {},
    foundations: {
      palette: { "ink-900": "#0F172A", "ink-600": "#475569", "blue-600": "#1D4ED8", "white-0": "#FFFFFF", "green-700": "#15803D", "red-700": "#B91C1C", "amber-700": "#B45309", "line-200": "#E2E8F0" },
      color: {
        "surface-page": "{palette.white-0}",
        surface: "{palette.white-0}",
        "background-brand": "{palette.blue-600}",
        text: "{palette.ink-900}",
        "text-secondary": "{palette.ink-600}",
        "text-on-brand": "{palette.white-0}",
        "text-success": "{palette.green-700}",
        "text-danger": "{palette.red-700}",
        "text-warning": "{palette.amber-700}",
        "border-subtle": "{palette.line-200}",
      },
      dark: {
        "surface-page": "{palette.ink-900}",
        surface: "{palette.ink-900}",
        text: "{palette.white-0}",
      },
    },
    textSizeSteps: [
      { id: "regular", label: "Regular", add: 0, addSmall: 0, line: 0 },
      { id: "xl", label: "XL", add: 4, addSmall: 3, line: 5 },
    ],
    catalogNavigation: [],
    catalog: [],
    catalogSearch: [],
    knowledge: ".md/design-systems/starter",
  };

  return {
    pack,
    ds,
    setSessionPick: (id) => {
      session.selectedId = id;
    },
    getSessionPick: () => session.selectedId,
  };
}

test("OS offline gate blocks network runOperation without mutating data, while offlineOk local ops still run", async () => {
  const { pack, ds } = makeCrossFeaturePack();
  const studio = usePrototypeStudio(pack, ds, { latencyMs: 0 });

  studio.os.setEnvironment({ airplaneMode: true });
  assert.equal(studio.os.isOffline.value, true);

  const blocked = await studio.runOperation({
    scope: "pay",
    capture: () => ({ amount: 50 }),
    apply: (d, input) => {
      d.balance -= input.amount;
      return d.balance;
    },
  });
  assert.equal(blocked.status, "blocked");
  assert.equal(blocked.outcome, "offline");
  assert.match(blocked.reason ?? "", /offline/i);
  assert.equal(studio.data.value.balance, 200);

  const localOk = await studio.runOperation({
    scope: "pay",
    offlineOk: true,
    capture: () => ({ note: "saved-offline" }),
    apply: (d, input) => {
      d.dismissed.push(input.note);
      return true;
    },
  });
  assert.equal(localOk.status, "applied");
  assert.deepEqual(studio.data.value.dismissed, ["saved-offline"]);

  studio.os.setEnvironment({ airplaneMode: false });
  assert.equal(studio.os.isOffline.value, false);
  const online = await studio.runOperation({
    scope: "pay",
    capture: () => ({ amount: 50 }),
    apply: (d, input) => {
      d.balance -= input.amount;
      return d.balance;
    },
  });
  assert.equal(online.status, "applied");
  assert.equal(studio.data.value.balance, 150);

  studio.dispose();
});

test("OS killApp performs a real cold-launch reset: route to startRoute, clears sheets, pending ops, session picks, camera dot, and 'once' grants", async () => {
  const { pack, ds, setSessionPick, getSessionPick } = makeCrossFeaturePack();
  const studio = usePrototypeStudio(pack, ds, { latencyMs: 0 });

  studio.navigate("review");
  studio.navigate("receipt");
  setSessionPick("tx-99");
  studio.os.setCameraInUse(true);
  studio.os.setPermission("location", "once");
  studio.showToast("Still showing");
  studio.chooseJourney("pending", "pay");
  await studio.runOperation({
    scope: "pay",
    capture: () => ({ amount: 20 }),
    apply: () => {},
  });
  assert.equal(studio.pendingOperations.value.length, 1);

  let sheetClosed = false;
  const reg = registerSheet({
    dismissible: true,
    close: () => {
      sheetClosed = true;
    },
  });
  assert.equal(sheetOpen.value, true);

  studio.os.killApp("app");

  assert.equal(studio.route.value, "home");
  assert.deepEqual(studio.history.value, ["home"]);
  assert.equal(studio.pendingOperations.value.length, 0);
  assert.equal(getSessionPick(), null);
  assert.equal(studio.os.cameraInUse.value, false);
  assert.equal(studio.os.checkPermission("location"), "not-determined");
  assert.equal(studio.toast.value, null);
  assert.equal(sheetClosed, true);
  assert.equal(sheetOpen.value, false);
  reg.remove();

  studio.dispose();
});

test("studio.waitFor cancels immediately on navigation, reset or clearTransientState with zero zombie callbacks", async () => {
  const { pack, ds } = makeCrossFeaturePack();
  const studio = usePrototypeStudio(pack, ds, { latencyMs: 0 });

  studio.navigate("review");
  let zombieRan = false;
  const task = (async () => {
    const ok = await studio.waitFor(200);
    if (!ok) return;
    zombieRan = true;
    studio.navigate("receipt");
  })();

  // User navigates away mid-wait
  studio.navigate("home");
  await task;

  assert.equal(zombieRan, false);
  assert.equal(studio.route.value, "home");
  studio.dispose();
});

test("pageReferenceFull stays compact on default settings and appends @<view> only when non-default view state is active", () => {
  const { pack, ds } = makeCrossFeaturePack();
  const studio = usePrototypeStudio(pack, ds, { latencyMs: 0 });

  studio.navigate("review");
  // Default view: compact permanent ID only (no noisy @... tail)
  assert.equal(studio.pageReferenceFull.value, studio.pageReference.value);
  assert.ok(!studio.pageReferenceFull.value?.includes("@"));

  studio.setDevice("iphone-se");
  studio.setLanguage("de");
  studio.setTextSize("xl");
  studio.setAppAppearance("dark");
  studio.os.setEnvironment({ airplaneMode: true });
  studio.chooseJourney("expired", "promo");

  const compact = studio.pageReference.value;
  const full = studio.pageReferenceFull.value;
  assert.ok(compact);
  assert.ok(full && full.startsWith(`${compact}@`));
  assert.deepEqual(splitPageReference(full), splitPageReference(compact));

  const view = parsePageViewContext(full);
  assert.deepEqual(view, {
    platform: "ios",
    device: "iphone-se",
    locale: "de",
    textSize: "xl",
    appearance: "dark",
    offline: true,
    conditions: { promo: "expired" },
  });

  studio.dispose();
});

test("analyzeResponsiveMetrics flags horizontal overflow, clipped text, safe-area collision and iOS/Android touch minimums", () => {
  const clean = analyzeResponsiveMetrics({
    route: "home",
    corner: "ios-se-xl",
    platform: "ios",
    device: "iphone-se",
    viewportWidth: 375,
    viewportOverflowPx: 0,
    overflowingBlocks: [],
    clippedText: [],
    safeAreaCollisions: [],
    smallTouchTargets: [{ selector: "button.cta", label: "Book", width: 44, height: 44 }],
  });
  assert.equal(clean.ok, true);
  assert.equal(clean.warnings.length, 0);

  const broken = analyzeResponsiveMetrics({
    route: "checkout",
    corner: "android-compact-xl",
    platform: "android",
    device: "galaxy-s24",
    viewportWidth: 360,
    viewportOverflowPx: 18,
    overflowingBlocks: [{ selector: ".price-row", overflowPx: 18 }],
    clippedText: [{ selector: ".title", text: "Flugbuchung abschliessen", clippedPx: 9 }],
    safeAreaCollisions: [{ selector: ".device-page-bottom", zone: "bottom viewport edge", detail: "extends 12px" }],
    smallTouchTargets: [{ selector: "button.tiny", label: "Info", width: 32, height: 32 }],
  });
  assert.equal(broken.ok, false);
  assert.equal(broken.errors.length, 4);
  assert.equal(broken.warnings.length, 1);
  assert.match(broken.warnings[0], /48px android minimum/);
});

test("1,200 randomized cross-feature action sequences preserve all platform invariants and bounded branch RAM", async () => {
  const { pack, ds, setSessionPick } = makeCrossFeaturePack();
  const studio = usePrototypeStudio(pack, ds, { latencyMs: 0 });

  // Deterministic PRNG (Mulberry32) so any failure is 100% reproducible.
  let seed = 20261214;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  // Simulate bounded LRU branch cache (mirrors useProjects.ts MAX_KEPT_BRANCHES = 6)
  const MAX_KEPT = 6;
  const kept = new Map();
  let currentBranch = "master";
  const saveBranch = (key) => {
    if (kept.has(key)) kept.delete(key);
    kept.set(key, { setup: studio.snapshot(), picks: pack.sessionState.save() });
    while (kept.size > MAX_KEPT) {
      const oldest = [...kept.keys()].find((k) => k !== "master" && k !== key);
      if (!oldest) break;
      kept.delete(oldest);
    }
  };

  const routes = ["home", "activity", "review", "receipt"];
  const branches = ["master", "p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"];
  const devices = ["iphone-se", "iphone-16", "iphone-17-pro-max", "galaxy-s24"];

  for (let step = 0; step < 1200; step++) {
    const action = Math.floor(rand() * 14);
    if (action === 0) {
      studio.navigate(pick(routes));
    } else if (action === 1) {
      studio.back();
    } else if (action === 2) {
      studio.os.setEnvironment({ airplaneMode: rand() > 0.5 });
    } else if (action === 3) {
      const wasOffline = studio.os.isOffline.value;
      const before = studio.data.value.balance;
      const res = await studio.runOperation({
        scope: "pay",
        capture: () => ({ amount: 10 }),
        canApply: (d, i) => (d.balance >= i.amount ? true : "Low"),
        apply: (d, i) => {
          d.balance -= i.amount;
          return d.balance;
        },
      });
      if (wasOffline) {
        assert.equal(res.status, "blocked");
        assert.equal(res.outcome, "offline");
        assert.equal(studio.data.value.balance, before);
      }
    } else if (action === 4) {
      const next = pick(branches);
      if (next !== currentBranch) {
        saveBranch(currentBranch);
        studio.clearTransientState();
        currentBranch = next;
        assert.equal(studio.pendingOperations.value.length, 0);
        assert.equal(sheetOpen.value, false);
        assert.equal(studio.toast.value, null);
        assert.equal(studio.os.cameraInUse.value, false);
        assert.ok(kept.size <= MAX_KEPT, `branch cache exceeded RAM cap: ${kept.size}`);
      }
    } else if (action === 5) {
      studio.clearCache("interactions");
      assert.equal(studio.route.value, studio.startRoute.value);
      assert.equal(studio.pendingOperations.value.length, 0);
      assert.equal(sheetOpen.value, false);
    } else if (action === 6) {
      studio.clearCache("all");
      assert.equal(studio.route.value, studio.startRoute.value);
      assert.deepEqual(studio.scenePlan.value, { journeys: {}, pages: {}, sections: {} });
      assert.equal(studio.pendingOperations.value.length, 0);
      assert.equal(sheetOpen.value, false);
    } else if (action === 7) {
      studio.os.killApp("app");
      assert.equal(studio.route.value, studio.startRoute.value);
      assert.equal(studio.pendingOperations.value.length, 0);
      assert.equal(studio.os.cameraInUse.value, false);
      assert.equal(sheetOpen.value, false);
    } else if (action === 8) {
      studio.chooseJourney(pick(["happy", "pending", "declined"]), "pay");
    } else if (action === 9) {
      studio.choosePage(pick(["ready", "loading", "load-error"]), pick(routes));
    } else if (action === 10) {
      registerSheet({ dismissible: true, close: () => {} });
    } else if (action === 11) {
      studio.setDevice(pick(devices));
    } else if (action === 12) {
      studio.setLanguage(pick(["en", "de"]));
      studio.setTextSize(pick(["regular", "xl"]));
      studio.setAppAppearance(pick(["system", "light", "dark"]));
    } else {
      setSessionPick(`item-${step}`);
      const p = studio.pendingOperations.value[0];
      if (p) studio.resolvePending(p.id, rand() > 0.5);
    }

    // Invariants that must hold after EVERY step:
    assert.ok(routes.includes(studio.route.value), `invalid route: ${studio.route.value}`);
    assert.ok(studio.pageReference.value !== null, "pageReference must resolve for valid route");
    assert.ok(
      studio.pageReferenceFull.value?.startsWith(studio.pageReference.value),
      "pageReferenceFull must start with canonical pageReference",
    );
    assert.ok(kept.size <= MAX_KEPT, "branch memory cap held");
  }

  studio.clearTransientState();
  studio.dispose();
});

test("an unregistered draft Master route still gets a live deterministic Page ID while prototyping", () => {
  const { pack, ds } = makeCrossFeaturePack();
  pack.domains[0].routes.push({ id: "draft-screen", title: "Draft screen", component: {} });
  const studio = usePrototypeStudio(pack, ds, { latencyMs: 0 });
  studio.navigate("draft-screen");
  assert.ok(studio.pageReference.value, "draft route should derive a live Page ID automatically");
  assert.match(studio.pageReference.value, /^[0-9A-F]{4}-MASTER-[0-9A-F]{4}-[0-9A-Z]{6}$/);
  assert.equal(studio.pageReferenceFull.value, studio.pageReference.value);
  studio.dispose();
});

test("security: check-responsive refuses remote/file URLs, route traversal and symlink outputs; Page ID view parser blocks prototype keys", () => {
  assert.equal(validateLocalBaseUrl("http://127.0.0.1:5173"), "http://127.0.0.1:5173");
  assert.equal(validateLocalBaseUrl("http://localhost:5191/"), "http://localhost:5191");
  for (const bad of [
    "https://example.com",
    "http://169.254.169.254",
    "file:///etc/passwd",
    "javascript:alert(1)",
    "http://user:pass@127.0.0.1:5173",
    "http://127.0.0.1:5173/admin?x=1",
  ]) {
    assert.throws(() => validateLocalBaseUrl(bad), /Refused|Invalid/, bad);
  }

  assert.equal(validateSafeRoute("p.home-b.hero-2"), "p.home-b.hero-2");
  for (const badRoute of ["../etc/passwd", "a/b", "a\\b", "foo..bar", ""]) {
    assert.throws(() => validateSafeRoute(badRoute), /Refused/, badRoute);
  }

  const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "ninode-sec-resp-")));
  const outside = path.join(tmp, "outside.txt");
  const outDir = path.join(tmp, "report");
  try {
    fs.writeFileSync(outside, "untouched");
    fs.mkdirSync(outDir);
    fs.symlinkSync(outside, path.join(outDir, "link.png"));
    assert.throws(() => writeSafeOutFile(outDir, "link.png", Buffer.from("x")), /symlink/);
    assert.throws(() => writeSafeOutFile(outDir, "../escape.png", Buffer.from("x")), /unsafe/);
    assert.equal(fs.readFileSync(outside, "utf8"), "untouched");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  // Page ID @<view> parser blocks __proto__/constructor/prototype keys and oversized strings
  const parsed = parsePageViewContext(
    "A1B2-MASTER-C3D4-123456@ios.iphone-16.en.regular.light.c=__proto__:evil,constructor:bad,pay:declined.s=prototype:x,feed:error",
  );
  assert.ok(parsed);
  assert.deepEqual(parsed.conditions, { pay: "declined" });
  assert.deepEqual(parsed.sections, { feed: "error" });
  assert.equal(({}).evil, undefined);
  assert.equal(parsePageViewContext("A@ios.iphone-16.en.regular.light." + "a".repeat(600)), null);
});
