import { createDocumentLoader } from "./documentLoader";

// Repeating the same import cannot recover an ESM evaluation rejection: browsers
// cache it. Dev retries get a fresh entry URL; builds use a separate Vite-compiled
// recovery entry so hashed chunk URLs and extracted CSS still work after build.
// Shared models/providers remain normal imports, never duplicated by this adapter.
export const workspaceDocuments = {
  flows: {
    name: "Flows",
    load: createDocumentLoader(
      () => import("./flows/FlowLibraryPage.vue"),
      (attempt) =>
        import.meta.env.DEV
          ? import(
              /* @vite-ignore */ `${import.meta.env.BASE_URL}src/studio/flows/FlowLibraryPage.vue?workspace-retry=${attempt}`
            )
          : import("./flows/FlowLibraryPage.vue?workspace-recovery"),
    ),
  },
  "design-system": {
    name: "Design System",
    load: createDocumentLoader(
      () => import("./design-system/DesignSystemPage.vue"),
      (attempt) =>
        import.meta.env.DEV
          ? import(
              /* @vite-ignore */ `${import.meta.env.BASE_URL}src/studio/design-system/DesignSystemPage.vue?workspace-retry=${attempt}`
            )
          : import("./design-system/DesignSystemPage.vue?workspace-recovery"),
    ),
  },
};
