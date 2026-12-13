<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watchEffect } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianData } from "../data/types";
import { meridianSession } from "../data/session";
import { useText, type Text, type Words } from "../i18n";
import { MeridianIcon } from "../../design-system/components";

/**
 * Scan: the traveller scans the airport (customer scans business). The screen is only a camera.
 * There is nothing to choose and nothing to tap: a scanner reads whatever code it is shown
 * (owner, 2026-12-08). What the camera sees is a studio condition in 1 Journey, and the scan itself
 * is fired from the triggers there.
 */
defineOptions({ name: "MeridianScanPage" });

defineProps<{ data: MeridianData }>();
defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<MeridianData>();
const { t } = useText();
const words = {
  title: { en: "Scan", fr: "Scanner", de: "Scannen" },
  camera: { en: "Camera frame", fr: "Cadre de la caméra", de: "Kamerabildausschnitt" },
  found: { en: "Code found", fr: "Code détecté", de: "Code erkannt" },
  checking: { en: "Checking with Meridian…", fr: "Vérification auprès de Meridian…", de: "Prüfung bei Meridian…" },
  dismiss: { en: "Dismiss", fr: "Fermer", de: "Schliessen" },
  hint: { en: "Point the camera at a Meridian code", fr: "Pointez la caméra vers un code Meridian", de: "Richten Sie die Kamera auf einen Meridian-Code" },
  sub: {
    en: "Check-in kiosks, bag drop and lounge desks",
    fr: "Bornes d’enregistrement, dépôt bagages et comptoirs des salons",
    de: "Check-in-Automaten, Gepäckaufgabe und Lounge-Schalter",
  },
  off: { en: "Camera access is off", fr: "L’accès à la caméra est désactivé", de: "Der Kamerazugriff ist ausgeschaltet" },
  offBody: {
    en: "Turn on Camera for Meridian in Settings to scan kiosk, bag-drop and lounge codes.",
    fr: "Activez la caméra pour Meridian dans les Réglages afin de scanner les codes des bornes, du dépôt bagages et des salons.",
    de: "Schalten Sie in den Einstellungen die Kamera für Meridian ein, um Codes an Automaten, bei der Gepäckaufgabe und in der Lounge zu scannen.",
  },
  openSettings: { en: "Open Settings", fr: "Ouvrir les Réglages", de: "Einstellungen öffnen" },
  rationale: { en: "The camera reads airport codes", fr: "La caméra lit les codes de l’aéroport", de: "Die Kamera liest Flughafen-Codes" },
  turnOn: { en: "Turn on the camera to scan", fr: "Activez la caméra pour scanner", de: "Kamera einschalten zum Scannen" },
  body: {
    en: "Scan a code at a check-in kiosk, a bag-drop kiosk or the lounge desk, and your trip updates by itself.",
    fr: "Scannez un code à une borne d’enregistrement, à une borne de dépôt bagages ou au comptoir du salon : votre voyage se met à jour tout seul.",
    de: "Scannen Sie einen Code am Check-in-Automaten, an der Gepäckaufgabe oder am Lounge-Schalter, und Ihre Reise aktualisiert sich von selbst.",
  },
  asking: { en: "Asking…", fr: "Demande en cours…", de: "Anfrage läuft…" },
  allow: { en: "Allow camera", fr: "Autoriser la caméra", de: "Kamera erlauben" },
  reason: {
    en: "Meridian uses the camera to read airport kiosk, bag-drop and lounge codes.",
    fr: "Meridian utilise la caméra pour lire les codes des bornes, du dépôt bagages et des salons de l’aéroport.",
    de: "Meridian verwendet die Kamera, um Codes an Flughafen-Automaten, bei der Gepäckaufgabe und in der Lounge zu lesen.",
  },
} satisfies Words;
// The camera's own refusals are written in scenarios.ts in English; they are said here in the reader's language.
const READ_ERRORS: Record<string, Text> = {
  "This kiosk QR code has expired. Tap Refresh on the kiosk screen and try again.": {
    en: "This kiosk QR code has expired. Tap Refresh on the kiosk screen and try again.",
    fr: "Ce code QR de la borne a expiré. Touchez Actualiser sur l’écran de la borne, puis réessayez.",
    de: "Dieser QR-Code des Automaten ist abgelaufen. Tippen Sie am Bildschirm des Automaten auf Aktualisieren und versuchen Sie es erneut.",
  },
  "We couldn't read this code. Hold your phone steady, avoid glare and fit the whole code in the frame.": {
    en: "We couldn't read this code. Hold your phone steady, avoid glare and fit the whole code in the frame.",
    fr: "Nous n’avons pas pu lire ce code. Tenez votre téléphone bien stable, évitez les reflets et placez tout le code dans le cadre.",
    de: "Wir konnten diesen Code nicht lesen. Halten Sie Ihr Telefon ruhig, vermeiden Sie Spiegelungen und bringen Sie den ganzen Code in den Rahmen.",
  },
};
const scanErrorText = computed(() => {
  const e = meridianSession.scanError ?? "";
  return READ_ERRORS[e] ? t(READ_ERRORS[e]) : e;
});

