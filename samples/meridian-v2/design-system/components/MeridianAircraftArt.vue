<script setup lang="ts">
import { computed } from "vue";

defineOptions({ name: "MeridianAircraftArt" });

const props = withDefaults(
  defineProps<{
    mode?: "profile" | "route-arc" | "mini-profile" | "seat-locator";
    /** For route-arc: 0..1 position of aircraft along the curved trajectory. */
    progress?: number;
    /** Dark (on navy sky) vs light (on white card) styling. */
    tone?: "dark" | "light";
    /** For seat-locator: seat code such as "6A", "7C", "2A". */
    seat?: string;
    /** For seat-locator: cabin class. */
    cabin?: "economy" | "premium" | "business";
  }>(),
  {
    mode: "profile",
    progress: 0.5,
    tone: "dark",
    seat: "6A",
    cabin: "economy",
  },
);

/**
 * Where a seat sits on the plan view. The drawing is 320 x 150 with the nose to the left and the
 * centre line at y = 75; the cabin runs from x = 84 (row 1) to x = 222 (row 12).
 */
const seatPin = computed(() => {
  const raw = (props.seat || "6A").trim().toUpperCase();
  const rowNum = Math.max(1, Math.min(12, Number.parseInt(raw, 10) || 6));
  const col = raw.replace(/\d+/g, "").slice(0, 1) || "A";
  const x = Math.round(84 + ((rowNum - 1) / 11) * 138);
  // Port side (A, B, C) is above the aisle, starboard (D, E, F) below.
  const yMap: Record<string, number> =
    props.cabin === "business"
      ? { A: 67, B: 72, C: 72, D: 78, E: 83, F: 83 }
      : { A: 66, B: 69.5, C: 73, D: 77, E: 80.5, F: 84 };
  const y = yMap[col] ?? 66;
  // The stretch of cabin this seat's class occupies
  const zoneX = props.cabin === "business" ? 78 : 114;
  const zoneW = props.cabin === "business" ? 38 : 116;
  return { x, y, zoneX, zoneW };
});
</script>

