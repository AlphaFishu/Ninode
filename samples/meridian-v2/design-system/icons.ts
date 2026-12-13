import { defineComponent, h } from "vue";
import type { IconRole, IconSource } from "../../../src/platform/app/types";

export const meridianIconPaths: Record<string, string> = {
  // Required platform roles
  "nav-back": "M15 6l-6 6 6 6",
  "nav-close": "M6 6l12 12M18 6L6 18",
  "nav-more": "M5 12h.01M12 12h.01M19 12h.01",
  "nav-search": "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4.2-4.2",
  disclosure: "M9 6l6 6-6 6",
  expand: "M6 9l6 6 6-6",
  collapse: "M6 15l6-6 6 6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  info: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 11v5M12 8h.01",
  warning: "M12 4L21 19H3L12 4zM12 10v4M12 16.5h.01",
  error: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9.5 9.5l5 5M14.5 9.5l-5 5",
  success: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM8.5 12.5l2.5 2.5 4.5-5",
  offline: "M3 9a13 13 0 0 1 18 0M6.5 12.5a8 8 0 0 1 11 0M10 16a3 3 0 0 1 4 0M4 4l16 16",
  maintenance: "M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.4-.6-.6-2.4 2.3-2.3z",
  update: "M12 16V5M7 10l5-5 5 5M5 19h14",
  empty: "M4 7h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7zM4 7l3-3h10l3 3M9 12h6",
  locked: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
  permission: "M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3zM12 9v4M12 16h.01",
  spinner: "M21 12a9 9 0 1 1-3.2-6.9",
  help: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2-2.3 3.2M12 16.5h.01",
  external: "M14 5h5v5M19 5l-8 8M10 7H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-4",
  "visibility-on": "M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  "visibility-off": "M3 3l18 18M10.6 10.6a2.5 2.5 0 0 0 3.4 3.4M6.5 6.8C4 8.4 2.4 10.7 2 12c1.2 3.1 4.9 6 10 6 1.7 0 3.3-.4 4.7-1.1M9.5 5.4A10.6 10.6 0 0 1 12 5c5.1 0 8.8 2.9 10 6-.5 1.3-1.5 2.7-2.8 3.8",
  "status-signal": "M4 17v2M8 14v5M12 10v9M16 6v13",
  "status-network": "M4 9.5a11.5 11.5 0 0 1 16 0M7.5 13a6.5 6.5 0 0 1 9 0M11 16.5a1.5 1.5 0 0 1 2 0",
  "status-battery": "M3 8h15v8H3zM18 10.5h2v3h-2M5.5 10.5h10v3h-10",

  // Meridian Air 5-tab navigation & aviation roles
  "tab-home": "M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z",
  "tab-book": "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z",
  "tab-trips": "M6 7h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M9 11v6M15 11v6",
  "tab-scan": "M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10",
  "tab-pass": "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7zM12 5v2M12 11v2M12 17v2",
  "tab-profile": "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0",

  // Aviation & airport actions
  plane: "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z",
  "plane-right": "M3 12h18M15 6l6 6-6 6",
  /** Two full-length arrows, out and back: a round trip. */
  "round-trip": "M3 8h18m0 0l-4-4m4 4l-4 4M21 16H3m0 0l4-4m-4 4l4 4",
  swap: "M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4",
  calendar: "M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM16 2v4M8 2v4M3 10h18",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  seat: "M7 18V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v7h4a2 2 0 0 1 2 2v3M5 18h14",
  bag: "M6 7h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M9 11v6M15 11v6",
  qr: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM14 19h2v2h-2zM18 18h3v3h-3z",
  camera: "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  gate: "M4 20V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14M9 20v-7h6v7M9 8h6",
  lounge: "M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8zM6 2v3M10 2v3M14 2v3",
  passport: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 17h8",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  bell: "M18 15H6l1.5-2V9.5a4.5 4.5 0 0 1 9 0V13L18 15zM10 18a2 2 0 0 0 4 0",
  shield: "M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z",
  wifi: "M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  sparkles: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z",
  share: "M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13",
  plus: "M12 5v14M5 12h14",
  edit: "M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4",
  sliders: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5",
  minus: "M5 12h14",

  // Booking: what a fare carries and what can be added to it
  "cabin-bag": "M9.5 7V4.5A1.5 1.5 0 0 1 11 3h2a1.5 1.5 0 0 1 1.5 1.5V7M8 7h8a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 16 19H8a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 8 7zM9 19v2M15 19v2M10.5 11v4M13.5 11v4",
  "bag-plus": "M6 7h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M12 11v6M9 14h6",
  // A pair of skis, crossed, tips curled up: sports gear reads as skis first (owner, 2026-12-10).
  /** A bicycle, the clearest of the things it covers (skis, a bike, a cello) at icon size. */
  sports: "M2 17a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M15 17a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M5.5 17L9 10h7l2.5 7M5.5 17H12l4-7M12 17L9 10M9 10L8.2 7.5M6.8 7.5h3M16 10l-.8-3h2.3",
  priority: "M5 6l6 6-6 6M13 6l6 6-6 6",
  meal: "M5 3v5a2 2 0 0 0 4 0V3M7 3v18M17 21V3c-1.9 1.4-3 4.2-3 7.5V13h3",
  leaf: "M19 5c-9 0-14 4.5-14 11.5V19h2.5C14.5 19 19 14 19 5zM5 19l7.5-7.5",
  sprout: "M12 21v-8M12 13c0-3.3-2.2-5.5-6-5.5 0 3.8 2.2 5.5 6 5.5zM12 11c0-3.8 2.2-6 6-6 0 4-2.2 6-6 6z",
  "gluten-free": "M12 21v-9M12 12c-2.2 0-3.5-1.3-3.5-3.5 2.2 0 3.5 1.3 3.5 3.5zM12 12c2.2 0 3.5-1.3 3.5-3.5-2.2 0-3.5 1.3-3.5 3.5zM12 8c-1.4-1.2-1.4-3.3 0-5 1.4 1.7 1.4 3.8 0 5zM12 17c-2.2 0-3.5-1.3-3.5-3.5M12 17c2.2 0 3.5-1.3 3.5-3.5M4.5 4.5l15 15",
  cloche: "M4 17h16M5.5 17a6.5 6.5 0 0 1 13 0M12 10.5V8.5M10.5 8.5h3M3 20h18",
  "shield-check": "M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3zM9 12l2.2 2.2L15 10.5",
  "shield-off": "M9.5 4.1L12 3l7 3v5c0 1.7-.4 3.3-1.2 4.7M16.2 18.2A12.6 12.6 0 0 1 12 21c-4-1.8-7-5.5-7-10V7M4 4l16 16",
  change: "M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4",
  refund: "M9 14l-4-4 4-4M5 10h9a5 5 0 0 1 0 10h-3",
  mail: "M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM3.5 7.5l8.5 6 8.5-6",
  phone: "M8.5 3h7A1.5 1.5 0 0 1 17 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19.5v-15A1.5 1.5 0 0 1 8.5 3zM11 18h2",
  wallet: "M4 7a2 2 0 0 1 2-2h11a1 1 0 0 1 1 1v2M4 7v10a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H6a2 2 0 0 1-2-1zM16.5 13.5h.01",
};

function makeIconComponent(role: string) {
  return defineComponent({
    name: `MeridianIcon_${role.replace(/[^a-zA-Z0-9]/g, "_")}`,
    props: {
      size: { type: Number, default: 20 },
      strokeWidth: { type: Number, default: 1.8 },
      filled: { type: Boolean, default: false },
    },
    setup(props) {
      const d = meridianIconPaths[role] ?? meridianIconPaths.info;
      return () =>
        h(
          "svg",
          {
            width: props.size,
            height: props.size,
            viewBox: "0 0 24 24",
            fill: props.filled ? "currentColor" : "none",
            stroke: "currentColor",
            "stroke-width": props.strokeWidth,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
            "aria-hidden": "true",
            class: role === "spinner" ? "mv-spin" : undefined,
          },
          [h("path", { d })],
        );
    },
  });
}

export const meridianIcons: Partial<Record<IconRole, IconSource>> & Record<string, IconSource> =
  Object.fromEntries(Object.keys(meridianIconPaths).map((role) => [role, makeIconComponent(role)]));
