import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { claimDirectoryLock, writeAtomic } from "./local-write.mjs";

export function localCalendarDay(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseSemver(version) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(String(version || "").trim());
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    pre: match[4] || null,
  };
}

export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;
  if (!pa.pre && pb.pre) return 1;
  if (pa.pre && !pb.pre) return -1;
  return (pa.pre || "").localeCompare(pb.pre || "");
}

function assertUnlinkedPath(target, rootDir, { expectDir = false, allowMissing = true } = {}) {
  const realRoot = fs.realpathSync(rootDir);
  const stat = fs.lstatSync(target, { throwIfNoEntry: false });
  if (!stat) {
    if (allowMissing) return null;
    throw new Error(`Expected path does not exist: ${target}`);
  }
  if (stat.isSymbolicLink()) {
    throw new Error(`Refusing symbolic link in update cache: ${target}`);
  }
  if (expectDir && !stat.isDirectory()) {
    throw new Error(`Expected directory in update cache: ${target}`);
  }
  if (!expectDir && !stat.isFile()) {
    throw new Error(`Expected regular file in update cache: ${target}`);
  }
  if (!expectDir && stat.nlink !== 1) {
    throw new Error(`Refusing hard-linked file in update cache: ${target}`);
  }
  const realTarget = fs.realpathSync(target);
  if (realTarget !== realRoot && !realTarget.startsWith(realRoot + path.sep)) {
    throw new Error(`Update cache path escapes workspace: ${target}`);
  }
  return stat;
}

function prepareSafeCachePaths(rootDir) {
  const ninodeDir = path.join(rootDir, ".ninode");
  const localDir = path.join(ninodeDir, "local");
  const cacheFile = path.join(localDir, "update-check.json");
  const lockDir = path.join(localDir, ".update-check.lock");

  if (!fs.existsSync(ninodeDir)) fs.mkdirSync(ninodeDir);
  assertUnlinkedPath(ninodeDir, rootDir, { expectDir: true, allowMissing: false });
  if (!fs.existsSync(localDir)) fs.mkdirSync(localDir);
  assertUnlinkedPath(localDir, rootDir, { expectDir: true, allowMissing: false });
  assertUnlinkedPath(cacheFile, rootDir, { expectDir: false, allowMissing: true });
  assertUnlinkedPath(lockDir, rootDir, { expectDir: true, allowMissing: true });

  return { cacheFile, lockDir };
}

/** A GitHub "owner/name" and a branch name, checked before any address is built from them. */
const GITHUB_REPOSITORY = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/;
const BRANCH = /^[A-Za-z0-9._/-]{1,200}$/;

export function validateUpstream(upstream) {
  if (!upstream || typeof upstream !== "object") throw new Error("Upstream must be an object.");
  if (upstream.provider !== "github") throw new Error('Upstream provider must be "github".');
  const { repository, branch } = upstream;
  if (typeof repository !== "string" || !GITHUB_REPOSITORY.test(repository) || /\/\.{1,2}$/.test(repository)) {
    throw new Error("Upstream repository must look like owner/name.");
  }
  if (
    typeof branch !== "string" ||
    !BRANCH.test(branch) ||
    branch.includes("..") ||
    branch.includes("//") ||
    /^[/.-]|[/.]$/.test(branch)
  ) {
    throw new Error("Upstream branch is not a valid branch name.");
  }
  return { provider: "github", repository, branch };
}

const FETCH_TIMEOUT_MS = 5000;
const MAX_RESPONSE_BYTES = 64 * 1024;

/** JSON from a response, refusing anything over the size limit before it is read in full. */
async function readCappedJson(response) {
  const declared = Number(response.headers.get("content-length"));
  if (declared > MAX_RESPONSE_BYTES) throw new Error("Upstream response is too large.");
  const reader = response.body?.getReader();
  if (!reader) return JSON.parse(await response.text());
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_RESPONSE_BYTES) {
      await reader.cancel();
      throw new Error("Upstream response is too large.");
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function defaultGithubFetcher(upstream) {
  const { repository, branch } = validateUpstream(upstream);
  // No sign-in token is ever sent: the check reads a public repository, as anyone could.
  const headers = {
    accept: "application/vnd.github+json",
    "user-agent": "ninode-studio-update-check",
  };
  const branchResp = await fetch(
    `https://api.github.com/repos/${repository}/branches/${encodeURIComponent(branch)}`,
    { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), redirect: "error" },
  );
  if (!branchResp.ok) {
    throw new Error(`Could not read branch tip (${branchResp.status}).`);
  }
  const branchJson = await readCappedJson(branchResp);
  const commit = branchJson?.commit?.sha;
  if (!commit || !/^[0-9a-f]{40}$/i.test(commit)) {
    throw new Error("Upstream branch did not report a valid commit SHA.");
  }
  const rawUrl = `https://raw.githubusercontent.com/${repository}/${commit}/release.config.json`;
  const manifestResp = await fetch(rawUrl, {
    headers: { "user-agent": headers["user-agent"] },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    redirect: "error",
  });
  if (!manifestResp.ok) {
    throw new Error(`Could not read release manifest at ${commit.slice(0, 7)} (${manifestResp.status}).`);
  }
  const manifest = await readCappedJson(manifestResp);
  return {
    commit,
    version: manifest.version,
    releaseUrl: `https://github.com/${repository}/tree/${commit}`,
  };
}

