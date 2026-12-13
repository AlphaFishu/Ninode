<script setup lang="ts">
defineOptions({ name: "StarterSkeleton" });
withDefaults(defineProps<{ lines?: number }>(), { lines: 4 });
</script>

<template>
  <div class="st-skeleton" role="status" aria-label="Loading content" aria-busy="true">
    <div class="st-skeleton-bar st-skeleton-bar--title" />
    <div
      v-for="idx in lines"
      :key="idx"
      class="st-skeleton-bar"
      :class="{ 'st-skeleton-bar--short': idx === lines }"
    />
  </div>
</template>
