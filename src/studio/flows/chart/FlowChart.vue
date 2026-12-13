<script setup lang="ts">
/**
 * One flow drawn as a flowchart in the style of Nino's NiNode: a step is a
 * card (name, what happens there, one row per branch), and every branch leaves
 * from its own row. Presentation only: hovering or selecting changes what is
 * highlighted and never touches app data.
 *
 * Highlight rules (Nino, November 19):
 * - a step: everything that led to it, its own way back, and the path onward
 *   from it. Wherever a step has several possible (not failing) branches,
 *   each is lit to its first step with a dashed line (which way the user
 *   goes is open) and the highlight stops there; a short dashed stub says
 *   the path goes on but is not one defined route.
 * - an arrow (its row, its line or its label): the arrow, everything that
 *   led up to it, and the path onward from its step, by the same rule.
 * Highlighted routes are drawn on top, end to end, so none is hidden.
 */
import { computed, ref, useId } from "vue";
import type { JourneyScenario } from "../journeys";
import { layoutFlow, NODE_W, type ChartEdge, type ChartNode, type ChartRow } from "./layout";

const props = defineProps<{
  scenario: JourneyScenario;
  /** `step:<id>` or `arrow:<index>` when something in this flow is selected. */
  selected?: string | null;
  /** Step ids to mark as search matches. */
  matches?: ReadonlySet<string>;
  /** 1 = actual size; smaller values shrink the whole chart to fit a frame. */
  scale?: number;
  /** Steps showing where the phone is now. */
  here?: ReadonlySet<string>;
  /** Steps the project changed or added. */
  marked?: ReadonlySet<string>;
  /** Plain page name for a route. When given, a step shows it as its name. */
  nameOf?: (route: string) => string | undefined;
}>();
const emit = defineEmits<{
  select: [key: string];
  open: [route: string, step: string];
}>();

const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
const chart = computed(() => layoutFlow(props.scenario, props.nameOf));
const edgeAt = computed(() => new Map(chart.value.edges.map((edge) => [edge.index, edge])));
const hoveredStep = ref<string | null>(null);
const hoveredArrow = ref<number | null>(null);

// --- What to highlight -----------------------------------------------------
const focus = computed<{ step?: string; arrow?: number } | null>(() => {
  if (hoveredArrow.value !== null) return { arrow: hoveredArrow.value };
  if (hoveredStep.value) return { step: hoveredStep.value };
  const key = props.selected;
  if (key?.startsWith("step:")) return { step: key.slice(5) };
  if (key?.startsWith("arrow:")) return { arrow: Number(key.slice(6)) };
  return null;
});
/** Everything that led to a step, following forward arrows backwards. */
function addAncestors(id: string, steps: Set<string>, arrows: Set<number>) {
  const queue = [id];
  while (queue.length) {
    const current = queue.shift()!;
    for (const edge of chart.value.edges)
      if (edge.to === current && !edge.back && !arrows.has(edge.index)) {
        arrows.add(edge.index);
        if (!steps.has(edge.from)) {
          steps.add(edge.from);
          queue.push(edge.from);
        }
      }
  }
}
const happyRank = (edge: ChartEdge) =>
  edge.back || edge.tone === "negative" || edge.tone === "muted"
    ? 9
    : edge.tone === "positive"
      ? 0
      : 1;
const continuesFrom = (id: string) =>
  chart.value.edges.some((edge) => edge.from === id && !edge.back);
/**
 * The path onward. A single possible branch is followed. Wherever a step
 * (of any kind) has several possible branches, all of them are lit to their
 * first step and the walk stops; steps that go on are collected in `ends`.
 * A success branch next to failures counts as the only possible one.
 */
