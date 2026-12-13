import registry from "./registry.json" with { type: "json" };
import type { PageReferenceModel } from "../../../../src/platform/app/types";
import type { NestwayData } from "../data/types";

export const nestwayPageReferences: PageReferenceModel = {
  registry: registry as PageReferenceModel["registry"],
  presetCodes: {
    standard: 0,
    "first-time": 1,
    "group-trip": 2,
  },
  stateCodes: {
    ready: 0,
    skeleton: 1,
    loading: 2,
    offline: 3,
    "load-error": 4,
    maintenance: 5,
    "offline-sheet": 6,
    "load-error-sheet": 7,
  },
  journeyCodes: {
    happy: 0,
    pending: 1,
    declined: 2,
    "network-error": 3,
  },
  presentationCodes: {
    normal: 0,
    filters: 1,
    "price-info": 2,
  },
  flag: {
    name: "verified",
    read: (studio) => Boolean((studio.data.value as NestwayData).guest?.identityVerified),
  },
};