const requestingCamera = ref(false);
const cameraState = computed(() => studio.os.getPermissionState("camera"));

// A photograph of an airline terminal screen stands in for the live view (never a paper sign).
// x and y are where the code sits in each picture, so the frame lands on it.
const base = "/assets/products/meridian-v2";
const scenes: Record<string, { feed: string; x: number; y: number }> = {
  happy: { feed: `${base}/scan-checkin-kiosk.webp`, x: 0, y: 45 },
  "bag-drop": { feed: `${base}/scan-bagdrop-kiosk.webp`, x: 57, y: 37 },
  lounge: { feed: `${base}/scan-lounge-terminal.webp`, x: -2, y: 50 },
};
const scene = computed(() => scenes[studio.sceneJourney.value] ?? scenes.happy);

// The phone's own camera indicator (the green dot in the status bar) says the camera is on.
watchEffect(() => studio.os.setCameraInUse(cameraState.value.isAllowed));
onBeforeUnmount(() => studio.os.setCameraInUse(false));

async function requestCamera() {
  if (requestingCamera.value) return;
  requestingCamera.value = true;
  try {
    await studio.os.requestPermission("camera", {
      reason: t(words.reason),
    });
  } finally {
    requestingCamera.value = false;
  }
}

function dismissScanError() {
  meridianSession.scanError = null;
}
</script>

<template>
  <div class="mv-scan-stage">
    <template v-if="cameraState.isAllowed">
      <!-- The camera view, dimmed everywhere except inside the frame -->
      <div class="mv-feed" :style="{ backgroundImage: `url(${scene.feed})` }" aria-hidden="true" />
      <div
        class="mv-reticle"
        :class="{
          'mv-reticle--found': meridianSession.scanPhase !== 'idle',
          'mv-reticle--checking': meridianSession.scanPhase === 'checking',
          'mv-reticle--refused': meridianSession.scanPhase === 'idle' && Boolean(meridianSession.scanError),
        }"
        :style="{ top: `${scene.y}%`, marginLeft: `${scene.x}px` }"
        :aria-label="t(words.camera)"
      >
        <span class="mv-c mv-c--tl" />
        <span class="mv-c mv-c--tr" />
        <span class="mv-c mv-c--bl" />
        <span class="mv-c mv-c--br" />
        <span class="mv-beam" aria-hidden="true" />
      </div>

      <!-- What the scan is doing, said in the middle of the view where the eye already is -->
      <Transition name="mv-hud">
        <div
          v-if="meridianSession.scanPhase !== 'idle'"
          class="mv-hud"
          role="status"
          :style="{ top: `${scene.y}%`, marginLeft: `${scene.x}px` }"
        >
          <Transition name="mv-swap" mode="out-in">
            <span :key="meridianSession.scanPhase" class="mv-hud-line">
              <MeridianIcon :role="meridianSession.scanPhase === 'reading' ? 'check' : 'spinner'" :size="20" :stroke-width="2.2" />
              {{ meridianSession.scanPhase === "reading" ? t(words.found) : t(words.checking) }}
            </span>
          </Transition>
        </div>
      </Transition>

      <header class="mv-scan-top">
        <h1>{{ t(words.title) }}</h1>
      </header>

      <div class="mv-scan-bottom">
        <!-- A failed read clears itself, so the camera is free to try again; the bar along its
             foot runs down to show how long it stays (owner, 2026-12-11). -->
        <div v-if="meridianSession.scanError" class="mv-vf-err" role="alert">
          <MeridianIcon role="warning" :size="16" />
          <span>{{ scanErrorText }}</span>
          <button type="button" class="mv-vf-x" :aria-label="t(words.dismiss)" @click="dismissScanError">
            <MeridianIcon role="nav-close" :size="14" />
          </button>
          <i class="mv-vf-timer" aria-hidden="true" @animationend="dismissScanError" />
        </div>
        <!-- A code is read, then checked, before anything opens -->
        <div class="mv-vf-copy" :class="{ 'mv-vf-copy--quiet': meridianSession.scanPhase !== 'idle' }">
          <p class="mv-vf-hint">{{ t(words.hint) }}</p>
          <p class="mv-vf-sub">{{ t(words.sub) }}</p>
        </div>
      </div>
    </template>

    <!-- Camera not allowed yet -->
    <template v-else>
      <header class="mv-scan-top">
        <h1>{{ t(words.title) }}</h1>
      </header>

      <div class="mv-perm-body">
        <div class="mv-perm-ring">
          <MeridianIcon role="camera" :size="26" :stroke-width="1.6" />
        </div>

        <template v-if="cameraState.isBlocked">
          <h2>{{ t(words.off) }}</h2>
          <p>{{ t(words.offBody) }}</p>
          <button type="button" class="mv-white-cta" @click="studio.os.openOsSettings('app-camera')">
            {{ t(words.openSettings) }}
          </button>
        </template>

        <template v-else>
          <h2>
            {{ t(cameraState.shouldShowRationale ? words.rationale : words.turnOn) }}
          </h2>
          <p>{{ t(words.body) }}</p>
          <button
            type="button"
            class="mv-white-cta"
            :disabled="requestingCamera"
            @click="void requestCamera()"
          >
            {{ t(requestingCamera ? words.asking : words.allow) }}
          </button>
        </template>
      </div>
      <span />
    </template>
  </div>
