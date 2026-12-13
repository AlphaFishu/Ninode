<script setup lang="ts">
import { ref } from "vue";
import MeridianAircraftArt from "../components/MeridianAircraftArt.vue";
import MeridianBarcode from "../components/MeridianBarcode.vue";
import MeridianButton from "../components/MeridianButton.vue";
import MeridianLogo from "../components/MeridianLogo.vue";
import MeridianRouteMap from "../components/MeridianRouteMap.vue";
import MeridianSeatMap from "../components/MeridianSeatMap.vue";
import MeridianSectionSlot from "../components/MeridianSectionSlot.vue";

defineOptions({ name: "MeridianComponentsGallery" });

const slotState = ref<"ready" | "loading" | "load-error" | "empty">("ready");
const demoSeat = ref("14A");
// The whole aircraft, as long as it is: an A220-300, five across behind Business, 142 seats.
const rows = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, i) => first + i);
const demoSections = [
  { id: "business", label: "Business", rows: rows(1, 3), blocks: [["A", "C"], ["D", "F"]] },
  { id: "premium", label: "Premium", rows: rows(4, 5), blocks: [["A", "C"], ["D", "E", "F"]] },
  { id: "economy", label: "Economy", rows: rows(6, 29), blocks: [["A", "C"], ["D", "E", "F"]] },
];
// The same map near and far: a hop over the Alps, a short flight, an ocean crossing.
const ZRH = { code: "ZRH", at: [47.458, 8.555] } as const;
const demoRoutes = [
  { name: "Zurich to Milan · 200 km", to: { code: "MXP", at: [45.63, 8.723] } },
  { name: "Zurich to London · 790 km", to: { code: "LHR", at: [51.47, -0.454] } },
  { name: "Zurich to New York · 6,310 km", to: { code: "JFK", at: [40.641, -73.778] } },
] as const;
const demoTaken = (seat: string) => ["7C", "8E", "8F", "11D", "14C", "15A", "16D", "19E", "22A", "22C", "26F"].includes(seat);
</script>

