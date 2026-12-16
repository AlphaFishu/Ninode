<script setup lang="ts">
import AppSheet from "../../../../src/platform/app/AppSheet.vue";
import type { SheetDetent } from "../../../../src/platform/app/sheetStack";
import FarnestIcon from "./FarnestIcon.vue";

// Looks only: detents, grabber, drag, scrim, safe area and keyboard come from the platform sheet.
defineOptions({ name: "FarnestSheet" });

withDefaults(
  defineProps<{
    open?: boolean;
    title?: string;
    blocking?: boolean;
    /** Snap heights; the sheet opens at the smallest. */
    detents?: readonly SheetDetent[];
  }>(),
  {
    open: true,
    title: "",
    blocking: false,
    detents: () => ["content"],
  },
);

const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <AppSheet
    :open="open"
    :detents="detents"
    :dismissible="!blocking"
    :label="title || 'Sheet'"
    @close="emit('close')"
  >
    <template v-if="title || !blocking" #header>
      <div class="nw-sheet-head">
        <span class="nw-sheet-spacer" />
        <strong class="nw-sheet-title">{{ title }}</strong>
        <button
          v-if="!blocking"
          type="button"
          class="nw-sheet-close"
          aria-label="Close"
          @click="emit('close')"
        >
          <FarnestIcon role="nav-close" :size="18" :stroke-width="2" />
        </button>
        <span v-else class="nw-sheet-spacer" />
      </div>
    </template>
    <div class="nw-sheet-body">
      <slot />
    </div>
    <template v-if="$slots.footer" #footer>
      <div class="nw-sheet-foot">
        <slot name="footer" />
      </div>
    </template>
  </AppSheet>
</template>

<style scoped>
.nw-sheet-head {
  display: grid;
  grid-template-columns: var(--app-size-control-sm) 1fr var(--app-size-control-sm);
  align-items: center;
  padding: var(--app-space-8) var(--app-card-padding) var(--app-space-12);
  border-bottom: 1px solid var(--app-color-border-subtle);
  color: var(--app-color-text);
}
.nw-sheet-close {
  justify-self: end;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-space-32);
  height: var(--app-space-32);
  border: 0;
  border-radius: var(--app-radius-xs);
  background: transparent;
  color: var(--app-color-text);
}
.nw-sheet-close:active {
  background: var(--app-color-surface-sunken);
}
.nw-sheet-title {
  font: var(--app-font-label);
  text-align: center;
}
.nw-sheet-spacer {
  width: var(--app-space-32);
}
.nw-sheet-body {
  padding: var(--app-card-padding) var(--app-screen-margin) var(--app-space-24);
  color: var(--app-color-text);
}
.nw-sheet-foot {
  padding: var(--app-space-12) var(--app-screen-margin) var(--app-space-8);
  border-top: 1px solid var(--app-color-border-subtle);
}
</style>
