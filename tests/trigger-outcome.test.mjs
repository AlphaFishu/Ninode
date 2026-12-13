import test from "node:test";
import assert from "node:assert/strict";
import { triggerReport } from "../src/studio/scenarios/triggerOutcome.ts";

test("a trigger always answers: silence on the phone is reported, for any product", () => {
  // The phone went to another page: the card kept its promise.
  assert.equal(triggerReport(true, true, true), null);
  // A page update that changed the page: fine.
  assert.equal(triggerReport(false, false, true), null);
  // Nothing changed at all.
  assert.equal(triggerReport(false, false, false), "Nothing happened on the phone");
  assert.equal(triggerReport(true, false, false), "Nothing happened on the phone");
  // A "next page" trigger that only showed a message.
  assert.equal(triggerReport(true, false, true), "No page opened");
});
