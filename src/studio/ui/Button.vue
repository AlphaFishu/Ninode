<script setup lang="ts">
defineOptions({ name: "UiButton" });

withDefaults(
  defineProps<{
    variant?: "default" | "primary" | "accent" | "ghost";
    size?: "md" | "sm";
    mono?: boolean;
    type?: "button" | "submit" | "reset";
    disabled?: boolean;
  }>(),
  {
    variant: "default",
    size: "md",
    mono: false,
    type: "button",
    disabled: false,
  },
);
</script>

<template>
  <button
    :type="type"
    class="ui-button"
    :class="[
      variant !== 'default' ? `ui-button--${variant}` : undefined,
      size === 'sm' ? 'ui-button--sm' : undefined,
      { 'ui-button--mono': mono },
    ]"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>
