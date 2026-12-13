<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import "./parts/booking.css";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianData, MeridianFlightOffer } from "../data/types";
import { ensureTrip, meridianSession } from "../data/session";
import {
  cabinPlan,
  isLegroomRow,
  seatFee,
  seatPosition,
  SEAT_POSITION,
  seatTaken,
  tripLegs,
  type TripLeg,
} from "../data/trip";
import { fareOptions, shortDay } from "../data/schedule";
import { useText, type Words } from "../i18n";
import {
  MeridianIcon,
  MeridianSheet,
  MeridianSeat,
  MeridianSeatMap,
  type SeatMapSection,
} from "../../design-system/components";
import BookingHeader from "./parts/BookingHeader.vue";
import BookingBar from "./parts/BookingBar.vue";

/**
 * Choosing seats. The page is the aircraft: scroll from the nose to the tail and tap a seat.
 * A round trip has a cabin for each flight, and a party has a seat for each traveller. Choosing
 * is optional (a seat is given free at check-in), and the price of a seat is stated before it is
 * tapped, in the key. The same page changes the seat of a flight already booked.
 *
 * Built from the booking flow's shared parts (parts/booking.css): the flights are two pills under
 * the steps, the one in view in champagne; the key floats over the cabin; the seat chosen
 * is said in one line above the bar (owner pointed at a leading travel site's seat page, 2026-12-09).
 */
defineOptions({ name: "MeridianSeatSelectPage" });

const props = defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<MeridianData>();
const { t, lang, money: usd, place } = useText();
const words = {
  change: { en: "Change seat", fr: "Changer de siège", de: "Sitzplatz ändern" },
  choose: { en: "Choose seats", fr: "Choisir les sièges", de: "Sitzplätze wählen" },
  flight: { en: "Flight", fr: "Vol", de: "Flug" },
  traveller: { en: "Traveller", fr: "Voyageur", de: "Reisender" },
  seatList: (list: string) => ({ en: `Seat ${list}`, fr: `Siège ${list}`, de: `Sitzplatz ${list}` }),
  noSeatYet: { en: "No seat yet", fr: "Pas encore de siège", de: "Noch kein Sitzplatz" },
  pick: { en: "Choose", fr: "Choisir", de: "Wählen" },
  included: { en: "Included in your fare", fr: "Inclus dans votre tarif", de: "In Ihrem Tarif inbegriffen" },
  includedShort: { en: "Included", fr: "Inclus", de: "Inklusive" },
  noSeat: { en: "No seat chosen", fr: "Aucun siège choisi", de: "Kein Sitzplatz gewählt" },
  noSeatNote: { en: "One is given free at check-in", fr: "Offert à l’enregistrement", de: "Gratis beim Check-in" },
  chosenOf: (n: number, total: number) => ({ en: `${n} of ${total} chosen`, fr: `${n} sur ${total} choisis`, de: `${n} von ${total} gewählt` }),
  legroom: { en: "More legroom", fr: "Plus d’espace pour les jambes", de: "Mehr Beinfreiheit" },
  standard: { en: "Standard seat", fr: "Siège standard", de: "Standardsitzplatz" },
  seatNow: (seat: string) => ({ en: `Your seat is now ${seat}.`, fr: `Votre siège est désormais le ${seat}.`, de: `Ihr Sitzplatz ist jetzt ${seat}.` }),
  nextBack: { en: "Next: Flight back", fr: "Suivant : Vol retour", de: "Weiter: Rückflug" },
  save: { en: "Save seat", fr: "Enregistrer le siège", de: "Sitzplatz speichern" },
  nextExtras: { en: "Next: Extras", fr: "Suivant : Options", de: "Weiter: Extras" },
  key: { en: "Seat key", fr: "Légende des sièges", de: "Sitzplatz-Legende" },
  standardKey: { en: "Standard", fr: "Standard", de: "Standard" },
  yours: { en: "Yours", fr: "Votre siège", de: "Ihr Sitzplatz" },
  yoursNote: { en: "Tap it again to let it go", fr: "Touchez-le à nouveau pour le libérer", de: "Erneut antippen, um ihn freizugeben" },
  taken: { en: "Taken", fr: "Occupé", de: "Besetzt" },
} satisfies Words;

interface View {
  key: string;
  leg: TripLeg;
  seats: string[];
}

// ---- What is being seated: the flights of the trip being booked, or one flight already booked.
const booking = computed(() =>
  meridianSession.seatBookingId
    ? props.data.bookings.find((b) => b.id === meridianSession.seatBookingId)
    : undefined,
);
const changing = computed(() => Boolean(booking.value));

