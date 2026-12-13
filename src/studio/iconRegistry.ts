/** Workbench-owned outline icons (18px glyph inside 34px button; 16px for section titles). */
export const studioIcons = {
  "panel-left": "M4 5h16v14H4zM9 5v14",
  "panel-right": "M4 5h16v14H4zM15 5v14",
  map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14",
  // A cog, not the rayed circle it was, which read as a sun (owner, 2026-12-10). The "settings"
  // icon from Feather (MIT, Cole Bemis; see NOTICE).
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
  journey: "M5 6h4v4H5zM15 14h4v4h-4zM9 8h4a2 2 0 0 1 2 2v4",
  state: "M4 7h16M4 12h10M4 17h13",
  data: "M5 6c0-1.1 3.1-2 7-2s7 .9 7 2-3.1 2-7 2-7-.9-7-2zM5 6v6c0 1.1 3.1 2 7 2s7-.9 7-2V6M5 12v6c0 1.1 3.1 2 7 2s7-.9 7-2v-6",
  language: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 0 0 18M12 3a13 13 0 0 1 0 18",
  "text-size": "M4 17l4-10 4 10M5.3 14h5.4M14 17l2.5-6 2.5 6M14.8 15.2h3.4",
  "previous-step": "M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-2",
  refresh: "M19 8a7.5 7.5 0 1 0 1.2 6.5M19 4v4h-4",
  home: "M4 10.5L12 4l8 6.5V20h-5.5v-5.5h-5V20H4v-9.5z",
  copy: "M8 8h10v12H8zM6 16H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1",
  "clear-cache": "M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12",
  device: "M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 18h2",
  scale: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4.2-4.2",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  run: "M7 5l11 7-11 7V5z",
  trigger: "M13 3L5 14h6l-1 7 9-11h-6l1-7z",
  "external-link": "M14 5h5v5M19 5l-8 8M10 7H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-4",
  reset: "M4 12a8 8 0 1 0 2.3-5.6L4 8.5M4 4v4.5h4.5",
  warning: "M12 4L21 19H3L12 4zM12 10v4M12 16.5h.01",
  info: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 11v5M12 8h.01",
  plus: "M12 5v14M5 12h14",
  more: "M5 12a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 0 0-2.4 0zM10.8 12a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 0 0-2.4 0zM16.6 12a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 0 0-2.4 0z",
  rename: "M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4",
  // A page of writing: the developer hand-off.
  document: "M7 3h7l5 5v13H7z M14 3v5h5 M10 12.5h6 M10 16.5h6",
  archive: "M4 5h16v4H4zM5.5 9v10h13V9M10 13h4",
  minus: "M5 12h14",
  "chevron-down": "M6 9l6 6 6-6",
  "chevron-right": "M9 6l6 6-6 6",
  "chevron-left": "M15 6l-6 6 6 6",
  lock: "M7.5 11V8a4.5 4.5 0 0 1 9 0v3M5.5 11h13v9h-13z",
} as const;

export type StudioIconName = keyof typeof studioIcons;
