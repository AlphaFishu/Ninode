<script setup lang="ts">
defineOptions({ name: "FarnestBadge" });

withDefaults(
  defineProps<{
    tone?: "guest-favorite" | "brand" | "positive" | "warning" | "danger" | "neutral";
  }>(),
  {
    tone: "neutral",
  },
);
</script>

<template>
  <span class="nw-badge" :class="`nw-badge--${tone}`">
    <slot />
  </span>
</template>

<style scoped>
.nw-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  padding: var(--app-space-4) var(--app-space-8);
  border-radius: var(--app-radius-xs);
  font: var(--app-font-caption);
  font-weight: 600;
  white-space: nowrap;
}
.nw-badge--guest-favorite {
  background: var(--app-color-background-brand-subtle);
  color: var(--app-color-text-on-brand-subtle);
  border: 1px solid var(--app-color-border-brand-subtle);
}
.nw-badge--brand {
  background: var(--app-color-background-brand-subtle);
  color: var(--app-color-text-on-brand-subtle);
}
.nw-badge--positive {
  background: var(--app-color-background-success-subtle);
  color: var(--app-color-text-success);
}
.nw-badge--warning {
  background: var(--app-color-background-warning-subtle);
  color: var(--app-color-text-warning);
}
.nw-badge--danger {
  background: var(--app-color-background-danger-subtle);
  color: var(--app-color-text-danger);
}
.nw-badge--neutral {
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text-secondary);
}
</style>
