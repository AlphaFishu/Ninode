<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { FarnestListing } from "../data/types";
import {
  JAPAN_GEO_LABELS,
  JAPAN_GEO_LINES,
  JAPAN_GEO_POLYGONS,
  LISTING_MAP_COORDS,
  MAP_CANVAS_H,
  MAP_CANVAS_W,
  lineToPath,
  polygonToPath,
  projectGeo,
} from "../data/mapGeo";
import { FarnestIcon } from "../../design-system/components";

defineOptions({ name: "FarnestMapView" });

const props = withDefaults(
  defineProps<{
    listings: readonly FarnestListing[];
    savedIds: readonly string[];
    nights: number;
    showTotal?: boolean;
  }>(),
  {
    showTotal: false,
  },
);

const emit = defineEmits<{
  open: [listingId: string];
  "toggle-save": [listingId: string];
}>();

const studio = useStudioContext();

const viewportRef = ref<HTMLElement | null>(null);
const selectedId = ref<string | null>(props.listings[0]?.id ?? null);

// Camera state in canvas coordinates: panX/panY are offsets of the 1200x920 canvas inside the viewport
const zoom = ref(0.88);
const panX = ref(-420);
const panY = ref(-290);
const isPanning = ref(false);
const isAnimating = ref(false);

let dragStartX = 0;
let dragStartY = 0;
let startPanX = 0;
let startPanY = 0;
let dragMoved = false;

const landPolygons = JAPAN_GEO_POLYGONS.filter((p) => p.kind === "land").map((p) => ({
  id: p.id,
  d: polygonToPath(p.coordinates),
}));
const parkPolygons = JAPAN_GEO_POLYGONS.filter((p) => p.kind === "park").map((p) => ({
  id: p.id,
  d: polygonToPath(p.coordinates),
}));
const waterPolygons = JAPAN_GEO_POLYGONS.filter((p) => p.kind === "water").map((p) => ({
  id: p.id,
  d: polygonToPath(p.coordinates),
}));
const riverLines = JAPAN_GEO_LINES.filter((l) => l.kind === "river").map((l) => ({
  id: l.id,
  d: lineToPath(l.coordinates),
}));
const railLines = JAPAN_GEO_LINES.filter((l) => l.kind === "rail").map((l) => ({
  id: l.id,
  d: lineToPath(l.coordinates),
}));
const highwayLines = JAPAN_GEO_LINES.filter((l) => l.kind === "highway").map((l) => ({
  id: l.id,
  d: lineToPath(l.coordinates),
}));
const projectedLabels = JAPAN_GEO_LABELS.map((lbl) => ({
  ...lbl,
  ...projectGeo(lbl.lon, lbl.lat),
}));

const pins = computed(() =>
  props.listings.map((item, idx) => {
    const coord = LISTING_MAP_COORDS[item.id] ?? [135.5 + (idx % 4) * 0.9, 34.8 + (idx % 3) * 0.5];
    const pt = projectGeo(coord[0], coord[1]);
    return {
      item,
      x: pt.x,
      y: pt.y,
      displayPrice: props.showTotal ? item.priceNight * props.nights : item.priceNight,
    };
  }),
);

const selectedListing = computed(
  () => props.listings.find((l) => l.id === selectedId.value) ?? null,
);

function clampCamera(nextX: number, nextY: number, z: number) {
  const vp = viewportRef.value;
  const vpW = vp?.clientWidth || 355;
  const vpH = vp?.clientHeight || 440;
  const scaledW = MAP_CANVAS_W * z;
  const scaledH = MAP_CANVAS_H * z;
  const minX = Math.min(24, vpW - scaledW - 24);
  const maxX = Math.max(-24, 24);
  const minY = Math.min(24, vpH - scaledH - 24);
  const maxY = Math.max(-24, 24);
  return {
    x: Math.min(maxX, Math.max(minX, nextX)),
    y: Math.min(maxY, Math.max(minY, nextY)),
  };
}

function centerOnPoint(canvasX: number, canvasY: number, nextZoom = zoom.value, animate = true) {
  const vp = viewportRef.value;
  const vpW = vp?.clientWidth || 355;
  const vpH = vp?.clientHeight || 440;
  const targetX = vpW * 0.5 - canvasX * nextZoom;
  const targetY = vpH * 0.38 - canvasY * nextZoom;
  const clamped = clampCamera(targetX, targetY, nextZoom);
  isAnimating.value = animate;
  zoom.value = nextZoom;
  panX.value = clamped.x;
  panY.value = clamped.y;
}

