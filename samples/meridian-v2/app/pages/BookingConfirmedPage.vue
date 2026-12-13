<script setup lang="ts">
import { computed } from "vue";
import { AppBottomBar } from "../../../../src/platform/app/AppBottomBar";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianData } from "../data/types";
import { meridianSession } from "../data/session";
import { dayText } from "../data/schedule";
import { useText, type Words } from "../i18n";
import { cityPhoto } from "../data/photos";
import { MeridianButton, MeridianIcon, MeridianLogo } from "../../design-system/components";

defineOptions({ name: "MeridianBookingConfirmedPage" });

const { t, lang, money, place } = useText();
const words = {
  paid: (amount: string) => ({
    en: `Payment successful · ${amount} paid`,
    fr: `Paiement réussi · ${amount} payés`,
    de: `Zahlung erfolgreich · ${amount} bezahlt`,
  }),
  goingTo: (city: string) => ({
    en: `You're going to ${city}`,
    fr: `Cap sur ${city}`,
    de: `Sie fliegen nach ${city}`,
  }),
  reference: { en: "Booking reference", fr: "Référence de réservation", de: "Buchungsreferenz" },
  flightOut: { en: "Flight out", fr: "Vol aller", de: "Hinflug" },
  flightBack: { en: "Flight back", fr: "Vol retour", de: "Rückflug" },
  seat: { en: "Seat", fr: "Siège", de: "Sitzplatz" },
  travellers: { en: "Travellers", fr: "Voyageurs", de: "Reisende" },
  paidLabel: { en: "Paid", fr: "Payé", de: "Bezahlt" },
  next: { en: "What happens next", fr: "Et ensuite", de: "Wie es weitergeht" },
  checkInOpen: {
    en: "Check in online. It is open now and closes 1 hour before departure.",
    fr: "Enregistrez-vous en ligne. C’est ouvert dès maintenant et ferme 1 heure avant le départ.",
    de: "Checken Sie online ein. Der Check-in ist jetzt offen und schliesst 1 Stunde vor Abflug.",
  },
  checkInLater: {
    en: "Check-in opens 24 hours before each flight. We will tell you when.",
    fr: "L’enregistrement ouvre 24 heures avant chaque vol. Nous vous préviendrons.",
    de: "Der Check-in öffnet 24 Stunden vor jedem Flug. Wir sagen Ihnen Bescheid.",
  },
  passStep: {
    en: "Your boarding pass appears in Pass as soon as you check in.",
    fr: "Votre carte d’embarquement apparaît dans Cartes dès votre enregistrement.",
    de: "Ihre Bordkarte erscheint unter Karten, sobald Sie eingecheckt haben.",
  },
  bagStep: {
    en: "At the airport, scan the bag-drop kiosk with Scan to tag your bag.",
    fr: "À l’aéroport, scannez la borne de dépôt bagages avec Scanner pour étiqueter votre bagage.",
    de: "Scannen Sie am Flughafen den Gepäckautomaten mit Scannen, um Ihr Gepäck zu etikettieren.",
  },
  checkInNow: { en: "Check in now", fr: "S’enregistrer", de: "Jetzt einchecken" },
  seeTrips: { en: "See it in Trips", fr: "Voir dans Voyages", de: "In Reisen ansehen" },
} satisfies Words;

const props = defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();

const booked = computed(() => {
  if (meridianSession.lastBooked) return meridianSession.lastBooked;
  const fallback = props.data.bookings[0];
  return {
    bookingId: fallback?.id ?? "bk-mr412",
    pnr: fallback?.pnr ?? "MR4C8L",
    flightNumber: fallback?.flightNumber ?? "MR 412",
    origin: fallback?.origin ?? "ZRH",
    destination: fallback?.destination ?? "LHR",
    dateLabel: fallback?.dateLabel ?? "May 18",
    seat: fallback?.seat ?? "6A",
    cabin: fallback?.cabin ?? "economy",
    totalUsd: fallback?.totalUsd ?? 240,
    returnFlightNumber: undefined as string | undefined,
    returnDateLabel: undefined as string | undefined,
    travellers: 1,
  };
});

/** The booking itself, for the destination's name. */
const flight = computed(() => props.data.bookings.find((b) => b.id === booked.value.bookingId));
/** Check-in opens the day before; only a flight leaving today can be checked in straight away. */
const canCheckIn = computed(() => flight.value?.status === "checkin-open");

// The success toast and the push come with this page's arrival (arrivals.ts), not its mounting.
</script>

