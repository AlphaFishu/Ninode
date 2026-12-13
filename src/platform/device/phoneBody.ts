/** Measurements both phones share: the one you use and Master's beside it when comparing. */

type Platform = "ios" | "android";

/**
 * The tab bar's own height above the home-indicator strip, the platform standard every design
 * system's TabBar takes as `--app-tab-bar-height`: iOS 49 (the system tab bar; 49 + 34 = 83, close
 * to the 78 the iOS 26.3 simulator's floating bar takes), Android 64 (Material 3 Expressive
 * navigation bar). Owner, 2026-12-10: sizes come from the real platform, never guessed.
 */
export function tabBarHeightFor(platform: Platform): number {
  return platform === "android" ? 64 : 49;
}

/**
 * The top bar of a pushed screen, the platform standard every NavHeader takes: its height
 * (`--app-nav-height`), its Back and action buttons (`--app-nav-button`) and their distance from
 * the screen edge (`--app-nav-inset`). iOS 26.3 simulator, measured 2026-12-11: a 54 pt bar with
 * 44 pt buttons 16 pt in. Android Material 3: a 64 dp bar, 48 dp icon buttons 4 dp in.
 */
export function navBarFor(platform: Platform): { height: number; button: number; inset: number } {
  return platform === "android" ? { height: 64, button: 48, inset: 4 } : { height: 54, button: 44, inset: 16 };
}

// Generic layouts, in % of the body, for a phone without its own button positions.
const GENERIC_BUTTONS = {
  ios: { mm: 100, keys: [["left", 16.4, 3.7], ["left", 22.8, 6.9], ["left", 31, 6.9], ["right", 26.4, 11.2]] },
  android: { mm: 100, keys: [["right", 21, 5.6], ["right", 29.5, 12]] },
} as const;

/** The body's side buttons, where this phone really has them. */
export function sideButtonsFor(
  device: { platform?: string; buttons?: { mm: number; keys: ReadonlyArray<readonly [string, number, number]> } },
  platform: Platform,
): { side: string; top: string; height: string }[] {
  const layout = device.buttons && (device.platform ?? "ios") === platform ? device.buttons : GENERIC_BUTTONS[platform];
  return layout.keys.map(([side, top, length]) => ({
    side,
    top: (top / layout.mm) * 100 + "%",
    height: (length / layout.mm) * 100 + "%",
  }));
}
