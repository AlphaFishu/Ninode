import type { ProductPack, RouteId, ScenarioBranchGroup } from "../../platform/app/types";
import type { StudioContext } from "../../platform/app/context";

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
