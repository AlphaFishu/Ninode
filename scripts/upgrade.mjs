import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compareSemver, parseSemver } from "./check-updates.mjs";
import { collectReleaseFiles, isExcludedReleasePath, sha256File } from "./release-files.mjs";
import { listProducts } from "./source-paths.mjs";
import { computeForkDrift, listProjectDirs, readBoundedRegularFile } from "./project-utils.mjs";
import { checkUiBoundaries } from "./check-ui-boundaries.mjs";
import { checkKnowledge } from "./knowledge.mjs";
import { writeAtomic } from "./local-write.mjs";

const DESIGNER_PATHS = [
  "projects",
  "workspace",
  "local",
  ".ninode/local",
  ".agents",
  ".claude",
  ".codex",
  ".env",
  ".env.local",
];

/** Files the upgrade itself writes into a candidate, beside the release's own files. */
const UPGRADE_FILES = [".ninode/release.json", ".ninode/upgrade-status.json", ".ninode/upgrade-failed.json"];
/** Made again by `npm ci` and `npm run build` in a candidate; never part of a release. */
const REBUILT_PATHS = ["node_modules", "dist"];
const SHA256 = /^[0-9a-f]{64}$/;

/** Folder names are compared without regard to letter case, as macOS and Windows disks do. */
const under = (rel, bases) => {
  const lower = rel.toLowerCase();
  return bases.some((base) => lower === base || lower.startsWith(base + "/"));
};

/**
 * A file name from a release list may only name an ordinary shared file inside the release: no
 * absolute path, `..`, backslash or empty part, and nothing private, local or the designer's own.
 */
function assertReleaseKey(rel) {
  if (
    typeof rel !== "string" ||
    !rel ||
    rel.includes("\0") ||
    rel.includes("\\") ||
    rel.startsWith("/") ||
    /^[a-zA-Z]:/.test(rel) ||
    rel.split("/").some((part) => part === "" || part === "." || part === "..") ||
    isExcludedReleasePath(rel) ||
    under(rel, DESIGNER_PATHS) ||
    under(rel, REBUILT_PATHS) ||
    under(rel, [".ninode"])
  ) {
    throw new Error(`Release manifest lists a file outside the shared release: ${JSON.stringify(rel)}`);
  }
}

/**
 * The file at `rel` when it is an ordinary file reached without any linked folder on the way and
 * not hard-linked to another file; otherwise null.
 */
function ordinaryFile(realBase, rel) {
  const abs = path.join(realBase, rel);
  if (!abs.startsWith(realBase + path.sep)) return null;
  const stat = fs.lstatSync(abs, { throwIfNoEntry: false });
  if (!stat?.isFile() || stat.nlink !== 1) return null;
  try {
    return fs.realpathSync.native(abs) === abs ? abs : null;
  } catch {
    return null;
  }
}

function readReleaseManifest(releaseDir) {
  const manifestPath = ordinaryFile(fs.realpathSync.native(releaseDir), ".ninode/release.json");
  if (!manifestPath) {
    throw new Error(`Trusted release folder is missing an ordinary .ninode/release.json: ${releaseDir}`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (manifest.schema !== 1 || !manifest.files || typeof manifest.files !== "object") {
    throw new Error("Invalid release manifest schema.");
  }
  for (const [rel, hash] of Object.entries(manifest.files)) {
    assertReleaseKey(rel);
    if (typeof hash !== "string" || !SHA256.test(hash)) {
      throw new Error(`Release manifest has an invalid fingerprint for ${rel}.`);
    }
  }
  return manifest;
}

/** Folder notes the operating system leaves in any folder it shows; they never run. */
const SYSTEM_NOTES = new Set([".DS_Store", "Thumbs.db", "desktop.ini"]);

/** Every file and folder under `dir`, as posix paths, without following links or entering `skip`. */
function listTree(dir, skip, rel = "", out = []) {
  for (const entry of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const name = rel ? `${rel}/${entry.name}` : entry.name;
    if (skip(name, entry)) continue;
    out.push({ rel: name, entry });
    if (entry.isDirectory()) listTree(dir, skip, name, out);
  }
  return out;
}

function snapshotTree(baseDir, relPaths) {
  const snap = new Map();
  const walk = (rel) => {
    const abs = path.join(baseDir, rel);
    const stat = fs.lstatSync(abs, { throwIfNoEntry: false });
    if (!stat) return;
    if (stat.isSymbolicLink()) {
      throw new Error(`Symbolic link refused during upgrade snapshot: ${rel}`);
    }
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
        walk(`${rel}/${entry.name}`);
      }
    } else if (stat.isFile()) {
      snap.set(rel, sha256File(abs));
    } else {
      throw new Error(`Special file refused during upgrade snapshot: ${rel}`);
    }
  };
  for (const rel of relPaths) walk(rel);
  return snap;
}

