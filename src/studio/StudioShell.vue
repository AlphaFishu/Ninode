<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  watch,
} from "vue";
import {
  useStudioContext,
  type PreviewScaleMode,
} from "../platform/app/context";
import { readStored, writeStored } from "../platform/engine/storage";
import { visibleProductPacks } from "../products";
import { useWorkspaceNavigation } from "./workspace";
import { workspaceDocuments } from "./workspaceDocuments";
import { useProjects } from "./projects/useProjects";
import { chartOf } from "./projects/flows";
import { requestLanding } from "./projects/arrival";
import { projectRedesignedRoutes } from "./projects/pages";
import { copyPageReference } from "./pageReferences/copy";
import { openStep } from "./flows/openStep";
import { scenariosOfPack } from "./flows/journeys";
import type { CacheResetScope } from "../platform/engine/resets";
import {
  UiBadge,
  UiButton,
  UiIconButton,
  UiNotice,
  UiPanelToggleIcon,
  UiSwitch,
  UiTooltip,
} from "./ui";
import TopBar from "./components/TopBar.vue";
import ReleaseUpdateNotice from "./components/ReleaseUpdateNotice.vue";
import MapPanel from "./components/MapPanel.vue";
import DevicePreview from "../platform/device/DevicePreview.vue";
import FollowingPhone from "../platform/device/FollowingPhone.vue";
import JourneyStateConsole from "./components/JourneyStateConsole.vue";
import ScenarioBranchConnectors from "./components/ScenarioBranchConnectors.vue";
import InspectorPanel from "./components/InspectorPanel.vue";
import AppLanguageSwitch from "./components/AppLanguageSwitch.vue";
import AppTextSizeSwitch from "./components/AppTextSizeSwitch.vue";
import DeviceSizePicker from "./components/DeviceSizePicker.vue";
import PreviewSizingControls from "./components/PreviewSizingControls.vue";
import CacheResetDialog from "./components/CacheResetDialog.vue";
import ScreenFinder from "./components/ScreenFinder.vue";
import WorkspaceDocument from "./components/WorkspaceDocument.vue";
import StartPage from "./start/StartPage.vue";
import TourOverlay from "./tour/TourOverlay.vue";
import { restartTour, tour } from "./tour/tour";
import { pageHasJourney } from "./scenarios/registry";
import { firstSampleWithProject, landingOf } from "./start/sampleLandings";
import { studioIcons } from "./iconRegistry";
import OsPlatformSwitch from "./os/OsPlatformSwitch.vue";

defineOptions({ name: "StudioShell" });

const emit = defineEmits<{
  "select-product": [productId: string, projectSlug?: string | null];
}>();

const studio = useStudioContext();
const { view, leaveForApp } = useWorkspaceNavigation();

/**
 * A sample opened from the start page arrives where its picture shows (see `projects/arrival.ts`):
 * one of its projects with one of its flows started, so someone new starts inside an idea (owner, 2026-12-12:
 * "i dont think they know how to navigate"); with no project named, its Master. Back to Build
 * first, so the address drops `view=start` before a product switch rebuilds the studio from it;
 * the same app arrives in place.
 */
async function openSampleFromStart(
  productId: string,
  projectSlug: string | null,
  flowId: string | null,
  focus: string | null,
) {
  // Marks an open on its way, so the tour's own opener (below) waits for it.
  openingSample = performance.now();
  view.value = "app";
  await nextTick();
  requestLanding(flowId, focus);
  if (productId !== studio.pack.id)
    emit("select-product", productId, projectSlug);
  else void studio.switchProject(projectSlug);
}
const projects = useProjects(studio);
provide("studioProjectFlowDoc", projects.projectFlowDoc);

function allArrivalFlows() {
  const master = scenariosOfPack(studio.pack).all;
  const project = projects.projectFlowDoc.value.flows.map((flow) => chartOf(flow, "project:"));
  return studio.projectId.value && !studio.originalOnly.value
    ? [...project, ...master]
    : [...master, ...project];
}

// Every way into a page — including direct URL hash jumps (`location.hash = '#/...'`) — obeys
// the one-arrival rule (`openStep` -> `prepareArrival`) so a jump never lands on an empty screen.
studio.setProjectHooks({
  onHashNavigate: (route) => {
    openStep(studio, route, { flows: allArrivalFlows() });
  },
});
// Archived projects of this source, for the project menu's Archived list.
provide("studioArchivedProjects", projects.archivedProjects);

