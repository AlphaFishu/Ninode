import type { JourneyDomain, JourneyScenario } from "../../../../src/platform/app/flowTypes";
import type { StudioContext } from "../../../../src/platform/app/context";
import type { MeridianData } from "../data/types";

/** A flight the traveller can act on today: what Home leads with on a travel day. */
const hasFlightToday = (studio: StudioContext) =>
  (studio.data.value as MeridianData).bookings.some((b) =>
    ["checkin-open", "checked-in", "boarding"].includes(b.status),
  );

/** Home on a travel day: the traveller's data with a flight, Boarding. */
function startWithFlight(studio: StudioContext) {
  if (!hasFlightToday(studio)) studio.applyStartingData("frequent-flyer");
  studio.chooseJourney("happy", "home");
}

export const overviewJourney: JourneyScenario = {
  id: "meridian-overview",
  // Home as it is on a travel day: a flight is booked and its next step leads.
  start: startWithFlight,
  title: "Meridian Air App Overview",
  summary:
    "End-to-end airline journey connecting flight booking, check-in, C→B gate boarding-pass scan, B→C kiosk QR camera scan, and frequent-flyer profile.",
  entryConditions: ["Installed Meridian Air traveler session (any starting-data preset)"],
  sourceFeature: "meridian-booking",
  sourceDecisionIds: ["MR-D1", "MR-D2", "MR-D3"],
  nodes: [
    { id: "book", label: "Book", kind: "screen", route: "book", status: "implemented", column: 0, lane: 0 },
    { id: "results", label: "Flights out and back", kind: "screen", route: "flight-results", status: "implemented", column: 1, lane: 0 },
    { id: "pax", label: "Travellers", kind: "screen", route: "passenger-details", status: "implemented", column: 2, lane: 0 },
    { id: "seats", label: "Seats", kind: "screen", route: "seat-select", status: "implemented", column: 3, lane: 0 },
    { id: "extras", label: "Extras", kind: "screen", route: "trip-extras", status: "implemented", column: 4, lane: 0 },
    { id: "pay", label: "Review & pay", kind: "screen", route: "confirm-booking", status: "implemented", column: 5, lane: 0 },
    { id: "issued", label: "Ticket issued", kind: "result", route: "booking-confirmed", status: "implemented", column: 6, lane: 0 },
    { id: "trips", label: "Trips", kind: "screen", route: "trips", status: "implemented", column: 1, lane: 1 },
    { id: "detail", label: "Flight detail", kind: "screen", route: "flight-detail", status: "implemented", column: 2, lane: 1 },
    { id: "checkin", label: "Check-in", kind: "screen", route: "checkin-confirm", status: "implemented", column: 3, lane: 1 },
    { id: "pass", label: "Boarding pass (C→B)", kind: "screen", route: "boarding-pass", status: "implemented", column: 4, lane: 1 },
    { id: "boarded", label: "Boarded", kind: "result", route: "boarded-confirmed", status: "implemented", column: 5, lane: 1 },
    { id: "scan", label: "Scan QR (B→C)", kind: "screen", route: "scan", status: "implemented", column: 1, lane: 2 },
    { id: "scan-res", label: "Scan result", kind: "result", route: "scan-result", status: "implemented", column: 2, lane: 2 },
    { id: "passes", label: "Pass wallet", kind: "screen", route: "passes", status: "implemented", column: 1, lane: 3 },
    { id: "profile", label: "Profile", kind: "screen", route: "profile", status: "implemented", column: 1, lane: 4 },
  ],
  edges: [
    { from: "book", to: "results", label: "Search flights" },
    { from: "results", to: "pax", label: "Choose fares" },
    { from: "pax", to: "seats", label: "Choose seats" },
    { from: "seats", to: "extras", label: "Extras" },
    { from: "extras", to: "pay", label: "Review and pay" },
    { from: "pay", to: "issued", label: "Pay and book", tone: "positive" },
    { from: "book", to: "trips", label: "Trips tab" },
    { from: "trips", to: "detail", label: "Open flight" },
    { from: "detail", to: "checkin", label: "Check in" },
    { from: "checkin", to: "pass", label: "Issue pass", tone: "positive" },
    { from: "pass", to: "boarded", label: "Gate scanner API", tone: "positive" },
    { from: "book", to: "scan", label: "Scan button" },
    { from: "scan", to: "scan-res", label: "Kiosk QR API", tone: "positive" },
    { from: "book", to: "passes", label: "Pass tab" },
    { from: "passes", to: "pass", label: "Present pass" },
    { from: "book", to: "profile", label: "Profile tab" },
  ],
};

