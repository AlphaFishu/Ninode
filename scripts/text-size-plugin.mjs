import { createSourceIndex } from "./source-paths.mjs";
import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";

function loadTextSizeConfigs(rootDir, sources) {
  const configs = new Map();
  for (const entry of sources.designSystems.map((d) => ({ name: d.id, dir: d.dir }))) {
    const cfgPath = path.join(rootDir, entry.dir, "text-size.json");
    if (!fs.existsSync(cfgPath)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
      if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
        configs.set(entry.name, {
          steps: parsed.steps,
          smallBelow: typeof parsed.smallBelow === "number" ? parsed.smallBelow : 12,
          fixed: new Set((parsed.fixed ?? []).map((f) => f.replace(/^\/+/, ""))),
        });
      }
    } catch {
      // Ignore malformed optional config.
    }
  }
  return configs;
}

function loadProductToDs(rootDir, sources) {
  const map = new Map();
  for (const entry of sources.products.map((p) => ({ name: p.id, dir: p.dir }))) {
    const packPath = path.join(rootDir, entry.dir, "pack.ts");
    if (!fs.existsSync(packPath)) continue;
    const match = /designSystem:\s*"([^"]+)"/.exec(fs.readFileSync(packPath, "utf8"));
    if (match) map.set(entry.name, match[1]);
  }
  return map;
}

export function transformTextSizeCss(css, dsId, cfg) {
  const nonDefaultSteps = cfg.steps.filter((s) => s.add !== 0 || s.addSmall !== 0 || s.line !== 0);
  if (!nonDefaultSteps.length) return null;

  const root = postcss.parse(css);
  const appended = [];

  root.walkRules((rule) => {
    const fontDecls = [];
    rule.walkDecls((decl) => {
      if (decl.prop === "font-size" || decl.prop === "line-height") {
        const match = /^(\d+(?:\.\d+)?)px$/.exec(decl.value.trim());
        if (match) fontDecls.push({ prop: decl.prop, px: Number(match[1]) });
      }
    });
    if (!fontDecls.length) return;

    for (const step of nonDefaultSteps) {
      const selectors = (rule.selectors ?? [rule.selector]).map((sel) =>
        sel.includes(`[data-ds="${dsId}"]`)
          ? sel.replace(`[data-ds="${dsId}"]`, `[data-ds="${dsId}"][data-text-size="${step.id}"]`)
          : `.app-ui[data-ds="${dsId}"][data-text-size="${step.id}"] ${sel}`,
      );
      const decls = fontDecls.map(({ prop, px }) => {
        const delta =
          prop === "line-height"
            ? step.line
            : px < cfg.smallBelow
              ? step.addSmall
              : step.add;
        return `${prop}: ${px + delta}px;`;
      });
      appended.push(`${selectors.join(", ")} { ${decls.join(" ")} }`);
    }
  });

  if (!appended.length) return null;
  return `${css}\n/* Generated optional text-size overrides for ${dsId} */\n${appended.join("\n")}\n`;
}

/**
 * Optional per-DS text-size transform (§6.2).
 * Does nothing when no design system declares a `text-size.json`.
 * Never scales workbench CSS (`src/studio/**`).
 */
export default function textSizePlugin() {
  let rootDir = process.cwd();
  let configs = new Map();
  let productToDs = new Map();
  let sources = createSourceIndex(rootDir);

  return {
    name: "ninode-text-size",
    configResolved(config) {
      rootDir = config.root;
      sources = createSourceIndex(rootDir);
      configs = loadTextSizeConfigs(rootDir, sources);
      productToDs = loadProductToDs(rootDir, sources);
    },
    transform(code, id) {
      if (!configs.size) return null;
      const cleanId = id.split("?")[0];
      const isCss = cleanId.endsWith(".css") || id.includes("type=style");
      if (!isCss) return null;

      const rel = path.relative(rootDir, cleanId).split(path.sep).join("/");
      if (rel.startsWith("src/studio/")) return null;

      const owner = sources.ofFile(rel);
      const dsId = !owner
        ? null
        : owner.kind === "design-system"
          ? owner.id
          : (productToDs.get(owner.id) ?? null);
      const innerRel = owner?.rest ?? rel;
      if (!dsId || !configs.has(dsId)) return null;
      const cfg = configs.get(dsId);
      if (cfg.fixed.has(innerRel)) return null;

      const transformed = transformTextSizeCss(code, dsId, cfg);
      return transformed ? { code: transformed, map: null } : null;
    },
  };
}
