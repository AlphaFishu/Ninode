<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useStudioContext } from "../app/context";

defineOptions({ name: "StudioOsHomeBar" });

export interface GestureProgressPayload {
  active: boolean;
  dragY: number;
  willOpenSwitcher: boolean;
}

const HOME_DRAG_THRESHOLD = 120;

const props = withDefaults(defineProps<{ light?: boolean }>(), { light: false });
const emit = defineEmits<{ "gesture-progress": [payload: GestureProgressPayload] }>();

const studio = useStudioContext();
const os = studio.os;

const isIos = computed(() => os.platform.value === "ios");
const isDragging = ref(false);
const armedForHome = ref(false);

let startX = 0;
let startY = 0;
let currentDragY = 0;
let currentDragX = 0;

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  isDragging.value = true;
  armedForHome.value = false;
  startX = event.clientX;
  startY = event.clientY;
  currentDragX = 0;
  currentDragY = 0;
  emit("gesture-progress", { active: true, dragY: 0, willOpenSwitcher: false });
}

function onPointerMove(event: PointerEvent) {
  if (!isDragging.value) return;
  const scale = studio.phoneScale.value || 1;
  currentDragX = (event.clientX - startX) / scale;
  currentDragY = Math.max(0, (startY - event.clientY) / scale);
  armedForHome.value = currentDragY >= HOME_DRAG_THRESHOLD;

  emit("gesture-progress", {
    active: true,
    dragY: currentDragY,
    willOpenSwitcher: false,
  });
}

function onPointerUp() {
  if (!isDragging.value) return;
  const dy = currentDragY;
  const dx = currentDragX;

  isDragging.value = false;
  armedForHome.value = false;
  currentDragY = 0;
  currentDragX = 0;
  emit("gesture-progress", { active: false, dragY: 0, willOpenSwitcher: false });

  // Deliberate long upward drag goes to the phone Home Screen (never opens Task Switcher)
  if (dy >= HOME_DRAG_THRESHOLD) {
    os.goHome();
    return;
  }

  // Horizontal swipe along the gesture bar quick-switches between open apps
  if (Math.abs(dx) >= 56 && dy < 28) {
    os.quickSwitchApp();
  }
}

onMounted(() => {
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerup", onPointerUp);
  window.removeEventListener("pointercancel", onPointerUp);
});
</script>

<template>
  <!-- Exact Apple HIG / Android 15 Gesture Pill anchored 8px visibly above display bezel (10px inside viewport incl. 2px bezel ring) -->
  <div
    class="os-gesture-bar"
    :class="[
      isIos ? 'os-gesture-bar--ios' : 'os-gesture-bar--android',
      { 'os-gesture-bar--light': props.light, 'os-gesture-bar--armed': armedForHome },
    ]"
  >
    <div
      class="os-gesture-hit"
      role="button"
      tabindex="0"
      aria-label="Gesture bar: drag up to go to phone Home Screen"
      title="Drag up to go to phone Home Screen"
      @pointerdown.prevent="onPointerDown"
      @keydown.enter.prevent="os.goHome()"
      @keydown.space.prevent="os.goHome()"
    >
      <span class="os-gesture-pill" />
    </div>
  </div>
</template>

<style scoped>
.os-gesture-bar {
  display: flex;
  align-items: stretch;
  justify-content: center;
  height: 28px;
  padding: 0;
  margin: 0;
  color: #111827;
  pointer-events: none;
  user-select: none;
}
.os-gesture-bar--android {
  height: 26px;
  color: #1a1c19;
}
.os-gesture-bar--light {
  color: #ffffff;
}
.os-gesture-hit {
  pointer-events: auto;
  display: inline-flex;
  align-items: flex-end;
  justify-content: center;
  width: 210px;
  height: 100%;
  padding-bottom: 10px;
  cursor: grab;
  touch-action: none;
  outline: none;
}
.os-gesture-hit:active {
  cursor: grabbing;
}
.os-gesture-pill {
  width: 134px;
  height: 5px;
  border-radius: 999px;
  background: currentColor;
  opacity: 0.88;
  transition: transform 140ms ease, opacity 140ms ease;
}
.os-gesture-bar--android .os-gesture-pill {
  width: 108px;
  height: 4px;
  opacity: 0.76;
}
.os-gesture-hit:active .os-gesture-pill {
  transform: scaleX(1.04);
  opacity: 1;
}
.os-gesture-bar--armed .os-gesture-pill {
  transform: scaleX(0.84) translateY(-3px);
  opacity: 1;
}
</style>
