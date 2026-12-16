import type { BaseData } from "../../../../src/platform/app/types";

export type StayCategory = "all" | "design" | "onsen" | "cabins" | "beach" | "city";

export interface FarnestListingPhoto {
  src: string;
  caption: string;
}

export interface FarnestBedroom {
  name: string;
  beds: string;
  detail: string;
}

export interface FarnestReview {
  id: string;
  author: string;
  city: string;
  date: string;
  rating: number;
  stayNote: string;
  text: string;
}

export interface FarnestRatingBreakdown {
  cleanliness: number;
  architecture: number;
  checkIn: number;
  location: number;
}

export interface FarnestHouseRules {
  checkIn: string;
  checkOut: string;
  quietHours: string;
  note: string;
}

export interface FarnestListing {
  id: string;
  title: string;
  location: string;
  subtitle: string;
  category: Exclude<StayCategory, "all">;
  image: string;
  images: FarnestListingPhoto[];
  priceNight: number;
  cleaningFee: number;
  serviceFee: number;
  rating: number;
  reviewsCount: number;
  guestFavorite: boolean;
  superhost: boolean;
  hostName: string;
  hostYears: number;
  hostBio: string;
  hostResponseRate: string;
  dates: string;
  maxGuests: number;
  beds: number;
  baths: number;
  architecturalNote: string;
  about: string[];
  bedrooms: FarnestBedroom[];
  amenities: string[];
  cancellation: string;
  neighborhood: string;
  houseRules: FarnestHouseRules;
  ratingBreakdown: FarnestRatingBreakdown;
  reviews: FarnestReview[];
  reviewQuote: string;
  reviewerName: string;
}

export interface FarnestTrip {
  id: string;
  listingId: string;
  title: string;
  location: string;
  image: string;
  hostName: string;
  dates: string;
  guests: number;
  nights: number;
  totalUsd: number;
  confirmationCode: string;
  status: "confirmed" | "pending" | "cancelled" | "past";
  checkInNote?: string;
  pendingOpId?: string;
}

export interface FarnestMessageItem {
  id: string;
  from: "host" | "guest";
  text: string;
  time: string;
  dayLabel?: string;
}

export interface FarnestThread {
  id: string;
  listingId: string;
  hostName: string;
  listingTitle: string;
  image: string;
  statusLabel: string;
  unread: boolean;
  messages: FarnestMessageItem[];
}

export interface FarnestData extends BaseData {
  guest: {
    name: string;
    city: string;
    joinedYear: number;
    identityVerified: boolean;
    instantBookEligible: boolean;
    workTravel: boolean;
    tripAlerts: boolean;
    travelCredit: number;
  };
  search: {
    destination: string;
    nights: number;
    guests: number;
    maxPrice: number;
    guestFavoriteOnly: boolean;
  };
  listings: FarnestListing[];
  savedIds: string[];
  trips: FarnestTrip[];
  threads: FarnestThread[];
  interactions: {
    activeSheet: "none" | "filters" | "price-info";
    paymentMethod: "apple-pay" | "card-4242";
  };
}