const trip = ensureTrip(props.data);
const bookedSeats = reactive<string[]>(booking.value ? [booking.value.seat] : []);

const views = computed<View[]>(() => {
  const b = booking.value;
  if (b) {
    // A booked flight carries what the seat page needs to know about it.
    const flight = { ...b, id: b.id, nonstop: true, seatsLeft: 7, fares: { economy: 0, premium: 0, business: 0 } } as MeridianFlightOffer;
    const fare = fareOptions(flight, b.cabin).find((f) => f.id === "classic")!;
    return [{ key: "booked", leg: { flight, fare, cabin: b.cabin }, seats: bookedSeats }];
  }
  return tripLegs(trip).map(({ key, leg }) => ({ key, leg, seats: trip.seats[key] }));
});

const at = ref(Math.max(0, views.value.findIndex((v) => v.key === meridianSession.seatLeg)));
const view = computed(() => views.value[Math.min(at.value, views.value.length - 1)]);
const isLast = computed(() => at.value >= views.value.length - 1);

const names = computed(() =>
  changing.value ? [props.data.traveler.name.split(" ")[0]] : trip.passengers.map((p) => p.firstName || t(words.traveller)),
);
const who = ref(0);
const keyOpen = ref(false);

// ---- The aircraft
const plan = computed(() => cabinPlan(view.value.leg.flight.aircraft));
const sections = computed<SeatMapSection[]>(() =>
  plan.value.sections.map((s) => ({
    id: s.id,
    label: s.id === "business" ? "Business" : s.id === "premium" ? "Premium" : "Economy",
    rows: Array.from({ length: s.rows[1] - s.rows[0] + 1 }, (_, i) => s.rows[0] + i),
    blocks: s.blocks,
  })),
);
const legroomRows = computed(() => plan.value.exits.filter((row) => isLegroomRow(plan.value, row)));
const chosen = computed(() =>
  view.value.seats
    .map((seat, i) => ({ seat, label: names.value.length > 1 ? (names.value[i]?.[0] ?? "") : "" }))
    .filter((c) => c.seat),
);
// Someone in this party never counts as "taken": they can swap among themselves.
const isTaken = (seat: string) => !view.value.seats.includes(seat) && seatTaken(view.value.leg.flight, seat);

function select(seat: string) {
  const seats = view.value.seats;
  const holder = seats.indexOf(seat);
  if (holder === who.value) {
    seats[who.value] = "";
    return;
  }
  if (holder >= 0) seats[holder] = seats[who.value] ?? "";
  seats[who.value] = seat;
  // On to the next traveller without a seat.
  const next = seats.findIndex((s, i) => !s && i !== who.value);
  if (next >= 0) who.value = next;
}

// ---- What the key and the line above the bar say
const sample = computed(() => {
  const leg = view.value.leg;
  const rows = sections.value.find((s) => s.id === leg.cabin)?.rows ?? [];
  const standardRow = rows.find((r) => !isLegroomRow(plan.value, r)) ?? rows[0];
  const legroomRow = rows.find((r) => isLegroomRow(plan.value, r));
  return {
    standard: seatFee(leg, `${standardRow}A`),
    legroom: legroomRow === undefined ? null : seatFee(leg, `${legroomRow}A`),
  };
});
const money = (n: number) => (n ? usd(n) : t(words.included));

const current = computed(() => view.value.seats[who.value] ?? "");
const legFee = computed(() => view.value.seats.reduce((sum, s) => sum + seatFee(view.value.leg, s), 0));
const summary = computed(() => {
  const picked = view.value.seats.filter(Boolean);
  if (!picked.length) return { title: t(words.noSeat), note: t(words.noSeatNote), fee: "" };
  const fee = legFee.value ? usd(legFee.value) : t(words.includedShort);
  if (names.value.length > 1) {
    return { title: picked.join(" · "), note: t(words.chosenOf(picked.length, names.value.length)), fee };
  }
  const row = Number.parseInt(current.value, 10);
  const more = t(isLegroomRow(plan.value, row) ? words.legroom : words.standard);
  return { title: `${current.value} · ${studio.t(SEAT_POSITION[seatPosition(plan.value, current.value)])}`, note: more, fee };
});

