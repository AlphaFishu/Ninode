import { productDir, WORK_HOMES, workHomeOf } from "./source-paths.mjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeAtomic } from "./local-write.mjs";
import { findRawColorsInScreen } from "./check-ui-boundaries.mjs";
import { checkpointDesign, projectRevision, seedDesignerNotes } from "./project-history.mjs";
import {
  computeForkDrift,
  isRealDir,
  listInstalledProducts,
  listProjectDirs,
  ProjectError,
  readBoundedRegularFile,
  realDirChain,
  resolveProjectDir,
  REV_PATTERN,
  revOf,
  rewriteImportsForMove,
  rewriteRelativeImportsForFork,
  ROUTE_PATTERN,
  sha256,
  SLUG_PATTERN,
  slugify,
  withDocumentLock,
} from "./project-utils.mjs";

function formatJson(obj) {
  return JSON.stringify(obj, null, 2) + "\n";
}

/** Import or link path from a folder to a repo target, both absolute. */
function relFrom(fromDir, target) {
  const rel = path.relative(fromDir, target).split(path.sep).join("/");
  return rel.startsWith(".") ? rel : `./${rel}`;
}

function projectAgentsBrief({ name, slug, productName, base, projectRel, docsFrom }) {
  return `# ${name}

This folder is one **Project**: a designer's branch of the ${productName} Master (base ${base}).
Coding agents working on this project follow these rules. The designer does not build in the
workbench: they ask you in chat, then open Ninode Studio to see, walk through, test and decide.

- Follow [design task intake](${docsFrom}/DESIGN_INTAKE.md) for unclear briefs, design-link-only
  requests and new projects. Tell the designer this quick check is recommended and that they can
  type \`skip\` to proceed. When flows already exist and the designer left placement open, ask where
  the new work belongs.
- Edit only files inside \`${projectRel}/\`. Never edit the Master (\`src/\`, \`samples/\`, a Source's
  own folder): it is read-only here.
- \`project.json\`: name, product, base Master version, and the list of this project's pages.
- \`setup.json\`: the test setup. The workbench saves it automatically. Keep it out of Git. Open your
  own check browser with \`?nosave\` in the address so your checks never change it.
- \`.md/designer.md\`: read it, and update it as design decisions and working preferences are learned.
  It travels with the project during upgrades.
- \`flow.json\`: the paths you built, for the designer's map. Keep it up to date as you build.
  Format: \`{ "schema": 1, "flows": [ { "id": "…", "title": "…", "screens": [ { "id": "a",
  "route": "<route>", "title": "…" } ], "links": [ { "from": "a", "to": "b" } ] } ] }\`.
  \`route\` is a Master route id or one of this project's routes.
  A flow may open the same way every time it is picked: \`"start": { "startingData": "<preset>",
  "conditions": { "<scope>": "<condition>" } }\`. Two flows that open on the same page with the
  same start look the same, so the Journey pane lists only the first: give each version its own.
- \`pages/new/<page>.vue\` gets the route \`p.${slug}.<page>\`. Add one with
  \`node scripts/project.mjs add-page ${slug} "Page name"\`.
- \`pages/forks/<routeId>.vue\` replaces that Master route while this project is active. Create one
  with \`node scripts/project.mjs fork-page ${slug} <routeId> <path of the Master page>\`. Change the
  copy; import Master models, never copy them.
- Pages receive \`{ data }\` and may use \`useStudioContext()\`; see \`docs/EXTENDING.md\`. Reuse the
  product's design system. Do not import the workbench UI (\`src/studio/ui\`).
- With the preview closed, run \`npm run project -- checkpoint ${slug}\` after editing.
- Run \`npm run check:projects\` before saying a page works, and review it in the phone.
- The designer is not technical. Inside this project, what they see on the phone is their reality. Ask them only what they can answer by looking at the phone; decide the rest yourself and say what you did in one plain line.
- When you start work here, run \`node scripts/project.mjs status ${slug}\`. If Master's page changed under a modified page, bring this project's version up to date yourself, check it on the phone, then run \`update-base\`. Only when both changed the same visible thing, show both and ask which one.
- When the designer gives you a Ref from a workbench notice ("Ref: 5e7Ws"), run \`node scripts/project.mjs ref <key>\` first: it says which project and pages it is about and what to do.
- Most of your contact with the designer is chat, so you are how they learn that their work is not in Master yet. Bring it up when they show they want this to become Master, not before: they will rarely say "merge", so listen for "make all screens like this", "this is how the app should be now", "use this everywhere". Then say, once and in plain words, that this lives in their project, that Master still has the original, that you can put it into Master and that it can be undone.
- Then ask the range before you merge, naming pages by their titles and giving your pick first: everything in the project, only some pages, or nothing yet. Merge only what they chose: \`node scripts/project.mjs merge ${slug} [routeId ...]\`. It can be undone with \`unmerge\`.
`;
}

function scaffoldNewPageVue(slug, title, { projectRel, typesFrom }) {
  const safeTitle = String(title).replace(/[<>]/g, "");
  return `<script setup lang="ts">
// Project page. Edit freely; this file belongs to ${projectRel}.
import type { BaseData, ScreenAction } from "${typesFrom}";
defineProps<{ data: BaseData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
</script>

<template>
  <section class="project-page">
    <h1>${safeTitle}</h1>
    <p>New page in this project. Replace this with your design.</p>
    <button type="button" @click="emit('action', { id: 'back' })">Back</button>
  </section>
</template>

<style scoped>
.project-page {
  display: grid;
  gap: 12px;
  /* Leave the OS status area clear. */
  padding: calc(var(--app-safe-top, 44px) + 20px) 16px 24px;
}
</style>
`;
}
const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/**
 * The reference key of a workbench notice: 5 letters and digits, the same for the same problem
 * (kind, product, project, pages). The designer gives it to an agent, who runs `ref <key>`.
 */
export function noticeRef(kind, product, slug, routeIds) {
  const subject = `${kind}|${product}|${slug}|${[...routeIds].sort().join(",")}`;
  let n = BigInt(`0x${crypto.createHash("sha256").update(subject).digest("hex")}`);
  let key = "";
  for (let i = 0; i < 5; i++) {
    key += BASE62[Number(n % 62n)];
    n /= 62n;
  }
  return key;
}

const isBehind = (d) => d.status === "changed" || d.status === "missing";

/** Ref of the "Master changed" notice over every page behind Master, or null when none is. */
function driftRefOf(slug, manifest, drift) {
  const routes = drift.filter(isBehind).map((d) => d.route);
  return routes.length ? noticeRef("master-changed", String(manifest?.product ?? ""), slug, routes) : null;
}

/** Whether a project folder is an example that ships inside a sample (samples/<id>/projects/). */
function isExampleDir(rootDir, dir) {
  const rel = path.relative(fs.realpathSync(rootDir), dir).split(path.sep);
  return rel[0] === "samples" && rel[2] === "projects";
}

