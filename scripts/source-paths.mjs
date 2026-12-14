// Where each installed Source keeps its things. Everything else asks here by id and never
// spells a folder, so a Source can be moved, or handed over, as one folder
// (docs/ARCHITECTURE.md).
//
// A Source lives in one of two layouts:
//   split    src/products/<id>, src/design-systems/<dsId>, public/assets/products/<id>,
//            .md/products/<id>, .md/design-systems/<dsId>
//   folder   <home>/<id>/{app, design-system, assets, knowledge/app, knowledge/design-system}
// and a folder Source has one of two homes:
//   samples/              the author's samples: ship with the studio, to show what it does
//   workspace/profiles/   the designer's own product profiles; never in the studio's repo or a release
//
// The designer's work sits with what it branches (owner, 2026-12-12): one folder per profile holds
// its app, design system, pictures and notes and its projects/, archived/ and handoffs/. Work on
// one of the author's samples sits apart in workspace/author-samples/<sample>/, never inside the
// sample (which ships) and never listed as the designer's own profile.
import fs from "node:fs";
import path from "node:path";

/** Homes of one-folder Sources, in the order they are listed. */
export const PROFILE_HOME = "workspace/profiles";
export const AUTHOR_SAMPLES_HOME = "workspace/author-samples";
export const SOURCE_HOMES = ["samples", PROFILE_HOME];
/** Where the designer's projects, archived projects and handoffs live, one folder per product. */
export const WORK_HOMES = [PROFILE_HOME, AUTHOR_SAMPLES_HOME];

/** The folder (repo-relative) that holds the designer's work on a product. */
export function workHomeOf(rootDir, product) {
  return fs.existsSync(path.join(rootDir, "samples", product))
    ? `${AUTHOR_SAMPLES_HOME}/${product}`
    : `${PROFILE_HOME}/${product}`;
}

const subdirs = (abs) =>
  fs.existsSync(abs)
    ? fs
        .readdirSync(abs, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
    : [];

/** A design system in a Source folder is named by its adapter, not by its folder. */
function adapterId(rootDir, dir) {
  const file = path.join(rootDir, dir, "adapter.ts");
  if (!fs.existsSync(file)) return null;
  return /\bid:\s*"([^"]+)"/.exec(fs.readFileSync(file, "utf8"))?.[1] ?? null;
}

/** Every product: its id and its repo-relative folders (posix). */
export function listProducts(rootDir) {
  const out = [];
  for (const id of subdirs(path.join(rootDir, "src/products"))) {
    out.push({
      id,
      dir: `src/products/${id}`,
      knowledge: `.md/products/${id}`,
      assets: `public/assets/products/${id}`,
    });
  }
  for (const home of SOURCE_HOMES) {
    for (const id of subdirs(path.join(rootDir, home))) {
      if (!fs.existsSync(path.join(rootDir, home, id, "app"))) continue;
      out.push({
        id,
        dir: `${home}/${id}/app`,
        knowledge: `${home}/${id}/knowledge/app`,
        assets: `${home}/${id}/assets`,
      });
    }
  }
  return out;
}

/** Every design system: its id and its repo-relative folders (posix). */
export function listDesignSystems(rootDir) {
  const out = [];
  for (const id of subdirs(path.join(rootDir, "src/design-systems"))) {
    out.push({ id, dir: `src/design-systems/${id}`, knowledge: `.md/design-systems/${id}` });
  }
  for (const home of SOURCE_HOMES) {
    for (const source of subdirs(path.join(rootDir, home))) {
      const dir = `${home}/${source}/design-system`;
      if (!fs.existsSync(path.join(rootDir, dir))) continue;
      out.push({
        id: adapterId(rootDir, dir) ?? `${source}-ui`,
        dir,
        knowledge: `${home}/${source}/knowledge/design-system`,
      });
    }
  }
  return out;
}

export const productDir = (rootDir, id) => listProducts(rootDir).find((p) => p.id === id)?.dir ?? null;
export const designSystemDir = (rootDir, id) =>
  listDesignSystems(rootDir).find((d) => d.id === id)?.dir ?? null;

/** Every project folder across samples, user profiles and user work on author samples. */
export function listProjectRoots(rootDir) {
  const out = [];
  for (const home of ["samples", PROFILE_HOME, AUTHOR_SAMPLES_HOME]) {
    for (const productId of subdirs(path.join(rootDir, home))) {
      const projectsDir = path.join(rootDir, home, productId, "projects");
      for (const slug of subdirs(projectsDir)) {
        out.push({
          productId,
          slug,
          dir: `${home}/${productId}/projects/${slug}`,
        });
      }
    }
  }
  return out;
}

/** True for any path inside a Source, whatever its layout. */
export const isSourcePath = (rel) =>
  rel.startsWith("src/products") ||
  rel.startsWith("src/design-systems") ||
  SOURCE_HOMES.some((home) => rel.startsWith(home + "/")) ||
  rel.startsWith(AUTHOR_SAMPLES_HOME + "/");

/** Read the folders once, then answer "whose file is this?" for many paths. */
export function createSourceIndex(rootDir) {
  const products = listProducts(rootDir);
  const designSystems = listDesignSystems(rootDir);
  const projects = listProjectRoots(rootDir);
  return {
    products,
    designSystems,
    projects,
    /** { kind, id, rest, slug? } for a repo-relative file inside a Source's app, design system or project. */
    ofFile(rel) {
      for (const p of products) {
        if (rel.startsWith(p.dir + "/")) return { kind: "product", id: p.id, rest: rel.slice(p.dir.length + 1) };
      }
      for (const d of designSystems) {
        if (rel.startsWith(d.dir + "/")) {
          return { kind: "design-system", id: d.id, rest: rel.slice(d.dir.length + 1) };
        }
      }
      for (const pr of projects) {
        if (rel.startsWith(pr.dir + "/")) {
          return { kind: "project", id: pr.productId, slug: pr.slug, rest: rel.slice(pr.dir.length + 1) };
        }
      }
      return null;
    },
  };
}
