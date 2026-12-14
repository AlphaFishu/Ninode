import { listDesignSystems, listProducts, listProjectRoots } from "./source-paths.mjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import vue from "@vitejs/plugin-vue";
import { parse as parseSfc } from "vue/compiler-sfc";
import { ref } from "vue";

/**
 * Can this page's template draw nothing? True when everything at its top sits under a v-if (with
 * no v-else) or a v-for: with the data missing, the phone would show a blank screen.
 */
export function canDrawNothing(source) {
  const ast = parseSfc(source).descriptor.template?.ast;
  if (!ast) return false;
  const top = ast.children.filter((node) => node.type !== 3 && !(node.type === 2 && !node.content.trim()));
  if (!top.length) return true;
  return !top.some(
    (node) =>
      node.type !== 1 ||
      !node.props.some((prop) => prop.type === 7 && ["if", "else-if", "for"].includes(prop.name)),
  );
}

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;
const ROUTE_PATTERN = /^[a-z0-9][a-z0-9-]{0,79}$/;

/** The product's own code outside its pages (scenarios, flows, data), for condition reads by triggers. */
function readTsOutsidePages(dir) {
  let out = "";
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "pages") out += readTsOutsidePages(full);
    } else if (entry.name.endsWith(".ts")) {
      out += fs.readFileSync(full, "utf8") + "\n";
    }
  }
  return out;
}

/** Master's flows: the app overview, then every journey. */
const scenarios0 = (pack) => [
  ...(pack.overviewJourney ? [pack.overviewJourney] : []),
  ...(pack.journeys ?? []).flatMap((domain) => domain.scenarios ?? []),
];

