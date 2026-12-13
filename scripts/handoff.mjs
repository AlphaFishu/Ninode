/**
 * The facts for a developer hand-off (release feature 6, owner 2026-12-11).
 *
 *   npm run handoff -- <product> <route or page ID> [--project <slug>]           one page
 *   npm run handoff -- <product> <route or page ID> --scopes [--project <slug>]  what it could cover
 *   npm run handoff -- <product> --flow <flow id> [--project <slug>]              a flow, page by page
 *   npm run handoff -- <product> --all --project <slug>                           the whole project
 *
 * The designer picks the scope after pasting the request (owner, 2026-12-11): --scopes lists the
 * page, the flows with it, the project's other flows and the whole project, for the agent to ask.
 * In a project, a flow's pages the project does not change get one line: no work there.
 *
 * Prints, as Markdown, what the studio itself knows about the page: its file, the parts it is
 * built from, every design value it uses with its value (light and dark), its states and
 * conditions, the data it reads with an example, where it leads, and in a project what differs
 * from Master. Nothing is guessed: the agent writes the hand-off from these facts in plain words
 * (.md/workbench/handoff.md). Reads only; writes nothing.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import vue from "@vitejs/plugin-vue";
import { listProducts } from "./source-paths.mjs";
import { listProjectDirs } from "./project-utils.mjs";

const rootDir = fileURLToPath(new URL("..", import.meta.url));
const rel = (file) => path.relative(rootDir, file).split(path.sep).join("/");
const read = (file) => fs.readFileSync(path.join(rootDir, file), "utf8");
const text = (value, lang = "en") =>
  value == null ? "" : typeof value === "string" ? value : (value[lang] ?? Object.values(value)[0] ?? "");

function usage(message) {
  if (message) console.error(message);
  console.error("Usage: npm run handoff -- <product> <route or page ID> [--project <slug>] [--scopes]");
  console.error("       npm run handoff -- <product> --flow <flow id> [--project <slug>]");
  console.error("       npm run handoff -- <product> --all --project <slug>");
  process.exit(1);
}

/** The project's manifest, by slug, for this product. */
function findProject(productId, slug) {
  for (const { slug: s, dir } of listProjectDirs(rootDir)) {
    if (s !== slug) continue;
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, "project.json"), "utf8"));
    if (manifest.product !== productId) continue;
    return { dir: rel(dir), manifest };
  }
  return null;
}

// --- Parts: what the page imports, followed into its own local parts -------------------------
const IMPORT_RE = /import\s+(?:type\s+)?([\w$]+|\{[^}]*\})\s+from\s+["']([^"']+)["']/g;

function resolveModule(fromFile, spec) {
  if (!spec.startsWith(".")) return null;
  const base = path.join(path.dirname(path.join(rootDir, fromFile)), spec);
  for (const candidate of [base, `${base}.ts`, `${base}.vue`, path.join(base, "index.ts")]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return rel(candidate);
  }
  return null;
}

/** `export { default as Name } from "./File.vue"` lines of an index: name → file. */
function indexExports(indexFile) {
  const out = new Map();
  for (const m of read(indexFile).matchAll(/default\s+as\s+([\w$]+)\s*\}\s*from\s*["']([^"']+\.vue)["']/g)) {
    const file = resolveModule(indexFile, m[2]);
    if (file) out.set(m[1], file);
  }
  return out;
}