interface WorkspacePrefs {
  mapOpen?: boolean;
  deviceId?: string;
  previewScaleMode?: PreviewScaleMode;
  previewHeight?: number;
  testTab?: "journey" | "state" | "data";
  consoleHidden?: boolean;
}

const isMobileInitial =
  typeof window !== "undefined" && window.innerWidth < 768;
const savedWorkspace = readStored<WorkspacePrefs>("workspace") ?? {};
const mapOpen = ref(isMobileInitial ? false : (savedWorkspace.mapOpen ?? true));
const testTab = ref<"journey" | "state" | "data">(
  savedWorkspace.testTab ?? "journey",
);
const consoleHidden = ref(savedWorkspace.consoleHidden ?? false);
// Two phones that need the console's room get it: the console steps aside for a slim note, without
// touching the designer's own Console switch (owner, 2026-12-11).
const consoleAside = computed(
  () => studio.compareCrowded.value && !consoleHidden.value,
);
const consoleShown = computed(
  () => !consoleHidden.value && !consoleAside.value,
);
watch(
  consoleAside,
  () => void nextTick(() => window.dispatchEvent(new Event("resize"))),
);
const consoleOn = computed({
  get: () => !consoleHidden.value,
  set: (on: boolean) => {
    consoleHidden.value = !on;
    // The phone's fit reads the free width once the console is gone or back.
    void nextTick(() => window.dispatchEvent(new Event("resize")));
  },
});
const settingsOpen = ref(false);
const cacheDialogOpen = ref(false);
const finderOpen = ref(false);

if (savedWorkspace.deviceId) studio.setDevice(savedWorkspace.deviceId);
if (savedWorkspace.previewScaleMode)
  studio.previewScaleMode.value = savedWorkspace.previewScaleMode;
if (typeof savedWorkspace.previewHeight === "number") {
  studio.previewHeight.value = Math.min(
    1600,
    Math.max(320, savedWorkspace.previewHeight),
  );
}

function persistWorkspacePrefs() {
  writeStored("workspace", {
    mapOpen: mapOpen.value,
    deviceId: studio.device.value.id,
    previewScaleMode: studio.previewScaleMode.value,
    previewHeight: studio.previewHeight.value,
    testTab: testTab.value,
    consoleHidden: consoleHidden.value,
  });
}

watch(
  () => [
    mapOpen.value,
    studio.device.value.id,
    studio.previewScaleMode.value,
    studio.previewHeight.value,
    testTab.value,
    consoleHidden.value,
  ],
  persistWorkspacePrefs,
);

// Optical centre: phone (and console) sit on the window's middle, not the stage's, as far as the
// free width allows — an open side panel would otherwise make the centred phone look off to one side.
const stageGridRef = ref<HTMLElement | null>(null);
const opticalPad = ref(0); // > 0 pads the right (content moves left), < 0 pads the left
function updateOpticalCentre() {
  const grid = stageGridRef.value;
  // The console stepped aside: the phones centre in their own room and the note keeps to the
  // right edge, so no centring padding (owner, 2026-12-11).
  if (!grid || window.innerWidth <= 767 || consoleAside.value) {
    opticalPad.value = 0;
    return;
  }
  const items = Array.from(grid.children).filter(
    (el) => getComputedStyle(el).position !== "absolute",
  );
  if (!items.length) return;
  const box = grid.getBoundingClientRect();
  const left = items[0].getBoundingClientRect().left;
  const right = items[items.length - 1].getBoundingClientRect().right;
  // The test panel gets its full width before any centring: space it is short of is not free.
  const last = items[items.length - 1];
  const panelMax = parseFloat(getComputedStyle(last).maxWidth);
  const squeezed = Number.isFinite(panelMax)
    ? Math.max(0, panelMax - last.getBoundingClientRect().width)
    : 0;
  const free = Math.max(0, box.width - (right - left) - squeezed);
  // Centre the phone itself, not its PAGE ID gutter: measure from the phone frame's left edge.
  const phoneLeft =
    grid.querySelector(".device-frame")?.getBoundingClientRect().left ?? left;
  const offset = (phoneLeft + right) / 2 - window.innerWidth / 2;
  const pad = Math.round(
    Math.max(-free, Math.min(free, opticalPad.value + 2 * offset)),
  );
  if (Math.abs(pad - opticalPad.value) > 1) opticalPad.value = pad;
}
let opticalObserver: ResizeObserver | null = null;
watch([consoleShown, consoleAside], () => void nextTick(updateOpticalCentre));
// The stage exists only in Build view: (re)attach whenever it appears.
watch(stageGridRef, (grid) => {
  opticalObserver?.disconnect();
  if (!grid || typeof ResizeObserver === "undefined") return;
  opticalObserver = new ResizeObserver(() => updateOpticalCentre());
  opticalObserver.observe(grid);
  const phone = grid.querySelector(".studio-phone-column");
  if (phone) opticalObserver.observe(phone);
});

