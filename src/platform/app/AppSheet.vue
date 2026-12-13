<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, ref, useSlots, watch, watchEffect } from "vue";
import { FollowingPhoneKey, SheetPortalKey, StudioKey } from "./context";
import { registerSheet, type SheetDetent } from "./sheetStack";

/**
 * The platform sheet (.md/os-patterns/sheet.md). Owns structure and behaviour: detents, grabber,
 * drag with velocity snap, drag or scrim tap to dismiss, scroll-to-expand, a footer pinned above
 * the home indicator, the keyboard, and the iOS / Android shape. A design system's Sheet wraps it
 * and draws only its header and content; fill, radius, scrim and shadow come from the contract.
 */
defineOptions({ name: "AppSheet" });

const props = withDefaults(
  defineProps<{
    open?: boolean;
    /** Snap heights; the sheet opens at the smallest. */
    detents?: readonly SheetDetent[];
    dismissible?: boolean;
    label?: string;
  }>(),
  { open: true, detents: () => ["content"], dismissible: true, label: "Sheet" },
);
const emit = defineEmits<{ close: [] }>();
const slots = useSlots();

const studio = inject(StudioKey, null);
const hostRef = inject(SheetPortalKey, null);
// In the phone that follows, a sheet only shows: it never takes the input of the phone you use.
const following = inject(FollowingPhoneKey, false);
const host = computed(() => hostRef?.value ?? null);
const inPhone = computed(() => Boolean(host.value && studio));
const ios = computed(() => studio?.os.platform.value !== "android");
/** While the sheet leaves it keeps the keyboard state it had, so the keyboard going down with it
 *  cannot reshape it on the way out (owner, 2026-12-11: the sheet bounced up before closing). */
const keyboardHeld = ref<boolean | null>(null);
const keyboardUp = computed(() => keyboardHeld.value ?? Boolean(studio?.os.keyboard.value.visible));
/** Room the keyboard gave back while the sheet was leaving: the sheet holds its place by that much
 *  and slides the extra way down, instead of dropping with the keyboard. */
const leavingLift = ref(0);
/** One frame without easing, for the sheet extending into the keyboard's room. */
const extendNow = ref(false);
const safeTop = computed(() =>
  inPhone.value ? (studio?.device.value.safeTop ?? studio?.designSystem.device.safeTop ?? 0) : 0,
);
const safeBottom = computed(() =>
  inPhone.value && !keyboardUp.value
    ? (studio?.device.value.safeBottom ?? studio?.designSystem.device.safeBottom ?? 0)
    : 0,
);
const scale = () => (inPhone.value ? studio?.phoneScale.value || 1 : 1);

/** iOS 26: a full-height sheet starts right under the status bar (iOS 26.3 simulator, measured
 * 2026-12-11: top = the safe area, 62 pt on iPhone 17 Pro). The 10 pt card gap was iOS 18's. */
const LARGE_GAP = 0;
/**
 * iOS 26/27: partial-height sheets float 8 pt in from the sides and 8 pt above the screen bottom,
 * the home indicator over the sheet's foot (iOS 26.3 simulator, measured 2026-12-11; replaces
 * the 23 pt gap of 2026-12-08, which was not the real shape).
 */
const INSET = 8;
const FLOAT_BOTTOM = 8;
const SNAP = "400ms cubic-bezier(0.2, 0.9, 0.25, 1)";

const panel = ref<HTMLElement | null>(null);
const body = ref<HTMLElement | null>(null);
const content = ref<HTMLElement | null>(null);
const footer = ref<HTMLElement | null>(null);
/** Bottom padding of the design system's last block (footer, else content). */
const ownBottom = ref(0);
const areaH = ref(0);
const naturalH = ref(0);
const index = ref(0);
const dragH = ref<number | null>(null);
const phase = ref<"closed" | "entering" | "open" | "leaving">("closed");

