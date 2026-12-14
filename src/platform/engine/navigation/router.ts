import { ref, shallowRef, type Ref } from "vue";
import type { RouteId } from "../../app/types";

export type TransitionName =
  | "push"
  | "pop"
  | "modal-open"
  | "modal-close"
  | "expand-open"
  | "expand-close"
  /** Between pages that share a top bar (`chrome.continues`): the content changes in place. */
  | "continue"
  | "none";

export interface RouterOptions {
  homeRoute: RouteId;
  hasRoute: (route: RouteId) => boolean;
  initialRoute?: RouteId;
  syncHash?: boolean;
  onBeforeNavigate?: (from: RouteId, to: RouteId) => void;
  onNavigate?: (from: RouteId, to: RouteId) => void;
  /** Optional arrival interceptor for direct URL hash changes (`location.hash = '#/...'`). */
  onHashNavigate?: (to: RouteId) => void;
}

export interface RouterStateSnapshot {
  route: RouteId;
  history: RouteId[];
  previousRoute: RouteId | null;
}

export interface StudioRouter {
  route: Ref<RouteId>;
  history: Ref<RouteId[]>;
  previousRoute: Ref<RouteId | null>;
  transitionName: Ref<TransitionName>;
  navigate: (target: RouteId, push?: boolean) => RouteId;
  back: () => boolean;
  returnToRoute: (target: RouteId) => RouteId;
  restore: (snapshot: RouterStateSnapshot, transition?: TransitionName) => void;
  resetOrigin: () => void;
  /** Read the address again: a route named in it may have been added after the router started. */
  syncFromHash: () => void;
  markCompleted: (stepKey: string) => void;
  isCompleted: (stepKey: string) => boolean;
  clearCompleted: () => void;
  dispose: () => void;
}

export function routeFromHash(hash: string): RouteId | null {
  const match = /^#\/([^?#]+)$/.exec(hash.trim());
  return match ? decodeURIComponent(match[1]) : null;
}

export function createStudioRouter(options: RouterOptions): StudioRouter {
  const resolveValid = (candidate: RouteId | null | undefined): RouteId =>
    candidate && options.hasRoute(candidate) ? candidate : options.homeRoute;

  const canUseHash =
    Boolean(options.syncHash) && typeof window !== "undefined" && typeof window.location === "object";

  const initialFromHash = canUseHash ? routeFromHash(window.location.hash) : null;
  const start = resolveValid(initialFromHash ?? options.initialRoute ?? options.homeRoute);

  const route = ref<RouteId>(start);
  const history = shallowRef<RouteId[]>([start]);
  const previousRoute = ref<RouteId | null>(null);
  const transitionName = ref<TransitionName>("none");
  const completedSteps = new Set<string>();

  function writeHash(target: RouteId, pushHistory: boolean) {
    if (!canUseHash) return;
    const url = new URL(window.location.href);
    const nextHash = `#/${encodeURIComponent(target)}`;
    if (url.hash === nextHash) return;
    url.hash = nextHash;
    if (pushHistory) window.history.pushState(window.history.state, "", url);
    else window.history.replaceState(window.history.state, "", url);
  }

  function applyRoute(
    target: RouteId,
    nextHistory: RouteId[],
    nextPrevious: RouteId | null,
    transition: TransitionName,
    pushBrowserHash: boolean,
  ): RouteId {
    const valid = resolveValid(target);
    const from = route.value;
    options.onBeforeNavigate?.(from, valid);
    transitionName.value = transition;
    previousRoute.value = nextPrevious;
    route.value = valid;
    history.value = nextHistory.length ? nextHistory : [valid];
    writeHash(valid, pushBrowserHash);
    options.onNavigate?.(from, valid);
    return valid;
  }

  function navigate(target: RouteId, push = true): RouteId {
    const valid = resolveValid(target);
    const from = route.value;
    if (valid === from) {
      transitionName.value = "none";
      return valid;
    }
    const nextHistory = push ? [...history.value, valid] : [...history.value.slice(0, -1), valid];
    return applyRoute(valid, nextHistory, from, push ? "push" : "none", push);
  }

  function back(): boolean {
    if (history.value.length <= 1) {
      // A screen opened on its own (a link, "Go to screen", a reload) still leads back to home.
      if (route.value === options.homeRoute) return false;
      applyRoute(options.homeRoute, [options.homeRoute], null, "pop", false);
      return true;
    }
    const from = route.value;
    const nextHistory = history.value.slice(0, -1);
    const target = resolveValid(nextHistory[nextHistory.length - 1]);
    const nextPrevious = nextHistory.length > 1 ? nextHistory[nextHistory.length - 2] : null;
    applyRoute(target, nextHistory, nextPrevious, "pop", false);
    void from;
    return true;
  }

  function returnToRoute(target: RouteId): RouteId {
    const valid = resolveValid(target);
    const idx = history.value.lastIndexOf(valid);
    if (idx >= 0) {
      const nextHistory = history.value.slice(0, idx + 1);
      const nextPrevious = idx > 0 ? nextHistory[idx - 1] : null;
      return applyRoute(valid, nextHistory, nextPrevious, "pop", false);
    }
    return applyRoute(valid, [valid], null, "pop", false);
  }

  function restore(snapshot: RouterStateSnapshot, transition: TransitionName = "pop") {
    const valid = resolveValid(snapshot.route);
    const validHistory = snapshot.history.filter((r) => options.hasRoute(r));
    const nextHistory = validHistory.length ? validHistory : [valid];
    if (nextHistory[nextHistory.length - 1] !== valid) nextHistory.push(valid);
    applyRoute(valid, nextHistory, snapshot.previousRoute, transition, false);
  }

  function resetOrigin() {
    previousRoute.value = null;
  }

  function onHashChange() {
    if (!canUseHash) return;
    const parsed = routeFromHash(window.location.hash);
    const valid = resolveValid(parsed);
    if (valid === route.value) return;
    if (options.onHashNavigate) {
      options.onHashNavigate(valid);
      return;
    }
    navigate(valid, true);
  }

  /**
   * Routes can be added after the router has started (a project's own pages). An address that
   * named one of them fell back to Home at the start; open it once the route exists. The address
   * itself was never rewritten, and nothing happens when it already matches the screen.
   */
  function syncFromHash() {
    if (!canUseHash) return;
    const parsed = routeFromHash(window.location.hash);
    if (!parsed || parsed === route.value || !options.hasRoute(parsed)) return;
    applyRoute(parsed, [parsed], null, "none", false);
  }

  if (canUseHash) {
    window.addEventListener("hashchange", onHashChange);
  }

  return {
    route,
    history,
    previousRoute,
    transitionName,
    navigate,
    back,
    returnToRoute,
    restore,
    resetOrigin,
    syncFromHash,
    markCompleted: (stepKey) => completedSteps.add(stepKey),
    isCompleted: (stepKey) => completedSteps.has(stepKey),
    clearCompleted: () => completedSteps.clear(),
    dispose: () => {
      if (canUseHash) window.removeEventListener("hashchange", onHashChange);
    },
  };
}
