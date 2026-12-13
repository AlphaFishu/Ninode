<script setup lang="ts">
// The Meridian Air logo: an aircraft tail fin drawn as two swept lines, the front one curving
// into the base like a fin's root. With `lockup` the name runs beside it in light, upright drawn
// capitals: a low-vertex M and an A drawn as a fin (one slanted line, one upright), sitting on the
// fin's base line. The name is drawn, not typed, so it is the same on every phone.
// Owner picked this as W2Nf on the logo sheets, 2026-12-10: fin lines 14, room +12, lean +24;
// name weight 14, letter spacing 26, fin-to-name gap 0.34, A 76 wide and 8 closer to the I.
defineOptions({ name: "MeridianLogo" });

// `size` is the full height of the fin in px; the capitals are 0.69 of it.
const props = withDefaults(defineProps<{ size?: number; lockup?: boolean }>(), { size: 24, lockup: false });

// Ink boxes, round caps included: the fin alone, or the fin and the name.
const FIN = [11.4, -45, 230.9, 145] as const;
const ALL = [11.4, -45, 1137.5, 145] as const;
</script>

<template>
  <span class="mv-logo" role="img" aria-label="Meridian Air">
    <svg
      :height="props.size"
      :width="(props.size * (props.lockup ? ALL : FIN)[2]) / 145"
      :viewBox="(props.lockup ? ALL : FIN).join(' ')"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="14"
      aria-hidden="true"
    >
      <g transform="translate(0 -45) scale(1.78) translate(0 -9) matrix(1 0 -0.29412 1 26.65 0)">
        <path d="M80 16L49 70Q38 83.6 9 83.6M104.2 16L82.2 83.6" />
      </g>
      <g v-if="props.lockup" transform="translate(276.91 0)">
        <path d="M7 93V7L56 60L105 7V93" />
        <path transform="translate(160 0)" d="M64 7H7V93H64M7 50H57" />
        <path transform="translate(276 0)" d="M7 93V7H40A21.5 21.5 0 0 1 40 50H7M42 50L71 93" />
        <path transform="translate(402 0)" d="M7 7V93" />
        <path transform="translate(464 0)" d="M7 7V93H44C66.6 93 85 73.7 85 50C85 26.3 66.6 7 44 7Z" />
        <path transform="translate(604 0)" d="M7 7V93" />
        <path transform="translate(658 0)" d="M7 93L69 7V93" />
        <path transform="translate(782 0)" d="M7 93V7L83 93V7" />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.mv-logo {
  display: inline-flex;
  align-items: flex-end;
  color: inherit;
}
.mv-logo svg {
  flex: none;
  display: block;
}
</style>
