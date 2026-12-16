import { nextTick, watch, type ComputedRef } from "vue";
import {
  SCROLL_ANCHOR_ATTR,
  SCROLL_PINNED_END_ATTR,
  SCROLL_VIEWPORT_ATTR,
} from "../app/AppBottomBar";

/**
 * End-anchored screens (`data-scroll-anchor="end"`, e.g. chat threads) open on their newest item
 * and stay pinned to the end across layout, bottom-bar, keyboard, and send updates. Scrolling up
 * to read older history leaves the user there; submitting a form (sending) re-pins to the end.
 */
export function useEndAnchoredScroll(scrollViewportRef: ComputedRef<HTMLElement | null>) {
  let pinnedToEnd = false;
  let programmaticScrollUntil = 0;
  let observedSlotEl: HTMLElement | null = null;

  function isEndAnchored(el: HTMLElement | null): boolean {
    return Boolean(el?.querySelector(`[${SCROLL_ANCHOR_ATTR}="end"]`));
  }

  function setPinnedEndState(el: HTMLElement | null, pinned: boolean) {
    pinnedToEnd = pinned;
    if (!el) return;
    if (pinned && isEndAnchored(el)) el.setAttribute(SCROLL_PINNED_END_ATTR, "true");
    else el.removeAttribute(SCROLL_PINNED_END_ATTR);
  }

  function snapViewportToEnd(el: HTMLElement | null) {
    if (!el || !pinnedToEnd) return;
    programmaticScrollUntil = performance.now() + 80;
    el.scrollTop = el.scrollHeight;
  }

  function anchorViewportToEnd(el: HTMLElement | null) {
    if (!el) return;
    setPinnedEndState(el, true);
    snapViewportToEnd(el);
    void nextTick(() => {
      if (scrollViewportRef.value !== el || !pinnedToEnd) return;
      snapViewportToEnd(el);
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => {
          if (scrollViewportRef.value !== el || !pinnedToEnd) return;
          snapViewportToEnd(el);
        });
      }
    });
  }

  const viewportResize =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(() => {
          const el = scrollViewportRef.value;
          if (el && pinnedToEnd) snapViewportToEnd(el);
        });

  watch(scrollViewportRef, (el, old) => {
    if (old) {
      viewportResize?.unobserve(old);
      old.removeAttribute(SCROLL_PINNED_END_ATTR);
    }
    if (observedSlotEl) {
      viewportResize?.unobserve(observedSlotEl);
      observedSlotEl = null;
    }
    if (el) {
      viewportResize?.observe(el);
      const slot = el.querySelector<HTMLElement>(".device-page-slot");
      if (slot) {
        viewportResize?.observe(slot);
        observedSlotEl = slot;
      }
      if (isEndAnchored(el)) {
        anchorViewportToEnd(el);
        return;
      }
    }
    setPinnedEndState(el, false);
  });

  function onBaseScreenAfterEnter() {
    const el = scrollViewportRef.value;
    if (el && isEndAnchored(el) && pinnedToEnd) {
      anchorViewportToEnd(el);
    }
  }

  function onScreenFormSubmit(event: Event) {
    const layer = event.currentTarget as HTMLElement | null;
    const vp = layer?.querySelector<HTMLElement>(`[${SCROLL_VIEWPORT_ATTR}]`) ?? null;
    if (vp && isEndAnchored(vp)) {
      anchorViewportToEnd(vp);
    }
  }

  function handleViewportScroll(el: HTMLElement) {
    if (performance.now() > programmaticScrollUntil) {
      const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 24;
      setPinnedEndState(el, atEnd);
    }
  }

  function dispose() {
    viewportResize?.disconnect();
  }

  return {
    isEndAnchored,
    anchorViewportToEnd,
    onBaseScreenAfterEnter,
    onScreenFormSubmit,
    handleViewportScroll,
    isPinnedToEnd: () => pinnedToEnd,
    dispose,
  };
}
