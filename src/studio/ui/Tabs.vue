<script setup lang="ts">
defineOptions({ name: "UiTabs" });

export interface UiTabItem {
  id: string;
  label: string;
  dot?: "on" | "off";
}

withDefaults(
  defineProps<{
    items: readonly UiTabItem[];
    modelValue: string;
    mono?: boolean;
    ariaLabel?: string;
  }>(),
  {
    mono: false,
    ariaLabel: "Tabs",
  },
);

const emit = defineEmits<{ "update:modelValue": [id: string] }>();
</script>

<template>
  <div class="ui-tabs" role="tablist" :aria-label="ariaLabel">
    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      role="tab"
      class="ui-tab"
      :class="{ 'ui-tab--active': item.id === modelValue, 'ui-tab--mono': mono }"
      :aria-selected="item.id === modelValue"
      @click="emit('update:modelValue', item.id)"
    >
      <span>{{ item.label }}</span>
      <span
        v-if="item.dot"
        class="studio-avail-dot"
        :class="{ 'studio-avail-dot--on': item.dot === 'on' }"
        aria-hidden="true"
      />
    </button>
  </div>
</template>