// ---- Moving about: start at the traveller's own cabin, not at the nose. The seat letters stop
// under whatever is pinned at the top, so that height is measured and handed to the map.
const root = ref<HTMLElement | null>(null);
const pinTop = ref(0);
let watcher: ResizeObserver | null = null;
const headEl = () => root.value?.querySelector<HTMLElement>(".mvb-head") ?? null;
function measure() {
  const head = headEl();
  if (head) pinTop.value = head.offsetHeight - (Number.parseFloat(getComputedStyle(head).paddingTop) || 0);
}
function showOwnCabin() {
  measure();
  const viewport = root.value?.closest<HTMLElement>("[data-scroll-viewport]");
  const seat = root.value?.querySelector<HTMLElement>(".mv-seat-btn[aria-pressed='true']");
  const target = seat ?? root.value?.querySelector<HTMLElement>(`[data-cabin="${view.value.leg.cabin}"]`);
  if (!viewport || !target) return;
  // Only this page's own scroller moves. (Asking the browser to bring the seat into view would
  // also drag the screen that is still sliding in.) The preview may be drawn at a scale, so
  // distances on screen are turned back into the page's own units.
  const frame = viewport.getBoundingClientRect();
  const scale = frame.height / viewport.offsetHeight || 1;
  const box = target.getBoundingClientRect();
  const pinned = headEl()?.offsetHeight ?? 0;
  const room = seat ? (viewport.clientHeight + pinned - target.offsetHeight) / 2 : pinned + 8;
  viewport.scrollTop += (box.top - frame.top) / scale - room;
}
onMounted(() => {
  const head = headEl();
  if (head && typeof ResizeObserver !== "undefined") {
    watcher = new ResizeObserver(measure);
    watcher.observe(head);
  }
  void nextTick(showOwnCabin);
});
onBeforeUnmount(() => watcher?.disconnect());

function showFlight(i: number) {
  at.value = i;
  who.value = 0;
  if (!changing.value) meridianSession.seatLeg = views.value[i].key === "ret" ? "ret" : "outbound";
  void nextTick(showOwnCabin);
}

function next() {
  if (!isLast.value) {
    showFlight(at.value + 1);
    return;
  }
  const b = booking.value;
  if (b) {
    const seat = bookedSeats[0];
    if (seat && seat !== b.seat) {
      studio.editPreviewData((cur) => {
        const target = cur.bookings.find((x) => x.id === b.id);
        if (target) target.seat = seat;
      });
      studio.showToast(t(words.seatNow(seat)));
    }
  }
  emit("action", { id: "confirm-seat" });
}
</script>

<template>
  <div ref="root" class="mvb-page mv-seat-page">
    <BookingHeader
      :title="t(changing ? words.change : words.choose)"
      :step="changing ? undefined : 2"
      :subtitle="changing ? `${place(view.leg.flight.originCity)} – ${place(view.leg.flight.destinationCity)} · ${shortDay(view.leg.flight.dateLabel, lang)} · ${view.leg.flight.flightNumber}` : undefined"
    >
      <!-- One cabin for each flight of the trip: the one in view takes the select colour -->
      <div v-if="views.length > 1" class="mv-flights" role="tablist" :aria-label="t(words.flight)">
        <button
          v-for="(v, i) in views"
          :key="v.key"
          type="button"
          role="tab"
          :class="{ 'mv-on': i === at }"
          :aria-selected="i === at"
          @click="showFlight(i)"
        >
          <strong>{{ place(v.leg.flight.originCity) }} – {{ place(v.leg.flight.destinationCity) }}</strong>
          <small class="mv-num">{{ v.seats.filter(Boolean).length ? t(words.seatList(v.seats.filter(Boolean).join(", "))) : t(words.noSeatYet) }}</small>
        </button>
      </div>

      <!-- One seat for each traveller -->
      <div v-if="names.length > 1" class="mv-who" role="tablist" :aria-label="t(words.traveller)">
        <button
          v-for="(n, i) in names"
          :key="i"
          type="button"
          role="tab"
          :class="{ 'mv-on': i === who }"
          :aria-selected="i === who"
          @click="who = i"
        >
          {{ n }} <b class="mv-num">{{ view.seats[i] || t(words.pick) }}</b>
        </button>
      </div>
    </BookingHeader>

    <MeridianSeatMap
      :key="view.key"
      class="mv-map"
      :sections="sections"
      :open="view.leg.cabin"
      :chosen="chosen"
      :is-taken="isTaken"
      :legroom-rows="legroomRows"
      :exit-rows="plan.exits"
      :wing-rows="plan.wing"
      :aircraft-label="view.leg.flight.aircraft"
      :pin-top="pinTop"
      @select="select"
    />

    <BookingBar
      :data="data"
      :next="!isLast ? t(words.nextBack) : changing ? t(words.save) : t(words.nextExtras)"
      :plain="changing"
      @next="next"
    >
      <template #above>
        <!-- The key floats over the cabin, one tap away, so the whole width stays for seats -->
        <button type="button" class="mv-keybtn" @click="keyOpen = true">
          <MeridianIcon role="info" :size="16" />
          {{ t(words.key) }}
        </button>
        <p v-if="!changing" class="mv-seatline mv-num">
          <MeridianSeat :state="chosen.length ? 'selected' : 'free'" :width="20" />
          <span class="mv-seatline-copy"><strong>{{ summary.title }}</strong> · {{ summary.note }}</span>
          <b v-if="summary.fee">{{ summary.fee }}</b>
        </p>
      </template>
      <template #plain>
        <small class="mv-num"><b>{{ summary.title }}</b></small>
        <small>{{ summary.note }}</small>
      </template>
    </BookingBar>

    <MeridianSheet :open="keyOpen" :title="t(words.key)" @close="keyOpen = false">
      <ul class="mv-key">
        <li>
          <MeridianSeat state="free" :width="24" />
          <span>{{ t(words.standardKey) }}<small class="mv-num">{{ money(sample.standard) }}</small></span>
        </li>
        <li v-if="sample.legroom !== null">
          <MeridianSeat state="legroom" :width="24" />
          <span>{{ t(words.legroom) }}<small class="mv-num">{{ money(sample.legroom) }}</small></span>
        </li>
        <li>
          <MeridianSeat state="selected" :width="24" />
          <span>{{ t(words.yours) }}<small>{{ t(words.yoursNote) }}</small></span>
        </li>
        <li>
          <MeridianSeat state="taken" :width="24" />
          <span>{{ t(words.taken) }}</span>
        </li>
      </ul>
    </MeridianSheet>
  </div>
