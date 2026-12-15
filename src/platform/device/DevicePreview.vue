<script setup lang="ts">
import { captureScroll, restoreScroll, type ScrollMemory } from "../engine/navigation/scrollMemory";
import {
  computed,
  markRaw,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  watch,
  type Component,
} from "vue";
import { SheetPortalKey, useStudioContext } from "../app/context";
import {
  SCROLL_ANCHOR_ATTR,
  SCROLL_PINNED_END_ATTR,
  SCROLL_VIEWPORT_ATTR,
} from "../app/AppBottomBar";
import type { AppChrome } from "../app/types";
import { closeTopSheet, sheetOpen } from "../app/sheetStack";
import { resolvePagePolicy } from "../engine/presentation/pagePolicy";
import PageStateLayer from "./PageStateLayer.vue";
import OsStatusBar from "../os/OsStatusBar.vue";
import OsHomeBar, { type GestureProgressPayload } from "../os/OsHomeBar.vue";
import OsHomeScreen from "../os/OsHomeScreen.vue";
import OsSettingsScreen from "../os/OsSettingsScreen.vue";
import OsTaskSwitcher from "../os/OsTaskSwitcher.vue";
import OsKeyboard from "../os/OsKeyboard.vue";
import OsIcon from "../os/OsIcon.vue";
import OsPermissionDialog from "../os/OsPermissionDialog.vue";
import OsNotificationBanner from "../os/OsNotificationBanner.vue";
import { replayMotion } from "../app/arrival";
import { usePhoneScale } from "./usePhoneScale";
import { bodyInset } from "./previewScale";
import { navBarFor, sideButtonsFor, tabBarHeightFor } from "./phoneBody";
import { usePhoneDragScroll } from "./usePhoneDragScroll";
import { usePhoneKeyboard } from "./usePhoneKeyboard";
import { useStatusBarContrast } from "./useStatusBarContrast";
import EmptyPageNotice from "./EmptyPageNotice.vue";

defineOptions({ name: "StudioDevicePreview" });

const studio = useStudioContext();

const containerRef = ref<HTMLElement | null>(null);
const viewportRef = ref<HTMLElement | null>(null);
const baseScrollViewportRef = ref<HTMLElement | null>(null);
const overlayScrollViewportRef = ref<HTMLElement | null>(null);
const bottomChromeRef = ref<HTMLElement | null>(null);
const basePageBottomRef = ref<HTMLElement | null>(null);
const overlayPageBottomRef = ref<HTMLElement | null>(null);
const toastBottomInset = ref(0);
// The strip under the tab bar (home-indicator area) wears the tab bar's own fill, whatever colour
// the design system gives the bar; a different white there shows as a seam (owner, 2026-12-10).
const tabBarFill = ref<string>();
watch(
  [bottomChromeRef, () => studio.designSystem.id],
  ([chrome]) => {
    const bar = chrome?.firstElementChild;
    const fill = bar ? getComputedStyle(bar).backgroundColor : "";
    tabBarFill.value = fill && fill !== "rgba(0, 0, 0, 0)" && fill !== "transparent" ? fill : undefined;
  },
  { flush: "post" },
);
const sheetHostRef = ref<HTMLElement | null>(null);
const scrolledPastHeader = ref(false);
const headerCollapseProgress = ref(0);

interface BaseScreenSnapshot {
  route: string;
  component: Component | null;
  key: string;
  chrome: AppChrome;
  title: string;
  isRoot: boolean;
}

interface ExpandOriginMetrics {
  top: number;
  left: number;
  width: number;
  height: number;
  radius: string;
  label: string;
}

const isExpandOverlay = computed(
  () => !studio.isRoot.value && studio.routeChrome.value.presentation === "expand",
);
const scrollViewportRef = computed<HTMLElement | null>(() =>
  isExpandOverlay.value && overlayScrollViewportRef.value
    ? overlayScrollViewportRef.value
    : baseScrollViewportRef.value,
);
const capturedExpandOrigin = ref<ExpandOriginMetrics | null>(null);
const baseSnapshot = shallowRef<BaseScreenSnapshot | null>(null);

provide(SheetPortalKey, sheetHostRef);
const gesture = ref<GestureProgressPayload>({
  active: false,
  dragY: 0,
  willOpenSwitcher: false,
});

const ds = computed(() => studio.designSystem);
/** The top safe area: the phone's own when it has one (real iPhones), else the design system's. */
const safeTop = computed(() => studio.device.value.safeTop ?? ds.value.device.safeTop);
const safeBottom = computed(() => studio.device.value.safeBottom ?? ds.value.device.safeBottom);
const tabBarHeight = computed(() => tabBarHeightFor(bodyPlatform.value));
const navBar = computed(() => navBarFor(bodyPlatform.value));
const chrome = computed(() => studio.routeChrome.value);
const policy = computed(() => resolvePagePolicy(studio.pageScene.value));
const isSheetBlocking = computed(
  () => policy.value.surface === "sheet" && policy.value.blocksContent,
);
const osSurface = computed(() => studio.os.surface.value);
const kbVisible = computed(() => studio.os.keyboard.value.visible);
const kbInset = computed(() =>
  kbVisible.value ? studio.os.keyboard.value.insetHeight : 0,
);

const isAppInert = computed(
  () =>
    isSheetBlocking.value ||
    sheetOpen.value ||
    Boolean(studio.os.activePrompt.value),
);
const contrast = useStatusBarContrast(viewportRef);
watch(
  () => [studio.route.value, chrome.value, studio.pageScene.value, studio.sectionScenes.value, osSurface.value, studio.appearance.value],
  () => void nextTick(contrast.recheck),
  { deep: true },
);
const statusBarLight = computed(() => {
  if (osSurface.value === "home" || osSurface.value === "switcher") {
    return studio.os.platform.value === "ios";
  }
  if (osSurface.value === "settings") return false;
  // Over a plain surface the bar follows it; over a picture, the page's choice.
  if (contrast.under.value === "light") return false;
  if (contrast.under.value === "dark") return true;
  return Boolean(chrome.value.light);
});
const homeBarLight = computed(() => {
  if (kbVisible.value) return false;
  if (osSurface.value === "home" || osSurface.value === "switcher") {
    return studio.os.platform.value === "ios";
  }
  if (osSurface.value === "settings") return false;
  // An app in dark: everything under the indicator is dark, sheets included.
  if (studio.appearance.value === "dark") return true;
  // A floating sheet's foot sits under the indicator (8 pt gap, like iOS 26), so it reads dark.
  if (sheetOpen.value) return false;
  return Boolean(chrome.value.lightIndicator);
});

