<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import MeridianIcon from "./MeridianIcon.vue";
import MeridianSeat from "./MeridianSeat.vue";

/**
 * The whole aircraft from above, nose at the top and tail at the bottom, to scroll through: the
 * nose with its windscreen, the front door and galley, each cabin in turn, the exits over the
 * wing with the wing itself beside them, then the rear galley and the tail (the fuselage narrowing
 * to its cone, the two swept tailplanes and the fin). Every seat is drawn
 * as a seat. Seats in a cabin the ticket is not for are shown as outlines, so the traveller still
 * sees where their own cabin sits in the aircraft (owner, 2026-12-09: "The row of airplane can be
 * scrollable, make it looks real more").
 *
 * Drawn as an aircraft is drawn (owner, 2026-12-09): the nose is longer than it is wide and comes
 * to a rounded point, with the windscreen wrapped round it; a wing's leading edge sweeps back
 * from the fuselage while its trailing edge leaves the fuselage square. The seat letters of a
 * cabin stay in view while its rows scroll under them.
 */
defineOptions({ name: "MeridianSeatMap" });

export interface SeatMapSection {
  id: string;
  label: string;
  rows: readonly number[];
  /** Seat letters across, one list per block; an aisle runs between blocks. Three blocks is a two-aisle aircraft. */
  blocks: readonly (readonly string[])[];
}

const props = withDefaults(
  defineProps<{
    /** Cabins from the front of the aircraft to the back. */
    sections: readonly SeatMapSection[];
    /** The cabin this ticket may choose seats in. */
    open: string;
    /** Seats chosen by this party, with the short label drawn on each (an initial). */
    chosen: readonly { seat: string; label: string }[];
    isTaken: (seat: string) => boolean;
    legroomRows?: readonly number[];
    /** Rows with an emergency exit in front of them. */
    exitRows?: readonly number[];
    /** First and last row beside the wing. */
    wingRows?: readonly [number, number];
    aircraftLabel?: string;
    /** How far below the top of the scrolling page the seat letters stop, in px (the height of whatever is pinned above the map). */
    pinTop?: number;
  }>(),
  {
    legroomRows: () => [],
    exitRows: () => [],
    wingRows: () => [10, 17],
    aircraftLabel: "",
    pinTop: 0,
  },
);

const emit = defineEmits<{ select: [seat: string] }>();
const studio = useStudioContext();
const words = {
  seat: { en: "Seat", fr: "Siège", de: "Sitzplatz" },
  yours: { en: "yours", fr: "le vôtre", de: "Ihr Sitzplatz" },
  taken: { en: "taken", fr: "occupé", de: "besetzt" },
  free: { en: "free", fr: "libre", de: "frei" },
  legroom: { en: "more legroom", fr: "plus d’espace pour les jambes", de: "mehr Beinfreiheit" },
  cabin: (label: string) => ({ en: `${label} cabin`, fr: `cabine ${label}`, de: `${label}-Kabine` }),
  map: { en: "Seat map", fr: "Plan de la cabine", de: "Sitzplan" },
  door: { en: "Door", fr: "Porte", de: "Tür" },
  galley: { en: "Galley", fr: "Office", de: "Bordküche" },
  exit: { en: "Exit", fr: "Sortie", de: "Notausgang" },
};

function stateOf(section: SeatMapSection, row: number, letter: string) {
  const seat = `${row}${letter}`;
  if (props.chosen.some((c) => c.seat === seat)) return "selected";
  if (section.id !== props.open) return "closed";
  if (props.isTaken(seat)) return "taken";
  return props.legroomRows.includes(row) ? "legroom" : "free";
}
const labelOf = (seat: string) => props.chosen.find((c) => c.seat === seat)?.label ?? "";

function describe(section: SeatMapSection, row: number, letter: string) {
  const state = stateOf(section, row, letter);
  const what = studio.t(
    state === "selected"
      ? words.yours
      : state === "taken"
        ? words.taken
        : state === "closed"
          ? words.cabin(section.label)
          : state === "legroom"
            ? words.legroom
            : words.free,
  );
  return `${studio.t(words.seat)} ${row}${letter}, ${what}`;
}

function pick(section: SeatMapSection, row: number, letter: string) {
  const state = stateOf(section, row, letter);
  if (state === "taken" || state === "closed") return;
  emit("select", `${row}${letter}`);
}
/** A two-aisle aircraft is drawn wider, as it is. */
const wide = computed(() => props.sections.some((s) => s.blocks.length > 2));
const across = (section: SeatMapSection) => section.blocks.flat().length;
/** Seats and aisles are sized so the widest cabin fills the fuselage from wall to wall. */
const seatWidth = (section: SeatMapSection) => {
  const n = across(section);
  return n <= 4 ? 50 : n <= 6 ? 38 : n <= 8 ? 32 : 29;
};
const aisleWidth = (section: SeatMapSection) => (across(section) > 6 ? 24 : 38);