const largeH = computed(() =>
  Math.max(0, areaH.value - safeTop.value - (inPhone.value && ios.value ? LARGE_GAP : 0)),
);
const stops = computed(() => {
  const heights = props.detents.map((d) =>
    d === "large"
      ? largeH.value
      : d === "medium"
        ? // iOS raises a half-height sheet to full height while its field has the keyboard
          // (measured, iOS 26.3); half of the room above the keyboard would shrink it instead.
          keyboardUp.value && ios.value
          ? largeH.value
          : Math.round(areaH.value / 2)
        : Math.min(largeH.value, naturalH.value),
  );
  return [...new Set(heights.map(Math.round))].filter((h) => h > 0).sort((a, b) => a - b);
});
const minH = computed(() => stops.value[0] ?? 0);
const maxH = computed(() => stops.value[stops.value.length - 1] ?? 0);
const draggable = computed(() => props.dismissible || stops.value.length > 1);
const height = computed(
  () => dragH.value ?? (phase.value === "open" ? (stops.value[Math.min(index.value, stops.value.length - 1)] ?? 0) : 0),
);

// iOS 26/27: float inset above the home indicator below full height; attach edge-to-edge at full height or when keyboard is up.
const layoutH = computed(() => Math.min(Math.max(height.value, minH.value), areaH.value - safeTop.value));
const floatFactor = computed(() =>
  inPhone.value && ios.value && !keyboardUp.value
    ? Math.min(1, Math.max(0, (largeH.value - layoutH.value) / 48))
    : 0,
);
const inset = computed(() => INSET * floatFactor.value);
const bottomOffset = computed(() => Math.round(FLOAT_BOTTOM * floatFactor.value));
const panelStyle = computed(() => {
  const shown = Math.min(layoutH.value, areaH.value - safeTop.value - bottomOffset.value);
  const bottomRadius = `${Math.round(floatFactor.value * 24)}px`;
  // When floating above the home indicator, the sheet does not overlap the indicator; as it attaches
  // to full height, home-indicator clearance smoothly takes over (larger of safe area vs own padding).
  const attachedSafe = Math.round(safeBottom.value * (1 - floatFactor.value));
  return {
    left: `${inset.value}px`,
    right: `${inset.value}px`,
    bottom: `${bottomOffset.value + leavingLift.value}px`,
    height: `${shown}px`,
    // Below its smallest stop the sheet slides down instead of shrinking.
    transform: `translateY(${Math.max(0, minH.value - height.value) + (height.value <= 0 ? bottomOffset.value + leavingLift.value : 0)}px)`,
    paddingBottom: `${Math.max(0, attachedSafe - ownBottom.value)}px`,
    borderBottomLeftRadius: bottomRadius,
    borderBottomRightRadius: bottomRadius,
    // No transition while entering: the start position is placed (and measured) first, so the
    // first opening never animates from unmeasured values (the iOS inset flicker).
    // Leaving, the place it holds (bottom) is set at once and only the slide moves.
    transition:
      dragH.value === null && phase.value !== "entering" && !extendNow.value
        ? `height ${SNAP}, transform ${SNAP}, left ${SNAP}, right ${SNAP}, ${phase.value === "leaving" ? "" : `bottom ${SNAP}, `}border-radius ${SNAP}, padding-bottom ${SNAP}`
        : "none",
  };
});
const scrimOpacity = computed(() => (minH.value ? Math.min(1, height.value / minH.value) : 0));

