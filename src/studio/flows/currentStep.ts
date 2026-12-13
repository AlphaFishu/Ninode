/**
 * Which one step of a flow the phone is on. Several steps can show the same
 * page (a multi-step form can have three), so the route alone is not enough.
 *
 * - Choosing a step on a map, the mini map or the Flows page remembers it.
 * - Tapping on in the phone moves along the flow: when the new page is the
 *   next step of the remembered one, that step becomes current.
 * - Otherwise the earliest step on that page is current.
 * Presentation only; it never changes app data.
 */
import { ref } from "vue";
import type { JourneyScenario } from "./journeys";

const chosen = ref<{ flow: string; step: string; route: string } | null>(null);

export function chooseStep(flow: string, step: string, route: string) {
  chosen.value = { flow, step, route };
}

/** The flow of the remembered step, if any: the flow last started or chosen. */
export function chosenFlow(): string | null {
  return chosen.value?.flow ?? null;
}

/** Call when the phone's page changes, with the flow the map shows. */
export function followRoute(
  flow: JourneyScenario | null | undefined,
  route: string,
) {
  const current = chosen.value;
  if (!current || current.route === route) return;
  if (!flow || flow.id !== current.flow) return void (chosen.value = null);
  const next = flow.edges
    .filter((edge) => edge.from === current.step)
    .map((edge) => flow.nodes.find((node) => node.id === edge.to))
    .find((node) => node?.route === route);
  chosen.value = next ? { flow: flow.id, step: next.id, route } : null;
}

/** The single step the phone is on in this flow, if the page is in it. */
export function stepHere(
  flow: JourneyScenario,
  route: string,
): string | undefined {
  const same = flow.nodes.filter((node) => node.route === route);
  if (same.length <= 1) return same[0]?.id;
  const current = chosen.value;
  if (
    current &&
    current.flow === flow.id &&
    current.route === route &&
    same.some((node) => node.id === current.step)
  )
    return current.step;
  return [...same].sort(
    (a, b) => a.column - b.column || (a.lane ?? 0) - (b.lane ?? 0),
  )[0].id;
}

/**
 * The page where a step or an arrow happens. A step with a page is that page.
 * A decision, an event or an arrow happens on the nearest page before it, so
 * walk back along the arrows that lead to it until a step has a page.
 * `key` is a chart selection: "step:<id>" or "arrow:<index>".
 */
export function pageOf(flow: JourneyScenario, key: string) {
  const start = key.startsWith("arrow:")
    ? flow.edges[Number(key.slice(6))]?.from
    : key.slice(5);
  const seen = new Set<string>();
  const queue = start ? [start] : [];
  while (queue.length) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const node = flow.nodes.find((item) => item.id === id);
    if (node?.route) return node;
    for (const edge of flow.edges) if (edge.to === id) queue.push(edge.from);
  }
  return undefined;
}

/** A flow's first screen: the leftmost stop with a page that no earlier stop leads to. */
export function firstRouteNode(line: JourneyScenario) {
  const incoming = new Set<string>();
  const byId = new Map(line.nodes.map((node) => [node.id, node]));
  for (const edge of line.edges) {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    if (from && to && to.column > from.column) incoming.add(edge.to);
  }
  const ordered = [...line.nodes].sort(
    (a, b) => a.column - b.column || (a.lane ?? 0) - (b.lane ?? 0),
  );
  return (
    ordered.find((node) => !incoming.has(node.id) && node.route) ??
    ordered.find((node) => node.route)
  );
}
