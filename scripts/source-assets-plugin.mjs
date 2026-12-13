// Pictures of a Source kept in its own folder (samples/<id>/assets) are served at the same
// address as before, /assets/products/<id>/…, in the dev server and in a build. No screen or
// data file spells where they live, so moving a Source never breaks its pictures.
//
// A build (`npm run build`) carries only what may be shared: the designer's own apps and design
// systems in workspace/, and any Source marked `localOnly: true`, are left out, code and pictures
// alike, as project pages already are (src/studio/projects/pages.ts). Folder searches never reach
// them (scripts/build-globs.mjs) and the lists of the designer's own Sources (OWN_SOURCE_LISTS)
// become empty, so not even a folder name is bundled. Code that names a file there stops the
// build with the reason; a picture of such a Source shown by a shared screen is left out.
import fs from "node:fs";
import path from "node:path";
import { SVG_POLICY } from "./browser-protection-plugin.mjs";
import { insideAnyFolder, keepSearchesOut } from "./build-globs.mjs";
import { localOnlyPaths } from "./release-files.mjs";
import { listDesignSystems, listProducts } from "./source-paths.mjs";
import { isPrivatePublicPath } from "./public-assets-plugin.mjs";

const TYPES = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".json": "application/json",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
};

/**
 * The folder itself, when it is a real folder at its own place inside the root: no link anywhere
 * on the way to it, not even to another folder inside the root.
 */
function realFolderInside(folder, rootDir) {
  const stat = fs.lstatSync(folder, { throwIfNoEntry: false });
  if (!stat?.isDirectory()) return null;
  try {
    const real = fs.realpathSync.native(folder);
    const expected = path.join(fs.realpathSync.native(rootDir), path.relative(rootDir, folder));
    return real === expected && real.startsWith(fs.realpathSync.native(rootDir) + path.sep) ? real : null;
  } catch {
    return null;
  }
}

/** Files that list the designer's own Sources; a build replaces them with empty lists. */
const OWN_SOURCE_LISTS = ["src/products/own.ts", "src/design-systems/own.ts"];
const UNSHARED = "\0ninode-unshared";

/** Repo-relative folders a build must not carry. */
const unsharedDirs = (rootDir) => ["workspace", ...localOnlyPaths(rootDir)];
/** Folders are compared without regard to letter case, as macOS and Windows disks do. */
const insideAny = insideAnyFolder;

/** id -> absolute folder, for Sources whose pictures are not under public/. */
function ownAssetRoots(rootDir, { building = false } = {}) {
  const skip = building ? unsharedDirs(rootDir) : [];
  return new Map(
    listProducts(rootDir)
      .filter((p) => !p.assets.startsWith("public/") && !insideAny(p.assets, skip))
      .map((p) => [p.id, realFolderInside(path.join(rootDir, p.assets), rootDir)])
      .filter(([, base]) => base),
  );
}

/** Ids of the Sources whose pictures a build leaves out. */
function withheldPictures(rootDir, skip) {
  return new Set(
    listProducts(rootDir)
      .filter((p) => !p.assets.startsWith("public/") && insideAny(p.assets, skip))
      .map((p) => p.id.toLowerCase()),
  );
}

function walk(dir, relative = "", out = []) {
  for (const entry of fs.readdirSync(path.join(dir, relative), { withFileTypes: true })) {
    const name = path.join(relative, entry.name);
    // Symlinks are neither folders nor files here, so they are never followed or copied.
    if (entry.isDirectory()) walk(dir, name, out);
    else if (entry.isFile()) out.push(name);
  }
  return out;
}

const servable = (relative) => Boolean(TYPES[path.extname(relative).toLowerCase()]) && !isPrivatePublicPath(relative);

/**
 * The picture's file, or null. Only an ordinary file inside this Source's own assets folder is
 * ever used: not through a linked folder, not a symlink, not a hard-linked copy of another file.
 */
