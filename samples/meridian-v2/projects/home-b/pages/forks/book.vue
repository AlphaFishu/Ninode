<!-- Forked from samples/meridian-v2/app/pages/BookPage.vue (Master 1.0.0). Replaces route "book" only while project "home-b" is active. Import Master models; never copy them. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { useStudioContext } from "../../../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../../../src/platform/app/types";
import type { MeridianData } from "../../../../app/data/types";
import { meridianSession } from "../../../../app/data/session";
import { cityPhoto, meridianPhotos } from "../../../../app/data/photos";
import { CITY_GUIDES, GOOD_TO_KNOW, type DiscoverStory } from "../../../../app/data/discover";
import { TODAY, dayText, lowestFareOn } from "../../../../app/data/schedule";
import { useText, type Words } from "../../../../app/i18n";
import {
  MeridianButton,
  MeridianIcon,
  MeridianSectionSlot,
  MeridianSheet,
  MeridianLogo,
} from "../../../../design-system/components";
import SearchForm from "../../../../app/pages/parts/SearchForm.vue";

/**
 * Home. Function first: a short photograph on top, then the whole booking form in view
 * (owner, 2026-12-08: "advertisement is overwhelming than functional ui"). With a flight on the
 * day of travel the photograph carries that flight and its next step; with nothing booked the
 * form moves up over the photograph.
 */
defineOptions({ name: "MeridianBookPage" });

const props = defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<MeridianData>();
const { t, lang, money, count, place } = useText();
const words = {
  greeting: (name: string) => ({
    en: `Good morning, ${name}`,
    fr: `Bonjour, ${name}`,
    de: `Guten Morgen, ${name}`,
  }),
  whereTo: { en: "Where to", fr: "Où", de: "Wohin" },
  next: { en: "next?", fr: "ensuite ?", de: "als Nächstes?" },
  routeLead: (city: string) => ({ en: `${city} to`, fr: `De ${city} à`, de: `Von ${city} nach` }),
  route: (a: string, b: string) => ({ en: `${a} to ${b}`, fr: `${a} – ${b}`, de: `${a} – ${b}` }),
  departs: { en: "Departs", fr: "Départ", de: "Abflug" },
  terminal: { en: "Terminal", fr: "Terminal", de: "Terminal" },
  seat: { en: "Seat", fr: "Siège", de: "Sitzplatz" },
  lands: { en: "Lands", fr: "Arrivée", de: "Ankunft" },
  bags: { en: "Bags", fr: "Bagages", de: "Gepäck" },
  belt: (n: string) => ({ en: `Belt ${n}`, fr: `Tapis ${n}`, de: `Gepäckband ${n}` }),
  cabin: { en: "Cabin", fr: "En cabine", de: "Handgepäck" },
  boards: { en: "Boards", fr: "Embarquement", de: "Boarding" },
  gate: { en: "Gate", fr: "Porte", de: "Gate" },
  checkIn: { en: "Check in", fr: "S’enregistrer", de: "Einchecken" },
  flightDetails: { en: "Flight details", fr: "Détails du vol", de: "Flugdetails" },
  boardingPass: { en: "Boarding pass", fr: "Carte d’embarquement", de: "Bordkarte" },
  statusCheckInOpen: { en: "Check-in open", fr: "Enregistrement ouvert", de: "Check-in offen" },
  statusBoarding: { en: "Boarding now", fr: "Embarquement en cours", de: "Boarding läuft" },
  statusOnBoard: { en: "On board", fr: "À bord", de: "An Bord" },
  statusCheckedIn: { en: "Checked in", fr: "Enregistré", de: "Eingecheckt" },
  bagTitle: { en: "Checking a bag?", fr: "Un bagage à enregistrer ?", de: "Gepäck aufzugeben?" },
  bagText: {
    en: "Scan the bag-drop kiosk to tag it",
    fr: "Scannez la borne de dépôt bagages pour l’étiqueter",
    de: "Scannen Sie den Gepäckautomaten, um es zu etikettieren",
  },
  bookAnother: { en: "Book another flight", fr: "Réserver un autre vol", de: "Weiteren Flug buchen" },
  recent: { en: "Recent searches", fr: "Recherches récentes", de: "Letzte Suchen" },
  oneAdult: { en: "1 adult", fr: "1 adulte", de: "1 Erwachsener" },
  nextTrip: { en: "Your next trip", fr: "Votre prochain voyage", de: "Ihre nächste Reise" },
  miles: (n: string) => ({ en: `${n} miles`, fr: `${n} miles`, de: `${n} Meilen` }),
  topTier: { en: "Top tier", fr: "Niveau maximal", de: "Höchste Stufe" },
  milesTo: (n: string, tier: string) => ({
    en: `${n} miles to ${tier}`,
    fr: `Plus que ${n} miles pour atteindre ${tier}`,
    de: `Noch ${n} Meilen bis ${tier}`,
  }),
  discover: { en: "Discover", fr: "Découvrir", de: "Entdecken" },
  directFrom: (city: string) => ({ en: `Direct from ${city}`, fr: `Vols directs depuis ${city}`, de: `Direktflüge ab ${city}` }),
  noFares: { en: "No seasonal fares available", fr: "Aucun tarif saisonnier disponible", de: "Keine Saisontarife verfügbar" },
  noFaresHint: {
    en: "Search any route above to check live schedules.",
    fr: "Recherchez un trajet ci-dessus pour consulter les horaires en direct.",
    de: "Suchen Sie oben eine Strecke, um die aktuellen Flugzeiten zu sehen.",
  },
  from: (price: string) => ({ en: `from ${price}`, fr: `dès ${price}`, de: `ab ${price}` }),
  cityGuides: { en: "City guides", fr: "Guides de villes", de: "Stadtführer" },
  goodToKnow: { en: "Good to know", fr: "Bon à savoir", de: "Gut zu wissen" },
  youFly: { en: "You fly", fr: "Vous partez", de: "Sie fliegen" },
  today: { en: "today", fr: "aujourd’hui", de: "heute" },
  todaysFlight: { en: "Today's flight", fr: "Vol du jour", de: "Flug von heute" },
  flightsToday: (n: number) => ({ en: `${n} flights today`, fr: `${n} vols aujourd’hui`, de: `${n} Flüge heute` }),
  change: (time: string) => ({ en: `${time} change`, fr: `${time} de correspondance`, de: `${time} Umsteigezeit` }),
  seatNo: (n: string) => ({ en: `Seat ${n}`, fr: `Siège ${n}`, de: `Sitzplatz ${n}` }),
  checkInBoth: { en: "Check in for both flights", fr: "S’enregistrer pour les deux vols", de: "Für beide Flüge einchecken" },
} satisfies Words;


