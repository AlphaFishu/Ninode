<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import "./parts/booking.css";
import { useStudioContext } from "../../../../src/platform/app/context";
import { useText, type Text, type Words } from "../i18n";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { CabinClass, MeridianData, MeridianFlightOffer, MeridianSearchState } from "../data/types";
import { ensureTrip, meridianSession } from "../data/session";
import {
  TODAY,
  addDays,
  dayIndex,
  daySpan,
  CABIN_GIVES,
  fareOptions,
  flightsOn,
  lowestFareOn,
  nightsBetween,
  shortDay,
  weekday,
  type FareId,
  type FareOption,
} from "../data/schedule";
import {
  MeridianButton,
  MeridianIcon,
  MeridianLogo,
  MeridianSheet,
} from "../../design-system/components";
import SearchForm from "./parts/SearchForm.vue";

/**
 * Choosing a flight, built the way flight apps on a phone build it (owner asked for the real
 * pattern after looking at the leading flight-booking sites, 2026-12-09):
 * the search kept in view in the top bar (the trip, its dates and people, and one button to change it); a row of days with each day's price; one row of chips that open sheets for order, time of day and cabin; a plain card per
 * flight (times, a few short lines, one large price); and the fare chosen afterwards, in a sheet,
 * as radio cards with one button. A round trip shows this page twice; on the second pass the
 * flight out is pinned at the top and can be changed. It is drawn in the app's existing look
 * (its own header, warm page, the same card as Home and Trips), not a style of its own.
 */
defineOptions({ name: "MeridianFlightResultsPage" });

const props = withDefaults(defineProps<{ data: MeridianData; leg?: "outbound" | "ret" }>(), {
  leg: "outbound",
});
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<MeridianData>();
const { t, lang, money, place, flightTime } = useText();
const words = {
  back: { en: "Back", fr: "Retour", de: "Zurück" },
  changeSearch: { en: "Change search", fr: "Modifier la recherche", de: "Suche ändern" },
  dayBack: { en: "Day back", fr: "Jour du retour", de: "Rückflugtag" },
  dayOut: { en: "Day out", fr: "Jour de l’aller", de: "Hinflugtag" },
  anyTime: { en: "Any time", fr: "Toute heure", de: "Jederzeit" },
  flightOut: { en: "Flight out", fr: "Vol aller", de: "Hinflug" },
  flightBack: { en: "Flight back", fr: "Vol retour", de: "Rückflug" },
  flights: { en: "Flights", fr: "Vols", de: "Flüge" },
  change: { en: "Change", fr: "Modifier", de: "Ändern" },
  chosen: (day: string, fare: string) => ({
    en: `Flight out · ${day} · ${fare}`,
    fr: `Vol aller · ${day} · ${fare}`,
    de: `Hinflug · ${day} · ${fare}`,
  }),
  summary: (n: number, day: string) => ({
    en: `${n} ${n === 1 ? "flight" : "flights"} on ${day} · per adult, before taxes`,
    fr: `${n} ${n === 1 ? "vol" : "vols"} le ${day} · par adulte, hors taxes`,
    de: `${n} ${n === 1 ? "Flug" : "Flüge"} am ${day} · pro Person, vor Steuern`,
  }),
  nonStop: { en: "Non-stop", fr: "Direct", de: "Nonstop" },
  lowestFare: { en: "Lowest fare", fr: "Tarif le plus bas", de: "Tiefster Preis" },
  seatsLeft: (n: number) => ({
    en: `${n} ${n === 1 ? "seat" : "seats"} left`,
    fr: `${n} ${n === 1 ? "siège restant" : "sièges restants"}`,
    de: n === 1 ? "Noch 1 Platz" : `Noch ${n} Plätze`,
  }),
  perAdult: { en: "per adult", fr: "par adulte", de: "pro Person" },
  trip: (price: string) => ({ en: `Trip ${price}`, fr: `Voyage ${price}`, de: `Reise ${price}` }),
  noneTitle: { en: "No flights at these times", fr: "Aucun vol à ces heures", de: "Keine Flüge zu diesen Zeiten" },
  noneBody: (n: number, day: string) => ({
    en: `${n} flights leave on ${day} at other times of day.`,
    fr: `${n} ${n === 1 ? "vol part" : "vols partent"} le ${day} à d’autres heures de la journée.`,
    de: `Am ${day} ${n === 1 ? "startet 1 Flug" : `starten ${n} Flüge`} zu anderen Tageszeiten.`,
  }),
  showAll: { en: "Show all times", fr: "Afficher toutes les heures", de: "Alle Zeiten anzeigen" },
  sortBy: { en: "Sort by", fr: "Trier par", de: "Sortieren nach" },
  departs: (city: string) => ({ en: `Departs ${city}`, fr: `Départ de ${city}`, de: `Abflug ab ${city}` }),
  noFlights: { en: "No flights", fr: "Aucun vol", de: "Keine Flüge" },
  fromPrice: (n: number, price: string) => ({
    en: `${n} ${n === 1 ? "flight" : "flights"} · from ${price}`,
    fr: `${n} ${n === 1 ? "vol" : "vols"} · dès ${price}`,
    de: `${n} ${n === 1 ? "Flug" : "Flüge"} · ab ${price}`,
  }),
  reset: { en: "Reset", fr: "Réinitialiser", de: "Zurücksetzen" },
  show: (n: number) => ({
    en: `Show ${n} ${n === 1 ? "flight" : "flights"}`,
    fr: `Afficher ${n} ${n === 1 ? "vol" : "vols"}`,
    de: `${n} ${n === 1 ? "Flug" : "Flüge"} anzeigen`,
  }),
  cabin: { en: "Cabin", fr: "Cabine", de: "Kabine" },
  from: (price: string) => ({ en: `from ${price}`, fr: `dès ${price}`, de: `ab ${price}` }),
  editSearch: { en: "Edit search", fr: "Modifier la recherche", de: "Suche ändern" },
  chooseFare: { en: "Choose your fare", fr: "Choisissez votre tarif", de: "Tarif wählen" },
  route: (from: string, to: string) => ({ en: `${from} to ${to}`, fr: `${from} → ${to}`, de: `${from} nach ${to}` }),
  withEvery: (cabin: string) => ({
    en: `With every ${cabin} fare`,
    fr: `Avec chaque tarif ${cabin}`,
    de: `Bei jedem ${cabin}-Tarif`,
  }),
  perAdultTaxes: { en: "per adult, before taxes", fr: "par adulte, hors taxes", de: "pro Person, vor Steuern" },
  select: (name: string) => ({ en: `Select ${name}`, fr: `Choisir ${name}`, de: `${name} wählen` }),
  cabinBag: { en: "Cabin bag", fr: "Bagage cabine", de: "Handgepäck" },
  checkedBags: (n: number, kg: number) => ({
    en: `${n} × ${kg} kg checked bag${n > 1 ? "s" : ""}`,
    fr: `${n} ${n > 1 ? "bagages" : "bagage"} en soute de ${kg} kg`,
    de: `${n} × ${kg} kg Aufgabegepäck`,
  }),
  noCheckedBag: { en: "No checked bag", fr: "Pas de bagage en soute", de: "Kein Aufgabegepäck" },
  adults: (n: number) => ({
    en: `${n} ${n === 1 ? "adult" : "adults"}`,
    fr: `${n} ${n === 1 ? "adulte" : "adultes"}`,
    de: n === 1 ? "1 Erwachsener" : `${n} Erwachsene`,
  }),
} satisfies Words;

