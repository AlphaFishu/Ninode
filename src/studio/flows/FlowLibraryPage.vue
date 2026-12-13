<script setup lang="ts">
import { computed, inject, onMounted, ref, type Ref } from "vue";
import { useStudioContext } from "../../platform/app/context";
import { scenariosOfPack, type JourneyScenario } from "./journeys";
import { chooseStep, pageOf, stepHere } from "./currentStep";
import { layoutFlow } from "./chart/layout";
import { chartOf, type ProjectFlowDoc } from "../projects/flows";
import FlowChart from "./chart/FlowChart.vue";
import { copyPromptForAgent, flowsPromptFor } from "../projects/copyPrompt";
import { studioIcons } from "../iconRegistry";
import { UiBadge, UiButton, UiIconButton, UiSegmented } from "../ui";

defineOptions({ name: "StudioFlowLibraryPage" });

const emit = defineEmits<{ open: [route: string] }>();
const studio = useStudioContext();


const searchQuery = ref("");
const resolution = ref<"actual" | "overview">("actual");
const activeDomainId = ref<string>("");
const selectedFlow = ref<JourneyScenario | null>(null);
const selectedKey = ref<string | null>(null);
const domainBarRef = ref<HTMLElement | null>(null);

const packFlows = computed(() => scenariosOfPack(studio.pack));
const projectFlowDoc = inject<Ref<ProjectFlowDoc> | null>("studioProjectFlowDoc", null);

const groups = computed(() => {
  const result: { id: string; title: string; scenarios: JourneyScenario[] }[] = [];
  if (packFlows.value.overview) {
    result.push({
      id: "overview",
      title: "Overview",
      scenarios: [packFlows.value.overview],
    });
  }
  for (const domain of packFlows.value.domains) {
    if (domain.scenarios.length) {
      result.push({ id: domain.id, title: domain.title, scenarios: domain.scenarios });
    }
  }
  const projectFlows = projectFlowDoc?.value.flows ?? [];
  if (projectFlows.length) {
    result.push({
      id: "project-paths",
      title: studio.projectName.value || "Project paths",
      scenarios: projectFlows.map((flow) => chartOf(flow, "project:")),
    });
  }
  return result;
});

const hasAnyFlow = computed(() => groups.value.some((g) => g.scenarios.length > 0));

const labelOf = (routeId: string) => {
  const found = studio.allRoutes.value.find((r) => r.id === routeId);
  return found ? studio.studioText(found.title) : routeId;
};

function matchesFor(scenario: JourneyScenario): Set<string> {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return new Set();
  const out = new Set<string>();
  for (const node of scenario.nodes) {
    const pageName = node.route ? labelOf(node.route) : "";
    if (
      node.label.toLowerCase().includes(q) ||
      pageName.toLowerCase().includes(q) ||
      (node.detail ?? "").toLowerCase().includes(q)
    ) {
      out.add(node.id);
    }
  }
  return out;
}

