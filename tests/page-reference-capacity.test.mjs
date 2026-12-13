import test from "node:test";
import assert from "node:assert/strict";
import {
  assertNextEntryCode,
  decodePageCase,
  encodePageCase,
  PAGE_REF_ENTRY_MAX,
  PAGE_REF_FLAG_MAX,
  PAGE_REF_JOURNEY_MAX,
  PAGE_REF_PRESENTATION_MAX,
  PAGE_REF_PRESET_MAX,
  PAGE_REF_STATE_MAX,
} from "../src/platform/engine/pageReferences/model.ts";

test("page reference bit fields round-trip at exact min and max boundaries", () => {
  const min = { preset: 0, state: 0, journey: 0, presentation: 0, entryCode: 0, flag: 0 };
  const max = {
    preset: PAGE_REF_PRESET_MAX,
    state: PAGE_REF_STATE_MAX,
    journey: PAGE_REF_JOURNEY_MAX,
    presentation: PAGE_REF_PRESENTATION_MAX,
    entryCode: PAGE_REF_ENTRY_MAX,
    flag: PAGE_REF_FLAG_MAX,
  };
  assert.deepEqual(decodePageCase(encodePageCase(min)), min);
  assert.deepEqual(decodePageCase(encodePageCase(max)), max);
});

test("out-of-range fields and entry codes above 255 fail explicitly with codec version guidance", () => {
  const base = { preset: 0, state: 0, journey: 0, presentation: 0, entryCode: 0, flag: 0 };
  assert.throws(() => encodePageCase({ ...base, preset: 8 }), /codec version/);
  assert.throws(() => encodePageCase({ ...base, state: 32 }), /codec version/);
  assert.throws(() => encodePageCase({ ...base, journey: 8 }), /codec version/);
  assert.throws(() => encodePageCase({ ...base, presentation: 1024 }), /codec version/);
  assert.throws(() => encodePageCase({ ...base, entryCode: 256 }), /codec version/);
  assert.throws(() => encodePageCase({ ...base, flag: 2 }), /codec version/);
  assert.throws(() => encodePageCase({ ...base, preset: -1 }), /codec version/);

  assert.equal(assertNextEntryCode([{ id: "0001", entryCode: 254, route: "a", flow: "f", file: "a.vue" }]), 255);
  assert.throws(
    () => assertNextEntryCode([{ id: "0001", entryCode: 255, route: "a", flow: "f", file: "a.vue" }]),
    /explicit new page-reference codec version/,
  );
});
