<script setup lang="ts">
import { studioIcons } from "../iconRegistry";

defineOptions({ name: "UiChoiceCard" });

defineProps<{
  name: string;
  value: string;
  checked: boolean;
  label: string;
  detail?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{ select: [value: string] }>();
</script>

<template>
  <label class="ui-choice" :class="{ 'ui-choice--selected': checked }">
    <input
      type="radio"
      :name="name"
      :value="value"
      :checked="checked"
      :disabled="disabled"
      @change="emit('select', value)"
    />
    <span class="ui-choice-body">
      <span class="ui-choice-label">{{ label }}</span>
      <span v-if="detail" class="ui-choice-detail">{{ detail }}</span>
    </span>
    <svg
      v-if="checked"
      class="ui-choice-check"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path :d="studioIcons.check" />
    </svg>
  </label>
</template>