/** One project as the list shows it, read from its folder. */
function projectEntry(rootDir, slug, dir) {
  try {
    const raw = readBoundedRegularFile(path.join(dir, "project.json"));
    if (!raw) return null;
    const manifest = JSON.parse(raw);
    if (manifest.schema !== 1 || manifest.id !== slug) {
      return {
        slug,
        name: manifest.name || slug,
        product: manifest.product || "unknown",
        base: manifest.base || "",
        pages: 0,
        broken: "Invalid project.json schema or mismatched id.",
      };
    }
    const pages = Array.isArray(manifest.pages) ? manifest.pages : [];
    const merges = Array.isArray(manifest.merges) ? manifest.merges : [];
    return {
      slug,
      name: String(manifest.name || slug),
      product: String(manifest.product || "blank"),
      base: String(manifest.base || ""),
      pages: pages.length,
      // Ships inside a sample: shown as an example, never renamed or archived.
      example: isExampleDir(rootDir, dir),
      // What the project changed, in the words the workbench shows (Modified, New page).
      changes: pages.map((p) => ({
        id: String(p?.id ?? ""),
        kind: p?.kind === "fork" ? "fork" : "new",
        title: typeof p?.title === "string" ? p.title : "",
      })),
      merged: merges.length
        ? { at: String(merges[merges.length - 1]?.at ?? ""), pages: merges.flatMap((m) => m?.pages ?? []) }
        : null,
      ...(manifest.archivedAt ? { archivedAt: String(manifest.archivedAt) } : {}),
    };
  } catch (error) {
    return {
      slug,
      name: slug,
      product: "unknown",
      base: "",
      pages: 0,
      broken: error instanceof Error ? error.message : "Could not read project.json.",
    };
  }
}

export function listProjects(rootDir) {
  const items = [];
  for (const { slug, dir } of listProjectDirs(rootDir)) {
    const entry = projectEntry(rootDir, slug, dir);
    if (entry) items.push(entry);
  }
  return items.sort((a, b) => a.slug.localeCompare(b.slug));
}

// --- Rename, duplicate, archive, bring back (owner, 2026-12-11) -------------------------------
// The studio's project menu copies a line for the agent; these are what the agent runs. Nothing
// is ever deleted: an archived project moves whole to the archived/ folder beside its projects/
// (workspace/profiles/<profile>/archived/<slug>/ or workspace/author-samples/<sample>/archived/) and
// comes back from there as it was. A sample's example ships with its sample: it is never renamed
// or archived, only duplicated into the designer's own projects. A rename changes the name only:
// the project's id (its folder) stays, so its page IDs and links stay valid.

/** Where archived projects of the designer wait: the archived/ folder of each product. */
function archivedDirs(rootDir) {
  const realRoot = fs.realpathSync(rootDir);
  const out = [];
  if (!isRealDir(path.join(realRoot, "workspace"))) return out;
  const products = WORK_HOMES.flatMap((work) => {
    const base = path.join(realRoot, work);
    return isRealDir(base) ? fs.readdirSync(base, { withFileTypes: true }).map((d) => ({ base, d })) : [];
  });
  for (const { base, d: product } of products) {
    const home = path.join(base, product.name, "archived");
    if (!SLUG_PATTERN.test(product.name) || !isRealDir(home)) continue;
    for (const entry of fs.readdirSync(home, { withFileTypes: true })) {
      const dir = path.join(home, entry.name);
      if (SLUG_PATTERN.test(entry.name) && isRealDir(dir)) out.push({ slug: entry.name, dir });
    }
  }
  return out;
}

export function listArchivedProjects(rootDir) {
  const items = [];
  for (const { slug, dir } of archivedDirs(rootDir)) {
    const entry = projectEntry(rootDir, slug, dir);
    if (entry) items.push(entry);
  }
  return items.sort((a, b) => String(b.archivedAt ?? "").localeCompare(String(a.archivedAt ?? "")));
}

function productNameOf(rootDir, productId) {
  return listInstalledProducts(rootDir).find((p) => p.id === productId)?.name ?? productId;
}

/** A project named by its id or by its name, as the designer says it. */
function findProject(rootDir, ref, { archived = false } = {}) {
  const wanted = String(ref ?? "").trim();
  if (!wanted) throw new ProjectError(400, "Name the project: its name or its id.");
  const items = archived ? listArchivedProjects(rootDir) : listProjects(rootDir);
  const bySlug = items.find((item) => item.slug === wanted);
  if (bySlug) return bySlug;
  const byName = items.filter((item) => item.name.trim().toLowerCase() === wanted.toLowerCase());
  if (byName.length === 1) return byName[0];
  if (byName.length > 1) {
    throw new ProjectError(
      409,
      `More than one project is called "${wanted}": ${byName.map((p) => `${p.slug} (${p.product})`).join(", ")}. Use its id.`,
    );
  }
  throw new ProjectError(
    404,
    archived ? `No archived project is called "${wanted}".` : `No project is called "${wanted}".`,
  );
}

function assertNotExample(rootDir, entry, action) {
  if (!entry.example) return;
  throw new ProjectError(
    403,
    `"${entry.name}" is an example that comes with the ${productNameOf(rootDir, entry.product)} sample, so it can't be ${action}. Duplicate it to make a copy of your own.`,
  );
}

function cleanName(input) {
  const name = String(input ?? "").trim();
  if (!name || name.length > 80) throw new ProjectError(400, "A project name is 1 to 80 characters.");
  return name;
}

function updateManifest(dir, change) {
  const file = path.join(dir, "project.json");
  return withDocumentLock(path.join(dir, ".project.json.lock"), () => {
    const raw = readBoundedRegularFile(file);
    if (!raw) throw new ProjectError(404, "project.json is missing.");
    const manifest = JSON.parse(raw);
    change(manifest);
    writeAtomic(file, formatJson(manifest));
    return manifest;
  });
}

/** The project's code files, so their imports can follow a move or a copy. */
function codeFilesOf(dir) {
  const out = [];
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === ".git" || entry.name === "node_modules" || entry.isSymbolicLink()) continue;
      const abs = path.join(current, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (/\.(vue|ts|js|mjs)$/.test(entry.name)) out.push(abs);
    }
  };
  walk(dir);
  return out;
}

/** After a folder moved or was copied from oldDir to newDir: point outside imports again. */
export function followImports(newDir, oldDir) {
  for (const file of codeFilesOf(newDir)) {
    const rel = path.relative(newDir, file);
    const source = fs.readFileSync(file, "utf8");
    const next = rewriteImportsForMove(source, path.join(oldDir, rel), file, oldDir);
    if (next !== source) writeAtomic(file, next);
  }
}

export function renameProjectTo(rootDir, ref, nextName) {
  const entry = findProject(rootDir, ref);
  assertNotExample(rootDir, entry, "renamed");
  const name = cleanName(nextName);
  const clash = listProjects(rootDir).find(
    (p) => p.slug !== entry.slug && p.product === entry.product && p.name.toLowerCase() === name.toLowerCase(),
  );
  if (clash) throw new ProjectError(409, `There is already a project called "${clash.name}".`);
  const dir = resolveProjectDir(rootDir, entry.slug, { mustExist: true });
  updateManifest(dir, (manifest) => {
    manifest.name = name;
  });
  return { slug: entry.slug, from: entry.name, name };
}

