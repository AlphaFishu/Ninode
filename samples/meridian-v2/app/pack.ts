import { definePack } from "../../../src/platform/app/types";
import { sessionStateOf } from "../../../src/platform/app/sessionState";
import { arrive } from "../../../src/platform/app/arrival";
import { boardedArrival, bookingConfirmedArrival, scanResultArrival } from "./arrivals";
import type { MeridianData } from "./data/types";
import { meridianDataModel } from "./data/model";
import { meridianProfileModel } from "./data/profile";
import { meridianSession, clearMeridianSession, ensureTrip } from "./data/session";
import { emptyTrip } from "./data/trip";
import { meridianScenarios } from "./scenarios";
import { journeyDomains, overviewJourney } from "./flows/journeys";
import { meridianPageReferences } from "./pageReferences/codes";
import { LOCALES } from "./i18n";
import BookPage from "./pages/BookPage.vue";
import TripsPage from "./pages/TripsPage.vue";
import ScanPage from "./pages/ScanPage.vue";
import PassesPage from "./pages/PassesPage.vue";
import ProfilePage from "./pages/ProfilePage.vue";
import FlightResultsPage from "./pages/FlightResultsPage.vue";
import ReturnResultsPage from "./pages/ReturnResultsPage.vue";
import PassengerDetailsPage from "./pages/PassengerDetailsPage.vue";
import SeatSelectPage from "./pages/SeatSelectPage.vue";
import ExtrasPage from "./pages/ExtrasPage.vue";
import ConfirmBookingPage from "./pages/ConfirmBookingPage.vue";
import BookingConfirmedPage from "./pages/BookingConfirmedPage.vue";
import FlightDetailPage from "./pages/FlightDetailPage.vue";
import CheckinConfirmPage from "./pages/CheckinConfirmPage.vue";
import BoardingPassPage from "./pages/BoardingPassPage.vue";
import PassViewPage from "./pages/PassViewPage.vue";
import BoardedConfirmedPage from "./pages/BoardedConfirmedPage.vue";
import ScanResultPage from "./pages/ScanResultPage.vue";
import type { StudioContext } from "../../../src/platform/app/context";

/**
 * Flight details, Check-in and the boarding pass each show one flight from Trips: with none in
 * Trips there is nothing to show, so they say so, and a jump opens them the way a flow with a
 * flight does (owner, 2026-12-13).
 */
const needsAFlight = (studio: StudioContext) =>
  (studio.data.value as MeridianData).bookings.length ? null : "a flight in Trips";

/** What Trips does on the way: opens the next flight not yet flown, when the one picked is gone. */
function pickTheFlight(studio: StudioContext) {
  const { bookings } = studio.data.value as MeridianData;
  if (bookings.some((b) => b.id === meridianSession.selectedBookingId)) return;
  const next = bookings.find((b) => b.status !== "completed") ?? bookings[0];
  if (next) meridianSession.selectedBookingId = next.id;
}

/**
 * Booking steps after Home (Select flight through Review and pay) require a route and dates to
 * list flights or price a trip: with an unfilled search form (e.g. a clean account on Home B:
 * search first), a direct jump opens them with data that carries a search.
 */
const needsASearch = (studio: StudioContext) => {
  const { origin, destination, departDate } = (studio.data.value as MeridianData).search;
  return origin && destination && departDate ? null : "a destination and dates";
};

function resetBookingTrip() {
  meridianSession.trip = emptyTrip();
}