const isReturn = computed(() => props.leg === "ret");
// The flight back needs a flight out to follow; opened on its own, a sensible one is filled in.
if (props.leg === "ret") ensureTrip(props.data, "outbound");

const roundTrip = computed(() => props.data.search.tripType === "round-trip");
const cabin = computed<CabinClass>(() => meridianSession.selectedCabin || props.data.search.cabin);
const origin = computed(() => (isReturn.value ? props.data.search.destination : props.data.search.origin));
const destination = computed(() => (isReturn.value ? props.data.search.origin : props.data.search.destination));
const date = computed(() => (isReturn.value ? props.data.search.returnDate : props.data.search.departDate));
const outbound = computed(() => meridianSession.trip.outbound);

/** From the flight back, Back is always the flight out, also when this step was opened on its own. */
const goBack = () => (isReturn.value ? studio.returnToRoute("flight-results") : studio.back());
const cityOf = (code: string) => place(props.data.airports.find((a) => a.code === code)?.city ?? code);
const people = computed(() => words.adults(props.data.search.passengers)[lang.value]);

const flights = computed(() => flightsOn(origin.value, destination.value, date.value));

// ---- Time of day: four blocks of six hours, each with how many flights it holds.
const BLOCKS = [
  { id: "night", label: { en: "Early", fr: "Tôt le matin", de: "Früh" } as Text, range: "00:00 – 05:59", from: 0, to: 360 },
  { id: "morning", label: { en: "Morning", fr: "Matin", de: "Morgen" } as Text, range: "06:00 – 11:59", from: 360, to: 720 },
  { id: "afternoon", label: { en: "Afternoon", fr: "Après-midi", de: "Nachmittag" } as Text, range: "12:00 – 17:59", from: 720, to: 1080 },
  { id: "evening", label: { en: "Evening", fr: "Soir", de: "Abend" } as Text, range: "18:00 – 23:59", from: 1080, to: 1440 },
] as const;
type BlockId = (typeof BLOCKS)[number]["id"];
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const inBlock = (f: MeridianFlightOffer, b: (typeof BLOCKS)[number]) =>
  minutesOf(f.departTime) >= b.from && minutesOf(f.departTime) < b.to;

