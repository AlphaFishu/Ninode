<script setup lang="ts">
import FarnestIcon from "./FarnestIcon.vue";

defineOptions({ name: "FarnestTabBar" });

defineProps<{
  items: readonly { id: string; label: string }[];
  activeId: string;
}>();

const emit = defineEmits<{ select: [id: string] }>();

function iconFor(id: string): string {
  if (id === "explore") return "tab-explore";
  if (id === "wishlists") return "tab-wishlists";
  if (id === "trips") return "brand-mark";
  if (id === "messages") return "tab-messages";
  if (id === "profile") return "tab-profile";
  return "info";
}
</script>

<template>
  <nav class="nw-tabbar" aria-label="Farnest navigation">
    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      class="nw-tab-item"
      :class="{ 'nw-tab-item--active': item.id === activeId }"
      :aria-current="item.id === activeId ? 'page' : undefined"
      @click="emit('select', item.id)"
    >
      <FarnestIcon
        :role="iconFor(item.id)"
        :size="22"
        :stroke-width="item.id === activeId ? 2.2 : 1.7"
      />
      <span class="nw-tab-label">{{ item.label }}</span>
    </button>
  </nav>
</template>

<style scoped>
/* The platform's tab bar height (iOS 49, Android 64); the home-indicator strip sits below it */
.nw-tabbar {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  align-items: center;
  box-sizing: border-box;
  height: var(--app-tab-bar-height, 49px);
  padding: 0 var(--app-space-4);
  border-top: 1px solid var(--app-color-border-subtle);
  background: var(--app-color-surface);
}
.nw-tab-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--app-space-2);
  padding: var(--app-space-2) 0;
  border: 0;
  background: transparent;
  color: var(--app-color-text-tertiary);
  transition: color var(--app-duration-fast) var(--app-ease-standard);
}
.nw-tab-item:active:not(.nw-tab-item--active) {
  color: var(--app-color-text);
}
.nw-tab-item--active {
  color: var(--app-color-text-brand);
}
.nw-tab-label {
  font: var(--app-font-caption-small);
  font-weight: 600;
}
</style>