export default definePack<MeridianData>({
  id: "meridian-v2",
  sample: true,
  sampleNote: "A sample app I made to demonstrate Ninode Studio. Not for commercial use.",
  name: "Meridian Air",
  appIcon: {
    image: "/assets/products/meridian-v2/app-icon.svg",
    androidImage: "/assets/products/meridian-v2/app-icon-android.svg",
    label: "Meridian",
  },
  version: "1.0.0",
  designSystem: "meridian-v2-ui",
  locales: LOCALES,
  homeRoute: "book",
  rootScreens: [
    {
      id: "book",
      label: { en: "Home", fr: "Accueil", de: "Start" },
      component: BookPage,
      chrome: { scrollUnderStatus: true },
    },
    {
      id: "trips",
      label: { en: "Trips", fr: "Voyages", de: "Reisen" },
      component: TripsPage,
      // The title stays full size; it and Upcoming / Past are pinned under a solid status bar.
      chrome: { stickyHeader: true, headerBackground: "#FBFAF8" },
    },
    {
      id: "scan",
      label: { en: "Scan", fr: "Scanner", de: "Scannen" },
      component: ScanPage,
      chrome: { scrollUnderStatus: true, light: true, background: "#0D1422" },
    },
    {
      id: "passes",
      label: { en: "Pass", fr: "Cartes", de: "Karten" },
      component: PassesPage,
      chrome: { collapsingHeader: true, headerBackground: "#FBFAF8" },
    },
    {
      id: "profile",
      label: { en: "Profile", fr: "Profil", de: "Profil" },
      component: ProfilePage,
      chrome: { collapsingHeader: true, headerBackground: "#FBFAF8" },
    },
  ],
  domains: [
    {
      id: "booking",
      label: "Flight Booking",
      description:
        "Search, choose the flight out and the flight back with a fare each, name the travellers, pick seats, add extras, then review every line of the price and pay.",
      entry: "flight-results",
      sourceFeature: "meridian-booking",
      routes: [
        {
          id: "flight-results",
          title: { en: "Select flight", fr: "Choisir un vol", de: "Flug wählen" },
          component: FlightResultsPage,
          needs: needsASearch,
          arrive: resetBookingTrip,
          // The page draws the top bar itself: it carries the search.
          chrome: { scrollUnderStatus: true },
        },
        {
          id: "return-results",
          title: { en: "Select flight back", fr: "Choisir le vol retour", de: "Rückflug wählen" },
          component: ReturnResultsPage,
          needs: needsASearch,
          arrive: resetBookingTrip,
          // The page draws the top bar itself: it carries the search.
          chrome: { scrollUnderStatus: true },
        },
        {
          id: "passenger-details",
          title: { en: "Travellers", fr: "Voyageurs", de: "Reisende" },
          component: PassengerDetailsPage,
          needs: needsASearch,
          arrive: resetBookingTrip,
          // The page draws the top bar itself (parts/BookingHeader): it carries the trip and the steps.
          // The four steps share it, so Next and Back between them change the page in place.
          chrome: { scrollUnderStatus: true, continues: "booking-steps" },
        },
        {
          id: "seat-select",
          title: { en: "Choose seats", fr: "Choisir les sièges", de: "Sitzplätze wählen" },
          component: SeatSelectPage,
          needs: needsASearch,
          arrive: resetBookingTrip,
          // The page draws the top bar itself (parts/BookingHeader): it carries the trip and the steps.
          // The four steps share it, so Next and Back between them change the page in place.
          chrome: { scrollUnderStatus: true, continues: "booking-steps" },
        },
        {
          id: "trip-extras",
          title: { en: "Extras", fr: "Options", de: "Zusatzleistungen" },
          component: ExtrasPage,
          needs: needsASearch,
          arrive: resetBookingTrip,
          // The page draws the top bar itself (parts/BookingHeader): it carries the trip and the steps.
          // The four steps share it, so Next and Back between them change the page in place.
          chrome: { scrollUnderStatus: true, continues: "booking-steps" },
        },
        {
          id: "confirm-booking",
          title: { en: "Review and pay", fr: "Vérifier et payer", de: "Prüfen und bezahlen" },
          component: ConfirmBookingPage,
          needs: needsASearch,
          arrive: resetBookingTrip,
          // The page draws the top bar itself (parts/BookingHeader): it carries the trip and the steps.
          // The four steps share it, so Next and Back between them change the page in place.
          chrome: { scrollUnderStatus: true, continues: "booking-steps" },
        },
        {
          id: "booking-confirmed",
          title: { en: "Ticket issued", fr: "Billet émis", de: "Ticket ausgestellt" },
          component: BookingConfirmedPage,
          arrival: bookingConfirmedArrival,
        },
      ],
    },
    {
      id: "checkin",
      label: "Check-in & Gate Scan (C→B)",
      description:
        "Live flight status, online check-in, mobile boarding pass awaiting gate scanner API, and onboard confirmation.",
      entry: "flight-detail",
      sourceFeature: "meridian-checkin-c2b",
      routes: [
        {
          id: "flight-detail",
          title: { en: "Flight details", fr: "Détails du vol", de: "Flugdetails" },
          component: FlightDetailPage,
          needs: needsAFlight,
          arrive: pickTheFlight,
        },
        {
          id: "checkin-confirm",
          title: { en: "Check-in", fr: "Enregistrement", de: "Check-in" },
          component: CheckinConfirmPage,
          needs: needsAFlight,
          arrive: pickTheFlight,
        },
        {
          id: "boarding-pass",
          title: { en: "Boarding pass", fr: "Carte d’embarquement", de: "Bordkarte" },
          component: BoardingPassPage,
          needs: needsAFlight,
          arrive: pickTheFlight,
          chrome: {
            scrollUnderStatus: true,
            light: true,
            lightIndicator: true,
            background: "#0D1422",
          },
        },
        {
          id: "pass-view",
          title: { en: "Pass", fr: "Carte", de: "Karte" },
          component: PassViewPage,
          chrome: {
            scrollUnderStatus: true,
            light: true,
            lightIndicator: true,
            background: "#0D1422",
          },
        },
        {
          id: "boarded-confirmed",
          title: { en: "Boarded", fr: "À bord", de: "An Bord" },
          component: BoardedConfirmedPage,
          arrival: boardedArrival,
        },
      ],
    },
    {
      id: "scanner",
      label: "Airport QR Scan (B→C)",
      description: "Verified API receipts from airport counter, bag-drop kiosk, and lounge QR scans.",
      entry: "scan-result",
      sourceFeature: "meridian-scanner-b2c",
      routes: [
        {
          id: "scan-result",
          title: { en: "Scan confirmed", fr: "Scan confirmé", de: "Scan bestätigt" },
          component: ScanResultPage,
          arrival: scanResultArrival,
        },
      ],
    },
  ],
  featureRoutes: [],
  featureEntries: [],
  entrySlots: ["book", "trips", "scan", "passes"],
  data: meridianDataModel,
  profile: meridianProfileModel,
  scenarios: meridianScenarios,
  journeys: journeyDomains,
  overviewJourney,
  pageReferences: meridianPageReferences,
  sessionState: sessionStateOf(meridianSession, clearMeridianSession),
  actions(studio, action) {
    // Booking runs in the order airlines run it: flight out, flight back, travellers, seats,
    // extras, review and pay.
    if (action.id === "search-flights") {
      meridianSession.trip = emptyTrip();
      meridianSession.seatBookingId = null;
      studio.navigate("flight-results", true);
      return true;
    }
    if (action.id === "select-flight") {
      const data = studio.data.value as MeridianData;
      if (action.payload?.leg === "outbound" && data.search.tripType === "round-trip") {
        studio.navigate("return-results", true);
      } else {
        ensureTrip(data);
        studio.navigate("passenger-details", true);
      }
      return true;
    }
    if (action.id === "passengers-done") {
      meridianSession.seatBookingId = null;
      meridianSession.seatLeg = "outbound";
      studio.navigate("seat-select", true);
      return true;
    }
    if (action.id === "confirm-seat") {
      // Changing the seat of a flight already booked goes back to that flight.
      if (meridianSession.seatBookingId) {
        meridianSession.seatBookingId = null;
        studio.back();
      } else {
        studio.navigate("trip-extras", true);
      }
      return true;
    }
    if (action.id === "extras-done") {
      studio.navigate("confirm-booking", true);
      return true;
    }
    if (action.id === "booking-issued") {
      arrive(studio, "booking-confirmed");
      return true;
    }
    if (action.id === "open-flight-detail") {
      if (typeof action.payload?.bookingId === "string") {
        meridianSession.selectedBookingId = action.payload.bookingId;
      }
      studio.navigate("flight-detail", true);
      return true;
    }
    if (action.id === "open-seat-map") {
      if (typeof action.payload?.bookingId === "string") {
        meridianSession.selectedBookingId = action.payload.bookingId;
        meridianSession.seatBookingId = action.payload.bookingId;
      }
      studio.navigate("seat-select", true);
      return true;
    }
    if (action.id === "start-checkin") {
      if (typeof action.payload?.bookingId === "string") {
        meridianSession.selectedBookingId = action.payload.bookingId;
      }
      studio.navigate("checkin-confirm", true);
      return true;
    }
    if (action.id === "open-pass") {
      meridianSession.passKind = action.payload?.kind === "member" ? "member" : "lounge";
      studio.navigate("pass-view", true);
      return true;
    }
    if (action.id === "open-boarding-pass") {
      if (typeof action.payload?.bookingId === "string") {
        meridianSession.selectedBookingId = action.payload.bookingId;
      }
      meridianSession.gateAlert = null;
      studio.navigate("boarding-pass", true);
      return true;
    }
    if (action.id === "open-book") {
      studio.navigate("book", false);
      return true;
    }
    if (action.id === "open-trips") {
      studio.navigate("trips", false);
      return true;
    }
    if (action.id === "open-scan") {
      meridianSession.scanError = null;
      studio.navigate("scan", false);
      return true;
    }
    if (action.id === "open-profile") {
      studio.navigate("profile", false);
      return true;
    }
    if (action.id === "open-passes") {
      studio.navigate("passes", false);
      return true;
    }
    return false;
  },
  knowledge: "samples/meridian-v2/knowledge/app",
});
