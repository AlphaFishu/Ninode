<script setup lang="ts">
import { computed } from "vue";
import { AppBottomBar } from "../../../../src/platform/app/AppBottomBar";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianData } from "../data/types";
import { meridianSession } from "../data/session";
import { meridianPhotos } from "../data/photos";
import { routeFacts } from "../data/schedule";
import { useText, type Words } from "../i18n";
import { MeridianBarcode, MeridianButton, MeridianIcon, MeridianLogo, MeridianRouteMap } from "../../design-system/components";

defineOptions({ name: "MeridianBoardedConfirmedPage" });

const props = defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const { t, count, place, flightTime } = useText();
const words = {
  scannedAt: (gate: string, at: string) => ({
    en: `Scanned at gate ${gate} · ${at}`,
    fr: `Scanné à la porte ${gate} · ${at}`,
    de: `Am Gate ${gate} gescannt · ${at}`,
  }),
  welcome: { en: "Welcome aboard", fr: "Bienvenue à bord", de: "Willkommen an Bord" },
  yourSeat: { en: "Your seat", fr: "Votre siège", de: "Ihr Sitzplatz" },
  bag: { en: "Bag", fr: "Bagage", de: "Gepäck" },
  bagChecked: (tag: string) => ({ en: `Checked · ${tag}`, fr: `Enregistré · ${tag}`, de: `Aufgegeben · ${tag}` }),
  cabinOnly: { en: "Cabin bag only", fr: "Bagage cabine seul", de: "Nur Handgepäck" },
  wifi: { en: "Wi-Fi on board", fr: "Wi-Fi à bord", de: "WLAN an Bord" },
  yourPass: { en: "Your boarding pass", fr: "Votre carte d’embarquement", de: "Ihre Bordkarte" },
  showAgain: {
    en: "Tap to show it again if the crew asks",
    fr: "Touchez pour l’afficher à nouveau si l’équipage le demande",
    de: "Tippen, um sie erneut zu zeigen, falls die Crew danach fragt",
  },
  yourFlight: { en: "Your flight", fr: "Votre vol", de: "Ihr Flug" },
  route: (from: string, to: string) => ({ en: `${from} to ${to}`, fr: `${from} – ${to}`, de: `${from} – ${to}` }),
  distance: { en: "Distance", fr: "Distance", de: "Distanz" },
  flightTime: { en: "Flight time", fr: "Durée du vol", de: "Flugzeit" },
  landsIn: (city: string) => ({ en: `Lands in ${city}`, fr: `Arrivée à ${city}`, de: `Landung in ${city}` }),
  localTime: { en: "local time", fr: "heure locale", de: "Ortszeit" },
  clocksThere: { en: "Clocks there", fr: "Heure sur place", de: "Uhrzeit vor Ort" },
  sameTime: (city: string) => ({
    en: `Same time as ${city}`,
    fr: `Même heure qu’à ${city}`,
    de: `Gleiche Zeit wie in ${city}`,
  }),
  shifted: (hours: number, ahead: boolean) => ({
    en: `${hours} ${hours === 1 ? "hour" : "hours"} ${ahead ? "ahead" : "behind"}`,
    fr: `${hours} ${hours === 1 ? "heure" : "heures"} ${ahead ? "d’avance" : "de retard"}`,
    de: `${hours} ${hours === 1 ? "Stunde" : "Stunden"} ${ahead ? "voraus" : "zurück"}`,
  }),
  aircraft: { en: "Aircraft", fr: "Appareil", de: "Flugzeug" },
  departs: { en: "Departs", fr: "Départ", de: "Abflug" },
  done: { en: "Done", fr: "Terminé", de: "Fertig" },
  flightDetails: { en: "Flight details", fr: "Détails du vol", de: "Flugdetails" },
} satisfies Words;

