<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { MeridianData } from "../data/types";
import { meridianPhotos } from "../data/photos";
import { SEAT_POSITION } from "../data/trip";
import { useText, type Words } from "../i18n";
import { MeridianIcon, MeridianLogo } from "../../design-system/components";

defineOptions({ name: "MeridianProfilePage" });

const props = defineProps<{ data: MeridianData }>();
const studio = useStudioContext<MeridianData>();
const { t, lang, count } = useText();
const words = {
  title: { en: "Profile", fr: "Profil", de: "Profil" },
  topTier: {
    en: "Top tier · Platinum benefits on every flight",
    fr: "Niveau le plus élevé · avantages Platinum sur chaque vol",
    de: "Höchste Stufe · Platinum-Vorteile auf jedem Flug",
  },
  reached: (tier: string) => ({
    en: `${tier} reached · yours at the next tier review`,
    fr: `${tier} atteint · acquis lors de la prochaine révision des niveaux`,
    de: `${tier} erreicht · gilt ab der nächsten Statusprüfung`,
  }),
  milesTo: (n: string, tier: string) => ({
    en: `${n} miles to ${tier}`,
    fr: `${n} miles pour atteindre ${tier}`,
    de: `Noch ${n} Meilen bis ${tier}`,
  }),
  miles: { en: "miles", fr: "miles", de: "Meilen" },
  documents: { en: "Travel documents", fr: "Documents de voyage", de: "Reisedokumente" },
  passport: { en: "Passport", fr: "Passeport", de: "Reisepass" },
  verifiedTo: (d: string) => ({ en: `Verified · valid to ${d}`, fr: `Vérifié · valable jusqu’en ${d}`, de: `Verifiziert · gültig bis ${d}` }),
  needed: {
    en: "Needed to check in online for international flights",
    fr: "Nécessaire pour s’enregistrer en ligne sur les vols internationaux",
    de: "Für den Online-Check-in bei internationalen Flügen erforderlich",
  },
  ready: { en: "Ready", fr: "Prêt", de: "Bereit" },
  add: { en: "Add", fr: "Ajouter", de: "Hinzufügen" },
  prefs: { en: "Preferences", fr: "Préférences", de: "Einstellungen" },
  seat: { en: "Seat", fr: "Siège", de: "Sitzplatz" },
  seatNote: { en: "Offered first when you book", fr: "Proposé en premier lors de la réservation", de: "Wird bei der Buchung zuerst angeboten" },
  seatPref: { en: "Seat preference", fr: "Préférence de siège", de: "Sitzplatzwunsch" },
  alerts: { en: "Gate and boarding alerts", fr: "Alertes de porte et d’embarquement", de: "Gate- und Boarding-Hinweise" },
  blocked: { en: "Blocked in Settings", fr: "Bloqué dans les Réglages", de: "In den Einstellungen blockiert" },
  alertsOn: { en: "Gate changes and boarding calls", fr: "Changements de porte et appels d’embarquement", de: "Gate-Änderungen und Boarding-Aufrufe" },
  off: { en: "Off", fr: "Désactivées", de: "Aus" },
  cameraRow: { en: "Camera for Scan", fr: "Caméra pour Scanner", de: "Kamera für Scannen" },
  allowed: { en: "Allowed", fr: "Autorisée", de: "Erlaubt" },
  notYet: { en: "Not allowed yet", fr: "Pas encore autorisée", de: "Noch nicht erlaubt" },
  notifReason: {
    en: "Receive gate changes, boarding calls, and bag-drop receipts.",
    fr: "Recevez les changements de porte, les appels d’embarquement et les reçus de dépôt bagages.",
    de: "Erhalten Sie Gate-Änderungen, Boarding-Aufrufe und Quittungen der Gepäckaufgabe.",
  },
  alertToast: { en: "We'll alert you about your flights.", fr: "Nous vous préviendrons pour vos vols.", de: "Wir informieren Sie über Ihre Flüge." },
  alertsOffToast: { en: "Flight alerts are off.", fr: "Les alertes de vol sont désactivées.", de: "Die Flugbenachrichtigungen sind ausgeschaltet." },
  alertsOnToast: { en: "Flight alerts enabled", fr: "Alertes de vol activées", de: "Flugbenachrichtigungen eingeschaltet" },
  cameraReason: {
    en: "Meridian Air uses your camera to read airport kiosk and booking QR codes.",
    fr: "Meridian Air utilise votre caméra pour lire les codes QR des bornes de l’aéroport et des réservations.",
    de: "Meridian Air verwendet Ihre Kamera, um QR-Codes an Flughafen-Automaten und von Buchungen zu lesen.",
  },
  cameraToast: { en: "The camera is on. You can scan now.", fr: "La caméra est activée. Vous pouvez scanner.", de: "Die Kamera ist eingeschaltet. Sie können jetzt scannen." },
  lookFor: (seat: "Window" | "Aisle") => ({
    en: `We'll look for ${seat.toLowerCase()} seats for you.`,
    fr: `Nous chercherons des sièges côté ${seat === "Window" ? "fenêtre" : "couloir"} pour vous.`,
    de: `Wir suchen für Sie ${seat === "Window" ? "Fenster" : "Gang"}plätze.`,
  }),
} satisfies Words;
const expiryText = (iso: string) => {
  const [y, m] = iso.split("-");
  if (!y || !m || lang.value === "en") return iso;
  return lang.value === "fr" ? `${m}/${y}` : `${m}.${y}`;
};

