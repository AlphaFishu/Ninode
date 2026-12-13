import test from "node:test";
import assert from "node:assert/strict";
import { createOperationsEngine } from "../src/platform/engine/operations.ts";

test("runOperation captures input before wait, applies happy once, blocks failed prerequisites, and never mutates on failure", async () => {
  const state = {
    updatedAt: "2026-12-05T00:00:00Z",
    balance: 100,
    usedCodes: new Set(),
    transfers: [],
  };
  let selected = { outcome: "happy", isHappy: true, isPending: false };

  const engine = createOperationsEngine({
    getData: () => state,
    getOutcome: () => selected,
    defaultLatencyMs: 15,
  });

  // 1. Capture input before wait: mutating form draft mid-flight cannot alter submitted amount.
  const draft = { amount: 40, code: "ONCE-1" };
  const promise = engine.runOperation({
    scope: "transfer",
    capture: () => ({ ...draft }),
    canApply: (data, input) =>
      data.usedCodes.has(input.code)
        ? "Code already used"
        : data.balance >= input.amount
          ? true
          : "Insufficient balance",
    apply: (data, input) => {
      data.balance -= input.amount;
      data.usedCodes.add(input.code);
      data.transfers.push(input.amount);
      return data.balance;
    },
  });
  assert.equal(engine.busy.value, true);
  draft.amount = 999; // Edited after submission started!
  const result = await promise;
  assert.equal(engine.busy.value, false);
  assert.equal(result.status, "applied");
  assert.equal(result.input.amount, 40);
  assert.equal(state.balance, 60);

  // 2. Single-use code stays spent in data.
  const reuse = await engine.runOperation({
    scope: "transfer",
    capture: () => ({ amount: 10, code: "ONCE-1" }),
    canApply: (data, input) => (data.usedCodes.has(input.code) ? "Code already used" : true),
    apply: (data, input) => {
      data.balance -= input.amount;
      return data.balance;
    },
  });
  assert.equal(reuse.status, "blocked");
  assert.equal(reuse.reason, "Code already used");
  assert.equal(state.balance, 60);

  // 3. Failure outcome never mutates data.
  selected = { outcome: "network-error", isHappy: false, isPending: false };
  const failed = await engine.runOperation({
    scope: "transfer",
    capture: () => ({ amount: 10, code: "ONCE-2" }),
    apply: (data, input) => {
      data.balance -= input.amount;
      return data.balance;
    },
  });
  assert.equal(failed.status, "failed");
  assert.equal(state.balance, 60);

  engine.dispose();
});

test("stale operations are cancelled when requestEpoch increments mid-flight", async () => {
  const state = { updatedAt: "2026-12-05T00:00:00Z", count: 0 };
  let callbackCalled = false;
  const engine = createOperationsEngine({
    getData: () => state,
    getOutcome: () => ({ outcome: "happy", isHappy: true, isPending: false }),
    defaultLatencyMs: 25,
  });

  const pending = engine.runOperation({
    scope: "save",
    capture: () => ({ delta: 5 }),
    apply: (data, input) => {
      data.count += input.delta;
    },
    onResult: () => {
      callbackCalled = true;
    },
  });

  engine.bumpEpoch();
  const res = await pending;
  assert.equal(res.status, "cancelled");
  assert.equal(state.count, 0);
  assert.equal(callbackCalled, false);
  assert.equal(engine.busy.value, false);
  engine.dispose();
});

test("pending operations mutate nothing until resolved once using captured input", async () => {
  const state = { updatedAt: "2026-12-05T00:00:00Z", balance: 50, logs: [] };
  const engine = createOperationsEngine({
    getData: () => state,
    getOutcome: () => ({ outcome: "pending", isHappy: false, isPending: true }),
    defaultLatencyMs: 5,
  });

  const draft = { amount: 30 };
  const first = await engine.runOperation({
    scope: "pay",
    capture: () => ({ amount: draft.amount }),
    canApply: (data, input) => (data.balance >= input.amount ? true : "Insufficient funds"),
    apply: (data, input) => {
      data.balance -= input.amount;
      data.logs.push(input.amount);
      return data.balance;
    },
    pending: (_data, input) => ({ id: "p-1", scope: "pay", label: `Pay ${input.amount}` }),
  });

  assert.equal(first.status, "pending");
  assert.equal(state.balance, 50);
  assert.equal(engine.pendingOperations.value.length, 1);

  // Changing draft does not change captured input.
  draft.amount = 1;
  const resolved = engine.resolvePending("p-1", true);
  assert.equal(resolved?.status, "applied");
  assert.equal(state.balance, 20);
  assert.deepEqual(state.logs, [30]);

  // Second resolution is a no-op (at most once).
  assert.equal(engine.resolvePending("p-1", true), null);
  assert.equal(state.balance, 20);

  // If captured input is no longer valid when resolved, it blocks without substituting.
  const second = await engine.runOperation({
    scope: "pay",
    capture: () => ({ amount: 40 }),
    canApply: (data, input) => (data.balance >= input.amount ? true : "Insufficient funds"),
    apply: (data, input) => {
      data.balance -= input.amount;
      return data.balance;
    },
    pending: () => ({ id: "p-2", scope: "pay" }),
  });
  assert.equal(second.status, "pending");
  const blocked = engine.resolvePending("p-2", true);
  assert.equal(blocked?.status, "blocked");
  assert.equal(state.balance, 20);
  engine.dispose();
});

test("beginFullscreenLoading returns request-bound completion function", () => {
  const engine = createOperationsEngine({
    getData: () => ({ updatedAt: "2026-12-05T00:00:00Z" }),
    getOutcome: () => ({ outcome: "happy", isHappy: true, isPending: false }),
  });
  const doneA = engine.beginFullscreenLoading();
  const doneB = engine.beginFullscreenLoading();
  assert.equal(engine.fullscreenLoading.value, true);
  doneA();
  // Stale completion for A cannot dismiss B.
  assert.equal(engine.fullscreenLoading.value, true);
  doneA();
  assert.equal(engine.fullscreenLoading.value, true);
  doneB();
  assert.equal(engine.fullscreenLoading.value, false);
  engine.dispose();
});
