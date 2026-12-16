<script setup lang="ts">
import FarnestIcon from "./FarnestIcon.vue";

defineOptions({ name: "FarnestSectionSlot" });

withDefaults(
  defineProps<{
    state?: string;
    emptyTitle?: string;
    emptyMessage?: string;
    errorTitle?: string;
  }>(),
  {
    state: "ready",
    emptyTitle: "Nothing here yet",
    emptyMessage: "Try adjusting your filters or explore stays nearby.",
    errorTitle: "Couldn't load this section",
  },
);

const emit = defineEmits<{ retry: [] }>();
</script>

<template>
  <div v-if="state === 'loading'" class="nw-slot-loading" aria-busy="true">
    <div class="nw-slot-bar" />
    <div class="nw-slot-bar nw-slot-bar--short" />
  </div>

  <div v-else-if="state === 'empty'" class="nw-slot-box">
    <FarnestIcon role="empty" :size="22" />
    <strong>{{ emptyTitle }}</strong>
    <span>{{ emptyMessage }}</span>
  </div>

  <div v-else-if="state === 'error'" class="nw-slot-box nw-slot-box--err">
    <FarnestIcon role="warning" :size="22" />
    <strong>{{ errorTitle }}</strong>
    <button type="button" class="nw-slot-retry" @click="emit('retry')">Try again</button>
  </div>

  <slot v-else />
</template>

<style scoped>
.nw-slot-loading {
  display: grid;
  gap: var(--app-group-gap);
  padding: var(--app-space-12) 0;
}
.nw-slot-bar {
  height: 110px;
  border-radius: var(--app-radius-control);
  background: linear-gradient(
    90deg,
    var(--app-color-skeleton) 25%,
    var(--app-color-skeleton-highlight) 50%,
    var(--app-color-skeleton) 75%
  );
  background-size: 200% 100%;
  animation: nw-shimmer 1.4s ease-in-out infinite;
}
.nw-slot-bar--short {
  height: var(--app-space-16);
  width: 55%;
}
.nw-slot-box {
  display: grid;
  justify-items: center;
  gap: var(--app-space-8);
  padding: var(--app-space-24) var(--app-card-padding);
  border: 1px dashed var(--app-color-border);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text-tertiary);
  text-align: center;
  font: var(--app-font-subhead);
}
.nw-slot-box strong {
  color: var(--app-color-text);
  font: var(--app-font-body-strong);
}
.nw-slot-box--err {
  border-color: var(--app-color-border-danger-subtle);
  background: var(--app-color-background-danger-subtle);
}
.nw-slot-retry {
  margin-top: var(--app-space-4);
  padding: var(--app-space-8) var(--app-space-16);
  border: 1px solid var(--app-color-border-bold);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface);
  color: var(--app-color-text);
  font: var(--app-font-caption);
  font-weight: 600;
}
</style>