// Console off: its switch sits level with the phone's status bar (time, battery), measured from the
// phone as drawn, since the bar's height differs per phone and scale (owner, 2026-12-13).
const consoleOffTop = ref<number | null>(null);
function placeConsoleOff() {
  const row = stageGridRef.value?.querySelector(".studio-phone-stage-row");
  const bar = row?.querySelector(".os-status-left");
  if (!row || !bar) {
    consoleOffTop.value = null;
    return;
  }
  const r = row.getBoundingClientRect();
  const b = bar.getBoundingClientRect();
  consoleOffTop.value = Math.round((b.top + b.bottom) / 2 - r.top);
}
watch(
  () => [
    consoleHidden.value,
    studio.phoneScale.value,
    studio.device.value,
    studio.os.platform.value,
    studio.os.surface.value,
    studio.compareShown.value,
  ],
  () => void nextTick(() => requestAnimationFrame(placeConsoleOff)),
  { immediate: true },
);

const leftRailRef = ref<HTMLButtonElement | null>(null);
const rightRailRef = ref<HTMLButtonElement | null>(null);
let returnFocusEl: HTMLElement | null = null;

const hasTextSizes = computed(() => (studio.designSystem.textSizeSteps?.length ?? 0) > 1);

const scalePercent = computed(
  () => `${Math.round(studio.phoneScale.value * 100)}%`,
);

// Compare (owner, 2026-12-11, updated 2026-12-15): Master's phone beside the project's, following
// it, turned on by "Show original". Stays on across unchanged and project-only pages (dimmed with
// a top toast on Master's phone) until the designer turns it off or clicks Master.
if (
  typeof window !== "undefined" &&
  new URL(window.location.href).searchParams.get("compare") === "1"
) {
  studio.comparing.value = true;
}
watch(studio.comparing, (on) => {
  const url = new URL(window.location.href);
  if (on) url.searchParams.set("compare", "1");
  else url.searchParams.delete("compare");
  window.history.replaceState(window.history.state, "", url);
});

const isProjectNewRoute = computed(() => studio.route.value.startsWith("p."));
const isProjectRedesignedRoute = computed(() =>
  projectRedesignedRoutes(studio.projectId.value).includes(studio.route.value),
);
const compareMasterState = computed<"diff" | "same" | "new">(() => {
  if (!studio.masterScreen.value.component || isProjectNewRoute.value) return "new";
  if (!isProjectRedesignedRoute.value) return "same";
  return "diff";
});
const compareMasterNotice = computed<{ title: string; detail: string } | null>(() => {
  if (compareMasterState.value === "same") {
    return { title: "No difference", detail: "Both screens are the same design" };
  }
  if (compareMasterState.value === "new") {
    return {
      title: "No Original Reference",
      detail: "Tell your agent the comparison page ID if the mapping is incorrect.",
    };
  }
  return null;
});
function onCompareMasterClick() {
  studio.showStudioToast("Interact on the right phone", {
    detail: "Master is view-only and follows your project on the right.",
    duration: 3500,
  });
}

const activeStateLabel = computed(() => {
  const id = studio.pageScene.value;
  if (!id || id === "ready") return null;
  const match = studio.pack.scenarios
    .pageStates(studio.route.value)
    .find((s) => s.id === id);
  return match?.label ?? id;
});

function openCacheDialog() {
  returnFocusEl = document.activeElement as HTMLElement | null;
  cacheDialogOpen.value = true;
}

