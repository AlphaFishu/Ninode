<script setup lang="ts">
defineOptions({ name: "FarnestButton" });

withDefaults(
  defineProps<{
    variant?: "primary" | "ink" | "outline" | "ghost";
    size?: "md" | "sm";
    block?: boolean;
    disabled?: boolean;
    loading?: boolean;
    type?: "button" | "submit";
  }>(),
  {
    variant: "primary",
    size: "md",
    block: false,
    disabled: false,
    loading: false,
    type: "button",
  },
);
</script>

<template>
  <button
    :type="type"
    class="nw-btn"
    :class="[`nw-btn--${variant}`, `nw-btn--${size}`, { 'nw-btn--block': block }]"
    :disabled="disabled || loading"
  >
    <slot />
  </button>
</template>

<style scoped>
.nw-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--app-inline-gap);
  min-height: var(--app-size-control-md);
  padding: 0 var(--app-space-20);
  border: 1px solid transparent;
  border-radius: var(--app-radius-control);
  font: var(--app-font-label);
  transition:
    transform var(--app-duration-fast) var(--app-ease-standard),
    opacity var(--app-duration-fast) var(--app-ease-standard),
    background-color var(--app-duration-fast) var(--app-ease-standard);
}
.nw-btn:active:not(:disabled) {
  transform: scale(0.98);
}
.nw-btn--sm {
  min-height: var(--app-size-control-sm);
  padding: 0 var(--app-space-16);
  font: var(--app-font-subhead);
  font-weight: 600;
  border-radius: var(--app-radius-xs);
}
.nw-btn--block {
  width: 100%;
}
.nw-btn--primary {
  background: var(--app-color-background-brand);
  color: var(--app-color-text-on-brand);
}
.nw-btn--primary:active:not(:disabled) {
  background: var(--app-color-background-brand-pressed);
}
.nw-btn--ink {
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
}
.nw-btn--outline {
  border-color: var(--app-color-border-strong);
  background: var(--app-color-surface);
  color: var(--app-color-text);
}
.nw-btn--outline:active:not(:disabled) {
  background: var(--app-color-surface-sunken);
}
.nw-btn--ghost {
  background: transparent;
  color: var(--app-color-text);
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>
