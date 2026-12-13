<script setup lang="ts">
import { useStudioContext } from "../../platform/app/context";
import type { OsPermissionKind, OsPermissionStatus, OsPlatform } from "../../platform/os/os";
import {
  normalizeStudioChoice,
  PERMISSION_LIST,
  studioPermissionChoices,
} from "../../platform/os/osMeta";
import { UiButton, UiCheckbox, UiSectionLabel, UiSegmented } from "../ui";

defineOptions({ name: "StudioOsDeviceControls" });

const studio = useStudioContext();
const os = studio.os;

function statusHint(kind: OsPermissionKind): string {
  const info = os.getPermissionState(kind);
  if (info.masterSwitchOff) return "OS Location Off";
  if (info.isNeverAsked) return "Never asked";
  if (info.shouldShowRationale) return "Rejected 1x (2nd ask ready)";
  if (info.status === "once") return "Allow once";
  if (info.isAllowed) return "Allowed";
  return "Locked (Settings required)";
}

function sendSamplePush() {
  if (!os.isPermissionAllowed("notifications")) {
    os.setPermission("notifications", "granted");
  }
  if (os.environment.value.doNotDisturb) {
    os.setEnvironment({ doNotDisturb: false });
  }
  os.sendOsNotification(
    `${studio.pack.name} alert`,
    "Sample push notification from the mock OS environment.",
  );
}
</script>

<template>
  <!-- Outer Studio simulator controls (Xcode Simulator / Android Emulator parity) -->
  <div class="ui-stack ui-stack--md">
    <div class="ui-stack ui-stack--sm">
      <UiSectionLabel>Platform &amp; Surface</UiSectionLabel>
      <UiSegmented
        :items="[
          { id: 'ios', label: 'iOS 18' },
          { id: 'android', label: 'Android 15' },
        ]"
        :model-value="os.platform.value"
        size="sm"
        aria-label="Mock OS platform"
        @update:model-value="(val) => os.setPlatform(val as OsPlatform)"
      />
      <div class="ui-row ui-row--wrap">
        <UiButton
          size="sm"
          :variant="os.surface.value === 'app' ? 'accent' : 'default'"
          @click="os.openApp()"
        >
          {{ studio.pack.name }}
        </UiButton>
        <UiButton
          size="sm"
          :variant="os.surface.value === 'home' ? 'accent' : 'default'"
          @click="os.goHome()"
        >
          Home
        </UiButton>
        <UiButton
          size="sm"
          :variant="os.surface.value === 'switcher' ? 'accent' : 'default'"
          @click="os.openSwitcher()"
        >
          Tasks ({{ os.runningApps.value.length }})
        </UiButton>
        <UiButton
          size="sm"
          :variant="os.surface.value === 'settings' ? 'accent' : 'default'"
          @click="os.openOsSettings('root')"
        >
          Settings
        </UiButton>
      </div>
    </div>

    <hr class="ui-divider" />

    <div class="ui-stack ui-stack--sm">
      <div class="ui-row ui-row--between">
        <UiSectionLabel>App Permissions</UiSectionLabel>
        <div class="ui-row">
          <UiButton size="sm" variant="ghost" @click="os.revokeAllPermissions()">Revoke all</UiButton>
          <UiButton size="sm" variant="ghost" @click="os.resetPermissions()">Fresh install</UiButton>
        </div>
      </div>
      <div v-for="row in PERMISSION_LIST" :key="row.kind" class="ui-field">
        <div class="ui-row ui-row--between">
          <span class="ui-field-label">{{ row.label }}</span>
          <span class="ui-muted" style="font-size: 11px">{{ statusHint(row.kind) }}</span>
        </div>
        <UiSegmented
          :items="studioPermissionChoices(os.platform.value, row.kind)"
          :model-value="normalizeStudioChoice(os.platform.value, row.kind, os.permissions.value[row.kind])"
          size="sm"
          :aria-label="row.label + ' permission'"
          @update:model-value="(val) => os.setPermission(row.kind, val as OsPermissionStatus)"
        />
      </div>
      <div>
        <UiButton size="sm" @click="sendSamplePush">Test push notification</UiButton>
      </div>
    </div>

    <hr class="ui-divider" />

    <div class="ui-stack ui-stack--sm">
      <UiSectionLabel>Software Keyboard</UiSectionLabel>
      <UiCheckbox
        :model-value="os.keyboard.value.hardwareKeyboard"
        label="Connect hardware keyboard (hide on-screen)"
        @update:model-value="(v) => os.setHardwareKeyboard(v)"
      />
      <p class="ui-muted" style="font-size: 11.5px; margin: 0">
        Focus any input inside the phone to trigger {{ os.platform.value === "ios" ? "iOS" : "Gboard" }} keyboard
        (numeric, decimal, email, or QWERTY).
      </p>
    </div>

    <hr class="ui-divider" />

    <div class="ui-stack ui-stack--sm">
      <UiSectionLabel>Appearance</UiSectionLabel>
      <UiSegmented
        :items="[
          { id: 'light', label: 'Light' },
          { id: 'dark', label: 'Dark' },
        ]"
        :model-value="os.environment.value.appearance"
        size="sm"
        aria-label="Phone appearance"
        @update:model-value="(val) => os.setEnvironment({ appearance: val as 'light' | 'dark' })"
      />
      <p class="ui-muted">
        {{
          !studio.hasDarkAppearance
            ? "This app has no dark colours, so it stays light, as a real app without dark mode does."
            : studio.appAppearance.value === "system"
              ? "The app follows the phone."
              : `The app's own setting keeps it ${studio.appAppearance.value}.`
        }}
      </p>
    </div>

    <hr class="ui-divider" />

    <div class="ui-stack ui-stack--sm">
      <div class="ui-row ui-row--between">
        <UiSectionLabel>OS Environment</UiSectionLabel>
        <UiButton size="sm" variant="ghost" @click="os.resetEnvironment()">Reset</UiButton>
      </div>
      <UiCheckbox
        :model-value="os.environment.value.airplaneMode"
        label="Airplane mode (offline)"
        @update:model-value="(v) => os.setEnvironment({ airplaneMode: v })"
      />
      <UiCheckbox
        :model-value="os.environment.value.wifi"
        label="Wi-Fi connected"
        :disabled="os.environment.value.airplaneMode"
        @update:model-value="(v) => os.setEnvironment({ wifi: v })"
      />
      <UiCheckbox
        :model-value="os.environment.value.cellular"
        label="Cellular / 5G signal"
        :disabled="os.environment.value.airplaneMode"
        @update:model-value="(v) => os.setEnvironment({ cellular: v })"
      />
      <UiCheckbox
        :model-value="os.environment.value.locationServices"
        label="Location services (master switch)"
        @update:model-value="(v) => os.setEnvironment({ locationServices: v })"
      />
      <UiCheckbox
        :model-value="os.environment.value.preciseLocation"
        label="Precise location"
        :disabled="!os.environment.value.locationServices"
        @update:model-value="(v) => os.setEnvironment({ preciseLocation: v })"
      />
      <UiCheckbox
        :model-value="os.environment.value.doNotDisturb"
        label="Do Not Disturb (mute banners)"
        @update:model-value="(v) => os.setEnvironment({ doNotDisturb: v })"
      />
    </div>
  </div>
</template>
