<script setup lang="ts">
import MeridianIcon from "./MeridianIcon.vue";

defineOptions({ name: "MeridianButton" });

withDefaults(
  defineProps<{
    variant?: "primary" | "ink" | "outline" | "ghost";
    size?: "sm" | "md" | "lg";
    block?: boolean;
    loading?: boolean;
    disabled?: boolean;
    type?: "button" | "submit";
  }>(),
  {
    variant: "primary",
    size: "md",
    block: false,
    loading: false,
    disabled: false,
    type: "button",
  },
);
</script>

<template>
  <button
    :type="type"
    class="mv-btn"
    :class="[
      `mv-btn--${variant}`,
      `mv-btn--${size}`,
      { 'mv-btn--block': block },
    ]"
    :disabled="disabled || loading"
  >
    <MeridianIcon v-if="loading" role="spinner" :size="16" :stroke-width="2" />
    <slot />
  </button>
</template>

<style scoped>
.mv-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--app-inline-gap);
  border: 1px solid transparent;
  /* A button is fully round at every height. The control radius (24) made a true round end only
     at one height; on the large button it sat between round and square (owner, 2026-12-09). */
  border-radius: var(--app-radius-full);
  font: var(--app-font-label);
  white-space: nowrap;
  transition:
    background var(--app-duration-fast) var(--app-ease-standard),
    border-color var(--app-duration-fast) var(--app-ease-standard),
    transform var(--app-duration-fast) var(--app-ease-standard);
}
.mv-btn:active:not(:disabled) {
  transform: scale(0.985);
}
.mv-btn--sm {
  min-height: var(--app-size-control-sm);
  padding: 0 var(--app-space-12);
  font: var(--app-font-subhead);
  font-weight: 600;
}
.mv-btn--md {
  min-height: var(--app-size-control-md);
  padding: 0 var(--app-space-20);
}
.mv-btn--lg {
  min-height: var(--app-size-control-lg);
  padding: 0 var(--app-space-24);
}
.mv-btn--block {
  width: 100%;
}
.mv-btn--primary {
  background: var(--app-color-background-brand);
  color: var(--app-color-text-on-brand);
}
.mv-btn--primary:active:not(:disabled) {
  background: var(--app-color-background-brand-pressed);
}
.mv-btn--ink {
  background: var(--app-color-surface-inverse);
  color: var(--app-color-text-inverse);
}
.mv-btn--outline {
  border-color: var(--app-color-border);
  background: var(--app-color-surface);
  color: var(--app-color-text);
}
.mv-btn--outline:active:not(:disabled) {
  background: var(--app-color-surface-sunken);
}
.mv-btn--ghost {
  background: transparent;
  color: var(--app-color-text);
}
.mv-btn--ghost:active:not(:disabled) {
  background: var(--app-color-surface-sunken);
}
</style>
