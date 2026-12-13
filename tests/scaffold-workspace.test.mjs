import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scaffoldDesignSystem } from "../scripts/add-design-system.mjs";
import { scaffoldProduct } from "../scripts/add-product.mjs";
import { listDesignSystems, listProducts } from "../scripts/source-paths.mjs";

test("a new Source is created as one folder in the workspace, and finds the Platform from there", () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-scaffold-"));
  try {
    // The starter design system every new one builds on.
    fs.mkdirSync(path.join(ws, "src/design-systems/starter"), { recursive: true });
    fs.writeFileSync(path.join(ws, "src/design-systems/starter/adapter.ts"), `export default { id: "starter" };\n`);

    const ds = scaffoldDesignSystem(ws, "Atlas UI");
    assert.equal(path.relative(ws, ds.dsDir), path.join("workspace/profiles/atlas/design-system"));
    const adapter = fs.readFileSync(path.join(ds.dsDir, "adapter.ts"), "utf8");
    assert.match(adapter, /from "\.\.\/\.\.\/\.\.\/\.\.\/src\/platform\/app\/types"/);
    assert.match(adapter, /from "\.\.\/\.\.\/\.\.\/\.\.\/src\/design-systems\/starter\/icons"/);
    assert.match(adapter, /knowledge: "workspace\/profiles\/atlas\/knowledge\/design-system"/);

    const product = scaffoldProduct(ws, "Atlas", { designSystem: "atlas-ui" });
    assert.equal(path.relative(ws, product.productDir), path.join("workspace/profiles/atlas/app"));
    const read = (file) => fs.readFileSync(path.join(product.productDir, file), "utf8");
    assert.match(read("pack.ts"), /from "\.\.\/\.\.\/\.\.\/\.\.\/src\/platform\/app\/types"/);
    assert.match(read("data/types.ts"), /from "\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/src\/platform\/app\/types"/);
    assert.match(read("pages/home/index.ts"), /from "\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/src\/platform\/app\/types"/);
    assert.match(read("pack.ts"), /knowledge: "workspace\/profiles\/atlas\/knowledge\/app"/);
    assert.equal(
      JSON.parse(read("pageReferences/registry.json")).pages[0].file,
      "workspace/profiles/atlas/app/pages/home/HomePage.vue",
    );

    // The lookup finds both by id, and the same id cannot be made twice.
    assert.equal(listProducts(ws).find((p) => p.id === "atlas")?.dir, "workspace/profiles/atlas/app");
    assert.equal(listDesignSystems(ws).find((d) => d.id === "atlas-ui")?.dir, "workspace/profiles/atlas/design-system");
    assert.throws(() => scaffoldProduct(ws, "Atlas", { designSystem: "atlas-ui" }), /already exists/);
    assert.throws(() => scaffoldDesignSystem(ws, "Atlas UI"), /already exists/);
    assert.throws(() => scaffoldProduct(ws, "Other", { designSystem: "missing-ui" }), /not installed/);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

// A name copied from a web page or a document may hold quotes, markup or comment marks: the new
// Source still holds it as plain text (the second re-check of 0.1.0, finding 4).
test("a new Source keeps any name as plain text in its code, page and comments", async () => {
  const ts = (await import("typescript")).default;
  const { parse, compileTemplate } = await import("@vue/compiler-sfc");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-scaffold-names-"));
  try {
    fs.mkdirSync(path.join(ws, "src/design-systems/starter"), { recursive: true });
    fs.writeFileSync(path.join(ws, "src/design-systems/starter/adapter.ts"), `export default { id: "starter" };\n`);
    const dsName = 'DS */ .evil { color: red } /* "quote" {{ 1 + 1 }} </p><script>x</script>';
    const appName = 'Demo "Quoted" </template><script>x</script> {{ secret }} \\';

    const ds = scaffoldDesignSystem(ws, dsName, { id: "quote-ui", source: "quote" });
    const product = scaffoldProduct(ws, appName, { id: "quote", designSystem: "quote-ui" });

    // In code, the name is one string with the name's exact text.
    const nameIn = (file) => {
      const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
      let found;
      const visit = (node) => {
        if (ts.isPropertyAssignment(node) && node.name.getText(source) === "name" && ts.isStringLiteral(node.initializer)) {
          found ??= node.initializer.text;
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
      assert.equal(source.parseDiagnostics.length, 0, file);
      return found;
    };
    assert.equal(nameIn(path.join(ds.dsDir, "adapter.ts")), dsName);
    assert.equal(nameIn(path.join(product.productDir, "pack.ts")), appName);

    // On a page, the name is text: no extra element, no expression.
    for (const file of [
      path.join(product.productDir, "pages/home/HomePage.vue"),
      ...fs
        .readdirSync(path.join(ds.dsDir, "catalog"), { recursive: true })
        .filter((f) => String(f).endsWith(".vue"))
        .map((f) => path.join(ds.dsDir, "catalog", String(f))),
    ]) {
      const { descriptor, errors } = parse(fs.readFileSync(file, "utf8"), { filename: file });
      assert.equal(errors.length, 0, file);
      assert.equal(descriptor.template.content.includes("<script"), false, file);
      const compiled = compileTemplate({ source: descriptor.template.content, filename: file, id: "x" });
      assert.equal(compiled.errors.length, 0, file);
      assert.equal(/secret|1 \+ 1/.test(compiled.code.replace(/"[^"]*"/g, "")), false, file);
    }

    // In a style comment, the name cannot end the comment.
    const css = fs.readFileSync(path.join(ds.dsDir, "surface.css"), "utf8");
    assert.equal(css.includes(".evil"), true);
    assert.equal(/\.evil\s*\{/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), false);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});
