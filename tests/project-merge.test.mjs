import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  addProjectPage,
  createProject,
  findNoticeRef,
  forkMasterPage,
  formatProjectStatus,
  mergeProject,
  noticeRef,
  projectStatus,
  unmergeProject,
  updateForkBase,
} from "../scripts/project.mjs";

const HOME = "src/products/demo/pages/home/HomePage.vue";
const BOOK = "src/products/demo/pages/book/BookPage.vue";
const HOME_SOURCE = `<script setup lang="ts">\nimport { sharedValue } from "./model";\nimport Badge from "../shared/Badge.vue";\nvoid sharedValue; void Badge;\n</script>\n<template><div>Home</div></template>\n<style scoped>.x { color: var(--app-color-text); }</style>\n`;
const BOOK_SOURCE = `<script setup lang="ts">\nimport { sharedValue } from "../home/model";\nvoid sharedValue;\n</script>\n<template><div>Book</div></template>\n<style scoped>.y { color: var(--app-color-text); }</style>\n`;

function makeWorkspace() {
  const ws = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ninode-merge-")));
  for (const sub of ["pages/home", "pages/book", "pages/shared", "pageReferences"]) {
    fs.mkdirSync(path.join(ws, "src/products/demo", sub), { recursive: true });
  }
  fs.writeFileSync(
    path.join(ws, "src/products/demo/pack.ts"),
    `export default { id: "demo", name: "Demo", version: "1.2.0", homeRoute: "home" };\n`,
  );
  fs.writeFileSync(
    path.join(ws, "src/products/demo/pageReferences/registry.json"),
    JSON.stringify({ version: 1, pages: [{ id: "1111", entryCode: 1, route: "home", flow: "root", file: HOME }] }),
  );
  fs.writeFileSync(path.join(ws, "src/products/demo/pages/home/model.ts"), `export const sharedValue = 42;\n`);
  fs.writeFileSync(path.join(ws, "src/products/demo/pages/shared/Badge.vue"), `<template><i /></template>\n`);
  fs.writeFileSync(path.join(ws, HOME), HOME_SOURCE);
  fs.writeFileSync(path.join(ws, BOOK), BOOK_SOURCE);
  const { dir } = createProject(ws, "Redesign", { product: "demo" });
  return { ws, dir, slug: "redesign" };
}

const read = (file) => fs.readFileSync(file, "utf8");
const manifestOf = (dir) => JSON.parse(read(path.join(dir, "project.json")));

/** Edit the fork in place, as a designer's agent would. */
function editFork(dir, route, from, to) {
  const file = path.join(dir, `pages/forks/${route}.vue`);
  fs.writeFileSync(file, read(file).replace(from, to));
}

function filesUnder(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { recursive: true }).map(String);
}

function assertNothingWritten(ws, dir, manifestBefore) {
  assert.equal(read(path.join(ws, HOME)), HOME_SOURCE);
  assert.equal(read(path.join(ws, BOOK)), BOOK_SOURCE);
  assert.equal(read(path.join(dir, "project.json")), manifestBefore);
  assert.deepEqual(filesUnder(path.join(dir, "merged")), []);
}

