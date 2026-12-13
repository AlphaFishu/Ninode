<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../platform/app/context";
import { UiSectionLabel, UiSegmented } from "../ui";

defineOptions({ name: "StudioSectionStateControls" });

const studio = useStudioContext();

const slots = computed(() => studio.pack.scenarios.sectionSlots(studio.route.value));
const choices = [
  { id: "ready", label: "Ready" },
  { id: "loading", label: "Loading" },
  { id: "load-error", label: "Error" },
  { id: "maintenance", label: "Maint." },
] as const;

/**
 * A section often sits below the fold, so picking its state changed nothing in view (owner,
 * 2026-12-11). Watch the phone for the part of the page that re-renders and scroll the phone to
 * it. No outline: on a page that is one section, its edge read as a stray line (owner, 2026-12-11).
 */
function pick(slot: string, value: string) {
  const screen = document.querySelector(".device-frame .device-viewport");
  // The phone redraws a moment after the change, so wait for its first redraw (up to a second).
  const watch = new MutationObserver((records) => {
    const parts = records
      .filter((r) => r.type === "childList" && r.target instanceof Element)
      .map((r) => r.target as Element);
    // The outermost part that changed: the whole section, not a line inside it.
    const part = parts.find((p) => !parts.some((other) => other !== p && other.contains(p)));
    if (!part) return;
    watch.disconnect();
    requestAnimationFrame(() => show(part));
  });
  if (screen) watch.observe(screen, { childList: true, subtree: true });
  window.setTimeout(() => watch.disconnect(), 1000);
  studio.setSectionScene(slot, value);
}

function show(el: Element) {
  const scroller = el.closest(".device-scroll-viewport") as HTMLElement | null;
  if (!scroller) return;
  const box = scroller.getBoundingClientRect();
  const part = el.getBoundingClientRect();
  if (part.top >= box.top && part.bottom <= box.bottom) return;
  // Centre it; a part taller than the screen (the whole page) shows its top instead.
  const scale = box.height / (scroller.offsetHeight || 1);
  const room = scroller.clientHeight - part.height / scale;
  const offset = (part.top - box.top) / scale - Math.max(room / 2, 0);
  scroller.scrollTo({ top: scroller.scrollTop + offset, behavior: "smooth" });
}
</script>

<template>
  <div v-if="slots.length" class="ui-stack ui-stack--sm">
    <UiSectionLabel icon="state">Sections</UiSectionLabel>
    <div v-for="slot in slots" :key="slot.slot" class="ui-field">
      <span class="ui-field-label">{{ slot.label }}</span>
      <UiSegmented
        :items="choices"
        :model-value="studio.sectionScenes.value[slot.slot] ?? 'ready'"
        size="sm"
        :aria-label="slot.label + ' state'"
        @update:model-value="(val) => pick(slot.slot, val)"
      />
    </div>
  </div>
</template>
