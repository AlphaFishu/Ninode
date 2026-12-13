import type { DataField, DataModel } from "../../../../src/platform/app/types";
import { AIRPORTS } from "./airports";
import type {
  MeridianAirport,
  MeridianBooking,
  MeridianData,
  MeridianFlightOffer,
} from "./types";

/** Every airport From and To can find: the list in airports.ts, not a copy kept here. */
const BASE_AIRPORTS: readonly MeridianAirport[] = AIRPORTS.map(({ code, city, name, country, terminal }) => ({
  code,
  city,
  name,
  country,
  terminal,
}));

const BASE_OFFERS: readonly MeridianFlightOffer[] = [
  {
    id: "mr-412-zrh-lhr",
    flightNumber: "MR 412",
    origin: "ZRH",
    originCity: "Zurich",
    originTerminal: "E",
    destination: "LHR",
    destinationCity: "London",
    destinationTerminal: "T2",
    dateLabel: "May 18",
    departTime: "10:35",
    arriveTime: "11:25",
    duration: "1h 50m",
    aircraft: "Airbus A220-300",
    nonstop: true,
    seatsLeft: 4,
    fares: { economy: 240, premium: 410, business: 780 },
  },
  {
    id: "mr-418-zrh-lhr",
    flightNumber: "MR 418",
    origin: "ZRH",
    originCity: "Zurich",
    originTerminal: "E",
    destination: "LHR",
    destinationCity: "London",
    destinationTerminal: "T2",
    dateLabel: "May 18",
    departTime: "17:15",
    arriveTime: "18:05",
    duration: "1h 50m",
    aircraft: "Airbus A320neo",
    nonstop: true,
    seatsLeft: 7,
    fares: { economy: 215, premium: 385, business: 740 },
  },
  {
    id: "mr-208-zrh-cdg",
    flightNumber: "MR 208",
    origin: "ZRH",
    originCity: "Zurich",
    originTerminal: "A",
    destination: "CDG",
    destinationCity: "Paris",
    destinationTerminal: "T1",
    dateLabel: "May 18",
    departTime: "09:20",
    arriveTime: "10:40",
    duration: "1h 20m",
    aircraft: "Airbus A220-100",
    nonstop: true,
    seatsLeft: 6,
    fares: { economy: 195, premium: 340, business: 650 },
  },
  {
    id: "mr-604-zrh-jfk",
    flightNumber: "MR 604",
    origin: "ZRH",
    originCity: "Zurich",
    originTerminal: "E",
    destination: "JFK",
    destinationCity: "New York",
    destinationTerminal: "T4",
    dateLabel: "May 18",
    departTime: "13:05",
    arriveTime: "16:10",
    duration: "9h 05m",
    aircraft: "Airbus A350-900",
    nonstop: true,
    seatsLeft: 3,
    fares: { economy: 780, premium: 1390, business: 3480 },
  },
  {
    id: "mr-118-zrh-mxp",
    flightNumber: "MR 118",
    origin: "ZRH",
    originCity: "Zurich",
    originTerminal: "A",
    destination: "MXP",
    destinationCity: "Milan",
    destinationTerminal: "T1",
    dateLabel: "May 18",
    departTime: "11:45",
    arriveTime: "12:40",
    duration: "0h 55m",
    aircraft: "Airbus A220-100",
    nonstop: true,
    seatsLeft: 9,
    fares: { economy: 155, premium: 270, business: 510 },
  },
  {
    id: "mr-322-zrh-ams",
    flightNumber: "MR 322",
    origin: "ZRH",
    originCity: "Zurich",
    originTerminal: "A",
    destination: "AMS",
    destinationCity: "Amsterdam",
    destinationTerminal: "B",
    dateLabel: "May 18",
    departTime: "14:50",
    arriveTime: "16:25",
    duration: "1h 35m",
    aircraft: "Airbus A220-300",
    nonstop: true,
    seatsLeft: 8,
    fares: { economy: 205, premium: 360, business: 690 },
  },
];

function cloneAirports(): MeridianAirport[] {
  return BASE_AIRPORTS.map((a) => ({ ...a }));
}

function cloneOffers(): MeridianFlightOffer[] {
  return BASE_OFFERS.map((o) => ({ ...o, fares: { ...o.fares } }));
}

/**
 * Two flights on one booking, both today: the morning hop to London and, after a connection at
 * Heathrow, the long flight on to New York. London–New York is about 8 hours, so leaving 14:20
 * it lands 17:25 local (New York is 5 hours behind). Past trips as in the other presets.
 */
