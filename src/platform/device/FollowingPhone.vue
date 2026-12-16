<script setup lang="ts">
/**
 * Master's phone beside the project's when comparing (owner, 2026-12-11, "implement 4", the
 * lighter shape): it shows Master's version of the page on the other phone and follows it. The
 * same route, data, conditions, device, platform, text size, language and appearance, because it
 * reads the same studio; the scroll is copied across. It is never tapped (inert), and nothing its
 * page does reaches the phone you use: its pages get a studio whose page-facing calls stay here.
 * One extra page render, not a second app.
 */
import { computed, onBeforeUnmount, onMounted, provide, ref, shallowRef, watch, type Component } from "vue";
import { FollowingPhoneKey, SheetPortalKey, StudioKey, useStudioContext, type StudioContext } from "../app/context";
import type { AppChrome } from "../app/types";
import { resolvePagePolicy } from "../engine/presentation/pagePolicy";
import PageStateLayer from "./PageStateLayer.vue";
import OsStatusBar from "../os/OsStatusBar.vue";
import OsHomeBar from "../os/OsHomeBar.vue";
import { bodyInset } from "./previewScale";
import { navBarFor, sideButtonsFor, tabBarHeightFor } from "./phoneBody";
import { useStatusBarContrast } from "./useStatusBarContrast";

defineOptions({ name: "FollowingPhone" });

const props = withDefaults(defineProps<{ empty?: boolean }>(), { empty: false });

const studio = useStudioContext();

// What Master's page asks of the phone, kept here: its own top-bar settings and title.
const ownChrome = ref<Partial<AppChrome> | null>(null);
const ownTitle = ref<string | null>(null);
const noop = () => {};
// Read-only OS wrapper: mirrors all reactive OS state (platform, offline, permissions, keyboard,
// appearance) while preventing Master's mounted component from mutating the live OS controller.
const readonlyOs = Object.assign(Object.create(studio.os), {
  setCameraInUse: noop,
  setPlatform: noop,
  goHome: noop,
  openApp: noop,
  openOsSettings: noop,
  pushSettingsRoute: noop,
  popSettingsRoute: () => false,
  openSwitcher: noop,
  quickSwitchApp: () => false,
  killApp: noop,
  killAllApps: noop,
  openKeyboard: noop,
  closeKeyboard: noop,
  pushKeyboard: noop,
  setKeyboardMeasuredHeight: noop,
  setHardwareKeyboard: noop,
  requestPermission: async (kind: Parameters<typeof studio.os.checkPermission>[0]) =>
    studio.os.checkPermission(kind),
  resolvePrompt: noop,
  setPermission: noop,
  revokePermission: noop,
  revokeAllPermissions: noop,
  resetPermission: noop,
  resetPermissions: noop,
  setEnvironment: noop,
  resetEnvironment: noop,
  sendOsNotification: () => false,
  dismissBanner: noop,
  dismissTransient: noop,
  dispose: noop,
});
const follower = Object.assign(Object.create(studio) as StudioContext, {
  os: readonlyOs,
  setPageChrome: (chrome: Partial<AppChrome> | null) => (ownChrome.value = chrome),
  setPageTitle: (title: string | null) => (ownTitle.value = title),
  registerProjectRoute: () => false,
  publishPagePresentation: noop,
  setPreviewViewport: noop,
  dispatchAction: noop,
  // Going somewhere or writing data/state from Master's comparison phone is blocked so Master
  // can never mutate the live project being inspected.
  navigate: () => studio.route.value,
  back: () => false,
  returnToRoute: () => studio.route.value,
  closeTo: () => studio.route.value,
  captureReturn: noop,
  markStepCompleted: noop,
  editPreviewData: noop,
  applyStartingData: noop,
  applyProfile: noop,
  saveProfile: (candidate: Parameters<StudioContext["saveProfile"]>[0]) => candidate,
  importData: () => ({ ok: false, error: "Comparison phone is read-only." }),
  runOperation: async <TInput, TResult>(opts: { capture: () => TInput }) => ({
    outcome: "cancelled",
    status: "cancelled" as const,
    input: opts.capture(),
  }),
  resolvePending: () => null,
  waitFor: async () => false,
  chooseJourney: noop,
  choosePage: noop,
  setSectionScene: noop,
  resetSceneTab: noop,
  restoreScenePlan: () => ({ ok: false, error: "Comparison phone is read-only." }),
  clearCache: noop,
  clearTransientState: noop,
  refreshPage: noop,
  runFromStart: noop,
  previousStep: () => false,
  setStartRoute: noop,
  setLanguage: noop,
  setDevice: noop,
  setTextSize: noop,
  setAppAppearance: noop,
  showToast: noop,
  dismissToast: noop,
  showStudioToast: noop,
  dismissStudioToast: noop,
} satisfies Partial<StudioContext>);
provide(StudioKey, follower);
provide(FollowingPhoneKey, true);
const sheetHostRef = ref<HTMLElement | null>(null);
provide(SheetPortalKey, sheetHostRef);

