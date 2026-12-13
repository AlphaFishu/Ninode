import type { ArrivalEffects } from "../../platform/app/types";

/**
 * What the Journey tab's "Play Animation Again" says, in the designer's words: what will play, and, when
 * the phone will not show the push, why (never a silent miss).
 */
export function arrivalSummary(
  effects: ArrivalEffects,
  phone: { notificationsAllowed: boolean; doNotDisturb: boolean },
): { plays: string; note: string | null } {
  const parts = [effects.notification && "Push notification", effects.toast && "toast"].filter(Boolean) as string[];
  const plays = parts.join(", ").replace(/^t/, "T");
  let note: string | null = null;
  if (effects.notification && (!phone.notificationsAllowed || phone.doNotDisturb)) {
    const why = !phone.notificationsAllowed ? "Notifications are off on this phone" : "Do Not Disturb is on";
    note = `${why}, so the push will not show${effects.toast ? "; the toast still plays" : ""}`;
  }
  return { plays, note };
}
