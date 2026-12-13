import assert from "node:assert/strict";
import test from "node:test";
import { reactive } from "vue";
import { sessionStateOf } from "../src/platform/app/sessionState.ts";

test("an app's picks are kept per branch: saved, cleared and restored whole", () => {
  const session = reactive({ selectedBookingId: "lhr", seat: null });
  const clear = () => Object.assign(session, { selectedBookingId: null, seat: null });
  const state = sessionStateOf(session, clear);

  const master = state.save();
  session.selectedBookingId = "bcn";
  session.seat = "6A";
  const project = state.save();

  state.restore(master);
  assert.deepEqual({ ...session }, { selectedBookingId: "lhr", seat: null });
  state.restore(project);
  assert.deepEqual({ ...session }, { selectedBookingId: "bcn", seat: "6A" });
  // A saved copy is not the live object: later picks never change what a branch kept.
  session.seat = "7C";
  assert.equal(project.seat, "6A");
  state.restore(undefined);
  assert.deepEqual({ ...session }, { selectedBookingId: null, seat: null });
});
