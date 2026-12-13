<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue";
import LoadingButton from "../components/LoadingButton.vue";
import Skeleton from "../components/Skeleton.vue";

defineOptions({ name: "StarterControlsGallery" });

const props = defineProps<{ resetSignal?: number }>();

const sampleText = ref("Editable sample input");
const buttonLoading = ref(false);
const clickCount = ref(0);
let timer: ReturnType<typeof setTimeout> | undefined;

function simulateSubmit() {
  if (buttonLoading.value) return;
  buttonLoading.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => {
    buttonLoading.value = false;
    clickCount.value += 1;
  }, 600);
}

function resetLocal() {
  clearTimeout(timer);
  sampleText.value = "Editable sample input";
  buttonLoading.value = false;
  clickCount.value = 0;
}

watch(() => props.resetSignal, resetLocal);

onBeforeUnmount(() => {
  clearTimeout(timer);
});
</script>

<template>
  <div class="st-gallery">
    <section id="starter-buttons" class="st-gal-section">
      <h3>Buttons</h3>
      <p class="st-gal-lead">Primary, secondary, disabled, and in-place loading button states.</p>
      <div class="st-gal-canvas app-ui" data-ds="starter">
        <div class="st-row-wrap">
          <LoadingButton :loading="buttonLoading" @click="simulateSubmit">
            Primary ({{ clickCount }})
          </LoadingButton>
          <LoadingButton :primary="false" @click="clickCount++">Secondary</LoadingButton>
          <LoadingButton :disabled="true">Disabled</LoadingButton>
          <LoadingButton :loading="true">Loading</LoadingButton>
        </div>
      </div>
    </section>

    <section id="starter-inputs" class="st-gal-section">
      <h3>Fields</h3>
      <p class="st-gal-lead">Direct text input with isolated local state.</p>
      <div class="st-gal-canvas app-ui" data-ds="starter">
        <div style="display: grid; gap: 10px; max-width: 340px">
          <input v-model="sampleText" class="st-input" aria-label="Sample input" />
          <input class="st-input" value="Disabled field" disabled aria-label="Disabled sample input" />
        </div>
      </div>
    </section>

    <section id="starter-loading" class="st-gal-section">
      <h3>Loading &amp; skeleton</h3>
      <p class="st-gal-lead">Placeholder loading bars used while screen content loads.</p>
      <div class="st-gal-canvas app-ui" data-ds="starter">
        <div style="max-width: 340px; border: 1px solid #d8dce3; border-radius: 10px">
          <Skeleton :lines="3" />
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
.st-row-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}
</style>
