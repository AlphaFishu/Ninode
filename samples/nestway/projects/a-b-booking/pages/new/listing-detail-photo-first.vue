<!-- Variation B (photo first) of samples/nestway/app/pages/ListingDetailPage.vue: its own page in project "a-b-booking", so both variations live side by side. Import Master models; never copy them. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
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

const activePhoto = ref(0);
const aboutExpanded = ref(false);
const showAllAmenities = ref(false);

watch(
  () => listing.value.id,
  () => {
    activePhoto.value = 0;
    aboutExpanded.value = false;
    showAllAmenities.value = false;
  },
);

const isSaved = computed(() => props.data.savedIds.includes(listing.value.id));

const visibleAmenities = computed(() =>
  showAllAmenities.value
    ? listing.value.amenities
    : listing.value.amenities.slice(0, 5),
);

/**
 * Design B (photo-first): the gallery is most of the first screen, with the title on it, and the
 * page under it scrolls as a normal page, the photograph going up with it (owner, 2026-12-12:
 * "why half sheet not page and scroll normally"; it was a sheet pulled up over a pinned photo).
 * The photo reaches under the status bar, as on Master's stay page, so the photo's own back button
 * is the only one (owner, 2026-12-12: "why we have this button when top already have back button").
 */
const PEEK = 176; // the page's first section, in view under the photograph at rest
const root = ref<HTMLElement | null>(null);
const screenHeight = ref(0);
const photoGone = ref(false);
let safeTop = 0;
let viewport: HTMLElement | null = null;
let sizeObserver: ResizeObserver | null = null;
function measure() {
  if (!viewport) return;
  screenHeight.value = viewport.clientHeight;
  safeTop = parseFloat(getComputedStyle(viewport).paddingTop) || 0;
}
function onViewportScroll() {
  if (!viewport) return;
  // Gone once the photograph's bottom edge passes under the status bar.
  const gone = viewport.scrollTop >= screenHeight.value - PEEK - safeTop;
  if (gone !== photoGone.value) {
    photoGone.value = gone;
    setChrome();
  }
}
// White status bar over the photograph, dark once the page's white is under it.
function setChrome() {
  studio.setPageChrome({ scrollUnderStatus: true, light: onPhoto.value && !photoGone.value });
}
onMounted(() => {
  viewport = root.value?.closest<HTMLElement>("[data-scroll-viewport]") ?? null;
  if (!viewport) return;
  measure();
  sizeObserver = new ResizeObserver(measure);
  sizeObserver.observe(viewport);
  viewport.addEventListener("scroll", onViewportScroll, { passive: true });
});
onBeforeUnmount(() => {
  sizeObserver?.disconnect();
  viewport?.removeEventListener("scroll", onViewportScroll);
  studio.setPageChrome(null);
});
/** Over the photograph the status bar is white; a full-page state (loading, offline, error) is white. */
const onPhoto = computed(() => {
  const scene = studio.pageScene.value;
  return scene === "ready" || scene.endsWith("-sheet");
});
watch(onPhoto, setChrome, { immediate: true });

const heroStyle = computed(() =>
  screenHeight.value ? { height: `${screenHeight.value - PEEK}px` } : {},
);

function onHeroScroll(ev: Event) {
  const el = ev.currentTarget as HTMLElement | null;
  if (!el || el.clientWidth <= 0) return;
  const idx = Math.round(el.scrollLeft / el.clientWidth);
  activePhoto.value = Math.max(0, Math.min(photos.value.length - 1, idx));
}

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

// Variation B keeps to its own pages: Reserve opens this variation's checkout.
function reserve() {
  nestwaySession.selectedListingId = listing.value.id;
  studio.navigate("p.a-b-booking.confirm-and-pay-photo-first", true);
}
</script>

