<script setup lang="ts">
import { computed, reactive } from "vue";
import "./parts/booking.css";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { MeridianData } from "../data/types";
import { ensureTrip } from "../data/session";
import { useText, type Words } from "../i18n";
import { SAVED_COMPANIONS, passengerComplete, type TripPassenger } from "../data/trip";
import { MeridianButton, MeridianIcon } from "../../design-system/components";
import BookingHeader from "./parts/BookingHeader.vue";
import BookingBar from "./parts/BookingBar.vue";

/**
 * Who is flying, laid out the way flight apps lay it out (owner, 2026-12-09): a notice about
 * names and passports, one card per traveller and one for contact details. The trip these names
 * are for is in the top bar, as on every booking step. A traveller with everything filled in is
 * the booking flow's one row (parts/booking.css): initials in the tile, the name, the passport,
 * and Edit. Open, the fields are the same cells as the search form on Home: a small label over
 * the value, parted by hairlines. The lead traveller is filled in from the profile and shown
 * closed; anyone else is offered from people flown with before, or typed.
 */
defineOptions({ name: "MeridianPassengerDetailsPage" });

const props = defineProps<{ data: MeridianData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();

const { t, lang } = useText();
const words = {
  header: { en: "Travellers", fr: "Voyageurs", de: "Reisende" },
  care: {
    en: "Enter each name exactly as it appears on the passport that person will travel with.",
    fr: "Saisissez chaque nom exactement comme il figure sur le passeport avec lequel la personne voyagera.",
    de: "Geben Sie jeden Namen genau so ein, wie er im Reisepass steht, mit dem die Person reist.",
  },
  traveller: (n: number) => ({ en: `Traveller ${n}`, fr: `Voyageur ${n}`, de: `Reisender ${n}` }),
  adultLead: { en: "Adult · Lead traveller", fr: "Adulte · Voyageur principal", de: "Erwachsener · Hauptreisender" },
  adult: { en: "Adult", fr: "Adulte", de: "Erwachsener" },
  born: (d: string) => ({ en: `Born ${d}`, fr: `Naissance\u00a0: ${d}`, de: `Geboren am ${d}` }),
  passport: (n: string) => ({ en: `Passport ${n}`, fr: `Passeport ${n}`, de: `Reisepass ${n}` }),
  verified: { en: "Passport verified", fr: "Passeport vérifié", de: "Reisepass verifiziert" },
  edit: { en: "Edit", fr: "Modifier", de: "Bearbeiten" },
  flownWith: { en: "Flown with before", fr: "Déjà voyagé avec vous", de: "Schon früher mitgereist" },
  title: { en: "Title", fr: "Civilité", de: "Anrede" },
  firstNames: { en: "First names", fr: "Prénoms", de: "Vornamen" },
  lastNames: { en: "Last names", fr: "Noms", de: "Nachnamen" },
  birth: { en: "Date of birth", fr: "Date de naissance", de: "Geburtsdatum" },
  birthHint: { en: "YYYY-MM-DD", fr: "AAAA-MM-JJ", de: "JJJJ-MM-TT" },
  nationality: { en: "Nationality", fr: "Nationalité", de: "Nationalität" },
  passportNumber: { en: "Passport number", fr: "Numéro de passeport", de: "Reisepassnummer" },
  member: { en: "Meridian number (optional)", fr: "Numéro Meridian (facultatif)", de: "Meridian-Nummer (optional)" },
  done: { en: "Done", fr: "Terminé", de: "Fertig" },
  contact: { en: "Contact details", fr: "Coordonnées", de: "Kontaktangaben" },
  contactNote: { en: "For tickets and changes", fr: "Pour les billets et les modifications", de: "Für Tickets und Änderungen" },
  email: { en: "Email", fr: "E-mail", de: "E-Mail" },
  mobile: { en: "Mobile", fr: "Mobile", de: "Mobiltelefon" },
  next: { en: "Next: Seats", fr: "Suivant : Sièges", de: "Weiter: Sitzplätze" },
  addDetails: (n: number) => ({
    en: `Add the details for traveller ${n}`,
    fr: `Renseignez les informations du voyageur ${n}`,
    de: `Erfassen Sie die Angaben für Reisenden ${n}`,
  }),
  addEmail: { en: "Add an email for the ticket", fr: "Ajoutez un e-mail pour le billet", de: "Geben Sie eine E-Mail für das Ticket an" },
} satisfies Words;
const TITLE_TEXT = {
  Ms: { en: "Ms", fr: "Mme", de: "Frau" },
  Mr: { en: "Mr", fr: "M.", de: "Herr" },
  Mx: { en: "Mx", fr: "Mx", de: "Divers" },
} satisfies Record<string, Record<"en" | "fr" | "de", string>>;
const titleText = (v: string) => (TITLE_TEXT as Record<string, Record<"en" | "fr" | "de", string>>)[v]?.[lang.value] ?? v;
const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  fr: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
  de: ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."],
};

