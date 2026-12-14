<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useStudioContext } from "../../platform/app/context";
import {
  activeAppTriggerGroups,
  activeBranchGroups,
  activeSheetPreviewGroup,
} from "../scenarios/registry";
import { studioIcons } from "../iconRegistry";
import type { SceneChoice } from "../../platform/app/types";
import { UiBadge, UiButton, UiChoiceCard, UiSectionLabel, UiSelect } from "../ui";
import ScenarioBranches from "./ScenarioBranches.vue";
import ArrivalReplay from "./ArrivalReplay.vue";
import { arrivalOf } from "../../platform/app/arrival";
import SectionStateControls from "./SectionStateControls.vue";
import PageDataControls from "./PageDataControls.vue";
import { tour } from "../tour/tour";

defineOptions({ name: "StudioJourneyStateConsole" });

const props = withDefaults(
  defineProps<{ tab?: "journey" | "state" | "data" }>(),
  { tab: "journey" },
);
const emit = defineEmits<{
  "open-settings": [];
  "update:tab": [tab: "journey" | "state" | "data"];
}>();
const studio = useStudioContext();

const localTab = ref<"journey" | "state" | "data">(props.tab);
const activeTab = computed<"journey" | "state" | "data">({
  get: () => props.tab ?? localTab.value,
  set: (val) => {
    localTab.value = val;
    emit("update:tab", val);
  },
});

const branchGroups = computed(() => activeBranchGroups(studio.pack, studio.route.value, studio));
const appTriggerGroups = computed(() => activeAppTriggerGroups(studio.pack, studio));
const hasPageTriggers = computed(() => branchGroups.value.length > 0);
const hasAppTriggers = computed(() => appTriggerGroups.value.length > 0);
const hasTriggerBlocks = computed(() => hasPageTriggers.value || hasAppTriggers.value);
const sheetPreviewGroup = computed(() =>
  activeSheetPreviewGroup(studio.pack, studio.route.value, studio),
);
// The condition sets this page acts on, split cleanly into:
// - passive event conditions ("outcome": armed now, applied on the user's next tap/action)
// - live world/context switches ("context": changes what the screen shows immediately)
const conditionSets = computed(() =>
  studio.pageConditionSets.value.map((scope) => ({
    scope,
    mode: studio.pack.scenarios.conditionMode?.(scope) ?? "outcome",
    choices: studio.pack.scenarios.journeyChoices(scope),
  })),
);
const outcomeConditionSets = computed(() =>
  conditionSets.value.filter((set) => set.mode === "outcome"),
);
const contextConditionSets = computed(() =>
  conditionSets.value.filter((set) => set.mode === "context"),
);
const pageStates = computed(() => studio.pack.scenarios.pageStates(studio.route.value));
const sectionSlots = computed(() => studio.pack.scenarios.sectionSlots(studio.route.value));
const pageDataSpec = computed(() => studio.pack.scenarios.pageData(studio.route.value));
const dataModules = computed(() =>
  (studio.pack.dataModules ?? []).filter((m) => m.routes.includes(studio.route.value)),
);

// A page that arrives with a push or a toast can play that arrival again.
const hasArrival = computed(() => Boolean(arrivalOf(studio, studio.route.value)));
const hasJourneyControls = computed(
  () => hasArrival.value || hasTriggerBlocks.value || conditionSets.value.length > 0,
);
const hasStateControls = computed(
  () =>
    pageStates.value.length > 1 ||
    sectionSlots.value.length > 0 ||
    Boolean(sheetPreviewGroup.value),
);
const hasDataControls = computed(
  () =>
    pageDataSpec.value.fields.length > 0 ||
    pageDataSpec.value.capabilities.length > 0 ||
    dataModules.value.length > 0,
);

// During the tour the Console always opens on a tab with something to try (owner, 2026-12-13): Journey
// when this page has events, else State, else Data, so a card or a page picked in the tour never
// leaves them on an empty tab.
watch(
  () => [tour.step >= 0, studio.route.value, hasJourneyControls.value, hasStateControls.value] as const,
  ([touring]) => {
    if (!touring) return;
    const want = hasJourneyControls.value ? "journey" : hasStateControls.value ? "state" : "data";
    if (activeTab.value !== want) activeTab.value = want;
  },
  { immediate: true },
);

// Modified means a pick was made, not that the data put another condition in effect.
const journeyModified = computed(() =>
  conditionSets.value.some((set) => studio.scenePlan.value.journeys[set.scope] !== undefined),
);

// A condition that cannot act with the test data as it is reads like a trigger that lacks what it
// needs: greyed, the reason under its name, and the ways to get it under one Fix menu. Taking a way
// also picks the condition, since that is what the designer asked for (owner, 2026-12-12).
const needOf = (choice: SceneChoice) => choice.needs?.(studio) ?? null;
function waysOf(choice: SceneChoice) {
  return (needOf(choice)?.ways ?? []).map((way, index) => ({
    value: String(index),
    label: way.label,
    detail:
      "goTo" in way
        ? `Opens ${studio.studioText(studio.allRoutes.value.find((r) => r.id === way.goTo)?.title ?? { en: way.goTo })}`
        : "Now, on this page",
  }));
}
async function take(choice: SceneChoice, scope: string, index: string) {
  const way = needOf(choice)?.ways?.[Number(index)];
  if (!way) return;
  studio.chooseJourney(choice.id, scope);
  if ("goTo" in way) studio.navigate(way.goTo);
  else await way.run(studio);
}

