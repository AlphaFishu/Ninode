import { computed, ref, watch, type Component } from "vue";
import { STUDIO_VERSION } from "./config";
import { DEFAULT_DEVICES, DEFAULT_DEVICE_BY_PLATFORM, DEFAULT_DEVICE_ID } from "../app/devices";
import { createAppLanguage, resolveLocalized } from "./locale";
import { createOsController } from "../os/os";
import { resolveFoundations } from "../app/foundations";
import { createPackRouteRegistry, resolveRouteChrome } from "./packs";
import { createStudioRouter } from "./navigation/router";
import { createReturnBoundary } from "./navigation/returnBoundary";
import { createCheckpointTrail } from "./navigation/checkpoints";
import { createOperationsEngine } from "./operations";
import { createPreviewDataEditor } from "./previewData";
import { createResetController } from "./resets";
import { parseBoundedJson } from "./data/validation";
import { readStored, writeStored, type StorageFailure } from "./storage";
import { useScenePlanner } from "./scenarios/useScenePlanner";
import {
  appendPageViewContext,
  encodePageReference,
  scopePageReference,
  withProjectPages,
} from "./pageReferences/model";
import { closeAllSheets } from "../app/sheetStack";
import type {
  AppChrome,
  BaseData,
  DesignSystemAdapter,
  DeviceDef,
  ProductPack,
  ProfileState,
  RouteId,
  SavedProject,
  Localized,
  SceneChoice,
  ScreenAction,
} from "../app/types";
import type {
  PreviewScaleMode,
  ProjectListEntry,
  StudioContext,
  ToastMessage,
  AppAppearance,
} from "../app/context";

export interface PrototypeStudioOptions {
  syncHash?: boolean;
  initialRoute?: RouteId;
  latencyMs?: number;
}

/**
 * Thin composition root for the prototype kernel. Wires navigation, operations,
 * scenarios, in-place preview edits, resets, persistence, and page references.
 * Never touches window/localStorage unless available, so tests can run directly.
 */
/** How long a toast stays before the Platform removes it. Its time bar drains over the same span. */
export const TOAST_MS = 4000;

