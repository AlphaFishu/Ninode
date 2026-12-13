<script setup lang="ts">
import { ref, watch } from "vue";
import { useStudioContext, type PreviewScaleMode } from "../../platform/app/context";
import { UiSelect } from "../ui";
import type { SelectOption } from "../ui/Select.vue";

defineOptions({ name: "StudioPreviewSizingControls" });

const studio = useStudioContext();

const options: readonly SelectOption[] = [
  { value: "fit", label: "Auto-fit", detail: "Fit available viewport height" },
  { value: "actual", label: "1:1", detail: "Actual CSS pixel size" },
  { value: "height", label: "Height", detail: "Custom pixel height" },
];

const draftHeight = ref(String(studio.previewHeight.value));

watch(
  () => studio.previewHeight.value,
  (val) => {
    draftHeight.value = String(val);
  },
);

function commitHeight() {
  const parsed = Number.parseInt(draftHeight.value, 10);
  if (!Number.isFinite(parsed)) {
    draftHeight.value = String(studio.previewHeight.value);
    return;
  }
  const clamped = Math.min(1600, Math.max(320, parsed));
  studio.previewHeight.value = clamped;
  draftHeight.value = String(clamped);
}
</script>

<template>
  <div class="studio-tool-group">
    <UiSelect
      :model-value="studio.previewScaleMode.value"
      :options="options"
      size="sm"
      aria-label="Preview scale"
      @update:model-value="(val) => (studio.previewScaleMode.value = val as PreviewScaleMode)"
    />
    <input
      v-if="studio.previewScaleMode.value === 'height'"
      v-model="draftHeight"
      type="text"
      inputmode="numeric"
      class="ui-input ui-input--sm ui-input--numeric"
      aria-label="Exact height in pixels (320 to 1600)"
      @blur="commitHeight"
      @keydown.enter="commitHeight"
    />
  </div>
</template>
