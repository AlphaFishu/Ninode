import { listProducts } from "./source-paths.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function isPortableRelPath(p) {
  if (typeof p !== "string" || !p.trim()) return false;
  if (p.startsWith("/") || p.startsWith("~") || /^[A-Za-z]:[\\/]/.test(p)) return false;
  const parts = p.split("/");
  if (parts.some((part) => part === ".." || part === "")) return false;
  if (p.includes("\\")) return false;
  return true;
}

/** Repo-relative folder of a product's knowledge: beside the Source when it has its own folder. */
function knowledgeRel(rootDir, productId) {
  const own = listProducts(rootDir).find((p) => p.id === productId)?.knowledge;
  return own && fs.existsSync(path.join(rootDir, own)) ? own : `.md/products/${productId}`;
}

function listKnowledgeProducts(rootDir, { includeTemplate = false } = {}) {
  const base = path.join(rootDir, ".md/products");
  const shared = fs.existsSync(base)
    ? fs
        .readdirSync(base, { withFileTypes: true })
        .filter((d) => d.isDirectory() && (includeTemplate || d.name !== "_template"))
        .map((d) => d.name)
    : [];
  const own = listProducts(rootDir)
    .filter((p) => !p.knowledge.startsWith(".md/") && fs.existsSync(path.join(rootDir, p.knowledge)))
    .map((p) => p.id);
  return [...new Set([...shared, ...own])].sort();
}

function resolveProductId(rootDir, requested) {
  const products = listKnowledgeProducts(rootDir);
  if (requested) {
    if (!products.includes(requested)) {
      throw new Error(`Unknown product knowledge folder "${requested}".`);
    }
    return requested;
  }
  const nonBlank = products.filter((p) => p !== "blank");
  if (nonBlank.length === 1) return nonBlank[0];
  if (products.length === 1) return products[0];
  if (nonBlank.length > 1) {
    throw new Error(`Multiple products found (${nonBlank.join(", ")}); pass --product <id>.`);
  }
  throw new Error("No product knowledge folders found under .md/products/.");
}

function loadProductKnowledge(rootDir, productId) {
  const dir = path.join(rootDir, knowledgeRel(rootDir, productId));
  const catalogPath = path.join(dir, "sources/catalog.json");
  const decisionsPath = path.join(dir, "sources/decisions/index.json");
  const refIndexPath = path.join(dir, "sources/reference-index.json");
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  const decisions = JSON.parse(fs.readFileSync(decisionsPath, "utf8"));
  const references = fs.existsSync(refIndexPath)
    ? JSON.parse(fs.readFileSync(refIndexPath, "utf8"))
    : { schemaVersion: 1, references: [] };
  return { dir, catalog, decisions, references };
}

/** Every file under a folder, as repo-relative paths. */
function walk(rootDir, rel) {
  const dir = path.join(rootDir, rel);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const child = `${rel}/${entry.name}`;
    return entry.isDirectory() ? walk(rootDir, child) : [child];
  });
}

/** The members declared at the top level of `export interface <name> { … }`. */
function interfaceMembers(source, name) {
  const start = source.indexOf(`export interface ${name}`);
  if (start < 0) return [];
  const end = source.indexOf("\n}", start);
  const members = [];
  for (const line of source.slice(start, end < 0 ? undefined : end).split("\n")) {
    const match = /^  ([A-Za-z_][A-Za-z0-9_]*)\??:/.exec(line);
    if (match) members.push(match[1]);
  }
  return [...new Set(members)];
}

/**
 * What the studio has that no page explains. Read from the code, so nobody has to remember what
 * exists: every platform file and every workbench file, every member of the door a page uses
 * (`StudioContext`) and every member of the OS controller must be named in a page that ships. A
 * new part therefore fails the knowledge check until a page says how it works.
 */
