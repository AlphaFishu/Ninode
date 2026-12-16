// Guards the line between the three parts of the studio (docs/ARCHITECTURE.md):
//   Platform  src/platform   how the phone behaves, the same for every app
//   Workbench src/studio     the tool around the phone
//   Source    one app's own look, screens, data, flows (src/products, src/design-systems, samples)
// A rule in a note can be skipped; this one fails the checks.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import postcss from "postcss";
import { parse as parseSfc } from "@vue/compiler-sfc";
import { AUTHOR_SAMPLES_HOME, listDesignSystems, listProducts, SOURCE_HOMES } from "./source-paths.mjs";

const SOURCE_ROOTS = [
  "src/products/",
  "src/design-systems/",
  ...SOURCE_HOMES.map((home) => home + "/"),
  AUTHOR_SAMPLES_HOME + "/",
];

/** The two lists every part may read to find the installed Sources. */
const REGISTRIES = new Set(["src/products/index.ts", "src/design-systems/index.ts"]);
/** Sole Workbench loader allowed to glob project pages in dev (docs/ARCHITECTURE.md Rule 2). */
const PROJECT_PAGE_GLOB_LOADER = "src/studio/projects/pages.ts";
const ALLOWED_PROJECT_GLOB =
  /^(?:\/)?(?:samples|workspace\/profiles|workspace\/author-samples)\/\*\/projects\/\*\/pages\/\*\/\*\.vue$/;

function rel(root, p) {
  return path.relative(root, p).split(path.sep).join("/");
}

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

function partOf(file) {
  if (file.startsWith("src/platform/")) return "platform";
  if (file.startsWith("src/studio/")) return "workbench";
  if (SOURCE_ROOTS.some((r) => file.startsWith(r)) && !REGISTRIES.has(file)) return "source";
  return "other";
}

function isImportMetaGlob(expr) {
  return (
    ts.isPropertyAccessExpression(expr) &&
    (expr.name.text === "glob" || expr.name.text === "globEager") &&
    ts.isMetaProperty(expr.expression) &&
    expr.expression.keywordToken === ts.SyntaxKind.ImportKeyword &&
    expr.expression.name.text === "meta"
  );
}

function collectImportsFromTs(sourceText, filename) {
  const sf = ts.createSourceFile(filename, sourceText, ts.ScriptTarget.Latest, true);
  const specifiers = [];
  const pushStringOrArray = (arg, isGlob) => {
    if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) {
      specifiers.push({ spec: arg.text, isGlob });
    } else if (ts.isArrayLiteralExpression(arg)) {
      for (const el of arg.elements) {
        if (ts.isStringLiteral(el) || ts.isNoSubstitutionTemplateLiteral(el)) {
          specifiers.push({ spec: el.text, isGlob });
        }
      }
    }
  };
  const visit = (node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      specifiers.push({ spec: node.moduleSpecifier.text, isGlob: false });
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      specifiers.push({ spec: node.moduleSpecifier.text, isGlob: false });
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      specifiers.push({ spec: node.arguments[0].text, isGlob: false });
    } else if (ts.isCallExpression(node) && isImportMetaGlob(node.expression) && node.arguments.length) {
      pushStringOrArray(node.arguments[0], true);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return specifiers;
}

