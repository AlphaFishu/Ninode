<script setup lang="ts">
import { useStudioContext } from "../../platform/app/context";
import type { OsPlatform } from "../../platform/os/os";
import { UiSegmented } from "../ui";

defineOptions({ name: "StudioOsPlatformSwitch" });

const studio = useStudioContext();
const os = studio.os;

const platforms = [
  { id: "ios", label: "iOS" },
  { id: "android", label: "Android" },
] as const;
</script>

<template>
  <div class="studio-tool-group">
    <UiSegmented
      :items="platforms"
      :model-value="os.platform.value"
      size="sm"
      aria-label="Mock OS platform"
      @update:model-value="(val) => os.setPlatform(val as OsPlatform)"
    />
  </div>
</template>