export function knowledgeCoverage(rootDir) {
  const missing = { files: [], door: [], os: [] };
  if (!fs.existsSync(path.join(rootDir, "src/platform"))) return { checked: false, missing };
  const pages = [
    ...walk(rootDir, ".md/platform"),
    ...walk(rootDir, ".md/workbench"),
    ...walk(rootDir, ".md/os-patterns"),
    ...walk(rootDir, "docs").filter((file) => file !== "docs/VALIDATION.md" && !file.startsWith("docs/validation/")),
  ].filter((file) => file.endsWith(".md") && fs.existsSync(path.join(rootDir, file)));
  const text = pages.map((file) => fs.readFileSync(path.join(rootDir, file), "utf8")).join("\n");
  const named = (word) =>
    new RegExp(`(^|[^A-Za-z0-9_])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-z0-9_]|$)`).test(text);

  for (const file of [...walk(rootDir, "src/platform"), ...walk(rootDir, "src/studio")]) {
    const base = path.basename(file);
    if (!/\.(ts|vue|css|mjs)$/.test(base)) continue;
    // An index file is covered by its folder being named; a component by its name alone.
    const covered =
      base === "index.ts"
        ? text.includes(`${path.basename(path.dirname(file))}/`)
        : named(base) || (base.endsWith(".vue") && named(base.slice(0, -4)));
    if (!covered) missing.files.push(file);
  }
  const read = (file) => fs.readFileSync(path.join(rootDir, file), "utf8");
  for (const member of interfaceMembers(read("src/platform/app/context.ts"), "StudioContext"))
    if (!named(member)) missing.door.push(member);
  for (const member of interfaceMembers(read("src/platform/os/os.ts"), "OsController"))
    if (!named(member)) missing.os.push(member);
  return { checked: true, pages: pages.length, missing };
}

function coverageReport(rootDir) {
  const { checked, pages, missing } = knowledgeCoverage(rootDir);
  if (!checked) return "No platform here to cover.";
  const lines = [];
  if (missing.files.length) lines.push(`Files no page names:\n  ${missing.files.join("\n  ")}`);
  if (missing.door.length) lines.push(`Members of the door (StudioContext) no page names:\n  ${missing.door.join(", ")}`);
  if (missing.os.length) lines.push(`Members of the OS controller no page names:\n  ${missing.os.join(", ")}`);
  return lines.length
    ? lines.join("\n")
    : `Coverage complete: every platform and workbench file and member is named in one of ${pages} pages.`;
}

