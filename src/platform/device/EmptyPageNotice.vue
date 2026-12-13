<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useStudioContext } from "../app/context";
import { pageNeed } from "../app/pageNeeds";

/**
 * The phone never shows a silent blank (owner, 2026-12-13). When the page in front draws nothing,
 * this says so over the phone, in the studio's voice rather than the app's: what the page needs,
 * when it declares that, and the starting data in use. Jumps already open a page the way its path
 * arrives (`platform/app/pageNeeds.ts`), so this shows only when nothing could give the page what
 * it needs, or a page forgot to say what it needs.
 */
const props = defineProps<{ route: string }>();
const studio = useStudioContext();
const root = ref<HTMLElement | null>(null);
const empty = ref(false);
let observer: MutationObserver | null = null;
let slot: HTMLElement | null = null;

/** The page drew nothing: no element and no text in its slot. */
function measure() {
  if (!slot) return;
  empty.value = ![...slot.childNodes].some(
    (node) =>
      node.nodeType === Node.ELEMENT_NODE ||
      (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()),
  );
}

// Sits right before the page's slot, never inside it: the slot keeps the page as its only child,
// and the notice is the first thing on the screen.
onMounted(() => {
  const next = root.value?.nextElementSibling;
  slot = next instanceof HTMLElement && next.classList.contains("device-page-slot") ? next : null;
  if (!slot) return;
  observer = new MutationObserver(measure);
  observer.observe(slot, { childList: true });
  measure();
});
onBeforeUnmount(() => observer?.disconnect());

const title = computed(() => {
  const page = studio.allRoutes.value.find((item) => item.id === props.route);
  return page ? studio.studioText(page.title) : props.route;
});
const dataName = computed(
  () => studio.pack.data.presets.find((item) => item.id === studio.startingData.value)?.name ?? "this",
);
const need = computed(() => (empty.value ? pageNeed(studio, props.route) : null));
</script>

<template>
  <div ref="root" class="empty-page-notice" :hidden="!empty" role="status">
    <template v-if="empty">
      <strong>Nothing to show here</strong>
      <p v-if="need">{{ title }} needs {{ need }}, and the test has none.</p>
      <p v-else>{{ title }} drew nothing with “{{ dataName }}” data.</p>
      <small>Starting data: {{ dataName }}</small>
    </template>
  </div>
</template>

<style scoped>
.empty-page-notice[hidden] {
  display: none;
}
/* The studio speaking inside the phone: its own type and greys, never the app's design system. */
.empty-page-notice {
  display: grid;
  gap: 6px;
  margin: 32px 20px;
  padding: 16px;
  border: 1px dashed var(--studio-border, #c9c5bc);
  border-radius: 12px;
  background: var(--studio-surface, #f6f4ef);
  color: var(--studio-text-strong, #2c2a26);
  font: 400 13px / 1.4 var(--studio-font-sans, "IBM Plex Sans", system-ui, sans-serif);
  text-align: left;
}
.empty-page-notice strong {
  font-weight: 600;
  font-size: 14px;
}
.empty-page-notice p {
  margin: 0;
}
.empty-page-notice small {
  color: var(--studio-text-faint, #8a857b);
  font-size: 12px;
}
</style>