export async function checkPacks(rootDir) {
  const errors = [];
  const warnings = [];
  const notes = [];
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-check-packs-"));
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
    const { requiredIconRoles } = await server.ssrLoadModule("/src/platform/app/iconRoles.ts");
    const { conditionReads } = await server.ssrLoadModule("/src/platform/app/conditionReads.ts");
    const { resolveFoundations } = await server.ssrLoadModule("/src/platform/app/foundations.ts");
    const {
      derivePageId,
      PAGE_REF_ENTRY_MAX,
      PAGE_REF_JOURNEY_MAX,
      PAGE_REF_PRESENTATION_MAX,
      PAGE_REF_PRESET_MAX,
      PAGE_REF_STATE_MAX,
    } = await server.ssrLoadModule("/src/platform/engine/pageReferences/model.ts");

    // --- Design Systems -----------------------------------------------------
    const dsMap = new Map();
    const productIds = new Set();
    /** Design system id -> the colour tokens it defines, for the "used colours exist" check below. */
    const coloursOf = new Map();
    const dsFolders = listDesignSystems(rootDir);

    if (!dsFolders.length) errors.push("No design systems installed.");

    for (const { id: folder, dir } of dsFolders) {
      const adapterFile = `/${dir}/adapter.ts`;
      if (!fs.existsSync(path.join(rootDir, adapterFile))) {
        errors.push(`Design system folder "${folder}" is missing adapter.ts.`);
        continue;
      }
      const mod = await server.ssrLoadModule(adapterFile);
      const ds = mod.default;
      if (!ds || typeof ds !== "object") {
        errors.push(`${adapterFile} must default-export a DesignSystemAdapter.`);
        continue;
      }
      if (!ID_PATTERN.test(ds.id)) errors.push(`Design system "${folder}" has invalid id "${ds.id}".`);
      if (ds.id !== folder) errors.push(`Design system id "${ds.id}" must match folder "${folder}".`);
      if (!ds.chrome?.NavHeader) {
        errors.push(`Design system "${ds.id}" is missing required chrome.NavHeader.`);
      }
      if ("StatusBar" in (ds.chrome ?? {}) || "HomeIndicator" in (ds.chrome ?? {})) {
        errors.push(
          `Design system "${ds.id}" must not provide chrome.StatusBar or chrome.HomeIndicator; OS chrome is owned by the platform.`,
        );
      }
      if (
        !ds.presentation?.Sheet ||
        !ds.presentation?.SheetActions ||
        !ds.presentation?.ErrorPresentation ||
        !ds.presentation?.FullscreenLoading ||
        !ds.presentation?.Toast
      ) {
        errors.push(`Design system "${ds.id}" is missing required presentation primitives.`);
      }
      for (const role of requiredIconRoles) {
        if (!ds.icons || !ds.icons[role]) {
          errors.push(`Design system "${ds.id}" is missing required icon role "${role}".`);
        }
      }
      // The design contract: every slot filled, every value inside the rules.
      if (!ds.foundations) {
        errors.push(`Design system "${ds.id}" has no foundations.json (the design contract).`);
      } else {
        const contract = resolveFoundations(ds.foundations);
        coloursOf.set(ds.id, new Set(Object.keys(contract.color)));
        for (const e of contract.errors) errors.push(`Design system "${ds.id}" contract: ${e}`);
        for (const w of contract.warnings) warnings.push(`Design system "${ds.id}" contract: ${w}`);
        if (contract.defaulted.length) {
          notes.push(
            `Design system "${ds.id}" uses ${contract.defaulted.length} platform default(s): ${contract.defaulted.join(", ")}`,
          );
        }
      }
      const knowledgePath = path.join(rootDir, ds.knowledge || "");
      if (!ds.knowledge || !fs.existsSync(knowledgePath)) {
        errors.push(`Design system "${ds.id}" knowledge folder does not exist: ${ds.knowledge}`);
      }
      const shardAnchors = new Set();
      for (const shard of ds.catalog ?? []) {
        for (const anchor of shard.anchors ?? []) {
          if (shardAnchors.has(anchor)) {
            errors.push(`Design system "${ds.id}" has duplicate catalog anchor "${anchor}".`);
          }
          shardAnchors.add(anchor);
        }
      }
      for (const group of ds.catalogNavigation ?? []) {
        for (const [anchor] of group.links ?? []) {
          if (!shardAnchors.has(anchor)) {
            errors.push(
              `Design system "${ds.id}" catalogNavigation anchor "${anchor}" is not in any catalog shard.`,
            );
          }
        }
      }
      // The app keys design systems by id: a second one with the same id would replace the first
      // without a word, whichever folder it sits in.
      if (dsMap.has(ds.id)) errors.push(`Design system id "${ds.id}" is used by more than one design system.`);
      dsMap.set(ds.id, ds);
    }

    // --- Product Packs ------------------------------------------------------
    const productFolders = listProducts(rootDir);

    if (!productFolders.length) errors.push("No product packs installed.");

    for (const { id: folder, dir } of productFolders) {
      const packFile = `/${dir}/pack.ts`;
      if (!fs.existsSync(path.join(rootDir, packFile))) {
        errors.push(`Product folder "${folder}" is missing pack.ts.`);
        continue;
      }
      const mod = await server.ssrLoadModule(packFile);
      const pack = mod.default;
      if (!pack || typeof pack !== "object") {
        errors.push(`${packFile} must default-export a ProductPack.`);
        continue;
      }
      if (!ID_PATTERN.test(pack.id)) errors.push(`Product "${folder}" has invalid id "${pack.id}".`);
      if (pack.id !== folder) errors.push(`Product id "${pack.id}" must match folder "${folder}".`);
      // The app keys products by id too: the same id twice means one silently replaces the other.
      if (productIds.has(pack.id)) errors.push(`Product id "${pack.id}" is used by more than one product.`);
      productIds.add(pack.id);
      const ds = dsMap.get(pack.designSystem);
      if (!ds) {
        errors.push(`Product "${pack.id}" references uninstalled design system "${pack.designSystem}".`);
      }
      if (!Array.isArray(pack.locales) || !pack.locales.length) {
        errors.push(`Product "${pack.id}" must declare at least one locale.`);
      }
      if ((pack.rootScreens?.length ?? 0) > 1 && ds && !ds.chrome?.TabBar) {
        errors.push(
          `Product "${pack.id}" has multiple rootScreens, so design system "${ds.id}" must provide chrome.TabBar.`,
        );
      }

      // Routes uniqueness + homeRoute coverage
      const routes = new Set();
      const addRoute = (id, where) => {
        if (!ROUTE_PATTERN.test(id)) {
          errors.push(`Product "${pack.id}" route "${id}" (${where}) has invalid id.`);
        }
        if (routes.has(id)) {
          errors.push(`Product "${pack.id}" has duplicate route "${id}".`);
        }
        routes.add(id);
      };
      for (const root of pack.rootScreens ?? []) addRoute(root.id, "rootScreens");
      for (const domain of pack.domains ?? []) {
        for (const r of domain.routes ?? []) addRoute(r.id, `domain:${domain.id}`);
      }
      for (const r of pack.featureRoutes ?? []) addRoute(r.id, "featureRoutes");

      if (!routes.has(pack.homeRoute)) {
        errors.push(`Product "${pack.id}" homeRoute "${pack.homeRoute}" is not registered.`);
      }

      // Data presets & validation
      if (!pack.data?.presets?.length) {
        errors.push(`Product "${pack.id}" must provide at least one starting-data preset.`);
      } else {
        for (const preset of pack.data.presets) {
          const sample = pack.data.create(preset.id);
          const check = pack.data.validate(sample);
          if (check.error || !check.data) {
            errors.push(
              `Product "${pack.id}" preset "${preset.id}" failed data.validate(): ${check.error}`,
            );
          }
        }
      }

      // Knowledge directory
      const knowledgePath = path.join(rootDir, pack.knowledge || "");
      if (!pack.knowledge || !fs.existsSync(knowledgePath)) {
        errors.push(`Product "${pack.id}" knowledge folder does not exist: ${pack.knowledge}`);
      }

      // Warn on unmapped product icon roles in icons.md
      const iconsDoc = path.join(knowledgePath, "icons.md");
      if (fs.existsSync(iconsDoc)) {
        const text = fs.readFileSync(iconsDoc, "utf8");
        for (const line of text.split("\n")) {
          if (/\|\s*gap\s*\|/i.test(line)) {
            warnings.push(`Product "${pack.id}" has unmapped icon role in icons.md: ${line.trim()}`);
          }
        }
      }

      // Page references
      const pr = pack.pageReferences;
      if (!pr?.registry || pr.registry.version !== 1) {
        errors.push(`Product "${pack.id}" is missing a valid pageReferences registry.`);
      } else {
        const seenIds = new Set();
        const seenCodes = new Set();
        const registeredRoutes = new Set();
        for (const page of pr.registry.pages) {
          const expectedId = derivePageId(pack.id, page.route);
          if (page.id !== expectedId) {
            errors.push(
              `Product "${pack.id}" route "${page.route}" page id "${page.id}" should be "${expectedId}".`,
            );
          }
          if (seenIds.has(page.id)) {
            errors.push(`Product "${pack.id}" has duplicate page id "${page.id}".`);
          }
          if (
            !Number.isInteger(page.entryCode) ||
            page.entryCode < 1 ||
            page.entryCode > PAGE_REF_ENTRY_MAX
          ) {
            errors.push(
              `Product "${pack.id}" route "${page.route}" has invalid entryCode ${page.entryCode}.`,
            );
          }
          if (seenCodes.has(page.entryCode)) {
            errors.push(`Product "${pack.id}" has duplicate entryCode ${page.entryCode}.`);
          }
          if (!fs.existsSync(path.join(rootDir, page.file))) {
            errors.push(`Product "${pack.id}" page reference file does not exist: ${page.file}`);
          }
          seenIds.add(page.id);
          seenCodes.add(page.entryCode);
          registeredRoutes.add(page.route);
        }
        const isWorkspaceProfile = dir.startsWith("workspace/profiles/");
        for (const route of routes) {
          if (!registeredRoutes.has(route)) {
            const msg = `Product "${pack.id}" route "${route}" is missing from pageReferences registry.`;
            if (isWorkspaceProfile) {
              warnings.push(
                `${msg} (It still gets a live page ID while prototyping; lock it in pageReferences/registry.json when stable.)`,
              );
            } else {
              errors.push(msg);
            }
          }
        }
        const checkCodeTable = (name, table, max) => {
          const used = new Set();
          for (const [k, v] of Object.entries(table ?? {})) {
            if (!Number.isInteger(v) || v < 0 || v > max) {
              errors.push(`Product "${pack.id}" ${name}.${k} (${v}) exceeds 0..${max}.`);
            }
            if (used.has(v)) {
              errors.push(`Product "${pack.id}" ${name} has duplicate code ${v}.`);
            }
            used.add(v);
          }
        };
        checkCodeTable("presetCodes", pr.presetCodes, PAGE_REF_PRESET_MAX);
        checkCodeTable("stateCodes", pr.stateCodes, PAGE_REF_STATE_MAX);
        checkCodeTable("journeyCodes", pr.journeyCodes, PAGE_REF_JOURNEY_MAX);
        checkCodeTable("presentationCodes", pr.presentationCodes, PAGE_REF_PRESENTATION_MAX);
        if (pr.presentationCodes?.normal !== 0) {
          errors.push(`Product "${pack.id}" presentationCodes.normal must be 0.`);
        }
      }

      // Event conditions are listed only on a page that acts on them (owner, 2026-12-12): its own
      // code reads the set or runs an operation on it. A set listed on the pages leading there is
      // refused; the pick is kept for the whole session, so it still holds when the page is reached.
      const sc = pack.scenarios;
      if (sc && pr?.registry) {
        const fileOf = new Map(pr.registry.pages.map((page) => [page.route, page.file]));
        // The same reading the Test panel gives a page a project adds (conditionReads.ts).
        const productCode = conditionReads(readTsOutsidePages(path.join(rootDir, dir)));
        for (const route of routes) {
          const mains = sc.journeyScopes
            ? [...sc.journeyScopes(route)]
            : [sc.journeyScope(route) || `page:${route}`];
          const sets = [];
          for (const main of mains) {
            if (!main) continue;
            for (const set of [main, ...(sc.conditionSets?.(main) ?? [])]) {
              if (!sets.includes(set) && sc.journeyChoices(set).length > 1) sets.push(set);
            }
          }
          if (!sets.length) continue;
          const file = fileOf.get(route);
          const page = conditionReads(
            file && fs.existsSync(path.join(rootDir, file))
              ? fs.readFileSync(path.join(rootDir, file), "utf8")
              : "",
          );
          for (const set of sets) {
            const isMain = mains.includes(set);
            const acts =
              page.sets.includes(set) ||
              (isMain && page.ownSet) ||
              // A further set may be read by the page's triggers, which live in the product's code.
              (!isMain && productCode.sets.includes(set));
            if (!acts) {
              errors.push(
                `Product "${pack.id}" lists the event conditions "${set}" on page "${route}", but that page never acts on them ` +
                  `(no studio.conditionIn("${set}"), no operation with scope "${set}"${isMain ? ", no studio.sceneJourney" : ""} in ${file ?? "its page file"}). ` +
                  `A condition is listed only on the page it changes: give the set to that page alone in scenarios.journeyScope.`,
              );
            }
          }
        }
      }

      // Async triggers in scenarios.ts must use platform `studio.waitFor(ms)` or `studio.runOperation`,
      // never raw setTimeout/setInterval, so leaving the screen cancels them cleanly.
      const scenarioFiles = [
        path.join(rootDir, dir, "scenarios.ts"),
        ...(fs.existsSync(path.join(rootDir, dir, "scenarios"))
          ? fs
              .readdirSync(path.join(rootDir, dir, "scenarios"))
              .filter((f) => f.endsWith(".ts"))
              .map((f) => path.join(rootDir, dir, "scenarios", f))
          : []),
      ];
      for (const sf of scenarioFiles) {
        if (!fs.existsSync(sf)) continue;
        const src = fs.readFileSync(sf, "utf8");
        const stripped = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
        if (/\b(?:setTimeout|setInterval)\s*\(/.test(stripped)) {
          const relSf = path.relative(rootDir, sf).split(path.sep).join("/");
          errors.push(
            `${relSf}: raw setTimeout/setInterval in scenarios bypasses request cancellation and breaks trigger watching; use await studio.waitFor(ms) or studio.runOperation().`,
          );
        }
      }

      // Every jump arrives the way its path arrives (owner, 2026-12-13). A page that can draw
      // nothing says what it needs, and every step of every flow, Master's and the projects', opens
      // with what its page needs: from the flow's own opening when it has one, else by a way the
      // studio finds (another flow that leads there, or starting data that has it).
      if (pr?.registry && pack.data?.presets?.length) {
        const { findRoute } = await server.ssrLoadModule("/src/platform/app/arrival.ts");
        const { trialStudio, wayToArrive } = await server.ssrLoadModule("/src/platform/app/pageNeeds.ts");
        const { normalizeFlow, chartOf } = await server.ssrLoadModule("/src/studio/projects/flows.ts");
        for (const page of pr.registry.pages) {
          const file = path.join(rootDir, page.file);
          if (!fs.existsSync(file) || !page.file.endsWith(".vue")) continue;
          if (canDrawNothing(fs.readFileSync(file, "utf8")) && !findRoute(pack, page.route)?.needs) {
            errors.push(
              `Product "${pack.id}" page "${page.route}" (${page.file}) can draw nothing (all of its template sits under v-if or v-for), ` +
                `but its route says nothing of what it needs. Give the route needs() and arrive() (platform/app/types.ts), ` +
                `so a jump never lands on a blank screen with no way on.`,
            );
          }
        }
        const flows = [...scenarios0(pack)];
        for (const project of listProjectRoots(rootDir).filter((p) => p.productId === pack.id)) {
          const flowFile = path.join(rootDir, project.dir, "flow.json");
          if (!fs.existsSync(flowFile)) continue;
          let doc;
          try {
            doc = normalizeFlow(JSON.parse(fs.readFileSync(flowFile, "utf8")));
          } catch {
            continue;
          }
          for (const flow of doc.flows) {
            const chart = chartOf(flow);
            flows.push({ ...chart, title: `${project.slug}: ${chart.title}`, borrows: true });
          }
        }
        const firstPreset = pack.data.presets[0].id;
        // The studio as a flow's opening sees it: the first starting data, and nothing else acts.
        const freshStudio = () =>
          new Proxy(
            { pack, data: ref(pack.data.create(firstPreset)), startingData: ref(firstPreset) },
            { get: (target, prop) => (prop in target ? target[prop] : () => undefined) },
          );
        for (const flow of flows) {
          const entryRoute = flow.nodes?.find((node) => node.route)?.route;
          for (const node of flow.nodes ?? []) {
            const route = node.route && findRoute(pack, node.route);
            if (!route?.needs) continue;
            const studio = freshStudio();
            let unmet = null;
            if (flow.start) {
              const trial = trialStudio(studio);
              try {
                flow.start(trial);
                unmet = route.needs(trial) || null;
              } catch (error) {
                unmet = `(its check failed: ${error?.message ?? error})`;
              }
            } else {
              const way = wayToArrive(studio, node.route, flows, flow);
              unmet = way && "unmet" in way ? way.unmet || "what it shows" : null;
            }
            if (unmet && flow.borrows) {
              // A project's step on a Master page borrows it: viewing it out of the flow's own
              // opening is allowed (owner, 2026-12-13), and a jump opens it with data that has what
              // it needs. Cutting it is the designer's call, so this is a note.
              notes.push(
                `Product "${pack.id}" flow "${flow.title}": step "${node.label}" (${node.route}) borrows a Master page that needs ${unmet}; ` +
                  `the flow's opening has none, so a jump there opens it with data that has it.`,
              );
            } else if (unmet && flow.start && node.route !== entryRoute) {
              // Later steps in a flow whose entry screen starts blank (e.g. a search form on step 1)
              // are valid as long as another flow or starting data lets a direct jump open them.
              const fallback = wayToArrive(studio, node.route, flows, flow);
              if (fallback && "unmet" in fallback) {
                errors.push(
                  `Product "${pack.id}" flow "${flow.title}": step "${node.label}" (${node.route}) cannot open, ` +
                    `because its page needs ${unmet} and neither the flow's opening nor any starting data has it.`,
                );
              } else {
                notes.push(
                  `Product "${pack.id}" flow "${flow.title}": step "${node.label}" (${node.route}) needs ${unmet} after "${entryRoute}"; ` +
                    `a direct jump opens it with data that has it.`,
                );
              }
            } else if (unmet) {
              errors.push(
                `Product "${pack.id}" flow "${flow.title}": step "${node.label}" (${node.route}) cannot open, ` +
                  `because its page needs ${unmet} and ${flow.start ? "the flow's opening has none" : "no starting data has it"}. ` +
                  `Open the flow with data that has it, or take the step out of the flow.`,
              );
            }
          }
        }
      }

      // Authored journeys structural check (§9.10)
      const catalogFile = path.join(knowledgePath, "sources/catalog.json");
      const decisionsFile = path.join(knowledgePath, "sources/decisions/index.json");
      const knownFeatures = fs.existsSync(catalogFile)
        ? new Set(
            (JSON.parse(fs.readFileSync(catalogFile, "utf8")).features ?? []).map((f) => f.id),
          )
        : new Set();
      const knownDecisions = fs.existsSync(decisionsFile)
        ? new Set(
            (JSON.parse(fs.readFileSync(decisionsFile, "utf8")).decisions ?? []).map((d) => d.id),
          )
        : new Set();

      const scenarios = [
        ...(pack.overviewJourney ? [pack.overviewJourney] : []),
        ...(pack.journeys ?? []).flatMap((domain) => domain.scenarios ?? []),
      ];
      const seenScenarios = new Set();
      for (const scenario of scenarios) {
        if (seenScenarios.has(scenario.id)) {
          errors.push(`Product "${pack.id}" has duplicate journey scenario id "${scenario.id}".`);
        }
        seenScenarios.add(scenario.id);
        const nodeIds = new Set();
        const coords = new Set();
        for (const node of scenario.nodes ?? []) {
          if (nodeIds.has(node.id)) {
            errors.push(`Scenario "${scenario.id}" has duplicate node id "${node.id}".`);
          }
          nodeIds.add(node.id);
          const coord = `${node.column}:${node.lane ?? 0}`;
          if (coords.has(coord)) {
            errors.push(`Scenario "${scenario.id}" has duplicate (column,lane) ${coord}.`);
          }
          coords.add(coord);
          if (node.route && !routes.has(node.route)) {
            errors.push(`Scenario "${scenario.id}" node "${node.id}" references unknown route "${node.route}".`);
          }
        }
        const adj = new Map();
        for (const edge of scenario.edges ?? []) {
          if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
            errors.push(
              `Scenario "${scenario.id}" edge ${edge.from}->${edge.to} references a missing step.`,
            );
            continue;
          }
          adj.set(edge.from, [...(adj.get(edge.from) ?? []), edge.to]);
        }
        if (scenario.nodes?.length) {
          const visited = new Set([scenario.nodes[0].id]);
          const queue = [scenario.nodes[0].id];
          while (queue.length) {
            const cur = queue.shift();
            for (const nxt of adj.get(cur) ?? []) {
              if (!visited.has(nxt)) {
                visited.add(nxt);
                queue.push(nxt);
              }
            }
          }
          for (const node of scenario.nodes) {
            if (!visited.has(node.id)) {
              errors.push(`Scenario "${scenario.id}" step "${node.id}" is unreachable from first step.`);
            }
          }
        }
        if (knownFeatures.size > 0 && scenario.sourceFeature && !knownFeatures.has(scenario.sourceFeature)) {
          errors.push(
            `Scenario "${scenario.id}" sourceFeature "${scenario.sourceFeature}" not found in catalog.json.`,
          );
        }
        for (const decisionId of scenario.sourceDecisionIds ?? []) {
          if (!knownDecisions.has(decisionId)) {
            errors.push(
              `Scenario "${scenario.id}" decision "${decisionId}" not found in decisions/index.json.`,
            );
          }
        }
      }
    }

    // --- Every colour a file uses exists in the design system it is drawn with ----------------
    // A token that does not exist draws nothing and says nothing, so it is caught here. This is
    // also what refuses a name from before the colours were renamed (LEGACY_COLOR_NAMES).
    const { COLOR_ROLES, LEGACY_COLOR_NAMES } = await server.ssrLoadModule("/src/platform/app/foundations.ts");
    const colourUses = (relDir) => {
      const uses = [];
      const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            if (entry.name !== "node_modules") walk(full);
          } else if (/\.(vue|css|ts)$/.test(entry.name)) {
            const text = fs.readFileSync(full, "utf8");
            for (const m of text.matchAll(/--app-color-([a-z0-9]+(?:-[a-z0-9]+)*)(\s*,)?/g)) {
              uses.push({
                token: m[1],
                hasFallback: Boolean(m[2]),
                where: `${path.relative(rootDir, full).split(path.sep).join("/")}:${text.slice(0, m.index).split("\n").length}`,
              });
            }
          }
        }
      };
      const abs = path.join(rootDir, relDir);
      if (fs.existsSync(abs)) walk(abs);
      return uses;
    };
    const renamed = (token) =>
      token in LEGACY_COLOR_NAMES && LEGACY_COLOR_NAMES[token] !== token
        ? ` It was renamed: use --app-color-${LEGACY_COLOR_NAMES[token]} (or the token for what this use is).`
        : "";
    const checkColours = (relDir, dsId) => {
      const defined = coloursOf.get(dsId);
      if (!defined) return;
      const seen = new Set();
      for (const use of colourUses(relDir)) {
        if (defined.has(use.token) || seen.has(use.token)) continue;
        seen.add(use.token);
        errors.push(`${use.where}: uses --app-color-${use.token}, which "${dsId}" does not define.${renamed(use.token)}`);
      }
    };
    for (const ds of dsFolders) checkColours(ds.dir, ds.id);
    const productDs = new Map();
    for (const product of productFolders) {
      const packText = fs.readFileSync(path.join(rootDir, product.dir, "pack.ts"), "utf8");
      const dsId = /designSystem:\s*"([^"]+)"/.exec(packText)?.[1];
      if (dsId) {
        productDs.set(product.id, dsId);
        checkColours(product.dir, dsId);
      }
    }
    // Project pages (samples, user profiles and author-sample branches) must also use only tokens
    // defined by their product's design system.
    for (const project of listProjectRoots(rootDir)) {
      const dsId = productDs.get(project.productId);
      if (dsId) checkColours(`${project.dir}/pages`, dsId);
    }
    // The Platform and the tool are drawn with every design system, so they may use only the
    // tokens every design system has (or give a fallback).
    const standard = new Set([...Object.keys(COLOR_ROLES), "surface-header"]);
    for (const relDir of ["src/platform", "src/studio"]) {
      const seen = new Set();
      for (const use of colourUses(relDir)) {
        if (standard.has(use.token) || use.hasFallback || seen.has(use.token)) continue;
        seen.add(use.token);
        errors.push(
          `${use.where}: uses --app-color-${use.token}, which is not a token every design system has.${renamed(use.token)}`,
        );
      }
    }

    return { ok: errors.length === 0, errors, warnings, notes, dsCount: dsMap.size, productCount: productFolders.length };
  } finally {
    await server.close();
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  const result = await checkPacks(rootDir);
  for (const n of result.notes) console.log("NOTE:", n);
  for (const w of result.warnings) console.warn("WARN:", w);
  if (!result.ok) {
    for (const err of result.errors) console.error("ERROR:", err);
    process.exit(1);
  }
  console.log(
    `Packs check passed (${result.dsCount} design system(s), ${result.productCount} product pack(s)).`,
  );
}
