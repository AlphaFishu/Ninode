/**
 * Paths of a project.
 *
 * A path is a named set of screens and how they connect. The AI coding session
 * writes them to flow.json while it builds; the workbench only reads and draws
 * them. Screens are pages of the original app or the project's own new
 * screens. The original app's authored journey maps stay in
 * ../flows/journeys.ts and are not edited here.
 */
import type { JourneyNode, JourneyScenario } from "../flows/journeys";
import type { ProjectDocument } from "./api";

export interface FlowScreen {
  id: string;
  /** Page shown in the phone: an original route or a project page (p.<slug>.<page>). */
  route: string;
  title: string;
}
export interface FlowLink {
  from: string;
  to: string;
}
export interface ProjectFlow {
  id: string;
  title: string;
  screens: FlowScreen[];
  links: FlowLink[];
  /**
   * How the flow opens, every time it is picked: a starting-data preset and conditions by scope
   * (`{ "home": "non-boarding" }`). Without it the flow opens on whatever is set up.
   */
  start?: { startingData?: string; conditions?: Record<string, string> };
}
export interface ProjectFlowDoc {
  schema: number;
  flows: ProjectFlow[];
}

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.slice(0, max) : "";

/** Read flow.json defensively; unknown or broken parts are dropped. */
export function normalizeFlow(input: unknown): ProjectFlowDoc {
  const raw = (input && typeof input === "object" ? input : {}) as {
    flows?: unknown;
  };
  const flows = (Array.isArray(raw.flows) ? raw.flows : [])
    .slice(0, 80)
    .flatMap((item): ProjectFlow[] => {
      const entry = (item ?? {}) as Partial<ProjectFlow>;
      const id = text(entry.id, 80);
      if (!id) return [];
      const screens = (Array.isArray(entry.screens) ? entry.screens : [])
        .slice(0, 120)
        .flatMap((screen): FlowScreen[] => {
          const screenId = text(screen?.id, 80);
          const route = text(screen?.route, 123);
          if (!screenId || !route) return [];
          return [
            {
              id: screenId,
              route,
              title: text(screen.title, 80) || route,
            },
          ];
        });
      const ids = new Set(screens.map((screen) => screen.id));
      const links = (Array.isArray(entry.links) ? entry.links : [])
        .slice(0, 300)
        .flatMap((link): FlowLink[] => {
          const from = text(link?.from, 80),
            to = text(link?.to, 80);
          return ids.has(from) && ids.has(to) && from !== to ? [{ from, to }] : [];
        });
      const rawStart = (entry.start && typeof entry.start === "object" ? entry.start : {}) as {
        startingData?: unknown;
        conditions?: unknown;
      };
      const startingData = text(rawStart.startingData, 80) || undefined;
      const conditions = Object.fromEntries(
        Object.entries(rawStart.conditions && typeof rawStart.conditions === "object" ? rawStart.conditions : {})
          .slice(0, 20)
          .map(([scope, id]) => [text(scope, 80), text(id, 80)] as const)
          .filter(([scope, id]) => scope && id),
      );
      const start =
        startingData || Object.keys(conditions).length ? { startingData, conditions } : undefined;
      return [{ id, title: text(entry.title, 80) || "Untitled flow", screens, links, start }];
    });
  return { schema: 1, flows };
}

/** Give older projects' registered screens a map entry until a flow is authored. */
export function flowForProject({ flow, project }: ProjectDocument): ProjectFlowDoc {
  const authored = normalizeFlow(flow);
  if (authored.flows.length || !Array.isArray(project.pages) || !project.pages.length)
    return authored;
  return normalizeFlow({
    flows: [
      {
        id: "first-flow",
        title: project.name,
        screens: project.pages.map((page, index) => ({
          id: `screen-${index + 1}`,
          route: page?.id,
          title: page?.title,
        })),
        links: [],
      },
    ],
  });
}

/** A project flow's `start` as the function an authored flow carries. */
function startOf(start: NonNullable<ProjectFlow["start"]>): NonNullable<JourneyScenario["start"]> {
  return (studio) => {
    if (start.startingData) studio.applyStartingData(start.startingData);
    for (const [scope, id] of Object.entries(start.conditions ?? {})) studio.chooseJourney(id, scope);
  };
}

/**
 * A flow in the shape the compact flowchart draws. Columns follow the links
 * (how far a screen is from the start), lanes separate branches.
 */
export function chartOf(flow: ProjectFlow, prefix = ""): JourneyScenario {
  const depth = new Map<string, number>();
  const targets = new Set(flow.links.map((link) => link.to));
  const queue = flow.screens.filter((screen) => !targets.has(screen.id)).map((s) => s.id);
  if (!queue.length && flow.screens[0]) queue.push(flow.screens[0].id);
  for (const id of queue) depth.set(id, 0);
  for (let guard = 0; queue.length && guard < 2000; guard++) {
    const id = queue.shift()!;
    for (const link of flow.links.filter((item) => item.from === id))
      if (!depth.has(link.to)) {
        depth.set(link.to, depth.get(id)! + 1);
        queue.push(link.to);
      }
  }
  const lanes = new Map<number, number>();
  const nodes: JourneyNode[] = flow.screens.map((screen) => {
    const column = depth.get(screen.id) ?? 0;
    const lane = lanes.get(column) ?? 0;
    lanes.set(column, lane + 1);
    return {
      id: screen.id,
      label: screen.title,
      kind: "screen",
      route: screen.route,
      status: "implemented",
      column,
      lane,
    };
  });
  return {
    id: prefix + flow.id,
    title: flow.title,
    summary: "",
    entryConditions: [],
    nodes,
    edges: flow.links.map((link) => ({ from: link.from, to: link.to })),
    sourceFeature: "studio",
    ...(flow.start ? { start: startOf(flow.start) } : {}),
  };
}