// A project page standing in for a tab's home screen lights that tab and keeps that tab bound to
// the active A/B variant while switching between bottom tabs.
const activeTabId = computed(
  () => studio.allRoutes.value.find((r) => r.id === activeBase.value.route)?.tab ?? activeBase.value.route,
);
const tabRouteMemory = new Map<string, string>();
watch(
  () => [studio.projectId.value, studio.originalOnly.value, studio.pack.id] as const,
  () => {
    tabRouteMemory.clear();
  },
);
watch(
  () => [studio.route.value, studio.allRoutes.value.length] as const,
  ([routeId]) => {
    if (studio.originalOnly.value) return;
    const entry = studio.allRoutes.value.find((r) => r.id === routeId);
    if (entry?.tab && studio.pack.rootScreens.some((s) => s.id === entry.tab)) {
      tabRouteMemory.set(entry.tab, entry.id);
    } else if (studio.pack.rootScreens.some((s) => s.id === routeId)) {
      tabRouteMemory.set(routeId, routeId);
    }
  },
  { immediate: true },
);
function selectTab(tabId: string) {
  const remembered = tabRouteMemory.get(tabId);
  const target =
    remembered &&
    !studio.originalOnly.value &&
    studio.allRoutes.value.some((r) => r.id === remembered)
      ? remembered
      : tabId;
  studio.navigate(target, false);
}

const tabItems = computed(() =>
  studio.pack.rootScreens.map((screen) => ({
    id: screen.id,
    label: studio.t(screen.label),
  })),
);

const { recomputeScale } = usePhoneScale(containerRef, studio);
const { isDragging, onPointerDown, onClickCapture } = usePhoneDragScroll(
  scrollViewportRef,
  studio,
);
const kb = usePhoneKeyboard(viewportRef, studio);

// System Edge-Swipe Back Gesture (Android 15: left or right edge; iOS 18: left edge)
const edgeBack = ref<{
  side: "left" | "right";
  progress: number;
  y: number;
} | null>(null);
let edgeStart: { side: "left" | "right"; x: number; y: number } | null = null;

function canNavigateBack(): boolean {
  if (osSurface.value === "settings") {
    return (
      studio.os.settingsStack.value.length > 1 ||
      studio.os.returnedFromApp.value
    );
  }
  if (osSurface.value === "app") {
    // Android: back closes an open sheet or modal. iOS: sheets, vertical modals, and expand
    // search overlays dismiss via drag-down or their close button, not a left-edge swipe.
    if (sheetOpen.value) return studio.os.platform.value === "android";
    if (
      (chrome.value.presentation === "modal" || chrome.value.presentation === "expand") &&
      studio.os.platform.value === "ios"
    ) {
      return false;
    }
    return studio.history.value.length > 1;
  }
  return false;
}

function performSystemBack() {
  if (osSurface.value === "settings") {
    if (!studio.os.popSettingsRoute()) {
      if (studio.os.returnedFromApp.value) studio.os.openApp();
      else studio.os.goHome();
    }
    return;
  }
  if (osSurface.value === "app") {
    if (closeTopSheet()) return;
    studio.back();
  }
}

function onViewportPointerDown(event: PointerEvent) {
  kb.dismissOnOutsideTap(event);
  const vp = viewportRef.value;
  if (vp && event.button === 0 && canNavigateBack()) {
    const rect = vp.getBoundingClientRect();
    const scale = studio.phoneScale.value || 1;
    const localX = (event.clientX - rect.left) / scale;
    const localY = (event.clientY - rect.top) / scale;
    const edgeZone = 18;
    if (localY > 56 && localY < studio.device.value.h - 40) {
      if (localX <= edgeZone) {
        edgeStart = { side: "left", x: event.clientX, y: localY };
        return;
      }
      if (
        studio.os.platform.value === "android" &&
        localX >= studio.device.value.w - edgeZone
      ) {
        edgeStart = { side: "right", x: event.clientX, y: localY };
        return;
      }
    }
  }
  onPointerDown(event);
}

function onEdgePointerMove(event: PointerEvent) {
  if (!edgeStart) return;
  const scale = studio.phoneScale.value || 1;
  const rawDx = (event.clientX - edgeStart.x) / scale;
  const inward = edgeStart.side === "left" ? rawDx : -rawDx;
  if (inward > 4) {
    edgeBack.value = {
      side: edgeStart.side,
      progress: Math.min(1, inward / 56),
      y: edgeStart.y,
    };
  } else {
    edgeBack.value = null;
  }
}

function onEdgePointerUp() {
  if (!edgeStart) return;
  const armed = Boolean(edgeBack.value && edgeBack.value.progress >= 0.85);
  edgeStart = null;
  edgeBack.value = null;
  if (armed) performSystemBack();
}

// End-anchored screens (data-scroll-anchor="end", e.g. chat threads) open on their newest item
// and stay pinned to the end across layout, bottom-bar, keyboard, and send updates. If the user
// scrolls up to read older history, incoming growth leaves them there; submitting a form (sending)
// re-pins to the end (iOS Messages / Android Messages behaviour).
let pinnedToEnd = false;
let programmaticScrollUntil = 0;
let observedSlotEl: HTMLElement | null = null;
let baseScrollViewportKey: string | null = null;
let basePageBottomKey: string | null = null;

function isEndAnchored(el: HTMLElement | null): boolean {
  return Boolean(el?.querySelector(`[${SCROLL_ANCHOR_ATTR}="end"]`));
}

function setPinnedEndState(el: HTMLElement | null, pinned: boolean) {
  pinnedToEnd = pinned;
  if (!el) return;
  if (pinned && isEndAnchored(el)) el.setAttribute(SCROLL_PINNED_END_ATTR, "true");
  else el.removeAttribute(SCROLL_PINNED_END_ATTR);
}

function snapViewportToEnd(el: HTMLElement | null) {
  if (!el || !pinnedToEnd) return;
  programmaticScrollUntil = performance.now() + 80;
  el.scrollTop = el.scrollHeight;
}

function anchorViewportToEnd(el: HTMLElement | null) {
  if (!el) return;
  setPinnedEndState(el, true);
  snapViewportToEnd(el);
  void nextTick(() => {
    if (scrollViewportRef.value !== el || !pinnedToEnd) return;
    snapViewportToEnd(el);
    requestAnimationFrame(() => {
      if (scrollViewportRef.value !== el || !pinnedToEnd) return;
      snapViewportToEnd(el);
    });
  });
}

const viewportResize =
  typeof ResizeObserver === "undefined"
    ? null
    : new ResizeObserver(() => {
        const el = scrollViewportRef.value;
        if (el && pinnedToEnd) snapViewportToEnd(el);
      });

watch(scrollViewportRef, (el, old) => {
  if (old) {
    viewportResize?.unobserve(old);
    old.removeAttribute(SCROLL_PINNED_END_ATTR);
  }
  if (observedSlotEl) {
    viewportResize?.unobserve(observedSlotEl);
    observedSlotEl = null;
  }
  if (el) {
    viewportResize?.observe(el);
    const slot = el.querySelector<HTMLElement>(".device-page-slot");
    if (slot) {
      viewportResize?.observe(slot);
      observedSlotEl = slot;
    }
    if (isEndAnchored(el)) {
      anchorViewportToEnd(el);
      return;
    }
  }
  setPinnedEndState(el, false);
});

