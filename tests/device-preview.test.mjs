import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { computed, createSSRApp, defineComponent, h, nextTick, provide, ref } from "vue";
import { renderToString } from "vue/server-renderer";
import { createServer } from "vite";
import vue from "@vitejs/plugin-vue";
import { registerSheet } from "../src/platform/app/sheetStack.ts";
import {
  SCROLL_ANCHOR_ATTR,
  SCROLL_PINNED_END_ATTR,
  SCROLL_VIEWPORT_ATTR,
} from "../src/platform/app/AppBottomBar.ts";
import { useTabRouteMemory } from "../src/platform/device/useTabRouteMemory.ts";
import { useEdgeBackGesture } from "../src/platform/device/useEdgeBackGesture.ts";
import { useEndAnchoredScroll } from "../src/platform/device/useEndAnchoredScroll.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

function makeMockStudio(overrides = {}) {
  const route = ref("explore");
  const history = ref(["explore"]);
  const projectId = ref("a-b-booking");
  const originalOnly = ref(false);
  const platform = ref("ios");
  const surface = ref("app");
  const settingsStack = ref(["root"]);
  const returnedFromApp = ref(false);
  const keyboard = ref({ visible: false, insetHeight: 0, mode: "text" });
  const device = ref({ id: "iphone-16", label: "iPhone 16", w: 393, h: 852, radius: 47, safeTop: 59, safeBottom: 34 });
  const phoneScale = ref(1);
  const textSize = ref("m");
  const appearance = ref("light");
  const pageScene = ref("ready");
  const runRevision = ref(1);
  const appProcessRevision = ref(1);
  const toast = ref(null);
  const routes = ref([
    { id: "explore", title: "Explore", source: "master", isRoot: true },
    { id: "wishlists", title: "Wishlists", source: "master", isRoot: true },
    { id: "p.a-b-booking.explore-photo-first", title: "Explore", source: "project", isRoot: true, tab: "explore" },
  ]);

  const MockScreen = defineComponent({
    name: "MockScreen",
    render() {
      return h("div", { class: "mock-screen" }, "Mock Screen Body");
    },
  });
  const MockTabBar = defineComponent({
    name: "MockTabBar",
    props: ["items", "activeId"],
    render() {
      return h("nav", { class: "mock-tab-bar", "data-active": this.activeId }, "TabBar");
    },
  });
  const MockNavHeader = defineComponent({
    name: "MockNavHeader",
    props: ["title"],
    render() {
      return h("header", { class: "mock-nav-header" }, this.title);
    },
  });

  const navigateCalls = [];
  let backCalls = 0;

  const studio = {
    pack: {
      id: "demo",
      name: "Demo",
      homeRoute: "explore",
      rootScreens: [
        { id: "explore", label: "Explore", component: MockScreen },
        { id: "wishlists", label: "Wishlists", component: MockScreen },
      ],
      data: { fields: [] },
      scenarios: {
        pageJourney: () => ({ triggers: [], conditions: [], appTriggers: [] }),
        pageStates: () => [],
        pageData: () => ({ capabilities: [], fields: [] }),
        sheetPreviews: () => [],
        journeyScope: () => "global",
      },
    },
    designSystem: {
      id: "demo-ui",
      name: "Demo UI",
      device: { safeTop: 59, safeBottom: 34, navHeight: 44 },
      chrome: { TabBar: MockTabBar, NavHeader: MockNavHeader },
      presentation: {},
    },
    os: {
      platform,
      surface,
      settingsStack,
      returnedFromApp,
      keyboard,
      appProcessRevision,
      offline: ref(false),
      cameraInUse: ref(false),
      pendingPrompt: ref(null),
      activeBanner: ref(null),
      openApp: () => {
        surface.value = "app";
      },
      goHome: () => {
        surface.value = "home";
      },
      popSettingsRoute: () => false,
      checkPermission: () => "granted",
    },
    route,
    history,
    isRoot: computed(() => true),
    routeChrome: computed(() => ({})),
    routeTitle: computed(() => "Explore"),
    activeComponent: computed(() => MockScreen),
    masterScreen: computed(() => ({
      component: MockScreen,
      chrome: {},
      title: "Master Explore",
    })),
    allRoutes: routes,
    projectId,
    originalOnly,
    comparing: ref(false),
    compareShown: computed(() => false),
    device,
    phoneScale,
    textSize,
    appearance,
    locale: computed(() => ({ id: "en", label: "English", lang: "en" })),
    data: ref({}),
    pageScene,
    runRevision,
    toast,
    transitionName: ref("none"),
    pageOwnsHomeIndicator: computed(() => false),
    t: (v) => (typeof v === "string" ? v : v.en ?? ""),
    studioText: (v) => (typeof v === "string" ? v : v.en ?? ""),
    setPreviewViewport: () => {},
    navigate: (id) => {
      navigateCalls.push(id);
      route.value = id;
      return id;
    },
    back: () => {
      backCalls += 1;
      return true;
    },
    getNavigateCalls: () => navigateCalls,
    getBackCalls: () => backCalls,
    ...overrides,
  };
  return studio;
}

