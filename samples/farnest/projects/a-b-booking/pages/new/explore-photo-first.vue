<!-- Variation B (photo first) of samples/farnest/app/pages/ExplorePage.vue: its own page in project "a-b-booking", so both variations live side by side. Import Master models; never copy them. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useStudioContext } from "../../../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../../../src/platform/app/types";
import type { FarnestData, StayCategory } from "../../../../app/data/types";
import { farnestSession } from "../../../../app/data/session";
import {
  FarnestButton,
  FarnestIcon,
  FarnestListingCard,
  FarnestSectionSlot,
  FarnestSheet,
} from "../../../../design-system/components";
import FarnestMapView from "../../../../app/components/FarnestMapView.vue";

defineOptions({ name: "FarnestExplorePage" });

const props = defineProps<{ data: FarnestData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<FarnestData>();

const categories: readonly { id: StayCategory; label: string; icon: string }[] = [
  { id: "all", label: "All stays", icon: "cat-all" },
  { id: "design", label: "Design", icon: "cat-design" },
  { id: "onsen", label: "Onsen", icon: "cat-onsen" },
  { id: "cabins", label: "Cabins", icon: "cat-cabins" },
  { id: "beach", label: "Coastal", icon: "cat-beach" },
  { id: "city", label: "Cities", icon: "cat-city" },
];

const filteredListings = computed(() => {
  const q = props.data.search.destination.trim().toLowerCase();
  return props.data.listings.filter((item) => {
    if (farnestSession.activeCategory !== "all" && item.category !== farnestSession.activeCategory) {
      return false;
    }
    if (props.data.search.guestFavoriteOnly && !item.guestFavorite) return false;
    if (item.priceNight > props.data.search.maxPrice) return false;
    if (!farnestSession.anyGuests && item.maxGuests < props.data.search.guests) return false;
    if (q) {
      const hay = `${item.location} ${item.title} ${item.subtitle}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

const hasActiveFilter = computed(
  () => props.data.search.guestFavoriteOnly || props.data.search.maxPrice < 500,
);

const showTotalPrice = computed(
  () => !farnestSession.anyDates && farnestSession.showTotalBeforeTaxes,
);

const searchSummary = computed(() => {
  const nights = farnestSession.anyDates ? "Any dates" : `${props.data.search.nights} nights`;
  const guests = farnestSession.anyGuests
    ? "Any guests"
    : `${props.data.search.guests} ${props.data.search.guests === 1 ? "guest" : "guests"}`;
  return `${nights} · ${guests}`;
});

const activeSheet = computed(() => props.data.interactions.activeSheet);

watch(
  activeSheet,
  (sheet) => {
    studio.publishPagePresentation(sheet === "none" ? "normal" : sheet, false);
  },
  { immediate: true },
);

/**
 * Design B (photo-first): one stay fills the screen, from under the status bar down to the tab
 * bar; the search and the chips float over the photograph and a swipe or one trackpad flick pages to the next stay.
 * The status bar goes white over the photograph and loses its solid strip; both end when the
 * page leaves.
 */
/** Over the photograph the status bar is white; a full-page state (loading, offline, error) is white. */
const onPhoto = computed(() => {
  const scene = studio.pageScene.value;
  return scene === "ready" || scene.endsWith("-sheet");
});
/** Only the states the feed draws itself turn the feed white. */
const feedPlain = computed(() =>
  ["loading", "error", "empty"].includes(studio.sectionScenes.value["explore-feed"] ?? "ready"),
);
/** No photograph under the search: the map, a feed state, or no stay matching. */
const plainPage = computed(
  () => farnestSession.mapMode || feedPlain.value || filteredListings.value.length === 0,
);
watch(
  [onPhoto, plainPage],
  () => studio.setPageChrome({ light: onPhoto.value && !plainPage.value, stickyHeader: false }),
  { immediate: true },
);
onBeforeUnmount(() => studio.setPageChrome(null));

/** The page is exactly the phone's scroll area, so the stay pager fills it exactly. */
const root = ref<HTMLElement | null>(null);
const top = ref<HTMLElement | null>(null);
const fit = ref<Record<string, string>>({});
const topHeight = ref(0);
let fitObserver: ResizeObserver | null = null;
function fitToViewport() {
  const viewport = root.value?.closest<HTMLElement>("[data-scroll-viewport]");
  if (!viewport) return;
  const pad = getComputedStyle(viewport);
  fit.value = {
    height: `${viewport.clientHeight}px`,
    marginTop: `-${pad.paddingTop}`,
    marginBottom: `-${pad.paddingBottom}`,
  };
}
onMounted(() => {
  fitToViewport();
  const viewport = root.value?.closest<HTMLElement>("[data-scroll-viewport]");
  fitObserver = new ResizeObserver(() => {
    fitToViewport();
    topHeight.value = top.value?.offsetHeight ?? 0;
  });
  if (viewport) fitObserver.observe(viewport);
  if (top.value) fitObserver.observe(top.value);
});
onBeforeUnmount(() => fitObserver?.disconnect());

function leadPhoto(item: FarnestData["listings"][number]): string {
  return item.images?.[0]?.src ?? item.image;
}

/* The feed is a pager, not a scroll: one gesture moves exactly one stay (owner, 2026-12-11: a
   free scroll with snapping was hard to drive with a trackpad, and the details slid away with
   the photo). */
// Opened from the studio's start page, the feed starts on the stay its picture shows (owner,
// 2026-12-12: the Lofoten cabin, only from there); every other way in starts on the first stay.
const focusIndex = filteredListings.value.findIndex((item) => item.id === studio.arrivalFocus.value);
studio.arrivalFocus.value = null;
const index = ref(Math.max(0, focusIndex));
const direction = ref(1);
const current = computed(() => filteredListings.value[index.value]);
// A new category or filter starts again at the first stay.
watch(
  () => filteredListings.value.map((item) => item.id).join(),
  () => (index.value = 0),
);
function step(by: 1 | -1) {
  const next = index.value + by;
  if (next < 0 || next >= filteredListings.value.length) return;
  direction.value = by;
  index.value = next;
}
// The neighbours' photos load ahead, so the slide never shows an empty frame.
watch(
  current,
  () => {
    for (const near of [filteredListings.value[index.value + 1], filteredListings.value[index.value - 1]]) {
      if (near) new Image().src = leadPhoto(near);
    }
  },
  { immediate: true },
);

/* Trackpad and mouse wheel. A Mac trackpad swipe keeps sending fading wheel events for a second
   or more after the fingers lift (the glide). The first 40 px of a swipe pages once and the glide
   after it is ignored, but a new swipe is heard at once, even mid-glide: it reverses direction or
   speeds up again instead of fading (owner, 2026-12-11: swiping back, or swiping again quickly,
   was lost while the previous glide was still running). shortcut: no velocity curve fitting. */
let wheelSum = 0;
let wheelLocked = false;
let wheelLast = 0;
let wheelLastAt = 0;
let pagedAt = 0;
function onWheel(event: WheelEvent) {
  const delta = event.deltaY;
  if (!delta) return;
  const now = performance.now();
  const reversed = wheelLast !== 0 && Math.sign(delta) !== Math.sign(wheelLast);
  const pause = now - wheelLastAt > 120;
  // A swipe's own wind-up also speeds up; only after the slide has started can it be a new one.
  const speedsUp = now - pagedAt > 300 && Math.abs(delta) > Math.max(12, Math.abs(wheelLast) * 1.6);
  if (reversed || pause || (wheelLocked && speedsUp)) {
    wheelLocked = false;
    wheelSum = 0;
  }
  wheelLast = delta;
  wheelLastAt = now;
  if (wheelLocked) return;
  wheelSum += delta;
  // Two pages never closer than the slide itself, so one glide's last bump can't page twice.
  if (Math.abs(wheelSum) < 40 || now - pagedAt < 350) return;
  step(wheelSum > 0 ? 1 : -1);
  pagedAt = now;
  wheelLocked = true;
}

/* Touch or mouse drag: 48 px up or down pages; a shorter move stays a tap. */
const dragStart = ref<number | null>(null);
let swiped = false;
function onPointerDown(event: PointerEvent) {
  dragStart.value = event.clientY;
  swiped = false;
}
function onPointerUp(event: PointerEvent) {
  if (dragStart.value === null) return;
  const moved = event.clientY - dragStart.value;
  dragStart.value = null;
  if (Math.abs(moved) < 48) return;
  swiped = true;
  step(moved < 0 ? 1 : -1);
}
function swallowClickAfterSwipe(event: MouseEvent) {
  if (!swiped) return;
  swiped = false;
  event.stopPropagation();
  event.preventDefault();
}
// A tap anywhere on the photo opens the stay, as the details under it do (owner, 2026-12-12: "what
// is point of swipe but cant click to view"); the heart and the details keep their own buttons.
function openFromPhoto(event: MouseEvent) {
  if ((event.target as Element | null)?.closest("button") || !current.value) return;
  openListing(current.value.id);
}

function toggleSave(id: string) {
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

// Variation B keeps to its own pages: a stay opens this variation's stay page, not Master's.
function openListing(id: string) {
  farnestSession.selectedListingId = id;
  studio.captureReturn("booking");
  studio.navigate("p.a-b-booking.listing-detail-photo-first", true);
}

function openFilters() {
  studio.editPreviewData((cur) => {
    cur.interactions.activeSheet = "filters";
  });
}

function closeSheet() {
  studio.editPreviewData((cur) => {
    cur.interactions.activeSheet = "none";
  });
}

function toggleGuestFavoriteOnly() {
  studio.editPreviewData((cur) => {
    cur.search.guestFavoriteOnly = !cur.search.guestFavoriteOnly;
  });
}

function setMaxPrice(limit: number) {
  studio.editPreviewData((cur) => {
    cur.search.maxPrice = limit;
  });
}

function resetFilters() {
  farnestSession.activeCategory = "all";
  studio.editPreviewData((cur) => {
    cur.search.destination = "";
    cur.search.maxPrice = 500;
    cur.search.guestFavoriteOnly = false;
    cur.interactions.activeSheet = "none";
  });
}
</script>

<template>
  <div
    ref="root"
    class="nw-explore pf-explore"
    :class="{ 'pf-explore--plain': plainPage }"
    :style="{ ...fit, '--pf-top': `${topHeight}px` }"
  >
    <!-- Floating over the photograph: the search pill and the category chips -->
    <div ref="top" class="pf-top">
      <div
        class="nw-search-dock pf-search"
        data-expand-origin="search"
        :data-expand-label="data.search.destination || 'Where are you headed?'"
      >
        <button
          type="button"
          class="nw-search-hit"
          aria-label="Search destinations"
          @click="emit('action', { id: 'open-search' })"
        >
          <span class="nw-search-ico">
            <FarnestIcon role="nav-search" :size="17" :stroke-width="2.2" />
          </span>
          <span class="nw-search-copy">
            <strong>{{ data.search.destination || "Where are you headed?" }}</strong>
            <small>{{ searchSummary }}</small>
          </span>
        </button>

        <span class="nw-search-div" aria-hidden="true" />

        <button
          type="button"
          class="nw-filter-trigger"
          :class="{ 'nw-filter-trigger--active': hasActiveFilter }"
          aria-label="Filters"
          @click="openFilters"
        >
          <FarnestIcon role="filter" :size="15" :stroke-width="2" />
          <span>Filter</span>
          <span v-if="hasActiveFilter" class="nw-filter-dot" aria-hidden="true" />
        </button>
      </div>

      <div class="nw-cat-chips pf-chips" role="tablist" aria-label="Stay categories">
        <button
          v-for="cat in categories"
          :key="cat.id"
          type="button"
          role="tab"
          class="nw-cat-chip pf-chip"
          :class="{ 'pf-chip--active': farnestSession.activeCategory === cat.id }"
          :aria-selected="farnestSession.activeCategory === cat.id"
          @click="farnestSession.activeCategory = cat.id"
        >
          <FarnestIcon :role="cat.icon" :size="15" :stroke-width="1.9" />
          <span>{{ cat.label }}</span>
        </button>
      </div>

      <div v-if="studio.os.isOffline.value" class="nw-offline-strip pf-offline">
        <FarnestIcon role="offline" :size="15" />
        <span>You're offline · Showing cached stays</span>
      </div>
    </div>

    <div
      class="pf-body"
      :class="{ 'pf-body--plain': feedPlain }"
    >
    <FarnestSectionSlot
      :state="studio.sectionScenes.value['explore-feed'] ?? 'ready'"
      empty-title="No matching stays"
      empty-message="Try clearing filters or picking another category."
      @retry="studio.setSectionScene('explore-feed', 'ready')"
    >
      <div v-if="farnestSession.mapMode" class="pf-map">
        <FarnestMapView
          :listings="filteredListings"
          :saved-ids="data.savedIds"
          :nights="data.search.nights"
          :show-total="showTotalPrice"
          @open="openListing"
          @toggle-save="toggleSave"
        />
      </div>

      <!-- One stay per screen. A swipe or one trackpad flick pages to the next stay with a fixed
           slide; the details and the heart stay where they are and change to the new stay. -->
      <div
        v-else-if="current"
        class="pf-feed"
        tabindex="0"
        :aria-label="`Stay ${index + 1} of ${filteredListings.length}`"
        @wheel.prevent="onWheel"
        @pointerdown="onPointerDown"
        @pointerup="onPointerUp"
        @pointercancel="dragStart = null"
        @click.capture="swallowClickAfterSwipe"
        @click="openFromPhoto"
        @keydown.down.prevent="step(1)"
        @keydown.up.prevent="step(-1)"
      >
        <Transition :name="direction > 0 ? 'pf-next' : 'pf-prev'">
          <img
            :key="current.id"
            class="pf-photo"
            :src="leadPhoto(current)"
            :alt="current.images?.[0]?.caption || current.location"
            draggable="false"
          />
        </Transition>
        <span class="pf-shade" aria-hidden="true" />

        <div class="pf-info">
          <Transition name="pf-swap" mode="out-in">
            <button :key="current.id" type="button" class="pf-open" @click="openListing(current.id)">
              <span v-if="current.guestFavorite" class="pf-tag">
                <FarnestIcon role="medal" :size="13" :stroke-width="2" />
                Guest pick
              </span>
              <strong class="pf-place">{{ current.location }}</strong>
              <span class="pf-sub">{{ current.subtitle }}</span>
              <span class="pf-meta nw-num">
                <FarnestIcon role="star" :size="13" :filled="true" />
                {{ current.rating.toFixed(2) }} · {{ current.dates }}
              </span>
              <span class="pf-price nw-num">
                <template v-if="showTotalPrice">
                  <strong>${{ (current.priceNight * data.search.nights).toLocaleString() }}</strong> total
                </template>
                <template v-else>
                  <strong>${{ current.priceNight.toLocaleString() }}</strong> night
                </template>
              </span>
            </button>
          </Transition>
          <button
            type="button"
            class="pf-heart"
            :class="{ 'pf-heart--saved': data.savedIds.includes(current.id) }"
            :aria-label="data.savedIds.includes(current.id) ? `Remove ${current.location} from wishlists` : `Save ${current.location} to wishlists`"
            :aria-pressed="data.savedIds.includes(current.id)"
            @click="toggleSave(current.id)"
          >
            <FarnestIcon role="heart" :size="20" :stroke-width="2" :filled="data.savedIds.includes(current.id)" />
          </button>
        </div>
      </div>

      <div v-else class="nw-empty-filter pf-empty">
        <strong>No exact matches</strong>
        <span>Adjust your max nightly rate or destination.</span>
        <FarnestButton size="sm" variant="outline" @click="resetFilters">
          Clear all filters
        </FarnestButton>
      </div>
    </FarnestSectionSlot>
    </div>

    <!-- Floating Map / List toggle -->
    <button
      type="button"
      class="nw-map-fab pf-map-fab"
      @click="farnestSession.mapMode = !farnestSession.mapMode"
    >
      <FarnestIcon :role="farnestSession.mapMode ? 'list' : 'map'" :size="15" :stroke-width="2" />
      <span>{{ farnestSession.mapMode ? "List view" : "Map view" }}</span>
    </button>

    <!-- Filters Bottom Sheet -->
    <FarnestSheet
      :open="activeSheet === 'filters'"
      title="Filters"
      :detents="['large']"
      @close="closeSheet"
    >
      <div class="nw-filter-sheet">
        <div class="nw-f-sec">
          <strong>Nightly price ceiling</strong>
          <div class="nw-price-chips">
            <button
              v-for="limit in [220, 300, 400, 500]"
              :key="limit"
              type="button"
              class="nw-chip nw-num"
              :class="{ 'nw-chip--on': data.search.maxPrice === limit }"
              @click="setMaxPrice(limit)"
            >
              {{ limit === 500 ? "Any price" : `Up to $${limit}` }}
            </button>
          </div>
        </div>

        <div class="nw-f-sec nw-f-row">
          <div>
            <strong>Guest picks only</strong>
            <small>Top-rated stays loved by guests</small>
          </div>
          <button
            type="button"
            class="nw-switch"
            :class="{ 'nw-switch--on': data.search.guestFavoriteOnly }"
            :aria-pressed="data.search.guestFavoriteOnly"
            aria-label="Guest picks only"
            @click="toggleGuestFavoriteOnly"
          >
            <span class="nw-switch-thumb" />
          </button>
        </div>
      </div>
      <template #footer>
        <div class="nw-f-foot">
          <FarnestButton variant="ghost" size="sm" @click="resetFilters">Clear all</FarnestButton>
          <FarnestButton variant="primary" size="sm" @click="closeSheet">
            Show {{ filteredListings.length }} stays
          </FarnestButton>
        </div>
      </template>
    </FarnestSheet>

    <!-- Total Price Info Sheet -->
    <FarnestSheet :open="activeSheet === 'price-info'" title="Price transparency" @close="closeSheet">
      <div class="nw-filter-sheet">
        <p class="nw-sheet-p">
          Toggle <strong>Show total</strong> to compare full stay totals including cleaning and Farnest service fees upfront before checkout.
        </p>
        <FarnestButton variant="primary" block @click="closeSheet">Got it</FarnestButton>
      </div>
    </FarnestSheet>
  </div>
</template>

<style scoped>
.nw-explore {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding-bottom: var(--app-space-64);
}
.nw-explore-header {
  position: sticky;
  top: 0;
  z-index: 15;
  display: grid;
  gap: var(--app-space-12);
  padding: var(--app-space-4) var(--app-screen-margin) var(--app-space-12);
  background: var(--app-color-surface);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.nw-search-dock {
  display: flex;
  align-items: center;
  min-height: var(--app-size-control-md);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
  overflow: hidden;
}
.nw-search-hit {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  padding: var(--app-space-8) var(--app-space-12);
  border: 0;
  background: transparent;
  text-align: left;
}
.nw-search-ico {
  flex: none;
  display: inline-flex;
  color: var(--app-color-text);
}
.nw-search-copy {
  display: grid;
  min-width: 0;
  gap: 1px;
}
.nw-search-copy strong {
  font: var(--app-font-subhead);
  font-weight: 600;
  color: var(--app-color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-search-copy small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-search-div {
  flex: none;
  width: 1px;
  height: var(--app-space-24);
  background: var(--app-color-border);
}
.nw-filter-trigger {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  min-height: var(--app-size-control-md);
  padding: 0 var(--app-space-12);
  border: 0;
  background: transparent;
  color: var(--app-color-text);
  font: var(--app-font-caption);
  font-weight: 600;
}
.nw-filter-trigger:active {
  background: var(--app-color-background-neutral);
}
.nw-filter-trigger--active {
  color: var(--app-color-text);
}
.nw-filter-dot {
  width: var(--app-space-8);
  height: var(--app-space-8);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-neutral-bold);
}
.nw-cat-chips {
  display: flex;
  gap: var(--app-inline-gap);
  margin: 0 calc(var(--app-screen-margin) * -1);
  padding: 0 var(--app-screen-margin);
  overflow-x: auto;
  scrollbar-width: none;
}
.nw-cat-chips::-webkit-scrollbar {
  display: none;
}
.nw-cat-chip {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  min-height: var(--app-size-control-sm);
  padding: 0 var(--app-space-12);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface);
  color: var(--app-color-text-secondary);
  font: var(--app-font-caption);
  font-weight: 600;
  white-space: nowrap;
  transition:
    background-color var(--app-duration-fast) var(--app-ease-standard),
    border-color var(--app-duration-fast) var(--app-ease-standard),
    color var(--app-duration-fast) var(--app-ease-standard);
}
.nw-cat-chip--active {
  border-color: var(--app-color-border-bold);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
}
.nw-offline-strip {
  display: flex;
  align-items: center;
  gap: var(--app-inline-gap);
  margin: var(--app-space-12) var(--app-screen-margin) 0;
  padding: var(--app-space-8) var(--app-space-12);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-background-warning-subtle);
  color: var(--app-color-text-warning);
  font: var(--app-font-caption);
}
.nw-explore-body {
  display: grid;
  gap: var(--app-space-20);
  padding: var(--app-space-16) var(--app-screen-margin);
}
.nw-total-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-group-gap);
  width: 100%;
  padding: var(--app-space-12) var(--app-space-16);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
  text-align: left;
}
.nw-total-copy {
  display: grid;
  gap: var(--app-space-2);
}
.nw-total-copy strong {
  font: var(--app-font-subhead);
  font-weight: 600;
  color: var(--app-color-text);
}
.nw-total-copy span {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-switch {
  flex: none;
  display: inline-flex;
  align-items: center;
  width: var(--app-size-touch);
  height: var(--app-space-24);
  padding: var(--app-space-2);
  border: 0;
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-neutral-strong);
  transition: background-color var(--app-duration-fast) var(--app-ease-standard);
}
.nw-switch--on {
  background: var(--app-color-background-neutral-bold);
}
.nw-switch-thumb {
  width: var(--app-space-20);
  height: var(--app-space-20);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  transform: translateX(0);
  transition: transform var(--app-duration-fast) var(--app-ease-standard);
}
.nw-switch--on .nw-switch-thumb {
  transform: translateX(var(--app-space-20));
}
.nw-feed {
  display: grid;
  gap: var(--app-space-24);
}
.nw-feed-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-inline-gap);
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-feed-clear {
  padding: var(--app-space-2) var(--app-space-8);
  border: 0;
  border-radius: var(--app-radius-xs);
  background: var(--app-color-background-brand-subtle);
  color: var(--app-color-text-on-brand-subtle);
  font: var(--app-font-caption);
  font-weight: 600;
}
.nw-map-fab {
  position: sticky;
  bottom: var(--app-space-16);
  align-self: center;
  z-index: 22;
  display: inline-flex;
  align-items: center;
  gap: var(--app-inline-gap);
  min-height: var(--app-size-control-sm);
  padding: 0 var(--app-space-16);
  border: 0;
  border-radius: var(--app-radius-control);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
  font: var(--app-font-caption);
  font-weight: 600;
  box-shadow: var(--app-shadow-raised);
}
.nw-map-fab--map {
  position: static;
  margin-top: var(--app-space-4);
}
.nw-empty-filter {
  display: grid;
  justify-items: center;
  gap: var(--app-inline-gap);
  padding: var(--app-space-32) var(--app-card-padding);
  text-align: center;
}
.nw-empty-filter span {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
.nw-filter-sheet {
  display: grid;
  gap: var(--app-space-16);
}
.nw-f-sec {
  display: grid;
  gap: var(--app-space-12);
}
.nw-f-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-group-gap);
  padding-top: var(--app-space-12);
  border-top: 1px solid var(--app-color-border-subtle);
}
.nw-f-row small {
  display: block;
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-price-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-inline-gap);
}
.nw-chip {
  padding: var(--app-space-8) var(--app-space-12);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface);
  color: var(--app-color-text);
  font: var(--app-font-caption);
  font-weight: 600;
}
.nw-chip--on {
  border-color: var(--app-color-border-bold);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
}
.nw-f-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.nw-sheet-p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}

/* ---- Design B: photo-first ---- */
.pf-explore {
  position: relative;
  flex: none;
  padding-bottom: 0;
  overflow: hidden;
  background: var(--app-color-background-neutral-bold);
}
.pf-top {
  position: absolute;
  inset: 0 0 auto;
  z-index: 15;
  display: grid;
  gap: var(--app-space-12);
  padding: calc(var(--app-safe-top) + var(--app-space-4)) var(--app-screen-margin) var(--app-space-24);
  background: linear-gradient(to bottom, var(--app-color-overlay), transparent);
  pointer-events: none;
}
.pf-explore--plain {
  background: var(--app-color-surface);
}
.pf-explore--plain .pf-top {
  background: var(--app-color-surface);
}
.pf-top > * {
  pointer-events: auto;
}
.pf-search {
  border: 0;
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface-frosted);
  box-shadow: var(--app-shadow-floating);
  /* No backdrop blur over the photograph: in Chrome it breaks the phone screen's rounded
     corners (white squares). The frosted fill is near-opaque, so the blur barely showed. */
}
.pf-search .nw-search-hit {
  padding-left: var(--app-space-16);
}
.pf-search .nw-filter-trigger {
  padding-right: var(--app-space-16);
}
.pf-chips {
  pointer-events: auto;
}
.pf-chip {
  border-color: transparent;
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface-frosted);
  color: var(--app-color-text);
}
.pf-chip--active {
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
}
.pf-offline {
  margin: 0;
}
.pf-body {
  height: 100%;
}
.pf-feed {
  position: relative;
  height: 100%;
  overflow: hidden;
  touch-action: none;
  user-select: none;
  outline: none;
}
.pf-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
/* The fixed slide: the next photo comes up from below as the current one lifts away (the
   previous one, the other way), on the platform's standard push curve. */
.pf-next-enter-active,
.pf-next-leave-active,
.pf-prev-enter-active,
.pf-prev-leave-active {
  transition: transform 420ms cubic-bezier(0.32, 0.72, 0, 1);
}
.pf-next-enter-from {
  transform: translateY(100%);
}
.pf-next-leave-to {
  transform: translateY(-30%);
}
.pf-prev-enter-from {
  transform: translateY(-100%);
}
.pf-prev-leave-to {
  transform: translateY(30%);
}
.pf-next-enter-active,
.pf-prev-enter-active {
  z-index: 1;
}
/* The details fade out and the new stay's fade in, rising a little, while the photo slides. */
.pf-swap-enter-active {
  transition: opacity 220ms ease-out, transform 220ms ease-out;
}
.pf-swap-leave-active {
  transition: opacity 140ms ease-in;
}
.pf-swap-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.pf-swap-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .pf-next-enter-active,
  .pf-next-leave-active,
  .pf-prev-enter-active,
  .pf-prev-leave-active {
    transition: opacity 200ms ease;
  }
  .pf-next-enter-from,
  .pf-next-leave-to,
  .pf-prev-enter-from,
  .pf-prev-leave-to {
    transform: none;
    opacity: 0;
  }
}
.pf-shade {
  position: absolute;
  z-index: 2;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(to top, var(--app-color-overlay) 0%, transparent 55%),
    linear-gradient(to top, var(--app-color-overlay) 0%, transparent 32%);
}
.pf-info {
  position: absolute;
  z-index: 2;
  inset: auto 0 0;
  display: flex;
  align-items: flex-end;
  gap: var(--app-space-12);
  padding: 0 var(--app-screen-margin) calc(var(--app-space-64) + var(--app-space-8));
}
.pf-open {
  flex: 1;
  min-width: 0;
  display: grid;
  justify-items: start;
  gap: var(--app-space-4);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--app-color-text-inverse);
  text-align: left;
}
.pf-tag {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  margin-bottom: var(--app-space-4);
  padding: var(--app-space-4) var(--app-space-8);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface-frosted);
  color: var(--app-color-text);
  font: var(--app-font-caption);
  font-weight: 600;
}
.pf-place {
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
  color: var(--app-color-text-inverse);
}
.pf-sub {
  font: var(--app-font-subhead);
  color: var(--app-color-text-inverse);
}
.pf-meta {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  font: var(--app-font-subhead);
  color: var(--app-color-text-inverse);
}
.pf-price {
  margin-top: var(--app-space-4);
  font: var(--app-font-subhead);
  color: var(--app-color-text-inverse);
}
.pf-price strong {
  font: var(--app-font-title-3);
  color: var(--app-color-text-inverse);
}
.pf-heart {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-touch);
  height: var(--app-size-touch);
  border: 0;
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface-frosted);
  color: var(--app-color-text);
  box-shadow: var(--app-shadow-floating);
}
.pf-heart--saved {
  color: var(--app-color-text-brand);
}
/* Without the photographs (map, a loading or failed feed, no match) the page is white and
   starts under the floating search. */
.pf-map,
.pf-empty,
.pf-body--plain {
  height: 100%;
  padding: var(--pf-top) var(--app-screen-margin) var(--app-space-64);
  background: var(--app-color-surface);
}
.pf-empty {
  align-content: center;
}
.pf-map-fab {
  position: absolute;
  bottom: var(--app-space-16);
  left: 50%;
  transform: translateX(-50%);
  margin: 0;
}
</style>
