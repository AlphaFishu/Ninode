<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { useText, type Words } from "../../i18n";
import type { CabinClass, MeridianAirport, MeridianData, MeridianSearchState, TripType } from "../../data/types";
import { POPULAR_DESTINATIONS, nearbyAirports, searchAirports } from "../../data/airports";
import { TODAY, addDays, dayIndex, dayText, monthGrid, nightsBetween, weekday } from "../../data/schedule";
import { MeridianButton, MeridianIcon, MeridianSheet } from "../../../design-system/components";

/**
 * The flight search: trip type, from and to, dates, travellers and cabin, with the sheets that pick
 * each. Home shows it in view; Flight results opens it in a sheet to change the search in place
 * (owner, 2026-12-10: changing a search never sends the traveller back to Home). It works on the
 * search it is given through `edit`, so Home changes the real search and results change a draft.
 */
defineOptions({ name: "MeridianSearchForm" });

type SearchSheet = MeridianData["interactions"]["activeSheet"];

const props = withDefaults(
  defineProps<{
    search: MeridianSearchState;
    airports: readonly MeridianAirport[];
    /** Which picker is open over the form. */
    sheet: SearchSheet;
    edit: (change: (search: MeridianSearchState) => void) => void;
    /** Without its card: the form inside a sheet. */
    flat?: boolean;
    submitLabel?: string;
  }>(),
  { flat: false, submitLabel: "" },
);
const { t, lang, place, country } = useText();
const words = {
  searchFlights: { en: "Search flights", fr: "Rechercher des vols", de: "Flüge suchen" },
  bookFlight: { en: "Book a flight", fr: "Réserver un vol", de: "Flug buchen" },
  tripType: { en: "Trip type", fr: "Type de voyage", de: "Reiseart" },
  roundTrip: { en: "Round trip", fr: "Aller-retour", de: "Hin- und Rückflug" },
  oneWay: { en: "One way", fr: "Aller simple", de: "Einfacher Flug" },
  from: { en: "From", fr: "De", de: "Von" },
  to: { en: "To", fr: "Vers", de: "Nach" },
  whereTo: { en: "Where to?", fr: "Où allez-vous ?", de: "Wohin?" },
  choose: { en: "Choose", fr: "Choisir", de: "Wählen" },
  swap: {
    en: "Swap departure and arrival airports",
    fr: "Inverser les aéroports de départ et d’arrivée",
    de: "Abflug- und Ankunftsflughafen tauschen",
  },
  dates: { en: "Dates", fr: "Dates", de: "Daten" },
  date: { en: "Date", fr: "Date", de: "Datum" },
  addDates: { en: "Add dates", fr: "Ajouter des dates", de: "Daten hinzufügen" },
  chooseBack: { en: "choose a day back", fr: "choisir un jour de retour", de: "Rückflugtag wählen" },
  travellers: { en: "Travellers", fr: "Voyageurs", de: "Reisende" },
  departureAirport: { en: "Departure airport", fr: "Aéroport de départ", de: "Abflughafen" },
  destinationAirport: { en: "Destination airport", fr: "Aéroport d’arrivée", de: "Zielflughafen" },
  placeholderFrom: { en: "Where from? City or airport", fr: "D’où partez-vous ? Ville ou aéroport", de: "Woher? Stadt oder Flughafen" },
  placeholderTo: { en: "Where to? City or airport", fr: "Où allez-vous ? Ville ou aéroport", de: "Wohin? Stadt oder Flughafen" },
  searchFrom: { en: "Search departure airport", fr: "Rechercher un aéroport de départ", de: "Abflughafen suchen" },
  searchTo: { en: "Search destination airport", fr: "Rechercher un aéroport d’arrivée", de: "Zielflughafen suchen" },
  clear: { en: "Clear", fr: "Effacer", de: "Löschen" },
  noMatch: (q: string) => ({
    en: `No airport matches “${q}”. Try a city, an airport or a three-letter code.`,
    fr: `Aucun aéroport ne correspond à « ${q} ». Essayez une ville, un aéroport ou un code à trois lettres.`,
    de: `Kein Flughafen passt zu «${q}». Versuchen Sie eine Stadt, einen Flughafen oder einen Code aus drei Buchstaben.`,
  }),
  nearby: { en: "Nearby airports", fr: "Aéroports à proximité", de: "Flughäfen in der Nähe" },
  suggested: (city: string) => ({
    en: `Suggested destinations from ${city}`,
    fr: `Destinations suggérées au départ de ${city}`,
    de: `Zielvorschläge ab ${city}`,
  }),
  travelDates: { en: "Travel dates", fr: "Dates du voyage", de: "Reisedaten" },
  travelDate: { en: "Travel date", fr: "Date du voyage", de: "Reisedatum" },
  monthBefore: { en: "Month before", fr: "Mois précédent", de: "Voriger Monat" },
  monthAfter: { en: "Month after", fr: "Mois suivant", de: "Nächster Monat" },
  tapOut: { en: "Tap the day out", fr: "Touchez le jour de l’aller", de: "Hinflugtag antippen" },
  tapBack: { en: "Now tap the day back", fr: "Touchez maintenant le jour du retour", de: "Tippen Sie nun den Rückflugtag an" },
  nights: (n: number) => ({
    en: `${n} ${n === 1 ? "night" : "nights"}`,
    fr: `${n} ${n === 1 ? "nuit" : "nuits"}`,
    de: `${n} ${n === 1 ? "Nacht" : "Nächte"}`,
  }),
  done: { en: "Done", fr: "Terminé", de: "Fertig" },
  travellersCabin: { en: "Travellers and cabin", fr: "Voyageurs et cabine", de: "Reisende und Kabine" },
  adultsAge: { en: "Adults (12 and over)", fr: "Adultes (12 ans et plus)", de: "Erwachsene (ab 12 Jahren)" },
  removeTraveller: { en: "Remove traveller", fr: "Retirer un voyageur", de: "Person entfernen" },
  addTraveller: { en: "Add traveller", fr: "Ajouter un voyageur", de: "Person hinzufügen" },
  adults: (n: number) => ({
    en: `${n} ${n === 1 ? "adult" : "adults"}`,
    fr: `${n} ${n === 1 ? "adulte" : "adultes"}`,
    de: n === 1 ? "1 Erwachsener" : `${n} Erwachsene`,
  }),
  /** In the narrow Travellers cell the German reads "1 Person", the longer "Erwachsener" would be cut. */
  people: (n: number) => ({
    en: `${n} ${n === 1 ? "adult" : "adults"}`,
    fr: `${n} ${n === 1 ? "adulte" : "adultes"}`,
    de: `${n} ${n === 1 ? "Person" : "Personen"}`,
  }),
  noteEconomy: { en: "Carry-on + 23 kg checked bag", fr: "Bagage cabine + 1 bagage en soute de 23 kg", de: "Handgepäck + 23 kg Aufgabegepäck" },
  notePremium: { en: "Extra legroom · Priority boarding", fr: "Plus d’espace pour les jambes · Embarquement prioritaire", de: "Mehr Beinfreiheit · Priority Boarding" },
  noteBusiness: { en: "Lie-flat or open middle · Lounge", fr: "Siège-lit ou milieu dégagé · Salon", de: "Liegesitz oder freier Mittelplatz · Lounge" },
} satisfies Words;
/** The calendar's weekday initials, Monday first. */
const WEEKDAY_INITIALS = {
  en: ["M", "T", "W", "T", "F", "S", "S"],
  fr: ["L", "M", "M", "J", "V", "S", "D"],
  de: ["M", "D", "M", "D", "F", "S", "S"],
};
/** A day as the app writes it: English keeps the data's own label, French and German use the day helpers. */
const dayShown = (label: string) => (lang.value === "en" ? label : dayText(label, lang.value));
const cityName = (ap: MeridianAirport) => place(ap.city);
const emit = defineEmits<{ sheet: [which: SearchSheet]; submit: [] }>();