function addHappyPath(
  id: string,
  steps: Set<string>,
  arrows: Set<number>,
  ends: Set<string>,
  maybe: Set<number>,
) {
  let current = id;
  const seen = new Set([id]);
  for (let guard = 0; guard < 60; guard++) {
    const options = chart.value.edges
      .filter((edge) => edge.from === current && happyRank(edge) < 9)
      .sort((a, b) => happyRank(a) - happyRank(b) || a.index - b.index);
    if (!options.length) return;
    const possible = options.some((edge) => edge.tone === "positive")
      ? options.filter((edge) => edge.tone === "positive")
      : options;
    if (possible.length > 1) {
      for (const edge of possible) {
        arrows.add(edge.index);
        maybe.add(edge.index); // one of several possible ways: drawn dashed
        steps.add(edge.to);
        if (continuesFrom(edge.to)) ends.add(edge.to);
      }
      return;
    }
    const next = possible[0];
    if (seen.has(next.to)) return;
    arrows.add(next.index);
    steps.add(next.to);
    seen.add(next.to);
    current = next.to;
  }
}
const linked = computed(() => {
  const steps = new Set<string>();
  const arrows = new Set<number>();
  const ends = new Set<string>();
  const maybe = new Set<number>();
  const target = focus.value;
  if (target?.step) {
    const id = target.step;
    steps.add(id);
    addAncestors(id, steps, arrows);
    // Its own arrows: everything arriving, and its way back. Of the branches
    // leaving it, only the possible ones are followed.
    for (const edge of chart.value.edges)
      if ((edge.to === id && !edge.back) || (edge.from === id && edge.back)) {
        arrows.add(edge.index);
        steps.add(edge.from);
        steps.add(edge.to);
      }
    addHappyPath(id, steps, arrows, ends, maybe);
  } else if (target?.arrow !== undefined) {
    const edge = edgeAt.value.get(target.arrow);
    if (edge) {
      arrows.add(edge.index);
      steps.add(edge.from);
      steps.add(edge.to);
      addAncestors(edge.from, steps, arrows);
      // And onward from where it leads, by the same rule as a step.
      if (!edge.back) addHappyPath(edge.to, steps, arrows, ends, maybe);
    }
  }
  return { steps, arrows, ends, maybe, active: steps.size > 0 };
});
const highlighted = computed(() =>
  chart.value.edges.filter((edge) => linked.value.arrows.has(edge.index)),
);
/** Short dashed stubs where the highlighted path goes on undefined. */
const stubs = computed(() =>
  chart.value.nodes
    .filter((node) => linked.value.ends.has(node.id))
    .flatMap((node) => {
      const ys = node.rows.length
        ? node.rows
            .filter((row) => happyRank(edgeAt.value.get(row.index)!) < 9)
            .map((row) => row.y)
        : [node.y + node.headH / 2];
      return ys.map((y, i) => ({
        id: node.id + ":" + i,
        d: `M ${node.x + NODE_W + 7} ${y} h 34`,
      }));
    }),
);
/**
 * Steps with one way out: the line leaves from the header, and the port
 * takes that line's colour (red when the only way is a failure).
 */
const singleExit = computed(
  () =>
    new Map(
      chart.value.nodes
        .filter((node) => !node.rows.length)
        .flatMap((node) => {
          const edge = chart.value.edges.find((item) => item.from === node.id);
          return edge ? [[node.id, edge.back ? "back" : edge.tone || "normal"] as const] : [];
        }),
    ),
);
/**
 * Draw order: failures first, the happy path last, so where lines share a
 * stretch the happy colour is on top.
 */
const toneRank = (edge: ChartEdge) =>
  edge.back
    ? 0
    : edge.tone === "negative"
      ? 1
      : edge.tone === "muted"
        ? 2
        : edge.tone === "positive"
          ? 4
          : 3;
const drawOrder = computed(() => [...chart.value.edges].sort((a, b) => toneRank(a) - toneRank(b)));

const kindNames = {
  screen: "Screen",
  decision: "Decision",
  event: "Event",
  result: "Result",
  boundary: "Provider boundary",
  gap: "Not built",
} as const;

// --- Full text at once when something is cut short --------------------------
const tip = ref<{
  left: number;
  top: number;
  above: boolean;
  kind?: string;
  title: string;
  body: string[];
} | null>(null);
const clipped = (element: Element | null) =>
  !!element &&
  (element.scrollHeight > element.clientHeight + 1 ||
    element.scrollWidth > element.clientWidth + 1);
