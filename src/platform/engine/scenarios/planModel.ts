import type { ProductPack, RouteId, ScenePlan } from "../../app/types";
import { emptyScenePlan, validateScenePlan } from "../data/validation";

export type { ScenePlan } from "../../app/types";

export function createScenePlan(): ScenePlan {
  return emptyScenePlan();
}

export function cloneScenePlan(plan: ScenePlan): ScenePlan {
  const sections: Record<string, Record<string, string>> = {};
  for (const [route, slots] of Object.entries(plan.sections)) {
    sections[route] = { ...slots };
  }
  return {
    journeys: { ...plan.journeys },
    pages: { ...plan.pages },
    sections,
  };
}

export function sanitizeScenePlan(
  input: unknown,
  pack: Pick<ProductPack, "scenarios">,
  validRoutes?: ReadonlySet<RouteId>,
): { plan: ScenePlan; error?: string } {
  const result = validateScenePlan(input, pack, validRoutes);
  if (result.error || !result.plan) {
    return { plan: emptyScenePlan(), error: result.error };
  }
  return { plan: result.plan };
}
