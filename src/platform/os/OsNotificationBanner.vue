<script setup lang="ts">
import { computed, ref } from "vue";
import { useStudioContext } from "../app/context";
import OsAppIcon from "./OsAppIcon.vue";
import { notificationBannerTop } from "./osMeta";

defineOptions({ name: "StudioOsNotificationBanner" });

const studio = useStudioContext();
const os = studio.os;
/** The product's own icon replaces the letter when it has one. */
const hasAppIcon = computed(() => Boolean(studio.pack.appIcon));

const banner = computed(() => os.activeBanner.value);
const isIos = computed(() => os.platform.value === "ios");
/** Just under the phone's notch, island or status bar (camera hole), as the real systems place it. */
const wrapStyle = computed(() => {
  const device = studio.device.value;
  const safeTop = device.safeTop ?? studio.designSystem.device.safeTop;
  return { top: `${notificationBannerTop({ ...device, platform: os.platform.value }, safeTop)}px` };
});
/**
 * iOS glass takes its tone from what is under it: over the wallpaper or a dark page top (the
 * same signal that turns the status bar's text white) it is dark glass with white text.
 */
const onDark = computed(() => {
  const surface = os.surface.value;
  if (surface === "home" || surface === "switcher") return true;
  if (surface === "settings") return false;
  return Boolean(studio.routeChrome.value.light);
});
const dragY = ref(0);
let startY = 0;
let swiping = false;

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  swiping = true;
  startY = event.clientY;
  dragY.value = 0;
}

function onPointerMove(event: PointerEvent) {
  if (!swiping) return;
  const scale = studio.phoneScale.value || 1;
  const dy = (event.clientY - startY) / scale;
  dragY.value = dy < 0 ? dy : Math.min(10, dy * 0.2);
}

function onPointerUp() {
  if (!swiping) return;
  const dy = dragY.value;
  swiping = false;
  if (dy <= -24) {
    // It leaves from where the finger let go: the leaving banner keeps this offset and the exit
    // starts from it (onLeave reads it back).
    os.dismissBanner();
    return;
  }
  dragY.value = 0;
}

function openFromBanner() {
  if (Math.abs(dragY.value) > 6) return;
  os.dismissBanner();
  os.openApp();
}

/*
 * Motion (owner, 2026-12-11): the banner is pushed in from above the screen's top edge and pushed
 * back out the same way, never just gone. iPhone: in about 0.45 s on a spring that overshoots a
 * few points and settles; out in about 0.32 s, speeding up as it goes. Android's heads-up: the
 * same path, plainer curves. Reduced motion: a fade, no travel. A new banner waits for the old
 * one to leave (out-in), so two never overlap.
 */
const running = new WeakMap<Element, Animation>();
const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** From where it sits to fully above the screen's top edge, shadow included. */
function travel(el: HTMLElement) {
  const wrap = el.parentElement;
  return (wrap?.offsetTop ?? 0) + el.offsetHeight + 40;
}

/** Where the banner is now (mid-animation or held by a finger), as a vertical offset. */
function currentY(el: HTMLElement) {
  const transform = getComputedStyle(el).transform;
  return transform && transform !== "none" ? new DOMMatrixReadOnly(transform).m42 : 0;
}

function play(el: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions, done: () => void) {
  running.get(el)?.cancel();
  if (typeof el.animate !== "function") return done();
  // Arriving, nothing is held after the end (a finger moves it next); leaving, it stays out.
  const animation = el.animate(keyframes, options);
  running.set(el, animation);
  animation.onfinish = () => {
    running.delete(el);
    done();
  };
  animation.oncancel = () => running.delete(el);
}

