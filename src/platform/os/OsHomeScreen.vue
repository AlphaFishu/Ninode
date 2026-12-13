<script setup lang="ts">
import { useStudioContext } from "../app/context";
import OsHomeIos from "./OsHomeIos.vue";
import OsHomeAndroid from "./OsHomeAndroid.vue";

defineOptions({ name: "StudioOsHomeScreen" });

const studio = useStudioContext();
</script>

<template>
  <OsHomeIos v-if="studio.os.platform.value === 'ios'" />
  <OsHomeAndroid v-else />
</template>
