<script setup lang="ts">
import { computed, ref } from "vue";
import "./parts/booking.css";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianBooking, MeridianData } from "../data/types";
import { ensureTrip, meridianSession } from "../data/session";
import { TODAY, shortDay } from "../data/schedule";
import { useText, type Text, type Words } from "../i18n";
import { cityPhoto } from "../data/photos";
import {
  INSURANCE,
  MEALS,
  loungeIncluded,
  suggestSeat,
  tripLegs,
  tripPrice,
  type InsuranceId,
  type LegKey,
  type MealId,
  type TripLeg,
} from "../data/trip";
import { MeridianIcon } from "../../design-system/components";
import BookingHeader from "./parts/BookingHeader.vue";
import BookingBar from "./parts/BookingBar.vue";

/**
 * Review and pay: the last look before paying. Everything chosen on the way here is read back
 * once, in the order it was chosen, and nothing new is sold.
 *
 * It opens on the trip itself, drawn as a trip is drawn in Trips: the destination's photograph,
 * then each flight with its times set large either side of the route. After it come who is
 * flying, what rides along with the tickets (a midnight tick when the fare includes it, a price when
 * it was added), what happens if plans change, every line of the price, and how to pay. All of it is
 * the booking flow's shared parts (parts/booking.css); a section that can still be changed says
 * so beside its heading (owner, 2026-12-09: the page before this read as a list of boxes).
 */
defineOptions({ name: "MeridianConfirmBookingPage" });

