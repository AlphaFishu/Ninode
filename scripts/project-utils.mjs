import { listProducts, WORK_HOMES, workHomeOf } from "./source-paths.mjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { parse as parseSfc } from "@vue/compiler-sfc";
import { claimDirectoryLock } from "./local-write.mjs";

export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,59}$/;
export const ROUTE_PATTERN = /^[a-z0-9][a-z0-9-]{0,79}$/;
export const REV_PATTERN = /^[0-9a-f]{16}$/;
export const MAX_DOC_BYTES = 8 * 1024 * 1024;

export class ProjectError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function slugify(input, maxLen = 60) {
  const cleaned = String(input || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLen)
    .replace(/-+$/g, "");
  return cleaned;
}

export function sha256(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

export function revOf(text) {
  return typeof text === "string" ? sha256(text).slice(0, 16) : null;
}

/** A real local directory: not a link, and exactly where its path says it is. */
export function isRealDir(abs) {
  const stat = fs.lstatSync(abs, { throwIfNoEntry: false });
  return Boolean(stat && stat.isDirectory() && !stat.isSymbolicLink() && fs.realpathSync(abs) === abs);
}

/** Walk down from the root one folder at a time, refusing links, optionally creating. */
export function realDirChain(realRoot, segments, { create = false } = {}) {
  let dir = realRoot;
  for (const segment of segments) {
    dir = path.join(dir, segment);
    const stat = fs.lstatSync(dir, { throwIfNoEntry: false });
    if (!stat) {
      if (!create) return null;
      fs.mkdirSync(dir);
    }
    if (!isRealDir(dir)) {
      throw new ProjectError(403, "Projects root must be a real local directory.");
    }
  }
  return dir;
}

/**
 * The folders that hold projects, one project per sub-folder. A designer's project sits in the
 * folder of what it branches: workspace/profiles/<profile>/projects/<slug>/ for their own product,
 * workspace/author-samples/<sample>/projects/<slug>/ for one of the author's samples. A sample may
 * carry example projects, which ship with it: samples/<id>/projects/<slug>/. (Older layouts are
 * moved here by scripts/migrate-workspace.mjs.)
 */
export function projectHomes(rootDir) {
  const realRoot = fs.realpathSync(rootDir);
  const homes = [];
  if (isRealDir(path.join(realRoot, "workspace"))) {
    for (const work of WORK_HOMES) {
      const base = path.join(realRoot, work);
      if (!isRealDir(base)) continue;
      for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
        const home = path.join(base, entry.name, "projects");
        if (SLUG_PATTERN.test(entry.name) && isRealDir(home)) homes.push(home);
      }
    }
  }
  const samples = path.join(realRoot, "samples");
  if (isRealDir(samples)) {
    for (const entry of fs.readdirSync(samples, { withFileTypes: true })) {
      const home = path.join(samples, entry.name, "projects");
      if (SLUG_PATTERN.test(entry.name) && isRealDir(home)) homes.push(home);
    }
  }
  return homes;
}

/** Every project on disk: its slug and its folder, wherever it lives. */
export function listProjectDirs(rootDir) {
  const out = [];
  for (const home of projectHomes(rootDir)) {
    for (const entry of fs.readdirSync(home, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.isSymbolicLink() || !SLUG_PATTERN.test(entry.name)) continue;
      out.push({ slug: entry.name, dir: path.join(home, entry.name) });
    }
  }
  return out;
}

/**
 * The folder of a project, by slug. A slug is one project across every home. For a project that
 * does not exist yet, pass the product it branches to get its new home. `example` puts a new
 * project inside the sample it branches, so it ships with that sample.
 */
export function resolveProjectDir(
  rootDir,
  slug,
  { mustExist = true, createRoot = false, product = null, example = false } = {},
) {
  if (typeof slug !== "string" || !SLUG_PATTERN.test(slug)) {
    throw new ProjectError(400, `Invalid project slug "${slug}".`);
  }
  for (const home of projectHomes(rootDir)) {
    const target = path.join(home, slug);
    const stat = fs.lstatSync(target, { throwIfNoEntry: false });
    if (!stat) continue;
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      throw new ProjectError(403, `Project "${slug}" must be a real directory.`);
    }
    const realTarget = fs.realpathSync(target);
    if (path.dirname(realTarget) !== home) {
      throw new ProjectError(403, `Project "${slug}" escapes the projects directory.`);
    }
    return realTarget;
  }
  if (mustExist) throw new ProjectError(404, `Project "${slug}" does not exist.`);
  if (product !== null) {
    if (typeof product !== "string" || !SLUG_PATTERN.test(product)) {
      throw new ProjectError(400, `Invalid product id "${product}".`);
    }
    const realRoot = fs.realpathSync(rootDir);
    if (example && !isRealDir(path.join(realRoot, "samples", product))) {
      throw new ProjectError(400, `"${product}" is not a sample: only a sample carries example projects.`);
    }
    const home = example
      ? realDirChain(realRoot, ["samples", product, "projects"], { create: createRoot })
      : realDirChain(realRoot, [...workHomeOf(realRoot, product).split("/"), "projects"], { create: createRoot });
    if (!home) throw new ProjectError(404, "Projects directory does not exist.");
    return path.join(home, slug);
  }
  throw new ProjectError(400, `Say which product the new project "${slug}" branches.`);
}

