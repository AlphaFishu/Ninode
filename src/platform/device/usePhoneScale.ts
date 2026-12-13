import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from "vue";
import type { StudioContext } from "../app/context";
import { COMPARE_GAP, COMPARE_LABEL, resolvePhoneScale } from "./previewScale";

export function usePhoneScale(containerRef: Ref<HTMLElement | null>, studio: StudioContext) {
  let resizeObserver: ResizeObserver | null = null;

  function recomputeScale() {
    const host = containerRef.value;
    const stage = host?.closest(".studio-stage") as HTMLElement | null;
    const grid = host?.closest(".studio-stage-grid") as HTMLElement | null;
    const winW =
      typeof window !== "undefined" ? (window.visualViewport?.width ?? window.innerWidth) : 1280;
    const winH =
      typeof window !== "undefined" ? (window.visualViewport?.height ?? window.innerHeight) : 800;
    const isStacked = winW <= 767;

    let availH = Math.max(240, winH - 180);
    let availW = Math.max(260, winW - 360);
    // The width two phones would have with the console beside them (comparing only).
    let besideConsoleW = Infinity;

    if (stage && grid) {
      const gridRect = grid.getBoundingClientRect();
      if (gridRect.width <= 0 && gridRect.height <= 0) return;
      if (isStacked) {
        availW = Math.max(240, stage.clientWidth - 24);
        availH = Math.max(360, winH - 210);
      } else {
        // Leave 18px inside the grid (+ 8px canvas bottom padding = 26px total) so the phone's 24px shadow fades cleanly without wasting vertical scale room.
        const remainingToBottom = Math.floor(Math.min(gridRect.height, winH - gridRect.top) - 18);
        availH = Math.max(240, remainingToBottom);
        const gridW = grid.clientWidth || gridRect.width || winW - 120;
        // Console hidden: the phone may use the whole width. 48 = gap to the console, 26 = page ID gutter.
        const hasConsole = Boolean(grid.querySelector(".studio-test-column"));
        const consoleW = gridW >= 820 ? 300 : 250;
        // The slim note left where the console was, when two phones needed its room.
        // 16 = its gap. Comparing, the page ID stands 8px right of the project's phone: 22px, not 26.
        const aside = grid.querySelector<HTMLElement>(".studio-console-aside");
        const besideW = hasConsole ? consoleW + 48 : aside ? aside.offsetWidth + 16 : 0;
        const gutter = studio.compareShown.value ? 22 : 26;
        availW = Math.max(240, Math.floor(gridW - besideW - gutter));
        besideConsoleW = Math.max(240, Math.floor(gridW - consoleW - 48 - gutter));
      }
    }

    // Comparing: two phones share the width, with a gap between them.
    // Each phone's name sits above it.
    const pair = (w: number) => Math.max(100, Math.floor((w - COMPARE_GAP) / 2));
    if (studio.compareShown.value) {
      availW = pair(availW);
      availH = Math.max(200, availH - COMPARE_LABEL);
    }

    const fit = (width: number) =>
      resolvePhoneScale({ width, height: availH }, studio.device.value, {
        mode: studio.previewScaleMode.value,
        height: studio.previewHeight.value,
        maximum: 1,
      });
    const scale = fit(availW);
    // Crowded: with the console beside them, two phones would be smaller than the height allows.
    // The grid's width does not change when the console goes, so this cannot flip back and forth.
    studio.compareCrowded.value =
      studio.compareShown.value && !isStacked && Number.isFinite(besideConsoleW) && fit(pair(besideConsoleW)) < fit(100000) - 0.005;
    studio.phoneScale.value = scale > 0 ? scale : 1;
  }

  onMounted(() => {
    void nextTick(() => requestAnimationFrame(recomputeScale));
    if (typeof ResizeObserver !== "undefined" && containerRef.value) {
      resizeObserver = new ResizeObserver(recomputeScale);
      const studioRoot = containerRef.value.closest(".studio");
      const stage = containerRef.value.closest(".studio-stage");
      const grid = containerRef.value.closest(".studio-stage-grid");
      const head = stage?.querySelector(".studio-stage-head");
      const dock = stage?.querySelector(".studio-phone-tools-dock");
      if (studioRoot) resizeObserver.observe(studioRoot);
      if (stage) resizeObserver.observe(stage);
      if (grid) resizeObserver.observe(grid);
      if (head) resizeObserver.observe(head);
      if (dock) resizeObserver.observe(dock);
    }
    window.addEventListener("resize", recomputeScale);
    window.visualViewport?.addEventListener("resize", recomputeScale);
  });

  watch(
    () => [studio.device.value, studio.previewScaleMode.value, studio.previewHeight.value, studio.compareShown.value],
    () => requestAnimationFrame(recomputeScale),
  );

  onBeforeUnmount(() => {
    resizeObserver?.disconnect();
    window.removeEventListener("resize", recomputeScale);
    window.visualViewport?.removeEventListener("resize", recomputeScale);
  });

  return { recomputeScale };
}
