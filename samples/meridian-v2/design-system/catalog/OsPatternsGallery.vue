<script setup lang="ts">
import { ref, watch } from "vue";
import NavHeader from "../components/NavHeader.vue";
import TabBar from "../components/TabBar.vue";
import MeridianButton from "../components/MeridianButton.vue";
import MeridianSheet from "../components/Sheet.vue";
import MeridianToast from "../components/Toast.vue";

defineOptions({ name: "MeridianOsPatternsGallery" });

const props = defineProps<{ resetSignal?: number }>();
const activeTab = ref("book");
const sheetOpen = ref(false);
const toastVisible = ref(true);

const tabs = [
  { id: "book", label: "Book" },
  { id: "trips", label: "Trips" },
  { id: "scan", label: "Scan" },
  { id: "passes", label: "Pass" },
  { id: "profile", label: "Profile" },
];

watch(
  () => props.resetSignal,
  () => {
    activeTab.value = "book";
    sheetOpen.value = false;
    toastVisible.value = true;
  },
);
</script>

<template>
  <div class="mv-gal">
    <section id="mv-os-chrome" class="mv-gal-sec">
      <h3>Navigation header &amp; safe areas</h3>
      <p>Pushed screens render NavHeader beneath the platform-owned OS status bar.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-chrome-box">
          <div class="mv-safe">Platform OS status bar (44px)</div>
          <NavHeader title="Boarding pass" can-back />
          <NavHeader title="Zurich to London" subtitle="Mon May 18 – Mon May 25 · 1 adult" can-back />
        </div>
      </div>
    </section>

    <section id="mv-os-tabbar" class="mv-gal-sec">
      <h3>5-Tab airline navigation with center Scan FAB</h3>
      <p>Book, Trips, raised floating center Scan circle, Pass wallet, and Profile above the home indicator.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-chrome-box mv-chrome-box--tab">
          <TabBar :items="tabs" :active-id="activeTab" @select="activeTab = $event" />
          <div class="mv-safe">Platform OS home indicator (34px)</div>
        </div>
      </div>
    </section>

    <section id="mv-os-sheets" class="mv-gal-sec">
      <h3>Sheets &amp; toasts</h3>
      <p>Right-aligned close button on bottom sheets and dynamic bottom clearance on toasts.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-stage">
          <div class="mv-stage-btns">
            <MeridianButton size="sm" variant="ink" @click="sheetOpen = true">Open sheet</MeridianButton>
            <MeridianButton size="sm" variant="outline" @click="toastVisible = !toastVisible">
              {{ toastVisible ? "Hide toast" : "Show toast" }}
            </MeridianButton>
          </div>
          <MeridianToast v-if="toastVisible && !sheetOpen" title="Gate E24 cleared · Welcome aboard" />
          <MeridianSheet :open="sheetOpen" title="Select airport" @close="sheetOpen = false">
            <p class="mv-sheet-copy">Sheets inherit platform drag-to-dismiss, detents, and safe-area padding.</p>
            <MeridianButton variant="primary" block @click="sheetOpen = false">Done</MeridianButton>
          </MeridianSheet>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.mv-gal {
  display: grid;
  gap: 32px;
}
.mv-gal-sec {
  display: grid;
  gap: 8px;
  scroll-margin-top: 84px;
}
.mv-gal-sec h3 {
  font-size: 18px;
  font-weight: 600;
}
.mv-gal-sec p {
  font-size: 13px;
  opacity: 0.72;
}
.mv-gal-surface {
  padding: var(--app-space-20);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface-page);
}
.mv-chrome-box {
  max-width: 393px;
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-card);
  overflow: hidden;
  background: var(--app-color-surface);
}
/* A cut from the bottom of the phone: straight top edge, the phone's rounded bottom corners. It
   does not clip, so the raised Scan button can stand above the cut; the home band follows the
   corners itself. */
.mv-chrome-box--tab {
  overflow: visible;
  margin-top: var(--app-space-20);
  border-top: 0;
  border-radius: 0 0 var(--app-radius-card) var(--app-radius-card);
}
.mv-chrome-box--tab .mv-safe {
  border-radius: 0 0 calc(var(--app-radius-card) - 1px) calc(var(--app-radius-card) - 1px);
}
.mv-safe {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text-secondary);
  font: var(--app-font-caption);
}
.mv-stage {
  position: relative;
  min-height: 220px;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: var(--app-space-24);
  border: 1px dashed var(--app-color-border);
  border-radius: var(--app-radius-card);
  overflow: hidden;
  background: var(--app-color-surface);
}
.mv-stage-btns {
  display: flex;
  gap: var(--app-space-8);
}
.mv-sheet-copy {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
  margin-bottom: var(--app-space-16);
}
</style>
