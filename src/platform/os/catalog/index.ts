import type { CatalogConcept, CatalogGroup, CatalogRecord, CatalogShard } from "../../app/types";

/**
 * The OS record: what the phone itself does, the same for every app, shown in the Design System
 * tab beside the design systems. An app's design system records only how it dresses these.
 * The written rules behind each entry are in `.md/os-patterns/`.
 */
const navigation: readonly CatalogGroup[] = [
  {
    title: "OS parts",
    links: [
      ["os-status-bar", "Status bar"],
      ["os-home-bar", "Home bar"],
      ["os-keyboard", "Keyboard"],
      ["os-permission", "Permission dialog"],
      ["os-notification", "Notification banner"],
      ["os-home", "Home screen, Settings, app switcher"],
      ["os-body", "Phone body & devices"],
    ],
  },
  {
    title: "OS behaviours",
    links: [
      ["os-loading", "Loading"],
      ["os-toast", "Toast"],
      ["os-countdown", "Countdown, then gone"],
      ["os-sheet", "Sheet"],
      ["os-bottom-bar", "Bottom bar"],
      ["os-navigation", "Back & navigation"],
    ],
  },
];

const shards: readonly CatalogShard[] = [
  {
    id: "os-parts",
    label: "OS parts",
    family: "os",
    familyStart: true,
    anchors: navigation[0].links.map(([anchor]) => anchor),
    estimatedHeight: 1900,
    load: () => import("./OsPartsGallery.vue"),
  },
  {
    id: "os-behaviours",
    label: "OS behaviours",
    family: "os",
    anchors: navigation[1].links.map(([anchor]) => anchor),
    estimatedHeight: 1900,
    load: () => import("./OsBehavioursGallery.vue"),
  },
];

const search: readonly CatalogConcept[] = [
  { anchor: "os-status-bar", name: "Status bar", looksLike: "Clock, signal and battery across the top of the display", usedFor: "The OS's own strip over every app", aliases: ["clock", "battery", "signal", "dynamic island", "safe top"], group: "OS parts" },
  { anchor: "os-home-bar", name: "Home bar", looksLike: "A short rounded bar at the bottom edge", usedFor: "Going Home and opening the app switcher", aliases: ["home indicator", "gesture bar", "safe bottom"], group: "OS parts" },
  { anchor: "os-keyboard", name: "Keyboard", looksLike: "The on-screen keyboard rising from the bottom", usedFor: "Typing into a field", aliases: ["keys", "input", "typing", "numpad", "return key"], group: "OS parts" },
  { anchor: "os-permission", name: "Permission dialog", looksLike: "The system box asking to allow camera, location or notifications", usedFor: "Asking once, at the moment of use", aliases: ["allow", "deny", "camera", "location", "notifications", "consent"], group: "OS parts" },
  { anchor: "os-notification", name: "Notification banner", looksLike: "A rounded card dropping from the top with the app's icon, a title and one line", usedFor: "News from outside the current screen", aliases: ["push", "banner", "alert", "drop from top"], group: "OS parts" },
  { anchor: "os-home", name: "Home screen, Settings, app switcher", looksLike: "App icons on a wallpaper; the Settings lists; cards of open apps", usedFor: "Leaving, reopening and configuring the app", aliases: ["springboard", "launcher", "settings", "recents", "icon", "badge"], group: "OS parts" },
  { anchor: "os-body", name: "Phone body & devices", looksLike: "Metal band, black glass border, side buttons, rounded display", usedFor: "The frame every screen is seen in", aliases: ["frame", "bezel", "device", "corner radius", "iphone", "pixel", "galaxy"], group: "OS parts" },
  { anchor: "os-loading", name: "Loading", looksLike: "A full-screen wait, a skeleton of the content, or progress said in steps", usedFor: "Waiting for an action, for content, or for a check", aliases: ["spinner", "skeleton", "shimmer", "progress", "wait", "checking", "scan"], related: ["os-toast"], group: "OS behaviours" },
  { anchor: "os-toast", name: "Toast", looksLike: "A message box above the bottom bar with a sentence and a close button", usedFor: "Saying what just happened", aliases: ["snackbar", "message", "confirmation", "feedback"], related: ["os-countdown"], group: "OS behaviours" },
  { anchor: "os-countdown", name: "Countdown, then gone", looksLike: "A thin bar draining while a message is shown, then the message fades", usedFor: "Anything that leaves by itself", aliases: ["auto dismiss", "timer", "disappear", "time bar", "duration", "timeout"], related: ["os-toast", "os-notification"], group: "OS behaviours" },
  { anchor: "os-sheet", name: "Sheet", looksLike: "A panel rising over a dimmed page", usedFor: "One task without leaving the page", aliases: ["bottom sheet", "modal", "drawer", "detent", "scrim"], group: "OS behaviours" },
  { anchor: "os-bottom-bar", name: "Bottom bar", looksLike: "A pinned bar with a total and one button", usedFor: "A page's main action", aliases: ["sticky bar", "cta bar", "footer", "pinned"], group: "OS behaviours" },
  { anchor: "os-navigation", name: "Back & navigation", looksLike: "Back control, edge swipe, Close", usedFor: "Moving between screens and back", aliases: ["back", "swipe", "close", "push", "pop", "deep link"], group: "OS behaviours" },
];

export const osRecord: CatalogRecord = {
  id: "os",
  name: "OS Design System",
  summary: "Platform · the same for every app",
  catalogNavigation: navigation,
  catalog: shards,
  catalogSearch: search,
};