function onBaseScreenAfterEnter() {
  const el = scrollViewportRef.value;
  if (el && isEndAnchored(el) && pinnedToEnd) {
    anchorViewportToEnd(el);
  }
}

function onScreenFormSubmit(event: Event) {
  const layer = event.currentTarget as HTMLElement | null;
  const vp = layer?.querySelector<HTMLElement>(`[${SCROLL_VIEWPORT_ATTR}]`) ?? null;
  if (vp && isEndAnchored(vp)) {
    anchorViewportToEnd(vp);
  }
}

function onViewportScroll(event: Event) {
  const el = event.target as HTMLElement | null;
  if (!el) return;
  if (performance.now() > programmaticScrollUntil) {
    const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 24;
    setPinnedEndState(el, atEnd);
  }
  const threshold = chrome.value.headerCollapseAt ?? 48;
  scrolledPastHeader.value = el.scrollTop >= threshold;
  headerCollapseProgress.value =
    threshold > 0 ? Math.min(1, Math.max(0, el.scrollTop / threshold)) : 0;
}

// Live physical lift & scale while dragging the bottom gesture pill upward
const activeSurfaceGestureStyle = computed(() => {
  if (!gesture.value.active || gesture.value.dragY <= 2) return undefined;
  if (osSurface.value === "home" || osSurface.value === "switcher")
    return undefined;
  const d = Math.min(180, gesture.value.dragY);
  const scale = 1 - Math.min(0.28, d / 540);
  const liftY = -Math.round(d * 0.42);
  const radius = Math.round(Math.min(34, d * 0.35));
  return {
    transform: `translateY(${liftY}px) scale(${scale})`,
    borderRadius: `${radius}px`,
    boxShadow: "0 20px 44px rgb(0 0 0 / 34%)",
    transition: "none",
  };
});

// The keyboard belongs to the app window: it lifts and shrinks with the card, clipped to its corners.
// A sheet pulled down carries the keyboard down with it, in step.
const keyboardGestureStyle = computed(() => {
  const s = activeSurfaceGestureStyle.value;
  if (!s) {
    const { sheetPush = 0, sheetPushEase } = studio.os.keyboard.value;
    return {
      transform: `translateY(${sheetPush}px)`,
      transition: sheetPushEase ? `transform ${sheetPushEase}` : "none",
    };
  }
  return { transform: s.transform, clipPath: `inset(0 round ${s.borderRadius})` };
});

onMounted(() => {
  studio.setPreviewViewport(scrollViewportRef.value);
  window.addEventListener("pointermove", onEdgePointerMove);
  window.addEventListener("pointerup", onEdgePointerUp);
  window.addEventListener("pointercancel", onEdgePointerUp);
});

watch(scrollViewportRef, (el) => {
  studio.setPreviewViewport(el);
});

const screenKey = computed(
  () =>
    `${studio.route.value}:${studio.runRevision.value}:${studio.os.appProcessRevision.value}`,
);

function fallbackBaseSnapshot(): BaseScreenSnapshot {
  const home =
    studio.pack.rootScreens.find((s) => s.id === studio.pack.homeRoute) ??
    studio.pack.rootScreens[0];
  return {
    route: home?.id ?? studio.pack.homeRoute,
    component: home ? markRaw(home.component) : null,
    key: `${home?.id ?? studio.pack.homeRoute}:${studio.runRevision.value}:${studio.os.appProcessRevision.value}`,
    chrome: home?.chrome ? { ...home.chrome } : {},
    title: home ? studio.t(home.label) : "",
    isRoot: true,
  };
}

watch(
  [
    () => studio.route.value,
    () => studio.runRevision.value,
    () => studio.os.appProcessRevision.value,
    () => studio.activeComponent.value,
    () => studio.routeTitle.value,
    // A page can change how its top meets the status bar (setPageChrome), after it loads.
    () => chrome.value.stickyHeader,
    () => chrome.value.scrollUnderStatus,
    isExpandOverlay,
  ],
  () => {
    if (isExpandOverlay.value) {
      if (!baseSnapshot.value) baseSnapshot.value = fallbackBaseSnapshot();
      return;
    }
    baseSnapshot.value = {
      route: studio.route.value,
      component: studio.activeComponent.value
        ? markRaw(studio.activeComponent.value)
        : null,
      key: screenKey.value,
      chrome: { ...chrome.value },
      title: studio.routeTitle.value,
      isRoot: studio.isRoot.value,
    };
  },
  { immediate: true },
);

const activeBase = computed<BaseScreenSnapshot>(
  () => baseSnapshot.value ?? fallbackBaseSnapshot(),
);

// Back returns a screen to where it was scrolled when it was left, as a real app does.
// Bounded LRU cap + cleared on cold reset / branch switch so long sessions never grow RAM.
const MAX_SCROLL_MEMORY = 32;
const scrollMemory = new Map<string, ScrollMemory>();
let lastDepth = studio.history.value.length;

watch(
  () => [studio.runRevision.value, studio.os.appProcessRevision.value, studio.projectId.value, studio.originalOnly.value],
  () => {
    scrollMemory.clear();
    lastDepth = studio.history.value.length;
  },
);

watch(
  () => studio.route.value,
  (to, from) => {
    const depth = studio.history.value.length;
    const leaving = baseScrollViewportRef.value;
    if (leaving && depth > lastDepth) {
      const key = `${lastDepth}:${from}`;
      if (scrollMemory.has(key)) scrollMemory.delete(key);
      scrollMemory.set(key, captureScroll(leaving));
      while (scrollMemory.size > MAX_SCROLL_MEMORY) {
        const oldest = scrollMemory.keys().next().value;
        if (!oldest) break;
        scrollMemory.delete(oldest);
      }
    }
    const returning = depth < lastDepth ? scrollMemory.get(`${depth}:${to}`) : undefined;
    if (depth <= lastDepth) {
      for (const key of [...scrollMemory.keys()]) {
        if (Number(key.slice(0, key.indexOf(":"))) >= depth) scrollMemory.delete(key);
      }
    }
    lastDepth = depth;
    if (returning) {
      void nextTick(() => {
        if (baseScrollViewportRef.value) restoreScroll(baseScrollViewportRef.value, returning);
      });
    }
    if (studio.os.surface.value !== "app") studio.os.openApp();
    // Before the screens swap: hold a closing expand card at its on-screen size, so the keyboard
    // and bottom bar leaving cannot stretch it under its shrinking clip (a white box).
    const closing = containerRef.value?.querySelector<HTMLElement>(".device-expand-layer [data-expand-target]");
    if (closing) {
      closing.style.height = `${closing.offsetHeight}px`;
      closing.style.flex = "none";
    }
    studio.os.closeKeyboard();
    if (!isExpandOverlay.value) {
      scrolledPastHeader.value = false;
      headerCollapseProgress.value = 0;
      // A new page opens at its top; Back restores where the page was (above). This compared the
      // screen snapshot's route, but that watcher runs first and has already moved to the new
      // page, so a pushed page kept the old page's scroll (owner, 2026-12-11: Extras → Review).
      if (baseScrollViewportRef.value && to !== from && !returning) {
        if (isEndAnchored(baseScrollViewportRef.value)) {
          anchorViewportToEnd(baseScrollViewportRef.value);
        } else {
          baseScrollViewportRef.value.scrollTop = 0;
        }
      }
    }
    requestAnimationFrame(recomputeScale);
  },
);

