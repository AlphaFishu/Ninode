<script setup lang="ts">
import { computed } from "vue";
import "./booking.css";
import { useStudioContext } from "../../../../../src/platform/app/context";
import type { MeridianData } from "../../data/types";
import { meridianSession } from "../../data/session";
import { tripLegs } from "../../data/trip";
import { daySpan } from "../../data/schedule";
import { MeridianNavHeader } from "../../../design-system/components";
import { useText, type Words } from "../../i18n";
import BookingSteps from "./BookingSteps.vue";

/**
 * The top of every booking step, as one pinned block: the bar names the step and carries the
 * trip under it (where, when, how many), the steps sit attached below it, and one hairline closes
 * the block. A page may pin something of its own under the steps (the seat page's flights).
 * The route sets `chrome.scrollUnderStatus` so the page draws this bar itself.
 */
defineOptions({ name: "MeridianBookingHeader" });

const props = defineProps<{
  title: string;
  /** Leave out to hide the steps (changing the seat of a flight already booked). */
  step?: 1 | 2 | 3 | 4;
  /** Said under the title instead of the trip being booked. */
  subtitle?: string;
}>();
const studio = useStudioContext<MeridianData>();
const { lang, place } = useText();
const words = {
  adults: (n: number) => ({
    en: `${n} ${n === 1 ? "adult" : "adults"}`,
    fr: `${n} ${n === 1 ? "adulte" : "adultes"}`,
    de: `${n} ${n === 1 ? "Person" : "Personen"}`,
  }),
} satisfies Words;

const tripLine = computed(() => {
  if (props.subtitle) return props.subtitle;
  const trip = meridianSession.trip;
  const legs = tripLegs(trip);
  if (!legs.length) return "";
  const out = legs[0].leg.flight;
  const n = trip.passengers.length || 1;
  return `${place(out.originCity)} – ${place(out.destinationCity)} · ${daySpan(out.dateLabel, legs[1]?.leg.flight.dateLabel, lang.value)} · ${words.adults(n)[lang.value]}`;
});
</script>

<template>
  <div class="mvb-head">
    <MeridianNavHeader :title="props.title" :subtitle="tripLine" can-back floating @back="studio.back()" />
    <BookingSteps v-if="props.step" :step="props.step" />
    <slot />
  </div>
</template>
