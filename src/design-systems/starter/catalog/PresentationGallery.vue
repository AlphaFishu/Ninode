<script setup lang="ts">
import { ref, watch } from "vue";
import Sheet from "../components/Sheet.vue";
import SheetActions from "../components/SheetActions.vue";
import ErrorPresentation from "../components/ErrorPresentation.vue";
import NavHeader from "../components/NavHeader.vue";
import Toast from "../components/Toast.vue";

defineOptions({ name: "StarterPresentationGallery" });

const props = defineProps<{ resetSignal?: number }>();

const sheetOpen = ref(true);
const toastVisible = ref(true);

function resetLocal() {
  sheetOpen.value = true;
  toastVisible.value = true;
}

watch(() => props.resetSignal, resetLocal);
</script>

<template>
  <div class="st-gallery">
    <section id="starter-sheets" class="st-gal-section">
      <h3>Sheets &amp; toasts</h3>
      <p class="st-gal-lead">In-app sheet wrapped around the platform AppSheet (detents, grabber, scrim, keyboard) with Starter header and footer actions.</p>
      <div class="st-gal-canvas app-ui" data-ds="starter">
        <div class="st-mini-frame">
          <div style="padding: 16px; display: grid; gap: 8px">
            <strong>Underlying page content</strong>
            <button type="button" class="st-btn" @click="sheetOpen = true">Reopen sheet</button>
            <button type="button" class="st-btn" @click="toastVisible = !toastVisible">
              Toggle toast
            </button>
          </div>
          <Sheet :open="sheetOpen" title="Confirm change" @close="sheetOpen = false">
            <p>Sheets render inside the rounded device clip and own the lower safe area.</p>
            <template #actions>
              <SheetActions>
                <button
                  type="button"
                  class="st-btn st-btn--primary st-btn--block"
                  @click="sheetOpen = false"
                >
                  Confirm
                </button>
              </SheetActions>
            </template>
          </Sheet>
          <Toast v-if="toastVisible && !sheetOpen" title="Saved locally" />
        </div>
      </div>
    </section>

    <section id="starter-errors" class="st-gal-section">
      <h3>Error presentations</h3>
      <p class="st-gal-lead">Whole-page error vs sheet overlay over retained content.</p>
      <div class="st-gal-canvas app-ui" data-ds="starter">
        <div class="st-two-col">
          <div class="st-mini-frame">
            <ErrorPresentation kind="offline" placement="page" :on-retry="() => {}" />
          </div>
          <div class="st-mini-frame">
            <div style="padding: 16px">Retained page content underneath</div>
            <ErrorPresentation
              kind="load-error-sheet"
              placement="sheet"
              :on-retry="() => {}"
              :on-close="() => {}"
            />
          </div>
        </div>
      </div>
    </section>

    <section id="starter-os-chrome" class="st-gal-section">
      <h3>Navigation header &amp; platform OS chrome</h3>
      <p class="st-gal-lead">
        The platform renders the live iOS/Android status bar, home indicator, keyboard, and sheet
        mechanics. The design system supplies only in-app navigation chrome (NavHeader and TabBar).
      </p>
      <div class="st-gal-canvas app-ui" data-ds="starter">
        <div class="st-chrome-sample">
          <div class="st-safe-band">Platform OS status bar (44 px safeTop)</div>
          <NavHeader title="Pushed screen" :can-back="true" :can-close="true" />
          <div style="height: 40px" />
          <div class="st-safe-band">Platform OS home indicator (34 px safeBottom)</div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.st-gallery {
  display: grid;
  gap: 28px;
}
.st-gal-section {
  display: grid;
  gap: 10px;
  scroll-margin-top: 76px;
}
.st-gal-section h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}
.st-gal-lead {
  margin: 0;
  font-size: 13px;
  opacity: 0.72;
}
.st-gal-canvas {
  padding: 20px;
  border: 1px solid #d8dce3;
  border-radius: 10px;
}
.st-two-col {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
}
.st-mini-frame {
  position: relative;
  height: 320px;
  border: 1px solid #d8dce3;
  border-radius: 14px;
  overflow: hidden;
  background: #ffffff;
}
.st-chrome-sample {
  max-width: 390px;
  border: 1px solid #d8dce3;
  border-radius: 14px;
  overflow: hidden;
  background: #ffffff;
}
.st-safe-band {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text-secondary);
  font: var(--app-font-caption);
}
</style>
