<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../app/context";
import { DEFAULT_DEVICES } from "../../app/devices";
import { BODY_INSET } from "../../device/previewScale";
import { BANNER_MS } from "../os";
import OsStatusBar from "../OsStatusBar.vue";
import OsHomeBar from "../OsHomeBar.vue";
import OsKeyboard from "../OsKeyboard.vue";
import OsTypingField from "./OsTypingField.vue";
import OsPermissionDialog from "../OsPermissionDialog.vue";
import OsNotificationBanner from "../OsNotificationBanner.vue";
import OsHomeScreen from "../OsHomeScreen.vue";
import OsSettingsScreen from "../OsSettingsScreen.vue";
import OsTaskSwitcher from "../OsTaskSwitcher.vue";
import OsSpecimen from "./OsSpecimen.vue";
import { SPECIMEN_SCALE, specimenColumns } from "./specimenDevice";

/**
 * The parts of the phone the OS draws, each as iOS draws it (left) and as Android draws it
 * (right), side by side (owner, 2026-12-11). Each specimen is the real part, mounted in a phone
 * of that platform with its own sample state; nothing here changes the phone in Build.
 */
defineOptions({ name: "OsPartsGallery" });

const studio = useStudioContext();
const columns = computed(() => specimenColumns(studio.device.value));
/** Both columns as wide as their phones at the shared scale, so the headings sit over them. */
const pairStyle = computed(() => ({ gridTemplateColumns: columns.value.map((c) => `${c.width}px`).join(" ") }));
/** Both phones drawn at one width, the iPhone's (owner, 2026-12-11: "make phone sample size same
 *  for this sample. we have no frame so its ok"): the Android phone is scaled up to match. */
const sameWidth = computed(() => columns.value[0].width);
const sameSizeStyle = computed(() => ({ gridTemplateColumns: `${sameWidth.value}px ${sameWidth.value}px` }));
function sameSizeScale(c: (typeof columns.value)[number]) {
  return (sameWidth.value / c.width) * SPECIMEN_SCALE;
}
const locationPrompt = {
  permission: "location" as const,
  reason: "To show the airports near you.",
  isFirstPrompt: true,
  isSecondPrompt: false,
  priorStatus: "not-determined" as const,
};
const sampleBanner = { title: "Boarding now · MR 412", body: "Go to gate E24. Seat 6A, Group 1." };
</script>