const originAirport = computed(
  () => props.data.airports.find((a) => a.code === props.data.search.origin) ?? props.data.airports[0],
);
/** Empty until chosen: a new traveller has not said where to yet. */
const destAirport = computed(() => props.data.airports.find((a) => a.code === props.data.search.destination));
const hasDates = computed(
  () => Boolean(props.data.search.departDate) && (!roundTrip.value || Boolean(props.data.search.returnDate)),
);

const firstName = computed(() => props.data.traveler.name.split(" ")[0]);
// Home B sits on a night photograph: the status bar's text turns white over it.
studio.setPageChrome({ light: true });
onBeforeUnmount(() => studio.setPageChrome(null));

/**
 * Home has two states, switched in the studio's journey conditions without touching the data:
 * "Boarding" (the day of travel: today's flight leads) and "Non-boarding" (any other day:
 * booking leads). Boarding shows only when a flight is really booked for today.
 */
const nonBoarding = computed(() => studio.sceneJourney.value === "non-boarding");

/** The flight that needs the traveller today: check in, or show the pass. */
const activeFlight = computed(() =>
  nonBoarding.value
    ? undefined
    : props.data.bookings.find(
        (b) =>
          b.status === "checkin-open" ||
          b.status === "checked-in" ||
          b.status === "boarding" ||
          b.status === "boarded",
      ),
);
/**
 * Today's flights on the active flight's booking, in order: one, or a connection (owner,
 * 2026-12-10: "concurrent flights"). With two, the card shows the whole day: both legs on one
 * route line, the time to change planes, and a line per flight.
 */
const todayLegs = computed(() => {
  const first = activeFlight.value;
  if (!first) return [];
  return props.data.bookings.filter(
    (b) => b.pnr === first.pnr && b.dateLabel.startsWith("Today") && b.status !== "completed",
  );
});
const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
/** Time between landing and the next take-off, both at the connecting airport. */
const connection = computed(() => {
  const [a, b] = todayLegs.value;
  if (!a || !b) return "";
  const gap = minutes(b.departTime) - minutes(a.arriveTime);
  return gap > 0 ? `${Math.floor(gap / 60)}h ${String(gap % 60).padStart(2, "0")}m` : "";
});

/** The next flight that is not today's. */
const laterFlight = computed(() =>
  props.data.bookings.find((b) => b.status === "confirmed"),
);

/**
 * On the day of travel Home says only what this stage of the day needs: three facts and, when
 * there is something to do, the one button that does it. Nothing ticked off, nothing decorative
 * (owner, 2026-12-09: "it not necessary, many are fluff").
 */
const flightFacts = computed(() => {
  const b = activeFlight.value;
  if (!b) return [];
  if (b.status === "checkin-open") {
    return [
      { label: t(words.departs), value: b.departTime },
      { label: t(words.terminal), value: b.originTerminal },
      { label: t(words.seat), value: b.seat },
    ];
  }
  if (b.status === "boarded") {
    return [
      { label: t(words.lands), value: b.arriveTime },
      { label: t(words.terminal), value: b.destinationTerminal },
      { label: t(words.bags), value: b.baggageTag ? t(words.belt(String(b.baggageTag.belt))) : t(words.cabin) },
    ];
  }
  return [
    { label: t(words.boards), value: b.boardingTime },
    { label: t(words.gate), value: b.gate },
    { label: t(words.seat), value: b.seat },
  ];
});
const flightAction = computed(() => {
  const b = activeFlight.value;
  if (!b) return "";
  if (b.status === "checkin-open") return t(todayLegs.value.length > 1 ? words.checkInBoth : words.checkIn);
  // Once on board the pass has done its job; the flight itself is what is left to look at.
  return t(b.status === "boarded" ? words.flightDetails : words.boardingPass);
});
/** After check-in, a bag still has to be handed over; that is the only step Home needs to say. */
const bagToDrop = computed(() => {
  const b = activeFlight.value;
  return Boolean(b && b.status === "checked-in" && !b.baggageTag);
});

const recentSearches = [
  { origin: "ZRH", destination: "CDG", from: "Zurich", to: "Paris", depart: "May 22", ret: "May 25" },
  { origin: "ZRH", destination: "JFK", from: "Zurich", to: "New York", depart: "May 28", ret: "Jun 04" },
  { origin: "ZRH", destination: "MXP", from: "Zurich", to: "Milan", depart: "Jun 06", ret: "Jun 09" },
] as const;

