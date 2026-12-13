<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useStudioContext } from "../app/context";
import type { OsRunningApp } from "./os";
import OsAppIcon from "./OsAppIcon.vue";

defineOptions({ name: "StudioOsTaskSwitcher" });

const studio = useStudioContext();
const os = studio.os;
/** The product's own icon replaces the letter when it has one. */
const hasAppIcon = computed(() => Boolean(studio.pack.appIcon));

const isIos = computed(() => os.platform.value === "ios");
const apps = computed(() => os.runningApps.value);

// Per-card swipe-up-to-kill state
const draggingCard = ref<OsRunningApp | null>(null);
const dragOffsetY = ref<number>(0);
let startY = 0;
let suppressCardClick = false;

function startCardDrag(app: OsRunningApp, event: PointerEvent) {
  if (event.button !== 0) return;
  draggingCard.value = app;
  startY = event.clientY;
  dragOffsetY.value = 0;
  suppressCardClick = false;
}

function onPointerMove(event: PointerEvent) {
  if (!draggingCard.value) return;
  const scale = studio.phoneScale.value || 1;
  const dy = (event.clientY - startY) / scale;
  if (Math.abs(dy) > 6) suppressCardClick = true;
  // Allow dragging upward freely; resist downward drag gently
  dragOffsetY.value = dy < 0 ? dy : Math.min(24, dy * 0.25);
}

function onPointerUp() {
  const card = draggingCard.value;
  if (!card) return;
  const offset = dragOffsetY.value;
  draggingCard.value = null;
  dragOffsetY.value = 0;
  if (offset <= -78) {
    os.killApp(card);
    if (card === "app") {
      studio.runFromStart();
    }
  }
  if (suppressCardClick) {
    setTimeout(() => {
      suppressCardClick = false;
    }, 0);
  }
}

function openCard(app: OsRunningApp) {
  if (suppressCardClick) return;
  if (app === "app") {
    os.openApp();
  } else {
    os.openOsSettings(os.settingsRoute.value);
  }
}

function cardStyle(app: OsRunningApp) {
  if (draggingCard.value !== app) return undefined;
  const y = dragOffsetY.value;
  const opacity = y < -40 ? Math.max(0.18, 1 + (y + 40) / 160) : 1;
  return {
    transform: `translateY(${y}px)`,
    opacity: String(opacity),
    transition: "none",
  };
}

onMounted(() => {
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerup", onPointerUp);
  window.removeEventListener("pointercancel", onPointerUp);
});
</script>

<template>
  <div
    class="os-switcher"
    :class="isIos ? 'os-switcher--ios' : 'os-switcher--android'"
    role="region"
    aria-label="Recent apps"
    @click.self="os.goHome()"
  >
    <div v-if="!apps.length" class="os-switcher-empty" @click="os.goHome()">
      <span>No recent apps</span>
    </div>

    <div v-else class="os-switcher-deck" @click.self="os.goHome()">
      <div
        v-for="app in apps"
        :key="app"
        class="os-task-card"
        :style="cardStyle(app)"
        @pointerdown="startCardDrag(app, $event)"
        @click="openCard(app)"
      >
        <div class="os-task-head">
          <OsAppIcon v-if="app === 'app' && hasAppIcon" :size="24" />
          <span
            v-else
            class="os-task-icon"
            :class="[
              app === 'app' ? 'os-task-icon--app' : 'os-task-icon--settings',
              isIos ? 'os-task-icon--ios' : 'os-task-icon--android',
            ]"
          >
            <template v-if="app === 'app'">{{ studio.pack.name.slice(0, 1) }}</template>
            <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path
                d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.1 7.1 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.49-.42h-3.84a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.13.55-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.31.6.22l2.39-.96c.5.39 1.05.71 1.63.94l.36 2.54c.05.24.25.42.49.42h3.84c.24 0 .44-.18.49-.42l.36-2.54c.58-.23 1.13-.55 1.63-.94l2.39.96c.22.09.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"
              />
            </svg>
          </span>
          <span class="os-task-title">{{ app === "app" ? studio.pack.name : "Settings" }}</span>
        </div>

        <!-- Miniature live-style app snapshot card -->
        <div
          class="os-task-shot"
          :class="app === 'app' ? 'os-task-shot--app' : isIos ? 'os-task-shot--ios-set' : 'os-task-shot--md-set'"
        >
          <template v-if="app === 'app'">
            <div class="shot-app-top">
              <strong>{{ studio.pack.name }}</strong>
              <span class="shot-route">{{ studio.routeTitle.value }}</span>
            </div>
            <div class="shot-hero-card">
              <span class="shot-line shot-line--sm" />
              <span class="shot-line shot-line--lg" />
            </div>
            <div class="shot-tiles">
              <span /><span /><span /><span />
            </div>
            <div class="shot-list">
              <span /><span /><span />
            </div>
          </template>
          <template v-else>
            <div class="shot-set-title">Settings</div>
            <div class="shot-set-group">
              <span /><span /><span />
            </div>
            <div class="shot-set-group">
              <span /><span />
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Authentic Android Recents "Clear all" pill; iOS shows subtle swipe hint -->
    <div class="os-switcher-foot">
      <button
        v-if="!isIos && apps.length"
        type="button"
        class="os-clear-all"
        @click="os.killAllApps(); studio.runFromStart()"
      >
        Clear all
      </button>
      <span v-else-if="apps.length" class="os-switcher-hint">Swipe card up to close</span>
    </div>
  </div>
