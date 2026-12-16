<script setup lang="ts">
import { computed } from "vue";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { FarnestData } from "../data/types";
import { farnestSession } from "../data/session";
import { FarnestButton, FarnestIcon } from "../../design-system/components";

defineOptions({ name: "FarnestBookingConfirmedPage" });

const props = defineProps<{ data: FarnestData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();

const booking = computed(() => {
  if (farnestSession.lastBooking) return farnestSession.lastBooking;
  const fallback = props.data.trips[0];
  return {
    status: "confirmed" as const,
    listingId: fallback?.listingId ?? "kyoto-machiya",
    title: fallback?.title ?? "Restored Cedar Machiya",
    location: fallback?.location ?? "Higashiyama, Kyoto",
    dates: fallback?.dates ?? "May 14 – 17",
    guests: fallback?.guests ?? 2,
    totalUsd: fallback?.totalUsd ?? 792,
    confirmationCode: fallback?.confirmationCode ?? "HM4T2P9X",
    message: "Your reservation is confirmed!",
  };
});

const heroImg = computed(
  () =>
    props.data.listings.find((l) => l.id === booking.value.listingId)?.image ??
    "/assets/products/farnest/kyoto-machiya.webp",
);
</script>

<template>
  <div class="nw-done">
    <div class="nw-done-badge">
      <FarnestIcon role="check" :size="24" :stroke-width="2.4" />
    </div>
    <h1>You're going to {{ booking.location.split(",")[0] }}!</h1>
    <p class="nw-done-sub">
      Reservation confirmed · Code <strong class="nw-num">{{ booking.confirmationCode }}</strong>
    </p>

    <div class="nw-done-card">
      <img :src="heroImg" :alt="booking.title" />
      <div class="nw-done-body">
        <strong>{{ booking.title }}</strong>
        <span>{{ booking.location }}</span>
        <div class="nw-done-meta nw-num">
          <span>{{ booking.dates }}</span>
          <span>·</span>
          <span>{{ booking.guests }} guests</span>
          <span>·</span>
          <b>${{ booking.totalUsd.toLocaleString() }} paid</b>
        </div>
      </div>
    </div>

    <div class="nw-done-actions">
      <FarnestButton variant="primary" block @click="emit('action', { id: 'open-trips' })">
        View in Trips
      </FarnestButton>
      <FarnestButton
        variant="outline"
        block
        @click="emit('action', { id: 'open-messages', payload: { listingId: booking.listingId } })"
      >
        Message host
      </FarnestButton>
    </div>
  </div>
</template>

<style scoped>
.nw-done {
  display: grid;
  justify-items: center;
  gap: var(--app-space-16);
  padding: var(--app-space-24) var(--app-screen-margin) var(--app-space-32);
  text-align: center;
}
.nw-done-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-lg);
  height: var(--app-size-control-lg);
  border-radius: var(--app-radius-card);
  background: var(--app-color-background-success-subtle);
  color: var(--app-color-text-success);
}
.nw-done h1 {
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
}
.nw-done-sub {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
.nw-done-card {
  width: 100%;
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  overflow: hidden;
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-raised);
  text-align: left;
  margin-top: var(--app-space-8);
}
.nw-done-card img {
  width: 100%;
  height: 170px;
  object-fit: cover;
  display: block;
}
.nw-done-body {
  display: grid;
  gap: var(--app-space-4);
  padding: var(--app-card-padding);
}
.nw-done-body strong {
  font: var(--app-font-body-strong);
}
.nw-done-body span {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-done-meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-space-8);
  margin-top: var(--app-space-4);
  font: var(--app-font-caption);
}
.nw-done-actions {
  display: grid;
  gap: var(--app-space-12);
  width: 100%;
  margin-top: var(--app-space-8);
}
</style>
