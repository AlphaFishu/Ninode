<script setup lang="ts">
import { ref, watch } from "vue";
import NestwayButton from "../components/NestwayButton.vue";
import NestwayInput from "../components/NestwayInput.vue";
import NestwayBadge from "../components/NestwayBadge.vue";
import NestwayIcon from "../components/NestwayIcon.vue";

defineOptions({ name: "NestwayControlsGallery" });

const props = defineProps<{ resetSignal?: number }>();

const loadingDemo = ref(false);
const destination = ref("Kyoto, Japan");
const nightlyBudget = ref("280");
const guests = ref(2);
const totalPriceOn = ref(true);

watch(
  () => props.resetSignal,
  () => {
    loadingDemo.value = false;
    destination.value = "Kyoto, Japan";
    nightlyBudget.value = "280";
    guests.value = 2;
    totalPriceOn.value = true;
  },
);

const budgetError = () => {
  const num = Number(nightlyBudget.value);
  if (!Number.isFinite(num) || num <= 0) return "Enter a valid nightly budget above $0.";
  if (num > 2000) return "Max nightly filter ceiling is $2,000.";
  return "";
};
</script>

<template>
  <div class="ag-stack">
    <section id="nw-buttons" class="ag-section">
      <div class="ag-head">
        <h3>Buttons &amp; CTAs</h3>
        <p>48 px touch-ready solid Evergreen (#1E4B3E) primary buttons with 14 px architectural corners, charcoal ink secondary CTAs, hairline outlines, and ghost text links.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <div class="ag-row">
          <NestwayButton variant="primary">Reserve stay</NestwayButton>
          <NestwayButton variant="ink">
            <NestwayIcon role="nav-search" :size="16" :stroke-width="2.2" />
            Search
          </NestwayButton>
          <NestwayButton variant="outline">Show all amenities</NestwayButton>
          <NestwayButton variant="ghost">Clear all</NestwayButton>
        </div>
        <div class="ag-row" style="margin-top: 14px">
          <NestwayButton
            size="sm"
            variant="primary"
            :loading="loadingDemo"
            @click="loadingDemo = !loadingDemo"
          >
            {{ loadingDemo ? "Confirming…" : "Toggle loading state" }}
          </NestwayButton>
          <NestwayButton size="sm" variant="outline" disabled>Sold out</NestwayButton>
          <NestwayButton size="sm" variant="ink">Show 6 stays</NestwayButton>
        </div>
      </div>
    </section>

    <section id="nw-inputs" class="ag-section">
      <div class="ag-head">
        <h3>Inputs, steppers &amp; toggles</h3>
        <p>Stacked-label inputs with live validation and evergreen focus ring, rounded-square +/- steppers, and Farnest's evergreen price switch.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <div class="ag-two">
          <NestwayInput
            v-model="destination"
            label="Where"
            placeholder="Search destinations"
            helper="Matches city, region, or property title"
          />
          <NestwayInput
            v-model="nightlyBudget"
            label="Max nightly rate"
            prefix="$"
            type="number"
            helper="USD before taxes"
            :error="budgetError()"
          />
        </div>
        <div class="ag-controls-bar">
          <div class="ag-step-wrap">
            <div>
              <strong>Guests</strong>
              <small>Adults &amp; companions</small>
            </div>
            <div class="ag-stepper">
              <button type="button" :disabled="guests <= 1" @click="guests--">
                <NestwayIcon role="minus" :size="14" :stroke-width="2.2" />
              </button>
              <span class="nw-num">{{ guests }}</span>
              <button type="button" :disabled="guests >= 8" @click="guests++">
                <NestwayIcon role="plus" :size="14" :stroke-width="2.2" />
              </button>
            </div>
          </div>

          <button
            type="button"
            class="ag-switch-row"
            :aria-pressed="totalPriceOn"
            @click="totalPriceOn = !totalPriceOn"
          >
            <div>
              <strong>Show total for 3 nights</strong>
              <small>Includes cleaning and Farnest fees</small>
            </div>
            <span class="ag-switch" :class="{ 'ag-switch--on': totalPriceOn }">
              <span class="ag-switch-thumb" />
            </span>
          </button>
        </div>
      </div>
    </section>

    <section id="nw-badges" class="ag-section">
      <div class="ag-head">
        <h3>Badges &amp; trust tags</h3>
        <p>Rounded-rectangle Guest pick tags, Top host badges, and reservation status chips.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <div class="ag-row">
          <NestwayBadge tone="guest-favorite">Guest pick</NestwayBadge>
          <NestwayBadge tone="brand">Rare find</NestwayBadge>
          <NestwayBadge tone="positive">Confirmed</NestwayBadge>
          <NestwayBadge tone="warning">Awaiting host</NestwayBadge>
          <NestwayBadge tone="danger">Dates unavailable</NestwayBadge>
          <NestwayBadge tone="neutral">Top host</NestwayBadge>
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
.ag-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.ag-two {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}
.ag-controls-bar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #E6ECE9;
}
.ag-step-wrap,
.ag-switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface-sunken);
  text-align: left;
}
.ag-step-wrap strong,
.ag-switch-row strong {
  display: block;
  font-size: 14px;
}
.ag-step-wrap small,
.ag-switch-row small {
  font-size: 12px;
  color: var(--app-color-text-tertiary);
}
.ag-stepper {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.ag-stepper button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: 1px solid var(--app-color-border-strong);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface);
}
.ag-stepper span {
  min-width: 18px;
  text-align: center;
  font-weight: 600;
}
.ag-switch {
  flex: none;
  display: inline-flex;
  align-items: center;
  width: 44px;
  height: 24px;
  padding: 2px;
  border-radius: 999px;
  background: var(--app-color-background-neutral-strong);
  transition: background-color 140ms ease;
}
.ag-switch--on {
  background: var(--app-color-background-brand);
}
.ag-switch-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--app-color-surface);
  transition: transform 140ms ease;
}
.ag-switch--on .ag-switch-thumb {
  transform: translateX(20px);
}
</style>
