<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useStudioContext } from "../../app/context";
import { AppBottomBar, PAGE_BOTTOM_ATTR, SCREEN_LAYER_ATTR } from "../../app/AppBottomBar";
import { TOAST_MS } from "../../engine/usePrototypeStudio";
import { BANNER_MS } from "../os";
import OsStatusBar from "../OsStatusBar.vue";
import OsHomeBar from "../OsHomeBar.vue";
import OsIcon from "../OsIcon.vue";
import OsSpecimen from "./OsSpecimen.vue";
import { specimenColumns } from "./specimenDevice";

/**
 * What the OS does, the same for every app, shown as iOS does it (left) and as Android does it
 * (right), each in its own phone (owner, 2026-12-11). The behaviour is the Platform's; the look
 * is the current app's design system, handed over through its adapter, exactly as on the phone.
 * Whatever moves in and out has a second row that plays by itself.
 */
defineOptions({ name: "OsBehavioursGallery" });

const props = defineProps<{ resetSignal?: number }>();
const studio = useStudioContext();
const ds = computed(() => studio.designSystem);
const columns = computed(() => specimenColumns(studio.device.value));
const pairStyle = computed(() => ({ gridTemplateColumns: columns.value.map((c) => `${c.width}px`).join(" ") }));
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const pageBottom = { [PAGE_BOTTOM_ATTR]: "" };
const screenLayer = { [SCREEN_LAYER_ATTR]: "" };

// ---- Progress said in steps (learned on Scan): found, then checking, then the answer, over and over.
const READ_MS = 700;
const CHECK_MS = 1500;
const step = ref<"idle" | "found" | "checking" | "done">("idle");
let stepTimers: ReturnType<typeof setTimeout>[] = [];
function playSteps() {
  stepTimers.forEach(clearTimeout);
  step.value = "found";
  stepTimers = [
    setTimeout(() => (step.value = "checking"), READ_MS),
    setTimeout(() => (step.value = "done"), READ_MS + CHECK_MS),
    setTimeout(() => (step.value = "idle"), READ_MS + CHECK_MS + 1600),
    setTimeout(playSteps, READ_MS + CHECK_MS + 2600),
  ];
}
const stepLine = computed(
  () => ({ idle: "", found: "Code found", checking: "Checking with the airline…", done: "You're through the gate." })[step.value],
);

// ---- The countdown line runs with the toast that plays by itself.
const countRun = ref(0);
let countTimer: ReturnType<typeof setTimeout> | undefined;
function playCount() {
  clearTimeout(countTimer);
  countRun.value += 1;
  countTimer = setTimeout(playCount, TOAST_MS + 1400);
}

onMounted(() => {
  playSteps();
  playCount();
});
watch(() => props.resetSignal, () => {
  playSteps();
  playCount();
});
onBeforeUnmount(() => {
  stepTimers.forEach(clearTimeout);
  clearTimeout(countTimer);
});
</script>