onBeforeUnmount(() => {
  window.removeEventListener("pointermove", onEdgePointerMove);
  window.removeEventListener("pointerup", onEdgePointerUp);
  window.removeEventListener("pointercancel", onEdgePointerUp);
  studio.setPreviewViewport(null);
  viewportResize?.disconnect();
  toastChromeResize?.disconnect();
});

/** The body follows the platform being shown and the roundness of the chosen device's display. */
const bodyPlatform = computed(() => (studio.os.platform.value === "android" ? "android" : "ios"));
const bodyRadius = computed(() => studio.device.value.radius ?? (bodyPlatform.value === "android" ? 34 : 47));

const inset = computed(() => bodyInset(studio.device.value));
/** iPhone SE: a home button instead of the home pill. */
const sideButtons = computed(() => sideButtonsFor(studio.device.value, bodyPlatform.value));
const homeButton = computed(() => bodyPlatform.value === "ios" && Boolean(studio.device.value.homeButton));
const frameOuterW = computed(() =>
  Math.round((studio.device.value.w + inset.value.x * 2) * studio.phoneScale.value),
);
const frameOuterH = computed(() =>
  Math.round((studio.device.value.h + inset.value.y * 2) * studio.phoneScale.value),
);
const useStackedPushedLayout = computed(
  () => !activeBase.value.isRoot && !activeBase.value.chrome.scrollUnderStatus,
);
const useSolidStatusCap = computed(
  () =>
    activeBase.value.isRoot &&
    (Boolean(activeBase.value.chrome.stickyHeader) ||
      Boolean(activeBase.value.chrome.collapsingHeader)),
);
// Real iOS & Android keyboards cover the tab bar while typing.
const showTabBar = computed(
  () =>
    !kbVisible.value &&
    tabItems.value.length > 1 &&
    activeBase.value.isRoot &&
    Boolean(ds.value.chrome.TabBar),
);
const isModalRoute = computed(
  () => !activeBase.value.isRoot && activeBase.value.chrome.presentation === "modal",
);
const showFloatingHeader = computed(
  () =>
    activeBase.value.chrome.headerSurface === "floating" &&
    !scrolledPastHeader.value,
);

// "Play Animation Again" (Journey tab) remounts the page in place: it comes in as it does when opened.
const arrivalReplay = replayMotion(studio);

const pageTransitionName = computed(() => {
  const osPrefix = studio.os.platform.value === "android" ? "md" : "ios";
  const dir = arrivalReplay.value
    ? activeBase.value.chrome.presentation === "modal" ? "modal-open" : "push"
    : studio.transitionName.value;
  if (dir === "modal-open") return `nav-${osPrefix}-modal-open`;
  if (dir === "modal-close") return `nav-${osPrefix}-modal-close`;
  if (dir === "push") return `nav-${osPrefix}-push`;
  if (dir === "pop") return `nav-${osPrefix}-pop`;
  // "continue" (steps sharing one top bar) and tab switches both change the page in place: a short
  // fade, the bar drawn the same on both so it stays still.
  return `nav-${osPrefix}-tab`;
});

function closeModalOrRoute() {
  if (!studio.back()) studio.closeTo("default");
}

function setBaseScrollViewportEl(el: unknown, key: string) {
  if (el instanceof HTMLElement) {
    baseScrollViewportKey = key;
    baseScrollViewportRef.value = el;
  } else if (key === baseScrollViewportKey) {
    baseScrollViewportKey = null;
    baseScrollViewportRef.value = null;
  }
}

function setOverlayScrollViewportEl(el: unknown) {
  overlayScrollViewportRef.value = el instanceof HTMLElement ? el : null;
}

function setBasePageBottomEl(el: unknown, key: string) {
  if (el instanceof HTMLElement) {
    basePageBottomKey = key;
    basePageBottomRef.value = el;
  } else if (key === basePageBottomKey) {
    basePageBottomKey = null;
    basePageBottomRef.value = null;
  }
}

function measureToastBottomInset() {
  const safeBottomPx = safeBottom.value;
  const activePageBottomEl = isExpandOverlay.value
    ? overlayPageBottomRef.value
    : basePageBottomRef.value;
  const pageBottomH = activePageBottomEl?.offsetHeight ?? 0;

  if (kbInset.value > 0) {
    toastBottomInset.value = kbInset.value + pageBottomH;
    return;
  }

  if (isExpandOverlay.value) {
    toastBottomInset.value = pageBottomH > 0 ? pageBottomH : safeBottomPx;
    return;
  }

  const tabChromeH = showTabBar.value
    ? (bottomChromeRef.value?.offsetHeight ?? 0)
    : 0;
  const occupied = tabChromeH + pageBottomH;
  toastBottomInset.value = occupied > 0 ? occupied : safeBottomPx;
}

const toastChromeResize =
  typeof ResizeObserver === "undefined"
    ? null
    : new ResizeObserver(() => {
        measureToastBottomInset();
      });

watch(
  [bottomChromeRef, basePageBottomRef, overlayPageBottomRef],
  (els, oldEls) => {
    for (const old of oldEls ?? []) {
      if (old) toastChromeResize?.unobserve(old);
    }
    for (const el of els) {
      if (el) toastChromeResize?.observe(el);
    }
    measureToastBottomInset();
  },
  { immediate: true },
);

watch(
  [
    showTabBar,
    kbInset,
    isExpandOverlay,
    safeBottom,
    () => activeBase.value.key,
    () => studio.textSize.value,
    () => studio.toast.value?.id,
  ],
  () => {
    measureToastBottomInset();
    void nextTick(measureToastBottomInset);
  },
  { immediate: true },
);

function measureOriginElement(el: HTMLElement): ExpandOriginMetrics | null {
  const vp = viewportRef.value;
  if (!vp) return null;
  const scale = studio.phoneScale.value || 1;
  const vpRect = vp.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return null;
  const label =
    el.getAttribute("data-expand-label")?.trim() ||
    el.querySelector("strong")?.textContent?.trim() ||
    "Search";
  return {
    top: (rect.top - vpRect.top) / scale,
    left: (rect.left - vpRect.left) / scale,
    width: rect.width / scale,
    height: rect.height / scale,
    radius: getComputedStyle(el).borderRadius || "28px",
    label,
  };
}

function resolveExpandOrigin(): ExpandOriginMetrics {
  const liveEl = viewportRef.value?.querySelector<HTMLElement>(
    ".device-base-layer [data-expand-origin]",
  );
  if (liveEl) {
    const measured = measureOriginElement(liveEl);
    if (measured) return measured;
  }
  if (capturedExpandOrigin.value) return capturedExpandOrigin.value;
  return {
    top: safeTop.value + 10,
    left: 20,
    width: studio.device.value.w - 40,
    height: 54,
    radius: "28px",
    label: "Search",
  };
}

