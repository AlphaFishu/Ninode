<script setup lang="ts">
import { computed, ref } from "vue";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianBooking, MeridianData } from "../data/types";
import { meridianSession } from "../data/session";
import { cityPhoto, meridianPhotos } from "../data/photos";
import { dayText } from "../data/schedule";
import { useText, type Text, type Words } from "../i18n";
import {
  MeridianBarcode,
  MeridianButton,
  MeridianIcon,
  MeridianSheet,
} from "../../design-system/components";

/**
 * Pass wallet. One pass per page, swiped sideways: the next pass peeks in at the edge, a swipe
 * snaps to it, and the dots follow. Soonest flight first, then later flights, then the lounge
 * pass and the membership card (owner asked for a complete swipe experience, 2026-12-08).
 */
defineOptions({ name: "MeridianPassesPage" });

const props = defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const { t, lang, count, place } = useText();
const words = {
  title: { en: "Passes", fr: "Cartes", de: "Karten" },
  history: (n: number) => ({ en: `History (${n})`, fr: `Historique (${n})`, de: `Verlauf (${n})` }),
  backToPasses: { en: "Back to passes", fr: "Retour aux cartes", de: "Zurück zu den Karten" },
  yourPasses: { en: "Your passes", fr: "Vos cartes", de: "Ihre Karten" },
  passOf: (title: string, i: number, n: number) => ({
    en: `${title}, pass ${i} of ${n}`,
    fr: `${title}, carte ${i} sur ${n}`,
    de: `${title}, Karte ${i} von ${n}`,
  }),
  loungeName: { en: "Alpine Lounge", fr: "Salon Alpine", de: "Alpine Lounge" },
  concourse: (c: string) => ({ en: `Concourse ${c}`, fr: `Zone ${c}`, de: `Concourse ${c}` }),
  loungePass: { en: "Lounge pass", fr: "Carte du salon", de: "Lounge-Karte" },
  memberCard: { en: "Membership card", fr: "Carte de membre", de: "Mitgliederkarte" },
  statusBoarding: { en: "Boarding now", fr: "Embarquement en cours", de: "Boarding läuft" },
  statusCheckedIn: { en: "Checked in", fr: "Enregistré", de: "Eingecheckt" },
  statusCheckinOpen: { en: "Check-in open", fr: "Enregistrement ouvert", de: "Check-in offen" },
  statusPending: { en: "Pending confirmation", fr: "En attente de confirmation", de: "Bestätigung ausstehend" },
  statusConfirmed: { en: "Confirmed", fr: "Confirmé", de: "Bestätigt" },
  gate: { en: "Gate", fr: "Porte", de: "Gate" },
  boards: { en: "Boards", fr: "Embarquement", de: "Boarding" },
  group: { en: "Group", fr: "Groupe", de: "Gruppe" },
  seat: { en: "Seat", fr: "Siège", de: "Sitzplatz" },
  showLarge: { en: "Show the pass large", fr: "Afficher la carte en grand", de: "Karte gross anzeigen" },
  showGate: { en: "Show at the gate", fr: "Présenter à la porte", de: "Am Gate vorzeigen" },
  checkinIsOpen: {
    en: "Check-in is open. Your pass code appears here once you check in.",
    fr: "L’enregistrement est ouvert. Le code de votre carte apparaîtra ici dès que vous serez enregistré.",
    de: "Der Check-in ist offen. Der Code Ihrer Karte erscheint hier, sobald Sie eingecheckt haben.",
  },
  opensLater: (status: Text) => ({
    en: `${status.en}. Check-in opens 24 hours before departure.`,
    fr: `${status.fr}. L’enregistrement ouvre 24 heures avant le départ.`,
    de: `${status.de}. Der Check-in öffnet 24 Stunden vor Abflug.`,
  }),
  checkIn: { en: "Check in", fr: "S’enregistrer", de: "Einchecken" },
  flightDetails: { en: "Flight details", fr: "Détails du vol", de: "Flugdetails" },
  level: { en: "Level", fr: "Niveau", de: "Ebene" },
  security: { en: "Security", fr: "Sûreté", de: "Sicherheit" },
  fast: { en: "Fast", fr: "Rapide", de: "Schnell" },
  guests: { en: "Guests", fr: "Invités", de: "Gäste" },
  open: { en: "Open", fr: "Ouverture", de: "Geöffnet" },
  loungeHint: {
    en: "Show this at the lounge desk.",
    fr: "À présenter à l’accueil du salon.",
    de: "Am Empfang der Lounge vorzeigen.",
  },
  miles: { en: "Miles", fr: "Miles", de: "Meilen" },
  bags: { en: "Bags", fr: "Bagages", de: "Gepäck" },
  lounge: { en: "Lounge", fr: "Salon", de: "Lounge" },
  yes: { en: "Yes", fr: "Oui", de: "Ja" },
  choosePass: { en: "Choose a pass", fr: "Choisir une carte", de: "Karte auswählen" },
  route: (from: string, to: string) => ({ en: `${from} to ${to}`, fr: `${from} – ${to}`, de: `${from} – ${to}` }),
  boarded: { en: "Boarded", fr: "Embarqué", de: "An Bord" },
  flown: { en: "Flown", fr: "Effectué", de: "Geflogen" },
  noPastTitle: { en: "No past passes yet", fr: "Aucune ancienne carte pour l’instant", de: "Noch keine früheren Karten" },
  noPastMessage: {
    en: "Flights you have boarded or flown are kept here.",
    fr: "Les vols pour lesquels vous avez embarqué ou que vous avez effectués sont conservés ici.",
    de: "Flüge, bei denen Sie an Bord gegangen oder die Sie geflogen sind, werden hier aufbewahrt.",
  },
  pastPass: (flight: string) => ({
    en: `${flight} · past pass`,
    fr: `${flight} · ancienne carte`,
    de: `${flight} · frühere Karte`,
  }),
  pastPassBare: { en: "Past pass", fr: "Ancienne carte", de: "Frühere Karte" },
  date: { en: "Date", fr: "Date", de: "Datum" },
  ref: { en: "Ref", fr: "Réf.", de: "Ref." },
  openRecord: { en: "Open the flight record", fr: "Ouvrir le dossier du vol", de: "Flugdaten öffnen" },
} satisfies Words;

