<script setup lang="ts">
import { useStudioContext } from "../app/context";
import OsSettingsIos from "./OsSettingsIos.vue";
import OsSettingsAndroid from "./OsSettingsAndroid.vue";

defineOptions({ name: "StudioOsSettingsScreen" });

const studio = useStudioContext();
</script>

<template>
  <OsSettingsIos v-if="studio.os.platform.value === 'ios'" />
  <OsSettingsAndroid v-else />
</template>
