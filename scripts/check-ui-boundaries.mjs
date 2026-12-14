import { createSourceIndex, isSourcePath } from "./source-paths.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import postcss from "postcss";
import { parse as parseSfc } from "@vue/compiler-sfc";
import { parse as parseTemplate } from "@vue/compiler-dom";

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function rel(root, file) {
  return path.relative(root, file).split(path.sep).join("/");
}

function collectImportsFromTs(sourceText, filename) {
  const sf = ts.createSourceFile(filename, sourceText, ts.ScriptTarget.Latest, true);
  const specifiers = [];
  const visit = (node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      specifiers.push(node.moduleSpecifier.text);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      specifiers.push(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      specifiers.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return specifiers;
}

function resolveImportTarget(root, fromFile, specifier) {
  if (!specifier.startsWith(".") && !specifier.startsWith("/")) return specifier;
  const base = specifier.startsWith("/")
    ? path.join(root, specifier.slice(1))
    : path.resolve(path.dirname(fromFile), specifier);
  return rel(root, base);
}

function isInsideStudioScope(node) {
  let cur = node.parent;
  while (cur) {
    if (
      cur.type === "atrule" &&
      cur.name === "scope" &&
      cur.params.replace(/\s+/g, " ").trim() === "(.saas-ui) to (.app-ui)"
    ) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

function isInsideKeyframes(node) {
  let cur = node.parent;
  while (cur) {
    if (cur.type === "atrule" && cur.name === "keyframes") return true;
    cur = cur.parent;
  }
  return false;
}

const RAW_HEX_COLOR = /#[0-9a-f]{3,8}\b/i;
const RAW_FN_COLOR = /\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\s*\(/i;
const RAW_NAMED_COLOR = /\b(?:white|black|red|blue|green|gray|grey|yellow|orange|purple|pink)\b/i;
const COLOR_BEARING_PROP =
  /^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|box-shadow|text-decoration-color|caret-color)$/i;

const STRICT_ZERO_PX_PROP =
  /^(?:font|font-size|line-height|border-(?:(?:top|bottom)-(?:left|right)-)?radius|box-shadow)$/i;
const HAIRLINE_PX_PROP =
  /^(?:padding|margin)(?:-(?:top|right|bottom|left|inline|block))?$|^(?:row-|column-)?gap$/i;
const FIXED_PHONE_WIDTH_PROP = /^(?:width|min-width)$/i;

function hasMeasuredComment(decl) {
  const prev = decl.prev();
  if (prev && prev.type === "comment" && /\bmeasured\b/i.test(prev.text)) return true;
  if (decl.raws?.between && /\bmeasured\b/i.test(decl.raws.between)) return true;
  const next = decl.next();
  if (next && next.type === "comment" && /\bmeasured\b/i.test(next.text)) return true;
  return false;
}

/**
 * Checks a product or project screen's CSS for touch-only, token, colour, fixed-phone-width, and
 * raw-px rules. On Master/product screens, raw colours, :hover and fixed phone widths (300..500px)
 * are hard errors. On Project exploration branches, real phone breakage (:hover, fixed widths) is
 * still a hard error, while raw colours warn by default (and become errors under `strictColors`)
 * so designers can test rough A/B ideas without polluting Master's foundations.json first.
 */
function checkScreenStyleBlock(
  cssText,
  relative,
  { strictPx = false, allowExploreColors = false },
  errors,
  warnings,
) {
  const rootCss = postcss.parse(cssText, { from: relative });
  rootCss.walkRules((rule) => {
    const inKeyframes = isInsideKeyframes(rule);
    if (!inKeyframes) {
      for (const sel of rule.selectors ?? [rule.selector]) {
        if (/:hover\b/.test(sel)) {
          errors.push(
            `${relative}: screen rule "${sel}" uses :hover; phone surfaces are touch-only.`,
          );
        }
      }
    }
    rule.walkDecls((decl) => {
      const prop = decl.prop.trim();
      const val = decl.value.trim();
      if (prop.startsWith("--")) return;

      // 1. Raw colours banned on Master/DS screens; warning-only on Project exploration branches
      //    until promoted into Master (or checked with --strict-colors).
      if (
        RAW_HEX_COLOR.test(val) ||
        RAW_FN_COLOR.test(val) ||
        (COLOR_BEARING_PROP.test(prop) && RAW_NAMED_COLOR.test(val))
      ) {
        const msg = `${relative}: raw colour in "${prop}: ${val}". Use a --app-color-* or --app-shadow-* token from foundations.json before merging into Master.`;
        if (allowExploreColors) warnings.push(msg);
        else errors.push(msg);
      }

      // 2. Hardcoded phone-frame widths (300px..500px) break narrow (360px) and wide (440px) phones
      if (FIXED_PHONE_WIDTH_PROP.test(prop)) {
        const match = /^(\d+(?:\.\d+)?)px$/i.exec(val);
        if (match) {
          const px = Number(match[1]);
          if (px >= 300 && px <= 500) {
            errors.push(
              `${relative}: fixed phone width "${prop}: ${val}" breaks smaller and larger phone screens; use 100% or flexible layout instead.`,
            );
          }
        }
      }

      // 3. Raw px on typography, spacing, border-radius or shadows (unless marked /* measured */)
      if ((STRICT_ZERO_PX_PROP.test(prop) || HAIRLINE_PX_PROP.test(prop)) && !hasMeasuredComment(decl)) {
        const allowHairline = HAIRLINE_PX_PROP.test(prop);
        for (const match of val.matchAll(/(-?\d*\.?\d+)px\b/gi)) {
          const num = Math.abs(Number(match[1]));
          if (num === 0) continue;
          if (allowHairline && num <= 1) continue;
          const msg = `${relative}: raw px value "${match[0]}" in "${prop}: ${val}". Use a --app-* contract token from foundations.json (or mark with /* measured */ if intentionally one-off).`;
          if (strictPx) errors.push(msg);
          else warnings.push(msg);
          break;
        }
      }
    });
  });
}

function checkDsStyleBlock(cssText, relative, dsId, { requireSurfaceScope }, errors) {
  const expectedSurface = `.app-ui[data-ds="${dsId}"]`;
  const prefix = `--${dsId}-`;
  const rootCss = postcss.parse(cssText, { from: relative });

  rootCss.walkRules((rule) => {
    const inKeyframes = isInsideKeyframes(rule);
    if (!inKeyframes) {
      const selectors = rule.selectors ?? [rule.selector];
      for (const sel of selectors) {
        if (requireSurfaceScope && !sel.includes(expectedSurface)) {
          errors.push(
            `${relative}: design-system rule "${sel}" must be scoped under ${expectedSurface}.`,
          );
        }
        if (/:hover\b/.test(sel)) {
          errors.push(
            `${relative}: design-system rule "${sel}" uses :hover; phone surfaces are touch-only.`,
          );
        }
      }
    }

    rule.walkDecls((decl) => {
      const prop = decl.prop.trim();
      const val = decl.value.trim();

      // 1. No private --<dsId>-* or duplicate --app-* custom property definitions in DS styles
      if (prop.startsWith("--")) {
        if (prop.startsWith(prefix)) {
          errors.push(
            `${relative}: design-system "${dsId}" must not define private token "${prop}"; put values in foundations.json and read --app-*.`,
          );
        } else if (prop.startsWith("--app-")) {
          errors.push(
            `${relative}: design-system "${dsId}" must not redeclare contract token "${prop}" in CSS; foundations.json emits --app-* automatically.`,
          );
        } else {
          errors.push(
            `${relative}: design-system "${dsId}" defined foreign custom property "${prop}".`,
          );
        }
        return;
      }

      // 2. No raw colours in DS CSS or DS components
      if (
        RAW_HEX_COLOR.test(val) ||
        RAW_FN_COLOR.test(val) ||
        (COLOR_BEARING_PROP.test(prop) && RAW_NAMED_COLOR.test(val))
      ) {
        errors.push(
          `${relative}: raw colour in "${prop}: ${val}". Use a --app-color-* or --app-shadow-* token from foundations.json.`,
        );
      }

      // 3. No raw px values on typography, spacing, border-radius, or shadows
      if (STRICT_ZERO_PX_PROP.test(prop) || HAIRLINE_PX_PROP.test(prop)) {
        const allowHairline = HAIRLINE_PX_PROP.test(prop);
        for (const match of val.matchAll(/(-?\d*\.?\d+)px\b/gi)) {
          const num = Math.abs(Number(match[1]));
          if (num === 0) continue;
          if (allowHairline && num <= 1) continue;
          errors.push(
            `${relative}: raw px value "${match[0]}" in "${prop}: ${val}". Use a --app-* contract token from foundations.json.`,
          );
          break;
        }
      }
    });
  });
}

function checkTemplateSurface(vueText, expectedMarker, fileLabel, errors) {
  const { descriptor } = parseSfc(vueText, { filename: fileLabel });
  if (!descriptor.template) {
    errors.push(`${fileLabel}: missing template.`);
    return;
  }
  const ast = parseTemplate(descriptor.template.content);
  let found = false;
  const walkNode = (node) => {
    if (node.type === 1 && Array.isArray(node.props)) {
      const hasDsAttr = node.props.some(
        (p) =>
          (p.type === 6 && p.name === "data-ds") ||
          (p.type === 7 && p.arg?.content === "data-ds"),
      );
      const hasAppUiClass = node.props.some(
        (p) =>
          (p.type === 6 && p.name === "class" && /\bapp-ui\b/.test(p.value?.content || "")) ||
          (p.type === 7 && p.arg?.content === "class" && /app-ui/.test(p.exp?.content || "")),
      );
      if (hasDsAttr && hasAppUiClass) found = true;
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) walkNode(child);
    }
  };
  walkNode(ast);
  if (!found) {
    errors.push(`${fileLabel}: missing static native surface marker (${expectedMarker}).`);
  }
}

export function checkUiBoundaries(rootDir, options = {}) {
  const strictPx = Boolean(options.strictPx);
  const strictColors = Boolean(options.strictColors);
  const errors = [];
  const warnings = [];
  const srcDir = path.join(rootDir, "src");
  if (!fs.existsSync(srcDir)) {
    return { ok: false, errors: ["src/ directory does not exist."], warnings };
  }

  // Collect installed design-system IDs to detect private/foreign token leaks.
  const sources = createSourceIndex(rootDir);
  const dsIds = sources.designSystems.map((d) => d.id);
  const dsTokenPattern = dsIds.length
    ? new RegExp(`--(?:${dsIds.map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})-[a-z0-9-]+`, "g")
    : null;

  // 1. Neutral document host check
  const hostCss = path.join(srcDir, "host.css");
  if (!fs.existsSync(hostCss)) {
    errors.push("src/host.css is missing.");
  } else {
    const parsedHost = postcss.parse(fs.readFileSync(hostCss, "utf8"), { from: hostCss });
    parsedHost.walkRules((rule) => {
      const sel = rule.selector.trim();
      if (!/^(?:html|body|#app)(?:\s*,\s*(?:html|body|#app))*$/.test(sel)) {
        errors.push(`src/host.css must stay neutral; unexpected selector "${sel}".`);
      }
      rule.walkDecls((decl) => {
        if (!/^(?:margin|padding|height|width|min-height|overflow)$/.test(decl.prop)) {
          errors.push(`src/host.css must only set mount dimensions; found "${decl.prop}".`);
        }
      });
    });
  }

  // 2. Public style entries in main.ts
  const mainTs = path.join(srcDir, "main.ts");
  if (fs.existsSync(mainTs)) {
    const mainImports = collectImportsFromTs(fs.readFileSync(mainTs, "utf8"), mainTs);
    if (!mainImports.includes("./host.css")) errors.push("src/main.ts must import ./host.css.");
    if (!mainImports.includes("./design-systems")) {
      errors.push("src/main.ts must import ./design-systems.");
    }
    if (!mainImports.includes("./studio/ui/styles.css")) {
      errors.push("src/main.ts must import ./studio/ui/styles.css.");
    }
  }

  // 3. Static native-surface markers on consumer adapters
  const devicePreview = path.join(srcDir, "platform/device/DevicePreview.vue");
  if (fs.existsSync(devicePreview)) {
    checkTemplateSurface(
      fs.readFileSync(devicePreview, "utf8"),
      ".app-ui[data-ds]",
      "src/platform/device/DevicePreview.vue",
      errors,
    );
  }
  const catalogPreview = path.join(srcDir, "studio/design-system/CatalogPreview.vue");
  if (fs.existsSync(catalogPreview)) {
    checkTemplateSurface(
      fs.readFileSync(catalogPreview, "utf8"),
      ".app-ui[data-ds]",
      "src/studio/design-system/CatalogPreview.vue",
      errors,
    );
  }

  // 4. Walk every file in src/, the app and design system of each Source, AND every project's pages/
  const files = [
    ...walk(srcDir),
    ...[...sources.products, ...sources.designSystems]
      .filter((s) => !s.dir.startsWith("src/"))
      .flatMap((s) => walk(path.join(rootDir, s.dir))),
    ...sources.projects.flatMap((pr) => walk(path.join(rootDir, pr.dir, "pages"))),
  ];
  for (const file of files) {
    const relative = rel(rootDir, file);
    const ext = path.extname(file);
    const raw = fs.readFileSync(file, "utf8");

    const isStudioUi = relative.startsWith("src/studio/ui/");
    const isStudio = relative.startsWith("src/studio/");
    const owner = sources.ofFile(relative);
    const isProduct = owner?.kind === "product";
    const isProject = owner?.kind === "project";
    const isScreenCode = isProduct || isProject;
    const isDs = owner?.kind === "design-system";
    const dsId = isDs ? owner.id : null;
    const isDsComponent = isDs && owner.rest.startsWith("components/");
    const isConsumerAdapter =
      relative === "src/platform/device/DevicePreview.vue" ||
      relative === "src/platform/device/FollowingPhone.vue" ||
      relative === "src/platform/device/PageStateLayer.vue" ||
      relative.startsWith("src/studio/design-system/");

    // --- Import direction & foreign asset/font checks -----------------------
    const scripts = [];
    const styles = [];
    let templateContent = "";
    if (ext === ".ts" || ext === ".mjs" || ext === ".js") {
      scripts.push(raw);
    } else if (ext === ".vue") {
      const { descriptor } = parseSfc(raw, { filename: relative });
      if (descriptor.script?.content) scripts.push(descriptor.script.content);
      if (descriptor.scriptSetup?.content) scripts.push(descriptor.scriptSetup.content);
      if (descriptor.template?.content) templateContent = descriptor.template.content;
      for (const block of descriptor.styles) {
        styles.push({ content: block.content, scoped: Boolean(block.scoped) });
      }
    } else if (ext === ".css") {
      styles.push({ content: raw, scoped: false });
    }

    for (const code of scripts) {
      const imports = collectImportsFromTs(code, relative);
      for (const spec of imports) {
        const target = resolveImportTarget(rootDir, file, spec);
        if (isStudioUi && isSourcePath(target)) {
          errors.push(`${relative}: workbench UI must not import product/DS code ("${spec}").`);
        }
        if ((isScreenCode || isDs) && target.startsWith("src/studio")) {
          errors.push(`${relative}: product/project/DS code must not import workbench code ("${spec}").`);
        }
        if ((isScreenCode || isDs) && spec.startsWith("@fontsource/ibm-plex")) {
          errors.push(`${relative}: product/project/DS code must not import workbench fonts ("${spec}").`);
        }
      }
    }

    // Foreign asset paths
    if ((isScreenCode || isDs) && /\/assets\/studio\//.test(raw)) {
      errors.push(`${relative}: product/project/DS code must not reference workbench assets.`);
    }
    if (isStudioUi && (/\/assets\/products\//.test(raw) || /\/assets\/design-systems\//.test(raw))) {
      errors.push(`${relative}: reusable workbench UI must not reference product/DS assets.`);
    }

    // Foreign token references
    if ((isScreenCode || isDs) && /--studio-[a-z0-9-]+/.test(raw)) {
      errors.push(`${relative}: product/project/DS code must not reference workbench --studio-* tokens.`);
    }
    if (isStudio && !isConsumerAdapter) {
      if (dsTokenPattern && dsTokenPattern.test(raw)) {
        dsTokenPattern.lastIndex = 0;
        errors.push(`${relative}: workbench code must not reference product DS tokens.`);
      }
      if (/var\(--app-[a-z0-9-]+/.test(raw)) {
        errors.push(`${relative}: non-adapter workbench code must not read --app-* bridge tokens.`);
      }
    }

    // Private --<dsId>-* token references forbidden in products, projects and DS code (use --app-* contract)
    if ((isScreenCode || isDs) && dsTokenPattern) {
      dsTokenPattern.lastIndex = 0;
      const foundPrivate = raw.match(dsTokenPattern);
      if (foundPrivate && foundPrivate.length) {
        const unique = [...new Set(foundPrivate)].slice(0, 4).join(", ");
        errors.push(
          `${relative}: private DS token(s) "${unique}" forbidden; read --app-* contract tokens from foundations.json.`,
        );
      }
    }

    // --- CSS scope, token, and touch-surface rules via PostCSS --------------
    if (ext === ".css") {
      if (isStudioUi || relative === "src/studio/design-system/design-system.css") {
        const rootCss = postcss.parse(raw, { from: relative });
        rootCss.walkRules((rule) => {
          if (isInsideKeyframes(rule)) return;
          if (!isInsideStudioScope(rule)) {
            errors.push(
              `${relative}: workbench CSS rule "${rule.selector}" must sit inside @scope (.saas-ui) to (.app-ui).`,
            );
          }
        });
      }

      if (isDs && dsId) {
        checkDsStyleBlock(raw, relative, dsId, { requireSurfaceScope: true }, errors);
      }

      if (isScreenCode) {
        checkScreenStyleBlock(
          raw,
          relative,
          { strictPx, allowExploreColors: isProject && !strictColors },
          errors,
          warnings,
        );
      }
    }

    if (ext === ".vue") {
      if (isDsComponent && dsId) {
        for (const block of styles) {
          checkDsStyleBlock(block.content, relative, dsId, { requireSurfaceScope: false }, errors);
        }
        // Check static inline style attributes in DS components for raw colours
        if (templateContent) {
          for (const m of templateContent.matchAll(/\bstyle="([^"]+)"/g)) {
            const inline = m[1];
            if (RAW_HEX_COLOR.test(inline) || RAW_FN_COLOR.test(inline)) {
              errors.push(
                `${relative}: raw colour in inline style "${inline}". Use a --app-color-* token from foundations.json.`,
              );
            }
          }
        }
      }

      if (isScreenCode) {
        const allowExploreColors = isProject && !strictColors;
        for (const block of styles) {
          checkScreenStyleBlock(
            block.content,
            relative,
            { strictPx, allowExploreColors },
            errors,
            warnings,
          );
        }
        if (templateContent) {
          for (const m of templateContent.matchAll(/\bstyle="([^"]+)"/g)) {
            const inline = m[1];
            if (RAW_HEX_COLOR.test(inline) || RAW_FN_COLOR.test(inline)) {
              const msg = `${relative}: raw colour in inline style "${inline}". Use a --app-color-* token from foundations.json before merging into Master.`;
              if (allowExploreColors) warnings.push(msg);
              else errors.push(msg);
            }
          }
        }
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * Scans a Vue screen's `<style>` blocks and static inline `style="..."` attributes for raw colours
 * (hex, rgb/rgba/hsl/oklch/lab/lch, or named colours on colour-bearing properties). Used both by
 * `checkUiBoundaries` and by `mergeProject` so raw project exploration colours never reach Master.
 */
export function findRawColorsInScreen(vueText, label = "screen.vue") {
  const hits = [];
  const { descriptor } = parseSfc(vueText, { filename: label });
  for (const block of descriptor.styles ?? []) {
    const rootCss = postcss.parse(block.content, { from: label });
    rootCss.walkDecls((decl) => {
      const prop = decl.prop.trim();
      const val = decl.value.trim();
      if (prop.startsWith("--")) return;
      if (
        RAW_HEX_COLOR.test(val) ||
        RAW_FN_COLOR.test(val) ||
        (COLOR_BEARING_PROP.test(prop) && RAW_NAMED_COLOR.test(val))
      ) {
        hits.push({ prop, value: val });
      }
    });
  }
  const tpl = descriptor.template?.content ?? "";
  if (tpl) {
    for (const m of tpl.matchAll(/\bstyle="([^"]+)"/g)) {
      const inline = m[1];
      if (RAW_HEX_COLOR.test(inline) || RAW_FN_COLOR.test(inline)) {
        hits.push({ prop: "inline style", value: inline });
      }
    }
  }
  return hits;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  const strictPx = process.argv.includes("--strict-px");
  const strictColors = process.argv.includes("--strict-colors");
  const result = checkUiBoundaries(rootDir, { strictPx, strictColors });
  if (result.warnings.length && process.argv.includes("--show-warnings")) {
    for (const w of result.warnings) console.warn("BOUNDARY WARN:", w);
  }
  if (!result.ok) {
    for (const err of result.errors) console.error("BOUNDARY ERROR:", err);
    process.exit(1);
  }
  const warnNote = result.warnings.length
    ? ` (${result.warnings.length} raw-px notice(s); run with --show-warnings or --strict-px)`
    : "";
  console.log(`UI boundary check passed.${warnNote}`);
}