/** How far to the next tier, for the membership strip. */
const tierProgress = computed(() => {
  const miles = props.data.traveler.miles;
  const next = [
    { name: "Gold", at: 35000, from: 0 },
    { name: "Platinum", at: 75000, from: 35000 },
  ].find((tier) => miles < tier.at);
  if (!next) return { percent: 100, label: t(words.topTier) };
  return {
    percent: Math.max(4, Math.min(100, Math.round(((miles - next.from) / (next.at - next.from)) * 100))),
    label: t(words.milesTo(count(next.at - miles), next.name)),
  };
});

const activeStatus = computed(() => {
  const b = activeFlight.value;
  if (!b) return "";
  if (b.status === "checkin-open") return t(words.statusCheckInOpen);
  if (b.status === "boarding") return t(words.statusBoarding);
  if (b.status === "boarded") return t(words.statusOnBoard);
  return t(words.statusCheckedIn);
});

const featuredRoutes = [
  { origin: "ZRH", destination: "LHR", city: "London", duration: "1 h 50 min", fromUsd: 215 },
  { origin: "ZRH", destination: "CDG", city: "Paris", duration: "1 h 20 min", fromUsd: 195 },
  { origin: "ZRH", destination: "MXP", city: "Milan", duration: "55 min", fromUsd: 155 },
  { origin: "ZRH", destination: "AMS", city: "Amsterdam", duration: "1 h 35 min", fromUsd: 175 },
  { origin: "ZRH", destination: "JFK", city: "New York", duration: "9 h 05 min", fromUsd: 780 },
] as const;

// ---- Discover: a piece opens as a sheet to read, and ends in something to do.
const story = ref<DiscoverStory | null>(null);
const leadGuide = CITY_GUIDES[0];
const moreGuides = CITY_GUIDES.slice(1);

function storyFare(s: DiscoverStory): number {
  return s.action.kind === "flights"
    ? lowestFareOn(props.data.search.origin, s.action.destination, props.data.search.departDate || TODAY, "economy")
    : 0;
}

function actOnStory(s: DiscoverStory) {
  story.value = null;
  const action = s.action;
  if (action.kind === "flights") pickFeaturedRoute(props.data.search.origin === action.destination ? "ZRH" : props.data.search.origin, action.destination);
  else if (action.kind === "scan") emit("action", { id: "open-scan" });
  else if (action.kind === "profile") emit("action", { id: "open-profile" });
  else searchFlights();
}

const activeSheet = computed(() => props.data.interactions.activeSheet);
const roundTrip = computed(() => props.data.search.tripType === "round-trip");

/** Home's form changes the real search. */
function editSearch(change: (search: MeridianData["search"]) => void) {
  studio.editPreviewData((cur) => change(cur.search));
}

function openSheet(which: MeridianData["interactions"]["activeSheet"]) {
  studio.editPreviewData((cur) => {
    cur.interactions.activeSheet = which;
  });
}

function searchFlights() {
  // Nothing is searched with a blank: the first missing field opens for the traveller to fill.
  if (!destAirport.value) return openSheet("destination");
  if (!hasDates.value) return openSheet("dates");
  meridianSession.selectedCabin = props.data.search.cabin;
  emit("action", { id: "search-flights" });
}

function pickFeaturedRoute(origin: string, destination: string) {
  studio.editPreviewData((cur) => {
    cur.search.origin = origin;
    cur.search.destination = destination;
  });
  searchFlights();
}

function runRecent(r: (typeof recentSearches)[number]) {
  studio.editPreviewData((cur) => {
    cur.search.origin = r.origin;
    cur.search.destination = r.destination;
    cur.search.departDate = r.depart;
    cur.search.returnDate = r.ret;
  });
  searchFlights();
}

function openActiveFlight() {
  const b = activeFlight.value;
  if (!b) return;
  if (b.status === "boarded") {
    emit("action", { id: "open-flight-detail", payload: { bookingId: b.id } });
  } else if (b.status !== "checkin-open") {
    emit("action", { id: "open-boarding-pass", payload: { bookingId: b.id } });
  } else {
    emit("action", { id: "start-checkin", payload: { bookingId: b.id } });
  }
}
</script>