</template>

<style scoped>
.mv-seat-page {
  /* The wings run off both sides of the screen; they must not make the page slide sideways. */
  overflow-x: clip;
}
/* The flights: two pills, side by side. The one in view is the select colour on its tint. */
.mv-flights {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: var(--app-space-8);
  padding: 0 var(--app-screen-margin) var(--app-space-12);
}
.mv-flights button {
  display: grid;
  min-width: 0;
  padding: var(--app-space-8) var(--app-space-20);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  text-align: left;
  color: var(--app-color-text);
}
.mv-flights strong {
  overflow: hidden;
  font: var(--app-font-subhead);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mv-flights small {
  overflow: hidden;
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* Chosen: champagne with a champagne edge, words in ink. No dark edge on champagne. */
.mv-flights button.mv-on {
  border-color: var(--app-color-border-highlight);
  background: var(--app-color-background-highlight);
  box-shadow: inset 0 0 0 1px var(--app-color-border-highlight);
}

.mv-who {
  display: flex;
  gap: var(--app-space-8);
  padding: 0 var(--app-screen-margin) var(--app-space-12);
  overflow-x: auto;
  scrollbar-width: none;
}
.mv-who button {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-8);
  padding: var(--app-space-8) var(--app-space-12);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  font: var(--app-font-subhead);
  color: var(--app-color-text);
}
.mv-who b {
  font-weight: 600;
  color: var(--app-color-text-secondary);
}
.mv-who button.mv-on {
  border-color: var(--app-color-border-highlight);
  background: var(--app-color-background-highlight);
  box-shadow: inset 0 0 0 1px var(--app-color-border-highlight);
}
.mv-who button.mv-on b {
  color: var(--app-color-text);
}

.mv-map {
  margin: var(--app-space-16) 0 var(--app-space-64);
}

/* The key: a small button floating over the cabin, just above the bar. */
.mv-keybtn {
  position: absolute;
  bottom: calc(100% + var(--app-space-12));
  left: 50%;
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-8);
  padding: var(--app-space-8) var(--app-space-16);
  transform: translateX(-50%);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-floating);
  font: var(--app-font-subhead);
  font-weight: 600;
  color: var(--app-color-text);
}
.mv-keybtn:active {
  background: var(--app-color-surface-sunken);
}
/* The seat chosen, in one line above the bar. */
.mv-seatline {
  display: flex;
  align-items: center;
  gap: var(--app-space-8);
  margin: 0 var(--app-screen-margin);
  padding: var(--app-space-8) 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.mv-seatline-copy {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mv-seatline strong {
  font-weight: 600;
  color: var(--app-color-text);
}
.mv-seatline > b {
  flex: none;
  font-weight: 600;
  color: var(--app-color-text);
}

.mv-key {
  display: grid;
  gap: var(--app-space-16);
  margin: 0;
  padding: var(--app-space-4) 0 var(--app-space-8);
  list-style: none;
}
.mv-key li {
  display: flex;
  align-items: center;
  gap: var(--app-space-16);
  font: var(--app-font-body);
  font-weight: 500;
  color: var(--app-color-text);
}
.mv-key span {
  display: grid;
}
.mv-key small {
  font: var(--app-font-caption);
  font-weight: 400;
  color: var(--app-color-text-secondary);
}
</style>
