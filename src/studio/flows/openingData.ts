import { ref } from "vue";
import type { StudioContext } from "../../platform/app/context";
import type { JourneyScenario } from "./journeys";

/**
 * How a flow opens: the starting data and the conditions its own `start` sets, as one key. Two
 * flows on the same first page look alike only when this matches too: Meridian's "Book a Flight"
 * opens Home as a new traveller on a day with no flight, a different Home from the travel-day one
 * (owner, 2026-12-10).
 *
 * The `start` runs against a stand-in studio that only records what it asks for, judged from the
 * app's first preset so the answer never moves while someone tests. Nothing real changes. A
 * condition set to its scope's first choice (the default) counts as not set.
 */
export function openingOf(line: JourneyScenario, studio: StudioContext): string {
  const base = studio.pack.data.presets[0]?.id ?? "default";
  if (!line.start) return base;
  let preset = base;
  const conditions = new Map<string, string>();
  const baseData = ref(studio.pack.data.create(base));
  const baseId = ref(base);
  const standIn = new Proxy(studio, {
    get(target, prop, receiver) {
      if (prop === "data") return baseData;
      if (prop === "startingData") return baseId;
      if (prop === "applyStartingData") return (id: string) => (preset = id);
      if (prop === "chooseJourney")
        return (id: string, scope = "") => {
          const first = studio.pack.scenarios.journeyChoices(scope)[0]?.id;
          if (id === first) conditions.delete(scope);
          else conditions.set(scope, id);
        };
      const value = Reflect.get(target, prop, receiver);
      return typeof value === "function" ? () => undefined : value;
    },
  });
  try {
    line.start(standIn);
  } catch {
    return `${line.id}:own-start`;
  }
  const set = [...conditions].sort().map(([scope, id]) => `${scope}=${id}`);
  return [preset, ...set].join("|");
}
