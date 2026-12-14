// Planted-defect negative-control suite: deliberately injects 10 common mistakes into a throwaway
// profile and project branch, and proves Ninode's automated gates catch and reject all 10.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkUiBoundaries } from "../scripts/check-ui-boundaries.mjs";
import { checkPacks } from "../scripts/check-packs.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

test("planted-defect suite: UI boundaries catch all 7 common mistakes on project pages and respect /* measured */", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-neg-ui-"));
  try {
    fs.cpSync(path.join(root, "src"), path.join(tmp, "src"), { recursive: true });
    const projPages = path.join(tmp, "workspace/profiles/demo/projects/try-b/pages/forks");
    fs.mkdirSync(projPages, { recursive: true });
    fs.mkdirSync(path.join(tmp, "workspace/profiles/demo/app"), { recursive: true });

    // Plant 7 distinct violations inside a project fork page (previously completely unscanned!):
    // 1. Raw hex colour, 2. Fixed phone-frame width (390px), 3. :hover rule,
    // 4. Workbench --studio-* token, 5. Private --starter-* token,
    // 6. Workbench UI import, 7. Unmarked raw px (caught under strictPx)
    fs.writeFileSync(
      path.join(projPages, "home.vue"),
      `<script setup lang="ts">
import { UiButton } from "../../../../../../../src/studio/ui";
void UiButton;
</script>
<template>
  <div class="bad" style="color: #abcdef">Hi</div>
</template>
<style scoped>
.bad:hover {
  width: 390px;
  background: #ff0000;
  border-color: var(--studio-accent);
  color: var(--starter-ink);
  font-size: 15px;
  padding: 18px;
}
.ok-measured {
  /* measured: hero code */
  font-size: 40px;
}
</style>
`,
    );

    const resDefault = checkUiBoundaries(tmp);
    assert.equal(resDefault.ok, false);
    const defaultErrors = resDefault.errors.join("\n");
    const defaultWarnings = resDefault.warnings.join("\n");
    // Exploration mode on a Project branch: raw colours warn (never block rough A/B ideas),
    // while real phone breakage stays a hard error.
    assert.match(defaultWarnings, /home\.vue:.*raw colour.*#ff0000/i, "1. warns on raw hex colour during project exploration");
    assert.match(defaultWarnings, /home\.vue:.*raw colour in inline style/i, "1b. warns on inline raw hex colour during project exploration");
    assert.match(defaultErrors, /home\.vue:.*fixed phone width.*390px/i, "2. catches fixed 390px phone width");
    assert.match(defaultErrors, /home\.vue:.*:hover/i, "3. catches :hover in project page");
    assert.match(defaultErrors, /home\.vue:.*--studio-\*/i, "4. catches --studio-* token in project page");
    assert.match(defaultErrors, /home\.vue:.*private DS token/i, "5. catches private --starter-* token");
    assert.match(defaultErrors, /home\.vue:.*must not import workbench code/i, "6. catches workbench import");

    // Strict mode (Master merge check) turns raw colours + unmarked raw px into hard errors,
    // while still respecting /* measured */.
    const resStrict = checkUiBoundaries(tmp, { strictPx: true, strictColors: true });
    assert.equal(resStrict.ok, false);
    const strictErrors = resStrict.errors.join("\n");
    assert.match(strictErrors, /home\.vue:.*raw colour.*#ff0000/i, "1c. catches raw hex colour under strictColors");
    assert.match(strictErrors, /home\.vue:.*raw px value "15px"/i, "7. catches unmarked raw px under strictPx");
    assert.doesNotMatch(strictErrors, /"40px"/, "respects /* measured */ comment");

    // On Master/product pages (app/), raw colours are always a hard error even without strictColors.
    fs.writeFileSync(
      path.join(tmp, "workspace/profiles/demo/app/MasterPage.vue"),
      `<template><div class="m">Hi</div></template><style scoped>.m { color: #123456; }</style>\n`,
    );
    const resMaster = checkUiBoundaries(tmp);
    assert.match(resMaster.errors.join("\n"), /MasterPage\.vue:.*raw colour.*#123456/i, "1d. raw colour on Master page is always a hard error");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("planted-defect suite: checkPacks catches undefined token in project page, raw setTimeout in scenarios, and blank v-if route", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-neg-packs-"));
  try {
    fs.cpSync(path.join(root, "src"), path.join(tmp, "src"), { recursive: true });
    fs.cpSync(path.join(root, ".md"), path.join(tmp, ".md"), { recursive: true });
    fs.symlinkSync(path.join(root, "node_modules"), path.join(tmp, "node_modules"));

    // 8. Undefined --app-color-* token inside a project page on blank
    const projDir = path.join(tmp, "workspace/profiles/blank/projects/bad-proj/pages/new");
    fs.mkdirSync(projDir, { recursive: true });
    fs.writeFileSync(
      path.join(projDir, "oops.vue"),
      `<template><div class="x">Hi</div></template><style scoped>.x { color: var(--app-color-totally-fake); }</style>\n`,
    );

    // 9. Raw setTimeout inside scenarios.ts on a throwaway profile + 10. Blank v-if page without needs()
    const profApp = path.join(tmp, "workspace/profiles/broken/app");
    fs.mkdirSync(path.join(profApp, "pages"), { recursive: true });
    fs.mkdirSync(path.join(profApp, "pageReferences"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "workspace/profiles/broken/knowledge/app"), { recursive: true });
    fs.writeFileSync(
      path.join(profApp, "pages/BlankOnly.vue"),
      `<template><section v-if="false">Never shown</section></template>\n`,
    );
    fs.writeFileSync(
      path.join(profApp, "scenarios.ts"),
      `export const badScenarios = {
  journeyScope: () => "app",
  journeyChoices: () => [{ id: "happy", label: "OK" }],
  pageStates: () => [{ id: "ready", label: "Ready" }],
  sectionSlots: () => [],
  pageData: () => ({ fields: [], capabilities: [] }),
  branches: {
    empty: {
      label: "Bad",
      branches: [{ id: "b1", label: "Wait", target: "Done", run: () => { setTimeout(() => {}, 500); } }],
    },
  },
};\n`,
    );
    const { derivePageId } = await import("../src/platform/engine/pageReferences/model.ts");
    fs.writeFileSync(
      path.join(profApp, "pageReferences/registry.json"),
      JSON.stringify({
        version: 1,
        pages: [
          {
            id: derivePageId("broken", "empty"),
            entryCode: 1,
            route: "empty",
            flow: "root",
            file: "workspace/profiles/broken/app/pages/BlankOnly.vue",
          },
        ],
      }),
    );
    fs.writeFileSync(
      path.join(profApp, "pack.ts"),
      `import BlankOnly from "./pages/BlankOnly.vue";
import { badScenarios } from "./scenarios";
import registry from "./pageReferences/registry.json" with { type: "json" };
export default {
  id: "broken",
  name: "Broken",
  version: "0.1.0",
  designSystem: "starter",
  locales: [{ id: "en", label: "English", lang: "en" }],
  rootScreens: [{ id: "empty", label: "Empty", component: BlankOnly }],
  homeRoute: "empty",
  domains: [],
  featureRoutes: [],
  featureEntries: [],
  entrySlots: ["empty"],
  data: { presets: [{ id: "default", name: "Default", description: "d" }], create: () => ({ updatedAt: "2026-12-14T00:00:00Z" }), validate: (x) => ({ data: x }), clearInteractions: (x) => x, fields: [] },
  scenarios: badScenarios,
  journeys: [],
  pageReferences: { registry, presetCodes: { default: 0 }, stateCodes: { ready: 0 }, journeyCodes: { happy: 0 }, presentationCodes: { normal: 0 } },
  knowledge: "workspace/profiles/broken/knowledge/app",
};\n`,
    );

    const res = await checkPacks(tmp);
    assert.equal(res.ok, false);
    const joined = res.errors.join("\n");
    assert.match(joined, /totally-fake/, "8. catches undefined --app-color-* token in project page");
    assert.match(joined, /raw setTimeout\/setInterval in scenarios/, "9. catches raw setTimeout in scenarios.ts");
    assert.match(joined, /can draw nothing.*needs\(\)/, "10. catches blank v-if template without needs()");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