const blocks = computed(() =>
  BLOCKS.map((b) => {
    const inside = flights.value.filter((f) => inBlock(f, b));
    return { ...b, count: inside.length, fare: inside.length ? Math.min(...inside.map((f) => f.fares[cabin.value])) : 0 };
  }),
);
const times = ref<BlockId[]>([]);
function toggleTime(id: BlockId) {
  times.value = times.value.includes(id) ? times.value.filter((t) => t !== id) : [...times.value, id];
}

// ---- Order
const SORTS = [
  {
    id: "depart",
    label: { en: "Earliest departure", fr: "Départ le plus tôt", de: "Früheste Abreise" } as Text,
    short: { en: "Earliest", fr: "Le plus tôt", de: "Abflug früh" } as Text,
  },
  {
    id: "depart-late",
    label: { en: "Latest departure", fr: "Départ le plus tard", de: "Späteste Abreise" } as Text,
    short: { en: "Latest", fr: "Le plus tard", de: "Abflug spät" } as Text,
  },
  {
    id: "price",
    label: { en: "Cheapest", fr: "Le moins cher", de: "Günstigste" } as Text,
    short: { en: "Cheapest", fr: "Moins cher", de: "Günstigste" } as Text,
  },
  {
    id: "arrive",
    label: { en: "Earliest arrival", fr: "Arrivée la plus tôt", de: "Früheste Ankunft" } as Text,
    short: { en: "Arrives first", fr: "Arrive en premier", de: "Ankunft früh" } as Text,
  },
] as const;
type SortId = (typeof SORTS)[number]["id"];
const sort = ref<SortId>("depart");

const shown = computed<MeridianFlightOffer[]>(() => {
  const chosen = BLOCKS.filter((b) => times.value.includes(b.id));
  const list = chosen.length ? flights.value.filter((f) => chosen.some((b) => inBlock(f, b))) : [...flights.value];
  if (sort.value === "price") return list.sort((a, b) => a.fares[cabin.value] - b.fares[cabin.value]);
  if (sort.value === "depart-late") return list.reverse();
  return list;
});
const cheapestId = computed(() => {
  const list = flights.value;
  if (list.length < 2) return "";
  return [...list].sort((a, b) => a.fares[cabin.value] - b.fares[cabin.value])[0].id;
});

// ---- The row of days: nine days around the one searched for, each with its lowest fare.
const firstDay = computed(() => (isReturn.value ? props.data.search.departDate : TODAY));
const days = computed(() => {
  const start = Math.max(dayIndex(firstDay.value), dayIndex(date.value) - 3);
  return Array.from({ length: 9 }, (_, i) => {
    const label = addDays(date.value, start + i - dayIndex(date.value));
    return {
      label,
      weekday: weekday(label, lang.value),
      number: label.split(" ")[1].replace(/^0/, ""),
      fare: lowestFareOn(origin.value, destination.value, label, cabin.value),
    };
  });
});

