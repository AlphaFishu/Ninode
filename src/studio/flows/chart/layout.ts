/**
 * Flowchart layout for one authored flow, in the style of Nino's NiNode
 * (reference component: <NINODE_FIGMA_URL>, read-only).
 * Presentation only: it reads journey steps and arrows and never changes them.
 *
 * A step is a card: its name, what happens there, and, when there is more
 * than one way out (returns included), one row per way. Every line leaves
 * from the middle of a row or header on the card's right edge and enters the
 * middle of the next card's header on its left edge. A header is only as
 * tall as its text. Lines run in their own lanes; a gap between columns grows
 * as wide as its lanes need.
 *
 * Authored column/lane values are ordering hints packed into a grid, so empty
 * lanes and columns take no space; a step reached from its own column moves
 * right.
 */
import type { JourneyEdge, JourneyNode, JourneyScenario } from "../journeys";

export const NODE_W = 196;
/** Height of one branch row in a step. */
export const ROW_H = 22;
const HEAD_PAD = 8;
const NAME_LINE = 15;
const NOTE_LINE = 13;
/**
 * A card with no rows is at least as tall as a name with a one-line
 * description (47 px), so a one-line step is not a sliver.
 */
const MIN_CARD = HEAD_PAD * 2 + NAME_LINE + 3 + NOTE_LINE;
/** Characters of the mono face that fit one line of a step. */
const NAME_CHARS = 26;
const NOTE_CHARS = 29;
/** Narrowest gap between two columns; it grows with the lanes it carries. */
const COL_GAP = 104;
/** Room between grid rows: it holds one forward line and one return line, 18px apart. */
const LANE_GAP = 56;
const PAD_X = 16;
const PAD_Y = 46;
/** Distance from a step's right edge to the first lane: lines never hug a card. */
const TRUNK = 24;
/** Distance left of a step to the lane where routed arrows come down to it. */
const MERGE = 26;
/** Spacing between neighbouring lanes. */
const SHIFT = 8;
const CORNER = 8;
/** Width of one label character (mono, 9px). */
const LABEL_CHAR = 5.4;

export interface ChartRow {
  /** The arrow that leaves from this row. */
  index: number;
  text: string;
  tone: NonNullable<JourneyEdge["tone"]>;
  /** A way back to an earlier step. */
  back: boolean;
  /** Centre of the row, where its port sits. */
  y: number;
}
export interface ChartNode extends JourneyNode {
  x: number;
  y: number;
  col: number;
  row: number;
  /** Whole card height, and the height of its header. */
  h: number;
  headH: number;
  /** Page name (or the step's own label), and what happens there. */
  name: string;
  note: string;
  nameLines: number;
  noteLines: number;
  /** One row per way out when there is more than one; otherwise empty. */
  rows: ChartRow[];
}
export interface ChartEdge extends JourneyEdge {
  index: number;
  /** This arrow's own part, drawn in its outcome colour. */
  d: string;
  /** The whole route, used to highlight the arrow from end to end. */
  full: string;
  /** The arrowhead is on a merged stem shared with other arrows, not on `d`. */
  merged: boolean;
  text: string;
  /** Label lines on the line; empty when a row or another arrow carries the text. */
  lines: string[];
  /** Label centre and the baseline of its last line. Labels sit above the line. */
  lx: number;
  ly: number;
  /** Returns to an earlier column: recovery, retry or going back. */
  back: boolean;
}
/** A stretch several arrows share, drawn once in a neutral colour. */
export interface ChartShared {
  key: string;
  d: string;
  /** Ends at a step: carries the arrowhead for the arrows merged into it. */
  arrow: boolean;
  /** Part of a return line (drawn dotted and light). */
  back: boolean;
}
export interface ChartLayout {
  nodes: ChartNode[];
  edges: ChartEdge[];
  shared: ChartShared[];
  width: number;
  height: number;
}
type Point = [number, number];

