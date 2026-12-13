<script setup lang="ts">
import { resolveFoundations } from "../../../../src/platform/app/foundations";
import rawFoundations from "../foundations.json" with { type: "json" };
import { meridianIconPaths } from "../icons";
import MeridianIcon from "../components/MeridianIcon.vue";

defineOptions({ name: "MeridianFoundationsGallery" });

const resolved = resolveFoundations(rawFoundations);

const iconRoles = [
  "tab-book",
  "tab-trips",
  "tab-scan",
  "tab-profile",
  "plane",
  "swap",
  "round-trip",
  "seat",
  "bag",
  "qr",
  "camera",
  "gate",
  "lounge",
  "passport",
  "wifi",
  "bell",
  "check",
  "warning",
].filter((r) => r in meridianIconPaths);
</script>

<template>
  <div class="mv-gal">

    <section id="mv-typography" class="mv-gal-sec">
      <h3>Typography &amp; flight numerals</h3>
      <p>System sans hierarchy paired with tabular numerals for IATA codes, gates, and departure times.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-type-stack">
          <div class="mv-type-row">
            <span class="mv-type-meta">Display · --app-font-display</span>
            <div class="mv-num" style="font: var(--app-font-display); letter-spacing: var(--app-tracking-display)">
              ZRH → LHR
            </div>
          </div>
          <div class="mv-type-row">
            <span class="mv-type-meta">Title 1 · --app-font-title-1</span>
            <div style="font: var(--app-font-title-1); letter-spacing: var(--app-tracking-title-1)">
              Where to next?
            </div>
          </div>
          <div class="mv-type-row">
            <span class="mv-type-meta">Title 3 · --app-font-title-3</span>
            <div class="mv-num" style="font: var(--app-font-title-3)">
              MR 412 · Gate E24 · Seat 6A
            </div>
          </div>
          <div class="mv-type-row">
            <span class="mv-type-meta">Body · --app-font-body</span>
            <div style="font: var(--app-font-body)">
              Direct Airbus A220-300 service from Zurich Airport Concourse E to London Heathrow.
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="mv-icons" class="mv-gal-sec">
      <h3>Iconography</h3>
      <p>Stroke-consistent aviation and airport symbols rendered as crisp inline SVG.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-icon-grid">
          <div v-for="role in iconRoles" :key="role" class="mv-icon-tile">
            <MeridianIcon :role="role" :size="20" />
            <span>{{ role }}</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.mv-gal {
  display: grid;
  gap: var(--app-space-32, 32px);
}
.mv-gal-sec {
  display: grid;
  gap: var(--app-space-8, 8px);
  scroll-margin-top: 84px;
}
.mv-gal-sec h3 {
  font-size: 18px;
  font-weight: 600;
}
.mv-gal-sec p {
  font-size: 13px;
  opacity: 0.72;
}
.mv-gal-surface {
  padding: var(--app-space-20);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface-page);
}
.mv-type-stack {
  display: grid;
  gap: var(--app-space-16);
}
.mv-type-row {
  display: grid;
  gap: var(--app-space-4);
  padding-bottom: var(--app-space-12);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.mv-type-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}
.mv-type-meta {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-icon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: var(--app-space-8);
}
.mv-icon-tile {
  display: grid;
  justify-items: center;
  gap: var(--app-space-4);
  padding: var(--app-space-12) var(--app-space-8);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-sm);
  background: var(--app-color-surface);
  color: var(--app-color-text);
}
.mv-icon-tile span {
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
}
</style>