<template>
  <!-- Architectural side-profile jetliner gliding over curved stratosphere horizon -->
  <svg
    v-if="mode === 'profile'"
    viewBox="0 0 340 94"
    fill="none"
    class="mv-art mv-art--profile"
    :class="`mv-art--${tone}`"
    aria-hidden="true"
  >
    <path
      d="M-10 86 Q170 46 350 86"
      stroke="currentColor"
      stroke-opacity="0.16"
      stroke-width="1"
    />
    <path
      d="M12 64 Q146 32 232 42"
      stroke="var(--app-color-aircraft-art-accent)"
      stroke-opacity="0.55"
      stroke-width="1.4"
      stroke-dasharray="3 4"
      stroke-linecap="round"
    />
    <circle cx="16" cy="63" r="2.5" fill="var(--app-color-aircraft-art-accent)" />

    <g transform="translate(112, 16) rotate(-4 100 30)">
      <path d="M34 28 L10 4 L25 4 L55 26 Z" fill="currentColor" fill-opacity="0.92" />
      <path d="M18 11 L26 11 L43 25 L35 25 Z" fill="var(--app-color-aircraft-art-accent)" />
      <path d="M22 33 L8 31 L14 35 L32 36 Z" fill="currentColor" fill-opacity="0.65" />
      <path
        d="M22 33 C22 28 32 26 48 26 L168 26 C185 26 198 31 204 37 C206 39 205 42 199 42 L48 42 C32 42 22 38 22 33 Z"
        fill="currentColor"
      />
      <path
        d="M178 29 L191 31 C194 32 196 34 196 35 L181 35 C179 35 177 33 178 29 Z"
        fill="var(--app-color-surface-inverse)"
        fill-opacity="0.72"
      />
      <path
        d="M64 33 L166 33"
        stroke="var(--app-color-surface-inverse)"
        stroke-opacity="0.45"
        stroke-width="2.2"
        stroke-dasharray="2.5 5.5"
        stroke-linecap="round"
      />
      <path d="M94 37 L132 37 L106 51 L86 51 Z" fill="var(--app-color-aircraft-art-accent)" fill-opacity="0.9" />
      <rect x="112" y="40" width="22" height="8" rx="4" fill="currentColor" fill-opacity="0.95" />
      <rect x="130" y="41.5" width="3.5" height="5" rx="1.5" fill="var(--app-color-surface-inverse)" fill-opacity="0.6" />
    </g>
  </svg>

  <!-- True-proportion horizontal top-down jetliner showing exact seat position in plane -->
  <svg
    v-else-if="mode === 'seat-locator'"
    viewBox="0 0 320 150"
    fill="none"
    class="mv-art mv-art--locator"
    :class="`mv-art--${tone}`"
    aria-hidden="true"
  >
    <!-- A plan view in true proportion, nose to the left. An airliner's wing is a long swept blade,
         each one nearly half the aircraft's length, so the wings run out past the top and bottom
         of the picture (the edges fade) and the fuselage, where the seat is, stays large.
         Drawn back to front: engines, wings, tailplane, then the fuselage over the joins. -->

    <!-- Engines: under the wing, about a third of the way out, ahead of its leading edge -->
    <rect x="124" y="29.5" width="23" height="9" rx="4.5" fill="var(--app-color-surface)" stroke="var(--app-color-border-strong)" stroke-width="1" />
    <rect x="124" y="111.5" width="23" height="9" rx="4.5" fill="var(--app-color-surface)" stroke="var(--app-color-border-strong)" stroke-width="1" />

    <!-- Wings: wide at the root, swept back about 27 degrees, a kink in the trailing edge -->
    <path
      d="M120 62 L176 -40 L192 -40 L188 30 L178 62 Z"
      fill="var(--app-color-surface-sunken)"
      stroke="var(--app-color-border-strong)"
      stroke-width="1"
      stroke-linejoin="round"
    />
    <path
      d="M120 88 L176 190 L192 190 L188 120 L178 88 Z"
      fill="var(--app-color-surface-sunken)"
      stroke="var(--app-color-border-strong)"
      stroke-width="1"
      stroke-linejoin="round"
    />

    <!-- Tailplane: the same shape, about a third the size -->
    <path
      d="M256 66.5 L282 30 C283.5 28.4 290 28.6 291 31 L280 70.5 Z"
      fill="var(--app-color-surface-sunken)"
      stroke="var(--app-color-border-strong)"
      stroke-width="1"
      stroke-linejoin="round"
    />
    <path
      d="M256 83.5 L282 120 C283.5 121.6 290 121.4 291 119 L280 79.5 Z"
      fill="var(--app-color-surface-sunken)"
      stroke="var(--app-color-border-strong)"
      stroke-width="1"
      stroke-linejoin="round"
    />

    <!-- Fuselage: rounded nose, long parallel cabin, tapering tail cone -->
    <path
      d="M24 75 C24 68 40 62 66 62 L232 62 C258 62 284 70 298 75 C284 80 258 88 232 88 L66 88 C40 88 24 82 24 75 Z"
      fill="var(--app-color-surface)"
      stroke="var(--app-color-border-strong)"
      stroke-width="1.25"
      stroke-linejoin="round"
    />

    <!-- The cabin zone this seat belongs to -->
    <rect :x="seatPin.zoneX" y="64.5" :width="seatPin.zoneW" height="21" rx="5" fill="var(--app-color-surface-sunken)" />

    <!-- Aisle -->
    <line x1="70" y1="75" x2="236" y2="75" stroke="var(--app-color-border-subtle)" stroke-width="1" />

    <!-- Cockpit windows: two short strokes wrapping the nose -->
    <path d="M37 70.5 C40 67.5 44.5 65.6 49.5 64.8" stroke="var(--app-color-text)" stroke-width="1.6" stroke-linecap="round" />
    <path d="M37 79.5 C40 82.5 44.5 84.4 49.5 85.2" stroke="var(--app-color-text)" stroke-width="1.6" stroke-linecap="round" />

    <!-- Fin, seen from above: a short ridge on the centre line -->
    <line x1="264" y1="75" x2="294" y2="75" stroke="var(--app-color-text)" stroke-width="2" stroke-linecap="round" />

    <!-- The selected seat -->
    <circle :cx="seatPin.x" :cy="seatPin.y" r="7.5" fill="var(--app-color-background-brand)" fill-opacity="0.16" />
    <circle
      :cx="seatPin.x"
      :cy="seatPin.y"
      r="4"
      fill="var(--app-color-background-brand)"
      stroke="var(--app-color-surface)"
      stroke-width="1.4"
    />
  </svg>

  <!-- Small aircraft mark: the same thin-line plan view, outline only -->
  <svg
    v-else-if="mode === 'mini-profile'"
    viewBox="0 0 120 34"
    fill="none"
    stroke="currentColor"
    stroke-width="1.2"
    stroke-linejoin="round"
    stroke-linecap="round"
    class="mv-art mv-art--mini"
    :class="`mv-art--${tone}`"
    aria-hidden="true"
  >
    <path d="M46 12.5 L62 -10 L70 -10 L68 4 L64 12.5" />
    <path d="M46 21.5 L62 44 L70 44 L68 30 L64 21.5" />
    <path d="M96 13.4 L107 7 L110 7.6 L104 14.8" />
    <path d="M96 20.6 L107 27 L110 26.4 L104 19.2" />
    <path d="M8 17 C8 14.5 14 12.5 24 12.5 L92 12.5 C102 12.5 110 15 114 17 C110 19 102 21.5 92 21.5 L24 21.5 C14 21.5 8 19.5 8 17 Z" />
  </svg>

  <!-- Route line: a straight hairline from origin to destination, the aircraft at its progress -->
  <svg
    v-else
    viewBox="0 0 160 36"
    fill="none"
    class="mv-art mv-art--arc"
    :class="`mv-art--${tone}`"
    aria-hidden="true"
  >
    <line x1="8" y1="18" x2="152" y2="18" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.25" />
    <line
      x1="8"
      y1="18"
      :x2="8 + 144 * Math.max(0.08, Math.min(1, progress))"
      y2="18"
      stroke="currentColor"
      stroke-width="1.25"
    />
    <circle cx="8" cy="18" r="2.5" fill="currentColor" />
    <circle
      cx="152"
      cy="18"
      r="2.5"
      stroke="currentColor"
      stroke-width="1.25"
      :fill="tone === 'dark' ? 'var(--app-color-surface-immersive)' : 'var(--app-color-surface)'"
    />
    <g :transform="`translate(${8 + 144 * Math.max(0.08, Math.min(0.94, progress)) - 9}, 9.500)`">
      <path
        d="M16 7.5 L10 7.5 L5.5 1 L3.5 1 L6 7.5 L1.5 7.5 L0 5.5 L-1 5.5 L0 8.5 L-1 11.5 L0 11.5 L1.5 9.5 L6 9.5 L3.5 16 L5.5 16 L10 9.5 L16 9.5 C17.2 9.5 18 9 18 8.5 C18 8 17.2 7.5 16 7.5 Z"
        fill="currentColor"
        :stroke="tone === 'dark' ? 'var(--app-color-surface-immersive)' : 'var(--app-color-surface)'"
        stroke-width="2"
        paint-order="stroke"
      />
    </g>
  </svg>
</template>

<style scoped>
.mv-art {
  display: block;
  pointer-events: none;
}
.mv-art--profile {
  width: 100%;
  height: auto;
}
.mv-art--locator {
  width: 100%;
  height: auto;
  -webkit-mask-image: linear-gradient(180deg, transparent, black 16%, black 84%, transparent);
  mask-image: linear-gradient(180deg, transparent, black 16%, black 84%, transparent);
}
.mv-art--mini {
  width: 92px;
  height: 26px;
}
.mv-art--arc {
  width: 100%;
  height: 32px;
}
.mv-art--dark {
  color: var(--app-color-text-inverse);
}
.mv-art--light {
  color: var(--app-color-text);
}
</style>