<template>
  <div class="mv-home mv-home--b" :class="{ 'mv-home--trip': activeFlight }">
    <!-- Home B: the greeting and the booking form lead over a night photograph, and today's
         flight is a card of its own right under the greeting. Master's Home (A) opens with the
         day photograph and the flight on it. -->
    <div
      class="mv-b-night"
      :style="{ backgroundImage: `linear-gradient(180deg, color-mix(in srgb, var(--app-color-surface-immersive) 55%, transparent) 0%, color-mix(in srgb, var(--app-color-surface-immersive) 10%, transparent) 38%, color-mix(in srgb, var(--app-color-surface-immersive) 70%, transparent) 100%), url(${meridianPhotos.jetNight})` }"
    >
      <header class="mv-b-top">
        <MeridianLogo lockup :size="13.5" />
        <p class="mv-b-hello">{{ t(words.greeting(firstName)) }}</p>
        <h1 v-if="activeFlight">{{ t(words.youFly) }} <b>{{ t(words.today) }}</b></h1>
        <h1 v-else>{{ t(words.whereTo) }} <b>{{ t(words.next) }}</b></h1>
      </header>

    </div>
    <!-- Today's flight rides up over the bottom of the photograph, leaving the aircraft in view -->
    <section v-if="activeFlight" class="mv-b-today" :aria-label="t(words.todaysFlight)">
      <p class="mv-b-status mv-num">
        {{ activeStatus }} · {{ todayLegs.length > 1 ? t(words.flightsToday(todayLegs.length)) : activeFlight.flightNumber }}
      </p>
      <!-- Two flights today: the whole day on one line, then a line per flight -->
      <template v-if="todayLegs.length > 1">
        <div class="mv-b-route mv-b-route--legs mv-num">
          <span>
            <strong>{{ todayLegs[0].origin }}</strong>
            <small>{{ todayLegs[0].departTime }}</small>
          </span>
          <i aria-hidden="true" />
          <MeridianIcon role="plane" :size="14" :stroke-width="1.6" />
          <i aria-hidden="true" />
          <span class="mv-b-route-mid">
            <strong>{{ todayLegs[1].origin }}</strong>
            <small>{{ t(words.change(connection)) }}</small>
          </span>
          <i aria-hidden="true" />
          <MeridianIcon role="plane" :size="14" :stroke-width="1.6" />
          <i aria-hidden="true" />
          <span class="mv-b-route-end">
            <strong>{{ todayLegs[todayLegs.length - 1].destination }}</strong>
            <small>{{ todayLegs[todayLegs.length - 1].arriveTime }}</small>
          </span>
        </div>
        <ol class="mv-b-legs mv-num">
          <li v-for="leg in todayLegs" :key="leg.id">
            <strong>{{ leg.flightNumber }}</strong>
            <span>{{ leg.origin }} {{ leg.departTime }} → {{ leg.destination }} {{ leg.arriveTime }}</span>
            <small>{{ t(words.seatNo(leg.seat)) }}</small>
          </li>
        </ol>
      </template>
      <div v-else class="mv-b-route mv-num">
        <span>
          <strong>{{ activeFlight.origin }}</strong>
          <small>{{ activeFlight.departTime }} {{ place(activeFlight.originCity) }}</small>
        </span>
        <i aria-hidden="true" />
        <MeridianIcon role="plane" :size="16" :stroke-width="1.6" />
        <i aria-hidden="true" />
        <span class="mv-b-route-end">
          <strong>{{ activeFlight.destination }}</strong>
          <small>{{ place(activeFlight.destinationCity) }} {{ activeFlight.arriveTime }}</small>
        </span>
      </div>
      <dl v-if="todayLegs.length < 2" class="mv-b-facts mv-num">
        <div v-for="fact in flightFacts" :key="fact.label"><dt>{{ fact.label }}</dt><dd>{{ fact.value }}</dd></div>
      </dl>
      <MeridianButton variant="primary" block @click="openActiveFlight">{{ flightAction }}</MeridianButton>
    </section>

    <div class="mv-stack">
      <!-- After check-in a bag still has to be handed over: the one step worth a line here. -->
      <button v-if="bagToDrop" type="button" class="mv-recent-row mv-bagdrop" @click="emit('action', { id: 'open-scan' })">
        <MeridianIcon role="bag" :size="18" />
        <span class="mv-later-copy">
          <strong>{{ t(words.bagTitle) }}</strong>
          <small>{{ t(words.bagText) }}</small>
        </span>
        <MeridianIcon role="disclosure" :size="16" />
      </button>

      <h2 v-if="activeFlight" class="mv-h">{{ t(words.bookAnother) }}</h2>

      <!-- The booking form, whole and in view. -->
      <SearchForm
        :search="data.search"
        :airports="data.airports"
        :sheet="activeSheet"
        :edit="editSearch"
        @sheet="openSheet"
        @submit="searchFlights"
      />

      <!-- Searches again in one tap -->
      <!-- Recent searches: one swipe row of small cards, so they take one line of the page, not three -->
      <section class="mv-recent">
        <h2 class="mv-h">{{ t(words.recent) }}</h2>
        <div class="mv-recent-rail">
          <button
            v-for="r in recentSearches"
            :key="r.destination"
            type="button"
            class="mv-recent-card"
            @click="runRecent(r)"
          >
            <span class="mv-recent-route">
              <MeridianIcon role="clock" :size="14" />
              <strong>{{ place(r.from) }} – {{ place(r.to) }}</strong>
            </span>
            <small class="mv-num">{{ dayText(r.depart, lang) }} – {{ dayText(r.ret, lang) }} · {{ t(words.oneAdult) }}</small>
          </button>
        </div>
      </section>

      <!-- The next flight that is not today's, when there is one. -->
      <h2 v-if="laterFlight" class="mv-h">{{ t(words.nextTrip) }}</h2>
      <button
        v-if="laterFlight"
        type="button"
        class="mv-later"
        @click="emit('action', { id: 'open-flight-detail', payload: { bookingId: laterFlight.id } })"
      >
        <img :src="cityPhoto(laterFlight.destination)" alt="" loading="lazy" />
        <span class="mv-later-copy">
          <strong>{{ t(words.route(place(laterFlight.originCity), place(laterFlight.destinationCity))) }}</strong>
          <small class="mv-num">
            {{ dayText(laterFlight.dateLabel, lang) }} · {{ laterFlight.flightNumber }} · {{ laterFlight.departTime }}
          </small>
        </span>
        <MeridianIcon role="disclosure" :size="16" />
      </button>

      <!-- Membership at a glance -->
      <button type="button" class="mv-member" @click="emit('action', { id: 'open-profile' })">
        <span class="mv-member-top">
          <!-- The tier alone, then the airline's mark: "Gold" (owner, 2026-12-10). -->
          <strong class="mv-member-tier">
            {{ data.traveler.tier.replace(/^Meridian\s+/, "") }}
            <MeridianLogo lockup :size="12" />
          </strong>
          <span class="mv-num">{{ t(words.miles(count(data.traveler.miles))) }}</span>
        </span>
        <span class="mv-member-bar"><i :style="{ width: `${tierProgress.percent}%` }" /></span>
        <small class="mv-num">{{ tierProgress.label }}</small>
      </button>

      <!--
        Discover: below the tools, for someone only looking. Three kinds, each laid out its own
        way: places to fly, city guides, and good to know.
      -->
      <h2 class="mv-discover">{{ t(words.discover) }}</h2>

      <!-- Places: one tap searches that route. -->
      <section class="mv-ideas">
        <h3 class="mv-h">{{ t(words.directFrom(place(originAirport.city))) }}</h3>
        <MeridianSectionSlot
          :state="studio.sectionScenes.value['featured-routes'] ?? 'ready'"
          :empty-title="t(words.noFares)"
          :empty-message="t(words.noFaresHint)"
          @retry="studio.setSectionScene('featured-routes', 'ready')"
        >
          <div class="mv-idea-rail">
            <button
              v-for="r in featuredRoutes"
              :key="r.destination"
              type="button"
              class="mv-idea"
              @click="pickFeaturedRoute(r.origin, r.destination)"
            >
              <img :src="cityPhoto(r.destination)" alt="" loading="lazy" />
              <strong>{{ place(r.city) }}</strong>
              <small class="mv-num">{{ r.duration }} · {{ t(words.from(money(lowestFareOn(r.origin, r.destination, data.search.departDate || TODAY, "economy")))) }}</small>
            </button>
          </div>
        </MeridianSectionSlot>
      </section>


      <!-- City guides: one large, then the rest as a list. -->
      <section class="mv-guides">
        <h3 class="mv-h">{{ t(words.cityGuides) }}</h3>
        <button
          type="button"
          class="mv-guide-lead"
          @click="story = leadGuide"
        >
          <img :src="leadGuide.photo" alt="" loading="lazy" />
          <small>{{ studio.t(leadGuide.kicker) }}</small>
          <strong>{{ studio.t(leadGuide.title) }}</strong>
          <span>{{ studio.t(leadGuide.line) }}</span>
        </button>
        <button v-for="g in moreGuides" :key="g.id" type="button" class="mv-guide-row" @click="story = g">
          <img :src="g.photo" alt="" loading="lazy" />
          <span class="mv-later-copy">
            <strong>{{ studio.t(g.title) }}</strong>
            <small>{{ studio.t(g.line) }}</small>
            <small class="mv-guide-kicker">{{ studio.t(g.kicker) }}</small>
          </span>
        </button>
      </section>

      <!-- Good to know: wide pages to swipe through, the next one showing at the edge. -->
      <section class="mv-know">
        <h3 class="mv-h">{{ t(words.goodToKnow) }}</h3>
        <div class="mv-know-rail">
          <button v-for="k in GOOD_TO_KNOW" :key="k.id" type="button" class="mv-know-page" @click="story = k">
            <img :src="k.photo" alt="" loading="lazy" />
            <small>{{ studio.t(k.kicker) }}</small>
            <strong>{{ studio.t(k.title) }}</strong>
            <span>{{ studio.t(k.line) }}</span>
          </button>
        </div>
      </section>
    </div>

    <!-- A Discover piece, opened to read -->
    <MeridianSheet :open="Boolean(story)" :title="story ? studio.t(story.kicker) : ''" :detents="['large']" @close="story = null">
      <article v-if="story" class="mv-story">
        <img :src="story.photo" alt="" />
        <h2>{{ studio.t(story.title) }}</h2>
        <p class="mv-story-line">{{ studio.t(story.line) }}</p>
        <div v-for="part in story.parts" :key="part.head.en" class="mv-story-part">
          <h3>{{ studio.t(part.head) }}</h3>
          <p>{{ studio.t(part.text) }}</p>
        </div>
        <table v-if="story.table" class="mv-story-table mv-num">
          <thead>
            <tr><th v-for="(c, ci) in story.table.columns" :key="ci">{{ studio.t(c) }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in story.table.rows" :key="row[0].en">
              <template v-for="(cell, i) in row" :key="i">
                <th v-if="i === 0" scope="row">{{ studio.t(cell) }}</th>
                <td v-else>{{ studio.t(cell) }}</td>
              </template>
            </tr>
          </tbody>
        </table>
        <MeridianButton variant="primary" size="lg" block @click="actOnStory(story)">
          {{ studio.t(story.action.label) }}<template v-if="storyFare(story)"> · {{ t(words.from(money(storyFare(story)))) }}</template>
        </MeridianButton>
      </article>
    </MeridianSheet>

  </div>
</template>

<style scoped>
.mv-home {
  min-height: 100%;
  background: var(--app-color-surface-page);
}

/* ---- Photograph: about a third of the screen, never the whole of it */
.mv-hero {
  position: relative;
  display: flex;
  flex-direction: column;
  /* Reaches up under the status bar. */
  height: calc(var(--app-safe-top) + 284px);
  margin-top: calc(var(--app-safe-top) * -1);
  padding: calc(var(--app-safe-top) + var(--app-space-12)) var(--app-space-24) 0;
  background-size: cover;
  background-position: 50% 37%;
  color: var(--app-color-text);
}
.mv-home--trip .mv-hero {
  height: calc(var(--app-safe-top) + 344px);
  background-position: 50% 42%;
}
.mv-hero-logo {
  /* Top left, its own row above the first line of words, (owner moved it, 2026-12-10). */
  align-self: flex-start;
  margin-bottom: var(--app-space-12);
}
.mv-hero-line {
  display: flex;
  align-items: center;
  font: var(--app-font-subhead);
  color: var(--app-color-photo-text-secondary);
}
.mv-hero h1 {
  margin-top: var(--app-space-4);
  font: var(--app-font-display);
  font-size: 36px;
  line-height: 40px;
  letter-spacing: var(--app-tracking-display);
}
.mv-hero h1 b {
  font-weight: 500;
}

/* Today's flight: the facts and the one next step, on frosted glass. */
.mv-glass {
  position: absolute;
  inset: auto var(--app-screen-margin) var(--app-space-16);
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  padding: var(--app-space-12) var(--app-space-12) var(--app-space-12) var(--app-space-16);
  border: 1px solid var(--app-color-photo-border-glass);
  border-radius: var(--app-radius-card);
  background: var(--app-color-photo-background-glass);
  -webkit-backdrop-filter: blur(22px) saturate(1.4);
  backdrop-filter: blur(22px) saturate(1.4);
}
.mv-glass dl {
  flex: 1;
  display: flex;
  gap: var(--app-space-16);
  margin: 0;
}
.mv-glass dt {
  font: var(--app-font-caption);
  color: var(--app-color-photo-text-secondary);
}
.mv-glass dd {
  margin: 0;
  font: var(--app-font-title-3);
}

/* ---- Below the photograph */
.mv-stack {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--app-space-24);
  padding: var(--app-space-20) var(--app-screen-margin) var(--app-space-48);
}
/* Nothing booked: the form rides up over the photograph, so booking is the first thing in reach. */
.mv-home:not(.mv-home--trip):not(.mv-home--b) .mv-stack {
  margin-top: calc(var(--app-space-64) * -1);
  padding-top: 0;
}
/* Home B with no flight today: the form takes the flight card's place, riding up over the night
   photograph by the same amount, so its top lines up with where the flight card starts (owner,
   2026-12-10). */
