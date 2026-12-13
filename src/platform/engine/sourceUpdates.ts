// While the dev server runs, an agent adds and changes Sources (an app and its design system)
// as the designer watches. The lists of products and design systems update in place, so a new
// Source only appears in the source menu; when the Source on screen itself changed, the studio
// is drawn again from it (App.vue). Never used in a build: import.meta.hot is undefined there.

export const SOURCE_CHANGE_EVENT = "studio:source-changed";

export interface SourceChange {
  /** Products whose pack changed (not the ones only added or removed). */
  products?: string[];
  /** Design systems whose adapter changed. */
  designSystems?: string[];
}

/** Ids present before and after whose object is a new one. */
export function packsChanged<T>(before: Record<string, T>, after: Record<string, T>): string[] {
  return Object.keys(after).filter((id) => id in before && before[id] !== after[id]);
}

export function announceSourceChange(change: SourceChange): void {
  if (typeof window === "undefined") return;
  if (!change.products?.length && !change.designSystems?.length) return;
  window.dispatchEvent(new CustomEvent<SourceChange>(SOURCE_CHANGE_EVENT, { detail: change }));
}
