import releaseConfig from "../../../release.config.json" with { type: "json" };
import prototypeConfig from "../../../prototype.config.json" with { type: "json" };

export const STUDIO_VERSION = releaseConfig.version;
export const INSTALL_ID = prototypeConfig.id;
export const STORAGE_VERSION = 1;
export const DEFAULT_LATENCY_MS = 600;
