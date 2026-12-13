import { computed, ref, type ComputedRef, type Ref } from "vue";
import type { ProductPack, RouteId, SceneChoice, ScenePlan } from "../../app/types";
import { cloneScenePlan, createScenePlan, sanitizeScenePlan } from "./planModel";

export type SceneTab = "journey" | "state" | "data";

export interface ScenePlanner {
  scenePlan: Ref<ScenePlan>;
  sceneScope: ComputedRef<string>;
  sceneJourney: ComputedRef<string>;
  pageScene: ComputedRef<string>;
  sectionScenes: ComputedRef<Record<string, string>>;
  journeyChoices: ComputedRef<readonly SceneChoice[]>;
  pageStates: ComputedRef<readonly SceneChoice[]>;
  sectionSlots: ComputedRef<readonly { slot: string; label: string }[]>;
  journeyChoiceForScope: (scope: string) => {
    outcome: string;
    isHappy: boolean;
    isPending: boolean;
  };
  chooseJourney: (outcomeId: string, scope?: string) => void;
  choosePage: (stateId: string, route?: RouteId) => void;
  setSectionScene: (slot: string, stateId: string, route?: RouteId) => void;
  resetSceneTab: (tab: SceneTab) => void;
  restoreScenePlan: (plan: unknown, validRoutes?: ReadonlySet<RouteId>) => {
    ok: boolean;
    error?: string;
  };
}

export function useScenePlanner(
  pack: Pick<ProductPack, "scenarios">,
  activeRoute: Ref<RouteId>,
  hooks: {
    onStateChanged?: () => void;
    onPlanChanged?: () => void;
  } = {},
): ScenePlanner {
  const scenePlan = ref<ScenePlan>(createScenePlan());

  const sceneScope = computed(
    () => pack.scenarios.journeyScope(activeRoute.value) || `page:${activeRoute.value}`,
  );

  const journeyChoices = computed(() => pack.scenarios.journeyChoices(sceneScope.value));
  const pageStates = computed(() => pack.scenarios.pageStates(activeRoute.value));
  const sectionSlots = computed(() => pack.scenarios.sectionSlots(activeRoute.value));

  const sceneJourney = computed(() => {
    const scope = sceneScope.value;
    const saved = scenePlan.value.journeys[scope];
    const choices = journeyChoices.value;
    if (saved && (!choices.length || choices.some((c) => c.id === saved))) return saved;
    return choices[0]?.id ?? "happy";
  });

  const pageScene = computed(() => {
    const route = activeRoute.value;
    const saved = scenePlan.value.pages[route];
    const states = pageStates.value;
    if (saved && (!states.length || states.some((s) => s.id === saved))) return saved;
    return states[0]?.id ?? "ready";
  });

  const sectionScenes = computed(() => {
    const route = activeRoute.value;
    const raw = scenePlan.value.sections[route] ?? {};
    const out: Record<string, string> = {};
    for (const slot of sectionSlots.value) {
      out[slot.slot] = raw[slot.slot] ?? "ready";
    }
    return out;
  });

  function journeyChoiceForScope(scope: string) {
    const choices = pack.scenarios.journeyChoices(scope);
    const defaultId = choices[0]?.id ?? "happy";
    const selected = scenePlan.value.journeys[scope];
    const outcome =
      selected && (!choices.length || choices.some((c) => c.id === selected))
        ? selected
        : defaultId;
    const isHappy = outcome === defaultId;
    const isPending = !isHappy && (outcome === "pending" || outcome.startsWith("pending"));
    return { outcome, isHappy, isPending };
  }

  function chooseJourney(outcomeId: string, scope = sceneScope.value) {
    const choices = pack.scenarios.journeyChoices(scope);
    if (choices.length && !choices.some((c) => c.id === outcomeId)) return;
    const next = cloneScenePlan(scenePlan.value);
    if (choices[0] && outcomeId === choices[0].id) {
      delete next.journeys[scope];
    } else {
      next.journeys[scope] = outcomeId;
    }
    scenePlan.value = next;
    hooks.onPlanChanged?.();
  }

  function choosePage(stateId: string, route = activeRoute.value) {
    const states = pack.scenarios.pageStates(route);
    if (states.length && !states.some((s) => s.id === stateId)) return;
    const next = cloneScenePlan(scenePlan.value);
    const defaultId = states[0]?.id ?? "ready";
    if (stateId === defaultId) {
      delete next.pages[route];
    } else {
      next.pages[route] = stateId;
    }
    scenePlan.value = next;
    hooks.onStateChanged?.();
    hooks.onPlanChanged?.();
  }

  function setSectionScene(slot: string, stateId: string, route = activeRoute.value) {
    const slots = pack.scenarios.sectionSlots(route);
    if (slots.length && !slots.some((s) => s.slot === slot)) return;
    const next = cloneScenePlan(scenePlan.value);
    const current = { ...(next.sections[route] ?? {}) };
    if (!stateId || stateId === "ready") {
      delete current[slot];
    } else {
      current[slot] = stateId;
    }
    if (Object.keys(current).length) {
      next.sections[route] = current;
    } else {
      delete next.sections[route];
    }
    scenePlan.value = next;
    hooks.onStateChanged?.();
    hooks.onPlanChanged?.();
  }

  function resetSceneTab(tab: SceneTab) {
    const next = cloneScenePlan(scenePlan.value);
    if (tab === "journey") {
      delete next.journeys[sceneScope.value];
      for (const scope of pack.scenarios.conditionSets?.(sceneScope.value) ?? []) {
        delete next.journeys[scope];
      }
    } else if (tab === "state") {
      delete next.pages[activeRoute.value];
      delete next.sections[activeRoute.value];
      hooks.onStateChanged?.();
    }
    // Data tab has no destructive reset; defaults come back through Preset.
    scenePlan.value = next;
    hooks.onPlanChanged?.();
  }

  function restoreScenePlan(
    input: unknown,
    validRoutes?: ReadonlySet<RouteId>,
  ): { ok: boolean; error?: string } {
    const result = sanitizeScenePlan(input, pack, validRoutes);
    if (result.error) return { ok: false, error: result.error };
    scenePlan.value = result.plan;
    hooks.onStateChanged?.();
    return { ok: true };
  }

  return {
    scenePlan,
    sceneScope,
    sceneJourney,
    pageScene,
    sectionScenes,
    journeyChoices,
    pageStates,
    sectionSlots,
    journeyChoiceForScope,
    chooseJourney,
    choosePage,
    setSectionScene,
    resetSceneTab,
    restoreScenePlan,
  };
}
