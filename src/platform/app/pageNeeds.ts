import { ref } from "vue";
import type { StudioContext } from "./context";
import type { JourneyScenario } from "./flowTypes";
import type { BaseData, RouteId } from "./types";
import { findRoute } from "./arrival";

/**
 * Arriving at a page the way its path arrives (owner, 2026-12-13): a jump from a map, the overview,
 * "Go to screen" or a flow's first step never lands on a page that has nothing to show and no way
 * on. A page says what it needs (`AppFlowRoute.needs`) and what the steps before it hand it
 * (`arrive`). On a jump the studio:
 *  1. keeps the test as it is when the page already has what it needs;
 *  2. otherwise opens it the way a flow that leads here opens: the flow shown first, then any other
 *     flow with this page, then each starting data in turn;
 *  3. then does what the steps before it do on the way, from that data (`arrive`: pick the flight);
 *  4. when nothing gives it, leaves the test as it is (the phone says what the page needs).
 * `needs` reads only the test data and `arrive` only picks within it, so every way is tried on a
 * stand-in first and the real test changes only for the way that works.
 */

/** What a page cannot show without right now, in the designer's words; null when it can show. */
export function pageNeed(studio: StudioContext, route: RouteId): string | null {
  const page = findRoute(studio.pack, route);
  if (!page?.needs) return null;
  try {
    return page.needs(studio) || null;
  } catch {
    return null;
  }
}

/** A way to open a page that gives it what it needs. */
export interface ArrivalWay {
  /** The flow whose opening it takes, or none when the data at hand already does. */
  flow?: JourneyScenario;
  /** The starting data it takes when no flow leads here with it. */
  preset?: string;
}

const cloneData = <T>(data: T): T => JSON.parse(JSON.stringify(data)) as T;

/**
 * A stand-in for the studio on a copy of the test data: a flow's opening and a page's `arrive`
 * run on it without touching the real test. Starting data swaps the copy; conditions and
 * everything else the opening asks for do nothing here.
 */
export function trialStudio(studio: StudioContext): StudioContext {
  const data = ref(cloneData(studio.data.value) as BaseData);
  const startingData = ref(studio.startingData.value);
  return new Proxy(studio, {
    get(target, prop, receiver) {
      if (prop === "data") return data;
      if (prop === "startingData") return startingData;
      if (prop === "applyStartingData")
        return (id: string) => {
          if (!target.pack.data.presets.some((preset) => preset.id === id)) return;
          startingData.value = id;
          data.value = target.pack.data.create(id);
        };
      if (prop === "editPreviewData") return (mutate: (data: BaseData) => void) => mutate(data.value);
      const value = Reflect.get(target, prop, receiver);
      return typeof value === "function" ? () => undefined : value;
    },
  }) as StudioContext;
}

/**
 * Does this way give the page what it needs? Tried on a stand-in. `needs` reads only the data, so
 * the trial never runs `arrive`: a pick is the app's own state, and asking must change nothing
 * (the map asks while it draws).
 */
function works(studio: StudioContext, route: RouteId, way: ArrivalWay): boolean {
  const page = findRoute(studio.pack, route);
  const trial = trialStudio(studio);
  try {
    if (way.flow?.start) way.flow.start(trial);
    if (way.preset) trial.applyStartingData(way.preset);
    return !page?.needs?.(trial);
  } catch {
    return false;
  }
}

/**
 * The way to open a page so it has what it needs: null when the test already gives it (after the
 * steps before it pick from the data), a flow or starting data to open it with, or `unmet` with
 * what it needs when nothing gives it. Changes nothing.
 */
export function wayToArrive(
  studio: StudioContext,
  route: RouteId,
  flows: readonly JourneyScenario[] = [],
  shown?: JourneyScenario | null,
): ArrivalWay | { unmet: string } | null {
  const page = findRoute(studio.pack, route);
  if (!page?.needs) return null;
  if (!pageNeed(studio, route)) return null;
  const leading = [shown, ...flows.filter((flow) => flow !== shown)].filter(
    (flow): flow is JourneyScenario =>
      !!flow?.start && flow.nodes.some((node) => node.route === route),
  );
  for (const flow of leading) if (works(studio, route, { flow })) return { flow };
  for (const preset of studio.pack.data.presets)
    if (works(studio, route, { preset: preset.id })) return { preset: preset.id };
  return { unmet: pageNeed(studio, route) ?? "" };
}

/**
 * Gets the test ready for a jump to this page, the way `wayToArrive` finds. Returns what changed
 * the test data, for the studio to say so, or what the page still needs.
 */
export function prepareArrival(
  studio: StudioContext,
  route: RouteId,
  flows: readonly JourneyScenario[] = [],
  shown?: JourneyScenario | null,
): { opened?: ArrivalWay; unmet?: string } {
  const way = wayToArrive(studio, route, flows, shown);
  const page = findRoute(studio.pack, route);
  if (way && "unmet" in way) return { unmet: way.unmet };
  if (way?.flow?.start) way.flow.start(studio);
  if (way?.preset) studio.applyStartingData(way.preset);
  // After a new opening the steps before it pick, as tapping through would.
  if (way) page?.arrive?.(studio);
  return way ? { opened: way } : {};
}
