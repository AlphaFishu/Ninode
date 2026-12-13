import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  addProjectPage,
  createProject,
  forkMasterPage,
  listProjects,
  readProjectDocument,
} from "../scripts/project.mjs";
import { computeForkDrift } from "../scripts/project-utils.mjs";

function makeTempWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-projects-"));
  fs.mkdirSync(path.join(dir, "src/products/demo/pages/home"), { recursive: true });
  fs.mkdirSync(path.join(dir, "src/products/demo/pageReferences"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "src/products/demo/pack.ts"),
    `export default { id: "demo", name: "Demo", version: "1.2.0", homeRoute: "home" };\n`,
  );
  fs.writeFileSync(
    path.join(dir, "src/products/demo/pageReferences/registry.json"),
    JSON.stringify({ version: 1, pages: [{ id: "1111", entryCode: 1, route: "home", flow: "root", file: "src/products/demo/pages/home/HomePage.vue" }] }),
  );
  fs.writeFileSync(
    path.join(dir, "src/products/demo/pages/home/model.ts"),
    `export const sharedValue = 42;\n`,
  );
  fs.writeFileSync(
    path.join(dir, "src/products/demo/pages/home/HomePage.vue"),
    `<script setup lang="ts">\nimport { sharedValue } from "./model";\nvoid sharedValue;\n</script>\n<template><div>Home</div></template>\n<style scoped>.x { color: black; }</style>\n`,
  );
  fs.writeFileSync(
    path.join(dir, "src/products/demo/pages/home/UnscopedPage.vue"),
    `<template><div>Bad</div></template>\n<style>.global { color: red; }</style>\n`,
  );
  return dir;
}

test("project lifecycle: create, add-page, flow seeding, never overwriting, fork-page with rewritten imports and drift", () => {
  const ws = makeTempWorkspace();
  try {
    const created = createProject(ws, "Checkout Exploration", { product: "demo" });
    assert.equal(created.slug, "checkout-exploration");
    assert.ok(created.gitRevision);
    assert.ok(fs.existsSync(path.join(ws, "workspace/profiles/demo/projects/checkout-exploration/AGENTS.md")));
    assert.ok(fs.existsSync(path.join(ws, "workspace/profiles/demo/projects/checkout-exploration/.md/designer.md")));

    // Never overwrite existing project
    assert.throws(() => createProject(ws, "Checkout Exploration", { product: "demo" }), /already exists/);
    // Invalid slug rejected
    assert.throws(() => createProject(ws, "Bad", { slug: "../escape", product: "demo" }), /valid slug/i);

    // Add page seeds flow.json and never overwrites
    const added = addProjectPage(ws, "checkout-exploration", "Summary Screen");
    assert.equal(added.routeId, "p.checkout-exploration.summary-screen");
    assert.equal(added.file, "pages/new/summary-screen.vue");
    assert.throws(() => addProjectPage(ws, "checkout-exploration", "Summary Screen"), /already exists/);

    const docAfterAdd = readProjectDocument(ws, "checkout-exploration");
    assert.equal(docAfterAdd.flow.flows.length, 1);
    assert.equal(docAfterAdd.flow.flows[0].screens[0].route, "p.checkout-exploration.summary-screen");

    // Refuses forking unscoped Master page
    assert.throws(
      () =>
        forkMasterPage(
          ws,
          "checkout-exploration",
          "unscoped",
          "src/products/demo/pages/home/UnscopedPage.vue",
        ),
      /unscoped <style>/,
    );

    // Forks scoped Master page and rewrites relative imports to Master model
    const forked = forkMasterPage(
      ws,
      "checkout-exploration",
      "home",
      "src/products/demo/pages/home/HomePage.vue",
    );
    assert.equal(forked.file, "pages/forks/home.vue");
    const forkSource = fs.readFileSync(
      path.join(ws, "workspace/profiles/demo/projects/checkout-exploration/pages/forks/home.vue"),
      "utf8",
    );
    assert.match(forkSource, /Forked from src\/products\/demo\/pages\/home\/HomePage\.vue/);
    assert.match(forkSource, /import \{ sharedValue \} from "\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/src\/products\/demo\/pages\/home\/model"/);

    // Drift detection: unchanged -> changed -> missing
    const doc = readProjectDocument(ws, "checkout-exploration");
    assert.equal(doc.drift[0].status, "unchanged");

    fs.appendFileSync(
      path.join(ws, "src/products/demo/pages/home/HomePage.vue"),
      "\n<!-- master edit -->\n",
    );
    assert.equal(computeForkDrift(ws, doc.project)[0].status, "changed");

    fs.rmSync(path.join(ws, "src/products/demo/pages/home/HomePage.vue"));
    assert.equal(computeForkDrift(ws, doc.project)[0].status, "missing");

    const listed = listProjects(ws);
    assert.equal(listed.length, 1);
    assert.equal(listed[0].pages, 2);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("a project sits in the folder of the profile or author's sample it branches", () => {
  const ws = makeTempWorkspace();
  try {
    // The designer's own product: its profile folder; its page finds the Platform from there.
    const created = createProject(ws, "Newer Work", { product: "demo" });
    assert.equal(path.relative(fs.realpathSync(ws), created.dir), path.join("workspace/profiles/demo/projects/newer-work"));
    addProjectPage(ws, "newer-work", "Hero");
    assert.match(
      fs.readFileSync(path.join(created.dir, "pages/new/hero.vue"), "utf8"),
      /"\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/src\/platform\/app\/types"/,
    );
    // One of the author's samples: apart from the sample, in workspace/author-samples/<sample>/.
    fs.mkdirSync(path.join(ws, "samples/demo"), { recursive: true });
    const onSample = createProject(ws, "Sample Work", { product: "demo" });
    assert.equal(path.relative(fs.realpathSync(ws), onSample.dir), path.join("workspace/author-samples/demo/projects/sample-work"));
    // One slug is one project, wherever it lives; the old flat projects/ folder is not read.
    assert.throws(() => createProject(ws, "Newer Work", { product: "demo" }), /already exists/);
    fs.mkdirSync(path.join(ws, "projects/older-work"), { recursive: true });
    assert.deepEqual(listProjects(ws).map((p) => p.slug), ["newer-work", "sample-work"]);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});