.mv-home--b:not(.mv-home--trip) .mv-stack {
  margin-top: calc(var(--app-space-48) * -1);
  padding-top: 0;
}

/* ---- Home B: a night photograph behind the greeting and today's flight, then the form.
   Its cards take the tones of the night-cabin draft: warm cream type, brass accents, deep navy
   that grades from the select navy down to night (owner, 2026-12-10). */
.mv-home--b {
  --mv-b-cream: var(--app-color-background-highlight);
  --mv-b-brass: var(--app-color-border-highlight);
  --mv-b-sub: color-mix(in srgb, var(--app-color-background-highlight) 58%, var(--app-color-surface-immersive));
  --mv-b-quiet: color-mix(in srgb, var(--app-color-background-highlight) 40%, var(--app-color-surface-immersive));
  --mv-b-line: color-mix(in srgb, var(--app-color-background-highlight) 14%, transparent);
}
.mv-b-night {
  /* Short on purpose: the greeting, the aircraft just under it, then the card rides up. */
  min-height: calc(var(--app-safe-top) + 262px);
  margin-top: calc(var(--app-safe-top) * -1);
  padding-bottom: var(--app-space-24);
  background-color: var(--app-color-surface-immersive);
  background-size: cover;
  background-position: 50% 62%;
  color: var(--app-color-text-inverse);
}
.mv-b-top {
  display: grid;
  justify-items: start;
  gap: var(--app-space-4);
  padding: calc(var(--app-safe-top) + var(--app-space-16)) var(--app-space-24) var(--app-space-4);
}
.mv-b-top > .mv-logo {
  margin-bottom: var(--app-space-12);
  color: var(--app-color-text-inverse);
}
.mv-b-hello {
  font: var(--app-font-subhead);
  color: var(--app-color-text-inverse-secondary);
}
.mv-b-top h1 {
  font: var(--app-font-display);
  font-size: 36px;
  line-height: 40px;
  letter-spacing: var(--app-tracking-display);
}
.mv-b-top h1 b {
  font-weight: 500;
}
/* Today's flight: a night card that rides up over the bottom edge of the photograph. */
.mv-b-today {
  position: relative;
  display: grid;
  gap: var(--app-space-16);
  margin: calc(var(--app-space-48) * -1) var(--app-screen-margin) 0;
  padding: var(--app-space-16) var(--app-space-20) var(--app-space-20);
  border: 1px solid var(--mv-b-line);
  border-radius: var(--app-radius-card);
  background: linear-gradient(160deg, var(--app-color-surface-immersive-raised) 0%, var(--app-color-surface-immersive) 72%);
  box-shadow: var(--app-shadow-floating);
  color: var(--mv-b-cream);
}
.mv-b-status {
  font: var(--app-font-caption);
  color: var(--mv-b-brass);
}
.mv-b-route {
  display: flex;
  align-items: center;
  gap: var(--app-space-8);
}
.mv-b-route > span {
  display: grid;
}
.mv-b-route-end {
  text-align: right;
}
.mv-b-route strong {
  font: var(--app-font-display);
  font-size: 34px;
  line-height: 38px;
  letter-spacing: var(--app-tracking-display);
}
.mv-b-route small {
  font: var(--app-font-caption);
  color: var(--mv-b-sub);
}
.mv-b-route i {
  flex: 1;
  height: 1px;
  background: var(--mv-b-line);
}
.mv-b-route :deep(svg) {
  flex: none;
  transform: rotate(90deg);
  color: var(--mv-b-brass);
}
/* Two flights today: three airports on the line, a little smaller, and a row per flight */
.mv-b-route--legs strong {
  font-size: 28px;
  line-height: 32px;
}
.mv-b-route-mid {
  text-align: center;
}
.mv-b-legs {
  display: grid;
  gap: var(--app-space-8);
  margin: 0;
  padding: var(--app-space-12) 0 0;
  border-top: 1px solid var(--mv-b-line);
  list-style: none;
}
.mv-b-legs li {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: baseline;
  gap: var(--app-space-8);
  font: var(--app-font-subhead);
}
.mv-b-legs small {
  font: var(--app-font-caption);
  color: var(--mv-b-sub);
}
.mv-b-facts {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--app-space-8);
  margin: 0;
  padding-top: var(--app-space-12);
  border-top: 1px solid var(--mv-b-line);
}
.mv-b-facts dt {
  font: var(--app-font-caption);
  color: var(--mv-b-sub);
}
.mv-b-facts dd {
  margin: 0;
  font: var(--app-font-title-3);
}
/* Cream buttons on the night cards, as in the draft */
.mv-b-today :deep(.mv-btn--primary),
.mv-home--b :deep(.mv-search .mv-btn--primary) {
  background: var(--mv-b-cream);
  color: var(--app-color-surface-immersive);
}