export function archiveProject(rootDir, ref) {
  const entry = findProject(rootDir, ref);
  assertNotExample(rootDir, entry, "archived");
  const from = resolveProjectDir(rootDir, entry.slug, { mustExist: true });
  const realRoot = fs.realpathSync(rootDir);
  const home = realDirChain(realRoot, [...workHomeOf(realRoot, entry.product).split("/"), "archived"], {
    create: true,
  });
  const to = path.join(home, entry.slug);
  if (fs.existsSync(to)) {
    throw new ProjectError(409, `An archived project with the id "${entry.slug}" is already kept.`);
  }
  fs.renameSync(from, to);
  followImports(to, from);
  updateManifest(to, (manifest) => {
    manifest.archivedAt = new Date().toISOString();
  });
  return {
    slug: entry.slug,
    name: entry.name,
    kept: path.relative(fs.realpathSync(rootDir), to).split(path.sep).join("/"),
  };
}

export function restoreProject(rootDir, ref) {
  const entry = findProject(rootDir, ref, { archived: true });
  const from = archivedDirs(rootDir).find((item) => item.slug === entry.slug).dir;
  if (listProjectDirs(rootDir).some((item) => item.slug === entry.slug)) {
    throw new ProjectError(409, `A project with the id "${entry.slug}" is already in the list.`);
  }
  const to = resolveProjectDir(rootDir, entry.slug, {
    mustExist: false,
    createRoot: true,
    product: entry.product,
  });
  fs.renameSync(from, to);
  followImports(to, from);
  updateManifest(to, (manifest) => {
    delete manifest.archivedAt;
  });
  return { slug: entry.slug, name: entry.name };
}

/** A copy of a project to try another direction from it; a sample's example lands in the workspace. */
export function duplicateProject(rootDir, ref, nextName) {
  const entry = findProject(rootDir, ref);
  if (entry.broken) throw new ProjectError(400, `"${entry.name}" can't be read, so it can't be copied.`);
  const name = nextName ? cleanName(nextName) : `${entry.name} copy`;
  const taken = new Set([...listProjectDirs(rootDir), ...archivedDirs(rootDir)].map((p) => p.slug));
  const stem = slugify(name) || "project";
  let slug = stem;
  for (let n = 2; taken.has(slug); n++) slug = `${stem.slice(0, 55)}-${n}`;
  if (!SLUG_PATTERN.test(slug)) throw new ProjectError(400, `Could not form a valid id from "${name}".`);

  const from = resolveProjectDir(rootDir, entry.slug, { mustExist: true });
  const to = resolveProjectDir(rootDir, slug, { mustExist: false, createRoot: true, product: entry.product });
  fs.cpSync(from, to, {
    recursive: true,
    errorOnExist: true,
    // The copy starts its own history; locks, and the Master pages kept to undo a merge, belong
    // to the original.
    filter: (src) => {
      const base = path.basename(src);
      return base !== ".git" && !base.endsWith(".lock") && src !== path.join(from, "merged");
    },
  });
  try {
    followImports(to, from);
    // A project's own pages carry its id in their route (p.<id>.<page>): the copy's carry its own.
    const oldRoute = `p.${entry.slug}.`;
    const newRoute = `p.${slug}.`;
    const walk = (dir) => {
      for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, item.name);
        if (item.isDirectory()) walk(abs);
        else if (/\.(json|vue|ts|js|mjs|md)$/.test(item.name)) {
          const text = fs.readFileSync(abs, "utf8");
          if (text.includes(oldRoute)) writeAtomic(abs, text.split(oldRoute).join(newRoute));
        }
      }
    };
    walk(to);
    const manifest = updateManifest(to, (m) => {
      m.id = slug;
      m.name = name;
      m.createdAt = new Date().toISOString();
      m.copiedFrom = { id: entry.slug, name: entry.name };
      // What the original put into Master stays the original's.
      delete m.merges;
      delete m.archivedAt;
    });
    const product = listInstalledProducts(rootDir).find((p) => p.id === entry.product);
    writeAtomic(
      path.join(to, "AGENTS.md"),
      projectAgentsBrief({
        name,
        slug,
        productName: product?.name ?? entry.product,
        base: manifest.base,
        projectRel: path.relative(fs.realpathSync(rootDir), to).split(path.sep).join("/"),
        docsFrom: relFrom(to, path.join(fs.realpathSync(rootDir), "docs")),
      }),
    );
    seedDesignerNotes(to);
    const gitRevision = checkpointDesign(to);
    return { slug, name, from: entry.name, example: Boolean(entry.example), gitRevision };
  } catch (error) {
    fs.rmSync(to, { recursive: true, force: true });
    throw error;
  }
}

export function readProjectDocument(rootDir, slug) {
  const dir = resolveProjectDir(rootDir, slug, { mustExist: true });
  const projectRaw = readBoundedRegularFile(path.join(dir, "project.json"));
  if (!projectRaw) throw new ProjectError(404, `Project "${slug}" is missing project.json.`);
  const project = JSON.parse(projectRaw);
  const drift = computeForkDrift(rootDir, project);
  const setupRaw = readBoundedRegularFile(path.join(dir, "setup.json"));
  const flowRaw = readBoundedRegularFile(path.join(dir, "flow.json"));

  return {
    slug,
    project,
    setup: setupRaw ? JSON.parse(setupRaw) : null,
    flow: flowRaw ? JSON.parse(flowRaw) : { schema: 1, flows: [] },
    revs: {
      project: revOf(projectRaw),
      setup: revOf(setupRaw),
      flow: revOf(flowRaw),
    },
    gitRevision: projectRevision(dir),
    drift,
    driftRef: driftRefOf(slug, project, drift),
  };
}

