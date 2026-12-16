import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportProdRelease } from "../scripts/release-export.mjs";
import { sha256File } from "../scripts/release-files.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

test("release export copies allow-list only, excludes private/owner files, ships empty preferences, and records valid SHA-256 manifest", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-release-"));
  const dest = path.join(tmp, "prod");
  try {
    const res = exportProdRelease(root, dest);
    assert.ok(res.fileCount > 30);

    // Excluded private roots must not exist in Prod export
    assert.equal(fs.existsSync(path.join(dest, ".md/owner")), false);
    assert.equal(fs.existsSync(path.join(dest, ".md/project")), false);
    assert.equal(fs.existsSync(path.join(dest, "work")), false);
    assert.equal(fs.existsSync(path.join(dest, "local")), false);

    // No designer data ships: the old projects folder stays behind, and workspace/ contains ONLY
    // the freshly synthesized empty profiles placeholder (never author-samples or master's workspace/).
    assert.equal(fs.existsSync(path.join(dest, "projects")), false);
    assert.deepEqual(fs.readdirSync(path.join(dest, "workspace")), ["profiles"]);
    assert.deepEqual(fs.readdirSync(path.join(dest, "workspace/profiles")), [".gitkeep"]);
    assert.equal(fs.statSync(path.join(dest, "workspace/profiles/.gitkeep")).size, 0);

    // Distribution AGENTS.md template replaces Playground-only instructions
    const agentsText = fs.readFileSync(path.join(dest, "AGENTS.md"), "utf8");
    assert.match(agentsText, /standalone product/);
    assert.doesNotMatch(agentsText, /routine tasks change this working copy \(Playground\)/);

    // Manifest file hashes match disk byte-for-byte
    const manifest = JSON.parse(fs.readFileSync(path.join(dest, ".ninode/release.json"), "utf8"));
    assert.equal(manifest.schema, 1);
    assert.ok(manifest.routes.includes("blank:empty"));
    for (const [rel, hash] of Object.entries(manifest.files)) {
      assert.equal(sha256File(path.join(dest, rel)), hash, `hash mismatch for ${rel}`);
    }

    // Refuses overwrite without --refresh; succeeds with backup when --refresh is set
    assert.throws(() => exportProdRelease(root, dest), /not empty/);
    const refreshed = exportProdRelease(root, dest, { refresh: true });
    assert.ok(refreshed.backupDir && fs.existsSync(refreshed.backupDir));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("a Source that says it is local only is left out of a release, with its pictures, notes and projects", async () => {
  const { collectReleaseFiles, collectRouteInventory, localOnlyPaths } = await import("../scripts/release-files.mjs");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-localonly-"));
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(ws, rel)), { recursive: true });
    fs.writeFileSync(path.join(ws, rel), text);
  };
  try {
    // One Source that ships and one kept for reference, each with a design system, a picture and notes.
    write("src/products/shipped/pack.ts", `export default { id: "shipped", designSystem: "shipped-ui" };\n`);
    write("src/products/shipped/pageReferences/registry.json", JSON.stringify({ pages: [{ route: "home" }] }));
    write("src/design-systems/shipped-ui/adapter.ts", `export default { id: "shipped-ui" };\n`);
    write("public/assets/products/shipped/photo.webp", "x");
    write(".md/products/shipped/README.md", "# shipped\n");
    write("src/products/kept/pack.ts", `export default {\n  id: "kept",\n  localOnly: true,\n  designSystem: "kept-ui",\n};\n`);
    write("src/products/kept/pageReferences/registry.json", JSON.stringify({ pages: [{ route: "home" }] }));
    write("src/design-systems/kept-ui/adapter.ts", `export default {\n  id: "kept-ui",\n  localOnly: true,\n};\n`);
    write("public/assets/products/kept/photo.webp", "x");
    write(".md/products/kept/README.md", "# kept\n");
    write(".md/design-systems/kept-ui/README.md", "# kept-ui\n");
    // The same for a Source kept in its own folder.
    write("samples/own/app/pack.ts", `export default {\n  id: "own",\n  localOnly: true,\n};\n`);
    write("samples/own/assets/photo.webp", "x");
    write("samples/own/knowledge/app/README.md", "# own\n");
    write("samples/own/projects/idea/project.json", "{}\n");
    // Said on one line, it counts; said only in a comment, it does not.
    write("samples/brief/design-system/adapter.ts", `export default { id: "brief-ui", localOnly: true };\n`);
    write("samples/told/design-system/adapter.ts", `// localOnly: true would keep it here\nexport default { id: "told-ui" };\n`);
    // The designer's own app is never listed, even when a studio folder is refreshed in place.
    write("workspace/profiles/mine/app/pack.ts", `export default { id: "mine" };\n`);
    write("workspace/profiles/mine/app/pageReferences/registry.json", JSON.stringify({ pages: [{ route: "secret" }] }));

    assert.deepEqual(localOnlyPaths(ws).sort(), [
      ".md/design-systems/kept-ui",
      ".md/products/kept",
      "public/assets/products/kept",
      "samples/brief/design-system",
      "samples/brief/knowledge/design-system",
      "samples/own/app",
      "samples/own/assets",
      "samples/own/knowledge/app",
      "samples/own/projects",
      "src/design-systems/kept-ui",
      "src/products/kept",
    ]);
    const files = collectReleaseFiles(ws);
    assert.ok(files.includes("src/products/shipped/pack.ts"));
    assert.ok(files.includes("public/assets/products/shipped/photo.webp"));
    assert.ok(files.includes(".md/products/shipped/README.md"));
    assert.equal(
      files.some((f) => f.includes("kept") || f.startsWith("samples/own/") || f.startsWith("samples/brief/")),
      false,
      files.join("\n"),
    );
    assert.ok(files.includes("samples/told/design-system/adapter.ts"));
    assert.deepEqual(collectRouteInventory(ws), ["shipped:home"]);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("release export refuses to write when static quality gates detect a layer violation", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-release-gate-"));
  const badRoot = path.join(tmp, "src-root");
  const dest = path.join(tmp, "out");
  try {
    fs.mkdirSync(path.join(badRoot, "src/platform/device"), { recursive: true });
    fs.writeFileSync(
      path.join(badRoot, "src/platform/device/BadPlatform.ts"),
      `import x from "/src/studio/StudioShell.vue"; void x;\n`,
      "utf8",
    );
    assert.throws(() => exportProdRelease(badRoot, dest), /Release blocked by layer check/);
    assert.equal(fs.existsSync(dest), false, "destination must not be created when quality gate fails");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
