<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import "./tour.css";
import { studioIcons } from "../iconRegistry";
import {
  TOUR_END,
  endTour,
  nextTourStep,
  previousTourStep,
  tour,
  tourCount,
  tourSteps,
  type TourContext,
} from "./tour";

defineOptions({ name: "StudioTourOverlay" });

/**
 * The tour on screen (see `tour.ts`): the overlay in four pieces around a hole over the lit spot,
 * so the spot stays clickable on a step that asks for a click (and is covered on one that only
 * explains), the bubble beside it, the Skip confirmation and the closing window. It follows the
 * spot every frame, so a resize, a scroll or an opening panel never leaves the hole behind.
 */
const props = defineProps<{ ctx: TourContext }>();

const PAD = 8;
const step = computed(() => (tour.step >= 0 && tour.step < TOUR_END ? tourSteps[tour.step] : null));
const hole = ref<{ top: number; left: number; width: number; height: number } | null>(null);
const viewport = ref({ width: window.innerWidth, height: window.innerHeight });
const bubbleEl = ref<HTMLElement | null>(null);

type Box = { top: number; left: number; right: number; bottom: number };

/** The part of the spot that shows: cut to every scrolling or clipping box around it. */
function visibleRect(el: HTMLElement): Box | null {
  const r = el.getBoundingClientRect();
  // The breathing room goes on first, so the cut below also trims it: never past a clipped edge.
  let box: Box = { top: r.top - PAD, left: r.left - PAD, right: r.right + PAD, bottom: r.bottom + PAD };
  for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
    const style = getComputedStyle(up);
    if (style.overflowX === "visible" && style.overflowY === "visible") continue;
    const c = up.getBoundingClientRect();
    box = {
      top: Math.max(box.top, c.top),
      left: Math.max(box.left, c.left),
      right: Math.min(box.right, c.right),
      bottom: Math.min(box.bottom, c.bottom),
    };
  }
  return box.right - box.left > 0 && box.bottom - box.top > 0 ? box : null;
}

/** A click where the step does not want one: the box shakes and a short note says why. */
const note = ref<string | null>(null);
const shaking = ref(false);
let noteTimer: ReturnType<typeof setTimeout> | undefined;
function nudge(text: string) {
  note.value = text;
  shaking.value = false;
  requestAnimationFrame(() => (shaking.value = true));
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => (note.value = null), 3200);
}

let frame = 0;
let stepShownAt = 0;
let lastPrepare = 0;

function measure() {
  frame = requestAnimationFrame(measure);
  viewport.value = { width: window.innerWidth, height: window.innerHeight };
  const current = step.value;
  if (!current) {
    hole.value = null;
    return;
  }
  const rects = current.target
    .flatMap((selector) => [...document.querySelectorAll<HTMLElement>(selector)].slice(0, 1))
    .map(visibleRect)
    .filter((r): r is Box => r !== null);
  const now = performance.now();
  if (!rects.length) {
    hole.value = null;
    if (current.prepare && now - lastPrepare > 300) {
      lastPrepare = now;
      current.prepare(props.ctx);
    }
    // A spot this window does not have (a panel switched off): the tour moves on.
    if (now - stepShownAt > 4000) nextTourStep();
    return;
  }
  const top = Math.min(...rects.map((r) => r.top));
  const left = Math.min(...rects.map((r) => r.left));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  const right = Math.max(...rects.map((r) => r.right));
  const next = {
    top: Math.max(4, top),
    left: Math.max(4, left),
    width: Math.min(right, viewport.value.width - 4) - Math.max(4, left),
    height: Math.min(bottom, viewport.value.height - 4) - Math.max(4, top),
  };
  const was = hole.value;
  if (!was || Object.keys(next).some((k) => Math.abs(next[k as keyof typeof next] - was[k as keyof typeof was]) > 0.5))
    hole.value = next;
}

watch(
  () => tour.step,
  () => {
    stepShownAt = performance.now();
    lastPrepare = 0;
    if (tour.step >= 0 && tour.step < TOUR_END) tourSteps[tour.step].arrive?.(props.ctx);
    note.value = null;
    shaking.value = false;
    hole.value = null;
    void nextTick(() =>
      bubbleEl.value?.querySelector<HTMLElement>(".tour-btn--go")?.focus({ preventScroll: true, focusVisible: false } as FocusOptions),
    );
  },
);

