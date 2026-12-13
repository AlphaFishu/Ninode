<script setup lang="ts">
import { studioIcons, type StudioIconName } from "../iconRegistry";

defineOptions({ name: "UiIconButton" });

withDefaults(
  defineProps<{
    icon?: StudioIconName;
    label: string;
    size?: "md" | "sm";
    active?: boolean;
    disabled?: boolean;
  }>(),
  {
    size: "md",
    active: false,
    disabled: false,
  },
);
</script>

<template>
  <button
    type="button"
    class="ui-icon-button"
    :class="{
      'ui-icon-button--sm': size === 'sm',
      'ui-icon-button--active': active,
    }"
    :aria-label="label"
    :aria-pressed="active || undefined"
    :disabled="disabled"
  >
    <slot>
      <svg
        v-if="icon"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.65"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path :d="studioIcons[icon]" />
      </svg>
    </slot>
  </button>
</template>
