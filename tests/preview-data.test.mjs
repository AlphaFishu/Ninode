import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "vue";
import { createPreviewDataEditor } from "../src/platform/engine/previewData.ts";

test("editPreviewData mutates in place, bumps requestEpoch, restores scroll offsets, and guards stale viewport restores", async () => {
  const data = ref({ updatedAt: "2026-12-05T00:00:00Z", count: 1 });
  let epoch = 0;
  let motionSuspended = false;

  const childScroller = { scrollTop: 140, scrollLeft: 12 };
  const viewport = {
    scrollTop: 50,
    scrollLeft: 0,
    querySelectorAll: () => [childScroller],
    contains: (el) => el === childScroller,
  };
  let activeViewport = viewport;

  const editor = createPreviewDataEditor({
    data,
    bumpEpoch: () => ++epoch,
    getViewport: () => activeViewport,
    setSuspendMotion: (v) => {
      motionSuspended = v;
    },
  });

  editor.editPreviewData((d) => {
    d.count = 42;
    // Simulate framework DOM patch resetting scroll offsets.
    viewport.scrollTop = 0;
    childScroller.scrollTop = 0;
  });

  assert.equal(data.value.count, 42);
  assert.equal(epoch, 1);
  assert.equal(motionSuspended, true);
  // Restored synchronously immediately after mutation.
  assert.equal(viewport.scrollTop, 50);
  assert.equal(childScroller.scrollTop, 140);
  assert.equal(childScroller.scrollLeft, 12);

  await new Promise((r) => setTimeout(r, 10));
  assert.equal(motionSuspended, false);

  // Guard against stale restoration after navigating to a new viewport.
  const otherViewport = {
    scrollTop: 0,
    scrollLeft: 0,
    querySelectorAll: () => [],
    contains: () => false,
  };
  editor.editPreviewData((d) => {
    d.count = 99;
  });
  activeViewport = otherViewport;
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(otherViewport.scrollTop, 0);
  assert.equal(motionSuspended, false);
});

test("editPreviewData keeps end-pinned chat viewports anchored to the new scrollHeight", async () => {
  const data = ref({ updatedAt: "2026-12-08T00:00:00Z", messages: ["hi"] });
  const chatViewport = {
    scrollTop: 180,
    scrollLeft: 0,
    scrollHeight: 600,
    hasAttribute: (name) => name === "data-scroll-pinned-end",
    querySelectorAll: () => [],
    contains: () => false,
  };

  const editor = createPreviewDataEditor({
    data,
    bumpEpoch: () => 1,
    getViewport: () => chatViewport,
  });

  editor.editPreviewData((d) => {
    d.messages.push("hello");
    // Simulate a new bubble increasing scrollHeight.
    chatViewport.scrollHeight = 720;
  });

  assert.equal(chatViewport.scrollTop, 720);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(chatViewport.scrollTop, 720);
});
