<script setup lang="ts">
import { ref, watch } from "vue";
import NestwayIcon from "../components/NestwayIcon.vue";
import NestwayListingCard from "../components/NestwayListingCard.vue";
import NestwayListRow from "../components/NestwayListRow.vue";
import NestwayBanner from "../components/NestwayBanner.vue";
import NestwayButton from "../components/NestwayButton.vue";
import NestwayBadge from "../components/NestwayBadge.vue";
import NestwaySectionSlot from "../components/NestwaySectionSlot.vue";

defineOptions({ name: "NestwayComponentsGallery" });

const props = defineProps<{ resetSignal?: number }>();

const activeCat = ref("design");
const cardSaved = ref(true);
const showTotal = ref(false);
const bannerVisible = ref(true);
const slotState = ref<"ready" | "loading" | "empty" | "error">("ready");

const categories = [
  { id: "all", label: "All stays", icon: "cat-all" },
  { id: "design", label: "Design", icon: "cat-design" },
  { id: "onsen", label: "Onsen", icon: "cat-onsen" },
  { id: "cabins", label: "Cabins", icon: "cat-cabins" },
  { id: "beach", label: "Coastal", icon: "cat-beach" },
];

watch(
  () => props.resetSignal,
  () => {
    activeCat.value = "design";
    cardSaved.value = true;
    showTotal.value = false;
    bannerVisible.value = true;
    slotState.value = "ready";
  },
);
</script>

