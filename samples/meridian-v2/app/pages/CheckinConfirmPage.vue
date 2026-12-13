<script setup lang="ts">
import { computed, ref } from "vue";
import { AppBottomBar } from "../../../../src/platform/app/AppBottomBar";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianData } from "../data/types";
import { meridianSession } from "../data/session";
import { cityPhoto } from "../data/photos";
import { dayText } from "../data/schedule";
import { SEAT_POSITION } from "../data/trip";
import { useText, type Text, type Words } from "../i18n";
import {
  MeridianAircraftArt,
  MeridianButton,
  MeridianIcon,
} from "../../design-system/components";

/**
 * Check-in reads as the airline's own sequence, not a stack of equal boxes (owner, 2026-12-08):
 * traveller, seat (shown on the aircraft), bags (with what the fare includes), then the safety
 * declaration, which the traveller ticks themself before the pass can be issued.
 */

defineOptions({ name: "MeridianCheckinConfirmPage" });

const props = defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<MeridianData>();
const { t, lang, money, place } = useText();
const words = {
  route: (from: string, to: string) => ({ en: `${from} to ${to}`, fr: `${from} – ${to}`, de: `${from} – ${to}` }),
  gate: (g: string) => ({ en: `Gate ${g}`, fr: `Porte ${g}`, de: `Gate ${g}` }),
  traveller: { en: "Traveller", fr: "Voyageur", de: "Reisender" },
  passportOk: (expiry: string) => ({
    en: `Passport verified · valid to ${expiry}`,
    fr: `Passeport vérifié · valide jusqu’en ${expiry}`,
    de: `Reisepass geprüft · gültig bis ${expiry}`,
  }),
  passportBring: {
    en: "Bring your passport to the desk before boarding.",
    fr: "Présentez votre passeport au comptoir avant l’embarquement.",
    de: "Bringen Sie Ihren Reisepass vor dem Boarding zum Schalter.",
  },
  seat: { en: "Seat", fr: "Siège", de: "Sitzplatz" },
  moreLegroom: { en: "more legroom", fr: "plus d’espace pour les jambes", de: "mehr Beinfreiheit" },
  seatFree: {
    en: "Changing seat is free until your pass is issued.",
    fr: "Le changement de siège est gratuit jusqu’à l’émission de votre carte.",
    de: "Der Sitzplatzwechsel ist kostenlos, bis Ihre Bordkarte ausgestellt ist.",
  },
  bags: { en: "Bags", fr: "Bagages", de: "Gepäck" },
  carryOnOnly: { en: "Carry-on only", fr: "Bagage cabine seul", de: "Nur Handgepäck" },
  checkedBags: (n: number) => ({
    en: `${n} checked ${n === 1 ? "bag" : "bags"}`,
    fr: `${n} ${n === 1 ? "bagage" : "bagages"} en soute`,
    de: `${n} ${n === 1 ? "Aufgabegepäckstück" : "Aufgabegepäckstücke"}`,
  }),
  // The same, as it reads inside a line (English lower case; German nouns keep their capital)
  carryOnInline: { en: "carry-on only", fr: "bagage cabine uniquement", de: "nur Handgepäck" },
  checkedInline: (n: number) => ({
    en: `${n} checked ${n === 1 ? "bag" : "bags"}`,
    fr: `${n} ${n === 1 ? "bagage" : "bagages"} en soute`,
    de: `${n} ${n === 1 ? "Aufgabegepäckstück" : "Aufgabegepäckstücke"}`,
  }),
  noteCarryOn: {
    en: "One cabin bag up to 8 kg comes with you.",
    fr: "Un bagage cabine jusqu’à 8 kg vous accompagne.",
    de: "Ein Handgepäckstück bis 8 kg nehmen Sie mit.",
  },
  noteOne: {
    en: "1 × 23 kg is included in your fare.",
    fr: "1 × 23 kg inclus dans votre tarif.",
    de: "1 × 23 kg sind in Ihrem Tarif inbegriffen.",
  },
  noteTwo: (price: string) => ({
    en: `1 × 23 kg is included. The second bag is ${price}, paid at bag drop.`,
    fr: `1 × 23 kg inclus. Le deuxième bagage coûte ${price}, à régler au dépôt des bagages.`,
    de: `1 × 23 kg inbegriffen. Das zweite Gepäckstück kostet ${price}, zahlbar bei der Gepäckabgabe.`,
  }),
  oneFewer: { en: "One bag fewer", fr: "Un bagage de moins", de: "Ein Gepäckstück weniger" },
  oneMore: { en: "One bag more", fr: "Un bagage de plus", de: "Ein Gepäckstück mehr" },
  scanToTag: {
    en: "At the airport, scan the bag-drop kiosk with Scan to tag it.",
    fr: "À l’aéroport, scannez la borne de dépôt bagages avec Scanner pour l’étiqueter.",
    de: "Scannen Sie am Flughafen den Gepäckautomaten mit Scannen, um es zu etikettieren.",
  },
  safety: { en: "Safety", fr: "Sécurité", de: "Sicherheit" },
  nothingDangerous: {
    en: "Nothing dangerous in my bags",
    fr: "Rien de dangereux dans mes bagages",
    de: "Nichts Gefährliches in meinem Gepäck",
  },
  powerBanks: {
    en: "Power banks and spare batteries stay in the cabin bag.",
    fr: "Les batteries externes et les piles de rechange restent dans le bagage cabine.",
    de: "Powerbanks und Ersatzbatterien gehören ins Handgepäck.",
  },
  tickSafety: {
    en: "Tick the safety step to continue",
    fr: "Cochez l’étape Sécurité pour continuer",
    de: "Bestätigen Sie den Schritt Sicherheit, um fortzufahren",
  },
  issuing: { en: "Issuing pass…", fr: "Émission de la carte…", de: "Bordkarte wird ausgestellt …" },
  getPass: { en: "Get boarding pass", fr: "Obtenir la carte d’embarquement", de: "Bordkarte erhalten" },
  failed: {
    en: "Check-in didn't go through. Please try again.",
    fr: "L’enregistrement n’a pas abouti. Veuillez réessayer.",
    de: "Der Check-in hat nicht geklappt. Bitte versuchen Sie es erneut.",
  },
  done: {
    en: "You're checked in. Your boarding pass is ready.",
    fr: "Vous êtes enregistré. Votre carte d’embarquement est prête.",
    de: "Sie sind eingecheckt. Ihre Bordkarte ist bereit.",
  },
} satisfies Words;