const roundTrip = computed(() => props.search.tripType === "round-trip");
const originAirport = computed(() => props.airports.find((a) => a.code === props.search.origin) ?? props.airports[0]);
/** Empty until chosen: a new traveller has not said where to yet. */
const destAirport = computed(() => props.airports.find((a) => a.code === props.search.destination));

const openSheet = (which: SearchSheet) => emit("sheet", which);
const closeSheet = () => emit("sheet", "none");

function setTripType(type: TripType) {
  props.edit((s) => {
    s.tripType = type;
  });
}

function swapAirports() {
  props.edit((s) => {
    const prev = s.origin;
    s.origin = s.destination;
    s.destination = prev;
  });
}

// ---- From and To: type to search, with quick picks before anything is typed (owner, 2026-12-11).
const query = ref("");
const queryInput = ref<HTMLInputElement | null>(null);
const picking = computed(() => props.sheet === "origin" || props.sheet === "destination");
const byCode = computed(() => new Map(props.airports.map((a) => [a.code, a])));
/** How a chosen airport reads in the field: "Zurich, Switzerland (ZRH)", as on the leading travel sites. */
const fieldLabel = (ap: MeridianAirport) => `${place(ap.city)}, ${country(ap.country)} (${ap.code})`;
const chosenAirport = computed(() =>
  byCode.value.get(props.sheet === "origin" ? props.search.origin : props.search.destination),
);
/** The field still shows the airport already chosen: it heads the list, the suggestions follow. */
const showingChosen = computed(() => Boolean(chosenAirport.value) && query.value === fieldLabel(chosenAirport.value!));
/** Letters only, no accents, lower case: "Zürich" and "zurich" read the same. */
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const found = computed(() => {
  if (showingChosen.value) return [chosenAirport.value!];
  const hits = searchAirports(query.value).map((a) => a.code);
  // French and German readers type "Londres", "Genf": also match the city and country as written in their language.
  const q = fold(query.value);
  if (lang.value !== "en" && q) {
    for (const a of props.airports) {
      if (!hits.includes(a.code) && (fold(place(a.city)).startsWith(q) || fold(country(a.country)).startsWith(q))) hits.push(a.code);
    }
  }
  return hits.map((c) => byCode.value.get(c)).filter((a): a is MeridianAirport => Boolean(a));
});
/** Where from: the airports near the one chosen. Where to: where people fly most, not where they are. */
const quickPicks = computed(() => {
  const codes =
    props.sheet === "origin"
      ? nearbyAirports(props.search.origin, 5).map((a) => a.code)
      : POPULAR_DESTINATIONS.filter((c) => c !== props.search.origin);
  return codes.map((c) => byCode.value.get(c)).filter((a): a is MeridianAirport => Boolean(a));
});
const quickTitle = computed(() =>
  props.sheet === "origin" ? t(words.nearby) : t(words.suggested(place(originAirport.value.city))),
);
/** Under the matches, after a divider: the suggestions not already in the list above. */
const suggestions = computed(() => {
  const shown = new Set(found.value.map((a) => a.code));
  return quickPicks.value.filter((a) => !shown.has(a.code));
});
/** The airport's own name, short: "Heathrow", "El Prat"; empty where it is only the city's name. */
function airportName(ap: MeridianAirport) {
  const short = ap.name
    .replace(/ (International|Airport)$/u, "")
    .replace(/ Airport$/u, "")
    .replace(new RegExp(`^${ap.city}[–-]`, "u"), "");
  return short === ap.city ? "" : short;
}

