<script setup lang="ts">
import AppSheet from "../../../platform/app/AppSheet.vue";
import type { SheetDetent } from "../../../platform/app/sheetStack";
import { StarterRoleIcon } from "../icons";

// Looks only: detents, grabber, drag, scrim, Escape, safe area and keyboard come from the platform sheet.
defineOptions({ name: "StarterSheet" });

withDefaults(
  defineProps<{
    open?: boolean;
    title?: string;
    dismissible?: boolean;
    /** Snap heights; the sheet opens at the smallest. */
    detents?: readonly SheetDetent[];
  }>(),
  {
    open: true,
    title: "",
    dismissible: true,
    detents: () => ["content"],
  },
);

const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <AppSheet
    :open="open"
    :detents="detents"
    :dismissible="dismissible"
    :label="title || 'Sheet'"
    @close="emit('close')"
  >
    <template v-if="title || dismissible" #header>
      <div class="st-sheet-head">
        <h2 class="st-sheet-title">{{ title }}</h2>
        <button
          v-if="dismissible"
          type="button"
          class="st-nav-btn"
          aria-label="Close"
          @click="emit('close')"
        >
          <StarterRoleIcon role="nav-close" :size="18" />
        </button>
      </div>
    </template>
    <div class="st-sheet-body">
      <slot />
    </div>
    <template v-if="$slots.actions" #footer>
      <slot name="actions" />
    </template>
  </AppSheet>
</template>
