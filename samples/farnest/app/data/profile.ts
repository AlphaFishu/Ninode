import type { ProfileModel } from "../../../../src/platform/app/types";
import type { FarnestData } from "./types";

export const farnestProfileModel: ProfileModel<FarnestData> = {
  capabilities: [
    { key: "identityVerified", label: "Identity verified", kind: "flag" },
    { key: "instantBookEligible", label: "Instant Book eligible", kind: "flag" },
    { key: "workTravel", label: "Work travel profile", kind: "flag" },
    { key: "tripAlerts", label: "Trip & price alerts", kind: "flag" },
  ],
  valueFields: ["guest.travelCredit"],
  presets: [
    {
      id: "verified-guest",
      name: "Verified Guest",
      capabilities: {
        identityVerified: true,
        instantBookEligible: true,
        workTravel: true,
        tripAlerts: true,
      },
    },
    {
      id: "new-guest",
      name: "New Unverified Guest",
      capabilities: {
        identityVerified: false,
        instantBookEligible: false,
        workTravel: false,
        tripAlerts: false,
      },
    },
  ],
  defaultPreset: "verified-guest",
  apply(data, profile) {
    data.guest.identityVerified = Boolean(profile.capabilities.identityVerified);
    data.guest.instantBookEligible = Boolean(profile.capabilities.instantBookEligible);
    data.guest.workTravel = Boolean(profile.capabilities.workTravel);
    data.guest.tripAlerts = Boolean(profile.capabilities.tripAlerts);
  },
};
