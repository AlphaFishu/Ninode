<script setup lang="ts">
defineOptions({ name: "FarnestInput" });

withDefaults(
  defineProps<{
    modelValue: string;
    label: string;
    placeholder?: string;
    prefix?: string;
    type?: "text" | "number" | "search";
    helper?: string;
    error?: string;
  }>(),
  {
    placeholder: "",
    prefix: "",
    type: "text",
    helper: "",
    error: "",
  },
);

const emit = defineEmits<{ "update:modelValue": [value: string] }>();
</script>

<template>
  <label class="nw-field">
    <span class="nw-field-box" :class="{ 'nw-field-box--error': Boolean(error) }">
      <span class="nw-field-label">{{ label }}</span>
      <span class="nw-field-row">
        <span v-if="prefix" class="nw-field-prefix">{{ prefix }}</span>
        <input
          :value="modelValue"
          :type="type"
          :placeholder="placeholder"
          class="nw-field-input"
          @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        />
      </span>
    </span>
    <span v-if="error" class="nw-field-err" role="alert">{{ error }}</span>
    <span v-else-if="helper" class="nw-field-help">{{ helper }}</span>
  </label>
</template>

<style scoped>
.nw-field {
  display: grid;
  gap: var(--app-space-4);
}
.nw-field-box {
  display: grid;
  gap: var(--app-space-2);
  padding: var(--app-space-8) var(--app-space-12);
  border: 1px solid var(--app-color-border-strong);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
  transition:
    border-color var(--app-duration-fast) var(--app-ease-standard),
    background-color var(--app-duration-fast) var(--app-ease-standard);
}
.nw-field-box:focus-within {
  border-color: var(--app-color-border-brand);
  outline: 1px solid var(--app-color-border-brand);
}
.nw-field-box--error {
  border-color: var(--app-color-border-danger);
  background: var(--app-color-background-danger-subtle);
}
.nw-field-label {
  font: var(--app-font-caption-small);
  font-weight: 600;
  color: var(--app-color-text-tertiary);
}
.nw-field-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-4);
}
.nw-field-prefix {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-field-input {
  width: 100%;
  border: 0;
  background: transparent;
  font: var(--app-font-body);
  color: var(--app-color-text);
  outline: none;
}
.nw-field-help {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-field-err {
  font: var(--app-font-caption);
  color: var(--app-color-text-danger);
}
</style>