function outer(el: Element) {
  const s = getComputedStyle(el);
  return (el as HTMLElement).offsetHeight + parseFloat(s.marginTop) + parseFloat(s.marginBottom);
}
function measure() {
  const p = panel.value;
  if (!p || !content.value) return;
  const area = (host.value ?? p.parentElement) as HTMLElement | null;
  if (phase.value === "leaving") {
    leavingLift.value = Math.max(0, (area?.clientHeight ?? 0) - areaH.value);
    return;
  }
  // Mid-drag, room the keyboard gives back goes to the sheet's height, so its top stays under
  // the finger instead of dropping with the keyboard.
  const grown = (area?.clientHeight ?? 0) - areaH.value;
  if (grown && start && dragH.value !== null) {
    start.h += grown;
    dragH.value += grown;
  }
  // The keyboard went down with the sheet open: the sheet extends down into its room at once, its
  // top staying put, and the keyboard slides away over it. Easing that would drop and re-raise it.
  if (grown > 0 && phase.value === "open" && dragH.value === null) {
    extendNow.value = true;
    requestAnimationFrame(() => requestAnimationFrame(() => (extendNow.value = false)));
  }
  areaH.value = area?.clientHeight ?? 0;
  const last = (footer.value ?? content.value).firstElementChild;
  ownBottom.value = last ? parseFloat(getComputedStyle(last).paddingBottom) || 0 : 0;
  // Content-detent iOS sheets float above the home indicator, so they only add safe-area clearance on Android / full-height attached sheets.
  const willFloat = inPhone.value && ios.value && !keyboardUp.value;
  let h = willFloat ? 0 : Math.max(0, safeBottom.value - ownBottom.value);
  for (const child of Array.from(p.children)) h += child === body.value ? outer(content.value) : outer(child);
  naturalH.value = Math.ceil(h);
}

let resize: ResizeObserver | null = null;
let closeTimer: ReturnType<typeof setTimeout> | undefined;
let entry: ReturnType<typeof registerSheet> | null = null;

async function show() {
  clearTimeout(closeTimer);
  keyboardHeld.value = null;
  leavingLift.value = 0;
  index.value = 0;
  dragH.value = null;
  phase.value = "entering";
  await nextTick();
  if (body.value) body.value.scrollTop = 0;
  measure();
  resize?.disconnect();
  if (typeof ResizeObserver !== "undefined") {
    resize = new ResizeObserver(measure);
    if (content.value) resize.observe(content.value);
    const area = host.value ?? panel.value?.parentElement;
    if (area) resize.observe(area);
  }
  if (inPhone.value && !following) {
    entry?.remove();
    entry = registerSheet({
      dismissible: props.dismissible,
      floating: floatFactor.value > 0.35,
      close: dismiss,
    });
  }
  // Paint the sheet full size just below the screen, then let it slide up.
  await nextTick();
  void panel.value?.offsetHeight;
  if (phase.value === "entering") phase.value = "open";
}

function finishClosing() {
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    if (phase.value !== "leaving") return;
    phase.value = "closed";
    keyboardHeld.value = null;
    leavingLift.value = 0;
    resize?.disconnect();
  }, 420);
  entry?.remove();
  entry = null;
}
function hide() {
  if (phase.value === "closed" || phase.value === "leaving") return;
  // A field typed into in the sheet lets go as the sheet leaves, so the keyboard goes down with
  // it, as on iOS and Android. Removing the sheet later would not tell the keyboard on its own.
  const typing = document.activeElement;
  keyboardHeld.value = keyboardUp.value;
  if (typing instanceof HTMLElement && panel.value?.contains(typing)) {
    // The keyboard leaves as if attached to the sheet: the same distance, on the same curve.
    if (studio?.os.keyboard.value.visible) studio.os.pushKeyboard(minH.value + bottomOffset.value, SNAP);
    typing.blur();
  }
  dragH.value = null;
  phase.value = "leaving";
  finishClosing();
}
function dismiss() {
  hide();
  emit("close");
}

watch(
  () => props.open,
  (open) => (open ? void show() : hide()),
  { immediate: true },
);
watchEffect(() => {
  const patch = {
    dismissible: props.dismissible,
    floating: phase.value === "open" && floatFactor.value > 0.35,
  };
  entry?.update(patch);
});

// --- Drag: grabber and header move the sheet; the body scrolls, expanding the sheet first. ---
let start: { x: number; y: number; h: number; scroll: number; inBody: boolean } | null = null;
let moved = false;
let samples: { h: number; t: number }[] = [];

let carrying = false;
function typingInSheet(): HTMLElement | null {
  const typing = document.activeElement;
  return typing instanceof HTMLElement && panel.value?.contains(typing) ? typing : null;
}

