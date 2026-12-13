<script setup lang="ts">
defineOptions({ name: "UiSlider" });

withDefaults(
  defineProps<{
    modelValue: number;
    min?: number;
    max?: number;
    step?: number;
    label?: string;
    disabled?: boolean;
  }>(),
  {
    min: 0,
    max: 100,
    step: 1,
    disabled: false,
  },
);

const emit = defineEmits<{ "update:modelValue": [value: number] }>();
</script>

<template>
  <label style="display: grid; gap: 4px">
    <span v-if="label" class="ui-muted">{{ label }}</span>
    <input
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :value="modelValue"
      :disabled="disabled"
      style="accent-color: var(--studio-accent)"
      @input="emit('update:modelValue', Number(($event.target as HTMLInputElement).value))"
    />
  </label>
</template>
