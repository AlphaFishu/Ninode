<script setup lang="ts">
import { computed } from "vue";
import "./parts/booking.css";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianData } from "../data/types";
import { ensureTrip } from "../data/session";
import { useText, type Words } from "../i18n";
import {
  EXTRA_BAG_PRICE,
  INSURANCE,
  LOUNGE_PRICE,
  MEALS,
  PRIORITY_PRICE,
  SPORTS_PRICE,
  loungeIncluded,
  tripLegs,
  type InsuranceId,
  type MealId,
} from "../data/trip";
import { MeridianIcon } from "../../design-system/components";
import BookingHeader from "./parts/BookingHeader.vue";
import BookingBar from "./parts/BookingBar.vue";

/**
 * Extras. Everything here is optional and says so; nothing is switched on for you, and
 * "No cover" is an ordinary choice, not a guilt trip. What the fare already includes is stated
 * first in each part, so nobody pays twice for a bag they have
 * (owner, 2026-12-09: "i dont see option of baggage or meal or flight insurance").
 *
 * Every row is the booking flow's one row (parts/booking.css): an icon in a tile, what it is,
 * and one thing at the right (owner, 2026-12-09: "add icons"). Colour sits at that right edge
 * only: a midnight tick when the fare includes the row, midnight on its radio or switch once
 * the traveller chooses it, and then champagne on its tile.
 */
defineOptions({ name: "MeridianExtrasPage" });

const props = defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();

const trip = ensureTrip(props.data);
const { t, money: usd } = useText();
const words = {
  eachFlight: { en: "each flight", fr: "par vol", de: "pro Flug" },
  thisFlight: { en: "this flight", fr: "ce vol", de: "diesen Flug" },
  each: { en: " each", fr: " chacun", de: " pro Person" },
  cabinBag: { en: "Cabin bag", fr: "Bagage cabine", de: "Handgepäck" },
  inFare: (fare: string) => ({ en: `Included in your ${fare} fare`, fr: `Inclus dans votre tarif ${fare}`, de: `Im Tarif ${fare} inbegriffen` }),
  checked: (n: number, kg: number) => ({ en: `${n} × ${kg} kg checked bag`, fr: `${n} × ${kg} kg bagage en soute`, de: `${n} × ${kg} kg Aufgabegepäck` }),
  withBusiness: { en: "Included with Business", fr: "Inclus avec Business", de: "Mit Business inbegriffen" },
  withTier: (tier: string) => ({ en: `Included with ${tier}`, fr: `Inclus avec ${tier}`, de: `Mit ${tier} inbegriffen` }),
  header: { en: "Extras", fr: "Options", de: "Extras" },
  optional: {
    en: "Everything here is optional, and can be added later from Trips.",
    fr: "Tout est facultatif et peut être ajouté plus tard depuis Voyages.",
    de: "Alles hier ist optional und kann später unter Reisen hinzugefügt werden.",
  },
  bags: { en: "Bags", fr: "Bagages", de: "Gepäck" },
  perTraveller: { en: "For each traveller", fr: "Pour chaque voyageur", de: "Für jede reisende Person" },
  extraBag: { en: "Extra 23 kg bag", fr: "Bagage de 23 kg en plus", de: "Zusatzgepäck 23 kg" },
  fewer: { en: "One bag fewer", fr: "Un bagage de moins", de: "Ein Gepäckstück weniger" },
  more: { en: "One bag more", fr: "Un bagage de plus", de: "Ein Gepäckstück mehr" },
  sports: { en: "Sports equipment", fr: "Équipement sportif", de: "Sportgepäck" },
  sportsNote: { en: "Skis, a bike, even a cello", fr: "Skis, vélo, voire violoncelle", de: "Ski, Velo, sogar ein Cello" },
  meal: { en: "Meal", fr: "Repas", de: "Menü" },
  servedBoth: { en: "Served on both flights", fr: "Servi sur les deux vols", de: "Auf beiden Flügen serviert" },
  servedOne: { en: "Served on the flight", fr: "Servi pendant le vol", de: "Auf dem Flug serviert" },
  aFlight: (price: string) => ({ en: `${price} a flight`, fr: `${price} par vol`, de: `${price} pro Flug` }),
  includedWord: { en: "Included", fr: "Inclus", de: "Inklusive" },
  airport: { en: "At the airport", fr: "À l’aéroport", de: "Am Flughafen" },
  priority: { en: "Priority and fast track", fr: "Accès prioritaire et fast track", de: "Priority und Fast Track" },
  priorityNote: {
    en: "The short line at security, first to board",
    fr: "La file courte à la sûreté, embarquement en premier",
    de: "Kurze Schlange bei der Sicherheit, zuerst an Bord",
  },
  lounge: { en: "Lounge before departure", fr: "Salon avant le départ", de: "Lounge vor dem Abflug" },
  loungeNote: { en: "Food, drinks, showers and quiet", fr: "Repas, boissons, douches et calme", de: "Essen, Getränke, Duschen und Ruhe" },
  cover: { en: "Travel cover", fr: "Assurance voyage", de: "Reiseversicherung" },
  wholeTrip: { en: "For the whole trip", fr: "Pour tout le voyage", de: "Für die ganze Reise" },
  nextReview: { en: "Next: Review", fr: "Suivant : Récapitulatif", de: "Weiter: Übersicht" },
} satisfies Words;
const legs = computed(() => tripLegs(trip));
const people = computed(() => trip.passengers.length);
const perFlight = computed(() => (t(legs.value.length > 1 ? words.eachFlight : words.thisFlight)));
const each = computed(() => (people.value > 1 ? t(words.each) : ""));