const trip = ensureTrip(props.data);
const initials = (p: TripPassenger) => `${p.firstName[0] ?? ""}${p.lastName[0] ?? ""}`.toUpperCase();

// A traveller with everything filled in is one line; tap it to change something.
const open = reactive<Record<number, boolean>>({});
const isOpen = (i: number) => open[i] ?? !passengerComplete(trip.passengers[i]);

const titles = ["Ms", "Mr", "Mx"] as const;
const allComplete = computed(() => trip.passengers.every(passengerComplete) && trip.contact.email.includes("@"));
const missing = computed(() => {
  const i = trip.passengers.findIndex((p) => !passengerComplete(p));
  if (i >= 0) return t(words.addDetails(i + 1));
  return allComplete.value ? "" : t(words.addEmail);
});

/** People not already on this booking. */
function savedFor(i: number): readonly TripPassenger[] {
  return SAVED_COMPANIONS.filter(
    (s) => !trip.passengers.some((p, at) => at !== i && p.passport === s.passport),
  );
}
function useSaved(i: number, saved: TripPassenger) {
  trip.passengers[i] = { ...saved };
  open[i] = false;
}
const maskPassport = (n: string) => (n.length > 4 ? `${n.slice(0, 2)}•••${n.slice(-3)}` : n);
const birthText = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d}${lang.value === "de" ? "." : ""} ${MONTHS[lang.value][m - 1]} ${y}`;
};
</script>

<template>
  <div class="mvb-page">
    <BookingHeader :title="t(words.header)" :step="1" />

    <div class="mvb-body">
      <p class="mvb-care">
        <MeridianIcon role="info" :size="16" />
        {{ t(words.care) }}
      </p>

      <section v-for="(p, i) in trip.passengers" :key="i" class="mvb-sec">
        <h2>
          {{ t(words.traveller(i + 1)) }}
          <small>{{ t(i === 0 ? words.adultLead : words.adult) }}</small>
        </h2>

        <!-- Filled in: who it is, in one row -->
        <div v-if="!isOpen(i)" class="mvb-card">
          <div class="mvb-row mv-who">
            <i class="mvb-ico">{{ initials(p) }}</i>
            <span class="mvb-copy">
              <strong>{{ titleText(p.title) }} {{ p.firstName }} {{ p.lastName }}</strong>
              <small class="mv-num">{{ t(words.born(birthText(p.birth))) }} · {{ t(words.passport(maskPassport(p.passport))) }}</small>
              <small v-if="i === 0 && data.traveler.passportVerified" class="mvb-ok">
                <MeridianIcon role="check" :size="12" :stroke-width="2.8" /> {{ t(words.verified) }}
              </small>
              <small v-if="p.memberId" class="mv-num">
                <template v-if="i === 0">{{ data.traveler.tier }} · </template>{{ p.memberId }}
              </small>
            </span>
            <button type="button" class="mvb-link" @click="open[i] = true">{{ t(words.edit) }}</button>
          </div>
        </div>

        <!-- Open: the form -->
        <div v-else class="mvb-card mv-form">
          <div v-if="i > 0 && savedFor(i).length" class="mv-saved">
            <small>{{ t(words.flownWith) }}</small>
            <div class="mv-saved-row">
              <button v-for="s in savedFor(i)" :key="s.passport" type="button" @click="useSaved(i, s)">
                {{ s.firstName }} {{ s.lastName }}
              </button>
            </div>
          </div>
          <div class="mv-titles" role="group" :aria-label="t(words.title)">
            <button v-for="ti in titles" :key="ti" type="button" :aria-pressed="p.title === ti" @click="p.title = ti">
              {{ titleText(ti) }}
            </button>
          </div>
          <label class="mv-field">
            <span>{{ t(words.firstNames) }}</span>
            <input v-model="p.firstName" type="text" autocomplete="off" autocapitalize="words" />
          </label>
          <label class="mv-field">
            <span>{{ t(words.lastNames) }}</span>
            <input v-model="p.lastName" type="text" autocomplete="off" autocapitalize="words" />
          </label>
          <div class="mv-pair">
            <label class="mv-field">
              <span>{{ t(words.birth) }}</span>
              <input v-model="p.birth" type="text" inputmode="numeric" :placeholder="t(words.birthHint)" autocomplete="off" />
            </label>
            <label class="mv-field">
              <span>{{ t(words.nationality) }}</span>
              <input v-model="p.nationality" type="text" autocomplete="off" />
            </label>
          </div>
          <label class="mv-field">
            <span>{{ t(words.passportNumber) }}</span>
            <input v-model="p.passport" type="text" autocomplete="off" autocapitalize="characters" />
          </label>
          <label class="mv-field">
            <span>{{ t(words.member) }}</span>
            <input v-model="p.memberId" type="text" autocomplete="off" />
          </label>
          <MeridianButton v-if="passengerComplete(p)" variant="outline" block @click="open[i] = false">
            {{ t(words.done) }}
          </MeridianButton>
        </div>
      </section>

      <section class="mvb-sec">
        <h2>{{ t(words.contact) }} <small>{{ t(words.contactNote) }}</small></h2>
        <div class="mvb-card">
          <label class="mvb-row">
            <i class="mvb-ico"><MeridianIcon role="mail" :size="20" /></i>
            <span class="mvb-copy mv-cell">
              <small>{{ t(words.email) }}</small>
              <input v-model="trip.contact.email" type="email" inputmode="email" autocomplete="off" />
            </span>
          </label>
          <label class="mvb-row">
            <i class="mvb-ico"><MeridianIcon role="phone" :size="20" /></i>
            <span class="mvb-copy mv-cell">
              <small>{{ t(words.mobile) }}</small>
              <input v-model="trip.contact.phone" type="tel" inputmode="tel" autocomplete="off" />
            </span>
          </label>
        </div>
      </section>
    </div>

    <BookingBar
      :data="data"
      :next="t(words.next)"
      :disabled="!allComplete"
      :hint="missing"
      @next="emit('action', { id: 'passengers-done' })"
    />
  </div>
</template>

<style scoped>
/* A traveller's row runs to four lines, so its tile and Edit sit at the top, level with the name. */
.mvb-card .mvb-row.mv-who {
  align-items: flex-start;
}
.mvb-card .mv-who .mvb-link {
  align-self: flex-start;
  padding-top: var(--app-space-2);
}

.mv-form {
  padding: var(--app-space-16);
}
.mv-form > .mv-titles,
.mv-form > .mv-saved {
  margin-bottom: var(--app-space-8);
}
.mv-form > button:last-child {
  margin-top: var(--app-space-16);
}
.mv-pair {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
}
.mv-pair .mv-field + .mv-field {
  padding-left: var(--app-space-12);
  border-left: 1px solid var(--app-color-border-subtle);
}
/* A field is the same cell as on Home's search form: a small label over the value, with a
   hairline under it. */
.mv-field {
  display: grid;
  align-content: center;
  gap: 1px;
  min-width: 0;
  min-height: var(--app-size-control-lg);
  padding: var(--app-space-8) 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.mv-field span,
.mv-cell small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.mv-field input,
.mv-cell input {
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.mv-field input::placeholder {
  font-weight: 400;
  color: var(--app-color-text-tertiary);
}

.mv-titles {
  display: inline-flex;
  justify-self: start;
  padding: var(--app-space-2);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface-sunken);
}
.mv-titles button {
  min-width: 56px;
  padding: var(--app-space-8) var(--app-space-12);
  border: 0;
  border-radius: var(--app-radius-full);
  background: transparent;
  font: var(--app-font-subhead);
  font-weight: 600;
  color: var(--app-color-text-secondary);
}
/* The title that is chosen takes the select colour, like every other choice in the flow. */
.mv-titles button[aria-pressed="true"] {
  background: var(--app-color-surface);
  box-shadow: inset 0 0 0 1px var(--app-color-border-selected);
  color: var(--app-color-text-selected);
}

.mv-saved {
  display: grid;
  gap: var(--app-space-8);
}
.mv-saved small {
  font: var(--app-font-caption);
  color: var(--app-color-text-secondary);
}
.mv-saved-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-space-8);
}
.mv-saved-row button {
  padding: var(--app-space-8) var(--app-space-12);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  font: var(--app-font-subhead);
  color: var(--app-color-text);
}
</style>
