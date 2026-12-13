<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../platform/app/context";
import { arrivalOf, replayArrival } from "../../platform/app/arrival";
import { arrivalSummary } from "../scenarios/arrivalSummary";
import { studioIcons } from "../iconRegistry";
import { UiSectionLabel } from "../ui";

defineOptions({ name: "StudioArrivalReplay" });

const studio = useStudioContext();

// A page that arrives with a push or a toast can play that arrival again, as often as wanted
// (owner, 2026-12-11). Named by the owner (2026-12-12): "Replaying Animation", the row "Play
// Animation Again", its line "Load animation: <what plays>". What plays is the product's own declaration, the same the real flow fires.
const summary = computed(() => {
  const effects = arrivalOf(studio, studio.route.value);
  if (!effects) return null;
  return arrivalSummary(effects, {
    notificationsAllowed: studio.os.isPermissionAllowed("notifications"),
    doNotDisturb: studio.os.environment.value.doNotDisturb,
  });
});
</script>

<template>
  <div v-if="summary" class="ui-stack ui-stack--sm">
    <UiSectionLabel icon="journey">Replaying Animation</UiSectionLabel>
    <div class="studio-branch-list">
      <div class="studio-branch-row">
        <button type="button" class="studio-branch-btn" data-arrival-replay @click="replayArrival(studio)">
          <span class="studio-branch-meta">
            <span class="studio-branch-label">Play Animation Again</span>
            <span class="studio-branch-target">Load animation: {{ summary.plays }}</span>
            <span v-if="summary.note" class="studio-branch-note" role="status">{{ summary.note }}</span>
          </span>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="studio-branch-icon"
            aria-hidden="true"
          >
            <path :d="studioIcons.run" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>