type WalletView = "active" | "history";
const viewMode = ref<WalletView>("active");
const historySheetBooking = ref<MeridianBooking | null>(null);

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

function chronologicalKey(b: MeridianBooking): number {
  const clean = b.dateLabel.toLowerCase();
  const match = clean.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+(\d{1,2})\b/);
  const month = match ? (MONTHS[match[1]] ?? 5) : 5;
  const day = match ? Number.parseInt(match[2], 10) : 18;
  const [hh = "12", mm = "00"] = b.departTime.split(":");
  const timeVal = Number.parseInt(hh, 10) * 100 + Number.parseInt(mm, 10);
  const todayBoost = clean.includes("today") ? -1 : 0;
  return month * 1000000 + day * 10000 + timeVal + todayBoost;
}

/** Flights still ahead, soonest first. */
const activeFlights = computed(() =>
  props.data.bookings
    .filter((b) => b.status !== "completed" && b.status !== "boarded")
    .sort((a, b) => chronologicalKey(a) - chronologicalKey(b)),
);

/** Flown and boarded flights, most recent first. */
const historyFlights = computed(() =>
  props.data.bookings
    .filter((b) => b.status === "completed" || b.status === "boarded")
    .sort((a, b) => chronologicalKey(b) - chronologicalKey(a)),
);

interface WalletPass {
  id: string;
  kind: "flight" | "lounge" | "member";
  photo: string;
  title: string;
  subtitle: string;
  booking?: MeridianBooking;
}

