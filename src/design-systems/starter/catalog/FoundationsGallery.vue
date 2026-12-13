<script setup lang="ts">
import { requiredIconRoles } from "../../../platform/app/iconRoles";
import { resolveFoundations } from "../../../platform/app/foundations";
import rawFoundations from "../foundations.json" with { type: "json" };
import { StarterRoleIcon } from "../icons";

defineOptions({ name: "StarterFoundationsGallery" });

const resolved = resolveFoundations(rawFoundations);

const spaces = resolved.space.filter((px) => px >= 4 && px <= 32);
</script>

<template>
  <div class="st-gallery">

    <section id="starter-typography" class="st-gal-section">
      <h3>Typography</h3>
      <p class="st-gal-lead">System font scale exposed via --app-font-* roles.</p>
      <div class="st-gal-canvas app-ui" data-ds="starter">
        <div class="st-type-stack">
          <div style="font: var(--app-font-title-2)">Title 2 — Section heading</div>
          <div style="font: var(--app-font-body-strong)">Body strong — Primary rows and titles</div>
          <div style="font: var(--app-font-subhead)">Subhead — Clear default copy inside the device surface.</div>
          <div style="font: var(--app-font-caption); color: var(--app-color-text-secondary)">
            Caption — Metadata and muted helper text
          </div>
        </div>
      </div>
    </section>

    <section id="starter-spacing" class="st-gal-section">
      <h3>Spacing &amp; safe areas</h3>
      <p class="st-gal-lead">4 px grid (--app-space-*), 44 px top safe area, 44 px navigation header, 34 px lower safe area.</p>
      <div class="st-gal-canvas app-ui" data-ds="starter">
        <div class="st-space-list">
          <div v-for="px in spaces" :key="px" class="st-space-row">
            <span>--app-space-{{ px }} ({{ px }} px)</span>
            <span class="st-space-bar" :style="{ width: px * 4 + 'px' }" />
          </div>
        </div>
      </div>
    </section>

    <section id="starter-icons" class="st-gal-section">
      <h3>Required icon roles</h3>
      <p class="st-gal-lead">Neutral placeholder glyphs mapped for every required in-app platform role.</p>
      <div class="st-gal-canvas app-ui" data-ds="starter">
        <div class="st-icon-grid">
          <div v-for="role in requiredIconRoles" :key="role" class="st-icon-tile">
            <StarterRoleIcon :role="role" :size="20" />
            <span>{{ role }}</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.st-gallery {
  display: grid;
  gap: 28px;
}
.st-gal-section {
  display: grid;
  gap: 10px;
  scroll-margin-top: 76px;
}
.st-gal-section h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}
.st-gal-lead {
  margin: 0;
  font-size: 13px;
  opacity: 0.72;
}
.st-gal-canvas {
  padding: 20px;
  border: 1px solid #d8dce3;
  border-radius: 10px;
}
.st-type-stack {
  display: grid;
  gap: 10px;
}
.st-space-list {
  display: grid;
  gap: 8px;
}
.st-space-row {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
}
.st-space-bar {
  height: 10px;
  border-radius: 4px;
  background: var(--app-color-border-focused);
}
.st-icon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 10px;
}
.st-icon-tile {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-sm);
  font-size: 12px;
}
</style>
