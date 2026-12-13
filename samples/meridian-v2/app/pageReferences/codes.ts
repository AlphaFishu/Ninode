import registry from "./registry.json" with { type: "json" };
import type { PageReferenceModel } from "../../../../src/platform/app/types";
import type { MeridianData } from "../data/types";

export const meridianPageReferences: PageReferenceModel = {
  registry: registry as PageReferenceModel["registry"],
  presetCodes: {
    "frequent-flyer": 0,
    "boarding-ready": 1,
    "first-time": 2,
    "connecting-today": 3,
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
    "bag-drop": 4,
    lounge: 5,
    "non-boarding": 6,
  },
  presentationCodes: {
    normal: 0,
    origin: 1,
    destination: 2,
  },
  flag: {
    name: "passportVerified",
    read: (studio) => Boolean((studio.data.value as MeridianData).traveler?.passportVerified),
  },
};
