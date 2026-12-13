<script setup lang="ts">
import { useStudioContext } from "../../../../src/platform/app/context";
import MeridianIcon from "./MeridianIcon.vue";
import MeridianButton from "./MeridianButton.vue";

defineOptions({ name: "MeridianSectionSlot" });

withDefaults(
  defineProps<{
    state?: string;
    emptyTitle?: string;
    emptyMessage?: string;
    errorTitle?: string;
  }>(),
  {
    state: "ready",
    emptyTitle: "",
    emptyMessage: "",
    errorTitle: "",
  },
);
const studio = useStudioContext();
const words = {
  emptyTitle: { en: "Nothing here yet", fr: "Rien pour l’instant", de: "Noch nichts vorhanden" },
  emptyMessage: {
    en: "Upcoming flights and live updates will appear here.",
    fr: "Vos prochains vols et les mises à jour en direct apparaîtront ici.",
    de: "Ihre nächsten Flüge und Live-Updates erscheinen hier.",
  },
  errorTitle: { en: "Couldn't refresh flight data", fr: "Impossible d’actualiser les données de vol", de: "Flugdaten konnten nicht aktualisiert werden" },
  maintenance: { en: "Scheduled maintenance", fr: "Maintenance programmée", de: "Geplante Wartung" },
  maintenanceNote: {
    en: "Live flight status is refreshing. Please check again shortly.",
    fr: "Le statut des vols en direct est en cours d’actualisation. Veuillez réessayer dans quelques instants.",
    de: "Der Live-Flugstatus wird aktualisiert. Bitte schauen Sie in Kürze erneut nach.",
  },
  retry: { en: "Try again", fr: "Réessayer", de: "Erneut versuchen" },
};

const emit = defineEmits<{ retry: [] }>();
</script>

<template>
  <div v-if="state === 'loading'" class="mv-slot-loading" aria-busy="true">
    <div class="mv-slot-bar" />
    <div class="mv-slot-bar mv-slot-bar--short" />
  </div>

  <div v-else-if="state === 'maintenance'" class="mv-slot-box">
    <MeridianIcon role="maintenance" :size="20" />
    <strong>{{ studio.t(words.maintenance) }}</strong>
    <span>{{ studio.t(words.maintenanceNote) }}</span>
  </div>

  <div v-else-if="state === 'empty'" class="mv-slot-box">
    <MeridianIcon role="empty" :size="20" />
    <strong>{{ emptyTitle || studio.t(words.emptyTitle) }}</strong>
    <span>{{ emptyMessage || studio.t(words.emptyMessage) }}</span>
  </div>

  <div v-else-if="state === 'load-error' || state === 'error'" class="mv-slot-box mv-slot-box--err">
    <MeridianIcon role="warning" :size="20" />
    <strong>{{ errorTitle || studio.t(words.errorTitle) }}</strong>
    <MeridianButton size="sm" variant="outline" @click="emit('retry')">{{ studio.t(words.retry) }}</MeridianButton>
  </div>

  <slot v-else />
</template>

<style scoped>
.mv-slot-loading {
  display: grid;
  gap: var(--app-group-gap);
  padding: var(--app-space-8) 0;
}
.mv-slot-bar {
  height: 112px;
  border-radius: var(--app-radius-card);
  background: linear-gradient(
    90deg,
    var(--app-color-skeleton) 25%,
    var(--app-color-skeleton-highlight) 50%,
    var(--app-color-skeleton) 75%
  );
  background-size: 200% 100%;
  animation: mv-shimmer 1.4s infinite linear;
}
.mv-slot-bar--short {
  height: 76px;
}
.mv-slot-box {
  display: grid;
  justify-items: center;
  gap: var(--app-inline-gap);
  padding: var(--app-space-24) var(--app-card-padding);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
  text-align: center;
  color: var(--app-color-text-secondary);
}
.mv-slot-box strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.mv-slot-box span {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
.mv-slot-box--err {
  border-color: var(--app-color-border-danger-subtle);
  background: var(--app-color-background-danger-subtle);
  color: var(--app-color-text-danger);
}
</style>
