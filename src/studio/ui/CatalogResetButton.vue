<script setup lang="ts">
import { studioIcons } from "../iconRegistry";

defineOptions({ name: "UiCatalogResetButton" });

withDefaults(defineProps<{ label?: string }>(), { label: "Reset example" });
const emit = defineEmits<{ reset: [] }>();
</script>

<template>
  <button type="button" class="ui-button ui-button--ghost ui-button--sm" @click="emit('reset')">
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path :d="studioIcons.reset" />
    </svg>
    <span>{{ label }}</span>
  </button>
</template>
