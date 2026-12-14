import { computed, ref, shallowRef, type ComputedRef, type Ref, type ShallowRef } from "vue";
import { DEFAULT_LATENCY_MS } from "./config";
import type {
  BaseData,
  OperationOptions,
  OperationResult,
  PendingOperation,
} from "../app/types";

export interface OperationsEngine<TData extends BaseData> {
  requestEpoch: Ref<number>;
  busy: ComputedRef<boolean>;
  latency: Ref<number>;
  fullscreenLoading: ComputedRef<boolean>;
  pendingOperations: ShallowRef<PendingOperation[]>;
  bumpEpoch: () => number;
  beginFullscreenLoading: () => () => void;
  waitFor: (ms: number) => Promise<boolean>;
  runOperation: <TInput, TResult>(
    options: OperationOptions<TData, TInput, TResult>,
  ) => Promise<OperationResult<TInput, TResult>>;
  resolvePending: (
    id: string,
    succeeded: boolean,
  ) => OperationResult<unknown, unknown> | null;
  clearPending: () => void;
  dispose: () => void;
}

export function createOperationsEngine<TData extends BaseData>(deps: {
  getData: () => TData;
  getOutcome: (scope: string) => { outcome: string; isHappy: boolean; isPending: boolean };
  isOffline?: () => boolean;
  defaultLatencyMs?: number;
}): OperationsEngine<TData> {
  const requestEpoch = ref(0);
  const activeCount = ref(0);
  const latency = ref(deps.defaultLatencyMs ?? DEFAULT_LATENCY_MS);
  const pendingOperations = shallowRef<PendingOperation[]>([]);
  const loadingTokens = ref<Set<number>>(new Set());
  const activeWaiters = new Set<{ timer: ReturnType<typeof setTimeout>; cancel: () => void }>();

  let disposed = false;
  let nextLoadingToken = 1;
  let nextPendingSeq = 1;

  const busy = computed(() => activeCount.value > 0);
  const fullscreenLoading = computed(() => loadingTokens.value.size > 0);

  function cancelWaiters() {
    for (const waiter of [...activeWaiters]) {
      clearTimeout(waiter.timer);
      activeWaiters.delete(waiter);
      waiter.cancel();
    }
  }

  function bumpEpoch(): number {
    requestEpoch.value += 1;
    cancelWaiters();
    return requestEpoch.value;
  }

  function beginFullscreenLoading(): () => void {
    const token = nextLoadingToken++;
    const next = new Set(loadingTokens.value);
    next.add(token);
    loadingTokens.value = next;
    let finished = false;
    return () => {
      if (finished) return;
      finished = true;
      if (!loadingTokens.value.has(token)) return;
      const updated = new Set(loadingTokens.value);
      updated.delete(token);
      loadingTokens.value = updated;
    };
  }

  function waitFor(ms: number): Promise<boolean> {
    if (disposed) return Promise.resolve(false);
    const epoch = requestEpoch.value;
    if (ms <= 0) {
      return Promise.resolve().then(() => !disposed && requestEpoch.value === epoch);
    }
    return new Promise<boolean>((resolve) => {
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      const entry = {
        timer: setTimeout(() => {
          activeWaiters.delete(entry);
          done(!disposed && requestEpoch.value === epoch);
        }, ms),
        cancel: () => done(false),
      };
      activeWaiters.add(entry);
    });
  }

  async function waitMs(ms: number): Promise<void> {
    if (ms <= 0) {
      await Promise.resolve();
      return;
    }
    await new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    });
  }

  async function runOperation<TInput, TResult>(
    options: OperationOptions<TData, TInput, TResult>,
  ): Promise<OperationResult<TInput, TResult>> {
    // 1. Capture every input before any wait so later edits cannot alter the submission.
    const input = options.capture();
    // 2. Capture epoch and mark busy before waiting.
    const epoch = requestEpoch.value;
    activeCount.value += 1;
    try {
      const delay = options.latencyMs ?? latency.value;
      await waitMs(delay);
    } finally {
      activeCount.value = Math.max(0, activeCount.value - 1);
    }

    // 3. Stale or disposed work stops silently without mutating data or invoking onResult.
    if (disposed || requestEpoch.value !== epoch) {
      return { outcome: "cancelled", status: "cancelled", input };
    }

    // 4. Platform offline gate: network operations block cleanly with a readable message when the
    //    phone has no signal, unless the caller marked the operation as purely local (`offlineOk: true`).
    //    Returning `status: "blocked"` lets even quick screens without custom offline checks surface
    //    the real reason instead of falling into a "card declined" fallback.
    if (!options.offlineOk && deps.isOffline?.()) {
      const offline: OperationResult<TInput, TResult> = {
        outcome: "offline",
        status: "blocked",
        input,
        reason: "You are offline. Turn off Airplane Mode or reconnect to continue.",
      };
      options.onResult?.(offline);
      return offline;
    }

    // 5. Read the JOURNEY outcome selected for this scope.
    const selected = deps.getOutcome(options.scope);
    const data = deps.getData();

    if (selected.isHappy) {
      const check = options.canApply ? options.canApply(data, input) : true;
      if (check !== true) {
        const outcome: OperationResult<TInput, TResult> = {
          outcome: selected.outcome,
          status: "blocked",
          input,
          reason: typeof check === "string" ? check : "Prerequisite not satisfied.",
        };
        options.onResult?.(outcome);
        return outcome;
      }
      const result = options.apply(data, input);
      const outcome: OperationResult<TInput, TResult> = {
        outcome: selected.outcome,
        status: "applied",
        input,
        result,
      };
      options.onResult?.(outcome);
      return outcome;
    }

    if (selected.isPending) {
      const record = options.pending
        ? options.pending(data, input)
        : {
            id: `pending-${nextPendingSeq++}`,
            scope: options.scope,
            createdAt: new Date().toISOString(),
          };
      const entry: PendingOperation<TInput, TResult> = {
        id: record.id,
        scope: options.scope,
        record,
        input,
        resolved: false,
        canApply: (currentData, capturedInput) =>
          options.canApply ? options.canApply(currentData as TData, capturedInput) : true,
        apply: (currentData, capturedInput) =>
          options.apply(currentData as TData, capturedInput),
        onResult: options.onResult,
      };
      pendingOperations.value = [...pendingOperations.value, entry as PendingOperation];
      const outcome: OperationResult<TInput, TResult> = {
        outcome: selected.outcome,
        status: "pending",
        input,
        pendingId: record.id,
      };
      options.onResult?.(outcome);
      return outcome;
    }

    // Failure outcome: never changes data.
    const outcome: OperationResult<TInput, TResult> = {
      outcome: selected.outcome,
      status: "failed",
      input,
    };
    options.onResult?.(outcome);
    return outcome;
  }

  function resolvePending(
    id: string,
    succeeded: boolean,
  ): OperationResult<unknown, unknown> | null {
    const entry = pendingOperations.value.find((item) => item.id === id);
    if (!entry || entry.resolved) return null;
    entry.resolved = true;
    pendingOperations.value = pendingOperations.value.filter((item) => item.id !== id);

    if (!succeeded) {
      const failed: OperationResult<unknown, unknown> = {
        outcome: "failed",
        status: "failed",
        input: entry.input,
      };
      entry.onResult?.(failed);
      return failed;
    }

    const data = deps.getData();
    const check = entry.canApply(data, entry.input);
    if (check !== true) {
      const blocked: OperationResult<unknown, unknown> = {
        outcome: "blocked",
        status: "blocked",
        input: entry.input,
        reason: typeof check === "string" ? check : "Captured input is no longer valid.",
      };
      entry.onResult?.(blocked);
      return blocked;
    }

    const result = entry.apply(data, entry.input);
    const applied: OperationResult<unknown, unknown> = {
      outcome: "happy",
      status: "applied",
      input: entry.input,
      result,
    };
    entry.onResult?.(applied);
    return applied;
  }

  function clearPending() {
    for (const entry of pendingOperations.value) entry.resolved = true;
    pendingOperations.value = [];
  }

  function dispose() {
    disposed = true;
    bumpEpoch();
    loadingTokens.value = new Set();
  }

  return {
    requestEpoch,
    busy,
    latency,
    fullscreenLoading,
    pendingOperations,
    bumpEpoch,
    beginFullscreenLoading,
    waitFor,
    runOperation,
    resolvePending,
    clearPending,
    dispose,
  };
}
