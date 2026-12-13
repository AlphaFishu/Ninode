import { computed, ref, type ComputedRef } from "vue";
import type { RouterStateSnapshot } from "./router";

export interface StepCheckpoint extends RouterStateSnapshot {
  presentation: string;
}

export interface CheckpointTrail {
  record: (checkpoint: StepCheckpoint) => void;
  pop: () => StepCheckpoint | undefined;
  canPreviousStep: ComputedRef<boolean>;
  clear: () => void;
  size: () => number;
}

const MAX_CHECKPOINTS = 100;

export function createCheckpointTrail(): CheckpointTrail {
  const stack = ref<StepCheckpoint[]>([]);

  function record(checkpoint: StepCheckpoint) {
    const last = stack.value[stack.value.length - 1];
    if (
      last &&
      last.route === checkpoint.route &&
      last.presentation === checkpoint.presentation &&
      last.history.length === checkpoint.history.length
    ) {
      return;
    }
    stack.value = [
      ...stack.value.slice(-(MAX_CHECKPOINTS - 1)),
      {
        route: checkpoint.route,
        history: [...checkpoint.history],
        previousRoute: checkpoint.previousRoute,
        presentation: checkpoint.presentation,
      },
    ];
  }

  function pop(): StepCheckpoint | undefined {
    if (!stack.value.length) return undefined;
    const next = stack.value[stack.value.length - 1];
    stack.value = stack.value.slice(0, -1);
    return next;
  }

  const canPreviousStep = computed(() => stack.value.length > 0);

  return {
    record,
    pop,
    canPreviousStep,
    clear: () => {
      stack.value = [];
    },
    size: () => stack.value.length,
  };
}
