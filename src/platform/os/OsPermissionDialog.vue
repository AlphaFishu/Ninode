<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../app/context";
// Map pictures made in the owner's Gemini (2026-12-11), flat and crisp; the dot, circle and pin are
// drawn on top so they follow the Precise choice.
import iosMapUrl from "./assets/location-map-ios.webp";
import precisePictureUrl from "./assets/location-precise-android.webp";
import approximatePictureUrl from "./assets/location-approximate-android.webp";

defineOptions({ name: "StudioOsPermissionDialog" });

const studio = useStudioContext();
const os = studio.os;

const req = computed(() => os.activePrompt.value);
const isIos = computed(() => os.platform.value === "ios");
const preciseLocation = computed({
  get: () => os.environment.value.preciseLocation,
  set: (v: boolean) => os.setEnvironment({ preciseLocation: v }),
});

const dialogCopy = computed(() => {
  const r = req.value;
  if (!r) return null;
  const app = r.appName;
  if (r.permission === "notifications") {
    return {
      iosTitle: `“${app}” Would Like to Send You Notifications`,
      iosBody:
        r.reason ||
        "Notifications may include alerts, sounds, and icon badges. These can be configured in Settings.",
      androidLead: "Allow ",
      androidTail: " to send you notifications?",
    };
  }
  if (r.permission === "camera") {
    return {
      iosTitle: `“${app}” Would Like to Access the Camera`,
      iosBody: r.reason || `This lets you take photos and scan codes in ${app}.`,
      androidLead: "Allow ",
      androidTail: " to take pictures and record video?",
    };
  }
  return {
    iosTitle: `Allow “${app}” to use your location?`,
    iosBody: r.reason || `This lets ${app} show what is near you.`,
    androidLead: "Allow ",
    androidTail: " to access this device’s location?",
  };
});
const androidTitle = computed(() =>
  dialogCopy.value && req.value ? `${dialogCopy.value.androidLead}${req.value.appName}${dialogCopy.value.androidTail}` : "",
);
</script>

