import fs from "node:fs";
import path from "node:path";

/** Lock directories left behind by a crashed/killed process are taken over after a minute. */
export const STALE_LOCK_MS = 60_000;

/** Claim a short exclusive write on disk, including across processes, reclaiming stale locks. */
export function claimDirectoryLock(directory, { staleMs = STALE_LOCK_MS } = {}) {
  const tryCreate = () => {
    try {
      fs.mkdirSync(directory);
      return () => fs.rmdirSync(directory);
    } catch (error) {
      if (error.code === "EEXIST") return null;
      throw error;
    }
  };

  const first = tryCreate();
  if (first) return first;

  const stat = fs.lstatSync(directory, { throwIfNoEntry: false });
  if (stat?.isDirectory() && !stat.isSymbolicLink() && Date.now() - stat.mtimeMs > staleMs) {
    try {
      fs.rmdirSync(directory);
    } catch {
      return null;
    }
    return tryCreate();
  }
  return null;
}

/** Write a complete document before replacing the previous file. */
export function writeAtomic(file, text) {
  const staging = fs.mkdtempSync(path.join(path.dirname(file), ".project-write-"));
  try {
    const temp = path.join(staging, "document");
    fs.writeFileSync(temp, text, { flag: "wx", mode: 0o600 });
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}
