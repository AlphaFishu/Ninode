import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { listProjectDirs, resolveProjectDir } from "../scripts/project-utils.mjs";
import { checkpointDesign } from "../scripts/project-history.mjs";

test("a sample carries example projects: found with the others, no history of their own", () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ninode-example-")));
  try {
    fs.mkdirSync(path.join(root, "samples/demo"), { recursive: true });
    const dir = resolveProjectDir(root, "try-b", {
      mustExist: false,
      createRoot: true,
      product: "demo",
      example: true,
    });
    assert.equal(dir, path.join(root, "samples/demo/projects/try-b"));
    fs.mkdirSync(dir);
    assert.deepEqual(listProjectDirs(root), [{ slug: "try-b", dir }]);
    assert.equal(resolveProjectDir(root, "try-b"), dir);
    // The studio's own repository is its history: no repository is made inside the sample.
    assert.equal(checkpointDesign(dir), null);
    assert.equal(fs.existsSync(path.join(dir, ".git")), false);
    // Only a sample carries one.
    assert.throws(() =>
      resolveProjectDir(root, "other", { mustExist: false, createRoot: true, product: "mine", example: true }),
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
