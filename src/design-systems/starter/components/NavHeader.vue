<script setup lang="ts">
import { StarterRoleIcon } from "../icons";

defineOptions({ name: "StarterNavHeader" });

withDefaults(
  defineProps<{
    title?: string;
    canBack?: boolean;
    canClose?: boolean;
    floating?: boolean;
  }>(),
  {
    title: "",
    canBack: false,
    canClose: false,
    floating: false,
  },
);

const emit = defineEmits<{ back: []; close: [] }>();
</script>

<template>
  <header class="st-nav-header" :class="{ 'st-nav-header--floating': floating }">
    <div>
      <button
        v-if="canBack"
        type="button"
        class="st-nav-btn"
        aria-label="Back"
        @click="emit('back')"
      >
        <StarterRoleIcon role="nav-back" :size="18" />
      </button>
    </div>
    <h1 class="st-nav-title">{{ title }}</h1>
    <div>
      <button
        v-if="canClose"
        type="button"
        class="st-nav-btn"
        aria-label="Close"
        @click="emit('close')"
      >
        <StarterRoleIcon role="nav-close" :size="18" />
      </button>
    </div>
  </header>
</template>
