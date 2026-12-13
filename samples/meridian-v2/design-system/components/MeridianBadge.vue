<script setup lang="ts">
defineOptions({ name: "MeridianBadge" });

withDefaults(
  defineProps<{
    tone?: "neutral" | "primary" | "positive" | "warning" | "negative" | "inverse";
  }>(),
  {
    tone: "neutral",
  },
);
</script>

<template>
  <span class="mv-badge" :class="`mv-badge--${tone}`">
    <slot />
  </span>
</template>

<style scoped>
.mv-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  padding: var(--app-space-4) var(--app-space-8);
  border-radius: var(--app-radius-xs);
  font: var(--app-font-caption);
  font-weight: 600;
  white-space: nowrap;
}
.mv-badge--neutral {
  background: var(--app-color-background-neutral);
  color: var(--app-color-text-secondary);
}
.mv-badge--primary {
  background: var(--app-color-background-brand-subtle);
  color: var(--app-color-text-on-brand-subtle);
}
.mv-badge--positive {
  background: var(--app-color-background-success-subtle);
  color: var(--app-color-text-success);
}
.mv-badge--warning {
  background: var(--app-color-background-warning-subtle);
  color: var(--app-color-text-warning);
}
.mv-badge--negative {
  background: var(--app-color-background-danger-subtle);
  color: var(--app-color-text-danger);
}
.mv-badge--inverse {
  background: var(--app-color-background-inverse-subtle);
  color: var(--app-color-text-inverse);
}
</style>
