import { defineComponent, h } from "vue";
import type { IconRole, IconSource } from "../../../src/platform/app/types";

export const farnestIconPaths: Record<string, string> = {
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

  // Farnest 5-tab bottom navigation & product roles
  "tab-explore": "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4.2-4.2",
  "tab-wishlists": "M12 20.4l-1.3-1.2C5.6 14.6 3 12.1 3 8.8 3 6.2 5 4.2 7.6 4.2c1.5 0 3 .7 4.4 2 1.4-1.3 2.9-2 4.4-2C19 4.2 21 6.2 21 8.8c0 3.3-2.6 5.8-7.7 10.4L12 20.4z",
  "tab-trips": "M4 8.5A1.5 1.5 0 0 1 5.5 7h13A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9zM9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M4 12.5h16",
  // The app's mark (the loop and arc of the app icon) as a line icon: the Trips tab (owner, 2026-12-10).
  "brand-mark": "M8.89 14.53A4.07 4.07 0 1 1 11.99 15.98L6.87 15.98C4.6 15.98 2.88 14.38 2.88 11.97C2.88 5.94 6.87 2.86 11.99 2.86C15.61 2.86 17.72 5.63 17.72 8.95C17.72 12.57 15.61 15.98 11.99 15.98M20.29 8.2A9.14 9.14 0 0 1 5.66 18.61",
  "tab-messages": "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8A2.5 2.5 0 0 1 17.5 17H9l-4.5 3v-3.5A2.5 2.5 0 0 1 4 14.5v-8z",
  "tab-profile": "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0",

  // Farnest Design System action & category icons
  heart: "M12 20.4l-1.3-1.2C5.6 14.6 3 12.1 3 8.8 3 6.2 5 4.2 7.6 4.2c1.5 0 3 .7 4.4 2 1.4-1.3 2.9-2 4.4-2C19 4.2 21 6.2 21 8.8c0 3.3-2.6 5.8-7.7 10.4L12 20.4z",
  star: "M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3z",
  share: "M12 3v12M8 7l4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6",
  filter: "M4 7h16M7 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM4 17h16M13 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0z",
  map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  "cat-all": "M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-5v-5.5h-4V20H5a1 1 0 0 1-1-1v-8.5z",
  "cat-design": "M4 20h16M6 20V8l6-4 6 4v12M10 12h4v8h-4z",
  "cat-onsen": "M4 17c1.5-1 3.5-1 5 0s3.5 1 5 0 3.5-1 5 0M4 20c1.5-1 3.5-1 5 0s3.5 1 5 0 3.5-1 5 0M9 12c0-1.5 1-2 1-3.5S9 6.5 9 5M14 12c0-1.5 1-2 1-3.5S14 6.5 14 5",
  "cat-beach": "M3 18c2-1.2 4-1.2 6 0s4 1.2 6 0 4-1.2 6 0M12 14V5M5 10a7 7 0 0 1 14 0H5z",
  "cat-cabins": "M12 3L3 19h18L12 3zM12 11v8M9 19l3-5 3 5",
  "cat-city": "M4 20V7l5-2v15M9 20V4l6 2v14M15 20V9l5 2v9M2 20h20",
  wifi: "M3.5 9.5a12 12 0 0 1 17 0M7 13a7 7 0 0 1 10 0M10.5 16.5a2 2 0 0 1 3 0",
  key: "M7.5 14.5a4.5 4.5 0 1 1 4.1-6.3L21 8.2v3h-2.5v2.5H16v2h-4.2a4.5 4.5 0 0 1-4.3-1.2z",
  workspace: "M4 6h16v10H4zM2 19h20M9 16v3M15 16v3",
  kitchen: "M6 3v18M10 3v6a2 2 0 0 1-4 0V3M17 3v18M17 3c2 1.5 2.5 4 2.5 7H17",
  calendar: "M4 7h16v13H4zM8 3v4M16 3v4M4 11h16",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM16.5 12a2.5 2.5 0 1 0 0-5M3 20a6 6 0 0 1 12 0M15.5 20a4.5 4.5 0 0 1 5.5-4.4",
  "shield-check": "M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3zM9 12l2 2 4-4",
  medal: "M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM9.2 14.2L8 21l4-2 4 2-1.2-6.8",
  send: "M21 4L10 15M21 4l-6 16-4-7-7-4 17-5z",
  "location-pin": "M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10zM12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  bell: "M18 15H6l1.5-2V9.5a4.5 4.5 0 0 1 9 0V13L18 15zM10 18a2 2 0 0 0 4 0",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  sparkles: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
};

function makeIconComponent(role: string) {
  return defineComponent({
    name: `FarnestIcon_${role.replace(/[^a-zA-Z0-9]/g, "_")}`,
    props: {
      size: { type: Number, default: 20 },
      strokeWidth: { type: Number, default: 1.85 },
      filled: { type: Boolean, default: false },
    },
    setup(props) {
      const d = farnestIconPaths[role] ?? farnestIconPaths.info;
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
            class: role === "spinner" ? "nw-spin" : undefined,
          },
          [h("path", { d })],
        );
    },
  });
}

export const farnestIcons: Partial<Record<IconRole, IconSource>> & Record<string, IconSource> =
  Object.fromEntries(Object.keys(farnestIconPaths).map((role) => [role, makeIconComponent(role)]));