// The picker opens as on the leading travel sites: the field holds the airport already chosen, selected, with the
// keyboard up, so typing replaces it; under it, a divider and the suggestions. With nothing
// chosen yet the field is empty and the suggestions show at once.
watch(picking, async (open) => {
  if (!open) return;
  query.value = chosenAirport.value ? fieldLabel(chosenAirport.value) : "";
  await nextTick();
  queryInput.value?.focus();
  queryInput.value?.select();
});

function pickFirst() {
  const first = found.value[0];
  if (first) selectAirport(first.code);
}

function selectAirport(code: string) {
  const mode = props.sheet;
  props.edit((s) => {
    if (mode === "origin") {
      if (s.destination === code) s.destination = s.origin;
      s.origin = code;
    } else if (mode === "destination") {
      if (s.origin === code) s.origin = s.destination || s.origin;
      s.destination = code;
    }
  });
  // Picking where to, with no dates yet, goes straight on to the dates.
  emit("sheet", mode === "destination" && !props.search.departDate ? "dates" : "none");
}

// ---- Dates: a calendar. The first tap is the day out, the second the day back.
const calendarMonth = ref(4); // May
const calendar = computed(() => monthGrid(calendarMonth.value, lang.value));
const pickingReturn = ref(false);
const nights = computed(() => nightsBetween(props.search.departDate, props.search.returnDate));

