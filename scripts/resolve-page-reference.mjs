import { listProducts } from "./source-paths.mjs";
import { listProjectDirs } from "./project-utils.mjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import vue from "@vitejs/plugin-vue";

/** The projects of one product: slug, name, the pages each one added and the pages it redesigned. */
function projectsOf(rootDir, productId) {
  const out = [];
  for (const { slug, dir } of listProjectDirs(rootDir)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(path.join(dir, "project.json"), "utf8"));
      if (manifest.product !== productId) continue;
      const rel = path.relative(rootDir, dir).split(path.sep).join("/");
      out.push({
        slug,
        name: manifest.name ?? slug,
        pages: (manifest.pages ?? [])
          .filter((page) => page.kind === "new")
          .map((page) => ({ route: page.id, file: `${rel}/${page.file}` })),
        forks: Object.fromEntries(
          (manifest.pages ?? [])
            .filter((page) => page.kind === "fork")
            .map((page) => [page.id, `${rel}/${page.file}`]),
        ),
      });
    } catch {
      // A project that cannot be read matches nothing.
    }
  }
  return out;
}

export async function resolvePageRefAcrossProducts(rootDir, rawId) {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-pageref-"));
  const server = await createServer({
    root: rootDir,
    configFile: false,
    cacheDir,
    plugins: [vue()],
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: "custom",
    logLevel: "silent",
  });

  try {
    const {
      decodePageReference,
      deriveProjectId,
      deriveSourceId,
      MASTER_PROJECT_ID,
      parsePageViewContext,
      splitPageReference,
      withProjectPages,
    } = await server.ssrLoadModule("/src/platform/engine/pageReferences/model.ts");
    // SSSS-JJJJJJ-PPPP-CCCCCC[@view], or only the page part as made before source and project existed.
    const { source, project, page } = splitPageReference(rawId);
    const viewContext = parsePageViewContext(rawId);
    const matches = [];
    for (const { dir } of listProducts(rootDir)) {
      const packPath = `/${dir}/pack.ts`;
      if (!fs.existsSync(path.join(rootDir, packPath))) continue;
      const mod = await server.ssrLoadModule(packPath);
      const pack = mod.default;
      if (source && deriveSourceId(pack.id) !== source) continue;
      let branch = null;
      if (project && project !== MASTER_PROJECT_ID) {
        branch = projectsOf(rootDir, pack.id).find(
          (item) => deriveProjectId(pack.id, item.slug) === project,
        );
        if (!branch) continue;
      }
      try {
        const registeredRoutes = new Set(pack.pageReferences.registry.pages.map((p) => p.route));
        const unregisteredMaster = [
          ...(pack.rootScreens ?? []).map((r) => r.id),
          ...(pack.domains ?? []).flatMap((d) => (d.routes ?? []).map((r) => r.id)),
          ...(pack.featureRoutes ?? []).map((r) => r.id),
        ]
          .filter((r) => !registeredRoutes.has(r))
          .map((route) => ({ route, file: "(unregistered draft route)" }));
        const extraPages = [...unregisteredMaster, ...(branch?.pages ?? [])];
        const model = extraPages.length
          ? withProjectPages(pack.pageReferences, pack.id, extraPages)
          : pack.pageReferences;
        const decoded = decodePageReference(model, page);
        matches.push({
          productId: pack.id,
          productName: pack.name,
          project: project ? (branch ? `${branch.name} (${branch.slug})` : "Master") : null,
          // A page the project redesigned: its own copy is the one to work on (owner, 2026-12-11).
          projectFile: branch?.forks[decoded.page.route] ?? null,
          decoded,
          viewContext,
        });
      } catch {
        // Not in this product or invalid for this product's code tables.
      }
    }
    return matches;
  } finally {
    await server.close();
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  const rawId = process.argv[2];
  if (!rawId) {
    console.error("Usage: npm run page-ref -- <SSSS-JJJJJJ-PPPP-CCCCCC, PPPP-CCCCCC or PPPP>");
    process.exit(1);
  }
  const matches = await resolvePageRefAcrossProducts(rootDir, rawId);
  if (!matches.length) {
    console.error(`No installed product matched page reference "${rawId}".`);
    process.exit(1);
  }
  for (const m of matches) {
    console.log(`Product: ${m.productName} (${m.productId})`);
    if (m.project) console.log(`  Project: ${m.project}`);
    console.log(`  Page ID: ${m.decoded.page.id}`);
    console.log(`  Route:   ${m.decoded.page.route}`);
    console.log(`  Flow:    ${m.decoded.page.flow}`);
    if (m.projectFile) {
      console.log(`  File:    ${m.projectFile} (this project's page: change this one)`);
      console.log(`  Master:  ${m.decoded.page.file} (the original: never change it from a project)`);
    } else {
      console.log(`  File:    ${m.decoded.page.file}`);
    }
    if (m.decoded.case) {
      const c = m.decoded.case;
      console.log(
        `  Case:    preset=${c.preset} state=${c.state} journey=${c.journey} presentation=${c.presentation} origin=${c.origin === "direct" ? "direct" : c.origin.route} flag=${c.flag}`,
      );
    }
    if (m.viewContext) {
      const v = m.viewContext;
      const extras = [
        v.offline ? "offline" : "",
        v.conditions ? `conditions=${Object.entries(v.conditions).map(([k, val]) => `${k}:${val}`).join(",")}` : "",
        v.sections ? `sections=${Object.entries(v.sections).map(([k, val]) => `${k}:${val}`).join(",")}` : "",
      ].filter(Boolean);
      console.log(
        `  View:    ${v.platform} · ${v.device} · ${v.locale} · ${v.textSize} · ${v.appearance}${extras.length ? ` · ${extras.join(" · ")}` : ""}`,
      );
    }
  }
}
