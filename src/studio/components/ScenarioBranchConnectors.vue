<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import { useStudioContext } from "../../platform/app/context";
import { activeAppTriggerGroups, activeBranchGroups } from "../scenarios/registry";

defineOptions({ name: "StudioScenarioBranchConnectors" });

const props = defineProps<{
  stageEl: HTMLElement | null;
}>();

const studio = useStudioContext();
const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

interface TriggerTarget {
  id: string;
  y: number;
}

interface LayoutGeometry {
  width: number;
  height: number;
  x0: number;
  y0: number;
  x1: number;
  xMid: number;
  targets: TriggerTarget[];
}

const geo = ref<LayoutGeometry | null>(null);
const hoveredId = ref<string | null>(null);

const triggerBranchCount = computed(() => {
  const groups = [
    ...activeBranchGroups(studio.pack, studio.route.value, studio),
    ...activeAppTriggerGroups(studio.pack, studio),
  ].filter((g) => !g.defaultPage && g.kind !== "condition" && g.branches.length > 0);
  return groups.reduce((acc, g) => acc + g.branches.length, 0);
});

function routeFullPath(x0: number, y0: number, xMid: number, x1: number, yTarget: number): string {
  const dy = yTarget - y0;
  if (Math.abs(dy) < 2) {
    return `M ${x0} ${y0} H ${x1}`;
  }
  const dir = dy > 0 ? 1 : -1;
  const r = Math.min(8, Math.abs(dy) / 2, (xMid - x0) * 0.45, (x1 - xMid) * 0.45);
  return `M ${x0} ${y0} H ${xMid - r} Q ${xMid} ${y0} ${xMid} ${y0 + dir * r} V ${yTarget - dir * r} Q ${xMid} ${yTarget} ${xMid + r} ${yTarget} H ${x1}`;
}

interface Segment {
  key: string;
  d: string;
  arrow: boolean;
}

const baseSegments = computed<Segment[]>(() => {
  const g = geo.value;
  if (!g || !g.targets.length) return [];
  const { x0, y0, x1, xMid, targets } = g;

  if (targets.length === 1) {
    return [
      {
        key: `single-${targets[0].id}`,
        d: routeFullPath(x0, y0, xMid, x1, targets[0].y),
        arrow: true,
      },
    ];
  }

  const sorted = [...targets].sort((a, b) => a.y - b.y);
  const yFirst = sorted[0].y;
  const yLast = sorted[sorted.length - 1].y;
  const rMax = Math.min(8, (xMid - x0) * 0.45, (x1 - xMid) * 0.45);
  const out: Segment[] = [];

  // Phone midline sits below all trigger cards: trunk curves smoothly UP into the shared vertical spine.
  if (y0 >= yLast + rMax + 2) {
    const r0 = Math.min(rMax, y0 - yLast);
    const rTop = Math.min(rMax, Math.max(2, (yLast - yFirst) / 2));
    out.push({
      key: `trunk-up-${sorted[0].id}`,
      d: `M ${x0} ${y0} H ${xMid - r0} Q ${xMid} ${y0} ${xMid} ${y0 - r0} V ${yFirst + rTop} Q ${xMid} ${yFirst} ${xMid + rTop} ${yFirst} H ${x1}`,
      arrow: true,
    });
    for (let i = 1; i < sorted.length; i += 1) {
      out.push({
        key: `branch-${sorted[i].id}`,
        d: `M ${xMid} ${sorted[i].y} H ${x1}`,
        arrow: true,
      });
    }
    return out;
  }

  // Phone midline sits above all trigger cards: trunk curves smoothly DOWN into the shared vertical spine.
  if (y0 <= yFirst - rMax - 2) {
    const r0 = Math.min(rMax, yFirst - y0);
    const rBot = Math.min(rMax, Math.max(2, (yLast - yFirst) / 2));
    out.push({
      key: `trunk-down-${sorted[sorted.length - 1].id}`,
      d: `M ${x0} ${y0} H ${xMid - r0} Q ${xMid} ${y0} ${xMid} ${y0 + r0} V ${yLast - rBot} Q ${xMid} ${yLast} ${xMid + rBot} ${yLast} H ${x1}`,
      arrow: true,
    });
    for (let i = 0; i < sorted.length - 1; i += 1) {
      out.push({
        key: `branch-${sorted[i].id}`,
        d: `M ${xMid} ${sorted[i].y} H ${x1}`,
        arrow: true,
      });
    }
    return out;
  }

  // Phone midline falls within or right alongside the trigger card stack: clean non-overlapping T-fork.
  out.push({ key: "trunk", d: `M ${x0} ${y0} H ${xMid}`, arrow: false });

  let handledFirst = false;
  let handledLast = false;

  if (yFirst < y0 - 1) {
    const rTop = Math.min(rMax, (y0 - yFirst) / 2);
    out.push({
      key: `arm-top-${sorted[0].id}`,
      d: `M ${xMid} ${y0} V ${yFirst + rTop} Q ${xMid} ${yFirst} ${xMid + rTop} ${yFirst} H ${x1}`,
      arrow: true,
    });
    handledFirst = true;
  }

  if (yLast > y0 + 1) {
    const rBot = Math.min(rMax, (yLast - y0) / 2);
    out.push({
      key: `arm-bot-${sorted[sorted.length - 1].id}`,
      d: `M ${xMid} ${y0} V ${yLast - rBot} Q ${xMid} ${yLast} ${xMid + rBot} ${yLast} H ${x1}`,
      arrow: true,
    });
    handledLast = true;
  }

  for (let i = 0; i < sorted.length; i += 1) {
    if (i === 0 && handledFirst) continue;
    if (i === sorted.length - 1 && handledLast) continue;
    out.push({
      key: `branch-${sorted[i].id}`,
      d: `M ${xMid} ${sorted[i].y} H ${x1}`,
      arrow: true,
    });
  }

  return out;
});

