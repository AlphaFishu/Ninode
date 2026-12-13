<script setup lang="ts">
import { computed, ref } from "vue";
import { useStudioContext } from "../app/context";
import type { OsPermissionKind, OsSettingsRoute } from "./os";
import { androidPermissionShort } from "./osMeta";
import OsIcon from "./OsIcon.vue";

defineOptions({ name: "StudioOsSettingsAndroid" });

const studio = useStudioContext();
const os = studio.os;

const search = ref("");
const env = computed(() => os.environment.value);
const route = computed(() => os.settingsRoute.value);
const appName = computed(() => studio.pack.name);

const pageTitle = computed(() => {
  const map: Record<OsSettingsRoute, string> = {
    root: "Settings",
    network: "Network & internet",
    wifi: "Internet",
    cellular: "Mobile network",
    focus: "Do Not Disturb",
    notifications: "Notifications",
    privacy: "Privacy",
    "location-services": "Location",
    apps: "Apps",
    "app-detail": "App info",
    "app-permissions": "App permissions",
    "app-location": "Location permission",
    "app-camera": "Camera permission",
    "app-notifications": "App notifications",
  };
  return map[route.value] ?? "Settings";
});

const networkSummary = computed(() => {
  if (env.value.airplaneMode) return "Airplane mode";
  if (env.value.wifi && env.value.cellular) return "Studio-5G · 5G";
  if (env.value.wifi) return "Studio-5G";
  if (env.value.cellular) return "5G";
  return "No internet";
});

const permRows = computed(() => {
  const kinds: { kind: OsPermissionKind; label: string; route: OsSettingsRoute }[] = [
    { kind: "camera", label: "Camera", route: "app-camera" },
    { kind: "location", label: "Location", route: "app-location" },
    { kind: "notifications", label: "Notifications", route: "app-notifications" },
  ];
  const allowed = kinds.filter((k) => os.isPermissionAllowed(k.kind));
  const notAllowed = kinds.filter((k) => !os.isPermissionAllowed(k.kind));
  return { allowed, notAllowed };
});

const permissionsSubtitle = computed(() => {
  const names = permRows.value.allowed.map((x) => x.label);
  return names.length ? names.join(", ") : "No permissions allowed";
});

function radioValue(kind: "camera" | "location"): "while-using" | "once" | "denied" {
  const s = os.permissions.value[kind];
  if (s === "while-using" || s === "granted") return "while-using";
  if (s === "once") return "once";
  return "denied";
}

function setRadio(kind: "camera" | "location", choice: "while-using" | "once" | "denied") {
  if (choice === "while-using") {
    os.setPermission(kind, kind === "location" ? "while-using" : "granted");
  } else if (choice === "once") {
    os.setPermission(kind, "once");
  } else {
    os.setPermission(kind, "permanently-denied");
  }
}

function forceStopApp() {
  os.killApp("app");
  studio.runFromStart();
}
</script>

