<script setup lang="ts">
import { computed, watch } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import { AppBottomBar } from "../../../../src/platform/app/AppBottomBar";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { FarnestData, StayCategory } from "../data/types";
import { farnestSession } from "../data/session";
import {
  FarnestButton,
  FarnestIcon,
  FarnestListingCard,
  FarnestSectionSlot,
  FarnestSheet,
} from "../../design-system/components";
import FarnestMapView from "../components/FarnestMapView.vue";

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

function openListing(id: string) {
  emit("action", { id: "open-listing", payload: { listingId: id } });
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
  <div class="nw-explore">
    <!-- Sticky Farnest Editorial Search Dock + Category Chips -->
    <div class="nw-explore-header">
      <div
        class="nw-search-dock"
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

      <div class="nw-cat-chips" role="tablist" aria-label="Stay categories">
        <button
          v-for="cat in categories"
          :key="cat.id"
          type="button"
          role="tab"
          class="nw-cat-chip"
          :class="{ 'nw-cat-chip--active': farnestSession.activeCategory === cat.id }"
          :aria-selected="farnestSession.activeCategory === cat.id"
          @click="farnestSession.activeCategory = cat.id"
        >
          <FarnestIcon :role="cat.icon" :size="15" :stroke-width="1.9" />
          <span>{{ cat.label }}</span>
        </button>
      </div>
    </div>

    <!-- Offline notice when OS Airplane/Offline is toggled -->
    <div v-if="studio.os.isOffline.value" class="nw-offline-strip">
      <FarnestIcon role="offline" :size="15" />
      <span>You're offline · Showing cached stays</span>
    </div>

    <div class="nw-explore-body">
      <!-- Compact Editorial Price Mode Bar (hidden when Search cleared dates) -->
      <button
        v-if="!farnestSession.anyDates"
        type="button"
        class="nw-total-strip"
        :aria-pressed="farnestSession.showTotalBeforeTaxes"
        @click="farnestSession.showTotalBeforeTaxes = !farnestSession.showTotalBeforeTaxes"
      >
        <div class="nw-total-copy">
          <strong>Show total for {{ data.search.nights }} nights</strong>
          <span>Includes cleaning and Farnest fees, before taxes</span>
        </div>
        <span class="nw-switch" :class="{ 'nw-switch--on': farnestSession.showTotalBeforeTaxes }">
          <span class="nw-switch-thumb" />
        </span>
      </button>

      <!-- Listing Feed or Interactive Local GeoJSON Map -->
      <FarnestSectionSlot
        :state="studio.sectionScenes.value['explore-feed'] ?? 'ready'"
        empty-title="No matching stays"
        empty-message="Try clearing filters or picking another category."
        @retry="studio.setSectionScene('explore-feed', 'ready')"
      >
        <FarnestMapView
          v-if="farnestSession.mapMode"
          :listings="filteredListings"
          :saved-ids="data.savedIds"
          :nights="data.search.nights"
          :show-total="showTotalPrice"
          @open="openListing"
          @toggle-save="toggleSave"
        />

        <div v-else-if="filteredListings.length" class="nw-feed">
          <div class="nw-feed-meta">
            <span class="nw-num">{{ filteredListings.length }} curated {{ filteredListings.length === 1 ? "stay" : "stays" }}</span>
            <button
              v-if="hasActiveFilter || data.search.destination || farnestSession.activeCategory !== 'all'"
              type="button"
              class="nw-feed-clear"
              @click="resetFilters"
            >
              Reset
            </button>
          </div>
          <FarnestListingCard
            v-for="item in filteredListings"
            :key="item.id"
            :image="item.image"
            :images="item.images"
            :location="item.location"
            :subtitle="item.subtitle"
            :dates="item.dates"
            :price-night="item.priceNight"
            :nights="data.search.nights"
            :rating="item.rating"
            :guest-favorite="item.guestFavorite"
            :saved="data.savedIds.includes(item.id)"
            :show-total="showTotalPrice"
            @open="openListing(item.id)"
            @toggle-save="toggleSave(item.id)"
          />
        </div>

        <div v-else class="nw-empty-filter">
          <strong>No exact matches</strong>
          <span>Adjust your max nightly rate or destination.</span>
          <FarnestButton size="sm" variant="outline" @click="resetFilters">
            Clear all filters
          </FarnestButton>
        </div>
      </FarnestSectionSlot>
    </div>

    <!-- Floating Map toggle (stays fixed above the tab bar while scrolling, including at list bottom) -->
    <AppBottomBar v-if="!farnestSession.mapMode" floating>
      <button
        type="button"
        class="nw-map-fab"
        @click="farnestSession.mapMode = true"
      >
        <FarnestIcon role="map" :size="15" :stroke-width="2" />
        <span>Map view</span>
      </button>
    </AppBottomBar>
    <button
      v-else
      type="button"
      class="nw-map-fab nw-map-fab--map"
      @click="farnestSession.mapMode = false"
    >
      <FarnestIcon role="list" :size="15" :stroke-width="2" />
      <span>List view</span>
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
  margin-bottom: var(--app-space-16);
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
  align-self: center;
  margin-top: var(--app-space-4);
  margin-bottom: 0;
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
</style>
