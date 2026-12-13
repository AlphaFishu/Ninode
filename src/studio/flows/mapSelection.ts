import type { JourneyScenario } from "./journeys";

export interface MapSlot {
  key: string;
  name: string;
  line: JourneyScenario;
}

/**
 * Master ("app") is the app's own map and holds every page, so it follows the phone anywhere.
 * A chosen flow stays pinned, and says when the phone has left it.
 */
export function resolveMapSelection(
  scope: string,
  route: string,
  slots: readonly MapSlot[],
  fallback: MapSlot,
) {
  const pinned = scope !== "app";
  const slot = pinned ? slots.find((item) => item.key === scope) : fallback;
  return {
    line: slot?.line ?? null,
    name: slot?.name ?? "Unavailable flow",
    pinned,
    outside:
      pinned &&
      !!slot?.line.nodes.length &&
      !slot.line.nodes.some((node) => node.route === route),
  };
}