function dayState(label: string) {
  if (!label) return "empty";
  const at = dayIndex(label);
  if (at < dayIndex(TODAY)) return "past";
  const out = dayIndex(props.search.departDate);
  if (at === out) return "out";
  if (!roundTrip.value) return "free";
  const back = dayIndex(props.search.returnDate);
  if (at === back) return "back";
  return at > out && at < back ? "between" : "free";
}

function pickDay(label: string) {
  const state = dayState(label);
  if (state === "empty" || state === "past") return;
  props.edit((s) => {
    const before = dayIndex(label) < dayIndex(s.departDate);
    if (!s.departDate) {
      // The first day picked is the day out; the day back is the next tap.
      s.departDate = label;
      s.returnDate = "";
      pickingReturn.value = roundTrip.value;
    } else if (!roundTrip.value || !pickingReturn.value || before) {
      // A new day out keeps the trip the same length until a day back is tapped.
      const length = nightsBetween(s.departDate, s.returnDate || s.departDate);
      s.departDate = label;
      s.returnDate = addDays(label, length);
      pickingReturn.value = roundTrip.value;
    } else {
      s.returnDate = label;
      pickingReturn.value = false;
    }
  });
}

const cabins = [
  { id: "economy", label: "Economy", note: words.noteEconomy },
  { id: "premium", label: "Premium", note: words.notePremium },
  { id: "business", label: "Business", note: words.noteBusiness },
] as const;
const cabinLabel = computed(() => cabins.find((c) => c.id === props.search.cabin)?.label ?? "Economy");
const datesLabel = computed(() => {
  const { departDate, returnDate } = props.search;
  if (!departDate) return "";
  if (!roundTrip.value) return dayShown(departDate);
  return returnDate
    ? `${dayShown(departDate)} – ${dayShown(returnDate)}`
    : `${dayShown(departDate)} – ${t(words.chooseBack)}`;
});
const travellersLabel = computed(() => {
  return `${t(words.people(props.search.passengers))} · ${cabinLabel.value}`;
});

function selectCabin(cabin: CabinClass) {
  props.edit((s) => {
    s.cabin = cabin;
  });
}

function adjustPassengers(delta: number) {
  props.edit((s) => {
    s.passengers = Math.max(1, Math.min(4, s.passengers + delta));
  });
}

/** Nothing is searched with a blank: the first missing field opens for the traveller to fill. */
function submit() {
  if (!destAirport.value) return openSheet("destination");
  const hasDates = Boolean(props.search.departDate) && (!roundTrip.value || Boolean(props.search.returnDate));
  if (!hasDates) return openSheet("dates");
  emit("submit");
}
</script>

