/**
 * Arriving at a place: an app's Master or one of its projects, opened from outside the place
 * (the start page's View, the project menu, the pane's project list, another app, a project the
 * agent archived). Every way in lands the same (owner, 2026-12-12: "it shouldn't be fixed just for
 * this case"): the phone opens the app at that place's start, from the top, and the pane starts
 * fresh there. A refresh is not an arrival: it comes back to the page it was on.
 *
 * A switch to another app remounts the studio, so the arrival it asks for waits here until the
 * new studio opens.
 */
/**
 * A project flow to start on arriving, asked by the start page's View: the arrival starts it as
 * picking it in the pane does (its starting data and conditions, then its first screen).
 */
let landing: { flowId: string; focus: string | null } | null = null;

/**
 * The next arrival into a project starts this flow of it rather than opening at its start, and
 * may ask the flow's first screen to show one item first (`arrivalFocus`).
 */
export function requestLanding(flowId: string | null, focus: string | null = null) {
  landing = flowId ? { flowId, focus } : null;
}

/** The flow (and item) the arrival asked for, once. */
export function takeLanding(): { flowId: string; focus: string | null } | null {
  const asked = landing;
  landing = null;
  return asked;
}

type ArrivalListener = (projectSlug: string | null, flowId: string | null) => void;

const listeners = new Set<ArrivalListener>();
let pending: { productId: string; projectSlug: string | null } | null = null;

/** Another app is about to open: arrive at this place in it once it has. */
export function requestArrival(productId: string, projectSlug: string | null) {
  pending = { productId, projectSlug };
}

/** The arrival asked for this app, once. */
export function takeArrival(productId: string): { projectSlug: string | null } | null {
  if (!pending || pending.productId !== productId) return null;
  const { projectSlug } = pending;
  pending = null;
  return { projectSlug };
}

/** Tells whoever keeps a place (the pane) that the studio just arrived somewhere. */
export function announceArrival(projectSlug: string | null, flowId: string | null = null) {
  for (const listener of listeners) listener(projectSlug, flowId);
}

export function onArrival(listener: ArrivalListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