function handleViewportClickCapture(event: MouseEvent) {
  const target = event.target as HTMLElement | null;
  const originEl = target?.closest<HTMLElement>("[data-expand-origin]");
  if (originEl) {
    const measured = measureOriginElement(originEl);
    if (measured) capturedExpandOrigin.value = measured;
  }
  onClickCapture(event);
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// Expand presentation. The page's card ([data-expand-target]) is laid out once at full size; its
// first row ([data-expand-anchor]) copies the tapped bar. The card's visible frame (a clip) grows
// from the bar's outline to the whole card while the card slides from the bar to its place, so the
// bar itself appears to grow; nothing reflows. Order (open): backdrop frosts, card grows, content
// fades up, bottom bar rises. Close runs it backwards and clears the frost last.
const EXPAND_CURVE = "cubic-bezier(0.2, 0.85, 0.25, 1)";
const EXPAND_IN = "cubic-bezier(0.4, 0, 1, 1)";

function expandGeometry(overlayEl: HTMLElement) {
  const vp = viewportRef.value;
  const card = overlayEl.querySelector<HTMLElement>("[data-expand-target]");
  if (!vp || !card || prefersReducedMotion() || typeof card.animate !== "function") return null;
  const anchor = overlayEl.querySelector<HTMLElement>("[data-expand-anchor]") ?? card;
  const scale = studio.phoneScale.value || 1;
  const vpRect = vp.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  const a = anchor.getBoundingClientRect();
  const origin = resolveExpandOrigin();
  const aTop = (a.top - c.top) / scale;
  const aLeft = (a.left - c.left) / scale;
  const w = card.offsetWidth;
  const h = card.offsetHeight;
  const dx = origin.left - ((c.left - vpRect.left) / scale + aLeft);
  const dy = origin.top - ((c.top - vpRect.top) / scale + aTop);
  const fromR = parseFloat(origin.radius) || 0;
  const toR = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
  const SHADOW = 32; // the open clip reaches past the card so its shadow is never cut
  const bar: Keyframe = {
    transform: `translate(${dx}px, ${dy}px)`,
    clipPath: `inset(${aTop}px ${w - aLeft - origin.width}px ${h - aTop - origin.height}px ${aLeft}px round ${fromR}px)`,
  };
  const full: Keyframe = {
    transform: "translate(0px, 0px)",
    clipPath: `inset(-${SHADOW}px round ${toR + SHADOW}px)`,
  };
  return {
    card,
    bar,
    full,
    scrim: overlayEl.querySelector<HTMLElement>(".device-expand-scrim"),
    fades: Array.from(overlayEl.querySelectorAll<HTMLElement>("[data-expand-fade]")),
    bottom: overlayEl.querySelector<HTMLElement>("[data-page-bottom]"),
    focus: overlayEl.querySelector<HTMLElement>("[data-expand-autofocus]"),
  };
}

function onExpandEnter(el: Element, done: () => void) {
  const g = expandGeometry(el as HTMLElement);
  if (!g) {
    done();
    return;
  }
  g.scrim?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out" });
  for (const f of g.fades) {
    f.animate(
      [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
      { duration: 260, delay: 150, easing: EXPAND_CURVE, fill: "backwards" },
    );
  }
  g.bottom?.animate(
    [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }],
    { duration: 340, delay: 120, easing: EXPAND_CURVE, fill: "backwards" },
  );
  g.card
    .animate([g.bar, g.full], { duration: 420, easing: EXPAND_CURVE })
    .finished.catch(() => {})
    .finally(() => {
      done();
      // Search starts typing, like tapping a search field on the phone.
      g.focus?.focus({ preventScroll: true });
    });
}

function onExpandLeave(el: Element, done: () => void) {
  const g = expandGeometry(el as HTMLElement);
  if (!g) {
    done();
    return;
  }
  for (const f of g.fades) {
    f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: EXPAND_IN, fill: "forwards" });
  }
  g.bottom?.animate(
    [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(24px)" }],
    { duration: 200, easing: EXPAND_IN, fill: "forwards" },
  );
  // Shrinks back into the bar and eases off as it lands; the frost clears alongside, so the real
  // bar is sharp underneath when the card hands over to it in a short fade (no hard swap).
  const SHRINK = 380;
  const shrink = g.card.animate([g.full, g.bar], { duration: SHRINK, delay: 40, easing: EXPAND_CURVE, fill: "forwards" });
  g.card.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], {
    duration: SHRINK + 60,
    delay: 40,
    fill: "forwards",
  });
  g.scrim?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, delay: 80, easing: "ease-out", fill: "forwards" });
  shrink.finished
    .catch(() => {})
    .then(() => setTimeout(done, 60));
}
</script>

