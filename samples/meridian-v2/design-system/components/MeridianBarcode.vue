<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";

defineOptions({ name: "MeridianBarcode" });
const studio = useStudioContext();

const props = withDefaults(
  defineProps<{
    seed: string;
    size?: number;
  }>(),
  {
    size: 168,
  },
);

// A boarding-pass code in the style airlines really print (an Aztec code): a bullseye of
// concentric squares in the middle, no corner eyes, and a dense field of small modules around it,
// drawn softly so modules that touch flow into one shape (owner asked for this style, 2026-12-08).
//
// It is deliberately not a decodable code: the field is a fixed pattern made from the seed, so a
// phone pointed at the prototype reads nothing and is led nowhere. One pass always draws the same
// code, and different passes draw different ones.
const N = 37; // modules per side
const C = (N - 1) / 2; // the centre module
const CORE = 6; // the bullseye reaches this far from the centre: squares at 0, 2, 4 and 6
const QUIET = 1; // modules of clear space kept inside the drawing
const R = 0.5; // outer corner radius: a lone module is a full dot
const FILLET = 0.28; // inner corner radius where two runs meet

// Orientation marks at the corners of the ring around the bullseye, as on the real code: three
// dark modules at the top left, two at the top right, one at the bottom right, none at the
// bottom left. Positions are offsets from the centre.
const E = CORE + 1;
const MARKS = new Map<string, boolean>([
  [`${-E},${-E}`, true], [`${-E + 1},${-E}`, true], [`${-E},${-E + 1}`, true],
  [`${E},${-E}`, true], [`${E},${-E + 1}`, true], [`${E - 1},${-E}`, false],
  [`${E},${E}`, false], [`${E},${E - 1}`, true], [`${E - 1},${E}`, false],
  [`${-E},${E}`, false], [`${-E + 1},${E}`, false], [`${-E},${E - 1}`, false],
]);

/** How many modules a cell is from the centre, measured in square rings. */
const ring = (x: number, y: number) => Math.max(Math.abs(x - C), Math.abs(y - C));

const cells = computed(() => {
  let hash = 2166136261;
  for (let i = 0; i < props.seed.length; i++) {
    hash ^= props.seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const on: boolean[][] = [];
  for (let y = 0; y < N; y++) {
    on.push([]);
    for (let x = 0; x < N; x++) {
      const d = ring(x, y);
      let dark: boolean;
      const mark = MARKS.get(`${x - C},${y - C}`);
      if (d <= CORE) {
        dark = false; // the bullseye is drawn on its own, as crisp squares
      } else if (mark !== undefined) {
        dark = mark;
      } else if (x === C || y === C) {
        dark = (x + y - 2 * C) % 2 === 0; // the dotted guide lines through the centre
      } else {
        // Scatter with no visible pattern: mix the cell and the seed, then stir the bits twice.
        let mix = hash ^ Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
        mix = Math.imul(mix ^ (mix >>> 13), 1274126177);
        mix = Math.imul(mix ^ (mix >>> 16), 2246822519);
        dark = ((mix ^ (mix >>> 15)) >>> 0) % 100 < 49;
      }
      on[y].push(dark);
    }
  }
  return on;
});

const path = computed(() => {
  const m = cells.value;
  const dark = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && m[y][x];
  const f = (v: number) => +v.toFixed(3);
  let d = "";
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (ring(x, y) <= CORE) continue;
      const up = dark(x, y - 1);
      const down = dark(x, y + 1);
      const left = dark(x - 1, y);
      const right = dark(x + 1, y);
      if (dark(x, y)) {
        // A corner is rounded only where nothing touches it.
        const tl = !up && !left ? R : 0;
        const tr = !up && !right ? R : 0;
        const br = !down && !right ? R : 0;
        const bl = !down && !left ? R : 0;
        d +=
          `M${f(x + tl)} ${y}H${f(x + 1 - tr)}` +
          (tr ? `A${tr} ${tr} 0 0 1 ${x + 1} ${f(y + tr)}` : "") +
          `V${f(y + 1 - br)}` +
          (br ? `A${br} ${br} 0 0 1 ${f(x + 1 - br)} ${y + 1}` : "") +
          `H${f(x + bl)}` +
          (bl ? `A${bl} ${bl} 0 0 1 ${x} ${f(y + 1 - bl)}` : "") +
          `V${f(y + tl)}` +
          (tl ? `A${tl} ${tl} 0 0 1 ${f(x + tl)} ${y}` : "") +
          "Z";
      } else {
        // An empty module tucked into an inside corner gets a small fillet, so runs meet softly.
        const k = FILLET;
        if (up && left && dark(x - 1, y - 1)) d += `M${x} ${y}H${f(x + k)}A${k} ${k} 0 0 0 ${x} ${f(y + k)}Z`;
        if (up && right && dark(x + 1, y - 1)) d += `M${x + 1} ${y}V${f(y + k)}A${k} ${k} 0 0 0 ${f(x + 1 - k)} ${y}Z`;
        if (down && right && dark(x + 1, y + 1)) d += `M${x + 1} ${y + 1}H${f(x + 1 - k)}A${k} ${k} 0 0 0 ${x + 1} ${f(y + 1 - k)}Z`;
        if (down && left && dark(x - 1, y + 1)) d += `M${x} ${y + 1}V${f(y + 1 - k)}A${k} ${k} 0 0 0 ${f(x + k)} ${y + 1}Z`;
      }
    }
  }
  return d;
});

/** The square rings of the bullseye, from the outside in. */
const squares = [6, 4, 2] as const;
</script>

<template>
  <svg
    :width="size"
    :height="size"
    :viewBox="`${-QUIET} ${-QUIET} ${N + QUIET * 2} ${N + QUIET * 2}`"
    fill="currentColor"
    role="img"
    :aria-label="studio.t({ en: 'Boarding pass code', fr: 'Code de la carte d’embarquement', de: 'Code der Bordkarte' })"
    class="mv-barcode"
  >
    <path :d="path" />
    <!-- The bullseye: concentric squares one module thick, with a solid centre -->
    <rect
      v-for="s in squares"
      :key="s"
      :x="C - s + 0.5"
      :y="C - s + 0.5"
      :width="s * 2"
      :height="s * 2"
      rx="0.45"
      fill="none"
      stroke="currentColor"
      stroke-width="1"
    />
    <rect :x="C" :y="C" width="1" height="1" rx="0.2" />
  </svg>
</template>

<style scoped>
.mv-barcode {
  display: block;
  color: var(--app-color-text);
}
</style>