/** What the fare already carries: the cabin bag, then the checked bags; per flight when the two fares differ. */
const included = computed(() => {
  const fares = legs.value.map(({ leg }) => leg.fare);
  const same = fares.every((f) => f.bagNote.en === fares[0]?.bagNote.en);
  if (!same) {
    return legs.value.map(({ leg }) => ({
      icon: leg.fare.bags ? "bag" : "cabin-bag",
      title: t(leg.fare.bagNote),
      note: `${leg.flight.origin} – ${leg.flight.destination} · ${leg.fare.name}`,
    }));
  }
  const fare = fares[0];
  if (!fare) return [];
  const rows = [{ icon: "cabin-bag", title: t(words.cabinBag), note: t(words.inFare(fare.name)) }];
  if (fare.bags) rows.push({ icon: "bag", title: t(words.checked(fare.bags, fare.bagKg)), note: t(words.inFare(fare.name)) });
  return rows;
});

const mealIcon: Record<MealId, string> = {
  standard: "meal",
  vegetarian: "leaf",
  vegan: "sprout",
  "gluten-free": "gluten-free",
  alpine: "cloche",
};
const coverIcon: Record<InsuranceId, string> = { none: "shield-off", travel: "shield", full: "shield-check" };

const loungeFree = computed(() => loungeIncluded(trip, props.data.traveler));
const loungeWhy = computed(() =>
  trip.outbound?.cabin === "business" ? t(words.withBusiness) : t(words.withTier(props.data.traveler.tier)),
);
</script>