export function checkKnowledge(rootDir) {
  const errors = [];
  const folders = listKnowledgeProducts(rootDir, { includeTemplate: true });
  if (!folders.length) {
    errors.push("No folders found under .md/products/.");
    return { ok: false, errors };
  }

  for (const id of folders) {
    const where = knowledgeRel(rootDir, id);
    const base = path.join(rootDir, where);
    const catalogPath = path.join(base, "sources/catalog.json");
    const decisionsPath = path.join(base, "sources/decisions/index.json");
    const refIndexPath = path.join(base, "sources/reference-index.json");
    const isWorkspaceProfile = where.startsWith("workspace/profiles/");

    // Designer workspace profiles only need a README.md to start (no 8-file boilerplate ceremony
    // before building rough screens). Structured source JSON files are still validated whenever
    // present; shipped templates and samples keep the full structure.
    const requiredFiles = isWorkspaceProfile
      ? ["README.md"]
      : [
          "README.md",
          "icons.md",
          "sources/README.md",
          "sources/catalog.json",
          "sources/decisions/index.json",
          "sources/reference-index.json",
          "sources/record-template.md",
          "sources/recheck.md",
        ];

    for (const required of requiredFiles) {
      if (!fs.existsSync(path.join(base, required))) {
        errors.push(`${where}: missing required file ${required}`);
      }
    }
    if (!fs.existsSync(catalogPath) && !fs.existsSync(decisionsPath)) continue;
    if (fs.existsSync(catalogPath) !== fs.existsSync(decisionsPath)) {
      if (!isWorkspaceProfile) continue;
    }

    let catalog = { schemaVersion: 1, features: [] };
    let decisions = { schemaVersion: 1, decisions: [] };
    if (fs.existsSync(catalogPath)) {
      try {
        catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
      } catch (error) {
        errors.push(`${where}/sources/catalog.json: invalid JSON (${error.message})`);
        continue;
      }
    }
    if (fs.existsSync(decisionsPath)) {
      try {
        decisions = JSON.parse(fs.readFileSync(decisionsPath, "utf8"));
      } catch (error) {
        errors.push(`${where}/sources/decisions/index.json: invalid JSON (${error.message})`);
        continue;
      }
    }
    if (fs.existsSync(refIndexPath)) {
      try {
        const refs = JSON.parse(fs.readFileSync(refIndexPath, "utf8"));
        if (refs.schemaVersion !== 1 || !Array.isArray(refs.references)) {
          errors.push(`${where}/sources/reference-index.json: invalid schema.`);
        }
      } catch (error) {
        errors.push(`${where}/sources/reference-index.json: invalid JSON (${error.message})`);
      }
    }

    if (catalog.schemaVersion !== 1 || !Array.isArray(catalog.features)) {
      errors.push(`${where}/sources/catalog.json: expected schemaVersion 1 and features[].`);
      continue;
    }
    if (decisions.schemaVersion !== 1 || !Array.isArray(decisions.decisions)) {
      errors.push(`${where}/sources/decisions/index.json: expected schemaVersion 1 and decisions[].`);
      continue;
    }

    const featureIds = new Set();
    for (const feature of catalog.features) {
      if (!feature.id || typeof feature.id !== "string") {
        errors.push(`${where}: feature missing string id.`);
        continue;
      }
      if (featureIds.has(feature.id)) {
        errors.push(`${where}: duplicate feature id "${feature.id}".`);
      }
      featureIds.add(feature.id);

      const pathsToCheck = [
        feature.record,
        ...(feature.codePaths ?? []),
        ...(feature.notes ?? []),
      ].filter((p) => p !== undefined);

      for (const relPath of pathsToCheck) {
        if (!isPortableRelPath(relPath)) {
          errors.push(`${where}: non-portable path "${relPath}" in feature "${feature.id}".`);
        } else if (!fs.existsSync(path.join(rootDir, relPath))) {
          errors.push(`${where}: path "${relPath}" in feature "${feature.id}" does not exist.`);
        }
      }
    }

    const decisionIds = new Set();
    for (const decision of decisions.decisions) {
      if (!decision.id || typeof decision.id !== "string") {
        errors.push(`${where}: decision missing string id.`);
        continue;
      }
      if (decisionIds.has(decision.id)) {
        errors.push(`${where}: duplicate decision id "${decision.id}".`);
      }
      decisionIds.add(decision.id);

      for (const fId of decision.features ?? []) {
        if (!featureIds.has(fId)) {
          errors.push(`${where}: decision "${decision.id}" references unknown feature "${fId}".`);
        }
      }
      const dPaths = [decision.record, ...(decision.codePaths ?? [])].filter((p) => p !== undefined);
      for (const relPath of dPaths) {
        if (!isPortableRelPath(relPath)) {
          errors.push(`${where}: non-portable path "${relPath}" in decision "${decision.id}".`);
        } else if (!fs.existsSync(path.join(rootDir, relPath))) {
          errors.push(`${where}: path "${relPath}" in decision "${decision.id}" does not exist.`);
        }
      }
      for (const src of decision.sources ?? []) {
        if (!src || !["design", "document", "code"].includes(src.kind) || !src.id || !src.observedAt) {
          errors.push(
            `${where}: decision "${decision.id}" has incomplete source locator metadata.`,
          );
        }
      }
    }
  }

  // A page that ships is listed in the index, and in the index the release ships in its place:
  // a page no index names is a page no agent is told to read.
  for (const index of [".md/README.md", "scripts/release/templates/knowledge.md"]) {
    if (!fs.existsSync(path.join(rootDir, index))) continue;
    const listed = fs.readFileSync(path.join(rootDir, index), "utf8");
    for (const folder of ["platform", "workbench", "os-patterns"]) {
      for (const page of walk(rootDir, `.md/${folder}`)) {
        const link = page.slice(".md/".length);
        if (page.endsWith(".md") && !listed.includes(`(${link})`))
          errors.push(`${index} does not list ${link}.`);
      }
    }
  }

  const { missing } = knowledgeCoverage(rootDir);
  for (const file of missing.files) errors.push(`No knowledge page names the file ${file}.`);
  for (const member of missing.door)
    errors.push(`No knowledge page names "${member}", a member of the door (StudioContext).`);
  for (const member of missing.os)
    errors.push(`No knowledge page names "${member}", a member of the OS controller.`);

  return { ok: errors.length === 0, errors, checkedCount: folders.length };
}