<template>
  <div
    v-if="req && dialogCopy"
    class="os-perm-scrim"
    :class="isIos ? 'os-perm-scrim--ios' : 'os-perm-scrim--android'"
    role="alertdialog"
    aria-modal="true"
    :aria-label="isIos ? dialogCopy.iosTitle : androidTitle"
  >
    <!-- iOS 26 alert, measured on the iOS 26.3 simulator (iPhone 17 Pro, 2026-12-11): a 320pt glass
         card with 34pt corners, the title and message set left 30pt in, then grey 48pt capsules 18pt
         in from the card's edges, 8pt apart. -->
    <div v-if="isIos" class="ios-alert">
      <div class="ios-alert-text">
        <strong class="ios-alert-title">{{ dialogCopy.iosTitle }}</strong>
        <p class="ios-alert-desc">{{ dialogCopy.iosBody }}</p>
      </div>

      <!-- Where the app would see you: the map with the Precise switch, a picture in Apple Maps' flat
           light colours. The iOS 26.3 simulator showed no map in this alert (2026-12-11); a real
           iPhone decides whether it stays. -->
      <div v-if="req.permission === 'location'" class="ios-map">
        <svg viewBox="0 0 284 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <image :href="iosMapUrl" x="0" y="-4" width="284" height="158" preserveAspectRatio="xMidYMid slice" />
          <!-- you: the blue dot (precise) or a wide circle (approximate) -->
          <template v-if="preciseLocation">
            <circle cx="142" cy="76" r="24" fill="rgb(0 122 255 / 14%)" />
            <circle cx="142" cy="76" r="9" fill="#ffffff" />
            <circle cx="142" cy="76" r="6.5" fill="#0a84ff" />
          </template>
          <circle v-else cx="142" cy="76" r="58" fill="rgb(0 122 255 / 16%)" stroke="rgb(0 122 255 / 45%)" stroke-width="1.5" />
        </svg>
        <button type="button" class="ios-map-chip" @click="preciseLocation = !preciseLocation">
          <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7.6 2.9L13.5 21z" fill="currentColor" /></svg>
          Precise: {{ preciseLocation ? "On" : "Off" }}
        </button>
      </div>

      <div v-if="req.permission === 'location'" class="ios-actions ios-actions--stack">
        <button type="button" class="ios-btn" @click="os.resolvePrompt('once')">Allow Once</button>
        <button type="button" class="ios-btn" @click="os.resolvePrompt('while-using')">Allow While Using App</button>
        <button type="button" class="ios-btn" @click="os.resolvePrompt('deny')">Don’t Allow</button>
      </div>
      <div v-else class="ios-actions ios-actions--row">
        <button type="button" class="ios-btn" @click="os.resolvePrompt('deny')">Don’t Allow</button>
        <button type="button" class="ios-btn ios-btn--bold" @click="os.resolvePrompt('granted')">Allow</button>
      </div>
    </div>

    <!-- Android 16 permission dialog, measured on the Android 16 emulator (2026-12-11), in dp: a
         358-wide card with 28 corners; the icon, then the title with the app's name in bold; for
         location two 130 round maps (Precise, Approximate), the chosen one ringed and its label
         bold; then 56-tall tonal buttons, 4 apart, grouped with 12 outer and 4 inner corners.
         Colours follow this studio's Android tint (green), as the keyboard and back swipe do. -->
    <div v-else class="md-dialog">
      <span class="md-icon" aria-hidden="true">
        <svg v-if="req.permission === 'notifications'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 16H6l1.5-2.2V10a4.5 4.5 0 0 1 9 0v3.8L18 16zM10 19a2 2 0 0 0 4 0" />
        </svg>
        <svg v-else-if="req.permission === 'camera'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 8h3l2-2h6l2 2h3v11H4z" />
          <circle cx="12" cy="13.5" r="3" />
        </svg>
        <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
          <path d="M12 21.5s-6.5-6-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 15.5 12 21.5 12 21.5z" />
          <circle cx="12" cy="10.3" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      </span>

      <p class="md-title">{{ dialogCopy.androidLead }}<b>{{ req.appName }}</b>{{ dialogCopy.androidTail }}</p>

      <div v-if="req.permission === 'location'" class="md-loc" role="radiogroup" aria-label="Location accuracy">
        <button
          type="button"
          role="radio"
          class="md-loc-opt"
          :class="{ 'md-loc-opt--on': preciseLocation }"
          :aria-checked="preciseLocation"
          @click="preciseLocation = true"
        >
          <svg class="md-loc-map" viewBox="0 0 130 130" aria-hidden="true">
            <defs><clipPath id="md-loc-precise"><circle cx="65" cy="65" r="63" /></clipPath></defs>
            <g clip-path="url(#md-loc-precise)">
              <image :href="precisePictureUrl" x="0" y="0" width="130" height="130" preserveAspectRatio="xMidYMid slice" />
              <path d="M42 60 l-3.2 -4.4 a4 4 0 1 1 6.4 0z" fill="#f29900" />
              <path d="M38 98 l-3 -4 a3.7 3.7 0 1 1 6 0z M100 50 l-3 -4 a3.7 3.7 0 1 1 6 0z" class="md-loc-tint" />
            </g>
            <circle cx="65" cy="65" r="63" fill="none" class="md-loc-ring" stroke-width="3" />
            <ellipse cx="65" cy="88" rx="9.5" ry="3.6" fill="#ffffff" class="md-loc-stroke" stroke-width="1.3" />
            <path d="M65 89 C58 79 52 71 52 62 a13 13 0 0 1 26 0 c0 9 -6 17 -13 27z" class="md-loc-tint" />
            <circle cx="65" cy="61" r="5" fill="#ffffff" />
          </svg>
          <span class="md-loc-label">Precise</span>
        </button>
        <button
          type="button"
          role="radio"
          class="md-loc-opt"
          :class="{ 'md-loc-opt--on': !preciseLocation }"
          :aria-checked="!preciseLocation"
          @click="preciseLocation = false"
        >
          <svg class="md-loc-map" viewBox="0 0 130 130" aria-hidden="true">
            <defs><clipPath id="md-loc-coarse"><circle cx="65" cy="65" r="63" /></clipPath></defs>
            <g clip-path="url(#md-loc-coarse)">
              <image :href="approximatePictureUrl" x="0" y="0" width="130" height="130" preserveAspectRatio="xMidYMid slice" />
            </g>
            <circle cx="65" cy="65" r="63" fill="none" class="md-loc-ring" stroke-width="3" />
          </svg>
          <span class="md-loc-label">Approximate</span>
        </button>
      </div>

      <div class="md-actions">
        <template v-if="req.permission === 'notifications'">
          <button type="button" class="md-btn" @click="os.resolvePrompt('granted')">Allow</button>
          <button type="button" class="md-btn" @click="os.resolvePrompt('deny')">Don’t allow</button>
        </template>
        <template v-else>
          <button type="button" class="md-btn" @click="os.resolvePrompt('while-using')">While using the app</button>
          <button type="button" class="md-btn" @click="os.resolvePrompt('once')">Only this time</button>
          <button type="button" class="md-btn" @click="os.resolvePrompt('deny')">Don’t allow</button>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.os-perm-scrim {
  position: absolute;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
}
/* iOS dims the page by about a fifth and does not blur it. */
.os-perm-scrim--ios {
  background: rgb(0 0 0 / 22%);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif;
}
.os-perm-scrim--android {
  background: rgb(0 0 0 / 32%);
  font-family: "Roboto", "Google Sans", system-ui, sans-serif;
}

