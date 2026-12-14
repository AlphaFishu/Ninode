<!-- Forked from samples/nestway/app/pages/ListingDetailPage.vue (Master 1.0.0). Replaces route "listing-detail" only while project "a-b-booking" is active. Import Master models; never copy them. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useStudioContext } from "../../../../../../src/platform/app/context";
import { AppBottomBar } from "../../../../../../src/platform/app/AppBottomBar";
import type { ScreenAction } from "../../../../../../src/platform/app/types";
import type { NestwayData } from "../../../../app/data/types";
import { nestwaySession } from "../../../../app/data/session";
import {
  NestwayButton,
  NestwayIcon,
} from "../../../../design-system/components";

defineOptions({ name: "NestwayListingDetailPage" });

const props = defineProps<{ data: NestwayData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<NestwayData>();
// Variation A opens on white, not a photograph: dark status-bar text.
studio.setPageChrome({ light: false });
onBeforeUnmount(() => studio.setPageChrome(null));

const listing = computed(
  () =>
    props.data.listings.find(
      (item) => item.id === nestwaySession.selectedListingId,
    ) ?? props.data.listings[0],
);

const photos = computed(() =>
  listing.value.images && listing.value.images.length > 0
    ? listing.value.images
    : [{ src: listing.value.image, caption: listing.value.title }],
);

const aboutExpanded = ref(false);
const showAllAmenities = ref(false);

watch(
  () => listing.value.id,
  () => {
    aboutExpanded.value = false;
    showAllAmenities.value = false;
  },
);

/**
 * Design B (total price first): the Reserve bar shows the total for the stay, the same figure
 * Confirm and pay charges, and "Price details" opens the same lines Confirm and pay lists. With
 * no dates there is no total, so the bar shows the nightly rate, as on Master.
 */
const showTotal = computed(() => !nestwaySession.anyDates);
const nights = computed(() => props.data.search.nights);
const subtotal = computed(() => listing.value.priceNight * nights.value);
const stayTotal = computed(() => subtotal.value + listing.value.cleaningFee + listing.value.serviceFee);
/** Same rule as Confirm and pay: credit covers up to 40% of the nights. */
const creditAtCheckout = computed(() =>
  Math.min(props.data.guest.travelCredit, Math.floor(subtotal.value * 0.4)),
);

const money = (n: number) => `$${n.toLocaleString()}`;
const totalOf = (item: NestwayData["listings"][number]) =>
  item.priceNight * nights.value + item.cleaningFee + item.serviceFee;
/** The three stays closest in total for the same dates, with the difference to this one. */
const compared = computed(() =>
  props.data.listings
    .filter((item) => item.id !== listing.value.id)
    .map((item) => ({
      id: item.id,
      location: item.location,
      image: item.image,
      total: totalOf(item),
      diff: totalOf(item) - stayTotal.value,
    }))
    .sort((a, b) => Math.abs(a.diff) - Math.abs(b.diff))
    .slice(0, 3),
);
function openOther(id: string) {
  nestwaySession.selectedListingId = id;
  document.querySelector("[data-scroll-viewport]")?.scrollTo({ top: 0 });
}

const isSaved = computed(() => props.data.savedIds.includes(listing.value.id));

const visibleAmenities = computed(() =>
  showAllAmenities.value
    ? listing.value.amenities
    : listing.value.amenities.slice(0, 5),
);

function toggleSave() {
  const id = listing.value.id;
  studio.editPreviewData((cur) => {
    const idx = cur.savedIds.indexOf(id);
    if (idx >= 0) {
      cur.savedIds.splice(idx, 1);
      studio.showToast("Removed from Wishlists");
    } else {
      cur.savedIds.push(id);
      studio.showToast("Saved to Wishlists");
    }
  });
}

function amenityIcon(name: string): string {
  const low = name.toLowerCase();
  if (low.includes("wi-fi") || low.includes("fiber") || low.includes("starlink")) return "wifi";
  if (low.includes("check-in") || low.includes("keypad") || low.includes("lock")) return "key";
  if (low.includes("workspace") || low.includes("desk") || low.includes("monitor")) return "workspace";
  if (low.includes("kitchen") || low.includes("coffee") || low.includes("espresso") || low.includes("tea")) return "kitchen";
  if (low.includes("onsen") || low.includes("spring") || low.includes("bath") || low.includes("tub") || low.includes("pool") || low.includes("shower") || low.includes("rotenburo")) return "cat-onsen";
  if (low.includes("garden") || low.includes("deck") || low.includes("terrace") || low.includes("overlook")) return "cat-cabins";
  if (low.includes("parking") || low.includes("ev") || low.includes("bicycle") || low.includes("bike")) return "location-pin";
  return "sparkles";
}
</script>

<template>
  <div class="nw-detail">
    <!-- Variation A leads with the money: no photo hero; the total for these dates is the first thing read -->
    <div class="tp-topbar">
      <button type="button" class="tp-icon-btn" aria-label="Back" @click="studio.back()">
        <NestwayIcon role="nav-back" :size="18" :stroke-width="2.2" />
      </button>
      <div class="tp-topbar-right">
        <button
          type="button"
          class="tp-icon-btn"
          aria-label="Share"
          @click="studio.showToast('Listing link copied')"
        >
          <NestwayIcon role="share" :size="17" :stroke-width="2" />
        </button>
        <button
          type="button"
          class="tp-icon-btn"
          :class="{ 'tp-icon-btn--saved': isSaved }"
          :aria-label="isSaved ? 'Remove from wishlists' : 'Save to wishlists'"
          @click="toggleSave"
        >
          <NestwayIcon role="heart" :size="17" :stroke-width="2" :filled="isSaved" />
        </button>
      </div>
    </div>

    <div class="nw-detail-body">
      <section class="tp-head">
        <p class="tp-loc">{{ listing.location }}</p>
        <h1>{{ listing.title }}</h1>
        <p class="tp-rate nw-num">
          <NestwayIcon role="star" :size="13" :filled="true" />
          <strong>{{ listing.rating.toFixed(2) }}</strong>
          <span>· {{ listing.reviewsCount }} reviews</span>
          <span v-if="listing.guestFavorite">· Guest pick</span>
        </p>
      </section>

      <!-- The total, with every line that makes it, before anything else -->
      <section v-if="showTotal" class="tp-total nw-num" aria-label="Your total">
        <span class="tp-total-label">Your total · {{ nights }} nights</span>
        <strong class="tp-total-figure">{{ money(stayTotal) }}</strong>
        <span class="tp-total-when">{{ listing.dates }} · {{ data.search.guests }} guests · every fee included</span>
        <div class="tp-total-lines">
          <div class="tp-total-line">
            <span>{{ money(listing.priceNight) }} × {{ nights }} nights</span>
            <span>{{ money(subtotal) }}</span>
          </div>
          <div class="tp-total-line">
            <span>Cleaning fee</span>
            <span>{{ money(listing.cleaningFee) }}</span>
          </div>
          <div class="tp-total-line">
            <span>Farnest service fee</span>
            <span>{{ money(listing.serviceFee) }}</span>
          </div>
          <div v-if="creditAtCheckout > 0" class="tp-total-line tp-total-line--credit">
            <span>Your travel credit, at checkout</span>
            <span>−{{ money(creditAtCheckout) }}</span>
          </div>
        </div>
        <div v-if="creditAtCheckout > 0" class="tp-total-pay">
          <span>You pay</span>
          <strong>{{ money(stayTotal - creditAtCheckout) }}</strong>
        </div>
      </section>
      <section v-else class="tp-total tp-total--nodates nw-num" aria-label="Price">
        <span class="tp-total-label">From</span>
        <strong class="tp-total-figure">{{ money(listing.priceNight) }}<small> / night</small></strong>
        <span class="tp-total-when">Pick dates to see the total with every fee.</span>
      </section>

      <!-- Photos come second, as a strip -->
      <div class="tp-photos" aria-label="Photos">
        <img
          v-for="(photo, idx) in photos"
          :key="photo.src + idx"
          :src="photo.src"
          :alt="photo.caption"
          class="tp-photo"
        />
      </div>

      <section class="nw-dsec tp-facts">
        <span class="nw-dspecs">
          Entire stay · {{ listing.maxGuests }} guests · {{ listing.bedrooms.length }}
          {{ listing.bedrooms.length === 1 ? "bedroom" : "bedrooms" }} ·
          {{ listing.beds }} {{ listing.beds === 1 ? "bed" : "beds" }} ·
          {{ listing.baths }} {{ listing.baths === 1 ? "bath" : "baths" }}
        </span>
      </section>

      <!-- The same dates elsewhere, by total, so the figure above has something to stand against -->
      <section v-if="showTotal && compared.length" class="nw-dsec">
        <h2>Same dates, compared</h2>
        <button
          v-for="other in compared"
          :key="other.id"
          type="button"
          class="tp-cmp nw-num"
          @click="openOther(other.id)"
        >
          <img :src="other.image" :alt="other.location" class="tp-cmp-img" />
          <span class="tp-cmp-copy">
            <strong>{{ other.location }}</strong>
            <small>{{ money(other.total) }} total</small>
          </span>
          <span class="tp-cmp-diff" :class="{ 'tp-cmp-diff--less': other.diff < 0 }">
            {{ money(Math.abs(other.diff)) }} {{ other.diff < 0 ? "less" : "more" }}
          </span>
        </button>
      </section>

      <!-- Host -->
      <section class="nw-dsec">
        <div class="nw-host-row">
          <span class="nw-host-av">{{ listing.hostName.slice(0, 1) }}</span>
          <div class="nw-host-info">
            <strong>Hosted by {{ listing.hostName }}</strong>
            <span>
              {{ listing.superhost ? "Superhost · " : ""
              }}{{ listing.hostYears }} years hosting
            </span>
          </div>
        </div>
        <p v-if="listing.hostBio" class="nw-host-bio">{{ listing.hostBio }}</p>
      </section>

      <!-- Key Highlights (plain icons, no boxed tiles, no marketing filler) -->
      <section class="nw-dsec nw-highlights">
        <div class="nw-hl-row">
          <span class="nw-hl-ico"><NestwayIcon role="key" :size="20" :stroke-width="1.8" /></span>
          <div class="nw-hl-copy">
            <strong>Self check-in</strong>
            <small>{{ listing.houseRules.checkIn }}</small>
          </div>
        </div>
        <div class="nw-hl-row">
          <span class="nw-hl-ico"><NestwayIcon role="calendar" :size="20" :stroke-width="1.8" /></span>
          <div class="nw-hl-copy">
            <strong>{{ listing.cancellation }}</strong>
            <small>Get a full refund if your plans change.</small>
          </div>
        </div>
      </section>

      <!-- About this place -->
      <section class="nw-dsec">
        <p class="nw-about-p">{{ listing.about[0] }}</p>
        <template v-if="aboutExpanded">
          <p v-for="(para, idx) in listing.about.slice(1)" :key="idx" class="nw-about-p">
            {{ para }}
          </p>
          <p class="nw-about-meta">{{ listing.architecturalNote }}</p>
        </template>
        <button
          v-if="listing.about.length > 1 || listing.architecturalNote"
          type="button"
          class="nw-text-link"
          @click="aboutExpanded = !aboutExpanded"
        >
          <span>{{ aboutExpanded ? "Show less" : "Show more" }}</span>
          <NestwayIcon role="disclosure" :size="15" :stroke-width="2" />
        </button>
      </section>

      <!-- Where you'll sleep -->
      <section class="nw-dsec">
        <h2>Where you'll sleep</h2>
        <div class="nw-sleep-rail">
          <article v-for="room in listing.bedrooms" :key="room.name" class="nw-sleep-card">
            <strong>{{ room.name }}</strong>
            <span class="nw-sleep-beds">{{ room.beds }}</span>
            <small>{{ room.detail }}</small>
          </article>
        </div>
      </section>

      <!-- Amenities -->
      <section class="nw-dsec">
        <h2>What this place offers</h2>
        <div class="nw-amenities">
          <div v-for="item in visibleAmenities" :key="item" class="nw-am-row">
            <NestwayIcon :role="amenityIcon(item)" :size="20" :stroke-width="1.7" />
            <span>{{ item }}</span>
          </div>
        </div>
        <button
          v-if="listing.amenities.length > 5"
          type="button"
          class="nw-outline-btn"
          @click="showAllAmenities = !showAllAmenities"
        >
          {{
            showAllAmenities
              ? "Show fewer amenities"
              : `Show all ${listing.amenities.length} amenities`
          }}
        </button>
      </section>

      <!-- Human Guest Reviews (horizontal swipeable cards, no SaaS progress bars) -->
      <section class="nw-dsec">
        <h2 class="nw-rev-heading nw-num">
          <NestwayIcon role="star" :size="16" :filled="true" />
          <span>{{ listing.rating.toFixed(2) }} · {{ listing.reviewsCount }} reviews</span>
        </h2>

        <div class="nw-rev-rail">
          <article v-for="rev in listing.reviews" :key="rev.id" class="nw-rev-card">
            <div class="nw-rev-meta nw-num">
              <span class="nw-stars-sm" aria-hidden="true">★★★★★</span>
              <span>· {{ rev.date }}</span>
            </div>
            <p class="nw-rev-quote">{{ rev.text }}</p>
            <div class="nw-rev-author">
              <span class="nw-rev-av">{{ rev.author.slice(0, 1) }}</span>
              <div>
                <strong>{{ rev.author }}</strong>
                <small>{{ rev.city }}</small>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- Where you'll be -->
      <section class="nw-dsec">
        <h2>Where you'll be</h2>
        <strong class="nw-loc-name">{{ listing.location }}</strong>
        <p class="nw-loc-p">{{ listing.neighborhood }}</p>
      </section>

      <!-- Things to know -->
      <section class="nw-dsec">
        <h2>Things to know</h2>
        <div class="nw-rules-list">
          <div class="nw-rule-row">
            <span>Check-in</span>
            <strong>{{ listing.houseRules.checkIn }}</strong>
          </div>
          <div class="nw-rule-row">
            <span>Check-out</span>
            <strong>{{ listing.houseRules.checkOut }}</strong>
          </div>
          <div class="nw-rule-row">
            <span>Quiet hours</span>
            <strong>{{ listing.houseRules.quietHours }}</strong>
          </div>
        </div>
        <p v-if="listing.houseRules.note" class="nw-rule-note">
          {{ listing.houseRules.note }}
        </p>
      </section>
    </div>

    <!-- One full-width action that names the figure it charges -->
    <AppBottomBar>
      <div class="tp-reserve">
        <NestwayButton
          variant="primary"
          class="tp-reserve-btn"
          @click="
            emit('action', {
              id: 'start-reserve',
              payload: { listingId: listing.id },
            })
          "
        >
          <span class="nw-num">{{ showTotal ? `Reserve · ${money(stayTotal)} total` : "Check availability" }}</span>
        </NestwayButton>
      </div>
    </AppBottomBar>
  </div>
</template>

<style scoped>
.nw-detail {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  background: var(--app-color-surface);
}

.nw-detail-body {
  display: grid;
  padding: var(--app-space-24) var(--app-screen-margin) var(--app-space-32);
}
.nw-dsec {
  display: grid;
  gap: var(--app-space-12);
  padding: var(--app-space-24) 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.nw-dsec:last-child {
  border-bottom: 0;
}
.nw-dsec h1 {
  margin: 0 0 var(--app-space-4);
  font: var(--app-font-title-2);
  color: var(--app-color-text);
}
.nw-dsec h2 {
  margin: 0;
  font: var(--app-font-title-3);
  color: var(--app-color-text);
}
.nw-dspecs {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}


/* Host */
.nw-host-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
}
.nw-host-av {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-touch);
  height: var(--app-size-touch);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
  font: var(--app-font-label);
  flex: none;
}
.nw-host-info {
  display: grid;
  gap: var(--app-space-2);
}
.nw-host-info strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-host-info span {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
.nw-host-bio {
  margin: 0;
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}

/* Key Highlights */
.nw-highlights {
  gap: var(--app-space-16);
}
.nw-hl-row {
  display: flex;
  align-items: flex-start;
  gap: var(--app-space-16);
}
.nw-hl-ico {
  flex: none;
  display: inline-flex;
  padding-top: var(--app-space-2);
  color: var(--app-color-text);
}
.nw-hl-copy {
  display: grid;
  gap: var(--app-space-2);
}
.nw-hl-copy strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-hl-copy small {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}

/* About */
.nw-about-p {
  margin: 0;
  font: var(--app-font-body);
  color: var(--app-color-text);
}
.nw-about-meta {
  margin: 0;
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
.nw-text-link {
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  padding: var(--app-space-4) 0;
  border: 0;
  background: transparent;
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
  text-decoration: underline;
  text-underline-offset: var(--app-space-4);
}

/* Where you'll sleep */
.nw-sleep-rail {
  display: flex;
  gap: var(--app-space-12);
  margin: 0 calc(var(--app-screen-margin) * -1);
  padding: 0 var(--app-screen-margin);
  overflow-x: auto;
  scrollbar-width: none;
}
.nw-sleep-rail::-webkit-scrollbar {
  display: none;
}
.nw-sleep-card {
  flex: 0 0 68%;
  display: grid;
  align-content: start;
  gap: var(--app-space-4);
  padding: var(--app-space-16);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
}
.nw-sleep-card strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-sleep-beds {
  font: var(--app-font-subhead);
  color: var(--app-color-text);
}
.nw-sleep-card small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}

/* Amenities */
.nw-amenities {
  display: grid;
  gap: var(--app-space-12);
}
.nw-am-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-16);
  font: var(--app-font-body);
  color: var(--app-color-text);
}
.nw-outline-btn {
  width: 100%;
  min-height: var(--app-size-control-md);
  margin-top: var(--app-space-4);
  padding: 0 var(--app-space-16);
  border: 1px solid var(--app-color-border-bold);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
  font: var(--app-font-label);
  color: var(--app-color-text);
}
.nw-outline-btn:active {
  background: var(--app-color-surface-sunken);
}

