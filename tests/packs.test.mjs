import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkPacks } from "../scripts/check-packs.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

test("installed design systems and product packs satisfy their contracts (starter and blank valid)", async () => {
  const result = await checkPacks(root);
  assert.equal(result.ok, true, result.errors.join("\n"));
  assert.ok(result.dsCount >= 1);
  assert.ok(result.productCount >= 1);
});

test("packs check fails on missing required contract slot or DS-owned OS chrome", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-packs-"));
  try {
    fs.cpSync(path.join(root, "src"), path.join(tmp, "src"), { recursive: true });
    fs.cpSync(path.join(root, ".md"), path.join(tmp, ".md"), { recursive: true });
    fs.copyFileSync(path.join(root, "package.json"), path.join(tmp, "package.json"));
    fs.copyFileSync(path.join(root, "release.config.json"), path.join(tmp, "release.config.json"));
    fs.copyFileSync(path.join(root, "prototype.config.json"), path.join(tmp, "prototype.config.json"));
    fs.symlinkSync(path.join(root, "node_modules"), path.join(tmp, "node_modules"));

    // Remove a required colour from starter foundations.json
    const fPath = path.join(tmp, "src/design-systems/starter/foundations.json");
    const f = JSON.parse(fs.readFileSync(fPath, "utf8"));
    delete f.color["background-brand"];
    delete f.color["background-brand-pressed"];
    fs.writeFileSync(fPath, JSON.stringify(f, null, 2));

    // Re-introduce platform-owned StatusBar in starter adapter
    const aPath = path.join(tmp, "src/design-systems/starter/adapter.ts");
    const a = fs.readFileSync(aPath, "utf8").replace(
      "chrome: {\n    NavHeader,",
      "chrome: {\n    StatusBar: NavHeader,\n    NavHeader,",
    );
    fs.writeFileSync(aPath, a);

    // A colour name from before the rename, and one that never existed, in a starter component.
    const tPath = path.join(tmp, "src/design-systems/starter/components/Toast.vue");
    fs.appendFileSync(tPath, "\n<style>\n.x { color: var(--app-color-on-primary); background: var(--app-color-background-mystery); }\n</style>\n");

    const result = await checkPacks(tmp);
    assert.equal(result.ok, false);
    assert.ok(
      result.errors.some((e) => e.includes('Missing required colour role "color.background-brand"')),
      result.errors.join("\n"),
    );
    // Every colour a file uses must exist in its design system; an old name is told its new one.
    assert.ok(
      result.errors.some((e) => /Toast\.vue:\d+: uses --app-color-on-primary, which "starter" does not define\. It was renamed: use --app-color-text-on-brand/.test(e)),
      result.errors.join("\n"),
    );
    assert.ok(
      result.errors.some((e) => e.includes('uses --app-color-background-mystery, which "starter" does not define.')),
      result.errors.join("\n"),
    );
    assert.ok(
      result.errors.some((e) => e.includes("must not provide chrome.StatusBar")),
      result.errors.join("\n"),
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
