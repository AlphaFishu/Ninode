<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

defineOptions({ name: "StudioCatalogPreview" });

const props = withDefaults(
  defineProps<{
    width: number;
    height: number;
    maxWidth?: number;
    maxHeight?: number;
    fullDevice?: boolean;
    dsId?: string;
  }>(),
  {
    maxWidth: 420,
    maxHeight: 540,
    fullDevice: false,
  },
);

const hostRef = ref<HTMLElement | null>(null);
const hostWidth = ref(props.maxWidth);
const viewportHeight = ref(typeof window !== "undefined" ? window.innerHeight : 900);
let observer: ResizeObserver | null = null;

function measure() {
  if (hostRef.value) hostWidth.value = hostRef.value.clientWidth || props.maxWidth;
  if (typeof window !== "undefined") viewportHeight.value = window.innerHeight;
}

onMounted(() => {
  measure();
  if (typeof ResizeObserver !== "undefined" && hostRef.value) {
    observer = new ResizeObserver(measure);
    observer.observe(hostRef.value);
  }
  window.addEventListener("resize", measure);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  window.removeEventListener("resize", measure);
});

const scale = computed(() => {
  const capW = Math.min(props.maxWidth, hostWidth.value);
  const capH = props.fullDevice
    ? Math.min(540, props.maxHeight, Math.max(240, viewportHeight.value - 180))
    : props.maxHeight;
  // Scale down uniformly only — never upscale above 1.
  return Math.min(1, capW / props.width, capH / props.height);
});

const scaledW = computed(() => Math.round(props.width * scale.value));
const scaledH = computed(() => Math.round(props.height * scale.value));
const scalePercent = computed(() => Math.round(scale.value * 100));
</script>

<template>
  <div ref="hostRef" class="ds-preview-wrap" style="width: 100%">
    <div
      :style="{
        width: scaledW + 'px',
        height: scaledH + 'px',
        overflow: 'hidden',
        borderRadius: '10px',
        border: '1px solid var(--studio-border)',
      }"
    >
      <div
        :class="dsId ? 'app-ui' : undefined"
        :data-ds="dsId"
        :style="{
          width: width + 'px',
          height: height + 'px',
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }"
      >
        <slot />
      </div>
    </div>
    <span class="ds-preview-caption">Scale: {{ scalePercent }}% ({{ width }} × {{ height }} px)</span>
  </div>
</template>
