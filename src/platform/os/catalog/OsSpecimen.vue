<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref } from "vue";
import { FollowingPhoneKey, SheetPortalKey, StudioKey, useStudioContext, type StudioContext } from "../../app/context";
import { specimenDevice } from "./specimenDevice";
import { BANNER_MS } from "../os";
import type {
  OsBannerNotification,
  OsController,
  OsKeyboardState,
  OsPermissionRequest,
  OsPlatform,
  OsSettingsRoute,
  OsSurface,
} from "../os";

/**
 * One OS part as one platform draws it, for the Design System tab: iOS in the left column,
 * Android in the right (owner, 2026-12-11). The real part is mounted inside a phone of that
 * platform (the phone in Build when it is that platform, else the platform's default) with its
 * own sample state. Nothing here reaches the real phone: every action is a no-op.
 */
defineOptions({ name: "OsSpecimen" });

const props = withDefaults(
  defineProps<{
    platform: OsPlatform;
    /** How much of the screen to show, from the top or the bottom; whole screen when left out. */
    crop?: { from: "top" | "bottom"; height: number };
    /** One scale for both platforms, so their real sizes compare and equal crops line up. */
    scale?: number;
    /** Page fill behind the part: the app's page, a dark page, or the OS's own surface. */
    backdrop?: "page" | "dark" | "none";
    surface?: OsSurface;
    keyboard?: Partial<OsKeyboardState>;
    prompt?: Omit<OsPermissionRequest, "id" | "appName">;
    banner?: Pick<OsBannerNotification, "title" | "body">;
    settingsRoute?: OsSettingsRoute;
    /** Play the part in and out, over and over, as the phone does (owner, 2026-12-11). A banner or
     *  keyboard given here plays by itself; anything else reads `shown` from the slot. */
    loop?: boolean;
    /** How long it stays in on each turn of the loop, in ms. */
    holdMs?: number;
    /** Hold still: a part that counts down is shown with its time full. */
    still?: boolean;
    /** Takes presses, for a part to try by hand (the keyboard). Every other specimen is a picture. */
    interactive?: boolean;
  }>(),
  { scale: 0.8, backdrop: "page", surface: "app" },
);

const studio = useStudioContext();
const real = studio.os;
const appName = computed(() => String(studio.pack.appIcon?.label ?? studio.pack.name));

const device = computed(() => specimenDevice(studio.device.value, props.platform));
const scale = computed(() => props.scale);
const shownHeight = computed(() => props.crop?.height ?? device.value.h);

const noop = () => {};
const settingsStack = ref<OsSettingsRoute[]>(props.settingsRoute ? ["root", props.settingsRoute] : ["root"]);
const os: OsController = {
  ...real,
  platform: computed(() => props.platform) as unknown as OsController["platform"],
  surface: ref(props.surface),
  runningApps: ref(["app", "settings"]),
  settingsStack,
  settingsRoute: computed(() => settingsStack.value[settingsStack.value.length - 1] ?? "root"),
  returnedFromApp: ref(false),
  cameraInUse: ref(false),
  keyboard: ref<OsKeyboardState>({
    visible: Boolean(props.keyboard),
    type: "default",
    enterKeyHint: "return",
    hardwareKeyboard: false,
    insetHeight: 0,
    ...props.keyboard,
  }),
  activePrompt: ref(props.prompt ? { id: 1, appName: appName.value, ...props.prompt } : null),
  activeBanner: ref(props.banner ? { id: 1, appName: appName.value, ...props.banner } : null),
  setCameraInUse: noop,
  setPlatform: noop,
  goHome: noop,
  openApp: noop,
  openOsSettings: noop,
  pushSettingsRoute: noop,
  popSettingsRoute: () => false,
  openSwitcher: noop,
  quickSwitchApp: () => false,
  killApp: noop,
  killAllApps: noop,
  openKeyboard: noop,
  closeKeyboard: noop,
  setKeyboardMeasuredHeight: noop,
  setHardwareKeyboard: noop,
  requestPermission: async () => real.checkPermission("location"),
  resolvePrompt: noop,
  setPermission: noop,
  revokePermission: noop,
  revokeAllPermissions: noop,
  resetPermission: noop,
  resetPermissions: noop,
  setEnvironment: noop,
  resetEnvironment: noop,
  sendOsNotification: () => false,
  dismissBanner: noop,
  dispose: noop,
};

