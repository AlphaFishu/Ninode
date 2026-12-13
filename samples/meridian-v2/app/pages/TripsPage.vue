<script setup lang="ts">
import { computed, ref } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { BookingStatus, MeridianBooking, MeridianData } from "../data/types";
import { cityPhoto } from "../data/photos";
import { dayText } from "../data/schedule";
import { useText, type Words } from "../i18n";
import {
  MeridianButton,
  MeridianIcon,
  MeridianSectionSlot,
} from "../../design-system/components";

/**
 * Trips. A trip is a place: the destination's photograph, then its flights underneath with the
 * one next step on the flight that needs it (check in, or show the pass).
 */
defineOptions({ name: "MeridianTripsPage" });

const props = defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<MeridianData>();
const { t, lang, place } = useText();
const words = {
  title: { en: "Trips", fr: "Voyages", de: "Reisen" },
  upcoming: { en: "Upcoming", fr: "À venir", de: "Bevorstehend" },
  past: { en: "Past", fr: "Passés", de: "Vergangen" },
  emptyAllTitle: { en: "No flights booked yet", fr: "Aucun vol réservé pour l’instant", de: "Noch keine Flüge gebucht" },
  emptyAllMessage: {
    en: "Book a route, or scan a counter code to bring in a booking you already have.",
    fr: "Réservez un trajet, ou scannez un code de comptoir pour ajouter une réservation existante.",
    de: "Buchen Sie eine Strecke oder scannen Sie einen Schaltercode, um eine bestehende Buchung zu übernehmen.",
  },
  flights: (n: number) => ({
    en: `${n} ${n === 1 ? "flight" : "flights"}`,
    fr: `${n} ${n === 1 ? "vol" : "vols"}`,
    de: `${n} ${n === 1 ? "Flug" : "Flüge"}`,
  }),
  seat: (seat: string) => ({ en: `Seat ${seat}`, fr: `Siège ${seat}`, de: `Sitzplatz ${seat}` }),
  checkIn: { en: "Check in", fr: "S’enregistrer", de: "Einchecken" },
  pass: { en: "Pass", fr: "Carte", de: "Karte" },
  noUpcomingTitle: { en: "No upcoming flights", fr: "Aucun vol à venir", de: "Keine bevorstehenden Flüge" },
  noUpcomingMessage: {
    en: "Book a flight, or scan a counter code to bring in a booking you already have.",
    fr: "Réservez un vol, ou scannez un code de comptoir pour ajouter une réservation existante.",
    de: "Buchen Sie einen Flug oder scannen Sie einen Schaltercode, um eine bestehende Buchung zu übernehmen.",
  },
  bookFlight: { en: "Book a flight", fr: "Réserver un vol", de: "Flug buchen" },
  scanCode: { en: "Scan a booking code", fr: "Scanner un code de réservation", de: "Buchungscode scannen" },
  noPastTitle: { en: "No past flights yet", fr: "Aucun vol passé pour l’instant", de: "Noch keine vergangenen Flüge" },
  noPastMessage: {
    en: "Flights you have flown with Meridian will be listed here.",
    fr: "Les vols que vous avez effectués avec Meridian apparaîtront ici.",
    de: "Flüge, die Sie mit Meridian geflogen sind, erscheinen hier.",
  },
  route: (from: string, to: string) => ({ en: `${from} to ${to}`, fr: `${from} – ${to}`, de: `${from} – ${to}` }),
  statusCheckinOpen: { en: "Check-in open", fr: "Enregistrement ouvert", de: "Check-in offen" },
  statusCheckedIn: { en: "Checked in", fr: "Enregistré", de: "Eingecheckt" },
  statusBoarding: { en: "Boarding now", fr: "Embarquement en cours", de: "Boarding läuft" },
  statusBoarded: { en: "Boarded", fr: "Embarqué", de: "An Bord" },
  statusPending: { en: "Pending confirmation", fr: "En attente de confirmation", de: "Bestätigung ausstehend" },
  statusCompleted: { en: "Completed", fr: "Terminé", de: "Abgeschlossen" },
  statusConfirmed: { en: "Confirmed", fr: "Confirmé", de: "Bestätigt" },
} satisfies Words;

const tab = ref<"upcoming" | "past">("upcoming");

const upcoming = computed(() => props.data.bookings.filter((b) => b.status !== "completed"));
const past = computed(() => props.data.bookings.filter((b) => b.status === "completed"));

interface Trip {
  id: string;
  city: string;
  photo: string;
  legs: MeridianBooking[];
}