<template>
  <div class="ag-stack">
    <section id="nw-search-pill" class="ag-section">
      <div class="ag-head">
        <h3>Split search dock &amp; category chips</h3>
        <p>Farnest's clean white-bordered 14 px rounded-rectangle search dock (no tinted box or shadow) integrates destination, trip summary, and an inline Filter action above monochrome B&amp;W category chips.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <div class="ag-search-frame">
          <div class="ag-dock">
            <div class="ag-dock-hit">
              <span class="ag-dock-ico">
                <NestwayIcon role="nav-search" :size="17" :stroke-width="2.2" />
              </span>
              <div>
                <strong>Where are you headed?</strong>
                <small>3 nights · 2 guests</small>
              </div>
            </div>
            <span class="ag-dock-div" aria-hidden="true" />
            <button type="button" class="ag-dock-filter" aria-label="Filters">
              <NestwayIcon role="filter" :size="15" :stroke-width="2" />
              <span>Filter</span>
            </button>
          </div>
          <div class="ag-chip-strip">
            <button
              v-for="cat in categories"
              :key="cat.id"
              type="button"
              class="ag-chip-btn"
              :class="{ 'ag-chip-btn--on': activeCat === cat.id }"
              @click="activeCat = cat.id"
            >
              <NestwayIcon :role="cat.icon" :size="15" />
              <span>{{ cat.label }}</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <section id="nw-listing-card" class="ag-section">
      <div class="ag-head">
        <h3>Listing photo card</h3>
        <p>1:1 editorial square photography, frosted rounded-rectangle Guest pick tag, frosted square save toggle, Evergreen star rating, and aligned dates + nightly/total price row.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <div class="ag-row" style="margin-bottom: 14px">
          <NestwayButton size="sm" variant="outline" @click="showTotal = !showTotal">
            {{ showTotal ? "Showing total (3 nights)" : "Showing nightly rate" }}
          </NestwayButton>
          <NestwayButton size="sm" variant="ghost" @click="cardSaved = !cardSaved">
            {{ cardSaved ? "Saved in Wishlists" : "Unsaved" }}
          </NestwayButton>
        </div>
        <div class="ag-card-grid">
          <NestwayListingCard
            image="/assets/products/nestway/kyoto-machiya.webp"
            location="Higashiyama, Kyoto"
            subtitle="Restored cedar machiya · Moss garden"
            dates="May 14 – 17"
            :price-night="245"
            :nights="3"
            :rating="4.97"
            :guest-favorite="true"
            :saved="cardSaved"
            :show-total="showTotal"
            @toggle-save="cardSaved = !cardSaved"
          />
          <NestwayListingCard
            image="/assets/products/nestway/hakone-onsen.webp"
            location="Gora, Hakone"
            subtitle="Natural hot spring · Mountain views"
            dates="May 22 – 25"
            :price-night="340"
            :nights="3"
            :rating="4.95"
            :guest-favorite="true"
            :saved="false"
            :show-total="showTotal"
          />
        </div>
      </div>
    </section>

    <section id="nw-list-rows" class="ag-section">
      <div class="ag-head">
        <h3>List rows &amp; disclosures</h3>
        <p>Hairline-separated profile, amenity, and booking summary rows with leading icons and optional badges.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <NestwayListRow icon="key" title="Self check-in" subtitle="Check yourself in with the smart keypad." />
        <NestwayListRow icon="shield-check" title="Identity verification" subtitle="Government ID confirmed">
          <template #trailing>
            <NestwayBadge tone="positive">Verified</NestwayBadge>
          </template>
        </NestwayListRow>
        <NestwayListRow icon="card" title="Payments &amp; payouts" subtitle="Apple Pay default" value="$50 credit" disclosure />
      </div>
    </section>

    <section id="nw-banners" class="ag-section">
      <div class="ag-head">
        <h3>Banners &amp; section slot states</h3>
        <p>Inline notices for rare finds, free cancellation, and declined dates, plus per-section Ready / Loading / Empty / Error slot fallbacks.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <div class="ag-v">
          <NestwayBanner
            v-if="bannerVisible"
            tone="brand"
            title="This is a rare find"
            body="Kenji's Kyoto machiya is usually booked 6 weeks in advance."
            action-label="Check dates"
            dismissible
            @dismiss="bannerVisible = false"
          />
          <NestwayButton v-else size="sm" variant="outline" @click="bannerVisible = true">
            Restore dismissed banner
          </NestwayButton>
          <NestwayBanner
            tone="positive"
            title="Free cancellation before May 9"
            body="Full refund if your travel plans change."
          />
          <NestwayBanner
            tone="danger"
            title="Selected dates are no longer available"
            body="Try shifting check-in by one day or explore similar homes nearby."
          />
        </div>

        <div id="nw-section-slots" class="ag-slot-demo">
          <div class="ag-row" style="margin-bottom: 10px">
            <NestwayButton
              v-for="s in (['ready', 'loading', 'empty', 'error'] as const)"
              :key="s"
              size="sm"
              :variant="slotState === s ? 'primary' : 'outline'"
              @click="slotState = s"
            >
              {{ s }}
            </NestwayButton>
          </div>
          <NestwaySectionSlot :state="slotState" @retry="slotState = 'ready'">
            <div class="ag-slot-ok">
              <strong>Explore stay feed ready</strong>
              <span>13 curated homes loaded cleanly for your search criteria.</span>
            </div>
          </NestwaySectionSlot>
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
.ag-search-frame {
  max-width: 393px;
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
}
.ag-dock {
  display: flex;
  align-items: center;
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
  overflow: hidden;
}
.ag-dock-hit {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
}
.ag-dock-ico {
  color: var(--app-color-text);
  display: inline-flex;
}
.ag-dock-hit strong {
  display: block;
  font-size: 14px;
}
.ag-dock-hit small {
  font-size: 12px;
  color: var(--app-color-text-tertiary);
}
.ag-dock-div {
  width: 1px;
  height: 24px;
  background: var(--app-color-border);
}
.ag-dock-filter {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 10px 12px;
  border: 0;
  background: transparent;
  font-size: 12px;
  font-weight: 600;
}
.ag-chip-strip {
  display: flex;
  gap: 8px;
  overflow-x: auto;
}
.ag-chip-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 11px;
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface);
  color: var(--app-color-text-secondary);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
.ag-chip-btn--on {
  border-color: var(--app-color-border-bold);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
}
.ag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ag-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 280px));
  gap: 18px;
}
.ag-v {
  display: grid;
  gap: 10px;
}
.ag-slot-demo {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid #E6ECE9;
}
.ag-slot-ok {
  display: grid;
  gap: 2px;
  padding: 14px;
  border: 1px solid #E6ECE9;
  border-radius: 12px;
  background: #F3F6F4;
  font-size: 13.5px;
}
.ag-slot-ok span {
  color: #66706B;
}
</style>