function collectImportsFromCss(cssText) {
  const specifiers = [];
  try {
    const ast = postcss.parse(cssText);
    ast.walkAtRules("import", (rule) => {
      const m = rule.params.match(/^(?:url\(\s*)?(["'])([^"']+)\1/);
      if (m) specifiers.push({ spec: m[2], isGlob: false });
    });
  } catch {
    for (const m of cssText.matchAll(/@import\s+(?:url\(\s*)?(["'])([^"'\n]+)\1/g)) {
      specifiers.push({ spec: m[2], isGlob: false });
    }
  }
  return specifiers;
}

function collectSpecifiers(absFile, text) {
  if (absFile.endsWith(".css")) return collectImportsFromCss(text);
  if (absFile.endsWith(".vue")) {
    const { descriptor } = parseSfc(text, { filename: absFile });
    const specs = [];
    if (descriptor.script?.content) {
      specs.push(...collectImportsFromTs(descriptor.script.content, `${absFile}.script.ts`));
    }
    if (descriptor.scriptSetup?.content) {
      specs.push(...collectImportsFromTs(descriptor.scriptSetup.content, `${absFile}.setup.ts`));
    }
    for (const style of descriptor.styles) {
      if (style.src) specs.push({ spec: style.src, isGlob: false });
      if (style.content) specs.push(...collectImportsFromCss(style.content));
    }
    return specs;
  }
  return collectImportsFromTs(text, absFile);
}

function resolveImportTarget(root, absFile, spec) {
  const clean = spec.split("?")[0].split("#")[0];
  if (clean.startsWith(".")) {
    return rel(root, path.resolve(path.dirname(absFile), clean));
  }
  if (clean.startsWith("/")) {
    return rel(root, path.resolve(root, clean.slice(1)));
  }
  return null;
}

export function checkLayers(rootDir) {
  const root = path.resolve(rootDir);
  /** The Sources installed, by id: names no Platform or Workbench file may spell out. */
  const sourceIds = new Set(
    [...listProducts(root), ...listDesignSystems(root)]
      .map((s) => s.id)
      .filter((id) => id !== "blank" && id !== "starter"),
  );

  const problems = [];
  const files = ["src", ...SOURCE_HOMES, AUTHOR_SAMPLES_HOME].flatMap((d) => walk(path.join(root, d)));

  for (const abs of files) {
    const file = rel(root, abs);
    const part = partOf(file);
    if (part === "other") continue;
    const text = fs.readFileSync(abs, "utf8");

    for (const { spec, isGlob } of collectSpecifiers(abs, text)) {
      if (isGlob && file === PROJECT_PAGE_GLOB_LOADER && ALLOWED_PROJECT_GLOB.test(spec)) {
        continue;
      }
      const target = resolveImportTarget(root, abs, spec);
      if (!target) continue;
      const targetPart = partOf(target + "/x");

      if (part === "source") {
        // A Source uses the Platform through its front door only, and never the Workbench.
        if (target.startsWith("src/platform/") && !target.startsWith("src/platform/app/")) {
          problems.push(`${file}: a Source may import only src/platform/app, not ${target}`);
        }
        if (targetPart === "workbench") {
          problems.push(`${file}: a Source may not import the Workbench (${target})`);
        }
        if (target.startsWith("src/runtime/")) {
          problems.push(
            `${file}: src/runtime is an old address kept for saved projects; import ${target.replace("src/runtime/", "src/platform/app/")}`,
          );
        }
      } else {
        // Platform and Workbench reach Sources only through the two registries.
        const isRegistry =
          REGISTRIES.has(target + ".ts") || REGISTRIES.has(target + "/index.ts") || REGISTRIES.has(target);
        if (SOURCE_ROOTS.some((r) => (target + "/").startsWith(r)) && !isRegistry) {
          problems.push(
            `${file}: the ${part === "platform" ? "Platform" : "Workbench"} may not import a Source directly (${target})`,
          );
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
        if (named.test(text)) {
          problems.push(
            `${file}: names the Source "${id}"; the Platform and Workbench treat every Source alike`,
          );
        }
      }
    }
  }

  return { ok: problems.length === 0, problems, checked: files.length };
}

function isDirectCliRun() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync.native(process.argv[1]) === fs.realpathSync.native(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isDirectCliRun()) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const result = checkLayers(root);
  if (!result.ok) {
    console.error(`Layer check failed (${result.problems.length}):`);
    for (const p of result.problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log(`Layer check passed (${result.checked} files; Platform, Workbench and Sources keep to their side).`);
}
