<script setup lang="ts">
// One aircraft seat, drawn from above and facing forward (up): the seat pan, the backrest behind
// it and an armrest on each side. The same drawing is used in the cabin and in the key that
// explains it, so the key shows the thing itself and not a coloured dot (owner, 2026-12-09).
defineOptions({ name: "MeridianSeat" });

withDefaults(
  defineProps<{
    state?: "free" | "legroom" | "selected" | "taken" | "closed";
    /** Width in px; the height follows. */
    width?: number;
  }>(),
  { state: "free", width: 38 },
);
</script>

<template>
  <span class="mv-seat" :class="`mv-seat--${state}`" :style="{ width: `${width}px`, height: `${width * 1.1}px` }">
    <svg viewBox="0 0 40 44" aria-hidden="true">
      <rect class="mv-seat-arm" x="0.75" y="13" width="5" height="22" rx="2.5" />
      <rect class="mv-seat-arm" x="34.25" y="13" width="5" height="22" rx="2.5" />
      <path class="mv-seat-pan" d="M7 9.5A6.5 6.5 0 0 1 13.5 3h13A6.5 6.5 0 0 1 33 9.5V32H7Z" />
      <rect class="mv-seat-back" x="3.75" y="30" width="32.5" height="12" rx="5.5" />
    </svg>
    <span class="mv-seat-label"><slot /></span>
  </span>
</template>

<style scoped>
.mv-seat {
  position: relative;
  flex: none;
  display: inline-block;
  color: var(--app-color-text-secondary);
}
.mv-seat svg {
  display: block;
  width: 100%;
  height: 100%;
}
.mv-seat-pan,
.mv-seat-back,
.mv-seat-arm {
  stroke: var(--app-color-seat-border-available);
  stroke-width: 1.5;
}
.mv-seat-pan {
  fill: var(--app-color-surface);
}
.mv-seat-back,
.mv-seat-arm {
  fill: var(--app-color-seat-background-available);
}
.mv-seat-label {
  position: absolute;
  inset: 0 0 24% 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font: var(--app-font-caption-small);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.mv-seat--legroom :is(.mv-seat-pan, .mv-seat-back, .mv-seat-arm) {
  fill: var(--app-color-seat-background-extra);
  stroke: var(--app-color-seat-border-extra);
}
/* Yours: filled midnight, with the chair's lines in the same midnight lightened by white, so the
   seat keeps its drawing and its size. The line is opaque and as wide as every other seat's: a
   see-through one lost its outer half on the white page and the seat looked smaller (owner,
   2026-12-09). The tick is champagne. */
.mv-seat--selected {
  color: var(--app-color-seat-text-selected);
}
.mv-seat--selected :is(.mv-seat-pan, .mv-seat-back, .mv-seat-arm) {
  fill: var(--app-color-background-selected);
  stroke: var(--app-color-seat-border-selected);
}
.mv-seat--taken :is(.mv-seat-pan, .mv-seat-back, .mv-seat-arm) {
  fill: var(--app-color-seat-background-occupied);
  stroke: var(--app-color-seat-background-occupied);
}
/* A seat in a cabin this ticket is not for: there, but out of reach. */
.mv-seat--closed :is(.mv-seat-pan, .mv-seat-back, .mv-seat-arm) {
  fill: transparent;
  stroke: var(--app-color-border-subtle);
}
</style>