/** "2031-08" as the reader writes a month: 2031-08, 08/2031, 08.2031. */
function expiryText(value: string): string {
  const [y, m] = value.split("-");
  if (lang.value === "en" || !y || !m) return value;
  return lang.value === "fr" ? `${m}/${y}` : `${m}.${y}`;
}

const declaredSafe = ref(false);
const bagsCount = ref(1);
const submitting = ref(false);

const booking = computed(
  () =>
    props.data.bookings.find((b) => b.id === meridianSession.selectedBookingId) ??
    props.data.bookings[0],
);

const quickSeats = ["6A", "6F", "7A", "7C"];

/** What a seat is, in a traveller's words. */
function seatPlace(seat: string): Text {
  const col = seat.replace(/\d+/g, "").toUpperCase();
  return SEAT_POSITION[col === "A" || col === "F" ? "Window" : col === "C" || col === "D" ? "Aisle" : "Middle"];
}
function seatKind(seat: string): string {
  const place = t(seatPlace(seat));
  return Number.parseInt(seat, 10) === 7 ? `${place} · ${t(words.moreLegroom)}` : place;
}

const bagsLine = computed(() =>
  t(bagsCount.value === 0 ? words.carryOnOnly : words.checkedBags(bagsCount.value)),
);
const bagsInline = computed(() =>
  t(bagsCount.value === 0 ? words.carryOnInline : words.checkedInline(bagsCount.value)),
);
const bagsNote = computed(() =>
  t(
    bagsCount.value === 0
      ? words.noteCarryOn
      : bagsCount.value === 1
        ? words.noteOne
        : words.noteTwo(money(45)),
  ),
);

function switchSeat(seat: string) {
  const b = booking.value;
  if (!b) return;
  studio.editPreviewData((cur) => {
    const item = cur.bookings.find((x) => x.id === b.id);
    if (item) item.seat = seat;
  });
}

async function completeCheckin() {
  const b = booking.value;
  if (!b || !declaredSafe.value || submitting.value) return;
  submitting.value = true;
  const result = await studio.runOperation({
    scope: "checkin",
    capture: () => ({ bookingId: b.id }),
    apply(cur, input) {
      const target = cur.bookings.find((x) => x.id === input.bookingId);
      if (target) target.status = "checked-in";
      return target?.id ?? input.bookingId;
    },
  });
  submitting.value = false;
  if (result.status !== "applied") {
    studio.showToast(t(words.failed));
    return;
  }
  meridianSession.gateAlert = null;
  studio.showToast(t(words.done));
  emit("action", { id: "open-boarding-pass", payload: { bookingId: b.id } });
}
</script>

