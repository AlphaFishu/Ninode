<script setup lang="ts">
import {
  onBeforeUnmount,
  onErrorCaptured,
  ref,
  shallowRef,
  watch,
  type Component,
} from "vue";

const props = withDefaults(
  defineProps<{
    name: string;
    load: (fresh?: boolean) => Promise<{ default: Component }>;
    timeoutMs?: number;
  }>(),
  { timeoutMs: 20000 },
);
const emit = defineEmits<{ open: [route: string]; close: [] }>();
const component = shallowRef<Component>();
const state = ref<"loading" | "ready" | "error">("loading");
const errorDetails = ref("");
let generation = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
function clearTimer() {
  clearTimeout(timer);
  timer = undefined;
}
function fail(error: unknown, phase = "Loading the view") {
  errorDetails.value =
    `${phase}\n${error instanceof Error ? error.stack || error.message : String(error)}`.slice(
      0,
      8000,
    );
  clearTimer();
  component.value = undefined;
  state.value = "error";
  console.warn(`Could not open ${props.name}`, error);
}
// Not named `load`: that is a prop, and the two would collide.
async function openDocument(fresh = false) {
  errorDetails.value = "";
  const request = ++generation;
  clearTimer();
  component.value = undefined;
  state.value = "loading";
  timer = setTimeout(() => {
    if (request !== generation) return;
    // A timed-out import may still finish. Only an explicit retry may mount it.
    generation++;
    fail(new Error("Workspace document load timed out"));
  }, props.timeoutMs);
  try {
    const module = await props.load(fresh);
    if (request !== generation) return;
    clearTimer();
    component.value = module.default;
    state.value = "ready";
  } catch (error) {
    if (request === generation) fail(error);
  }
}
watch(
  () => props.load,
  () => void openDocument(),
  { immediate: true },
);
onErrorCaptured((error, _instance, info) => {
  // Module loading can succeed while setup/render fails: keep the shell usable.
  generation++;
  fail(error, `Opening the view (${info})`);
  return false;
});
onBeforeUnmount(() => {
  generation++;
  clearTimer();
});
</script>

<template>
  <component
    :is="component"
    v-if="state === 'ready' && component"
    @open="emit('open', $event)"
    @close="emit('close')"
  />
  <div
    v-else-if="state === 'loading'"
    class="workspace-document-state"
    role="status"
    aria-busy="true"
  >
    <span class="workspace-document-spinner" aria-hidden="true" />
    <p>Loading {{ name }}…</p>
  </div>
  <section v-else class="workspace-document-state" role="alert">
    <h1>{{ name }} couldn’t load</h1>
    <p>Try again to reopen this view. Your app and unsaved setup are kept.</p>
    <button
      type="button"
      class="ui-button ui-button--primary"
      @click="openDocument(true)"
    >
      Try again
    </button>
    <details class="workspace-document-details">
      <summary>Technical details</summary>
      <pre>{{ errorDetails }}</pre>
    </details>
  </section>
</template>
