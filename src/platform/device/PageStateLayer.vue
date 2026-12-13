<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../app/context";

defineOptions({ name: "StudioPageStateLayer" });

const props = defineProps<{ placement: "page" | "sheet" }>();

const studio = useStudioContext();
const stateId = computed(() => studio.pageScene.value);
const ds = computed(() => studio.designSystem);

function handleRetry() {
  studio.choosePage("ready");
  studio.refreshPage();
}

function handleClose() {
  studio.choosePage("ready");
}
</script>

<template>
  <template v-if="props.placement === 'page'">
    <div v-if="stateId === 'skeleton'" style="min-height: 100%; background: var(--app-page-fill);">
      <component :is="ds.presentation.Skeleton" v-if="ds.presentation.Skeleton" :lines="5" />
      <component :is="ds.presentation.FullscreenLoading" v-else label="Loading…" />
    </div>
    <component :is="ds.presentation.FullscreenLoading" v-else-if="stateId === 'loading'" />
    <component
      :is="ds.presentation.ErrorPresentation"
      v-else-if="stateId !== 'ready'"
      :kind="stateId"
      placement="page"
      :on-retry="handleRetry"
      :on-close="handleClose"
    />
  </template>

  <component
    :is="ds.presentation.ErrorPresentation"
    v-else-if="props.placement === 'sheet' && stateId !== 'ready'"
    :kind="stateId"
    placement="sheet"
    :on-retry="handleRetry"
    :on-close="handleClose"
  />
</template>
