import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from "vue";
import type { StudioContext } from "../app/context";
import { bodyInset, COMPARE_GAP, COMPARE_LABEL, resolvePhoneScale } from "./previewScale";

/** Room kept below the phone: 16px, as much as the stage leaves above it (owner, 2026-12-13). */
const PHONE_BOTTOM_ROOM = 16;

/** Height the level page name row adds above the phone (see recomputeScale). */
const PAGE_NAME_ROW = 20;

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
        // Leave 16px inside the grid, all of it below the phone, as much as stands above it; the
        // phone's shadow is all but gone by then, and the phone takes the rest (owner, 2026-12-13).
        const remainingToBottom = Math.floor(
          Math.min(gridRect.height, winH - gridRect.top) - PHONE_BOTTOM_ROOM,
        );
        availH = Math.max(240, remainingToBottom);
        const gridW = grid.clientWidth || gridRect.width || winW - 120;
        // Console hidden: the phone may use the whole width. 48 = gap to the console, 26 = page ID gutter.
        const hasConsole = Boolean(grid.querySelector(".studio-test-column"));
        const consoleW = gridW >= 820 ? 300 : 250;
        // The slim note left where the console was, when two phones needed its room.
        // 16 = its gap. Comparing, the page ID stands 8px right of the project's phone: 22px, not 26.
        const aside = grid.querySelector<HTMLElement>(".studio-console-aside");
        // Console off: its switch stands 16px right of the phone (about 90px wide).
        const consoleOff = grid.querySelector<HTMLElement>(".studio-console-off");
        const besideW = hasConsole
          ? consoleW + 48
          : aside
            ? aside.offsetWidth + 16
            : consoleOff
              ? consoleOff.offsetWidth + 16
              : 0;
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
    // Centre the phone and console on the height when the phone does not fill it: at its 100%
    // limit, or held smaller by the width. Half the spare height becomes the grid's top padding
    // (--phone-centre), which leaves the grid's own box, and so this measure, unchanged. The page
    // name stays put at the top (owner, 2026-12-13).
    if (grid) {
      const inset = bodyInset(studio.device.value);
      const phoneH = (studio.device.value.h + inset.y * 2) * (scale > 0 ? scale : 1);
      const spare = availH - phoneH;
      // Equal room above the phone (from the stage's top, or from the name row on top) and below
      // it: 16px or 6px stand above the grid, and PHONE_BOTTOM_ROOM stays below the phone.
      const padTop = studio.pageNameOnTop.value ? 6 : 16;
      const centre =
        isStacked || studio.previewScaleMode.value !== "fit"
          ? 0
          : Math.max(0, Math.min(spare, Math.floor((spare + PHONE_BOTTOM_ROOM - padTop) / 2)));
      grid.style.setProperty("--phone-centre", `${centre}px`);
    }
    // The page name goes level above the phone only if Auto-fit would still show the phone at 100%
    // with that row taken: 6px more top padding + the 24px row + 6px gap - the 16px padding the
    // upright name leaves = 20px. Measured the same way from either layout, so it cannot flip.
    const rowH = studio.pageNameOnTop.value ? 0 : PAGE_NAME_ROW;
    studio.pageNameOnTop.value =
      isStacked ||
      resolvePhoneScale({ width: availW, height: availH - rowH }, studio.device.value, {
        mode: "fit",
        height: studio.previewHeight.value,
        maximum: 1,
      }) >= 0.999;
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
