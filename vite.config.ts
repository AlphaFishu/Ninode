import { defineConfig, type PluginOption } from "vite";
import vue from "@vitejs/plugin-vue";
import browserProtection from "./scripts/browser-protection-plugin.mjs";
import studioProjects from "./scripts/studio-projects-plugin.mjs";
import updateCheck from "./scripts/update-check-plugin.mjs";
import publicAssets from "./scripts/public-assets-plugin.mjs";
import textSize from "./scripts/text-size-plugin.mjs";
import sourceAssets from "./scripts/source-assets-plugin.mjs";
import workspaceDocuments from "./scripts/workspace-documents-plugin.mjs";

export default defineConfig({
  plugins: [
    browserProtection() as PluginOption,
    updateCheck() as PluginOption,
    workspaceDocuments() as PluginOption,
    textSize() as PluginOption,
    vue(),
    studioProjects() as PluginOption,
    publicAssets() as PluginOption,
    sourceAssets() as PluginOption,
  ],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: false,
    cors: false,
    fs: {
      deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**"],
    },
  },
  // `npm run preview` keeps the same local-only rules as `npm run dev`.
  preview: {
    host: "127.0.0.1",
    cors: false,
  },
});