<template>
  <div class="mv-search-form">
      <section class="mv-search" :class="{ 'mv-search--flat': flat }" :aria-label="t(words.bookFlight)">
        <div class="mv-trip-type" role="tablist" :aria-label="t(words.tripType)">
          <button
            type="button"
            role="tab"
            :class="{ 'mv-on': roundTrip }"
            :aria-selected="roundTrip"
            @click="setTripType('round-trip')"
          >
            {{ t(words.roundTrip) }}
          </button>
          <button
            type="button"
            role="tab"
            :class="{ 'mv-on': !roundTrip }"
            :aria-selected="!roundTrip"
            @click="setTripType('one-way')"
          >
            {{ t(words.oneWay) }}
          </button>
        </div>

        <div class="mv-pair">
          <button type="button" class="mv-port" @click="openSheet('origin')">
            <small>{{ t(words.from) }}</small>
            <strong>{{ cityName(originAirport) }}</strong>
            <span class="mv-num">{{ originAirport.code }}</span>
          </button>
          <button
            type="button"
            class="mv-swap"
            :aria-label="t(words.swap)"
            @click="swapAirports"
          >
            <MeridianIcon role="swap" :size="16" />
          </button>
          <button
            type="button"
            class="mv-port mv-port--end"
            :class="{ 'mv-port--empty': !destAirport }"
            @click="openSheet('destination')"
          >
            <small>{{ t(words.to) }}</small>
            <strong>{{ destAirport ? cityName(destAirport) : t(words.whereTo) }}</strong>
            <span class="mv-num">{{ destAirport?.code ?? t(words.choose) }}</span>
          </button>
        </div>

        <div class="mv-cells">
          <button type="button" class="mv-cell" @click="openSheet('dates')">
            <span>
              <small>{{ t(roundTrip ? words.dates : words.date) }}</small>
              <strong class="mv-num" :class="{ 'mv-empty': !datesLabel }">{{ datesLabel || t(words.addDates) }}</strong>
            </span>
          </button>
          <button type="button" class="mv-cell" @click="openSheet('cabin')">
            <span>
              <small>{{ t(words.travellers) }}</small>
              <strong class="mv-num">{{ travellersLabel }}</strong>
            </span>
          </button>
        </div>

        <MeridianButton variant="primary" size="lg" block @click="submit">
          {{ submitLabel || t(words.searchFlights) }}
        </MeridianButton>
      </section>

    <!-- Airport picker: type a city, an airport or a code; quick picks until something is typed -->
    <MeridianSheet
      :open="picking"
      :title="t(sheet === 'origin' ? words.departureAirport : words.destinationAirport)"
      :detents="['large']"
      @close="closeSheet"
    >
      <div class="mv-ap-sheet">
        <label class="mv-ap-search">
          <MeridianIcon role="nav-search" :size="18" />
          <input
            ref="queryInput"
            v-model="query"
            type="search"
            :placeholder="t(sheet === 'origin' ? words.placeholderFrom : words.placeholderTo)"
            :aria-label="t(sheet === 'origin' ? words.searchFrom : words.searchTo)"
            autocomplete="off"
            autocapitalize="words"
            spellcheck="false"
            enterkeyhint="search"
            @keydown.enter.prevent="pickFirst"
          />
          <button v-if="query" type="button" class="mv-ap-clear" :aria-label="t(words.clear)" @click="query = ''; queryInput?.focus()">
            <MeridianIcon role="nav-close" :size="14" :stroke-width="2.25" />
          </button>
        </label>

        <!-- What was typed matches first; then a divider and the suggestions, in the same rows -->
        <template v-if="query.trim()">
          <div v-if="found.length" class="mv-ap-list">
            <button v-for="ap in found" :key="ap.code" type="button" class="mv-ap-item" @click="selectAirport(ap.code)">
              <MeridianIcon role="plane" :size="18" />
              <span class="mv-ap-text">
                <strong>{{ cityName(ap) }}</strong>
                <span>{{ airportName(ap) }}{{ airportName(ap) ? " · " : "" }}{{ country(ap.country) }}</span>
              </span>
              <span class="mv-ap-iata mv-num">{{ ap.code }}</span>
            </button>
          </div>
          <p v-else class="mv-ap-none">
            {{ t(words.noMatch(query.trim())) }}
          </p>
          <hr v-if="suggestions.length" class="mv-ap-divider" />
        </template>

        <section v-if="suggestions.length" class="mv-ap-quick">
          <h3>{{ quickTitle }}</h3>
          <div class="mv-ap-list">
            <button v-for="ap in suggestions" :key="ap.code" type="button" class="mv-ap-item" @click="selectAirport(ap.code)">
              <MeridianIcon role="plane" :size="18" />
              <span class="mv-ap-text">
                <strong>{{ cityName(ap) }}</strong>
                <span>{{ airportName(ap) }}{{ airportName(ap) ? " · " : "" }}{{ country(ap.country) }}</span>
              </span>
              <span class="mv-ap-iata mv-num">{{ ap.code }}</span>
            </button>
          </div>
        </section>
      </div>
    </MeridianSheet>

    <!-- Dates -->
    <MeridianSheet :open="sheet === 'dates'" :title="t(roundTrip ? words.travelDates : words.travelDate)" @close="closeSheet">
      <div class="mv-cal">
        <div class="mv-cal-head">
          <button type="button" :aria-label="t(words.monthBefore)" :disabled="calendarMonth <= 4" @click="calendarMonth--">
            <MeridianIcon role="nav-back" :size="18" />
          </button>
          <strong>{{ calendar.title }}</strong>
          <button type="button" :aria-label="t(words.monthAfter)" :disabled="calendarMonth >= 9" @click="calendarMonth++">
            <MeridianIcon role="disclosure" :size="18" />
          </button>
        </div>
        <div class="mv-cal-week" aria-hidden="true">
          <span v-for="(d, i) in WEEKDAY_INITIALS[lang]" :key="i">{{ d }}</span>
        </div>
        <div class="mv-cal-grid mv-num" :class="{ 'mv-cal--range': roundTrip && nights > 0 }">
          <button
            v-for="(label, i) in calendar.days"
            :key="i"
            type="button"
            :class="`mv-day--${dayState(label)}`"
            :disabled="dayState(label) === 'empty' || dayState(label) === 'past'"
            :aria-label="dayShown(label)"
            @click="pickDay(label)"
          >
            <span>{{ label ? Number(label.split(" ")[1]) : "" }}</span>
          </button>
        </div>
        <div class="mv-cal-foot">
          <div class="mv-cal-sum mv-num">
            <strong v-if="search.departDate">
              {{ weekday(search.departDate, lang) }}, {{ dayShown(search.departDate) }}<template v-if="roundTrip && search.returnDate"> – {{ weekday(search.returnDate, lang) }}, {{ dayShown(search.returnDate) }}</template>
            </strong>
            <strong v-else>{{ t(words.tapOut) }}</strong>
            <small v-if="roundTrip && search.departDate">
              {{ pickingReturn || !search.returnDate ? t(words.tapBack) : t(words.nights(nights)) }}
            </small>
          </div>
          <MeridianButton variant="primary" @click="closeSheet">{{ t(words.done) }}</MeridianButton>
        </div>
      </div>
    </MeridianSheet>

    <!-- Travellers and cabin -->
    <MeridianSheet :open="sheet === 'cabin'" :title="t(words.travellersCabin)" @close="closeSheet">
      <div class="mv-cabin-sheet">
        <div class="mv-pax-row">
          <div>
            <strong>{{ t(words.travellers) }}</strong>
            <span>{{ t(words.adultsAge) }}</span>
          </div>
          <div class="mv-stepper">
            <button
              type="button"
              :aria-label="t(words.removeTraveller)"
              :disabled="search.passengers <= 1"
              @click="adjustPassengers(-1)"
            >
              <MeridianIcon role="minus" :size="14" />
            </button>
            <span class="mv-num">{{ search.passengers }}</span>
            <button
              type="button"
              :aria-label="t(words.addTraveller)"
              :disabled="search.passengers >= 4"
              @click="adjustPassengers(1)"
            >
              <MeridianIcon role="plus" :size="14" />
            </button>
          </div>
        </div>

        <div class="mv-sheet-list">
          <button
            v-for="c in cabins"
            :key="c.id"
            type="button"
            class="mv-ap-row"
            @click="selectCabin(c.id)"
          >
            <div class="mv-ap-copy">
              <strong>{{ c.label }}</strong>
              <span>{{ t(c.note) }}</span>
            </div>
            <MeridianIcon v-if="search.cabin === c.id" role="check" :size="18" />
          </button>
        </div>

        <MeridianButton variant="primary" block @click="closeSheet">{{ t(words.done) }}</MeridianButton>
      </div>
    </MeridianSheet>
  </div>