/** Beside the spot: right, else left, else below, else above. */
const bubbleBox = computed(() => {
  const h = hole.value;
  const vw = viewport.value.width;
  const vh = viewport.value.height;
  const w = Math.min(320, vw - 24);
  const bh = bubbleEl.value?.offsetHeight ?? 170;
  if (!h) return { width: w, left: (vw - w) / 2, top: vh / 2 - bh / 2 };
  const gap = 14;
  const clampTop = (t: number) => Math.min(Math.max(12, t), vh - bh - 12);
  const clampLeft = (l: number) => Math.min(Math.max(12, l), vw - w - 12);
  if (h.left + h.width + gap + w <= vw - 12) return { width: w, left: h.left + h.width + gap, top: clampTop(h.top) };
  if (h.left - gap - w >= 12) return { width: w, left: h.left - gap - w, top: clampTop(h.top) };
  if (h.top + h.height + gap + bh <= vh - 12) return { width: w, left: clampLeft(h.left), top: h.top + h.height + gap };
  return { width: w, left: clampLeft(h.left), top: Math.max(12, h.top - gap - bh) };
});
const placeAt = (b: { width: number; left: number; top: number }) => ({
  width: `${b.width}px`,
  left: `${b.left}px`,
  top: `${b.top}px`,
});
const bubbleStyle = computed(() => placeAt(bubbleBox.value));

/**
 * A nudge's note hangs right under the box, where the eye already is, and in red (owner, 2026-12-12:
 * "this box should be red and below this box for readable"); above the box when there is no room.
 */
const noteAbove = computed(
  () => bubbleBox.value.top + (bubbleEl.value?.offsetHeight ?? 170) + 64 > viewport.value.height - 12,
);

const blockers = computed(() => {
  const h = hole.value;
  const { width: vw, height: vh } = viewport.value;
  if (!h) return [{ top: 0, left: 0, width: vw, height: vh }];
  return [
    { top: 0, left: 0, width: vw, height: h.top },
    { top: h.top + h.height, left: 0, width: vw, height: vh - h.top - h.height },
    { top: h.top, left: 0, width: h.left, height: h.height },
    { top: h.top, left: h.left + h.width, width: vw - h.left - h.width, height: h.height },
  ];
});
/** The dim layer with the spot cut out as a rounded hole (a path, so every browser draws it). */
const RADIUS = 14;
const dimStyle = computed(() => {
  const h = hole.value;
  if (!h) return {};
  const { width: vw, height: vh } = viewport.value;
  const r = Math.min(RADIUS, h.width / 2, h.height / 2);
  const x = h.left;
  const y = h.top;
  const w = h.width;
  const hh = h.height;
  const cut =
    `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + hh - r}` +
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + hh}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + hh - r}` +
    `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
  return { clipPath: `path(evenodd, "M0 0H${vw}V${vh}H0Z${cut}")` };
});

const px = (box: { top: number; left: number; width: number; height: number }) => ({
  top: `${box.top}px`,
  left: `${box.left}px`,
  width: `${Math.max(0, box.width)}px`,
  height: `${Math.max(0, box.height)}px`,
});

/**
 * Whatever is lit is live: a click inside the lit spot does its real job and moves the tour on (at
 * once, before the next frame, so the step it leaves never reopens what the click closed). On a
 * `swallow` step the click only moves the tour on.
 */
/** What does a job when clicked: a click anywhere else in the spot (empty space) stays on the step. */
const DOES_A_JOB =
  'button, a[href], input, select, textarea, label, summary, [role="button"], [role="tab"], ' +
  '[role="radio"], [role="switch"], [role="checkbox"], [role="option"], [role="menuitem"], ' +
  '[role="combobox"]';

function onClick(event: MouseEvent) {
  const current = step.value;
  const h = hole.value;
  if (!current || tour.confirmingSkip) return;
  const target = event.target as Element | null;
  if (target?.closest?.("[data-tour-ui]")) return;
  if (current.block && target?.closest?.(current.block.selector)) {
    event.preventDefault();
    event.stopImmediatePropagation();
    nudge(current.block.note);
    return;
  }
  const onSpot =
    current.target.some((selector) => target?.closest?.(selector)) ||
    (current.click && target?.closest?.(current.click)) ||
    (!!h &&
      event.clientX >= h.left &&
      event.clientX <= h.left + h.width &&
      event.clientY >= h.top &&
      event.clientY <= h.top + h.height);
  if (!onSpot) return;
  if (!current.anyClick && !target?.closest?.(DOES_A_JOB)) return;
  if (current.swallow) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  nextTourStep();
}

