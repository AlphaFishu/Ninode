<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { useStudioContext } from "../../platform/app/context";
import { scenariosOfPack, type JourneyScenario } from "../flows/journeys";
import { resolveMapSelection, type MapSlot } from "../flows/mapSelection";
import { appMapOf } from "../flows/appMap";
import { openingOf } from "../flows/openingData";
import { chooseStep, chosenFlow, firstRouteNode, followRoute, pageOf, stepHere } from "../flows/currentStep";
import { openStep } from "../flows/openStep";
import { wayToArrive } from "../../platform/app/pageNeeds";
import { onArrival } from "../projects/arrival";
import { copyPromptForAgent, projectPromptFor } from "../projects/copyPrompt";
import { chartOf, type ProjectFlowDoc } from "../projects/flows";
import { projectRedesignedRoutes } from "../projects/pages";
import type { ProjectDocument } from "../projects/api";
import { studioIcons } from "../iconRegistry";
import {
  UiButton,
  UiSelect,
  UiSwitch,
  UiIconButton,
  UiNotice,
  UiPanelToggleIcon,
  UiSectionLabel,
  UiSegmented,
} from "../ui";
import MetroMini from "./MetroMini.vue";
import FlowChart from "../flows/chart/FlowChart.vue";
import { layoutFlow } from "../flows/chart/layout";

defineOptions({ name: "StudioMapPanel" });

const props = defineProps<{
  projectDoc: ProjectDocument | null;
  projectFlowDoc: ProjectFlowDoc;
}>();

const emit = defineEmits<{
  hide: [];
  "see-all-flows": [];
}>();

const studio = useStudioContext();

// The pane's place: which flow is picked, list or steps. Kept per project ("__master__" or the
// project's slug) and for this tab, so a refresh comes back to where the designer was: a refresh
// is for the latest work, never a reset of position. Arriving at a place starts it fresh
// (`projects/arrival.ts`). Master or project is not kept here: it is read from the phone.
type Side = "master" | "project";
interface PanePlace {
  selected: Record<string, string>;
  drilled: Record<string, string | null>;
}
const placeKey = `ninode-studio:pane-place:${studio.pack.id}`;
function loadPlace(): PanePlace {
  const empty: PanePlace = { selected: {}, drilled: {} };
  try {
    return { ...empty, ...JSON.parse(window.sessionStorage.getItem(placeKey) ?? "{}") };
  } catch {
    return empty;
  }
}
const place = reactive(loadPlace());
watch(
  place,
  (now) => {
    try {
      window.sessionStorage.setItem(placeKey, JSON.stringify(now));
    } catch {
      // No storage (private mode): the place simply lasts until the next refresh.
    }
  },
  { deep: true },
);
// Arriving at a place: its pick and its open steps start fresh, so the pane shows what the phone
// just opened (owner, 2026-12-12). In a project, the flow the phone's screen belongs to is picked
// (the project's first one otherwise), or the flow the arrival started; the project's flows reach
// the pane a tick later.
const stopArrival = onArrival((slug, flowId) => {
  const key = slug ?? "__master__";
  delete place.selected[key];
  delete place.drilled[key];
  if (!slug) return;
  void nextTick(() => {
    if (studio.projectId.value !== slug) return;
    const route = studio.route.value;
    const home =
      projectSlots.value.find((slot) => slot.key === `project:${flowId}`) ??
      projectSlots.value.find((slot) => slot.line.nodes.some((node) => node.route === route));
    if (home) place.selected[key] = home.key;
  });
});
onBeforeUnmount(stopArrival);
const overviewOpen = ref(false);
// The overview's size pill, as on the Flows page (owner, 2026-12-11): Actual Size, or Overview,
// the whole flow scaled to fit the window (never below 35%, never above 100%).
const overviewSize = ref<"actual" | "overview">("actual");
const overviewChart = ref<HTMLElement | null>(null);
const overviewBox = reactive({ width: 0, height: 0 });
let overviewObserver: ResizeObserver | null = null;
watch(overviewChart, (el) => {
  overviewObserver?.disconnect();
  overviewObserver = null;
  if (!el) return;
  overviewObserver = new ResizeObserver(() => {
    const cs = getComputedStyle(el);
    overviewBox.width = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    overviewBox.height = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  });
  overviewObserver.observe(el);
});
onBeforeUnmount(() => overviewObserver?.disconnect());
const overviewSelection = ref<string | null>(null);