<template>
  <div v-if="booking" class="mv-checkin">
    <!-- The flight being checked in: one quiet line, not a card -->
    <header class="mv-flight">
      <img :src="cityPhoto(booking.destination)" alt="" />
      <div class="mv-flight-copy">
        <strong>{{ t(words.route(place(booking.originCity), place(booking.destinationCity))) }}</strong>
        <small class="mv-num">{{ dayText(booking.dateLabel, lang) }} · {{ booking.flightNumber }}</small>
      </div>
      <div class="mv-flight-time mv-num">
        <strong>{{ booking.departTime }}</strong>
        <small>{{ t(words.gate(booking.gate)) }}</small>
      </div>
    </header>

    <ol class="mv-steps">
      <!-- 1 Traveller -->
      <li class="mv-step" :class="{ 'mv-step--done': data.traveler.passportVerified }">
        <span class="mv-mark">
          <MeridianIcon v-if="data.traveler.passportVerified" role="check" :size="14" :stroke-width="2.4" />
          <template v-else>1</template>
        </span>
        <div class="mv-step-body">
          <small>{{ t(words.traveller) }}</small>
          <h2>{{ data.traveler.name }}</h2>
          <p v-if="data.traveler.passportVerified" class="mv-num">
            {{ t(words.passportOk(expiryText(data.traveler.passportExpiry))) }}
          </p>
          <p v-else class="mv-warn">{{ t(words.passportBring) }}</p>
        </div>
      </li>

      <!-- 2 Seat -->
      <li class="mv-step mv-step--done">
        <span class="mv-mark"><MeridianIcon role="check" :size="14" :stroke-width="2.4" /></span>
        <div class="mv-step-body">
          <small>{{ t(words.seat) }}</small>
          <h2 class="mv-num">{{ booking.seat }} · {{ seatKind(booking.seat) }}</h2>
          <MeridianAircraftArt mode="seat-locator" tone="light" :seat="booking.seat" :cabin="booking.cabin" />
          <div class="mv-seats">
            <button
              v-for="seat in quickSeats"
              :key="seat"
              type="button"
              class="mv-seat"
              :class="{ 'mv-on': booking.seat === seat }"
              :aria-pressed="booking.seat === seat"
              @click="switchSeat(seat)"
            >
              <strong class="mv-num">{{ seat }}</strong>
              <small>{{ t(seatPlace(seat)) }}</small>
            </button>
          </div>
          <p>{{ t(words.seatFree) }}</p>
        </div>
      </li>

      <!-- 3 Bags -->
      <li class="mv-step mv-step--done">
        <span class="mv-mark"><MeridianIcon role="check" :size="14" :stroke-width="2.4" /></span>
        <div class="mv-step-body">
          <small>{{ t(words.bags) }}</small>
          <div class="mv-bags">
            <h2>{{ bagsLine }}</h2>
            <div class="mv-stepper">
              <button type="button" :aria-label="t(words.oneFewer)" :disabled="bagsCount <= 0" @click="bagsCount -= 1">
                <MeridianIcon role="minus" :size="14" />
              </button>
              <span class="mv-num">{{ bagsCount }}</span>
              <button type="button" :aria-label="t(words.oneMore)" :disabled="bagsCount >= 2" @click="bagsCount += 1">
                <MeridianIcon role="plus" :size="14" />
              </button>
            </div>
          </div>
          <p>{{ bagsNote }}</p>
          <p v-if="bagsCount > 0">{{ t(words.scanToTag) }}</p>
        </div>
      </li>

      <!-- 4 Safety: the traveller ticks this themself -->
      <li class="mv-step" :class="{ 'mv-step--done': declaredSafe }">
        <span class="mv-mark">
          <MeridianIcon v-if="declaredSafe" role="check" :size="14" :stroke-width="2.4" />
          <template v-else>4</template>
        </span>
        <label class="mv-step-body mv-declare">
          <small>{{ t(words.safety) }}</small>
          <span class="mv-declare-row">
            <span>
              <strong>{{ t(words.nothingDangerous) }}</strong>
              <em>{{ t(words.powerBanks) }}</em>
            </span>
            <input v-model="declaredSafe" type="checkbox" />
          </span>
        </label>
      </li>
    </ol>

    <AppBottomBar fill="surface">
      <div class="mv-bar">
        <p class="mv-num">
          {{ declaredSafe ? `${t(words.seat)} ${booking.seat} · ${bagsInline}` : t(words.tickSafety) }}
        </p>
        <MeridianButton
          variant="primary"
          size="lg"
          block
          :disabled="!declaredSafe"
          :loading="submitting"
          @click="void completeCheckin()"
        >
          {{ submitting ? t(words.issuing) : t(words.getPass) }}
        </MeridianButton>
      </div>
    </AppBottomBar>
  </div>
