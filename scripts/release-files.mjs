import { listDesignSystems, listProducts } from "./source-paths.mjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

export const RELEASE_ROOTS = [
  "src",
  "samples",
  "public",
  "scripts",
  "tests",
  "docs",
  ".md/workbench",
  // How the platform works and how to build what the OS shapes: an agent in a copy needs them
  // as much as the code they describe.
  ".md/platform",
  ".md/os-patterns",
  ".md/design-systems",
  ".md/products",
];

export const RELEASE_FILES = [
  "README.md",
  "SECURITY.md",
  "LICENSE",
  "NOTICE",
  "AGENTS.md",
  "CLAUDE.md",
  ".md/README.md",
  ".gitignore",
  ".gitattributes",
  ".prettierignore",
  ".env.example",
  "package.json",
  "package-lock.json",
  "prototype.config.json",
  "release.config.json",
  "index.html",
  "vite.config.ts",
  "tsconfig.json",
  "tsconfig.projects.json",
  ".github/workflows/ci.yml",
];

/**
 * Empty folder placeholder synthesized fresh in every release export (never copied from the
 * master's own `workspace/`) so new users immediately see where their own product profiles and
 * projects live (owner, 2026-12-14). `workspace/author-samples/` is never pre-created — it only
 * appears on demand if a user plays with a copy of an author sample. Never listed in
 * `.ninode/release.json` so upgrades keep `workspace/` 100% designer-owned.
 */
export const RELEASE_WORKSPACE_PLACEHOLDERS = [
  "workspace/profiles/.gitkeep",
];

const EXCLUDED_NAME =
  /^(?:\.DS_Store|\.env(?!\.example)(?:\..*)?|\.git|\.npmrc|\.netrc|\.ssh|\.aws|id_(?:rsa|dsa|ecdsa|ed25519)(?:[-_][^.]+)?)$|\.(?:log|crt|pem|key|p12|pfx|ppk)$/i;

export function isExcludedReleasePath(relPosix) {
  // Without regard to letter case: on macOS and Windows disks "Workspace/" is "workspace/".
  const clean = relPosix.replace(/^\/+/, "").toLowerCase();
  if (
    clean.startsWith(".md/owner/") ||
    clean === ".md/owner" ||
    clean.startsWith(".md/project/") ||
    clean === ".md/project" ||
    clean.startsWith("workspace/") ||
    clean === "workspace" ||
    clean.startsWith("local/") ||
    clean === "local" ||
    clean.startsWith("work/") ||
    clean === "work" ||
    clean.startsWith("dist/") ||
    clean === "dist" ||
    clean.startsWith("node_modules/") ||
    clean === "node_modules" ||
    clean.startsWith(".ninode/local/") ||
    clean === ".ninode/local" ||
    clean.startsWith(".git/") ||
    clean === ".git"
  ) {
    return true;
  }
  if (clean.startsWith("projects/") || clean === "projects") {
    return true;
  }
  // The author's own check log is the history of building this studio, not part of it: a release
  // carries only docs/VALIDATION.md, which says how a copy keeps its own (owner, 2026-12-12).
  if (clean.startsWith("docs/validation/")) return true;
  // An example project ships with its sample; the test setup someone saved while trying it does not.
  if (/^samples\/[^/]+\/projects\/[^/]+\/(setup\.json|local)(\/|$)/.test(clean)) return true;
  return clean.split("/").some((segment) => EXCLUDED_NAME.test(segment));
}

export function sha256File(filePath) {
  const data = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(data).digest("hex");
}

function assertOrdinaryEntry(absPath, relPosix) {
  const stat = fs.lstatSync(absPath);
  if (stat.isSymbolicLink()) {
    throw new Error(`Symbolic links are refused in release inventory: ${relPosix}`);
  }
  if (stat.isDirectory()) return "dir";
  if (!stat.isFile()) {
    throw new Error(`Special files are refused in release inventory: ${relPosix}`);
  }
  if (stat.nlink !== 1) {
    throw new Error(`Hard-linked files are refused in release inventory: ${relPosix}`);
  }
  return "file";
}

/**
 * Folders of the Sources that say they are local only (`localOnly: true` in their pack or
 * adapter): a product's folder, pictures, notes and projects (each is a change on top of it), a
 * design system's folder and notes. A Source says this for itself; the release tooling names none.
 */
export function localOnlyPaths(rootDir) {
  const says = (dir, file) => {
    const abs = path.join(rootDir, dir, file);
    return fs.existsSync(abs) && declaresLocalOnly(fs.readFileSync(abs, "utf8"), abs);
  };
  const out = [];
  for (const product of listProducts(rootDir)) {
    if (says(product.dir, "pack.ts")) {
      out.push(product.dir, product.knowledge, product.assets);
      if (product.dir.endsWith("/app")) out.push(product.dir.replace(/\/app$/, "/projects"));
    }
  }
  for (const ds of listDesignSystems(rootDir)) {
    if (says(ds.dir, "adapter.ts")) out.push(ds.dir, ds.knowledge);
  }
  return out;
}

/**
 * True when a pack or adapter says `localOnly: true`, however it is written: read as code, so a
 * comment does not count and one line or several makes no difference.
 */
export function declaresLocalOnly(text, fileName = "pack.ts") {
  if (!text.includes("localOnly")) return false;
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  let found = false;
  const visit = (node) => {
    if (found) return;
    if (
      ts.isPropertyAssignment(node) &&
      (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) &&
      node.name.text === "localOnly" &&
      node.initializer.kind === ts.SyntaxKind.TrueKeyword
    ) {
      found = true;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

function walkAllowedDir(rootDir, relDir, out, skip) {
  const absDir = path.join(rootDir, relDir);
  if (!fs.existsSync(absDir)) return;
  assertOrdinaryEntry(absDir, relDir);
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const relPosix = `${relDir}/${entry.name}`;
    if (isExcludedReleasePath(relPosix)) continue;
    const lower = relPosix.toLowerCase();
    if (skip.some((dir) => lower === dir.toLowerCase() || lower.startsWith(dir.toLowerCase() + "/"))) continue;
    const abs = path.join(absDir, entry.name);
    const kind = assertOrdinaryEntry(abs, relPosix);
    if (kind === "dir") walkAllowedDir(rootDir, relPosix, out, skip);
    else out.add(relPosix);
  }
}

export function collectReleaseFiles(rootDir) {
  const files = new Set();
  const skip = localOnlyPaths(rootDir);
  for (const rootRel of RELEASE_ROOTS) {
    walkAllowedDir(rootDir, rootRel, files, skip);
  }
  for (const fileRel of RELEASE_FILES) {
    const abs = path.join(rootDir, fileRel);
    if (!fs.existsSync(abs)) continue;
    const kind = assertOrdinaryEntry(abs, fileRel);
    if (kind !== "file") throw new Error(`Expected regular file: ${fileRel}`);
    files.add(fileRel);
  }
  return [...files].sort();
}

export function collectRouteInventory(rootDir) {
  const routes = [];
  const skip = localOnlyPaths(rootDir);
  for (const product of listProducts(rootDir)) {
    // The designer's own apps are never part of a release, even when a folder is refreshed in place.
    if (skip.includes(product.dir) || /^workspace\//i.test(product.dir)) continue;
    const regPath = path.join(rootDir, product.dir, "pageReferences/registry.json");
    if (!fs.existsSync(regPath)) continue;
    const reg = JSON.parse(fs.readFileSync(regPath, "utf8"));
    for (const page of reg.pages ?? []) {
      routes.push(`${product.id}:${page.route}`);
    }
  }
  return routes.sort();
}
