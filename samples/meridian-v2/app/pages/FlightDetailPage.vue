<script setup lang="ts">
import { computed } from "vue";
import { AppBottomBar } from "../../../../src/platform/app/AppBottomBar";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianBooking, MeridianData } from "../data/types";
import { meridianSession } from "../data/session";
import { useStudioContext } from "../../../../src/platform/app/context";
import { cityPhoto } from "../data/photos";
import { dayText } from "../data/schedule";
import { SEAT_POSITION } from "../data/trip";
import { useText, type Text, type Words } from "../i18n";
import {
  MeridianAircraftArt,
  MeridianButton,
  MeridianIcon,
  MeridianLogo,
} from "../../design-system/components";

defineOptions({ name: "MeridianFlightDetailPage" });

const props = defineProps<{ data: MeridianData }>();
const studio = useStudioContext();
const { t, lang, place, flightTime } = useText();
const emit = defineEmits<{ action: [action: ScreenAction] }>();

const words = {
  statusCheckinOpen: { en: "Check-in open", fr: "Enregistrement ouvert", de: "Check-in offen" },
  statusCheckedIn: { en: "Checked in", fr: "Enregistré", de: "Eingecheckt" },
  statusBoarding: { en: "Boarding now", fr: "Embarquement en cours", de: "Boarding läuft" },
  statusBoarded: { en: "Boarded", fr: "Embarqué", de: "An Bord" },
  statusPending: { en: "Pending confirmation", fr: "En attente de confirmation", de: "Bestätigung ausstehend" },
  statusFlown: { en: "Flown", fr: "Effectué", de: "Geflogen" },
  statusConfirmed: { en: "Confirmed", fr: "Confirmé", de: "Bestätigt" },
  route: (from: string, to: string) => ({ en: `${from} to ${to}`, fr: `${from} – ${to}`, de: `${from} – ${to}` }),
  concourse: (c: string) => ({ en: `Concourse ${c}`, fr: `Zone ${c}`, de: `Concourse ${c}` }),
  gate: { en: "Gate", fr: "Porte", de: "Gate" },
  boards: { en: "Boards", fr: "Embarquement", de: "Boarding" },
  group: { en: "Group", fr: "Groupe", de: "Gruppe" },
  seat: { en: "Seat", fr: "Siège", de: "Sitzplatz" },
  yourDay: { en: "Your day", fr: "Votre journée", de: "Ihr Reisetag" },
  scanKiosk: {
    en: "Scan a kiosk or lounge code",
    fr: "Scanner un code de borne ou de salon",
    de: "Code eines Automaten oder einer Lounge scannen",
  },
  seatTitle: (seat: string, position: Text) => ({
    en: `Seat ${seat} · ${position.en}`,
    fr: `Siège ${seat} · ${position.fr}`,
    de: `Sitzplatz ${seat} · ${position.de}`,
  }),
  changeSeat: { en: "Change seat", fr: "Changer de siège", de: "Sitzplatz ändern" },
  ticket: { en: "Ticket", fr: "Billet", de: "Ticket" },
  traveller: { en: "Traveller", fr: "Voyageur", de: "Reisender" },
  cabin: { en: "Cabin", fr: "Cabine", de: "Kabine" },
  bag: { en: "Bag", fr: "Bagage", de: "Gepäckstück" },
  notTagged: { en: "Not tagged yet", fr: "Pas encore étiqueté", de: "Noch nicht etikettiert" },
  lounge: { en: "Lounge", fr: "Salon", de: "Lounge" },
  loungeIncluded: { en: "Included with Gold", fr: "Inclus avec Gold", de: "Mit Gold inklusive" },
  reference: { en: "Booking reference", fr: "Référence de réservation", de: "Buchungsreferenz" },
  showPass: { en: "Show boarding pass", fr: "Afficher la carte d’embarquement", de: "Bordkarte anzeigen" },
  checkIn: { en: "Check in", fr: "S’enregistrer", de: "Einchecken" },
  // The day, step by step
  stepCheckIn: { en: "Check in", fr: "Enregistrement", de: "Check-in" },
  doneOnline: { en: "Done online", fr: "Effectué en ligne", de: "Online erledigt" },
  onlineUntil: {
    en: "Online, until 1 hour before departure",
    fr: "En ligne, jusqu’à 1 heure avant le départ",
    de: "Online, bis 1 Stunde vor Abflug",
  },
  stepBagDrop: { en: "Bag drop", fr: "Dépôt des bagages", de: "Gepäckabgabe" },
  stepSecurity: { en: "Security", fr: "Contrôle de sûreté", de: "Sicherheitskontrolle" },
  stepGate: (gate: string) => ({ en: `Gate ${gate}`, fr: `Porte ${gate}`, de: `Gate ${gate}` }),
  boardsAt: (time: string, walk: Text) => ({
    en: `Boards ${time} · ${walk.en}`,
    fr: `Embarquement ${time} · ${walk.fr}`,
    de: `Boarding ${time} · ${walk.de}`,
  }),
  stepArrive: (time: string) => ({ en: `Arrive ${time}`, fr: `Arrivée ${time}`, de: `Ankunft ${time}` }),
  bagsAt: (terminal: Text, belt: Text) => ({
    en: `${terminal.en} · bags at ${belt.en}`,
    fr: `${terminal.fr} · bagages au ${belt.fr.toLowerCase()}`,
    de: `${terminal.de} · Gepäck am ${belt.de}`,
  }),
  beltN: (n: string) => ({ en: `Belt ${n}`, fr: `Tapis ${n}`, de: `Band ${n}` }),
  // The seat
  layoutMain: { en: "3–3 Main Cabin", fr: "3–3 Cabine principale", de: "3–3 Hauptkabine" },
  layoutBiz: { en: "2–2 Business", fr: "2–2 Business", de: "2–2 Business" },
  zoneForward: { en: "Forward cabin", fr: "Cabine avant", de: "Vordere Kabine" },
  zoneExit: { en: "Over-wing exit", fr: "Sortie de secours au-dessus de l’aile", de: "Notausgang über dem Flügel" },
  zoneOverWing: { en: "Over wing", fr: "Au niveau de l’aile", de: "Über dem Flügel" },
  zoneAhead: { en: "Ahead of wing", fr: "Avant l’aile", de: "Vor dem Flügel" },
} satisfies Words;