test("useTabRouteMemory binds active project A/B tab variant and clears on Flow A, Master, or project switch", async () => {
  const studio = makeMockStudio();
  const activeRoute = computed(() => studio.route.value);
  const { activeTabId, selectTab } = useTabRouteMemory(studio, activeRoute);

  // Enter Flow B (Photo-first) standing in for Explore
  studio.route.value = "p.a-b-booking.explore-photo-first";
  await nextTick();
  assert.equal(activeTabId.value, "explore");

  // Switch to Wishlists, then back to Explore -> must stay on Photo-first
  selectTab("wishlists");
  await nextTick();
  assert.equal(studio.route.value, "wishlists");

  selectTab("explore");
  await nextTick();
  assert.equal(studio.route.value, "p.a-b-booking.explore-photo-first");

  // Explicitly enter Flow A ("explore"), switch to Wishlists and back -> returns to Flow A
  studio.route.value = "explore";
  await nextTick();
  selectTab("wishlists");
  await nextTick();
  selectTab("explore");
  await nextTick();
  assert.equal(studio.route.value, "explore");

  // Re-enter Flow B, then switch to Master -> binding clears
  studio.route.value = "p.a-b-booking.explore-photo-first";
  await nextTick();
  studio.originalOnly.value = true;
  await nextTick();
  selectTab("explore");
  assert.equal(studio.route.value, "explore");
});

test("useEdgeBackGesture enforces iOS left-edge vs Android dual-edge and sheet/modal rules", () => {
  const studio = makeMockStudio();
  studio.history.value = ["explore", "listing-detail"];
  const chrome = ref({});
  const vpEl = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 393, height: 852 }),
  };
  const viewportRef = ref(vpEl);
  const gesture = useEdgeBackGesture(studio, viewportRef, computed(() => chrome.value));

  // iOS: blocks right edge, allows left edge
  assert.equal(gesture.tryStartEdgeBack({ button: 0, clientX: 385, clientY: 200 }), false);
  assert.equal(gesture.tryStartEdgeBack({ button: 0, clientX: 8, clientY: 200 }), true);
  // Drag < 85% -> cancels cleanly
  gesture.onEdgePointerMove({ clientX: 30 });
  assert.ok(gesture.edgeBack.value && gesture.edgeBack.value.progress < 0.85);
  gesture.onEdgePointerUp();
  assert.equal(studio.getBackCalls(), 0);

  // Drag >= 85% -> fires studio.back()
  assert.equal(gesture.tryStartEdgeBack({ button: 0, clientX: 8, clientY: 200 }), true);
  gesture.onEdgePointerMove({ clientX: 60 });
  assert.ok(gesture.edgeBack.value && gesture.edgeBack.value.progress >= 0.85);
  gesture.onEdgePointerUp();
  assert.equal(studio.getBackCalls(), 1);

  // iOS modal blocks edge-back
  chrome.value = { presentation: "modal" };
  assert.equal(gesture.canNavigateBack(), false);

  // Android: allows right edge and dismisses open sheet before calling studio.back()
  studio.os.platform.value = "android";
  chrome.value = {};
  let sheetDismissed = false;
  const sheetHandle = registerSheet({
    dismissible: true,
    close: () => {
      sheetDismissed = true;
    },
  });
  try {
    assert.equal(gesture.canNavigateBack(), true);
    assert.equal(gesture.tryStartEdgeBack({ button: 0, clientX: 385, clientY: 200 }), true);
    gesture.onEdgePointerMove({ clientX: 330 });
    gesture.onEdgePointerUp();
    assert.equal(sheetDismissed, true);
    assert.equal(studio.getBackCalls(), 1, "sheet dismiss must consume back before studio.back()");
  } finally {
    sheetHandle.remove();
  }
});