export function createProject(rootDir, displayName, options = {}) {
  const name = String(displayName || "").trim();
  if (!name) throw new ProjectError(400, "Project name is required.");
  const slug = options.slug ? String(options.slug) : slugify(name);
  if (!SLUG_PATTERN.test(slug)) {
    throw new ProjectError(400, `Could not form a valid slug from "${name}".`);
  }

  const installed = listInstalledProducts(rootDir);
  if (!installed.length) {
    throw new ProjectError(400, "No products are installed.");
  }
  const realProducts = installed.filter((p) => p.id !== "blank");
  let product;
  if (options.product) {
    product = installed.find((p) => p.id === options.product);
    if (!product) throw new ProjectError(400, `Unknown product "${options.product}".`);
  } else if (realProducts.length === 1) {
    product = realProducts[0];
  } else if (installed.length === 1) {
    product = installed[0];
  } else {
    throw new ProjectError(
      400,
      `Multiple products installed (${installed.map((p) => p.id).join(", ")}); specify --product <id>.`,
    );
  }

  const targetDir = resolveProjectDir(rootDir, slug, {
    mustExist: false,
    createRoot: true,
    product: product.id,
    example: Boolean(options.example),
  });
  if (fs.existsSync(targetDir)) {
    throw new ProjectError(409, `Project "${slug}" already exists.`);
  }

  fs.mkdirSync(targetDir);
  try {
    for (const sub of ["pages/new", "pages/forks", "assets"]) {
      fs.mkdirSync(path.join(targetDir, sub), { recursive: true });
      fs.writeFileSync(path.join(targetDir, sub, ".gitkeep"), "", { flag: "wx" });
    }
    const base = `${product.id}@${product.version}`;
    const manifest = {
      schema: 1,
      id: slug,
      name,
      product: product.id,
      base,
      createdAt: new Date().toISOString(),
      pages: [],
    };
    fs.writeFileSync(path.join(targetDir, "project.json"), formatJson(manifest), { flag: "wx" });
    fs.writeFileSync(
      path.join(targetDir, "flow.json"),
      formatJson({ schema: 1, flows: [] }),
      { flag: "wx" },
    );
    fs.writeFileSync(
      path.join(targetDir, "AGENTS.md"),
      projectAgentsBrief({
        name,
        slug,
        productName: product.name,
        base,
        projectRel: path.relative(fs.realpathSync(rootDir), targetDir).split(path.sep).join("/"),
        docsFrom: relFrom(targetDir, path.join(fs.realpathSync(rootDir), "docs")),
      }),
      { flag: "wx" },
    );
    seedDesignerNotes(targetDir);
    const gitRevision = checkpointDesign(targetDir);
    return { slug, dir: targetDir, project: manifest, gitRevision };
  } catch (error) {
    fs.rmSync(targetDir, { recursive: true, force: true });
    throw error;
  }
}

export function addProjectPage(rootDir, slug, pageTitle, options = {}) {
  const title = String(pageTitle || "").trim();
  if (!title) throw new ProjectError(400, "Page name is required.");
  const pageSlug = options.pageSlug ? String(options.pageSlug) : slugify(title, 50);
  if (!ROUTE_PATTERN.test(pageSlug)) {
    throw new ProjectError(400, `Could not form a valid page slug from "${title}".`);
  }

  const dir = resolveProjectDir(rootDir, slug, { mustExist: true });
  const routeId = `p.${slug}.${pageSlug}`;
  const relFile = `pages/new/${pageSlug}.vue`;
  const absFile = path.join(dir, relFile);

  fs.mkdirSync(path.dirname(absFile), { recursive: true });
  // Exclusive creation: never overwrite an existing page.
  try {
    const realRoot = fs.realpathSync(rootDir);
    fs.writeFileSync(
      absFile,
      scaffoldNewPageVue(slug, title, {
        projectRel: path.relative(realRoot, dir).split(path.sep).join("/"),
        typesFrom: relFrom(path.dirname(absFile), path.join(realRoot, "src/platform/app/types")),
      }),
      { flag: "wx" },
    );
  } catch (error) {
    if (error.code === "EEXIST") {
      throw new ProjectError(409, `Page "${relFile}" already exists in project "${slug}".`);
    }
    throw error;
  }

  try {
    const manifestPath = path.join(dir, "project.json");
    const flowPath = path.join(dir, "flow.json");
    let updatedManifest;

    withDocumentLock(path.join(dir, ".project.json.lock"), () => {
      const raw = readBoundedRegularFile(manifestPath);
      if (!raw) throw new ProjectError(404, "project.json is missing.");
      const manifest = JSON.parse(raw);
      if (manifest.pages.some((p) => p.id === routeId)) {
        throw new ProjectError(409, `Route "${routeId}" is already registered in project.json.`);
      }
      manifest.pages.push({
        id: routeId,
        kind: "new",
        title,
        file: relFile,
      });
      writeAtomic(manifestPath, formatJson(manifest));
      updatedManifest = manifest;
    });

    // Seed the first flow when flow.json has no flows yet so the designer can open it immediately.
    withDocumentLock(path.join(dir, ".flow.json.lock"), () => {
      const rawFlow = readBoundedRegularFile(flowPath);
      const flowDoc = rawFlow ? JSON.parse(rawFlow) : { schema: 1, flows: [] };
      if (!Array.isArray(flowDoc.flows) || flowDoc.flows.length === 0) {
        flowDoc.schema = 1;
        flowDoc.flows = [
          {
            id: "main",
            title: updatedManifest.name || slug,
            screens: [{ id: pageSlug, route: routeId, title }],
            links: [],
          },
        ];
        writeAtomic(flowPath, formatJson(flowDoc));
      }
    });

    const gitRevision = checkpointDesign(dir);
    return { slug, routeId, file: relFile, project: updatedManifest, gitRevision };
  } catch (error) {
    // Roll back written .vue file so project.json and files never disagree.
    fs.rmSync(absFile, { force: true });
    throw error;
  }
}

export function forkMasterPage(rootDir, slug, routeId, sourceRelPath) {
  if (!ROUTE_PATTERN.test(routeId)) {
    throw new ProjectError(400, `Invalid route id "${routeId}".`);
  }
  const dir = resolveProjectDir(rootDir, slug, { mustExist: true });
  const manifestPath = path.join(dir, "project.json");
  const rawManifest = readBoundedRegularFile(manifestPath);
  if (!rawManifest) throw new ProjectError(404, "project.json is missing.");
  const manifest = JSON.parse(rawManifest);

  const realRoot = fs.realpathSync(rootDir);
  const masterDir = productDir(rootDir, manifest.product) ?? `src/products/${manifest.product}`;
  const expectedPrefix = path.join(realRoot, masterDir, "pages") + path.sep;
  const sourceAbs = path.resolve(realRoot, sourceRelPath);
  if (!sourceAbs.startsWith(expectedPrefix) || !sourceAbs.endsWith(".vue")) {
    throw new ProjectError(
      400,
      `Only a real .vue file under ${masterDir}/pages/ can be forked.`,
    );
  }
  const sourceStat = fs.lstatSync(sourceAbs, { throwIfNoEntry: false });
  if (!sourceStat || !sourceStat.isFile() || sourceStat.isSymbolicLink() || sourceStat.nlink !== 1) {
    throw new ProjectError(403, "Fork source must be a real, unlinked Master .vue file.");
  }
  if (fs.realpathSync(sourceAbs) !== sourceAbs) {
    throw new ProjectError(403, "Fork source path cannot traverse a symbolic link.");
  }

  const originalContent = readBoundedRegularFile(sourceAbs);
  if (originalContent === null) {
    throw new ProjectError(404, `Source file does not exist: ${sourceRelPath}`);
  }

  const relForkFile = `pages/forks/${routeId}.vue`;
  const forkAbs = path.join(dir, relForkFile);
  const rewritten = rewriteRelativeImportsForFork(originalContent, sourceAbs, forkAbs);
  const normalizedSourceRel = path.relative(realRoot, sourceAbs).split(path.sep).join("/");
  const sourceHash = sha256(originalContent);
  const masterVersion = String(manifest.base || "").split("@")[1] || "0.1.0";

  const banner = `<!-- Forked from ${normalizedSourceRel} (Master ${masterVersion}). Replaces route "${routeId}" only while project "${slug}" is active. Import Master models; never copy them. -->\n`;

  fs.mkdirSync(path.dirname(forkAbs), { recursive: true });
  try {
    fs.writeFileSync(forkAbs, banner + rewritten, { flag: "wx" });
  } catch (error) {
    if (error.code === "EEXIST") {
      throw new ProjectError(409, `Fork "${relForkFile}" already exists in project "${slug}".`);
    }
    throw error;
  }

  try {
    let updatedManifest;
    withDocumentLock(path.join(dir, ".project.json.lock"), () => {
      const latestRaw = readBoundedRegularFile(manifestPath);
      const latest = JSON.parse(latestRaw);
      if (latest.pages.some((p) => p.kind === "fork" && p.id === routeId)) {
        throw new ProjectError(409, `Route "${routeId}" is already forked in project.json.`);
      }
      latest.pages.push({
        id: routeId,
        kind: "fork",
        file: relForkFile,
        forkedFrom: {
          file: normalizedSourceRel,
          masterVersion,
          sha256: sourceHash,
        },
      });
      writeAtomic(manifestPath, formatJson(latest));
      updatedManifest = latest;
    });
    const gitRevision = checkpointDesign(dir);
    return { slug, routeId, file: relForkFile, project: updatedManifest, gitRevision };
  } catch (error) {
    fs.rmSync(forkAbs, { force: true });
    throw error;
  }
}

