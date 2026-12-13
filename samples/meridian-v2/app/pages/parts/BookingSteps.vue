<script setup lang="ts">
import { MeridianIcon } from "../../../design-system/components";
import { useText, type Words } from "../../i18n";

// Where you are in the booking, after the flights are chosen: four steps by name on one track
// across the full width. Finished steps carry a tick, the track is ink up to the current one.
// Looks: parts/booking.css (.mvb-steps).
defineOptions({ name: "MeridianBookingSteps" });

const props = defineProps<{ step: 1 | 2 | 3 | 4 }>();
const { t } = useText();
const words = {
  travellers: { en: "Travellers", fr: "Voyageurs", de: "Reisende" },
  seats: { en: "Seats", fr: "Sièges", de: "Sitzplätze" },
  extras: { en: "Extras", fr: "Options", de: "Extras" },
  review: { en: "Review", fr: "Résumé", de: "Übersicht" },
  stepOf: (n: number, name: string) => ({
    en: `Step ${n} of 4: ${name}`,
    fr: `Étape ${n} sur 4 : ${name}`,
    de: `Schritt ${n} von 4: ${name}`,
  }),
} satisfies Words;
const names = [words.travellers, words.seats, words.extras, words.review] as const;
</script>

<template>
  <ol class="mvb-steps" :aria-label="t(words.stepOf(props.step, t(names[props.step - 1])))">
    <li
      v-for="(name, i) in names"
      :key="name.en"
      :class="{ 'mvb-on': i + 1 === props.step, 'mvb-done': i + 1 < props.step }"
      :aria-current="i + 1 === props.step ? 'step' : undefined"
    >
      <MeridianIcon v-if="i + 1 < props.step" role="check" :size="13" :stroke-width="2.6" />
      {{ t(name) }}
    </li>
  </ol>
</template>