const daysEl = ref<HTMLElement | null>(null);
function showChosenDay() {
  const row = daysEl.value;
  const on = row?.querySelector<HTMLElement>(".mv-on");
  if (row && on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
}
onMounted(showChosenDay);

function setDay(label: string) {
  times.value = [];
  studio.editPreviewData((cur) => {
    if (isReturn.value) {
      cur.search.returnDate = label;
      return;
    }
    // Moving the day out keeps the trip the same length, so the day back never ends up before it.
    const nights = nightsBetween(cur.search.departDate, cur.search.returnDate);
    cur.search.departDate = label;
    cur.search.returnDate = addDays(label, nights);
  });
  void nextTick(showChosenDay);
}

const cabins: readonly { id: CabinClass; label: string }[] = [
  { id: "economy", label: "Economy" },
  { id: "premium", label: "Premium" },
  { id: "business", label: "Business" },
];
const cabinLabel = computed(() => cabins.find((c) => c.id === cabin.value)?.label ?? "Economy");
function chooseCabin(c: CabinClass) {
  meridianSession.selectedCabin = c;
  sheet.value = "none";
}

// ---- Sheets: order, time of day, cabin, and the fares of the flight that was tapped.
const sheet = ref<"none" | "sort" | "times" | "cabin" | "fare" | "edit">("none");
const picked = ref<MeridianFlightOffer | null>(null);
const fares = computed(() => (picked.value ? fareOptions(picked.value, cabin.value) : []));

function openFlight(flight: MeridianFlightOffer) {
  picked.value = flight;
  sheet.value = "fare";
}

/** What a fare gives, as lines that can be compared down the list: yes, at a price, or no. */
function fareLines(f: FareOption) {
  return [
    { icon: "cabin-bag", state: "yes", text: t(words.cabinBag) },
    { icon: "bag", state: f.bags ? "yes" : "no", text: f.bags ? t(words.checkedBags(f.bags, f.bagKg)) : t(words.noCheckedBag) },
    { icon: "seat", state: f.seatIncluded ? "yes" : "no", text: t(f.seatNote) },
    { icon: "change", state: f.changeNote.en === "Free changes" ? "yes" : "fee", text: t(f.changeNote) },
    { icon: "refund", state: f.refundNote.en === "No refund" ? "no" : f.refundNote.en === "Full refund" ? "yes" : "fee", text: t(f.refundNote) },
  ] as const;
}

function select(chosen: FareOption) {
  const flight = picked.value;
  if (!flight) return;
  const trip = meridianSession.trip;
  trip[props.leg] = { flight, fare: chosen, cabin: cabin.value };
  trip.seats[props.leg] = trip.seats[props.leg].map(() => "");
  if (!isReturn.value) trip.ret = null;
  sheet.value = "none";
  emit("action", { id: "select-flight", payload: { leg: props.leg } });
}

// ---- Changing the search, here: the form opens in a sheet over the results and the results
// change in place (owner, 2026-12-10: going back to Home to change a search is a bad experience).
// The form works on a copy, so the results stay as they were until Search is tapped.
const searchLine = computed(
  () => `${daySpan(props.data.search.departDate, roundTrip.value ? props.data.search.returnDate : undefined, lang.value)} · ${people.value}`,
);
const draft = ref<MeridianSearchState | null>(null);
const draftSheet = ref<MeridianData["interactions"]["activeSheet"]>("none");
function openEdit() {
  draft.value = { ...props.data.search, cabin: cabin.value };
  draftSheet.value = "none";
  sheet.value = "edit";
}
function editDraft(change: (search: MeridianSearchState) => void) {
  if (draft.value) change(draft.value);
}
function runSearch() {
  const next = draft.value;
  if (!next) return;
  meridianSession.selectedCabin = next.cabin;
  studio.editPreviewData((cur) => {
    Object.assign(cur.search, next);
  });
  sheet.value = "none";
  times.value = [];
  // A new search starts again from the flight out.
  if (isReturn.value) studio.returnToRoute("flight-results");
  else void nextTick(showChosenDay);
}

/** On the way back the price that matters is the whole trip: the flight out plus this one. */
const tripFrom = (f: MeridianFlightOffer) => (outbound.value ? outbound.value.fare.price + f.fares[cabin.value] : 0);
</script>

<template>
  <div class="mv-results">
    <!-- The top bar is the search: where to, when, who, and one button to change it -->
    <div class="mv-bar">
      <!-- The search is one pill (owner, 2026-12-10, picked from sixteen designs compared live): the
           trip centred on the screen, a pencil in a white circle at the pill's end. The whole pill
           changes the search, in a sheet over this page. -->
      <header class="mv-qbar">
        <button type="button" class="mv-qbar-back" :aria-label="t(words.back)" @click="goBack">
          <MeridianIcon role="nav-back" :size="20" :stroke-width="2.1" />
        </button>
        <button type="button" class="mv-pill" :aria-label="t(words.changeSearch)" @click="openEdit">
          <span class="mv-pill-copy">
            <strong class="mv-route">
              {{ origin }}
              <MeridianIcon v-if="roundTrip" role="round-trip" :size="18" :stroke-width="1.8" />
              <MeridianIcon v-else role="plane-right" :size="13" :stroke-width="2" />
              {{ destination }}
            </strong>
            <small class="mv-num">{{ searchLine }}</small>
          </span>
          <span class="mv-pill-edit">
            <MeridianIcon role="edit" :size="16" :stroke-width="1.9" />
          </span>
        </button>
      </header>
    </div>

    <div class="mv-top">
      <!-- The days around it, each with what it starts at -->
      <div ref="daysEl" class="mv-days" role="tablist" :aria-label="t(isReturn ? words.dayBack : words.dayOut)">
        <button
          v-for="d in days"
          :key="d.label"
          type="button"
          role="tab"
          :class="{ 'mv-on': d.label === date }"
          :aria-selected="d.label === date"
          @click="setDay(d.label)"
        >
          <small>{{ d.weekday }} {{ d.number }}</small>
          <strong class="mv-num">{{ money(d.fare) }}</strong>
        </button>
      </div>
    </div>

    <!-- One row of chips; each opens its own sheet -->
    <div class="mv-chips">
      <button type="button" class="mv-chip" @click="sheet = 'sort'">
        <MeridianIcon role="swap" :size="14" />
        {{ t(SORTS.find((s) => s.id === sort)!.short) }}
      </button>
      <button type="button" class="mv-chip" :class="{ 'mv-chip--on': times.length }" @click="sheet = 'times'">
        <MeridianIcon role="clock" :size="14" />
        {{ times.length ? blocks.filter((b) => times.includes(b.id)).map((b) => t(b.label)).join(", ") : t(words.anyTime) }}
      </button>
      <button type="button" class="mv-chip" @click="sheet = 'cabin'">
        <MeridianIcon role="seat" :size="14" />
        {{ cabinLabel }}
      </button>
    </div>

    <div class="mv-body">
      <!-- The flight out, once chosen, stays above the list of flights back -->
      <div v-if="isReturn && outbound" class="mv-chosen mv-num">
        <span class="mv-chosen-copy">
          <small>{{ t(words.chosen(shortDay(outbound.flight.dateLabel, lang), outbound.fare.name)) }}</small>
          <strong>
            {{ outbound.flight.departTime }} – {{ outbound.flight.arriveTime }} · {{ outbound.flight.flightNumber }} ·
            {{ money(outbound.fare.price) }}
          </strong>
        </span>
        <button type="button" class="mvb-link" @click="goBack">{{ t(words.change) }}</button>
      </div>

<div class="mv-head">
        <h2>{{ t(isReturn ? words.flightBack : roundTrip ? words.flightOut : words.flights) }}</h2>
        <p class="mv-num">
          {{ t(words.summary(shown.length, shortDay(date, lang))) }}
        </p>
      </div>

      <!-- A flight, in the order people read one: what it costs, when it flies, then the rest in grey -->
      <button v-for="flight in shown" :key="flight.id" type="button" class="mv-flight" @click="openFlight(flight)">
        <span class="mv-flight-row mv-num">
          <MeridianLogo class="mv-mark" :size="15" />
          <span class="mv-when">
            <strong>{{ flight.departTime }} – {{ flight.arriveTime }}<sup v-if="flight.nextDay">+1</sup></strong>
            <small>{{ place(flight.originCity) }} ({{ flight.origin }}) – {{ place(flight.destinationCity) }} ({{ flight.destination }})</small>
            <small><b>{{ flightTime(flight.duration) }}</b> · <em>{{ t(words.nonStop) }}</em></small>
            <small>{{ flight.flightNumber }} · {{ flight.aircraft }}</small>
          </span>
          <!-- A tag sits over the price it explains, so it takes no row of its own -->
          <span class="mv-price">
            <i v-if="flight.id === cheapestId" class="mv-tag mv-tag--good">{{ t(words.lowestFare) }}</i>
            <i v-else-if="flight.seatsLeft <= 4" class="mv-tag mv-tag--warn">
              {{ t(words.seatsLeft(flight.seatsLeft)) }}
            </i>
            <strong>{{ money(flight.fares[cabin]) }}</strong>
            <small>{{ isReturn && outbound ? t(words.trip(money(tripFrom(flight)))) : t(words.perAdult) }}</small>
          </span>
        </span>
      </button>

      <div v-if="!shown.length" class="mv-none">
        <strong>{{ t(words.noneTitle) }}</strong>
        <p>{{ t(words.noneBody(flights.length, shortDay(date, lang))) }}</p>
        <MeridianButton variant="outline" @click="times = []">{{ t(words.showAll) }}</MeridianButton>
      </div>
    </div>

    <!-- Order -->
    <MeridianSheet :open="sheet === 'sort'" :title="t(words.sortBy)" @close="sheet = 'none'">
      <div class="mv-list">
        <button v-for="s in SORTS" :key="s.id" type="button" class="mv-row" @click="((sort = s.id), (sheet = 'none'))">
          <span>{{ t(s.label) }}</span>
          <MeridianIcon v-if="sort === s.id" role="check" :size="18" />
        </button>
      </div>
    </MeridianSheet>

    <!-- Time of day -->
    <MeridianSheet :open="sheet === 'times'" :title="t(words.departs(cityOf(origin)))" @close="sheet = 'none'">
      <div class="mv-list">
        <button
          v-for="b in blocks"
          :key="b.id"
          type="button"
          class="mv-row"
          role="checkbox"
          :aria-checked="times.includes(b.id)"
          :disabled="!b.count"
          @click="toggleTime(b.id)"
        >
          <span class="mv-row-copy mv-num">
            <strong>{{ t(b.label) }} <em>{{ b.range }}</em></strong>
            <small v-if="b.count">{{ t(words.fromPrice(b.count, money(b.fare))) }}</small>
            <small v-else>{{ t(words.noFlights) }}</small>
          </span>
          <i class="mv-box" :class="{ 'mv-on': times.includes(b.id) }">
            <MeridianIcon v-if="times.includes(b.id)" role="check" :size="13" :stroke-width="2.8" />
          </i>
        </button>
        <div class="mv-sheet-bar">
          <MeridianButton variant="outline" @click="times = []">{{ t(words.reset) }}</MeridianButton>
          <MeridianButton variant="primary" @click="sheet = 'none'">
            {{ t(words.show(shown.length)) }}
          </MeridianButton>
        </div>
      </div>
    </MeridianSheet>

    <!-- Cabin -->
    <MeridianSheet :open="sheet === 'cabin'" :title="t(words.cabin)" @close="sheet = 'none'">
      <div class="mv-list">
        <button v-for="c in cabins" :key="c.id" type="button" class="mv-row" @click="chooseCabin(c.id)">
          <span class="mv-row-copy mv-num">
            <strong>{{ c.label }}</strong>
            <small>{{ t(words.from(money(lowestFareOn(origin, destination, date, c.id)))) }}</small>
          </span>
          <MeridianIcon v-if="cabin === c.id" role="check" :size="18" />
        </button>
      </div>
    </MeridianSheet>

    <!-- The fares of the flight that was tapped: the same seat, sold with more or less freedom -->
    <MeridianSheet :open="sheet === 'edit'" :title="t(words.editSearch)" @close="sheet = 'none'">
      <SearchForm
        v-if="draft"
        :search="draft"
        :airports="data.airports"
        :sheet="draftSheet"
        :edit="editDraft"
        flat
        @sheet="draftSheet = $event"
        @submit="runSearch"
      />
    </MeridianSheet>

    <MeridianSheet :open="sheet === 'fare'" :title="t(words.chooseFare)" :detents="['large']" @close="sheet = 'none'">
      <div v-if="picked" class="mv-fare-sheet">
        <p class="mv-fare-flight mv-num">
          <strong>{{ picked.departTime }} – {{ picked.arriveTime }}</strong>
          {{ t(words.route(picked.origin, picked.destination)) }} · {{ shortDay(picked.dateLabel, lang) }} · {{ picked.flightNumber }}
        </p>
        <!-- The cabin is chosen here too, so Business is one tap from any flight (owner, 2026-12-09) -->
        <div class="mv-cabins" role="tablist" :aria-label="t(words.cabin)">
          <button
            v-for="c in cabins"
            :key="c.id"
            type="button"
            role="tab"
            :aria-selected="cabin === c.id"
            :class="{ 'mv-on': cabin === c.id }"
            @click="meridianSession.selectedCabin = c.id"
          >
            <strong>{{ c.label }}</strong>
            <small class="mv-num">{{ t(words.from(money(picked.fares[c.id]))) }}</small>
          </button>
        </div>
        <!-- What the cabin gives is the same for each of its fares, so it is said once -->
        <div v-if="CABIN_GIVES[cabin].length" class="mv-cabin-gives">
          <p>{{ t(words.withEvery(cabinLabel)) }}</p>
          <span v-for="g in CABIN_GIVES[cabin]" :key="g.icon" class="mv-fare-line">
            <MeridianIcon :role="g.icon" :size="18" :stroke-width="1.7" />
            {{ t(g.text) }}
          </span>
        </div>
        <!-- One card per fare: what it costs first, what it is, what it gives, and its own Select -->
        <article v-for="f in fares" :key="f.id" class="mv-fare">
          <p class="mv-fare-price mv-num">
            <strong>{{ money(f.price) }}</strong>
            <small>{{ t(words.perAdultTaxes) }}</small>
          </p>
          <!-- Each fare has its own tone, rising with what it includes: sky, navy, champagne -->
          <h3>
            {{ cabinLabel }}
            <span class="mv-tier" :class="`mv-tier--${f.id}`">{{ f.name }}</span>
          </h3>
          <span v-for="line in fareLines(f)" :key="line.text" class="mv-fare-line" :class="`mv-is-${line.state}`">
            <MeridianIcon :role="line.icon" :size="18" :stroke-width="1.7" />
            {{ line.text }}
            <MeridianIcon v-if="line.state !== 'fee'" class="mv-mark-end" :role="line.state === 'yes' ? 'check' : 'nav-close'" :size="14" :stroke-width="2.4" />
          </span>
          <MeridianButton variant="primary" block @click="select(f)">{{ t(words.select(f.name)) }}</MeridianButton>
        </article>
      </div>
    </MeridianSheet>
  </div>
</template>

<style scoped>
.mv-results {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  background: var(--app-color-surface);
}

.mv-top {
  display: grid;
}
/* The page draws its own top bar (the app's bar, with the search in it), pinned under the status area. */
.mv-bar {
  position: sticky;
  top: calc(var(--app-safe-top) * -1);
  z-index: 6;
  margin-top: calc(var(--app-safe-top) * -1);
  padding-top: var(--app-safe-top);
  background: var(--app-header-fill, var(--app-color-surface));
}
.mv-qbar {
  display: flex;
  align-items: center;
  gap: var(--app-space-4);
  padding: var(--app-space-8) var(--app-screen-margin) var(--app-space-12) var(--app-space-8);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.mv-qbar-back {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-sm);
  height: var(--app-size-control-sm);
  border: 0;
  background: transparent;
  color: var(--app-color-text);
}
/* The search as one filled pill, the trip centred, the pencil in a white circle at the end. An empty first
   column as wide as the circle keeps the trip in the true middle. */
.mv-pill {
  flex: 1;
  display: grid;
  grid-template-columns: 42px 1fr 42px;
  align-items: center;
  gap: var(--app-space-8);
  min-width: 0;
  padding: 5px;
  border: 0;
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text);
}
.mv-pill:active {
  background: var(--app-color-border-subtle);
}
.mv-pill-copy {
  grid-column: 2;
  /* Centred on the screen, not the pill: the pill starts after Back, so move the trip left by half
     the difference between its left and right insets (owner, 2026-12-10). */
  translate: calc((var(--app-screen-margin) - var(--app-space-8) - var(--app-size-control-sm) - var(--app-space-4)) / 2);
  display: grid;
  justify-items: center;
  min-width: 0;
}
.mv-pill-copy strong {
  font: var(--app-font-label);
  font-size: 17px;
  letter-spacing: 0.01em;
}
.mv-pill-copy small {
  max-width: 100%;
  overflow: hidden;
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.mv-pill-edit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-floating);
}
.mv-route {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
}
/* Flight out / Flight back: plain words with an underline, as in Trips */
.mv-days {
  display: flex;
  gap: var(--app-space-8);
  padding: 0 var(--app-screen-margin);
  overflow-x: auto;
  scrollbar-width: none;
}
.mv-days::-webkit-scrollbar {
  display: none;
}
/* Days are plain words; the chosen one is ink with a line under it, the way a selected tab reads
   everywhere else in the app. No filled blocks: the price of the flight is the loudest thing here. */
