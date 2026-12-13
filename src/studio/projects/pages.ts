import { defineAsyncComponent, type Component } from "vue";
import { projectPageRoute } from "./pageRoute.mjs";

type PageLoader = () => Promise<{ default: Component }>;

// Literal glob so Vite discovers project pages in development without virtual modules
// or custom path aliases. In production builds, project pages are omitted cleanly.
const rawProjectPages: Record<string, PageLoader> = import.meta.env.DEV
  ? (import.meta.glob([
      "/workspace/profiles/*/projects/*/pages/*/*.vue",
      "/workspace/author-samples/*/projects/*/pages/*/*.vue",
      "/samples/*/projects/*/pages/*/*.vue",
    ]) as Record<string, PageLoader>)
  : {};

// The same pages as text, loaded only when asked: what a page's code acts on is read from it.
const rawProjectSources: Record<string, () => Promise<string>> = import.meta.env.DEV
  ? (import.meta.glob(
      [
        "/workspace/profiles/*/projects/*/pages/*/*.vue",
        "/workspace/author-samples/*/projects/*/pages/*/*.vue",
        "/samples/*/projects/*/pages/*/*.vue",
      ],
      { query: "?raw", import: "default" },
    ) as Record<string, () => Promise<string>>)
  : {};

/** A project page's code as text, or "" when it cannot be read. */
export async function projectPageSource(page: DiscoveredProjectPage): Promise<string> {
  try {
    return (await rawProjectSources[page.path]?.()) ?? "";
  } catch {
    return "";
  }
}

export interface DiscoveredProjectPage {
  slug: string;
  kind: "new" | "fork";
  id: string;
  name: string;
  path: string;
  component: Component;
}

export interface ProjectPagesIndex {
  newPages: Map<string, DiscoveredProjectPage>;
  forksBySlug: Map<string, Map<string, DiscoveredProjectPage>>;
  collisions: string[];
}

export function buildProjectPagesIndex(
  entries: Record<string, PageLoader> = rawProjectPages,
): ProjectPagesIndex {
  const newPages = new Map<string, DiscoveredProjectPage>();
  const forksBySlug = new Map<string, Map<string, DiscoveredProjectPage>>();
  const collisions: string[] = [];

  for (const [filePath, loader] of Object.entries(entries)) {
    // A project sits in workspace/profiles/<profile>/projects/<slug>/ (or author-samples/<sample>/
    // for work on one of the author's samples), or in samples/<id>/projects/<slug>/ when it is an
    // example that ships with a sample.
    const match = /^\/(?:workspace\/(?:profiles|author-samples)\/[^/]+\/projects|samples\/[^/]+\/projects)\/([^/]+)\/(pages\/(?:new|forks)\/[^/]+\.vue)$/.exec(
      filePath,
    );
    if (!match) continue;
    const [, slug, relativeFile] = match;
    const parsed = projectPageRoute(slug, relativeFile);
    if (!parsed) continue;
    const kind: "new" | "fork" = parsed.kind === "new" ? "new" : "fork";
    const page: DiscoveredProjectPage = {
      slug,
      kind,
      id: parsed.id,
      name: parsed.name,
      path: filePath,
      component: defineAsyncComponent(loader),
    };

    if (parsed.kind === "new") {
      if (newPages.has(parsed.id)) {
        collisions.push(`Duplicate project route "${parsed.id}" skipped (${filePath}).`);
        continue;
      }
      newPages.set(parsed.id, page);
    } else {
      const forkMap = forksBySlug.get(slug) ?? new Map<string, DiscoveredProjectPage>();
      forksBySlug.set(slug, forkMap);
      if (forkMap.has(parsed.id)) {
        collisions.push(
          `Duplicate fork override for route "${parsed.id}" in project "${slug}" skipped (${filePath}).`,
        );
        continue;
      }
      forkMap.set(parsed.id, page);
    }
  }

  return { newPages, forksBySlug, collisions };
}

export const projectPagesIndex = buildProjectPagesIndex();

export function projectOverride(
  activeSlug: string | null,
  routeId: string,
  index: ProjectPagesIndex = projectPagesIndex,
): Component | null {
  if (!activeSlug) return null;
  return index.forksBySlug.get(activeSlug)?.get(routeId)?.component ?? null;
}

export function projectRedesignedRoutes(
  activeSlug: string | null,
  index: ProjectPagesIndex = projectPagesIndex,
): string[] {
  if (!activeSlug) return [];
  return [...(index.forksBySlug.get(activeSlug)?.keys() ?? [])];
}