/** The wing joins the fuselage beside these rows; its root is as long as they are, exit breaks included. */
const wingRoot = computed(() => {
  const [first, last] = props.wingRows;
  const exits = props.exitRows.filter((r) => r > first && r <= last).length;
  const section = props.sections.find((s) => s.rows.includes(first));
  // A row is as deep as its seat, and the grid leaves 4 between rows.
  const pitch = section ? seatWidth(section) * 1.1 + 4 : 46;
  return Math.round((last - first + 1) * pitch + exits * 30);
});
/**
 * One wing, drawn 220 wide with its root on the right edge: the leading edge leaves the fuselage
 * in a small fillet and sweeps back; the trailing edge runs square to the fuselage as far as the
 * kink, then sweeps back less than the leading edge, so the wing narrows towards its tip.
 */
const wing = computed(() => {
  const h = wingRoot.value;
  return {
    height: h + 40,
    fill: `M220 -16C219 -4 212 4 200 11L0 121V${h + 40}L150 ${h}H220Z`,
    edges: `M220 -16C219 -4 212 4 200 11L0 121M0 ${h + 40}L150 ${h}H220`,
    flap: `M0 ${h + 20}L150 ${h - 20}H218`,
  };
});
</script>

<template>
  <div class="mv-plane" :class="{ 'mv-plane--wide': wide }" :aria-label="studio.t(words.map)">
    <!-- Nose: the radome, the windscreen wrapped round it, then the front door, galley and lavatory -->
    <div class="mv-nose" aria-hidden="true">
      <svg viewBox="0 0 318 232" preserveAspectRatio="none">
        <path class="mv-hull" d="M1 232v-32C1 120 118 8 159 8s158 112 158 192v32" />
        <path class="mv-radome" d="M127 27c10-5 21-7 32-7s22 2 32 7" />
        <path class="mv-glass-edge" pathLength="164" d="M86 120c9-42 36-70 73-70s64 28 73 70" />
        <path class="mv-glass" pathLength="164" d="M86 120c9-42 36-70 73-70s64 28 73 70" />
      </svg>
      <small v-if="aircraftLabel">{{ aircraftLabel }}</small>
    </div>
    <div class="mv-service">
      <span class="mv-door">{{ studio.t(words.door) }}</span>
      <span class="mv-pill"><MeridianIcon role="lounge" :size="12" />{{ studio.t(words.galley) }}</span>
      <span class="mv-pill">WC</span>
      <span class="mv-door mv-door--r">{{ studio.t(words.door) }}</span>
    </div>

    <template v-for="section in sections" :key="section.id">
      <div class="mv-cabin" :class="{ 'mv-cabin--closed': section.id !== open }" :data-cabin="section.id">
        <p class="mv-cabin-name">{{ section.label }}</p>
        <!-- The letters of this cabin's seats stay in view while its rows scroll under them -->
        <div class="mv-letters" :style="{ top: `${pinTop}px` }" aria-hidden="true">
          <template v-for="(letters, s) in section.blocks" :key="s">
            <span v-if="s" class="mv-aisle" :style="{ width: `${aisleWidth(section)}px` }" />
            <span class="mv-side"><b v-for="l in letters" :key="l" :style="{ width: `${seatWidth(section)}px` }">{{ l }}</b></span>
          </template>
        </div>

        <template v-for="row in section.rows" :key="row">
          <div v-if="exitRows.includes(row)" class="mv-exit" aria-hidden="true">
            <span>{{ studio.t(words.exit) }}</span><i /><span>{{ studio.t(words.exit) }}</span>
          </div>
          <div class="mv-row">
            <template v-if="row === wingRows[0]">
              <svg v-for="side in ['l', 'r']" :key="side" class="mv-wing" :class="`mv-wing--${side}`" :style="{ height: `${wing.height}px` }" aria-hidden="true">
                <path class="mv-wing-fill" :d="wing.fill" />
                <path class="mv-wing-flap" :d="wing.flap" />
                <path class="mv-wing-edge" :d="wing.edges" />
              </svg>
            </template>
            <template v-for="(letters, s) in section.blocks" :key="s">
              <span v-if="s" class="mv-aisle mv-rownum" :style="{ width: `${aisleWidth(section)}px` }">{{ row }}</span>
              <span class="mv-side">
                <button
                  v-for="l in letters"
                  :key="l"
                  type="button"
                  class="mv-seat-btn"
                  :disabled="['taken', 'closed'].includes(stateOf(section, row, l))"
                  :aria-pressed="stateOf(section, row, l) === 'selected'"
                  :aria-label="describe(section, row, l)"
                  @click="pick(section, row, l)"
                >
                  <MeridianSeat :state="stateOf(section, row, l)" :width="seatWidth(section)">
                    <template v-if="stateOf(section, row, l) === 'selected'">
                      <template v-if="labelOf(`${row}${l}`)">{{ labelOf(`${row}${l}`) }}</template>
                      <MeridianIcon v-else role="check" :size="14" :stroke-width="2.6" />
                    </template>
                  </MeridianSeat>
                </button>
              </span>
            </template>
          </div>
        </template>
      </div>
    </template>

    <!-- Tail: lavatories and the rear galley, then the cone with its two tailplanes -->
    <div class="mv-service mv-service--rear">
      <span class="mv-door">{{ studio.t(words.door) }}</span>
      <span class="mv-pill">WC</span>
      <span class="mv-pill"><MeridianIcon role="lounge" :size="12" />{{ studio.t(words.galley) }}</span>
      <span class="mv-pill">WC</span>
      <span class="mv-door mv-door--r">{{ studio.t(words.door) }}</span>
    </div>
    <!-- The tail as it is on a single-aisle jet seen from above: the fuselage narrows over about
         its own width to a small blunt cone, and the two tailplanes sweep back from that narrowing
         part, each about one and a half fuselage widths long, with the elevator along its trailing
         edge. The fin stands on the centre line, so from above it is a thin blade. The page crops
         the tailplanes where they pass its edge, as it crops the wings. -->
    <svg class="mv-tail" viewBox="0 0 318 372" preserveAspectRatio="none" aria-hidden="true">
      <g v-for="side in ['l', 'r']" :key="side" :transform="side === 'r' ? 'translate(318 0) scale(-1 1)' : undefined">
        <path class="mv-wing-fill mv-wing-edge" d="M64 118L-286 318Q-298 326-296 338L-294 350Q-292 358-280 356L122 270Z" />
        <path class="mv-wing-flap" d="M92 246L-292 338" />
        <path class="mv-wing-flap" d="M-96 283l4 17" />
      </g>
      <path class="mv-hull" d="M1 0V26C1 138 86 220 136 310Q151.500 338 159 338Q166.500 338 182 310C232 220 317 138 317 26V0" />
      <path class="mv-fin" d="M159 150C163.500 205 163.500 290 159 334C154.500 290 154.500 205 159 150Z" />
      <path class="mv-fin-line" d="M159 268V334" />
    </svg>
  </div>
