<script setup lang="ts">
import { studioIcons } from "../iconRegistry";

defineOptions({ name: "UiNotice" });

withDefaults(
  defineProps<{
    tone?: "default" | "warning";
  }>(),
  { tone: "default" },
);
</script>

<template>
  <div class="ui-notice" :class="{ 'ui-notice--warning': tone === 'warning' }" role="status">
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linecap="round"
      stroke-linejoin="round"
      style="flex: none; margin-top: 1px"
      aria-hidden="true"
    >
      <path :d="tone === 'warning' ? studioIcons.warning : studioIcons.info" />
    </svg>
    <div style="min-width: 0; flex: 1">
      <slot />
    </div>
  </div>
</template>
