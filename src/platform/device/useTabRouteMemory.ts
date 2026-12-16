import { computed, watch, type ComputedRef } from "vue";
import type { StudioContext } from "../app/context";
import type { RouteId } from "../app/types";

/**
 * Keeps each bottom tab bound to the active project A/B variant (a project page with `tab: "<id>"`)
 * while switching tabs inside the same project, and clears the binding when switching to Master,
 * another project, or another product.
 */
export function useTabRouteMemory(
  studio: StudioContext,
  activeRoute: ComputedRef<RouteId>,
) {
  const activeTabId = computed(
    () =>
      studio.allRoutes.value.find((r) => r.id === activeRoute.value)?.tab ??
      activeRoute.value,
  );

  const tabRouteMemory = new Map<string, string>();

  watch(
    () => [studio.projectId.value, studio.originalOnly.value, studio.pack.id] as const,
    () => {
      tabRouteMemory.clear();
    },
  );

  watch(
    () => [studio.route.value, studio.allRoutes.value.length] as const,
    ([routeId]) => {
      if (studio.originalOnly.value) return;
      const entry = studio.allRoutes.value.find((r) => r.id === routeId);
      if (entry?.tab && studio.pack.rootScreens.some((s) => s.id === entry.tab)) {
        tabRouteMemory.set(entry.tab, entry.id);
      } else if (studio.pack.rootScreens.some((s) => s.id === routeId)) {
        tabRouteMemory.set(routeId, routeId);
      }
    },
    { immediate: true },
  );

  function selectTab(tabId: string) {
    const remembered = tabRouteMemory.get(tabId);
    const target =
      remembered &&
      !studio.originalOnly.value &&
      studio.allRoutes.value.some((r) => r.id === remembered)
        ? remembered
        : tabId;
    studio.navigate(target, false);
  }

  return { activeTabId, selectTab };
}
