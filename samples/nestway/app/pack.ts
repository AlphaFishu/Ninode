import { definePack } from "../../../src/platform/app/types";
import { sessionStateOf } from "../../../src/platform/app/sessionState";
import { arrive } from "../../../src/platform/app/arrival";
import { bookingConfirmedArrival } from "./arrivals";
import type { NestwayData } from "./data/types";
import { nestwayDataModel } from "./data/model";
import { nestwayProfileModel } from "./data/profile";
import { nestwaySession, clearNestwaySession } from "./data/session";
import { nestwayScenarios } from "./scenarios";
import { journeyDomains, overviewJourney } from "./flows/journeys";
import { nestwayPageReferences } from "./pageReferences/codes";
import ExplorePage from "./pages/ExplorePage.vue";
import WishlistsPage from "./pages/WishlistsPage.vue";
import TripsPage from "./pages/TripsPage.vue";
import MessagesPage from "./pages/MessagesPage.vue";
import MessageThreadPage from "./pages/MessageThreadPage.vue";
import ProfilePage from "./pages/ProfilePage.vue";
import NotificationsPage from "./pages/NotificationsPage.vue";
import SearchPage from "./pages/SearchPage.vue";
import ListingDetailPage from "./pages/ListingDetailPage.vue";
import ConfirmPayPage from "./pages/ConfirmPayPage.vue";
import BookingConfirmedPage from "./pages/BookingConfirmedPage.vue";

// Image provenance: all display photos under samples/nestway/assets/*.webp are AI-generated via Gemini (gemini-3.1-flash-image).
export default definePack<NestwayData>({
  id: "nestway",
  sample: true,
  sampleNote: "A sample app I made to demonstrate Ninode Studio. Not for commercial use.",
  name: "Farnest",
  version: "1.0.0",
  designSystem: "nestway-ui",
  locales: [{ id: "en", label: "English", lang: "en" }],
  appIcon: {
    image: "/assets/products/nestway/app-icon.svg",
    androidImage: "/assets/products/nestway/app-icon-android.svg",
    label: "Farnest",
  },
  homeRoute: "explore",
  rootScreens: [
    {
      id: "explore",
      label: { en: "Explore" },
      component: ExplorePage,
      chrome: { stickyHeader: true },
    },
    {
      id: "wishlists",
      label: { en: "Wishlists" },
      component: WishlistsPage,
      chrome: { collapsingHeader: true },
    },
    {
      id: "trips",
      label: { en: "Trips" },
      component: TripsPage,
      chrome: { collapsingHeader: true },
    },
    {
      id: "messages",
      label: { en: "Messages" },
      component: MessagesPage,
      chrome: { collapsingHeader: true },
    },
    {
      id: "profile",
      label: { en: "Profile" },
      component: ProfilePage,
      chrome: { collapsingHeader: true },
    },
  ],
  domains: [
    {
      id: "discovery",
      label: "Search & Discovery",
      description: "Destination search with dates and guests, opened from the Explore search bar.",
      entry: "search",
      sourceFeature: "nestway-explore",
      routes: [
        {
          id: "search",
          title: { en: "Search" },
          component: SearchPage,
          chrome: {
            presentation: "expand",
          },
        },
      ],
    },
    {
      id: "booking",
      label: "Stay Booking",
      description:
        "Listing detail inspection, Confirm & Pay checkout, and reservation confirmation.",
      entry: "listing-detail",
      sourceFeature: "nestway-booking",
      routes: [
        {
          id: "listing-detail",
          title: { en: "Stay detail" },
          component: ListingDetailPage,
          chrome: {
            scrollUnderStatus: true,
            light: true,
          },
        },
        {
          id: "confirm-pay",
          title: { en: "Confirm and pay" },
          component: ConfirmPayPage,
        },
        {
          id: "booking-confirmed",
          title: { en: "Reservation confirmed" },
          component: BookingConfirmedPage,
          arrival: bookingConfirmedArrival,
        },
      ],
    },
    {
      id: "messaging",
      label: "Host Messaging",
      description:
        "Chat thread with a host, pushed from the Messages inbox or a trip.",
      entry: "message-thread",
      sourceFeature: "nestway-trips-inbox",
      routes: [
        {
          id: "message-thread",
          title: { en: "Message" },
          component: MessageThreadPage,
        },
      ],
    },
    {
      id: "account",
      label: "Account & Notifications",
      description:
        "In-app notifications inbox pushed from the Profile tab.",
      entry: "notifications",
      sourceFeature: "nestway-trips-inbox",
      routes: [
        {
          id: "notifications",
          title: { en: "Notifications" },
          component: NotificationsPage,
        },
      ],
    },
  ],
  featureRoutes: [],
  featureEntries: [],
  entrySlots: ["explore", "trips"],
  data: nestwayDataModel,
  profile: nestwayProfileModel,
  scenarios: nestwayScenarios,
  journeys: journeyDomains,
  overviewJourney,
  pageReferences: nestwayPageReferences,
  sessionState: sessionStateOf(nestwaySession, clearNestwaySession),
  actions(studio, action) {
    if (action.id === "open-search") {
      studio.captureReturn("search");
      studio.navigate("search", true);
      return true;
    }
    if (action.id === "apply-search") {
      studio.closeTo("search");
      return true;
    }
    if (action.id === "open-listing") {
      if (typeof action.payload?.listingId === "string") {
        nestwaySession.selectedListingId = action.payload.listingId;
      }
      studio.captureReturn("booking");
      studio.navigate("listing-detail", true);
      return true;
    }
    if (action.id === "start-reserve") {
      if (typeof action.payload?.listingId === "string") {
        nestwaySession.selectedListingId = action.payload.listingId;
      }
      studio.navigate("confirm-pay", true);
      return true;
    }
    if (action.id === "booking-done") {
      arrive(studio, "booking-confirmed");
      return true;
    }
    if (action.id === "open-explore") {
      studio.navigate("explore", false);
      return true;
    }
    if (action.id === "open-trips") {
      studio.navigate("trips", false);
      return true;
    }
    if (action.id === "open-messages") {
      const listingId = action.payload?.listingId;
      if (typeof listingId === "string") {
        const d = studio.data.value as NestwayData;
        const match = d.threads.find((t) => t.listingId === listingId);
        nestwaySession.selectedThreadId = match?.id ?? null;
      }
      studio.navigate("messages", false);
      // A chat thread is a pushed screen over its inbox: back returns to Messages, no tab bar.
      if (nestwaySession.selectedThreadId)
        studio.navigate("message-thread", true);
      return true;
    }
    if (action.id === "open-thread") {
      if (typeof action.payload?.threadId === "string") {
        nestwaySession.selectedThreadId = action.payload.threadId;
      }
      studio.navigate("message-thread", true);
      return true;
    }
    if (action.id === "open-notifications") {
      studio.navigate("notifications", true);
      return true;
    }
    return false;
  },
  knowledge: "samples/nestway/knowledge/app",
});
