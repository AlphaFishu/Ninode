<script setup lang="ts">
import MeridianButton from "./MeridianButton.vue";

defineOptions({ name: "MeridianSheetActions" });

withDefaults(
  defineProps<{
    primaryLabel?: string;
    secondaryLabel?: string;
  }>(),
  {
    primaryLabel: "",
    secondaryLabel: "",
  },
);

const emit = defineEmits<{ primary: []; secondary: [] }>();
</script>

<template>
  <div class="mv-sheet-actions">
    <MeridianButton v-if="primaryLabel" variant="primary" block @click="emit('primary')">
      {{ primaryLabel }}
    </MeridianButton>
    <MeridianButton v-if="secondaryLabel" variant="outline" block @click="emit('secondary')">
      {{ secondaryLabel }}
    </MeridianButton>
  </div>
</template>

<style scoped>
.mv-sheet-actions {
  display: grid;
  gap: var(--app-inline-gap);
}
</style>
