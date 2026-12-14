<script setup lang="ts">
import { computed, reactive, watch } from "vue";
import type { ScenarioBranch, ScenarioBranchGroup, TriggerKind } from "../../platform/app/types";
import { UiSelect } from "../ui";
import { triggerReport } from "../scenarios/triggerOutcome";
import { useStudioContext } from "../../platform/app/context";
import { activeAppTriggerGroups, activeBranchGroups } from "../scenarios/registry";
import { studioIcons } from "../iconRegistry";
import { UiSectionLabel } from "../ui";

defineOptions({ name: "StudioScenarioBranches" });

const props = withDefaults(
  defineProps<{ scope?: "page" | "app" | "all" }>(),
  { scope: "all" },
);

const studio = useStudioContext();

const routeGroups = computed(() =>
  props.scope === "app" ? [] : activeBranchGroups(studio.pack, studio.route.value, studio),
);
const appGroups = computed(() =>
  props.scope === "page" ? [] : activeAppTriggerGroups(studio.pack, studio),
);

const TRIGGER_BADGE: Record<TriggerKind, string> = {
  update: "Page update trigger",
  "next-page": "Next page trigger",
  "system-sheet": "System popup trigger",
  timer: "Timer trigger",
  "external-return": "External return",
  "app-wide": "App-wide trigger",
};

function kindOfBranch(branch: ScenarioBranch, group: ScenarioBranchGroup, isAppWide: boolean): TriggerKind {
  if (branch.triggerKind) return branch.triggerKind;
  if (branch.opensPage) return "next-page";
  if (isAppWide || group.kind === "app-wide") return "app-wide";
  if (group.kind === "system-sheet" || group.kind === "timer" || group.kind === "external-return") {
    return group.kind;
  }
  return "update";
}

interface RenderedGroup {
  key: string;
  group: ScenarioBranchGroup;
  isPopupGroup: boolean;
  isCondition: boolean;
  isTrigger: boolean;
  isAppWide: boolean;
  sections: { key: string; badge: string; branches: readonly ScenarioBranch[] }[];
}

function renderGroup(group: ScenarioBranchGroup, index: number, isAppWide: boolean): RenderedGroup {
  const isPopupGroup = Boolean(group.defaultPage);
  const isCondition = group.kind === "condition";
  const isTrigger = !isPopupGroup && !isCondition;
  const all = group.branches;
  if (!isTrigger) {
    return {
      key: `${isAppWide ? "app" : "route"}-${index}-${group.label}`,
      group,
      isPopupGroup,
      isCondition,
      isTrigger,
      isAppWide,
      sections: [{ key: "all", badge: "", branches: all }],
    };
  }
  const byKind = new Map<TriggerKind, ScenarioBranch[]>();
  for (const branch of all) {
    const kind = kindOfBranch(branch, group, isAppWide);
    const list = byKind.get(kind);
    if (list) list.push(branch);
    else byKind.set(kind, [branch]);
  }
  const sections = [...byKind.entries()].map(([kind, branches]) => ({
    key: kind,
    badge: TRIGGER_BADGE[kind],
    branches,
  }));
  return {
    key: `${isAppWide ? "app" : "route"}-${index}-${group.label}`,
    group,
    isPopupGroup,
    isCondition,
    isTrigger,
    isAppWide,
    sections,
  };
}

const renderedGroups = computed<RenderedGroup[]>(() => [
  ...routeGroups.value.map((g, i) => renderGroup(g, i, false)),
  ...appGroups.value.map((g, i) => renderGroup(g, i, true)),
]);

// A trigger always answers. Two layers, so it never depends on how well a product was written:
// - Before the click: a trigger that declares what it needs shows the reason on its card and is
//   not run. Its "Fix" menu lists the ways to get it: now on this page, or the page of the app
//   where a user would get it.
// - After the click: the workbench awaits the trigger's real completion (cancellable via
//   `studio.waitFor`), watches the phone, and reports silence or a missing navigation without
//   false alarms when the designer navigated away or a multi-step scan took longer than 1.5 s.
const reports = reactive<Record<string, string>>({});
const clearReports = () => Object.keys(reports).forEach((id) => delete reports[id]);
watch(
  () => [studio.route.value, studio.projectId.value, studio.originalOnly.value],
  clearReports,
);

/** Did anything change on the phone's screen? Call the returned function to stop and read. */
function watchPhone() {
  let touched = false;
  const frame = document.querySelector(".device-canvas:not(.device-canvas--following) .device-frame");
  const observer = new MutationObserver(() => (touched = true));
  if (frame)
    observer.observe(frame, { subtree: true, childList: true, characterData: true, attributes: true });
  return () => {
    observer.disconnect();
    return touched;
  };
}