interface AirportGuide {
  airportName: string;
  checkinArea: Text;
  securityInfo: Text;
  walkToGate: Text;
  arrivalTerminalLabel: Text;
  baggageCarousel: Text;
}

const belt = (en: string, fr: string, de: string) => (n: string): Text => ({
  en: `${en} ${n}`,
  fr: `${fr} ${n}`,
  de: `${de} ${n}`,
});

const AIRPORT_GUIDES: Record<string, AirportGuide> = {
  ZRH: {
    airportName: "Zurich Airport",
    checkinArea: {
      en: "Check-in 2 · Counters 14–22 (Self bag-drop)",
      fr: "Enregistrement 2 · Comptoirs 14–22 (dépôt bagages en libre-service)",
      de: "Check-in 2 · Schalter 14–22 (Self-Bag-Drop)",
    },
    securityInfo: {
      en: "Level 1 Fast Track · Skymetro to Concourse",
      fr: "Niveau 1 Fast Track · Skymetro vers la zone d’embarquement",
      de: "Ebene 1 Fast Track · Skymetro zum Concourse",
    },
    walkToGate: {
      en: "6 min after security",
      fr: "6 min après le contrôle de sûreté",
      de: "6 Min. nach der Sicherheitskontrolle",
    },
    arrivalTerminalLabel: { en: "Arrival 2 · Concourse E", fr: "Arrivée 2 · Zone E", de: "Ankunft 2 · Concourse E" },
    baggageCarousel: belt("Belt", "Tapis", "Band")("2"),
  },
  LHR: {
    airportName: "London Heathrow",
    checkinArea: {
      en: "Terminal 2 · Zone B, Desks B12–B18",
      fr: "Terminal 2 · Zone B, comptoirs B12–B18",
      de: "Terminal 2 · Zone B, Schalter B12–B18",
    },
    securityInfo: {
      en: "North Fast Track · Level 5",
      fr: "Fast Track Nord · Niveau 5",
      de: "Fast Track Nord · Ebene 5",
    },
    walkToGate: {
      en: "8 min to B-gates",
      fr: "8 min jusqu’aux portes B",
      de: "8 Min. zu den B-Gates",
    },
    arrivalTerminalLabel: {
      en: "Terminal 2 (The Queen's Terminal)",
      fr: "Terminal 2 (The Queen’s Terminal)",
      de: "Terminal 2 (The Queen’s Terminal)",
    },
    baggageCarousel: belt("Carousel", "Tapis", "Gepäckband")("4"),
  },
  CDG: {
    airportName: "Paris Charles de Gaulle",
    checkinArea: {
      en: "Terminal 1 · Hall 3, Desks 30–36",
      fr: "Terminal 1 · Hall 3, comptoirs 30–36",
      de: "Terminal 1 · Halle 3, Schalter 30–36",
    },
    securityInfo: {
      en: "Access No. 1 Priority · Satellite 2",
      fr: "Accès n° 1 Priority · Satellite 2",
      de: "Zugang Nr. 1 Priority · Satellit 2",
    },
    walkToGate: { en: "7 min walk", fr: "7 min à pied", de: "7 Min. zu Fuss" },
    arrivalTerminalLabel: {
      en: "Terminal 1 · Arrivals Level",
      fr: "Terminal 1 · Niveau Arrivées",
      de: "Terminal 1 · Ankunftsebene",
    },
    baggageCarousel: belt("Belt", "Tapis", "Band")("6"),
  },
  MXP: {
    airportName: "Milan Malpensa",
    checkinArea: {
      en: "Terminal 1 · Area 8, Desks 81–88",
      fr: "Terminal 1 · Zone 8, comptoirs 81–88",
      de: "Terminal 1 · Bereich 8, Schalter 81–88",
    },
    securityInfo: {
      en: "ViaMilano Fast Track · Schengen",
      fr: "Fast Track ViaMilano · Schengen",
      de: "ViaMilano Fast Track · Schengen",
    },
    walkToGate: { en: "5 min walk", fr: "5 min à pied", de: "5 Min. zu Fuss" },
    arrivalTerminalLabel: {
      en: "Terminal 1 · Arrivals A",
      fr: "Terminal 1 · Arrivées A",
      de: "Terminal 1 · Ankunft A",
    },
    baggageCarousel: belt("Belt", "Tapis", "Band")("3"),
  },
  AMS: {
    airportName: "Amsterdam Schiphol",
    checkinArea: {
      en: "Departure Hall 1 · Row 6",
      fr: "Hall des départs 1 · Rangée 6",
      de: "Abflughalle 1 · Reihe 6",
    },
    securityInfo: {
      en: "Priority Security · Pier B",
      fr: "Contrôle de sûreté Priority · Jetée B",
      de: "Priority-Sicherheitskontrolle · Pier B",
    },
    walkToGate: { en: "6 min walk", fr: "6 min à pied", de: "6 Min. zu Fuss" },
    arrivalTerminalLabel: {
      en: "Arrivals Hall 1 · Pier B",
      fr: "Hall des arrivées 1 · Jetée B",
      de: "Ankunftshalle 1 · Pier B",
    },
    baggageCarousel: belt("Belt", "Tapis", "Band")("5"),
  },
  JFK: {
    airportName: "New York JFK",
    checkinArea: {
      en: "Terminal 4 · Row 5, Counters 1–8",
      fr: "Terminal 4 · Rangée 5, comptoirs 1–8",
      de: "Terminal 4 · Reihe 5, Schalter 1–8",
    },
    securityInfo: {
      en: "Priority Lane · Concourse B",
      fr: "Voie Priority · Zone B",
      de: "Priority-Spur · Concourse B",
    },
    walkToGate: { en: "10 min walk", fr: "10 min à pied", de: "10 Min. zu Fuss" },
    arrivalTerminalLabel: {
      en: "Terminal 4 · International Arrivals",
      fr: "Terminal 4 · Arrivées internationales",
      de: "Terminal 4 · Internationale Ankunft",
    },
    baggageCarousel: belt("Carousel", "Tapis", "Gepäckband")("7"),
  },
};

