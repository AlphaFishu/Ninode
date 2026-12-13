<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { MeridianBooking, MeridianData } from "../data/types";
import { meridianSession } from "../data/session";
import { meridianPhotos } from "../data/photos";
import { dayText } from "../data/schedule";
import { useText, type Words } from "../i18n";
import { MeridianBarcode, MeridianIcon, MeridianLogo } from "../../design-system/components";

defineOptions({ name: "MeridianBoardingPassPage" });

const props = defineProps<{ data: MeridianData }>();
const studio = useStudioContext<MeridianData>();
const { t, lang, place } = useText();
const words = {
  back: { en: "Back", fr: "Retour", de: "Zurück" },
  title: { en: "Boarding pass", fr: "Carte d’embarquement", de: "Bordkarte" },
  passLabel: { en: "Mobile boarding pass", fr: "Carte d’embarquement mobile", de: "Mobile Bordkarte" },
  gate: { en: "Gate", fr: "Porte", de: "Gate" },
  boards: { en: "Boards", fr: "Embarquement", de: "Boarding" },
  group: { en: "Group", fr: "Groupe", de: "Gruppe" },
  seat: { en: "Seat", fr: "Siège", de: "Sitzplatz" },
  passRead: { en: "Pass read", fr: "Carte lue", de: "Bordkarte gelesen" },
  checking: { en: "Checking with the gate…", fr: "Vérification avec la porte…", de: "Prüfung durch das Gate …" },
  seq: { en: "Seq", fr: "N° séq.", de: "Seq." },
  bagChecked: (tag: string, kg: number) => ({
    en: `Bag checked · ${tag} (${kg} kg)`,
    fr: `Bagage enregistré · ${tag} (${kg} kg)`,
    de: `Gepäck aufgegeben · ${tag} (${kg} kg)`,
  }),
  justNow: { en: "just now", fr: "à l’instant", de: "soeben" },
  scannedAt: (gate: string, at: string) => ({
    en: `Scanned at gate ${gate} · ${at}`,
    fr: `Scanné à la porte ${gate} · ${at}`,
    de: `Am Gate ${gate} gescannt · ${at}`,
  }),
  hold: {
    en: "Hold under the gate reader",
    fr: "Placez la carte sous le lecteur de la porte",
    de: "Halten Sie die Bordkarte unter das Lesegerät am Gate",
  },
} satisfies Words;

const booking = computed<MeridianBooking | undefined>(
  () =>
    props.data.bookings.find((b) => b.id === meridianSession.selectedBookingId) ??
    props.data.bookings[0],
);

const barcodeSeed = computed(() => {
  const b = booking.value;
  if (!b) return "MERIDIAN-PASS";
  return `${b.flightNumber}-${b.origin}${b.destination}-${b.seat}-${b.pnr}-${b.sequenceNo}`;
});
</script>

