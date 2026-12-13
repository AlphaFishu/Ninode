import type { StudioContext } from "../../../src/platform/app/context";
import type { ArrivalEffects } from "../../../src/platform/app/types";
import type { MeridianData } from "./data/types";
import { meridianSession } from "./data/session";
import { money } from "./i18n";

/**
 * What Meridian's pages fire when the app arrives on them, declared once per page on its route
 * (pack.ts). The real flow arrives with `arrive`; the Journey tab's "Arrive again" plays the same.
 * Each reads what the flow left in the session, else the first booking, as the page itself does.
 */

/** Boarded: the airline pushes the gate scan, and the app says welcome aboard. */
export function boardedArrival(studio: StudioContext): ArrivalEffects {
  const data = studio.data.value as MeridianData;
  const scan = meridianSession.lastGateScan ?? data.bookings[0];
  return {
    notification: scan
      ? {
          title: studio.t({ en: "Meridian Air · Boarded", fr: "Meridian Air · Embarquement terminé", de: "Meridian Air · Boarding abgeschlossen" }),
          body: studio.t({
            en: `Gate ${scan.gate} cleared for ${scan.flightNumber} · Seat ${scan.seat}`,
            fr: `Porte ${scan.gate} franchie pour ${scan.flightNumber} · Siège ${scan.seat}`,
            de: `Gate ${scan.gate} passiert für ${scan.flightNumber} · Sitzplatz ${scan.seat}`,
          }),
        }
      : undefined,
    toast: {
      title: studio.t({
        en: "You're through the gate. Welcome aboard.",
        fr: "Vous avez passé la porte. Bienvenue à bord.",
        de: "Sie sind durch das Gate. Willkommen an Bord.",
      }),
    },
  };
}

/** Booking confirmed: the ticket is pushed, and the payment is confirmed in a success toast. */
export function bookingConfirmedArrival(studio: StudioContext): ArrivalEffects | null {
  const data = studio.data.value as MeridianData;
  const fallback = data.bookings[0];
  const booked = meridianSession.lastBooked ?? (fallback && { ...fallback, returnFlightNumber: undefined });
  if (!booked) return null;
  return {
    notification: {
      title: "Meridian Air",
      body: studio.t({
        en: `Booked: ${booked.origin} – ${booked.destination}${booked.returnFlightNumber ? " and back" : ""} · reference ${booked.pnr}`,
        fr: `Réservé\u00a0: ${booked.origin} – ${booked.destination}${booked.returnFlightNumber ? " et retour" : ""} · référence ${booked.pnr}`,
        de: `Gebucht: ${booked.origin} – ${booked.destination}${booked.returnFlightNumber ? " und zurück" : ""} · Referenz ${booked.pnr}`,
      }),
    },
    // The payment has just gone through: say so in a success toast, its bar green (owner, 2026-12-10).
    toast: {
      title: studio.t({
        en: `Payment successful. ${money(booked.totalUsd, "en")} paid.`,
        fr: `Paiement réussi. ${money(booked.totalUsd, "fr")} payés.`,
        de: `Zahlung erfolgreich. ${money(booked.totalUsd, "de")} bezahlt.`,
      }),
      tone: "success",
    },
  };
}

/** Scan result: what was scanned, said in one toast. */
export function scanResultArrival(studio: StudioContext): ArrivalEffects {
  const data = studio.data.value as MeridianData;
  const scan = meridianSession.lastScan;
  const kind = scan?.kind ?? "import-booking";
  const flightNumber = scan?.flightNumber ?? data.bookings[0]?.flightNumber ?? "MR 412";
  const title =
    kind === "bag-drop"
      ? studio.t({ en: "Your bag is on its way to the plane.", fr: "Votre bagage est en route vers l’avion.", de: "Ihr Gepäck ist auf dem Weg zum Flugzeug." })
      : kind === "lounge-pass"
        ? studio.t({ en: "Welcome to the Alpine Lounge.", fr: "Bienvenue à l’Alpine Lounge.", de: "Willkommen in der Alpine Lounge." })
        : studio.t({
            en: `Your flight ${flightNumber} is now in Trips.`,
            fr: `Votre vol ${flightNumber} figure maintenant dans Voyages.`,
            de: `Ihr Flug ${flightNumber} ist jetzt unter Reisen.`,
          });
  return { toast: { title } };
}