/* Human Reviews Rail */
.nw-rev-heading {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-8);
}
.nw-rev-rail {
  display: flex;
  gap: var(--app-space-12);
  margin: 0 calc(var(--app-screen-margin) * -1);
  padding: 0 var(--app-screen-margin);
  overflow-x: auto;
  scrollbar-width: none;
}
.nw-rev-rail::-webkit-scrollbar {
  display: none;
}
.nw-rev-card {
  flex: 0 0 82%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--app-space-16);
  padding: var(--app-space-16);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
}
.nw-rev-meta {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-stars-sm {
  color: var(--app-color-text);
  letter-spacing: 0.04em;
}
.nw-rev-quote {
  margin: 0;
  font: var(--app-font-subhead);
  color: var(--app-color-text);
}
.nw-rev-author {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
}
.nw-rev-av {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-sm);
  height: var(--app-size-control-sm);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text);
  font: var(--app-font-subhead);
  font-weight: 600;
  flex: none;
}
.nw-rev-author > div {
  display: grid;
}
.nw-rev-author strong {
  font: var(--app-font-subhead);
  font-weight: 600;
  color: var(--app-color-text);
}
.nw-rev-author small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}

/* Where you'll be */
.nw-loc-name {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-loc-p {
  margin: 0;
  font: var(--app-font-body);
  color: var(--app-color-text-secondary);
}

/* Things to know */
.nw-rules-list {
  display: grid;
}
.nw-rule-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--app-space-16);
  padding: var(--app-space-12) 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.nw-rule-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}