const booking = computed<MeridianBooking | undefined>(
  () =>
    props.data.bookings.find((b) => b.id === meridianSession.selectedBookingId) ??
    props.data.bookings[0],
);

const originGuide = computed<AirportGuide>(() => {
  const code = booking.value?.origin ?? "ZRH";
  return AIRPORT_GUIDES[code] ?? AIRPORT_GUIDES.ZRH;
});

const destGuide = computed<AirportGuide>(() => {
  const code = booking.value?.destination ?? "LHR";
  return AIRPORT_GUIDES[code] ?? AIRPORT_GUIDES.LHR;
});

const seatMeta = computed(() => {
  const b = booking.value;
  if (!b) return { position: SEAT_POSITION.Window, zone: words.zoneForward, layout: words.layoutMain };
  const row = Number.parseInt(b.seat, 10) || 6;
  const col = b.seat.slice(-1).toUpperCase();
  const isBiz = b.cabin === "business";
  const position =
    col === "A" || col === "F" || (isBiz && col === "E")
      ? "Window"
      : col === "C" || col === "D" || (isBiz && col === "B")
        ? "Aisle"
        : "Middle";
  const zone = isBiz
    ? words.zoneForward
    : row === 7
      ? words.zoneExit
      : row >= 8
        ? words.zoneOverWing
        : words.zoneAhead;
  const layout = isBiz ? words.layoutBiz : words.layoutMain;
  return { position: SEAT_POSITION[position], zone, layout };
});

