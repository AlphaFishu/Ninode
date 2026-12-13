<script setup lang="ts">
import { useStudioContext } from "../../../../src/platform/app/context";
import MeridianIcon from "./MeridianIcon.vue";

defineOptions({ name: "MeridianNavHeader" });

withDefaults(
  defineProps<{
    title: string;
    /** A second, quieter line under the title, e.g. the dates of a search. */
    subtitle?: string;
    canBack?: boolean;
    canClose?: boolean;
    floating?: boolean;
  }>(),
  {
    subtitle: "",
    canBack: false,
    canClose: false,
    floating: false,
  },
);

const emit = defineEmits<{ back: []; close: [] }>();
const studio = useStudioContext();
</script>

<template>
  <header class="mv-nav" :class="{ 'mv-nav--floating': floating }">
    <div class="mv-nav-side">
      <button
        v-if="canBack"
        type="button"
        class="mv-nav-btn"
        :aria-label="studio.t({ en: 'Back', fr: 'Retour', de: 'Zurück' })"
        @click="emit('back')"
      >
        <MeridianIcon role="nav-back" :size="20" :stroke-width="2.1" />
      </button>
    </div>
    <div class="mv-nav-copy">
      <!-- The title may be drawn by the screen (two places with an arrow between them) -->
      <h1 class="mv-nav-title"><slot name="title">{{ title }}</slot></h1>
      <p v-if="subtitle" class="mv-nav-sub">{{ subtitle }}</p>
    </div>
    <div class="mv-nav-side mv-nav-side--end">
      <!-- One action that belongs to the screen, in the same place as Close -->
      <slot name="trailing" />
      <button
        v-if="canClose"
        type="button"
        class="mv-nav-btn"
        :aria-label="studio.t({ en: 'Close', fr: 'Fermer', de: 'Schliessen' })"
        @click="emit('close')"
      >
        <MeridianIcon role="nav-close" :size="19" :stroke-width="2.1" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.mv-nav {
  display: grid;
  /* Height, button size and edge distance come from the platform (iOS 54 / 44 / 16, Android 64 / 48 / 4) */
  grid-template-columns: var(--app-nav-button, var(--app-size-touch)) 1fr var(--app-nav-button, var(--app-size-touch));
  align-items: center;
  height: var(--app-nav-height);
  padding: 0 var(--app-nav-inset, var(--app-space-8));
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: var(--app-header-fill, var(--app-color-surface-page));
  color: var(--app-color-text);
}
.mv-nav--floating {
  border-bottom-color: transparent;
  background: transparent;
}
.mv-nav-side {
  display: flex;
  align-items: center;
}
.mv-nav-side--end {
  justify-content: flex-end;
}
.mv-nav-btn {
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
.mv-nav-btn:active {
  background: var(--app-color-surface-sunken);
}
.mv-nav-copy {
  display: grid;
  min-width: 0;
  text-align: center;
}
.mv-nav-title {
  font: var(--app-font-label);
  letter-spacing: var(--app-tracking-title-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mv-nav-sub {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* A screen's own action takes the look of Back and Close. */
.mv-nav-side :slotted(button) {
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
.mv-nav-side :slotted(button:active) {
  background: var(--app-color-surface-sunken);
}
</style>