/* The search, in Home B: a night card with a soft luxury gradient and a faint brass sheen */
.mv-home--b :deep(.mv-search) {
  border-color: var(--mv-b-line);
  background:
    radial-gradient(120% 80% at 100% 0%, color-mix(in srgb, var(--app-color-border-highlight) 16%, transparent) 0%, transparent 60%),
    linear-gradient(165deg, color-mix(in srgb, var(--app-color-surface-immersive-raised) 88%, var(--app-color-border-highlight)) 0%, var(--app-color-surface-immersive-raised) 38%, var(--app-color-surface-immersive) 100%);
  color: var(--mv-b-cream);
}
.mv-home--b :deep(.mv-trip-type),
.mv-home--b :deep(.mv-cells),
.mv-home--b :deep(.mv-cell + .mv-cell) {
  border-color: var(--mv-b-line);
}
.mv-home--b :deep(.mv-trip-type button) {
  color: var(--mv-b-quiet);
}
.mv-home--b :deep(.mv-trip-type button.mv-on) {
  border-bottom-color: var(--mv-b-cream);
  color: var(--mv-b-cream);
}
.mv-home--b :deep(.mv-port),
.mv-home--b :deep(.mv-cell) {
  color: var(--mv-b-cream);
}
.mv-home--b :deep(.mv-port small),
.mv-home--b :deep(.mv-cell small),
.mv-home--b :deep(.mv-port span) {
  color: var(--mv-b-sub);
}
.mv-home--b :deep(.mv-port--empty strong),
.mv-home--b :deep(.mv-empty) {
  color: var(--mv-b-quiet);
}
.mv-home--b :deep(.mv-swap) {
  border-color: var(--mv-b-line);
  background: transparent;
  color: var(--mv-b-brass);
}


