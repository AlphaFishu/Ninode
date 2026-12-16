<script setup lang="ts">
import FarnestIcon from "./FarnestIcon.vue";

defineOptions({ name: "FarnestListRow" });

withDefaults(
  defineProps<{
    icon?: string;
    title: string;
    subtitle?: string;
    value?: string;
    disclosure?: boolean;
  }>(),
  {
    icon: "",
    subtitle: "",
    value: "",
    disclosure: false,
  },
);
</script>

<template>
  <div class="nw-row">
    <span v-if="icon" class="nw-row-ico">
      <FarnestIcon :role="icon" :size="20" />
    </span>
    <span class="nw-row-copy">
      <strong>{{ title }}</strong>
      <small v-if="subtitle">{{ subtitle }}</small>
    </span>
    <slot name="trailing">
      <span v-if="value" class="nw-row-val nw-num">{{ value }}</span>
    </slot>
    <FarnestIcon v-if="disclosure" role="disclosure" :size="16" class="nw-row-chev" />
  </div>
</template>

<style scoped>
.nw-row {
  display: flex;
  align-items: center;
  gap: var(--app-group-gap);
  padding: var(--app-space-12) var(--app-space-4);
  border-bottom: 1px solid var(--app-color-border-subtle);
  color: var(--app-color-text);
}
.nw-row:last-child {
  border-bottom: 0;
}
.nw-row-ico {
  flex: none;
  display: inline-flex;
  color: var(--app-color-text);
}
.nw-row-copy {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: var(--app-space-2);
}
.nw-row-copy strong {
  font: var(--app-font-subhead);
  font-weight: 500;
}
.nw-row-copy small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-row-val {
  font: var(--app-font-subhead);
  font-weight: 600;
  color: var(--app-color-text);
}
.nw-row-chev {
  flex: none;
  color: var(--app-color-text-tertiary);
}
</style>