const steps = computed(() => {
  const b = booking.value;
  if (!b) return [];
  const checkedIn =
    b.status === "checked-in" ||
    b.status === "boarding" ||
    b.status === "boarded" ||
    b.status === "completed";
  const boarded = b.status === "boarded" || b.status === "completed";
  return [
    { label: "Booked", done: b.status !== "pending", active: b.status === "confirmed" },
    { label: "Check-in", done: checkedIn, active: b.status === "checkin-open" },
    {
      label: "Bag drop",
      done: Boolean(b.baggageTag) || boarded,
      active: checkedIn && !b.baggageTag && !boarded,
    },
    { label: "Boarded", done: boarded, active: b.status === "boarding" },
  ];
});

const isLive = computed(() => {
  const s = booking.value?.status;
  return s === "checkin-open" || s === "checked-in" || s === "boarding";
});

const statusText = computed(() => {
  const s = booking.value?.status;
  if (s === "checkin-open") return t(words.statusCheckinOpen);
  if (s === "checked-in") return t(words.statusCheckedIn);
  if (s === "boarding") return t(words.statusBoarding);
  if (s === "boarded") return t(words.statusBoarded);
  if (s === "pending") return t(words.statusPending);
  if (s === "completed") return t(words.statusFlown);
  return t(words.statusConfirmed);
});