</template>

<style scoped>
.os-switcher {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 58px 18px 42px;
  user-select: none;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Roboto", system-ui, sans-serif;
}
.os-switcher--ios {
  background:
    radial-gradient(circle at 20% 18%, rgb(56 189 248 / 45%), transparent 52%),
    radial-gradient(circle at 80% 30%, rgb(168 85 247 / 40%), transparent 52%),
    rgb(15 23 42 / 86%);
  backdrop-filter: blur(22px);
  color: #ffffff;
}
.os-switcher--android {
  background: rgb(225 236 219 / 94%);
  backdrop-filter: blur(18px);
  color: #1a1c19;
}
.os-switcher-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  opacity: 0.72;
}
.os-switcher-deck {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  overflow-x: auto;
  padding: 10px 6px;
  scrollbar-width: none;
}
.os-switcher-deck::-webkit-scrollbar {
  display: none;
}
.os-task-card {
  flex: none;
  width: 176px;
  display: grid;
  gap: 8px;
  cursor: grab;
  transition: transform 180ms cubic-bezier(0.2, 0, 0, 1), opacity 180ms ease;
}
.os-task-card:active {
  cursor: grabbing;
}
.os-task-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;
}
.os-switcher--android .os-task-head {
  justify-content: center;
}
.os-task-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  font-size: 12px;
  font-weight: 800;
  color: #ffffff;
}
.os-task-icon--ios {
  border-radius: 6px;
}
.os-task-icon--android {
  border-radius: 50%;
}
.os-task-icon--app {
  background: linear-gradient(145deg, #0d9488, #065f46);
}
.os-task-icon--settings {
  background: #6b7280;
}
.os-task-title {
  font-size: 12.5px;
  font-weight: 600;
}
.os-task-shot {
  height: 354px;
  padding: 14px 12px;
  border-radius: 22px;
  box-shadow: 0 16px 34px rgb(0 0 0 / 28%);
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}
.os-task-shot--app {
  background: #f8fafc;
  color: #0f172a;
}
.os-task-shot--ios-set {
  background: #f2f2f7;
  color: #111827;
}
.os-task-shot--md-set {
  background: #f3f7f0;
  color: #1a1c19;
}
.shot-app-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 13px;
}
.shot-route {
  font-size: 10px;
  color: #64748b;
  max-width: 90px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.shot-hero-card {
  height: 76px;
  padding: 12px;
  border-radius: 14px;
  background: linear-gradient(145deg, #0b2421, #133b35);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.shot-line {
  display: block;
  border-radius: 999px;
  background: rgb(255 255 255 / 35%);
}
.shot-line--sm {
  width: 44%;
  height: 7px;
}
.shot-line--lg {
  width: 68%;
  height: 14px;
  background: rgb(255 255 255 / 80%);
}
.shot-tiles {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
.shot-tiles span {
  height: 36px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
}
.shot-list {
  display: grid;
  gap: 7px;
}
.shot-list span {
  height: 36px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
}
.shot-set-title {
  font-size: 16px;
  font-weight: 700;
}
.shot-set-group {
  display: grid;
  gap: 1px;
  border-radius: 12px;
  overflow: hidden;
  background: rgb(0 0 0 / 6%);
}
.shot-set-group span {
  height: 30px;
  background: #ffffff;
}
.os-switcher-foot {
  display: flex;
  justify-content: center;
  padding-top: 8px;
  min-height: 36px;
}
.os-clear-all {
  padding: 6px 16px;
  border: 0;
  border-radius: 999px;
  background: #d8ead1;
  color: #153c0c;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.os-clear-all:active {
  background: #c4e3ba;
}
.os-switcher-hint {
  font-size: 11px;
  opacity: 0.65;
}
</style>
