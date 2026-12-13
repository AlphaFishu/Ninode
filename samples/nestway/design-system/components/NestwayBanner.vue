<script setup lang="ts">
import NestwayIcon from "./NestwayIcon.vue";

defineOptions({ name: "NestwayBanner" });

withDefaults(
  defineProps<{
    tone?: "brand" | "positive" | "warning" | "danger" | "neutral";
    title: string;
    body?: string;
    actionLabel?: string;
    dismissible?: boolean;
  }>(),
  {
    tone: "neutral",
    body: "",
    actionLabel: "",
    dismissible: false,
  },
);

const emit = defineEmits<{ action: []; dismiss: [] }>();
</script>

<template>
  <div class="nw-banner" :class="`nw-banner--${tone}`">
    <span class="nw-banner-ico">
      <NestwayIcon
        :role="
          tone === 'brand'
            ? 'sparkles'
            : tone === 'positive'
              ? 'shield-check'
              : tone === 'warning' || tone === 'danger'
                ? 'warning'
                : 'info'
        "
        :size="18"
      />
    </span>
    <div class="nw-banner-copy">
      <strong>{{ title }}</strong>
      <p v-if="body">{{ body }}</p>
      <button v-if="actionLabel" type="button" class="nw-banner-link" @click="emit('action')">
        {{ actionLabel }}
      </button>
    </div>
    <button
      v-if="dismissible"
      type="button"
      class="nw-banner-close"
      aria-label="Dismiss"
      @click="emit('dismiss')"
    >
      <NestwayIcon role="nav-close" :size="15" />
    </button>
  </div>
</template>

<style scoped>
.nw-banner {
  display: flex;
  align-items: flex-start;
  gap: var(--app-group-gap);
  padding: var(--app-space-12) var(--app-card-padding);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
  color: var(--app-color-text);
}
.nw-banner--brand {
  border-color: var(--app-color-border-brand-subtle);
  background: var(--app-color-background-brand-subtle);
}
.nw-banner--brand .nw-banner-ico {
  color: var(--app-color-text-brand);
}
.nw-banner--positive {
  border-color: var(--app-color-border-success-subtle);
  background: var(--app-color-background-success-subtle);
}
.nw-banner--positive .nw-banner-ico {
  color: var(--app-color-text-success);
}
.nw-banner--warning {
  border-color: var(--app-color-border-warning-subtle);
  background: var(--app-color-background-warning-subtle);
}
.nw-banner--warning .nw-banner-ico {
  color: var(--app-color-text-warning);
}
.nw-banner--danger {
  border-color: var(--app-color-border-danger-subtle);
  background: var(--app-color-background-danger-subtle);
}
.nw-banner--danger .nw-banner-ico {
  color: var(--app-color-text-danger);
}
.nw-banner-ico {
  flex: none;
  margin-top: var(--app-space-2);
}
.nw-banner-copy {
  flex: 1;
  display: grid;
  gap: var(--app-space-4);
}
.nw-banner-copy strong {
  font: var(--app-font-subhead);
  font-weight: 600;
}
.nw-banner-copy p {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.nw-banner-link {
  width: fit-content;
  margin-top: var(--app-space-2);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--app-color-text);
  font: var(--app-font-caption);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.nw-banner-close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-space-24);
  height: var(--app-space-24);
  border: 0;
  border-radius: var(--app-radius-full);
  background: transparent;
  color: var(--app-color-text-tertiary);
}
</style>