/** Next: on a step that asks for a click, the tour clicks the spot for them. */
function next() {
  const current = step.value;
  if (!current?.click) return nextTourStep();
  const el = document.querySelector<HTMLElement>(current.click);
  if (el) return el.click();
  // The spot went away (a menu closed): bring it back, then click it.
  current.prepare?.(props.ctx);
  setTimeout(() => {
    const again = document.querySelector<HTMLElement>(current.click!);
    if (again) again.click();
    else nextTourStep();
  }, 150);
}

function onKey(event: KeyboardEvent) {
  if (tour.step < 0) return;
  if (event.key === "Escape") {
    event.preventDefault();
    if (tour.step === TOUR_END) endTour();
    else tour.confirmingSkip = !tour.confirmingSkip;
  }
}

onMounted(() => {
  frame = requestAnimationFrame(measure);
  window.addEventListener("click", onClick, true);
  window.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  window.removeEventListener("click", onClick, true);
  window.removeEventListener("keydown", onKey);
});
</script>

<template>
  <!-- At the end of the page, above the studio's menus (they open there too). The wrapper wears
       `saas-ui` so the studio's styles reach the tour; it lays out nothing itself. -->
  <Teleport to="body">
  <div class="saas-ui tour-layer">
  <div v-if="tour.step >= 0" class="tour" data-tour-ui>
    <template v-if="step">
      <!-- The dim layer has the spot cut out as a rounded hole; the pieces around the hole only
           catch clicks, so what is lit stays live. -->
      <div class="tour-dim" :style="dimStyle" />
      <div v-for="(box, i) in blockers" :key="i" class="tour-scrim" :style="px(box)" />
      <div v-if="hole" class="tour-ring" :style="px(hole)" />

      <div
        ref="bubbleEl"
        class="tour-box tour-bubble"
        :class="{ 'tour-bubble--shake': shaking }"
        role="dialog"
        aria-live="polite"
        :aria-label="step.title"
        :style="bubbleStyle"
      >
        <div class="tour-head">
          <span class="tour-eyebrow">
            Product Walkthrough<span v-if="tour.step > 0" class="tour-step">{{ tour.step }}/{{ tourCount }}</span>
          </span>
          <!-- Skip, as a close in the corner (owner, 2026-12-12); it still asks first. -->
          <button type="button" class="tour-close" aria-label="Skip the tour" @click="tour.confirmingSkip = true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path :d="studioIcons.close" /></svg>
          </button>
        </div>
        <div v-if="tour.step > 0" class="tour-progress" aria-hidden="true">
          <span :style="{ width: `${(tour.step / tourCount) * 100}%` }" />
        </div>
        <p class="tour-title">{{ step.title }}</p>
        <p class="tour-body">{{ step.body }}</p>
        <div class="tour-actions">
          <button v-if="tour.step > 1" type="button" class="tour-btn tour-btn--quiet tour-btn--back" @click="previousTourStep">
            Previous
          </button>
          <button type="button" class="tour-btn tour-btn--go" @click="next">Next</button>
        </div>
        <p v-if="note" class="tour-note" :class="{ 'tour-note--above': noteAbove }" role="status">{{ note }}</p>
      </div>
    </template>

    <div v-if="tour.confirmingSkip" class="tour-modal-back">
      <div class="tour-box tour-modal" role="alertdialog" aria-labelledby="tour-skip-title">
        <span class="tour-eyebrow">Product Walkthrough</span>
        <p id="tour-skip-title" class="tour-title">Skip the tour?</p>
        <p class="tour-body">
          No problem. Whenever you want it back, type <strong>“Start Ninode Tutorial”</strong> in your agent's chat.
        </p>
        <div class="tour-actions">
          <button type="button" class="tour-btn tour-btn--quiet" @click="tour.confirmingSkip = false">Back to tour</button>
          <button type="button" class="tour-btn tour-btn--go" @click="endTour">OK</button>
        </div>
      </div>
    </div>

    <div v-else-if="tour.step === TOUR_END" class="tour-modal-back">
      <div class="tour-box tour-modal" role="dialog" aria-labelledby="tour-end-title">
        <span class="tour-eyebrow">Product Walkthrough</span>
        <p id="tour-end-title" class="tour-title">You can always start from here</p>
        <p class="tour-body">
          Want the tour again? Type <strong>“Start Ninode Tutorial”</strong> in your agent's chat.
        </p>
        <div class="tour-actions">
          <button type="button" class="tour-btn tour-btn--go" @click="endTour">Got it</button>
        </div>
      </div>
    </div>
  </div>
  </div>
  </Teleport>
</template>