export function edgeText(edge: JourneyEdge) {
  if (edge.condition && edge.label && edge.condition !== edge.label)
    return `${edge.condition} · ${edge.label}`;
  return edge.condition || edge.label || "";
}
const clean = (text: string) => text.replace(/^(JOURNEY|STATE|DATA):\s*/i, "");

function wrap(text: string, limit: number, maxLines: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && line.length + word.length + 1 > limit) {
      lines.push(line);
      line = word;
    } else line += (line ? " " : "") + word;
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = kept[maxLines - 1].replace(/.{0,2}$/, "…");
  return kept;
}
/** How many lines a text takes in a step, up to `max`. */
function lineCount(text: string, limit: number, max: number) {
  if (!text) return 0;
  let lines = 1,
    length = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (length && length + 1 + word.length > limit) {
      lines++;
      length = word.length;
    } else length += (length ? 1 : 0) + word.length;
    while (length > limit) {
      lines++;
      length -= limit;
    }
  }
  return Math.min(max, lines);
}

/** Orthogonal polyline with rounded corners. */
function path(points: Point[]) {
  const pts = points.filter(
    (p, i) => i === 0 || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1],
  );
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i];
    const next = pts[i + 1];
    if (!next) {
      d += ` L ${x} ${y}`;
      break;
    }
    const [px, py] = pts[i - 1];
    const r = Math.min(
      CORNER,
      Math.hypot(x - px, y - py) / 2,
      Math.hypot(next[0] - x, next[1] - y) / 2,
    );
    const ax = x - Math.sign(x - px) * r,
      ay = y - Math.sign(y - py) * r;
    const bx = x + Math.sign(next[0] - x) * r,
      by = y + Math.sign(next[1] - y) * r;
    d += ` L ${ax} ${ay} Q ${x} ${y} ${bx} ${by}`;
  }
  return d;
}

const join = (...parts: (Point[] | null)[]) => {
  const out: Point[] = [];
  for (const part of parts)
    for (const point of part ?? [])
      if (!out.length || out.at(-1)![0] !== point[0] || out.at(-1)![1] !== point[1])
        out.push(point);
  return out;
};

/**
 * @param nameOf Plain page name for a route. When given, a step shows the page
 *   name and keeps its own label as the description underneath.
 */
export function layoutFlow(
  scenario: JourneyScenario,
  nameOf?: (route: string) => string | undefined,
): ChartLayout {
  // A label above the topmost line may need more room than the default top
  // padding; lay out again with exactly that much more.
  const first = build(scenario, nameOf, PAD_Y);
  const { overflow, ...layout } =
    first.overflow > 0 ? build(scenario, nameOf, PAD_Y + first.overflow) : first;
  void overflow;
  return layout;
}