</template>

<style scoped>
.mv-checkin {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  padding: var(--app-space-16) var(--app-space-20) var(--app-space-24);
  background: var(--app-color-surface-page);
}

/* Stays in view while the steps scroll under it: you always see which flight you are checking
   in for (owner, 2026-12-08). It spans the full width so nothing shows beside it. */
.mv-flight {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  margin: calc(var(--app-space-16) * -1) calc(var(--app-space-20) * -1) 0;
  padding: var(--app-space-12) var(--app-space-20);
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: var(--app-color-surface-page);
}
.mv-flight img {
  width: 52px;
  height: 52px;
  border-radius: var(--app-radius-sm);
  object-fit: cover;
}
.mv-flight-copy {
  flex: 1;
  display: grid;
  min-width: 0;
}
.mv-flight-copy strong,
.mv-flight-time strong {
  font: var(--app-font-title-3);
}
.mv-flight small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-flight-time {
  display: grid;
  justify-items: end;
}

/* ---- The steps: a marker rail on the left, joined by a line */
.mv-steps {
  display: grid;
  margin: 0;
  padding: var(--app-space-20) 0 0;
  list-style: none;
}
.mv-step {
  position: relative;
  display: grid;
  grid-template-columns: var(--app-space-24) minmax(0, 1fr);
  gap: var(--app-space-16);
  padding-bottom: var(--app-space-24);
}
.mv-step:not(:last-child)::before {
  content: "";
  position: absolute;
  top: var(--app-space-24);
  bottom: 0;
  left: calc(var(--app-space-12) - 0.5px);
  width: 1px;
  background: var(--app-color-background-neutral-strong);
}
.mv-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-space-24);
  height: var(--app-space-24);
  border: 1px solid var(--app-color-border-strong);
  border-radius: var(--app-radius-full);
  font: var(--app-font-caption);
  font-weight: 600;
  color: var(--app-color-text-secondary);
  transition:
    background var(--app-duration-base) var(--app-ease-standard),
    color var(--app-duration-base) var(--app-ease-standard);
}
.mv-step--done .mv-mark {
  border-color: var(--app-color-border-bold);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
}
.mv-step-body {
  display: grid;
  gap: var(--app-space-4);
  min-width: 0;
}
.mv-step-body > small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-step-body h2 {
  font: var(--app-font-title-3);
}
.mv-step-body p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.mv-step-body p.mv-warn {
  color: var(--app-color-text-warning);
}

/* Seat choices: the seat and what it is */
.mv-seats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--app-space-8);
  margin: var(--app-space-4) 0;
}
.mv-seat {
  display: grid;
  justify-items: center;
  gap: 1px;
  min-height: var(--app-size-control-lg);
  padding: var(--app-space-8) 0;
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-md);
  background: var(--app-color-surface);
  color: var(--app-color-text);
}
.mv-seat strong {
  font: var(--app-font-body-strong);
}
.mv-seat small {
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
}
.mv-seat.mv-on {
  border-color: var(--app-color-border-bold);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
}
.mv-seat.mv-on small {
  color: var(--app-color-text-inverse-secondary);
}

.mv-bags {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-12);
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
  color: var(--app-color-text);
}
.mv-stepper span {
  min-width: var(--app-space-16);
  text-align: center;
  font: var(--app-font-body-strong);
}

.mv-declare-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-16);
  min-height: var(--app-size-touch);
}
.mv-declare-row strong {
  display: block;
  font: var(--app-font-title-3);
}
.mv-declare-row em {
  font: var(--app-font-subhead);
  font-style: normal;
  color: var(--app-color-text-secondary);
}
.mv-declare-row input {
  flex: none;
  width: var(--app-space-24);
  height: var(--app-space-24);
  accent-color: var(--app-color-background-neutral-bold);
}

.mv-bar {
  display: grid;
  gap: var(--app-space-8);
  padding: var(--app-space-12) var(--app-screen-margin) var(--app-space-8);
}
.mv-bar p {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
  text-align: center;
}
</style>
