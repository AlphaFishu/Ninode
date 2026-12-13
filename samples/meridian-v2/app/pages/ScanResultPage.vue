<script setup lang="ts">
import { computed } from "vue";
import { AppBottomBar } from "../../../../src/platform/app/AppBottomBar";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianData } from "../data/types";
import { meridianSession } from "../data/session";
import { cityPhoto } from "../data/photos";
import { dayText } from "../data/schedule";
import { SEAT_POSITION } from "../data/trip";
import { useText, type Text, type Words } from "../i18n";
import { MeridianButton, MeridianLogo } from "../../design-system/components";

defineOptions({ name: "MeridianScanResultPage" });

const props = defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const { t, lang } = useText();
const words = {
  title: { en: "Your flight is in Trips", fr: "Votre vol est dans Voyages", de: "Ihr Flug ist unter Reisen" },
  subtitle: { en: "We added it to your account. You can check in from Trips.", fr: "Nous l’avons ajouté à votre compte. Vous pouvez vous enregistrer depuis Voyages.", de: "Wir haben ihn Ihrem Konto hinzugefügt. Sie können unter Reisen einchecken." },
  flight: { en: "Flight", fr: "Vol", de: "Flug" },
  seat: { en: "Seat", fr: "Siège", de: "Sitzplatz" },
  bag: { en: "Bag dropped", fr: "Bagage déposé", de: "Gepäck aufgegeben" },
  lounge: { en: "Lounge open to you", fr: "Salon accessible", de: "Lounge geöffnet" },
  added: { en: "Flight added", fr: "Vol ajouté", de: "Flug hinzugefügt" },
  details: { en: "Details", fr: "Détails", de: "Details" },
  reference: { en: "Reference", fr: "Référence", de: "Referenz" },
  open: { en: "Open the flight", fr: "Ouvrir le vol", de: "Flug öffnen" },
  goTrips: { en: "Go to Trips", fr: "Aller à Voyages", de: "Zu Reisen" },
} satisfies Words;

// What a scan says is written in scenarios.ts in English; it is said here in the reader's language.
const SCAN_TEXT: Record<string, Text> = {
  "Your flight is in Trips": words.title,
  "Your bag is on its way": { en: "Your bag is on its way", fr: "Votre bagage est en route", de: "Ihr Gepäck ist unterwegs" },
  "Welcome to the lounge": { en: "Welcome to the lounge", fr: "Bienvenue au salon", de: "Willkommen in der Lounge" },
  "We added it to your account. You can check in from Trips.": words.subtitle,
  "It will travel on your flight. Pick it up at arrivals.": {
    en: "It will travel on your flight. Pick it up at arrivals.",
    fr: "Il voyagera sur votre vol. Récupérez-le à l’arrivée.",
    de: "Es reist auf Ihrem Flug mit. Holen Sie es bei der Ankunft ab.",
  },
  "Your Meridian Gold membership lets you in, with one guest.": {
    en: "Your Meridian Gold membership lets you in, with one guest.",
    fr: "Votre statut Meridian Gold vous donne accès au salon, avec un invité.",
    de: "Mit Ihrer Meridian-Gold-Mitgliedschaft haben Sie Zutritt, mit einer Begleitperson.",
  },
  Departure: { en: "Departure", fr: "Départ", de: "Abflug" },
  "Seat assigned": { en: "Seat assigned", fr: "Siège attribué", de: "Zugeteilter Sitzplatz" },
  "Check-in status": { en: "Check-in status", fr: "Statut d’enregistrement", de: "Check-in-Status" },
  "Open now": { en: "Open now", fr: "Ouvert", de: "Jetzt offen" },
  "Measured weight": { en: "Measured weight", fr: "Poids mesuré", de: "Gemessenes Gewicht" },
  "Drop carousel": { en: "Drop carousel", fr: "Tapis de dépôt", de: "Abgabeband" },
  "Destination claim": { en: "Destination claim", fr: "Retrait à destination", de: "Ausgabe am Ziel" },
  Lounge: { en: "Lounge", fr: "Salon", de: "Lounge" },
  Location: { en: "Location", fr: "Emplacement", de: "Standort" },
  "Boarding call": { en: "Boarding call", fr: "Appel d’embarquement", de: "Boarding-Aufruf" },
  "Meridian Alpine Lounge": { en: "Meridian Alpine Lounge", fr: "Salon Meridian Alpine", de: "Meridian Alpine Lounge" },
  Flight: words.flight,
  Seat: words.seat,
};
const sayScan = (text: string): string => {
  const known = SCAN_TEXT[text];
  if (known) return t(known);
  if (lang.value === "en") return text;
  let m = /^We added (MR \d+) to your account\. You can check in from Trips\.$/.exec(text);
  if (m) return t({ en: text, fr: `Nous avons ajouté ${m[1]} à votre compte. Vous pouvez vous enregistrer depuis Voyages.`, de: `Wir haben ${m[1]} Ihrem Konto hinzugefügt. Sie können unter Reisen einchecken.` });
  m = /^([A-Z][a-z]{2} \d+) · (\d\d:\d\d) \(Concourse (\w+)\)$/.exec(text);
  if (m) return `${dayText(m[1], lang.value)} · ${m[2]} (${lang.value === "fr" ? "Zone" : "Concourse"} ${m[3]})`;
  m = /^(\w+) · (Window|Aisle|Middle)$/.exec(text);
  if (m) return `${m[1]} · ${t(SEAT_POSITION[m[2] as keyof typeof SEAT_POSITION])}`;
  m = /^Concourse (\w+) · Belt (\w+)$/.exec(text);
  if (m) return lang.value === "fr" ? `Zone ${m[1]} · Tapis ${m[2]}` : `Concourse ${m[1]} · Band ${m[2]}`;
  m = /^Concourse (\w+) · Level 2$/.exec(text);
  if (m) return lang.value === "fr" ? `Zone ${m[1]} · Niveau 2` : `Concourse ${m[1]} · Ebene 2`;
  m = /^(\d\d:\d\d) · Gate (\w+)$/.exec(text);
  if (m) return `${m[1]} · ${t({ en: "Gate", fr: "Porte", de: "Gate" })} ${m[2]}`;
  return text;
};

