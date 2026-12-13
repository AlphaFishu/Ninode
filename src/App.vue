<script setup lang="ts">
import { computed, defineComponent, h, onBeforeUnmount, provide, ref } from "vue";
import { productPacks } from "./products";
import { designSystems } from "./design-systems";
import { resolveActivePack } from "./platform/engine/packs";
import { usePrototypeStudio } from "./platform/engine/usePrototypeStudio";
import { StudioKey } from "./platform/app/context";
import { readStored, writeStored } from "./platform/engine/storage";
import { SOURCE_CHANGE_EVENT, type SourceChange } from "./platform/engine/sourceUpdates";
import StudioShell from "./studio/StudioShell.vue";
import { requestArrival } from "./studio/projects/arrival";

defineOptions({ name: "StudioRootApp" });

function initialProductId(): string {
  const fromUrl =
    typeof window !== "undefined"
      ? new URL(window.location.href).searchParams.get("product")
      : null;
  const saved = readStored<string>("workspace:product");
  const candidate = fromUrl || saved;
  return resolveActivePack(productPacks, designSystems, candidate).pack.id;
}

const activeProductId = ref<string>(initialProductId());

// The dev server changed a Source: draw the studio again only if it is the one on screen (its app
// or its design system). A Source that was only added shows up in the source menu by itself.
const sourceRevision = ref(0);
function onSourceChange(event: Event) {
  const change = (event as CustomEvent<SourceChange>).detail;
  const pack = productPacks[activeProductId.value];
  if (
    change.products?.includes(activeProductId.value) ||
    (pack && change.designSystems?.includes(pack.designSystem))
  ) {
    sourceRevision.value += 1;
  }
}
if (typeof window !== "undefined") window.addEventListener(SOURCE_CHANGE_EVENT, onSourceChange);
onBeforeUnmount(() => window.removeEventListener(SOURCE_CHANGE_EVENT, onSourceChange));

function selectProduct(id: string, projectSlug?: string | null) {
  if (!productPacks[id]) return;
  // Picking another app is an arrival: its Master, or the project named, from its start.
  if (id !== activeProductId.value) requestArrival(id, projectSlug ?? null);
  activeProductId.value = id;
  writeStored("workspace:product", id);
  if (typeof window !== "undefined") {
    const url = new URL(window.location.href);
    url.searchParams.set("product", id);
    if (projectSlug) url.searchParams.set("project", projectSlug);
    else url.searchParams.delete("project");
    // Another product starts without "Show original" (owner, 2026-12-11).
    url.searchParams.delete("compare");
    url.hash = "";
    window.history.replaceState(window.history.state, "", url);
  }
}

/**
 * Remounts the kernel and shell cleanly whenever activeProductId changes,
 * keeping each product's storage namespace, routes, and data isolated.
 */
const ProductHost = defineComponent({
  name: "StudioProductHost",
  props: {
    productId: { type: String, required: true },
  },
  emits: ["select-product"],
  setup(props, { emit }) {
    const resolved = computed(() =>
      resolveActivePack(productPacks, designSystems, props.productId),
    );
    const studio = usePrototypeStudio(resolved.value.pack, resolved.value.designSystem, {
      syncHash: true,
    });
    provide(StudioKey, studio);
    onBeforeUnmount(() => {
      studio.dispose();
    });
    return () =>
      h(StudioShell, {
        onSelectProduct: (id: string, projectSlug?: string | null) =>
          emit("select-product", id, projectSlug),
      });
  },
});
</script>

<template>
  <ProductHost
    :key="`${activeProductId}:${sourceRevision}`"
    :product-id="activeProductId"
    @select-product="selectProduct"
  />
</template>
