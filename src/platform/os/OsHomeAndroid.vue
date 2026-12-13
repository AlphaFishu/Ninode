<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../app/context";
import type { ProductPack } from "../app/types";

defineOptions({ name: "StudioOsHomeAndroid" });

const studio = useStudioContext();
/** The product's own home-screen icon and short name, when it has them. */
const appIcon = computed(() => studio.pack.appIcon as ProductPack["appIcon"]);
const os = studio.os;
const showBadge = computed(() => os.isPermissionAllowed("notifications"));

/** The dock's four stock apps, in our own drawing (not the real brands' artwork): phone, messages,
 * browser, camera, as on a Pixel's first page (Android 16 emulator, 2026-12-11). */
const DOCK = [
  { id: "phone", art: '<path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" fill="#1a73e8"/>' },
  { id: "messages", art: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H9l-5 4z" fill="#1a73e8"/><path d="M8 8.5h8M8 11.5h5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>' },
  { id: "browser", art: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="#0b8043" stroke-width="1.8"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.5 5.2 3.5 8.5S14.4 18.2 12 20.5M12 3.5C9.6 5.8 8.5 8.7 8.5 12s1.1 6.2 3.5 8.5" fill="none" stroke="#0b8043" stroke-width="1.6"/>' },
  { id: "camera", art: '<path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#3c4043"/><circle cx="12" cy="12.5" r="3.6" fill="#fff"/><circle cx="12" cy="12.5" r="2" fill="#3c4043"/>' },
] as const;
</script>

<template>
  <!-- Authentic Android 15 Pixel Emulator Home Screen: At a Glance + ONLY Settings & Active App icons -->
  <div class="md-home">
    <div class="md-at-a-glance">
      <strong class="md-date">{{ os.dateText.value }}</strong>
    </div>

    <div class="md-grid">
      <!-- Native Android Settings Adaptive Circle Icon -->
      <button
        type="button"
        class="md-app-tile"
        aria-label="Open Settings"
        @click="os.openOsSettings('root')"
      >
        <span class="md-adaptive-circle md-adaptive-circle--settings" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
            <path
              d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.1 7.1 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.49-.42h-3.84a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.13.55-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.31.6.22l2.39-.96c.5.39 1.05.71 1.63.94l.36 2.54c.05.24.25.42.49.42h3.84c.24 0 .44-.18.49-.42l.36-2.54c.58-.23 1.13-.55 1.63-.94l2.39.96c.22.09.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"
            />
          </svg>
        </span>
        <span class="md-app-label">Settings</span>
      </button>

      <!-- Active Placeholder Product App Icon (full-bleed Android adaptive circle, zero bullseye rings) -->
      <button
        type="button"
        class="md-app-tile"
        :aria-label="`Open ${studio.pack.name}`"
        @click="os.openApp()"
      >
        <span
          class="md-adaptive-circle md-adaptive-circle--app"
        >
          <img v-if="appIcon" class="md-app-image" :src="appIcon.androidImage ?? appIcon.image" alt="" />
          <span v-else class="md-app-mark">{{ studio.pack.name.slice(0, 1) }}</span>
          <span v-if="showBadge" class="md-notif-dot" aria-label="Notification dot" />
        </span>
        <span class="md-app-label">{{ appIcon?.label ?? studio.pack.name }}</span>
      </button>
    </div>

    <div class="md-home-spacer" />

    <!-- The dock and the search bar under it, as on a real Android home (no labels in the dock). -->
    <div class="md-dock" aria-hidden="true">
      <span v-for="a in DOCK" :key="a.id" class="md-adaptive-circle md-adaptive-circle--stock">
        <!-- eslint-disable-next-line vue/no-v-html -- our own drawings, written above -->
        <svg width="28" height="28" viewBox="0 0 24 24" v-html="a.art" />
      </span>
    </div>
    <div class="md-search" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
      <span class="md-search-gap" />
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>
    </div>
  </div>
</template>

<style scoped>
.md-app-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
}
.md-home {
  display: flex;
  flex-direction: column;
  gap: 28px;
  width: 100%;
  height: 100%;
  padding: 58px 22px 36px;
  color: #1a1c19;
  font-family: "Roboto", "Google Sans", system-ui, sans-serif;
  user-select: none;
  background:
    radial-gradient(circle at 86% 16%, #c6e2bb 0%, transparent 46%),
    radial-gradient(circle at 12% 76%, #d0e4f7 0%, transparent 50%),
    linear-gradient(170deg, #ecf2e7 0%, #dfead9 55%, #d6e4d2 100%);
}
.md-home-spacer {
  flex: 1;
}
/* Measured on the Android 16 emulator: dock icons on one row about 37 dp above a 48 dp search
   pill, which ends about 50 dp above the screen's bottom (the gesture bar sits under it). */
.md-dock {
  display: flex;
  justify-content: space-around;
  margin-bottom: 9px;
}
.md-adaptive-circle--stock {
  background: #ffffff;
}
.md-search {
  display: flex;
  align-items: center;
  height: 48px;
  margin-bottom: 14px;
  padding: 0 16px;
  border-radius: 999px;
  background: rgb(255 255 255 / 88%);
  color: #444746;
  box-shadow: 0 1px 4px rgb(26 28 25 / 10%);
}
.md-search-gap {
  flex: 1;
}
.md-at-a-glance {
  padding: 2px 4px;
}
.md-date {
  font-size: 24px;
  font-weight: 500;
  letter-spacing: -0.015em;
  color: #1a1c19;
}
.md-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px 14px;
}
.md-app-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #1a1c19;
  cursor: pointer;
  transition: transform 130ms ease;
}
.md-app-tile:active {
  transform: scale(0.94);
}
.md-adaptive-circle {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  box-shadow: 0 3px 10px rgb(26 28 25 / 16%);
}
.md-adaptive-circle--settings {
  background: linear-gradient(180deg, #5d6f82 0%, #3d4b59 100%);
  color: #ffffff;
}
.md-adaptive-circle--app {
  background: linear-gradient(155deg, #14b8a6 0%, #0f766e 56%, #064e3b 100%);
}
.md-app-mark {
  color: #ffffff;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
}
.md-notif-dot {
  position: absolute;
  top: 1px;
  right: 1px;
  width: 12px;
  height: 12px;
  border: 2px solid #ecf2e7;
  border-radius: 50%;
  background: #386a20;
}
.md-app-label {
  font-size: 11.5px;
  font-weight: 500;
  color: #1a1c19;
  white-space: nowrap;
}
</style>