export async function checkForUpdates(rootDir, options = {}) {
  const now = options.now ?? new Date();
  const today = localCalendarDay(now);
  const configPath = path.join(rootDir, "release.config.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const installedVersion = config.version || "0.1.0";

  // Inactive when upstream is unset: contact nothing.
  if (!config.upstream) {
    return {
      status: "inactive",
      day: today,
      installedVersion,
      message: "Update check is inactive (release.config.json upstream is null).",
    };
  }

  const { cacheFile, lockDir } = prepareSafeCachePaths(rootDir);
  const cached = readCache(cacheFile);
  if (cached && cached.day === today && !options.force) {
    return { ...cached, fromCache: true };
  }

  // One check at a time: the lock is taken before asking GitHub, so the studio page and
  // `npm run dev` starting together make one request, not two.
  const release = claimUpdateLock(lockDir);
  if (!release) {
    return cached
      ? { ...cached, fromCache: true }
      : { status: "error", day: today, installedVersion, message: "Another update check is running." };
  }
  try {
    const fresh = readCache(cacheFile);
    if (fresh && fresh.day === today && !options.force) return { ...fresh, fromCache: true };
    return await checkAndRecord(config, cacheFile, cached, { now, today, installedVersion, fetcher: options.fetcher });
  } finally {
    release();
  }
}

function readCache(cacheFile) {
  if (!fs.existsSync(cacheFile)) return null;
  try {
    return JSON.parse(fs.readFileSync(cacheFile, "utf8"));
  } catch {
    return null;
  }
}

/** Locks left by a check that was stopped midway (Ctrl+C) are taken over after a minute. */
const STALE_LOCK_MS = 60_000;

function claimUpdateLock(lockDir) {
  const release = claimDirectoryLock(lockDir);
  if (release) return release;
  const stat = fs.lstatSync(lockDir, { throwIfNoEntry: false });
  if (stat?.isDirectory() && !stat.isSymbolicLink() && Date.now() - stat.mtimeMs > STALE_LOCK_MS) {
    try {
      fs.rmdirSync(lockDir);
    } catch {
      return null;
    }
    return claimDirectoryLock(lockDir);
  }
  return null;
}

async function checkAndRecord(config, cacheFile, cached, { now, today, installedVersion, fetcher = defaultGithubFetcher }) {
  let result;
  try {
    const remote = await fetcher(validateUpstream(config.upstream));
    if (!parseSemver(remote?.version)) throw new Error("Upstream reported an invalid version.");
    if (!/^[0-9a-f]{40}$/i.test(String(remote.commit ?? ""))) {
      throw new Error("Upstream did not report a valid commit SHA.");
    }
    const newer = compareSemver(remote.version, installedVersion) > 0;
    result = {
      status: newer ? "available" : "up-to-date",
      day: today,
      checkedAt: now.toISOString(),
      installedVersion,
      latestVersion: remote.version,
      commit: remote.commit,
      releaseUrl: remote.releaseUrl,
      dismissedForDay: cached?.dismissedForDay ?? null,
    };
  } catch (error) {
    // Cache failure for the day too so repeated runs do not hammer the upstream.
    result = {
      status: "error",
      day: today,
      checkedAt: now.toISOString(),
      installedVersion,
      message: error instanceof Error ? error.message : "Update check failed.",
      dismissedForDay: cached?.dismissedForDay ?? null,
    };
  }

  writeAtomic(cacheFile, JSON.stringify(result, null, 2) + "\n");
  return result;
}

export function dismissUpdateNotice(rootDir, day = localCalendarDay()) {
  const { cacheFile, lockDir } = prepareSafeCachePaths(rootDir);
  const release = claimDirectoryLock(lockDir);
  if (!release) return false;
  try {
    const current = fs.existsSync(cacheFile)
      ? JSON.parse(fs.readFileSync(cacheFile, "utf8"))
      : { status: "inactive", day };
    current.dismissedForDay = day;
    writeAtomic(cacheFile, JSON.stringify(current, null, 2) + "\n");
    return true;
  } finally {
    release();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  const res = await checkForUpdates(rootDir);
  if (res.status === "inactive") {
    console.log(res.message);
  } else if (res.status === "available") {
    console.log(
      `Update available: v${res.latestVersion} (installed v${res.installedVersion}) — ${res.releaseUrl || res.commit}`,
    );
  } else if (res.status === "up-to-date") {
    console.log(`Ninode Studio v${res.installedVersion} is up to date.`);
  } else {
    console.log(`Update check skipped/failed for today: ${res.message}`);
  }
}
