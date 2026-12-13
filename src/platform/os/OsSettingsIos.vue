<script setup lang="ts">
import { computed, ref } from "vue";
import { useStudioContext } from "../app/context";
import type { OsSettingsRoute } from "./os";
import { iosLocationLabel } from "./osMeta";
import OsIcon from "./OsIcon.vue";

defineOptions({ name: "StudioOsSettingsIos" });

const studio = useStudioContext();
const os = studio.os;

const search = ref("");
const env = computed(() => os.environment.value);
const route = computed(() => os.settingsRoute.value);
const appName = computed(() => studio.pack.name);

const parentLabel = computed(() => {
  const prev = os.settingsStack.value[os.settingsStack.value.length - 2];
  if (prev === "apps") return "Apps";
  if (prev === "app-detail") return appName.value;
  if (prev === "privacy") return "Privacy";
  return "Settings";
});

const subpageTitle = computed(() => {
  const map: Record<OsSettingsRoute, string> = {
    root: "Settings",
    network: "Network",
    wifi: "Wi-Fi",
    cellular: "Cellular",
    focus: "Focus",
    notifications: "Notifications",
    privacy: "Privacy & Security",
    "location-services": "Location Services",
    apps: "Apps",
    "app-detail": appName.value,
    "app-permissions": appName.value,
    "app-location": "Location",
    "app-camera": "Camera",
    "app-notifications": "Notifications",
  };
  return map[route.value] ?? "Settings";
});

const cameraOn = computed(() => os.isPermissionAllowed("camera"));
const notifOn = computed(() => os.isPermissionAllowed("notifications"));
const locationChoice = computed(() => {
  const s = os.permissions.value.location;
  if (s === "while-using" || s === "granted") return "while-using";
  if (s === "once" || s === "not-determined") return "once";
  return "never";
});

function setCamera(on: boolean) {
  os.setPermission("camera", on ? "granted" : "permanently-denied");
}

function setNotifications(on: boolean) {
  os.setPermission("notifications", on ? "granted" : "permanently-denied");
}

function setLocation(choice: "never" | "once" | "while-using") {
  if (choice === "never") os.setPermission("location", "permanently-denied");
  else if (choice === "once") os.setPermission("location", "once");
  else os.setPermission("location", "while-using");
}
</script>

