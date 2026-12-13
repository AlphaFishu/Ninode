<script setup lang="ts">
/**
 * Mini map: the flow drawn like a vertical git branch graph.
 * Shows all steps in the flow when `showAll` is true (default), letting the
 * user scroll through every step and watch their live position move node by node.
 * Clicking any screen node moves the phone directly there.
 */
import { computed, nextTick, ref, watch } from "vue";
import type { JourneyEdge, JourneyNode, JourneyScenario } from "../flows/journeys";
import { chooseStep, stepHere } from "../flows/currentStep";

const props = withDefaults(
  defineProps<{
    line: JourneyScenario;
    route: string;
    /** Plain page name for a route. */
    labelOf: (route: string) => string;
    availableHeight?: number;
    /** Render every step in the flow inside a scrollable track (no artificial truncation). */
    showAll?: boolean;
    /**
     * What a step's page needs that no way in can give it: the step is drawn greyed with the
     * reason, and does not open (owner, 2026-12-13). Nothing when it opens.
     */
    blockedOf?: (route: string) => string | null;
  }>(),
  {
    showAll: true,
  },
);
const emit = defineEmits<{ go: [route: string] }>();

const rootRef = ref<HTMLElement | null>(null);

interface Stop {
  node: JourneyNode;
  name: string;
  /** Condition on the way to this stop, e.g. "Pending". */
  via?: string;
  role: "before" | "here" | "branch" | "next";
  lane: number;
  parentIndex: number | null;
  /** Not a step of its own: this way leads to a step drawn elsewhere on the map. */
  link?: boolean;
  /** A page no flow reaches. */
  loose?: boolean;
}

interface GraphSegment {
  d: string;
  kind: "trunk" | "branch" | "link" | "head";
}

const clean = (text: string) => text.replace(/^(JOURNEY|STATE|DATA):\s*/i, "");
/** The first step on a page carries the page's name; later steps on it are outcomes with their own. */
const pageStep = computed(() => {
  const first = new Map<string, string>();
  for (const node of [...props.line.nodes].sort(
    (a, b) => a.column - b.column || (a.lane ?? 0) - (b.lane ?? 0),
  ))
    if (node.route && !first.has(node.route)) first.set(node.route, node.id);
  return first;
});
const nameOf = (node: JourneyNode) =>
  node.route && pageStep.value.get(node.route) === node.id
    ? props.labelOf(node.route)
    : clean(node.label);

const ROW = 38;
const LANE = 18;
const X0 = 11;
const TOP = 6;