/** A press on the sheet's own surface (grabber, header, padding) does not take the focus from the
 *  field being typed into; only a drag puts the keyboard away. Rows and buttons work as before. */
function keepTyping(event: MouseEvent) {
  const target = event.target as Element;
  if (!studio?.os.keyboard.value.visible) return;
  if (target.closest("input, textarea, select, [contenteditable]")) return;
  event.preventDefault();
}

function onDown(event: PointerEvent) {
  if (event.button !== 0 || !draggable.value || phase.value !== "open") return;
  const target = event.target as Element;
  if (target.closest("input, textarea, select, [contenteditable], [data-sheet-no-drag]")) return;
  start = {
    x: event.clientX,
    y: event.clientY,
    h: height.value,
    scroll: body.value?.scrollTop ?? 0,
    inBody: Boolean(body.value?.contains(target)),
  };
  moved = false;
  samples = [{ h: height.value, t: event.timeStamp }];
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
}

function onMove(event: PointerEvent) {
  if (!start) return;
  const up = -(event.clientY - start.y) / scale();
  const side = (event.clientX - start.x) / scale();
  if (!moved) {
    if (Math.hypot(up, side) < 6) return;
    // A sideways drag belongs to a rail inside the sheet (the phone's drag-scroll), not the sheet.
    if (Math.abs(side) > Math.abs(up)) return onUp();
  }
  if (!moved) {
    // With the keyboard up it belongs to the sheet (owner, 2026-12-11): pulled down, it goes down
    // in step; let go, it rides back up with the sheet and stays open. Only closing puts it away.
    carrying = Boolean(studio?.os.keyboard.value.visible) && typingInSheet() !== null;
  }
  moved = true;
  let h = start.h + up;
  const b = body.value;
  if (start.inBody && b) {
    if (up > 0) {
      const grow = Math.max(0, Math.min(up, maxH.value - start.h));
      h = start.h + grow;
      b.scrollTop = start.scroll + (up - grow);
    } else {
      const back = Math.min(-up, start.scroll);
      b.scrollTop = start.scroll - back;
      h = start.h - (-up - back);
    }
  }
  if (h > maxH.value) h = maxH.value + (h - maxH.value) * 0.2;
  if (h < minH.value && !props.dismissible) h = minH.value - (minH.value - h) * 0.2;
  dragH.value = Math.max(0, h);
  // The keyboard moves down exactly as far as the sheet slides down.
  if (carrying) studio?.os.pushKeyboard(Math.max(0, minH.value - dragH.value));
  samples.push({ h: dragH.value, t: event.timeStamp });
  if (samples.length > 5) samples.shift();
}

function stopClick(event: MouseEvent) {
  event.stopPropagation();
  event.preventDefault();
}

function onUp(event?: PointerEvent) {
  window.removeEventListener("pointermove", onMove);
  window.removeEventListener("pointerup", onUp);
  window.removeEventListener("pointercancel", onUp);
  if (!start || !moved) {
    start = null;
    return;
  }
  start = null;
  // A drag is not a tap on whatever it started on.
  window.addEventListener("click", stopClick, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", stopClick, { capture: true }), 0);

  const h = dragH.value ?? height.value;
  const first = samples[0];
  const last = samples[samples.length - 1];
  // px per ms, + is up; a finger that stopped before lifting has no velocity.
  const still = (event?.timeStamp ?? last.t) - last.t > 80;
  const velocity = !still && last.t > first.t ? (last.h - first.h) / (last.t - first.t) : 0;
  const projected = h + velocity * 180;
  // Let go: if the sheet closes, the keyboard goes on down from where the sheet left it (hide puts
  // it away); if the sheet settles back, the keyboard rides back up with it, on the same curve.
  const wasCarrying = carrying;
  carrying = false;
  if (props.dismissible && (projected < minH.value * 0.55 || (velocity < -1 && h < minH.value))) {
    dismiss();
    return;
  }
  let best = 0;
  stops.value.forEach((s, i) => {
    if (Math.abs(s - projected) < Math.abs(stops.value[best] - projected)) best = i;
  });
  index.value = best;
  dragH.value = null;
  if (wasCarrying) studio?.os.pushKeyboard(0, SNAP);
}

function onScrim() {
  if (props.dismissible) dismiss();
}

function onKey(event: KeyboardEvent) {
  if (event.key === "Escape" && props.dismissible && phase.value === "open") {
    event.stopPropagation();
    dismiss();
  }
}
watch(phase, (now, before) => {
  if (now === "open") window.addEventListener("keydown", onKey);
  else if (before === "open") window.removeEventListener("keydown", onKey);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKey);
  resize?.disconnect();
  clearTimeout(closeTimer);
  entry?.remove();
  window.removeEventListener("pointermove", onMove);
  window.removeEventListener("pointerup", onUp);
  window.removeEventListener("pointercancel", onUp);
});
</script>