const notifState = computed(() => studio.os.getPermissionState("notifications"));
const cameraState = computed(() => studio.os.getPermissionState("camera"));

const alertsOn = computed(() => notifState.value.isAllowed && props.data.traveler.flightAlerts);

/**
 * How far the traveller is to the next tier: what a membership card is for. The next tier is the
 * one above the tier they hold, as an airline counts it, never one worked out from miles alone: a
 * Gold member is on the way to Platinum whatever their miles (owner, 2026-12-12).
 */
const TIERS = [
  { name: "Meridian Silver", at: 0 },
  { name: "Meridian Gold", at: 35000 },
  { name: "Meridian Platinum", at: 75000 },
] as const;
const tierProgress = computed(() => {
  const miles = props.data.traveler.miles;
  const held = Math.max(0, TIERS.findIndex((t) => t.name === props.data.traveler.tier));
  const next = TIERS[held + 1];
  if (!next) return { percent: 100, label: t(words.topTier) };
  const short = next.name.replace("Meridian ", "");
  const left = next.at - miles;
  if (left <= 0) return { percent: 100, label: t(words.reached(short)) };
  // Tier miles count from zero each membership year, so the bar runs from 0 to the next tier.
  return {
    percent: Math.max(4, Math.min(100, Math.round((miles / next.at) * 100))),
    label: t(words.milesTo(count(left), short)),
  };
});

async function toggleAlerts() {
  if (notifState.value.isBlocked) {
    studio.os.openOsSettings("app-notifications");
    return;
  }
  if (!notifState.value.isAllowed) {
    const res = await studio.os.requestPermission("notifications", {
      reason: t(words.notifReason),
    });
    if (res === "granted" || res === "while-using" || res === "once") {
      studio.editPreviewData((cur) => {
        cur.traveler.flightAlerts = true;
      });
      studio.showToast(t(words.alertToast));
    }
    return;
  }
  studio.editPreviewData((cur) => {
    cur.traveler.flightAlerts = !cur.traveler.flightAlerts;
  });
  studio.showToast(
    t(props.data.traveler.flightAlerts ? words.alertsOffToast : words.alertsOnToast),
  );
}

async function manageCamera() {
  if (cameraState.value.isBlocked || cameraState.value.isAllowed) {
    studio.os.openOsSettings("app-camera");
    return;
  }
  const res = await studio.os.requestPermission("camera", {
    reason: t(words.cameraReason),
  });
  if (res === "granted" || res === "while-using" || res === "once") {
    studio.showToast(t(words.cameraToast));
  }
}

function toggleSeatPreference() {
  studio.editPreviewData((cur) => {
    cur.traveler.seatPreference = cur.traveler.seatPreference === "Window" ? "Aisle" : "Window";
  });
  studio.showToast(t(words.lookFor(props.data.traveler.seatPreference as "Window" | "Aisle")));
}
</script>