function buildAllStops(line: JourneyScenario, route: string): Stop[] {
  const { nodes, edges } = line;
  if (!nodes.length) return [];

  const byId = new Map(nodes.map((node) => [node.id, node]));
  const via = (edge: { condition?: string; label?: string }) =>
    edge.condition || edge.label || undefined;

  const stops: Stop[] = [];

  if (edges.length === 0) {
    // Linear screen list (e.g. Master baseline without authored edges)
    const ordered = [...nodes].sort(
      (a, b) => a.column - b.column || (a.lane ?? 0) - (b.lane ?? 0),
    );
    ordered.forEach((node, idx) => {
      stops.push({
        node,
        name: nameOf(node),
        lane: 0,
        parentIndex: idx > 0 ? idx - 1 : null,
        role: "next",
      });
    });
  } else {
    // The first arrow drawn into a step is how the map reaches it. Every other arrow into it
    // (another branch rejoining, a shortcut, a way back) is listed under its own step as a link,
    // so no connection is lost and no step is drawn twice.
    const onward = edges.filter((edge) => {
      const from = byId.get(edge.from);
      const to = byId.get(edge.to);
      return from && to && to.column > from.column;
    });
    const reachedBy = new Map<string, JourneyEdge>();
    for (const edge of onward) if (!reachedBy.has(edge.to)) reachedBy.set(edge.to, edge);
    const linked = new Set(edges.flatMap((edge) => [edge.from, edge.to]));
    const roots = [...nodes]
      .filter((node) => !reachedBy.has(node.id))
      .sort((a, b) => a.column - b.column || (a.lane ?? 0) - (b.lane ?? 0));

    const visited = new Set<string>();

    const visit = (
      node: JourneyNode,
      lane: number,
      parentIndex: number | null,
      edgeVia?: string,
    ) => {
      if (visited.has(node.id)) return;
      visited.add(node.id);
      const myIndex = stops.length;
      stops.push({
        node,
        name: nameOf(node),
        via: edgeVia,
        lane,
        parentIndex,
        role: lane > 0 ? "branch" : "next",
        loose: !linked.has(node.id) && nodes.length > 1,
      });

      const outs = edges.filter((edge) => edge.from === node.id && byId.has(edge.to));
      const side = Math.min(3, lane + 1);
      for (const edge of outs) {
        if (reachedBy.get(edge.to) === edge || edge.to === node.id) continue;
        const target = byId.get(edge.to)!;
        stops.push({
          node: target,
          name: nameOf(target),
          via: via(edge),
          lane: side,
          parentIndex: myIndex,
          role: "branch",
          link: true,
        });
      }

      // Secondary branches curve out right below their parent while trunk continues cleanly
      const [mainEdge, ...branchEdges] = outs.filter((edge) => reachedBy.get(edge.to) === edge);
      for (const branchEdge of branchEdges) visit(byId.get(branchEdge.to)!, side, myIndex, via(branchEdge));
      if (mainEdge) visit(byId.get(mainEdge.to)!, lane, myIndex, via(mainEdge));
    };

    for (const root of roots.length ? roots : [nodes[0]]) visit(root, 0, null);
  }

  const hereId = stepHere(line, route);
  const hereIndex = hereId ? stops.findIndex((s) => !s.link && s.node.id === hereId) : -1;
  if (hereIndex >= 0) {
    const ancestorIndices = new Set<number>();
    let cursor = stops[hereIndex].parentIndex;
    while (cursor !== null) {
      ancestorIndices.add(cursor);
      cursor = stops[cursor].parentIndex;
    }
    stops.forEach((stop, index) => {
      if (index === hereIndex) {
        stop.role = "here";
      } else if (ancestorIndices.has(index) || (stop.lane === 0 && index < hereIndex)) {
        stop.role = "before";
      } else if (stop.lane > 0 || stop.link) {
        stop.role = "branch";
      } else {
        stop.role = "next";
      }
    });
  }

  return stops;
}

const view = computed(() => {
  if (props.showAll) {
    const stops = buildAllStops(props.line, props.route);
    const onLine = stops.some((stop) => stop.role === "here");
    return {
      stops,
      earlier: false,
      later: false,
      onLine,
      fullMode: true,
    };
  }

  const { nodes, edges } = props.line;
  const rows = props.availableHeight
    ? Math.max(3, Math.floor((props.availableHeight - TOP * 2) / ROW))
    : 7;
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const forward = (id: string) =>
    edges.filter((edge) => {
      const from = byId.get(edge.from),
        to = byId.get(edge.to);
      return edge.from === id && from && to && to.column > from.column;
    });
  const backward = (id: string) =>
    edges.filter((edge) => {
      const from = byId.get(edge.from),
        to = byId.get(edge.to);
      return edge.to === id && from && to && from.column < to.column;
    });
  const via = (edge: { condition?: string; label?: string }) =>
    edge.condition || edge.label || undefined;

  const hereId = stepHere(props.line, props.route);
  const here = nodes.find((node) => node.id === hereId);
  if (!here) {
    const targets = new Set(edges.map((edge) => edge.to));
    const start = nodes.find((node) => !targets.has(node.id)) ?? nodes[0];
    const stops: Stop[] = [];
    let cursor: JourneyNode | undefined = start;
    while (cursor) {
      stops.push({
        node: cursor,
        name: nameOf(cursor),
        role: "next",
        lane: 0,
        parentIndex: stops.length ? stops.length - 1 : null,
      });
      const onward: JourneyEdge | undefined = forward(cursor.id)[0];
      cursor = onward ? byId.get(onward.to) : undefined;
    }
    const later = stops.length + 1 > rows;
    return {
      stops: stops.slice(0, rows - 1 - Number(later)),
      earlier: false,
      later,
      onLine: false,
      fullMode: false,
    };
  }

  const before: Stop[] = [];
  let cursor = here;
  while (true) {
    const edge = backward(cursor.id)[0];
    const previous = edge && byId.get(edge.from);
    if (!previous) break;
    before.unshift({
      node: previous,
      name: nameOf(previous),
      role: "before",
      lane: 0,
      parentIndex: null,
    });
    cursor = previous;
  }
  const [main, ...branches] = forward(here.id);
  const branchStops = branches.map((edge, idx): Stop => {
    const node = byId.get(edge.to)!;
    return {
      node,
      name: nameOf(node),
      via: via(edge),
      role: "branch",
      lane: Math.min(3, branches.length - idx),
      parentIndex: null,
    };
  });
  const after: Stop[] = [];
  let nextEdge = main;
  while (nextEdge) {
    const next = byId.get(nextEdge.to)!;
    after.push({
      node: next,
      name: nameOf(next),
      via: via(nextEdge),
      role: "next",
      lane: 0,
      parentIndex: null,
    });
    nextEdge = forward(next.id)[0];
  }
  const upcoming = [...after.slice(0, 1), ...branchStops, ...after.slice(1)];
  let beforeCount = Math.min(before.length, Math.floor((rows - 1) / 3));
  let afterCount = upcoming.length;
  const occupied = () =>
    1 +
    beforeCount +
    afterCount +
    Number(beforeCount < before.length) +
    Number(afterCount < upcoming.length);
  while (occupied() > rows) {
    if (afterCount > 0) afterCount--;
    else beforeCount--;
  }
  while (
    beforeCount < before.length &&
    (occupied() < rows || beforeCount === before.length - 1)
  )
    beforeCount++;
  const upcomingVisible = upcoming.slice(0, afterCount);
  const stops: Stop[] = [
    ...before.slice(before.length - beforeCount),
    { node: here, name: nameOf(here), role: "here", lane: 0, parentIndex: null },
    ...upcomingVisible.filter((stop) => stop.role === "branch"),
    ...upcomingVisible.filter((stop) => stop.role === "next"),
  ];
  return {
    stops,
    earlier: beforeCount < before.length,
    later: afterCount < upcoming.length,
    onLine: true,
    fullMode: false,
  };
});

