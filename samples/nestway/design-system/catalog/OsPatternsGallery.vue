<script setup lang="ts">
import { ref, watch } from "vue";
import NavHeader from "../components/NavHeader.vue";
import TabBar from "../components/TabBar.vue";
import NestwayButton from "../components/NestwayButton.vue";
import NestwaySheet from "../components/Sheet.vue";

defineOptions({ name: "NestwayOsPatternsGallery" });

const props = defineProps<{ resetSignal?: number }>();

const activeTab = ref("explore");
const sheetOpen = ref(false);

const tabs = [
  { id: "explore", label: "Explore" },
  { id: "wishlists", label: "Wishlists" },
  { id: "trips", label: "Trips" },
  { id: "messages", label: "Messages" },
  { id: "profile", label: "Profile" },
];

watch(
  () => props.resetSignal,
  () => {
    activeTab.value = "explore";
    sheetOpen.value = false;
  },
);
</script>

<template>
  <div class="ag-stack">
    <section id="nw-os-chrome" class="ag-section">
      <div class="ag-head">
        <h3>Navigation header &amp; platform safe-area chrome</h3>
        <p>The platform owns the live iOS/Android status bar and home indicator. Normal routes scroll seamlessly behind the transparent status bar; sticky-header routes reserve a 44px solid cap in the header fill, and pushed screens mount NavHeader.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <div class="ag-chrome-demo">
          <div class="ag-safe-band">Platform OS status bar (44px safeTop)</div>
          <NavHeader title="Confirm and pay" can-back />
        </div>
      </div>
    </section>

    <section id="nw-os-tabbar" class="ag-section">
      <div class="ag-head">
        <h3>5-Tab bar &amp; lower safe area</h3>
        <p>Explore, Wishlists, Trips, Messages, and Profile with Evergreen active ink above the platform-owned home indicator inset.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <div class="ag-chrome-demo">
          <TabBar :items="tabs" :active-id="activeTab" @select="activeTab = $event" />
          <div class="ag-safe-band">Platform OS home indicator (34px safeBottom)</div>
        </div>
      </div>
    </section>

    <section id="nw-os-sheets" class="ag-section">
      <div class="ag-head">
        <h3>Sheets, toasts &amp; platform navigation motion</h3>
        <p>iOS uses 350ms UINavigationController parallax push/pop (-28% background shift); Android uses 320ms Material 3 Shared Axis glide + fade-through.</p>
      </div>
      <div class="ag-surface app-ui" data-ds="nestway-ui">
        <div class="ag-motion-grid">
          <div class="ag-motion-card">
            <strong>iOS 18 Navigation</strong>
            <p>350ms · cubic-bezier(0.32, 0.72, 0, 1) · Left-edge shadow + -28% parallax underlayer</p>
          </div>
          <div class="ag-motion-card">
            <strong>Android 15 Material 3</strong>
            <p>320ms · cubic-bezier(0.05, 0.7, 0.1, 1) · Shared Axis X (28px) + emphasized fade</p>
          </div>
        </div>
        <div class="ag-sheet-stage">
          <NestwayButton size="sm" variant="ink" @click="sheetOpen = true">
            Preview Farnest bottom sheet
          </NestwayButton>
          <NestwaySheet :open="sheetOpen" title="Filters" @close="sheetOpen = false">
            <p style="font-size: 14px; color: #3F4A45; margin-bottom: 14px">
              Bottom sheets slide smoothly over the active stay feed with a 36px drag handle and top hairline header.
            </p>
            <NestwayButton variant="ink" block @click="sheetOpen = false">Show 6 stays</NestwayButton>
          </NestwaySheet>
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
.ag-chrome-demo {
  max-width: 393px;
  border: 1px solid #D9E0DC;
  border-radius: 16px;
  overflow: hidden;
  background: #ffffff;
}
.ag-safe-band {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text-secondary);
  font: var(--app-font-caption);
}
.ag-motion-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}
.ag-motion-card {
  display: grid;
  gap: 4px;
  padding: 12px 14px;
  border: 1px solid #E6ECE9;
  border-radius: 12px;
  background: #F3F6F4;
  font-size: 13px;
}
.ag-motion-card p {
  font-size: 12px;
  color: #66706B;
}
.ag-sheet-stage {
  position: relative;
  min-height: 220px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px dashed #D9E0DC;
  border-radius: 14px;
  overflow: hidden;
  background: #F3F6F4;
}
</style>