/**
 * Picks are kept per branch, as the test is (owner, 2026-12-13): Master's side of a project is the
 * Master branch, so it shares Master's pick ("__master__"); the project's side has its own.
 */
const paneKeyOf = (to: Side) => (studio.projectId.value && to === "project" ? studio.projectId.value : "__master__");

const packScenarios = computed(() => scenariosOfPack(studio.pack));

const projectSlots = computed<MapSlot[]>(() =>
  props.projectFlowDoc.flows.map((flow) => ({
    key: `project:${flow.id}`,
    name: flow.title,
    line: chartOf(flow, "project:"),
  })),
);

const authoredSlots = computed<MapSlot[]>(() =>
  packScenarios.value.all.map((scenario) => ({
    key: `master:${scenario.id}`,
    name: scenario.title,
    line: scenario,
  })),
);

// Master's map is the app itself: every page once, joined by every arrow its flows draw.
const masterPages = computed(() =>
  studio.allRoutes.value
    .filter((r) => r.source !== "project")
    .map((r) => ({ id: r.id, label: studio.studioText(r.title) })),
);
const fallbackLine = computed<JourneyScenario>(() =>
  appMapOf(
    packScenarios.value.overview,
    packScenarios.value.domains.flatMap((domain) => domain.scenarios),
    masterPages.value,
  ),
);

const fallbackSlot = computed<MapSlot>(() => ({
  key: "app",
  name: "Master",
  line: fallbackLine.value,
}));

const allSlots = computed<MapSlot[]>(() => [
  fallbackSlot.value,
  ...projectSlots.value,
  ...authoredSlots.value,
]);

// With a project open, which of the two is picked: Master (the base) or the project (the branch).
// One source: whether the phone shows the originals. The pane can never mark Master while the
// phone shows the project's pages, or the other way round (owner, 2026-12-12).
const side = computed<Side>({
  get: () => (studio.projectId.value && studio.originalOnly.value ? "master" : "project"),
  set: (to) => {
    studio.originalOnly.value = !!studio.projectId.value && to === "master";
    if (to === "master" && studio.comparing.value) {
      studio.comparing.value = false;
      studio.showStudioToast("Show original is off", {
        detail: "You're viewing Master directly.",
        duration: 4000,
      });
    }
  },
});
/**
 * "Show original": Master's phone beside the project's, following it (owner, 2026-12-11: the one
 * switch for it, in place of a second "Compare with Master" one). The project's phone and steps
 * stay where they are.
 */
const showOriginal = computed<boolean>({
  get: () => studio.comparing.value,
  set: (on) => (studio.comparing.value = on),
});

const defaultSelectedKey = computed(() => {
  if (studio.projectId.value && projectSlots.value.length && side.value === "project") {
    // The flow just started (an arrival from the start page, say) when it is one of the
    // project's; its first one otherwise.
    const started = chosenFlow();
    return projectSlots.value.find((slot) => slot.key === started)?.key ?? projectSlots.value[0].key;
  }
  return "app";
});

const selectedSlotKey = computed<string>({
  get: () => {
    const stored = place.selected[paneKeyOf(masterSide.value ? "master" : "project")];
    // A pick belongs to its side: the whole app is Master's; the project side lists the rest.
    const onItsSide = masterSide.value ? isMasterKey(stored) : stored !== "app";
    if (stored && onItsSide && allSlots.value.some((slot) => slot.key === stored)) {
      return stored;
    }
    return defaultSelectedKey.value;
  },
  set: (val) => {
    place.selected[paneKeyOf(masterSide.value ? "master" : "project")] = val;
  },
});

const drilledSlotKey = computed<string | null>({
  get: () => {
    const stored = place.drilled[paneKeyOf(masterSide.value ? "master" : "project")] ?? null;
    if (stored && !allSlots.value.some((slot) => slot.key === stored)) {
      return null;
    }
    return stored;
  },
  set: (val) => {
    place.drilled[paneKeyOf(masterSide.value ? "master" : "project")] = val;
  },
});

const resolved = computed(() =>
  resolveMapSelection(
    drilledSlotKey.value ?? selectedSlotKey.value ?? "app",
    studio.route.value,
    allSlots.value,
    fallbackSlot.value,
  ),
);

const overviewScale = computed(() => {
  if (overviewSize.value !== "overview" || !resolved.value.line || !overviewBox.width) return 1;
  const layout = layoutFlow(resolved.value.line, labelOf);
  const fit = Math.min(overviewBox.width / layout.width, overviewBox.height / layout.height, 1);
  return Math.max(0.35, fit);
});