<template>
  <div class="ios-set">
    <!-- Seamless top nav bar matching #f2f2f7 canvas -->
    <header class="ios-nav" :class="{ 'ios-nav--sub': route !== 'root' }">
      <button
        v-if="route !== 'root'"
        type="button"
        class="ios-back"
        @click="os.popSettingsRoute()"
      >
        <OsIcon name="ios-chevron-left" :size="18" />
        <span>{{ parentLabel }}</span>
      </button>
      <span v-else class="ios-nav-spacer" />

      <strong v-if="route !== 'root'" class="ios-nav-title">{{ subpageTitle }}</strong>
      <span class="ios-nav-spacer" />
    </header>

    <div class="oss-scroll">
      <!-- ==================== ROOT: iOS 18 SETTINGS ==================== -->
      <template v-if="route === 'root'">
        <h1 class="ios-large-title">Settings</h1>

        <div class="ios-search">
          <OsIcon name="md-search" :size="15" />
          <input
            v-model="search"
            type="search"
            enterkeyhint="search"
            placeholder="Search"
            aria-label="Search Settings"
          />
        </div>

        <!-- Group 1: Connectivity (Exact iOS 18 order & Apple icon colors) -->
        <div class="ios-group">
          <label class="ios-row">
            <span class="ios-ico ios-ico--orange" aria-hidden="true">
              <OsIcon name="ios-airplane" :size="16" />
            </span>
            <span class="ios-row-label">Airplane Mode</span>
            <input
              type="checkbox"
              class="ios-toggle"
              :checked="env.airplaneMode"
              @change="os.setEnvironment({ airplaneMode: ($event.target as HTMLInputElement).checked })"
            />
          </label>

          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('wifi')">
            <span class="ios-ico ios-ico--blue" aria-hidden="true">
              <OsIcon name="ios-wifi" :size="15" />
            </span>
            <span class="ios-row-label">Wi-Fi</span>
            <span class="ios-row-val">{{ env.wifi && !env.airplaneMode ? "Studio-5G" : "Off" }}</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>

          <label class="ios-row">
            <span class="ios-ico ios-ico--blue" aria-hidden="true">
              <svg width="14" height="16" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 6l8 8-4 4V2l4 4-8 8" />
              </svg>
            </span>
            <span class="ios-row-label">Bluetooth</span>
            <span class="ios-row-val">{{ env.bluetooth ? "On" : "Off" }}</span>
            <input
              type="checkbox"
              class="ios-toggle"
              :checked="env.bluetooth"
              @change="os.setEnvironment({ bluetooth: ($event.target as HTMLInputElement).checked })"
            />
          </label>

          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('cellular')">
            <span class="ios-ico ios-ico--green" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="12" cy="12" r="2" fill="currentColor" />
                <path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9 9 0 0 0 0 13M18.5 5.5a9 9 0 0 1 0 13" />
              </svg>
            </span>
            <span class="ios-row-label">Cellular</span>
            <span class="ios-row-val">{{ env.cellular && !env.airplaneMode ? "5G" : "Off" }}</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>
        </div>

        <!-- Group 2: Notifications, Focus, Privacy & Security -->
        <div class="ios-group">
          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('notifications')">
            <span class="ios-ico ios-ico--red" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 16v-5a6 6 0 1 0-12 0v5l-2 2v1h16v-1l-2-2zm-6 6a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22z" />
              </svg>
            </span>
            <span class="ios-row-label">Notifications</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>

          <label class="ios-row">
            <span class="ios-ico ios-ico--indigo" aria-hidden="true">
              <OsIcon name="ios-moon" :size="14" />
            </span>
            <span class="ios-row-label">Focus · Do Not Disturb</span>
            <input
              type="checkbox"
              class="ios-toggle"
              :checked="env.doNotDisturb"
              @change="os.setEnvironment({ doNotDisturb: ($event.target as HTMLInputElement).checked })"
            />
          </label>

          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('privacy')">
            <span class="ios-ico ios-ico--blue" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" />
              </svg>
            </span>
            <span class="ios-row-label">Privacy &amp; Security</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>
        </div>

        <!-- Group 3: Dedicated iOS 18 Apps section -->
        <div class="ios-group">
          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('apps')">
            <span class="ios-ico ios-ico--apps" aria-hidden="true">
              <span class="ios-apps-dots"><i /><i /><i /><i /></span>
            </span>
            <span class="ios-row-label">Apps</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>
        </div>
      </template>

      <!-- ==================== WI-FI ==================== -->
      <template v-else-if="route === 'wifi'">
        <div class="ios-group">
          <label class="ios-row">
            <span class="ios-row-label">Wi-Fi</span>
            <input
              type="checkbox"
              class="ios-toggle"
              :checked="env.wifi"
              :disabled="env.airplaneMode"
              @change="os.setEnvironment({ wifi: ($event.target as HTMLInputElement).checked })"
            />
          </label>
          <div v-if="env.wifi && !env.airplaneMode" class="ios-row">
            <OsIcon name="ios-check" :size="16" class="ios-check" />
            <span class="ios-row-label">Studio-5G</span>
          </div>
        </div>
        <p v-if="env.airplaneMode" class="ios-footnote">
          Turn off Airplane Mode to join a Wi-Fi network.
        </p>
      </template>

      <!-- ==================== CELLULAR ==================== -->
      <template v-else-if="route === 'cellular'">
        <div class="ios-group">
          <label class="ios-row">
            <span class="ios-row-label">Cellular Data</span>
            <input
              type="checkbox"
              class="ios-toggle"
              :checked="env.cellular"
              :disabled="env.airplaneMode"
              @change="os.setEnvironment({ cellular: ($event.target as HTMLInputElement).checked })"
            />
          </label>
          <div class="ios-row">
            <span class="ios-row-label">Voice &amp; Data</span>
            <span class="ios-row-val">5G Auto</span>
          </div>
        </div>
      </template>

      <!-- ==================== NOTIFICATIONS ==================== -->
      <template v-else-if="route === 'notifications'">
        <div class="ios-sec-header">NOTIFICATION STYLE</div>
        <div class="ios-group">
          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('app-notifications')">
            <span class="ios-app-mini">{{ appName.slice(0, 1) }}</span>
            <span class="ios-row-label">{{ appName }}</span>
            <span class="ios-row-val">{{ notifOn ? "Banners, Badges" : "Off" }}</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>
        </div>
      </template>

      <!-- ==================== PRIVACY & SECURITY ==================== -->
      <template v-else-if="route === 'privacy'">
        <div class="ios-group">
          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('location-services')">
            <span class="ios-ico ios-ico--blue" aria-hidden="true">
              <OsIcon name="ios-location" :size="14" />
            </span>
            <span class="ios-row-label">Location Services</span>
            <span class="ios-row-val">{{ env.locationServices ? "On" : "Off" }}</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>
          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('app-detail')">
            <span class="ios-ico ios-ico--gray" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 8h3l2-2h6l2 2h3v11H4z" />
                <circle cx="12" cy="13.5" r="3" />
              </svg>
            </span>
            <span class="ios-row-label">Camera</span>
            <span class="ios-row-val">{{ cameraOn ? "1 App" : "0 Apps" }}</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>
        </div>
      </template>

      <!-- ==================== LOCATION SERVICES ==================== -->
      <template v-else-if="route === 'location-services'">
        <div class="ios-group">
          <label class="ios-row">
            <span class="ios-row-label">Location Services</span>
            <input
              type="checkbox"
              class="ios-toggle"
              :checked="env.locationServices"
              @change="os.setEnvironment({ locationServices: ($event.target as HTMLInputElement).checked })"
            />
          </label>
        </div>
        <p class="ios-footnote">
          Location Services uses GPS, Bluetooth, crowd-sourced Wi-Fi hotspots, and cell towers to determine your approximate location.
        </p>
        <div v-if="env.locationServices" class="ios-group">
          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('app-location')">
            <span class="ios-app-mini">{{ appName.slice(0, 1) }}</span>
            <span class="ios-row-label">{{ appName }}</span>
            <span class="ios-row-val">{{ iosLocationLabel(os) }}</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>
        </div>
      </template>

      <!-- ==================== APPS LIST (iOS 18) ==================== -->
      <template v-else-if="route === 'apps'">
        <div class="ios-sec-header">{{ appName.slice(0, 1).toUpperCase() }}</div>
        <div class="ios-group">
          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('app-detail')">
            <span class="ios-app-mini">{{ appName.slice(0, 1) }}</span>
            <span class="ios-row-label">{{ appName }}</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>
        </div>
      </template>

      <!-- ==================== APP DETAIL: ALLOW MERO TO ACCESS ==================== -->
      <template v-else-if="route === 'app-detail' || route === 'app-permissions'">
        <div class="ios-sec-header">ALLOW {{ appName.toUpperCase() }} TO ACCESS</div>
        <div class="ios-group">
          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('app-location')">
            <span class="ios-ico ios-ico--blue" aria-hidden="true">
              <OsIcon name="ios-location" :size="14" />
            </span>
            <span class="ios-row-label">Location</span>
            <span class="ios-row-val">{{ iosLocationLabel(os) }}</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>

          <label class="ios-row">
            <span class="ios-ico ios-ico--gray" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 8h3l2-2h6l2 2h3v11H4z" />
                <circle cx="12" cy="13.5" r="3" />
              </svg>
            </span>
            <span class="ios-row-label">Camera</span>
            <input
              type="checkbox"
              class="ios-toggle"
              :checked="cameraOn"
              @change="setCamera(($event.target as HTMLInputElement).checked)"
            />
          </label>

          <button type="button" class="ios-row ios-row--tap" @click="os.pushSettingsRoute('app-notifications')">
            <span class="ios-ico ios-ico--red" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 16v-5a6 6 0 1 0-12 0v5l-2 2v1h16v-1l-2-2zm-6 6a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22z" />
              </svg>
            </span>
            <span class="ios-row-label">Notifications</span>
            <span class="ios-row-val">{{ notifOn ? "Banners, Badges" : "Off" }}</span>
            <OsIcon name="ios-chevron-right" :size="14" class="ios-chev" />
          </button>
        </div>
      </template>

      <!-- ==================== APP LOCATION (Exact Apple HIG wording) ==================== -->
      <template v-else-if="route === 'app-location'">
        <div class="ios-sec-header">ALLOW LOCATION ACCESS</div>
        <div class="ios-group">
          <button type="button" class="ios-row ios-row--tap" @click="setLocation('never')">
            <span class="ios-row-label">Never</span>
            <OsIcon v-if="locationChoice === 'never'" name="ios-check" :size="16" class="ios-check" />
          </button>
          <button type="button" class="ios-row ios-row--tap" @click="setLocation('once')">
            <span class="ios-row-label">Ask Next Time Or When I Share</span>
            <OsIcon v-if="locationChoice === 'once'" name="ios-check" :size="16" class="ios-check" />
          </button>
          <button type="button" class="ios-row ios-row--tap" @click="setLocation('while-using')">
            <span class="ios-row-label">While Using the App</span>
            <OsIcon v-if="locationChoice === 'while-using'" name="ios-check" :size="16" class="ios-check" />
          </button>
        </div>

        <div class="ios-group">
          <label class="ios-row">
            <span class="ios-row-label">Precise Location</span>
            <input
              type="checkbox"
              class="ios-toggle"
              :checked="env.preciseLocation"
              @change="os.setEnvironment({ preciseLocation: ($event.target as HTMLInputElement).checked })"
            />
          </label>
        </div>
        <p class="ios-footnote">
          Allows apps to use your specific location. With this setting off, apps can only determine your approximate location.
        </p>
      </template>

      <!-- ==================== APP NOTIFICATIONS ==================== -->
      <template v-else-if="route === 'app-notifications'">
        <div class="ios-group">
          <label class="ios-row">
            <span class="ios-row-label">Allow Notifications</span>
            <input
              type="checkbox"
              class="ios-toggle"
              :checked="notifOn"
              @change="setNotifications(($event.target as HTMLInputElement).checked)"
            />
          </label>
        </div>
        <p class="ios-footnote">
          Notifications may include alerts, sounds, and icon badges.
        </p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.ios-set {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding-bottom: 28px;
  background: #f2f2f7;
  color: #111827;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif;
}
.ios-nav {
  flex: none;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  /* Starts under the status bar: the phone's top safe area. */
  padding: var(--os-safe-top, 46px) 10px 6px;
  background: #f2f2f7;
}
.ios-nav--sub {
  border-bottom: 0.5px solid rgb(60 60 67 / 18%);
}
.ios-back {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 4px 4px;
  border: 0;
  background: transparent;
  color: #007aff;
  font-size: 15px;
  font-weight: 400;
  cursor: pointer;
  justify-self: start;
}
.ios-nav-title {
  font-size: 15.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.ios-nav-spacer {
  min-width: 12px;
}
.oss-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: none;
  padding: 4px 16px 28px;
  display: grid;
  align-content: start;
  gap: 14px;
}
.oss-scroll::-webkit-scrollbar {
  display: none;
}
.ios-large-title {
  margin: 0;
  font-size: 31px;
  font-weight: 700;
  letter-spacing: -0.025em;
}
.ios-search {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 11px;
  border-radius: 10px;
  background: rgb(118 118 128 / 12%);
  color: #6b7280;
}
.ios-search input {
  width: 100%;
  border: 0;
  background: transparent;
  color: #111827;
  font-size: 15px;
  outline: none;
}
.ios-sec-header {
  margin: 4px 0 -8px;
  padding: 0 12px;
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0.02em;
  color: #6b7280;
}
.ios-footnote {
  margin: -6px 0 0;
  padding: 0 12px;
  font-size: 12px;
  line-height: 1.4;
  color: #6b7280;
}
.ios-group {
  border-radius: 11px;
  background: #ffffff;
  overflow: hidden;
}
.ios-row {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 44px;
  padding: 7px 14px;
  border: 0;
  border-bottom: 0.5px solid rgb(60 60 67 / 14%);
  background: transparent;
  color: #111827;
  text-align: left;
  cursor: pointer;
}
.ios-row:last-child {
  border-bottom: 0;
}
.ios-row--tap:active {
  background: #e5e5ea;
}
.ios-row-label {
  flex: 1;
  font-size: 15px;
  font-weight: 400;
}
.ios-row-val {
  font-size: 14.5px;
  color: #8e8e93;
}
.ios-chev {
  flex: none;
  color: #c7c7cc;
}
.ios-check {
  flex: none;
  color: #007aff;
}
.ios-ico {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  color: #ffffff;
  font-size: 13px;
}
.ios-ico--orange {
  background: #ff9500;
}
.ios-ico--blue {
  background: #007aff;
}
.ios-ico--green {
  background: #34c759;
}
.ios-ico--red {
  background: #ff3b30;
}
.ios-ico--indigo {
  background: #5856d6;
}
.ios-ico--gray {
  background: #8e8e93;
}
.ios-ico--apps {
  background: #e5e5ea;
}
.ios-apps-dots {
  display: grid;
  grid-template-columns: repeat(2, 6px);
  gap: 3px;
}
.ios-apps-dots i {
  display: block;
  width: 6px;
  height: 6px;
  border-radius: 2px;
}
.ios-apps-dots i:nth-child(1) {
  background: #007aff;
}
.ios-apps-dots i:nth-child(2) {
  background: #34c759;
}
.ios-apps-dots i:nth-child(3) {
  background: #ff9500;
}
.ios-apps-dots i:nth-child(4) {
  background: #ff3b30;
}
.ios-app-mini {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: linear-gradient(155deg, #14b8a6, #065f46);
  color: #ffffff;
  font-size: 13px;
  font-weight: 800;
}
.ios-toggle {
  appearance: none;
  -webkit-appearance: none;
  position: relative;
  width: 48px;
  height: 28px;
  border-radius: 999px;
  background: #e9e9eb;
  flex: none;
  cursor: pointer;
  transition: background-color 160ms ease;
}
.ios-toggle::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 2px 5px rgb(0 0 0 / 20%);
  transition: transform 160ms ease;
}
.ios-toggle:checked {
  background: #34c759;
}
.ios-toggle:checked::after {
  transform: translateX(20px);
}
.ios-toggle:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