function onEnter(node: Element, done: () => void) {
  const el = node as HTMLElement;
  if (reducedMotion()) {
    play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out", fill: "backwards" }, done);
    return;
  }
  const from = `translateY(${-travel(el)}px)`;
  if (!isIos.value) {
    play(el, [{ transform: from }, { transform: "translateY(0)" }], { duration: 300, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "backwards" }, done);
    return;
  }
  play(
    el,
    [
      { transform: from, easing: "cubic-bezier(0.25, 0.9, 0.4, 1)" },
      { transform: "translateY(4px)", offset: 0.68, easing: "cubic-bezier(0.45, 0, 0.55, 1)" },
      { transform: "translateY(0)" },
    ],
    { duration: 460, fill: "backwards" },
    done,
  );
}

function onLeave(node: Element, done: () => void) {
  const el = node as HTMLElement;
  const fromY = currentY(el);
  if (reducedMotion()) {
    play(el, [{ opacity: 1, transform: `translateY(${fromY}px)` }, { opacity: 0, transform: `translateY(${fromY}px)` }], { duration: 180, easing: "ease-in", fill: "forwards" }, done);
    return;
  }
  const to = -travel(el);
  // The share of the trip already made by a finger is not played again.
  const share = Math.max(0.35, (fromY - to) / Math.max(1, -to));
  play(
    el,
    [{ transform: `translateY(${fromY}px)` }, { transform: `translateY(${to}px)` }],
    {
      duration: Math.round((isIos.value ? 320 : 250) * Math.min(1, share)),
      easing: isIos.value ? "cubic-bezier(0.4, 0, 0.9, 0.6)" : "cubic-bezier(0.3, 0, 1, 1)",
      fill: "forwards",
    },
    done,
  );
}

function onLeaveDone() {
  dragY.value = 0;
}
</script>

<template>
  <div class="os-banner-wrap" :class="{ 'os-banner-wrap--ios': isIos }" :style="wrapStyle" role="status" aria-live="polite">
    <Transition :css="false" mode="out-in" @enter="onEnter" @leave="onLeave" @after-leave="onLeaveDone">
    <button
      v-if="banner"
      :key="banner.id"
      type="button"
      class="os-banner"
      data-no-drag-scroll
      :class="isIos ? ['os-banner--ios', { 'os-banner--on-dark': onDark }] : 'os-banner--android'"
      :style="dragY !== 0 ? { transform: `translateY(${dragY}px)` } : undefined"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @click="openFromBanner"
    >
      <template v-if="isIos">
        <OsAppIcon v-if="hasAppIcon" :size="38" />
        <span v-else class="os-banner-app-icon">{{ banner.appName.slice(0, 1) }}</span>
        <span class="os-banner-copy">
          <span class="os-banner-head">
            <strong>{{ banner.title }}</strong>
            <small>now</small>
          </span>
          <span class="os-banner-body">{{ banner.body }}</span>
        </span>
      </template>
      <!-- Android 16: a header line (small round icon, "App · now", expand arrow), then the title
           and text under it, lined up with the app name (measured on the emulator, 2026-12-11). -->
      <template v-else>
        <span class="md-note-head">
          <OsAppIcon v-if="hasAppIcon" :size="24" />
          <span v-else class="os-banner-app-icon">{{ banner.appName.slice(0, 1) }}</span>
          <span class="md-note-app">{{ banner.appName }} · now</span>
          <span class="md-note-expand" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
          </span>
        </span>
        <span class="md-note-copy">
          <strong class="md-note-title">{{ banner.title }}</strong>
          <span class="md-note-body">{{ banner.body }}</span>
        </span>
      </template>
    </button>
    </Transition>
  </div>
</template>

<style scoped>
.os-banner-wrap {
  position: absolute;
  top: 48px;
  right: 12px;
  left: 12px;
  z-index: 65;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Roboto", system-ui, sans-serif;
}
/* The top is set from notificationBannerTop (osMeta.ts): under the notch, island or status bar.
   iOS figures below are measured from a real banner in the iOS 26.3 simulator (iPhone 17):
   10.5pt from each screen edge, 38pt icon 13pt in, text 13pt after it,
   title and body both 16pt on 19pt lines, body wrapping (64pt tall with one body line, 83pt with
   two), "now" at the right of the title line. */
