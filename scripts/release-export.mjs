import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkLayers } from "./check-layers.mjs";
import { checkUiBoundaries } from "./check-ui-boundaries.mjs";
import { checkKnowledge } from "./knowledge.mjs";
import {
  collectReleaseFiles,
  collectRouteInventory,
  RELEASE_WORKSPACE_PLACEHOLDERS,
  sha256File,
} from "./release-files.mjs";

const TEMPLATE_OVERRIDES = [
  ["scripts/release/templates/AGENTS.md", "AGENTS.md"],
  ["scripts/release/templates/CLAUDE.md", "CLAUDE.md"],
  ["scripts/release/templates/README.md", "README.md"],
  ["scripts/release/templates/SECURITY.md", "SECURITY.md"],
  ["scripts/release/templates/UPGRADING.md", "docs/UPGRADING.md"],
  ["scripts/release/templates/knowledge.md", ".md/README.md"],
];

/** Static quality gates enforced before any release export writes to disk. */
export function runReleaseStaticGates(rootDir) {
  const layers = checkLayers(rootDir);
  if (!layers.ok) {
    throw new Error(`Release blocked by layer check:\n- ${layers.problems.join("\n- ")}`);
  }
  const ui = checkUiBoundaries(rootDir);
  if (!ui.ok) {
    throw new Error(`Release blocked by UI boundary check:\n- ${ui.errors.join("\n- ")}`);
  }
  const knowledge = checkKnowledge(rootDir);
  if (!knowledge.ok) {
    throw new Error(`Release blocked by knowledge check:\n- ${knowledge.errors.join("\n- ")}`);
  }
}

export function exportProdRelease(rootDir, destDir, { refresh = false, skipChecks = false } = {}) {
  if (!destDir) throw new Error("Destination folder (--to <fresh-folder>) is required.");
  const absRoot = fs.realpathSync(rootDir);
  const absDest = path.resolve(destDir);
  if (absDest === absRoot || absDest.startsWith(absRoot + path.sep)) {
    throw new Error("Release destination must be outside the source workspace.");
  }

  if (!skipChecks) {
    runReleaseStaticGates(absRoot);
  }

  const destStat = fs.lstatSync(absDest, { throwIfNoEntry: false });
  if (destStat) {
    if (destStat.isSymbolicLink() || !destStat.isDirectory()) {
      throw new Error("Release destination must be an ordinary directory.");
    }
    const existingEntries = fs.readdirSync(absDest);
    if (existingEntries.length > 0 && !refresh) {
      throw new Error(
        `Destination "${absDest}" is not empty. Use a fresh folder or pass --refresh for an authorized refresh.`,
      );
    }
  }

  const releaseFiles = collectReleaseFiles(absRoot);
  const releaseConfig = JSON.parse(
    fs.readFileSync(path.join(absRoot, "release.config.json"), "utf8"),
  );

  fs.mkdirSync(absDest, { recursive: true });

  // On --refresh, back up managed files before replacing them.
  let backupDir = null;
  if (destStat && refresh) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    backupDir = path.join(absDest, ".ninode", `backup-${stamp}`);
    for (const rel of releaseFiles) {
      const existing = path.join(absDest, rel);
      const stat = fs.lstatSync(existing, { throwIfNoEntry: false });
      if (!stat) continue;
      if (stat.isSymbolicLink() || !stat.isFile()) {
        throw new Error(`Refusing to overwrite symlink or special file in destination: ${rel}`);
      }
      const backupTarget = path.join(backupDir, rel);
      fs.mkdirSync(path.dirname(backupTarget), { recursive: true });
      fs.copyFileSync(existing, backupTarget);
    }
  }

  // Copy allow-listed shared files byte for byte.
  for (const rel of releaseFiles) {
    const src = path.join(absRoot, rel);
    const dst = path.join(absDest, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }

  // Apply neutral distribution templates.
  for (const [templateRel, targetRel] of TEMPLATE_OVERRIDES) {
    const templateAbs = path.join(absRoot, templateRel);
    if (fs.existsSync(templateAbs)) {
      const dst = path.join(absDest, targetRel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(templateAbs, dst);
    }
  }

  // Neutralize prototype.config.json (no workspace-local projectBase, fresh install ID).
  const protoDst = path.join(absDest, "prototype.config.json");
  if (fs.existsSync(protoDst)) {
    const proto = JSON.parse(fs.readFileSync(protoDst, "utf8"));
    proto.id = `ninode-studio-${crypto.randomBytes(4).toString("hex")}`;
    proto.projectBase = null;
    // A release says only what it is (name, id): no note of how the master was made.
    delete proto.createdFrom;
    fs.writeFileSync(protoDst, JSON.stringify(proto, null, 2) + "\n");
  }

  // Compute final file hashes over every managed file in the exported tree.
  const fileHashes = {};
  const finalFiles = new Set(releaseFiles);
  for (const [, targetRel] of TEMPLATE_OVERRIDES) finalFiles.add(targetRel);

  for (const rel of [...finalFiles].sort()) {
    const abs = path.join(absDest, rel);
    if (fs.existsSync(abs)) {
      fileHashes[rel] = sha256File(abs);
    }
  }

  const manifest = {
    schema: 1,
    product: releaseConfig.product,
    version: releaseConfig.version,
    contract: releaseConfig.contract,
    projectSchema: releaseConfig.projectSchema,
    upstream: releaseConfig.upstream ?? null,
    routes: collectRouteInventory(absDest),
    files: fileHashes,
  };

  const manifestPath = path.join(absDest, ".ninode/release.json");
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

  // Pre-create empty designer workspace slots (synthesized fresh, never copied from master's
  // workspace/ and never listed in release.json so upgrades leave workspace/ 100% user-owned).
  const realDest = fs.realpathSync.native(absDest);
  for (const rel of RELEASE_WORKSPACE_PLACEHOLDERS) {
    const segments = rel.split("/");
    let cur = realDest;
    for (const dirSeg of segments.slice(0, -1)) {
      cur = path.join(cur, dirSeg);
      const st = fs.lstatSync(cur, { throwIfNoEntry: false });
      if (st) {
        if (st.isSymbolicLink() || !st.isDirectory()) {
          throw new Error(`Refusing symlink or non-directory in release destination: ${rel}`);
        }
      } else {
        fs.mkdirSync(cur);
      }
    }
    const abs = path.join(cur, segments[segments.length - 1]);
    const st = fs.lstatSync(abs, { throwIfNoEntry: false });
    if (st) {
      if (st.isSymbolicLink() || !st.isFile()) {
        throw new Error(`Refusing symlink or special file at workspace placeholder: ${rel}`);
      }
    } else {
      fs.writeFileSync(abs, "");
    }
  }

  return { destDir: absDest, manifest, backupDir, fileCount: Object.keys(fileHashes).length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  const args = process.argv.slice(2);
  let toDir = "";
  let refresh = false;
  let skipChecks = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--to") toDir = args[++i];
    else if (args[i] === "--refresh") refresh = true;
    else if (args[i] === "--skip-checks") skipChecks = true;
  }
  try {
    if (!skipChecks) {
      const npmBin = process.platform === "win32" ? "npm.cmd" : "npm";
      const checkRes = spawnSync(npmBin, ["run", "check"], { cwd: rootDir, stdio: "inherit" });
      if (checkRes.status !== 0) {
        throw new Error("Release blocked: `npm run check` failed. Fix errors before exporting.");
      }
    }
    const res = exportProdRelease(rootDir, toDir, { refresh, skipChecks });
    console.log(
      `Exported Prod release v${res.manifest.version} (${res.fileCount} files) -> ${res.destDir}`,
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