/* --- iOS 26 alert --------------------------------------------------------- */
.ios-alert {
  width: min(320px, calc(100% - 82px));
  padding: 25px 0 16px;
  border-radius: 34px;
  background: rgb(246 246 246 / 92%);
  backdrop-filter: blur(30px) saturate(1.4);
  box-shadow:
    inset 0 0 0 1px rgb(255 255 255 / 85%),
    0 24px 60px rgb(0 0 0 / 18%);
  color: #000000;
}
.ios-alert-text {
  display: grid;
  gap: 4px;
  padding: 0 30px;
}
.ios-alert-title {
  font-size: 17px;
  font-weight: 600;
  line-height: 22px;
  letter-spacing: -0.4px;
}
.ios-alert-desc {
  margin: 0;
  font-size: 15px;
  line-height: 20px;
  letter-spacing: -0.2px;
  color: #6d6d72;
}
.ios-map {
  position: relative;
  height: 150px;
  margin: 18px 18px 0;
  overflow: hidden;
  border-radius: 16px;
}
.ios-map > svg {
  display: block;
  width: 100%;
  height: 100%;
}
.ios-map-chip {
  position: absolute;
  top: 9px;
  left: 9px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 10px;
  border: 0;
  border-radius: 13px;
  background: rgb(255 255 255 / 88%);
  box-shadow: 0 1px 4px rgb(0 0 0 / 12%);
  color: #0a84ff;
  font: 600 13px/1 -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif;
  cursor: pointer;
}
.ios-actions {
  display: grid;
  gap: 8px;
  margin-top: 18px;
  padding: 0 18px;
}
.ios-actions--row {
  grid-template-columns: 1fr 1fr;
}
.ios-btn {
  height: 48px;
  padding: 0 12px;
  border: 0;
  border-radius: 24px;
  background: rgb(120 120 128 / 28%);
  color: #000000;
  font-family: inherit;
  font-size: 17px;
  font-weight: 500;
  letter-spacing: -0.4px;
  cursor: pointer;
}
.ios-btn:active {
  background: rgb(120 120 128 / 40%);
}
.ios-btn--bold {
  font-weight: 600;
}

/* --- Android 16 dialog ---------------------------------------------------- */
.md-dialog {
  --md-primary: #386a20;
  --md-on-surface: #1a1c19;
  display: grid;
  justify-items: center;
  width: min(358px, calc(100% - 48px));
  padding: 24px 24px 24px;
  border-radius: 28px;
  background: #eff2e9;
  color: var(--md-on-surface);
  text-align: center;
}
.md-icon {
  width: 32px;
  height: 32px;
  color: #55624c;
}
.md-icon svg {
  width: 100%;
  height: 100%;
}
.md-title {
  margin: 12px 0 0;
  font-size: 22px;
  font-weight: 400;
  line-height: 25px;
}
.md-title b {
  font-weight: 600;
}
.md-loc {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  width: 100%;
  margin-top: 24px;
}
.md-loc-opt {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font-family: inherit;
  cursor: pointer;
}
.md-loc-map {
  width: min(130px, 100%);
  aspect-ratio: 1;
}
.md-loc-tint {
  fill: var(--md-primary);
}
.md-loc-stroke {
  stroke: var(--md-primary);
}
.md-loc-ring {
  stroke: transparent;
}
.md-loc-opt--on .md-loc-ring {
  stroke: var(--md-primary);
}
/* Labels and buttons are Material's label-large, 14 sp (measured beside the real dialog, Android 16,
   2026-12-11: at 16 they ran about a sixth wider). */
.md-loc-label {
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
}
.md-loc-opt--on .md-loc-label {
  font-weight: 600;
}
.md-actions {
  display: grid;
  gap: 4px;
  width: 100%;
  margin-top: 26px;
}
.md-btn {
  height: 56px;
  padding: 0 16px;
  border: 0;
  border-radius: 4px;
  background: #d6e8cd;
  color: var(--md-on-surface);
  font-family: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}
.md-btn:first-child {
  border-radius: 12px 12px 4px 4px;
}
.md-btn:last-child {
  border-radius: 4px 4px 12px 12px;
}
.md-btn:only-child {
  border-radius: 12px;
}
.md-btn:active {
  background: #c4dcb8;
}
</style>
