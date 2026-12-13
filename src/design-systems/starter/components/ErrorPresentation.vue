<script setup lang="ts">
import { computed } from "vue";
import { StarterRoleIcon } from "../icons";
import Sheet from "./Sheet.vue";
import SheetActions from "./SheetActions.vue";

defineOptions({ name: "StarterErrorPresentation" });

const props = withDefaults(
  defineProps<{
    kind: string;
    placement?: "page" | "sheet";
    onRetry?: () => void;
    onClose?: () => void;
  }>(),
  { placement: "page" },
);

const copyMap: Record<string, { icon: string; title: string; detail: string }> = {
  offline: {
    icon: "offline",
    title: "No connection",
    detail: "Check your connection and try again.",
  },
  "offline-sheet": {
    icon: "offline",
    title: "Connection lost",
    detail: "The last request could not complete while offline.",
  },
  "load-error": {
    icon: "error",
    title: "Could not load",
    detail: "Something went wrong while loading this screen.",
  },
  "load-error-sheet": {
    icon: "error",
    title: "Request failed",
    detail: "Something went wrong. Your current screen is kept.",
  },
  maintenance: {
    icon: "maintenance",
    title: "Temporarily unavailable",
    detail: "This service is undergoing maintenance. Try again later.",
  },
  empty: {
    icon: "empty",
    title: "Nothing here yet",
    detail: "Items will appear here once available.",
  },
  "no-results": {
    icon: "nav-search",
    title: "No results",
    detail: "Try adjusting your search or filters.",
  },
  "permission-denied": {
    icon: "permission",
    title: "Access required",
    detail: "Permission is needed to view this content.",
  },
  "force-update": {
    icon: "update",
    title: "Update required",
    detail: "Please update to the latest version to continue.",
  },
  "update-required": {
    icon: "update",
    title: "Update available",
    detail: "A newer version is required for this action.",
  },
};

const content = computed(
  () =>
    copyMap[props.kind] ?? {
      icon: "warning",
      title: "Unavailable",
      detail: "This state could not be displayed.",
    },
);
</script>

<template>
  <Sheet
    v-if="placement === 'sheet'"
    :open="true"
    :title="content.title"
    :dismissible="Boolean(onClose)"
    @close="onClose?.()"
  >
    <div class="st-error">
      <span class="st-error-icon">
        <StarterRoleIcon :role="content.icon" :size="22" />
      </span>
      <p class="st-error-desc">{{ content.detail }}</p>
    </div>
    <template #actions>
      <SheetActions>
        <button
          v-if="onRetry"
          type="button"
          class="st-btn st-btn--primary st-btn--block"
          @click="onRetry()"
        >
          Try again
        </button>
        <button v-if="onClose" type="button" class="st-btn st-btn--block" @click="onClose()">
          Close
        </button>
      </SheetActions>
    </template>
  </Sheet>

  <section v-else class="st-error st-error--page" role="status">
    <span class="st-error-icon">
      <StarterRoleIcon :role="content.icon" :size="24" />
    </span>
    <h2 class="st-error-title">{{ content.title }}</h2>
    <p class="st-error-desc">{{ content.detail }}</p>
    <div v-if="onRetry || onClose" class="st-error-actions">
      <button v-if="onRetry" type="button" class="st-btn st-btn--primary" @click="onRetry()">
        Try again
      </button>
      <button v-if="onClose" type="button" class="st-btn" @click="onClose()">Close</button>
    </div>
  </section>
</template>
