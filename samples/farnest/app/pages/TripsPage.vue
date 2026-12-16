<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { FarnestData } from "../data/types";
import {
  FarnestButton,
  FarnestIcon,
  FarnestSectionSlot,
} from "../../design-system/components";

defineOptions({ name: "FarnestTripsPage" });

const props = defineProps<{ data: FarnestData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<FarnestData>();

const upcoming = computed(() =>
  props.data.trips.filter((t) => t.status === "confirmed" || t.status === "pending"),
);
const past = computed(() =>
  props.data.trips.filter((t) => t.status === "past" || t.status === "cancelled"),
);
</script>

<template>
  <div class="nw-page">
    <header class="nw-page-head">
      <h1>Trips</h1>
      <span v-if="data.trips.length" class="nw-head-count nw-num">
        {{ upcoming.length }} upcoming · {{ past.length }} past
      </span>
    </header>

    <FarnestSectionSlot
      :state="studio.sectionScenes.value['trips-list'] ?? 'ready'"
      empty-title="No trips booked...yet!"
      empty-message="Time to dust off your bags and start planning your next architectural escape."
      @retry="studio.setSectionScene('trips-list', 'ready')"
    >
      <section v-if="upcoming.length" class="nw-trip-sec">
        <h2>Upcoming reservations</h2>
        <article v-for="trip in upcoming" :key="trip.id" class="nw-trip-card">
          <div class="nw-trip-media">
            <img :src="trip.image" :alt="trip.title" loading="lazy" />
            <span class="nw-trip-status" :class="`nw-trip-status--${trip.status}`">
              {{ trip.status === "pending" ? "Awaiting host" : "Confirmed" }}
            </span>
          </div>
          <div class="nw-trip-body">
            <strong>{{ trip.location }}</strong>
            <span class="nw-trip-title">{{ trip.title }}</span>
            <div class="nw-trip-meta nw-num">
              <span>{{ trip.dates }}</span>
              <span>·</span>
              <span>{{ trip.nights }} nights</span>
              <span>·</span>
              <span>{{ trip.guests }} guests</span>
              <span>·</span>
              <span>${{ trip.totalUsd.toLocaleString() }}</span>
            </div>
            <p v-if="trip.checkInNote" class="nw-trip-checkin">
              <FarnestIcon role="key" :size="14" />
              <span>{{ trip.checkInNote }}</span>
            </p>
            <div class="nw-trip-code">
              <span>Hosted by {{ trip.hostName }}</span>
              <code class="nw-num">{{ trip.confirmationCode }}</code>
            </div>
            <div class="nw-trip-actions">
              <FarnestButton
                size="sm"
                variant="outline"
                @click="emit('action', { id: 'open-messages', payload: { listingId: trip.listingId } })"
              >
                <FarnestIcon role="tab-messages" :size="14" />
                Message host
              </FarnestButton>
              <FarnestButton
                size="sm"
                variant="ghost"
                @click="emit('action', { id: 'open-listing', payload: { listingId: trip.listingId } })"
              >
                View stay
              </FarnestButton>
            </div>
          </div>
        </article>
      </section>

      <div v-else class="nw-trip-empty">
        <strong>No trips booked...yet!</strong>
        <p>Time to dust off your bags and start planning your next architectural escape.</p>
        <FarnestButton variant="outline" size="sm" @click="emit('action', { id: 'open-explore' })">
          Start searching
        </FarnestButton>
      </div>

      <section v-if="past.length" class="nw-trip-sec nw-trip-sec--past">
        <div class="nw-past-head">
          <h2>Where you've been</h2>
          <span class="nw-past-count nw-num">{{ past.length }} stays</span>
        </div>
        <div class="nw-past-list">
          <button
            v-for="trip in past"
            :key="trip.id"
            type="button"
            class="nw-past-row"
            @click="emit('action', { id: 'open-listing', payload: { listingId: trip.listingId } })"
          >
            <img :src="trip.image" :alt="trip.title" loading="lazy" />
            <div class="nw-past-copy">
              <strong>{{ trip.location }}</strong>
              <span class="nw-past-title">{{ trip.title }}</span>
              <small class="nw-num">
                Hosted by {{ trip.hostName }} · {{ trip.dates }} · {{ trip.nights }}n ·
                {{ trip.status === "cancelled" ? "Declined" : "Completed" }}
              </small>
            </div>
            <FarnestIcon role="disclosure" :size="15" />
          </button>
        </div>
      </section>
    </FarnestSectionSlot>
  </div>
</template>

<style scoped>
.nw-page {
  display: grid;
  gap: var(--app-space-20);
  padding: 0 var(--app-screen-margin) var(--app-space-32);
}
.nw-page-head {
  position: sticky;
  top: 0;
  z-index: 15;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--app-inline-gap);
  margin: 0 calc(var(--app-screen-margin) * -1);
  padding: calc(var(--app-space-16) - var(--app-header-collapse, 0) * var(--app-space-8))
    var(--app-screen-margin)
    calc(var(--app-space-12) - var(--app-header-collapse, 0) * var(--app-space-4));
  background: var(--app-color-surface);
}
.nw-page-head::after {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 1px;
  background: var(--app-color-border-subtle);
  opacity: var(--app-header-collapse, 0);
  pointer-events: none;
}
.nw-page-head h1 {
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
  transform-origin: left center;
  transform: scale(calc(1 - var(--app-header-collapse, 0) * 0.28));
  will-change: transform;
}
.nw-head-count {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-trip-sec {
  display: grid;
  gap: var(--app-space-16);
}
.nw-trip-sec h2 {
  font: var(--app-font-title-3);
}
.nw-trip-card {
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  overflow: hidden;
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-raised);
}
.nw-trip-media {
  position: relative;
  height: 158px;
}
.nw-trip-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.nw-trip-status {
  position: absolute;
  top: var(--app-space-12);
  left: var(--app-space-12);
  padding: var(--app-space-4) var(--app-space-12);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface-frosted);
  color: var(--app-color-text-on-brand-subtle);
  font: var(--app-font-caption);
  font-weight: 600;
  box-shadow: var(--app-shadow-floating);
}
.nw-trip-status--pending {
  background: var(--app-color-background-warning-subtle);
  color: var(--app-color-text-warning);
}
.nw-trip-body {
  display: grid;
  gap: var(--app-space-8);
  padding: var(--app-card-padding);
}
.nw-trip-body strong {
  font: var(--app-font-title-3);
}
.nw-trip-title {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.nw-trip-meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-space-4);
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-trip-checkin {
  display: flex;
  align-items: center;
  gap: var(--app-inline-gap);
  padding: var(--app-space-8) var(--app-space-12);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-background-brand-subtle);
  color: var(--app-color-text-on-brand-subtle);
  font: var(--app-font-caption);
}
.nw-trip-code {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: var(--app-space-8);
  margin-top: var(--app-space-2);
  border-top: 1px solid var(--app-color-border-subtle);
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-trip-code code {
  padding: var(--app-space-2) var(--app-space-8);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text);
  font-family: var(--app-family-mono);
  font-weight: 600;
}
.nw-trip-actions {
  display: flex;
  align-items: center;
  gap: var(--app-inline-gap);
  margin-top: var(--app-space-4);
}
.nw-trip-empty {
  display: grid;
  justify-items: start;
  gap: var(--app-space-12);
  padding: var(--app-space-20) 0;
  border-top: 1px solid var(--app-color-border-subtle);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.nw-trip-empty strong {
  font: var(--app-font-title-3);
}
.nw-trip-empty p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
.nw-trip-sec--past {
  padding-top: var(--app-space-8);
}
.nw-past-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--app-inline-gap);
}
.nw-past-count {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-past-list {
  display: grid;
}
.nw-past-row {
  display: flex;
  align-items: center;
  gap: var(--app-group-gap);
  padding: var(--app-space-12) 0;
  border: 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: transparent;
  color: var(--app-color-text-tertiary);
  text-align: left;
}
.nw-past-row:last-child {
  border-bottom: 0;
}
.nw-past-row img {
  width: 60px;
  height: 60px;
  border-radius: var(--app-radius-xs);
  object-fit: cover;
  flex: none;
}
.nw-past-copy {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: var(--app-space-2);
}
.nw-past-copy strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-past-title {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-past-copy small {
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
}
</style>
