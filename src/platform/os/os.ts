import { computed, ref, type ComputedRef, type Ref } from "vue";
import { readStored, writeStored } from "../engine/storage";

export type OsPlatform = "ios" | "android";
export type OsSurface = "home" | "app" | "settings" | "switcher";
export type OsRunningApp = "app" | "settings";
export type OsPermissionKind = "notifications" | "camera" | "location";

/**
 * Multi-screen navigation stack routes inside the authentic iOS 18 / Android 15 Settings apps.
 */
export type OsSettingsRoute =
  | "root"
  | "network"
  | "wifi"
  | "cellular"
  | "focus"
  | "notifications"
  | "privacy"
  | "location-services"
  | "apps"
  | "app-detail"
  | "app-permissions"
  | "app-location"
  | "app-camera"
  | "app-notifications";

/**
 * Authentic mobile OS permission lifecycle:
 * - "not-determined": Never asked before (fresh install). First ask shows native OS prompt.
 * - "denied-once": Rejected once on Android (API 30+ 2-strike rule). App may show rationale;
 *   a 2nd ask STILL opens the native Android OS dialog one final time.
 * - "permanently-denied": Blocked or revoked (iOS after 1st reject, Android after 2nd reject,
 *   or manually turned off in Settings). OS silently denies with no dialog; user must open Settings.
 * - "once": Temporary single-session grant ("Allow Once" / "Only this time"). Current call succeeds;
 *   next request prompts again, and force-killing the app resets it cleanly.
 * - "while-using": Granted while app is in foreground.
 * - "granted": Permanently granted.
 */
export type OsPermissionStatus =
  | "not-determined"
  | "denied-once"
  | "permanently-denied"
  | "once"
  | "while-using"
  | "granted";

export type OsPromptChoice = "granted" | "while-using" | "once" | "deny";

export type OsKeyboardType = "default" | "number" | "decimal" | "email" | "phone";
export type OsEnterKeyHint = "return" | "done" | "next" | "search" | "send" | "go";

export interface OsKeyboardState {
  visible: boolean;
  type: OsKeyboardType;
  enterKeyHint: OsEnterKeyHint;
  /** The field starts a sentence with a capital: Shift is on while it is empty or after ". ". */
  autoCapitalize?: boolean;
  /** A field of several lines (a message box), not a single line. */
  multiline?: boolean;
  /** Matches Xcode Simulator "Connect Hardware Keyboard" — suppresses virtual keyboard overlay. */
  hardwareKeyboard: boolean;
  /** Current pixel height occupied at the bottom of the phone viewport when visible. */
  insetHeight: number;
  /** How far a sheet being pulled down has pushed the keyboard down with it (0 when not). */
  sheetPush?: number;
  /** The push eases (the sheet settling back) instead of following a finger. */
  sheetPushEase?: string;
}

export interface OsPermissionStateInfo {
  status: OsPermissionStatus;
  effectiveStatus: OsPermissionStatus;
  denialCount: number;
  isNeverAsked: boolean;
  isAllowed: boolean;
  shouldShowRationale: boolean;
  canAskAgain: boolean;
  isBlocked: boolean;
  masterSwitchOff: boolean;
}

export interface OsEnvironment {
  /** The phone's Light or Dark setting. An app follows it unless its own setting says otherwise. */
  appearance: "light" | "dark";
  airplaneMode: boolean;
  wifi: boolean;
  cellular: boolean;
  bluetooth: boolean;
  doNotDisturb: boolean;
  locationServices: boolean;
  preciseLocation: boolean;
  batteryPercent: number;
}

export interface OsPermissionRequest {
  id: number;
  permission: OsPermissionKind;
  reason?: string;
  appName: string;
  isFirstPrompt: boolean;
  isSecondPrompt: boolean;
  priorStatus: OsPermissionStatus;
}

export interface OsBannerNotification {
  id: number;
  appName: string;
  title: string;
  body: string;
}

