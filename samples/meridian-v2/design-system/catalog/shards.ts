import type { CatalogGroup, CatalogShard } from "../../../../src/platform/app/types";

export const meridianCatalogNavigation: readonly CatalogGroup[] = [
  {
    title: "Foundations",
    links: [
      ["mv-typography", "Typography & flight numerals"],
      ["mv-icons", "Iconography"],
    ],
  },
  {
    title: "Controls",
    links: [
      ["mv-buttons", "Buttons"],
      ["mv-badges", "Flight status badges"],
    ],
  },
  {
    title: "Components",
    links: [
      ["mv-aircraft-art", "Aircraft & route illustrations"],
      ["mv-seat-map", "Whole-aircraft seat map"],
      ["mv-route-map", "Route map"],
      ["mv-boarding-barcode", "Boarding pass barcode & strip"],
      ["mv-section-slots", "Section loading & error slots"],
    ],
  },
  {
    title: "App patterns",
    links: [
      ["mv-scan-pattern", "C→B Boarding pass & B→C QR scanner"],
      ["mv-error-patterns", "Error & skeleton states"],
    ],
  },
  {
    title: "OS patterns",
    links: [
      ["mv-os-chrome", "Navigation header & safe areas"],
      ["mv-os-tabbar", "5-Tab airline navigation"],
      ["mv-os-sheets", "Sheets & toasts"],
    ],
  },
];

export const meridianCatalogShards: readonly CatalogShard[] = [
  {
    id: "mv-foundations",
    label: "Foundations",
    family: "app",
    familyStart: true,
    anchors: ["mv-typography", "mv-icons"],
    estimatedHeight: 820,
    load: () => import("./FoundationsGallery.vue"),
  },
  {
    id: "mv-controls",
    label: "Controls",
    family: "app",
    anchors: ["mv-buttons", "mv-badges"],
    estimatedHeight: 540,
    load: () => import("./ControlsGallery.vue"),
  },
  {
    id: "mv-components",
    label: "Components",
    family: "app",
    anchors: ["mv-aircraft-art", "mv-seat-map", "mv-route-map", "mv-boarding-barcode", "mv-section-slots"],
    estimatedHeight: 3900,
    load: () => import("./ComponentsGallery.vue"),
  },
  {
    id: "mv-app-patterns",
    label: "App patterns",
    family: "app",
    anchors: ["mv-scan-pattern", "mv-error-patterns"],
    estimatedHeight: 620,
    load: () => import("./AppPatternsGallery.vue"),
  },
  {
    id: "mv-os-patterns",
    label: "OS patterns",
    family: "os",
    familyStart: true,
    anchors: ["mv-os-chrome", "mv-os-tabbar", "mv-os-sheets"],
    estimatedHeight: 740,
    load: () => import("./OsPatternsGallery.vue"),
  },
];