const osSurface = computed(() => studio.os.surface.value);
const keyboardInsetPx = computed(() =>
  studio.os.keyboard.value.visible ? `${studio.os.keyboard.value.insetHeight}px` : "0px",
);
const surfacePauseLabel = computed(() => {
  if (osSurface.value === "home") return "Viewing OS Home Screen";
  if (osSurface.value === "settings") return "Viewing OS Settings";
  if (osSurface.value === "switcher") return "Viewing App Switcher";
  return "";
});

watch(
  () => studio.route.value,
  () => {
    ownChrome.value = null;
    ownTitle.value = null;
  },
);

const containerRef = ref<HTMLElement | null>(null);
const viewportRef = ref<HTMLElement | null>(null);
const scrollRef = shallowRef<HTMLElement | null>(null);

const ds = computed(() => studio.designSystem);
const platform = computed(() => (studio.os.platform.value === "android" ? "android" : "ios"));
const device = computed(() => studio.device.value);
const safeTop = computed(() => device.value.safeTop ?? ds.value.device.safeTop);
const safeBottom = computed(() => device.value.safeBottom ?? ds.value.device.safeBottom);
const navBar = computed(() => navBarFor(platform.value));
const inset = computed(() => bodyInset(device.value));
const bodyRadius = computed(() => device.value.radius ?? (platform.value === "android" ? 34 : 47));
const homeButton = computed(() => platform.value === "ios" && Boolean(device.value.homeButton));
const sideButtons = computed(() => sideButtonsFor(device.value, platform.value));
const scale = computed(() => studio.phoneScale.value || 1);
const frameOuterW = computed(() => Math.round((device.value.w + inset.value.x * 2) * scale.value));
const frameOuterH = computed(() => Math.round((device.value.h + inset.value.y * 2) * scale.value));

const screen = computed(() => studio.masterScreen.value);
const pageComponent = computed<Component | null>(() => (props.empty ? null : screen.value.component));
const chrome = computed<AppChrome>(() => ({ ...screen.value.chrome, ...(ownChrome.value ?? {}) }));
const title = computed(() => ownTitle.value ?? screen.value.title);
const isRoot = computed(() => studio.isRoot.value);
const policy = computed(() => resolvePagePolicy(studio.pageScene.value));
const screenKey = computed(
  () => `${studio.route.value}:${studio.runRevision.value}:${studio.os.appProcessRevision.value}`,
);

const tabItems = computed(() =>
  studio.pack.rootScreens.map((s) => ({ id: s.id, label: studio.t(s.label) })),
);
const activeTabId = computed(
  () => studio.allRoutes.value.find((r) => r.id === studio.route.value)?.tab ?? studio.route.value,
);
const showTabBar = computed(
  () => !props.empty && Boolean(pageComponent.value) && tabItems.value.length > 1 && isRoot.value && Boolean(ds.value.chrome.TabBar),
);
const usePushedTop = computed(() => !props.empty && !isRoot.value && !chrome.value.scrollUnderStatus);
const useSolidStatusCap = computed(
  () => !props.empty && isRoot.value && (Boolean(chrome.value.stickyHeader) || Boolean(chrome.value.collapsingHeader)),
);
const isModalRoute = computed(() => !isRoot.value && chrome.value.presentation === "modal");

const contrast = useStatusBarContrast(viewportRef);
const statusBarLight = computed(() => {
  if (props.empty) return false;
  if (contrast.under.value === "light") return false;
  if (contrast.under.value === "dark") return true;
  return Boolean(chrome.value.light);
});
const homeBarLight = computed(() => !props.empty && (studio.appearance.value === "dark" || Boolean(chrome.value.lightIndicator)));

// The scroll follows the phone you use: the same distance from the top.
function followScroll(event: Event) {
  const from = event.target;
  if (!(from instanceof HTMLElement) || !from.hasAttribute("data-scroll-viewport")) return;
  const phone = from.closest(".device-canvas");
  if (!phone || phone === containerRef.value) return;
  if (scrollRef.value) scrollRef.value.scrollTop = from.scrollTop;
}
onMounted(() => document.addEventListener("scroll", followScroll, true));
onBeforeUnmount(() => document.removeEventListener("scroll", followScroll, true));
</script>

