import type { ProductPack, RouteId, ScenarioBranchGroup } from "../../platform/app/types";
import type { StudioContext } from "../../platform/app/context";
import { arrivalOf } from "../../platform/app/arrival";

export function activeBranchGroup(
  pack: Pick<ProductPack, "scenarios">,
  route: RouteId,
  studio: StudioContext,
): ScenarioBranchGroup | null {
  const group = pack.scenarios.branches[route];
  if (!group) return null;
  if (group.when && !group.when(studio)) return null;
  if (!group.branches.length) return null;
  return group;
}

/**
 * Whether a page's Journey tab has something to try, read from the app's declarations without
 * opening the page: its sheet previews or branches, an arrival to replay, or a condition set with
 * more than one pick. The tour uses it to send the phone to such a page (owner, 2026-12-13).
 */
export function pageHasJourney(studio: StudioContext, route: RouteId): boolean {
  if (activeBranchGroup(studio.pack, route, studio) || arrivalOf(studio, route)) return true;
  const scenarios = studio.pack.scenarios;
  const scope = scenarios.journeyScope(route) || `page:${route}`;
  return [scope, ...(scenarios.conditionSets?.(scope) ?? [])].some(
    (set) => scenarios.journeyChoices(set).length > 1,
  );
}
