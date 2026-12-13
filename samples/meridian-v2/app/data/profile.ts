import type { ProfileModel } from "../../../../src/platform/app/types";
import type { MeridianData } from "./types";

export const meridianProfileModel: ProfileModel<MeridianData> = {
  capabilities: [
    { key: "passportVerified", label: "Passport verified on file", kind: "flag" },
    { key: "flightAlerts", label: "Live gate & boarding alerts", kind: "flag" },
    {
      key: "tier",
      label: "Frequent flyer tier",
      kind: "choice",
      choices: [
        { id: "Meridian Silver", label: "Meridian Silver" },
        { id: "Meridian Gold", label: "Meridian Gold" },
        { id: "Meridian Platinum", label: "Meridian Platinum" },
      ],
    },
  ],
  valueFields: ["traveler.miles"],
  presets: [
    {
      id: "gold-verified",
      name: "Meridian Gold · Passport Ready",
      capabilities: {
        passportVerified: true,
        flightAlerts: true,
        tier: "Meridian Gold",
      },
    },
    {
      id: "unverified-guest",
      name: "Unverified Traveler",
      capabilities: {
        passportVerified: false,
        flightAlerts: false,
        tier: "Meridian Silver",
      },
    },
  ],
  defaultPreset: "gold-verified",
  apply(data, profile) {
    data.traveler.passportVerified = Boolean(profile.capabilities.passportVerified);
    data.traveler.flightAlerts = Boolean(profile.capabilities.flightAlerts);
    const tier = profile.capabilities.tier;
    if (tier === "Meridian Silver" || tier === "Meridian Gold" || tier === "Meridian Platinum") {
      data.traveler.tier = tier;
    }
  },
};
