import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  createProject,
  readProjectDocument,
  renameProjectManifest,
  saveSetupDocument,
} from "../scripts/project.mjs";

test("project saves enforce envelope shape, setup schema validation, and rename-only manifest writes", () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-saves-"));
  try {
    fs.mkdirSync(path.join(ws, "src/products/demo"), { recursive: true });
    fs.writeFileSync(
      path.join(ws, "src/products/demo/pack.ts"),
      `export default { id: "demo", name: "Demo", version: "1.0.0", homeRoute: "home" };\n`,
    );
    createProject(ws, "Save Rules", { product: "demo" });
    const doc = readProjectDocument(ws, "save-rules");

    // Bad envelope keys rejected
    assert.throws(
      () => saveSetupDocument(ws, "save-rules", { value: {}, baseRev: null, extra: true }),
      (err) => err.status === 400,
    );
    // Bad baseRev format rejected
    assert.throws(
      () => saveSetupDocument(ws, "save-rules", { value: {}, baseRev: "not-hex" }),
      (err) => err.status === 400,
    );

    // Unexpected setup key rejected
    assert.throws(
      () =>
        saveSetupDocument(ws, "save-rules", {
          value: {
            schema: 1,
            startRoute: "home",
            startingData: "default",
            featureEnabled: false,
            data: { updatedAt: "2026-12-05T00:00:00Z" },
            conditions: { journeys: {}, pages: {}, sections: {} },
            rogue: 123,
          },
          baseRev: null,
        }),
      (err) => err.status === 400,
    );

    // Unknown startRoute rejected when validRoutes supplied
    assert.throws(
      () =>
        saveSetupDocument(
          ws,
          "save-rules",
          {
            value: {
              schema: 1,
              startRoute: "invented",
              startingData: "default",
              featureEnabled: false,
              data: { updatedAt: "2026-12-05T00:00:00Z" },
              conditions: { journeys: {}, pages: {}, sections: {} },
            },
            baseRev: null,
          },
          { validRoutes: new Set(["home"]) },
        ),
      (err) => err.status === 400,
    );

    // Rename-only manifest write rejects arbitrary fields
    assert.throws(
      () =>
        renameProjectManifest(ws, "save-rules", {
          value: { name: "Renamed", product: "other" },
          baseRev: doc.revs.project,
        }),
      (err) => err.status === 400,
    );

    // Valid rename updates name and keeps id, product, base, pages untouched
    const renamed = renameProjectManifest(ws, "save-rules", {
      value: { name: "Updated Title" },
      baseRev: doc.revs.project,
    });
    assert.match(renamed.rev, /^[0-9a-f]{16}$/);
    const after = readProjectDocument(ws, "save-rules");
    assert.equal(after.project.name, "Updated Title");
    assert.equal(after.project.id, "save-rules");
    assert.equal(after.project.product, "demo");
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});