function build(
  scenario: JourneyScenario,
  nameOf: ((route: string) => string | undefined) | undefined,
  padY: number,
): ChartLayout & { overflow: number } {
  // --- Grid: which column and row each step sits in -------------------------
  const columns = [...new Set(scenario.nodes.map((n) => n.column))].sort((a, b) => a - b);
  const lanes = [...new Set(scenario.nodes.map((n) => n.lane ?? 0))].sort((a, b) => a - b);
  // An arrow should read left to right. When one leads to a step in its own
  // column, that step (and whatever then lands in its column) moves one
  // column right. Longer is fine; a sideways or backwards-looking arrow is not.
  const colOf = new Map(scenario.nodes.map((node) => [node.id, columns.indexOf(node.column)]));
  for (let pass = 0; pass < scenario.nodes.length; pass++) {
    let moved = false;
    for (const edge of scenario.edges) {
      const a = colOf.get(edge.from),
        b = colOf.get(edge.to);
      if (a === undefined || b === undefined || edge.from === edge.to || a !== b) continue;
      colOf.set(edge.to, a + 1);
      moved = true;
    }
    if (!moved) break;
  }
  const taken = new Set<string>();
  const nodes: ChartNode[] = scenario.nodes.map((node) => {
    const col = colOf.get(node.id)!;
    let row = lanes.indexOf(node.lane ?? 0);
    // Authored pairs are unique; a step without one takes the next free row.
    while (taken.has(col + ":" + row)) row++;
    taken.add(col + ":" + row);
    const label = clean(node.label);
    const page = node.route ? nameOf?.(node.route) : undefined;
    const named = !!page && page !== label;
    const name = named ? page! : label;
    const note = named ? label : "";
    return {
      ...node,
      col,
      row,
      x: 0,
      y: 0,
      h: 0,
      headH: 0,
      name,
      note,
      nameLines: Math.max(1, lineCount(name, NAME_CHARS, 2)),
      noteLines: lineCount(note, NOTE_CHARS, 2),
      rows: [],
    };
  });
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const rowCount = Math.max(1, ...nodes.map((node) => node.row + 1));
  const cols = Math.max(1, ...nodes.map((node) => node.col + 1));

  const valid = scenario.edges.flatMap((edge, index) => {
    const from = byId.get(edge.from),
      to = byId.get(edge.to);
    return from && to ? [{ edge, index, from, to }] : [];
  });
  type Item = (typeof valid)[number];
  const forward = valid.filter((item) => item.to.col > item.from.col);
  const incoming = new Map<string, Item[]>();
  for (const item of forward)
    incoming.set(item.to.id, [...(incoming.get(item.to.id) ?? []), item]);
  // Arrows arriving at one step from the left merge into one stem before it.
  const fanIn = new Set([...incoming].filter(([, list]) => list.length > 1).map(([id]) => id));

  // --- Cards: header, and one row per way out -------------------------------
  const isBack = (item: Item) => item.to.col <= item.from.col;
  for (const node of nodes) {
    const exits = valid.filter((item) => item.from.id === node.id);
    if (exits.length > 1)
      // Forward rows follow where their arrows go (upper targets first), so
      // lines leaving one card do not cross; ways back come last.
      node.rows = [
        ...exits
          .filter((item) => !isBack(item))
          .sort((a, b) => a.to.row - b.to.row || b.to.col - a.to.col || a.index - b.index),
        ...exits.filter(isBack).sort((a, b) => a.index - b.index),
      ].map((item) => ({
        index: item.index,
        text: edgeText(item.edge) || (isBack(item) ? "back to " : "to ") + item.to.name,
        tone: item.edge.tone ?? "normal",
        back: isBack(item),
        y: 0,
      }));
    node.headH =
      HEAD_PAD +
      node.nameLines * NAME_LINE +
      (node.noteLines ? 3 + node.noteLines * NOTE_LINE : 0) +
      HEAD_PAD;
  }
  // A header is only as tall as its own text (NiNode), so cards in one row
  // can differ in height; lines jog in their lane where middles differ.
  for (const node of nodes) {
    if (!node.rows.length) node.headH = Math.max(MIN_CARD, node.headH);
    node.h = node.headH + node.rows.length * ROW_H;
  }
  const rowH = Array.from({ length: rowCount }, (_, row) =>
    Math.max(HEAD_PAD * 2 + NAME_LINE, ...nodes.filter((n) => n.row === row).map((n) => n.h)),
  );
  const rowTop: number[] = [];
  for (let row = 0, y = padY; row < rowCount; y += rowH[row] + LANE_GAP, row++) rowTop[row] = y;
  const portY = new Map<number, number>();
  for (const node of nodes) {
    node.y = rowTop[node.row];
    node.rows.forEach((row, i) => {
      row.y = node.y + node.headH + i * ROW_H + ROW_H / 2;
      portY.set(row.index, row.y);
    });
  }
  /** Middle of a card's header: where a single line leaves and every line arrives. */
  const headMid = (node: ChartNode) => node.y + node.headH / 2;
  /** The free band above a row, clear of every step. */
  const bandAbove = (row: number) => rowTop[row] - LANE_GAP / 2;

  // --- Lanes: every vertical stretch in a gap gets its own lane -------------
  const pools = new Map<string, { a: number; b: number }[][]>();
  const allocate = (key: string, a: number, b: number, min = 0) => {
    const pool = pools.get(key) ?? [];
    pools.set(key, pool);
    for (let k = min; ; k++) {
      const used = (pool[k] ??= []);
      if (used.every((span) => b + 6 < span.a || a - 6 > span.b)) {
        used.push({ a, b });
        return k;
      }
    }
  };
  const laneCount = (key: string) => pools.get(key)?.length ?? 0;

  // How each arrow travels. Forward: straight, with one turn in the gap beside
  // its source, or (when steps are in the way) through the free band above the
  // target's row. Back: up the gap beside its source to the target's return
  // line in the band above the target's row.
  interface Plan {
    to?: string;
    sy: number;
    ey: number;
    kind: "straight" | "jog" | "band" | "back";
    travel: number;
    lane: number;
  }
  const plans = new Map<number, Plan>();
  const busOf = new Map<string, number>();
  // Lines going the same way share one line (Nino: "when it's on the same
  // path, merge"). In the free band above a row there is one forward line for
  // every routed arrow into that row and one return line for every return
  // into it; each arrow drops off at its own target. The two sit 18px apart.
  const forwardBus = (row: number) => bandAbove(row) + 9;
  const returnBus = (row: number) => bandAbove(row) - 9;
  for (const item of valid) {
    const sy = portY.get(item.index) ?? headMid(item.from);
    const ey = headMid(item.to);
    if (isBack(item)) {
      if (!busOf.has(item.to.id)) busOf.set(item.to.id, returnBus(item.to.row));
      plans.set(item.index, { sy, ey, kind: "back", travel: busOf.get(item.to.id)!, lane: 0 });
      continue;
    }
    const blocked = nodes.some(
      (n) => n.row === item.to.row && n.col > item.from.col && n.col < item.to.col,
    );
    plans.set(
      item.index,
      blocked
        ? { sy, ey, kind: "band", travel: forwardBus(item.to.row), lane: 0 }
        : { sy, ey, kind: sy === ey ? "straight" : "jog", travel: ey, lane: 0 },
    );
  }
  const sharedLane = new Map<string, number>();
  for (let col = 0; col < cols; col++) {
    for (const node of nodes.filter((n) => n.col === col).sort((a, b) => a.row - b.row)) {
      const turning = valid
        .filter((item) => item.from.id === node.id)
        .filter((item) => !["straight", "back"].includes(plans.get(item.index)!.kind))
        .map((item) => Object.assign(plans.get(item.index)!, { to: item.to.id }));
      // Arrows going up take lanes from the top row outwards, arrows going
      // down from the bottom row outwards: lines of one card never cross.
      const up = turning.filter((plan) => plan.travel < plan.sy).sort((a, b) => a.sy - b.sy);
      const down = turning.filter((plan) => plan.travel > plan.sy).sort((a, b) => b.sy - a.sy);
      for (const group of [up, down]) {
        let min = 0;
        for (const plan of group) {
          const a = Math.min(plan.sy, plan.travel),
            b = Math.max(plan.sy, plan.travel);
          // Arrows from this column into the same step, going the same way,
          // share one lane: they merge instead of running side by side.
          const key = col + ">" + plan.to + (plan.travel < plan.sy ? "^" : "v") + plan.kind;
          const joined = sharedLane.get(key);
          if (joined !== undefined) {
            plan.lane = joined;
            pools.get(col + "L")![joined].push({ a, b });
          } else {
            plan.lane = allocate(col + "L", a, b, min);
            sharedLane.set(key, plan.lane);
          }
          min = Math.max(min, plan.lane + 1);
        }
      }
    }
  }
  // Returns from one column to the same step climb in one shared lane.
  const climbs = new Map<string, Plan[]>();
  for (const item of valid.filter(isBack)) {
    const key = item.from.col + ">" + item.to.id;
    climbs.set(key, [...(climbs.get(key) ?? []), plans.get(item.index)!]);
  }
  for (const [key, group] of climbs) {
    const col = key.split(">")[0];
    const lane = allocate(
      col + "L",
      Math.min(...group.map((plan) => Math.min(plan.sy, plan.travel))),
      Math.max(...group.map((plan) => Math.max(plan.sy, plan.travel))),
    );
    for (const plan of group) plan.lane = lane;
  }
  // Routed arrows, and the return line, come down to their target in a lane
  // just left of it and enter the middle of its header.
  const entryLane = new Map<string, number>();
  const dropLane = new Map<string, number>();
  for (const to of nodes) {
    const ey = headMid(to);
    const routed = (incoming.get(to.id) ?? [])
      .map((item) => plans.get(item.index)!)
      .filter((plan) => plan.kind === "band");
    if (routed.length)
      entryLane.set(
        to.id,
        allocate(to.col - 1 + "R", Math.min(...routed.map((plan) => plan.travel)), ey),
      );
    const busY = busOf.get(to.id);
    if (busY !== undefined) dropLane.set(to.id, allocate(to.col - 1 + "R", busY, ey));
  }

  // --- Columns: each gap is as wide as its lanes need -----------------------
  const before = laneCount("-1R");
  const colX: number[] = [PAD_X + (before ? MERGE + (before - 1) * SHIFT + 4 : 0)];
  for (let col = 0; col < cols - 1; col++) {
    const left = laneCount(col + "L"),
      right = laneCount(col + "R");
    const needed =
      TRUNK +
      Math.max(0, left - 1) * SHIFT +
      (right ? 20 + (right - 1) * SHIFT + MERGE : 32);
    colX[col + 1] = colX[col] + NODE_W + Math.max(COL_GAP, needed);
  }
  for (const node of nodes) node.x = colX[node.col];
  const right = (node: ChartNode) => node.x + NODE_W;
  const laneX = (node: ChartNode, lane: number) => right(node) + TRUNK + lane * SHIFT;
  const dropX = (node: ChartNode) => node.x - MERGE - (dropLane.get(node.id) ?? 0) * SHIFT;

  const shared = new Map<string, ChartShared>();
  const share = (points: Point[] | null, arrow = false, back = false) => {
    if (!points || points.length < 2) return;
    const d = path(points);
    if (!shared.has(d)) shared.set(d, { key: "s" + shared.size, d, arrow, back });
  };
  // One return line per target, as long as its farthest source. When forward
  // arrows also arrive, the return joins their line and they carry the head.
  for (const [id, busY] of busOf) {
    const to = byId.get(id)!;
    const farX = Math.max(
      ...valid
        .filter((item) => isBack(item) && item.to.id === id)
        .map((item) => laneX(item.from, plans.get(item.index)!.lane)),
    );
    const ey = headMid(to);
    share(
      [
        [farX, busY],
        [dropX(to), busY],
        [dropX(to), ey],
        [to.x, ey],
      ],
      !incoming.has(id),
      true,
    );
  }

  // --- Arrows ---------------------------------------------------------------
  const edges: ChartEdge[] = valid.map((item) => {
    const { edge, index, from, to } = item;
    const back = isBack(item);
    let own: Point[];
    let after: Point[] | null = null; // shared with other arrows into the target
    let labelFrom: number, labelTo: number, labelY: number;

    if (!back) {
      const plan = plans.get(index)!;
      const { sy, ey, travel } = plan;
      const start: Point = [right(from), sy];
      const lx = laneX(from, plan.lane);
      const merges = fanIn.has(to.id);
      if (plan.kind === "straight") {
        own = merges ? [start, [to.x - 14, ey]] : [start, [to.x, ey]];
        if (merges)
          after = [
            [to.x - 14, ey],
            [to.x, ey],
          ];
        labelFrom = right(from) + 6;
        labelTo = to.x - 12;
      } else if (plan.kind === "jog") {
        if (merges) {
          const split = Math.min(lx + 10, to.x - 14);
          own = [start, [lx, sy], [lx, ey], [split, ey]];
          after = [
            [split, ey],
            [to.x, ey],
          ];
        } else own = [start, [lx, sy], [lx, ey], [to.x, ey]];
        labelFrom = lx + 4;
        labelTo = Math.min(to.x - 12, lx + 154);
      } else {
        const ex = to.x - MERGE - (entryLane.get(to.id) ?? 0) * SHIFT;
        if (merges) {
          own = [start, [lx, sy], [lx, travel], [ex - 10, travel]];
          after = [
            [ex - 10, travel],
            [ex, travel],
            [ex, ey],
            [to.x, ey],
          ];
        } else own = [start, [lx, sy], [lx, travel], [ex, travel], [ex, ey], [to.x, ey]];
        labelFrom = lx + 4;
        labelTo = Math.min(ex - 6, lx + 154);
      }
      labelY = travel;
      share(after, true);
    } else {
      const plan = plans.get(index)!;
      const lx = laneX(from, plan.lane);
      own = [
        [right(from), plan.sy],
        [lx, plan.sy],
        [lx, plan.travel],
      ];
      after = [
        [lx, plan.travel],
        [dropX(to), plan.travel],
        [dropX(to), plan.ey],
        [to.x, plan.ey],
      ];
      labelTo = lx - 6;
      labelFrom = Math.max(dropX(to) + 8, lx - 120);
      labelY = plan.travel;
    }

    const text = edgeText(edge);
    // A branch row already says it; other arrows carry their text on the line.
    const onRow = portY.has(index);
    const perLine = Math.floor((Math.max(40, labelTo - labelFrom) - 6) / LABEL_CHAR);
    const lines =
      !text || onRow
        ? []
        : perLine >= 20
          ? wrap(text, perLine, 1)
          : wrap(text, Math.max(8, perLine), 2);
    return {
      ...edge,
      index,
      d: path(own),
      full: path(join(own, after)),
      merged: !!after,
      text,
      lines,
      lx: (labelFrom + labelTo) / 2,
      ly: labelY - 6,
      back,
    };
  });

  // Several arrows merging into one step with the same text say it once, on
  // the arrow that arrives closest to the step.
  for (const [id, list] of incoming) {
    if (!fanIn.has(id)) continue;
    const labelled = list
      .map((item) => ({ item, edge: edges.find((edge) => edge.index === item.index)! }))
      .filter(({ edge }) => edge.lines.length);
    if (labelled.length < 2 || new Set(labelled.map(({ edge }) => edge.text)).size !== 1) continue;
    const target = byId.get(id)!.y;
    const keep = labelled.reduce((best, entry) =>
      Math.abs(entry.item.from.y - target) < Math.abs(best.item.from.y - target) ? entry : best,
    );
    for (const entry of labelled) if (entry !== keep) entry.edge.lines = [];
  }
  for (const id of busOf.keys()) {
    const list = edges.filter((edge) => edge.back && edge.to === id && edge.lines.length);
    const seen = new Set<string>();
    for (const edge of list.sort((a, b) => a.lx - b.lx)) {
      if (seen.has(edge.text)) edge.lines = [];
      seen.add(edge.text);
    }
  }

  // Move a label up until it no longer covers an earlier one.
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  let top = Infinity;
  for (const edge of edges) {
    if (!edge.lines.length) continue;
    const lw = Math.max(...edge.lines.map((line) => line.length)) * LABEL_CHAR + 8;
    const lh = edge.lines.length * 12;
    for (let tries = 0; tries < 5; tries++) {
      const cy = edge.ly - lh / 2;
      const hit = placed.some(
        (box) =>
          Math.abs(box.x - edge.lx) < (box.w + lw) / 2 &&
          Math.abs(box.y - cy) < (box.h + lh) / 2,
      );
      if (!hit) break;
      edge.ly -= 12;
    }
    placed.push({ x: edge.lx, y: edge.ly - lh / 2, w: lw, h: lh });
    top = Math.min(top, edge.ly - lh);
  }

  const lastLanes = laneCount(cols - 1 + "L");
  return {
    nodes,
    edges,
    shared: [...shared.values()],
    width: colX[cols - 1] + NODE_W + (lastLanes ? TRUNK + lastLanes * SHIFT : 0) + PAD_X,
    height: rowTop[rowCount - 1] + rowH[rowCount - 1] + 18,
    overflow: Math.max(0, Math.ceil(4 - top)),
  };
}
