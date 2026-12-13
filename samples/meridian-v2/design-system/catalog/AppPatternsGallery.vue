<script setup lang="ts">
import { ref } from "vue";
import ErrorPresentation from "../components/ErrorPresentation.vue";
import Skeleton from "../components/Skeleton.vue";
import MeridianBadge from "../components/MeridianBadge.vue";
import MeridianButton from "../components/MeridianButton.vue";

defineOptions({ name: "MeridianAppPatternsGallery" });

const errorSheetOpen = ref(false);
</script>

<template>
  <div class="mv-gal">
    <section id="mv-scan-pattern" class="mv-gal-sec">
      <h3>C→B Boarding pass &amp; B→C QR scanner</h3>
      <p>Both scan modes lock out manual tap-to-advance on the phone and progress strictly from 1 Journey external API triggers.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-pair">
          <div class="mv-pat-card">
            <MeridianBadge tone="primary">C→B · Show pass</MeridianBadge>
            <strong>Airport gate reads phone</strong>
            <p>Hold boarding pass under the gate or bag-drop reader; the airline scanner webhook advances to Boarded.</p>
          </div>
          <div class="mv-pat-card">
            <MeridianBadge tone="neutral">B→C · Scan kiosk</MeridianBadge>
            <strong>Phone camera reads QR</strong>
            <p>Point camera at a check-in counter or bag-drop kiosk QR; the API returns the flight or baggage tag.</p>
          </div>
        </div>
      </div>
    </section>

    <section id="mv-error-patterns" class="mv-gal-sec">
      <h3>Error &amp; skeleton states</h3>
      <p>Full-screen shimmer and calm offline recovery built on Meridian Air Design System tokens.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-pair">
          <div class="mv-frame">
            <Skeleton />
          </div>
          <div class="mv-frame">
            <ErrorPresentation
              kind="offline"
              title="No internet connection"
              message="Saved boarding passes remain available offline in Trips."
              action-label="Try again"
            />
          </div>
          <div class="mv-frame mv-frame--stage">
            <MeridianButton size="sm" variant="outline" @click="errorSheetOpen = true">
              Show error sheet
            </MeridianButton>
            <ErrorPresentation
              v-if="errorSheetOpen"
              kind="load-error-sheet"
              placement="sheet"
              :on-retry="() => (errorSheetOpen = false)"
              :on-close="() => (errorSheetOpen = false)"
            />
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.mv-gal {
  display: grid;
  gap: 32px;
}
.mv-gal-sec {
  display: grid;
  gap: 8px;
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
.mv-pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--app-space-16);
}
.mv-pat-card,
.mv-frame {
  display: grid;
  align-content: start;
  gap: var(--app-space-8);
  padding: var(--app-card-padding);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
}
.mv-frame--stage {
  position: relative;
  min-height: 280px;
  justify-items: center;
  overflow: hidden;
}
.mv-pat-card strong {
  font: var(--app-font-title-3);
}
.mv-pat-card p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
</style>