const activeHighlightPath = computed<string | null>(() => {
  const g = geo.value;
  if (!g || !hoveredId.value) return null;
  const hit = g.targets.find((t) => t.id === hoveredId.value);
  if (!hit) return null;
  return routeFullPath(g.x0, g.y0, g.xMid, g.x1, hit.y);
});

let rafId = 0;
let resizeObs: ResizeObserver | null = null;
let mutationObs: MutationObserver | null = null;
let scrollTarget: HTMLElement | null = null;

function measure() {
  const stage = props.stageEl;
  if (!stage || triggerBranchCount.value === 0) {
    geo.value = null;
    return;
  }

  // The phone you use: when comparing, the project's, never Master's that follows it.
  const phone = stage.querySelector(".device-canvas:not(.device-canvas--following) .device-frame") as HTMLElement | null;
  const consoleCol = stage.querySelector(".studio-test-column") as HTMLElement | null;
  const cards = Array.from(stage.querySelectorAll("[data-trigger-card]")) as HTMLElement[];

  if (!phone || !consoleCol || !cards.length) {
    geo.value = null;
    return;
  }

  const stageRect = stage.getBoundingClientRect();
  const phoneRect = phone.getBoundingClientRect();
  const consoleRect = consoleCol.getBoundingClientRect();

  // Only draw side-by-side connectors when the test column sits to the right of the phone.
  const x0 = Math.round(phoneRect.right - stageRect.left + 4);
  const firstCardRect = cards[0].getBoundingClientRect();
  const x1 = Math.round(firstCardRect.left - stageRect.left - 4);
  if (x1 - x0 < 20) {
    geo.value = null;
    return;
  }

  const y0 = Math.round(phoneRect.top + phoneRect.height / 2 - stageRect.top);
  const targets: TriggerTarget[] = [];
  for (const card of cards) {
    const r = card.getBoundingClientRect();
    const midY = r.top + r.height / 2;
    // Skip cards scrolled out of the visible test-column bounds
    if (midY < consoleRect.top + 8 || midY > consoleRect.bottom - 8) continue;
    targets.push({
      id: card.dataset.triggerId || String(targets.length),
      y: Math.round(midY - stageRect.top),
    });
  }

  if (!targets.length) {
    geo.value = null;
    return;
  }

  geo.value = {
    width: Math.round(stageRect.width),
    height: Math.round(stageRect.height),
    x0,
    y0,
    x1,
    xMid: Math.round(x0 + (x1 - x0) * 0.44),
    targets,
  };
}

function scheduleMeasure() {
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(() => {
    rafId = 0;
    measure();
  });
}

function onPointerOver(ev: Event) {
  const target = (ev.target as HTMLElement | null)?.closest?.("[data-trigger-card]") as HTMLElement | null;
  if (target?.dataset.triggerId) {
    hoveredId.value = target.dataset.triggerId;
  }
}