</template>

<style scoped>
.mv-scan-stage {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--app-space-16);
  /* The camera view runs to the tab bar: it also covers the strip of page the phone keeps under a tab screen. */
  min-height: calc(100% + var(--app-safe-top) + 14px);
  margin-top: calc(var(--app-safe-top) * -1);
  margin-bottom: -14px;
  padding: calc(var(--app-safe-top) + var(--app-space-12)) var(--app-screen-margin) calc(var(--app-space-32) + 14px);
  overflow: hidden;
  background: var(--app-color-surface-immersive);
  color: var(--app-color-text-inverse);
}

/* ---- Camera view */
.mv-feed {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
}
/* The frame is a clear window: its huge shadow is what dims the rest of the view. */
.mv-reticle {
  position: absolute;
  left: 50%;
  width: 236px;
  height: 236px;
  border-radius: var(--app-radius-card);
  box-shadow: 0 0 0 2000px var(--app-color-overlay);
  transform: translate(-50%, -50%);
  transition:
    top var(--app-duration-slow) var(--app-ease-standard),
    margin-left var(--app-duration-slow) var(--app-ease-standard);
}
/* The soft shadow keeps the white marks readable on a bright terminal screen. */
.mv-c {
  position: absolute;
  width: 34px;
  height: 34px;
  border: 3px solid var(--app-color-border-inverse-bold);
  filter: drop-shadow(0 0 3px var(--app-color-overlay));
}
.mv-c--tl {
  top: 0;
  left: 0;
  border-right: 0;
  border-bottom: 0;
  border-top-left-radius: var(--app-radius-card);
}
.mv-c--tr {
  top: 0;
  right: 0;
  border-left: 0;
  border-bottom: 0;
  border-top-right-radius: var(--app-radius-card);
}
.mv-c--bl {
  bottom: 0;
  left: 0;
  border-right: 0;
  border-top: 0;
  border-bottom-left-radius: var(--app-radius-card);
}
.mv-c--br {
  right: 0;
  bottom: 0;
  border-left: 0;
  border-top: 0;
  border-bottom-right-radius: var(--app-radius-card);
}
.mv-beam {
  position: absolute;
  right: var(--app-space-16);
  left: var(--app-space-16);
  top: 12%;
  height: 2px;
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-inverse);
  filter: drop-shadow(0 0 3px var(--app-color-overlay));
  animation: mv-sweep 2.4s ease-in-out infinite alternate;
}
@keyframes mv-sweep {
  to {
    top: 88%;
  }
}
@media (prefers-reduced-motion: reduce) {
  .mv-beam {
    animation: none;
    top: 50%;
  }
}

/* Motion of a scan, in the order it happens:
   found    the frame snaps in on the code, its marks turn green, one ring pulses out, the sweep fades;
   checking the marks breathe while the answer is fetched;
   refused  the frame shakes once and lets go.
   The words under it cross-fade from one step to the next. */
