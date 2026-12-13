import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  addProjectPage,
  archiveProject,
  createProject,
  duplicateProject,
  forkMasterPage,
  listArchivedProjects,
  listProjects,
  renameProjectTo,
  restoreProject,
} from "../scripts/project.mjs";

function makeTempWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-actions-"));
  fs.mkdirSync(path.join(dir, "src/products/demo/pages/home"), { recursive: true });
  fs.mkdirSync(path.join(dir, "src/products/demo/pageReferences"), { recursive: true });
  fs.mkdirSync(path.join(dir, "samples/demo"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "src/products/demo/pack.ts"),
    `export default { id: "demo", name: "Demo", version: "1.2.0", homeRoute: "home" };\n`,
  );
  fs.writeFileSync(
    path.join(dir, "src/products/demo/pageReferences/registry.json"),
    JSON.stringify({ version: 1, pages: [{ id: "1111", entryCode: 1, route: "home", flow: "root", file: "src/products/demo/pages/home/HomePage.vue" }] }),
  );
  fs.writeFileSync(path.join(dir, "src/products/demo/pages/home/model.ts"), `export const sharedValue = 42;\n`);
  fs.writeFileSync(
    path.join(dir, "src/products/demo/pages/home/HomePage.vue"),
    `<script setup lang="ts">\nimport { sharedValue } from "./model";\nvoid sharedValue;\n</script>\n<template><div>Home</div></template>\n<style scoped>.x { color: black; }</style>\n`,
  );
  return dir;
}

/** The file a page's first relative import points at, from where the page now is. */
function importTarget(file) {
  const spec = /from "(\.[^"]+)"/.exec(fs.readFileSync(file, "utf8"))[1];
  return path.resolve(path.dirname(file), spec);
}

test("rename, duplicate, archive and bring back: by name, nothing deleted, examples protected", () => {
  const ws = makeTempWorkspace();
  try {
    const model = path.join(ws, "src/products/demo/pages/home/model");
    // An example that ships with the sample, with a redesigned page and a page of its own.
    createProject(ws, "Example Home", { product: "demo", example: true });
    forkMasterPage(ws, "example-home", "home", "src/products/demo/pages/home/HomePage.vue");
    addProjectPage(ws, "example-home", "Photo first");

    // An example keeps its name and stays in the list.
    assert.throws(() => renameProjectTo(ws, "Example Home", "Mine"), /example that comes with the Demo sample/);
    assert.throws(() => archiveProject(ws, "example-home"), /can't be archived/);

    // Duplicate an example into the designer's own projects, by its name.
    const copy = duplicateProject(ws, "example home", "Dark Home");
    assert.equal(copy.slug, "dark-home");
    const copyDir = path.join(ws, "workspace/author-samples/demo/projects/dark-home");
    const manifest = JSON.parse(fs.readFileSync(path.join(copyDir, "project.json"), "utf8"));
    assert.equal(manifest.id, "dark-home");
    assert.deepEqual(manifest.copiedFrom, { id: "example-home", name: "Example Home" });
    assert.equal(manifest.merges, undefined);
    assert.ok(manifest.pages.some((p) => p.id === "p.dark-home.photo-first"));
    assert.ok(!fs.readFileSync(path.join(copyDir, "flow.json"), "utf8").includes("p.example-home."));
    assert.equal(importTarget(path.join(copyDir, "pages/forks/home.vue")), model);
    assert.ok(fs.existsSync(path.join(copyDir, ".git")), "the copy starts its own history");
    // The original is untouched.
    assert.equal(
      importTarget(path.join(ws, "samples/demo/projects/example-home/pages/forks/home.vue")),
      model,
    );

    // Rename keeps the id, so page IDs and links stay valid.
    const renamed = renameProjectTo(ws, "Dark Home", "Night Home");
    assert.equal(renamed.slug, "dark-home");
    assert.equal(listProjects(ws).find((p) => p.slug === "dark-home").name, "Night Home");
    assert.throws(() => renameProjectTo(ws, "dark-home", "Example Home"), /already a project called/);

    // Archive: off the list, kept whole, imports still lead to Master's model.
    const before = fs.readFileSync(path.join(copyDir, "pages/forks/home.vue"), "utf8");
    const archived = archiveProject(ws, "Night Home");
    assert.equal(archived.kept, "workspace/author-samples/demo/archived/dark-home");
    assert.ok(!listProjects(ws).some((p) => p.slug === "dark-home"));
    assert.ok(!fs.existsSync(copyDir));
    const shelf = listArchivedProjects(ws);
    assert.equal(shelf.length, 1);
    assert.equal(shelf[0].name, "Night Home");
    assert.ok(shelf[0].archivedAt);
    assert.equal(importTarget(path.join(ws, archived.kept, "pages/forks/home.vue")), model);

    // Bring back: in the list again, just as it was.
    assert.throws(() => restoreProject(ws, "Nobody"), /No archived project/);
    restoreProject(ws, "night home");
    assert.equal(listArchivedProjects(ws).length, 0);
    const back = listProjects(ws).find((p) => p.slug === "dark-home");
    assert.equal(back.name, "Night Home");
    assert.equal(back.archivedAt, undefined);
    assert.equal(fs.readFileSync(path.join(copyDir, "pages/forks/home.vue"), "utf8"), before);

    // A second copy of the same name gets its own id.
    assert.equal(duplicateProject(ws, "dark-home", "Night Home").slug, "night-home");
    assert.equal(duplicateProject(ws, "dark-home").name, "Night Home copy");
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});
