<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../app/context";
import OsIcon from "./OsIcon.vue";
import { ANDROID_STATUS_BAR_HEIGHT } from "./osMeta";

defineOptions({ name: "StudioOsStatusBar" });

const props = withDefaults(defineProps<{ light?: boolean }>(), { light: false });
const studio = useStudioContext();

const os = studio.os;
const isIos = computed(() => os.platform.value === "ios");
/** iPhone SE: a home button, no island; signal on the left, the time in the middle, battery right. */
const homeButton = computed(() => isIos.value && Boolean(studio.device.value.homeButton));
const env = computed(() => os.environment.value);
const showIosReturnPill = computed(
  () => isIos.value && os.surface.value === "settings" && os.returnedFromApp.value,
);
// The OS privacy indicator: a green dot while the app in front is using the camera.
const showCameraDot = computed(() => os.cameraInUse.value && os.surface.value === "app");
const level = computed(() => Math.min(1, Math.max(0.08, env.value.batteryPercent / 100)));
const low = computed(() => env.value.batteryPercent <= 20);

type Box = readonly [number, number];

/* iPhone, measured on the iOS 26.3 simulator (iPhone 17 Pro 402pt, 17 Pro Max 440pt), 2026-12-10.
   The island is 126 x 37 with its top 48pt above the end of the safe area (14 on Pro phones, 11 on
   iPhone 15 / 16). The time is centred between 10pt in from the left edge and the island, the
   icons between the island and 10pt in from the right edge, all on the island's middle line. The
   Pro Max draws the icons about 12% larger and the time 6% larger. */
const IOS = { time: 17, cell: [19.3, 12.3], wifi: [17, 12.3], battery: [27.3, 13], gap: 7.3 } as const;
const IOS_MAX = { time: 18, cell: [21.7, 13.7], wifi: [19.3, 14], battery: [31, 14.3], gap: 7.4 } as const;
/* iPhone SE (3rd generation), measured on the same simulator: a 20pt bar on a square screen, the
   signal 6.5pt from the left edge, the battery 5.5pt from the right, the time centred, 12.75pt. */
const SE = { cell: [16.5, 10.5], wifi: [15.5, 11], battery: [24, 11.5] } as const;
/* iPhone 17e, measured on the same simulator: a notch, not an island. The time and the icons are
   centred in the space each side of the notch, their middle line 24.6pt down. The notch outline
   comes from the simulator's own screen mask for the 17e. */
const NOTCH = { time: 16, cell: [17, 11.3], wifi: [16.7, 12], battery: [25, 12], gap: 5.4 } as const;
const NOTCH_PATH =
  "M0 0C1.05 0 2.15 0 3.34 0.18C4.49 0.39 5.49 0.83 6.26 1.58C7.03 2.34 7.49 3.32 7.73 4.47C7.98 5.65 7.96 6.75 7.99 7.8C8.07 10.17 8.1 12.38 8.49 14.83C8.87 17.19 9.54 19.34 10.6 21.43C11.89 23.94 13.71 26.24 15.91 28.14C18.17 30.08 20.71 31.52 23.46 32.4C27.97 33.86 32.45 33.67 37.2 33.67L140.56 33.67C145.31 33.67 149.79 33.86 154.3 32.4C157.05 31.52 159.6 30.08 161.85 28.14C164.05 26.24 165.87 23.94 167.16 21.43C168.22 19.34 168.89 17.19 169.27 14.83C169.66 12.38 169.69 10.17 169.77 7.8C169.8 6.75 169.78 5.65 170.03 4.47C170.27 3.32 170.73 2.34 171.5 1.58C172.27 0.83 173.27 0.39 174.42 0.18C175.61 0 176.71 0 177.76 0Z";
const notch = computed(() => isIos.value && studio.device.value.id === "iphone-17e");
const ios = computed(() => (notch.value ? NOTCH : studio.device.value.w >= 430 ? IOS_MAX : IOS));
const safeTop = computed(() => studio.device.value.safeTop ?? studio.designSystem.device.safeTop);
const islandTop = computed(() => Math.max(0, safeTop.value - 48));

/* Android, each phone measured from its own screenshots at 1:1 pixels (GSMArena reviews); the
   Pixel bar height and camera hole come from Google's Pixel 9 device files
   (status_bar_height_portrait 66dp, config_mainBuiltInDisplayCutout). `line` is the middle line of
   the time and icons; `gaps` are Wi-Fi to signal, signal to the next icon, battery to percent.
   Pixel: battery then percent. Galaxy: percent then battery. */