<template>
  <div class="mvb-page">
    <BookingHeader :title="t(words.header)" :step="3" />

    <div class="mvb-body">
      <p class="mvb-note">{{ t(words.optional) }}</p>

      <!-- Bags -->
      <section class="mvb-sec">
        <h2>{{ t(words.bags) }} <small v-if="people > 1">{{ t(words.perTraveller) }}</small></h2>
        <div class="mvb-card">
          <div v-for="row in included" :key="row.title + row.note" class="mvb-row">
            <i class="mvb-ico"><MeridianIcon :role="row.icon" :size="20" /></i>
            <span class="mvb-copy">
              <strong class="mv-num">{{ row.title }}</strong>
              <small>{{ row.note }}</small>
            </span>
            <span class="mvb-end mvb-in"><MeridianIcon role="check" :size="18" :stroke-width="2.4" /></span>
          </div>
          <div class="mvb-row">
            <i class="mvb-ico" :class="{ 'mvb-on': trip.extraBags > 0 }"><MeridianIcon role="bag-plus" :size="20" /></i>
            <span class="mvb-copy">
              <strong class="mv-num">{{ t(words.extraBag) }}</strong>
              <small class="mv-num"><b>{{ usd(EXTRA_BAG_PRICE) }}</b> {{ perFlight }}</small>
            </span>
            <span class="mvb-stepper">
              <button type="button" :aria-label="t(words.fewer)" :disabled="trip.extraBags <= 0" @click="trip.extraBags--">
                <MeridianIcon role="minus" :size="14" />
              </button>
              <span>{{ trip.extraBags }}</span>
              <button type="button" :aria-label="t(words.more)" :disabled="trip.extraBags >= 4" @click="trip.extraBags++">
                <MeridianIcon role="plus" :size="14" />
              </button>
            </span>
          </div>
          <button type="button" class="mvb-row" role="switch" :aria-checked="trip.sports" @click="trip.sports = !trip.sports">
            <i class="mvb-ico" :class="{ 'mvb-on': trip.sports }"><MeridianIcon role="sports" :size="20" /></i>
            <span class="mvb-copy">
              <strong>{{ t(words.sports) }}</strong>
              <small class="mv-num"><b>{{ usd(SPORTS_PRICE) }}</b> {{ perFlight }} · {{ t(words.sportsNote) }}</small>
            </span>
            <span class="mvb-switch" :class="{ 'mvb-on': trip.sports }"><i /></span>
          </button>
        </div>
      </section>

      <!-- Meal -->
      <section class="mvb-sec">
        <h2>{{ t(words.meal) }} <small>{{ t(legs.length > 1 ? words.servedBoth : words.servedOne) }}</small></h2>
        <div class="mvb-card" role="radiogroup" :aria-label="t(words.meal)">
          <button
            v-for="m in MEALS"
            :key="m.id"
            type="button"
            class="mvb-row"
            role="radio"
            :aria-checked="trip.meal === m.id"
            @click="trip.meal = m.id"
          >
            <i class="mvb-ico" :class="{ 'mvb-on': trip.meal === m.id }"><MeridianIcon :role="mealIcon[m.id]" :size="20" /></i>
            <span class="mvb-copy">
              <strong>{{ t(m.name) }}</strong>
              <small class="mv-num">
                <b v-if="m.price">{{ t(words.aFlight(usd(m.price))) }}</b><b v-else>{{ t(words.includedWord) }}</b> · {{ t(m.note) }}
              </small>
            </span>
            <i class="mvb-radio" :class="{ 'mvb-on': trip.meal === m.id }" />
          </button>
        </div>
      </section>

      <!-- At the airport -->
      <section class="mvb-sec">
        <h2>{{ t(words.airport) }}</h2>
        <div class="mvb-card">
          <button type="button" class="mvb-row" role="switch" :aria-checked="trip.priority" @click="trip.priority = !trip.priority">
            <i class="mvb-ico" :class="{ 'mvb-on': trip.priority }"><MeridianIcon role="priority" :size="20" /></i>
            <span class="mvb-copy">
              <strong>{{ t(words.priority) }}</strong>
              <small class="mv-num"><b>{{ usd(PRIORITY_PRICE) }}</b> {{ perFlight }}{{ each }} · {{ t(words.priorityNote) }}</small>
            </span>
            <span class="mvb-switch" :class="{ 'mvb-on': trip.priority }"><i /></span>
          </button>
          <div v-if="loungeFree" class="mvb-row">
            <i class="mvb-ico"><MeridianIcon role="lounge" :size="20" /></i>
            <span class="mvb-copy">
              <strong>{{ t(words.lounge) }}</strong>
              <small>{{ loungeWhy }}</small>
            </span>
            <span class="mvb-end mvb-in"><MeridianIcon role="check" :size="18" :stroke-width="2.4" /></span>
          </div>
          <button v-else type="button" class="mvb-row" role="switch" :aria-checked="trip.lounge" @click="trip.lounge = !trip.lounge">
            <i class="mvb-ico" :class="{ 'mvb-on': trip.lounge }"><MeridianIcon role="lounge" :size="20" /></i>
            <span class="mvb-copy">
              <strong>{{ t(words.lounge) }}</strong>
              <small class="mv-num"><b>{{ usd(LOUNGE_PRICE) }}</b>{{ each }} · {{ t(words.loungeNote) }}</small>
            </span>
            <span class="mvb-switch" :class="{ 'mvb-on': trip.lounge }"><i /></span>
          </button>
        </div>
      </section>

      <!-- Travel cover -->
      <section class="mvb-sec">
        <h2>{{ t(words.cover) }} <small>{{ t(words.wholeTrip) }}</small></h2>
        <div class="mvb-card" role="radiogroup" :aria-label="t(words.cover)">
          <button
            v-for="c in INSURANCE"
            :key="c.id"
            type="button"
            class="mvb-row"
            role="radio"
            :aria-checked="trip.insurance === c.id"
            @click="trip.insurance = c.id"
          >
            <i class="mvb-ico" :class="{ 'mvb-on': trip.insurance === c.id }"><MeridianIcon :role="coverIcon[c.id]" :size="20" /></i>
            <span class="mvb-copy">
              <strong>{{ t(c.name) }}</strong>
              <small class="mv-num"><b v-if="c.price">{{ usd(c.price) }}{{ each }}</b><template v-if="c.price"> · </template>{{ t(c.note) }}</small>
            </span>
            <i class="mvb-radio" :class="{ 'mvb-on': trip.insurance === c.id }" />
          </button>
        </div>
      </section>
    </div>

    <BookingBar :data="data" :next="t(words.nextReview)" @next="emit('action', { id: 'extras-done' })" />
  </div>
</template>
