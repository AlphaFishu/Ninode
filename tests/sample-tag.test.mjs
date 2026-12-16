// The author's two samples are always marked as samples (owner, 2026-12-11): the "Sample" tag in
// the design system picker and the note in each sample's data and README. Nobody working on the
// repo may take these off. If this test fails, put the mark back; do not change the test.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const SAMPLES = ["meridian-v2", "farnest"];

test("both samples keep their design system in the samples folder", () => {
  for (const id of SAMPLES) {
    assert.ok(existsSync(new URL(`../samples/${id}/design-system/adapter.ts`, import.meta.url)), id);
  }
});

test("the samples folder is what marks a design system as a sample", () => {
  const index = read("src/design-systems/index.ts");
  assert.match(index, /const sampleModules = import\.meta\.glob<DesignSystemAdapter>\("\.\.\/\.\.\/samples\/\*\/design-system\/adapter\.ts"/);
  assert.match(index, /export const isSampleDesignSystem = \(id: string\): boolean => sampleDesignSystemIds\.has\(id\)/);
});

test("the design system picker tags samples, and only samples", () => {
  const page = read("src/studio/design-system/DesignSystemPage.vue");
  assert.match(page, /\.\.\.\(isSampleDesignSystem\(d\.id\) \? \{ tag: "Sample" \} : \{\}\)/);
});

test("both samples keep the author's note in their data and README", () => {
  for (const id of SAMPLES) {
    assert.match(read(`samples/${id}/app/pack.ts`), /sampleNote: "A sample app I made to demonstrate Ninode Studio\. Not for commercial use\."/, id);
    assert.match(read(`samples/${id}/knowledge/app/README.md`), /About this sample \(from its author\)/, id);
  }
});
