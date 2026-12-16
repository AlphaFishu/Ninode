import { ref, type ComputedRef, type Ref } from "vue";
import type { StudioContext } from "../app/context";

export interface ExpandOriginMetrics {
  top: number;
  left: number;
  width: number;
  height: number;
  radius: string;
  label: string;
}

const EXPAND_CURVE = "cubic-bezier(0.2, 0.85, 0.25, 1)";
const EXPAND_IN = "cubic-bezier(0.4, 0, 1, 1)";

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Expand presentation. The page's card (`[data-expand-target]`) is laid out once at full size; its
 * first row (`[data-expand-anchor]`) copies the tapped bar. The card's clip grows from the bar's
 * outline to the whole card while sliding into place so the bar appears to grow with no reflow.
 */
export function useExpandPresentation(
  studio: StudioContext,
  viewportRef: Ref<HTMLElement | null>,
  safeTop: ComputedRef<number>,
) {
  const capturedExpandOrigin = ref<ExpandOriginMetrics | null>(null);

  function measureOriginElement(el: HTMLElement): ExpandOriginMetrics | null {
    const vp = viewportRef.value;
    if (!vp) return null;
    const scale = studio.phoneScale.value || 1;
    const vpRect = vp.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return null;
    const label =
      el.getAttribute("data-expand-label")?.trim() ||
      el.querySelector("strong")?.textContent?.trim() ||
      "Search";
    return {
      top: (rect.top - vpRect.top) / scale,
      left: (rect.left - vpRect.left) / scale,
      width: rect.width / scale,
      height: rect.height / scale,
      radius: getComputedStyle(el).borderRadius || "28px",
      label,
    };
  }

  function resolveExpandOrigin(): ExpandOriginMetrics {
    const liveEl = viewportRef.value?.querySelector<HTMLElement>(
      ".device-base-layer [data-expand-origin]",
    );
    if (liveEl) {
      const measured = measureOriginElement(liveEl);
      if (measured) return measured;
    }
    if (capturedExpandOrigin.value) return capturedExpandOrigin.value;
    return {
      top: safeTop.value + 10,
      left: 20,
      width: studio.device.value.w - 40,
      height: 54,
      radius: "28px",
      label: "Search",
    };
  }

  function captureOriginFromClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null;
    const originEl = target?.closest<HTMLElement>("[data-expand-origin]");
    if (originEl) {
      const measured = measureOriginElement(originEl);
      if (measured) capturedExpandOrigin.value = measured;
    }
  }

  function expandGeometry(overlayEl: HTMLElement) {
    const vp = viewportRef.value;
    const card = overlayEl.querySelector<HTMLElement>("[data-expand-target]");
    if (!vp || !card || prefersReducedMotion() || typeof card.animate !== "function") return null;
    const anchor = overlayEl.querySelector<HTMLElement>("[data-expand-anchor]") ?? card;
    const scale = studio.phoneScale.value || 1;
    const vpRect = vp.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    const a = anchor.getBoundingClientRect();
    const origin = resolveExpandOrigin();
    const aTop = (a.top - c.top) / scale;
    const aLeft = (a.left - c.left) / scale;
    const w = card.offsetWidth;
    const h = card.offsetHeight;
    const dx = origin.left - ((c.left - vpRect.left) / scale + aLeft);
    const dy = origin.top - ((c.top - vpRect.top) / scale + aTop);
    const fromR = parseFloat(origin.radius) || 0;
    const toR = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
    const SHADOW = 32; // the open clip reaches past the card so its shadow is never cut
    const bar: Keyframe = {
      transform: `translate(${dx}px, ${dy}px)`,
      clipPath: `inset(${aTop}px ${w - aLeft - origin.width}px ${h - aTop - origin.height}px ${aLeft}px round ${fromR}px)`,
    };
    const full: Keyframe = {
      transform: "translate(0px, 0px)",
      clipPath: `inset(-${SHADOW}px round ${toR + SHADOW}px)`,
    };
    return {
      card,
      bar,
      full,
      scrim: overlayEl.querySelector<HTMLElement>(".device-expand-scrim"),
      fades: Array.from(overlayEl.querySelectorAll<HTMLElement>("[data-expand-fade]")),
      bottom: overlayEl.querySelector<HTMLElement>("[data-page-bottom]"),
      focus: overlayEl.querySelector<HTMLElement>("[data-expand-autofocus]"),
    };
  }

  function onExpandEnter(el: Element, done: () => void) {
    const g = expandGeometry(el as HTMLElement);
    if (!g) {
      done();
      return;
    }
    g.scrim?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out" });
    for (const f of g.fades) {
      f.animate(
        [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
        { duration: 260, delay: 150, easing: EXPAND_CURVE, fill: "backwards" },
      );
    }
    g.bottom?.animate(
      [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }],
      { duration: 340, delay: 120, easing: EXPAND_CURVE, fill: "backwards" },
    );
    g.card
      .animate([g.bar, g.full], { duration: 420, easing: EXPAND_CURVE })
      .finished.catch(() => {})
      .finally(() => {
        done();
        // Search starts typing, like tapping a search field on the phone.
        g.focus?.focus({ preventScroll: true });
      });
  }

  function onExpandLeave(el: Element, done: () => void) {
    const g = expandGeometry(el as HTMLElement);
    if (!g) {
      done();
      return;
    }
    for (const f of g.fades) {
      f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: EXPAND_IN, fill: "forwards" });
    }
    g.bottom?.animate(
      [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(24px)" }],
      { duration: 200, easing: EXPAND_IN, fill: "forwards" },
    );
    const SHRINK = 380;
    const shrink = g.card.animate([g.full, g.bar], { duration: SHRINK, delay: 40, easing: EXPAND_CURVE, fill: "forwards" });
    g.card.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], {
      duration: SHRINK + 60,
      delay: 40,
      fill: "forwards",
    });
    g.scrim?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, delay: 80, easing: "ease-out", fill: "forwards" });
    shrink.finished
      .catch(() => {})
      .then(() => setTimeout(done, 60));
  }

  return { captureOriginFromClick, onExpandEnter, onExpandLeave };
}
