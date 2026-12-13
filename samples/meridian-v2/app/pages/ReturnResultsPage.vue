<script setup lang="ts">
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianData } from "../data/types";
import FlightResultsPage from "./FlightResultsPage.vue";

// The second half of a round trip: the same flight list, showing flights back.
defineOptions({ name: "MeridianReturnResultsPage" });

defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
</script>

<template>
  <FlightResultsPage :data="data" leg="ret" @action="emit('action', $event)" />
</template>