<template>
  <div ref="root" class="nw-detail pf-detail">
    <!-- Back, Share and Save float at the top while the page scrolls under them (owner, 2026-12-12:
         "if u gonna remove top notch at least make this back button float when scroll") -->
    <div class="pf-float">
      <div class="nw-hero-bar">
        <button
          type="button"
          class="nw-hero-btn"
          aria-label="Back"
          @click="studio.back()"
        >
          <NestwayIcon role="nav-back" :size="18" :stroke-width="2.2" />
        </button>
        <div class="nw-hero-right">
          <button
            type="button"
            class="nw-hero-btn"
            aria-label="Share"
            @click="studio.showToast('Listing link copied')"
          >
            <NestwayIcon role="share" :size="17" :stroke-width="2" />
          </button>
          <button
            type="button"
            class="nw-hero-btn"
            :class="{ 'nw-hero-btn--saved': isSaved }"
            :aria-label="
              isSaved ? 'Remove from wishlists' : 'Save to wishlists'
            "
            @click="toggleSave"
          >
            <NestwayIcon
              role="heart"
              :size="17"
              :stroke-width="2"
              :filled="isSaved"
            />
          </button>
        </div>
      </div>
    </div>
    <!-- B: the gallery is most of the first screen, with the title on it; it scrolls away with the page -->
    <div class="nw-hero pf-hero" :style="heroStyle">
      <div
        v-if="photos.length > 1"
        class="nw-hero-track"
        @scroll.passive="onHeroScroll"
      >
        <img
          v-for="(photo, idx) in photos"
          :key="photo.src + idx"
          :src="photo.src"
          :alt="photo.caption"
          class="nw-hero-img nw-hero-slide"
        />
      </div>
      <img
        v-else
        :src="photos[0]?.src ?? listing.image"
        :alt="photos[0]?.caption || listing.title"
        class="nw-hero-img"
      />
      <span class="pf-hero-shade" aria-hidden="true" />
      <div class="pf-hero-info">
        <span v-if="photos.length > 1" class="pf-count nw-num">
          {{ activePhoto + 1 }} / {{ photos.length }}
        </span>
        <h1>{{ listing.title }}</h1>
        <p class="pf-hero-loc">Entire stay in {{ listing.location }}</p>
        <span class="pf-hero-specs">
          {{ listing.maxGuests }} guests · {{ listing.bedrooms.length }}
          {{ listing.bedrooms.length === 1 ? "bedroom" : "bedrooms" }} ·
          {{ listing.beds }} {{ listing.beds === 1 ? "bed" : "beds" }} ·
          {{ listing.baths }} {{ listing.baths === 1 ? "bath" : "baths" }}
        </span>
        <span class="pf-hero-rate nw-num">
          <NestwayIcon role="star" :size="14" :filled="true" />
          <strong>{{ listing.rating.toFixed(2) }}</strong>
          · {{ listing.reviewsCount }} reviews
          <template v-if="listing.guestFavorite"> · Guest pick</template>
        </span>
      </div>
    </div>

    <div class="nw-detail-body pf-body">
      <span class="pf-cap" :class="{ 'pf-cap--on': photoGone }" aria-hidden="true" />
      <!-- B: the title is on the photograph; the page opens on the rating card -->
      <section class="nw-dsec nw-dsec--head pf-first">
        <!-- Clean 3-column Guest Pick rating card (no green tint, no filler copy) -->
        <div v-if="listing.guestFavorite" class="nw-trust-band">
          <div class="nw-trust-col nw-num">
            <strong>{{ listing.rating.toFixed(2) }}</strong>
            <span class="nw-stars" aria-hidden="true">★★★★★</span>
          </div>
          <span class="nw-trust-div" aria-hidden="true" />
          <div class="nw-trust-col nw-trust-col--mid">
            <NestwayIcon role="medal" :size="18" :stroke-width="1.8" />
            <span>Guest pick</span>
          </div>
          <span class="nw-trust-div" aria-hidden="true" />
          <div class="nw-trust-col nw-num">
            <strong>{{ listing.reviewsCount }}</strong>
            <span>Reviews</span>
          </div>
        </div>

        <div v-else class="nw-host-row">
          <span class="nw-host-av">{{ listing.hostName.slice(0, 1) }}</span>
          <div class="nw-host-info">
            <strong>Hosted by {{ listing.hostName }}</strong>
            <span>{{ listing.superhost ? "Superhost · " : "" }}{{ listing.hostYears }} years hosting</span>
          </div>
        </div>
      </section>

      <!-- Host (it opens the page when the stay is not a guest pick) -->
      <section v-if="listing.guestFavorite" class="nw-dsec">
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

    <!-- Reserve bar: the platform pins it above the home indicator -->
    <AppBottomBar>
      <div class="nw-reserve-bar">
        <div class="nw-reserve-price nw-num">
          <div class="nw-reserve-rate">
            <strong>${{ listing.priceNight.toLocaleString() }}</strong>
            <span>/ night</span>
          </div>
          <small>{{ listing.dates }}</small>
        </div>
        <NestwayButton
          variant="primary"
          @click="reserve"
        >
          Reserve
        </NestwayButton>
      </div>
    </AppBottomBar>
  </div>
</template>

<style scoped>
/* ---- Design B: photo-first ---- */
.nw-hero.pf-hero {
  height: 620px;
}
.pf-hero-shade {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(to bottom, var(--app-color-overlay) 0%, transparent 22%),
    linear-gradient(to top, var(--app-color-overlay) 0%, transparent 50%),
    linear-gradient(to top, var(--app-color-overlay) 0%, transparent 30%);
}
/* A line of no height that sticks just under the status bar, above the photograph and the page. */
.pf-float {
  position: sticky;
  top: var(--app-space-8);
  z-index: 4;
  flex: none;
  height: 0;
}
.pf-float .nw-hero-bar {
  top: 0;
}
.pf-hero-info {
  position: absolute;
  inset: auto 0 0;
  display: grid;
  justify-items: start;
  gap: var(--app-space-4);
  padding: 0 var(--app-screen-margin) var(--app-space-32);
  color: var(--app-color-text-inverse);
  pointer-events: none;
}
.pf-hero-info h1 {
  margin: 0;
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
  color: var(--app-color-text-inverse);
}
.pf-hero-loc {
  margin: 0;
  font: var(--app-font-body-strong);
  color: var(--app-color-text-inverse);
}
.pf-hero-specs,
.pf-hero-rate {
  font: var(--app-font-subhead);
  color: var(--app-color-text-inverse);
}
.pf-hero-rate {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
}
.pf-count {
  margin-bottom: var(--app-space-4);
  padding: var(--app-space-4) var(--app-space-8);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-overlay);
  font: var(--app-font-caption-small);
  font-weight: 600;
}
.nw-detail-body.pf-body {
  position: relative;
  z-index: 1;
  padding-top: var(--app-space-12);
  background: var(--app-color-surface);
}
/* Once the photograph has scrolled away, the status bar sits on the page's own white, not on its
   text. */