<template>
  <div ref="containerRef" class="device-canvas">
    <div
      class="device-stage-box"
      :style="{ width: frameOuterW + 'px', height: frameOuterH + 'px' }"
    >
      <div
        class="device-frame"
        :class="[
          `device-frame--${bodyPlatform}`,
          { 'device-frame--home-button': homeButton, 'device-frame--pixel': studio.device.value.id.startsWith('pixel') },
        ]"
        :style="{
          width: studio.device.value.w + inset.x * 2 + 'px',
          height: studio.device.value.h + inset.y * 2 + 'px',
          transform: `scale(${studio.phoneScale.value})`,
          '--device-radius': bodyRadius + 'px',
          '--device-inset-x': inset.x + 'px',
          '--device-inset-y': inset.y + 'px',
        }"
      >
        <!-- iPhone SE: earpiece and front camera above the display, the home button below it -->
        <template v-if="homeButton">
          <span class="device-earpiece" aria-hidden="true" />
          <span class="device-front-camera" aria-hidden="true" />
          <button type="button" class="device-home-button" aria-label="Home button" @click="studio.os.goHome()" />
        </template>
        <!-- The body's side buttons, where this phone really has them -->
        <span
          v-for="(key, index) in sideButtons"
          :key="index"
          :class="['device-button', `device-button--${key.side}`]"
          :style="{ top: key.top, height: key.height }"
          aria-hidden="true"
        />
        <div
          ref="viewportRef"
          class="device-viewport"
          :class="{ 'device-viewport--dragging': isDragging }"
          :style="{
            width: studio.device.value.w + 'px',
            height: studio.device.value.h + 'px',
            '--os-safe-top': safeTop + 'px',
          }"
          @pointerdown="onViewportPointerDown"
          @mousedown="kb.keepFocusOnControls"
          @click.capture="handleViewportClickCapture"
          @focusin="kb.onFocusIn"
          @focusout="kb.onFocusOut"
          @dragstart.prevent
        >
          <!-- Backdrop Home wallpaper peeks smoothly behind the card while dragging up on the gesture pill -->
          <div
            v-if="gesture.active && gesture.dragY > 2 && osSurface !== 'home'"
            class="device-os-backdrop"
            aria-hidden="true"
          >
            <OsHomeScreen />
          </div>

          <!-- Explicit product design-system surface boundary -->
          <div
            v-show="osSurface === 'app'"
            class="app-ui device-surface"
            :data-ds="ds.id"
            :data-text-size="studio.textSize.value"
            :data-appearance="studio.appearance.value"
            :lang="studio.locale.value.lang"
            :style="{
              background: activeBase.chrome.background || undefined,
              '--app-header-fill': activeBase.chrome.headerBackground || undefined,
              '--app-safe-top': safeTop + 'px',
              '--app-safe-bottom': safeBottom + 'px',
              '--app-tab-bar-height': tabBarHeight + 'px',
              '--app-nav-height': navBar.height + 'px',
              '--app-nav-button': navBar.button + 'px',
              '--app-nav-inset': navBar.inset + 'px',
              '--app-keyboard-inset': kbInset + 'px',
              '--app-toast-bottom': toastBottomInset + 'px',
              ...(osSurface === 'app' ? activeSurfaceGestureStyle : {}),
            }"
          >
            <div :inert="isAppInert || undefined" class="device-inert-body">
              <div
                class="device-base-layer"
                :inert="isExpandOverlay || undefined"
                :aria-hidden="isExpandOverlay ? 'true' : undefined"
              >
                <div class="device-screen-stack">
                  <Transition
                    :name="pageTransitionName"
                    @after-enter="onBaseScreenAfterEnter"
                  >
                    <div
                      :key="activeBase.key"
                      class="device-screen-layer"
                      data-screen-layer
                      :style="{
                        paddingBottom:
                          !isExpandOverlay && kbInset > 0
                            ? kbInset + 'px'
                            : undefined,
                      }"
                      @submit.capture="onScreenFormSubmit"
                    >
                      <!-- Solid status-bar cap only for root screens with a locked sticky header (uses the sticky header's fill); normal root screens scroll seamlessly through under the status bar -->
                      <div
                        v-if="useSolidStatusCap"
                        class="device-status-cap"
                        :style="{
                          height: safeTop + 'px',
                          background:
                            activeBase.chrome.headerBackground ||
                            'var(--app-surface, var(--app-page-fill, #ffffff))',
                        }"
                        aria-hidden="true"
                      />

                      <!-- Stacked pushed navigation header with status-bar safe area -->
                      <div
                        v-if="useStackedPushedLayout"
                        class="device-pushed-top"
                        :style="{
                          paddingTop: safeTop + 'px',
                          background: showFloatingHeader
                            ? 'transparent'
                            : 'var(--app-header-fill)',
                        }"
                      >
                        <component
                          :is="ds.chrome.NavHeader"
                          :title="activeBase.title"
                          :can-back="!isModalRoute && (studio.history.value.length > 1 || !studio.isRoot.value)"
                          :can-close="isModalRoute"
                          :floating="showFloatingHeader"
                          @back="studio.back()"
                          @close="closeModalOrRoute()"
                        />
                      </div>

                      <div
                        :ref="(el) => setBaseScrollViewportEl(el, activeBase.key)"
                        class="device-scroll-viewport"
                        data-scroll-viewport
                        :data-header-collapsed="scrolledPastHeader ? 'true' : undefined"
                        :style="{
                          '--app-header-collapse': String(headerCollapseProgress),
                          paddingTop:
                            !useStackedPushedLayout && !useSolidStatusCap
                              ? safeTop + 'px'
                              : '0px',
                          paddingBottom:
                            kbVisible ||
                            studio.pageOwnsHomeIndicator.value ||
                            (tabItems.length > 1 && activeBase.isRoot)
                              ? '14px'
                              : safeBottom + 'px',
                        }"
                        @scroll="onViewportScroll"
                      >
                        <EmptyPageNotice v-if="activeBase.component" :route="activeBase.route" />
                        <div
                          v-show="!policy.hidesContent"
                          class="device-page-slot"
                        >
                          <component
                            :is="activeBase.component"
                            v-if="activeBase.component"
                            :data="studio.data.value"
                            @action="studio.dispatchAction"
                          />
                        </div>

                        <PageStateLayer
                          v-if="!isExpandOverlay && policy.surface === 'page'"
                          placement="page"
                        />
                      </div>

                      <!-- Bottom bars a page hands to the platform (AppBottomBar): pinned outside the scroll,
                           above the tab bar or keyboard; the bar pads the home-indicator area in its own fill. -->
                      <div
                        :ref="(el) => setBasePageBottomEl(el, activeBase.key)"
                        v-show="!policy.hidesContent"
                        class="device-page-bottom"
                        data-page-bottom
                        :style="{
                          '--app-bottom-inset':
                            (kbVisible || showTabBar ? 0 : safeBottom) +
                            'px',
                        }"
                      />
                    </div>
                  </Transition>
                </div>

                <!-- Real iOS & Android keyboards cover the app TabBar while typing -->
                <div
                  v-if="showTabBar"
                  ref="bottomChromeRef"
                  class="device-bottom-chrome"
                  :style="{
                    background: tabBarFill ?? 'var(--app-surface, var(--app-header-fill, #ffffff))',
                  }"
                >
                  <component
                    :is="ds.chrome.TabBar"
                    :items="tabItems"
                    :active-id="activeTabId"
                    @select="selectTab"
                  />
                  <div
                    v-if="!studio.pageOwnsHomeIndicator.value"
                    :style="{ height: safeBottom + 'px', flex: 'none' }"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <!-- Expand presentation: the page takes over the screen from its origin bar; the screen underneath stays mounted -->
              <Transition
                :css="false"
                @enter="onExpandEnter"
                @leave="onExpandLeave"
              >
                <div
                  v-if="isExpandOverlay"
                  :key="screenKey"
                  class="device-expand-host"
                >
                  <div class="device-expand-scrim" aria-hidden="true" />
                  <div
                    class="device-expand-layer"
                    data-screen-layer
                    :style="{
                      paddingBottom: kbInset > 0 ? kbInset + 'px' : undefined,
                    }"
                  >
                    <div
                      class="device-expand-status-cap"
                      :style="{ height: safeTop + 'px' }"
                      aria-hidden="true"
                    />
                    <div
                      :ref="setOverlayScrollViewportEl"
                      class="device-scroll-viewport"
                      data-scroll-viewport
                      :style="{ paddingTop: '0px', paddingBottom: '0px' }"
                    >
                      <EmptyPageNotice v-if="studio.activeComponent.value" :route="studio.route.value" />
                      <div
                        v-show="!policy.hidesContent"
                        class="device-page-slot"
                      >
                        <component
                          :is="studio.activeComponent.value"
                          v-if="studio.activeComponent.value"
                          :data="studio.data.value"
                          @action="studio.dispatchAction"
                        />
                      </div>

                      <PageStateLayer
                        v-if="policy.surface === 'page'"
                        placement="page"
                      />
                    </div>

                    <div
                      ref="overlayPageBottomRef"
                      v-show="!policy.hidesContent"
                      class="device-page-bottom"
                      data-page-bottom
                      :style="{
                        '--app-bottom-inset':
                          (kbVisible ? 0 : safeBottom) + 'px',
                      }"
                    />
                  </div>
                </div>
              </Transition>
            </div>

            <!-- Portal target for in-app bottom sheets (anchored to phone viewport, above TabBar & scrolled feed) -->
            <div ref="sheetHostRef" class="device-sheet-host" />

            <PageStateLayer
              v-if="policy.surface === 'sheet'"
              placement="sheet"
            />

            <component
              :is="ds.presentation.FullscreenLoading"
              v-if="studio.fullscreenLoading.value"
            />

            <Transition name="device-toast" mode="out-in">
              <div
                v-if="studio.toast.value"
                :key="studio.toast.value.id"
                class="device-toast-slot"
              >
                <component
                  :is="ds.presentation.Toast"
                  :title="studio.toast.value.title"
                  :duration="studio.toast.value.duration"
                  :tone="studio.toast.value.tone"
                  @dismiss="studio.dismissToast()"
                />
              </div>
            </Transition>
          </div>

          <!-- Mock OS Surfaces: Home Screen, Settings App, Task Switcher -->
          <div v-if="osSurface === 'home'" class="device-os-surface">
            <OsHomeScreen />
          </div>
          <div
            v-else-if="osSurface === 'settings'"
            class="device-os-surface"
            :style="{
              paddingBottom: kbInset > 0 ? kbInset + 'px' : undefined,
              ...activeSurfaceGestureStyle,
            }"
          >
            <OsSettingsScreen />
          </div>
          <div v-else-if="osSurface === 'switcher'" class="device-os-surface">
            <OsTaskSwitcher />
          </div>

          <!-- Native Software Keyboard Overlay (iOS 18 / Android 15 Gboard) -->
          <div
            v-show="osSurface === 'app' || osSurface === 'settings'"
            class="device-os-keyboard-layer"
            :style="keyboardGestureStyle"
          >
            <OsKeyboard
              :can-focus-prev="kb.canFocusPrev.value"
              :can-focus-next="kb.canFocusNext.value"
              @key-char="kb.insertChar"
              @key-backspace="kb.backspace"
              @key-action="kb.triggerAction"
              @focus-prev="kb.focusPrev"
              @focus-next="kb.focusNext"
              @dismiss="kb.dismiss"
            />
          </div>

          <!-- System Edge-Swipe Back Indicator (Android 15 pill / iOS chevron) -->
          <div
            v-if="edgeBack"
            class="device-edge-back"
            :class="[
              edgeBack.side === 'left'
                ? 'device-edge-back--left'
                : 'device-edge-back--right',
              { 'device-edge-back--armed': edgeBack.progress >= 0.85 },
            ]"
            :style="{
              top: edgeBack.y - 20 + 'px',
              transform: `translateX(${(edgeBack.side === 'left' ? 1 : -1) * Math.round(edgeBack.progress * 18)}px) scale(${0.75 + edgeBack.progress * 0.25})`,
            }"
            aria-hidden="true"
          >
            <OsIcon name="ios-chevron-left" :size="16" />
          </div>

          <!-- Live iOS 18 / Android 15 Status Bar -->
          <div class="device-os-status-layer">
            <OsStatusBar :light="statusBarLight" />
          </div>

          <!-- Home bar gesture pill: drag up goes home; a sideways swipe switches between the app and Settings -->
          <div
            v-if="!homeButton"
            class="device-os-home-layer"
            :class="{ 'device-os-home-layer--unseen': osSurface === 'home' && studio.os.platform.value === 'ios' }"
          >
            <OsHomeBar
              :light="homeBarLight"
              @gesture-progress="gesture = $event"
            />
          </div>

          <!-- OS-level Permission Modal & Push Notification Banner -->
          <OsPermissionDialog />
          <OsNotificationBanner />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped src="./device-screen.css"></style>

