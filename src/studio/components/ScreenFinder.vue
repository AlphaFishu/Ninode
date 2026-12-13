<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useStudioContext } from "../../platform/app/context";
import { UiBadge, UiIconButton } from "../ui";

defineOptions({ name: "StudioScreenFinder" });

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: []; select: [route: string] }>();

const studio = useStudioContext();
const query = ref("");
const activeIndex = ref(0);
const inputRef = ref<HTMLInputElement | null>(null);

const results = computed(() => {
  const q = query.value.trim().toLowerCase();
  const routes = studio.allRoutes.value.map((r) => ({
    id: r.id,
    title: studio.studioText(r.title),
    source: r.source,
  }));
  if (!q) return routes;
  return routes.filter(
    (r) => r.title.toLowerCase().includes(q) || r.id.toLowerCase().includes(q),
  );
});

watch(
  () => props.open,
  async (isOpen) => {
    if (!isOpen) return;
    query.value = "";
    activeIndex.value = 0;
    await nextTick();
    inputRef.value?.focus();
  },
);

watch(query, () => {
  activeIndex.value = 0;
});

function pick(routeId: string) {
  emit("select", routeId);
  emit("close");
}

function onInputKey(event: KeyboardEvent) {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    if (results.value.length) activeIndex.value = (activeIndex.value + 1) % results.value.length;
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    if (results.value.length)
      activeIndex.value = (activeIndex.value - 1 + results.value.length) % results.value.length;
  } else if (event.key === "Enter") {
    const item = results.value[activeIndex.value];
    if (item) pick(item.id);
  } else if (event.key === "Escape") {
    emit("close");
  }
}

function onGlobalKey(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (props.open) emit("close");
    else emit("select", "__open_finder__");
  }
}

onMounted(() => window.addEventListener("keydown", onGlobalKey));
onBeforeUnmount(() => window.removeEventListener("keydown", onGlobalKey));
</script>

<template>
  <div
    v-if="open"
    class="studio-modal-backdrop"
    role="dialog"
    aria-modal="true"
    aria-label="Go to screen"
    @click.self="emit('close')"
  >
    <div class="studio-modal">
      <div class="studio-modal-head">
        <input
          ref="inputRef"
          v-model="query"
          type="search"
          class="ui-search"
          placeholder="Search screens by title or route id…"
          aria-label="Search screens"
          @keydown="onInputKey"
        />
        <UiIconButton icon="close" label="Close" size="sm" @click="emit('close')" />
      </div>
      <div class="studio-modal-body studio-modal-body--compact">
        <button
          v-for="(item, idx) in results"
          :key="item.id"
          type="button"
          class="ui-choice"
          :class="{ 'ui-choice--selected': idx === activeIndex }"
          @mouseenter="activeIndex = idx"
          @click="pick(item.id)"
        >
          <span class="ui-choice-body">
            <span class="ui-choice-label">{{ item.title }}</span>
            <span class="ui-choice-detail">{{ item.id }}</span>
          </span>
          <UiBadge v-if="item.source === 'project'" tone="accent">Project</UiBadge>
        </button>
        <p v-if="!results.length" class="ui-muted ds-search-empty">
          No matching screens.
        </p>
      </div>
    </div>
  </div>
</template>