const passes = computed<WalletPass[]>(() => [
  ...activeFlights.value.map<WalletPass>((b) => ({
    id: b.id,
    kind: "flight",
    photo: cityPhoto(b.destination),
    title: place(b.destinationCity),
    subtitle: `${dayText(b.dateLabel, lang.value)} · ${b.flightNumber}`,
    booking: b,
  })),
  {
    id: "pass-alpine-lounge",
    kind: "lounge",
    photo: meridianPhotos.gate,
    title: t(words.loungeName),
    subtitle: `${place("Zurich")} · ${t(words.concourse("E"))}`,
  },
  {
    id: "pass-member",
    kind: "member",
    photo: meridianPhotos.tail,
    title: props.data.traveler.tier,
    subtitle: props.data.traveler.memberId,
  },
]);

// ---- Paging: the dots follow the swipe, and a dot jumps to its pass
const pager = ref<HTMLElement | null>(null);
const page = ref(0);

function stride(): number {
  const el = pager.value;
  if (!el) return 0;
  const [a, b] = Array.from(el.children) as HTMLElement[];
  return a && b ? b.offsetLeft - a.offsetLeft : el.clientWidth;
}

function onPagerScroll() {
  const el = pager.value;
  const step = stride();
  if (!el || step <= 0) return;
  page.value = Math.max(0, Math.min(passes.value.length - 1, Math.round(el.scrollLeft / step)));
}

function goTo(index: number) {
  pager.value?.scrollTo({ left: index * stride(), behavior: "smooth" });
}

function isCodeReady(b: MeridianBooking): boolean {
  return b.status === "checked-in" || b.status === "boarding";
}

function statusLine(b: MeridianBooking): Text {
  if (b.status === "boarding") return words.statusBoarding;
  if (b.status === "checked-in") return words.statusCheckedIn;
  if (b.status === "checkin-open") return words.statusCheckinOpen;
  if (b.status === "pending") return words.statusPending;
  return words.statusConfirmed;
}

function openGatePass(b: MeridianBooking) {
  meridianSession.selectedBookingId = b.id;
  emit("action", { id: "open-boarding-pass", payload: { bookingId: b.id } });
}

function openCheckin(b: MeridianBooking) {
  meridianSession.selectedBookingId = b.id;
  emit("action", { id: "start-checkin", payload: { bookingId: b.id } });
}

/** A lounge or membership pass opens as large as a boarding pass. */
/**
 * The whole card opens, not only its buttons: a flight opens its boarding pass once checked in and
 * its flight details before that; a lounge or membership pass opens large. A tap on a button inside
 * the card does only what the button says.
 */
function openCard(pass: WalletPass, event: MouseEvent) {
  if ((event.target as HTMLElement).closest("button")) return;
  if (pass.kind === "flight" && pass.booking) {
    if (isCodeReady(pass.booking)) openGatePass(pass.booking);
    else openFlightDetail(pass.booking);
    return;
  }
  if (pass.kind !== "flight") openPass(pass.kind);
}

function openPass(kind: "lounge" | "member") {
  emit("action", { id: "open-pass", payload: { kind } });
}

function openFlightDetail(b: MeridianBooking) {
  historySheetBooking.value = null;
  meridianSession.selectedBookingId = b.id;
  emit("action", { id: "open-flight-detail", payload: { bookingId: b.id } });
}
</script>