<template>
  <div class="mv-page">
    <header class="mv-page-head">
      <h1>{{ t(words.title) }}</h1>
    </header>

    <!-- The membership card: who you are to the airline, and how far to the next tier -->
    <section
      class="mv-card"
      :style="{ backgroundImage: `linear-gradient(200deg, transparent 10%, var(--app-color-surface-immersive) 78%), url(${meridianPhotos.tail})` }"
    >
      <MeridianLogo class="mv-card-logo" lockup :size="13" />
      <!-- The logo already says Meridian: the card names the tier alone, "Gold" (owner, 2026-12-10). -->
      <small>{{ data.traveler.tier.replace(/^Meridian\s+/, "") }}</small>
      <h2>{{ data.traveler.name }}</h2>
      <span class="mv-num">{{ data.traveler.memberId }}</span>
      <div class="mv-miles mv-num">
        <strong>{{ count(data.traveler.miles) }}</strong>
        <em>{{ t(words.miles) }}</em>
      </div>
      <div class="mv-tier">
        <div class="mv-tier-bar"><i :style="{ width: `${tierProgress.percent}%` }" /></div>
        <p class="mv-num">{{ tierProgress.label }}</p>
      </div>
    </section>

    <section class="mv-group">
      <h2>{{ t(words.documents) }}</h2>
      <div class="mv-row">
        <MeridianIcon role="passport" :size="20" />
        <div class="mv-row-copy">
          <strong>{{ t(words.passport) }}</strong>
          <span class="mv-num">
            {{
              data.traveler.passportVerified
                ? t(words.verifiedTo(expiryText(data.traveler.passportExpiry)))
                : t(words.needed)
            }}
          </span>
        </div>
        <span class="mv-state" :class="{ 'mv-state--ok': data.traveler.passportVerified }">
          {{ t(data.traveler.passportVerified ? words.ready : words.add) }}
        </span>
      </div>
    </section>

    <section class="mv-group">
      <h2>{{ t(words.prefs) }}</h2>
      <div class="mv-row">
        <MeridianIcon role="seat" :size="20" />
        <div class="mv-row-copy">
          <strong>{{ t(words.seat) }}</strong>
          <span>{{ t(words.seatNote) }}</span>
        </div>
        <div class="mv-seg" role="group" :aria-label="t(words.seatPref)">
          <button
            v-for="choice in (['Window', 'Aisle'] as const)"
            :key="choice"
            type="button"
            :class="{ 'mv-on': data.traveler.seatPreference === choice }"
            :aria-pressed="data.traveler.seatPreference === choice"
            @click="data.traveler.seatPreference === choice || toggleSeatPreference()"
          >
            {{ t(SEAT_POSITION[choice]) }}
          </button>
        </div>
      </div>
      <button type="button" class="mv-row mv-row--btn" @click="void toggleAlerts()">
        <MeridianIcon role="bell" :size="20" />
        <div class="mv-row-copy">
          <strong>{{ t(words.alerts) }}</strong>
          <span>
            {{
              notifState.isBlocked
                ? t(words.blocked)
                : alertsOn
                  ? t(words.alertsOn)
                  : t(words.off)
            }}
          </span>
        </div>
        <span class="mv-switch" :class="{ 'mv-on': alertsOn }" role="switch" :aria-checked="alertsOn"><i /></span>
      </button>
      <button type="button" class="mv-row mv-row--btn" @click="void manageCamera()">
        <MeridianIcon role="camera" :size="20" />
        <div class="mv-row-copy">
          <strong>{{ t(words.cameraRow) }}</strong>
          <span>
            {{ cameraState.isAllowed ? t(words.allowed) : cameraState.isBlocked ? t(words.blocked) : t(words.notYet) }}
          </span>
        </div>
        <MeridianIcon role="disclosure" :size="16" />
      </button>
    </section>
  </div>
</template>

