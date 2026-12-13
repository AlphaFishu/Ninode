<script setup lang="ts">
import type { BaseData } from "../../platform/app/types";

defineOptions({ name: "BlankEmptyProductPage" });

defineProps<{ data: BaseData }>();
</script>

<template>
  <section class="blank-screen">
    <div class="blank-card st-card">
      <p class="blank-eyebrow">Ninode Studio</p>
      <h2 class="blank-title">No product installed yet</h2>
      <p class="blank-copy">
        This is the neutral placeholder screen rendered with the Starter design system. Add a
        product pack with <code>npm run add-product</code> or share a PRD and design link in chat.
      </p>
    </div>
  </section>
</template>

<style scoped>
.blank-screen {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 100%;
  padding: var(--app-section-gap) var(--app-space-20);
}

.blank-card {
  display: grid;
  gap: var(--app-group-gap);
}

.blank-eyebrow {
  color: var(--app-color-text-tertiary);
  font: var(--app-font-caption);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.blank-title {
  color: var(--app-color-text);
  font: var(--app-font-title-3);
}

.blank-copy {
  color: var(--app-color-text-secondary);
  font: var(--app-font-subhead);
}

.blank-copy code {
  padding: 1px var(--app-space-4);
  border-radius: var(--app-radius-sm);
  background: var(--app-color-surface-muted);
  font-family: var(--app-family-mono);
  font-size: 0.85em;
}
</style>