/**
 * Read a regular, unlinked file with O_NOFOLLOW and a strict byte cap.
 * Returns null if the file does not exist.
 */
export function readBoundedRegularFile(filePath, maxBytes = MAX_DOC_BYTES) {
  const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0);
  let fd;
  try {
    fd = fs.openSync(filePath, flags);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    if (error.code === "ELOOP") {
      throw new ProjectError(403, "Symbolic links are not allowed for project documents.");
    }
    throw error;
  }
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile()) {
      throw new ProjectError(403, "Project document must be a regular file.");
    }
    if (stat.nlink !== 1) {
      throw new ProjectError(403, "Linked project documents are not allowed.");
    }
    if (stat.size > maxBytes) {
      throw new ProjectError(413, "Project document exceeds size limit.");
    }
    const buf = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < stat.size) {
      const read = fs.readSync(fd, buf, offset, stat.size - offset, offset);
      if (read <= 0) break;
      offset += read;
    }
    return buf.subarray(0, offset).toString("utf8");
  } finally {
    fs.closeSync(fd);
  }
}

export function withDocumentLock(lockDir, fn) {
  const deadline = Date.now() + 300;
  let release = claimDirectoryLock(lockDir);
  while (!release && Date.now() < deadline) {
    const wait = new Int32Array(new SharedArrayBuffer(4));
    Atomics.wait(wait, 0, 0, 10);
    release = claimDirectoryLock(lockDir);
  }
  if (!release) {
    throw new ProjectError(409, "Document is currently locked by another write. Try again.");
  }
  try {
    return fn();
  } finally {
    release();
  }
}

export function assertScopedStylesOnly(vueSource, sourceLabel) {
  const { descriptor, errors } = parseSfc(vueSource, { filename: sourceLabel });
  if (errors.length) {
    throw new ProjectError(400, `Could not parse ${sourceLabel}: ${errors[0].message}`);
  }
  for (const styleBlock of descriptor.styles) {
    if (!styleBlock.scoped) {
      throw new ProjectError(
        400,
        `Cannot fork ${sourceLabel}: unscoped <style> blocks are refused so Master styles stay isolated.`,
      );
    }
  }
  return descriptor;
}


