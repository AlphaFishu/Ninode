<script setup lang="ts">
import { computed } from "vue";
import { farnestIcons } from "../icons";

defineOptions({ name: "FarnestIcon" });

const props = withDefaults(
  defineProps<{
    role: string;
    size?: number;
    strokeWidth?: number;
    filled?: boolean;
  }>(),
  {
    size: 20,
    strokeWidth: 1.85,
    filled: false,
  },
);

const iconComp = computed(() => farnestIcons[props.role] ?? farnestIcons.info);
</script>

<template>
  <component
    :is="iconComp"
    v-if="typeof iconComp !== 'string'"
    :size="size"
    :stroke-width="strokeWidth"
    :filled="filled"
  />
  <img v-else :src="iconComp" :width="size" :height="size" alt="" aria-hidden="true" />
</template>
