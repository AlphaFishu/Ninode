<script setup lang="ts">
defineOptions({ name: "StarterToast" });
// `tone="error"`: an action the person pressed failed; drawn in the error colour.
defineProps<{ title: string; tone?: "success" | "error" }>();
</script>

<template>
  <div
    class="st-toast"
    :class="{ 'st-toast--error': tone === 'error' }"
    :role="tone === 'error' ? 'alert' : 'status'"
    :aria-live="tone === 'error' ? 'assertive' : 'polite'"
  >
    {{ title }}
  </div>
</template>
