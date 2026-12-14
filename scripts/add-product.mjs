import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { slugify } from "./project-utils.mjs";
import { designSystemDir, productDir as findProductDir } from "./source-paths.mjs";

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;

function pageIdFor(productId, routeId) {
  return crypto
    .createHash("sha256")
    .update(`ninode-page-reference-v1:${productId}:${routeId}`)
    .digest("hex")
    .slice(0, 4)
    .toUpperCase();
}

export function scaffoldProduct(rootDir, displayName, options = {}) {
  const name = String(displayName || "").replace(/\s+/g, " ").trim();
  if (!name) throw new Error("Product name is required.");
  // The name goes into code, a page and comments: each gets it in a form that cannot end the
  // string, the markup or the comment it sits in, whatever the name holds.
  const nameJs = JSON.stringify(name);
  const nameHtml = name.replace(/[&<>"'{}]/g, (c) => `&#${c.charCodeAt(0)};`);

  const id = options.id ? String(options.id) : slugify(name, 40);
  if (!ID_PATTERN.test(id)) throw new Error(`Invalid product id "${id}".`);

  const dsId = options.designSystem || "starter";
  const dsRel = designSystemDir(rootDir, dsId);
  if (!dsRel || !fs.existsSync(path.join(rootDir, dsRel, "adapter.ts"))) {
    throw new Error(`Design system "${dsId}" is not installed.`);
  }

  // A new Source is the designer's own: one folder in the workspace, the same shape as a sample.
  const sourceRel = `workspace/profiles/${id}`;
  const productRel = `${sourceRel}/app`;
  const knowledgeRel = `${sourceRel}/knowledge/app`;
  const productDir = path.join(rootDir, productRel);
  const knowledgeDir = path.join(rootDir, knowledgeRel);
  const assetsDir = path.join(rootDir, sourceRel, "assets");
  const existing = findProductDir(rootDir, id);
  if (existing || fs.existsSync(productDir)) {
    throw new Error(`Product "${id}" already exists at ${existing ?? productRel}.`);
  }
  // The Platform's front door, as an import path from a file at each depth of the product.
  const platformFrom = (file) =>
    path.relative(path.dirname(path.join(productRel, file)), "src/platform/app").split(path.sep).join("/");
  const up0 = platformFrom("pack.ts");
  const up1 = platformFrom("data/types.ts");
  const up2 = platformFrom("pages/home/index.ts");

  for (const sub of [
    "pages/home",
    "data",
    "scenarios",
    "flows",
    "features",
    "pageReferences",
  ]) {
    fs.mkdirSync(path.join(productDir, sub), { recursive: true });
  }
  fs.mkdirSync(assetsDir, { recursive: true });
  if (!fs.existsSync(path.join(assetsDir, ".gitkeep"))) fs.writeFileSync(path.join(assetsDir, ".gitkeep"), "");

  // Seed knowledge directory from template
  const templateDir = path.join(rootDir, ".md/products/_template");
  if (fs.existsSync(templateDir) && !fs.existsSync(knowledgeDir)) {
    fs.cpSync(templateDir, knowledgeDir, { recursive: true });
    for (const rel of ["README.md", "icons.md", "sources/README.md"]) {
      const target = path.join(knowledgeDir, rel);
      if (fs.existsSync(target)) {
        const text = fs
          .readFileSync(target, "utf8")
          .replaceAll("<PRODUCT_NAME>", name)
          .replaceAll("<PRODUCT_ID>", id);
        fs.writeFileSync(target, text);
      }
    }
  } else {
    fs.mkdirSync(knowledgeDir, { recursive: true });
  }

  const pascal = id.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
  const homePageId = pageIdFor(id, "home");

  fs.writeFileSync(
    path.join(productDir, "pages/home/HomePage.vue"),
    `<script setup lang="ts">
import type { ${pascal}Data } from "../../data/types";

defineOptions({ name: "${pascal}HomePage" });
defineProps<{ data: ${pascal}Data }>();
</script>

<template>
  <section class="home-page">
    <h2>${nameHtml}</h2>
    <p>Your first screen will appear here.</p>
    <!-- Placeholder from npm run add-product; replace it with the app's first screen (.md/workbench/product-onboarding.md). -->
  </section>
</template>

<style scoped>
.home-page {
  display: grid;
  gap: var(--app-space-12);
  padding: var(--app-space-20) var(--app-space-16);
}
</style>
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "pages/home/index.ts"),
    `import type { AppFlowRoute } from "${up2}/types";
import HomePage from "./HomePage.vue";

export const homeRoutes: readonly AppFlowRoute[] = [
  { id: "home", title: "Home", component: HomePage },
];
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "data/types.ts"),
    `import type { BaseData } from "${up1}/types";

export interface ${pascal}Data extends BaseData {
  note: string;
}
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "data/fixtures.ts"),
    `import type { ${pascal}Data } from "./types";

export const presets = [
  { id: "default", name: "Default", description: "Initial starting data." },
] as const;

export function createData(_presetId: string): ${pascal}Data {
  return {
    updatedAt: "2026-12-05T00:00:00.000Z",
    note: "",
  };
}
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "data/validation.ts"),
    `import type { ${pascal}Data } from "./types";

export function validateData(input: unknown): { data?: ${pascal}Data; error?: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Data must be an object." };
  }
  const raw = input as Record<string, unknown>;
  if (typeof raw.updatedAt !== "string") {
    return { error: "Data requires updatedAt." };
  }
  return {
    data: {
      updatedAt: raw.updatedAt,
      note: typeof raw.note === "string" ? raw.note.slice(0, 500) : "",
    },
  };
}
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "data/profile.ts"),
    `import type { ProfileModel } from "${up1}/types";
import type { ${pascal}Data } from "./types";

export const profileModel: ProfileModel<${pascal}Data> = {
  capabilities: [],
  valueFields: [],
  presets: [{ id: "default", name: "Default", capabilities: {} }],
  defaultPreset: "default",
  apply: () => {},
};
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "data/operations.ts"),
    `// Product operations using studio.runOperation live here.\nexport {};\n`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "scenarios/catalog.ts"),
    `import type { RouteId, SceneChoice } from "${up1}/types";

// The event condition set a page acts on. Give a set only to the page whose own code acts on it
// (runs the operation reading it, or draws from it), never to the pages leading there: the pick
// is kept for the session. \`npm run check:packs\` refuses a page that lists a set it never acts on.
export function journeyScope(route: RouteId): string {
  return \`page:\${route}\`;
}

export function journeyChoices(_scope: string): readonly SceneChoice[] {
  return [{ id: "happy", label: "Default" }];
}

export function pageStates(_route: RouteId): readonly SceneChoice[] {
  return [
    { id: "ready", label: "Ready" },
    { id: "skeleton", label: "Skeleton" },
    { id: "offline", label: "Offline" },
    { id: "load-error", label: "Load error" },
  ];
}

export function sectionSlots(_route: RouteId): readonly { slot: string; label: string }[] {
  return [];
}
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "scenarios/branches.ts"),
    `import type { RouteId, ScenarioBranchGroup } from "${up1}/types";