const props = defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<MeridianData>();
const { t, lang, money: usd, place, flightTime } = useText();
const words = {
  header: { en: "Review and pay", fr: "Récapitulatif et paiement", de: "Übersicht und Zahlung" },
  yourTrip: { en: "Your trip", fr: "Votre voyage", de: "Ihre Reise" },
  route: (a: string, b: string) => ({ en: `${a} to ${b}`, fr: `${a} – ${b}`, de: `${a} – ${b}` }),
  roundTrip: { en: "Round trip", fr: "Aller-retour", de: "Hin- und Rückflug" },
  oneWay: { en: "One way", fr: "Aller simple", de: "Einfacher Flug" },
  adults: (n: number) => ({ en: `${n} adult${n === 1 ? "" : "s"}`, fr: `${n} adulte${n === 1 ? "" : "s"}`, de: n === 1 ? "1 Erwachsener" : `${n} Erwachsene` }),
  flightOut: { en: "Flight out", fr: "Vol aller", de: "Hinflug" },
  flightBack: { en: "Flight back", fr: "Vol retour", de: "Rückflug" },
  change: { en: "Change", fr: "Modifier", de: "Ändern" },
  edit: { en: "Edit", fr: "Modifier", de: "Bearbeiten" },
  nonstop: { en: "Non-stop", fr: "Direct", de: "Nonstop" },
  flight: { en: "Flight", fr: "Vol", de: "Flug" },
  seat: { en: "Seat", fr: "Siège", de: "Sitzplatz" },
  atCheckIn: { en: "At check-in", fr: "Plus tard", de: "Später" },
  travellers: { en: "Travellers", fr: "Voyageurs", de: "Reisende" },
  adultPassport: (p: string) => ({ en: `Adult · Passport ${p}`, fr: `Adulte · Passeport ${p}`, de: `Erwachsener · Reisepass ${p}` }),
  ticketsSent: (phone: string) => ({ en: `Tickets are sent here · ${phone}`, fr: `Les billets sont envoyés ici · ${phone}`, de: `Ticketversand · ${phone}` }),
  withTickets: { en: "With your tickets", fr: "Avec vos billets", de: "Zu Ihren Tickets" },
  included: { en: "Included", fr: "Inclus", de: "Inklusive" },
  ifPlans: { en: "If plans change", fr: "En cas de changement de plans", de: "Falls sich Ihre Pläne ändern" },
  fareOf: (name: string) => ({ en: `${name} fare`, fr: `Tarif ${name}`, de: `Tarif ${name}` }),
  price: { en: "Price", fr: "Prix", de: "Preis" },
  priceNote: { en: "US dollars, taxes included", fr: "Dollars américains, taxes comprises", de: "US-Dollar, inklusive Steuern" },
  total: { en: "Total", fr: "Total", de: "Total" },
  payWith: { en: "Pay with", fr: "Payer avec", de: "Bezahlen mit" },
  confirmPhone: { en: "Confirm with your phone", fr: "Confirmez avec votre téléphone", de: "Mit Ihrem Telefon bestätigen" },
  mastercard: { en: "Mastercard ending 8841", fr: "Mastercard se terminant par 8841", de: "Mastercard mit Endziffern 8841" },
  savedCard: { en: "The card saved in your profile", fr: "La carte enregistrée dans votre profil", de: "Die in Ihrem Profil gespeicherte Karte" },
  legal: {
    en: "By paying you accept Meridian's conditions of carriage and the fare conditions above.",
    fr: "En payant, vous acceptez les conditions de transport de Meridian et les conditions tarifaires ci-dessus.",
    de: "Mit der Zahlung akzeptieren Sie die Beförderungsbedingungen von Meridian und die obigen Tarifbedingungen.",
  },
  paying: { en: "Paying…", fr: "Paiement en cours…", de: "Zahlung läuft…" },
  payBook: { en: "Pay and book", fr: "Payer et réserver", de: "Bezahlen und buchen" },
  // Rows of "With your tickets"
  onEach: { en: "On each flight", fr: "Sur chaque vol", de: "Auf jedem Flug" },
  onThe: { en: "On the flight", fr: "Sur le vol", de: "Auf dem Flug" },
  inFare: (fare: string) => ({ en: `Included in your ${fare} fare`, fr: `Inclus dans votre tarif ${fare}`, de: `Im Tarif ${fare} inbegriffen` }),
  extraBags: (n: number) => ({
    en: `${n} extra 23 kg ${n === 1 ? "bag" : "bags"}`,
    fr: `${n} bagage${n === 1 ? "" : "s"} supplémentaire${n === 1 ? "" : "s"} de 23 kg`,
    de: `${n} zusätzliche${n === 1 ? "s" : ""} Gepäckstück${n === 1 ? "" : "e"}, 23 kg`,
  }),
  sports: { en: "Sports equipment", fr: "Équipement sportif", de: "Sportgepäck" },
  out: { en: "Out", fr: "Aller", de: "Hin" },
  back: { en: "Back", fr: "Retour", de: "Zurück" },
  seatAtCheckIn: { en: "at check-in", fr: "à l’enregistrement", de: "beim Check-in" },
  seats: { en: "Seats", fr: "Sièges", de: "Sitzplätze" },
  seatsGiven: { en: "Seats given at check-in", fr: "Sièges attribués à l’enregistrement", de: "Sitzplätze beim Check-in zugeteilt" },
  free: { en: "Free", fr: "Gratuit", de: "Kostenlos" },
  freeBoth: { en: "Free, on both flights", fr: "Gratuit, sur les deux vols", de: "Kostenlos, auf beiden Flügen" },
  priority: { en: "Priority and fast track", fr: "Accès prioritaire et fast track", de: "Priority und Fast Track" },
  lounge: { en: "Lounge before departure", fr: "Salon avant le départ", de: "Lounge vor dem Abflug" },
  withBusiness: { en: "Included with Business", fr: "Inclus avec Business", de: "Mit Business inbegriffen" },
  withTier: (tier: string) => ({ en: `Included with ${tier}`, fr: `Inclus avec ${tier}`, de: `Mit ${tier} inbegriffen` }),
  beforeOut: { en: "Before the flight out", fr: "Avant le vol aller", de: "Vor dem Hinflug" },
  wholeTrip: { en: "For the whole trip", fr: "Pour tout le voyage", de: "Für die ganze Reise" },
  // Toasts
  offline: {
    en: "You are offline. Reconnect to pay for your trip.",
    fr: "Vous êtes hors ligne. Reconnectez-vous pour payer votre voyage.",
    de: "Sie sind offline. Stellen Sie die Verbindung wieder her, um Ihre Reise zu bezahlen.",
  },
  received: {
    en: "Payment received. We'll confirm your ticket shortly.",
    fr: "Paiement reçu. Nous confirmerons votre billet dans quelques instants.",
    de: "Zahlung eingegangen. Wir bestätigen Ihr Ticket in Kürze.",
  },
  timedOut: {
    en: "The payment timed out before it went through. Nothing was charged. Please try again.",
    fr: "Le paiement a expiré avant d’aboutir. Aucun montant n’a été débité. Veuillez réessayer.",
    de: "Die Zahlung wurde vor dem Abschluss unterbrochen. Es wurde nichts abgebucht. Bitte versuchen Sie es erneut.",
  },
  declined: {
    en: "This fare just sold out or your card was declined. Try another way to pay.",
    fr: "Ce tarif vient d’être épuisé ou votre carte a été refusée. Essayez un autre moyen de paiement.",
    de: "Dieser Tarif ist soeben ausverkauft oder Ihre Karte wurde abgelehnt. Versuchen Sie eine andere Zahlungsart.",
  },
} satisfies Words;