function fitActivePins(animate = true) {
  const list = pins.value;
  if (!list.length) return;
  const avgX = list.reduce((sum, p) => sum + p.x, 0) / list.length;
  const avgY = list.reduce((sum, p) => sum + p.y, 0) / list.length;
  const targetZoom = list.length <= 2 ? 1.35 : list.length <= 4 ? 1.1 : 0.86;
  centerOnPoint(avgX, avgY, targetZoom, animate);
}

function zoomBy(delta: number) {
  const vp = viewportRef.value;
  const vpW = vp?.clientWidth || 355;
  const vpH = vp?.clientHeight || 440;
  const oldZ = zoom.value;
  const nextZ = Math.min(2.2, Math.max(0.62, Math.round((oldZ + delta) * 100) / 100));
  const centerCanvasX = (vpW / 2 - panX.value) / oldZ;
  const centerCanvasY = (vpH / 2 - panY.value) / oldZ;
  const clamped = clampCamera(vpW / 2 - centerCanvasX * nextZ, vpH / 2 - centerCanvasY * nextZ, nextZ);
  isAnimating.value = true;
  zoom.value = nextZ;
  panX.value = clamped.x;
  panY.value = clamped.y;
}

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest(".nw-map-controls, .nw-map-card")) return;
  isPanning.value = true;
  isAnimating.value = false;
  dragMoved = false;
  dragStartX = event.clientX;
  dragStartY = event.clientY;
  startPanX = panX.value;
  startPanY = panY.value;
}

function onPointerMove(event: PointerEvent) {
  if (!isPanning.value) return;
  const phoneScale = studio.phoneScale.value || 1;
  const dx = (event.clientX - dragStartX) / phoneScale;
  const dy = (event.clientY - dragStartY) / phoneScale;
  if (Math.hypot(dx, dy) > 4) {
    dragMoved = true;
  }
  const clamped = clampCamera(startPanX + dx, startPanY + dy, zoom.value);
  panX.value = clamped.x;
  panY.value = clamped.y;
}

function onPointerUp() {
  if (!isPanning.value) return;
  isPanning.value = false;
}

function onWheel(event: WheelEvent) {
  event.preventDefault();
  const delta = event.deltaY < 0 ? 0.14 : -0.14;
  zoomBy(delta);
}

function selectPin(pin: { item: FarnestListing; x: number; y: number }) {
  if (dragMoved) return;
  selectedId.value = pin.item.id;
  centerOnPoint(pin.x, pin.y, Math.max(zoom.value, 0.92), true);
}

watch(
  () => props.listings.map((l) => l.id).join(","),
  () => {
    if (!props.listings.some((l) => l.id === selectedId.value)) {
      selectedId.value = props.listings[0]?.id ?? null;
    }
    fitActivePins(true);
  },
);

onMounted(() => {
  fitActivePins(false);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerup", onPointerUp);
  window.removeEventListener("pointercancel", onPointerUp);
});

const layerStyle = computed(() => ({
  width: `${MAP_CANVAS_W}px`,
  height: `${MAP_CANVAS_H}px`,
  transform: `translate3d(${panX.value}px, ${panY.value}px, 0) scale(${zoom.value})`,
  transition: isAnimating.value ? "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)" : "none",
}));
</script>

