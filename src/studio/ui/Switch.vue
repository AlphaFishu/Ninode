<script setup lang="ts">
// A pill on/off switch for workbench chrome (UiToggle is a checkbox row for settings lists).
defineOptions({ name: "UiSwitch" });

defineProps<{ modelValue: boolean; label: string }>();
const emit = defineEmits<{ "update:modelValue": [value: boolean] }>();
</script>

<template>
  <button
    type="button"
    role="switch"
    class="ui-switch"
    :aria-checked="modelValue"
    @click="emit('update:modelValue', !modelValue)"
  >
    <span class="ui-switch-track" aria-hidden="true"><span class="ui-switch-thumb" /></span>
    <span>{{ label }}</span>
  </button>
</template>