const submitting = ref(false);
// A failed Pay is said where the eye is, as an error toast over the bottom of the screen; the page
// stays as it was so another way to pay is one tap away (owner, 2026-12-12).
const fail = (message: string) => studio.showToast(message, "error");

const trip = ensureTrip(props.data);
const legs = computed(() => tripLegs(trip));
const price = computed(() => tripPrice(trip, props.data.traveler));
const totalUsd = computed(() => price.value.total);
const payMethod = computed(() => props.data.interactions.paymentMethod);
const payWalletLabel = computed(() =>
  studio.os.platform.value === "android" ? "Google Pay" : "Apple Pay",
);

const cabinName = (leg: TripLeg) => leg.cabin[0].toUpperCase() + leg.cabin.slice(1);
const seatsOf = (key: LegKey) => trip.seats[key].filter(Boolean).join(", ");
const TITLE_TEXT: Record<string, Text> = {
  Ms: { en: "Ms", fr: "Mme", de: "Frau" },
  Mr: { en: "Mr", fr: "M.", de: "Herr" },
  Mx: { en: "Mx", fr: "Mx", de: "Divers" },
};
const titleText = (v: string) => t(TITLE_TEXT[v] ?? v);
const maskPassport = (n: string) => (n.length > 4 ? `${n.slice(0, 2)}•••${n.slice(-3)}` : n);
const initials = (p: { firstName: string; lastName: string }) => `${p.firstName[0] ?? ""}${p.lastName[0] ?? ""}`.toUpperCase();

const out = computed(() => legs.value[0]?.leg.flight);
const tripNote = computed(() => {
  const n = trip.passengers.length;
  return `${t(legs.value.length > 1 ? words.roundTrip : words.oneWay)} · ${t(words.adults(n))}`;
});

const mealIcon: Record<MealId, string> = { standard: "meal", vegetarian: "leaf", vegan: "sprout", "gluten-free": "gluten-free", alpine: "cloche" };
const coverIcon: Record<InsuranceId, string> = { none: "shield-off", travel: "shield", full: "shield-check" };