</template>

<style scoped>
/* A field still to fill: the prompt in place of a value, quieter than a real one. */
.mv-port--empty strong,
.mv-empty {
  color: var(--app-color-text-tertiary);
}

.mv-search {
  display: grid;
  gap: var(--app-space-12);
  padding: var(--app-space-4) var(--app-space-16) var(--app-space-16);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-floating);
}
/* Inside a sheet the sheet is the card: no second border, shadow or padding. */
.mv-search--flat {
  padding: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
}
.mv-trip-type {
  display: flex;
  gap: var(--app-space-20);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.mv-trip-type button {
  height: var(--app-size-touch);
  margin-bottom: -1px;
  padding: 0;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
.mv-trip-type button.mv-on {
  border-bottom-color: var(--app-color-border-bold);
  color: var(--app-color-text);
  font-weight: 600;
}

.mv-pair {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--app-space-8);
}
.mv-port {
  display: grid;
  gap: 1px;
  min-height: var(--app-size-control-lg);
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  color: var(--app-color-text);
}
.mv-port--end {
  text-align: right;
}
.mv-port small,
.mv-cell small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-port strong {
  font: var(--app-font-title-2);
  font-size: 22px;
  line-height: 26px;
  letter-spacing: var(--app-tracking-title-2);
}
.mv-port span {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-swap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-sm);
  height: var(--app-size-control-sm);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  color: var(--app-color-text);
  transform: rotate(90deg);
}
.mv-swap:active {
  background: var(--app-color-surface-sunken);
}