function closeCacheDialog() {
  cacheDialogOpen.value = false;
  const target = returnFocusEl;
  returnFocusEl = null;
  requestAnimationFrame(() => target?.focus());
}

function reloadPage() {
  window.location.reload();
}

function downloadStorageExport() {
  const payload = studio.storageNotice.value?.exportJson || studio.exportData();
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${studio.pack.id}-studio-backup.json`;
  link.click();
  URL.revokeObjectURL(url);
}

onMounted(() => {
  window.addEventListener("resize", updateOpticalCentre);
  persistWorkspacePrefs();
  if (import.meta.hot) import.meta.hot.on("studio:start-tour", startTourAgain);
});

/**
 * "Start Ninode Tutorial" told to the agent: it runs `npm run tour`, the dev server tells this tab,
 * and the tour starts again from the start page (`tour/tour.ts`).
 */
function startTourAgain() {
  view.value = "start";
  restartTour();
}
/** The tour shows the studio with the Console on and Show original off (owner, 2026-12-12). */
function setUpStudioForTour() {
  // The Console starts on Journey, whatever tab was left open (owner, 2026-12-13).
  testTab.value = "journey";
  consoleOn.value = true;
  studio.comparing.value = false;
}
/**
 * The tour's studio steps show a sample's project branch (owner, 2026-12-12): with no project open,
 * open the one this sample's View opens (or the first sample's, on a product of the designer's own).
 */
let openingSample = 0;
function openSampleProjectForTour() {
  if (studio.projectId.value || performance.now() - openingSample < 2000) return;
  const productId = landingOf(studio.pack.id)?.project
    ? studio.pack.id
    : firstSampleWithProject(visibleProductPacks.map((p) => p.id));
  const landing = productId ? landingOf(productId) : undefined;
  if (!productId || !landing?.project) return;
  openingSample = performance.now();
  void openSampleFromStart(productId, landing.project, landing.flow, null);
}
const tourContext = {
  openMap: () => (mapOpen.value = true),
  showBuild: () => (view.value = "app"),
  setUpStudio: setUpStudioForTour,
  openSampleProject: openSampleProjectForTour,
  pageHasJourney: (route: string) => pageHasJourney(studio, route),
};
// Whenever the tour starts: on someone's first run, from the Tutorial button or from the agent.
watch(
  () => tour.step,
  (step, was) => {
    if (step >= 0 && (was === undefined || was < 0)) setUpStudioForTour();
  },
  { immediate: true },
);

// Leaving Build cancels pending preview work while keeping the phone mounted.
watch(view, (next, prev) => {
  if (prev === "app" && next !== "app") {
    studio.requestEpoch.value += 1;
    // Leaving Build for Flows, Design System or the start page ends "Show original": coming back
    // shows one phone again (owner, 2026-12-11).
    studio.comparing.value = false;
  }
});

function hideMap() {
  mapOpen.value = false;
  requestAnimationFrame(() => leftRailRef.value?.focus());
}

function closeSettings() {
  settingsOpen.value = false;
  requestAnimationFrame(() => rightRailRef.value?.focus());
}

function handleCacheConfirm(scope: CacheResetScope) {
  cacheDialogOpen.value = false;
  studio.clearCache(scope);
  studio.showStudioToast(
    scope === "all" ? "Cleared all cache" : "Cleared interaction cache",
  );
}

async function handleCopyPageId() {
  const refCode = studio.pageReferenceFull.value ?? studio.pageReference.value;
  if (!refCode) {
    studio.showStudioToast("This page has no page ID");
    return;
  }
  const ok = await copyPageReference(refCode);
  studio.showStudioToast(ok ? `Copied ${refCode}` : "Could not copy page ID");
}

function handleOpenFromDocument(route: string) {
  const hashBefore = window.location.hash;
  openStep(studio, route, { flows: allArrivalFlows() });
  leaveForApp(hashBefore);
}

function handleFinderSelect(route: string) {
  if (route === "__open_finder__") {
    finderOpen.value = true;
    return;
  }
  openStep(studio, route, { flows: allArrivalFlows() });
  if (view.value !== "app") view.value = "app";
}

function handleRefreshApp() {
  studio.os.openApp();
  studio.refreshPage();
}

function handleRunFromStart() {
  studio.os.openApp();
  studio.runFromStart();
}

// When the phone tools would break onto a second row, the device picker gives way first: its OS
// badge goes (the iOS / Android pill already says which system it is), then a long phone name ends
// in "…". Only when even a short name won't fit does the row break, and the name shows whole again
// (owner, 2026-12-12). Measured, not set at a fixed width, because the row's length depends on the
// phone's name and on how many languages the app has.
const phoneTools = ref<HTMLElement | null>(null);
let phoneToolsObserver: ResizeObserver | null = null;
const SHORTEST_PHONE_NAME = 60; // px: "Pixel 1…", still recognisable
function fitPhoneTools() {
  const el = phoneTools.value;
  if (!el) return;
  el.classList.remove("studio-phone-tools--tight", "studio-phone-tools--broken");
  const groups = [...el.querySelectorAll<HTMLElement>(".studio-tool-group")];
  const rows = () => {
    const tops = groups.map((g) => g.getBoundingClientRect().top);
    return tops.length && Math.max(...tops) - Math.min(...tops) > 8 ? 2 : 1;
  };
  if (rows() === 1) return;
  el.classList.add("studio-phone-tools--tight");
  const name = el.querySelector<HTMLElement>(".studio-device-picker .ui-select-label");
  const cut = name ? name.scrollWidth > name.clientWidth && name.clientWidth < SHORTEST_PHONE_NAME : false;
  if (cut || rows() > 1 || el.scrollWidth > el.clientWidth + 1) {
    el.classList.replace("studio-phone-tools--tight", "studio-phone-tools--broken");
  }
}
watch(phoneTools, (el) => {
  phoneToolsObserver?.disconnect();
  if (!el) return;
  phoneToolsObserver = new ResizeObserver(fitPhoneTools);
  phoneToolsObserver.observe(el);
  for (const cluster of el.querySelectorAll(".studio-tool-cluster")) phoneToolsObserver.observe(cluster);
});

onBeforeUnmount(() => {
  phoneToolsObserver?.disconnect();
  opticalObserver?.disconnect();
  window.removeEventListener("resize", updateOpticalCentre);
  if (import.meta.hot) import.meta.hot.off("studio:start-tour", startTourAgain);
});
</script>

<template>
  <div class="studio saas-ui" lang="en">
    <a class="ui-skip-link" href="#studio-phone-stage">Skip to phone preview</a>

    <TopBar
      :products="visibleProductPacks"
      :active-product-id="studio.pack.id"
      :view="view"
      @select-product="(id, slug) => emit('select-product', id, slug)"
      @update:view="view = $event"
      @open-finder="finderOpen = true"
    />

    <ReleaseUpdateNotice />
    <TourOverlay :ctx="tourContext" />

    <div class="studio-body">
      <!-- Build view stays mounted while browsing Flows or Design System so phone state never resets -->
      <div v-show="view === 'app'" class="studio-build-host">
        <MapPanel
          v-if="mapOpen"
          :project-doc="projects.activeDoc.value"
          :project-flow-doc="projects.projectFlowDoc.value"
          @hide="hideMap"
          @see-all-flows="view = 'flows'"
        />
        <button
          v-else
          ref="leftRailRef"
          type="button"
          class="studio-rail"
          aria-label="Open Journey & Navigation"
          :aria-expanded="false"
          @click="mapOpen = true"
        >
          <span class="studio-rail-icon">
            <UiPanelToggleIcon side="left" direction="expand" />
          </span>
          <span class="studio-rail-label">Journey &amp; Navigation</span>
        </button>

        <main id="studio-phone-stage" class="studio-stage">
          <!-- Flush solar-tinted Phone tools bar docked directly beneath the TopBar -->
          <div class="studio-phone-tools-dock">
            <div
              ref="phoneTools"
              class="studio-phone-tools"
              role="toolbar"
              aria-label="Phone tools"
            >
              <div class="studio-tool-cluster">
                <OsPlatformSwitch />
                <span class="studio-tool-sep" aria-hidden="true" />

                <!-- The app's language sits between platform and text size; one language shows none. -->
                <template v-if="studio.locales.length > 1">
                  <div class="studio-tool-group">
                    <AppLanguageSwitch />
                  </div>
                  <span class="studio-tool-sep" aria-hidden="true" />
                </template>
                <template v-if="hasTextSizes">
                  <div class="studio-tool-group">
                    <AppTextSizeSwitch />
                  </div>
                  <span class="studio-tool-sep" aria-hidden="true" />
                </template>

                <div class="studio-tool-group">
                  <UiTooltip text="Previous step">
                    <UiIconButton
                      icon="previous-step"
                      label="Previous step"
                      size="sm"
                      :disabled="!studio.canPreviousStep.value"
                      @click="studio.previousStep()"
                    />
                  </UiTooltip>

                  <UiTooltip text="Refresh page">
                    <UiIconButton
                      icon="refresh"
                      label="Refresh page"
                      size="sm"
                      @click="handleRefreshApp"
                    />
                  </UiTooltip>

                  <UiTooltip text="Home (Run from start)">
                    <UiIconButton
                      icon="home"
                      label="Home"
                      size="sm"
                      @click="handleRunFromStart"
                    />
                  </UiTooltip>
                </div>
              </div>

              <!-- Flexible split: phone controls left, page and size tools right. -->
              <div class="studio-tool-cluster studio-tool-cluster--right">
                <!-- Moved from the page name's row, which now stands upright (owner, 2026-12-13). -->
                <div v-if="activeStateLabel" class="studio-tool-group studio-directory-actions">
                  <UiButton
                    size="sm"
                    variant="ghost"
                    @click="studio.choosePage('ready')"
                  >
                    Reset state
                  </UiButton>
                </div>
                <span v-if="activeStateLabel" class="studio-tool-sep" aria-hidden="true" />
                <div class="studio-tool-group">
                  <UiTooltip text="Copy page ID">
                    <UiIconButton
                      icon="copy"
                      label="Copy page ID"
                      size="sm"
                      :disabled="!studio.pageReference.value"
                      @click="void handleCopyPageId()"
                    />
                  </UiTooltip>

                  <UiTooltip text="Clear cache">
                    <UiIconButton
                      icon="clear-cache"
                      label="Clear cache"
                      size="sm"
                      @click="openCacheDialog"
                    />
                  </UiTooltip>
                </div>

                <span class="studio-tool-sep" aria-hidden="true" />

                <div class="studio-tool-group studio-tool-group--device">
                  <DeviceSizePicker />
                  <PreviewSizingControls />
                  <span
                    class="studio-scale-pill"
                    title="Current preview zoom"
                    >{{ scalePercent }}</span
                  >
                </div>
              </div>
            </div>
          </div>

          <div class="studio-stage-canvas"
            :class="{ 'studio-stage-canvas--name-on-top': studio.pageNameOnTop.value }">
            <!-- The page shown, turned upright at the stage's left edge like the side labels, so the phone
               gets the height a row of its own took (owner, 2026-12-13). -->
              <div
                class="studio-directory"
                :class="{ 'studio-page-name': !studio.pageNameOnTop.value }"
                role="status"
                :title="`${studio.studioRouteTitle.value} #${studio.route.value}`"
              >
                <span class="studio-directory-title">{{
                  studio.studioRouteTitle.value
                }}</span>
                <span class="studio-directory-route"
                  >#{{ studio.route.value }}</span
                >

                <UiBadge
                  v-if="studio.os.surface.value === 'home'"
                  tone="accent"
                >
                  {{
                    studio.os.platform.value === "ios"
                      ? "iOS Home Screen"
                      : "Android Home Screen"
                  }}
                </UiBadge>
                <UiBadge
                  v-else-if="studio.os.surface.value === 'settings'"
                  tone="accent"
                >
                  {{
                    studio.os.platform.value === "ios"
                      ? "iOS Settings"
                      : "Android Settings"
                  }}
                </UiBadge>
                <UiBadge
                  v-else-if="studio.os.surface.value === 'switcher'"
                  tone="accent"
                >
                  {{
                    studio.os.platform.value === "ios"
                      ? "iOS App Switcher"
                      : "Android Recents"
                  }}
                </UiBadge>
                <UiBadge v-if="studio.os.isOffline.value" tone="warning"
                  >OS Offline</UiBadge
                >

                <!-- Two page tags only, in a project (owner, 2026-12-10): Modified, a Master page the project
                   changed; Custom design, a page the project made. An untouched page, and Master's own
                   version while "Show original" is on, carry no tag. -->
                <UiBadge v-if="isProjectNewRoute" tone="accent"
                  >Custom design</UiBadge
                >
                <UiTooltip
                  v-else-if="
                    isProjectRedesignedRoute && !studio.originalOnly.value
                  "
                  class="studio-page-tag"
                  text="This page is modified from one of the original pages."
                  :side="studio.pageNameOnTop.value ? undefined : 'right'"
                >
                  <UiBadge tone="note" tabindex="0">Modified</UiBadge>
                </UiTooltip>
                <UiBadge v-if="activeStateLabel" tone="warning">
                  State: {{ activeStateLabel }}
                </UiBadge>

              </div>


            <!-- Warnings only, above the phone, when there is one. -->
            <div
              v-if="projects.saveFailed.value || studio.storageNotice.value || studio.designNotice.value"
              class="studio-stage-head"
            >
              <UiNotice v-if="projects.saveFailed.value" tone="warning">
                <div class="ui-row ui-row--between ui-row--wrap">
                  <span
                    >Couldn't save your test setup. Refresh to carry on.</span
                  >
                  <UiButton size="sm" @click="reloadPage">Refresh</UiButton>
                </div>
              </UiNotice>

              <UiNotice v-if="studio.storageNotice.value" tone="warning">
                <div class="ui-row ui-row--between ui-row--wrap">
                  <span
                    >Browser storage issue:
                    {{ studio.storageNotice.value.message }}</span
                  >
                  <div class="ui-row">
                    <UiButton size="sm" @click="downloadStorageExport"
                      >Export JSON</UiButton
                    >
                    <UiButton
                      size="sm"
                      variant="ghost"
                      @click="studio.storageNotice.value = null"
                    >
                      Dismiss
                    </UiButton>
                  </div>
                </div>
              </UiNotice>

              <UiNotice v-if="studio.designNotice.value" tone="warning">
                {{ studio.designNotice.value }}
              </UiNotice>
            </div>

            <!-- Two-column body: Phone fits exact remaining height; Test column fills all remaining width -->
            <div
              ref="stageGridRef"
              class="studio-stage-grid"
              :class="{
                'studio-stage-grid--solo': !consoleShown,
                'studio-stage-grid--aside': consoleAside,
              }"
              :style="{
                paddingRight: opticalPad > 0 ? opticalPad + 'px' : undefined,
                paddingLeft: opticalPad < 0 ? -opticalPad + 'px' : undefined,
              }"
            >
              <div
                class="studio-phone-column"
                :class="{
                  'studio-phone-column--scroll':
                    studio.previewScaleMode.value !== 'fit',
                }"
              >
                <div
                  class="studio-phone-stage-row"
                  :class="{
                    'studio-phone-stage-row--compare':
                      studio.compareShown.value,
                  }"
                >
                  <div
                    v-if="studio.compareShown.value"
                    class="studio-compare-phone"
                  >
                    <span class="studio-compare-label">Master</span>
                    <div class="studio-compare-phone-wrap">
                      <div
                        class="studio-compare-phone-body"
                        :class="{
                          'studio-compare-phone-body--dimmed': compareMasterNotice !== null,
                        }"
                      >
                        <FollowingPhone :empty="compareMasterState === 'new'" />
                      </div>
                      <div
                        class="studio-compare-hit"
                        aria-hidden="true"
                        @click="onCompareMasterClick"
                      />
                      <div
                        v-if="compareMasterNotice && studio.os.surface.value === 'app'"
                        class="studio-compare-overlay"
                        role="status"
                        aria-live="polite"
                      >
                        <span class="studio-compare-overlay-title">{{
                          compareMasterNotice.title
                        }}</span>
                        <span class="studio-compare-overlay-detail">{{
                          compareMasterNotice.detail
                        }}</span>
                      </div>
                    </div>
                  </div>
                  <div
                    v-if="!studio.compareShown.value"
                    class="studio-pageid-gutter"
                    aria-label="Page ID"
                  >
                    <span
                      v-if="studio.pageReference.value"
                      class="studio-pageid-vertical"
                      :title="studio.pageReferenceFull.value ?? studio.pageReference.value"
                    >
                      PAGE ID: {{ studio.pageReference.value }}
                    </span>
                  </div>
                  <div
                    v-if="studio.compareShown.value"
                    class="studio-compare-phone"
                  >
                    <span class="studio-compare-label">{{
                      studio.projectName.value
                    }}</span>
                    <DevicePreview />
                  </div>
                  <DevicePreview v-else />
                  <!-- Two phones: the page ID stands to the right of the project's phone, close to it,
                     so the phones sit together (owner, 2026-12-11). -->
                  <div
                    v-if="studio.compareShown.value"
                    class="studio-pageid-gutter studio-pageid-gutter--after"
                    aria-label="Page ID"
                  >
                    <span
                      v-if="studio.pageReference.value"
                      class="studio-pageid-vertical"
                      :title="studio.pageReferenceFull.value ?? studio.pageReference.value"
                    >
                      PAGE ID: {{ studio.pageReference.value }}
                    </span>
                  </div>
                  <!-- Console off: its switch stands just right of the phone, level with its status bar
                     (owner, 2026-12-13). Outside the centring. -->
                  <div
                    v-if="consoleHidden"
                    class="studio-console-off"
                    :style="consoleOffTop === null ? undefined : { top: `${consoleOffTop}px` }"
                  >
                    <UiSwitch v-model="consoleOn" label="Console" />
                  </div>
                </div>
              </div>

              <ScenarioBranchConnectors
                v-if="consoleShown && testTab === 'journey'"
                :stage-el="stageGridRef"
              />

              <div v-if="consoleAside" class="studio-console-aside" role="note">
                Not enough space to show the console
              </div>

              <JourneyStateConsole
                v-if="consoleShown"
                v-model:tab="testTab"
                @open-settings="settingsOpen = true"
              >
                <template #tabs-end
                  ><UiSwitch v-model="consoleOn" label="Console"
                /></template>
              </JourneyStateConsole>
            </div>
          </div>
        </main>

        <button
          ref="rightRailRef"
          type="button"
          class="studio-rail studio-rail--right"
          aria-label="Open Settings"
          :aria-expanded="settingsOpen"
          @click="settingsOpen = true"
        >
          <span class="studio-rail-icon">
            <UiPanelToggleIcon side="right" direction="expand" />
          </span>
          <span class="studio-rail-label">Settings</span>
        </button>

        <InspectorPanel
          :open="settingsOpen"
          @close="closeSettings"
          @open-cache-dialog="openCacheDialog"
        />
      </div>

      <!-- Document views (no side rails; never enter phone history) -->
      <div v-if="view === 'flows'" class="studio-doc-host">
        <WorkspaceDocument
          :name="workspaceDocuments.flows.name"
          :load="workspaceDocuments.flows.load"
          @open="handleOpenFromDocument"
          @close="view = 'app'"
        />
      </div>

      <div v-if="view === 'start'" class="studio-doc-host">
        <StartPage
          :products="visibleProductPacks"
          @open-sample="openSampleFromStart"
        />
      </div>

      <div v-if="view === 'design-system'" class="studio-doc-host">
        <WorkspaceDocument
          :name="workspaceDocuments['design-system'].name"
          :load="workspaceDocuments['design-system'].load"
          @open="handleOpenFromDocument"
          @close="view = 'app'"
        />
      </div>
    </div>

    <!-- Overlays -->
    <CacheResetDialog
      :open="cacheDialogOpen"
      @close="closeCacheDialog"
      @confirm="handleCacheConfirm"
    />

    <ScreenFinder
      :open="finderOpen"
      @close="finderOpen = false"
      @select="handleFinderSelect"
    />

    <div
      v-if="studio.studioToast.value"
      :key="studio.studioToast.value.id"
      class="studio-toast"
      role="status"
      aria-live="polite"
    >
      <span class="studio-toast-text">
        <strong>{{ studio.studioToast.value.title }}</strong>
        <span
          v-if="studio.studioToast.value.detail"
          class="studio-toast-detail"
        >
          {{ studio.studioToast.value.detail }}
        </span>
      </span>
      <button
        type="button"
        class="studio-toast-x"
        aria-label="Close"
        @click="studio.dismissStudioToast()"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path :d="studioIcons.close" />
        </svg>
      </button>
      <span class="studio-toast-time" aria-hidden="true">
        <i
          :style="{
            animationDuration: `${studio.studioToast.value.duration}ms`,
          }"
        />
      </span>
    </div>
  </div>
</template>
