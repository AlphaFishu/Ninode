import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { slugify } from "./project-utils.mjs";
import { designSystemDir } from "./source-paths.mjs";

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;

export function scaffoldDesignSystem(rootDir, displayName, options = {}) {
  const name = String(displayName || "").replace(/\s+/g, " ").trim();
  if (!name) throw new Error("Design system name is required.");
  // The name goes into code, a page and comments: each gets it in a form that cannot end the
  // string, the markup or the comment it sits in, whatever the name holds.
  const nameJs = JSON.stringify(name);
  const nameHtml = name.replace(/[&<>"'{}]/g, (c) => `&#${c.charCodeAt(0)};`);
  const nameComment = name.replace(/\*\//g, "* /");

  const id = options.id ? String(options.id) : slugify(name, 40);
  if (!ID_PATTERN.test(id)) throw new Error(`Invalid design system id "${id}".`);

  // A design system belongs to a Source: one folder in the workspace, beside the product that
  // uses it. By default "atlas-ui" goes with the Source "atlas".
  const source = options.source ? String(options.source) : id.replace(/-ui$/, "") || id;
  if (!ID_PATTERN.test(source)) throw new Error(`Invalid Source id "${source}".`);
  const sourceRel = `workspace/profiles/${source}`;
  const dsRel = `${sourceRel}/design-system`;
  const knowledgeRel = `${sourceRel}/knowledge/design-system`;
  const dsDir = path.join(rootDir, dsRel);
  const knowledgeDir = path.join(rootDir, knowledgeRel);
  // Pictures are the Source's, served at /assets/products/<source id>/.
  const assetsDir = path.join(rootDir, sourceRel, "assets");
  const existing = designSystemDir(rootDir, id);
  if (existing || fs.existsSync(dsDir)) {
    throw new Error(`Design system "${id}" already exists at ${existing ?? dsRel}.`);
  }
  /** Import path from this design system's folder to a repo file. */
  const from = (target) => path.relative(dsRel, target).split(path.sep).join("/");
  const platform = from("src/platform/app");
  const starter = from("src/design-systems/starter");

  fs.mkdirSync(path.join(dsDir, "catalog"), { recursive: true });
  fs.mkdirSync(assetsDir, { recursive: true });
  if (!fs.existsSync(path.join(assetsDir, ".gitkeep"))) fs.writeFileSync(path.join(assetsDir, ".gitkeep"), "");

  // Copy starter knowledge template
  const templateDir = path.join(rootDir, ".md/design-systems/_template");
  if (fs.existsSync(templateDir) && !fs.existsSync(knowledgeDir)) {
    fs.cpSync(templateDir, knowledgeDir, { recursive: true });
    for (const file of fs.readdirSync(knowledgeDir)) {
      const target = path.join(knowledgeDir, file);
      if (!fs.statSync(target).isFile()) continue;
      const content = fs
        .readFileSync(target, "utf8")
        .replaceAll("src/design-systems/<DS_ID>", dsRel)
        .replaceAll("<DS_NAME>", name)
        .replaceAll("<DS_ID>", id);
      fs.writeFileSync(target, content);
    }
  } else {
    fs.mkdirSync(knowledgeDir, { recursive: true });
  }

  // Single source of truth: foundations.json generates every --app-* property automatically.
  // Never add private --<id>-* variable blocks or raw colours/px in surface.css.
  fs.writeFileSync(
    path.join(dsDir, "surface.css"),
    `/* ${nameComment} surface reset. Scoped strictly to .app-ui[data-ds="${id}"].
 * Every colour, type role, space, radius, shadow and size comes from --app-* (foundations.json). */
.app-ui[data-ds="${id}"] {
  box-sizing: border-box;
  font: var(--app-font-subhead);
  letter-spacing: var(--app-tracking-subhead);
  text-transform: none;
  text-align: left;
  color: var(--app-color-text);
  background: var(--app-color-surface-page);
  -webkit-font-smoothing: antialiased;
}

/* Base rules sit inside :where() so they never outrank the design system's own components. */
:where(.app-ui[data-ds="${id}"]) :where(*, *::before, *::after) {
  box-sizing: border-box;
}

:where(.app-ui[data-ds="${id}"]) :where(button, input, select, textarea) {
  font: inherit;
  color: inherit;
}

:where(.app-ui[data-ds="${id}"]) :where(h1, h2, h3, p) {
  margin: 0;
}
`,
    { flag: "wx" },
  );

  // The design contract (src/platform/app/foundations.ts). Only the required colours are written;
  // every other slot falls back to a platform default until the design source fills it.
  fs.writeFileSync(
    path.join(dsDir, "foundations.json"),
    `${JSON.stringify(
      {
        color: {
          "surface-page": "#ffffff",
          surface: "#ffffff",
          "background-brand": "#1b1d21",
          text: "#1b1d21",
          "text-secondary": "#5a616e",
          "text-on-brand": "#ffffff",
          "text-success": "#227a4b",
          "text-danger": "#c6362c",
          "text-warning": "#9c6500",
          "border-subtle": "#d8dce3",
        },
        notes: {
          color: "Placeholder neutrals from the scaffold. Replace from the design source.",
        },
      },
      null,
      2,
    )}\n`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(dsDir, "styles.css"),
    `@import "./surface.css";\n`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(dsDir, "catalog/FoundationsGallery.vue"),
    `<script setup lang="ts">
defineOptions({ name: "${id.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase())}FoundationsGallery" });
</script>

<template>
  <section id="${id}-foundations" style="display: grid; gap: 10px; scroll-margin-top: 76px">
    <h3>Foundations</h3>
    <div class="app-ui" data-ds="${id}" style="padding: 16px; border: 1px solid var(--app-color-border-subtle); border-radius: var(--app-radius-card)">
      <p>${nameHtml} placeholder foundations specimen. Replace with tokens from your design source in foundations.json.</p>
    </div>
  </section>
</template>
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(dsDir, "adapter.ts"),
    `import "./styles.css";
import foundations from "./foundations.json" with { type: "json" };
import { defineDesignSystem } from "${platform}/types";
import { DEFAULT_DEVICES, DEFAULT_DEVICE_ID } from "${platform}/devices";
import { starterIcons } from "${starter}/icons";
import NavHeader from "${starter}/components/NavHeader.vue";
import TabBar from "${starter}/components/TabBar.vue";
import Sheet from "${starter}/components/Sheet.vue";
import SheetActions from "${starter}/components/SheetActions.vue";
import ErrorPresentation from "${starter}/components/ErrorPresentation.vue";
import FullscreenLoading from "${starter}/components/FullscreenLoading.vue";
import Skeleton from "${starter}/components/Skeleton.vue";
import Toast from "${starter}/components/Toast.vue";

// Starter chrome, presentations, and role icons are wired initially so the
// adapter builds cleanly; replace each with ${nameComment}'s own components and icons.
// OS status bar, home indicator, keyboard, AppSheet, and AppBottomBar are owned by the platform.
export default defineDesignSystem({
  id: "${id}",
  name: ${nameJs},
  version: "0.1.0",
  device: {
    safeTop: 44,
    safeBottom: 34,
    navHeight: 44,
    devices: DEFAULT_DEVICES,
    defaultDevice: DEFAULT_DEVICE_ID,
  },
  chrome: {
    NavHeader,
    TabBar,
  },
  presentation: {
    Sheet,
    SheetActions,
    ErrorPresentation,
    FullscreenLoading,
    Skeleton,
    Toast,
  },
  foundations,
  icons: starterIcons,
  catalogNavigation: [
    {
      title: "Foundations",
      links: [["${id}-foundations", "Foundations"]],
    },
  ],
  catalog: [
    {
      id: "${id}-foundations",
      label: "Foundations",
      family: "app",
      familyStart: true,
      anchors: ["${id}-foundations"],
      estimatedHeight: 240,
      load: () => import("./catalog/FoundationsGallery.vue"),
    },
  ],
  catalogSearch: [
    {
      anchor: "${id}-foundations",
      name: "Foundations",
      looksLike: "Colour swatches, typography hierarchy, and spacing scale",
      usedFor: ${JSON.stringify(`Core visual tokens for ${name} driven by foundations.json`)},
      aliases: ["tokens", "colors", "palette", "typography", "spacing"],
      group: "Foundations",
    },
  ],
  knowledge: "${knowledgeRel}",
});
`,
    { flag: "wx" },
  );

  return { id, dsDir, knowledgeDir, assetsDir };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  const args = process.argv.slice(2);
  let name = "";
  let source;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--source") source = args[++i];
    else if (!name) name = args[i];
  }
  try {
    const res = scaffoldDesignSystem(rootDir, name, { source });
    console.log(`Scaffolded design system "${res.id}" at ${path.relative(rootDir, res.dsDir)}/`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