.mv-cells {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-top: 1px solid var(--app-color-border-subtle);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.mv-cell {
  display: flex;
  align-items: center;
  gap: var(--app-space-8);
  min-width: 0;
  min-height: var(--app-size-control-lg);
  padding: var(--app-space-8) 0;
  border: 0;
  background: transparent;
  text-align: left;
  color: var(--app-color-text);
}
.mv-cell + .mv-cell {
  padding-left: var(--app-space-12);
  border-left: 1px solid var(--app-color-border-subtle);
}
.mv-cell > span {
  display: grid;
  min-width: 0;
}
.mv-cell strong {
  overflow: hidden;
  font: var(--app-font-body-strong);
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* ---- Dates: a month at a time */
.mv-cal {
  display: grid;
  gap: var(--app-space-8);
  padding: 0 0 var(--app-space-16);
}
.mv-cal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.mv-cal-head strong {
  font: var(--app-font-body-strong);
}
.mv-cal-head button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-touch);
  height: var(--app-size-touch);
  border: 0;
  background: transparent;
  color: var(--app-color-text);
}
.mv-cal-head button:disabled {
  color: var(--app-color-text-disabled);
}
.mv-cal-week,
.mv-cal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
}
.mv-cal-week span {
  padding-bottom: var(--app-space-4);
  text-align: center;
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
}
.mv-cal-grid button {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 42px;
  padding: 0;
  border: 0;
  background: transparent;
  font: var(--app-font-body);
  color: var(--app-color-text);
}
.mv-cal-grid span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: var(--app-radius-full);
}
.mv-cal-grid .mv-day--past {
  color: var(--app-color-text-disabled);
}
/* The days of the trip are one band from the day out to the day back. */
.mv-cal-grid .mv-day--between {
  background: var(--app-color-surface-sunken);
}
.mv-cal-grid .mv-day--out,
.mv-cal-grid .mv-day--back {
  font-weight: 600;
  color: var(--app-color-text-inverse);
}
.mv-cal-grid .mv-day--out span,
.mv-cal-grid .mv-day--back span {
  background: var(--app-color-background-neutral-bold);
}
.mv-cal-grid .mv-day--back {
  background: linear-gradient(90deg, var(--app-color-surface-sunken) 50%, transparent 50%);
}
.mv-cal-grid.mv-cal--range .mv-day--out {
  background: linear-gradient(90deg, transparent 50%, var(--app-color-surface-sunken) 50%);
}
.mv-cal-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-12);
  padding-top: var(--app-space-12);
  border-top: 1px solid var(--app-color-border-subtle);
}
.mv-cal-sum {
  display: grid;
  gap: 1px;
  min-width: 0;
}
.mv-cal-sum strong {
  font: var(--app-font-subhead);
  font-weight: 600;
}
.mv-cal-sum small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}