export function checkpointProject(rootDir, slug) {
  const dir = resolveProjectDir(rootDir, slug, { mustExist: true });
  const rev = checkpointDesign(dir);
  return { slug, gitRevision: rev };
}

// --- Merge into Master -------------------------------------------------------

const FORK_BANNER = "<!-- Forked from";
const RESTORE_ID_PATTERN = /^\d{8}T\d{6}Z(?:-\d+)?$/;

function readManifest(dir) {
  const raw = readBoundedRegularFile(path.join(dir, "project.json"));
  if (!raw) throw new ProjectError(404, "project.json is missing.");
  const manifest = JSON.parse(raw);
  if (!Array.isArray(manifest.pages)) manifest.pages = [];
  return manifest;
}

function baseVersion(manifest) {
  return String(manifest.base || "").split("@")[1] || "0.1.0";
}

/** The Master file a fork replaces, refused unless it is a .vue under the product's pages folder. */
function masterFileOf(rootDir, manifest, page) {
  const realRoot = fs.realpathSync(rootDir);
  const masterDir = productDir(rootDir, manifest.product) ?? `src/products/${manifest.product}`;
  const prefix = path.join(realRoot, masterDir, "pages") + path.sep;
  const abs = path.resolve(realRoot, String(page.forkedFrom?.file || ""));
  if (!abs.startsWith(prefix) || !abs.endsWith(".vue")) {
    throw new ProjectError(403, `Page "${page.id}" points outside ${masterDir}/pages/.`);
  }
  return { abs, rel: path.relative(realRoot, abs).split(path.sep).join("/") };
}

/** The project's own fork file, refused unless it sits in pages/forks/. */
function forkFileOf(dir, relFile) {
  const abs = path.resolve(dir, String(relFile || ""));
  if (!abs.startsWith(path.join(dir, "pages", "forks") + path.sep) || !abs.endsWith(".vue")) {
    throw new ProjectError(403, `Fork file "${relFile}" is outside pages/forks/.`);
  }
  return abs;
}

/** writeAtomic, keeping the replaced file's permissions (writeAtomic creates files as 0600). */
function replaceFile(abs, text) {
  const mode = fs.statSync(abs, { throwIfNoEntry: false })?.mode;
  writeAtomic(abs, text);
  if (mode !== undefined) fs.chmodSync(abs, mode & 0o777);
}

/**
 * Write every { abs, text } or none: if one write fails, every file already written gets its
 * `undo` text back, then the error is rethrown. Returns an undo for use by a later failing step.
 */
function writeAllOrNothing(writes) {
  const done = [];
  const undo = () => {
    for (const w of done.reverse()) replaceFile(w.abs, w.undo);
  };
  try {
    for (const w of writes) {
      replaceFile(w.abs, w.text);
      done.push(w);
    }
  } catch (error) {
    undo();
    throw error;
  }
  return undo;
}

