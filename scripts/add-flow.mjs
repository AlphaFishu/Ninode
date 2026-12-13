import { productDir as findProductDir } from "./source-paths.mjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { slugify } from "./project-utils.mjs";

const MAX_ENTRY_CODE = 255;

function derivePageId(productId, routeId) {
  return crypto
    .createHash("sha256")
    .update(`ninode-page-reference-v1:${productId}:${routeId}`)
    .digest("hex")
    .slice(0, 4)
    .toUpperCase();
}

export function addFeatureFlow(rootDir, productId, displayName) {
  const title = String(displayName || "").trim();
  if (!productId || !title) {
    throw new Error('Usage: npm run add-flow -- <PRODUCT_ID> "Feature name"');
  }
  const routeId = slugify(title, 60);
  if (!routeId) throw new Error(`Could not form a valid route id from "${title}".`);

  const productRel = findProductDir(rootDir, productId) ?? `src/products/${productId}`;
  const productDir = path.join(rootDir, productRel);
  const featuresIndex = path.join(productDir, "features/index.ts");
  const registryPath = path.join(productDir, "pageReferences/registry.json");

  if (!fs.existsSync(featuresIndex) || !fs.existsSync(registryPath)) {
    throw new Error(
      `Product "${productId}" must have features/index.ts (with generator markers) and pageReferences/registry.json.`,
    );
  }

  const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
  const pageId = derivePageId(productId, routeId);
  if (registry.pages.some((p) => p.route === routeId)) {
    throw new Error(`Route "${routeId}" is already registered in "${productId}".`);
  }
  if (registry.pages.some((p) => p.id === pageId)) {
    throw new Error(`Page ID collision (${pageId}) for route "${routeId}"; choose another route name.`);
  }
  const nextEntryCode =
    registry.pages.reduce((max, p) => Math.max(max, Number(p.entryCode) || 0), 0) + 1;
  if (nextEntryCode > MAX_ENTRY_CODE) {
    throw new Error(
      `Entry code ${nextEntryCode} exceeds ${MAX_ENTRY_CODE}; an explicit new page-reference codec version is required.`,
    );
  }

  const pascal = routeId.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
  const compName = `${pascal}FeaturePage`;
  const relVue = `${productRel}/features/${compName}.vue`;
  const absVue = path.join(rootDir, relVue);
  // The Platform's front door, from wherever this Source lives.
  const typesFrom = path.relative(path.dirname(relVue), "src/platform/app/types").split(path.sep).join("/");

  fs.writeFileSync(
    absVue,
    `<script setup lang="ts">
import type { BaseData, ScreenAction } from "${typesFrom}";

defineOptions({ name: "${compName}" });
defineProps<{ data: BaseData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
</script>

<template>
  <section class="feature-page">
    <h2>${title.replace(/[<>]/g, "")}</h2>
    <p>Master feature page registered under ${productId}.</p>
    <button type="button" @click="emit('action', { id: 'back' })">Back</button>
  </section>
</template>

<style scoped>
.feature-page {
  display: grid;
  gap: 10px;
  padding: 20px 16px;
}
</style>
`,
    { flag: "wx" },
  );

  let indexSrc = fs.readFileSync(featuresIndex, "utf8");
  const importMarker = "// [ninode:feature-imports]";
  const routesMarker = "// [ninode:feature-routes]";
  const entriesMarker = "// [ninode:feature-entries]";
  if (
    !indexSrc.includes(importMarker) ||
    !indexSrc.includes(routesMarker) ||
    !indexSrc.includes(entriesMarker)
  ) {
    fs.rmSync(absVue, { force: true });
    throw new Error(`features/index.ts in "${productId}" is missing generator markers.`);
  }

  indexSrc = indexSrc
    .replace(importMarker, `import ${compName} from "./${compName}.vue";\n${importMarker}`)
    .replace(
      routesMarker,
      `{ id: "${routeId}", title: ${JSON.stringify(title)}, component: ${compName} },\n  ${routesMarker}`,
    )
    .replace(
      entriesMarker,
      `{ id: "entry-${routeId}", screen: "home", label: ${JSON.stringify(title)}, route: "${routeId}" },\n  ${entriesMarker}`,
    );

  fs.writeFileSync(featuresIndex, indexSrc);

  registry.pages.push({
    id: pageId,
    entryCode: nextEntryCode,
    route: routeId,
    flow: "features",
    file: relVue,
  });
  fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2) + "\n");

  return { productId, routeId, pageId, entryCode: nextEntryCode, file: relVue };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  const [productId, name] = process.argv.slice(2);
  try {
    const res = addFeatureFlow(rootDir, productId, name);
    console.log(
      `Added flow "${res.routeId}" to "${res.productId}" (page ID ${res.pageId}, entryCode ${res.entryCode}) -> ${res.file}`,
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
