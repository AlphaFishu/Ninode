import type { RouteId } from "../../app/types";
import type { RouterStateSnapshot, StudioRouter } from "./router";

export interface ReturnBoundaryManager {
  captureReturn: (name: string) => void;
  closeTo: (name: string) => RouteId;
  hasBoundary: (name: string) => boolean;
  clear: () => void;
}

/**
 * Captures the caller route and history when entering a multi-entry flow so
 * Close returns directly to the caller, discarding completed child steps
 * rather than stepping backward one screen at a time.
 */
export function createReturnBoundary(
  router: StudioRouter,
  homeRoute: RouteId,
): ReturnBoundaryManager {
  const captured = new Map<string, RouterStateSnapshot>();

  function captureReturn(name: string) {
    if (!name) return;
    captured.set(name, {
      route: router.route.value,
      history: [...router.history.value],
      previousRoute: router.previousRoute.value,
    });
  }

  function closeTo(name: string): RouteId {
    const saved = captured.get(name);
    if (saved) {
      captured.delete(name);
      router.restore(saved, "pop");
      return router.route.value;
    }
    return router.returnToRoute(homeRoute);
  }

  return {
    captureReturn,
    closeTo,
    hasBoundary: (name) => captured.has(name),
    clear: () => captured.clear(),
  };
}
