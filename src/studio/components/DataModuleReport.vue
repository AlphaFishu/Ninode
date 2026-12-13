<script setup lang="ts">
import { ref } from "vue";
import type { DataModule } from "../../platform/app/types";
import { useStudioContext } from "../../platform/app/context";
import { UiButton, UiIconButton } from "../ui";

defineOptions({ name: "StudioDataModuleReport" });

defineProps<{ module: DataModule }>();

const studio = useStudioContext();
const open = ref(false);
const draftCommit = ref<(() => void) | null>(null);

function registerCommit(fn: () => void) {
  draftCommit.value = fn;
}

function apply() {
  draftCommit.value?.();
  open.value = false;
}

function cancel() {
  draftCommit.value = null;
  open.value = false;
}
</script>

<template>
  <div class="ui-panel ui-panel--padded ui-stack ui-stack--sm">
    <div class="ui-row ui-row--between">
      <strong class="studio-map-title">{{ module.label }}</strong>
      <UiButton size="sm" @click="open = true">Set up</UiButton>
    </div>
    <component :is="module.Report" :data="studio.data.value" />

    <div
      v-if="open"
      class="studio-modal-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="module.label + ' set up'"
      @click.self="cancel"
    >
      <div class="studio-modal">
        <div class="studio-modal-head">
          <strong class="studio-modal-title">{{ module.label }}</strong>
          <UiIconButton icon="close" label="Close" size="sm" @click="cancel" />
        </div>
        <div class="studio-modal-body">
          <component
            :is="module.Setup"
            :data="studio.data.value"
            :on-register-commit="registerCommit"
          />
        </div>
        <div class="studio-modal-foot">
          <UiButton @click="cancel">Cancel</UiButton>
          <UiButton variant="primary" @click="apply">Apply</UiButton>
        </div>
      </div>
    </div>
  </div>
</template>
