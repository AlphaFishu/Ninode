<script setup lang="ts">
import { computed, reactive, watch } from "vue";
import type { ScenarioBranch } from "../../platform/app/types";
import { UiSelect } from "../ui";
import { triggerReport } from "../scenarios/triggerOutcome";
import { useStudioContext } from "../../platform/app/context";
import { activeBranchGroup } from "../scenarios/registry";
import { studioIcons } from "../iconRegistry";
import { UiSectionLabel } from "../ui";

defineOptions({ name: "StudioScenarioBranches" });

const studio = useStudioContext();

const group = computed(() => activeBranchGroup(studio.pack, studio.route.value, studio));
const isPopupGroup = computed(() => Boolean(group.value?.defaultPage));
const isCondition = computed(() => group.value?.kind === "condition");
const isTrigger = computed(() => !isPopupGroup.value && !isCondition.value);

// Triggers come in two kinds (owner, 2026-12-10): one updates the page you are on, the other opens
// the next page. A page can have both, so each kind gets its own list under its own badge.
const sections = computed(() => {
  const all = group.value?.branches ?? [];
  if (!isTrigger.value) return [{ key: "all", badge: "", branches: all }];
  return [
    { key: "update", badge: "Page update trigger", branches: all.filter((b) => !b.opensPage) },
    { key: "next", badge: "Next page trigger", branches: all.filter((b) => b.opensPage) },
  ]
    .filter((s) => s.branches.length)
    // The kind the page lists first comes first.
    .sort((a, b) => all.indexOf(a.branches[0]) - all.indexOf(b.branches[0]));
});

// A trigger always answers. Two layers, so it never depends on how well a product was written:
// - Before the click: a trigger that declares what it needs shows the reason on its card and is
//   not run. Its "Fix" menu lists the ways to get it: now on this page, or the page of the app
//   where a user would get it.
// - After the click: the workbench watches the phone. A run after which nothing changed, or a
//   "next page" trigger that opened no page, is reported on the card.
const reports = reactive<Record<string, string>>({});
const clearReports = () => Object.keys(reports).forEach((id) => delete reports[id]);
watch(() => studio.route.value, clearReports);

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

async function fire(branch: ScenarioBranch) {
  if (!isTrigger.value) return void branch.run(studio);
  if (branch.needs?.(studio)) return;
  delete reports[branch.id];
  const from = studio.route.value;
  const stop = watchPhone();
  let failed = "";
  try {
    await branch.run(studio);
  } catch (error) {
    failed = error instanceof Error ? error.message : String(error);
  }
  // A phone message or a page change can take a moment to draw.
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const touched = stop();
  const report = failed
    ? `Failed: ${failed}`
    : triggerReport(Boolean(branch.opensPage), studio.route.value !== from, touched);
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
  <div v-if="group" class="ui-stack ui-stack--sm">
    <template v-if="isPopupGroup">
      <UiSectionLabel>Default</UiSectionLabel>
      <div class="studio-branch-list">
        <button
          type="button"
          class="studio-branch-btn"
          @click="group.defaultPage?.(studio)"
        >
          <span class="studio-branch-meta">
            <span class="studio-branch-label">Base page</span>
            <span class="studio-branch-target">Dismiss active popup</span>
          </span>
        </button>
      </div>
    </template>

    <template v-for="section in sections" :key="section.key">
    <div v-if="isTrigger" class="studio-trigger-head">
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
      <span v-if="section === sections[0]" class="studio-trigger-title">{{ group.label || "API triggers" }}</span>
    </div>
    <UiSectionLabel v-else-if="isCondition">{{ group.label || "Page condition" }}</UiSectionLabel>
    <UiSectionLabel v-else icon="journey">{{ group.label || "Next steps" }}</UiSectionLabel>

    <div class="studio-branch-list">
      <div v-for="branch in section.branches" :key="branch.id" class="studio-branch-row">
        <button
          type="button"
          class="studio-branch-btn"
          :class="{
            'studio-branch-btn--trigger': isTrigger,
            'studio-branch-btn--on': isCondition && branch.active?.(studio),
            'studio-branch-btn--blocked': isTrigger && branch.needs?.(studio),
          }"
          :aria-pressed="isCondition ? Boolean(branch.active?.(studio)) : undefined"
          :disabled="Boolean(isTrigger && branch.needs?.(studio))"
          :data-trigger-card="isTrigger ? '' : undefined"
          :data-trigger-id="isTrigger ? branch.id : undefined"
          @click="fire(branch)"
        >
          <span class="studio-branch-meta">
            <span class="studio-branch-label">{{ branch.label }}</span>
            <span v-if="isTrigger && branch.needs?.(studio)" class="studio-branch-note">
              {{ branch.needs(studio)?.reason }}
            </span>
            <span v-else-if="reports[branch.id]" class="studio-branch-note" role="status">
              {{ reports[branch.id] }}
            </span>
            <span v-else-if="branch.target" class="studio-branch-target">{{ branch.target }}</span>
          </span>
          <svg
            v-if="!(isTrigger && branch.needs?.(studio))"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="studio-branch-icon"
            :style="isCondition && !branch.active?.(studio) ? { visibility: 'hidden' } : undefined"
            aria-hidden="true"
          >
            <path :d="isCondition ? studioIcons.check : studioIcons.run" />
          </svg>
        </button>
        <div v-if="isTrigger && waysOf(branch).length" class="studio-branch-fix">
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