<template>
  <div class="mv-page">
    <header class="mv-page-head">
      <h1>{{ t(words.title) }}</h1>
      <button
        type="button"
        class="mv-hist-toggle"
        @click="viewMode = viewMode === 'active' ? 'history' : 'active'"
      >
        {{ viewMode === "active" ? t(words.history(historyFlights.length)) : t(words.backToPasses) }}
      </button>
    </header>

    <!-- The wallet: swipe sideways between passes -->
    <template v-if="viewMode === 'active'">
      <div ref="pager" class="mv-pager" :aria-label="t(words.yourPasses)" @scroll.passive="onPagerScroll">
        <article
          v-for="(pass, i) in passes"
          :key="pass.id"
          class="mv-pass"
          :aria-label="t(words.passOf(pass.title, i + 1, passes.length))"
          @click="openCard(pass, $event)"
        >
          <!-- Above the tear line: the photograph and who or where. The notches at the line are
               real cut-outs in the two pieces. -->
          <div class="mv-pass-a">
            <div
              class="mv-pass-photo"
              :style="{ backgroundImage: `linear-gradient(180deg, transparent 30%, var(--app-color-photo-overlay)), url(${pass.photo})` }"
            >
              <strong>{{ pass.title }}</strong>
              <span class="mv-num">{{ pass.subtitle }}</span>
            </div>
            <div v-if="pass.kind === 'flight' && pass.booking" class="mv-pass-top">
              <div class="mv-codes mv-num">
                <strong>{{ pass.booking.origin }}</strong>
                <i />
                <MeridianIcon role="plane" :size="16" :stroke-width="1.6" />
                <i />
                <strong>{{ pass.booking.destination }}</strong>
              </div>
              <div class="mv-cities mv-num">
                <span><b>{{ pass.booking.departTime }}</b> {{ place(pass.booking.originCity) }}</span>
                <span>
                  {{ place(pass.booking.destinationCity) }}
                  <b>{{ pass.booking.arriveTime }}<sup v-if="pass.booking.nextDay">+1</sup></b>
                </span>
              </div>
            </div>
            <div v-else class="mv-pass-top">
              <small>{{ pass.kind === "lounge" ? t(words.loungePass) : t(words.memberCard) }}</small>
              <h2>{{ data.traveler.name }}</h2>
            </div>
          </div>

          <!-- Below the tear line -->
          <div class="mv-pass-b">
          <!-- A flight -->
          <template v-if="pass.kind === 'flight' && pass.booking">
            <dl class="mv-grid mv-num">
              <div><dt>{{ t(words.gate) }}</dt><dd>{{ pass.booking.gate }}</dd></div>
              <div><dt>{{ t(words.boards) }}</dt><dd>{{ pass.booking.boardingTime }}</dd></div>
              <div><dt>{{ t(words.group) }}</dt><dd>{{ pass.booking.boardingGroup.replace(/^Group\s*/i, "") }}</dd></div>
              <div><dt>{{ t(words.seat) }}</dt><dd>{{ pass.booking.seat }}</dd></div>
            </dl>

            <div v-if="isCodeReady(pass.booking)" class="mv-pass-foot">
              <button type="button" class="mv-code" :aria-label="t(words.showLarge)" @click="openGatePass(pass.booking)">
                <MeridianBarcode :seed="`${pass.booking.flightNumber}-${pass.booking.pnr}`" :size="132" />
              </button>
              <MeridianButton variant="primary" block @click="openGatePass(pass.booking)">
                {{ t(words.showGate) }}
              </MeridianButton>
            </div>
            <div v-else class="mv-pass-foot">
              <p class="mv-pass-note">
                <i v-if="pass.booking.status === 'checkin-open'" class="mv-dot" />
                {{
                  pass.booking.status === "checkin-open"
                    ? t(words.checkinIsOpen)
                    : t(words.opensLater(statusLine(pass.booking)))
                }}
              </p>
              <MeridianButton
                v-if="pass.booking.status === 'checkin-open'"
                variant="primary"
                block
                @click="openCheckin(pass.booking)"
              >
                {{ t(words.checkIn) }}
              </MeridianButton>
              <MeridianButton variant="outline" block @click="openFlightDetail(pass.booking)">
                {{ t(words.flightDetails) }}
              </MeridianButton>
            </div>
          </template>

          <!-- The lounge -->
          <template v-else-if="pass.kind === 'lounge'">
            <dl class="mv-grid">
              <div><dt>{{ t(words.level) }}</dt><dd>2</dd></div>
              <div><dt>{{ t(words.security) }}</dt><dd>{{ t(words.fast) }}</dd></div>
              <div><dt>{{ t(words.guests) }}</dt><dd>+1</dd></div>
              <div><dt>{{ t(words.open) }}</dt><dd class="mv-num">05:00</dd></div>
            </dl>
            <div class="mv-pass-foot">
              <button
                type="button"
                class="mv-code"
                :aria-label="t(words.showLarge)"
                @click.stop="openPass('lounge')"
              >
                <MeridianBarcode :seed="`ALPINE-LOUNGE-${data.traveler.memberId}`" :size="132" />
              </button>
              <p class="mv-pass-note">{{ t(words.loungeHint) }}</p>
            </div>
          </template>

          <!-- Membership -->
          <template v-else>
            <dl class="mv-grid mv-num">
              <div><dt>{{ t(words.miles) }}</dt><dd>{{ count(data.traveler.miles) }}</dd></div>
              <div><dt>{{ t(words.bags) }}</dt><dd>2 × 23</dd></div>
              <div><dt>{{ t(words.group) }}</dt><dd>1</dd></div>
              <div><dt>{{ t(words.lounge) }}</dt><dd>{{ t(words.yes) }}</dd></div>
            </dl>
            <div class="mv-pass-foot">
              <button
                type="button"
                class="mv-code"
                :aria-label="t(words.showLarge)"
                @click.stop="openPass('member')"
              >
                <MeridianBarcode :seed="`MERIDIAN-MEMBER-${data.traveler.memberId}`" :size="132" />
              </button>
              <p class="mv-pass-note mv-num">{{ data.traveler.memberId }}</p>
            </div>
          </template>
          </div>
        </article>
      </div>

      <div class="mv-dots" role="tablist" :aria-label="t(words.choosePass)">
        <button
          v-for="(pass, i) in passes"
          :key="pass.id"
          type="button"
          role="tab"
          :class="{ 'mv-on': page === i }"
          :aria-selected="page === i"
          :aria-label="t(words.passOf(pass.title, i + 1, passes.length))"
          @click="goTo(i)"
        >
          <i />
        </button>
      </div>
    </template>

    <!-- Flown and boarded passes -->
    <template v-else>
      <section v-if="historyFlights.length" class="mv-hist-list">
        <button
          v-for="item in historyFlights"
          :key="item.id"
          type="button"
          class="mv-hist-row"
          @click="historySheetBooking = item"
        >
          <img :src="cityPhoto(item.destination)" alt="" loading="lazy" />
          <span class="mv-hist-copy">
            <strong>{{ t(words.route(place(item.originCity), place(item.destinationCity))) }}</strong>
            <small class="mv-num">
              {{ dayText(item.dateLabel, lang) }} · {{ item.flightNumber }} · {{ item.status === "boarded" ? t(words.boarded) : t(words.flown) }}
            </small>
          </span>
          <MeridianIcon role="disclosure" :size="16" />
        </button>
      </section>
      <div v-else class="mv-empty">
        <strong>{{ t(words.noPastTitle) }}</strong>
        <p>{{ t(words.noPastMessage) }}</p>
      </div>
    </template>

    <!-- A past pass -->
    <MeridianSheet
      :open="Boolean(historySheetBooking)"
      :title="historySheetBooking ? t(words.pastPass(historySheetBooking.flightNumber)) : t(words.pastPassBare)"
      @close="historySheetBooking = null"
    >
      <div v-if="historySheetBooking" class="mv-arch mv-num">
        <div class="mv-codes">
          <strong>{{ historySheetBooking.origin }}</strong>
          <i />
          <MeridianIcon role="plane" :size="16" :stroke-width="1.6" />
          <i />
          <strong>{{ historySheetBooking.destination }}</strong>
        </div>
        <div class="mv-cities">
          <span>{{ place(historySheetBooking.originCity) }}</span>
          <span>{{ place(historySheetBooking.destinationCity) }}</span>
        </div>
        <dl class="mv-grid mv-grid--flat">
          <div><dt>{{ t(words.date) }}</dt><dd>{{ dayText(historySheetBooking.dateLabel, lang) }}</dd></div>
          <div><dt>{{ t(words.seat) }}</dt><dd>{{ historySheetBooking.seat }}</dd></div>
          <div><dt>{{ t(words.gate) }}</dt><dd>{{ historySheetBooking.gate }}</dd></div>
          <div><dt>{{ t(words.ref) }}</dt><dd>{{ historySheetBooking.pnr }}</dd></div>
        </dl>
        <MeridianButton variant="outline" block @click="openFlightDetail(historySheetBooking)">
          {{ t(words.openRecord) }}
        </MeridianButton>
      </div>
    </MeridianSheet>
  </div>