interface Extra {
  icon: string;
  title: string;
  note: string;
  /** A price when it was added; empty when the fare includes it. */
  amount: number;
}
/** What rides along with the tickets: what the fare includes, then anything added, each with its price. */
const extras = computed(() => {
  const rows: Extra[] = [];
  const amount = (id: string) => price.value.lines.find((l) => l.id === id)?.amount ?? 0;
  const perFlight = t(legs.value.length > 1 ? words.onEach : words.onThe);
  // The two fares can carry different bags, so each flight is named when they differ.
  const same = legs.value.every(({ leg }) => leg.fare.bagNote.en === legs.value[0].leg.fare.bagNote.en);
  if (same && legs.value[0]) {
    const fare = legs.value[0].leg.fare;
    rows.push({ icon: fare.bags ? "bag" : "cabin-bag", title: studio.t(fare.bagNote), note: t(words.inFare(fare.name)), amount: 0 });
  } else {
    for (const { leg } of legs.value) {
      rows.push({ icon: leg.fare.bags ? "bag" : "cabin-bag", title: studio.t(leg.fare.bagNote), note: `${leg.flight.origin} – ${leg.flight.destination} · ${leg.fare.name}`, amount: 0 });
    }
  }
  if (trip.extraBags) {
    rows.push({ icon: "bag-plus", title: t(words.extraBags(trip.extraBags)), note: perFlight, amount: amount("bags") });
  }
  if (trip.sports) rows.push({ icon: "sports", title: t(words.sports), note: perFlight, amount: amount("sports") });
  const anySeat = legs.value.some(({ key }) => seatsOf(key));
  const seated = legs.value.map(({ key }) => `${t(key === "outbound" ? words.out : words.back)} ${seatsOf(key) || t(words.seatAtCheckIn)}`);
  rows.push({
    icon: "seat",
    title: anySeat ? t(words.seats) : t(words.seatsGiven),
    note: anySeat ? seated.join(" · ") : t(legs.value.length > 1 ? words.freeBoth : words.free),
    amount: amount("seats"),
  });
  const meal = MEALS.find((m) => m.id === trip.meal);
  if (meal) rows.push({ icon: mealIcon[meal.id], title: studio.t({ en: `${meal.name.en} meal`, fr: `Repas · ${meal.name.fr}`, de: `Menü · ${meal.name.de}` }), note: perFlight, amount: amount("meal") });
  if (trip.priority) rows.push({ icon: "priority", title: t(words.priority), note: perFlight, amount: amount("priority") });
  if (loungeIncluded(trip, props.data.traveler)) {
    rows.push({ icon: "lounge", title: t(words.lounge), note: trip.outbound?.cabin === "business" ? t(words.withBusiness) : t(words.withTier(props.data.traveler.tier)), amount: 0 });
  } else if (trip.lounge) {
    rows.push({ icon: "lounge", title: t(words.lounge), note: t(words.beforeOut), amount: amount("lounge") });
  }
  const cover = INSURANCE.find((i) => i.id === trip.insurance);
  if (cover && cover.id !== "none") rows.push({ icon: coverIcon[cover.id], title: studio.t(cover.name), note: t(words.wholeTrip), amount: amount("insurance") });
  return rows;
});

/** What happens if plans change. The fare is named once, beside the heading, when both flights share it. */
const sameFare = computed(() => legs.value.every((l) => l.leg.fare.id === legs.value[0]?.leg.fare.id));
const conditions = computed(() => {
  const seen = new Set<string>();
  const rows: { icon: string; title: string; note: string }[] = [];
  for (const { leg } of legs.value) {
    if (seen.has(leg.fare.id)) continue;
    seen.add(leg.fare.id);
    const which = sameFare.value ? "" : `${leg.flight.origin} – ${leg.flight.destination} · ${leg.fare.name}`;
    rows.push({ icon: "change", title: studio.t(leg.fare.changeNote), note: which });
    rows.push({ icon: "refund", title: studio.t(leg.fare.refundNote), note: which });
  }
  return rows;
});

function setPayMethod(method: "apple-pay" | "card-8841") {
  studio.editPreviewData((cur) => {
    cur.interactions.paymentMethod = method;
  });
}

