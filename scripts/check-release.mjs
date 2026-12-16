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

const NO_REPLY_EMAIL = /@users\.noreply\.github\.com$/i;

/**
 * A release commit publishes its author, committer and tagger addresses with it, and a pushed
 * address cannot be taken back (forks and clones keep it). So before a release is committed or
 * pushed: the identity this folder would commit with, every commit not yet on its remote, and every
 * annotated tag must carry a GitHub no-reply address, never a personal one from `~/.gitconfig`.
 */
export function checkReleaseIdentity(rootDir) {
  const errors = [];
  const personal = (email) => !NO_REPLY_EMAIL.test(email);
  const emailOf = (ident) => ident.match(/<([^>]*)>/)?.[1] ?? "";
  const fix =
    'set it for this folder with `git config user.email "<id>+<login>@users.noreply.github.com"` (GitHub › Settings › Emails shows yours)';

  for (const [who, key] of [
    ["author", "GIT_AUTHOR_IDENT"],
    ["committer", "GIT_COMMITTER_IDENT"],
  ]) {
    let email = "";
    try {
      email = emailOf(runGit(rootDir, ["var", key]).toString("utf8"));
    } catch {
      errors.push(`No ${who} identity is set for commits in this folder; ${fix}.`);
      continue;
    }
    if (personal(email)) {
      errors.push(`A commit made here would publish the ${who} address "${email}"; ${fix}.`);
    }
  }

  // Commits waiting to be pushed (all of them when the folder has no remote branch yet).
  let range = ["HEAD"];
  try {
    runGit(rootDir, ["rev-parse", "--verify", "--quiet", "@{upstream}"]);
    range = ["@{upstream}..HEAD"];
  } catch {
    // No upstream: check every commit reachable from HEAD.
  }
  try {
    const log = runGit(rootDir, ["log", "--format=%h%x09%ae%x09%ce", ...range]).toString("utf8");
    for (const line of log.split("\n").filter(Boolean)) {
      const [hash, author, committer] = line.split("\t");
      for (const email of new Set([author, committer])) {
        if (personal(email)) {
          errors.push(`Commit ${hash} carries the address "${email}"; rewrite its author before pushing.`);
        }
      }
    }
  } catch {
    // No commits yet.
  }

  const tags = runGit(rootDir, ["for-each-ref", "refs/tags", "--format=%(refname:short)%09%(taggeremail)"]).toString("utf8");
  for (const line of tags.split("\n").filter(Boolean)) {
    const [tag, raw = ""] = line.split("\t");
    const email = raw.replace(/^<|>$/g, "");
    if (email && personal(email)) {
      errors.push(`Tag ${tag} carries the tagger address "${email}"; re-create it before pushing.`);
    }
  }

  return { ok: errors.length === 0, errors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  try {
    const res = checkReleaseIndex(rootDir);
    const identity = checkReleaseIdentity(rootDir);
    if (!res.ok || !identity.ok) {
      for (const err of [...res.errors, ...identity.errors]) console.error("RELEASE CHECK ERROR:", err);
      process.exit(1);
    }
    console.log(`Release check passed (${res.checked} staged release file(s) verified).`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
