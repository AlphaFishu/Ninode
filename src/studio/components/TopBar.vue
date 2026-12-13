<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { ProductPack } from "../../platform/app/types";
import type { WorkspaceView } from "../workspace";
import { STUDIO_VERSION } from "../../platform/engine/config";
import { UiBadge, UiButton, UiIconButton, UiSegmented } from "../ui";
import ProjectSwitcher from "./ProjectSwitcher.vue";

defineOptions({ name: "StudioTopBar" });

const props = defineProps<{
  products: readonly ProductPack[];
  activeProductId: string;
  view: WorkspaceView;
}>();

const emit = defineEmits<{
  "select-product": [productId: string, projectSlug?: string | null];
  "update:view": [view: WorkspaceView];
  "open-finder": [];
}>();

const views = [
  { id: "app", label: "Build" },
  { id: "flows", label: "Flows" },
  { id: "design-system", label: "Design System" },
] as const;

// A new product profile (the start page) lives under Build: it has no flows and no design
// system yet, so only Build shows, and it is the current one (owner, 2026-12-11).
const shownViews = computed(() => (props.view === "start" ? views.slice(0, 1) : views));
const shownView = computed(() => (props.view === "start" ? "app" : props.view));
function pickView(next: WorkspaceView) {
  if (props.view === "start" && next === "app") return;
  emit("update:view", next);
}

const barRef = ref<HTMLElement | null>(null);
const leftControlsRef = ref<HTMLElement | null>(null);
const rightControlsRef = ref<HTMLElement | null>(null);
const showVersion = ref(true);
const showName = ref(true);
const showMasterTag = ref(true);

const shortVersion = `v${STUDIO_VERSION.split(".").slice(0, 2).join(".")}`;
// Only the master folder's own .env.local sets this; git and releases leave that file out,
// so a copy (a release, a clone, a scratch duplicate) never says it is the master.
const isMasterFolder = import.meta.env?.VITE_NINODE_MASTER === "1";
// The browser tab says it too, so the master's tab is told from a copy's (owner, 2026-12-13).
if (isMasterFolder && typeof document !== "undefined" && !document.title.startsWith("Master · ")) {
  document.title = `Master · ${document.title}`;
}
let observer: ResizeObserver | null = null;

function measure() {
  const bar = barRef.value;
  const left = leftControlsRef.value;
  const right = rightControlsRef.value;
  if (!bar || !left || !right) return;
  const available = bar.clientWidth - left.scrollWidth - right.scrollWidth - 56;
  showName.value = available >= 120;
  // In the master folder the tag outranks the version number: it stays while room allows.
  const tagRoom = isMasterFolder ? 110 : 0;
  showMasterTag.value = available >= 120 + tagRoom;
  showVersion.value = available >= 175 + tagRoom;
}

onMounted(() => {
  measure();
  if (typeof ResizeObserver !== "undefined" && barRef.value) {
    observer = new ResizeObserver(measure);
    observer.observe(barRef.value);
    if (leftControlsRef.value) observer.observe(leftControlsRef.value);
    if (rightControlsRef.value) observer.observe(rightControlsRef.value);
  }
  if (typeof document !== "undefined" && document.fonts?.ready) {
    void document.fonts.ready.then(measure);
  }
});

watch(
  () => props.activeProductId,
  () => requestAnimationFrame(measure),
);

onBeforeUnmount(() => {
  observer?.disconnect();
});
</script>

<template>
  <header ref="barRef" class="studio-topbar">
    <div class="studio-topbar-left">
      <div ref="leftControlsRef" class="studio-topbar-controls">
        <ProjectSwitcher
          :products="products"
          :active-product-id="activeProductId"
          :creating="view === 'start'"
          @select-product="(id, slug) => emit('select-product', id, slug)"
          @open-start="emit('update:view', 'start')"
          @picked="view === 'start' && emit('update:view', 'app')"
        />
      </div>

      <span v-if="showName" class="studio-brand">
        <strong>Ninode Studio</strong>
        <span v-if="showVersion">{{ shortVersion }}</span>
        <UiBadge v-if="isMasterFolder && showMasterTag" tone="positive"
          >Master Version</UiBadge
        >
      </span>

      <div class="studio-mobile-actions">
        <UiIconButton
          icon="search"
          label="Go to screen"
          size="sm"
          @click="emit('open-finder')"
        />
      </div>
    </div>

    <div ref="rightControlsRef" class="studio-topbar-right">
      <!-- No map or settings icons here: the side rails open those panels at every width
           (owner, 2026-12-10). -->
      <UiButton
        size="sm"
        class="studio-finder-btn-desktop"
        @click="emit('open-finder')"
      >
        <span>Go to screen</span>
        <kbd class="ui-kbd">⌘K</kbd>
      </UiButton>

      <UiSegmented
        :items="shownViews"
        :model-value="shownView"
        size="sm"
        aria-label="Workspace view"
        @update:model-value="pickView($event as WorkspaceView)"
      />
    </div>
  </header>
</template>