.nw-rule-row span {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
.nw-rule-row strong {
  font: var(--app-font-subhead);
  font-weight: 600;
  color: var(--app-color-text);
  text-align: right;
}
.nw-rule-note {
  margin: var(--app-space-4) 0 0;
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}

.nw-num {
  font-variant-numeric: tabular-nums;
}

/* --- Variation A: total price first ---------------------------------------------------------- */
/* Pinned with a white backing that covers the status bar, so the page never scrolls under the clock */
.tp-topbar {
  position: sticky;
  /* The phone's scroller is padded by the status bar; pin to its real top edge. */
  top: calc(var(--app-safe-top) * -1);
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: calc(var(--app-safe-top) * -1);
  padding: calc(var(--app-safe-top) + var(--app-space-8)) var(--app-screen-margin) var(--app-space-8);
  background: var(--app-color-surface);
}
.tp-topbar-right {
  display: inline-flex;
  gap: var(--app-inline-gap);
}
.tp-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-sm);
  height: var(--app-size-control-sm);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface);
  color: var(--app-color-text);
}
.tp-icon-btn--saved {
  color: var(--app-color-text-brand);
}
.nw-detail-body {
  padding-top: var(--app-space-8);
}
.tp-head {
  display: grid;
  gap: var(--app-space-4);
}
.tp-head h1 {
  margin: 0;
  font: var(--app-font-title-2);
  color: var(--app-color-text);
}
.tp-loc {
  margin: 0;
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.tp-rate {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  margin: 0;
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.tp-rate strong {
  color: var(--app-color-text);
}

/* The total panel: the brand's deep pine, the figure at title size, its lines right under it */
.tp-total {
  display: grid;
  gap: var(--app-space-4);
  margin-top: var(--app-space-20);
  padding: var(--app-space-20);
  border-radius: var(--app-radius-card);
  background: var(--app-color-background-brand);
  color: var(--app-color-text-on-brand);
}
.tp-total-label {
  font: var(--app-font-caption);
  font-weight: 600;
  opacity: 0.8;
}
.tp-total-figure {
  font: var(--app-font-title-1);
  font-size: 40px;
  line-height: 1.1;
  letter-spacing: -0.02em;
}
.tp-total-figure small {
  font: var(--app-font-subhead);
  opacity: 0.8;
}
.tp-total-when {
  font: var(--app-font-caption);
  opacity: 0.8;
}
.tp-total-lines {
  display: grid;
  gap: var(--app-space-8);
  margin-top: var(--app-space-12);
  padding-top: var(--app-space-12);
  border-top: 1px solid color-mix(in srgb, var(--app-color-text-inverse) 18%, transparent);
}
.tp-total-line {
  display: flex;
  justify-content: space-between;
  font: var(--app-font-subhead);
  opacity: 0.88;
}
.tp-total-pay {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: var(--app-space-8);
  padding-top: var(--app-space-12);
  border-top: 1px solid color-mix(in srgb, var(--app-color-text-inverse) 18%, transparent);
  font: var(--app-font-body-strong);
}
.tp-total-pay strong {
  font: var(--app-font-title-3);
}

/* Photos second: a strip, not the opening hero */
.tp-photos {
  display: flex;
  gap: var(--app-space-8);
  margin: var(--app-space-16) calc(var(--app-screen-margin) * -1) 0;
  padding: 0 var(--app-screen-margin);
  overflow-x: auto;
  scrollbar-width: none;
}
.tp-photos::-webkit-scrollbar {
  display: none;
}
.tp-photo {
  flex: 0 0 auto;
  width: 148px;
  height: 108px;
  border-radius: var(--app-radius-xs);
  object-fit: cover;
}
.tp-facts {
  padding-top: var(--app-space-16);
}

/* Same dates, compared */
.tp-cmp {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  color: var(--app-color-text);
}
.tp-cmp-img {
  flex: none;
  width: 56px;
  height: 56px;
  border-radius: var(--app-radius-xs);
  object-fit: cover;
}
.tp-cmp-copy {
  display: grid;
  flex: 1;
  gap: var(--app-space-2);
  min-width: 0;
}
.tp-cmp-copy strong {
  font: var(--app-font-body-strong);
}
.tp-cmp-copy small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.tp-cmp-diff {
  flex: none;
  font: var(--app-font-caption);
  font-weight: 600;
  color: var(--app-color-text-secondary);
}
.tp-cmp-diff--less {
  color: var(--app-color-text-success);
}

/* One full-width action */
.tp-reserve {
  padding: var(--app-space-12) var(--app-screen-margin);
  border-top: 1px solid var(--app-color-border-subtle);
}
.tp-reserve-btn {
  width: 100%;
}
</style>