/** "Extras" under Extras says nothing: the way in is only shown when it adds to the name. */
const sameWords = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Why this step cannot open, when no way in gives its page what it needs. */
function blockedHere(stop: Stop) {
  if (stop.link || stop.role === "here" || !stop.node.route) return null;
  return props.blockedOf?.(stop.node.route) ?? null;
}
/** A step that opens: it has a page, is not the one showing, and a way in gives it what it needs. */
const opens = (stop: Stop) => !!stop.node.route && stop.role !== "here" && !blockedHere(stop);

function go(node: JourneyNode) {
  chooseStep(props.line.id, node.id, node.route!);
  emit("go", node.route!);
}

/** The small line under a step's name: where you are, how you get there, or why it has no place. */
function noteOf(stop: Stop) {
  if (stop.role === "here") return "You are here";
  const blocked = blockedHere(stop);
  if (blocked) return `Can't open: needs ${blocked}`;
  if (stop.via && !sameWords(stop.via, stop.name)) return stop.via;
  if (stop.loose) return "In no flow yet";
  if (!stop.node.route) return "Between screens";
  return "";
}

// --- Git-graph geometry: trunk lane 0 + clean branch lanes to the right ----
const graph = computed(() => {
  const stops = view.value.stops;
  const lead = !view.value.fullMode && (view.value.earlier || !view.value.onLine) ? 1 : 0;

  const rows = stops.map((stop, index) => ({
    stop,
    lane: stop.lane,
    x: X0 + stop.lane * LANE,
    y: TOP + (index + lead) * ROW + ROW / 2,
  }));

  const height = TOP * 2 + (rows.length + lead + (view.value.later ? 1 : 0)) * ROW;

  if (view.value.fullMode) {
    const segments: GraphSegment[] = [];
    for (const row of rows) {
      const pIdx = row.stop.parentIndex;
      if (pIdx === null) continue;
      const parent = rows[pIdx];
      if (!parent) continue;
      if (parent.x === row.x) {
        segments.push({
          d: `M ${parent.x} ${parent.y} V ${row.y}`,
          kind: row.lane === 0 ? "trunk" : "branch",
        });
      } else {
        if (row.stop.link) {
          // A jump runs straight down from its step, turns right with a soft corner and ends in an
          // arrowhead at the box; the line stops short of the arrow (owner, 2026-12-10).
          const tip = row.x + 7;
          segments.push({
            d: `M ${parent.x} ${parent.y + 9} V ${row.y - 8} Q ${parent.x} ${row.y} ${parent.x + 8} ${row.y} H ${tip - 6}`,
            kind: "link",
          });
          segments.push({ d: `M ${tip - 5} ${row.y - 4} L ${tip} ${row.y} L ${tip - 5} ${row.y + 4}`, kind: "head" });
          continue;
        }
        const bendY = Math.max(parent.y, row.y - ROW);
        segments.push({
          d: `M ${parent.x} ${parent.y} V ${bendY} C ${parent.x} ${bendY + 18}, ${row.x} ${row.y - 20}, ${row.x} ${row.y}`,
          kind: row.stop.link ? "link" : "branch",
        });
      }
    }
    return {
      rows,
      height,
      lead: 0,
      top: TOP,
      bottom: height - TOP,
      segments,
      showLegacyTrunk: false,
    };
  }

  const trunk = rows.filter((row) => row.lane === 0);
  const top = lead ? TOP + 4 : (trunk[0]?.y ?? TOP);
  const bottom = view.value.later ? height - TOP - 4 : (trunk.at(-1)?.y ?? TOP);
  const hereRow = stops.findIndex((stop) => stop.role === "here");
  const origin = hereRow >= 0 ? rows[hereRow] : undefined;
  const segments: GraphSegment[] = origin
    ? rows
        .filter((row) => row.lane > 0)
        .map((row) => ({
          d: `M ${X0} ${origin.y} C ${X0} ${origin.y + 18}, ${row.x} ${row.y - 20}, ${row.x} ${row.y}`,
          kind: "branch",
        }))
    : [];

  return {
    rows,
    height,
    lead,
    top,
    bottom,
    segments,
    showLegacyTrunk: true,
  };
});

