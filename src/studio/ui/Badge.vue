<script setup lang="ts">
defineOptions({ name: "UiBadge" });

withDefaults(
  defineProps<{
    tone?: "default" | "accent" | "note" | "positive" | "negative" | "warning" | "outline";
  }>(),
  { tone: "default" },
);
</script>

<template>
  <span class="ui-badge" :class="tone !== 'default' ? `ui-badge--${tone}` : undefined">
    <slot />
  </span>
</template>