export function runKnowledgeCli(rootDir, argv) {
  let productArg;
  const positional = [];
  const flags = new Map();

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--product") productArg = argv[++i];
    else if (arg === "--check") flags.set("check", true);
    else if (arg === "--coverage") flags.set("coverage", true);
    else if (arg === "--brief") flags.set("brief", argv[++i]);
    else if (arg === "--decisions") {
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        flags.set("decisions", argv[++i]);
      } else {
        flags.set("decisions", "");
      }
    } else if (arg === "--decision") flags.set("decision", argv[++i]);
    else if (arg === "--search") flags.set("search", argv[++i]);
    else positional.push(arg);
  }

  if (flags.has("coverage")) return coverageReport(rootDir);

  if (flags.has("check")) {
    const result = checkKnowledge(rootDir);
    if (!result.ok) {
      throw new Error(result.errors.join("\n"));
    }
    return `Knowledge check passed (${result.checkedCount} product knowledge folder(s)).`;
  }

  const productId = resolveProductId(rootDir, productArg);
  const { catalog, decisions } = loadProductKnowledge(rootDir, productId);

  if (flags.has("brief")) {
    const key = flags.get("brief");
    const feature = catalog.features.find((f) => f.id === key);
    if (!feature) throw new Error(`Unknown feature key "${key}" in product "${productId}".`);
    const related = decisions.decisions.filter((d) => (d.features ?? []).includes(key));
    const lines = [
      `# ${feature.title} (${feature.id})`,
      `Record: ${feature.record}`,
      `Code paths: ${(feature.codePaths ?? []).join(", ") || "(none)"}`,
      "",
      "Decisions:",
      ...(related.length
        ? related.map((d) => `- [${d.id}] ${d.question} -> ${d.verdict} (${d.basis})`)
        : ["- (none recorded)"]),
    ];
    return lines.join("\n");
  }

  if (flags.has("decisions")) {
    const filterKey = flags.get("decisions");
    const list = filterKey
      ? decisions.decisions.filter((d) => (d.features ?? []).includes(filterKey))
      : decisions.decisions;
    if (!list.length) return "No decisions recorded.";
    return list.map((d) => `${d.id}\t${(d.features ?? []).join(",")}\t${d.verdict}`).join("\n");
  }

  if (flags.has("decision")) {
    const id = flags.get("decision");
    const found = decisions.decisions.find((d) => d.id === id);
    if (!found) throw new Error(`Unknown decision "${id}" in product "${productId}".`);
    return JSON.stringify(found, null, 2);
  }

  if (flags.has("search")) {
    const term = String(flags.get("search") || "").toLowerCase();
    const matches = [];
    for (const f of catalog.features) {
      if (`${f.id} ${f.title}`.toLowerCase().includes(term)) {
        matches.push(`feature\t${f.id}\t${f.title}`);
      }
    }
    for (const d of decisions.decisions) {
      if (`${d.id} ${d.question} ${d.verdict}`.toLowerCase().includes(term)) {
        matches.push(`decision\t${d.id}\t${d.verdict}`);
      }
    }
    return matches.length ? matches.join("\n") : "No matches.";
  }

  if (positional.length === 1) {
    const key = positional[0];
    const feature = catalog.features.find((f) => f.id === key);
    if (!feature) throw new Error(`Unknown feature key "${key}" in product "${productId}".`);
    return fs.readFileSync(path.join(rootDir, feature.record), "utf8");
  }

  if (!catalog.features.length) return `No features recorded yet for product "${productId}".`;
  return catalog.features.map((f) => `${f.id}\t${f.title}`).join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  try {
    console.log(runKnowledgeCli(rootDir, process.argv.slice(2)));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