.os-banner-wrap--ios {
  right: 10px;
  left: 10px;
}
.os-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 11px 12px;
  border: 0;
  text-align: left;
  cursor: pointer;
  touch-action: none;
}
/* iOS 26 Liquid Glass: the page shows through, blurred and richer in colour; a bright rim on
   top where light catches the edge, a soft one all round, and a shadow that lifts it. */
.os-banner--ios {
  gap: 13px;
  padding: 12px 15px 14px 13px;
  border-radius: 24px;
  background: linear-gradient(180deg, rgb(255 255 255 / 58%), rgb(255 255 255 / 40%));
  -webkit-backdrop-filter: blur(22px) saturate(180%);
  backdrop-filter: blur(22px) saturate(180%);
  color: #111827;
  box-shadow:
    0 12px 32px rgb(0 0 0 / 16%),
    0 1px 3px rgb(0 0 0 / 8%),
    inset 0 1px 0 rgb(255 255 255 / 90%),
    inset 0 0 0 0.5px rgb(255 255 255 / 60%),
    inset 0 -1px 0 rgb(255 255 255 / 22%);
}
.os-banner--ios.os-banner--on-dark {
  background: linear-gradient(180deg, rgb(70 72 80 / 46%), rgb(40 42 48 / 40%));
  color: #ffffff;
  box-shadow:
    0 12px 32px rgb(0 0 0 / 30%),
    inset 0 1px 0 rgb(255 255 255 / 34%),
    inset 0 0 0 0.5px rgb(255 255 255 / 20%),
    inset 0 -1px 0 rgb(255 255 255 / 8%);
}
.os-banner--android {
  display: grid;
  gap: 2px;
  padding: 16px 16px 16px;
  border-radius: 24px;
  background: #edf4ea;
  color: #1a1c19;
  box-shadow: 0 8px 24px rgb(0 0 0 / 20%);
}
/* Android 16 notification: 24 dp icon 16 dp in, text 12 dp after it, header 12 sp, title 16 sp,
   text 14 sp, both under the app name; an expand arrow in a small round at the right. */
.md-note-head {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 24px;
}
.md-note-app {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  color: #43483f;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.md-note-expand {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: rgb(26 28 25 / 8%);
  color: #43483f;
}
.md-note-copy {
  display: grid;
  gap: 2px;
  min-width: 0;
  padding: 6px 0 0 36px;
}
.md-note-title {
  font-size: 16px;
  font-weight: 500;
  line-height: 22px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.md-note-body {
  font-size: 14px;
  line-height: 20px;
  color: #43483f;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
}
.os-banner-app-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: linear-gradient(145deg, #0c7a64, #084c3e);
  color: #ffffff;
  font-size: 16px;
  font-weight: 700;
}
.os-banner--ios .os-banner-app-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
}
.os-banner--ios .os-banner-copy {
  gap: 0;
}
.os-banner--ios .os-banner-head strong,
.os-banner--ios .os-banner-body {
  font-size: 16px;
  line-height: 19px;
  letter-spacing: -0.2px;
}
.os-banner--ios .os-banner-head small {
  font-size: 15px;
  line-height: 19px;
  opacity: 0.5;
}
/* The message wraps, as on a phone: up to four lines before it is cut. */
.os-banner--ios .os-banner-body {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  line-clamp: 4;
  white-space: normal;
  opacity: 1;
}
.os-banner--android .os-banner-app-icon {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  font-size: 12px;
}
.os-banner-copy {
  display: grid;
  gap: 2px;
  min-width: 0;
  flex: 1;
}
.os-banner-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}
.os-banner-head strong {
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.os-banner-head small {
  font-size: 11px;
  opacity: 0.55;
  flex: none;
}
.os-banner-body {
  font-size: 12px;
  opacity: 0.78;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