const boardingAt = (depart: string) => {
  const m = Number(depart.slice(0, 2)) * 60 + Number(depart.slice(3)) - 40;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** One ticket per flight, sharing a booking reference. The flight back is listed after the flight out. */
function buildBookings(pnr: string, status: "issued" | "pending", opId?: string): MeridianBooking[] {
  const stamp = Date.now();
  const returnShare = trip.ret ? trip.ret.fare.price * trip.passengers.length : 0;
  return legs.value.map(({ key, leg }, i) => {
    const today = leg.flight.dateLabel === TODAY;
    return {
      id: `bk-${status === "pending" ? "pending-" : ""}${stamp}-${i}`,
      pnr,
      flightNumber: leg.flight.flightNumber,
      origin: leg.flight.origin,
      originCity: leg.flight.originCity,
      originTerminal: leg.flight.originTerminal,
      destination: leg.flight.destination,
      destinationCity: leg.flight.destinationCity,
      destinationTerminal: leg.flight.destinationTerminal,
      dateLabel: today ? `Today · ${leg.flight.dateLabel}` : leg.flight.dateLabel,
      departTime: leg.flight.departTime,
      arriveTime: leg.flight.arriveTime,
      nextDay: leg.flight.nextDay,
      duration: leg.flight.duration,
      aircraft: leg.flight.aircraft,
      cabin: leg.cabin,
      seat: trip.seats[key][0] || suggestSeat(leg, props.data.traveler.seatPreference, []),
      gate: status === "pending" ? "TBD" : key === "outbound" ? "E24" : "B36",
      boardingTime: boardingAt(leg.flight.departTime),
      boardingGroup: leg.cabin === "business" || trip.priority ? "Group 1" : "Group 2",
      sequenceNo: key === "outbound" ? "028" : "041",
      status: status === "pending" ? "pending" : today ? "checkin-open" : "confirmed",
      totalUsd: key === "outbound" ? totalUsd.value - returnShare : returnShare,
      pendingOpId: opId,
    };
  });
}

async function issueTicket() {
  if (submitting.value) return;

  if (studio.os.isOffline.value) {
    fail(t(words.offline));
    return;
  }

  submitting.value = true;
  const pnr = `MR${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const captured = { pnr, total: totalUsd.value };

  const result = await studio.runOperation<typeof captured, MeridianBooking[]>({
    scope: "booking",
    capture: () => captured,
    apply(cur, input) {
      const made = buildBookings(input.pnr, "issued");
      cur.bookings.unshift(...made);
      cur.traveler.miles += Math.round(input.total * 3);
      return made;
    },
    pending(cur, input) {
      const opId = `pending-mr-${Date.now()}`;
      cur.bookings.unshift(...buildBookings(input.pnr, "pending", opId));
      return {
        id: opId,
        scope: "booking",
        label: `Issue tickets ${input.pnr}`,
      };
    },
  });

  submitting.value = false;
  if (result.status === "cancelled") return;

  if (result.status === "applied" && result.result) {
    const [out, back] = result.result;
    meridianSession.selectedBookingId = out.id;
    meridianSession.lastBooked = {
      status: "confirmed",
      bookingId: out.id,
      pnr: out.pnr,
      flightNumber: out.flightNumber,
      origin: out.origin,
      destination: out.destination,
      dateLabel: out.dateLabel,
      seat: out.seat,
      cabin: out.cabin,
      totalUsd: captured.total,
      returnFlightNumber: back?.flightNumber,
      returnDateLabel: back?.dateLabel,
      travellers: trip.passengers.length,
    };
    // The ticket's push and the payment toast come with Ticket issued's arrival (arrivals.ts).
    emit("action", { id: "booking-issued" });
    return;
  }

  if (result.status === "pending") {
    studio.showToast(t(words.received));
    emit("action", { id: "open-trips" });
    return;
  }

  fail(
    result.outcome === "network-error"
      ? t(words.timedOut)
      : t(words.declined),
  );
}
</script>

<template>
  <div class="mvb-page">
    <BookingHeader :title="t(words.header)" :step="4" />

    <div class="mvb-body">
      <!-- The trip, drawn as a trip is drawn in Trips: where to, then each flight in the order it is flown -->
      <section v-if="out" class="mvb-card mv-trip" :aria-label="t(words.yourTrip)">
        <div
          class="mv-trip-photo"
          :style="{ backgroundImage: `linear-gradient(180deg, transparent 30%, var(--app-color-photo-overlay)), url(${cityPhoto(out.destination)})` }"
        >
          <strong>{{ t(words.route(place(out.originCity), place(out.destinationCity))) }}</strong>
          <span>{{ tripNote }}</span>
        </div>

        <div v-for="{ key, leg } in legs" :key="key" class="mv-leg mv-num">
          <p class="mv-leg-head">
            <span><b>{{ t(key === "outbound" ? words.flightOut : words.flightBack) }}</b> · {{ shortDay(leg.flight.dateLabel, lang) }}</span>
            <button type="button" class="mvb-link" @click="studio.returnToRoute(key === 'outbound' ? 'flight-results' : 'return-results')">
              {{ t(words.change) }}
            </button>
          </p>
          <div class="mv-leg-route">
            <span>
              <strong>{{ leg.flight.departTime }}</strong>
              <small>{{ leg.flight.origin }} · {{ place(leg.flight.originCity) }}</small>
            </span>
            <span class="mv-leg-way">
              <i /><MeridianIcon role="plane" :size="18" :stroke-width="1" filled /><i />
              <small>{{ flightTime(leg.flight.duration) }} · <em>{{ t(words.nonstop) }}</em></small>
            </span>
            <span class="mv-leg-to">
              <strong>{{ leg.flight.arriveTime }}<sup v-if="leg.flight.nextDay">+1</sup></strong>
              <small>{{ place(leg.flight.destinationCity) }} · {{ leg.flight.destination }}</small>
            </span>
          </div>
          <dl class="mvb-facts">
            <div><dt>{{ t(words.flight) }}</dt><dd>{{ leg.flight.flightNumber }}</dd></div>
            <div><dt>{{ cabinName(leg) }}</dt><dd>{{ leg.fare.name }}</dd></div>
            <div><dt>{{ t(words.seat) }}</dt><dd>{{ seatsOf(key) || t(words.atCheckIn) }}</dd></div>
          </dl>
        </div>
      </section>

      <section class="mvb-sec">
        <h2>
          {{ t(words.travellers) }}
          <button type="button" class="mvb-link" @click="studio.returnToRoute('passenger-details')">{{ t(words.edit) }}</button>
        </h2>
        <div class="mvb-card">
          <div v-for="(p, i) in trip.passengers" :key="i" class="mvb-row">
            <i class="mvb-ico">{{ initials(p) }}</i>
            <span class="mvb-copy">
              <strong>{{ titleText(p.title) }} {{ p.firstName }} {{ p.lastName }}</strong>
              <small class="mv-num">{{ t(words.adultPassport(maskPassport(p.passport))) }}</small>
            </span>
          </div>
          <div class="mvb-row">
            <i class="mvb-ico"><MeridianIcon role="mail" :size="20" /></i>
            <span class="mvb-copy">
              <strong>{{ trip.contact.email }}</strong>
              <small class="mv-num">{{ t(words.ticketsSent(trip.contact.phone)) }}</small>
            </span>
          </div>
        </div>
      </section>

      <section class="mvb-sec">
        <h2>
          {{ t(words.withTickets) }}
          <button type="button" class="mvb-link" @click="studio.returnToRoute('trip-extras')">{{ t(words.edit) }}</button>
        </h2>
        <div class="mvb-card">
          <div v-for="row in extras" :key="row.icon + row.title" class="mvb-row">
            <i class="mvb-ico" :class="{ 'mvb-on': row.amount }"><MeridianIcon :role="row.icon" :size="20" /></i>
            <span class="mvb-copy">
              <strong class="mv-num">{{ row.title }}</strong>
              <small class="mv-num">{{ row.note }}</small>
            </span>
            <span v-if="row.amount" class="mvb-end">{{ usd(row.amount) }}</span>
            <span v-else class="mvb-end mvb-in" :aria-label="t(words.included)"><MeridianIcon role="check" :size="18" :stroke-width="2.4" /></span>
          </div>
        </div>
      </section>

      <section class="mvb-sec">
        <h2>{{ t(words.ifPlans) }} <small v-if="sameFare && legs[0]">{{ t(words.fareOf(legs[0].leg.fare.name)) }}</small></h2>
        <div class="mvb-card">
          <div v-for="c in conditions" :key="c.icon + c.note" class="mvb-row">
            <i class="mvb-ico"><MeridianIcon :role="c.icon" :size="20" /></i>
            <span class="mvb-copy">
              <strong class="mv-num">{{ c.title }}</strong>
              <small v-if="c.note">{{ c.note }}</small>
            </span>
          </div>
        </div>
      </section>

      <!-- The price, as a receipt -->
      <section class="mvb-sec" :aria-label="t(words.price)">
        <h2>{{ t(words.price) }} <small>{{ t(words.priceNote) }}</small></h2>
        <div class="mvb-card mv-receipt">
          <div class="mvb-lines">
            <div v-for="line in price.lines" :key="line.id" class="mvb-line">
              <span>{{ studio.t(line.label) }}</span>
              <span>{{ usd(line.amount) }}</span>
            </div>
            <div class="mvb-line mvb-line-total">
              <span>{{ t(words.total) }}</span>
              <strong>{{ usd(totalUsd) }}</strong>
            </div>
          </div>
        </div>
      </section>

      <section class="mvb-sec">
        <h2>{{ t(words.payWith) }}</h2>
        <div class="mvb-card" role="radiogroup" :aria-label="t(words.payWith)">
          <button type="button" class="mvb-row" role="radio" :aria-checked="payMethod === 'apple-pay'" @click="setPayMethod('apple-pay')">
            <i class="mvb-ico" :class="{ 'mvb-on': payMethod === 'apple-pay' }"><MeridianIcon role="wallet" :size="20" /></i>
            <span class="mvb-copy">
              <strong>{{ payWalletLabel }}</strong>
              <small>{{ t(words.confirmPhone) }}</small>
            </span>
            <i class="mvb-radio" :class="{ 'mvb-on': payMethod === 'apple-pay' }" />
          </button>
          <button type="button" class="mvb-row" role="radio" :aria-checked="payMethod === 'card-8841'" @click="setPayMethod('card-8841')">
            <i class="mvb-ico" :class="{ 'mvb-on': payMethod === 'card-8841' }"><MeridianIcon role="card" :size="20" /></i>
            <span class="mvb-copy">
              <strong class="mv-num">{{ t(words.mastercard) }}</strong>
              <small>{{ t(words.savedCard) }}</small>
            </span>
            <i class="mvb-radio" :class="{ 'mvb-on': payMethod === 'card-8841' }" />
          </button>
        </div>
      </section>


      <p class="mv-legal">{{ t(words.legal) }}</p>
    </div>

    <BookingBar
      :data="data"
      :next="t(submitting ? words.paying : words.payBook)"
      :loading="submitting"
      @next="void issueTicket()"
    />
  </div>
</template>

<style scoped>
/* ---- The trip: the destination's photograph, then the flights (the card Trips uses, without its shadow) */
.mv-trip-photo {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 132px;
  padding: 0 var(--app-space-16) var(--app-space-12);
  background-size: cover;
  background-position: center;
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
  display: grid;
  gap: var(--app-space-12);
  padding: var(--app-space-8) var(--app-space-16) var(--app-space-16);
}
.mv-leg + .mv-leg {
  border-top: 1px solid var(--app-color-border-subtle);
}
.mv-leg-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-12);
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.mv-leg-head b {
  font-weight: 600;
  color: var(--app-color-text);
}
/* The flight: its two times set large, the way there drawn between them. */
.mv-leg-route {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: var(--app-space-12);
}
.mv-leg-route > span {
  display: grid;
  gap: var(--app-space-2);
}
.mv-leg-route strong {
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
}
.mv-leg-route sup {
  font: var(--app-font-caption-small);
  letter-spacing: 0;
}
.mv-leg-route small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-leg-to {
  justify-items: end;
  text-align: right;
}
.mv-leg-way {
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  column-gap: var(--app-space-4);
  min-height: 30px;
  color: var(--app-color-text);
}
.mv-leg-way i {
  height: 1px;
  background: var(--app-color-background-neutral-strong);
}
.mv-leg-way svg {
  transform: rotate(90deg);
}
.mv-leg-way small {
  grid-column: 1 / -1;
  text-align: center;
  white-space: nowrap;
}
.mv-leg-way em {
  font-style: normal;
  font-weight: 600;
  color: var(--app-color-text);
}

.mv-receipt {
  padding: var(--app-space-16);
}

.mv-legal {
  padding: 0 var(--app-space-4);
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
</style>
