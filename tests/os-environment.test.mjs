import test from "node:test";
import assert from "node:assert/strict";
import { createOsController } from "../src/platform/os/os.ts";
import { DEFAULT_DEVICES, DEFAULT_DEVICE_BY_PLATFORM } from "../src/platform/app/devices.ts";
import { usePrototypeStudio } from "../src/platform/engine/usePrototypeStudio.ts";

test("iOS permission lifecycle: never-asked first prompt -> 1st reject permanently blocks future prompts", async () => {
  const os = createOsController("test-ios-perm", "Mero");
  os.setPlatform("ios");
  os.resetPermissions();

  const initial = os.getPermissionState("camera");
  assert.equal(initial.status, "not-determined");
  assert.equal(initial.isNeverAsked, true);
  assert.equal(initial.canAskAgain, true);
  assert.equal(initial.shouldShowRationale, false);
  assert.equal(initial.isBlocked, false);

  const p1 = os.requestPermission("camera", { reason: "Scan photo ID" });
  assert.ok(os.activePrompt.value);
  assert.equal(os.activePrompt.value.isFirstPrompt, true);
  assert.equal(os.activePrompt.value.isSecondPrompt, false);
  os.resolvePrompt("deny");
  assert.equal(await p1, "permanently-denied");

  const afterDeny = os.getPermissionState("camera");
  assert.equal(afterDeny.isNeverAsked, false);
  assert.equal(afterDeny.canAskAgain, false);
  assert.equal(afterDeny.isBlocked, true);
  assert.equal(await os.requestPermission("camera"), "permanently-denied");
  assert.equal(os.activePrompt.value, null);

  os.dispose();
});

test("Android permission lifecycle: never-asked -> 1st reject enters rationale & allows 2nd prompt -> 2nd reject permanently blocks", async () => {
  const os = createOsController("test-android-perm", "Mero");
  os.setPlatform("android");
  os.resetPermissions();

  assert.equal(os.getPermissionState("camera").isNeverAsked, true);
  assert.equal(os.getPermissionState("camera").shouldShowRationale, false);

  const p1 = os.requestPermission("camera");
  assert.equal(os.activePrompt.value?.isFirstPrompt, true);
  os.resolvePrompt("deny");
  assert.equal(await p1, "denied-once");

  const afterFirst = os.getPermissionState("camera");
  assert.equal(afterFirst.status, "denied-once");
  assert.equal(afterFirst.shouldShowRationale, true);
  assert.equal(afterFirst.canAskAgain, true);
  assert.equal(afterFirst.isBlocked, false);

  const p2 = os.requestPermission("camera");
  assert.ok(os.activePrompt.value);
  assert.equal(os.activePrompt.value.isSecondPrompt, true);
  os.resolvePrompt("deny");
  assert.equal(await p2, "permanently-denied");

  const afterSecond = os.getPermissionState("camera");
  assert.equal(afterSecond.isBlocked, true);
  assert.equal(await os.requestPermission("camera"), "permanently-denied");
  assert.equal(os.activePrompt.value, null);

  os.dispose();
});

test("Task Switcher, swipe-to-kill resets Allow Once & increments process revision, and Settings navigation stack", async () => {
  const os = createOsController("test-os-tasks", "Mero");
  os.setPlatform("ios");
  os.resetPermissions();

  // Grant location "Allow Once"
  const loc = os.requestPermission("location");
  os.resolvePrompt("once");
  assert.equal(await loc, "once");
  assert.equal(os.isPermissionAllowed("location"), true);

  // Open Settings from app -> both "settings" and "app" are running in MRU order
  os.openOsSettings("app-permissions");
  assert.equal(os.surface.value, "settings");
  assert.deepEqual(os.runningApps.value, ["settings", "app"]);
  assert.equal(os.settingsRoute.value, "app-detail");
  os.pushSettingsRoute("app-location");
  assert.equal(os.settingsRoute.value, "app-location");
  assert.equal(os.popSettingsRoute(), true);
  assert.equal(os.settingsRoute.value, "app-detail");

  // Quick switch flips Settings -> App
  assert.equal(os.quickSwitchApp(), true);
  assert.equal(os.surface.value, "app");

  // Open Task Switcher and swipe to kill Mero
  const revBefore = os.appProcessRevision.value;
  os.openSwitcher();
  assert.equal(os.surface.value, "switcher");
  os.killApp("app");
  assert.equal(os.appProcessRevision.value, revBefore + 1);
  assert.deepEqual(os.runningApps.value, ["settings"]);
  // Killing the app clears temporary "Allow Once" grant back to not-determined!
  assert.equal(os.permissions.value.location, "not-determined");

  // Killing the last remaining app returns smoothly to Home Screen
  os.killApp("settings");
  assert.deepEqual(os.runningApps.value, []);
  assert.equal(os.surface.value, "home");

  os.dispose();
});

