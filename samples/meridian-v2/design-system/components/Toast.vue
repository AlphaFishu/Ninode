<script setup lang="ts">
import { useStudioContext } from "../../../../src/platform/app/context";
import MeridianIcon from "./MeridianIcon.vue";

// A toast is a message, not a button: a rounded white box with a hairline, the text set left,
// a close button, and a thin bar that drains over the time the toast has left. When the bar is
// empty the platform fades the toast away (owner, 2026-12-08).
defineOptions({ name: "MeridianToast" });

// `tone="success"` turns the bar green, for a message that confirms something went through;
// `tone="error"` adds a warning mark and an error-coloured bar, for an action that failed.
withDefaults(defineProps<{ title: string; duration?: number; tone?: "success" | "error" }>(), { duration: 4000, tone: undefined });
const emit = defineEmits<{ dismiss: [] }>();
const studio = useStudioContext();
</script>

<template>
  <div
    class="mv-toast"
    :class="{ 'mv-toast--success': tone === 'success', 'mv-toast--error': tone === 'error' }"
    :role="tone === 'error' ? 'alert' : 'status'"
    :aria-live="tone === 'error' ? 'assertive' : 'polite'"
  >
    <MeridianIcon v-if="tone === 'error'" role="warning" :size="18" :stroke-width="1.8" class="mv-toast-icon" />
    <p>{{ title }}</p>
    <button type="button" class="mv-toast-x" :aria-label="studio.t({ en: 'Close', fr: 'Fermer', de: 'Schliessen' })" @click="emit('dismiss')">
      <MeridianIcon role="nav-close" :size="16" :stroke-width="2" />
    </button>
    <span class="mv-toast-time" aria-hidden="true">
      <i :style="{ animationDuration: `${duration}ms` }" />
    </span>
  </div>
</template>

<style scoped>
.mv-toast {
  position: absolute;
  right: var(--app-space-16);
  bottom: calc(var(--app-toast-bottom, var(--app-safe-bottom)) + var(--app-space-16));
  left: var(--app-space-16);
  z-index: 80;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--app-space-4);
  padding: var(--app-space-4) var(--app-space-4) var(--app-space-4) var(--app-space-16);
  overflow: hidden;
  border-radius: var(--app-radius-sm);
  background: var(--app-color-surface);
  color: var(--app-color-text);
  box-shadow: var(--app-shadow-toast);
  pointer-events: auto;
  transition: bottom var(--app-duration-base) var(--app-ease-standard);
}
.mv-toast p {
  padding: var(--app-space-8) 0;
  font: var(--app-font-subhead);
  font-weight: 500;
  text-align: left;
}
.mv-toast-x {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-touch);
  height: var(--app-size-touch);
  border: 0;
  border-radius: var(--app-radius-full);
  background: transparent;
  color: var(--app-color-text-secondary);
}
.mv-toast-x:active {
  background: var(--app-color-surface-sunken);
}

/* Time left: a thin bar along the bottom edge that drains from right to left. */
.mv-toast-time {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 4px;
  background: var(--app-color-surface-sunken);
}
.mv-toast-time i {
  display: block;
  height: 100%;
  background: var(--app-color-background-neutral-bold);
  transform-origin: left center;
  animation: mv-toast-drain linear forwards;
}
.mv-toast--success .mv-toast-time i {
  background: var(--app-color-background-success);
}
/* A failed action: a warning mark and a bar in the error colour, so it reads as a failure at a
   glance (owner, 2026-12-12). */
.mv-toast--error {
  grid-template-columns: auto minmax(0, 1fr) auto;
  padding-left: var(--app-space-12);
}
.mv-toast-icon {
  color: var(--app-color-text-danger);
}
.mv-toast--error .mv-toast-time i {
  background: var(--app-color-text-danger);
}
@keyframes mv-toast-drain {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .mv-toast-time {
    display: none;
  }
}
</style>
