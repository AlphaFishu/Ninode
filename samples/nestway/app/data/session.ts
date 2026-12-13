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

export const nestwaySession = reactive({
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

export function clearNestwaySession() {
  nestwaySession.selectedListingId = "kyoto-machiya";
  nestwaySession.selectedThreadId = null;
  nestwaySession.activeCategory = "all";
  nestwaySession.showTotalBeforeTaxes = false;
  nestwaySession.anyDates = false;
  nestwaySession.anyGuests = false;
  nestwaySession.mapMode = false;
  nestwaySession.readNotificationIds = [];
  nestwaySession.lastBooking = null;
}
