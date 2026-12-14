import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  collectReleaseFiles,
  isExcludedReleasePath,
  RELEASE_WORKSPACE_PLACEHOLDERS,
  sha256File,
} from "./release-files.mjs";

function runGit(cwd, args) {
  const res = spawnSync("git", args, { cwd, encoding: null, maxBuffer: 64 * 1024 * 1024 });
  if (res.status !== 0) {
    throw new Error(res.stderr?.toString("utf8").trim() || `git ${args.join(" ")} failed`);
  }
  return res.stdout;
}

export function checkReleaseIndex(rootDir) {
  const errors = [];
  const manifestPath = path.join(rootDir, ".ninode/release.json");
  const expectedHashes = new Map();

  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    for (const [rel, hash] of Object.entries(manifest.files ?? {})) {
      expectedHashes.set(rel, hash);
    }
    expectedHashes.set(".ninode/release.json", sha256File(manifestPath));
  } else {
    for (const rel of collectReleaseFiles(rootDir)) {
      expectedHashes.set(rel, sha256File(path.join(rootDir, rel)));
    }
  }

  const lsOut = runGit(rootDir, ["ls-files", "--stage", "-z"]).toString("utf8");
  const stagedFiles = new Set();
  const allowedPlaceholders = new Set(RELEASE_WORKSPACE_PLACEHOLDERS);
  for (const record of lsOut.split("\0").filter(Boolean)) {
    const tab = record.indexOf("\t");
    if (tab < 0) continue;
    const mode = record.slice(0, record.indexOf(" "));
    const rel = record.slice(tab + 1);
    stagedFiles.add(rel);
    if (allowedPlaceholders.has(rel)) {
      const bytes = runGit(rootDir, ["show", `:${rel}`]);
      if (mode !== "100644" || bytes.length !== 0) {
        errors.push(`Workspace placeholder must be an ordinary empty 0-byte file: ${rel}`);
      }
      continue;
    }
    if (rel !== ".ninode/release.json" && isExcludedReleasePath(rel)) {
      errors.push(`Private or excluded file is staged in Git index: ${rel}`);
    }
  }

  for (const [rel, expectedHash] of expectedHashes) {
    if (!stagedFiles.has(rel)) {
      errors.push(`Release-owned file missing from Git index: ${rel}`);
      continue;
    }
    const indexBytes = runGit(rootDir, ["show", `:${rel}`]);
    const actualHash = crypto.createHash("sha256").update(indexBytes).digest("hex");
    if (actualHash !== expectedHash) {
      errors.push(`Staged bytes differ from release file: ${rel}`);
    }
  }

  return { ok: errors.length === 0, errors, checked: expectedHashes.size };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  try {
    const res = checkReleaseIndex(rootDir);
    if (!res.ok) {
      for (const err of res.errors) console.error("RELEASE CHECK ERROR:", err);
      process.exit(1);
    }
    console.log(`Release check passed (${res.checked} staged release file(s) verified).`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