.mv-days {
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.mv-days button {
  flex: none;
  display: grid;
  justify-items: center;
  gap: 1px;
  min-width: 72px;
  margin-bottom: -1px;
  padding: var(--app-space-8);
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--app-color-text-secondary);
}
.mv-days small {
  font: var(--app-font-caption);
}
.mv-days strong {
  font: var(--app-font-body);
}
.mv-days button.mv-on {
  border-bottom-color: var(--app-color-border-selected);
  color: var(--app-color-text);
}
.mv-days button.mv-on strong {
  font-weight: 600;
}

/* ---- Chips: pinned under the header, so order and filters are always one tap away */
.mv-chips {
  position: sticky;
  top: var(--app-nav-height);
  z-index: 5;
  display: flex;
  gap: var(--app-space-8);
  padding: var(--app-space-12) var(--app-screen-margin);
  overflow-x: auto;
  scrollbar-width: none;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: var(--app-color-surface);
}
.mv-chip {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-8);
  padding: var(--app-space-8) var(--app-space-12);
  border: 1px solid var(--app-color-border-strong);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  font: var(--app-font-subhead);
  font-weight: 500;
  color: var(--app-color-text);
}
/* A filter that is set takes the select colour, like every other choice in the flow. */
.mv-chip--on {
  border-color: var(--app-color-border-highlight);
  background: var(--app-color-background-highlight);
  box-shadow: inset 0 0 0 1px var(--app-color-border-highlight);
}

