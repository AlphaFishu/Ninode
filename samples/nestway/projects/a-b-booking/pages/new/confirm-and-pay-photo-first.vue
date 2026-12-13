<!-- Variation B (photo first) of samples/nestway/app/pages/ConfirmPayPage.vue: its own page in project "a-b-booking", so both variations live side by side. Import Master models; never copy them. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useStudioContext } from "../../../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../../../src/platform/app/types";
import type { NestwayData, NestwayTrip } from "../../../../app/data/types";
import { nestwaySession } from "../../../../app/data/session";
import { NestwayButton, NestwayIcon } from "../../../../design-system/components";

defineOptions({ name: "NestwayConfirmPayPage" });

const props = defineProps<{ data: NestwayData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<NestwayData>();

// A failed Pay is said where the eye is, as an error toast over the bottom of the screen; the page
// stays as it was so another way to pay is one tap away (owner, 2026-12-12).
const fail = (message: string) => studio.showToast(message, "error");
const submitting = ref(false);

const listing = computed(
  () =>
    props.data.listings.find((item) => item.id === nestwaySession.selectedListingId) ??
    props.data.listings[0],
);

const nights = computed(() => props.data.search.nights);
const guests = computed(() => props.data.search.guests);
const subtotal = computed(() => listing.value.priceNight * nights.value);
const creditApplied = computed(() =>
  Math.min(props.data.guest.travelCredit, Math.floor(subtotal.value * 0.4)),
);
const totalUsd = computed(
  () => subtotal.value + listing.value.cleaningFee + listing.value.serviceFee - creditApplied.value,
);

/**
 * Design B (photo-first): the stay stays in view. Its photograph is a tall band on top with the
 * place, dates, guests and the total over it, and the back button floats on it. The status bar
 * is white over the photograph and goes dark once the form slides under it.
 */
/** Over the photograph the status bar is white; a full-page state (loading, offline, error) is white. */
const onPhoto = computed(() => {
  const scene = studio.pageScene.value;
  return scene === "ready" || scene.endsWith("-sheet");
});
const root = ref<HTMLElement | null>(null);
const bandPassed = ref(false);
watch(
  [onPhoto, bandPassed],
  () => studio.setPageChrome({ scrollUnderStatus: true, light: onPhoto.value && !bandPassed.value }),
  { immediate: true },
);
let viewport: HTMLElement | null = null;
function onViewportScroll() {
  const band = root.value?.querySelector<HTMLElement>(".pf-band");
  if (!viewport || !band) return;
  const safeTop = parseFloat(getComputedStyle(viewport).paddingTop) || 0;
  const passed = viewport.scrollTop >= band.offsetHeight - safeTop * 2;
  if (passed !== bandPassed.value) {
    bandPassed.value = passed;
  }
}
onMounted(() => {
  viewport = root.value?.closest<HTMLElement>("[data-scroll-viewport]") ?? null;
  viewport?.addEventListener("scroll", onViewportScroll, { passive: true });
});
onBeforeUnmount(() => {
  viewport?.removeEventListener("scroll", onViewportScroll);
  studio.setPageChrome(null);
});

const payLabel = computed(() =>
  studio.os.platform.value === "android" ? "Google Pay" : "Apple Pay",
);

function setPayMethod(method: "apple-pay" | "card-4242") {
  studio.editPreviewData((cur) => {
    cur.interactions.paymentMethod = method;
  });
}

function adjustNights(delta: number) {
  studio.editPreviewData((cur) => {
    cur.search.nights = Math.max(1, Math.min(14, cur.search.nights + delta));
  });
}

function adjustGuests(delta: number) {
  studio.editPreviewData((cur) => {
    cur.search.guests = Math.max(1, Math.min(listing.value.maxGuests, cur.search.guests + delta));
  });
}

async function confirmAndPay() {
  if (submitting.value) return;

  if (studio.os.isOffline.value) {
    fail("You're offline. Reconnect to Wi-Fi or cellular to complete booking.");
    return;
  }

  submitting.value = true;
  const code = `HM${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const captured = {
    listingId: listing.value.id,
    title: listing.value.title,
    location: listing.value.location,
    image: listing.value.image,
    hostName: listing.value.hostName,
    dates: listing.value.dates,
    guests: guests.value,
    nights: nights.value,
    totalUsd: totalUsd.value,
    creditUsed: creditApplied.value,
    code,
  };

  const result = await studio.runOperation<typeof captured, NestwayTrip>({
    scope: "booking",
    capture: () => captured,
    canApply(_cur, input) {
      if (input.guests > listing.value.maxGuests) {
        return `This home accommodates up to ${listing.value.maxGuests} guests.`;
      }
      return true;
    },
    apply(cur, input) {
      const trip: NestwayTrip = {
        id: `trip-${Date.now()}`,
        listingId: input.listingId,
        title: input.title,
        location: input.location,
        image: input.image,
        hostName: input.hostName,
        dates: input.dates,
        guests: input.guests,
        nights: input.nights,
        totalUsd: input.totalUsd,
        confirmationCode: input.code,
        status: "confirmed",
      };
      cur.trips.unshift(trip);
      if (input.creditUsed > 0) {
        cur.guest.travelCredit = Math.max(0, cur.guest.travelCredit - input.creditUsed);
      }
      if (!cur.threads.some((t) => t.listingId === input.listingId)) {
        cur.threads.unshift({
          id: `thr-${Date.now()}`,
          listingId: input.listingId,
          hostName: input.hostName,
          listingTitle: input.title,
          image: input.image,
          statusLabel: `Confirmed · ${input.dates}`,
          unread: true,
          messages: [
            {
              id: `m-${Date.now()}`,
              from: "host",
              text: `Thanks for booking ${input.location}! Self check-in instructions will arrive 24 hours before arrival.`,
              time: "Just now",
            },
          ],
        });
      }
      return trip;
    },
    pending(cur, input) {
      const opId = `pending-nw-${Date.now()}`;
      const trip: NestwayTrip = {
        id: `trip-pending-${Date.now()}`,
        listingId: input.listingId,
        title: input.title,
        location: input.location,
        image: input.image,
        hostName: input.hostName,
        dates: input.dates,
        guests: input.guests,
        nights: input.nights,
        totalUsd: input.totalUsd,
        confirmationCode: input.code,
        status: "pending",
        pendingOpId: opId,
      };
      cur.trips.unshift(trip);
      return {
        id: opId,
        scope: "booking",
        label: `Request to book ${input.location}`,
      };
    },
  });

  submitting.value = false;
  if (result.status === "cancelled") return;

  if (result.status === "applied" && result.result) {
    nestwaySession.lastBooking = {
      status: "confirmed",
      tripId: result.result.id,
      listingId: captured.listingId,
      title: captured.title,
      location: captured.location,
      dates: captured.dates,
      guests: captured.guests,
      totalUsd: captured.totalUsd,
      confirmationCode: captured.code,
      message: "Your reservation is confirmed!",
    };
    // The confirmation's push is Reservation confirmed's arrival (Master's arrivals.ts).
    emit("action", { id: "booking-done" });
    return;
  }

  if (result.status === "pending") {
    nestwaySession.lastBooking = {
      status: "pending",
      listingId: captured.listingId,
      title: captured.title,
      location: captured.location,
      dates: captured.dates,
      guests: captured.guests,
      totalUsd: captured.totalUsd,
      confirmationCode: captured.code,
      message: `Request sent to ${captured.hostName}. Resolve host approval in Trips.`,
    };
    studio.showToast("Request sent · Awaiting host approval");
    emit("action", { id: "open-trips" });
    return;
  }

  if (result.status === "blocked") {
    fail(result.reason ?? "Could not complete this booking.");
    return;
  }

  fail(
    result.outcome === "network-error"
      ? "Payment timed out before authorization. No charge was made — please try again."
      : "These dates were just booked or your card was declined. Try another payment method or stay.",
  );
}
</script>

<template>
  <div ref="root" class="nw-pay pf-pay">
    <span class="pf-cap" :class="{ 'pf-cap--on': bandPassed }" aria-hidden="true" />
    <!-- B: the stay's photograph leads, with the trip and the total on it -->
    <section class="pf-band">
      <img :src="listing.image" :alt="listing.title" />
      <span class="pf-band-shade" aria-hidden="true" />
      <button type="button" class="pf-back" aria-label="Back" @click="studio.back()">
        <NestwayIcon role="nav-back" :size="18" :stroke-width="2.2" />
      </button>
      <div class="pf-band-info">
        <span class="pf-band-kicker">Confirm and pay</span>
        <strong class="pf-band-place">{{ listing.location }}</strong>
        <span class="pf-band-trip nw-num">
          {{ listing.dates }} · {{ nights }} nights · {{ guests }} {{ guests === 1 ? "guest" : "guests" }}
        </span>
        <span class="pf-band-total nw-num">
          <strong>${{ totalUsd.toLocaleString() }}</strong> total
        </span>
      </div>
    </section>

    <!-- Your Trip -->
    <section class="nw-psec">
      <h2>Your trip</h2>
      <div class="nw-prow">
        <div>
          <strong>Dates</strong>
          <small>{{ listing.dates }} ({{ nights }} nights)</small>
        </div>
        <div class="nw-mini-step">
          <button type="button" :disabled="nights <= 1" @click="adjustNights(-1)">−</button>
          <span class="nw-num">{{ nights }}n</span>
          <button type="button" :disabled="nights >= 14" @click="adjustNights(1)">+</button>
        </div>
      </div>

      <div class="nw-prow">
        <div>
          <strong>Guests</strong>
          <small>{{ guests }} {{ guests === 1 ? "guest" : "guests" }}</small>
        </div>
        <div class="nw-mini-step">
          <button type="button" :disabled="guests <= 1" @click="adjustGuests(-1)">−</button>
          <span class="nw-num">{{ guests }}</span>
          <button type="button" :disabled="guests >= listing.maxGuests" @click="adjustGuests(1)">+</button>
        </div>
      </div>
    </section>

    <!-- Price Details -->
    <section class="nw-psec">
      <h2>Price details</h2>
      <div class="nw-line nw-num">
        <span>${{ listing.priceNight }} × {{ nights }} nights</span>
        <span>${{ subtotal.toLocaleString() }}</span>
      </div>
      <div class="nw-line nw-num">
        <span>Cleaning fee</span>
        <span>${{ listing.cleaningFee }}</span>
      </div>
      <div class="nw-line nw-num">
        <span>Farnest service fee</span>
        <span>${{ listing.serviceFee }}</span>
      </div>
      <div v-if="creditApplied > 0" class="nw-line nw-line--pos nw-num">
        <span>Travel credit</span>
        <span>−${{ creditApplied }}</span>
      </div>
      <div class="nw-line nw-line--total nw-num">
        <strong>Total (USD)</strong>
        <strong>${{ totalUsd.toLocaleString() }}</strong>
      </div>
    </section>

    <!-- Pay With -->
    <section class="nw-psec">
      <h2>Pay with</h2>
      <div class="nw-pay-opts">
        <button
          type="button"
          class="nw-pay-opt"
          :class="{ 'nw-pay-opt--on': data.interactions.paymentMethod === 'apple-pay' }"
          @click="setPayMethod('apple-pay')"
        >
          <NestwayIcon role="card" :size="18" />
          <span>{{ payLabel }}</span>
          <NestwayIcon v-if="data.interactions.paymentMethod === 'apple-pay'" role="check" :size="16" />
        </button>
        <button
          type="button"
          class="nw-pay-opt"
          :class="{ 'nw-pay-opt--on': data.interactions.paymentMethod === 'card-4242' }"
          @click="setPayMethod('card-4242')"
        >
          <NestwayIcon role="card" :size="18" />
          <span>Visa •••• 4242</span>
          <NestwayIcon v-if="data.interactions.paymentMethod === 'card-4242'" role="check" :size="16" />
        </button>
      </div>
    </section>

    <!-- Cancellation Policy -->
    <section class="nw-psec">
      <h2>Cancellation policy</h2>
      <p class="nw-policy">{{ listing.cancellation }}. After that, cancel before check-in for a partial refund.</p>
    </section>


    <div class="nw-pay-cta">
      <NestwayButton variant="primary" block :loading="submitting" @click="void confirmAndPay()">
        {{ submitting ? "Confirming..." : `Confirm and pay · $${totalUsd.toLocaleString()}` }}
      </NestwayButton>
    </div>
  </div>
</template>

<style scoped>
/* ---- Design B: photo-first ---- */
.nw-pay.pf-pay {
  padding-top: 0;
}
.pf-band {
  position: relative;
  height: 360px;
  margin: calc(var(--app-safe-top) * -1) calc(var(--app-screen-margin) * -1) 0;
  overflow: hidden;
  background: var(--app-color-surface-sunken);
}
.pf-band img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.pf-band-shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to bottom, var(--app-color-overlay) 0%, transparent 30%),
    linear-gradient(to top, var(--app-color-overlay) 0%, transparent 60%),
    linear-gradient(to top, var(--app-color-overlay) 0%, transparent 35%);
}
.pf-back {
  position: absolute;
  top: calc(var(--app-safe-top) + var(--app-space-8));
  left: var(--app-screen-margin);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-sm);
  height: var(--app-size-control-sm);
  border: 0;
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface-frosted);
  color: var(--app-color-text);
  box-shadow: var(--app-shadow-floating);
}
.pf-band-info {
  position: absolute;
  inset: auto 0 0;
  display: grid;
  justify-items: start;
  gap: var(--app-space-4);
  padding: 0 var(--app-screen-margin) var(--app-space-20);
  color: var(--app-color-text-inverse);
}
.pf-band-kicker {
  font: var(--app-font-caption);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--app-color-text-inverse);
}
.pf-band-place {
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
  color: var(--app-color-text-inverse);
}
.pf-band-trip {
  font: var(--app-font-subhead);
  color: var(--app-color-text-inverse);
}
.pf-band-total {
  margin-top: var(--app-space-4);
  font: var(--app-font-subhead);
  color: var(--app-color-text-inverse);
}
.pf-band-total strong {
  font: var(--app-font-title-1);
  color: var(--app-color-text-inverse);
}
/* Once the form slides under the status bar, the bar sits on white. */
.pf-cap {
  position: sticky;
  top: calc(var(--app-safe-top) * -1);
  z-index: 3;
  /* One pixel past the status bar so no seam shows at the phone's fractional zoom. */
  height: calc(var(--app-safe-top) + 1px);
  margin: calc(var(--app-safe-top) * -1) calc(var(--app-screen-margin) * -1) 0;
  pointer-events: none;
}
.pf-cap--on {
  background: var(--app-color-surface);
}
.pf-cap + .pf-band {
  margin-top: calc((var(--app-safe-top) + 1px) * -1);
}
.nw-pay {
  display: grid;
  padding: var(--app-space-16) var(--app-screen-margin) var(--app-space-32);
}
.nw-summary {
  display: flex;
  gap: var(--app-group-gap);
  padding-bottom: var(--app-space-16);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.nw-summary img {
  width: 84px;
  height: 84px;
  border-radius: var(--app-radius-xs);
  object-fit: cover;
  flex: none;
}
.nw-sum-copy {
  display: grid;
  align-content: center;
  gap: var(--app-space-4);
  min-width: 0;
}
.nw-sum-loc {
  font: var(--app-font-caption);
  color: var(--app-color-text-brand);
  font-weight: 600;
}
.nw-sum-copy strong {
  font: var(--app-font-subhead);
  font-weight: 600;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.nw-sum-rate {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.nw-psec {
  display: grid;
  gap: var(--app-space-12);
  padding: var(--app-space-16) 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.nw-psec h2 {
  font: var(--app-font-title-3);
}
.nw-prow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-group-gap);
}
.nw-prow strong {
  display: block;
  font: var(--app-font-subhead);
  font-weight: 600;
}
.nw-prow small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-mini-step {
  display: inline-flex;
  align-items: center;
  gap: var(--app-inline-gap);
}
.nw-mini-step button {
  width: var(--app-space-32);
  height: var(--app-space-32);
  border: 1px solid var(--app-color-border-strong);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface);
  font: var(--app-font-label);
}
.nw-line {
  display: flex;
  justify-content: space-between;
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.nw-line--pos {
  color: var(--app-color-text-success);
  font-weight: 500;
}
.nw-line--total {
  padding-top: var(--app-space-12);
  margin-top: var(--app-space-4);
  border-top: 1px solid var(--app-color-border-subtle);
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-pay-opts {
  display: grid;
  gap: var(--app-inline-gap);
}
.nw-pay-opt {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  padding: var(--app-space-12) var(--app-space-16);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
  font: var(--app-font-subhead);
  font-weight: 500;
}
.nw-pay-opt span {
  flex: 1;
  text-align: left;
}
.nw-pay-opt--on {
  border-color: var(--app-color-border-brand);
  background: var(--app-color-background-brand-subtle);
  color: var(--app-color-text-on-brand-subtle);
}
.nw-policy {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
.nw-pay-cta {
  padding-top: var(--app-space-20);
}
</style>
