import type { PageSurfacePolicy } from "../../app/types";

const BASE_POLICIES: Record<string, PageSurfacePolicy> = {
  ready: { surface: "none", blocksContent: false, hidesContent: false },
  skeleton: { surface: "page", blocksContent: true, hidesContent: true },
  loading: { surface: "page", blocksContent: true, hidesContent: true },
  offline: { surface: "page", blocksContent: true, hidesContent: true },
  "load-error": { surface: "page", blocksContent: true, hidesContent: true },
  maintenance: { surface: "page", blocksContent: true, hidesContent: true },
  empty: { surface: "page", blocksContent: false, hidesContent: true },
  "no-results": { surface: "page", blocksContent: false, hidesContent: true },
  "permission-denied": { surface: "page", blocksContent: true, hidesContent: true },
  "force-update": { surface: "page", blocksContent: true, hidesContent: true },
  "offline-sheet": { surface: "sheet", blocksContent: true, hidesContent: false },
  "load-error-sheet": { surface: "sheet", blocksContent: true, hidesContent: false },
  "update-required": { surface: "sheet", blocksContent: true, hidesContent: false },
};

const SECTION_STATES = new Set(["loading", "load-error", "maintenance"]);

export function resolvePagePolicy(
  stateId: string,
  customPolicies?: Record<string, PageSurfacePolicy>,
): PageSurfacePolicy {
  if (customPolicies && stateId in customPolicies) return customPolicies[stateId];
  if (stateId in BASE_POLICIES) return BASE_POLICIES[stateId];
  if (stateId.endsWith("-sheet")) {
    return { surface: "sheet", blocksContent: true, hidesContent: false };
  }
  return { surface: "page", blocksContent: true, hidesContent: true };
}

export function resolveSectionPolicy(stateId: string): PageSurfacePolicy {
  if (!stateId || stateId === "ready") {
    return { surface: "none", blocksContent: false, hidesContent: false };
  }
  if (SECTION_STATES.has(stateId)) {
    return { surface: "section", blocksContent: false, hidesContent: true };
  }
  return { surface: "section", blocksContent: false, hidesContent: true };
}