</template>

<style scoped>
.mv-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--app-space-12);
  padding: 0 0 var(--app-space-24);
  background: var(--app-color-surface-page);
}
.mv-page-head {
  position: sticky;
  top: 0;
  z-index: 15;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(var(--app-space-16) - var(--app-header-collapse, 0) * var(--app-space-8))
    var(--app-space-20)
    calc(var(--app-space-4) + var(--app-header-collapse, 0) * var(--app-space-4));
  background: var(--app-color-surface-page);
}
.mv-page-head::after {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 1px;
  background: var(--app-color-border-subtle);
  opacity: var(--app-header-collapse, 0);
  pointer-events: none;
}
.mv-page-head h1 {
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
  transform-origin: left center;
  transform: scale(calc(1 - var(--app-header-collapse, 0) * 0.25));
  will-change: transform;
}
.mv-hist-toggle {
  min-height: var(--app-size-touch);
  padding: 0;
  border: 0;
  background: transparent;
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}

/* ---- The pager: one pass per page, the neighbours peeking in at both edges */
.mv-pager {
  display: flex;
  gap: var(--app-space-12);
  padding: var(--app-space-4) var(--app-space-32) var(--app-space-20);
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}
/* A pass is two pieces that meet at the tear line, each masked so a half-circle is really cut
   out of its edge. The shadow is a drop-shadow so it follows the cut shape (owner, 2026-12-08). */
