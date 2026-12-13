import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { build } from "vite";
import vue from "@vitejs/plugin-vue";
import sourceAssets from "../scripts/source-assets-plugin.mjs";

// A build carries nothing of the designer's own work (finding 9 of the 0.1.0 review, and the
// re-check's regression): it succeeds with their project pages present, and neither their code,
// their pages nor their folder names reach it.
test("a build succeeds with the designer's own apps and pages present, and carries none of them", async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ninode-build-")));
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  };
  try {
    write("index.html", '<!doctype html><script type="module" src="/src/main.js"></script>');
    // The same shapes the studio uses: the own-app list, and project pages found in development only.
    write(
      "src/products/own.ts",
      'export default import.meta.glob("../../workspace/profiles/*/app/pack.ts", { eager: true, import: "default" });\n',
    );
    write(
      "src/main.js",
      [
        'import own from "./products/own.ts";',
        "const pages = import.meta.env.DEV",
        '  ? import.meta.glob(["/workspace/profiles/*/projects/*/pages/*/*.vue", "/workspace/author-samples/*/projects/*/pages/*/*.vue"])',
        "  : {};",
        "console.log(Object.keys(own), Object.keys(pages));",
        "",
      ].join("\n"),
    );
    write("workspace/profiles/secretco/app/pack.ts", 'export default { id: "SECRET_PACK" };\n');
    write("workspace/profiles/secretco/projects/idea/pages/new/a.vue", "<template><div>SECRET_PAGE</div></template>\n");
    write("workspace/author-samples/meridian-v2/projects/probe/pages/new/t.vue", "<template><div>PROBE_PAGE</div></template>\n");

    const output = await build({
      root,
      configFile: false,
      plugins: [vue(), sourceAssets()],
      logLevel: "silent",
      build: { write: false, minify: false },
    });
    const text = [output]
      .flat()
      .flatMap((o) => o.output)
      .map((chunk) => (chunk.type === "chunk" ? chunk.code : String(chunk.source)))
      .join("\n");
    assert.ok(text.includes("console.log"), "the bundle was produced");
    for (const secret of ["SECRET_PACK", "SECRET_PAGE", "PROBE_PAGE", "secretco", "workspace/"]) {
      assert.equal(text.includes(secret), false, secret);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// A Source that says it is local only is left out of a build, folder name and all; shared code
// that needs it stops the build with a plain reason instead of a broken bundle.
test("a build leaves a local-only Source out by name, and refuses shared code that needs it", async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ninode-build-local-")));
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  };
  const run = () =>
    build({
      root,
      configFile: false,
      plugins: [sourceAssets()],
      logLevel: "silent",
      build: { write: false, minify: false },
    });
  try {
    write("index.html", '<!doctype html><script type="module" src="/src/main.js"></script>');
    write(
      "src/main.js",
      'const all = import.meta.glob("/samples/*/design-system/adapter.ts", { eager: true, import: "default" });\nconsole.log(all);\n',
    );
    write("samples/shared/design-system/adapter.ts", 'export default { id: "SHARED_DS" };\n');
    write("samples/refsys/design-system/adapter.ts", 'export default {\n  id: "REF_DS",\n  localOnly: true,\n};\n');

    const output = await run();
    const text = [output]
      .flat()
      .flatMap((o) => o.output)
      .map((chunk) => (chunk.type === "chunk" ? chunk.code : String(chunk.source)))
      .join("\n");
    assert.ok(text.includes("SHARED_DS"), "the shared design system is built");
    assert.equal(text.includes("REF_DS"), false);
    assert.equal(text.includes("refsys"), false);

    // A shared app that uses the local-only design system cannot be built without it.
    write("samples/shared/app/pack.ts", 'import ds from "../../refsys/design-system/adapter.ts";\nexport default { id: "shared", ds };\n');
    write("src/main.js", 'import pack from "/samples/shared/app/pack.ts";\nconsole.log(pack);\n');
    await assert.rejects(run, /Mark both Sources local only, or neither/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// The corners the second re-check of 0.1.0 found (finding 1 and choice 1): letter case, links,
// one-line flags, pictures in public/, and folder searches written in any shape.
test("a build keeps private folders out in every corner, and stops on what it cannot check", async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ninode-build-corners-")));
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  };
  const outDir = path.join(root, "dist");
  const run = () =>
    build({
      root,
      configFile: false,
      plugins: [vue(), sourceAssets()],
      logLevel: "silent",
      build: { outDir, minify: false, rollupOptions: { external: ["vue"] } },
    });
  const bundled = () => {
    const files = fs.readdirSync(outDir, { recursive: true }).map(String);
    return files.join("\n") + "\n" + files.filter((f) => /\.(js|css|html)$/.test(f)).map((f) => fs.readFileSync(path.join(outDir, f), "utf8")).join("\n");
  };
  try {
    write("index.html", '<!doctype html><script type="module" src="/src/main.ts"></script>');
    write("workspace/profiles/secretco/app/pack.ts", 'export default { id: "SECRET_PACK" };\n');
    write("workspace/profiles/secretco/app/leaf.ts", 'export const leaf = "SECRET_LEAF";\n');
    // Local only, said on one line, and set up in the studio's own folders with a picture in public/.
    write("src/products/splitpriv/pack.ts", 'export default { id: "splitpriv", localOnly: true };\n');
    write("public/assets/products/splitpriv/secret.svg", "<svg><!-- SECRET_PICTURE --></svg>");
    write("samples/hidden/design-system/adapter.ts", 'export default { id: "HIDDEN_DS", localOnly: true };\n');
    write("samples/open/design-system/adapter.ts", 'export default { id: "OPEN_DS" };\n');
    write("src/pick/a.ts", 'export default "PICKED";\n');
    write(
      "src/main.ts",
      [
        'import Page from "./Page.vue";',
        // A search starting inside workspace/, one mixing folders, a typed one, a character class.
        'const inside = import.meta.glob<Record<string, () => void>>("/workspace/profiles/*/app/pack.ts", { eager: true });',
        'const mixed = import.meta.glob(["/samples/*/design-system/adapter.ts", "/workspace/**/*.ts"], { eager: true });',
        'const picked = import.meta.glob(["./[a-z]*/*.ts"], { eager: true });',
        'const text = `import.meta.glob("/samples/*/design-system/adapter.ts")`;',
        "console.log(Page, inside, mixed, picked, text);",
        "",
      ].join("\n"),
    );
    write(
      "src/Page.vue",
      '<script setup lang="ts">\nconst found = import.meta.glob("../workspace/profiles/*/app/*.ts", { eager: true });\n</script>\n<template><p>{{ Object.keys(found).length }}</p></template>\n',
    );

    await run();
    const text = bundled();
    for (const shared of ["OPEN_DS", "PICKED", "console.log"]) assert.ok(text.includes(shared), shared);
    for (const secret of ["SECRET_PACK", "SECRET_LEAF", "secretco", "SECRET_PICTURE", "splitpriv", "HIDDEN_DS", "samples/hidden", "workspace/"]) {
      assert.equal(text.includes(secret), false, secret);
    }

    // Naming a private file stops the build, whatever its letter case or the link it goes through.
    write("src/main.ts", 'import { leaf } from "/Workspace/profiles/secretco/app/leaf.ts";\nconsole.log(leaf);\n');
    await assert.rejects(run, /leaves out .*Studio code may not use it/);
    fs.mkdirSync(path.join(root, "samples/linked"), { recursive: true });
    fs.symlinkSync(path.join(root, "workspace/profiles/secretco/app"), path.join(root, "samples/linked/app"));
    write("src/main.ts", 'import { leaf } from "/samples/linked/app/leaf.ts";\nconsole.log(leaf);\n');
    await assert.rejects(run, /leaves out/);
    fs.rmSync(path.join(root, "samples/linked"), { recursive: true });

    // A search the build cannot read stops it.
    write("src/main.ts", 'const where = "/workspace/profiles/*/app/pack.ts";\nconsole.log(import.meta.glob(where));\n');
    await assert.rejects(run, /src\/main\.ts, line 2: a folder search that is not a plain list of patterns/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