// Master's own flows are parts of Master, not entries beside it: they are picked inside Master.
const isMasterKey = (key: string | null) => key === "app" || !!key?.startsWith("master:");
// The pane is a base and a branch, like a pull request.
// - Master is the base: the product as it stands, locked. Its pages are the originals.
// - A project is a branch on top of it: everything Master has, plus what the project changed.
//   All work happens there; nothing is ever made in Master.
// - Picking a row takes the phone to that thing's start: Master's is the app's start page,
//   a project flow's is its first stop.
// - Inside the project, "Show original" puts Master's phone beside the project's, without leaving
//   the project's flow. It is offered on a page the project changed, and stays while it is on so
//   it can be turned off anywhere; not while Master is picked (that is the original already).
const masterSide = computed(() => !studio.projectId.value || side.value === "master");
const inMaster = computed(() => masterSide.value && isMasterKey(selectedSlotKey.value));
function show(slotKey: string, to: Side) {
  // The side first: crossing brings that branch's test back, and the pick is that branch's.
  side.value = to;
  selectedSlotKey.value = slotKey;
}
const hasOriginal = computed(
  () =>
    !masterSide.value && (studio.comparing.value || redesignedRoutes.value.includes(studio.route.value)),
);
/**
 * Picking a row takes the phone to that thing's start. Master's start is the app's start page,
 * with the stack reset so Back does not lead into the flow just left; data is not touched.
 */
function pickMaster() {
  show("app", "master");
  studio.os.openApp();
  studio.runFromStart();
  // A start page the project made has no original; Master's own start is Home.
  if (studio.route.value.startsWith("p.")) studio.navigate(studio.pack.homeRoute, false);
}

// Crossing to Master's side (its row, its arrow) changes the branch, and the branch brings its own
// test back: useProjects keeps one per branch (owner, 2026-12-13).

// The branch's flows: the project's own, then Master's, but never two that open the same way. In a
// project a page has one design, so a second flow starting on that page with the same starting
// data and conditions would look the same when picked; the first one listed keeps it. A flow that starts there
// from other data (a new traveller with no flight) is another version and stays (owner, 2026-12-10).
const projectSideSlots = computed(() => {
  const openings = new Set<string>();
  return [...projectSlots.value, ...authoredSlots.value].filter((slot) => {
    const start = firstRouteNode(slot.line)?.route;
    if (!start) return true;
    const opening = `${start}|${openingOf(slot.line, studio)}`;
    if (openings.has(opening)) return false;
    openings.add(opening);
    return true;
  });
});
const masterParts = computed(() => [
  { value: "app", label: "Whole app", detail: `${masterPages.value.length} pages` },
  ...authoredSlots.value.map((slot) => ({
    value: slot.key,
    label: slot.name,
    detail: `${slot.line.nodes.length} stops`,
  })),
]);
function openMasterPart(key: string) {
  selectSlot(key, "master");
  drilledSlotKey.value = key;
}

const redesignedRoutes = computed(() => projectRedesignedRoutes(studio.projectId.value));


const labelOf = (routeId: string) => {
  const found = studio.allRoutes.value.find((r) => r.id === routeId);
  return found ? studio.studioText(found.title) : routeId;
};

// Master pages the project modified that changed (or went away) in Master after it started.
const driftNotice = computed(() => {
  if (!studio.projectId.value) return "";
  const titles = (props.projectDoc?.drift ?? [])
    .filter((d) => d.status === "changed" || d.status === "missing")
    .map((d) => labelOf(d.route));
  if (!titles.length) return "";
  const named =
    titles.length === 1
      ? titles[0]
      : titles.length <= 3
        ? `${titles.slice(0, -1).join(", ")} and ${titles[titles.length - 1]}`
        : `${titles.slice(0, 3).join(", ")} and ${titles.length - 3} more`;
  return props.projectDoc?.driftRef
    ? `Master's ${named} changed. Ask your AI agent about`
    : `Master's ${named} changed. Ask your AI agent to bring this project up to date.`;
});

const overviewHere = computed(() => {
  if (!resolved.value.line) return new Set<string>();
  const id = stepHere(resolved.value.line, studio.route.value);
  return id ? new Set([id]) : new Set<string>();
});

const selectedOverviewTarget = computed(() => {
  if (!resolved.value.line || !overviewSelection.value) return undefined;
  return pageOf(resolved.value.line, overviewSelection.value);
});

