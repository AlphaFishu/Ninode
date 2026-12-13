<script setup lang="ts">
import NestwayIcon from "./NestwayIcon.vue";

defineOptions({ name: "NestwayFullscreenLoading" });
</script>

<template>
  <div class="nw-loading" role="status" aria-label="Loading">
    <div class="nw-loading-card">
      <NestwayIcon role="spinner" :size="24" />
    </div>
  </div>
</template>

<style scoped>
.nw-loading {
  position: absolute;
  inset: 0;
  z-index: 70;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--app-color-overlay-loading);
  backdrop-filter: blur(2px);
}
.nw-loading-card {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-lg);
  height: var(--app-size-control-lg);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
  color: var(--app-color-text-brand);
  box-shadow: var(--app-shadow-raised);
}
</style>