.pf-cap {
  position: sticky;
  top: calc(var(--app-safe-top) * -1);
  z-index: 3;
  /* One pixel past the status bar so no seam shows at the phone's fractional zoom. */
  height: calc(var(--app-safe-top) + 1px);
  margin: calc(var(--app-space-12) * -1) calc(var(--app-screen-margin) * -1) calc((var(--app-safe-top) + 1px) * -1);
  pointer-events: none;
}
.pf-cap--on {
  background: var(--app-color-surface);
}
.nw-dsec.pf-first {
  padding-top: var(--app-space-4);
}
.pf-first .nw-trust-band {
  margin-top: 0;
}
.nw-detail {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  background: var(--app-color-surface);
}
.nw-hero {
  position: relative;
  width: 100%;
  height: 310px;
  margin-top: calc(var(--app-safe-top) * -1);
  overflow: hidden;
  background: var(--app-color-surface-sunken);
}
.nw-hero-track {
  display: flex;
  width: 100%;
  height: 100%;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  user-select: none;
}
.nw-hero-track::-webkit-scrollbar {
  display: none;
}
.nw-hero-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.nw-hero-slide {
  flex: 0 0 100%;
  scroll-snap-align: start;
}
.nw-hero-bar {
  position: absolute;
  top: calc(var(--app-safe-top) + var(--app-space-8));
  right: var(--app-space-16);
  left: var(--app-space-16);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.nw-hero-right {
  display: inline-flex;
  gap: var(--app-inline-gap);
}
.nw-hero-btn {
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
  /* B: no backdrop blur. Over the full-screen photograph it breaks the phone screen's rounded
     corners in Chrome; the frosted fill is near-opaque, so the blur barely showed. */
}
.nw-hero-btn--saved {
  color: var(--app-color-text-brand);
}
.nw-photo-count {
  position: absolute;
  right: var(--app-space-16);
  bottom: var(--app-space-16);
  padding: var(--app-space-4) var(--app-space-8);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-overlay);
  color: var(--app-color-text-on-brand);
  font: var(--app-font-caption-small);
  font-weight: 600;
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
.nw-dsec--head {
  padding-top: 0;
  gap: var(--app-space-4);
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
.nw-dloc {
  margin: 0;
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-dspecs {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}

/* Clean 3-column Guest Pick rating bar (white surface, crisp border, zero filler copy) */
.nw-trust-band {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  align-items: center;
  margin-top: var(--app-space-16);
  padding: var(--app-space-16) var(--app-space-8);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
}
.nw-trust-col {
  display: grid;
  justify-items: center;
  gap: var(--app-space-2);
  text-align: center;
}
.nw-trust-col strong {
  font: var(--app-font-title-3);
  color: var(--app-color-text);
}
.nw-trust-col span {
  font: var(--app-font-caption-small);
  font-weight: 600;
  color: var(--app-color-text-secondary);
}
.nw-trust-col--mid {
  gap: var(--app-space-4);
  color: var(--app-color-text);
}
.nw-trust-col--mid span {
  color: var(--app-color-text);
}
.nw-stars {
  font: var(--app-font-caption-small);
  color: var(--app-color-text);
  letter-spacing: 0.06em;
}
.nw-trust-div {
  width: 1px;
  height: var(--app-space-32);
  background: var(--app-color-border-subtle);
}
.nw-inline-rate {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  margin: var(--app-space-8) 0 0;
  font: var(--app-font-subhead);
  color: var(--app-color-text);
}
.nw-inline-rate span {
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

/* Reserve Bottom Bar */
.nw-reserve-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-16);
  padding: var(--app-space-12) var(--app-screen-margin);
  border-top: 1px solid var(--app-color-border-subtle);
}
.nw-reserve-price {
  display: grid;
  gap: var(--app-space-2);
}
.nw-reserve-rate {
  display: inline-flex;
  align-items: baseline;
  gap: var(--app-space-4);
}
.nw-reserve-rate strong {
  font: var(--app-font-title-3);
  color: var(--app-color-text);
}
.nw-reserve-rate span,
.nw-reserve-price small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-num {
  font-variant-numeric: tabular-nums;
}
</style>
