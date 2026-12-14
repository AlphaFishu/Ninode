import { productDir } from "./source-paths.mjs";
import fs from "node:fs";
import path from "node:path";
import { checkpointDesign, designPath } from "./project-history.mjs";
import {
  listArchivedProjects,
  listProjects,
  readProjectDocument,
  renameProjectManifest,
  saveSetupDocument,
} from "./project.mjs";
import {
  listInstalledProducts,
  MAX_DOC_BYTES,
  ProjectError,
  resolveProjectDir,
  SLUG_PATTERN,
} from "./project-utils.mjs";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

const PRIVATE_TOP_SEGMENTS = new Set([
  "local",
  "work",
  ".agents",
  ".claude",
  ".codex",
  ".aws",
  ".ninode",
  ".git",
]);

const CREDENTIAL_SEGMENT =
  /^(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.ssh|id_(?:rsa|dsa|ecdsa|ed25519)(?:[-_][^.]+)?)$|\.(?:crt|pem|key|p12|pfx|ppk)$/i;

// The parts of a product in the designer's workspace that the phone loads. Its notes, knowledge,
// handoffs, archived projects and anything else kept in the folder stay private.
const SERVED_PROFILE_FOLDERS = new Set(["app", "design-system", "assets"]);

// What Vite tries when an address names a module without its extension, or a folder.
const MODULE_EXTENSIONS = [".mjs", ".js", ".mts", ".ts", ".jsx", ".tsx", ".json", ".vue"];
const MODULE_INDEXES = MODULE_EXTENSIONS.map((ext) => "index" + ext);

const inside = (abs, base) => abs === base || abs.startsWith(base + path.sep);

/** Escape a folder path for use inside a glob pattern. */
const escapeGlob = (text) => text.replace(/[\\*?[\]{}()!+@|^$]/g, "\\$&");

export function isLoopbackHostHeader(hostHeader) {
  if (typeof hostHeader !== "string" || !hostHeader) return false;
  let host = hostHeader.trim().toLowerCase();
  if (host.startsWith("[")) {
    const end = host.indexOf("]");
    if (end < 0) return false;
    host = host.slice(0, end + 1);
  } else {
    const colon = host.indexOf(":");
    if (colon >= 0) host = host.slice(0, colon);
  }
  return LOOPBACK_HOSTS.has(host);
}

function decodeSafely(raw) {
  let current = raw;
  for (let i = 0; i < 4; i++) {
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) break;
      current = decoded;
    } catch {
      return null;
    }
  }
  return current;
}

/**
 * Determine whether a request URL targets a path that is private to the local
 * project (covers normal URLs, /@fs/ URLs, directory listings, symlinks, etc.).
 */