test("useEndAnchoredScroll pins chat threads to bottom, respects user scroll-up, and re-pins on submit", () => {
  const attrs = new Map();
  const fakeViewport = {
    scrollTop: 0,
    scrollHeight: 1200,
    clientHeight: 400,
    querySelector: (sel) => (sel.includes(SCROLL_ANCHOR_ATTR) ? {} : null),
    setAttribute: (k, v) => attrs.set(k, v),
    removeAttribute: (k) => attrs.delete(k),
  };
  const vpRef = computed(() => fakeViewport);
  const anchor = useEndAnchoredScroll(vpRef);

  anchor.anchorViewportToEnd(fakeViewport);
  assert.equal(fakeViewport.scrollTop, 1200);
  assert.equal(attrs.get(SCROLL_PINNED_END_ATTR), "true");
  assert.equal(anchor.isPinnedToEnd(), true);

  // Simulate user scrolling up well past 24px threshold (after programmatic window)
  const realNow = performance.now;
  performance.now = () => realNow.call(performance) + 200;
  try {
    fakeViewport.scrollTop = 100;
    anchor.handleViewportScroll(fakeViewport);
    assert.equal(anchor.isPinnedToEnd(), false);
    assert.equal(attrs.has(SCROLL_PINNED_END_ATTR), false);
  } finally {
    performance.now = realNow;
  }

  // Submitting a form inside the screen re-pins to bottom
  anchor.onScreenFormSubmit({
    currentTarget: {
      querySelector: (sel) => (sel.includes(SCROLL_VIEWPORT_ATTR) ? fakeViewport : null),
    },
  });
  assert.equal(fakeViewport.scrollTop, 1200);
  assert.equal(anchor.isPinnedToEnd(), true);
  anchor.dispose();
});

test("FollowingPhone, DevicePreview, and JourneyStateConsole render cleanly in Vue SSR with the real engine", async () => {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-vue-ssr-"));
  const server = await createServer({
    root,
    configFile: false,
    cacheDir,
    plugins: [vue()],
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: "custom",
    logLevel: "silent",
  });

  try {
    const FollowingPhone = (await server.ssrLoadModule("/src/platform/device/FollowingPhone.vue")).default;
    const DevicePreview = (await server.ssrLoadModule("/src/platform/device/DevicePreview.vue")).default;
    const JourneyStateConsole = (await server.ssrLoadModule("/src/studio/components/JourneyStateConsole.vue")).default;
    const { StudioKey: SsrStudioKey } = await server.ssrLoadModule("/src/platform/app/context.ts");
    const { usePrototypeStudio } = await server.ssrLoadModule("/src/platform/engine/usePrototypeStudio.ts");
    const farnestPack = (await server.ssrLoadModule("/samples/farnest/app/pack.ts")).default;
    const farnestDs = (await server.ssrLoadModule("/samples/farnest/design-system/adapter.ts")).default;

    const studio = usePrototypeStudio(farnestPack, farnestDs, { syncHash: false });
    try {
      const renderWithStudio = (Component, props = {}) =>
        renderToString(
          createSSRApp({
            setup() {
              provide(SsrStudioKey, studio);
              return () => h(Component, props);
            },
          }),
        );

      // 1. FollowingPhone normal render shows real Farnest Explore screen and TabBar
      const followingHtml = await renderWithStudio(FollowingPhone);
      assert.match(followingHtml, /Where are you headed\?/);
      assert.match(followingHtml, /Farnest navigation/);

      // 2. FollowingPhone with empty=true shows plain white empty phone with zero page content or TabBar
      const emptyHtml = await renderWithStudio(FollowingPhone, { empty: true });
      assert.doesNotMatch(emptyHtml, /Where are you headed\?/);
      assert.doesNotMatch(emptyHtml, /Farnest navigation/);
      assert.match(emptyHtml, /background:\s*#ffffff|background:#fff/i);

      // 3. DevicePreview renders real Farnest Explore + TabBar on root, and hides TabBar when keyboard opens
      const phoneHtml = await renderWithStudio(DevicePreview);
      assert.match(phoneHtml, /Where are you headed\?/);
      assert.match(phoneHtml, /Farnest navigation/);

      studio.os.openKeyboard("text");
      const phoneKbHtml = await renderWithStudio(DevicePreview);
      assert.doesNotMatch(phoneKbHtml, /Farnest navigation/);
      studio.os.closeKeyboard();

      // 4. JourneyStateConsole renders cleanly without removed jump buttons
      studio.navigate("wishlists", false);
      const consoleHtml = await renderWithStudio(JourneyStateConsole);
      assert.match(consoleHtml, /Journey/);
      assert.doesNotMatch(consoleHtml, /Open 2 State/);
      assert.doesNotMatch(consoleHtml, /Open 3 Data/);
    } finally {
      studio.dispose();
    }
  } finally {
    await server.close();
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
});
