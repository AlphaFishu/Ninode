<script setup lang="ts">
import UiTooltip from "./Tooltip.vue";

defineOptions({ name: "UiSegmented" });

export interface UiSegmentItem {
  id: string;
  label: string;
  title?: string;
  /** A hover label of its own, for an item whose label alone does not say what it does (a flag). */
  tip?: string;
}

withDefaults(
  defineProps<{
    items: readonly UiSegmentItem[];
    modelValue: string;
    size?: "md" | "sm";
    ariaLabel?: string;
  }>(),
  {
    size: "md",
    ariaLabel: "Options",
  },
);

const emit = defineEmits<{ "update:modelValue": [id: string] }>();
</script>

<template>
  <div class="ui-segmented" role="radiogroup" :aria-label="ariaLabel">
    <template v-for="item in items" :key="item.id">
      <UiTooltip v-if="item.tip" :text="item.tip">
        <button
          type="button"
          role="radio"
          class="ui-segment"
          :class="{
            'ui-segment--active': item.id === modelValue,
            'ui-segment--sm': size === 'sm',
          }"
          :aria-checked="item.id === modelValue"
          :aria-label="item.title || item.label"
          @click="emit('update:modelValue', item.id)"
        >
          {{ item.label }}
        </button>
      </UiTooltip>
      <button
        v-else
        type="button"
        role="radio"
        class="ui-segment"
        :class="{
          'ui-segment--active': item.id === modelValue,
          'ui-segment--sm': size === 'sm',
        }"
        :aria-checked="item.id === modelValue"
        :aria-label="item.title || item.label"
        @click="emit('update:modelValue', item.id)"
      >
        {{ item.label }}
      </button>
    </template>
  </div>
</template>