</template>

<style scoped>
/* The fuselage: two walls running the length of the page, narrow enough for the wings to show beside it. */
.mv-plane {
  position: relative;
  display: grid;
  justify-items: stretch;
  justify-self: center;
  width: 100%;
  max-width: 318px;
}
.mv-plane--wide {
  max-width: 346px;
}
.mv-nose {
  position: relative;
  display: grid;
}
.mv-nose svg,
.mv-tail {
  display: block;
  width: 100%;
  overflow: visible;
}
.mv-nose svg {
  aspect-ratio: 318 / 232;
}
.mv-tail {
  aspect-ratio: 318 / 372;
}
/* The fin from above: a thin blade on the centre line, with the rudder's hinge towards its end. */
.mv-fin {
  fill: var(--app-color-cabin-background-wing);
  stroke: var(--app-color-border-strong);
  stroke-width: 1.5;
  stroke-linejoin: round;
}
.mv-fin-line {
  fill: none;
  stroke: var(--app-color-border-strong);
  stroke-width: 1;
  opacity: 0.6;
}
.mv-hull {
  fill: var(--app-color-surface);
  stroke: var(--app-color-border-strong);
  stroke-width: 2;
}
.mv-radome {
  fill: none;
  stroke: var(--app-color-border-subtle);
  stroke-width: 1.5;
  stroke-linecap: round;
}
/* The windscreen: six panes following the curve of the nose, each a pale glass with a darker frame. */
.mv-glass-edge,
.mv-glass {
  fill: none;
}
.mv-glass-edge {
  stroke: var(--app-color-border-strong);
  stroke-width: 15;
  stroke-dasharray: 24 4;
}
.mv-glass {
  stroke: var(--app-color-surface-sunken);
  stroke-width: 11;
  stroke-dasharray: 21 7;
  stroke-dashoffset: -1.5;
}
.mv-nose small {
  position: absolute;
  right: 0;
  bottom: var(--app-space-40);
  left: 0;
  text-align: center;
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-service,
.mv-cabin {
  border-right: 2px solid var(--app-color-border-strong);
  border-left: 2px solid var(--app-color-border-strong);
  background: var(--app-color-surface);
}
.mv-service {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--app-space-8);
  padding: var(--app-space-12) 0;
}
.mv-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  padding: var(--app-space-4) var(--app-space-12);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface-sunken);
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
}
/* A door is a gap in the wall with its name beside it. */
.mv-door {
  position: absolute;
  left: 0;
  padding-left: var(--app-space-8);
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
}
.mv-door::before {
  content: "";
  position: absolute;
  top: -6px;
  bottom: -6px;
  left: -3px;
  width: 6px;
  border-radius: var(--app-radius-full);
  border: 1px solid var(--app-color-border-strong);
  background: var(--app-color-surface);
}
.mv-door--r {
  right: 0;
  left: auto;
  padding-right: var(--app-space-8);
  padding-left: 0;
}
.mv-door--r::before {
  right: -3px;
  left: auto;
}

