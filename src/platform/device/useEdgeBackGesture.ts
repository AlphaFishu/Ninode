import { ref, type ComputedRef, type Ref } from "vue";
import type { StudioContext } from "../app/context";
import type { AppChrome } from "../app/types";
import { closeTopSheet, sheetOpen } from "../app/sheetStack";

export interface EdgeBackState {
  side: "left" | "right";
  progress: number;
  y: number;
}

/**
 * System edge-swipe Back gesture (Android 15: left or right edge; iOS 18: left edge only).
 * Android edge-back dismisses open sheets/modals; iOS blocks edge-back on sheets, modals, and
 * expand overlays so they dismiss via drag-down or close button instead.
 */
export function useEdgeBackGesture(
  studio: StudioContext,
  viewportRef: Ref<HTMLElement | null>,
  chrome: ComputedRef<AppChrome>,
) {
  const edgeBack = ref<EdgeBackState | null>(null);
  let edgeStart: { side: "left" | "right"; x: number; y: number } | null = null;

  function canNavigateBack(): boolean {
    const surface = studio.os.surface.value;
    if (surface === "settings") {
      return studio.os.settingsStack.value.length > 1 || studio.os.returnedFromApp.value;
    }
    if (surface === "app") {
      if (sheetOpen.value) return studio.os.platform.value === "android";
      if (
        (chrome.value.presentation === "modal" || chrome.value.presentation === "expand") &&
        studio.os.platform.value === "ios"
      ) {
        return false;
      }
      return studio.history.value.length > 1;
    }
    return false;
  }

  function performSystemBack() {
    const surface = studio.os.surface.value;
    if (surface === "settings") {
      if (!studio.os.popSettingsRoute()) {
        if (studio.os.returnedFromApp.value) studio.os.openApp();
        else studio.os.goHome();
      }
      return;
    }
    if (surface === "app") {
      if (closeTopSheet()) return;
      studio.back();
    }
  }

  function tryStartEdgeBack(event: PointerEvent): boolean {
    const vp = viewportRef.value;
    if (!vp || event.button !== 0 || !canNavigateBack()) return false;
    const rect = vp.getBoundingClientRect();
    const scale = studio.phoneScale.value || 1;
    const localX = (event.clientX - rect.left) / scale;
    const localY = (event.clientY - rect.top) / scale;
    const edgeZone = 18;
    if (localY <= 56 || localY >= studio.device.value.h - 40) return false;
    if (localX <= edgeZone) {
      edgeStart = { side: "left", x: event.clientX, y: localY };
      return true;
    }
    if (studio.os.platform.value === "android" && localX >= studio.device.value.w - edgeZone) {
      edgeStart = { side: "right", x: event.clientX, y: localY };
      return true;
    }
    return false;
  }

  function onEdgePointerMove(event: PointerEvent) {
    if (!edgeStart) return;
    const scale = studio.phoneScale.value || 1;
    const rawDx = (event.clientX - edgeStart.x) / scale;
    const inward = edgeStart.side === "left" ? rawDx : -rawDx;
    if (inward > 4) {
      edgeBack.value = {
        side: edgeStart.side,
        progress: Math.min(1, inward / 56),
        y: edgeStart.y,
      };
    } else {
      edgeBack.value = null;
    }
  }

  function onEdgePointerUp() {
    if (!edgeStart) return;
    const armed = Boolean(edgeBack.value && edgeBack.value.progress >= 0.85);
    edgeStart = null;
    edgeBack.value = null;
    if (armed) performSystemBack();
  }

  return {
    edgeBack,
    canNavigateBack,
    performSystemBack,
    tryStartEdgeBack,
    onEdgePointerMove,
    onEdgePointerUp,
  };
}