export function usePrototypeStudio<TData extends BaseData>(
  pack: ProductPack<TData>,
  designSystem: DesignSystemAdapter,
  options: PrototypeStudioOptions = {},
): StudioContext<TData> {
  const routeRegistry = createPackRouteRegistry(pack);
  const lang = createAppLanguage(pack.locales, pack.id);
  let onAppKilledHandler: (() => void) | null = null;
  const os = createOsController(pack.id, pack.name, {
    onAppKilled: () => onAppKilledHandler?.(),
  });
  const storageNotice = ref<StorageFailure | null>(null);
  const onStorageFailure = (failure: StorageFailure) => {
    storageNotice.value = failure;
  };

  // --- Data & Profile -------------------------------------------------------
  const defaultPresetId = pack.data.presets[0]?.id ?? "default";
  const startingData = ref<string>(defaultPresetId);
  const startRoute = ref<RouteId>(pack.homeRoute);
  const featureEnabled = ref<boolean>(false);

  const builtInProfiles = pack.profile?.presets ?? [];
  const savedCustomProfiles =
    readStored<ProfileState[]>(`${pack.id}:profiles`, { onFailure: onStorageFailure }) ?? [];
  const profileLibrary = ref<ProfileState[]>([
    ...builtInProfiles.map((p) => clonePlain(p)),
    ...savedCustomProfiles.filter(
      (saved) => !builtInProfiles.some((builtIn) => builtIn.id === saved.id),
    ),
  ]);

  const initialProfile = pack.profile
    ? (profileLibrary.value.find((p) => p.id === pack.profile!.defaultPreset) ??
      profileLibrary.value[0] ??
      null)
    : null;
  const profile = ref<ProfileState | null>(initialProfile ? clonePlain(initialProfile) : null);

  function createFreshData(presetId: string): TData {
    const fresh = pack.data.create(presetId);
    if (pack.profile && profile.value) {
      const plainProfile = clonePlain(profile.value);
      pack.profile.apply(fresh, plainProfile);
      fresh.profile = plainProfile;
    }
    return fresh;
  }

  const data = ref<TData>(createFreshData(defaultPresetId)) as StudioContext<TData>["data"];

  // --- Presentation & Toasts ------------------------------------------------
  const pagePresentation = ref<string>("normal");
  const pageOwnsHomeIndicator = ref<boolean>(false);
  const pageTitle = ref<string | null>(null);
  const designNotice = ref<string | null>(null);
  const toast = ref<ToastMessage | null>(null);
  const studioToast = ref<ToastMessage | null>(null);
  let toastSeq = 1;
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  let studioToastTimer: ReturnType<typeof setTimeout> | undefined;

  function showToast(title: string, tone?: ToastMessage["tone"]) {
    clearTimeout(toastTimer);
    toast.value = { id: toastSeq++, title, duration: TOAST_MS, tone };
    toastTimer = setTimeout(() => {
      toast.value = null;
    }, TOAST_MS);
  }

  function dismissToast() {
    clearTimeout(toastTimer);
    toast.value = null;
  }

  function showStudioToast(title: string, options: { detail?: string; duration?: number } = {}) {
    const duration = options.duration ?? 3500;
    clearTimeout(studioToastTimer);
    studioToast.value = { id: toastSeq++, title, detail: options.detail, duration };
    studioToastTimer = setTimeout(() => {
      studioToast.value = null;
    }, duration);
  }

  function dismissStudioToast() {
    clearTimeout(studioToastTimer);
    studioToast.value = null;
  }

  function publishPagePresentation(presentation: string, ownsHomeIndicator: boolean) {
    pagePresentation.value = presentation || "normal";
    pageOwnsHomeIndicator.value = ownsHomeIndicator;
  }

  // --- Navigation, Checkpoints & Return Boundaries --------------------------
  const checkpoints = createCheckpointTrail();
  let recordingCheckpoint = true;
  let operationsRef: ReturnType<typeof createOperationsEngine<TData>> | null = null;
  const lastRoutePresentation = ref<"push" | "modal" | "expand">("push");
  /** The `continues` group of the page being left, to tell a continuation from a new page. */
  const lastRouteContinues = ref<string | undefined>(undefined);

  const router = createStudioRouter({
    homeRoute: pack.homeRoute,
    hasRoute: (id) => routeRegistry.hasRoute(id),
    initialRoute: options.initialRoute ?? pack.homeRoute,
    syncHash: options.syncHash ?? false,
    onBeforeNavigate: (from, to) => {
      const fromChrome = resolveRouteChrome(routeRegistry.getRoute(from));
      lastRouteContinues.value = fromChrome.continues;
      lastRoutePresentation.value =
        fromChrome.presentation === "modal" || fromChrome.presentation === "expand"
          ? fromChrome.presentation
          : "push";
      if (recordingCheckpoint && from !== to) {
        checkpoints.record({
          route: router.route.value,
          history: [...router.history.value],
          previousRoute: router.previousRoute.value,
          presentation: pagePresentation.value,
        });
      }
      operationsRef?.bumpEpoch();
    },
    onNavigate: () => {
      pagePresentation.value = "normal";
      pageOwnsHomeIndicator.value = false;
      pageTitle.value = null;
      designNotice.value = null;
    },
    onHashNavigate: (target) => {
      if (projectHooks.onHashNavigate) projectHooks.onHashNavigate(target);
      else router.navigate(target, true);
    },
  });

  const boundaries = createReturnBoundary(router, pack.homeRoute);

  // --- Scenarios ------------------------------------------------------------
  // Bumped when the project layer changes what it overrides, so what reads its hooks recomputes.
  const overrideTick = ref(0);
  let projectHooks: {
    switchProject?: (slug: string | null) => Promise<void>;
    saveProject?: () => Promise<boolean>;
    resolveOverride?: (route: RouteId) => Component | null;
    onDataChanged?: () => void;
    pageConditions?: (route: RouteId) => readonly string[] | null;
    onHashNavigate?: (route: RouteId) => void;
  } = {};
  // A page a project adds is unknown to the product, so its condition sets come from its own code
  // (the project layer reads it); every other page keeps the product's declaration.
  const projectConditions = (route: RouteId) => {
    void overrideTick.value;
    return projectHooks.pageConditions?.(route) ?? null;
  };
  const scenarios = {
    ...pack.scenarios,
    journeyScope: (route: RouteId) =>
      projectConditions(route)?.[0] ?? pack.scenarios.journeyScope(route),
  };

  const planner = useScenePlanner({ scenarios }, router.route, {
    onStateChanged: () => {
      operationsRef?.bumpEpoch();
    },
    onPlanChanged: () => {
      projectHooks.onDataChanged?.();
    },
  });

  // --- Conditions in effect -------------------------------------------------
  // A condition that cannot act with the test data as it is (its `needs` unmet) is never in
  // effect: the first condition of its set that can act is, so the page, the operations, the page
  // ID and the Test panel's check all say what the phone shows (owner, 2026-12-12).
  function inEffect(scope: string, picked: string): string {
    const choices = pack.scenarios.journeyChoices(scope);
    const studio = ctx as unknown as StudioContext;
    const unmet = (choice: SceneChoice | undefined) => Boolean(choice?.needs?.(studio));
    if (!unmet(choices.find((c) => c.id === picked))) return picked;
    return choices.find((c) => !unmet(c))?.id ?? picked;
  }
  function outcomeIn(scope: string) {
    const picked = planner.journeyChoiceForScope(scope);
    const outcome = inEffect(scope, picked.outcome);
    if (outcome === picked.outcome) return picked;
    const isHappy = outcome === pack.scenarios.journeyChoices(scope)[0]?.id;
    return { outcome, isHappy, isPending: !isHappy && outcome.startsWith("pending") };
  }
  const sceneJourney = computed(() => inEffect(planner.sceneScope.value, planner.sceneJourney.value));
  const pageConditionSets = computed(() => {
    const route = router.route.value;
    const projectSets = projectConditions(route);
    const mains =
      projectSets ??
      (pack.scenarios.journeyScopes
        ? [...pack.scenarios.journeyScopes(route)]
        : [planner.sceneScope.value]);
    const out: string[] = [];
    for (const main of mains) {
      if (!main) continue;
      for (const set of [main, ...(pack.scenarios.conditionSets?.(main) ?? [])]) {
        if (!out.includes(set) && pack.scenarios.journeyChoices(set).length > 1) out.push(set);
      }
    }
    return out;
  });

  // --- Operations -----------------------------------------------------------
  const operations = createOperationsEngine<TData>({
    getData: () => data.value,
    getOutcome: (scope) => outcomeIn(scope),
    isOffline: () => os.isOffline.value,
    defaultLatencyMs: options.latencyMs,
  });
  operationsRef = operations;

  function clearTransientState() {
    operations.bumpEpoch();
    operations.clearPending();
    closeAllSheets();
    dismissToast();
    os.dismissTransient();
    designNotice.value = null;
  }

  // Force-closing the app from the OS switcher performs a real cold launch reset: clears transient
  // UI, pending waits, navigation stack and session picks so reopening starts cleanly at startRoute.
  onAppKilledHandler = () => {
    clearTransientState();
    boundaries.clear();
    checkpoints.clear();
    pack.sessionState?.clear();
    router.restore(
      {
        route: startRoute.value,
        history: [startRoute.value],
        previousRoute: null,
      },
      "none",
    );
    pagePresentation.value = "normal";
    pageOwnsHomeIndicator.value = false;
    pageTitle.value = null;
  };

  // --- In-place Preview Data Editing ----------------------------------------
  let previewViewport: Element | null = null;
  const suspendMotion = ref(false);

  const previewEditor = createPreviewDataEditor<TData>({
    data,
    bumpEpoch: operations.bumpEpoch,
    getViewport: () => previewViewport,
    setSuspendMotion: (value) => {
      suspendMotion.value = value;
    },
    onMutated: () => {
      projectHooks.onDataChanged?.();
    },
  });

  // --- Resets ---------------------------------------------------------------
  const resets = createResetController<TData>({
    pack,
    data,
    startingData,
    startRoute,
    profile,
    router,
    checkpoints,
    boundaries,
    bumpEpoch: operations.bumpEpoch,
    clearPending: operations.clearPending,
    clearTransient: () => {
      closeAllSheets();
      dismissToast();
      os.dismissTransient();
      designNotice.value = null;
    },
    resetAllConditions: () => {
      planner.restoreScenePlan({ journeys: {}, pages: {}, sections: {} });
    },
    setPresentation: (value) => {
      pagePresentation.value = value;
    },
    onDataReplaced: () => {
      projectHooks.onDataChanged?.();
    },
  });

  function previousStep(): boolean {
    recordingCheckpoint = false;
    try {
      return resets.previousStep();
    } finally {
      recordingCheckpoint = true;
    }
  }

  function applyStartingData(presetId: string) {
    if (!pack.data.presets.some((p) => p.id === presetId)) return;
    operations.bumpEpoch();
    startingData.value = presetId;
    data.value = createFreshData(presetId);
    projectHooks.onDataChanged?.();
  }

  function applyProfile(nextProfile: ProfileState) {
    if (!pack.profile) return;
    const copy = clonePlain(nextProfile);
    profile.value = copy;
    previewEditor.editPreviewData((current) => {
      pack.profile!.apply(current, copy);
      current.profile = clonePlain(copy);
    });
  }

  function saveProfile(candidate: ProfileState, asNew = false): ProfileState {
    const isBuiltIn = builtInProfiles.some((p) => p.id === candidate.id);
    const id =
      asNew || isBuiltIn || !candidate.id ? `custom-${Date.now().toString(36)}` : candidate.id;

    // Capture current value fields owned by Profile alongside capabilities.
    const values: Record<string, number | string> = { ...(candidate.values ?? {}) };
    if (pack.profile) {
      const record = data.value as unknown as Record<string, unknown>;
      for (const fieldKey of pack.profile.valueFields) {
        const val = readPath(record, fieldKey);
        if (typeof val === "number" || typeof val === "string") {
          values[fieldKey] = val;
        }
      }
    }

    const saved: ProfileState = {
      id,
      name: candidate.name.trim() || "Custom profile",
      capabilities: { ...candidate.capabilities },
      values,
    };

    const existingIdx = profileLibrary.value.findIndex((p) => p.id === id);
    if (existingIdx >= 0 && !isBuiltIn) {
      const copy = [...profileLibrary.value];
      copy[existingIdx] = saved;
      profileLibrary.value = copy;
    } else {
      profileLibrary.value = [...profileLibrary.value, saved];
    }

    const customOnly = profileLibrary.value.filter(
      (p) => !builtInProfiles.some((b) => b.id === p.id),
    );
    writeStored(`${pack.id}:profiles`, customOnly, { onFailure: onStorageFailure });
    profile.value = clonePlain(saved);
    return saved;
  }

  function importData(jsonText: string): { ok: boolean; error?: string } {
    const parsed = parseBoundedJson(jsonText);
    if (parsed.error) return { ok: false, error: parsed.error };
    const validated = pack.data.validate(parsed.value);
    if (validated.error || !validated.data) {
      return { ok: false, error: validated.error || "Invalid data payload." };
    }
    operations.bumpEpoch();
    data.value = validated.data;
    // The data carries the profile it was made with: the Test panel's profile follows it, so a
    // restored test (a branch coming back, a project opening) never shows another test's profile.
    if (pack.profile && validated.data.profile) profile.value = clonePlain(validated.data.profile);
    projectHooks.onDataChanged?.();
    return { ok: true };
  }

  function exportData(): string {
    return JSON.stringify(data.value, null, 2);
  }

  // --- Projects & Device/Scale ----------------------------------------------
  const projectId = ref<string | null>(null);
  const projectName = ref<string>(`${pack.name} Master`);
  const projectList = ref<ProjectListEntry[]>([]);
  const originalOnly = ref<boolean>(false);
  const arrivalFocus = ref<string | null>(null);
  const comparing = ref<boolean>(false);
  const compareShown = computed(() => comparing.value && Boolean(projectId.value) && !originalOnly.value);
  const compareCrowded = ref<boolean>(false);

  const devices = designSystem.device.devices.length
    ? designSystem.device.devices
    : DEFAULT_DEVICES;
  const defaultDeviceId = designSystem.device.defaultDevice || DEFAULT_DEVICE_ID;
  const savedPlatformDevices =
    readStored<Partial<Record<"ios" | "android", string>>>("workspace:platformDevices") ?? {};

  function resolvePlatformDefault(platform: "ios" | "android"): string {
    const savedId = savedPlatformDevices[platform];
    if (savedId && devices.some((d) => d.id === savedId && d.platform === platform)) {
      return savedId;
    }
    const defaultForPlatform = DEFAULT_DEVICE_BY_PLATFORM[platform];
    return (
      devices.find((d) => d.id === defaultForPlatform && d.platform === platform)?.id ??
      devices.find((d) => d.platform === platform)?.id ??
      defaultDeviceId
    );
  }

  const lastDeviceByPlatform: Record<"ios" | "android", string> = {
    ios: resolvePlatformDefault("ios"),
    android: resolvePlatformDefault("android"),
  };

  function persistPlatformDevices() {
    writeStored("workspace:platformDevices", { ...lastDeviceByPlatform }, { onFailure: onStorageFailure });
  }

  function resolveDeviceMatch(id: string): DeviceDef | undefined {
    const direct = devices.find((d) => d.id === id);
    if (direct) return direct;
    // Map legacy size presets cleanly to the active OS phone class
    const currentOs = os.platform.value;
    if (id === "compact") {
      return devices.find((d) => d.id === (currentOs === "android" ? "galaxy-s24" : "iphone-se"));
    }
    if (id === "standard") {
      return devices.find((d) => d.id === lastDeviceByPlatform[currentOs]);
    }
    if (id === "large") {
      return devices.find(
        (d) => d.id === (currentOs === "android" ? "pixel-9-pro-xl" : "iphone-16-pro-max"),
      );
    }
    return undefined;
  }

  const initialDevice =
    resolveDeviceMatch(lastDeviceByPlatform[os.platform.value]) ??
    resolveDeviceMatch(defaultDeviceId) ??
    devices[0];
  const device = ref<DeviceDef>(initialDevice);
  const textSize = ref<string>(designSystem.textSizeSteps?.[0]?.id ?? "regular");
  const previewScaleMode = ref<PreviewScaleMode>("fit");
  const previewHeight = ref<number>(720);
  const phoneScale = ref<number>(1);
  const pageNameOnTop = ref<boolean>(false);

  function setDevice(id: string) {
    const match = resolveDeviceMatch(id);
    if (!match) return;
    device.value = match;
    if (match.platform) {
      lastDeviceByPlatform[match.platform] = match.id;
      persistPlatformDevices();
      if (os.platform.value !== match.platform) {
        os.setPlatform(match.platform);
      }
    }
  }

  const stopPlatformDeviceSync = watch(
    () => os.platform.value,
    (nextPlatform) => {
      if (device.value.platform === nextPlatform) return;
      const preferred =
        devices.find(
          (d) => d.id === lastDeviceByPlatform[nextPlatform] && d.platform === nextPlatform,
        ) ?? devices.find((d) => d.platform === nextPlatform);
      if (preferred) {
        device.value = preferred;
        lastDeviceByPlatform[nextPlatform] = preferred.id;
      }
    },
    { flush: "sync" },
  );

  function setTextSize(id: string) {
    if (!designSystem.textSizeSteps?.length) return;
    if (designSystem.textSizeSteps.some((s) => s.id === id)) textSize.value = id;
  }

  // Appearance: the phone's Light or Dark (os.environment), overridden by the app's own setting,
  // and only when the design system has dark colours.
  const hasDarkAppearance = Object.keys(resolveFoundations(designSystem.foundations).dark).length > 0;
  const appAppearanceKey = `${pack.id}:appAppearance`;
  const appAppearance = ref<AppAppearance>(
    (["system", "light", "dark"] as const).find((c) => c === readStored<string>(appAppearanceKey)) ?? "system",
  );
  function setAppAppearance(choice: AppAppearance) {
    appAppearance.value = choice;
    writeStored(appAppearanceKey, choice, { onFailure: onStorageFailure });
  }
  const appearance = computed<"light" | "dark">(() => {
    if (!hasDarkAppearance) return "light";
    return appAppearance.value === "system" ? os.environment.value.appearance : appAppearance.value;
  });

  function setStartRoute(next: RouteId) {
    if (!routeRegistry.hasRoute(next)) return;
    startRoute.value = next;
    projectHooks.onDataChanged?.();
  }

  // --- Computed Route Info & Page Reference ---------------------------------
  // Bumped when a project page is added or updated, so route lookups below follow it.
  const routeListVersion = ref(0);
  const routeTitle = computed(() => {
    void routeListVersion.value;
    if (pageTitle.value) return pageTitle.value;
    const resolved = routeRegistry.getRoute(router.route.value);
    return resolved ? lang.t(resolved.title) : router.route.value;
  });
  const studioText = (text: Localized) => resolveLocalized(text, lang.locales[0].id, lang.locales[0].id);
  const studioRouteTitle = computed(() => {
    void routeListVersion.value;
    const resolved = routeRegistry.getRoute(router.route.value);
    return resolved ? studioText(resolved.title) : router.route.value;
  });

  // What the showing screen asked for itself (for example white status-bar text over a dark
  // photograph); kept with the screen that set it, so it ends when that screen is left.
  const pageChrome = ref<{ route: string; chrome: Partial<Pick<AppChrome, "light" | "lightIndicator" | "stickyHeader" | "scrollUnderStatus">> } | null>(null);
  const routeChrome = computed(() => {
    void routeListVersion.value;
    const resolved = resolveRouteChrome(routeRegistry.getRoute(router.route.value));
    const own = pageChrome.value?.route === router.route.value ? pageChrome.value.chrome : null;
    return own ? { ...resolved, ...own } : resolved;
  });
  function setPageChrome(chrome: Partial<Pick<AppChrome, "light" | "lightIndicator" | "stickyHeader" | "scrollUnderStatus">> | null) {
    pageChrome.value = chrome ? { route: router.route.value, chrome } : null;
  }

  const isRoot = computed(() => {
    void routeListVersion.value;
    return routeRegistry.isRootRoute(router.route.value);
  });

  const activeComponent = computed<Component | null>(() => {
    void overrideTick.value;
    const currentRoute = router.route.value;
    if (projectId.value && !originalOnly.value && projectHooks.resolveOverride) {
      const override = projectHooks.resolveOverride(currentRoute);
      if (override) return override;
    }
    return routeRegistry.getRoute(currentRoute)?.component ?? null;
  });

  // Master's own page for the route on screen. A page the project added has none, unless it stands
  // in for one of Master's tabs: then Master's version is that tab's page.
  const masterScreen = computed(() => {
    void routeListVersion.value;
    const currentRoute = router.route.value;
    const own = routeRegistry.getRoute(currentRoute);
    const masterRoute = currentRoute.startsWith("p.") ? own?.tab : currentRoute;
    const resolved = masterRoute && !masterRoute.startsWith("p.") ? routeRegistry.getRoute(masterRoute) : undefined;
    return {
      component: resolved?.component ?? null,
      chrome: resolveRouteChrome(resolved),
      title: resolved ? lang.t(resolved.title) : "",
    };
  });

  const allRoutes = computed(() => {
    void routeListVersion.value;
    return routeRegistry.listRoutes();
  });

  function snapshot(): SavedProject {
    return {
      schema: 1,
      startRoute: startRoute.value,
      startingData: startingData.value,
      featureEnabled: featureEnabled.value,
      data: clonePlain(data.value),
      conditions: clonePlain(planner.scenePlan.value),
    };
  }

  // Assemble the context object before evaluating pack.extend & pageReference.
  const extendedPack = Object.create(pack) as ProductPack<TData> & Record<string, unknown>;

  const ctx: StudioContext<TData> = {
    pack: extendedPack,
    designSystem,
    STUDIO_VERSION,

    route: router.route,
    history: router.history,
    previousRoute: router.previousRoute,
    navigate: router.navigate,
    back: router.back,
    returnToRoute: router.returnToRoute,
    captureReturn: boundaries.captureReturn,
    closeTo: (name) => {
      recordingCheckpoint = false;
      try {
        return boundaries.closeTo(name);
      } finally {
        recordingCheckpoint = true;
      }
    },
    transitionName: computed(() => {
      if (suspendMotion.value) return "none";
      const dir = router.transitionName.value;
      if (
        (dir === "push" || dir === "pop") &&
        routeChrome.value.continues &&
        routeChrome.value.continues === lastRouteContinues.value
      ) {
        return "continue";
      }
      if (dir === "push" && routeChrome.value.presentation === "expand") return "expand-open";
      if (dir === "pop" && lastRoutePresentation.value === "expand") return "expand-close";
      if (dir === "push" && routeChrome.value.presentation === "modal") return "modal-open";
      if (dir === "pop" && lastRoutePresentation.value === "modal") return "modal-close";
      return dir;
    }) as unknown as StudioContext<TData>["transitionName"],
    routeTitle,
    studioRouteTitle,
    routeChrome,
    setPageChrome,
    activeComponent,
    isRoot,
    allRoutes,
    dispatchAction: (action: ScreenAction) => {
      if (action.id === "navigate" && typeof action.payload?.route === "string") {
        router.navigate(action.payload.route, true);
        return;
      }
      if (action.id === "back") {
        router.back();
        return;
      }
      if (action.id === "close") {
        const boundaryName =
          typeof action.payload?.boundary === "string" ? action.payload.boundary : "default";
        ctx.closeTo(boundaryName);
        return;
      }
      if (action.id === "toast" && action.title) {
        showToast(action.title);
        return;
      }
      const handled = pack.actions?.(ctx as unknown as StudioContext, action) ?? false;
      if (!handled) {
        const msg = `No action mapped for "${action.id}"`;
        designNotice.value = msg;
        showStudioToast(msg);
      }
    },
    markStepCompleted: router.markCompleted,
    isStepCompleted: router.isCompleted,

    data,
    startingData,
    startRoute,
    setStartRoute,
    applyStartingData,
    editPreviewData: previewEditor.editPreviewData,
    importData,
    exportData,
    profile,
    applyProfile,
    profileLibrary,
    saveProfile,

    runOperation: operations.runOperation,
    resolvePending: operations.resolvePending,
    pendingOperations: operations.pendingOperations,
    requestEpoch: operations.requestEpoch,
    busy: operations.busy,
    latency: operations.latency,
    fullscreenLoading: operations.fullscreenLoading,
    beginFullscreenLoading: operations.beginFullscreenLoading,
    waitFor: operations.waitFor,

    scenePlan: planner.scenePlan,
    sceneScope: planner.sceneScope,
    pageConditionSets,
    sceneJourney,
    pageScene: planner.pageScene,
    sectionScenes: planner.sectionScenes,
    chooseJourney: planner.chooseJourney,
    conditionIn: (scope) => outcomeIn(scope).outcome,
    choosePage: planner.choosePage,
    setSectionScene: planner.setSectionScene,
    resetSceneTab: planner.resetSceneTab,
    restoreScenePlan: (plan) =>
      planner.restoreScenePlan(plan, new Set(routeRegistry.allRoutes.keys())),
    designNotice,

    pagePresentation,
    pageOwnsHomeIndicator,
    publishPagePresentation,
    setPageTitle: (title: string | null) => {
      pageTitle.value = title || null;
    },
    // Source, project (MASTER when the original is showing), then the page and its case.
    pageReference: computed(() => {
      const route = router.route.value;
      const flag = pack.pageReferences.flag?.read(ctx as unknown as StudioContext) ?? false;
      try {
        const inRegistry = pack.pageReferences.registry.pages.some((p) => p.route === route);
        const model = inRegistry
          ? pack.pageReferences
          : withProjectPages(pack.pageReferences, pack.id, [{ route }]);
        const page = encodePageReference(model, {
          route,
          presetId: startingData.value,
          stateId: planner.pageScene.value,
          journeyId: sceneJourney.value,
          presentationId: pagePresentation.value,
          previousRoute: router.previousRoute.value,
          flag,
        });
        // A project's own page (p.<slug>.<page>) names its project itself.
        const branch = route.startsWith("p.")
          ? route.split(".")[1]
          : projectId.value && !originalOnly.value
            ? projectId.value
            : null;
        return page && scopePageReference(pack.id, branch, page);
      } catch {
        return null;
      }
    }),
    pageReferenceFull: computed(() => {
      const base = ctx.pageReference.value;
      if (!base) return null;
      // Include non-default secondary condition sets and non-default section states alongside the
      // visible phone environment. Stay compact (bare permanent ID) when everything is at default.
      const extraConds: Record<string, string> = {};
      for (const set of pageConditionSets.value) {
        if (set === planner.sceneScope.value) continue;
        const picked = outcomeIn(set).outcome;
        const defaultId = pack.scenarios.journeyChoices(set)[0]?.id;
        if (picked && picked !== defaultId) extraConds[set] = picked;
      }
      const activeSections: Record<string, string> = {};
      for (const [slot, st] of Object.entries(planner.sectionScenes.value)) {
        if (st && st !== "ready") activeSections[slot] = st;
      }
      const defaultLocale = pack.locales[0]?.id ?? "en";
      const defaultTextSize = designSystem.textSizeSteps?.[0]?.id ?? "regular";
      const defaultDevice = initialDevice.id;
      const isDefaultView =
        os.platform.value === "ios" &&
        device.value.id === defaultDevice &&
        lang.activeLocale.value.id === defaultLocale &&
        textSize.value === defaultTextSize &&
        appearance.value === "light" &&
        !os.isOffline.value &&
        Object.keys(extraConds).length === 0 &&
        Object.keys(activeSections).length === 0;
      if (isDefaultView) return base;
      return appendPageViewContext(base, {
        platform: os.platform.value,
        device: device.value.id,
        locale: lang.activeLocale.value.id,
        textSize: textSize.value,
        appearance: appearance.value,
        offline: os.isOffline.value || undefined,
        conditions: Object.keys(extraConds).length ? extraConds : undefined,
        sections: Object.keys(activeSections).length ? activeSections : undefined,
      });
    }),
    toast,
    showToast,
    dismissToast,
    studioToast,
    showStudioToast,
    dismissStudioToast,

    runFromStart: resets.runFromStart,
    refreshPage: resets.refreshPage,
    previousStep,
    canPreviousStep: checkpoints.canPreviousStep,
    clearCache: resets.clearCache,
    clearTransientState,
    runRevision: resets.runRevision,
    suspendPreview: resets.suspendPreview,
    setPreviewViewport: (el) => {
      previewViewport = el;
    },

    projectId,
    projectName,
    projectList,
    originalOnly,
    arrivalFocus,
    comparing,
    compareShown,
    compareCrowded,
    masterScreen,
    snapshot,
    switchProject: async (slug) => {
      // "Show original" lasts while the designer walks the phone (taps, Back, Home); going to
      // another project or to Master ends it, so two phones never appear unasked (owner,
      // 2026-12-11).
      if (slug !== projectId.value) comparing.value = false;
      if (projectHooks.switchProject) {
        await projectHooks.switchProject(slug);
      } else {
        projectId.value = slug;
        projectName.value = slug ?? `${pack.name} Master`;
      }
      overrideTick.value += 1;
    },
    saveProject: async () => {
      if (projectHooks.saveProject) return projectHooks.saveProject();
      return false;
    },
    storageNotice,
    setProjectHooks: (hooks) => {
      projectHooks = { ...projectHooks, ...hooks };
      overrideTick.value += 1;
    },

    os,
    locale: lang.activeLocale,
    locales: lang.locales,
    setLanguage: lang.setLanguage,
    t: lang.t,
    studioText,
    device,
    devices,
    setDevice,
    textSize,
    setTextSize,
    appAppearance,
    setAppAppearance,
    appearance,
    hasDarkAppearance,
    previewScaleMode,
    previewHeight,
    phoneScale,
    pageNameOnTop,

    dispose: () => {
      stopPlatformDeviceSync();
      clearTimeout(toastTimer);
      clearTimeout(studioToastTimer);
      os.dispose();
      operations.dispose();
      router.dispose();
    },
  };

  // Expose project route registration cleanly via internal helper symbol or method.
  (ctx as unknown as { __registerProjectRoute: typeof routeRegistry.registerProjectRoute }).__registerProjectRoute =
    (entry) => {
      const ok = routeRegistry.registerProjectRoute(entry);
      if (ok) {
        routeListVersion.value += 1;
        // The address may name this page: it was unknown when the router first read it.
        router.syncFromHash();
      }
      return ok;
    };

  if (pack.extend) {
    const extras = pack.extend(ctx as unknown as StudioContext);
    if (extras && typeof extras === "object") {
      Object.assign(extendedPack, extras);
    }
  }

  return ctx;
}

function readPath(obj: Record<string, unknown>, dotted: string): unknown {
  return dotted.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

const clonePlain = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
