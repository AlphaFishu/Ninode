<script setup lang="ts">
defineOptions({ name: "StarterFullscreenLoading" });
withDefaults(defineProps<{ label?: string }>(), { label: "Loading…" });
</script>

<template>
  <div class="st-fullscreen-loading" role="status" aria-live="polite" aria-busy="true">
    <span class="st-spinner" aria-hidden="true" />
    <span>{{ label }}</span>
  </div>
</template>