<template>
  <div ref="containerRef" class="device-canvas device-canvas--following" inert>
    <div class="device-stage-box" :style="{ width: frameOuterW + 'px', height: frameOuterH + 'px' }">
      <div
        class="device-frame"
        :class="[
          `device-frame--${platform}`,
          { 'device-frame--home-button': homeButton, 'device-frame--pixel': device.id.startsWith('pixel') },
        ]"
        :style="{
          width: device.w + inset.x * 2 + 'px',
          height: device.h + inset.y * 2 + 'px',
          transform: `scale(${scale})`,
          '--device-radius': bodyRadius + 'px',
          '--device-inset-x': inset.x + 'px',
          '--device-inset-y': inset.y + 'px',
        }"
      >
        <template v-if="homeButton">
          <span class="device-earpiece" aria-hidden="true" />
          <span class="device-front-camera" aria-hidden="true" />
          <span class="device-home-button" aria-hidden="true" />
        </template>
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
          :style="{ width: device.w + 'px', height: device.h + 'px', '--os-safe-top': safeTop + 'px' }"
        >
          <div
            class="app-ui device-surface"
            :data-ds="ds.id"
            :data-text-size="studio.textSize.value"
            :data-appearance="studio.appearance.value"
            :lang="studio.locale.value.lang"
            :style="{
              background: props.empty ? '#ffffff' : chrome.background || undefined,
              '--app-header-fill': chrome.headerBackground || undefined,
              '--app-safe-top': safeTop + 'px',
              '--app-safe-bottom': safeBottom + 'px',
              '--app-tab-bar-height': tabBarHeightFor(platform) + 'px',
              '--app-nav-height': navBar.height + 'px',
              '--app-nav-button': navBar.button + 'px',
              '--app-nav-inset': navBar.inset + 'px',
              '--app-keyboard-inset': keyboardInsetPx,
            }"
          >
            <div class="device-inert-body">
              <div class="device-base-layer">
                <div class="device-screen-stack">
                  <div :key="screenKey" class="device-screen-layer" data-screen-layer>
                    <div
                      v-if="useSolidStatusCap"
                      class="device-status-cap"
                      :style="{
                        height: safeTop + 'px',
                        background: chrome.headerBackground || 'var(--app-surface, var(--app-page-fill, #ffffff))',
                      }"
                      aria-hidden="true"
                    />
                    <div
                      v-if="usePushedTop && pageComponent"
                      class="device-pushed-top"
                      :style="{ paddingTop: safeTop + 'px', background: 'var(--app-header-fill)' }"
                    >
                      <component
                        :is="ds.chrome.NavHeader"
                        :title="title"
                        :can-back="!isModalRoute"
                        :can-close="isModalRoute"
                        :floating="false"
                      />
                    </div>
                    <div
                      ref="scrollRef"
                      class="device-scroll-viewport"
                      data-scroll-viewport
                      :style="{
                        paddingTop: !usePushedTop && !useSolidStatusCap ? safeTop + 'px' : '0px',
                        paddingBottom: showTabBar ? '14px' : safeBottom + 'px',
                      }"
                    >
                      <div v-if="pageComponent" v-show="!policy.hidesContent" class="device-page-slot">
                        <component :is="pageComponent" :data="studio.data.value" />
                      </div>
                      <div v-else class="following-none" aria-hidden="true" />
                      <PageStateLayer v-if="pageComponent && policy.surface === 'page'" placement="page" />
                    </div>
                    <div v-show="!policy.hidesContent" class="device-page-bottom" data-page-bottom :style="{ '--app-bottom-inset': (showTabBar ? 0 : safeBottom) + 'px' }" />
                  </div>
                </div>
                <div v-if="showTabBar" class="device-bottom-chrome" style="background: var(--app-surface, var(--app-header-fill, #ffffff))">
                  <component :is="ds.chrome.TabBar" :items="tabItems" :active-id="activeTabId" />
                  <div :style="{ height: safeBottom + 'px', flex: 'none' }" aria-hidden="true" />
                </div>
              </div>
            </div>
            <div ref="sheetHostRef" class="device-sheet-host" />
            <PageStateLayer v-if="pageComponent && policy.surface === 'sheet'" placement="sheet" />
            <div v-if="surfacePauseLabel" class="following-os-pause" aria-hidden="true">
              <span>{{ surfacePauseLabel }}</span>
            </div>
          </div>

          <div class="device-os-status-layer">
            <OsStatusBar :light="statusBarLight" />
          </div>
          <div v-if="!homeButton" class="device-os-home-layer">
            <OsHomeBar :light="homeBarLight" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped src="./device-screen.css"></style>

<style scoped>
.following-none {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 100%;
  padding: 0 32px;
  text-align: center;
  font: var(--app-font-body);
  color: var(--app-color-text-secondary);
}
.following-none p {
  margin: 0;
}
.following-os-pause {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--app-color-overlay, rgba(0, 0, 0, 0.35));
  padding: 0 24px;
  text-align: center;
}
.following-os-pause span {
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--app-color-surface, #ffffff);
  color: var(--app-color-text, #111111);
  font: var(--app-font-caption);
}
</style>
