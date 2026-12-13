<script setup lang="ts">
import MeridianIcon from "./MeridianIcon.vue";

defineOptions({ name: "MeridianTabBar" });

defineProps<{
  items: readonly { id: string; label: string }[];
  activeId: string;
}>();

const emit = defineEmits<{ select: [id: string] }>();

function iconFor(id: string): string {
  if (id === "book") return "tab-home";
  if (id === "trips") return "tab-trips";
  if (id === "scan") return "tab-scan";
  if (id === "passes") return "tab-pass";
  if (id === "profile") return "tab-profile";
  return "info";
}
</script>

<template>
  <nav class="mv-tabbar" aria-label="Meridian Air navigation">
    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      class="mv-tab-item"
      :class="{
        'mv-tab-item--active': item.id === activeId,
        'mv-tab-item--fab': item.id === 'scan',
      }"
      :aria-current="item.id === activeId ? 'page' : undefined"
      @click="emit('select', item.id)"
    >
      <span v-if="item.id === 'scan'" class="mv-scan-fab" :class="{ 'mv-scan-fab--active': item.id === activeId }">
        <MeridianIcon role="tab-scan" :size="26" :stroke-width="1.9" />
      </span>
      <MeridianIcon
        v-else
        :role="iconFor(item.id)"
        :size="22"
        :stroke-width="item.id === activeId ? 2 : 1.7"
      />
      <span class="mv-tab-label">{{ item.label }}</span>
    </button>
  </nav>
</template>

<style scoped>
.mv-tabbar {
  position: relative;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  align-items: center;
  overflow: visible;
  /* The platform's tab bar height (iOS 49, Android 64); the home-indicator strip sits below it */
  box-sizing: border-box;
  height: var(--app-tab-bar-height, 49px);
  padding: 0 var(--app-space-4);
  border-top: 1px solid var(--app-color-border-subtle);
  background: var(--app-color-surface-page);
}
.mv-tab-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: var(--app-space-2);
  padding: var(--app-space-4) 0 var(--app-space-2);
  border: 0;
  background: transparent;
  color: var(--app-color-text-tertiary);
  transition: color var(--app-duration-fast) var(--app-ease-standard);
}
.mv-tab-item:active:not(.mv-tab-item--active) {
  color: var(--app-color-text);
}
.mv-tab-item--active,
.mv-tab-item--fab {
  color: var(--app-color-text);
}
.mv-tab-item--fab {
  position: relative;
  padding-top: 0;
  overflow: visible;
}
.mv-scan-fab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  /* The large centre Scan button: the entry to both scan journeys. It floats over the bar's top
     edge on its own shadow; no page-coloured ring painted around it to fake a notch, because the
     ring shows as soon as the screen behind is not the page colour (owner, 2026-12-08). */
  width: 58px;
  height: 58px;
  margin-top: calc(var(--app-space-32) * -1);
  border: 0;
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-brand);
  color: var(--app-color-text-on-brand);
  box-shadow: var(--app-shadow-floating);
  transition: transform var(--app-duration-fast) var(--app-ease-standard);
}
.mv-tab-item--fab:active .mv-scan-fab {
  transform: scale(0.94);
}
.mv-scan-fab--active {
  background: var(--app-color-surface-immersive);
}
.mv-tab-label {
  font: var(--app-font-caption-small);
}
</style>
