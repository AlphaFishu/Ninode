import { onBeforeUnmount, onMounted, ref, watch, type Ref } from "vue";

/** What sits under the status bar: a plain light or dark surface, or a picture the page knows best. */
export type UnderBar = "light" | "dark" | "picture" | null;

/**
 * Reads what is under the clock and the battery as the page scrolls, so the status bar turns
 * dark over a light surface and light over a dark one, as a well-made app switches it (owner,
 * 2026-12-11: a white clock stayed on after a dark header scrolled away). Over a photo or a
 * gradient the page's own choice stands: only the page knows how dark its picture is.
 */
export function useStatusBarContrast(viewport: Ref<HTMLElement | null>) {
  const under = ref<UnderBar>(null);
  let frame = 0;

  function read(): UnderBar {
    const screen = viewport.value;
    const bar = screen?.querySelector(".os-status");
    if (!screen || !bar) return null;
    const box = bar.getBoundingClientRect();
    const y = box.top + box.height / 2;
    // The time's side and the battery's side, clear of the island or camera hole.
    const seen = [0.16, 0.84].map((at) => surfaceAt(screen, box.left + box.width * at, y));
    // Both sides on one plain surface: follow it. Anything else: the page decides.
    if (seen[0] && seen[0] !== "picture" && seen[0] === seen[1]) return seen[0];
    return seen.includes("picture") ? "picture" : null;
  }

  function schedule() {
    if (frame || typeof requestAnimationFrame !== "function") return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      under.value = read();
    });
  }

  // Scrolling moves what is under the bar; a page or platform change settles after its animation;
  // a photo finishing loading changes it in place. Heard on the document: the phone screen is
  // rebuilt when the platform changes.
  const events = ["scroll", "transitionend", "animationend", "load"] as const;
  const onEvent = (e: Event) => {
    if (e.target instanceof Node && viewport.value?.contains(e.target)) schedule();
  };
  // A page that mounts late (after a refresh the studio restores it a moment after the first
  // read) or swaps its content without scrolling: re-read when the screen's elements change
  // (owner, 2026-12-11: after a refresh the clock stayed dark on a photo until the first swipe).
  const changes = typeof MutationObserver === "undefined" ? null : new MutationObserver(schedule);
  watch(
    viewport,
    (screen) => {
      changes?.disconnect();
      if (screen) changes?.observe(screen, { childList: true, subtree: true });
      schedule();
    },
    { immediate: true },
  );
  onMounted(() => {
    for (const e of events) document.addEventListener(e, onEvent, { capture: true, passive: true });
    schedule();
  });
  onBeforeUnmount(() => {
    changes?.disconnect();
    for (const e of events) document.removeEventListener(e, onEvent, { capture: true });
    if (frame && typeof cancelAnimationFrame === "function") cancelAnimationFrame(frame);
  });

  return { under, recheck: schedule };
}

function surfaceAt(screen: Element, x: number, y: number): UnderBar {
  const hit = document
    .elementsFromPoint(x, y)
    .find((el) => screen.contains(el) && !el.closest(".device-os-status-layer"));
  for (let el: Element | null = hit ?? null; el && el !== screen; el = el.parentElement) {
    if (el instanceof HTMLImageElement || el instanceof HTMLVideoElement || el instanceof HTMLCanvasElement) {
      return "picture";
    }
    const style = getComputedStyle(el);
    if (style.backgroundImage !== "none") return "picture";
    const rgba = style.backgroundColor.match(/[\d.]+/g)?.map(Number);
    if (!rgba || (rgba[3] ?? 1) < 0.6) continue;
    const [r = 0, g = 0, b = 0] = rgba;
    // Relative luminance, rounded: above the middle grey reads as a light surface.
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 140 ? "light" : "dark";
  }
  return null;
}