.mv-cabin {
  display: grid;
  justify-items: center;
  gap: var(--app-space-4);
  padding: var(--app-space-12) 0 var(--app-space-16);
  border-top: 1px dashed var(--app-color-border-subtle);
}
.mv-cabin-name {
  font: var(--app-font-caption);
  font-weight: 600;
  color: var(--app-color-text);
}
.mv-cabin--closed .mv-cabin-name {
  color: var(--app-color-text-tertiary);
}
.mv-letters,
.mv-row {
  display: flex;
  align-items: center;
  justify-content: center;
}
/* Pinned under whatever the page keeps at its top; a short fade below it softens the rows passing under. */
.mv-letters {
  position: sticky;
  z-index: 1;
  justify-self: stretch;
  padding: var(--app-space-4) 0;
  background: var(--app-color-surface);
}
.mv-letters::after {
  content: "";
  position: absolute;
  top: 100%;
  right: 0;
  left: 0;
  height: 8px;
  background: linear-gradient(var(--app-color-surface), transparent);
  pointer-events: none;
}
.mv-side {
  display: flex;
  gap: var(--app-space-2);
}
.mv-letters b {
  text-align: center;
  font: var(--app-font-caption);
  font-weight: 600;
  color: var(--app-color-text-secondary);
}
.mv-cabin--closed .mv-letters b {
  color: var(--app-color-text-tertiary);
}
.mv-aisle {
  flex: none;
  width: 38px;
  text-align: center;
}
.mv-rownum {
  font: var(--app-font-caption-small);
  font-variant-numeric: tabular-nums;
  color: var(--app-color-text-tertiary);
}
.mv-row {
  position: relative;
  width: 100%;
}
/* A window in each wall, beside every row. */
.mv-row::before,
.mv-row::after {
  content: "";
  position: absolute;
  top: 50%;
  left: 5px;
  width: 3px;
  height: 14px;
  transform: translateY(-50%);
  border-radius: var(--app-radius-full);
  background: var(--app-color-border);
}
.mv-row::after {
  right: 5px;
  left: auto;
}
.mv-seat-btn {
  display: block;
  padding: 0;
  border: 0;
  background: transparent;
}
.mv-seat-btn:not(:disabled):active {
  transform: scale(0.94);
}

/* The exits over the wing: a break in the rows, and room to stretch out behind it. */
.mv-exit {
  display: flex;
  align-items: center;
  gap: var(--app-space-8);
  width: 100%;
  padding: var(--app-space-8) var(--app-space-8) var(--app-space-4);
  font: var(--app-font-caption-small);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--app-color-text-tertiary);
}
.mv-exit i {
  flex: 1;
  height: 1px;
  background: var(--app-color-border-subtle);
}

/* The wings: each joins the outside of a wall beside its rows and runs off the side of the screen. */
.mv-wing {
  position: absolute;
  top: 0;
  right: calc(100% + 2px);
  width: 220px;
  overflow: visible;
}
.mv-wing--r {
  right: auto;
  left: calc(100% + 2px);
  transform: scaleX(-1);
}
.mv-wing-fill {
  fill: var(--app-color-cabin-background-wing);
}
.mv-wing-edge {
  stroke: var(--app-color-border-strong);
  stroke-width: 2;
  stroke-linejoin: round;
}
.mv-wing-edge:not(.mv-wing-fill) {
  fill: none;
}
.mv-wing-flap {
  fill: none;
  stroke: var(--app-color-border-strong);
  stroke-width: 1;
  opacity: 0.6;
}

.mv-service--rear {
  border-top: 1px dashed var(--app-color-border-subtle);
}
</style>