test("merge writes the fork into Master, keeps a restore point, and unmerge puts it back exactly", () => {
  const { ws, dir, slug } = makeWorkspace();
  try {
    forkMasterPage(ws, slug, "home", HOME);
    editFork(dir, "home", "<div>Home</div>", "<div>Home B</div>");
    const forkBytes = read(path.join(dir, "pages/forks/home.vue"));
    const mode = fs.statSync(path.join(ws, HOME)).mode & 0o777;

    const res = mergeProject(ws, slug);
    assert.deepEqual(res.merged, ["home"]);
    assert.match(res.restoreId, /^\d{8}T\d{6}Z$/);

    // Master has the design, no banner, imports that resolve from Master's own folder.
    const master = read(path.join(ws, HOME));
    assert.doesNotMatch(master, /Forked from/);
    assert.match(master, /<div>Home B<\/div>/);
    assert.match(master, /from "\.\/model"/);
    assert.match(master, /from "\.\.\/shared\/Badge\.vue"/);
    assert.equal(master, HOME_SOURCE.replace("<div>Home</div>", "<div>Home B</div>"));
    assert.equal(fs.statSync(path.join(ws, HOME)).mode & 0o777, mode);

    // The project loses the fork and records the merge.
    const manifest = manifestOf(dir);
    assert.deepEqual(manifest.pages, []);
    assert.equal(manifest.merges.length, 1);
    assert.deepEqual(manifest.merges[0].pages, ["home"]);
    assert.equal(manifest.merges[0].id, res.restoreId);
    assert.ok(!fs.existsSync(path.join(dir, "pages/forks/home.vue")));

    // The restore point holds the exact bytes, and no .vue file the checks would pick up.
    const restoreDir = path.join(dir, "merged", res.restoreId);
    assert.equal(read(path.join(restoreDir, "before/home.vue.txt")), HOME_SOURCE);
    assert.equal(read(path.join(restoreDir, "fork/home.vue.txt")), forkBytes);
    const restore = JSON.parse(read(path.join(restoreDir, "restore.json")));
    assert.equal(restore.pages[0].masterFile, HOME);
    assert.equal(restore.pages[0].forkFile, "pages/forks/home.vue");
    assert.equal(filesUnder(path.join(dir, "merged")).filter((f) => f.endsWith(".vue")).length, 0);
    assert.equal(formatProjectStatus(projectStatus(ws, slug)), "Everything this project changed is in Master now.\nMerged before: 1 time(s)");

    // Undo.
    const undone = unmergeProject(ws, slug);
    assert.deepEqual(undone.restored, ["home"]);
    assert.equal(read(path.join(ws, HOME)), HOME_SOURCE);
    assert.equal(read(path.join(dir, "pages/forks/home.vue")), forkBytes);
    const after = manifestOf(dir);
    assert.equal(after.merges, undefined);
    assert.equal(after.pages.length, 1);
    assert.equal(after.pages[0].id, "home");
    assert.equal(after.pages[0].kind, "fork");
    assert.equal(after.pages[0].file, "pages/forks/home.vue");
    assert.equal(after.pages[0].forkedFrom.file, HOME);
    assert.equal(after.pages[0].forkedFrom.masterVersion, "1.2.0");
    assert.equal(projectStatus(ws, slug).pages[0].master, "same");
    assert.ok(!fs.existsSync(restoreDir));
    // Nothing of the merge is left in the project, not even an empty folder.
    assert.ok(!fs.existsSync(path.join(dir, "merged")));
    assert.throws(() => unmergeProject(ws, slug), /has no merge to undo/);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("merge refuses and writes nothing when Master changed, a new page exists, or nothing is forked", () => {
  const { ws, dir, slug } = makeWorkspace();
  try {
    assert.throws(() => mergeProject(ws, slug), (e) => e.status === 409 && /Nothing to merge: project "redesign" changes no Master page\./.test(e.message));

    forkMasterPage(ws, slug, "home", HOME);
    forkMasterPage(ws, slug, "book", BOOK);
    const changedHome = HOME_SOURCE.replace("Home", "Home v2");
    const changedBook = BOOK_SOURCE.replace("Book", "Book v2");
    fs.writeFileSync(path.join(ws, HOME), changedHome);
    fs.writeFileSync(path.join(ws, BOOK), changedBook);
    const manifestBefore = read(path.join(dir, "project.json"));
    assert.throws(
      () => mergeProject(ws, slug),
      (e) =>
        e.status === 409 &&
        e.message.includes(`Master's page for "home" (${HOME}) changed after this project started. Bring the project's version up to date with it, run "update-base redesign home", then merge.`) &&
        e.message.includes(`Master's page for "book" (${BOOK})`) &&
        e.message.split("\n").length === 2,
    );
    assert.equal(read(path.join(ws, HOME)), changedHome);
    assert.equal(read(path.join(ws, BOOK)), changedBook);
    assert.equal(read(path.join(dir, "project.json")), manifestBefore);
    assert.deepEqual(filesUnder(path.join(dir, "merged")), []);

    fs.writeFileSync(path.join(ws, HOME), HOME_SOURCE);
    fs.writeFileSync(path.join(ws, BOOK), BOOK_SOURCE);
    addProjectPage(ws, slug, "Upgrade");
    const withNew = read(path.join(dir, "project.json"));
    assert.throws(
      () => mergeProject(ws, slug),
      (e) => e.status === 409 && /adds pages Master does not have yet: p\.redesign\.upgrade\. Place each one in the product first/.test(e.message),
    );
    assertNothingWritten(ws, dir, withNew);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("a ranged merge takes only the named forks; new pages and other forks stay in the project", () => {
  const { ws, dir, slug } = makeWorkspace();
  try {
    forkMasterPage(ws, slug, "home", HOME);
    forkMasterPage(ws, slug, "book", BOOK);
    addProjectPage(ws, slug, "Upgrade");
    editFork(dir, "home", "<div>Home</div>", "<div>Home B</div>");
    editFork(dir, "book", "<div>Book</div>", "<div>Book B</div>");
    const bookFork = read(path.join(dir, "pages/forks/book.vue"));
    const bookEntry = manifestOf(dir).pages.find((p) => p.id === "book");

    // An unknown route is refused and nothing is written.
    const before = read(path.join(dir, "project.json"));
    assert.throws(
      () => mergeProject(ws, slug, { pages: ["home", "nope", "p.redesign.upgrade"] }),
      (e) => e.status === 404 && /no modified Master page "nope", "p\.redesign\.upgrade"/.test(e.message),
    );
    assertNothingWritten(ws, dir, before);

    // Drift outside the range does not block it.
    fs.writeFileSync(path.join(ws, BOOK), BOOK_SOURCE + "<!-- later -->\n");
    const res = mergeProject(ws, slug, { pages: ["home"] });
    assert.deepEqual(res.merged, ["home"]);
    assert.deepEqual(res.remaining, ["book", "p.redesign.upgrade"]);
    assert.match(read(path.join(ws, HOME)), /Home B/);
    assert.equal(read(path.join(ws, BOOK)), BOOK_SOURCE + "<!-- later -->\n");
    assert.equal(read(path.join(dir, "pages/forks/book.vue")), bookFork);
    const manifest = manifestOf(dir);
    assert.deepEqual(manifest.pages.find((p) => p.id === "book"), bookEntry);
    assert.deepEqual(manifest.pages.map((p) => p.id), ["book", "p.redesign.upgrade"]);
    assert.deepEqual(manifest.merges[0].pages, ["home"]);
    const restoreDir = path.join(dir, "merged", res.restoreId);
    assert.deepEqual(filesUnder(path.join(restoreDir, "before")), ["home.vue.txt"]);

    unmergeProject(ws, slug);
    assert.equal(read(path.join(ws, HOME)), HOME_SOURCE);
    assert.ok(fs.existsSync(path.join(dir, "pages/forks/home.vue")));
    assert.deepEqual(manifestOf(dir).pages.map((p) => p.id).sort(), ["book", "home", "p.redesign.upgrade"]);
    assert.deepEqual(manifestOf(dir).pages.find((p) => p.id === "book"), bookEntry);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("unmerge refuses and writes nothing when Master changed after the merge", () => {
  const { ws, dir, slug } = makeWorkspace();
  try {
    forkMasterPage(ws, slug, "home", HOME);
    const { restoreId } = mergeProject(ws, slug);
    const edited = read(path.join(ws, HOME)) + "<!-- edited in Master -->\n";
    fs.writeFileSync(path.join(ws, HOME), edited);
    const manifestBefore = read(path.join(dir, "project.json"));
    assert.throws(
      () => unmergeProject(ws, slug),
      (e) => e.status === 409 && e.message === `Master's page for "home" changed after the merge, so it cannot be put back automatically.`,
    );
    assert.equal(read(path.join(ws, HOME)), edited);
    assert.equal(read(path.join(dir, "project.json")), manifestBefore);
    assert.ok(!fs.existsSync(path.join(dir, "pages/forks/home.vue")));
    assert.ok(fs.existsSync(path.join(dir, "merged", restoreId, "restore.json")));
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("update-base accepts Master's new page; status reports same / changed / new", () => {
  const { ws, dir, slug } = makeWorkspace();
  try {
    forkMasterPage(ws, slug, "home", HOME);
    addProjectPage(ws, slug, "Upgrade");
    assert.equal(
      formatProjectStatus(projectStatus(ws, slug)),
      "home  modified  Master's page is the same as when this project started\np.redesign.upgrade  new",
    );

    const changed = HOME_SOURCE.replace("<div>Home</div>", "<div>Home (Master v2)</div>");
    fs.writeFileSync(path.join(ws, HOME), changed);
    const status = projectStatus(ws, slug);
    assert.deepEqual(status.pages[0], { id: "home", kind: "fork", file: "pages/forks/home.vue", master: "changed", masterFile: HOME });
    assert.equal(status.pages[1].master, undefined);
    assert.equal(status.merges, 0);
    assert.match(
      formatProjectStatus(status),
      /^home {2}modified {2}Master's page changed after this project started: bring it up to date$/m,
    );
    assert.throws(() => mergeProject(ws, slug, { pages: ["home"] }), /changed after this project started/);

    assert.throws(() => updateForkBase(ws, slug, "nope"), (e) => e.status === 404);
    assert.throws(() => updateForkBase(ws, slug, "p.redesign.upgrade"), (e) => e.status === 404);
    const updated = updateForkBase(ws, slug, "home");
    assert.equal(manifestOf(dir).pages[0].forkedFrom.sha256, updated.sha256);
    assert.equal(projectStatus(ws, slug).pages[0].master, "same");

    // The new page stays behind in a ranged merge.
    editFork(dir, "home", "<div>Home</div>", "<div>Home B</div>");
    const res = mergeProject(ws, slug, { pages: ["home"] });
    assert.deepEqual(res.merged, ["home"]);
    assert.match(read(path.join(ws, HOME)), /Home B/);

    fs.rmSync(path.join(ws, HOME));
    forkMasterPage(ws, slug, "book", BOOK);
    fs.rmSync(path.join(ws, BOOK));
    assert.throws(() => updateForkBase(ws, slug, "book"), (e) => e.status === 409);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("merge is all or nothing: a failed Master write puts back every page already written", { skip: process.getuid?.() === 0 }, () => {
  const { ws, dir, slug } = makeWorkspace();
  const bookDir = path.join(ws, "src/products/demo/pages/book");
  try {
    forkMasterPage(ws, slug, "home", HOME);
    forkMasterPage(ws, slug, "book", BOOK);
    editFork(dir, "home", "<div>Home</div>", "<div>Home B</div>");
    const manifestBefore = read(path.join(dir, "project.json"));
    fs.chmodSync(bookDir, 0o555); // home is written first, then book's write fails.
    assert.throws(() => mergeProject(ws, slug));
    fs.chmodSync(bookDir, 0o755);
    assertNothingWritten(ws, dir, manifestBefore);
    assert.ok(fs.existsSync(path.join(dir, "pages/forks/home.vue")));
  } finally {
    fs.chmodSync(bookDir, 0o755);
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("a notice ref is 5 stable letters and digits; ref finds the project only while a page is behind", () => {
  const key = noticeRef("master-changed", "demo", "redesign", ["home", "book"]);
  assert.match(key, /^[0-9A-Za-z]{5}$/);
  assert.equal(noticeRef("master-changed", "demo", "redesign", ["book", "home"]), key);
  assert.notEqual(noticeRef("master-changed", "demo", "redesign", ["home"]), key);

  const { ws, slug } = makeWorkspace();
  try {
    forkMasterPage(ws, slug, "home", HOME);
    assert.equal(projectStatus(ws, slug).ref, null);

    fs.writeFileSync(path.join(ws, HOME), HOME_SOURCE.replace("<div>Home</div>", "<div>Home v2</div>"));
    const ref = noticeRef("master-changed", "demo", slug, ["home"]);
    assert.equal(projectStatus(ws, slug).ref, ref);
    assert.match(formatProjectStatus(projectStatus(ws, slug)), new RegExp(`^Ref: ${ref}$`, "m"));
    const [found, ...more] = findNoticeRef(ws, ref);
    assert.equal(more.length, 0);
    assert.equal(found.slug, slug);
    assert.deepEqual(found.pages.map((p) => [p.route, p.masterFile]), [["home", HOME]]);

    updateForkBase(ws, slug, "home");
    assert.deepEqual(findNoticeRef(ws, ref), []);
    assert.equal(projectStatus(ws, slug).ref, null);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("merge refuses a project page that still uses a raw colour and writes nothing until tokenized", () => {
  const { ws, dir, slug } = makeWorkspace();
  try {
    forkMasterPage(ws, slug, "home", HOME);
    const forkPath = path.join(dir, "pages/forks/home.vue");
    fs.writeFileSync(
      forkPath,
      read(forkPath) + "\n<style scoped>\n.x { color: #ff0099; }\n</style>\n",
    );
    const manifestBefore = read(path.join(dir, "project.json"));

    assert.throws(
      () => mergeProject(ws, slug),
      (err) =>
        err.status === 400 &&
        /home/.test(err.message) &&
        /#ff0099/.test(err.message) &&
        /design-system name/i.test(err.message),
    );
    assertNothingWritten(ws, dir, manifestBefore);

    // Replacing the raw colour with a contract token lets the merge succeed cleanly.
    fs.writeFileSync(forkPath, read(forkPath).replace("#ff0099", "var(--app-color-text)"));
    const merged = mergeProject(ws, slug);
    assert.deepEqual(merged.merged, ["home"]);
    assert.match(read(path.join(ws, HOME)), /var\(--app-color-text\)/);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});
