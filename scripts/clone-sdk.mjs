import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectReleaseFiles } from "./release-files.mjs";
import { slugify } from "./project-utils.mjs";

export function cloneSdk(rootDir, copyName, options = {}) {
  const name = String(copyName || "").trim();
  if (!name) throw new Error('Copy name is required: npm run clone-sdk -- "name"');
  const slug = slugify(name, 60);
  if (!slug) throw new Error(`Could not form a valid folder name from "${name}".`);

  const absRoot = fs.realpathSync(rootDir);
  const proto = JSON.parse(fs.readFileSync(path.join(absRoot, "prototype.config.json"), "utf8"));

  let destDir;
  if (options.toDir) {
    destDir = path.resolve(options.toDir);
  } else {
    const base = proto.projectBase ? path.resolve(proto.projectBase) : path.dirname(absRoot);
    destDir = path.join(base, slug);
  }

  if (destDir === absRoot || destDir.startsWith(absRoot + path.sep)) {
    throw new Error("Clone destination must be outside the source workspace.");
  }
  if (fs.lstatSync(destDir, { throwIfNoEntry: false })) {
    throw new Error(`Clone destination already exists: ${destDir}`);
  }

  // Shared-file inventory only (excludes designer projects, owner/project notes, credentials, deps, builds, symlinks).
  const sharedFiles = collectReleaseFiles(absRoot);

  fs.mkdirSync(destDir, { recursive: true });
  try {
    for (const rel of sharedFiles) {
      const src = path.join(absRoot, rel);
      const dst = path.join(destDir, rel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
    }

    // An independent installation identity.
    const cloneProto = {
      name,
      id: `${slug}-${crypto.randomBytes(4).toString("hex")}`,
      createdFrom: proto.name || "Ninode Studio",
      projectBase: null,
    };
    fs.writeFileSync(
      path.join(destDir, "prototype.config.json"),
      JSON.stringify(cloneProto, null, 2) + "\n",
    );

    fs.mkdirSync(path.join(destDir, ".ninode/local"), { recursive: true });
    return { destDir, fileCount: sharedFiles.length, config: cloneProto };
  } catch (error) {
    fs.rmSync(destDir, { recursive: true, force: true });
    throw error;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  const args = process.argv.slice(2);
  let name = "";
  let toDir;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--to") toDir = args[++i];
    else if (!name) name = args[i];
  }
  try {
    const res = cloneSdk(rootDir, name, { toDir });
    console.log(`Created independent copy (${res.fileCount} files) at ${res.destDir}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
