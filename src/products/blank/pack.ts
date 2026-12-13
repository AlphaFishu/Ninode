import { definePack, type BaseData } from "../../platform/app/types";
import EmptyProductPage from "./EmptyProductPage.vue";
import registry from "./pageReferences/registry.json" with { type: "json" };

export interface BlankData extends BaseData {
  note: string;
}

export default definePack<BlankData>({
  id: "blank",
  name: "Blank",
  version: "0.1.0",
  designSystem: "starter",
  locales: [{ id: "en", label: "English", lang: "en" }],
  rootScreens: [],
  homeRoute: "empty",
  domains: [
    {
      id: "blank",
      label: "Blank",
      description: "Placeholder empty product screen.",
      entry: "empty",
      sourceFeature: "blank",
      routes: [
        {
          id: "empty",
          title: "Empty screen",
          component: EmptyProductPage,
        },
      ],
    },
  ],
  featureRoutes: [],
  featureEntries: [],
  entrySlots: [],
  data: {
    presets: [
      {
        id: "default",
        name: "Empty",
        description: "Default empty starting data.",
      },
    ],
    create: () => ({
      updatedAt: "2026-12-05T00:00:00.000Z",
      note: "",
    }),
    validate: (input) => {
      if (!input || typeof input !== "object" || Array.isArray(input)) {
        return { error: "Blank data must be an object." };
      }
      const raw = input as Record<string, unknown>;
      if (typeof raw.updatedAt !== "string") {
        return { error: "Blank data requires an updatedAt timestamp." };
      }
      if (raw.note !== undefined && typeof raw.note !== "string") {
        return { error: "Blank note must be a string." };
      }
      return {
        data: {
          updatedAt: raw.updatedAt,
          note: typeof raw.note === "string" ? raw.note.slice(0, 500) : "",
        },
      };
    },
    clearInteractions: (current) => ({ ...current }),
    fields: [],
  },
  scenarios: {
    journeyScope: (route) => `page:${route}`,
    journeyChoices: () => [{ id: "happy", label: "Default" }],
    pageStates: () => [
      { id: "ready", label: "Ready" },
      { id: "skeleton", label: "Skeleton" },
      { id: "loading", label: "Loading" },
      { id: "offline", label: "Offline" },
      { id: "load-error", label: "Load error" },
      { id: "maintenance", label: "Maintenance" },
      { id: "offline-sheet", label: "Offline sheet" },
    ],
    sectionSlots: () => [],
    pageData: () => ({ fields: [], capabilities: [] }),
    branches: {},
  },
  journeys: [],
  pageReferences: {
    registry: registry as {
      version: 1;
      pages: { id: string; entryCode: number; route: string; flow: string; file: string }[];
    },
    presetCodes: { default: 0 },
    stateCodes: {
      ready: 0,
      skeleton: 1,
      loading: 2,
      offline: 3,
      "load-error": 4,
      maintenance: 5,
      "offline-sheet": 6,
    },
    journeyCodes: { happy: 0 },
    presentationCodes: { normal: 0 },
  },
  knowledge: ".md/products/blank",
});