const gateScan = computed(() => {
  if (meridianSession.lastGateScan) return meridianSession.lastGateScan;
  const fallback = props.data.bookings[0];
  return {
    bookingId: fallback?.id ?? "bk-mr412",
    flightNumber: fallback?.flightNumber ?? "MR 412",
    routeLabel: fallback ? `${fallback.origin} → ${fallback.destination}` : "ZRH → LHR",
    gate: fallback?.gate ?? "E24",
    seat: fallback?.seat ?? "6A",
    cabin: fallback?.cabin ?? "economy",
    boardedAt: fallback?.boardedAt ?? "10:04",
    bagTag: fallback?.baggageTag?.tagNumber,
  };
});

/** The pass stays within reach after the gate: crew may ask for it at the door or the seat. */
const passSeed = computed(() => {
  const b = props.data.bookings.find((x) => x.id === gateScan.value.bookingId);
  return b ? `${b.flightNumber}-${b.origin}${b.destination}-${b.seat}-${b.pnr}-${b.sequenceNo}` : "MERIDIAN-PASS";
});

/** The flight ahead: how far, how long, when you land and what the clocks do. */
const flight = computed(() => {
  const b = props.data.bookings.find((x) => x.id === gateScan.value.bookingId);
  const facts = b ? routeFacts(b.origin, b.destination) : null;
  if (!b || !facts) return null;
  const shift = facts.clockShift;
  return {
    booking: b,
    km: count(facts.km),
    from: { code: b.origin, at: facts.from },
    to: { code: b.destination, at: facts.to },
    clocks: t(
      shift === 0 ? words.sameTime(place(b.originCity)) : words.shifted(Math.abs(shift), shift > 0),
    ),
  };
});
</script>

<template>
  <div class="mv-boarded">
    <div
      class="mv-photo"
      :style="{ backgroundImage: `linear-gradient(180deg, transparent 25%, var(--app-color-photo-overlay)), url(${meridianPhotos.wing})` }"
    >
      <MeridianLogo class="mv-photo-logo" lockup :size="13.5" />
      <p class="mv-num"><i class="mv-dot" />{{ t(words.scannedAt(gateScan.gate, gateScan.boardedAt)) }}</p>
      <h1>{{ t(words.welcome) }}</h1>
    </div>

    <!-- The one thing you need now: your seat -->
    <section class="mv-seat">
      <small>{{ t(words.yourSeat) }}</small>
      <strong class="mv-num">{{ gateScan.seat }}</strong>
      <span><em class="mv-cap">{{ gateScan.cabin }}</em> · {{ gateScan.flightNumber }} · {{ gateScan.routeLabel }}</span>
    </section>

    <dl class="mv-facts">
      <div>
        <dt>{{ t(words.bag) }}</dt>
        <dd class="mv-num">{{ gateScan.bagTag ? t(words.bagChecked(gateScan.bagTag)) : t(words.cabinOnly) }}</dd>
      </div>
      <div>
        <dt>{{ t(words.wifi) }}</dt>
        <dd>Meridian-AirNet</dd>
      </div>
    </dl>

    <!-- Still here if the crew asks, or a second reader needs it -->
    <button
      type="button"
      class="mv-keep"
      @click="emit('action', { id: 'open-boarding-pass', payload: { bookingId: gateScan.bookingId } })"
    >
      <MeridianBarcode :seed="passSeed" :size="64" />
      <span>
        <strong>{{ t(words.yourPass) }}</strong>
        <small>{{ t(words.showAgain) }}</small>
      </span>
      <MeridianIcon role="disclosure" :size="18" />
    </button>

    <!-- Further down, for the curious: the flight itself -->
    <section v-if="flight" class="mv-route">
      <h2>{{ t(words.yourFlight) }}</h2>
      <MeridianRouteMap :from="flight.from" :to="flight.to" :label="t(words.route(place(flight.booking.originCity), place(flight.booking.destinationCity)))" />
      <dl class="mv-route-facts mv-num">
        <div><dt>{{ t(words.distance) }}</dt><dd>{{ flight.km }} km</dd></div>
        <div><dt>{{ t(words.flightTime) }}</dt><dd>{{ flightTime(flight.booking.duration) }}</dd></div>
        <div>
          <dt>{{ t(words.landsIn(place(flight.booking.destinationCity))) }}</dt>
          <dd>{{ flight.booking.arriveTime }}<sup v-if="flight.booking.nextDay">+1</sup> {{ t(words.localTime) }}</dd>
        </div>
        <div><dt>{{ t(words.clocksThere) }}</dt><dd>{{ flight.clocks }}</dd></div>
        <div><dt>{{ t(words.aircraft) }}</dt><dd>{{ flight.booking.aircraft }}</dd></div>
        <div><dt>{{ t(words.departs) }}</dt><dd>{{ flight.booking.departTime }}</dd></div>
      </dl>
    </section>

    <AppBottomBar fill="surface">
      <div class="mv-bar">
        <MeridianButton variant="primary" size="lg" block @click="emit('action', { id: 'open-trips' })">
          {{ t(words.done) }}
        </MeridianButton>
        <MeridianButton
          variant="ghost"
          size="md"
          block
          @click="emit('action', { id: 'open-flight-detail', payload: { bookingId: gateScan.bookingId } })"
        >
          {{ t(words.flightDetails) }}
        </MeridianButton>
      </div>
    </AppBottomBar>
  </div>