function connectingBookings(): MeridianBooking[] {
  const [leg1, , ...past] = baseBookings(false);
  return [
    { ...leg1, pnr: "MR9K2T" },
    {
      ...leg1,
      id: "bk-mr152",
      pnr: "MR9K2T",
      flightNumber: "MR 152",
      origin: "LHR",
      originCity: "London",
      originTerminal: "T2",
      destination: "JFK",
      destinationCity: "New York",
      destinationTerminal: "T4",
      departTime: "14:20",
      arriveTime: "17:25",
      duration: "8h 05m",
      aircraft: "Airbus A350-900",
      seat: "24A",
      gate: "B42",
      boardingTime: "13:30",
      sequenceNo: "088",
      totalUsd: 690,
    },
    ...past,
  ];
}

/** Today's flight, MR 412 to London: the travel day the starting data and the Test panel give. */
export function todayFlight(boardingReady = false): MeridianBooking {
  return {
      id: "bk-mr412",
      pnr: "MR4C8L",
      flightNumber: "MR 412",
      origin: "ZRH",
      originCity: "Zurich",
      originTerminal: "E",
      destination: "LHR",
      destinationCity: "London",
      destinationTerminal: "T2",
      dateLabel: "Today · May 18",
      departTime: "10:35",
      arriveTime: "11:25",
      duration: "1h 50m",
      aircraft: "Airbus A220-300",
      cabin: "economy",
      seat: "6A",
      gate: "E24",
      boardingTime: "09:55",
      boardingGroup: "Group 1",
      sequenceNo: "014",
      status: boardingReady ? "checked-in" : "checkin-open",
      totalUsd: 240,
  };
}

function baseBookings(boardingReady: boolean): MeridianBooking[] {
  return [
    todayFlight(boardingReady),
    {
      id: "bk-mr413",
      pnr: "MR4C8L",
      flightNumber: "MR 413",
      origin: "LHR",
      originCity: "London",
      originTerminal: "T2",
      destination: "ZRH",
      destinationCity: "Zurich",
      destinationTerminal: "E",
      dateLabel: "May 25",
      departTime: "14:15",
      arriveTime: "17:00",
      duration: "1h 45m",
      aircraft: "Airbus A220-300",
      cabin: "economy",
      seat: "7A",
      gate: "B34",
      boardingTime: "13:35",
      boardingGroup: "Group 1",
      sequenceNo: "042",
      status: "confirmed",
      totalUsd: 240,
    },
    {
      id: "bk-past-604",
      pnr: "MR7N2E",
      flightNumber: "MR 604",
      origin: "ZRH",
      originCity: "Zurich",
      originTerminal: "E",
      destination: "JFK",
      destinationCity: "New York",
      destinationTerminal: "T4",
      dateLabel: "Apr 04",
      departTime: "13:05",
      arriveTime: "16:10",
      duration: "9h 05m",
      aircraft: "Airbus A350-900",
      cabin: "business",
      seat: "2A",
      gate: "E19",
      boardingTime: "12:20",
      boardingGroup: "Group 1",
      sequenceNo: "009",
      status: "completed",
      totalUsd: 3480,
    },
    {
      id: "bk-past-208",
      pnr: "MR3Q9K",
      flightNumber: "MR 208",
      origin: "ZRH",
      originCity: "Zurich",
      originTerminal: "A",
      destination: "CDG",
      destinationCity: "Paris",
      destinationTerminal: "T1",
      dateLabel: "Mar 19",
      departTime: "09:20",
      arriveTime: "10:40",
      duration: "1h 20m",
      aircraft: "Airbus A220-100",
      cabin: "economy",
      seat: "6F",
      gate: "A64",
      boardingTime: "08:45",
      boardingGroup: "Group 1",
      sequenceNo: "022",
      status: "completed",
      totalUsd: 195,
    },
  ];
}