<template>
  <div
    ref="viewportRef"
    class="nw-map-viewport"
    :class="{ 'nw-map-viewport--grabbing': isPanning }"
    data-no-drag-scroll
    aria-label="Interactive regional map of stays"
    @pointerdown.stop="onPointerDown"
    @wheel.prevent.stop="onWheel"
  >
    <!-- Pannable & zoomable local GeoJSON vector canvas -->
    <div class="nw-map-canvas" :style="layerStyle">
      <svg
        class="nw-map-svg"
        :width="MAP_CANVAS_W"
        :height="MAP_CANVAS_H"
        :viewBox="`0 0 ${MAP_CANVAS_W} ${MAP_CANVAS_H}`"
        aria-hidden="true"
      >
        <defs>
          <pattern id="nwStreetGrid" width="36" height="36" patternUnits="userSpaceOnUse">
            <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgb(255 255 255 / 55%)" stroke-width="0.9" />
          </pattern>
        </defs>

        <!-- Ocean base -->
        <rect :width="MAP_CANVAS_W" :height="MAP_CANVAS_H" fill="#cbe4f8" />

        <!-- Subtle coastal shelf glow -->
        <g fill="none" stroke="#bcdaf4" stroke-width="18" stroke-linejoin="round">
          <path v-for="poly in landPolygons" :key="'glow-' + poly.id" :d="poly.d" />
        </g>

        <!-- Landmasses -->
        <g fill="#f5f3ee" stroke="#cfd8d3" stroke-width="1.5" stroke-linejoin="round">
          <path v-for="poly in landPolygons" :key="poly.id" :d="poly.d" />
        </g>

        <!-- Subtle urban street texture on land when zoomed in -->
        <g v-if="zoom >= 1.05" fill="url(#nwStreetGrid)" opacity="0.7">
          <path v-for="poly in landPolygons" :key="'grid-' + poly.id" :d="poly.d" />
        </g>

        <!-- National Parks & alpine forests -->
        <g fill="#d7ebd0" stroke="#c3dec0" stroke-width="1" stroke-linejoin="round" opacity="0.9">
          <path v-for="poly in parkPolygons" :key="poly.id" :d="poly.d" />
        </g>

        <!-- Inland Lakes -->
        <g fill="#b8d9f7" stroke="#9fc7ec" stroke-width="1">
          <path v-for="poly in waterPolygons" :key="poly.id" :d="poly.d" />
        </g>

        <!-- Rivers -->
        <g fill="none" stroke="#b5d7f5" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path v-for="line in riverLines" :key="line.id" :d="line.d" />
        </g>

        <!-- Expressway casing + fill -->
        <g fill="none" stroke="#e4c27a" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.85">
          <path v-for="line in highwayLines" :key="'hw-c-' + line.id" :d="line.d" />
        </g>
        <g fill="none" stroke="#fde6a8" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
          <path v-for="line in highwayLines" :key="line.id" :d="line.d" />
        </g>

        <!-- Shinkansen corridors -->
        <g
          fill="none"
          stroke="#7b8aa6"
          stroke-width="1.5"
          stroke-dasharray="5 4"
          stroke-linecap="round"
          stroke-linejoin="round"
          opacity="0.72"
        >
          <path v-for="line in railLines" :key="line.id" :d="line.d" />
        </g>

        <!-- Map Labels -->
        <g class="nw-map-labels">
          <text
            v-for="lbl in projectedLabels"
            :key="lbl.id"
            :x="lbl.x"
            :y="lbl.y"
            :class="`nw-lbl nw-lbl--${lbl.kind}`"
            text-anchor="middle"
          >
            {{ lbl.text }}
          </text>
        </g>
      </svg>

      <!-- Farnest Architectural Pointer-Tag Price Pins -->
      <button
        v-for="pin in pins"
        :key="pin.item.id"
        type="button"
        class="nw-price-pin nw-num"
        :class="{
          'nw-price-pin--selected': pin.item.id === selectedId,
          'nw-price-pin--saved': savedIds.includes(pin.item.id),
        }"
        :style="{
          left: `${pin.x}px`,
          top: `${pin.y}px`,
          transform: `translate(-50%, -100%) scale(${(1 / zoom) * (pin.item.id === selectedId ? 1.12 : 1)})`,
        }"
        :aria-pressed="pin.item.id === selectedId"
        :aria-label="`${pin.item.location} — $${pin.displayPrice}`"
        @click.stop="selectPin(pin)"
      >
        <span>${{ pin.displayPrice.toLocaleString() }}</span>
        <span v-if="savedIds.includes(pin.item.id)" class="nw-pin-dot" aria-hidden="true" />
      </button>
    </div>

    <!-- Top-right floating Zoom & Recenter controls -->
    <div class="nw-map-controls" @pointerdown.stop>
      <button type="button" class="nw-map-ctrl" aria-label="Zoom in" @click="zoomBy(0.25)">
        <FarnestIcon role="plus" :size="15" :stroke-width="2.2" />
      </button>
      <button type="button" class="nw-map-ctrl" aria-label="Zoom out" @click="zoomBy(-0.25)">
        <FarnestIcon role="minus" :size="15" :stroke-width="2.2" />
      </button>
      <button
        type="button"
        class="nw-map-ctrl nw-map-ctrl--sep"
        aria-label="Recenter map"
        title="Recenter stays"
        @click="fitActivePins(true)"
      >
        <FarnestIcon role="location-pin" :size="15" :stroke-width="2" />
      </button>
    </div>

    <!-- Subtle region caption -->
    <span class="nw-map-hint">Drag map to explore · {{ listings.length }} stays</span>

    <!-- Selected Stay Floating Preview Card -->
    <div v-if="selectedListing" class="nw-map-card" @pointerdown.stop>
      <button
        type="button"
        class="nw-map-card-hit"
        @click="emit('open', selectedListing.id)"
      >
        <div class="nw-map-card-img">
          <img :src="selectedListing.image" :alt="selectedListing.location" />
        </div>
        <div class="nw-map-card-copy">
          <div class="nw-map-card-top">
            <strong>{{ selectedListing.location }}</strong>
            <span class="nw-map-card-rating nw-num">
              <FarnestIcon role="star" :size="11" :filled="true" />
              {{ selectedListing.rating.toFixed(2) }}
            </span>
          </div>
          <span class="nw-map-card-sub">{{ selectedListing.title }}</span>
          <div class="nw-map-card-meta">
            <span class="nw-map-card-dates">{{ selectedListing.dates }}</span>
            <span v-if="selectedListing.guestFavorite" class="nw-map-card-gf">Guest pick</span>
          </div>
          <div class="nw-map-card-price nw-num">
            <strong>
              ${{ (showTotal ? selectedListing.priceNight * nights : selectedListing.priceNight).toLocaleString() }}
            </strong>
            <span>{{ showTotal ? `total · ${nights} nights` : "/ night" }}</span>
          </div>
        </div>
      </button>
      <button
        type="button"
        class="nw-map-card-heart"
        :class="{ 'nw-map-card-heart--on': savedIds.includes(selectedListing.id) }"
        :aria-label="savedIds.includes(selectedListing.id) ? 'Remove from wishlists' : 'Save to wishlists'"
        @click.stop="emit('toggle-save', selectedListing.id)"
      >
        <FarnestIcon
          role="heart"
          :size="18"
          :stroke-width="2"
          :filled="savedIds.includes(selectedListing.id)"
        />
      </button>
    </div>
  </div>