<style scoped>
/* Scoped directly onto DevicePreview so @scope (.saas-ui) to (.app-ui) never strips layout/scroll from .app-ui */
.device-os-backdrop {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}

/* Border-box: the keyboard inset shrinks the app instead of pushing it past the screen. */
/* Same box as the app surface, so the swipe-home transform moves the keyboard as part of the card. */
.device-os-keyboard-layer {
  position: absolute;
  inset: 0;
  z-index: 50;
  pointer-events: none;
}
.device-os-keyboard-layer > * {
  pointer-events: auto;
}

/* --- iOS UINavigationController Push/Pop Parallax (350ms Apple curve) --- */
.nav-ios-push-enter-active,
.nav-ios-push-leave-active {
  transition:
    transform 350ms cubic-bezier(0.32, 0.72, 0, 1),
    filter 350ms cubic-bezier(0.32, 0.72, 0, 1),
    box-shadow 350ms cubic-bezier(0.32, 0.72, 0, 1);
}
.nav-ios-push-enter-active {
  z-index: 2;
  box-shadow: -12px 0 28px rgb(0 0 0 / 18%);
}
.nav-ios-push-leave-active {
  z-index: 1;
}
.nav-ios-push-enter-from {
  transform: translateX(100%);
}
.nav-ios-push-leave-to {
  transform: translateX(-28%);
  filter: brightness(0.92);
}

.nav-ios-pop-enter-active,
.nav-ios-pop-leave-active {
  transition:
    transform 320ms cubic-bezier(0.32, 0.72, 0, 1),
    filter 320ms cubic-bezier(0.32, 0.72, 0, 1);
}
.nav-ios-pop-enter-active {
  z-index: 1;
}
.nav-ios-pop-leave-active {
  z-index: 2;
  box-shadow: -12px 0 28px rgb(0 0 0 / 18%);
}
.nav-ios-pop-enter-from {
  transform: translateX(-28%);
  filter: brightness(0.92);
}
.nav-ios-pop-leave-to {
  transform: translateX(100%);
}

.nav-ios-tab-enter-active,
.nav-ios-tab-leave-active {
  transition: opacity 120ms ease-out;
}
.nav-ios-tab-enter-from,
.nav-ios-tab-leave-to {
  opacity: 0;
}

/* --- iOS Vertical Modal Presentation (bottom-to-top cover) --- */
.nav-ios-modal-open-enter-active,
.nav-ios-modal-open-leave-active {
  transition:
    transform 360ms cubic-bezier(0.32, 0.72, 0, 1),
    filter 360ms cubic-bezier(0.32, 0.72, 0, 1),
    box-shadow 360ms cubic-bezier(0.32, 0.72, 0, 1);
}
.nav-ios-modal-open-enter-active {
  z-index: 3;
  box-shadow: 0 -10px 28px rgb(0 0 0 / 16%);
}
.nav-ios-modal-open-leave-active {
  z-index: 1;
}
.nav-ios-modal-open-enter-from {
  transform: translateY(100%);
}
.nav-ios-modal-open-leave-to {
  filter: brightness(0.93);
}

