<script setup lang="ts">
import { computed } from "vue";
import { meridianIcons } from "../icons";

defineOptions({ name: "MeridianIcon" });

const props = withDefaults(
  defineProps<{
    role: string;
    size?: number;
    strokeWidth?: number;
    filled?: boolean;
  }>(),
  {
    size: 20,
    strokeWidth: 1.8,
    filled: false,
  },
);

const iconComp = computed(() => meridianIcons[props.role] ?? meridianIcons.info);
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
