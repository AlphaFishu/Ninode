<script setup lang="ts">
defineOptions({ name: "FarnestSkeleton" });
</script>

<template>
  <div class="nw-skel" aria-busy="true" aria-label="Loading stays">
    <div class="nw-skel-search" />
    <div class="nw-skel-card" />
    <div class="nw-skel-line nw-skel-line--lg" />
    <div class="nw-skel-line nw-skel-line--sm" />
    <div class="nw-skel-card" />
  </div>
</template>

<style scoped>
.nw-skel {
  display: grid;
  gap: var(--app-group-gap);
  padding: var(--app-card-padding) var(--app-screen-margin);
}
.nw-skel-search,
.nw-skel-card,
.nw-skel-line {
  background: linear-gradient(
    90deg,
    var(--app-color-skeleton) 25%,
    var(--app-color-skeleton-highlight) 50%,
    var(--app-color-skeleton) 75%
  );
  background-size: 200% 100%;
  animation: nw-shimmer 1.4s ease-in-out infinite;
}
.nw-skel-search {
  height: var(--app-size-control-md);
  border-radius: var(--app-radius-control);
}
.nw-skel-card {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: var(--app-radius-card);
}
.nw-skel-line {
  height: var(--app-space-12);
  border-radius: var(--app-radius-xs);
}
.nw-skel-line--lg {
  width: 68%;
}
.nw-skel-line--sm {
  width: 42%;
}
</style>