/** An outbound flight and the flight straight back make one trip; anything else stands alone. */
const trips = computed<Trip[]>(() => {
  const out: Trip[] = [];
  const list = upcoming.value;
  for (let i = 0; i < list.length; i++) {
    const leg = list[i];
    const back = list[i + 1];
    const isReturn = back && back.origin === leg.destination && back.destination === leg.origin;
    out.push({
      id: leg.id,
      city: leg.destinationCity,
      photo: cityPhoto(leg.destination),
      legs: isReturn ? [leg, back] : [leg],
    });
    if (isReturn) i++;
  }
  return out;
});

function tripDates(trip: Trip): string {
  const first = trip.legs[0].dateLabel;
  const last = trip.legs[trip.legs.length - 1].dateLabel;
  return trip.legs.length > 1
    ? `${dayText(first, lang.value)} – ${dayText(last, lang.value)}`
    : dayText(first, lang.value);
}

function statusLabel(status: BookingStatus): string {
  if (status === "checkin-open") return t(words.statusCheckinOpen);
  if (status === "checked-in") return t(words.statusCheckedIn);
  if (status === "boarding") return t(words.statusBoarding);
  if (status === "boarded") return t(words.statusBoarded);
  if (status === "pending") return t(words.statusPending);
  if (status === "completed") return t(words.statusCompleted);
  return t(words.statusConfirmed);
}

function isLive(status: BookingStatus): boolean {
  return status === "checkin-open" || status === "checked-in" || status === "boarding";
}

function hasPass(b: MeridianBooking): boolean {
  return b.status === "checked-in" || b.status === "boarding" || b.status === "boarded";
}

function openDetail(b: MeridianBooking) {
  emit("action", { id: "open-flight-detail", payload: { bookingId: b.id } });
}
</script>

<template>
  <div class="mv-page">
    <!-- The title and Upcoming / Past stay pinned together at full size while the trips scroll -->
    <div class="mv-top">
      <header class="mv-page-head">
        <h1>{{ t(words.title) }}</h1>
      </header>

      <div class="mv-seg" role="tablist" :aria-label="t(words.title)">
        <button
          type="button"
          role="tab"
          :class="{ 'mv-on': tab === 'upcoming' }"
          :aria-selected="tab === 'upcoming'"
          @click="tab = 'upcoming'"
        >
          {{ t(words.upcoming) }}
        </button>
        <button
          type="button"
          role="tab"
          :class="{ 'mv-on': tab === 'past' }"
          :aria-selected="tab === 'past'"
          @click="tab = 'past'"
        >
          {{ t(words.past) }}
        </button>
      </div>
    </div>

    <MeridianSectionSlot
      :state="studio.sectionScenes.value['trips-list'] ?? 'ready'"
      :empty-title="t(words.emptyAllTitle)"
      :empty-message="t(words.emptyAllMessage)"
      @retry="studio.setSectionScene('trips-list', 'ready')"
    >
      <template v-if="tab === 'upcoming'">
        <section v-if="trips.length" class="mv-trips">
          <article v-for="trip in trips" :key="trip.id" class="mv-trip">
            <button
              type="button"
              class="mv-trip-photo"
              :style="{ backgroundImage: `linear-gradient(180deg, transparent 42%, var(--app-color-photo-overlay)), url(${trip.photo})` }"
              @click="openDetail(trip.legs[0])"
            >
              <strong>{{ place(trip.city) }}</strong>
              <span class="mv-num">
                {{ tripDates(trip) }} · {{ t(words.flights(trip.legs.length)) }}
              </span>
            </button>

            <div v-for="leg in trip.legs" :key="leg.id" class="mv-leg">
              <button type="button" class="mv-leg-main" @click="openDetail(leg)">
                <strong class="mv-num">
                  {{ leg.origin }} {{ leg.departTime }} → {{ leg.destination }} {{ leg.arriveTime
                  }}<sup v-if="leg.nextDay">+1</sup>
                </strong>
                <small class="mv-num">
                  <i v-if="isLive(leg.status)" class="mv-dot" />{{ leg.flightNumber }} ·
                  {{ statusLabel(leg.status) }}<template v-if="!isLive(leg.status)"> · {{ t(words.seat(leg.seat)) }}</template>
                </small>
                <small v-if="leg.delayNote" class="mv-delay">{{ studio.t(leg.delayNote) }}</small>
              </button>
              <MeridianButton
                v-if="leg.status === 'checkin-open'"
                variant="primary"
                size="sm"
                @click="emit('action', { id: 'start-checkin', payload: { bookingId: leg.id } })"
              >
                {{ t(words.checkIn) }}
              </MeridianButton>
              <MeridianButton
                v-else-if="hasPass(leg)"
                variant="primary"
                size="sm"
                @click="emit('action', { id: 'open-boarding-pass', payload: { bookingId: leg.id } })"
              >
                {{ t(words.pass) }}
              </MeridianButton>
              <MeridianIcon v-else role="disclosure" :size="16" />
            </div>
          </article>
        </section>

        <div v-else class="mv-empty">
          <strong>{{ t(words.noUpcomingTitle) }}</strong>
          <p>{{ t(words.noUpcomingMessage) }}</p>
          <div class="mv-empty-btns">
            <MeridianButton variant="primary" size="sm" @click="emit('action', { id: 'open-book' })">
              {{ t(words.bookFlight) }}
            </MeridianButton>
            <MeridianButton variant="outline" size="sm" @click="emit('action', { id: 'open-scan' })">
              {{ t(words.scanCode) }}
            </MeridianButton>
          </div>
        </div>
      </template>

      <template v-else>
        <section v-if="past.length" class="mv-past">
          <button
            v-for="trip in past"
            :key="trip.id"
            type="button"
            class="mv-past-row"
            @click="openDetail(trip)"
          >
            <img :src="cityPhoto(trip.destination)" alt="" loading="lazy" />
            <span class="mv-past-copy">
              <strong>{{ t(words.route(place(trip.originCity), place(trip.destinationCity))) }}</strong>
              <small class="mv-num">{{ dayText(trip.dateLabel, lang) }} · {{ trip.flightNumber }} · {{ t(words.seat(trip.seat)) }}</small>
            </span>
            <MeridianIcon role="disclosure" :size="16" />
          </button>
        </section>
        <div v-else class="mv-empty">
          <strong>{{ t(words.noPastTitle) }}</strong>
          <p>{{ t(words.noPastMessage) }}</p>
        </div>
      </template>
    </MeridianSectionSlot>
  </div>
