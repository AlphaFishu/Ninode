<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { Text } from "../../app/i18n";
import MeridianIcon from "./MeridianIcon.vue";
import MeridianButton from "./MeridianButton.vue";
import Sheet from "./Sheet.vue";
import SheetActions from "./SheetActions.vue";

// Follows the platform contract (PageStateLayer.vue): `kind` is the page state id, `placement`
// says page or sheet, `onRetry` / `onClose` return the page to ready. Explicit `title`,
// `message`, `actionLabel` and `secondaryLabel` win over the copy map, for catalog specimens.
defineOptions({ name: "MeridianErrorPresentation" });

const props = withDefaults(
  defineProps<{
    kind: string;
    placement?: "page" | "sheet";
    onRetry?: () => void;
    onClose?: () => void;
    title?: string;
    message?: string;
    actionLabel?: string;
    secondaryLabel?: string;
  }>(),
  {
    placement: "page",
    onRetry: undefined,
    onClose: undefined,
    title: "",
    message: "",
    actionLabel: "",
    secondaryLabel: "",
  },
);

const emit = defineEmits<{ action: []; secondary: [] }>();
const studio = useStudioContext();

type Copy = { icon: string; title: Text; message: Text; retry: boolean };

// A `-sheet` kind uses the copy of its base kind.
const COPY: Record<string, Copy> = {
  offline: {
    icon: "offline",
    title: { en: "No internet connection", fr: "Pas de connexion internet", de: "Keine Internetverbindung" },
    message: {
      en: "Connect to Wi-Fi or mobile data, then try again.",
      fr: "Connectez-vous au Wi-Fi ou aux données mobiles, puis réessayez.",
      de: "Verbinden Sie sich mit WLAN oder mobilen Daten und versuchen Sie es erneut.",
    },
    retry: true,
  },
  "load-error": {
    icon: "warning",
    title: { en: "Something went wrong", fr: "Un problème est survenu", de: "Etwas ist schiefgelaufen" },
    message: {
      en: "We couldn't load your flights. Please try again.",
      fr: "Nous n’avons pas pu charger vos vols. Veuillez réessayer.",
      de: "Ihre Flüge konnten nicht geladen werden. Bitte versuchen Sie es erneut.",
    },
    retry: true,
  },
  maintenance: {
    icon: "maintenance",
    title: { en: "Down for maintenance", fr: "En maintenance", de: "Wartungsarbeiten" },
    message: {
      en: "We're updating our systems. Booking and check-in will be back shortly.",
      fr: "Nous mettons nos systèmes à jour. La réservation et l’enregistrement seront bientôt de nouveau disponibles.",
      de: "Wir aktualisieren unsere Systeme. Buchung und Check-in sind bald wieder verfügbar.",
    },
    retry: false,
  },
};

const FALLBACK: Copy = {
  icon: "warning",
  title: { en: "Not available right now", fr: "Indisponible pour le moment", de: "Momentan nicht verfügbar" },
  message: {
    en: "This page couldn't open. Please try again in a moment.",
    fr: "Cette page n’a pas pu s’ouvrir. Veuillez réessayer dans un instant.",
    de: "Diese Seite konnte nicht geöffnet werden. Bitte versuchen Sie es in einem Moment erneut.",
  },
  retry: true,
};

const copy = computed(() => COPY[props.kind.replace(/-sheet$/, "")] ?? FALLBACK);
const shownTitle = computed(() => props.title || studio.t(copy.value.title));
const shownMessage = computed(() => props.message || studio.t(copy.value.message));
const primaryLabel = computed(
  () => props.actionLabel || (props.onRetry && copy.value.retry ? studio.t({ en: "Try again", fr: "Réessayer", de: "Erneut versuchen" }) : ""),
);
const secondaryText = computed(
  // A sheet already closes by its X and by dragging down: no second Close button unless asked for.
  () => props.secondaryLabel,
);

function primary() {
  emit("action");
  props.onRetry?.();
}

function secondary() {
  emit("secondary");
  props.onClose?.();
}
</script>

<template>
  <Sheet
    v-if="placement === 'sheet'"
    :open="true"
    :title="shownTitle"
    :blocking="!onClose"
    @close="onClose?.()"
  >
    <div class="mv-err mv-err--sheet" role="status">
      <div class="mv-err-icon">
        <MeridianIcon :role="copy.icon" :size="24" />
      </div>
      <p class="mv-err-msg">{{ shownMessage }}</p>
    </div>
    <template v-if="primaryLabel || secondaryText" #footer>
      <SheetActions
        :primary-label="primaryLabel"
        :secondary-label="secondaryText"
        @primary="primary"
        @secondary="secondary"
      />
    </template>
  </Sheet>

  <div v-else class="mv-err mv-err--page" role="status">
    <div class="mv-err-icon">
      <MeridianIcon :role="copy.icon" :size="24" />
    </div>
    <h2 class="mv-err-title">{{ shownTitle }}</h2>
    <p v-if="shownMessage" class="mv-err-msg">{{ shownMessage }}</p>
    <div v-if="primaryLabel || secondaryText" class="mv-err-actions">
      <MeridianButton v-if="primaryLabel" variant="primary" block @click="primary">
        {{ primaryLabel }}
      </MeridianButton>
      <MeridianButton v-if="secondaryText" variant="outline" block @click="secondary">
        {{ secondaryText }}
      </MeridianButton>
    </div>
  </div>
</template>

<style scoped>
.mv-err {
  display: grid;
  justify-items: center;
  gap: var(--app-group-gap);
  text-align: center;
}
.mv-err--page {
  align-content: center;
  min-height: 100%;
  padding: var(--app-space-32) var(--app-screen-margin);
}
/* Inside a sheet the sheet's body sets the side margins; only top and bottom spacing here. */
.mv-err--sheet {
  padding: var(--app-space-8) 0;
}
.mv-err-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-space-48);
  height: var(--app-space-48);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text-brand);
}
.mv-err-title {
  font: var(--app-font-title-3);
  color: var(--app-color-text);
}
.mv-err-msg {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
  max-width: 280px;
}
.mv-err-actions {
  display: grid;
  gap: var(--app-inline-gap);
  width: 100%;
  margin-top: var(--app-inline-gap);
}
</style>