test("OS Software Keyboard types, inset heights, hardware keyboard toggle, and environment switches", () => {
  const os = createOsController("test-os-kb", "Mero");
  os.setPlatform("ios");
  os.resetEnvironment();

  // iOS decimalPad opens cleanly and accepts exact ResizeObserver measured height
  os.openKeyboard({ type: "decimal", enterKeyHint: "done" });
  assert.equal(os.keyboard.value.visible, true);
  assert.equal(os.keyboard.value.type, "decimal");
  assert.ok(os.keyboard.value.insetHeight >= 280);
  os.setKeyboardMeasuredHeight(296);
  assert.equal(os.keyboard.value.insetHeight, 296);

  // Live clockText and dateText sync to device clock without AM/PM markers
  assert.match(os.clockText.value, /^\d{1,2}:\d{2}$/);
  assert.ok(os.dateText.value.length >= 4);

  // Switching to Android updates inset height dynamically
  os.setPlatform("android");
  assert.equal(os.keyboard.value.visible, true);
  assert.ok(os.keyboard.value.insetHeight >= 240);

  // Hardware keyboard attached (Xcode Simulator parity) hides virtual keyboard overlay
  os.setHardwareKeyboard(true);
  assert.equal(os.keyboard.value.visible, false);
  assert.equal(os.keyboard.value.insetHeight, 0);
  os.setHardwareKeyboard(false);

  // Airplane mode disables Wi-Fi & Cellular and marks device offline
  os.setEnvironment({ airplaneMode: true });
  assert.equal(os.isOffline.value, true);
  assert.equal(os.environment.value.wifi, false);
  assert.equal(os.environment.value.cellular, false);
  os.setEnvironment({ airplaneMode: false });
  assert.equal(os.isOffline.value, false);

  // Notifications & Do Not Disturb
  os.setPermission("notifications", "granted");
  assert.equal(os.sendOsNotification("Transfer sent", "¥3,000 sent"), true);
  os.setEnvironment({ doNotDisturb: true });
  assert.equal(os.sendOsNotification("Muted", "DND active"), false);

  os.dispose();
});

test("OS platform switch follows last picked iOS/Android phone with iPhone 15/16 and Galaxy S24 defaults", () => {
  assert.equal(DEFAULT_DEVICE_BY_PLATFORM.ios, "iphone-15");
  assert.equal(DEFAULT_DEVICE_BY_PLATFORM.android, "galaxy-s24");

  const dummyComponent = { render: () => null };
  const studio = usePrototypeStudio(
    {
      id: "test-device-sync",
      name: "Test",
      designSystem: "test-ds",
      homeRoute: "home",
      locales: [{ id: "en", label: "English", lang: "en" }],
      rootScreens: [{ id: "home", label: "Home", title: "Home", component: dummyComponent }],
      domains: [],
      featureRoutes: [],
      data: {
        presets: [{ id: "default", label: "Default" }],
        create: () => ({}),
        validate: (raw) => ({ data: raw ?? {} }),
      },
      scenarios: {
        journeyScope: () => "app",
        journeyChoices: () => [{ id: "happy", label: "Happy" }],
        pageStates: () => [{ id: "ready", label: "Ready" }],
        sectionSlots: () => [],
        pageData: () => ({ capabilities: [], fields: [] }),
        branches: {},
      },
      flows: { journeys: [] },
      pageReferences: {
        codecVersion: 1,
        productCode: 1,
        routes: { home: 1 },
        presets: { default: 0 },
        states: { ready: 0 },
        journeys: { happy: 0 },
        presentations: { normal: 0 },
      },
      knowledge: ".md/products/blank",
    },
    {
      id: "test-ds",
      name: "Test DS",
      version: "1.0.0",
      device: {
        safeTop: 44,
        safeBottom: 34,
        navHeight: 48,
        devices: DEFAULT_DEVICES,
        defaultDevice: "iphone-15",
      },
      chrome: {
        NavHeader: dummyComponent,
        TabBar: dummyComponent,
      },
      presentation: {
        Sheet: dummyComponent,
        SheetActions: dummyComponent,
        ErrorPresentation: dummyComponent,
        FullscreenLoading: dummyComponent,
        Toast: dummyComponent,
      },
      icons: {},
      catalogNavigation: [],
      catalog: {},
      catalogSearch: [],
      knowledge: ".md/design-systems/starter",
    },
  );

  // Defaults: iOS -> iPhone 15 / 16, Android -> Galaxy S24
  assert.equal(studio.os.platform.value, "ios");
  assert.equal(studio.device.value.id, "iphone-15");

  studio.os.setPlatform("android");
  assert.equal(studio.device.value.id, "galaxy-s24");

  // User picks a different Android phone -> remembered across switches
  studio.setDevice("galaxy-s24-ultra");
  assert.equal(studio.device.value.id, "galaxy-s24-ultra");

  studio.os.setPlatform("ios");
  assert.equal(studio.device.value.id, "iphone-15");

  // User picks a different iOS phone -> both platform choices are remembered
  studio.setDevice("iphone-16-pro");
  assert.equal(studio.device.value.id, "iphone-16-pro");

  studio.os.setPlatform("android");
  assert.equal(studio.device.value.id, "galaxy-s24-ultra");

  studio.os.setPlatform("ios");
  assert.equal(studio.device.value.id, "iphone-16-pro");

  // Picking an Android phone directly from the dropdown also switches OS to Android
  studio.setDevice("pixel-9");
  assert.equal(studio.os.platform.value, "android");
  assert.equal(studio.device.value.id, "pixel-9");

  studio.dispose();
});