interface AndroidBar {
  inset: number;
  line: number;
  height: number;
  hole: number;
  holeY: number;
  font: number;
  wifi: Box;
  cell: Box;
  battery: Box;
  gaps: readonly [number, number, number];
  galaxy?: boolean;
}
const ANDROID: Record<string, AndroidBar> = {
  "pixel-9": { inset: 36, line: 27.4, height: ANDROID_STATUS_BAR_HEIGHT["pixel-9"]!, hole: 32, holeY: 33, font: 14, wifi: [14.1, 11.8], cell: [11.8, 11.8], battery: [7.8, 13], gaps: [1.9, 7.6, 4.9] },
  "pixel-9-pro-xl": { inset: 32, line: 27, height: ANDROID_STATUS_BAR_HEIGHT["pixel-9-pro-xl"]!, hole: 31.3, holeY: 33.2, font: 14, wifi: [15, 12.3], cell: [12.4, 12], battery: [7.8, 13], gaps: [1.3, 7.3, 4.6] },
  // Pixel 10 family: camera hole from Google's emulator overlays (config_mainBuiltInDisplayCutout:
  // 84 px at 420 dpi = 32 across, centre 33 down; Pro 98 px at 480 = 32.7, 34; Pro XL 94 px = 31.3,
  // 33.2). shortcut: time and icons reuse the Pixel 9 rows until a Pixel 10 screenshot is measured.
  "pixel-10": { inset: 36, line: 27.4, height: ANDROID_STATUS_BAR_HEIGHT["pixel-10"]!, hole: 32, holeY: 33, font: 14, wifi: [14.1, 11.8], cell: [11.8, 11.8], battery: [7.8, 13], gaps: [1.9, 7.6, 4.9] },
  "pixel-10-pro": { inset: 34, line: 27.4, height: ANDROID_STATUS_BAR_HEIGHT["pixel-10-pro"]!, hole: 32.7, holeY: 34, font: 14, wifi: [14.1, 11.8], cell: [11.8, 11.8], battery: [7.8, 13], gaps: [1.9, 7.6, 4.9] },
  "pixel-10-pro-xl": { inset: 32, line: 27, height: ANDROID_STATUS_BAR_HEIGHT["pixel-10-pro-xl"]!, hole: 31.3, holeY: 33.2, font: 14, wifi: [15, 12.3], cell: [12.4, 12], battery: [7.8, 13], gaps: [1.3, 7.3, 4.6] },
  // shortcut: Samsung publishes no camera-hole size; 11 kept, centred on the measured icon line.
  "galaxy-s24": { inset: 22.6, line: 18.7, height: ANDROID_STATUS_BAR_HEIGHT["galaxy-s24"]!, hole: 11, holeY: 18.7, font: 13.3, wifi: [14, 10.7], cell: [8.5, 9.5], battery: [7, 10.5], gaps: [3.3, 8.3, 3], galaxy: true },
  "galaxy-s24-ultra": { inset: 14.3, line: 19.5, height: ANDROID_STATUS_BAR_HEIGHT["galaxy-s24-ultra"]!, hole: 11, holeY: 19.5, font: 15.5, wifi: [14.3, 12], cell: [10, 11.2], battery: [8, 11.5], gaps: [4, 6.3, 3.2], galaxy: true },
};
const android = computed(() => ANDROID[studio.device.value.id] ?? ANDROID["pixel-9"]!);

const barStyle = computed(() => {
  if (homeButton.value) return {};
  if (notch.value) return { height: `${24.6 * 2}px`, fontSize: `${NOTCH.time}px` };
  if (isIos.value) {
    return {
      paddingTop: `${islandTop.value}px`,
      height: `${islandTop.value + 37}px`,
      fontSize: `${ios.value.time}px`,
    };
  }
  const a = android.value;
  return {
    height: `${a.height}px`,
    gridTemplateRows: `${a.line * 2}px`,
    padding: `0 ${a.inset}px`,
    fontSize: `${a.font}px`,
  };
});
const holeStyle = computed(() => {
  const a = android.value;
  return { width: `${a.hole}px`, height: `${a.hole}px`, top: `${a.holeY - a.hole / 2}px` };
});
const size = (box: Box) => ({ width: `${box[0]}px`, height: `${box[1]}px` });