function place(rect: DOMRect) {
  const above = rect.bottom + 140 > window.innerHeight;
  return { left: rect.left, top: above ? rect.top - 6 : rect.bottom + 6, above };
}
function enterStep(node: ChartNode, event: MouseEvent | FocusEvent) {
  hoveredStep.value = node.id;
  const head = event.currentTarget as HTMLElement;
  const cut = clipped(head.querySelector(".fc-name")) || clipped(head.querySelector(".fc-desc"));
  tip.value = cut
    ? {
        ...place(head.getBoundingClientRect()),
        kind: kindNames[node.kind],
        title: node.name,
        body: [node.note, node.detail || ""].filter(Boolean),
      }
    : null;
}
function leaveStep() {
  hoveredStep.value = null;
  tip.value = null;
}
function enterRow(row: ChartRow, event: MouseEvent | FocusEvent) {
  hoveredArrow.value = row.index;
  const element = event.currentTarget as HTMLElement;
  tip.value = clipped(element.querySelector("span"))
    ? { ...place(element.getBoundingClientRect()), title: row.text, body: [] }
    : null;
}
function enterArrow(edge: ChartEdge, event: MouseEvent) {
  hoveredArrow.value = edge.index;
  const cut = edge.lines.length > 0 && edge.lines.join(" ") !== edge.text;
  tip.value = cut
    ? { ...place((event.currentTarget as Element).getBoundingClientRect()), title: edge.text, body: [] }
    : null;
}
function leaveArrow() {
  hoveredArrow.value = null;
  tip.value = null;
}

const heads = ["normal", "positive", "negative", "muted", "back", "active"] as const;
const headOf = (edge: ChartEdge) =>
  edge.back ? "back" : edge.tone && edge.tone !== "normal" ? edge.tone : "normal";
</script>

<template>
  <div
    class="fc"
    :style="{
      width: chart.width + 'px',
      height: chart.height + 'px',
      zoom: scale && scale < 1 ? scale : undefined,
    }"
    :class="{ focusing: linked.active }"
    role="group"
    :aria-label="scenario.title + ' flowchart'"
  >
    <svg
      class="fc-arrows"
      :width="chart.width"
      :height="chart.height"
      :viewBox="`0 0 ${chart.width} ${chart.height}`"
      aria-hidden="true"
    >
      <defs>
        <!-- Open arrowheads, as in NiNode. -->
        <marker
          v-for="head in heads"
          :id="`fc-${uid}-${head}`"
          :key="head"
          :class="['fc-arrowhead', head]"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="7.5"
          markerHeight="7.5"
          orient="auto-start-reverse"
        >
          <path d="M3 1.5 8.5 5 3 8.5" />
        </marker>
      </defs>
      <g class="fc-base">
        <!-- Stretches several arrows share are drawn once. -->
        <path
          v-for="part in chart.shared"
          :key="part.key"
          class="fc-shared"
          :class="{ back: part.back }"
          :d="part.d"
          :marker-end="part.arrow ? `url(#fc-${uid}-${part.back ? 'back' : 'normal'})` : undefined"
        />
        <path
          v-for="edge in drawOrder"
          :key="'p' + edge.index"
          class="fc-arrow"
          :class="[edge.tone || 'normal', { back: edge.back }]"
          :d="edge.d"
          :marker-end="edge.merged ? undefined : `url(#fc-${uid}-${headOf(edge)})`"
        />
      </g>
      <!-- Highlighted routes, end to end, above everything else. -->
      <path
        v-for="edge in highlighted"
        :key="'o' + edge.index"
        class="fc-overlay"
        :class="{ back: edge.back, maybe: linked.maybe.has(edge.index) }"
        :d="edge.full"
        :marker-end="`url(#fc-${uid}-active)`"
      />
      <path v-for="stub in stubs" :key="'u' + stub.id" class="fc-stub" :d="stub.d" />
      <!-- Labels sit above their line, so they never cover a line or an arrowhead. -->
      <text
        v-for="edge in chart.edges.filter((item) => item.lines.length)"
        :key="'l' + edge.index"
        class="fc-label"
        :class="[edge.tone || 'normal', { back: edge.back, on: linked.arrows.has(edge.index) }]"
        :x="edge.lx"
        :y="edge.ly - (edge.lines.length - 1) * 12"
        @click="emit('select', 'arrow:' + edge.index)"
        @mouseenter="enterArrow(edge, $event)"
        @mouseleave="leaveArrow"
      >
        <tspan v-for="(line, row) in edge.lines" :key="row" :x="edge.lx" :dy="row ? 12 : 0">
          {{ line }}
        </tspan>
      </text>
      <path
        v-for="edge in chart.edges"
        :key="'h' + edge.index"
        class="fc-hit"
        :d="edge.d"
        @click="emit('select', 'arrow:' + edge.index)"
        @mouseenter="enterArrow(edge, $event)"
        @mouseleave="leaveArrow"
      />
    </svg>

    <div
      v-for="node in chart.nodes"
      :key="node.id"
      class="fc-card"
      :class="[
        node.kind,
        node.status,
        {
          on: linked.steps.has(node.id),
          selected: selected === 'step:' + node.id,
          match: matches?.has(node.id),
          added: node.route?.startsWith('p.') || marked?.has(node.id),
          here: here?.has(node.id),
        },
      ]"
      :style="{ left: node.x + 'px', top: node.y + 'px', height: node.h + 'px' }"
    >
      <button
        type="button"
        class="fc-head"
        :style="{ height: node.headH + 'px' }"
        :aria-pressed="selected === 'step:' + node.id"
        :aria-label="`${kindNames[node.kind]}: ${node.name}${node.note ? '. ' + node.note : ''}${node.detail ? '. ' + node.detail : ''}`"
        @click="emit('select', 'step:' + node.id)"
        @dblclick="node.route && emit('open', node.route, node.id)"
        @mouseenter="enterStep(node, $event)"
        @mouseleave="leaveStep"
        @focus="enterStep(node, $event)"
        @blur="leaveStep"
      >
        <span class="fc-name" :style="{ '--lines': node.nameLines }">{{ node.name }}</span>
        <span v-if="node.note" class="fc-desc" :style="{ '--lines': node.noteLines }">
          {{ node.note }}
        </span>
        <i v-if="node.status === 'bounded' && node.kind !== 'boundary'" class="fc-bounded" />
        <em v-if="here?.has(node.id)" class="fc-here">Here</em>
        <i
          v-if="singleExit.has(node.id)"
          class="fc-port"
          :class="singleExit.get(node.id)"
          aria-hidden="true"
        />
      </button>
      <!-- One row per branch; its line leaves from the row's own port. -->
      <button
        v-for="row in node.rows"
        :key="row.index"
        type="button"
        class="fc-row"
        :class="[
          row.tone,
          {
            on: linked.arrows.has(row.index),
            off: linked.active && !linked.arrows.has(row.index),
            selected: selected === 'arrow:' + row.index,
          },
        ]"
        :aria-pressed="selected === 'arrow:' + row.index"
        @click="emit('select', 'arrow:' + row.index)"
        @mouseenter="enterRow(row, $event)"
        @mouseleave="leaveArrow"
        @focus="enterRow(row, $event)"
        @blur="leaveArrow"
      >
        <span>{{ row.text }}</span>
        <i class="fc-port" aria-hidden="true" />
      </button>
    </div>

    <Teleport to=".studio">
      <div
        v-if="tip"
        class="fc-tip"
        :class="{ above: tip.above }"
        :style="{ left: tip.left + 'px', top: tip.top + 'px' }"
        role="tooltip"
      >
        <span v-if="tip.kind" class="fc-tip-kind">{{ tip.kind }}</span>
        <b>{{ tip.title }}</b>
        <p v-for="(line, row) in tip.body" :key="row">{{ line }}</p>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.fc {
  position: relative;
  flex: none;
}
.fc-arrows {
  position: absolute;
  inset: 0;
  overflow: visible;
}

