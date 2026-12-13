import type {
  OsController,
  OsPermissionKind,
  OsPermissionStatus,
  OsPlatform,
} from "./os";

export interface PermissionChoiceItem {
  id: OsPermissionStatus;
  label: string;
}

export const PERMISSION_LIST: readonly {
  kind: OsPermissionKind;
  label: string;
  allowValue: OsPermissionStatus;
}[] = [
  { kind: "notifications", label: "Notifications", allowValue: "granted" },
  { kind: "camera", label: "Camera", allowValue: "granted" },
  { kind: "location", label: "Location", allowValue: "while-using" },
];

export function iosLocationLabel(os: OsController): string {
  if (!os.environment.value.locationServices) return "Never";
  const s = os.permissions.value.location;
  if (s === "while-using" || s === "granted") return "While Using";
  if (s === "once" || s === "not-determined") return "Ask Next Time";
  return "Never";
}

export function androidPermissionShort(os: OsController, kind: OsPermissionKind): string {
  const info = os.getPermissionState(kind);
  if (info.masterSwitchOff) return "Location off";
  if (info.status === "while-using" || info.status === "granted") {
    return kind === "notifications" ? "Allowed" : "While using";
  }
  if (info.status === "once") return "Ask every time";
  return "Don’t allow";
}

export function studioPermissionChoices(
  platform: OsPlatform,
  kind: OsPermissionKind,
): readonly PermissionChoiceItem[] {
  const allowId: OsPermissionStatus = kind === "location" ? "while-using" : "granted";
  if (platform === "ios") {
    return [
      { id: "not-determined", label: "Never asked" },
      { id: allowId, label: "Allow" },
      { id: "permanently-denied", label: "Denied" },
    ];
  }
  return [
    { id: "not-determined", label: "Never" },
    { id: "denied-once", label: "1x No" },
    { id: allowId, label: "Allow" },
    { id: "permanently-denied", label: "Locked" },
  ];
}

export function normalizeStudioChoice(
  platform: OsPlatform,
  kind: OsPermissionKind,
  status: OsPermissionStatus,
): string {
  if (kind === "location") {
    if (status === "granted" || status === "while-using" || status === "once") return "while-using";
  } else if (status === "while-using" || status === "once") {
    return "granted";
  }
  if (platform === "ios" && status === "denied-once") return "permanently-denied";
  return status;
}

/**
 * Android status bar height in dp, per phone: what OsStatusBar draws and what the heads-up
 * notification sits under. Pixel: status_bar_height_portrait 66 in Google's Pixel device files
 * (as tall as the camera cutout). Galaxy: measured from 1:1 screenshots.
 */
export const ANDROID_STATUS_BAR_HEIGHT: Readonly<Record<string, number>> = {
  "pixel-9": 66,
  "pixel-9-pro-xl": 66,
  "pixel-10": 66,
  "pixel-10-pro": 66,
  "pixel-10-pro-xl": 66,
  "galaxy-s24": 37,
  "galaxy-s24-ultra": 39,
};

/**
 * Where a push banner's top sits, in points from the top of the screen: just under the phone's
 * cutout, never over it (owner, 2026-12-12: "the notification should be under phone notch or
 * camera / island"). Measured 2026-12-12 on real systems:
 * - iPhone with a notch (17e, iOS 26.3 simulator): top at 40, 6.3 under the 33.7pt notch.
 * - iPhone with an island (17, same simulator): 8 under the island, whose bottom is 11 above the
 *   end of the safe area (see OsStatusBar), so the safe area less 3.
 * - Android (16 emulator, camera-hole cutout): the status bar's height plus 8dp
 *   (SystemUI mHeadsUpInset 158 px = status bar 137 px + 21 px at 420 dpi).
 * shortcut: iPhone SE (home button, no cutout) keeps 4 under its 20pt status bar, not measured.
 */
export function notificationBannerTop(
  device: { id: string; platform: string; homeButton?: boolean },
  safeTop: number,
): number {
  if (device.platform === "android") {
    return (ANDROID_STATUS_BAR_HEIGHT[device.id] ?? ANDROID_STATUS_BAR_HEIGHT["pixel-9"]!) + 8;
  }
  if (device.homeButton) return safeTop + 4;
  if (device.id === "iphone-17e") return 40;
  return safeTop - 3;
}
