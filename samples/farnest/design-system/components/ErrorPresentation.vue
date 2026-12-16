<script setup lang="ts">
import { computed } from "vue";
import FarnestIcon from "./FarnestIcon.vue";
import FarnestButton from "./FarnestButton.vue";
import Sheet from "./Sheet.vue";
import SheetActions from "./SheetActions.vue";

// Follows the platform contract (PageStateLayer.vue): `kind` is the page state id, `placement`
// says page or sheet, `onRetry` / `onClose` return the page to ready. Explicit `title`,
// `message`, `actionLabel` and `secondaryLabel` win over the copy map, for catalog specimens.
defineOptions({ name: "FarnestErrorPresentation" });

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

type Copy = { icon: string; title: string; message: string; retry: boolean };

// A `-sheet` kind uses the copy of its base kind.
const COPY: Record<string, Copy> = {
  offline: {
    icon: "offline",
    title: "You're offline",
    message: "Check your connection to load live availability and prices.",
    retry: true,
  },
  "load-error": {
    icon: "warning",
    title: "Something went wrong",
    message: "This page didn't load. Please try again.",
    retry: true,
  },
  maintenance: {
    icon: "maintenance",
    title: "Down for maintenance",
    message: "We're making a few updates. Please check back soon.",
    retry: false,
  },
};

const FALLBACK: Copy = {
  icon: "warning",
  title: "Not available right now",
  message: "This page couldn't open. Please try again in a moment.",
  retry: true,
};

const copy = computed(() => COPY[props.kind.replace(/-sheet$/, "")] ?? FALLBACK);
const shownTitle = computed(() => props.title || copy.value.title);
const shownMessage = computed(() => props.message || copy.value.message);
const primaryLabel = computed(
  () => props.actionLabel || (props.onRetry && copy.value.retry ? "Try again" : ""),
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
    <div class="nw-err nw-err--sheet" role="status">
      <div class="nw-err-icon">
        <FarnestIcon :role="copy.icon" :size="26" />
      </div>
      <p class="nw-err-msg">{{ shownMessage }}</p>
    </div>
    <template v-if="primaryLabel || secondaryText" #footer>
      <SheetActions class="nw-err-foot">
        <FarnestButton v-if="primaryLabel" variant="primary" block @click="primary">
          {{ primaryLabel }}
        </FarnestButton>
        <FarnestButton v-if="secondaryText" variant="outline" block @click="secondary">
          {{ secondaryText }}
        </FarnestButton>
      </SheetActions>
    </template>
  </Sheet>

  <div v-else class="nw-err nw-err--page" role="status">
    <div class="nw-err-icon">
      <FarnestIcon :role="copy.icon" :size="26" />
    </div>
    <h2 class="nw-err-title">{{ shownTitle }}</h2>
    <p v-if="shownMessage" class="nw-err-msg">{{ shownMessage }}</p>
    <div v-if="primaryLabel || secondaryText" class="nw-err-actions">
      <FarnestButton v-if="primaryLabel" variant="primary" block @click="primary">
        {{ primaryLabel }}
      </FarnestButton>
      <FarnestButton v-if="secondaryText" variant="outline" block @click="secondary">
        {{ secondaryText }}
      </FarnestButton>
    </div>
  </div>
</template>

<style scoped>
/* The sheet's footer already spaces its content from the body. */
.nw-err-foot {
  margin-top: 0;
}
.nw-err {
  display: grid;
  justify-items: center;
  gap: var(--app-group-gap);
  text-align: center;
}
.nw-err--page {
  align-content: center;
  min-height: 100%;
  padding: var(--app-space-32) var(--app-screen-margin);
}
/* Inside a sheet the sheet's body sets the side margins; only top and bottom spacing here. */
.nw-err--sheet {
  padding: var(--app-space-8) 0;
}
.nw-err-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-space-48);
  height: var(--app-space-48);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text-brand);
}
.nw-err-title {
  font: var(--app-font-title-3);
  color: var(--app-color-text);
}
.nw-err-msg {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
  max-width: 280px;
}
.nw-err-actions {
  display: grid;
  gap: var(--app-inline-gap);
  width: 100%;
  margin-top: var(--app-inline-gap);
}
</style>
