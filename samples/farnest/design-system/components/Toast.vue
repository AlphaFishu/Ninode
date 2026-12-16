<script setup lang="ts">
import FarnestIcon from "./FarnestIcon.vue";

// The platform hands over `duration` (how long the toast shows) and `tone`; a thin bar drains
// over that time and the platform fades the toast away when it ends. `tone="success"` turns the
// bar green, for a message that confirms something went through; `tone="error"` adds a warning
// mark and an error-coloured bar, for an action that failed. The close button emits `dismiss`.
defineOptions({ name: "FarnestToast" });

withDefaults(defineProps<{ title: string; duration?: number; tone?: "success" | "error" }>(), { duration: 4000, tone: undefined });
const emit = defineEmits<{ dismiss: [] }>();
</script>

<template>
  <div
    class="nw-toast"
    :class="{ 'nw-toast--success': tone === 'success', 'nw-toast--error': tone === 'error' }"
    :role="tone === 'error' ? 'alert' : 'status'"
    :aria-live="tone === 'error' ? 'assertive' : 'polite'"
  >
    <FarnestIcon v-if="tone === 'error'" role="warning" :size="18" :stroke-width="1.8" class="nw-toast-icon" />
    <p>{{ title }}</p>
    <button type="button" class="nw-toast-x" aria-label="Close" @click="emit('dismiss')">
      <FarnestIcon role="nav-close" :size="16" :stroke-width="2" />
    </button>
    <span class="nw-toast-time" aria-hidden="true">
      <i :style="{ animationDuration: `${duration}ms` }" />
    </span>
  </div>
</template>

<style scoped>
.nw-toast {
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
  border-radius: var(--app-radius-control);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
  box-shadow: var(--app-shadow-raised);
  pointer-events: auto;
  transition: bottom var(--app-duration-base) var(--app-ease-standard);
}
.nw-toast p {
  padding: var(--app-space-8) 0;
  font: var(--app-font-subhead);
  font-weight: 500;
  text-align: left;
}
.nw-toast-x {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-touch);
  height: var(--app-size-touch);
  border: 0;
  border-radius: var(--app-radius-full);
  background: transparent;
  color: var(--app-color-text-inverse);
}

/* Time left: a thin bar along the bottom edge that drains from right to left. */
.nw-toast-time {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: var(--app-space-4);
}
.nw-toast-time i {
  display: block;
  height: 100%;
  background: var(--app-color-text-inverse);
  transform-origin: left center;
  animation: nw-toast-drain linear forwards;
}
.nw-toast--success .nw-toast-time i {
  background: var(--app-color-background-success);
}
/* A failed action: a warning mark and a bar in the error colour, so it reads as a failure at a
   glance (owner, 2026-12-12). */
.nw-toast--error {
  grid-template-columns: auto minmax(0, 1fr) auto;
  padding-left: var(--app-space-12);
}
.nw-toast-icon {
  color: var(--app-color-text-danger);
}
.nw-toast--error .nw-toast-time i {
  background: var(--app-color-text-danger);
}
@keyframes nw-toast-drain {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .nw-toast-time {
    display: none;
  }
}
</style>
