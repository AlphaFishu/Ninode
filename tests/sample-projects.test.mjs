// The samples' example projects never show "Master changed" (owner, 2026-12-11: "we cant have our
// product showcase broken"). A sample's master belongs to its author; when the author changes a
// master page, every sample project forked from it must take that change into its copy and record
// the new version (`forkedFrom.sha256` in its project.json). If this test fails, do exactly that;
// never edit the test. Uses the studio's own check (computeForkDrift), so it fails exactly when
// the studio would show the warning.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { computeForkDrift } from "../scripts/project-utils.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

test("every sample project is up to date with its master", () => {
  let checked = 0;
  for (const sample of readdirSync(path.join(root, "samples"), { withFileTypes: true })) {
    const projects = path.join(root, "samples", sample.name, "projects");
    if (!sample.isDirectory() || !existsSync(projects)) continue;
    for (const slug of readdirSync(projects)) {
      const file = path.join(projects, slug, "project.json");
      if (!existsSync(file)) continue;
      const manifest = JSON.parse(readFileSync(file, "utf8"));
      const behind = computeForkDrift(root, manifest).filter((d) => d.status !== "unchanged");
      assert.deepEqual(
        behind.map((d) => `${d.route} (${d.sourceFile} ${d.status})`),
        [],
        `samples/${sample.name}/projects/${slug}: its master changed; update the copy and its record`,
      );
      checked += 1;
    }
  }
  assert.ok(checked >= 3, `expected the samples' example projects, found ${checked}`);
});
