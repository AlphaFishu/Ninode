import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkKnowledge, runKnowledgeCli } from "../scripts/knowledge.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

test("knowledge --check passes on repository templates and installed products", () => {
  const result = checkKnowledge(root);
  assert.equal(result.ok, true, result.errors.join("\n"));
  assert.ok(result.checkedCount >= 2);
});

test("knowledge --check fails on broken paths, non-portable paths, and unknown feature references", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-knowledge-"));
  try {
    fs.cpSync(path.join(root, ".md/products/_template"), path.join(tmp, ".md/products/_template"), {
      recursive: true,
    });
    fs.cpSync(path.join(root, ".md/products/blank"), path.join(tmp, ".md/products/blank"), {
      recursive: true,
    });
    const catalogPath = path.join(tmp, ".md/products/blank/sources/catalog.json");
    fs.writeFileSync(
      catalogPath,
      JSON.stringify({
        schemaVersion: 1,
        auditedAt: "2026-12-05",
        features: [
          {
            id: "broken-feat",
            title: "Broken",
            record: ".md/products/blank/sources/features/does-not-exist.md",
            codePaths: ["/Users/someone/non-portable/path.ts"],
            notes: [],
            evidence: [],
          },
        ],
      }),
    );
    const decisionsPath = path.join(tmp, ".md/products/blank/sources/decisions/index.json");
    fs.writeFileSync(
      decisionsPath,
      JSON.stringify({
        schemaVersion: 1,
        updatedAt: "2026-12-05",
        decisions: [
          {
            id: "D-1",
            features: ["missing-feature"],
            question: "Q",
            verdict: "V",
            basis: "local-architecture",
            sources: [{ kind: "invalid-kind" }],
          },
        ],
      }),
    );

    const result = checkKnowledge(tmp);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("does not exist")));
    assert.ok(result.errors.some((e) => e.includes("non-portable path")));
    assert.ok(result.errors.some((e) => e.includes("unknown feature")));
    assert.ok(result.errors.some((e) => e.includes("incomplete source locator")));

    // CLI brief & search work when valid
    fs.writeFileSync(
      path.join(tmp, ".md/products/blank/sources/features/f1.md"),
      "# Feature 1\nVerdict here.\n",
    );
    fs.writeFileSync(
      catalogPath,
      JSON.stringify({
        schemaVersion: 1,
        auditedAt: "2026-12-05",
        features: [
          {
            id: "f1",
            title: "Feature One",
            record: ".md/products/blank/sources/features/f1.md",
            codePaths: [],
            notes: [],
            evidence: [],
          },
        ],
      }),
    );
    fs.writeFileSync(
      decisionsPath,
      JSON.stringify({
        schemaVersion: 1,
        updatedAt: "2026-12-05",
        decisions: [
          {
            id: "D-1",
            features: ["f1"],
            question: "Layout?",
            verdict: "Use stack",
            basis: "local-architecture",
            sources: [{ kind: "design", id: "node-1", observedAt: "2026-12-05" }],
          },
        ],
      }),
    );
    assert.equal(checkKnowledge(tmp).ok, true);
    assert.match(runKnowledgeCli(tmp, ["--brief", "f1"]), /Use stack/);
    assert.match(runKnowledgeCli(tmp, ["--search", "Feature One"]), /f1/);

    // A rough designer profile under workspace/profiles/ only needs README.md (no 8-file boilerplate ceremony).
    const roughProfileKnowledge = path.join(tmp, "workspace/profiles/coffee/knowledge/app");
    fs.mkdirSync(roughProfileKnowledge, { recursive: true });
    fs.mkdirSync(path.join(tmp, "workspace/profiles/coffee/app"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "workspace/profiles/coffee/app/pack.ts"), "export default {};\n");
    fs.writeFileSync(path.join(roughProfileKnowledge, "README.md"), "# Coffee App\nRough first draft.\n");
    const withRough = checkKnowledge(tmp);
    assert.equal(withRough.ok, true, withRough.errors.join("\n"));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
