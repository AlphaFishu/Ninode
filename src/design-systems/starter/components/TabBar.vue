<script setup lang="ts">
import { StarterRoleIcon } from "../icons";

defineOptions({ name: "StarterTabBar" });

defineProps<{
  items: readonly { id: string; label: string }[];
  activeId: string;
}>();

const emit = defineEmits<{ select: [id: string] }>();
</script>

<template>
  <nav v-if="items.length > 1" class="st-tab-bar" aria-label="Main navigation">
    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      class="st-tab-item"
      :class="{ 'st-tab-item--active': item.id === activeId }"
      :aria-current="item.id === activeId ? 'page' : undefined"
      @click="emit('select', item.id)"
    >
      <StarterRoleIcon :role="`tab-${item.id}`" :size="18" />
      <span>{{ item.label }}</span>
    </button>
  </nav>
</template>
