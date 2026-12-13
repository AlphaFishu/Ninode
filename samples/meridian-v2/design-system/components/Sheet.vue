<script setup lang="ts">
import { useStudioContext } from "../../../../src/platform/app/context";
import AppSheet from "../../../../src/platform/app/AppSheet.vue";
import type { SheetDetent } from "../../../../src/platform/app/sheetStack";
import MeridianIcon from "./MeridianIcon.vue";

defineOptions({ name: "MeridianSheet" });

withDefaults(
  defineProps<{
    open?: boolean;
    title?: string;
    blocking?: boolean;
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
const studio = useStudioContext();
</script>

<template>
  <AppSheet
    :open="open"
    :detents="detents"
    :dismissible="!blocking"
    :label="title || studio.t({ en: 'Sheet', fr: 'Fenêtre', de: 'Fenster' })"
    @close="emit('close')"
  >
    <template v-if="title || !blocking" #header>
      <div class="mv-sheet-head">
        <span class="mv-sheet-spacer" />
        <strong class="mv-sheet-title">{{ title }}</strong>
        <button
          v-if="!blocking"
          type="button"
          class="mv-sheet-close"
          :aria-label="studio.t({ en: 'Close', fr: 'Fermer', de: 'Schliessen' })"
          @click="emit('close')"
        >
          <MeridianIcon role="nav-close" :size="18" :stroke-width="2" />
        </button>
        <span v-else class="mv-sheet-spacer" />
      </div>
    </template>
    <div class="mv-sheet-body">
      <slot />
    </div>
    <template v-if="$slots.footer" #footer>
      <div class="mv-sheet-foot">
        <slot name="footer" />
      </div>
    </template>
  </AppSheet>
</template>

<style scoped>
.mv-sheet-head {
  display: grid;
  grid-template-columns: var(--app-size-control-sm) 1fr var(--app-size-control-sm);
  align-items: center;
  padding: var(--app-space-8) var(--app-card-padding) var(--app-space-12);
  border-bottom: 1px solid var(--app-color-border-subtle);
  color: var(--app-color-text);
}
.mv-sheet-close {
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
.mv-sheet-close:active {
  background: var(--app-color-surface-sunken);
}
.mv-sheet-title {
  font: var(--app-font-label);
  text-align: center;
}
.mv-sheet-spacer {
  width: var(--app-space-32);
}
.mv-sheet-body {
  padding: var(--app-card-padding) var(--app-screen-margin) var(--app-space-24);
  color: var(--app-color-text);
}
.mv-sheet-foot {
  padding: var(--app-space-12) var(--app-screen-margin) var(--app-space-8);
  border-top: 1px solid var(--app-color-border-subtle);
}
</style>
