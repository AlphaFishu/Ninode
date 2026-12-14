import { ref, type Ref } from "vue";
import type { BaseData, ProductPack, ProfileState, RouteId } from "../app/types";
import type { StudioRouter } from "./navigation/router";
import type { CheckpointTrail } from "./navigation/checkpoints";
import type { ReturnBoundaryManager } from "./navigation/returnBoundary";

export type CacheResetScope = "interactions" | "all";

export interface ResetController {
  runRevision: Ref<number>;
  suspendPreview: Ref<boolean>;
  refreshPage: () => void;
  runFromStart: () => void;
  previousStep: () => boolean;
  clearCache: (scope?: CacheResetScope) => void;
}

export function createResetController<TData extends BaseData>(deps: {
  pack: ProductPack<TData>;
  data: Ref<TData>;
  startingData: Ref<string>;
  startRoute: Ref<RouteId>;
  profile: Ref<ProfileState | null>;
  router: StudioRouter;
  checkpoints: CheckpointTrail;
  boundaries: ReturnBoundaryManager;
  bumpEpoch: () => number;
  clearPending: () => void;
  setPresentation: (presentation: string) => void;
  clearTransient?: () => void;
  resetAllConditions?: () => void;
  onDataReplaced?: () => void;
}): ResetController {
  const runRevision = ref(0);
  const suspendPreview = ref(false);

  /** Cancels pending work and remounts the current route from the top. Keeps everything else. */
  function refreshPage() {
    deps.bumpEpoch();
    runRevision.value += 1;
  }

  /** Goes to the start page with current data, conditions, and profile intact. */
  function runFromStart() {
    deps.bumpEpoch();
    deps.boundaries.clear();
    deps.router.restore(
      {
        route: deps.startRoute.value,
        history: [deps.startRoute.value],
        previousRoute: null,
      },
      "none",
    );
    deps.setPresentation("normal");
    runRevision.value += 1;
  }

  /** Restores prior navigation + presentation checkpoint. Never undoes data or replays steps. */
  function previousStep(): boolean {
    const checkpoint = deps.checkpoints.pop();
    if (!checkpoint) return false;
    deps.bumpEpoch();
    deps.router.restore(
      {
        route: checkpoint.route,
        history: checkpoint.history,
        previousRoute: checkpoint.previousRoute,
      },
      "pop",
    );
    deps.setPresentation(checkpoint.presentation);
    return true;
  }

  function clearCache(scope: CacheResetScope = "interactions") {
    deps.bumpEpoch();
    deps.clearPending();
    deps.clearTransient?.();
    deps.boundaries.clear();
    deps.checkpoints.clear();
    deps.pack.sessionState?.clear();

    if (scope === "interactions") {
      deps.data.value = deps.pack.data.clearInteractions(deps.data.value);
    } else {
      const fresh = deps.pack.data.create(deps.startingData.value);
      if (deps.pack.profile && deps.profile.value) {
        const plainProfile = JSON.parse(JSON.stringify(deps.profile.value)) as ProfileState;
        deps.pack.profile.apply(fresh, plainProfile);
        fresh.profile = plainProfile;
      }
      deps.data.value = fresh;
      deps.router.clearCompleted();
      deps.resetAllConditions?.();
      deps.onDataReplaced?.();
    }

    deps.router.restore(
      {
        route: deps.startRoute.value,
        history: [deps.startRoute.value],
        previousRoute: null,
      },
      "none",
    );
    deps.router.resetOrigin();
    deps.setPresentation("normal");
    runRevision.value += 1;
  }

  return {
    runRevision,
    suspendPreview,
    refreshPage,
    runFromStart,
    previousStep,
    clearCache,
  };
}