/* --- Lines ---------------------------------------------------------------- */
.fc-base {
  transition: opacity 0.12s;
}
.fc.focusing .fc-base {
  opacity: 0.3;
}
.fc-shared,
.fc-arrow {
  fill: none;
  stroke: var(--studio-text-faint);
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.fc-arrow.positive {
  stroke: var(--studio-positive);
}
.fc-arrow.negative {
  stroke: var(--studio-negative);
}
.fc-arrow.muted {
  stroke-dasharray: 4 3;
}
/* Returns are quieter: a light colour, drawn as a dotted line. */
.fc-arrow.back,
.fc-shared.back {
  stroke: var(--studio-border-strong);
  stroke-width: 1.6;
  stroke-dasharray: 0 5;
}
.fc-overlay {
  fill: none;
  stroke: var(--studio-accent);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}
.fc-overlay.back {
  stroke-dasharray: 0 6;
  stroke-width: 2.4;
}
/* One of several possible ways from a split: which one the user takes is open. */
.fc-overlay.maybe {
  stroke-dasharray: 4 5;
}
/* The path goes on from here, but not as one defined route. */
.fc-stub {
  fill: none;
  stroke: var(--studio-accent);
  stroke-width: 2;
  stroke-dasharray: 4 5;
  stroke-linecap: round;
  pointer-events: none;
}
.fc-hit {
  fill: none;
  stroke: transparent;
  stroke-width: 12;
  cursor: pointer;
}
.fc-arrowhead path {
  fill: none;
  stroke: var(--studio-text-faint);
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.fc-arrowhead.positive path {
  stroke: var(--studio-positive);
}
.fc-arrowhead.negative path {
  stroke: var(--studio-negative);
}
.fc-arrowhead.back path {
  stroke: var(--studio-border-strong);
}
.fc-arrowhead.active path {
  stroke: var(--studio-accent);
}
.fc-label {
  fill: var(--studio-text-muted);
  font: 400 9px / 12px var(--studio-font);
  text-anchor: middle;
  cursor: pointer;
  /* A soft halo keeps text readable where a line passes behind it. */
  paint-order: stroke;
  stroke: var(--studio-surface-subtle);
  stroke-width: 3px;
  stroke-linejoin: round;
  transition: opacity 0.12s;
}
.fc-label.positive {
  fill: var(--studio-positive);
}
.fc-label.negative {
  fill: var(--studio-negative);
}
.fc-label.back {
  fill: var(--studio-text-faint);
}
.fc-label.on {
  fill: var(--studio-accent-text);
  font-weight: 500;
}
.fc.focusing .fc-label:not(.on),
.fc.focusing .fc-card:not(.on) {
  opacity: 0.32;
}

/* --- Step card: header, then one row per branch --------------------------- */
.fc-card {
  --edge: var(--studio-border-strong);
  --head: var(--studio-surface);
  position: absolute;
  display: flex;
  flex-direction: column;
  width: 196px;
  border-radius: 8px;
  background: var(--studio-surface);
  font-family: var(--studio-font);
  transition: opacity 0.12s;
}
/* The outline is drawn above the header and rows, so their fills never hide it. */
.fc-card::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: 8px;
  box-shadow: 0 0 0 1px var(--edge);
  pointer-events: none;
  transition: box-shadow 0.12s;
}
.fc-head,
.fc-row {
  appearance: none;
  position: relative;
  flex: none;
  width: 100%;
  margin: 0;
  border: 0;
  background: none;
  text-align: left;
  cursor: pointer;
}
.fc-head {
  display: block;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--head);
  color: var(--studio-text-strong);
}
/* Only the title is ruled across the whole card. */
.fc-card:has(.fc-row) .fc-head {
  border-radius: 8px 8px 0 0;
  box-shadow: inset 0 -1px var(--studio-border);
}
.fc-name,
.fc-desc {
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: var(--lines);
  line-clamp: var(--lines);
}
.fc-name {
  font: 500 11px / 15px var(--studio-font);
}
.fc-desc {
  margin-top: 3px;
  color: var(--studio-text-faint);
  font: 400 10px / 13px var(--studio-font);
}
.fc-bounded {
  position: absolute;
  top: 5px;
  right: 9px;
  width: 6px;
  height: 6px;
  border: 1.25px solid var(--studio-warning);
  border-radius: 50%;
  background: var(--studio-surface);
}
.fc-row {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 22px;
  padding: 0 14px 0 10px;
  color: var(--studio-text);
  font: 400 10px / 21px var(--studio-font);
  transition: opacity 0.12s;
}
.fc-row:last-child {
  border-radius: 0 0 8px 8px;
}
/* Rows are ruled from the text indent, in a lighter line than the title's. */
.fc-row + .fc-row::after {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  left: 22px;
  height: 1px;
  background: color-mix(in srgb, var(--studio-border) 60%, transparent);
}
.fc-row::before {
  content: "•";
  flex: none;
  color: var(--studio-text-faint);
}
.fc-row span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fc-row.positive {
  color: var(--studio-positive);
}
.fc-row.negative {
  color: var(--studio-negative);
}
.fc-row.muted {
  color: var(--studio-text-faint);
}
.fc-row.back {
  color: var(--studio-text-faint);
}
/*
 * One highlight language for every state: a soft, transparent tint of the
 * accent over the card's own colour, never a solid fill. Rows always sit on
 * white, so their tint is the same whatever the header colour is.
 */