</template>

<style scoped>
.nw-map-viewport {
  position: relative;
  width: 100%;
  height: 430px;
  border-radius: var(--app-radius-card);
  border: 1px solid var(--app-color-border-subtle);
  overflow: hidden;
  background: var(--app-color-map-background-water);
  cursor: grab;
  user-select: none;
  touch-action: none;
}
.nw-map-viewport--grabbing {
  cursor: grabbing;
}
.nw-map-canvas {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
  will-change: transform;
}
.nw-map-svg {
  display: block;
  pointer-events: none;
}
.nw-lbl {
  font-family: var(--app-family-text);
  paint-order: stroke;
  stroke: var(--app-color-map-border-label-halo);
  stroke-width: 3px;
  stroke-linejoin: round;
  pointer-events: none;
}
.nw-lbl--city {
  fill: var(--app-color-map-text-city);
  font-size: 13px;
  font-weight: 700;
}
.nw-lbl--region {
  fill: var(--app-color-map-text-region);
  font-size: 11px;
  font-weight: 600;
}
.nw-lbl--peak {
  fill: var(--app-color-map-text-peak);
  font-size: 10.5px;
  font-weight: 600;
}
.nw-lbl--water {
  fill: var(--app-color-map-text-water);
  font-size: 11.5px;
  font-style: italic;
  font-weight: 500;
  stroke: var(--app-color-map-border-water-halo);
}
/* Farnest architectural flag-tag pin: rounded-rectangle tag with bottom pointer notch */
.nw-price-pin {
  position: absolute;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--app-space-4);
  padding: var(--app-space-4) var(--app-space-8);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface);
  color: var(--app-color-text);
  font: var(--app-font-caption);
  font-weight: 700;
  white-space: nowrap;
  box-shadow: var(--app-shadow-floating);
  transform-origin: 50% 100%;
  transition:
    background-color var(--app-duration-fast) var(--app-ease-standard),
    color var(--app-duration-fast) var(--app-ease-standard),
    border-color var(--app-duration-fast) var(--app-ease-standard);
}
.nw-price-pin::after {
  content: "";
  position: absolute;
  bottom: -4px;
  left: 50%;
  width: 7px;
  height: 7px;
  background: inherit;
  border-right: 1px solid var(--app-color-border);
  border-bottom: 1px solid var(--app-color-border);
  transform: translateX(-50%) rotate(45deg);
}
.nw-price-pin:active {
  z-index: 8;
}
.nw-pin-dot {
  width: 5px;
  height: 5px;
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-brand);
}
.nw-price-pin--selected {
  z-index: 10;
  border-color: var(--app-color-border-brand);
  background: var(--app-color-background-brand);
  color: var(--app-color-text-on-brand);
  box-shadow: var(--app-shadow-raised);
}
.nw-price-pin--selected::after {
  border-right-color: var(--app-color-border-brand);
  border-bottom-color: var(--app-color-border-brand);
}
.nw-price-pin--selected .nw-pin-dot {
  background: var(--app-color-surface);
}
.nw-map-controls {
  position: absolute;
  top: var(--app-space-12);
  right: var(--app-space-12);
  z-index: 15;
  display: grid;
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface-frosted);
  box-shadow: var(--app-shadow-floating);
  overflow: hidden;
  border: 1px solid var(--app-color-border-subtle);
}
.nw-map-ctrl {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-sm);
  height: var(--app-size-control-sm);
  border: 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: transparent;
  color: var(--app-color-text);
}
.nw-map-ctrl:last-child {
  border-bottom: 0;
}
.nw-map-ctrl:active {
  background: var(--app-color-surface-sunken);
}
.nw-map-hint {
  position: absolute;
  top: var(--app-space-12);
  left: var(--app-space-12);
  z-index: 14;
  padding: var(--app-space-4) var(--app-space-8);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface-frosted);
  color: var(--app-color-text-secondary);
  font: var(--app-font-caption-small);
  font-weight: 600;
  box-shadow: var(--app-shadow-floating);
  pointer-events: none;
}
.nw-map-card {
  position: absolute;
  right: var(--app-space-12);
  bottom: var(--app-space-12);
  left: var(--app-space-12);
  z-index: 16;
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-raised);
  overflow: hidden;
}
.nw-map-card-hit {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  width: 100%;
  padding: var(--app-space-8) var(--app-space-40) var(--app-space-8) var(--app-space-8);
  border: 0;
  background: transparent;
  text-align: left;
}
.nw-map-card-img {
  position: relative;
  width: 84px;
  height: 84px;
  border-radius: var(--app-radius-xs);
  overflow: hidden;
  flex: none;
  background: var(--app-color-surface-sunken);
}
.nw-map-card-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.nw-map-card-copy {
  flex: 1;
  min-width: 0;
  display: grid;
  align-content: center;
  gap: var(--app-space-2);
}
.nw-map-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-8);
}
.nw-map-card-top strong {
  font: var(--app-font-subhead);
  font-weight: 600;
  color: var(--app-color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-map-card-rating {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  font: var(--app-font-caption);
  font-weight: 600;
  color: var(--app-color-text-on-brand-subtle);
}
.nw-map-card-sub {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-map-card-meta {
  display: flex;
  align-items: center;
  gap: var(--app-space-8);
  min-width: 0;
}
.nw-map-card-dates {
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-map-card-gf {
  flex: none;
  display: inline-flex;
  align-items: center;
  padding: var(--app-space-2) var(--app-space-8);
  border-radius: var(--app-radius-xs);
  border: 1px solid var(--app-color-border-brand-subtle);
  background: var(--app-color-background-brand-subtle);
  color: var(--app-color-text-on-brand-subtle);
  font: var(--app-font-caption-small);
  font-weight: 600;
  white-space: nowrap;
}
.nw-map-card-price {
  display: inline-flex;
  align-items: baseline;
  gap: var(--app-space-4);
  margin-top: var(--app-space-2);
  font: var(--app-font-subhead);
  color: var(--app-color-text);
}
.nw-map-card-price strong {
  font-weight: 700;
}
.nw-map-card-price span {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-map-card-heart {
  position: absolute;
  top: var(--app-space-8);
  right: var(--app-space-8);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-space-32);
  height: var(--app-space-32);
  border: 0;
  border-radius: var(--app-radius-xs);
  background: transparent;
  color: var(--app-color-text-tertiary);
}
.nw-map-card-heart--on {
  color: var(--app-color-text-brand);
}
</style>