export const journeyDomains: readonly JourneyDomain[] = [
  {
    id: "booking",
    title: "Flight Booking",
    scenarios: [
      {
        id: "book-flight",
        title: "Book a Flight",
        // A new traveller: no trips anywhere, and a search that still has to be filled in.
        start(studio) {
          studio.applyStartingData("first-time");
          studio.chooseJourney("non-boarding", "home");
        },
        summary:
          "Search on Home, choose the flight out and the flight back with a fare each, name the travellers, pick seats on the aircraft, add extras, then review every line of the price and pay.",
        entryConditions: ["Book tab active", "At least one non-stop route offer available"],
        sourceFeature: "meridian-booking",
        sourceDecisionIds: ["MR-D1"],
        nodes: [
          { id: "book", label: "Book", kind: "screen", route: "book", status: "implemented", column: 0, lane: 1 },
          { id: "results", label: "Flight out", detail: "Day, cabin, flight, then fare", kind: "screen", route: "flight-results", status: "implemented", column: 1, lane: 1 },
          { id: "back", label: "Flight back", detail: "Round trips only", kind: "screen", route: "return-results", status: "implemented", column: 2, lane: 1 },
          { id: "pax", label: "Travellers", detail: "Lead traveller filled in from the profile", kind: "screen", route: "passenger-details", status: "implemented", column: 3, lane: 1 },
          { id: "seats", label: "Seats", detail: "One cabin per flight; optional", kind: "screen", route: "seat-select", status: "implemented", column: 4, lane: 1 },
          { id: "extras", label: "Extras", detail: "Bags, meal, airport, travel cover", kind: "screen", route: "trip-extras", status: "implemented", column: 5, lane: 1 },
          { id: "pay", label: "Review & pay", kind: "screen", route: "confirm-booking", status: "implemented", column: 6, lane: 1 },
          { id: "check", label: "Ticketing authorization", detail: "Checks fare availability and card authorization", kind: "decision", status: "implemented", column: 7, lane: 1 },
          { id: "issued", label: "Ticket issued", kind: "result", route: "booking-confirmed", status: "implemented", column: 8, lane: 0 },
          { id: "pending", label: "Pending hold", kind: "event", route: "trips", status: "implemented", column: 8, lane: 1 },
          { id: "declined", label: "Fare sold out / declined", detail: "Error toast; try again on Review & pay", kind: "result", status: "implemented", column: 8, lane: 2 },
        ],
        edges: [
          { from: "book", to: "results", label: "Search flights" },
          { from: "results", to: "back", label: "Choose fare" },
          { from: "back", to: "pax", label: "Choose fare" },
          { from: "pax", to: "seats", label: "Choose seats" },
          { from: "seats", to: "extras", label: "Extras" },
          { from: "extras", to: "pay", label: "Review and pay" },
          { from: "pay", to: "check", label: "Pay and book" },
          { from: "check", to: "issued", condition: "Authorized", tone: "positive" },
          { from: "check", to: "pending", condition: "Queued hold", tone: "normal" },
          { from: "check", to: "declined", condition: "Sold out / declined", tone: "negative" },
        ],
      },
    ],
  },
  {
    id: "checkin",
    title: "Check-in & Gate Scan (C→B)",
    scenarios: [
      {
        id: "checkin-and-board",
        title: "Check-in & Boarding Pass Scan (C→B)",
        summary:
          "Check in for an upcoming flight, present the high-contrast Aztec boarding pass at the airport gate, and advance strictly when the gate scanner API fires via 1 Journey.",
        entryConditions: ["Upcoming flight in Trips with check-in open or pass issued"],
        sourceFeature: "meridian-checkin-c2b",
        sourceDecisionIds: ["MR-D2"],
        nodes: [
          { id: "trips", label: "Trips", kind: "screen", route: "trips", status: "implemented", column: 0, lane: 1 },
          { id: "detail", label: "Flight detail", kind: "screen", route: "flight-detail", status: "implemented", column: 1, lane: 1 },
          { id: "checkin", label: "Check-in", kind: "screen", route: "checkin-confirm", status: "implemented", column: 2, lane: 1 },
          { id: "pass", label: "Boarding pass (C→B)", detail: "User cannot tap forward; awaits airport gate scanner", kind: "screen", route: "boarding-pass", status: "implemented", column: 3, lane: 1 },
          { id: "gate-api", label: "Airport gate scanner API", detail: "Triggered externally via 1 Journey", kind: "event", status: "implemented", column: 4, lane: 1 },
          { id: "boarded", label: "Boarded", kind: "result", route: "boarded-confirmed", status: "implemented", column: 5, lane: 0 },
          { id: "upgrade", label: "Cabin upgrade (Seat 2A)", detail: "Live update on boarding pass", kind: "result", route: "boarding-pass", status: "implemented", column: 5, lane: 1 },
          { id: "wrong-gate", label: "Wrong gate alert (E38)", detail: "Inline alert without boarding", kind: "result", route: "boarding-pass", status: "implemented", column: 5, lane: 2 },
        ],
        edges: [
          { from: "trips", to: "detail", label: "Select flight" },
          { from: "detail", to: "checkin", label: "Check in" },
          { from: "checkin", to: "pass", label: "Confirm check-in", tone: "positive" },
          { from: "pass", to: "gate-api", label: "Present pass to reader" },
          { from: "gate-api", to: "boarded", condition: "Valid gate scan", tone: "positive" },
          { from: "gate-api", to: "upgrade", condition: "Upgrade push", tone: "normal" },
          { from: "gate-api", to: "wrong-gate", condition: "Wrong gate", tone: "negative" },
        ],
      },
    ],
  },
  {
    id: "scanner",
    title: "Airport QR Scan (B→C)",
    scenarios: [
      {
        id: "kiosk-qr-scan",
        title: "Scan Kiosk / Counter QR (B→C)",
        summary:
          "Grant OS camera permission, point the live viewfinder at an airport kiosk or counter QR, and progress strictly via 1 Journey scanner events to import bookings, link checked baggage, or unlock lounge access.",
        entryConditions: ["Scan tab active", "OS Camera permission granted or triggered via 1 Journey"],
        sourceFeature: "meridian-scanner-b2c",
        sourceDecisionIds: ["MR-D3"],
        nodes: [
          { id: "scan", label: "Camera scanner (B→C)", detail: "No tap-to-scan button; awaits QR decode API", kind: "screen", route: "scan", status: "implemented", column: 0, lane: 1 },
          { id: "qr-api", label: "Kiosk QR decode API", detail: "Triggered externally via 1 Journey", kind: "event", status: "implemented", column: 1, lane: 1 },
          { id: "scan-res", label: "Scan result receipt", kind: "result", route: "scan-result", status: "implemented", column: 2, lane: 0 },
          { id: "expired", label: "Expired QR notice", detail: "Stays on viewfinder with inline error", kind: "result", route: "scan", status: "implemented", column: 2, lane: 2 },
          { id: "detail", label: "Updated flight detail", kind: "screen", route: "flight-detail", status: "implemented", column: 3, lane: 0 },
        ],
        edges: [
          { from: "scan", to: "qr-api", label: "Aim at counter QR" },
          { from: "qr-api", to: "scan-res", condition: "Booking / Bag / Lounge QR", tone: "positive" },
          { from: "qr-api", to: "expired", condition: "Expired or unreadable", tone: "negative" },
          { from: "scan-res", to: "detail", label: "Open flight", tone: "positive" },
        ],
      },
    ],
  },
];
