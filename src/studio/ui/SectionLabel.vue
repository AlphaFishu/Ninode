<script setup lang="ts">
import { studioIcons, type StudioIconName } from "../iconRegistry";

defineOptions({ name: "UiSectionLabel" });

defineProps<{
  icon?: StudioIconName;
}>();
</script>

<template>
  <span class="ui-overline">
    <svg
      v-if="icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path :d="studioIcons[icon]" />
    </svg>
    <slot />
  </span>
</template>
