import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";
import type { StudioContext } from "../app/context";

type Axis = "x" | "y";

const SCROLLS = /auto|scroll/;

/** Nearest ancestor (inside the phone) that can actually scroll on this axis. */
function findScroller(start: HTMLElement | null, axis: Axis): HTMLElement | null {
  for (let el = start; el && !el.classList.contains("device-viewport"); el = el.parentElement) {
    const style = getComputedStyle(el);
    const canScroll =
      axis === "x"
        ? SCROLLS.test(style.overflowX) && el.scrollWidth > el.clientWidth + 1
        : SCROLLS.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1;
    if (canScroll) return el;
  }
  return null;
}

/**
 * Mouse acts as a finger in the phone: press and drag scrolls whatever scrolls under the pointer,
 * sideways rails included, with the axis locked on the first move and momentum after a flick.
 * Areas marked `data-drag-scroll-only="x"` (a sheet, which drags itself vertically) only scroll sideways.
 */
export function usePhoneDragScroll(
  scrollViewportRef: Ref<HTMLElement | null>,
  studio: StudioContext,
) {
  const isDragging = ref(false);
  let railEl: HTMLElement | null = null;
  let pageEl: HTMLElement | null = null;
  let startX = 0;
  let startY = 0;
  let startLeft = 0;
  let startTop = 0;
  let locked: Axis | null = null;
  let suppressClick = false;
  let samples: { p: number; t: number }[] = [];
  let glide = 0;
  let activeSnapEl: HTMLElement | null = null;
  let snapStartIndex = 0;
  let snapStride = 0;

  /** A rail or feed that snaps one page at a time: sideways photos, or a full-screen feed that snaps up. */
  function isPagedSnap(el: HTMLElement, axis: Axis): boolean {
    const snap = getComputedStyle(el).scrollSnapType;
    if (!snap || snap === "none" || !snap.includes(axis)) return false;
    const first = el.firstElementChild as HTMLElement | null;
    // A page may be narrower than the rail so its neighbours peek in at the edges.
    return axis === "x"
      ? Boolean(first && el.clientWidth > 0 && first.offsetWidth >= el.clientWidth * 0.7)
      : Boolean(first && el.clientHeight > 0 && first.offsetHeight >= el.clientHeight * 0.7);
  }

  /** One page's travel: the distance between two neighbouring pages, else the rail's size. */
  function pagedStride(el: HTMLElement, axis: Axis): number {
    const [a, b] = Array.from(el.children) as HTMLElement[];
    const step = a && b ? (axis === "x" ? b.offsetLeft - a.offsetLeft : b.offsetTop - a.offsetTop) : 0;
    return step > 0 ? step : axis === "x" ? el.clientWidth : el.clientHeight;
  }

  const scrollPos = (el: HTMLElement, axis: Axis) => (axis === "x" ? el.scrollLeft : el.scrollTop);
  function setScrollPos(el: HTMLElement, axis: Axis, pos: number) {
    if (axis === "x") el.scrollLeft = pos;
    else el.scrollTop = pos;
  }

  function releaseSnapOverride() {
    if (activeSnapEl) {
      activeSnapEl.style.scrollSnapType = "";
      activeSnapEl = null;
    }
  }

  const stopGlide = () => {
    cancelAnimationFrame(glide);
    glide = 0;
    releaseSnapOverride();
  };

  function onPointerDown(event: PointerEvent) {
    // A tap on a gliding list only stops it, like a finger; it does not press what is under it.
    const caught = glide !== 0;
    stopGlide();
    if (event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (!target) return;
    // Ignore inputs, keyboard keys, gesture bar, task switcher cards, and interactive map panes
    if (
      target.closest(
        "input, textarea, select, option, .os-kb, .os-gesture-bar, .os-switcher, [data-no-drag-scroll]",
      )
    ) {
      return;
    }
    const sideOnly = Boolean(target.closest('[data-drag-scroll-only="x"]'));
    railEl = findScroller(target, "x");
    pageEl = sideOnly ? null : findScroller(target, "y");
    if (!pageEl && !sideOnly) {
      const page = scrollViewportRef.value;
      if (page && page.scrollHeight > page.clientHeight + 1) pageEl = page;
    }
    if (!railEl && !pageEl) return;
    startX = event.clientX;
    startY = event.clientY;
    startLeft = railEl?.scrollLeft ?? 0;
    startTop = pageEl?.scrollTop ?? 0;
    locked = null;
    suppressClick = caught;
    samples = [];
  }

  function onPointerMove(event: PointerEvent) {
    if (!railEl && !pageEl) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (!locked) {
      if (Math.hypot(dx, dy) < 6) return;
      locked = railEl && (Math.abs(dx) > Math.abs(dy) || !pageEl) ? "x" : pageEl ? "y" : null;
      if (!locked) return;
      isDragging.value = true;
      const snapEl = locked === "x" ? railEl : pageEl;
      if (snapEl && isPagedSnap(snapEl, locked)) {
        activeSnapEl = snapEl;
        snapStride = pagedStride(snapEl, locked);
        snapStartIndex = snapStride > 0 ? Math.round((locked === "x" ? startLeft : startTop) / snapStride) : 0;
        // Suspend CSS scroll-snap while dragging so the page tracks the pointer 1:1; with it on,
        // every small move snaps straight back and the feed never leaves its first page.
        snapEl.style.scrollSnapType = "none";
      }
    }
    const scale = studio.phoneScale.value || 1;
    const el = locked === "x" ? railEl : pageEl;
    if (!el) return;
    const pos = locked === "x" ? startLeft - dx / scale : startTop - dy / scale;
    if (locked === "x") el.scrollLeft = pos;
    else el.scrollTop = pos;
    samples.push({ p: pos, t: event.timeStamp });
    if (samples.length > 5) samples.shift();
    suppressClick = true;
    event.preventDefault();
  }

  function animateSnapTo(el: HTMLElement, target: number, axis: Axis) {
    const from = scrollPos(el, axis);
    const delta = target - from;
    if (Math.abs(delta) < 0.5) {
      setScrollPos(el, axis, target);
      releaseSnapOverride();
      return;
    }
    const start = performance.now();
    const duration = 260;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Cubic ease-out matching native iOS/Android paged carousel settle.
      const eased = 1 - Math.pow(1 - t, 3);
      setScrollPos(el, axis, from + delta * eased);
      if (t < 1) {
        glide = requestAnimationFrame(step);
      } else {
        setScrollPos(el, axis, target);
        glide = 0;
        releaseSnapOverride();
      }
    };
    glide = requestAnimationFrame(step);
  }

  // A flick keeps scrolling and slows down, like iOS's normal deceleration (0.998 per ms).
  function startGlide(el: HTMLElement, axis: Axis) {
    const first = samples[0];
    const last = samples[samples.length - 1];
    if (!first || !last || last.t - first.t <= 0 || performance.now() - last.t > 80) return;
    // px per ms, capped like a phone's maximum fling speed (about 8000 px/s).
    let v = Math.max(-8, Math.min(8, (last.p - first.p) / (last.t - first.t)));
    if (Math.abs(v) < 0.2) return;
    let prev = performance.now();
    const step = (now: number) => {
      const dt = now - prev;
      prev = now;
      v *= Math.pow(0.998, dt);
      if (axis === "x") el.scrollLeft += v * dt;
      else el.scrollTop += v * dt;
      glide = Math.abs(v) > 0.02 ? requestAnimationFrame(step) : 0;
    };
    glide = requestAnimationFrame(step);
  }

  function onPointerUp() {
    const el = locked === "x" ? railEl : locked === "y" ? pageEl : null;
    if (el && locked && activeSnapEl === el && snapStride > 0) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const recent = first && last && last.t - first.t > 0 && performance.now() - last.t <= 90;
      const velocity = recent ? (last.p - first.p) / (last.t - first.t) : 0;
      const moved = scrollPos(el, locked) - snapStartIndex * snapStride;
      const span = locked === "x" ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;
      const maxIndex = Math.max(0, Math.round(span / snapStride));
      let targetIndex = snapStartIndex;
      if (Math.abs(velocity) >= 0.32) {
        targetIndex = snapStartIndex + (velocity > 0 ? 1 : -1);
      } else if (Math.abs(moved) >= snapStride * 0.18) {
        targetIndex = snapStartIndex + (moved > 0 ? 1 : -1);
      }
      targetIndex = Math.max(0, Math.min(maxIndex, targetIndex));
      animateSnapTo(el, targetIndex * snapStride, locked);
    } else if (el && locked) {
      releaseSnapOverride();
      startGlide(el, locked);
    } else {
      releaseSnapOverride();
    }
    railEl = null;
    pageEl = null;
    locked = null;
    isDragging.value = false;
    if (suppressClick) {
      setTimeout(() => {
        suppressClick = false;
      }, 0);
    }
  }

  // Trackpad and wheel scroll like a finger too: the axis locks for the whole gesture, so a fast
  // vertical flick never jiggles a sideways rail, and the scroll runs on the main thread, so a
  // sticky header moves in the same frame as the content (no wobble from async scrolling).
  let wheelAxis: Axis = "y";
  let wheelEl: HTMLElement | null = null;
  let wheelLast = -Infinity;

  function onWheel(event: WheelEvent) {
    // The rest of a gesture that already turned a feed one page lets that page settle.
    const settling = activeSnapEl !== null && activeSnapEl === wheelEl && event.timeStamp - wheelLast <= 120;
    if (settling) {
      wheelLast = event.timeStamp;
      event.preventDefault();
      return;
    }
    stopGlide();
    const target = event.target as HTMLElement | null;
    if (!target?.closest(".device-viewport")) return;
    if (target.closest(".os-switcher, [data-no-drag-scroll]")) return;
    if (event.timeStamp - wheelLast > 120) {
      wheelAxis = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? "x" : "y";
      // Only what is under the pointer: a sheet over the page never scrolls the page behind it.
      wheelEl = findScroller(target, wheelAxis);
    }
    const fresh = event.timeStamp - wheelLast > 120;
    wheelLast = event.timeStamp;
    if (!wheelEl) return;
    // A one-page-at-a-time feed moves one page per gesture, like a phone; small wheel steps would
    // each snap straight back. The rest of the gesture (trackpad momentum) is swallowed.
    if (isPagedSnap(wheelEl, wheelAxis)) {
      const d = wheelAxis === "x" ? event.deltaX : event.deltaY;
      if (fresh && Math.abs(d) > 2) {
        const stride = pagedStride(wheelEl, wheelAxis);
        const index = Math.round(scrollPos(wheelEl, wheelAxis) / stride) + (d > 0 ? 1 : -1);
        const span = wheelAxis === "x" ? wheelEl.scrollWidth - wheelEl.clientWidth : wheelEl.scrollHeight - wheelEl.clientHeight;
        activeSnapEl = wheelEl;
        wheelEl.style.scrollSnapType = "none";
        animateSnapTo(wheelEl, Math.max(0, Math.min(span, index * stride)), wheelAxis);
      } else if (fresh) {
        wheelLast = -Infinity;
      }
      event.preventDefault();
      return;
    }
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? wheelEl.clientHeight : 1;
    if (wheelAxis === "x") wheelEl.scrollLeft += event.deltaX * unit;
    else wheelEl.scrollTop += event.deltaY * unit;
    event.preventDefault();
  }

  function onClickCapture(event: MouseEvent) {
    if (suppressClick) {
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    }
  }

  onMounted(() => {
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("wheel", onWheel, { passive: false });
  });

  onBeforeUnmount(() => {
    stopGlide();
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("wheel", onWheel);
  });

  return {
    isDragging,
    onPointerDown,
    onClickCapture,
  };
}
