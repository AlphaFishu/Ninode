import type { ScenarioModel, SceneChoice } from "../../../src/platform/app/types";
import type { FarnestData } from "./data/types";

const COMMON_PAGE_STATES: readonly SceneChoice[] = [
  { id: "ready", label: "Ready", detail: "Normal interactive screen" },
  { id: "skeleton", label: "Skeleton", detail: "Initial listing shimmer cards" },
  { id: "loading", label: "Loading", detail: "Blocking spinner over screen" },
  { id: "offline", label: "Offline (page)", detail: "Full-screen offline notice" },
  { id: "load-error", label: "Load error (page)", detail: "Retryable server error" },
  { id: "maintenance", label: "Maintenance", detail: "Scheduled downtime view" },
  { id: "offline-sheet", label: "Offline (sheet)", detail: "Blocking sheet over current page" },
  { id: "load-error-sheet", label: "Load error (sheet)", detail: "Retryable sheet overlay" },
];

export const farnestScenarios: ScenarioModel = {
  journeyScope(route) {
    // The outcome acts when Confirm and pay is pressed, so that page alone lists it (owner,
    // 2026-12-12: a condition shows only on the page it changes; the pick holds until then).
    if (route === "confirm-pay") {
      return "booking";
    }
    return "app";
  },
  journeyChoices(scope) {
    if (scope === "booking") {
      return [
        { id: "happy", label: "Instant Book confirmed (Happy path)" },
        { id: "pending", label: "Request to book (Awaiting host approval)" },
        { id: "declined", label: "Dates just booked / Card declined" },
        { id: "network-error", label: "Payment timeout on submit" },
      ];
    }
    return [{ id: "happy", label: "Standard flow" }];
  },
  pageStates() {
    return COMMON_PAGE_STATES;
  },
  sectionSlots(route) {
    if (route === "explore") {
      return [{ slot: "explore-feed", label: "Stay feed" }];
    }
    if (route === "trips") {
      return [{ slot: "trips-list", label: "Upcoming trips" }];
    }
    return [];
  },
  pageData(route) {
    if (route === "explore" || route === "search") {
      return {
        capabilities: ["identityVerified", "instantBookEligible"],
        fields: ["search.nights", "search.guests"],
      };
    }
    if (route === "listing-detail" || route === "confirm-pay") {
      return {
        capabilities: ["identityVerified", "instantBookEligible"],
        fields: ["search.nights", "search.guests", "guest.travelCredit"],
      };
    }
    if (route === "profile") {
      return {
        capabilities: ["identityVerified", "instantBookEligible", "workTravel", "tripAlerts"],
        fields: ["guest.travelCredit"],
      };
    }
    return { capabilities: [], fields: [] };
  },
  branches: {
    trips: {
      label: "Next steps (Host decision)",
      when(studio) {
        const d = studio.data.value as FarnestData;
        return d.trips.some((t) => t.status === "pending");
      },
      branches: [
        {
          id: "host-approves",
          label: "Host accepts request",
          target: "Confirmed",
          icon: "input",
          run(studio) {
            const d = studio.data.value as FarnestData;
            const pending = d.trips.find((t) => t.status === "pending");
            if (!pending) return;
            if (pending.pendingOpId) studio.resolvePending(pending.pendingOpId, true);
            studio.editPreviewData((cur) => {
              const target = (cur as FarnestData).trips.find((t) => t.id === pending.id);
              if (target) {
                target.status = "confirmed";
                target.pendingOpId = undefined;
              }
            });
            studio.showToast(`${pending.hostName} accepted your stay!`);
          },
        },
        {
          id: "host-declines",
          label: "Host declines dates",
          target: "Cancelled",
          icon: "warning",
          run(studio) {
            const d = studio.data.value as FarnestData;
            const pending = d.trips.find((t) => t.status === "pending");
            if (!pending) return;
            if (pending.pendingOpId) studio.resolvePending(pending.pendingOpId, false);
            studio.editPreviewData((cur) => {
              const target = (cur as FarnestData).trips.find((t) => t.id === pending.id);
              if (target) {
                target.status = "cancelled";
                target.pendingOpId = undefined;
              }
            });
            studio.showToast("Reservation request declined — card hold released");
          },
        },
      ],
    },
  },
  // User-tappable filter & price-breakdown sheets are State previews, not Journey triggers.
  sheetPreviews: {
    explore: {
      label: "Sheet previews",
      defaultPage(studio) {
        studio.editPreviewData((cur) => {
          (cur as FarnestData).interactions.activeSheet = "none";
        });
      },
      branches: [
        {
          id: "filters-sheet",
          label: "Filters bottom sheet",
          target: "Bottom sheet",
          icon: "popup",
          run(studio) {
            studio.editPreviewData((cur) => {
              (cur as FarnestData).interactions.activeSheet = "filters";
            });
          },
        },
        {
          id: "price-info-sheet",
          label: "Total price breakdown",
          target: "Bottom sheet",
          icon: "popup",
          run(studio) {
            studio.editPreviewData((cur) => {
              (cur as FarnestData).interactions.activeSheet = "price-info";
            });
          },
        },
      ],
    },
  },
};