<style scoped>
.mv-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--app-space-20);
  padding: 0 var(--app-screen-margin) var(--app-space-32);
  background: var(--app-color-surface-page);
}
.mv-page-head {
  position: sticky;
  top: 0;
  z-index: 15;
  margin: 0 calc(var(--app-screen-margin) * -1) calc(var(--app-space-12) * -1);
  padding: calc(var(--app-space-16) - var(--app-header-collapse, 0) * var(--app-space-8))
    var(--app-space-20)
    calc(var(--app-space-8) + var(--app-header-collapse, 0) * var(--app-space-4));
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

/* ---- Membership card */
.mv-card {
  position: relative;
  display: grid;
  gap: var(--app-space-2);
  padding: var(--app-space-20);
  border-radius: var(--app-radius-card);
  background-color: var(--app-color-surface-immersive);
  background-size: cover;
  background-position: 60% 30%;
  color: var(--app-color-text-inverse);
  box-shadow: var(--app-shadow-raised);
}
.mv-card-logo {
  /* On the tier line, at the right edge, so the logo takes no row of its own. */
  position: absolute;
  top: calc(var(--app-space-20) + 2px);
  right: var(--app-space-20);
}
.mv-card small,
.mv-card > span {
  font: var(--app-font-caption);
  color: var(--app-color-text-inverse-secondary);
}
.mv-card h2 {
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
}
.mv-miles {
  display: flex;
  align-items: baseline;
  gap: var(--app-space-8);
  margin-top: var(--app-space-32);
}
.mv-miles strong {
  font: var(--app-font-display);
  letter-spacing: var(--app-tracking-display);
}
.mv-miles em {
  font: var(--app-font-subhead);
  font-style: normal;
  color: var(--app-color-text-inverse-secondary);
}
.mv-tier {
  display: grid;
  gap: var(--app-space-8);
  margin-top: var(--app-space-8);
}
.mv-tier-bar {
  height: 3px;
  border-radius: var(--app-radius-full);
  background: var(--app-color-border-inverse);
}
.mv-tier-bar i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--app-color-background-inverse);
}
.mv-tier p {
  font: var(--app-font-caption);
  color: var(--app-color-text-inverse-secondary);
}

/* ---- Plain lists: a heading, then rows between hairlines */
.mv-group {
  display: grid;
  padding: 0 var(--app-space-4);
}
.mv-group h2 {
  padding-bottom: var(--app-space-4);
  font: var(--app-font-title-3);
}
.mv-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  min-height: var(--app-size-control-lg);
  padding: var(--app-space-12) 0;
  border: 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: transparent;
  text-align: left;
  color: var(--app-color-text);
}
.mv-row:last-child {
  border-bottom: 0;
}
.mv-row > :deep(svg:first-child) {
  flex: none;
  color: var(--app-color-text-secondary);
}
.mv-row > :deep(svg:last-child) {
  color: var(--app-color-text-tertiary);
}
.mv-row-copy {
  flex: 1;
  display: grid;
  gap: 1px;
  min-width: 0;
}
.mv-row-copy strong {
  font: var(--app-font-body-strong);
}
.mv-row-copy span {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-state {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.mv-state--ok {
  color: var(--app-color-text-success);
  font-weight: 600;
}

.mv-seg {
  display: inline-flex;
  padding: var(--app-space-2);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface-sunken);
}
.mv-seg button {
  min-height: var(--app-space-32);
  padding: 0 var(--app-space-12);
  border: 0;
  border-radius: var(--app-radius-full);
  background: transparent;
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-seg button.mv-on {
  background: var(--app-color-surface);
  color: var(--app-color-text);
  font-weight: 600;
  box-shadow: var(--app-shadow-floating);
}

.mv-switch {
  flex: none;
  display: inline-flex;
  align-items: center;
  width: 46px;
  height: 28px;
  padding: var(--app-space-2);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-neutral-strong);
  transition: background var(--app-duration-base) var(--app-ease-standard);
}
.mv-switch i {
  width: 24px;
  height: 24px;
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-floating);
  transition: transform var(--app-duration-base) var(--app-ease-standard);
}
.mv-switch.mv-on {
  background: var(--app-color-background-neutral-bold);
}
.mv-switch.mv-on i {
  transform: translateX(18px);
}
</style>
