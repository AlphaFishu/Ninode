import type { ProjectListEntry, StudioContext } from "../../platform/app/context";

/** One page a project touched, named as the designer sees it. */
export interface ChangeLine {
  id: string;
  title: string;
  /** The page tags' own words (owner, 2026-12-10): Modified, or Custom design for a page it made. */
  word: "Modified" | "Custom design";
}

function titleOf(studio: StudioContext, id: string, given: string): string {
  if (given) return given;
  const route = studio.allRoutes.value.find((r) => r.id === id);
  return route ? studio.studioText(route.title) : id;
}

export function changeLinesOf(studio: StudioContext, entry: ProjectListEntry): ChangeLine[] {
  return (entry.changes ?? []).map((change) => ({
    id: change.id,
    title: titleOf(studio, change.id, change.kind === "fork" ? "" : change.title),
    word: change.kind === "fork" ? "Modified" : "Custom design",
  }));
}

/** One short line for a project row: what it changed, in page names. */
export function changeSummary(studio: StudioContext, entry: ProjectListEntry): string {
  const lines = changeLinesOf(studio, entry);
  if (!lines.length) return entry.merged ? "All of it is in Master" : "Nothing changed yet";
  const names = lines.slice(0, 2).map((line) => line.title);
  const more = lines.length - names.length;
  return more > 0 ? `${names.join(", ")} and ${more} more` : names.join(", ");
}
