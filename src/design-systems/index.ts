import { shallowReactive } from "vue";
import type { DesignSystemAdapter } from "../platform/app/types";
import { announceSourceChange, packsChanged } from "../platform/engine/sourceUpdates";
import { foundationsCss, resolveFoundations } from "../platform/app/foundations";
import ownAdapters from "./own";

// A design system lives here, or in a Source folder of its own: a sample
// (samples/<id>/design-system) or the designer's own (workspace/profiles/<id>/design-system).
const sampleModules = import.meta.glob<DesignSystemAdapter>("../../samples/*/design-system/adapter.ts", {
  eager: true,
  import: "default",
});
const modules = {
  ...ownAdapters,
  ...import.meta.glob<DesignSystemAdapter>("./*/adapter.ts", { eager: true, import: "default" }),
  ...sampleModules,
};

/**
 * The author's samples (Meridian Air, Farnest) are tagged "Sample" wherever design systems are
 * listed. It follows from where a design system lives (samples/), not from a setting, so no edit
 * to a sample can take the tag off; the designer's own design systems never have it. Locked by
 * tests/sample-tag.test.mjs (owner, 2026-12-11).
 */
const sampleDesignSystemIds = new Set(
  Object.values(sampleModules)
    .filter((adapter): adapter is DesignSystemAdapter => Boolean(adapter))
    .map((adapter) => adapter.id),
);
export const isSampleDesignSystem = (id: string): boolean => sampleDesignSystemIds.has(id);

// The lists stay the same objects while the dev server adds or changes a Source, so a new design
// system shows up without reloading the page (sourceUpdates.ts).
interface DesignSystemLists {
  byId: Record<string, DesignSystemAdapter>;
  all: DesignSystemAdapter[];
}
const lists: DesignSystemLists = import.meta.hot?.data.lists ?? {
  byId: shallowReactive<Record<string, DesignSystemAdapter>>({}),
  all: shallowReactive<DesignSystemAdapter[]>([]),
};
const before = { ...lists.byId };
// A build leaves any local-only design system out (scripts/source-assets-plugin.mjs).
const next = Object.fromEntries(
  Object.values(modules)
    .filter((adapter): adapter is DesignSystemAdapter => Boolean(adapter))
    .map((adapter) => [adapter.id, adapter]),
);
for (const id of Object.keys(lists.byId)) if (!(id in next)) delete lists.byId[id];
Object.assign(lists.byId, next);
lists.all.splice(0, lists.all.length, ...Object.values(next));

export const designSystems: Record<string, DesignSystemAdapter> = lists.byId;

export const designSystemList: readonly DesignSystemAdapter[] = lists.all;

export function getDesignSystem(id: string): DesignSystemAdapter | undefined {
  return designSystems[id];
}

/** The resolved design contract of a design system (its file over platform defaults). */
export const getFoundations = (ds: DesignSystemAdapter) => resolveFoundations(ds.foundations);

// Expose each design system's contract as --app-* properties on its own surface.
if (typeof document !== "undefined") {
  for (const ds of designSystemList) {
    const resolved = getFoundations(ds);
    for (const error of resolved.errors) console.error(`[${ds.id}] design contract: ${error}`);
    const tag =
      document.head.querySelector<HTMLStyleElement>(`style[data-ds-foundations="${ds.id}"]`) ??
      document.head.appendChild(document.createElement("style"));
    tag.dataset.dsFoundations = ds.id;
    tag.textContent = foundationsCss(ds.id, resolved, {
      steps: ds.textSizeSteps ?? [],
      smallBelow: ds.textSizeSmallBelow,
      device: ds.device,
    });
  }
}

if (import.meta.hot) {
  if (import.meta.hot.data.lists) announceSourceChange({ designSystems: packsChanged(before, next) });
  import.meta.hot.data.lists = lists;
  import.meta.hot.accept();
}