<template>
  <Teleport :to="host ?? 'body'" :disabled="!host">
    <template v-if="phase !== 'closed'">
      <!-- Pressing outside keeps the field focused until the tap lands, so sheet and keyboard leave together. -->
      <div class="app-sheet-scrim" :class="ios ? 'app-sheet-scrim--ios' : 'app-sheet-scrim--android'" :style="{ opacity: scrimOpacity }" data-no-drag-scroll data-keyboard-own @mousedown.prevent @click="onScrim" />
      <div
        ref="panel"
        class="app-sheet"
        :class="ios ? 'app-sheet--ios' : 'app-sheet--android'"
        :style="panelStyle"
        role="dialog"
        aria-modal="true"
        :aria-label="label"
        data-drag-scroll-only="x"
        data-keyboard-own
        @pointerdown="onDown"
        @mousedown="keepTyping"
      >
        <div v-if="draggable" class="app-sheet-grabber" aria-hidden="true" />
        <div v-if="slots.header" class="app-sheet-head"><slot name="header" /></div>
        <div ref="body" class="app-sheet-body">
          <div ref="content"><slot /></div>
        </div>
        <div v-if="slots.footer" ref="footer" class="app-sheet-footer"><slot name="footer" /></div>
      </div>
    </template>
  </Teleport>
</template>

<style scoped>
.app-sheet-scrim {
  position: absolute;
  inset: 0;
  z-index: 60;
  /* A design system sets its own dim; without one, the phone's: iOS 20% black (measured, iOS
     26.3), Material 3's scrim 32% black. */
  background: var(--app-color-overlay, rgb(0 0 0 / 32%));
  pointer-events: auto;
  transition: opacity 400ms ease;
}
.app-sheet-scrim--ios {
  background: var(--app-color-overlay, rgb(0 0 0 / 20%));
}
.app-sheet {
  position: absolute;
  z-index: 61;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  overflow: hidden;
  border-top-left-radius: var(--app-radius-sheet, 16px);
  border-top-right-radius: var(--app-radius-sheet, 16px);
  background: var(--app-color-surface, #ffffff);
  color: var(--app-color-text, inherit);
  box-shadow: var(--app-shadow-overlay, 0 -8px 28px rgb(0 0 0 / 16%));
  pointer-events: auto;
  touch-action: none;
  user-select: none;
}
.app-sheet-grabber,
.app-sheet-head,
.app-sheet-footer {
  flex: none;
}
/* iOS grabber 36 x 5, just under the top edge; Android Material 3 drag handle 32 x 4 in a 48 dp band. */
.app-sheet-grabber {
  align-self: center;
  border-radius: 999px;
  background: var(--app-color-background-neutral-strong, rgb(0 0 0 / 20%));
}
.app-sheet--ios .app-sheet-grabber {
  width: 36px;
  height: 5px;
  margin: 5px 0 3px;
}
.app-sheet--android .app-sheet-grabber {
  width: 32px;
  height: 4px;
  margin: 22px 0 12px;
}
.app-sheet-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}
.app-sheet-body::-webkit-scrollbar {
  display: none;
}
</style>