<template>
  <div class="mv-done">
    <!-- Where you are going: the destination, not a tick in a circle. The first line says the
         payment went through, since that is what the traveller has just done (owner, 2026-12-09). -->
    <div
      class="mv-done-photo"
      :style="{ backgroundImage: `linear-gradient(180deg, transparent 30%, var(--app-color-photo-overlay)), url(${cityPhoto(booked.destination)})` }"
    >
      <MeridianLogo class="mv-photo-logo" lockup :size="13.5" />
      <p class="mv-num">
        <MeridianIcon role="success" :size="18" :stroke-width="2" />
        {{ t(words.paid(money(booked.totalUsd))) }}
      </p>
      <h1>{{ t(words.goingTo(flight ? place(flight.destinationCity) : booked.destination)) }}</h1>
    </div>

    <section class="mv-ref">
      <small>{{ t(words.reference) }}</small>
      <strong class="mv-num">{{ booked.pnr }}</strong>
    </section>

    <dl class="mv-facts mv-num">
      <div><dt>{{ t(words.flightOut) }}</dt><dd>{{ booked.flightNumber }} · {{ dayText(booked.dateLabel.replace("Today · ", ""), lang) }}</dd></div>
      <div v-if="booked.returnFlightNumber && booked.returnDateLabel"><dt>{{ t(words.flightBack) }}</dt><dd>{{ booked.returnFlightNumber }} · {{ dayText(booked.returnDateLabel, lang) }}</dd></div>
      <div v-else><dt>{{ t(words.seat) }}</dt><dd>{{ booked.seat }}</dd></div>
      <div><dt>{{ t(words.travellers) }}</dt><dd>{{ booked.travellers ?? 1 }}</dd></div>
      <div><dt>{{ t(words.paidLabel) }}</dt><dd>{{ money(booked.totalUsd) }}</dd></div>
    </dl>

    <section class="mv-next">
      <h2>{{ t(words.next) }}</h2>
      <ol>
        <li v-if="canCheckIn"><span>1</span>{{ t(words.checkInOpen) }}</li>
        <li v-else><span>1</span>{{ t(words.checkInLater) }}</li>
        <li><span>2</span>{{ t(words.passStep) }}</li>
        <li><span>3</span>{{ t(words.bagStep) }}</li>
      </ol>
    </section>

    <AppBottomBar fill="surface">
      <div class="mv-bar">
        <MeridianButton
          v-if="canCheckIn"
          variant="primary"
          size="lg"
          block
          @click="emit('action', { id: 'start-checkin', payload: { bookingId: booked.bookingId } })"
        >
          {{ t(words.checkInNow) }}
        </MeridianButton>
        <MeridianButton
          :variant="canCheckIn ? 'ghost' : 'primary'"
          :size="canCheckIn ? 'md' : 'lg'"
          block
          @click="emit('action', { id: 'open-trips' })"
        >
          {{ t(words.seeTrips) }}
        </MeridianButton>
      </div>
    </AppBottomBar>
  </div>
</template>

<style scoped>
.mv-done {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  background: var(--app-color-surface-page);
}
.mv-done-photo {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 220px;
  padding: 0 var(--app-space-20) var(--app-space-16);
  background-size: cover;
  background-position: center;
  color: var(--app-color-text-inverse);
}
.mv-photo-logo {
  position: absolute;
  top: var(--app-space-16);
  left: var(--app-space-20);
}
.mv-done-photo p {
  display: flex;
  align-items: center;
  gap: var(--app-space-8);
  font: var(--app-font-subhead);
  font-weight: 600;
}
.mv-done-photo p svg {
  flex: none;
  color: var(--app-color-text-live);
}
.mv-done-photo h1 {
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
}
.mv-ref {
  display: grid;
  gap: var(--app-space-2);
  padding: var(--app-space-20) var(--app-space-20) var(--app-space-16);
}
.mv-ref small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-ref strong {
  font: var(--app-font-display);
  letter-spacing: 0.06em;
}

.mv-facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--app-space-12) var(--app-space-16);
  margin: 0 var(--app-space-20);
  padding: var(--app-space-16) 0;
  border-top: 1px solid var(--app-color-border-subtle);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.mv-facts dt {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-facts dd {
  margin: 0;
  font: var(--app-font-body-strong);
}

.mv-next {
  padding: var(--app-space-20) var(--app-space-20) var(--app-space-24);
}
.mv-next h2 {
  margin-bottom: var(--app-space-12);
  font: var(--app-font-title-3);
}
.mv-next ol {
  display: grid;
  gap: var(--app-space-12);
  margin: 0;
  padding: 0;
  list-style: none;
}
.mv-next li {
  display: grid;
  grid-template-columns: var(--app-space-24) minmax(0, 1fr);
  gap: var(--app-space-12);
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.mv-next li span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-space-24);
  height: var(--app-space-24);
  border: 1px solid var(--app-color-border-strong);
  border-radius: var(--app-radius-full);
  font: var(--app-font-caption);
  font-weight: 600;
  color: var(--app-color-text);
}

.mv-bar {
  display: grid;
  gap: var(--app-space-4);
  padding: var(--app-space-12) var(--app-screen-margin) var(--app-space-4);
}
</style>