function utcStamp(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function stripForkBanner(source) {
  if (!source.startsWith(FORK_BANNER)) return source;
  const end = source.indexOf("\n");
  return end === -1 ? "" : source.slice(end + 1);
}

/**
 * Merge the project's redesigned pages into Master: all of them, or only the forks named in
 * `pages`. A ranged merge leaves the project's new pages and its other forks where they are.
 */
/** Remove one restore point, and the "merged" folder itself once it holds none. */
function removeRestorePoint(restoreDir) {
  fs.rmSync(restoreDir, { recursive: true, force: true });
  const mergedRoot = path.dirname(restoreDir);
  if (fs.existsSync(mergedRoot) && !fs.readdirSync(mergedRoot).length) fs.rmdirSync(mergedRoot);
}

export function mergeProject(rootDir, slug, { pages: only } = {}) {
  const dir = resolveProjectDir(rootDir, slug, { mustExist: true });
  const manifestPath = path.join(dir, "project.json");
  const ranged = Array.isArray(only) && only.length > 0;

  const result = withDocumentLock(path.join(dir, ".project.json.lock"), () => {
    const manifest = readManifest(dir);
    const allForks = manifest.pages.filter((p) => p?.kind === "fork");
    let forks = allForks;
    if (ranged) {
      const named = [...new Set(only.map(String))];
      const unknown = named.filter((id) => !allForks.some((p) => p.id === id));
      if (unknown.length) {
        throw new ProjectError(
          404,
          `Project "${slug}" has no modified Master page ${unknown.map((id) => `"${id}"`).join(", ")}.`,
        );
      }
      forks = allForks.filter((p) => named.includes(p.id));
    } else {
      const newPages = manifest.pages.filter((p) => p?.kind === "new");
      if (newPages.length) {
        throw new ProjectError(
          409,
          `Project "${slug}" adds pages Master does not have yet: ${newPages.map((p) => p.id).join(", ")}. Place each one in the product first (its file under the product's pages folder, a route in the product's pack, a page ID in its registry) and take it out of the project, then merge.`,
        );
      }
    }
    if (!forks.length) {
      throw new ProjectError(409, `Nothing to merge: project "${slug}" changes no Master page.`);
    }
    const drifted = computeForkDrift(rootDir, { pages: forks }).filter(
      (d) => d.status !== "unchanged",
    );
    if (drifted.length) {
      throw new ProjectError(
        409,
        drifted
          .map(
            (d) =>
              `Master's page for "${d.route}" (${d.sourceFile}) changed after this project started. Bring the project's version up to date with it, run "update-base ${slug} ${d.route}", then merge.`,
          )
          .join("\n"),
      );
    }

    // Prepare everything in memory first: any refusal here writes nothing.
    const plan = forks.map((page) => {
      if (!ROUTE_PATTERN.test(page.id)) throw new ProjectError(400, `Invalid route id "${page.id}".`);
      const master = masterFileOf(rootDir, manifest, page);
      const forkAbs = forkFileOf(dir, page.file);
      const before = readBoundedRegularFile(master.abs);
      const fork = readBoundedRegularFile(forkAbs);
      if (before === null) throw new ProjectError(409, `Master's page ${master.rel} is missing.`);
      if (fork === null) throw new ProjectError(404, `Fork file ${page.file} is missing.`);
      const merged = rewriteRelativeImportsForFork(stripForkBanner(fork), forkAbs, master.abs);
      return { route: page.id, master, forkAbs, forkRel: page.file, before, fork, merged };
    });

    // Master screens use design-system colour names only (owner, 2026-12-07). Check every page
    // before creating a restore point or touching Master, so a refusal writes nothing.
    const rawColorHits = [];
    for (const p of plan) {
      for (const hit of findRawColorsInScreen(p.merged, p.forkRel)) {
        rawColorHits.push(
          `Page "${p.route}" (${p.forkRel}) uses raw colour "${hit.prop}: ${hit.value}". Give that colour a design-system name in foundations.json first, then merge into Master.`,
        );
      }
    }
    if (rawColorHits.length) {
      throw new ProjectError(400, rawColorHits.join("\n"));
    }

    // Restore point, inside the project, before Master is touched.
    const mergedRoot = path.join(dir, "merged");
    fs.mkdirSync(mergedRoot, { recursive: true });
    const stamp = utcStamp(new Date());
    let id = stamp;
    for (let n = 2; fs.existsSync(path.join(mergedRoot, id)); n++) id = `${stamp}-${n}`;
    const restoreDir = path.join(mergedRoot, id);
    fs.mkdirSync(restoreDir);
    const at = new Date().toISOString();
    let undoMaster = null;
    try {
      fs.mkdirSync(path.join(restoreDir, "before"));
      fs.mkdirSync(path.join(restoreDir, "fork"));
      for (const p of plan) {
        // Saved as .vue.txt so type checking and lint never pick up these out-of-place copies.
        fs.writeFileSync(path.join(restoreDir, "before", `${p.route}.vue.txt`), p.before, { flag: "wx" });
        fs.writeFileSync(path.join(restoreDir, "fork", `${p.route}.vue.txt`), p.fork, { flag: "wx" });
      }
      const restore = {
        schema: 1,
        id,
        at,
        pages: plan.map((p) => ({
          route: p.route,
          masterFile: p.master.rel,
          forkFile: p.forkRel,
          mergedSha256: sha256(p.merged),
        })),
      };
      fs.writeFileSync(path.join(restoreDir, "restore.json"), formatJson(restore), { flag: "wx" });

      // Master: every page or none.
      undoMaster = writeAllOrNothing(
        plan.map((p) => ({ abs: p.master.abs, text: p.merged, undo: p.before })),
      );

      const routes = plan.map((p) => p.route);
      manifest.pages = manifest.pages.filter((p) => !(p?.kind === "fork" && routes.includes(p.id)));
      manifest.merges = [...(Array.isArray(manifest.merges) ? manifest.merges : []), { id, at, pages: routes }];
      writeAtomic(manifestPath, formatJson(manifest));
    } catch (error) {
      if (undoMaster) undoMaster();
      removeRestorePoint(restoreDir);
      throw error;
    }
    // The fork files are kept in the restore point.
    for (const p of plan) fs.rmSync(p.forkAbs, { force: true });
    return {
      slug,
      merged: plan.map((p) => p.route),
      restoreId: id,
      remaining: manifest.pages.map((p) => p.id),
    };
  });

  checkpointDesign(dir);
  return result;
}

export function unmergeProject(rootDir, slug) {
  const dir = resolveProjectDir(rootDir, slug, { mustExist: true });
  const manifestPath = path.join(dir, "project.json");

  const result = withDocumentLock(path.join(dir, ".project.json.lock"), () => {
    const manifest = readManifest(dir);
    const merges = Array.isArray(manifest.merges) ? manifest.merges : [];
    const last = merges[merges.length - 1];
    if (!last) throw new ProjectError(409, `Project "${slug}" has no merge to undo.`);
    if (!RESTORE_ID_PATTERN.test(String(last.id))) {
      throw new ProjectError(400, `Invalid restore point "${last.id}".`);
    }
    const restoreDir = path.join(dir, "merged", last.id);
    const restoreRaw = readBoundedRegularFile(path.join(restoreDir, "restore.json"));
    if (!restoreRaw) {
      throw new ProjectError(404, `The restore point of the last merge (merged/${last.id}) is missing.`);
    }
    const restore = JSON.parse(restoreRaw);

    const plan = restore.pages.map((entry) => {
      if (!ROUTE_PATTERN.test(entry.route)) throw new ProjectError(400, `Invalid route id "${entry.route}".`);
      const master = masterFileOf(rootDir, manifest, { id: entry.route, forkedFrom: { file: entry.masterFile } });
      const forkAbs = forkFileOf(dir, entry.forkFile);
      const current = readBoundedRegularFile(master.abs);
      const before = readBoundedRegularFile(path.join(restoreDir, "before", `${entry.route}.vue.txt`));
      const fork = readBoundedRegularFile(path.join(restoreDir, "fork", `${entry.route}.vue.txt`));
      if (before === null || fork === null) {
        throw new ProjectError(404, `The restore point of the last merge is missing "${entry.route}".`);
      }
      return { route: entry.route, master, forkAbs, forkRel: entry.forkFile, current, before, fork, mergedSha256: entry.mergedSha256 };
    });

    const changed = plan.filter((p) => p.current === null || sha256(p.current) !== p.mergedSha256);
    if (changed.length) {
      throw new ProjectError(
        409,
        changed
          .map((p) => `Master's page for "${p.route}" changed after the merge, so it cannot be put back automatically.`)
          .join("\n"),
      );
    }
    const taken = plan.filter(
      (p) => fs.existsSync(p.forkAbs) || manifest.pages.some((page) => page?.id === p.route),
    );
    if (taken.length) {
      throw new ProjectError(
        409,
        taken
          .map((p) => `Project "${slug}" already has its own page for "${p.route}" again, so the merge cannot be undone automatically.`)
          .join("\n"),
      );
    }

    const undoMaster = writeAllOrNothing(
      plan.map((p) => ({ abs: p.master.abs, text: p.before, undo: p.current })),
    );
    const writtenForks = [];
    try {
      for (const p of plan) {
        fs.mkdirSync(path.dirname(p.forkAbs), { recursive: true });
        fs.writeFileSync(p.forkAbs, p.fork, { flag: "wx" });
        writtenForks.push(p.forkAbs);
      }
      const masterVersion = baseVersion(manifest);
      for (const p of plan) {
        manifest.pages.push({
          id: p.route,
          kind: "fork",
          file: p.forkRel,
          forkedFrom: { file: p.master.rel, masterVersion, sha256: sha256(p.before) },
        });
      }
      manifest.merges = merges.slice(0, -1);
      if (!manifest.merges.length) delete manifest.merges;
      writeAtomic(manifestPath, formatJson(manifest));
    } catch (error) {
      for (const file of writtenForks) fs.rmSync(file, { force: true });
      undoMaster();
      throw error;
    }
    removeRestorePoint(restoreDir);
    return { slug, restored: plan.map((p) => p.route) };
  });

  checkpointDesign(dir);
  return result;
}

export function updateForkBase(rootDir, slug, routeId) {
  const dir = resolveProjectDir(rootDir, slug, { mustExist: true });
  const result = withDocumentLock(path.join(dir, ".project.json.lock"), () => {
    const manifest = readManifest(dir);
    const page = manifest.pages.find((p) => p?.id === routeId);
    if (!page || page.kind !== "fork" || !page.forkedFrom?.file) {
      throw new ProjectError(404, `Project "${slug}" has no modified Master page "${routeId}".`);
    }
    const master = masterFileOf(rootDir, manifest, page);
    const content = readBoundedRegularFile(master.abs);
    if (content === null) {
      throw new ProjectError(409, `Master's page for "${routeId}" (${master.rel}) is missing.`);
    }
    const hash = sha256(content);
    page.forkedFrom.sha256 = hash;
    page.forkedFrom.masterVersion = baseVersion(manifest);
    writeAtomic(path.join(dir, "project.json"), formatJson(manifest));
    return { slug, routeId, sha256: hash };
  });
  checkpointDesign(dir);
  return result;
}

const MASTER_STATE = { unchanged: "same", changed: "changed", missing: "missing" };

export function projectStatus(rootDir, slug) {
  const dir = resolveProjectDir(rootDir, slug, { mustExist: true });
  const manifest = readManifest(dir);
  const driftList = computeForkDrift(rootDir, manifest);
  const drift = new Map(driftList.map((d) => [d.route, d.status]));
  return {
    slug,
    ref: driftRefOf(slug, manifest, driftList),
    name: String(manifest.name || slug),
    product: String(manifest.product || ""),
    pages: manifest.pages.map((p) => {
      const line = { id: p.id, kind: p.kind, file: p.file };
      if (p.kind === "fork") {
        line.master = MASTER_STATE[drift.get(p.id)] ?? "missing";
        line.masterFile = p.forkedFrom?.file;
      }
      return line;
    }),
    merges: Array.isArray(manifest.merges) ? manifest.merges.length : 0,
  };
}

const STATUS_WORDS = {
  same: "Master's page is the same as when this project started",
  changed: "Master's page changed after this project started: bring it up to date",
  missing: "Master's page is gone: it was moved or removed after this project started",
};

/** The status as plain lines, for the CLI. */
export function formatProjectStatus(status) {
  const lines = status.pages.length
    ? status.pages.map((p) =>
        p.kind === "fork" ? `${p.id}  modified  ${STATUS_WORDS[p.master]}` : `${p.id}  ${p.kind}`,
      )
    : [status.merges ? "Everything this project changed is in Master now." : "This project changes nothing yet."];
  if (status.merges) lines.push(`Merged before: ${status.merges} time(s)`);
  if (status.ref) lines.push(`Ref: ${status.ref}`);
  return lines.join("\n");
}

/** Every open notice with this key, across all projects: what it is about and what to do. */
export function findNoticeRef(rootDir, key) {
  const found = [];
  for (const item of listProjects(rootDir)) {
    if (item.broken) continue;
    const dir = resolveProjectDir(rootDir, item.slug, { mustExist: true });
    const manifest = readManifest(dir);
    const drift = computeForkDrift(rootDir, manifest);
    if (driftRefOf(item.slug, manifest, drift) !== key) continue;
    found.push({
      kind: "master-changed",
      slug: item.slug,
      name: item.name,
      projectDir: path.relative(fs.realpathSync(rootDir), dir).split(path.sep).join("/"),
      pages: drift.filter(isBehind).map((d) => ({
        route: d.route,
        status: d.status,
        masterFile: d.sourceFile,
        projectFile: d.file,
      })),
    });
  }
  return found;
}

/** A found notice as plain lines, for the CLI. */
export function formatNoticeRef(notice) {
  const lines = [`Project: ${notice.name} (${notice.slug})`];
  for (const p of notice.pages) {
    lines.push(`Page ${p.route}:`);
    lines.push(`  Master's file:  ${p.masterFile}${p.status === "missing" ? " (gone: moved or removed)" : ""}`);
    lines.push(`  Project's file: ${notice.projectDir}/${p.projectFile}`);
  }
  lines.push("What it means: Master's page changed after this project's copy was made.");
  const route = notice.pages.length === 1 ? notice.pages[0].route : "<routeId>";
  lines.push(
    `What to do: Compare the two files. If the project's page already has Master's change, run \`node scripts/project.mjs update-base ${notice.slug} ${route}\`. If not, carry Master's change into the project's page, look at it on the phone, then run update-base.`,
  );
  return lines.join("\n");
}

function assertEnvelope(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ProjectError(400, "Request body must be an object.");
  }
  const keys = Object.keys(body);
  if (keys.length !== 2 || !("value" in body) || !("baseRev" in body)) {
    throw new ProjectError(400, "Request body must contain exactly { value, baseRev }.");
  }
  if (body.baseRev !== null && (typeof body.baseRev !== "string" || !REV_PATTERN.test(body.baseRev))) {
    throw new ProjectError(400, "baseRev must be null or 16 lowercase hex characters.");
  }
  return { value: body.value, baseRev: body.baseRev };
}

