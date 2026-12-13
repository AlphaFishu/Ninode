import type { DesignSystemAdapter } from "../platform/app/types";

// The designer's own design systems (workspace/profiles/<id>/design-system), found while the
// studio runs. A build replaces this file with an empty list (scripts/source-assets-plugin.mjs),
// so nothing of workspace/ is bundled, not even a folder name.
const ownAdapters: Record<string, DesignSystemAdapter> = import.meta.glob<DesignSystemAdapter>(
  "../../workspace/profiles/*/design-system/adapter.ts",
  { eager: true, import: "default" },
);
export default ownAdapters;