export function isPrivateRequestUrl(rawUrl, rootDir) {
  // The canonical, on-disk spelling of the root, so a request in other letter case on a
  // case-insensitive disk (macOS, Windows) is still recognised for what it is.
  const realRoot = fs.realpathSync.native(rootDir);
  const pathOnly = String(rawUrl || "/").split(/[?#]/)[0];
  const decoded = decodeSafely(pathOnly);
  if (decoded === null || decoded.includes("\0")) return true;

  let candidateAbs;
  if (decoded.startsWith("/@fs/")) {
    candidateAbs = path.resolve("/" + decoded.slice("/@fs/".length));
  } else {
    const trimmed = decoded.replace(/^\/+/, "");
    candidateAbs = path.resolve(realRoot, trimmed);
  }

  // Block anything escaping workspace root
  if (candidateAbs !== realRoot && !candidateAbs.startsWith(realRoot + path.sep)) {
    return true;
  }

  // Check logical relative path segments first. Compared in lower case: macOS and Windows disks
  // ignore letter case, so /Workspace/… reaches the same file as /workspace/….
  const checkRel = (relPath) => {
    const clean = relPath.split(path.sep).join("/").replace(/^\/+|\/+$/g, "");
    if (!clean) return false;
    const parts = clean.split("/").map((p) => p.toLowerCase());
    if (parts.some((p) => p === ".." || p === ".git" || CREDENTIAL_SEGMENT.test(p))) return true;
    if (PRIVATE_TOP_SEGMENTS.has(parts[0])) return true;
    if (parts[0] === ".md" && (parts[1] === "owner" || parts[1] === "project")) return true;
    // The old flat projects/ folder is moved into the workspace (scripts/migrate-workspace.mjs).
    if (parts[0] === "projects") return true;
    if (parts[0] === "workspace") {
      // Served, and nothing else: a profile's app, design system and pictures, and a project's
      // pages/** and assets/**. Setups, project notes, knowledge, archived projects, handoffs,
      // preferences and any other file a designer keeps in the workspace stay private.
      if (parts[1] !== "profiles" && parts[1] !== "author-samples") return true;
      if (parts.length < 4 || !SLUG_PATTERN.test(parts[2])) return true;
      if (parts[3] === "projects") {
        if (parts.length < 7 || !SLUG_PATTERN.test(parts[4])) return true;
        if (parts[5] !== "pages" && parts[5] !== "assets") return true;
      } else if (parts[1] === "author-samples" || !SERVED_PROFILE_FOLDERS.has(parts[3])) {
        return true;
      }
    }
    // Local saved setups and scratch folders inside shipped sample projects stay private too.
    if (parts[0] === "samples" && parts[2] === "projects" && (parts[4] === "setup.json" || parts[4] === "local")) {
      return true;
    }
    return false;
  };

  const logicalRel = path.relative(realRoot, candidateAbs);
  if (checkRel(logicalRel)) return true;

  // A file that exists is judged by where it really is: no symlinks, nothing outside the root,
  // nothing private once links are resolved, and no hard-linked copies of other files inside the
  // workspace or public/ (a hard link can make a private file look like an ordinary picture).
  const inspect = (abs) => {
    const stat = fs.lstatSync(abs, { throwIfNoEntry: false });
    if (!stat) return false;
    if (stat.isSymbolicLink()) return true;
    let realTarget;
    try {
      realTarget = fs.realpathSync.native(abs);
    } catch {
      return true;
    }
    if (!inside(realTarget, realRoot)) return true;
    const realRel = path.relative(realRoot, realTarget);
    if (checkRel(realRel)) return true;
    const top = realRel.split(path.sep)[0].toLowerCase();
    // Refuse directory listings inside the workspace.
    if (stat.isDirectory() && (top === "projects" || top === "workspace")) return true;
    if (stat.isFile() && stat.nlink > 1 && (top === "workspace" || top === "public")) return true;
    return false;
  };

  const base = fs.lstatSync(candidateAbs, { throwIfNoEntry: false });
  if (inspect(candidateAbs)) return true;
  // An address without its extension, or naming a folder, is resolved by Vite to another file:
  // check every file it could become.
  if (!base || base.isDirectory()) {
    for (const ext of MODULE_EXTENSIONS) if (inspect(candidateAbs + ext)) return true;
    for (const index of MODULE_INDEXES) if (inspect(path.join(candidateAbs, index))) return true;
  }

  // An ordinary address is also served from public/ when the file is there.
  if (!decoded.startsWith("/@fs/")) {
    const publicRoot = path.join(realRoot, "public");
    const publicAbs = path.resolve(publicRoot, decoded.replace(/^\/+/, ""));
    if (publicAbs !== publicRoot && inside(publicAbs, publicRoot)) {
      const rootStat = fs.lstatSync(publicRoot, { throwIfNoEntry: false });
      const stat = fs.lstatSync(publicAbs, { throwIfNoEntry: false });
      if (rootStat && stat) {
        if (rootStat.isSymbolicLink() || stat.isSymbolicLink()) return true;
        let realTarget;
        try {
          realTarget = fs.realpathSync.native(publicAbs);
        } catch {
          return true;
        }
        if (!inside(realTarget, fs.realpathSync.native(publicRoot))) return true;
        const parts = path.relative(publicRoot, publicAbs).split(path.sep);
        if (parts.some((p) => p === ".." || CREDENTIAL_SEGMENT.test(p) || p.toLowerCase() === ".git")) {
          return true;
        }
        if (stat.isFile() && stat.nlink > 1) return true;
      }
    }
  }
  return false;
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(payload));
}

export function assertTrustHeaders(req) {
  const host = req.headers.host;
  if (!isLoopbackHostHeader(host)) {
    throw new ProjectError(403, "Requests must target loopback host.");
  }
  if (req.headers["x-studio-request"] !== "1") {
    throw new ProjectError(403, "Missing required workbench request header.");
  }
  const secFetchSite = req.headers["sec-fetch-site"];
  if (secFetchSite !== undefined && secFetchSite !== "same-origin") {
    throw new ProjectError(403, "Cross-origin requests are not allowed.");
  }
  const origin = req.headers.origin;
  const method = (req.method || "GET").toUpperCase();
  if (method === "PUT" && !origin) {
    throw new ProjectError(403, "Origin header is required for writes.");
  }
  if (origin !== undefined) {
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new ProjectError(403, "Invalid Origin header.");
    }
    const expectedScheme = req.socket?.encrypted ? "https:" : "http:";
    if (parsed.protocol !== expectedScheme || parsed.host.toLowerCase() !== host.toLowerCase()) {
      throw new ProjectError(403, "Origin must match the local server host and scheme.");
    }
  }
  if (method === "PUT") {
    const contentType = String(req.headers["content-type"] || "").toLowerCase();
    if (!contentType.startsWith("application/json")) {
      throw new ProjectError(415, "Writes require Content-Type: application/json.");
    }
  }
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_DOC_BYTES) {
      throw new ProjectError(413, "Request payload exceeds limit.");
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8");
  try {
    return JSON.parse(text);
  } catch {
    throw new ProjectError(400, "Request body must be valid JSON.");
  }
}

