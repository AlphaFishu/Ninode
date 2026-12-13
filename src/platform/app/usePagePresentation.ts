import { onBeforeUnmount, watchEffect } from "vue";
import { useStudioContext } from "./context";

export interface PagePresentationOptions {
  ownsHomeIndicator?: boolean | (() => boolean);
}

/**
 * Lets a mounted page publish the presentation currently visible on screen
 * (e.g. a dialog or error) and whether the page draws its own lower safe area.
 * Identity only: never navigates, mutates data, or blocks input.
 */
export function usePagePresentation(
  read: () => string,
  options: PagePresentationOptions = {},
): void {
  const studio = useStudioContext();
  const stop = watchEffect(() => {
    const value = read() || "normal";
    const owns =
      typeof options.ownsHomeIndicator === "function"
        ? Boolean(options.ownsHomeIndicator())
        : Boolean(options.ownsHomeIndicator);
    studio.publishPagePresentation(value, owns);
  });

  onBeforeUnmount(() => {
    stop();
    studio.publishPagePresentation("normal", false);
  });
}

/**
 * Lets a pushed page title its top bar with live data (a contact or listing name).
 * Cleared by the next navigation, never on unmount: the leaving page unmounts after the
 * new page has mounted.
 */
export function usePageTitle(read: () => string): void {
  const studio = useStudioContext();
  watchEffect(() => studio.setPageTitle(read()));
}
