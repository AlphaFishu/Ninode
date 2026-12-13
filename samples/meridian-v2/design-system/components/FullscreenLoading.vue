<script setup lang="ts">
import { useStudioContext } from "../../../../src/platform/app/context";

defineOptions({ name: "MeridianFullscreenLoading" });
const studio = useStudioContext();
</script>

<template>
  <div class="mv-loading" role="status" aria-live="polite" :aria-label="studio.t({ en: 'Loading', fr: 'Chargement', de: 'Wird geladen' })">
    <div class="mv-loading-card">
      <span class="mv-loading-ring mv-spin" aria-hidden="true" />
      <span class="mv-loading-label">{{ studio.t({ en: "Syncing with Meridian Air…", fr: "Synchronisation avec Meridian Air…", de: "Synchronisierung mit Meridian Air …" }) }}</span>
    </div>
  </div>
</template>

<style scoped>
.mv-loading {
  position: absolute;
  inset: 0;
  z-index: 65;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--app-color-overlay-loading);
  backdrop-filter: blur(4px);
}
.mv-loading-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--app-group-gap);
  padding: var(--app-space-20) var(--app-space-24);
  border-radius: var(--app-radius-card);
  border: 1px solid var(--app-color-border-subtle);
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-raised);
}
.mv-loading-ring {
  width: var(--app-space-24);
  height: var(--app-space-24);
  border: 2px solid var(--app-color-border-subtle);
  border-top-color: var(--app-color-border-brand);
  border-radius: var(--app-radius-full);
}
.mv-loading-label {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
</style>