/* ---- The next confirmed flight */
.mv-later {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  padding: var(--app-space-8) var(--app-space-12) var(--app-space-8) var(--app-space-8);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-md);
  background: var(--app-color-surface);
  text-align: left;
  color: var(--app-color-text);
}
.mv-later img {
  width: 48px;
  height: 48px;
  border-radius: var(--app-radius-sm);
  object-fit: cover;
}
.mv-later-copy {
  flex: 1;
  display: grid;
  min-width: 0;
}
.mv-later-copy strong {
  font: var(--app-font-body-strong);
}
.mv-later-copy small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-later :deep(svg) {
  color: var(--app-color-text-tertiary);
}

/* ---- Section headings: quiet, one size everywhere on Home */
/* More air above a heading than below it, so it reads as belonging to what follows. */
.mv-h {
  padding: 0 var(--app-space-4);
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}

.mv-stack > .mv-h {
  margin-bottom: calc(var(--app-space-12) * -1);
}
.mv-ideas .mv-h {
  margin-bottom: var(--app-space-12);
}

.mv-bagdrop {
  margin: calc(var(--app-space-8) * -1) 0;
  border-bottom: 0;
}

/* ---- Recent searches */
.mv-recent {
  display: grid;
}
.mv-recent-rail {
  display: flex;
  gap: var(--app-space-8);
  margin: 0 calc(var(--app-screen-margin) * -1);
  padding: 0 var(--app-screen-margin) var(--app-space-2);
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-padding: 0 var(--app-screen-margin);
  scrollbar-width: none;
}
.mv-recent-rail::-webkit-scrollbar {
  display: none;
}
.mv-recent-card {
  flex: none;
  display: grid;
  gap: var(--app-space-2);
  min-width: 176px;
  padding: var(--app-space-12) var(--app-space-16);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-md);
  background: var(--app-color-surface);
  text-align: left;
  color: var(--app-color-text);
  scroll-snap-align: start;
}
.mv-recent-route {
  display: flex;
  align-items: center;
  gap: var(--app-space-8);
}
.mv-recent-route :deep(svg) {
  flex: none;
  color: var(--app-color-text-tertiary);
}
.mv-recent-route strong {
  font: var(--app-font-body-strong);
  white-space: nowrap;
}
.mv-recent-card small {
  padding-left: 22px;
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
  white-space: nowrap;
}
.mv-recent-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  padding: var(--app-space-12) var(--app-space-4);
  border: 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: transparent;
  text-align: left;
  color: var(--app-color-text-tertiary);
}
.mv-recent .mv-h {
  margin-bottom: var(--app-space-4);
}
.mv-recent-row:last-child {
  border-bottom: 0;
}
.mv-recent-row .mv-later-copy strong {
  color: var(--app-color-text);
}