</template>

<style scoped>
.mv-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--app-space-16);
  padding: 0 var(--app-screen-margin) var(--app-space-32);
  background: var(--app-color-surface-page);
}
.mv-top {
  position: sticky;
  top: 0;
  z-index: 15;
  margin: 0 calc(var(--app-screen-margin) * -1);
  padding: 0 var(--app-screen-margin);
  background: var(--app-color-surface-page);
}
.mv-page-head {
  padding: var(--app-space-16) var(--app-space-4) var(--app-space-4);
}
.mv-page-head h1 {
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
}

/* Upcoming / Past: plain words with an underline */
.mv-seg {
  display: flex;
  gap: var(--app-space-24);
  margin: 0 var(--app-space-4);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.mv-seg button {
  height: var(--app-size-touch);
  margin-bottom: -1px;
  padding: 0;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  font: var(--app-font-body);
  color: var(--app-color-text-tertiary);
}
.mv-seg button.mv-on {
  border-bottom-color: var(--app-color-border-bold);
  color: var(--app-color-text);
  font-weight: 600;
}

.mv-trips {
  display: grid;
  gap: var(--app-space-16);
}
.mv-trip {
  overflow: hidden;
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-raised);
}
.mv-trip-photo {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  width: 100%;
  height: 196px;
  padding: 0 var(--app-space-16) var(--app-space-12);
  border: 0;
  background-size: cover;
  background-position: center;
  text-align: left;
  color: var(--app-color-text-inverse);
}
.mv-trip-photo strong {
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
}
.mv-trip-photo span {
  font: var(--app-font-subhead);
  color: var(--app-color-text-inverse-secondary);
}

.mv-leg {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  padding: var(--app-space-12) var(--app-space-16);
  color: var(--app-color-text-tertiary);
}
.mv-leg + .mv-leg {
  border-top: 1px solid var(--app-color-border-subtle);
}
.mv-leg-main {
  flex: 1;
  display: grid;
  gap: var(--app-space-2);
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  color: var(--app-color-text);
}
.mv-leg-main strong {
  font: var(--app-font-body-strong);
  white-space: nowrap;
}
.mv-leg-main sup {
  font: var(--app-font-caption-small);
}
.mv-leg-main small {
  display: flex;
  align-items: center;
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-leg-main small.mv-delay {
  color: var(--app-color-text-warning);
}
.mv-dot {
  flex: none;
  width: 7px;
  height: 7px;
  margin-right: var(--app-space-8);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-success);
}

.mv-past {
  display: grid;
}
.mv-past-row {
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
.mv-past-row:last-child {
  border-bottom: 0;
}
.mv-past-row img {
  width: 52px;
  height: 52px;
  border-radius: var(--app-radius-sm);
  object-fit: cover;
}
.mv-past-copy {
  flex: 1;
  display: grid;
  gap: var(--app-space-2);
  min-width: 0;
}
.mv-past-copy strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.mv-past-copy small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}

.mv-empty {
  display: grid;
  gap: var(--app-space-8);
  padding: var(--app-space-24) var(--app-space-4);
}
.mv-empty strong {
  font: var(--app-font-title-3);
}
.mv-empty p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.mv-empty-btns {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-space-8);
  margin-top: var(--app-space-8);
}
</style>