/**
 * The step you are on is shown second from the top, under the step before it, so the list reads
 * from where you came (owner, 2026-12-10). Near the end of the list there is not enough below to
 * scroll that far, so empty space is added under the last step.
 */
const tail = ref(0);

/** A step whose name or note is cut off shows its full text on one line while it is pointed at
    or focused, laid over the row and running past the panel's edge; it goes when the pointer
    leaves (owner, 2026-12-10). Fixed, so the list's scroll box does not clip it. */
const full = ref<{
  name: string;
  note: string;
  here: boolean;
  left: number;
  top: number;
  height: number;
} | null>(null);
function peek(event: Event) {
  const node = event.currentTarget as HTMLElement;
  const text = node.querySelector<HTMLElement>(".mm-text");
  const parts = text ? [...text.querySelectorAll<HTMLElement>("b, small, em")] : [];
  if (!text || !parts.some((part) => part.scrollWidth > part.clientWidth + 1)) {
    full.value = null;
    return;
  }
  const box = text.getBoundingClientRect();
  const row = node.getBoundingClientRect();
  full.value = {
    name: parts[0]?.textContent ?? "",
    note: parts[1]?.textContent ?? "",
    here: Boolean(text.querySelector("em")),
    left: box.left,
    top: row.top,
    height: row.height,
  };
}
/** Where the step a jump leads to is drawn: above it or below it in the list. */
function jumpWay(index: number): "↑" | "↓" {
  const rows = graph.value.rows;
  const at = rows.findIndex((r) => !r.stop.link && r.stop.node.id === rows[index].stop.node.id);
  return at >= 0 && at > index ? "↓" : "↑";
}
function scrollerOf(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(p).overflowY)) return p;
  }
  return null;
}
watch(
  () => [props.route, props.line.id],
  async () => {
    await nextTick();
    const root = rootRef.value;
    const here = root?.querySelector<HTMLElement>(".mm-node.here");
    if (!root || !here) return;
    const scroller = scrollerOf(root);
    if (!scroller) return;
    const before = here.previousElementSibling?.classList.contains("mm-node")
      ? (here.previousElementSibling as HTMLElement)
      : here;
    tail.value = 0;
    await nextTick();
    const pad = parseFloat(getComputedStyle(scroller).paddingTop) || 0;
    const target =
      before.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - pad;
    const room = scroller.scrollHeight - scroller.clientHeight;
    tail.value = Math.max(0, Math.ceil(target - room));
    await nextTick();
    scroller.scrollTo({ top: target, behavior: "smooth" });
  },
  { immediate: true },
);
</script>

