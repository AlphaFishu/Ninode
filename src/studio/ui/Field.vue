<script setup lang="ts">
import { useId } from "vue";

defineOptions({ name: "UiField" });

withDefaults(
  defineProps<{
    modelValue: string | number;
    label?: string;
    type?: string;
    placeholder?: string;
    min?: number;
    max?: number;
    step?: number;
    size?: "md" | "sm";
    disabled?: boolean;
  }>(),
  {
    type: "text",
    size: "md",
    disabled: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
  blur: [event: FocusEvent];
  enter: [];
}>();

const inputId = useId();
</script>

<template>
  <label :for="inputId" class="ui-field">
    <span v-if="label" class="ui-field-label">{{ label }}</span>
    <input
      :id="inputId"
      class="ui-input"
      :class="{ 'ui-input--sm': size === 'sm' }"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :min="min"
      :max="max"
      :step="step"
      :disabled="disabled"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      @blur="emit('blur', $event)"
      @keydown.enter="emit('enter')"
    />
  </label>
</template>
