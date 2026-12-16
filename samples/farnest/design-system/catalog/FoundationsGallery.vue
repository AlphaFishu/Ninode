<script setup lang="ts">
import { resolveFoundations } from "../../../../src/platform/app/foundations";
import rawFoundations from "../foundations.json" with { type: "json" };
import { farnestIconPaths } from "../icons";
import FarnestIcon from "../components/FarnestIcon.vue";

defineOptions({ name: "FarnestFoundationsGallery" });

const resolved = resolveFoundations(rawFoundations);

const radii = [
  { label: "--app-radius-xs", px: resolved.radius.xs, note: "Tags, chips & small controls" },
  { label: "--app-radius-control", px: resolved.radius.control, note: "Buttons, inputs & search dock" },
  { label: "--app-radius-card", px: resolved.radius.card, note: "Square editorial stay cards" },
  { label: "--app-radius-sheet", px: resolved.radius.sheet, note: "Bottom sheets" },
  { label: "--app-radius-full", px: resolved.radius.full, note: "Switches & dots" },
];

const allIcons = Object.keys(farnestIconPaths);
</script>

<template>
  <div class="ag-stack">

    <section id="nw-typography" class="ag-section">
      <div class="ag-head">
        <h3>Typography &amp; numerals</h3>
        <p>Editorial serif display voice (ui-serif / New York / Georgia) for tab and stay titles paired with crisp system sans body copy and tabular numerals. Scales automatically across Regular / L / XL via --app-font-*.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="farnest-ui">
        <div class="ag-type-list">
          <div class="ag-type-row">
            <span class="ag-meta">Title 1 (Serif Display) · --app-font-title-1</span>
            <div style="font: var(--app-font-title-1); letter-spacing: var(--app-tracking-title-1)">Wishlists &amp; Trips</div>
          </div>
          <div class="ag-type-row">
            <span class="ag-meta">Title 2 (Serif Display) · --app-font-title-2</span>
            <div style="font: var(--app-font-title-2); letter-spacing: var(--app-tracking-title-2)">
              Restored Cedar Machiya with Private Moss Garden
            </div>
          </div>
          <div class="ag-type-row">
            <span class="ag-meta">Title 3 (Sans) · --app-font-title-3</span>
            <div style="font: var(--app-font-title-3)">What this stay offers</div>
          </div>
          <div class="ag-type-row">
            <span class="ag-meta">Body Copy · --app-font-body</span>
            <div style="font: var(--app-font-body); color: var(--app-color-text-secondary)">
              Free cancellation before May 9. Full refund if your travel plans change.
            </div>
          </div>
          <div class="ag-type-row">
            <span class="ag-meta">Price &amp; Rating · --app-font-body-strong Tabular</span>
            <div class="nw-num" style="font: var(--app-font-body-strong)">
              <span>$245</span>
              <span style="font: var(--app-font-caption); color: var(--app-color-text-tertiary)"> / night · ★ 4.97 (164 reviews)</span>
            </div>
          </div>
          <div class="ag-type-row">
            <span class="ag-meta">Caption &amp; Metadata · --app-font-caption</span>
            <div style="font: var(--app-font-caption); color: var(--app-color-text-tertiary)">
              Higashiyama, Kyoto · May 14 – 17 · Self check-in
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="nw-radii" class="ag-section">
      <div class="ag-head">
        <h3>Radii &amp; elevation</h3>
        <p>Farnest uses architectural rounded-rectangle geometry (10 px tags, 14 px controls, 16 px cards, 24 px sheets) and subtle sage-tinted shadows exposed via --app-radius-* and --app-shadow-*.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="farnest-ui">
        <div class="ag-radii-grid">
          <div v-for="r in radii" :key="r.label" class="ag-radius-card">
            <div class="ag-radius-box" :style="{ borderRadius: r.px + 'px' }" />
            <strong>{{ r.label }}</strong>
            <span>{{ r.px === 999 ? 'Full pill' : r.px + 'px' }} · {{ r.note }}</span>
          </div>
        </div>
        <div class="ag-elev-row">
          <div class="ag-elev-card" style="box-shadow: var(--app-shadow-search)">
            <strong>Search Card Shadow</strong>
            <code>--app-shadow-search</code>
          </div>
          <div class="ag-elev-card" style="box-shadow: var(--app-shadow-raised)">
            <strong>Raised Card Shadow</strong>
            <code>--app-shadow-raised</code>
          </div>
          <div class="ag-elev-card" style="box-shadow: var(--app-shadow-floating)">
            <strong>Floating Tag / Pin Shadow</strong>
            <code>--app-shadow-floating</code>
          </div>
        </div>
      </div>
    </section>

    <section id="nw-icons" class="ag-section">
      <div class="ag-head">
        <h3>Iconography</h3>
        <p>{{ allIcons.length }} stroke-consistent SVG icons covering Farnest's 5-tab bar (including the suitcase Trips icon), category chips, amenities, and navigation actions.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="farnest-ui">
        <div class="ag-icon-grid">
          <div v-for="role in allIcons" :key="role" class="ag-icon-tile">
            <FarnestIcon :role="role" :size="20" />
            <span>{{ role }}</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.ag-stack {
  display: grid;
  gap: 32px;
}
.ag-section {
  display: grid;
  gap: 12px;
  scroll-margin-top: 84px;
}
.ag-head {
  display: grid;
  gap: 4px;
}
.ag-head h3 {
  font-size: 18px;
  font-weight: 600;
}
.ag-head p {
  font-size: 13px;
  opacity: 0.72;
}
.ag-surface {
  padding: 20px;
  border: 1px solid #E6ECE9;
  border-radius: 14px;
  background: #ffffff;
}
.ag-type-list {
  display: grid;
  gap: 16px;
}
.ag-type-row {
  display: grid;
  gap: 4px;
  padding-bottom: 14px;
  border-bottom: 1px solid #E6ECE9;
}
.ag-type-row:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}
.ag-meta {
  font-size: 11px;
  font-weight: 600;
  color: #66706B;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.ag-radii-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 14px;
}
.ag-radius-card {
  display: grid;
  justify-items: center;
  gap: 6px;
  font-size: 12px;
  text-align: center;
}
.ag-radius-card span {
  font-size: 11px;
  color: #66706B;
}
.ag-radius-box {
  width: 64px;
  height: 44px;
  border: 2px solid var(--app-color-border-brand);
  background: var(--app-color-background-brand-subtle);
}
.ag-elev-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 14px;
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid #E6ECE9;
}
.ag-elev-card {
  display: grid;
  gap: 4px;
  padding: 14px;
  border-radius: 14px;
  background: #ffffff;
  font-size: 13px;
}
.ag-elev-card code {
  font-size: 11px;
  color: #66706B;
}
.ag-icon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
  gap: 10px;
}
.ag-icon-tile {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid #E6ECE9;
  border-radius: 10px;
  font-size: 12px;
  color: #1C2420;
}
.ag-icon-tile span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
