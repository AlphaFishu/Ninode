import type { Component } from "vue";
import type {
  AppChrome,
  AppFlowRoute,
  BaseData,
  DesignSystemAdapter,
  Localized,
  ProductPack,
  RouteId,
} from "../app/types";

export interface ResolvedRoute {
  id: RouteId;
  title: Localized;
  component: Component;
  chrome?: AppChrome | (() => AppChrome);
  isRoot: boolean;
  source: "root" | "domain" | "feature" | "project";
  domainId?: string;
  /** A project page standing in for this tab's home screen: shown with the tab bar, that tab lit. */
  tab?: RouteId;
}

export interface PackRouteRegistry {
  allRoutes: Map<RouteId, ResolvedRoute>;
  masterRoutes: Map<RouteId, ResolvedRoute>;
  hasRoute: (route: RouteId) => boolean;
  getRoute: (route: RouteId) => ResolvedRoute | undefined;
  isRootRoute: (route: RouteId) => boolean;
  listRoutes: () => ResolvedRoute[];
  registerProjectRoute: (route: {
    id: RouteId;
    title: Localized;
    component: Component;
    tab?: RouteId;
  }) => boolean;
}

export function createPackRouteRegistry<TData extends BaseData>(
  pack: ProductPack<TData>,
): PackRouteRegistry {
  const allRoutes = new Map<RouteId, ResolvedRoute>();
  const masterRoutes = new Map<RouteId, ResolvedRoute>();

  for (const root of pack.rootScreens) {
    const entry: ResolvedRoute = {
      id: root.id,
      title: root.label,
      component: root.component,
      chrome: root.chrome,
      isRoot: true,
      source: "root",
    };
    allRoutes.set(root.id, entry);
    masterRoutes.set(root.id, entry);
  }

  for (const domain of pack.domains) {
    for (const route of domain.routes) {
      if (allRoutes.has(route.id)) continue;
      const entry: ResolvedRoute = {
        id: route.id,
        title: route.title,
        component: route.component,
        chrome: route.chrome,
        isRoot: false,
        source: "domain",
        domainId: domain.id,
      };
      allRoutes.set(route.id, entry);
      masterRoutes.set(route.id, entry);
    }
  }

  for (const route of pack.featureRoutes) {
    if (allRoutes.has(route.id)) continue;
    const entry: ResolvedRoute = {
      id: route.id,
      title: route.title,
      component: route.component,
      chrome: route.chrome,
      isRoot: false,
      source: "feature",
    };
    allRoutes.set(route.id, entry);
    masterRoutes.set(route.id, entry);
  }

  /** Adds a project page, or updates one the project's manifest names again (its title, its tab). */
  function registerProjectRoute(route: {
    id: RouteId;
    title: Localized;
    component: Component;
    tab?: RouteId;
  }): boolean {
    const existing = allRoutes.get(route.id);
    if (existing && existing.source !== "project") return false;
    // A variation of a tab's home screen (one project, several designs of Explore) is a top-level
    // screen like the one it stands in for: same chrome, the tab bar, that tab lit.
    const home = route.tab ? allRoutes.get(route.tab) : undefined;
    const standsIn = home?.source === "root" ? home : undefined;
    if (
      existing &&
      existing.title === route.title &&
      existing.component === route.component &&
      existing.tab === standsIn?.id
    ) {
      return false;
    }
    allRoutes.set(route.id, {
      id: route.id,
      title: route.title,
      component: route.component,
      chrome: standsIn?.chrome,
      isRoot: Boolean(standsIn),
      source: "project",
      tab: standsIn?.id,
    });
    return true;
  }

  return {
    allRoutes,
    masterRoutes,
    hasRoute: (id) => allRoutes.has(id),
    getRoute: (id) => allRoutes.get(id),
    isRootRoute: (id) => Boolean(allRoutes.get(id)?.isRoot),
    listRoutes: () => [...allRoutes.values()],
    registerProjectRoute,
  };
}

export function resolveActivePack<TData extends BaseData>(
  packs: Record<string, ProductPack<TData>>,
  designSystems: Record<string, DesignSystemAdapter>,
  requestedProductId?: string | null,
): { pack: ProductPack<TData>; designSystem: DesignSystemAdapter } {
  const entries = Object.values(packs);
  if (!entries.length) {
    throw new Error("No product packs are registered.");
  }
  const nonBlank = entries.filter((p) => p.id !== "blank");
  const pack =
    (requestedProductId && packs[requestedProductId]) ||
    nonBlank[0] ||
    packs.blank ||
    entries[0];

  const designSystem = designSystems[pack.designSystem] ?? designSystems.starter;
  if (!designSystem) {
    throw new Error(
      `Design system "${pack.designSystem}" required by product "${pack.id}" is not installed.`,
    );
  }
  return { pack, designSystem };
}

export function resolveRouteChrome(
  route: Pick<AppFlowRoute, "chrome"> | undefined,
): AppChrome {
  if (!route?.chrome) return {};
  return typeof route.chrome === "function" ? route.chrome() : route.chrome;
}