.mv-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--app-space-12);
  padding: var(--app-space-12) var(--app-screen-margin) var(--app-space-32);
}
.mv-chosen {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-12);
  padding: var(--app-space-12) var(--app-space-16);
  border-radius: var(--app-radius-md);
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text);
}
.mv-chosen-copy {
  display: grid;
  gap: 1px;
  min-width: 0;
}
.mv-chosen small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-chosen strong {
  font: var(--app-font-subhead);
  font-weight: 600;
}
.mv-head {
  display: grid;
  gap: var(--app-space-2);
  padding: var(--app-space-8) var(--app-space-4) 0;
}
.mv-head h2 {
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
}
.mv-head p {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}

/* ---- A flight */
.mv-flight {
  display: grid;
  gap: var(--app-space-12);
  padding: var(--app-space-16);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
  text-align: left;
  color: var(--app-color-text);
}
.mv-flight:active {
  background: var(--app-color-surface);
}
.mv-tag {
  padding: var(--app-space-2) var(--app-space-8);
  border-radius: var(--app-radius-xs);
  font: var(--app-font-caption-small);
  font-style: normal;
  font-weight: 600;
}
/* Worth noticing sits on champagne; nearly gone is a muted terracotta, so the two never look alike. */
.mv-tag--good {
  background: var(--app-color-background-highlight);
  color: var(--app-color-text-highlight);
}
.mv-tag--warn {
  background: var(--app-color-background-scarce-subtle);
  color: var(--app-color-text-scarce);
}
.mv-none {
  display: grid;
  justify-items: center;
  gap: var(--app-space-8);
  padding: var(--app-space-32) var(--app-space-16);
  text-align: center;
}
.mv-none strong {
  font: var(--app-font-title-3);
}
.mv-none p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}

