<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../app/context";
import type { ProductPack } from "../app/types";

/**
 * The product's own icon (`appIcon`) at a small size, drawn the way the home screen draws it on
 * this system: iOS uses `image` in Apple's continuous-corner outline, Android uses
 * `androidImage ?? image` in a circle. Draws nothing without `appIcon`: the caller then shows the
 * name's first letter.
 */
defineOptions({ name: "StudioOsAppIcon" });

const props = defineProps<{ size: number }>();

const studio = useStudioContext();
const appIcon = computed(() => studio.pack.appIcon as ProductPack["appIcon"]);
const isIos = computed(() => studio.os.platform.value === "ios");
const src = computed(() => {
  const icon = appIcon.value;
  if (!icon) return "";
  return isIos.value ? icon.image : (icon.androidImage ?? icon.image);
});
</script>

<template>
  <span
    v-if="src"
    class="os-app-icon"
    :class="isIos ? 'os-app-icon--ios' : 'os-app-icon--android'"
    :style="{ width: `${props.size}px`, height: `${props.size}px` }"
  >
    <img class="os-app-icon-image" :src="src" alt="" />
  </span>
</template>

<style scoped>
.os-app-icon {
  position: relative;
  flex: none;
  display: inline-block;
  overflow: hidden;
}
/* Same outline as the home screen's squircle: radius 25.6% of the side, 60% smoothing. */
.os-app-icon--ios {
  border-radius: 25.6%;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath d='M59.04 0c14.337 0 21.506 0 26.982 2.79a25.6 25.6 0 0 1 11.188 11.188c2.79 5.476 2.79 12.645 2.79 26.982L100 59.04c0 14.337 0 21.506 -2.79 26.982a25.6 25.6 0 0 1 -11.188 11.188c-5.476 2.79 -12.645 2.79 -26.982 2.79L40.96 100c-14.337 0 -21.506 0 -26.982 -2.79a25.6 25.6 0 0 1 -11.188 -11.188c-2.79 -5.476 -2.79 -12.645 -2.79 -26.982L0 40.96c0 -14.337 0 -21.506 2.79 -26.982a25.6 25.6 0 0 1 11.188 -11.188c5.476 -2.79 12.645 -2.79 26.982 -2.79Z'/%3E%3C/svg%3E") center / 100% 100% no-repeat;
}
.os-app-icon--android {
  border-radius: 50%;
}
.os-app-icon-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
}
</style>
