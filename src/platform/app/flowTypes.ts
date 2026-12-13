export interface JourneyNode {
  id: string;
  label: string;
  kind: "screen" | "decision" | "event" | "boundary" | "result" | "gap";
  /** The page this step shows. Decisions and events usually have none. */
  route?: string;
  detail?: string;
  status?: "implemented" | "bounded" | "gap";
  /** Ordering hints, packed by the layout. Not pixel positions. */
  column: number;
  lane?: number;
}

export interface JourneyEdge {
  from: string;
  to: string;
  label?: string;
  condition?: string;
  tone?: "normal" | "positive" | "negative" | "muted";
}

export interface JourneyScenario {
  id: string;
  /**
   * Runs when the flow is picked in the flow list (not on every tap of a flow already picked):
   * load the starting data, choose the conditions and the look the flow begins from.
   */
  start?: (studio: import("./context").StudioContext) => void;
  title: string;
  summary: string;
  entryConditions: string[];
  nodes: JourneyNode[];
  edges: JourneyEdge[];
  /** Feature key in the product's source knowledge. */
  sourceFeature: string;
  sourceDecisionIds?: string[];
  limits?: string[];
}

export interface JourneyDomain {
  id: string;
  title: string;
  scenarios: JourneyScenario[];
}

export const n = (
  id: string,
  label: string,
  kind: JourneyNode["kind"],
  column: number,
  lane = 0,
  options: Partial<Pick<JourneyNode, "route" | "detail" | "status">> = {},
): JourneyNode => ({
  id,
  label,
  kind,
  column,
  lane,
  status: kind === "gap" ? "gap" : kind === "boundary" ? "bounded" : "implemented",
  ...options,
});

export const e = (
  from: string,
  to: string,
  label?: string,
  tone: NonNullable<JourneyEdge["tone"]> = "normal",
  condition?: string,
): JourneyEdge => ({ from, to, label, tone, condition });