const stateModified = computed(
  () =>
    studio.pageScene.value !== "ready" ||
    Object.values(studio.sectionScenes.value).some((s) => s && s !== "ready"),
);
</script>

<template>
  <aside class="studio-test-column" aria-label="Test controls">
    <div class="studio-test-tabs" role="tablist" aria-label="Test dimensions">
      <button
        type="button"
        role="tab"
        class="studio-test-tab"
        :class="{ 'studio-test-tab--active': activeTab === 'journey' }"
        :aria-selected="activeTab === 'journey'"
        @click="activeTab = 'journey'"
      >
        <span class="studio-test-num">1</span>
        <span>Journey</span>
        <span
          class="studio-avail-dot"
          :class="{
            'studio-avail-dot--modified': journeyModified,
            'studio-avail-dot--on': !journeyModified && hasJourneyControls,
          }"
          aria-hidden="true"
        />
      </button>

      <button
        type="button"
        role="tab"
        class="studio-test-tab"
        :class="{ 'studio-test-tab--active': activeTab === 'state' }"
        :aria-selected="activeTab === 'state'"
        @click="activeTab = 'state'"
      >
        <span class="studio-test-num">2</span>
        <span>State</span>
        <span
          class="studio-avail-dot"
          :class="{
            'studio-avail-dot--modified': stateModified,
            'studio-avail-dot--on': !stateModified && hasStateControls,
          }"
          aria-hidden="true"
        />
      </button>

      <button
        type="button"
        role="tab"
        class="studio-test-tab"
        :class="{ 'studio-test-tab--active': activeTab === 'data' }"
        :aria-selected="activeTab === 'data'"
        @click="activeTab = 'data'"
      >
        <span class="studio-test-num">3</span>
        <span>Data</span>
        <span
          class="studio-avail-dot"
          :class="{ 'studio-avail-dot--on': hasDataControls }"
          aria-hidden="true"
        />
      </button>
      <span class="studio-test-tabs-end"><slot name="tabs-end" /></span>
    </div>

    <div class="studio-test-body">
      <template v-if="activeTab === 'journey'">
        <ArrivalReplay />
        <hr v-if="hasArrival && (hasPageTriggers || conditionSets.length || hasAppTriggers)" class="ui-divider" />
        <ScenarioBranches scope="page" />
        <hr v-if="hasPageTriggers && conditionSets.length" class="ui-divider" />
        <div v-if="outcomeConditionSets.length" class="ui-stack ui-stack--sm">
          <div class="ui-row ui-row--between">
            <UiSectionLabel icon="journey">Event conditions</UiSectionLabel>
          </div>
          <!-- Passive pre-conditions: armed here, applied when the user acts on the page. -->
          <div
            v-for="set in outcomeConditionSets"
            :key="set.scope"
            class="studio-outcome-list"
            :class="{ 'studio-outcome-list--set': outcomeConditionSets.length > 1 }"
            role="radiogroup"
            aria-label="Event conditions"
          >
            <template v-for="(choice, i) in set.choices" :key="choice.id">
              <div v-if="needOf(choice)" class="studio-outcome-row studio-outcome-row--needs">
                <span class="studio-outcome-meta">
                  <span class="studio-outcome-label">
                    {{ choice.label }}
                    <UiBadge v-if="i === 0">Default</UiBadge>
                  </span>
                  <span class="studio-branch-note">{{ needOf(choice)?.reason }}</span>
                </span>
                <UiSelect
                  v-if="waysOf(choice).length"
                  model-value=""
                  size="sm"
                  placeholder="Fix"
                  :options="waysOf(choice)"
                  :aria-label="`Fix: ${needOf(choice)?.reason}`"
                  @update:model-value="(index) => take(choice, set.scope, index)"
                />
              </div>
              <label
                v-else
                class="studio-outcome-row"
                :class="{ 'studio-outcome-row--selected': studio.conditionIn(set.scope) === choice.id }"
              >
                <input
                  type="radio"
                  :name="`journey-outcome-${set.scope}`"
                  :value="choice.id"
                  :checked="studio.conditionIn(set.scope) === choice.id"
                  :disabled="choice.disabled"
                  @change="studio.chooseJourney(choice.id, set.scope)"
                />
                <span class="studio-outcome-label">
                  {{ choice.label }}
                  <UiBadge v-if="i === 0">Default</UiBadge>
                </span>
                <svg
                  v-if="studio.conditionIn(set.scope) === choice.id"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path :d="studioIcons.check" />
                </svg>
              </label>
            </template>
          </div>
        </div>
        <hr v-if="outcomeConditionSets.length && contextConditionSets.length" class="ui-divider" />
        <div v-if="contextConditionSets.length" class="ui-stack ui-stack--sm">
          <div class="ui-row ui-row--between">
            <UiSectionLabel icon="journey">World &amp; context</UiSectionLabel>
          </div>
          <!-- Live context switches: change what the screen shows immediately (e.g. camera target, travel-day mode). -->
          <div
            v-for="set in contextConditionSets"
            :key="set.scope"
            class="studio-outcome-list"
            :class="{ 'studio-outcome-list--set': contextConditionSets.length > 1 }"
            role="radiogroup"
            aria-label="World and context"
          >
            <template v-for="(choice, i) in set.choices" :key="choice.id">
              <div v-if="needOf(choice)" class="studio-outcome-row studio-outcome-row--needs">
                <span class="studio-outcome-meta">
                  <span class="studio-outcome-label">
                    {{ choice.label }}
                    <UiBadge v-if="i === 0">Default</UiBadge>
                  </span>
                  <span class="studio-branch-note">{{ needOf(choice)?.reason }}</span>
                </span>
                <UiSelect
                  v-if="waysOf(choice).length"
                  model-value=""
                  size="sm"
                  placeholder="Fix"
                  :options="waysOf(choice)"
                  :aria-label="`Fix: ${needOf(choice)?.reason}`"
                  @update:model-value="(index) => take(choice, set.scope, index)"
                />
              </div>
              <label
                v-else
                class="studio-outcome-row"
                :class="{ 'studio-outcome-row--selected': studio.conditionIn(set.scope) === choice.id }"
              >
                <input
                  type="radio"
                  :name="`journey-context-${set.scope}`"
                  :value="choice.id"
                  :checked="studio.conditionIn(set.scope) === choice.id"
                  :disabled="choice.disabled"
                  @change="studio.chooseJourney(choice.id, set.scope)"
                />
                <span class="studio-outcome-label">
                  {{ choice.label }}
                  <UiBadge v-if="i === 0">Default</UiBadge>
                </span>
                <svg
                  v-if="studio.conditionIn(set.scope) === choice.id"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path :d="studioIcons.check" />
                </svg>
              </label>
            </template>
          </div>
        </div>
        <hr v-if="hasAppTriggers && (hasPageTriggers || conditionSets.length)" class="ui-divider" />
        <ScenarioBranches scope="app" />
        <div v-if="!hasJourneyControls" class="ui-empty-card">
          <p>This screen has no external events or branch conditions to override.</p>
        </div>
      </template>

      <template v-else-if="activeTab === 'state'">
        <template v-if="hasStateControls">
          <div class="ui-row ui-row--between">
            <UiSectionLabel icon="state">Page state</UiSectionLabel>
            <UiButton size="sm" variant="ghost" @click="studio.resetSceneTab('state')">
              Reset
            </UiButton>
          </div>
          <div
            v-if="pageStates.length > 1"
            class="ui-stack ui-stack--sm"
            role="radiogroup"
            aria-label="Page state"
          >
            <UiChoiceCard
              v-for="st in pageStates"
              :key="st.id"
              name="page-state"
              :value="st.id"
              :checked="studio.pageScene.value === st.id"
              :label="st.label"
              :detail="st.detail"
              :disabled="st.disabled"
              @select="studio.choosePage(st.id)"
            />
          </div>
          <SectionStateControls />
          <template v-if="sheetPreviewGroup">
            <hr class="ui-divider" />
            <div class="ui-stack ui-stack--sm">
              <UiSectionLabel>{{ sheetPreviewGroup.label || "Sheet previews" }}</UiSectionLabel>
              <div class="studio-branch-list">
                <button
                  v-if="sheetPreviewGroup.defaultPage"
                  type="button"
                  class="studio-branch-btn"
                  @click="sheetPreviewGroup.defaultPage?.(studio)"
                >
                  <span class="studio-branch-meta">
                    <span class="studio-branch-label">Base page</span>
                    <span class="studio-branch-target">Dismiss active sheet</span>
                  </span>
                </button>
                <button
                  v-for="branch in sheetPreviewGroup.branches"
                  :key="branch.id"
                  type="button"
                  class="studio-branch-btn"
                  @click="branch.run(studio)"
                >
                  <span class="studio-branch-meta">
                    <span class="studio-branch-label">{{ branch.label }}</span>
                    <span v-if="branch.target" class="studio-branch-target">{{ branch.target }}</span>
                  </span>
                </button>
              </div>
            </div>
          </template>
        </template>
        <div v-else class="ui-empty-card">
          <p>No alternate page or section states are configured for this screen.</p>
        </div>
      </template>

      <template v-else>
        <PageDataControls @open-settings="emit('open-settings')" />
        <div v-if="!hasDataControls" class="ui-empty-card">
          <p>No page-specific data shortcuts are pinned here.</p>
          <div>
            <UiButton size="sm" @click="emit('open-settings')">Open Settings</UiButton>
          </div>
        </div>
      </template>
    </div>
  </aside>
</template>