const outcome = computed(() => {
  if (meridianSession.lastScan) return meridianSession.lastScan;
  const fallback = props.data.bookings[0];
  return {
    kind: "import-booking" as const,
    title: "Your flight is in Trips",
    subtitle: "We added it to your account. You can check in from Trips.",
    bookingId: fallback?.id ?? "bk-mr412",
    flightNumber: fallback?.flightNumber ?? "MR 412",
    routeLabel: fallback ? `${fallback.origin} → ${fallback.destination}` : "ZRH → LHR",
    referenceCode: fallback?.pnr ?? "MR4C8L",
    scannedAt: "09:42",
    details: [
      { label: "Flight", value: fallback?.flightNumber ?? "MR 412" },
      { label: "Seat", value: fallback?.seat ?? "6A" },
    ],
  };
});

/**
 * The picture shows what the traveller now has: the suitcase that was handed over, a linen sofa
 * the lounge they may now enter, or the city their added flight goes to (the same photo Trips
 * uses). Objects sit on the left, behind the words, on a plain pale backdrop; real photographs,
 * never drawings (owner, 2026-12-10).
 */
const photo = computed(() => {
  const base = "/assets/products/meridian-v2";
  if (outcome.value.kind === "bag-drop") return `${base}/scan-done-bag.webp`;
  if (outcome.value.kind === "lounge-pass") return `${base}/scan-done-lounge.webp`;
  const flight = props.data.bookings.find((b) => b.id === outcome.value.bookingId);
  const destination = flight?.destination ?? outcome.value.routeLabel.split("→").pop()?.trim() ?? "";
  return cityPhoto(destination);
});

const statusText = computed(() => {
  if (outcome.value.kind === "bag-drop") return t(words.bag);
  if (outcome.value.kind === "lounge-pass") return t(words.lounge);
  return t(words.added);
});
</script>

<template>
  <div class="mv-res">
    <!-- What was just scanned, with the terminal it was scanned on -->
    <div
      class="mv-photo"
      :style="{ backgroundImage: `linear-gradient(180deg, transparent 20%, var(--app-color-photo-overlay)), url(${photo})` }"
    >
      <MeridianLogo class="mv-photo-logo" lockup :size="13.5" />
      <p class="mv-num"><i class="mv-dot" />{{ statusText }} · {{ outcome.scannedAt }}</p>
      <h1>{{ sayScan(outcome.title) }}</h1>
    </div>

    <p class="mv-lede">{{ sayScan(outcome.subtitle) }}</p>

    <section class="mv-rows mv-num" :aria-label="t(words.details)">
      <div>
        <span>{{ outcome.flightNumber }}</span>
        <strong>{{ outcome.routeLabel }}</strong>
      </div>
      <div v-for="row in outcome.details" :key="row.label">
        <span>{{ sayScan(row.label) }}</span>
        <strong>{{ sayScan(row.value) }}</strong>
      </div>
      <div>
        <span>{{ t(words.reference) }}</span>
        <strong>{{ outcome.referenceCode }}</strong>
      </div>
    </section>

    <AppBottomBar fill="surface">
      <div class="mv-bar">
        <MeridianButton
          variant="primary"
          size="lg"
          block
          @click="emit('action', { id: 'open-flight-detail', payload: { bookingId: outcome.bookingId } })"
        >
          {{ t(words.open) }}
        </MeridianButton>
        <MeridianButton variant="ghost" size="md" block @click="emit('action', { id: 'open-trips' })">
          {{ t(words.goTrips) }}
        </MeridianButton>
      </div>
    </AppBottomBar>
  </div>
</template>

<style scoped>
.mv-res {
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
  background-position: 50% 42%;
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
  flex: none;
  width: 7px;
  height: 7px;
  margin-right: var(--app-space-8);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-live);
}
.mv-lede {
  padding: var(--app-space-16) var(--app-space-20) var(--app-space-4);
  font: var(--app-font-body);
  color: var(--app-color-text-secondary);
}

.mv-rows {
  display: grid;
  padding: 0 var(--app-space-20) var(--app-space-24);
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

.mv-bar {
  display: grid;
  gap: var(--app-space-4);
  padding: var(--app-space-12) var(--app-screen-margin) var(--app-space-4);
}
</style>
