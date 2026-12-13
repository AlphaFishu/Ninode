import type { BaseData } from "../../../../src/platform/app/types";

export type StayCategory = "all" | "design" | "onsen" | "cabins" | "beach" | "city";

export interface NestwayListingPhoto {
  src: string;
  caption: string;
}

export interface NestwayBedroom {
  name: string;
  beds: string;
  detail: string;
}

export interface NestwayReview {
  id: string;
  author: string;
  city: string;
  date: string;
  rating: number;
  stayNote: string;
  text: string;
}

export interface NestwayRatingBreakdown {
  cleanliness: number;
  architecture: number;
  checkIn: number;
  location: number;
}

export interface NestwayHouseRules {
  checkIn: string;
  checkOut: string;
  quietHours: string;
  note: string;
}

export interface NestwayListing {
  id: string;
  title: string;
  location: string;
  subtitle: string;
  category: Exclude<StayCategory, "all">;
  image: string;
  images: NestwayListingPhoto[];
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
  bedrooms: NestwayBedroom[];
  amenities: string[];
  cancellation: string;
  neighborhood: string;
  houseRules: NestwayHouseRules;
  ratingBreakdown: NestwayRatingBreakdown;
  reviews: NestwayReview[];
  reviewQuote: string;
  reviewerName: string;
}

export interface NestwayTrip {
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

export interface NestwayMessageItem {
  id: string;
  from: "host" | "guest";
  text: string;
  time: string;
  dayLabel?: string;
}

export interface NestwayThread {
  id: string;
  listingId: string;
  hostName: string;
  listingTitle: string;
  image: string;
  statusLabel: string;
  unread: boolean;
  messages: NestwayMessageItem[];
}

export interface NestwayData extends BaseData {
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
  listings: NestwayListing[];
  savedIds: string[];
  trips: NestwayTrip[];
  threads: NestwayThread[];
  interactions: {
    activeSheet: "none" | "filters" | "price-info";
    paymentMethod: "apple-pay" | "card-4242";
  };
}