function jumpToDomain(id: string) {
  activeDomainId.value = id;
  const target = document.getElementById(`flow-domain-${id}`);
  target?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function jumpToFirstMatch() {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return;
  for (const group of groups.value) {
    for (const scenario of group.scenarios) {
      if (
        scenario.title.toLowerCase().includes(q) ||
        matchesFor(scenario).size > 0
      ) {
        const el = document.getElementById(`flow-scenario-${scenario.id}`);
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
  }
}

function selectInFlow(scenario: JourneyScenario, key: string) {
  selectedFlow.value = scenario;
  selectedKey.value = key;
}

function openConditions(scenario: JourneyScenario) {
  selectedFlow.value = scenario;
  selectedKey.value = "meta";
}

const detailsInfo = computed(() => {
  const flow = selectedFlow.value;
  const key = selectedKey.value;
  if (!flow || !key) return null;
  if (key === "meta") {
    return {
      title: flow.title,
      subtitle: flow.summary,
      targetNode: flow.nodes.find((n) => n.route),
      flow,
    };
  }
  if (key.startsWith("step:")) {
    const id = key.slice(5);
    const node = flow.nodes.find((n) => n.id === id);
    return {
      title: node ? (node.route ? labelOf(node.route) : node.label) : id,
      subtitle: node?.detail || node?.label || "",
      targetNode: pageOf(flow, key),
      flow,
    };
  }
  if (key.startsWith("arrow:")) {
    const edge = flow.edges[Number(key.slice(6))];
    return {
      title: edge?.condition || edge?.label || "Transition",
      subtitle: edge ? `${edge.from} → ${edge.to}` : "",
      targetNode: pageOf(flow, key),
      flow,
    };
  }
  return null;
});

function openStepInApp(flow: JourneyScenario, route: string, stepId?: string) {
  if (stepId) chooseStep(flow.id, stepId, route);
  const url = new URL(window.location.href);
  url.searchParams.set("journey", flow.id);
  window.history.replaceState(window.history.state, "", url);
  emit("open", route);
}

function overviewScaleFor(scenario: JourneyScenario): number {
  if (resolution.value !== "overview") return 1;
  const layout = layoutFlow(scenario, labelOf);
  const frameWidth = typeof window !== "undefined" ? Math.max(320, window.innerWidth - 96) : 960;
  return layout.width > frameWidth ? Math.max(0.35, frameWidth / layout.width) : 1;
}

onMounted(() => {
  if (groups.value.length && !activeDomainId.value) {
    activeDomainId.value = groups.value[0].id;
  }
  const journey = new URL(window.location.href).searchParams.get("journey");
  if (!journey) return;
  requestAnimationFrame(() => {
    document
      .getElementById(`flow-scenario-${journey}`)
      ?.scrollIntoView({ behavior: "auto", block: "start" });
  });
});
</script>

<template>
  <div class="flows-doc">
    <div class="flows-pinned">
      <div ref="domainBarRef" class="flows-domain-bar" role="navigation" aria-label="Flow domains">
        <button
          v-for="group in groups"
          :key="group.id"
          type="button"
          class="ui-button ui-button--ghost ui-button--sm"
          :class="{ 'ui-button--accent': activeDomainId === group.id }"
          @click="jumpToDomain(group.id)"
        >
          {{ group.title }}
        </button>
      </div>

      <div class="flows-toolbar">
        <input
          v-model="searchQuery"
          type="search"
          class="ui-search ui-search--sm flows-search"
          placeholder="Search steps or flows…"
          aria-label="Search flows"
          @keydown.enter="jumpToFirstMatch"
        />
        <div class="flows-legend" aria-label="Legend">
          <UiBadge>Screen</UiBadge>
          <UiBadge tone="warning">Decision</UiBadge>
          <UiBadge tone="note">Event</UiBadge>
          <UiBadge tone="outline">Boundary</UiBadge>
          <UiBadge tone="outline" class="flows-legend-not-built">Not built</UiBadge>
        </div>
        <UiSegmented
          :items="[
            { id: 'actual', label: 'Actual Size' },
            { id: 'overview', label: 'Overview' },
          ]"
          :model-value="resolution"
          size="sm"
          aria-label="Chart resolution"
          @update:model-value="(val) => (resolution = val as 'actual' | 'overview')"
        />
      </div>
    </div>

    <div class="flows-content">
      <!-- No flows yet: say what a flow is, where it comes from, and offer the request for the agent
           (owner, 2026-12-12: the old line was vague). -->
      <div v-if="!hasAnyFlow" class="flows-empty">
        <div class="flows-empty-card">
          <p class="flows-empty-title">No flows yet</p>
          <p class="flows-empty-body">
            A flow is a path someone takes through your app, like booking a stay from search to
            payment. Each one shows here as a chart you can walk on the phone, step by step.
          </p>
          <p class="flows-empty-body">
            Flows come from your product knowledge. Your AI agent can write them from any document,
            Confluence page or Figma file you share, with a little context.
          </p>
          <button type="button" class="flows-empty-ask" @click="copyPromptForAgent(studio, flowsPromptFor(studio.pack.name), { form: true })">
            <span class="flows-empty-ask-fn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path :d="studioIcons.plus" /></svg>
              Write my flows
            </span>
            <span class="flows-empty-ask-detail">Copy a short form, fill it in with your PRD, Figma or links, and send it to your AI agent.</span>
          </button>
        </div>
      </div>

      <template v-else>
        <section
          v-for="group in groups"
          :id="'flow-domain-' + group.id"
          :key="group.id"
          class="flows-group"
        >
          <h2 class="flows-group-title">{{ group.title }}</h2>
          <article
            v-for="scenario in group.scenarios"
            :id="'flow-scenario-' + scenario.id"
            :key="scenario.id"
            class="ui-panel flows-scenario"
          >
            <header class="flows-scenario-head">
              <div class="ui-stack ui-stack--xs">
                <h3>{{ scenario.title }}</h3>
                <p v-if="scenario.summary" class="ui-muted">{{ scenario.summary }}</p>
              </div>
              <UiButton size="sm" variant="ghost" @click="openConditions(scenario)">
                Conditions &amp; sources
              </UiButton>
            </header>
            <div class="flows-chart-scroll">
              <FlowChart
                v-if="scenario.nodes.length"
                :scenario="scenario"
                :selected="selectedFlow?.id === scenario.id ? selectedKey : null"
                :matches="matchesFor(scenario)"
                :scale="overviewScaleFor(scenario)"
                :here="
                  stepHere(scenario, studio.route.value)
                    ? new Set([stepHere(scenario, studio.route.value)!])
                    : undefined
                "
                :name-of="labelOf"
                @select="(k) => selectInFlow(scenario, k)"
                @open="(route, step) => openStepInApp(scenario, route, step)"
              />
              <p v-else class="ui-muted">This flow has no steps yet.</p>
            </div>
          </article>
        </section>
      </template>
    </div>

    <!-- Floating details panel beneath the pinned bar (bottom sheet on mobile) -->
    <aside v-if="detailsInfo" class="ui-panel flows-details" aria-label="Flow details">
      <div class="flows-details-head">
        <strong>{{ detailsInfo.title }}</strong>
        <UiIconButton icon="close" label="Close details" size="sm" @click="selectedKey = null" />
      </div>
      <div class="flows-details-body">
        <p v-if="detailsInfo.subtitle">{{ detailsInfo.subtitle }}</p>
        <div v-if="detailsInfo.flow.entryConditions.length" class="ui-stack ui-stack--xs">
          <div class="ui-overline">Entry conditions</div>
          <ul class="flows-details-list">
            <li v-for="cond in detailsInfo.flow.entryConditions" :key="cond">{{ cond }}</li>
          </ul>
        </div>
        <div v-if="detailsInfo.flow.limits?.length" class="ui-stack ui-stack--xs">
          <div class="ui-overline">Limits</div>
          <ul class="flows-details-list">
            <li v-for="lim in detailsInfo.flow.limits" :key="lim">{{ lim }}</li>
          </ul>
        </div>
        <div class="ui-muted">
          Source feature: <code>{{ detailsInfo.flow.sourceFeature }}</code>
          <span v-if="detailsInfo.flow.sourceDecisionIds?.length">
            · Decisions: {{ detailsInfo.flow.sourceDecisionIds.join(", ") }}
          </span>
        </div>
        <div v-if="detailsInfo.targetNode?.route">
          <UiButton
            variant="primary"
            size="sm"
            @click="
              openStepInApp(
                detailsInfo.flow,
                detailsInfo.targetNode.route,
                detailsInfo.targetNode.id,
              )
            "
          >
            Open in app ({{ labelOf(detailsInfo.targetNode.route) }}) ↗
          </UiButton>
        </div>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.flows-doc {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--studio-background);
}
.flows-pinned {
  flex: none;
  z-index: 30;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--studio-space-4);
  padding: var(--studio-space-4) var(--studio-space-6);
  border-bottom: 1px solid var(--studio-border);
  background: var(--studio-surface);
}
.flows-domain-bar {
  display: flex;
  gap: var(--studio-space-2);
  overflow-x: auto;
  max-width: 100%;
}
.flows-toolbar {
  flex: 1 1 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--studio-space-3);
}
.flows-search {
  width: 220px;
}
.flows-legend {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--studio-space-2);
}
/* Not built: outlined like Boundary, with the red dashed edge the step has on the chart, so it
   reads as a kind of step, not as the red error lines (owner, 2026-12-11). */
