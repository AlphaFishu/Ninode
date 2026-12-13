export { n, e } from "../../platform/app/flowTypes";
export type {
  JourneyDomain,
  JourneyEdge,
  JourneyNode,
  JourneyScenario,
} from "../../platform/app/flowTypes";
import type { JourneyDomain, JourneyScenario } from "../../platform/app/flowTypes";
import type { ProductPack } from "../../platform/app/types";

export function scenariosOfPack(pack: Pick<ProductPack, "journeys" | "overviewJourney">): {
  domains: readonly JourneyDomain[];
  overview?: JourneyScenario;
  all: JourneyScenario[];
} {
  const all: JourneyScenario[] = [];
  if (pack.overviewJourney) all.push(pack.overviewJourney);
  all.push(...pack.journeys.flatMap((domain) => domain.scenarios));
  return { domains: pack.journeys, overview: pack.overviewJourney, all };
}