</template>

<style scoped>
.mv-boarded {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  background: var(--app-color-surface-page);
}
.mv-photo {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 220px;
  padding: 0 var(--app-space-20) var(--app-space-16);
  background-size: cover;
  background-position: 30% 45%;
  color: var(--app-color-text-inverse);
}
/* The airline's name on its own photograph, always in the same corner (owner, 2026-12-10).
   A soft shade under it keeps the name readable on a pale photograph as on a dark one. */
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
  width: 7px;
  height: 7px;
  margin-right: var(--app-space-8);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-live);
}

.mv-seat {
  display: grid;
  gap: var(--app-space-2);
  padding: var(--app-space-20) var(--app-space-20) var(--app-space-16);
}
.mv-seat small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-seat strong {
  font: var(--app-font-display);
  font-size: 64px;
  line-height: 64px;
  letter-spacing: var(--app-tracking-display);
}
.mv-seat span {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.mv-seat em {
  font-style: normal;
}
.mv-cap {
  text-transform: capitalize;
}

.mv-keep {
  display: flex;
  align-items: center;
  gap: var(--app-space-16);
  margin: var(--app-space-20) var(--app-space-20) 0;
  padding: var(--app-space-12);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface);
  text-align: left;
  color: var(--app-color-text);
}
.mv-keep span {
  flex: 1;
  display: grid;
  gap: var(--app-space-2);
}
.mv-keep strong {
  font: var(--app-font-body-strong);
}
.mv-keep small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}

.mv-route {
  display: grid;
  gap: var(--app-space-12);
  margin: var(--app-space-24) var(--app-space-20) var(--app-space-32);
  padding-top: var(--app-space-20);
  border-top: 1px solid var(--app-color-border-subtle);
}
.mv-route h2 {
  font: var(--app-font-title-3);
}
.mv-route-facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--app-space-16);
  margin: 0;
}
.mv-route-facts dt {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-route-facts dd {
  margin: 0;
  font: var(--app-font-body-strong);
}
.mv-route-facts sup {
  font: var(--app-font-caption-small);
}

.mv-facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--app-space-16);
  margin: 0 var(--app-space-20);
  padding: var(--app-space-16) 0 var(--app-space-24);
  border-top: 1px solid var(--app-color-border-subtle);
}
.mv-facts dt {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-facts dd {
  margin: 0;
  font: var(--app-font-body-strong);
}

.mv-bar {
  display: grid;
  gap: var(--app-space-4);
  padding: var(--app-space-12) var(--app-screen-margin) var(--app-space-4);
}
</style>