<template>
  <div
    ref="rootRef"
    class="mm"
    role="group"
    aria-label="Flow steps"
    :style="{ height: graph.height + tail + 'px' }"
  >
    <svg class="mm-lines" :height="graph.height" width="100%" aria-hidden="true">
      <template v-if="graph.showLegacyTrunk">
        <path
          v-if="graph.lead"
          class="mm-dash"
          :d="`M ${X0} ${graph.top} V ${graph.top + ROW - 8}`"
        />
        <path
          class="mm-trunk"
          :d="`M ${X0} ${graph.lead ? graph.top + ROW - 8 : graph.top} V ${view.later ? graph.bottom - ROW + 8 : graph.bottom}`"
        />
        <path
          v-if="view.later"
          class="mm-dash"
          :d="`M ${X0} ${graph.bottom - ROW + 8} V ${graph.bottom}`"
        />
      </template>
      <path
        v-for="(seg, index) in graph.segments"
        :key="index"
        :class="seg.kind === 'trunk' ? 'mm-trunk' : seg.kind === 'link' ? 'mm-jump' : seg.kind === 'head' ? 'mm-jumphead' : 'mm-branch'"
        :d="seg.d"
      />
    </svg>

    <span v-if="graph.lead" class="mm-more" :style="{ top: TOP + 'px', left: X0 + 16 + 'px' }">
      {{ view.onLine ? "Earlier stops" : "Start of flow" }}
    </span>

    <component
      :is="opens(row.stop) ? 'button' : 'div'"
      v-for="(row, index) in graph.rows"
      :key="row.stop.link ? `${index}:${row.stop.node.id}` : row.stop.node.id"
      class="mm-node"
      :class="[row.stop.role, row.stop.link ? 'link' : row.stop.node.kind, { blocked: blockedHere(row.stop) }]"
      :type="opens(row.stop) ? 'button' : undefined"
      :style="{ '--node-inset': row.x - 9 + 'px', top: row.y - 16 + 'px' }"
      :title="row.stop.link ? `${row.stop.via ? row.stop.via + ': ' : ''}switches to ${row.stop.name}, drawn ${jumpWay(index) === '↑' ? 'above' : 'below'}` : blockedHere(row.stop) ? `${row.stop.name} can't open: no starting data gives it ${blockedHere(row.stop)}` : row.stop.node.label"
      :aria-current="row.stop.role === 'here' ? 'step' : undefined"
      :data-route="row.stop.node.route"
      @click="opens(row.stop) && go(row.stop.node)"
      @mouseenter="peek"
      @mouseleave="full = null"
      @focusin="peek"
      @focusout="full = null"
    >
      <i aria-hidden="true"></i>
      <!-- A jump to a step drawn elsewhere in the list: a dashed chip that says so and points to
           where that step is, so it never reads as a step of its own (owner, 2026-12-10). -->
      <span v-if="row.stop.link" class="mm-jumpchip">
        <small>Switch to:</small>
        <b>{{ row.stop.name }}</b>
      </span>
      <span v-else class="mm-text">
        <b>{{ row.stop.name }}</b>
        <!-- No page tags here: the step's name keeps the whole width. A changed page says
             "Modified" in the breadcrumb once picked (owner, 2026-12-11). -->
        <component :is="row.stop.role === 'here' ? 'em' : 'small'" v-if="noteOf(row.stop)">{{
          noteOf(row.stop)
        }}</component>
      </span>
    </component>

    <span
      v-if="full"
      class="mm-full"
      :class="{ here: full.here }"
      :style="{ left: full.left + 'px', top: full.top + 'px', height: full.height + 'px' }"
      aria-hidden="true"
    >
      <span class="mm-full-text">
        <b>{{ full.name }}</b>
        <small v-if="full.note">{{ full.note }}</small>
      </span>
    </span>

    <span
      v-if="view.later"
      class="mm-more"
      :style="{
        top: graph.height - TOP - ROW + 8 + 'px',
        left: X0 + 16 + 'px',
      }"
    >
      More stops
    </span>
  </div>
</template>