.fc-row:hover,
.fc-row.on,
.fc-row.selected {
  background: color-mix(in srgb, var(--studio-accent) 12%, var(--studio-surface));
}
.fc-head:hover,
.fc-card.selected .fc-head {
  background: color-mix(in srgb, var(--studio-accent) 12%, var(--head));
}
.fc-row.on,
.fc-row.selected {
  color: var(--studio-accent-text);
  font-weight: 500;
}
.fc-row.off {
  opacity: 0.4;
}
/*
 * The port: a diamond on the card's edge where a line leaves. It sits above
 * the card's outline, so the border never runs across it, and it meets its
 * line without a gap.
 */
.fc-port {
  --port: var(--studio-text-faint);
  position: absolute;
  z-index: 2;
  top: 50%;
  right: -4px;
  width: 7px;
  height: 7px;
  margin-top: -3.5px;
  background: var(--port);
  transform: rotate(45deg);
  pointer-events: none;
}
.fc-row.back .fc-port {
  --port: var(--studio-border-strong);
}
.fc-row.positive .fc-port,
.fc-port.positive {
  --port: var(--studio-positive);
}
.fc-row.negative .fc-port,
.fc-port.negative {
  --port: var(--studio-negative);
}
.fc-port.back {
  --port: var(--studio-border-strong);
}
.fc-card.on .fc-head .fc-port,
.fc-row.on .fc-port,
.fc-row.selected .fc-port {
  --port: var(--studio-accent);
}