/* ---- Sheets */
.mv-list {
  display: grid;
  padding: 0 0 var(--app-space-16);
}
.mv-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-12);
  min-height: var(--app-size-control-lg);
  padding: var(--app-space-12) 0;
  border: 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: transparent;
  text-align: left;
  font: var(--app-font-body);
  color: var(--app-color-text);
}
.mv-row:disabled {
  color: var(--app-color-text-tertiary);
}
.mv-row-copy {
  display: grid;
  gap: 1px;
}
.mv-row-copy strong {
  font: var(--app-font-body);
  font-weight: 500;
}
.mv-row-copy em {
  margin-left: var(--app-space-8);
  font: var(--app-font-caption);
  font-style: normal;
  color: var(--app-color-text-secondary);
}
.mv-row-copy small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-box {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-space-20);
  height: var(--app-space-20);
  border: 1.5px solid var(--app-color-border-strong);
  border-radius: var(--app-radius-xs);
  color: var(--app-color-text-inverse);
}
.mv-box.mv-on {
  border-color: var(--app-color-border-selected);
  background: var(--app-color-background-selected);
}
.mv-sheet-bar {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--app-space-12);
  padding-top: var(--app-space-16);
}
.mv-sheet-bar--price {
  align-items: center;
  grid-template-columns: minmax(0, 1fr) auto;
}
.mv-sheet-bar--price span {
  display: grid;
}
.mv-sheet-bar--price small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-sheet-bar--price strong {
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
}

