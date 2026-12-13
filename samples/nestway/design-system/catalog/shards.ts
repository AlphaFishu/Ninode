import type { CatalogGroup, CatalogShard } from "../../../../src/platform/app/types";

export const nestwayCatalogNavigation: readonly CatalogGroup[] = [
  {
    title: "Foundations",
    links: [
      ["nw-typography", "Typography & numerals"],
      ["nw-radii", "Radii & elevation"],
      ["nw-icons", "Iconography"],
    ],
  },
  {
    title: "Controls",
    links: [
      ["nw-buttons", "Buttons & CTAs"],
      ["nw-inputs", "Inputs, steppers & toggles"],
      ["nw-badges", "Badges & trust tags"],
    ],
  },
  {
    title: "Components",
    links: [
      ["nw-search-pill", "Split search dock & category chips"],
      ["nw-listing-card", "Listing photo card"],
      ["nw-list-rows", "List rows & disclosures"],
      ["nw-banners", "Banners & section slots"],
    ],
  },
  {
    title: "App patterns",
    links: [
      ["nw-reserve-pattern", "Guest pick, pricing & Reserve bar"],
      ["nw-trip-pattern", "Reservation trip card"],
      ["nw-error-patterns", "Error & skeleton loading"],
    ],
  },
  {
    title: "OS patterns",
    links: [
      ["nw-os-chrome", "Navigation header & OS safe area"],
      ["nw-os-tabbar", "5-Tab bar & safe area"],
      ["nw-os-sheets", "Sheets, toasts & OS motion"],
    ],
  },
];

export const nestwayCatalogShards: readonly CatalogShard[] = [
  {
    id: "nw-foundations",
    label: "Foundations",
    family: "app",
    familyStart: true,
    anchors: ["nw-typography", "nw-radii", "nw-icons"],
    estimatedHeight: 1120,
    load: () => import("./FoundationsGallery.vue"),
  },
  {
    id: "nw-controls",
    label: "Controls",
    family: "app",
    anchors: ["nw-buttons", "nw-inputs", "nw-badges"],
    estimatedHeight: 840,
    load: () => import("./ControlsGallery.vue"),
  },
  {
    id: "nw-components",
    label: "Components",
    family: "app",
    anchors: ["nw-search-pill", "nw-listing-card", "nw-list-rows", "nw-banners", "nw-section-slots"],
    estimatedHeight: 1240,
    load: () => import("./ComponentsGallery.vue"),
  },
  {
    id: "nw-app-patterns",
    label: "App patterns",
    family: "app",
    anchors: ["nw-reserve-pattern", "nw-trip-pattern", "nw-error-patterns"],
    estimatedHeight: 960,
    load: () => import("./AppPatternsGallery.vue"),
  },
  {
    id: "nw-os-patterns",
    label: "OS patterns",
    family: "os",
    familyStart: true,
    anchors: ["nw-os-chrome", "nw-os-tabbar", "nw-os-sheets"],
    estimatedHeight: 880,
    load: () => import("./OsPatternsGallery.vue"),
  },
];
