import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cloneSdk } from "../scripts/clone-sdk.mjs";
import { checkUiBoundaries } from "../scripts/check-ui-boundaries.mjs";
import { checkKnowledge } from "../scripts/knowledge.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

test("clone-sdk produces an independent copy without private or designer files that passes boundary and knowledge checks", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-clone-"));
  const target = path.join(tmp, "independent-copy");
  try {
    const res = cloneSdk(root, "Independent Copy", { toDir: target });
    assert.ok(res.fileCount > 30);

    // Excludes private and designer folders
    assert.equal(fs.existsSync(path.join(target, ".md/owner")), false);
    assert.equal(fs.existsSync(path.join(target, ".md/project")), false);
    assert.equal(fs.existsSync(path.join(target, "work")), false);
    assert.equal(fs.existsSync(path.join(target, "local")), false);
    assert.equal(fs.existsSync(path.join(target, "node_modules")), false);

    // Fresh installation ID distinct from source
    const srcProto = JSON.parse(fs.readFileSync(path.join(root, "prototype.config.json"), "utf8"));
    const dstProto = JSON.parse(fs.readFileSync(path.join(target, "prototype.config.json"), "utf8"));
    assert.notEqual(dstProto.id, srcProto.id);
    assert.equal(dstProto.name, "Independent Copy");
    assert.equal(fs.existsSync(path.join(target, "workspace")), false);

    // Passes boundary and knowledge checks independently
    assert.equal(checkUiBoundaries(target).ok, true);
    assert.equal(checkKnowledge(target).ok, true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
