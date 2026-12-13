<script setup lang="ts">
import NestwayIcon from "./NestwayIcon.vue";

defineOptions({ name: "NestwayNavHeader" });

withDefaults(
  defineProps<{
    title: string;
    canBack?: boolean;
    canClose?: boolean;
    floating?: boolean;
  }>(),
  {
    canBack: false,
    canClose: false,
    floating: false,
  },
);

const emit = defineEmits<{ back: []; close: [] }>();
</script>

<template>
  <header class="nw-nav" :class="{ 'nw-nav--floating': floating }">
    <div class="nw-nav-side">
      <button
        v-if="canBack"
        type="button"
        class="nw-nav-btn"
        aria-label="Back"
        @click="emit('back')"
      >
        <NestwayIcon role="nav-back" :size="20" :stroke-width="2.1" />
      </button>
    </div>
    <h1 class="nw-nav-title">{{ title }}</h1>
    <div class="nw-nav-side nw-nav-side--end">
      <button
        v-if="canClose"
        type="button"
        class="nw-nav-btn"
        aria-label="Close"
        @click="emit('close')"
      >
        <NestwayIcon role="nav-close" :size="19" :stroke-width="2.1" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.nw-nav {
  display: grid;
  /* Height, button size and edge distance come from the platform (iOS 54 / 44 / 16, Android 64 / 48 / 4) */
  grid-template-columns: var(--app-nav-button, var(--app-size-touch)) 1fr var(--app-nav-button, var(--app-size-touch));
  align-items: center;
  height: var(--app-nav-height);
  padding: 0 var(--app-nav-inset, var(--app-space-8));
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: var(--app-header-fill);
  color: var(--app-color-text);
}
.nw-nav--floating {
  border-bottom-color: transparent;
  background: transparent;
}
.nw-nav-side {
  display: flex;
  align-items: center;
}
.nw-nav-side--end {
  justify-content: flex-end;
}
.nw-nav-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-nav-button, var(--app-size-control-sm));
  height: var(--app-nav-button, var(--app-size-control-sm));
  border: 0;
  border-radius: var(--app-radius-xs);
  background: transparent;
  color: var(--app-color-text);
}
.nw-nav-btn:active {
  background: var(--app-color-surface-sunken);
}
.nw-nav-title {
  font: var(--app-font-label);
  letter-spacing: var(--app-tracking-title-3);
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
