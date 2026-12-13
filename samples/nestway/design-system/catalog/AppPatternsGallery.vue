<script setup lang="ts">
import { ref } from "vue";
import NestwayButton from "../components/NestwayButton.vue";
import NestwayIcon from "../components/NestwayIcon.vue";
import NestwayBadge from "../components/NestwayBadge.vue";
import ErrorPresentation from "../components/ErrorPresentation.vue";
import Skeleton from "../components/Skeleton.vue";

defineOptions({ name: "NestwayAppPatternsGallery" });

const errorSheetOpen = ref(false);
</script>

<template>
  <div class="ag-stack">
    <section id="nw-reserve-pattern" class="ag-section">
      <div class="ag-head">
        <h3>Guest pick recognition, price breakdown &amp; pinned Reserve bar</h3>
        <p>Farnest's booking triad: evergreen Guest Pick editorial banner, itemized fee summary, and solid Evergreen Reserve bar pinned via platform AppBottomBar.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <div class="ag-pat-grid">
          <div class="ag-pat-box">
            <div class="ag-pick">
              <div class="ag-pick-top">
                <span class="ag-pick-title">
                  <NestwayIcon role="medal" :size="16" />
                  <strong>Farnest Guest Pick</strong>
                </span>
                <span class="ag-pick-rate nw-num">★ 4.97 · 164 reviews</span>
              </div>
              <p>Selected among the top stays for architectural craft, quiet comfort, and host care.</p>
            </div>

            <div class="ag-price-box nw-num">
              <div><span>$245 × 3 nights</span><span>$735</span></div>
              <div><span>Cleaning fee</span><span>$45</span></div>
              <div><span>Farnest service fee</span><span>$62</span></div>
              <div class="ag-price-pos"><span>Travel credit</span><span>−$50</span></div>
              <div class="ag-price-tot"><strong>Total (USD)</strong><strong>$792</strong></div>
            </div>

            <div class="ag-reserve-demo">
              <div class="nw-num">
                <strong>$245</strong>
                <span> / night</span>
                <small style="display: block; color: var(--app-color-text-on-brand-subtle); font-weight: 600">May 14 – 17</small>
              </div>
              <NestwayButton variant="primary">Reserve stay</NestwayButton>
            </div>
          </div>

          <div id="nw-trip-pattern" class="ag-pat-box">
            <div class="ag-trip-demo">
              <img src="/assets/products/nestway/kyoto-machiya.webp" alt="Kyoto machiya" />
              <div class="ag-trip-copy">
                <div class="ag-trip-top">
                  <strong>Higashiyama, Kyoto</strong>
                  <NestwayBadge tone="positive">Confirmed</NestwayBadge>
                </div>
                <span>Restored Cedar Machiya · Hosted by Kenji</span>
                <small class="nw-num">May 14 – 17 · 2 guests · Code NW4T2P9X</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="nw-error-patterns" class="ag-section">
      <div class="ag-head">
        <h3>Error recovery &amp; loading shimmer</h3>
        <p>Full-page offline/server recovery alongside 1:1 editorial stay card shimmer skeletons.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <div class="ag-pat-grid">
          <div class="ag-pat-box">
            <ErrorPresentation
              kind="offline"
              title="You're offline"
              message="Check your connection to load live availability and prices."
              action-label="Try again"
            />
          </div>
          <div class="ag-pat-box ag-pat-stage">
            <NestwayButton size="sm" variant="outline" @click="errorSheetOpen = true">
              Show error sheet
            </NestwayButton>
            <ErrorPresentation
              v-if="errorSheetOpen"
              kind="load-error-sheet"
              placement="sheet"
              :on-retry="() => (errorSheetOpen = false)"
              :on-close="() => (errorSheetOpen = false)"
            />
          </div>
          <div class="ag-pat-box">
            <Skeleton />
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
.ag-pat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
  gap: 16px;
}
.ag-pat-box {
  display: grid;
  align-content: start;
  gap: 14px;
  padding: 16px;
  border: 1px solid #E6ECE9;
  border-radius: 14px;
  background: #ffffff;
}
.ag-pat-stage {
  position: relative;
  min-height: 280px;
  justify-items: center;
  overflow: hidden;
}
.ag-pick {
  display: grid;
  gap: 8px;
  padding: 14px;
  border: 1px solid var(--app-color-border-brand-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-background-brand-subtle);
}
.ag-pick-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ag-pick-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--app-color-text-on-brand-subtle);
  font-size: 14px;
}
.ag-pick-rate {
  padding: 3px 8px;
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface);
  color: var(--app-color-text);
  font-size: 12px;
  font-weight: 600;
}
.ag-pick p {
  font-size: 12px;
  color: var(--app-color-text-secondary);
}
.ag-price-box {
  display: grid;
  gap: 7px;
  font-size: 13.5px;
  color: #3F4A45;
}
.ag-price-box > div {
  display: flex;
  justify-content: space-between;
}
.ag-price-pos {
  color: #008a05;
}
.ag-price-tot {
  padding-top: 8px;
  border-top: 1px solid #E6ECE9;
  color: #1C2420;
  font-size: 15px;
}
.ag-reserve-demo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid #E6ECE9;
}
.ag-trip-demo {
  border: 1px solid #E6ECE9;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: var(--app-shadow-raised);
}
.ag-trip-demo img {
  width: 100%;
  height: 150px;
  object-fit: cover;
  display: block;
}
.ag-trip-copy {
  display: grid;
  gap: 4px;
  padding: 12px 14px;
}
.ag-trip-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.ag-trip-copy span,
.ag-trip-copy small {
  font-size: 12.5px;
  color: #66706B;
}
</style>
