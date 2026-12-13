import { reactive } from "vue";
import type { Localized } from "../../../../src/platform/app/types";
import type { CabinClass, MeridianData } from "./types";
import { flightsOn, fareOptions } from "./schedule";
import { emptyTrip, fitPassengers, type LegKey, type TripLeg } from "./trip";

export interface LastBookedFlight {
  status: "confirmed" | "pending";
  bookingId: string;
  pnr: string;
  flightNumber: string;
  origin: string;
  destination: string;
  dateLabel: string;
  seat: string;
  cabin: CabinClass;
  totalUsd: number;
  /** The flight back, when the trip has one. */
  returnFlightNumber?: string;
  returnDateLabel?: string;
  travellers?: number;
}

export interface LastScanOutcome {
  kind: "import-booking" | "bag-drop" | "lounge-pass";
  title: string;
  subtitle: string;
  bookingId: string;
  flightNumber: string;
  routeLabel: string;
  referenceCode: string;
  scannedAt: string;
  details: readonly { label: string; value: string }[];
}

export interface LastGateScanOutcome {
  bookingId: string;
  flightNumber: string;
  routeLabel: string;
  gate: string;
  seat: string;
  cabin: CabinClass;
  boardedAt: string;
  bagTag?: string;
}

export const meridianSession = reactive({
  selectedOfferId: "mr-412-zrh-lhr",
  selectedSeat: "6A",
  selectedCabin: "economy" as CabinClass,
  selectedBookingId: "bk-mr412",
  scanError: null as string | null,
  /** A reader has seen a code and the answer is on its way: first the read, then the check. */
  scanPhase: "idle" as "idle" | "reading" | "checking",
  gateAlert: null as Localized | null,
  /** The pass opened large from Passes when it is not a flight. */
  passKind: "lounge" as "lounge" | "member",
  lastBooked: null as LastBookedFlight | null,
  lastScan: null as LastScanOutcome | null,
  lastGateScan: null as LastGateScanOutcome | null,
  /** The trip being booked, shared by every booking page. */
  trip: emptyTrip(),
  /** Which flight the seat page is showing. */
  seatLeg: "outbound" as LegKey,
  /** The seat page also changes the seat of a flight already booked. */
  seatBookingId: null as string | null,
});

/** A sensible flight for a leg nobody has picked yet: mid-morning, Classic fare (or the cabin's first fare). */
function defaultLeg(origin: string, destination: string, date: string, cabin: CabinClass): TripLeg | null {
  const flights = flightsOn(origin, destination, date);
  const flight = flights[Math.min(2, flights.length - 1)];
  if (!flight) return null;
  const fares = fareOptions(flight, cabin);
  return { flight, fare: fares.find((f) => f.id === "classic") ?? fares[0], cabin };
}

/**
 * Every booking page can be opened on its own in the studio, so each one calls this first: it
 * fills in whatever an earlier page would have chosen, and never overwrites a choice already made.
 */
export function ensureTrip(data: MeridianData, upTo: "outbound" | "ret" = "ret") {
  const trip = meridianSession.trip;
  const { origin, destination, departDate, returnDate, tripType, cabin } = data.search;
  const wanted = meridianSession.selectedCabin || cabin;
  if (!trip.outbound) trip.outbound = defaultLeg(origin, destination, departDate, wanted);
  if (tripType === "one-way") trip.ret = null;
  else if (!trip.ret && upTo === "ret") trip.ret = defaultLeg(destination, origin, returnDate, wanted);
  fitPassengers(trip, data.traveler, data.search.passengers);
  return trip;
}

export function clearMeridianSession() {
  meridianSession.selectedOfferId = "mr-412-zrh-lhr";
  meridianSession.selectedSeat = "6A";
  meridianSession.selectedCabin = "economy";
  meridianSession.selectedBookingId = "bk-mr412";
  meridianSession.scanError = null;
  meridianSession.scanPhase = "idle";
  meridianSession.gateAlert = null;
  meridianSession.lastBooked = null;
  meridianSession.lastScan = null;
  meridianSession.lastGateScan = null;
  meridianSession.trip = emptyTrip();
  meridianSession.seatLeg = "outbound";
  meridianSession.seatBookingId = null;
}
