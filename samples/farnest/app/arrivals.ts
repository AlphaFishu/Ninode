import type { StudioContext } from "../../../src/platform/app/context";
import type { ArrivalEffects } from "../../../src/platform/app/types";
import type { FarnestData } from "./data/types";
import { farnestSession } from "./data/session";

/**
 * What Farnest's pages fire when the app arrives on them, declared once per page on its route
 * (pack.ts). The real flow arrives with `arrive`; the Journey tab's "Arrive again" plays the same.
 */

/** Reservation confirmed: the confirmation is pushed. Reads the booking just made, else the first trip, as the page does. */
export function bookingConfirmedArrival(studio: StudioContext): ArrivalEffects | null {
  const data = studio.data.value as FarnestData;
  const booking = farnestSession.lastBooking ?? data.trips[0];
  if (!booking) return null;
  return {
    notification: {
      title: "Farnest",
      body: `Confirmed: ${booking.location} (${booking.dates})${booking.confirmationCode ? ` · Code ${booking.confirmationCode}` : ""}`,
    },
  };
}
