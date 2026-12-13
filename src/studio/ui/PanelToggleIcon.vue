<script setup lang="ts">
defineOptions({ name: "UiPanelToggleIcon" });

withDefaults(
  defineProps<{
    side?: "left" | "right";
    direction?: "expand" | "collapse";
  }>(),
  {
    side: "left",
    direction: "expand",
  },
);
</script>

<template>
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <!-- Outer panel frame -->
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <!-- Sidebar divider -->
    <line :x1="side === 'left' ? 9 : 15" y1="4" :x2="side === 'left' ? 9 : 15" y2="20" />
    <!-- Directional expand/collapse chevron inside main pane -->
    <path
      v-if="side === 'left' && direction === 'expand'"
      d="M13.5 9.5L16 12l-2.5 2.5"
    />
    <path
      v-else-if="side === 'left' && direction === 'collapse'"
      d="M16 9.5L13.5 12l2.5 2.5"
    />
    <path
      v-else-if="side === 'right' && direction === 'expand'"
      d="M10.5 9.5L8 12l2.5 2.5"
    />
    <path
      v-else
      d="M8 9.5L10.5 12 8 14.5"
    />
  </svg>
</template>