.flows-legend-not-built {
  border: 1px dashed var(--studio-negative);
  color: var(--studio-negative);
}
/* The size pill keeps to the right edge, as in the map's overview window (owner, 2026-12-11). */
.flows-toolbar > .ui-segmented {
  margin-left: auto;
}
.flows-content {
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: grid;
  align-content: start;
  gap: var(--studio-space-7);
  padding: var(--studio-space-6);
}
.flows-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 48vh;
  font-family: var(--studio-font-sans);
}

.flows-empty-card {
  display: grid;
  gap: var(--studio-space-4);
  max-width: 440px;
}

.flows-empty-title {
  margin: 0;
  color: var(--studio-text-strong);
  font-size: var(--studio-text-xl);
  font-weight: 600;
}

.flows-empty-body {
  margin: 0;
  color: var(--studio-text-muted);
  font-size: var(--studio-text-base);
  line-height: var(--studio-leading);
}

.flows-empty-ask {
  display: grid;
  gap: 2px;
  margin-top: var(--studio-space-4);
  padding: var(--studio-space-5) var(--studio-space-6);
  border: 1px dashed var(--studio-border-strong);
  border-radius: var(--studio-radius-md);
  background: var(--studio-surface);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background var(--studio-t-fast) var(--studio-ease);
}

