import type { CatalogGroup, CatalogShard } from "../../../platform/app/types";

export const starterCatalogNavigation: readonly CatalogGroup[] = [
  {
    title: "Foundations",
    links: [
      ["starter-typography", "Typography"],
      ["starter-spacing", "Spacing & safe areas"],
      ["starter-icons", "Required icon roles"],
    ],
  },
  {
    title: "Controls",
    links: [
      ["starter-buttons", "Buttons"],
      ["starter-inputs", "Fields"],
      ["starter-loading", "Loading & skeleton"],
    ],
  },
  {
    title: "App patterns",
    links: [
      ["starter-sheets", "Sheets & toasts"],
      ["starter-errors", "Error presentations"],
    ],
  },
  {
    title: "OS patterns",
    links: [["starter-os-chrome", "OS status & home indicator"]],
  },
];

export const starterCatalogShards: readonly CatalogShard[] = [
  {
    id: "starter-foundations",
    label: "Foundations",
    family: "app",
    familyStart: true,
    anchors: ["starter-typography", "starter-spacing", "starter-icons"],
    estimatedHeight: 900,
    load: () => import("./FoundationsGallery.vue"),
  },
  {
    id: "starter-controls",
    label: "Controls",
    family: "app",
    anchors: ["starter-buttons", "starter-inputs", "starter-loading"],
    estimatedHeight: 620,
    load: () => import("./ControlsGallery.vue"),
  },
  {
    id: "starter-presentations",
    label: "App & OS patterns",
    family: "os",
    familyStart: true,
    anchors: ["starter-sheets", "starter-errors", "starter-os-chrome"],
    estimatedHeight: 980,
    load: () => import("./PresentationGallery.vue"),
  },
];
