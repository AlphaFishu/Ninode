<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { CacheResetScope } from "../../platform/engine/resets";
import { UiButton, UiChoiceCard, UiIconButton } from "../ui";

defineOptions({ name: "StudioCacheResetDialog" });

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: []; confirm: [scope: CacheResetScope] }>();

const scope = ref<CacheResetScope>("interactions");

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) scope.value = "interactions";
  },
);

function onKeyDown(event: KeyboardEvent) {
  if (props.open && event.key === "Escape") {
    event.preventDefault();
    emit("close");
  }
}

onMounted(() => window.addEventListener("keydown", onKeyDown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeyDown));
</script>

<template>
  <div
    v-if="open"
    class="studio-modal-backdrop"
    role="dialog"
    aria-modal="true"
    aria-label="Clear cache"
    @click.self="emit('close')"
  >
    <div class="studio-modal">
      <div class="studio-modal-head">
        <strong class="studio-modal-title">Clear cache</strong>
        <UiIconButton icon="close" label="Close" size="sm" @click="emit('close')" />
      </div>
      <div class="studio-modal-body">
        <UiChoiceCard
          name="cache-scope"
          value="interactions"
          :checked="scope === 'interactions'"
          label="Only interaction cache"
          detail="Clears read marks, dismissals and session drafts. Keeps authored values, capabilities, history records and setups."
          @select="scope = 'interactions'"
        />
        <UiChoiceCard
          name="cache-scope"
          value="all"
          :checked="scope === 'all'"
          label="All cache"
          detail="Restores the selected starting data and saved Profile, resets Journey and State switches to default, and discards unsaved overrides. Keeps saved Profiles and projects."
          @select="scope = 'all'"
        />
      </div>
      <div class="studio-modal-foot">
        <UiButton @click="emit('close')">Cancel</UiButton>
        <UiButton variant="primary" @click="emit('confirm', scope)">Clear</UiButton>
      </div>
    </div>
  </div>
</template>
