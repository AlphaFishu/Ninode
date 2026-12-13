<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch, type Component } from "vue";
import type { CatalogShard } from "../../platform/app/types";

defineOptions({ name: "StudioLazyCatalogShard" });

const props = defineProps<{
  shard: CatalogShard;
  forceMount?: boolean;
  resetSignal?: number;
}>();

const emit = defineEmits<{ loaded: [shardId: string] }>();

const rootRef = ref<HTMLElement | null>(null);
const loadedComponent = shallowRef<Component>();
const errorText = ref<string | null>(null);
let loading = false;
let observer: IntersectionObserver | null = null;

async function ensureLoaded() {
  if (loadedComponent.value || loading) return;
  loading = true;
  errorText.value = null;
  try {
    const mod = await props.shard.load();
    loadedComponent.value = mod.default;
    emit("loaded", props.shard.id);
  } catch (error) {
    errorText.value = error instanceof Error ? error.message : "Could not load catalog section.";
  } finally {
    loading = false;
  }
}

watch(
  () => props.forceMount,
  (shouldMount) => {
    if (shouldMount) void ensureLoaded();
  },
  { immediate: true },
);

onMounted(() => {
  if (loadedComponent.value) return;
  if (typeof IntersectionObserver !== "undefined" && rootRef.value) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer?.disconnect();
          void ensureLoaded();
        }
      },
      { rootMargin: "320px 0px" },
    );
    observer.observe(rootRef.value);
  } else {
    void ensureLoaded();
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
});
</script>

<template>
  <section ref="rootRef" class="ds-shard" :data-shard="shard.id">
    <component :is="loadedComponent" v-if="loadedComponent" :reset-signal="resetSignal" />
    <div
      v-else-if="errorText"
      class="ui-notice ui-notice--warning"
    >
      {{ shard.label }} failed to load: {{ errorText }}
    </div>
    <div
      v-else
      class="ds-shard-placeholder"
      :style="{ minHeight: shard.estimatedHeight + 'px' }"
    >
      Loading {{ shard.label }}…
    </div>
  </section>
</template>