<template>
  <div class="os-gallery">
    <div class="os-heads" :style="pairStyle" aria-hidden="true">
      <span v-for="c in columns" :key="c.platform"><strong>{{ c.label }}</strong> {{ c.device }}</span>
    </div>

    <section id="os-loading" class="os-section">
      <h3>Loading</h3>
      <p class="os-lead">
        Three kinds, by what the person is waiting for. The Platform decides when each shows; the app's design system
        only draws it.
      </p>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <figure>
            <OsSpecimen :platform="c.platform">
              <div class="os-layer"><component :is="ds.presentation.FullscreenLoading" label="Loading…" /></div>
              <div class="os-layer os-layer--top"><OsStatusBar /></div>
            </OsSpecimen>
            <figcaption><strong>Full screen</strong> An action that must finish before anything else: paying, signing in.</figcaption>
          </figure>
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'top', height: 420 }">
              <div class="os-layer os-safe-pad">
                <component :is="ds.presentation.Skeleton" v-if="ds.presentation.Skeleton" :lines="5" />
                <component :is="ds.presentation.FullscreenLoading" v-else label="Loading…" />
              </div>
              <div class="os-layer os-layer--top"><OsStatusBar /></div>
            </OsSpecimen>
            <figcaption><strong>Skeleton</strong> A page or section whose content is on its way: the shape of what will arrive.</figcaption>
          </figure>
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'top', height: 300 }" backdrop="dark">
              <div class="os-layer os-centre">
                <Transition name="os-swap" mode="out-in">
                  <span v-if="step !== 'idle'" :key="step" class="os-step" role="status">{{ stepLine }}</span>
                </Transition>
              </div>
              <div class="os-layer os-layer--top"><OsStatusBar light /></div>
            </OsSpecimen>
            <figcaption>
              <strong>Said in steps</strong> Plays on its own: found ({{ seconds(READ_MS) }}), checking ({{ seconds(CHECK_MS) }}), then the answer.
            </figcaption>
          </figure>
        </div>
      </div>
      <ul class="os-rules">
        <li>Say what is happening in words. A spinner alone says nothing.</li>
        <li>While something is checking, the screen offers nothing to tap that would move on. The answer moves it on.</li>
        <li>Each step stays long enough to read. A step that would flash by is skipped, not shown.</li>
        <li>If it fails, nothing has changed: the screen is as it was, with the reason said in place.</li>
        <li>Learned on Meridian's Scan: "Code found", then "Checking with Meridian…", then the result as a toast.</li>
      </ul>
    </section>

    <section id="os-toast" class="os-section">
      <h3>Toast</h3>
      <p class="os-lead">
        A short message that says what just happened. It sits above the bottom bar, never over it, and leaves by itself.
      </p>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'bottom', height: 260 }" still>
              <p class="os-under os-under--low">The page stays usable underneath.</p>
              <component :is="ds.presentation.Toast" title="Your gate has changed. Go to gate E38." :duration="TOAST_MS" />
              <div class="os-layer os-layer--bottom"><OsHomeBar /></div>
            </OsSpecimen>
            <figcaption><strong>Shown</strong> As it sits, with its time full.</figcaption>
          </figure>
          <figure>
            <OsSpecimen v-slot="{ shown }" :platform="c.platform" :crop="{ from: 'bottom', height: 260 }" loop :hold-ms="TOAST_MS">
              <p class="os-under os-under--low">The page stays usable underneath.</p>
              <Transition name="os-toast">
                <div v-if="shown" class="os-toast-slot">
                  <component :is="ds.presentation.Toast" title="Your gate has changed. Go to gate E38." :duration="TOAST_MS" />
                </div>
              </Transition>
              <div class="os-layer os-layer--bottom"><OsHomeBar /></div>
            </OsSpecimen>
            <figcaption><strong>In and out</strong> Plays on its own: rises, counts down {{ seconds(TOAST_MS) }}, fades away.</figcaption>
          </figure>
        </div>
      </div>
      <ul class="os-rules">
        <li>A toast is a message, not a button: a box with a sentence, never a pill in the action colour.</li>
        <li>One at a time. A new toast replaces the one showing.</li>
        <li>It reports a result. A choice or an error that needs an answer is a sheet or a message in place, never a toast.</li>
        <li>A page shows one with <code>studio.showToast(title)</code>; it never draws or times its own.</li>
      </ul>
    </section>

    <section id="os-countdown" class="os-section">
      <h3>Countdown, then gone</h3>
      <p class="os-lead">
        Anything that leaves by itself shows how long it has left. The Platform owns the clock; the design system draws
        the time running out. The line below runs with the toast above.
      </p>
      <div class="os-timeline" aria-hidden="true">
        <span>0</span>
        <div><i :key="countRun" :style="{ animationDuration: `${TOAST_MS}ms` }" /></div>
        <span>{{ seconds(TOAST_MS) }}</span>
      </div>
      <dl class="os-facts">
        <div><dt>Toast</dt><dd>{{ seconds(TOAST_MS) }}, with a bar that drains over that time</dd></div>
        <div><dt>Notification banner</dt><dd>{{ seconds(BANNER_MS) }}, then it lifts away</dd></div>
        <div><dt>Closing early</dt><dd>The close button ends it at once</dd></div>
      </dl>
      <ul class="os-rules">
        <li>The time shown and the real time are one number. Neither the page nor the design system sets its own.</li>
        <li>Nothing that needs a decision counts down. If the person must answer, it waits.</li>
        <li>When the time is up it fades out; it does not jump or push the page.</li>
      </ul>
    </section>

    <section id="os-sheet" class="os-section">
      <h3>Sheet</h3>
      <p class="os-lead">A panel that rises over the page for one task. The Platform owns its motion, heights, scrim and how it meets the keyboard.</p>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'bottom', height: 470 }">
              <p class="os-under os-under--top">Your trip · Zurich to London</p>
              <component :is="ds.presentation.Sheet" :open="true" title="Change seat">
                <p class="os-sheet-text">Seat 6A is a window seat in Business. Moving to 2F keeps you in the same cabin.</p>
                <component :is="ds.presentation.SheetActions" primary-label="Move to 2F" secondary-label="Keep 6A" />
              </component>
              <div class="os-layer os-layer--bottom"><OsHomeBar /></div>
            </OsSpecimen>
            <figcaption><strong>Open</strong> Over a dimmed page, at the height of its content.</figcaption>
          </figure>
          <figure>
            <OsSpecimen v-slot="{ shown }" :platform="c.platform" :crop="{ from: 'bottom', height: 470 }" loop :hold-ms="2600">
              <p class="os-under os-under--top">Your trip · Zurich to London</p>
              <component :is="ds.presentation.Sheet" :open="shown" title="Change seat">
                <p class="os-sheet-text">Seat 6A is a window seat in Business. Moving to 2F keeps you in the same cabin.</p>
                <component :is="ds.presentation.SheetActions" primary-label="Move to 2F" secondary-label="Keep 6A" />
              </component>
              <div class="os-layer os-layer--bottom"><OsHomeBar /></div>
            </OsSpecimen>
            <figcaption><strong>In and out</strong> Plays on its own: rises over the page, then slides away.</figcaption>
          </figure>
        </div>
      </div>
      <ul class="os-rules">
        <li>It stays inside the rounded display. Its corners and the display's corners never fight.</li>
        <li>With the keyboard open the sheet sits above it and its buttons stay in reach.</li>
        <li>Dragging down or tapping the dimmed page closes it, unless the task must be finished.</li>
        <li>A design system dresses it by wrapping the Platform's sheet; it never builds one.</li>
      </ul>
    </section>

    <section id="os-bottom-bar" class="os-section">
      <h3>Bottom bar</h3>
      <p class="os-lead">The pinned bar that holds a page's main action.</p>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <OsSpecimen :platform="c.platform" :crop="{ from: 'bottom', height: 240 }">
            <div class="os-layer os-screen" v-bind="screenLayer">
              <div class="os-screen-scroll">
                <p class="os-under">Zurich to London · 1 adult · Economy</p>
                <p class="os-under">Fare, taxes and the seat you picked are in the total.</p>
              </div>
              <div class="os-screen-bottom" v-bind="pageBottom" />
              <AppBottomBar>
                <div class="os-bb">
                  <div class="os-bb-total"><span>Total</span><strong>CHF 412</strong></div>
                  <component :is="ds.presentation.SheetActions" primary-label="Continue" />
                </div>
              </AppBottomBar>
            </div>
            <div class="os-layer os-layer--bottom"><OsHomeBar /></div>
          </OsSpecimen>
        </div>
      </div>
      <ul class="os-rules">
        <li>It sits above the home bar and carries its own fill down to the edge of the display.</li>
        <li>When the keyboard opens it rides above the keyboard.</li>
        <li>It holds what the page comes to and one button that names the next step, and nothing else.</li>
        <li>A toast appears above it. A pinned bar has a small shadow so content reads as passing under.</li>
      </ul>
    </section>

    <section id="os-navigation" class="os-section">
      <h3>Back and navigation</h3>
      <p class="os-lead">How a person moves between screens, and back. The swipe from the edge plays on its own.</p>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'top', height: 300 }">
              <p class="os-under os-under--top">Flight details</p>
              <span class="os-edge-back os-edge-back--left" aria-hidden="true"><OsIcon name="ios-chevron-left" :size="16" /></span>
              <span v-if="c.platform === 'android'" class="os-edge-back os-edge-back--right" aria-hidden="true"><OsIcon name="ios-chevron-left" :size="16" /></span>
              <div class="os-layer os-layer--top"><OsStatusBar /></div>
            </OsSpecimen>
            <figcaption>
              <strong>{{ c.platform === "ios" ? "Swipe from the left edge" : "Swipe from either edge" }}</strong>
              {{ c.platform === "ios" ? "Only the left edge goes back on iPhone." : "Both edges go back on Android." }} It turns solid when letting go will go back.
            </figcaption>
          </figure>
        </div>
      </div>
      <ul class="os-rules">
        <li>A pushed screen goes back by its Back control or by a swipe from the edge: the left edge on iPhone, either edge on Android.</li>
        <li>Back returns to where the person came from. Close leaves a whole task and returns to where it began.</li>
        <li>A finished step is not replayed by going back: after paying, Back does not return to the payment.</li>
        <li>Every screen has its own address, so it can be opened directly and shared.</li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.os-gallery {
  display: grid;
  gap: 40px;
}
.os-section {
  display: grid;
  gap: 12px;
  scroll-margin-top: 76px;
}
.os-section h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}
.os-lead {
  max-width: 68ch;
  margin: 0;
  font-size: 13px;
  opacity: 0.72;
}
.os-step {
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--app-color-surface);
  color: var(--app-color-text);
  font: var(--app-font-label);
}
.os-swap-enter-active,
.os-swap-leave-active {
  transition:
    opacity var(--app-duration-fast) var(--app-ease-standard),
    transform var(--app-duration-fast) var(--app-ease-standard);
}
.os-swap-enter-from,
.os-swap-leave-to {
  opacity: 0;
  transform: translateY(4px);
}
.os-under {
  margin: 0;
  padding: 16px 20px;
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.os-rules {
  display: grid;
  gap: 6px;
  max-width: 72ch;
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
}
.os-facts {
  display: grid;
  gap: 6px;
  max-width: 72ch;
  margin: 0;
  font-size: 13px;
}
.os-facts div {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr);
  gap: 12px;
}
.os-facts dt {
  font-weight: 600;
}
.os-facts dd {
  margin: 0;
  opacity: 0.8;
}
.os-timeline {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  max-width: 393px;
  font-size: 12px;
  opacity: 0.8;
}
.os-timeline div {
  height: 4px;
  overflow: hidden;
  border-radius: 2px;
  background: #e3e6eb;
}
.os-timeline i {
  display: block;
  height: 100%;
  background: #1f2329;
  transform-origin: left;
  animation: os-drain linear forwards;
}
@keyframes os-drain {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .os-timeline i {
    animation: none;
  }
}
/* iOS on the left, Android on the right, the same for every behaviour (owner, 2026-12-11). */
.os-heads,
.os-pair {
  display: grid;
  gap: 24px;
}
.os-heads {
  position: sticky;
  /* Flush with the top edge of the scrolling page (its own padding is 24px), solid, never see-through. */
  top: -24px;
  z-index: 2;
  padding: 8px 0;
  background: #ffffff;
  box-shadow: 0 1px 0 #e3e6eb;
  font-size: 12px;
}
.os-heads strong {
  margin-right: 4px;
}
.os-col {
  display: grid;
  align-content: start;
  gap: 16px;
}
.os-col figure {
  display: grid;
  gap: 8px;
  margin: 0;
}
.os-col figcaption {
  font-size: 12px;
  opacity: 0.72;
}
.os-col figcaption strong {
  display: block;
}
.os-safe-pad {
  padding: calc(var(--app-safe-top) + 16px) 20px 0;
}
.os-centre {
  display: grid;
  place-items: center;
}
.os-under--top {
  padding-top: calc(var(--app-safe-top) + 12px);
  font: var(--app-font-title, var(--app-font-subhead));
  color: var(--app-color-text);
}
.os-under--low {
  position: absolute;
  right: 0;
  bottom: calc(var(--app-safe-bottom) + 96px);
  left: 0;
}
.os-sheet-text {
  margin: 0 0 16px;
  font: var(--app-font-body);
  color: var(--app-color-text-secondary);
}
/* The phone's toast motion, as the phone plays it. */
.os-toast-slot {
  position: absolute;
  inset: 0;
  z-index: 80;
  transform-origin: 50% calc(100% - var(--app-toast-bottom, 0px) - 32px);
}
.os-toast-enter-active {
  transition:
    opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
}
.os-toast-leave-active {
  transition:
    opacity 420ms cubic-bezier(0.4, 0, 0.6, 1),
    transform 420ms cubic-bezier(0.4, 0, 0.6, 1);
}
.os-toast-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.96);
}
.os-toast-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
/* The page with a bar the Platform pins under it. */
.os-screen {
  display: flex;
  flex-direction: column;
}
.os-screen-scroll {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  flex: 1 1 auto;
  min-height: 0;
}
.os-screen-bottom {
  flex: none;
  z-index: 20;
}
.os-bb {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  padding: 12px 20px;
}
.os-bb-total {
  display: grid;
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.os-bb-total strong {
  font: var(--app-font-headline, var(--app-font-subhead));
  color: var(--app-color-text);
}
/* The phone's back-swipe sign, pulled in from the edge and armed, over and over. */
.os-edge-back {
  position: absolute;
  top: 200px;
  z-index: 58;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 40px;
  border-radius: 999px;
  background: rgb(26 28 25 / 72%);
  color: #ffffff;
  opacity: 0.72;
  animation: os-edge-pull 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}
.os-edge-back--left {
  left: -10px;
}
.os-edge-back--right {
  right: -10px;
  animation-name: os-edge-pull-right;
}
.os-edge-back--right :deep(svg) {
  transform: scaleX(-1);
}
@keyframes os-edge-pull {
  0%, 12% { transform: translateX(0) scale(0.75); background: rgb(26 28 25 / 72%); opacity: 0; }
  20% { opacity: 0.72; }
  55% { transform: translateX(15px) scale(0.96); background: rgb(26 28 25 / 72%); opacity: 0.72; }
  62%, 80% { transform: translateX(18px) scale(1); background: #386a20; opacity: 1; }
  92%, 100% { transform: translateX(0) scale(0.75); opacity: 0; }
}
@keyframes os-edge-pull-right {
  0%, 12% { transform: translateX(0) scale(0.75); background: rgb(26 28 25 / 72%); opacity: 0; }
  20% { opacity: 0.72; }
  55% { transform: translateX(-15px) scale(0.96); background: rgb(26 28 25 / 72%); opacity: 0.72; }
  62%, 80% { transform: translateX(-18px) scale(1); background: #386a20; opacity: 1; }
  92%, 100% { transform: translateX(0) scale(0.75); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .os-edge-back {
    animation: none;
  }
}
</style>
