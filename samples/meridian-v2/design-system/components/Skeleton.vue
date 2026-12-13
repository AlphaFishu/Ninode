<script setup lang="ts">
import { useStudioContext } from "../../../../src/platform/app/context";

defineOptions({ name: "MeridianSkeleton" });
const studio = useStudioContext();
</script>

<template>
  <div class="mv-skel" aria-busy="true" :aria-label="studio.t({ en: 'Loading flight data', fr: 'Chargement des données de vol', de: 'Flugdaten werden geladen' })">
    <div class="mv-skel-head" />
    <div class="mv-skel-card">
      <div class="mv-skel-line mv-skel-line--lg" />
      <div class="mv-skel-line mv-skel-line--md" />
      <div class="mv-skel-line mv-skel-line--sm" />
    </div>
    <div class="mv-skel-card">
      <div class="mv-skel-line mv-skel-line--lg" />
      <div class="mv-skel-line mv-skel-line--sm" />
    </div>
  </div>
</template>

<style scoped>
.mv-skel {
  display: grid;
  gap: var(--app-space-16);
  padding: var(--app-space-20) var(--app-screen-margin);
}
.mv-skel-head {
  width: 46%;
  height: var(--app-space-24);
  border-radius: var(--app-radius-xs);
  background: linear-gradient(
    90deg,
    var(--app-color-skeleton) 25%,
    var(--app-color-skeleton-highlight) 50%,
    var(--app-color-skeleton) 75%
  );
  background-size: 200% 100%;
  animation: mv-shimmer 1.4s infinite linear;
}
.mv-skel-card {
  display: grid;
  gap: var(--app-space-12);
  padding: var(--app-card-padding);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
}
.mv-skel-line {
  height: var(--app-space-16);
  border-radius: var(--app-radius-xs);
  background: linear-gradient(
    90deg,
    var(--app-color-skeleton) 25%,
    var(--app-color-skeleton-highlight) 50%,
    var(--app-color-skeleton) 75%
  );
  background-size: 200% 100%;
  animation: mv-shimmer 1.4s infinite linear;
}
.mv-skel-line--lg {
  width: 78%;
}
.mv-skel-line--md {
  width: 56%;
}
.mv-skel-line--sm {
  width: 34%;
}
</style>
