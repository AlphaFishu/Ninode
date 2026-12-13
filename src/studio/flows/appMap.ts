/**
 * The app's own map (Master): every page once, joined by every arrow the product's flows draw.
 * Derived, never authored, so it cannot disagree with the flows it is made of:
 *
 * - The overview gives the spine: the tabs and the ways between areas.
 * - Each flow adds its detail: decisions, events, outcomes, extra pages.
 * - A page is one step however many flows pass through it. A second step on the same page inside
 *   one flow (an outcome shown on that page) stays its own step.
 * - An overview arrow that a flow spells out through steps the overview leaves out (Pay → Ticket
 *   issued, where the flow has Pay → Authorization → Ticket issued) is dropped: the flow's detail
 *   is the truth. A longer way round through pages the overview already shows is another way, not
 *   the same one, so that arrow stays.
 * - A page in no flow still shows, unlinked.
 *
 * Column and lane are ordering hints for the chart and the mini map: column is how many steps a
 * step is from the start, lane keeps each branch on its own row. Presentation only.
 */
import type { JourneyEdge, JourneyNode, JourneyScenario } from "./journeys";

const byOrder = (a: JourneyNode, b: JourneyNode) =>
  a.column - b.column || (a.lane ?? 0) - (b.lane ?? 0);

export function appMapOf(
  overview: JourneyScenario | undefined,
  flows: readonly JourneyScenario[],
  pages: readonly { id: string; label: string }[],
): JourneyScenario {
  const nodes = new Map<string, JourneyNode>();
  const onSpine = new Set<string>();
  type Arrow = JourneyEdge & { forward: boolean; spine: boolean };
  const arrows: Arrow[] = [];

  for (const flow of overview ? [overview, ...flows] : flows) {
    // The first step on a page is the page itself; later steps on it are outcomes of this flow.
    const key = new Map<string, string>();
    const pageTaken = new Set<string>();
    for (const node of [...flow.nodes].sort(byOrder)) {
      const isPage = !!node.route && !pageTaken.has(node.route);
      if (isPage) pageTaken.add(node.route!);
      const id = isPage ? `page:${node.route}` : `${flow.id}:${node.id}`;
      key.set(node.id, id);
      if (!nodes.has(id)) nodes.set(id, { ...node, id });
      if (flow === overview) onSpine.add(id);
    }
    const column = new Map(flow.nodes.map((node) => [node.id, node.column]));
    for (const edge of flow.edges) {
      const from = key.get(edge.from);
      const to = key.get(edge.to);
      if (!from || !to || from === to) continue;
      arrows.push({
        ...edge,
        from,
        to,
        forward: column.get(edge.to)! > column.get(edge.from)!,
        spine: flow === overview,
      });
    }
  }

  // Overview arrows the flows spell out in more steps are shorthand: drop them.
  const detail = new Map<string, string[]>();
  for (const arrow of arrows)
    if (!arrow.spine && arrow.forward)
      detail.set(arrow.from, [...(detail.get(arrow.from) ?? []), arrow.to]);
  const reaches = (start: string, goal: string) => {
    const seen = new Set<string>();
    const queue = [start];
    while (queue.length) {
      const id = queue.shift()!;
      if (id === goal) return true;
      if (seen.has(id) || onSpine.has(id)) continue;
      seen.add(id);
      queue.push(...(detail.get(id) ?? []));
    }
    return false;
  };
  const spelledOut = (arrow: Arrow) =>
    arrow.spine &&
    (detail.get(arrow.from) ?? []).some((next) => next !== arrow.to && reaches(next, arrow.to));

  // One arrow per pair of steps, in the order and the words first drawn.
  const spans = new Set<string>();
  const edges = arrows.filter((arrow) => {
    const span = `${arrow.from}>${arrow.to}`;
    if (spelledOut(arrow) || spans.has(span)) return false;
    spans.add(span);
    return true;
  });

  // The first forward arrow drawn into a step is how the map reaches it. A step's first way on
  // continues its line; every other way starts a line of its own. Arrows that are nobody's way in
  // (a branch rejoining, a jump to another area, a way back) stay as arrows between the lines.
  const reachedBy = new Map<string, Arrow>();
  for (const edge of edges) if (edge.forward && !reachedBy.has(edge.to)) reachedBy.set(edge.to, edge);
  const waysOn = (id: string) =>
    edges.filter((edge) => edge.from === id && reachedBy.get(edge.to) === edge).map((e) => e.to);
  const lineFrom = (id: string) => {
    const line = [id];
    for (let next = waysOn(id)[0]; next && !line.includes(next); next = waysOn(next)[0])
      line.push(next);
    return line;
  };
  // Column is how many steps from the start; a line takes the first lane with room for its whole
  // length, so a short branch tucks in beside a long one instead of opening an empty row.
  const cells: { lane: number; column: number }[] = [];
  const lanes = () => Math.max(-1, ...cells.map((cell) => cell.lane)) + 1;
  const roomAt = (lane: number, from: number, length: number) =>
    !cells.some(
      (cell) => cell.lane === lane && cell.column >= from - 1 && cell.column <= from + length,
    );
  const placed = new Set<string>();
  const place = (id: string, column: number, lane: number) => {
    const line = lineFrom(id).filter((step) => !placed.has(step));
    line.forEach((step, index) => {
      placed.add(step);
      Object.assign(nodes.get(step)!, { column: column + index, lane });
      cells.push({ lane, column: column + index });
    });
    // Branches nearest the end of the line first, so an outcome sits right under its decision.
    for (let index = line.length - 1; index >= 0; index--)
      for (const branch of waysOn(line[index]).slice(1)) {
        if (placed.has(branch)) continue;
        const from = column + index + 1;
        let at = lane + 1;
        while (!roomAt(at, from, lineFrom(branch).length)) at++;
        place(branch, from, at);
      }
  };
  for (const node of [...nodes.values()]) if (!reachedBy.has(node.id)) place(node.id, 0, lanes());
  for (const node of [...nodes.values()]) if (!placed.has(node.id)) place(node.id, 0, lanes());

  for (const page of pages) {
    const id = `page:${page.id}`;
    if (nodes.has(id)) continue;
    cells.push({ lane: lanes(), column: 0 });
    nodes.set(id, {
      id,
      label: page.label,
      kind: "screen",
      route: page.id,
      status: "implemented",
      column: 0,
      lane: lanes() - 1,
    });
  }

  return {
    id: "standard-app",
    title: "Master",
    summary: "",
    entryConditions: [],
    nodes: [...nodes.values()],
    edges: edges.map(({ from, to, label, condition, tone }) => ({ from, to, label, condition, tone })),
    sourceFeature: "studio",
  };
}
