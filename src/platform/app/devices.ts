import type { DeviceDef } from "./types";

// Side buttons, in mm from the top of the body. iPhones: Apple's dimensional drawings
// (developer.apple.com/accessories, read 2026-12-11; centre minus half-length). Pixel: measured on
// Google Store side photos, scaled by the body height (power above the volume rocker). Galaxy:
// measured on Samsung's front and back photos (volume above the side key), about +/- 0.5 mm.
// shortcut: Pixel 9 and 9 Pro XL reuse the Pixel 10 and 10 Pro XL layout; no Pixel 9 side photo found.
const PIXEL = { mm: 152.8, keys: [["right", 42.6, 12], ["right", 61.6, 20.9]] } as const;
const PIXEL_XL = { mm: 162.8, keys: [["right", 45.4, 12.8], ["right", 65.6, 22.4]] } as const;

export const DEFAULT_DEVICES: readonly DeviceDef[] = [
  // iOS (Apple iPhone logical CSS viewports), listed newest first and each family as Apple lists
  // it (base, Pro, Pro Max, then Air and e), SE last (owner, 2026-12-13). safeTop is the real top
  // safe area: 54pt status bar on island phones, 59 on iPhone 15 / 16, 62 on 16 Pro and Pro Max,
  // 20 on SE (useyourloaf.com).
  // iPhone 17 family and Air: screen, corners and safe areas read from the iOS 26.3 simulator
  // (2026-12-11; UIScreen bounds, safe-area insets, display corner radius). No side buttons yet:
  // they come from Apple's dimensional drawings, which were not read for these models.
  { id: "iphone-17", w: 402, h: 874, name: "iPhone 17", platform: "ios", radius: 62, safeTop: 62, safeBottom: 34 },
  { id: "iphone-17-pro", w: 402, h: 874, name: "iPhone 17 Pro", platform: "ios", radius: 62, safeTop: 62, safeBottom: 34 },
  { id: "iphone-17-pro-max", w: 440, h: 956, name: "iPhone 17 Pro Max", platform: "ios", radius: 62, safeTop: 62, safeBottom: 34 },
  { id: "iphone-air", w: 420, h: 912, name: "iPhone Air", platform: "ios", radius: 62, safeTop: 68, safeBottom: 34 },
  // iPhone 17e: Apple's current budget iPhone, with a notch (iOS 26.3 simulator device files:
  // 1170 x 2532 at 3x, screen corners 47.33, notch 177.8 x 33.7); top 47, bottom 34.
  { id: "iphone-17e", w: 390, h: 844, name: "iPhone 17e", platform: "ios", radius: 47.33, safeTop: 47, safeBottom: 34, buttons: { mm: 146.71, keys: [["left", 27.51, 7.54], ["left", 39.51, 11.84], ["left", 53.71, 11.84], ["right", 43.36, 18.34]] } },
  // "iPhone 16" shares its screen with the iPhone 15; its buttons are the 16's (Action button,
  // Camera Control).
  { id: "iphone-15", w: 393, h: 852, name: "iPhone 16", platform: "ios", radius: 55, safeTop: 59, safeBottom: 34, buttons: { mm: 147.64, keys: [["left", 30.63, 6.9], ["left", 42.63, 11.2], ["left", 56.83, 11.2], ["right", 46.48, 17.7], ["right", 87.68, 17.1]] } },
  { id: "iphone-16-pro", w: 402, h: 874, name: "iPhone 16 Pro", platform: "ios", radius: 62, safeTop: 62, safeBottom: 34, buttons: { mm: 149.61, keys: [["left", 30.63, 6.9], ["left", 42.63, 11.2], ["left", 56.83, 11.2], ["right", 46.48, 17.7], ["right", 89.64, 17.1]] } },
  { id: "iphone-16-pro-max", w: 440, h: 956, name: "iPhone 16 Pro Max", platform: "ios", radius: 62, safeTop: 62, safeBottom: 34, buttons: { mm: 163.03, keys: [["left", 30.63, 6.9], ["left", 42.63, 11.2], ["left", 56.83, 11.2], ["right", 46.48, 17.7], ["right", 103.07, 17.1]] } },
  // The SE's screen has square corners (iOS 26.3 simulator), so its radius is 0.
  { id: "iphone-se", w: 375, h: 667, name: "iPhone SE", platform: "ios", radius: 0, homeButton: true, safeTop: 20, safeBottom: 0, buttons: { mm: 138.44, keys: [["left", 17.56, 6.1], ["left", 29.25, 10.62], ["left", 41.86, 10.62], ["right", 29.33, 10.62]] } },
  // safeBottom: 34 on Face ID iPhones (Apple layout guidance; the iOS 26.3 simulator agrees), 0 on SE.
  // Android (Google Pixel & Samsung Galaxy logical CSS viewports). safeBottom 24: the gesture
  // navigation inset AOSP gives apps since Android 13 (navigation_bar_height).
  // shortcut: one Android figure; per-maker values only if someone measures a Galaxy differently.
  // Pixel safeTop 66: its status bar is as tall as the camera cutout (status_bar_height_portrait in
  // Google's Pixel 9 device files). Galaxy keeps the design system's top, which clears its bar.
  // Pixel screens from Google's device files in the Android SDK (sdklib devices.xml, 2026-12-11):
  // Pixel 10 / 9 1080 x 2424 at 420 dpi = 411 x 923 dp; 10 Pro 1280 x 2856 at 480 = 427 x 952;
  // 10 Pro XL / 9 Pro XL 1344 x 2992 at 480 = 448 x 997.
  // Screen corners from Google's Pixel 10 overlays in the emulator (rounded_corner_radius 132 px at
  // 420 dpi = 50; Pro 157 px at 480 = 52; Pro XL 153 px = 51). Body: Google's store sizes, 72.0 x
  // 152.8 mm (10, 10 Pro, 9) and 76.6 x 162.8 mm (Pro XL), around the display at its ppi = 20-22
  // on every side. Pixel 9 shares the Pixel 10 bodies; its corners are kept as they were.
  // shortcut: Pixel 10 family keeps the Pixel 9's 66 top (the status-bar session owns that figure).
  { id: "pixel-10", w: 411, h: 923, name: "Pixel 10", platform: "android", radius: 50, safeTop: 66, safeBottom: 24, body: { x: 22, y: 22 }, buttons: PIXEL },
  { id: "pixel-10-pro", w: 427, h: 952, name: "Pixel 10 Pro", platform: "android", radius: 52, safeTop: 66, safeBottom: 24, body: { x: 20, y: 20 }, buttons: PIXEL },
  { id: "pixel-10-pro-xl", w: 448, h: 997, name: "Pixel 10 Pro XL", platform: "android", radius: 51, safeTop: 66, safeBottom: 24, body: { x: 20, y: 20 }, buttons: PIXEL_XL },
  { id: "pixel-9", w: 411, h: 923, name: "Pixel 9", platform: "android", radius: 44, safeTop: 66, safeBottom: 24, body: { x: 22, y: 22 }, buttons: PIXEL },
  { id: "pixel-9-pro-xl", w: 448, h: 997, name: "Pixel 9 Pro XL", platform: "android", radius: 46, safeTop: 66, safeBottom: 24, body: { x: 20, y: 20 }, buttons: PIXEL_XL },
  { id: "galaxy-s24", w: 360, h: 780, name: "Galaxy S24", platform: "android", radius: 32, safeBottom: 24, buttons: { mm: 147.0, keys: [["right", 26.8, 20.1], ["right", 56.3, 11.2]] } },
  { id: "galaxy-s24-ultra", w: 412, h: 892, name: "Galaxy S24 Ultra", platform: "android", radius: 14, safeBottom: 24, buttons: { mm: 162.3, keys: [["right", 30.7, 21.2], ["right", 61.2, 11.5]] } },
];

export const DEFAULT_DEVICE_ID = "iphone-15";

export const DEFAULT_DEVICE_BY_PLATFORM = {
  ios: "iphone-15",
  android: "galaxy-s24",
} as const;
