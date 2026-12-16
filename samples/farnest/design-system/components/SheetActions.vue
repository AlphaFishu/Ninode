<script setup lang="ts">
defineOptions({ name: "FarnestSheetActions" });
</script>

<template>
  <div class="nw-sheet-actions">
    <slot />
  </div>
</template>

<style scoped>
.nw-sheet-actions {
  display: grid;
  gap: var(--app-group-gap);
  margin-top: var(--app-space-16);
}
</style>