const SETUP_KEYS = ["schema", "startRoute", "startingData", "featureEnabled", "data", "conditions"];

export function validateSetupPayload(value, options = {}) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ProjectError(400, "Setup must be an object.");
  }
  const keys = Object.keys(value);
  for (const key of keys) {
    if (!SETUP_KEYS.includes(key)) throw new ProjectError(400, `Unexpected setup key: ${key}`);
  }
  for (const key of SETUP_KEYS) {
    if (!(key in value)) throw new ProjectError(400, `Missing setup key: ${key}`);
  }
  if (value.schema !== 1) throw new ProjectError(400, "Setup schema must be 1.");
  if (typeof value.startRoute !== "string" || !value.startRoute) {
    throw new ProjectError(400, "startRoute must be a non-empty string.");
  }
  if (options.validRoutes && !options.validRoutes.has(value.startRoute)) {
    throw new ProjectError(400, `Unknown startRoute: ${value.startRoute}`);
  }
  if (typeof value.startingData !== "string" || !value.startingData) {
    throw new ProjectError(400, "startingData must be a non-empty string.");
  }
  if (options.validPresets && !options.validPresets.has(value.startingData)) {
    throw new ProjectError(400, `Unknown startingData preset: ${value.startingData}`);
  }
  if (typeof value.featureEnabled !== "boolean") {
    throw new ProjectError(400, "featureEnabled must be a boolean.");
  }
  if (!value.data || typeof value.data !== "object" || Array.isArray(value.data)) {
    throw new ProjectError(400, "data must be an object.");
  }
  if (options.validateData) {
    const check = options.validateData(value.data);
    if (check.error) throw new ProjectError(400, check.error);
  }
  if (!value.conditions || typeof value.conditions !== "object" || Array.isArray(value.conditions)) {
    throw new ProjectError(400, "conditions must be an object.");
  }
  const condKeys = Object.keys(value.conditions);
  for (const k of condKeys) {
    if (!["journeys", "pages", "sections"].includes(k)) {
      throw new ProjectError(400, `Unexpected conditions key: ${k}`);
    }
  }
  return value;
}

