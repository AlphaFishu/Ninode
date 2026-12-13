import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createProject, readProjectDocument, saveSetupDocument } from "../scripts/project.mjs";
import { saveSetupQuietly } from "../src/studio/projects/setup.ts";

function setupPayload(startRoute = "home", note = "a") {
  return {
    schema: 1,
    startRoute,
    startingData: "default",
    featureEnabled: false,
    data: { updatedAt: "2026-12-05T00:00:00Z", note },
    conditions: { journeys: {}, pages: {}, sections: {} },
  };
}

function workspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-conflict-"));
  fs.mkdirSync(path.join(ws, "src/products/demo"), { recursive: true });
  fs.writeFileSync(
    path.join(ws, "src/products/demo/pack.ts"),
    `export default { id: "demo", name: "Demo", version: "1.0.0", homeRoute: "home" };\n`,
  );
  createProject(ws, "Conflict Check", { product: "demo" });
  return ws;
}

test("a stale tab's save is retried once on the folder's latest revision, with no question", async () => {
  const ws = workspace();
  try {
    const first = saveSetupDocument(ws, "conflict-check", { value: setupPayload("home", "v1"), baseRev: null });
    // Another browser saves meanwhile.
    saveSetupDocument(ws, "conflict-check", { value: setupPayload("home", "other-tab"), baseRev: first.rev });

    // The server still refuses the stale revision.
    assert.throws(
      () => saveSetupDocument(ws, "conflict-check", { value: setupPayload(), baseRev: first.rev }),
      (err) => err.status === 409,
    );

    // The tab in use wins quietly.
    const result = await saveSetupQuietly(
      async (baseRev) => saveSetupDocument(ws, "conflict-check", { value: setupPayload("home", "this-tab"), baseRev }),
      async () => readProjectDocument(ws, "conflict-check").revs.setup,
      first.rev,
    );
    assert.equal(result.ok, true);
    assert.equal(readProjectDocument(ws, "conflict-check").setup.data.note, "this-tab");
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("a save that fails again, or fails for another reason, is reported (not retried in a loop)", async () => {
  let calls = 0;
  const refusedTwice = await saveSetupQuietly(
    async () => {
      calls += 1;
      throw Object.assign(new Error("stale"), { status: 409 });
    },
    async () => "rev",
    "old",
  );
  assert.deepEqual(refusedTwice, { ok: false });
  assert.equal(calls, 2);

  calls = 0;
  const serverGone = await saveSetupQuietly(
    async () => {
      calls += 1;
      throw new TypeError("Failed to fetch");
    },
    async () => "rev",
    "old",
  );
  assert.deepEqual(serverGone, { ok: false });
  assert.equal(calls, 1);
});