watch(
  () => studio.route.value,
  (nextRoute) => {
    followRoute(resolved.value.line, nextRoute);
  },
);

function selectSlot(slotKey: string, to: Side = slotKey === "app" ? "master" : "project") {
  // Coming back to the flow a branch was on restores it as it was left; only another flow restarts.
  const switching = place.selected[paneKeyOf(to)] !== slotKey;
  show(slotKey, to);
  studio.os.openApp();

  if (slotKey === "app") {
    if (studio.route.value.startsWith("p.")) {
      studio.navigate(studio.pack.homeRoute, true);
    }
    return;
  }

  const slot = allSlots.value.find((item) => item.key === slotKey);
  if (!slot) return;

  // A flow that sets up its own start begins from its first screen every time it is picked.
  if (slot.line.start && switching) {
    slot.line.start(studio);
    const entry = firstRouteNode(slot.line);
    if (entry?.route) {
      chooseStep(slot.line.id, entry.id, entry.route);
      openStep(studio, entry.route, { flows: flowLines.value, shown: slot.line });
    }
    return;
  }

  // The same flow on the other side keeps the screen, to compare it. A different flow starts at
  // its first screen, even when the screen showing is also one of its stops (owner, 2026-12-10).
  if (!switching && stepHere(slot.line, studio.route.value)) {
    followRoute(slot.line, studio.route.value);
    return;
  }

  const entry = firstRouteNode(slot.line);
  if (entry?.route) {
    chooseStep(slot.line.id, entry.id, entry.route);
    openStep(studio, entry.route, { flows: flowLines.value, shown: slot.line });
  }
}

function drillIntoSlot(slotKey: string, to: Side) {
  show(slotKey, to);
  drilledSlotKey.value = slotKey;
}

/**
 * Every flow the pane knows, for a jump to open a page the way one of them leads there: on Master
 * its own flows come first, in a project the project's.
 */
const flowLines = computed(() => {
  const master = authoredSlots.value.map((slot) => slot.line);
  const project = projectSlots.value.map((slot) => slot.line);
  return masterSide.value ? [...master, ...project] : [...project, ...master];
});
/** What a step's page needs that no way in gives it: the tree greys that step. */
function blockedOf(route: string) {
  const way = wayToArrive(studio, route, flowLines.value, resolved.value.line);
  return way && "unmet" in way ? way.unmet || "what it shows" : null;
}

function navigateAndMaybeClose(route: string) {
  openStep(studio, route, { flows: flowLines.value, shown: resolved.value.line });
  if (typeof window !== "undefined" && window.innerWidth < 768) {
    emit("hide");
  }
}

function jumpFromOverview(route: string, stepId?: string) {
  if (resolved.value.line && stepId) {
    chooseStep(resolved.value.line.id, stepId, route);
  }
  openStep(studio, route, { flows: flowLines.value, shown: resolved.value.line });
  overviewOpen.value = false;
  if (typeof window !== "undefined" && window.innerWidth < 768) {
    emit("hide");
  }
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    if (overviewOpen.value) {
      overviewOpen.value = false;
    } else if (typeof window !== "undefined" && window.innerWidth < 768) {
      emit("hide");
    }
  }
}

onMounted(() => window.addEventListener("keydown", onKeyDown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeyDown));
</script>

