import type { BaseData, ProductPack, RouteId, SavedProject, ScenePlan } from "../../app/types";

export const MAX_SCENE_ENTRIES = 250;
export const MAX_SECTION_SLOTS = 20;
export const MAX_IMPORT_BYTES = 1024 * 1024;
export const SLOT_PATTERN = /^[a-z][a-z-]{0,39}$/;

export function emptyScenePlan(): ScenePlan {
  return { journeys: {}, pages: {}, sections: {} };
}

export function validateScenePlan(
  input: unknown,
  pack: Pick<ProductPack, "scenarios">,
  validRoutes?: ReadonlySet<RouteId>,
): { plan?: ScenePlan; error?: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Conditions must be an object." };
  }
  const raw = input as Record<string, unknown>;
  const allowedKeys = new Set(["journeys", "pages", "sections"]);
  for (const key of Object.keys(raw)) {
    if (!allowedKeys.has(key)) return { error: `Unknown conditions key: ${key}` };
  }

  const journeys: Record<string, string> = {};
  if (raw.journeys !== undefined) {
    if (!raw.journeys || typeof raw.journeys !== "object" || Array.isArray(raw.journeys)) {
      return { error: "Journey conditions must be an object." };
    }
    const entries = Object.entries(raw.journeys as Record<string, unknown>);
    if (entries.length > MAX_SCENE_ENTRIES) {
      return { error: `Journey conditions exceed limit of ${MAX_SCENE_ENTRIES}.` };
    }
    for (const [scope, choiceId] of entries) {
      if (typeof choiceId !== "string") return { error: `Invalid journey choice for ${scope}.` };
      const declared = pack.scenarios.journeyChoices(scope);
      if (declared.length > 0 && !declared.some((c) => c.id === choiceId)) {
        return { error: `Unknown journey choice "${choiceId}" for scope "${scope}".` };
      }
      journeys[scope] = choiceId;
    }
  }

  const pages: Record<string, string> = {};
  if (raw.pages !== undefined) {
    if (!raw.pages || typeof raw.pages !== "object" || Array.isArray(raw.pages)) {
      return { error: "Page state conditions must be an object." };
    }
    const entries = Object.entries(raw.pages as Record<string, unknown>);
    if (entries.length > MAX_SCENE_ENTRIES) {
      return { error: `Page state conditions exceed limit of ${MAX_SCENE_ENTRIES}.` };
    }
    for (const [route, stateId] of entries) {
      if (typeof stateId !== "string") return { error: `Invalid page state for ${route}.` };
      if (validRoutes && !validRoutes.has(route)) {
        return { error: `Unknown route in page states: ${route}` };
      }
      const declared = pack.scenarios.pageStates(route);
      if (declared.length > 0 && !declared.some((c) => c.id === stateId)) {
        return { error: `Unknown page state "${stateId}" for route "${route}".` };
      }
      pages[route] = stateId;
    }
  }

  const sections: Record<string, Record<string, string>> = {};
  if (raw.sections !== undefined) {
    if (!raw.sections || typeof raw.sections !== "object" || Array.isArray(raw.sections)) {
      return { error: "Section state conditions must be an object." };
    }
    const routeEntries = Object.entries(raw.sections as Record<string, unknown>);
    if (routeEntries.length > MAX_SCENE_ENTRIES) {
      return { error: `Section conditions exceed limit of ${MAX_SCENE_ENTRIES}.` };
    }
    for (const [route, slotMap] of routeEntries) {
      if (validRoutes && !validRoutes.has(route)) {
        return { error: `Unknown route in section states: ${route}` };
      }
      if (!slotMap || typeof slotMap !== "object" || Array.isArray(slotMap)) {
        return { error: `Section states for ${route} must be an object.` };
      }
      const slots = Object.entries(slotMap as Record<string, unknown>);
      if (slots.length > MAX_SECTION_SLOTS) {
        return { error: `Section slots for ${route} exceed limit of ${MAX_SECTION_SLOTS}.` };
      }
      const declaredSlots = pack.scenarios.sectionSlots(route);
      const validRouteSections: Record<string, string> = {};
      for (const [slot, stateId] of slots) {
        if (!SLOT_PATTERN.test(slot)) {
          return { error: `Invalid section slot name "${slot}".` };
        }
        if (typeof stateId !== "string") {
          return { error: `Invalid section state for ${route}.${slot}.` };
        }
        if (declaredSlots.length > 0 && !declaredSlots.some((s) => s.slot === slot)) {
          return { error: `Unknown section slot "${slot}" for route "${route}".` };
        }
        validRouteSections[slot] = stateId;
      }
      sections[route] = validRouteSections;
    }
  }

  return { plan: { journeys, pages, sections } };
}

const SETUP_KEYS = new Set([
  "schema",
  "startRoute",
  "startingData",
  "featureEnabled",
  "data",
  "conditions",
]);

export function validateSavedProject<TData extends BaseData>(
  input: unknown,
  pack: ProductPack<TData>,
  validRoutes: ReadonlySet<RouteId>,
): { setup?: SavedProject; error?: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Setup must be an object." };
  }
  const raw = input as Record<string, unknown>;
  for (const key of Object.keys(raw)) {
    if (!SETUP_KEYS.has(key)) return { error: `Unexpected setup key: ${key}` };
  }
  for (const key of SETUP_KEYS) {
    if (!(key in raw)) return { error: `Missing setup key: ${key}` };
  }
  if (raw.schema !== 1) return { error: "Unsupported setup schema version." };
  if (typeof raw.startRoute !== "string" || !validRoutes.has(raw.startRoute)) {
    return { error: `Unknown startRoute: ${String(raw.startRoute)}` };
  }
  if (
    typeof raw.startingData !== "string" ||
    !pack.data.presets.some((preset) => preset.id === raw.startingData)
  ) {
    return { error: `Unknown startingData preset: ${String(raw.startingData)}` };
  }
  if (typeof raw.featureEnabled !== "boolean") {
    return { error: "featureEnabled must be a boolean." };
  }
  const dataCheck = pack.data.validate(raw.data);
  if (dataCheck.error || !dataCheck.data) {
    return { error: dataCheck.error || "Invalid product data." };
  }
  const condCheck = validateScenePlan(raw.conditions, pack, validRoutes);
  if (condCheck.error || !condCheck.plan) {
    return { error: condCheck.error || "Invalid conditions." };
  }
  return {
    setup: {
      schema: 1,
      startRoute: raw.startRoute,
      startingData: raw.startingData,
      featureEnabled: raw.featureEnabled,
      data: dataCheck.data,
      conditions: condCheck.plan,
    },
  };
}

export function parseBoundedJson(raw: string): { value?: unknown; error?: string } {
  if (typeof raw !== "string") return { error: "Input must be a JSON string." };
  if (new TextEncoder().encode(raw).byteLength > MAX_IMPORT_BYTES) {
    return { error: `Imported JSON exceeds the ${MAX_IMPORT_BYTES} byte limit.` };
  }
  try {
    return { value: JSON.parse(raw) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Invalid JSON." };
  }
}