<template>
  <div class="os-gallery">
    <div class="os-heads" :style="pairStyle" aria-hidden="true">
      <span v-for="c in columns" :key="c.platform"><strong>{{ c.label }}</strong> {{ c.device }}</span>
    </div>

    <section id="os-status-bar" class="os-section">
      <h3>Status bar</h3>
      <p class="os-lead">The clock, signal and battery, drawn by the OS over the top of every app.</p>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'top', height: 72 }">
              <div class="os-layer os-layer--top"><OsStatusBar /></div>
            </OsSpecimen>
            <figcaption><strong>On a light page</strong> Dark marks.</figcaption>
          </figure>
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'top', height: 72 }" backdrop="dark">
              <div class="os-layer os-layer--top"><OsStatusBar light /></div>
            </OsSpecimen>
            <figcaption><strong>On a dark page or a photo</strong> Light marks.</figcaption>
          </figure>
        </div>
      </div>
      <ul class="os-rules">
        <li>A page never draws its own clock or battery, and never places a control under them.</li>
        <li>A page's surface runs up under the status bar; its content starts below the safe top.</li>
        <li>A page says whether it sits on dark or light so the marks stay readable; the OS switches them.</li>
      </ul>
    </section>

    <section id="os-home-bar" class="os-section">
      <h3>Home bar</h3>
      <p class="os-lead">The bar at the bottom edge. Dragging it up goes Home; a longer drag opens the app switcher.</p>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <OsSpecimen :platform="c.platform" :crop="{ from: 'bottom', height: 64 }">
            <div class="os-layer os-layer--bottom"><OsHomeBar /></div>
          </OsSpecimen>
        </div>
      </div>
      <ul class="os-rules">
        <li>Content and buttons never sit under it. A pinned bottom bar carries its own fill down behind it.</li>
        <li>On the iPhone home screen it is not shown, as on a real iPhone; the drag still works.</li>
      </ul>
    </section>

    <section id="os-keyboard" class="os-section">
      <h3>Keyboard</h3>
      <p class="os-lead">Rises when a text field is tapped. The OS owns it; a page only says what kind of text a field takes.</p>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'bottom', height: 440 }" :keyboard="{ type: 'default', enterKeyHint: 'next' }" interactive>
              <div class="os-layer"><OsTypingField placeholder="Your name" /></div>
            </OsSpecimen>
            <figcaption><strong>Letters</strong> Try it: tap the field or the keys. Return key from what comes next: Next.</figcaption>
          </figure>
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'bottom', height: 390 }" :keyboard="{ type: 'number', enterKeyHint: 'done' }" interactive>
              <div class="os-layer"><OsTypingField placeholder="Booking code" numeric /></div>
            </OsSpecimen>
            <figcaption><strong>Numbers</strong> Try it: for a field that takes digits only.</figcaption>
          </figure>
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'bottom', height: 380 }" :keyboard="{ type: 'default', enterKeyHint: 'next' }" loop>
              <div class="os-layer"><OsKeyboard /></div>
            </OsSpecimen>
            <figcaption><strong>In and out</strong> Plays on its own: rises when a field is tapped, falls when it closes.</figcaption>
          </figure>
        </div>
      </div>
      <dl class="os-facts">
        <div><dt>Opens</dt><dd>When a field takes focus, unless a hardware keyboard is set in the device controls</dd></div>
        <div><dt>Kind</dt><dd>From the field: letters, numbers, email, phone; the return key from what comes next (Next, Done, Search)</dd></div>
        <div><dt>The page</dt><dd>The focused field scrolls into view; the bottom bar rides above the keyboard</dd></div>
        <div><dt>Closes</dt><dd>On Done, on leaving the field, or when the page is dragged</dd></div>
      </dl>
      <ul class="os-rules">
        <li>A page never draws a keyboard or moves itself to make room: the Platform does both.</li>
        <li>A sheet with a field stays above the keyboard with its buttons in reach.</li>
      </ul>
    </section>

    <section id="os-permission" class="os-section">
      <h3>Permission dialog</h3>
      <p class="os-lead">The OS asks, in its own words and its own box, when an app first needs the camera, location or notifications.</p>
      <div class="os-pair" :style="sameSizeStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <OsSpecimen :platform="c.platform" :prompt="locationPrompt" :scale="sameSizeScale(c)">
            <div class="os-layer os-layer--top"><OsStatusBar /></div>
            <OsPermissionDialog />
          </OsSpecimen>
        </div>
      </div>
      <dl class="os-facts">
        <div><dt>Starts</dt><dd>Allowed, so the main path works with no setup. "Fresh install" in the device controls gives the never-asked state</dd></div>
        <div><dt>Never asked</dt><dd>The first request shows the dialog</dd></div>
        <div><dt>iPhone, declined</dt><dd>Never asked again. The app can only point to Settings</dd></div>
        <div><dt>Android, declined once</dt><dd>May ask once more, after saying why. A second no is final</dd></div>
        <div><dt>Blocked</dt><dd>The app explains what is missing and offers Settings; it does not pretend to work</dd></div>
      </dl>
      <ul class="os-rules">
        <li>A page asks only at the moment the feature is used, never on launch.</li>
        <li>A page never draws its own permission box and never asks twice in a row.</li>
      </ul>
    </section>

    <section id="os-notification" class="os-section">
      <h3>Notification banner</h3>
      <p class="os-lead">
        A message from outside the app's current screen. It drops from the top over whatever is showing and lifts away
        after {{ (BANNER_MS / 1000).toFixed(1) }} s.
      </p>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'top', height: 190 }" :banner="sampleBanner">
              <div class="os-layer os-layer--top"><OsStatusBar /></div>
              <OsNotificationBanner />
            </OsSpecimen>
            <figcaption><strong>Shown</strong> As it sits while it is on screen.</figcaption>
          </figure>
          <figure>
            <OsSpecimen :platform="c.platform" :crop="{ from: 'top', height: 190 }" :banner="sampleBanner" loop>
              <div class="os-layer os-layer--top"><OsStatusBar /></div>
              <OsNotificationBanner />
            </OsSpecimen>
            <figcaption><strong>In and out</strong> Plays on its own: drops in, stays {{ (BANNER_MS / 1000).toFixed(1) }} s, lifts away.</figcaption>
          </figure>
        </div>
      </div>
      <ul class="os-rules">
        <li>It shows only when notifications are allowed and Do Not Disturb is off.</li>
        <li>It carries the app's name and icon, a title and one line. The app says the same thing in its own screen too.</li>
        <li>It is for what happened elsewhere (a gate change, a payment confirmed). What the person just did gets a toast.</li>
      </ul>
    </section>

    <section id="os-home" class="os-section">
      <h3>Home screen, Settings, app switcher</h3>
      <p class="os-lead">Where the app lives on the phone. Reached with the home bar or the Home button in the toolbar.</p>
      <h4 class="os-sub">Home screen</h4>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <OsSpecimen :platform="c.platform" surface="home" backdrop="none">
            <div class="os-layer"><OsHomeScreen /></div>
            <!-- The same rule as the phone: light marks over the dark iOS wallpaper, dark over Android's light one. -->
            <div class="os-layer os-layer--top"><OsStatusBar :light="c.platform === 'ios'" /></div>
            <div v-if="c.platform === 'android'" class="os-layer os-layer--bottom"><OsHomeBar /></div>
          </OsSpecimen>
        </div>
      </div>
      <h4 class="os-sub">Settings</h4>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <OsSpecimen :platform="c.platform" surface="settings" backdrop="none">
            <div class="os-layer"><OsSettingsScreen /></div>
            <div class="os-layer os-layer--top"><OsStatusBar /></div>
            <div class="os-layer os-layer--bottom"><OsHomeBar /></div>
          </OsSpecimen>
        </div>
      </div>
      <h4 class="os-sub">App switcher</h4>
      <div class="os-pair" :style="pairStyle">
        <div v-for="c in columns" :key="c.platform" class="os-col">
          <OsSpecimen :platform="c.platform" surface="switcher" backdrop="none">
            <div class="os-layer"><OsTaskSwitcher /></div>
            <div class="os-layer os-layer--top"><OsStatusBar :light="c.platform === 'ios'" /></div>
          </OsSpecimen>
        </div>
      </div>
      <ul class="os-rules">
        <li>The app's icon and short name come from the app itself. A badge shows on it when notifications are allowed.</li>
        <li>Settings holds the app's permissions and the phone's switches (Airplane Mode, Wi-Fi, Do Not Disturb, Location). Changing one there changes it for the app at once.</li>
        <li>Closing the app in the switcher ends it: a permission given "once" is forgotten, as on a real phone.</li>
      </ul>
    </section>

    <section id="os-body" class="os-section">
      <h3>Phone body and devices</h3>
      <p class="os-lead">
        The body is the Platform's: a metal band, a black glass border and side buttons where each platform has them.
        It reaches {{ BODY_INSET }} past the display on every side (the iPhone SE more above and below, for its home button), and its corners follow the display's.
      </p>
      <table class="os-table">
        <thead>
          <tr><th>Device</th><th>Platform</th><th>Display</th><th>Corner</th></tr>
        </thead>
        <tbody>
          <tr v-for="d in DEFAULT_DEVICES" :key="d.id">
            <td>{{ d.name }}</td>
            <td>{{ d.platform === "android" ? "Android" : "iOS" }}</td>
            <td>{{ d.w }} × {{ d.h }}</td>
            <td>{{ d.radius ?? "—" }}</td>
          </tr>
        </tbody>
      </table>
      <ul class="os-rules">
        <li>The display never changes size for the body. A page never draws into the display's corners: it is clipped there, as on the phone.</li>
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
/* iOS on the left, Android on the right, the same for every part (owner, 2026-12-11). */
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
  opacity: 1;
}
.os-sub {
  margin: 8px 0 0;
  font-size: 13px;
  font-weight: 600;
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
  max-width: 76ch;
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
.os-table {
  width: 100%;
  max-width: 560px;
  border-collapse: collapse;
  font-size: 13px;
}
.os-table th,
.os-table td {
  padding: 6px 10px 6px 0;
  border-bottom: 1px solid #e3e6eb;
  text-align: left;
}
.os-table th {
  font-weight: 600;
}
</style>