.flows-empty-ask:hover {
  background: var(--studio-surface-hover);
}

.flows-empty-ask:focus-visible {
  outline: 2px solid var(--studio-focus);
  outline-offset: 2px;
}

.flows-empty-ask-fn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--studio-text-strong);
  font-size: var(--studio-text-md);
  font-weight: 600;
}

.flows-empty-ask-detail {
  padding-left: 21px;
  color: var(--studio-text-muted);
  font-size: var(--studio-text-sm);
}
.flows-group {
  display: grid;
  gap: var(--studio-space-5);
  scroll-margin-top: 84px;
}
.flows-group-title {
  font-family: var(--studio-font-sans);
  font-size: var(--studio-text-xl);
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--studio-text-strong);
}
.flows-scenario {
  overflow: hidden;
}
.flows-scenario-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--studio-space-4);
  padding: var(--studio-space-4) var(--studio-space-6);
  border-bottom: 1px solid var(--studio-border);
}
.flows-scenario-head h3 {
  font-family: var(--studio-font-sans);
  font-size: var(--studio-text-lg);
  font-weight: 600;
  color: var(--studio-text-strong);
}
.flows-chart-scroll {
  overflow-x: auto;
  padding: var(--studio-space-6);
  background: var(--studio-surface-subtle);
}
.flows-details {
  position: fixed;
  top: 120px;
  right: 20px;
  z-index: 50;
  width: min(360px, 90vw);
  max-height: calc(100dvh - 144px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: var(--studio-shadow-2);
}
.flows-details-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--studio-space-4);
  padding: var(--studio-space-4) var(--studio-space-5);
  border-bottom: 1px solid var(--studio-border);
  background: var(--studio-surface);
  font-family: var(--studio-font-sans);
  font-size: var(--studio-text-md);
  color: var(--studio-text-strong);
}
.flows-details-body {
  flex: 1;
  overflow-y: auto;
  padding: var(--studio-space-5);
  display: grid;
  gap: var(--studio-space-4);
  font-family: var(--studio-font-sans);
  font-size: var(--studio-text-sm);
}
.flows-details-list {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 4px;
}

@media (max-width: 767px) {
  .flows-pinned {
    padding: var(--studio-space-4);
    gap: var(--studio-space-3);
  }
  .flows-toolbar {
    width: 100%;
  }
  .flows-search {
    width: 100%;
    flex: 1 1 100%;
  }
  .flows-legend {
    display: none;
  }
  .flows-content {
    padding: var(--studio-space-4);
    gap: var(--studio-space-6);
  }
  .flows-scenario-head {
    padding: var(--studio-space-4);
  }
  .flows-chart-scroll {
    padding: var(--studio-space-4);
  }
  .flows-details {
    top: auto;
    right: 0;
    bottom: 0;
    left: 0;
    width: 100%;
    max-height: 55dvh;
    border-radius: var(--studio-radius-lg) var(--studio-radius-lg) 0 0;
  }
}
</style>