.mv-pass {
  --notch: 10px;
  flex: none;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  width: 100%;
  filter: drop-shadow(0 0 1px var(--app-color-border-strong)) drop-shadow(0 10px 12px var(--app-color-pass-shadow));
  scroll-snap-align: center;
  scroll-snap-stop: always;
}
.mv-pass-a,
.mv-pass-b {
  background: var(--app-color-surface);
}
.mv-pass-a {
  overflow: hidden;
  border-radius: var(--app-radius-card) var(--app-radius-card) 0 0;
  -webkit-mask:
    radial-gradient(circle var(--notch) at 0 100%, transparent calc(var(--notch) - 0.5px), black var(--notch)) left / 51% 100% no-repeat,
    radial-gradient(circle var(--notch) at 100% 100%, transparent calc(var(--notch) - 0.5px), black var(--notch)) right / 51% 100% no-repeat;
  mask:
    radial-gradient(circle var(--notch) at 0 100%, transparent calc(var(--notch) - 0.5px), black var(--notch)) left / 51% 100% no-repeat,
    radial-gradient(circle var(--notch) at 100% 100%, transparent calc(var(--notch) - 0.5px), black var(--notch)) right / 51% 100% no-repeat;
}
/* Overlaps the top piece by a pixel so no hairline of background shows at the join. */
.mv-pass-b {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-top: -1px;
  padding-top: 1px;
  border-radius: 0 0 var(--app-radius-card) var(--app-radius-card);
  -webkit-mask:
    radial-gradient(circle var(--notch) at 0 0, transparent calc(var(--notch) - 0.5px), black var(--notch)) left / 51% 100% no-repeat,
    radial-gradient(circle var(--notch) at 100% 0, transparent calc(var(--notch) - 0.5px), black var(--notch)) right / 51% 100% no-repeat;
  mask:
    radial-gradient(circle var(--notch) at 0 0, transparent calc(var(--notch) - 0.5px), black var(--notch)) left / 51% 100% no-repeat,
    radial-gradient(circle var(--notch) at 100% 0, transparent calc(var(--notch) - 0.5px), black var(--notch)) right / 51% 100% no-repeat;
}
.mv-pass-b::before {
  content: "";
  display: block;
  margin: 0 calc(var(--notch) + var(--app-space-8));
  border-top: 1px dashed var(--app-color-border-strong);
}
.mv-pass-photo {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 116px;
  padding: 0 var(--app-space-20) var(--app-space-12);
  background-size: cover;
  background-position: center;
  color: var(--app-color-text-inverse);
}
.mv-pass-photo strong {
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
}
.mv-pass-photo span {
  font: var(--app-font-caption);
  color: var(--app-color-text-inverse-secondary);
}