<style scoped>
/* A git-style branch graph: lines and nodes, no rows or panels. */
.mm {
  --line: var(--mm-line, var(--studio-accent));
  position: relative;
  font-family: var(--studio-font-sans);
}
.mm-lines {
  position: absolute;
  inset: 0;
  overflow: visible;
  pointer-events: none;
}
.mm-trunk,
.mm-branch,
.mm-dash {
  fill: none;
  stroke: var(--line);
  stroke-width: 2.5;
  stroke-linecap: round;
}
.mm-branch {
  opacity: 0.55;
}
.mm-dash {
  stroke-dasharray: 1 6;
}
/* A way that leads to a step drawn elsewhere: a thin dotted line and an arrow, not a stop. */
.mm-jump {
  fill: none;
  stroke: var(--line);
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-dasharray: 1 4;
  opacity: 0.7;
}
/* The jump's arrowhead: solid, so the dotted line never runs over it. */
.mm-jumphead {
  fill: none;
  stroke: var(--line);
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.8;
}
.mm-node.link i,
button.mm-node.link:hover i,
button.mm-node.link:focus-visible i {
  border: 0;
  border-radius: 0;
  background: none;
  color: var(--line);
  font: 400 15px / 12px var(--studio-font-sans);
  font-style: normal;
  text-align: center;
  transform: none;
}
.mm-jumpchip {
  display: grid;
  min-width: 0;
  padding: 1px 10px 2px;
  border: 1px dashed color-mix(in srgb, var(--line) 70%, var(--studio-surface));
  border-radius: var(--studio-radius-md);
  color: var(--studio-text-muted);
  font: 400 var(--studio-text-sm) / 1.2 var(--studio-font-sans);
  white-space: nowrap;
}
.mm-jumpchip small {
  /* The studio's solar accent, in its text shade so the small words stay readable. */
  color: var(--studio-solar-text);
  font: 500 10px / 1.2 var(--studio-font-sans);
  letter-spacing: 0.02em;
}
.mm-jumpchip b {
  overflow: hidden;
  color: var(--studio-text-strong);
  font-weight: 500;
  text-overflow: ellipsis;
}
button.mm-node.link:hover .mm-jumpchip,
button.mm-node.link:focus-visible .mm-jumpchip {
  border-style: solid;
  border-color: var(--line);
  color: var(--line);
}
.mm-more {
  position: absolute;
  color: var(--studio-text-faint);
  font-size: var(--studio-text-xs);
  line-height: 20px;
  white-space: nowrap;
}
/* Only the node and its name are interactive. */
.mm-node {
  appearance: none;
  position: absolute;
  display: inline-flex;
  left: var(--node-inset);
  align-items: center;
  gap: var(--studio-space-4);
  max-width: calc(100% - var(--node-inset) - 4px);
  height: 32px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--studio-text-strong);
  font: 500 var(--studio-text-md) / 1.2 var(--studio-font-sans);
  text-align: left;
}
button.mm-node {
  cursor: pointer;
}
.mm-node i {
  flex: none;
  width: 12px;
  height: 12px;
  margin: 0 3px;
  border: 2.5px solid var(--line);
  border-radius: 50%;
  background: var(--studio-surface);
  transition: transform 0.12s;
}
.mm-node.branch i {
  border-color: color-mix(in srgb, var(--line) 60%, var(--studio-surface));
}
.mm-node.decision i {
  border-radius: 2px;
  transform: rotate(45deg) scale(0.86);
}
.mm-node.event i,
.mm-node.boundary i,
.mm-node.gap i {
  border-style: dotted;
}
.mm-node.here i {
  width: 18px;
  height: 18px;
  margin: 0;
  border-width: 0;
  background: var(--line);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--line) 22%, transparent);
}
button.mm-node:hover i,
button.mm-node:focus-visible i {
  transform: scale(1.35);
  background: var(--line);
}
button.mm-node:hover b,
button.mm-node:focus-visible b {
  color: var(--line);
  text-decoration: underline;
  text-underline-offset: 2px;
}
button.mm-node:focus-visible {
  outline: 0;
}
.mm-text {
  display: grid;
  min-width: 0;
}
.mm-text b {
  overflow: hidden;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mm-node.here b {
  font-weight: 700;
}
/* A step no way in can open: greyed, with the reason as its note. */
.mm-node.blocked {
  color: var(--studio-text-faint);
  cursor: not-allowed;
}
.mm-text em,
.mm-text small {
  overflow: hidden;
  color: var(--studio-text-faint);
  font: 400 var(--studio-text-xs) / 1.2 var(--studio-font-sans);
  font-style: normal;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mm-text em {
  color: var(--line);
  font-weight: 600;
}
/* The full text of a cut-off step, one line each, over the row and past the panel's edge. */
.mm-full {
  position: fixed;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: var(--studio-space-4);
  padding-right: var(--studio-space-8);
  background: var(--studio-surface);
  color: var(--studio-text-strong);
  font: 500 var(--studio-text-md) / 1.2 var(--studio-font-sans);
  white-space: nowrap;
  pointer-events: none;
}
.mm-full-text {
  display: grid;
}
.mm-full b {
  color: var(--line);
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.mm-full.here b {
  color: var(--studio-text-strong);
  font-weight: 700;
  text-decoration: none;
}
.mm-full small {
  color: var(--studio-text-faint);
  font: 400 var(--studio-text-xs) / 1.2 var(--studio-font-sans);
}
</style>