<template>
  <div class="studio-map-backdrop" @click.self="emit('hide')">
    <aside class="studio-map-panel" aria-label="Journey & Navigation">
      <div class="studio-map-head">
        <div class="ui-row">
          <UiIconButton
            v-if="drilledSlotKey !== null"
            icon="chevron-left"
            label="All flows"
            size="sm"
            @click="drilledSlotKey = null"
          />
          <strong class="studio-map-title">
            {{
              drilledSlotKey === null
                ? "Journey & Navigation"
                : masterSide && isMasterKey(drilledSlotKey)
                  ? studio.pack.name
                  : resolved.name
            }}
          </strong>
        </div>
        <button
          type="button"
          class="ui-icon-button ui-icon-button--sm"
          aria-label="Hide Journey & Navigation"
          @click="emit('hide')"
        >
          <UiPanelToggleIcon side="left" direction="collapse" />
        </button>
      </div>

      <div
        class="studio-map-body"
        :class="{ 'studio-map-body--detail': drilledSlotKey !== null }"
      >
        <!-- Level 1: the base, then the branch. Nothing else. -->
        <template v-if="drilledSlotKey === null">
          <!-- Master: the product as it stands, locked. Its own flows are inside it. -->
          <div class="studio-map-section">
            <div class="studio-map-section-head">
              <UiSectionLabel icon="map">Master</UiSectionLabel>
              <UiSwitch v-if="hasOriginal" v-model="showOriginal" label="Show original" />
            </div>
            <div class="studio-flow-row" :class="{ 'studio-flow-row--selected': inMaster }">
              <button
                type="button"
                class="studio-flow-main"
                :aria-pressed="inMaster"
                @click="pickMaster"
              >
                <span class="ui-choice-body">
                  <span class="ui-choice-label">{{ studio.pack.name }}</span>
                  <span class="ui-choice-detail">Original · {{ masterPages.length }} pages</span>
                </span>
                <svg
                  class="studio-flow-lock"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.7"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  role="img"
                  aria-label="Locked"
                >
                  <title>Locked</title>
                  <path :d="studioIcons.lock" />
                </svg>
              </button>
              <button
                type="button"
                class="studio-flow-drill"
                data-tour="master-steps"
                aria-label="Open Master steps"
                title="Open steps"
                @click="drillIntoSlot(inMaster ? selectedSlotKey : 'app', 'master')"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path :d="studioIcons['chevron-right']" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Project: the branch on top of Master, by name. Open: its flows. -->
          <div v-if="studio.projectId.value" class="studio-map-section" data-tour="project-variants">
            <!-- "Project" over its name, stacked, never side by side (owner, 2026-12-10). -->
            <div class="studio-map-section-title">
              <UiSectionLabel icon="journey">Project</UiSectionLabel>
              <span class="studio-map-section-name">{{ studio.projectName.value }}</span>
            </div>
            <!-- Short, ending in a key the agent looks up with `project.mjs ref <key>` (owner, 2026-12-10). -->
            <UiNotice v-if="driftNotice" tone="warning">
              {{ driftNotice }} <span v-if="projectDoc?.driftRef" class="studio-map-ref">Ref: {{ projectDoc.driftRef }}</span>
            </UiNotice>
            <div
              v-for="slot in projectSideSlots"
              :key="slot.key"
              class="studio-flow-row"
              :class="{
                'studio-flow-row--selected': !masterSide && selectedSlotKey === slot.key,
              }"
            >
              <button
                type="button"
                class="studio-flow-main"
                :aria-pressed="!masterSide && selectedSlotKey === slot.key"
                :data-route="firstRouteNode(slot.line)?.route"
                @click="selectSlot(slot.key, 'project')"
              >
                <span class="ui-choice-body">
                  <span class="ui-choice-label">{{ slot.name }}</span>
                  <span class="ui-choice-detail">{{ slot.line.nodes.length }} stops</span>
                </span>
              </button>
              <button
                type="button"
                class="studio-flow-drill"
                :aria-label="`Open ${slot.name} steps`"
                title="Open steps"
                @click="drillIntoSlot(slot.key, 'project')"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path :d="studioIcons['chevron-right']" />
                </svg>
              </button>
            </div>
            <p v-if="!projectSideSlots.length" class="ui-muted">No flows in this project yet.</p>
          </div>

          <!-- No project open: Master cannot be changed, so say where work happens and offer it. -->
          <div v-else class="studio-map-section">
            <UiSectionLabel icon="journey">Project</UiSectionLabel>
            <p class="ui-muted studio-map-section-hint">
              Master is locked. Changes are made in a project, on top of it.
            </p>
            <button
              v-for="item in studio.projectList.value"
              :key="item.slug"
              type="button"
              class="studio-project-closed"
              @click="studio.switchProject(item.slug)"
            >
              <span class="ui-choice-body">
                <span class="ui-choice-label">{{ item.name }}</span>
                <span class="ui-choice-detail">
                  {{ item.pages }} {{ item.pages === 1 ? "page" : "pages" }} changed
                </span>
              </span>
              <span class="studio-project-open">
                Open
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path :d="studioIcons['chevron-right']" />
                </svg>
              </span>
            </button>
            <!-- No projects yet: one click copies the request for the agent, and the toast says to
                 paste it in the chat (owner, 2026-12-12). The studio never makes the project itself. -->
            <button
              v-if="!studio.projectList.value.length"
              type="button"
              class="studio-first-project"
              @click="copyPromptForAgent(studio, projectPromptFor(studio.pack.name), { form: true })"
            >
              <span class="studio-request-fn">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path :d="studioIcons.plus" /></svg>
                Start your first project
              </span>
              <span class="studio-request-detail">No projects yet. Copy a short form, fill it in, and send it to your AI agent.</span>
            </button>
          </div>

          <UiButton size="sm" variant="ghost" @click="emit('see-all-flows')">
            See all flows ↗
          </UiButton>
        </template>

        <!-- Level 2: drilled-in flow node view (full scrollable steps, Overview at top-right) -->
        <template v-else>
          <!-- A reminder, not a danger: the plain notice (owner, 2026-12-11: "more like reminder
               tone"), and words that say where the designer is, not that they went wrong ("outside
               alone meant wrong but user isnt wrong"). -->
          <UiNotice v-if="resolved.outside">
            You're viewing a page outside this project flow.
          </UiNotice>

          <div class="studio-map-metro-card">
            <div class="studio-map-metro-head">
              <UiSelect
                v-if="masterSide && isMasterKey(drilledSlotKey) && masterParts.length > 1"
                size="sm"
                :model-value="drilledSlotKey ?? 'app'"
                :options="masterParts"
                aria-label="Part of Master"
                @update:model-value="openMasterPart"
              />
              <!-- What the picked part holds ("18 pages", "11 stops"), a quiet grey line under the menu. -->
              <span
                v-if="masterSide && isMasterKey(drilledSlotKey) && masterParts.length > 1"
                class="studio-map-metro-meta"
              >{{ masterParts.find((p) => p.value === (drilledSlotKey ?? 'app'))?.detail }}</span>
              <!-- No step count here (owner, 2026-12-10). Inside a project flow, on a page the project
                   changed, the switch back to Master's version takes its place; outside the flow, nothing. -->
              <UiSwitch
                v-else-if="hasOriginal && (!resolved.outside || studio.comparing.value)"
                v-model="showOriginal"
                label="Show original"
              />
              <UiButton
                v-if="resolved.line && resolved.line.nodes.length"
                size="sm"
                variant="accent"
                @click="overviewOpen = true"
              >
                Overview
              </UiButton>
            </div>

            <div class="studio-map-metro-scroll">
              <MetroMini
                v-if="resolved.line && resolved.line.nodes.length"
                :line="resolved.line"
                :route="studio.route.value"
                :label-of="labelOf"
                :show-all="true"
                :blocked-of="blockedOf"
                @go="navigateAndMaybeClose"
              />
              <p v-else class="ui-muted">No steps in this flow yet.</p>
            </div>
          </div>

          <UiButton
            size="sm"
            variant="ghost"
            class="studio-map-see-all"
            @click="emit('see-all-flows')"
          >
            See all flows ↗
          </UiButton>
        </template>

      </div>

      <!-- Full flow chart Overview modal -->
      <div
        v-if="overviewOpen && resolved.line"
        class="studio-modal-backdrop"
        role="dialog"
        aria-modal="true"
        :aria-label="resolved.name + ' overview'"
        @click.self="overviewOpen = false"
      >
        <div class="studio-modal studio-modal--wide">
          <div class="studio-modal-head">
            <strong class="studio-modal-title">{{ resolved.name }}</strong>
            <div class="ui-row">
              <UiSegmented
                :items="[
                  { id: 'actual', label: 'Actual Size' },
                  { id: 'overview', label: 'Overview' },
                ]"
                :model-value="overviewSize"
                size="sm"
                aria-label="Chart resolution"
                @update:model-value="(val) => (overviewSize = val as 'actual' | 'overview')"
              />
              <UiButton
                v-if="selectedOverviewTarget?.route"
                size="sm"
                variant="primary"
                @click="jumpFromOverview(selectedOverviewTarget.route, selectedOverviewTarget.id)"
              >
                Jump to {{ labelOf(selectedOverviewTarget.route) }} ↗
              </UiButton>
              <UiIconButton icon="close" label="Close overview" size="sm" @click="overviewOpen = false" />
            </div>
          </div>
          <div ref="overviewChart" class="studio-modal-chart">
            <FlowChart
              :scenario="resolved.line"
              :scale="overviewScale"
              :selected="overviewSelection"
              :here="overviewHere"
              :name-of="labelOf"
              @select="overviewSelection = $event"
              @open="(route, step) => jumpFromOverview(route, step)"
            />
          </div>
        </div>
      </div>
    </aside>
  </div>
</template>