function assetFile(base, relative) {
  if (!servable(relative)) return null;
  const file = path.join(base, relative);
  if (!file.startsWith(base + path.sep)) return null;
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat?.isFile() || stat.nlink !== 1) return null;
  try {
    return fs.realpathSync.native(file).startsWith(base + path.sep) ? file : null;
  } catch {
    return null;
  }
}

export default function sourceAssets() {
  let rootDir = process.cwd();
  let building = false;
  let skip = [];
  let roots = [];
  /** Folders of shared Source code: an app, a design system, a sample's projects. */
  let sourceCode = [];
  const warned = new Set();
  /** The repo-relative path of an absolute file inside the root, or null. */
  const relInside = (file) => {
    for (const root of roots) {
      const rel = path.relative(root, file).split(path.sep).join("/");
      if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) return rel;
    }
    return null;
  };
  return {
    name: "ninode-source-assets",
    enforce: "pre",
    configResolved(config) {
      rootDir = config.root;
      building = config.command === "build";
    },
    buildStart() {
      if (!building) return;
      skip = unsharedDirs(rootDir);
      sourceCode = [
        ...listProducts(rootDir).flatMap((p) =>
          p.dir.endsWith("/app") ? [p.dir, p.dir.replace(/\/app$/, "/projects")] : [p.dir],
        ),
        ...listDesignSystems(rootDir).map((d) => d.dir),
      ];
      // Module ids are real paths; the root may be reached through a linked folder.
      roots = [...new Set([path.resolve(rootDir), fs.realpathSync.native(rootDir)])];
    },
    // In a build, every folder search (import.meta.glob) keeps out of the folders that are not
    // shared, so they are neither read nor named in the bundle (scripts/build-globs.mjs).
    transform(code, id) {
      if (!building || id.startsWith("\0") || id.includes("/node_modules/") || !code.includes("import.meta.glob")) {
        return null;
      }
      const [file, query = ""] = id.split("?", 2);
      // A .vue file is read whole, and again as its compiled script; its other parts hold no code.
      if (file.endsWith(".vue") && query && !/\btype=script\b/.test(query)) return null;
      const { code: out, problems } = keepSearchesOut(code, {
        file,
        roots,
        withheld: skip,
        sfc: file.endsWith(".vue") && !query,
        tsx: /\.[jt]sx$|lang\.[jt]sx$/.test(id),
      });
      if (problems.length) {
        this.error(
          `${problems[0]}. A build cannot check it for private folders: write it as one pattern or a list of patterns.`,
        );
      }
      return out === null ? null : { code: out, map: null };
    },
    load(id) {
      if (!building) return null;
      if (id === UNSHARED) return "export default null;\n";
      if (id.startsWith("\0")) return null;
      const file = id.split("?", 1)[0];
      const rel = relInside(file);
      if (rel && OWN_SOURCE_LISTS.some((list) => list === rel.toLowerCase())) return "export default {};\n";
      // The last guard: whatever way a file of a folder that is not shared was reached, it is
      // never read into the bundle.
      let real = file;
      try {
        real = fs.realpathSync.native(file);
      } catch {
        // Not a file on disk: nothing of a private folder to read.
      }
      const realRel = relInside(real) ?? rel;
      if (realRel && insideAny(realRel, skip)) {
        this.error(`${realRel} is not shared (local only, or in workspace/), so a build may not read it.`);
      }
      return null;
    },
    // A picture written straight into a template (<img src="/assets/products/<id>/…">) is
    // turned into an import by the Vue compiler; point that import at the real file. In a build,
    // anything that points into a folder that is not shared resolves to an empty stand-in, so no
    // other plugin (the page compiler included) ever reads it.
    resolveId(id, importer) {
      if (building && !id.startsWith("\0")) {
        const file = id.split("?", 1)[0];
        const abs = file.startsWith(".")
          ? importer && !importer.startsWith("\0")
            ? path.resolve(path.dirname(importer.split("?", 1)[0]), file)
            : null
          : file.startsWith("/")
            ? relInside(file) !== null
              ? file
              : path.join(roots[0] ?? rootDir, file)
            : null;
        let real = abs;
        try {
          if (abs) real = fs.realpathSync.native(abs);
        } catch {
          // Not on disk yet: judged by its path.
        }
        const rel = abs && [relInside(abs), relInside(real)].find((r) => r && insideAny(r, skip));
        if (rel) {
          // Folder searches never reach these folders (transform above), so only code that names
          // a file there gets here. It could not work without it: the build stops and says why.
          const from = importer && !importer.startsWith("\0") ? relInside(importer.split("?", 1)[0]) : null;
          this.error(
            `${from ?? "A file"} uses ${rel}, which this build leaves out (local only, or in workspace/). ` +
              (from && insideAny(from, sourceCode)
                ? "Mark both Sources local only, or neither."
                : "Studio code may not use it."),
          );
        }
      }
      const match = /^\/assets\/products\/([^/]+)\/([^?#]+)(\?.*)?$/.exec(id);
      // A shared screen may show a picture of a Source the build leaves out: the picture is
      // left out with it, the build goes on, and says so.
      if (match && building && withheldPictures(rootDir, skip).has(match[1].toLowerCase())) {
        if (!warned.has(id)) {
          warned.add(id);
          this.warn(`${id} belongs to a Source this build leaves out, so the screen that shows it has no picture.`);
        }
        return UNSHARED;
      }
      const base = match && ownAssetRoots(rootDir, { building }).get(match[1]);
      if (!base) return null;
      let relative;
      try {
        relative = decodeURIComponent(match[2]);
      } catch {
        return null;
      }
      const file = assetFile(base, relative);
      if (!file) return null;
      return file + (match[3] ?? "");
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const match = /^\/assets\/products\/([^/]+)\/([^?#]+)/.exec(req.url ?? "");
        const base = match && ownAssetRoots(rootDir).get(match[1]);
        if (!base) return next();
        let relative;
        try {
          relative = decodeURIComponent(match[2]);
        } catch {
          return next();
        }
        // Only an ordinary picture inside this Source's own assets folder is ever sent.
        const file = assetFile(base, relative);
        if (!file) return next();
        let fd;
        try {
          fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0));
          const stat = fs.fstatSync(fd);
          if (!stat.isFile() || stat.nlink !== 1) throw new Error("not an ordinary file");
        } catch {
          if (fd !== undefined) fs.closeSync(fd);
          return next();
        }
        const type = TYPES[path.extname(file).toLowerCase()];
        res.setHeader("Content-Type", type);
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("X-Content-Type-Options", "nosniff");
        // A drawing (SVG) can carry code: opened on its own, it runs with none.
        if (type === "image/svg+xml") {
          res.setHeader("Content-Security-Policy", SVG_POLICY);
        }
        fs.createReadStream(file, { fd }).pipe(res);
      });
    },
    // A Source set up in the studio's own folders keeps its pictures in public/, which Vite copies
    // whole when it starts writing; those of a Source that is not shared are taken out again.
    writeBundle(options) {
      if (!building || !options.dir) return;
      const out = path.resolve(options.dir);
      for (const dir of skip) {
        if (!dir.toLowerCase().startsWith("public/")) continue;
        const target = path.resolve(out, dir.slice("public/".length));
        if (target.startsWith(out + path.sep)) fs.rmSync(target, { recursive: true, force: true });
      }
    },
    generateBundle() {
      for (const [id, base] of ownAssetRoots(rootDir, { building: true })) {
        for (const relative of walk(base)) {
          const file = assetFile(base, relative);
          if (!file) continue;
          this.emitFile({
            type: "asset",
            fileName: `assets/products/${id}/${relative.split(path.sep).join("/")}`,
            source: fs.readFileSync(file),
          });
        }
      }
    },
  };
}