.mv-fare-sheet {
  display: grid;
  gap: var(--app-space-12);
  padding: 0 0 var(--app-space-16);
}
.mv-fare-flight {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-fare-flight strong {
  display: block;
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
/* The cabins: the same pill as the flights on the seat page, champagne when chosen. */
.mv-cabins {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: var(--app-space-8);
}
.mv-cabins button {
  display: grid;
  min-width: 0;
  padding: var(--app-space-8) var(--app-space-16);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  text-align: left;
  color: var(--app-color-text);
}
.mv-cabins strong {
  font: var(--app-font-subhead);
  font-weight: 600;
}
.mv-cabins small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
  white-space: nowrap;
}
.mv-cabins button.mv-on {
  border-color: var(--app-color-border-highlight);
  background: var(--app-color-background-highlight);
  box-shadow: inset 0 0 0 1px var(--app-color-border-highlight);
}
.mv-cabin-gives {
  display: grid;
  padding: 0 var(--app-space-4);
}
.mv-cabin-gives p {
  padding-bottom: var(--app-space-4);
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-fare {
  display: grid;
  gap: var(--app-space-4);
  padding: var(--app-space-16);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
  color: var(--app-color-text);
}
.mv-fare-price {
  display: flex;
  align-items: baseline;
  gap: var(--app-space-8);
}
.mv-fare-price strong {
  font: var(--app-font-price-lg);
  letter-spacing: var(--app-tracking-price-lg);
}
.mv-fare-price small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-tier {
  display: inline-block;
  margin-left: var(--app-space-4);
  padding: var(--app-space-2) var(--app-space-8);
  border: 1px solid transparent;
  border-radius: var(--app-radius-xs);
  font: var(--app-font-caption);
  font-weight: 600;
  vertical-align: 1px;
}
.mv-tier--light {
  border-color: var(--app-color-border);
  background: var(--app-color-background-accent-subtle);
  color: var(--app-color-text-secondary);
}
.mv-tier--classic {
  background: var(--app-color-background-selected);
  color: var(--app-color-text-inverse);
}
.mv-tier--flex {
  border-color: var(--app-color-border-highlight);
  background: var(--app-color-background-highlight);
  color: var(--app-color-text-highlight);
}
.mv-fare h3 {
  padding-bottom: var(--app-space-4);
  font: var(--app-font-body-strong);
}
.mv-fare > :last-child {
  margin-top: var(--app-space-12);
}

/* Price leads the card by its size and its light figures, the times second; everything else is small and grey. */
.mv-flight-row {
  display: flex;
  align-items: flex-start;
  gap: var(--app-space-12);
  text-align: left;
}
/* The airline's mark carries the midnight. */
.mv-mark {
  flex: none;
  margin-top: 3px;
  color: var(--app-color-text-selected);
}
.mv-when {
  flex: 1;
  display: grid;
  gap: 2px;
  min-width: 0;
}
.mv-when strong {
  font: var(--app-font-title-3);
}
.mv-when sup {
  font: var(--app-font-caption-small);
}
.mv-when small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-when small b {
  font-weight: 600;
  color: var(--app-color-text);
}
.mv-when small em {
  font-style: normal;
  font-weight: 600;
  color: var(--app-color-text);
}
.mv-price {
  flex: none;
  display: grid;
  justify-items: end;
  gap: 2px;
}
.mv-price .mv-tag {
  margin-bottom: var(--app-space-2);
}
.mv-price strong {
  font: var(--app-font-price);
  letter-spacing: var(--app-tracking-price);
}
.mv-price small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}

/* What a fare gives: one icon per thing; a midnight tick at the right when it is included, the whole line grey when it is not. */
.mv-fare-line {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  padding: var(--app-space-4) 0;
  font: var(--app-font-subhead);
}
.mv-fare-line .mv-mark-end {
  margin-left: auto;
}
.mv-is-yes .mv-mark-end {
  color: var(--app-color-text-selected);
}
.mv-is-no {
  color: var(--app-color-text-tertiary);
}
</style>
