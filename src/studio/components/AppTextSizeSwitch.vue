<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../platform/app/context";
import { UiSegmented } from "../ui";

defineOptions({ name: "StudioAppTextSizeSwitch" });

const studio = useStudioContext();

const steps = computed(() => studio.designSystem.textSizeSteps ?? []);
// Short in the pill (R, L, XL); the full name on hover, as the phone's accessibility setting it
// stands for (owner, 2026-12-12).
const SHORT: Record<string, string> = { Regular: "R", Large: "L" };
const FULL: Record<string, string> = { L: "Large", XL: "Extra Large" };
const items = computed(() =>
  steps.value.map((step) => ({
    id: step.id,
    label: SHORT[step.label] ?? step.label,
    title: FULL[step.label] ?? step.label,
    tip: `Accessibility Text: ${FULL[step.label] ?? step.label}`,
  })),
);
</script>

<template>
  <UiSegmented
    v-if="steps.length > 1"
    :items="items"
    :model-value="studio.textSize.value"
    size="sm"
    aria-label="Phone text size"
    @update:model-value="studio.setTextSize"
  />
</template>