export default function studioProjectsPlugin() {
  let rootDir = process.cwd();
  const timers = new Map();

  function scheduleCheckpoint(slug) {
    if (!SLUG_PATTERN.test(slug)) return;
    const pauseMarker = path.join(rootDir, ".ninode/local/pause-project-checkpoints");
    if (fs.existsSync(pauseMarker)) return;
    clearTimeout(timers.get(slug));
    timers.set(
      slug,
      setTimeout(() => {
        timers.delete(slug);
        if (fs.existsSync(pauseMarker)) return;
        let dir;
        try {
          dir = resolveProjectDir(rootDir, slug, { mustExist: true });
        } catch {
          return;
        }
        try {
          checkpointDesign(dir);
        } catch {
          // Automatic versioning pauses safely if foreign files are staged.
        }
      }, 650),
    );
  }

  async function resolveValidationForProject(server, slug) {
    const doc = readProjectDocument(rootDir, slug);
    const productId = doc.project.product;
    const packFile = `/${productDir(rootDir, productId) ?? `src/products/${productId}`}/pack.ts`;
    let validRoutes;
    let validPresets;
    let validateData;
    if (fs.existsSync(path.join(rootDir, packFile))) {
      try {
        const mod = await server.ssrLoadModule(packFile);
        const pack = mod.default;
        validRoutes = new Set([
          ...(pack.rootScreens ?? []).map((r) => r.id),
          ...(pack.domains ?? []).flatMap((d) => (d.routes ?? []).map((r) => r.id)),
          ...(pack.featureRoutes ?? []).map((r) => r.id),
          ...(doc.project.pages ?? []).map((p) => p.id),
        ]);
        validPresets = new Set((pack.data?.presets ?? []).map((p) => p.id));
        if (typeof pack.data?.validate === "function") {
          validateData = (input) => pack.data.validate(input);
        }
      } catch {
        // Fallback to static route metadata if SSR module load is unavailable.
      }
    }
    if (!validRoutes) {
      const product = listInstalledProducts(rootDir).find((p) => p.id === productId);
      validRoutes = new Set([
        ...(product?.routes ?? []),
        ...(doc.project.pages ?? []).map((p) => p.id),
      ]);
    }
    return { validRoutes, validPresets, validateData };
  }

  return {
    name: "ninode-studio-projects",
    apply: "serve",
    config(userConfig) {
      const root = path.resolve(userConfig.root || process.cwd());
      let realRoot = root;
      try {
        realRoot = fs.realpathSync.native(root);
      } catch {
        // A root that does not exist yet keeps its given path.
      }
      // Vite matches these against absolute paths, ignoring letter case, so each private folder
      // is spelled from the root, both as given and as its real path when a link leads to it.
      // The request check below is the main wall; this is a second.
      const roots = [...new Set([root, realRoot])].map((dir) => escapeGlob(dir.split(path.sep).join("/")));
      const under = (rel) => roots.map((dir) => `${dir}/${rel}`);
      return {
        server: {
          fs: {
            strict: true,
            allow: [root],
            deny: [
              ".env",
              ".env.*",
              "*.{crt,pem,key,p12,pfx,ppk}",
              "**/.git/**",
              ...["local", "work", ".agents", ".claude", ".codex", ".aws", ".ninode", "projects"].flatMap(
                (dir) => under(`${dir}/**`),
              ),
              ...[
                ".md/owner/**",
                ".md/project/**",
                "workspace/USER_PREFERENCES.md",
                "workspace/*/*/handoffs/**",
                "workspace/*/*/archived/**",
                "workspace/*/*/knowledge/**",
                "workspace/*/*/projects/*/setup.json",
                "workspace/*/*/projects/*/project.json",
                "workspace/*/*/projects/*/.md/**",
                "workspace/*/*/projects/*/merged/**",
              ].flatMap(under),
            ],
          },
        },
      };
    },
    configResolved(config) {
      rootDir = config.root;
    },
    handleHotUpdate({ file, server }) {
      const rel = path.relative(rootDir, file).split(path.sep).join("/");
      const match = /^(?:workspace\/(?:profiles|author-samples)\/[^/]+\/projects|samples\/[^/]+\/projects)\/([^/]+)\/(.+)$/.exec(rel);
      if (!match) return;
      const [, slug, inner] = match;
      if (designPath(inner)) scheduleCheckpoint(slug);
      // Swallow HMR reloads for project JSON and Markdown so saving never resets the phone.
      if (inner.endsWith(".json") || inner.endsWith(".md")) {
        server.ws.send({
          type: "custom",
          event: "studio:project-changed",
          data: { slug, file: inner },
        });
        return [];
      }
    },
    configureServer(server) {
      // A project that appears or goes (made, copied, archived, brought back by the agent): tell
      // the studio, so its project menu shows it at once. Edits inside a project come through
      // handleHotUpdate above.
      server.watcher.on("all", (event, file) => {
        if (event !== "add" && event !== "unlink") return;
        const rel = path.relative(rootDir, file).split(path.sep).join("/");
        const match =
          /^(?:workspace\/(?:profiles|author-samples)\/[^/]+\/(?:projects|archived)|samples\/[^/]+\/projects)\/([^/]+)\/project\.json$/.exec(rel);
        if (!match) return;
        server.ws.send({
          type: "custom",
          event: "studio:project-changed",
          data: { slug: match[1], file: "project.json" },
        });
      });
      const releasePath = path.join(rootDir, "release.config.json");
      const masterVersion = fs.existsSync(releasePath)
        ? JSON.parse(fs.readFileSync(releasePath, "utf8")).version
        : "0.1.0";

      // 0. "Start Ninode Tutorial": `npm run tour` asks here, and every open studio tab starts the
      //    tour again from the start page.
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url || "/").split("?")[0];
        if (pathname !== "/__studio/tour") return next();
        try {
          assertTrustHeaders(req);
          if ((req.method || "GET").toUpperCase() !== "POST") {
            return sendJson(res, 405, { error: "Use POST." });
          }
          server.ws.send({ type: "custom", event: "studio:start-tour", data: {} });
          return sendJson(res, 200, { ok: true });
        } catch (error) {
          if (error instanceof ProjectError) return sendJson(res, error.status, { error: error.message });
          return sendJson(res, 500, { error: "Internal studio helper error." });
        }
      });

      // 1. Project save helper API under /__studio/projects
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || "/";
        const pathname = rawUrl.split("?")[0];
        if (pathname !== "/__studio/projects" && !pathname.startsWith("/__studio/projects/")) {
          return next();
        }
        try {
          assertTrustHeaders(req);
          const method = (req.method || "GET").toUpperCase();
          const tail = pathname.slice("/__studio/projects".length).replace(/^\/+|\/+$/g, "");
          const parts = tail ? tail.split("/").map((p) => decodeURIComponent(p)) : [];

          if (method === "GET" && parts.length === 0) {
            return sendJson(res, 200, {
              master: { version: masterVersion },
              projects: listProjects(rootDir),
              archived: listArchivedProjects(rootDir),
            });
          }
          if (method === "GET" && parts.length === 1) {
            return sendJson(res, 200, readProjectDocument(rootDir, parts[0]));
          }
          if (method === "PUT" && parts.length === 2 && parts[1] === "setup.json") {
            const body = await readJsonBody(req);
            const validation = await resolveValidationForProject(server, parts[0]);
            const result = saveSetupDocument(rootDir, parts[0], body, validation);
            return sendJson(res, 200, result);
          }
          if (method === "PUT" && parts.length === 2 && parts[1] === "project.json") {
            const body = await readJsonBody(req);
            const result = renameProjectManifest(rootDir, parts[0], body);
            scheduleCheckpoint(parts[0]);
            return sendJson(res, 200, result);
          }
          return sendJson(res, 405, { error: "Method or endpoint not allowed." });
        } catch (error) {
          if (error instanceof ProjectError) {
            return sendJson(res, error.status, { error: error.message });
          }
          return sendJson(res, 500, { error: "Internal studio helper error." });
        }
      });

      // 2. Private-path boundary across ordinary URLs, /@fs/, directory fallbacks, and symlinks.
      //    Every address is checked, /__studio/… included: the helpers above have already
      //    answered their own exact addresses, and /__studio/../ must not slip past.
      server.middlewares.use((req, res, next) => {
        const url = req.url || "/";
        if (isPrivateRequestUrl(url, rootDir)) {
          res.statusCode = 403;
          res.setHeader("content-type", "text/plain; charset=utf-8");
          res.end("This file is private to the local project.");
          return;
        }
        next();
      });

      server.httpServer?.on("close", () => {
        for (const t of timers.values()) clearTimeout(t);
        timers.clear();
      });
    },
  };
}
