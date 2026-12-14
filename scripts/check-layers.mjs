// Guards the line between the three parts of the studio (docs/ARCHITECTURE.md):
//   Platform  src/platform   how the phone behaves, the same for every app
//   Workbench src/studio     the tool around the phone
//   Source    one app's own look, screens, data, flows (src/products, src/design-systems, samples)
// A rule in a note can be skipped; this one fails the checks.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AUTHOR_SAMPLES_HOME, listDesignSystems, listProducts, SOURCE_HOMES } from "./source-paths.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rel = (p) => path.relative(root, p).split(path.sep).join("/");

const SOURCE_ROOTS = [
  "src/products/",
  "src/design-systems/",
  ...SOURCE_HOMES.map((home) => home + "/"),
  AUTHOR_SAMPLES_HOME + "/",
];
/** The two lists every part may read to find the installed Sources. */
const REGISTRIES = new Set(["src/products/index.ts", "src/design-systems/index.ts"]);
function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|vue|mjs|js|css)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const partOf = (file) =>
  file.startsWith("src/platform/")
    ? "platform"
    : file.startsWith("src/studio/")
      ? "workbench"
      : SOURCE_ROOTS.some((r) => file.startsWith(r)) && !REGISTRIES.has(file)
        ? "source"
        : "other";

/** The Sources installed, by id: names no Platform or Workbench file may spell out. */
const sourceIds = new Set(
  [...listProducts(root), ...listDesignSystems(root)].map((s) => s.id).filter((id) => id !== "blank" && id !== "starter"),
);

const SPEC = /(?:\bfrom\s*|\bimport\s*\(?\s*|@import\s+)(["'])([^"'\n]+)\1/g;
const problems = [];
const files = ["src", ...SOURCE_HOMES, AUTHOR_SAMPLES_HOME].flatMap((d) => walk(path.join(root, d)));

for (const abs of files) {
  const file = rel(abs);
  const part = partOf(file);
  if (part === "other") continue;
  const text = fs.readFileSync(abs, "utf8");

  for (const match of text.matchAll(SPEC)) {
    const spec = match[2];
    if (!spec.startsWith(".")) continue;
    const target = rel(path.resolve(path.dirname(abs), spec.split("?")[0]));
    const targetPart = partOf(target + "/x");

    if (part === "source") {
      // A Source uses the Platform through its front door only, and never the Workbench.
      if (target.startsWith("src/platform/") && !target.startsWith("src/platform/app/")) {
        problems.push(`${file}: a Source may import only src/platform/app, not ${target}`);
      }
      if (targetPart === "workbench") problems.push(`${file}: a Source may not import the Workbench (${target})`);
      if (target.startsWith("src/runtime/")) {
        problems.push(`${file}: src/runtime is an old address kept for saved projects; import ${target.replace("src/runtime/", "src/platform/app/")}`);
      }
    } else {
      // Platform and Workbench reach Sources only through the two registries.
      const isRegistry = REGISTRIES.has(target + ".ts") || REGISTRIES.has(target + "/index.ts") || REGISTRIES.has(target);
      if (SOURCE_ROOTS.some((r) => (target + "/").startsWith(r)) && !isRegistry) {
        problems.push(`${file}: the ${part === "platform" ? "Platform" : "Workbench"} may not import a Source directly (${target})`);
      }
      if (part === "platform" && targetPart === "workbench") {
        problems.push(`${file}: the Platform may not import the Workbench (${target})`);
      }
    }
  }

  if (part !== "source") {
    // ...and never spell out one Source's name to treat it specially.
    for (const id of sourceIds) {
      const named = new RegExp(`(["'\`])${id.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\1`);
      if (named.test(text)) problems.push(`${file}: names the Source "${id}"; the Platform and Workbench treat every Source alike`);
    }
  }
}

if (problems.length) {
  console.error(`Layer check failed (${problems.length}):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`Layer check passed (${files.length} files; Platform, Workbench and Sources keep to their side).`);
