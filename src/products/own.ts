import type { ProductPack } from "../platform/app/types";

// The designer's own apps (workspace/profiles/<id>/app), found while the studio runs. A build
// replaces this file with an empty list (scripts/source-assets-plugin.mjs), so nothing of
// workspace/ is bundled, not even a folder name.
const ownPacks: Record<string, ProductPack> = import.meta.glob<ProductPack>(
  "../../workspace/profiles/*/app/pack.ts",
  { eager: true, import: "default" },
);
export default ownPacks;