export const meridianDataModel: DataModel<MeridianData> = {
  presets: [
    {
      id: "frequent-flyer",
      name: "Check-in open (ZRH → LHR)",
      description:
        "Meridian Gold member with MR 412 open for check-in today, return flight scheduled, and 48,400 miles.",
    },
    {
      id: "boarding-ready",
      name: "At gate · Boarding pass ready",
      description:
        "Already checked in on MR 412 (Gate E24, Seat 6A) — ready to test C→B gate scanner immediately.",
    },
    {
      id: "connecting-today",
      name: "Two flights today (ZRH → LHR → JFK)",
      description:
        "Gold member flying two flights today on one booking: MR 412 to London, then MR 152 on to New York; check-in open for both.",
    },
    {
      id: "first-time",
      name: "Clean account (No trips)",
      description:
        "New traveler with no upcoming flights yet — ideal for booking from scratch or B→C QR import.",
    },
  ],
  create(presetId) {
    const now = new Date().toISOString();
    if (presetId === "first-time") {
      return {
        updatedAt: now,
        traveler: {
          name: "Koi Fishé",
          memberId: "MR-109482",
          tier: "Meridian Silver",
          miles: 2400,
          passportVerified: false,
          passportExpiry: "2031-08",
          seatPreference: "Window",
          flightAlerts: false,
        },
        search: {
          tripType: "round-trip",
          // Where the traveller is; where to and when are still to be chosen.
          origin: "ZRH",
          destination: "",
          departDate: "",
          returnDate: "",
          passengers: 1,
          cabin: "economy",
        },
        airports: cloneAirports(),
        offers: cloneOffers(),
        bookings: [],
        interactions: {
          activeSheet: "none",
          paymentMethod: "apple-pay",
        },
      };
    }

    return {
      updatedAt: now,
      traveler: {
        name: "Koi Fishé",
        memberId: "MR-884210",
        tier: "Meridian Gold",
        miles: 48400,
        passportVerified: true,
        passportExpiry: "2031-08",
        seatPreference: "Window",
        flightAlerts: true,
      },
      search: {
        tripType: "round-trip",
        origin: "ZRH",
        destination: "LHR",
        departDate: "May 18",
        returnDate: "May 25",
        passengers: 1,
        cabin: "economy",
      },
      airports: cloneAirports(),
      offers: cloneOffers(),
      bookings:
        presetId === "connecting-today"
          ? connectingBookings()
          : baseBookings(presetId === "boarding-ready"),
      interactions: {
        activeSheet: "none",
        paymentMethod: "apple-pay",
      },
    };
  },
  fields: [
    { key: "search.passengers", label: "Passengers", kind: "integer", min: 1, max: 4, group: "Search" },
    {
      key: "search.cabin",
      label: "Cabin class",
      kind: "choice",
      choices: [
        { id: "economy", label: "Economy" },
        { id: "premium", label: "Premium" },
        { id: "business", label: "Business" },
      ],
      group: "Search",
    },
    { key: "traveler.miles", label: "Meridian Miles", kind: "integer", min: 0, max: 250000, group: "Traveler" },
    { key: "traveler.passportVerified", label: "Passport verified", kind: "flag", group: "Traveler" },
  ] satisfies readonly DataField[],
  validate(input: unknown): { data?: MeridianData; error?: string } {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return { error: "Meridian data must be an object." };
    }
    const raw = input as Partial<MeridianData>;
    if (!raw.traveler || typeof raw.traveler.name !== "string") {
      return { error: "traveler.name must be a string." };
    }
    if (!raw.search || typeof raw.search.origin !== "string" || typeof raw.search.destination !== "string") {
      return { error: "search.origin and search.destination are required." };
    }
    if (!Array.isArray(raw.bookings)) {
      return { error: "bookings must be an array." };
    }
    const safe: MeridianData = {
      updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
      profile: raw.profile,
      traveler: {
        name: raw.traveler.name.slice(0, 60) || "Koi Fishé",
        memberId: typeof raw.traveler.memberId === "string" ? raw.traveler.memberId : "MR-884210",
        tier:
          raw.traveler.tier === "Meridian Platinum" || raw.traveler.tier === "Meridian Silver"
            ? raw.traveler.tier
            : "Meridian Gold",
        miles: Math.max(0, Math.min(999999, Math.round(raw.traveler.miles ?? 0))),
        passportVerified: Boolean(raw.traveler.passportVerified),
        passportExpiry: typeof raw.traveler.passportExpiry === "string" ? raw.traveler.passportExpiry : "2031-08",
        seatPreference: raw.traveler.seatPreference === "Aisle" ? "Aisle" : "Window",
        flightAlerts: Boolean(raw.traveler.flightAlerts),
      },
      search: {
        tripType: raw.search.tripType === "one-way" ? "one-way" : "round-trip",
        origin: raw.search.origin,
        destination: raw.search.destination,
        departDate: typeof raw.search.departDate === "string" ? raw.search.departDate : "",
        returnDate: typeof raw.search.returnDate === "string" ? raw.search.returnDate : "",
        passengers: Math.max(1, Math.min(4, Math.round(raw.search.passengers ?? 1))),
        cabin:
          raw.search.cabin === "business" || raw.search.cabin === "premium"
            ? raw.search.cabin
            : "economy",
      },
      airports: cloneAirports(),
      offers: Array.isArray(raw.offers) && raw.offers.length ? raw.offers : cloneOffers(),
      bookings: raw.bookings.map((b) => ({ ...b })),
      interactions: {
        activeSheet:
          raw.interactions?.activeSheet === "origin" ||
          raw.interactions?.activeSheet === "destination" ||
          raw.interactions?.activeSheet === "dates" ||
          raw.interactions?.activeSheet === "cabin"
            ? raw.interactions.activeSheet
            : "none",
        paymentMethod: raw.interactions?.paymentMethod === "card-8841" ? "card-8841" : "apple-pay",
      },
    };
    return { data: safe };
  },
  clearInteractions(data: MeridianData): MeridianData {
    return {
      ...data,
      interactions: {
        ...data.interactions,
        activeSheet: "none",
      },
    };
  },
};