/** The iOS Wi-Fi fan: a wedge and two bands, each a 90-degree slice from one point at the bottom. */
function fan(r0: number, r1: number) {
  const a = Math.PI / 4;
  const cx = 8.5;
  const cy = 11.85;
  const pt = (r: number, side: number) =>
    `${(cx + side * r * Math.sin(a)).toFixed(2)} ${(cy - r * Math.cos(a)).toFixed(2)}`;
  return r0 === 0
    ? `M${cx} ${cy}L${pt(r1, -1)}A${r1} ${r1} 0 0 1 ${pt(r1, 1)}Z`
    : `M${pt(r0, -1)}L${pt(r1, -1)}A${r1} ${r1} 0 0 1 ${pt(r1, 1)}L${pt(r0, 1)}A${r0} ${r0} 0 0 0 ${pt(r0, -1)}Z`;
}
const IOS_WIFI = [fan(0, 3.1), fan(5.3, 7.4), fan(9.6, 11.45)];
</script>

<template>
  <div
    class="os-status"
    :class="[
      isIos ? (homeButton ? 'os-status--ios os-status--home' : 'os-status--ios') : 'os-status--android',
      { 'os-status--notch': notch },
      { 'os-status--light': props.light },
    ]"
    :style="barStyle"
  >
    <!-- LEFT: the time -->
    <div class="os-status-left">
      <button
        v-if="showIosReturnPill"
        type="button"
        class="os-return-pill"
        @click="os.openApp()"
      >
        <OsIcon name="ios-return-tri" :size="9" />
        <span>{{ studio.pack.name }}</span>
      </button>
      <template v-else-if="homeButton">
        <OsIcon v-if="env.airplaneMode" name="ios-airplane" :size="13" />
        <template v-else>
          <svg v-if="env.cellular" :style="size(SE.cell)" viewBox="0 0 19.3 12.3" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">
            <rect x="0" y="7.8" width="3.4" height="4.5" rx="1.1" />
            <rect x="5.3" y="5.4" width="3.4" height="6.9" rx="1.1" />
            <rect x="10.6" y="2.8" width="3.4" height="9.5" rx="1.1" />
            <rect x="15.9" y="0" width="3.4" height="12.3" rx="1.1" />
          </svg>
          <svg v-if="env.wifi" :style="size(SE.wifi)" viewBox="0 0 17 12.3" preserveAspectRatio="none" aria-hidden="true">
            <path v-for="d in IOS_WIFI" :key="d" :d="d" fill="currentColor" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round" />
          </svg>
        </template>
      </template>
      <span v-else class="os-time">{{ os.clockText.value }}</span>

      <OsIcon
        v-if="isIos && env.doNotDisturb && !showIosReturnPill"
        name="ios-moon"
        :size="12"
      />
      <OsIcon
        v-if="!isIos && env.doNotDisturb"
        name="md-dnd"
        :size="12"
      />
    </div>

    <!-- CENTRE: the island, the SE's time, or Android's camera hole -->
    <div class="os-cutout" aria-hidden="true">
      <span v-if="homeButton" class="os-time">{{ os.clockText.value }}</span>
      <svg v-else-if="notch" class="os-notch" width="177.76" height="33.67" viewBox="0 0 177.76 33.67">
        <path :d="NOTCH_PATH" fill="#000" />
      </svg>
      <span v-else-if="isIos" class="os-dynamic-island">
        <span v-if="showCameraDot" class="os-privacy-dot" role="img" aria-label="Camera in use" />
        <span class="os-island-lens" />
      </span>
      <span v-else class="os-punch-hole" :style="holeStyle" />
    </div>

    <!-- iPhone SE: its own small glyphs -->
    <div v-if="homeButton" class="os-status-right os-status-right--ios">
      <svg :style="size(SE.battery)" viewBox="0 0 27.3 13" preserveAspectRatio="none" :aria-label="`Battery ${env.batteryPercent}%`">
        <rect x="0.5" y="0.5" width="24.25" height="12" rx="4" fill="none" stroke="currentColor" stroke-opacity="0.4" />
        <rect x="2.1" y="2.1" :width="(21.05 * level).toFixed(2)" height="8.8" rx="2.5" :fill="low ? '#ff3b30' : 'currentColor'" />
        <path d="M25.9 4.85v3.3a1.65 1.65 0 0 0 0-3.3z" fill="currentColor" fill-opacity="0.4" />
      </svg>
    </div>

    <!-- iPhone with an island -->
    <div v-else-if="isIos" class="os-status-right os-status-right--ios" :style="{ gap: `${ios.gap}px` }">
      <OsIcon v-if="env.airplaneMode" name="ios-airplane" :size="ios.cell[1] + 3" />
      <template v-else>
        <svg v-if="env.cellular" :style="size(ios.cell)" viewBox="0 0 19.3 12.3" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">
          <rect x="0" y="7.8" width="3.4" height="4.5" rx="1.1" />
          <rect x="5.3" y="5.4" width="3.4" height="6.9" rx="1.1" />
          <rect x="10.6" y="2.8" width="3.4" height="9.5" rx="1.1" />
          <rect x="15.9" y="0" width="3.4" height="12.3" rx="1.1" />
        </svg>
        <svg v-if="env.wifi" :style="size(ios.wifi)" viewBox="0 0 17 12.3" preserveAspectRatio="none" aria-hidden="true">
          <path v-for="d in IOS_WIFI" :key="d" :d="d" fill="currentColor" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round" />
        </svg>
      </template>
      <svg :style="size(ios.battery)" viewBox="0 0 27.3 13" preserveAspectRatio="none" :aria-label="`Battery ${env.batteryPercent}%`">
        <rect x="0.5" y="0.5" width="24.25" height="12" rx="4" fill="none" stroke="currentColor" stroke-opacity="0.4" />
        <rect x="2.1" y="2.1" :width="(21.05 * level).toFixed(2)" height="8.8" rx="2.5" :fill="low ? '#ff3b30' : 'currentColor'" />
        <path d="M25.9 4.85v3.3a1.65 1.65 0 0 0 0-3.3z" fill="currentColor" fill-opacity="0.4" />
      </svg>
    </div>

    <!-- Android: Pixel or Galaxy, each to its own measurements -->
    <div v-else class="os-status-right os-status-right--android">
      <OsIcon v-if="env.airplaneMode" name="md-airplane" :size="android.cell[1] + 2" :style="{ marginRight: `${android.gaps[1]}px` }" />
      <template v-else>
        <template v-if="env.wifi">
          <!-- Galaxy: arcs; Pixel: a solid wedge -->
          <svg v-if="android.galaxy" :style="size(android.wifi)" viewBox="0 0 17 12.3" preserveAspectRatio="none" aria-hidden="true">
            <path v-for="d in IOS_WIFI" :key="d" :d="d" fill="currentColor" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round" />
          </svg>
          <svg v-else :style="size(android.wifi)" viewBox="0.36 3 23.28 18.5" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">
            <path d="M12.01 21.49L23.64 7c-.45-.34-4.93-4-11.64-4C5.28 3 .81 6.66.36 7l11.63 14.49.01.01z" />
          </svg>
        </template>
        <span v-if="env.cellular" class="os-android-cell" :style="{ marginLeft: env.wifi ? `${android.gaps[0]}px` : '0' }">
          <!-- No network-type label while on Wi-Fi, as on the phones -->
          <span v-if="!env.wifi" class="os-net-text">5G</span>
          <svg v-if="android.galaxy" :style="size(android.cell)" viewBox="0 0 10 11.2" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">
            <rect x="0" y="8" width="1.6" height="3.2" rx="0.5" />
            <rect x="2.8" y="5.4" width="1.6" height="5.8" rx="0.5" />
            <rect x="5.6" y="2.7" width="1.6" height="8.5" rx="0.5" />
            <rect x="8.4" y="0" width="1.6" height="11.2" rx="0.5" />
          </svg>
          <svg v-else :style="size(android.cell)" viewBox="2 2 20 20" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">
            <path d="M2 22h20V2L2 22z" />
          </svg>
        </span>
      </template>

      <span
        class="os-android-bat"
        :class="{ 'os-android-bat--galaxy': android.galaxy }"
        :style="{ marginLeft: `${android.gaps[1]}px`, gap: `${android.gaps[2]}px` }"
        :aria-label="`Battery ${env.batteryPercent}%`"
      >
        <svg :style="size(android.battery)" viewBox="0 0 7.8 13" preserveAspectRatio="none">
          <rect x="2.4" y="0" width="3" height="1.6" rx="0.5" fill="currentColor" fill-opacity="0.55" />
          <rect x="0" y="1.2" width="7.8" height="11.8" rx="1.4" fill="currentColor" fill-opacity="0.3" />
          <rect
            x="0"
            :y="(13 - 11.8 * level).toFixed(2)"
            width="7.8"
            :height="(11.8 * level).toFixed(2)"
            rx="1.4"
            :fill="low ? '#dc2626' : 'currentColor'"
          />
        </svg>
        <span class="os-bat-pct">{{ env.batteryPercent }}%</span>
      </span>
      <span v-if="showCameraDot" class="os-privacy-dot" role="img" aria-label="Camera in use" />
    </div>
  </div>