/** The day as one ordered list: each step says where to go, and whether it is done or next. */
const day = computed(() => {
  const b = booking.value;
  if (!b) return [];
  const [, checkin, bagDrop, boarded] = steps.value;
  const flown = b.status === "completed";
  const belt = b.baggageTag ? words.beltN(b.baggageTag.belt) : destGuide.value.baggageCarousel;
  return [
    {
      label: t(words.stepCheckIn),
      where: t(checkin.done ? words.doneOnline : words.onlineUntil),
      done: checkin.done,
      now: checkin.active,
    },
    { label: t(words.stepBagDrop), where: t(originGuide.value.checkinArea), done: bagDrop.done, now: bagDrop.active },
    { label: t(words.stepSecurity), where: t(originGuide.value.securityInfo), done: boarded.done, now: false },
    {
      label: t(words.stepGate(b.gate)),
      where: t(words.boardsAt(b.boardingTime, originGuide.value.walkToGate)),
      done: boarded.done,
      now: boarded.active,
    },
    {
      label: t(words.stepArrive(b.arriveTime)),
      where: t(words.bagsAt(destGuide.value.arrivalTerminalLabel, belt)),
      done: flown,
      now: false,
    },
  ];
});

function canShowPass(b: MeridianBooking): boolean {
  return b.status === "checked-in" || b.status === "boarding" || b.status === "boarded";
}

function openCabinMap(b: MeridianBooking) {
  meridianSession.selectedCabin = b.cabin;
  meridianSession.selectedSeat = b.seat;
  emit("action", { id: "open-seat-map", payload: { bookingId: b.id } });
}
</script>

