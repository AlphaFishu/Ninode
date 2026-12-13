import type { StudioContext } from "../../platform/app/context";
import { pageNeed, prepareArrival } from "../../platform/app/pageNeeds";
import type { JourneyScenario } from "./journeys";

/**
 * Every jump the studio makes to a page (a step on a map, the overview's Jump, Go to screen, a
 * flow's first screen) goes through here, so it arrives the way the path arrives: the page gets
 * what the steps before it hand it, or the test opens the way a flow that leads there opens
 * (`platform/app/pageNeeds.ts`). When the test data changed for it, the studio says so and why.
 */
export function openStep(
  studio: StudioContext,
  route: string,
  options: { flows?: readonly JourneyScenario[]; shown?: JourneyScenario | null; push?: boolean } = {},
) {
  const need = pageNeed(studio, route);
  const { opened } = prepareArrival(studio, route, options.flows ?? [], options.shown);
  studio.os.openApp();
  studio.navigate(route, options.push ?? true);
  if (opened && need) {
    const page = studio.allRoutes.value.find((item) => item.id === route);
    const title = page ? studio.studioText(page.title) : route;
    const preset = studio.pack.data.presets.find((item) => item.id === studio.startingData.value);
    const data = preset ? `“${preset.name}” data` : "other starting data";
    studio.showStudioToast(`${title} needs ${need}`, {
      detail: opened.flow
        ? `Opened the way “${opened.flow.title}” starts, with ${data}.`
        : `Opened with ${data}.`,
      duration: 6000,
    });
  }
}
