<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from "vue";
import { localCalendarDay, useReleaseUpdates } from "../releaseUpdates";
import { UiButton, UiNotice } from "../ui";

defineOptions({ name: "StudioReleaseUpdateNotice" });

const { state, refresh, dismissForToday } = useReleaseUpdates();

const visible = computed(() => {
  const cur = state.value;
  if (!cur || cur.status !== "available") return false;
  return cur.dismissedForDay !== localCalendarDay();
});

let dayTimer: ReturnType<typeof setInterval> | undefined;
let lastDay = localCalendarDay();

function onVisibilityOrFocus() {
  const today = localCalendarDay();
  if (today !== lastDay) {
    lastDay = today;
    void refresh();
  }
}

onMounted(() => {
  void refresh();
  window.addEventListener("focus", onVisibilityOrFocus);
  document.addEventListener("visibilitychange", onVisibilityOrFocus);
  dayTimer = setInterval(onVisibilityOrFocus, 60 * 60 * 1000);
});

onBeforeUnmount(() => {
  window.removeEventListener("focus", onVisibilityOrFocus);
  document.removeEventListener("visibilitychange", onVisibilityOrFocus);
  clearInterval(dayTimer);
});
</script>

<template>
  <div v-if="visible && state" class="studio-update-wrap">
    <UiNotice>
      <div class="ui-row ui-row--between ui-row--wrap">
        <span>
          Update available: <strong>v{{ state.latestVersion }}</strong>
          (installed v{{ state.installedVersion }}).
          <a
            v-if="state.releaseUrl"
            :href="state.releaseUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="ui-link"
          >
            View approved release
          </a>
        </span>
        <UiButton size="sm" variant="ghost" @click="dismissForToday">Dismiss for today</UiButton>
      </div>
    </UiNotice>
  </div>
</template>