test("a new phone starts with everything allowed; Fresh install is the never-asked state", () => {
  const os = createOsController("test-os-happy-start", "Mero");
  for (const kind of ["notifications", "camera", "location"]) {
    assert.equal(os.isPermissionAllowed(kind), true, kind);
  }
  assert.equal(os.sendOsNotification("Boarding now", "Go to gate E24."), true);
  os.dismissBanner();
  os.resetPermissions();
  assert.equal(os.getPermissionState("notifications").isNeverAsked, true);
  assert.equal(os.sendOsNotification("Boarding now", "Go to gate E24."), false);
});

// The routes each Settings file draws (a `route === '…'` branch in OsSettingsIos.vue /
// OsSettingsAndroid.vue). Keep in step with those files.
const DRAWN_SETTINGS_ROUTES = {
  ios: [
    "root",
    "wifi",
    "cellular",
    "notifications",
    "privacy",
    "location-services",
    "apps",
    "app-detail",
    "app-permissions",
    "app-location",
    "app-notifications",
  ],
  android: [
    "root",
    "network",
    "notifications",
    "location-services",
    "apps",
    "app-detail",
    "app-permissions",
    "app-camera",
    "app-location",
    "app-notifications",
  ],
};
const ALL_SETTINGS_ROUTES = [
  "root",
  "network",
  "wifi",
  "cellular",
  "focus",
  "notifications",
  "privacy",
  "location-services",
  "apps",
  "app-detail",
  "app-permissions",
  "app-location",
  "app-camera",
  "app-notifications",
];

function assertWholeStackDrawn(os, platform, label) {
  for (const route of os.settingsStack.value) {
    assert.ok(
      DRAWN_SETTINGS_ROUTES[platform].includes(route),
      `${label}: ${platform} stack ${os.settingsStack.value.join(" > ")} holds undrawn ${route}`,
    );
  }
}

test("every Settings route opened lands on a page that system draws, with a drawn back path", () => {
  for (const platform of ["ios", "android"]) {
    const os = createOsController(`test-os-settings-open-${platform}`, "Mero");
    os.setPlatform(platform);
    for (const route of ALL_SETTINGS_ROUTES) {
      os.openOsSettings(route);
      assert.equal(os.surface.value, "settings");
      assertWholeStackDrawn(os, platform, `open ${route}`);

      os.openOsSettings("apps");
      os.pushSettingsRoute(route);
      assertWholeStackDrawn(os, platform, `push ${route}`);
    }
    os.dispose();
  }
});

test("the undrawn routes land on the nearest page that holds their controls", () => {
  const os = createOsController("test-os-settings-map", "Mero");
  const expected = {
    ios: { network: "wifi", focus: "root", "app-camera": "app-detail" },
    android: { wifi: "network", cellular: "network", focus: "notifications", privacy: "root" },
  };
  for (const [platform, map] of Object.entries(expected)) {
    os.setPlatform(platform);
    for (const [route, target] of Object.entries(map)) {
      os.openOsSettings(route);
      assert.equal(os.settingsRoute.value, target, `${platform} ${route}`);
    }
  }
  // iOS app-permissions still opens the app's own page.
  os.setPlatform("ios");
  os.openOsSettings("app-permissions");
  assert.deepEqual(os.settingsStack.value, ["root", "apps", "app-detail"]);
  os.dispose();
});

test("switching system while Settings shows any route ends on a drawn page", () => {
  for (const [from, to] of [
    ["ios", "android"],
    ["android", "ios"],
  ]) {
    const os = createOsController(`test-os-settings-switch-${from}`, "Mero");
    for (const route of ALL_SETTINGS_ROUTES) {
      os.setPlatform(from);
      os.openOsSettings(route);
      os.setPlatform(to);
      assertWholeStackDrawn(os, to, `${from} ${route} -> ${to}`);

      // Settings left running behind the app is rebuilt too, so a quick switch back is not empty.
      os.setPlatform(from);
      os.openOsSettings(route);
      os.openApp();
      os.setPlatform(to);
      assertWholeStackDrawn(os, to, `${from} ${route} (behind app) -> ${to}`);
    }
    os.dispose();
  }
});