export interface OsController {
  platform: Ref<OsPlatform>;
  surface: Ref<OsSurface>;
  runningApps: Ref<OsRunningApp[]>;
  appProcessRevision: Ref<number>;
  settingsStack: Ref<OsSettingsRoute[]>;
  settingsRoute: ComputedRef<OsSettingsRoute>;
  returnedFromApp: Ref<boolean>;
  permissions: Ref<Record<OsPermissionKind, OsPermissionStatus>>;
  denialCounts: Ref<Record<OsPermissionKind, number>>;
  environment: Ref<OsEnvironment>;
  keyboard: Ref<OsKeyboardState>;
  clockText: ComputedRef<string>;
  dateText: ComputedRef<string>;
  activePrompt: Ref<OsPermissionRequest | null>;
  activeBanner: Ref<OsBannerNotification | null>;
  isOffline: ComputedRef<boolean>;
  /** True while a screen is showing the live camera: the status bar shows the OS camera dot. */
  cameraInUse: Ref<boolean>;
  setCameraInUse: (active: boolean) => void;

  setPlatform: (platform: OsPlatform) => void;
  goHome: () => void;
  openApp: () => void;
  openOsSettings: (target?: OsSettingsRoute | "root" | "app-permissions") => void;
  pushSettingsRoute: (route: OsSettingsRoute) => void;
  popSettingsRoute: () => boolean;
  openSwitcher: () => void;
  quickSwitchApp: () => boolean;
  killApp: (app: OsRunningApp) => void;
  killAllApps: () => void;

  openKeyboard: (opts?: {
    type?: OsKeyboardType;
    enterKeyHint?: OsEnterKeyHint;
    autoCapitalize?: boolean;
    multiline?: boolean;
  }) => void;
  closeKeyboard: () => void;
  /** A sheet pulled down carries the keyboard down by this much; it stays there as the keyboard leaves. */
  pushKeyboard: (px: number, ease?: string) => void;
  setKeyboardMeasuredHeight: (heightPx: number) => void;
  setHardwareKeyboard: (connected: boolean) => void;

  checkPermission: (kind: OsPermissionKind) => OsPermissionStatus;
  getPermissionState: (kind: OsPermissionKind) => OsPermissionStateInfo;
  isPermissionAllowed: (kind: OsPermissionKind) => boolean;
  requestPermission: (
    kind: OsPermissionKind,
    options?: { reason?: string },
  ) => Promise<OsPermissionStatus>;
  resolvePrompt: (choice: OsPromptChoice) => void;
  setPermission: (kind: OsPermissionKind, status: OsPermissionStatus) => void;
  revokePermission: (kind: OsPermissionKind) => void;
  revokeAllPermissions: () => void;
  resetPermission: (kind: OsPermissionKind) => void;
  resetPermissions: () => void;
  setEnvironment: (patch: Partial<OsEnvironment>) => void;
  resetEnvironment: () => void;
  sendOsNotification: (title: string, body: string) => boolean;
  dismissBanner: () => void;
  /** Clears transient OS overlays (banner, permission prompt, keyboard, camera dot). */
  dismissTransient: () => void;
  dispose: () => void;
}

interface PersistedOsState {
  platform?: OsPlatform;
  permissions?: Partial<Record<OsPermissionKind, string>>;
  denialCounts?: Partial<Record<OsPermissionKind, number>>;
  environment?: Partial<OsEnvironment>;
  hardwareKeyboard?: boolean;
  /** Saved since a new phone starts with everything allowed; older saves get moved over once. */
  startsAllowed?: boolean;
}

/**
 * What a phone opens with: everything allowed, the happy case (owner, 2026-12-09), so a trigger's
 * notification or a camera step just works. "Fresh install" in the device controls is how the
 * never-asked state below is reached.
 */
const HAPPY_PERMISSIONS: Record<OsPermissionKind, OsPermissionStatus> = {
  notifications: "granted",
  camera: "granted",
  location: "while-using",
};

const DEFAULT_PERMISSIONS: Record<OsPermissionKind, OsPermissionStatus> = {
  notifications: "not-determined",
  camera: "not-determined",
  location: "not-determined",
};

const DEFAULT_DENIAL_COUNTS: Record<OsPermissionKind, number> = {
  notifications: 0,
  camera: 0,
  location: 0,
};

const DEFAULT_ENVIRONMENT: OsEnvironment = {
  appearance: "light",
  airplaneMode: false,
  wifi: true,
  cellular: true,
  bluetooth: true,
  doNotDisturb: false,
  locationServices: true,
  preciseLocation: true,
  batteryPercent: 86,
};