<template>
  <!-- The gate scans the traveller (business scans customer). There is nothing to tap here on
       purpose: the screen moves on only when the gate or counter reader fires, from 1 Journey. -->
  <div v-if="booking" class="mv-stage">
    <div class="mv-sky" :style="{ backgroundImage: `linear-gradient(180deg, transparent 30%, var(--app-color-surface-immersive)), url(${meridianPhotos.wing})` }" aria-hidden="true" />

    <header class="mv-stage-nav">
      <button type="button" class="mv-stage-back" :aria-label="t(words.back)" @click="studio.back()">
        <MeridianIcon role="nav-back" :size="22" :stroke-width="2" />
      </button>
      <span class="mv-stage-title">{{ t(words.title) }}</span>
    </header>

    <article class="mv-pass" :aria-label="t(words.passLabel)">
      <div class="mv-pass-top">
        <div class="mv-pass-head">
          <MeridianLogo lockup :size="12.5" />
          <span class="mv-cabin">{{ booking.cabin }} · {{ booking.aircraft }}</span>
        </div>

        <div class="mv-codes mv-num">
          <strong>{{ booking.origin }}</strong>
          <i />
          <MeridianIcon role="plane" :size="18" :stroke-width="1.6" />
          <i />
          <strong>{{ booking.destination }}</strong>
        </div>
        <div class="mv-cities mv-num">
          <span><b>{{ booking.departTime }}</b> {{ place(booking.originCity) }}</span>
          <span>
            {{ place(booking.destinationCity) }}
            <b>{{ booking.arriveTime }}<sup v-if="booking.nextDay">+1</sup></b>
          </span>
        </div>
      </div>

      <!-- Below the tear line. The notches at the line are real cut-outs: whatever is behind the
           pass shows through them. -->
      <div class="mv-pass-rest">
      <dl class="mv-pass-grid mv-num">
        <div><dt>{{ t(words.gate) }}</dt><dd>{{ booking.gate }}</dd></div>
        <div><dt>{{ t(words.boards) }}</dt><dd>{{ booking.boardingTime }}</dd></div>
        <div><dt>{{ t(words.group) }}</dt><dd>{{ booking.boardingGroup.replace(/^Group\s*/i, "") }}</dd></div>
        <div><dt>{{ t(words.seat) }}</dt><dd>{{ booking.seat }}</dd></div>
      </dl>

      <!-- What the gate sent back: a refusal, or an upgrade -->
      <div v-if="meridianSession.gateAlert" class="mv-pass-note mv-pass-note--alert" role="alert">
        <MeridianIcon role="warning" :size="16" />
        <span>{{ studio.t(meridianSession.gateAlert) }}</span>
      </div>
      <div v-else-if="booking.upgradedNote" class="mv-pass-note">
        <MeridianIcon role="sparkles" :size="16" />
        <span>{{ studio.t(booking.upgradedNote) }}</span>
      </div>

      <div
        class="mv-code-zone"
        :class="{ 'mv-code-zone--read': meridianSession.scanPhase === 'reading', 'mv-code-zone--wait': meridianSession.scanPhase === 'checking' }"
      >
        <MeridianBarcode :seed="barcodeSeed" :size="176" />
        <!-- What the gate is doing, said large over the code: the same panel as on Scan -->
        <Transition name="mv-hud">
          <div v-if="meridianSession.scanPhase !== 'idle'" class="mv-hud" role="status">
            <Transition name="mv-swap" mode="out-in">
              <span :key="meridianSession.scanPhase" class="mv-hud-line">
                <MeridianIcon :role="meridianSession.scanPhase === 'reading' ? 'check' : 'spinner'" :size="20" :stroke-width="2.2" />
                {{ meridianSession.scanPhase === "reading" ? t(words.passRead) : t(words.checking) }}
              </span>
            </Transition>
          </div>
        </Transition>
        <div class="mv-pax mv-num">
          <strong>{{ data.traveler.name }}</strong>
          <span>{{ booking.flightNumber }} · {{ dayText(booking.dateLabel, lang) }} · {{ t(words.seq) }} {{ booking.sequenceNo }}</span>
        </div>
        <div v-if="booking.baggageTag" class="mv-bag-note mv-num">
          <MeridianIcon role="bag" :size="14" />
          <span>{{ t(words.bagChecked(booking.baggageTag.tagNumber, booking.baggageTag.weightKg)) }}</span>
        </div>
      </div>
      </div>
    </article>

    <!-- Reader status: read-only -->
    <p class="mv-stage-hint" :class="{ 'mv-stage-hint--quiet': meridianSession.scanPhase !== 'idle' }">
      <i class="mv-live-dot" aria-hidden="true" />
      {{
        booking.status === "boarded"
          ? t(words.scannedAt(booking.gate, booking.boardedAt ?? t(words.justNow)))
          : t(words.hold)
      }}
    </p>
  </div>
</template>

<style scoped src="./parts/pass-stage.css"></style>