<template>
  <div class="mv-gal">
    <section id="mv-logo" class="mv-gal-sec">
      <h3>Logo</h3>
      <p>An aircraft tail fin in two blades, parted by one tapering line. Use the mark alone where space is tight, and with the name everywhere else. The name stands on the fin's base line at four-fifths of its height and leans with it; it is drawn for the mark, not typed. It takes the colour of the text around it.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-logo-demo">
          <MeridianLogo :size="56" />
          <MeridianLogo lockup :size="32" />
          <MeridianLogo :size="16" />
        </div>
      </div>
    </section>

    <section id="mv-aircraft-art" class="mv-gal-sec">
      <h3>Aircraft &amp; route illustrations</h3>
      <p>Vector side-profile jetliner, top-down seat-locator silhouette, compact fleet badge, and geodesic flight-path arc built strictly on design-system tokens.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-art-sky-demo">
          <MeridianAircraftArt mode="profile" tone="dark" />
        </div>
        <div class="mv-art-row">
          <div class="mv-art-card mv-art-card--wide">
            <span class="mv-art-lbl">Top-down seat locator</span>
            <MeridianAircraftArt mode="seat-locator" tone="light" :seat="demoSeat" cabin="economy" />
          </div>
          <div class="mv-art-card">
            <span class="mv-art-lbl">Mini profile</span>
            <MeridianAircraftArt mode="mini-profile" tone="light" />
          </div>
          <div class="mv-art-card mv-art-card--wide">
            <span class="mv-art-lbl">Geodesic route arc</span>
            <MeridianAircraftArt mode="route-arc" tone="light" :progress="0.54" />
          </div>
        </div>
      </div>
    </section>

    <section id="mv-seat-map" class="mv-gal-sec">
      <h3>Interactive cabin seat map</h3>
      <p>The whole aircraft from above, to scroll through: nose, doors, each cabin, the exits over the wing and the tail. Every seat is drawn as a seat; cabins the ticket is not for are outlines.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-seat-demo-wrap">
          <MeridianSeatMap
            :sections="demoSections"
            open="economy"
            :chosen="[{ seat: demoSeat, label: '' }]"
            :is-taken="demoTaken"
            :legroom-rows="[14, 15]"
            :exit-rows="[14, 15]"
            :wing-rows="[12, 18]"
            aircraft-label="Airbus A220-300"
            @select="demoSeat = $event"
          />
        </div>
      </div>
    </section>

    <section id="mv-route-map" class="mv-gal-sec">
      <h3>Route map</h3>
      <p>A flight on real geography: land, sea, lakes and country borders, with the route drawn the way it is flown. The map frames itself round the two airports, so one component serves a hop over the Alps and an ocean crossing. Give it two airports with their latitude and longitude.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-route-demo">
          <figure v-for="route in demoRoutes" :key="route.name">
            <MeridianRouteMap :from="ZRH" :to="route.to" :label="route.name" />
            <figcaption>{{ route.name }}</figcaption>
          </figure>
        </div>
      </div>
    </section>

    <section id="mv-boarding-barcode" class="mv-gal-sec">
      <h3>Boarding pass barcode &amp; strip</h3>
      <p>Deterministic Aztec-inspired SVG matrix for airport gate and bag-drop scanning.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-pass-demo">
          <div class="mv-pass-top mv-num">
            <strong>ZRH → LHR</strong>
            <span>MR 412 · Gate E24 · Seat 6A</span>
          </div>
          <div class="mv-pass-code">
            <MeridianBarcode seed="MR412-ZRHLHR-6A-MR4C8L" :size="136" />
          </div>
        </div>
      </div>
    </section>

    <section id="mv-section-slots" class="mv-gal-sec">
      <h3>Section loading &amp; error slots</h3>
      <p>Isolated local controls previewing shimmer, error, and empty section states.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-slot-controls">
          <MeridianButton
            v-for="s in (['ready', 'loading', 'load-error', 'empty'] as const)"
            :key="s"
            size="sm"
            :variant="slotState === s ? 'ink' : 'outline'"
            @click="slotState = s"
          >
            {{ s }}
          </MeridianButton>
        </div>
        <MeridianSectionSlot :state="slotState" @retry="slotState = 'ready'">
          <div class="mv-ready-card">MR 412 · Zurich to London Heathrow · On time</div>
        </MeridianSectionSlot>
      </div>
    </section>
  </div>
</template>

<style scoped>
.mv-logo-demo {
  display: flex;
  align-items: center;
  gap: var(--app-space-32);
  padding: var(--app-space-24);
  color: var(--app-color-text);
}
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
  display: grid;
  gap: var(--app-space-12);
  padding: var(--app-space-20);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface-page);
}
.mv-art-sky-demo {
  max-width: 420px;
  padding: var(--app-space-16);
  border-radius: var(--app-radius-card);
  background: linear-gradient(160deg, var(--app-color-surface-immersive), var(--app-color-surface-immersive-raised));
}
.mv-art-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-space-12);
}
.mv-art-card {
  display: grid;
  gap: var(--app-space-8);
  padding: var(--app-card-padding);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
}
.mv-art-card--wide {
  min-width: 220px;
}
.mv-art-lbl {
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
}
.mv-seat-demo-wrap {
  max-width: 360px;
}
.mv-route-demo {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 353px));
  gap: 20px;
  padding: 20px;
}
.mv-route-demo figure {
  display: grid;
  gap: 8px;
  margin: 0;
}
.mv-route-demo figcaption {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-pass-demo {
  max-width: 320px;
  display: grid;
  justify-items: center;
  gap: var(--app-space-16);
  padding: var(--app-space-20);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
}
.mv-pass-top {
  display: grid;
  gap: var(--app-space-4);
  text-align: center;
}
.mv-pass-top strong {
  font: var(--app-font-title-2);
}
.mv-pass-top span {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-slot-controls {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-space-8);
}
.mv-ready-card {
  padding: var(--app-card-padding);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
  font: var(--app-font-body-strong);
}
</style>