/* Kinds: what a step is. */
.fc-card.decision {
  --edge: var(--studio-warning);
  --head: var(--studio-warning-pale);
}
.fc-card.event {
  --edge: var(--studio-note);
  --head: var(--studio-note-pale);
}
.fc-card.event .fc-name {
  color: var(--studio-note);
}
.fc-card.result {
  --edge: var(--studio-ink);
  --head: var(--studio-surface-sunken);
}
/* Ghost steps: a provider boundary is dotted, a source gap dashed. */
.fc-card.boundary::after,
.fc-card.gap::after {
  border: 1.5px dashed var(--edge);
  box-shadow: none;
}
.fc-card.boundary::after {
  border-style: dotted;
}
.fc-card.boundary {
  --edge: var(--studio-text-faint);
  --head: var(--studio-surface-subtle);
}
.fc-card.boundary .fc-name {
  color: var(--studio-text-muted);
}
.fc-card.gap {
  --edge: var(--studio-negative);
  --head: var(--studio-negative-pale);
}
.fc-card.gap .fc-name {
  color: var(--studio-negative);
}

/* States. */
.fc-card:hover,
.fc-card.on {
  --edge: var(--studio-accent);
}
.fc-card.added {
  --edge: var(--studio-accent);
  --head: var(--studio-accent-pale);
}
.fc-card.added .fc-name {
  color: var(--studio-accent-text);
}
.fc-card.selected::after,
.fc-card.match::after {
  border: 0;
  box-shadow: 0 0 0 2px var(--studio-accent);
}
/* Where the phone is: the same soft tint, a firm outline and a "Here" tag. */
.fc-card.here {
  --edge: var(--studio-accent);
  --head: color-mix(in srgb, var(--studio-accent) 12%, var(--studio-surface));
}
.fc-card.here::after {
  border: 0;
  box-shadow: 0 0 0 2px var(--studio-accent);
}
.fc-card.here .fc-head {
  padding-right: 52px;
}
.fc-card.here .fc-name {
  color: var(--studio-accent-text);
}
.fc-card.here .fc-bounded {
  display: none;
}
.fc-here {
  position: absolute;
  top: 50%;
  right: 12px;
  padding: 1px 6px;
  border-radius: var(--studio-radius-pill);
  background: var(--studio-accent);
  color: var(--studio-on-ink);
  font: 500 9px / 13px var(--studio-font);
  font-style: normal;
  transform: translateY(-50%);
}
.fc-head:focus-visible,
.fc-row:focus-visible {
  outline: 2px solid var(--studio-accent);
  outline-offset: 2px;
}

/* --- Full text of anything cut short -------------------------------------- */
.fc-tip {
  position: fixed;
  z-index: 400;
  display: grid;
  gap: 3px;
  max-width: 300px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--studio-ink);
  box-shadow: var(--studio-shadow-2);
  color: var(--studio-on-ink);
  font: 400 11px / 1.45 var(--studio-font-sans);
  pointer-events: none;
}
.fc-tip.above {
  transform: translateY(-100%);
}
.fc-tip b {
  font-weight: 600;
  font-size: 12px;
}
.fc-tip p {
  margin: 0;
  opacity: 0.82;
}
.fc-tip-kind {
  opacity: 0.6;
  font: 500 9px / 1.3 var(--studio-font);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
</style>
