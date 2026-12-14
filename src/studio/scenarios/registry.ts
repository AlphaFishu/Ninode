import type { ProductPack, RouteId, ScenarioBranchGroup } from "../../platform/app/types";
import type { StudioContext } from "../../platform/app/context";
import { arrivalOf } from "../../platform/app/arrival";

function normalizeGroups(
  entry: ScenarioBranchGroup | readonly ScenarioBranchGroup[] | undefined,
): readonly ScenarioBranchGroup[] {
  if (!entry) return [];
  return Array.isArray(entry) ? entry : [entry as ScenarioBranchGroup];
}

function visibleGroups(
  groups: readonly ScenarioBranchGroup[],
  studio: StudioContext,
): ScenarioBranchGroup[] {
  return groups.filter((group) => {
    if (!group || !group.branches.length) return false;
    if (group.when && !group.when(studio)) return false;
    return true;
  });
}

/** All active branch/trigger groups for a route (supports single group or array of groups). */
export function activeBranchGroups(
  pack: Pick<ProductPack, "scenarios">,
  route: RouteId,
  studio: StudioContext,
): ScenarioBranchGroup[] {
  return visibleGroups(normalizeGroups(pack.scenarios.branches[route]), studio);
}

/** First active branch group for a route (backward-compatible helper). */
export function activeBranchGroup(
  pack: Pick<ProductPack, "scenarios">,
  route: RouteId,
  studio: StudioContext,
): ScenarioBranchGroup | null {
  return activeBranchGroups(pack, route, studio)[0] ?? null;
}

/** Active app-wide trigger groups (push tap, deep link, session expiry, background event). */
export function activeAppTriggerGroups(
  pack: Pick<ProductPack, "scenarios">,
  studio: StudioContext,
): ScenarioBranchGroup[] {
  return visibleGroups(pack.scenarios.appTriggers ?? [], studio);
}

/** Active user-tappable picker/filter sheet preview group for a route (shown under 2 State). */
export function activeSheetPreviewGroup(
  pack: Pick<ProductPack, "scenarios">,
  route: RouteId,
  studio: StudioContext,
): ScenarioBranchGroup | null {
  const group = pack.scenarios.sheetPreviews?.[route];
  if (!group || !group.branches.length) return null;
  if (group.when && !group.when(studio)) return null;
  return group;
}

/**
 * Whether a page's Journey tab has route-specific events to try, read from the app's declarations
 * without opening the page: its route triggers/branches, an arrival to replay, or a condition set
 * with more than one pick. (App-wide triggers apply everywhere, so they do not make a quiet page
 * count as an event page for the tour; owner, 2026-12-13.)
 */
export function pageHasJourney(studio: StudioContext, route: RouteId): boolean {
  if (activeBranchGroups(studio.pack, route, studio).length > 0 || arrivalOf(studio, route)) {
    return true;
  }
  const scenarios = studio.pack.scenarios;
  const mains = scenarios.journeyScopes
    ? [...scenarios.journeyScopes(route)]
    : [scenarios.journeyScope(route) || `page:${route}`];
  return mains.some((scope) =>
    [scope, ...(scenarios.conditionSets?.(scope) ?? [])].some(
      (set) => scenarios.journeyChoices(set).length > 1,
    ),
  );
}
