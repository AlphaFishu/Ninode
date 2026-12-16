<script setup lang="ts">
import { ref, watch } from "vue";
import FarnestButton from "../components/FarnestButton.vue";
import FarnestInput from "../components/FarnestInput.vue";
import FarnestBadge from "../components/FarnestBadge.vue";
import FarnestIcon from "../components/FarnestIcon.vue";

defineOptions({ name: "FarnestControlsGallery" });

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
      <div class="ag-surface app-ui" data-ds="farnest-ui">
        <div class="ag-row">
          <FarnestButton variant="primary">Reserve stay</FarnestButton>
          <FarnestButton variant="ink">
            <FarnestIcon role="nav-search" :size="16" :stroke-width="2.2" />
            Search
          </FarnestButton>
          <FarnestButton variant="outline">Show all amenities</FarnestButton>
          <FarnestButton variant="ghost">Clear all</FarnestButton>
        </div>
        <div class="ag-row" style="margin-top: 14px">
          <FarnestButton
            size="sm"
            variant="primary"
            :loading="loadingDemo"
            @click="loadingDemo = !loadingDemo"
          >
            {{ loadingDemo ? "Confirming…" : "Toggle loading state" }}
          </FarnestButton>
          <FarnestButton size="sm" variant="outline" disabled>Sold out</FarnestButton>
          <FarnestButton size="sm" variant="ink">Show 6 stays</FarnestButton>
        </div>
      </div>
    </section>

    <section id="nw-inputs" class="ag-section">
      <div class="ag-head">
        <h3>Inputs, steppers &amp; toggles</h3>
        <p>Stacked-label inputs with live validation and evergreen focus ring, rounded-square +/- steppers, and Farnest's evergreen price switch.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="farnest-ui">
        <div class="ag-two">
          <FarnestInput
            v-model="destination"
            label="Where"
            placeholder="Search destinations"
            helper="Matches city, region, or property title"
          />
          <FarnestInput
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
                <FarnestIcon role="minus" :size="14" :stroke-width="2.2" />
              </button>
              <span class="nw-num">{{ guests }}</span>
              <button type="button" :disabled="guests >= 8" @click="guests++">
                <FarnestIcon role="plus" :size="14" :stroke-width="2.2" />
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
      <div class="ag-surface app-ui" data-ds="farnest-ui">
        <div class="ag-row">
          <FarnestBadge tone="guest-favorite">Guest pick</FarnestBadge>
          <FarnestBadge tone="brand">Rare find</FarnestBadge>
          <FarnestBadge tone="positive">Confirmed</FarnestBadge>
          <FarnestBadge tone="warning">Awaiting host</FarnestBadge>
          <FarnestBadge tone="danger">Dates unavailable</FarnestBadge>
          <FarnestBadge tone="neutral">Top host</FarnestBadge>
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