function snapshotsMatch(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) {
    if (b.get(k) !== v) return false;
  }
  return true;
}

export function upgradeCheck(currentDir, releaseDir) {
  const blockers = [];
  const warnings = [];
  const forkDrift = [];

  const currentConfig = JSON.parse(
    fs.readFileSync(path.join(currentDir, "release.config.json"), "utf8"),
  );
  const release = readReleaseManifest(releaseDir);

  const curVer = parseSemver(currentConfig.version);
  const nextVer = parseSemver(release.version);
  if (!curVer || !nextVer) {
    blockers.push("Could not parse semantic version from release configuration.");
  } else {
    if (nextVer.major !== curVer.major) {
      blockers.push(
        `Major version jump (${currentConfig.version} -> ${release.version}) is blocked for automatic upgrade.`,
      );
    }
    if (compareSemver(release.version, currentConfig.version) < 0) {
      blockers.push(
        `Downgrade (${currentConfig.version} -> ${release.version}) is not supported.`,
      );
    }
  }
  if (release.contract !== currentConfig.contract) {
    blockers.push(
      `Contract version mismatch (${currentConfig.contract} vs ${release.contract}).`,
    );
  }
  if (release.projectSchema !== currentConfig.projectSchema) {
    blockers.push(
      `Unsupported projectSchema (${currentConfig.projectSchema} vs ${release.projectSchema}).`,
    );
  }

  // Verify managed-file integrity when current installation has a release manifest
  const currentManifestPath = path.join(currentDir, ".ninode/release.json");
  if (fs.existsSync(currentManifestPath)) {
    const currentManifest = JSON.parse(fs.readFileSync(currentManifestPath, "utf8"));
    const managedSet = new Set(Object.keys(currentManifest.files ?? {}));
    for (const [rel, expectedHash] of Object.entries(currentManifest.files ?? {})) {
      const abs = path.join(currentDir, rel);
      if (!fs.existsSync(abs)) {
        blockers.push(`Managed shared file is missing locally: ${rel}`);
      } else if (sha256File(abs) !== expectedHash) {
        blockers.push(`Managed shared file was modified locally: ${rel}`);
      }
    }
    // Check for unknown extra files inside shared folders
    const currentShared = collectReleaseFiles(currentDir);
    for (const rel of currentShared) {
      if (!managedSet.has(rel)) {
        blockers.push(`Unknown extra file inside shared folder: ${rel}`);
      }
    }
  }

  // Validate designer projects against release route inventory. A project of the designer's own
  // product (a profile in workspace/) is checked against that profile's own page list: the
  // release never carries it.
  const releaseRoutes = new Set(release.routes ?? []);
  for (const product of listProducts(currentDir)) {
    if (!product.dir.startsWith("workspace/")) continue;
    const raw = readBoundedRegularFile(path.join(currentDir, product.dir, "pageReferences/registry.json"));
    if (!raw) continue;
    try {
      for (const page of JSON.parse(raw).pages ?? []) {
        if (typeof page?.route === "string") releaseRoutes.add(`${product.id}:${page.route}`);
      }
    } catch {
      warnings.push(`Profile "${product.id}" has an unreadable page list (pageReferences/registry.json).`);
    }
  }
  {
    // Every project, wherever it lives (scripts/project-utils.mjs, projectHomes).
    for (const { slug, dir } of listProjectDirs(currentDir)) {
      const manifestRaw = readBoundedRegularFile(path.join(dir, "project.json"));
      if (!manifestRaw) {
        blockers.push(`Project "${slug}" is missing project.json.`);
        continue;
      }
      const manifest = JSON.parse(manifestRaw);
      const projectPageIds = new Set();
      for (const page of manifest.pages ?? []) {
        projectPageIds.add(page.id);
        if (!fs.existsSync(path.join(dir, page.file))) {
          blockers.push(`Project "${slug}" references missing page file: ${page.file}`);
        }
      }
      const routeKnown = (route) =>
        projectPageIds.has(route) ||
        releaseRoutes.has(`${manifest.product}:${route}`) ||
        releaseRoutes.has(route);

      const setupRaw = readBoundedRegularFile(path.join(dir, "setup.json"));
      if (setupRaw) {
        const setup = JSON.parse(setupRaw);
        if (setup.startRoute && !routeKnown(setup.startRoute)) {
          blockers.push(
            `Project "${slug}" setup.json startRoute "${setup.startRoute}" does not exist in release.`,
          );
        }
      }
      const flowRaw = readBoundedRegularFile(path.join(dir, "flow.json"));
      if (flowRaw) {
        const flowDoc = JSON.parse(flowRaw);
        for (const flow of flowDoc.flows ?? []) {
          for (const screen of flow.screens ?? []) {
            if (screen.route && !routeKnown(screen.route)) {
              warnings.push(
                `Project "${slug}" flow "${flow.id}" references route "${screen.route}" absent from release.`,
              );
            }
          }
        }
      }
      // Fork drift compared against the target release
      const drift = computeForkDrift(releaseDir, manifest);
      for (const d of drift) {
        forkDrift.push({ slug, ...d });
        if (d.status !== "unchanged") {
          warnings.push(
            `Project "${slug}" fork "${d.route}" original (${d.sourceFile}) is ${d.status} in release.`,
          );
        }
      }
    }
  }

  return {
    ok: blockers.length === 0,
    fromVersion: currentConfig.version,
    toVersion: release.version,
    blockers,
    warnings,
    forkDrift,
  };
}