</template>

<style scoped>
.os-status {
  position: relative;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  color: #111827;
  user-select: none;
}
/* Island iPhones: height and top come from the phone's safe area (see the script). The 10pt side
   padding makes each side's centre land where iOS puts the time and the icons. */
.os-status--ios {
  grid-template-columns: 1fr 126px 1fr;
  padding-right: 10px;
  padding-left: 10px;
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif;
  font-weight: 600;
}
/* Android: the row is twice the measured middle line, so the time and icons sit on it; the bar
   itself is as tall as the phone's real status bar. */
.os-status--android {
  align-content: start;
  box-sizing: border-box;
  /* Android's own faces are not on a Mac; Helvetica Neue has their letter widths and cap height. */
  font-family: "Google Sans Text", "Google Sans", "Roboto", "Helvetica Neue", Arial, sans-serif;
  font-weight: 500;
}
.os-status--light {
  color: #ffffff;
}
/* iPhone 17e: each side is the whole space beside the notch. */
.os-status--notch {
  grid-template-columns: 1fr 177.76px 1fr;
  padding-right: 0;
  padding-left: 0;
}
.os-notch {
  position: absolute;
  top: 0;
  left: 50%;
  display: block;
  margin-left: -88.88px;
}
.os-status--ios .os-status-left,
.os-status--ios .os-status-right {
  justify-content: center;
}
/* iPhone SE: a 20pt bar on a square screen, the time in the middle (no island). */
.os-status--home {
  grid-template-columns: 1fr auto 1fr;
  height: 20px;
  padding: 0 5.5px 0 6.5px;
  font-size: 12.75px;
}
.os-status--home .os-status-left {
  gap: 4.5px;
}
.os-status--home .os-status-left {
  justify-content: flex-start;
}
.os-status--home .os-status-right {
  justify-content: flex-end;
}
.os-status-left {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.os-time {
  line-height: 1;
}
.os-status--ios .os-time {
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}
.os-return-pill {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2.5px 9px 2.5px 7px;
  border: 0;
  border-radius: 999px;
  background: #007aff;
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.os-return-pill:active {
  background: #0062cc;
}
.os-cutout {
  display: flex;
  justify-content: center;
  align-items: center;
}
.os-dynamic-island {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  width: 126px;
  height: 37px;
  padding-right: 8px;
  border-radius: 999px;
  background: #07080b;
  box-shadow: inset 0 0 0 0.5px rgb(255 255 255 / 7%);
}
/* Camera in use: iOS shows it inside the island beside the lens, Android at the far right. */
.os-privacy-dot {
  flex: none;
  width: 6px;
  height: 6px;
  margin-right: 7px;
  border-radius: 50%;
  background: #30d158;
}
.os-status-right--android .os-privacy-dot {
  margin: 0 0 0 4px;
}
.os-island-lens {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #2a4365 0%, #0f172a 55%, #020408 100%);
  box-shadow: inset 0 0 0 1px rgb(148 163 184 / 15%);
}
/* The camera hole: the phone paints the whole cutout black (Pixel: about 32dp), with the lens a
   slightly lifted black ring in the middle and one small sharp glint. Hard stops stay crisp. */
.os-punch-hole {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  border-radius: 50%;
  background:
    radial-gradient(circle at calc(50% - 1.4px) calc(50% - 1.6px), rgb(150 170 255 / 70%) 0 0.5px, transparent 1px),
    radial-gradient(circle at calc(50% + 1.2px) calc(50% + 1.3px), rgb(110 90 200 / 35%) 0 0.4px, transparent 0.9px),
    radial-gradient(circle, #0b0f1a 0 2.3px, #000 2.6px 3px, #101218 3.3px 3.7px, #000 4px);
}
.os-status-right {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
}
.os-status-right svg {
  flex: none;
  display: block;
}
.os-android-cell {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
.os-net-text {
  font-size: 0.7em;
  font-weight: 700;
  line-height: 1;
}
.os-android-bat {
  display: inline-flex;
  align-items: center;
}
/* Galaxy puts the percent before the battery. */
.os-android-bat--galaxy {
  flex-direction: row-reverse;
}
.os-bat-pct {
  line-height: 1;
}
</style>