<template>
  <div class="md-set">
    <!-- Seamless Material You top app bar -->
    <header class="md-nav">
      <button
        v-if="route !== 'root'"
        type="button"
        class="md-back"
        aria-label="Back"
        @click="os.popSettingsRoute()"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M19 12H5M11 6l-6 6 6 6" />
        </svg>
      </button>
      <span v-if="route !== 'root'" class="md-nav-title">{{ pageTitle }}</span>
    </header>

    <div class="oss-scroll">
      <!-- ==================== ROOT: ANDROID 15 PIXEL SETTINGS ==================== -->
      <template v-if="route === 'root'">
        <div class="md-search">
          <OsIcon name="md-search" :size="18" />
          <input
            v-model="search"
            type="search"
            enterkeyhint="search"
            placeholder="Search settings"
            aria-label="Search settings"
          />
        </div>

        <h1 class="md-title">Settings</h1>

        <div class="md-list">
          <button type="button" class="md-item" @click="os.pushSettingsRoute('network')">
            <span class="md-ico" aria-hidden="true">
              <OsIcon name="md-wifi" :size="18" />
            </span>
            <span class="md-item-copy">
              <strong>Network &amp; internet</strong>
              <small>{{ networkSummary }}</small>
            </span>
          </button>

          <button type="button" class="md-item" @click="os.pushSettingsRoute('apps')">
            <span class="md-ico" aria-hidden="true">
              <OsIcon name="md-grid" :size="18" />
            </span>
            <span class="md-item-copy">
              <strong>Apps</strong>
              <small>Recently opened · {{ appName }}</small>
            </span>
          </button>

          <button type="button" class="md-item" @click="os.pushSettingsRoute('notifications')">
            <span class="md-ico" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 16v-5a6 6 0 1 0-12 0v5l-2 2v1h16v-1l-2-2zm-6 6a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22z" />
              </svg>
            </span>
            <span class="md-item-copy">
              <strong>Notifications</strong>
              <small>{{ env.doNotDisturb ? "Do Not Disturb is on" : "Notification history, Do Not Disturb" }}</small>
            </span>
          </button>

          <button type="button" class="md-item" @click="os.pushSettingsRoute('location-services')">
            <span class="md-ico" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z" />
                <circle cx="12" cy="11" r="2.2" />
              </svg>
            </span>
            <span class="md-item-copy">
              <strong>Location</strong>
              <small>{{ env.locationServices ? "On · 1 app has access" : "Off" }}</small>
            </span>
          </button>
        </div>
      </template>

      <!-- ==================== NETWORK & INTERNET ==================== -->
      <template v-else-if="route === 'network'">
        <div class="md-card">
          <label class="md-switch-row">
            <span class="md-item-copy">
              <strong>Wi-Fi</strong>
              <small>{{ env.wifi && !env.airplaneMode ? "Studio-5G connected" : "Off" }}</small>
            </span>
            <input
              type="checkbox"
              class="md-switch"
              :checked="env.wifi"
              :disabled="env.airplaneMode"
              @change="os.setEnvironment({ wifi: ($event.target as HTMLInputElement).checked })"
            />
          </label>
          <label class="md-switch-row">
            <span class="md-item-copy">
              <strong>Mobile data</strong>
              <small>{{ env.cellular && !env.airplaneMode ? "5G" : "Off" }}</small>
            </span>
            <input
              type="checkbox"
              class="md-switch"
              :checked="env.cellular"
              :disabled="env.airplaneMode"
              @change="os.setEnvironment({ cellular: ($event.target as HTMLInputElement).checked })"
            />
          </label>
          <label class="md-switch-row">
            <span class="md-item-copy">
              <strong>Airplane mode</strong>
              <small>Disable Wi-Fi and mobile network</small>
            </span>
            <input
              type="checkbox"
              class="md-switch"
              :checked="env.airplaneMode"
              @change="os.setEnvironment({ airplaneMode: ($event.target as HTMLInputElement).checked })"
            />
          </label>
        </div>
      </template>

      <!-- ==================== NOTIFICATIONS ==================== -->
      <template v-else-if="route === 'notifications'">
        <div class="md-card">
          <label class="md-switch-row">
            <span class="md-item-copy">
              <strong>Do Not Disturb</strong>
              <small>{{ env.doNotDisturb ? "On · Muting alerts" : "Off" }}</small>
            </span>
            <input
              type="checkbox"
              class="md-switch"
              :checked="env.doNotDisturb"
              @change="os.setEnvironment({ doNotDisturb: ($event.target as HTMLInputElement).checked })"
            />
          </label>
        </div>
        <div class="md-sec">App settings</div>
        <div class="md-card">
          <button type="button" class="md-item md-item--in-card" @click="os.pushSettingsRoute('app-notifications')">
            <span class="md-app-mini">{{ appName.slice(0, 1) }}</span>
            <span class="md-item-copy">
              <strong>{{ appName }}</strong>
              <small>{{ androidPermissionShort(os, "notifications") }}</small>
            </span>
          </button>
        </div>
      </template>

      <!-- ==================== LOCATION ==================== -->
      <template v-else-if="route === 'location-services'">
        <label class="md-master-banner">
          <strong>Use location</strong>
          <input
            type="checkbox"
            class="md-switch"
            :checked="env.locationServices"
            @change="os.setEnvironment({ locationServices: ($event.target as HTMLInputElement).checked })"
          />
        </label>
        <div class="md-sec">App location permissions</div>
        <div class="md-card">
          <button type="button" class="md-item md-item--in-card" @click="os.pushSettingsRoute('app-location')">
            <span class="md-app-mini">{{ appName.slice(0, 1) }}</span>
            <span class="md-item-copy">
              <strong>{{ appName }}</strong>
              <small>{{ androidPermissionShort(os, "location") }}</small>
            </span>
          </button>
        </div>
      </template>

      <!-- ==================== APPS LIST ==================== -->
      <template v-else-if="route === 'apps'">
        <div class="md-sec">Recently opened apps</div>
        <div class="md-card">
          <button type="button" class="md-item md-item--in-card" @click="os.pushSettingsRoute('app-detail')">
            <span class="md-app-mini">{{ appName.slice(0, 1) }}</span>
            <span class="md-item-copy">
              <strong>{{ appName }}</strong>
              <small>Just now</small>
            </span>
          </button>
        </div>
      </template>

      <!-- ==================== APP INFO (Exact Android 15 layout) ==================== -->
      <template v-else-if="route === 'app-detail'">
        <div class="md-app-hero">
          <span class="md-app-hero-ico">{{ appName.slice(0, 1) }}</span>
          <strong>{{ appName }}</strong>
          <small>version 1.0.0</small>
        </div>

        <div class="md-app-actions">
          <button type="button" class="md-act-btn" @click="os.openApp()">
            <span>Open</span>
          </button>
          <button type="button" class="md-act-btn" @click="forceStopApp">
            <span>Force stop</span>
          </button>
        </div>

        <div class="md-card">
          <button type="button" class="md-item md-item--in-card" @click="os.pushSettingsRoute('app-notifications')">
            <span class="md-item-copy">
              <strong>Notifications</strong>
              <small>{{ os.isPermissionAllowed("notifications") ? "Allowed" : "Off" }}</small>
            </span>
          </button>
          <button type="button" class="md-item md-item--in-card" @click="os.pushSettingsRoute('app-permissions')">
            <span class="md-item-copy">
              <strong>Permissions</strong>
              <small>{{ permissionsSubtitle }}</small>
            </span>
          </button>
        </div>
      </template>

      <!-- ==================== APP PERMISSIONS (Allowed / Not allowed) ==================== -->
      <template v-else-if="route === 'app-permissions'">
        <div class="md-perm-app-tag">
          <span class="md-app-mini">{{ appName.slice(0, 1) }}</span>
          <strong>{{ appName }}</strong>
        </div>

        <div class="md-sec">Allowed</div>
        <div class="md-card">
          <button
            v-for="item in permRows.allowed"
            :key="item.kind"
            type="button"
            class="md-item md-item--in-card"
            @click="os.pushSettingsRoute(item.route)"
          >
            <span class="md-item-copy">
              <strong>{{ item.label }}</strong>
              <small>{{ androidPermissionShort(os, item.kind) }}</small>
            </span>
          </button>
          <div v-if="!permRows.allowed.length" class="md-empty-row">No permissions allowed</div>
        </div>

        <div class="md-sec">Not allowed</div>
        <div class="md-card">
          <button
            v-for="item in permRows.notAllowed"
            :key="item.kind"
            type="button"
            class="md-item md-item--in-card"
            @click="os.pushSettingsRoute(item.route)"
          >
            <span class="md-item-copy">
              <strong>{{ item.label }}</strong>
              <small>{{ androidPermissionShort(os, item.kind) }}</small>
            </span>
          </button>
          <div v-if="!permRows.notAllowed.length" class="md-empty-row">All permissions allowed</div>
        </div>
      </template>

      <!-- ==================== CAMERA / LOCATION PERMISSION RADIO ==================== -->
      <template v-else-if="route === 'app-camera' || route === 'app-location'">
        <div class="md-sec">
          {{ route === "app-camera" ? "Camera access for this app" : "Location access for this app" }}
        </div>
        <div class="md-card">
          <label
            v-for="opt in ([
              { id: 'while-using', label: 'Allow only while using the app' },
              { id: 'once', label: 'Ask every time' },
              { id: 'denied', label: 'Don’t allow' },
            ] as const)"
            :key="opt.id"
            class="md-radio-row"
          >
            <input
              type="radio"
              :name="route"
              :checked="radioValue(route === 'app-camera' ? 'camera' : 'location') === opt.id"
              @change="setRadio(route === 'app-camera' ? 'camera' : 'location', opt.id)"
            />
            <span>{{ opt.label }}</span>
          </label>
        </div>

        <div v-if="route === 'app-location'" class="md-card">
          <label class="md-switch-row">
            <span class="md-item-copy">
              <strong>Use precise location</strong>
              <small>When off, app only sees approximate area</small>
            </span>
            <input
              type="checkbox"
              class="md-switch"
              :checked="env.preciseLocation"
              @change="os.setEnvironment({ preciseLocation: ($event.target as HTMLInputElement).checked })"
            />
          </label>
        </div>
      </template>

      <!-- ==================== APP NOTIFICATIONS ==================== -->
      <template v-else-if="route === 'app-notifications'">
        <label class="md-master-banner">
          <strong>All {{ appName }} notifications</strong>
          <input
            type="checkbox"
            class="md-switch"
            :checked="os.isPermissionAllowed('notifications')"
            @change="
              os.setPermission(
                'notifications',
                ($event.target as HTMLInputElement).checked ? 'granted' : 'permanently-denied',
              )
            "
          />
        </label>
      </template>
    </div>
  </div>