.nav-ios-modal-close-enter-active,
.nav-ios-modal-close-leave-active {
  transition:
    transform 300ms cubic-bezier(0.32, 0.72, 0, 1),
    filter 300ms cubic-bezier(0.32, 0.72, 0, 1);
}
.nav-ios-modal-close-enter-active {
  z-index: 1;
}
.nav-ios-modal-close-leave-active {
  z-index: 3;
  box-shadow: 0 -10px 28px rgb(0 0 0 / 16%);
}
.nav-ios-modal-close-enter-from {
  filter: brightness(0.93);
}
.nav-ios-modal-close-leave-to {
  transform: translateY(100%);
}

/* --- Expand presentation (search grows out of a search bar; .md/os-patterns/navigation.md) ---
   The screen underneath stays mounted and turns frosted (blurred, lightened) so you keep your
   place; the page floats on it with a transparent fill and its card grows out of the bar. */
/* Its own stack: the tab bar and status cap (z 20) stay under an expand overlay (z 6). */

.device-expand-host {
  position: absolute;
  inset: 0;
  z-index: 6;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.device-expand-scrim {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: color-mix(in srgb, var(--app-page-fill, #ffffff) 58%, transparent);
  -webkit-backdrop-filter: blur(22px) saturate(1.2);
  backdrop-filter: blur(22px) saturate(1.2);
  pointer-events: none;
}

.device-expand-layer {
  position: relative;
  z-index: 1;
  box-sizing: border-box;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: padding-bottom 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.device-expand-status-cap {
  flex: none;
}

/* The page fills exactly the space above its bottom bar, so a card can scroll inside itself
   and nothing ever passes under the bar. */
.device-expand-layer .device-page-slot {
  height: 100%;
}
.device-expand-layer .device-page-slot > :only-child {
  flex: 1 1 0;
  min-height: 0;
}

/* --- Android Material 3 Shared Axis X & Fade-Through (Emphasized curve) --- */
.nav-md-push-enter-active,
.nav-md-push-leave-active {
  transition:
    transform 320ms cubic-bezier(0.05, 0.7, 0.1, 1),
    opacity 240ms cubic-bezier(0.05, 0.7, 0.1, 1);
}
.nav-md-push-enter-active {
  z-index: 2;
}
.nav-md-push-leave-active {
  z-index: 1;
}
.nav-md-push-enter-from {
  transform: translateX(28px) scale(0.985);
  opacity: 0;
}
.nav-md-push-leave-to {
  transform: translateX(-18px);
  opacity: 0;
}

.nav-md-pop-enter-active,
.nav-md-pop-leave-active {
  transition:
    transform 280ms cubic-bezier(0.05, 0.7, 0.1, 1),
    opacity 220ms cubic-bezier(0.05, 0.7, 0.1, 1);
}
.nav-md-pop-enter-active {
  z-index: 1;
}
.nav-md-pop-leave-active {
  z-index: 2;
}
.nav-md-pop-enter-from {
  transform: translateX(-18px);
  opacity: 0.35;
}
.nav-md-pop-leave-to {
  transform: translateX(28px) scale(0.985);
  opacity: 0;
}

.nav-md-tab-enter-active,
.nav-md-tab-leave-active {
  transition:
    opacity 150ms cubic-bezier(0.2, 0, 0, 1),
    transform 150ms cubic-bezier(0.2, 0, 0, 1);
}
.nav-md-tab-enter-from {
  opacity: 0;
  transform: scale(0.985);
}
.nav-md-tab-leave-to {
  opacity: 0;
}

/* --- Android Material 3 Full-Screen Modal Vertical Rise --- */
.nav-md-modal-open-enter-active,
.nav-md-modal-open-leave-active {
  transition:
    transform 300ms cubic-bezier(0.05, 0.7, 0.1, 1),
    opacity 220ms cubic-bezier(0.05, 0.7, 0.1, 1);
}
.nav-md-modal-open-enter-active {
  z-index: 3;
}
.nav-md-modal-open-leave-active {
  z-index: 1;
}
.nav-md-modal-open-enter-from {
  transform: translateY(48px) scale(0.985);
  opacity: 0;
}
.nav-md-modal-open-leave-to {
  opacity: 0.9;
}

.nav-md-modal-close-enter-active,
.nav-md-modal-close-leave-active {
  transition:
    transform 240ms cubic-bezier(0.3, 0, 0.8, 0.15),
    opacity 200ms cubic-bezier(0.3, 0, 0.8, 0.15);
}
.nav-md-modal-close-enter-active {
  z-index: 1;
}
.nav-md-modal-close-leave-active {
  z-index: 3;
}
.nav-md-modal-close-enter-from {
  opacity: 0.9;
}
.nav-md-modal-close-leave-to {
  transform: translateY(42px) scale(0.985);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .device-base-layer {
    transition-duration: 1ms !important;
  }
  .nav-ios-push-enter-active,
  .nav-ios-push-leave-active,
  .nav-ios-pop-enter-active,
  .nav-ios-pop-leave-active,
  .nav-ios-modal-open-enter-active,
  .nav-ios-modal-open-leave-active,
  .nav-ios-modal-close-enter-active,
  .nav-ios-modal-close-leave-active,
  .nav-ios-tab-enter-active,
  .nav-ios-tab-leave-active,
  .nav-md-push-enter-active,
  .nav-md-push-leave-active,
  .nav-md-pop-enter-active,
  .nav-md-pop-leave-active,
  .nav-md-modal-open-enter-active,
  .nav-md-modal-open-leave-active,
  .nav-md-modal-close-enter-active,
  .nav-md-modal-close-leave-active,
  .nav-md-tab-enter-active,
  .nav-md-tab-leave-active {
    transition-duration: 1ms !important;
  }
}

.device-viewport--dragging,
.device-viewport--dragging .device-scroll-viewport {
  user-select: none;
  cursor: grabbing;
}


.device-toast-slot {
  position: absolute;
  inset: 0;
  z-index: 80;
  pointer-events: none;
  transform-origin: 50% calc(100% - var(--app-toast-bottom, 0px) - 32px);
  will-change: transform, opacity;
}

.device-toast-enter-active {
  transition:
    opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* A toast decays: it fades away over a visible moment, it never just disappears. */
.device-toast-leave-active {
  transition:
    opacity 420ms cubic-bezier(0.4, 0, 0.6, 1),
    transform 420ms cubic-bezier(0.4, 0, 0.6, 1);
}

.device-toast-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.96);
}

.device-toast-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (prefers-reduced-motion: reduce) {
  .device-toast-enter-active,
  .device-toast-leave-active {
    transition: opacity 140ms ease;
  }
  .device-toast-enter-from,
  .device-toast-leave-to {
    transform: none;
  }
}

.device-edge-back {
  position: absolute;
  z-index: 58;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 40px;
  border-radius: 999px;
  background: rgb(26 28 25 / 72%);
  color: #ffffff;
  pointer-events: none;
  opacity: 0.72;
}
.device-edge-back--left {
  left: -10px;
}
.device-edge-back--right {
  right: -10px;
}
.device-edge-back--armed {
  background: #386a20;
  opacity: 1;
}
</style>
