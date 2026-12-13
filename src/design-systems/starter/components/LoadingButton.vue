<script setup lang="ts">
defineOptions({ name: "StarterLoadingButton" });

withDefaults(
  defineProps<{
    loading?: boolean;
    disabled?: boolean;
    primary?: boolean;
    block?: boolean;
  }>(),
  {
    loading: false,
    disabled: false,
    primary: true,
    block: false,
  },
);
</script>

<template>
  <button
    type="button"
    class="st-btn"
    :class="{ 'st-btn--primary': primary, 'st-btn--block': block }"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
  >
    <span v-if="loading" class="st-spinner" aria-hidden="true" />
    <slot />
  </button>
</template>
