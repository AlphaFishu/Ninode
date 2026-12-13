import { ref, watch } from "vue";
import { markTourPending, restartTour, tourDone } from "./tour/tour";

export type WorkspaceView = "app" | "flows" | "design-system" | "start";
const workspaceViews: WorkspaceView[] = ["app", "flows", "design-system", "start"];

const viewOf = (href: string): WorkspaceView => {
  const value = new URL(href).searchParams.get("view") as WorkspaceView;
  return workspaceViews.includes(value) ? value : "app";
};

/**
 * Someone new opens the studio on the start page with the tour (owner, 2026-12-12: "when user run
 * it for first time it land on new product profile page with tutorial only for first time running
 * (until user finish tutorial or click skip once, that count as done first time)"). So it is their
 * first run until the tour is finished or skipped once, however often they reload. An address that
 * asks for a page or a view still opens it; their first View of a sample then starts the tour.
 * Decided once per page load, before the first studio mounts.
 */
let firstRunChecked = false;
function opensOnStart(href: string): boolean {
  if (firstRunChecked) return false;
  firstRunChecked = true;
  if (tourDone()) return false;
  const url = new URL(href);
  const asksForSomething =
    url.hash.length > 1 || ["view", "product", "project"].some((key) => url.searchParams.has(key));
  if (asksForSomething) {
    markTourPending();
    return false;
  }
  restartTour();
  return true;
}

/**
 * Workspace views live in `?view=`, apart from the phone's `#/route`.
 * Choosing a view from the top bar replaces the current history entry, except
 * leaving the start page, which adds one so Back returns to it. The
 * browser's Back and Forward are followed: when the address changes under us,
 * the view follows it. See `leaveForApp` for returning from a flow.
 */
export function useWorkspaceNavigation() {
  const view = ref<WorkspaceView>(viewOf(window.location.href));
  if (opensOnStart(window.location.href)) {
    view.value = "start";
    const url = new URL(window.location.href);
    url.searchParams.set("view", "start");
    window.history.replaceState(window.history.state, "", url);
  }
  watch(view, (next, previous) => {
    const current = new URL(window.location.href);
    if (viewOf(current.href) === next) return;
    if (next === "app") current.searchParams.delete("view");
    else current.searchParams.set("view", next);
    // Leaving the start page adds a history entry, so browser Back returns to it (owner,
    // 2026-12-11: "i cant hit browser back to go back to new profile page if i hit view app").
    if (previous === "start") window.history.pushState(window.history.state, "", current);
    else window.history.replaceState(window.history.state, "", current);
  });
  window.addEventListener("popstate", () => {
    view.value = viewOf(window.location.href);
  });
  /**
   * Go to the app from a document view and keep that view as the previous
   * history entry, so one browser Back returns to it. Call after the phone has
   * navigated: if the route change already added an entry, none is added here.
   */
  function leaveForApp(hashBefore: string) {
    if (view.value === "app") return;
    if (window.location.hash === hashBefore)
      window.history.pushState(window.history.state, "", window.location.href);
    view.value = "app";
  }
  return { view, leaveForApp };
}
