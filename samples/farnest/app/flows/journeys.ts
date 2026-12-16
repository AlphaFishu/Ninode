import type { JourneyDomain, JourneyScenario } from "../../../../src/platform/app/flowTypes";

export const overviewJourney: JourneyScenario = {
  id: "farnest-overview",
  title: "Farnest App Overview",
  summary: "End-to-end guest navigation connecting Explore discovery, Search, Listing Detail, Confirm & Pay, Wishlists, Trips, Messages, and Profile.",
  entryConditions: ["Installed Farnest guest session (any starting-data preset)"],
  sourceFeature: "farnest-explore",
  sourceDecisionIds: ["NW-D1"],
  nodes: [
    { id: "explore", label: "Explore", kind: "screen", route: "explore", status: "implemented", column: 0, lane: 1 },
    { id: "search", label: "Search stays", kind: "screen", route: "search", status: "implemented", column: 1, lane: 0 },
    { id: "listing", label: "Listing detail", kind: "screen", route: "listing-detail", status: "implemented", column: 1, lane: 1 },
    { id: "wishlists", label: "Wishlists", kind: "screen", route: "wishlists", status: "implemented", column: 1, lane: 2 },
    { id: "trips", label: "Trips", kind: "screen", route: "trips", status: "implemented", column: 1, lane: 3 },
    { id: "messages", label: "Messages", kind: "screen", route: "messages", status: "implemented", column: 1, lane: 4 },
    { id: "confirm", label: "Confirm and pay", kind: "screen", route: "confirm-pay", status: "implemented", column: 2, lane: 1 },
    { id: "confirmed", label: "Trip confirmed", kind: "result", route: "booking-confirmed", status: "implemented", column: 3, lane: 1 },
    { id: "profile", label: "Profile", kind: "screen", route: "profile", status: "implemented", column: 2, lane: 4 },
  ],
  edges: [
    { from: "explore", to: "search", label: "Search pill" },
    { from: "explore", to: "listing", label: "Tap stay" },
    { from: "explore", to: "wishlists", label: "Wishlists tab" },
    { from: "explore", to: "trips", label: "Trips tab" },
    { from: "explore", to: "messages", label: "Messages tab" },
    { from: "explore", to: "profile", label: "Profile tab" },
    { from: "search", to: "explore", label: "Apply search" },
    { from: "listing", to: "confirm", label: "Reserve", tone: "positive" },
    { from: "confirm", to: "confirmed", label: "Confirm & pay", tone: "positive" },
  ],
};

export const journeyDomains: readonly JourneyDomain[] = [
  {
    id: "booking",
    title: "Stay Booking",
    scenarios: [
      {
        id: "book-stay",
        title: "Book a Stay",
        summary: "Starts on a stay's page (finding one is Search, Filter & Save): inspect details and host trust signals, review itemized pricing, and confirm payment or request host approval.",
        entryConditions: ["Listing available for selected dates", "Guest count within property max"],
        sourceFeature: "farnest-booking",
        sourceDecisionIds: ["NW-D1", "NW-D2"],
        nodes: [
          { id: "listing", label: "Listing detail", kind: "screen", route: "listing-detail", status: "implemented", column: 0, lane: 1 },
          { id: "confirm", label: "Confirm and pay", kind: "screen", route: "confirm-pay", status: "implemented", column: 1, lane: 1 },
          { id: "check", label: "Availability & payment", detail: "Checks calendar lock, guest eligibility, and card authorization", kind: "decision", status: "implemented", column: 2, lane: 1 },
          { id: "booked", label: "Trip confirmed", kind: "result", route: "booking-confirmed", status: "implemented", column: 3, lane: 0 },
          { id: "pending", label: "Awaiting host approval", kind: "event", route: "trips", status: "implemented", column: 3, lane: 1 },
          { id: "declined", label: "Dates taken / Payment failed", detail: "Error toast; try again or return to Explore", kind: "result", status: "implemented", column: 3, lane: 2 },
        ],
        edges: [
          { from: "listing", to: "confirm", label: "Tap Reserve", tone: "positive" },
          { from: "confirm", to: "check", label: "Confirm & pay" },
          { from: "check", to: "booked", condition: "Instant Book", tone: "positive" },
          { from: "check", to: "pending", condition: "Host approval required", tone: "normal" },
          { from: "check", to: "declined", condition: "Unavailable / card declined", tone: "negative" },
        ],
      },
    ],
  },
  {
    id: "discovery",
    title: "Search & Wishlists",
    scenarios: [
      {
        id: "search-and-save",
        title: "Search, Filter & Save",
        summary: "Open the Where/When/Who search modal, narrow Explore stays, save favorites with the heart toggle, and compare in Wishlists.",
        entryConditions: ["Explore tab active"],
        sourceFeature: "farnest-explore",
        sourceDecisionIds: ["NW-D1"],
        nodes: [
          { id: "explore", label: "Explore", kind: "screen", route: "explore", status: "implemented", column: 0, lane: 0 },
          { id: "search", label: "Search stays", kind: "screen", route: "search", status: "implemented", column: 1, lane: 0 },
          { id: "results", label: "Filtered stays", kind: "screen", route: "explore", status: "implemented", column: 2, lane: 0 },
          { id: "wishlists", label: "Wishlists", kind: "screen", route: "wishlists", status: "implemented", column: 3, lane: 0 },
        ],
        edges: [
          { from: "explore", to: "search", label: "Tap Where to?" },
          { from: "search", to: "results", label: "Search" },
          { from: "results", to: "wishlists", label: "Save heart" },
        ],
      },
    ],
  },
  {
    id: "messaging",
    title: "Host Messaging",
    scenarios: [
      {
        id: "host-chat",
        title: "Message Host & Check-in",
        summary: "Review upcoming reservation details in Trips and coordinate arrival time with the host in Messages.",
        entryConditions: ["At least one host thread or reservation"],
        sourceFeature: "farnest-trips-inbox",
        sourceDecisionIds: ["NW-D3"],
        nodes: [
          { id: "trips", label: "Trips", kind: "screen", route: "trips", status: "implemented", column: 0, lane: 0 },
          { id: "messages", label: "Messages", kind: "screen", route: "messages", status: "implemented", column: 1, lane: 0 },
          { id: "thread", label: "Chat with host", kind: "screen", route: "message-thread", status: "implemented", column: 2, lane: 0 },
          { id: "profile", label: "Profile & OS alerts", kind: "screen", route: "profile", status: "implemented", column: 2, lane: 1 },
        ],
        edges: [
          { from: "trips", to: "thread", label: "Message host" },
          { from: "messages", to: "thread", label: "Open thread" },
          { from: "thread", to: "messages", label: "Back to inbox" },
          { from: "messages", to: "profile", label: "Enable alerts" },
        ],
      },
    ],
  },
];
