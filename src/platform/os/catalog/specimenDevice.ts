import type { DeviceDef } from "../../app/types";
import { DEFAULT_DEVICE_BY_PLATFORM, DEFAULT_DEVICES } from "../../app/devices";
import type { OsPlatform } from "../os";

/** The phone a specimen is drawn in: the phone in Build when it is that platform, else the platform's default. */
export function specimenDevice(current: DeviceDef, platform: OsPlatform): DeviceDef {
  if ((current.platform ?? "ios") === platform) return current;
  return DEFAULT_DEVICES.find((d) => d.id === DEFAULT_DEVICE_BY_PLATFORM[platform]) ?? current;
}

/** Both OS galleries draw every specimen at this one scale, iOS and Android alike. */
export const SPECIMEN_SCALE = 0.8;

/** The two columns of an OS gallery: iOS on the left, Android on the right (owner, 2026-12-11). */
export function specimenColumns(current: DeviceDef) {
  return (["ios", "android"] as const).map((platform) => {
    const device = specimenDevice(current, platform);
    return { platform, label: platform === "ios" ? "iOS" : "Android", device: device.name, width: device.w * SPECIMEN_SCALE };
  });
}
