import fs from "node:fs";
import path from "node:path";

/** Claim a short exclusive write on disk, including across processes. */
export function claimDirectoryLock(directory) {
  try {
    fs.mkdirSync(directory);
  } catch (error) {
    if (error.code === "EEXIST") return null;
    throw error;
  }
  return () => fs.rmdirSync(directory);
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
