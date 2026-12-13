<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../platform/app/context";
import { UiSelect, UiTooltip } from "../ui";
import type { SelectGroup, SelectOption } from "../ui/Select.vue";

defineOptions({ name: "StudioDeviceSizePicker" });

const studio = useStudioContext();

const tip = computed(
  () => `Phone: ${studio.device.value.name} (${studio.device.value.w} × ${studio.device.value.h} px)`,
);

const hasPlatforms = computed(() => studio.devices.some((d) => Boolean(d.platform)));

const groups = computed<SelectGroup[] | undefined>(() => {
  if (!hasPlatforms.value) return undefined;
  const ios = studio.devices.filter((d) => d.platform === "ios");
  const android = studio.devices.filter((d) => d.platform === "android");
  const other = studio.devices.filter((d) => !d.platform);
  const result: SelectGroup[] = [];
  if (ios.length) {
    result.push({
      label: "iOS",
      options: ios.map((d) => ({
        value: d.id,
        label: d.name,
        detail: `${d.w} × ${d.h} px`,
        badge: "iOS",
      })),
    });
  }
  if (android.length) {
    result.push({
      label: "Android",
      options: android.map((d) => ({
        value: d.id,
        label: d.name,
        detail: `${d.w} × ${d.h} px`,
        badge: "Android",
      })),
    });
  }
  if (other.length) {
    result.push({
      label: "Other",
      options: other.map((d) => ({
        value: d.id,
        label: d.name,
        detail: `${d.w} × ${d.h} px`,
      })),
    });
  }
  return result;
});

const flatOptions = computed<SelectOption[] | undefined>(() =>
  hasPlatforms.value
    ? undefined
    : studio.devices.map((d) => ({
        value: d.id,
        label: d.name,
        detail: `${d.w} × ${d.h} px`,
      })),
);
</script>

<template>
  <div class="studio-tool-group studio-device-picker">
    <UiTooltip :text="tip">
      <UiSelect
        :model-value="studio.device.value.id"
        :groups="groups"
        :options="flatOptions"
        size="sm"
        aria-label="Phone model and resolution"
        @update:model-value="studio.setDevice"
      />
    </UiTooltip>
  </div>
</template>