/** Every relative import in one script's code: where its quoted text starts and ends. */
function relativeSpecifiers(code, fileName) {
  const sf = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true);
  const found = [];
  const collect = (lit) => {
    if (lit.text.startsWith(".")) {
      found.push({ spec: lit.text, start: lit.getStart(sf) + 1, end: lit.getEnd() - 1 });
    }
  };
  const visit = (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      collect(node.moduleSpecifier);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      collect(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

/**
 * A project folder moved or copied (archive, bring back, duplicate): its files' imports of
 * anything outside the project (Master's models, the design system) are pointed again from the
 * new place. Imports between the project's own files are left as they are.
 */
export function rewriteImportsForMove(source, oldAbs, newAbs, oldProjectDir) {
  const edits = [];
  const scan = (code, offset) => {
    for (const { spec, start, end } of relativeSpecifiers(code, oldAbs)) {
      const target = path.resolve(path.dirname(oldAbs), spec);
      const inside = path.relative(oldProjectDir, target);
      if (!inside.startsWith("..") && !path.isAbsolute(inside)) continue;
      let next = path.relative(path.dirname(newAbs), target).split(path.sep).join("/");
      if (!next.startsWith(".")) next = `./${next}`;
      if (next !== spec) edits.push({ start: offset + start, end: offset + end, replacement: next });
    }
  };
  if (oldAbs.endsWith(".vue")) {
    const { descriptor } = parseSfc(source, { filename: oldAbs });
    for (const block of [descriptor.script, descriptor.scriptSetup]) {
      if (block) scan(block.content, block.loc.start.offset);
    }
  } else {
    scan(source, 0);
  }
  edits.sort((a, b) => b.start - a.start);
  let output = source;
  for (const edit of edits) {
    output = output.slice(0, edit.start) + edit.replacement + output.slice(edit.end);
  }
  return output;
}

/**
 * Rewrite relative imports inside <script> and <script setup> blocks so a forked
 * copy under projects/<slug>/pages/forks/<routeId>.vue still imports the real
 * Master models and sibling components rather than duplicating module state.
 */
export function rewriteRelativeImportsForFork(vueSource, masterAbsPath, forkAbsPath) {
  const descriptor = assertScopedStylesOnly(vueSource, masterAbsPath);
  const edits = [];
  const masterDir = path.dirname(masterAbsPath);
  const forkDir = path.dirname(forkAbsPath);

  const scanScriptBlock = (block) => {
    if (!block) return;
    const baseOffset = block.loc.start.offset;
    const sf = ts.createSourceFile(masterAbsPath, block.content, ts.ScriptTarget.Latest, true);
    const collect = (lit) => {
      const spec = lit.text;
      if (!spec.startsWith(".")) return;
      const targetAbs = path.resolve(masterDir, spec);
      let nextRel = path.relative(forkDir, targetAbs).split(path.sep).join("/");
      if (!nextRel.startsWith(".")) nextRel = "./" + nextRel;
      edits.push({
        start: baseOffset + lit.getStart(sf) + 1,
        end: baseOffset + lit.getEnd() - 1,
        replacement: nextRel,
      });
    };
    const visit = (node) => {
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        collect(node.moduleSpecifier);
      } else if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        collect(node.moduleSpecifier);
      } else if (
        ts.isCallExpression(node) &&
        node.expression.kind === ts.SyntaxKind.ImportKeyword &&
        node.arguments.length &&
        ts.isStringLiteral(node.arguments[0])
      ) {
        collect(node.arguments[0]);
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  };

  scanScriptBlock(descriptor.script);
  scanScriptBlock(descriptor.scriptSetup);

  edits.sort((a, b) => b.start - a.start);
  let output = vueSource;
  for (const edit of edits) {
    output = output.slice(0, edit.start) + edit.replacement + output.slice(edit.end);
  }
  return output;
}

export function computeForkDrift(rootDir, manifest) {
  const realRoot = fs.realpathSync(rootDir);
  const drift = [];
  for (const page of manifest?.pages ?? []) {
    if (page?.kind !== "fork" || !page.forkedFrom?.file) continue;
    const sourceRel = page.forkedFrom.file;
    const sourceAbs = path.resolve(realRoot, sourceRel);
    if (!sourceAbs.startsWith(realRoot + path.sep)) {
      drift.push({
        route: page.id,
        file: page.file,
        sourceFile: sourceRel,
        status: "missing",
      });
      continue;
    }
    const content = readBoundedRegularFile(sourceAbs);
    if (content === null) {
      drift.push({
        route: page.id,
        file: page.file,
        sourceFile: sourceRel,
        status: "missing",
      });
    } else {
      const currentHash = sha256(content);
      drift.push({
        route: page.id,
        file: page.file,
        sourceFile: sourceRel,
        status: currentHash === page.forkedFrom.sha256 ? "unchanged" : "changed",
      });
    }
  }
  return drift;
}

export function listInstalledProducts(rootDir) {
  const results = [];
  for (const product of listProducts(rootDir)) {
    const packPath = path.join(rootDir, product.dir, "pack.ts");
    if (!fs.existsSync(packPath)) continue;
    const text = fs.readFileSync(packPath, "utf8");
    const nameMatch = /name:\s*"([^"]+)"/.exec(text);
    const versionMatch = /version:\s*"([^"]+)"/.exec(text);
    const homeMatch = /homeRoute:\s*"([^"]+)"/.exec(text);
    const regPath = path.join(rootDir, product.dir, "pageReferences/registry.json");
    const routes = [];
    if (fs.existsSync(regPath)) {
      const reg = JSON.parse(fs.readFileSync(regPath, "utf8"));
      for (const p of reg.pages ?? []) routes.push(p.route);
    }
    results.push({
      id: product.id,
      name: nameMatch?.[1] ?? product.id,
      version: versionMatch?.[1] ?? "0.1.0",
      homeRoute: homeMatch?.[1] ?? routes[0] ?? "empty",
      routes,
    });
  }
  return results;
}