/**
 * Routes one system's Settings does not draw, and the nearest screen it does: a real iPhone has no
 * "Network" page, a real Android phone no top-level "Wi-Fi" page. Every route chosen goes through
 * this, so Settings never lands on an empty page.
 */
const UNDRAWN_SETTINGS_ROUTES: Record<OsPlatform, Partial<Record<OsSettingsRoute, OsSettingsRoute>>> = {
  ios: {
    network: "wifi",
    // The Focus · Do Not Disturb switch is on the root page.
    focus: "root",
    // The Camera switch is on the app's own page.
    "app-camera": "app-detail",
  },
  android: {
    wifi: "network",
    cellular: "network",
    // The Do Not Disturb switch is on the Notifications page.
    focus: "notifications",
    privacy: "root",
  },
};

/** The route a platform's Settings actually draws for `route`. */
export function drawnSettingsRoute(platform: OsPlatform, route: OsSettingsRoute): OsSettingsRoute {
  return UNDRAWN_SETTINGS_ROUTES[platform][route] ?? route;
}

function normalizeStatus(raw: string | undefined): OsPermissionStatus {
  if (!raw || raw === "prompt" || raw === "not-determined") return "not-determined";
  if (raw === "denied-once") return "denied-once";
  if (raw === "denied" || raw === "permanently-denied") return "permanently-denied";
  if (raw === "once") return "once";
  if (raw === "while-using") return "while-using";
  if (raw === "granted") return "granted";
  return "not-determined";
}

function defaultDenialCountFor(status: OsPermissionStatus): number {
  if (status === "denied-once") return 1;
  if (status === "permanently-denied") return 2;
  return 0;
}

export function isAllowedStatus(status: OsPermissionStatus): boolean {
  return status === "granted" || status === "while-using" || status === "once";
}

export function computeKeyboardHeight(
  platform: OsPlatform,
  type: OsKeyboardType,
): number {
  if (platform === "ios") {
    return type === "number" || type === "decimal" || type === "phone" ? 290 : 302;
  }
  return type === "number" || type === "decimal" || type === "phone" ? 256 : 284;
}

function formatDeviceClock(date: Date): string {
  try {
    const raw = new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
    // Real iOS & Android status bars omit AM/PM markers
    const stripped = raw.replace(/\s*(?:AM|PM|am|pm|午前|午後)\s*/g, "").trim();
    if (stripped) return stripped;
  } catch {
    // fallback below
  }
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function formatDeviceDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return "Today";
  }
}

/** How long a notification banner stays before it lifts away by itself. */
export const BANNER_MS = 4200;