export function upgradePrepare(currentDir, releaseDir, targetDir) {
  if (!targetDir) throw new Error("--to <new-sibling-folder> is required.");
  const absCurrent = fs.realpathSync.native(currentDir);
  const absRelease = fs.realpathSync.native(releaseDir);
  const absTarget = path.resolve(targetDir);

  if (fs.lstatSync(absTarget, { throwIfNoEntry: false })) {
    throw new Error(`Candidate destination already exists: ${absTarget}`);
  }
  if (absTarget.startsWith(absCurrent + path.sep) || absTarget.startsWith(absRelease + path.sep)) {
    throw new Error("Candidate destination must be a sibling folder outside current and release folders.");
  }

  const check = upgradeCheck(absCurrent, absRelease);
  if (!check.ok) {
    throw new Error(`Upgrade blocked:\n- ${check.blockers.join("\n- ")}`);
  }

  const release = readReleaseManifest(absRelease);
  const preSnap = snapshotTree(absCurrent, DESIGNER_PATHS);

  fs.mkdirSync(absTarget, { recursive: true });
  try {
    // 1. Copy every verified release file byte-for-byte.
    for (const [rel, expectedHash] of Object.entries(release.files)) {
      const src = ordinaryFile(absRelease, rel);
      if (!src) {
        throw new Error(`Release file is not an ordinary file: ${rel}`);
      }
      if (sha256File(src) !== expectedHash) {
        throw new Error(`Release file hash mismatch before copy: ${rel}`);
      }
      const dst = path.join(absTarget, rel);
      if (!dst.startsWith(absTarget + path.sep)) {
        throw new Error(`Release file would land outside the candidate: ${rel}`);
      }
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
    }
    fs.mkdirSync(path.join(absTarget, ".ninode"), { recursive: true });
    fs.copyFileSync(
      path.join(absRelease, ".ninode/release.json"),
      path.join(absTarget, ".ninode/release.json"),
    );

    // 2. Copy designer-owned files byte-for-byte.
    for (const [rel] of preSnap) {
      const src = path.join(absCurrent, rel);
      const dst = path.join(absTarget, rel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
    }

    // 3. Re-snapshot designer files in currentDir to detect concurrent edits during copy.
    const postSnap = snapshotTree(absCurrent, DESIGNER_PATHS);
    if (!snapshotsMatch(preSnap, postSnap)) {
      writeAtomic(
        path.join(absTarget, ".ninode/upgrade-failed.json"),
        JSON.stringify(
          { status: "failed", reason: "Designer files changed while preparing candidate." },
          null,
          2,
        ) + "\n",
      );
      throw new Error(
        "Designer files changed while copying; candidate has been marked failed.",
      );
    }

    const status = {
      status: "prepared",
      fromVersion: check.fromVersion,
      toVersion: check.toVersion,
      preparedAt: new Date().toISOString(),
      warnings: check.warnings,
      forkDrift: check.forkDrift,
    };
    writeAtomic(path.join(absTarget, ".ninode/upgrade-status.json"), JSON.stringify(status, null, 2) + "\n");
    return { candidateDir: absTarget, status };
  } catch (error) {
    if (!fs.existsSync(path.join(absTarget, ".ninode/upgrade-failed.json"))) {
      fs.rmSync(absTarget, { recursive: true, force: true });
    }
    throw error;
  }
}

export function upgradeValidate(
  currentDir,
  releaseDir,
  candidateDir,
  { verifyOnly = false } = {},
) {
  const absRelease = fs.realpathSync.native(releaseDir);
  const absCandidate = fs.realpathSync.native(candidateDir);

  if (fs.existsSync(path.join(absCandidate, ".ninode/upgrade-failed.json"))) {
    throw new Error("Candidate is marked failed and cannot be validated.");
  }

  // 1. Verify candidate shared files byte-for-byte against trusted release BEFORE executing anything.
  const release = readReleaseManifest(absRelease);
  const errors = [];
  for (const [rel, expectedHash] of Object.entries(release.files)) {
    const abs = ordinaryFile(absCandidate, rel);
    if (!abs) {
      errors.push(`Candidate missing or invalid release file: ${rel}`);
      continue;
    }
    if (sha256File(abs) !== expectedHash) {
      errors.push(`Candidate shared file differs from trusted release: ${rel}`);
    }
  }
  // The candidate's release list must be the trusted one, byte for byte.
  const candidateManifest = ordinaryFile(absCandidate, ".ninode/release.json");
  const trustedManifest = ordinaryFile(absRelease, ".ninode/release.json");
  if (!candidateManifest || !trustedManifest || sha256File(candidateManifest) !== sha256File(trustedManifest)) {
    errors.push("Candidate .ninode/release.json differs from the trusted release.");
  }
  // Nothing else may sit in the candidate: an unlisted file (a vite.config.js, postcss.config.*,
  // .npmrc or extra script) would run when the candidate is installed or built. The designer's own
  // folders are copied as they are; what npm ci and the build make again is allowed.
  const listed = new Set([...Object.keys(release.files), ...UPGRADE_FILES]);
  const rebuilt = (rel, entry) => {
    if (!under(rel, REBUILT_PATHS)) return false;
    // What npm ci and the build make again is not read, but it must be a real folder here: a
    // link would send the install or the build somewhere outside the candidate.
    if (!entry.isDirectory()) errors.push(`Candidate holds a link or file in place of a folder: ${rel}`);
    return true;
  };
  for (const { rel, entry } of listTree(absCandidate, rebuilt)) {
    if (under(rel, DESIGNER_PATHS)) {
      if (entry.isSymbolicLink() || !(entry.isFile() || entry.isDirectory())) {
        errors.push(`Candidate holds a link or special file in the designer's folders: ${rel}`);
      } else if (entry.isFile() && fs.lstatSync(path.join(absCandidate, rel)).nlink !== 1) {
        // Prepare copies the designer's files, so none is ever hard-linked to another file.
        errors.push(`Candidate holds a hard-linked file in the designer's folders: ${rel}`);
      }
      continue;
    }
    if (entry.isDirectory()) continue;
    if (entry.isFile() && SYSTEM_NOTES.has(entry.name)) continue;
    if (!entry.isFile() || !listed.has(rel)) {
      errors.push(`Candidate holds a file that is not in the trusted release: ${rel}`);
    }
  }
  // The upgrade's own notes are read and written again here: each must be an ordinary file, not a
  // link or a hard link to a file somewhere else.
  for (const rel of UPGRADE_FILES) {
    if (fs.lstatSync(path.join(absCandidate, rel), { throwIfNoEntry: false }) && !ordinaryFile(absCandidate, rel)) {
      errors.push(`Candidate's ${rel} is a link or a hard link, not an ordinary file.`);
    }
  }
  if (errors.length) {
    throw new Error(`Candidate integrity verification failed:\n- ${errors.join("\n- ")}`);
  }

  if (verifyOnly) {
    return { ok: true, mode: "verify-only", verifiedFiles: Object.keys(release.files).length };
  }

  // 2. Run static boundary and knowledge checks from current installation's trusted code.
  const uiCheck = checkUiBoundaries(absCandidate);
  if (!uiCheck.ok) {
    throw new Error(`Candidate UI boundary check failed:\n- ${uiCheck.errors.join("\n- ")}`);
  }
  const knowledgeCheck = checkKnowledge(absCandidate);
  if (!knowledgeCheck.ok) {
    throw new Error(`Candidate knowledge check failed:\n- ${knowledgeCheck.errors.join("\n- ")}`);
  }

  const npmBin = process.platform === "win32" ? "npm.cmd" : "npm";
  const runCmd = (cmd, args) => {
    const bin = cmd === "npm" ? npmBin : cmd;
    const res = spawnSync(bin, args, { cwd: absCandidate, encoding: "utf8" });
    if (res.status !== 0) {
      throw new Error(
        `Candidate command failed (${cmd} ${args.join(" ")}):\n${res.stderr || res.stdout}`,
      );
    }
  };

  runCmd("npm", ["ci", "--ignore-scripts"]);
  runCmd("npm", ["run", "check:projects"]);
  runCmd("npm", ["run", "build"]);

  const statusPath = path.join(absCandidate, ".ninode/upgrade-status.json");
  const statusFile = ordinaryFile(absCandidate, ".ninode/upgrade-status.json");
  const prev = statusFile ? JSON.parse(fs.readFileSync(statusFile, "utf8")) : {};
  const nextStatus = {
    ...prev,
    status: "build-validated-needs-visual-review",
    validatedAt: new Date().toISOString(),
  };
  // Written beside it and moved into place, so a link put there is replaced, never written through.
  writeAtomic(statusPath, JSON.stringify(nextStatus, null, 2) + "\n");

  void currentDir;
  return { ok: true, mode: "full", status: nextStatus };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const currentDir = fileURLToPath(new URL("..", import.meta.url));
  const [command, ...rest] = process.argv.slice(2);
  let fromDir = "";
  let toDir = "";
  let candidateDir = "";
  let verifyOnly = false;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--from") fromDir = rest[++i];
    else if (rest[i] === "--to") toDir = rest[++i];
    else if (rest[i] === "--candidate") candidateDir = rest[++i];
    else if (rest[i] === "--verify-only") verifyOnly = true;
  }
  try {
    if (command === "check") {
      const res = upgradeCheck(currentDir, fromDir);
      for (const w of res.warnings) console.warn("WARN:", w);
      if (!res.ok) {
        for (const b of res.blockers) console.error("BLOCKED:", b);
        process.exit(1);
      }
      console.log(`Upgrade check passed (${res.fromVersion} -> ${res.toVersion}).`);
    } else if (command === "prepare") {
      const res = upgradePrepare(currentDir, fromDir, toDir);
      console.log(`Prepared candidate at ${res.candidateDir} (${res.status.status}).`);
    } else if (command === "validate") {
      const res = upgradeValidate(currentDir, fromDir, candidateDir, { verifyOnly });
      console.log(
        verifyOnly
          ? `Candidate verified (${res.verifiedFiles} files).`
          : `Candidate validated (${res.status.status}).`,
      );
    } else {
      console.error(
        "Usage: node scripts/upgrade.mjs <check --from <dir> | prepare --from <dir> --to <dir> | validate --from <dir> --candidate <dir> [--verify-only]>",
      );
      process.exit(1);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