// The loop: hidden, in, held as long as the phone holds it, out, a pause, again.
const timers: ReturnType<typeof setTimeout>[] = [];
let turn = 0;
const shown = ref(true);
function setShown(on: boolean) {
  shown.value = on;
  if (props.banner) os.activeBanner.value = on ? { id: ++turn, appName: appName.value, ...props.banner } : null;
  if (props.keyboard) os.keyboard.value = { ...os.keyboard.value, visible: on };
}
function cycle() {
  setShown(true);
  timers.push(
    setTimeout(() => {
      setShown(false);
      timers.push(setTimeout(cycle, 1400));
    }, props.holdMs ?? (props.banner ? BANNER_MS : 2400)),
  );
}
if (props.loop) setShown(false);
onMounted(() => {
  if (props.loop) timers.push(setTimeout(cycle, 600));
});
onBeforeUnmount(() => timers.forEach(clearTimeout));

const scoped = Object.assign(Object.create(studio) as StudioContext, {
  os,
  device,
  phoneScale: scale,
  runFromStart: noop,
} satisfies Partial<StudioContext>);
provide(StudioKey, scoped);
// A sheet in here only shows: it never joins the real phone's open sheets or takes its input.
provide(FollowingPhoneKey, true);
const sheetHost = ref<HTMLElement | null>(null);
provide(SheetPortalKey, sheetHost);

const ds = computed(() => studio.designSystem);
const screenStyle = computed(() => ({
  width: `${device.value.w}px`,
  height: `${device.value.h}px`,
  borderRadius: props.crop ? "0" : `${device.value.radius ?? 0}px`,
  transform: `scale(${scale.value})`,
  "--app-safe-top": `${device.value.safeTop ?? studio.designSystem.device.safeTop}px`,
  "--app-safe-bottom": `${device.value.safeBottom ?? studio.designSystem.device.safeBottom}px`,
  "--app-bottom-inset": `${device.value.safeBottom ?? studio.designSystem.device.safeBottom}px`,
  "--app-toast-bottom": `${device.value.safeBottom ?? studio.designSystem.device.safeBottom}px`,
  top: props.crop?.from === "bottom" ? `${(shownHeight.value - device.value.h) * scale.value}px` : "0",
}));
</script>

<template>
  <div
    class="os-specimen"
    :class="{ 'os-specimen--whole': !crop, 'os-specimen--still': still, 'os-specimen--live': interactive }"
    :style="{
      width: `${device.w * scale}px`,
      height: `${shownHeight * scale}px`,
      borderRadius: crop ? '10px' : `${(device.radius ?? 0) * scale}px`,
    }"
    :aria-label="`${platform === 'ios' ? 'iOS' : 'Android'}, ${device.name}`"
  >
    <div
      class="os-specimen-screen app-ui"
      :class="[`os-specimen-screen--${backdrop}`]"
      :data-ds="ds.id"
      :data-os-platform="platform"
      :style="screenStyle"
    >
      <slot :device="device" :shown="shown" />
      <div ref="sheetHost" class="os-specimen-sheet-host" />
    </div>
  </div>
</template>

<style scoped>
.os-specimen {
  position: relative;
  overflow: hidden;
  flex: none;
  border: 1px solid var(--app-color-border-subtle);
  pointer-events: none;
}
.os-specimen:not(.os-specimen--live) :deep(*) {
  pointer-events: none;
}
.os-specimen--live {
  pointer-events: auto;
}
.os-specimen-screen {
  position: absolute;
  left: 0;
  overflow: hidden;
  transform-origin: top left;
}
.os-specimen-screen--page {
  background: var(--app-color-surface-page);
}
.os-specimen-screen--dark {
  background: var(--app-color-background-neutral-bold);
}
.os-specimen-screen--none {
  background: #000000;
}
.os-specimen--still :deep(*) {
  animation-play-state: paused !important;
}
.os-specimen-sheet-host {
  position: absolute;
  inset: 0;
  z-index: 35;
}
/* Empty, it lets presses through to the page under it; a sheet inside takes its own. */
.os-specimen--live .os-specimen-sheet-host {
  pointer-events: none;
}
.os-specimen--live .os-specimen-sheet-host > :deep(*) {
  pointer-events: auto;
}
/* The phone's own layers, as the phone stacks them. */
.os-specimen-screen :deep(.os-layer) {
  position: absolute;
  inset: 0;
}
.os-specimen-screen :deep(.os-layer--top) {
  inset: 0 0 auto 0;
  z-index: 55;
}
.os-specimen-screen :deep(.os-layer--bottom) {
  inset: auto 0 0 0;
  z-index: 55;
}
</style>
