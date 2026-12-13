import type { BaseData, Localized } from "../../../../src/platform/app/types";

export type CabinClass = "economy" | "premium" | "business";
export type TripType = "round-trip" | "one-way";

export type BookingStatus =
  | "confirmed"
  | "checkin-open"
  | "checked-in"
  | "boarding"
  | "boarded"
  | "pending"
  | "completed";

export interface MeridianAirport {
  code: string;
  city: string;
  name: string;
  country: string;
  terminal: string;
}

export interface MeridianFlightOffer {
  id: string;
  flightNumber: string;
  origin: string;
  originCity: string;
  originTerminal: string;
  destination: string;
  destinationCity: string;
  destinationTerminal: string;
  dateLabel: string;
  departTime: string;
  arriveTime: string;
  nextDay?: boolean;
  duration: string;
  aircraft: string;
  nonstop: boolean;
  seatsLeft: number;
  fares: Record<CabinClass, number>;
}

export interface MeridianBaggageTag {
  tagNumber: string;
  weightKg: number;
  belt: string;
  droppedAt: string;
}

export interface MeridianBooking {
  id: string;
  pnr: string;
  flightNumber: string;
  origin: string;
  originCity: string;
  originTerminal: string;
  destination: string;
  destinationCity: string;
  destinationTerminal: string;
  dateLabel: string;
  departTime: string;
  arriveTime: string;
  nextDay?: boolean;
  duration: string;
  aircraft: string;
  cabin: CabinClass;
  seat: string;
  gate: string;
  boardingTime: string;
  boardingGroup: string;
  sequenceNo: string;
  status: BookingStatus;
  totalUsd: number;
  delayNote?: Localized;
  boardedAt?: string;
  upgradedNote?: Localized;
  baggageTag?: MeridianBaggageTag;
  loungeAccess?: {
    name: Localized;
    location: Localized;
    unlockedAt: string;
  };
  pendingOpId?: string;
}

export interface MeridianTraveler {
  name: string;
  memberId: string;
  tier: "Meridian Silver" | "Meridian Gold" | "Meridian Platinum";
  miles: number;
  passportVerified: boolean;
  passportExpiry: string;
  seatPreference: "Window" | "Aisle";
  flightAlerts: boolean;
}

export interface MeridianSearchState {
  tripType: TripType;
  origin: string;
  destination: string;
  departDate: string;
  returnDate: string;
  passengers: number;
  cabin: CabinClass;
}

export interface MeridianData extends BaseData {
  traveler: MeridianTraveler;
  search: MeridianSearchState;
  airports: MeridianAirport[];
  offers: MeridianFlightOffer[];
  bookings: MeridianBooking[];
  interactions: {
    activeSheet: "none" | "origin" | "destination" | "dates" | "cabin";
    paymentMethod: "apple-pay" | "card-8841";
  };
}