export function createOsController(
  productId: string,
  appName: string,
  options: { onAppKilled?: () => void } = {},
): OsController {
  const storageKey = `${productId}:os`;
  const saved = readStored<PersistedOsState>(storageKey);

  const platform = ref<OsPlatform>(saved?.platform === "android" ? "android" : "ios");
  const surface = ref<OsSurface>("app");
  const runningApps = ref<OsRunningApp[]>(["app"]);
  const appProcessRevision = ref<number>(1);
  const settingsStack = ref<OsSettingsRoute[]>(["root"]);
  const settingsRoute = computed<OsSettingsRoute>(
    () => settingsStack.value[settingsStack.value.length - 1] ?? "root",
  );
  const returnedFromApp = ref<boolean>(false);

  // A save from before phones started allowed holds "never asked" only because that was the
  // default then, so it moves to allowed once; after that "never asked" is the designer's choice.
  const hydrate = (kind: OsPermissionKind): OsPermissionStatus => {
    const status = normalizeStatus(saved?.permissions?.[kind]);
    return status === "not-determined" && !saved?.startsAllowed ? HAPPY_PERMISSIONS[kind] : status;
  };
  const hydratedPermissions: Record<OsPermissionKind, OsPermissionStatus> = {
    notifications: hydrate("notifications"),
    camera: hydrate("camera"),
    location: hydrate("location"),
  };

  const permissions = ref<Record<OsPermissionKind, OsPermissionStatus>>(hydratedPermissions);
  const denialCounts = ref<Record<OsPermissionKind, number>>({
    notifications:
      typeof saved?.denialCounts?.notifications === "number"
        ? saved.denialCounts.notifications
        : defaultDenialCountFor(hydratedPermissions.notifications),
    camera:
      typeof saved?.denialCounts?.camera === "number"
        ? saved.denialCounts.camera
        : defaultDenialCountFor(hydratedPermissions.camera),
    location:
      typeof saved?.denialCounts?.location === "number"
        ? saved.denialCounts.location
        : defaultDenialCountFor(hydratedPermissions.location),
  });

  const environment = ref<OsEnvironment>({
    ...DEFAULT_ENVIRONMENT,
    ...(saved?.environment ?? {}),
  });

  const keyboard = ref<OsKeyboardState>({
    visible: false,
    type: "default",
    enterKeyHint: "done",
    hardwareKeyboard: Boolean(saved?.hardwareKeyboard),
    insetHeight: 0,
  });

  const cameraInUse = ref(false);
  const setCameraInUse = (active: boolean) => {
    cameraInUse.value = active;
  };

  const now = ref<Date>(new Date());
  const clockText = computed(() => formatDeviceClock(now.value));
  const dateText = computed(() => formatDeviceDate(now.value));

  const activePrompt = ref<OsPermissionRequest | null>(null);
  const activeBanner = ref<OsBannerNotification | null>(null);

  let promptSeq = 1;
  let bannerSeq = 1;
  let bannerTimer: ReturnType<typeof setTimeout> | undefined;
  const clockTimer: ReturnType<typeof setInterval> | undefined =
    typeof setInterval !== "undefined"
      ? setInterval(() => {
          now.value = new Date();
        }, 10_000)
      : undefined;
  // Unref timer in Node test runner so it never keeps the event loop alive
  if (clockTimer && typeof (clockTimer as unknown as { unref?: () => void }).unref === "function") {
    (clockTimer as unknown as { unref: () => void }).unref();
  }
  let pendingResolver: ((status: OsPermissionStatus) => void) | null = null;

  const isOffline = computed(
    () =>
      environment.value.airplaneMode ||
      (!environment.value.wifi && !environment.value.cellular),
  );

  function persist() {
    writeStored(storageKey, {
      platform: platform.value,
      permissions: { ...permissions.value },
      denialCounts: { ...denialCounts.value },
      environment: { ...environment.value },
      hardwareKeyboard: keyboard.value.hardwareKeyboard,
      startsAllowed: true,
    });
  }

  function markRunning(app: OsRunningApp) {
    runningApps.value = [app, ...runningApps.value.filter((item) => item !== app)];
  }

  function cancelActivePromptWithoutDenying() {
    const current = activePrompt.value;
    if (!current) return;
    const resolve = pendingResolver;
    pendingResolver = null;
    activePrompt.value = null;
    resolve?.(current.priorStatus);
  }

  function closeKeyboard() {
    if (!keyboard.value.visible) return;
    keyboard.value = { ...keyboard.value, visible: false, insetHeight: 0 };
  }

  function openKeyboard(opts: {
    type?: OsKeyboardType;
    enterKeyHint?: OsEnterKeyHint;
    autoCapitalize?: boolean;
    multiline?: boolean;
  } = {}) {
    const type = opts.type ?? "default";
    // A field that names no return key gets the plain return key (measured, iOS 26.3 UITextField).
    const enterKeyHint = opts.enterKeyHint ?? "return";
    const autoCapitalize = opts.autoCapitalize ?? false;
    const multiline = opts.multiline ?? false;
    now.value = new Date();
    if (keyboard.value.hardwareKeyboard) {
      keyboard.value = {
        ...keyboard.value,
        visible: false,
        type,
        enterKeyHint,
        autoCapitalize,
        multiline,
        insetHeight: 0,
      };
      return;
    }
    keyboard.value = {
      ...keyboard.value,
      visible: true,
      type,
      enterKeyHint,
      autoCapitalize,
      multiline,
      insetHeight: computeKeyboardHeight(platform.value, type),
      sheetPush: 0,
    };
  }

  function pushKeyboard(px: number, ease?: string) {
    const next = Math.max(0, Math.round(px));
    if ((keyboard.value.sheetPush ?? 0) !== next || keyboard.value.sheetPushEase !== ease)
      keyboard.value = { ...keyboard.value, sheetPush: next, sheetPushEase: ease };
  }

  function setKeyboardMeasuredHeight(heightPx: number) {
    if (!keyboard.value.visible) return;
    const rounded = Math.max(0, Math.round(heightPx));
    if (rounded > 0 && keyboard.value.insetHeight !== rounded) {
      keyboard.value = { ...keyboard.value, insetHeight: rounded };
    }
  }

  function setHardwareKeyboard(connected: boolean) {
    const visible = connected ? false : keyboard.value.visible;
    keyboard.value = {
      ...keyboard.value,
      hardwareKeyboard: connected,
      visible,
      insetHeight: visible
        ? computeKeyboardHeight(platform.value, keyboard.value.type)
        : 0,
    };
    persist();
  }

  function setPlatform(next: OsPlatform) {
    if (next !== "ios" && next !== "android") return;
    platform.value = next;
    if (surface.value === "settings" && settingsStack.value.length > 1) {
      const top = settingsRoute.value;
      if (top === "app-permissions" && next === "ios") {
        settingsStack.value = ["root", "apps", "app-detail"];
      } else if (top === "app-detail" && next === "android") {
        settingsStack.value = ["root", "apps", "app-detail"];
      }
    }
    // Settings may also be running behind the app; any page of its stack the new system does not
    // draw would show empty (now, on back, or after a quick switch), so rebuild it for this system.
    if (settingsStack.value.some((route) => drawnSettingsRoute(next, route) !== route)) {
      settingsStack.value = buildInitialSettingsStack(settingsRoute.value);
    }
    if (keyboard.value.visible) {
      keyboard.value = {
        ...keyboard.value,
        insetHeight: computeKeyboardHeight(next, keyboard.value.type),
      };
    }
    persist();
  }

  function goHome() {
    cancelActivePromptWithoutDenying();
    closeKeyboard();
    returnedFromApp.value = false;
    surface.value = "home";
  }

  function openApp() {
    closeKeyboard();
    returnedFromApp.value = false;
    markRunning("app");
    surface.value = "app";
  }

  function buildInitialSettingsStack(requested: OsSettingsRoute): OsSettingsRoute[] {
    const target = drawnSettingsRoute(platform.value, requested);
    if (target === "root") return ["root"];
    if (target === "app-permissions") {
      return platform.value === "ios"
        ? ["root", "apps", "app-detail"]
        : ["root", "apps", "app-detail", "app-permissions"];
    }
    if (target === "app-detail") return ["root", "apps", "app-detail"];
    if (target === "app-location" || target === "app-camera" || target === "app-notifications") {
      return platform.value === "ios"
        ? ["root", "apps", "app-detail", target]
        : ["root", "apps", "app-detail", "app-permissions", target];
    }
    if (target === "location-services") {
      return platform.value === "ios"
        ? ["root", "privacy", "location-services"]
        : ["root", "location-services"];
    }
    return ["root", target];
  }

  function openOsSettings(target: OsSettingsRoute = "root") {
    cancelActivePromptWithoutDenying();
    closeKeyboard();
    returnedFromApp.value = surface.value === "app";
    settingsStack.value = buildInitialSettingsStack(target);
    markRunning("settings");
    surface.value = "settings";
  }

  function pushSettingsRoute(requested: OsSettingsRoute) {
    const route = drawnSettingsRoute(platform.value, requested);
    if (settingsRoute.value === route) return;
    // A page already in the stack (root, say) is gone back to, not stacked twice.
    const existing = settingsStack.value.indexOf(route);
    if (existing >= 0) {
      settingsStack.value = settingsStack.value.slice(0, existing + 1);
      return;
    }
    settingsStack.value = [...settingsStack.value, route];
  }

  function popSettingsRoute(): boolean {
    if (settingsStack.value.length <= 1) return false;
    settingsStack.value = settingsStack.value.slice(0, -1);
    return true;
  }

  function openSwitcher() {
    cancelActivePromptWithoutDenying();
    closeKeyboard();
    surface.value = "switcher";
  }

  function quickSwitchApp(): boolean {
    if (runningApps.value.length < 2) return false;
    if (surface.value === "app" && runningApps.value.includes("settings")) {
      closeKeyboard();
      returnedFromApp.value = false;
      markRunning("settings");
      surface.value = "settings";
      return true;
    }
    if (surface.value === "settings" && runningApps.value.includes("app")) {
      openApp();
      return true;
    }
    return false;
  }

  function killApp(app: OsRunningApp) {
    runningApps.value = runningApps.value.filter((item) => item !== app);
    if (app === "app") {
      cancelActivePromptWithoutDenying();
      dismissBanner();
      closeKeyboard();
      cameraInUse.value = false;
      appProcessRevision.value += 1;
      // Authentic iOS & Android behavior: killing an app revokes temporary "Allow Once" / "Only this time" grants
      let changed = false;
      const nextPerms = { ...permissions.value };
      for (const kind of ["notifications", "camera", "location"] as const) {
        if (nextPerms[kind] === "once") {
          nextPerms[kind] = "not-determined";
          changed = true;
        }
      }
      if (changed) {
        permissions.value = nextPerms;
        persist();
      }
      options.onAppKilled?.();
      if (surface.value === "app") surface.value = "home";
    } else if (app === "settings") {
      settingsStack.value = ["root"];
      returnedFromApp.value = false;
      if (surface.value === "settings") surface.value = "home";
    }
    if (surface.value === "switcher" && runningApps.value.length === 0) {
      surface.value = "home";
    }
  }

  function killAllApps() {
    for (const app of [...runningApps.value]) {
      killApp(app);
    }
    surface.value = "home";
  }

  function checkPermission(kind: OsPermissionKind): OsPermissionStatus {
    if (kind === "location" && !environment.value.locationServices) {
      return "permanently-denied";
    }
    const raw = permissions.value[kind];
    if (raw === "denied-once" && platform.value === "ios") {
      return "permanently-denied";
    }
    return raw;
  }

  function getPermissionState(kind: OsPermissionKind): OsPermissionStateInfo {
    const status = permissions.value[kind];
    const masterSwitchOff = kind === "location" && !environment.value.locationServices;
    const effectiveStatus = checkPermission(kind);
    const denialCount = denialCounts.value[kind];
    const isNeverAsked = status === "not-determined";
    const isAllowed = !masterSwitchOff && isAllowedStatus(status);
    const shouldShowRationale =
      !masterSwitchOff && platform.value === "android" && status === "denied-once";
    const canAskAgain =
      !masterSwitchOff &&
      (status === "not-determined" ||
        status === "once" ||
        (platform.value === "android" && status === "denied-once"));
    const isBlocked = masterSwitchOff || (!isAllowed && !canAskAgain);

    return {
      status,
      effectiveStatus,
      denialCount,
      isNeverAsked,
      isAllowed,
      shouldShowRationale,
      canAskAgain,
      isBlocked,
      masterSwitchOff,
    };
  }

  function isPermissionAllowed(kind: OsPermissionKind): boolean {
    return getPermissionState(kind).isAllowed;
  }

  function setPermission(kind: OsPermissionKind, status: OsPermissionStatus) {
    permissions.value = { ...permissions.value, [kind]: status };
    denialCounts.value = {
      ...denialCounts.value,
      [kind]: defaultDenialCountFor(status),
    };
    if (kind === "camera" && !isAllowedStatus(status)) {
      cameraInUse.value = false;
    }
    persist();
  }

  function revokePermission(kind: OsPermissionKind) {
    cancelActivePromptWithoutDenying();
    setPermission(kind, "permanently-denied");
  }

  function revokeAllPermissions() {
    cancelActivePromptWithoutDenying();
    cameraInUse.value = false;
    permissions.value = {
      notifications: "permanently-denied",
      camera: "permanently-denied",
      location: "permanently-denied",
    };
    denialCounts.value = { notifications: 2, camera: 2, location: 2 };
    persist();
  }

  function resetPermission(kind: OsPermissionKind) {
    cancelActivePromptWithoutDenying();
    setPermission(kind, "not-determined");
  }

  function resetPermissions() {
    cancelActivePromptWithoutDenying();
    cameraInUse.value = false;
    permissions.value = { ...DEFAULT_PERMISSIONS };
    denialCounts.value = { ...DEFAULT_DENIAL_COUNTS };
    persist();
  }

  function setEnvironment(patch: Partial<OsEnvironment>) {
    const next: OsEnvironment = { ...environment.value, ...patch };
    if (patch.airplaneMode === true) {
      next.wifi = false;
      next.cellular = false;
    } else if (patch.airplaneMode === false && !next.wifi && !next.cellular) {
      next.wifi = true;
      next.cellular = true;
    }
    next.batteryPercent = Math.max(5, Math.min(100, Math.round(next.batteryPercent)));
    environment.value = next;
    persist();
  }

  function resetEnvironment() {
    environment.value = { ...DEFAULT_ENVIRONMENT };
    persist();
  }

  function resolvePrompt(choice: OsPromptChoice) {
    const current = activePrompt.value;
    if (!current) return;
    const resolve = pendingResolver;
    pendingResolver = null;
    activePrompt.value = null;

    if (choice === "deny") {
      const prevCount = denialCounts.value[current.permission];
      let nextStatus: OsPermissionStatus;
      let nextCount: number;
      if (platform.value === "ios") {
        nextStatus = "permanently-denied";
        nextCount = Math.max(1, prevCount + 1);
      } else if (current.priorStatus === "denied-once" || prevCount >= 1) {
        nextStatus = "permanently-denied";
        nextCount = Math.max(2, prevCount + 1);
      } else {
        nextStatus = "denied-once";
        nextCount = 1;
      }
      permissions.value = { ...permissions.value, [current.permission]: nextStatus };
      denialCounts.value = { ...denialCounts.value, [current.permission]: nextCount };
      persist();
      resolve?.(nextStatus);
      return;
    }

    permissions.value = { ...permissions.value, [current.permission]: choice };
    denialCounts.value = { ...denialCounts.value, [current.permission]: 0 };
    persist();
    resolve?.(choice);
  }

  function requestPermission(
    kind: OsPermissionKind,
    options: { reason?: string } = {},
  ): Promise<OsPermissionStatus> {
    const info = getPermissionState(kind);
    if (info.masterSwitchOff) {
      return Promise.resolve("permanently-denied");
    }
    if (info.status === "granted" || info.status === "while-using") {
      return Promise.resolve(info.status);
    }
    if (!info.canAskAgain) {
      return Promise.resolve("permanently-denied");
    }

    cancelActivePromptWithoutDenying();
    closeKeyboard();

    return new Promise<OsPermissionStatus>((resolve) => {
      pendingResolver = resolve;
      activePrompt.value = {
        id: promptSeq++,
        permission: kind,
        reason: options.reason,
        appName,
        isFirstPrompt: info.status === "not-determined",
        isSecondPrompt: info.status === "denied-once",
        priorStatus: info.status,
      };
    });
  }

  function sendOsNotification(title: string, body: string): boolean {
    if (!isPermissionAllowed("notifications")) return false;
    if (environment.value.doNotDisturb) return false;
    clearTimeout(bannerTimer);
    activeBanner.value = {
      id: bannerSeq++,
      appName,
      title,
      body,
    };
    bannerTimer = setTimeout(() => {
      activeBanner.value = null;
    }, BANNER_MS);
    return true;
  }

  function dismissBanner() {
    clearTimeout(bannerTimer);
    activeBanner.value = null;
  }

  function dismissTransient() {
    cancelActivePromptWithoutDenying();
    dismissBanner();
    closeKeyboard();
    cameraInUse.value = false;
  }

  function dispose() {
    clearTimeout(bannerTimer);
    if (clockTimer) clearInterval(clockTimer);
    cancelActivePromptWithoutDenying();
  }

  return {
    platform,
    surface,
    runningApps,
    appProcessRevision,
    settingsStack,
    settingsRoute,
    returnedFromApp,
    permissions,
    denialCounts,
    environment,
    keyboard,
    clockText,
    dateText,
    activePrompt,
    activeBanner,
    isOffline,
    cameraInUse,
    setCameraInUse,
    setPlatform,
    goHome,
    openApp,
    openOsSettings,
    pushSettingsRoute,
    popSettingsRoute,
    openSwitcher,
    quickSwitchApp,
    killApp,
    killAllApps,
    openKeyboard,
    pushKeyboard,
    closeKeyboard,
    setKeyboardMeasuredHeight,
    setHardwareKeyboard,
    checkPermission,
    getPermissionState,
    isPermissionAllowed,
    requestPermission,
    resolvePrompt,
    setPermission,
    revokePermission,
    revokeAllPermissions,
    resetPermission,
    resetPermissions,
    setEnvironment,
    resetEnvironment,
    sendOsNotification,
    dismissBanner,
    dismissTransient,
    dispose,
  };
}