async function fire(rendered: RenderedGroup, branch: ScenarioBranch) {
  if (!rendered.isTrigger) return void branch.run(studio);
  if (branch.needs?.(studio)) return;
  delete reports[branch.id];
  const from = studio.route.value;
  const startEpoch = studio.requestEpoch.value;
  const stop = watchPhone();
  let failed = "";
  try {
    await branch.run(studio);
  } catch (error) {
    failed = error instanceof Error ? error.message : String(error);
  }
  // Brief paint settle after the trigger itself finishes (async waits belong inside branch.run
  // via `studio.waitFor`, so we never race a hardcoded timeout).
  await new Promise((resolve) => setTimeout(resolve, 160));
  const touched = stop();
  const moved = studio.route.value !== from;
  const cancelledByUser = !moved && !touched && studio.requestEpoch.value !== startEpoch;
  if (cancelledByUser) return;
  const report = failed
    ? `Failed: ${failed}`
    : triggerReport(Boolean(branch.opensPage), moved, touched);
  if (report && studio.route.value === from) reports[branch.id] = report;
}

/** The ways out of a need, as menu rows: what each does, and where it leaves the phone. */
function waysOf(branch: ScenarioBranch) {
  return (branch.needs?.(studio)?.ways ?? []).map((way, index) => ({
    value: String(index),
    label: way.label,
    detail:
      "goTo" in way
        ? `Opens ${studio.studioText(studio.allRoutes.value.find((r) => r.id === way.goTo)?.title ?? { en: way.goTo })}`
        : "Now, on this page",
  }));
}
async function take(branch: ScenarioBranch, index: string) {
  const way = branch.needs?.(studio)?.ways?.[Number(index)];
  if (!way) return;
  delete reports[branch.id];
  if ("goTo" in way) studio.navigate(way.goTo);
  else await way.run(studio);
}
</script>

<template>
  <template v-for="(rendered, gIdx) in renderedGroups" :key="rendered.key">
    <hr v-if="gIdx > 0" class="ui-divider" />
    <div class="ui-stack ui-stack--sm">
      <template v-if="rendered.isPopupGroup">
        <UiSectionLabel>Default</UiSectionLabel>
        <div class="studio-branch-list">
          <button
            type="button"
            class="studio-branch-btn"
            @click="rendered.group.defaultPage?.(studio)"
          >
            <span class="studio-branch-meta">
              <span class="studio-branch-label">Base page</span>
              <span class="studio-branch-target">Dismiss active popup</span>
            </span>
          </button>
        </div>
      </template>

      <template v-for="section in rendered.sections" :key="section.key">
        <div v-if="rendered.isTrigger" class="studio-trigger-head">
          <span class="studio-trigger-badge">
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path :d="studioIcons.trigger" />
            </svg>
            {{ section.badge }}
          </span>
          <span v-if="section === rendered.sections[0]" class="studio-trigger-title">
            {{ rendered.group.label || (rendered.isAppWide ? "App-wide events" : "API triggers") }}
          </span>
        </div>
        <UiSectionLabel v-else-if="rendered.isCondition">
          {{ rendered.group.label || "Page condition" }}
        </UiSectionLabel>
        <UiSectionLabel v-else icon="journey">
          {{ rendered.group.label || "Next steps" }}
        </UiSectionLabel>

        <div class="studio-branch-list">
          <div v-for="branch in section.branches" :key="branch.id" class="studio-branch-row">
            <button
              type="button"
              class="studio-branch-btn"
              :class="{
                'studio-branch-btn--trigger': rendered.isTrigger,
                'studio-branch-btn--on': rendered.isCondition && branch.active?.(studio),
                'studio-branch-btn--blocked': rendered.isTrigger && branch.needs?.(studio),
              }"
              :aria-pressed="rendered.isCondition ? Boolean(branch.active?.(studio)) : undefined"
              :disabled="Boolean(rendered.isTrigger && branch.needs?.(studio))"
              :data-trigger-card="rendered.isTrigger ? '' : undefined"
              :data-trigger-id="rendered.isTrigger ? branch.id : undefined"
              @click="fire(rendered, branch)"
            >
              <span class="studio-branch-meta">
                <span class="studio-branch-label">{{ branch.label }}</span>
                <span v-if="rendered.isTrigger && branch.needs?.(studio)" class="studio-branch-note">
                  {{ branch.needs(studio)?.reason }}
                </span>
                <span v-else-if="reports[branch.id]" class="studio-branch-note" role="status">
                  {{ reports[branch.id] }}
                </span>
                <span v-else-if="branch.target" class="studio-branch-target">{{ branch.target }}</span>
              </span>
              <svg
                v-if="!(rendered.isTrigger && branch.needs?.(studio))"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="studio-branch-icon"
                :style="rendered.isCondition && !branch.active?.(studio) ? { visibility: 'hidden' } : undefined"
                aria-hidden="true"
              >
                <path :d="rendered.isCondition ? studioIcons.check : studioIcons.run" />
              </svg>
            </button>
            <div v-if="rendered.isTrigger && waysOf(branch).length" class="studio-branch-fix">
              <UiSelect
                model-value=""
                size="sm"
                placeholder="Fix"
                :options="waysOf(branch)"
                :aria-label="`Fix: ${branch.needs?.(studio)?.reason}`"
                @update:model-value="(index) => take(branch, index)"
              />
            </div>
          </div>
        </div>
      </template>
    </div>
  </template>
</template>