</template>

<style scoped>
.md-set {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding-bottom: 24px;
  background: #f3f7f0;
  color: #1a1c19;
  font-family: "Roboto", "Google Sans", system-ui, sans-serif;
}
.md-nav {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 42px 12px 6px;
  background: #f3f7f0;
}
.md-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #1a1c19;
  cursor: pointer;
}
.md-back:active {
  background: rgb(0 0 0 / 6%);
}
.md-nav-title {
  font-size: 19px;
  font-weight: 500;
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
.md-search {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 46px;
  padding: 0 16px;
  border-radius: 999px;
  background: #ffffff;
  color: #43483f;
  box-shadow: 0 1px 3px rgb(0 0 0 / 6%);
}
.md-search input {
  width: 100%;
  border: 0;
  background: transparent;
  color: #1a1c19;
  font-size: 14.5px;
  outline: none;
}
.md-title {
  margin: 4px 0 0;
  font-size: 30px;
  font-weight: 400;
  letter-spacing: -0.015em;
}
.md-sec {
  margin-top: 2px;
  padding: 0 4px;
  font-size: 12.5px;
  font-weight: 600;
  color: #386a20;
}
.md-list {
  display: grid;
  gap: 4px;
}
.md-card {
  border-radius: 22px;
  background: #ffffff;
  overflow: hidden;
}
.md-item {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 13px 6px;
  border: 0;
  border-radius: 16px;
  background: transparent;
  color: #1a1c19;
  text-align: left;
  cursor: pointer;
}
.md-item--in-card {
  padding: 14px 16px;
  border-radius: 0;
  border-bottom: 1px solid rgb(26 28 25 / 6%);
}
.md-item--in-card:last-child {
  border-bottom: 0;
}
.md-item:active {
  background: rgb(56 106 32 / 6%);
}
.md-ico {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #d8ead1;
  color: #153c0c;
}
.md-item-copy {
  display: grid;
  gap: 2px;
  flex: 1;
  min-width: 0;
}
.md-item-copy strong {
  font-size: 15px;
  font-weight: 500;
}
.md-item-copy small {
  font-size: 12.5px;
  color: #5c635a;
}
.md-switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid rgb(26 28 25 / 6%);
  cursor: pointer;
}
.md-switch-row:last-child {
  border-bottom: 0;
}
.md-master-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-radius: 26px;
  background: #d8ead1;
  color: #103208;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
}
.md-switch {
  appearance: none;
  -webkit-appearance: none;
  position: relative;
  width: 48px;
  height: 28px;
  border: 2px solid #73796f;
  border-radius: 999px;
  background: #e1e6dd;
  flex: none;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease;
}
.md-switch::after {
  content: "";
  position: absolute;
  top: 4px;
  left: 4px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #73796f;
  transition: transform 150ms ease, width 150ms ease, height 150ms ease;
}
.md-switch:checked {
  border-color: #386a20;
  background: #386a20;
}
.md-switch:checked::after {
  top: 2px;
  left: 2px;
  width: 20px;
  height: 20px;
  background: #ffffff;
  transform: translateX(20px);
}
.md-switch:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.md-app-mini {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #0c7a64;
  color: #ffffff;
  font-size: 15px;
  font-weight: 700;
}
.md-app-hero {
  display: grid;
  justify-items: center;
  gap: 5px;
  padding: 8px 0 4px;
}
.md-app-hero-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: #0c7a64;
  color: #ffffff;
  font-size: 26px;
  font-weight: 700;
}
.md-app-hero strong {
  font-size: 20px;
  font-weight: 500;
}
.md-app-hero small {
  font-size: 12px;
  color: #5c635a;
}
.md-app-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.md-act-btn {
  height: 44px;
  border: 0;
  border-radius: 999px;
  background: #d8ead1;
  color: #153c0c;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
}
.md-act-btn:active {
  background: #c4e3ba;
}
.md-perm-app-tag {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 2px;
}
.md-empty-row {
  padding: 14px 16px;
  font-size: 13px;
  color: #5c635a;
}
.md-radio-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid rgb(26 28 25 / 6%);
  font-size: 14.5px;
  cursor: pointer;
}
.md-radio-row:last-child {
  border-bottom: 0;
}
.md-radio-row input {
  width: 18px;
  height: 18px;
  accent-color: #386a20;
}
</style>