<template>
  <div v-if="booking" class="mv-detail">
    <!-- Where and when: the destination, then the flight in one row -->
    <div
      class="mv-photo"
      :style="{ backgroundImage: `linear-gradient(180deg, transparent 25%, var(--app-color-photo-overlay)), url(${cityPhoto(booking.destination)})` }"
    >
      <MeridianLogo class="mv-photo-logo" lockup :size="13.5" />
      <p class="mv-num">
        <i v-if="isLive" class="mv-dot" />{{ statusText }} · {{ dayText(booking.dateLabel, lang) }} · {{ booking.flightNumber.replace(" ", "\u00a0") }}
      </p>
      <h1>{{ t(words.route(place(booking.originCity), place(booking.destinationCity))) }}</h1>
    </div>

    <section class="mv-route mv-num">
      <div class="mv-codes">
        <strong>{{ booking.origin }}</strong>
        <MeridianAircraftArt mode="route-arc" tone="light" :progress="booking.status === 'boarded' ? 0.85 : 0.48" />
        <strong>{{ booking.destination }}</strong>
      </div>
      <div class="mv-times">
        <span><b>{{ booking.departTime }}</b> · {{ t(words.concourse(booking.originTerminal)) }}</span>
        <span>{{ flightTime(booking.duration) }}</span>
        <span>
          {{ booking.destinationTerminal }} ·
          <b>{{ booking.arriveTime }}<sup v-if="booking.nextDay">+1</sup></b>
        </span>
      </div>
      <p v-if="booking.delayNote" class="mv-alert">
        <MeridianIcon role="clock" :size="16" />
        <span>{{ studio.t(booking.delayNote) }}</span>
      </p>
    </section>

    <dl class="mv-now mv-num">
      <div><dt>{{ t(words.gate) }}</dt><dd>{{ booking.gate }}</dd></div>
      <div><dt>{{ t(words.boards) }}</dt><dd>{{ booking.boardingTime }}</dd></div>
      <div><dt>{{ t(words.group) }}</dt><dd>{{ booking.boardingGroup.replace(/^Group\s*/i, "") }}</dd></div>
      <div><dt>{{ t(words.seat) }}</dt><dd>{{ booking.seat }}</dd></div>
    </dl>

    <!-- The day, in order: what is done, what is next, and where to go for each -->
    <section class="mv-sec">
      <h2>{{ t(words.yourDay) }}</h2>
      <ol class="mv-steps mv-num">
        <li v-for="s in day" :key="s.label" class="mv-step" :class="{ 'mv-step--done': s.done, 'mv-step--now': s.now }">
          <span class="mv-mark"><MeridianIcon v-if="s.done" role="check" :size="13" :stroke-width="2.6" /></span>
          <div>
            <strong>{{ s.label }}</strong>
            <span>{{ s.where }}</span>
          </div>
        </li>
      </ol>
      <button type="button" class="mv-link" @click="emit('action', { id: 'open-scan' })">
        <MeridianIcon role="tab-scan" :size="18" />
        <span>{{ t(words.scanKiosk) }}</span>
        <MeridianIcon role="disclosure" :size="16" />
      </button>
    </section>

    <!-- The seat, shown on the aircraft -->
    <section class="mv-sec">
      <h2 class="mv-num">{{ t(words.seatTitle(booking.seat, seatMeta.position)) }}</h2>
      <p class="mv-sub mv-num">{{ booking.aircraft }} · {{ t(seatMeta.layout) }} · {{ t(seatMeta.zone) }}</p>
      <MeridianAircraftArt mode="seat-locator" tone="light" :seat="booking.seat" :cabin="booking.cabin" />
      <button
        v-if="booking.status !== 'boarded' && booking.status !== 'completed'"
        type="button"
        class="mv-link"
        @click="openCabinMap(booking)"
      >
        <MeridianIcon role="seat" :size="18" />
        <span>{{ t(words.changeSeat) }}</span>
        <MeridianIcon role="disclosure" :size="16" />
      </button>
    </section>

    <!-- The ticket -->
    <section class="mv-sec">
      <h2>{{ t(words.ticket) }}</h2>
      <div class="mv-rows mv-num">
        <div><span>{{ t(words.traveller) }}</span><strong>{{ data.traveler.name }}</strong></div>
        <div><span>{{ t(words.cabin) }}</span><strong class="mv-cap">{{ booking.cabin }}</strong></div>
        <div>
          <span>{{ t(words.bag) }}</span>
          <strong>
            {{ booking.baggageTag ? `${booking.baggageTag.tagNumber} · ${booking.baggageTag.weightKg} kg` : t(words.notTagged) }}
          </strong>
        </div>
        <div>
          <span>{{ t(words.lounge) }}</span>
          <strong>{{ booking.loungeAccess ? studio.t(booking.loungeAccess.name) : t(words.loungeIncluded) }}</strong>
        </div>
        <div><span>{{ t(words.reference) }}</span><strong>{{ booking.pnr }}</strong></div>
      </div>
    </section>

    <AppBottomBar v-if="booking.status !== 'completed' && booking.status !== 'pending'" fill="surface">
      <div class="mv-bottom-bar">
        <MeridianButton
          v-if="canShowPass(booking)"
          variant="primary"
          size="lg"
          block
          @click="emit('action', { id: 'open-boarding-pass', payload: { bookingId: booking.id } })"
        >
          {{ t(words.showPass) }}
        </MeridianButton>
        <MeridianButton
          v-else
          variant="primary"
          size="lg"
          block
          @click="emit('action', { id: 'start-checkin', payload: { bookingId: booking.id } })"
        >
          {{ t(words.checkIn) }}
        </MeridianButton>
      </div>
    </AppBottomBar>
  </div>
</template>

<style scoped>
.mv-detail {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  padding-bottom: var(--app-space-24);
  background: var(--app-color-surface-page);
}

.mv-photo {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 188px;
  padding: 0 var(--app-space-20) var(--app-space-16);
  background-size: cover;
  background-position: center;
  color: var(--app-color-text-inverse);
}
/* The airline's name on its own photograph, the same corner as on every photo page (owner,
   2026-12-10), with the soft shade that keeps it readable on a pale sky. */
.mv-photo::before {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 96px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--app-color-photo-overlay) 55%, transparent), transparent);
}
.mv-photo-logo {
  position: absolute;
  top: var(--app-space-16);
  left: var(--app-space-20);
}
.mv-photo p {
  display: flex;
  align-items: center;
  font: var(--app-font-subhead);
}
.mv-photo h1 {
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
}
.mv-dot {
  flex: none;
  width: 7px;
  height: 7px;
  margin-right: var(--app-space-8);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-live);
}