/* ---- Membership at a glance */
.mv-member {
  display: grid;
  gap: var(--app-space-8);
  padding: var(--app-space-16);
  border: 0;
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface-immersive);
  text-align: left;
  color: var(--app-color-text-inverse);
}
.mv-member-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--app-space-12);
}
/* "Gold" in the same type as the miles beside it, sized to the logo, not a title over it. */
.mv-member-tier {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-8);
  font: var(--app-font-subhead);
}
.mv-member-top > span {
  font: var(--app-font-subhead);
}
.mv-member-bar {
  height: 3px;
  border-radius: var(--app-radius-full);
  background: var(--app-color-border-inverse);
}
.mv-member-bar i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--app-color-background-inverse);
}
.mv-member small {
  font: var(--app-font-caption);
  color: var(--app-color-text-inverse-secondary);
}

/* ---- Route shortcuts */
.mv-idea-rail {
  display: flex;
  gap: var(--app-space-8);
  margin: 0 calc(var(--app-screen-margin) * -1);
  padding: 0 var(--app-screen-margin);
  overflow-x: auto;
  scrollbar-width: none;
}
.mv-idea {
  flex: none;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  width: 168px;
  height: 112px;
  padding: 0 var(--app-space-12) var(--app-space-8);
  border: 0;
  border-radius: var(--app-radius-md);
  text-align: left;
  color: var(--app-color-text-inverse);
}
/* Discover photos are real images so they load only when scrolled to; the shade sits between photo and words. */
.mv-idea,
.mv-guide-lead {
  position: relative;
  overflow: hidden;
  isolation: isolate;
}
.mv-idea > img,
.mv-guide-lead > img {
  position: absolute;
  inset: 0;
  z-index: -2;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.mv-idea::after,
.mv-guide-lead::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(180deg, transparent 38%, var(--app-color-photo-overlay));
}
.mv-guide-lead::after {
  background: linear-gradient(180deg, transparent 35%, var(--app-color-photo-overlay));
}
.mv-idea strong {
  font: var(--app-font-title-3);
}
.mv-idea small {
  white-space: nowrap;
  font: var(--app-font-caption);
  color: var(--app-color-text-inverse-secondary);
}

/* ---- Discover */
.mv-discover {
  margin-top: var(--app-space-8);
  margin-bottom: calc(var(--app-space-8) * -1);
  padding: var(--app-space-24) var(--app-space-4) 0;
  border-top: 1px solid var(--app-color-border-subtle);
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
}
.mv-guides,
.mv-know {
  display: grid;
}
.mv-guides .mv-h,
.mv-know .mv-h {
  margin-bottom: var(--app-space-12);
}
/* The first guide is the picture; its title sits on it. */
.mv-guide-lead {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: var(--app-space-2);
  height: 208px;
  padding: var(--app-space-16);
  border: 0;
  border-radius: var(--app-radius-card);
  text-align: left;
  color: var(--app-color-text-inverse);
}
.mv-guide-lead small {
  font: var(--app-font-caption);
  color: var(--app-color-text-inverse-secondary);
}
.mv-guide-lead strong {
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
}
.mv-guide-lead span {
  font: var(--app-font-subhead);
  color: var(--app-color-text-inverse-secondary);
}
.mv-guide-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  padding: var(--app-space-12) var(--app-space-4);
  border: 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: transparent;
  text-align: left;
  color: var(--app-color-text);
}
.mv-guide-row:last-child {
  border-bottom: 0;
}
.mv-guide-row img {
  flex: none;
  width: 72px;
  height: 72px;
  border-radius: var(--app-radius-sm);
  object-fit: cover;
}
.mv-guide-row .mv-guide-kicker {
  padding-top: var(--app-space-2);
  color: var(--app-color-text-tertiary);
}

/* Good to know: each page is nearly the width of the screen, picture on top, words beneath. */
.mv-know-rail {
  display: flex;
  gap: var(--app-space-12);
  margin: 0 calc(var(--app-screen-margin) * -1);
  padding: 0 var(--app-screen-margin);
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-padding: 0 var(--app-screen-margin);
  scrollbar-width: none;
}
.mv-know-rail::-webkit-scrollbar {
  display: none;
}
.mv-know-page {
  flex: none;
  display: grid;
  align-content: start;
  gap: var(--app-space-2);
  width: 82%;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  color: var(--app-color-text);
  scroll-snap-align: start;
  scroll-snap-stop: always;
}
.mv-know-page img {
  width: 100%;
  height: 150px;
  margin-bottom: var(--app-space-8);
  border-radius: var(--app-radius-md);
  object-fit: cover;
}
.mv-know-page small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-know-page strong {
  font: var(--app-font-title-3);
}
.mv-know-page span {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}

/* A piece opened to read */
.mv-story {
  display: grid;
  gap: var(--app-space-12);
  padding: 0 0 var(--app-space-24);
}
.mv-story > img {
  width: 100%;
  height: 188px;
  border-radius: var(--app-radius-md);
  object-fit: cover;
}
.mv-story h2 {
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
}
.mv-story-line {
  margin-top: calc(var(--app-space-8) * -1);
  font: var(--app-font-body);
  color: var(--app-color-text-secondary);
}
.mv-story-part {
  display: grid;
  gap: var(--app-space-2);
}
.mv-story-part h3 {
  font: var(--app-font-caption);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--app-color-text-tertiary);
}
.mv-story-part p {
  font: var(--app-font-body);
  line-height: 1.5;
}
.mv-story-table {
  width: 100%;
  border-collapse: collapse;
  font: var(--app-font-subhead);
}
.mv-story-table th,
.mv-story-table td {
  padding: var(--app-space-8) 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  text-align: left;
  font-weight: 400;
}
.mv-story-table thead th {
  border-bottom-color: var(--app-color-border-bold);
  font-weight: 600;
}
.mv-story-table tbody th {
  color: var(--app-color-text-secondary);
}

</style>
