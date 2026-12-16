<script setup lang="ts">
import { computed, ref } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { FarnestData, StayCategory } from "../data/types";
import { FarnestButton, FarnestListingCard } from "../../design-system/components";

defineOptions({ name: "FarnestWishlistsPage" });

const props = defineProps<{ data: FarnestData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<FarnestData>();

const selectedCollection = ref<"all" | Exclude<StayCategory, "all">>("all");

const savedListings = computed(() => {
  const byId = new Map(props.data.listings.map((item) => [item.id, item]));
  return props.data.savedIds
    .map((id) => byId.get(id))
    .filter((item): item is FarnestData["listings"][number] => Boolean(item));
});

const collections = computed(() => {
  const counts = new Map<string, number>();
  for (const item of savedListings.value) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  }
  const labels: readonly { id: "all" | Exclude<StayCategory, "all">; label: string }[] = [
    { id: "all", label: `All saved (${savedListings.value.length})` },
    { id: "design", label: "Design" },
    { id: "onsen", label: "Onsen" },
    { id: "beach", label: "Coastal" },
    { id: "cabins", label: "Cabins" },
    { id: "city", label: "Cities" },
  ];
  return labels.filter((c) => c.id === "all" || (counts.get(c.id) ?? 0) > 0);
});

const visibleListings = computed(() =>
  selectedCollection.value === "all"
    ? savedListings.value
    : savedListings.value.filter((item) => item.category === selectedCollection.value),
);

function removeSaved(id: string) {
  studio.editPreviewData((cur) => {
    const idx = cur.savedIds.indexOf(id);
    if (idx >= 0) cur.savedIds.splice(idx, 1);
  });
  studio.showToast("Removed from Wishlists");
}
</script>

<template>
  <div class="nw-page">
    <header class="nw-page-head">
      <h1>Wishlists</h1>
      <span v-if="savedListings.length" class="nw-count nw-num">{{ savedListings.length }} saved</span>
    </header>

    <div v-if="savedListings.length" class="nw-wish-chips" role="tablist" aria-label="Saved collections">
      <button
        v-for="col in collections"
        :key="col.id"
        type="button"
        role="tab"
        class="nw-wish-chip"
        :class="{ 'nw-wish-chip--on': selectedCollection === col.id }"
        :aria-selected="selectedCollection === col.id"
        @click="selectedCollection = col.id"
      >
        {{ col.label }}
      </button>
    </div>

    <div v-if="visibleListings.length" class="nw-wish-list">
      <FarnestListingCard
        v-for="item in visibleListings"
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
        :saved="true"
        @open="emit('action', { id: 'open-listing', payload: { listingId: item.id } })"
        @toggle-save="removeSaved(item.id)"
      />
    </div>

    <div v-else class="nw-wish-empty">
      <strong>Create your first wishlist</strong>
      <p>As you search, tap the heart icon to save your favorite architectural stays.</p>
      <FarnestButton variant="ink" size="sm" @click="emit('action', { id: 'open-explore' })">
        Explore stays
      </FarnestButton>
    </div>
  </div>
</template>

<style scoped>
.nw-page {
  display: grid;
  gap: var(--app-space-16);
  padding: 0 var(--app-screen-margin) var(--app-space-32);
}
.nw-page-head {
  position: sticky;
  top: 0;
  z-index: 15;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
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
.nw-count {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-wish-chips {
  display: flex;
  gap: var(--app-inline-gap);
  margin: 0 calc(var(--app-screen-margin) * -1);
  padding: 0 var(--app-screen-margin);
  overflow-x: auto;
  scrollbar-width: none;
}
.nw-wish-chips::-webkit-scrollbar {
  display: none;
}
.nw-wish-chip {
  flex: none;
  padding: var(--app-space-8) var(--app-space-12);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface);
  color: var(--app-color-text-secondary);
  font: var(--app-font-caption);
  font-weight: 600;
  white-space: nowrap;
}
.nw-wish-chip--on {
  border-color: var(--app-color-border-bold);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
}
.nw-wish-list {
  display: grid;
  gap: var(--app-space-24);
}
.nw-wish-empty {
  display: grid;
  justify-items: start;
  gap: var(--app-space-12);
  padding: var(--app-space-20) 0;
}
.nw-wish-empty strong {
  font: var(--app-font-title-3);
}
.nw-wish-empty p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
</style>