export function saveSetupDocument(rootDir, slug, body, validationOptions = {}) {
  const { value, baseRev } = assertEnvelope(body);
  const dir = resolveProjectDir(rootDir, slug, { mustExist: true });
  validateSetupPayload(value, validationOptions);

  const file = path.join(dir, "setup.json");
  return withDocumentLock(path.join(dir, ".setup.json.lock"), () => {
    const existing = readBoundedRegularFile(file);
    const currentRev = revOf(existing);
    if (currentRev !== baseRev) {
      throw new ProjectError(
        409,
        "setup.json changed on disk since it was last read. Refresh or resolve the conflict.",
      );
    }
    const serialized = formatJson(value);
    writeAtomic(file, serialized);
    return { rev: revOf(serialized) };
  });
}

export function renameProjectManifest(rootDir, slug, body) {
  const { value, baseRev } = assertEnvelope(body);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ProjectError(400, "Rename payload must be { name }.");
  }
  const keys = Object.keys(value);
  if (keys.length !== 1 || keys[0] !== "name") {
    throw new ProjectError(400, "project.json writes may only change the display name.");
  }
  const nextName = typeof value.name === "string" ? value.name.trim() : "";
  if (!nextName || nextName.length > 80) {
    throw new ProjectError(400, "Project name must be 1 to 80 characters.");
  }

  const dir = resolveProjectDir(rootDir, slug, { mustExist: true });
  const file = path.join(dir, "project.json");
  return withDocumentLock(path.join(dir, ".project.json.lock"), () => {
    const existing = readBoundedRegularFile(file);
    if (!existing) throw new ProjectError(404, "project.json is missing.");
    const currentRev = revOf(existing);
    if (currentRev !== baseRev) {
      throw new ProjectError(409, "project.json changed on disk since it was last read.");
    }
    const manifest = JSON.parse(existing);
    manifest.name = nextName;
    const serialized = formatJson(manifest);
    writeAtomic(file, serialized);
    return { rev: revOf(serialized) };
  });
}

// --- CLI --------------------------------------------------------------------
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  const [command, ...rest] = process.argv.slice(2);
  try {
    if (command === "list") {
      const items = listProjects(rootDir);
      if (!items.length) {
        console.log("No projects found.");
      } else {
        for (const item of items) {
          console.log(
            `${item.slug}\t${item.name}\t(${item.product}, ${item.pages} page(s))${item.example ? " [example]" : ""}${item.broken ? " [INVALID]" : ""}`,
          );
        }
      }
      const archived = listArchivedProjects(rootDir);
      if (archived.length) {
        console.log("Archived:");
        for (const item of archived) console.log(`${item.slug}\t${item.name}\t(${item.product})`);
      }
    } else if (command === "rename") {
      const [ref, name] = rest;
      const res = renameProjectTo(rootDir, ref, name);
      console.log(`Renamed "${res.from}" to "${res.name}" (${res.slug}).`);
    } else if (command === "duplicate") {
      const [ref, name] = rest;
      const res = duplicateProject(rootDir, ref, name);
      console.log(
        `Copied "${res.from}" into a new project "${res.name}" (${res.slug})${res.example ? ", in your own projects" : ""}.`,
      );
    } else if (command === "archive") {
      const [ref] = rest;
      const res = archiveProject(rootDir, ref);
      console.log(
        `Archived "${res.name}": out of the list, kept whole in ${res.kept}. Bring it back with: restore ${res.slug}`,
      );
    } else if (command === "restore") {
      const [ref] = rest;
      const res = restoreProject(rootDir, ref);
      console.log(`Brought back "${res.name}" (${res.slug}), just as it was.`);
    } else if (command === "new") {
      let name = "";
      let product;
      let example = false;
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === "--product") product = rest[++i];
        else if (rest[i] === "--example") example = true;
        else if (!name) name = rest[i];
      }
      const created = createProject(rootDir, name, { product, example });
      console.log(`Created project ${created.slug} (${created.project.base}) [${created.gitRevision ?? "no-git"}]`);
    } else if (command === "add-page") {
      const [slug, pageName] = rest;
      const added = addProjectPage(rootDir, slug, pageName);
      console.log(`Added ${added.routeId} -> ${added.file} [${added.gitRevision ?? "no-git"}]`);
    } else if (command === "fork-page") {
      const [slug, routeId, sourceFile] = rest;
      const forked = forkMasterPage(rootDir, slug, routeId, sourceFile);
      console.log(`Forked ${forked.routeId} -> ${forked.file} [${forked.gitRevision ?? "no-git"}]`);
    } else if (command === "checkpoint") {
      const [slug] = rest;
      const res = checkpointProject(rootDir, slug);
      console.log(`Checkpoint ${res.slug}: ${res.gitRevision ?? "opted-out"}`);
    } else if (command === "merge") {
      const [slug, ...routes] = rest;
      const res = mergeProject(rootDir, slug, { pages: routes });
      const stays = res.remaining.length
        ? ` Still only in the project: ${res.remaining.join(", ")}.`
        : "";
      console.log(
        `Merged ${res.merged.length} page(s) of ${res.slug} into Master: ${res.merged.join(", ")}.${stays} Undo with: unmerge ${res.slug}`,
      );
    } else if (command === "unmerge") {
      const [slug] = rest;
      const res = unmergeProject(rootDir, slug);
      console.log(
        `Put back ${res.restored.length} Master page(s); project ${res.slug} has its changes again: ${res.restored.join(", ")}.`,
      );
    } else if (command === "update-base") {
      const [slug, routeId] = rest;
      const res = updateForkBase(rootDir, slug, routeId);
      console.log(
        `"${res.routeId}" in ${res.slug} now counts as up to date with Master's page (${res.sha256.slice(0, 12)}).`,
      );
    } else if (command === "status") {
      const [slug] = rest;
      console.log(formatProjectStatus(projectStatus(rootDir, slug)));
    } else if (command === "ref") {
      const [key] = rest;
      const found = key ? findNoticeRef(rootDir, key) : [];
      if (!found.length) {
        console.log("No open notice has this ref. It may already be resolved.");
        process.exit(1);
      }
      console.log(found.map(formatNoticeRef).join("\n\n"));
    } else {
      console.error(
        "Usage: node scripts/project.mjs <list | new \"Name\" [--product id] [--example] | rename <project> \"Name\" | duplicate <project> [\"Name\"] | archive <project> | restore <project> | add-page <slug> \"Page\" | fork-page <slug> <routeId> <file> | checkpoint <slug> | status <slug> | update-base <slug> <routeId> | ref <key> | merge <slug> [routeId ...] | unmerge <slug>>",
      );
      process.exit(1);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
