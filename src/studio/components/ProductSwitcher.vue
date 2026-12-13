<script setup lang="ts">
import { computed } from "vue";
import type { ProductPack } from "../../platform/app/types";
import { UiSelect } from "../ui";
import type { SelectGroup } from "../ui/Select.vue";

defineOptions({ name: "StudioProductSwitcher" });

const props = defineProps<{
  products: readonly ProductPack[];
  activeId: string;
}>();

const emit = defineEmits<{ select: [productId: string] }>();

const groups = computed<SelectGroup[]>(() => [
  {
    label: "Product Profile",
    options: props.products.map((product) => {
      const screens =
        product.rootScreens.length +
        product.domains.reduce((sum, d) => sum + d.routes.length, 0) +
        product.featureRoutes.length;
      return {
        value: product.id,
        label: product.name,
        detail: `${screens} screens · ${product.designSystem}`,
        badge: `v${product.version}`,
      };
    }),
  },
]);
</script>

<template>
  <div class="studio-source-cluster">
    <span class="studio-project-tag">Product</span>
    <UiSelect
      :model-value="activeId"
      :groups="groups"
      size="sm"
      class="studio-source-select"
      aria-label="Product Profile"
      @update:model-value="emit('select', $event)"
    />
  </div>
</template>