function onPointerOut(ev: Event) {
  const rel = (ev as MouseEvent).relatedTarget as HTMLElement | null;
  if (rel?.closest?.("[data-trigger-card]")) return;
  hoveredId.value = null;
}

function attachObservers(stage: HTMLElement | null) {
  detachObservers();
  if (!stage) return;

  resizeObs = new ResizeObserver(scheduleMeasure);
  resizeObs.observe(stage);
  const phone = stage.querySelector(".device-canvas:not(.device-canvas--following) .device-frame");
  if (phone) resizeObs.observe(phone);
  const consoleCol = stage.querySelector(".studio-test-column") as HTMLElement | null;
  if (consoleCol) {
    resizeObs.observe(consoleCol);
    scrollTarget = consoleCol;
    scrollTarget.addEventListener("scroll", scheduleMeasure, { passive: true });
    mutationObs = new MutationObserver(scheduleMeasure);
    mutationObs.observe(consoleCol, { childList: true, subtree: true });
  }

  stage.addEventListener("pointerover", onPointerOver);
  stage.addEventListener("pointerout", onPointerOut);
  window.addEventListener("resize", scheduleMeasure, { passive: true });
  scheduleMeasure();
}

function detachObservers() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  resizeObs?.disconnect();
  resizeObs = null;
  mutationObs?.disconnect();
  mutationObs = null;
  if (scrollTarget) {
    scrollTarget.removeEventListener("scroll", scheduleMeasure);
    scrollTarget = null;
  }
  if (props.stageEl) {
    props.stageEl.removeEventListener("pointerover", onPointerOver);
    props.stageEl.removeEventListener("pointerout", onPointerOut);
  }
  window.removeEventListener("resize", scheduleMeasure);
}

watch(
  () => props.stageEl,
  (el) => {
    void nextTick(() => attachObservers(el));
  },
  { immediate: true },
);

watch(
  [
    () => studio.route.value,
    () => studio.device.value.id,
    () => studio.previewScaleMode.value,
    () => triggerBranchCount.value,
  ],
  () => {
    hoveredId.value = null;
    void nextTick(() => {
      attachObservers(props.stageEl);
      scheduleMeasure();
    });
  },
);

onMounted(() => {
  void nextTick(() => attachObservers(props.stageEl));
});

onBeforeUnmount(() => {
  detachObservers();
});
</script>

<template>
  <svg
    v-if="geo"
    class="studio-trigger-connectors"
    :width="geo.width"
    :height="geo.height"
    :viewBox="`0 0 ${geo.width} ${geo.height}`"
    fill="none"
    aria-hidden="true"
  >
    <defs>
      <!-- Open NiNode-style chevron arrowheads matching FlowChart.vue -->
      <marker
        :id="`st-${uid}-normal`"
        class="studio-trigger-arrowhead"
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerWidth="7.5"
        markerHeight="7.5"
        orient="auto"
      >
        <path d="M3 1.5 8.5 5 3 8.5" />
      </marker>
      <marker
        :id="`st-${uid}-active`"
        class="studio-trigger-arrowhead studio-trigger-arrowhead--active"
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerWidth="7.5"
        markerHeight="7.5"
        orient="auto"
      >
        <path d="M3 1.5 8.5 5 3 8.5" />
      </marker>
    </defs>

    <!-- Phone midline origin anchor -->
    <circle
      class="studio-trigger-origin"
      :class="{ 'studio-trigger-origin--active': Boolean(activeHighlightPath) }"
      :cx="geo.x0"
      :cy="geo.y0"
      r="2.6"
    />

    <!-- Base dashed branching tree casting from phone center to every API trigger card -->
    <g class="studio-trigger-tree" :class="{ 'studio-trigger-tree--dim': Boolean(activeHighlightPath) }">
      <path
        v-for="seg in baseSegments"
        :key="seg.key"
        class="studio-trigger-line"
        :d="seg.d"
        :marker-end="seg.arrow ? `url(#st-${uid}-normal)` : undefined"
      />
    </g>

    <!-- Highlighted single trigger path on hover -->
    <path
      v-if="activeHighlightPath"
      class="studio-trigger-line studio-trigger-line--active"
      :d="activeHighlightPath"
      :marker-end="`url(#st-${uid}-active)`"
    />
  </svg>
</template>