export const branches: Record<RouteId, ScenarioBranchGroup> = {};
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "scenarios/pageData.ts"),
    `import type { RouteId } from "${up1}/types";

export function pageData(_route: RouteId): { fields: readonly string[]; capabilities: readonly string[] } {
  return { fields: [], capabilities: [] };
}
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "flows/journeys.ts"),
    `import type { JourneyDomain } from "${up1}/flowTypes";

export const journeyDomains: readonly JourneyDomain[] = [];
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "features/index.ts"),
    `import type { AppFlowRoute, FeatureEntry } from "${up1}/types";
// [ninode:feature-imports]

export const featureRoutes: readonly AppFlowRoute[] = [
  // [ninode:feature-routes]
];

export const featureEntries: readonly FeatureEntry[] = [
  // [ninode:feature-entries]
];
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "pageReferences/registry.json"),
    JSON.stringify(
      {
        version: 1,
        pages: [
          {
            id: homePageId,
            entryCode: 1,
            route: "home",
            flow: "home",
            file: `${productRel}/pages/home/HomePage.vue`,
          },
        ],
      },
      null,
      2,
    ) + "\n",
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "pageReferences/codes.ts"),
    `export const presetCodes: Record<string, number> = { default: 0 };
export const stateCodes: Record<string, number> = {
  ready: 0,
  skeleton: 1,
  offline: 2,
  "load-error": 3,
};
export const journeyCodes: Record<string, number> = { happy: 0 };
export const presentationCodes: Record<string, number> = { normal: 0 };
`,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(productDir, "pack.ts"),
    `import { definePack } from "${up0}/types";
import type { ${pascal}Data } from "./data/types";
import { createData, presets } from "./data/fixtures";
import { validateData } from "./data/validation";
import { profileModel } from "./data/profile";
import { journeyChoices, journeyScope, pageStates, sectionSlots } from "./scenarios/catalog";
import { branches } from "./scenarios/branches";
import { pageData } from "./scenarios/pageData";
import { homeRoutes } from "./pages/home";
import { featureEntries, featureRoutes } from "./features";
import { journeyDomains } from "./flows/journeys";
import registry from "./pageReferences/registry.json" with { type: "json" };
import { journeyCodes, presentationCodes, presetCodes, stateCodes } from "./pageReferences/codes";

export default definePack<${pascal}Data>({
  id: "${id}",
  name: ${nameJs},
  version: "0.1.0",
  designSystem: "${dsId}",
  locales: [{ id: "en", label: "English", lang: "en" }],
  rootScreens: [],
  homeRoute: "home",
  domains: [
    {
      id: "home",
      label: "Home",
      description: ${JSON.stringify(`Entry domain for ${name}.`)},
      entry: "home",
      sourceFeature: "home",
      routes: homeRoutes,
    },
  ],
  featureRoutes,
  featureEntries,
  entrySlots: ["home"],
  data: {
    presets,
    create: createData,
    validate: validateData,
    clearInteractions: (current) => ({ ...current }),
    fields: [],
  },
  profile: profileModel,
  scenarios: {
    journeyScope,
    journeyChoices,
    pageStates,
    sectionSlots,
    pageData,
    branches,
  },
  journeys: journeyDomains,
  pageReferences: {
    registry: registry as {
      version: 1;
      pages: { id: string; entryCode: number; route: string; flow: string; file: string }[];
    },
    presetCodes,
    stateCodes,
    journeyCodes,
    presentationCodes,
  },
  knowledge: "${knowledgeRel}",
});
`,
    { flag: "wx" },
  );

  return { id, productDir, knowledgeDir, assetsDir };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  const args = process.argv.slice(2);
  let name = "";
  let designSystem = "starter";
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--ds") designSystem = args[++i];
    else if (!name) name = args[i];
  }
  try {
    const res = scaffoldProduct(rootDir, name, { designSystem });
    console.log(`Scaffolded product "${res.id}" (designSystem: ${designSystem}) at workspace/profiles/${res.id}/app/`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