.mv-c {
  transition: border-color var(--app-duration-fast) var(--app-ease-standard);
}
.mv-beam {
  transition: opacity var(--app-duration-fast) var(--app-ease-standard);
}
.mv-reticle--found {
  animation: mv-lock 420ms cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
}
.mv-reticle--found .mv-c {
  border-color: var(--app-color-border-live);
}
.mv-reticle--found .mv-beam {
  opacity: 0;
  animation-play-state: paused;
}
.mv-reticle--found::after {
  content: "";
  position: absolute;
  inset: 0;
  border: 2px solid var(--app-color-border-live);
  border-radius: inherit;
  opacity: 0;
  animation: mv-ring 620ms var(--app-ease-standard) 80ms both;
}
.mv-reticle--checking .mv-c {
  animation: mv-breathe 900ms ease-in-out infinite alternate;
}
.mv-reticle--refused {
  animation: mv-refuse 380ms var(--app-ease-standard) both;
}
@keyframes mv-lock {
  0% { transform: translate(-50%, -50%) scale(1); }
  55% { transform: translate(-50%, -50%) scale(0.9); }
  100% { transform: translate(-50%, -50%) scale(0.94); }
}
@keyframes mv-ring {
  0% { opacity: 0.9; transform: scale(1); }
  100% { opacity: 0; transform: scale(1.16); }
}
@keyframes mv-breathe {
  from { opacity: 1; }
  to { opacity: 0.45; }
}
@keyframes mv-refuse {
  0%, 100% { transform: translate(-50%, -50%); }
  20% { transform: translate(calc(-50% - 9px), -50%); }
  40% { transform: translate(calc(-50% + 8px), -50%); }
  60% { transform: translate(calc(-50% - 5px), -50%); }
  80% { transform: translate(calc(-50% + 3px), -50%); }
}
.mv-vf-copy {
  display: grid;
  justify-items: center;
  gap: var(--app-space-4);
  transition: opacity var(--app-duration-fast) var(--app-ease-standard);
}
.mv-vf-copy--quiet {
  opacity: 0.35;
}
/* A dark see-through panel over the frame: the one place status is said while a scan runs. */
.mv-hud {
  position: absolute;
  left: 50%;
  z-index: 2;
  display: grid;
  place-items: center;
  min-width: 208px;
  padding: var(--app-space-16) var(--app-space-20);
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--app-color-surface-immersive) 78%, transparent);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: var(--app-color-text-inverse);
  transform: translate(-50%, -50%);
}
.mv-hud-line {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-8);
  font: var(--app-font-body-strong);
  white-space: nowrap;
}
.mv-hud-enter-active,
.mv-hud-leave-active {
  transition:
    opacity var(--app-duration-fast) var(--app-ease-standard),
    transform var(--app-duration-fast) var(--app-ease-standard);
}
.mv-hud-enter-from,
.mv-hud-leave-to {
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.92);
}
.mv-swap-enter-active,
.mv-swap-leave-active {
  transition:
    opacity var(--app-duration-fast) var(--app-ease-standard),
    transform var(--app-duration-fast) var(--app-ease-standard);
}
.mv-swap-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.mv-swap-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
@media (prefers-reduced-motion: reduce) {
  .mv-reticle--found,
  .mv-reticle--found::after,
  .mv-reticle--checking .mv-c,
  .mv-reticle--refused {
    animation: none;
  }
}

/* ---- Over the camera view */
.mv-scan-top {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-12);
  min-height: var(--app-nav-height);
}
.mv-scan-top h1 {
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
}

.mv-scan-bottom {
  position: relative;
  display: grid;
  gap: var(--app-space-12);
}
.mv-vf-hint {
  font: var(--app-font-title-3);
  text-align: center;
}
.mv-vf-sub {
  padding-bottom: var(--app-space-16);
  font: var(--app-font-subhead);
  color: var(--app-color-text-inverse-secondary);
  text-align: center;
}
.mv-vf-err {
  display: flex;
  align-items: center;
  gap: var(--app-space-8);
  padding: var(--app-space-12);
  border-radius: var(--app-radius-md);
  background: var(--app-color-background-danger-subtle);
  color: var(--app-color-text-danger);
  font: var(--app-font-subhead);
}
.mv-vf-err span {
  flex: 1;
}
/* Long enough to read the longest message twice over; it clears when the bar runs out. */
.mv-vf-err {
  position: relative;
  overflow: hidden;
}
.mv-vf-timer {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  height: 3px;
  background: currentColor;
  opacity: 0.45;
  transform-origin: left center;
  animation: mv-vf-run 7s linear forwards;
}
@keyframes mv-vf-run {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}
.mv-vf-x {
  display: inline-flex;
  padding: var(--app-space-4);
  border: 0;
  background: transparent;
  color: inherit;
}


/* ---- Camera not allowed yet */
.mv-perm-body {
  display: grid;
  justify-items: center;
  gap: var(--app-space-12);
  padding: 0 var(--app-space-16);
  text-align: center;
}
.mv-perm-ring {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-inverse-subtle);
}
.mv-perm-body h2 {
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
}
.mv-perm-body p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-inverse-secondary);
}
.mv-white-cta {
  width: 100%;
  min-height: var(--app-size-control-md);
  margin-top: var(--app-space-8);
  border: 0;
  border-radius: var(--app-radius-control);
  background: var(--app-color-background-inverse);
  color: var(--app-color-text);
  font: var(--app-font-label);
}
.mv-white-cta:active {
  opacity: 0.86;
}
</style>
