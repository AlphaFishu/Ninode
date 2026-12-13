<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../app/context";
import type { ProductPack } from "../app/types";

defineOptions({ name: "StudioOsHomeIos" });

const studio = useStudioContext();
/** The product's own home-screen icon and short name, when it has them. */
const appIcon = computed(() => studio.pack.appIcon as ProductPack["appIcon"]);
const os = studio.os;
const showBadge = computed(() => os.isPermissionAllowed("notifications"));

/**
 * A few apps every iPhone has, so the screen reads as an iPhone: Wallet beside Settings and the
 * product's app, and four in the dock (owner, 2026-12-09: "this phone doesn't look like iOS design
 * at all"; a fuller page of stock apps was tried and crossed out: "we dont need these"). They are
 * scenery: only Settings and the product's app open. Each is a drawing of our own, not Apple's
 * artwork, so the same screen can ship in the public repo (owner: "i want it the same").
 */
interface StockApp {
  id: string;
  label: string;
  bg: string;
  art: string;
}
const GREEN = "linear-gradient(180deg, #6bf783 0%, #0bb82b 100%)";
const WHITE = "linear-gradient(180deg, #ffffff 0%, #eeeef2 100%)";
/** A top-to-bottom fill, so a shape has some body. Ids are unique on the page. */
const fade = (id: string, from: string, to: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const HOME_APPS: readonly StockApp[] = [
  {
    id: "wallet",
    label: "Wallet",
    bg: "linear-gradient(180deg, #2a2a2e 0%, #09090b 100%)",
    art:
      `<defs>${fade("icWalPocket", "#f4f4f7", "#d5d5dc")}</defs>` +
      '<rect x="11" y="14" width="38" height="14" rx="3.500" fill="#34a7ff"/><rect x="11" y="20" width="38" height="14" rx="3.500" fill="#ffcc00"/><rect x="11" y="26" width="38" height="14" rx="3.500" fill="#34c759"/><rect x="11" y="32" width="38" height="14" rx="3.500" fill="#ff5a4d"/>' +
      '<path d="M11 38h11a8 8 0 0 0 16 0h11v5.500a3.500 3.500 0 0 1-3.500 3.500h-31A3.500 3.500 0 0 1 11 43.500z" fill="url(#icWalPocket)"/>',
  },
];
const DOCK_APPS: readonly StockApp[] = [
  {
    id: "phone",
    label: "Phone",
    bg: GREEN,
    art:
      `<defs>${fade("icPhnGlyph", "#ffffff", "#dcffe2")}</defs>` +
      '<path transform="translate(11.500 11.500) scale(1.540)" d="M6.620 10.790c1.440 2.830 3.760 5.140 6.590 6.590l2.200-2.200c.270-.270.670-.360 1.020-.240 1.120.370 2.330.570 3.570.570.550 0 1 .450 1 1V20c0 .550-.450 1-1 1-9.390 0-17-7.610-17-17 0-.550.450-1 1-1h3.500c.550 0 1 .450 1 1 0 1.250.200 2.450.570 3.570.110.350.030.740-.250 1.020l-2.200 2.200z" fill="url(#icPhnGlyph)"/>',
  },
  {
    id: "browser",
    label: "Browser",
    bg: WHITE,
    art:
      `<defs>${fade("icBrwDial", "#35b3ff", "#0a66e4")}</defs>` +
      '<circle cx="30" cy="30" r="23" fill="url(#icBrwDial)"/><circle cx="30" cy="30" r="19.500" fill="none" stroke="#fff" stroke-width="2.200" stroke-dasharray="0.900 4.200" opacity=".85"/>' +
      '<path d="M42 18 27 27l6 6z" fill="#ff3b30"/><path d="M18 42 33 33l-6-6z" fill="#fff"/>',
  },
  {
    id: "messages",
    label: "Messages",
    bg: GREEN,
    art:
      `<defs>${fade("icMsgGlyph", "#ffffff", "#dcffe2")}</defs>` +
      '<path d="M30 14c-10.500 0-19 6.900-19 15.400 0 4.900 2.800 9.200 7.200 12-.300 2-1.300 3.900-2.900 5.300 3.100-.200 5.900-1.300 8.100-3 2 .700 4.200 1.100 6.600 1.100 10.500 0 19-6.900 19-15.400S40.500 14 30 14z" fill="url(#icMsgGlyph)"/>',
  },
  {
    id: "music",
    label: "Music",
    bg: "linear-gradient(180deg, #ff6b81 0%, #f91f38 100%)",
    art:
      `<defs>${fade("icMusGlyph", "#ffffff", "#ffe1e5")}</defs>` +
      '<path transform="translate(10 11) scale(1.600)" d="M12 3v10.550c-.590-.340-1.270-.550-2-.550-2.210 0-4 1.790-4 4s1.790 4 4 4 4-1.790 4-4V7h4V3h-6z" fill="url(#icMusGlyph)"/>',
  },
];
</script>

<template>
  <!-- An iPhone's first page: Wallet, Settings and the product's app; Search and the dock below -->
  <div class="ios-home">
    <div class="ios-grid">
      <span v-for="a in HOME_APPS" :key="a.id" class="ios-app-tile" aria-hidden="true">
        <span class="ios-squircle ios-squircle--lit" :style="{ background: a.bg }">
          <!-- eslint-disable-next-line vue/no-v-html -- our own drawings, written above -->
          <svg viewBox="0 0 60 60" v-html="a.art" />
        </span>
        <span class="ios-app-label">{{ a.label }}</span>
      </span>

      <!-- Native iOS Settings App Icon (proportional 24-tooth metallic gear) -->
      <button
        type="button"
        class="ios-app-tile"
        aria-label="Open Settings"
        @click="os.openOsSettings('root')"
      >
        <span class="ios-squircle ios-squircle--lit ios-squircle--settings" aria-hidden="true">
          <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
            <defs>
              <linearGradient id="iosSetGear" x1="30" y1="6" x2="30" y2="54" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#484b53" />
                <stop offset="100%" stop-color="#1e2026" />
              </linearGradient>
              <linearGradient id="iosSetMetal" x1="30" y1="12" x2="30" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#f1f2f6" />
                <stop offset="55%" stop-color="#c4c7cf" />
                <stop offset="100%" stop-color="#8d919b" />
              </linearGradient>
            </defs>
            <!-- Outer subtle machined recessed circle -->
            <circle cx="30" cy="30" r="24.8" fill="none" stroke="rgb(0 0 0 / 12%)" stroke-width="1" />
            <!-- Continuous 24-tooth gunmetal gear -->
            <path
              d="M49.60,30.41L53.16,31.34L53.00,33.03L49.33,33.27L48.82,35.47L52.03,37.28L51.43,38.88L47.82,38.16L46.77,40.15L49.39,42.74L48.41,44.12L45.10,42.49L43.57,44.15L45.43,47.32L44.12,48.41L41.35,45.98L39.44,47.18L40.42,50.73L38.88,51.43L36.83,48.37L34.68,49.03L34.70,52.72L33.03,53.00L31.84,49.51L29.59,49.60L28.66,53.16L26.97,53.00L26.73,49.33L24.53,48.82L22.72,52.03L21.12,51.43L21.84,47.82L19.85,46.77L17.26,49.39L15.88,48.41L17.51,45.10L15.85,43.57L12.68,45.43L11.59,44.12L14.02,41.35L12.82,39.44L9.27,40.42L8.57,38.88L11.63,36.83L10.97,34.68L7.28,34.70L7.00,33.03L10.49,31.84L10.40,29.59L6.84,28.66L7.00,26.97L10.67,26.73L11.18,24.53L7.97,22.72L8.57,21.12L12.18,21.84L13.23,19.85L10.61,17.26L11.59,15.88L14.90,17.51L16.43,15.85L14.57,12.68L15.88,11.59L18.65,14.02L20.56,12.82L19.58,9.27L21.12,8.57L23.17,11.63L25.32,10.97L25.30,7.28L26.97,7.00L28.16,10.49L30.41,10.40L31.34,6.84L33.03,7.00L33.27,10.67L35.47,11.18L37.28,7.97L38.88,8.57L38.16,12.18L40.15,13.23L42.74,10.61L44.12,11.59L42.49,14.90L44.15,16.43L47.32,14.57L48.41,15.88L45.98,18.65L47.18,20.56L50.73,19.58L51.43,21.12L48.37,23.17L49.03,25.32L52.72,25.30L53.00,26.97L49.51,28.16Z"
              fill="url(#iosSetGear)"
            />
            <!-- Inner brushed metallic track -->
            <circle cx="30" cy="30" r="15.8" fill="url(#iosSetMetal)" />
            <!-- Dark mechanical recess -->
            <circle cx="30" cy="30" r="12.6" fill="#272a30" />
            <!-- 6 symmetric radial spokes -->
            <g stroke="url(#iosSetMetal)" stroke-width="2.7" stroke-linecap="round">
              <line x1="30" y1="16.2" x2="30" y2="43.8" />
              <line x1="18.05" y1="23.1" x2="41.95" y2="36.9" />
              <line x1="41.95" y1="23.1" x2="18.05" y2="36.9" />
            </g>
            <!-- Center metallic collar & axle hub -->
            <circle cx="30" cy="30" r="6.6" fill="url(#iosSetMetal)" stroke="#272a30" stroke-width="0.9" />
            <circle cx="30" cy="30" r="3.6" fill="#23262c" />
          </svg>
        </span>
        <span class="ios-app-label">Settings</span>
      </button>

      <!-- Active Placeholder Product App Icon -->
      <button
        type="button"
        class="ios-app-tile"
        :aria-label="`Open ${studio.pack.name}`"
        @click="os.openApp()"
      >
        <span
          class="ios-squircle ios-squircle--app"
        >
          <span v-if="!appIcon" class="ios-squircle-gloss" aria-hidden="true" />
          <img v-if="appIcon" class="ios-app-image" :src="appIcon.image" alt="" />
          <span v-else class="ios-app-mark">{{ studio.pack.name.slice(0, 1) }}</span>
        </span>
        <span v-if="showBadge" class="ios-badge" aria-label="1 notification">1</span>
        <span class="ios-app-label">{{ appIcon?.label ?? studio.pack.name }}</span>
      </button>
    </div>

    <div class="ios-home-spacer" />

    <!-- Search sits where the page dots used to, above the dock -->
    <div class="ios-search" aria-hidden="true">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <circle cx="10.500" cy="10.500" r="7" />
        <path d="M16 16l5.500 5.500" />
      </svg>
      Search
    </div>
    <div class="ios-dock" aria-hidden="true">
      <span v-for="a in DOCK_APPS" :key="a.id" class="ios-squircle ios-squircle--lit" :style="{ background: a.bg }">
        <!-- eslint-disable-next-line vue/no-v-html -- our own drawings, written above -->
        <svg viewBox="0 0 60 60" v-html="a.art" />
      </span>
    </div>
  </div>
</template>

<style scoped>
/* Sizes are an iPhone's own, in points: 60 icons, four across, 12 labels, a dock 13 in from the edges. */
.ios-home {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding-top: 78px;
  color: #ffffff;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif;
  user-select: none;
  background:
    radial-gradient(120% 55% at 50% 112%, #ffb27a 0%, transparent 62%),
    radial-gradient(85% 48% at -8% 74%, #d86bd0 0%, transparent 64%),
    radial-gradient(95% 52% at 108% 46%, #4f9bff 0%, transparent 66%),
    linear-gradient(180deg, #0b2a7a 0%, #2c62d6 44%, #8a5bd6 100%);
}
.ios-grid {
  display: grid;
  grid-template-columns: repeat(4, 60px);
  justify-content: space-between;
  gap: 21px 0;
  padding: 0 27px;
}
.ios-app-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  width: 60px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #ffffff;
}
button.ios-app-tile {
  position: relative;
  cursor: pointer;
  transition: transform 130ms ease;
}
button.ios-app-tile:active {
  transform: scale(0.94);
}
.ios-squircle {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 60px;
  height: 60px;
  /* Inner highlights follow this radius; the mask gives the true outline: Apple's continuous corner,
     radius 25.6% of the side with 60% smoothing (measured from Apple's
     current icon art), not a plain circular corner. */
  border-radius: 15.4px;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath d='M59.04 0c14.337 0 21.506 0 26.982 2.79a25.6 25.6 0 0 1 11.188 11.188c2.79 5.476 2.79 12.645 2.79 26.982L100 59.04c0 14.337 0 21.506 -2.79 26.982a25.6 25.6 0 0 1 -11.188 11.188c-5.476 2.79 -12.645 2.79 -26.982 2.79L40.96 100c-14.337 0 -21.506 0 -26.982 -2.79a25.6 25.6 0 0 1 -11.188 -11.188c-2.79 -5.476 -2.79 -12.645 -2.79 -26.982L0 40.96c0 -14.337 0 -21.506 2.79 -26.982a25.6 25.6 0 0 1 11.188 -11.188c5.476 -2.79 12.645 -2.79 26.982 -2.79Z'/%3E%3C/svg%3E") center / 100% 100% no-repeat;
}
.ios-squircle > svg {
  width: 100%;
  height: 100%;
  border-radius: inherit;
}
/* Depth: a lit top edge, a faint sheen, and a darker foot, so a tile reads as an object and not a flat sticker. */
.ios-squircle--lit::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(180deg, rgb(255 255 255 / 14%) 0%, transparent 40%);
  box-shadow:
    inset 0 0 0 0.5px rgb(255 255 255 / 30%),
    inset 0 1px 0 rgb(255 255 255 / 42%),
    inset 0 -1px 0 rgb(0 0 0 / 12%);
  pointer-events: none;
}
.ios-squircle--settings {
  background: linear-gradient(180deg, #eff0f3 0%, #c8cbd2 54%, #9599a3 100%);
  overflow: hidden;
}
.ios-squircle--app {
  background: linear-gradient(155deg, #14b8a6 0%, #0f766e 56%, #064e3b 100%);
}
.ios-app-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
}
.ios-squircle-gloss {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(180deg, rgb(255 255 255 / 22%) 0%, transparent 46%);
  pointer-events: none;
}
.ios-app-mark {
  position: relative;
  font-size: 27px;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #ffffff;
}
.ios-badge {
  position: absolute;
  top: -7px;
  right: -7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 999px;
  background: #ff3b30;
  color: #ffffff;
  font-size: 13px;
  font-weight: 500;
}
/* A label is wider than its icon and centred under it; a long name is cut, as on the phone. */
.ios-app-label {
  width: 82px;
  overflow: hidden;
  font-size: 12px;
  font-weight: 400;
  line-height: 15px;
  text-align: center;
  text-overflow: ellipsis;
  text-shadow: 0 0 6px rgb(0 0 0 / 28%);
  white-space: nowrap;
}
.ios-home-spacer {
  flex: 1;
}
.ios-search,
.ios-dock {
  background: rgb(255 255 255 / 20%);
  backdrop-filter: blur(28px) saturate(130%);
}
.ios-search {
  display: flex;
  align-items: center;
  gap: 4px;
  align-self: center;
  height: 30px;
  margin-bottom: 13px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 500;
}
.ios-dock {
  display: flex;
  justify-content: space-between;
  margin: 0 13px 13px;
  padding: 17px 14px;
  border-radius: 37px;
}
</style>
