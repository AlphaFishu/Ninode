import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkLayers } from "../scripts/check-layers.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

function makeFixture(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-layers-"));
  for (const [relPath, content] of Object.entries(files)) {
    const abs = path.join(dir, relPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, "utf8");
  }
  return dir;
}

test("checkLayers passes on the real repository tree", () => {
  const res = checkLayers(root);
  assert.equal(res.ok, true, res.problems.join("\n"));
  assert.ok(res.checked > 100);
});

test("checkLayers catches root-absolute /src/studio, /samples, CSS @import, dynamic import, and source-ID leaks", () => {
  const dir = makeFixture({
    "samples/demo-app/app/pack.ts": `export default { id: "demo-app" };\n`,
    "samples/demo-app/app/BadPage.vue": [
      "<script setup lang='ts'>",
      `import StudioShell from "/src/studio/StudioShell.vue";`,
      `import { r } from "/src/platform/engine/router";`,
      "void StudioShell; void r;",
      "</script>",
      "<template><div /></template>",
      `<style scoped>@import "/src/studio/ui/tokens.css";</style>`,
    ].join("\n"),
    "src/platform/device/BadPlatform.ts": [
      `import x from "/src/studio/StudioShell.vue";`,
      `export const load = () => import("/samples/demo-app/app/pack");`,
      "void x;",
    ].join("\n"),
    "src/studio/BadWorkbench.ts": `export const special = "demo-app";\n`,
  });

  try {
    const res = checkLayers(dir);
    assert.equal(res.ok, false);
    const joined = res.problems.join("\n");
    assert.match(joined, /BadPage\.vue: a Source may not import the Workbench \(src\/studio\/StudioShell\.vue\)/);
    assert.match(joined, /BadPage\.vue: a Source may import only src\/platform\/app, not src\/platform\/engine\/router/);
    assert.match(joined, /BadPage\.vue: a Source may not import the Workbench \(src\/studio\/ui\/tokens\.css\)/);
    assert.match(joined, /BadPlatform\.ts: the Platform may not import the Workbench \(src\/studio\/StudioShell\.vue\)/);
    assert.match(joined, /BadPlatform\.ts: the Platform may not import a Source directly \(samples\/demo-app\/app\/pack\)/);
    assert.match(joined, /BadWorkbench\.ts: names the Source "demo-app"/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("checkLayers catches unauthorized import.meta.glob across layers while allowing only pages.ts project globs", () => {
  const dir = makeFixture({
    "samples/demo-app/app/pack.ts": `export default { id: "demo-app" };\n`,
    "src/studio/projects/pages.ts": [
      `export const ok = import.meta.glob([`,
      `  "/workspace/profiles/*/projects/*/pages/*/*.vue",`,
      `  "/workspace/author-samples/*/projects/*/pages/*/*.vue",`,
      `  "/samples/*/projects/*/pages/*/*.vue",`,
      `]);`,
      `export const bad = import.meta.glob("/samples/*/app/*.vue");`,
    ].join("\n"),
    "src/studio/BadGlob.ts": `export const sneaky = import.meta.glob("/samples/*/projects/*/pages/*/*.vue");\n`,
    "samples/demo-app/app/BadGlob.ts": `export const sneaky = import.meta.glob("/src/studio/**/*.vue");\n`,
  });

  try {
    const res = checkLayers(dir);
    assert.equal(res.ok, false);
    const joined = res.problems.join("\n");
    assert.doesNotMatch(joined, /pages\.ts:.*projects\/\*\/pages/);
    assert.match(joined, /pages\.ts: the Workbench may not import a Source directly \(samples\/\*\/app\/\*\.vue\)/);
    assert.match(joined, /BadGlob\.ts: the Workbench may not import a Source directly \(samples\/\*\/projects\/\*\/pages\/\*\/\*\.vue\)/);
    assert.match(joined, /samples\/demo-app\/app\/BadGlob\.ts: a Source may not import the Workbench \(src\/studio\/\*\*\/\*\.vue\)/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