function kindOf(file) {
  if (file.startsWith("src/platform/")) return "platform";
  if (/\/design-system\/|^src\/design-systems\//.test(file)) return "design system";
  return "app";
}

/** Parts used in a file's template, each with its file; local app parts are followed. */
function partsOf(file, seen = new Map(), depth = 0) {
  const source = read(file);
  const template = source.slice(source.indexOf("<template"));
  for (const m of source.matchAll(IMPORT_RE)) {
    const [, what, spec] = m;
    const target = resolveModule(file, spec);
    if (!target) continue;
    const names = what.startsWith("{")
      ? what.slice(1, -1).split(",").map((n) => n.trim().replace(/^type\s+/, "").split(/\s+as\s+/).pop()).filter(Boolean)
      : [what];
    const exported = target.endsWith("index.ts") ? indexExports(target) : null;
    for (const name of names) {
      const partFile = target.endsWith(".vue") ? target : exported?.get(name) ?? (target.endsWith(".ts") && /AppBottomBar|AppSheet/.test(name) ? target : null);
      if (!partFile || seen.has(name)) continue;
      if (!new RegExp(`<${name}[\\s/>]`).test(template)) continue;
      seen.set(name, { name, file: partFile, kind: kindOf(partFile), in: file });
      if (depth < 2 && kindOf(partFile) === "app" && partFile.endsWith(".vue")) partsOf(partFile, seen, depth + 1);
    }
  }
  return seen;
}

/** Every `--app-*` design value a file uses. */
function tokensIn(file) {
  return new Set([...read(file).matchAll(/var\(\s*(--app-[a-z0-9-]+)/g)].map((m) => m[1]));
}

/** `--app-*: value;` pairs of one CSS rule's body. */
function declarations(css, selectorStart) {
  const at = css.indexOf(selectorStart);
  if (at < 0) return new Map();
  const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
  return new Map([...body.matchAll(/(--app-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

function navigationsIn(file) {
  const source = read(file);
  const out = new Set();
  for (const m of source.matchAll(/navigate\(\s*["'`]([a-z0-9.-]+)["'`]/g)) out.add(m[1]);
  return out;
}

// --- Main --------------------------------------------------------------------------------------
const args = process.argv.slice(2);
function takeFlag(name, withValue) {
  const at = args.indexOf(name);
  if (at < 0) return withValue ? null : false;
  const value = withValue ? args[at + 1] : true;
  args.splice(at, withValue ? 2 : 1);
  return value;
}
const projectSlug = takeFlag("--project", true);
const flowArg = takeFlag("--flow", true);
const wantScopes = takeFlag("--scopes", false);
const wantAll = takeFlag("--all", false);
const [productArg, pageArg] = args;
if (!productArg || (!pageArg && !flowArg && !wantAll)) usage();
if (wantAll && !projectSlug) usage("--all hands off a whole project: give --project <slug>.");

const product = listProducts(rootDir).find((p) => p.id === productArg || path.basename(path.dirname(p.dir)) === productArg);
if (!product) usage(`No source "${productArg}". Sources: ${listProducts(rootDir).map((p) => p.id).join(", ")}`);
const project = projectSlug ? findProject(productArg, projectSlug) : null;
if (projectSlug && !project) usage(`No project "${projectSlug}" of ${productArg}.`);

const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-handoff-"));
const server = await createServer({
  root: rootDir,
  configFile: false,
  cacheDir,
  plugins: [vue()],
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  appType: "custom",
  logLevel: "silent",
});

try {
  const pack = (await server.ssrLoadModule(`/${product.dir}/pack.ts`)).default;
  const { getDesignSystem } = await server.ssrLoadModule("/src/design-systems/index.ts");
  const { resolveFoundations, foundationsCss } = await server.ssrLoadModule("/src/platform/app/foundations.ts");
  const { derivePageId, deriveSourceId, deriveProjectId } = await server.ssrLoadModule("/src/platform/engine/pageReferences/model.ts");

  const registry = pack.pageReferences.registry.pages;
  const projectPages = project?.manifest.pages ?? [];
  const sameRoute = (a, b) => a === b;

  /** A route from a route, a short page ID (PPPP) or a full one (…-PPPP-…). */
  function resolveRoute(arg) {
    const idPart = arg.toUpperCase().match(/(?:^|-)([0-9A-F]{4})(?:-[0-9A-Z]{6})?$/)?.[1];
    const byId = idPart && registry.find((p) => p.id === idPart);
    if (byId) return byId.route;
    if (idPart) {
      const projectPage = projectPages.find((p) => derivePageId(pack.id, p.id) === idPart);
      if (projectPage) return projectPage.id;
    }
    return arg;
  }

  function titleOf(route) {
    const entry = projectPages.find((p) => p.id === route);
    return text(entry?.title) || text(
      [...pack.rootScreens, ...pack.domains.flatMap((d) => d.routes)].find((r) => r.id === route)?.title ??
        pack.rootScreens.find((r) => r.id === route)?.label,
    ) || route;
  }

  // --- Flows: the project's own (flow.json), then the app's; the same id once -----------------
  const flows = [];
  const flowFile = project ? path.join(rootDir, project.dir, "flow.json") : null;
  if (flowFile && fs.existsSync(flowFile)) {
    for (const f of JSON.parse(fs.readFileSync(flowFile, "utf8")).flows ?? []) {
      const byId = new Map(f.screens.map((s) => [s.id, s]));
      flows.push({
        id: f.id,
        title: text(f.title),
        mine: true,
        start: f.start ?? null,
        routes: f.screens.map((s) => s.route).filter(Boolean),
        links: (f.links ?? []).map((l) => ({ from: byId.get(l.from)?.route ?? l.from, to: byId.get(l.to)?.route ?? l.to, label: text(l.label), condition: l.condition ?? null })),
      });
    }
  }
  for (const domain of pack.journeys) {
    for (const flow of domain.scenarios) {
      if (flows.some((f) => f.id === flow.id)) continue;
      const nodes = new Map(flow.nodes.map((n) => [n.id, n]));
      flows.push({
        id: flow.id,
        title: text(flow.title),
        mine: false,
        start: null,
        routes: flow.nodes.map((n) => n.route).filter(Boolean),
        links: (flow.edges ?? []).map((e) => ({ from: nodes.get(e.from)?.route ?? e.from, to: nodes.get(e.to)?.route ?? e.to, label: text(e.label), condition: e.condition ?? null })),
      });
    }
  }
  const unique = (list) => [...new Set(list)];
  const flowLine = (f) => `${f.title} · ${unique(f.routes).length} pages: ${unique(f.routes).map(titleOf).join(" → ")} (\`--flow ${f.id}\`)`;
  /** Does the project change this route? (a fork, or a page it added) */
  const changed = (route) => projectPages.some((p) => p.id === route || p.tab === route);

  const out = [];
  const line = (s = "") => out.push(s);

  /** The facts of one page. `level` 1 = a page alone; 2 = a page in a flow or project. */
  function pageFacts(route, { level = 1, brief = false } = {}) {
    const h = (n) => "#".repeat(n + level - 1);
    const masterPage = registry.find((p) => p.route === route);
    const projectEntry = projectPages.find((p) => p.id === route);
    if (!masterPage && !projectEntry) {
      line(`${h(1)} ${route}`);
      line(`- No page "${route}" in ${pack.name}${project ? ` or ${project.manifest.name}` : ""}.`);
      return;
    }
    const file = projectEntry ? `${project.dir}/${projectEntry.file}` : masterPage.file;
    const isNew = projectEntry?.kind === "new";
    const standsFor = projectEntry?.tab ?? null;
    const masterFile = isNew ? registry.find((p) => p.route === standsFor)?.file ?? null : masterPage?.file ?? null;
    const title = titleOf(route);

    line(`${h(1)} ${level === 1 ? "Hand-off facts: " : ""}${title}`);
    line();
    if (level === 1) line(`- Source: ${pack.name} (\`${pack.id}\`)${project ? ` · project "${project.manifest.name}" (\`${projectSlug}\`)` : " · Master"}`);
    line(`- Route: \`${route}\` · page ID \`${derivePageId(pack.id, route)}\` (${deriveSourceId(pack.id)}-${project ? deriveProjectId(pack.id, projectSlug) : "MASTER"})`);
    line(`- File: \`${file}\``);
    if (isNew) line(`- New in the project${standsFor ? `; stands in for Master's \`${standsFor}\` tab (\`${masterFile}\`)` : "; Master has no page here"}.`);
    else if (projectEntry) line(`- The project's version of Master's page (\`${masterFile}\`).`);
    if (brief) {
      line("- Unchanged from the current app: no work here. Listed so the flow reads whole.");
      line();
      return;
    }
    const root = pack.rootScreens.some((s) => s.id === (standsFor ?? route));
    const chrome = pack.domains.flatMap((d) => d.routes).find((r) => r.id === route)?.chrome;
    const chromeValue = typeof chrome === "function" ? chrome() : chrome;
    line(`- Kind: ${root ? "a tab's home screen, with the tab bar" : `a screen opened from another (${chromeValue?.presentation ?? "push"})`}`);

    // Parts
    const parts = [...partsOf(file).values()];
    line();
    line(`${h(2)} Parts it is built from`);
    if (!parts.length) line("- Only plain elements: no shared parts.");
    for (const kind of ["design system", "app", "platform"]) {
      const list = parts.filter((p) => p.kind === kind);
      if (!list.length) continue;
      line(`- ${kind === "design system" ? "From the design system" : kind === "app" ? "The app's own parts" : "From the platform"}: ${list.map((p) => `${p.name} (\`${p.file}\`${p.in !== file ? `, inside ${path.basename(p.in)}` : ""})`).join(", ")}`);
    }

    // Design values
    const ds = getDesignSystem(pack.designSystem);
    const resolved = resolveFoundations(ds.foundations);
    const css = foundationsCss(ds.id, resolved);
    const light = declarations(css, `.app-ui[data-ds="${ds.id}"] {`);
    const dark = declarations(css, `[data-appearance="dark"]`);
    const used = new Set();
    for (const f of [file, ...parts.filter((p) => p.kind !== "platform").map((p) => p.file)]) for (const t of tokensIn(f)) used.add(t);
    line();
    line(`${h(2)} Design values (${ds.name}${ds.version ? ` v${ds.version}` : ""})`);
    const groups = new Map();
    for (const token of [...used].sort()) {
      const name = token.replace(/^--app-/, "");
      const first = name.split("-")[0];
      const group = /^(screen-margin|section-gap|group-gap|inline-gap|card-padding)$/.test(name)
        ? "layout"
        : first === "tracking" || first === "family" ? "font" : first === "safe" || first === "tab" || first === "nav" || first === "keyboard" ? "phone" : first;
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(token);
    }
    if (!used.size) line("- None found in the page or its parts.");
    for (const [group, tokens] of groups) {
      line(`- ${group}: ${tokens.map((t) => `\`${t}\` = ${light.get(t) ?? "(set by the phone)"}${dark.has(t) && dark.get(t) !== light.get(t) ? ` · dark ${dark.get(t)}` : ""}`).join("; ")}`);
    }
    line(`- Fonts: ${["text", "display", "mono"].map((k) => light.get(`--app-font-family-${k}`) ?? resolved.font?.[k]).filter(Boolean)[0] ?? "the design system's"}`);

    // States and conditions
    const sc = pack.scenarios;
    line();
    line(`${h(2)} States and conditions`);
    const states = sc.pageStates(standsFor ?? route);
    line(`- Page states: ${states.length ? states.map((s) => `${s.label}${s.detail ? ` (${s.detail})` : ""}`).join("; ") : "ready only"}`);
    const slots = sc.sectionSlots(standsFor ?? route);
    if (slots.length) line(`- Sections that load on their own: ${slots.map((s) => s.label).join("; ")}`);
    const scope = sc.journeyScope(standsFor ?? route);
    const sets = [scope, ...(sc.conditionSets?.(scope) ?? [])].filter(Boolean);
    for (const set of sets) {
      const choices = sc.journeyChoices(set);
      if (choices.length) line(`- Conditions (${set}): ${choices.map((c) => `${c.label}${c.detail ? ` (${c.detail})` : ""}`).join("; ")}`);
    }
    const branch = sc.branches[standsFor ?? route];
    if (branch) line(`- ${branch.kind === "condition" ? "Choices on this page" : "Outside events"} (${branch.label}): ${branch.branches.map((b) => `${b.label} → ${b.target}`).join("; ")}`);

    // Data
    const pageData = sc.pageData(standsFor ?? route);
    const preset = pack.data.presets[0];
    const example = preset ? pack.data.create(preset.id) : {};
    line();
    line(`${h(2)} Data it reads`);
    if (!pageData.fields.length) line("- No editable fields declared for this page.");
    for (const key of pageData.fields) {
      const field = pack.data.fields.find((f) => f.key === key);
      const value = key.split(".").reduce((v, k) => (v == null ? v : v[k]), example);
      line(`- \`${key}\`${field ? ` (${field.label}, ${field.kind}${field.choices ? `: ${field.choices.map((c) => c.label).join(" / ")}` : ""}${field.min != null ? `, ${field.min}–${field.max}` : ""})` : ""}: e.g. ${JSON.stringify(value)}`);
    }
    if (pageData.capabilities.length) line(`- Switches it reacts to: ${pageData.capabilities.join(", ")}`);
    if (preset) line(`- Example values are from the starting data "${preset.name}". Other starting data: ${pack.data.presets.slice(1).map((p) => p.name).join(", ") || "none"}.`);
    const otherKeys = [...new Set([...read(file).matchAll(/(?:props\.)?data\.([a-zA-Z0-9_]+)/g)].map((m) => m[1]))];
    line(`- Records the file reads (follow them in the file): ${otherKeys.join(", ") || "none"}`);
    // One real example of each record, so the developer sees its shape (a list: its first item).
    for (const key of otherKeys) {
      const value = example[key];
      if (value == null) continue;
      const sample = Array.isArray(value) ? value[0] : value;
      let json = JSON.stringify(sample, null, 2);
      if (json.length > 2400) json = json.slice(0, 2400) + "\n  … (cut here; see the data files)";
      line();
      line(`\`${key}\`${Array.isArray(value) ? ` (a list of ${value.length}; the first)` : ""}:`);
      line("```json");
      line(json);
      line("```");
    }

    // Where it leads: the flows' links from this page, then the page's own code.
    line();
    line(`${h(2)} Where it leads`);
    const leads = new Map();
    for (const flow of flows) {
      for (const link of flow.links) {
        if (!sameRoute(link.from, route) && !sameRoute(link.from, standsFor)) continue;
        const key = `${link.to}|${link.label}`;
        if (!leads.has(key)) leads.set(key, `${titleOf(link.to)} (\`${link.to}\`)${link.label ? `, on "${link.label}"` : ""}${link.condition ? ` when ${link.condition}` : ""} · flow "${flow.title}"`);
      }
    }
    for (const target of navigationsIn(file)) if (![...leads.keys()].some((k) => k.startsWith(`${target}|`))) leads.set(`${target}|code`, `\`${target}\` (from the page's code)`);
    if (!leads.size) line("- Nowhere: it ends here, or it leads on through its parts.");
    for (const value of leads.values()) line(`- ${value}`);

    // Project difference
    if (project && masterFile) {
      line();
      line(`${h(2)} What differs from Master`);
      let stat = "";
      try {
        stat = execFileSync("git", ["diff", "--no-index", "--numstat", "--", path.join(rootDir, masterFile), path.join(rootDir, file)], { encoding: "utf8" });
      } catch (error) {
        stat = error.stdout ?? "";
      }
      const [added, removed] = stat.trim().split(/\s+/);
      line(`- Master: \`${masterFile}\` · project: \`${file}\` · ${added ?? 0} lines added, ${removed ?? 0} removed.`);
      const masterParts = new Set([...partsOf(masterFile).keys()]);
      const projectParts = new Set(parts.map((p) => p.name));
      const gained = [...projectParts].filter((p) => !masterParts.has(p));
      const lost = [...masterParts].filter((p) => !projectParts.has(p));
      if (gained.length) line(`- Parts only in the project: ${gained.join(", ")}`);
      if (lost.length) line(`- Parts only in Master: ${lost.join(", ")}`);
      const masterTokens = tokensIn(masterFile);
      const newTokens = [...tokensIn(file)].filter((t) => !masterTokens.has(t));
      if (newTokens.length) line(`- Design values the project's page uses and Master's does not: ${newTokens.join(", ")}`);
      line("- Read both files for what the difference means on screen; compare them side by side with `compare=1`.");
    }
    line();
  }

  const where = project ? `project "${project.manifest.name}" (\`${projectSlug}\`) of ${pack.name}` : `${pack.name} Master`;
  const startLine = (f) => {
    if (!f.start) return null;
    const conditions = Object.entries(f.start.conditions ?? {}).map(([k, v]) => `${k}: ${v}`).join(", ");
    return `- Opens with starting data "${f.start.startingData ?? "the default"}"${conditions ? `, conditions ${conditions}` : ""}.`;
  };
  const flowMap = (f) => {
    line(`- Pages in order: ${unique(f.routes).map((r) => `${titleOf(r)} (\`${r}\`${project && changed(r) ? ", changed" : ""})`).join(" → ")}`);
    const s = startLine(f);
    if (s) line(s);
    for (const l of f.links) line(`- ${titleOf(l.from)} → ${titleOf(l.to)}${l.label ? ` on "${l.label}"` : ""}`);
  };

  if (wantScopes) {
    // What the hand-off could cover, for the agent to ask the designer.
    const route = pageArg ? resolveRoute(pageArg) : null;
    line(`# Hand-off scopes: ${where}`);
    line();
    if (route) line(`- This page: ${titleOf(route)} (\`${route}\`)`);
    const withPage = route ? flows.filter((f) => f.routes.includes(route)) : [];
    const mine = flows.filter((f) => f.mine && !withPage.includes(f));
    if (withPage.length) {
      line("- Flows with this page:");
      withPage.forEach((f) => line(`  - ${flowLine(f)}`));
    }
    if (mine.length) {
      line(`- Other flows of ${project ? "the project" : "the app"}:`);
      mine.forEach((f) => line(`  - ${flowLine(f)}`));
    }
    if (project) {
      const kinds = [
        ["redesigned", projectPages.filter((p) => p.kind !== "new")],
        ["new", projectPages.filter((p) => p.kind === "new")],
      ].filter(([, list]) => list.length).map(([kind, list]) => `${kind}: ${list.map((p) => titleOf(p.id)).join(", ")}`);
      line(`- The whole project (\`--all\`): ${projectPages.length} page${projectPages.length === 1 ? "" : "s"} it changes or adds (${kinds.join("; ")}), and its ${flows.filter((f) => f.mine).length} flows.`);
    }
  } else if (flowArg) {
    const flow = flows.find((f) => f.id === flowArg);
    if (!flow) usage(`No flow "${flowArg}" in ${where}. Flows: ${flows.map((f) => f.id).join(", ")}`);
    line(`# Hand-off facts: flow "${flow.title}"`);
    line();
    line(`- ${where[0].toUpperCase()}${where.slice(1)}`);
    flowMap(flow);
    line();
    // In a project, a page the project does not change gets one line: no work there.
    for (const route of unique(flow.routes)) pageFacts(route, { level: 2, brief: Boolean(project) && !changed(route) });
  } else if (wantAll) {
    const mine = flows.filter((f) => f.mine);
    line(`# Hand-off facts: the whole ${where}`);
    line();
    line(`- Pages it changes or adds: ${projectPages.map((p) => `${titleOf(p.id)} (\`${p.id}\`, ${p.kind === "new" ? "new" : "redesigned"})`).join(", ") || "none"}`);
    line(`- Its flows: ${mine.length ? "" : "none"}`);
    for (const f of mine) {
      line(`  - **${f.title}**`);
      line(`    - Pages in order: ${unique(f.routes).map((r) => `${titleOf(r)}${changed(r) ? " (changed)" : ""}`).join(" → ")}`);
      const s = startLine(f);
      if (s) line(`    ${s}`);
    }
    line();
    for (const p of projectPages) pageFacts(p.id, { level: 2 });
  } else {
    pageFacts(resolveRoute(pageArg));
  }

  console.log(out.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd());
} finally {
  await server.close();
  fs.rmSync(cacheDir, { recursive: true, force: true });
}
