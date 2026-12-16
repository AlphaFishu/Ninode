import { reactive } from "vue";
import type { StayCategory } from "./types";

export interface LastBookingState {
  status: "confirmed" | "pending" | "failed";
  tripId?: string;
  listingId: string;
  title: string;
  location: string;
  dates: string;
  guests: number;
  totalUsd: number;
  confirmationCode?: string;
  message: string;
}

export const farnestSession = reactive({
  selectedListingId: "kyoto-machiya",
  selectedThreadId: null as string | null,
  activeCategory: "all" as StayCategory,
  showTotalBeforeTaxes: false,
  /** Search cleared its dates / guests: Explore shows "Any dates" / "Any guests". */
  anyDates: false,
  anyGuests: false,
  mapMode: false,
  readNotificationIds: [] as string[],
  lastBooking: null as LastBookingState | null,
});

export function clearFarnestSession() {
  farnestSession.selectedListingId = "kyoto-machiya";
  farnestSession.selectedThreadId = null;
  farnestSession.activeCategory = "all";
  farnestSession.showTotalBeforeTaxes = false;
  farnestSession.anyDates = false;
  farnestSession.anyGuests = false;
  farnestSession.mapMode = false;
  farnestSession.readNotificationIds = [];
  farnestSession.lastBooking = null;
}
