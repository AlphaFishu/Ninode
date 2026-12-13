<script setup lang="ts">
defineOptions({ name: "StartPhone" });

/**
 * Our own phone body for the start page: a dark rim with the screen inset, the corners of
 * the iPhone 16 screen (55 of 393 pt). The width comes from the `--w` it is given. The screen is a
 * picture, or whatever the default slot puts there.
 */
defineProps<{ src?: string; alt?: string }>();
</script>

<template>
  <span class="sp-phone">
    <span class="sp-screen">
      <img v-if="src" class="sp-img" :src="src" :alt="alt ?? ''" draggable="false" />
      <slot />
    </span>
  </span>
</template>