.mv-pass-top {
  padding: var(--app-space-16) var(--app-space-20) var(--app-space-12);
}
.mv-pass-top small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-pass-top h2 {
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
}
.mv-codes {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
}
.mv-codes strong {
  font: var(--app-font-display);
  letter-spacing: var(--app-tracking-display);
}
.mv-codes i {
  flex: 1;
  height: 1px;
  background: var(--app-color-background-neutral-strong);
}
.mv-codes :deep(svg) {
  transform: rotate(90deg);
  color: var(--app-color-text-tertiary);
}
.mv-cities {
  display: flex;
  justify-content: space-between;
  margin-top: var(--app-space-2);
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-cities b {
  color: var(--app-color-text);
  font-weight: 600;
}
.mv-cities sup {
  font: var(--app-font-caption-small);
}

.mv-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--app-space-8);
  margin: 0;
  padding: var(--app-space-12) var(--app-space-20);
}
.mv-grid--flat {
  padding: var(--app-space-16) 0;
}
.mv-grid dt {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-grid dd {
  margin: 0;
  font: var(--app-font-title-3);
}

.mv-pass-foot {
  flex: 1;
  display: grid;
  align-content: end;
  justify-items: center;
  gap: var(--app-space-12);
  padding: var(--app-space-4) var(--app-space-20) var(--app-space-20);
}
.mv-code {
  display: block;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
}
.mv-pass-note {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
  text-align: center;
}
.mv-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: var(--app-space-4);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-success);
  vertical-align: 1px;
}

/* ---- Dots: where you are, and a tap jumps there */
.mv-dots {
  display: flex;
  justify-content: center;
  margin-top: calc(var(--app-space-16) * -1);
}
.mv-dots button {
  display: grid;
  place-items: center;
  width: var(--app-space-20);
  height: var(--app-size-touch);
  padding: 0;
  border: 0;
  background: transparent;
}
.mv-dots i {
  width: 7px;
  height: 7px;
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-neutral-strong);
  transition:
    width var(--app-duration-base) var(--app-ease-standard),
    background var(--app-duration-base) var(--app-ease-standard);
}
.mv-dots .mv-on i {
  width: 18px;
  background: var(--app-color-background-neutral-bold);
}

/* ---- History */
.mv-hist-list {
  display: grid;
  padding: 0 var(--app-screen-margin);
}
.mv-hist-row {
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
.mv-hist-row:last-child {
  border-bottom: 0;
}
.mv-hist-row img {
  width: 52px;
  height: 52px;
  border-radius: var(--app-radius-sm);
  object-fit: cover;
}
.mv-hist-copy {
  flex: 1;
  display: grid;
  gap: var(--app-space-2);
  min-width: 0;
}
.mv-hist-copy strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.mv-hist-copy small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-empty {
  display: grid;
  gap: var(--app-space-8);
  padding: var(--app-space-24) var(--app-space-20);
}
.mv-empty strong {
  font: var(--app-font-title-3);
}
.mv-empty p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.mv-arch {
  display: grid;
}
</style>