/* ---- From and To */
.mv-ap-sheet {
  display: grid;
  gap: var(--app-space-12);
}
.mv-ap-search {
  display: flex;
  align-items: center;
  gap: var(--app-space-8);
  height: var(--app-size-control-md);
  padding: 0 var(--app-space-8) 0 var(--app-space-12);
  border: 1px solid var(--app-color-border-strong);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
  color: var(--app-color-text-tertiary);
}
/* White and clean, as on the leading travel sites: a hairline outline, a little darker while typing. No tint. */
.mv-ap-search:focus-within {
  border-color: var(--app-color-border-bold);
}
.mv-ap-search input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  font: var(--app-font-body);
  color: var(--app-color-text);
  -webkit-appearance: none;
  appearance: none;
}
.mv-ap-search input::-webkit-search-cancel-button {
  display: none;
}
.mv-ap-search input::placeholder {
  color: var(--app-color-text-tertiary);
}
.mv-ap-clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-space-24);
  height: var(--app-space-24);
  padding: 0;
  border: 0;
  border-radius: var(--app-radius-full);
  background: var(--app-color-text-tertiary);
  color: var(--app-color-surface);
}
.mv-ap-quick {
  display: grid;
  gap: var(--app-space-8);
}
.mv-ap-quick h3 {
  margin: 0;
  padding-top: var(--app-space-4);
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.mv-ap-list {
  display: grid;
}
/* One airport, in order of what the eye needs: the city, loud; the code in a column on the right,
   as on the search form and the boarding pass; the airport and country small under the city. */
.mv-ap-item {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr) auto;
  align-items: center;
  column-gap: var(--app-space-12);
  min-height: 60px;
  margin: 0 calc(var(--app-space-8) * -1);
  padding: var(--app-space-8);
  border: 0;
  border-radius: var(--app-radius-sm);
  background: transparent;
  text-align: left;
  color: var(--app-color-text);
}
.mv-ap-item:active {
  background: var(--app-color-surface-sunken);
}
.mv-ap-item > svg {
  color: var(--app-color-text-tertiary);
}
.mv-ap-text {
  display: grid;
  gap: 1px;
  min-width: 0;
}
.mv-ap-text strong {
  font: var(--app-font-body-strong);
  font-size: 17px;
}
.mv-ap-text span {
  overflow: hidden;
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.mv-ap-iata {
  font: var(--app-font-title-3);
  letter-spacing: 0.02em;
  color: var(--app-color-text);
}
.mv-ap-divider {
  margin: 0;
  border: 0;
  border-top: 1px solid var(--app-color-border-subtle);
}
.mv-ap-none {
  margin: 0;
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}

/* ---- Sheets */
.mv-sheet-list {
  display: grid;
}
.mv-ap-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  min-height: var(--app-size-control-lg);
  padding: var(--app-space-8) 0;
  border: 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: transparent;
  text-align: left;
  color: var(--app-color-text);
}
.mv-ap-row:last-child {
  border-bottom: 0;
}
.mv-ap-copy {
  flex: 1;
  display: grid;
  gap: var(--app-space-2);
}
.mv-ap-copy strong {
  font: var(--app-font-body-strong);
}
.mv-ap-copy span {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-cabin-sheet {
  display: grid;
  gap: var(--app-space-16);
}
.mv-pax-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--app-space-16);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.mv-pax-row strong {
  display: block;
  font: var(--app-font-body-strong);
}
.mv-pax-row span {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-stepper {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-12);
}
.mv-stepper button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-sm);
  height: var(--app-size-control-sm);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
}
.mv-stepper span {
  min-width: var(--app-space-20);
  text-align: center;
  font: var(--app-font-body-strong);
}
</style>
