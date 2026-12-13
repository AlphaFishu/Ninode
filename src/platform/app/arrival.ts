import { nextTick, ref, type Ref } from "vue";
import type { StudioContext } from "./context";
import type { ArrivalEffects, ProductPack, RouteId } from "./types";

/**
 * A page's arrival: what the user sees when the app lands on it (an OS push, a toast, or both).
 * The product declares it once on the route (`AppFlowRoute.arrival`). The real flow arrives with
 * `arrive`, and the Journey tab plays it again with `replayArrival`: the same code both ways.
 */

/** The page's declared arrival, read now; null when it has none or it fires nothing. */
export function arrivalOf(studio: StudioContext, route: RouteId = studio.route.value): ArrivalEffects | null {
  const declared = findRoute(studio.pack, route)?.arrival?.(studio);
  if (!declared || (!declared.notification && !declared.toast)) return null;
  return declared;
}

/** Fires what an arrival shows. The push shows only when the phone allows it (`sendOsNotification`). */
export function playArrival(studio: StudioContext, effects: ArrivalEffects | null) {
  if (!effects) return;
  if (effects.notification) studio.os.sendOsNotification(effects.notification.title, effects.notification.body);
  if (effects.toast) studio.showToast(effects.toast.title, effects.toast.tone);
}

/** The real flow: open the page and fire what its arrival declares. */
export function arrive(studio: StudioContext, route: RouteId, push = true): RouteId {
  const landed = studio.navigate(route, push);
  playArrival(studio, arrivalOf(studio, landed));
  return landed;
}

/**
 * Plays the arrival of the page in front again: the page comes in with its forward transition
 * and its push and toast fire as in the real flow. Data and the page stay as they are.
 */
export function replayArrival(studio: StudioContext): ArrivalEffects | null {
  const effects = arrivalOf(studio);
  const motion = replayMotion(studio);
  motion.value = true;
  studio.refreshPage();
  // The phone has picked the forward transition for the remount by the next tick.
  void nextTick(() => {
    motion.value = false;
  });
  playArrival(studio, effects);
  return effects;
}

const replays = new WeakMap<object, Ref<boolean>>();

/** True while the phone remounts the page for a replayed arrival (it then uses the forward transition). */
export function replayMotion(studio: StudioContext): Ref<boolean> {
  let flag = replays.get(studio);
  if (!flag) {
    flag = ref(false);
    replays.set(studio, flag);
  }
  return flag;
}

export function findRoute(pack: Pick<ProductPack, "domains" | "featureRoutes">, route: RouteId) {
  for (const domain of pack.domains) {
    const found = domain.routes.find((r) => r.id === route);
    if (found) return found;
  }
  return pack.featureRoutes.find((r) => r.id === route);
}