.mv-route {
  display: grid;
  gap: var(--app-space-4);
  padding: var(--app-space-16) var(--app-space-20) var(--app-space-12);
}
.mv-codes {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: var(--app-space-12);
}
.mv-codes strong {
  font: var(--app-font-display);
  letter-spacing: var(--app-tracking-display);
}
.mv-times {
  display: flex;
  justify-content: space-between;
  gap: var(--app-space-8);
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-times b {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.mv-times sup {
  font: var(--app-font-caption-small);
}
.mv-alert {
  display: flex;
  align-items: center;
  gap: var(--app-space-8);
  margin-top: var(--app-space-8);
  font: var(--app-font-subhead);
  color: var(--app-color-text-warning);
}

/* What you need right now */
.mv-now {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--app-space-8);
  margin: 0 var(--app-space-20);
  padding: var(--app-space-12) 0;
  border-top: 1px solid var(--app-color-border-subtle);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.mv-now dt {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-now dd {
  margin: 0;
  font: var(--app-font-title-2);
  font-size: 22px;
  line-height: 26px;
}

.mv-sec {
  display: grid;
  gap: var(--app-space-8);
  padding: var(--app-space-24) var(--app-space-20) 0;
}
.mv-sec h2 {
  font: var(--app-font-title-3);
}
.mv-sub {
  margin-top: calc(var(--app-space-4) * -1);
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}

/* The day: a rail of markers. Done is filled, now is ringed, later is hollow. */
.mv-steps {
  display: grid;
  margin: var(--app-space-4) 0 0;
  padding: 0;
  list-style: none;
}
.mv-step {
  position: relative;
  display: grid;
  grid-template-columns: var(--app-space-20) minmax(0, 1fr);
  gap: var(--app-space-12);
  padding-bottom: var(--app-space-16);
}
.mv-step:not(:last-child)::before {
  content: "";
  position: absolute;
  top: var(--app-space-20);
  bottom: 0;
  left: calc(var(--app-space-20) / 2 - 0.5px);
  width: 1px;
  background: var(--app-color-background-neutral-strong);
}
.mv-step--done:not(:last-child)::before {
  background: var(--app-color-background-neutral-bold);
}
.mv-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-space-20);
  height: var(--app-space-20);
  border: 1px solid var(--app-color-border-strong);
  border-radius: var(--app-radius-full);
  color: var(--app-color-text-inverse);
}
.mv-step--done .mv-mark {
  border-color: var(--app-color-border-bold);
  background: var(--app-color-background-neutral-bold);
}
.mv-step--now .mv-mark {
  border: 6px solid var(--app-color-border-bold);
}
.mv-step div {
  display: grid;
  gap: 1px;
}
.mv-step strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text-secondary);
}
.mv-step--done strong,
.mv-step--now strong {
  color: var(--app-color-text);
}
.mv-step span:not(.mv-mark) {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}

.mv-link {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  min-height: var(--app-size-control-md);
  padding: 0;
  border: 0;
  border-top: 1px solid var(--app-color-border-subtle);
  background: transparent;
  font: var(--app-font-body);
  color: var(--app-color-text);
  text-align: left;
}
.mv-link span {
  flex: 1;
}
.mv-link :deep(svg:last-child) {
  color: var(--app-color-text-tertiary);
}

.mv-rows {
  display: grid;
}
.mv-rows div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--app-space-16);
  padding: var(--app-space-12) 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.mv-rows div:last-child {
  border-bottom: 0;
}
.mv-rows span {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.mv-rows strong {
  font: var(--app-font-body-strong);
  text-align: right;
}
.mv-cap {
  text-transform: capitalize;
}

.mv-bottom-bar {
  padding: var(--app-space-12) var(--app-screen-margin) var(--app-space-8);
}
</style>
